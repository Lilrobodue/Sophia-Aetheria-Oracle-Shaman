// node test-right-figures.js : a day, an age, a moon, a share or another measure, wherever in a story it is asked. Every number here was worked out
// by something else than the page. What she must not do is say a wrong one with a straight face: then no number, and she asks.
// For this test it is always Saturday, January 2, 2027, at noon.
const Clock = Date, NOW = +new Clock(2027, 0, 2, 12); globalThis.Date = class extends Clock { constructor(...a) { if (a.length) super(...a); else super(NOW); } static now() { return NOW; } };
const fs = require('fs'), path = require('path');
const S = require('./sophia-sense.js'); globalThis.SophiaSense = S; globalThis.SophiaMeanings = require('./sophia-meanings.js');
const bin = f => { const b = fs.readFileSync(path.join(__dirname, f)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
require('./sophia-feel.js').read(bin('sophia-feel.bin')); require('./sophia-ear.js').read(bin('sophia-ear.bin'));
const C = require('./sophia-counts.js'); globalThis.SophiaCounts = C; S.setLadder([174, 285, 396, 417, 528, 639, 741, 852, 963]);
let bad = 0, n = 0; const ok = (is, what) => { n++; if (!is) { bad++; console.log('  FAIL ' + what); } };
/* what the page counts, in the order of counted() in index.html */
const val = e => Function('return (' + e + ')')(), nice = v => String(+(+v).toFixed(2)), WRITTEN = 'the model writes the sum', NOTHING = null;
function counted(text, before, wish) {
  const sure = C.sure(text, before); if (sure) return sure.days || (sure.params ? sure.as(val(sure.params.expression)) : 'she asks');      // the clock, a recipe, a tip: see test-figures-held.js
  const days = C.count(text, { before, strict: wish === 'sum' }); if (days) return days.line; const rate = C.rated(text); if (rate) return rate.line(val(rate.expression));
  const on = C.onward(text, before); if (on && on.expression) return `${on.expression} = ${nice(val(on.expression))}`;
  const unit = C.convert(text, before); if (unit) return `${unit.of} in ${unit.unit} is ${nice(val(unit.expression))}${unit.plus ? unit.plus(val(unit.expression)) : ''}.`;
  const asked = (before.filter(m => m.role === 'user').pop() || {}).content, more = C.scale(text) || (before.length && C.scale(asked + ' | ' + text)); if (more) return more.line ? more.line(val(more.expression)) : `${more.expression} = ${nice(val(more.expression))}`;
  const own = S.sum(S.digits(S.hear(text))); return own ? `${own} = ${nice(val(own))}` : WRITTEN;
}
function says(text, lines = []) {
  const before = lines.map((content, i) => ({ role: i % 2 ? 'assistant' : 'user', content })), s = S.sense(text, { before }), sum = s.tools && s.tools[0] === 'calculator', wish = s.wish || (sum ? 'sum' : '');
  return { ...s, says: [/^(?:days|sum)$/.test(wish) ? counted(s.said || text, before, wish) : '', ...(S.know(text, { wish: s.wish, before, moon: 'Waning Crescent', phase: () => 'New Moon' }) || []).filter(x => /^On /.test(x))].filter(Boolean).join(' ') };
}
const has = (line, want) => want instanceof RegExp ? want.test(line) : new RegExp('(?:^|[^\\d.])' + want.replace(/[.()/*+]/g, '\\$&') + '(?![\\d]|\\.\\d)').test(line.replace(/(\d),(?=\d{3})/g, '$1'));
const L = [
// What the testers found
// the scale they name is where it goes to
['its 41 degrees in Delhi today, what is that in fahrenheit', '105.8'], ['its 30 degrees in Lisbon, whats that in fahrenheit', '86'], ['my daughter\'s temperature is 39, what is that in fahrenheit?', '102.2'],
// the moon of a day they name, years back or ahead
['what moon was it on 8 August 1979', /: Full Moon/], ['what moon was it the night I was born, 8 August 1979?', /: Full Moon/], ['what phase was the moon on 15 May 1984', /: Full Moon/], ['what phase was the moon on 1 august 1979', /: First Quarter/],
['what phase was the moon on 16 august 1979', /: (?:Waning Crescent|Last Quarter)/], ['what phase was the moon on 12 april 1995', /: Waxing Gibbous/], ['what will the moon be doing on my wedding day, 19th june 2027', /: Full Moon/], ['what will the moon look like on 19 June 2027', /: Full Moon/],
['My due date is 22 March 2027, will it be a full moon', /: Full Moon/], ['is it a full moon on 22 march 2027?', /: Full Moon/], ['will there be a full moon on halloween this year', /: (?:Waxing|Waning|New|First|Last)/], ['is there a full moon on christmas day 2026', /: (?:Full Moon|Waning Gibbous|Waxing Gibbous)/],
['which moon was I born under, 15 may 1984', /: Full Moon/], ['what was the moon on 20 July 1969', /: (?:Waxing Crescent|First Quarter)/], ['what will the moon be on my birthday, 22 january 2027', /: Full Moon/], ['what phase is the moon on 22 march 2027', /: Full Moon/], ['what phase was the moon on 5 may 2012', /: Full Moon/],
// so much each is no total
['and for 12 people?', '720', ['how much rice for 4 if its 60g each', 'That is 240 grams for four.']], ['what about for 10 people?', '750', ['I do 75g of pasta each for 2 people, how much is that', '150 grams in all.']], ['and for 7?', '1400', ['how much steak for 3 at 200g each', '600 grams.']],
['and for 5?', '625', ['how much mince for 4 people if its 125g a head', 'That is 500 grams.']],
// parts of a measure
['two thirds of a cup in ml', '157.73'], ['a third of a cup in ml', '78.86'], ['three quarters of a cup of sugar in tablespoons', '12'], ['two thirds of a mile in metres', '1072.9'], ['three quarters of a pound in grams', '340.19'], ['a quarter of a pound of cheese in grams', '113.4'], ['two thirds of a pint in ml', '315.45'],
// the year before the day
['my mum was born in 1951 on the 3rd of June, how old is she now', ['is 75 now', 'turns 76']], ['my brother was born in 1968 on the 12th of May, what age is he', ['is 58 now', 'turns 59']], ['my gran was born 1932, 30th november. how old is she now?', ['is 94 now', 'turns 95']],
['my dad was born 1948 on the 9th of december, what age is he', ['is 78 now', 'turns 79']], ['Born in 1990 on the 21st of August. How old am I?', ['are 36 now', 'turn 37']], ['my mam was born in 1957 on April 2nd, how old is she?', ['is 69 now', 'turns 70']],
['I was born in 2001, on the 19th of February. what age am i', ['are 25 now', 'turn 26']],
// hundreds in words
['what date is a hundred and twenty days from now', 'Sunday, May 2, 2027'], ['what date is a hundred and fifty days from today', 'Tuesday, June 1, 2027'], ['what\'s the date a hundred days from now', 'Monday, April 12, 2027'], ['what\'s the date one hundred days from today', 'Monday, April 12, 2027'],
['what date will it be two hundred days from now', 'Wednesday, July 21, 2027'], ['what day was it a hundred days ago', 'Thursday, September 24, 2026'],
// whose part of a bill
['we split everything 60/40 and the electric is 143, what\'s my share if im the 40', '57.20'], ['my sister and i split the gas 70/30 and it was 210, how much is my 30', '63'], ['we go 75/25 on the shopping, it was 120 this week, how much do i owe as the 25', '30'],
['my friend and me split bills 55/45. Water came in at 62. What\'s the 45?', '27.90'], ['bill is 96, me and my brother are going 2/3 1/3, whats my third', '32'], ['we do 1/3 2/3 on rent of 1500, whats the 1/3', '500'],
// whose pint
['how many ml in a pint, im in the UK', '568.26'], ['a pint in ml? im irish not american', '568.26'], ['how many ml is 2 pints of milk, I\'m in Leeds', '1136.52'],
// nobody here wants a date
['how many more days until this is over, i cant do this much longer', NOTHING], ['how long until this is over. i\'m so tired of everything', NOTHING],
// spelt as people spell
['whats 90 outside in celcius', '32.22'], ['waht is 250 divded by 8', '31.25'], ['seven eights are?? my brain has gone', '56'], ['nine sevens?', '63'], ['six nines are what again', '54'], ['eight nines?', '72'], ['four fives are', '20'], ['wot is 144 devided by 12', '12'],
['take 5 off that', '103', ['what is 12 times 9', '108.']], ['now take off 15', '56', ['whats 23 plus 48', '71.']], ['add 30 to that', '138', ['what is 12 times 9', '108.']], ['my blood pressure is 140/90 is that high', NOTHING], ['its 24/7 at work lately, i\'ve no life', NOTHING],
// And others like them, with the harmless ones that look the same
// the scale they name is where it goes to
['it hit 38 degrees in Seville, whats that in fahrenheit', '100.4'], ['my thermometer says 101.3, what is that in celsius', '38.5'], ['is 68 f warm? what is it in c', '20'], ['oven says 425 but the recipe is american and mine is in celsius, what do i put', 'about 220'],
['gas mark no idea, but 200 degrees celsius in fahrenheit please', '392'], ['-10 c in fahrenheit', '14'], ['the nurse wrote 37.8, whats that in fahrenheit', '100.04'], ['bake at 190, my oven is in fahrenheit', '374'], ['its 30 degrees here and im melting on the sofa', NOTHING],
['we turned 180 degrees and drove home, he was so cross', NOTHING],
// the moon of a day they name, years back or ahead
['we had our honeymoon in june 2011 and it rained', NOTHING], ['im over the moon, she said yes on 14 june 2025!', NOTHING], ['my moon is in scorpio and my mum was born 3 may 1960, explains a lot', NOTHING],
// so much each is no total
['and for 9?', '720', ['how much pasta for 3 at 80g each', 'That is 240 grams.']], ['what about 15 of us', '2250', ['i need 150g of potatoes a head, there\'s 6 of us', 'That\'s 900 grams.']], ['and if its for 10', '750', ['the recipe serves 4 and needs 300g of rice', 'Got it, 300 grams for four.']],
['how many sausages for 14 people at 3 each', '42'], ['25 guests, 2 glasses of prosecco each, how many glasses', '50'],
// parts of a measure
['a third of a pint in ml', '157.73'], ['three quarters of a mile in metres', '1207.01'], ['half a pound in grams', '226.8'], ['a quarter of an ounce in grams', '7.09'], ['whats two thirds of a cup in tablespoons', '10.67'], ['1 and a quarter cups in ml', '295.74'], ['three eighths of an inch in mm', '9.52'],
['we are a third of the way through the season and i already hate the finale', NOTHING], ['i only slept half the night, again', NOTHING],
// born, died, and how old in another year
['my uncle was born in 1949 on the 30th of march, how old is he', ['is 77 now', 'turns 78']], ['born 1987, 9th october. what age am i', ['are 39 now', 'turn 40']], ['how old is my aunt, she was born january the 1st 1960', ['is 67 now', 'turns 68']],
['she was born nineteen fifty one, on the third of june. how old is she now', ['is 75 now', 'turns 76']], ['i was born on 2/29/1992 how old am i', ['are 34 now', 'turn 35']], ['my dog was born 3 jan 2015 how old is he', ['is 11 now', 'turns 12']],
['my granddad was born 12 april 1921 and died on 3 march 2004, how old was he', 'was 82'], ['nana was born 20 october 1935, how old would she have been today', 'would be 91 now'], ['born 8 feb 2010, how old will she be on 1 september 2027', 'will be 17'], ['my son was born 3 march 2014, how old will he be in 2030', '16'],
['i was born 12 march 1980, how old was i on 11 september 2001', '21'], ['my dad was born in 1951 and he still does handstands', NOTHING], ['she was born on a tuesday, full of grace they said', NOTHING],
// hundreds in words
['what date is a hundred and eighty days from today', 'Thursday, July 1, 2027'], ['what day was two hundred and fifty days ago', 'Monday, April 27, 2026'], ['what date is a thousand days from now', 'Friday, September 28, 2029'], ['when is one hundred and one days from now', 'Tuesday, April 13, 2027'],
['whats the date 90 days from now', 'Friday, April 2, 2027'], ['a hundred days of this and he still cant load a dishwasher', NOTHING], ['ive told him a hundred times', NOTHING],
// whose part of a bill
['we split 70/30 and the gas was 88, whats my 30', '26.40'], ['rent is 1350, my partner and i do 1/3 2/3 and im the 2/3, whats mine', '900'], ['dinner was 212.50 and theres 5 of us, how much each', '42.50'], ['we go 65/35 on everything, council tax is 180, what do i owe as the 35', '63'],
['the cottage is 1,120 for the week between 8 of us', '140'], ['honestly the blame is 50/50', NOTHING], ['we split up after 9 years, the flat is so quiet', NOTHING], ['we won 3/2 in the end, what a match', NOTHING], ['there\'s a 50/50 chance he even turns up', NOTHING],
// whose pint
['how many ml in 3 pints? im in Cardiff', '1704.78'], ['how many ml is a pint', '473.18'], ['2 pints of milk cost me a quid twenty, how many ml is that', '1136.52'], ['how many ml in an american pint, im in london', '473.18'], ['a pint in litres please, im in dublin', '0.57'],
// figures, and no sum
['my bp was 150/95 this morning, is that bad', NOTHING], ['he needs looking after 24/7 now', NOTHING], ['id give that film 7/10', NOTHING], ['i still remember where i was on 9/11', NOTHING], ['the kids are 4 and 7 and they never stop', NOTHING], ['i did 12 hours then 10 hours then 12 again, im shattered', NOTHING],
['how long until all this is over, i\'m so tired', NOTHING], ['how much longer until it stops, i\'ve had enough', NOTHING],
// times tables
['nine eights?', '72'], ['six sevens are what again', '42'], ['wat is 169 devided by 13', '13'], ['whats 45 mulitplied by 12', '540'], ['seven times eight is?', '56'], ['eleven twelves', '132'], ['two sixes! i never get two sixes', NOTHING], ['one two three four, she counts everything now', NOTHING],
['my sevens look like ones, my teacher always said', NOTHING],
// from the figure she gave
['now double it', '142', ['whats 23 plus 48', '71.']], ['take away 20', '51', ['whats 23 plus 48', '71.']], ['add 15 to that', '123', ['what is 12 times 9', '12 times 9 is 108.']], ['halve that', '54', ['what is 12 times 9', '12 times 9 is 108.']], ['and split that between 4', '27', ['what is 12 times 9', '12 times 9 is 108.']],
['take 5, you deserve it', NOTHING, ['what is 12 times 9', '12 times 9 is 108.']], ['add that to the list of things i forgot', NOTHING, ['what is 12 times 9', '12 times 9 is 108.']],
// days
['he\'s been sober since 23 august, how many days is that', '132'], ['my sister gets home on march 21, how many sleeps', '78'], ['how many weeks until february 20th', '7 weeks'], ['what day of the week was 21 july 1969', 'Monday, July 21, 1969'], ['we got married on 12 june, how many days ago was that', '204'],
['when is 15 working days from today', 'Friday, January 22, 2027'], ['what day does 9 november fall on this year', 'Tuesday, November 9, 2027'], ['how many days between 3 march and 19 may', '77'], ['how many days since halloween', '63'], ['what was the date three weeks ago', 'Saturday, December 12, 2026'],
['my baby is due 30 april, how many weeks is that', '16 weeks'], ['how long till my exam on the 15th', '13'], ['three weeks ago he stopped answering', NOTHING], ['im 40 days sober today', NOTHING], ['the 14th was hard. the 15th was harder', NOTHING], ['weve been together since march and i still get butterflies', NOTHING],
['she moved out on 3 december and the dog sits at the door', NOTHING],
// in the middle of a story
['I\'ve finally got a date for the knee, the 11th of March, and everyone keeps telling me it\'ll fly by. My neighbour had hers done in 2019 and she\'s dancing again at 74. I\'m scared of the anaesthetic more than the pain if I\'m honest. How many weeks have I got to get used to the idea?', '9 weeks'],
['So the landlord says I have to be out by the 28th of February. I\'ve got a cat, a piano, and a back that went in 2015. How many days is that? I can\'t think straight.', '57'],
['My wife found her mother\'s scone recipe, and it\'s for 6, in ounces, 12 ounces of flour. We\'ve 3 grandkids coming on Sunday and my scales are metric. How many grams is that flour?', '340.19'],
['Mum was born on the 2nd of November 1938 and she\'s only now told me her real birthday story, there was a storm and no midwife. We\'re doing a cake with a proper number on it this time. How old does that make her?', 'is 88 now'],
['There were 7 of us at the table, my brother brought his new girlfriend, she\'s lovely, and the bill was 231 with the wine. Nobody could do it in their head. What\'s that each?', '33'],
['My dad worked 41 years at the same plant, started in 1974, and they gave him a clock. He kept it in the box. I found it yesterday with the receipt for 89 pounds still in it.', NOTHING],
['It\'s 3 in the morning and I\'ve been awake since 1. My ex got married on the 12th. I ate 4 yoghurts. I don\'t even like yoghurt.', NOTHING],
['She\'s 9 now and she asked me last night if Father Christmas is real, and I\'ve been thinking about it for 24 hours straight. My own mum told me when I was 7 and I cried for 2 days.', NOTHING],
// two figures in one message: both, or both together, and not the first of them
['im 5\'4 and 11 stone 2, whats that in cm and kg', ['162.56', '70.76']], ['my son is 5ft 2 and my daughter is 4ft 11, whats that in cm', ['157.48', '149.86']], ['2-3 cups in ml', ['473.18', '709.76']], ['1 cup and 2 tablespoons in ml', '266.16'], ['2 pounds and 3 ounces in grams', '992.23'],
['6 ounces of butter and 8 ounces of flour in grams', ['170.1', '226.8']], ['the baby was 3 kilos 200 at birth, whats that in pounds', '7.05'], ['im 1 metre 80 tall, in feet and inches?', '5 feet 11 inches'], ['i swam 40 lengths of 25m, how far is that in km', WRITTEN],
['i need 200g of beef each for 6, but 2 are veggie, how much', WRITTEN], ['a pound and a half of mince in grams', '680.39'], ['how many ml in a pint, one british and one american', WRITTEN],
// whose part it is they did not say, or of what: both parts, or she asks
['we do 60/40 and it was 143', /two parts of 143 are 85\.80 and 57\.20/], ['we split it 60/40, whats my share of the electric', NOTHING], ['do you think a 60/40 split is fair when one of us earns loads more', NOTHING],
['me and 3 friends got a cab for 52, how much each', '13'], ['we\'re 5 people and the airbnb came to 640, what a headache', '128'], ['The three of us are splitting 97.50 for the taxi, head hurts', '32.50'], ['we save 250 a month and want 6000 for the trip, feels like forever', '24'],
['i owe him 400 and pay 35 a month, when will i be done', '12 months'], ['i\'ve saved 1200 so far, want 6000 and put away 250 a month, how long', WRITTEN],
// back to the year they were born, and how old somebody was
['my gran is 90 on the 15th of march, what year was she born', 'born in 1937'], ['if grandad was 22 in 1944 when was he born', '1921 or 1922'], ['she died at 84 in 2011, what year was she born', '1926 or 1927'], ['im 29 in may, what year was i born', 'born in 1998'], ['how old was i in 1999 if i was born in 1987', 'turned 12 in 1999'],
['im 33 how old was i in 2009', '15 or 16'], ['my gran was born in 1932 and died in 2019, how old was she', '86 or 87'], ['my mum was born in 1948 and my dad in 1951, how old are they now', ['turns 79', 'turns 76']], ['Its my nan\'s 90th in 2029, when was she born then', '1939'], ['class of 2004, how old does that make me', WRITTEN],
['when did we start dating if its our 9 year anniversary on the 20th', 'January 20, 2018'], ['im 52, my wife is 49, how old were we in 2001', WRITTEN],
// from a day on, or back from it
['they say allow 5 weeks for printing and dads birthday is 6 april. when do i have to order it by', 'Tuesday, March 2, 2027'], ['I need the date that is 3 weeks before June 12.', 'Saturday, May 22, 2027'], ['I got my nose pierced 12 November and they said 8 weeks before changing it. Am I there yet?', 'Thursday, January 7, 2027'],
['the lease began on 1 march, the notice is three months. if i tell them today, when can i go', 'Friday, April 2, 2027'], ['20 days until my operation on the 22nd, how will i cope', /in 20 days|^$/], ['my daughter is 18 months, whats that in weeks', /78 weeks/],
['how long were they married, 3 june 1961 to 14 august 2009', '48 years and 2 months'], ['gap between my two kids, 14.3.2012 and 2.9.2015, they\'re fighting about it', '3 years and 5 months'], ['what day is mothers day in the uk this year', 'Sunday, March 7, 2027'], ['when is mothers day', 'Sunday, May 9, 2027'], ['when is thanksgiving in canada', 'Monday, October 11, 2027'],
// a weekday and its number belong together
['friday 13th is when this year', 'Friday, August 13, 2027'], ['The dog sitter needs to know how many nights it is, I leave Friday the 12th and come back Wednesday the 24th.', '12 nights'], ['Hi, is next Wednesday the 7th?', 'Wednesday, January 6, 2027'], ['how many working days until the 29th', '20 working days'], ['i saw her on friday the 4th, how long ago was that', '29 days'],
// the day stands in one sentence and the question in another
['ok so me and my boyfriend have been long distance since september, hes in the navy and it is honestly so hard some nights, i sleep in his hoodie like a loser lol. he just found out he gets home on march 19 and i literally screamed. how many days is that', '76 days'],
['I\'ve been sober since the 14th of August and I\'ve not told many people, because I don\'t want the face they make. Christmas was hard, I held a glass of fizzy water like a prop. How many days is it now?', '141 days'],
['We were having a right argument at the dinner table about how old my grandad would be now if he was still with us. My aunt says he\'d be over a hundred and my dad says no chance. He was born on the 4th of May 1929, we do know that much. Who\'s right?', 'would be 97 now'],
['They\'ve given me a slot for the scan on the 2nd of February at 8.15 and told me not to eat after midnight, I\'m more annoyed about the breakfast. How many days have I got to wait, and why does waiting feel longer at night?', '31 days'],
['Trouble is it\'s all in ounces and it says to bake at 325 in the American way because she learnt it in Ohio during the war. My oven only does celsius. What should I set it to? I really don\'t want to burn this one.', 'about 165'],
['Right, curtains. The window is 7 foot 2 wide and the shop only does centimetres, and the lad on the phone sounded about twelve. My mother in law is arriving Thursday. What do I tell him?', '218.44'],
['It says a pint of buttermilk, and she\'s in Galway. I\'ve got one of those plastic jugs with only ml on. How much do I pour?', '568.26'], ['It asks for nine ounces of wool but the shop only sells it in grams now, in fifty gram balls. How many of the balls do I need to buy, do you think?', '6 balls'],
// figures that are only told
['I keep doing this thing where I lie there and count. 412 days since he left, 3 jobs, 2 flats, one cat. My sister says stop counting. I can\'t, it\'s the only thing that feels like mine.', NOTHING], ['My boy was born at 24 weeks, he weighed 1 pound 9, and today he started school. 5 years old. He didn\'t look back once. I sat in the car for an hour.', NOTHING],
['what phase of life is this, honestly', NOTHING], ['we got married under a full moon and it poured', NOTHING], ['only 3 miles to go, im dying', NOTHING], ['she lost 2 stone! im so proud', NOTHING], ['twenty to eight, im late again', NOTHING], ['i\'m 1/3 of the way through this book', NOTHING], ['two and two is four innit', NOTHING], ['it was 20 years ago today', NOTHING]
];
for (const [text, want, before] of L) { const r = says(text, before), all = [].concat(want); ok(want === NOTHING ? !r.says && !(r.tools || []).length : all.every(w => has(r.says, w)), `"${text.slice(0, 90)}"  ${r.move} ${r.wish || ''}: ${r.says || '-'}   not ${want === NOTHING ? 'nothing' : all.join(' + ')}`); }
for (const t of ['how many more days until this is over, i cant do this much longer', 'how long until this is over. i\'m so tired of everything']) ok(S.sense(t, {}).move === 'listen', 'somebody at the end of their strength is listened to: ' + t);
/* a wrong number of hers goes, and a right one stays */
const SPLIT = 'Split 60/40, 40% of 143 is 57.20.', ASKED = 'we split everything 60/40 and the electric is 143, what\'s my share if im the 40', SETTLED = [[SPLIT, ASKED, 'Your share is $57.20.', true], [SPLIT, ASKED, 'Your share is 85.80.', false], ['7 * 8 = 56', 'seven eights are??', 'Seven eights are 54.', false],
  ['2/3 cup in milliliters is 157.73.', 'two thirds of a cup in ml', 'That\'s about 158 ml.', true], ['2/3 cup in milliliters is 157.73.', 'two thirds of a cup in ml', 'That\'s about 237 ml.', false], ['At 60 g each, the total in g for 12 is 720.', 'and for 12 people?', 'You need 180 grams.', false],
  ['Split 60/40, the two parts of 143 are 85.80 and 57.20.', 'we do 60/40 and it was 143', 'So the 40 is 57.20.', true]];
for (const [facts, user, reply, stays] of SETTLED) ok((S.settle(reply, { facts, user, tool: 'calculator' }) === reply) === stays, `${stays ? 'stays' : 'goes'}: ${reply} => ${S.settle(reply, { facts, user, tool: 'calculator' })}`);
/* and through the page itself: what it works out, and what is left of her answer */
async function inPage() {
  const page = require('./tools/test-fixtures/page.js').openPage(); page.run('initializeDefaultTools()'); page.run("localStorage.setItem('sophiaSoundNote', '1')");
  page.run(`config.inferenceMode = 'local'; selectedLocalModel = 'lfm3'; localInference.ready = true; localInference.webgpuAvailable = true; localInference.worker = { postMessage() {} }; config.streamingEnabled = false; var __reply = '';
    workerGenerate = async (messages, onToken, room, tools, heat, only) => { onToken(only === 'sum' ? 'none' : __reply); return only === 'sum' ? '' : __reply; };`);
  const send = async (text, reply) => { page.give('__r', reply); page.run('__reply = __r'); page.give('__t', text); page.run("document.getElementById('messageInput').value = __t"); const sent = page.run('sendMessage()'); await page.tick(3000); await sent; return page.run('chatHistory[chatHistory.length - 1].content'); };
  await send('what is 12 times 9', '12 times 9 is 108.'); let said = await send('take 5 off that', 'That leaves 104.'); ok(/\b103\b/.test(said) && !/104/.test(said) && page.run('turnSense.facts') === '108 - 5 = 103', 'from the figure she gave: ' + said);
  said = await send(ASKED, 'Your share is 85.80.'); ok(/57\.20/.test(said) && page.run('turnSense.facts') === SPLIT, 'the share is worked out: ' + said);
  said = await send('we split it 60/40, whats my share of the electric', 'How much was it, and which part is yours?'); ok(!page.run('turnSense.facts') && /which part/.test(said), 'and with no bill she asks: ' + said);
}
/* the moon of any day, held against the long tables of sun and moon that the birth charts use */
import('./tools/astro-ephemeris.js').then(E => {
  const at = (y, d, h) => { const T = E.centuriesTT(+new Clock(y, 0, d, h) / 864e5 + 2440587.5); return (E.moonPosition(T).lon - E.sunPosition(T).lon + 720) % 360; }; let days = 0, off = 0, full = 0, missed = 0;
  for (let y = 1920; y < 2050; y += 1) for (let d = 1 + y % 5; d < 365; d += 5) {
    const day = new Clock(y, 0, d), m = S.moonOn(Clock.UTC(day.getFullYear(), day.getMonth(), day.getDate())), a = at(y, d, 0), b = at(y, d + 1, 0), name = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent']; days++;
    const near = name.indexOf(m.name) * 45, away = Math.abs((at(y, d, 21) - near + 540) % 360 - 180); if (away > (m.name.includes(' ') && /Crescent|Gibbous/.test(m.name) ? 46 : 26)) { off++; if (off < 4) console.log('  ', day.toDateString(), m.name, a.toFixed(1)); }
    if (a < 180 && b >= 180) { full++; if (m.name !== 'Full Moon' || m.more) missed++; }
  }
  ok(!off && !missed, `the moon: ${off} of ${days} days have the wrong name, ${missed} of ${full} full moons are missed`);
  return inPage();
}).then(() => {
  console.log(`right figures: ${n - bad} of ${n}` + (bad ? ` ${bad} FAILED` : '')); process.exitCode = bad ? 1 : 0;
}).catch(e => { console.log('  FAIL ' + e.message); process.exitCode = 1; });
