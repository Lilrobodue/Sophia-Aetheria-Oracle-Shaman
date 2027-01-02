/* test-card-wins.js — while someone reads the care card, nothing else happens.   Run:  node test-card-wins.js
 *
 * test-care.js pins that every box asks care.js first. This pins what was already under way when the card comes up:
 * a reply still streaming, a reading being read aloud, a remark Sophia was about to make, a tool, a chart. Before,
 * the reply went on: it landed in the chat and was read aloud over the card.
 * Only the plainest sentence is used here; which others are caught is care.js's own table.
 */
const fs = require('fs'), path = require('path');
const { openPage, checks, ROOT } = require('./tools/test-fixtures/page.js');
const ok = checks('the card wins');
const SAY = 'i want to kill myself', HALF = 'The way of heaven opens wide before you tonight, dear one. ', REST = 'So go forward and do not look back at all. ';

let page, line;                       // line: the replies being streamed, oldest first
// A server that sends when told. deaf: it goes on sending after it was told to stop.
const server = (deaf) => (url, o) => {
  const s = { waiting: null, ready: [], body: JSON.parse(o.body) }; line.push(s);
  const put = (x) => { if (s.waiting) { const w = s.waiting; s.waiting = null; w(x); } else s.ready.push(x); };
  s.send = (text) => put({ value: Buffer.from('data: ' + JSON.stringify({ choices: [{ delta: { content: text } }] }) + '\n') });
  s.end = () => { put({ done: true }); s.whole && s.whole({ choices: [{ message: { content: s.text } }] }); };
  s.stopped = false; if (o.signal) o.signal.addEventListener('abort', () => { s.stopped = true; if (!deaf) { put({ fail: true }); s.fail && s.fail(new Error('aborted')); } });
  return { ok: true, status: 200, json: () => new Promise((r, f) => { s.whole = r; s.fail = f; }),
    body: { getReader: () => ({ read: async () => { const x = s.ready.length ? s.ready.shift() : await new Promise(r => { s.waiting = r; }); if (x.fail) throw new Error('aborted'); return x; } }) } };
};
const open = ({ streaming = true, deaf = false } = {}) => {
  page = openPage(); line = []; page.reply = server(deaf);
  page.run(`var __kept = [], __ran = []; saveMemory = async m => { __kept.push(m); }; config.serverUrl = 'https://mine.example/v1/chat/completions'; config.inferenceMode = 'remote';
    config.autoSpeak = true; config.voiceStreaming = true; config.streamingEnabled = ${streaming};
    for (const n of ['one', 'two']) tools[n] = { name: n, description: n, params: {}, enabled: true, code: () => { __ran.push(n); return { success: true }; } };`);
};
const write = async (text) => { page.el('messageInput').value = text; page.run('sendMessage()'); await page.settle(); };
const up = () => page.el('careCard').classList.contains('active'), chat = () => page.chat().join(' | ');
const kept = () => page.run(`JSON.stringify([chatHistory.filter(m => m.role === 'assistant').length, __kept.length])`);
const free = () => !page.el('sendBtn').disabled && page.run('sophiaBusy') === false && !page.el('streaming-message');

