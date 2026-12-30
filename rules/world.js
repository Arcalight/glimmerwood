// The World Tree: the ending, and what comes after it. 3D version only. Load after jobs.js, before audio.js.
//  G.world   { trees, boons, won, n0 }  once the first tree has joined, kept for good
//  G.finale  { phase, zone, p, ... }    only while the ending is under way: rest, stand, lull, boss
//  G.cycle, G.heir, G.others            a later cycle's sapling: which cycle, the power it was given, and your other trees, whole
// Everything here waits for the player: nothing begins, and nothing is lost, while the game is shut.
(Sim => {
  const { TRUNK, ZONES, BEASTS, CHOICES, Siege, hooks, dist } = Sim, NEED = 2, TOP = 16, WORLD_TOP = 30, BOON_MAX = 10;
  BEASTS.hunger = { boss: true, name: 'The Old Hunger', elem: 'fire', hp: 60000, dmg: 60, speed: 30, r: 62, col: '#d8b0ff', xp: 400 };
  BEASTS.maw = { name: 'Hunger root', hp: 100, dmg: 0, speed: 0, r: 22, col: '#ff5a8a', xp: 12 };
  // what each zone's tree brings into the World Tree, and which beasts follow its root home
  const TREES = {
    glimmer: { kinds: ['gnaw', 'cinder', 'snap'], long: 50, name: 'First roots', gift: 'Branches are a third tougher and thorns strike harder.', say: 'Your oldest roots wake.' },
    mire: { kinds: ['leech', 'snap', 'heron'], long: 60, name: 'Deep water', gift: 'Sap runs much faster, and your trunk mends itself.', say: 'The tree in the mire lets go of its mud.' },
    rime: { kinds: ['wolf', 'gnaw', 'elk'], long: 60, name: 'Winter’s hush', gift: 'Beasts near your trunk move a quarter slower.', say: 'The tree in the ice bends toward you.' },
    crag: { kinds: ['drake', 'ram', 'cinder'], long: 60, name: 'Voice of the sky', gift: 'Lightning falls on beasts anywhere near you, by itself.', say: 'The tree on the crag leans into the wind.' }
  };
  const BOONS = [['crown', 'Crown of light', 'Worldlight hits harder and returns 3% sooner.'], ['ring', 'Ring wood', 'Your trunk holds 90 more, and branches 6%.'], ['roots', 'Many roots', 'Thorns hit 5% harder.']];
  const TEXT = {
    stonebark: 'Your whole tree shrugs off most harm for a while.', starfall: 'One heavy strike from the sky.', plant: 'Turn a branch end into a second trunk that fights.',
    bloom: 'Fire bursts from the ground and keeps burning.', rain: 'Mends your trunk, wherever it falls, and the branches under it, and slows beasts there. It falls on your trunk at first. Once crystals bring your body to its second form, you choose where.', blizzard: 'Freezes a wide ring of beasts.', lightning: 'Strikes many beasts at once.', light: 'Light runs out along every branch you have grown. It mends them all and harms the beasts beside them.'
  };
  const SIDES = Object.keys(Siege.SIDES), harm = G => Sim.thornDamage(G), say = (G, t) => G.events.push(['say', t]);

  // ---------- who may begin ----------
  const home = G => Sim.stateOf(G, 'glimmer');
  const won = G => CHOICES.filter(id => Sim.wonIn(G, id));
  // the last evolution, your first wood, and any two zones beyond it
  const open = G => !(G.world && G.world.won) && Sim.wonIn(G, 'glimmer') && won(G).length >= NEED;
  const ready = G => open(G) && G.stage >= 3;
  const has = G => !!(G.world && G.world.won);
  const busy = G => !!G.finale && G.finale.phase !== 'rest';
  const cap = G => (has(G) ? WORLD_TOP : TOP + (G.world ? G.world.trees.length : 0));
  const left = G => won(G).filter(id => !G.world || !G.world.trees.includes(id));
  // trees still to be called before the last beast comes. A fourth one is not called: it comes when it is needed
  const toCall = G => (G.world ? Math.max(0, NEED + 1 - G.world.trees.length) : NEED + 1);

  // a zone won after the ending can still send its tree
  const late = G => has(G) && left(G).length > 0;

  function clear(G) { G.beasts = G.beasts.filter(b => !b.wave && !b.raid); G.siege = Object.assign(G.siege, { phase: 'calm', t: 100, from: [], left: 0 }); }
  // call one tree home. The first is always the wood you stand in
  function call(G, id) {
    if (G.zone !== 'glimmer' || busy(G) || Sim.Threats.here(G) || !late(G) && !(ready(G) && toCall(G))) return false;
    if (!G.world) id = 'glimmer'; else if (!left(G).includes(id)) return false;
    if (G.lvl < TOP) { G.points += TOP - G.lvl; G.lvl = TOP; G.xp = 0; G.best = Math.max(G.best || 1, TOP); G.hp = Sim.maxHp(G); } // the others' strength flows in
    clear(G); const kept = G.finale && G.finale.kept && G.finale.kept.zone === id ? G.finale.kept.p : 0;
    G.finale = { phase: 'stand', zone: id, p: kept, tries: (G.finale && G.finale.tries) || 0, t: 0, spawn: 3, n: 0, order: SIDES.slice().sort(() => Math.random() - 0.5) };
    return true;
  }
  // one beast of the last stand, from any zone whose tree is coming or has come
  function come(G, id, hard = 1) {
    if (G.beasts.filter(b => b.wave).length >= 42) return;
    const f = G.finale, side = f.order[f.n % 8], T = TREES[id], k = T.kinds[Math.random() * T.kinds.length | 0], q = BEASTS[k], at = Siege.entry(G, side, Sim.W, Sim.H, TRUNK), step = G.world ? G.world.trees.length : 0;
    const m = (7 + 2 * step) * Math.sqrt(harm(G) / 130) * hard * Sim.force(G) * 0.9 ** Math.min(4, f.tries || 0), hp = q.hp * m * Sim.vigor(G);
    G.beasts.push({ k, x: at.x, y: at.y, hx: TRUNK.x, hy: TRUNK.y, hp, max: hp, dmg: q.dmg * (1 + 0.7 * m), slow: 0, burn: 0, hold: 0, hit: 0, raid: true, wave: true, trait: Siege.traitFor(9, f.n) }); f.n++;
  }
  const trunkBitten = G => G.beasts.some(b => b.wave && !b.gone && !b.under && !(b.hold > 0) && !b.fixed && dist(b, TRUNK) < BEASTS[b.k].r + 46);

  function stand(G, f, dt) {
    f.t += dt; f.bitten = trunkBitten(G); const T = TREES[f.zone];
    f.p = Math.min(1, f.p + dt / T.long * (f.bitten ? 0.3 : 1));
    if ((f.spawn -= dt) <= 0) { f.spawn = (1.05 - 0.45 * f.p) * (0.8 + Math.random() * 0.4); const from = G.world && Math.random() < 0.35 ? G.world.trees[Math.random() * G.world.trees.length | 0] : f.zone; come(G, from); }
    if (f.p >= 1) join(G, f.zone);
  }
  function grow(G, id) {
    const w = G.world || (G.world = { trees: [], boons: {}, won: false }); w.trees.push(id);
    if (G.lvl < cap(G)) { G.lvl++; G.points++; G.best = Math.max(G.best || 1, G.lvl); G.xp = 0; }
    G.hp = Sim.maxHp(G); G.sap = Sim.sapMax(G); for (const n of G.nodes) { n.hp = Sim.nodeMax(G, n); n.ice = 0; n.burn = 0; } for (const k in G.allies) { G.allies[k].hp = Sim.allyMax(G, k); G.allies[k].down = 0; }
  }
  // a tree arrives: your wood swells, and the light takes every beast still standing
  function join(G, id) {
    grow(G, id); seeAll(G); G.fx.push({ k: 'level', x: TRUNK.x, y: TRUNK.y, r: 700, t: 1.4 });
    for (const b of G.beasts.slice()) if (b.wave) Sim.hurt(G, b, b.hp * 9 + 1);
    Siege.earn(G, 15); G.finale = has(G) ? null : toCall(G) ? { phase: 'rest' } : { phase: 'lull', t: 25, order: SIDES.slice().sort(() => Math.random() - 0.5), n: 0 };
    G.events.push(['joined', id]);
  }
  // your crown is high enough now to see the whole wood
  function seeAll(G) { G.seen.fill(1); G.seenCount = G.seen.length; for (const o of [...G.deposits, ...G.lairs, ...G.finds]) o.found = true; }

  // ---------- the last beast ----------
  const SHARE = [1, 0.66, 0.33];
  const beast = G => G.beasts.find(b => b.k === 'hunger' && !b.gone), maws = G => G.beasts.filter(b => b.k === 'maw' && !b.gone);
  function wake(G) {
    if (!G.finale || busy(G) && G.finale.phase !== 'lull' || toCall(G) || G.zone !== 'glimmer' || Sim.Threats.here(G)) return false;
    clear(G); const f = G.finale, stage = f.stage || 1, a = Math.random() * 6.283, max = 1100 * Math.sqrt(harm(G) * 130) * ({ spire: 1.4, grove: 0.75 }[G.type] || 1) * Sim.force(G);
    const b = { k: 'hunger', x: TRUNK.x + Math.cos(a) * 560, y: TRUNK.y + Math.sin(a) * 560, hx: TRUNK.x, hy: TRUNK.y, hp: max * SHARE[stage - 1], max, dmg: Sim.maxHp(G) * 0.032, slow: 0, burn: 0, hold: 0, hit: 0, raid: true, wave: true, stage, elem: 'fire', dive: 12, leap: 9 };
    G.finale = { phase: 'boss', stage, tries: f.tries || 0, t: 0, spawn: 8, order: f.order || SIDES.slice(), n: 0 }; floor(b); G.beasts.push(b); G.events.push(['wakes', stage]);
    return true;
  }
  const floor = b => { b.floor = b.stage < 3 ? b.max * SHARE[b.stage] : 0; };
  // it goes under, comes up somewhere else, and sends roots to drink beside your towers
  function dive(G, b) { Object.assign(b, { dig: 2.6, wind: 0, aim: null, slamT: 0, burn: 0, hold: 0, open: 0 }); G.fx.push({ k: 'slam', x: b.x, y: b.y, r: 150, t: 0.6 }); G.events.push(['dives']); }
  function rise(G, b) {
    const a = Math.atan2(b.y - TRUNK.y, b.x - TRUNK.x) + 1.7 + Math.random() * 1.6; b.x = TRUNK.x + Math.cos(a) * 400; b.y = TRUNK.y + Math.sin(a) * 400; b.dive = 27 - 3 * b.stage; G.fx.push({ k: 'slam', x: b.x, y: b.y, r: 190, t: 0.6 });
    const armed = G.nodes.filter(n => n.id && n.g >= 1 && !n.off && Siege.gunOf(n) && dist(n, TRUNK) < 620).sort(() => Math.random() - 0.5), spots = [];
    for (let i = 0; i < 80 && spots.length < b.stage + 1; i++) { const n = armed.length ? armed[i % armed.length] : TRUNK, t = Math.random() * 6.283, r = 75 + Math.random() * 45, p = { x: n.x + Math.cos(t) * r, y: n.y + Math.sin(t) * r }; if (dist(p, TRUNK) > 110 && spots.every(s => dist(s, p) > 130) && G.nodes.every(m => dist(m, p) > 40)) spots.push(p); }
    const hp = harm(G) * 20; for (const p of spots) { G.beasts.push({ k: 'maw', ...p, hx: p.x, hy: p.y, hp, max: hp, dmg: 0, slow: 0, burn: 0, hold: 0, hit: 0, wave: true, fixed: true }); G.fx.push({ k: 'pop', x: p.x, y: p.y, t: 0.5 }); }
    if (spots.length) say(G, 'Its roots are drinking from you, and nothing hurts it. Break them!');
  }
  function turn(G, b) { b.stage++; G.finale.stage = b.stage; floor(b); dive(G, b); G.events.push(['stage', b.stage]); if (b.stage === 3) for (const id of left(G)) help(G, b, id); }
  // a fourth tree was never called. It comes anyway, when it is needed most
  function help(G, b, id) { grow(G, id); b.floor = 0; b.hp -= b.max * 0.07; b.stun = 5; for (const o of G.beasts.slice()) if (o.wave && !BEASTS[o.k].boss) Sim.hurt(G, o, o.hp * 9 + 1); G.cool = {}; G.fx.push({ k: 'level', x: TRUNK.x, y: TRUNK.y, r: 700, t: 1.4 }); G.events.push(['joined', id, 'help']); }
  // it throws itself at your trunk
  const LEAP = { warn: 3.4, r: 190, harm: 0.3 };
  function lands(G, b) { G.hp -= Sim.maxHp(G) * LEAP.harm * (G.bark > 0 ? 0.3 : 1); const a = Math.atan2(b.y - TRUNK.y, b.x - TRUNK.x); b.x = TRUNK.x + Math.cos(a) * 130; b.y = TRUNK.y + Math.sin(a) * 130; }
  function fight(G, f, dt) {
    f.t += dt; const b = beast(G); if (!b) { G.finale = { phase: 'rest', stage: f.stage }; return; } const roots = maws(G);
    if (b.stage < 3 && b.hp <= b.floor + 1) { turn(G, b); return; }
    if ((f.spawn -= dt) <= 0) { f.spawn = [0, 5, 4, 3.2][b.stage] * (0.8 + Math.random() * 0.4); come(G, G.world.trees[Math.random() * G.world.trees.length | 0], 0.8); }
    if (b.dig > 0) { if ((b.dig -= dt) <= 0) { b.dig = 0; rise(G, b); if (b.stun) { b.hold = b.stun; b.stun = 0; } } return; }
    if (roots.length) { b.fed = true; b.hp = Math.min(b.max * SHARE[b.stage - 1], b.hp + b.max * 0.0016 * roots.length * dt); if (!hooks.drain.reduce((any, fn) => fn(G) || any, false)) G.sap = Math.max(0, G.sap - 1.5 * roots.length * dt); }
    else if (b.fed) { b.fed = false; b.open = 7; b.hold = 7; b.wind = 0; b.aim = null; say(G, 'Its roots are broken. It is wide open: strike now!'); }
    if (b.open > 0) { b.open -= dt; return; }
    if (b.stage > 1 && !roots.length && !(b.wind > 0) && (b.dive -= dt) <= 0) { dive(G, b); return; }
    if (b.stage > 2 && !(b.wind > 0) && !(b.hold > 0) && (b.leap -= dt) <= 0) { b.leap = 17; b.wind = LEAP.warn; b.slamT = 0; b.aim = { x: TRUNK.x, y: TRUNK.y, r: LEAP.r, trunk: true, t: LEAP.warn }; G.events.push(['leaps']); }
  }
  // how much harm gets through: little while its roots drink, double while it is open
  const hide = (G, b) => (b.k !== 'hunger' ? 1 : b.open > 0 ? 2 : b.dig > 0 ? 0 : maws(G).length ? 0.12 : 1);
  const element = (G, b) => { const all = ['fire', ...G.world.trees.map(id => BEASTS[ZONES[id].boss].elem).filter(e => e !== 'fire')]; return all[(all.indexOf(b.elem) + 1) % all.length]; };

  // the trunk gave way during the ending: beasts scatter, and you begin this part again when you like, a little easier each time
  function fellBack(G) {
    const f = G.finale, b = beast(G); G.falls++; G.hp = Sim.maxHp(G); G.sap = Sim.sapMax(G); for (const r in G.res) G.res[r] -= Math.floor(G.res[r] * 0.1); for (const n of G.nodes) { n.ice = 0; n.burn = 0; }
    clear(G); if (has(G)) { G.finale = null; G.events.push(['fellback', 'late']); return; } const tries = (f.tries || 0) + 1; G.finale = b ? { phase: 'rest', tries, stage: b.stage } : { phase: 'rest', tries, kept: { zone: f.zone, p: f.p * 0.5 } }; G.events.push(['fellback', b ? 'boss' : 'stand']);
  }

  hooks.step.push((G, dt) => {
    const f = G.finale; if (G.world) gifts(G, dt); if (!f || G.zone !== 'glimmer') return;
    if (f.phase === 'stand') stand(G, f, dt); else if (f.phase === 'boss') fight(G, f, dt); else if (f.phase === 'lull' && (f.t -= dt) <= 0) wake(G);
  });
  hooks.move.push((G, b) => b.k === 'maw' || b.k === 'hunger' && b.dig > 0);
  hooks.kill.push((G, b) => {
    if (b.k !== 'hunger') return; const w = G.world; w.won = true; w.n0 = G.siege.n; G.finale = null; grow1(G);
    for (const o of G.beasts) if (o.wave && o !== b) { o.gone = true; G.fx.push({ k: 'pop', x: o.x, y: o.y, t: 0.5 }); } Siege.earn(G, 60); G.res.honey += 6; for (const c of ['ember', 'tide', 'frost', 'storm']) G.res[c] += 5; Object.assign(G.siege, { phase: 'calm', t: 140 }); G.events.push(['worldwon']);
  });
  const grow1 = G => { if (G.lvl < cap(G)) { G.lvl++; G.points++; G.best = Math.max(G.best || 1, G.lvl); } G.xp = 0; G.hp = Sim.maxHp(G); };
  function gifts(G, dt) {
    if (Sim.joined(G, 'mire')) G.hp = Math.min(Sim.maxHp(G), G.hp + Sim.maxHp(G) * 0.007 * dt);
    if (Sim.joined(G, 'crag') && (G.world.sky = (G.world.sky || 0) - dt) <= 0) { G.world.sky = 3.2; const near = G.beasts.filter(b => !b.gone && !b.under && (b.wave || Sim.isSeen(G, b)) && dist(b, TRUNK) < 640).sort((a, b) => dist(a, TRUNK) - dist(b, TRUNK)).slice(0, 3); for (const b of near) { G.fx.push({ k: 'bolt', x: b.x, y: b.y - 260, x2: b.x, y2: b.y, t: 0.3 }); Sim.hurt(G, b, harm(G) * 1.1, true); } }
  }

  // ---------- afterward ----------
  // waves bring beasts of every tree that joined, and slowly outgrow the one before
  const kinds = G => (has(G) && G.zone === 'glimmer' ? [...new Set([...(TREES[G.zone].kinds), ...G.world.trees.flatMap(id => TREES[id].kinds)])] : null);
  const tide = G => (has(G) && G.zone === 'glimmer' ? 1.15 + 0.04 * Math.min(40, Math.max(0, G.siege.n - (G.world.n0 || 0))) : 1);
  function takeBoon(G, id) { if (!G.world || G.points < 1 || Sim.grown3(G, id) >= BOON_MAX || !BOONS.some(b => b[0] === id)) return false; G.points--; G.world.boons[id] = Sim.grown3(G, id) + 1; if (id === 'ring') G.hp += 90; return true; }
  // the powers a sapling could be given
  const seeds = G => (has(G) ? Sim.powers(G).filter(k => k !== 'burst' && k !== 'snare') : []);
  // a new sapling, with every other tree kept whole beside it. The caller has laid out its valley (valley.js)
  const apart = G => { const { others, ...self } = G; return [self, others || []]; };
  function sow(G, power) { if (!seeds(G).includes(power) || busy(G)) return null; const [self, rest] = apart(G), N = Sim.fresh({ cycle: (G.cycle || 0) + 1, heir: power }); N.others = [...rest, self]; return N; }
  // go to another of your trees; the one you leave waits as it is
  function visit(G, i) { const [self, rest] = apart(G); if (!rest[i] || busy(G)) return null; const N = Sim.upgrade(rest[i]); N.others = [...rest.slice(0, i), ...rest.slice(i + 1), self]; N.at = Date.now(); N.events = []; N.fx = []; return N; }

  Sim.World = { NEED, TREES, BOONS, BOON_MAX, TEXT, LEAP, SHARE, open, ready, has, busy, cap, left, late, toCall, call, wake, beast, maws, hide, element, lands, fellBack, kinds, tide, takeBoon, seeds, sow, visit, home };
})(typeof module !== 'undefined' ? require('./sim.js') : Sim);
