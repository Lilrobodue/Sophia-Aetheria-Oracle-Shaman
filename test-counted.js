/* test-counted.js — Sophia's days and sums.   Run:  node test-counted.js
 *
 * A small model guesses at dates and at sums, so neither is left to it. sophia-counts.js reads the calendar; for a sum
 * the model only writes down what is to be worked out, the page checks that every number is theirs, and two writings
 * have to come to the same. Here: the calendar, the checks on a written sum, and the whole way through the page.
 */
const fs = require('fs'), path = require('path');
const { openPage, checks, ROOT } = require('./tools/test-fixtures/page.js');
const ok = checks('counted');
globalThis.SophiaSense = require('./sophia-sense.js');
const C = require('./sophia-counts.js'), NOW = new Date(2027, 0, 1, 12);
const day = (t, more = {}) => (C.count(t, { now: NOW, monthFirst: true, ...more }) || {}).line || '';
const LOCAL = `config.inferenceMode = 'local'; selectedLocalModel = 'lfm3'; localInference.ready = true; localInference.webgpuAvailable = true; localInference.worker = { postMessage() {} }; config.streamingEnabled = false; var __asked = [], __sums = [], __written = [], __reply = 'All right.';
  workerGenerate = async (messages, onToken, room, tools, heat, only) => { if (only === 'sum') { __sums.push({ text: messages[messages.length - 1].content, room, heat }); const w = __written.shift(); if (w === 'BROKEN') throw new Error('gone'); onToken(w || 'none'); return; } __asked.push(messages[messages.length - 1].content); onToken(__reply); };`;
