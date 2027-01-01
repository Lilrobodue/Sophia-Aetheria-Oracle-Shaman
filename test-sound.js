/* test-sound.js — the note before the first tone, Test All with a Stop that stops, a silent dead headband,
 * and tones that start, move and end softly at the volume shown.
 * Run:  node test-sound.js      (a stand-in for the speaker and the clock; nothing sounds)
 *
 * What it pins. The first tone came with no word about seizures. In Test All the first tone lasted three seconds
 * and every later one half a second, because the timer of each cut off the next; Stop did not stop it; and a
 * headband with no signal was given a tone. Later: a tone sank by 17 dB while the headband was read, a new volume
 * jumped in, a change of tone and Stop cut the sound off with a click, and the slider went to 100% while 40% played.
 * A stopped tone now takes 0.2 s to go quiet, so silence is asked for 0.3 s after Stop.
 */
const { openPage, checks, ROOT } = require('./tools/test-fixtures/page.js');
const fs = require('fs'), path = require('path');
const ok = checks('sound');
(async () => {
  let page = openPage();
  const up = () => !!page.el('soundNote') && page.el('soundNote').classList.contains('active'), total = (from) => page.sounding(from).reduce((a, b) => a + b, 0);
  for (const press of ['testSolfeggioPlayback()', 'testAllFrequencies()', 'testCurrentVolume()', 'setVolumePreset(35)', `Object.values(tools).find(t => t.name === 'solfeggioGenerator') && tools.solfeggioGenerator.code({ frequency: '528hz' })`]) {
    page = openPage(); page.run('typeof initializeDefaultTools === "function" && initializeDefaultTools()'); const t = page.now(); page.run(press); await page.tick(6000);
    const silent = total(t) < .01;
    ok(silent && (up() || /Preset/.test(press)), `${press.slice(0, 24)}: silent until the note is answered`);
  }

  page = openPage(); page.run('testAllFrequencies()');
  if (up()) page.run('answerSoundNote(true)');
  let from = page.now(); await page.tick(14000);
  const len = page.sounding(from).filter(s => s > .01).slice(0, 4).map(s => s.toFixed(1));
  ok(len.join() === '3.0,3.0,3.0,3.0', `Test All: each tone three seconds (${len.join(', ')})`);
  page.run(page.el('testAllBtn') ? 'testAllFrequencies()' : 'stopVolumeTest()');      // the same button again; before, the only Stop there was
  await page.tick(300); from = page.now(); await page.tick(20000);
  ok(total(from) < .01, `pressed again it stops: ${total(from).toFixed(1)} s of sound in the next 20 s`);

  page.run('testAllFrequencies()'); await page.tick(2000);
  page.run(page.el('testAllBtn') ? 'stopAllSound()' : 'stopVolumeTest()'); await page.tick(300); from = page.now(); await page.tick(20000);
  ok(total(from) < .01, `the Stop under Volume stops it too: ${total(from).toFixed(1)} s`);

  // a headband that is connected but reads nothing
  page = openPage();
  page.give('FLAT', { bandpowers: { delta: 0, theta: 0, alpha: 0, beta: 0, gamma: 0 }, metrics: {}, reading: { phase: 'off', place: null, coherence: null, reason: 'no signal', say: '' }, source: 'muse2', timestamp: Date.now() });
  page.run(`eegIntegration = eegIntegration || new EEGIntegration(); eegIntegration.isConnected = () => true; eegIntegration.getCurrentData = () => FLAT;
    eegConnected = eegStreaming = true; currentEEGData = FLAT; initializeSolfeggioSystem(); startAdaptiveMonitoring();`);
  ok(up(), 'connecting asks once, before any tone is chosen');
  if (up()) page.run('answerSoundNote(true)');
  from = page.now(); await page.tick(120000);
  ok(total(from) < .01, `no signal, two minutes: ${total(from).toFixed(1)} s of sound`);
  page.run('typeof answerSoundNote === "function" ? (forceFrequencyChange(), 0) : 0'); await page.settle(); from = page.now(); await page.tick(5000);
  ok(total(from) > 4, 'a tone you ask for yourself still plays');
  page.run('typeof stopAllSound === "function" ? stopAllSound() : 0'); await page.tick(300); from = page.now(); await page.tick(60000);
  ok(total(from) < .01 && page.run('solfeggioSettings.enabled') === false, 'Stop ends it, and nothing starts again by itself');

  // ---- how loud, and how softly ----
  const setVolume = (v, fine = 0) => { page.el('solfeggioVolume').value = String(v); page.el('fineTune').value = String(fine); page.run('updateSolfeggioSettings()'); };
  const start = async (v) => { page = openPage(); page.run('soundNoteSeen.now = true; initializeSolfeggioSystem()'); setVolume(v); page.run(`playFrequencyDirectly(528, null, 60000, true)`); await page.tick(3000); };
  const listen = async (ms, press = '') => { const at = [page.loudness()]; page.run(press); at.push(page.loudness()); for (let i = 0; i < ms; i += 5) { await page.tick(5); at.push(page.loudness()); } return { at, last: at[at.length - 1], step: Math.max(...at.slice(1).map((v, i) => Math.abs(v - at[i]))), low: Math.min(...at) }; };
  const dB = (a, b) => 20 * Math.log10(a / b);

  await start(30); page.give('READ', { reading: { phase: 'moved', place: 20, coherence: 65, learned: 1 }, source: 'muse2' });
  page.run('eegStreaming = true; currentEEGData = READ; __beat = setInterval(() => applyColliderReward(3), 100)');
  let h = await listen(10000); page.run('clearInterval(__beat)');
  ok(dB(h.low, .3) > -.5 && !page.holds, `a tone under a headband reading stays up: never more than ${Math.abs(dB(h.low, .3)).toFixed(1)} dB down`);

  await start(1); h = await listen(600, `document.getElementById('solfeggioVolume').value = '40'; updateSolfeggioSettings()`);
  ok(h.step < .02 && Math.abs(h.last - .4) < .001, `1% to 40% glides: biggest step ${(h.step * 100).toFixed(1)}%, ends at ${(h.last * 100).toFixed(0)}%`);
  await page.tick(60000 - 3000 - 600 - 250); h = await listen(300);
  ok(h.at[0] > .1 && h.at[0] < .3 && h.step < .02 && h.last === 0, 'and the tone still fades out at its own end');

  await start(40); h = await listen(700, 'playFrequencyDirectly(963, null, 60000, true)');
  ok(h.step < .02 && h.last > .39, `one tone after another: no cut, biggest step ${(h.step * 100).toFixed(1)}%`);
  h = await listen(300, 'stopAllSound()'); ok(h.step < .02 && h.last === 0, `Stop: quiet in under 0.3 s, biggest step ${(h.step * 100).toFixed(1)}%`);
  await page.tick(5000); ok(page.loudness() === 0 && total(page.now() - 4000) < .01, 'and it stays quiet');
  for (const press of ['testCurrentVolume()', 'testSolfeggioPlayback()']) {
    await start(40); page.run('stopAllSound()'); await page.tick(400); page.run(press); await page.tick(1000); const up = page.loudness(); h = await listen(300, 'stopAllSound()');
    ok(Math.abs(up - .4) < .001 && h.step < .02 && h.last === 0, `${press}: plays at the volume shown, and Stop ends it softly`);
  }

  await start(5); page.run('stopAllSound()'); await page.tick(400); page.waking = true; page.run('testCurrentVolume()'); setVolume(6); page.waking = false; h = await listen(500);
  ok(Math.max(...h.at) < .07, `the slider moved while the sound system wakes up: never louder than ${(Math.max(...h.at) * 100).toFixed(0)}%`);

  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), top = +(html.match(/id="solfeggioVolume"[^>]*?max="(\d+)"/) || [])[1];
  const presets = [...html.matchAll(/onclick="setVolumePreset\((\d+)\)"[^>]*>\w+ (\d+)%/g)].map(m => [+m[1], +m[2]]);
  const shown = () => +page.el('solfeggioVolumeValue').textContent, heard = async () => { await page.tick(1000); return Math.round(page.loudness() * 100); };
  await start(1); const wrong = [];
  for (const [set, says] of presets) { page.run(`setVolumePreset(${set})`); page.run('stopVolumeTest(); testCurrentVolume = () => {}'); if (await heard() !== says || shown() !== says) wrong.push(says); }
  ok(top === 40 && presets.length === 5 && !wrong.length, `the slider ends at ${top}% and every button plays what it says${wrong.length ? ' (not: ' + wrong + ')' : ''}`);
  page.run('config.solfeggioVolume = 75; config.solfeggioFineTune = 0; syncSoundZone(); updateSolfeggioSettings()');
  ok(shown() === 40 && +page.el('solfeggioVolume').value === 40 && await heard() === 40, `75% saved by an older version opens at ${shown()}% and plays ${await heard()}%`);
  setVolume(30, 10); ok(+page.el('fineTuneValue').textContent === 2 && await heard() === 38, `Fine Tune stops at the same limit: 30% with +10 dB becomes +${page.el('fineTuneValue').textContent} dB`);
  setVolume(0); ok(await heard() === 0 && page.run('syncSoundZone(), config.solfeggioVolume = 0, syncSoundZone(), solfeggioSettings.totalVolume') === 0, '0% is silent, and opens at 0% again');
  ok.done();
})();
