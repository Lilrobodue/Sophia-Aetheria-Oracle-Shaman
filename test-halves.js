/* test-halves.js — do the two halves of the head move together?   Run:  node test-halves.js
 *
 * What it pins. The "phase locking" shown before counted what chance, a shared reference and mains hum give
 * for free: a plain hum on every sensor read 1.00. The number shown now (beyondChance) is only the part that
 * arrives with a delay, which none of those can make. The old fields are still recorded, unchanged.
 * Later: on a Muse 2 a look between two sensors' packets made such a delay by itself (one packet is 47 ms), and the
 * A/B test still compared the old number.
 */
const G = require('./tools/test-fixtures/signals.js'), { openPage, checks, ROOT } = require('./tools/test-fixtures/page.js');
require(require('path').join(ROOT, 'spiral-wave.js'));
const ok = checks('halves'), Wave = globalThis.SpiralWaveAnalyzer, N = 512, SEC = 60;

function run(make) {
  const an = new Wave({ sampleRate: 256, windowSize: N }), x = make(256 * (SEC + 2)); let r;
  for (let s = 0; s < SEC; s++) r = an.analyze(Object.fromEntries(G.SENSORS.map((c, i) => [c, Array.from(x[i].subarray(s * 256, s * 256 + N))])), 1000 * (s + 1));
  return { r, sum: an.summarize(r) };
}
const four = f => n => G.SENSORS.map((_, i) => f(n, i));
const top = o => Math.max(...Object.values(o).filter(v => v != null));

let hi = 0, old = 0;
for (let s = 0; s < 4; s++) {
  hi = Math.max(hi, top(run(four((n, i) => G.pink(n, 12, 10 * s + i + 1))).r.beyondChance.halves));
  const ref = run(n => { const z = G.pink(n, 12, 90 + s); return G.SENSORS.map((_, i) => G.add(z, G.pink(n, 12, 10 * s + i + 1))); }).r;
  hi = Math.max(hi, top(ref.beyondChance.halves)); old = Math.max(old, (ref.plvMatrix['AF7-AF8'].gamma.plv));
}
ok(hi < Wave.CLEAR, `noise, and a reference shared by all four: ${hi.toFixed(2)} at most, under the bar of ${Wave.CLEAR} (the old number: ${old.toFixed(2)})`);

const w = run(n => { const g = G.wave(n, 38, 8, 5); return G.SENSORS.map((_, i) => G.add(G.pink(n, 8, i + 1), g(i < 2 ? 1 : 0))); });   // left side one sample later
ok(w.r.beyondChance.halves.gamma >= .25, `gamma that reaches one half 4 ms later is found (${w.r.beyondChance.halves.gamma.toFixed(2)})`);

const hum = run(n => { const h = G.mains(n, 30, 50); return G.SENSORS.map((_, i) => G.add(G.pink(n, 8, i + 1), h)); });
ok(top(hum.r.beyondChance.halves) < Wave.CLEAR, `steady mains hum on every sensor: ${hum.r.beyondChance.halves.gamma.toFixed(2)} (the old number: ${hum.r.plvMatrix['AF7-AF8'].gamma.plv.toFixed(2)})`);
const leak = run(n => { const h = G.wave(n, 46, 25, 3); return G.SENSORS.map((_, i) => G.add(G.pink(n, 8, i + 1), h(i))); }).r.beyondChance;
ok(leak.hum === true && leak.halves.gamma === null && leak.halves.beta === null, 'hum that wavers and leaks into gamma: gamma cannot be read, and no number is made up');
ok(hum.sum.hcr && hum.sum.beyond_chance && hum.sum.beyond_chance.version, 'the record keeps the old fields and names the new one');
{ const an = new Wave({ sampleRate: 256, windowSize: N }), x = G.SENSORS.map((_, i) => G.pink(256 * 6, 12, i + 1)); let r; for (let s = 0; s < 4; s++) r = an.analyze(Object.fromEntries(G.SENSORS.map((c, i) => [c, Array.from(x[i].subarray(s * 256, s * 256 + N))])), 1000 * (s + 1));
  ok(!r.beyondChance.ready, 'a few seconds in: no number yet'); }

