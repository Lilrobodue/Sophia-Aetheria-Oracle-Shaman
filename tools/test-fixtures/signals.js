/* signals.js — made-up headband and heart signals for the tests, the same every run (seeded).
 * 256 samples a second, microvolts; heartbeats in milliseconds. No recording of anyone is in this repo. */
'use strict';
const rng = (seed = 1) => { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const gauss = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
const white = (n, amp, seed) => { const r = rng(seed); return Float32Array.from({ length: n }, () => amp * gauss(r)); };
// falls with frequency, the way a resting brain does
const pink = (n, amp, seed) => { const r = rng(seed); let a = 0, b = 0, c = 0; return Float32Array.from({ length: n }, () => { const w = gauss(r); a = .99765 * a + w * .099046; b = .963 * b + w * .2965164; c = .57 * c + w * 1.0526913; return amp * (a + b + c + w * .1848) / 2.6; }); };
const flat = (n, v = 0) => new Float32Array(n).fill(v);
const mains = (n, amp, hz = 60) => Float32Array.from({ length: n }, (_, i) => amp * Math.sin(2 * Math.PI * hz * i / 256));
// one wandering wave; the same one read `late` samples later
const wave = (n, hz, amp, seed) => { const r = rng(seed); let ph = 0, env = 1; const x = new Float32Array(n + 64); for (let i = 0; i < x.length; i++) { ph += 2 * Math.PI * hz / 256 + .08 * gauss(r); env += (1 - env) * .004 + .03 * gauss(r); x[i] = amp * Math.max(0, env) * Math.sin(ph); } return (late = 0) => x.subarray(64 - late, 64 - late + n); };
const add = (...xs) => xs[0].map((_, i) => xs.reduce((s, x) => s + x[i], 0));
const beats = (sec, { mean = 850, swing = 40, bpm = 6, jitter = 8, seed = 1 } = {}) => { const r = rng(seed), rr = []; let t = 0; while (t < sec) { const v = mean + swing * Math.sin(2 * Math.PI * bpm / 60 * t) + jitter * gauss(r); t += v / 1000; rr.push(v); } return rr; };
module.exports = { rng, gauss, white, pink, flat, mains, wave, add, beats, SENSORS: ['TP9', 'AF7', 'AF8', 'TP10'] };
