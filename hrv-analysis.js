/*
 * hrv-analysis.js — Heart-Rate Variability from Polar H10 R-R intervals
 * ------------------------------------------------------------------
 * Pure time- and frequency-domain HRV from a stream of R-R intervals (ms).
 * Everything here is HONEST: with too few beats it returns nulls, never
 * fabricated coherence. R-R must be genuinely present.
 *
 *   Time domain:  meanRR, meanHR, SDNN, RMSSD, pNN50
 *   Freq domain:  LF (0.04-0.15), HF (0.15-0.40), LF/HF, and an HRV
 *                 "coherence" score: how much of the rhythm of the last 64
 *                 seconds is one single wave (0 to 1).
 *
 * Beats are judged, and coherence is measured, the way Divination's heart
 * stream does it (heart-stream.js and hrv.js there), so one heart gets one
 * answer in both apps. Beats that are just random average about .22 and
 * hardly ever pass .43; slow breathing near six a minute passes .9.
 *
 * VERSION goes into saved records. Version 1 took the peak from the last 256
 * seconds with a wider window, so its coherence must not be averaged with this.
 *
 * Pure, dependency-free. Exposes window.HRVAnalysis (and module.exports).
 */
(function (global) {
  'use strict';

  var VERSION = 2;           // see the note at the top
  var MIN_BEATS_TIME = 5;    // below this, time-domain HRV is meaningless
  var MIN_BEATS_FREQ = 20;   // below this, don't attempt a spectrum

  // The bar for "one steady rhythm", and how many looks in a row must pass it. A long sit gives noise many chances:
  // with .5 and three looks, 48 of 320 twenty-minute sits of made-up noise passed. With these, none; see test-heart.js.
  var RESONANT = 0.6, LOOKS = 5;

  function mean(a) { var s = 0, i; for (i = 0; i < a.length; i++) s += a[i]; return a.length ? s / a.length : 0; }
  function std(a) {
    if (a.length < 2) return 0;
    var m = mean(a), s = 0, i;
    for (i = 0; i < a.length; i++) { var d = a[i] - m; s += d * d; }
    return Math.sqrt(s / (a.length - 1));
  }

  function nextPow2AtMost(n) { var p = 1; while (p * 2 <= n) p *= 2; return p; }

  // radix-2 FFT (in-place complex)
  function fft(re, im) {
    var n = re.length, i, j = 0, k, m;
    for (i = 0; i < n - 1; i++) {
      if (i < j) { var tr = re[i]; re[i] = re[j]; re[j] = tr; var ti = im[i]; im[i] = im[j]; im[j] = ti; }
      k = n >> 1; while (k <= j) { j -= k; k >>= 1; } j += k;
    }
    for (var len = 2; len <= n; len <<= 1) {
      var ang = -2 * Math.PI / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (i = 0; i < n; i += len) {
        var cr = 1, ci = 0;
        for (m = 0; m < len / 2; m++) {
          var a = i + m, b = i + m + len / 2;
          var xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
          var ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr;
        }
      }
    }
  }

  function median(a) { var s = a.slice().sort(function (x, y) { return x - y; }), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; }

  // ── Which beats to believe ────────────────────────────────────────────
  // A beat is compared with the middle of the last eleven good ones, not with the one beat before it, so
  // an early or missed beat costs a beat or two and never the rest of the session. Five odd beats in a row
  // that agree with each other are a real change of pace and become the new reference. The first reference
  // is the middle of the first five beats, because the first interval after a strap connects is often partial.
  function createCleaner() {
    var beats = [], clock = 0, held = [], accepted = [], diffs = [], prev = null, run = [], pending = null;
    function cap(list, v, n) { list.push(v); if (list.length > n) list.shift(); }
    function assess(b, m) {
      var d = prev === null ? null : b.rr - prev, th;
      if (diffs.length < 8) th = 0.4 * m;
      else { var c = median(diffs); th = Math.max(0.15 * m, 4 * 1.4826 * median(diffs.map(function (x) { return Math.abs(x - c); }))); }
      pending = { b: b, d: d, th: th, odd: Math.abs(b.rr - m) > 0.3 * m && (d === null || Math.abs(d) > th) };
      b.ok = !pending.odd;
    }
    // The verdict on a beat is final once the next one is known: a jump that is undone at once is a bad beat.
    function settle(next) {
      var p = pending; if (!p) return; pending = null;
      var odd = p.odd, dn = next === null ? 0 : next - p.b.rr;
      if (!odd && next !== null && p.d !== null && Math.abs(p.d) > p.th) odd = Math.abs(dn) > p.th && dn * p.d < 0;
      p.b.ok = !odd;
      if (!odd) { prev = p.b.rr; cap(accepted, p.b.rr, 11); if (p.d !== null) cap(diffs, p.d, 32); run = []; return; }
      if (run.length) {
        var rm = median(run.concat(p.b.rr)), young = diffs.length < 8, m = young ? 0 : median(accepted);
        var limit = young || Math.abs(rm - m) > 0.3 * m ? Math.max(p.th, 0.4 * rm) : p.th;
        if (Math.abs(p.b.rr - run[run.length - 1]) > limit) run = [];
      }
      run.push(p.b.rr);
      if (run.length >= 5) { accepted = run.slice(-11); prev = p.b.rr; diffs = []; run = []; }
    }
    return {
      beats: beats,
      push: function (rr) {
        if (typeof rr !== 'number' || !isFinite(rr) || rr < 0) return;
        clock += rr / 1000;                                   // a bad beat's time has still passed
        var b = { rr: rr, t: clock, ok: true }; beats.push(b);
        if (rr < 300 || rr > 2000) { b.ok = false; settle(null); return; }
        settle(rr);
        if (prev !== null) { assess(b, median(accepted)); return; }
        held.push(b); if (held.length < 5) return;
        var m0 = median(held.map(function (h) { return h.rr; })), h = held; held = [];
        for (var i = 0; i < h.length; i++) { settle(h[i].rr); assess(h[i], m0); }
      }
    };
  }

  // The app hands over the whole session each second, so the beats already judged are remembered.
  var seen = { list: null, n: 0, last: null, cleaner: null };
  function judge(rr) {
    if (seen.list !== rr || rr.length < seen.n || (seen.n && rr[seen.n - 1] !== seen.last)) seen = { list: rr, n: 0, last: null, cleaner: createCleaner() };
    for (; seen.n < rr.length; seen.n++) seen.cleaner.push(rr[seen.n]);
    seen.last = rr[seen.n - 1];
    return seen.cleaner.beats;
  }
  function cleanRR(rr) { return judge(rr).filter(function (b) { return b.ok; }).map(function (b) { return b.rr; }); }

  // ── Coherence over the last 64 seconds ────────────────────────────────
  // Good beats on an even 4 Hz grid, straight line removed, Hann window, padded to 1024. The peak is looked
  // for in 0.04-0.26 Hz; its power (0.015 Hz either side) is part of the total (0.0033-0.40 Hz), so the share
  // is always 0 to 1. Returns null unless a whole 64 seconds of steady signal is there.
  var WINDOW_S = 64, GRID = 256, PAD = 1024;
  function coherenceAt(beats) {
    if (!beats.length) return null;
    var end = beats[beats.length - 1].t, start = end - WINDOW_S, use = [], count = 0, bad = 0, first = -1, i, k;
    for (i = 0; i < beats.length; i++) {
      var b = beats[i];
      if (b.t > start) { count++; if (b.ok) use.push(b); else bad++; } else if (b.ok) first = i;
    }
    if (first < 0) return null;
    use.unshift(beats[first]);
    var gap = end - use[use.length - 1].t;
    for (i = 1; i < use.length; i++) gap = Math.max(gap, use[i].t - use[i - 1].t);
    if (gap > 4 || bad > 0.15 * count) return null;
    var y = [], j = 0, sy = 0, sxy = 0, sxx = 0, mid = (GRID - 1) / 2;
    for (i = 0; i < GRID; i++) {
      var g = start + (i + 1) / 4; while (j < use.length - 2 && use[j + 1].t < g) j++;
      var a = use[j], c = use[j + 1] || a, f = c.t > a.t ? Math.min(1, Math.max(0, (g - a.t) / (c.t - a.t))) : 0;
      y.push(a.rr + f * (c.rr - a.rr)); sy += y[i]; sxy += (i - mid) * y[i]; sxx += (i - mid) * (i - mid);
    }
    var my = sy / GRID, slope = sxy / sxx, re = new Array(PAD).fill(0), im = new Array(PAD).fill(0);
    for (i = 0; i < GRID; i++) re[i] = (y[i] - my - slope * (i - mid)) * 0.5 * (1 - Math.cos(2 * Math.PI * i / GRID));
    fft(re, im);
    var df = 4 / PAD, p = []; for (k = 0; k <= PAD / 2; k++) p.push(re[k] * re[k] + im[k] * im[k]);
    // Each bin covers half a step either side; bins at the edge count in proportion.
    function area(lo, hi) { var s = 0; for (var q = 0; q < p.length; q++) { var w = Math.min(hi, (q + 0.5) * df) - Math.max(lo, (q - 0.5) * df); if (w > 0) s += p[q] * w / df; } return s; }
    var top = Math.ceil(0.04 / df); for (k = top; k <= Math.floor(0.26 / df); k++) if (p[k] > p[top]) top = k;
    var bend = p[top - 1] - 2 * p[top] + p[top + 1], shift = bend ? Math.max(-0.5, Math.min(0.5, 0.5 * (p[top - 1] - p[top + 1]) / bend)) : 0;
    var peakHz = (top + shift) * df, peak = area(peakHz - 0.015, peakHz + 0.015), total = area(0.0033, 0.4);
    if (!(total > 1e-9)) return null;
    return { peakHz: peakHz, coherence: peak / total, coherenceRatio: peak / Math.max(total - peak, total * 1e-3) };
  }

  // `joined[i]` false: a bad beat was dropped just before beat i, so i-1 and i were not neighbours.
  function timeDomain(rr, joined) {
    if (rr.length < MIN_BEATS_TIME) return null;
    var diffs = [], nn50 = 0, i;
    for (i = 1; i < rr.length; i++) {
      if (joined && !joined[i]) continue;
      var d = rr[i] - rr[i - 1];
      diffs.push(d);
      if (Math.abs(d) > 50) nn50++;
    }
    var sq = 0;
    for (i = 0; i < diffs.length; i++) sq += diffs[i] * diffs[i];
    var rmssd = diffs.length ? Math.sqrt(sq / diffs.length) : 0;
    var m = mean(rr);
    return {
      nBeats: rr.length,
      meanRR: +m.toFixed(1),
      meanHR: +(60000 / m).toFixed(1),
      sdnn: +std(rr).toFixed(1),
      rmssd: +rmssd.toFixed(1),
      pnn50: +(diffs.length ? (nn50 / diffs.length) * 100 : 0).toFixed(1)
    };
  }

  // Even-sampled tachogram -> spectrum. Resample instantaneous R-R at `fsHz`
  // over a bounded recent window so cost stays flat on long sessions.
  function freqDomain(rr, opts) {
    opts = opts || {};
    if (rr.length < MIN_BEATS_FREQ) return null;
    var fsHz = opts.resampleHz || 2;         // 2 Hz is ample below the 0.4 Hz HF ceiling
    var maxSec = opts.windowSec || 256;      // cap the window (~4 min)

    // beat times (s) from cumulative R-R
    var t = [0], i;
    for (i = 0; i < rr.length; i++) t.push(t[i] + rr[i] / 1000);
    var totalSpan = t[t.length - 1];
    var startT = Math.max(0, totalSpan - maxSec);

    // linear-interpolate instantaneous R-R onto an even grid
    var grid = [], ti = startT, bi = 0;
    while (ti <= totalSpan && grid.length < 4096) {
      while (bi < rr.length - 1 && t[bi + 1] < ti) bi++;
      grid.push(rr[Math.min(bi, rr.length - 1)]);
      ti += 1 / fsHz;
    }
    var N = nextPow2AtMost(grid.length);
    if (N < 32) return null;
    var seg = grid.slice(grid.length - N);
    var gm = mean(seg);
    var re = new Array(N), im = new Array(N), winPow = 0;
    for (i = 0; i < N; i++) {
      var w = 0.5 * (1 - Math.cos(2 * Math.PI * i / (N - 1)));   // Hann
      re[i] = (seg[i] - gm) * w; im[i] = 0; winPow += w * w;
    }
    fft(re, im);
    var half = N >> 1, freqs = [], power = [];
    var norm = 1 / (fsHz * winPow);
    for (i = 0; i <= half; i++) {
      var p = (re[i] * re[i] + im[i] * im[i]) * norm;
      if (i > 0 && i < half) p *= 2;
      freqs.push(i * fsHz / N); power.push(p);
    }

    function bandP(lo, hi) { var s = 0, k; for (k = 0; k < freqs.length; k++) if (freqs[k] >= lo && freqs[k] < hi) s += power[k]; return s; }
    var lf = bandP(0.04, 0.15), hf = bandP(0.15, 0.40), vlf = bandP(0.0033, 0.04);

    return {
      lf: +lf.toFixed(2), hf: +hf.toFixed(2), vlf: +vlf.toFixed(2),
      lfhf: +(lf / (hf || 1e-12)).toFixed(3)
    };
  }

  // One-shot: full HRV report from a raw R-R array (ms).
  function analyze(rrRaw, opts) {
    var beats = judge(rrRaw || []), rr = [], joined = [], i, last = true;
    for (i = 0; i < beats.length; i++) { if (beats[i].ok) { rr.push(beats[i].rr); joined.push(last); } last = beats[i].ok; }
    var td = timeDomain(rr, joined);
    // No coherence before a whole clean window is there, and then no spectrum either: nothing half-measured.
    var coh = coherenceAt(beats), fd = coh ? freqDomain(rr, opts) : null;
    if (fd) {
      fd.peakHz = +coh.peakHz.toFixed(3); fd.coherence = +coh.coherence.toFixed(3); fd.coherenceRatio = +coh.coherenceRatio.toFixed(3);
      fd.windowSec = WINDOW_S; fd.version = VERSION;
    }
    return {
      nBeatsRaw: (rrRaw || []).length,
      nBeatsClean: rr.length,
      time: td,
      freq: fd,
      // convenience top-level for the UI
      meanHR: td ? td.meanHR : null,
      rmssd: td ? td.rmssd : null,
      coherence: fd ? fd.coherence : null
    };
  }

  // ── What may be said about it ─────────────────────────────────────────
  // Each needs LOOKS looks in a row, four seconds apart, so one lucky window says nothing. Measured on made-up beats:
  // of 320 twenty-minute sits without a rhythm (four kinds of noise) none is called resonant or steadier, and of 120
  // five-minute sits with slow breathing, steady or a little uneven, all are.
  //   resonant: one steady wave at 0.075-0.12 Hz
  //   steadier: one steady wave, clearly more than at the start. Slower than 0.065 Hz is drift, not a rhythm.
  //   settling: beat-to-beat change a third above the start
  function createBars() {
    var runs = { resonant: 0, steadier: 0, settling: 0 };
    return { look: function (report, base) {
      var f = report && report.freq, t = report && report.time, one = !!f && f.coherence >= RESONANT;
      var now = {
        resonant: one && f.peakHz >= 0.075 && f.peakHz <= 0.12,
        steadier: one && f.peakHz >= 0.065 && !!base && f.coherence >= base.coherence + 0.2,
        settling: !!t && !!base && t.rmssd >= base.rmssd * 1.3
      }, out = {};
      for (var k in runs) { runs[k] = now[k] ? runs[k] + 1 : 0; out[k] = runs[k] >= LOOKS; }
      return out;
    } };
  }

  var API = { createBars: createBars, VERSION: VERSION, RESONANT: RESONANT, analyze: analyze, cleanRR: cleanRR, judge: judge, coherenceAt: coherenceAt, timeDomain: timeDomain, freqDomain: freqDomain,
              MIN_BEATS_TIME: MIN_BEATS_TIME, MIN_BEATS_FREQ: MIN_BEATS_FREQ };

  global.HRVAnalysis = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof globalThis !== 'undefined' ? globalThis : this);
