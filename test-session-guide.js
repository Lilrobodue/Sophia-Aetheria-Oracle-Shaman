/* test-session-guide.js — the session guide (prescription-engine.js) in the Aetheria Guide's words.
 * Plain node:  node test-session-guide.js
 *
 * v98 rewrote the engine's words, not its choices. What this pins down:
 *   1. the choices are the v97 engine's, to the byte, over a grid of 77,760 inputs
 *      (every frequency, walk, step count, duration, target, flag and filter; only the words changed,
 *      and since v103 the minutes for HEAD, HEART and GUT)
 *   2. no word the Guide rules out ("We don't say a sound heals, cures…") in anything it says
 *   3. every session says it is practice, not treatment, and a crisis leads with crisis resources
 *   4. the codex's names (4920 is Expressive Truth, decision 3 A) and the tags (design, tradition)
 *   5. Sophia's tool description and prompt section say the same
 *   6. v103's session lengths are one table everywhere, a choice with no body reason, and no length is a fault
 *
 * The digest in (1) was made by running this file's grid on the v97 engine, with v103's minutes for
 * HEAD, HEART and GUT put in the interval-analysis.js beside it:
 *   node test-session-guide.js --digest path/to/v97/prescription-engine.js
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

/* ── The grid and the choices (no words) ─────────────────────────────────── */
const WORDS = new Set(['explanation', 'reason', 'label', 'warning', 'message', 'description', 'trigger', 'note',
  'alternativeReason', 'name', 'herbs_requiring_clearance', 'practiceNote', 'tag', 'crisisResources']);
function strip(v) {
  if (Array.isArray(v)) return v.map(strip);
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v).sort()) if (!WORDS.has(k)) o[k] = strip(v[k]);
    return o;
  }
  return v;
}
// Walk names are keys the app plays, not words, so they stay in.
function choices(rx) {
  const c = strip(rx);
  c.walk = Object.assign({ name: rx.walk.name }, c.walk);
  return c;
}
function grid(engine) {
  const conds = Object.keys(engine.CONDITION_MAP).map((k) => [k]).concat([[], ['unknown_thing'], ['anxiety', 'insomnia'],
    ['ptsd', 'depression', 'chronic_pain'], ['tbi', 'migraines', 'pcos'], ['autism', 'ocd']]);
  const out = [];
  for (const active of conds)
    for (const mood of ['neutral', 'agitated', 'depressed'])
      for (const energyLevel of ['depleted', 'low', 'moderate', 'good'])
        for (const availableTime of [null, 15, 30, 45, 95])
          for (const experience of ['beginner', 'intermediate'])
            for (const intention of [null, 'meditation', 'emotional_release', 'complete_healing'])
              for (const safety of [{}, { vonWillebrand: true }, { bipolarType: 1 }])
                for (const mode of ['maintenance', 'crisis'])
                  for (const athenaConnected of [false, true]) {
                    if (mode === 'crisis' && (intention || experience === 'beginner')) continue;
                    const input = { conditions: { active, primary: active[0] || null }, intention, state: { mood, energyLevel, mode },
                      constraints: { availableTime, experience, athenaConnected }, safety };
                    if (active[0] === 'anxiety' && energyLevel === 'good')
                      input.history = { effectiveFrequencies: [2178], averageCoherence: 64, totalSessions: 9, bestWalk: 'Ouroboros' };
                    out.push({ input, rx: engine.generatePrescription(JSON.parse(JSON.stringify(input))) });
                  }
  return out;
}
function digest(cases) {
  const h = crypto.createHash('sha256');
  for (const c of cases) h.update(JSON.stringify(choices(c.rx)) + '\n');
  return h.digest('hex');
}

if (process.argv[2] === '--digest') {
  const g = grid(require(path.resolve(process.argv[3])));
  console.log(g.length, digest(g));
  process.exit(0);
}

/* ── The tests ───────────────────────────────────────────────────────────── */
const E = require('./prescription-engine.js');
const IA = require('./interval-analysis.js');

let fail = 0, count = 0;
const ok = (c, m) => { count++; if (!c) { console.log('  FAIL: ' + m); fail++; } };
const section = s => console.log('--- ' + s + ' ---');

