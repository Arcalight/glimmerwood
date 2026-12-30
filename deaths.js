// How each boss dies, part by part. rig.js plays these and fall.js directs them.
//   bones   [name, parent, joint, how loosely it swings 0..1]; the first is the whole body, turning about its middle
//   legs    hip, knee and foot; they keep standing where they stood until `feet` lets them slide
//   bind    which bones a point of the model follows: [[name, weight], ...]
//   turn, pos, feet   keys: [seconds, x, y, z, ease]. +x turn bows forward, +z turn rolls onto its right (R) side; ease 'in' is falling
//   glow    how brightly a part still burns; life: its red edge and colour; gone: coming apart, from the ends toward `heart`
//   play    what else happens: thuds, water, sparks
// Written for a camera on its left (L); it is mirrored when the camera stands on the other side. For a new boss, add an entry
// here and a line in WORDS (fall.js). Without an entry it gets `plain`.
import { smooth } from './rig.js';
import { fall as hermitFall } from './shore.js';
const two = (y0, y1, y, a, b, rest = 1) => { const u = smooth(y0, y1, y); return [[a, (1 - u) * rest], [b, u * rest]]; };
// a point of a leg: body at the hip, then thigh, then shin. up: 0 at the hip, 1 at the foot
const leg = (name, body, up, knee = 0.5) => { const a = smooth(0, 0.16, up), b = smooth(knee - 0.14, knee + 0.14, up); return [[body, 1 - a], [name, a * (1 - b)], [name + '2', a * b]]; };
const four = (on, front, back, o) => Object.fromEntries([['FL', 1, front], ['FR', -1, front], ['BL', 1, back], ['BR', -1, back]].map(([n, s, z]) => [n, { on: z > 0 ? on[0] : on[1], hip: [s * o.gap * 0.92, o.hip, z], knee: [s * o.gap * 1.07, o.hip * o.knee, z + (z > 0 ? 0.12 : -0.16) * o.hip], foot: [s * o.gap, 0.05, z + 0.05], bend: z > 0 ? 1 : -1 }]));
const corner = p => (p.z > 0 ? 'F' : 'B') + (p.x > 0 ? 'L' : 'R');
// a chain of bones along a line: which two a point between them follows
const chain = (u, list, soft) => { let out = []; list.forEach(([n, at], i) => { const a = i ? smooth(at - soft, at + soft, u) : 1, b = i < list.length - 1 ? smooth(list[i + 1][1] - soft, list[i + 1][1] + soft, u) : 0; out.push([n, a * (1 - b)]); }); return out; };

