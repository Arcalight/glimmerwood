// Threats to old zones: now and then a stronger attack gathers at a zone you have won and left. 3D version only. Load after world.js.
//  G.threat { t, rank, ease, last, told, now }   optional, and belongs to one tree. t: play time until the next one
//    now    { zone, phase, t, src, from, push, left, spawn, wait, i }   phase: called (you are elsewhere), ready (you came), fight
// Time only passes while you play. A zone you have won stays won, whatever happens here.
// While you defend, the zone's own wave counter (G.siege) is borrowed, so music, arrows, remarks and hunters all treat it as a wave.
(Sim => {
  const { TRUNK, ZONES, BEASTS, CHOICES, Siege, hooks, World } = Sim;
  const FIRST = 300, EVERY = [600, 840], ANSWER = 240, READY = 40, PUSHES = 3, GAP = 40, TOP = 5, SIDES = Object.keys(Siege.SIDES);
  const rnd = (a, b) => a + Math.random() * (b - a), tell = (G, what, more) => G.events.push(['threat', what, more]);

  const now = G => (G.threat && G.threat.now) || null;
  // the attack is on the zone you are standing in
  const here = G => { const w = now(G); return w && w.zone === G.zone && w.phase !== 'called' ? w : null; };
  const fighting = G => { const w = here(G); return !!w && w.phase === 'fight'; };
  const rank = (G, id) => (G.threat && G.threat.rank[id]) || 0, ease = (G, id) => (G.threat && G.threat.ease[id]) || 0;
  const open = G => ['glimmer', ...CHOICES].filter(id => id !== G.zone && G.away[id] && G.away[id].won);
  const kindsAt = (G, w) => [...new Set([...World.TREES[w.zone].kinds, ...(w.src && w.src !== w.zone ? World.TREES[w.src].kinds : [])])];
  // nothing new is asked of you, and no time is counted, in the middle of another fight
  const calm = G => !Siege.active(G) && !G.beasts.some(b => BEASTS[b.k].boss && !b.gone && b.hp < b.max);

  // what stands in a zone while you are away, and what it takes to hold without you
  const towers = (G, id) => Sim.stateOf(G, id).nodes.filter(n => n.id && n.g >= 1 && (n.post || (n.job && !n.off && Siege.JOBS[n.job].kind !== 'economy'))).length;
  const need = (G, id) => Math.max(4, 6 + 2 * rank(G, id) - ease(G, id));
  const holds = (G, id) => towers(G, id) >= need(G, id);
  const prize = (G, id) => { const r = rank(G, id); return { amber: 20 + 6 * r, honey: 3 + r, crystals: 3 + r, xp: 80 + 25 * r, point: r < TOP ? 1 : 0 }; };
  const alonePrize = (G, id) => 8 + 2 * rank(G, id);

  function call(G, id) {
    const T = G.threat; T.last = id; T.now = { zone: id, phase: 'called', t: ANSWER, src: G.zone }; tell(G, 'called', id);
  }
  function rest(G) { G.threat.now = null; G.threat.t = rnd(...EVERY); }
  // give the wave counter back, and clear the field
  function quiet(z) { z.beasts = z.beasts.filter(b => !b.wave); Object.assign(z.siege, { phase: 'calm', t: 100, from: [], left: 0, spawn: 0 }); }

  function arrive(G, w) {
    if (G.siege.phase === 'attack') G.siege.n--; // a wave you had left here comes again another time
    quiet(G); G.hp = Sim.maxHp(G); G.sap = Sim.sapMax(G);
    const from = SIDES.slice().sort(() => Math.random() - 0.5).slice(0, 4);
    Object.assign(w, { phase: 'ready', t: READY, answer: w.t, from: [[from[0]], [from[1]], [from[2], from[3]]], push: 0, i: 0 }); tell(G, 'arrived', w.zone);
  }
  // how strong its beasts are: a late wave of this zone, and more each time you have beaten one here
  const might = (G, w) => (1.8 + 0.26 * Math.max(0, G.lvl - 4)) * (1 + 0.02 * G.lvl) * (G.surge || 1) * World.tide(G) * (1.4 + 0.15 * rank(G, w.zone)) * 0.88 ** Math.min(3, ease(G, w.zone));
  const size = (G, w) => 9 + 2 * w.push + rank(G, w.zone) + Math.floor(G.lvl / 5);
  // branches broken in an attack you beat grow back, children always after their parents
  function regrow(G, wood) {
    const live = new Map(G.nodes.map(n => [n.id, n])), all = [], ids = new Set();
    for (const o of wood) { const n = live.get(o.id) || (ids.has(o.p) && { ...o, post: false, g: 1, burn: 0, ice: 0 }); if (n) { all.push(n); ids.add(n.id); } }
    for (const n of G.nodes) if (!ids.has(n.id)) { all.push(n); ids.add(n.id); }
    for (const n of all) if (!live.has(n.id)) n.hp = Sim.nodeMax(G, n); const n = all.length - G.nodes.length; G.nodes = all; return n;
  }
  function begin(G, w) { if (!w.wood) w.wood = JSON.parse(JSON.stringify(G.nodes)); w.phase = 'fight'; w.left = size(G, w); w.spawn = 0; w.wait = GAP; tell(G, 'push', w.push + 1); }
  function come(G, w, lead) {
    const own = World.TREES[w.zone].kinds, all = kindsAt(G, w), k = lead || Math.random() < 0.65 ? own[Math.random() * own.length | 0] : all[Math.random() * all.length | 0];
    const q = BEASTS[k], m = might(G, w), r = rank(G, w.zone), side = w.from[w.push], at = Siege.entry(G, side[w.i % side.length], Sim.W, Sim.H, TRUNK), hp = q.hp * m * Sim.vigor(G) * (lead ? 6 + r : 1);
    G.beasts.push({ k, x: at.x, y: at.y, hx: TRUNK.x, hy: TRUNK.y, hp, max: hp, dmg: q.dmg * (0.8 + 0.6 * m) * (lead ? 1.6 : 1), slow: 0, burn: 0, hold: 0, hit: 0, raid: true, wave: true, trait: lead ? ['chew', 'shell', 'spit'][r % 3] : Siege.traitFor(9, w.i), ...(lead && { lead: true }) }); w.i++;
  }
  function fight(G, w, dt) {
    if (w.left > 0) { if ((w.spawn -= dt) <= 0) { w.spawn = 0.95; w.left--; come(G, w, w.push === PUSHES - 1 && !w.left); } return; }
    const n = Siege.alive(G);
    if (w.push < PUSHES - 1) { w.wait -= dt; if (n <= 1 || w.wait <= 0) { w.push++; begin(G, w); } } else if (!n) win(G, w);
    // the last few do not hang back out of reach for ever: they come in
    else if ((w.wait -= dt) <= 0) for (const b of G.beasts) if (b.wave && (b.trait === 'spit' || b.trait === 'burrow')) { b.trait = null; b.under = false; }
  }
  function win(G, w) {
    const id = w.zone, P = prize(G, id), T = G.threat; quiet(G); rest(G); const back = regrow(G, w.wood || []);
    Siege.earn(G, P.amber); G.res.honey += P.honey; for (const c of ZONES[id].crystals) G.res[c] += P.crystals; G.points += P.point;
    T.rank[id] = Math.min(TOP, rank(G, id) + 1); T.ease[id] = 0; Sim.gain(G, P.xp); G.fx.push({ k: 'level', x: TRUNK.x, y: TRUNK.y, r: 260, t: 1.2 }); tell(G, 'won', { zone: id, src: w.src, back, ...P });
  }
  // the trunk gave way: they scatter. A tenth of what you carry is lost, and no branch that still stands
  function lost(G) {
    const w = here(G), id = w.zone; quiet(G); G.falls++; G.hp = Sim.maxHp(G); G.sap = Sim.sapMax(G); for (const r in G.res) G.res[r] -= Math.floor(G.res[r] * 0.1); for (const n of G.nodes) { n.ice = 0; n.burn = 0; }
    G.threat.ease[id] = ease(G, id) + 1; rest(G); tell(G, 'lost', { zone: id, src: w.src });
  }
  // nobody came: the towers there do what they can. At worst the outermost branches break
  function alone(G, w) {
    const id = w.zone, z = G.away[id];
    if (holds(G, id)) { const n = alonePrize(G, id); G.res.amber += n; rest(G); tell(G, 'held', { zone: id, amber: n }); return; }
    let gone = 0; const most = Math.min(8, Math.ceil((z.nodes.length - 1) / 4));
    while (gone < most) { const end = z.nodes.filter(n => n.id && !n.post && !z.nodes.some(m => m.p === n.id)).sort((a, b) => Sim.dist(b, TRUNK) - Sim.dist(a, TRUNK))[0]; if (!end) break; z.nodes = z.nodes.filter(n => n !== end); gone++; }
    G.threat.ease[id] = ease(G, id) + 1; rest(G); tell(G, 'broke', { zone: id, gone });
  }

  hooks.step.push((G, dt) => {
    if (World.busy(G)) return;
    let w = now(G);
    if (!w) {
      const list = open(G); if (!list.length) return; const T = G.threat || (G.threat = { t: FIRST, rank: {}, ease: {}, now: null });
      if (T.t > 0) { T.t -= dt; return; } // then it waits for a quiet moment, and for a new sprout to find its feet
      if (!calm(G) || G.siege.phase === 'calm' && Siege.ready(G) && G.siege.t < 20 || G.lvl < 4) return;
      const others = list.filter(id => id !== T.last), from = others.length ? others : list; call(G, from[Math.random() * from.length | 0]); return;
    }
    if (w.phase === 'called') { if (G.zone === w.zone) arrive(G, w); else { w.src = G.zone; if (calm(G) && (w.t -= dt) <= 0) alone(G, w); } return; }
    if (G.zone !== w.zone) { if (G.away[w.zone]) quiet(G.away[w.zone]); G.threat.now = { zone: w.zone, phase: 'called', t: Math.max(60, w.answer), src: G.zone }; return; } // you left before it began
    G.raidT = Math.max(G.raidT, 20);
    if (w.phase === 'ready') { if ((w.t -= dt) <= 0) begin(G, w); } else fight(G, w, dt);
    if (now(G) !== w) return;
    Object.assign(G.siege, w.phase === 'ready' ? { phase: 'warn', t: w.t + 9, from: w.from[0] } : { phase: 'attack', left: w.left + 1, spawn: 9, from: w.from[w.push] });
  });
  const start = G => { const w = here(G); if (!w || w.phase !== 'ready') return false; w.t = 0; return true; };

  Sim.Threats = { PUSHES, TOP, ANSWER, now, here, fighting, rank, open, kindsAt, towers, need, holds, prize, alonePrize, call, start, lost };
})(typeof module !== 'undefined' ? require('./sim.js') : Sim);
