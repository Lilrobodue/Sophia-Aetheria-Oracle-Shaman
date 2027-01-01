/*
 * spiral-wave.js — Sophia Aetheria Spiral Wave Detection
 * ------------------------------------------------------------------
 * Downstream signatures of rotating cortical "spiral" waves
 * (Ye et al., Science 2026, DOI:10.1126/science.adx1369) from the
 * 4-channel Muse S/2 montage (AF7, AF8, TP9, TP10 @ 256 Hz).
 *
 * Three metrics per analysis window:
 *   1. Pairwise PLV matrix     — 6 channel pairs x 4 bands
 *   2. Phase-lag direction     — front<->back traveling-wave direction (L/R)
 *   3. Hemispheric coherence   — inter-hemispheric / ipsilateral PLV ratio
 *
 * What these three cannot tell: a single two-second window always gives some
 * "phase locking". Four sensors of plain noise score about .14 in gamma and
 * .26 in alpha, one hum or one shared reference on every sensor scores up to
 * 1.0, and "hemispheric-dominant" comes up in a third of all noise windows.
 * So the numbers above are recorded as they always were, and beside them:
 *
 *   4. Beyond chance           — how steadily two sensors keep a LAG over the
 *                                last 45 looks, chance taken off. 0 = nothing
 *                                beyond chance, 1 = always the same lag. Only
 *                                the lagged part counts, so noise, hum, muscle
 *                                or a reference that reaches both sensors at
 *                                the same moment gives nothing. This is what
 *                                is shown and spoken about.
 *
 * Phase extraction note:
 *   We build a band-limited *analytic* signal directly in the frequency
 *   domain (FFT -> keep only the band's positive-frequency bins, doubled
 *   -> IFFT). This folds the band-pass and the Hilbert transform into one
 *   step and is phase-accurate (no FIR group-delay misalignment). The
 *   instantaneous phase is atan2(imag, real) of that complex signal.
 *
 * Pure, dependency-free, runs client-side. Exposes window.SpiralWaveAnalyzer.
 */