const DUST = [0.5, 0.42, 0.5];
export const DEATHS = {
  // anything without an end of its own: it sags, rolls and comes apart
  plain: {
    time: { light: 3.2, gone: 5, fly: 4.6, land: 6.6, end: 7.8 }, bones: [['body', null, [0, 1.2, 0]]], bind: () => [['body', 1]],
    turn: { body: [[0.9, -0.12, 0, 0, 'out'], [2.1, 0.1, 0, 1.3, 'in']] }, pos: [[0.9, 0, 0, 0], [2.1, 0, -0.5, 0, 'in']], life: [[1, 1], [2.6, 0]], gone: [[2.9, 0], [5, 1]], glow: { all: [[1, 1], [2.8, 0.1]] }, play: f => { if (f.at(2.1)) f.thud('body', 1); }
  },

  // The Hollow Stag flings up its head, drops to its knees, tries once to rise, and rolls over as the fire in its ribs goes out
  boss: {
    time: { light: 5.2, gone: 7.2, fly: 6.2, land: 8.3, end: 9.5 }, heart: [0, 1.5, 0.15, 3.4], edge: [1, 0.42, 0.12], lamp: 'heart', away: [[0, 20], [2.6, 17], [4.8, 15]],
    bones: [['body', null, [0, 1.6, -0.1], 0.1], ['chest', 'body', [0, 1.8, -0.2], 0.3], ['heart', 'chest', [0, 1.5, 0.15]], ['neck', 'chest', [0, 2.05, 0.85], 0.75], ['head', 'neck', [0, 2.95, 1.25], 0.9], ['eyes', 'head', [0, 3.08, 1.6]]],
    legs: four(['chest', 'body'], 0.75, -0.95, { gap: 0.4, hip: 1.72, knee: 0.54 }),
    bind(p) {
      if (p.leg > 0) return leg(corner(p), p.z > 0 ? 'chest' : 'body', p.leg / 1.7, 0.45); if (p.glow > 1.5) return [['eyes', 1]]; if (p.glow > 1 && p.head < 0.5) return [['heart', 1]];
      if (p.head > 0.5) { const h = Math.max(smooth(2.72, 3.02, p.y), smooth(1.42, 1.6, p.z), p.y > 2.7 ? smooth(0.36, 0.5, Math.abs(p.x)) : 0), n = smooth(1.95, 2.35, p.y); return [['head', h], ['neck', (1 - h) * n], ['chest', (1 - h) * (1 - n)]]; }
      return two(-0.55, 0.15, p.z, 'body', 'chest');
    },
    turn: {
      body: [[0.5, -0.2, 0, 0, 'out'], [0.9, -0.12, 0, -0.06], [1.45, 0.4, 0.05, 0.1, 'in'], [2.3, 0.2, 0.08, 0.02, 'io'], [2.75, 0.3, 0.1, 0.22, 'in'], [3.55, 0.04, 0.2, 1.3, 'in'], [3.85, 0.04, 0.2, 1.22], [4.4, 0.04, 0.2, 1.3]],
      chest: [[0.5, -0.12, 0, 0, 'out'], [1.45, 0.12, 0, 0, 'in'], [2.3, -0.16, 0, 0], [3.55, 0.05, 0.12, 0.08, 'in'], [4.25, -0.04, 0.12, 0.03], [4.9, 0.06, 0.12, 0.1]],
      neck: [[0.45, -0.75, 0.1, 0, 'out'], [0.9, -0.55, -0.15, 0.1], [1.5, 0.2, 0.1, 0, 'in'], [2.2, -0.6, 0.35, -0.1], [2.8, 0.1, 0.2, 0, 'in'], [3.75, 0.62, 0.1, 0.1, 'in']],
      head: [[0.45, -0.5, 0, 0, 'out'], [0.9, -0.3, 0.25, 0], [1.5, 0.45, 0, 0, 'in'], [2.2, -0.35, 0.2, 0.12], [2.9, 0.4, 0.1, 0, 'in'], [3.85, 0.15, 0.35, -0.72, 'in']]
    },
    pos: [[0.5, 0, 0.06, -0.1, 'out'], [0.9, 0.05, 0, -0.05], [1.45, 0, -0.52, 0.15, 'in'], [2.3, 0, -0.38, 0.12], [2.75, 0, -0.72, 0.15, 'in'], [3.5, -0.35, -1.02, 0.15, 'in']],
    feet: {
      FL: [[0.6, 0, 0, 0], [0.95, 0.12, 0.25, 0.2], [1.45, 0.05, 0.02, -0.95, 'in'], [2.75, 0.2, 0, -0.9], [3.55, 1.0, 0.42, -0.3, 'in'], [4, 1.05, 0.2, -0.2, 'in']], FR: [[0.9, 0, 0, 0], [1.4, -0.1, 0.02, -0.85, 'in'], [2.75, 0.1, 0, -0.8], [3.55, 1.55, 0.05, 0.1, 'in']],
      BL: [[2.3, 0, 0, 0], [2.75, 0.2, 0, 0.35], [3.55, 0.95, 0.5, 0, 'in'], [4.05, 1.1, 0.16, -0.25, 'in']], BR: [[2.3, 0, 0, 0], [2.75, 0.1, 0, 0.3], [3.55, 1.6, 0.05, -0.15, 'in']]
    },
    life: [[1.5, 1], [4.6, 0]], gone: [[4.9, 0], [7.2, 1]], glow: { all: [[2.6, 1], [4.6, 0.15]], heart: [[0, 1], [0.5, 2.3], [1.5, 1.1], [2.2, 1.7], [2.9, 0.6], [3.5, 0.8], [4.2, 0.35], [4.35, 0.6], [4.9, 0]], eyes: [[2.8, 1], [3.7, 0.5], [4.7, 0]] },
    shine: [[0, 1], [0.5, 1.8], [1.5, 0.9], [2.2, 1.2], [2.9, 0.5], [4.2, 0.35], [4.9, 0]],
    play(f) {
      const fire = [1, 0.42, 0.1]; if (f.during(0, 3.4) && f.often(26)) f.spark(f.body.where('heart'), 2, fire, { speed: 2.4, up: 3.4, size: 0.2, life: 1.1 });
      if (f.at(0.05)) { f.sound('breath'); f.spark(f.body.where('heart'), 40, fire, { speed: 5, up: 5, size: 0.26, life: 1.1 }); }
      if (f.at(1.42)) f.thud('FL2', 0.45); if (f.at(1.5)) f.thud('FR2', 0.25); if (f.at(2.3)) f.sound('creak', 0.7); if (f.at(3.5)) f.thud('body', 1); if (f.at(3.82)) f.thud('head', 0.5); if (f.at(4.3)) f.sound('breath', 0.6);
      if (f.at(4.75)) f.spark(f.body.where('heart'), 26, [0.55, 0.5, 0.55], { speed: 0.9, up: 1.8, size: 0.6, life: 2.4 }); // the fire is out
      if (f.during(5, 7) && f.often(22)) f.spark(f.body.where('chest'), 2, fire, { speed: 2.4, up: 3, size: 0.14, life: 1.8 });
    }
  },

  // The White Wyrm rears to its full height, freezes there, and comes down like a felled tree. Then it melts
  wyrm: {
    time: { light: 5.3, gone: 7.6, fly: 6.6, land: 8.7, end: 9.9 }, heart: [0, 1.2, 0.3, 5.2], edge: [0.5, 0.85, 1], lamp: 'neck2', away: [[0, 21], [1.6, 24], [3.4, 20], [5.4, 18]],
    bones: [['body', null, [-0.3, 0.8, -0.5], 0.05], ['neck1', 'body', [0.08, 1.05, 0.15], 0.25], ['neck2', 'neck1', [0, 1.95, 0.68], 0.45], ['neck3', 'neck2', [0, 2.6, 0.82], 0.55], ['head', 'neck3', [0, 3.15, 0.98], 0.7], ['eyes', 'head', [0, 3.5, 1.7]], ['tail1', 'body', [0, 0.6, -1.25], 0.3], ['tail2', 'tail1', [0.6, 0.48, -2.2], 0.5], ['tail3', 'tail2', [-0.75, 0.35, -3.2], 0.7], ['armL', 'neck1', [0.45, 0.95, 0.25], 0.4], ['armR', 'neck1', [-0.45, 0.95, 0.25], 0.4]],
    bind(p) {
      if (p.glow > 1.5) return [['eyes', 1]]; if (p.y > 3.55 || p.y > 2.78 && p.z > 1.35 || p.head > 0.98 && (p.tail > 0.15 || p.z > 1.35)) return [['head', 1]];
      const on = p.head > 0.98 ? smooth(0.85, 1.1, p.z) * smooth(2.6, 2.75, p.y) : 0, arm = smooth(0.5, 0.8, Math.abs(p.x)) * smooth(1.35, 1.1, p.y) * smooth(0, 0.2, p.z), out = on ? [['head', on * 3]] : [];
      for (const [n, w] of chain(-(p.z + 1.5 * smooth(1.3, 1.9, p.y)), [['neck1', -9], ['body', -0.1], ['tail1', 1.25], ['tail2', 2.25], ['tail3', 3.25]], 0.3)) if (n !== 'neck1') out.push([n, w]); else out.push([p.x > 0 ? 'armL' : 'armR', w * arm], ...chain(p.y, [['neck1', 0], ['neck2', 1.95], ['neck3', 2.6], ['head', 3.15]], 0.22).map(([m, q]) => [m, w * q * (1 - arm)]));
      return out;
    },
    turn: {
      body: [[0.8, -0.12, 0, 0, 'out'], [2, -0.1, 0, 0.06], [2.95, 0.06, -0.1, 0.3, 'in']],
      neck1: [[0.25, 0.25, 0, 0, 'out'], [1, -0.42, 0.1, 0.05, 'io'], [2, -0.42, 0.1, 0.05], [2.25, -0.38, 0.1, 0.12], [2.95, 0.95, -0.35, 0.4, 'in'], [4.4, 1.0, -0.37, 0.42]],
      neck2: [[0.25, 0.3, 0.1, 0, 'out'], [1, -0.3, -0.1, -0.05], [2.1, -0.3, -0.1, -0.05], [3.0, 0.62, -0.4, 0.1, 'in']], neck3: [[0.25, 0.3, 0, 0, 'out'], [1, -0.2, 0.05, 0], [2.15, -0.2, 0.05, 0], [3.05, 0.1, -0.4, 0.05, 'in']],
      head: [[0.25, 0.2, 0, 0, 'out'], [1, -0.75, 0, 0, 'out'], [2.2, -0.72, 0, 0], [3.12, -1.2, -0.15, -0.3, 'in']],
      tail1: [[0.3, 0, 0.5, 0], [0.7, 0, -0.5, 0], [1.1, 0, 0.3, 0], [3, 0, 0.3, 0], [3.25, 0.16, 0.15, 0, 'out'], [3.55, 0, 0.05, 0, 'in']], tail2: [[0.4, 0, -0.7, 0], [0.8, 0, 0.7, 0], [1.2, 0, -0.35, 0], [3.1, 0, -0.35, 0], [3.4, 0.35, -0.2, 0, 'out'], [3.75, 0, -0.1, 0, 'in']],
      tail3: [[0.5, 0.2, 0.9, 0], [0.9, 0.3, -0.9, 0], [1.3, 0.1, 0.4, 0], [3.2, 0.1, 0.4, 0], [3.55, 0.8, 0.2, 0, 'out'], [4, 0, 0, 0, 'in']],
      armL: [[1, -0.7, 0, 0.35, 'out'], [2.1, -0.7, 0, 0.35], [2.9, -0.2, 0, 0.7, 'in']], armR: [[1, -0.7, 0, -0.35, 'out'], [2.1, -0.7, 0, -0.35], [2.9, -0.3, 0, -0.3, 'in']]
    },
    pos: [[0.25, 0, -0.1, 0, 'out'], [1, 0, 0.12, 0], [2.1, 0, 0.1, 0], [2.95, 0, -0.18, 0.2, 'in']],
    life: [[1.2, 1], [3.6, 0]], melt: [[4.3, 0], [7.2, 1]], gone: [[5.9, 0], [7.6, 1]], glow: { all: [[0.9, 1], [1.45, 3.4], [2, 2], [3.4, 0.7], [5, 1.6]], eyes: [[1.3, 1], [2.9, 0]] }, shine: [[0.9, 1], [1.45, 2.2], [2.2, 1], [3.6, 0.5], [6.5, 0.9], [7.6, 0]],
    play(f) {
      const ice = [0.65, 0.92, 1]; if (f.at(0.3)) f.sound('breath'); if (f.during(0.6, 1.9) && f.often(40)) f.spark(f.body.where('head'), 2, [0.7, 0.85, 1], { speed: 1.6, up: 2.6, size: 0.4, life: 1.3 }); // its last breath, freezing as it goes up
      if (f.at(1.4)) { f.sound('crack'); const p = f.body.where('neck1'); f.wave(p, 13, ice, 1); for (const n of ['neck1', 'neck2', 'neck3', 'head']) f.spark(f.body.where(n), 16, ice, { speed: 4, up: 2.5, size: 0.2, life: 1.1 }); } if (f.at(2.1)) f.sound('creak');
      if (f.at(2.95)) { f.thud('neck3', 1, null, [0.55, 0.65, 0.75]); for (const n of ['neck2', 'head']) f.spark(f.body.where(n), 34, ice, { speed: 8, up: 5, size: 0.24, life: 1.3 }); } if (f.at(3.12)) f.thud('head', 0.5, null, [0.55, 0.65, 0.75]); if (f.at(3.95)) f.thud('tail3', 0.35, null, [0.55, 0.65, 0.75]);
      if (f.at(4.6) || f.at(5.7)) f.sound('pour', 0.7); for (const [s, r] of [[4.7, 6], [5.5, 9], [6.3, 12]]) if (f.at(s)) f.wave(f.body.where('neck1'), r, [0.3, 0.7, 1], 0.6, 2.2);
      if (f.during(4.5, 7.2) && f.often(26)) { const l = ['neck1', 'neck3', 'body', 'tail1', 'tail2']; f.spark(f.body.where(l[Math.random() * l.length | 0]), 2, [0.4, 0.8, 1], { speed: 1.6, up: 1.6, size: 0.2, life: 1 }); }
    }
  },

  // The Drowned King reaches for you, loses one arm, then the other, and bows. His crown rolls off, and the mire takes him back
  king: {
    time: { light: 4.9, gone: 7.3, fly: 6.6, land: 8.7, end: 9.9 }, heart: [0, 1.6, 0.4, 3.6], edge: [0.2, 1, 0.65], lamp: 'heart', away: [[0, 20], [2.4, 18], [4.6, 16]],
    bones: [['body', null, [0, 1.5, -0.5], 0.05], ['chest', 'body', [0, 1.7, -0.1], 0.2], ['heart', 'chest', [0, 1.55, 0.62]], ['head', 'chest', [0, 2.3, 0.75], 0.6], ['eyes', 'head', [0, 2.68, 1.5]], ['crown', 'head', [0, 3.05, 0.95], 0.1]],
    legs: (() => { const q = four(['chest', 'body'], 0.95, -0.95, { gap: 1.2, hip: 1.75, knee: 0.5 }); q.FL.bend = q.FR.bend = -1; return q; })(),
    bind(p) {
      if (p.leg > 0) return leg(corner(p), p.z > 0 ? 'chest' : 'body', p.leg / 1.75, 0.45); if (p.glow > 1.5) return [['eyes', 1]]; if (p.head > 0.5) return [[p.tail < 0.1 && (p.y > 3.22 || p.y > 2.95 && p.glow > 0.05 || p.y > 2.8 && p.red) ? 'crown' : 'head', 1]];
      if (p.glow > 0.41 && p.z > 0.2 && p.tail < 0.05) return [['heart', 1]]; return two(-0.6, 0.1, p.z, 'body', 'chest');
    },
    turn: {
      body: [[0.45, -0.2, 0, 0, 'out'], [0.95, -0.24, 0.08, -0.05], [1.5, 0.1, -0.05, 0.34, 'in'], [2.3, 0, 0, 0.1], [3, 0.36, 0, 0.04, 'in'], [4.2, 0.4, 0, 0.06]],
      chest: [[0.45, -0.2, 0, 0, 'out'], [0.95, -0.22, -0.12, 0], [1.5, 0.12, 0.1, 0.1, 'in'], [2.3, -0.12, 0, 0], [3, 0.32, 0, 0, 'in']],
      head: [[0.4, -0.5, 0, 0, 'out'], [0.95, -0.25, 0, 0.05], [1.55, 0.4, 0.1, 0.12, 'in'], [2.3, -0.3, 0.12, -0.08], [3.1, 0.45, 0.05, 0.05, 'in'], [3.9, 0.5, 0.1, 0.12]]
    },
    pos: [[0.45, 0, 0.04, -0.12, 'out'], [0.95, 0, 0.06, 0], [1.5, -0.2, -0.45, 0.1, 'in'], [2.3, -0.05, -0.2, 0.08], [3, 0, -0.95, 0.35, 'in'], [4.2, 0, -1, 0.35]],
    feet: { FL: [[0.3, 0, 0, 0], [0.85, 0.1, 1.5, 0.75, 'out'], [1.15, 0, 1.35, 0.85], [1.5, 0.1, 0, 0.35, 'in'], [2.4, 0.1, 0, 0.35], [3, 0.75, 0.05, 0.95, 'in']], FR: [[1.1, 0, 0, 0], [1.5, -0.55, 0, 0.35, 'in'], [2.4, -0.4, 0, 0.3], [3, -0.7, 0.05, 1, 'in']], BL: [[2.4, 0, 0, 0], [3, 0.3, 0, 0.35, 'in']], BR: [[1.1, 0, 0, 0], [1.5, -0.2, 0, 0.1], [3, -0.35, 0, 0.35, 'in']] },
    free: { crown: { t: 2.86, to: [-0.35, 0.42, 3.0], turn: [1.95, 0.9, 0.35], fall: 0.42, roll: 1.25 } },
    life: [[1.5, 1], [4.4, 0]], sink: [[4.4, 0], [7.2, 3.1, 'in']], gone: [[6, 0], [7.4, 1]], glow: { all: [[2.4, 1], [4.6, 0.35], [6, 0.8]], heart: [[0.4, 1], [0.5, 2.4], [1.5, 1.2], [2.3, 2], [3.2, 0.7], [4.4, 0.1]], eyes: [[2.6, 1], [3.6, 0.3], [4.4, 0]], crown: [[3, 1], [4, 2.6]] }, shine: [[0, 1], [0.5, 1.7], [1.5, 0.9], [2.3, 1.3], [3.2, 0.6], [4.6, 0.5], [6, 1], [7.3, 0]],
    play(f) {
      const water = [0.2, 0.85, 0.75], mud = [0.22, 0.34, 0.26]; if (f.at(0.1)) f.sound('breath'); if (f.during(0.2, 4.4) && f.often(f.t < 3 ? 30 : 16)) f.spark(f.body.where('heart'), 3, water, { speed: 1.8, up: 0.8, size: 0.22, life: 0.9 }); // what he was keeping runs out of him
      if (f.at(1.48)) { f.thud('FL2', 0.6, null, mud); f.spark(f.body.where('FL2'), 30, water, { speed: 6, up: 4, size: 0.22, life: 1 }); f.sound('pour', 0.7); } if (f.at(2.4)) f.sound('creak');
      if (f.at(3)) { f.thud('chest', 1, null, mud); f.spark(f.body.where('head'), 60, water, { speed: 9, up: 5.5, size: 0.28, life: 1.2 }); f.sound('pour'); f.wave(f.body.where('head'), 16, water, 1, 2); } if (f.at(3.28)) f.thud('crown', 0.3, null, mud); if (f.at(3.7)) f.sound('knee', 0.4);
      for (const [s, r] of [[4.4, 8], [5.1, 10], [5.8, 12], [6.5, 9]]) if (f.at(s)) { f.wave(f.body.where('chest'), r, water, 0.7, 2.2); f.sound('pour', 0.6); } if (f.during(4.4, 7) && f.often(24)) { const p = f.body.where('chest'), a = Math.random() * 6.283, r = 1.5 + Math.random() * 3; p.x += Math.cos(a) * r; p.z += Math.sin(a) * r; p.y += 0.2; f.spark(p, 2, [0.4, 1, 0.75], { speed: 0.5, up: 2.2, size: 0.18, life: 1.1 }); }
    }
  },

  // The Dust Scarab rears too high and goes over on her back. She waves, she rocks, she nearly rights herself. Then her legs
  // fold in one after another, and the water she was carrying runs out from under her
  scarab: {
    back: 2.15, time: { light: 5.6, gone: 7.8, fly: 6.9, land: 9, end: 10.2 }, heart: [0, 1.1, -0.4, 3.4], edge: [1, 0.7, 0.3], lamp: 'body', away: [[0, 21], [1.7, 20], [4.6, 16]], tilt: [[0, 0.17], [1.8, 0.27], [4.5, 0.36]],
    bones: [['body', null, [0, 1.2, -0.3], 0.05], ['chest', 'body', [0, 1.15, 0.4], 0.25], ['head', 'chest', [0, 1, 1.35], 0.5], ['eyes', 'head', [0, 1.12, 1.92]], ['shellL', 'body', [0.16, 1.85, 0.3], 0.3], ['shellR', 'body', [-0.16, 1.85, 0.3], 0.3]],
    legs: Object.fromEntries([['F', 'chest', 1.02, 0.85, 1.05, 1.95, 1.5, 1.75, 2.15, 2.3], ['M', 'body', 1.15, 0.8, 0.05, 2.25, 1.5, 0.25, 2.65, 0.35], ['B', 'body', 1.05, 0.82, -0.95, 2.05, 1.55, -1.45, 2.4, -2.2]].flatMap(([n, on, a, b, c, d, e, f, x, z]) => [['L', 1], ['R', -1]].map(([w, s]) => [n + w, { on, hip: [a * s, b, c], knee: [d * s, e, f], foot: [x * s, 0.03, z], pole: [0.7 * s, 1, 0] }]))),
    bind(p) {
      const s = p.x > 0 ? 'L' : 'R'; if (p.leg > 0) return leg((p.z > 0.7 ? 'F' : p.z > -0.6 ? 'M' : 'B') + s, p.z > 0.7 ? 'chest' : 'body', p.leg / 1.15, 0.45); if (p.glow > 1.5) return [['eyes', 1]]; if (p.head > 0.5) return [['head', 1]];
      const u = (p.z + 2.15) / 2.55, r = Math.sin(Math.min(1, 0.14 + Math.max(0, u) * 0.92) * 2.5) ** 0.7; if (u < 1.02 && p.y > 0.72 && Math.hypot(p.x / 1.36, (p.y - 1.02) / 1.12) > r * 0.93) return [['shell' + s, 1]]; return two(0.15, 0.6, p.z, 'body', 'chest');
    },
    turn: {
      body: [[0.55, -0.42, 0, 0.08, 'out'], [0.95, -0.72, 0, 0.3, 'out'], [1.7, -0.1, 0.1, 3.3, 'in'], [2.15, 0, 0.12, 3.02], [2.55, 0, 0.13, 3.2], [2.8, 0, 0.14, 3.14], [3.3, -0.06, 0.18, 2.55, 'out'], [3.7, 0, 0.2, 3.26, 'in'], [4.1, 0, 0.2, 3.1], [4.5, 0, 0.2, 3.14]],
      chest: [[0.6, -0.22, 0, 0, 'out'], [1.7, 0.14, 0, 0, 'in'], [2.8, -0.08, 0, 0], [3.3, 0.16, 0, 0], [4.8, -0.14, 0, 0]], head: [[0.5, -0.5, 0, 0, 'out'], [1.1, -0.2, 0.2, 0], [1.75, 0.45, 0, 0, 'in'], [2.5, -0.1, 0.25, 0], [3.2, 0.4, -0.2, 0], [3.9, 0.1, 0, 0], [5, -0.42, 0.1, 0, 'in']],
      shellL: [[0.45, 0, 0, 0], [0.95, 0.55, -0.75, 0, 'out'], [1.45, 0.35, -0.6, 0], [1.75, 0, -0.12, 0, 'in'], [3.8, 0, -0.12, 0], [5, 0, -0.3, 0]], shellR: [[0.45, 0, 0, 0], [0.95, 0.55, 0.75, 0, 'out'], [1.4, 0.2, 0.35, 0], [1.6, 0, 0.1, 0, 'in'], [3.8, 0, 0.1, 0], [5, 0, 0.3, 0]]
    },
    pos: [[0.55, 0, 0.45, -0.2, 'out'], [0.95, 0, 0.75, -0.35, 'out'], [1.35, -0.6, 0.6, -0.2], [1.7, -1.1, -0.26, 0, 'in'], [3, -1.1, -0.26, 0], [3.3, -0.85, -0.14, 0, 'out'], [3.7, -1.15, -0.26, 0, 'in']],
    // on her back a left foot is on the right: from where it stood, over the top, and at last folded in above her
    feet: {
      FL: [[0.3, 0, 0, 0], [0.75, 0.2, 1.7, 0.9, 'out'], [1.35, -2.6, 3.4, 0.4], [1.75, -4.9, 2.5, 0.2], [2.2, -4.2, 3.1, -0.5], [2.6, -5, 2.4, 0.3], [3.1, -3.9, 3, -0.4], [3.7, -4.8, 2.7, 0], [4.5, -4, 2.6, -1, 'io']], FR: [[0.4, 0, 0, 0], [0.8, -0.2, 1.9, 0.8, 'out'], [1.35, 2, 1, 0.4], [1.75, 2.9, 2.4, 0], [2.3, 2.2, 3, 0.4], [2.7, 3, 2.3, -0.4], [3.3, 3.3, 1.2, 0.2, 'out'], [3.8, 2.4, 2.9, 0], [4.8, 1.5, 2.6, -0.9, 'io']],
      ML: [[0.95, 0, 0, 0], [1.4, -2.9, 3.5, 0], [1.75, -5.4, 2.5, 0.3], [2.4, -4.7, 3.1, -0.3], [2.9, -5.5, 2.3, 0.3], [3.3, -4.4, 3, 0], [3.8, -5.2, 2.6, 0], [4.75, -4.5, 2.6, -0.2, 'io']], MR: [[1, 0, 0, 0], [1.4, 2.8, 0.4, 0], [1.75, 3.6, 2.3, 0], [2.35, 2.7, 3, 0.4], [2.8, 3.6, 2.2, -0.2], [3.3, 4, 0.7, 0, 'out'], [3.8, 3, 2.8, 0], [5, 2, 2.6, -0.2, 'io']],
      BL: [[1, 0, 0, 0], [1.45, -2.7, 3.3, 0.2], [1.75, -5, 2.5, 0], [2.3, -4.3, 3, 0.6], [2.75, -5.1, 2.3, 0], [3.2, -4.2, 2.9, 0.4], [3.8, -4.8, 2.5, 0.2], [5.05, -4.2, 2.6, 1.1, 'io']], BR: [[1.1, 0, 0, 0], [1.45, 2.5, 0.4, 0], [1.75, 3.3, 2.3, 0], [2.4, 2.4, 2.9, 0.6], [2.85, 3.3, 2.2, 0], [3.3, 3.6, 0.9, 0.2, 'out'], [3.8, 2.7, 2.7, 0.2], [5.25, 1.8, 2.6, 1.1, 'io']]
    },
    life: [[2, 1], [5.2, 0]], gone: [[5.6, 0], [7.8, 1]], glow: { all: [[2.6, 1], [5, 0.3]], body: [[0.3, 1], [0.7, 2], [1.7, 1.2], [3.2, 1.9], [4, 0.8], [5.2, 0]], shellL: [[0.6, 1], [0.95, 2.4], [2, 1], [5, 0.2]], shellR: [[0.6, 1], [0.95, 2.4], [2, 1], [5, 0.2]], eyes: [[3.6, 1], [4.4, 0.5], [5.1, 0]] }, shine: [[0, 1], [0.95, 1.6], [1.8, 0.8], [3.2, 1.1], [4.4, 0.6], [5.4, 0.3]],
    play(f) {
      const sand = [0.55, 0.32, 0.18], dew = [0.3, 0.75, 1]; if (f.at(0.1)) f.sound('breath'); if (f.during(0.2, 1) && f.often(40)) f.spark(f.body.where(Math.random() < 0.5 ? 'BL2' : 'BR2'), 2, sand, { speed: 3, up: 2.5, size: 0.35, life: 0.8 }); if (f.at(0.9)) f.sound('creak');
      if (f.at(1.68)) { f.thud('body', 1, [0, 2.1, -0.4], sand); for (const n of ['shellL', 'shellR']) f.spark(f.body.where(n), 30, dew, { speed: 7, up: 5.5, size: 0.16, life: 1.2 }); } // the dew flies off her
      if (f.at(3.05)) f.sound('creak', 0.7); if (f.at(3.7)) f.thud('body', 0.45, [0, 2.1, -0.4], sand); for (const s of [4.4, 4.8, 5.1]) if (f.at(s)) f.sound('knee', 0.3);
      if (f.at(4) || f.at(5.1) || f.at(6.2)) f.sound('pour', 0.65); for (const [s, r] of [[4, 6], [4.7, 9], [5.5, 12], [6.4, 15]]) if (f.at(s)) f.wave(f.body.where('body'), r, dew, 0.75, 2.4);
      if (f.during(3.9, 7.2) && f.often(28)) { const p = f.body.where('body'), a = Math.random() * 6.283, r = 1.6 + Math.random() * 3.4; p.x += Math.cos(a) * r; p.z += Math.sin(a) * r; p.y = f.ground(p.x, p.z) + 0.2; f.spark(p, 2, [0.5, 0.9, 1], { speed: 0.6, up: 1.5, size: 0.16, life: 1.1 }); }
    }
  },

  // The Blind Queen stops, and lifts her star to listen. She beats on the ground with both hands, twice, the way moles call each
  // other. She waits. From far off something small knocks back, and she lies down with her chin on her hands to hear it better
  queen: {
    time: { light: 6.7, gone: 8.9, fly: 7.9, land: 10, end: 11.2 }, words: 6.2, heart: [0, 1.4, 0.4, 3.6], edge: [1, 0.55, 0.85], lamp: 'head', away: [[0, 21], [2.6, 18], [4.6, 15], [6.6, 16]],
    bones: [['body', null, [0, 1.2, -0.7], 0.05], ['chest', 'body', [0, 1.35, 0.1], 0.2], ['head', 'chest', [0, 1.4, 1.15], 0.4], ['star', 'head', [0, 1.1, 2.45], 0.6], ['tail', 'body', [0, 0.95, -2.1], 0.6]],
    legs: { FL: { on: 'chest', hip: [0.95, 1.1, 0.9], knee: [1.5, 0.95, 1.15], foot: [1.75, 0.35, 1.65], pole: [0.8, 0.6, 0] }, FR: { on: 'chest', hip: [-0.95, 1.1, 0.9], knee: [-1.5, 0.95, 1.15], foot: [-1.75, 0.35, 1.65], pole: [-0.8, 0.6, 0] }, BL: { on: 'body', hip: [0.78, 0.75, -1.35], knee: [0.9, 0.42, -1.5], foot: [0.85, 0.05, -1.3], bend: -1 }, BR: { on: 'body', hip: [-0.78, 0.75, -1.35], knee: [-0.9, 0.42, -1.5], foot: [-0.85, 0.05, -1.3], bend: -1 } },
    bind(p) {
      if (p.leg > 0) return leg(corner(p), p.z > 0 ? 'chest' : 'body', p.leg / (p.z > 0 ? 1.1 : 0.75), 0.45); if (p.tail > 0) return [['tail', p.tail], ['body', 1 - p.tail]];
      if (p.head > 0.5) return p.z > 2.56 ? [['star', 1]] : two(1, 1.5, p.z, 'chest', 'head'); return two(-0.5, 0.4, p.z, 'body', 'chest');
    },
    turn: {
      body: [[0.7, -0.1, 0, 0, 'out'], [1.5, -0.3, 0, 0.03, 'out'], [1.85, 0.06, 0, 0, 'in'], [2.3, -0.24, 0, -0.03, 'out'], [2.62, 0.06, 0, 0, 'in'], [3.2, 0, 0, 0], [5, 0.03, 0, 0.04], [5.8, 0.02, 0.05, 0.1, 'io']],
      chest: [[0.7, -0.14, 0, 0, 'out'], [1.5, -0.3, 0, 0, 'out'], [1.85, 0.16, 0, 0, 'in'], [2.3, -0.26, 0, 0, 'out'], [2.62, 0.16, 0, 0, 'in'], [3.3, 0, 0, 0], [5.6, 0.14, 0.05, 0]],
      head: [[0.6, -0.5, 0, 0, 'out'], [0.95, -0.45, 0.35, 0.1], [1.4, -0.35, 0, 0], [1.85, 0.3, 0, 0, 'in'], [2.3, -0.25, 0, 0], [2.62, 0.3, 0, 0, 'in'], [3.2, -0.2, -0.45, -0.15], [4, -0.25, -0.4, -0.2], [4.3, -0.55, 0.3, 0.15, 'out'], [4.9, -0.45, 0.35, 0.2], [6, 0.14, 0.12, 0.12, 'io']],
      star: [[0.6, -0.3, 0, 0, 'out'], [1.8, 0.2, 0, 0], [3.2, -0.3, 0, 0], [3.4, -0.15, 0.2, 0], [3.6, -0.3, -0.2, 0], [4.25, -0.5, 0, 0, 'out'], [4.6, -0.35, 0.25, 0], [4.9, -0.5, -0.15, 0], [6, 0, 0, 0]], tail: [[1.5, 0.4, 0, 0], [1.9, -0.2, 0, 0], [4.3, 0.3, 0.3, 0], [4.7, 0.2, -0.3, 0], [6, 0, 0.2, 0]]
    },
    pos: [[0.7, 0, 0.1, -0.1, 'out'], [1.5, 0, 0.28, -0.2, 'out'], [1.85, 0, -0.1, 0.05, 'in'], [2.3, 0, 0.22, -0.15, 'out'], [2.62, 0, -0.1, 0.05, 'in'], [3.2, 0, 0, 0], [5, 0, -0.08, 0], [6, 0, -0.55, 0.1, 'io']],
    feet: {
      FL: [[0.9, 0, 0, 0], [1.5, -0.2, 1.7, 0.1, 'out'], [1.82, 0, -0.1, 0.3, 'in'], [2.3, -0.2, 1.4, 0.15, 'out'], [2.6, 0, -0.1, 0.35, 'in'], [5, 0, -0.1, 0.35], [6, -0.95, -0.15, 1.0, 'io']], FR: [[0.9, 0, 0, 0], [1.5, 0.2, 1.7, 0.1, 'out'], [1.82, 0, -0.1, 0.3, 'in'], [2.3, 0.2, 1.4, 0.15, 'out'], [2.6, 0, -0.1, 0.35, 'in'], [5.1, 0, -0.1, 0.35], [6.1, 0.95, -0.15, 0.9, 'io']],
      BL: [[5, 0, 0, 0], [5.9, 0.35, 0, 0.1, 'io']], BR: [[5, 0, 0, 0], [5.9, -0.3, 0, 0.15, 'io']]
    },
    life: [[2.7, 1], [6, 0]], gone: [[6.8, 0], [8.9, 1]], glow: { all: [[4.2, 1], [5, 1.4], [6.6, 1]], star: [[0.4, 1], [0.8, 2], [1.8, 1], [3.2, 1.3], [4.3, 2.6], [5.4, 1.2], [6.6, 0.2]], head: [[4.2, 1], [4.8, 2.2], [6.4, 1.6], [7.6, 2.4]] }, shine: [[0, 1], [0.8, 1.4], [2.8, 0.7], [4.3, 1.5], [5.4, 1], [6.8, 0.8], [8.8, 0]],
    play(f) {
      const earth = [0.34, 0.24, 0.4], pink = [1, 0.55, 0.88]; if (f.at(0.1)) f.sound('breath', 0.8); if (f.at(1.1)) f.sound('creak', 0.6);
      for (const [s, k] of [[1.83, 1], [2.61, 0.85]]) if (f.at(s)) { f.thud('FL2', k, null, earth); f.spark(f.body.where('FR2'), 26, earth, { speed: 5, up: 4, size: 0.4, life: 1 }); const p = f.body.where('chest'); f.wave(p, 18, pink, 0.9, 2); }
      // the answer: three small knocks, each a ring from somewhere out in the dark
      for (const [s, a] of [[4.15, 0.4], [4.45, 0.6], [4.75, 0.5]]) if (f.at(s)) { f.sound('knee', 0.35); const p = f.body.where('chest').clone(), b = f.yaw + 2.4 + a; p.x += Math.sin(b) * 13; p.z += Math.cos(b) * 13; p.y = f.ground(p.x, p.z) + 0.2; f.wave(p, 5, [0.6, 0.95, 1], 0.9, 1.2); f.spark(p, 6, [0.6, 0.95, 1], { speed: 1, up: 1.6, size: 0.14, life: 1.2 }); }
      if (f.at(5.95)) { f.thud('chest', 0.3, null, earth); f.sound('breath', 0.5); } if (f.during(6, 8.6) && f.often(24)) f.spark(f.body.where(Math.random() < 0.5 ? 'head' : 'body'), 2, pink, { speed: 0.8, up: 2.2, size: 0.15, life: 2 });
    }
  },

  // The Salt Hermit loses the stump he wears, and it stands up without him (shore.js)
  hermit: hermitFall(leg),

  // The Storm Roc throws its wings wide, climbs once more, and its lightning goes out. It falls, ploughs the ground, and its wings fold last
  roc: {
    time: { light: 5.2, gone: 7.2, fly: 6.3, land: 8.4, end: 9.6 }, heart: [0, 1.9, 0.2, 4.6], edge: [0.75, 0.5, 1], away: [[0, 21], [1.5, 25], [2.8, 20], [4.6, 17]],
    bones: [['body', null, [0, 1.9, 0], 0.05], ['neck', 'body', [0, 2.2, 0.75], 0.6], ['head', 'neck', [0, 2.8, 1.25], 0.7], ['eyes', 'head', [0, 3, 1.68]], ['wingL', 'body', [0.45, 2.1, 0.4], 0.3], ['handL', 'wingL', [2.17, 2.55, 0.6], 0.5], ['tipL', 'handL', [3.45, 2.45, 0.3], 0.75], ['wingR', 'body', [-0.45, 2.1, 0.4], 0.3], ['handR', 'wingR', [-2.17, 2.55, 0.6], 0.5], ['tipR', 'handR', [-3.45, 2.45, 0.3], 0.75], ['tail', 'body', [0, 1.5, -1.05], 0.6], ['legL', 'body', [0.3, 1.2, 0], 0.7], ['legR', 'body', [-0.3, 1.2, 0], 0.7]],
    bind(p) {
      if (p.glow > 1.5) return [['eyes', 1]]; const s = p.x > 0 ? 'L' : 'R'; if (p.ph >= 9) return chain(Math.abs(p.x), [['body', 0], ['wing' + s, 0.55], ['hand' + s, 2.17], ['tip' + s, 3.45]], 0.3);
      if (p.head > 0.5) return chain(p.y, [['body', 0], ['neck', 2.25], ['head', 2.8]], 0.15); if (p.tail > 0) return [['tail', 1]]; return Math.abs(p.x) > 0.12 && p.z > -0.25 ? two(0.9, 1.15, p.y, 'leg' + s, 'body') : [['body', 1]];
    },
    turn: {
      body: [[0.35, -0.55, 0, 0, 'out'], [0.8, -0.35, 0, 0.05], [1.5, -0.75, 0.1, 0.1, 'out'], [2.1, 0.25, 0.4, 0.45, 'in'], [2.75, 0.62, 0.8, 0.75, 'io'], [2.95, 0.05, 0.85, 0.5, 'out'], [3.6, 0.05, 1.1, 0.34, 'out']],
      neck: [[0.35, -0.5, 0, 0, 'out'], [1.5, -0.35, 0, 0], [2.6, -0.4, 0, -0.2], [2.95, 0.5, -0.2, 0, 'in'], [3.7, -0.15, -0.3, 0], [4.35, 0.62, -0.35, -0.1, 'in']], head: [[0.35, -0.5, 0, 0, 'out'], [1.5, 0.1, 0, 0], [2.95, 0.4, 0, 0.1, 'in'], [3.7, -0.1, -0.2, 0], [4.4, 0.25, -0.4, 0.25, 'in']],
      wingL: [[0.35, 0, -0.15, 0.75, 'out'], [0.75, 0, 0, 0.6], [1.1, 0, 0.1, -0.75, 'io'], [1.55, 0, 0, 0.1, 'out'], [2.2, 0, 0.35, 0.8], [2.75, 0, 0.4, 0.95], [3.3, 0.05, 0.1, 0.72], [4.05, 0.1, 0.2, -0.55, 'in']], handL: [[0.35, 0, 0, 0.25, 'out'], [1.1, 0, 0, -0.35], [1.55, 0, 0, 0.1], [2.3, 0, 0.5, -0.5], [2.75, 0, 0.6, -0.4], [3.5, 0, 0.6, -0.75], [4.15, 0, 0.35, 0.02, 'in']], tipL: [[0.35, 0, 0, 0.3, 'out'], [1.1, 0, 0, 0.35], [2.3, 0, 0.4, 0.4], [3.5, 0, 0.4, -0.5], [4.25, 0, 0.25, 0.1, 'in']],
      wingR: [[0.35, 0, 0.15, -0.75, 'out'], [0.75, 0, 0, -0.6], [1.1, 0, -0.1, 0.75, 'io'], [1.55, 0, 0, -0.1, 'out'], [2.2, 0, -0.35, -0.9], [2.72, 0, -0.4, -1.05], [3.05, 0.1, -0.25, -0.5, 'in']], handR: [[0.35, 0, 0, -0.25, 'out'], [1.1, 0, 0, 0.35], [1.55, 0, 0, -0.1], [2.3, 0, -0.5, 0.4], [3.1, 0, -0.45, 0.2, 'in']], tipR: [[0.35, 0, 0, -0.3, 'out'], [1.1, 0, 0, -0.35], [2.3, 0, -0.4, -0.4], [3.2, 0, -0.3, 0, 'in']],
      tail: [[0.35, 0.5, 0, 0, 'out'], [1.5, 0.3, 0, 0], [2.7, 0.5, 0, 0.2], [3, -0.25, 0, 0, 'in'], [3.6, 0.05, 0, 0]], legL: [[0.35, -0.5, 0, 0.2, 'out'], [1.5, 0.7, 0, 0], [2.7, 0.5, 0, 0], [3.1, 1.3, 0, 0.3, 'in']], legR: [[0.35, -0.7, 0, -0.2, 'out'], [1.5, 0.8, 0, 0], [2.7, 0.9, 0, 0], [3.1, 1.3, 0, -0.2, 'in']]
    },
    pos: [[0.35, 0, 0.15, -0.35, 'out'], [0.8, 0, -0.1, -0.2], [1.55, 0, 1.35, 0, 'out'], [2.75, -0.35, -1.2, 0.7, 'in'], [2.95, -0.4, -0.95, 1.1, 'out'], [3.15, -0.42, -1.2, 1.4, 'in'], [3.8, -0.45, -1.25, 1.85, 'out']], lift: [[0, 1], [1.55, 1], [2.75, 0, 'in']], flap: [[0, 1], [0.3, 0]], drape: [[2.2, 0], [2.9, 1]],
    life: [[1.5, 1], [4.2, 0]], gone: [[4.9, 0], [7.2, 1]], glow: { all: [[0, 1], [0.35, 2.6], [0.8, 1.4], [1.1, 2.4], [1.5, 1.2], [1.65, 0.15], [1.8, 0.9], [1.95, 0.1], [2.2, 0.45], [2.5, 0.04]], eyes: [[2.8, 1], [4.4, 0]] }, shine: [[0, 1], [0.35, 2.2], [0.8, 1], [1.1, 1.8], [1.65, 0.3], [1.8, 1], [2.1, 0.2]],
    play(f) {
      const spark = [0.8, 0.65, 1], plume = [0.42, 0.34, 0.75], arc = (a, b, w) => { const p = f.body.where(a), q = f.body.where(b); f.arcs.push([p, q, w]); };
      f.arcs = []; if (f.during(0.05, 0.75) && Math.random() < 0.6) { arc('tipL', 'head', 0.26); arc('tipR', 'head', 0.26); } if (f.during(1.6, 2.4) && Math.random() < 0.22) arc('handL', 'tipR', 0.16);
      for (const [p, q, w] of f.arcs) { let a = [p.x, p.y, p.z]; for (let i = 1; i <= 6; i++) { const u = i / 6, j = i < 6 ? 0.9 : 0, b = [p.x + (q.x - p.x) * u + (Math.random() - 0.5) * j, p.y + (q.y - p.y) * u + (Math.random() - 0.5) * j, p.z + (q.z - p.z) * u + (Math.random() - 0.5) * j]; (f.bolts || (f.bolts = [])).push([a, b, spark, w]); a = b; } }
      if (f.at(0.08)) f.sound('fizzle', 1.4); if (f.at(1.05)) f.sound('breath'); if (f.at(1.62) || f.at(1.8)) f.sound('fizzle', 0.7);
      if (f.during(1.7, 2.75) && f.often(30)) f.spark(f.body.where(Math.random() < 0.5 ? 'handL' : 'handR'), 1, plume, { speed: 1, up: 1.2, size: 0.34, life: 1.6 });
      if (f.at(2.76)) { f.thud('body', 1); f.spark(f.body.where('body'), 46, plume, { speed: 6, up: 5.5, size: 0.42, life: 2 }); f.spark(f.body.where('body'), 24, spark, { speed: 9, up: 5, size: 0.18, life: 0.8 }); } if (f.during(2.8, 3.6) && f.often(40)) f.spark(f.body.where('neck'), 2, DUST, { speed: 3, up: 1.6, size: 0.42, life: 0.9 });
      if (f.at(3.05)) f.thud('handR', 0.35); if (f.at(4.1)) { f.thud('handL', 0.5); f.spark(f.body.where('tipL'), 16, plume, { speed: 3, up: 3, size: 0.4, life: 1.8 }); } if (f.at(4.45)) f.sound('breath', 0.5);
      if (f.during(5, 7) && f.often(26)) { const l = ['tipL', 'handL', 'tipR', 'body', 'tail']; f.spark(f.body.where(l[Math.random() * l.length | 0]), 2, plume, { speed: 2.6, up: 3.4, size: 0.36, life: 1.8 }); } // it goes the way feathers go
    }
  }
};

