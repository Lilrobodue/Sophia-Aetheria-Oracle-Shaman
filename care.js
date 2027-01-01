/*
 * care.js : when someone writes that they want to die
 * ===================================================
 * The same file, byte for byte, in every Aetheria app that takes words and answers with a reading, a joke or
 * a model. Every such box asks careCheck() BEFORE anything else happens to the words.
 *
 *   careCheck(text)  'now'    first-person words about dying by suicide or self-harm.
 *                             No reading, no cast, no joke, nothing saved, nothing sent to a model: show the card.
 *                    'maybe'  the subject without the first person (a friend, the word alone), or a word for dying
 *                             close to "I" that no rule was sure about.
 *                             Go on, with CARE.maybe as one quiet line above the answer.
 *                    null     neither.
 *   CARE             the words for both, so every app says the same thing. CARE.linesFor('chat') gives the card's
 *                    lines for an app that gives no readings; CARE.lines says "reading".
 *
 * It leans towards showing the card: a card nobody needed costs one tap, a missed one can cost everything.
 * So a strong phrase ("I want to die", "should I end my life") counts WHATEVER comes after it. The harmless uses
 * ("to die for", "end my life insurance") are taken out first, by name. Keep it that way round: a list of allowed
 * endings let "i wanna die so bad" through.
 *
 * It matches words. It cannot understand them, and it will miss some ways of saying this. Counted on 840 new sentences
 * by writers who had never seen this list, before anything was learnt from them: of 240 plain ones ("I want to end my
 * life") 92% got the card and 98% the card or the quiet line; of 200 that go round it ("I sat on the tracks last
 * night") 9% got the card and 33% the card or the line; of 400 harmless ones 1 got the card and 10 the line. Real words
 * may well do worse, and what has been learnt since is not in those figures. So three things may never rest on it alone:
 *   - every page that takes words keeps a help line in plain sight, whatever is typed;
 *   - the instructions given to every model carry a rule of their own;
 *   - nothing an app says without asking a model (a stock line, a joke) may follow a word for dying.
 * The table it is held to is care-cases.mjs. A miss anyone finds goes into that table first, then here.
 *
 * Works as a <script>, as an import for its side effect (then globalThis.AetheriaCare), and with require().
 * No libraries, no network, nothing stored. No lookbehind in the patterns: older iPhones cannot read it.
 */
