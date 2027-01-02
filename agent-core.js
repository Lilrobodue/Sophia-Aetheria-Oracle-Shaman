// agent-core.js — engine-agnostic tool-use loop (manual function calling)
// No external deps. ES module. Runs on the MAIN thread; inference is delegated
// to a worker via the injected llmCall.
//
// Design notes (Sophia-specific):
//  - transformers.js exposes no structured `tool_calls` object, so tools are
//    described in the prompt and the model emits a call as TEXT that we parse.
//  - The loop fires several sequential generate() calls per turn — the caller's
//    llmCall MUST delegate to the inference Web Worker so the UI stays responsive.
//  - Tiny/ternary models are weak at multi-step tool use; keep maxSteps low.

export class ToolRegistry {
  constructor() { this.tools = new Map(); }

  register(tool) {
    for (const k of ['name', 'description', 'parameters', 'execute'])
      if (!(k in tool)) throw new Error(`Tool missing "${k}"`);
    this.tools.set(tool.name, tool);
    return this;
  }

  get size() { return this.tools.size; }

  // JSON-Schema tool list in the OpenAI/HF function shape — what
  // apply_chat_template({tools}) expects. Used in native mode, where the model's
  // own tool_use template renders these instead of instructions() prose.
  schemas() {
    return [...this.tools.values()].map(t => ({
      type: 'function',
      function: {
        name: t.name,
        description: t.description,
        parameters: t.parameters || { type: 'object', properties: {} },
      },
    }));
  }

  // Rendered into the system prompt so the model knows what it can call.
  // Only used when the model has no trained tool format of its own.
  instructions() {
    const specs = [...this.tools.values()].map(t =>
      `- ${t.name}: ${t.description}\n    args: ${JSON.stringify((t.parameters && t.parameters.properties) || {})}`
    ).join('\n');
    return [
      'You have tools. To call one, reply with ONLY this JSON on its own line, nothing else:',
      '{"tool": "<name>", "args": { ... }}',
      '(TOOL_CALL: {"tool":"<name>","params":{ ... }} is also accepted.)',
      'If no tool is needed, reply normally to the user in your own voice.',
      'After a TOOL_RESULT, either call another tool or give your final answer.',
      'Available tools:',
      specs
    ].join('\n');
  }

  async execute(name, args, ctx = {}) {
    const tool = this.tools.get(name);
    if (!tool) return `Error: unknown tool "${name}".`;
    const required = (tool.parameters && tool.parameters.required) || [];
    // Small models often pass the value directly, e.g. {"tool":"web_search",
    // "args":"climate news"}. When args is a bare scalar and the tool has exactly
    // one required param, key it under that param; otherwise fall back to {}.
    // (A raw `req in scalar` would throw a TypeError on the string/number.)
    let a = args;
    if (a === null || a === undefined || typeof a !== 'object') {
      a = (required.length === 1 && a !== null && a !== undefined && a !== '')
        ? { [required[0]]: a }
        : {};
    }
    for (const req of required)
      if (!(req in a)) return `Error: ${name} missing arg "${req}".`;
    return await tool.execute(a, ctx);
  }
}

// Normalize one parsed JSON value into a {name, args} call, or null. Accepts both
// the prompted {"tool","args"} shape AND LFM2.5's trained-native {"name",
// "arguments"} shape (incl. a single-element array wrapper [{...}]). The name-form
// requires an arguments-like key so plain {"name": ...} prose isn't misread.
function toCall(value) {
  const o = Array.isArray(value) ? value[0] : value;
  if (!o || typeof o !== 'object') return null;
  if (typeof o.tool === 'string' && o.tool)
    return { name: o.tool, args: o.args ?? o.arguments ?? o.params ?? {} };
  if (typeof o.name === 'string' && o.name &&
      (o.arguments !== undefined || o.parameters !== undefined || o.args !== undefined))
    return { name: o.name, args: o.arguments ?? o.parameters ?? o.args ?? {} };
  return null;
}