section('Self test');
const st = E.selfTest();
ok(st.failed === 0, 'selfTest: ' + st.results.filter(r => !r.pass).map(r => r.name).join('; '));

section('The choices are v97\'s');
const V97 = { cases: 77760, digest: '88db54d3b16f7682b7fc3886a63feaa11ec569d9a297742774f0e8b5f0937177' };
const g = grid(E);
ok(g.length === V97.cases, `grid has ${g.length} cases`);
ok(digest(g) === V97.digest, 'every frequency, walk, duration, target and flag is as v97 chose it');

section('The words');
let firstBad = null;
const bad = (m) => { if (!firstBad) firstBad = m; };
for (const { input, rx } of g) {
  const texts = [rx.explanation, rx.walk.reason, rx.duration.label, rx.duration.warning,
    rx.frequency.alternativeReason, ...(rx.safety || []).map(w => w.message)];
  for (const t of texts) {
    const w = E.claimWordsIn(t);
    if (w) bad(`"${w}" in ${JSON.stringify(input)}`);
    if (/undefined|\bnull\b|NaN|\[object/.test(t || '')) bad(`a broken line in ${JSON.stringify(input)}: ${t}`);
  }
  const d = rx.duration, under = d.actual != null && d.actual < d.minimum;
  if (under !== !!d.warning || (under && !rx.explanation.includes(d.warning)) || (under && rx.explanation.includes(d.label)))
    bad(`a short session that does not just say the usual range, in ${JSON.stringify(input)}`);
  if (!under && /short|little time/i.test(rx.walk.reason)) bad(`a usual length called short in ${JSON.stringify(input)}`);
  if (/at least|meets|suggested length|⚠️ (This session|The usual)/.test(`${d.warning} ${rx.explanation}`)) bad(`a length held against someone in ${JSON.stringify(input)}`);
  if (rx.crisis) {
    if (rx.explanation.indexOf(E.CRISIS_RESOURCES) !== 0) bad('a crisis that does not lead with crisis resources');
  } else if (!rx.explanation.includes(E.PRACTICE_NOTE)) bad(`no practice note in ${JSON.stringify(input)}`);
}
ok(!firstBad, firstBad || '');
ok(/988/.test(E.CRISIS_RESOURCES) && /local emergency number/.test(E.CRISIS_RESOURCES), 'crisis resources name 988 and the local emergency number');
for (const [k, rule] of Object.entries(E.ADAPTATION_RULES))
  for (const a of rule.actions) ok(!E.claimWordsIn(a.description), `adaptation ${k}.${a.action}: ${E.claimWordsIn(a.description)}`);
for (const k of Object.keys(E.CONDITION_MAP)) {
  const herb = E.getHerbalPairing(k);
  ok(!E.claimWordsIn(herb), `herbal line for ${k}: ${E.claimWordsIn(herb)}`);
  ok(!E.claimWordsIn(E.CONDITION_MAP[k].description), `description of ${k}: ${E.claimWordsIn(E.CONDITION_MAP[k].description)}`);
}
for (const [k, p] of Object.entries(IA.DURATION_PROTOCOL)) ok(!E.claimWordsIn(p.label), `interval-analysis label ${k}: ${p.label}`);
ok(Object.keys(IA.DURATION_PROTOCOL).every(k => E.DURATION_LABELS[k] === IA.DURATION_PROTOCOL[k].label),
  'interval-analysis and the engine give the same duration labels');

section('Names and tags');
const names = new Set();
for (const m of Object.values(E.CONDITION_MAP)) for (const f of [m.primary, ...m.secondary]) names.add(`${f.hz} ${f.name}`);
ok(names.has('4920 Expressive Truth') && ![...names].some(n => /Harmony/.test(n)), '4920 is Expressive Truth (codex decision 3 A)');
ok(names.has('852 Intuition') && names.has('741 Awakening') && names.has('2178 SOURCE'), '852 Intuition, 741 Awakening, 2178 SOURCE (decisions 5 B, 4 A)');
ok(Object.values(E.CONDITION_MAP).every(m => m.tag === 'design'), 'every pairing is tagged design');
ok(E.HERBAL_TAG === 'tradition', 'the herbal lines are tagged tradition');

section('Sophia\'s words for it');
const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const tool = html.slice(html.indexOf('aetheriaPrescribe: {'), html.indexOf('trackCoherence: {'));
ok(/never a treatment/.test(tool) && !/healing protocol/.test(tool), 'the tool says a session is never a treatment');
const prompt = html.slice(html.indexOf('## Sessions, Walks & Duration'), html.indexOf('## Your Approach'));
ok(prompt.length > 100, 'the prompt has its Sessions section');
// Its one sentence that names the ruled-out words, to rule them out:
const ruled = 'Don\'t say a frequency heals, cures, repairs or treats anything';
ok(prompt.includes(ruled), 'the prompt rules the words out');
ok(!E.claimWordsIn(prompt.replace(ruled, '').replace(/never as treatment/g, '')), `the Sessions section: ${E.claimWordsIn(prompt.replace(ruled, '').replace(/never as treatment/g, ''))}`);
ok(/crisis resources first/.test(prompt), 'the prompt puts crisis resources first');

section('The session lengths');
const RANGE = 'A good length for this range';
const LENGTHS = {
  HEAD: { min: 10, optimal: 15, max: 20, label: RANGE },
  HEART: { min: 15, optimal: 20, max: 30, label: RANGE },
  GUT: { min: 20, optimal: 30, max: 45, label: RANGE },
  FULL_ALIGNMENT: { min: 60, optimal: 75, max: 90, label: 'All three ranges' },
  VORTEX: { min: 40, optimal: 45, max: 50, label: 'A good length for this walk' },
  OUROBOROS: { min: 25, optimal: 30, max: 40, label: 'Closed loop, complete circuit' },
  CABI: { min: 75, optimal: 90, max: 120, label: 'Full CABI journey, 110 steps' },
};
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
ok(same(IA.DURATION_PROTOCOL, LENGTHS), 'interval-analysis has the agreed minutes and labels');
const source = f => fs.readFileSync(path.join(__dirname, f), 'utf8').replace(/\r/g, '');
const copy = source('prescription-engine.js').match(/IA\.DURATION_PROTOCOL\) \|\| (\{[\s\S]*?\n  \});/);
ok(copy && same(new Function('DURATION_LABELS', 'return ' + copy[1])(E.DURATION_LABELS), LENGTHS), 'the engine\'s own copy is the same');
ok(/design choice/.test(E.DURATION_NOTE) && /studies of meditation, slow breathing and low sound/.test(E.DURATION_NOTE) && /No study compares the three ranges/.test(E.DURATION_NOTE),
  'the note says what the lengths rest on, and what nobody has studied');
