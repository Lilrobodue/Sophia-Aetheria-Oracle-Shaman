/* test-chat-text.js — what a person types is shown as text and never runs as page code.   Run:  node test-chat-text.js
 *
 * Before, a message went into the page as it was, so a pasted <img onerror=…> ran. The same goes for names of files,
 * things to remember, and what a model repeats. Line breaks and Sophia's own plain formatting stay.
 */
const { openPage, checks } = require('./tools/test-fixtures/page.js');
const ok = checks('chat text');
const BAD = `<img src=x onerror="hit()"><script>hit()</script><b onclick='hit()'>`, TYPED = `is 2 < 3 & "yes"?\nI <3 you ${BAD}`;
// a real tag with something that runs, in what the browser would read as page code
const runs = (html) => /<(script|img|iframe|svg|object|style)\b/i.test(html) || /<[a-z][^>]*\s(on\w+|style)\s*=/i.test(html) || /<[^>]*javascript:/i.test(html);
const read = (html) => html.replace(/<br>/g, '\n').replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, `'`).replace(/&amp;/g, '&').trim();

(async () => {
  let page = openPage(), reply = '';
  const open = (streaming) => { page = openPage(); page.run(`var hits = 0; config.serverUrl = 'https://mine.example/v1/chat/completions'; config.inferenceMode = 'remote'; config.streamingEnabled = ${streaming};`);
    page.reply = () => { let sent = false; return { ok: true, status: 200, json: async () => ({ choices: [{ message: { content: reply } }] }), body: { getReader: () => ({ read: async () => sent ? { done: true } : (sent = true, { value: Buffer.from('data: ' + JSON.stringify({ choices: [{ delta: { content: reply } }] }) + '\n') }) }) } }; }; };
  const write = async (text) => { page.el('messageInput').value = text; page.run('sendMessage()'); await page.settle(); await page.tick(500); return page.chatHTML(); };

  for (const streaming of [true, false]) {
    open(streaming); reply = `**Hello**\n<b>The Star</b> is <i>calm</i>.<br/><ul><li>one &mdash; two</li></ul><div style="color:red" onclick="hit()">here</div> <a href="https://findahelpline.com/x?a=1&b=2" onclick="hit()">a line</a> <a href="javascript:hit()">no</a> ${BAD}`;
    const [mine, hers] = await write(TYPED);
    ok(!runs(mine) && read(mine).endsWith(TYPED) && /\?<br>I/.test(mine), `${streaming ? 'streamed' : 'whole'}: what you type is shown letter by letter, line breaks kept`);
    ok(!runs(hers) && read(hers).includes(`<img src=x onerror="hit()"><script>hit()</script>`), 'code in a reply is shown, not run');
    ok(/<b>The Star<\/b> is <i>calm<\/i>\.<br><ul><li>one &mdash; two<\/li><\/ul><div>here<\/div>/.test(hers) && /<a href="https:\/\/findahelpline\.com\/x\?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">a line<\/a>/.test(hers) && /\*\*Hello\*\*<br>/.test(hers), 'her bold, italics, lists, links and line breaks stay');
    const saved = page.run(`localStorage.getItem('sophiaUnifiedHistory')`); page = openPage(); page.give('SAVED', saved); page.run(`localStorage.setItem('sophiaUnifiedHistory', SAVED); loadChatHistory()`);
    const [mine2, hers2] = page.chatHTML(); ok(!runs(mine2) && read(mine2).endsWith(TYPED) && hers2.includes('<b>The Star</b>') && !runs(hers2), 'and the same after you open the page again');
  }

  // the model gets the words as they were typed
  ok(page.run(`chatHistory[0].content`) === TYPED, 'what is kept and sent is what you typed');

  open(true); page.run(`tools['x${`"><img onerror=hit()>`}'] = { name: \`x"><img onerror=hit()>\`, description: '<img onerror=hit()>', params: {}, enabled: true, custom: true, code: (p) => ({ success: true, result: p }) }; renderToolList()`);
  const list = page.el('toolList').children.map(c => c.innerHTML).join('');
  ok(!/<img/.test(list) && /data-tool="x&quot;&gt;&lt;img/.test(list) && /toggleTool\(this\.dataset\.tool\)/.test(list), 'a tool with code in its name is listed as text, and its switch still finds it');
  reply = `Look. TOOL_CALL: {"tool":"x\\"><img onerror=hit()>","params":{"q":"<img src=x onerror=hit()>"}}`;
  const all = (await write('go')).join('\n'); ok(/Tool Called/.test(all) && !/<img/.test(all), 'what a tool was given and gave back is shown as text');

  page.give('MEM', [{ id: 1, type: 'personal', content: BAD, date: 'today', timestamp: 1 }]); page.run('getAllMemories = async () => MEM; renderMemoryPanel()'); await page.settle();
  page.run(`currentFiles = uploadedFiles = [{ name: '<img src=x onerror=hit()>.txt', icon: 'F', type: 'text', size: 3 }]; renderFilePreviews(); renderFileList()`);
  const rest = page.el('memoryList').innerHTML + page.el('filePreview').children.map(c => c.innerHTML).join('') + page.el('fileList').innerHTML;
  ok((rest.match(/&lt;img/g) || []).length === 3 && !/<img/.test(rest), 'so are memories and the names of files');
  page.run(`abTest.labelA = \`tone"><img src=x onerror=hit()>\`; for (let i = 0; i < 6; i++) for (const c of 'AB') for (const m of AB_METRICS) abTest[c][m.key].push(i + (c === 'A' ? 9 : 0)); abRefresh()`);
  ok(!/<img/.test(page.el('abTestBody').innerHTML) && /value="tone&quot;&gt;&lt;img/.test(page.el('abTestBody').innerHTML) && page.el('abTestBody').innerHTML.split('&lt;img').length > 4, 'and the names you give in the A/B test');
  ok.done();
})();