// Scan text for every top-level balanced {...} object. String-aware so nested
// objects (e.g. {"tool":"web_search","args":{"query":"x"}}) are captured whole —
// a naive /\{[\s\S]*?\}/ stops at the first inner brace and yields invalid JSON.
export function findBalancedObjects(text) {
  const out = [];
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '{') continue;
    let depth = 0, inStr = false, esc = false;
    for (let j = i; j < text.length; j++) {
      const ch = text[j];
      if (esc) { esc = false; continue; }
      if (ch === '\\') { esc = true; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === '{') depth++;
      else if (ch === '}') { depth--; if (depth === 0) { out.push(text.slice(i, j + 1)); i = j; break; } }
    }
  }
  return out;
}

// Extract a {name, args} tool call from model text. Accepts fenced JSON, a bare
// JSON object/array, the TOOL_CALL: prefix the LFM2.5 models are prompted with,
// and LFM2.5's native name/arguments shape (see toCall). args may arrive under
// args | arguments | params | parameters, or as a bare scalar (handled downstream).
export function parseToolCall(text) {
  if (!text) return null;
  // LFM2.5's own Pythonic format first — it contains no JSON, so the balanced-object
  // scan below cannot see it at all. LFM2.5-2.6B prefers this shape over the prompted
  // one strongly enough that it uses it even when told otherwise.
  const native = parseNativeToolCall(text);
  if (native) return native;
  const hermes = parseHermesToolCall(text);
  if (hermes) return hermes;
  const candidates = [];
  const fenced = text.match(/```(?:json)?\s*([[{][\s\S]*?[\]}])\s*```/);
  if (fenced) candidates.push(fenced[1]);
  for (const obj of findBalancedObjects(text)) candidates.push(obj);
  for (const c of candidates) {
    // parsePyLiteral, not JSON.parse: a model asked for JSON still writes
    // {'tool': 'x', 'params': {...}} often enough that rejecting it on the quote
    // style alone loses a perfectly clear call.
    const call = toCall(parsePyLiteral(c));
    if (call) return call;
  }
  return null;
}