const REASONS = /\btissue|\bdense|\bdensest|monastery|\bdos(e|es|age)\b|the lower the layer|sessions run longest/i;
// withNewLengths has to know the old words, to take them out of a stored text
for (const f of ['interval-analysis.js', 'index.html']) { const said = source(f).replace(/function withNewLengths[\s\S]*?\n        }\n/, '').match(REASONS); ok(!said, `${f}: no body reason for a length (${said && said[0]})`); }
ok(!REASONS.test(g.map(c => c.rx.explanation + c.rx.duration.label).join(' ')), 'and none in any session');
for (const [k, m] of Object.entries(E.CONDITION_MAP)) ok(!/\d+\s*min|\blong(er)?\b[^.]*\bsessions?\b/i.test(m.description), `the words for ${k} leave the length to the table`);
for (const k of ['HEAD', 'HEART', 'GUT']) ok(prompt.includes(`- ${k}: ${LENGTHS[k].min}-${LENGTHS[k].max} min, usually ${LENGTHS[k].optimal}`), `the prompt has the same minutes for ${k}`);
ok(prompt.includes('Full alignment (all layers): 60-90 min') && prompt.includes('Flying Star Vortex: 45 min · Ouroboros: 30 min · CABI: 90 min'), 'and for the whole walks');
ok(/a shorter or longer session is fine/.test(prompt), 'the prompt says shorter or longer is fine');
const said = (min, walk) => { const e = IA.evaluateDuration('GUT', min, walk); return `${e.status}: ${e.label}`; };
ok(said(19.9) === 'short: Shorter than the usual range (20-45 min), which is fine', said(19.9));
ok(said(20) === 'optimal: Within the usual range (20-45 min)' && said(45) === said(20), said(20));
ok(said(45.1) === 'extended: Longer than the usual range (20-45 min), which is fine', said(45.1));
ok(said(45.1, 'Flying Star Vortex') === 'optimal: Within the usual range (40-50 min)', said(45.1, 'Flying Star Vortex'));

