/* ============================================================================
 * sophia-feel.js — the learned half of Sophia's sense (see sophia-sense.js)
 * Load after sophia-sense.js and before the main inline script.
 *
 * The rules in sophia-sense.js know when somebody asks in so many words. This part
 * hears the rest: what a moment wants when nobody says it. It is a small table of
 * weights over pieces of words, learned from made-up example messages (none of them
 * from real people), and it runs in under a millisecond, on the device, offline.
 * The table is made by a training script; do not edit it by hand.
 * ========================================================================= */
(function (global) {
'use strict';
const S = global.SophiaSense || (typeof require === 'function' ? require('./sophia-sense.js') : null);
const MOVES = ['run', 'act', 'offer', 'listen', 'talk'], TOOLS = S.tools;
/* Small families of words, so that a word seen once still counts with its kin. */
const KIN = {
  loss: /\b(died|dies|dying|passed away|passed|funeral|grave|ashes|widow\w*|grie[fv]\w*|mourn\w*|miscarr\w*|stillborn|buried|bury|lost (?:my|our|him|her|them)|put (?:him|her|the \w+) (?:down|to sleep)|since (?:he|she) (?:died|went)|hospice|coffin|cremat\w*|wake)\b/,
  ill: /\b(cancer|tumou?r|chemo\w*|biopsy|diagnos\w*|hospital|a ?& ?e|icu|ward|stroke|heart attack|dementia|alzheimer\w*|surgery|operation|scan|lump|relapse\w*|overdose\w*|ambulance|palliative|terminal)\b/,
  hurt: /\b(crying|cried|cry|sobbing|tears|heartbroken|broken|shaking|numb|ashamed|shame|humiliat\w*|guilt\w*|hate myself|worthless|useless|failure|failing|ruined|betrayed|cheated|cheating|dumped|hit me|screamed|yelled|shouted|screaming|slammed|hurts?|hurting|scared|terrified|frightened|panic\w*|can't breathe|can't cope|can't do this|can't take|falling apart|breaking down|alone|lonely|empty|nobody|no one)\b/,
  spent: /\b(exhausted|shattered|drained|burn(?:t|ed) out|knackered|worn out|running on empty|no energy|wrecked|can't sleep|haven't slept|not slept|sleepless|so tired|dead on my feet|wiped)\b/,
  fight: /\b(argument|argued|fight|fought|row|blew up|lost my temper|stormed|kicked (?:me|him|her) out|walked out|divorce\w*|fired|sacked|laid off|redundan\w*|evict\w*)\b/,
  choice: /\b(should i|should we|whether|or not|torn|decide|deciding|decision|choose|choosing|choice|options?|either|crossroads|fork in|on the fence|two minds|go for it|take the|accept|stay or|leave or|keep or|sell or|offer on|offered me|can't make up my mind|make up my mind|weighing|dilemma|which way|back and forth|flip a coin)\b/,
  ahead: /\b(wonder(?:ing)?|what's coming|what is coming|what's next|next year|this year|new year|next chapter|new chapter|future|ahead|going to happen|will (?:it|he|she|they|we|i)|what (?:lies|awaits)|in store|months? from now|by (?:spring|summer|autumn|fall|winter)|tomorrow|next week|tonight)\b/,
  sign: /\b(sign|signs|omen|omens|keep seeing|keeps? (?:turning|showing|popping|coming) up|keep (?:getting|pulling|drawing|finding|dreaming)|third time|3rd time|third one|again and again|everywhere i|coincidence|universe|synchronicit\w*|feather|robin|raven|crow|owl|magpie\w*|black cat|moth|butterfly|hawk|heron|fox|11:11|111|222|333|444|555|dream(?:t|ed|s|ing)?|nightmare|stopped at|fell off the)\b/,
  rite: /\b(candle\w*|incense|altar|full moon|new moon|solstice|equinox|moon|ritual|tea(?:pot)?|kettle|quiet house|by the fire|blanket|rain|storm|midnight|birthday|anniversary|sunday|first day|last day|new home|new house|begin\w*|fresh start|starting)\b/,
  play: /\b(bored|boring|surprise me|for fun|a laugh|something fun|entertain me|play a game|why not|show me something|impress me|magic|mood for|feeling (?:curious|playful|silly|lucky)|nothing to do|killing time|slow day|curious|amuse|dare|let's see|what(?:'s| is) (?:your|the) trick|weird mood|spin)\b/,
  no: /\b(don't (?:want|need|do|draw|pull|cast|play|give|tell|read)|no (?:cards?|readings?|runes?|tarot|tones?|advice|casting|tricks|magic|thanks|thank you)|not (?:in the mood|a reading|cards|now|tonight|today)|just (?:listen|talk|need to|want to talk|want to tell|needed|venting|vent)|only (?:want|need) to (?:talk|tell)|without (?:the |any )?(?:cards|tools)|not asking|rather not|leave the)\b/,
  thank: /\b(thanks?|thank you|cheers|ta|bless you|appreciate|goodnight|good night|night night|bye|goodbye|see you|take care|talk (?:later|soon)|good morning|hello|hi|hey)\b/,
  glad: /\b(got the job|passed (?:my|the|his|her)|good news|great news|engaged|pregnant|baby(?:'s)? (?:here|born|arrived)|won|winning|promotion|so happy|over the moon|proud|finally|all clear|clean bill|celebrat\w*|graduat\w*|best day|made my day|lovely)\b/,
  know: /\b(what does|what do|what's the|what is the|what are|who (?:invented|made|wrote|was)|where (?:does|do|did)|how (?:does|do|did|old|come)|why (?:is|are|do|does)|difference|meaning|means|mean|history|explain|is it true|do you believe|believe in|accurate|real|science|scientific|proof|origin\w*|traditional\w*|supposed to|how many (?:cards|runes|hexagrams|lines)|allowed|okay to|ok to|bad luck)\b/,
  past: /\b(last (?:week|month|year|night|time|summer|winter)|yesterday|years ago|months ago|back in|once|used to|when i was|as a kid|as a child|the other day|(?:she|he|they|a woman|a man|a lady|my \w+) (?:read|drew|pulled|cast|threw|told|did|laid))\b/,
  tarot: /\b(tarot|cards?|deck|arcana|spread|celtic cross|cups|wands|swords|pentacles)\b/, rune: /\b(runes?|futhark|fehu|uruz|thurisaz|ansuz|raidho|kenaz|gebo|wunjo|hagalaz|nauthiz|isa|jera|eihwaz|perthro|algiz|sowilo|tiwaz|berkana|ehwaz|mannaz|laguz|ingwaz|dagaz|othala|stones?|norse|viking\w*|odin)\b/,
  ching: /\b(i[ -]?ching|hexagrams?|book of changes|yarrow|coins?|oracle|changing lines?|moving lines?)\b/, geo: /\b(geoman\w*|sand|earth|soil|dots|dirt|land|plot|field|garden|dig\w*|plant\w*|lost|find my|missing|where (?:is|did))\b/,
  hour: /\b(timing|right (?:time|moment|hour|day)|good (?:time|day|moment)|best (?:time|day|moment|hour)|auspicious|lucky (?:day|hour|time)|when (?:to|should)|this hour|strateg\w*|negotiat\w*|sign the|contract|launch|interview|meeting|court|set off|travel\w*|depart\w*|qi ?men|direction)\b/,
  cube: /\b(cube|27|twenty ?seven|walk|maze|labyrinth|wander\w*|journey|cells?|path)\b/, book: /\b(books?|notes?|journals?|diary|diaries|pages?|passage|paragraph|uploaded|files?|library|letters?|poems?|manuscript|read)\b/,
  stars: /\b(born|birth ?(?:day|date|chart|time)?|chart|natal|rising|ascendant|moon sign|sun sign|star ?signs?|zodiac|horoscope|retrograde|saturn|mercury|venus|mars|jupiter|pluto|aries|taurus|gemini|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces|planets?|transits?|astrolog\w*|saturn return)\b/,
  wave: /\b(bio ?rh?yth?ms?|cycles?|off days?|up and down|ups and downs|low days?|high days?|peak days?|energy (?:levels?|today|lately)|all over the place|sluggish|clumsy|one of those days)\b/,
  tone: /\b(hz|hertz|tones?|frequenc\w*|sounds?|solfeggio|hum\w*|drone|binaural|sound bath|singing bowls?|noise|music|listen\w*|play(?:ing)?|hear|chimes?)\b/, sess: /\b(session|practice|routine|prescri\w*|programme|program|minutes?|unwind|relax\w*|wind down|sleep|drift off|ground\w*|settle|calm|breath\w*|meditat\w*|switch off|stress\w*|tense|anxi\w*|nerves|nervous|headaches?|migraines?)\b/,
  head: /\b(headband|muse|eeg|brain ?waves?|brain|alpha|theta|beta|gamma|delta|focus\w*|zone|readings?|signal|sensors?|band)\b/, peak: /\b(peaks?|track|mix|master\w*|chord|harmon\w*|interval|tuned|tuning|in tune|ratio|spectrum|fundamental|overtones?|notes?|song)\b/,
  web: /\b(online|internet|google\w*|search\w*|web|news|look(?:ed)? (?:it|this|that|up)|look up|latest|article|stud(?:y|ies)|research|paper|source|link|website|forecast|weather|price|opening hours|current)\b/,
  math: /\b(plus|minus|times|divided|percent|per cent|%|average|total|sum|add up|altogether|split|each|per|cost\w*|bill|budget|how much|how many|figures?|numbers?|median|lowest|highest|calculate|work out|rent|salary|deposit|mortgage|tax|tip)\b/,
  text: /\b(words?|characters?|letters?|sentences?|count|too long|length|essay|caption|speech|eulogy|vows|draft|paragraphs?|readable|wrote|writing|written)\b/, file: /\b(wav|mp3|recording|recorded|audio|voice ?memo|sound ?file|clip|m4a|ogg)\b/, pic: /\b(photo|picture|image|pic|jpe?g|png|screenshot|resolution|pixels?|scan)\b/,
  want: /\b(can you|could you|would you|will you|please|i want|i need|i'd like|i'd love|give me|show me|tell me|do me|help me|let's|let me|for me|shall we|how about|ready for|time for|go on|hit me|try)\b/,
  money: /\b(money|debt|loan|invest\w*|stocks?|shares|savings|pay|paid|afford|bills?)\b/, heart: /\b(love|boyfriend|girlfriend|husband|wife|partner|ex|dating|date|crush|marry|married|wedding|texted|text him|text her|miss him|miss her|relationship|feelings for)\b/,
  work: /\b(job|work|boss|career|office|shift|colleagues?|client|business|shop|company|quit|resign\w*|apply|promotion)\b/, kin: /\b(mum|mom|dad|mother|father|son|daughter|kids?|children|sister|brother|nan|gran\w*|grandad|aunt|uncle|family|baby)\b/,
};
const KINS = Object.keys(KIN);
const lastOf = (b, role) => { for (let i = (b || []).length - 1; i >= 0; i--) if (b[i].role === role) return String(b[i].content || ''); return ''; };
const words = t => t.match(/[\w']+/g) || [];
/* The pieces a message is heard by: [name, weight]. Training and the page use this same function. */
function pieces(text, ctx) {
  const before = (ctx && ctx.before) || [], t = S.hear(text), out = new Map(), put = (k, v) => { if (!out.has(k)) out.set(k, v === undefined ? 1 : v); };
  const w = words(t);
  for (const x of w) put('w ' + x);
  for (let i = 0; i + 1 < w.length; i++) put('w ' + w[i] + ' ' + w[i + 1]);
  for (const x of w) { const p = ' ' + x + ' '; for (let n = 3; n <= 5; n++) for (let i = 0; i + n <= p.length; i++) put('c' + p.slice(i, i + n)); }
  if (w.length) put('s ' + w.slice(0, 1).join(' ')); if (w.length > 1) put('s ' + w.slice(0, 2).join(' '));
  const la = S.hear(lastOf(before, 'assistant')), lu = S.hear(lastOf(before, 'user'));
  for (const x of words(la)) put('p ' + x); for (const x of words(lu)) put('u ' + x);
  const on = KINS.filter(k => KIN[k].test(t)); for (const k of on) put('k ' + k);
  for (let i = 0; i < on.length; i++) for (let j = i + 1; j < on.length; j++) put('k ' + on[i] + '+' + on[j]);
  for (const k of KINS) { if (KIN[k].test(la)) put('kp ' + k); if (KIN[k].test(lu)) put('ku ' + k); }
  const r = S.asked(text, { before }), o = S.offered(before), tp = S.topic(before), q = /\?/.test(text);
  if (r) { put('f rule'); put('f rule ' + r.tool); if (r.yes) put('f yes'); } if (o) { put('f offered'); put('f offered ' + o.tool); } if (tp) put('f topic ' + tp);
  if (before.length) put('f after'); if (ctx && ctx.headband) { put('f band'); for (const k of on) put('f band+' + k); }
  if (q) { put('f ?'); for (const k of on) put('k ?' + k); } else put('f .');
  if (/\?\s*$/.test(text)) put('f ?end'); if (/\d/.test(t)) put('f digit'); if (/!/.test(text)) put('f !'); if (/\.\.\.|\u2026/.test(text)) put('f ...');
  put('f len' + Math.min(7, Math.floor(Math.log2(w.length + 1)))); if (!w.length) put('f silent');
  return out;
}
/* ---------------------------------------------------------------- the table */
let table = null;
function read(buffer) {
  const n = new DataView(buffer).getUint32(0, true), bytes = new Uint8Array(buffer), dec = new TextDecoder(), head = JSON.parse(dec.decode(bytes.subarray(4, 4 + n)));
  let at = 4 + n; const names = dec.decode(bytes.subarray(at, at + head.names)).split('\n'); at += head.names;
  if (names.length !== head.pieces || head.tools.join() !== TOOLS.join() || head.moves.join() !== MOVES.join()) throw new Error('not this version');
  const rare = bytes.subarray(at, at + head.pieces); at += head.pieces; const w = new Int8Array(buffer.slice(at)), lines = head.scale.length;
  if (w.length !== head.pieces * lines) throw new Error('cut short');
  table = { head, at: new Map(names.map((k, i) => [k, i])), rare, w, lines };
  return true;
}
const groupOf = k => k.startsWith('kp ') ? 'kp' : k.startsWith('ku ') ? 'ku' : k[0];
/* chances(pieces) -> how likely each move and each tool is, from 0 to 1 */
function chances(list) {
  const { head, at, rare, w, lines } = table, by = {}, z = head.bias.slice(), N = head.pieces;
  for (const k of list) { const i = at.get(k); if (i !== undefined) (by[groupOf(k)] = by[groupOf(k)] || []).push(i); }
  for (const g of Object.keys(by)) {
    let n = 1; if (g !== 'f') { n = 0; for (const i of by[g]) n += (rare[i] * head.idf) ** 2; n = Math.sqrt(n) || 1; }
    for (const i of by[g]) { const x = rare[i] * head.idf * (head.group[g] || 1) / n; for (let l = 0; l < lines; l++) z[l] += x * w[l * N + i] * head.scale[l]; }
  }
  const p = z.map(v => 1 / (1 + Math.exp(-v)));
  return { raw: z, move: Object.fromEntries(MOVES.map((m, i) => [m, p[i]])), tool: TOOLS.map((t, i) => [t, p[MOVES.length + i]]).sort((a, b) => b[1] - a[1]) };
}
/* How sure she has to be. Chosen on voices the table had not seen, where doing
 * something while a person needs to be heard counts heaviest of all mistakes. */
const SURE = {run: 0.6, maybe: 0.55, act: 0.3, off: 0.15, lis: 0.2, no: 0.3, q: 1.6, oq: 3, tp: 0.3, tp2: 0.3, veto: 0.4, veto2: -0.1, sad: 0.1};
const SAD = ['loss', 'ill', 'hurt', 'spent', 'fight'];
/* A sound or a search goes ahead only when their own words speak of one. */
const SAYS = { solfeggioGenerator: /\b(hz|hertz|tones?|frequenc\w*|sounds?|play|music|solfeggio|hum|drone|noise|bowls?|hear|listen|\d{3,4})\b/, solfeggioRecommender: /\b(hz|tones?|frequenc\w*|sounds?|play|music|hear|listen|noise)\b/, web_search: /\b(online|internet|web|google\w*|search\w*|look(?:ed|ing)? (?:\w+ )?(?:up|for)|find|check|news|latest|sources?|links?|articles?|stud(?:y|ies)|research|site|website|current|today'?s?|now|tonight|20\d\d)\b/ };
function decide(c, rule, sad, c0, said) {
  const k = c0 || SURE, { run, act, offer, talk } = c.move, [t, tp] = c.tool[0], listen = c.move.listen + k.sad * Math.min(2, sad);
  const near = c.tool.slice(0, 3).filter(x => x[1] > 0.12).map(x => x[0]), out = (move, tools) => ({ move, tools: tools || [], from: rule ? 'rules' : 'learned' });
  const quiet = Math.max(listen, talk), still = () => out(listen > talk ? 'listen' : 'talk');
  if (rule) {
    if (run < k.veto && quiet > 0.6) return still();
    if (listen > run + k.veto2) return out('listen');
    return out('run', [rule.tool]);
  }
  if (run >= k.run && run > quiet && tp >= k.tp) return out(S.NEVER_UNASKED.includes(t) ? 'offer' : 'run', near.length ? near : [t]);
  if (listen >= k.lis && listen >= Math.max(run, act, offer)) return out('listen');
  if (run >= k.maybe && run >= Math.max(act, offer) && run > quiet * k.q) return out('offer', [t]);
  if (act >= k.act && act > quiet * k.q && act >= offer && listen < k.no && tp >= k.tp2) return out(S.NEVER_UNASKED.includes(t) ? 'offer' : 'act', near.length ? near : [t]);
  if (act + offer > quiet * k.oq && Math.max(act, offer) >= k.off && listen < k.no) return out('offer', near.length ? near : [t]);
  return still();
}
/* SophiaFeel(text, ctx, rule) -> { move, tools, from }, or null until the table is here. */
function feel(text, ctx, rule) {
  if (!table) return null;
  const list = [...pieces(text, ctx || {}).keys()];
  return decide(chances(list), rule, SAD.filter(k => list.includes('k ' + k)).length, undefined, S.hear(text));
}
Object.assign(feel, { pieces, read, chances, decide, ready: () => !!table, SURE, SAD });
global.SophiaFeel = feel;
if (typeof module !== 'undefined' && module.exports) module.exports = feel;
else if (typeof fetch === 'function') {
  /* After the page is up: it is not needed for the first hello. Without it the rules still work. */
  const src = (document.currentScript && document.currentScript.src) || './sophia-feel.js', v = (/\?.*$/.exec(src) || [''])[0];
  const get = () => fetch(new URL('sophia-feel.bin' + v, new URL(src, location.href)).href).then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error('HTTP ' + r.status))).then(read).catch(e => console.warn('[sense] the learned part is not here, the rules go on alone:', e.message));
  if (document.readyState === 'complete') get(); else window.addEventListener('load', get, { once: true });
}
})(typeof window !== 'undefined' ? window : globalThis);
