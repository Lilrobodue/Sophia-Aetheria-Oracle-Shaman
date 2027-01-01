/*
 * aetheria-reading.js : one brain reading for the Aetheria apps
 * =============================================================
 * The rule this file is built on is from "Aetheria: The Science", chapter 12:
 * "A test that can't fail isn't a test. It's a rubber stamp."
 *
 * What a reading means here
 *   1. First the headband has to be on a head. A loose, stuck, flat or railed sensor gives NO reading.
 *   2. The first minute learns YOUR starting point. Nothing is claimed before that.
 *   3. After that, every number says how far you have moved from your own start, compared with how much
 *      your signal wanders by itself. A move that small wandering could explain is reported as "steady".
 *   4. The same signal gives the same answer on every headband: the bands are measured one way only, and
 *      loudness (which differs between headbands) cancels out.
 *
 * What is measured and what is Aetheria
 *   Measured: band shares, change against your start, how much the sensors move together beyond chance.
 *   Aetheria framework: which of the 27 tones that pattern is given. That map is a scheme, not a proven law.
 *
 * Use
 *   const r = AetheriaReading.create({ fullScale: 725 });         // microvolts: Athena 725, Muse 2 1000
 *   r.push('af7', [uV, uV, ...]);                                 // 256 samples a second, any chunk size
 *   const now = r.update();                                       // call as often as you like
 *   now.phase  'off' | 'learning' | 'steady' | 'moved'
 *   now.reason when off: 'waiting' | 'no signal' | 'not touching the head' | 'same signal' (every sensor carries one signal,
 *                        so the headband is not on a head) | 'settling' (touching again, not enough seconds yet)
 */