// LFM2.5's trained tool-call syntax:
//   <|tool_call_start|>[web_search(query='moon phase', max_results=3)]<|tool_call_end|>
// Values follow the chat template's format_arg_value macro — strings single-quoted
// with \\ \' \n \r escapes, mappings and lists as JSON, everything else bare.
// Returns the first call only, matching parseToolCall's one-call-per-step contract.
export function parseNativeToolCall(text) {
  const m = /<\|tool_call_start\|>\s*\[([\s\S]*?)\]\s*<\|tool_call_end\|>/.exec(text || '');
  if (!m) return null;
  for (const call of splitTopLevel(m[1], ',')) {
    const fn = /^\s*([A-Za-z_]\w*)\s*\(([\s\S]*)\)\s*$/.exec(call);
    if (!fn) continue;
    const args = {};
    for (const arg of splitTopLevel(fn[2], ',')) {
      const kv = /^\s*([A-Za-z_]\w*)\s*=([\s\S]*)$/.exec(arg);
      if (kv) args[kv[1]] = parsePyLiteral(kv[2].trim());
    }
    return { name: fn[1], args: unwrapParams(args) };
  }
  // Nothing parsed as name(args) — recover a fused/malformed block, e.g.
  //   [TOOL_CALL_tool_name='tarot_draw', parameters={'drawType': 'full'})]
  // No \b before "name": the fused form is TOOL_CALL_tool_name='…', where the
  // preceding underscore is a word character, so \b never fires there.
  const name = /name\s*=\s*['"]([A-Za-z_]\w*)['"]/.exec(m[1])
            || /\btool\s*=\s*['"]([A-Za-z_]\w*)['"]/.exec(m[1]);
  if (!name) return null;
  let args = {};
  const argsAt = /\b(?:parameters|params|arguments|args)\s*=\s*(?=[{[])/.exec(m[1]);
  if (argsAt) {
    const v = parsePyLiteral(m[1].slice(argsAt.index + argsAt[0].length));
    if (v && typeof v === 'object') args = v;
  }
  return { name: name[1], args: unwrapParams(args) };
}

// Qwen3.5 and other Hermes-lineage models are trained on
//   <tool_call>{"name": "web_search", "arguments": {...}}</tool_call>
export function parseHermesToolCall(text) {
  const m = /<tool_call>\s*([\s\S]*?)\s*<\/tool_call>/.exec(text || '');
  if (!m) return null;
  const fn = /<function=([A-Za-z_]\w*)>([\s\S]*?)(?:<\/function>|$)/.exec(m[1]);
  if (fn) {
    const args = {};
    for (const p of fn[2].matchAll(/<parameter=([A-Za-z_]\w*)>\n?([\s\S]*?)\n?<\/parameter>/g)) args[p[1]] = /^\s*(?:[\[{"']|-?\d+(?:\.\d+)?\s*$|(?:true|false|null|none)\s*$)/i.test(p[2]) ? parsePyLiteral(p[2]) : p[2].trim();
    return { name: fn[1], args: unwrapParams(args) };
  }
  const v = parsePyLiteral(m[1]);
  const o = Array.isArray(v) ? v[0] : v;
  if (!o || typeof o !== 'object') return null;
  const name = o.name || o.tool;
  if (!name) return null;
  return { name, args: unwrapParams(o.arguments ?? o.parameters ?? o.args ?? o.params ?? {}) };
}

// The prompted shape nests arguments under "params"; a model that has seen it can
// carry the wrapper into a native call. No tool takes a parameter named "params".
function unwrapParams(args) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) return args;
  const keys = Object.keys(args);
  return (keys.length === 1 && keys[0] === 'params' &&
    args.params && typeof args.params === 'object') ? args.params : args;
}

// Split on a separator that isn't inside quotes, brackets or braces, so a JSON
// argument or a comma inside a quoted query survives intact.
function splitTopLevel(s, sep) {
  const out = [];
  let depth = 0, quote = null, esc = false, buf = '';
  for (const ch of s) {
    if (esc) { buf += ch; esc = false; continue; }
    if (quote) {
      buf += ch;
      if (ch === '\\') esc = true;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") { quote = ch; buf += ch; continue; }
    if (ch === '[' || ch === '{' || ch === '(') depth++;
    else if (ch === ']' || ch === '}' || ch === ')') depth--;
    if (ch === sep && depth === 0) { out.push(buf); buf = ''; continue; }
    buf += ch;
  }
  if (buf.trim()) out.push(buf);
  return out;
}

// Parses the union of JSON and Python literal syntax. The chat template emits JSON
// for mappings, but models write Python dict literals just as often —
// {'query': 'moon phase', 'max_results': 3, 'strict': True} — which JSON.parse
// rejects on the single quotes alone. Lenient by design: returns whatever it
// managed to read rather than throwing, since partial arguments beat none.
export function parsePyLiteral(src) {
  let i = 0;
  const ws = () => { while (i < src.length && /\s/.test(src[i])) i++; };

  function value() {
    ws();
    const ch = src[i];
    if (ch === '{') return object();
    if (ch === '[') return array();
    if (ch === '"' || ch === "'") return string();
    return scalar();
  }
  function object() {
    const o = {}; i++; ws();
    if (src[i] === '}') { i++; return o; }
    while (i < src.length) {
      ws();
      const k = (src[i] === '"' || src[i] === "'") ? string() : scalar();
      ws();
      if (src[i] === ':') i++;
      o[k] = value();
      ws();
      if (src[i] === ',') { i++; continue; }
      if (src[i] === '}') i++;
      break;
    }
    return o;
  }
  function array() {
    const a = []; i++; ws();
    if (src[i] === ']') { i++; return a; }
    while (i < src.length) {
      a.push(value()); ws();
      if (src[i] === ',') { i++; continue; }
      if (src[i] === ']') i++;
      break;
    }
    return a;
  }
  function string() {
    const q = src[i++];
    let out = '';
    while (i < src.length && src[i] !== q) {
      if (src[i] === '\\') {
        i++;
        const c = src[i++];
        out += c === 'n' ? '\n' : c === 'r' ? '\r' : c === 't' ? '\t' : c;
      } else out += src[i++];
    }
    i++;
    return out;
  }
  function scalar() {
    const start = i;
    while (i < src.length && !/[,:\]}\s]/.test(src[i])) i++;
    const raw = src.slice(start, i);
    if (raw === 'True' || raw === 'true') return true;
    if (raw === 'False' || raw === 'false') return false;
    if (raw === 'None' || raw === 'null') return null;
    if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(raw)) return Number(raw);
    return raw;
  }

  try { return value(); } catch { return src; }
}

// If the model both answered and leaked scaffold JSON, strip the blob so the final
// answer reads clean. Removes fenced json, tool-call objects, TOOL_CALL:, and an
// empty [] left behind when an array-wrapped call is removed.
export function stripScaffold(text) {
  if (!text) return text;
  let out = text.replace(/```(?:json)?\s*[[{][\s\S]*?[\]}]\s*```/g, '');
  for (const obj of findBalancedObjects(out)) {
    try { if (toCall(JSON.parse(obj))) out = out.split(obj).join(''); } catch { /* keep non-call JSON */ }
  }
  // Native calls carry no JSON, so the object scan above leaves them behind as
  // visible <|tool_call_start|>… markup in the answer.
  out = out.replace(/<\|tool_call_start\|>[\s\S]*?<\|tool_call_end\|>/g, '')
           .replace(/<tool_call>[\s\S]*?<\/tool_call>/g, '');
  return out.replace(/TOOL_CALL:\s*/g, '').replace(/\[\s*\]/g, '').trim();
}

function ensureSystemTools(convo, registry) {
  const block = registry.instructions();
  const sys = convo.find(m => m.role === 'system');
  if (sys) sys.content += `\n\n${block}`;
  else convo.unshift({ role: 'system', content: block });
}

/* ── Context budget ────────────────────────────────────────────────────────
 * The host may have budgeted its system prompt already, but THIS loop then adds
 * a tool-instruction block (measured at 856 tok for 6 tools, ~1600 for eleven)
 * and pushes a whole tool result per step — and it re-sends the lot on every
 * one of up to `maxSteps` generations. On a small GPU the KV cache is what runs
 * out, so the caller passes a ceiling and we hold to it out loud.
 * budget: { maxPromptTokens, maxResultChars } — both optional.            */
const estTok = s => Math.ceil(String(s || '').length / 4);
const convoTokens = convo => convo.reduce((a, m) => a + estTok(m.content), 0);

function capResult(text, maxChars) {
  if (!maxChars || text.length <= maxChars) return text;
  const kept = text.slice(0, maxChars);
  return kept + `\n…[truncated: ${text.length - maxChars} more characters were shown in the app ` +
                `but not sent to the model, to stay inside its context]`;
}

/* Drop the OLDEST non-system turns until the conversation fits. Never drops the
 * system message, and never the last two turns (the tool call and its result —
 * without them the step is pointless). Returns how many went. */
function trimConvo(convo, maxPromptTokens) {
  if (!maxPromptTokens) return 0;
  let dropped = 0;
  while (convoTokens(convo) > maxPromptTokens) {
    const i = convo.findIndex(m => m.role !== 'system');
    if (i === -1 || convo.length - i <= 2) break;
    convo.splice(i, 1);
    dropped++;
  }
  return dropped;
}

/**
 * runAgent — generate → parse for a tool call → execute + feed result back → repeat
 *            until the model gives a plain answer or maxSteps is hit.
 * @param messages     Sophia's system+history array (mutated copies only)
 * @param registry     ToolRegistry
 * @param llmCall      async ({messages, tools}) => ({ content })   // worker round-trip
 * @param maxSteps     default 3 (in-browser inference is slow; keep it tight)
 * @param ctx          passed to tool.execute (e.g. { sensorState })
 * @param onEvent      ({type, ...}) for UI status
 * @param nativeTools  true for models with a trained tool_use chat template
 *                     (Qwen 3.5). Sends JSON schemas instead of prompt prose and
 *                     feeds results back as role:'tool'. False keeps the prompt-
 *                     described path that every other model here relies on.
 * @returns { final, convo }
 */
export async function runAgent({ messages, registry, llmCall, maxSteps = 3, ctx = {}, onEvent, nativeTools = false, budget = null }) {
  const convo = messages.map(m => ({ ...m }));
  const hasTools = !!(registry && registry.size > 0);
  // In native mode the template renders the tool list, so injecting our own prose
  // as well would give the model two conflicting formats to choose between.
  if (hasTools && !nativeTools) ensureSystemTools(convo, registry);
  const toolSchemas = (hasTools && nativeTools) ? registry.schemas() : undefined;
  const maxPromptTokens = budget && budget.maxPromptTokens;
  const maxResultChars = budget && budget.maxResultChars;

  let toolResultPending = false;   // a tool ran but its result hasn't been answered yet

  for (let step = 0; step < maxSteps; step++) {
    onEvent?.({ type: 'step', step });
    const droppedTurns = trimConvo(convo, maxPromptTokens);
    onEvent?.({ type: 'budget', step, tokens: convoTokens(convo), limit: maxPromptTokens || null, droppedTurns });
    const { content } = await llmCall({ messages: convo, tools: toolSchemas });
    const call = parseToolCall(content);

    if (!call) { onEvent?.({ type: 'final' }); return { final: stripScaffold(content) || content, convo }; }

    convo.push({ role: 'assistant', content });               // record the tool-call turn
    onEvent?.({ type: 'tool_start', name: call.name, args: call.args });

    let result;
    try { result = await registry.execute(call.name, call.args, ctx); }
    catch (e) { result = `Error running ${call.name}: ${e.message}`; }

    onEvent?.({ type: 'tool_end', name: call.name, result });
    // The UI gets the whole result (tool_end above); the MODEL gets only as much
    // as its context can carry, and is told when that happened.
    const resultText = capResult(typeof result === 'string' ? result : JSON.stringify(result), maxResultChars);
    // Native-template models were TRAINED on a `tool` role and read it correctly.
    // Everything else gets a plain user turn — small-model chat templates handle
    // that far more reliably than a dedicated role they've never seen.
    convo.push(nativeTools
      ? { role: 'tool', name: call.name, content: resultText }
      : {
          role: 'user',
          content: `TOOL_RESULT (${call.name}):\n${resultText}\n\nUse this to answer in your own voice, or call another tool.`
        });
    toolResultPending = true;
  }

  // The loop hit maxSteps with a tool result still unanswered (common on tiny
  // models capped at 1 step, and on any model that used every step for a call).
  // One final generation so the fetched information actually reaches the user
  // instead of being discarded. Any leaked scaffold is stripped; a further tool
  // call here is intentionally NOT executed — we only synthesize.
  if (toolResultPending) {
    onEvent?.({ type: 'synthesize' });
    try {
      const droppedTurns = trimConvo(convo, maxPromptTokens);
      onEvent?.({ type: 'budget', step: 'synthesize', tokens: convoTokens(convo),
                  limit: maxPromptTokens || null, droppedTurns });
      const { content } = await llmCall({ messages: convo, tools: toolSchemas });
      const answer = stripScaffold(content);
      if (answer && answer.trim()) { onEvent?.({ type: 'final' }); return { final: answer, convo }; }
    } catch { /* fall through to the graceful cap message */ }
  }

  onEvent?.({ type: 'cap_reached' });
  return { final: "I circled that a few times — let me pause rather than spin. Ask me to keep going.", convo };
}
