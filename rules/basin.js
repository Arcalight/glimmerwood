// The Parched Basin: the fifth zone. Its wells, its beasts, the Dust Scarab, and its part of the story. 3D version only. Load after story.js.
//  d.water, d.dry   on a sap spring here, which is a well: how much it holds (0 to 100), and whether it is resting after running out
//  b.dive, b.dig, b.to, b.rise, b.open   on the Dust Scarab: until she goes under, under the sand, where to, coming up, on her back
//  n.hard           on a branch: nothing that strikes it harms it until then (the Scarab shell graft)
// Everything is added to what the other files already hold, so no older save needs changing.
(Sim => {
  const { TRUNK, ZONES, BEASTS, ALLIES, ELEMENTS, CHOICES, Siege, World, Story, Traits, hooks, dist } = Sim, say = (G, t) => G.events.push(['say', t]);

  // ---------- who lives here ----------
  Object.assign(BEASTS, {
    asp: { name: 'Dune asp', hp: 58, dmg: 11, speed: 68, r: 13, col: '#d8a060', xp: 15, drop: 'tide' },
    scorp: { name: 'Glass scorpion', hp: 125, dmg: 12, speed: 40, r: 18, col: '#7a5a9a', xp: 18, drop: 'storm' },
    scarab: { boss: true, name: 'The Dust Scarab', elem: 'sand', hp: 12500, dmg: 36, speed: 38, r: 46, col: '#c8965a', xp: 230 }
  });
  ALLIES.skip = { name: 'Dustskip', col: '#e8c090', hp: 95, dps: 12, speed: 115, pair: ['tide', 'storm'], home: 'branch', forms: { tide: ['Dewskip', 'Rainstrider'], storm: ['Sparkskip', 'Thunderstrider'] }, text: { tide: 'heals your trunk and branches', storm: 'throws sparks to a second beast' } };
  ELEMENTS.sand = {
    name: 'Sand', col: '#ffb45a', says: 'throws up the sand', warn: 'She tunnels under the sand, toward your wells and branches. Snare the moving sand, or let a thorn trap catch it, and she lands on her back, wide open.',
    // her bite spills the water you are drinking
    touch(G, n, dt) { n.hp -= 8 * dt; for (const d of G.deposits) if (d.water > 0 && d.tapped && dist(d, n) < 300) d.water = Math.max(0, d.water - 4 * dt); },
    breath(G, n) { n.hp -= 110; }
  };

  ZONES.basin = {
    name: 'Parched Basin', crystals: ['tide', 'storm'], boss: 'scarab', tough: 2.2, rise: 0.35, wells: true, stories: Sim.STORIES.length, guards: { tide: 'asp', storm: 'scorp', honey: 'gnaw' },
    rank: 'Harder', col: '#f0a878', land: 'Dry ground: hardly any sap rises by itself, so you live on wells. A well runs low while you drink. Reach three, and none of them runs dry.',
    arrive: ['“Dry, this time. My first thought here was about water, and so was my second.”', 'Hardly any sap rises here by itself. Grow from well to well: each one you reach shows you the next.', 'One well alone soon runs dry and has to rest. Three together never do.', 'Tide crystals shape your body and storm crystals your crown.'],
    ending: '“There was water here all along. Somebody was carrying it.”',
    // the 3D game lays out its own valley (valley.js); these only stand in until it does
    deposits: [['amber', 1700, 1500], ['sap', 1500, 1710], ['amber', 1300, 1440], ['sap', 1150, 1700], ['sap', 1900, 1350], ['honey', 1450, 1100], ['tide', 800, 1300], ['tide', 760, 1700], ['storm', 2200, 1400], ['storm', 2250, 1750]],
    lairs: [['gnaw', 1100, 1050], ['asp', 700, 1500], ['scorp', 2350, 1550]], finds: [['skip', 1900, 1650], ['stone', 600, 600], ['stone', 2400, 600], ['boss', 1500, 350]]
  };
  Sim.STORIES.push('A stone worn smooth. “The tree that stood here drank its own springs dry. Then it waited for rain.”', 'A half-buried stone. “Every morning a beetle carried fog down to its roots. Nobody thanked her.”');
  CHOICES.push('basin');

  // ---------- wells: they run low as you drink, and fill again by themselves ----------
  // Between them your open wells lose THIRST a second, and each gains FILL. So one lasts under two minutes, and three last for good.
  const FULL = 100, THIRST = 1.5, FILL = 0.5, AGAIN = 40, YIELD = 1.2;
  const wells = G => (ZONES[G.zone].wells ? G.deposits.filter(d => d.k === 'sap') : []);
  // sap from one spring each second, in any zone
  Sim.flowOf = d => (!d.tapped ? 0 : d.water === undefined ? 0.9 : d.dry ? 0 : YIELD);
  hooks.step.push((G, dt) => {
    const all = wells(G); if (!all.length) return;
    const open = all.filter(d => d.tapped && !d.dry), thirsty = G.sap < Sim.sapMax(G) - 0.01;
    for (const d of all) {
      if (d.water === undefined) d.water = FULL;
      d.water = Math.max(0, Math.min(FULL, d.water + (FILL - (thirsty && open.includes(d) ? THIRST / open.length : 0)) * dt));
      if (!d.dry && d.water <= 0) { d.dry = true; if (d.tapped) say(G, G.toldDry ? 'A well has run dry. It fills again while it rests.' : 'A well has run dry, and needs to rest. With three wells open, none of them runs out.'); G.toldDry = 1; }
      else if (d.dry && d.water >= AGAIN) { d.dry = false; if (d.tapped) say(G, 'A dry well is flowing again.'); }
      // water leads to water: each well you reach shows you the nearest one you have not found
      if (d.tapped && !d.led) { d.led = 1; const next = all.filter(o => !o.found).sort((a, b) => dist(a, d) - dist(b, d))[0]; if (next) { next.found = true; say(G, 'Your roots drink, and feel more water farther on. Another well is on your map.'); } }
    }
  });

  // ---------- the Dust Scarab ----------
  // Every so often she goes under, and a hump of sand runs to a well you are drinking from, or to a branch. A ring shows where she
  // will come up. Snare her on the way, or have a thorn trap there, and she is flipped over: she takes double harm until she rights herself.
  const DIVE = { first: 9, every: 17, angry: 12, speed: 170, warn: 1.7, r: 150, far: 520, open: 6.5, sip: 35 };
  const spots = (G, b) => { const home = { x: b.hx, y: b.hy }, ok = p => dist(p, home) < DIVE.far && dist(p, b) > 110, wet = wells(G).filter(d => d.tapped && !d.dry && ok(d)); return wet.length ? wet : G.nodes.filter(n => n.id && n.g >= 1 && ok(n)); };
  function under(G, b, to) { Object.assign(b, { dig: 1, to: { x: to.x, y: to.y, well: to.k === 'sap' }, rise: 0, wind: 0, aim: null, slamT: 0, burn: 0 }); G.fx.push({ k: 'slam', x: b.x, y: b.y, r: 120, t: 0.6, col: '#ffb45a' }); say(G, to.k === 'sap' ? 'She goes under. The sand is moving toward your well!' : 'She goes under. The sand is moving toward your branches!'); }
  function up(G, b) { b.dig = 0; b.rise = 0; b.to = null; b.dive = b.hp < b.max * 0.5 ? DIVE.angry : DIVE.every; }
  function flip(G, b) { up(G, b); Object.assign(b, { wind: 0, aim: null, slamT: 0, open: DIVE.open, hold: DIVE.open }); G.fx.push({ k: 'slam', x: b.x, y: b.y, r: 130, t: 0.6, col: '#ffe2a0' }); say(G, 'She is on her back! Strike now!'); }
  hooks.step.push((G, dt) => { for (const b of G.beasts) if (b.k === 'scarab' && b.open > 0) b.open = b.hold > 0 ? b.open - dt : 0; });
  hooks.move.push((G, b, dt) => {
    if (b.k !== 'scarab') return false;
    if (!(b.dig > 0)) {
      const met = b.hp < b.max * 0.985 && G.nodes.some(n => n.id && dist(n, b) < 420);
      if (!met || b.wind > 0) return false;
      if (b.dive === undefined) b.dive = DIVE.first;
      if ((b.dive -= dt) > 0) return false;
      const list = spots(G, b); if (!list.length) { b.dive = 4; return false; }
      under(G, b, list[Math.random() * list.length | 0]); return true;
    }
    if (b.hp >= b.max || !b.to) { up(G, b); return false; } // your tree fell meanwhile
    if (G.nodes.some(n => n.job === 'thorn' && !n.off && n.g >= 1 && dist(n, b) < Siege.TRAP)) { flip(G, b); return true; }
    if (b.rise) { // the rules' own warning circle runs, then she is through
      if (b.wind > 0) return false;
      if (b.to.well) for (const d of wells(G)) if (dist(d, b.to) < 5) { const n = Math.min(d.water, DIVE.sip); d.water -= n; if (n > 5) say(G, 'She drank from your well.'); }
      up(G, b); return false;
    }
    const d = dist(b, b.to), v = DIVE.speed * (b.slow > 0 ? 0.6 : 1) * dt;
    if (d > v + 1) { b.x += (b.to.x - b.x) * v / d; b.y += (b.to.y - b.y) * v / d; return true; }
    b.rise = 1; b.wind = DIVE.warn; b.aim = { x: b.to.x, y: b.to.y, r: DIVE.r, t: DIVE.warn }; return true;
  });
  hooks.cast.push((G, id, x, y, r) => { if (id === 'snare') for (const b of G.beasts) if (b.k === 'scarab' && b.dig > 0 && dist(b, { x, y }) <= r + BEASTS.scarab.r + 20) flip(G, b); });
  // under the sand hardly anything reaches her; on her back everything does
  const hide = World.hide; World.hide = (G, b) => (b.k !== 'scarab' ? hide(G, b) : b.dig > 0 ? 0.1 : b.open > 0 ? 2 : 1);

  // ---------- what she leaves, and what this zone's tree brings to the World Tree ----------
  Traits.TRAITS.basin = { name: 'Scarab shell', elem: 'sand', text: 'Every power you use also hardens the branches around where it lands. For 5 seconds, nothing that strikes them can harm them.' };
  hooks.cast.push((G, id, x, y, r) => { if (!Traits.has(G, 'basin')) return; const at = Sim.POWERS[id].self ? TRUNK : { x, y }; for (const n of G.nodes) if (n.id && dist(n, at) <= Math.max(r, 90) + 60) n.hard = G.t + 5; });
  World.TREES.basin = { kinds: ['asp', 'scorp', 'gnaw'], long: 60, name: 'Shared wells', gift: 'Every power returns an eighth sooner.', say: 'The tree in the basin pulls its roots out of the sand.' };
  hooks.step.push((G, dt) => { if (Sim.joined(G, 'basin')) for (const k in G.cool) if (G.cool[k] > 0) G.cool[k] -= dt * 0.143; });

  // ---------- its part of the story (the facts are in README.md, "What happened") ----------
  const YOU = '', SHE = 'The Dust Scarab', { MOMENTS, SCENES, CUES, PLACE } = Story;
  const mine = {
    lines: [[SHE, 'Do not drink that. I carried it here.'], [YOU, 'You carried a well?'], [SHE, 'One drop at a time. Fog settles on my back before dawn, and I walk it down to the roots. I did that every morning for the great tree that stood here.'], [SHE, 'It drank what I brought, and it drank its own springs dry, and it never asked where the water came from.'], [SHE, 'Then the Old Hunger came for its roots. A voice asked me if I was hungry. I said no, I was thirsty. It took that for a yes.'], [SHE, 'Now I bury every well I find, so that no tree can empty it. There is one left that I have told nobody about. What would you do with it?']],
    again: [[SHE, 'A tree again, and thirsty again. The last one left me a full well.'], [YOU, 'That was my parent. It still talks about your water.'], [SHE, 'I slept beside that well. Then the voice came back and asked if I was hungry, and I woke up thirsty.'], [SHE, 'Long ago I carried fog to a great tree here, one drop at a time. It drank every spring it had, and never asked where the water came from.'], [SHE, 'So I bury wells. There is one I have told nobody about. What would you do with it?']],
    ask: { shelter: ['Leave it open, for anyone who is thirsty.', 'limbs', [SHE, 'Anyone? Hm. Then I had better widen the path.']], reach: ['Leave it full. I can grow toward other water.', 'learn', [SHE, 'A tree that walks past a well. I have waited a long time to see one.']], listen: ['First, thank whoever filled it.', 'amber', [SHE, 'Oh. You are welcome. Nobody has said that before, and I had not prepared anything.']] }
  };
  // before the last evolution, so your answers are listed in the order of the journey
  const late = ['evolve3', 'eve'].map(id => [id, MOMENTS[id]]); for (const [id] of late) delete MOMENTS[id]; MOMENTS.basin = mine; for (const [id, m] of late) MOMENTS[id] = m;
  SCENES['to basin'] = { lines: [[YOU, 'Small again. Dry, this time. My first thought here was about water, and so was my second.'], [YOU, 'I am growing out of an old root. It belonged to one of the seven trees, the one that drank its own springs dry.'], [YOU, 'There are still a few wells. Something under the sand is going from one to the next, and it is not me.']] };
  CUES.scarab = [2, ['The sand just moved. I did not move it.']]; CUES.skip = [2, ['Something with very large ears has been listening to me think.']];
  PLACE.basin = ['I have started counting drops. I am up to four.', 'The sand gets into everything. I am growing a ring out of it.', 'There is one patch of shade for miles, and it is mine. I have never been so popular.'];

  Sim.Basin = { FULL, THIRST, FILL, AGAIN, YIELD, DIVE, wells };
})(typeof module !== 'undefined' ? require('./sim.js') : Sim);
