/* test-reading.js — the headband reading: no signal gives no reading, noise scores low, and both headbands agree.
 * Run:  node test-reading.js      (sophia-reading.js on top of aetheria-reading.js, made-up signals only)
 *
 * What it pins. A flat, stuck or unworn headband used to read "27/27 SUMMIT, 97 to 100%, EXCELLENT"; the same
 * signal gave step 27 on one headband and 23 on the other; and coherence could never pass 41. Later: two sensors
 * with one signal still got a step when the other two were flat.
 */
const G = require('./tools/test-fixtures/signals.js');
const { openPage, checks, ROOT } = require('./tools/test-fixtures/page.js');
const R = require(require('path').join(ROOT, 'sophia-reading.js'));
const ok = checks('reading'), SEC = 256, CH = G.SENSORS;

// Feed seconds of signal, a quarter second at a time, and collect every look.
function play(sensors, opt) {
  const r = R.create(opt), out = []; let t = 1e6;
  for (let i = 0; i < sensors[0].length; i += 64) { t += 250; CH.forEach((c, k) => r.push(c, sensors[k].subarray(i, i + 64), t)); out.push(r.look(t)); }
  return out;
}
const four = f => CH.map((_, i) => f(i));
const n = SEC * 130;
const nothing = {
  'flat': four(() => G.flat(n, 5)), 'stuck at the rail': four(() => G.flat(n, 1000)), 'four hisses': four(i => G.white(n, 15, i + 1)), 'mains hum only': four(() => G.mains(n, 300)),
  'unworn: shared drift and hum': (() => { const drift = G.pink(n, 15, 3), hum = G.mains(n, 20); return four(i => G.add(drift, hum, G.white(n, 4, i + 9))); })(),
};
for (const name in nothing) {
  const o = play(nothing[name]);
  ok(o.every(x => !x.place && x.coherence == null && !x.metrics), `${name}: never a place, never a percentage`);
}
{ // two sensors read, two are flat
  const one = G.pink(n, 12, 3), o = play([one, one, G.flat(n), G.flat(n)]), last = o[o.length - 1];
  ok(o.every(x => !x.place && x.coherence == null) && last.reason === 'same signal', 'two sensors with one signal and two flat ones: never a place');
  ok(['AF7', 'TP9'].every(c => last.contact[c] === 'same') && last.contact.AF8 === 'flat', 'and those two are not called good contact');
  const near = G.add(one, G.pink(n, 2.4, 4)), alike = play([one, near, G.flat(n), G.flat(n)]);   // as alike as the two ears of a real head get
  ok(alike[alike.length - 1].place >= 1 && alike.every(x => x.reason !== 'same signal'), `two sensors that are only much alike (${(R.lowestPair([Array.from(one), Array.from(near)]) || 0).toFixed(2)}) and two flat ones: still read`);
}
{ // a Muse 2 sends the sensors' packets one after another, and a look can fall in between
  const r = R.create({}), one = G.pink(SEC * 60, 12, 3), four = CH.map((_, i) => G.add(one, G.pink(SEC * 60, 1.5, 30 + i))); let t = 1e6, looks = 0, same = 0;
  for (let i = 0; i < SEC * 60; i += 12) { t += 46.875; CH.forEach((c, k) => { if (k === 2) { const v = r.look(t); if (i > SEC * 12) { looks++; if (v.reason === 'same signal') same++; } } r.push(c, four[k].subarray(i, i + 12), t); }); }
  ok(looks > 900 && same === looks, `four sensors with one signal, every look between two packets: seen as one in ${same} of ${looks} looks`);
}
{ // lost packets are filled with a straight line, for each sensor by itself: the table stays a table
  const m = SEC * 90, drift = G.pink(m, 15, 3), hum = G.mains(m, 20); let s = 5; const chance = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const share of [0.01, 0.03, 0.1]) {
    const o = play(four(i => { const x = G.add(drift, hum, G.white(m, 1.5, i + 9)), y = Float32Array.from(x); for (let k = 12; k + 24 <= m; k += 12) if (chance() < share) for (let j = 0; j < 12; j++) y[k + j] = y[k - 1] + (x[k + 12] - y[k - 1]) * (j + 1) / 13; return y; }));
    ok(o.every(x => !x.place) && o[o.length - 1].reason === 'same signal', `on a table with ${share * 100}% of the packets lost: never a place`);
  }
}
{ // the strap drops after a good minute and a half
  const good = four(i => G.pink(SEC * 100, 12, i + 1)), o = play(good.map(x => { const y = new Float32Array(SEC * 110); y.set(x); return y; }));
  ok(o[SEC * 98 / 64].place >= 1, 'worn and still: there is a place');
  ok(!o[o.length - 1].place, 'and it is gone when the sensors go flat');
}
{ // it slips for 20 seconds and goes back on: a few seconds with no place, and the words say why
  const m = SEC * 160, off = [SEC * 100, SEC * 120], o = play(four(i => { const x = G.pink(m, 12, i + 1); return x.map((v, k) => (k >= off[0] && k < off[1] ? 0 : v)); }));
  const at = s => o[Math.floor(s * SEC / 64)], back = o.slice(off[1] / 64 + 8, off[1] / 64 + 80), settling = back.filter(x => x.reason === 'settling');
  ok(!at(115).place && at(115).phase === 'off', 'slipped: no place');
  ok(settling.length > 0 && settling.every(x => !x.place && x.say === 'Touching again. The reading comes back in a few seconds.'), `back on: "${settling.length ? settling[0].say : 'nothing'}"`);
  ok(o.every(x => typeof x.say === 'string' && !/null|undefined|NaN/.test(x.say)), 'never an empty word');
  ok(at(155).place >= 1, 'and then there is a place again');
}
{ // four sensors that have nothing to do with each other
  const co = [], places = [];
  for (let s = 0; s < 3; s++) play(four(i => G.pink(SEC * 240, 12, 10 * s + i + 1))).filter(x => x.times).forEach(x => { co.push(x.coherence); places.push(x.place); });
  co.sort((a, b) => a - b);
  ok(co[co.length >> 1] <= 8 && co[Math.floor(co.length * .95)] <= 30, `unrelated noise: coherence half the time under ${co[co.length >> 1]}%, 19 looks in 20 under ${co[Math.floor(co.length * .95)]}%`);
  ok(Math.max(...co) < 50, `and never as far as the first good word, 50% (highest ${Math.max(...co)}%)`);
  ok(Math.min(...places) > 9 && Math.max(...places) < 19, `steady noise stays by the start, step 14 (${Math.min(...places)} to ${Math.max(...places)})`);
}
{ // in step, with a delay between sensors, so it cannot be one signal seen four times
  const m = SEC * 200, w = G.wave(m, 10, 18, 7);
  const L = play(four(i => { const x = G.pink(m, 8, i + 1), y = w(i * 4); for (let k = SEC * 70; k < m; k++) x[k] += y[k]; return x; })).pop();
  ok(L.coherence >= 60, `sensors moving together: ${L.coherence}%, so "Optimal" (60%) can be reached`);
}
{ // one head, two headbands: other gain, other full scale
  const mk = g => four(i => { const x = G.pink(SEC * 130, 10, i + 1), w = G.wave(SEC * 130, 10, 10, 40 + i)(); return x.map((v, k) => g * (v + (k > SEC * 70 ? w[k] : 0))); });
  const a = play(mk(1), { fullScale: 1000 }).pop(), b = play(mk(.6), { fullScale: 725 }).pop();
  ok(a.place === b.place && JSON.stringify(a.metrics) === JSON.stringify(b.metrics), `Muse 2 and Athena agree: step ${a.place} and ${b.place}`);
}

