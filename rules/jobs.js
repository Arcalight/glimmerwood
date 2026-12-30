// Creatures with jobs: a companion that stays home gathers, scouts or guards. One that walks with you
// does no job. State: homes[k].job (unset means the job that home suits) and homes[k].t.
// Scouted places carry o.scout until a branch reaches them.
(Sim => {
  const { TRUNK, CELL, W, H, ZONES, ALLIES, RES, dist, PAIR } = Sim;
  const HOME_JOB = { branch: 'scout', trunk: 'guard', root: 'gather' };
  const JOBS = {
    gather: { name: 'Gather', icon: '🧺', doing: 'Gathering', text: 'Brings home amber, honeycomb and now and then a crystal. A little keeps coming while you are away.' },
    scout: { name: 'Scout', icon: '👣', doing: 'Scouting', text: 'Finds crystals, springs and nests out in the dark (two at a time, until you reach them), and warns you of waves sooner.' },
    guard: { name: 'Guard', icon: '🛡️', doing: 'Guarding', text: 'Stands by your trunk and fights whatever comes near, waves included.' }
  };
  const GUARD_R = 240, GATHER = 60, SCOUT = 180, MARKS = 2, AWAY_MIN = 600, AWAY_MAX = 8 * 3600, AWAY_EACH = 1200, AWAY_CAP = 24;
  const POST = { branch: [-75, -35], trunk: [0, -85], root: [75, -35] };

  const jobOf = (G, k) => G.homes[k].job || HOME_JOB[k];
  const homeOf = (G, who) => Object.keys(G.homes).find(k => G.homes[k].who === who);
  // the resident is there to work only if it is not walking with you
  const working = (G, k) => { const h = G.homes[k]; return !!(h.lvl && h.who && !G.out.includes(h.who)); };
  // how good a creature is at a job: a bigger home, the home it likes, the home that suits the work, and its own growth
  const power = (G, k, job = jobOf(G, k)) => {
    const h = G.homes[k]; if (!h.lvl || !h.who) return 0;
    return (0.7 + 0.3 * h.lvl) * (ALLIES[h.who].home === k ? 1.5 : 1) * (HOME_JOB[k] === job ? 1.5 : 1) * (1 + 0.25 * Sim.allyStage(G.allies[h.who])) * (G.skills.hearth ? 1.5 : 1);
  };
  const doing = (G, job) => Object.keys(G.homes).filter(k => working(G, k) && jobOf(G, k) === job);
  const guardMult = p => 0.4 + 0.25 * p;
  const lookout = G => Math.min(20, Math.round(doing(G, 'scout').reduce((a, k) => a + 6 * power(G, k), 0)));

  function setJob(G, k, job) {
    if (!JOBS[job] || !G.homes[k].who) return false;
    if (jobOf(G, k) !== job) { G.homes[k].job = job; G.homes[k].t = 0; }
    return true;
  }
  // walk with you, or stay home
  function bring(G, who, along) {
    if (!G.allies[who]) return false;
    if (!along) { G.out = G.out.filter(k => k !== who); }
    else if (!G.out.includes(who)) { while (G.out.length >= Sim.allySlots(G)) G.out.shift(); G.out.push(who); }
    const a = G.allies[who]; a.x = TRUNK.x; a.y = TRUNK.y - 40;
    return true;
  }

  const pickDrop = G => { const r = Math.random(), c = ZONES[G.zone].crystals; return r < 0.8 ? 'amber' : r < 0.9 ? 'honey' : c[Math.random() * c.length | 0]; };

  // somewhere worth going that you have not seen. Never a den or the boss: waking those would cost you.
  function unfound(G) {
    const danger = G.lairs.filter(l => !l.dead && !l.found).concat(G.finds.filter(f => f.k === 'boss' && !f.found));
    return G.deposits.concat(G.finds.filter(f => f.k !== 'boss' && !f.done))
      .filter(o => !o.found && !danger.some(x => dist(x, o) < 150))
      .sort((a, b) => dist(a, TRUNK) - dist(b, TRUNK))[0];
  }
  const COMPASS = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];
  const bearing = o => COMPASS[(Math.round(Math.atan2(o.y - TRUNK.y, o.x - TRUNK.x) / (Math.PI / 4)) + 8) % 8];
  const what = o => o.k === 'sap' ? 'a sap spring' : o.k === 'lamp' ? 'a lantern cap' : o.k === 'stone' ? 'a standing stone' : RES[o.k] ? RES[o.k].toLowerCase() + (PAIR(o.k) >= 0 ? 's' : '') : 'a creature’s nest';
  function lightUp(G, o) {
    const cols = Math.ceil(W / CELL);
    for (let cy = Math.floor((o.y - 90) / CELL); cy <= (o.y + 90) / CELL; cy++) for (let cx = Math.floor((o.x - 90) / CELL); cx <= (o.x + 90) / CELL; cx++) {
      if (cx < 0 || cy < 0 || cx >= cols || cy * CELL >= H) continue;
      const i = cy * cols + cx;
      if (!G.seen[i] && Math.hypot((cx + 0.5) * CELL - o.x, (cy + 0.5) * CELL - o.y) < 90) { G.seen[i] = 1; G.seenCount++; }
    }
    o.found = true; o.scout = 1;
  }

  Sim.hooks.step.push((G, dt) => {
    G.lookout = lookout(G);
    for (const o of G.deposits.concat(G.finds)) if (o.scout && (o.done || G.nodes.some(n => n.g >= 1 && dist(n, o) < 100))) delete o.scout;
    for (const k in G.homes) {
      if (!working(G, k)) continue;
      const h = G.homes[k], job = jobOf(G, k), name = Sim.allyName(G, h.who);
      if (job === 'gather') {
        if ((h.t = (h.t || 0) + dt * power(G, k)) < GATHER) continue;
        h.t = 0; const r = pickDrop(G); if (r === 'amber') Sim.Siege.earn(G, 1); else G.res[r]++;
        G.fx.push({ k: 'got', x: TRUNK.x + POST[k][0], y: TRUNK.y + POST[k][1], r, t: 1.2 });
      } else if (job === 'scout') {
        // it waits for you to follow up before going further
        if (G.deposits.concat(G.finds).filter(o => o.scout).length >= MARKS) continue;
        if ((h.t = (h.t || 0) + dt * power(G, k)) < SCOUT) continue;
        h.t = 0; const o = unfound(G); if (!o) continue;
        lightUp(G, o);
        G.events.push(['say', `${name} found ${what(o)} to the ${bearing(o)}.`]);
        if (PAIR(o.k) >= 0 && !(G.taught || (G.taught = {}))[o.k]) { G.taught[o.k] = 1; G.events.push(['crystal', o.k]); }
      }
    }
  });

  // guards fight from the trunk, in whichever zone your mind is
  Sim.hooks.team.push(G => doing(G, 'guard').map(k => ({ who: G.homes[k].who, mult: guardMult(power(G, k)), post: { x: TRUNK.x + POST[k][0], y: TRUNK.y + POST[k][1] } })));

  // what gatherers brought in while the game was shut. Only ever adds, and tops out after a few hours.
  function away(G, seconds) {
    if (!(seconds >= AWAY_MIN)) return null;
    const who = doing(G, 'gather'); if (!who.length) return null;
    const n = Math.min(AWAY_CAP, Math.floor(who.reduce((a, k) => a + power(G, k), 0) * Math.min(seconds, AWAY_MAX) / AWAY_EACH));
    if (!n) return null;
    const got = {};
    for (let i = 0; i < n; i++) { const r = pickDrop(G); got[r] = (got[r] || 0) + 1; G.res[r]++; }
    return { names: who.map(k => Sim.allyName(G, G.homes[k].who)), got };
  }

  Sim.Jobs = { JOBS, HOME_JOB, GUARD_R, GATHER, SCOUT, MARKS, jobOf, homeOf, working, power, guardMult, lookout, setJob, bring, away, unfound };
})(typeof module !== 'undefined' ? require('./sim.js') : Sim);