(async () => {
  // ---- the calendar
  for (const [t, want] of [['how many days till easter', '86 days (12 weeks and 2 days), on Sunday, March 28, 2027'], ['how many sleeps until christmas', '358 sleeps'], ['what day is the 4th of july this year', 'Sunday, July 4, 2027'], ['whats the date 90 days from now', 'Thursday, April 1, 2027'],
    ['mum was born 3 june 1961 how old is she', 'is 65 now and turns 66 on Thursday, June 3, 2027'], ['in on the 11th of march out on the 18th of march how many nights', '7 nights'], ['30 year mortgage since 2004, what year does it finish', '2034'], ['how long ago was march 3 2020', 'ago'], ['what is the date today', 'Friday, January 1, 2027']])
    ok(day(t).includes(want), `"${t}": ${day(t)}`);
  ok(day('is that a saturday?', { before: [{ role: 'user', content: 'the wedding is june 12' }, { role: 'assistant', content: 'How lovely.' }] }).includes('Saturday, June 12'), '"is that a saturday?" looks back at the date before');
  const easter = [{ role: 'user', content: 'how long till easter' }, { role: 'assistant', content: 'Easter Sunday is in 86 days. That is about twelve weeks and one day.' }];
  ok(day('whats that in weeks', { before: easter }).includes('12 weeks') && day('whats that in weeks', { before: [easter[0], { role: 'assistant', content: 'Not long now!', reached: 'Easter Sunday is in 86 days, on Sunday, March 28, 2027.' }] }).includes('March 28'), 'a follow-up is counted from what the page counted, and not from a "Sunday" in her words');
  ok(!day('the nursery is 58.50 a day and she goes three days a week, whats that for the month', { strict: true }), 'three days a week is no date');
  ok(day('03/04/2027 how many days') !== day('03/04/2027 how many days', { monthFirst: false }), 'March 4 and 3 April: as they write dates where they live');
  ok(!day('i love sundays') && !day('he is 3 and she is 5') && !day('the 2 of us had a good week', { strict: true }), 'no date asked, no date given');

  // ---- units
  const unit = (t) => { const u = C.convert(t); return u ? u.of + ' > ' + Math.round(eval(u.expression) * 100) / 100 + ' ' + u.unit : ''; };
  ok(unit('whats 38.4 in fahrenheit') === '38.4 degrees Celsius > 101.12 degrees Fahrenheit' && unit('minus 5 celsius in fahrenheit') === '-5 degrees Celsius > 23 degrees Fahrenheit' && /6\.21/.test(unit('how many miles is 10 km')) && !unit('i ran 10 km today') && !unit('the oven was at 200 degrees'), 'a unit is turned into the other one, when asked');

  // ---- a written sum counts only when it is made of their numbers
  const read = (w, t, b) => C.read(w, t, b);
  ok(read('3 * 12.50 + 4', '3 tickets at 12.50 and a 4 fee').all && !read('3 * 12.50', '3 tickets at 12.50 and a 4 fee').all, 'a number left out is seen');
  ok(read('3 * 12.50 + 5', '3 tickets at 12.50 and a 4 fee') === null && read('the total is 41.50', '3 at 12.50') === null && read('alert(1)', '1') === null && read('9**9', '9 and 9') === null, 'a number that is not theirs, words and anything else are refused');
  ok(read('90 * (1 + 20/100) / 4', '90 for 4 of us with a 20% tip').value === 27 && read('84.50 / 2', 'split that between me and my ex', 'That comes to 84.50.').value === 42.25 && read('84.50 / 2', 'split that between me and my ex') === null, 'percents, and "that" from the message before');
  ok(C.scale('the rent is 840 and we are 3, but jo pays 50 less because of the small room. what do i pay').expression === '(840 + 50) / 3' && C.scale('rent 1200 split 3 ways but i pay 60 less, what do i pay').expression === '(1200 + 60) / 3 - 60' && C.scale('its for 4 but we are 7, it wants 300g of rice').expression === '300 / 4 * 7' && !C.scale('we are 3 and the rent is 840'), 'an uneven split and a recipe for more people are worked out by the page');
  const settled = async (t, written, before, known, quick) => { let n = 0; const r = await C.settleSum(t, async () => { n++; return written.shift() || 'none'; }, before, known, quick); return [r && (r.unsure ? 'unsure' : r.value), n]; };
  const FEE = '3 tickets at 12.50 and a 4 fee, what is that';
  ok(String(await settled(FEE, ['3*12.50+4', '4 + 3*12.50'])) === '41.5,2', 'two writings that come to the same are believed');
  ok(String(await settled(FEE, ['3*12.50+4'], null, null, true)) === '41.5,1' && String(await settled(FEE, ['3*12.50', '3*12.50+4', '3*12.50+4'], null, null, true)) === '41.5,3', 'a model that is good at it needs one, when nothing is left out');
  ok(String(await settled(FEE, ['3*12.50', '12.50+4', '(3+4)*12.50'])) === 'unsure,3', 'and when none agree, nobody says a number');
  ok(String(await settled('the rent is 840 and we are 3, jo pays 50 less, whats that each', ['840 - 3 * 50', '840 - 3 * 50', '840 - 50 * 3'])) !== '690,2', 'one of three does not pay nearly all of the rent');
  ok(String(await settled('im 7 and my sister is 4', ['none', 'none', '7+4'])) === ',2', 'twice "none": no sum was asked for');

  // ---- through the page
  let page;
  const start = async () => { page = openPage(); page.run('initializeDefaultTools()'); page.run(LOCAL); page.run("localStorage.setItem('sophiaSoundNote', '1')"); for (const [f, api] of [['sophia-feel.bin', 'SophiaFeel'], ['sophia-ear.bin', 'SophiaEar']]) { page.give('__bin', fs.readFileSync(path.join(ROOT, f))); page.run(api + '.read(new Uint8Array(__bin).buffer)'); } await page.settle(); };
  const send = async (t, reply, written = []) => { page.give('__w', written); page.run('__written = [...__w]; __sums = []; __asked = []'); page.give('__r', reply); page.run('__reply = __r'); page.give('__t', t); page.run(`document.getElementById('messageInput').value = __t`); await page.run('sendMessage()'); await page.settle(); return page.run('chatHistory[chatHistory.length - 1].content'); };
  await start();
  let said = await send('how many days until christmas day', 'Only 400 days to go! Are you ready for it?');
  ok(/Christmas Day is in \d+ days/.test(said) && !/400/.test(said) && page.chat().some(t => /Counted/.test(t)) && page.run('turnSense.tool') === 'dayCount', 'the page counts, and a wrong number of hers is replaced: ' + said);
  said = await send('3 tickets at 12.50 each and a 4 booking fee, how much is that', 'That comes to 41.50, a good night out.', ['3*12.50+4', '3 * 12.50 + 4']);
  ok(/41\.50/.test(said) && page.run('__sums.length') === 2 && page.run('__sums[0].room') === 48 && page.chat().some(t => /3 × 12\.50 \+ 4 = 41\.5/.test(t)) && !/Just before/.test(page.run('__sums[0].text')), 'the sum is written twice, worked out by the page and shown: ' + said);
  said = await send('3 tickets at 12.50 each and a 4 booking fee, how much is that', 'That comes to 39.50.', ['3*12.50+4', '3*12.50+4']);
  ok(/41\.5/.test(said) && !/39/.test(said), 'her own slip does not stand: ' + said);
  await send('3 tickets at 12.50 each and a 4 booking fee, how much is that', 'Do you mean three tickets and the fee on top?', ['3*12.50', '12.50+4', '(3+4)*12.50']);
  ok(/not sure that you read it right/.test(page.run('__asked[0]')) && !page.run('turnSense.facts'), 'unsure: she asks what they mean and gives no result');
  await send('3 tickets at 12.50 each and a 4 booking fee, how much is that', 'Let me see.', ['BROKEN']);
  ok(page.run('__asked.length') >= 1 && !page.run('turnSense.facts'), 'the chip gives up in the middle of it: the turn goes on');
  await send('whats 38.4 celsius in fahrenheit', 'That is 101.12 degrees.', []);
  ok(page.run('__sums.length') === 0 && /38\.4 degrees Celsius in degrees Fahrenheit is 101\.12/.test(page.run('turnSense.facts')), 'a unit needs no writing at all');
  await send('we had 3 cats and 2 dogs when i was 9', 'A full house.', ['3+2', '3+2']);
  ok(page.run('__sums.length') === 0 && !page.run('turnSense.facts'), 'numbers in a story are not added up');
  await send('can you text my sister that im running late', 'Done! She knows.', []);
  ok(/cannot call, send, book/i.test(page.run('__asked[0]')), 'an errand for somebody with hands: she is told what she cannot do');
  ok(!/Done!/.test(page.run('chatHistory[chatHistory.length - 1].content')), 'and "Done!" does not stand');
  // louder and softer
  await send('play 528 hz', 'It is on.'); const was = page.run(`document.getElementById('solfeggioVolume').value = 10; updateSolfeggioSettings(); tonePlays()`);
  await send('a bit louder please', 'Up a little.'); const up = +page.run(`document.getElementById('solfeggioVolume').value`);
  await send('too quiet still, louder', 'Up again.'); const top = +page.run(`document.getElementById('solfeggioVolume').value`);
  for (let i = 0; i < 4; i++) await send('louder', 'Yes.'); const most = +page.run(`document.getElementById('solfeggioVolume').value`), note = page.run('__asked[0]');
  await send('softer please', 'Down.'); const down = +page.run(`document.getElementById('solfeggioVolume').value`);
  ok(was && up === 16 && top === 26 && most === 40 && down === 25 && /loudest this page plays/.test(note), `"louder" and "softer" move the tone that plays, never past the limit (${[up, top, most, down]})`);
  page.run('stopAllSound()'); await send('a bit louder please', 'What should be louder?'); ok(+page.run(`document.getElementById('solfeggioVolume').value`) === 25, 'and nothing moves when nothing plays');
  ok.done();
})();
