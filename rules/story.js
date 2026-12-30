// The story: what your tree says, what it is asked, and what it becomes. 3D version only. Load after world.js.
//  G.tale  { c, said, end }   optional, filled in by Story.of(): c holds each answer (moment -> leaning), said the remarks
//                             already made, end the closing scene this tree was given. It belongs to one tree: a new
//                             sapling starts its own, and the World Tree keeps the one it had.
// Rules only: nothing here draws. tale.js shows it. All perks work through Sim.hooks, so sim.js needs no change.
(Sim => {
  const { TRUNK, BEASTS, CHOICES, hooks, dist } = Sim, World = Sim.World, YOU = '', ELDER = 'The World Tree';
  const of = G => { const t = G.tale || (G.tale = {}); t.c = t.c || {}; t.said = t.said || {}; t.end = t.end || null; return t; };

  // ---------- perks: small, always on, and each worth about the same ----------
  const PERKS = {
    trunk: 'Your trunk mends itself a little.', limbs: 'Your branches mend themselves a little.', kin: 'Companions mend, and get back up a little sooner.',
    learn: 'Beasts teach you 6% more.', quick: 'Powers return 4% sooner.', bite: 'Beasts that bite your trunk are hurt.',
    sap: 'Sap rises a little faster.', crystal: 'Beasts drop crystals 5% more often.', amber: 'Each wave you hold off leaves 4 more amber.'
  };
  // the three ways to lean, and the four trees they lead to
  const WAYS = ['shelter', 'reach', 'listen'];
  const ENDS = {
    shelter: { name: 'The Sheltering Tree', tint: [1, 0.78, 0.4], lines: ['They came back a few at a time. The boars first, pretending they had only stopped for the shade.', 'The fawns sleep in my roots now. They bite. I let them.', 'Nib is curled up under my left side. She is very small again. I have decided not to mention it.', 'I thought I was growing into a tree. I appear to be a house instead.', 'It is a good house.'] },
    reach: { name: 'The Eighth Crown', tint: [0.7, 0.85, 1], lines: ['I passed the last cloud this morning. It is very quiet up here.', 'The seven stopped where the rain stops. I drink light now, and leave the springs alone.', 'Nib has a whole spring to herself. I can just make her out, asleep beside it.', 'The wood is a small green thought from this height. I have it by heart.', 'There is another speck of green, a long way off, across the dark. I have started to lean.'] },
    listen: { name: 'The Listening Wood', tint: [0.4, 1, 0.85], lines: ['I have stopped being in one place. It was surprisingly easy.', 'Every root in the wild is a sentence, and I am somewhere in the middle of it.', 'The seven are here. They argue about the weather. One of them hums.', 'Nib is here too. Nobody asks if she is hungry. There is plenty.', 'If you put your ear to the ground and it makes a dry remark, that is me.'] },
    crooked: { name: 'The Crooked Tree', tint: [0.85, 0.65, 1], lines: ['I meant to become one thing. I gave it a great deal of thought.', 'So I am a little of everything, and one root has wandered off without me.', 'The seven grew straight up, all of them, very sure of themselves. I lean. Things that lean are hard to knock over.', 'Nib has moved in. She likes a tree that has not made up its mind.', 'Ask me what I am next spring. I will have an answer, and it may even be the same one.'] }
  };

  // ---------- what really happened. Every scene is one piece of this, told plainly (see "The story" in README.md) ----------
  // Seven great trees drank every spring and never asked who went thirsty. Nib, a small gnawer, had nothing left to eat but
  // their roots, and could not stop: she became the Old Hunger. She had buried one seed for the winter. That seed is you.
  // Her voice asks every creature "are you hungry?", and those who say yes never stop wanting.

  // ---------- the moments you are asked something: each is a new way to ask what growing is for ----------
  // lines: [who, words]. again, afterAgain: the lines for a later cycle. ask: one answer for each way: [words, perk, reply]
  const MOMENTS = {
    evolve1: {
      lines: [[YOU, 'I split my own bark and climbed out of it. Nobody told me that was allowed.'], [YOU, 'The beasts have stopped chewing to look. I think they are wondering the same thing I am.'], [YOU, 'What is all this growing for?']],
      again: [[YOU, 'I split my own bark and climbed out of it. The great tree remembers doing this. It never mentioned the itching.'], [YOU, 'I asked it what comes next. It is saying nothing, very loudly.'], [YOU, 'So this one is mine to answer. What is all this growing for?']],
      ask: { shelter: ['For shade. Something small will need it.', 'limbs', [YOU, 'Something small has already moved in. I did not even have to ask.']], reach: ['For the view. I intend to see everything.', 'learn', [YOU, 'Up, then. I hear good things about up.']], listen: ['For the roots. There is talking down there.', 'sap', [YOU, 'It goes quiet when I listen. So it knows I am here.']] }
    },
    glimmer: {
      lines: [['The Hollow Stag', 'Little tree. I kept this wood for nine hundred autumns.'], ['The Hollow Stag', 'Then a voice under the soil asked if I was hungry. I had never thought about it before.'], [YOU, 'And after that?'], ['The Hollow Stag', 'After that I thought of nothing else. It is the same for every beast that says yes.'], ['The Hollow Stag', 'That voice is the Old Hunger. It ate seven trees taller than clouds, and it is still asking.'], ['The Hollow Stag', 'So. Who keeps the wood now?']],
      again: [['The Hollow Stag', 'I know that light in you. A taller tree laid me down once, and I slept well.'], [YOU, 'That was my parent. I remember it a little. I was a seed at the time.'], ['The Hollow Stag', 'Then the Old Hunger woke, and asked me again if I was hungry. I am very bad at saying no.'], ['The Hollow Stag', 'So. Who keeps this wood?']],
      ask: { shelter: ['I do. Rest.', 'kin', ['The Hollow Stag', 'Then I will lie down. My legs are older than you are.']], reach: ['I do, if it can keep up with me.', 'bite', ['The Hollow Stag', 'Ha. I ran like that, once.']], listen: ['First tell me about the voice.', 'amber', ['The Hollow Stag', 'It sounded small. That was the strange part.']] },
      after: [['The Hollow Stag', 'Mind the fawns. They bite.'], [YOU, 'Seven trees, eaten. I am a tree. I would like to know more about that.'], [YOU, 'I can feel their old roots, far off, in other soil. I have a mind to go. Quite literally.']],
      afterAgain: [['The Hollow Stag', 'Mind the fawns. They still bite.'], [YOU, 'The great tree told me about the seven, and what ate them. It left out how far away they were.'], [YOU, 'I can feel their old roots, in other soil. I have a mind to go. Quite literally.']]
    },
    rime: {
      lines: [['The White Wyrm', 'You broke my coil. I took you for the teeth, coming back.'], [YOU, 'I am only a tree. What were you curled around?'], ['The White Wyrm', 'The last of the seven with any life in it. The Old Hunger was eating it from below, and asked if I was hungry too.'], ['The White Wyrm', 'I said no. I froze the root, so that it would sleep through the rest. Cold was the only kindness I had.'], ['The White Wyrm', 'Now the ice is broken. What will you give it instead?']],
      again: [['The White Wyrm', 'Another small one, out of the same old root.'], [YOU, 'The last one was my parent. I remember you. You were colder.'], ['The White Wyrm', 'It let me rest. Then the Old Hunger woke and came back for the root, so I froze it again.'], ['The White Wyrm', 'Now the ice is broken, again. What will you give it instead?']],
      ask: { shelter: ['A blanket. Me, mostly.', 'trunk', ['The White Wyrm', 'Gently, then. It kicks.']], reach: ['A morning. I want it up here with me.', 'quick', ['The White Wyrm', 'You are very young. It is almost charming.']], listen: ['Somebody to listen to its dreams.', 'crystal', [YOU, 'It dreams of rain falling upward. I think it is remembering how to drink.']] }
    },
    mire: {
      lines: [['The Drowned King', 'I was old, and afraid to die. A voice under the water asked if I was hungry. I said: for more years.'], ['The Drowned King', 'So the water rose, and kept me. It is very good at keeping.'], [YOU, 'That crown. It is made of roots.'], ['The Drowned King', 'One of the seven gave it to me when I was a boy. The Old Hunger ate half that tree. My water drowned the rest.'], ['The Drowned King', 'I have had enough years. Take the crown off me.']],
      again: [['The Drowned King', 'The last tree gave me my rest. Then the voice asked again, and I was afraid again.'], [YOU, 'You still have the crown.'], ['The Drowned King', 'The water brought it back. One of the seven gave it to me when I was a boy, and I have drowned that poor tree twice.'], ['The Drowned King', 'That is enough years for anyone. Take it off me.']],
      ask: { shelter: ['I will plant it where you can see it.', 'limbs', ['The Drowned King', 'On the dry side. It never liked wet feet.']], reach: ['I will wear it, and carry it up out of here.', 'learn', ['The Drowned King', 'It is heavier than it looks. You have the neck for it.']], listen: ['Tell me about the boy first.', 'sap', ['The Drowned King', 'He climbed that tree every day. It always pretended not to notice.']] }
    },
    crag: {
      lines: [['The Storm Roc', 'Nothing lands here. Nothing grows here. I see to that.'], [YOU, 'Something did, once. I can see its stump. I can see where all seven of them stood.'], ['The Storm Roc', 'This was the tallest. The Old Hunger ate through its roots, and a storm did the rest.'], ['The Storm Roc', 'It fell with my nest in it, and apologized the whole way down.'], ['The Storm Roc', 'Then a voice asked if I was hungry. I said yes: for a sky with no trees in it.'], ['The Storm Roc', 'And here you are, growing. Why should I let you?']],
      again: [['The Storm Roc', 'Another tree on my crag. The last one talked as well.'], [YOU, 'That was my parent. It speaks well of you. Mostly.'], ['The Storm Roc', 'I had some peace, after it came. Then the voice asked again, and I thought of the tree that fell with my nest in it.'], ['The Storm Roc', 'So I want a sky with no trees in it. Why should I let you stay?']],
      ask: { shelter: ['Because you could nest in me. I am steady.', 'kin', ['The Storm Roc', 'You sway. But then, so did it.']], reach: ['Because I want to see how high it got.', 'quick', ['The Storm Roc', 'Past the last cloud. It said the quiet was worth it.']], listen: ['Because I want to know what it said, falling.', 'amber', ['The Storm Roc', 'It said, mind the eggs.']] }
    },
    evolve3: {
      lines: [[YOU, 'I counted my rings today. There are far more of them than I have had years.'], [YOU, 'The rest came up through the old roots. They belong to the seven.'], [YOU, 'The seven never asked what all their growing was for. I had better. What do I do with their rings?']],
      ask: { shelter: ['Grow thick around them. Nothing gets in.', 'trunk', [YOU, 'It is warm in there now. I had not expected warm.']], reach: ['Climb on them. They nearly touched the sky.', 'quick', [YOU, 'I can feel where they stopped. I do not plan to stop there.']], listen: ['Read them, one winter at a time.', 'crystal', [YOU, 'Every ring says the same thing: good water this year. Not one says whose.']] }
    },
    eve: {
      lines: [[YOU, 'We are one tree now, and we have been comparing memories. I know what happened to the seven.'], [YOU, 'They drank every spring from here to the sea. Everything under them went thirsty, and then it went hungry.'], [YOU, 'A small gnawer called Nib had nothing left to eat but their roots. She started, and she could not stop.'], [YOU, 'She is the Old Hunger. She still asks everyone she meets if they are hungry too.'], [YOU, 'Back when she was small, she buried one seed for the winter. I have found the tooth mark. It is on me.'], [YOU, 'She is coming up now, and she is not small. What do I owe her?']],
      again: [[YOU, 'The great tree told me this part. The seven drank every spring, and a small gnawer called Nib starved underneath them.'], [YOU, 'She ate their roots, and became the Old Hunger. The great tree fought her, and then it let her sleep.'], [YOU, 'But nobody stays fed forever. She has woken up, and she is coming here.'], [YOU, 'She buried the seed that all of us came from. What do I owe her, this time?']],
      ask: { shelter: ['An end to it, and a place to lie down.', 'trunk', [YOU, 'There is a hollow under my left side. It is about the right size.']], reach: ['Proof that a tree can grow without taking.', 'bite', [YOU, 'There is light up there that nobody has to go without. I mean to live on that.']], listen: ['Somebody to hear her side of it.', 'sap', [YOU, 'I listened. She is not roaring. She is asking if there is any left. There is.']] },
      after: [[YOU, 'Our roots are joined, and the springs are filling again. I only have to get her to stop biting.']]
    }
  };
  // ---------- the scenes where nobody is asked anything ----------
  const SCENES = {
    wake: { lines: [[YOU, 'Dark. I can feel the ground, but I cannot see past my own leaves.'], [YOU, 'I have two leaves. It is not a long view.'], [YOU, 'Somebody buried me here, quite carefully, and never came back.'], [YOU, 'Something out there is chewing. I would like to know what, and then I would like it to stop.']] },
    evolve2: { lines: [[YOU, 'I dreamed of seven trees, taller than weather. They were drinking.'], [YOU, 'They drank every spring there was, and never once looked down to see who else was thirsty.'], [YOU, 'I woke up thirsty. I did not care for that.']] },
    'to rime': { lines: [[YOU, 'Small again. Cold, too. But I remember everything.'], [YOU, 'I am growing out of an old root. It belonged to one of the seven trees, and it is not quite dead.'], [YOU, 'It is asleep under the ice. Something very large has curled up around it.']] },
    'to mire': { lines: [[YOU, 'The ground drinks at me here. Slowly, then. I can be slow.'], [YOU, 'I am growing out of an old root. It belonged to one of the seven trees, the one that drowned.'], [YOU, 'There is a crown at the bottom of all this. I would rather not know whose head is in it.']] },
    'to crag': { lines: [[YOU, 'I can see forever from here. So can everything that hunts.'], [YOU, 'I am growing out of an old root. It belonged to the tallest of the seven trees.'], [YOU, 'The wind keeps starting the story of how it fell, and losing its place.']] }
  };
  const GREET = { shelter: 'Small one. There is room under me, if you ever need it.', reach: 'Small one. The climb is long. The view is worth it.', listen: 'Small one. I heard you coming before you were a seed.', crooked: 'Small one. I have a lot of advice. Most of it contradicts itself.' };
  // looking back: one answer for everything a tree grew past before it could be asked
  const LOOK = {
    lines: [[YOU, 'I have grown a good deal without stopping to ask why.'], [YOU, 'When I look back down my own trunk, what do I see?']],
    ask: { shelter: ['Everyone who sheltered under me.', [YOU, 'There were more of them than I thought.']], reach: ['How far down the ground is.', [YOU, 'It was closer yesterday.']], listen: ['The roots, and who they were talking to.', [YOU, 'They have been talking about me. Kindly, mostly.']] }
  };

  // ---------- where a tree is in its story ----------
  const elder = G => (G.others || []).filter(o => o.world && o.world.won).pop();
  const perkOf = (id, way) => MOMENTS[id].ask[way][1];
  const passed = G => Object.keys(MOMENTS).filter(id => (id === 'evolve1' ? G.stage >= 1 : id === 'evolve3' ? G.stage >= 3 : id === 'eve' ? World.has(G) || !!G.finale && !!G.world && !World.toCall(G) : Sim.wonIn(G, id)));
  const missed = G => passed(G).filter(id => !of(G).c[id]);
  // the scenes a save is still owed when it is opened: a new or old one, or one shut in the middle of a scene
  function owed(G) { const m = missed(G); return [...(m.length > 1 ? ['look'] : m), ...(World.has(G) && !of(G).end ? ['end'] : [])]; }
  const count = G => { const n = { shelter: 0, reach: 0, listen: 0 }; for (const w of Object.values(of(G).c)) if (w in n) n[w]++; return n; };
  // the way you lean most, or none if two are level
  function leaning(G) { const n = count(G), most = Math.max(...Object.values(n)), top = WAYS.filter(w => n[w] === most); return top.length === 1 ? top[0] : 'crooked'; }
  const perks = G => { const n = {}; for (const [id, w] of Object.entries(of(G).c)) if (MOMENTS[id] && WAYS.includes(w)) { const k = perkOf(id, w); n[k] = (n[k] || 0) + 1; } return n; };
  const ending = G => { const t = of(G); if (!t.end) t.end = leaning(G); return ENDS[t.end]; };

  // everything tale.js needs to play one scene: { lines, options: [{ way, words, perk, reply }], after, tint }
  function scene(G, id) {
    const again = !!G.cycle;
    if (id === 'end') { const e = ending(G); return { lines: e.lines.map(t => [YOU, t]), options: [], after: [], tint: e.tint, name: e.name, end: of(G).end }; }
    if (id === 'look') {
      const m = missed(G); return { lines: LOOK.lines, after: [], options: WAYS.map(way => { const n = {}; m.forEach(b => { n[perkOf(b, way)] = 1; }); return { way, words: LOOK.ask[way][0], perk: Object.keys(n).map(k => PERKS[k]).join(' '), reply: LOOK.ask[way][1] }; }) };
    }
    if (id === 'wake' && again) { const e = elder(G), greet = e && e.tale && GREET[e.tale.end]; return { lines: [[YOU, 'Dark. I can feel the ground. And something else: a light, far above me, that I almost remember.'], [ELDER, greet || 'Small one. I remember being your size. Just.'], [ELDER, 'You are my seed, so some of what you remember is mine. Try not to let it bother you.'], [ELDER, 'The Old Hunger has woken again, and wandered off. Nobody stays fed forever.'], [ELDER, 'I am too big to follow her. You are not.'], [YOU, 'No pressure, then.']], options: [], after: [] }; }
    const S = MOMENTS[id] || SCENES[id]; if (!S) return null;
    return { lines: again && S.again || S.lines, after: again && S.afterAgain || S.after || [], options: S.ask ? WAYS.map(way => ({ way, words: S.ask[way][0], perk: PERKS[S.ask[way][1]], reply: S.ask[way][2] })) : [] };
  }
  function answer(G, id, way) {
    if (!WAYS.includes(way)) return false; const c = of(G).c;
    if (id === 'look') { missed(G).forEach(b => { c[b] = way; }); return true; }
    if (!MOMENTS[id] || c[id]) return false; c[id] = way; return true;
  }
  // for the page that tells your story so far
  const TOLD = { evolve1: 'Your first evolution', glimmer: 'The Hollow Stag', rime: 'The White Wyrm', mire: 'The Drowned King', crag: 'The Storm Roc', basin: 'The Dust Scarab', under: 'The Blind Queen', shore: 'The Salt Hermit', evolve3: 'Your last evolution', eve: 'Before the Old Hunger' };
  const story = G => Object.keys(MOMENTS).filter(id => of(G).c[id]).map(id => ({ title: TOLD[id], words: MOMENTS[id].ask[of(G).c[id]][0], perk: PERKS[perkOf(id, of(G).c[id])] }));

  // ---------- what the perks do ----------
  // they rest while the Old Hunger is up, so that fight is the same for every tree
  const rests = G => !G.tale || !G.tale.c || !!G.finale && G.finale.phase === 'boss';
  hooks.step.push((G, dt) => {
    if (rests(G)) return; const P = perks(G);
    if (P.trunk && G.hp > 0) G.hp = Math.min(Sim.maxHp(G), G.hp + Sim.maxHp(G) * 0.0008 * P.trunk * dt);
    if (P.limbs) for (const n of G.nodes) if (n.id && n.g >= 1 && n.hp > 0) { const m = Sim.nodeMax(G, n); if (n.hp < m) n.hp = Math.min(m, n.hp + m * 0.004 * P.limbs * dt); }
    if (P.kin) for (const { who } of Sim.team(G)) { const a = G.allies[who]; if (a.down > 0) a.down = Math.max(0.01, a.down - 0.15 * P.kin * dt); else if (a.hp > 0) a.hp = Math.min(Sim.allyMax(G, who), a.hp + Sim.allyMax(G, who) * 0.006 * P.kin * dt); }
    if (P.sap) G.sap = Math.min(Sim.sapMax(G), G.sap + 0.2 * P.sap * dt);
    if (P.quick) for (const k in G.cool) if (G.cool[k] > 0) G.cool[k] -= dt * 0.04 * P.quick;
    if (P.bite) for (const b of G.beasts) if (!b.gone && !b.under && G.t - b.bitAt < 0.15 && dist(b, TRUNK) < BEASTS[b.k].r + 40) Sim.hurt(G, b, Sim.thornDamage(G) * 0.2 * P.bite * dt);
    const s = G.siege; if (P.amber && s.phase === 'calm' && G.tale.wave === G.zone + s.n && G.tale.falls === G.falls && !World.busy(G)) Sim.Siege.earn(G, 4 * P.amber);
    if (s.phase === 'attack') { G.tale.wave = G.zone + s.n; G.tale.falls = G.falls; } else delete G.tale.wave;
  });
  hooks.kill.push((G, b) => {
    if (rests(G) || BEASTS[b.k].boss) return; const P = perks(G), q = BEASTS[b.k];
    if (P.learn) Sim.gain(G, q.xp * 0.06 * P.learn);
    if (P.crystal && q.drop && Math.random() < 0.05 * P.crystal) { G.res[q.drop]++; G.fx.push({ k: 'got', x: b.x, y: b.y, r: q.drop, t: 1.2 }); }
  });

  // ---------- remarks: one short line now and then, never while a wave or a boss is on you, and never the same one twice ----------
  // a cue: [how much it matters, the young lines, the old lines]. 2 waits for a quiet moment, 1 is dropped if there is none
  const CUES = {
    branch: [2, ['Oh. I have an arm.']], branches: [1, ['I am starting to have a shape. I had no say in it.']], long: [1, [], ['My far branches send word. It takes a while to arrive.']],
    amber: [1, ['Amber. Old sap, gone hard. I try not to take it personally.']], honey: [1, ['Honeycomb. Whoever made this was very busy or very worried.']],
    spring: [1, ['A spring. That is the best thing I have ever put my foot in.', 'More water. I will not say no to water.'], ['This water has been through a tree before. I can taste the rings.']],
    dart: [2, ['Thorns. It turns out I am prickly.']], watch: [1, ['Now part of me does nothing but stare. I approve.']], pod: [1, ['I throw my seeds at them. My children will have stories.']], thorn: [1, ['A patch of thorns. Do mind your step. Or do not.']], harvest: [1, ['That branch just picks things up all day. It seems happy.']],
    warn: [1, ['Feet. A lot of feet.', 'They are coming. I would run, but, well.', 'Company. I have not tidied.', 'I count at least forty legs.'], ['They are coming. I knew before they did.', 'The ground is telling me their names.', 'Again. I admire the commitment.', 'Come, then. I have been standing here for this.']],
    held: [1, ['Still standing. It is my main talent.', 'And stay chewed off. No. Stay off. I will work on it.', 'I would like it noted that I did not move an inch.'], ['The quiet afterward has a shape. I have grown fond of it.', 'They broke like weather. Nobody blames weather.', 'I was somewhere else for most of that. My thorns were not.']],
    close: [2, ['That was close. I have toothmarks in places I cannot see.', 'I am fine. I am mostly fine. I have fewer leaves.'], ['They reached the old wood. It hurt in a year I had forgotten.']],
    fell: [2, ['Ow. Everything. Ow.', 'I have decided to call that pruning.'], ['I went down into the ground, and the ground said: not yet.']],
    snap: [1, ['I was using that.', 'That was my favorite one. They are all my favorite one.'], ['A branch gone. Another one is already thinking about it.']],
    denfound: [2, ['Something lives in that hole. Several somethings.']], den: [1, ['One less hole full of teeth.', 'The others heard that. Good. No, wait.'], ['The den is quiet. I will grow something kinder over it.']],
    rival: [2, ['I know that one. It knows me. Awkward.', 'Oh good, it has a name now.'], ['It came back. So would I.']], stone: [2, ['Someone put that stone there to be read. Someone with hands.', 'The stones are telling a story. It is not going well for anybody.'], ['I remember that stone being carved. The memory is not mine. The seven lend me things.']],
    boss: [2, ['That is the biggest thing I have ever seen. Admittedly, I am new.']], wyrm: [2, ['The hill moved. It is not a hill.']], king: [2, ['Something sat up in the water, and it is wearing a crown.']], roc: [2, ['The storm has feathers.']],
    hop: [2, ['It keeps hopping over my roots. I think we are friends.']], shell: [2, ['A rock has decided to follow me. I am honored.']], moth: [2, ['A moth. I am trying very hard not to be a light. It is not working.']], kit: [2, ['It has very cold feet, and it puts them on me.']], mud: [2, ['It digs, I drink. We have an understanding.']], crag: [2, ['It ran at me, head first, twice. I think that was hello.']],
    changed: [2, ['My friend changed shape. It still answers to the old name.'], ['It grew, and looked to me to see if that was all right. It was.']], home: [2, ['I have a tenant. I should learn to stand still. Stiller.'], ['Something snores in my trunk. I have grown around the sound.']],
    ember: [2, ['I am warm all the way through, and a little worried about my leaves.']], tide: [2, ['It is raining in here. On the inside. I like it.']], frost: [2, ['My crown has gone quiet and sharp.']], storm: [2, ['My top leaves are humming. Nobody touch me.']],
    graft: [2, ['A piece of it is part of me now. I hope it gets along with the rest.']], starve: [1, ['No amber, and my thorns have gone to sleep. I understand completely.']], heir: [2, ['I already know how to do that. The great tree must have packed it in with me.']],
    plant: [1, ['There are two of me now. We agree on nearly everything.']], starfall: [1, ['I asked the sky for one thing, and it threw it.']], stonebark: [1, ['Go on, then. Bite the rock.']], light: [1, [], ['I only opened my leaves. I had forgotten what I keep in there.']]
  };
  // for no reason at all: by how far it has grown, then by where it is
  const IDLE = [
    ['Is this a big wood? I have nothing to compare it to.', 'I tried to scratch an itch. It was a woodpecker. It is still there.', 'I have been thinking about moving. It has not gone well.', 'Everything here is either glowing or hungry. Some are both.', 'I named a leaf. Then it was autumn for that leaf.'],
    ['My bark fits better now. I have stopped creaking when I think.', 'The beasts look at me differently. Higher up, mostly.', 'A beetle has asked me for directions. I said: up.', 'I am taller than I was at breakfast. I do not have breakfast.', 'I heard the ground ask somebody if they were hungry. I kept very still.'],
    ['I can taste the weather two valleys over.', 'Something under me counts along when I count my rings.', 'I was awake all night. So was the night. We talked.', 'I forgot which of these roots is mine. They all waved.', 'A bird was born, grew up and left while I was finishing a thought.'],
    ['I had a thought in spring. I have just reached the end of it.', 'The stars are nearer than they let on.', 'My shadow arrives in places before I have heard of them.', 'The small roots tell me what the sea is doing. It is doing it again.', 'Somewhere in me it is still the first morning.'],
    ['I remember all of it. I remember some of it before it happened.', 'A cloud got caught in me. We are both being polite about it.', 'I am the weather now, for some very small people.', 'The springs are full again. I check them more often than I need to.', 'I looked for the edge of myself. I ran out of afternoon.']
  ];
  const PLACE = {
    rime: ['My sap has gone thick. My thoughts keep getting stuck to each other.', 'It is so quiet here that I can hear the snow deciding.', 'The ice shows me my face. I did not know I had one.'],
    mire: ['Something bubbled at me. I bubbled back.', 'Everything here is a bit of something else.', 'The frogs have stopped. I do not like it when the frogs stop.'],
    crag: ['The clouds go under me here. I am trying not to be smug.', 'I was struck by lightning. It apologized. I think.', 'It is mostly wind up here, and the wind is mostly gossip.'],
    again: ['The great tree hums at night. I know the tune. It must have come with the seed.', 'I keep remembering a much taller view. It is not my memory. I am only minding it.', 'I reached for a branch I do not have yet.', 'The beasts here know some tricks. So do I, apparently.']
  };
  const GAP = 40, WAIT = [95, 170], KEEP = 40, age = G => (World.has(G) ? 4 : G.stage), old = G => G.stage >= 2 || World.has(G);
  const quiet = G => G.siege.phase !== 'attack' && !World.busy(G) && !G.beasts.some(b => BEASTS[b.k].boss && !b.gone && b.hp < b.max);
  const shot = G => {
    const jobs = {}, stages = {}; for (const n of G.nodes) if (n.job && n.g >= 1) jobs[n.job] = 1; for (const k in G.allies) stages[k] = Sim.allyStage(G.allies[k]);
    return { G, zone: G.zone, nodes: G.nodes.length, jobs, stages, dens: G.lairs.filter(l => l.dead).length, holes: G.lairs.filter(l => l.found).length, phase: G.siege.phase, springs: G.deposits.filter(d => d.k === 'sap' && d.tapped).length, lamps: G.deposits.filter(d => d.k === 'lamp' && d.tapped).length, falls: G.falls, hp: G.hp / Sim.maxHp(G), stories: G.stories, boss: G.finds.some(f => f.k === 'boss' && f.found), rival: G.beasts.filter(b => b.rival).map(b => b.rival.name + b.rival.rank).join(),
      homes: Object.values(G.homes).filter(h => h.who).length, form: G.form, form2: G.form2, grafts: Sim.Traits.grafts(G).length, amber: G.res.amber, honey: G.res.honey, off: G.nodes.filter(n => n.off && n.job !== 'harvest').length, cast: Object.keys(G.cool).filter(k => G.cool[k] > 0) };
  };
  // what has happened between two looks at the same tree
  function changes(a, b) {
    const G = b.G, out = [], add = (on, id) => { if (on) out.push(id); }, fell = b.falls > a.falls;
    add(fell, 'fell'); add(!fell && a.phase === 'attack' && b.phase === 'calm', b.hp < 0.4 ? 'close' : 'held'); add(a.phase === 'calm' && b.phase === 'warn', 'warn');
    for (const k in b.stages) { add(!(k in a.stages), k); add(b.stages[k] > (a.stages[k] ?? 9), 'changed'); }
    add(b.boss && !a.boss && !G.won, Sim.ZONES[G.zone].boss); add(b.rival && b.rival !== a.rival && b.rival.length >= a.rival.length, 'rival'); add(b.stories > a.stories, 'stone'); add(b.form > a.form, G.path); add(b.form2 > a.form2, G.path2); add(b.grafts > a.grafts, 'graft'); add(b.homes > a.homes, 'home');
    for (const k of b.cast) if (!a.cast.includes(k)) { add(k === G.heir, 'heir'); add(CUES[k] && k !== 'thorn', k); }
    add(b.dens > a.dens, 'den'); add(b.holes > a.holes && !a.holes, 'denfound'); add(!fell && b.nodes < a.nodes, 'snap'); add(a.nodes < 2 && b.nodes >= 2 && G.lvl < 3 && !G.falls && !Object.keys(G.away).length, 'branch'); add(a.nodes < 10 && b.nodes >= 10, 'branches'); add(a.nodes < 26 && b.nodes >= 26, 'long');
    for (const k in b.jobs) add(!a.jobs[k], k); add(b.off > a.off, 'starve'); add(b.springs > a.springs, 'spring'); add(b.lamps > a.lamps, 'lamp'); add(b.amber > a.amber, 'amber'); add(b.honey > a.honey, 'honey');
    return out;
  }
  // one mind for each time the game is opened. step() gives back a line to show, or null
  function mind(rnd = Math.random) {
    let was = null, look = 0, gap = 14, idle = WAIT[0], held = null; const wait = () => { idle = WAIT[0] + rnd() * (WAIT[1] - WAIT[0]); };
    const pick = (G, key, lines) => { const said = of(G).said, left = lines.map((t, i) => [`${key}${i}`, t]).filter(([id]) => !said[id]); return left.length ? left[rnd() * left.length | 0] : null; };
    const cue = (G, id) => { const [, young, grown = []] = CUES[id], o = old(G) && grown.length; return pick(G, id + (o ? '+' : '-'), o ? grown : old(G) && young.length > 1 ? [] : young); };
    const speak = (G, line) => { of(G).said[line[0]] = 1; gap = GAP; wait(); held = null; return line[1]; };
    return {
      step(G, dt) {
        gap -= dt; idle -= dt; if (held && (held.t -= dt) <= 0) held = null;
        if ((look -= dt) <= 0) {
          look = 0.4; const now = shot(G);
          if (was && was.G === G && was.zone === G.zone) for (const id of changes(was, now)) { const rank = CUES[id][0], can = quiet(G) && gap <= 0; if ((rank > 1 || can) && (!held || rank > held.rank) && cue(G, id)) held = { id, rank, t: rank > 1 ? KEEP : 2 }; }
          was = now;
        }
        if (gap > 0 || !quiet(G)) return null;
        if (held) { const line = cue(G, held.id); held = null; if (line) return speak(G, line); }
        if (idle > 0 || G.siege.phase !== 'calm') return null; wait();
        const pools = [[`i${age(G)}-`, IDLE[age(G)]], ...(PLACE[G.zone] ? [[G.zone, PLACE[G.zone]]] : []), ...(G.cycle ? [['again', PLACE.again]] : [])].map(([k, l]) => pick(G, k, l)).filter(Boolean);
        return pools.length ? speak(G, pools[rnd() * pools.length | 0]) : null;
      },
      rest() { was = null; held = null; gap = Math.max(gap, 8); }
    };
  }

  Sim.Story = { of, PERKS, WAYS, ENDS, MOMENTS, SCENES, CUES, IDLE, PLACE, scene, answer, passed, missed, owed, count, leaning, perks, ending, story, mind, quiet, elder };
})(typeof module !== 'undefined' ? require('./sim.js') : Sim);
