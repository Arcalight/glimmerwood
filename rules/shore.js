// The Saltglass Shore: the seventh zone. Its tide, its beasts, the Salt Hermit, and its part of the story. 3D version only. Load after story.js (and after the other zones).
//  G.sea            how far in the sea is: 0 at low tide, 1 at high tide
//  G.seaAt          the play time its tides are counted from
//  G.ebb            the sea is driven out for this many seconds more
//  n.wet, d.wet     on a branch point or a resource: under water now
//  b.shut, b.cracks, b.open   on the Salt Hermit: behind his door for so long yet, how often it has been cracked, dragged half out of his stump
//  G.door           { t, wait, hp }  the graft: how long the door of salt holds, and when it can close again
// Everything is added to what the other files already hold, so no older save needs changing.
(Sim => {
  const { TRUNK, ZONES, BEASTS, ALLIES, ELEMENTS, CHOICES, World, Story, Traits, hooks, dist } = Sim, say = (G, t) => G.events.push(['say', t]);

  // ---------- who lives here ----------
  Object.assign(BEASTS, {
    ray: { name: 'Sand ray', hp: 62, dmg: 10, speed: 62, r: 15, col: '#9ab8b0', xp: 15, drop: 'tide' },
    tusk: { name: 'Salt tusker', hp: 135, dmg: 13, speed: 36, r: 19, col: '#b8a8a0', xp: 18, drop: 'frost' },
    hermit: { boss: true, name: 'The Salt Hermit', elem: 'salt', hp: 12500, dmg: 36, speed: 32, r: 46, col: '#bfe8dc', xp: 230 }
  });
  const SWIMS = { ray: 1, tusk: 1, hermit: 1 };
  ALLIES.pip = { name: 'Tidepip', col: '#f0e0d0', hp: 90, dps: 12, speed: 112, pair: ['tide', 'frost'], home: 'branch', forms: { tide: ['Foampip', 'Wavestrider'], frost: ['Hailpip', 'Icestrider'] }, text: { tide: 'heals your trunk and branches', frost: 'freezes what it touches' } };
  ELEMENTS.salt = {
    name: 'Salt', col: '#c8fff0', says: 'spits brine', warn: 'When he shuts himself in his stump, the sea comes in. Every power you land on him cracks the door. Three cracks and he is dragged out, wide open, and the sea goes with it.',
    // salt sets hard on a branch, until a burst cracks it or the sea washes it off
    touch(G, n, dt) { if (!n.wet && (n.chill = (n.chill || 0) + dt) > 1.6) { n.chill = 0; n.ice = 4; } }, breath(G, n) { n.hp -= 70; if (!n.wet) n.ice = 5; }
  };

  ZONES.shore = {
    name: 'Saltglass Shore', crystals: ['tide', 'frost'], boss: 'hermit', tough: 2.5, tides: true, stories: Sim.STORIES.length, guards: { tide: 'ray', frost: 'tusk', honey: 'gnaw' },
    rank: 'Harder', col: '#a8f0e0', land: 'The sea comes in and goes out. Under water, nothing can be gathered and towers rest, all but watchtowers. Sand rays ride in with it, after branches in the water. When it leaves, whatever it covered has filled up again, and the rays are stranded.',
    arrive: ['“The ground here comes and goes. I intend to stay.”', 'The sea comes in and goes out. Under water, nothing can be gathered, and every tower but a watchtower rests.', 'When it goes out, whatever it covered has filled up again. Low ground is rich, and high ground is safe.', 'Tide crystals shape your body and frost crystals your crown.'],
    ending: '“It drank the sea to stay tall. I can still taste how that went.”',
    // the 3D game lays out its own valley (valley.js); these only stand in until it does
    deposits: [['amber', 1700, 1500], ['sap', 1500, 1710], ['amber', 1300, 1440], ['sap', 1150, 1700], ['sap', 1900, 1350], ['honey', 1450, 1100], ['tide', 800, 1300], ['tide', 760, 1700], ['frost', 2200, 1400], ['frost', 2250, 1750]],
    lairs: [['gnaw', 1100, 1050], ['ray', 700, 1500], ['tusk', 2350, 1550]], finds: [['pip', 1900, 1650], ['stone', 600, 600], ['stone', 2400, 600], ['boss', 1500, 350]]
  };
  Sim.STORIES.push('A stone white with salt. “It drank its own springs, and then it drank the sea. The top leaves died first.”', 'A stone the waves have nearly finished. “Something small lived among its roots. It only ever asked for a little more room.”');
  CHOICES.push('shore');

  // ---------- the tide ----------
  // How high the ground lies, about -0.7 to 0.7: the same rolling land that look.js draws, without the zone's own steepness.
  const tall = p => { const x = (p.x - TRUNK.x) / 20, z = (p.y - TRUNK.y) / 20; return 0.5 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) + 0.22 * Math.sin(x * 0.31 + z * 0.23) + 1.1 * Math.exp(-(x * x + z * z) / 26); };
  const CYCLE = { low: 60, high: 40, turn: 8 }, LOW = -0.62, HIGH = -0.02, LEFT = 4, ease = u => u * u * (3 - 2 * u);
  const here = G => !!ZONES[G.zone].tides, clock = G => (((G.t - (G.seaAt ?? G.t)) % (CYCLE.low + CYCLE.high)) + CYCLE.low + CYCLE.high) % (CYCLE.low + CYCLE.high);
  // how high the water stands, on the same scale as tall()
  const level = G => LOW + (HIGH - LOW) * ease(G.sea || 0), low = p => tall(p) < HIGH, under = (G, p) => (G.sea || 0) > 0.05 && tall(p) < level(G) - 0.02;
  const hermit = G => G.beasts.find(b => b.k === 'hermit' && !b.gone);
  const pulled = G => { const b = hermit(G); return b && b.shut > 0 ? 1 : G.ebb > 0 ? -1 : 0; };
  // where the sea is going, and how long until it turns
  const coming = G => { const p = pulled(G); return p ? p > 0 : clock(G) >= CYCLE.low; };
  const turns = G => { const t = clock(G); return pulled(G) ? 0 : t < CYCLE.low ? CYCLE.low - t : CYCLE.low + CYCLE.high - t; };
  const words = G => { if (!here(G)) return ''; const n = Math.ceil(turns(G)), s = G.sea || 0; return coming(G) ? (s < 0.98 ? 'The sea is coming in' : n ? `High tide, ${n} s` : 'High tide') : s > 0.02 ? 'The sea is going out' : n ? `Low tide, ${n} s` : 'Low tide'; };
  const TELL = 3; // how many tides are announced before you know them
  hooks.step.push((G, dt) => {
    if (!here(G)) return;
    if (G.seaAt === undefined) { G.seaAt = G.t; G.sea = 0; } if (G.ebb > 0) G.ebb -= dt;
    const p = pulled(G), was = G.sea, up = coming(G), told = G.toldSea || 0, soon = turns(G); G.sea = Math.max(0, Math.min(1, G.sea + (up ? dt : -dt) / (p ? 3 : CYCLE.turn)));
    if (told < TELL && !p && !up && soon <= 8 && soon + dt > 8) say(G, 'The sea is about to come in over the low ground.');
    if (!p && was < 1 && G.sea >= 1 && told < TELL) say(G, told ? 'High tide. Towers on low ground rest until it goes out.' : 'High tide. Under water, nothing can be gathered, and every tower but a watchtower rests.');
    if (!p && was > 0 && G.sea <= 0 && told < TELL) { G.toldSea = told + 1; say(G, told ? 'Low tide. What the sea covered has filled up again.' : 'Low tide. The sea has left something behind: whatever it covered has filled up again.'); }
    for (const n of G.nodes) { n.wet = !!n.id && !n.post && n.g >= 1 && under(G, n); if (n.wet) { n.ice = 0; n.burn = 0; n.chill = 0; } }
    for (const d of G.deposits) { const wet = under(G, d); if (d.wet && !wet && d.k !== 'sap') { const had = Math.floor(d.left); d.left = Math.min(d.k === 'honey' ? 4 : 8, d.left + LEFT); if (d.found && d.left - had > 0) G.fx.push({ k: 'wash', x: d.x, y: d.y, r: d.k, n: Math.floor(d.left - had), t: 2.4 }); } d.wet = wet; }
    // sea beasts are quicker in the water, and everything else wades
    for (const b of G.beasts) {
      const in0 = under(G, b); if (in0 && SWIMS[b.k] && b.sx !== undefined && !(b.hold > 0)) { const x = b.x - b.sx, y = b.y - b.sy; if (Math.hypot(x, y) < 12) { b.x += x * 0.3; b.y += y * 0.3; } }
      if (in0 && !SWIMS[b.k]) b.slow = Math.max(b.slow, 0.12); b.sx = b.x; b.sy = b.y; b.wet = in0;
    }
  });
  // Late in every high tide, sand rays ride in after the branches that stand in the water. They never leave it,
  // so your trunk and whatever stands high are safe from them. Their number grows with you. The sea leaves without the last
  // of them, and always leaves at least one within a branch's length of you: a stranded ray cannot move, takes double harm and is worth amber and a crystal, and when its time is up it digs itself in and is gone.
  const RIDE = { lvl: [2, 5, 9], before: 15, near: 220, far: 440, hp: 0.7, dmg: 0.35, stranded: 24, amber: 3 };
  const quiet = G => !G.won && !G.finale && G.siege.phase === 'calm' && !(Sim.Threats && Sim.Threats.here(G)) && !G.beasts.some(b => b.k === 'hermit' && b.hp < b.max);
  // n rays in the shallows, near to far from your branches
  function rays(G, n, near, far, hp) {
    const tips = G.nodes.filter(n => n.g >= 1 && dist(n, TRUNK) < 700), wet = tips.filter(n => n.wet), from = wet.length ? wet : tips, came = [];
    for (let i = 0; i < 200 && came.length < n; i++) {
      const t = from[Math.random() * from.length | 0], a = Math.random() * 6.283, r = near + Math.random() * (far - near), p = { x: t.x + Math.cos(a) * r, y: t.y + Math.sin(a) * r };
      if (p.x < 80 || p.y < 80 || p.x > Sim.W - 80 || p.y > Sim.H - 80 || !low(p) || dist(p, TRUNK) < 170) continue;
      const b = Sim.guard(G, 'ray', p); b.hp = b.max = b.max * hp; b.dmg *= RIDE.dmg; b.rides = 1; came.push(b);
    } return came;
  }
  const many = G => RIDE.lvl.filter(l => G.lvl >= l).length;
  function ride(G) {
    if (!G.nodes.some(n => n.wet)) return; const came = rays(G, many(G), RIDE.near, RIDE.far, RIDE.hp); for (const b of came) b.raid = true;
    if (came.length && (G.toldRide || 0) < 2) { G.toldRide = (G.toldRide || 0) + 1; say(G, G.toldRide > 1 ? 'Sand rays ride in on the tide again.' : 'Sand rays ride in on the tide, after your branches in the water. Watchtowers can still fight there.'); }
  }
  hooks.move.push((G, b, dt) => {
    if (!b.rides || b.strand > 0) return false; let near = null, best = 1e9; for (const n of G.nodes) if (n.g >= 1) { const d = dist(n, b); if (d < best) { best = d; near = n; } }
    if (near && near.wet) return false; const d = Math.hypot(b.hx - b.x, b.hy - b.y), v = Math.min(d, BEASTS.ray.speed * dt); if (d > 4) { b.x += (b.hx - b.x) / d * v; b.y += (b.hy - b.y) / d * v; } return true;
  });
  function strand(G) {
    const left = G.beasts.filter(b => b.rides && !b.gone && !(b.strand > 0)); if (quiet(G) && left.length < Math.ceil(many(G) / 2)) left.push(...rays(G, Math.ceil(many(G) / 2) - left.length, 110, 260, RIDE.hp / 2)); for (const b of left) Object.assign(b, { strand: RIDE.stranded, hold: RIDE.stranded, raid: false });
    if (left.length && (G.toldStrand || 0) < 2) { G.toldStrand = (G.toldStrand || 0) + 1; say(G, 'The sea left its rays behind! Stranded, they take double harm. Strike before they dig in.'); }
  }
  hooks.step.push((G, dt) => {
    if (!here(G)) return; const s = G.sea || 0, was = G.seaWas ?? s; G.seaWas = s;
    if (!pulled(G) && coming(G) && turns(G) <= RIDE.before && turns(G) + dt > RIDE.before && quiet(G)) ride(G); if (s < was && was >= 0.3 && s < 0.3) strand(G);
    for (const b of G.beasts) if (b.strand > 0 && !b.gone) { b.hold = Math.max(b.hold, 0.2); if ((b.strand -= dt) <= 0) { b.gone = true; G.fx.push({ k: 'pop', x: b.x, y: b.y, t: 0.5 }); } }
  });
  hooks.kill.push((G, b) => { if (!(b.strand > 0)) return; Sim.Siege.earn(G, RIDE.amber); G.res.tide++; G.fx.push({ k: 'got', x: b.x, y: b.y, r: 'amber', n: RIDE.amber, t: 1.2 }, { k: 'got', x: b.x + 26, y: b.y + 26, r: 'tide', t: 1.2 }); });
  const harm = World.hide; World.hide = (G, b) => harm(G, b) * (b.strand > 0 ? 2 : 1);
  const resting = G => G.nodes.filter(n => n.wet && n.job && n.job !== 'watch' && !n.off).length;

  // a spring under the sea gives nothing
  const flowOf = Sim.flowOf; Sim.flowOf = d => (d.wet ? 0 : flowOf(d));

  // ---------- the Salt Hermit ----------
  // Every so often he pulls himself into his stump and shuts the door, and the sea comes in with a few rays in it. Each power that
  // lands on him cracks the salt. Three cracks and he is dragged half out, taking double harm, and the sea is driven out for a while.
  const DOOR = { first: 10, every: 21, angry: 15, lasts: 15, cracks: 3, open: 7, ebb: 14, rays: 2 };
  function shut(G, b) {
    Object.assign(b, { shut: DOOR.lasts, cracks: 0, wind: 0, aim: null, slamT: 0, burn: 0, open: 0 }); G.fx.push({ k: 'slam', x: b.x, y: b.y, r: 130, t: 0.6, col: '#c8fff0' });
    say(G, G.toldDoor ? 'His door is shut, and the sea is coming. Crack it with powers!' : 'He shuts his door, and the sea comes in. Land three powers on him to crack it!'); G.toldDoor = 1;
    if (G.beasts.filter(o => o.k === 'ray' && o.brought).length < 5) for (let i = 0; i < DOOR.rays + (b.hp < b.max * 0.5 ? 1 : 0); i++) { const o = Sim.guard(G, 'ray', { x: b.x, y: b.y }); o.raid = true; o.brought = 1; }
  }
  const next = b => { b.shut = 0; b.cracks = 0; b.door = b.hp < b.max * 0.5 ? DOOR.angry : DOOR.every; };
  function crack(G, b) {
    b.cracks = (b.cracks || 0) + 1; G.fx.push({ k: 'pop', x: b.x, y: b.y, t: 0.5 }); if (b.cracks < DOOR.cracks) return;
    next(b); Object.assign(b, { open: DOOR.open, hold: DOOR.open }); G.ebb = DOOR.ebb; G.fx.push({ k: 'slam', x: b.x, y: b.y, r: 170, t: 0.6, col: '#eafff8' }); say(G, 'The door breaks, and the sea runs out. Strike now!');
  }
  hooks.step.push((G, dt) => {
    for (const b of G.beasts) if (b.k === 'hermit' && !b.gone) {
      if (b.open > 0) { b.open = b.hold > 0 ? b.open - dt : 0; continue; }
      if (b.hp >= b.max) { if (b.shut > 0) next(b); continue; } // your tree fell meanwhile
      if (b.shut > 0) { if ((b.shut -= dt) <= 0) { next(b); say(G, 'He opens his door again, looking rested.'); } continue; }
      if (b.hp > b.max * 0.985 || b.wind > 0 || !G.nodes.some(n => n.id && dist(n, b) < 420)) continue;
      if (b.door === undefined) b.door = DOOR.first; if ((b.door -= dt) <= 0) shut(G, b);
    }
  });
  hooks.move.push((G, b) => b.k === 'hermit' && b.shut > 0);
  hooks.cast.push((G, id, x, y, r) => { const at = Sim.POWERS[id].self ? TRUNK : { x, y }; for (const b of G.beasts) if (b.k === 'hermit' && b.shut > 0 && dist(b, at) <= r + BEASTS.hermit.r) crack(G, b); });
  const hide = World.hide; World.hide = (G, b) => (b.k !== 'hermit' ? hide(G, b) : b.shut > 0 ? 0.1 : b.open > 0 ? 2 : 1);

  // ---------- what he leaves, and what this zone's tree brings to the World Tree ----------
  const SEAL = { at: 0.4, holds: 5, wait: 75 };
  Traits.TRAITS.shore = { name: 'Salt door', elem: 'salt', text: `When your trunk is badly hurt, a door of salt shuts over it. For ${SEAL.holds} seconds nothing can harm it. Then the salt needs ${SEAL.wait} seconds to grow back.` };
  hooks.step.push((G, dt) => {
    const D = G.door; if (D) { D.wait -= dt; if (D.t > 0) { D.t -= dt; G.hp = Math.max(G.hp, D.hp); D.hp = G.hp; } }
    if (!Traits.has(G, 'shore') || G.hp <= 0 || G.hp >= Sim.maxHp(G) * SEAL.at || D && D.wait > 0) return;
    G.door = { t: SEAL.holds, wait: SEAL.wait, hp: G.hp }; G.fx.push({ k: 'level', x: TRUNK.x, y: TRUNK.y, r: 150, t: 1 }); say(G, 'A door of salt shuts over your trunk.');
  });
  const PUSH = { every: 30, r: 420, by: 130, slow: 3 };
  World.TREES.shore = { kinds: ['ray', 'tusk', 'gnaw'], long: 60, name: 'Turning tide', gift: `Every ${PUSH.every} seconds a wave rolls out from your trunk and carries beasts back with it.`, say: 'The tree on the shore turns its back on the sea.' };
  hooks.step.push((G, dt) => {
    if (!Sim.joined(G, 'shore') || (G.world.wash = (G.world.wash ?? 6) - dt) > 0) return; const near = G.beasts.filter(b => !b.gone && !b.under && !b.fixed && !BEASTS[b.k].boss && (b.wave || Sim.isSeen(G, b)) && dist(b, TRUNK) < PUSH.r); if (!near.length) return; G.world.wash = PUSH.every;
    for (const b of near) { const d = dist(b, TRUNK) || 1; b.x += (b.x - TRUNK.x) / d * PUSH.by; b.y += (b.y - TRUNK.y) / d * PUSH.by; b.slow = Math.max(b.slow, PUSH.slow); } G.fx.push({ k: 'rain', x: TRUNK.x, y: TRUNK.y, r: PUSH.r, t: 0.9 });
  });

  // ---------- its part of the story (the facts are in README.md, "What happened") ----------
  const YOU = '', HE = 'The Salt Hermit', { MOMENTS, SCENES, CUES, PLACE } = Story;
  const mine = {
    lines: [[HE, 'Mind the door. It sticks.'], [YOU, 'You are wearing a tree.'], [HE, 'The stump of one. It drank every spring it could reach, and when those were gone it drank the sea.'], [HE, 'I lived under its roots then, in a small shell. I told it about salt. It said it was only thirsty.'], [HE, 'The salt poisoned it, all the way up. Then the Old Hunger ate the roots, and it came down.'], [HE, 'A voice asked if I was hungry. I said yes, for a bigger house. I have outgrown every one since, and this was the last thing on the beach that fit.'], [HE, 'So I carry it up the sand, away from the water, and the water follows. What is a house like this for?']],
    again: [[HE, 'Mind the door. The last tree broke it.'], [YOU, 'That was my parent. It says you were very polite about it.'], [HE, 'I put the stump down for a while. It was pleasant. Then the voice asked if I was hungry, and suddenly every shell was too small again.'], [HE, 'So I am back in what is left of the great tree that stood here. It drank the sea when its springs were gone, and the salt poisoned it. I had told it about salt.'], [HE, 'Every day I carry it up the sand, away from the water. What is a house like this for?']],
    ask: { shelter: ['For somebody small. Leave the door open.', 'trunk', [HE, 'Somebody small. Yes. I used to be one of those.']], reach: ['For leaving. You can put it down now.', 'bite', [HE, 'Down. I had not thought of down. Oh, my back.']], listen: ['For listening in. What does it sound like?', 'crystal', [HE, 'Like the sea. It never did get over it.']] }
  };
  // before the last evolution, so your answers are listed in the order of the journey
  const late = ['evolve3', 'eve'].map(id => [id, MOMENTS[id]]); for (const [id] of late) delete MOMENTS[id]; MOMENTS.shore = mine; for (const [id, m] of late) MOMENTS[id] = m;
  SCENES['to shore'] = { lines: [[YOU, 'Small again. Something here is breathing very slowly. I think it is the water.'], [YOU, 'I am growing out of an old root. It belonged to one of the seven trees, the one that drank the sea.'], [YOU, 'The ground here comes and goes. I intend to stay.']] };
  CUES.hermit = [2, ['That stump has legs. I am trying not to take it as advice.']]; CUES.pip = [2, ['A small bird runs away from every wave, and then runs back to check. I like its attitude.']];
  PLACE.shore = ['The sea came in, looked at my roots, and went out again. I am choosing not to be offended.', 'Everything here is very shiny and tastes terrible.', 'I found a shell and put my ear to it. I do not have an ear. We sat there for some time.'];

  Sim.Shore = { CYCLE, LOW, HIGH, DOOR, SEAL, PUSH, tall, level, low, under, coming, turns, words, here, resting, RIDE };
})(typeof module !== 'undefined' ? require('./sim.js') : Sim);
