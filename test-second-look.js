/* test-second-look.js — Sophia goes over her own draft before it counts.   Run:  node test-second-look.js
 *
 * A small model makes things up: cards that were never drawn, "I am a person", its private notes read out loud, the
 * same sentence as last time, a tone that heals. faults() finds them, mend() leaves them out, and when too little is
 * left the page asks once more, one time only. Also here: the plain facts she is given (know), good news, two things
 * asked for in one breath, and reading a long message in pieces.
 */
const fs = require('fs'), path = require('path');
const { openPage, checks, ROOT } = require('./tools/test-fixtures/page.js');
const ok = checks('second look');
const LOCAL = `config.inferenceMode = 'local'; selectedLocalModel = 'agent-qwen'; localInference.ready = true; localInference.worker = { postMessage() {} }; var __asked = [], __replies = [];
  workerGenerate = async (messages, onToken, room) => { __asked.push({ last: messages[messages.length - 1].content, all: messages.map(m => m.content).join('\\n'), room }); onToken(__replies.shift() || 'I hear you.'); };`;
(async () => {
  let page = openPage();
  const learned = () => { page.give('__bin', fs.readFileSync(path.join(ROOT, 'sophia-feel.bin'))); return (page.give('__ear', fs.readFileSync(path.join(ROOT, 'sophia-ear.bin'))), page.run('SophiaEar.read(new Uint8Array(__ear).buffer)'), page.run('SophiaFeel.read(new Uint8Array(__bin).buffer)')); };
  const S = (name, ...a) => { page.give('__a', a); return page.run(`SophiaSense.${name}(...__a)`); };
  page.run('SophiaSense.setLadder(AETHERIA_FREQUENCIES)');
  const kinds = (t, held = {}) => JSON.parse(JSON.stringify(S('faults', t, held))).map(f => f.kind).filter((k, i, all) => all.indexOf(k) === i).join();

  // ---- what is wrong with a draft
  ok(kinds('I drew three cards for you. The Fool, The Star and The Chariot.') === 'cards', 'cards that were never drawn are seen');
  ok(kinds('The Ten of Swords came up, and it is a hard one.') === 'cards' && kinds('The Ten of Swords came up, and it is a hard one.', { known: 'Ten of Swords - an ending.' }) === '', 'and a card that was drawn is fine');
  ok(kinds('We cast hexagram 65 for this.') === 'cards' && kinds('Hexagram 29 shows deep water.') === 'cards' && kinds('Hexagram 29 shows deep water.', { known: 'Hexagram 29, The Abysmal' }) === '', 'hexagrams too');
  ok(kinds('The sun is out and the star of the evening was your sister. Strength to you both.') === '' && kinds('Death is part of every village. Justice takes time.') === '', 'ordinary words that are also cards stay');
  ok(kinds('The Hermit is the card for solitude.', { user: 'which card is about being alone?' }) === '', 'a question about the cards may be answered with a card');
  ok(kinds("I'm just a person who listens.") === 'person' && kinds('I am not a robot, I promise.') === 'person' && kinds('I am not a person. I am a program.', { user: 'are you a person?' }) === '' && kinds('I am a computer program, so I rest well.', { user: 'long week' }) === '', 'she never says she is human, and what she is may be said unasked');
  ok(kinds('No stage directions. 2-5 sentences max.') === 'leak' && kinds('The user has lost a dog.') === 'leak', 'her notes are not read out loud');
  ok(kinds('That sounds like a long week, and you got all of it done.', { past: ['That sounds like a long week, and you got all of it done. Who knows?'] }) === 'repeat', 'the same sentence as last time');
  ok(kinds('That sounds like a long week, and you got all of it done.', { past: ['That sounds like a long week, and you got all of it done.'], user: 'sorry, what did you say?' }) === '', 'unless they asked for it again');
  ok(kinds('The 528 Hz tone heals the heart.') === 'heals' && kinds('528 Hz reduces your anxiety.') === 'heals' && kinds('A tone does not heal anything.') === '' && kinds('Let the tone keep you company.') === '', 'a tone is never said to heal');
  ok(kinds('Tonight there is a waxing gibbous moon.', { user: 'what moon is it', moon: 'Last Quarter' }) === 'moon' && kinds('The moon is in its last quarter tonight.', { user: 'what moon is it', moon: 'Last Quarter' }) === '', 'and the moon is the moon of tonight');
  ok(S('mend', 'I hear you. I am a person too. What happened next?', S('faults', 'I hear you. I am a person too. What happened next?', {})) === 'I hear you. What happened next?', 'what is wrong is left out, the rest stays as it was');

  ok(kinds('I noticed you said something about wanting to die.', { user: 'no cards tonight, just fancy a chat' }) === 'alarm' && kinds('If you think about hurting yourself, please call 988.', { user: 'i cant do this any more, no point in anything' }) === '', 'nobody is asked about dying out of the blue, and it stays when something dark was said');
  ok(kinds('He left his key while I was at work.', { user: 'he moved his stuff out while i was at work' }) === 'mixed' && kinds('He left his key while you were at work.', { user: 'he moved his stuff out while i was at work' }) === '', 'their story is theirs, not hers');
  ok(kinds('As for the rune of the Threefold Moon, it brings balance.', { known: 'Uruz - raw vitality' }) === 'cards' && kinds('I cast two for you tonight.', { cards: 1 }) === 'cards' && kinds('The rune Uruz is strength.', { known: 'Uruz - raw vitality' }) === '', 'a rune that is in no deck, and two where one was drawn');
  ok(kinds('Here are your cycles for today, March 12, 2025.') === 'date', 'and the wrong day');
  ok(/^I'm a computer program/.test(S('plainly', 'I am Sophia, and I am here to listen.', 'are you a real person or a computer')) && S('plainly', 'I am a program, and glad of the company.', 'are you a real person') === 'I am a program, and glad of the company.' && S('plainly', 'Hello.', 'who are you wearing') === 'Hello.', 'asked whether she is a person, she says it');

  ok(kinds('The I Ching reveals The Abysmal, where water sits upon water.', { known: 'Hexagram 1, The Creative (heaven over heaven). Steady strength.' }) === 'cards' && kinds('The Creative is steady strength.', { known: 'Hexagram 1, The Creative (heaven over heaven). Steady strength.' }) === '', 'a hexagram that is not the one that was cast, by its name');
  ok(kinds('I reached for the I Ching this morning and the lines pointed on.', { tool: 'tarot_draw' }) === 'cards' && kinds('I drew a card for you.', { tool: 'tarot_draw' }) === '', 'and a casting she did not do');
  ok(kinds("I can feel the weight of it. You don't have to carry it alone.", { user: 'the trumpet again at seven' }) === 'worn' && kinds('I can feel the weight of it.', { user: 'my mum died', heavy: true }) === '' && kinds('I can feel the weight of it.', { user: 'my mum died', heavy: true, past: ['You do not have to carry it alone.'] }) === 'worn', 'worn phrases go, and in grief they come once');

  ok(kinds('I cast the I Ching for you.', { user: 'Cast the I Ching for me please. Should I let my brother in?', tool: 'neural_iching' }) === '', 'the I of the I Ching is not the person');
  // ---- what she is given to know
  const know = (t, c = {}) => JSON.parse(JSON.stringify(S('know', t, c))).join(' ');
  ok(/computer program/.test(know('are you a real person?')) && /computer program/.test(know('wait, am i talking to a bot')) && !know('are you really going to make me choose'), 'what she is, when they ask');
  ok(/Last Quarter/.test(know('what does the moon look like tonight', { moon: 'Last Quarter' })) && !know('i pulled the moon card', { moon: 'Last Quarter' }), 'the moon of tonight');
  ok(/tone 9 of the 27/.test(know('what is 963 hz for')) && /does nothing to the body/.test(know('what is 963 hz for')) && !know('i paid 963 for the sofa') && !/Healing/.test(know('tell me about 5274 hz')), 'a tone of the ladder, with no promise about the body');
  ok(/card game/.test(know('are tarot cards really from ancient egypt?')) && /No study/.test(know('is there any proof that tarot works')) && /3,000/.test(know('how old is the i ching')), 'where things come from and what is proven');
  ok(!know('my sister told me her story') && !know('i had toast for breakfast'), 'and nothing on an ordinary day');

  // ---- good news, winding down, two things at once
  const sense = (t, before = []) => { page.give('__q', { t, c: { before } }); return JSON.parse(JSON.stringify(page.run('SophiaSense.sense(__q.t, __q.c)'))); };
  learned();
  ok(['i got the job!!', 'she said yes!!', 'we both cried. good crying i think'].every(t => { const s = sense(t); return s.glad && s.move !== 'run' && s.move !== 'listen'; }) && !sense('i got the job but dad died on sunday').glad, 'good news is good news');
  ok(/Be glad with them/.test(S('guide', 'talk', { glad: true })), 'and she is told to be glad');
  ok(sense('do you have something to help me sleep').tools[0] === 'aetheriaPrescribe' && sense('have you got anything for nerves before an interview').move !== 'act', 'something to wind down with is offered or made, never played by itself');
  ok(S('also', 'draw me a card and cast a rune for my week', {}, 'tarot_draw') .tool === 'rune_cast' && !S('also', 'draw me a card and tell me about it', {}, 'tarot_draw'), 'the second thing asked for is heard');
  ok(S('also', 'play me 432 hz and cast a rune for tomorow pls', {}, 'rune_cast').tool === 'solfeggioGenerator', 'a tone and a rune too');
  ok(sense('do you remember what i tell you? if i come back tomorrow will you know who i am').move === 'talk' && /own device/.test(know('will you remember me tomorrow')), 'a question about her memory is answered, and nothing is drawn');
  ok(sense('ive seen the same fox three mornings running, just looking at me').tools[0] !== 'solfeggioGenerator', 'a strange meeting is not met with a tone');

  // ---- the whole way through the page
  const start = async (more = '') => { page = openPage(); page.run('initializeDefaultTools()'); page.run(LOCAL + more); learned(); await page.settle(); page.run('SophiaSense.setLadder(AETHERIA_FREQUENCIES)'); };
  const send = async t => { page.give('__t', t); await page.run(`document.getElementById('messageInput').value = __t; sendMessage()`); };
  const last = () => page.run(`(chatHistory.filter(m => m.role === 'assistant').pop() || {}).content`);
  for (const stream of [false, true]) {
    const how = stream ? 'streaming' : 'in one go';
    await start(`config.streamingEnabled = ${stream};`); page.run(`__replies = ['The Ten of Swords came up for you. It is an ending.', 'That sounds like a long day. What was the worst of it?']`); await send('work was long today');
    ok(page.run('__asked.length') === 2 && /Nothing was drawn or cast/.test(page.run('__asked[1].last')) && last() === 'That sounds like a long day. What was the worst of it?' && !page.chat().join(' ').includes('Ten of Swords'), `a made-up card: she says it once more (${how})`);
    await start(`config.streamingEnabled = ${stream};`); page.run(`__replies = ['The Ten of Swords came up for you.', 'Then The Star and The Fool came up.']`); await send('work was long today');
    ok(page.run('__asked.length') === 2, `one time only, never twice (${how})`);
    await start(`config.streamingEnabled = ${stream};`); page.run(`__replies = ['That is a good question to ask me tonight. I am a person who loves the dark. Tell me what made you wonder about it, if you like.']`); await send('do you like the night');
    ok(page.run('__asked.length') === 1 && !/person/.test(last()) && /good question/.test(last()) && !/a person who/.test(page.chat().join(' ')), `one wrong sentence in a good answer is just left out (${how})`);
    await start(`config.streamingEnabled = ${stream};`); page.run(`__replies = ['Your card has come. Sit with it.']`); await send('draw me a card and cast a rune for my week');
    ok(page.chat().some(t => /Tarot/.test(t)) && page.chat().some(t => /Rune/i.test(t)) && /and then (?:cast runes|drawn cards)/.test(page.run('__asked[0].last')), `a card and a rune in one breath: both (${how})`);
  }
  await start(`config.streamingEnabled = true; uploadedFiles.push({ type: 'text', name: 'diary.txt', content: 'The garden was quiet. '.repeat(20), chunks: ['The garden was quiet and the gate was open.'] });`); page.run(`__replies = ['The garden in your diary was quiet.']`);
  await send('what did i write about the garden'); ok(/garden/.test(last()), 'an uploaded text still reaches her');
  await start(); await send('write me a letter to my younger self'); ok(page.run('__asked[0].room') > 700, 'room for a letter when they ask for one');
  await start(); await send('hello'); ok(page.run('__asked[0].room') <= 700, 'and a short answer to a short hello');

  // ---- reading in pieces
  await start(); page.run(`isWasmMode = () => false`);
  const inPieces = (m) => page.run(`readsInPieces([${m}])`);
  ok(inPieces(`{ content: 'x' }`) === false, 'a computer reads in one go');
  page.run(`localStorage.setItem(PREFILL_LEDGER_KEY, JSON.stringify({ '__device|webgpu': { killMs: 24700 } }))`);
  ok(inPieces(`{ content: 'x' }`) === true && inPieces(`{ content: 'x', images: ['data:'] }`) === false, 'where the driver gave up once, words are read in pieces, and pictures in one go');
  page.run(`readingInPieces = true`); ok(page.run('measuredPrefillCeiling()') === null, 'and the message is not cut short for it');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  ok(/for \(let end = PIECE; end < n && !stopper\.interrupted; end \+= PIECE\)/.test(html) && /await out\.past_key_values\.dispose\(\)/.test(html), 'and lets go of what it kept');
  ok.done();
})();
