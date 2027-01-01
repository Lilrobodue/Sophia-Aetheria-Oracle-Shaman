/* test-heart.js — heart rhythm from the beats of a chest strap.   Run:  node test-heart.js
 *
 * What it pins. One early beat used to stop the whole reading (each later beat was compared with the last one
 * kept). Random beats earned "Your heart is finding its resonance" in 107 of 150 five-minute sits. And the
 * coherence, which is a share and runs from 0 to 1, went as high as 5.6 and its ratio as low as -82.
 * Later: a twenty-minute sit gave noise enough chances to earn it after all, and after a strap had been silent for
 * minutes the beats from before the silence were still read as the last 64 seconds.
 */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { checks, ROOT } = require('./tools/test-fixtures/page.js'), { beats, rng } = require('./tools/test-fixtures/signals.js');
const H = require(path.join(ROOT, 'hrv-analysis.js'));
const ok = checks('heart');

{ // one beat a little early, the long pause after it, then the heart goes on as before
  const calm = { mean: 900, swing: 10, jitter: 5 }, rr = [...beats(30, { ...calm, seed: 1 }), 620, 1180, ...beats(120, { ...calm, seed: 2 })], h = H.analyze(rr);
  ok(h.nBeatsClean > rr.length * .95, `one early beat: ${h.nBeatsClean} of ${rr.length} beats kept`);
  const s = H.analyze([430, ...beats(120, { seed: 3 })]);
  ok(s.nBeatsClean > 100, `a short first beat: ${s.nBeatsClean} kept`);
}
{ // every number stays inside its own range, whatever comes in
  let bad = 0, looks = 0; const r = rng(9);
  const drifting = () => { let v = 850; return Array.from({ length: 200 }, () => (v += 8 * (r() - .5))); };
  for (let s = 1; s <= 60; s++) { const h = H.analyze(s % 2 ? drifting() : beats(180, { swing: 60 * r(), bpm: 1 + 14 * r(), jitter: 5 + 60 * r(), seed: s })); if (!h.freq) continue; looks++; const f = h.freq; if (!(f.coherenceRatio >= 0 && f.coherence >= 0 && f.coherence <= 1 && f.peakHz >= .04 && f.peakHz <= .26)) bad++; }
  ok(looks > 50 && !bad, `from slow drift to quick breathing: coherence between 0 and 1, its ratio never below 0, the peak inside the band (${looks} hearts, ${bad} outside)`);
  ok(H.analyze(beats(50)).freq === null, 'under 64 seconds: no coherence at all');
}
{ // may it say "Your heart is finding its resonance"? five-minute sits, a look every 5 beats
  const says = (opt) => { let n = 0; for (let s = 1; s <= 30; s++) { const rr = beats(300, { ...opt, seed: 100 + s }), bars = H.createBars(); for (let i = 5; i <= rr.length; i += 5) if (bars.look(H.analyze(rr.slice(0, i))).resonant) { n++; break; } } return n; };
  const random = says({ swing: 0, jitter: 45 }), slow = says({ swing: 45, bpm: 6, jitter: 15 }), quick = says({ swing: 30, bpm: 15, jitter: 15 });
  ok(random === 0, `random beats: said in ${random} of 30 sits`);
  ok(quick === 0, `breathing 15 a minute: ${quick} of 30`);
  ok(slow === 30, `slow breathing, 6 a minute: ${slow} of 30`);
}
{ // twenty minutes of beats that wander but have no rhythm: slowly, and a little from beat to beat
  const r = rng(77), g = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.283185 * r());
  const wander = { 'slow drift': () => { let a = 0, b = 0, c = 0; return () => { const w = g(); a = .99765 * a + w * .099; b = .963 * b + w * .2965; c = .57 * c + w * 1.0527; return 850 + 15 * (a + b + c); }; }, 'each beat like the last': () => { let a = 0; return () => { a = .8 * a + 20 * g(); return 850 + a; }; } };
  for (const name in wander) {
    let said = 0;
    for (let s = 0; s < 12; s++) {
      const next = wander[name](), rr = [], bars = H.createBars(); let t = 0, seen = 0, base = null, hit = false;
      while (t < 1200) { const v = next(); rr.push(v); t += v / 1000; if (t - seen < 4) continue; seen = t; const h = H.analyze(rr.slice(-110)); if (h.freq && !base) base = { coherence: h.freq.coherence, rmssd: h.time.rmssd }; const b = bars.look(h, base); hit = hit || b.resonant || b.steadier; }
      if (hit) said++;
    }
    ok(said === 0, `twenty minutes, ${name}: "resonance" or "steadier" said in ${said} of 12 sits`);
  }
}
{ // a strap that goes silent for five minutes while it stays connected
  let T = 0; const ticks = [], els = {}, subs = {}, el = id => els[id] || (els[id] = { style: {}, textContent: '' });
  const w = { console, document: { getElementById: el }, performance: { now: () => T }, setInterval: (f, ms) => { ticks.push([f, ms, 0]); }, navigator: {}, setTimeout }; w.window = w.globalThis = w; vm.createContext(w);
  w.AetheriaBus = { subscribe: (k, f) => { (subs[k] = subs[k] || []).push(f); }, publish: (k, p) => (subs[k] || []).forEach(f => f(p)) };
  for (const f of ['polar-h10.js', 'hrv-analysis.js', 'polar-wiring.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), w, { filename: f });
  const P = w.PolarState, wait = ms => { const end = T + ms; while (T < end) { T += 100; for (const t of ticks) if (T - t[2] >= t[1]) { t[2] = T; t[0](); } } };
  const beat = rr => { wait(rr); w.AetheriaBus.publish('Aetheria_RR', { hr_bpm: Math.round(60000 / rr), rr_ms: rr }); };
  w.AetheriaBus.publish('Aetheria_State', { type: 'sensor_status', sensor: 'Polar H10', status: 'streaming' });
  while (T < 120000) beat(900 + 70 * Math.sin(2 * Math.PI * T / 10000));
  const r = rng(5), jumbled = () => 700 + 50 * (r() + r() - 1), before = P.hrv.freq.coherence; wait(300000); const back = T; let early = 0, n = 0;
  while (T - back < 60000) { beat(jumbled()); n++; if (P.hrv && P.hrv.freq) early++; }
  ok(before > .8 && early === 0 && /needs a steady minute/.test(els.polarHRV.textContent), `slow breathing (${before}), five silent minutes, other beats: no coherence from the old ones in the next minute (${early} of ${n} beats)`);
  while (T - back < 90000) { beat(jumbled()); n++; }
  ok(P.hrv.freq && P.hrv.freq.coherence < .6, `then a number again, from the new beats alone (${P.hrv.freq && P.hrv.freq.coherence})`);
  const out = P.exportBlock(); ok(P.sessionRR.length === out.beats && P.sessionRR.every(v => v < 1100) && /coherenceRatio/.test(out.note) && /0 to 1/.test(out.note), 'the saved beats are only real beats, and the record says which number runs from 0 to 1');
}
ok(H.analyze(beats(120)).freq.version === 2, 'the record says which way it was measured');
ok.done();