(function (root) {
  'use strict';

  const CH = ['tp9', 'af7', 'af8', 'tp10'];
  const BANDS = { delta: [1, 4], theta: [4, 8], alpha: [8, 13], beta: [13, 30], gamma: [30, 45] };
  const BN = Object.keys(BANDS);
  const N = 512, HOP = 256;

  // How much a 25-second average wanders by itself in a person who is just sitting (dB; coherence 0..1).
  // From real recordings; a person's own first minute then adjusts it.
  const WANDER = { delta: 1.0, theta: 0.8, alpha: 1.0, beta: 0.9, gamma: 1.2, coh: 0.07 };
  // Weights of the 27-step Aetheria ladder.
  const LADDER = { alpha: 0.30, theta: 0.25, gamma: 0.10, coh: 0.35 };

  // The 27 Aetheria states as patterns of change: [delta, theta, alpha, beta, gamma, coherence, trend].
  // Written from each state's own description. Units: how many times the normal wandering.
  const STATES = [
    [0, 'SCATTERED FIELD',        [-1, 0, -3, 1, 1, -4, 0]],
    [1, 'RESTING DEEP',         [0, 0, 3, 0, 0, -4, 0]],
    [2, 'ALERT AND READY', [0, 0, -4, 5, 0, 0, 0]],
    [3, 'STATE TRANSITION',       [-3, 0, 1, 3, 0, 0, 0]],
    [4, 'SUBCONSCIOUS DRIFT',     [0, 5, -4, 0, 0, 0, 0]],
    [5, 'GROUNDING',              [4, 4, -3, -2, -2, 0, 0]],
    [6, 'AWAKENING',              [0, 0, 4, 0, 0, 0, 0]],
    [7, 'INNER STILLNESS',        [0, 3, 3, -4, -4, 0, 0]],
    [8, 'COHERENCE BUILDING',     [0, 3, 3, 0, 0, 3, 0]],
    [9, 'TENDING',        [4, 0, -4, 4, 0, 0, 0]],
    [10, 'SOFT FOCUS',           [6, -3, -3, 0, 0, 0, 0]],
    [11, 'FIELD EXTENSION',       [0, 0, 0, 0, 6, 0, 0]],
    [12, 'INTUITIVE PERCEPTION',  [0, -2, 4, 0, 5, 0, 0]],
    [13, 'DEEP MEDITATION',       [0, 5, 5, -2, -2, 7, 0]],
    [14, 'EMOTIONAL RELEASE',     [0, 4, 0, 0, 0, -3, -4]],
    [15, 'TRANSMUTATION',         [-3, 4, 0, 4, 0, 0, 0]],
    [16, 'CREATIVE FLOW',         [-5, 4, 4, 0, 4, 0, 0]],
    [17, 'RENEWAL',               [0, 0, 5, 0, 0, 2, 4]],
    [18, 'FOCUSED ATTENTION',     [-3, -2, 4, 4, 0, 0, 0]],
    [19, 'RECEPTIVE STATE',       [0, 6, 0, -2, -2, 1, 0]],
    [20, 'FIELD BROADCAST',       [-3, -2, 5, 4, 0, 5, 0]],
    [21, 'COLLECTIVE HARMONY',    [-7, 1, 2, 3, 2, 0, 0]],
    [22, 'EXPANDED AWARENESS',    [0, -2, 9, -2, -2, 2, 0]],
    [23, 'THE TEMPLE',     [0, 4, 4, 0, 0, 5, 0]],
    [24, 'PEAK VISION',           [-3, 0, 5, 0, 5, 5, 0]],
    [25, 'INTEGRATION',           [0, 5, 0, 0, 0, 1, 4]],
    [26, 'SUMMIT COHERENCE',      [-3, 0, 5, 0, 4, 9, 0]],
  ];

  // Shares are relative: when one band rises the others give way. Write the patterns the same way.
  for (const s of STATES) { const m = (s[2][0] + s[2][1] + s[2][2] + s[2][3] + s[2][4]) / 5; for (let k = 0; k < 5; k++) s[2][k] -= m; }

  // ---- small maths ----
  const median = (a) => { if (!a.length) return NaN; const s = Float64Array.from(a).sort(), h = s.length >> 1; return s.length & 1 ? s[h] : (s[h - 1] + s[h]) / 2; };
  const HANN = Float64Array.from({ length: N }, (_, i) => 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N));
  const COS = Float64Array.from({ length: N / 2 }, (_, i) => Math.cos(2 * Math.PI * i / N));
  const SIN = Float64Array.from({ length: N / 2 }, (_, i) => -Math.sin(2 * Math.PI * i / N));
  function fft(re, im) {
    for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let len = 2; len <= N; len <<= 1) { const h = len >> 1, st = N / len;
      for (let i = 0; i < N; i += len) for (let j = 0; j < h; j++) { const c = COS[j * st], s = SIN[j * st], k = i + j + h, tr = re[k] * c - im[k] * s, ti = re[k] * s + im[k] * c; re[k] = re[i + j] - tr; im[k] = im[i + j] - ti; re[i + j] += tr; im[i + j] += ti; } }
  }
  const dB = (p) => 10 * Math.log10(p + 1e-9);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  // One 2-second look at one sensor.
  function look(x, fullScale) {
    let mean = 0; for (let i = 0; i < N; i++) mean += x[i]; mean /= N;
    let sxy = 0, sxx = 0, rail = 0, step = 0, prev = x[0], same = 0;
    for (let i = 0; i < N; i++) { const t = i - (N - 1) / 2; sxy += t * (x[i] - mean); sxx += t * t; if (Math.abs(x[i]) > 0.97 * fullScale) rail++; if (x[i] === prev) same++; prev = x[i]; }
    const slope = sxy / sxx, re = new Float64Array(N), im = new Float64Array(N);
    let v = 0; for (let i = 0; i < N; i++) { const y = x[i] - mean - slope * (i - (N - 1) / 2); v += y * y; re[i] = y * HANN[i]; }
    const sd = Math.sqrt(v / N);
    fft(re, im);
    const p = new Float64Array(121); for (let k = 0; k <= 120; k++) p[k] = (re[k] * re[k] + im[k] * im[k]) / (N * N * 0.375) * 2; // 0.5 Hz bins, to 60 Hz
    const sum = {}, per = {};
    for (const b of BN) { const lo = BANDS[b][0] * 2, hi = BANDS[b][1] * 2; let s = 0; for (let k = lo; k < hi; k++) s += p[k]; sum[b] = s; per[b] = s / (BANDS[b][1] - BANDS[b][0]); }
    const total = BN.reduce((a, b) => a + sum[b], 0);
    let why = 'good';
    if (!isFinite(sd) || sd < 0.5 || same > N * 0.5) why = 'flat';
    else if (rail > N * 0.02) why = 'off';
    else if (total < 0.25) why = 'flat'; // mains hum with nothing under it
    else if (Math.sqrt(total) > 150) why = 'moving';
    // A brain signal falls away towards the fast end. Hiss does not.
    else if (dB(per.delta * 0.5 + per.theta * 0.5) - dB(per.gamma) < 3) why = 'noise';
    const logs = BN.map((b) => dB(per[b])), mid = logs.reduce((a, b) => a + b, 0) / 5;
    const rel = {}; BN.forEach((b, i) => { rel[b] = logs[i] - mid; });
    const share = {}; for (const b of BN) share[b] = total > 0 ? sum[b] / total : 0;
    return { why, sd, total: dB(total), rel, share, re: re.slice(8, 26), im: im.slice(8, 26) }; // 4 to 13 Hz kept for togetherness
  }

  // One signal on every sensor (hum, or a headband lying on a table) is not a head.
  // The lowest of the pair correlations over a two-second look. In 48 real recordings (1440 looks) it passed .93
  // twice, for one look each (a blink); one shared signal gives .95 and more, look after look.
  const SAME = 0.93, SAME_END = 0.85;
  // Two sensors of one head can be far more alike than that: over the ears up to .995 (2879 looks at 24 people). Only
  // what is above it is one signal seen twice.
  const PAIR = 0.995, PAIR_END = 0.99;
  // Compared without the power-line hum (50 and 60 Hz): on a head that sits quite still the hum can be fifty times as loud
  // as the brain, and the same on every sensor.
  function withoutHum(x) {
    let y = Array.from(x);
    for (const w of [4, 5]) { const c = [0]; for (const v of y) c.push(c[c.length - 1] + v); y = y.slice(0, y.length - w + 1).map((_, i) => (c[i + w] - c[i]) / w); }
    return y;
  }
  // Where a lost packet was filled (the last value held, or a straight line: eight samples or more with one and the same
  // step), nothing was measured there.
  function gaps(x) {
    const g = new Uint8Array(x.length);
    for (let i = 0, j; i < x.length - 1; i = Math.max(i + 1, j - 1)) { const d = x[i + 1] - x[i]; j = i + 2; while (j < x.length && Math.abs(x[j] - x[j - 1] - d) < 1e-3) j++; if (j - i >= 8) g.fill(1, i, j); }
    return g;
  }
  // One look without hum, and where its gaps are (a gap reaches 7 samples back through the averages).
  function plain(x) {
    const y = withoutHum(x), g = gaps(x), hole = new Uint8Array(y.length); for (let i = 0; i < y.length; i++) for (let k = 0; k < 8; k++) if (g[i + k]) { hole[i] = 1; break; }
    return { y, hole };
  }
  // A straight line over the gaps.
  function bridged(x, hole) {
    const y = x.slice();
    for (let i = 0, j; i < y.length; i = j) { j = i + 1; if (!hole[i]) continue; while (j < y.length && hole[j]) j++; const l = i ? y[i - 1] : j < y.length ? y[j] : 0, r = j < y.length ? y[j] : l; for (let k = i; k < j; k++) y[k] = l + (r - l) * (k - i + 1) / (j - i + 1); }
    return y;
  }
  // The signal without its slow waves. Deep sleep sends the same slow waves to every sensor of a head, so they alone show
  // nothing. On a table the faster part is one signal too.
  function faster(x) {
    const c = [0]; for (let i = 0; i < x.length; i++) c.push(c[i] + x[i]);
    const around = (i, w) => { const a = Math.max(0, i - w), b = Math.min(x.length, i + w); return (c[b] - c[a]) / (b - a); };
    return Array.from(x, (_, i) => around(i, 3) - around(i, 32));
  }
  // How much two sensors are one signal: also when one is turned over or up to LATE samples behind. Gaps are left out.
  const LATE = 4;
  function alikePair(p, q, hp, hq) {
    let best = 0;
    for (let k = -LATE; k <= LATE; k++) {
      let n = 0, sp = 0, sq = 0, pp = 0, qq = 0, pq = 0;
      for (let i = Math.max(0, -k), e = Math.min(p.length, p.length - k); i < e; i++) { if (hp[i] || hq[i + k]) continue; const u = p[i], v = q[i + k]; n++; sp += u; sq += v; pp += u * u; qq += v * v; pq += u * v; }
      if (n < 64) return 0; // too little left to compare
      const d = Math.sqrt((pp - sp * sp / n) * (qq - sq * sq / n)); if (d > 0) best = Math.max(best, Math.abs(pq - sp * sq / n) / d);
    }
    return best;
  }
  function lowestPair(looks, how) {
    const on = looks.filter((x) => x && x.length >= N).map((x) => plain(x.slice(-N))); if (on.length < 2) return null;
    let low = 1; for (let a = 0; a < on.length; a++) for (let b = a + 1; b < on.length; b++) {
      let p = on[a], q = on[b]; const gap = p.hole.some(Boolean) || q.hole.some(Boolean), hole = gap ? p.hole.map((h, i) => h | q.hole[i]) : p.hole; // the gaps of both, so that one signal stays one signal
      p = p.y; q = q.y; if (how) { p = how(gap ? bridged(p, hole) : p); q = how(gap ? bridged(q, hole) : q); }
      low = Math.min(low, alikePair(p, q, hole, hole));
    }
    return low;
  }
  // looks: two seconds of every sensor, the same moment. was: it was one signal the last time too.
  function oneSignal(looks, was) {
    const on = looks.filter((x) => x && x.length >= N), over = on.length > 2 ? (was ? SAME_END : SAME) : was ? PAIR_END : PAIR;
    return on.length > 1 && lowestPair(on) > over && lowestPair(on, faster) > over;
  }
  // Every sensor, and the good ones among themselves: a flat sensor is like nothing at all, so two good sensors with
  // one signal would pass as a head as long as another one is flat.
  const sameEverywhere = (looks, why, was) => oneSignal(looks, was) || oneSignal(looks.filter((x, i) => why[i] === 'good'), was);

  function create(opt) {
    opt = Object.assign({ fullScale: 1000, settleSec: 60, smoothSec: 24, holdSec: 10 }, opt || {});
    let buf, pos, epoch, hist, base, state, last, away, votes, back, alike;
    const trend = [];

    function reset() {
      buf = {}; pos = {}; for (const c of CH) { buf[c] = []; pos[c] = 0; }
      epoch = 0; hist = []; base = null; away = 0; back = false; alike = 0; trend.length = 0;
      votes = []; state = { idx: 13, name: 'BALANCED', moved: false };
      last = { phase: 'off', reason: 'waiting', contact: { tp9: 'waiting', af7: 'waiting', af8: 'waiting', tp10: 'waiting' }, good: 0, learned: 0, shares: null, change: null, times: null, coherence: null, position: null, idx: null, state: null, sure: null, seconds: 0 };
    }

    function push(ch, samples) { const b = buf[ch]; if (!b) return; for (let i = 0; i < samples.length; i++) b.push(samples[i]); }

    // How much pairs of sensors keep a steady lag in 4 to 13 Hz, with chance already taken off.
    // Uses only the lagged part, so one shared noise or a shared reference cannot fake it. 0 = chance.
    function together(eps) {
      let num = 0, den = 0, pairs = 0;
      for (let a = 0; a < 4; a++) for (let b = a + 1; b < 4; b++) {
        const use = eps.filter((e) => e.ch[a].why === 'good' && e.ch[b].why === 'good' && !e.jolt); if (use.length < 12) continue; pairs++;
        for (let k = 0; k < 18; k++) { let s = 0, s2 = 0, sa = 0; for (const e of use) { const A = e.ch[a], B = e.ch[b], v = A.im[k] * B.re[k] - A.re[k] * B.im[k], n = Math.sqrt((A.re[k] ** 2 + A.im[k] ** 2) * (B.re[k] ** 2 + B.im[k] ** 2)) + 1e-12, u = v / n; s += u; s2 += u * u; sa += Math.abs(u); } num += s * s - s2; den += sa * sa - s2; }
      }
      return pairs && den > 0 ? Math.sqrt(Math.max(0, num / den)) : null;
    }

    function relOf(eps) { // per sensor, middle value over time
      return CH.map((_, c) => { const use = eps.filter((e) => e.ch[c].why === 'good' && !e.jolt); if (use.length < Math.max(6, eps.length * 0.4)) return null; const r = {}; for (const b of BN) r[b] = median(use.map((e) => e.ch[c].rel[b])); return r; });
    }

    function learn(eps) {
      const rel = relOf(eps), block = 12, wander = {}, blocks = [];
      for (let i = 0; i + block <= eps.length; i += block) blocks.push(relOf(eps.slice(i, i + block)));
      for (const b of BN) { const v = []; for (let c = 0; c < 4; c++) { if (!rel[c]) continue; const xs = blocks.map((k) => k[c] && k[c][b]).filter((x) => typeof x === 'number'); if (xs.length > 2) { const m = xs.reduce((s, x) => s + x, 0) / xs.length; v.push(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1) / 2); } }
        const own = v.length ? median(v) : WANDER[b] ** 2; wander[b] = Math.sqrt(0.5 * own + 0.5 * WANDER[b] ** 2) * 1.1; }
      const h = eps.length >> 1, c1 = together(eps.slice(0, h)), c2 = together(eps.slice(h)), all = together(eps);
      wander.coh = Math.max(WANDER.coh, c1 != null && c2 != null ? Math.abs(c1 - c2) * 0.7 : 0);
      return { rel, wander, coh: c1 != null && c2 != null ? (c1 + c2) / 2 : all, total: median(eps.flatMap((e) => e.ch.filter((c) => c.why === 'good').map((c) => c.total))) };
    }

    const usable = (e) => e.good >= 2;

    // Three looks in a row with one signal, so one shared jolt does not count. Then none of the three was contact.
    const notHead = (e) => { for (const c of e.ch) if (c.why === 'good') c.why = 'same'; e.good = 0; };

    function step(ch, one) {
      alike = one ? alike + 1 : 0; if (alike === 3) hist.slice(-2).forEach(notHead);
      if (alike >= 3) for (const c of ch) if (c.why === 'good') c.why = 'same';
      const e = { ch, good: ch.filter((c) => c.why === 'good').length, jolt: false };
      const goods = ch.filter((c) => c.why === 'good');
      if (goods.length) { const t = median(goods.map((c) => c.total)); const ref = base ? base.total : median(hist.slice(-20).filter(usable).flatMap((h) => h.ch.filter((c) => c.why === 'good').map((c) => c.total))); if (isFinite(ref) && t > ref + 9) e.jolt = true; }
      hist.push(e); if (hist.length > 150) hist.shift();
      // A sensor needs four good looks out of five to count, and then keeps counting while three of five are good.
      const contact = {}; CH.forEach((c, i) => { const w = hist.slice(-5).map((h) => h.ch[i].why), g = w.filter((x) => x === 'good').length, bad = w.filter((x) => x !== 'good'); contact[c] = g >= (last.contact[c] === 'good' ? Math.min(3, w.length) : 4) ? 'good' : bad.length ? bad[bad.length - 1] : 'waiting'; });
      const nGood = CH.filter((c) => contact[c] === 'good').length;
      last = Object.assign({}, last, { contact, good: nGood, seconds: epoch });
      if (nGood < 2) { away = alike === 3 ? Math.max(away + 1, 6) : away + 1; if (away > 5) { last = Object.assign(last, { phase: 'off', reason: alike >= 3 ? 'same signal' : contact.af7 === 'flat' || contact.af7 === 'none' ? 'no signal' : 'not touching the head', shares: null, change: null, times: null, coherence: null, position: null, idx: null, state: null, sure: null }); votes = []; state = { idx: 13, name: 'BALANCED', moved: false }; back = true; if (away === 46) { base = null; hist.length = 0; last.learned = 0; trend.length = 0; } return last; } return last; }
      away = 0;
      const recent = hist.slice(-opt.smoothSec), clean = recent.filter(usable);
      const share = {}; for (const b of BN) share[b] = 0; let n = 0; for (const h of clean.slice(-12)) for (const c of h.ch) if (c.why === 'good') { n++; for (const b of BN) share[b] += c.share[b]; } if (n) for (const b of BN) share[b] /= n; last.shares = n ? share : null;
      if (!base) {
        const got = hist.filter((h) => usable(h) && !h.jolt); last.phase = 'learning'; last.reason = null; last.learned = clamp(got.length / opt.settleSec, 0, 1);
        if (got.length >= opt.settleSec) { base = learn(got.slice(-opt.settleSec)); if (!base.rel.some(Boolean)) base = null; else { last.phase = 'steady'; last.startShares = share; hist = hist.slice(-2); } }
        return last;
      }
      if (clean.length < 12) { // too little to say anything new. After a loss nothing is said until there is enough again.
        if (last.phase === 'off') { last.reason = 'settling'; last.shares = null; } else { last.position = last.position || 14; last.idx = state.idx; }
        return last;
      }
      const now = relOf(recent), change = {}, times = {};
      for (const b of BN) { const d = []; for (let c = 0; c < 4; c++) if (now[c] && base.rel[c]) d.push(now[c][b] - base.rel[c][b]); change[b] = d.length ? d.reduce((s, x) => s + x, 0) / d.length : 0; times[b] = change[b] / base.wander[b]; }
      const coh = together(hist.slice(-30)); times.coh = coh != null && base.coh != null ? (coh - base.coh) / base.wander.coh : 0;
      // Trend: is the calm side (theta, alpha, togetherness) higher now than a minute ago?
      last.score = LADDER.alpha * times.alpha + LADDER.theta * times.theta + LADDER.gamma * times.gamma + LADDER.coh * times.coh;
      trend.push(last.score); if (trend.length > 90) trend.shift();
      times.trend = trend.length > 60 ? clamp((median(trend.slice(-15)) - median(trend.slice(-60, -45))) / 0.6, -6, 6) : 0;
      const biggest = BN.concat('coh').reduce((a, b) => Math.abs(times[b]) > Math.abs(times[a]) ? b : a);
      const moved = Math.abs(times[biggest]) >= (state.moved ? 2.4 : 3.2);
      let idx = 13, name = 'BALANCED';
      if (moved) { const v = [times.delta, times.theta, times.alpha, times.beta, times.gamma, times.coh, times.trend].map((x) => clamp(x, -9, 9)); const len = Math.hypot(...v); let best = -9;
        for (const [i, s, t] of STATES) { const tl = Math.hypot(...t); let dot = 0; for (let k = 0; k < 7; k++) dot += v[k] * t[k]; const sim = dot / (len * tl) - 0.14 * Math.abs(Math.log(len / tl)) + (i === state.idx && state.moved ? 0.04 : 0); if (sim > best) { best = sim; idx = i; name = s; } } last.fit = best; }
      // The state shown is the one that won most of the last holdSec seconds, so it neither flickers nor sticks.
      // Back after a loss there is no state to hold on to: the first look at the new signal decides, and the next ones may correct it.
      votes.push([moved ? 1 : 0, idx, name]); if (votes.length > opt.holdSec) votes.shift();
      if (votes.length >= opt.holdSec) back = false;
      if (votes.length >= opt.holdSec || back) { const n = {}; let top = null; for (const v of votes) { n[v[1]] = (n[v[1]] || 0) + 1; if (!top || n[v[1]] > n[top[1]]) top = v; }
        const m = votes.filter((v) => v[0]).length; if (m * 2 <= votes.length) state = { idx: 13, name: 'BALANCED', moved: false }; else { if (!top[0]) top = votes.filter((v) => v[0]).pop(); if (n[top[1]] >= opt.holdSec * 0.5 || !state.moved) state = { idx: top[1], name: top[2], moved: true }; } }
      last = Object.assign(last, { phase: state.moved ? 'moved' : 'steady', reason: null, change, times, coherence: coh, coherenceStart: base.coh, biggest, position: Math.round(14 + 13 * Math.tanh(2.5 * last.score / 13)), idx: state.idx, state: state.name, sure: clamp(Math.abs(times[biggest]) / 6, 0, 1) });
      return last;
    }

    function update() {
      for (;;) {
        const need = (epoch * HOP) + N, have = CH.map((c) => pos[c] + buf[c].length), front = Math.max.apply(null, have);
        if (front < need || (Math.min.apply(null, have) < need && front < need + 1.5 * 256)) break; // wait up to 1.5 s for a slow sensor
        const two = CH.map((c) => { const off = epoch * HOP - pos[c]; return off < 0 || buf[c].length < off + N ? null : buf[c].slice(off, off + N); });
        const ch = two.map((x) => (x ? look(x, opt.fullScale) : { why: 'none', sd: 0, total: -90, rel: {}, share: {}, re: [], im: [] }));
        epoch++; step(ch, sameEverywhere(two, ch.map((c) => c.why), alike >= 3));
        for (const c of CH) { const drop = Math.min(buf[c].length, epoch * HOP - pos[c]); if (drop > 0) { buf[c].splice(0, drop); pos[c] += drop; } else if (epoch * HOP > pos[c] + buf[c].length) { pos[c] = epoch * HOP; buf[c].length = 0; } }
      }
      return last;
    }

    // Start learning again from now (for example after the person has moved seats).
    function relearn() { base = null; hist = []; trend.length = 0; votes = []; last = Object.assign({}, last, { phase: 'learning', learned: 0, change: null, times: null, position: null, idx: null, state: null }); state = { idx: 13, name: 'BALANCED', moved: false }; }

    reset();
    return { push, update, reset, relearn, get reading() { return last; }, get start() { return base; } };
  }

  const NAMES = { delta: 'the slowest waves (delta)', theta: 'theta', alpha: 'alpha', beta: 'beta', gamma: 'the fastest waves (gamma)', coh: 'how much the sensors move together' };
  // One plain sentence that says only what was measured.
  function say(r) {
    if (r.phase === 'off') return r.reason === 'no signal' ? 'No signal from the headband.' : r.reason === 'waiting' ? 'Waiting for the headband.' : r.reason === 'same signal' ? 'All the sensors carry the same signal, so the headband is not on a head.' : r.reason === 'settling' ? 'Touching again. The reading comes back in a few seconds.' : 'The headband is not touching well enough to read.';
    if (r.phase === 'learning') return 'Learning your starting point: ' + Math.round(r.learned * 100) + '%. Sit still.';
    if (r.phase === 'steady' || !r.times) return 'Close to where you started. Nothing has clearly moved.';
    const up = [], down = []; for (const k of Object.keys(NAMES)) { if (r.times[k] >= 2.4) up.push(NAMES[k]); else if (r.times[k] <= -2.4) down.push(NAMES[k]); }
    if (!up.length && !down.length) (r.times[r.biggest] > 0 ? up : down).push(NAMES[r.biggest]);
    const join = (a) => a.length > 1 ? a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1] : a[0];
    return 'Since you started: ' + [up.length ? join(up) + ' up' : '', down.length ? join(down) + ' down' : ''].filter(Boolean).join('; ') + '.';
  }

  const api = { create, say, STATES, BANDS, LADDER, _look: look, _lowestPair: lowestPair, _same: sameEverywhere, _withoutHum: withoutHum };
  root.AetheriaReading = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : typeof globalThis !== 'undefined' ? globalThis : this);
