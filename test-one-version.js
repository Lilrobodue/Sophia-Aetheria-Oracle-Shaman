/* test-one-version.js — the page and its scripts are always of the same version.   Run:  node test-one-version.js
 *
 * What it pins. The page comes from the network and the scripts from the offline cache. On the first open after an
 * update, a new page ran on the last version's hrv-analysis.js: the start stopped half way, and Sophia said "Storage
 * initialization failed". Every script is now asked for with its version, so an old copy can't answer.
 */
const fs = require('fs'), path = require('path');
const { openPage, checks } = require('./tools/test-fixtures/page.js');
const ok = checks('one version');
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
(async () => {
  const html = read('index.html'), sw = read('sw.js');
  const build = (html.match(/const SOPHIA_BUILD = 'v(\d+)'/) || [])[1];
  ok(!!build && sw.includes(`const CACHE_VERSION = 'sophia-v${build}'`), `the page and its offline cache are both v${build}`);
  ok([...html.matchAll(/id="buildVersion(?:Sidebar)?">v(\d+)</g)].every(m => m[1] === build), 'and so are the two version labels');

  // everything the page loads: its own scripts, then what their imports pull in
  const asked = [...html.matchAll(/<script\b[^>]*?\ssrc=["'](?!https?:)([^"']+)["']/g)].map(m => './' + m[1]);
  ok(asked.length >= 17, `${asked.length} scripts on the page`);
  for (let i = 0; i < asked.length; i++) {
    const file = asked[i].split('?')[0];
    for (const m of read(file).matchAll(/(?:^import\s*|^(?:import\b[^;]*?|\s*\}\s*)from\s*|\bimport\(\s*)["'](\.[^"']+)["']/gm)) {
      const to = './' + path.posix.join(path.posix.dirname(file), m[1]);
      if (!asked.includes(to)) asked.push(to);
    }
  }
  const late = asked.filter(u => !u.endsWith(`.js?v=${build}`));
  ok(asked.length >= 24 && !late.length, `all ${asked.length}, imports too, are asked for as ?v=${build} ${late.join(' ')}`);
  ok(asked.every(u => sw.includes(`'${u}'`)), 'and the offline cache keeps each under that very name ' + asked.filter(u => !sw.includes(`'${u}'`)).join(' '));
  ok(/new Request\(url, \{ cache: 'reload' \}\)/.test(sw) && /addAll\(CORE_URLS\.map\(fresh\)\)/.test(sw) && /cache\.add\(fresh\(url\)\)/.test(sw), 'an update takes its files from the site, not from the browser\'s older copies');

  ok(/fetch\(event\.request, \{ cache: 'no-cache' \}\)/.test(sw) && !/navigate[\s\S]{0,700}cache\.put\(event\.request/.test(sw.slice(sw.indexOf("mode === 'navigate'"), sw.indexOf('Cache-first for static assets', sw.indexOf("mode === 'navigate'") ))), 'the page comes fresh, and is not laid over the offline set');

  // the crisis-words check did not arrive: nothing typed goes anywhere
  const half = openPage();
  half.run(`config.inferenceMode = 'remote'; config.serverUrl = 'https://mine.example/v1/chat/completions'; careCheck = undefined; window.__bar = 0; showNotWhole = () => { __bar++; }`);
  half.el('messageInput').value = 'I want to kill myself';
  half.run('sendMessage()'); await half.settle();
  ok(half.sent.length === 0 && half.run('__bar') === 1 && half.el('messageInput').value !== '', 'without the crisis-words check nothing is sent, and the page says it did not load completely');

  // a tap on 988 is not leaving the page
  ok(!/addEventListener\('beforeunload'/.test(html) && !/chatHistory\.length = 0/.test(html), 'a tap on 988 or a mail link leaves the chat and the model as they are');

  // one step that fails does not stop the others
  const page = openPage();
  page.run(`localStorage.setItem('sophiaUnifiedHistory', JSON.stringify([{ role: 'user', content: 'hello' }, { role: 'assistant' }, { role: 'user', content: 'still here' }]))`);
  page.run('renderReadingOfTheDay = () => { throw new Error("x"); }; startUp(true)'); await page.settle();
  ok(page.run('Object.keys(tools).length') > 10 && page.run('chatHistory.length') === 3, 'one step fails: the tools and the saved chat are there all the same');
  const said = page.run('__toasts.join(" | ")');
  ok(/did not start \(reading of the day\)/.test(said) && !/storage/i.test(said), `and it says what did not start, not "storage" (${said})`);

  const shut = openPage();
  shut.run('startUp(false)'); await shut.settle();
  ok(/did not open its storage/.test(shut.run('__toasts.join(" | ")')) && shut.run('Object.keys(tools).length') > 10, 'the storage really is shut: it says so, and Sophia still starts');
  ok.done();
})();
