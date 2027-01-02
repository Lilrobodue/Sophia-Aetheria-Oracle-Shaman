/* ============================================================================
 * sophia-meanings.js — what the cards, hexagrams and figures say, in plain words
 * Load BEFORE the main inline script:  <script src="./sophia-meanings.js"></script>
 *
 * A small model remembers the traditions only roughly and fills the gaps by
 * inventing. With these lines beside a cast she speaks from what was really drawn.
 *   HEXAGRAMS  number -> [gist, [line 1 (bottom) .. line 6], all lines moving?]
 *              the Aetheria Divination app's own notes (its data/plain.json), the
 *              same words in both apps: change them there first, then here
 *   CARDS      name -> [upright, reversed]
 *   RUNES      name -> [upright, turned over (none for the eight that look the same)]
 *   FIGURES    geomantic figure -> its sense
 * Words for reflection. Nothing here is a prediction or a health claim.
 * ========================================================================= */
(function (global) {
'use strict';
const CARDS = {
"The Fool": [
"a leap, a fresh start taken on trust",
"holding back, or jumping without looking"
],
"The Magician": [
"you already hold the tools; begin",
"scattered effort, or a talent left unused"
],
"The High Priestess": [
"quiet knowing; wait and listen underneath",
"not trusting what you already sense"
],
"The Empress": [
"growing, nurturing, letting good things ripen",
"giving everything away, or a garden left dry"
],
"The Emperor": [
"structure, steady ground, saying what the rules are",
"control held too tightly, or no frame at all"
],
"The Hierophant": [
"teaching, tradition, learning from those before you",
"finding your own way outside the custom"
],
"The Lovers": [
"a choice made with the whole heart; true bond",
"pulled two ways, values out of step"
],
"The Chariot": [
"moving forward by holding two forces together",
"pushing with no direction, or stalled"
],
"Strength": [
"patient courage; gentleness that outlasts force",
"self-doubt, or a temper run short"
],
"The Hermit": [
"stepping back with a small lamp to hear yourself",
"alone too long, or avoiding the quiet"
],
"Wheel of Fortune": [
"the turn of things; what was down comes round",
"resisting a change already under way"
],
"Justice": [
"fairness, cause and effect, telling it straight",
"something unfair, or not owning a part in it"
],
"The Hanged Man": [
"a pause that shows things from the other side",
"stuck waiting, a sacrifice that serves no one"
],
"Death": [
"an ending that clears the ground for what is next",
"clinging to what is already over"
],
"Temperance": [
"mixing slowly, the middle way, patience",
"too much of one thing, out of balance"
],
"The Devil": [
"a habit or bond that holds you; see the loose chain",
"the chain is slipping, you are getting free"
],
"The Tower": [
"a sudden shake that shows what was not solid",
"a shock delayed, or dreading a change"
],
"The Star": [
"hope after the storm, trust coming back",
"faith running low; tend the small light"
],
"The Moon": [
"unclear paths, dreams, fears that look bigger at night",
"the fog lifting, a fear named"
],
"The Sun": [
"warmth, plain joy, being seen",
"joy a little clouded, or hard to let in"
],
"Judgement": [
"a call to wake up and answer honestly",
"judging yourself too hard, ignoring the call"
],
"The World": [
"a circle completed; whole, ready for the next",
"nearly there, one thing left to finish"
],
"Ace of Wands": [
"a spark, the urge to begin",
"a slow start, a spark not yet caught"
],
"Two of Wands": [
"planning, looking out over what could be",
"fear of leaving what you know"
],
"Three of Wands": [
"waiting for ships already sent; widening view",
"delays, plans that need another look"
],
"Four of Wands": [
"coming home, a reason to celebrate",
"unsettled at home, a party put off"
],
"Five of Wands": [
"friendly scuffle, too many voices",
"avoiding a quarrel, or finding common ground"
],
"Six of Wands": [
"being recognised for what you did",
"wanting praise that does not come"
],
"Seven of Wands": [
"standing your ground",
"worn out from defending"
],
"Eight of Wands": [
"things moving fast, news in the air",
"rushing, or everything held up"
],
"Nine of Wands": [
"tired but still on guard, one last stretch",
"stubborn, or ready to drop the guard"
],
"Ten of Wands": [
"carrying too much",
"putting some of the load down"
],
"Page of Wands": [
"curious, eager, a message of something new",
"a bright idea that fizzles"
],
"Knight of Wands": [
"bold, restless, off on an adventure",
"hasty, burning too hot"
],
"Queen of Wands": [
"warm, sure of herself, drawing others in",
"confidence dimmed, or jealous"
],
"King of Wands": [
"a leader with a vision who takes charge",
"overbearing, or a promise too big"
],
"Ace of Cups": [
"a heart filling, new feeling",
"feeling held back, a cup turned over"
],
"Two of Cups": [
"two meeting as equals, mutual care",
"out of step with each other"
],
"Three of Cups": [
"friends, celebration, being held by your people",
"overdoing it, or feeling left out"
],
"Four of Cups": [
"bored with what is offered, looking inward",
"noticing the gift at last"
],
"Five of Cups": [
"grief over what spilled; two cups still stand",
"turning back towards what remains"
],
"Six of Cups": [
"sweet memory, kindness from the past",
"living too much in the old days"
],
"Seven of Cups": [
"many dreams, hard to choose",
"seeing clearly which wish is real"
],
"Eight of Cups": [
"walking away from what no longer feeds you",
"afraid to leave, or drifting"
],
"Nine of Cups": [
"a wish granted, contentment",
"having it all and still missing something"
],
"Ten of Cups": [
"happy home, hearts at peace together",
"strain under a pretty picture"
],
"Page of Cups": [
"a gentle surprise, a tender message",
"moody, or a feeling not taken seriously"
],
"Knight of Cups": [
"following the heart, an invitation",
"a charming promise with little under it"
],
"Queen of Cups": [
"deep kindness, feeling with others",
"giving until empty"
],
"King of Cups": [
"calm feeling, steady in rough water",
"feelings kept under a lid"
],
"Ace of Swords": [
"a clear thought that cuts through",
"muddled, or the truth used as a weapon"
],
"Two of Swords": [
"a choice held off, eyes covered",
"the blindfold coming off"
],
"Three of Swords": [
"heartache, words that hurt",
"beginning to mend"
],
"Four of Swords": [
"rest, stillness, putting the sword down",
"restless, resting too little"
],
"Five of Swords": [
"winning in a way that costs",
"making peace after a quarrel"
],
"Six of Swords": [
"leaving rough water for calmer",
"finding it hard to move on"
],
"Seven of Swords": [
"something done on the quiet, strategy",
"coming clean"
],
"Eight of Swords": [
"feeling trapped, though the ropes are loose",
"finding the way out"
],
"Nine of Swords": [
"worry at three in the morning",
"the worst of the worry passing"
],
"Ten of Swords": [
"the end of a hard stretch, rock bottom",
"slowly getting up again"
],
"Page of Swords": [
"curious, watchful, full of questions",
"gossip, or words too quick"
],
"Knight of Swords": [
"charging in, quick and blunt",
"slowing down, or reckless words"
],
"Queen of Swords": [
"honest, clear, has seen a lot",
"cold, or too hard on others"
],
"King of Swords": [
"fair judgement, thinking before speaking",
"using cleverness to control"
],
"Ace of Pentacles": [
"a seed in the hand, a real chance",
"a chance slipping by, poor footing"
],
"Two of Pentacles": [
"juggling two things and keeping both up",
"dropping a ball, overstretched"
],
"Three of Pentacles": [
"good work done together, craft",
"effort not matched, working alone"
],
"Four of Pentacles": [
"holding on tight, guarding what you have",
"loosening the grip, or spending freely"
],
"Five of Pentacles": [
"hard times, feeling left in the cold",
"help is near, coming in from the cold"
],
"Six of Pentacles": [
"giving and receiving fairly",
"help with strings attached"
],
"Seven of Pentacles": [
"looking over slow growth; be patient",
"tired of waiting, effort in the wrong place"
],
"Eight of Pentacles": [
"practice, one careful piece after another",
"bored with the work, or cutting corners"
],
"Nine of Pentacles": [
"enjoying what you built by yourself",
"working so hard there is no time to enjoy it"
],
"Ten of Pentacles": [
"family, roots, something that lasts",
"trouble over money or family"
],
"Page of Pentacles": [
"a learner with a real plan",
"putting things off"
],
"Knight of Pentacles": [
"slow, steady, keeps his word",
"stuck in a rut"
],
"Queen of Pentacles": [
"practical care, a warm and well-kept home",
"caring for everyone but yourself"
],
"King of Pentacles": [
"solid success, generous with it",
"measuring all by money"
]
};
const FIGURES = {
"Via": "the road; change, moving on",
"Populus": "the people; a crowd, going along, waiting",
"Carcer": "the prison; held in, delay, a limit",
"Coniunctio": "the meeting; joining, a reunion",
"Fortuna Major": "the greater fortune; success that lasts, from within",
"Fortuna Minor": "the lesser fortune; quick help from outside, passing",
"Acquisitio": "gain; something comes into the hand",
"Amissio": "loss; something slips from the hand",
"Laetitia": "joy; rising spirits",
"Tristitia": "sorrow; weight, sinking, deep roots",
"Rubeus": "red; heat, passion, take care",
"Albus": "white; peace, clear thinking",
"Puer": "the boy; bold, hasty",
"Puella": "the girl; charm, harmony",
"Cauda Draconis": "the dragon’s tail; an ending, letting go",
"Caput Draconis": "the dragon’s head; a beginning, a way in"
};
const HEXAGRAMS = {
"1": ["Pure creative force: strong, original and able to get things moving. Great success is open to you if you keep your aim true and your effort steady.", ["The dragon is still hidden in the deep. Your strength is real but not ready to show; gather it and don’t act yet.", "The dragon appears in the field. Your ability is starting to be seen; seek out a mentor or someone of influence.", "Busy all day and still alert at night. The pace is demanding and a little risky, but steady care keeps you from mistakes.", "Poised to leap but still in the deep. You’re free to rise or to hold back; either choice is fine if it’s true to you.", "The dragon flies in the sky: your power is fully in play. Use it alongside the people who matter; this is real influence.", "The dragon has flown too high. Pushing past your limit brings regret; ease off before pride cuts you off from others."], "A flight of dragons with no head: great strength, and no one needs to dominate. Lead without lording it over anyone, and it goes well."],
"2": ["Earth receives, supports and brings things to life. This is a time to follow and build steadily rather than lead the charge; patience gets further than force.", ["Frost underfoot means hard ice is coming. Notice the small early signs and prepare now, while it’s easy.", "Straight, square and great. Be simply and naturally yourself; what you need comes without forcing.", "Keep your gifts under wraps and hold steady. Serve the work without chasing credit, and it finishes well.", "Keep the sack tied: stay discreet and hold your plans close. Speaking up now earns neither praise nor blame, so there’s nothing to gain by forcing it.", "The yellow undergarment: quiet worth that doesn’t need to show off. Modest excellence brings real good fortune.", "Dragons fight in the wild and both bleed. Clinging too hard to your position ends in a clash that hurts everyone; yield before it comes to that."], "Lasting, steady faithfulness is what brings advantage now."],
"3": ["A tangled, difficult beginning, like a sprout pushing through hard ground. Keep going, but don’t rush ahead alone; find helpers and put some order in place.", ["An obstacle right at the start. Don’t force it; stay true to your aim and gather allies who can help you lead.", "Stuck and turning back, and an offer comes that isn’t quite right. It’s fine to decline and wait; what’s meant for you arrives in its own time.", "Chasing a deer without a guide only leads you deeper into the woods. You don’t know this ground well enough; let this one go.", "You can’t get there alone. Accept the help or partnership that’s offered; moving forward together goes well.", "It’s hard to share what you have right now. Small, careful steps work; a big push would backfire.", "Stuck, and weeping over it. Don’t stay frozen in despair; this can’t last, so change course."]],
"4": ["Not knowing yet, and needing to learn. Bring sincere questions to a good teacher and ask once; asking the same thing again and again only muddies the answer.", ["Learning takes some discipline to break old habits. Be firm, but don’t stay harsh, or it turns into regret.", "Patience with people who don’t know yet brings good fortune. You can carry more responsibility than you think.", "Don’t throw yourself at whoever looks most impressive. Losing yourself to win someone’s favor brings nothing good.", "Stuck in your own confusion and cut off from good advice. Reach out for help, or this turns into regret.", "Open and teachable, like a child. A beginner’s mind brings good fortune.", "Correct mistakes to protect, not to punish. Discipline that guards people works; harshness doesn’t."]],
"5": ["Clouds gather before the rain; the time isn’t here yet. Wait with quiet confidence and keep yourself nourished, so you’re ready to cross when the moment comes.", ["Waiting far from the trouble. Carry on with your normal life; staying steady keeps you clear of mistakes.", "Waiting nearer the water, with a little gossip or criticism. Stay calm and it ends well.", "Stuck in the mud at the river’s edge. Impatience has put you somewhere exposed, and you’re inviting trouble; be careful.", "Waiting in a dangerous place. Stay calm and don’t thrash about; you’ll find your way out.", "Waiting with food and wine: a pause to rest and enjoy. Stay steady and good fortune comes.", "You’ve fallen into the pit, and unexpected guests arrive. Welcome them with respect; help comes from where you didn’t look for it."]],
"6": ["Two sides pulling apart. Even if you’re right, fighting to the bitter end costs too much; stay cautious, find a fair mediator and meet halfway.", ["Don’t drag the dispute out. A few sharp words, and then it ends well.", "You can’t win this one. Step back quietly to safer ground; there’s no shame in it, and it spares the people around you.", "Live on what you’ve honestly earned and don’t reach for more. It feels risky, but it ends well.", "You could fight, but you choose not to. Turning back to what’s right brings peace and good fortune.", "A fair judge settles the dispute. Bring it to someone trusted and just, and it goes very well.", "Winning by force gets you the prize, then you lose it again and again. A victory won through conflict doesn’t last."]],
"7": ["Many people organized toward one aim. It needs discipline, a clear purpose and a steady, experienced leader who earns trust; lead by serving the group.", ["Start in good order. Without clear rules and a good reason from the outset, things go wrong.", "Lead from among your people, not above them. You’re trusted and backed, and it goes well.", "Too many people in charge, or the wrong ones. Scattered leadership brings losses; sort it out.", "A strategic retreat. Pulling back from a fight you can’t win is wise, not a mistake.", "Something is eating your field, so deal with it. Put one experienced person in charge, not a crowd of opinions.", "The work is done, and rewards and roles are handed out. Give lasting responsibility only to people of good character."]],
"8": ["People drawing together around a trusted center. Ask yourself honestly whether you’re ready to lead or to join, and don’t hesitate too long; latecomers miss out.", ["Join with plain sincerity, nothing fancy. Real honesty draws people to you.", "Your closeness comes from the heart, not from calculation. Stay true to yourself within it, and it goes well.", "You’re drawn to the wrong people. Be friendly, but don’t bind yourself to them.", "Show your loyalty openly to someone worth following. It goes well.", "Keep the circle open: whoever wants to join, joins, and whoever leaves goes freely. That trust draws people in naturally.", "You waited too long to commit and missed the moment. Without a clear first step, joining now is hard."]],
"9": ["Dense clouds, but no rain yet: a small force gently holds back a larger one. Work through gentle influence and small steps for now; the release will come.", ["You return to your own path. There’s nothing wrong in that, and it goes well.", "Others draw you back to the right road, and you go with them. Good fortune.", "The wheels come off: forcing ahead breaks down and people fall out. Stop pushing; this isn’t the moment.", "Honest, sincere intent defuses the danger. The fear eases, and there’s no mistake.", "Sincere and generous, you draw others in. Share what you have; loyalty makes everyone richer.", "The rain has come and the goal is reached. Enjoy it and stop here; pushing further now would undo what you’ve gained."]],
"10": ["Treading on the tiger’s tail, and it doesn’t bite. Handle a delicate or risky situation with courtesy, care and a light step, and you’ll come through.", ["Walk your usual, simple path. Going ahead plainly and honestly is no mistake.", "A smooth, level road for someone quiet and independent. Staying true to yourself brings good fortune.", "Overestimating yourself, like a one-eyed man sure he sees clearly. Step on the tiger’s tail like this and it bites; don’t bluff beyond your strength.", "You’re on the tiger’s tail. Move with great care, and it ends well.", "Striding ahead with total resolve. Being right isn’t enough here; stay alert to the danger.", "Look back over the road you’ve walked. If your conduct holds up, great good fortune follows."]],
"11": ["Heaven and earth in harmony: the small departs and the great arrives. A time of peace and flow when things grow well; enjoy it, and keep it balanced.", ["Pull one blade of grass and its neighbors come with it. Move together with like-minded people; going ahead is fortunate.", "Be generous with rough edges, bold when it counts and mindful of those far away. Fairness without favorites keeps the peace.", "Every level road eventually slopes; nothing stays fixed. Stay steady when things turn, and enjoy what you have while you have it.", "You come down to meet people without flaunting what you have. Open-hearted trust between neighbors carries this.", "Someone in a high place joins with someone humble, in true modesty. That union brings blessing and great good fortune.", "The wall slides back into the moat: the peace is ending. Don’t fight the change with force; look after your own people."]],
"12": ["Heaven and earth out of touch: things stall and communication breaks down. Don’t force your way through or trade away your values; hold back quietly until the tide turns.", ["Step back together with the people who share your values. Staying true in hard times goes well.", "Going along quietly suits small aims. If your aim is bigger, bear the standstill without selling out; that’s how you come through.", "You feel the shame of having climbed where you didn’t belong. That discomfort is the start of turning it around.", "Act from a higher purpose and the tide begins to turn. Others will share in the good that comes.", "The standstill is ending, and you can help end it. Keep in mind how fragile things still are, and you’ll hold firm.", "The standstill breaks. First it’s hard, and then comes joy."]],
"13": ["People joining together in the open, not behind closed doors. Shared purpose makes big crossings possible; keep it fair and inclusive rather than cliquish.", ["Stepping out your front door to meet people. Open fellowship with nothing hidden is no mistake.", "Sticking only with your own clan or clique. Favoritism leads to regret; widen the circle.", "Hiding your weapons and watching from the hilltop. Distrust keeps you stuck for a long time; this fight goes nowhere.", "You climb the wall but don’t attack. Stepping back from a fight you can’t justify brings good fortune.", "Tears first, then laughter. Obstacles keep people apart for a while, but they come together in the end.", "Fellowship out at the edges, with people farther away. It isn’t the deepest bond, but there’s no regret in it."]],
"14": ["Great abundance, like the sun high overhead shining on everything. Things go very well; hold your wealth and influence with modesty and use them generously.", ["Plenty, and no harm yet. Stay aware of the risks that come with having much, and you’ll avoid mistakes.", "A big wagon, loaded and ready. You have what it takes to carry this wherever it needs to go.", "Offer what you have to something greater than yourself. A small-minded person would hoard it; share it instead.", "Don’t flaunt your wealth or compete with those above you. Quiet restraint keeps you clear of trouble.", "Your sincerity draws sincerity back. Be warm but keep a quiet dignity, and it goes well.", "Blessed from above: everything works in your favor now."]],
"15": ["Modesty: the mountain that sits beneath the earth. Quiet, balanced humility carries things to a good end; it evens out excess and draws real support.", ["Modest even about your modesty. With this, even a big crossing is possible, and it goes well.", "Your humility has quietly become known. Stay true to it and it goes well.", "Hard-working and still humble after real achievement. You’ll see it through to the end, with good fortune.", "Everything you do helps now. Keep your humility active, not just for show.", "You don’t need wealth to rally people. When firmness is truly needed, act with it; everything goes well.", "Your humility is well known. Now put your own house in order; discipline starts with yourself."]],
"16": ["Thunder bursts out of the earth: energy that makes people want to move together. Rally helpers and act; shared feeling, and music most of all, carries the moment.", ["Bragging about your good feelings or connections. Showing off like this brings misfortune.", "Steady as a rock and not swept up in the hype. You see what’s coming early, and it goes well.", "Waiting for someone else to lift you up. Realize it soon, or you’ll regret the delay.", "You’re the source of the enthusiasm. Great success is possible; trust yourself and others, and friends gather around.", "Under steady pressure, yet it doesn’t break you. You keep going, and the strain keeps you alert.", "Lost in excitement and pleasure. Even this late, changing course clears it; no harm done."]],
"17": ["Following: moving with the times and with the right people. To be followed, first learn to follow; adapt willingly, but only to what is right.", ["Your direction is shifting. Stay grounded and go out to meet people widely; it works out well.", "Clinging to something small and immature, you lose something wiser and better. Choose carefully whom and what you follow.", "Choosing the wiser path means letting something smaller go. That’s the right trade; stay firm in it.", "People follow you for what they can get. Even if you’re in the right, that’s risky; keep your motives clear and sincere.", "You trust and follow what is truly good. Good fortune.", "A bond so deep it holds you fast, a devotion worth honoring. Follow it."]],
"18": ["Work on what has been spoiled: old problems, often inherited, need fixing now. Face them squarely, think carefully before you start and follow through after.", ["Fixing damage left by those before you. It’s risky, but done well it clears their name and ends well.", "Repairing damage that came from softness or neglect. Be gentle about it; too much rigor will hurt.", "Fixing old damage with a heavy hand. There may be a little regret, but no real mistake.", "Letting old problems slide. Tolerating the rot now leads to regret later.", "Setting things right with the help of good people. You earn praise for it.", "Stepping back from public roles to tend your own inner work. That is a worthy path too."]],
"19": ["Approach: good things draw near, like spring advancing. Make the most of the rising energy, but remember that seasons turn; prepare now for the dip that comes later.", ["Moving forward together with the right people. Stay true to what’s right, and it goes well.", "Advancing together, with everything in your favor. Don’t worry about what comes later.", "Approaching too easily and carelessly. Nothing good comes of that, but if you take it seriously now, no harm is done.", "Approaching wholeheartedly and in the right spirit. No mistake.", "Leading wisely by choosing capable people and trusting them. Good fortune.", "Approaching with generous, big-hearted sincerity. Good fortune, and no mistakes."]],
"20": ["Contemplation: looking deeply, and being seen. Step back to take in the whole picture and let your sincerity show quietly; people take their cue from what you model.", ["Looking at things like a child, without real understanding. That’s forgivable in a beginner, but you can see more deeply than this.", "Peeking out through a crack in the door. A narrow view is fine for small, private matters, not for big decisions.", "Look honestly at your own life and choices. Let that tell you whether to go forward or pull back.", "You can see how things really work at the top. Offer your talents where they can serve the whole.", "Look at the effect you have on others. If it’s good, there’s no mistake.", "Look at yourself from a distance, free of ego. There’s no mistake in that."]],
"21": ["Biting through: something is blocking the way and has to be dealt with firmly. Name the obstacle and act decisively and fairly; clear justice gets things flowing again.", ["A small penalty early on, like catching your foot. The warning stops a bigger mistake.", "Biting through something tender and going a little too far. It’s more force than needed, but no real mistake.", "Biting into old, tough meat and hitting something foul. An unpleasant task; a small regret, but no real mistake.", "Chewing through something hard and bony. Stay tough and straight about it, and you win what you’re after.", "A hard bite, but you find gold in it. Stay fair and aware of the risks; no mistake.", "So stuck in the wrong that you no longer hear warnings. This ends badly; listen while you still can."]],
"22": ["Grace: beauty and form that make things lovely. Good for small matters and the way things look; keep it simple, and don’t mistake the surface for the substance.", ["Grace in the feet: leave the carriage and walk. Choose the simple, honest way over the showy one.", "Grooming the beard: form that follows substance. Tend to appearances, but let them rest on something real.", "Everything is lovely and flowing. Enjoy it, but stay steady and don’t drift into comfort.", "Plainness over polish, like a white horse with wings. What looks like a threat is really an offer of connection.", "A modest gift feels embarrassing next to grand ones. Sincerity counts more than show, and it ends well.", "Simple white with no ornament at all. Pure simplicity is best now; no mistake."]],
"23": ["Splitting apart: things are breaking down from below, like a house whose supports are eroding. Don’t push or start anything new; stay steady and wait it out.", ["The bed’s legs are being cut from under you. Trouble is eating at the base; stay alert and wait it out.", "The damage reaches the frame, and you’re isolated. Be cautious and don’t cling stubbornly.", "You’re surrounded by trouble but don’t join in. Breaking from the wrong crowd is no mistake.", "The damage reaches you personally. This is a hard moment; endure it.", "The turn begins: things fall into order and favor returns. Everything goes well from here.", "One ripe fruit survives, and new growth will come from its seed. The good are carried forward; the petty wreck their own homes."]],
"24": ["Return: after the darkest point, the light comes back. Let the new start grow gently and naturally; turn back toward what’s right, and friends will come.", ["You catch a small misstep and turn back right away. Great good fortune.", "Returning gracefully, helped by good company. Good fortune.", "You keep straying and coming back. It’s risky, but each return still counts.", "Walking with the crowd, you turn back to your own way alone. Follow your inner compass.", "A wholehearted return with no excuses. No regret.", "You missed the moment to turn back. Clinging to the wrong course now does lasting damage; accept that, and change."]],
"25": ["Innocence: acting naturally and without scheming, true to the moment. Sincerity carries you; hidden motives or forced plans lead you astray.", ["Acting from a pure, unscheming heart. Going forward like this goes well.", "Do each task for its own sake, not for what it will bring. Then it’s good to go ahead.", "Undeserved trouble: someone else walks off with the ox and you get the blame. Bad luck can strike the innocent; don’t take it as a verdict on you.", "Stay true to yourself and nothing goes wrong. Don’t let others talk you out of what you know.", "An unexpected setback you didn’t cause. Don’t scramble for drastic fixes; it resolves in its own course, and relief comes.", "Even with good intentions, now isn’t the time to act. Wait; moving now leads to mistakes."]],
"26": ["Great taming: strength held in check and stored up, like a mountain holding heaven’s power. Build your inner resources, learn from the past and, when ready, take on something big.", ["There’s danger ahead. Stop and wait; holding back is the smart move.", "The axle is off the cart, so you can’t move now. Accept the pause without resentment.", "Good horses racing ahead: the way opens. Stay alert, practice your skills every day and keep your guard up; then go.", "A guard on the young bull’s horns: restraint applied early, before any harm is done. Great good fortune.", "The boar’s tusks are tamed by changing its nature, not by force. Deal with the root cause, and it goes well.", "The way of heaven opens wide. The long buildup pays off; move freely now."]],
"27": ["Nourishment: the open mouth. Pay attention to what you take in and what you give out, in words, work and care; choose what truly sustains.", ["You drop your own gifts and gaze hungrily at what others have. Envy like this brings misfortune.", "Looking for support in the wrong places. Leaning on others when you could stand on your own leads to trouble.", "Chasing what doesn’t nourish you. However hard you pursue it, it does harm; stop for a long while.", "Seeking good help to feed a worthy aim. Look for it with a tiger’s steady focus; no mistake.", "You can’t provide on your own right now. Lean on someone wiser and stay steady, but take no big risks.", "You’re the one others depend on. The responsibility is heavy, but it goes well; take on the big task."]],
"28": ["Great exceeding: too much weight on a sagging beam. Something has to give, so act, and act soon, but with gentle care rather than force.", ["Laying soft white rushes under what you set down. Extra care at the start is never wasted.", "An old willow puts out new shoots. An unlikely renewal works out well.", "The beam is sagging and you keep pushing. Stubborn force here brings collapse; accept help.", "The beam is braced and holds. Good fortune, as long as you don’t lean on the wrong support.", "An old willow blooms but won’t bear fruit. It’s showy but goes nowhere; no blame, no praise.", "In over your head, wading on for something that matters. It’s dangerous, but no one can blame you for trying."]],
"29": ["The abyss, water upon water: danger that repeats. Keep flowing like water, true to your heart and to what you know; sincerity carries you through the deep places.", ["Falling into the pit within the pit. Getting used to danger makes it worse; don’t settle into it.", "Still in danger. Don’t try to escape all at once; small steps get you a little further.", "Danger whichever way you turn. Don’t act yet; wait until the way out is clear.", "A jug of wine, a bowl of rice, plain clay cups. Simple sincerity gets you through; no mistake in the end.", "The water doesn’t overflow; it finds its level. Do just enough to get out; no mistake.", "Tied up in a thorny place and not learning from it. A long, hard stretch; change your ways to get free."]],
"30": ["Radiance: fire that shines by clinging to what feeds it. Clarity and warmth come from staying connected to what is true; tend it gently and patiently.", ["Busy footsteps first thing in the morning. Start calmly and respectfully, and there’s no mistake.", "Yellow light: the balanced middle, like the midday sun. Great good fortune.", "The sun is setting. Enjoy what you have instead of lamenting that time passes; gloom brings misfortune.", "A sudden blaze that burns out fast. Flashy haste is quickly spent and cast aside; steady yourself.", "Tears flowing and sighing. Real sorrow and a change of heart bring good fortune.", "Correcting what’s wrong at its root. Deal with the ringleader and spare the followers; no mistake."]],
"31": ["Influence: mutual attraction, the pull between two people or ideas. Stay open and receptive and let yourself be moved; a genuine connection goes well.", ["A first stir, felt only in the big toe. The attraction hasn’t become action yet.", "Your legs want to move before your mind is sure. Wait and stay put; acting now brings trouble.", "Chasing every impulse, or chasing whoever you’re drawn to. Going on like this leads to regret.", "Steady, true feeling makes this work. If you scheme or waver, only a few will follow.", "Moved only in the firm muscles of the back. Unswayed and without regret, but with no deep connection either.", "All talk: influence through words alone. Empty persuasion doesn’t reach anyone."]],
"32": ["Duration: what lasts. Stay steady and committed through change, like thunder and wind that keep returning; consistency builds real, enduring success.", ["Demanding permanence too soon. Wanting it all to last before it has grown leads nowhere.", "Regrets fade. Keep to the middle way and don’t overreach.", "Your character wobbles with your moods. Inconsistency brings embarrassment and regret.", "Hunting where there’s nothing to catch. Persistence in the wrong place gets you nothing; change where you’re looking.", "Steady loyalty that simply follows. That suits a supporting role; if the moment asks you to lead, adapt.", "Restless, constant agitation. Rushing around never lasts; calm down."]],
"33": ["Retreat: the wise step back when the tide turns against them. Withdraw in good time and with dignity, not in panic or anger; stepping back now saves your strength for later.", ["You’re at the back of the retreat, closest to the danger. Make no moves now; keep still.", "Holding on with a bond as strong as ox hide. Stay loyal to what’s right; nothing can pull you away.", "You want to step back, but ties hold you. Take care of the people who depend on you, and it goes better.", "Leaving gracefully, even though part of you would like to stay. It takes maturity, and it goes well.", "A well-timed, friendly retreat. Stay firm in your decision; good fortune.", "A cheerful, clear-headed retreat with no regrets. Everything works in your favor."]],
"34": ["Great power: strength is surging. Use it with restraint and fairness; true power knows when not to push.", ["Strength only in your toes, eager to charge ahead. Pushing forward now leads to trouble.", "Power is growing and things look good. Stay balanced and don’t overdo it; good fortune.", "Showing off your strength. A ram that butts the fence gets its horns stuck; don’t force it.", "The fence gives way without a fight. Quiet, steady strength wins, and regret disappears.", "The goat wanders off without a fuss. Let go of stubbornness easily; no regret.", "Stuck at the fence, unable to go forward or back. See the difficulty clearly and wait; then it resolves well."]],
"35": ["Progress: the sun rising over the earth. Things move forward easily and your worth is recognized; stay clear, bright and generous as you rise.", ["You want to move ahead but get held back. Stay calm and true; if you aren’t trusted yet, keep being generous, and it goes well.", "Progress is slow and you feel low about it. Keep going; unexpected help comes from a caring elder or mentor.", "Everyone is with you. Moving together, regrets fade.", "Moving ahead like a hoarding rodent, grabbing what you can. Greed near the top is risky; change your aim.", "Regrets vanish. Don’t worry about gain or loss; moving ahead is fortunate.", "Using force only to set your own house in order. It’s risky and can feel harsh, but it works."]],
"36": ["The light is hidden: a dark time when openness gets hurt. Keep your inner light burning but shield it for now; stay true quietly and wait for dawn.", ["Flying low with drooping wings. Leaving a bad situation may cost you and draw criticism, but go anyway.", "Hurt, but not badly. Use all your strength to get yourself and others out; good fortune.", "You catch the source of the darkness. Don’t try to fix everything at once; change takes time.", "You see the darkness from the inside and understand it. Leave while you still can.", "Like the prince who hid his wisdom to survive a tyrant. Conceal your light and stay true within; that’s the right way.", "Darkness at its peak climbs high, then falls into the earth. What is dark destroys itself, and the light returns."]],
"37": ["The family: everyone in their place, bound by care and clear roles. Order at home begins with your own conduct; be steady, warm and true to your word.", ["Set clear ground rules from the start. Firm boundaries early prevent regret later.", "Tend the heart of the home, looking after everyone’s everyday needs. Quiet devotion like this is fortunate.", "Too strict at home brings some regret, but too lax is worse. Firm is better than chaotic.", "You bring abundance to your household. Great good fortune.", "Leading your household by love, not fear. No need to worry; good fortune.", "Sincere and dignified in how you lead. It ends well."]],
"38": ["Opposition: fire rises and water sinks, and people pull in different directions. Big plans stall, but small steps still work; find common ground and respect the differences.", ["Don’t chase what has left you; like a runaway horse, it comes back on its own. Be civil even with difficult people.", "A chance meeting in a side lane. An informal connection works; no mistake.", "Everything seems against you: held back and mistreated. A bad start, but it ends well.", "Isolated amid discord, you meet a kindred spirit. Trust each other; it’s risky, but no mistake.", "Regret fades as an ally reaches through the misunderstanding. Go forward together; no mistake.", "Isolation makes you see enemies everywhere. Lower your bow: they’re friends, not foes. The tension breaks like rain, and it goes well."]],
"39": ["Obstruction: a steep mountain with deep water ahead. Don’t charge the obstacle; pause, look inward, gather allies and seek good guidance before moving on.", ["Going ahead leads into trouble. Wait; holding back now earns respect.", "Obstacle after obstacle, faced for others’ sake rather than your own. It isn’t your fault; keep serving.", "Going forward only leads into danger. Turn back to your people; they’re glad you did.", "Going alone is too hard. Stay and join forces, and gather support first.", "In the thick of it, friends come to help. Keep your center; you’re not alone.", "Don’t walk away from the struggle. Stay and help, with wise counsel; great good fortune."]],
"40": ["Deliverance: the storm breaks and the tension releases. Clear the air, forgive what you can and get back to normal; if something is still left to do, do it promptly.", ["The knot is untied. Rest and recover; no mistake.", "You catch three foxes and find golden arrows. Straight dealing clears out cunning; good fortune.", "Riding in style with a load you shouldn’t carry invites thieves. Don’t show off beyond your means.", "Let go of a hanger-on who’s been holding you back. Then true friends come, and trust follows.", "Free yourself from what holds you back, inside and out. Even the doubters will see it; good fortune.", "The last obstacle sits high on the wall. One clean shot removes it, and everything works in your favor."]],
"41": ["Decrease: a time of less. Simplify, cut back and give sincerely; even a small offering from the heart is enough, and letting go now makes room for what comes.", ["Drop your own work to help someone. That’s good, but think about how much you can truly give.", "Stay true to yourself. You can help others without giving yourself away; don’t overextend.", "Three people on the road lose one, and one walking alone finds a companion. Some groups need to shrink to make room for real bonds.", "Letting go of a fault makes others glad to come near. No mistake.", "Blessings arrive that can’t be turned away. Great good fortune.", "You grow others’ fortunes at no cost to yourself. Everything works, and help comes from everywhere."]],
"42": ["Increase: a time of gain, when those above give to those below. Act boldly and generously; the good you share multiplies, so make the most of it while it lasts.", ["Backed from above, you can take on something big. Aim high; with good results, no one will fault you.", "Blessings come that can’t be refused. Stay steady and humble, and it goes very well.", "Even misfortune can turn into a gain. Stay sincere and centered, and you come out without blame.", "Your advice is taken. You’re trusted to help with a big move or change; stay fair and balanced.", "Kindness that asks for nothing back. No doubt about it: great good fortune, and people recognize your goodness.", "Helping no one while grabbing for yourself turns people against you. An unsteady heart leads to trouble."]],
"43": ["Breakthrough: the moment to name a problem openly and resolve it. Be honest and determined but not violent; make the truth known and let fairness carry the day.", ["Rushing ahead too soon. You’re not strong enough yet; going now brings mistakes.", "On guard, and calling for help. Even if trouble comes in the night, you’re ready; don’t worry.", "Showing your anger openly backfires. Walk your path alone if you must; you’ll be misunderstood for a while, but you’re not at fault.", "Restless and stuck, unable to settle. Letting yourself be led would help, but you won’t listen.", "Weeds that keep coming back. Stay resolute and centered and pull them out; no mistake.", "No one to call on when it matters. Ignoring the last remaining problem leads to trouble in the end."]],
"44": ["Coming to meet: an unexpected influence turns up, attractive and strong. Welcome the encounter, but don’t let something that isn’t right take hold; set limits early.", ["Put the brake on right away. Stopping a bad influence at the start goes well; letting it run causes trouble.", "Keep it contained, like fish in a wrapper. Handle it yourself before it spreads to others; no mistake.", "You can’t sit still, and you can’t move easily either. Uncomfortable and risky, but no big mistake.", "The wrapper is empty: you’ve lost touch with the people you need. Neglect brings trouble.", "A tree shading the ripening melon. Protect what’s growing and keep your gifts quiet; good things come as if from heaven.", "Meeting others with your horns lowered. Pulling away may bring some regret, but no real mistake."]],
"45": ["Gathering together: people come together around a shared center and purpose. Good leadership and sincerity hold the group; prepare for the unexpected, too.", ["You want to join, but confusion gets in the way. Just ask for help; one handshake turns tears into smiles.", "Drawn in by the right people. Go along; sincerity matters more than grand gestures.", "Trying to fit in and feeling left out. Keep moving toward the group anyway; no big mistake.", "Gathering people for the good of all, not for yourself, goes very well; then no one can fault you.", "People gather around you. If some still doubt you, keep being steady and true, and trust will grow.", "Tears and sighs: you feel misunderstood. The sadness is honest; no mistake."]],
"46": ["Pushing upward: growth like a sapling rising from the earth, slow and steady. Keep working patiently, seek good guidance and don’t worry; the way up is open.", ["Welcomed as you rise. Great good fortune.", "A small offering, given sincerely, is enough. No mistake.", "You rise easily, as if into an empty city. Enjoy the ease, but stay aware.", "You’re honored and given a meaningful role. Good fortune.", "Climbing step by step. Steady progress brings good fortune.", "Climbing blindly without knowing where to. Keep your integrity steady, or slow down."]],
"47": ["Oppression: exhausted and hemmed in, like a lake drained dry. Stay cheerful inside and true to yourself; words won’t convince anyone now, so let your steadiness speak.", ["Sitting under a bare tree, feeling sorry for yourself. Gloom keeps you stuck; don’t lose heart.", "Plenty around you, yet weary inside. Help is coming; wait for it with sincerity.", "Stuck between a rock and thorns, with no comfort at home. Stop fighting what can’t be moved.", "Help comes slowly and awkwardly. There’s some embarrassment, but it ends well.", "Blocked from above and below. Stay calm and sincere; relief comes slowly.", "Tangled in vines and teetering. Realize that you can move; once you do, it goes well."]],
"48": ["The well: a deep, unchanging source that serves everyone. Keep it clean and reach all the way down; what truly sustains people never runs dry, but a broken rope spoils everything.", ["A muddy, neglected well that no one uses. If you let yourself go, people stop coming; clean it up.", "The well leaks and the jug is cracked. Good resources are being wasted on small things.", "The well is clean, but no one drinks. Your worth isn’t recognized yet; it will be.", "Relining the well: a pause for repair and inner work. No mistake.", "A clear, cold spring everyone can drink from. What you offer truly sustains others.", "The well stands open for everyone and never runs dry. Great good fortune."]],
"49": ["Revolution: shedding the old skin. Real change is trusted only once it’s done; choose the right moment, have good reasons and follow through with integrity.", ["Held fast as if by ox hide. It’s too early for change; stay put for now.", "When the day has come, make the change. Acting now goes well; no mistake.", "Rushing change is dangerous. Talk it through thoroughly, and once people agree, they’ll trust you.", "Regret fades. With people’s trust behind you, changing the old rules goes well.", "Change as bold and clear as a tiger’s stripes. People trust you before you even ask.", "The change is done, and even surface loyalties shift. Don’t push further; settle in and stay steady."]],
"50": ["The caldron: the sacred vessel that turns raw into nourishing. Tend what you’re cooking with care; the right vessel and the right people turn talent into something that feeds everyone.", ["Tipping out the stale leftovers. A clean start, even from a low position, turns out well.", "Something good is cooking. Others may envy you, but they can’t touch you; good fortune.", "The handles have come off, so no one can lift the pot and enjoy what’s inside. Wait; the rain comes and it works out.", "The legs break and the meal spills. Taking on too much with too little support leads to trouble.", "Golden handles and strong rings: easy to carry. Stay open and steady, and it goes well.", "Rings of jade: strength softened with grace. Great good fortune; everything works."]],
"51": ["Shock: thunder shakes everything. Fear comes first, then laughter; stay centered and keep hold of what matters, and the shock wakes you up instead of knocking you down.", ["Startled at first, then laughing with relief. The shock does you good.", "The shock costs you something. Don’t chase it; head for high ground, and what’s lost comes back in time.", "Shaken and unsettled. Let the jolt move you to act rightly, and there’s no mistake.", "The shock leaves you stuck in the mud. Don’t let it make you sluggish; get moving.", "Shock after shock, coming and going. Stay centered and you lose nothing; there’s still work to do.", "Shaken and trembling. Don’t act out of panic; take precautions before it reaches you, even if others grumble."]],
"52": ["Keeping still: the mountain at rest. Quiet the restless mind; stop when it’s time to stop and move when it’s time to move, and stillness brings clarity.", ["Stop before you take the first step. Stillness at the start keeps you out of trouble; stay steady.", "You stop, but you’re swept along by someone else and can’t hold them back. It’s frustrating; accept what you can’t control.", "Forcing stillness by clamping down. Suppressed feelings burn inside; stillness has to come gently.", "Resting the whole body. Letting yourself be still, free of ego, is no mistake.", "Quiet the jaw: speak with care and order. Regret disappears.", "Deep, generous stillness, like a mountain at peace. Good fortune."]],
"53": ["Development: gradual progress, like a tree growing on a mountain or geese flying stage by stage. Take it step by step and in the proper order; slow growth lasts.", ["The wild goose reaches the shore: first steps, and some criticism. Keep going carefully; no mistake.", "The goose settles on a rock, safe and well fed. Share your good fortune; it goes well.", "The goose strays onto dry land where it doesn’t belong. Rushing ahead breaks things apart; protect what you have.", "The goose finds a flat branch in the tree. An awkward spot, but you find a safe place to rest.", "The goose reaches the summit. Things take time and seem blocked, but nothing can stop the natural outcome; good fortune.", "The goose flies beyond the heights. Your example inspires others; good fortune."]],
"54": ["The marrying maiden: entering a situation in a junior or unequal position. Go carefully, with tact and patience; pushing for more than your place allows backfires, so aim for lasting goodwill.", ["Accepting a lesser role, like someone limping who still gets there. Going ahead in this humble way works.", "Seeing clearly even when others don’t live up to their part. Stay loyal and quiet; it’s right.", "Wanting a position above your station. Better to accept a lesser role for now.", "Waiting a long time for the right match. It comes later than hoped, but it comes.", "Choosing modest dress over dazzling others. Inner worth outshines finery, like the moon nearly full; good fortune.", "An empty basket and an empty ritual. Going through the motions without sincerity gets you nowhere."]],
"55": ["Abundance: fullness at its peak, like the sun at noon. Enjoy it and shine fully without worrying that it will pass; it will, so act now and share it.", ["You meet your match, a partner who fits. Work together for a while; no mistake, and it’s recognized.", "It’s so dim you can see stars at noon, and others can’t see your worth. Don’t push; sincere devotion wins them over in time.", "The darkness deepens and your strong arm is out of action. It isn’t your fault; wait it out.", "Still dim, but you find a kindred ally. Together, things go well.", "You bring bright, capable people around you. Praise and good fortune follow.", "A grand house with no one inside. Walling yourself off in pride leads to loneliness."]],
"56": ["The wanderer: a traveler far from home. Be polite, modest and careful, keep your wits about you and don’t get entangled; move on gracefully when it’s time.", ["Petty and small-minded on the road. Fussing over trivial things invites trouble.", "A safe place to stay, money in hand and loyal help. The traveler is well provided for.", "You burn down the inn and lose your helpers. Arrogance on the road puts you in danger.", "You’ve found shelter and tools, but you’re still uneasy. You aren’t home yet.", "One well-aimed shot costs you an arrow but wins recognition. Good fortune in the end.", "The bird burns its own nest: laughter turns to tears. Carelessness costs you your home base."]],
"57": ["The gentle: wind that gets through by being steady and persistent. Small, consistent influence works better than force; know what you want and keep at it softly.", ["Going back and forth, unable to decide. Make a clear choice and hold to it like a disciplined soldier.", "Searching every corner for hidden causes. Getting to the bottom of it, even with plenty of help, goes well.", "Pushing again and again, overthinking it. Forced, repeated attempts lead to regret.", "Regret fades and your effort brings back plenty. Modest, steady work pays off three ways.", "Steady and true, and everything works. A shaky start leads to a good finish; plan before and review after.", "Digging so deep you lose your tools and your nerve. Stop searching; going on brings trouble."]],
"58": ["The joyous: two lakes feeding each other, happiness that’s shared. Real joy comes from sincerity and good company; enjoy it, but don’t lose yourself in empty pleasures.", ["Quiet contentment that doesn’t depend on anything. Good fortune.", "Joy grounded in honesty. Good fortune, and regret disappears.", "Chasing every pleasure that comes along. Empty indulgence leads to misfortune.", "Torn between higher and lower pleasures. Choose the higher, steer clear of what harms, and joy follows.", "Trusting someone who would wear you down. Be careful; this is dangerous.", "Being drawn along by other people’s pleasures, or pulling them along with yours. Watch where it leads."]],
"59": ["Dispersion: wind on the water breaks up the ice. Dissolve what divides people and what has hardened in you; a shared purpose brings everyone back together.", ["Break up trouble early, with strong help. Good fortune.", "When things fall apart, hurry to what steadies you. Regret disappears.", "Let go of your own ego and small concerns. No regret.", "Breaking up the old cliques. It seems odd, but it gathers something far bigger; great good fortune.", "A great rallying call that dissolves the tension, and generosity that shares the stores. No mistake.", "Moving yourself and your people out of harm’s way. Keeping your distance from danger is no mistake."]],
"60": ["Limitation: the joints of bamboo that give it strength. Set sensible limits on your time, money and energy, but not harsh ones; limits that are too strict don’t last.", ["Stay inside for now. Knowing when not to act is no mistake.", "The door is open but you hang back. Missing your moment through overcaution brings trouble.", "No limits, and then sighs of regret. You can only blame yourself, so learn from it.", "Limits you accept calmly and naturally. Things go smoothly.", "Limits that feel sweet because you live them first. Good fortune and respect follow.", "Harsh, bitter limits. Pushed too far they hurt; ease off, and regret fades."]],
"61": ["Inner truth: sincerity so deep it reaches even those hardest to reach. Open your heart without prejudice; honesty from the center connects you with others and carries you across.", ["Stay grounded in yourself. Leaning on schemes or on others takes away your peace; stay centered and it goes well.", "A crane calls from the shade and its young answer. Sincere feeling reaches others without effort; share what’s good.", "Tied to someone else’s moods: drumming, then stopping; weeping, then singing. Find your own center.", "The moon is nearly full. Let go of a partner to follow a higher aim; no mistake.", "Complete sincerity that binds people together. No mistake.", "A rooster trying to fly to heaven. Empty words and overreaching bring misfortune."]],
"62": ["Small exceeding: a time for small things done with a little extra care. Stay humble and close to the ground; aim modestly, like a bird that should come down rather than soar.", ["The bird tries to fly before it’s ready. Overreaching now brings misfortune.", "You don’t reach the top, but you meet the right person along the way. Accept your place; no mistake.", "Not careful enough. Someone may come at you from behind; take precautions.", "No mistake as long as you don’t push. Moving ahead now is risky; stay alert and flexible.", "Clouds but no rain: you can’t do this alone. Find the capable helpers who are hidden away.", "The bird flies far too high. Overreaching brings trouble of your own making."]],
"63": ["After completion: everything is in its place, and that’s exactly when to be careful. Keep attending to the details; order at its peak begins to slip.", ["Braking the wheel, the fox getting its tail wet. Slow down at the start of success; no mistake.", "You’ve lost something that matters. Don’t chase it; it comes back on its own in time.", "A long, hard campaign to finish what’s left. It succeeds only with the right people.", "Keep patching the leaks and stay alert all day. Vigilance keeps you afloat.", "A lavish show counts for less than a small, sincere gesture. Sincerity receives the blessing.", "Head under water: going on, or looking back too long, is dangerous. Stop and get out."]],
"64": ["Before completion: the crossing is nearly done, but not yet. Things are shifting from chaos toward order; be careful and deliberate, and don’t celebrate before you reach the other bank.", ["Wetting your tail at the start of the crossing. Going too soon brings regret.", "Holding the wheel back and waiting. Patient restraint brings good fortune.", "Not ready to go on alone. Pushing now fails; get help, then make the crossing.", "Now is the time for a strong, sustained effort. Committed work brings lasting reward, and regret fades.", "The light of a sincere person shines through. Good fortune, with no regrets.", "Celebrate with confidence, but don’t get carried away. Overdoing the victory spoils it."]]
};
const RUNES = {
"Fehu": ["what you own and earn; wealth that has to move to stay alive", "something slipping away, or held on to too tightly"],
"Uruz": ["raw strength, the push to grow", "strength spent, or used in the wrong place"],
"Thurisaz": ["a thorn: a hard thing met on purpose, a gate to think at", "a quarrel picked, or a warning not heard"],
"Ansuz": ["a message, good advice, the right words", "words that miss each other, or advice not heard"],
"Raidho": ["a journey, and the steady rhythm that carries it", "a journey held up, or out of its rhythm"],
"Kenaz": ["a torch: seeing clearly, making something with your hands", "the light gone low; not seeing all of it"],
"Gebo": ["a gift, and what is given back; a fair bond", null],
"Wunjo": ["joy, being in tune with the people around you", "joy held back, or out of tune with others"],
"Hagalaz": ["hail: a sudden break that melts and feeds the ground", null],
"Naudhiz": ["need, and what it teaches; doing with what is there", "wanting what wears you out, or fighting the limit"],
"Isa": ["ice: a standstill; waiting until it thaws", null],
"Jera": ["the turn of a year: the harvest comes in its own time", null],
"Eihwaz": ["the yew: holding firm through a change, on deep roots", null],
"Perthro": ["the dice cup: chance, and what is not shown yet", "a secret kept too long, or too much left to luck"],
"Algiz": ["shelter; keeping watch over what matters", "a guard let down, or help not asked for"],
"Sowilo": ["the sun: a clear aim, warmth, a way through", null],
"Tiwaz": ["doing the right thing even when it costs", "a fight that is not fair, or effort running low"],
"Berkano": ["the birch: a beginning, care, quiet growth", "growth held up, or care that stifles"],
"Ehwaz": ["two who move well together; trust, steady steps", "out of step with somebody, or restless"],
"Mannaz": ["being human among others; knowing yourself", "feeling cut off, or too hard on yourself"],
"Laguz": ["water: feeling, intuition, going with the flow", "carried off by a feeling, or not trusting it"],
"Ingwaz": ["a seed: whole in itself, resting before it grows", null],
"Dagaz": ["daybreak: a turn to the light, seeing it clearly", null],
"Othala": ["home, family, what was handed down to you", "old ties that hold too hard, or no place that feels like home"]
};
global.SophiaMeanings = { CARDS, RUNES, FIGURES, HEXAGRAMS };
if (typeof module !== 'undefined' && module.exports) module.exports = global.SophiaMeanings;
})(typeof window !== 'undefined' ? window : globalThis);
