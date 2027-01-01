/* test-palm.js — the palm guide says only what it can know.   Run:  node test-palm.js
 *
 * What it pins. The old report never looked at the picture, promised "robust health" and "good fortune", and drew
 * the Life Path number at random: 7, 1, 6, 3, 6, 6 for one and the same photo.
 */
const { openPage, checks } = require('./tools/test-fixtures/page.js');
const ok = checks('palm guide'), page = openPage();
page.run(`currentFiles = [{ type: 'image', name: 'x.png', icon: '' }]`);
const read = (birth) => { page.el('manualBirthDate').value = birth || ''; page.run('generatePalmistryReport()'); return page.chat().pop(); };

const texts = new Set(Array.from({ length: 8 }, () => read()));
const g = [...texts][0];
ok(texts.size === 1, `the same text every time (${texts.size} different in 8)`);
ok(/does not look at a photo/.test(g), 'it says that it does not look at a photo');
ok(!/health|constitution|success|good fortune|you are a|natural leader|right hand/i.test(g), 'no health promise, no fortune, nothing about the person');
ok(!/Life Path[^.]*\d/.test(g), 'no Life Path number without a birth date');
ok(/entered: 5 *\./.test(read('1990-11-29')) && /entered: 11 *\./.test(read('1984-04-12')), 'with one, the number is worked out from it: 5, and 11 is kept');
ok(!/entered/.test(read('1999-02-30')), 'a date that does not exist gives none');
ok.done();
