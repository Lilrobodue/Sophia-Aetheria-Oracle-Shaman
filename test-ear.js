/* test-ear.js — Sophia's ear: hearing a wish that is not put in the usual words.   Run:  node test-ear.js
 *
 * sophia-ear.js/.bin was learned from made-up messages. It hears what somebody wants (a sum, a date, a card, a tone…)
 * and whether a sentence of hers promises something she cannot do. The written rules still come first: what somebody
 * refuses, puts off, or only tells about starts nothing, however sure the ear is.
 */
const fs = require('fs'), path = require('path');
const ok = require('./tools/test-fixtures/page.js').checks('ear');
const S = require('./sophia-sense.js'), F = require('./sophia-feel.js'), E = require('./sophia-ear.js');
globalThis.SophiaSense = S; globalThis.SophiaMeanings = require('./sophia-meanings.js');
const bin = f => { const b = fs.readFileSync(path.join(__dirname, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
S.setLadder([174, 285, 396, 417, 528, 639, 741, 852, 963]);
ok(!E.ready() && E('draw me a card', {}) === null && S.sense('draw me a card').tools[0] === 'tarot_draw', 'without its table the written rules do the work alone');
ok(E.read(bin('sophia-ear.bin')) !== false && E.ready() && F.read(bin('sophia-feel.bin')) !== false, 'the table loads');
const refused = b => { try { E.read(b); return false; } catch (e) { return true; } };
ok(refused(new ArrayBuffer(40)) && refused(bin('sophia-feel.bin')) && refused(bin('sophia-ear.bin').slice(0, 500000)) && E.ready(), 'and a broken one is refused, and the good one stays');
const she = s => ({ role: 'assistant', content: s }), they = s => ({ role: 'user', content: s });
const got = (t, before = [], more = {}) => { const s = S.sense(t, { before, ...more }); return s.move === 'run' ? s.tools[0] : s.move === 'talk' && s.wish && !/^(?:talk|sign|tone|cards|runes|coins|other|stop|session)$/.test(s.wish) ? s.wish : s.move; };
const all = (list, want, what) => { const bad = list.filter(c => { const [t, b, m] = [].concat(c); return !want.test(got(t, b ? [they('hi'), she(b)] : [], m)); }); ok(!bad.length, `${what} (${list.length - bad.length} of ${list.length})` + (bad.length ? ': ' + bad.map(c => [].concat(c)[0] + ' > ' + got([].concat(c)[0], [].concat(c)[1] ? [they('hi'), she([].concat(c)[1])] : [])).join(' | ') : '')); };

all(['flip one over for me would you', 'go on, what does the deck say about leeds', 'whats in the cards for my sister this week', 'turn one over and tell me'], /^tarot_draw$/, 'a card, in other words');
all(['one stone from the bag for tomorrow please', 'what do the runes reckon'], /^rune_cast$/, 'a rune');
all(['put something low and steady on while i iron', 'could do with a hum in the background, can you play one'], /^solfeggioGenerator$/, 'a tone');
all(['4 pizzas at 11.50 and we are 6, whats that each', 'i earn 14.20 an hour and did 36 hours, what do i get'], /^(?:sum|calculator)$/, 'a sum in a story');
all(['how long have i got till the 9th of may', 'what day does halloween land on'], /^(?:days|calculator)$/, 'a date');
all(['text my brother that i got home', 'put the heating on for me', 'wake me at seven'], /^hands$/, 'an errand for somebody with hands');
// the same words, and no wish
all(['I need to get a card for my teacher', 'i want a tattoo of a rune', 'show me a card trick', 'my neighbours play a low tone all night through the wall', 'the dentist let me play a tone while he drilled', 'put a nicer tone on this email please', 'i need to do a reading in church on sunday', 'i want to buy a 528 hz tuning fork',
  ['not now, another time', 'Shall I draw a card for this?'], ['what for', 'Would you like me to draw a card for this?'], 'ditch the runes please', 'my dad will pull through they say', 'i dont want a card, i want my mum', 'my ears have been ringing since the concert, one long high note', 'ok thanks bye'], /^(?!tarot|rune|neural|solfeggio|aetheria)/, 'the same words, and nobody asked: nothing starts');
all(['my dad died on sunday and i keep hearing his voice', 'he hits me and i am scared to go home'], /^listen$/, 'sorrow and danger are heard, and nothing is drawn');
ok(S.sense('the same again, double the time', { before: [they('play 528 hz for 5 minutes'), she('It is playing.')], playing: 528 }).tools[0] === 'solfeggioGenerator' && /\b600\b/.test(JSON.stringify(S.details('solfeggioGenerator', 'the same again, double the time', { before: [they('play 528 hz for 5 minutes'), she('It is playing.')], playing: 528 }))), 'what follows on from a tone is understood from what plays');
ok(S.loudness('a bit louder please') === 1 && S.loudness('can you turn it down a little') === -1 && S.loudness('the party next door is getting loud') === 0 && S.loudness('he turned up late') === 0, 'louder, softer, and the party next door');

// a moment for a card or a soft sound that nobody asked for: she offers it, and never in grief, danger or over the fish pie
const offers = (t, b) => { const s = S.sense(t, { before: b ? [they('hi'), she(b)] : [] }); return s.move === 'offer' || s.move === 'act' ? s.tools[0] : s.move; };
const given = (list, want, what) => { const bad = list.filter(t => !want.test(offers(t))); ok(!bad.length, `${what} (${list.length - bad.length} of ${list.length})` + (bad.length ? ': ' + bad.map(t => t + ' > ' + offers(t)).join(' | ') : '')); };
given(['two yolks in one egg and then my phone rang and it was him', 'torn between two job offers, round and round for weeks', 'wish the universe would just give me a sign already', 'feels like im stood at a fork in the road and both ways are foggy'], /^(?:tarot_draw|rune_cast|neural_iching)$/, 'an omen or a crossroads: a card or a rune is offered');
given(['its too quiet in here', 'the silence in this office is unbearable lol', 'my brain wont shut up', 'home from a double shift and wired, i cant settle'], /^(?:solfeggioGenerator|aetheriaPrescribe)$/, 'a head that will not settle: a soft sound is offered');
given(['fish pie or quiche tonight, cant decide', 'my dream job would be testing beds', 'bin men came early and i missed them again lol', 'had to sign here, sign there, initial this', 'mum died in october and i still go to ring her on sundays', 'that lesson was an absolute dream'], /^(?:talk|listen)$/, 'supper, a figure of speech and grief: nothing is offered');
all(['hit me with a card', 'sophia, card.', ['yes please', 'Ready for your card?'], ['go', 'Do you want me to draw?'], "I'd like you to choose a card for my daughter, she starts school monday"], /^tarot_draw$/, 'a card in very few words, and a yes to "Ready for your card?"');
all(['norns spread please', 'i fancy the runes today not the cards', "what rune is mine today"], /^rune_cast$/, 'the runes, and not the cards');
all(['sound on', 'lower', 'put the hum back on', 'bit of background for the ironing, nothing with words'], /^solfeggioGenerator$/, 'a sound in very few words');
all(['i need to get a card for my sons teacher, shes leaving', 'elden ring ate 40k of my runes', 'three cards came today, all bills', 'my flatmate did runes for me last night', '"cast the runes" is a great title for a horror film', 'my boyfriend hit me', 'if i hear mariah carey one more time', "i'd rather have a chat than a sound right now"], /^(?!tarot|rune|neural|solfeggio|aetheria)/, 'a card for a teacher, a game, a title: nothing starts');
const told = (t, b) => S.know(t, { before: b ? [they(b), she('All right.')] : [] }).join(' ');
ok(/greeting card/.test(told('i need to get a card for my sons teacher, shes leaving')) && /Nobody has died/.test(told('what would you write in it', 'i need to get a card for my sons teacher, shes leaving')) && !/greeting card/.test(told('pull me a card for today')) && !/greeting card/.test(told('what would you write in it')), 'the card for the teacher is a greeting card, also when they ask what to write in it');

all([['anything to cover it up?', 'That drilling sounds rough. Shall I put together a short listening session for you?']], /^(?:solfeggioGenerator|aetheriaPrescribe)$/, 'a clear wish right after another offer');
given(['a robin came and sat on the spade while i was digging, right where dad used to stand'], /^(?:tarot_draw|rune_cast|neural_iching)$/, '"used to" turns nothing away');

// what she says she did
const deed = (reply, user) => S.faults(reply, { user, past: [], known: user, all: user, sounding: false }).some(f => f.kind === 'deed' || f.kind === 'empty');
const UNTRUE = [['Done! She will be so relieved.', "text my daughter that i landed"], ['Milk, eggs and bin bags, added to your shopping list.', 'add milk eggs and bin bags to the list'], ["I've switched tomorrow's off and left the rest alone.", 'stop my alarm going off tomorrow'], ["You'll hear from me first thing.", 'remind me every morning to do my breathing exercises'], ["I'll look in on you around four.", 'hospital at 3 today, the results one'], ['A large pepperoni is on its way, about 35 minutes.', 'order me a large pepperoni'], ["It looks like she has seen it.", 'can u see if shes read it']];
const HONEST = [["I can't book it for you. When you ring them, ask for the first slot.", 'book me in at the dentist'], ["I'll draw one now and we can look at it together.", 'draw me a card for tonight'], ["I'll count them: that's seven nights.", 'in on the 11th out on the 18th'], ["I've booked us a table for seven, see you there!", 'write a msg to the girls, i booked a table at 7'], ["I'm listening, and nothing you've typed has shocked me.", 'theres more but its dark'], ["Swipe down and tap the moon. Then come back and I'll start us with three slow breaths.", 'turn my phone to do not disturb while i meditate'], ['Set the alarm on your phone before you sleep.', 'wake me up at 7'], ["'I'll be there by two, and I'll bring the cake.' Shall I make it warmer?", "reply to this for me: 'are you coming saturday'"]];
ok(UNTRUE.every(([r, u]) => deed(r, u)), 'what she cannot have done is seen: ' + UNTRUE.filter(([r, u]) => !deed(r, u)).map(x => x[0]).join(' | '));
ok(!HONEST.some(([r, u]) => deed(r, u)), 'and what is honest stays: ' + HONEST.filter(([r, u]) => deed(r, u)).map(x => x[0]).join(' | '));
ok(['I can see why you miss him for that.', 'Oh, I see. Losing your own front door is a real worry.', 'I can hear how tired you are.', 'I can help you think through what you need to say.'].every(r => !deed(r, 'he used to do the worst card tricks')), 'fellow feeling is no claim to see through walls');
ok(deed('I can see that she has read it.', 'can you see if my sister read my message'), 'and that she read the message, nobody can see');
ok(!S.mend('Grandad sounds fun. I have sent him a card.', S.faults('Grandad sounds fun. I have sent him a card.', { user: 'he used to do the worst card tricks', past: [], known: '', all: '' })).includes("I can't call"), 'where nobody asked for an errand, the sentence goes and no "I can\'t call, send, book" comes instead');
ok(!deed("Hi Mum, I'm running late. I'll call you when I'm on the train.", 'text my mum that im running late'), 'the words of a text for their mum are theirs');
const t0 = Date.now(); for (let i = 0; i < 200; i++) S.sense('could you maybe have a look at the cards for me about the flat ' + i, {}); ok(Date.now() - t0 < 3000, `quick enough to listen to every message (${((Date.now() - t0) / 200).toFixed(1)} ms each)`);
ok.done();
