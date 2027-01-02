/* ============================================================================
 * sophia-ear.js — what is being wished for, in everyday words
 * Load after sophia-feel.js and before the main inline script.
 *
 * sophia-sense.js knows the plain ways of asking, sophia-feel.js the mood of a moment.
 * This part hears which thing is wanted when it is said roundabout ("the bill is 84 and
 * there are three of us"), and it hears when a sentence of her own promises what an app
 * cannot do ("I'll ring them in the morning"). Two small tables of weights over pieces of
 * words, learned from some ten thousand made-up lines, none of them from real people.
 * They run on the device, offline, in about a millisecond. Made by a training script:
 * do not edit sophia-ear.bin by hand.
 * ========================================================================= */
(function (global) {
'use strict';
const S = global.SophiaSense || (typeof require === 'function' ? require('./sophia-sense.js') : null);
const F = global.SophiaFeel || (typeof require === 'function' ? require('./sophia-feel.js') : null);
const WISHES = ['sum', 'days', 'moon', 'cards', 'runes', 'coins', 'about', 'tone', 'session', 'stop', 'hands', 'other', 'sign', 'calm', 'talk'];
/* Small families again, for the things these wishes turn on. */
const MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
const KIND = {
  coinage: /[$£€¥]|\b(?:dollars?|pounds?|quid|euros?|bucks|cents?|pence|grand|rupees?|pesos?)\b/, percent: /%|\bper ?cent\b|\bpercent\w*|\b(?:half|third|quarter|double|twice|triple)\b/,
  unit: /\b(?:miles?|kms?|kilomet\w+|met(?:er|re)s?|feet|foot|inch(?:es)?|cm|yards?|kgs?|kilos?|grams?|lbs?|ounces?|oz|stone|lit(?:er|re)s?|ml|gallons?|pints?|cups?|tbsps?|tsps?|tablespoons?|teaspoons?|mph|kph|celsius|fahrenheit|centigrade|degrees?|acres?|hectares?|sq(?:uare)?|calories|watts?)\b/,
  share: /\b(?:each|split|share|between us|per (?:person|head|week|month|day|hour|night)|apiece|a (?:week|month|day|night|head|go)|altogether|in total|all in|left over|change from|come(?:s)? to|owe|worth)\b/,
  month: new RegExp(`\\b${MONTH}\\b`), weekday: /\b(?:mon|tues|wednes|thurs|fri|satur|sun)days?\b/, feast: /\b(?:christmas|xmas|easter|halloween|new year'?s?|valentine'?s?|thanksgiving|mother'?s day|father'?s day|boxing day|good friday|st patrick'?s?|bonfire night|labor day|memorial day|birthday|anniversary)\b/,
  span: /\b(?:days?|weeks?|fortnights?|months?|years?|sleeps|weekends?)\b/, until: /\b(?:until|till|til|'til|away|since|ago|from (?:now|today|tomorrow)|left|to go|between|how (?:long|old|many)|what (?:day|date)|falls? on|counting|countdown)\b/, year: /\b(?:19|20)\d\d\b/, clock: /\b\d{1,2}(?::\d\d)? ?(?:am|pm|o'clock)\b|\b\d{1,2}:\d\d\b/,
  moon: /\b(?:moon|lunar|eclipse|waxing|waning|gibbous|crescent)\b/, errand: /\b(?:ring|call|phone|text|email|e-mail|message|send|post|book|order|buy|pay|cancel|remind\w*|reminder|alarm|timer|wake me|schedule|diary|calendar|appointment|add .{0,20} list|save|print|upload|open the|turn (?:on|off)|switch (?:on|off)|lights?|heating|check on|keep an eye|let me know when|tell (?:him|her|them|my)|pop round|fetch|pick up|drop off)\b/,
  quiet: /\b(?:stop|enough|off|quiet|silence|shush|hush|mute|pause|turn (?:it|that|this) (?:off|down)|kill it|no more|cut)\b/, hear: /\b(?:play|put .{0,20} on|sound|noise|hum|tone|hz|music|something (?:soft|low|gentle|calm\w*)|background|listen|drone|hear)\b/,
  deck: /\b(?:cards?|deck|tarot|pull|draw|drew|flip|turn over|shuffle|spread)\b/, stones: /\b(?:runes?|stones?|cast|rune)\b/, coin: /\b(?:coins?|i[ -]?ching|hexagrams?|oracle|lines?|yarrow|toss|throw)\b/, mean: /\b(?:mean(?:s|ing)?|stand for|symboli\w+|signif\w+|which (?:one|card|rune)|what(?:'s| is) (?:the|that)|who(?:'s| is))\b/,
  me: /\b(?:for me|can you|could you|would you|will you|please|do you mind|any chance|i (?:want|need|fancy)|i'd (?:like|love)|let's|give me|show me|help me)\b/, was: /\b(?:was|were|had|did|got|went|said|told|used to|yesterday|last (?:night|week|year|month))\b/, others: /\b(?:he|she|they|my (?:mum|mom|dad|sister|brother|nan|friend|mate|boss|son|daughter|wife|husband)) \w+/,
};
const KINDS = Object.keys(KIND), plain = t => String(t || '').toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"'), words = t => t.match(/[\w']+/g) || [];
/* The pieces a wish is heard by: those of sophia-feel.js, and the last sentence once more, which is where the wish mostly is. */
function pieces(text, ctx) {
  const out = new Set(F.pieces(text, ctx || {}).keys()), t = plain(text).trim(), put = k => out.add(k);
  const on = KINDS.filter(k => KIND[k].test(t)), n = (t.match(/\d[\d,.]*/g) || []).length, q = /\?/.test(t);
  for (const k of on) put('n ' + k); for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) put('n ' + on[i] + '+' + on[j]);
  put('n count' + Math.min(3, n)); if (q) for (const k of on) put('n ?' + k); if (n) for (const k of on) put('n #' + k);
  const parts = t.split(/(?<=[.!?\u2026])\s+|\n+|,\s+(?=(?:so|can|could|what|how|any|will|would|do|is)\b)/).filter(x => /\w/.test(x)), last = parts[parts.length - 1] || '', w = words(last);
  for (const x of w) put('l ' + x); for (let i = 0; i + 1 < w.length; i++) put('l ' + w[i] + ' ' + w[i + 1]); if (w.length) put('l ^' + w.slice(0, 1)); if (w.length > 1) put('l ^' + w.slice(0, 2).join(' ')); if (w.length > 2) put('l ^' + w.slice(0, 3).join(' '));
  for (const k of KINDS) if (KIND[k].test(last)) put('n l' + k); put('n parts' + Math.min(4, parts.length)); if (/\?\s*$/.test(last)) put('n l?');
  const la = plain([...((ctx && ctx.before) || [])].reverse().find(m => m.role === 'assistant')?.content); if (la) for (const k of KINDS) if (KIND[k].test(la)) put('n b' + k);
  return [...out];
}
/* The pieces a sentence of hers is heard by, with what she had been asked. */
function said(sentence, ask) {
  const t = plain(sentence).trim(), a = plain(ask), out = new Set(), w = t.match(/[\w']+|[?!]/g) || [], v = words(a), put = k => out.add(k);
  for (let n = 1; n <= 3; n++) for (let i = 0; i + n <= w.length; i++) put('w ' + w.slice(i, i + n).join(' '));
  for (const x of words(t)) { const p = ' ' + x + ' '; for (let n = 3; n <= 5; n++) for (let i = 0; i + n <= p.length; i++) put('c' + p.slice(i, i + n)); }
  for (let n = 1; n <= 2; n++) for (let i = 0; i + n <= v.length; i++) put('u ' + v.slice(i, i + n).join(' '));
  if (w.length) put('s ' + w.slice(0, 2).join(' ')); if (w.length > 2) put('s ' + w.slice(0, 3).join(' '));
  for (const k of KINDS) { if (KIND[k].test(t)) put('n ' + k); if (KIND[k].test(a)) put('ku ' + k); }
  put('f len' + Math.min(6, Math.floor(Math.log2(w.length + 1)))); if (/\?\s*$/.test(t)) put('f ?end'); if (/\bi(?:'ll| will| can|'ve| have|'m| am)\b/.test(t)) put('f i'); if (/\byou(?:'ll| will| can|'d| could)?\b/.test(t)) put('f you'); if (/\bnot\b|n't\b|\bno\b|\bnever\b/.test(t)) put('f not');
  return [...out];
}
/* ---------------------------------------------------------------- the two tables */
let wishes = null, promises = null;
const groupOf = k => k.startsWith('kp ') ? 'kp' : k.startsWith('ku ') ? 'ku' : k[0];
/* file: 4-byte head length, head JSON { tables: [...] }, then for each table its piece names, one byte of rarity each, and one signed byte per piece and line */
function read(buffer) {
  const n = new DataView(buffer).getUint32(0, true), bytes = new Uint8Array(buffer), dec = new TextDecoder(), head = JSON.parse(dec.decode(bytes.subarray(4, 4 + n))); let at = 4 + n; const got = {};
  for (const h of head.tables) {
    const names = dec.decode(bytes.subarray(at, at + h.names)).split('\n'); at += h.names; const rare = bytes.subarray(at, at + h.pieces); at += h.pieces;
    const w = new Int8Array(buffer.slice(at, at + h.pieces * h.lines.length)); at += h.pieces * h.lines.length;
    if (names.length !== h.pieces || w.length !== h.pieces * h.lines.length) throw new Error('cut short');
    got[h.name] = { h, at: new Map(names.map((k, i) => [k, i])), rare, w };
  }
  if (!got.wishes || got.wishes.h.lines.join() !== WISHES.join() || !got.promises) throw new Error('not this version');
  wishes = got.wishes; promises = got.promises; return true;
}
function lines(table, list) {
  const { h, at, rare, w } = table, by = {}, z = h.bias.slice(), N = h.pieces;
  for (const k of list) { const i = at.get(k); if (i !== undefined) (by[groupOf(k)] = by[groupOf(k)] || []).push(i); }
  for (const g of Object.keys(by)) {
    let n = 1; if (g !== 'f') { n = 0; for (const i of by[g]) n += (rare[i] * h.idf) ** 2; n = Math.sqrt(n) || 1; }
    for (const i of by[g]) { const x = rare[i] * h.idf * (h.group[g] || 1) / n; for (let l = 0; l < z.length; l++) z[l] += x * w[l * N + i] * h.scale[l]; }
  }
  return z;
}
/* ear(text, { before }) -> [[wish, how likely], ...], the likeliest first; null until the table is here */
function ear(text, ctx) {
  if (!wishes) return null;
  const z = lines(wishes, pieces(text, ctx)), top = Math.max(...z), e = z.map(v => Math.exp(v - top)), sum = e.reduce((a, b) => a + b, 0);
  return WISHES.map((k, i) => [k, e[i] / sum]).sort((a, b) => b[1] - a[1]);
}
/* ear.promise(sentence, ask) -> how likely the sentence promises something an app cannot do */
function promise(sentence, ask) { return promises ? 1 / (1 + Math.exp(-lines(promises, said(sentence, ask))[0])) : 0; }
Object.assign(ear, { pieces, said, read, promise, WISHES, ready: () => !!wishes });
global.SophiaEar = ear;
if (typeof module !== 'undefined' && module.exports) module.exports = ear;
else if (typeof fetch === 'function') {
  /* After the page is up. Without it she still hears the plain ways of asking. */
  const src = (document.currentScript && document.currentScript.src) || './sophia-ear.js', v = (/\?.*$/.exec(src) || [''])[0];
  const get = () => fetch(new URL('sophia-ear.bin' + v, new URL(src, location.href)).href).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))).then(read).catch(e => console.warn('[ear] the learned part is not here, the rules go on alone:', e.message));
  if (document.readyState === 'complete') get(); else window.addEventListener('load', get, { once: true });
}
})(typeof window !== 'undefined' ? window : globalThis);
