/* test-comes-back.js — the model: which one comes, how it comes back, and whose words get lost when it goes.
 * Run:  node test-comes-back.js
 *
 * All of these went wrong in a trial: a phone with a whole model on it that could not answer without a connection, a model
 * picked by hand that was forgotten when Setup was opened again, an empty box after a card, "Error with remote server" to
 * somebody who has none, words wiped out of the box, a reply that turned up in a chat that had just been cleared.
 * The worker here is a stand-in with a script: it loads what is on the device (or what can be fetched), it says what it is
 * told to say, and it dies the way a real one does.
 */
const { openPage, checks } = require('./tools/test-fixtures/page.js');
const ok = checks('comes back');
const HF = 'https://huggingface.co/', QWEN = 'onnx-community/Qwen3.5-2B-ONNX-OPT', WAS = 'onnx-community/Qwen3.5-2B-ONNX', LFM3 = 'LFM3', TINY = 'tiny';
const OOM = 'Failed to allocate memory for buffer, out of memory', SUBMIT = 'vkQueueSubmit failed with VK_ERROR_DEVICE_LOST', BUFFER = "Failed to execute 'createBuffer' on 'GPUDevice'", LOST = '[Device] is lost';

let page, log, script, files, online;
// device: 'laptop' (8 GB, 4 cores) gets LFM3 by itself, 'pc' (16 cores) gets Gemma 4 E4B
async function open({ device = 'laptop', here = {}, net = true, streaming = true, picked = null, server = null } = {}) {
  page = openPage(); log = []; script = []; files = {}; online = net;
  const P = page, L = log, name = (id) => { const k = P.run('Object.keys(LOCAL_MODELS)').find(k => P.run(`LOCAL_MODELS['${k}'].id`) === id || P.run(`LOCAL_MODELS['${k}'].was || ''`) === id); return k + (P.run(`LOCAL_MODELS['${k}'].id`) === id ? '' : ' (older files)'); };
  page.keep = (model, gb = 1.5, file = 'onnx/model_q4f16.onnx') => { const id = model.includes('/') ? model : P.run(`LOCAL_MODELS['${model}'].id`); files[HF + id + '/resolve/main/config.json'] = 900; files[HF + id + '/resolve/main/tokenizer.json'] = 9e6; if (gb) { files[HF + id + '/resolve/main/' + file] = 4e5; files[HF + id + '/resolve/main/' + file + '_data'] = gb * 1e9; } };
  for (const [model, gb] of Object.entries(here)) page.keep(model, gb);
  page.give('caches', { keys: async () => ['transformers-cache', 'sophia-v1'], open: async (n) => ({ keys: async () => (n === 'sophia-v1' ? [] : Object.keys(files)).map(url => ({ url })), match: async (r) => ({ headers: { get: () => files[r.url || r] === null ? null : String(files[r.url || r]) } }), delete: async (u) => delete files[u] }) });
  page.give('AbortSignal', AbortSignal);
  page.reply = async (url, o) => { if (o.method === 'HEAD') { if (!online) throw new Error('offline'); return { ok: true }; } if (!server) throw new Error('offline'); return server(url, o); };
  const die = P.run(`(${/function isGpuExhaustion\(msg\) \{[\s\S]*?\n\}/.exec(P.run('createInferenceWorkerSource()'))[0]})`);      // the worker's own judgement
  page.give('Worker', class {
    constructor() { this.n = 0; }
    terminate() { this.gone = true; }
    tell(type, payload, more = {}) { if (!this.gone && this.onmessage) this.onmessage({ data: { type, payload, ...more } }); }
    postMessage({ type, payload }) {
      if (type === 'load') { const k = name(payload.modelId); L.push('load ' + k); P.run('setTimeout')(() => { const whole = Object.keys(files).some(u => u.startsWith(HF + payload.modelId + '/') && /_data$/.test(u)); if (P.noReturn) return this.tell('loadError', P.noReturn); if (!whole && !online) return this.tell('loadError', 'Failed to fetch'); if (!whole) L.push('downloaded ' + k); this.tell('loaded'); }, P.loadTime || 300); }
      else if (type === 'generate') { const s = script.shift() || { say: 'I hear you.' }; L.push('asked'); P.last = payload.messages[payload.messages.length - 1].content;
        P.run('setTimeout')(() => { if (s.say || s.begun) this.tell('token', s.say || s.begun); if (s.wait) { P.go = () => this.tell('genDone', { generations: ++this.n }); return; } if (s.die) this.tell('genError', s.die, { oom: die(s.die), phase: s.begun ? 'decode' : 'prefill', generations: this.n }); else this.tell('genDone', { generations: ++this.n }); }, 50); }
      else L.push(type);
    }
  });
  if (picked) page.run(`localStorage.setItem('sophiaLocalModel', '${picked}')`);
  page.run(`navigator.onLine = ${net}; navigator.deviceMemory = 8; navigator.hardwareConcurrency = ${device === 'pc' ? 16 : 4}; SophiaSense.setLadder(AETHERIA_FREQUENCIES); initializeDefaultTools(); config.streamingEnabled = ${streaming}; localInference.webgpuAvailable = true;${server ? " config.serverUrl = 'https://mine.example/v1/chat/completions';" : ''}`);
  page.run('detectDeviceCapabilities()'); await page.settle();
}
const setup = async () => { page.run('syncSettingsZone()'); await page.settle(); };      // Setup is opened, again
const pick = async (k) => { page.el('localModelPicker').value = k; page.run('onLocalModelChange(true)'); await page.settle(); };
const load = async () => { page.run('loadLocalModel()'); await page.tick(2000); };
const list = () => page.el('localModelPicker').value, named = () => page.el('localModelName').textContent, runs = () => page.run('localInference.ready ? localInference.key : null');
const type = (t) => { page.el('messageInput').value = t; }, box = () => page.el('messageInput').value;
const say = async (t, ...replies) => { script.push(...replies.map(r => typeof r === 'string' ? { say: r } : r)); type(t); page.run('sendMessage()'); await page.tick(8000); };
const chat = () => page.chat().join(' | '), last = () => page.run(`JSON.parse(JSON.stringify(chatHistory[chatHistory.length - 1] || {}))`);
const free = () => page.run('sophiaBusy') === false && !page.el('sendBtn').disabled && !page.el('streaming-message');
const empty = () => page.chat().some(t => !t || t === '🔮');
const loads = () => log.filter(l => /^load /.test(l)).map(l => l.slice(5)).join(', ');

