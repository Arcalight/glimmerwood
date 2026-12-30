// Boss traits: each great beast leaves one ability you can graft onto your tree. There are only a few
// slots. Filling an empty one is free; replacing a graft costs amber and honeycomb.
// What you own comes from which zones you have won, so bosses beaten before this existed still count.
(Sim => {
  const { TRUNK, ZONES, BEASTS, dist } = Sim;
  const SLOTS = 2, SWAP_COST = { amber: 15, honey: 2 };
  // keyed by the zone whose boss leaves it
  const TRAITS = {
    glimmer: { name: 'Cinder antler', elem: 'fire', text: 'Beasts that bite your tree catch fire, and your branches cannot be set alight.' },
    rime: { name: 'Wyrm rime', elem: 'frost', text: 'A beast that bites your tree freezes for a moment, and your branches cannot be frozen.' },
    mire: { name: 'Drowned crown', elem: 'tide', text: 'Each beast you slay gives back sap and mends your trunk, and nothing can drain your sap.' },
    crag: { name: 'Storm quill', elem: 'storm', text: 'Every power you use also calls lightning on up to three beasts where it lands.' }
  };
  const owned = G => Object.keys(TRAITS).filter(id => Sim.wonIn(G, id));
  const grafts = G => G.grafts || (G.grafts = []);
  const has = (G, id) => grafts(G).includes(id);
  // put a trait in a slot. slot is only needed when every slot is full.
  function graft(G, id, slot) {
    const g = grafts(G);
    if (!TRAITS[id] || !Sim.wonIn(G, id) || has(G, id)) return false;
    if (g.length < SLOTS) { g.push(id); return true; }
    if (!(slot >= 0 && slot < SLOTS) || !Sim.canAfford(G, SWAP_COST)) return false;
    G.res.amber -= SWAP_COST.amber; G.res.honey -= SWAP_COST.honey; g[slot] = id;
    return true;
  }

  Sim.hooks.bite.push((G, b) => {
    if (has(G, 'glimmer')) b.burn = Math.max(b.burn, 3);
    if (has(G, 'rime') && !BEASTS[b.k].boss && !(b.chilled > G.t)) { b.chilled = G.t + 8; b.hold = Math.max(b.hold, 1.5); }
  });
  // the guards against fire, ice and draining
  Sim.hooks.step.push(G => {
    const fire = has(G, 'glimmer'), frost = has(G, 'rime');
    if (fire || frost) for (const n of G.nodes) { if (fire) n.burn = 0; if (frost) { n.ice = 0; n.chill = 0; } }
  });
  Sim.hooks.drain.push(G => has(G, 'mire'));
  Sim.hooks.kill.push(G => {
    if (!has(G, 'mire')) return;
    G.sap = Math.min(Sim.sapMax(G), G.sap + 5);
    G.hp = Math.min(Sim.maxHp(G), G.hp + Sim.maxHp(G) * 0.04);
  });
  Sim.hooks.cast.push((G, id, x, y, r) => {
    if (!has(G, 'crag')) return;
    const at = Sim.POWERS[id].self ? TRUNK : { x, y };
    G.beasts.filter(b => !b.gone && dist(b, at) <= Math.max(r, 90) + 60).slice(0, 3).forEach(b => {
      G.fx.push({ k: 'bolt', x: b.x, y: b.y - 260, x2: b.x, y2: b.y, t: 0.3 });
      Sim.hurt(G, b, 30 + 6 * G.lvl, true);
    });
  });

  Sim.Traits = { TRAITS, SLOTS, SWAP_COST, owned, grafts, has, graft };
})(typeof module !== 'undefined' ? require('./sim.js') : Sim);
