// The end of a boss. deaths.js says how each one goes down, rig.js moves its body, and this directs: the blow, the fall, the
// light it was holding flying home, and the camera following that light to your tree.
// Driven by the frame clock, so it waits with the game when the page is hidden. Skipping only ends it early.
import { ground } from './look.js';
import { Puppet, smooth, track } from './rig.js';
import { DEATHS } from './deaths.js';
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, HOME = [0.35, 1, 1], N = [0], TILT = [[0, 0.16], [1.6, 0.18], [3.6, 0.28]], turned = a => Math.atan2(Math.sin(a), Math.cos(a));
export const WORDS = { boss: 'The hunger lets go of it.', wyrm: 'The ice remembers how to be water.', king: 'The water gives back what it was keeping.', roc: 'The sky lets out its breath.', scarab: 'The wells go quiet, and begin to fill.', hermit: 'He puts the house down.', queen: 'Far away, something small knocks back.', hunger: 'Under all that hunger, she was very small.' };
const noise = (name, p) => window.Sound?.play(name, p);
export const puppet = (life, k) => { const all = life.puppets || (life.puppets = {}); return all[k] || (all[k] = new Puppet(life, DEATHS[k]?.model || k, DEATHS[k] || DEATHS.plain)); };
// Made ahead of time, so nothing has to be built, or its shader compiled, at the moment of the last blow
export const cast = k => (k === 'hunger' ? ['hunger', 'nib'] : [k]);