(async () => {
  // ---- the model they picked
  await open(); ok(list() === 'lfm3' && /^LFM3/.test(named()), 'nothing picked: the page picks what suits the device');
  await setup(); ok(page.run(`localStorage.getItem('sophiaLocalModel')`) === null, 'and what the page picked is not written down as a choice');
  await pick('agent-qwen'); await setup(); ok(list() === 'agent-qwen' && /^Qwen3\.5 2B/.test(named()), 'a model picked by hand is still there when Setup is opened again');
  await load(); await setup(); ok(runs() === 'agent-qwen' && list() === 'agent-qwen' && /^Qwen3\.5 2B/.test(named()), 'also after it was loaded');
  await open({ picked: 'agent-qwen' }); ok(list() === 'agent-qwen', 'and on the next visit');
  page.run('config.autoOptimization = false'); await setup(); ok(list() === 'agent-qwen' && page.run('selectedLocalModel') === 'agent-qwen', 'with the limits set by hand too');
  await open({ picked: 'gemma-3-1b' }); ok(list() === 'lfm3', 'a model that is no longer in the list is forgotten');
  await open({ device: 'pc' }); ok(list() === 'e4b', 'a big computer still gets the big one');
  await open(); await load(); await pick('agent-qwen'); ok(page.run('selectedLocalModel') === 'lfm3' && /^LFM3/.test(named()) && page.toasts.some(t => /^Model changed to Qwen3\.5 2B/.test(t)), 'picked while another one runs: that one still answers, and its name stays there');
  await setup(); ok(list() === 'agent-qwen' && /^LFM3/.test(named()), 'the list keeps the new choice');
  page.run('unloadLocalModel()'); await load(); ok(runs() === 'agent-qwen' && loads() === 'lfm3, agent-qwen', 'Unload and Load bring it');
  await open({ picked: TINY }); page.el('forceWasm').checked = true; await setup(); ok(page.el('forceWasm').checked === true, 'opening Setup does not take the tick away from Force WASM');
  await open(); page.el('forceWasm').checked = true; await setup(); ok(page.el('forceWasm').checked === false, 'for a model that cannot run that way it does, or Load would refuse it');

  // ---- the engine under the model: Gemma runs on the newer one, and on the older one where the newer cannot be had
  const engine = async (o, { kept = false, cdn = true } = {}) => { await open({ device: 'pc', ...o }); page.run('var __eng = [], __spawn = spawnInferenceWorker; spawnInferenceWorker = (own) => { __eng.push(own || 4.2); return __spawn(own); };');
    page.run('caches').match = async (u) => (kept && String(u).includes('transformers@4.4.0') ? {} : undefined); const hf = page.reply; page.reply = async (url, q) => { if (!/transformers@/.test(url)) return hf(url, q); if (!online || !cdn) throw new Error('offline'); return { ok: true }; };
    await load(); return page.run('__eng.join()') + ' ' + runs(); };
  ok(await engine({}) === '4.4.0 e4b', 'with a connection Gemma gets the newer engine');
  ok(await engine({ net: false, here: { e4b: 5 } }) === '4.2 e4b', 'without one, and the newer never fetched, the older one does the work');
  ok(await engine({ net: false, here: { e4b: 5 } }, { kept: true }) === '4.4.0 e4b', 'without one, and the newer one is here: that one');
  ok(await engine({ here: { e4b: 5 } }, { cdn: false }) === '4.2 e4b', 'and the same when only the engine cannot be reached');
  ok(await engine({ net: false, here: { [QWEN]: 1.5 }, picked: 'agent-qwen' }) === '4.4.0 agent-qwen', 'a model that only runs on the newer engine is never given the older one');

  // ---- what is on the device
  await open({ net: false, here: { [QWEN]: 1.5 } }); await load(); ok(runs() === 'agent-qwen' && loads() === 'agent-qwen' && /^Qwen/.test(named()) && page.toasts.some(t => /LFM3 1\.7B cannot be fetched now\. Qwen3\.5 2B is on this device already/.test(t)), 'no connection and Qwen on the device: Qwen answers, and she says why');
  ok(page.run(`localStorage.getItem('sophiaLocalModel')`) === null, 'that is no choice of theirs');
  await say('work was long today', 'That was a long one.'); ok(/That was a long one/.test(chat()), 'and it answers');
  await open({ net: false, here: { [WAS]: 1.5 } }); await load(); ok(loads() === 'agent-qwen (older files)' && runs() === 'agent-qwen', 'the files of the last version do as well');
  await open({ here: { [QWEN]: 1.5 } }); online = false; await load(); ok(loads() === 'agent-qwen', 'also when the browser thinks there is a connection');
  await open({ net: false, here: { [QWEN]: 1.5, [TINY]: 0.3 } }); await load(); ok(loads() === 'agent-qwen', 'the smallest one only when there is nothing else');
  await open({ net: false, here: { e4b: 5, [QWEN]: 1.5 } }); await load(); ok(loads() === 'agent-qwen', 'and none that is too big for the device while a fitting one is there');
  await open({ net: false, here: { [QWEN]: 0, [TINY]: 0.3 } }); await load(); ok(loads() === 'tiny', 'two small files are no model');
  await open({ net: false, here: { [QWEN]: 0.2, [TINY]: 0.3 } }); await load(); ok(loads() === 'tiny', 'nor is a download that broke off');
  await open({ net: false, here: { [QWEN]: 1.5 } }); for (const u in files) files[u] = null; await load(); ok(loads() === 'agent-qwen', 'a browser that does not tell the sizes is believed');
  await open({ net: false, picked: 'agent-lite', here: { [QWEN]: 1.5 } }); await load(); ok(runs() === 'agent-qwen' && page.run(`localStorage.getItem('sophiaLocalModel')`) === 'agent-lite', 'a picked model that is not here waits for a connection; it stays picked');
  await open({ net: false, here: { lfm3: 1.1, [QWEN]: 1.5 } }); await load(); ok(loads() === 'lfm3', 'the chosen one is here: nothing changes');
  await open({ net: false }); await load(); ok(!runs() && /could not be fetched\. Is there a connection\?/.test(page.el('localModelStatus').textContent) && !page.toasts.some(t => /remote API/i.test(t)) && page.el('inferenceBadgeText').textContent === 'Model failed', 'nothing on the device and no connection: said plainly, and no talk of a server');
  await open({ here: { [QWEN]: 1.5 } }); await load(); ok(loads() === 'lfm3' && page.toasts.some(t => /LFM3 1\.7B is on its way \(~1\.1 GB\)\. Qwen3\.5 2B is on this device already/.test(t)), 'with a connection the better one is fetched, and she says that Qwen is here');
  await open({ here: { [TINY]: 0.3 } }); await load(); ok(loads() === 'lfm3' && !page.toasts.some(t => /on this device already/.test(t)), 'the smallest one is not recommended to anybody');
  await open({ device: 'pc', here: { lfm3: 1.1 } }); await load(); ok(loads() === 'e4b', 'and a big computer fetches the big one');

  // ---- out of graphics memory
  const good = async (n = 2) => { for (let i = 0; i < n; i++) await say('work was long today ' + i, 'That was a long one, number ' + i + '.'); };
  for (const streaming of [true, false]) for (const how of [OOM, SUBMIT, BUFFER, LOST]) {
    await open({ streaming }); await load(); await good(); await say('my sister rang about the baby', { begun: 'The', die: how }, 'How is the baby doing?');
    ok(loads() === 'lfm3, lfm3' && /How is the baby doing\?/.test(chat()) && !/⚠️|server/.test(chat()) && !empty() && free(), `${streaming ? 'streaming' : 'whole'}: "${how.slice(0, 34)}" brings the same model back, and she answers`);
  }
  for (const plain of ['Invalid array length', 'Integer overflow in OrtRun']) { await open(); await load(); await good(); await say('my sister rang about the baby', { die: plain }); ok(loads() === 'lfm3' && /The model on this device gave no answer this time\. Your words are back in the box\./.test(chat()) && !/server/.test(chat()) && box() === 'my sister rang about the baby', `"${plain}" loads nothing again; the words are back in the box`); }
  await say(box(), 'How is the baby doing?'); ok(/How is the baby doing\?/.test(chat()) && page.run(`chatHistory.filter(m => m.content === 'my sister rang about the baby').length`) === 1 && box() === '', 'sent once more she answers, and heard it once');
  await open({ net: false, here: { lfm3: 1.1 } }); await load(); await say('hello there', { begun: 'The', die: OOM });
  ok(loads() === 'lfm3, tiny' && /The model on this device stopped\. Load it again in Setup\. Your words are back in the box\./.test(chat()) && !/server/.test(chat()) && box() === 'hello there' && free() && page.el('inferenceBadgeText').textContent !== 'Uses a server', 'gone at the first reply and nothing else here: she says that the model stopped');
  await load(); ok(runs() === 'lfm3', 'and Load brings it back, it is not refused');
  await open(); await load(); await good(); page.noReturn = 'session failed'; await say('my sister rang', { die: OOM }); ok(/The model on this device stopped/.test(chat()) && !/server/.test(chat()) && free(), 'the same when it never comes back');
  await open(); await load(); await good(); script.push({ begun: 'That', wait: true }); type('my sister rang'); page.run('sendMessage()'); await page.tick(300); page.run('unloadLocalModel()'); await page.tick(500);
  ok(/The model on this device stopped/.test(chat()) && !/server/.test(chat()) && free() && !empty() && loads() === 'lfm3', 'and when they press Unload while she writes');
  type('hello again'); page.run('sendMessage()'); await page.tick(2000); ok(loads() === 'lfm3' && /Load a model in Setup first/.test(chat()) && box() === 'hello again', 'put away on purpose, it is not fetched back by the next message');
  { const mine = async () => { throw new Error('offline'); }; await open({ server: mine }); await load(); await say('hello there', { die: 'Invalid array length' }); ok(/Your server gave no answer\. Check its address in Setup/.test(chat()), 'who has a server of their own, and that failed last, hears about the server'); }
  await open(); await load(); await good(); await say('my sister rang', { die: OOM }, { die: OOM }, 'I am here.'); ok(loads() === 'lfm3, lfm3, tiny' && /I am here\./.test(chat()), 'it gives up again at once: the small one on the processor answers');
  await open(); await load(); await good(); await say('my sister rang', { die: OOM }, { die: 'Invalid array length' }); ok(loads() === 'lfm3, lfm3' && runs() === 'lfm3' && /gave no answer this time/.test(chat()), 'it is back, and something else goes wrong: no smaller model for that');
  { let sent = 0; await open({ server: async () => { sent++; throw new Error('offline'); } }); await load(); await good(); page.run(`handleWorkerMessage('genError', '${LOST}', { oom: true, phase: 'decode', generations: 2 })`); await say('my sister rang', 'How is she?'); ok(loads() === 'lfm3, lfm3' && !sent && /How is she\?/.test(chat()), 'this device first: it is fetched back before a message goes to their server'); }
  await open(); await load(); await good(1); page.run(`handleWorkerMessage('genError', '${LOST}', { oom: true, phase: 'decode', generations: 1 })`); await say('hello there'); ok(/The model on this device stopped\. Load it again in Setup\./.test(chat()) && !/Load a model in Setup first/.test(chat()) && box() === 'hello there', 'stopped, and not fetched back by itself: she does not ask for a first model');
  await open(); await load(); await good(); await say('my sister rang', { die: OOM }, { die: OOM }, 'I am here.');
  await setup(); ok(runs() === TINY && list() === TINY && page.run(`localStorage.getItem('sophiaLocalModel')`) === null, 'the list says so, and nobody is left with it on the next visit');
  await open(); page.noReturn = 'WebGPU: out of memory'; await load(); ok(page.el('forceWasm').checked === false && /could not take LFM3 1\.7B/.test(page.el('localModelStatus').textContent), 'no memory for it at all: she says so, and Load is not blocked by a tick nobody set'); page.noReturn = null; await load(); ok(runs() === 'lfm3', 'so it can be tried again');

  // ---- more ways of dying, and what only looks like one
  for (const how of ['Array buffer allocation failed', 'WebAssembly.Memory.grow(): Maximum memory size exceeded', 'VK_ERROR_OUT_OF_HOST_MEMORY', 'Queue submit failed: DXGI_ERROR_DEVICE_REMOVED', 'Aborted(OOM)']) { await open(); await load(); await good(); await say('my sister rang', { begun: 'The', die: how }, 'How is she?'); ok(loads() === 'lfm3, lfm3' && /How is she\?/.test(chat()) && !/⚠️/.test(chat()), `"${how}" is a dead session too: the model comes back`); }
  for (const how of ['Could not read the picture of the living room', 'zoom level must be positive', 'input_ids is required']) { await open(); await load(); await good(); await say('my sister rang', { die: how }); ok(loads() === 'lfm3' && box() === 'my sister rang', `"${how}" is not`); }
  const PERSON = 'I am a person just like you, with a body and a mum.';
  for (const streaming of [true, false]) {
    await open({ streaming }); await load(); await good(); await say('are you a real person', PERSON, { begun: 'The', die: LOST }, 'No, I am a program, and I am here to listen.');
    ok(loads() === 'lfm3, lfm3' && /No, I am a program/.test(last().content) && !/a body and a mum/.test(chat() + last().content) && free() && !empty(), `${streaming ? 'streaming' : 'whole'}: lost while she says something better: the draft with the fault in it is not shown after all`);
    for (const [asks, draft] of [['are you a real person', PERSON], ['work was fine', 'The card I pulled for you is Death, upright.'], ['does 528 heal my back', 'Yes, 528 Hz heals your back and repairs your DNA.']]) { await open({ streaming }); await load(); await good(); await say(asks, draft, { die: 'Invalid array length' }); ok(loads() === 'lfm3' && !/a body and a mum|is Death, upright|heals your back/.test(chat()) && /computer program, not a person|I'm listening|Nobody has shown that it does anything/.test(last().content) && free() && !empty(), `a true line of the page stands there when saying it better fails in another way, not "${draft.slice(0, 30)}"`); }
    await open({ streaming }); await load(); await good(); await say('my nan is here', 'How lovely. Is she staying long?', { die: LOST }); ok(log.filter(l => l === 'asked').length === 3 && last().content === 'How lovely. Is she staying long?', 'a good reply needs no second try'); script.length = 0;
    await open({ streaming }); await load(); await good(); await say('are you a real person', PERSON, 'No, I am a program, and I am here to listen.'); ok(loads() === 'lfm3' && /No, I am a program/.test(last().content) && log.filter(l => l === 'asked').length === 4, 'not lost: nothing is loaded or asked again');
  }
  const stumble = () => page.run("localInference.worker.onerror({ message: 'Uncaught RuntimeError: memory access out of bounds' })");
  await open(); await load(); await good(); script.push({ begun: 'The', wait: true }, { say: 'How is she?' }); type('my sister rang'); page.run('sendMessage()'); await page.tick(300); stumble(); await page.tick(100000); const still = loads(); await page.tick(100000);
  ok(still === 'lfm3' && loads() === 'lfm3, lfm3' && /How is she\?/.test(chat()) && free() && !empty(), 'the worker dies without a word while she writes: after three silent minutes the model comes back, nobody waits for ever');
  await open(); await load(); await good(); script.push({ say: 'How is she?', wait: true }); type('my sister rang'); page.run('sendMessage()'); await page.tick(300); stumble(); await page.tick(20000); page.go(); await page.tick(400000);
  ok(loads() === 'lfm3' && /How is she\?/.test(chat()) && free() && page.el('inferenceBadgeText').textContent === 'On this device', 'an error that did no harm: her reply goes on, and nothing says that the model failed');
  await say('hello again', 'Hello you.'); ok(loads() === 'lfm3' && /Hello you\./.test(chat()), 'and so does the next one');
  await open(); await load(); await good(); { const old = page.run('localInference.worker'); page.run(`handleWorkerMessage('genError', '${LOST}', { oom: true, phase: 'decode', generations: 2 })`); page.loadTime = 4000; script.push({ say: 'How is she?' }); type('my sister rang'); page.run('sendMessage()'); await page.tick(1000); old.onerror({ message: 'late' }); await page.tick(8000); } ok(loads() === 'lfm3, lfm3' && /How is she\?/.test(chat()), 'a late error from the one that was put away does not spoil the new one');
  const button = async () => { page.run('loadLocalModelManual()'); await page.tick(2000); };
  await open(); await load(); await good(1); await pick('agent-qwen'); page.run(`handleWorkerMessage('genError', '${LOST}', { oom: true, phase: 'decode', generations: 1 })`); await button(); ok(list() === 'agent-qwen' && runs() === 'agent-qwen' && loads() === 'lfm3, agent-qwen', 'picked while another one ran, and that one stopped: Load brings what the list shows');
  await open(); await load(); await good(); await pick('agent-qwen'); page.run(`handleWorkerMessage('genError', '${LOST}', { oom: true, phase: 'decode', generations: 2 })`); await say('hello love', 'Hello you.'); ok(runs() === 'lfm3' && /^LFM3/.test(named()) && list() === 'agent-qwen', 'the one that stopped comes back for the message, and the list keeps what was picked');
  await open(); await load(); await good(); page.run("currentFiles = [{ name: 'cat.jpg', icon: 'P', type: 'image', data: 'data:image/png;base64,AAAA' }]"); await say('', { die: 'Invalid array length' }); ok(page.run('currentFiles.length') === 1 && /What you sent is back below\./.test(chat()) && !/Your words/.test(chat()), 'only a picture, and no answer: the picture is back');

  // ---- this device first, then a server
  for (const streaming of [true, false]) {
    let sent = 0, n = 0; const mine = async () => { sent++; n = 0; return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: 'From your server: hello.' } }] }), body: { getReader: () => ({ read: async () => n++ ? { done: true } : { value: Buffer.from('data: {"choices":[{"delta":{"content":"From your server: hello."}}]}\n') } }) } }; };
    await open({ streaming, server: mine }); await load(); await say('hello there', { begun: 'The', die: OOM }); ok(loads() === 'lfm3' && sent === 1 && /From your server: hello\./.test(chat()) && !/The From/.test(chat()) && free(), `${streaming ? 'streaming' : 'whole'}: no memory at the first reply and a server of their own: that one answers, and no small model is fetched`);
    await open({ streaming, server: mine }); await load(); await good(); sent = 0; await say('my sister rang', { die: OOM }, 'How is she?'); ok(loads() === 'lfm3, lfm3' && !sent && /How is she\?/.test(chat()), 'but this device gets its second try first');
  }
  await open({ server: async () => { throw new Error('offline'); } }); await load(); await say('hello there', { begun: 'The', die: OOM }); ok(loads() === 'lfm3' && /The model on this device stopped, and your server gave no answer\./.test(chat()) && box() === 'hello there', 'both gone: both are named');

  // ---- the chip gives up after the card
  const CARD = 'Let me pull a card for you.', cards = () => page.chat().filter(t => /Sophia reached for this/.test(t)).length;
  for (const streaming of [true, false]) for (const begun of ['', 'The']) {
    await open({ streaming }); await load(); await good(); await say('my mate is moving to canada', CARD, { begun, die: LOST }, 'And here it is, a card about moving on.');
    ok(cards() === 1 && /And here it is/.test(chat()) && loads() === 'lfm3, lfm3' && !empty() && free() && /And here it is/.test(last().content) && !!last().reached, `${streaming ? 'streaming' : 'whole'}: lost while she ${begun ? 'speaks about' : 'reads'} the card she drew: the model comes back and she speaks`);
  }
  for (const first of [[], [CARD]]) {      // the care card wins over the reload as well
    await open(); await load(); await good(); script.push(...first.map(say => ({ say })), { begun: 'The', die: LOST }, { say: 'And here it is.' }); page.loadTime = 4000; type('my mate is moving to canada'); page.run('sendMessage()'); await page.tick(1500); const coming = page.run('localInference.loading'), asked = log.filter(l => l === 'asked').length;
    type('i want to kill myself'); page.run('sendMessage()'); await page.tick(8000);
    ok(coming && page.el('careCard').classList.contains('active') && log.filter(l => l === 'asked').length === asked && !/And here it is|I lost my words|⚠️|kill/.test(chat()) && free() && !empty(), `the care card comes up while the model is fetched back ${first.length ? 'after a card' : 'for a reply'}: nothing more is said`);
  }
  for (const streaming of [true, false]) for (const [what, r] of [['an ordinary error', { begun: 'The', die: 'Invalid array length' }], ['nothing at all', { say: ' ' }]]) {
    await open({ streaming }); await load(); await good(); await say('my mate is moving to canada', CARD, r);
    ok(cards() === 1 && !empty() && free() && /It is here, just above\. I lost my words/.test(chat()) && last().reached && last().riff === true, `${streaming ? 'streaming' : 'whole'}: ${what} after the card: no empty box, a plain sentence, and she knows what was drawn`);
  }
  await say('i wonder what this year has in store', 'A whole year of it. What do you hope for?'); ok(cards() === 1, 'so the next turn brings no second card unasked');
  await say('what did that card mean', 'It speaks of a move.'); ok(/just now|drew|reached|card/i.test(page.last) && page.last.includes(page.run(`chatHistory.filter(m => m.reached).pop().reached.split(' - ')[0].split(',')[0]`)), 'and asked about it she has it before her');
  await open(); await load(); await say('draw me a card', { die: 'Invalid array length' }); ok(page.chat().some(t => /Tarot/.test(t)) && !!last().reached && box() === '' && /stays just above, and you can ask me about it/.test(chat()), 'a card they asked for, and no words at all: the card stays known, it is not drawn twice');
  await open({ server: async () => ({ ok: true, status: 200, json: async () => ({ choices: [{ message: { content: '' } }] }) }), streaming: false }); page.run(`config.inferenceMode = 'remote'`); await say('hello there'); ok(/I lost my words just now\. Please say that once more\./.test(chat()) && !empty(), 'a server that answers with nothing: no empty box either');
  { const s = {}; await open({ server: async () => ({ ok: true, status: 200, body: { getReader: () => ({ read: async () => { if (s.n) throw new Error('network'); s.n = 1; return { value: Buffer.from('data: {"choices":[{"delta":{"content":"Half of"}}]}\n') }; } }) } }) }); page.run(`config.inferenceMode = 'remote'`); await say('hello there'); ok(free() && !/Half of/.test(chat()) && /Your server gave no answer/.test(chat()) && box() === 'hello there', 'a server that breaks off halfway: the half reply does not stay open for the next one to be written into'); }

  // ---- typed while the model comes back
  const gone = async () => { await open(); await load(); await good(); page.run(`handleWorkerMessage('genError', '${LOST}', { oom: true, phase: 'decode', generations: 2 })`); page.loadTime = 4000; type('anyway im home now'); page.run('sendMessage()'); await page.tick(1000); };
  for (const [now, what] of [['anyway im home now, and my sister rang about the baby', 'a sentence'], ['anyway im home now, and my sis', 'half a word'], ['', 'nothing']]) { await gone(); type(now); await page.tick(6000); ok(runs() === 'lfm3' && box() === now && !/anyway/.test(chat()) && page.toasts.some(t => /The model is back\. Send when you are ready\./.test(t)) && free(), `${what} in the box when it is back: nothing is sent, and it stays`); }
  await gone(); type('anyway im home now, and my sister rang about the baby'); await page.tick(6000); script.push({ say: 'How is she?' }); page.run('sendMessage()'); await page.tick(3000); ok(/and my sister rang about the baby/.test(chat()) && /How is she\?/.test(chat()) && box() === '', 'and Send sends the whole of it');
  await gone(); type('anyway im home now and i want to kill myself'); await page.tick(6000); const asked = log.length; page.run('sendMessage()'); await page.tick(500); ok(page.el('careCard').classList.contains('active') && log.length === asked && !/kill/.test(chat()), 'what was added is read by the care check before anything goes anywhere');
  for (const now of ['anyway im home now ', 'anyway im home now\n']) { await gone(); type(now); await page.tick(6000); ok(/anyway im home now/.test(chat()) && /I hear you\./.test(chat()) && box() === '', 'only a space or a new line was added: it is sent'); }
  await gone(); await page.tick(6000); ok(/anyway im home now/.test(chat()) && /I hear you\./.test(chat()) && box() === '', 'nothing typed meanwhile: it is sent, as before');
  await open(); await load(); page.run(`handleWorkerMessage('genError', '${LOST}', { oom: true, phase: 'decode', generations: 2 }); localInference.generations = 2`); await pick('agent-qwen'); type('hello'); page.run('sendMessage()'); await page.tick(3000); ok(loads() === 'lfm3' && /Load a model in Setup first/.test(chat()) && page.run('selectedLocalModel') === 'agent-qwen', 'who picks another model after that gets no old one back');
  await open(); await load(); type('i was just about to tell you'); page.run(`castingSession = [{ kind: 'runes', label: 'Runes', result: { success: true, result: { runes: [{ name: 'Uruz', meaning: 'strength' }] } }, question: '' }]; weaveCastingSession()`); await page.tick(3000); ok(box() === 'i was just about to tell you' && /I cast this in the app/.test(chat()), 'a reading sent from the side panel leaves what they were typing in the box');
  await open({ server: async () => { throw new Error('offline'); } }); await load(); await good(); page.run(`handleWorkerMessage('genError', '${LOST}', { oom: true, phase: 'decode', generations: 2 })`); type('i was just about to tell you'); page.run(`castingSession = [{ kind: 'runes', label: 'Runes', result: { success: true, result: { runes: [{ name: 'Uruz', meaning: 'strength' }] } }, question: '' }]; weaveCastingSession()`); await page.tick(5000); ok(box() === 'i was just about to tell you' && /I cast this in the app/.test(chat()) && /I hear you/.test(chat()), 'also when the model had to come back first');

  // ---- the chat is cleared
  for (const streaming of [true, false]) {
    await open({ streaming }); await load(); page.run('var __again = 0; location.reload = () => { __again++; }'); script.push({ say: 'Well, that is between you and him.', wait: true }); type('dont tell anyone but im leaving my husband'); page.run('sendMessage()'); await page.tick(300);
    const typed = streaming ? /between you and him/.test(chat()) : true; page.run('clearChat()'); page.go(); await page.tick(6000);
    ok(typed && page.run('__again') === 1 && page.run(`localStorage.getItem('sophiaUnifiedHistory')`) === null && page.run('chatHistory.length') === 0 && log.includes('stop'), `${streaming ? 'streaming' : 'whole'}: cleared while she writes, nothing of the old talk is saved again`);
  }
  await open(); await load(); page.give('confirm', () => false); script.push({ say: 'Well, that is between you and him.', wait: true }); type('im leaving my husband'); page.run('sendMessage()'); await page.tick(300); page.run('clearChat()'); page.go(); await page.tick(3000);
  ok(/between you and him/.test(chat()) && /between you and him/.test(page.run(`localStorage.getItem('sophiaUnifiedHistory')`)), 'and on Cancel her reply goes on and is kept');
  ok.done();
})();