// ---- a Muse 2 in the page: four sensors with one shared signal, their packets one after another ----
{
  const n = 256 * 90, one = G.pink(n, 14, 5), x = G.SENSORS.map((_, i) => G.add(one, G.pink(n, 5, 20 + i)));
  const page = openPage(); page.give('X', x);
  page.run(`var e = eegIntegration = new EEGIntegration(); e.lastConnectionMethod = 'bluetooth'; e._startReading(1000); var __seq = 65500, __at = 0, __looks = [], __same = 0;
    { const real = e.spiralAnalyzer.analyze.bind(e.spiralAnalyzer); e.spiralAnalyzer.analyze = (c, t) => { __looks.push([c.AF7, c.AF8, c.TP9, c.TP10].map(a => a[a.length - 1] + ':' + a.length)); __last = c; return real(c, t); }; } var __last;
    // the packet a headband sends: a number, then twelve samples of twelve bits
    function __packet(ch, k, lost) { if (lost) return; const d = new DataView(new ArrayBuffer(20)); d.setUint16(0, (__seq + k) & 0xffff);
      for (let j = 0; j < 12; j += 2) { const q = v => Math.max(0, Math.min(4095, Math.round(v / 0.48828125) + 2048)), a = q(X[ch][k * 12 + j]), b = q(X[ch][k * 12 + j + 1]), o = 2 + j * 1.5; d.setUint8(o, a >> 4); d.setUint8(o + 1, ((a & 15) << 4) | (b >> 8)); d.setUint8(o + 2, b & 255); }
      e.handleRealEEGData(['TP9', 'AF7', 'AF8', 'TP10'][ch], { target: { value: d } }); }`);
  (async () => {
    let top1 = 0, seen = 0, off = 0;
    for (let k = 0; k < n / 12; k++) {
      await page.tick(47); const lost = k % 50 === 7 ? k % 4 : -1;       // now and then a packet of one sensor gets lost
      page.run(`__packet(0, ${k}, ${lost === 0}); __packet(1, ${k}, ${lost === 1}); __before = __looks.length; e._updateSpiralMetrics(Date.now());
        if (__looks.length > __before) { const at = c => X[['TP9', 'AF7', 'AF8', 'TP10'].indexOf(c)]; for (const c of ['AF7', 'AF8', 'TP9', 'TP10']) { const w = __last[c]; if (w.length !== 512 || Math.abs(w[511] - at(c)[${k} * 12 - 1]) > 1) __same++; } }
        __packet(2, ${k}, ${lost === 2}); __packet(3, ${k}, ${lost === 3})`);
      const s = page.run('e.lastSpiral && e.lastSpiral.beyondChance'); if (s && s.ready) { seen++; top1 = Math.max(top1, top(s.halves)); }
    }
    ok(seen > 400 && top1 < Wave.CLEAR, `one shared signal, every look between two packets: ${top1.toFixed(2)} at most, under the bar of ${Wave.CLEAR}`);
    ok(page.run('__looks.length') > 40 && page.run('__same') < page.run('__looks.length') * .2, `the four sensors are cut at the same moment, two full seconds each (${page.run('__looks.length')} looks)`);
    const was = page.run('__looks.length'); page.run(`for (let k = 0; k < 9; k++) __packet(0, ${n / 12 - 9} + k)`);
    await page.tick(2000); page.run(`e._museSeq.TP9 = (e._museSeq.TP9 + 9) & 0xffff; e._updateSpiralMetrics(Date.now())`);
    ok(page.run('__looks.length') === was, 'a sensor more than 0.4 s behind the others is not compared with them');

    // ---- the A/B test ----
    const ab = openPage(); const send = (halves, ready = true) => { ab.give('D', { bandpowers: { alpha: 20, theta: 15 }, metrics: { coherence: .2, meditation: .5 }, spiral: { hcr: { alpha: { hcr: 1.4 }, theta: { hcr: 1.3 } }, beyondChance: { ready, halves } } }); ab.run('abSample(D); abSample(D)'); };
    const rows = () => ab.el('abTestBody').innerHTML.split('<div').filter(r => /Left with right/.test(r)).map(r => r.replace(/^[^>]*>/, '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
    ab.run(`abSetCondition('A')`); for (let i = 0; i < 60; i++) send({ alpha: .3, theta: .1 }); ab.run(`abSetCondition('B')`); for (let i = 0; i < 60; i++) send({ alpha: .1, theta: .1 });
    ab.run('abRefresh()'); ok(rows().length === 2 && rows().every(r => /no reading/.test(r)) && !/HCR/.test(ab.el('abTestBody').innerHTML), `one minute of each: ${rows()[0]}`);
    ok(ab.run('JSON.stringify([abTest.A.halvesAlpha, abTest.B.halvesAlpha])') === '[[30],[10]]', 'one number per full run of 45 looks, and none from a run that began in the other condition');
    for (const c of 'AB') { ab.run(`abSetCondition('${c}')`); for (let i = 0; i < 150; i++) send({ alpha: (c === 'A' ? .3 : .1) + .01 * (i % 7), theta: null }); }
    ab.run('abRefresh()'); ok(/alpha % 3\d ±\d+ 1\d ±\d+/.test(rows()[0]) && /no reading/.test(rows()[1]), `after four minutes of each: ${rows().join(' / ')}`);
    ok.done();
  })();
}
