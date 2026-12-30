// Rivals: an ordinary beast that gets away from you, or fells you, comes back stronger with a name.
// Waiting rivals live in G.rivals[zone]. Their wait only counts down while you play that zone,
// so time away never makes anything stronger.
(Sim => {
  const { BEASTS, TRUNK, ZONES, RES, dist } = Sim;
  const MAX_RANK = 3, MAX_HIDDEN = 2, WAIT = 75, FLEE_AT = 0.35, FLEE_FOR = 3.5, BROKEN = 3;
  const NAMES = ['Scar', 'Bramblejaw', 'Old Notch', 'Sootback', 'Thistle', 'Grimtooth', 'Burr', 'Splinter', 'Mossfang', 'Rook', 'Cracklehorn', 'Nettle'];
  const TITLES = ['', 'the Returned', 'the Relentless', 'the Dread'];

  const hidden = G => (G.rivals || (G.rivals = {}))[G.zone] || (G.rivals[G.zone] = []);
  const fullName = r => `${r.name} ${TITLES[r.rank]}`;
  const bounty = (G, b) => {
    const r = b.rival.rank, drop = BEASTS[b.k].drop;
    return { amber: 5 + 5 * r, honey: r, crystal: drop, n: drop ? 1 + r : 0, xp: BEASTS[b.k].xp * (1 + 2 * r) };
  };
  // can this beast still become (or remain) a rival
  const eligible = (G, b) => !BEASTS[b.k].boss && (b.rival || hidden(G).length + G.beasts.filter(o => o.rival && !o.gone && o !== b).length < MAX_HIDDEN);

  // the beast leaves the map, and will be back one rank higher
  function leave(G, b, how) {
    const old = b.rival, taken = hidden(G).map(r => r.name).concat(G.beasts.filter(o => o.rival).map(o => o.rival.name));
    const free = NAMES.filter(n => !taken.includes(n));
    const r = { k: b.k, name: old ? old.name : free[Math.random() * free.length | 0], rank: Math.min(MAX_RANK, old ? old.rank + 1 : 1), hx: b.hx, hy: b.hy, wait: WAIT };
    hidden(G).push(r);
    b.gone = true;
    G.events.push(['say', how === 'fell' ? `The ${BEASTS[b.k].name.toLowerCase()} that felled you will remember it. Call it ${r.name}.` : `${old ? fullName(old) : `A ${BEASTS[b.k].name.toLowerCase()}`} got away. ${old ? 'It' : `${r.name}`} will be back, stronger.`]);
  }

  // back from the dark: from the nearest living den, or from where it first lived
  function comeBack(G, r) {
    const den = G.lairs.filter(l => !l.dead && l.k === r.k).sort((a, b) => dist(a, TRUNK) - dist(b, TRUNK))[0];
    let at = den || { x: r.hx, y: r.hy };
    const d = dist(at, TRUNK);
    if (d < 450) { const ux = d ? (at.x - TRUNK.x) / d : 0, uy = d ? (at.y - TRUNK.y) / d : -1; at = { x: Math.max(40, Math.min(Sim.W - 40, TRUNK.x + ux * 450)), y: Math.max(40, Math.min(Sim.H - 40, TRUNK.y + uy * 450)) }; }
    const b = Sim.guard(G, r.k, at), hp = 1.7 + 0.6 * (r.rank - 1);
    b.hp = b.max = b.max * hp; b.dmg *= 1.25 + 0.15 * (r.rank - 1); b.raid = true;
    b.rival = { name: r.name, rank: r.rank };
    G.events.push(['say', `${fullName(r)}, a ${BEASTS[r.k].name.toLowerCase()} you have met before, is hunting you.`]);
    return b;
  }

  Sim.hooks.step.push((G, dt) => {
    const list = hidden(G);
    for (const r of list) r.wait -= dt;
    // one rival at large at a time, and none while your trunk is still bare
    if (G.nodes.length < 2 || G.beasts.some(b => b.rival && !b.gone)) return;
    const i = list.findIndex(r => r.wait <= 0);
    if (i >= 0) comeBack(G, list.splice(i, 1)[0]);
  });

  // a badly hurt beast may turn and run. Returns true while it is running.
  Sim.hooks.move.push((G, b, dt) => {
    if (!(b.flee > 0)) {
      if (b.wave || BEASTS[b.k].boss) return false;
      const greedy = (b.broke || 0) >= BROKEN, hurt = b.hp < b.max * FLEE_AT;
      if (!greedy && !hurt) return false;
      if (b.tried || !eligible(G, b)) return false;
      b.tried = true;
      if (!greedy && Math.random() > (b.rival ? 0.6 : 0.3)) return false;
      b.flee = FLEE_FOR;
      G.events.push(['say', `${b.rival ? fullName(b.rival) : `A ${BEASTS[b.k].name.toLowerCase()}`} is running! Stop it, or it comes back stronger.`]);
    }
    let from = TRUNK, best = 1e9;
    for (const n of G.nodes) { const d = dist(n, b); if (d < best) { best = d; from = n; } }
    const d = dist(b, from) || 1, v = BEASTS[b.k].speed * 1.3 * (b.slow > 0 ? 0.5 : 1) * dt;
    b.x = Math.max(10, Math.min(Sim.W - 10, b.x + (b.x - from.x) / d * v));
    b.y = Math.max(10, Math.min(Sim.H - 10, b.y + (b.y - from.y) / d * v));
    if ((b.flee -= dt) <= 0) leave(G, b, 'fled');
    return true;
  });

  Sim.hooks.bite.push((G, b) => { b.bitAt = G.t; });
  Sim.hooks.broke.push((G, b) => { if (!BEASTS[b.k].boss) b.broke = (b.broke || 0) + 1; });

  // the last beast to bite your trunk walks away with the win
  Sim.hooks.fall.push(G => {
    for (const b of G.beasts) { b.broke = 0; b.flee = 0; b.tried = false; }
    const b = G.beasts.filter(o => !o.gone && !BEASTS[o.k].boss && G.t - o.bitAt < 1 && dist(o, TRUNK) < 90).sort((x, y) => (!!y.rival - !!x.rival) || y.max - x.max)[0];
    if (b && eligible(G, b)) leave(G, b, 'fell');
    G.beasts = G.beasts.filter(o => !o.gone);
  });

  Sim.hooks.kill.push((G, b) => {
    if (!b.rival) return;
    const w = bounty(G, b);
    Sim.Siege.earn(G, w.amber); G.res.honey += w.honey; if (w.n) G.res[w.crystal] += w.n;
    Sim.gain(G, w.xp);
    G.events.push(['say', `${fullName(b.rival)} is beaten. +${w.amber} amber, +${w.honey} honeycomb${w.n ? `, +${w.n} ${RES[w.crystal].toLowerCase()}s` : ''}.`]);
    G.fx.push({ k: 'level', x: b.x, y: b.y, r: 110, t: 1 });
  });

  Sim.Rivals = { MAX_RANK, WAIT, fullName, hidden, comeBack, leave };
})(typeof module !== 'undefined' ? require('./sim.js') : Sim);
