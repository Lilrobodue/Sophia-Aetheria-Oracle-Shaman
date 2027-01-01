/* sophia-reading.js - what Sophia shows and says from the shared brain reading.
 *
 * aetheria-reading.js does the measuring (contact, learning the start, change, the ladder).
 * This file turns that into Sophia's own numbers and words:
 *   - no reading  -> every number is null. Never 0, never a place, never a tone.
 *   - coherence   -> 0..100 with chance taken off (see coherencePct).
 *   - focus, meditation -> 50 means "where you started". Her old weights, on the change since the start.
 *   - place 1..27 -> the ladder, her own weights. Close to the start = 14.
 *
 * READING_VERSION goes into every saved record. Records without one (or with 1) were made with the old
 * formulas, and their bands, focus, meditation, coherence and place must not be averaged with these.
 */
(function (root) {
  'use strict';
  const CORE = root.AetheriaReading || (typeof require === 'function' ? require('./aetheria-reading.js') : null);
  const VERSION = 2;
  const CH = ['TP9', 'AF7', 'AF8', 'TP10'];
  const BANDS = ['delta', 'theta', 'alpha', 'beta', 'gamma'];
  const START_PLACE = 14, SUMMIT = 27;

  /* Coherence, 0..100.
   * The core gives 0 = chance, 1 = always in step. Measured on 16 ten-minute runs of plain noise it sits
   * around .02 to .08 and its highest value was .27. Real people sitting still go up to about .41.
   * So .07 is taken off, and the curve puts that noise ceiling at 43, "coherent" (50) at .32 and "high" (60)
   * at .40: noise cannot reach the words, a real person can. */
  function coherencePct(c) {
    if (typeof c !== 'number' || !isFinite(c)) return null;
    return Math.round(100 * (1 - Math.exp(-Math.max(0, c - 0.07) / 0.36)));
  }

  /* Focus and meditation: Sophia's own weights, on how far each band moved from the start (in units of the
   * person's normal wandering). 0.5 = the start. Steady noise stays within .45 to .59. */
  const SPREAD = 19;
  const clamp01 = (v) => Math.min(0.99, Math.max(0.01, v));
  const around = (sum) => clamp01(0.5 + 0.5 * Math.tanh(sum / SPREAD));
  function focusOf(t, gain) { return around((t.alpha + 0.8 * t.beta + 0.6 * t.gamma - 1.5 * t.theta - 2 * t.delta) * (gain || 1)); }
  function meditationOf(t) { return around(1.3 * t.theta + t.alpha - 0.8 * t.beta - 1.2 * t.gamma); }
  // The two sliders in EEG settings: 1.5 and 1.0 are the defaults and give a gain of 1.
  const focusGain = (s) => { const sens = s && s.sensitivity > 0 ? s.sensitivity : 1.5, boost = s && s.boost > 0 ? s.boost : 1; return boost * 3 / (sens + 1.5); };

  const QUALITY = ['NO READING', 'POOR', 'FAIR', 'GOOD', 'EXCELLENT'];

  function create(opt) {
    opt = Object.assign({ staleMs: 3000 }, opt || {});
    let core = CORE.create(opt), lastPush, lastSecond, looks;
    function reset() { core.reset(); lastPush = 0; lastSecond = 0; looks = []; }
    reset();

    function push(ch, samples, now) {
      if (!CH.includes(ch) || !samples || !samples.length) return;
      core.push(ch.toLowerCase(), samples);
      lastPush = now == null ? Date.now() : now;
    }

    function look(now, focusSettings) {
      now = now == null ? Date.now() : now;
      const r = core.update();
      if (r.seconds !== lastSecond) {
        lastSecond = r.seconds;
        looks.push(r.good / 4); if (looks.length > 30) looks.shift();
      }
      const stale = !lastPush || now - lastPush > opt.staleMs;
      const contact = {}; for (const c of CH) contact[c] = stale ? 'none' : r.contact[c.toLowerCase()];
      // The core waits a few seconds before it gives up on a sensor or two. With none left there is nothing to wait for.
      const gone = r.phase !== 'learning' && r.good === 0;
      const off = stale || gone || r.phase === 'off';
      const good = off ? 0 : r.good;
      const v = {
        version: VERSION, phase: off ? 'off' : r.phase,
        reason: stale ? (lastPush ? 'no signal' : 'waiting') : r.phase === 'off' ? r.reason : gone ? (CH.every((c) => contact[c] === 'flat' || contact[c] === 'none') ? 'no signal' : 'not touching the head') : null,
        contact, good, quality: off ? 'NO READING' : QUALITY[good],
        confidence: off || !looks.length ? 0 : Math.round(100 * looks.reduce((a, b) => a + b, 0) / looks.length),
        learned: off ? 0 : r.learned, shares: null, times: null, metrics: null, coherence: null, coherenceStart: null,
        startShares: null, place: null, score: null, pattern: null, biggest: null, seconds: r.seconds,
      };
      if (!off && r.shares) { v.shares = {}; for (const b of BANDS) v.shares[b] = r.shares[b] * 100; }
      if (!off && r.times && (r.phase === 'steady' || r.phase === 'moved')) {
        const moved = r.phase === 'moved';
        v.times = r.times; v.score = r.score; v.coherence = coherencePct(r.coherence); v.coherenceStart = coherencePct(r.coherenceStart);
        if (r.startShares) { v.startShares = {}; for (const b of BANDS) v.startShares[b] = r.startShares[b] * 100; }
        const top = BANDS.reduce((a, b) => (Math.abs(r.times[b]) > Math.abs(r.times[a]) ? b : a));
        v.biggest = moved ? top : null;
        v.metrics = { coherence: (v.coherence == null ? 0 : v.coherence) / 100, focus: Math.round(focusOf(r.times, focusGain(focusSettings)) * 1000) / 1000, meditation: Math.round(meditationOf(r.times) * 1000) / 1000, dominant_wave: v.biggest };
        // The summit is called "Summit Coherence", so it needs coherence as well as height.
        v.place = moved ? r.position : START_PLACE; if (v.place === SUMMIT && !(v.coherence >= 60)) v.place = SUMMIT - 1;
        v.pattern = { idx: r.idx, name: r.state };
      }
      // The start is known but there are not yet twelve clean looks to compare with it: still nothing to claim.
      if (v.phase === 'steady' && !v.times) { v.phase = 'learning'; v.learned = 0.99; v.reason = 'comparing'; }
      v.say = sayMeasured(v);
      return v;
    }
    return { push, look, reset, relearn: () => { core.relearn(); looks = []; } };
  }

  function sayMeasured(v) {
    if (v.reason === 'same signal') return 'All the sensors carry the same signal, so the headband is not on a head.';
    if (v.phase === 'off') return v.reason === 'waiting' ? 'Waiting for the headband.' : v.reason === 'no signal' ? 'No signal from the headband.' : v.reason === 'settling' ? 'Touching again. The reading comes back in a few seconds.' : 'The headband is not touching well enough to read.';
    if (v.reason === 'comparing') return 'Your start is learned. Comparing with it now.';
    return CORE.say({ phase: v.phase, learned: v.learned, times: v.times, biggest: v.biggest || 'coh' });
  }
  // The second sentence: what Aetheria makes of it. row = the row of the 27 for v.place.
  function sayAetheria(v, row) {
    if (!v.place || !row) return '';
    if (v.phase === 'steady') return 'Your start is given step ' + row.pos + ' of 27: ' + row.freq + ' Hz, ' + row.keyword + '.';
    return 'This pattern is given step ' + row.pos + ' of 27: ' + row.freq + ' Hz, ' + row.keyword + '.';
  }

  /* The demo headband: four made-up sensors, sent through the same reading as a real one, so the demo can never
   * show something a real signal would not. It settles (alpha and theta up, the sensors more in step), stays
   * there, and drifts back, over about four minutes. */
  function demoHeadband() {
    const g = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
    const pink = CH.map(() => [0, 0, 0]), late = []; let n = 0, calm = 0;
    const osc = { a: [10, 0, 1], t: [6, 1, 1], b: [20, 2, 1] };
    const beat = (o) => { o[1] += 2 * Math.PI * o[0] / 256 + 0.08 * g(); o[2] += (1 - o[2]) * 0.004 + 0.03 * g(); return Math.max(0, o[2]) * Math.sin(o[1]); };
    return {
      next(count, still) {
        const out = {}; for (const c of CH) out[c] = new Float32Array(count);
        for (let i = 0; i < count; i++) {
          if (!still) { const s = (n++ / 256) % 240, want = s > 20 && s < 150 ? 1 : 0; calm += (want - calm) / (256 * 12); }
          late.unshift((6 + 9 * calm) * beat(osc.a) + (4 + 5 * calm) * beat(osc.t)); if (late.length > 40) late.pop();
          const fast = 2.5 * beat(osc.b);
          CH.forEach((c, k) => { const p = pink[k], w = g(); p[0] = 0.99765 * p[0] + w * 0.099046; p[1] = 0.963 * p[1] + w * 0.2965164; p[2] = 0.57 * p[2] + w * 1.0526913; out[c][i] = 11 * (p[0] + p[1] + p[2] + w * 0.1848) / 2.6 + (0.25 + 0.4 * calm) * (late[k * 4] || 0) + fast; });
        }
        return out;
      },
    };
  }

  const api = { VERSION, START_PLACE, create, demoHeadband, coherencePct, focusOf, meditationOf, focusGain, lowestPair: CORE._lowestPair, sayMeasured, sayAetheria };
  root.SophiaReading = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