export class Fall {
  // v: where the boss was last drawn, el: its colour, from: where the camera is now
  constructor(life, world, v, el, from, done) {
    const D = DEATHS[v.k] || DEATHS.plain; Object.assign(this, { life, world, v, el, done, D, t: 0, real: 0, over: false, calm, time: D.time, smooth });
    // back: a boss that can already be on her back when the last blow lands starts from there
    const near = turned(v.h + 0.75 - from.yaw); this.yaw = from.yaw + Math.max(-1.3, Math.min(1.3, near));
    this.body = puppet(life, v.k); this.body.start({ ...v, lunge: Math.max(0, Math.sin(v.bite || 0)) }, Math.sin(this.yaw - v.h) >= 0 ? 1 : -1); if (v.over > 0.5 && D.back) { this.t = D.back; this.body.skip(D.back); } this.focus = { x: v.x, z: v.z }; this.waves = []; life.fall = this; life.shake = calm ? 0 : 0.8; noise('knee');
  }
  other(k) { return puppet(this.life, k); }
  ground(x, z) { return ground(x, z); }
  at(s) { return this.was < s && this.t >= s; }
  during(a, b) { return this.t > a && this.t < b; }
  // so many a second, whatever the frame rate
  often(n) { return Math.random() < n * this.dt; }
  spark(p, n, k, o) { this.life.spark(p.x, p.y, p.z, n, k, o); }
  sound(name, p) { noise(name, p); }
  // something heavy meets the ground. p: 0 to 1, how heavy
  thud(name, p = 1, at, dust = [0.5, 0.42, 0.5]) {
    const o = this.body.where(name, at), k = this.body.size / 1.55; o.y = ground(o.x, o.z) + 0.35; if (!calm) this.life.shake = Math.max(this.life.shake, 0.35 + 0.65 * p); this.body.jolt(p); noise(p > 0.4 ? 'thud' : 'knee', p > 0.4 ? p : 0.5 + p);
    this.spark(o, Math.round(12 + 44 * p), dust, { speed: (3 + 6 * p) * k, up: 1 + 1.6 * p, size: (0.25 + 0.25 * p) * k, life: 0.8 + 0.5 * p }); if (p > 0.4) this.wave(o, (4 + 12 * p) * k, dust, 0.8 * p);
  }
  wave(o, r, k, power = 1, long = 1.4) { this.waves.push({ x: o.x, z: o.z, r, k, power, long, t: 0 }); }
  // light leaving it for your tree. from: a part's name, or a place in the model
  home(n, k = HOME, from = null, wide = 2.5, o = {}) { const p = Array.isArray(from) ? this.body.where(null, from) : this.body.where(from), a = Math.random() * 6.283, r = Math.random() * wide; p.x += Math.cos(a) * r; p.z += Math.sin(a) * r; p.y = Math.max(p.y, ground(p.x, p.z) + 0.4) + Math.random(); this.spark(p, n, k, { speed: 1.4, up: 3, size: 0.32, life: 2.8, home: 1, ...o }); }
  step(dt) {
    if (this.over) return; const T = this.time; this.real += dt; if (!this.calm) dt *= 0.28 + 0.72 * smooth(0.6, 1.4, this.real); // the last blow lands slowly, while the camera finds its place
    this.was = this.t; this.dt = dt; this.t += dt; this.body.step(dt); this.extra?.step(dt); this.D.play?.(this);
    for (const w of this.waves) w.t += dt; this.waves = this.waves.filter(w => w.t < w.long);
    const p = this.body.where(this.body.bones[0].name), k = 1 - Math.exp(-dt * 5); this.focus.x += (p.x - this.focus.x) * k; this.focus.z += (p.z - this.focus.z) * k;
    if (this.during(T.light, T.gone) && this.often(34)) this.home(3, Math.random() < 0.3 ? this.el : HOME, null, this.body.size * 1.7);
    if (this.at(T.light)) noise('release');
    if (this.at(T.land - 0.4)) { this.world.surge = 1; this.life.spark(0, 3, 0, 90, [0.4, 1, 1], { speed: 9, up: 8, size: 0.28, life: 1.8 }); }
    if (this.t >= T.end) this.end();
  }
  // the light it throws on the wood (called while life draws)
  shine(life) {
    const T = this.time, t = this.t, p = this.body.where(this.D.lamp || this.body.bones[0].name), g = this.D.shine ? track(this.D.shine, t, N, 1)[0] : 1 - smooth(1, T.light, t), rise = smooth(T.light, (T.light + T.gone) / 2, t) * (1 - smooth(T.gone - 0.4, T.gone + 0.6, t)), k = this.body.size / 1.55;
    for (const b of this.bolts || []) life.beam(...b); this.bolts = [];
    life.light(p.x, p.y + 1, p.z, 13 * k, this.el.map(c => c * g * 1.1), 9); life.light(p.x, p.y + 1, p.z, 12 * k, HOME.map(c => c * rise), 9); for (const w of this.waves) { const u = w.t / w.long; life.ring(w.x, w.z, w.r * (0.25 + 0.75 * (1 - (1 - u) ** 2)), 0.95, w.k, w.power * (1 - u)); }
  }
  // how clearly its name shows
  get words() { const from = this.D.words || 0.4; return smooth(from, from + 0.6, this.t) * (1 - smooth(this.time.end - 0.5, this.time.end, this.t)); }
  // where the camera should be: low beside the fallen, then up and over the wood to your tree
  view(tall) {
    const T = this.time, u = calm ? 0 : smooth(T.fly, T.land, this.t), arc = Math.sin(u * Math.PI), home = Math.min(106, 21 * tall * this.world.high * 0.08 + 9), away = track(this.D.away || [[0, 20]], this.t, N, 1)[0] * tall;
    return { x: this.focus.x * (1 - u), z: this.focus.z * (1 - u), d: away + (home - away) * u + arc * 16, yaw: this.yaw + (calm ? 0 : this.t * 0.05), e: track(this.D.tilt || TILT, this.t, N, 1)[0] * (1 - u) + 0.12 * u + arc * 0.3 };
  }
  end() { if (this.over) return; this.over = true; this.body.m.visible = false; if (this.extra) this.life.sleeper = this.extra; this.life.fall = null; this.done(); }
}
