/* page.js — runs Sophia's page script in plain node, for tests. No browser, no installs.
 *
 *   const { openPage } = require('./tools/test-fixtures/page.js');
 *   const page = openPage();                 // the classic scripts, then the inline script of index.html
 *   page.run('sendMessage()');               // any code, in the page's own scope (its let/const included)
 *   page.el('messageInput').value = 'hi';    // elements exist when index.html has that id
 *   page.tick(3500);                         // moves the clock and fires timers; nothing really waits
 *   page.sent   page.tones   page.toasts     // what went out, what sounded, what was said
 *   page.spoken page.loudness()              // what was read aloud; how loud the tones are at this moment (0 to 1)
 *   openPage({ reduced: true })              // a person who asked their system for less motion
 *
 * The elements are stand-ins: they hold text, values and classes, they do not lay anything out.
 */
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = process.env.SOPHIA_ROOT || path.join(__dirname, '..', '..');

function openPage({ reduced = false } = {}) {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const start = html.indexOf('<script>', html.indexOf('<body>')), inline = html.slice(start + 8, html.indexOf('</script>', start));
  const page = { sent: [], tones: [], toasts: [], errors: [], files: [], spoken: [], frames: [], holds: 0 };

  // ---- clock ----
  let now = 1.7e12, seq = 0; const timers = new Map();
  const setT = (every) => (fn, ms = 0, ...a) => { const id = ++seq; timers.set(id, { fn: () => fn(...a), at: now + Math.max(0, +ms || 0), every: every ? Math.max(1, +ms || 0) : 0 }); return id; };
  page.settle = async () => { for (let i = 0; i < 30; i++) await new Promise(r => setImmediate(r)); };
  page.tick = async (ms) => {
    const end = now + ms; await page.settle();
    for (;;) {
      const next = [...timers].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      const [id, t] = next; now = Math.max(now, t.at);
      if (t.every) t.at = now + t.every; else timers.delete(id);
      try { t.fn(); } catch (e) { page.errors.push(e); }
      await page.settle();
    }
    now = end;
  };
  class Clock extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }

  // ---- elements ----
  const anything = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : anything), apply: () => anything, construct: () => anything, set: () => true });
  class El {
    constructor(tag, attrs = {}) {
      Object.assign(this, { tagName: tag.toUpperCase(), id: '', value: '', checked: false, disabled: false, textContent: '', style: { setProperty() {}, removeProperty() {} }, dataset: {}, children: [], options: [], files: [], width: 300, height: 150, scrollTop: 0, scrollHeight: 0, clientHeight: 0, clientWidth: 0 }, attrs);
      this._on = {}; this._html = ''; this._cls = new Set(); this._q = {};
      const c = this._cls; this.classList = { add: (...n) => n.forEach(x => c.add(x)), remove: (...n) => n.forEach(x => c.delete(x)), contains: n => c.has(n), toggle: (n, f) => { const on = f === undefined ? !c.has(n) : f; on ? c.add(n) : c.delete(n); return on; } };
    }
    get className() { return [...this._cls].join(' '); } set className(v) { this._cls.clear(); String(v).split(/\s+/).filter(Boolean).forEach(x => this._cls.add(x)); }
    get innerHTML() { return this._html; } set innerHTML(v) { this._html = String(v); this.textContent = this._html.replace(/<[^>]*>/g, ' '); }
    get innerText() { return this.textContent; }
    get lastElementChild() { return this.children[this.children.length - 1] || null; } get firstElementChild() { return this.children[0] || this.querySelector('*'); }
    addEventListener(n, f) { (this._on[n] = this._on[n] || []).push(f); } removeEventListener() {} dispatchEvent() { return true; }
    appendChild(c) { this.children.push(c); c.parentNode = this; return c; } append(...c) { c.forEach(x => this.appendChild(x)); } prepend(c) { this.children.unshift(c); } insertBefore(c) { return this.appendChild(c); }
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(c => c !== this); } removeChild(c) { this.children = this.children.filter(x => x !== c); }
    querySelector(s) { return (this._q[s] = this._q[s] || new El('div')); } querySelectorAll() { return []; } closest() { return null; } contains() { return false; }
    setAttribute(k, v) { this[k] = v; } getAttribute(k) { return this[k] ?? null; } removeAttribute(k) { delete this[k]; } insertAdjacentHTML(p, h) { this.innerHTML += h; }
    getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 }; } getContext() { return anything; } focus() {} blur() {} select() {} scrollIntoView() {} scrollTo() {} play() { return Promise.resolve(); } pause() {}
    click() { if (this.download) page.files.push({ name: this.download, text: urls[this.href] }); (this._on.click || []).forEach(f => f({ preventDefault() {}, stopPropagation() {}, target: this })); }
  }
  const byId = {};
  for (const m of html.slice(html.indexOf('<body>'), start).matchAll(/<([a-z0-9]+)\b([^>]*?)\bid="([^"$]+)"([^>]*)>/gi)) {
    const a = m[2] + ' ' + m[4];
    byId[m[3]] = new El(m[1], { id: m[3], value: (a.match(/\bvalue="([^"]*)"/) || [])[1] || '', checked: /\bchecked\b/.test(a) });
    byId[m[3]].className = (a.match(/\bclass="([^"]*)"/) || [])[1] || '';
  }
  const find = (el, id) => { for (const c of el.children) { if (c.id === id) return c; const d = find(c, id); if (d) return d; } return null; };
  const body = new El('body');
  page.el = (id) => byId[id] || find(byId.chatContainer, id) || find(body, id) || null;
  const document = Object.assign(new El('document'), { body, head: new El('head'), documentElement: new El('html'), hidden: false, visibilityState: 'visible', readyState: 'loading', createElement: t => new El(t), createTextNode: t => new El('text', { textContent: t }), getElementById: page.el, createElementNS: (n, t) => new El(t) });

  // ---- sound: every oscillator that reaches a gain is written down, in fake time ----
  // A parameter with its plan: steps and straight ramps, read at the fake time. Taking part of the plan away gives the
  // value before it, as in a browser. page.waking: the sound system is not running yet, so .value is only what was put there. cancelAndHoldAtTime is only counted: what Chrome makes of it is not what it says.
  const param = (ctx, first = 0) => {
    let plan = [{ t: ctx.currentTime, v: first }], said = first; const add = (e) => { plan.push(e); plan.sort((a, b) => a.t - b.t); };
    return {
      get value() { if (page.waking) return said; let at = plan[0]; for (const e of plan) { if (e.t <= ctx.currentTime) at = e; else return e.ramp ? at.v + (e.v - at.v) * (ctx.currentTime - at.t) / (e.t - at.t) : at.v; } return at.v; },
      set value(v) { said = v; add({ t: ctx.currentTime, v }); }, setValueAtTime(v, t) { add({ t, v }); }, linearRampToValueAtTime(v, t) { add({ t, v, ramp: true }); },
      cancelScheduledValues(t) { plan = plan.filter((e, i) => !i || e.t < t); }, cancelAndHoldAtTime(t) { page.holds++; const v = this.value; this.cancelScheduledValues(t); add({ t, v }); }, exponentialRampToValueAtTime() {}, setTargetAtTime() {},
    };
  };
  class Audio2 {
    constructor() { this.state = 'running'; this.sampleRate = 48000; this.destination = { end: true }; this.t0 = now; } get currentTime() { return (now - this.t0) / 1000; }
    resume() { this.state = 'running'; return Promise.resolve(); } close() { return Promise.resolve(); }
    node() { return { context: this, gain: param(this, 1), connect(n) { this.to = n; return n; }, disconnect() { this.to = null; }, fftSize: 2048, frequencyBinCount: 1024 }; }
    createGain() { return this.node(); } createChannelMerger() { return this.node(); } createAnalyser() { return this.node(); }
    createOscillator() {
      const at = (s) => this.t0 + s * 1000, tone = { hz: 0, from: null, to: null }, listeners = []; let timer = null;
      const end = () => { if (tone.done) return; tone.done = true; tone.to = now; if (osc.onended) osc.onended(); listeners.forEach(f => f()); };
      const osc = { frequency: { value: 0, setValueAtTime: (v) => { tone.hz = v; }, linearRampToValueAtTime() {} }, detune: param(this), onended: null, connect: n => (tone.out = n), disconnect() { tone.out = null; }, addEventListener: (n, f) => { if (n === 'ended') listeners.push(f); },
        start: () => { tone.from = now; page.tones.push(tone); }, stop: (s) => { if (tone.done) return; const when = s === undefined ? now : at(s); timers.delete(timer); if (when <= now) { tone.to = now; timer = setT(false)(end, 0); } else timer = setT(false)(end, when - now); } };
      return osc;
    }
  }
  // Seconds of sound between two moments of the fake clock.
  page.now = () => now;
  page.sounding = (from, to = now) => page.tones.map(t => Math.max(0, Math.min(t.to ?? to, to) - Math.max(t.from, from)) / 1000);
  // Every tone that sounds now, times each gain on its way to the speaker.
  page.loudness = () => page.tones.filter(t => t.from <= now && (t.to ?? Infinity) > now).reduce((sum, t) => { let g = 1, n = t.out; while (n && !n.end) { g *= n.gain ? n.gain.value : 0; n = n.to; } return sum + (n ? g : 0); }, 0);

  // ---- the rest of a browser ----
  const store = {}, urls = {};
  // One utterance a second. cancel() empties the line and ends the one being said, which some browsers report as 'end'.
  const line = []; let saying = null, sayTimer = null;
  const sayNext = () => { if (saying || !line.length) return; saying = line.shift(); page.spoken.push(saying.text); sayTimer = setT(false)(sayDone, 1000); };
  const sayDone = () => { const u = saying; saying = null; if (u && u.onend) u.onend({}); sayNext(); };
  const voice = { speak(u) { line.push(u); sayNext(); }, cancel() { page.hushed = true; line.length = 0; timers.delete(sayTimer); if (saying) sayDone(); }, getVoices: () => [] };
  const context = {
    console: { log() {}, info() {}, debug() {}, group() {}, groupEnd() {}, warn() {}, error: (...a) => page.errors.push(a.map(String).join(' ')) },
    document, navigator: { userAgent: 'node', platform: '', hardwareConcurrency: 8, onLine: true, mediaDevices: {}, storage: {} }, location: { href: 'http://localhost/', protocol: 'http:', hostname: 'localhost', search: '', origin: 'http://localhost' },
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } }, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    setTimeout: setT(false), setInterval: setT(true), clearTimeout: id => timers.delete(id), clearInterval: id => timers.delete(id), requestAnimationFrame: f => { page.frames.push(f); return page.frames.length; }, cancelAnimationFrame: id => { if (id) page.frames[id - 1] = null; }, queueMicrotask,
    fetch: async (url, o = {}) => { page.sent.push({ url: String(url), body: String(o.body || '') }); if (page.reply) return page.reply(url, o); throw new Error('offline'); },
    Date: Clock, performance: { now: () => now - 1.7e12 }, crypto: require('crypto').webcrypto, TextEncoder, TextDecoder, AbortController, URLSearchParams,
    URL: Object.assign(function (u, b) { return new URL(u, b); }, { createObjectURL: b => { const u = 'blob:' + (++seq); urls[u] = b.text2; return u; }, revokeObjectURL() {} }),
    Blob: class { constructor(p) { this.text2 = p.join(''); this.size = this.text2.length; } }, File: class {}, FileReader: class {}, Worker: class { postMessage() {} terminate() {} addEventListener() {} }, Event, CustomEvent, EventTarget, MessageChannel: class { constructor() { this.port1 = {}; this.port2 = {}; } },
    AudioContext: Audio2, OfflineAudioContext: class {}, speechSynthesis: voice, SpeechSynthesisUtterance: class { constructor(t) { this.text = t; } },
    matchMedia: q => ({ matches: reduced && /prefers-reduced-motion/.test(q), addEventListener() {}, addListener() {} }), alert() {}, confirm: () => true, prompt: () => page.answer || null, innerWidth: 1440, innerHeight: 900, devicePixelRatio: 1, screen: {}, history: {}, getComputedStyle: () => ({}), scrollTo() {},
    indexedDB: { open: () => ({}) }, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return true; }, IntersectionObserver: class { observe() {} }, ResizeObserver: class { observe() {} }, MutationObserver: class { observe() {} }, caches: undefined,
  };
  context.window = context.self = context.globalThis = context; vm.createContext(context);
  for (const m of html.slice(0, start).matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"><\/script>/g)) {
    const f = path.join(ROOT, m[1]); if (/^https?:/.test(m[1]) || !fs.existsSync(f)) continue;
    vm.runInContext(fs.readFileSync(f, 'utf8'), context, { filename: m[1] });
  }
  vm.runInContext(inline, context, { filename: 'index.html' });
  page.run = (code) => vm.runInContext(code, context);
  page.give = (name, value) => { context[name] = value; };
  page.run('{ const real = showStatus; showStatus = (m, k) => { __toast(String(m)); return real(m, k); }; }'.replace('__toast', '__toasts.push') .replace(/^/, 'var __toasts = [];'));
  page.toasts = context.__toasts;
  const bubble = (c) => (c._q['.message-content'] || {}).innerHTML ? c._q['.message-content'] : c;   // a streamed reply is written into its own box
  page.chat = () => byId.chatContainer.children.map(c => bubble(c).textContent.replace(/\s+/g, ' ').trim());
  page.chatHTML = () => byId.chatContainer.children.map(c => bubble(c).innerHTML);
  return page;
}

/** One line per check, a count at the end, a failing exit code when one fails. */
function checks(name) {
  let bad = 0, n = 0;
  const ok = (pass, what) => { n++; if (!pass) bad++; console.log((pass ? '  ok   ' : '  FAIL ') + what); };
  ok.done = () => { console.log(bad ? `\n${name}: ${bad} of ${n} FAILED` : `\n${name}: all ${n} passed`); process.exit(bad ? 1 : 0); };
  return ok;
}
module.exports = { openPage, checks, ROOT };
