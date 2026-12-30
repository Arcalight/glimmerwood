// Sound effects and music from public domain recordings (music-samples.js), mixed with Web Audio.
// Load this after jobs.js and before ui.js. It only watches the game and never changes it.
// The sound setting has its own localStorage key, so the save (glimmerwood-1) is never touched.
var Sound = (() => {
  if (typeof window === 'undefined' || typeof Sim === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;

  const KEY = 'glimmerwood-3d-sound'; // 3D version only: its own setting
  const prefs = { music: true, sfx: true, musicVol: 1, sfxVol: 1 };
  try { const o = JSON.parse(localStorage.getItem(KEY)); if (o) { prefs.music = o.music !== false; prefs.sfx = o.sfx !== false; for (const k of ['musicVol', 'sfxVol']) if (o[k] >= 0 && o[k] <= 1.5) prefs[k] = o[k]; } } catch (e) { /* no storage */ }
  const level = k => prefs[k] ? (k === 'music' ? 1.4 : 0.9) * prefs[k + 'Vol'] : 0;
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) { /* private mode */ } };

  let ctx = null, out = null, fxBus = null, musBus = null, duck = null, room = null;
  let hall = null, pan = 0, vary = 1;   // set for the length of one effect
  const last = {}, bank = {};   // last variation played; decoded instruments and effects
  let loading = false, ready = false;
  const played = {};   // how often each sound has played, for testing
  const lastAt = {};
  let voices = 0;

  function build() {
    ctx = new AC();
    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -14; squash.ratio.value = 6;
    out = ctx.createGain(); out.gain.value = 1; out.connect(squash); squash.connect(ctx.destination);
    fxBus = ctx.createGain(); fxBus.gain.value = level('sfx'); fxBus.connect(out);
    musBus = ctx.createGain(); musBus.gain.value = level('music'); musBus.connect(out);
    duck = ctx.createGain(); duck.connect(musBus);   // the music dips under a warning
    // the sound of a wide hollow for the instruments to play in
    room = ctx.createConvolver();
    const ir = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 3), ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3.2); }
    room.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.45; room.connect(wet); wet.connect(duck);
    // the same hollow for the wolf howls, which is an effect and follows that volume
    hall = ctx.createConvolver(); hall.buffer = ir;
    const far = ctx.createGain(); far.gain.value = 0.3; hall.connect(far); far.connect(fxBus);
  }

  // effects can come from the side of the screen they happen on
  function send(node, bus) {
    if (bus !== fxBus || !pan || !ctx.createStereoPanner) { node.connect(bus); return; }
    const p = ctx.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(bus);
  }
  // ---------- effects ----------
  // Natural recordings, layered and echoed to sound a little otherworldly (music-samples.js, fx_ entries).
  // one of the variations of a sound, at a given speed
  function shot(name, vol, rate = 1) {
    const list = bank['fx_' + name];
    if (!list || !ready) return;
    let k = Math.random() * list.length | 0;
    if (list.length > 1 && k === last[name]) k = (k + 1) % list.length;
    last[name] = k;
    const t = ctx.currentTime, s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = list[k].buf; s.playbackRate.value = rate * vary; g.gain.value = vol;
    s.connect(g); send(g, fxBus);
    voices++; s.onended = () => { voices--; s.disconnect(); g.disconnect(); };
    s.start(t, list[k].from);
  }
  // gap: the shortest time between two of the same, so a crowd does not turn into a roar
  const FX = {
    thorn: { gap: 0.11, vary: 0.14, play: () => shot('thorn', 0.139) },
    spit: { gap: 0.25, vary: 0.12, play: () => shot('spit', 0.174) },
    pop: { gap: 0.08, vary: 0.18, play: () => shot('pop', 0.22) },
    got: { gap: 0.09, vary: 0.04, play: r => shot('got', 0.085, { amber: 1, honey: 1.06, ember: 0.9, tide: 0.94, frost: 1.19, storm: 1.12 }[r] || 1) },
    grow: { gap: 0.1, vary: 0.08, play: () => shot('grow', 0.174) },
    snap: { gap: 0.2, vary: 0.08, play: () => shot('snap', 0.39) },
    trunk: { gap: 0.9, vary: 0.08, play: () => shot('trunk', 0.246) },
    slam: { gap: 0.2, vary: 0.08, play: () => shot('slam', 0.39) },
    wind: { gap: 0.8, play: () => shot('wind', 0.246) },
    trap: { gap: 0.3, vary: 0.1, play: () => shot('trap', 0.174) },
    splash: { gap: 0.2, vary: 0.12, play: () => shot('splash', 0.174) },
    zap: { gap: 0.15, vary: 0.12, play: () => shot('zap', 0.155) },
    burst: { gap: 0.1, play: () => shot('burst', 0.276) },
    snare: { gap: 0.1, play: () => shot('snare', 0.276) },
    bloom: { gap: 0.1, play: () => shot('bloom', 0.276) },
    rain: { gap: 0.1, play: () => shot('rain', 0.22) },
    blizzard: { gap: 0.1, play: () => shot('blizzard', 0.22) },
    lightning: { gap: 0.1, play: () => shot('lightning', 0.39) },
    stonebark: { gap: 0.1, play: () => shot('stonebark', 0.276) },
    starfall: { gap: 0.1, play: () => shot('starfall', 0.438) },
    plant: { gap: 0.1, play: () => shot('plant', 0.246) },
    level: { gap: 0.5, play: () => shot('level', 0.276) },
    bloomlight: { gap: 0.4, play: () => shot('bloomlight', 0.174) },
    evolve: { gap: 1, play: () => shot('evolve', 0.31) },
    charge: { gap: 2, play: () => shot('charge', 0.39) },
    victory: { gap: 2, play: () => shot('victory', 0.276) },
    fell: { gap: 2, play: () => shot('fell', 0.39) },
    // 3D version only: a boss going down. The recordings the game already has, slowed until they weigh something. arg: 0 to 1, how heavy
    thud: { gap: 0.15, vary: 0.06, play: (p = 1) => { shot('slam', 0.16 + 0.34 * p, 0.86 - 0.2 * p); shot('trunk', 0.2 * p, 0.7); } },
    knee: { gap: 0.12, vary: 0.12, play: (p = 1) => shot('trunk', 0.24 * p, 0.8) },
    creak: { gap: 0.3, vary: 0.1, play: (p = 1) => shot('snap', 0.24 * p, 0.62) },
    breath: { gap: 0.6, vary: 0.06, play: (p = 1) => shot('wind', 0.26 * p, 0.7) },
    pour: { gap: 0.4, vary: 0.08, play: (p = 1) => { shot('splash', 0.2 * p, 0.7); shot('rain', 0.16 * p, 0.8); } },
    crack: { gap: 0.2, vary: 0.1, play: (p = 1) => { shot('snap', 0.26 * p, 1.35); shot('blizzard', 0.12 * p, 1.1); } },
    fizzle: { gap: 0.2, vary: 0.14, play: (p = 1) => shot('zap', 0.16 * p, 0.7) },
    release: { gap: 1, play: () => shot('bloomlight', 0.2, 0.8) },
    ally: { gap: 1, play: () => shot('ally', 0.155) },
    choose: { gap: 0.1, vary: 0.04, play: () => shot('choose', 0.139) },
    feed: { gap: 0.1, vary: 0.06, play: () => shot('feed', 0.174) },
    gnaw: { gap: 0.55, vary: 0.16, play: () => shot('gnaw', 1.25 * 0.174) },
    alarm: { gap: 5, play: () => shot('alarm', 0.5) },
    // a wave attacks: two recorded wolf howls, one answering the other from across the wood
    horn: { gap: 2, play: () => {
      if (!ready) return;
      for (const [m, at, vol, side] of [[60, 0, 0.55, -0.45], [61, 1.9, 0.4, 0.45]]) inst('howl', m, at, { dur: 4, vol, rise: 0.05, fall: 0.8, side, bus: fxBus, verb: hall });
      warn(5);
    } },
  };

  function play(name, arg, side = 0) {
    const s = FX[name];
    if (!s || !ctx || ctx.state !== 'running' || !prefs.sfx) return;
    const t = ctx.currentTime;
    if (t - (lastAt[name] ?? -9) < s.gap || voices > 48) return;
    lastAt[name] = t; played[name] = (played[name] || 0) + 1;
    pan = side; vary = s.vary ? 1 - s.vary / 2 + Math.random() * s.vary : 1;
    s.play(arg);
    pan = 0; vary = 1;
  }
  // how far left or right of the middle of the screen a spot in the wood is, and whether it is in view
  function where(at) {
    const c = window.__game && window.__game.cam;
    if (!c || !at || at.x === undefined) return { side: 0, seen: true };
    if (c.where) return c.where(at); // 3D version only: the camera can turn
    const x = (at.x - c.x) * c.z / (window.innerWidth / 2), y = (at.y - c.y) * c.z / (window.innerHeight / 2);
    return { side: Math.max(-0.85, Math.min(0.85, x)), seen: Math.abs(x) < 1 && Math.abs(y) < 1 };
  }
  function warn(hold = 1.6) {
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime, g = duck.gain;
    g.cancelScheduledValues(t); g.setTargetAtTime(0.22, t, 0.04); g.setTargetAtTime(1, t + hold, 0.35);
  }

  // ---------- what the player does ----------
  // a successful action makes its sound; the action itself is left as it was
  const after = (obj, name, sound) => {
    const was = obj && obj[name];
    if (was) obj[name] = (...args) => { const r = was(...args); if (r) play(sound); return r; };
  };
  after(Sim, 'sprout', 'grow');
  after(Sim, 'evolve', 'evolve');
  after(Sim, 'changeType', 'evolve');
  for (const n of ['learn', 'takeBoon', 'setJob', 'build', 'settle']) after(Sim, n, 'choose');
  after(Sim, 'feedTree', 'feed');
  after(Sim, 'feedAlly', 'feed');
  if (typeof Traits !== 'undefined') after(Traits, 'graft', 'choose');
  let justCast = null;
  Sim.hooks.cast.push((G, id) => { justCast = { id, at: performance.now() }; play(id === 'light' ? 'bloomlight' : id); }); // 3D version only: Worldlight's sound

  // ---------- what happens in the wood ----------
  const heard = new WeakSet();
  let was = null, hitAt = -1e9;
  // sound the alarm: whenever it is out of view, and also in view when an attack has just begun
  function attacked(at) {
    const fresh = performance.now() - hitAt > 6000;
    hitAt = performance.now();
    if (at.seen && !fresh) return;
    const had = played.alarm;
    play('alarm', null, at.side);
    if (played.alarm !== had) warn(2);
  }
  const snapshot = G => ({
    G, zone: G.zone, lvl: G.lvl, hp: G.hp, nodes: G.nodes.length, falls: G.falls, allies: Object.keys(G.allies).length,
    phase: G.siege.phase, winding: G.beasts.some(b => b.wind > 0), hurt: 0, finale: G.finale ? G.finale.phase : '', trees: G.world ? G.world.trees.length : 0, dug: G.beasts.some(b => b.dig > 0), // 3D version only: the last three
    each: new Map(G.nodes.map(n => [n.id, { hp: n.hp, x: n.x, y: n.y, lost: was && was.each.get(n.id) ? was.each.get(n.id).lost : 0 }]))
  });
  function watch(G) {
    // a new game or another zone: start listening from here, without replaying what is already there
    if (!was || was.G !== G || was.zone !== G.zone) { G.fx.forEach(f => heard.add(f)); was = snapshot(G); return; }
    const now = snapshot(G);
    const fell = now.falls > was.falls, levelled = now.lvl > was.lvl;
    for (const f of G.fx) {
      if (heard.has(f)) continue;
      heard.add(f);
      // the player's own power has already sounded
      if (justCast && f.k === justCast.id && performance.now() - justCast.at < 250) continue;
      if (f.k === 'thorn' || f.k === 'spit' || f.k === 'pop' || f.k === 'slam') play(f.k, null, where(f).side);
      else if (f.k === 'got') play('got', f.r);
      else if (f.k === 'bolt') play('zap', null, where(f).side);
      else if (f.k === 'bloom') play('splash');
      else if (f.k === 'snare') play('trap');
      else if (f.k === 'level' && !levelled) play('bloomlight');
    }
    if (levelled) play('level');
    if (fell) play('fell');
    else {
      if (now.nodes < was.nodes) {
        let gone = null;
        for (const [id, n] of was.each) if (!now.each.has(id)) { gone = n; break; }
        play('snap', null, where(gone).side); warn();
      }
      // a branch or root losing health with a creature on it (or on fire) is under attack
      for (const n of G.nodes) {
        const before = was.each.get(n.id), rec = now.each.get(n.id);
        if (!n.id || !before || n.hp >= before.hp) continue;
        if (!(n.burn > 0) && !G.beasts.some(b => !b.gone && Math.hypot(b.x - n.x, b.y - n.y) < 220)) continue;
        rec.lost += before.hp - n.hp;
        if (rec.lost < 2) continue;
        rec.lost = 0;
        const at = where(n);
        play('gnaw', null, at.side);
        attacked(at);
      }
      // the trunk thuds once enough has been chewed off it
      now.hurt = was.hurt + Math.max(0, was.hp - now.hp);
      if (now.hurt > Sim.maxHp(G) * 0.015) { now.hurt = 0; play('trunk'); attacked(where(G.nodes.find(n => !n.id))); }
      if (was.phase === 'attack' && now.phase === 'calm') play('victory');
    }
    // 3D version only: the ending is heard in the same voices as the waves
    if (now.finale === 'stand' && was.finale !== 'stand') { play('horn'); play('bloomlight'); }
    if (now.finale === 'boss' && was.finale !== 'boss') { play('horn'); play('charge'); }
    if (now.trees > was.trees) play('evolve');
    if (was.dug && !now.dug && now.finale === 'boss') play('slam');
    // 3D version only (Andrew, 29 December 2026): the low charge while a wave gathers, and the wolves howl when it attacks
    if (now.phase === 'warn' && was.phase !== 'warn') play('charge');
    if (now.phase === 'attack' && was.phase !== 'attack') play('horn');
    if (now.winding && !was.winding) play('wind');
    if (now.allies > was.allies) play('ally');
    was = now;
  }

  // ---------- music ----------
  // The living wood: long string chords, stray harp notes, a far recorder and the sounds of night,
  // with almost no tune to wear out. The swamp has its own music, on kalimba and ocarina.
  // Each place has its own key; scales are semitones above the root.
  const PLACES = {
    glimmer: { root: 52, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 5, 3, 0, 6, 2, 5, 4, 0, 3, 6, 0] },
    rime: { root: 54, scale: [0, 2, 3, 5, 7, 8, 10], chords: [0, 3, 5, 4, 0, 2, 6, 5, 3, 0, 4, 0] },
    mire: { root: 57, scale: [0, 3, 5, 7, 10] },
    crag: { root: 49, scale: [0, 1, 3, 5, 7, 8, 10], chords: [0, 1, 0, 5, 3, 1, 0, 6, 5, 3, 1, 0] },
    basin: { root: 50, scale: [0, 2, 3, 5, 7, 9, 10], chords: [0, 3, 0, 6, 0, 4, 3, 0, 2, 6, 3, 0] },
    shore: { root: 53, scale: [0, 2, 4, 5, 7, 9, 10], chords: [0, 4, 0, 3, 6, 0, 1, 4, 0, 6, 3, 0] },
    under: { root: 47, scale: [0, 2, 3, 5, 7, 8, 11], chords: [0, 5, 0, 3, 0, 2, 5, 0, 3, 4, 0, 0], cave: true }
  };
  let nextAt = 0, mood = { zone: 'glimmer', battle: false, boss: false }, war = 0;
  let clock = 0, chordAt = 0, turn = 0, chord = 0, harpAt = 2, windAt = 4, cricketAt = 0, owlAt = 14, hornAt = 0, drumAt = 0, step = 0;
  const rand = (a, b) => a + Math.random() * (b - a), any = list => list[Math.random() * list.length | 0];
  function note(P, d, octave = 0) {
    const n = P.scale.length, i = ((d % n) + n) % n;
    return P.root + P.scale[i] + 12 * (Math.floor(d / n) + octave);
  }

  // fetch the recordings, which are in a file of their own
  if (!window.GW_SAMPLES) { const tag = document.createElement('script'); tag.src = 'rules/music-samples.js'; /* 3D version only */ document.head.append(tag); }
  function decode(entries) {
    const jobs = [];
    for (const [name, list] of entries) {
      bank[name] = [];
      for (const [m, b64] of list) {
        const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
        jobs.push(ctx.decodeAudioData(bytes.buffer).then(buf => {
          const x = buf.getChannelData(0); let i = 0; while (i < x.length && Math.abs(x[i]) < 0.02) i++;
          bank[name].push({ m, buf, from: Math.max(0, i / buf.sampleRate - 0.003) });
        }));
      }
    }
    return Promise.all(jobs);
  }
  let swamp = 'no';
  function load() {
    if (!window.GW_SAMPLES) return;
    const all = Object.entries(window.GW_SAMPLES), failed = e => console.warn('sound did not load', e);
    if (!loading) { loading = true; decode(all.filter(([n]) => !n.startsWith('mire_'))).then(() => { ready = true; }).catch(failed); }
    if (mood.zone === 'mire' && swamp === 'no') { swamp = 'loading'; decode(all.filter(([n]) => n.startsWith('mire_'))).then(() => { swamp = 'yes'; }).catch(failed); }
  }
  // one note on a recorded instrument, played from the nearest note that was recorded
  function inst(name, m, at, { dur = 2, vol = 0.2, rise = 0.005, fall = 0.25, side = 0, bus = duck, verb = room, wet = true } = {}) {
    const z = bank[name].reduce((a, b) => Math.abs(b.m - m) < Math.abs(a.m - m) ? b : a);
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = z.buf; s.playbackRate.value = Math.pow(2, (m - z.m) / 12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + rise);
    g.gain.setValueAtTime(vol, t + Math.max(dur, rise)); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, rise) + fall);
    s.connect(g);
    let last = g;
    if (side && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = side; g.connect(p); last = p; }
    last.connect(bus); if (wet) last.connect(verb);
    s.onended = () => { s.disconnect(); g.disconnect(); };
    s.start(t, z.from); s.stop(t + Math.max(dur, rise) + fall + 0.05);
  }
  // the living wood, half a second at a time
  function wood(P, t, fight) {
    const b = 0.5;
    if (clock >= chordAt) {
      chord = P.chords[turn % P.chords.length];
      const len = rand(8, 11);
      chordAt = clock + len - 1.5;
      inst('strings', note(P, chord, -1), t, { dur: len - 2, rise: 3, fall: 3, vol: 0.12, side: -0.2 });
      inst('strings', note(P, chord + 4), t + 1.5, { dur: len - 3, rise: 3.5, fall: 3, vol: 0.05, side: 0.35 });
      if (turn % 3 === 1) inst('strings', note(P, chord + 9), t + 3, { dur: len - 5, rise: 3, fall: 3, vol: 0.032, side: -0.4 });
      // now and then a recorder, a long way off
      if (turn % 2 === 1) { const last = any([7, 8, 10]); [[11, 0, 1.8], [9, 2.4, 0.9], [last, 3.6, 2.4]].forEach(([d, at, dur]) => inst('rec', note(P, chord + d, 1), t + 3 + at, { dur, rise: 0.35, fall: 0.8, vol: 0.038, side: 0.5 })); }
      turn++;
    }
    // a few drops of harp, never the same twice
    if (clock >= harpAt) {
      const start = chord + any([4, 7, 9, 11]), count = 1 + (Math.random() * 3 | 0), gap = any([1, 2]);
      for (let j = 0; j < count; j++) inst('harp', note(P, start + j * gap), t + j * rand(0.28, 0.5), { dur: 2, fall: 1.5, vol: 0.12 * rand(0.7, 1.1), side: rand(-0.6, 0.6) });
      harpAt = clock + rand(2.5, 4.5);
    }
    if (fight) {
      // the wood's own war: a slow heartbeat of drums, restless cellos and a low horn
      if (clock >= drumAt) {
        inst('drum', 60, t, { dur: 0.9, vol: 0.2 * war }); inst('drum', 60, t + 0.28, { dur: 0.6, vol: 0.12 * war });
        inst('spic', note(P, 0, -1), t + 1.1, { dur: 0.4, fall: 0.2, vol: 0.12 * war }); inst('spic', note(P, 0, -1) + 1, t + 1.38, { dur: 0.4, fall: 0.2, vol: 0.09 * war });
        drumAt = clock + 2.2;
      }
      if (clock >= hornAt) {
        inst('horn', note(P, 0, -1), t, { dur: 5, rise: 2, fall: 2, vol: 0.09 * war }); inst('horn', note(P, 0, -1) + 1, t + 3, { dur: 3, rise: 2, fall: 2, vol: 0.055 * war, side: 0.3 });
        hornAt = clock + 8.8;
      }
    }
    return b;
  }
  // the swamp: two kalimbas weaving, an ocarina calling, soft hand drums
  const _ = null;
  const PATS = [[0, _, _, 3, _, _, 5, _, 2, _, _, 4, _, _, 3, _], [5, _, 3, _, _, 4, _, _, 2, _, 3, _, _, _, 6, _], [0, _, 4, _, 3, _, _, 5, _, _, 4, _, 2, _, _, _], [7, _, _, 5, _, _, 3, _, _, 6, _, _, 4, _, 2, _]];
  const HIGH = [[_, _, 7, _, _, 8, _, _, _, 9, _, _, 7, _, _, _], [_, 10, _, _, 9, _, _, _, _, _, 8, _, _, 7, _, _], [_, _, _, 9, _, _, _, 10, _, _, _, 8, _, _, 9, _]];
  const ROOTS = [0, 0, -1, 0, -2, -2, 1, 0];
  const CALLS = [[[0, 7, 5], [6, 8, 2], [8, 5, 7]], [[0, 9, 3], [4, 10, 3], [8, 9, 2], [10, 7, 6]], [[0, 5, 2], [2, 7, 2], [4, 8, 4], [10, 12, 6]], [[0, 12, 4], [5, 10, 2], [8, 8, 3], [12, 7, 4]]];
  let shuffle = 0, call = 0;
  function mire(P, t, fight) {
    const b = 0.21, k = step % 16, n = Math.floor(step / 16), sect = Math.floor(n / 4), r = ROOTS[Math.floor(n / 2) % 8];
    if (k === 0 && n % 4 === 0) { shuffle = Math.random() * 4 | 0; call = Math.random() * 4 | 0; }
    const thin = sect % 5 === 3 && !fight;
    const d = PATS[(shuffle + (n % 2) * (sect % 3)) % 4][k];
    if (d !== null && !(thin && k % 8)) inst('mire_kalimba', note(P, d + r), t, { dur: 1.2, fall: 0.6, vol: (k % 4 ? 0.12 : 0.17) * rand(0.8, 1.15), side: -0.35 });
    const h = HIGH[sect % 3][k];
    if (h !== null && n >= 4 && sect % 4 !== 2 && Math.random() < 0.85) inst('mire_kalimba', note(P, h + r), t, { dur: 0.9, fall: 0.5, vol: 0.08, side: 0.45 });
    if (n >= 8 && !thin) for (const [at, drum, vol] of [[0, 1, 0.1], [6, 2, 0.04], [10, 1, 0.027], [12, 3, 0.045]]) if (k === at) inst('mire_tabla', drum, t, { dur: 0.6, vol: vol * rand(0.8, 1.1) });
    if (k === 0 && n % 2 === 0) inst('strings', note(P, r, -2), t, { dur: b * 28, rise: 1, fall: 1, vol: 0.1 });
    // a call every few bars
    if (n % 6 === 5) for (const [at, deg, len] of CALLS[call]) if (k === 0) inst('mire_ocarina', note(P, deg, 1), t + at * b * 2, { dur: len * b * 1.8, rise: 0.07, fall: 0.35, vol: 0.065, side: 0.15 });
    if (fight) {
      if (k % 2 === 0) inst('mire_tabla', k % 4 ? 2 : 1, t, { dur: 0.4, vol: (k % 8 ? 0.08 : 0.15) * war });
      if (k === 0 || k === 8) inst('drum', 60, t, { dur: 0.8, vol: (k ? 0.15 : 0.22) * war });
      if (k === 12) inst('timpani', note(P, r, -2), t, { dur: 1, vol: 0.16 * war });
      if (k === 4 || k === 12) inst('wood', 60, t, { dur: 0.2, vol: 0.11 * war, side: 0.5 });
    }
    step++;
    return b;
  }
  function bar(at) {
    const P = PLACES[mood.zone] || PLACES.glimmer, t = at - ctx.currentTime, fight = mood.battle || mood.boss;
    const swampy = mood.zone === 'mire' && swamp === 'yes';
    const b = swampy ? 0.21 : 0.5;
    war = fight ? Math.min(1, war + b / 4) : Math.max(0, war - b / 2);
    // the night around you: crickets, wind, now and then an owl
    if (clock >= cricketAt && !P.cave) { inst('amb_crickets', 60, t, { dur: 4, rise: 1, fall: 1, vol: 0.022, side: rand(-0.8, 0.8), wet: false }); cricketAt = clock + rand(6, 9); }
    if (clock >= windAt) { inst('amb_wind', 60, t, { dur: 4, rise: 1.5, fall: 1.5, vol: 0.045, side: rand(-0.6, 0.6) }); windAt = clock + rand(13, 21); }
    if (clock >= owlAt && !P.cave) { inst('amb_owl', 60, t, { dur: 2, vol: 0.05, side: rand(-0.7, 0.7) }); owlAt = clock + rand(25, 45); }
    clock += b;
    if (swampy) mire(P, t, fight);
    else if (mood.zone !== 'mire') wood(P, t, fight);
    return b;
  }
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    load();
    if (!prefs.music || !ready) { nextAt = 0; return; }
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.1;
    while (nextAt < ctx.currentTime + 0.4) nextAt += bar(nextAt);
  }

  // ---------- running it ----------
  function loop() {
    const G = window.__game && window.__game.G;
    if (G) {
      mood = { zone: G.zone, battle: G.siege.phase === 'attack' || Sim.World.busy(G), boss: G.beasts.some(b => Sim.BEASTS[b.k].boss && (b.wind > 0 || (b.hp < b.max && b.hit > -3))) };
      watch(G);
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  setInterval(schedule, 120);

  // browsers only allow sound after a touch or a key, and iPhone can put it back to sleep
  function wake() {
    if (document.hidden || (!prefs.music && !prefs.sfx)) return;
    if (!ctx) build();
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }
  for (const e of ['pointerdown', 'pointerup', 'touchend', 'keydown', 'click']) window.addEventListener(e, wake, true);
  document.addEventListener('visibilitychange', () => { if (ctx) document.hidden ? ctx.suspend().catch(() => {}) : ctx.resume().catch(() => {}); });

  function set(k, on) {
    prefs[k] = on; keep(); wake();
    if (ctx) (k === 'music' ? musBus : fxBus).gain.setTargetAtTime(level(k), ctx.currentTime, 0.05);
  }

  function volume(k, v) {
    prefs[k + 'Vol'] = v; keep(); wake();
    if (ctx) (k === 'music' ? musBus : fxBus).gain.setTargetAtTime(level(k), ctx.currentTime, 0.05);
  }

  // a note button beside "?", opening a switch and a volume slider for music and for effects
  const help = document.getElementById('helpBtn');
  if (help) {
    const btn = document.createElement('button'), menu = document.createElement('div');
    btn.id = 'soundBtn'; btn.textContent = '♪'; btn.setAttribute('aria-label', 'Sound');
    menu.id = 'soundMenu'; menu.hidden = true;
    menu.style.cssText = 'position:fixed;right:8px;top:calc(env(safe-area-inset-top) + 48px);z-index:4;flex-direction:column;gap:6px;padding:8px;background:#19302a;border:1px solid #46695c;border-radius:14px';
    const show = open => { menu.hidden = !open; menu.style.display = open ? 'flex' : 'none'; };
    const paint = () => {
      menu.textContent = '';
      for (const [k, label] of [['music', 'Music'], ['sfx', 'Effects']]) {
        const b = document.createElement('button');
        b.textContent = `${label}: ${prefs[k] ? 'on' : 'off'}`;
        b.onclick = () => { set(k, !prefs[k]); paint(); };
        const slide = document.createElement('input');
        slide.type = 'range'; slide.min = 0; slide.max = 150; slide.step = 5; slide.value = Math.round(prefs[k + 'Vol'] * 100);
        slide.setAttribute('aria-label', `${label} volume`);
        slide.style.cssText = 'width:160px;height:28px;margin:0;accent-color:#d9a441';
        slide.oninput = () => volume(k, slide.value / 100);
        menu.append(b, slide);
      }
      btn.style.opacity = prefs.music || prefs.sfx ? '1' : '.45';
    };
    btn.onclick = () => show(menu.hidden);
    window.addEventListener('pointerdown', e => { if (!menu.hidden && !menu.contains(e.target) && e.target !== btn) show(false); }, true);
    paint(); show(false);
    help.before(btn); document.body.append(menu);
  }

  return { play, set, volume, prefs, played, names: Object.keys(FX), get state() { return ctx ? ctx.state : 'off'; }, get context() { return ctx; }, get bus() { return out; } };
})();
