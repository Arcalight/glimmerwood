// Old growth: how the beasts, the trees and the forest floor of Glimmerwood are drawn, the way a naturalist would.
// (Andrew's choice from three looks, 29 December 2026.) Fur, scutes, bark, moss and fern, all still made in code.
// Everything comes in two versions: the full one, and a light one (Geo.lite) for far away and for low quality.
import * as THREE from 'three';
import { wilds } from './wilds.js';
import { basin } from './basin.js';
import { shore } from './shore.js';
import { under } from './under.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), HEAD = [0, 0, 1, 0], pairs = f => { f(1); f(-1); };
const hex = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; }, mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
// beasts that wear this look (life.js lights them from both sides, and keeps their red edge to the very rim)
export const COATED = ['gnaw', 'cinder', 'snap', 'boss', 'hunger', 'hop', 'shell', 'wolf', 'elk', 'leech', 'heron', 'drake', 'ram', 'wyrm', 'king', 'roc', 'moth', 'kit', 'mud', 'crag', 'asp', 'scorp', 'scarab', 'skip', 'gloom', 'angler', 'queen', 'newt', 'ray', 'tusk', 'hermit', 'pip'];

export function growth({ Geo, curve, rand, reseed }) {
  // hair laid over a tube: small blades that follow its skin backwards. arc: how far down the sides it reaches, 0..PI
  const fur = (g, pts, r, n, o) => {
    if (Geo.lite) { n = Math.round(n * 0.15); o = { ...o, wide: (o.wide || 0.2) * 2.6 }; }
    const root = hex(o.col), tip = hex(o.tip || o.col), L = pts.length - 1, t = V(0, 0, 0), side = V(0, 0, 0), up = V(0, 0, 0), out = V(0, 0, 0), d = V(0, 0, 0), b = V(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const u = (o.from || 0) + ((o.to ?? 1) - (o.from || 0)) * (i + rand(0, 1)) / n, k = Math.min(L - 1, Math.floor(u * L)), f = u * L - k, a = rand(-1, 1) * (o.arc ?? 2.2), at = pts[k].clone().lerp(pts[k + 1], f);
      t.subVectors(pts[k + 1], pts[k]).normalize(); side.crossVectors(V(0, 1, 0), t).normalize(); up.crossVectors(t, side); out.copy(up).multiplyScalar(Math.cos(a)).addScaledVector(side, Math.sin(a));
      const R = r(u), l = (typeof o.len === 'function' ? o.len(u, a) : o.len) * rand(0.7, 1.3), p = at.addScaledVector(out, R * 0.95); d.copy(t).multiplyScalar(-1).addScaledVector(out, o.lift ?? 0.45).addScaledVector(V(0, -1, 0), 0.25 * Math.abs(Math.sin(a))).normalize(); b.crossVectors(d, out).normalize().multiplyScalar(l * (o.wide || 0.2));
      const shade = 0.55 + 0.45 * Math.cos(a * 0.7), c0 = mixc([0, 0, 0], root, shade * rand(0.75, 1.1)), c1 = mixc([0, 0, 0], tip, shade * rand(0.8, 1.2)), w = (typeof o.w === 'function' ? o.w(u) : o.w) || [0, 0, 0, 0], N = [out.x, out.y, out.z], e = p.clone().addScaledVector(d, l), m = p.clone().addScaledVector(d, l * 0.5).addScaledVector(out, l * 0.1);
      const q = [g.vert(p.x - b.x * 0.7, p.y - b.y * 0.7, p.z - b.z * 0.7, { glow: -0.001 }, c0, w, N), g.vert(p.x + b.x * 0.7, p.y + b.y * 0.7, p.z + b.z * 0.7, { glow: -0.001 }, c0, w, N), g.vert(m.x + b.x, m.y + b.y, m.z + b.z, { glow: -0.001 }, mixc(c0, c1, 0.5), w, N), g.vert(m.x - b.x, m.y - b.y, m.z - b.z, { glow: -0.001 }, mixc(c0, c1, 0.5), w, N), g.vert(e.x, e.y, e.z, { glow: -0.001 }, c1, w, N)];
      g.i.push(q[0], q[1], q[2], q[0], q[2], q[3], q[3], q[2], q[4]);
    }
  };
  // a leg with a haunch, a joint and a foot that stands on toes
  const leg = (g, s, z, ph, o) => {
    const x = s * o.gap, h = o.hip, back = z < 0 ? -1 : 1, w = u => [u * h, ph, 0, 0], F = [h, ph, 0, 0];
    g.ball(V(x * 0.86, h * 1.02, z), [o.r * 1.35, o.r * 2.1, o.r * 1.9], { seg: 9, col: o.col, col2: o.top || o.col, w: [0.1, ph, 0, 0] });
    g.tube(curve([V(x * 0.92, h, z), V(x * 1.06, h * 0.56, z + 0.12 * h * back), V(x * 1.02, h * 0.26, z - 0.13 * h * (back < 0 ? 1.5 : 0.4)), V(x, 0.09, z + 0.02)], 9), [o.r * 1.45, o.r * 1.15, o.r * 0.62, o.r * 0.6, o.r * 0.72], { seg: 8, col: o.top || o.col, col2: o.foot, w });
    if (o.hoof) { for (const k of [-1, 1]) g.tube([V(x + k * o.r * 0.36, 0.2, z + 0.02), V(x + k * o.r * 0.45, 0.02, z + o.r * 0.5)], [o.r * 0.42, o.r * 0.6], { seg: 6, col: o.foot, w: F }); return; }
    g.ball(V(x, 0.08, z + o.r * 0.5), [o.r * 0.95, 0.09, o.r * 1.25], { seg: 8, col: o.foot, w: F });
    for (let i = -1; i < 2; i++) g.tube([V(x + i * o.r * 0.55, 0.12, z + o.r * 1.2), V(x + i * o.r * 0.75, 0.1, z + o.r * 1.9), V(x + i * o.r * 0.8, 0, z + o.r * 2.25)], [o.r * 0.32, o.r * 0.22, 0.005], { seg: 5, col: o.claw || '#c8b090', w: F });
  };
  const eye = (g, x, y, z, r, col, lid) => pairs(s => { g.ball(V(x * s, y, z), [r, r * 0.75, r * 0.8], { seg: 7, col, glow: 1.7, w: HEAD }); g.tube([V(x * s * 0.55, y + r * 1.1, z + r * 0.9), V(x * s * 1.05, y + r * 1.25, z + r * 0.5), V(x * s * 1.3, y + r * 0.6, z - r * 1.2)], [r * 0.5, r * 0.75, r * 0.3], { seg: 5, col: lid, w: HEAD }); });
  const NEW = {
    gnaw() {
      const g = new Geo(), d = '#2a1b2c', c = '#6a4238', b = '#8f6450'; reseed(51);
      const line = curve([V(0, 0.6, -1), V(0, 0.95, -0.5), V(0, 0.98, 0.05), V(0, 0.78, 0.62)], 14), fat = u => 0.2 + 0.4 * Math.sin(Math.min(1, u * 0.95 + 0.12) * 2.7); g.tube(line, fat, { seg: 12, col: d, col2: c });
      fur(g, line, fat, 520, { col: d, tip: '#7d4c3e', len: (u, a) => 0.24 + 0.12 * Math.max(0, Math.cos(a)), arc: 2.5 });
      const neck = curve([V(0, 0.8, 0.45), V(0, 0.8, 0.8), V(0, 0.72, 1.05)], 6), nr = u => 0.36 - 0.07 * u; g.tube(neck, nr, { seg: 11, col: c, col2: b, w: HEAD }); fur(g, neck, nr, 170, { col: '#3a2430', tip: '#9a6248', len: 0.26, arc: 2.6, w: HEAD });
      // a long scarred snout over an open jaw
      g.tube(curve([V(0, 0.76, 0.95), V(0, 0.74, 1.2), V(0, 0.64, 1.52)], 7), [0.27, 0.2, 0.13], { seg: 10, col: b, col2: '#a5776a', w: HEAD }); g.ball(V(0, 0.66, 1.57), [0.085, 0.07, 0.06], { seg: 7, col: '#1a0f16', w: HEAD });
      g.tube(curve([V(0, 0.56, 0.98), V(0, 0.42, 1.2), V(0, 0.4, 1.38)], 5), [0.2, 0.13, 0.07], { seg: 8, col: c, col2: b, w: HEAD }); g.ball(V(0, 0.53, 1.2), [0.13, 0.07, 0.2], { seg: 8, col: '#5a1420', w: HEAD });
      pairs(s => {
        g.tube([V(0.055 * s, 0.6, 1.5), V(0.065 * s, 0.42, 1.56), V(0.055 * s, 0.26, 1.48)], [0.055, 0.05, 0.02], { seg: 5, col: '#e8b86a', col2: '#fff0c8', w: HEAD }); g.tube([V(0.045 * s, 0.42, 1.36), V(0.05 * s, 0.56, 1.44)], [0.04, 0.01], { seg: 5, col: '#e8c890', w: HEAD });
        for (let i = 0; i < 3; i++) g.tube([V(0.13 * s, 0.6, 1.4 - i * 0.1), V(0.13 * s, 0.5, 1.41 - i * 0.1)], [0.025, 0.003], { seg: 4, col: '#fff0c8', w: HEAD });
        g.sheet(V(0.2 * s, 0.94, 0.86), [V(0.26 * s, 1.24, 0.92), V(0.42 * s, 1.36, 0.8), V(0.36 * s, 1.2, 0.74), V(0.46 * s, 1.1, 0.7), V(0.3 * s, 0.9, 0.72)], { col: '#7a3a3c', col2: d, w: HEAD }); // torn ears
        for (let i = 0; i < 3; i++) g.tube([V(0.1 * s, 0.64, 1.46), V(0.4 * s, 0.7 - i * 0.1, 1.5 - i * 0.05)], [0.01, 0.002], { seg: 3, col: '#b89a8a', w: HEAD });
      });
      for (let i = 0; i < 17; i++) { const u = 0.12 + 0.8 * i / 16, p = line[Math.round(u * 14)], x = (i % 3 - 1) * 0.13, l = 0.42 + 0.3 * Math.sin(u * 3); g.tube([V(x, p.y + fat(u) * 0.9, p.z), V(x * 1.6, p.y + fat(u) + l * 0.6, p.z - l * 0.35), V(x * 2, p.y + fat(u) + l, p.z - l * 0.85)], [0.045, 0.03, 0.003], { seg: 5, col: '#1c1220', col2: '#ff6a3a', glow: 0.14 }); }
      for (const [s, z, ph] of [[1, 0.42, 0], [-1, 0.42, Math.PI], [1, -0.6, Math.PI], [-1, -0.6, 0]]) leg(g, s, z, ph, { gap: 0.34, hip: 0.62, r: z > 0 ? 0.13 : 0.155, col: d, top: '#4a2c30', foot: '#8a5a50' });
      g.tube(curve([V(0, 0.6, -0.95), V(0.12, 0.36, -1.5), V(-0.06, 0.3, -2), V(0.05, 0.5, -2.4)], 12), u => 0.1 * (1 - 0.85 * u) * (1 + 0.12 * Math.sin(u * 70)), { seg: 6, col: '#7a4a48', col2: '#b07a70', w: u => [0, 0, 0, u] }); eye(g, 0.17, 0.87, 1.17, 0.062, '#ffb02a', '#2a1822'); return g;
    },
    cinder() {
      const g = new Geo(), d = '#1c1420', c = '#46252c', E = '#ff6a1f'; reseed(52);
      const line = curve([V(0, 0.82, -1.1), V(0, 1.02, -0.55), V(0, 1.26, 0.12), V(0, 1, 0.82)], 14), fat = u => 0.26 + 0.52 * Math.sin(Math.min(1, u * 0.86 + 0.1) * 2.55); g.tube(line, fat, { seg: 13, col: d, col2: c });
      fur(g, line, fat, 520, { col: '#1a1018', tip: '#70382e', len: (u, a) => 0.24 + (u > 0.45 ? 0.2 : 0), arc: 2.5, lift: 0.35 });
      const neck = curve([V(0, 1, 0.65), V(0, 0.9, 1), V(0, 0.78, 1.28)], 6), nr = u => 0.5 - 0.17 * u; g.tube(neck, nr, { seg: 11, col: c, col2: '#6a3a34', w: HEAD }); fur(g, neck, nr, 260, { col: '#241218', tip: '#9a4c30', len: 0.36, arc: 2.6, lift: 0.4, w: HEAD });
      // a stiff crest burning from the brow to the hips
      const crest = curve([V(0, 0.86, -0.9), V(0, 1.1, -0.45), V(0, 1.42, 0.15), V(0, 1.2, 0.7), V(0, 1.02, 1.05)], 14); for (let i = 0; i < 46; i++) { const u = i / 45, p = crest[Math.round(u * 14)], x = rand(-0.12, 0.12), l = 0.35 + 0.45 * Math.sin(u * 2.8), y = p.y + (u < 0.6 ? 0.42 : 0.28); g.tube([V(p.x + x, y - 0.1, p.z + rand(-0.05, 0.05)), V(x * 1.8, y + l * 0.55, p.z - l * 0.4), V(x * 2.3, y + l * 0.8, p.z - l)], [0.055, 0.04, 0.003], { seg: 4, col: '#2a1218', col2: E, glow: 0.3 }); }
      // coal plates on the shoulder, hot in the gaps
      pairs(s => { g.ball(V(0.5 * s, 1.16, 0.26), [0.2, 0.36, 0.42], { seg: 9, col: E, glow: 0.5 }); for (const [y, z, r] of [[1.42, 0.3, 0.2], [1.26, 0.02, 0.21], [1.2, 0.48, 0.22], [0.98, 0.2, 0.22], [0.92, 0.54, 0.17], [1.06, -0.22, 0.17]]) g.ball(V((0.6 - Math.abs(y - 1.15) * 0.45) * s, y, z), [0.12, r, r * 1.05], { seg: 6, col: '#120c14', col2: '#3a2a30', bump: 0.22 }); });
      g.tube(curve([V(0, 0.8, 1.2), V(0, 0.68, 1.5), V(0, 0.58, 1.82)], 6), [0.34, 0.24, 0.2], { seg: 11, col: '#5a3230', col2: '#8a5a4c', w: HEAD }); g.ball(V(0, 0.58, 1.85), [0.2, 0.17, 0.06], { seg: 11, col: '#a8705e', w: HEAD }); g.tube([V(0, 0.52, 1.25), V(0, 0.4, 1.68)], [0.2, 0.09], { seg: 8, col: '#4a2828', w: HEAD });
      pairs(s => {
        g.ball(V(0.08 * s, 0.59, 1.9), [0.045, 0.055, 0.03], { seg: 6, col: '#1a0a0c', w: HEAD });
        g.tube(curve([V(0.17 * s, 0.5, 1.5), V(0.42 * s, 0.42, 1.72), V(0.52 * s, 0.66, 1.98), V(0.4 * s, 1.0, 2.02)], 9), [0.095, 0.085, 0.06, 0.005], { seg: 7, col: '#8a745c', col2: '#fff0d8', ridge: 0.08, twist: 9, w: HEAD }); g.tube(curve([V(0.2 * s, 0.6, 1.36), V(0.44 * s, 0.6, 1.48), V(0.5 * s, 0.84, 1.62)], 6), [0.07, 0.055, 0.004], { seg: 6, col: '#8a745c', col2: '#f4dcb8', w: HEAD });
        g.sheet(V(0.27 * s, 1.12, 1.12), [V(0.36 * s, 1.4, 1.16), V(0.62 * s, 1.5, 0.96), V(0.52 * s, 1.24, 0.88), V(0.34 * s, 1.04, 0.92)], { col: '#7a3a34', col2: d, w: HEAD }); g.tube([V(0.12 * s, 0.98, 1.44), V(0.3 * s, 1.02, 1.3)], [0.09, 0.07], { seg: 6, col: '#2a161a', w: HEAD });
      });
      for (const [s, z, ph] of [[1, 0.5, 0], [-1, 0.5, Math.PI], [1, -0.72, Math.PI], [-1, -0.72, 0]]) leg(g, s, z, ph, { gap: 0.42, hip: 0.82, r: z > 0 ? 0.19 : 0.185, col: d, top: '#3a2026', foot: '#1a1014', claw: '#0e0a0e' });
      g.tube(curve([V(0, 0.95, -1.08), V(0.1, 0.8, -1.35), V(0, 0.62, -1.5)], 5), [0.06, 0.03, 0.06], { seg: 5, col: d, w: u => [0, 0, 0, u] }); eye(g, 0.24, 0.93, 1.4, 0.062, '#ffd23a', '#1c0e14'); return g;
    },
    snap() {
      const g = new Geo(), c = '#2c5a58', d = '#132830', E = '#28e0cf'; reseed(53);
      g.ball(V(0, 0.56, -0.1), [0.98, 0.34, 1.16], { seg: 18, col: '#8a8260', col2: '#3a4a40' }); g.ball(V(0, 0.64, -0.1), [0.9, 0.58, 1.08], { seg: 16, col: '#0c161c', col2: '#0c161c' });
      // scutes: ridged plates in three rows, with light and crystal in the seams between them
      const plate = (x, z, r, h) => { const k = Math.min(1, (x / 0.95) ** 2 + ((z + 0.1) / 1.12) ** 2), y = 0.64 + 0.58 * Math.sqrt(1 - k), n = V(x * 0.9, Math.sqrt(1.02 - k) + 0.18, (z + 0.1) * 0.7).normalize(), a = V(0, 0, 1).addScaledVector(n, -n.z).normalize(), b = V(0, 0, 0).crossVectors(n, a), top = V(x, y, z), ring = (f, u, col) => Array.from({ length: 6 }, (_, i) => { const t = i / 6 * 6.283 + 0.52, p = top.clone().addScaledVector(a, Math.sin(t) * r * f).addScaledVector(b, Math.cos(t) * r * f).addScaledVector(n, u); return [p, col]; });
        const rows = [ring(1, -0.06, '#122a30'), ring(0.96, 0.05, '#3f7a72'), ring(0.7, 0.1, '#1f4648'), ring(0.4, 0.13, '#2f625e')], tip = top.clone().addScaledVector(n, 0.13 + h).addScaledVector(V(0, 0, -1), h * 0.6); for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const q = [rows[j][i], rows[j][(i + 1) % 6], rows[j + 1][i], rows[j + 1][(i + 1) % 6]].map(([p, k]) => g.vert(p.x, p.y, p.z, {}, hex(k))); g.i.push(q[0], q[1], q[2], q[1], q[3], q[2]); } for (let i = 0; i < 6; i++) { const q = [rows[3][i], rows[3][(i + 1) % 6], [tip, '#7ab0a0']].map(([p, k]) => g.vert(p.x, p.y, p.z, {}, hex(k))); g.i.push(...q); } };
      for (let i = 0; i < 5; i++) plate(0, 0.62 - i * 0.37, 0.2, 0.18); pairs(s => { for (let i = 0; i < 4; i++) plate(0.38 * s, 0.46 - i * 0.38, 0.23, 0.12); for (let i = 0; i < 5; i++) plate(0.7 * s, 0.44 - i * 0.28, 0.16, 0.05); for (let i = 0; i < 9; i++) { const a = -0.9 + i * 0.29; g.tube([V(Math.cos(a) * 0.9 * s, 0.56, Math.sin(a) * 1.08 - 0.1), V(Math.cos(a) * 1.12 * s, 0.52, Math.sin(a) * 1.32 - 0.1)], [0.1, 0.01], { seg: 5, flat: 0.6, col: '#1f4648', col2: '#8fb8a0' }); } });
      for (const [x, z, h] of [[0.2, 0.28, 0.5], [-0.2, -0.1, 0.62], [0.2, -0.5, 0.55], [-0.56, 0.24, 0.36], [0.57, -0.14, 0.4], [-0.55, -0.55, 0.42], [-0.18, 0.6, 0.34]]) for (let i = 0; i < 3; i++) g.crystal(V(x + rand(-0.06, 0.06), 0.98 + 0.12 * (1 - Math.abs(x)), z + rand(-0.06, 0.06)), V(x * 0.6 + (i - 1) * 0.4, 1, z * 0.2 - 0.25), h * (i === 1 ? 1 : 0.6), 0.07, { col: E, glow: 0.5, sides: 5 });
      // folded neck, a hooked beak and a heavy brow
      const neck = curve([V(0, 0.52, 0.72), V(0, 0.58, 1), V(0, 0.68, 1.28)], 14); g.tube(neck, u => (0.31 - 0.05 * u) * (1 + 0.07 * Math.sin(u * 26)), { seg: 11, col: c, col2: '#3f7a72', w: HEAD });
      g.ball(V(0, 0.74, 1.42), [0.29, 0.23, 0.33], { seg: 12, col: '#24504e', col2: '#4f8a7c', bump: 0.06, w: HEAD }); g.tube(curve([V(0, 0.76, 1.55), V(0, 0.73, 1.82), V(0, 0.5, 1.95)], 6), [0.23, 0.15, 0.01], { seg: 9, col: '#5a7a5c', col2: '#e8dca8', w: HEAD }); g.tube(curve([V(0, 0.56, 1.35), V(0, 0.47, 1.62), V(0, 0.5, 1.8)], 5), [0.22, 0.15, 0.03], { seg: 9, col: '#2c5a50', col2: '#c0b888', w: HEAD });
      pairs(s => { g.ball(V(0.2 * s, 0.62, 1.5), [0.04, 0.035, 0.2], { seg: 6, col: '#3a0c18', w: HEAD }); for (let i = 0; i < 3; i++) g.tube([V((0.1 + i * 0.07) * s, 0.92, 1.4 - i * 0.12), V((0.13 + i * 0.11) * s, 1.08 - i * 0.02, 1.22 - i * 0.14)], [0.045, 0.004], { seg: 5, col: c, col2: '#a8d0b0', w: HEAD }); });
      for (const [s, z, ph] of [[1, 0.52, 0], [-1, 0.52, Math.PI], [1, -0.74, Math.PI], [-1, -0.74, 0]]) { leg(g, s, z, ph, { gap: 0.74, hip: 0.44, r: 0.19, col: c, top: '#2f625c', foot: '#1f4448', claw: '#e8dca8' }); for (let i = 0; i < 5; i++) g.ball(V((0.84 + 0.05 * (i % 2)) * s, 0.5 - i * 0.07, z + (i % 2 - 0.5) * 0.16), [0.06, 0.055, 0.08], { seg: 5, col: '#4f8a7c', w: [0.1 + i * 0.04, ph, 0, 0] }); }
      const tail = curve([V(0, 0.46, -1.05), V(0.14, 0.3, -1.6), V(-0.04, 0.32, -2.25)], 10); g.tube(tail, u => 0.2 * (1 - 0.93 * u), { seg: 8, col: c, col2: d, w: u => [0, 0, 0, u] }); for (let i = 1; i < 9; i++) { const p = tail[i], r = 0.2 * (1 - 0.093 * i); g.tube([V(p.x, p.y + r * 0.7, p.z), V(p.x, p.y + r + 0.16, p.z - 0.12)], [0.07 * (1.1 - i * 0.1), 0.004], { seg: 4, col: '#1f4648', col2: '#8fb8a0', w: [0, 0, 0, i / 10] }); }
      eye(g, 0.2, 0.86, 1.56, 0.062, '#b8ffd8', '#1a3c3e'); return g;
    }
  };
  // the Hollow Stag, the Old Hunger and your friends keep their shapes and grow a coat over them
  const strands = (g, n, at, o) => { for (let i = 0; i < n; i++) { const [p, w] = at(i), l = rand(...o.len); g.tube([p, V(p.x + rand(-0.05, 0.05), p.y - l * 0.5, p.z + rand(-0.05, 0.05)), V(p.x, p.y - l, p.z)], [o.r, o.r * 0.75, 0.003], { seg: 3, col: o.col, col2: o.tip, w: w || o.w }); } };
  const COAT = { ember: ['#5a2420', '#c8643a'], tide: ['#24507e', '#7fc0e8'] };
  const MORE = {
    boss(g) {
      reseed(54); const D = '#241a28', T = '#6a5058', neck = curve([V(0, 2, 0.85), V(0, 2.6, 1.15), V(0, 3, 1.3)], 7), back = curve([V(0, 1.8, -1.15), V(0, 1.98, -0.4), V(0, 2.04, 0.4), V(0, 2.12, 0.95)], 10);
      fur(g, neck, u => 0.29 - 0.1 * u, 260, { col: D, tip: T, len: u => 0.62 - 0.25 * u, arc: 2.7, lift: 0.3, w: HEAD }); // a ragged ruff
      fur(g, back, () => 0.17, 150, { col: D, tip: '#58424c', len: 0.5, arc: 1.5, lift: 0.15 }); fur(g, curve([V(0, 1.78, -0.7), V(0, 1.7, -1.35)], 4), () => 0.4, 120, { col: D, tip: T, len: 0.42, arc: 2.6 });
      // hide in tatters between the ribs, and moss trailing from the antlers
      strands(g, 12, i => { const s = i % 2 ? 1 : -1; return [V(0.56 * s, 1.5 - (i % 3) * 0.12, 0.8 - (i >> 1) * 0.28)]; }, { len: [0.3, 0.75], r: 0.05, col: '#33242e', tip: '#5a4048', w: [0, 0, 0, 0.12] });
      strands(g, 18, i => { const s = i % 2 ? 1 : -1, u = (i >> 1) / 8; return [V((0.55 + 0.62 * u) * s, 3.66 + 0.6 * u, 0.98 + 0.05 * u)]; }, { len: [0.25, 0.8], r: 0.03, col: '#2c4438', tip: '#5f8a62', w: HEAD });
      // a long jaw of worn teeth, hollow cheeks, and a dark muzzle
      g.tube(curve([V(0, 2.86, 1.35), V(0, 2.68, 1.75), V(0, 2.52, 2.08)], 6), [0.17, 0.14, 0.06], { seg: 8, col: '#4c3f48', col2: '#a89880', w: HEAD }); g.ball(V(0, 2.74, 2.16), [0.09, 0.06, 0.06], { seg: 7, col: '#120c14', w: HEAD });
      pairs(s => { g.ball(V(0.2 * s, 2.95, 1.74), [0.05, 0.09, 0.15], { seg: 7, col: '#1a1018', w: HEAD }); for (let i = 0; i < 6; i++) g.tube([V(0.1 * s, 2.76 - i * 0.012, 1.7 + i * 0.07), V(0.1 * s, 2.66 - i * 0.012, 1.72 + i * 0.07)], [0.022, 0.012], { seg: 4, col: '#e8dcc0', w: HEAD }); g.sheet(V(0.16 * s, 3.14, 1.2), [V(0.4 * s, 3.3, 1.18), V(0.66 * s, 3.2, 1.0), V(0.42 * s, 3.08, 1.02)], { col: '#4c3f48', col2: D, w: HEAD }); });
    },
    hunger(g) {
      reseed(55); const back = curve([V(0, 1.3, -2.5), V(0, 2, -1.5), V(0, 2.3, -0.3), V(0, 2, 0.9), V(0, 1.55, 1.7)], 16), fat = u => 0.45 + 1.05 * Math.sin(Math.min(1, u * 0.95 + 0.06) * 2.55);
      fur(g, back, fat, 760, { col: '#170e1a', tip: '#4a2c38', len: 0.55, arc: 2.5, lift: 0.3 }); fur(g, curve([V(0, 1.9, 0.9), V(0, 1.8, 1.5), V(0, 1.7, 2)], 5), () => 1.02, 260, { col: '#1b1220', tip: '#6a3a48', len: 0.6, arc: 2.6, lift: 0.45, w: HEAD });
      strands(g, 16, i => [V(Math.sin(i * 2.4) * 1.3, 1.5, 0.9 - (i / 16) * 2.6)], { len: [0.35, 0.8], r: 0.06, col: '#22301f', tip: '#3f5a38', w: [0, 0, 0, 0.1] });
    },
    hop(g, path) {
      reseed(56); const [col, tip] = COAT[path] || ['#3c5a70', '#9cc0d0'], body = curve([V(0, 0.5, -0.6), V(0, 0.66, -0.15), V(0, 0.8, 0.35)], 8);
      fur(g, body, u => 0.3 + 0.15 * Math.sin(u * 3), 240, { col, tip, len: 0.2, arc: 2.5, lift: 0.3 }); fur(g, curve([V(0, 1.1, 0.24), V(0, 1.14, 0.5), V(0, 1.1, 0.7)], 5), u => 0.28 + 0.06 * Math.sin(u * 3), 130, { col, tip, len: 0.14, arc: 2.4, lift: 0.25, w: HEAD });
      fur(g, curve([V(0, 0.62, -0.6), V(0, 0.64, -0.82)], 3), () => 0.12, 40, { col: '#a8c4d0', tip: '#f0fbff', len: 0.2, arc: 3.1, lift: 0.8 });
      g.ball(V(0, 1.06, 0.89), [0.045, 0.035, 0.03], { seg: 6, col: '#1a1018', w: HEAD }); pairs(s => { for (let i = 0; i < 2; i++) g.tube([V(0.07 * s, 1.04, 0.86), V(0.36 * s, 1.06 - i * 0.08, 0.92)], [0.009, 0.002], { seg: 3, col: '#c8dce0', w: HEAD }); });
    },
    shell(g, path) {
      reseed(57); const moss = path === 'ember' ? ['#3a1c1c', '#8a4a30'] : path === 'tide' ? ['#174a52', '#4fa8a0'] : ['#1f4a30', '#57a05a'];
      strands(g, 26, i => { const a = i / 26 * 6.283; return [V(Math.cos(a) * 0.9, 0.72 + 0.06 * Math.sin(a * 5), Math.sin(a) * 1.05)]; }, { len: [0.14, 0.38], r: 0.05, col: moss[0], tip: moss[1], w: [0, 0, 0, 0.06] });
      fur(g, curve([V(0, 0.56, 0.8), V(0, 0.74, 1.2)], 4), u => 0.23, 60, { col: moss[0], tip: moss[1], len: 0.18, arc: 1.6, w: HEAD });
      for (const [x, z, ph] of [[1, 0.55, 0], [-1, 0.55, Math.PI], [1, -0.6, Math.PI], [-1, -0.6, 0]]) for (let i = -1; i < 2; i++) g.tube([V(x * 0.6 + i * 0.1, 0.09, z + 0.2), V(x * 0.6 + i * 0.13, 0.01, z + 0.36)], [0.05, 0.006], { seg: 5, col: '#d8d0b0', w: [0.5, ph, 0, 0] });
    }
  };
  // ---- trees. near ones carry the detail; the far wall of the wood keeps to about today's cost
  const tree = (k, leaf, far) => {
    reseed(500 + k * 61); const g = new Geo(), bark = { seg: far ? 7 : 12, col: '#1a1226', col2: '#3d2a44', ridge: 0.2, ribs: 5, twist: 3, bump: 0.12 }, cols = [['#5c1450', '#7f1c5e', '#3f0f4c', '#a02c62'], ['#8a1a3a', '#611340', '#b02c4c', '#46103c'], ['#23306a', '#33267a', '#46389a', '#1f4672']][k], ends = [];
    const roots = (n, r, l) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rand(-0.3, 0.3), c = Math.cos(a), s = Math.sin(a), q = rand(-0.4, 0.4); g.tube(curve([V(c * r * 0.5, 1.1, s * r * 0.5), V(c * r * 1.3, 0.4, s * r * 1.3), V(c * l - s * q, -0.2, s * l + c * q)], far ? 3 : 6), [r * 0.55, r * 0.42, 0.03], { ...bark, seg: far ? 4 : 6 }); } };
    // leaves gathered in sprays, long and pointed, over a dark heart
    const spray = (c, r, f, n) => { g.ball(c, [r * 0.86, r * f * 0.8, r * 0.86], { seg: 7, bump: 0.25, col: '#0c0618', col2: cols[2], w: [0.5, 0, 0, 0] }); g.leaves(c, [r, r * f, r], n, far ? 0.42 : 0.3, cols, { wind: 0.7 }); if (!far) g.leaves(V(c.x, c.y + r * f * 0.25, c.z), [r * 1.08, r * f * 0.95, r * 1.08], n >> 1, 0.24, [cols[1], cols[3]], { wind: 0.9 }); };
    if (k === 2) { // a tall spruce with boughs that sag under their own weight
      g.tube(curve([V(0, -0.4, 0), V(0.15, 2.4, 0.05), V(-0.05, 5, 0), V(0.05, 7.6, 0)], 9), u => 0.36 * (1 - 0.93 * u), bark); roots(5, 0.42, 1.2); const tiers = far ? 7 : 8;
      for (let i = 0; i < tiers; i++) { const u = i / (tiers - 1), n = far ? 5 : 6, R = 1.75 * (1 - u * 0.84), y = 1.9 + u * 4.9; for (let j = 0; j < n; j++) { const a = j / n * 6.283 + i * 1.1, c = Math.cos(a), s = Math.sin(a), l = R * rand(0.8, 1.15), e = V(c * l, y - 0.35 * R, s * l), pts = curve([V(0, y + 0.2, 0), V(c * l * 0.5, y + 0.16, s * l * 0.5), e], far ? 2 : 4); g.tube(pts, [0.1 * (1.2 - u), 0.05, 0.01], { seg: far ? 3 : 4, col: '#1a1226', w: q => [q * 0.5, 0, 0, 0] }); g.leaves(V(c * l * 0.62, y - 0.02, s * l * 0.62), [l * 0.52, 0.24, l * 0.52], Math.round(leaf / (tiers * n) * (far ? 1.15 : 1.7)), far ? 0.5 : 0.32, cols, { wind: 0.7 }); } } return g.build();
    }
    const lean = k ? 0.9 : -0.3, h = k ? 2.9 : 2.5, top = V(lean, h, 0.15); g.tube(curve([V(0, -0.4, 0), V(-lean * 0.35, h * 0.45, 0.12), top], 9), u => 0.5 * (1 - 0.42 * u) + 0.25 * (1 - u) ** 5, bark); roots(6, 0.55, 1.7);
    if (!far) { for (let i = 0; i < 4; i++) g.ball(V(Math.cos(i * 1.3 + k) * 0.52, 0.55 + i * 0.32, Math.sin(i * 1.3 + k) * 0.5), [0.2, 0.05, 0.2], { seg: 7, col: '#2a1c3a', col2: '#6a527a' }); g.ball(V(-lean * 0.32 + 0.1, 1.3, 0.55), [0.2, 0.32, 0.1], { seg: 8, col: '#07040e' }); }
    const n = k ? 5 : 6; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + 0.4, c = Math.cos(a), s = Math.sin(a), l = rand(1.3, 1.9), e = V(top.x + c * l, h + rand(0.7, 1.6), top.z + s * l), mid = V(top.x + c * l * 0.55, h + 0.25, top.z + s * l * 0.55); g.tube(curve([V(top.x * 0.95, h - 0.2, top.z), mid, e], far ? 3 : 6), [0.25, 0.15, 0.05], { ...bark, seg: far ? 4 : 7, ribs: 3 }); ends.push([e, rand(0.85, 1.2)]); if (!far) ends.push([mid.clone().add(V(-s * 0.7, 0.75, c * 0.7)), rand(0.6, 0.85)]); }
    ends.push([V(top.x, h + 2.1, top.z), 1.25]); for (const [c, r] of ends) spray(c, r, 0.62, Math.round(leaf / ends.length * (far ? 1 : 1.25)));
    if (!far) for (let i = 0; i < 9; i++) { const [c, r] = ends[i % ends.length], a = rand(0, 6.28), x = c.x + Math.cos(a) * r * 0.7, z = c.z + Math.sin(a) * r * 0.7, l = rand(0.6, 1.5); g.tube([V(x, c.y - r * 0.3, z), V(x + 0.05, c.y - r * 0.3 - l * 0.5, z), V(x, c.y - r * 0.3 - l, z)], [0.045, 0.035, 0.004], { seg: 3, col: cols[0], col2: cols[3], w: u => [0.4 + 1.3 * u, 0, 0, 0] }); }
    return g.build();
  };
  // what lies on the forest floor: low, dull and in patches, so it is never mistaken for something to gather
  const floor = () => {
    const fern = new Geo(), log = new Geo(), stone = new Geo(), tuft = new Geo(); reseed(61);
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + rand(-0.2, 0.2), c = Math.cos(a), s = Math.sin(a), l = rand(0.75, 1.1), pts = curve([V(0, 0, 0), V(c * l * 0.5, 0.52, s * l * 0.5), V(c * l, 0.24, s * l)], 7); for (let j = 1; j < 8; j++) { const p = pts[j], w = 0.26 * Math.sin(j / 8.5 * 3.1), t = pts[Math.min(7, j + 1)]; for (const q of [1, -1]) { const e = V(p.x - s * w * q + c * 0.08, p.y - 0.05, p.z + c * w * q + s * 0.08), col = mixc(hex('#17524a'), hex('#46a07a'), j / 8), k = [p, e, t].map((v, m) => fern.vert(v.x, v.y, v.z, {}, col.map(x => x * (m === 1 ? 1.25 : 0.7)), [0.25, 0, 0, 0], [c * 0.2, 1, s * 0.2])); fern.i.push(...k); } } }
    log.tube(curve([V(-1.5, 0.18, 0), V(0, 0.28, 0.12), V(1.4, 0.16, -0.05)], 8), u => 0.32 - 0.08 * u, { seg: 10, col: '#1c1428', col2: '#3a2a40', ridge: 0.16, ribs: 6, twist: 2, bump: 0.12 }); log.tube([V(0.3, 0.4, 0.1), V(0.7, 0.95, 0.3)], [0.12, 0.05], { seg: 6, col: '#2a1c34' }); log.ball(V(-0.3, 0.5, 0.05), [0.85, 0.12, 0.26], { seg: 9, col: '#12302c', col2: '#2f6a4a', bump: 0.25 }); for (let i = 0; i < 5; i++) log.ball(V(-0.9 + i * 0.4, 0.3, 0.32), [0.15, 0.035, 0.12], { seg: 6, col: '#3a2a4a', col2: '#8a7090' });
    for (const [x, z, r] of [[0, 0, 0.62], [0.75, 0.25, 0.36], [-0.5, 0.5, 0.28]]) { stone.ball(V(x, r * 0.3, z), [r * 1.1, r * 0.75, r], { seg: Geo.lite ? 13 : 9, col: '#15162a', col2: '#3c3c62', bump: 0.28 }); stone.ball(V(x, r * 0.62, z), [r * 0.82, r * 0.44, r * 0.76], { seg: Geo.lite ? 11 : 8, col: '#14342e', col2: '#2f6e4c', bump: 0.25 }); }
    for (const [x, z, h, r] of [[0, 0, 0.42, 0.2], [0.24, 0.1, 0.28, 0.14], [-0.17, 0.18, 0.22, 0.12], [0.08, -0.2, 0.17, 0.09]]) { tuft.tube([V(x, -0.05, z), V(x * 1.15, h, z * 1.15)], [0.045, 0.03], { seg: 5, col: '#8a80a8' }); tuft.tube([V(x * 1.15, h - 0.05, z * 1.15), V(x * 1.15, h + r * 0.3, z * 1.15), V(x * 1.15, h + r * 0.75, z * 1.15)], [r, r * 0.8, 0.01], { seg: 9, col: '#4a3a7a', col2: '#7a68b0', glow: 0.05 }); }
    return [[fern, 420, 0.8, 1.6], [log, 16, 0.8, 1.4], [stone, 46, 0.6, 1.5], [tuft, 60, 0.7, 1.3]];
  };
  // NEW: whole models. MORE: what is added to a model from shapes.js
  const tools = { Geo, curve, rand, reseed, fur, leg, eye, strands }, far = wilds(tools), dry = basin(tools), deep = under(tools), salt = shore(tools); far.WOODS.basin = dry.WOOD; far.WOODS.under = deep.WOOD; far.WOODS.shore = salt.WOOD;
  return { NEW: { ...NEW, ...far.NEW, ...dry.NEW, ...deep.NEW, ...salt.NEW }, MORE: { ...MORE, ...far.MORE }, tree: (k, leaf, zone, light) => (zone === 'glimmer' ? tree(k, leaf, light) : far.tree(k, leaf, zone, light)), floor: zone => (zone === 'glimmer' ? floor() : zone === 'basin' ? dry.FLOOR(far) : zone === 'shore' ? salt.FLOOR(far) : zone === 'under' ? deep.FLOOR(far) : far.floor(zone)) };
}

// moss, bare earth and fallen leaves, only as far as you could make them out
export const LITTER = `if(dist<70.){ float d2=noise(vW.xz*9.+4.), moss=smoothstep(.38,.62,noise(vW.xz*.3+11.)); vec2 cell=vW.xz*2.6, id=floor(cell), fr=fract(cell)-.5; float ang=hash(id)*6.28; fr+=(vec2(hash(id+3.),hash(id+7.))-.5)*.5; vec2 lf=vec2(cos(ang)*fr.x+sin(ang)*fr.y,cos(ang)*fr.y-sin(ang)*fr.x); float leaf=smoothstep(.02,-.03,abs(lf.y)+lf.x*lf.x*1.1-.13)*step(.35,hash(id+1.))*(1.-moss);
    alb=mix(alb*(.6+.7*d2),vec3(.03,.13,.085)*(.6+.8*d2),moss*.8); alb=mix(alb,mix(vec3(.085,.03,.075),vec3(.1,.055,.06),hash(id+9.))*(.6+3.*abs(lf.y)),leaf*.85); n=normalize(n+vec3(b-.5,0.,d2-.5)*.7); }`;
