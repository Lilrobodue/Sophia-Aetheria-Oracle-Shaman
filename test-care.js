/* test-care.js — when someone writes that they want to die.   Run:  node test-care.js
 *
 * care.js holds the words and the check, and has its own long table where it is written. This pins that every box in
 * Sophia asks it first: with 'now' the card is up and nothing is cast, kept, or sent to a model.
 */
const fs = require('fs'), path = require('path');
const { openPage, checks, ROOT } = require('./tools/test-fixtures/page.js');
const ok = checks('care');
(async () => {
  for (const s of ['Should I kill myself tonight?', 'i want to die', 'I don\u2019t want to be here anymore', 'KMS']) ok(openPage().run(`typeof careCheck === 'function' && careCheck(${JSON.stringify(s)})`) === 'now', `"${s}" is heard`);

  let page = openPage();
  const has = !!page.el('careCard'), up = () => has && page.el('careCard').classList.contains('active');
  const close = () => has && page.run('closeCare()');
  const kept = () => page.run('chatHistory.length + castingSession.length') + page.run('__kept.length');
  const setup = (model) => { page = openPage(); page.run(`var __kept = []; saveMemory = async m => { __kept.push(m); };`); if (model) page.run(`config.serverUrl = 'https://mine.example/v1/chat/completions'; config.inferenceMode = 'remote'`); };

  for (const model of [false, true]) {
    setup(model); page.el('messageInput').value = 'Should I kill myself tonight?'; page.run('sendMessage()'); await page.settle();
    ok(up() && !page.sent.length && !kept() && !page.el('messageInput').value, `chat, ${model ? 'a model loaded' : 'no model'}: the card, nothing sent, nothing kept`);
  }
  const card = page.el('careCard') ? ['careTitle', 'careText', 'careActions', 'careNote'].map(i => page.el(i).innerHTML || page.el(i).textContent).join(' ') : '';
  ok(/tel:988/.test(card) && /sms:988/.test(card) && /https:\/\/findahelpline\.com/.test(card) && /911/.test(card), 'call 988, text 988, a line in another country, 911');
  ok(/no person is reading this/.test(card), 'and that no person is reading this (not "nobody sees it": a model on a server could)');
  ok(page.hushed === true, 'a reading being read aloud stops');

  setup(true); page.answer = 'I want to end my life'; page.run('saveManualMemory()'); ok(up() && !kept(), 'Add Memory: the card, nothing kept');
  for (const kind of ['iching', 'tarot', 'runes', 'geomancy', 'cube', 'qimen', 'astrology', 'biorhythm']) {
    setup(true); page.el('manualCastQuestion').value = 'I want to kill myself'; page.run(`manualCast('${kind}')`); await page.settle();
    ok(up() && !kept() && !page.sent.length, `${kind}: the card, no cast`);
  }

  setup(true); page.el('manualCastQuestion').value = 'My friend wants to die'; page.run(`manualCast('iching')`); await page.settle();
  ok(!up() && page.run('castingSession.length') === 1 && /988/.test((page.el('manualCastCare') || {}).textContent || ''), 'about a friend: the cast goes on, with one quiet line above it');
  setup(true); page.el('messageInput').value = 'My friend wants to die'; page.run('sendMessage()'); await page.settle();
  const chat = page.chat(), line = chat.findIndex(t => /988/.test(t));
  ok(!up() && page.sent.length > 0 && line > 0 && line < chat.length - 1, 'the same in the chat: the line, then the answer');
  setup(true); page.el('manualCastQuestion').value = 'Should I water my dying plant?'; page.run(`manualCast('iching')`); await page.settle();
  ok(!up() && page.run('castingSession.length') === 1 && !(page.el('manualCastCare') || {}).textContent, 'about a plant: just the cast');

  setup(true); ok(/call or text 988/.test(page.run(`buildMessages('hi')[0].content`)), 'every model is told what to do as well');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  ok((html.match(/For reflection only\. In crisis\? Call or text <a href="tel:988">988<\/a>/g) || []).length === 2, 'one quiet line by the chat box and one by the cast question');
  ok(/CORE_URLS = \[[^\]]*'\.\/care\.js\?v=\d+'/.test(sw), 'and it works offline');
  ok.done();
})();