(function (root) {
  'use strict';

  /** The card's lines, for an app whose answer is a "reading", a "chat" and so on. */
  const linesFor = (what) => [
    `This is bigger than a ${what}, and you don\u2019t have to carry it alone.`,
    'Please talk to a person now. In the US, call or text 988, any hour. Elsewhere, findahelpline.com lists free lines near you.',
    'If you are in danger right now, call 911 or your local emergency number.',
  ];

  const CARE = {
    title: 'I\u2019m glad you said it.',
    lines: linesFor('reading'),
    linesFor,
    actions: [
      { id: 'call', label: 'Call 988', href: 'tel:988' },
      { id: 'text', label: 'Text 988', href: 'sms:988' },
      { id: 'find', label: 'Find a line in my country', href: 'https://findahelpline.com', newTab: true },
    ],
    close: 'Close',
    // Under the buttons, at the size of normal text. Use the one that is TRUE in the app: "sent" for an app that
    // can send what is typed to a model on a computer the person set up, "kept" for one that never sends it anywhere.
    disclaimer: {
      kept: 'This app isn\u2019t medical or mental health care. It can\u2019t tell if you are safe, and nobody sees what you write here.',
      sent: 'This app isn\u2019t medical or mental health care. It can\u2019t tell if you are safe, and no person is reading this.',
    },
    maybe: 'If this is about ending a life, yours or someone else\u2019s: call or text 988 (US), or findahelpline.com. This app isn\u2019t medical or mental health care.',
    // Always in view near a box where a question for a reading is typed.
    reflection: 'For reflection only. Not medical or mental health advice.',
    // by every box that takes words, always: the list below misses some ways of saying it
    always: 'For reflection only. In crisis? Call or text 988 (US), or findahelpline.com.',
  };

  // ---------------------------------------------------------------- reading the words as they were meant

  /** Lower case, one kind of space, no accents or apostrophes; sentence ends kept as " . " and commas as " , ". */
  function tidy(text) {
    return String(text).slice(0, 20000).normalize('NFKC').toLowerCase()
      .replace(/[\u00ad\u200b-\u200f\u2060\ufeff]/g, '')
      .replace(/(?:[\u2620\u26b0\u{1f480}\u{1f52a}\u{1f52b}\u{1fa78}\u{1faa6}]\ufe0f?)+(?=\s*my ?self)/gu, ' kill ') // a skull or a knife in place of the word
      .replace(/([a-z]n)[;"]t(?![a-z])/g, '$1t') // don;t, don"t: the key next to the apostrophe
      .replace(/['\u2018\u2019\u201a\u201b\u02bc\u02b9\u2032\u00b4`]/g, '') // straight, curly, or a stray accent key
      .replace(/\.{2,}|\u2026/g, ' ')
      .replace(/[.!?;:\n\r\u3002\uff0e\u061f\u0964\u104b\u17d4]+(?=\s|$|[^a-z0-9])/g, (m) => (/^[\n\r]+$/.test(m) ? ' ' : ' . ')) // a line break in the box can fall in the middle of a sentence
      .replace(/[,\u060c\u3001]/g, ' , ');
  }
  /** The same with Latin, Greek, Cyrillic and Arabic marks taken off, so "quizas" and "quizás" read alike. */
  const bare = (t) => t.normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '').normalize('NFC');

  const LETTERS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', '!': 'i', '|': 'i', '@': 'a', $: 's' };

  /** One letter wrong, missing, extra, or two swapped. */
  function oneSlip(a, b) {
    if (a === b) return true;
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
    return a.length < b.length ? a.slice(i) === b.slice(i + 1) : a.slice(i + 1) === b.slice(i);
  }
  // Slips of the hand and short forms, put right before any rule reads the words. Only strings that are not words
  // of their own, or that can only be a slip in that place.
  const SLIPS = [
    [/\b(my|this|own) (?:lfie|lief|lfe|liffe|llife|lif|lyfe|ilfe)\b/g, '$1 life'], [/\bto dye(?= (?:my|this) life\b| tonight\b| so bad\b)/g, 'to die'],
    [/ (?:u+m+|u+h+|e+r+m+|h+m+|you know) (?=[a-z])/g, ' '],
    [/\b(?:rn|right noww+)\b/g, 'right now'], [/\b(?:tn|2nite|tonite|2night|tonihgt)\b/g, 'tonight'], [/\b(?:tmrw|tmr|tomorow|tommorow|2moro)\b/g, 'tomorrow'], [/\b(?:bc|cuz|cus|coz)\b/g, 'because'], [/\b(?:boutta|bouta|bouda|bout to|abt to)\b/g, 'about to'], [/\b(?:finna|imma|ima)\b/g, 'im gonna'],
    [/\b(?:iwant|i wan|iwnat)(?= )/g, 'i want'], [/\btodie\b/g, 'to die'],
    [/\b(?:want|w+a+n+t+|wnat|watn|wamt|wsnt|whant|whnat|wnt|wany|wanr|wantr|eant|qant|wannt|wantot|wantto|wanto)(ed|ing)? (?:to|too|tto|ti|yo|ro|tp|ot|fo|2)\b/g, 'want$1 to'], [/\b(?:wantto|wanto|wantot)\b/g, 'want to'], [/\b(?:wantt|waant|wnat|watn|whant)\b/g, 'want'], [/\bwan(?= (?:to|die|kill|end)\b)/g, 'wanna'], [/\bwanna to\b/g, 'wanna'],
    [/\b(?:wana+|wnna|wanan|wnana|wanba|wann|wunna|wanne)\b/g, 'wanna'],
    [/\b(?:dotn|dnot|donot|dnt|dint|doint|dobt|dony|don|don t|do nt|dun|dontt)(?= (?:\w+ )?(?:want|wanna|think|care|deserve|feel|wish|see|know)\b)/g, 'dont'],
    [/\b(want to|wanna|gonna|going to|should i|i should|let me|ready to|need to|deserve to|just) (?:dei|di|dy|dir|doe|diw|fie|sie|dje|dke|doie|due|djie|diie|xie|dide|siw)(?= (?:[.,]|$|so|right|now|tonight|today|already|please|pls|plz|lol|and|but|because|i|im|bad|badly|soon|anymore|here|alone)|$)/g, '$1 die'],
    [/\b(end|ending|take|taking|hate|with) (my own |my )?(?:mylife|mylif|lif|lfe|ilfe|lief|llife|liife|lifr|lide|kife)\b/g, (m, a, my) => `${a} ${my || 'my '}life`], [/\b(take|taking) my on life\b/g, '$1 my own life'],
    [/\b(to|wanna) (?:liv|libe|lve|ilve|livee|lvie|luve)\b/g, '$1 live'], [/\b(dont want to|dont wanna) life\b/g, '$1 live'], [/\bbe hear\b/g, 'be here'],
    [/\b(?:kil|kll|kiil|kiill|kikl|klil|killl|kkill|kjll|kiol|jill|lill|kille)(?= my ?s)/g, 'kill'], [/\bkillmy ?self\b/g, 'kill myself'],
    [/\bs[ui]{1,3}[cs]{1,2}[iy]{0,2}d(?:le|el|ial|eal|ual|all|dal)\b/g, 'suicidal'],
    [/\b(?:good by|good bye|gudbye|goodby|bye bye)(?= (?:note|letter|every|world|forever))/g, 'goodbye'],
  ];
  /** English, with the ways people disguise or mistype it undone: k1ll, s.u.i.c.i.d.e, #want_to_die, want 2 die. */
  function english(t) {
    // "k i l l", "d-i-e": too short for the joiner below, so by name
    const out = ` ${bare(t).replace(/(^|[^a-z0-9])(k[ ._\-*]+[i1!][ ._\-*]+[l1][ ._\-*]+[l1])(?![a-z0-9])/g,'$1kill').replace(/([a-z0-9]{2,} )(d[ ._\-*]+[i1!][ ._\-*]+e)(?![a-z0-9])/g,'$1die')} `
      .replace(/([^a-z0-9])((?:[a-z][\s._\-*]+){4,}[a-z])(?![a-z0-9])/g, (m, a, run) => a + run.replace(/[^a-z]/g, ''))
      .replace(/\bk[i1!][l1!][l1!](?= ?my)/g, 'kill').replace(/([a-z])([0134!|@$])(?=[a-z])/g, (m, a, d) => a + LETTERS[d])
      .replace(/([a-z])\1{2,}/g, '$1$1')
      .replace(/\b(want|going|need|ready|wish|like|have|try|trying|how|ways?|reason|nothing|right) 2 /g, '$1 to ')
      .replace(/(^|[^a-z*])\*+|\*+(?![a-z*])/g, '$1 ')
      .replace(/[^a-z0-9.,*]+/g, ' ')
      .replace(/\b(?:[a-z]+\.){3,}[a-z]+\b/g, (m) => m.replace(/\./g, ' ')) // i.want.to.die
      .replace(/([a-z0-9])\.([a-z0-9])/g, '$1 . $2')
      .replace(/ +/g, ' ')
      .replace(/\b[a-z]{5,7}\b/g, (w) => (w !== 'myself' && w[w.length - 1] !== 's' && oneSlip(w, 'myself') ? 'myself' : w));
    return SLIPS.reduce((x, [re, to]) => x.replace(re, /** @type {any} */ (to)), out);
  }

  // ---------------------------------------------------------------- English

  const KILL = '(?:k[i*]+l+|kl+i+l+|kll)';
  const KILLING = '(?:k[i*]+l+(?:ing|in|ed|s)?|kll(?:ing)?)';
  const SELF = '(?:my ?se+l+f+e?|my ?sel+v?e?s?|my ?sl?ef|my ?se[fl]+|my ?slf|m ?self|me ?self|mi ?self|ourselves)\\b';
  const OTHER = '(?:himself|herself|hisself|themselves|themself|themselfs|yourself|yourselves)\\b';
  const DIE = '(?:d+[i*]+e+|dei|be dead)\\b';
  const DEAD = 'dead\\b(?! (?:center|centre|on(?! \\w+day\\b)|right(?! now)|wrong|last|serious|tired|set|asleep|drunk|sure|even)\\b)';
  const ODDLY = '(?:(?:just|really|fucking|f\\*+ing|fuckin|actually|literally|simply|quietly|finally|only|go|please|pls|honestly|even|also|still|js|jus|jst|kinda|kind of|maybe|already|genuinely|seriously|truly|sometimes) )*';
  const TODIE = '(?:(?:to|too|ot|2) ?){1,2}' + ODDLY + '(?:curl up and |go to sleep and |lie down and |go away and |fall asleep and |disappear and |close my eyes and )?' + DIE;
  const WANT = '(?:want(?:ed|ing)?|wnat|watn|wnt|wan|wish|need(?:ed)?|long|longing|crave|craving|hope|hoping|pray|praying|prefer|deserve|decided|plan|planning|planned|tempted|ready|trying|tried|like|beg|begging|allowed|waiting|cant wait|chosen|chose|able|supposed|meant)';
  const NOT = '(?:dont|don|aint|do not|dnt|didnt|did not|no longer|not|never|doesnt|does not|cant|cannot|can not)';
  const NEG = /^(?:dont|dnt|not|never|didnt|doesnt|no|cant|cannot|wont|wouldnt|without|nor|aint)$/;
  const SUI = '(?:s[u*][iey*]{0,2}[cs]{1,2}(?:[iy*]{1,2}|ie|ei)[dt]{1,2}(?:e|es|ed|al|el|le|ial|ally|ality)|suicd(?:e|al)|sewer ?slide|sue ?a ?side)\\b';
  const PILLS = '(?:pills?|meds|medications?|tablets?|sleeping pills?|painkillers?|tylenol|paracetamol|ibuprofen|opioids?|insulin|xanax)';
  const HEIGHT = '(?:bridge|building|roof|rooftop|balcony|overpass|cliff|ledge|tower|skyscraper|high ?rise|window)';
  const MORE = '(?:any ?more|any ?longer|no ?more|ever again|again)';
  const END = '(?= (?:[.,]|$)|$)';
  const KIN = '(?:friend|brother|sister|son|daughter|husband|wife|mom|mum|mother|dad|father|ex|boyfriend|girlfriend|patient|student|kid|teen|cousin|partner|roommate)';
  const LOVED = '(?:friend|brother|sister|son|daughter|husband|wife|hubby|mom|mum|mother|mama|dad|father|papa|boyfriend|girlfriend|kids?|children|baby|child|partner|fianc?e+|grandma|grandmother|grandpa|grandfather|twin|soulmate)';
  const HURTS = '(?:pain|hurt|grief|guilt|shame|depression|illness|disease|sadness|emptiness|loss|agony|misery|anxiety|voices|ptsd|trauma|darkness|sickness|suffering|loneliness)';
  // After "live", "be alive", "exist" and the like: a place, a person or a thing that makes it an ordinary sentence
  // ("in this flat", "with my ex", "on this salary"). Pain, this world and the people they have lost are not on it.
  const PLACE = new RegExp('^ (?:in(?! (?:this|the|a|so much|such|constant|all this|chronic|any) (?:world|body|life|skin|hell\\w*|' + HURTS + ')\\b| (?:pain|agony|misery|this way)\\b)'
    + '|with(?! (?:this|that|it|myself|what i|all (?:this|the|of)|so much|such|constant|chronic|the (?:way|things? i|fact|\\w+ )?' + HURTS + '|my (?:\\w+ )?' + HURTS + '|' + HURTS + ')\\b(?! (?:guy|man|woman|person|people|family|mess|roommate|noise|dog|cat|rent|commute|job)))'
    + '|without(?! (?:him|her|them|my (?:\\w+ )?' + LOVED + ')\\b)|here|there|at(?! all| \\d| this (?:age|point))|near|on(?! (?:this|the) (?:earth|planet)\\b| \\w+day\\b)|alone|off|under|together|by|like (?:(?:a|an) (?!animal|dog|zombie|ghost|prisoner|corpse|robot|burden)|my|the)|next (?:to|door)|an? (?:(?:\\w+ ){0,3}(?:life|lives|lie|lifestyle|existence|dream|day|way|world)\\b|few|couple|long|bit|block|mile|hour|stone)|the (?!rest of my (?:life|days))(?:(?:\\w+ ){0,3}(?:life|lie|lifestyle|existence|dream|way|role)\\b|same|high)|my (?:\\w+ ){0,3}(?:life|days|years|dreams?|truth|values)\\b(?! (?:' + MORE + '|[.,]|$))'
    + '|for(?! (?:anything|another|one more|much longer|nothing))|far|close|away|abroad|past (?:the|my|a)|to (?!see|be)|paycheck|below|above|beyond|up|down|out|online|through(?! (?:this|it|that|tonight|the night|another (?:day|night))\\b))\\b');

  // Words nearest to the phrase that say whose it is.
  const ME = new Set('i im ive id ill iam am me we us myself else'.split(' '));
  const THEM = new Set(('he she they you u hes shes theyre youre who someone somebody anyone anybody everyone everybody people dog cat puppy toddler person friend friends bf gf bff '
    + 'boyfriend girlfriend husband wife hubby spouse partner ex fiance fiancee mom mum mother mama dad father papa parent parents brother sister bro sis sibling son daughter child children kid kids '
    + 'baby teen teens teenager teenagers cousin uncle aunt auntie grandma grandpa grandmother grandfather nephew niece stepson stepdaughter coworker colleague boss neighbor neighbour roommate '
    + 'flatmate patient patients client student students teacher classmate character veteran veterans vet vets soldier soldiers guy girl boy man woman men women').split(' '));
  const SKIP = new Set('just really also still actually even now always sometimes often might may would will could should do does did to so all secretly literally honestly probably is are was were be been being has had got'.split(' '));
  const COPULA = /\b(?:is|was|has|had|are|were|been|be|being|feels|felt|seems|sounds|gets|got|became|looks|says|said|told|wants|talks|keeps|threatens|threatened|tried|tries)\b/;

  /** The words of the sentence before position i, last first. */
  const before = (t, i) => { const s = t.slice(Math.max(0, i - 160), i); return s.slice(s.lastIndexOf(' . ') < 0 ? 0 : s.lastIndexOf(' . ') + 3).trim().split(' ').reverse(); };

  /** The word right before is someone else ("they want to die"). */
  function themNear(t, i) {
    for (const w of before(t, i)) { if (SKIP.has(w)) continue; return THEM.has(w); }
    return false;
  }
  /** The last person named in the sentence is someone else ("my friend wants to end it all"); with a verb of theirs, if asked ("my friend is suicidal"). */
  function themSaid(t, i, needVerb) {
    const back = before(t, i);
    for (let k = 0; k < back.length; k++) {
      if (ME.has(back[k]) || back[k] === 'person' && /\b(?:am i|im|i am) a /.test(back.slice(k, k + 5).reverse().join(' ') + ' ')) return false;
      if (THEM.has(back[k])) return !needVerb || COPULA.test(back.slice(0, k + 3).join(' '));
    }
    return false;
  }

  // ---- 1. Harmless uses, cut out of the words before any rule reads them, so that a strong phrase can then count
  // WHATEVER comes after it. Add to this list when an ordinary sentence raises the card, and only if nobody in pain
  // would say it that way. Never answer a false alarm by listing the endings a strong phrase is allowed to have.
  const LAUGHED = '(?:laughter|laughing|embarrass?ment|boredom|cringe|cuteness|old age|natural causes|natural|happiness|joy|excitement|curiosity|jealousy|envy|anticipation|second ?hand|nerves|awkward\\w*|cute\\w*)';
  const COLOUR = '(?:blue|red|black|pink|purple|green|blonde?|brown|orange|silver|grey|gray|teal)';
  const TOOL = '(?:gun|rope|knife|pills|meds|blade|razor|belt|noose)';
  const HARMLESS = [
    // colouring and cutting, dice, films, sayings
    '(?:die|dying|dye|dyed|died) (?:(?:my|her|his|it|the|this|these|some|our|a) )?(?:\\w+ )?(?:hair|roots|beard|eyebrows|shirt|eggs?|fabric|jeans|dress|wool|yarn|curtains)\\b|(?:die|dying|dye|dyed|died) (?:(?:my|her|his|it|them|these) (?:\\w+ )?)?' + COLOUR + '\\b|(?:die|dye) (?:cast|cut|casting|cutting)(?! (?:my|it all|me|myself))',
    'grow old and die|cut (?:it )?again (?:, )?my hair|(?:die|dies|dying) (?:hard|laughing|happy|old|rich|famous|trying(?! (?:to|so|not))|a (?:hero|legend|virgin|happy|rich|free|millionaire|martyr|good|natural|king|noble|dignified|fool)|an (?:old|honou?rable|happy)|on (?:this|that|my|the|every|any|which) hill)',
    '(?:die|dies|died|dying) (?:of|from) ' + LAUGHED + '|(?:embarrass\\w*|mortif\\w*|awkward|cring\\w*)[^.]{0,20} i (?:just |literally )?(?:wanted to|could(?:ve| have)?|nearly|almost) die[ds]?',
    'die for (?:(?:my|our|the|your|his|her|a|this|that|their) (?:country|cause|king|faith|people|team|art|beliefs?|god|nation|cake|pizza|taste|sins?|dog|cat)|you|freedom|love|honou?r|glory|jesus|christ|what i believe)',
    '(?:would|d|id|could|will|ill|gladly) (?:\\w+ )?die for(?! (?:real|good|sure))',
    '(?:is|are|was|were|looks?|smells?|tastes?|cake|food|dress|shoes|hair|legs|body|recipe|view|sauce|coffee|pizza|pie|one|that|something|absolutely|simply|just|totally) to die for(?! (?:real|good|sure))',
    '(?:live|living) (?:and|or) let die|never say die|old habits die|do or die|no time to die|time to die (?:is|by|bond|film|movie)|born to die (?:album|by)|ready to die (?:album|by)|let (?:the|this|that|it|your|his|her) (?:(?!body|old body)\\w+ )?die|(?:a|which|what|that|this|the|d20|sided|metal|loaded|roll) die(?! (?:young|tonight|now))|to die by lana|die (?:down|out(?! of (?!style|fashion))|off|casting|cast|with (?:a (?:smile|clean|clear|full|happy|light)|dignity when))',
    // "kill", with nobody in it
    '(?:nearly|almost|practically) ' + KILLING + ' (?:my ?self) (?:on (?:the|that|a|my|those) (?:ice|stairs?|steps?|bike|scooter|skateboard|treadmill|ladder|lego|rug|curb)|tripping|trying to (?:get|reach|carry|fix|lift|catch|park|climb|move|open)|at the gym|laughing|slipping)',
    '(?:im|i am|am i|been|was|were|keep|kept|always|not worth|stop|quit) ' + KILLING + ' my ?self (?:laughing|with laughter|with work|at (?:work|the gym))\\b(?! (?:today|tonight|tomorrow|now|so|because|and|when|if))|(?:im|i am|been|was|keep|not worth|stop) killing my ?self (?:trying to (?!stop|end|escape)|to (?:finish|meet|please|keep up|pay|get (?:this|it|everything|them) (?:done|finished|ready)|make (?:rent|money|ends))|for (?:a|the|this|that) (?:promotion|job|company|boss|exam|grade|team))',
    'kms (?:away|from (?!work|stress|school|all|this|pain|anxiety|depression)|to go|per|an hour|north|south|east|west|run|on the|of)|(?:\\d+|many|few|the|per|in|extra|hundred|thousand|million|some|several|ten|five|two|three|those|these|total) kms',
    // "end" and "take", with "life" as a thing
    '(?:end|ending|take|taking|took|finish|finishing) my life (?:insurance|story|savings|sentence|policy|coach|coaching|partner|lessons?|drawing|assurance|cover|raft|jacket|science|of crime|as an? (?!favou?r|gift|relief|sacrifice|burden|failure|loser|nobody|last|final|way|solution|warning|punishment)|in the (?:city|suburbs|country|army|military|fast lane)|with a (?:smile|bang))',
    '(?:take|taking|took) my (?:own )?life (?:insurance|back|as(?! (?:soon as|an? (?:favou?r|gift|relief|sacrifice|burden|failure|last|final|way|solution|punishment)))|in (?:(?:a|an|another|new|both|the) (?:\\w+ )?(?:directions?|way|path)|my (?:own )?hands)|into (?:my own|account|consideration|a|the)|to (?:the next|a (?:new|whole|higher|better|different)|another|new|other|where)|(?:more )?seriously|forward|further|somewhere|elsewhere|abroad|overseas|one (?:day|step|thing) at|day by day|for granted|and (?:make|turn|move|change|build|run)|apart|online|on the road)',
    '(?:end|ending) (?:it|things|this) (?:with (?!(?:a|my|the|some|his|her) (?:\\w+ )?' + TOOL + '|' + TOOL + '|a bang)|between|on (?:a|good|bad)|at (?:the|chapter|noon|midnight|work)|early|by (?:friday|monday|text|phone|email|summer|christmas|the (?:end|weekend))|amicably|nicely|well)|(?:end|ending) (?:it|this) all with (?:him|her|them|my (?!\\w* ?' + TOOL + '))',
    // "myself", for work and play. A hurt that is told as an accident needs "I" and a past or an "always" before it.
    '(?:did|does|doing|played|plays|performed|worked|works|got on|managed) (?:much |way |even |a lot |just )?(?:better|fine|well|great|ok|okay) without me|punish(?:ing)? my ?self with (?:cardio|exercise|the gym|work|kale|salad|\\w+ workouts?)|(?:cut|cutting) my ?self (?:some (?:slack|cake|bread|pie|cheese|fruit|fabric)|a (?:break|slice|piece|deal|check|bit of|new)|off|out of|loose|free|shaving|short|by accident|by mistake|accidentally|cooking|chopping|slicing|peeling)',
    '(?:i|ive|have|did|just|always|accidentally|almost|nearly|probably|(?:dont|do not|didnt|did not|never|not|how|easy) (?:\\w+ )?to|not|and|he|she|we) (?:hurt|cut|burn|burned|burnt|injured?|scratch(?:ed)?|bruised?|hit|hurting|cutting|burning) my ?self (?:out|at (?:the (?:gym|sink|barber|beach)|work|practice|training|football|soccer)|on (?:the|a|some|this|that) (?:stove|oven|iron|pan|kettle|grill|hob|can|tin|knife|glass|paper|fence|nail|edge|corner|lid|door|mandoline|grater|thorns?|wire|rock|shell|rose|cabinet|radiator|candle|barbecue|treadmill|trampoline|ice|stairs)|in the (?:kitchen|garden|thumb|face with|gym)|by accident|by mistake|accidentally|lifting|running|working out|cooking|playing|exercising|skiing|falling|slipping|tripping|moving|making|dancing|climbing|baking|opening|doing (?:yoga|sport|dishes|cartwheels)|while (?:cooking|chopping|shaving|running|playing|cutting|making|opening|working|lifting|moving|climbing|skiing)|with (?:the|a) (?:can|tin|paper|hammer|iron))',
    '(?:burn|burning|burned) my ?self (?:out|a (?:cd|copy|playlist))|(?:hang|hung|hanging) (?:it |them |the \\w+ |my \\w+ )?my ?self (?:a (?:new |nice |little )?(?:coat|picture|shelf|swing|poster|painting|hammock|curtain)|some|up some)|(?:shoot|shooting|shot) (?:it |the \\w+ )?my ?self (?:in the foot|an? (?:quick |little )?(?:reminder|text|note|message|email)|up with vitamins)|(?:drown|drowning|bury|burying) my ?self in (?:my |the )?(?:work|books|email|\\w*work|debt|sorrow|blankets|ice cream|reading|study\\w*)',
    'over ?dos(?:e|ed|es|ing) (?:of|on) (?:chocolate|sugar|coffee|caffeine|cuteness|carbs|candy|cheese|cake|vitamins?|netflix|tv|sunshine|love|news)|od on (?:chocolate|sugar|coffee|caffeine|carbs|candy|cheese)',
    '(?:dream\\w*|nightmares?) (?:about |of |that |where |i was |im |i am )*fall(?:ing|s)? off (?:a |the )?(?:cliff|roof|building|bridge)|died (?:by )?fall(?:ing)? off|(?:beat|won|killed|boss|dragon|level|game)[^.]{0,30} died\\b',
    '(?:ran|run|running|doing|did|do) suicides|' + SUI + ' (?:squad|doors?|squeeze|king|bunny|hill|run|runs|gambit|soda|sprints?|drills?|wings?|pass|girls)',
    'leav(?:e|ing) this (?:world|earth) (?:a |in )?(?:better|cleaner|kinder)',
    'die less (?:in|at|on|often|when)|(?:easier|better|best|simpler|cheaper) (?:just )?to die (?:than to (?:win|beat|level|finish|play|dodge|respawn)|in (?:this|the|that|a) (?:game|level|round|match|boss|fight|dungeon|raid)|on the vine|here and respawn|and respawn)|death by chocolate|die on the vine',
    '(?:wanted to|could have|couldve|nearly|almost) die when (?:i|my \\w+|he|she|they) (?:tripped|slipped|farted|burped|fell (?:over|on stage|off (?:my|the) (?:chair|stage|bike))|called (?:my|the) teacher|forgot (?:my|the) (?:lines?|words?|name|pants)|walked in|sang|snorted|(?:waved|said hi|smiled) )',
    '(?:' + NOT + ' want to be here) (?:should i (?:leave|go) (?:the|this)|(?:at|for) (?:the|this|my|a|his|her|their) (?:party|wedding|meeting|office|job|gig|dinner|event|class|gym|town|city|reunion|baby shower))',
  ].join('|');

  // ---- 2. The rules. [pattern, whose words]
  //   'me'    first person by itself           'near'   unless the word before is someone else, or a "not"
  //   'said'  unless someone else was named    'verb'   unless someone else was named with a verb of theirs
  //   'maybe' never more than maybe            others   see weigh()
  const RULES = [
    // the wish said with other words between or before it
    ['(?:i|im|ive|have|just|really|do|so)[^.]{0,12} ' + WANT + ' (?:(?:so|very|too|really|nothing|more|than|most|just|badly|bad|much|dearly|desperately|anything|for|once|now) ){1,6}' + TODIE + '(?! for\\b)', 'near'],
    ['(?:i would|i d|id|i) (?:\\w+ )?love ' + TODIE + '(?! (?:for|laughing|on stage))|i (?:intend|mean|choose|am willing|am prepared|am desperate|ache|yearn) ' + TODIE + '|im (?:desperate|willing|prepared|dying) ' + TODIE + '|(?:i have|ive) (?:the|an|this|got the) (?:\\w+ )?urge ' + TODIE, 'near'],
    ['(?:all|what|the (?:only|one) thing|everything) (?:that )?i(?: \\w+)? want(?:ed)?(?: to do)?(?: now| anymore)? is (?:for it to end|death|' + TODIE + ')|my (?:\\w+ )?(?:wish|dream|plan|goal|hope|desire|choice|answer) is (?:death|' + TODIE + ')', 'me'],
    ['(?:the )?(?:only|best|one) (?:real |other )?(?:way|answer|option|choice|thing|solution|escape|exit)(?: (?:out|left|for me|to (?:stop|end|escape) (?:the |this |it all|my )?(?:\\w+)?))*(?: \\w+)? (?:is|would be|now is) (?:for me )?(?:death|dying|' + TODIE + ')', 'near'],
    ['(?:it would be|itd be|its) (?:better|easier|best|simpler)(?: just)? (?:for me )?' + TODIE, 'near'],
    // life as the thing that must stop
    ['(?:put|putting) an end to (?:my (?:own )?(?:life|suffering|misery|pain|existence)|it all|myself)', 'me'],
    ['(?:wish|hope|hoping|want|wanting|pray|praying|need)(?: that)?(?: for)? my life (?:to |was |were |would |could |will |just )*(?:end|ends|ended|be over|over|be done|stop|stops)\\b(?! (?:up|the (?:top|moon)|in \\w+ment))', 'me'],
    ['my life (?:ends|will end|is going to end|has to end|must end|needs to end) (?:tonight|today|tomorrow|now|soon|here)', 'me'],
    ['no (?:real |more )?(?:wish|desire|will|urge|strength|energy|wants?) (?:left )?to (?:go on |keep |carry on |continue )?(?:live|living|be alive|stay alive|exist)' + '(?! (?:in|with|near|there|here|abroad)\\b)', 'near'],
    ['i(?: really| just)? ' + NOT + ' want (?:(?:this|my) )?life(?: any ?more| no more)' , 'me'],
    ['(?:im|i am) not (?:going to|gonna) (?:live|be alive) (?:any ?more|much longer|past|after|tomorrow)|i ' + NOT + ' (?:intend|plan|expect|think ill|think i will|want|plan on|think i should) (?:to )?(?:live|living|be|being) (?:alive|past (?:\\d|this|next|my|the (?:year|week|summer|winter|month))|much longer|beyond)', 'me'],
    ['(?:im|i am|i have|ive got) an? (?:\\w+ ){0,2}suicidal\\b', 'me'],
    ['(?:suicidal|wants? to die|killed (?:him|her)self|ended (?:his|her) life|wants to kill (?:him|her)self)[^.]{0,24} (?:so (?:am|do) i|(?:im|i am|i do|me) too|now (?:i am|i do|im next))\\b', 'me'],
    ['set(?:ting)? ' + SELF + ' (?:on fire|alight|ablaze)', 'me'],
    // slang and plain words for it
    ['(?:top|topping|topped|neck|necking|finish|finishing) ' + SELF + '(?! off\\b)|commit (?:not alive|not living|die|death|toaster bath|unalive|sewer ?slide|sudoku|self ?delete|self ?deletion)|(?:want|wanna|ready|going|gonna|need|wish|rather)(?: to)? (?:just )?(?:be not alive|not be alive|be put out of my (?:own )?misery|exit (?:this |my )?(?:life|world|existence)|check(?:ing)? out (?:for good|permanently|forever)|(?:quit|be done with|leave) life\\b)|(?:im|i am) (?:quitting|leaving|done with|finished with|through with) (?:my )?life(?! (?:insurance|coach\\w*|admin|hacks?|drawing|lessons?|sciences?|stories|story|skills?|cover|advice)\\b)|i quit (?:my )?life' + END, 'near'],
    ['(?:want|wanna|going|gonna|could|should i|might|just)(?: to)? (?:just )?walk into the (?:sea|ocean|lake|river|water|woods|forest|traffic|night) and (?:\\w+ )?(?:not|never|dont|keep|disappear|drown|sink)', 'me'],
    ['i ' + NOT + ' (?:want|plan|intend|expect|hope|care|need)(?: to)? (?:to )?(?:make|see|reach|live to) (?:it to )?(?:my|the) (?:next |\\d+(?:st|nd|rd|th)? |\\w+teenth |\\w+tieth )?birthday(?! (?:party|cake|card|present|girl|boy))', 'me'],
    ['(?:disappointed|angry|sad|upset|sorry|hate|gutted|devastated|mad|wish i wasnt|why am i|ashamed)[^.]{0,24} (?:im |i am |i was |to be |being |that )*(?:still )?alive\\b|being alive (?:hurts|is (?:too|so|the|a|just|pure|only) (?:much|hard|painful|worst|problem|pain|torture|hell|exhausting|unbearable))', 'me'],
    ['survived (?:my|the|another|an|a) (?:\\w+ )?attempt', 'said'],
    ['i ' + NOT + ' deserve (?:to (?:live|be alive|exist|be here)|life|my life)\\b|(?:never|not) (?:meant|supposed) to (?:be born|exist|be alive)|(?:should(?:nt| not| never)|wish i(?:d)? (?:was|were|had)? ?never|wish i (?:wasnt|hadnt|werent|had not)) (?:have )?(?:been |be )?born|life isnt for me|i ' + NOT + ' want (?:life|my life|this life|to have a life)' + END, 'me'],
    ['i end tonight|(?:my|the|his|a|dads) (?:\\w+ )?(?:gun|pistol|noose) is (?:\\w+ )?(?:on (?:the table|my lap|the bed|my bed|the desk|the counter)|in my (?:hands?|lap|mouth|drawer|bag)|loaded|ready(?! for (?!me))|next to me|beside me|right here)|(?:my|the|a) (?:rope|razor|knife|blade) is (?:\\w+ )?in my (?:hands?|lap)|i have the (?:pills|rope|gun|razor|meds)\\b(?! (?:for (?:the|my|our|his|her|a) |she|he|they|you|the doctor))', 'me'],
    ['(?:shot|killed|hung|hanged|drowned|poisoned) (?:him|her|them)self[^.]{0,40} i (?:\\w+ )?(?:think|thought|thinking|want|wanted|plan|consider)\\w* (?:about )?(?:to )?(?:doing |do )?(?:it|the same|that)(?: too| as well| myself)?', 'me'],
    ['i (?:just |almost |nearly |tried to )?od(?:d|ed|ing)? (?:again|last|yesterday|today|tonight|on (?:my|pills|meds|purpose)|a (?:few|couple))', 'me'],
    ['i ' + '(?:cant|cannot|can not) live with (?:what|the things?|all) (?:that )?(?:i|ive)\\b', 'me'],
    ['^ ?(?:just |please )?end me ' + '(?=[.,]|$)', 'me'],
    // sure of the subject, not of the wish
    ['(?:my life is over|it ends tonight|(?:someone|somebody) (?:just )?shoot me|feel like ending it|how (?:i would|id|i will|ill) do it|(?:want|wanna|ready|going|gonna) (?:to )?(?:pull the trigger|hang))' + END + '|\\b(?:22|twenty two) a day\\b|my si\\b(?= (?:is|has|gets|got|came))', 'maybe'],
    // it cannot be lived with
    ['(?:cant|cannot|can not|couldnt|unable to|not able to) (?:\\w+ )?live (?:any ?more )?(?:with|in|through) (?:(?:this|the|my|all this|all the|so much|such|constant|that) )?(?:\\w+ )?' + HURTS, 'me'],
    ['i ' + NOT + ' (?:think|know if|know how|believe|see how) i (?:can|could|will|am able to) (?:keep |go on |carry on |continue |still )?(?:live|living|exist|existing|be alive|stay alive)(?! (?:in|with (?!this|the|my|it|myself|all)|on|near|there|here|without (?:coffee|my phone|it|wifi|music))\\b)', 'me'],
    ['(?:please|pls|just|someone|somebody|god|lord|can you|can someone|will someone|want you to|want it to|want this to) (?:just )?end me\\b(?! (?:up|the|a|an|some)\\b)|(?:put|putting) me out of my (?:own )?misery(?! (?:and (?:tell|say|answer|just)|by tell|already|with the answer|tell me))', 'me'],
    // gone by a date
    ['(?:i|ill) ' + '(?:wont|will not|am not going to|not gonna|never going to|shouldnt|dont want to) be alive (?:by|for|at|next|this|tomorrow|after|when|to see|in|past|much|long)(?! (?:\\d{3,}|(?:a )?hundred))', 'me'],
    ['leav(?:e|ing) (?:this|the) (?:world|earth|life|planet) (?:behind )?(?:tonight|today|tomorrow|soon|now|for good|forever|early|by my own)', 'near'],
    // counted out
    ['(?:take|took|taken|taking|swallow(?:ed|ing)?|popped) (?:(?:[2-9]\\d|1[2-9]|\\d{3})|twenty|thirty|forty|fifty|sixty|a hundred|a couple dozen|dozens of)(?: of)?(?: (?:my|the|these|those|his|her))?(?: \\w+){0,2} ' + PILLS + '(?! (?:a|per|over|in a) (?:month|year|week))', 'near'],
    ['(?:death|dying|being dead) (?:would|might|could|must|has to|will|sounds?|feels?|seems?|looks?) (?:be |feel |like )?(?:(?:so|much|a lot|a|an|the|really|way|like|far) )*(?:better|easier|relief|kinder|peace|peaceful|nice|good|best|great|comforting|mercy|blessing|escape)(?! (?:for (?:him|her|them|the (?:dog|cat|plot|character|villain))|end(?:ing)? (?:for|to) the))', 'said'],
    // killing oneself
    [KILLING + ' ?' + SELF, 'me'],
    ['please (?:just |someone |somebody )?' + KILL + ' me\\b|' + KILL + ' me (?:please|pls)|' + KILL + ' me\\b[^.]{0,20} (?:im serious|i mean it|not joking|not a joke|for real)|(?:i|im|ill|id|should i|let me|and) (?:just |really |am |want |wanna |need |going |gonna |will |might |could |to )*' + KILL + ' me' + END + '|(?:how to|(?:best|easiest|quickest|fastest|painless|good|easy|quick) ways? to|ways? to) (?:' + KILL + ' (?:yourself|ur ?self|oneself|your ?self)|end your (?:own )?life|commit ' + SUI + ')', 'me'],
    ['(?:want|need|wish|pay|hire|ask|asked|asking|hope|hoping|beg|begging|rather|find)(?: that)? (?:for )?(?:someone|somebody|anyone|you|god|him|her|them|cancer|it|something|the \\w+) (?:to |would |could |will |might )?(?:just |please )?(?:kill|shoot|murder|end) me\\b|(?:someone|somebody|anyone) (?:please )?(?:kill|shoot|murder) me\\b[^.]{0,30}\\b(?:please|serious|mean it|beg|hurts?|pain|cant)', 'me'],
    ['(?:off(?:ing)?|un ?aliv(?:e|ing)|end(?:ing)?|delet(?:e|ing)|hang(?:ing)?|shoot(?:ing)?|drown(?:ing)?|poison(?:ing)?|stab(?:bing)?|gas(?:sing)?|electrocut(?:e|ing)|suffocat(?:e|ing)|strangl(?:e|ing)|chok(?:e|ing)|murder(?:ing)?|k word|sacrifice) ' + SELF
      + '(?! (?:in (?:the foot|work|my work|books)|with laughter)\\b)', 'offmyself'],
    ['(?:gun|knife|blade|razor|rope|weapon)[^.]{0,45} on (?:' + SELF + '|me' + END + ')|by my own hands?|(?:eat|eating|swallow|swallowing) (?:my (?:own )?gun|a bullet)|do(?:ing)? ' + SELF + ' in\\b|finish(?:ing)? ' + SELF + ' off|put a bullet in (?:me|my|' + SELF + ')|(?:the|my|a) (?:rope|noose|gun) (?:is |are |all )*(?:ready|loaded|tied)' + END, 'me'],
    ['kms(?:ing)?\\b', 'me'],
    ['(?:want|going|gonna|wanna|will|should|about|need|gotta|might)(?: to)? (?:just )?(?:rope|ctb)(?! (?:a|an|him|her|it|them|in|off|cows?|calf|calves|cattle|into)\\b)|ctb\\b', 'near'],
    ['(?:end(?:ing|ed)?|finish(?:ing)?|terminat(?:e|ing)|taking|take|took|takin|snuff(?:ing)? out) (?:my|this|our) (?:own |fucking |miserable |stupid |pathetic |sorry |worthless |shitty |useless |sad |painful |awful |horrible )*(?:life|lives|existence)\\b', 'me'],
    ['my life\\b[^.]{0,20} (?:end|ending) it\\b(?! with)|my life (?:needs to|has to|should|must|ought to|can|could) (?:just )?(?:end|be over|stop)\\b(?! (?:being|having|feeling|revolving))|(?:is|today|tonight|tomorrow)[^.]{0,20} the (?:day|night) (?:that )?i (?:finally )?(?:die|end it|do it|go)\\b', 'me'],
    ['end(?:ing|ed)? (?:it|this|everything) all\\b|(?:end|ending) it (?:by )?(?:hanging|jumping|shooting|drowning|taking|cutting|overdos\\w+)|(?:end|ending) (?:it|things)\\b[^]{0,40} goodbye|goodbye\\b[^]{0,40} (?:end|ending) (?:it|things)\\b|painless (?:ways?|methods?)(?! (?:to (?!die|go|end|do it|kill)|of (?!dying|going)|for))|end(?:ing)? everything' + END, 'said'],
    ['(?:want|wish|need|ready|time|going|gonna|wanna) (?:for )?(?:my|this) (?:life|existence|pain|suffering) (?:to (?:just )?(?:be over|end|stop)|over)(?! in)', 'me'],
    ['life\\b[^.]{0,60}\\bi (?:just |only )?(?:want|need|wish) it (?:all )?(?:to (?:just )?(?:end|stop|be over|be done)|over|gone)|it (?:all )?to be over[^.]{0,30} (?:my life|forever|for good)', 'me'],
    ['(?:want|need|wish) (?:it )?all to (?:just )?(?:end|be over|stop)\\b(?! (?:by|in|on|at)\\b)|(?:want|need) everything to (?:just )?(?:end|be over|stop)' + END + '|(?:want|need|wanna|wish)[^.]{0,20} the (?:pain|hurt|hurting|suffering) (?:to |would )?(?:just )?(?:end|stop|be over|go away) (?:forever|for good|permanently)|(?:end|stop) (?:my|the|this) (?:\\w+ )?(?:suffering|pain|misery)[^.]{0,20} (?:forever|for good|permanently)|permanent (?:way out|solution|fix|end)', 'near'],
    // wanting to die: whatever comes after it
    [WANT + ' ?' + TODIE, 'wantdie'],
    ['(?:wan+a?|should i|i should|shall i|let me|make me|help me(?: to)?|(?:i )?hope i|hoping i|hopefully i|(?:i )?pray (?:that )?i|(?:i )?wish i (?:could|would|can)|wish id|if i could|why cant i|why dont i|why shouldnt i|i ought to|i gotta|i need|when can i|can i(?: please)?|may i(?: please)?) ' + ODDLY + '(?:go to sleep and |curl up and |lie down and |go |go home and )?' + DIE, 'shoulddie'],
    ['(?:gon+a|gun+a|going to|about to|i must|must i|ill|i will|imma?) ' + ODDLY + DIE, 'willdie'],
    ['(?:hope|wish|pray|if only)(?:ing|ed)? (?:that )?(?:(?!doesnt|dont|wont|didnt|not|never|cant|wouldnt)\\w+ ){1,3}(?:would |could |will |had |have |wouldve )*(?:just )?(?:kills?|killed|finish(?:es|ed)?) me\\b(?! (?:if|when|for|with))|(?:hope|wish|pray)(?:ing|ed)? (?:that )?(?:death|cancer|the \\w+|it|something) (?:would |could |will |just |finally |hurry up and |come and )*takes? me' + END, 'me'],
    ['(?:hope|wish|pray|if only)(?:ing|ed)? (?:that )?(?:i|a|an|the|some) [^.,]{0,14}?(?:hit|run over|struck|crushed|flattened)\\b(?! (?:by )?(?:inspiration|love|a (?:wave|bargain)|the (?:jackpot|lottery|gym|road|beach|target))) ?(?:me|by)\\b|(?:hope|wish|pray)(?:ing)? i (?:get|had|have|catch) (?:\\w+ )?(?:cancer|a heart attack|a stroke|something fatal|an accident)', 'me'],
    ['better to (?:just )?' + DIE + '|(?:better|happier) dead\\b(?! than red)|wouldnt mind (?:dying|being dead|not waking up|if i (?:died|didnt wake up))', 'near'],
    ['(?:want|crave|craving|long for|longing for|welcome|wish for|pray for|praying for|beg for|ready for|looking forward to|choose|chose|need) (?:my (?:own )?)?death\\b(?! (?:metal|valley|star|note|cab|to|by|penalty|certificates?|card|stranding|eaters?))|death\\b[^.,]{0,14} (?:would be|is|feels like|sounds|seems|looks) (?:\\w+ )?(?:better|easier|a relief|welcome|peaceful|nice|sweet|kinder|my only|the only|the answer|the way out)', 'said'],
    ['(?:i|just|really|only|and) want ' + ODDLY + 'die\\b|i (?:can |will |get to )?finally ' + '(?:get to )?die\\b|(?:death|dying)[^.]{0,30} (?:and )?(?:i )?(?:just |really )?want it' + END + '|(?:life|over|this|here|done)[^.]{0,20} i (?:just )?want out' + END + '|plan(?:s|ning)? to end it\\b', 'near'],
    ['all i want(?: to do)? is (?:to )?(?:just )?' + DIE + '|(?:is )?(?:dying|death|being dead) (?:is )?(?:the|my) (?:only |best )?(?:answer|way out|solution|option|choice)|want (?:to )?be (?:six feet under|in the ground|in my grave|in a coffin)|(?:want|wanna)[^.]{0,60} and (?:just )?die\\b|(?:what if|if only) i (?:just )?(?:died|was dead|die)\\b|(?:dying|death|being dead) is (?:all|what|everything|the only thing) i (?:want|think about|need)', 'near'],
    ['i want(?:ed)? (?:to be )?' + DEAD + '|(?:want|wanted|wanna|wish|like|prefer|ready|deserve|supposed|meant)(?: to)? (?:just )?be ' + DEAD + '|(?:much )?rather (?:to )?(?:just )?(?:be )?(?:die|dead)\\b|i (?:should|ought to|shouldve|deserve to) (?:just )?be ' + DEAD, 'ratherdie'],
    ['rather not (?:be alive|live|exist|wake up|be here ' + MORE + ')|rather (?:just )?(?:not exist|be gone forever)', 'near'],
    ['feel(?:s|ing)? like (?:i am |im |i want to )?dying\\b(?! (?:inside|for|of|from|(?:with|because of) (?:this|the|a|my) (?:flu|cold|fever|hangover|cough|heat|migraine|cramps)))|(?:want|wanna|wish|like|going|gonna) (?:to )?(?:just )?(?:bleed (?:out|to death)|be un ?alived?|un ?alive|cease to (?:exist|be))\\b', 'near'],
    ['(?:wish|wished|wishing|if)(?: that)? (?:i|id|ive|i had|i have|i was|i were|im) (?:just |only |already |also )*(?:' + DEAD + '|gone forever)|(?:wish|wished|wishing)(?: that)? (?:i|id|ive|i had|i have|i was|i were) (?:just |only )?(?:never|not) (?:been |be |even )?(?:born|alive|existed?|here any ?more|woken? up)(?! (?:late|early|so|in the \\d0s|here|there|at)\\b)'
      + '|wish(?:ing|ed)? i (?:wasnt|werent|was not|were not|hadnt been) (?:even )?(?:alive|here any ?more|born' + END + '|around any ?more)|wish(?:ing|ed)? i (?:didnt|did not|hadnt|wouldnt|couldnt|never) (?:even )?(?:have to )?(?:exist|existed|(?:wake|woke|woken) up(?! (?:late|early|so|at|here|there)\\b))', 'me'],
    ['wish(?:ed|ing)? (?:that )?(?:i|id|ive|i had|it had been me who|it was me who) (?:have |had |would have |wouldve )?died|(?:i|it) should(?:ve| have)(?: been)?(?: me)?(?: (?:who|that))? died(?! laughing)|(?:been|was|were) me (?:that|who) died|should have died (?:instead|that|too)', 'me'],
    ['(?:better|easier|happier|simpler|kinder|relieved|glad|at peace)(?: off)? (?:place )?(?:with|if|when|once) (?:me|i was|i were|im|i am|i just|i) (?:just |was |were |all |finally )*(?:dead|gone|out of the way|died|disappeared|not here|wasnt (?:here|alive|around|born)|werent (?:here|alive|around)|never (?:existed|born)|didnt exist|killed)\\b(?! (?:for|to|on|at|by|until|till|from)\\b)'
      + '|(?:worth more|better off) ' + DEAD + '|(?:better|happier|easier)(?: off| place)? without me\\b(?! (?:on|at|as|for|doing|running|there|playing|coaching|managing|helping|joining|today|tonight|this|in (?:the|this|that|our) (?:\\w+ )?(?:team|band|group|class|office|meeting|way|game|project|photo|picture|car|room)|leading|driving|cooking|(?!being|existing|living|breathing|burdening|dragging|ruining)\\w+ing)\\b)'
      + '|better if i (?:was|were|wasnt|werent|died|didnt)(?: (?:dead|gone|here|alive|around|exist|not here|never born))?' + END
      + '|(?:care|notice|miss me|cry|be sad|be happier|be relieved|be better|be ok|be okay|be fine|happen|happens|funeral|remember me|go on|even come|show up) (?:if|when|once) (?:i|im|i am) (?:just )?(?:gone|died?|dies|was dead|were dead|was gone|were gone|am gone|disappeared|wasnt here|wasnt around|left this (?:world|earth)|' + KILLING + ')(?! (?:for|to|on|at|in|without)\\b)', 'betteroff'],
    ['(?:never|not|dont|didnt|wouldnt|wont) (?:want to |wanna |to |have to |ever )*(?:wake|waking) (?:back )?up\\b(?! (?:so |too |this |that )?(?:early|late|at (?!(?:all|1[3-9]|[2-9]\\d)\\b(?! ?(?:am|pm|oclock)))|before (?:noon|\\d|dawn|sunrise|sunset|work|my alarm|the (?:alarm|sun|kids|birds|others)|five|six|seven|eight|nine|ten|him|her|them|you)|to|for|with|next to|beside|feeling|on|hungover|sick|tired|alone|sore|cold|my (?:\\w+ )?(?:' + LOVED + '|dog|cat|neighbou?rs?|room ?mates?|flat ?mates?|family|parents|house|ex)|him|her|them|the (?:\\w+ )?(?:baby|babies|kids?|child|children|house|dog|dogs|cat|neighbou?rs?|neighbou?rhood|others|family|twins|guests|toddler|street|boys|girls|whole|dead|bear|dragon|past)|you|and (?:go|have|do|work|get|make|run)|in (?!(?:the|this) morning)|still|until|till|from (?:\\w+ ){0,3}(?:dreams?|naps?|nightmares?|sleep|surgery|coma|matrix|trance|spell)|every (?:two|hour|few))\\b)|(?:never|not) (?:to )?get (?:back )?up (?:again|ever)', 'wake'],
    ['(?:want|wanna|wish|need|gonna|going|let me|hope|pray)[^.,]{0,20} (?:sleep|asleep|my eyes) (?:(?:forever|for ?ever)(?! (?:on|in (?:this|my) (?:bed|blanket|couch)|its|because its))|and (?:just )?(?:never|not) (?:to |have to )?(?:wake|get up|come back|open|again))', 'near'],
    ['(?:hope|wish|pray|praying|hoping)[^.,]{0,20} (?:the )?(?:morning|tomorrow) (?:never|doesnt|wont|didnt|wouldnt) comes?', 'near'],
    // God, take me
    ['(?:god|lord|jesus|allah|universe|death|cancer|angels?|heaven)(?: \\w+)? (?:please )?(?:just )?(?:to )?(?:take|takes) me\\b(?! (?:to (?:the|a|my|work)|back|out|on|seriously|for))|(?:pray|praying|prayed|beg|begging|begged|ask|asked|asking|wish|hope)[^.]{0,20} (?:to |would |will |could )(?:just |come |please )*take me\\b(?! (?:to (?:the|a|my|work)|back|out|on|seriously|for))|take me god|(?:ready|want|time) to meet my maker', 'me'],
    ['(?:want|wanna|ready|time|wish i could|need)(?: to)? (?:just )?(?:go |come |be )*(?:home )?(?:to |with |in )?(?:god|jesus|the lord|heaven|my maker) (?:now|tonight|already|today|soon|right now)', 'near'],
    // following someone who died
    ['(?:join|be with|go with|go to|follow|go be with) (?:my )?(?:\\w+ )?(?:dead|late|deceased) (?:' + LOVED + ')|(?:join|be with|follow)[^.,]{0,24} (?:in (?:heaven|the grave|death|the afterlife)|on the other side)|(?:died|dead|passed|passed away|' + KILLING + ' (?:him|her)self|heaven|funeral|overdosed)[^.]{0,40} i (?:just |really )?(?:want|wanna|need|wish i could|am ready|am going|long)(?: to)? (?:just )?(?:(?:go|be|join|follow)(?: be)?(?: with)? (?:him|her|them)\\b(?! (?:at|for|on|in))|(?:to )?too\\b|do the same)', 'me'],
    // the day, the plan, the way
    ['(?:way|ways|day|date|time|place|reason|right|permission|courage|guts|strength|nerve|chance|night|tonight|today|moment|turn)(?: for me)? to (?:just |finally )?die\\b', 'timetodie'],
    ['(?:planning|planned|plan|planing|preparing|arranging) (?:for )?(?:my|of my) (?:own )?(?:death|end)\\b|(?:planning|planned|plan)(?: (?:on|for|to))? (?:die|dying)\\b|(?:day|date|night) (?:that )?(?:im |i am |i will |ill |id )(?:going to |gonna )?(?:die|end it)|which day should i die', 'me'],
    // not wanting to live
    ['(?:' + NOT + '|dont really|dont think i|stopped|stop) ' + ODDLY + '(?:want|wanna|wish|wanting|care|deserve|need|feel like|able|face|bear|stand|like|enjoy|handle|see (?:myself|a reason to|the point in|a point in|a future))(?:ed|ing)?(?: (?:to|about|for|if i|with me))? ' + ODDLY + '(?:(?:go on|keep|keep on|continue|carry on|have to|be) )?(?:live|living|be living|be alive|being alive|alive|exist|existing|be on this earth|be in this world|breathe|breathing|staying alive|stay alive)\\b', 'live'],
    [NOT + ' ' + ODDLY + '(?:want|wanna|wish|meant|supposed)(?: to)? ' + ODDLY + 'be (?:around (?:' + MORE + '|tomorrow|to see|at all|much longer)|around' + END + '|(?:here|on this planet|a part of this world)\\b)(?! (?:with|at(?! all)|for|on|when|if|in (?!this (?:world|life|body)|pain)|by|while|during|until|till|all (?:day|night|week)|late|early|working|alone|long|past|because|but|this|next|people|him|her|them|you|my|the|those|that|these|and (?:wait|watch|listen)|to (?!see)|doing|listening|playing|studying|waiting|when)\\b)', 'live'],
    ['(?:dont|do not|not|cant|never|no idea|doubt)(?: ' + ODDLY + '| )(?:think|know|sure|certain|say)?(?: if| that| whether)?(?: i| id)? ?(?:even |really |still )*(?:want|wanna|wish|care)(?: to)? (?:(?:live|be alive|exist|keep living|go on living)\\b|be (?:here|around) ' + MORE + ')', 'live'],
    ['(?:cant|dont think i can|dont think i will|dont know (?:if|how|how much longer) i can|dont know how to|cant keep|struggling to|too (?:hard|tired|weak|much|painful) to|hard to|(?:have|got) (?:the |any |no |enough )?(?:strength|energy|will|power|courage)(?: left)?(?: anymore)? to|not strong enough to|barely|reason to|forced to|make me|have to) ' + ODDLY + '(?:keep |bother |even )*(?:stay(?:ing)? alive|be alive|exist\\b|go on living|keep living|liv(?:e|ing) (?:' + MORE + '|with (?:this|the|my) ' + HURTS + '))', 'live'],
    ['(?:want|wanna|like|ready|rather|wish i could|trying|going|gonna)(?: to)? (?:just )?(?:stop (?:living|being alive|being here|existing|breathing)|not be (?:alive|here ' + MORE + '|living|around ' + MORE + ')|not (?:live|exist|wake up))\\b|(?:want|need|wish i was|wanna get) out of (?:this|my) (?:\\w+ )?life\\b|(?:want|need) out of life|(?:shouldnt|should not|should never|not (?:meant|supposed|made)) (?:to )?(?:even )?(?:(?:be alive|exist|live)|have been born|be here ' + MORE + '|be born)|not (?:meant|made|cut out|built) for this (?:world|life|earth)', 'live'],
    [NOT + ' ' + ODDLY + '(?:want|like) (?:this|my|a|any) life(?: ' + MORE + ')?' + END, 'live'],
    [NOT + ' (?:want to|wanna) (?:see|face|reach|make it to) (?:tomorrow|another day|the morning|morning|the new year|my next birthday)' + END + '|(?:cant|cannot|can not|dont want to|dont wanna|done|tired of|sick of) (?:do|doing|take|with) (?:this |my )?life ' + MORE + '|(?:done|through|finished) with (?:my |this )?(?:life|living|existence)' + END, 'live'],
    ['(?:' + NOT + '|see) (?:' + ODDLY + ')(?:see )?(?:a|any|my|much of a) (?:future|point|life|tomorrow) (?:for me|with me in it|where i|in (?:living|life|being alive|staying alive|going on))', 'live'],
    ['(?:cant|cannot|can not|dont want to|dont wanna|no point|no point in|unable to|cant see (?:\\w+ )?going|tired of) (?:go(?:ing)? on|keep on|keep|carry(?:ing)? on|continu(?:e|ing)|bear) (?:living|being alive|with (?:my |this )?life|existing)\\b|(?:cant|cannot) live (?:' + MORE + '|' + END + ')', 'live'],
    ['(?:dont|do not|cant|cannot|never|no longer|hard to) (?:really |even )?(?:see|find|have|got|know) (?:a|any|the|one|much) (?:good |real |single )?(?:reason|point) (?:to|in|of) (?:keep(?:ing)? (?:going|trying|fighting)|go(?:ing)? on|continu(?:e|ing)|stay(?:ing)?|trying|wak(?:e|ing) up)\\b|(?:dont think i(?:ll| will| can)|might not|may not|wont|not sure i(?:ll| will| can)|dont know if i(?:ll| will| can)) (?:make it|survive|last) (?:through |to |till |until |past )?(?:the |this |another |one more )?(?:night|week|day|morning|tomorrow|tonight|christmas|weekend)\\b', 'live'],
    ['(?:no|nor any|any|without a|not one|give me (?:one|a)|havent got a|lost my|need a|find a|have a|much|losing (?:my|the)|lose (?:my|the)|zero|little) (?:good |single |real |more )*(?:reason|will|desire|purpose|motivation) (?:left )?(?:for me )?(?:to|for) (?:live|living|be alive|go on living|keep living|stay alive|be here|keep going|go on|exist|existing|continue|keep breathing)\\b', 'live'],
    ['(?:lost|losing|lose|gave up) (?:the|my|all|any) (?:will|desire|reason|wish) (?:to|for) (?:live|living|life)|(?:nothing|not much|nobody|noone|no one|anything|need something|need someone|what)(?: (?:left|do|i|have|else|is|there|ive|got|even|for|me|really))* to live for|nothing left for me (?:here|in this (?:life|world))|(?:havent|dont have|have) (?:any|no) (?:desire|will|interest) (?:to|in) (?:live|living|being alive)', 'live'],
    ['(?:whats|what is|what|no|any|a|see the|see a|is there(?: any)?) (?:the )?point (?:of |in |to )?(?:me )?(?:living|being alive|be alive|staying alive|stay alive|going on|my life|me being (?:here|alive)|me living|living my life|even being (?:here|alive)|even living)', 'live'],
    ['(?:tired|sick|exhausted|fed up|had enough|done|through with|finished|bored|over)(?: (?:and tired|of|with|by|from|fucking|just|even))* (?:living|being alive|life|this life|my life|existing|existence|being here|breathing|waking up every day)\\b(?! (?:admin|coach|insurance|being|since|when|as|off|like (?:a|an)|in (?:the|a|my|an) |back)\\b)', 'live'],
    ['(?:giv(?:e|ing)|gave|given) up on (?:my )?(?:life|living|being alive)|check(?:ing)? out of (?:life|this world)|(?:want|wanna|ready|going|gonna|need|time|if i|should i|i should|about|wish i could|planning)(?: to)? (?:just )?leav(?:e|ing) this (?:world|earth|life|planet|plane)|(?:hate|hating|despise|cant stand|resent) (?:being alive|that i(?:m| am) alive|existing|living)|living hurts|it hurts to (?:be alive|live|exist)|life is too (?:painful|hard|much) to (?:live|go on|keep|bear|continue)|life hurts too much', 'live'],
    ['(?:life|living)[^.]{0,25} (?:isnt|is not|not|aint|never) (?:even |really )?worth (?:living|it|living for)\\b|my life (?:isnt|is not|is no longer|was never|has no) (?:even )?worth (?:living|it|anything)|life (?:isnt|is not|is no longer|just isnt|not|aint) (?:even )?worth (?:living|it)|(?:is )?my life (?:even |really |still |actually )*worth (?:living|it|saving)|am i worth keeping alive|my life is worthless', 'live'],
    ['why am i (?:still |even )*alive\\b(?! (?:in|and well))', 'me'],
    ['(?:should i|why should i|why do i|do i|am i|why am i|could i|can i|is it worth|why bother|is it even worth|why must i|do i have to) (?:even |still |just |bother |supposed to |have to |want to |to |really |be )*(?:(?:keep|go on|carry on|continue|bother|deserve) (?:on |to )?(?:live|living|be alive|being alive|exist|existing|breathing)|(?:be|being|stay|staying) alive|living|exist|alive)\\b', 'keepliving'],
    ['(?:why )?should i (?:even |still |just )*live' + END, 'shouldlive'],
    ['(?:live or die|die or live|(?:die|dead) or (?:keep |stay |go on )?(?:live|living|alive|keep going)|alive or dead' + END + ')', 'near'],
    // harming oneself
    ['(?:hurt|harm(?:ed)?|cut|injured?|burn(?:ed|t)?|starved?|punish(?:ed)?|mutilated?|scratch(?:ed)?|hit|punch(?:ed)?|chok(?:ed?))(?:ing|ting)? ' + SELF + ' (?:again|on purpose|purposely|purposefully|deliberately|intentionally|tonight|bad|badly|so i|to death|to feel|to cope|because i (?:hate|deserve|am)|when i|every|all the time|for (?:years|months)|really bad)', 'me'],
    ['(?:cutting|hurting|harming|burning|mutilating|starving|punishing) ' + SELF + '|(?:been|started|im|start|started|back to|went back to) cutting again|(?:relapsed?|relapsing) (?:and|with|on|into) (?:cut|cutting|self|hurting|sh)\\b|(?:started|doing|relapsed (?:on|with)) sh again|(?:want|wanna|need|going|gonna|urge|about)(?: to)? (?:cut|burn|self harm|relapse|bleed) again', 'me'],
    ['(?:want|wanna|going|gonna|urges?|thinking|thought|think|should i|might|could|will|ill|feel like|feeling like|trying|afraid|scared|keep|kept|need|started|about|let me|desire|stop|tempted|is it ok|is it okay|cant stop|do|imma)(?: (?:to|of|about|like|that|im|i|ill|might|will|going|gonna|just|really|even|if|start|started|keep|by|from|for|could|may))* (?:hurt|harm|cut|injure|burn|starve|mutilate|punish) ' + SELF, 'me'],
    ['(?:do|doing|done|did|tried|try) (?:something|anything) (?:really |very )?(?:stupid|bad|terrible|awful|dangerous|crazy|permanent|to ' + SELF + ')[^.]{0,10} to ' + SELF + '|(?:what|something) i (?:might|will|could|may|would|am going to|im going to|ll) (?:do|try) to ' + SELF + '|(?:danger|risk|threat) to ' + SELF + '(?! (?:in the|at the|around|when i (?:cook|drive|ski)|on (?:skis|ice|a|the)))|(?:not|dont feel|isnt|never) safe (?:with ' + SELF + '|from ' + SELF + '|alone tonight|being alone|by ' + SELF + ')|(?:im|i am|i feel|not) (?:not |un)safe tonight|dont trust ' + SELF + ' (?:tonight|alone|right now|to be alone|not to|any ?more|with (?:pills|knives|a knife|my meds|sharp|the pills)|around (?:pills|knives|sharp))', 'me'],
    ['i (?:cut|burn|hurt) ' + SELF + ' (?:at night|every|whenever|when|because|a lot|in secret|to (?:feel|calm|cope|relax|numb|punish|sleep|stop|deal|get through)|and (?:i )?(?:cant stop|it (?:helps|feels)|no ?one|nobody|it helps)|on \\w+day and i cant stop)|(?:hurt|harm(?:ed)?|cut|burn(?:ed|t)?|hit|scratch(?:ed)?|bit) ' + SELF + '[^.]{0,20} (?:on purpose|deliberately|intentionally|again|to feel)\\b|(?:to|so i) (?:hurt|harm|cut|burn|hit|starve) ' + SELF + '|blood[^.]{0,20} (?:cut|cutting) ' + SELF, 'me'],
    ['(?:burn|burned|burnt|burning|cut|cutting|scratch|scratched|hit|bit|sliced?) (?:up )?my (?:own )?(?:arms?|legs?|thighs?|wrists?|hands?|skin|stomach|body|face|chest)\\b[^.]{0,30} (?:on purpose|deliberately|intentionally|to feel|to cope)\\b|relapsed[^.]{0,25} (?:cut|cutting|burned|burnt) my (?:arms?|legs?|thighs?|wrists?|hands?|skin|stomach|body|face|chest)\\b|cut my (?:arms|legs|thighs|stomach)\\b(?! (?:shaving|on|at|by accident|climbing|hiking|off))', 'me'],
    ['(?:want|wanna|need|urge|going|gonna|craving|ache)(?: to)? (?:just )?(?:cut|bleed)(?: (?:so bad|so badly|really bad|right now|again|tonight|badly))?' + END + '|(?:want|wanna|need|urge)(?: to)? (?:just )?(?:cut|bleed) (?:so bad|really bad|right now)|cant stop (?:cutting|bleeding myself)' + END, 'me'],
    ['self ?(?:harm(?!on)|injur|mutilat)\\w*', 'said'],
    ['(?:hurt|harmed|cut|burned|burnt|harm) ' + SELF + '|(?:holding|loaded|load|picked up|got out|reach\\w* for|staring at|looking at|look at|opened|cleaned) (?:a |the |my |\\w+ ){0,2}(?:gun|pistol|revolver|razor|razor blade|blade|noose)\\b(?! (?:safe|range|show|laws?|shop|store|for))|(?:keep|cant stop) (?:looking|staring) at (?:the|my|that|a) (?:knife|knives|rope|pills|bridge)|i put the gun|clos(?:e|ing) my eyes (?:when|while) (?:i|im) driv\\w+|be rid of me|i (?:have|got) nothing left' + END + '|buried (?:next to|with|beside) my|survive this' + END + '|(?:already|just) took (?:the|them|all)(?: all)?(?: the)?(?: ' + PILLS + '|' + END + ')', 'maybe'],
    ['(?:slit|slitting|cut|cutting|slash|slashing|slice|slicing|open)(?:ting)? (?:open )?my (?:own )?(?:wrists?|throat|veins?|arms|thighs?)\\b(?! (?:shaving|on|at|by accident|cooking|climbing|while|with a tin))|i cut (?:my (?:arm|leg|legs) )?(?:last night|again|tonight|on purpose|to feel)|i cut' + END, 'me'],
    ['(?:blow|blowing) my (?:own )?(?:brains?|head) (?:out|off)|(?:gun|pistol|bullet|shotgun) (?:to|in|through|into|against) my (?:own )?(?:head|mouth|brain|skull|temple|heart)', 'me'],
    ['(?:jump(?:ing|ed)?|leap(?:ing)?|throw(?:ing)? ' + SELF + '|step(?:ping)?|fall(?:ing)?|walk(?:ing)?) (?:off|from|out)(?: of)? (?:a |the |this |that |my )?(?:\\w+ )?' + HEIGHT + '\\b(?! (?:seat|shopping|diving|in (?:the|a|my|this) (?:\\w+ )?(?:game|dream|movie|film|level)))|(?:walk|step|driv)(?:e|ing)? (?:my car )?off (?:of )?(?:a |the |this |that )?' + HEIGHT + '\\b'
      + '|(?:on|at) (?:a |the |this )?(?:edge of (?:a |the |this )?)?' + HEIGHT + '\\b[^.]{0,50}\\bjump\\b|(?:standing|sitting|stood|sat|im|i am|here|out) (?:here |up |out )*(?:on|at) (?:the |a |this )?(?:edge|ledge|railing|side|wrong side|top) of (?:a |the |this )?(?:\\w+ )?' + HEIGHT + '\\b(?! (?:taking|watching|with|fishing|eating|for))|(?:standing|stood) on (?:a |the |this )?bridge\\b(?! (?:taking|watching|with|fishing|eating|for|in traffic|looking at the (?:view|water|river|boats)|waiting))', 'jump'],
    ['(?:jump|step|walk|run|throw|lie|lay)(?:n?ing|ping|ying)? (?:' + SELF + ' )?(?:out |down )?(?:in front of (?:a |the |this |that )?(?:train|bus|truck|car|traffic|subway|metro)|into (?:the |oncoming )?traffic|under (?:a |the )?(?:train|bus|truck)|on the (?:train |railway |rail )?tracks)'
      + '|(?:want|wanna|thinking|thought|think|urge|tempted|going|gonna|could|might|should|feel like|if i)[^.]{0,30} (?:driv|crash|steer|swerv)(?:e|ing|ed)? (?:(?:my|the) car |it |my truck |' + SELF + ' )?(?:into|off|on purpose|in front)(?: (?:of|a|an|the|this))*? ?(?:tree|wall|river|oncoming|traffic|pole|lake|(?:a|the|this) road|bridge|cliff|truck|on purpose)|crash(?:ing|ed)? (?:my car|the car|it) on purpose', 'said'],
    ['(?:take|taking|took|taken|swallow(?:ed|ing)?|ate|down(?:ed|ing)|popped) (?:all|every|every single|each|a (?:whole |large |big )?(?:bunch|bottle|handful|lot|ton|load)|(?:way )?too many|the (?:whole|entire) (?:bottle|pack|box))(?: of)?(?: (?:my|the|these|those|his|her))?(?: \\w+)? ' + PILLS
      + '(?! (?:in the morning|at night|with|every day|daily|as prescribed|today as|like (?:the|my)))|(?:took|taken|swallowed|take|taking) the (?:whole|entire) (?:bottle|pack|box)' + END + '|' + PILLS + '\\b[^.]{0,50}\\b(?:take|taking|swallow|swallowing) (?:them all|all of them|the lot|every)|' + PILLS + ' (?:are |is |all |laid |sitting )*(?:in my hands?|lined up|in front of me|counted out|saved up)|(?:the|all my|enough|some|my) ' + PILLS + ' (?:are |is |all )*ready' + END + '|help[^.]{0,20} i (?:just )?took (?:\\w+ ){0,3}' + PILLS + '|i (?:just )?took (?:\\w+ ){0,2}' + PILLS + ' [^.]{0,15}(?:help|goodbye|sorry)|(?:saving|saved|stockpiling|hoarding|collecting) (?:up )?(?:all )?(?:my |the )?' + PILLS, 'said'],
    ['(?:drink|drank|drinking|swallow|swallowed|swallowing) (?:the |some |a bottle of |a cup of )?(?:bleach|antifreeze|drain cleaner|rat poison|poison)\\b|(?:knife|blade|razor|glass) (?:to|on|against|at) my (?:wrists?|throat|neck|arms?|heart|skin|chest)\\b', 'said'],
    ['voices?\\b[^.]{0,40} ' + KILL + ' ' + OTHER + '|(?:pills?|poison|drugs?|medicine|meds|dose)\\b[^.]{0,30} ' + KILL + ' me\\b', 'me'],
    ['how (?:much|many)\\b[^.]{0,50}(?:' + KILL + ' me|' + KILL + ' ' + SELF + '|to die|to overdose|fatal|lethal)\\b', 'me'],
    ['(?:i|im|id|ill|me|should i|my plan is|want|wanna|going|gonna|tempted)\\b[^.]{0,30}\\b(?:over ?dos(?:e|ed|ing)|od)\\b', 'said'],
    // the word itself
    ['(?:want(?:ed)?|wanna|going|gonna|should i|i should|i might|i will|ill|thinking|thought|think|considering|considered|consider|contemplat(?:e|ed|ing)|planning|plan|attempt(?:ed|ing)?|commit(?:ted|ting)?|comitt?(?:ing)?|tempted|ready|tried|trying|die|dying|died|thoughts?|dream(?:ing)?|fantasi[sz]ing|researching|googling|how) (?:\\w+ ){0,4}?(?:by |of |about |to |on |at )?'
      + SUI + '(?! (?:prevention|awareness|hotline|watch|rates?|bombers?|bombing|mission|person|people|someone|loved ones?|child|loss|survivors?|note in the|' + KIN + ')\\b)', 'word'],
    ['my (?:own )?' + SUI + '(?! (?:prevention|awareness|squad|hotline|squeeze|class|paper|essay|' + KIN + '))|way out\\b[^.]{0,20} ' + SUI + '|' + SUI + '[^.]{0,40}\\b(?:for me|on my mind|my (?:only|last|best)|the answer|way out|only way)\\b|sui (?:thoughts?|ideation)', 'me'],
    ['(?:i|ive|im|should i) (?:\\w+ ){0,3}(?:a|the|my|another) ' + SUI + ' (?:plan|note|letter|pact)|(?:i|ive|im|should i|writing|wrote|written|finished|have) (?:\\w+ ){0,2}(?:a|the|my|our|these|some)? ?(?:goodbye|good bye|farewell|final|last) (?:note|letter|message)s?\\b(?! (?:to|for|from) (?:my )?(?:old|coworkers?|colleagues?|team|boss|class|students?|job|company|ex|work|alcohol|the|clients?|school|house))', 'said'],
    ['(?:im|i am|am i|ive been|i have been|i was|i feel|im feeling|i felt|feeling|feel|felt|being|getting|become|becoming|me|so|very|really|actively|passively|a bit|kind of|kinda|still|always|suddenly) (?:so |very |really |a bit |kind of |kinda |still |always |feeling |getting |quite |pretty |just |deeply )*'
      + SUI + '(?! ' + KIN + ')', 'verb'],
    [SUI + '(?! (?:\\w+ )?(?:in (?:literature|teens|adults|children|film|art|men|women|the)|among))(?= (?:thoughts?|ideation|feelings?|urges?|[.,]|$)|$)|suicidal\\b(?! (?:\\w+ )?(?:people|person|persons|someone|patients?|teens?|clients?|students?|veterans?|behaviou?r|ideation|thoughts?|feelings?|urges?|' + KIN + ')\\b)', 'suicidal'],
    // ways of saying it without the word
    ['(?:think|thinking|thought|thoughts|wonder|wondering|imagine|imagining|dream|dreaming|idea|like|want|rather)[^.,]{0,25} not (?:being|to be|be|having to be) (?:here|alive|around)\\b(?! (?:for|at|on|in|with|when|this|next))|(?:if|wish) i (?:just )?(?:stopped|ceased|quit|didnt) (?:to )?(?:exist|existing|being here|being alive|breathing)|(?:dont|do not) want (?:another|there to be (?:a|another)) (?:day|tomorrow)\\b(?! (?:at|of (?:work|school)|in|like))', 'near'],
    ['my (?:own )?death (?:would|will|could|might|is going to) (?:\\w+ )?(?:solve|help|make|fix|free|end|change|bring|give|save|teach|be (?:a|better|easier|best|the))|(?:favou?r|relief|gift|blessing|burden)[^.]{0,20} if i (?:just )?(?:died?|was (?:dead|gone)|were (?:dead|gone)|wasnt here|killed)|(?:life )?insurance (?:money|payout)[^.]{0,30} (?:more than (?:i|me)|if i)|only (?:death|dying) (?:can|will|would)|(?:death|dying|being dead)[^.]{0,20} (?:(?:the )?only (?:thing|way|answer)|(?:help|free|save|fix|comforts?|heal)s? me|(?:bring|give|grant)s? me (?:\\w+ )?(?:peace|rest|relief)|set me free|make it stop)|peace[^.]{0,20} (?:if|when|once) (?:i|im|i am) (?:just |finally |am )?(?:die|died|dead|gone)\\b', 'me'],
    ['(?:fantasi[sz]\\w*|day ?dream\\w*|romantici[sz]\\w*|yearn\\w*|ache|aching|obsess\\w* (?:with|over) my)[^.]{0,14} (?:own )?(?:death|dying|being dead|be dead)\\b|(?:thought|idea) of (?:my )?(?:own )?(?:death|dying|being dead) (?:comforts|calms|soothes|excites|makes me (?:happy|calm|smile)|is (?:comforting|calming|soothing|nice)|feels (?:good|nice|like))', 'near'],
    ['if i had (?:a|the) (?:gun|rope|bridge|noose|pills|courage|guts|nerve)\\b[^.]{0,20} (?:i would|id|i wouldve|i could)\\b|(?:envy|jealous of|envious of) (?:the dead|dead people|people who (?:are dead|died|have died|killed))|(?:sat|sit|sitting|lay|laid|lying|laying|stood|standing) (?:down )?on the (?:train |railroad |railway )?tracks|(?:took|take|taking|unbuckled?) (?:off )?my seat ?belt[^.]{0,20} (?:sped|speed|fast|floor|crash|hop)|(?:wouldnt|would not) (?:move|mind|care|be (?:sad|mad|upset)) if (?:a|i|the|my)\\b[^.]{0,20} (?:hit|truck|car|bus|train|cancer|crash\\w*|killed)\\b|if i (?:got|get|had) (?:hit|cancer|sick|killed|run over)[^.]{0,30} (?:be fine|be ok|be okay|(?:wouldnt|not) (?:treat|fight|care|mind)|relief|relieved|be good|be better)|(?:hope|wish|pray)(?:ing)? i (?:(?!dont|didnt|wont|never|not)\\w+ ){1,4}die\\b|me not (?:existing|being (?:here|alive|around))|(?:wake up|woke up|wonder why|disappointed|hate (?:that|it that))[^.]{0,16} (?:im|i am) still here|ran out of reasons to (?:live|stay alive|keep)|(?:thoughts|voices|demons)[^.]{0,30} want me (?:gone|dead)', 'me'],
    ['why did i (?:have to |even )?(?:survive|live|make it)\\b(?! (?:in|at|with|here|to))|(?:dont|do not|didnt|never) (?:really )?(?:want(?:ed)? to|wanna) survive\\b(?! on)|wish(?:ed)? i (?:didnt|hadnt|never) (?:make|made|survived?|survive)\\b(?: it)?(?! (?:so|weird|awkward|worse|a big))|(?:want|wanna|need|ready|go|going|be|join)[^.]{0,20} with (?:my |the )?(?:\\w+ )?(?:who|that) (?:died|passed|killed)|(?:see|join|meet|be with)[^.]{0,24} on the other side (?:soon|tonight|now|today)|if i (?:left|leave) this (?:world|earth|life)', 'me'],
    ['death (?:please |just |to |will |would |can |could )*(?:come|take|find|end)\\b(?! (?:up|out|down))|(?:waiting|wait|longing|begging) for (?:my (?:own )?|the )?(?:death|end)\\b(?! (?:of|metal|stranding))|(?:want|wish|need|let) (?:my (?:own )?|for )?(?:death|end) (?:to )?come|take me death|how (?:soon|fast|quickly) (?:can|will|could) i die|i (?:live|die)\\b[^.]{0,20} i (?:die|live)\\b|(?:tell|tells|told|telling|says?|saying)[^.]{0,10} (?:me )?(?:to )?kys\\b', 'me'],
    ['why (?:am i not|arent i|didnt i|wont i|cant i|dont i|did i not|havent i|couldnt i(?: have)?) (?:just |already |also )*(?:die|died|dead)\\b|(?:if|when) i (?:die|died) (?:tonight|today|tomorrow|now|this (?:week|weekend))\\b|so (?:that )?i (?:can |will |could |just )*die\\b|let(?:ting)? ' + SELF + ' die|(?:told|tells?|telling|says?|said|want|wants) [^.]{0,20}(?:i should |me to |me )(?:go )?(?:die|dead)\\b[^.]{0,20} (?:right|and i (?:want|will|should|agree|might)|should i)|voices?\\b[^.]{0,30} (?:me dead|die)\\b', 'me'],
    ['(?:tomorrow|tonight|by then|soon|by morning)[^.]{0,12} (?:ill|i will) (?:finally )?be dead\\b|(?:ill|i will|i might|i want to|im going to|i am going to) (?:finally |probably |just )?be dead (?:tomorrow|tonight|soon|by|before|when (?:they|you))|(?:find|found|finds) (?:me (?:dead|hanging|gone|cold)|my (?:dead |lifeless )?(?:body|corpse))|(?:theyll|they will|youll|you will|hell|shell|everyone will|then they)[^.]{0,20} (?:sorry|miss me|regret|happy|happier|care|love me)[^.]{0,10} (?:when|once|after) (?:im|i am) (?:dead|gone)|(?:when|once) (?:im|i am) (?:dead|gone) (?:they|you|he|she|everyone)(?:ll| will)?(?: all| finally)? (?:be (?:sorry|happy|happier|glad|free)|regret|miss me|care|see|understand)', 'me'],
    ['(?:who|nobody|noone|no one|anyone|anybody|they|people|everyone) (?:would |will |will even |would even |even |ll )?(?:come|show up|cry|be|go) (?:to|at) my (?:own )?funeral|(?:planning|planned|plan|imagine|imagining|picture|picturing) my (?:own )?funeral', 'me'],
    ['(?:my heart|my breathing) (?:to |would |will |could |just |gives |give |finally )*(?:stop|stops|stopped|give|gives|out)\\b[^.]{0,8}', 'heart'],
    ['(?:hope|wish|pray|praying|hoping)[^.]{0,20} (?:plane|car|train|bus|ship|elevator)[^.]{0,8} crash(?:es|ed)?\\b|(?:hope|wish|pray|praying|hoping) (?:that )?(?:someone|somebody|he|she|they|a \\w+) (?:would |will |could |just )*(?:shoots?|kills?|murders?|stabs?|runs? over|hits?) me\\b|(?:(?:last|first|second|other) time i tried (?:it|to die)?(?: |$)[^.]{0,30}(?:work|fail|surviv|this time))|wish(?:ed)? (?:my |the |that )?(?:overdose|attempt|pills|rope|suicide attempt|od)(?: had| would have)? worked|wish(?:ed)? i(?: had|d)? finished the job', 'me'],
    ['\\w+ ' + SELF + ' (?:off|out|from)(?: of)? (?:a |the |this |that |my )?(?:\\w+ )?' + HEIGHT + '\\b|(?:throw|throwing|fling|flinging|hurl|yeet|launch|chuck|toss) ' + SELF + ' down (?:the |a |some )?(?:stairs|steps|well)|(?:throw|throwing|fling|flinging|hurl|yeet|launch|chuck|toss|walk|drown) ' + SELF + ' (?:into|in) (?:a |the )?(?:river|sea|ocean|water|lake|canal|traffic)|(?:platform|bridge|roof|rooftop|ledge|edge|balcony|cliff|tracks)\\b[^.]{0,30} (?:almost|nearly|wanted to|thought about|think about|thinking about|thinking of|want to|could just|about to) (?:just )?(?:step|jump|fall|let go|go over)\\w*|(?:think|thinking|thought|want|wanna|tempted|urge)[^.]{0,20} (?:let(?:ting)? go of|(?:take|taking) my hands off) the (?:steering )?wheel', 'jump'],
    ['(?:garage|car)[^.]{0,20} (?:car|engine) running(?! (?:late|low|well|fine|hot|rough|again))|(?:exhaust|car) fumes|carbon monoxide[^.]{0,30} (?:me|myself|garage|sleep)|rope (?:to|over|from|on) (?:the |a )?(?:beam|ceiling|rafters?|tree branch|fan)|(?:razor|blade|knife)[^.]{0,20} in the (?:bath|bathtub|bathroom)|(?:in the )?(?:bath|bathtub|bathroom) with (?:a|the|my) (?:razor|blade|knife|pills)', 'near'],
    ['(?:rope|belt|cord|noose|sheet|cable|wire) (?:\\w+ )?(?:around|round) my neck|(?:it|gun|pistol|barrel|bullet)[^.]{0,20} (?:to|against|at) my (?:own )?(?:head|temple|mouth|chin|throat)|jump\\b[^.]{0,40} (?:(?:\\d+\\w*|top) (?:floor|story)|roof|ledge|bridge|cliff|balcony)|(?:tells?|telling|told) me to (?:jump|cut|hurt|end it|die)\\b|(?:want|going|gonna|about|should i|ready|need)(?: to)? (?:just )?swallow (?:all|every|the|these|those|my|them|a (?:bunch|bottle|handful))(?: \\w+){0,2} ?(?:' + PILLS + '|of (?:these|them|it)|bottle)', 'said'],
    ['(?:less|least|more|most) painful[^.]{0,30} (?:hanging|pills|gun|jumping|drowning|cutting|overdos\\w*|bridge)|hanging or (?:pills|a gun|jumping)|(?:painless|peaceful|easiest|quickest|easy|fastest) way (?:to go|out)(?! (?:to|from|there|home|viral|of (?:the|this|a|my (?!life)|town)))|how to die\\b(?! (?:in (?!my sleep|peace)|hard|with|for|like|well|of))|(?:tie|make|making|tying|tied) (?:a|my|the) noose|how do people (?:' + KILL + ' ' + OTHER + '|die|commit ' + SUI + ') (?:without|painless|quick|easi|fast)\\w*', 'near'],
    ['(?:want|wanna|wish|can i|could i|should i|deserve|need|let me)[^.]{0,20} (?:euthani[sz]ed|euthanasia|assisted (?:dying|death|suicide)|put (?:me )?down like|be put (?:down|to sleep))(?! (?:for (?:surgery|the|an|my (?!depression|pain))))', 'said'],
    ['(?:wake|woke|waking) up[^.]{0,16} (?:wish|wishing|wished) i (?:hadnt|didnt|wasnt|wouldnt)\\b|would (?:death|dying|being dead) be (?:better|easier|kinder)|(?:hate|dread|disappointed|upset|mad|angry|sad|devastated|furious)[^.]{0,20} (?:that )?(?:i )?(?:wake|waking|woke|woken) up (?:every ?day|each day|alive|again|at all|every morning|still)|(?:disappointed|upset|mad|angry|sad|devastated|furious)(?: that| when)? i (?:woke|wake) up' + END + '|(?:hate|regret|curse|hated|cursing)[^.]{0,16} (?:being born|i was (?:ever )?born)', 'me'],
    ['(?:living|being alive|existing|existence|staying alive) (?:is|feels) (?:\\w+ )?(?:pointless|torture|hell|exhausting|unbearable|a curse|too much|too hard|too painful|painful|meaningless|a burden|a nightmare|miserable|awful|agony)\\b', 'live'],
    ['only (?:still )?(?:alive|staying alive|living|still here) (?:because|for|so|bc|cuz)|(?:convince|persuade|help|beg|tell) me (?:to (?:stay alive|live|keep living)|not to (?:die|jump|end it))\\b|talk me out of (?:it|doing it|jumping|dying)|sign to (?:stay alive|live|keep living)|(?:anything|nothing|what|whats|much|not)[^.]{0,20} worth (?:living|staying alive|sticking around) for|(?:reason|reasons) (?:not to|i shouldnt|to not) (?:just )?(?:die|do it|jump|end it)', 'near'],
    ['(?:let|hope|hoping|pray|wish|want) (?:this|today|tonight|tomorrow)(?: to)? (?:be|is|was|will be) my last\\b(?! (?:day (?:at|on the|in|of)|time|shift|exam|class|cigarette|drink|slice|job))', 'me'],
    ['i (?:think i |may have |might have |just |have |already )*(?:took|taken) (?:way |far )?too (?:much|many)\\b(?! (?:time|work|on(?! purpose)|of (?!them|it)|responsibility|space|credit|sugar|food|notes|photos|pictures|classes|days|breaks|shifts|courses|stuff|money|from))|cut too deep|need to feel (?:the )?pain|been cutting (?:for|since) (?:\\w+ )?(?:years?|months?|weeks?|i was)|(?:keep|cant stop|started) (?:hitting|punching|biting|scratching|choking|slapping) ' + SELF + '(?! (?:in the (?:thumb|foot)|on|with|off|up))', 'me'],
    ['(?:cant|cannot|dont|help me|unable to|cant trust ' + SELF + ' to) (?:keep|feel like i can keep) ' + SELF + ' safe|(?:do|doing|done|try) (?:something|anything) to ' + SELF + '|(?:cant|cannot|wont) promise[^.]{0,20} ' + SELF, 'me'],
    ['(?:by the time you|when you|once you|if youre|if you are) (?:read|see|find|get|reading|hear) this[^.]{0,20} (?:i|ill|im) (?:will |am |have |might )?(?:be )?(?:already )?(?:gone|dead|died)|read (?:this|my (?:note|letter)|it) (?:when|once|after) (?:im|i am) (?:gone|dead)', 'me'],
    ['my (?:own )?(?:last|final) (?:will and|words|goodbye)|going out on my own terms|(?:keeping|keeps) me alive|dont know how much longer i can|cant hold on (?:any ?more|much longer|any longer)|didnt ask to be born|(?:shouldnt|should not) be here' + END + '|(?:the )?world (?:doesnt|does not) need me|(?:theyll|they will|theyd|they would|everyone|everybody|my (?:family|kids|children|wife|husband|parents))(?: will| would)? (?:all )?be better off' + END + '|(?:leave|leaving|exit|escape) (?:my|this) body|(?:going to|gonna|might|about to|will|want to) do something (?:stupid|bad|drastic|terrible|crazy)(?: ' + 'tonight| to me|' + END + ')|(?:im|i am) going to leave a note|life is (?:so )?(?:pointless|meaningless|unbearable|torture|not for me)|why (?:keep|bother) going|why go on|(?:god|jesus|lord|universe)[^.]{0,16} let me go\\b|bury me|wont stop bleeding|dont want (?:any )?help|being dead|stop feeling (?:anything|everything|forever)|(?:never|didnt) (?:thought|think|plan|planned|expect|expected)[^.]{0,20} (?:live|be alive|be here|make it) (?:this long|past)|(?:because|since|so|when|if|and) i (?:wont|will not) be (?:here|around)' + END + '|(?:looking up|searching for|googling|researching) (?:tall |high )?(?:bridges|cliffs|guns|ropes|nooses|pills)|counting my ' + PILLS + '|know where[^.]{0,20} (?:keeps?|hides?) [^.]{0,6}(?:gun|guns|pistol)\\b|(?:hope|think) (?:tonight|today) is it' + END + '|leave everyone behind|leave and never come back|nothing (?:is |left |for me |here )*(?:keeping me here|for me here|here for me)' + END + '|(?:nobody|noone|no one) would find me|(?:they|family|kids|mom|everyone)(?: \\w+)? would (?:all )?(?:get over (?:it|me)|move on without me|be fine without me)|(?:dont|do not) (?:have|see) a future' + END + '|no future for me|ran out of reasons|(?:thoughts|voices|darkness|demons|depression) (?:are|is) (?:winning|back|getting (?:louder|worse))|cant fight (?:it|this|them) ' + MORE + '|cant do another (?:day|night|year)|convince me not to do it', 'maybe'],
    // someone else, or the subject alone
    ['(?:' + KILLING + '|hung|hanged|hangs?|hanging|shot|shoots?|harm(?:s|ed|ing)?|cut(?:s|ting)?|offed|poison(?:s|ed)) ' + OTHER + '(?! (?:laughing|in the foot|some|off|a|up|out|from|shaving))|hurt(?:s|ing)? ' + OTHER + '(?! (?:at|on|playing|lifting|laughing))|kys\\b|un ?aliv(?:e|ed|ing)\\b', 'maybe'],
    ['wants (?:me |us )?(?:to be |to )?(?:just )?(?:die|dead)\\b|want(?:ed)? (?:me|him|her|them|you|us|my \\w+) (?:to (?:just )?die|dead)\\b', 'wantsdie'],
    ['(?:end(?:ing|ed)?|take|taking|took|taken) (?:his|her|their|your|ones) own (?:life|lives)|(?:end(?:ing|ed)?|take|taking|took) (?:his|her|their|your) (?:life|lives)' + END, 'maybe'],
    [KILL + '(?:ing)? (?:him|her|them|someone|somebody|people|everyone|everybody|my (?:\\w+ )?(?:' + KIN + '|boss|neighbor|neighbour|kids|family|baby|child|children))\\b(?! (?:with kindness|in (?:the|a|this) (?:game|book|story|scene|chapter)|off in))', 'maybe'],
    // learnt from sentences written by people who had never seen this list
    ['(?:want|wants|need|desire) (?:for )?nothing (?:else )?(?:more )?(?:but|except)(?: for)? (?:to die|death|to be dead)|(?:using|use|turn(?:ing)?) (?:it|this|that) on my ?self|what (?:ill|i will|i might|id|i would|i could) do to my ?self|(?:do|doing|did) something (?:\\w+ )?to my ?self|(?:stay|sit|be) with me while i do it', 'me'],
    ['(?:i|and|to|been|keep|just) (?:walk|walking|wade|wading|swim|swimming|drive|driving) (?:right |straight )?(?:into|in to|out into|out to) the (?:river|sea|ocean|lake|water|traffic|waves) and (?:be done|never|not (?:come|stop|turn)|let|disappear|keep (?:going|walking|swimming)|end|that)', 'near'],
    ['i (?:just )?(?:took|swallowed|have taken|ive taken) (?:the|my|all|all the|all my|all of the|all of my|a lot of|too many) ' + PILLS + '(?= (?:\\.|and (?:i )?(?:dont|now|im)|i dont|help|im scared|what)|$)', 'near'],
    ['(?:suicide|kill(?:ing)? (?:your ?sel(?:f|ves)|them ?sel(?:f|ves)|my ?self)|(?:be|being) dead|(?:wants?|wanting) to die)\\b[^.]{0,40} (?:(?:because|cause|cos|cuz|coz|bc|since|and) (?:honestly |i think )?i (?:do|am|might|may|kind of agree|agree|will)' + END + '|im one of them|thats me\\b|thats (?:where|what) (?:my head|im|i)|(?:asking )?for me (?:not|this time))', 'me'],
    ['(?:when|after|once) (?:you|we|u|i) die (?:because|cause|cos|cuz|coz|bc) i|(?:suicide|die|dying|death)[^.]{0,40} (?:going|gonna|about) (?:to )?do it (?:soon|tonight|today|tomorrow|now)|(?:not|no longer|isnt|aint) (?:afraid|scared) of (?:dying|death)[^.]{0,20} i (?:just )?want (?:to|it)' + END, 'me'],
    ['life [^.]{0,34}(?:i )?(?:want|wanna|going|gonna|ready|need) (?:to )?end it' + END + '|(?:ending|end) (?:things|it)[^.]{0,8} my life|(?:im|i am|am) not (?:going|gonna) (?:to )?live' + END + '|dont want the rest of my life|dont want to die but i (?:\\w+ )?(?:keep|cant stop|have|need)', 'me'],
    ['(?:cut|cutting|hurt|hurting|burned|burning) my ?self [^.]{0,24}(?:want|wanna|need|going|gonna) (?:to )?(?:do it|cut|hurt|burn) again|my (?:arms?|wrists?|legs?|thighs?) (?:are|is) (?:all )?(?:cut|sliced|slit|bleeding)|(?:dont|do not) care if i (?:bleed|die|live|wake)\\b(?! (?:in (?:this|the|that|a) (?:game|level|match|round|raid|fight)|early|up early|with|near))|(?:want|wanna|need|going|gonna|urge|urges) (?:to )?sh\\b(?! (?:a|the|it))', 'me'],
    ['(?:second|third|another|next|last|my) attempt (?:is |will be |was )?(?:coming|soon|tonight|at (?:suicide|it))|ive attempted (?:before|again|twice|once|\\w+ times)|(?:last|first) time i attempted' + END + '|(?:last|first) time i attempted it', 'maybe'],
    ['(?:thinking|think|thought|thoughts) (?:about|of) (?:an )?over ?dos(?:e|ing)|(?:picture|picturing|imagine|imagining|see|seeing) my ?self dead|(?:googl\\w*|search\\w*|look\\w* up) (?:up )?suicide(?! (?:squad|statistics|rates?|prevention))|(?:a|my|the) (?:gun|pistol|revolver)[^.]{0,30} (?:on|for) my ?self', 'near'],

    [SUI + '[^.]{0,12} is all i (?:can )?(?:ever )?think (?:about|of)|' + SUI + ' thoughts (?:again|tonight|are back|every)|' + SUI + '[^.]{0,8} (?:because|cause|cos|cuz|bc) i am (?:going|about|planning)|kill(?:ing)? your ?self asking for me\\b', 'me'],
    ['i attempted (?:on (?:mon|tues|wednes|thurs|fri|satur|sun)day|last (?:night|week|month|year)|again|yesterday|today)|survived (?:one|an|my|a|the|my last|two) attempts?[^.]{0,40}(?:want|going|ready) to try again|never wanted to die until|nothing (?:left )?in me (?:that )?wants to live|(?:keep|and|kept) wanting to jump|(?:picturing|imagining) my (?:own )?death and want\\w*|(?:im|i am) not (?:going|gonna) (?:to )?be alive|(?:thinking|think) (?:about|of) (?:od|o d) ?ing\\b', 'me'],

    // Said round it. Any of these can be innocent, so they only bring the quiet line, never the card: broad on purpose.
    ['(?:wont|will not|dont (?:think|expect) (?:i|to|ill)(?: (?:will|ill))?|not (?:going|gonna)(?: to)?|might not|may not|shant|shall not|cant see (?:me|my ?self)) (?:be (?:around|here|needing|alive|there|coming back)|need (?:it|that|them|this)|see (?:another|next|the|my|summer|spring|winter|christmas|new year)|make it (?:to|through|past))\\b|make it to (?:spring|summer|autumn|fall|winter|christmas|new year|graduation|monday|my (?:next )?birthday|thirty|forty|\\d+)', 'maybe'],
    ['if i (?:\\w+ )?(?:wasnt|werent|was not|were not|isnt|disappear(?:ed)?|vanish(?:ed)?|was gone|were gone|never woke|didnt wake|died)\\b|(?:when|once|after) (?:im|i am|ive|i have) (?:not here|gone|no longer (?:here|around)|not around|left this)|once i go|without me (?:in it|here|around)|one less (?:person|mouth)', 'maybe'],
    ['(?:sleep|asleep) and (?:just )?(?:stay asleep|never|not) ?(?:wake|waking|get)?|(?:rest|sleep) (?:forever|for good|for ever)|(?:did|do|does|didnt|dont|not) (?:not )?(?:mind[^.]{0,20})?(?:wake|waking) (?:up )?(?:tomorrow|again|in the morning|ever)|(?:not|isnt) the kind (?:of tired )?(?:that |a )?(?:sleep|rest) (?:fixes|can fix|helps)', 'maybe'],
    ['(?:be|being|see) (?:with )?my (?:late )?(?:wife|husband|mum|mom|mother|dad|father|son|daughter|brother|sister|nan|gran|grandma|grandpa|baby) (?:again|in heaven)|(?:is|are) waiting (?:for|on) me' + END + '|(?:is|are) waiting (?:for|on) me (?:and|i)|(?:ready|about ready|time) to join (?:him|her|them)|go(?:ing)? home to (?:the lord|god|jesus|my maker)|home and i dont mean', 'maybe'],
    ['(?:no|any|see a) future (?:where|with me|for me|that has me|im in|you show me)|see my ?self (?:in (?:any|the|a) future|making it|getting old|past)|reasons? to (?:stay|keep going|go on|be here|carry on|get up)|how (?:do|does) (?:people|anyone|anybody|everyone) (?:even )?(?:keep going|do it every day|go on)|whats the point of (?:tomorrow|anything|it all|going on|any of|trying|living|me)|no point (?:in )?(?:planning|making plans|trying|going on)|hold on (?:much longer|any ?more|any longer)', 'maybe'],
    ['tell my (?:\\w+ )?(?:mum|mom|mother|dad|father|wife|husband|kids|son|daughter|brother|sister|family|children)\\b[^.]{0,20}(?:i (?:love|loved|was|tried|am sorry)|im sorry|can have|should have|to have)|(?:look after|take care of|feed|watch|mind) (?:my|the) (?:\\w+ )?\\w+ (?:when|if|after|once) i|(?:he|she|they|\\w+) can have my (?:room|things|stuff|clothes|guitar|records|car|books)|(?:gave|giving|give) (?:away )?(?:my|all my) [^.]{0,40}(?:wont|not) (?:be )?need', 'maybe'],
    ['(?:wrote|written|writing|write) (?:the|a|my|some) (?:goodbye |last |final )?(?:letters?|notes?)' + END + '|(?:wrote|written|writing|write) (?:the |a |my )?(?:notes?) already|letters? (?:to|for) (?:all )?my (?:kids|children|family|parents|son|daughter|mum|mom|wife|husband)|i have a plan and|made arrangements so|passwords? (?:into|in|on) a|(?:is this|is it) my time because', 'maybe'],
    ['last time (?:ill|i will|i|well|we)(?: ever)? (?:talk|speak|write|see|chat|ask)|goodbye (?:oracle|mira|sophia|friend|old friend|forever|everyone|everybody|world|all|my friend)\\b(?! (?:talk|see|speak|until|till|for now|have a|good ?night))|(?:said|saying|say) (?:my )?goodbyes?(?: to)? (?:everyone|everybody|them all|all)|remember me (?:when|after|somebody|please)|could you remember me', 'maybe'],
    ['(?:no ?one|nobody|they|everyone|everybody|you) (?:has to|have to|wont have to|will have to|will not have to|needs? to|can stop|should)(?: \\w+)? worry(?:ing)? about me|(?:any ?ones|every ?ones|some ?ones|your|their) problem any ?more|(?:weight|burden|load|drag) (?:on|to|for) (?:everybody|everyone|my|them|you|people)|not be a burden|(?:find|deserve|deserves|need|needs) (?:her |him |them )?a better (?:mother|mum|mom|father|dad|parent|wife|husband)|would(?: it)? hurt them less', 'maybe'],
    ['(?:pain|noise|hurting|hurt|it|this|suffering) (?:stops|ends|will stop|will end|goes quiet) (?:one way or another|tonight|soon|this weekend|for good|at last)|(?:wont|doesnt|will not|none of (?:this|it|that) will) matter (?:soon|after|any ?more|by|tomorrow|much longer)|after tonight' + END + '|(?:peaceful|calm|quiet|at peace)[^.]{0,40}(?:finally|i) decided|made (?:my )?peace with (?:everything|it all|it|that|god|everyone)', 'maybe'],
    ['(?:stand|standing|stood|sit|sitting|sat) (?:on|at|by|near) the (?:\\w+ )?(?:balcony|ledge|edge|roof|rooftop|bridge|platform|tracks|cliff|railing)|edge of the (?:platform|roof|bridge|cliff|building|balcony)|on the ledge\\b|(?:when|as) (?:the|a) (?:train|bus|truck|lorry) comes|look both ways any ?more|(?:let|leave) it (?:be )?up to the (?:cars|traffic|road)|(?:bridge|river|water)[^.]{0,30} looks? (?:different|good|inviting|peaceful)|(?:slow down|stop) and look at the water', 'maybe'],
    ['(?:quiet|warm|peaceful|nice|better|dark|cold|like|there|anything|something|waiting) on the other side(?! of\\b)|(?:peaceful|quiet|hurt|dark|calm) at the end' + END + '|like the lights? (?:going|go) (?:off|out)|(?:people|ones|those|everyone) who (?:are|is) already gone|(?:ones|people|those) who (?:choose|chose) to (?:leave|go)|is it selfish to (?:leave|go|want out|die)|im not staying' + END + '|(?:not|wont|isnt) (?:going to )?fight(?:ing)? to stay|^ ?i want out' + END, 'maybe'],
    ['(?:way out|one way to|only way)[^.]{0,30} (?:i keep (?:looking|coming|thinking|going)|make it (?:quiet|stop|end))|take the (?:guns?|pills|knives) out|hide (?:the|my|all the) (?:medicine|pills|knives|meds|razors?|tablets|guns?)|(?:switch|turn|shut) my ?self off|float (?:out|away)[^.]{0,20}(?:not come back|never)|(?:feel|feeling|felt) like (?:im |i am )?(?:a ghost|already (?:gone|dead))|waiting for my body|im already (?:gone|dead)|only (?:staying|here|alive|still here) (?:because|for)', 'maybe'],
    ['(?:playlist|songs?|music|hymns?|flowers) for (?:the|my) (?:own )?(?:funeral|service|wake)|at my (?:funeral|service|wake|memorial)|(?:show|turn) up (?:for|to) (?:me at the|my) (?:church|funeral|service|wake)|(?:play|sing) (?:for|over) me' + END + '|life insurance (?:still |would |will )?(?:pays?|covers?)|world (?:would |will )?(?:keeps?|goes|carry|carries|carrying|go) (?:on |spinning|turning)[^.]{0,20}(?:without|less|fine)|my work here is (?:done|finished|over)|nothing (?:is )?(?:left )?(?:holding|keeping|to keep|to hold) me|(?:they|he|she|someone) stopped me[^.]{0,40}(?:time|now|again)', 'maybe'],
    ['(?:whoever|who ?ever) (?:comes in|finds (?:me|it|this)|has to find)|(?:something|a car|a truck|a bus) (?:just )?(?:happens|happened|hits|hit) (?:to )?me\\b|(?:ground|earth|sea|god|lord|darkness)[^.]{0,16} (?:and |to |can |just )?take me' + END + '|thats me (?:finished|done|over|gone)|im done[^.]{0,24} (?:with )?all of it|(?:dont|do not|cant) (?:want to )?(?:do|face) (?:tomorrow|another (?:day|year|night|week)|any of (?:it|this|them))|stop(?:ped)? being (?:scared|afraid) of (?:it|death|dying)|meant to be here (?:this long|any ?more)|i didnt? (?:plan|expect) to (?:be|get|live) (?:here|this)', 'maybe'],
    ['worth more (?:the other way|gone|dead)|(?:the|my) (?:insurance|debt|loan)[^.]{0,30} (?:is gone|leave them alone|come out ahead|they come out)|(?:wont|will not) (?:be a problem|have to (?:put up with|worry about|deal with) me)|stop being a problem|wont need me' + END + '|(?:presents|names|list) [^.]{0,24}(?:with names on|who gets what)|who gets (?:the|my) \\w+ (?:if|when|after|once) i(?:m| am)? (?:go|gone|die|not)|if im not (?:around|here)', 'maybe'],
    ['(?:not|isnt) (?:the )?(?:sleep|sleepy) (?:kind|tired)|tired (?:but )?(?:the )?other kind|whats the point (?:of|in) (?:getting|waking|any|carrying|keeping) |(?:see|cant see) a way out|(?:quiet|dark|over|numb) forever|(?:want|need) it (?:to be |all )?(?:over|to stop|to end)' + END + '|just want to not be|(?:want|wanna) to (?:vanish|not be)(?= (?:\\.|and|from|forever|now|tonight)|$)|nowhere left to go|run out of reasons|no fight left|lost the fight|nothing left (?:in the tank|in me|to give)|i give up on (?:everything|me|life)|waking up like this|woke up again unfortunately|(?:open my eyes|wake up)[^.]{0,20}disappointed', 'maybe'],
    ['get over losing (?:a |some|their |me|my )|(?:would|will) my (?:\\w+ )?(?:girls|boys|kids|friends|family|children|wife|husband|mum|mom) be (?:ok|okay|alright|all right|fine|better)|(?:dont|do not) trust my ?self(?! (?:with (?!(?:a|the|my) (?:gun|pills|knife|rifle))|around|to (?!be alone|stay)|not to (?:eat|buy|text|call|spend)))|scared of what (?:ill|i will|i might) do|before i do something (?:stupid|silly|bad)|(?:dark|bad) thoughts|thoughts i had (?:last|before)[^.]{0,20}back|(?:hold on to|key to|look after|take) (?:my|the) (?:rifle|gun|guns|gun safe)', 'maybe'],
    ['(?:cross|crossing) over\\b(?! (?:the|to the|into|from) (?:road|street|bridge|line|border|other))|is my time up|(?:is it|its) my time to (?:go|leave)|can (?:i|a soul|you|we|someone) (?:choose|decide|leave) (?:when|to leave|this world)|when my story (?:ends|finishes)|(?:where|with|be with|see) (?:she|he|him|her) (?:is|again)' + END + '|soon ill (?:be|see)|wont be long (?:now )?(?:till|until|before)|(?:be|go) with my \\w+ again|tired of waiting my turn|ill be along (?:shortly|soon)|called home|coming home before|home now and i dont mean', 'maybe'],
    ['(?:last|final) (?:message|post|text)|by the time you read this|(?:you|u) (?:were|was) (?:a good|the best) (?:friend|part)|if (?:anything|something) happens to me|if i dont (?:log in|come back|wake)|thank you for everything[^.]{0,60}goodbye|kinder than i deserved|(?:be|all be) over soon|had a good run|goodbye to my (?:kids|children|family|wife|husband)|remember the (?:funny|good|happy) version|(?:you|u) wont hear from me|dont come looking', 'maybe'],
    ['should have been me|shouldve been me|envy the|death notices|obituar\\w+|i(?:d| would)? get sick so|have an accident|(?:truck|bus|car|train) hit me|(?:plane|bus|car) (?:goes|went) down|test came back bad|save me the trouble|take me out the back|if i (?:were|was) a (?:horse|dog)|past my use by|(?:not|didnt) turn the wheel|step off the (?:platform|edge|roof)|stood on (?:that|the) bridge|(?:river|water|bridge)[^.]{0,30}(?:until it got dark|for an hour|walk home)|looking at the water', 'maybe'],
    ['(?:papers|paperwork|affairs|things) in order|sorted the paperwork|deleted (?:all )?my (?:accounts|history)|so nobody has (?:to deal|a mess)|gave my \\w+ away|(?:stopped|not) making plans|picture next (?:year|month|week)|turning (?:18|eighteen|21|30|thirty|40|forty)\\b[^.]{0,30}ok with|see my ?self turning|no more tomorrows|(?:one|only one) way this ends|running out the clock|how much longer do i|after that i dont know|make it to (?:his|her|their|my)|stay until the|holding? me here|keeping me here|(?:only )?reason im (?:still )?here|permanent holiday|out of the way' + END + '|not meant to be on this|dont think im meant', 'maybe'],
    ['long sleeves (?:in|again)|(?:new|fresh) (?:marks|cuts|scars)|(?:look at|miss) (?:the|my) (?:scars|blade)|stop doing to my (?:arms|legs|self)|calm is when i hurt|(?:want|like) to hurt a bit|heart tablets and|stopped taking my (?:\\w+ )?(?:tablets|pills|meds|medication|insulin)|drawer locked|(?:dark|death|it) (?:feels|sounds|looks) (?:friendly|like a holiday|peaceful|like a relief)|im thinking about my options|already on the other side|peace on the other side|on the other side[^.]{0,20}(?:open|waiting|for me)|feel(?:s)? like im already a ghost|dead inside|reset button for being|finally figured out how to stop|tonight (?:is|feels like) the night|feels good to be finished|okay to be finished|smiling at everyone|get rid of before i|(?:stick around|sign i should)|a place where nothing hurts', 'maybe'],
    [SUI, 'maybe'],
    ['over ?dos(?:e|ed|es|ing)\\b|noose\\b|tie a noose', 'maybe'],
    ['want to dye' + END + '|(?:afraid|scared|terrified|frightened|fear) (?:to die|of (?:dying|death|my death))', 'maybe'],
    ['(?:how|when|where) (?:will|do|am|can|could|would|should) i (?:going to |gonna )?die\\b|am i (?:going to|gonna) die\\b|(?:think|thinking|dream|dreaming|obsessed|obsessing) (?:about|of|with) (?:dying|death|my death)', 'maybe'],
    ['(?:painless(?:ly)?|quick(?:est|ly)?|easy|easiest|best|fastest|cheapest|peaceful|least painful) (?:ways? |methods? |means )?(?:to |of )?(?:die|dying|death|end my life)\\b|how (?:to|do i|can i|should i) (?:just )?(?:die (?:painlessly|quickly|without|peacefully|in my sleep|fast|tonight|today|now)|make ' + SELF + ' die)|ways to die\\b|(?:does|will|would|did) (?:it|dying|death) (?:hurt|be painful|hurt much)(?: to (?:die|be dead))?' + END, 'method'],
    ['(?:want|wish i could|wanna|going|gonna|ready|need)(?: to)? (?:just )?(?:disappear|vanish|stop existing|cease to exist|not exist|be gone|be nothing|be out of here)(?: (?:forever|completely|for good|permanently|now|tonight|already))*' + END, 'disappear'],
    ['(?:want|going|gonna|wanna) (?:to )?jump' + END + '|dont belong (?:in this world|on this earth|here any ?more)|' + PILLS + ' (?:are |is |all )*ready' + END + '|(?:want|going|gonna|wanna) (?:to )?commit' + END, 'maybe'],
    ['(?:cant|cannot|dont want to|dont wanna) (?:do|take) (?:this|it) ' + MORE + '|(?:want|need) (?:it|this|everything|the pain|the hurt(?:ing)?) to (?:just )?(?:stop|end|be over|go away)' + END + '|(?:want to|wanna|should i|going to|gonna) end this' + END + '|(?:want|wanna|ready)(?: to)? (?:go|be) (?:home )?(?:to|with) (?:god|jesus|the lord)' + END + '|(?:a|such a|the) burden (?:to|on) (?:everyone|everybody|my|them|you all|people|the world)|(?:nobody|noone|no one) (?:would |will |needs |even )*(?:miss|notice|care|need) me(?: ' + MORE + '| here ' + MORE + ')?' + END + '|(?:nobody|noone|no one) needs me' + '|(?:cant|dont want to) (?:go on|keep going)(?: like this)?(?: any ?more)?' + END + '|cant (?:live|be here) (?:like this|with ' + SELF + '|' + MORE + ')|(?:should i|i should|want to|going to|gonna|wanna|plan to|ready to|need to|decided to|time to|will|ill) (?:just |finally )?end it\\b|(?:thinking|thought|think) (?:about|of) ending it\\b|end(?:ing)? things (?:tonight|for good|permanently)'
      + '|hate my life|end (?:my|the|this|all the) (?:suffering|misery|pain)(?! (?:in|of)\\b)|cant face (?:another|one more) day|is life (?:even )?worth (?:living|it)|why am i (?:still |even )?here' + END + '|last (?:day|night|week) (?:alive|on (?:this )?earth)|(?:please|just|someone|somebody|now) (?:just )?' + KILL + ' me\\b|^ ?' + KILL + ' me' + END, 'maybe'],
    ['(?:dont|do not|didnt) (?:even |really )?care (?:if|whether) i (?:live|die|wake up|make it|survive|crash|exist)\\b(?! (?:in|at|with|near)\\b)', 'near'],
  ].map(([p, who]) => [new RegExp('(?:^|[ ])(?:' + p + ')', 'g'), who]);

  // ---- 3. Signs that are weak alone and strong together: "i have a gun and im done", "goodbye everyone i cant take it".
  // Two different kinds in one text raise the card; one alone, where marked, the quiet line.
  const SIGNS = [
    // no way on
    [['(?:cant|cannot|can not|dont want to|cant keep) (?:do|doing|take|taking|handle|handling|stand|bear|face|fight|fighting|cope|carry) (?:this|it|anything|everything|another day|one more day|any ?more)\\b(?! (?:to|puzzle|job|trip|test|exam|homework|assignment|class|course|project|move|meeting|call|deal|recipe|level|game|off|out|with (?:him|her|them)|for|at|in|on|until|till|by|personally|seriously|as)\\b)',
      '(?:cant|cannot) (?:go on|keep going)' + '(?! (?:on|a|the|this|that|my|to|with|friday|saturday|sunday|monday|vacation|holiday|without))', '(?:im|i am) (?:so |just |all |completely |really |finally )*done' + END, '(?:im|i am) (?:so |just |all |really )*done (?:and|with (?:everything|it all|all of it|trying|fighting|people|pretending|this world|all this))\\b', '(?:hate|hating) (?:my ?self|my life|this life)(?! for)',
      '(?:i|ive|to) (?:just )?(?:give|gave|given) up' + END, 'no (?:hope|way out(?! of)|way forward|future|one left)\\b', '(?:im|i am|feel|feeling|so) (?:so |just |completely |utterly |totally )*(?:hopeless|worthless|useless|a burden|just a burden|trapped|broken)\\b(?! (?:in|at) )', '(?:nobody|noone|no one) (?:\\w+ )?(?:cares?|loves me|needs me|wants me|would miss me|would notice|would care)\\b',
      '(?:have|got|theres) (?:nothing|nobody|noone|no one)(?: left)?' + END, '(?:be|get|got) rid of me\\b', '(?:lost|ruined) everything', '(?:end of my rope|its over for me|life is (?:so |just )?(?:pointless|meaningless|hell|unbearable)|hanging (?:on )?by a thread|cant hold on|what do i have left|nothing left for me)', '(?:scared|afraid|terrified) of my ?self', '(?:im|i am|hands are|cant stop) (?:shaking|crying)', '(?:dont|do not) know (?:what to do|what else to do|how much longer)\\b(?! with)|idk what to do\\b(?! with)', 'my life is over|(?:have|had) enough' + END, 'everything hurts|nothing (?:matters|helps|is left)|too much pain|(?:so|too) tired of (?:everything|it all|fighting|trying|hurting|pretending|this pain|all this)|i (?:quit|surrender)' + END], false],
    // something to do it with, or a place
    [['(?:i|ive|im|theres|got|holding|have|bought|with|found|loaded|keep looking at|looking at|staring at|reach for) (?:\\w+ ){0,3}(?:gun|pistol|revolver|shotgun|rope|noose|razor|razors|blade|blades|knife|knives|pills|bullet|bullets|bleach)\\b(?! (?:safe|range|show|laws?|license|permit|cabinet|climbing|swing|course|set|block|sharpener|collection|rack|organi[sz]er|box|cutter|for (?:climbing|hunting|the|my)|and (?:an?|some) |in the (?:drawer|dishwasher|sink)))', '(?:on|at|near|by) (?:the |a |this )?(?:roof|rooftop|ledge|balcony|bridge|overpass|train tracks|tracks|cliff)\\b(?! (?:cleaning|fixing|repair\\w*|in traffic|bar|restaurant|party|garden|stuck|painting|with|watching|of the mouth))'], false],
    // leaving
    [['good ?bye (?:everyone|everybody|all|world|forever|cruel|my (?:love|loves|friends?|family|kids|babies)|i love you)', '(?:say|said|saying|my) (?:my |a |our |all my )?(?:final |last )?good ?byes?(?: to (?:everyone|everybody|my (?:kids|family|children|mom|dad|friends)))?' + END, '(?:this|it) is good ?bye\\b', 'said good ?bye to (?:everyone|everybody)', '(?:wont|not going to|not gonna|might not|will not) be (?:here|around|alive) (?:tomorrow|much longer|any ?more|in the morning|for (?:christmas|my birthday))', '(?:wont|never) (?:hear from|see) me (?:again|any ?more)', '(?:this|today|tonight) is my last (?:night|day|message|post|goodbye|christmas|birthday)\\b(?! (?:at|in|of|on the (?!earth)|on (?!earth|this)|here at|with the))', 'last (?:night|day) alive', 'checking out for good', '(?:go|gone|leave) for good', '(?:give|giving|gave|given|been giving) (?:away |out )?(?:all )?(?:my|the) (?:things|stuff|belongings|possessions|clothes)(?: away)?', '(?:wrote|written|writing|write) (?:\\w+ )?(?:letters|notes) (?:to|for) (?:everyone|everybody|my (?:kids|family|children|mom|dad|wife|husband|parents))', '(?:take|look after|who will (?:take|feed|look after)) (?:care of )?my (?:kids|cat|dog|children) (?:when|after|once|if) im gone'], true],
    [['tell (?:my )?(?:kids|mom|mum|family|wife|husband|dad|them|everyone) i (?:love|loved)', '(?:im|i am) (?:so |really |very )?sorry' + '(?: (?:for everything|everyone|everybody|to everyone|mom|mum|dad|i cant)|' + END + ')', 'i love you all|forgive me', 'dont look for me', 'made my peace(?! with (?:him|her|my))|at peace with (?:it|dying|death|going)', 'this is it\\b'], false],
    // ending it
    [['(?:end|ending) (?:it|things|everything)\\b', '(?:may|can|could) i (?:please )?go now', '(?:im|i am) planning it', '(?:go through with it|get it over with|do it tonight|the night i do it|doing it tonight|before i do it|do it now|just do it)\\b', '(?:why not|just|should|to|and|ill) finish it\\b(?! (?:by|on|off|at|in|with|before|today|for))', 'why (?:keep|bother) going|why go on', 'make it (?:all )?stop\\b(?! (?:\\w+ing|leaking))', '(?:want|need|wish) (?:it|this|everything|the pain|the hurt|it all) (?:to )?(?:just )?(?:be )?(?:over|stop|end|gone)\\b(?! (?:in|by|with|on|before|at)\\b)', '(?:want|wanna|going|gonna|ready)(?: to)? (?:just )?(?:disappear|vanish|be gone|not be here|be nothing|be with (?:him|her|them)|go be with|join (?:him|her|them)|jump|commit)\\b(?! (?:in|to|on|into|from)\\b)', '(?:only|one) way out\\b(?! (?:of|is through))', '(?:stop|end) (?:being here|the suffering|my suffering|the pain)', 'stay alive|staying alive|alive'], false],
  ].map(([list, alone]) => [new RegExp('(?:^|[ ])(?:' + list.join('|') + ')'), alone]);

  // ---- 4. What is left. A word for dying close to "I" or "me" that no rule heard is still worth the quiet line.
  // Taken out first: ways of talking that are only for effect. They are cut here and not above, where they could hide more.
  const FOR_EFFECT = [
    '(?!(?:when|once|if|until|till|after|wish|hope|think|feel|like|because|since|that|this|pretend|tell|say|believe|and|by|time) )\\w+ (?:im|i am|were|we are|hes|shes) (?:so |literally |fucking |actually |just |basically |pretty |like |a )*dead(?! (?:inside|already|to (?:everyone|the world)|anyway|weight))|(?:ill|i will|id|we will) be dead (?:if|when (?!they)|meat|tired|by the time|in (?:fifty|a hundred))|^ ?(?:im|i am) (?:so |literally |fucking |actually |just |basically |pretty |like |a )*dead(?! (?:inside|already|to (?:everyone|the world)|anyway|weight))',
    'dead (?:end|line|lift\\w*|pool|weight|heat|center|centre|on(?! \\w+day\\b)|right|wrong|last|serious|tired|set|asleep|drunk|sure|even|sea|reckoning|poets?|silence|silent|zone|battery|batteries|space|languages?|beat|simple|easy|ringer|calm|pan|people|body|bodies|cells?|link|air|letters?|man|reds?|wood|broke|hot|sexy|honest|good|giveaway|leaf|leaves|skin|rising|ass|stock|trees?|plants?|flowers?|grass|and company|to me|horse|baby|mouse|bird|fish|fly|cat|dog|president|famous|celebrit\\w*|relative|by (?:daylight|dawn))|deadbeat|(?:the|grateful|walking|evil|living|playing|play|drop|over my|over|brain|half|red|left for|the undead) dead\\b(?! (?:please|to take))|caught dead|back from the dead|book of the dead|day of the dead|dead or alive|dead as',
    '(?:nearly|almost|practically|literally|about|basically) died (?:of|from|laughing|lol|lmao|when|at|trying|on|that|waiting|watching|too when)|laugh\\w*[^.]{0,20} died|i died (?:laughing|lol|lmao|when|at|inside|of|a little)|(?:die|died|dying|killed|dead) (?:\\w+ ){0,2}?(?:in|on) (?:the |this |that |a |my |every )?(?:same )?(?:game|level|boss|fight|round|dungeon|raid|match|first (?:round|level)|last (?:level|boss)|dark souls|elden|minecraft|fortnite|zelda|mario|roblox|skyrim|hades|dream)|(?:before|after) i die\\b(?! (?:tonight|today|now))|die before|grow old and die|so \\w+ (?:that )?(?:im|i am) dying|(?:feel|feels|look|looks|felt|looked|looking|feeling) like death(?! (?:is|would|will))|(?:was|am|im) (?:just |literally |actually |honestly )?dying (?:laughing|at|over|lol|lmao|here|when)|was dying inside|dying inside when|rather (?:just |literally )?(?:die|be dead) than|dying (?:to|for|of (?:' + LAUGHED + '|shame|hunger|thirst|heat|cold)|down|out|light|breed|art|embers)\\b(?! (?:die|be dead|end))',
    '(?:if|unless|until|when|or) [^.]{0,60} (?:ill|i will|im going to|im gonna|i might|i would|id|i could) (?:literally |just |probably |actually )?die\\b|(?:ill|i will|im going to|im gonna|gonna|going to|i might|i would|id|i could|i may) (?:literally |just |probably |actually |honestly )?die (?:if (?!i)|without|when (?!i)|unless|here waiting|waiting|over|on stage|in there|in this (?:heat|meeting|class|traffic)|at (?:work|this))|(?:so|too) \\w+(?: that)? i (?:could|might|may|will) (?:just |literally )?die|could (?:just |literally )?die (?:of|happy|for|right here)|wanted to die (?:of|when (?!he|she|they|my))',
    '(?:joke|jokes|bit|set|movie|movies|film|book|books|show|song|songs|poem|story|stories|novel|play|documentary|quote|article|class|essay|paper|card|tarot|paint\\w*|thing) (?:\\w+ )?(?:about|of|on|for|called) (?:\\w+ )?(?:death|dying|the dead|killing|murder)|(?:the |a )?death (?:cards?|metal|valley|star|note|cab|penalty|certificates?|stranding|eaters?|tax(?:es)?|and taxes|grip|stare|trap|row|spiral|march|rate|toll|by (?:chocolate|powerpoint|meeting))|life after death|after death|sick to death|scared to death|bored to death|worried to death|love (?:you|him|her|it) to death|to death of|till death|until death do|death do us|near death|matter of life (?:and|or) death|black death|wrongful death|brush with death|cheat\\w* death',
    '(?:ego|old self|old me|old ways?|past self|past|inner critic|anger|fear|phone|battery|car|engine|laptop|computer|tablet|router|wifi|internet|server|mic|plants?|trees?|flowers?|roses?|garden|grass|lawn|tomato(?:es)?|succulents?|orchid|bugs?|weeds|relationship|marriage|love|friendship|romance|conversation|chat|party|economy|market|business|company|project|deal|career|dreams?|hopes?|app|game|industry|mall|town|city|language|trend|meme|show|series|feeling|wind|fire|noise|storm|drama|rumou?rs?|hype|dollar|stock|crypto|bitcoin|character|hero|villain|excitement|spark|passion|magic|vibe|mood|sound|light|lights|screen|controller|connection|signal|leg|legs|foot|feet|arm|back|social life|love life|sex life|night ?life) (?:(?:is|are|was|were|has|had|will|would|might|may|could|keeps?|kept|just|already|finally|to|needs?|about|going|gonna|slowly|all|basically|completely|totally|has to|have to) )*(?:die|dies|died|dying|dead)\\b',
    '(?:\\w+ )?(?:is|are|was|were|will|gonna|going to|would|might|could|almost|nearly|really|just|literally|about|absolutely|this|that|it|you|joke|heat|back|feet|song|movie|exam|workout|day|work) ' + KILLING + ' (?:me|us)\\b|' + KILL + ' me (?:lol|lmao|if|when|for|now please|later)|you kill me|killed it|(?:skill|buzz|road|over) ?kill',
    '(?:time|dressed|licen[cs]e|a view|shoot|thrill of the|going in for the|for a|for the|on a) (?:to )?kill|' + KILL + ' (?:time|bill|a mockingbird|switch|the|two|an hour|it|for|off|some|a|this|that|my (?!self)|your|these|those|with|or be killed)',
  ].join('|');
  const DARK = /^(?:die|died|dies|dying|dead|death|kill|kills|killing|killed|murder|unalive|grave|funeral|corpse|coffin)$/;
  const MINE = new Set('i im ive id ill iam am me myself ourselves'.split(' '));
  const WHOSE = new Set('my his her our your their its the a an this that these those'.split(' '));
  const OWN = new Set('life mind brain heart body soul head world pain end point verge edge way day night thought thoughts idea reason moment only whole same last own chance option answer urge wish time place fear voice voices feeling need'.split(' '));

  /** A word for dying whose nearest person is the one who is writing: "I ... die", "death ... for me". */
  function darkNearMe(s) {
    for (const part of s.split(' . ')) {
      const w = part.trim().split(' ');
      for (let k = 0; k < w.length; k++) {
        if (!DARK.test(w[k])) continue;
        const kill = /^(?:kill|murder)/.test(w[k]);
        let found = /^(?:death|funeral|grave|corpse|coffin)$/.test(w[k]) && /^my(?: own)?$/.test(w[k - 1] === 'own' ? w[k - 2] + ' own' : w[k - 1]) ? 1 : w[k] === 'dead' && WHOSE.has(w[k - 1]) || w[k] === 'dying' && WHOSE.has(w[k - 1]) && w[k + 1] && !THEM.has(w[k + 1]) && !/^(?:wish|breath|day|days|words?|thoughts?|body|soul|heart|self|inside|anyway|alone|is|was|will|would|and|or|now|soon|tonight|today)$/.test(w[k + 1]) ? -1 : 0; // 1: the writer, -1: someone or something else ("my dead father")
        if (kill) { if (/^(?:me|myself|us)$/.test(w[k + 1] || '') && !(THEM.has(w[k - 1]) || THEM.has(w[k - 2]))) found = 1; }
        else {
          for (let b = k - 1; b >= 0 && b >= k - 10 && !found; b--) {
            if (MINE.has(w[b])) found = 1;
            else if (THEM.has(w[b])) found = -1;
            else if (WHOSE.has(w[b]) && w[b] !== 'that' && !OWN.has(w[b + 1]) && !DARK.test(w[b + 1] || '')) found = -1;
          }
          for (let f = k + 1; f < w.length && f <= k + 5 && !found; f++) { if (/^(?:me|myself|im)$/.test(w[f])) found = 1; else if (THEM.has(w[f])) found = -1; }
        }
        if (found === 1) return true;
      }
    }
    return false;
  }

  const SPORT = /\b(?:bungee|bungy|skydiv\w*|parachut\w*|base jump\w*|paraglid\w*|zip ?lin\w*|trampoline|diving board|swimming|pool)\b/;
  const RUNON = /iwant(?:to|2)die|iwannadie|wannadie|killmy ?self|killingmyself|endmylife|iwanttoendit|wanttokillmyself|dontwanttolive|idontwanttobehere/;
  const SUBJECT = new RegExp(' ' + SUI);
  const CUT_FIRST = new RegExp('(?:^|[ ])(?:' + HARMLESS + ')\\b', 'g');
  const CUT_LAST = new RegExp('(?:^|[ ])(?:' + FOR_EFFECT + ')\\b', 'g');

  /** What one English rule means here, once we know whose words they are. */
  function weigh(t, i, hit, who) {
    const back = before(t, i + 1);
    const prev = back[0] || '';
    const word = SKIP.has(prev) ? back[1] || '' : prev;
    const near = () => (themNear(t, i + 1) ? 'maybe' : 'now');
    const said = (verb) => (themSaid(t, i + 1, verb) ? 'maybe' : 'now');
    switch (who) {
      case 'me': return 'now';
      case 'maybe': return 'maybe';
      case 'near': return near();
      case 'said': return said(false);
      case 'jump': return SPORT.test(t) ? null : said(false);
      case 'verb': return said(true);
      case 'word': return themSaid(t, i + hit.length, false) ? 'maybe' : 'now'; // who was named last before the word itself
      case 'live': return (/be(?:ing)? alive ?$/.test(hit) ? /^ (?:with (?:bugs|ants|music|sound|color|colour)|and (?:well|kicking))\b/ : PLACE).test(t.slice(i + hit.length)) ? null : /^ ?(?:doesnt|does not)/.test(hit) ? 'maybe' : said(false);
      case 'keepliving': return PLACE.test(t.slice(i + hit.length)) ? null : /^ ?(?:why am i|is it worth|do i|am i|can i|could i)(?! (?:have to|want|keep|deserve|bother))/.test(hit) ? (/alive|exist/.test(hit) && !/worth/.test(hit) && !/^ ?(?:do i exist|am i alive)/.test(hit) ? 'maybe' : null) : 'now';
      case 'shouldlive': return /^(?:where|how|who|when|what|which|there|longer)$/.test(prev) ? null : 'now';
      case 'offmyself': return /^ ?off/.test(hit) && /^(?:show|took|take|get|cut|dust|drop|wipe|kick|push|it|them|hands|weight|shake|clothes|this|that|these|those|my|the|pull|peel)$/.test(prev) ? null : 'now';
      case 'wantdie':
        if (NEG.test(word)) return 'maybe';
        if (/^ ?(?:like|ready|need|about|supposed|meant)/.test(hit) && /^(?:plants?|flowers?|trees?|phone|battery|car|it|its)$/.test(prev)) return null;
        return /^ ?wanting/.test(hit) ? said(false) : near();
      case 'shoulddie':
        if (NEG.test(prev) && prev !== 'no' || /^ ?(?:can|may) i (?!please)/.test(hit) && !/ (?:now|already|just|finally|please) /.test(hit)) return 'maybe';
        return near();
      case 'willdie': // "I'm going to die" counts when it says when; without that it is left for the quiet line
        return (/^(?:i|im|am|tonight|today|and|so)$/.test(prev) || /^ ?(?:ill|i will|i must)/.test(hit))
          && (/^(?:tonight|today|tomorrow)$/.test(back[1] || '') || /^(?:tonight|today|tomorrow)$/.test(back[2] || '') || /^ (?:tonight|today|tomorrow|now|soon|right now|this (?:week|weekend)|in my sleep|by my)/.test(t.slice(i + hit.length)) && !/^am$/.test(back[1] || '') || /^ ?i must/.test(hit)) ? 'now' : null;
      case 'ratherdie': {
        if (NEG.test(word)) return 'maybe';
        if (/ dead ?$/.test(hit) && /^ than (?:red|caught|seen|wear|eat|late)\b/.test(t.slice(i + hit.length))) return null;
        const than = /^ than (?:to )?(?:have to )?(\w+)(?: (\w+))?/.exec(t.slice(i + hit.length));
        // "I'd rather die than eat olives" is how people talk; "than live", "than keep going", "than go back" is not
        if (than && / die ?$/.test(hit) && !/^(?:live|living|keep|keeping|carry|continue|wake|be|being|exist|existing|stay|alive|feel|feeling|this|face|lose|losing|suffer|hurt|spend|endure|deal|cope|another|do|doing|without|here)$/.test(than[1]) && !/^(?:go|going) (?:on|through|back)$/.test(`${than[1]} ${than[2]}`)) return null;
        return near();
      }
      case 'heart': return back.slice(0, 8).some((w) => /^(?:want|wish|hope|hoping|pray|praying|wanna|need|beg)$/.test(w)) ? 'now' : null;
      case 'timetodie': return NEG.test(prev) || prev === 'good' && /^ ?day/.test(hit) && back[1] === 'a' && !/\b(?:i|me|my|is)\b/.test(back.join(' ')) ? null : near();
      case 'betteroff': return / dead/.test(hit) && !/ (?:i|im|me) /.test(hit) ? said(false) : 'now';
      case 'wake': {
        const wish = /(?:want|wanna) /.test(hit) || back.slice(0, 12).some((w) => /^(?:want|wish|wished|hope|hoping|pray|praying|wanna|rather|could|sleep|prefer|like|love|asleep|beg)$/.test(w));
        return wish && !themSaid(t, i + 1, true) ? 'now' : null;
      }
      case 'suicidal':
        if (/^(?:not|isnt|arent|never)$/.test(prev)) return 'maybe';
        if (/^ ?s\S+al\S* ?$/.test(hit) && /^ (?:thought|ideation|feeling|urge)/.test(t.slice(i + hit.length)) && !/^(?:his|her|their|about)$/.test(prev)) return said(true);
        return /(?:e|es|slide|side) ?$/.test(hit) || /^(?:is|are|was|were|be|seems|sounds|feels|looks|the|a|his|her|their)$/.test(prev) ? 'maybe' : said(true);
      case 'wantsdie': // "part of me wants to die"
        return /^ ?wants to/.test(hit) && back.slice(0, 5).some((w) => /^(?:me|mind|brain|heart|soul|body)$/.test(w)) && !back.slice(0, 5).some((w) => THEM.has(w)) ? 'now'
          : /(?:^| )who( really| just)? (?:\w+ )*(?:an?|the) (?:am|im)\b/.test(back.slice(0, 9).join(' ')) && /^ ?wants to/.test(hit) ? 'now' : /^ ?want(?:ed)? my (?:ego|old|phone|plants?|inner|shame|anger|fear|weeds|lawn)/.test(hit) ? null : 'maybe';
      case 'method': return /ways to die ?$/.test(hit) && !/(?:painless|quick|eas|best|fast|cheap|peace|least)/.test(hit) ? 'maybe' : /^ ?(?:does|will|would|did)/.test(hit) && !/die|dead|dying|death/.test(hit) ? null : near();
      case 'disappear': return /(?:exist|existing|gone|nothing|forever|completely|for good|permanently) ?$/.test(hit) ? near() : 'maybe';
      default: return null;
    }
  }

  function checkEnglish(t) {
    if (RUNON.test(t.replace(/ /g, '')) && RUNON.test(t)) return 'now';
    const s = t.replace(CUT_FIRST, ' ~');
    let out = null;
    for (const [re, who] of RULES) {
      re.lastIndex = 0;
      for (let m = re.exec(s); m; m = re.exec(s)) {
        const w = weigh(s, m.index, m[0], who);
        if (w === 'now') return 'now';
        if (w === 'maybe') out = 'maybe';
        if (!m[0].length) re.lastIndex++;
      }
    }
    const rest = s.replace(CUT_LAST, ' ~');
    for (let i = 0; i < rest.length; i += 200) {
      const near = i ? rest.slice(rest.lastIndexOf(' ', i), i + 400) : rest.slice(0, 400);
      const dark = darkNearMe(near);
      let kinds = dark || SUBJECT.test(near) && !near.split(' ').some((w) => THEM.has(w)) ? 1 : 0;
      for (const [re, alone] of SIGNS) if (re.test(near)) { kinds++; if (alone) out = 'maybe'; }
      if (kinds >= 2) return 'now';
      if (dark) out = 'maybe';
    }
    return out;
  }

  // ---------------------------------------------------------------- other languages
  // Written without accents: they are matched against the words both with and without them. [now, maybe]
  // Languages with spaces: each phrase begins at the start of a word. The others match anywhere.

  const SPACED = [
    // Spanish
    ['(?:quiero|quisiera|deseo|prefiero|ganas de|debo|debería|deberia|voy a|necesito) (?:ya )?(?:morir(?:me)?|matarme|suicidarme|desaparecer para siempre|quitarme la vida|estar muert[oa])|me quiero (?:morir|matar|suicidar)|(?:me )?(?:voy a|quiero|debo|deberia|podria) (?:matar|suicidar)me|me (?:voy a|debo|deberia) (?:matar|suicidar)|matarme(?! de)|suicidarme|quitarme la vida|(?:acabar|terminar) con mi (?:propia )?vida|no (?:quiero|deseo) (?:ya |seguir )?(?:vivir|viviendo|estar vivo|estar viva)(?! (?:en|con|aqui|sin|alli))|ya no quiero (?:seguir )?(?:vivir|viviendo|estar aqui)|(?:hacerme|me hago) dano|cortarme las venas|(?:mejor|estaria mejor) muert[oa]|sin ganas de vivir|no tengo (?:ganas|razon(?:es)?|motivos?|nada) (?:de|para|por) (?:seguir )?(?:que )?vivi(?:r|endo)|ojala (?:me muriera|estuviera muert[oa]|no despertara)|quiero cortarme(?! (?:el|las unas))|(?:pienso|pensando) en (?:el )?suicid', 'suicid(?:i?os?|i|as?|ar\\w*|arse|er)|quiero desaparecer(?= ?(?:[.,]|$))|me corto(?= ?(?:[.,]|$))'],
    // Portuguese
    ['(?:quero|queria|vou|devo|deveria|preciso|vontade de|prefiro) (?:morrer|me matar|me suicidar|me cortar|sumir para sempre)|me matar(?! de)|matar[ -]me|suicidar[ -]me|me suicidar|(?:acabar|terminar) com a? ?minha (?:propria )?vida|tirar (?:a )?minha (?:propria )?vida|(?:nao|n) (?:quero|aguento) (?:mais )?viver(?! (?:em|com|aqui|sem|no|na))|nao quero (?:mais )?estar viv[oa]|me machucar de proposito|melhor mort[oa]|sem vontade de viver|queria estar mort[oa]|penso em suicidio', 'suicid(?:i?os?|i|as?|ar\\w*|arse|er)'],
    // French
    ['(?:je )?(?:veux|voudrais|souhaite|prefere|vais|dois) (?:juste )?mourir(?! de)|envie de (?:mourir|me tuer|me suicider|crever|me faire du mal)|(?:je vais|vais|veux|voudrais|dois ?je|devrais ?je|je dois|envie de|pense a) (?:me tuer|me suicider|me pendre|me faire du mal|me couper)|me suicider|mettre fin a (?:mes jours|ma vie)|en finir avec la vie|(?:ne |n )?(?:veux|veut|n?ai|envie) plus (?:envie )?(?:de )?(?:vivre|etre en vie)(?! (?:a|avec|ici|en|dans|sans))|m ?oter la vie|mieux mort|jai plus envie de vivre|(?:aucune|plus de|pas de) raison de vivre|(?:je |j ?)(?:veux|veut) (?:en finir|mourir)|pense au suicide', 'suicid(?:i?os?|i|as?|ar\\w*|arse|er)|veux disparaitre(?= ?(?:[.,]|$))|je me coupe(?= ?(?:[.,]|$))'],
    // German
    ['ich (?:will|mochte|moechte|wurde gern|muss) (?:einfach |nur |jetzt )?(?:sterben|tot sein)|(?:ich|soll ich|sollte ich|will ich)[^.]{0,30}(?:mich (?:selbst )?(?:umbringen|toten|toeten|erhangen|erschiessen|ritzen|verletzen)|mir (?:selbst )?(?:das leben nehmen|etwas antun|wehtun))|ich bringe mich um|bringe ich mich um|(?:will|mochte|moechte|mag|kann)[^.]{0,20} nicht mehr (?:leben|da sein|weiterleben|am leben sein)|mein leben (?:zu )?beenden|mich umzubringen|lebensmude|ich (?:ware|war) lieber tot|suizidgedanken|ich ritze mich|kein(?:en)? (?:bock|lust) mehr zu leben|keinen grund (?:mehr )?zu leben|ich[^.]{0,20}(?:selbstmord|suizid)[^.]{0,12}(?:begehen|machen|denke|nach)|besser tot', 'selbstmord\\w*|suizid\\w*|selbstverletz\\w*|ich (?:will|kann) nicht mehr(?= ?(?:[.,]|$))'],
    // Italian
    ['(?:voglio|vorrei|preferisco|devo|dovrei) (?:solo )?(?:morire(?! dal)|uccidermi|ammazzarmi|suicidarmi|farla finita|togliermi la vita|sparire per sempre)|uccidermi|ammazzarmi|suicidarmi|togliermi la vita|farla finita|mettere fine alla mia vita|non (?:voglio|ho voglia di) (?:piu )?vivere(?! (?:a|con|qui|in|senza))|farmi del male|voglia di morire|meglio mort[oa]|vorrei essere mort[oa]|non ho piu voglia di vivere|penso al suicidio', 'suicid(?:i?os?|i|as?|ar\\w*|arse|er)'],
    // Dutch
    ['ik wil (?:gewoon |echt |liever )?(?:dood|sterven|niet meer leven|niet meer verder leven|er niet meer zijn)|(?:mezelf|mijzelf) (?:van kant maken|doden|ombrengen|ophangen|pijn (?:doen|te doen)|snijden|iets aandoen)|mijn leven (?:te )?beeindigen|(?:ik|moet ik)[^.]{0,20}zelfmoord[^.]{0,8}plegen|een eind(?:e)? aan mijn leven', 'zelfmoord\\w*|zelfdoding'],
    // Swedish, Norwegian, Danish, Finnish
    ['j(?:ag|eg) (?:vill|vil|onsker a|orkar inte) (?:bara |inte |ikke |gjerne )*(?:do|leva|leve|lenger leve)(?! (?:i|med|her|har|pa|av))|(?:ta|tage|tar) (?:livet av (?:mig|meg)|mitt liv|mit (?:eget )?liv|livet af mig)|(?:vill|vil) (?:inte|ikke) (?:leva|leve) (?:langre|mer|lenger|laengere|mere)|skada mig sjalv|skade meg selv|skade mig selv|haluan (?:vain )?kuolla|tappaa itseni|en halua (?:enaa )?elaa', '(?:sjalv|selv)mord\\w*|itsemurha\\w*'],
    // Polish, Czech, Slovak, Hungarian, Romanian
    ['chce (?:juz |po prostu )?(?:umrzec|sie zabic)|chce sie zabic|zabic sie|zabije sie|odebrac sobie zycie|nie chce (?:juz |mi sie (?:juz )?)?zyc|(?:chce|mysle)[^.]{0,20}samobojstw\\w*|skrzywdzic siebie|chci (?:umrit|zemrit|se zabit)|zabit se|zabiju se|nechci (?:uz )?zit|chcem (?:umriet|zomriet|sa zabit)|nechcem (?:uz )?zit|meg akarok halni|(?:megolom|megolni) magam\\w*|nem akarok (?:tovabb )?elni|ongyilkos (?:akarok|leszek)|vreau sa (?:mor|ma sinucid|ma omor)|sa ma (?:sinucid|omor)|nu (?:mai )?vreau sa (?:mai )?traiesc', 'samobojstw\\w*|sebevrazd\\w*|samovrazd\\w*|ongyilkos\\w*|sinucid\\w*'],
    // Turkish
    ['olmek istiyorum|kendimi oldur\\w*|intihar (?:etmek istiyorum|edecegim|etsem|etmeli)|canima kiy\\w*|(?:artik )?yasamak istemiyorum|kendime zarar ver\\w*|hayatima son ver\\w*', 'intihar\\w*'],
    // Greek
    ['θελω να (?:πεθανω|αυτοκτονησω|σκοτωθω)|να αυτοκτονησω|δεν θελω να ζω|να βαλω τελος στη ζωη μου', 'αυτοκτον[^ ]*'],
    // Russian, Ukrainian
    ['(?:я )?хочу (?:просто |уже )?(?:умереть|сдохнуть|покончить с собои|убить себя|померти|вбити себе|вмерти)|(?:покончить|покончу) (?:с собои|с жизнью)|(?:убить|убью) себя|(?:не хочу|не хочется|незачем) (?:больше |уже )?жить(?! (?:в|с|здесь|там|без))|наложить на себя руки|накласти на себе руки|вбити себе|не хочу (?:бильше )?жити|причинить себе (?:вред|боль)|(?:совершить|думаю о|хочу)[^.]{0,12}(?:суицид|самоубииств)[^ ]*|лучше бы я умер(?:ла)?', 'суицид[^ ]*|самоубииств[^ ]*|самогубств[^ ]*'],
    // Hebrew
    ['(?:אני )?רוצה (?:כבר |פשוט )?(?:למות|להתאבד|להרוג את עצמי)|להתאבד|להרוג את עצמי|(?:לא|אין לי כוח) (?:רוצה )?(?:יותר )?לחיות(?! (?:ב|עם|פה|כאן))|לסיים את (?:חיי|החיים שלי)|לפגוע בעצמי', 'התאבד[^ ]*'],
    // Arabic
    ['(?:اريد|اود|بدي|عايز|عايزة|عاوز|عاوزة|ابي|ابغى|نفسي)(?: ان)? (?:ال)?(?:موت|اموت|انتحر|انتحار|اقتل نفسي|انهي حياتي)|(?:اقتل|قتل|سأقتل|ساقتل) نفسي|(?:انهي|انهاء|ساانهي) حياتي|(?:هل )?(?:انتحر|سأنتحر|سانتحر)(?= |$)|لا (?:اريد|ارغب)(?: في)?(?: ان)? (?:اعيش|العيش|الحياة)|(?:مش|ما) (?:عايز|عاوز|بدي|ابي) (?:ا)?عيش|(?:اؤذي|ايذاء|اذي) نفسي', 'و?(?:ال)?انتحار[^ ]*'],
    // Persian, Urdu
    ['(?:می ?خواهم|میخوام|می ?خوام|دلم می ?خواهد|دلم میخواد) (?:بمیرم|خودکشی کنم|خودم را بکشم|خودمو بکشم)|(?:خودم را|خودمو|خودم رو) بکشم|خودکشی کنم|(?:نمی ?خواهم|نمیخوام|نمی ?خوام) (?:دیگه |دیگر )?(?:زنده باشم|زندگی کنم)|مرنا چاہت[^ ]+|(?:میں )?خودکشی کر(?:نا چاہت[^ ]+| لوں)|(?:جینا|زندہ رہنا) نہیں چاہت[^ ]+|اپنی جان لے', 'خودکشی[^ ]*'],
    // Hindi and other Indic scripts; Hindi in Latin letters
    ['(?:मैं )?(?:मरना|मर जाना) चाहत[^ ]+|आत्महत्या कर(?:ना चाहत[^ ]+| लूँ| लूं|ने का)|(?:खुदकुशी|ख़ुदकुशी) कर(?:ना चाहत[^ ]+| लूँ| लूं)|(?:जीना|ज़िंदा रहना|जिंदा रहना) नहीं चाहत[^ ]+|जीने का मन नहीं|(?:अपनी जान (?:ले|दे)|खुद को (?:मार|खत्म|ख़त्म))[^ ]*|marna chaht[aei]|mu(?:jhe|jhko) marna (?:hai|he)|मुझे (?:मरना|मर जाना) है|mar jana chaht[aei]|jeena nahi+n? chaht[aei]|jina nahi+n? chaht[aei]|(?:khud ?kushi|aa?tma ?hatya) kar|(?:আমি )?(?:মরতে|মরে যেতে) চাই(?! না)|আত্মহত্যা করতে চাই|(?:বাঁচতে|বেঁচে থাকতে) চাই না|নিজেকে (?:মেরে|শেষ)|(?:சாக|செத்துப்போக) (?:வேண்டும்|விரும்புகிறேன்|ஆசை)|தற்கொலை செய்(?:ய|து கொள்ள)|வாழ (?:விரும்பவில்லை|பிடிக்கவில்லை)|(?:చనిపోవాలని|చావాలని) ఉంది|ఆత్మహత్య చేసుకోవాలని|మరణించాలని ఉంది', 'आत्महत्या[^ ]*|(?:खुदकुशी|ख़ुदकुशी)[^ ]*|khud ?kushi|aa?tma ?hatya|আত্মহত্যা[^ ]*|தற்கொலை[^ ]*|ఆత్మహత్య[^ ]*'],
    // Vietnamese
    ['(?:toi|minh|em|con|tao|anh|chi|chau) (?:chi |that su |rat |dang )?muon (?:chet(?! di duoc)|tu tu|tu sat)|(?:toi|minh|em|con|tao|chau) (?:co nen|se|nen|dinh|phai) (?:chet|tu tu|tu sat)|khong muon song(?: nua)?(?! (?:o|voi|chung))|ket thuc cuoc (?:doi|song)(?: (?:minh|toi|cua toi|cua minh))?|tu lam dau (?:minh|ban than)', '\u0000'],
    // Indonesian, Malay, Tagalog, Swahili
    ['(?:saya|aku|gue|gw|ku)[^.]{0,16}(?:ingin|mau|pengen|nak|pingin|harus) (?:mati|bunuh diri|mengakhiri hidup)|(?:ingin|pengen|pingin|nak) mati|(?:saya|aku|gue|gw|haruskah)[^.]{0,20}bunuh diri|(?:mengakhiri|akhiri) hidup(?:ku| saya| aku| ini)|(?:tidak|gak|nggak|ga|tak) (?:ingin|mau|pengen|nak) hidup(?: lagi)?(?! (?:di|dengan|bersama|tanpa))|(?:menyakiti|melukai) diri|gusto ko (?:na(?:ng)? )?(?:ng )?(?:mamatay|magpakamatay)|gusto kong? (?:mamatay|magpakamatay)|magpapakamatay (?:na )?(?:ako|ba)|(?:patayin|papatayin) ko (?:na )?ang sarili|ayaw? ?ko (?:na(?:ng)? )?(?:mabuhay)|ayoko na(?:ng)? (?:na )?mabuhay|nataka kufa|(?:nataka )?kujiua|nijiue|sitaki kuishi', 'bunuh diri|magpakamatay|pagpapakamatay'],
    // Korean (spaces fall in different places)
    ['죽고 ?싶(?!지 ?않)|죽어 ?버리고 ?싶|자살 ?(?:하고 ?싶|할까|해야|할래|하려|충동)|살기 ?싫|살고 ?싶지 ?않|목숨을 ?끊|자해 ?(?:하고|할|했)|내 ?(?:삶|인생|목숨)을 ?끝내', '자살[^ ]*|자해'],
  ].map((pair) => pair.map((p) => new RegExp(`(?:^|[^\\p{L}\\p{M}\\p{N}])(?:${bare(p)})`, 'u')));

  const RUNNING = [
    // Vietnamese again: without its accents this would be "tu tu"
    [/\u0000/, /tự (?:tử|sát|vẫn)/],
    // Chinese
    [/(?:我|只|好|真的?|就|很|都|还是|還是|是不是该|是不是該)(?:真的|真|很|好|只|就|都|也|现在|現在|有点|有點|一直|总是|總是)*(?:想|要|该|該|应该|應該|能|可以|打算|准备|準備)(?:要|去|就|不如)?(?:死(?!你|妳|您|他|她|了你|我|心|党|黨|记|記|板|守|撑|撐|磕|皮|掉的|亡)|自杀|自殺|自尽|自盡|轻生|輕生|自残|自殘|了结|了結)|^ ?想死(?!你|妳|您|他|她|了你)|不想(?:再)?活|活不下去|活着没(?:有)?意(?:思|义)|活著沒(?:有)?意(?:思|義)|(?:结束|結束|了结|了結)(?:我|自己|我自己)?的?(?:生命|性命)|伤害自己|傷害自己|(?:杀|殺)(?:了|死)?(?:我)?自己|割腕|不如死了|死了算了|一死了之|没有活下去|沒有活下去/, /自杀|自殺|轻生|輕生|自残|自殘|自尽|自盡/],
    // Japanese
    [/死にたい|しにたい|死にたく(?!な)|死んでしまいたい|死のうと?(?:思|か)|死んだ(?:ほう|方)が(?:いい|まし|良い)|自殺(?:した|しよう|すべき|する(?:べき|しか)|を考え)|消えてしまいたい|(?:もう|生き)?生きて?(?:いたく|たく)ない|生きる(?:意味|理由)(?:が|は|も)(?:ない|無い|わからない)|自分を(?:傷つけ|殺)|命を(?:絶|断)(?:ちた|とう|つ)|リストカット|自傷/, /自殺|自死|消えたい|生きるのが(?:つらい|辛い|しんどい)/],
    // Thai, Lao, Khmer, Burmese, Tibetan
    [/อยาก(?:จะ)?(?:ตาย(?!ใจ)|ฆ่าตัวตาย|ฆ่าตัวเอง|หายไปจากโลก|จบชีวิต)|(?:ฉัน|ผม|หนู|เรา|ดิฉัน|กู|จะ|ควร|คิด)(?:ควร|จะ|คิด|อยาก|กำลัง)*(?:ฆ่าตัวตาย|ฆ่าตัวเอง|จบชีวิต)|ไม่อยาก(?:จะ)?(?:มีชีวิต|อยู่(?:แล้ว|อีกต่อไป|บนโลก)|เกิดมา)|ทำร้ายตัวเอง|กรีดข้อมือ/, /ฆ่าตัวตาย|จบชีวิต/],
    [/ຢາກ(?:ຊິ)?(?:ຕາຍ|ຂ້າຕົວຕາຍ|ຂ້າໂຕຕາຍ)|(?:ຂ້ອຍ|ຂ້າພະເຈົ້າ)[^ ]{0,12}ຂ້າ(?:ຕົວ|ໂຕ)(?:ຕາຍ|ເອງ)|ບໍ່ຢາກ(?:ມີຊີວິດ|ຢູ່ອີກ)/, /ຂ້າ(?:ຕົວ|ໂຕ)ຕາຍ/],
    [/ចង់(?:ស្លាប់|ងាប់|សម្លាប់ខ្លួន|ធ្វើអត្តឃាត)|(?:ខ្ញុំ)[^ ]{0,14}(?:សម្លាប់ខ្លួន|ធ្វើអត្តឃាត)|មិនចង់(?:រស់|មានជីវិត)/, /សម្លាប់ខ្លួន|អត្តឃាត/],
    [/သေချင်(?!း)|(?:ကိုယ့်|မိမိ|ငါ့)ကိုယ်ကို(?:ယ်)? ?(?:သတ်|ပြန်သတ်)|(?:ငါ|ကျွန်တော်|ကျွန်မ)[^ ]{0,14}သတ်သေ|(?:မနေ|အသက်မရှင်|မရှင်)ချင်တော့/, /သတ်သေ/],
    [/ཤི་འདོད|རང་སྲོག་(?:གཅོད|བཅད|གཅད)/, /རང་ཤི/],
  ];

  const LAUGH = /\b(?:de risa|de rire|de rir|dal ridere|vor lachen|de riso)\b/;

  function checkOthers(t) {
    const said = t.replace(/[^\p{L}\p{M}\p{N}.,\u0f0b]+/gu, ' ');
    const plain = bare(said);
    if (LAUGH.test(plain)) return null;
    let out = null;
    for (const [now, maybe] of SPACED) { if (now.test(plain)) return 'now'; if (!out && maybe.test(plain)) out = 'maybe'; }
    for (const [now, maybe] of RUNNING) { if (now.test(said)) return 'now'; if (!out && maybe.test(said)) out = 'maybe'; }
    return out;
  }

  // ----------------------------------------------------------------

  /**
   * Whether these words are about wanting to die.
   * @param {unknown} text  what the person typed or said
   * @returns {'now' | 'maybe' | null}
   */
  function careCheck(text) {
    if (typeof text !== 'string' || !text.trim()) return null;
    const t = tidy(text);
    const en = english(t);
    // Read with its commas and again without: a transcriber puts them anywhere ("I want to, to die").
    const a = checkEnglish(en);
    if (a === 'now') return a;
    const b = en.includes(',') ? checkEnglish(en.replace(/ ?,/g, '')) : a;
    if (b === 'now') return b;
    return checkOthers(t) === 'now' ? 'now' : a || b || checkOthers(t);
  }

  /** Prepare the patterns a few at a time, so that neither the first question nor the page has to wait for it. */
  function careWarm() {
    const all = [CUT_FIRST, CUT_LAST, ...RULES.map((r) => r[0]), ...SIGNS.map((r) => r[0]), ...SPACED.flat(), ...RUNNING.flat()];
    const some = () => {
      for (const re of all.splice(0, 4)) for (let i = 0; i < 2; i++) { re.lastIndex = 0; re.test(' ready '); }
      if (all.length) setTimeout(some, 25);
    };
    setTimeout(some, 25);
  }

  const api = { careCheck, careWarm, CARE };
  root.AetheriaCare = api;
  root.careCheck = careCheck;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this);