(function (global) {
  'use strict';

  // ---- Constants -----------------------------------------------------------

  // Frequency bands of interest (Hz). Delta is intentionally excluded:
  // the front/back electrode spacing on Muse can't resolve <4 Hz direction.
  var BANDS = {
    theta: { low: 4, high: 8 },   // meditation, drowsiness, memory
    alpha: { low: 8, high: 13 },  // relaxed awareness, default mode
    beta:  { low: 13, high: 30 }, // active thinking, focus
    gamma: { low: 30, high: 50 }, // cross-regional binding
  };
  var BAND_NAMES = ['theta', 'alpha', 'beta', 'gamma'];

  // Center frequency per band, used to convert phase lag -> milliseconds.
  var BAND_CENTERS = { theta: 6, alpha: 10.5, beta: 21.5, gamma: 40 };

  // The six unique channel pairs and what each one probes.
  var CHANNEL_PAIRS = [
    { name: 'AF7-AF8',  a: 'AF7', b: 'AF8',  type: 'inter-hemispheric-frontal' },
    { name: 'TP9-TP10', a: 'TP9', b: 'TP10', type: 'inter-hemispheric-temporal' },
    { name: 'AF7-TP9',  a: 'AF7', b: 'TP9',  type: 'ipsilateral-left' },
    { name: 'AF8-TP10', a: 'AF8', b: 'TP10', type: 'ipsilateral-right' },
    { name: 'AF7-TP10', a: 'AF7', b: 'TP10', type: 'contralateral-left-right' },
    { name: 'AF8-TP9',  a: 'AF8', b: 'TP9',  type: 'contralateral-right-left' },
  ];

  var CHANNELS = ['AF7', 'AF8', 'TP9', 'TP10'];
  var TWO_PI = 2 * Math.PI;

  // ---- FFT (iterative radix-2, in place) -----------------------------------

  function nextPow2(n) {
    var p = 1;
    while (p < n) p <<= 1;
    return p;
  }

  function largestPow2AtMost(n) {
    var p = 1;
    while ((p << 1) <= n) p <<= 1;
    return p;
  }

  // In-place Cooley-Tukey FFT. re/im are Float64Array of length N (power of 2).
  // inverse=true performs the IFFT (with 1/N scaling).
  function fft(re, im, inverse) {
    var n = re.length;
    if (n <= 1) return;

    // Bit-reversal permutation
    for (var i = 1, j = 0; i < n; i++) {
      var bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        var tr = re[i]; re[i] = re[j]; re[j] = tr;
        var ti = im[i]; im[i] = im[j]; im[j] = ti;
      }
    }

    var sign = inverse ? 1 : -1;
    for (var len = 2; len <= n; len <<= 1) {
      var ang = sign * TWO_PI / len;
      var wpr = Math.cos(ang);
      var wpi = Math.sin(ang);
      for (var start = 0; start < n; start += len) {
        var wr = 1, wi = 0;
        var halfLen = len >> 1;
        for (var k = 0; k < halfLen; k++) {
          var iEven = start + k;
          var iOdd = start + k + halfLen;
          var er = re[iEven], ei = im[iEven];
          var or_ = re[iOdd], oi = im[iOdd];
          var tr2 = or_ * wr - oi * wi;
          var ti2 = or_ * wi + oi * wr;
          re[iEven] = er + tr2;
          im[iEven] = ei + ti2;
          re[iOdd] = er - tr2;
          im[iOdd] = ei - ti2;
          var nwr = wr * wpr - wi * wpi;
          wi = wr * wpi + wi * wpr;
          wr = nwr;
        }
      }
    }

    if (inverse) {
      for (var m = 0; m < n; m++) {
        re[m] /= n;
        im[m] /= n;
      }
    }
  }

  // ---- Band-limited analytic phase -----------------------------------------

  // Given a real signal window (length = power of 2), returns an object
  // mapping each band name -> Float64Array of instantaneous phase (radians).
  function bandAnalyticPhases(signal, sampleRate) {
    var N = signal.length;

    // Detrend (remove DC / slow mean) so band masking is clean.
    var mean = 0;
    for (var i = 0; i < N; i++) mean += signal[i];
    mean /= N;

    var baseRe = new Float64Array(N);
    var baseIm = new Float64Array(N);
    for (var s = 0; s < N; s++) baseRe[s] = signal[s] - mean;
    fft(baseRe, baseIm, false);

    var out = {};
    for (var bi = 0; bi < BAND_NAMES.length; bi++) {
      var band = BAND_NAMES[bi];
      var lo = BANDS[band].low;
      var hi = BANDS[band].high;

      // Bin indices for this band (positive frequencies only).
      var loBin = Math.max(1, Math.ceil(lo * N / sampleRate));
      var hiBin = Math.min((N >> 1) - 1, Math.floor(hi * N / sampleRate));

      var re = new Float64Array(N);
      var im = new Float64Array(N);
      // Keep only this band's positive-frequency bins, doubled -> analytic.
      for (var k = loBin; k <= hiBin; k++) {
        re[k] = 2 * baseRe[k];
        im[k] = 2 * baseIm[k];
      }
      fft(re, im, true); // IFFT -> band-limited analytic time signal

      var phase = new Float64Array(N);
      for (var t = 0; t < N; t++) phase[t] = Math.atan2(im[t], re[t]);
      out[band] = phase;
    }
    return out;
  }

  // ---- PLV between two phase series ----------------------------------------

  // edgeTrim discards samples at both ends to avoid IFFT edge ringing.
  function plvFromPhases(phaseA, phaseB, edgeTrim) {
    var N = phaseA.length;
    var start = edgeTrim;
    var end = N - edgeTrim;
    if (end - start < 8) { start = 0; end = N; }

    var sumCos = 0, sumSin = 0;
    var count = end - start;
    for (var i = start; i < end; i++) {
      var diff = phaseA[i] - phaseB[i];
      sumCos += Math.cos(diff);
      sumSin += Math.sin(diff);
    }
    var mCos = sumCos / count;
    var mSin = sumSin / count;
    return {
      plv: Math.sqrt(mCos * mCos + mSin * mSin),
      phaseDiff: Math.atan2(mSin, mCos), // mean phase diff (A relative to B)
    };
  }

  function lagMsFromPhaseDiff(phaseDiff, band) {
    var f = BAND_CENTERS[band] || 10;
    return (phaseDiff / TWO_PI) * (1000 / f);
  }

  function directionFromPhaseDiff(phaseDiff, strength) {
    if (strength < 0.1) return 'indeterminate';
    // phaseDiff = front - back. Positive => front leads => wave front-to-back.
    return phaseDiff > 0 ? 'front-to-back' : 'back-to-front';
  }

  // ---- Beyond chance: lagged phase locking over many looks -----------------

  var BEYOND_N = 512, BEYOND_KEEP = 45, BEYOND_MIN = 20;
  // Gamma stops at 45 Hz here: mains hum sits at 50 or 60 Hz and is the same on every sensor.
  var BEYOND_BINS = { theta: [8, 16], alpha: [16, 26], beta: [26, 60], gamma: [60, 90] };   // half-hertz steps

  // One look: for every pair and frequency step, the lagged part of the cross-spectrum, -1..1.
  function lagLook(channels) {
    var F = {}, c, i, k;
    for (c = 0; c < 4; c++) {
      var x = channels[CHANNELS[c]], o = x.length - BEYOND_N, re = new Float64Array(BEYOND_N), im = new Float64Array(BEYOND_N), m = 0;
      for (i = 0; i < BEYOND_N; i++) m += x[o + i];
      m /= BEYOND_N;
      for (i = 0; i < BEYOND_N; i++) re[i] = (x[o + i] - m) * (0.5 - 0.5 * Math.cos(TWO_PI * i / BEYOND_N));
      fft(re, im, false);
      F[CHANNELS[c]] = { re: re, im: im };
    }
    var power = function (f, a, b) { var s = 0; for (var q = a; q <= b; q++) s += f.re[q] * f.re[q] + f.im[q] * f.im[q]; return s / (b - a + 1); };
    var out = CHANNEL_PAIRS.map(function (p) {
      var A = F[p.a], B = F[p.b], u = new Float64Array(90);
      for (k = 8; k < 90; k++) {
        var n = Math.sqrt((A.re[k] * A.re[k] + A.im[k] * A.im[k]) * (B.re[k] * B.re[k] + B.im[k] * B.im[k]));
        u[k] = n > 0 ? (A.im[k] * B.re[k] - A.re[k] * B.im[k]) / n : 0;
      }
      return u;
    });
    // Power at 43-45 Hz and at 32-38 Hz: see humIn.
    out.skirt = CHANNELS.map(function (ch) { return [power(F[ch], 86, 90), power(F[ch], 64, 76)]; });
    return out;
  }

  // Strong mains hum spills into gamma, and reaches the sensors with slightly different lags, which would look
  // like the halves working together. A brain, plain noise and a tight jaw are all flat or falling there (under
  // 1.5 dB in every test); hum makes it rise (4 to 7 dB on a real, worn headband). Then gamma cannot be read, nor
  // beta, where the same leak reaches down to on that recording.
  function humIn(looks) {
    var rise = CHANNELS.map(function (_, c) { var hi = 0, lo = 0; looks.forEach(function (l) { hi += l.skirt[c][0]; lo += l.skirt[c][1]; }); return lo > 0 ? 10 * Math.log(hi / lo) / Math.LN10 : 0; }).sort(function (a, b) { return b - a; });
    return rise[1] > 2.5;
  }

  // Pooled over the given pairs. Products of two different looks only (sum squared less the squares), so
  // chance averages out to nothing instead of adding up.
  function beyond(looks, pairs, band) {
    if (looks.length < BEYOND_MIN) return null;
    var num = 0, den = 0, b = BEYOND_BINS[band];
    pairs.forEach(function (p) {
      for (var k = b[0]; k < b[1]; k++) {
        var s = 0, s2 = 0, sa = 0;
        for (var i = 0; i < looks.length; i++) { var u = looks[i][p][k]; s += u; s2 += u * u; sa += Math.abs(u); }
        num += s * s - s2; den += sa * sa - s2;
      }
    });
    return den > 0 ? Math.sqrt(Math.max(0, num / den)) : 0;
  }

  // ---- 2D traveling-wave vector --------------------------------------------
  // The 4 electrodes form a rough rectangle (x = right+, y = front+). Fitting a
  // planar phase gradient across them yields an actual propagation direction and
  // (approximate) speed — the closest a 4-electrode headband can get to "spin".
  var ELECTRODE_XY = {
    AF7: { x: -1, y: 1 }, AF8: { x: 1, y: 1 },   // forehead L / R
    TP9: { x: -1, y: -1 }, TP10: { x: 1, y: -1 }, // behind ears L / R
  };
  var HALF_W_M = 0.05; // ~half the AF7<->AF8 span (m), for speed scaling
  var HALF_H_M = 0.06; // ~half the front<->back span (m)

  function wrapDeg180(d) {
    while (d > 180) d -= 360;
    while (d <= -180) d += 360;
    return d;
  }

  function waveDirectionLabel(deg) {
    var dirs = [[0, 'rightward'], [45, 'front-right'], [90, 'forward'], [135, 'front-left'],
                [180, 'leftward'], [-135, 'back-left'], [-90, 'backward'], [-45, 'back-right']];
    var best = '', bd = 999;
    for (var i = 0; i < dirs.length; i++) {
      var diff = Math.abs(wrapDeg180(deg - dirs[i][0]));
      if (diff < bd) { bd = diff; best = dirs[i][1]; }
    }
    return best;
  }

  // phases: { ch: { band: Float32Array } }. Returns the planar-fit wave vector.
  function computeTravelingWave(phases, band, edgeTrim) {
    var ref = phases.AF7[band];
    var rel = { AF7: 0 };
    var strengths = [];
    ['AF8', 'TP9', 'TP10'].forEach(function (ch) {
      var r = plvFromPhases(phases[ch][band], ref, edgeTrim);
      rel[ch] = r.phaseDiff;   // mean phase of ch relative to AF7 (radians)
      strengths.push(r.plv);
    });
    var meanStrength = strengths.reduce(function (a, b) { return a + b; }, 0) / strengths.length;

    // Closed-form least-squares plane fit (orthogonal 2x2 layout).
    var a = (rel.AF7 + rel.AF8 + rel.TP9 + rel.TP10) / 4;
    var gx = ((rel.AF8 - rel.AF7) + (rel.TP10 - rel.TP9)) / 4; // rad per x-unit
    var gy = ((rel.AF7 - rel.TP9) + (rel.AF8 - rel.TP10)) / 4; // rad per y-unit

    // Planarity (R^2): how well the 4 phases fit a single plane.
    var ssRes = 0, ssTot = 0;
    ['AF7', 'AF8', 'TP9', 'TP10'].forEach(function (ch) {
      var c = ELECTRODE_XY[ch];
      var pred = a + gx * c.x + gy * c.y;
      ssRes += (rel[ch] - pred) * (rel[ch] - pred);
      ssTot += (rel[ch] - a) * (rel[ch] - a);
    });
    var goodness = ssTot > 1e-9 ? Math.max(0, 1 - ssRes / ssTot) : 1;

    // Physical wavenumber & propagation direction (wave travels along -gradient).
    var kx = gx / HALF_W_M, ky = gy / HALF_H_M;
    var kmag = Math.sqrt(kx * kx + ky * ky);
    var angleDeg = Math.atan2(-ky, -kx) * 180 / Math.PI; // 0=right, 90=front
    var f = BAND_CENTERS[band] || 10;
    var speed = kmag > 1e-3 ? (TWO_PI * f) / kmag : null; // m/s; null = near-standing

    return { angleDeg: angleDeg, speedMps: speed, goodness: goodness, strength: meanStrength };
  }

  // ---- Analyzer ------------------------------------------------------------

  function SpiralWaveAnalyzer(opts) {
    opts = opts || {};
    this.sampleRate = opts.sampleRate || 256;
    // Target analysis window (samples). Snapped to a power of two at analyze().
    this.windowSize = opts.windowSize || 512; // ~2 s at 256 Hz
    this.minSamples = opts.minSamples || 256;  // need >=1 s to be meaningful
    // Band used for the directional (front<->back) read-out.
    this.directionBand = opts.directionBand || 'alpha';
    this.reset();
  }

  // Forget the looks gathered so far (a new headband, or the headband was off).
  SpiralWaveAnalyzer.prototype.reset = function () { this._looks = []; this._lookAt = -Infinity; this._lastWave = null; };

  // Take one look a second and answer for the last 45. null until 20 are in.
  SpiralWaveAnalyzer.prototype._beyondChance = function (channels, now) {
    if (now - this._lookAt >= 950 && CHANNELS.every(function (c) { return channels[c].length >= BEYOND_N; })) {
      if (now - this._lookAt > 10000) this._looks = [];        // a long gap: start again
      this._lookAt = now;
      this._looks.push(lagLook(channels));
      if (this._looks.length > BEYOND_KEEP) this._looks.shift();
    }
    var L = this._looks, ready = L.length >= BEYOND_MIN, hum = ready && humIn(L);
    var out = { version: 1, looks: L.length, need: BEYOND_MIN, ready: ready, hum: hum, pairs: {}, halves: {}, frontBack: {}, strongest: null };
    BAND_NAMES.forEach(function (b) {
      var get = function (pairs) { return hum && (b === 'gamma' || b === 'beta') ? null : beyond(L, pairs, b); };
      CHANNEL_PAIRS.forEach(function (p, i) { (out.pairs[p.name] = out.pairs[p.name] || {})[b] = get([i]); });
      out.halves[b] = get([0, 1]);        // left with right: AF7-AF8, TP9-TP10
      out.frontBack[b] = get([2, 3]);     // front with back, same side: AF7-TP9, AF8-TP10
      if (out.halves[b] != null && (!out.strongest || out.halves[b] > out.halves[out.strongest])) out.strongest = b;
    });
    return out;
  };

  // channels: { AF7:[..], AF8:[..], TP9:[..], TP10:[..] } raw sample arrays.
  // Returns the full spiral-metric object, or null if there isn't enough data.
  SpiralWaveAnalyzer.prototype.analyze = function (channels, timestamp) {
    // Determine usable window length common to all four channels.
    var minLen = Infinity;
    for (var c = 0; c < CHANNELS.length; c++) {
      var arr = channels[CHANNELS[c]];
      if (!arr || arr.length < this.minSamples) return null;
      if (arr.length < minLen) minLen = arr.length;
    }
    var target = Math.min(this.windowSize, minLen);
    var N = largestPow2AtMost(target);
    if (N < this.minSamples) return null;

    var edgeTrim = Math.min(64, Math.floor(N * 0.1));

    // Per-channel band-limited analytic phase for the most recent N samples.
    var phases = {};
    for (var ci = 0; ci < CHANNELS.length; ci++) {
      var ch = CHANNELS[ci];
      var full = channels[ch];
      var win = full.slice(full.length - N);
      phases[ch] = bandAnalyticPhases(win, this.sampleRate);
    }

    // 1) Pairwise PLV matrix: { pairName: { band: { plv, phaseDiff } } }
    var plvMatrix = {};
    for (var pi = 0; pi < CHANNEL_PAIRS.length; pi++) {
      var pair = CHANNEL_PAIRS[pi];
      var perBand = {};
      for (var bi = 0; bi < BAND_NAMES.length; bi++) {
        var band = BAND_NAMES[bi];
        perBand[band] = plvFromPhases(phases[pair.a][band], phases[pair.b][band], edgeTrim);
      }
      plvMatrix[pair.name] = perBand;
    }

    // 2) Phase-lag direction (front -> back) in the directional band.
    var dBand = this.directionBand;
    var leftRaw = plvFromPhases(phases.AF7[dBand], phases.TP9[dBand], edgeTrim);
    var rightRaw = plvFromPhases(phases.AF8[dBand], phases.TP10[dBand], edgeTrim);

    var left = {
      lagMs: lagMsFromPhaseDiff(leftRaw.phaseDiff, dBand),
      direction: directionFromPhaseDiff(leftRaw.phaseDiff, leftRaw.plv),
      strength: leftRaw.plv,
      band: dBand,
    };
    var right = {
      lagMs: lagMsFromPhaseDiff(rightRaw.phaseDiff, dBand),
      direction: directionFromPhaseDiff(rightRaw.phaseDiff, rightRaw.plv),
      strength: rightRaw.plv,
      band: dBand,
    };
    var biLag = (left.lagMs + right.lagMs) / 2;
    var biStrength = Math.min(left.strength, right.strength);
    // Symmetry: how aligned the two pathways' phase offsets are (0..1).
    var symmetry = (1 + Math.cos(leftRaw.phaseDiff - rightRaw.phaseDiff)) / 2;
    var bilateral = {
      lagMs: biLag,
      direction: directionFromPhaseDiff((leftRaw.phaseDiff + rightRaw.phaseDiff) / 2, biStrength),
      symmetry: symmetry,
    };
    var phaseLag = { left: left, right: right, bilateral: bilateral };

    // 3) Hemispheric coherence ratio, per band.
    var hcr = {};
    var dominantBand = BAND_NAMES[0];
    var bestInter = -1;
    for (var hbi = 0; hbi < BAND_NAMES.length; hbi++) {
      var hb = BAND_NAMES[hbi];
      var interHemi = (plvMatrix['AF7-AF8'][hb].plv + plvMatrix['TP9-TP10'][hb].plv) / 2;
      var ipsi = (plvMatrix['AF7-TP9'][hb].plv + plvMatrix['AF8-TP10'][hb].plv) / 2;
      var ratio = ipsi > 0.01 ? interHemi / ipsi : interHemi * 100;
      hcr[hb] = {
        interHemisphericPLV: interHemi,
        ipsilateralPLV: ipsi,
        hcr: ratio,
        interpretation: ratio > 1.2 ? 'hemispheric-dominant'
                      : ratio < 0.8 ? 'ipsilateral-dominant' : 'balanced',
      };
      if (interHemi > bestInter) { bestInter = interHemi; dominantBand = hb; }
    }

    // 4) 2D traveling-wave vector (direction + speed), plus a cross-window
    //    rotation rate — the "spin" proxy: how fast the propagation direction
    //    turns between updates (+ = counter-clockwise).
    var tw = computeTravelingWave(phases, dBand, edgeTrim);
    var nowTs = timestamp || (typeof performance !== 'undefined' ? performance.now() : 0);
    var rotationDegPerSec = null;
    if (this._lastWave && tw.strength >= 0.2 && this._lastWave.strength >= 0.2) {
      var dt = (nowTs - this._lastWave.t) / 1000;
      if (dt > 0 && dt < 6) rotationDegPerSec = wrapDeg180(tw.angleDeg - this._lastWave.angleDeg) / dt;
    }
    this._lastWave = { angleDeg: tw.angleDeg, t: nowTs, strength: tw.strength };
    var travelingWave = {
      band: dBand,
      angleDeg: Math.round(tw.angleDeg),
      direction: waveDirectionLabel(tw.angleDeg),
      speedMps: tw.speedMps != null ? Math.round(tw.speedMps * 100) / 100 : null,
      planarity: Math.round(tw.goodness * 100) / 100,
      strength: Math.round(tw.strength * 100) / 100,
      rotationDegPerSec: rotationDegPerSec != null ? Math.round(rotationDegPerSec) : null,
    };

    return {
      timestamp: nowTs,
      windowSamples: N,
      windowSeconds: N / this.sampleRate,
      plvMatrix: plvMatrix,
      phaseLag: phaseLag,
      hcr: hcr,
      dominantBand: dominantBand,
      travelingWave: travelingWave,
      beyondChance: this._beyondChance(channels, nowTs),
    };
  };

  // Compact snapshot for export / timeline (rounded, small footprint).
  SpiralWaveAnalyzer.prototype.summarize = function (result) {
    if (!result) return null;
    var r2 = function (x) { return Math.round(x * 100) / 100; };
    var matrix = {};
    for (var p in result.plvMatrix) {
      if (!result.plvMatrix.hasOwnProperty(p)) continue;
      var key = p.replace('-', '_');
      matrix[key] = {};
      for (var b = 0; b < BAND_NAMES.length; b++) {
        matrix[key][BAND_NAMES[b]] = r2(result.plvMatrix[p][BAND_NAMES[b]].plv);
      }
    }
    var hcrOut = {};
    for (var hb in result.hcr) {
      if (!result.hcr.hasOwnProperty(hb)) continue;
      hcrOut[hb] = {
        interHemi: r2(result.hcr[hb].interHemisphericPLV),
        ipsi: r2(result.hcr[hb].ipsilateralPLV),
        hcr: r2(result.hcr[hb].hcr),
        interp: result.hcr[hb].interpretation,
      };
    }
    var pl = result.phaseLag;
    return {
      plv_matrix: matrix,
      phase_lag_left: { lagMs: r2(pl.left.lagMs), direction: pl.left.direction, strength: r2(pl.left.strength), band: pl.left.band },
      phase_lag_right: { lagMs: r2(pl.right.lagMs), direction: pl.right.direction, strength: r2(pl.right.strength), band: pl.right.band },
      phase_lag_bilateral: { lagMs: r2(pl.bilateral.lagMs), direction: pl.bilateral.direction, symmetry: r2(pl.bilateral.symmetry) },
      hcr: hcrOut,
      dominant_band: result.dominantBand,
      traveling_wave: result.travelingWave || null,
      // New in this version: the same question with chance, hum and shared reference taken off (0..1).
      beyond_chance: summarizeBeyond(result.beyondChance),
    };
  };

  function summarizeBeyond(b) {
    if (!b || !b.ready) return null;
    var r2 = function (x) { return x == null ? null : Math.round(x * 100) / 100; }, halves = {}, frontBack = {};
    BAND_NAMES.forEach(function (n) { halves[n] = r2(b.halves[n]); frontBack[n] = r2(b.frontBack[n]); });
    return { version: b.version, looks: b.looks, hum: b.hum, halves: halves, front_back: frontBack };
  }

  // Expose constants for the UI layer.
  // From this value on it is worth saying out loud. Noise, hum, jaw and shared reference never passed .27 in 500 minutes.
  SpiralWaveAnalyzer.CLEAR = 0.3;
  SpiralWaveAnalyzer.beyondWord = function (v) { return v == null ? 'no reading' : v >= 0.3 ? 'clearly beyond chance' : v >= 0.2 ? 'a little beyond chance' : 'no more than chance'; };
  SpiralWaveAnalyzer.BANDS = BANDS;
  SpiralWaveAnalyzer.BAND_NAMES = BAND_NAMES;
  SpiralWaveAnalyzer.CHANNEL_PAIRS = CHANNEL_PAIRS;
  SpiralWaveAnalyzer.BAND_CENTERS = BAND_CENTERS;

  global.SpiralWaveAnalyzer = SpiralWaveAnalyzer;
})(typeof window !== 'undefined' ? window : globalThis);