// ---- in the page: what a dead headband shows, and the demo ----
(async () => {
  const page = openPage();
  page.run(`{ const e = eegIntegration || (eegIntegration = new EEGIntegration()); eegStreaming = eegConnected = true; }`);
  const show = (reading, source) => { page.give('R1', { bandpowers: reading.shares || {}, metrics: reading.metrics || null, reading, source }); page.run('currentEEGData = R1; updateEEGMetrics(R1)'); };
  show(play(nothing.flat).pop(), 'muse2');
  const words = ['readingHead', 'readingMeasured', 'readingAetheria', 'focusValue', 'coherenceValue', 'alphaValue', 'eegQualityStatus'].map(i => page.el(i) ? page.el(i).textContent : '');
  ok(words[0] === 'No reading yet', `flat headband: "${words[0]}"`);
  ok(!/\d+\s*%|SUMMIT|27|EXCELLENT/i.test(words.join(' ')), 'no percentage, no SUMMIT, no EXCELLENT anywhere on the panel');
  ok(page.run('currentAetheriaPosition') === null, 'and no place on the 27 for the tones to follow');

  const demo = R.demoHeadband(), r = R.create({}); let L, t = 0, top = 0;
  for (let i = 0; i < 4 * 200; i++) { t += 250; const x = demo.next(64, i < 4 * 80); CH.forEach(c => r.push(c, x[c], t)); L = r.look(t); if (L.place) top = Math.max(top, L.place); }
  show(L, 'simulation');
  ok(top > 14 && top < 27, `the demo climbs to ${top}, never to 27`);
  ok(page.el('readingDemo').style.display !== 'none', 'and says that it is a demo');
  ok.done();
})();
