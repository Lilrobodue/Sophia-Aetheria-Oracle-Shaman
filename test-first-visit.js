/* test-first-visit.js — nothing set up yet: nothing is sent, and Sophia says what to do. What the first two screens
 * say is true, and less motion is really less motion.   Run:  node test-first-visit.js
 *
 * What it pins. The address the app ships with is an example (YOUR-LINK.lmstudio.ai). A first visitor's words were
 * sent there, once on opening and again on every message, and the only answer was a server error.
 */
const { openPage, checks, ROOT } = require('./tools/test-fixtures/page.js');
const ok = checks('first visit');
(async () => {
  const page = openPage();
  page.run('testConnection()'); await page.settle();
  ok(page.sent.length === 0, `opening the app sends nothing (${page.sent.length})`);

  page.el('messageInput').value = 'Will I find work?';
  page.run('sendMessage()'); await page.settle();
  ok(page.sent.length === 0, `a message sends nothing (${page.sent.length})`);
  const card = page.chat().pop() || '';
  ok(/Load a model in Setup first/.test(card) && /Open Setup/.test(card), 'the chat says "Load a model in Setup first", with a button');
  ok(page.el('messageInput').value === 'Will I find work?', 'what was typed is still in the box');
  page.run('sendMessage()'); await page.settle();
  ok(page.chat().filter(t => /Load a model/.test(t)).length === 1, 'asked twice, said once');

  for (const how of ['generateRemoteResponse([])', 'generateRemoteStreamingResponse([], "x")']) { try { await page.run(how); } catch (e) {} }
  ok(page.sent.length === 0, 'no other way in reaches the example address');

  page.run(`config.inferenceMode = 'local'; config.serverUrl = 'https://mine.example/v1/chat/completions'`);
  page.run('sendMessage()'); await page.settle();
  ok(page.sent.length === 0, 'set to "Local only": nothing goes to a server, even with one filled in');

  page.run(`config.inferenceMode = 'remote'`);
  page.run('sendMessage()'); await page.settle();
  ok(page.sent.length > 0 && page.sent.every(s => s.url.startsWith('https://mine.example/')), 'with an address of your own it is used, and only that one');
  ok(!page.chat().some(t => /Load a model/.test(t)), 'and the note is gone');

  const html = require('fs').readFileSync(require('path').join(ROOT, 'index.html'), 'utf8'), notice = html.slice(html.indexOf('id="disclaimerModal"'), html.indexOf('I Understand', html.indexOf('id="disclaimerModal"')));
  ok(/\(911\)/.test(notice) && /call or text 988/.test(notice), 'the first notice names 988 next to 911');
  page.run('showWelcomeSplash()'); const hello = page.run(`document.getElementById('welcomeSplash').textContent`);
  ok(/kept in this browser\. If you connect a model on a server, what you write is sent there\./.test(hello) && !/don't store or transmit/.test(hello), 'the welcome says where your words go');

  // the moving picture: how often is it drawn in ten seconds, sixty frames each, after the panel was opened twice?
  const drawn = (reduced) => { const p = openPage({ reduced }); p.run('var __n = 0; drawElectrodesWaveforms = () => { __n++; }; drawBrainwaveBands = () => {}; visualizationOpen = true; vizCanvasContexts.electrodes = vizCanvasContexts.brainwaves = {}; startVisualizationLoop(); startVisualizationLoop(); __n = 0');
    for (let f = 1; f <= 600; f++) { const now = p.frames; p.frames = []; now.forEach(g => g && g(1e7 + f * 1000 / 60)); } return p.run('__n'); };
  const [full, less] = [drawn(false), drawn(true)];
  ok(full === 600 && less >= 9 && less <= 11, `ten seconds of the brain wave picture: ${full} drawings, and ${less} for someone who asked for less motion`);
  ok(/@media \(prefers-reduced-motion: reduce\) \{\s*\*, \*::before, \*::after \{ animation: none !important; transition: none !important; scroll-behavior: auto !important; \}/.test(html), 'and nothing pulses, blinks or slides');
  ok.done();
})();
