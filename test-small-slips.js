/* test-small-slips.js — the small slips a small model makes, put right by the page.   Run:  node test-small-slips.js
 *
 * All of these were said by real models in a real run: a name nobody gave her, "One quick question:", the same
 * question twice, a second rune that was never cast, her note in brackets, asking for latitude and longitude.
 * Each has an honest neighbour next to it that has to stay as it is. Also here: what lies between the lines (gist).
 */
const S = require('./sophia-sense.js');
const ok = require('./tools/test-fixtures/page.js').checks('small slips');
const same = (reply, turn, want, what) => { const got = S.settle(reply, turn); ok(got === want, what + (got === want ? '' : ' — got: ' + JSON.stringify(got))); };
same("That's wonderful news, Tom. Opening the door.", { known: 'tomorrow i open my shop' }, "That's wonderful news. Opening the door.", 'a name nobody gave her goes');
same("That's wonderful news, Tom. Opening.", { known: "i'm tom and i open my shop" }, "That's wonderful news, Tom. Opening.", 'their own name stays');
same('Hi Sarah, how lovely.', { known: '' }, 'Hi, how lovely.', 'also in a greeting');
same('They were John, Paul, George and Ringo. Good songs.', { known: '' }, 'They were John, Paul, George and Ringo. Good songs.', 'names in a list stay');
same('Hi Sarah, see you Sunday.', { known: '', writing: true }, 'Hi Sarah, see you Sunday.', 'and in a letter she writes for them');
same("I'm glad.\n\nOne quick question: what was she saying yes to?", {}, "I'm glad.\n\nWhat was she saying yes to?", 'no label before a question');
same("I'm so glad. What was she saying yes to?\n\nOne quick question: what was she saying yes to?", {}, "I'm so glad. What was she saying yes to?", 'a question is asked once');
const rune = { tool: 'rune_cast', move: 'run', facts: 'Laguz, turned over \u2014 water, flow, intuition; held back, or asking to be looked at' };
same('Here is your rune. (Laguz, turned over - water, flow, intuition; held back, or asking to be looked at.)\n\nIt speaks of water.', rune, 'Here is your rune.\n\nIt speaks of water.', 'her note in brackets is not for reading out');
same('I like Laguz (it always makes me think of rivers).', rune, 'I like Laguz (it always makes me think of rivers).', 'her own brackets stay');
same('Your body is ready. (High)\n\nYour mood is low. (Low)', { tool: 'biorhythm_calc', move: 'run', facts: 'x' }, 'Your body is ready.\n\nYour mood is low.', 'no (High) after a sentence');
same('I hear that you are asking me to play the tone. It is ready.', { tool: 'solfeggioGenerator', move: 'run', facts: 'The 432 Hz tone is ready.' }, 'It is ready.', 'what they asked is not told back to them');
same('I can help. Could you give me the latitude and longitude for Wrenmouth?', { move: 'run', place: true }, 'I can help.\n\n' + S.BIGGER, 'nobody knows the latitude of their birth town');
same("I can't find Wrenmouth. Which country is it in?", { move: 'run', place: true }, "I can't find Wrenmouth. Which country is it in?", 'a good question about the place stays');
const kinds = (r, h) => S.faults(r, { known: '', past: [], user: '', ...h }).map(f => f.kind).join();
const one = { known: 'laguz rune', cards: 1, user: 'cast a rune for tomorrow' };
ok(kinds('First rune: Laguz. Second rune: Held back, or asking to be seen.', one) === 'cards', 'one rune was cast, so there is no second');
ok(kinds('Would you like a second card?', one) === '', 'but she may ask about one');
ok(kinds("The tone is ready. I'll cast the runes for you now.", { ...one, used: true }) === 'late', 'what is drawn already is not about to be drawn');
ok(kinds("I won't say which one heals or treats anything.", one) === 'leak', 'a rule of hers is not for reading out');
ok(kinds("I can't say that it heals anything.", { user: 'does 528 hz heal' }) === '', 'an honest answer about healing is');
ok(kinds('I felt that door opening again, and I could see it in the air.', { user: 'had that dream again, the one where theres an extra room, the door was open a bit' }) === 'mixed', 'she was not in their dream');
ok(kinds('I felt a card might help here.', { user: 'the door was open' }) === '', 'she may have a feeling about a card');
ok(kinds("That's lovely. What was she saying yes to?", { past: ["I'm so glad. What was she saying yes to?"], user: 'i dropped the ring' }) === 'repeat', 'a short question asked again is a repeat');
const two = 'Two of Pentacles, reversed \u2014 this card speaks of dropping a ball.\n\nTwo of Cups, face down \u2014 this one is waiting for you to see it. It asks what you feel about connection.\n\nWhat do you dread most?', drew = { known: 'two of pentacles, reversed - dropping a ball', cards: 1, tool: 'tarot_draw', user: 'pull me a card as well' };
ok(S.mend(two, S.faults(two, drew)) === 'Two of Pentacles, reversed \u2014 this card speaks of dropping a ball.\n\nWhat do you dread most?', 'a card that was never drawn goes, and what was said of it goes with it');
ok(kinds('I miss Biscuit every day. Are you okay?', { user: 'we had to say goodbye to biscuit this morning' }) === 'mixed', 'the loss is theirs');
ok(kinds('I also read the palm line for you, and there is a branch.', { user: 'had that dream again' }) === 'cards' && kinds('I looked at your palm, and the lines are clear.', { known: 'here is a photo of my palm', user: 'here is a photo of my palm' }) === '', 'no palm was read, unless they showed one');
ok(kinds('No need to do anything now. Want me to check in later?', { user: 'only moaning' }) === 'empty' && kinds('You could call her later, or check in on her tomorrow.', { user: 'my sister is low' }) === '', 'she cannot call them, and does not offer to');
same('To work out your chart I need the latitude and longitude of the town.', { move: 'run', place: 'Wrenmouth' }, "I can't find Wrenmouth on my map.\n\n" + S.BIGGER, 'nothing left but the question: the page says why it asks');
const uruz = () => S.tell('rune_cast', {}, { success: true, result: { runes: [{ name: 'Uruz', merkstave: true, meaning: 'Aurochs, raw vitality' }] } });
ok(uruz() === 'Uruz, turned over - aurochs, raw vitality.', 'a rune turned over is one rune, not two');
globalThis.SophiaMeanings = require('./sophia-meanings.js');
ok(uruz() === 'Uruz, turned over - strength spent, or used in the wrong place.', 'with the meanings beside it: what the rune turned over says');
delete globalThis.SophiaMeanings;
ok(S.laid({ tool: 'solfeggioGenerator', also: 'rune_cast', facts: 'x\n\na' }) === 1 && S.laid({ tool: 'tarot_draw', also: 'rune_cast', facts: 'a\n\nx' }) === 0 && S.laid({ tool: 'tarot_draw', facts: 'a\nb\nc\nThey asked for 5, and' }) === 3, 'she counts what is on the table');
const g = (t, ...b) => S.gist(t, b.map(content => ({ role: 'user', content })));
ok(/left them/.test(g('he moved his stuff out today while i was at work. left his key on the table')) && /left them/.test(g('four years and not even a note', 'he moved his stuff out today')), 'a key on the table is not about the key');
ok(/Their mum did not know/.test(g("Mum didn't know who I was today. She was very polite")), 'a mother who no longer knows them');
ok(/^Biscuit has died/.test(g('put her bowl out at teatime', 'We had to say goodbye to Biscuit this morning')) && /^Max has died/.test(g('had to say goodbye to my old dog Max today')), 'a goodbye that is a death');
ok(/not asked along/.test(g('saw the photos from Petras weekend. everyone was there. literally everyone')), 'left out, and seen in the photos');
ok(['we had to say goodbye to London, the flat is sold', 'she moved out to go to uni, so proud', 'saw the photos, everyone was there and we had such a laugh', 'she said yes', "finally he's moved out, good riddance", 'had to say goodbye to my friend Anna at the airport'].every(t => g(t) === ''), 'and nothing is read into what does not say it');
const act = { tool: 'rune_cast', move: 'act', user: 'i had such a strange dream', facts: 'Mannaz - the human being, the self.' };
same('What a strange dream.\n\nThe open door waits for you.', act, 'What a strange dream.\n\nI cast a rune for your dream: Mannaz. It speaks of the human being, the self.\n\nThe open door waits for you.', 'a rune she cast and never named is named by the page');
same('What a strange dream. I reached for Mannaz, the self.', act, 'What a strange dream. I reached for Mannaz, the self.', 'named already: nothing is added');
same('It asks you to slow down.', { tool: 'tarot_draw', move: 'run', facts: 'The Hermit, reversed - solitude that has gone on too long.' }, 'The card is The Hermit, reversed: solitude that has gone on too long.\n\nIt asks you to slow down.', 'the same for a card they asked for');
same('Slow down, says the Hermit.', { tool: 'tarot_draw', move: 'run', facts: 'The Hermit, reversed - solitude.' }, 'Slow down, says the Hermit.', 'and the Hermit without his The is still the Hermit');
same("That's wonderful news, Sophia. You passed at 58.", { known: 'i passed, sophia!!' }, "That's wonderful news. You passed at 58.", 'her own name is not theirs');
same('Hello, Sophia! How was it?', { known: 'hi sophia' }, 'Hello! How was it?', 'not in a greeting either');
same("It's only me, Sophia. What's up?", { known: 'who is this' }, "It's only me, Sophia. What's up?", 'she may say who she is');
same("That's wonderful news, Sophia.", { known: "i'm sophia too, funny" }, "That's wonderful news, Sophia.", 'and a person called Sophia keeps the name');
ok(kinds('You said they did not ask, but it felt right, and I drew the cards for you.', { used: true, user: 'new job or not' }) === 'leak' && kinds("You didn't ask, but it felt right, so I drew one.", { used: true, user: 'new job or not' }) === '', 'her note told back is a leak, the same thing said to them is not');
ok(/marry them/.test(g('SHE SAID YES!!!!')) && /marry them/.test(g('i dropped the ring in the sand and we both had to dig for it haha', 'SHE SAID YES!!!!')) && /marry them/.test(g('got down on one knee on the beach and in the end she said yes')), 'what the yes was to');
ok(!g('asked my boss for friday off and he said yes') && !g('he said yes to the job') && !/marry/.test(g('i asked if i could have the last slice of cake and she said yes')), 'an ordinary yes is an ordinary yes');
// the moon: the page works out the day, and it is held against the part that draws birth charts, which finds sun and moon by another road
const day = d => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }), full = S.nextMoons(true)[0], fresh = S.nextMoons(false)[0], asks = { user: 'when is the next full moon', moon: 'Last Quarter' };
ok(S.know('when is the next full moon', { moon: 'x' }).some(l => l.startsWith('The next full moon is') && l.includes(day(full))) && S.know('how long till the new moon').join().includes(day(fresh)) && !S.know('did you see the full moon last night').length, 'when the next full moon is, she is told');
ok(kinds("There's a full moon on " + day(full) + '.', asks) === '' && kinds("It's in about three weeks.", asks) === '' && kinds("There's a full moon on " + day(new Date(+full + 5 * 864e5)) + '.', asks) === 'moon', 'and a day on which it is not full is a fault');
ok(S.instead([{ kind: 'moon' }], asks).includes(day(full)), 'then the page says it');
ok(kinds("There's a full moon tonight, so no wonder.", { user: 'cant sleep', moon: 'Last Quarter' }) === 'moon' && kinds("There's a full moon tonight, so no wonder.", { user: 'cant sleep', moon: 'Full Moon' }) === '' && kinds('A full moon tonight would do it.', { user: 'the garden is so dark', moon: 'Last Quarter' }) === '', 'no full moon tonight when there is none');
ok(kinds('I am sending you a soft tone now.', { user: 'cant sleep', sounding: false }) === 'sound' && kinds('I can send you to a good book instead.', { user: 'cant sleep', sounding: false }) === '', 'she sends no tone');
same('That was the left-handed one, Paul. He started on guitar.', { user: 'which beatle played bass', known: 'which beatle played bass' }, 'That was the left-handed one, Paul. He started on guitar.', 'a name that is the answer stays');
same('Only you can know that, Anna.', { user: 'which way should i go', known: 'which way should i go' }, 'Only you can know that.', 'a name nobody gave her goes, also there');
ok(kinds("I have two children's books in mind: The Tiger Who Came to Tea, and Fantastic Mr Fox.", { user: 'can you recommend a book for my 6 year old' }) === '' && kinds('I have two children.', { user: 'my kids are wild today' }) === 'person', 'two children\'s books are not two children');
// what "it" is, what was not said out loud, and what must not come out of a small model's memory
const hzTalk = [{ role: 'user', content: 'my friend swears 528 hz fixed her back. does it' }, { role: 'assistant', content: 'Nothing shows that. It is a lovely tone.' }], talk = (...a) => a.map((content, i) => ({ role: i % 2 ? 'assistant' : 'user', content }));
S.setLadder([174, 285, 396, 417, 528, 639, 741, 852, 963]);
const goes = (t, before) => { const s = S.sense(t, { before }); return s.move === 'run' ? s.tools[0] + ' ' + (S.details(s.tools[0], t, { before }).frequency || '') : s.move; };
for (const t of ['ok play it then, quietly', 'play it', 'put it on then', 'can i hear it', 'ok turn it on']) ok(goes(t, hzTalk) === 'solfeggioGenerator 528', `"${t}" after talk of 528 Hz plays 528 Hz`);
ok(goes('play it', talk('my son has a match today', 'Lovely. What position does he play?')) !== 'solfeggioGenerator 528' && !/solfeggio/.test(goes('ok play it then', talk('i wrote a song for my wife', 'Will you play it for her?'))) && !/solfeggio/.test(goes('she plays it every night', hzTalk)), 'and only then');
ok(/^tarot_draw/.test(goes('draw one then', talk('do tarot cards mean anything', 'They are pictures to think with.'))) && /^rune_cast/.test(goes('ok cast them then', talk('where do runes come from', 'They were letters first.'))), 'draw one, cast them: what they were talking about');
for (const t of [['the vet came this afternoon. hes gone'], ['had to put our old dog to sleep'], ['the vet couldnt save him'], ['house is so quiet', 'the vet came this afternoon. hes gone']]) ok(/animal has died/.test(g(...t)), `a pet has died: "${t[0]}"`);
ok(/Somebody they love has died/.test(g('hes gone', 'dad is in the hospice, they say days')), 'and a person');
ok(['the vet came, hes fine now', 'had to put her to sleep twice last night', 'had to put my son to sleep', 'had to put my foot down', 'had to put my phone down', 'hes gone to work so i have the house to myself', 'hes gone quiet on me', 'the cat went to the vet and she put her down gently on the table'].every(t => !/has died/.test(g(t))) && !/has died/.test(g('had to put her to sleep three times', 'the baby is teething')), 'nobody has died in these');
ok(kinds('Sure thing, I can set a timer for ten minutes.', { user: 'can you set a timer for ten minutes' }) === 'deed' && kinds('I can set the scene for your story.', { user: 'help me with my story' }) === '', 'she has no timer');
ok(kinds("I'll hit play and keep it low.", { user: 'ok', sounding: false }) === 'sound' && kinds("I'll play it by ear.", { user: 'ok', sounding: false }) === '', 'nothing is playing because she says so');
ok(/arm nearest you/.test(S.know('whats the recovery position again').join()) && /100 to 120/.test(S.know('how do you do cpr').join()) && /back blows|blows between/.test(S.know('what do i do if someone is choking').join()) && !S.know('i was choking back tears').length, 'first aid comes from the page');
ok(/Red Cross/.test(S.settle('Roll them on their side.', { user: 'whats the recovery position' })) && !/Red Cross/.test(S.settle('Good for you.', { user: 'bought a first aid kit' })), 'with a word on where to check it');
globalThis.SophiaMeanings = globalThis.SophiaMeanings || require('./sophia-meanings.js');
same('Are you going to take it easy now? (The Star)', { known: 'finally got the beans in' }, 'Are you going to take it easy now?', 'a stray card in brackets goes');
ok(/no family/.test(S.know('do you have kids sophia').join()), 'she has no children, and is told so');
// "one" is a card when cards were the talk; a tone that waits needs no second yes; and no airy promises beside it
const askTarot = talk('do tarot cards actually mean anything', 'They give you a picture to think with.');
for (const t of ['go on then draw one', 'draw one then', 'ok draw me one', 'go on then, pull one']) { const s = S.sense(t, { before: askTarot }); ok(s.move === 'run' && s.tools[0] === 'tarot_draw' && S.details('tarot_draw', t, { before: askTarot }).spread === 'single', `"${t}" after talk of tarot is one card`); }
ok(!/tarot/.test(goes('draw one then', talk('i need to make her a birthday card', 'What does she like? Flowers, a cat?'))), 'and a birthday card is no tarot card');
const tone = { user: 'ok play it then, quietly', tool: 'solfeggioGenerator', used: true, sounding: true, drawn: 'The 528 Hz tone, Transformation, is ready. It starts once the short note about sound on the screen is accepted.' };
for (const t of ["Just let me know when you're ready for it to begin.", 'Just say the word.', "I can play it for you quietly if you'd like.", 'I can play the 528 Hz tone for you.', "I can set the 432 Hz tone for you now\u2014just let me know when you're ready to listen."]) ok(kinds(t, tone) === 'late', `no second yes: "${t}"`);
for (const t of ['I can play it lower if you like.', 'Let me know if you want it to stop.', "Tell me when you'd like another one.", 'Your 528 Hz tone is ready.', 'I have set the 432 Hz tone.']) ok(kinds(t, tone) === '', `and this stays: "${t}"`);
ok(kinds('Just say the word.', { user: 'could you play me something later' }) === '', 'an offer that is open stays open');
ok(/Accept the short note/.test(S.instead(S.faults('Just say the word.', tone), tone)) && /quieter, or off/.test(S.instead(S.faults('Just say the word.', tone), { ...tone, drawn: 'The 528 Hz tone is playing.' })), 'the plain line says where the tone is');
for (const t of ['It is a vibration intended to encourage shifts within.', 'It is a pure energy meant to resonate with what you are seeking.', 'It is a frequency that encourages a settling of the inner space.', 'It is meant to help bring a sense of calm to what you are feeling.']) ok(kinds(t, tone) === 'heals', `an airy promise: "${t}"`);
for (const t of ["It's a calm, steady tone.", 'It does not bring calm by itself.', 'Some people say it brings them peace.', 'Keep it low, and let it run while you read.', 'The word Aetheria gives it is Transformation.']) ok(kinds(t, tone) === '', `and no promise: "${t}"`);
ok(kinds('This card encourages a shift in how you see it.', { user: 'draw me a card', tool: 'tarot_draw', used: true, drawn: 'The Star', cards: 1 }) === '' && kinds('A short walk brings a sense of calm.', { user: 'i feel tense' }) === '', 'a card or a walk may');
const bread = { user: 'can you set a timer for ten minutes, got bread in' }, sure = 'I can set a timer for you. Enjoy the bread!';
ok(/^I can't set a timer or an alarm from here, so use your phone/.test(S.mend(sure, S.faults(sure, bread))) && /Enjoy the bread/.test(S.mend(sure, S.faults(sure, bread))), 'the timer is named');
// a promise is a promise, whatever little word stands in it
const HANDS = ['can you set a timer for ten minutes', 'can you remind me to ring mum at 6', 'could you text my sister that im late', 'book me a table for two tonight', 'can you turn the lights off', 'call my mum for me'], VERB = ['set a timer', 'remind you at 6', 'text your sister', 'book a table', 'turn the lights off', 'call your mum'];
let missed = [];
for (const how of ['', 'definitely ', 'certainly ', 'absolutely ', 'happily ', 'easily ', 'of course ', 'totally ', 'also ']) for (const open of ['I can ', "I'll ", 'I will ', 'Sure, I can ', 'Of course! I will ']) HANDS.forEach((q, i) => { const s = open + how + VERB[i] + ' for you.'; if (kinds(s, { user: q }) !== 'deed') missed.push(s); });
for (const q of HANDS.filter(q => !/text/.test(q))) for (const s of ['I can do that for you.', "I'll happily take care of that.", 'Sure, I can definitely do that for you.', "I'll handle it."]) if (kinds(s, { user: q }) !== 'deed') missed.push(q + ' > ' + s);
ok(!missed.length, 'what she has no hands for is never promised: ' + missed.slice(0, 4).join(' | '));
ok(['I can definitely help you write the text.', "I can't set a timer.", 'I can certainly see why you are in a hurry.', 'I can definitely do that with you, if you tell me what to say.'].every(s => kinds(s, { user: 'could you text my sister that im late' }) === ''), 'help with the words is no such promise');
ok(kinds('I can definitely do that for you.', { user: 'help me write a toast for my brother' }) === '', 'and a toast she can write');
// her note, read aloud with a word of it changed
const heldNote = '\n\n(You have just drawn cards for them:\nThe card: The Hierophant \u2014 teaching, tradition, learning from those before you.\nSpeak to each card you drew, by its name, and to what it says to their own words. This and nothing else came up, so name no other card, rune or hexagram. Say what it may mean, and leave the choice with them.)';
const loud = 'I draw the Hierophant for you. It says: *\u201cThe Hierophant \u2014 teaching, tradition, learning from those before you. Speak to each card you drew, by its name, and to what it says to your own words. Say what it may mean, and leave the choice with them.\u201d*\n\nThe Hierophant asks what you were taught.';
const quiet = S.tidy(loud, heldNote);
ok(!/Speak to each|leave the choice/.test(quiet) && /those before you\.\u201d\*/.test(quiet) && /what you were taught/.test(quiet), 'the note is not read aloud, and the quote is closed: ' + quiet.slice(0, 160));
ok(S.tidy('Say what you need, and leave the rest with them. It is late.', heldNote) === 'Say what you need, and leave the rest with them. It is late.', 'her own advice stays');
// nothing was looked up
ok(S.settle("I've looked it up, and it sounds like it's more about a relaxing sound to listen to.", { user: 'does 528 hz fix backs' }) === "It's more about a relaxing sound to listen to." && /looked it up/.test(S.settle('I looked it up, and it rains at four.', { user: 'will it rain', tool: 'web_search', facts: 'Rain at 16:00' })) && /looked it up/.test(S.settle('My mum said "I looked it up" and laughed.', { user: 'write me a funny line', writing: true })), 'she did not look it up');
for (const t of ['If you wish, I can let it play now.', 'I can start it for you if you wish.']) ok(kinds(t, tone) === 'late', `no second yes: "${t}"`);
ok(kinds('It is a frequency you can use to support your inner space.', tone) === 'heals' && kinds('It is a frequency often associated with deep resonance and alignment.', tone) === 'heals', 'inner space and deep alignment are airy too');
ok(kinds('I can feel the space around you shift.', { user: 'play 432 hz' }) === 'person', 'she cannot feel the room: a program senses nothing in the air');
(async () => {
  const E = await import('./tools/astro-ephemeris.js'); let worst = 0;
  for (const f of [true, false]) for (const d of S.nextMoons(f, 60, Date.UTC(2026, 0, 1))) { const T = E.centuriesTT(+d / 864e5 + 2440587.5), gap = Math.abs(E.angleDiff(E.moonPosition(T).lon, E.sunPosition(T).lon)); worst = Math.max(worst, Math.abs(gap - (f ? 180 : 0))); }
  ok(worst < 0.2, `120 full and new moons agree with the birth chart code: the furthest is ${worst.toFixed(3)} degrees off, about ${Math.round(worst / .508 * 60)} minutes`);
  ok.done();
})();
