// Waves that march on your trunk, and the jobs your branches can take to hold them off.
// State: G.siege (one per zone), node.job, and beast.wave. Time only passes while you play.
var Defense = (() => {
  // Only armed spots fight (and your trunk, and a Grove's new trunks). Creature jobs are a separate thing.
  // Each kind of job has its own spots, so a harvester never costs you a tower.
  const KINDS = { attack: 'Attack', defense: 'Defense', economy: 'Economy' };
  const JOBS = {
    dart: { kind: 'attack', name: 'Thorn tower', icon: '🏹', col: '#e8ffb0', text: 'Quick thorns at a beast nearby. Your all-round fighter. Shields turn most of its harm aside.' },
    watch: { kind: 'attack', name: 'Watchtower', icon: '👁', col: '#9fd8ff', text: 'Slow, very heavy shots from far off that punch through shields. Outranges spitters, sees farther, and warns you of waves sooner.' },
    pod: { kind: 'attack', name: 'Seed pod', icon: '💥', col: '#ffb36a', text: 'Lobs seeds that burst, hurting every beast close together. Best against packs, weak against one big beast.' },
    thorn: { kind: 'defense', name: 'Thorn trap', icon: '🌵', col: '#ff8f7a', text: 'Beasts in its ring are slowed, cut and now and then held. The only thing that drags burrowers up. Tough, but does not shoot.' },
    harvest: { kind: 'economy', name: 'Harvester', icon: '🧺', col: '#ffd76a', text: 'Gathers from farther and much faster, and brings in extra amber after a wave. It does not fight.' }
  };
  // range is added to thorn reach, dmg multiplies thorn damage, every is volleys per shot
  const GUNS = {
    trunk: { range: 0, dmg: 1, every: 1 }, post: { range: 30, dmg: 1.25, every: 1 },
    dart: { range: 10, dmg: 1.6, every: 1 }, watch: { range: 150, dmg: 3.4, every: 2, pierce: true }, pod: { range: 20, dmg: 1, every: 2, splash: 75 }
  };
  const gunOf = n => !n.id ? GUNS.trunk : n.post ? GUNS.post : (!n.off && !(n.wet && n.job !== 'watch') && GUNS[n.job]) || null; // 3D version only: wet is a branch point under the sea (shore.js), where only watchtowers stand clear
  // the answers beasts have learned. wave: first wave that brings it
  const TRAITS = {
    chew: { name: 'Chewer', icon: '🦷', wave: 2, warn: 'Chewers go for your towers and bite through branches fast.' },
    shell: { name: 'Shielded', icon: '🛡', wave: 3, warn: 'Shielded beasts shrug off thorn towers and seed pods. Use a watchtower, traps or powers.' },
    burrow: { name: 'Burrower', icon: '⛰', wave: 4, warn: 'Burrowers tunnel past your towers. A thorn trap drags them up.' },
    spit: { name: 'Spitter', icon: '☠', wave: 5, warn: 'Spitters attack from outside thorn tower reach. Use watchtowers or powers.' }
  };
  const SHIELD = 0.25, SPIT = 210, SURFACE = 130;
  // every other beast of a wave brings one of the answers learned so far
  const traitFor = (n, i) => { const got = Object.keys(TRAITS).filter(k => TRAITS[k].wave <= n); return i % 2 && got.length ? got[(i >> 1) % got.length] : null; };
  const SAP = 12, TRAP = 95, FIRST = 100, CALM = 140, WARN = 25, BLOCK = 55, SLIP = 36;
  // where waves come from, as angles (screen y points down) from your trunk
  const SIDES = { west: Math.PI, northwest: -Math.PI * 0.75, north: -Math.PI / 2, northeast: -Math.PI / 4, east: 0, southeast: Math.PI / 4, south: Math.PI / 2, southwest: Math.PI * 0.75 }; // 3D version only: all eight sides

  const fresh = () => ({ phase: 'calm', t: FIRST, n: 0, from: [], left: 0, spawn: 0 });
  // attack spots are the old tower count; defense and economy each have their own, smaller one
  const limit = (G, kind = 'attack') => kind === 'attack' ? 2 + Math.floor((G.lvl - 1) / 3) + (G.type === 'grove' ? G.stage : 0) : 1 + Math.floor((G.lvl - 1) / 4);
  const kindOf = job => job ? JOBS[job].kind : null;
  const built = (G, kind = 'attack') => G.nodes.filter(n => kindOf(n.job) === kind).length;
  // a tower with `off` is asleep: it does not fight, gather or draw beasts
  const working = n => !!n.job && !n.off;
  const used = (G, kind = 'attack') => G.nodes.filter(n => working(n) && kindOf(n.job) === kind).length;

  // ---------- upkeep: how towers are held back ----------
  // Build as many towers as you like. Those beyond your free spots cost amber to keep. Harvesters keep a spot limit.
  const open = (G, kind) => kind !== 'economy';
  const BILL_EVERY = 30;
  // the extras cost 1, 1, 2, 2, 3, 3 ... so the bill runs 1, 2, 4, 6, 9, 12
  const billFor = extra => Math.floor((extra + 1) ** 2 / 4);
  const kindList = (G, kind) => G.nodes.filter(n => kindOf(n.job) === kind);
  const extras = G => ['attack', 'defense'].reduce((sum, k) => sum + Math.max(0, used(G, k) - limit(G, k)), 0);
  const upkeep = G => billFor(extras(G));
  const asleep = G => G.nodes.filter(n => n.off && n.job && kindOf(n.job) !== 'economy');
  const newest = (a, b) => (b.built || 0) - (a.built || 0);
  // fill free spots with sleeping ones; only harvesters are put to sleep for lack of a spot
  function balance(G) {
    for (const kind in KINDS) {
      const list = kindList(G, kind).sort(newest), max = limit(G, kind);
      let on = list.filter(n => !n.off).length;
      for (const n of list) if (on < max && n.off) { delete n.off; on++; }
      if (kind === 'economy') for (let i = list.length - 1; i >= 0 && on > max; i--) if (!list[i].off) { list[i].off = true; on--; }
    }
  }
  // amber coming in, remembered for a few minutes so you can weigh it against upkeep
  const FLOW = 180;
  function earn(G, n) {
    const e = flow(G);
    G.res.amber += n; e.list.push([G.t, n]);
  }
  function flow(G) {
    if (!G.earn || G.earn.zone !== G.zone) G.earn = { zone: G.zone, since: G.t, list: [] };
    while (G.earn.list.length && G.earn.list[0][0] < G.t - FLOW) G.earn.list.shift();
    return G.earn;
  }
  // amber earned per bill, averaged over the last few minutes of play
  function income(G) {
    const e = flow(G), span = Math.min(FLOW, Math.max(60, G.t - e.since));
    return Math.round(e.list.reduce((a, [, n]) => a + n, 0) * BILL_EVERY / span);
  }
  // shut the newest extra towers until the bill is one you can pay
  function shed(G) {
    let lost = 0;
    while (billFor(extras(G)) > G.res.amber) {
      const n = G.nodes.filter(n => working(n) && kindOf(n.job) !== 'economy' && used(G, kindOf(n.job)) > limit(G, kindOf(n.job))).sort(newest)[0];
      n.off = true; lost++;
    }
    return lost;
  }
  function payUpkeep(G, dt) {
    const sleepers = asleep(G);
    if (!sleepers.length && !extras(G)) { G.billT = 0; return; }
    if ((G.billT = (G.billT || 0) + dt) < BILL_EVERY) return;
    G.billT = 0;
    // amber is back: one sleeping tower starts up again
    const n = sleepers.sort((a, b) => -newest(a, b))[0];
    if (n && billFor(extras(G) + 1) <= G.res.amber) delete n.off;
    const lost = shed(G);
    if (lost) G.events.push(['say', `Not enough amber: ${lost} tower${lost > 1 ? 's' : ''} shut down.`]);
    G.res.amber -= billFor(extras(G));
  }
  // saves from the other tower rules: every tower stays, and starts awake
  function toUpkeep(G) {
    for (const z of [G, ...Object.values(G.away || {})]) for (const n of z.nodes || []) if (kindOf(n.job) !== 'economy') delete n.off;
    G.towerMode = 'upkeep'; G.billT = 0;
  }
  const isEnd = (G, n) => !!n.id && !G.nodes.some(m => m.p === n.id);
  // a job can go on any grown branch point, end or connector
  const canHold = (G, n) => !!n && !!n.id && !n.post && n.g >= 1;
  const towers = G => G.nodes.filter(n => n.job === 'watch' && !n.off && n.g >= 1).length;
  const warnTime = G => WARN + 10 * Math.min(2, towers(G)) + (G.lookout || 0);
  const active = G => G.siege.phase !== 'calm';
  const alive = G => G.beasts.filter(b => b.wave && !b.gone).length;
  // waves wait until there is something to defend with, and never pile onto a boss fight
  const ready = G => G.lvl >= 3 && G.nodes.length > 3 && !G.beasts.some(b => !b.wave && b.max >= 5000 && b.hp < b.max); // only bosses are that big

  function assign(G, id, job, hpOf) {
    const n = G.nodes.find(m => m.id === id);
    if (!canHold(G, n) || (job && !JOBS[job]) || n.job === job) return false;
    if (job) {
      if (!open(G, kindOf(job)) && kindOf(n.job) !== kindOf(job) && built(G, kindOf(job)) >= limit(G, kindOf(job))) return false;
      if (G.sap < SAP) return false;
      G.sap -= SAP;
    }
    const share = Math.min(1, n.hp / hpOf(n));
    const same = kindOf(n.job) === kindOf(job);
    if (job) n.job = job; else delete n.job;
    n.hp = share * hpOf(n);
    if (!job) delete n.off;
    else if (!same) {
      // a new tower takes a free spot if there is one
      n.built = G.t; delete n.off;
      if (kindOf(job) !== 'economy') shed(G); else if (used(G, 'economy') > limit(G, 'economy')) n.off = true;
    }
    balance(G);
    return true;
  }

  const sides = n => {
    const names = Object.keys(SIDES), a = names[(n * 7 + 2) % 8];
    return n < 3 ? [a] : [a, names[(n * 7 + 4) % 8]];
  };
  const where = from => from.join(' and the ');
  function warn(G) {
    const s = G.siege;
    s.phase = 'warn'; s.t = warnTime(G); s.from = sides(s.n + 1);
    const fresh = Object.values(TRAITS).find(t => t.wave === s.n + 1);
    G.events.push(['say', `A wave is gathering in the ${where(s.from)}. ${fresh ? fresh.warn : 'Set your defenses.'}`]);
  }
  function start(G) {
    const s = G.siege;
    s.phase = 'attack'; s.n++; s.left = 5 + 2 * Math.min(s.n, 8) + Math.floor(Math.max(0, G.lvl - 4) / 2); s.spawn = 0; s.t = 0;
    G.events.push(['say', `Wave ${s.n} is coming for your trunk!`]);
  }
  // skip the wait
  function call(G) { if (G.siege.phase === 'calm') { if (!ready(G)) return false; warn(G); } else if (G.siege.phase === 'warn') start(G); else return false; return true; }

  // where the next beast of a wave appears: about a screen away, inside the map
  function entry(G, from, W, H, trunk) {
    const a = SIDES[from] + (Math.random() - 0.5) * 0.5, r = 560 + Math.random() * 80;
    return { x: Math.max(30, Math.min(W - 30, trunk.x + Math.cos(a) * r)), y: Math.max(30, Math.min(H - 30, trunk.y + Math.sin(a) * r)) };
  }

  function step(G, dt, api) {
    const s = G.siege;
    balance(G);
    if (G.finale) return; // 3D version only: from the first joining to the last beast there are no ordinary waves, and your towers cost nothing
    payUpkeep(G, dt);
    if (s.phase === 'calm') { if (ready(G) && (s.t -= dt) <= 0) warn(G); }
    else if (s.phase === 'warn') { if ((s.t -= dt) <= 0) start(G); }
    else if (s.left > 0) {
      if ((s.spawn -= dt) <= 0) { s.spawn = 1.1; api.spawn(s.from[s.left % s.from.length], s.n, s.left); s.left--; }
    } else if (!alive(G)) won(G, api);
  }
  function won(G, api) {
    const s = G.siege, reapers = G.nodes.filter(n => n.job === 'harvest' && !n.off).length;
    const amber = 6 + 2 * Math.min(s.n, 10) + 3 * reapers, honey = s.n < 6 ? 1 : 2;
    earn(G, amber); G.res.honey += honey;
    s.phase = 'calm'; s.t = CALM; s.from = [];
    G.events.push(['say', `Wave ${s.n} is beaten. +${amber} amber, +${honey} honeycomb.`]);
    api.gain(20 + 10 * Math.min(s.n, 10));
  }
  // your tree fell: the wave is over, and the same one returns later
  function broken(G) {
    const s = G.siege;
    if (s.phase === 'attack') s.n--;
    Object.assign(s, { phase: 'calm', t: CALM, from: [], left: 0 });
    G.beasts = G.beasts.filter(b => !b.wave);
  }

  // thorn traps work on every beast that wanders in, wave or not
  function traps(G, dt, api) {
    for (const n of G.nodes) {
      if (n.job !== 'thorn' || n.off || n.wet || n.g < 1 || n.ice > 0) continue;
      n.snap = (n.snap || 0) - dt;
      for (const b of G.beasts) {
        if (b.gone || Math.hypot(b.x - n.x, b.y - n.y) > TRAP) continue;
        b.slow = Math.max(b.slow, 0.3); b.up = true;
        if (n.snap <= 0 && !api.boss(b)) { n.snap = 6; b.hold = Math.max(b.hold, 1.4); api.fx({ k: 'snare', x: b.x, y: b.y, r: 30, t: 0.5 }); }
        api.hurt(b, api.damage * 0.9 * dt);
      }
    }
  }
  // a beast crossing any of your branches has to push through it
  function tangled(G, b) {
    for (const n of G.nodes) {
      if (!n.id || n.g < 1) continue;
      const a = G.nodes.find(m => m.id === n.p); if (!a) continue;
      const dx = n.x - a.x, dy = n.y - a.y, u = Math.max(0, Math.min(1, ((b.x - a.x) * dx + (b.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      if (Math.hypot(b.x - a.x - dx * u, b.y - a.y - dy * u) < 22) return true;
    }
    return false;
  }

  // armed branch ends for a save from when every end could shoot: the outermost ones, free
  function rearm(G, trunk) {
    const free = limit(G) - used(G);
    const ends = G.nodes.filter(n => canHold(G, n) && isEnd(G, n) && !n.job).sort((a, b) => Math.hypot(b.x - trunk.x, b.y - trunk.y) - Math.hypot(a.x - trunk.x, a.y - trunk.y)).slice(0, Math.max(0, free));
    ends.forEach(n => { n.job = 'dart'; });
    // armed ends are tougher now: keep the same share of health
    for (const n of G.nodes) if (n.job && n.job !== 'harvest') n.hp *= n.job === 'thorn' ? (ends.includes(n) ? 2.5 : 1.25) : 1.6;
    return ends.length;
  }

  return { balance, built, working, open, toUpkeep, asleep, earn, income, FLOW, upkeep, billFor, extras, BILL_EVERY, KINDS, JOBS, GUNS, gunOf, TRAITS, traitFor, SHIELD, SPIT, SURFACE, SLIP, rearm, SAP, TRAP, BLOCK, SIDES, fresh, limit, used, canHold, towers, warnTime, active, alive, ready, assign, call, step, broken, traps, tangled, entry, where };
})();
if (typeof module !== 'undefined') module.exports = Defense;
