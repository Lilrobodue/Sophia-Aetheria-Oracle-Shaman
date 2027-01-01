/* test-summary-export.js — builds one Session Summary and one JSON export.   Run:  node test-summary-export.js
 *
 * What it pins. One wrong name ('hcr' for 'hcrSrc') broke both buttons: "hcr is not defined", no summary, no file.
 */
const { openPage, checks } = require('./tools/test-fixtures/page.js');
const ok = checks('summary and export'), page = openPage();
const entry = (i, more) => ({ t: new Date(1.7e12 + i * 30000).toISOString(), readingVersion: 2, pos: 14 + i, freq: 2178, regime: 'HEART', geo: 'Torus', state: 'DEEP MEDITATION', keyword: 'Source', hex: 11, hexName: 'Peace',
  coherence: 20 + i, focus: 50, meditation: 55, delta: 40, theta: 20, alpha: 22, beta: 12, gamma: 6, change: { delta: 0, theta: 1, alpha: 3 + i, beta: 0, gamma: 0 }, pattern: 'x', resonanceScore: .1,
  spiral: { hcr: { alpha: { hcr: .9 }, gamma: { hcr: .8 } }, plv: {} }, ...more });
page.give('T1', [entry(0), entry(1), entry(2), entry(3)]);
const tryIt = (code) => { try { return page.run(code); } catch (e) { return e; } };

const s = tryIt('aetheriaTimeline = T1; computeSessionSummary(aetheriaTimeline)');
ok(!(s instanceof Error) && s.dataPoints !== 0, 'the summary is worked out' + (s instanceof Error || s instanceof Object && s.message ? ': ' + s.message : ''));
tryIt('showSessionSummary()');
ok(page.el('sessionSummaryModal').classList.contains('active') && page.el('sessionSummaryBody').innerHTML.length > 400, 'and it opens with words in it');
ok(!/NaN|undefined|null/.test(page.el('sessionSummaryBody').textContent), 'no NaN, no undefined');

const e = tryIt('exportEEGData()'), file = page.files[0];
ok(file && /^sophia-aetheria-session-.*\.json$/.test(file.name), 'the export makes a file' + (e && e.message ? ': ' + e.message : ''));
const j = file ? JSON.parse(file.text) : {};
ok(j.timeline && j.timeline.length === 4 && j.sessionSummary && j.sessionSummary.msv, 'with the session and its summary inside');
ok(j.readingVersion === 2, 'and it says which reading made it');

// a demo run before a real one stays out of the real one's averages
page.give('T2', [entry(0, { demo: true, coherence: 99 }), entry(1), entry(2)]);
const mixed = tryIt('computeSessionSummary(T2)');
ok(mixed && !(mixed instanceof Error) && !JSON.stringify(mixed).includes('99'), 'demo entries are left out when there are real ones');
ok.done();
