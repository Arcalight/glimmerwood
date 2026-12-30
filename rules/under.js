// The Underdark Garden: the sixth zone. Its dark and its lantern caps, its beasts, the Blind Queen, and its part of the story. 3D version only. Load after basin.js.
//  deposit k 'lamp'   a lantern cap: tapped while a branch holds it awake, out for as long as the queen has smothered it (seconds)
//  b.lit              on every beast here: false while no light of yours reaches it. Towers, companions and you see only what is lit
//  G.dusk             seconds until a garden begun under the older, wider light has dimmed to today's
//  n.dim              on a branch: its light is weak until this runs out
//  G.glows            [{ zone, x, y, r, t }] places your powers have lit up for a few seconds
//  b.dive, b.dig, b.ear, b.to, b.rise, b.open   on the Blind Queen: until she digs, digging, still listening, where to, coming up, dazzled
// Everything is added to what the other files already hold, so no older save needs changing.
(Sim => {
  const { TRUNK, CELL, W, H, ZONES, BEASTS, ALLIES, ELEMENTS, CHOICES, Siege, World, Story, Traits, hooks, dist } = Sim, say = (G, t) => G.events.push(['say', t]);

  // ---------- who lives here ----------
  Object.assign(BEASTS, {
    gloom: { name: 'Gloom bat', hp: 46, dmg: 9, speed: 66, r: 13, col: '#8a7ab8', xp: 15, drop: 'frost' },
    angler: { name: 'Angler toad', hp: 122, dmg: 11, speed: 38, r: 18, col: '#b06a4a', xp: 18, drop: 'ember' },
    queen: { boss: true, name: 'The Blind Queen', elem: 'dark', hp: 12000, dmg: 32, speed: 36, r: 46, col: '#f4e4ea', xp: 230 }
  });
  ALLIES.newt = { name: 'Wicknewt', col: '#ffc2dc', hp: 120, dps: 11, speed: 90, pair: ['ember', 'frost'], home: 'root', forms: { ember: ['Embergill', 'Hearthwyrm'], frost: ['Frostgill', 'Moonwyrm'] }, text: { ember: 'sets what it bites on fire', frost: 'freezes what it touches' } };
  ELEMENTS.dark = {
    name: 'Dark', col: '#d8a8ff', says: 'breathes out the dark', warn: 'She is blind and hunts by sound. When she digs, any power you aim is a noise she turns toward. Aim one beside a lit lantern cap, and its light dazzles her, wide open.',
    touch(G, n, dt) { n.dim = 6; n.hp -= 6 * dt; }, breath(G, n) { n.dim = 10; n.hp -= 105; }
  };

  ZONES.under = {
    name: 'Underdark Garden', crystals: ['ember', 'frost'], boss: 'queen', tough: 2.2, dark: true, sight: 90, stories: Sim.STORIES.length, guards: { ember: 'angler', frost: 'gloom', honey: 'gnaw' },
    rank: 'Harder', col: '#f2a6e4', land: 'A cavern with no sky: your branches light only a narrow strip, and your towers strike only what is lit. Reach the lantern caps and they light the ground far around.',
    arrive: ['“It is very dark. I appear to be the lamp.”', 'You see only as far as your light reaches, and your towers cannot strike what they cannot see. Nothing shows outside the light, whatever you have learned: Seeing leaves does nothing here. Eyes just past its edge mean something is about to step in.', 'Branches and towers light only what is close to them, and a power lights up where it lands for a moment. The pink glimmers far off are sleeping lantern caps: grow a branch to one and it lights the ground far around, so your towers there can strike at full reach.', 'Ember crystals shape your body and frost crystals your crown.'],
    ending: '“The hole is exactly the shape of a tree.”',
    // the 3D game lays out its own valley (valley.js); these only stand in until it does
    deposits: [['amber', 1700, 1500], ['sap', 1500, 1710], ['amber', 1300, 1440], ['lamp', 1150, 1700], ['lamp', 1900, 1350], ['honey', 1450, 1100], ['ember', 800, 1300], ['ember', 760, 1700], ['frost', 2200, 1400], ['frost', 2250, 1750], ['lamp', 1300, 560], ['lamp', 1700, 560]],
    lairs: [['gnaw', 1100, 1050], ['angler', 700, 1500], ['gloom', 2350, 1550]], finds: [['newt', 1900, 1650], ['stone', 600, 600], ['stone', 2400, 600], ['boss', 1500, 350]]
  };
  Sim.STORIES.push('A stone cut by claws. “We dug this hall around its roots, so that they could breathe. It never knew we were here.”', 'A gnawed stone. “It was eaten from the roots up. It was still admiring its leaves.”');
  CHOICES.push('under');

  // ---------- light: how far each thing of yours shines ----------
  // Branches light a narrow strip along themselves and towers little more, so the wide light that far shots need comes from lantern caps
  const LIGHT = { trunk: 200, level: 4, node: 45, dart: 62, pod: 62, thorn: 55, harvest: 55, watch: 75, post: 100, lamp: 470, newt: 150, dim: 0.45, power: 7 }, BRIGHT = 250;
  // until 30 December 2026 all but the caps shone wider. A garden begun before that dims to the new light over DUSK seconds of play (G.dusk)
  const WAS = { trunk: 330, level: 5, node: 115, dart: 185, pod: 190, thorn: 160, harvest: 150, watch: 225, post: 280, newt: 210 }, DUSK = 300;
  const dark = G => !!ZONES[G.zone].dark, awake = d => d.k === 'lamp' && d.tapped && !(d.out > 0), lamps = G => (dark(G) ? G.deposits.filter(d => d.k === 'lamp') : []);
  function lights(G) {
    if (!dark(G)) return []; const late = Math.min(1, (G.dusk || 0) / DUSK), at = k => LIGHT[k] + ((WAS[k] || LIGHT[k]) - LIGHT[k]) * late, all = [{ x: TRUNK.x, y: TRUNK.y, r: at('trunk') + LIGHT.level * G.lvl }], byId = new Map(G.nodes.map(n => [n.id, n]));
    for (const n of G.nodes) if (n.id) {
      const p = n.g < 1 ? Sim.tip(G, n) : n, from = byId.get(n.p), weak = n.dim > 0 ? LIGHT.dim : 1, r = n.g < 1 ? at('node') : n.post ? at('post') : !n.off && LIGHT[n.job] ? at(n.job) : at('node');
      all.push({ x: p.x, y: p.y, r: r * weak }); if (from) all.push({ x: p.x, y: p.y, x2: from.x, y2: from.y, r: LIGHT.node * weak });
    }
    for (const d of G.deposits) if (awake(d)) all.push({ x: d.x, y: d.y, r: LIGHT.lamp });
    for (const { who } of Sim.team(G)) if (who === 'newt' && !(G.allies.newt.down > 0)) all.push({ x: G.allies.newt.x, y: G.allies.newt.y, r: at('newt') + 40 * Sim.allyStage(G.allies.newt) });
    for (const g of G.glows || []) if (g.zone === G.zone) all.push(g);
    return all;
  }
  // how far p is from a light: from a point, or from the line of a branch
  function gap(l, p) { if (l.x2 === undefined) return dist(l, p); const dx = l.x2 - l.x, dy = l.y2 - l.y, k = Math.max(0, Math.min(1, ((p.x - l.x) * dx + (p.y - l.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(l.x + dx * k - p.x, l.y + dy * k - p.y); }
  const litAt = (list, p, more = 0) => list.some(l => gap(l, p) < l.r + more);
  // which squares of the map are lit now, for drawing: 1 is lit
  function chart(G, out) {
    const cols = Math.ceil(W / CELL), rows = Math.ceil(H / CELL); out.fill(0);
    for (const l of lights(G)) {
      const { x2 = l.x, y2 = l.y } = l, last = v => Math.min(cols - 1, v / CELL), first = v => Math.max(0, Math.floor(v / CELL));
      for (let y = first(Math.min(l.y, y2) - l.r); y <= Math.min(rows - 1, (Math.max(l.y, y2) + l.r) / CELL); y++) for (let x = first(Math.min(l.x, x2) - l.r); x <= last(Math.max(l.x, x2) + l.r); x++) if (gap(l, { x: (x + 0.5) * CELL, y: (y + 0.5) * CELL }) < Math.max(l.r, 48)) out[y * cols + x] = 1;
    }
    return out;
  }
  // sleeping lantern caps you have not found shine faintly through the dark, if one is not too far from your branches. Those around the queen keep still
  const GLIMPSE = 760, glimpses = G => { const her = G.finds.find(f => f.k === 'boss'); return lamps(G).filter(d => !d.found && !(her && !G.won && dist(her, d) < 420) && G.nodes.some(n => dist(n, d) < GLIMPSE)); };

  // what the dark hides: a thing you have found shows only in your light, or while a branch holds it. Eyes show a little way beyond the light
  let list = [], whose = null, when = -1; const near = G => { if (whose !== G || when !== G.t) { whose = G; when = G.t; list = lights(G); } return list; };
  const EYES = 150, shows = (G, o) => !dark(G) || !!o.near || litAt(near(G), o), eyes = (G, b) => litAt(near(G), b, EYES);

  let tick = 0;
  hooks.step.push((G, dt) => {
    if (G.glows) { for (const g of G.glows) g.t -= dt; G.glows = G.glows.filter(g => g.t > 0 && g.zone === G.zone); if (!G.glows.length) delete G.glows; }
    if (!dark(G)) return;
    if (G.dusk === undefined) G.dusk = G.nodes.length > 3 ? DUSK : 0; else if (G.dusk > 0) { if (G.dusk === DUSK) say(G, 'The dark is slowly closing in. Lantern caps now shine farther: grow a branch to each one you can.'); G.dusk = Math.max(0, G.dusk - dt); }
    for (const n of G.nodes) if (n.dim > 0) n.dim -= dt;
    for (const d of lamps(G)) {
      if (d.out > 0 && (d.out -= dt) <= 0) { d.out = 0; if (d.tapped) say(G, 'A lantern cap is glowing again.'); }
      if (d.tapped && !d.woke) { d.woke = 1; say(G, G.toldLamp ? 'A lantern cap wakes.' : 'A lantern cap wakes, and holds back the dark. Towers in its light strike at full reach.'); G.toldLamp = 1; }
    }
    const list = lights(G); for (const b of G.beasts) b.lit = litAt(list, b, BEASTS[b.k].r * 0.6);
    // light finds things, but only the light of your tree, or a power used not too far from it
    if ((tick -= dt) <= 0 || tick > 1) { tick = 0.5; for (const l of list) if (l.r > 180 && (!l.zone || G.nodes.some(n => n.g >= 1 && dist(n, l) < 420))) Sim.reveal(G, l, l.r - 25); }
  });
  hooks.cast.push((G, id, x, y, r) => {
    const crowned = Traits.has(G, 'under'); if (!dark(G) && !crowned || id === 'stonebark') return;
    (G.glows || (G.glows = [])).push({ zone: G.zone, x, y, r: id === 'light' ? 900 : Math.max(170, r + 80), t: LIGHT.power, ...(crowned && { own: 1 }) });
  });
  // a gloom bat drinks the light of the branch it bites
  hooks.bite.push((G, b) => { if (b.k !== 'gloom' || !dark(G)) return; const n = G.nodes.filter(m => m.id && dist(m, b) < 70).sort((p, q) => dist(p, b) - dist(q, b))[0]; if (n) n.dim = 5; });

  // ---------- the Blind Queen ----------
  // She digs, and listens before she moves. With nothing to hear she goes for a lit lantern cap and smothers it, or for a branch.
  // Any power you aim is a noise, and she turns toward the last one. Coming up in the light of a lantern dazzles her.
  const DIG = { first: 8, every: 17, angry: 12, ear: 2.6, speed: 165, warn: 1.8, r: 150, far: 620, hear: 900, open: 6.5, out: 32 };
  function spot(G, b) {
    const home = { x: b.hx, y: b.hy }, ok = p => dist(p, home) < DIG.far && dist(p, b) > 110, any = l => l[Math.random() * l.length | 0], lit = lamps(G).filter(d => awake(d) && ok(d)); if (lit.length) { const d = any(lit); return { x: d.x, y: d.y, lamp: 1 }; }
    const n = any(G.nodes.filter(m => m.id && m.g >= 1 && ok(m))); return n && { x: n.x, y: n.y };
  }
  function up(G, b) { Object.assign(b, { dig: 0, rise: 0, ear: 0, to: null, wind: 0, aim: null, dive: b.hp < b.max * 0.5 ? DIG.angry : DIG.every }); }
  function dazzle(G, b) { Object.assign(b, { slamT: 0, open: DIG.open, hold: DIG.open }); (G.glows || (G.glows = [])).push({ zone: G.zone, x: b.x, y: b.y, r: 200, t: DIG.open + 0.5 }); G.fx.push({ k: 'slam', x: b.x, y: b.y, r: 130, t: 0.6, col: '#ffe0f6' }); say(G, 'The light dazzles her! Strike now!'); }
  hooks.step.push((G, dt) => { for (const b of G.beasts) if (b.k === 'queen' && b.open > 0) b.open = b.hold > 0 ? b.open - dt : 0; });
  hooks.move.push((G, b, dt) => {
    if (b.k !== 'queen') return false;
    if (!(b.dig > 0)) {
      if (!(b.hp < b.max * 0.985 && G.nodes.some(n => n.id && dist(n, b) < 420)) || b.wind > 0) return false;
      if (b.dive === undefined) b.dive = DIG.first; if ((b.dive -= dt) > 0) return false;
      const to = spot(G, b); if (!to) { b.dive = 4; return false; }
      Object.assign(b, { dig: 1, ear: DIG.ear, to, rise: 0, wind: 0, aim: null, slamT: 0, burn: 0 }); G.fx.push({ k: 'slam', x: b.x, y: b.y, r: 120, t: 0.6, col: '#d8a8ff' });
      say(G, G.toldQueen ? 'She digs, and listens.' : 'She digs, and listens. Aim a power beside a lit lantern cap, to lure her into its light!'); G.toldQueen = 1; return true;
    }
    if (b.hp >= b.max || !b.to) { up(G, b); return false; } // your tree fell meanwhile
    if (b.rise) { // the rules' own warning circle runs, then she is through
      if (b.wind > 0) { b.to.shine = lamps(G).some(d => awake(d) && dist(d, b) < BRIGHT); return false; } // seen before her blow lands, which may break the branch that holds the lantern awake
      const { lamp, saved, noise } = b.to, shine = !lamp && b.to.shine;
      if (lamp) { if (!saved) for (const d of lamps(G)) if (dist(d, b.to) < 5) { d.out = DIG.out; say(G, 'She has smothered a lantern cap. It will wake again by itself.'); } }
      up(G, b); if (shine) { dazzle(G, b); return true; } if (noise) say(G, 'She came up in the dark. Only a lantern cap can dazzle her.'); return false;
    }
    if (b.ear > 0) { b.ear -= dt; return true; }
    const d = dist(b, b.to), v = DIG.speed * (b.slow > 0 ? 0.6 : 1) * dt;
    if (d > v + 1) { b.x += (b.to.x - b.x) * v / d; b.y += (b.to.y - b.y) * v / d; return true; }
    b.rise = 1; b.wind = DIG.warn; b.aim = { x: b.to.x, y: b.to.y, r: DIG.r, t: DIG.warn }; return true;
  });
  hooks.cast.push((G, id, x, y, r) => {
    if (Sim.POWERS[id].self || id === 'rain' && !Sim.aims(G, id)) return;
    for (const b of G.beasts) if (b.k === 'queen' && b.dig > 0 && b.to) {
      if (b.rise) { if (id === 'snare' && !(b.wind > 0)) b.to.saved = 1; continue; }
      if (dist(b, { x, y }) > DIG.hear) continue; if (!b.to.noise) say(G, 'She heard that. The ground is moving toward the sound.'); b.to = { x, y, noise: 1 }; b.ear = Math.min(b.ear, 0.3);
    }
  });
  // under the ground hardly anything reaches her; dazzled, everything does. And a glow left by the Lantern crown, or the light round a tree this one has joined, shows where to strike
  const hide = World.hide; World.hide = (G, b) => (b.k !== 'queen' ? hide(G, b) : b.dig > 0 ? 0.1 : b.open > 0 ? 2 : 1) * (G.glows && G.glows.some(g => g.own && dist(g, b) < g.r) ? 1.25 : 1) * (Sim.joined(G, 'under') && dist(b, TRUNK) < 500 ? 1.1 : 1);

  // ---------- what she leaves, and what this zone's tree brings to the World Tree ----------
  Traits.TRAITS.under = { name: 'Lantern crown', elem: 'dark', text: 'Every power you aim leaves a glow for 7 seconds. Whatever strikes a beast inside it does a quarter more harm.' };
  World.TREES.under = { kinds: ['gloom', 'angler', 'gnaw'], long: 60, name: 'Deep light', gift: 'Beasts near your trunk take a tenth more harm from everything.', say: 'The tree in the cavern grows up toward the noise.' };

  // ---------- its part of the story (the facts are in README.md, "What happened") ----------
  const YOU = '', SHE = 'The Blind Queen', { MOMENTS, SCENES, CUES, PLACE } = Story;
  const mine = {
    lines: [[SHE, 'Put that out. It hums.'], [YOU, 'My light? You can hear it?'], [SHE, 'I hear everything. We dug this hall, my moles and I, around the roots of a very great tree. I knew every one of them by its creak.'], [SHE, 'Then I heard chewing. I called up to the tree. It said it felt nothing. It was busy growing.'], [SHE, 'So the Old Hunger ate it from the roots up, and all it left down here was the hole.'], [SHE, 'My moles went away. It was quiet for so long. Then the voice asked if I was hungry, and I said yes, to keep somebody talking.'], [SHE, 'Now I put out every light, because things in the dark call out to each other. What did you bring one down here for?']],
    again: [[SHE, 'I know that hum. Another tree brought it down here once.'], [YOU, 'That was my parent. It said you were a good listener.'], [SHE, 'I had some peace after that. Then the voice asked again if I was hungry, and I had missed being asked things.'], [SHE, 'I dug this hall around the roots of a very great tree. The Old Hunger ate it from the roots up. I heard every bite, and the tree would not listen.'], [SHE, 'So I put out lights, to hear who calls out. What did you bring yours down here for?']],
    ask: { shelter: ['To leave on, so that your moles can find the way home.', 'kin', [SHE, 'They cannot see it either. But they will hear it. Leave it on.']], reach: ['To see how far up that hole goes.', 'bite', [SHE, 'All the way. I have felt rain come down it. I never told anyone.']], listen: ['I can put it out, and we could just talk.', 'crystal', [SHE, 'Yes. Sit there. Start with the weather. I have missed so much weather.']] }
  };
  // before the last evolution, so your answers are listed in the order of the journey
  const late = ['evolve3', 'eve'].map(id => [id, MOMENTS[id]]); for (const [id] of late) delete MOMENTS[id]; MOMENTS.under = mine; for (const [id, m] of late) MOMENTS[id] = m;
  SCENES['to under'] = { lines: [[YOU, 'Small again. Dark, too. I appear to be the only lamp.'], [YOU, 'I am growing out of an old root, or what is left of one. One of the seven trees stood on top of this cavern. It was eaten from the roots up.'], [YOU, 'There are mushrooms down here that might light up, if somebody woke them. And something very large is holding its breath to listen.']] };
  Object.assign(CUES, { queen: [2, ['Something large is listening to me. I am trying to grow quietly.']], newt: [2, ['It has a small lamp on its head. So I am not the only one.']], lamp: [1, ['I touched it, and it lit up. I am choosing to feel flattered.', 'Another lantern. The dark took a step back.'], ['The lantern woke, and three others asked it who was there.']] });
  PLACE.under = ['There are eyes out there. I am counting them in pairs, and hoping.', 'I keep growing upward out of habit. There is a ceiling.', 'Something dripped on me. It has been on its way down for a hundred years.'];

  Sim.Under = { shows, eyes, LIGHT, BRIGHT, DIG, dark, awake, lamps, lights, litAt, chart, glimpses };
})(typeof module !== 'undefined' ? require('./sim.js') : Sim);