section('The session lengths on the page');
const page = require('./tools/test-fixtures/page.js').openPage();
const ratio = page.run('({ ...REGIME_DWELL_RATIO })');
for (const k of ['HEAD', 'HEART', 'GUT']) ok(ratio[k] === LENGTHS[k].optimal / LENGTHS.HEART.optimal, `the pacing ratio for ${k} comes from the table: ${ratio[k]}`);
ok(page.run('GATE_CFG.regimeAdaptive === false && GATE_CFG.enabled === false'), 'and that pacing stays off');
// With no walk on, the page still holds 'A' as the walk to offer.
const session = (min, walk) => {
  page.give('T', [0, 1, 2, 3].map(i => ({ t: new Date(1.7e12 + i * min * 20000).toISOString(), readingVersion: 2, pos: 14, freq: 528, regime: 'GUT', geo: 'Torus', state: 'x', keyword: 'Love', hex: 11, hexName: 'Peace',
    coherence: 20, focus: 50, meditation: 55, delta: 40, theta: 20, alpha: 22, beta: 12, gamma: 6, change: { delta: 0, theta: 1, alpha: 3, beta: 0, gamma: 0 }, pattern: 'x', resonanceScore: .1, spiral: { hcr: {}, plv: {} } })));
  const s = page.run(`solfeggioSettings.frequencyMode = '${walk ? 'loshu' : 'solfeggio'}'; solfeggioSettings.loShuWalk = '${walk || 'A'}'; aetheriaTimeline = T; computeSessionSummary(aetheriaTimeline)`);
  page.run('showSessionSummary()');
  return { line: page.run('generateSessionInsights(computeSessionSummary(aetheriaTimeline))').find(l => /^Session length/.test(l)),
    card: page.el('sessionSummaryBody').textContent.replace(/\s+/g, ' '), look: page.el('sessionSummaryBody').innerHTML.match(/<div style="[^"]*">\s*<strong>Session length/), s };
};
const short = session(12), usual = session(30), long = session(60), vortex = session(45, 'C');
const USUAL = 'The usual range is 20-45 min, around 30.';
ok(short.line === `Session length: 12 min (GUT regime). ${USUAL} A shorter session is fine too.`, short.line);
ok(usual.line === `Session length: 30 min (GUT regime). ${USUAL}`, usual.line);
ok(long.line === `Session length: 60 min (GUT regime). ${USUAL} A longer session is fine too.`, long.line);
ok(vortex.line === 'Session length: 45 min (Flying Star Vortex). The usual range is 40-50 min, around 45.', vortex.line);
ok(short.card.includes('Session length: 12 min · GUT regime, usually around 30 min Shorter than the usual range (20-45 min), which is fine'), short.card.slice(0, 300));
ok(short.look && usual.look && short.look[0] === usual.look[0] && long.look[0] === usual.look[0], 'a short, a usual and a long session look the same');
ok([short, usual, long, vortex].every(x => !REASONS.test(x.card + JSON.stringify(x.s))), 'no dose in the summary or the export');
page.run('initializeDefaultTools()');
const asked = p => page.run(`tools.aetheriaPrescribe.code(${JSON.stringify(p)}).result.duration`);
ok(same(asked({ conditions: ['chronic_pain'], availableTime: 18 }), { minutes: 18, label: 'The usual range is 20-45 min; a shorter session is fine too.' }), 'Sophia hears a short session as fine');
ok(same(asked({ conditions: ['anxiety'], availableTime: 45 }), { minutes: 45, label: LENGTHS.VORTEX.label }), 'and a usual one by its label');
ok(same(page.run('tools.trackCoherence.code({ frequencies: [174, 285, 396, 528] }).result.usualLength'), { minutes: 30, range: '20-45 min', label: RANGE }), 'a GUT track gets the GUT length');

section('A stored instruction text nobody changed gives way to the page\'s');
{
  const el = page.el('systemPrompt'), now = source('index.html').match(/<textarea id="systemPrompt"[^>]*>([\s\S]*?)<\/textarea>/)[1];
  const open = (saved) => { el.value = now; page.give('SAVED', JSON.stringify(saved)); page.run(`localStorage.setItem('sophiaUnifiedConfig', SAVED); config.systemPrompt = ''; config.promptShipped = ''; loadConfig()`); return page.run('config.systemPrompt'); };
  const print = (x) => { page.give('X', x); return page.run('textPrint(X)'); };
  ok(now.length > 5000 && open({}) === now && page.run('config.promptShipped') === print(now), 'a first visit gets the page\'s text and its fingerprint');
  ok(open({ systemPrompt: 'the text of some later version', promptShipped: print('the text of some later version') }) === now, 'a shipped text that was never changed is replaced');
  ok(open({ systemPrompt: 'the text of some later version, and mine', promptShipped: print('the text of some later version') }) === 'the text of some later version, and mine', 'a text the person changed stays');
  ok(page.run('SHIPPED_PROMPTS.length') === 7 && !page.run('SHIPPED_PROMPTS').includes(print(now)), 'the seven texts from before v103 are known by fingerprint');
  open({});
}

section('The session lengths in a stored instruction text');
const whole = source('index.html').match(/<textarea id="systemPrompt"[^>]*>([\s\S]*?)<\/textarea>/)[1];
const block = whole.match(/SESSION LENGTHS[\s\S]*?Give no other reason for a length\.\n/)[0];
const WALKS = '- Full alignment (all layers): 60-90 min\n- Flying Star Vortex: 45 min · Ouroboros: 30 min · CABI: 90 min\n';
const OLD = {
  v102: 'SESSION LENGTHS (a design choice: the lower the layer, the longer the session):\n- HEAD: 15-20 min\n- HEART: 25-30 min\n- GUT: 40-45 min\n' + WALKS,
  v97: 'DURATION PROTOCOL (denser tissue needs longer exposure):\n- HEAD (neural, fastest response): 15-20 min\n- HEART (emotional/organ tissue): 25-30 min\n- GUT (physical body, densest tissue): 40-45 min\n' + WALKS,
};
// What a visitor who already has this text stored gets on opening the page: in the box, and in what is sent
const opened = stored => {
  const p = require('./tools/test-fixtures/page.js').openPage();
  p.el('systemPrompt').value = whole;
  if (stored != null) p.run(`localStorage.setItem('sophiaUnifiedConfig', ${JSON.stringify(JSON.stringify({ systemPrompt: stored }))})`);
  p.run('loadConfig()');
  const sent = p.run(`buildMessages('hi')[0].content`), box = p.el('systemPrompt').value;
  return sent.startsWith(box) ? box : 'the box and what is sent differ';
};
ok(opened(null) === whole && opened(whole) === whole, 'a first visit and a text from today are the page\'s own');
for (const [v, old] of Object.entries(OLD)) {
  const was = whole.replace(block, () => old);
  ok(was !== whole && opened(was) === whole, `a text stored by ${v} gets today's lengths`);
  const mine = was.replace(/^- GUT.*$/m, '- GUT: 60 min, I like it long').replace('You are Sophia', 'You are Sophia, my friend') + '\nCall me Ada.';
  const now = opened(mine);
  ok(now === whole.replace(/^- GUT: .*$/m, '- GUT: 60 min, I like it long').replace('You are Sophia', 'You are Sophia, my friend') + '\nCall me Ada.', `${v}: what the person wrote stays`);
}
ok(opened('Be brief.') === 'Be brief.', 'a text of their own, with no lengths, is left alone');
const chosen = whole.replace(/^- GUT: .*$/m, '- GUT: 40-45 min');
ok(opened(chosen) === chosen, 'and so are old minutes someone puts back themselves');

console.log('');
console.log(fail ? `${fail} of ${count} FAILED` : `ALL ${count} SESSION GUIDE TESTS PASSED`);
process.exit(fail ? 1 : 0);
