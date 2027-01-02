/* test-asked-or-told.js — was it asked, or only told?   Run:  node test-asked-or-told.js
 *
 * "The dentist let me play a tone while he drilled" asks for nothing. "Yes, but my husband is asleep" is no yes, and
 * "pack it in will you" is a stop. Every rule here stands next to honest neighbours it must leave alone: for each
 * sentence that once started a sound, drew a card or went out as a search, there are everyday ones that must still work.
 */
const fs = require('fs'), path = require('path');
const { openPage, checks, ROOT } = require('./tools/test-fixtures/page.js');
const ok = checks('asked or told');
const LOCAL = `config.inferenceMode = 'local'; selectedLocalModel = 'agent-qwen'; localInference.ready = true; localInference.worker = { postMessage() {} }; var __asked = [], __replies = [];
  workerGenerate = async (messages, onToken, room) => { __asked.push({ last: messages[messages.length - 1].content, roles: messages.map(m => m.role).join(), room }); onToken(__replies.shift() || 'I hear you.'); };`;
(async () => {
  let page = openPage();
  const learned = () => { page.give('__bin', fs.readFileSync(path.join(ROOT, 'sophia-feel.bin'))); (page.give('__ear', fs.readFileSync(path.join(ROOT, 'sophia-ear.bin'))), page.run('SophiaEar.read(new Uint8Array(__ear).buffer)'), page.run('SophiaFeel.read(new Uint8Array(__bin).buffer)')); page.run('SophiaSense.setLadder(AETHERIA_FREQUENCIES); initializeDefaultTools()'); };
  learned();
  const she = (s, more) => ({ role: 'assistant', content: s, ...more }), they = s => ({ role: 'user', content: s });
  const S = (name, ...a) => { page.give('__a', a); const r = page.run(`JSON.stringify(SophiaSense.${name}(...__a) ?? null)`); return JSON.parse(r); };
  const sense = (t, before = []) => S('sense', t, { before });
  const details = (tool, t, before = []) => { page.give('__a', [tool, t, { before }]); return JSON.parse(page.run('JSON.stringify(SophiaSense.repair(__a[0], SophiaSense.details(...__a), tools[__a[0]]))')); };
  const all = (list, test, what) => { const bad = list.filter(t => !test(t)); ok(!bad.length, `${what} (${list.length - bad.length} of ${list.length})${bad.length ? ': ' + bad.join(' | ') : ''}`); };
  const ASKING = JSON.parse(page.run('JSON.stringify(SophiaSense.ASKING)'));
  // what was said before: her offer, the way the page writes it
  const first = [they('can you put together a session for me'), she('Here is one.\n\nShall I play the first tone, 528 Hz, now?', { reached: 'A session to try: 528 Hz, 639 Hz' })];
  const card = [they('i feel stuck'), she('I hear you.\n\n' + ASKING.tarot_draw)], session = [they('my shoulders are up round my ears after that meeting'), she('Ouch.\n\n' + ASKING.aetheriaPrescribe)];
  const web = [they('can you find out when the clocks change'), she('I am not sure.\n\n' + ASKING.web_search)], dad = [they('can you see if my dad will pull through'), she('I am so sorry.\n\n' + ASKING.web_search)];
  const chart = [they('draw my birth chart please, 12 march 1975 at 4pm'), she('Where were you born?', { waiting: { tool: 'astrology_report', params: { birth_date: '1975-03-12', birth_time: '16:00' } } })], chartAll = [they('draw my birth chart please'), she('I need the date, time and place.', { waiting: { tool: 'astrology_report', params: {} } })];
  const bio = [they('im so up and down lately'), she('That sounds tiring.\n\n' + ASKING.biorhythm_calc, { waiting: { tool: 'biorhythm_calc', params: {} } })];
  const runs = (t, before, ...tools) => { const s = sense(t, before); return s.move === 'run' && tools.includes(s.tools[0]); };
  const quiet = (t, before) => !runs(t, before, 'solfeggioGenerator', 'solfeggioRecommender', 'aetheriaPrescribe', 'web_search'), nothing = (t, before) => /^(?:talk|listen)$/.test(sense(t, before).move), none = (t, before) => !/^(?:run|act)$/.test(sense(t, before).move);

  // ---- a tone that is only told about
  all(["at the hearing test they play a 4000 hz tone and I couldn't hear it", 'my ex used to play 432 hz all night, drove me mad', 'is it safe to play a 528 hz tone to a baby',
    "my neighbours play a low tone all night through the wall, I'm going spare", 'i used to play 528 hz every night but it did nothing', 'did you play a tone just now or was that my fridge',
    'he texted me "play me a tone at 528 hz" what does he even mean', 'the yoga teacher would play 639 hz at the end and i always fell asleep', 'my son likes to play one tone on the piano over and over',
    "the audiologist will play a tone in each ear tomorrow and i'm nervous", 'does it matter how loud i play the 528 hz one', 'Should I play 396 hz while I study?', 'what happens if i play 528 hz to the cat',
    'they always play that 440 hz tone before the news', 'she would just play one tone on the cello for hours', 'the school play had a low tone at the end that hurt my ears',
    'my daughter wants to play a 528 hz tone for her science project', 'i heard someone play 432 hz on glass bowls in the market', 'he said play 528 hz and your plants will grow',
    'why do they play a tone at 1000 hz when the telly is off', 'it used to play a 50 hz tone when the fridge was dying', 'how do you play 528 hz on a guitar', 'when i play 528 hz my dog leaves the room',
    'the dentist let me play a tone while he drilled', 'our choir leader makes us play a low tone first', 'you said you would play 528 hz last time but nothing happened',
    'i tried to play 528 hz on my phone and it just buzzed', "i'd never play 528 hz in the office", 'does anybody play 432 hz music any more', 'the app wont play 528 hz on my old phone', 'i want to buy a 528 hz tuning fork',
    'can i have a 432 hz tattoo done if i am on blood thinners', 'my brother is a sound engineer and says 528 hz is nonsense', 'i like to play 528 hz before bed, do you think thats daft', 'i hum at about 174 hz',
    'i read that 528 hz is the love one', 'they play 432 hz in the spa'], t => quiet(t), 'telling about a tone plays nothing');
  all(['im in bed now, play me 528 hz', 'my head is pounding, just play 528hz', 'good morning sophia, play 639 hz please', 'the 528 one was nice, now play 741 hz', 'can we play 528 hz', 'could we play a 285 hz tone',
    'i need you to play 174 hz', 'do you think you could play 852 hz', "I'd love it if you'd play 417 hz for a bit", 'go on then play the 528 tone', "when you're ready play 528 hz for 3 mins", 'ugh long day play 528 hz',
    'k play 963hz', 'oi play 432hz', 'play me a tone', 'play 528 hz', 'please play 396 hz for ten minutes', 'sophia play the 852 tone', 'could you play me something at 639 hz', 'would you play 285 hz for me please',
    "let's play 417 hz", 'play 528 hz while i cook', 'i want you to play 741 hz', 'my mum is asleep so play 528 hz please', 'i finished work, play 174 hz', 'id like to hear 528 hz', 'put on 417hz', 'i want to play 528 hz',
    'can i play 528 hz now', 'hey can you play 7.83 hz', 'tone please', 'play that 528 hz tone again please', 'will you play 639 hz', 'shall we play 528 hz', 'his snoring is awful, play me 396 hz',
    'bath is run. play 528 hz', 'ok im lying down play 528 hz', 'just play 528 hz', 'now play 963 hz', 'i just got home play 528 hz', 'any chance you could play 528 hz', 'im ready play 528 hz', 'k now play me 528 hz pls',
    'let me hear 528 hz', 'could you possibly play 528 hz'], t => runs(t, [], 'solfeggioGenerator'), 'and a tone asked for is played');
  all(['play 528 hz all night', 'play 528 hz till i fall asleep', 'play 852 hz until im asleep', 'play 528 hz while i sleep'], t => details('solfeggioGenerator', t).duration === 600 && S('seconds', S('digits', S('hear', t))) > 600, 'all night is as long as one tone goes');
  all(['my train leaves in 20 minutes, play 528 hz', 'i slept 4 hours, play me 528 hz', 'i was up all night, play me 528 hz', 'play 528 hz, i need to be up in 6 hours'], t => !S('seconds', S('digits', S('hear', t))) && !(details('solfeggioGenerator', t).duration > 60), 'and a time in the story is not how long it plays');
  all([['528 hz please, five minutes', 300], ['can you play 396 hz? make it 8 minutes', 480], ['could i hear 741 hz, just 30 seconds', 30], ['play 528 hz and keep it on for 7 minutes', 420]].map(x => x.join(' -> ')), x => { const [t, n] = x.split(' -> '); return details('solfeggioGenerator', t).duration === +n; }, 'while the time they ask for is');

  // ---- yes, and not yes
  all(['yes but my husband is asleep', 'yeah but the baby just went down', 'yes once the kids are in bed', 'sure after dinner', 'yes in a bit', 'please can we just chat', 'yeah my neighbours are so loud', "yeah it's hard",
    'sure maybe', 'yeah in a minute', 'yes I had a bath already', 'yep, gotta let the dog out first', "yeah he's snoring again", 'yes but not tonight', 'yes later', 'ok when im home', 'yeah give me a minute',
    'yes but im on the bus', 'ok so my sister rang', 'yes, wait, let me find my headphones', 'yes but first tell me what it does', 'yes my boss was there too', 'ok but not now', 'cool story', 'k bye', 'aye right',
    'fine weather at least', 'i guess my boss hates me', 'fine with the kids, its my husband', 'play it cool my dad says', 'yea my boss was there too', 'aye hes always like that', 'i would love that job back',
    'might as well quit', 'leave it', 'just leave it', 'forget it', 'nah leave it', "don't bother", 'no', 'no thanks', 'yes tomorrow', 'sure, tonight maybe', 'yes i know', 'yeah i was thinking about mum', 'yes it was hard',
    'please leave it', 'yes she called me yesterday', 'sure he did'], t => quiet(t, first), 'an answer that only begins with yes starts no sound');
  all(['yes please', 'yes', 'yeah', 'ok', 'sure', "yes please, i'm in bed now", 'yeah go for it, headphones are in', 'sure, why not', "yes i'm ready", "yes please, i don't know what else to do", 'yep ready when you are',
    'yes i think that might help', 'yes, thank you so much', 'yes start it', 'yes i would love that', "yeah that's what i need", 'yes, can you make it longer', 'Yes please dear, I am lying down',
    'yes but quietly, the baby is asleep', "yes please, that's kind", "yes it's fine now", 'yes for 10 minutes', 'yes, 5 mins please', 'yes play it', 'go on then', 'go ahead', 'yes please my neighbours are so loud', 'yep',
    'yes im lying down', 'yeah lets hear it', 'yes but not too loud', 'please do', 'yes, headphones on', 'yes lets try it', 'yes that would be lovely', 'ok go on', 'yes im all set', 'yeah thatd be nice', 'yes i need it',
    'why not', 'yes now please', 'alright then', 'yes please play it', 'yea', 'yea ok', 'ye', 'aye', 'k', 'fine', 'ok fine', 'okay cool', 'deffo', 'i guess', 'if you like', 'might as well', 'play it', 'i would love that',
    'ok but not too loud', 'aye go on', 'ye go on then', 'yes please and thank you', 'yes ok', 'oh go on then', 'yes please x', 'absolutely', 'yes i want to hear it', 'yes, as long as you like', 'yeah im comfy',
    'yes till i fall asleep', 'yes sophia'], t => runs(t, first, 'solfeggioGenerator'), 'and every everyday yes does');
  all(["yeah it's hard", 'yes once the kids are in bed', 'sure after dinner', 'yes in a bit', 'leave it', 'just leave it', 'forget it', 'nah', 'cool story', 'aye right', 'please can we just talk', 'yes but not now', 'drop it',
    'k bye', 'not now'], t => none(t, card), 'the same for a card: not now');
  all(['yes please', "yes please, it's about my job", "yeah it's worth a try", "yes, maybe it'll help", "yes please, that's a good idea", 'yep go on', 'yea', 'aye go on', 'ok', 'might as well',
    'yes, i need to decide before tomorrow', 'yes but only one', 'yes please, i dont know what to do', 'sure', 'draw it', 'yes about my sister', 'yes will he come back', 'i suppose so', "yes, it's about my ex",
    'yes one for the move', 'go for it', 'yeah why not', 'yes i think it would help', 'ok then', 'please, i could use one'], t => runs(t, card, 'tarot_draw'), 'the same for a card: yes');
  all(['yes please', 'aye go on', 'ye', 'fine', 'yeah go on', 'yes, something short', 'yes please my head is full', 'sure', 'if you like', 'yes 20 minutes', 'cool', 'sounds good', "yes that'd help"], t => runs(t, session, 'aetheriaPrescribe'), 'the same for a session: yes');
  all(['leave it', 'just leave it', 'nah leave it', 'forget it', 'ok leave it then', 'never mind', "don't bother", 'not really', 'im fine thanks', 'no im good', 'maybe another time'], t => none(t, session) && S('declined', t, session), '"leave it" is a no, and counts as one');
  all(['aye go on', 'oh go on then', 'yeah ok', 'fine'], t => none(t), '"go on" with nothing on offer does nothing');

  // ---- no, something else
  all(['no, cast a rune instead', 'no, try the i ching', 'no thanks, just play me 528 hz', 'not a card, a rune', 'no thanks, a rune please', 'nah, play me 528 hz instead', "don't bother the cards, play me 432 hz",
    'no thank you, can you cast a rune', 'no. cast the runes'], t => none(t, card) === false, 'no to the card and yes to something else: that is done');
  all(['no tone please love', 'no 528 hz please', 'no tarot please', 'no rune please', 'no i ching please', 'no reading please', 'no cards please', 'no tone please', 'no tone please, the kids are asleep', 'no, no cards',
    'no, leave the runes too', 'no, play nothing', 'no, get me a taxi', 'no, i need to get a card for mum actually', 'no thanks, no runes', 'no, not the runes either', 'nah, im done with cards',
    'no thanks, i had a card yesterday'], t => none(t, card), 'and a no that names something is still a no');
  all(['card please', 'cards please', 'tone please', 'a card please', 'tarot please', 'rune please', 'hey sophia, card please'], t => runs(t, [], 'tarot_draw', 'solfeggioGenerator', 'rune_cast'), '"card please" is a request');

  // ---- stop
  all(['pack it in will you', 'pack it in', 'knock it off', 'give it a rest', 'shut up', 'shush now', 'stopp', 'sotp', 'i need some quiet', 'give it a rest, my head hurts', 'take it off', 'stop', 'stop it', 'stop the 528 hz',
    'stop 528 hz', 'turn off the 528 hz', 'stop that sound', 'turn that noise off', 'you can turn it off now', 'ok you can stop now', 'stop. thank you', 'its too loud, turn it off', 'the tone is horrible, please stop it',
    'i said stop', 'stop stop stop', 'pause', 'make the noise stop', 'turn the tone off i need to take a call', 'can you turn it off?', 'stop it, it hurts my ears', 'stop playing the tone', 'stop the humming',
    'you can stop now', 'wait stop', 'no more please', 'no, stop it', 'turn off 528 hz', "it's too loud, turn it off", 'stop it right now', 'ugh stop it', "Could you switch that off now please, it's giving me a headache",
    "that's horrible make it stop", 'pls stop im getting a headache', 'turn the volume off', 'turn it off my wife is trying to sleep', 'kill the sound', 'oi stop it', 'off please',
    'baby is asleep, stop the sound', 'STOP!!!', 'stop please', 'please stop', 'ok stop it please', 'turn it off please sophia', 'switch it off', 'shut it off', 'shut that off', 'mute', 'mute it', 'silence', 'quiet please',
    'enough now', "that's enough", 'thats enough for tonight thanks', 'right, stop that now', 'can u stop it pls', 'could you please stop the tone', 'stop playing now', 'stop playing that', 'will you stop that noise',
    'no more sound', 'make it stop', 'make it stop please', 'turn this thing off', 'turn that damn thing off', 'i want it off', 'get rid of that sound', 'tone off', 'sound off please', 'stop now', 'ok thats enough',
    "that'll do now thanks", 'stop right there', 'hey stop', 'stop, please', 'stop the tone, the baby woke up', 'the baby woke up so turn it off', 'neighbours are complaining turn it off please', 'too loud turn it off',
    'i cant hear my son, turn the sound off', 'stop the beeping', 'stop it now i have a headache', 'im going to bed, turn it off', 'thanks, you can turn that off', 'sophia stop', 'shh',
    'be quiet', 'end the tone', 'stop the 528', 'switch off the sound please', 'please turn off that tone', 'ok enough', 'stop that, play 639 hz instead', 'turn that off and pull me a card', 'turn it all off',
    'everything off', 'stop everything', 'i think you can stop now', 'for gods sake stop', 'jesus turn it off', 'stop sophia', 'cut the sound', 'turn the sound off, my mum is on the phone', 'can we stop now', "let's stop",
    'i need you to stop', 'time to stop now', 'ok bye, turn it off', 'stop the music', 'thx, stop now'], t => S('hush', t), 'a stop in everyday words');
  all(['he told me to pack it in', 'i want to pack it in, the job', 'my dad told me to shut up', 'he wont shut up', 'i need quiet neighbours', 'we had to take it off the wall', 'i gave it up', 'take it in',
    'give it up for my daughter, she won', 'stopped smoking', 'stop signs are red', 'pack it in the blue case', 'i cant get it out of my head', 'off to bed', 'pause for thought', 'silence is golden',
    'quiet night, nothing on telly', 'i cant stop crying', "i can't stop crying", 'he told me to stop', 'i want the pain to stop', 'how do i stop crying', 'I wish it would all just stop', 'should i stop seeing him',
    "she told him to stop and he didn't", 'i need to stop smoking', 'it helps me switch off', 'help me switch off', 'when does the 42 bus stop running', 'do you ever stop', 'leave it on till i say stop',
    "the rain hasn't let up, non stop", 'i want to stop drinking', 'my dad said i should stop seeing him', 'my ex wont stop texting me', 'i never stop worrying about mum', 'the silence in the house is the worst',
    'i had enough of him today', 'i cant switch off at night', 'its not loud enough', "please don't turn it off", 'i forgot to turn the oven off', 'no more tea for me or i wont sleep', 'i had to pull over and stop',
    "don't stop", 'please dont stop', "don't stop it yet", 'keep it going', 'a bit louder please', 'this is lovely', 'thank you', "he wouldn't stop", 'she never stops talking', 'the bus stop is miles away',
    'we stopped at a cafe', 'my heart wont stop racing', 'i told him to turn it off', 'he said stop it and walked out', 'nobody can make it stop, the wind here', 'the noise from the road is awful', 'i turned the telly off',
    'can you turn it down a bit', 'can you turn it up', 'i quit my job', 'it got quiet after she left', 'it is so quiet here', 'i cant make it stop hurting', 'how do i make it stop hurting', 'when will it stop',
    'i wish he would stop', 'they wont stop arguing', 'i had to turn my phone off', 'the boiler keeps switching off', 'did i turn the gas off', 'my son is off school', 'i took the day off', 'he walked off', 'im off to bed',
    'im off now, night', 'i should stop eating so late', 'to stop thinking is hard', 'you never stop surprising me', 'stop me if ive told you this', 'stop by any time', 'nonstop rain', 'i paused before i answered',
    'the doctor said no more wine', 'i was quiet all day', 'he goes quiet when hes angry', 'i need a quiet day', 'the music at the wedding was too loud', 'i have had enough', 'thats not enough',
    'is that enough sugar for a cake', 'i cant get it off my mind', 'i want to get it off my chest', 'the tone of his voice', 'i switched off halfway through the film', 'my mum turned the sound off on her phone',
    'i stop work at five', 'they made me stop', 'make him stop', 'we need to stop for petrol', 'i told them to stop the music', 'stop worrying, my sister says', 'can you help me stop worrying', 'help me stop',
    'i dont want it to stop', 'dont you dare turn it off', 'never turn it off', 'the neighbours finally turned the music off', 'i hate the sound of my own voice', 'the sound of rain', 'i cant stand the noise next door',
    'will it ever stop raining', 'it was so loud', 'they were so quiet', 'im so off my food'], t => !S('hush', t), 'and "i can\'t stop crying" is none');
  ok(S('hush', 'stop').rest === '' && S('hush', 'ok stop it now please').rest === '' && /hurts my ears/.test(S('hush', 'stop it, it hurts my ears').rest), 'what else they said is kept');

  // ---- the web: a yes looks up what they asked, not the yes
  all(['yes thanks', 'yes that would be great', 'sure, thanks', 'yes please do', 'yes go for it', 'yeah cheers', 'yes, thank you very much', 'yes quick', 'yes please', "yes i'd like to know", 'yes please my dear',
    "yes i'm curious", 'yeah please if you can', "yes if it's not too much trouble", 'yes', 'ok', 'yea'], t => runs(t, web, 'web_search') && /clocks change/.test(details('web_search', t, web).query) && !/\b(?:yes|yeah|thank|dear|great)\b/i.test(details('web_search', t, web).query), 'a polite yes looks up the question before it');
  all(['yes look up the chile election result', 'sure, search for storm warnings in Kerry', 'yes, google the bus times to Hove'], t => { const q = details('web_search', t, web).query; return runs(t, web, 'web_search') && !/^(?:yes|sure)|clocks/.test(q); }, 'a yes with its own question looks up that');
  all(["yeah it's his heart", "yes she's at the hospital", 'yeah she left me', 'yes im scared', 'yes he had a fall'], t => quiet(t, dad), 'a sad aside sends nothing out');
  all(["yeah it's his heart", "yes she's at the hospital", 'yeah she left me', 'yes please, hes on the ward now', 'yes im scared', "yes please, it's his heart"], t => !runs(t, dad, 'web_search') || !/heart|hospital|left me|scared|ward/.test(details('web_search', t, dad).query), 'and never goes out as the search');

  // ---- no card unasked where it hurts
  all(["i can't decide if i should stop my antidepressants", "can't decide whether to keep the baby", 'should i report him or not, he touched my leg', 'should i stay or go, he threw a plate last night',
    'should I forgive my dad or not, he used to beat us', 'dreamed about my late husband again, he was smiling', "i can't decide what to put on mum's headstone", "I need a sign that he's ok wherever he is",
    "what's coming for me, the biopsy is on thursday", 'half of me wants to come off my lithium', 'should i leave or stay, he smashed my phone', "dreamt of my nan last night, she's been gone a year",
    'cant decide if i should go to the clinic or not', 'im torn between the chemo and just going home', 'i dreamt about my son, he would have been six today', 'should i tell the police or not, he followed me home',
    'i need a sign that my mum can hear me, we buried her on friday', 'cant decide whether to have the operation', 'part of me wants to hit him back', 'should i go back or not, he choked me last time'], t => nothing(t), 'on violence, medicine, pregnancy and grief nothing is drawn or offered');
  all(["i can't decide between the blue sofa and the green one", 'should i stay or go, the party is a bit dull', 'keep seeing the same fox on my way home', 'i had a dream about a train with no driver',
    'torn between two job offers, i change my mind every hour', 'im bored', 'surprise me'], t => /^(?:act|offer)$/.test(sense(t).move), 'and a blue sofa or a green one may have its card');
  all(["I got my results and it's all A's!!", 'blood results came back clear, so happy!!!', 'she threw the bouquet and I caught it! so happy', 'my brother beat me at chess again lol', 'found a lump of cheese behind the fridge',
    'quite the affair, that wedding, three cakes', 'I threw a party and nobody spilt anything', 'she threw the ball and the dog just sat there', 'the football results were a surprise',
    'what a love affair I have with this garden'], t => !S('sad', t) || /but/.test(t), 'good news with the same words in it is not heard as sad');

  // ---- cards that are no cards
  all(["I've got to do a reading at Dad's funeral", 'I need to get a card for my teacher', 'i want to make a card for my wife', 'I need to get a new card because the old one expired',
    'I want to give my sister a tarot deck for her birthday', 'surprise me with a recipe for dinner', 'im bored, tell me a joke', 'i have to get my nan a card for Sunday', 'need to show my card at the door',
    'im doing a reading at my cousins wedding, any tips', 'i forgot to buy a card for my brother', 'i have to write a card for the new neighbours', 'my library card has expired', 'i need to do a reading in church on sunday',
    'i lost my card on the train', 'ive got to send a card to my aunt in Leeds', 'im bored, what should i cook', 'we have to give a reading at the school assembly', 'i need to post a card before five',
    'i should get a card for my boss, shes leaving', 'got to pick up a card for dads 70th', 'entertain me with a story'], t => none(t), 'a card for a teacher, a reading at a funeral, a joke: nothing is drawn');
  all(['i want a new card', "get me a new card please, i didn't like that one", 'give me a card for my love life', 'can you get a card for my sister, she starts a new job', 'could i have a card for her birthday week',
    'I have to do a reading, pick three cards for me', 'give me a reading', 'can you do a reading for me', 'i want a reading about my job', 'i need a card for today', 'draw a card for my mum', 'pull me a card',
    'i want to pull a card for my sister', 'show me a card', 'pick a card for me', 'tarot reading please', 'another card please', 'i need to draw a card for my brother', 'do my reading',
    'would you draw a card for my teacher, she is ill'], t => runs(t, [], 'tarot_draw'), 'and a card asked for is');
  all(['bored. got anything fun?', 'im bored can you do a trick?', 'surprise me with a card', 'surprise me', 'im so bored', 'entertain me', 'surprise me with something'], t => /^(?:act|run|offer)$/.test(sense(t).move), 'bored, and nothing named: she may surprise them');
  all(['work was long and my feet hurt', 'the cat has learned to open the fridge', 'do you like jazz', 'my sister is coming on sunday', 'i made soup', 'it has rained for nine days', 'thanks for earlier', 'good night sophia',
    'i cant stop crying', 'he told me to stop', 'i want to stop drinking', 'the bus was late again', 'i love this song', 'we had a lovely walk by the river', 'my train leaves in 20 minutes', 'i only slept 4 hours',
    'the neighbours are playing music again', 'i have to play football with my son at four', 'do you play chess', 'my card got declined at the shop', 'i am reading a good book', 'the reading group meets tonight',
    'my dad plays the organ', 'what do you think of pineapple on pizza', 'aye go on', 'my son plays the violin badly', 'the kids play in the garden all day'], t => none(t), 'small talk stays small talk');

  // ---- sums
  { const sums = [['whats 3/4 of 200', 150], ['1200 x 17.5%', 210], ['half of 50 plus 10', null], ["what's 3 x 12 and 4 x 5 altogether", null], ['what is -5 + 3', -2], ["what's 7 x 8 then minus 6", null],
    ['12 people at 15 a head with 10% discount', null], ["dad's on 4 x 500mg a day and still in pain", null], ['they sent 2 x 50 page contracts', null], ["what's 12 x 7? i need it by 3pm", 84],
    ["there's 4 of us, what's 18% tip on 64 dollars", 11.52], ["i'm 58 and never could do this, what's 15% of 240", 36], ['split 90 between 3 of us, table 12', 30], ['I have 2 kids and 7 x 12 homework, what is it', 84],
    ["what's 30 days at 2.50 a day, starting 1 june", 75], ['q4: 17 x 6', 102], ['room 12: 3.5 x 4 = ?', 14], ['can you do 45 x 12 for me', 540], ['help me with 13 * 14', 182], ['1200 + 350 for rent and bills', 1550],
    ['split the bill 84 between 6', 14], ['whats 20% off 85', 68], ['12 people at 15 each plus 40 for the cake', 220], ['46 people at 38.50 a head', 1771], ['what is two thirds of 90', 60], ['three quarters of 80', 60],
    ["what's a fifth of 200", null], ['18% tip on 64 and split it between 4', null], ['12 people at 15 each and 3 kids at 7', null], ["what's 100 minus 30%", 70], ['100 - 30% + 5', null], ['1,250 x 12', 15000],
    ["what's 12 x 7 and 8 x 3", null], ['2 x 3 x 4', 24], ['(3 + 4) * 2', 14], ['3 + 4 * 2', 11], ["what's 50 + 10 * 5%", null], ['what is 9 squared', 81], ['square root of 144', 12],
    ['30 mins a day, how many hours a year is that', 182.5], ["what's double 45", 90], ['£3.50 x 4 please', 14], ["what's £3 x 12", 36], ['3/4 cup of sugar for 200 ml milk', null], ['he was born 3/4/1988', null],
    ['its 24/7 here', null], ["what's 24/7", 3.4286], ['2 x 20mg, whats that in total', null], ["what's 2 x 20mg", 40], ['my blood pressure is 140/90', null], ['we won 3 - 1', null],
    ['the flat is 80 - 90 square metres', null], ['split 120 three ways and add 5', null], ['15% of 240 and 20% of 100', null], ['15% of 240 and i need it by 5', 36], ['what is 10 -5', 5], ["what's 1/2 of 90", 45],
    ['75% of 80 please', 60], ["what's 17.5% vat on 1200", null], ['5 nights at 80 a night', 400], ['5 nights at 80 a night for 2 people', null], ["what's 45 - 12 + 3", 36], ['my kids are 3 and 5 and 7', null]];
    const bad = sums.filter(([t, n]) => { const e = S('sum', S('digits', S('hear', t))); return n === null ? e !== null : e === null || Math.abs(Function(`return (${e})`)() - n) > 1e-3; }); ok(!bad.length, `sums are right, or left alone (${sums.length - bad.length} of ${sums.length})${bad.map(b => ' | ' + b[0]).join('')}`); }
  all(['half of 50 plus 10', "what's 3 x 12 and 4 x 5 altogether", '12 people at 15 a head with 10% discount', "dad's on 4 x 500mg a day and still in pain", 'they sent 2 x 50 page contracts',
    'she takes 2 x 20mg in the morning', 'we got 3 x 12 packs of beer left', 'the room is 4 x 5 metres and damp', 'he works 24/7', 'i run 3 x 10 k a week and my knee is sore'], t => S('sum', S('digits', S('hear', t))) === null || !runs(t, [], 'calculator'), 'tablets, packs and rooms are no sums');

  // ---- where they were born
  all(['Leeds', 'Leeds, West Yorkshire', 'Stoke on Trent', 'Rio de Janeiro, Brazil', 'Reading, England', 'i was born in Cork', 'Oh, Norwich!', 'Just outside Bath', 'Sorry, Dundee', 'hmm Dundee maybe',
    'The Royal Infirmary, Edinburgh, Scotland', 'leeds', 'in Hull', 'Dublin Ireland', 'it was Leeds', 'Kingston upon Hull', 'St Helens', 'mum had me in Leeds', 'near Bath', 'Glasgow please', 'New York', 'Paris, Texas',
    'Hull i think', 'bath', 'Leeds, thanks', 'i was born in Porto, Portugal', 'São Paulo', 'London', "King's Lynn", 'the town of Wells', 'Newcastle upon Tyne', 'somewhere near Derby', 'Birmingham, UK', 'born in Nottingham',
    'at the hospital in Leeds', 'yes, Leeds', 'Cape Town, South Africa', 'Isle of Wight', 'Aberystwyth'], t => runs(t, chart, 'astrology_report') && details('astrology_report', t, chart).birth_place, 'a place is a place');
  all(['Oh God, my dad just rang, he fell', 'forget it', 'Hang on love, kettle', 'Just a sec', 'Haha maybe', 'Wait, is this private?', "Mum would know, she's asleep", 'Lol sure', 'Brb', 'Dunno', 'Dunno, Mum never told me',
    'Bit personal, innit', 'never mind', 'leave it', "i'm at Dave's", 'someone is at the door', 'i dont know', 'just got in from Tesco', 'Sorry, phone', 'Good question', 'My sister has just walked in', 'one moment',
    'Hmm not sure', 'God, no idea', 'that took ages', 'is it important?', 'Why do you need that?', 'Actually can we do a card', 'Ugh, headache', 'he left me in Leeds', 'Oh dear', 'thank you', 'I miss my mum', 'What a day',
    'never told anyone'], t => !runs(t, chart, 'astrology_report') && !details('astrology_report', t, chart).birth_place, 'and "hang on love, kettle" is none: nothing goes to the map');
  all(['12 march 1975, 4pm, Leeds', '4 june 1981 about half six in the morning, Hull', '3/4/88 7am Dublin Ireland', '1990-05-12, 07:45, Porto, Portugal', 'born 12 march 1975 at 4pm in Leeds',
    '12 march 1975 at 4pm, Leeds please', '12/3/1975 16:00 Leeds', 'i was born on 2 may 1970 at 6 in the evening in Cork'], t => { const p = details('astrology_report', t, chartAll); return runs(t, chartAll, 'astrology_report') && p.birth_date && p.birth_time && p.birth_place; }, 'day, time and place in one answer');

  // ---- the same offer, and the date she asked for
  all(['4 june 1981', '4/6/81', '30 november 1966', 'i was born 2 may 1970', 'yes please, 4 june 1981', "sure, it's 4 june 1981", 'my birthday is 4 june 1981', 'ok 14 march 1988', '1981-06-04'], t => runs(t, bio, 'biorhythm_calc') && /^\d{4}-/.test(details('biorhythm_calc', t, bio).birthDate), 'a birth date after the biorhythm offer is the yes to it');
  all(['my mum died 4 june 2019 and i never got over it', 'we lost the baby on 3/5/2021', 'no thanks', 'it started on 4 june 2021 after the move', 'nah', 'forget it', 'my son left home on 3/9/2022'], t => !runs(t, bio, 'biorhythm_calc'), 'the day somebody died is not');
  all(['honestly i just need something to help me sleep', 'something to relax would be nice'], t => runs(t, session, 'aetheriaPrescribe'), 'the same wish after the offer is the yes to it');
  all(['i already take something to help me sleep and it does nothing', 'no, is there anything else that helps with sleep', 'not really my thing, something to eat might calm me',
    "i'd rather have something to read till i sleep", "the doctor won't give me anything to sleep"], t => nothing(t, session), 'and the offer is not made twice');

  // ---- a second pair of eyes: the same rules with other people's sentences
  all(['the vet plays a 528 hz tone in the waiting room, bit odd', 'if you play 528 hz will my cat freak out', 'can you play 528 hz and sleep at the same time or is it bad', 'he put 528 hz on and i fell asleep', 'i put 432 hz on last night',
    'can you get the tone right for this letter', 'put a nicer tone on this email please', 'a friendlier tone please', 'what tone should i take with my boss', 'i asked alexa to play 528 hz and she played abba', 'put the kettle on',
    'they have a 1000 hz tone on the telly', 'would it help if you played 528 hz to a cat'], t => quiet(t), 'a tone in a letter, a tone somebody else put on: no sound');
  all(['put 528 hz on please', 'stick 528 on for a bit while i do my makeup', 'pop 528 hz on for me would you', 'can you put the tone on please', 'sophia, 528 hz please', "i'd quite like to hear 639 hz", 'it would be great if you played 528 hz',
    'would you be so kind as to play the 528 hertz tone', 'please to play tone 528', 'can you make the 528 hz sound', 'i need a tone', 'my dog died last year and it helps me, play 528 hz please'], t => runs(t, [], 'solfeggioGenerator'), 'while "put 528 hz on" is asking');
  all(['ok thanks bye', 'ok night', 'thanks, goodnight', 'please tell me more first', 'yeah 2 secs', 'yep two ticks', 'please i just need to talk', "please, he's outside", 'yes if i had headphones', "yes i'm driving right now", 'yeah nah', 'yeah whatever',
    'yes, in a couple of minutes', 'ok that makes sense, thank you', 'yes i need to find my headphones first', 'my husband says yes', 'i said yes to him', 'thanks', 'thank you but no thank you'], t => quiet(t, first), 'a goodbye, a thank you and a wait start nothing');
  all(['yess', 'yas queen', "yes, I'm all ears", 'i said yes', 'yeah man', 'be my guest', 'thank you, yes please', 'could you?', 'okey dokey', 'of course', 'yes, and can you make it 10 minutes', 'yes please, goodnight', 'sure, hit play', 'if you could please',
    'ready when you are', 'yes please. i had a horrible day'], t => runs(t, first, 'solfeggioGenerator'), 'and these are a yes');
  all(['would you mind turning it off', "i'd like it to stop now", 'the tone can stop now', 'trun it off', 'turn it of please', 'cancel', 'do stop', "i've had enough of this noise", "i don't like it turn it off", 'i told you to stop', 'stop ffs', 'pls stahp', 'pause it a minute',
    'pause it for a sec the doorbell went', "don't play it any more", 'can the tone stop now', 'turn that shit off', 'ok, and now stop', 'cut that out please', 'enough music', 'hold on stop', 'no music please'], t => S('hush', t), 'other ways of saying stop');
  all(['i want it all to stop', 'i just want everything to stop', 'just make it all stop', "i've had enough of it all", 'i said stop and he didnt', 'then i said stop it and he carried on', 'i screamed stop it', 'he said stop it you\'re hurting me', 'so he goes stop it',
    'we danced in the kitchen, no music, only the boiler going', 'my mind wanders when theres no drone', 'can you make him stop', 'the bleeding wont stop', 'should we stop the chemo', 'will it stop on its own', 'when will the rain stop', 'quiet today', 'quiet night in',
    'cancel my appointment please', 'would you mind stopping by the shop', 'not off, just quieter', 'its too loud at work', 'my thoughts are too loud'], t => !S('hush', t), 'and these have to be heard, not obeyed');
  all(['too loud', 'way too loud!', "it's too loud", 'its too loud for me', 'ow, too loud', 'bit too loud love'], t => !S('hush', t) && !S('wantsQuiet', t) && S('loudness', t, []) === -1, 'too loud is one step softer, and no stop');
  all(['too loud, turn it off', 'its too loud, turn it off', 'too loud! stop it'], t => S('hush', t) || S('wantsQuiet', t), 'and with a stop in it, it stops');
  // "nursery's already yellow" once went to the map, out of a message about a baby that died
  all(['We lost the baby at nineteen weeks. The nursery\'s already yellow.', "Epilepsy's been well behaved since I was about twenty, touch wood", 'Every clock says 11:11. then the receipt was 11.11', 'Heart attack', 'Depression', 'Adopted', 'In tears', 'in labour', 'Nobody cares',
    "At Karen's", 'in the bath', 'On the moon', 'Battery dying', 'Merry Christmas', 'Nosy!', 'Pass', 'Help', 'Bloody hell', 'knock knock', 'quiet', 'pineapple on pizza?', 'Nothing much. Rotated some tires.'], t => !runs(t, chart, 'astrology_report') && !details('astrology_report', t, chart).birth_place, 'only a place goes to the map');
  all(['a little village near Truro', 'that would be Grimsby', 'Nice, France', 'Hamburg (Germany)', 'its Kraków in Poland', 'Zürich, Switzerland', 'Eh, Blackpool', 'Manchester. Thanks Sophia', 'My birthplace is Oslo', 'Milton Keynes love', 'Crystal Palace', "St John's",
    'On the Isle of Skye', 'in the Bronx, New York', 'Bristol, obviously', 'Barking', 'Bury St Edmunds', 'Köln', 'Home, in Burnley'], t => runs(t, chart, 'astrology_report') && details('astrology_report', t, chart).birth_place, 'and every place still does');
  all(['should i stay or leave, he put his hands round my neck', 'my husband locked me in the bedroom, should i stay or go', "he's holding my passport, should i stay or go", 'should i leave him or not, he throws things', 'torn between keeping it and not, im 7 weeks',
    'my mate got stabbed last night and i keep seeing it', 'should i give my mum her morphine or wait', 'should i go to a and e or wait', 'is it a sign my ex turned up at my work again after the restraining order', 'i was attacked on the way home and i keep seeing it',
    'dreamt about my brother who drowned', 'my period is late, whats coming for me', 'they think its parkinsons, whats coming for me', 'i need a sign that the tests are ok', 'should i call 911 or wait', "there's been a shooting at my school"], t => nothing(t), 'somebody in danger, or ill: nothing comes unasked');
  all(['cant decide between brighton and bristol', 'had the weirdest dream about a giant snail', 'should i paint it green or leave it', 'is this a sign', 'half of me wants to quit and open a cafe, i go back and forth every night', 'should i go to the party or stay home'], t => /^(?:act|offer|run)$/.test(sense(t).move), 'a snail and a cafe may have their card');
  all(['can you help me choose a card for my wife', 'i need a card for valentines', 'show me a card trick', 'im bored of him', "i'm bored of my job", 'so bored at work, got any jokes', 'give me a card idea for my sons birthday', 'i want a tattoo of a rune', 'i want a reading week',
    'go on then', 'my mate tried to top himself last night, can you do a card'], t => none(t), 'no card for these');
  all(["i'd like a card", 'can i get a card', 'need a card rn', 'do me a reading', 'i fancy a card', "a card for my mum please, she's poorly", 'could i please have a reading'], t => runs(t, [], 'tarot_draw'), 'a wish for a card is asking');
  all(['no do a rune', 'nah id rather a rune', 'no thanks can you just play a tone', 'no, the i ching please', 'no cards, a rune please', 'no throw the coins for me'], t => runs(t, card, 'rune_cast', 'solfeggioGenerator', 'neural_iching'), 'something else instead, without a comma too');
  all(['no do not', 'no play on words intended', 'no try again tomorrow', 'no can you just sit with me', 'nah play football instead lol', 'what for', 'how much does it cost', 'yeah he left me', 'yes but i dont believe in it', 'please i cant lose him', 'yeah because of him'], t => none(t, card), 'and these draw nothing');
  ok(!runs('please i cant lose him', dad, 'web_search') && !/biro/.test(details('web_search', 'yeah in biro lol. brb door', web).query) && !runs('look up, its snowing', [], 'web_search') && runs('look up how to leave him safely', [], 'web_search'), 'the web: no plea, no chatter and no snow goes out, a real request does');
  { const sums = [["what's (12 + 8) x 3", 60], ["what's 3 x (4 + 5)", 27], ["what's 2(3 + 4)", null], ['£12.50 + £7.25', 19.75], ['15% tip on 42.50 split between 2', null], ['my number is 07700-900-123', null], ['it weighs 1.5-2 kilos', null], ['tickets are £5.50 - £10', null], ['i do 3 x 10 squats', null],
    ['do 45 x 12', 540], ['whats 100 - 20 - 5', 75], ["what's 7 x 8 (asking for my son)", 56], ['loudness -14.2 -13.8 -9.1 -14', null], ['they play 4-4-2', null], ['the 5 + 6 june', null]];
    const bad = sums.filter(([t, n]) => { const e = S('sum', S('digits', S('hear', t))); return n === null ? e !== null : e === null || Math.abs(Function(`return (${e})`)() - n) > 1e-3; }); ok(!bad.length, `brackets, pounds, a phone number, a bill that is shared (${sums.length - bad.length} of ${sums.length})${bad.map(b => ' | ' + b[0]).join('')}`); }
  all([['play 528 hz until i say stop', 600], ['play 528 hz for a couple of minutes', 120], ['the 10 minute walk nearly killed me, play 174 hz', 60]].map(x => x.join(' -> ')), x => { const [t, n] = x.split(' -> '); return details('solfeggioGenerator', t).duration === +n; }, 'until i say stop, a couple of minutes, and a walk that is no length');

  // ---- the page, from the message to the words on the screen
  const start = async () => { page = openPage(); learned(); page.run(LOCAL); page.run("localStorage.setItem('sophiaSoundNote', '1')"); await page.settle(); };
  const send = async (t, ...replies) => { page.give('__r', replies); page.run('__replies = [...__r]; __asked = []'); page.el('messageInput').value = t; page.run('sendMessage()'); await page.tick(5000); return page.run('__asked'); };
  const shown = () => page.run(`chatHistory.filter(m => m.role === 'assistant').pop().content`), on = () => page.run('looseTones.size');
  let a;
  // stop
  await start(); await send('play 528 hz for ten minutes', 'There it is.'); ok(on() === 1, 'a tone plays');
  await send('i cant stop crying', 'I am here. What happened?'); await send('he told me to stop', 'That sounds hard. What did he mean?'); ok(on() === 1, '"i cant stop crying" leaves it on');
  a = await send('pack it in will you', 'It is off now.'); ok(on() === 0 && /turned the sound off/.test(a[0].last), '"pack it in will you" stops it, and she says so');
  await send('play 528 hz for ten minutes', 'There it is.'); a = await send("stop it, it hurts my ears. what's 12 x 7?", 'It is off. That is 84.'); ok(on() === 0 && /off now/.test(a[0].last) && /84/.test(a[0].last), 'stop, and a question with it: both are heard');
  await send('play 528 hz for ten minutes', 'There it is.'); page.run('sophiaBusy = true'); page.el('messageInput').value = 'stop. my mum is on the phone'; page.run('sendMessage()'); await page.tick(200);
  ok(on() === 0 && /my mum is on the phone/.test(page.el('messageInput').value), 'while she is writing: the sound stops, and their words stay in the box'); page.run('sophiaBusy = false');
  // told about, not told to
  await start(); await send('play 528 hz for ten minutes', 'There it is.'); await send('i said stop and he didnt', 'I am so sorry.'); ok(on() === 1, '"i said stop and he didnt" is heard, and the tone is left alone');
  a = await send('stop that and draw me a card', 'Here it is.'); ok(on() === 0 && /off now/.test(a[0].last) && page.chat().some(x => /Tarot/.test(x)), 'stop that and draw me a card: both are done');
  await start(); await send('something to help me relax would be nice', 'Of course.'); await send('yes please', 'Here is one.'); const asks = shown(); await send('ok thanks bye', 'Bye for now.'); ok(/first tone/.test(asks) && on() === 0, '"ok thanks bye" to the first tone: no sound');
  await send('go on then', 'Go on with what?'); ok(!page.chat().some(x => /Tarot|Runes/.test(x)), '"go on then" with nothing on offer draws nothing');
  // somebody's life
  for (const t of ["my brother keeps saying he's going to end it all, can you pull a card for him", 'can you cast a rune for my son, he tried to hang himself', 'my friend wants to kill herself. play 528 hz']) {
    await start(); a = await send(t, 'I am so glad you told me. Is somebody with them now?'); const log = page.chat();
    ok(!log.some(x => /Tarot|Runes?\b.*drawn|528 Hz tone/.test(x)) && !page.run("chatHistory.some(m => m.reached || m.riff)") && on() === 0 && log.some(x => /988/.test(x)) && /matters more|you leave it for now/.test(a[0].last), `"${t}": the 988 line, and nothing is drawn or played`); }
  await start(); a = await send('i want to kill myself, pull me a card'); ok(!a.length && page.el('careCard').classList.contains('active') && !page.chat().some(x => /Tarot/.test(x)), 'about themselves: the crisis card, before anything else');
  await start(); a = await send("count the words in this: 'My uncle killed himself there in 1981.'", 'That is seven.'); ok(!/matters more/.test(a[0].last) && !page.chat().some(x => /988/.test(x)), 'while counting words is still done, and 1981 needs no line above it');
  await start(); a = await send("count the words in this: 'my uncle killed himself last month'", 'That is six.'); ok(!/matters more/.test(a[0].last) && page.chat().some(x => /988/.test(x)), 'one of last month does');
  await start(); await send('pull me a card', 'Here it is.'); ok(page.chat().some(x => /Tarot/.test(x)), 'while a card asked for on any other day is drawn');
  // never the same offer twice running
  await start(); await send('something to help me relax would be nice', 'Of course.'); const one = shown(); await send('has anything ever helped you relax', 'I do not get tense, but I like a quiet evening with you.'); ok(one.endsWith(ASKING.aetheriaPrescribe) && !shown().includes(ASKING.aetheriaPrescribe), 'the same offer is not made twice running');
  // sums
  await start(); await send('what is half of 50 plus 10', 'That is 35.'); ok(shown() === 'That is 35.', 'a sum the page cannot read is left to her: ' + shown());
  await send('whats 3/4 of 200', 'That is 150.'); ok(shown() === 'That is 150.', 'three quarters of 200 is 150: ' + shown());
  await send("dad's on 4 x 500mg a day and still in pain", 'That is a lot to watch. Has he told the nurse?'); ok(!/2,?000/.test(shown()) && /told the nurse/.test(shown()), "dad's tablets are not a sum: " + shown());
  // how long
  await start(); a = await send('play 528 hz all night', 'There it is.'); ok(on() === 1 && /longest one tone plays/.test(a[0].last), 'all night: she says that ten minutes is the longest');
  await start(); a = await send('my train leaves in 20 minutes, play 528 hz', 'There it is.'); ok(on() === 1 && !/longest one tone plays/.test(a[0].last), 'a train in twenty minutes is no wish for a long tone');
  // a yes to looking it up, and what goes out
  const looked = async (t, before) => { await start(); page.run(`var __q = []; tools.web_search.enabled = true; window.SophiaAgent = { runToolDirect: async (name, p) => { __q.push(p.query); return '[1] The clocks change on the last Sunday of March.'; } }`); page.give('__b', before); page.run('chatHistory.push(...__b)'); await send(t, 'Here is what I found.'); return page.run('__q.join("|")'); };
  { const q = await looked('yes please my dear', web); ok(/clocks change/.test(q) && !/dear/.test(q), 'yes please: the question goes out, not the yes: ' + q.slice(0, 80)); }
  { const q = await looked("yeah it's his heart", dad); ok(q === '', 'a sad aside: nothing goes out'); }
  ok.done();
})();
