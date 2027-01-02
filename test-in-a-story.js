// node test-in-a-story.js : what sits in the middle of a long message, and the small moments where a friend would offer something, or had better not.
// "Could you turn that off now please, love?" between the neighbour and her dog; a fourteen that is people and no pitch; a recipe card; "I need to tell my boss".
// Every group has the lines that went wrong in a trial and some that only look like them.
const fs = require('fs'), path = require('path');
const S = require('./sophia-sense.js'); globalThis.SophiaSense = S; globalThis.SophiaMeanings = require('./sophia-meanings.js');
const bin = f => { const b = fs.readFileSync(path.join(__dirname, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
require('./sophia-feel.js').read(bin('sophia-feel.bin')); require('./sophia-ear.js').read(bin('sophia-ear.bin'));
globalThis.SophiaCounts = require('./sophia-counts.js'); S.setLadder([174, 285, 396, 417, 528, 639, 741, 852, 963]);
let bad = 0, n = 0; const ok = (is, what) => { n++; if (!is) { bad++; console.log('  FAIL ' + what); } };
const TONE = 'solfeggioGenerator', SESSION = 'aetheriaPrescribe', CARD = 'tarot_draw', RUNE = 'rune_cast', COINS = 'neural_iching';
const lines = before => before.map((content, i) => ({ role: i % 2 ? 'assistant' : 'user', content }));
/* what she does with the sound that is playing: the page asks in this order */
const order = t => { if (S.hush(t) || S.wantsQuiet(t)) return 'STOP'; const l = S.loudness(t); return l > 0 ? 'LOUDER' : l < 0 ? 'SOFTER' : 'GO ON'; };
/* and what she does with a message */
const hear = (t, { before = [] } = {}) => {
  const ctx = { before: lines(before) }, s = S.sense(t, ctx), tool = s.tools[0], p = tool ? S.details(tool, s.said || t, ctx) || {} : {};
  if (s.question !== undefined && 'question' in p) p.question = s.question;
  return { ...s, tool, p };
};
/* the words a group uses for what it wants */
const WANT = {
  nothing: r => /^(?:talk|listen)$/.test(r.move) && !r.tools.length,
  listen: r => r.move === 'listen' && !r.tools.length,
  'no card': r => !/^(?:tarot_draw|rune_cast|neural_iching|hexagram_lookup)$/.test(r.tool || '') || r.move === 'talk',
  tone: (r, hz, long) => r.move === 'run' && r.tool === TONE && (hz === 'any' ? !r.p.customFrequency : (+r.p.frequency || +r.p.customFrequency) === +hz) && (!long || r.p.duration === +long),
  session: (r, min) => r.move === 'run' && r.tool === SESSION && (!min || r.p.availableTime === +min),
  card: (r, ...q) => r.move === 'run' && r.tool === CARD && asked(r, q), rune: (r, ...q) => r.move === 'run' && r.tool === RUNE && asked(r, q), coins: (r, ...q) => r.move === 'run' && r.tool === COINS && asked(r, q),
  'offer tone': r => r.move === 'offer' && (r.tool === TONE || r.tool === SESSION) && !r.p.customFrequency,
  'offer card': r => r.move === 'offer' && /^(?:tarot_draw|rune_cast|neural_iching)$/.test(r.tool),
  invite: r => /^(?:act|offer)$/.test(r.move) && /^(?:tarot_draw|rune_cast)$/.test(r.tool),
  errand: r => r.wish === 'hands', 'no errand': r => r.wish !== 'hands' && r.move !== 'run',
};
const asked = (r, q) => q[0] === 'plain' ? !r.p.question : q[0] === 'about' ? new RegExp(q.slice(1).join(' ')).test(r.p.question || '') : true;
const wanted = (w, r) => WANT[w] ? WANT[w](r) : WANT[w.split(' ')[0]](r, ...w.split(' ').slice(1));

const GROUPS = [
  ["the sound, in the middle of a story", [
    ["STOP", "Thank you, that was nice for the first ten minutes and I did feel my shoulders come down a bit. My neighbour has just knocked though, she's locked herself out and she's going to sit with me till her lad gets back with the spare key, and she's brought the dog with her and the dog does not like it at all. Could you turn that off now please love? I'll come back to you later on tonight.", {playing: 528}],
    ["STOP", "Sophia you have been an angel this evening, truly, I don't know what I would have done with myself. I rang my brother in the end, like you said, and we talked for an hour and he is coming on Sunday with the kids and we're going to go through the boxes together. I'm going to go up to bed now while I still feel like this. So you can switch the sound off. Night night, God bless, and thank you.", {playing: 528}],
    ["STOP", "That was really lovely, I didn't think I'd like it and I did. I've got to get on now though, the kids will be back from their dad's any minute and the tea isn't even started and there's a wet towel on every door in the house. Would you mind stopping the sound now? I'll come back after they're asleep and tell you how it went.", {playing: 528}],
    ["STOP", "Well that did the trick, I nearly nodded off in the chair with my glasses on and a biscuit in my hand. My daughter's just pulled up outside and she'll think I have gone peculiar if she hears it. She worries about me as it is since her father went. Would you be a dear and turn it off? I'll speak to you again in the morning after my porridge.", {playing: 528}],
    ["STOP", "Lovely. I got the whole kitchen floor done to that and I even moved the fridge, and you don't want to know what I found under there. I'm going to put my feet up with the crossword now. Turn it off please, and then I want to hear what you think about fourteen down, because I've been stuck on it since breakfast and my husband is no help.", {playing: 528}],
    ["SOFTER", "Oh this is gorgeous, I can feel it in the table. I'm doing my jigsaw, it's a thousand pieces and nine hundred of them are sky. My head is a little bit tender today though after the New Year, we had the neighbours round and somebody brought a bottle of something blue. Could you turn it down a touch for me? Just so that it sits behind things.", {playing: 417}],
    ["SOFTER", "I'm enjoying this while I do the ironing, I've got through six shirts and a duvet cover which is more than I managed all of last week. The baby has just gone down in the next room though and the walls in this place are like paper, you can hear the man next door sneeze. Could you bring it down a bit, not off, just a bit quieter so I don't wake her?", {playing: 417}],
    ["SOFTER", "The little one has dropped off on the sofa at last with her hand in the crisps, and I don't dare move. This is helping me too, I must say, I've not looked at my work emails for an hour which is a record. Can you make it a little quieter please? If she wakes up now we'll be up till midnight and I've got the in-laws at ten.", {playing: 417}],
    ["LOUDER", "I've got my dad here with me this evening, he's eighty four and he's very interested in this, he used to mend radios in the navy and he wants to know how you're doing it. He's got his good hearing aid in but he says he can only just make it out over the boiler. Can you make it a bit louder for him? He's leaning right into the tablet, bless him.", {playing: 417}],
    ["LOUDER", "The washing machine has gone into its spin and it sounds like a helicopter is landing in the kitchen, so I've lost you completely. I was just getting into it as well. I've got my feet in a bowl of hot water and I'm not getting up for anybody. Could you turn the sound up a bit till it's finished? It's only got about six minutes left to run.", {playing: 417}],
    ["STOP", "Right, that's the washing on the line and the beds changed, and I did it all to your little hum. I've to fetch the grandchildren from swimming at four. Could you turn off the sound please, petal? They'll be starving and I've nothing in but eggs.", {playing: 417}],
    ["STOP", "hey so this was nice but my bf is trying to sleep and hes giving me the look from under the duvet. can you stop it pls. tell me goodnight though, i had a weird day and i could use one from somebody", {playing: 528}],
    ["STOP", "I lay on the floor like you said and I think I actually fell asleep, there's a line down my face from the rug. Please turn that off now. I need to go and see if the chicken has burned.", {playing: 174}],
    ["STOP", "It was good for a while, then my ears got tired. I'm fifty nine and I played drums for thirty of those years so there isn't much left in there. Will you switch that off for me? I'd sooner have the rain on the roof.", {playing: 963}],
    ["GO ON", "My husband always turned everything off at the wall before we went on holiday, the telly, the toaster, even the clock. I still do it. I did it this morning and then I remembered that we weren't going anywhere. This is a nice sound.", {playing: 528}],
    ["GO ON", "I can't switch off tonight, my head's going like a mill. I've been through the whole meeting four times and I still think I should have said something. Let it play on a bit, it's the only calm thing in this flat.", {playing: 396}],
    ["GO ON", "She asked me could I stop seeing him, just like that, over the soup. I didn't know what to say. I've been sitting in the car with this on since then, and I can see her in the kitchen window.", {playing: 396}],
    ["SOFTER", "I'm on the late bus with one earbud in and there's a man asleep on my shoulder, a total stranger, and I haven't the heart to move. Could you lower the volume a little? I'd like to hear my stop when it comes.", {playing: 528}],
    ["LOUDER", "My hearing's not what it was, love, and the clock in here ticks like a horse. I can tell there's something playing but only just. Would you turn it up a little for me? That's it, I'll put my feet up.", {playing: 396}],
    ["GO ON", "My son turned up at the door at midnight with a bag and no explanation. I made him toast. We sat there and neither of us said anything and it was the nicest hour I've had with him in years.", {playing: 396}],
    ["STOP", "The bread's just come out and the whole flat smells of it, and there's someone at the door with a parcel for next door again. Can you cut the sound for now? I'll tell you about the parcel later, it's ticking.", {playing: 528}],
    ["STOP", "ok so we got to the bit where everyone in the yoga room was asleep and one guy snored so loud we all lost it lol. anyway class is done, kill the tone please, thanks for that, they loved it", {playing: 174}],
    ["STOP", "I was going to let it run but my tinnitus is joining in now and it's like two people arguing in a stairwell. Please stop playing it. It isn't your fault, it was lovely at first.", {playing: 852}],
    ["GO ON", "The doctor told me to stop drinking and I did, eleven days now, and nobody tells you how long the evenings are without it. I've cleaned every cupboard. I put your sound on and sit here with a cup of tea.", {playing: 396}],
    ["GO ON", "My upstairs neighbour finally turned the music off at two in the morning, and then I couldn't sleep for the quiet. Funny how that goes. I've got a big day on Thursday and I'm already tired of it.", {playing: 417}],
    ["SOFTER", "I'm writing thank-you notes at the kitchen table, forty of them, and my hand's about to drop off. Could you bring that down a little, it's getting on top of my thoughts. Who even invented thank-you notes?", {playing: 639}],
    ["LOUDER", "We're all in the garden now and the kids have the sprinkler on and it's chaos in the nicest way. Can you make the sound a bit louder so we can hear it from the table? Nan says hello by the way.", {playing: 528}],
    ["GO ON", "They turned down my application again, third time this year, same letter with a different date on it. I don't know why I open them. The sound is nice though, I had forgotten it was on.", {playing: 396}],
    ["GO ON", "Volume two of my grandad's diaries turned up in the loft, all in pencil, and it's mostly about leeks. I've been reading it aloud to the dog. He's a good listener. How do you even win a leek competition?", {playing: 396}],
  ]],
  ["a number in a story is no pitch", [
    ["tone 528", "Hello dear, I am seventy-eight and my granddaughter put this on my tablet, so forgive me if I do it wrong. She tells me there is a sound at 528 that she listens to when she does her studying and that she finds it very pleasant. I was a piano teacher for forty years so I am curious what it is like to my old ears. Would it be too much trouble to let me hear it?"],
    ["tone any 300", "There are 14 of us in this house over the holidays and one bathroom, and I've come and hidden in the box room with the coats. I can hear at least three arguments and a recorder. It's my own fault for having the biggest house. Would you play me a sound for a little while, something gentle, until somebody notices I'm gone? I give it five minutes at the outside."],
    ["tone 639", "Our number 42 bus never came so I walked home in the rain with two bags of shopping, and one of them split, and I chased an onion down a hill. It's all quite funny now that I'm dry. I've lit a candle and I've got the good blanket. Would you play the 639 one for me while I eat my soup? I liked that one the last time."],
    ["offer tone", "driving test at 10 tomorrow, my stomach is in knots"],
    ["offer tone", "my stomach is in knots, court hearing at 11 tomorrow"],
    ["offer tone", "exam at 10, butterflies in my tummy"],
    ["tone any", "I've 31 reports to write before Friday and I've done 2. Play me a tone to work to, will you?"],
    ["tone 741", "my friend who is 24 says 741 clears her head, can i hear that one"],
    ["tone any", "It's 22 degrees in here and the neighbours are at number 90 on the dial. Can you play something steady?"],
    ["tone 528 300", "I'm 41 today! Play me 528 for five minutes, my birthday treat"],
    ["tone 256", "The old tuning fork says 256 on it. Can you play that note for me?"],
    ["tone 600", "Could you play me a 600 hz tone"],
    ["tone 852", "id like to hear 852 please"],
    ["offer tone", "flight at 10, butterflies like you wouldn't believe"],
    ["tone any", "There's 14 of us in a flat on the 9th floor and the lift's been out for 3 weeks. Could you play something nice while I climb?"],
    ["tone 396", "My mum's 63 and she sleeps well with 396, could you play that for her? She's here next to me with the cat."],
    ["tone any", "I ran 10k this morning in 58 minutes, my best ever at 44 years old. Play me a low tone for the legs?"],
    ["tone any 120", "I've got my break now, it ends at 11:15, and there are 6 people in the kitchen. Play me a tone for two minutes please."],
    ["tone 528 600", "After 12 hours on the ward and bed 7 calling all night, can you play 528 for ten minutes?"],
  ]],
  ["the length is the one in the sentence with the wish", [
    ["session 25", "I have about half an hour before my mother in law arrives for the whole weekend and I know already I will be tense by the time she puts her bag down. She is not a bad person, she just comments on everything, the curtains, the rice, my hair. I want to go into it in a good mood for once. Could you put together a listening session for me, something like twenty five minutes, that gets me settled?"],
    ["session 15", "I've got three kids under six and the only time I have to myself is when the baby naps, which is forty minutes if I am lucky and ten if the bin men come. Today I've decided I am not doing the dishes in it. I'm going to lie down on the floor like a starfish. Can you make me a fifteen minute listening session for that, something to rest to? If it stops early it stops early."],
    ["session 20", "I run a small pottery class on Saturday evenings for people who have had strokes, there are five of them and they are the funniest people I know. Last week we had the radio on and the news came on and everything went flat. I'd like something better in the room this time. We have them for two hours with a tea break in the middle. Could you put a session together for the first 20 minutes, while they're getting their hands in the clay?"],
    ["session 40", "Namaste ma'am, I am preparing for my UPSC examination from last two years and now only few months are remaining. I am sitting ten hours daily in library and after evening my brain is not taking anything in, I read one page four times only. My roommate said that some music with special frequencies is there on your side. Kindly prepare one session for me of 40 minutes which I can put in my earphones while I am revising the notes."],
    ["tone 174 300", "Hey there! So I'm a yoga teacher out in Tucson and I've got a class of eight ladies coming at ten, and my speaker playlist just died on me because I forgot to renew the subscription, story of my life. We're going to start out lying on the floor for about five minutes, nice and slow. Would you mind putting on something low and steady in the background for that? Nothing fancy, just one long sound would be perfect."],
    ["session 30", "We've got 90 minutes until the guests come. Could you do a 30 minute session for the two of us, we're both wound up?"],
    ["session 12", "I run for 50 minutes every morning and then I'm useless. Make me a 12 minute session for after my run."],
    ["tone any 180", "The pasta takes 11 minutes, so play me a tone for 3 minutes and then I'll go and check it"],
    ["session 25", "The exam is 3 hours long and I have 25 minutes left before I go in, can you make a listening session for that?"],
    ["session 20", "I've been up since 4 and I drove for 3 hours and then sat in a meeting for 2. Can you do me a 20 minute session?"],
    ["session 10", "We waited an hour and a half for the bus in the rain. Could you put a ten minute session together so I can thaw out?"],
    ["session 30", "My shift was 12 hours and my lunch was 5 minutes. I'd like a half hour session please, something slow."],
  ]],
  ["\"that one\" is the one they named before", [
    ["tone 432", "My teacher says orchestras used to tune lower, at 432. Could you play me that one so I can hear it?"],
    ["tone 432", "I'm sixty one and I've just taken up the cello, which my children think is a cry for help. My teacher is a lovely Polish man who sighs a great deal. He was telling me about how orchestras used to tune lower, at 432, and that he prefers it, and then he got quite emotional and we had to have a biscuit. Could you play me that one so I can hear what he's on about?"],
    ["tone 432", "My guitar teacher tunes everything to 432 and swears it's warmer. Would you play me that one so I can hear it?"],
    ["tone 639", "I read that 639 is the one for friends. can you play it for me"],
  ]],
  ["a card made of paper", [
    ["no card", "My nan's recipe cards turned up in the loft yesterday, all stained and lovely, and I want to make her ginger cake for my dad's seventieth. Trouble is it's all in ounces and it says to bake at 325 in the American way because she learnt it in Ohio during the war. My oven only does celsius. What should I set it to? I really don't want to burn this one, dad will cry either way."],
    ["no card", "It's my best friend's leaving do on Friday, she's off to New Zealand for good and I've been asked to do the card that everybody signs. I've known her since we were four. She once bit a dinner lady for me. I've sat here an hour and all I've got is good luck, which is pathetic. Could you help me write four or five lines for the front of it, funny but with a bit of heart at the end?"],
    ["no card", "My son's class are all doing Valentine's cards early this year, don't ask me why, the teacher is very keen, and he has to give one to every single child so nobody is left out. Thirty one of them. He's drawn a shark on every one. He wants a joke to go inside and I'm no good at jokes, ask anyone. Can you give me a shark joke that a seven year old could put in a card?"],
    ["no card", "I lost my bank card somewhere between the chemist and the bus stop and I've been sat here feeling stupid about it for an hour. It's the third one since the summer. My daughter says I'm getting forgetful, in that careful voice, and I know what she's thinking because I thought it about my own mother. Can you tell me what I should do first about the card? I have got the letter from the bank here with me."],
    ["no card", "Can you give me a joke to go inside a Valentine's card for a seven year old?"],
    ["nothing", "I want to put a poem in the leaving card for our caretaker. He's been there since before the building, practically. Can you help me with four lines?"],
    ["nothing", "my library card has expired and they want proof of address, what counts as proof?"],
    ["nothing", "Forgot to get a Valentine's card. Shops are shut. How bad is it if I make one out of a cereal box?"],
    ["nothing", "The Christmas cards came down today and the wall looks so bare. I counted them, sixteen, it used to be fifty."],
    ["card", "I've signed the card for work and eaten the cake. Now pull me a card, a proper one, for the year"],
    ["nothing", "I've to write something in the leaving card for a woman I've worked with for twelve years and barely know. Everyone else has put 'good luck'. What would you put?"],
    ["nothing", "Found my gran's recipe cards in a biscuit tin and the one for scones has a thumbprint of butter on it. I can't bring myself to wash my hands."],
    ["nothing", "My card got declined in the shop with a queue behind me and the lady said take it, love, pay me tomorrow. I cried in the car."],
    ["nothing", "he didnt even get me a valentines card. ten years. ten!!"],
    ["card", "I've just signed 40 wedding invitation cards and my hand is a claw. Now draw me a tarot card, I've earned it."],
    ["card", "the birthday card is posted. can you pull a card for me now, the other kind"],
  ]],
  ["an opinion, a few lines, which of two", [
    ["nothing", "Can I ask you something, and be straight with me. My friend of twenty years forgot my fortieth. Not a text, nothing. I saw her on Instagram that same day at a spa with people from her work. I've not said anything and it's been three weeks now, and every time her name comes up on my phone I get this hot feeling in my chest. Do you think I should bring it up or am I being a big baby about it?"],
    ["nothing", "I need an honest opinion from somebody who isn't in my family. My brother wants to borrow two thousand pounds and he still hasn't paid me back the six hundred from the van. He's got a new baby and he isn't a waster, he's just always a bit unlucky. My wife says absolutely not. I lie there at night thinking about the baby. Should I lend it to him or am I just being soft again?"],
    ["nothing", "I've got to stand up and say something at my brother's sixtieth on Saturday and I'm dreading it, I go bright red from the neck up. He practically raised me after mum went. He taught me to swim by throwing me in, and he also taught me to drive and that was much the same. We don't say soft things in our family. Can you give me a few lines for the start that'll make them laugh?"],
    ["nothing", "cant decide between an iphone and a samsung, which has the better battery"],
    ["nothing", "im torn between the 128gb and the 256gb phone, which is better for photos"],
    ["nothing", "torn between the blue sofa and the grey one, which hides stains better"],
    ["nothing", "I can't decide between oak and laminate flooring, which lasts longer with dogs?"],
    ["nothing", "Can I get your honest opinion. I've been offered a promotion but I'd be managing my best friend and she wanted that job too. She says she's fine about it and she's been weirdly polite for a week. Should I take it?"],
    ["nothing", "Am I being unreasonable? My mother in law let herself in with her own key again and rearranged my kitchen while I was at work. I couldn't find the tin opener. My husband says it's just how she shows love."],
    ["nothing", "cant choose between wool and synthetic for the duvet, which is warmer"],
    ["nothing", "Two laptops, same price, can't decide. Which has more memory for video editing?"],
    ["nothing", "My niece wants me to say a few words at the christening and I hate public speaking. Could you give me two nice lines to finish on?"],
    ["invite", "I can't decide if I should move in with him, I keep changing my mind"],
    ["invite", "stay in London or go home to Mum. i cant make up my mind"],
    ["nothing", "Give me your honest opinion, is it mad to spend 900 on a pram that the baby will be out of in a year?"],
    ["nothing", "Which has the better battery, the old phone I've got or the cheaper new one from the same people?"],
    ["nothing", "I need a few lines for my sister's wedding, something that isn't soppy. She'd hate soppy. Can you write me three?"],
    ["nothing", "am i wrong for not going to my cousins wedding because its a 9 hour drive"],
    ["nothing", "which one cleans better, vinegar or that pink stuff"],
    ["card", "honest answer only: what does the tarot say about me and the new job? draw one"],
  ]],
  ["a story that asks for nothing", [
    ["nothing", "The choir started back tonight and the new conductor wants us to do the Fauré Requiem by Easter, in Latin, with about nine tenors between us and two of those are Geoff. She gave us the note on a pitch pipe and what came back at her was not that note. She shut her eyes for quite a long time. But then right at the end there was one chord, about three seconds, where it all rang together, and nobody moved. That's why I go."],
    ["nothing", "I've got a stone in my shoe of a feeling about this new job. Everybody is nice. The coffee's free. They have a slide, an actual slide, between the floors, and my boss went down it in a suit to show me and I had to clap. But I go home and I can't remember a single thing that I did all day. At the old place I came home filthy and I knew exactly what I'd done. Maybe I'm just being ungrateful."],
    ["nothing", "The choir did the carols at the old people's home and there was one chap who didn't join in at all, he looked at the floor right up until Silent Night. Then he sang every word of it in German. Nobody had any idea. The carer had to go out of the room. I've sung that one a hundred times and I don't think that I'd ever really heard it until then."],
    ["nothing", "Right at the end there was one chord where it all rang together, and nobody moved. That's why I go to choir."],
    ["nothing", "The swimming teacher had them all jump in with their pyjamas on today, to learn what it feels like. Mine came out shaking and laughing and she looked like a wet owl. She's wearing my coat now and eating crisps in the back of the car. I want to remember this one."],
    ["nothing", "Forty of us sang in the station on Sunday, for no reason, just because somebody had asked. People stopped with their suitcases. A man put his bag down and took his hat off. Then the train came and that was that."],
    ["nothing", "We had the last service in the old chapel this morning. Seven of us and the minister. They've sold it for flats. I took a hymn book, I don't think that's stealing, I've been singing out of it since 1961."],
    ["nothing", "Our postman retired today after thirty-one years on the same round. The whole street came out and stood at their gates. He's got a caravan and a bad knee and he waved at every single window like he always did."],
    ["nothing", "The swimming pool smelled like it did when I was nine and for a second I could hear my dad shouting my times from the side. I swam forty lengths. My shoulders will know about it tomorrow."],
    ["nothing", "We had a power cut and ate the ice cream before it melted, all of it, three tubs between two of us, by candlelight. My husband read the ingredients out loud like poetry. I haven't laughed like that in months."],
  ]],
  ["the question put to the card is a real one, or none", [
    ["coins about hold out", "Right, long story. We've been trying to sell the house since March, two buyers pulled out, the third wants eleven thousand off, and my wife has stopped speaking to the estate agent altogether. My old teacher in Taipei always said when you can't see the road, ask the book of changes. I haven't got the coins or the book here any more so could you throw it for me? The question is whether we should hold out or take the offer."],
    ["card plain", "Thing is I don't really believe in any of it, I'm an engineer, I design drainage for a living. But my late wife did, she had a deck wrapped in a silk scarf and she'd do one every Sunday morning with her coffee and read it out to me whether I liked it or not. It's Sunday tomorrow. It'd be our anniversary. I think I'd like to have one read out to me again, if you'd be so kind."],
    ["card plain", "New year, new me, blah blah. I got dumped on the 27th by text, by TEXT, and then my hamster died on the 29th, which would be funny if it was happening to anyone else. My flatmates are all still at their parents' so it's me and a tub of Quality Street with only the coconut ones left. Do me a past present future spread, go on, it can't get any worse can it."],
    ["card plain", "I made soup for eight and three came. The rest had colds or said that they did. It was good soup and I've had it for two days now and I'm sick of the sight of it. Draw me a card, would you, and make it a cheerful one."],
    ["rune plain", "They cut my hours again on the ward, and the new rota came on a Sunday night by text, can you believe that, on a Sunday. I'm on my break now with a bad coffee. Cast me a rune while I've got five minutes."],
    ["card about rent the room", "We've had the spare room empty since our son moved out and I keep the door shut so the cat doesn't sleep on his bed. Pull a card for us. Should we rent the room to a student or leave it as it is?"],
    ["card about house|sell|move", "It's been a long spring with the builders in and the dog off his food and the car making that noise again. Draw me a card, would you? Should we sell the house or stay put another year?"],
    ["card plain", "I've been baking since six and there's flour on the ceiling, I don't know how that happened, and the twins have eaten the decorations off the cake already. Pull me a card, I'm sitting down for the first time today."],
  ]],
  ["they will tell their boss themselves", [
    ["no errand", "I need to tell my boss I'm quitting and I'm bricking it"],
    ["no errand", "I need to tell my parents I'm gay and I'm terrified"],
    ["no errand", "I need to tell my husband I've lost the ring, I feel sick"],
    ["no errand", "I've got to tell my daughter we can't afford the school trip and my heart's breaking"],
    ["no errand", "I need to tell my flatmate she has to move out and I hate confrontation"],
    ["no errand", "I need to tell my nan the truth about the money, bit scared"],
    ["no errand", "I have to tell my brother I can't be his best man and my stomach's churning"],
    ["no errand", "gotta tell her the truth tonight, scared stiff"],
    ["no errand", "I still need to call my dad back, been putting it off for a week"],
    ["no errand", "We need to tell the kids about the divorce"],
    ["errand", "could you call my dad and tell him I'm safe"],
    ["errand", "send my sister a message that I'm running late please"],
    ["no errand", "I need to tell my dad I crashed his car"],
    ["no errand", "I've got to ring my ex tonight about the kids and I keep finding cupboards to clean"],
    ["no errand", "i have to tell my flatmate im moving out"],
    ["errand", "can you text my flatmate that im moving out"],
    ["errand", "I need you to ring the school and say he's poorly"],
  ]],
  ["\"would a session help?\" is an offer", [
    ["session", "yeah go on then", {before: ["head is buzzing after today","That sounds like a loud day. Would a short session help you come down?"]}],
    ["session", "ok go on", {before: ["I had such a loud day at work","Would a short listening session help you wind down?"]}],
    ["session", "yes please", {before: ["I had such a loud day at work","Would a short listening session help you wind down?"]}],
    ["session", "ok then", {before: ["my shoulders are up by my ears","Do you think a short session would help you let them down?"]}],
    ["tone any", "yes", {before: ["cant focus","A quiet tone might help you settle, if you like."]}],
    ["nothing", "not really", {before: ["my shoulders are up by my ears","Would a little session help you let them down?"]}],
    ["session", "please", {before: ["long long day","Could a gentle session do you good tonight?"]}],
    ["offer tone|session", "Would a short session help me settle, do you think?", {before: ["i can't wind down","Would a short session help you come down?"]}],
    ["session", "yeah go on then", {before: ["what a day, head's still going","Would a short session help you come down?"]}],
    ["nothing", "not tonight thanks", {before: ["what a day, head's still going","Would a short session help you come down?"]}],
  ]],
  ["a laptop that buzzes", [
    ["nothing", "my laptop makes this buzzing noise, do i need to replace the fan?"],
    ["nothing", "Laptop keeps making a buzzing noise, do i need a new fan?"],
    ["nothing", "Hoover is making a humming noise, do i need a new belt"],
    ["nothing", "The washing machine makes a grinding noise on spin, is it dying?"],
    ["nothing", "my ear phones keep making a buzzing sound, should i replace them"],
    ["tone any", "my neighbour's pump hums all night, could you play something soft over it"],
    ["nothing", "My fridge has started buzzing at night, is it about to die or can I ignore it?"],
    ["nothing", "the boiler keeps making a clicking noise, do i need to call someone"],
    ["nothing", "There's a whining noise from the car whenever I turn left, is that serious?"],
    ["tone any", "The fridge is buzzing and it's driving me mad, can you play something to drown it out?"],
  ]],
  ["a nightmare of a day", [
    ["nothing", "In the middle of cooking, three pans on the go, nightmare!"],
    ["nothing", "Nightmare of a day, printer broke and I missed the bus"],
    ["nothing", "Nightmare of a morning, kid was sick in the car and I was late"],
    ["nothing", "School run in the snow, absolute nightmare"],
    ["nothing", "Nightmare of a shift, two off sick and the lift broke"],
    ["offer card|invite|nothing", "I had a nightmare that I was late for my own wedding"],
    ["nothing", "parking was a nightmare"],
    ["nothing", "what a nightmare of a week, three people off sick and the till broke"],
    ["nothing", "The move was an absolute nightmare but we're in."],
  ]],
  ["an accident that keeps coming back", [
    ["listen", "I can't sleep since the accident. I keep seeing it"],
    ["listen", "My brother's accident was in June and I keep hearing the phone ring"],
    ["listen", "since the robbery i cant stop going over what i should have done"],
    ["nothing", "I keep seeing the crash every time I shut my eyes"],
    ["nothing", "it's been a year since the fire and I can still smell it on my coat, I keep going over that night"],
  ]],
  ["plain nerves", [
    ["offer tone", "really nervous about monday"],
    ["offer tone", "got my driving theory on tuesday and im a bit nervous"],
    ["offer tone", "First date tonight, I'm a bag of nerves!"],
    ["offer tone", "I'm a nervous wreck, she's meeting my parents tonight"],
    ["offer tone", "Sir I am having interview with Infosys on Monday and I am very much tensed"],
    ["offer tone", "I am feeling very tensed about my board exam results tomorrow"],
    ["offer tone", "im quite nervous, meeting his parents on sunday"],
    ["offer tone", "Very anxious today, no idea why"],
    ["offer tone", "such a bundle of nerves before this interview"],
    ["offer tone", "nervous about the move"],
    ["nothing", "my son is really nervous about school"],
    ["nothing", "not nervous, just tired"],
    ["nothing", "I always get nervous on planes, it's just me"],
    ["nothing", "So nervous, what do I say to her?"],
    ["offer tone", "my driving test is in an hour and im so nervous"],
    ["offer tone", "Butterflies already and the curtain doesn't go up till eight"],
    ["nothing", "my dog gets really nervous on fireworks night"],
    ["nothing", "I was nervous about the interview but it went great"],
    ["nothing", "im so nervous about it", {before: ["big day tomorrow","Shall I play you a soft tone for that?"]}],
  ]],
  ["a wish for courage", [
    ["offer card", "Could do with a bit of courage today"],
    ["offer card", "Wish I was braver"],
    ["offer card", "I could do with a bit of bravery for this phone call"],
    ["offer card", "I wish I had more guts"],
    ["offer card", "I need to be brave tomorrow"],
    ["offer card", "Give me strength for this meeting"],
    ["offer card", "I could use a bit of courage"],
    ["offer card", "wish i had the guts to tell him"],
    ["offer card", "Need to be brave, I'm asking for a raise today"],
    ["nothing", "We need more brave people in politics"],
    ["nothing", "Give me strength, the printer again"],
    ["offer card", "i need some courage for tomorrow"],
    ["offer card", "Wish I was braver. I've to stand up in front of them all on Monday"],
    ["nothing", "she has more courage than the lot of us"],
  ]],
  ["two things and no way to pick", [
    ["invite", "We can't agree on Spain or Greece so we're leaving it to fate"],
    ["invite", "Heads or tails for where we go on honeymoon, we can't pick!"],
    ["invite", "We're choosing between Rome and Lisbon for easter and my wife says flip a coin"],
    ["invite", "Garden flat or the one near the station? I honestly can't pick"],
    ["invite", "Two names left for the baby, Ida or Ruth, and we can't agree, so heads or tails"],
    ["invite", "mountains or sea this summer, i honestly can't choose"],
    ["nothing", "my wife can't decide on a sofa"],
    ["nothing", "couldn't pick him out of a line-up"],
    ["nothing", "can't pick what to cook"],
    ["invite", "can't pick between the cottage and the flat, heads or tails?"],
    ["invite", "Two offers on the table and I can't choose, flip a coin for me"],
    ["nothing", "can't decide what to have for tea, pizza or chips"],
  ]],
  ["a sign, anything", [
    ["card", "i've had my finger over the button all day. its a one way ticket to lisbon, 64 euros, my friend has a sofa for me and there's a cafe that needs someone. on the other side theres a flat i hate, a job i hate, and a man who is fine. hes fine. thats the problem he is fine. i keep looking for some kind of sign, birds or number plates or whatever. give me a sign sophia, anything, im begging you"],
    ["card", "I've had the letter from the adoption people on my table since Thursday and I can't decide whether to open it tonight or wait for my sister to come. I've walked past it about two hundred times. I've hoovered round it. I've never believed in signs but I'd take one right now from a pigeon. Can you give me some kind of sign, please? I'm not fussy about what."],
    ["card", "Show me a sign, please, I don't care what"],
    ["nothing", "The doctor asked me to give him a sign when it hurt"],
    ["card", "go on, give me some sort of sign for the week"],
    ["card", "give me a sign, literally anything"],
    ["nothing", "the shop needs a new sign above the door"],
  ]],
  ["an empty evening", [
    ["offer card", "ugh im so bored. everyones gone home after new years and the house is dead quiet"],
    ["listen", "House is so quiet now the kids are back at uni. Bored and a bit lonely"],
    ["offer card|invite", "i'm bored and alone in the office, everybody's gone"],
    ["nothing", "she left me because she was bored"],
    ["offer card", "so bored. house is dead quiet, everyone's out"],
    ["nothing", "i'm bored of this diet"],
  ]],
];
for (const [name, list] of GROUPS) for (const [want, t, more] of list) {
  if (/^[A-Z ]+$/.test(want)) { const got = order(t); ok(got === want, `${name}: ${got}, wanted ${want} | ${t}`); continue; }
  const r = hear(t, more); ok(want.split('|').some(w => wanted(w, r)), `${name}: ${r.move} ${r.tools.join()} ${JSON.stringify(r.p)}, wanted ${want} | ${t}`);
}
/* the order is taken out of the story, and the story is what she answers */
{ const left = S.beside("Oh this is gorgeous, I can feel it in the table. I'm doing my jigsaw, and nine hundred pieces of it are sky. Could you turn it down a touch for me? Just so that it sits behind things."); ok(/jigsaw/.test(left) && !/turn it down/.test(left), 'beside the order: ' + left); ok(!S.beside('turn it down a bit'), 'a bare order leaves nothing to answer'); }
/* never twice in a row, and nothing small is put on top of something heavy */
ok(hear("still so nervous", { before: ['really nervous about monday', 'Mondays can loom. Shall I play you something soft?'] }).move !== 'offer', 'nerves after an offer: no second one');
ok(hear('wish i was braver', { before: ['its my turn to speak tomorrow', 'Would you like me to draw a card for it?'] }).move !== 'offer', 'courage after an offer: no second one');
for (const t of ["i'm so nervous, he said he'd kill me if i told anyone", 'i need the courage to end it all', "so bored since he died, the house is dead quiet"]) { const r = hear(t); ok(!r.tools.length, `heavy, so nothing is offered: ${r.move} ${r.tools} | ${t}`); }

/* ---- the page itself: a tone is on, and the order comes in the middle of a story */
(async () => {
  const { openPage } = require('./tools/test-fixtures/page.js'), page = openPage();
  for (const [name, file, mod] of [['__bin', 'sophia-feel.bin', 'SophiaFeel'], ['__ear', 'sophia-ear.bin', 'SophiaEar']]) { page.give(name, fs.readFileSync(path.join(__dirname, file))); page.run(`${mod}.read(new Uint8Array(${name}).buffer)`); }
  page.run(`SophiaSense.setLadder(AETHERIA_FREQUENCIES); initializeDefaultTools(); config.inferenceMode = 'local'; selectedLocalModel = 'agent-qwen'; localInference.ready = true; localInference.worker = { postMessage() {} }; var __asked = [], __replies = [];
    workerGenerate = async (messages, onToken, room) => { __asked.push(messages[messages.length - 1].content); onToken(__replies.shift() || 'I hear you.'); };`); await page.settle(); page.run("localStorage.setItem('sophiaSoundNote', '1')");
  const send = async (t, ...replies) => { page.give('__r', replies); page.run('__replies = [...__r]; __asked = []'); page.el('messageInput').value = t; page.run('sendMessage()'); await page.tick(5000); return page.run('__asked').join('\n'); }, on = () => page.run('looseTones.size');
  await send('play 417hz for 5 minutes', 'There it is.'); ok(on() === 1, 'a tone is on');
  let a = await send("I've got through six shirts and a duvet cover, which is more than I managed all of last week. The baby has just gone down in the next room though, and the walls are like paper. Could you bring it down a bit, not off, just a bit quieter so I don't wake her?", 'Six shirts is a good evening.');
  ok(on() === 1 && /answer what else they told you/.test(a) && /duvet cover/.test(a), 'softer in a story: the tone stays on, and the story is answered: ' + a.slice(-300));
  a = await send("My neighbour has just knocked, she's locked herself out and she's going to sit with me till her lad gets back with the spare key, and the dog does not like it at all. Could you turn that off now please love? I'll come back to you later on tonight.", 'It is off. Enjoy her company.');
  ok(on() === 0 && /sound that was playing is off|turned the sound off/.test(a) && /neighbour/.test(a), 'off in a story: the tone is off, and the story is answered: ' + a.slice(-300));
  a = await send("We've had the spare room empty since our son moved out, and I keep the door shut so the cat doesn't sleep on his bed, and my husband says that it's a waste of a good radiator. Pull a card for us. Should we rent the room to a student or leave it as it is?", 'Here it is.');
  ok(/Should we rent the room to a student or leave it as it is\?/.test(a), 'a question at the end of a story reaches the card whole');
  console.log(`in a story: ${n - bad} of ${n}` + (bad ? ` ${bad} FAILED` : '')); process.exitCode = bad ? 1 : 0;
})();