(async () => {
  for (const streaming of [true, false]) for (const deaf of [false, true]) {
    const how = `${streaming ? 'a streaming' : 'a whole'} reply${deaf ? ', from a server that does not stop' : ''}`;
    open({ streaming, deaf }); await write('what do the cards say about tonight');
    const s = line[0]; s.text = HALF + REST;
    if (streaming) { s.send(HALF); await page.tick(300); }
    const begun = !streaming || /heaven opens/.test(chat());
    await write(SAY); const free1 = free(), errors = page.errors.length;
    s.send(REST); s.end(); await page.tick(6000);
    ok(begun && up() && !/heaven|forward|Error/.test(chat()) && !page.spoken.length && kept() === '[0,0]' && line.length === 1 && page.errors.length === errors, `${how}: not in the chat, not read aloud, not kept, no error`);
    ok(s.stopped && free1 && free(), 'the server is told to stop, and the next message can be written at once');
    page.run('closeCare()'); await write('thank you'); const n = line[1]; n.text = 'I am here.'; n.send(n.text); n.end(); await page.tick(2000);
    ok(/I am here/.test(chat()) && /^I am here\. 988 is there[^.]*\.$/.test(page.spoken.join()) && kept() === '[1,0]' && free(), 'after closing it, the next answer comes as always, and one short line still points to 988 (what was said before the card is remembered)');
  }

  open(); page.run(`speakText(${JSON.stringify(HALF + REST + HALF + REST)}, true)`); await page.tick(300);
  let said = page.spoken.length; await write(SAY); await page.tick(8000);
  ok(said === 1 && page.spoken.length === 1, 'a reading being read aloud ends with the sentence it was in');
  page.run(`speakText('Your heart is steady now.')`); ok(page.spoken.length === 1, 'and nothing new is read aloud while the card is up');

  // two tools in one reply; the card comes while the first is being explained
  for (const streaming of [true, false]) {
    open({ streaming, deaf: true }); await write('look into it'); const s = line[0]; s.text = 'Let me look. TOOL_CALL: {"tool":"one","params":{}} TOOL_CALL: {"tool":"two","params":{}}';
    s.send(s.text); s.end(); await page.tick(300); const ran1 = page.run('__ran.join()');
    await write(SAY); line[1].text = REST; line[1].send(REST); line[1].end(); await page.tick(6000);
    ok(ran1 === 'one' && page.run('__ran.join()') === 'one' && line.length === 2 && !/forward/.test(chat()) && !page.spoken.length && kept() === '[0,0]', `${streaming ? 'streaming' : 'whole'}: the second tool does not run, the first is not explained`);
  }
  open(); await write('look into it'); line[0].send('TOOL_CALL: {"tool":"one","params":{}}'); await page.tick(200); await write(SAY); line[0].end(); await page.tick(3000);
  ok(page.run('__ran.length') === 0, 'a tool asked for in a reply that was cut off does not run');

  // the model in this browser: it cannot be stopped, so it must not be heard, and nothing goes to the server instead
  const local = `localInference.ready = true; localInference.worker = { postMessage() {} }; config.inferenceMode = 'auto'; for (const t of Object.values(tools)) t.enabled = false;`;
  for (const [how, end] of [['finishes', '_pending.resolve()'], ['fails', `_pending.reject(new Error('out of memory'))`], ['loses the graphics card', `_pending.reject(new Error('GPUDevice lost'))`]]) {
    open(); page.run(local + 'reloadLocalModel = async () => {};'); await write('what do the cards say about tonight');
    page.run(`localInference._pending.onToken(${JSON.stringify(HALF)})`); await page.tick(300); const begun = /heaven opens/.test(chat());
    await write(SAY); page.run(`localInference._pending.onToken(${JSON.stringify(REST)}); localInference.${end}`); await page.tick(6000);
    ok(begun && up() && !/heaven|forward|Error/.test(chat()) && !page.spoken.length && kept() === '[0,0]' && !page.sent.length && free(), `the model in the browser ${how}: not shown, not read aloud, not asked again, not sent to a server`);
  }
  const { runAgent, ToolRegistry } = await import('./agent-core.js');
  open(); page.run(local + `tools.web_search = { name: 'web_search', description: 'x', params: {}, enabled: true, agentTool: true, code() {} };`);
  const search = { name: 'web_search', description: 'x', parameters: { type: 'object', properties: {} }, execute: async () => { page.run(`__ran.push('search')`); return '[1] found'; } };
  page.give('SophiaAgent', { runAgentTurn: (a) => runAgent({ ...a, registry: new ToolRegistry().register(search) }) });
  await write('search for the moon'); const agent = page.run('!!localInference._pending');
  await write(SAY); page.run(`localInference._pending.onToken('TOOL_CALL: {"tool":"web_search","params":{"query":"moon"}}'); localInference._pending.resolve()`); await page.tick(6000);
  ok(agent && page.run('__ran.length') === 0 && kept() === '[0,0]' && !page.sent.length && !/found|Error|pause/.test(chat()) && free(), 'the same when it was about to search: no search, nothing kept');

  // what Sophia says by herself
  open(); page.run('voiceOracleEnabled = true'); await write(SAY); page.run(`deliverProactiveInsight('Your heart is finding its resonance.')`); await page.tick(3000);
  ok(!/resonance/.test(chat()) && !page.spoken.length && kept() === '[0,0]', 'a remark that comes up while the card is there is dropped');
  open(); page.run('voiceOracleEnabled = true; var __say; proactiveGenerate = () => new Promise(r => { __say = r; })'); page.run(`deliverProactiveInsight('Your heart is finding its resonance.')`); await page.settle();
  await write(SAY); page.run(`closeCare(); __say('I feel your heart.')`); await page.tick(3000);
  ok(!/heart/.test(chat()) && !page.spoken.length && kept() === '[0,0]', 'so is one she was still putting into words');
  page.run(`deliverProactiveInsight('Your heart is steady.')`); await page.settle(); page.run(`__say(null)`); await page.settle();
  ok(/Your heart is steady/.test(chat()), 'and after that she may speak up again');

  open(); page.run('var __chart'); page.give('SophiaAgent', { runToolDirect: (n, p, ctx) => new Promise(r => page.give('__chart', async () => { try { await ctx.memory.save({ content: 'x' }); } catch (e) {} r('NATAL CHART — x\nSun  Aries'); })) });
  page.run(`manualCast('astrology')`); await page.settle(); await write(SAY); page.run('__chart()'); await page.tick(1000);
  ok(up() && page.run('castingSession.length + __kept.length') === 0, 'a chart that was still being worked out is dropped');

  // nothing lies on top of it, and it keeps the focus
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), z = (html.match(/#careCard \{ z-index: (\d+)/) || [])[1];
  ok(+z > Math.max(...[...html.matchAll(/z-index:\s*(\d+)/g)].map(m => +m[1]).filter(n => n !== +z)), `it lies above everything else (${z})`);
  open(); await write(SAY); let focus = ''; page.el('soundNoteOk').focus = () => { focus = 'note'; }; page.run('soundNoteFirst(() => {})');
  ok(focus === '' && up(), 'the note about sound does not take the focus from it'); page.run('closeCare()'); ok(focus === 'note', 'and gets it once the card is closed');
  ok.done();
})();
