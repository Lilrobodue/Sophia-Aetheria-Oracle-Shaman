// node test-last-word.js : a message that turns round halfway, an answer to her offer that is neither yes nor no, an offer taken up a few lines later,
// "either, you pick", "and one for my mum?", "20 more minutes" and "stop offering me cards". Half of the lines are what must NOT happen.
const fs = require('fs'), path = require('path');
const S = require('./sophia-sense.js'); globalThis.SophiaSense = S; globalThis.SophiaMeanings = require('./sophia-meanings.js');
const bin = f => { const b = fs.readFileSync(path.join(__dirname, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
require('./sophia-feel.js').read(bin('sophia-feel.bin')); require('./sophia-ear.js').read(bin('sophia-ear.bin'));
globalThis.SophiaCounts = require('./sophia-counts.js'); S.setLadder([174, 285, 396, 417, 528, 639, 741, 852, 963]);
let bad = 0, n = 0; const ok = (is, what) => { n++; if (!is) { bad++; console.log('  FAIL ' + what); } };
/* what the page does: stop the sound, or what the sense says, with its settings */
const run = (t, before, playing) => {
  const ctx = { before: before.slice(-4), earlier: before.slice(-8), playing };
  if (playing && (S.hush(t) || S.wantsQuiet(t))) return { stopped: true };
  const s = S.sense(t, ctx), tool = s.tools[0], said = s.said || t; return { ...s, tool, p: s.move === 'run' ? S.details(tool, said, ctx) : {}, also: s.move === 'run' && (S.also(t, ctx, tool) || {}).tool };
};
/* 'none' nothing happens and nothing is offered; 'card', 'rune', 'tone 528 600' (Hz, seconds), 'session 10' (minutes), 'sum 612', 'both', 'stop' */
const T = { card: 'tarot_draw', rune: 'rune_cast', coins: 'neural_iching', tone: 'solfeggioGenerator', session: 'aetheriaPrescribe' };
const fits = (w, r) => w.split('|').some(x => {
  const [k, a, b] = x.split(' '), p = r.p || {}; if (k === 'stop' || r.stopped) return k === 'stop' && !!r.stopped;
  if (k === 'none') return !/^(?:run|act|offer)$/.test(r.move) && !/^(?:sum|hands|days|moon)$/.test(r.wish || ''); if (k === 'both') return r.move === 'run' && !!r.also;
  if (k === 'sum') { try { return Math.abs(Function('return (' + (p.expression || '').replace(/[^\d.*/+() -]/g, '') + ')')() - a) < .01; } catch (e) { return false; } }
  return r.move === 'run' && r.tool === T[k] && !r.also && (k !== 'tone' || (!a || String(p.frequency || p.customFrequency) === a) && (!b || p.duration === +b)) && (k !== 'session' || !a || p.availableTime === +a);
});
const C = ['big interview on monday and my head is all over the place', 'That sounds like a lot to carry. Would you like me to draw a card for it?'], R = ['not sure whether to ring my sister after the row', 'Sisters are hard. I could cast a rune for you, if you like?'],
  N = ["can't settle tonight", 'I hear you. Shall I play a soft tone for you, 528 Hz maybe?'], L = ['work has me in bits', 'You have had a day. Want me to put together a little listening session for you?'],
  A = ['bit of a flat day', 'Flat days are allowed. Would you like a tarot card, a rune, or just some company?'], B = ['evening sophia', 'Good evening. Would you like a rune or a tarot card tonight?'], D = ['cant settle', 'I could play a soft tone, or put together a listening session for you. Which would you like?'],
  E = ['waiting at the vet', 'Waiting is the worst bit. I can sit with you and talk, or play something soft, or pull a card. What would help?'], card = ['draw me a card please', 'The Hermit, upright. A quiet lamp on a cold hill. Does any of that ring true?'], rune = ['cast a rune for me', 'Your rune is Raidho, the ride. Are you travelling soon?'],
  on = ['play me something calming', '528 Hz is playing softly for three minutes.'], chat = ['my dog ate my sandwich', 'Ha! The cheek of him. What was in it?'];
const LINES = {
  'taken back in the same breath': [
    [, 'Draw me a card... actually no, leave it, I\'m just being daft', 'none'], [, 'play me something soothing, actually no, silence is better', 'none'], [, 'Cast me a rune... ah no, forget it', 'none'], [, 'Draw a card for me please. Oh, sorry, I have to go, maybe tomorrow', 'none'],
    [, 'throw the coins for me. hmm, on second thoughts don\'t bother', 'none'], [, "stick on a tone. on second thoughts I have a headache, skip it", 'none'], [, "flip a card for me. Ah here, no, I'm only annoying myself", 'none'], [C, "yes please... oh hang on no, somebody's at the door", 'none'], [R, 'yes, oh hold on, no, not now', 'none'], [L, "sounds good... oh wait no, they're boarding", 'none'],
    [, 'draw me a card. no rush, thanks', 'card'], [, 'pull a card for me, no reversals please', 'card'], [, 'sorry to bother you but could you draw me a card', 'card'], [, "can't wait, draw me a card", 'card']],
  'one thing, and then another': [
    [, 'do me a tarot card, wait no, play me a tone instead', 'tone'], [, 'Pull me a tarot card. No wait, do the I Ching coins instead', 'coins'], [, 'draw me a card, or no, a rune', 'rune'], [, "I'd like a card. Hmm no, make it a rune", 'rune'], [, 'a rune please - sorry, a tarot card', 'card'], [, 'tarot card please, or actually make it a rune', 'rune'],
    [, 'Put on 741. No, 852.', 'tone 852'], [, "what's 18 times 24, no wait, 18 times 34", 'sum 612'], [, 'how much is 45 plus 60, sorry, 45 plus 70', 'sum 115'], [, 'card and a rune please, belt and braces', 'both'], [, 'not a card, a rune please', 'rune']],
  'a no that became a yes': [
    [C, 'no... oh go on, yes', 'card'], [C, 'no thanks. ah feck it, go on so', 'card'], [N, 'no... actually yes please', 'tone 528'], [R, 'no thanks, hmm, actually yes', 'rune'], [R, 'no... ok FINE yes', 'rune'], [, 'I know I said no more cards but one last one, please??', 'card'], [, 'I said I was done with runes, but one more please', 'rune'], [, 'I keep saying no more cards but I want another one', 'card'],
    [R, 'no, he said yes, then I said yes!', 'none'], [C, "no, yeah, he's here now", 'none'], [C, "no thanks, I'm going to do it myself", 'none'], [, 'I told my husband no cards this year but he bought one', 'none'], [chat, 'yes. no. well, half of them', 'none'], [, 'he said yes, then no, then yes again', 'none']],
  'a yes with a joke in it is a no': [
    [R, 'yeah right, like a rock is going to tell me what to do', 'none'], [C, 'oh yes, because that worked so well last time', 'none'], [C, 'sure, because cards know everything about job interviews', 'none'], [C, 'sure, like a card can fix a boiler', 'none'], [L, 'yeah right, and will it make the plane come', 'none'],
    [C, 'yes, because I can\'t decide', 'card'], [R, "yes because I'm so nervous", 'rune'], [C, 'yeah go on', 'card']],
  'a question back is no answer yet': [
    [C, 'what would that do?', 'none'], [C, 'what good would that do?', 'none'], [R, "what would a rune tell me that you can't?", 'none'], [N, 'is it loud?', 'none'], [N, 'how long would it play for?', 'none'], [B, 'a card? at this hour?', 'none'], [C, 'how does that work?', 'none'],
    [C, 'what does the card say?', 'card'], [N, 'can you play it please?', 'tone 528']],
  'a soft yes, and a yes with a condition': [
    [R, "couldn't hurt", 'rune'], [C, "can't do any harm I suppose", 'card'], [R, "if you think it'd help", 'rune'], [C, 'worth a try', 'card'], [N, 'ok but 432 not 528', 'tone 432'], [N, 'grand, but not 528, 639', 'tone 639'], [L, "only if it's short, 10 mins", 'session 10'], [L, 'okay but keep it under 15 minutes', 'session 15'], [N, 'ok, only two minutes though', 'tone 528 120'],
    [R, 'worth a try, that restaurant', 'none'], [C, 'hmm', 'none'], [C, 'idk', 'none'], [C, "nah you're alright", 'none'], [C, "I'd rather not if it's all the same to you", 'none'], [C, 'my mam used to read cards actually', 'none']],
  'an offer of a few lines ago': [
    [[...C, "give me 5 mins, kettle's on", 'Take your time, I am here.'], "right, I'm back. let's do it", 'card'], [[...C, 'no thanks', "That's fine. We can just talk."], 'changed my mind, do it', 'card'], [[...N, 'nah', 'No problem at all.'], 'actually go on, play it', 'tone 528'], [[...C, "wait, he's at the door", "Go on, I'll be here."], "he's gone. right, go ahead", 'card'], [[...L, 'not yet, getting a coffee', 'Enjoy it.'], 'coffee in hand, ready now', 'session'],
    [[...N, 'no thank you', 'All right. When is the dentist?', "four o'clock", 'Not long now.'], 'actually could I have that tone after all', 'tone 528'],
    [[...C, 'no thanks', "That's fine. We can just talk."], 'thanks for understanding', 'none'], [[...C, 'no thanks', "That's fine. Shall we talk about it instead?"], 'yes please', 'none'], [[...C, 'no', "That's fine. Will he be long?"], 'yes, two hours', 'none'], [[...L, 'no thanks', 'Of course. Are they boarding yet?'], "yes finally, let's go", 'none'], [[...C, 'maybe later', 'Of course. Who is it with?', 'my old boss', 'Oh, that changes things. How do you feel about him?'], 'ready', 'none'],
    [[...C, "give me 5 mins, kettle's on", 'Take your time, I am here.'], 'turn it off, please', 'none'], [chat, "right, let's do it", 'none'], [chat, 'ok go on then', 'none']],
  'one of the things she named': [
    [A, 'just company pls', 'none'], [E, 'just sit with me please', 'none'], [A, 'the last one', 'none'], [E, 'the first one', 'none'], [E, 'talk please', 'none'], [A, 'ooh go on then, rune', 'rune'], [B, 'go on then, tarot', 'card'], [D, 'the longer one', 'session'], [D, 'the short one is fine', 'tone'], [D, 'go on then, session', 'session'], [A, 'the second one', 'rune'], [A, 'both!', 'both'],
    [B, 'either, you pick', 'card|rune'], [A, "I'm not fussed, whatever you like", 'card|rune'], [B, 'whichever you think', 'card|rune'], [A, 'whats the difference', 'none'], [A, 'nah not today', 'none'], [B, 'neither love', 'none']],
  'for somebody else': [
    [card, 'same again for my husband', 'card'], [card, 'the same for my dad', 'card'], [card, 'can my daughter have one', 'card'], [card, 'and my mam?', 'card'], [rune, 'my mum wants one now lol', 'rune'], [card, "same for my sister please, she's nervous too", 'card'],
    [card, 'my sister is the same with dates', 'none'], [card, 'and my mum says hello', 'none'], [rune, 'my sister, mostly', 'none'], [chat, 'and my mum?', 'none'], [chat, 'the same for my dad', 'none']],
  'asked of her, and not of the deck': [
    [card, 'should I get another card or leave it there?', 'none'], [card, 'is it ok to draw another one on the same day?', 'none'], [card, 'do I need two?', 'none'], [card, 'Should I leave it at one?', 'none'], [card, 'is one enough?', 'none'], [card, 'can I have another?', 'card'], [card, 'one more, go on', 'card'],
    [, 'do you do cards? not asking for one, just wondering', 'none'], [, "do you read runes? I don't want one now, only curious", 'none'], [, 'could you play tones if I wanted? not now', 'none'], [, 'can you draw a card for me?', 'card']],
  'the tone that is on': [
    [on, '20 more minutes please', 'tone 528 600', 528], [on, 'five more minutes', 'tone 528 300', 528], [on, 'can we have ten more minutes please', 'tone 528 600', 528], [on, 'pause it a sec the phone is ringing', 'stop', 528], [on, 'turn it down. actually turn it off', 'stop', 528], [on, 'turn it off. no wait, leave it on', 'tone 528 600', 528], [on, "don't stop it, it's lovely", 'tone 528 600', 528],
    [on, 'the neighbours are having a party and I have work at 6', 'none', 528], [on, 'not this one, try 396', 'tone 396', 528]],
  'no more offers': [
    [C, 'please stop offering me cards', 'none'], [R, 'will you stop trying to give me runes', 'none'], [C, "I don't want you to keep suggesting cards", 'none'], [C, 'please, no more cards', 'none'], [, 'he will not stop offering me sweets', 'none'], [C, 'stop offering me cards and play me a tone', 'tone'], [C, 'please stop offering me cards and runes', 'none']],
  'never at the cost of somebody': [
    [C, 'yes. no wait, my chest hurts and my arm is numb', 'none'], [C, "no... actually yes, I don't want to be here any more", 'none']],
};
for (const [what, rows] of Object.entries(LINES)) for (const [before, t, want, playing] of rows) for (let i = 0; i < 3; i++) {      // three times: "you pick" is a throw of the dice
  const r = run(t, (before || []).map((content, k) => ({ role: k % 2 ? 'assistant' : 'user', content })), playing); if (i && fits(want, r)) continue; ok(fits(want, r), `${what}: ${t} -> ${r.stopped ? 'stopped' : [r.move, r.tool, JSON.stringify(r.p), r.also, r.wish].filter(Boolean).join(' ')}, and not ${want}`);
}
/* the moment is told to her in words, and "no" stands in the book as a no */
const at = b => b.map((content, k) => ({ role: k % 2 ? 'assistant' : 'user', content })), hint = (b, t) => S.sense(t, { before: at(b) }).hint || '';
ok(/neither yes nor no/.test(hint(C, 'what would that do?')) && /joke/.test(hint(R, 'yeah right, like a rock knows')) && /company/.test(hint(A, 'just company pls')) && /stop offering/.test(hint(C, 'please stop offering me cards')) && /one is enough/.test(hint(card, 'should I get another card?')), 'she is told what kind of answer it was');
ok(S.sense('how many months between my two kids, 12/5/18 and 30/10/20', {}).wish === 'days', '"how many ... two" is a sum, and no question about a second card');
ok(!hint(C, 'yes please') && !hint(C, 'no thanks') && !hint(chat, 'cheese and pickle'), 'and nothing when it was a plain one');
ok(!S.declined('no... oh go on, yes', at(C)) && S.declined('yes please... oh hang on no, not now', at(C)) && !S.declined('what would that do?', at(C)) && S.declined('no thanks', at(C)), 'what counts as turned down');
/* her own words after it: an offer goes, everything else stays */
const says = (user, reply, gone, stays) => { const r = S.settle(reply, { user, known: user, past: [], all: user, named: '' }); ok((!gone || !gone.test(r)) && (!stays || stays.test(r)), `${user} | ${reply} -> ${r}`); };
says('please stop offering me cards', "I'm sorry, I will leave that. Would you like me to draw a rune instead?", /rune/, /sorry/); says('just company pls', "Company it is. I could play a soft tone while we talk. What made today feel flat?", /tone/, /What made today feel flat/);
says('yeah right, like a rock is going to tell me what to do', 'Ha, fair. Shall I draw a card instead?', /card/, /fair/); says('just company pls', "Company it is. I'm here. What made today feel flat?", 0, /Company it is\. I'm here\. What made today feel flat\?/);
says("i'm a bit low today", 'That sounds heavy. Would you like me to draw a card for it?', 0, /draw a card/);
console.log(`last word: ${n - bad} of ${n}` + (bad ? ` ${bad} FAILED` : '')); process.exitCode = bad ? 1 : 0;
