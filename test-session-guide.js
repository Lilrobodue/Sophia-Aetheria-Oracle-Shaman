/* test-session-guide.js — the session guide (prescription-engine.js) in the Aetheria Guide's words.
 * Plain node:  node test-session-guide.js
 *
 * v98 rewrote the engine's words, not its choices. What this pins down:
 *   1. the choices are the v97 engine's, to the byte, over a grid of 77,760 inputs
 *      (every frequency, walk, step count, duration, target, flag and filter; only the words changed)
 *   2. no word the Guide rules out ("We don't say a sound heals, cures, repairs DNA…") in anything it says
 *   3. every session says it is practice, not treatment, and a crisis leads with crisis resources
 *   4. the codex's names (4920 is Expressive Truth, decision 3 A) and the tags (design, tradition)
 *   5. Sophia's tool description and prompt section say the same
 *
 * The digest in (1) was made by running this file's grid on the v97 engine:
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
const V97 = { cases: 77760, digest: 'c73b6e0bdedc2ac027379223c4e1b36695f77151382aee9a38f1e1501b7fcd96' };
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
ok(Object.values(E.DURATION_LABELS).every(l => IA.DURATION_PROTOCOL && Object.values(IA.DURATION_PROTOCOL).some(p => p.label === l)),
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

console.log('');
console.log(fail ? `${fail} of ${count} FAILED` : `ALL ${count} SESSION GUIDE TESTS PASSED`);
process.exit(fail ? 1 : 0);