// The Old Hunger rears once more and comes down. Its legs give way one at a time, and the seven coals on its back go out and fly
// home, one tree at a time. What is left of it crumbles, and there is Nib, small enough to sleep in a root.
const COAL = [[0, 0.75], [-0.62, 0.35], [0.66, 0.1], [-0.05, -0.3], [-0.72, -0.75], [0.62, -0.9], [0, -1.55]], COLOUR = [[0.18, 0.9, 1], [1, 0.42, 0.12], [0.62, 0.86, 1], [0.45, 1, 0.38], [1, 0.65, 0.19], [0.75, 0.54, 1], [1, 0.89, 0.48]], OUT = [2.5, 2.95, 3.4, 3.85, 4.55, 5, 5.5];
const STEP = [[1, 1.25], [-0.35, 1.45], [-1.6, 1.15]], six = (x, z) => ({ knee: [x * 1.6, 1.25, z + 0.2], foot: [x * 1.45, 0.05, z + 0.4] });
DEATHS.hunger = {
  time: { light: 6, gone: 7.6, fly: 10.6, land: 12.9, end: 14.2 }, words: 7.4, heart: [0, 1, 0.2, 4.8], edge: [1, 0.2, 0.42], away: [[0, 30], [1, 33], [3, 29], [6, 26], [8.6, 11], [10.4, 10]],
  bones: [['body', null, [0, 1.9, -0.6], 0.05], ['head', 'body', [0, 1.9, 1], 0.4], ['mouth', 'head', [0, 1.58, 2.4]], ['eyes', 'head', [0, 2.4, 2]], ['roots', 'body', [0, 1.2, -2.2], 0.6], ...COAL.map(([x, z], i) => ['coal' + i, 'body', [x * 1.35, 4, z - 0.18]])],
  legs: Object.fromEntries(STEP.flatMap(([z, x], i) => [['leg' + i + 'L', 1], ['leg' + i + 'R', -1]].map(([n, s]) => [n, { on: 'body', hip: [x * 0.75 * s, 1.75, z], ...Object.fromEntries(Object.entries(six(x, z)).map(([k, p]) => [k, [p[0] * s, p[1], p[2]]])), bend: 0.4 }]))),
  bind(p) {
    if (p.leg > 0) { const s = p.x > 0 ? 'L' : 'R'; return leg('leg' + Math.max(0, Math.min(2, Math.round((p.ph - (p.x > 0 ? 0 : Math.PI)) / 2.1))) + s, 'body', p.leg, 0.5); } if (p.glow > 1.5) return [['eyes', 1]];
    if (p.head > 0.5) return p.glow > 0.5 ? [['mouth', 1]] : two(0.75, 1.45, p.z, 'body', 'head'); if (p.glow > 0.8) { let b = 0, d = 9; COAL.forEach(([x, z], i) => { const q = Math.hypot(p.x - x * 1.35, p.z - z + 0.18); if (q < d) { d = q; b = i; } }); return [['coal' + b, 1]]; }
    return p.tail > 0.15 && p.z < -2 ? two(2.1, 2.5, -p.z, 'body', 'roots') : [['body', 1]];
  },
  turn: {
    body: [[0.9, -0.5, 0, 0, 'out'], [1.4, -0.46, 0.05, 0.04], [1.85, 0.16, 0, 0, 'in'], [2.5, 0.02, 0, 0], [2.9, 0.12, 0, 0.2, 'in'], [3.5, 0.02, 0, 0.1], [3.9, 0.2, 0, -0.12, 'in'], [4.7, 0.1, 0, -0.04], [5.15, 0.05, 0, 0.07, 'in']],
    head: [[0.9, -0.55, 0, 0, 'out'], [1.4, -0.6, 0.12, 0], [1.9, 0.35, 0, 0, 'in'], [2.6, 0, 0.12, 0], [3, 0.15, -0.1, 0.1, 'in'], [3.6, -0.2, -0.12, 0], [4.6, -0.28, 0, 0], [5.3, 0.3, 0.05, 0.08, 'in'], [5.8, 0.24, 0.05, 0.08], [6.3, 0.32, 0.05, 0.08]],
    roots: [[0.9, 0.4, 0, 0], [1.9, -0.4, 0, 0, 'in'], [2.4, 0.1, 0, 0], [5.2, 0.25, 0, 0]]
  },
  pos: [[0.9, 0, 0.25, -0.35, 'out'], [1.4, 0, 0.25, -0.35], [1.85, 0, -0.35, 0.2, 'in'], [2.5, 0, -0.12, 0.15], [2.9, 0, -0.32, 0.15, 'in'], [3.5, 0, -0.25, 0.15], [3.9, 0, -0.55, 0.2, 'in'], [4.7, 0, -0.5, 0.2], [5.15, 0, -1, 0.25, 'in'], [6, 0, -1.05, 0.25], [7.6, 0, -1.35, 0.25]],
  feet: { leg0L: [[0.2, 0, 0, 0], [0.9, 0.1, 1.9, 0.5, 'out'], [1.4, 0.1, 1.9, 0.5], [1.85, 0, 0, 0.2, 'in'], [3.6, 0, 0, 0.2], [3.9, 0.7, 0, 0.6, 'in']], leg0R: [[0.2, 0, 0, 0], [0.9, -0.1, 1.7, 0.45, 'out'], [1.4, -0.1, 1.7, 0.45], [1.85, 0, 0, 0.2, 'in'], [2.55, 0, 0, 0.2], [2.9, -0.8, 0, 0.5, 'in']], leg1L: [[4.8, 0, 0, 0], [5.15, 0.8, 0, 0, 'in']], leg1R: [[3.6, 0, 0, 0], [3.95, -0.7, 0, 0.1, 'in']], leg2L: [[3.6, 0, 0, 0], [4, 0.6, 0, -0.4, 'in']], leg2R: [[4.8, 0, 0, 0], [5.15, -0.7, 0, -0.5, 'in']] },
  life: [[2, 1], [5.6, 0]], gone: [[5.9, 0], [7.7, 1]], glow: { all: [[2, 1], [5.5, 0.2]], mouth: [[0.5, 1], [1.1, 2], [2, 0.9], [4.8, 0.5], [5.9, 0]], eyes: [[4.6, 1], [5.7, 0]], ...Object.fromEntries(OUT.map((t, i) => ['coal' + i, [[t - 0.3, 1], [t, 3], [t + 0.35, 0]]])) }, shine: [[0, 1], [1.1, 1.8], [2, 1], [5.6, 0.1]],
  play(f) {
    if (f.at(0.15)) f.sound('breath', 1.3); if (f.at(1.85)) f.thud('body', 0.85, [0, 0, 1.6]); if (f.at(2.9)) f.thud('leg0R2', 0.45); if (f.at(3.92)) { f.thud('leg0L2', 0.5); } if (f.at(3.98)) f.thud('leg2L2', 0.3); if (f.at(4.7)) f.sound('creak'); if (f.at(5.15)) f.thud('body', 1); if (f.at(5.7)) f.sound('breath', 0.7);
    OUT.forEach((t, i) => { if (f.at(t)) { f.home(20, COLOUR[i], 'coal' + i, 0.4, { size: 0.42, up: 4 }); f.sound('fizzle', 0.4); } });
    if (f.during(5.9, 7.6) && f.often(46)) { const p = f.body.where('body', [(Math.random() - 0.5) * 3, 1.8 + Math.random() * 1.6, (Math.random() - 0.5) * 5]); f.spark(p, 2, [0.4, 0.3, 0.4], { speed: 1.6, up: 0.6, size: 0.55, life: 1.4 }); }
    // she was in there all along
    if (f.at(5.9)) { f.extra = f.other('nib'); f.extra.start({ x: f.focus.x, z: f.focus.z, y: f.ground(f.focus.x, f.focus.z), h: f.yaw - 0.5 * f.body.side, size: 1.05, ph: 0 }, f.body.side); f.extra.hit = 0; }
    if (f.extra && f.at(9.9)) f.sound('breath', 0.3);
  }
};
// Nib, as she was: she looks at herself, looks up at you, turns round and goes to sleep
const NIB = { gap: 0.34, hip: 0.62, knee: 0.56 };
DEATHS.nib = {
  model: 'gnaw', time: {}, heart: [0, 0.8, 0, 2.4],
  bones: [['body', null, [0, 0.8, -0.3], 0.05], ['chest', 'body', [0, 0.9, -0.05], 0.1], ['neck', 'chest', [0, 0.82, 0.45], 0.2], ['head', 'neck', [0, 0.76, 0.85], 0.3], ['eyes', 'head', [0, 0.87, 1.17]], ['tail', 'body', [0, 0.6, -0.95], 0.3], ['tail2', 'tail', [0.05, 0.33, -1.45], 0.4], ['tail3', 'tail2', [0, 0.32, -1.9], 0.5]], legs: four(['chest', 'body'], 0.42, -0.6, NIB),
  bind(p) { if (p.leg > 0) return leg(corner(p), p.z > 0 ? 'chest' : 'body', p.leg / 0.62, 0.45); if (p.glow > 1.5) return [['eyes', 1]]; if (p.head > 0.5) return two(0.7, 1, p.z, 'neck', 'head'); if (p.z < -0.9 && p.tail > 0) return chain(-p.z, [['body', 0], ['tail', 0.98], ['tail2', 1.45], ['tail3', 1.9]], 0.15); return two(-0.35, 0.25, p.z, 'body', 'chest'); },
  // the clock starts when the great shape begins to crumble
  turn: {
    body: [[2.6, 0, 0, 0], [3.3, 0, 0.5, 0], [4.1, -0.16, 0.9, 0.12]], chest: [[1.2, 0.1, 0, 0], [1.9, -0.1, 0, 0], [2.6, -0.05, 0, 0], [3.4, 0.1, 0.5, 0], [4.2, 0.2, 0.8, 0.05]],
    neck: [[0, 0.5, 0, 0], [1.1, 0.5, 0.3, 0], [1.9, -0.45, -0.1, 0], [2.7, -0.45, -0.1, 0], [3.4, 0.1, 0.6, 0], [4.3, 0.26, 0.8, 0]], head: [[0, 0.2, 0, 0], [0.7, 0.2, 0.3, 0], [1.2, 0.2, -0.2, 0], [1.9, -0.25, 0, 0.12], [2.7, -0.25, 0, 0.12], [3.4, 0.1, 0.4, 0], [4.3, 0.1, 0.75, 0.15]],
    tail: [[1.5, 0, 0.2, 0], [2.5, 0, -0.2, 0], [4.3, 0, -1, 0]], tail2: [[2.5, 0, 0.2, 0], [4.4, 0, -1.1, 0]], tail3: [[2.5, 0, 0.2, 0], [4.5, 0, -0.9, 0]]
  },
  pos: [[2.7, 0, 0, 0], [4.1, 0, -0.46, 0]], feet: { FL: [[2.8, 0, 0, 0], [4, -0.12, 0, -0.05]], FR: [[2.8, 0, 0, 0], [4, 0.1, 0, 0.1]], BL: [[2.8, 0, 0, 0], [4, 0, 0, 0.35]], BR: [[2.8, 0, 0, 0], [4, 0, 0, 0.35]] },
  life: [[0, 0]], glow: { all: [[0, 0]], eyes: [[2.9, 1], [4.4, 0]] }
};
