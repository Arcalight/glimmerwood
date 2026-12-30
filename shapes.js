// Everything you see is grown from code: tubes, lumps, crystals and leaves. No model files.
import * as THREE from 'three';
import { growth } from './growth.js';
import { WEAVE, CROWN } from './basin.js';
import { WEAVE as SALT, CROWN as SALTED } from './shore.js';
import { WEAVE as WEAVE6, CROWN as CROWN6 } from './under.js';

let seed = 7;
export const reseed = n => { seed = n; };
export const rand = (a = 0, b = 1) => { seed = (seed * 16807 + 11) % 2147483647; return a + (b - a) * seed / 2147483647; };
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HAIR = { glow: -0.001 }; // see coat in look.js
const hex = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
const lumps = (x, y, z) => Math.sin(x * 2.1 + y) * Math.cos(z * 1.7 - y * 1.3) + 0.5 * Math.sin(x * 4.3 - z * 3.1 + y * 2);
// a smooth line through a few points
export const curve = (pts, n = 10) => new THREE.CatmullRomCurve3(pts).getPoints(n);

const few = n => (Geo.lite ? Math.max(3, Math.round(n * 0.6)) : n); // the light version of a model has fewer sides, and tubes with half the rings
export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.g = []; this.w = []; this.i = []; this.fixed = []; }
  vert(x, y, z, o, c, w, n) { this.p.push(x, y, z); this.c.push(...c); this.g.push(o.glow || 0); this.w.push(...(w || o.w || [0, 0, 0, 0])); this.n.push(...(n || [0, 0, 0])); this.fixed.push(!!n); return this.p.length / 3 - 1; }
  // r: one radius per point, or a function of 0..1. ridge/twist carve bark. w: animation weights, or a function of 0..1
  tube(pts, r, o = {}) {
    if (Geo.lite && pts.length > 5) pts = pts.filter((p, i) => i % 2 === 0 || i === pts.length - 1);
    const seg = few(o.seg || 7), c = hex(o.col || '#555'), c2 = hex(o.col2 || o.col || '#555'), rings = [], N = pts.length;
    const T = V(0, 0, 0), A = V(1, 0, 0), B = V(0, 0, 0);
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1), R = typeof r === 'function' ? r(u) : r[Math.min(r.length - 1, Math.floor(u * (r.length - 1)))] * (1 - (u * (r.length - 1)) % 1) + (r[Math.min(r.length - 1, Math.floor(u * (r.length - 1)) + 1)] || 0) * ((u * (r.length - 1)) % 1);
      T.subVectors(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      if (!i && Math.abs(T.x) > 0.9) A.set(0, 1, 0);
      A.addScaledVector(T, -A.dot(T)).normalize(); B.crossVectors(T, A);
      const ring = [], w = typeof o.w === 'function' ? o.w(u) : o.w, col = c.map((k, j) => k + (c2[j] - k) * u);
      for (let s = 0; s < seg; s++) {
        const a = s / seg * Math.PI * 2, x = Math.cos(a) * (o.flat || 1), y = Math.sin(a), k = R * (1 + (o.ridge || 0) * Math.sin(a * (o.ribs || 5) + u * (o.twist || 0)));
        const X = pts[i].x + (A.x * x + B.x * y) * k, Y = pts[i].y + (A.y * x + B.y * y) * k, Z = pts[i].z + (A.z * x + B.z * y) * k, j = (o.bump || 0) * R * lumps(X * 1.5, Y * 1.5, Z * 1.5);
        ring.push(this.vert(X + (A.x * x + B.x * y) * j, Y + (A.y * x + B.y * y) * j, Z + (A.z * x + B.z * y) * j, o, col, w));
      }
      rings.push(ring);
    }
    for (let i = 0; i < N - 1; i++) for (let s = 0; s < seg; s++) { const q = (s + 1) % seg, a = rings[i][s], b = rings[i][q], d = rings[i + 1][s], e = rings[i + 1][q]; this.i.push(a, b, d, b, e, d); }
    // close the ends
    for (const [k, f] of [[0, 1], [N - 1, 0]]) { const e = pts[k], m = this.vert(e.x, e.y, e.z, o, k ? c2 : c, typeof o.w === 'function' ? o.w(k ? 1 : 0) : o.w); for (let s = 0; s < seg; s++) { const q = (s + 1) % seg; f ? this.i.push(m, rings[k][q], rings[k][s]) : this.i.push(m, rings[k][s], rings[k][q]); } }
    return this;
  }
  ball(at, r, o = {}) {
    const [rx, ry, rz] = r.length ? r : [r, r, r], a = few(o.seg || 10), b = Math.max(Geo.lite ? 3 : 4, Math.round(a * 0.7)), c = hex(o.col || '#555'), c2 = hex(o.col2 || o.col || '#555'), rows = [];
    for (let i = 0; i <= b; i++) {
      const row = [], v = i / b * Math.PI, y = Math.cos(v), s = Math.sin(v), col = c2.map((k, j) => k + (c[j] - k) * i / b);
      for (let j = 0; j < a; j++) { if ((i === 0 || i === b) && j) { row.push(row[0]); continue; } const u = j / a * Math.PI * 2, x = Math.cos(u) * s, z = Math.sin(u) * s, k = 1 + (o.bump || 0) * lumps(x * 2 + at.x, y * 2 + at.y, z * 2 + at.z); row.push(this.vert(at.x + x * rx * k, at.y + y * ry * k, at.z + z * rz * k, o, col)); }
      rows.push(row);
    }
    for (let i = 0; i < b; i++) for (let j = 0; j < a; j++) { const q = (j + 1) % a, A = rows[i][j], B = rows[i][q], C = rows[i + 1][j], D = rows[i + 1][q]; if (i) this.i.push(A, B, C); if (i < b - 1) this.i.push(B, D, C); }
    return this;
  }
  // a cut gem, flat sided
  crystal(at, dir, len, r, o = {}) {
    const d = dir.clone().normalize(), a = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), x = V(0, 0, 0).crossVectors(d, a).normalize(), y = V(0, 0, 0).crossVectors(d, x), c = hex(o.col), k = o.sides || 5;
    const pt = (s, h, q) => { const t = s / k * Math.PI * 2; return V(0, 0, 0).copy(at).addScaledVector(d, h).addScaledVector(x, Math.cos(t) * q).addScaledVector(y, Math.sin(t) * q); };
    for (let s = 0; s < k; s++) {
      const A = pt(s, 0, r * 0.7), B = pt(s + 1, 0, r * 0.7), C = pt(s, len * 0.62, r), D = pt(s + 1, len * 0.62, r), E = pt(0, len, 0), sh = 0.7 + 0.5 * ((s * 7) % k) / k, cc = c.map(v => v * sh);
      const v = p => this.vert(p.x, p.y, p.z, o, cc); this.i.push(v(A), v(B), v(C), v(B), v(D), v(C), v(C), v(D), v(E));
    }
    return this;
  }
  // a shell of small leaves around a clump, lit as one soft shape
  leaves(at, r, count, size, cols, o = {}) {
    const [rx, ry, rz] = r.length ? r : [r, r, r], pal = cols.map(hex), n = V(0, 0, 0), t = V(0, 0, 0), b = V(0, 0, 0), up = V(0, 1, 0);
    for (let i = 0; i < count; i++) {
      const y = 1 - 2 * (i + 0.5) / count, a = i * 2.39996 + rand(0, 0.6), s = Math.sqrt(1 - y * y), k = rand(0.84, 1.13);
      n.set(Math.cos(a) * s, y, Math.sin(a) * s);
      const px = at.x + n.x * rx * k, py = at.y + n.y * ry * k, pz = at.z + n.z * rz * k;
      t.set(rand(-1, 1), rand(-1, 0.4), rand(-1, 1)).addScaledVector(n, 0.35).normalize(); b.crossVectors(t, Math.abs(t.y) > 0.9 ? V(1, 0, 0) : n).normalize();
      const l = size * rand(0.7, 1.35), c = pal[rand(0, pal.length) | 0], dim = 0.45 + 0.55 * (y * 0.5 + 0.5) + (k > 1.05 ? 0.2 : 0), col = c.map(v => v * dim), N = [n.x + t.x * 0.2, n.y * 0.9 + 0.1, n.z + t.z * 0.2], w = [o.wind ?? 1, o.w ? o.w[1] : rand(0.02, 1), 0, 1];
      const q = [[-0.5, 0], [0, 0.34], [0.5, 0], [0, -0.34]].map(([f, g]) => this.vert(px + t.x * l * f + b.x * l * g, py + t.y * l * f + b.y * l * g, pz + t.z * l * f + b.z * l * g, o.glow ? o : HAIR, col, w, N));
      this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
    return this;
  }
  // a thin sheet fanned out from its root, seen from both sides: wings and fins. Its tips beat hardest
  sheet(root, pts, o = {}) {
    const c = hex(o.col), c2 = hex(o.col2 || o.col), beat = o.beat ?? 1, all = [root, ...pts], far = Math.max(...pts.map(p => p.distanceTo(root)));
    for (const side of [0, 1]) { const at = all.map(p => { const u = p.distanceTo(root) / far; return this.vert(p.x, p.y, p.z, { glow: (o.glow || 0) * u * u }, c.map((k, j) => k + (c2[j] - k) * u), o.w || [u * beat, 10 + (o.phase || 0), 0, 0]); }); for (let i = 1; i < pts.length; i++) side ? this.i.push(at[0], at[i], at[i + 1]) : this.i.push(at[0], at[i + 1], at[i]); }
    return this;
  }
  build() {
    const { p, n, i, fixed } = this, a = V(0, 0, 0), b = V(0, 0, 0), c = V(0, 0, 0);
    for (let k = 0; k < i.length; k += 3) {
      const [x, y, z] = [i[k] * 3, i[k + 1] * 3, i[k + 2] * 3]; if (fixed[i[k]]) continue;
      a.set(p[y] - p[x], p[y + 1] - p[x + 1], p[y + 2] - p[x + 2]); b.set(p[z] - p[x], p[z + 1] - p[x + 1], p[z + 2] - p[x + 2]); c.crossVectors(a, b);
      for (const q of [x, y, z]) { n[q] += c.x; n[q + 1] += c.y; n[q + 2] += c.z; }
    }
    for (let k = 0; k < n.length; k += 3) { const l = Math.hypot(n[k], n[k + 1], n[k + 2]) || 1; n[k] /= l; n[k + 1] /= l; n[k + 2] /= l; }
    const g = new THREE.BufferGeometry(), f = (name, d, s) => g.setAttribute(name, new THREE.Float32BufferAttribute(d, s));
    f('position', p, 3); f('normal', n, 3); f('aC', this.c, 3); f('aG', this.g, 1); f('aW', this.w, 4); g.setIndex(i); g.computeBoundingSphere(); return g;
  }
}

// ---------- trees ----------
const BARK = '#3a2540', BARK2 = '#5a2d4a', RED = ['#8a1238', '#b01a48', '#6a0f3c', '#d23a5e', '#9a1750'];
// limbs fork outward until they end in clumps of leaves
function limb(g, at, dir, len, r, depth, clumps, spread = 0.75) {
  const end = at.clone().addScaledVector(dir, len), mid = at.clone().lerp(end, 0.5).add(V(rand(-0.12, 0.12) * len, rand(-0.02, 0.14) * len, rand(-0.12, 0.12) * len));
  g.tube(curve([at, mid, end], 5), u => r * (1 - 0.42 * u), { seg: depth > 1 ? 7 : 5, col: BARK, col2: BARK2, ridge: 0.12, bump: 0.06 });
  if (!depth) { clumps.push([end, len]); return; }
  const k = depth > 1 ? 3 : 2, turn = rand(0, 6.28);
  for (let i = 0; i < k; i++) { const a = turn + i / k * 6.283, d = dir.clone().add(V(Math.cos(a) * spread, rand(-0.1, 0.35), Math.sin(a) * spread)).normalize(); limb(g, end, d, len * rand(0.62, 0.82), r * 0.58, depth - 1, clumps, spread); }
  if (depth === 1) clumps.push([end, len * 0.8]);
}
// your tree. type: null while young, then one of the three approved forms. About 10 tall; scaled by the caller.
// trees: the zones whose trees have joined yours. With any, this is the World Tree: a mountain of a foot, tier on tier of
// boughs, and each tree that came winding up the trunk in its own light to a crown of its own colour.
export const WOVEN = { glimmer: '#2ee6ff', rime: '#9fdcff', mire: '#74ff62', crag: '#ffa530', basin: WEAVE, under: WEAVE6, shore: SALT };
const CROWNS = { rime: ['#8cc8f0', '#c8ecff', '#4f8fd0', '#6fb0e8'], mire: ['#2f9a4a', '#6fd04a', '#1f7a4a', '#a8e060'], crag: ['#e08a1a', '#ffb83a', '#b85a14', '#ffd46a'], basin: CROWN, under: CROWN6, shore: SALTED };
// how far the World Tree's bark stands from its middle at a height
export const girth = (type, y) => { const skirt = type === 'grove' ? 0 : 0.76 + (1.95 - 0.95) * Math.max(0, 1 - y / (type === 'guardian' ? 3.4 : 1.9)) ** 2.3; return type === 'grove' ? 3.05 - 0.36 * y : Math.max(skirt, type === 'spire' ? 1.55 - 0.13 * y : 1.48 * (0.62 + 0.75 * Math.max(0, 1 - (y + 0.4) / 5.1) ** 4)) + 0.05; };
export function heroTree(type, stage, leafCount, trees = null) {
  reseed(41 + stage * 7); const wood = new Geo(), crown = new Geo(), clumps = [], bark = { seg: 18, col: '#33233f', col2: '#4a2a48', ridge: 0.13, ribs: 7, bump: 0.05 }; let heart = null;
  const roots = (n, r, x = 0, z = 0, k = 1) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rand(-0.25, 0.25), l = rand(2.1, 3.4) * k, c = Math.cos(a), s = Math.sin(a), q = rand(-0.5, 0.5);
    wood.tube(curve([V(x + c * 0.35 * k, 1.5 * k, z + s * 0.35 * k), V(x + c * 1.05 * k, 0.6 * k, z + s * 1.05 * k), V(x + c * l * 0.7 - s * q, 0.16, z + s * l * 0.7 + c * q), V(x + c * l - s * q, -0.35, z + s * l + c * q)], 9), u => r * k * (1 - 0.75 * u), { seg: 8, col: '#33233f', col2: '#2c2440', ridge: 0.14, bump: 0.08 }); } };
  const fork = (at, n, len, r, depth, lift, spread) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rand(-0.2, 0.2); limb(wood, at.clone(), V(Math.cos(a), lift + rand(-0.1, 0.25), Math.sin(a)).normalize(), len * rand(0.85, 1.12), r, depth, clumps, spread); } };
  if (type === 'spire') {
    // twisted trunks around a glowing heart
    for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 22; i++) { const u = i / 22, a = k * 2.094 + u * 4.6, R = 0.22 + 0.95 * Math.sin(Math.min(1, u * 1.12) * Math.PI) ** 1.3 + 0.75 * (1 - u) ** 5; pts.push(V(Math.cos(a) * R, u * 5.4 - 0.2, Math.sin(a) * R)); } wood.tube(pts, u => 0.62 - 0.26 * u + 0.35 * (1 - u) ** 6, { ...bark, seg: 11, ribs: 5, twist: 5 }); }
    roots(8, 0.5); fork(V(0, 5, 0), 6, 2, 0.36, 2, 0.75, 0.75); heart = V(0, 2.75, 0);
  } else if (type === 'grove') {
    // many trunks leaning into one crown
    const n = 5; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + 0.3, c = Math.cos(a), s = Math.sin(a), R = 2.5, top = V(c * 1.15, 4.6, s * 1.15);
      wood.tube(curve([V(c * R * 1.1, -0.3, s * R * 1.1), V(c * R, 0.9, s * R), V(c * 1.75 - s * 0.3, 2.8, s * 1.75 + c * 0.3), top], 14), u => 0.52 - 0.18 * u + 0.4 * (1 - u) ** 7, { ...bark, seg: 11, twist: 4 }); roots(4, 0.34, c * R, s * R, 0.62);
      wood.ball(top, [0.4, 0.42, 0.4], { seg: 10, col: '#4a2a48', bump: 0.08 }); limb(wood, top.clone().add(V(0, -0.15, 0)), V(c * 0.9, 0.9, s * 0.9).normalize(), 1.9, 0.33, 2, clumps, 0.7); } heart = V(0, 1.2, 0);
  } else {
    const thick = type ? 1.12 + 0.12 * stage : 0.72;
    wood.tube(curve([V(0, -0.4, 0), V(0.05, 1.2, 0), V(-0.12, 2.9, 0.08), V(0.05, 4.7, 0)], 18), u => thick * (0.62 + 0.75 * (1 - u) ** 4 + 0.12 * u ** 3), { ...bark, seg: 26, twist: 3.2 });
    wood.ball(V(0.03, 4.6, 0), [0.72 * thick, 0.5 * thick, 0.72 * thick], { seg: 14, col: '#4a2a48', bump: 0.1 }); roots(type ? 9 : 7, 0.46 * thick); fork(V(0.05, 4.4, 0), type ? 7 : 5, type ? 2.3 : 1.9, 0.36 * thick, 2, 0.62, 0.8);
  }
  if (trees) wide(trees.length);
  const size = trees ? 0.15 : 0.27, own = c => { if (!trees) return null; const n = trees.length, k = Math.floor(((Math.atan2(c.z, c.x) / 6.283 + 1.08) % 1) * n * 2); return k % 2 ? CROWNS[trees[k >> 1]] : null; };
  const each = Math.round(leafCount * (trees ? 2.6 : 1) / clumps.length);
  for (const [c, l] of clumps) { const cols = own(c); const r = (0.62 + l * rand(0.4, 0.58)) * (trees ? 0.72 : 1), s = [r * 1.15, r * 0.82, r * 1.15]; crown.ball(c, s.map(v => v * 0.86), { seg: 8, bump: 0.12, col: '#1c0820', col2: cols ? cols[2] : '#4c0d2c', w: [0.8, 0, 0, 1] }); crown.leaves(c, s, each, size, cols || RED, { glow: cols ? 0.05 : 0 }); }
  return { wood: wood.build(), crown: crown.build(), heart };

  function wide(n) {
    const slim = type === 'grove' ? 0 : 0.95, foot = 1.95, top = type === 'guardian' ? 3.4 : 1.9;
    if (slim) wood.tube(curve([V(0, -0.5, 0), V(0.03, top * 0.4, 0), V(0, top, 0)], 14), u => slim * 0.8 + (foot - slim) * (1 - u) ** 2.3, { ...bark, seg: 34, ribs: 9, ridge: 0.2, twist: 2.2, bump: 0.09 });
    roots(11, 0.62, 0, 0, type === 'grove' ? 1.25 : 1.12);
    // more boughs, low and wide, then higher and higher, as each tree joins
    fork(V(0, 5, 0), 6, 2.9, 0.34, 2, 0.16, 0.6); if (n > 1) fork(V(0, 5.4, 0), 5, 2.3, 0.32, 2, 1.15, 0.7); if (n > 2) { wood.tube(curve([V(0, 4.3, 0), V(0.1, 5.6, 0), V(0, 6.8, 0)], 6), [0.62, 0.42, 0.26], { ...bark, seg: 14 }); fork(V(0, 6.6, 0), 5, 1.8, 0.24, 1, 0.9, 0.7); }
    const around = y => girth(type, y);
    trees.forEach((id, i) => { for (const s of [0, 1]) { const pts = [], a0 = (i + s * 0.42) / n * 6.283; for (let k = 0; k <= 26; k++) { const u = k / 26, y = -0.2 + 4.9 * u, a = a0 + u * (2.6 + s * 0.8), r = around(Math.max(0, y)) + 0.02 + 0.5 * (1 - u) ** 5; pts.push(V(Math.cos(a) * r, y, Math.sin(a) * r)); } wood.tube(pts, u => (s ? 0.05 : 0.085) * (1.3 - 0.6 * u), { seg: 7, col: WOVEN[id], glow: 0.24, bump: 0.12, ridge: 0.25, ribs: 3, twist: 30 }); } });
    // strands of light hang from the boughs
    clumps.slice().filter(([c], i) => i % 2 === 0 && c.y > 6).forEach(([c]) => { const x = c.x + rand(-0.4, 0.4), z = c.z + rand(-0.4, 0.4), l = Math.min(rand(0.5, 1.1), c.y - 5.7), col = WOVEN[trees[rand(0, n) | 0]], w = [1, rand(0.3, 1), 0, 1]; crown.tube([V(x, c.y - 0.3, z), V(x, c.y - 0.3 - l * 0.5, z), V(x, c.y - 0.3 - l, z)], [0.012, 0.008], { seg: 3, col: '#5a2d4a', col2: col, glow: 0.3, w }); crown.ball(V(x, c.y - 0.34 - l, z), [0.05, 0.035, 0.05], { seg: 5, col, glow: 0.9, w }); });
  }
}
export const forestTree = (k, leaf, zone = 'glimmer', far = false) => old().tree(k, leaf, zone, far);

// ---------- beasts ----------
// aW on a beast: x how far a point swings with its leg, y that leg's place in the stride, z how far it lunges with the head, w tail.
// y of 10 or more makes it a wing instead, and x how far it beats.
function legs(g, o) {
  for (const [x, z, ph] of [[1, 1, 0], [-1, 1, Math.PI], [1, -1, Math.PI], [-1, -1, 0]]) {
    const hx = x * o.gap, hz = z > 0 ? o.front : o.back, k = z > 0 ? 0.12 : -0.16;
    g.tube(curve([V(hx * 0.8, o.hip * 1.05, hz), V(hx * 1.08, o.hip * 0.55, hz + k * o.hip), V(hx, o.hip * 0.18, hz - k * 0.4 * o.hip), V(hx, 0.02, hz + 0.06)], 7), u => o.r * (1.25 - 0.95 * Math.min(1, u * 1.25) + (u > 0.85 ? 0.28 : 0)), { seg: 7, col: o.col, col2: o.foot || o.col, w: u => [u * o.hip, ph, 0, 0] });
  }
}
const eyes = (g, x, y, z, r, col) => { for (const s of [1, -1]) g.ball(V(x * s, y, z), [r, r * 0.8, r * 0.7], { seg: 6, col, glow: 1.7, w: [0, 0, 1, 0] }); };
const HEAD = [0, 0, 1, 0];
// a wing of feathers: long quills fanned from an arm. at: shoulder, span and sweep in the wing's own plane
function feathers(g, s, at, span, n, o) {
  const elbow = V(at.x + s * span * 0.42, at.y + span * 0.12, at.z + span * 0.1), hand = V(at.x + s * span * 0.74, at.y + span * 0.08, at.z - span * 0.02), far = u => Math.min(1, u) * (o.beat ?? 1), W = p => [far(Math.abs(p.x - at.x) / span), 10, 0, 0];
  g.tube(curve([at, elbow, hand], 6), [o.r, o.r * 0.7, o.r * 0.4], { seg: 6, col: o.col, w: u => [far(u * 0.74), 10, 0, 0] });
  for (let i = 0; i < n; i++) { const u = i / (n - 1), root = u < 0.5 ? at.clone().lerp(elbow, u * 2) : elbow.clone().lerp(hand, u * 2 - 1), l = span * (0.3 + 0.26 * u), a = 0.1 + 1.12 * u * u, tip = V(root.x + s * Math.sin(a) * l, root.y - 0.03 * span, root.z - Math.cos(a) * l), side = V(Math.cos(a) * s, 0, Math.sin(a)).multiplyScalar(span * 0.055), mid = root.clone().lerp(tip, 0.6);
    for (const f of [0, 1]) { const q = [root.clone().sub(side), root.clone().add(side), mid.clone().add(side), tip, mid.clone().sub(side)].map((p, j) => g.vert(p.x, p.y + 0.02 * (i % 2), p.z, { glow: j === 3 ? o.glow || 0 : 0 }, hex(j === 3 ? o.tip : j > 1 ? o.col2 : o.col), W(p))); for (const [x, y, z] of [[0, 1, 2], [0, 2, 4], [4, 2, 3]]) f ? g.i.push(q[x], q[y], q[z]) : g.i.push(q[x], q[z], q[y]); } }
}
const pairs = fn => { fn(1); fn(-1); };
const MODELS = {
  // the gnawer, the ember boar and the snapper are in growth.js
  // the Hollow Stag: bone, antler, and a fire where its heart was
  boss() {
    const g = new Geo(), B = '#b8a890', D = '#4c3f48', F = '#ff5a14';
    g.tube(curve([V(0, 1.75, -1.1), V(0, 1.95, -0.4), V(0, 2, 0.4), V(0, 2.1, 0.95)], 10), [0.16, 0.13, 0.13, 0.16], { seg: 8, col: B, ridge: 0.2 });
    for (let i = 0; i < 7; i++) { const z = 0.85 - i * 0.27, r = 0.62 - Math.abs(i - 2) * 0.05; for (const s of [1, -1]) g.tube(curve([V(0, 2, z), V(r * s, 1.78, z - 0.05), V(r * 0.95 * s, 1.3, z), V(0.12 * s, 1.02, z + 0.1)], 7), [0.07, 0.075, 0.03], { seg: 5, col: B, col2: D }); }
    g.ball(V(0, 1.5, 0.15), [0.36, 0.38, 0.72], { seg: 9, col: F, glow: 1.1, bump: 0.2 }); g.ball(V(0, 1.72, -1), [0.42, 0.4, 0.42], { seg: 9, col: D, col2: B, bump: 0.1 });
    g.tube(curve([V(0, 2, 0.85), V(0, 2.6, 1.15), V(0, 3, 1.35)], 7), [0.3, 0.2, 0.18], { seg: 9, col: D, col2: B, ridge: 0.15, w: HEAD });
    g.tube(curve([V(0, 3.05, 1.2), V(0, 2.98, 1.65), V(0, 2.72, 2.15)], 7), [0.25, 0.24, 0.1], { seg: 9, col: B, w: HEAD });
    for (const s of [1, -1]) {
      const main = curve([V(0.13 * s, 3.2, 1.25), V(0.6 * s, 3.7, 0.95), V(1.15 * s, 4.2, 1.05), V(1.1 * s, 4.95, 1.35)], 10); g.tube(main, [0.1, 0.09, 0.07, 0.01], { seg: 6, col: B, col2: F, glow: 0.05, w: HEAD });
      for (const [k, x, y, z] of [[3, 0.15, 0.7, 0.35], [5, 0.65, 0.45, -0.1], [6, -0.1, 0.8, -0.25], [8, 0.5, 0.45, 0.2]]) g.tube(curve([main[k], main[k].clone().add(V(x * 0.6 * s, y * 0.4, z * 0.6)), main[k].clone().add(V(x * s, y, z))], 4), [0.06, 0.045, 0.005], { seg: 5, col: B, col2: F, glow: 0.08, w: HEAD });
      g.tube(curve([V(0.3 * s, 1.2, 0.95), V(0.33 * s, 0.9, 1.1), V(0.25 * s, 0.5, 1)], 3), [0.03, 0.005], { seg: 4, col: D });
    }
    for (let i = 0; i < 6; i++) g.tube(curve([V((i - 2.5) * 0.09, 2.3, 0.95), V((i - 2.5) * 0.13, 1.6, 1.2), V((i - 2.5) * 0.16, 1.05, 1.02)], 5), [0.09, 0.08, 0.005], { seg: 5, col: '#2a2430', w: [0, 0, 0, 0.3] });
    legs(g, { gap: 0.4, front: 0.75, back: -0.95, hip: 1.7, r: 0.2, col: B, foot: '#1c141c' }); eyes(g, 0.2, 3.08, 1.62, 0.085, '#ff8a2a'); return g;
  },
  // The Old Hunger: the first gnawer, grown vast on the trees it ate. Seven stumps still smoulder on its back
  hunger() {
    const g = new Geo(), C = '#3a2430', D = '#1b1220', B = '#a89484', P = '#ff3a6a', EMBER = ['#2ee6ff', '#ff6a1f', '#9fdcff', '#74ff62', '#ffa530', '#c08aff', '#ffe27a']; reseed(907);
    g.tube(curve([V(0, 1.3, -2.5), V(0, 2, -1.5), V(0, 2.3, -0.3), V(0, 2, 0.9), V(0, 1.55, 1.7)], 16), [0.45, 1.15, 1.5, 1.4, 0.95], { seg: 18, col: D, col2: C, bump: 0.09, ridge: 0.08, ribs: 9 });
    for (let i = 0; i < 26; i++) { const a = rand(-1.25, 1.25), z = rand(-1.9, 1.1), r = 1.38 - Math.abs(z + 0.3) * 0.28; g.ball(V(Math.sin(a) * r, 2.1 + Math.cos(a) * r - Math.abs(z + 0.3) * 0.12, z), [rand(0.2, 0.4), 0.14, rand(0.25, 0.45)], { seg: 6, col: '#2a1c28', col2: '#5a4048', bump: 0.25 }); }
    // the trees it ate
    [[0, 0.75], [-0.62, 0.35], [0.66, 0.1], [-0.05, -0.3], [-0.72, -0.75], [0.62, -0.9], [0, -1.55]].forEach(([x, z], i) => { const y = 3.35 - Math.abs(x) * 0.55 - Math.abs(z + 0.2) * 0.32, h = rand(0.6, 1.15), t = V(x * 1.35, y + h, z - 0.18); g.tube(curve([V(x, y - 0.5, z), V(x * 1.1, y + h * 0.4, z), t], 5), [0.36, 0.23, 0.25], { seg: 9, col: '#33233f', col2: '#5a3a4a', ridge: 0.2, ribs: 5 }); g.ball(t, [0.2, 0.05, 0.2], { seg: 8, col: EMBER[i], glow: 0.9 }); for (let k = 0; k < 5; k++) { const a = k * 1.257 + i, c = Math.cos(a), s = Math.sin(a); g.tube([V(t.x + c * 0.2, t.y - 0.1, t.z + s * 0.2), V(t.x + c * 0.26, t.y + rand(0.14, 0.34), t.z + s * 0.26)], [0.08, 0.004], { seg: 4, col: '#5a3a4a' }); } });
    // a mouth that is most of its head: rings of splintered teeth around a red throat
    g.tube(curve([V(0, 1.85, 1.1), V(0, 1.75, 1.9), V(0, 1.6, 2.55)], 8), [1, 1.12, 0.98], { seg: 16, col: C, col2: '#6a4448', bump: 0.07, w: HEAD }); g.ball(V(0, 1.58, 2.5), [0.82, 0.84, 0.24], { seg: 14, col: '#c01238', glow: 0.75, w: HEAD }); g.ball(V(0, 1.55, 2.66), [0.42, 0.46, 0.12], { seg: 10, col: '#ff9a5a', glow: 1.1, w: HEAD });
    for (const [n, r, l, z] of [[18, 0.94, 0.62, 2.56], [13, 0.66, 0.42, 2.62]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283, c = Math.cos(a), s = Math.sin(a), k = l * rand(0.75, 1.25); g.tube(curve([V(c * r, 1.58 + s * r, z - 0.12), V(c * r * 1.02, 1.58 + s * r * 1.02, z + k * 0.6), V(c * r * 0.62, 1.58 + s * r * 0.62, z + k)], 4), [0.095, 0.07, 0.004], { seg: 5, col: B, col2: '#fff0d8', w: HEAD }); }
    for (const s of [1, -1]) { for (const [x, y, z, r] of [[0.72, 2.42, 2.02, 0.13], [0.95, 2.1, 2.1, 0.09], [0.5, 2.68, 1.85, 0.08]]) g.ball(V(x * s, y, z), [r, r * 0.8, r * 0.7], { seg: 7, col: '#ffd23a', glow: 1.7, w: HEAD }); g.tube(curve([V(0.7 * s, 2.5, 1.5), V(1.5 * s, 3.2, 1.6), V(1.9 * s, 3.9, 2.4), V(1.5 * s, 4.1, 3.1)], 10), [0.24, 0.2, 0.13, 0.01], { seg: 7, col: '#2c1c28', col2: B, ridge: 0.15, w: HEAD }); }
    for (const [z, x, ph] of [[1, 1.25, 0], [-0.35, 1.45, 2.1], [-1.6, 1.15, 4.2]]) for (const s of [1, -1]) { const w = u => [u, ph + (s > 0 ? 0 : Math.PI), 0, 0]; g.tube(curve([V(x * 0.7 * s, 1.75, z), V(x * 1.55 * s, 1.75, z + 0.15), V(x * 1.6 * s, 0.75, z + 0.35), V(x * 1.45 * s, 0.05, z + 0.4)], 9), [0.46, 0.36, 0.26, 0.3], { seg: 9, col: C, col2: D, ridge: 0.14, w }); for (let k = -1; k < 2; k++) g.tube([V((x * 1.45 + k * 0.14) * s, 0.12, z + 0.5), V((x * 1.5 + k * 0.24) * s, 0.02, z + 0.95)], [0.09, 0.005], { seg: 4, col: B, w: [1, ph + (s > 0 ? 0 : Math.PI), 0, 0] }); }
    // roots it never finished, dragging behind
    for (let i = 0; i < 6; i++) { const x = (i - 2.5) * 0.24; g.tube(curve([V(x, 1.2, -2.2), V(x * 1.8, 0.7, -3), V(x * 2.6, 0.25, -3.7), V(x * 2.4, 0.3, -4.5)], 8), [0.2, 0.13, 0.08, 0.01], { seg: 6, col: '#33233f', col2: P, glow: 0.05, w: u => [0, 0, 0, u * 1.4] }); }
    return g;
  },
  // what it sends up to drink from you
  maw() {
    const g = new Geo(); reseed(77); g.ball(V(0, 0.15, 0), [1, 0.5, 1], { seg: 11, col: '#1b1220', col2: '#3a2430', bump: 0.3 });
    for (let i = 0; i < 3; i++) { const a = i * 2.094, c = Math.cos(a), s = Math.sin(a); g.tube(curve([V(c * 0.5, -0.2, s * 0.5), V(c * 0.75, 1.1, s * 0.75), V(c * 0.2 - s * 0.3, 2, s * 0.2 + c * 0.3), V(-c * 0.35, 2.7, -s * 0.35)], 10), [0.34, 0.26, 0.17, 0.02], { seg: 7, col: '#2c1c28', col2: '#8a3a50', ridge: 0.16, twist: 4, w: u => [0, 0, 0, u * 0.6] }); for (let k = 1; k < 5; k++) g.tube([V(c * 0.75, 0.3 + k * 0.3, s * 0.75), V(c * 1.2, 0.5 + k * 0.32, s * 1.2)], [0.07, 0.004], { seg: 4, col: '#a89484' }); }
    g.ball(V(0, 1.15, 0), [0.42, 0.55, 0.42], { seg: 11, col: '#ff2a5a', glow: 0.95, bump: 0.12 }); return g;
  },
  // friends. path and stage: what crystals have made of them
  hop(path, stage) {
    const g = new Geo(), c = { ember: '#8a3a30', tide: '#3f78b8' }[path] || '#5f86a8', c3 = { ember: '#c8643a', tide: '#8ac8e8' }[path] || '#86a8bd', E = { ember: '#ff7a2a', tide: '#4ad8ff' }[path] || '#4df0d8';
    if (path === 'ember') { for (let i = 0; i < 5 + 3 * stage; i++) { const z = 0.3 - i * 0.14; g.crystal(V((i % 2 ? 1 : -1) * 0.1, 0.98 - Math.abs(z) * 0.25, z), V((i % 2 ? 1 : -1) * 0.3, 1, -0.8), 0.3 + 0.16 * stage, 0.09, { col: E, glow: 0.7 }); } if (stage > 1) for (const s of [1, -1]) { const m = curve([V(0.12 * s, 1.4, 0.55), V(0.55 * s, 1.95, 0.4), V(0.8 * s, 2.7, 0.7)], 8); g.tube(m, [0.09, 0.07, 0.01], { seg: 6, col: '#5a2a28', col2: E, glow: 0.35, w: HEAD }); for (const k of [3, 5]) g.tube([m[k], m[k].clone().add(V(0.42 * s, 0.4, 0.15))], [0.06, 0.005], { seg: 5, col: '#5a2a28', col2: E, glow: 0.35, w: HEAD }); } }
    if (path === 'tide') { for (const s of [1, -1]) for (let i = 0; i < 2 + stage; i++) g.tube(curve([V(0.3 * s, 0.75, 0.1 - i * 0.22), V((0.6 + 0.12 * stage) * s, 0.95, -0.1 - i * 0.24), V((0.75 + 0.25 * stage) * s, 0.75, -0.4 - i * 0.26)], 6), [0.09, 0.12, 0.01], { seg: 6, flat: 0.3, col: c, col2: E, glow: 0.4 }); if (stage > 1) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.ball(V(Math.cos(a) * 0.55, 1.95 + 0.08 * Math.sin(a * 3), 0.4 + Math.sin(a) * 0.55), 0.09, { seg: 7, col: E, glow: 0.9, w: HEAD }); } }
    g.tube(curve([V(0, 0.5, -0.6), V(0, 0.66, -0.15), V(0, 0.8, 0.35)], 8), [0.3, 0.46, 0.36, 0.22], { seg: 10, col: c, col2: c3 }); g.ball(V(0, 1.12, 0.52), [0.34, 0.33, 0.38], { seg: 10, col: c3, col2: c, w: HEAD });
    for (const s of [1, -1]) { g.tube(curve([V(0.12 * s, 1.36, 0.42), V(0.3 * s, 1.85, 0.1), V(0.36 * s, 2.1, -0.3)], 6), [0.09, 0.15, 0.02], { seg: 6, flat: 0.4, col: '#2c4a78', col2: E, glow: 0.3, w: HEAD }); g.tube(curve([V(0.09 * s, 1.4, 0.6), V(0.24 * s, 1.75, 0.66), V(0.4 * s, 2, 0.6)], 5), [0.05, 0.04, 0.015], { seg: 5, col: '#7a5238', w: HEAD }); }
    g.leaves(V(0, 0.84, 0.34), [0.42, 0.2, 0.36], 60, 0.3, path === 'ember' ? ['#c8481f', '#ff8a2a', '#8a2a1a'] : path === 'tide' ? ['#2a8ac8', '#5fd0e0', '#1f5a9a'] : ['#2f9a52', '#5fc45a', '#1f7a4a'], { wind: 0 }); g.ball(V(0, 0.6, -0.72), 0.16, { seg: 6, col: '#c8e4ee' });
    legs(g, { gap: 0.26, front: 0.3, back: -0.35, hip: 0.5, r: 0.11, col: c }); eyes(g, 0.24, 1.18, 0.78, 0.07, '#7dffc0'); return g;
  },
  shell(path, stage) {
    const g = new Geo(), c = { ember: '#7a4a40', tide: '#4a8a90' }[path] || '#8a8468', E = path === 'ember' ? '#ff6a1f' : '#4af0d0'; g.ball(V(0, 0.75, 0), [0.95, 0.72, 1.1], { seg: 13, col: path === 'ember' ? '#1c1420' : '#3a3f4a', col2: { ember: '#4a2a2c', tide: '#2a6a78' }[path] || '#5d6a58', bump: 0.12 });
    if (path === 'ember') { for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 0.3 + 0.06 * i; g.crystal(V(Math.cos(a) * r, 1.25, Math.sin(a) * r), V(Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6), 0.45, 0.13, { col: E, glow: 0.65 }); } if (stage > 1) { g.tube([V(0, 1.1, -0.1), V(0, 1.7, -0.1), V(0, 2.1, -0.1)], [0.75, 0.45, 0.3], { seg: 11, col: '#241820', col2: '#5a2a28', bump: 0.15 }); g.ball(V(0, 2.1, -0.1), [0.28, 0.14, 0.28], { seg: 10, col: '#ffb04a', glow: 1.3 }); for (let i = 0; i < 4; i++) { const a = i * 1.6; g.tube(curve([V(Math.cos(a) * 0.28, 2.08, Math.sin(a) * 0.28 - 0.1), V(Math.cos(a) * 0.52, 1.65, Math.sin(a) * 0.52 - 0.1), V(Math.cos(a) * 0.82, 1.2, Math.sin(a) * 0.82 - 0.1)], 5), [0.06, 0.07, 0.03], { seg: 5, col: E, glow: 0.8 }); } } }
    if (path === 'tide') { for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.2 + 0.07 * i, x = Math.cos(a) * r, z = Math.sin(a) * r; g.tube(curve([V(x, 1.15, z), V(x * 1.2, 1.55, z * 1.2), V(x * 1.7, 1.8 + (i % 3) * 0.12, z * 1.6)], 5), [0.09, 0.07, 0.04], { seg: 6, col: '#c8688a', col2: i % 2 ? '#ff9ab0' : E, glow: 0.2 }); } if (stage > 1) { g.tube(curve([V(0, 1.3, -0.2), V(0.12, 2, -0.2), V(0, 2.6, -0.1)], 6), [0.14, 0.1, 0.07], { seg: 7, col: '#5a3a4a' }); g.leaves(V(0, 2.75, -0.1), [0.75, 0.4, 0.75], 80, 0.34, ['#3aa86a', '#7fe08a', '#2a7a6a'], { wind: 0, glow: 0.06 }); for (let i = 0; i < 6; i++) g.ball(V(Math.cos(i) * 0.9, 1 - (i % 2) * 0.2, Math.sin(i) * 0.95), 0.1, { seg: 6, col: E, glow: 0.8 }); } }
    reseed(9); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = Math.sqrt(i / 9) * 0.7; g.ball(V(Math.cos(a) * r, 0.78 + 0.62 * Math.sqrt(1 - r * r), Math.sin(a) * r), [0.24, 0.16, 0.22], { seg: 6, col: '#5f6272', bump: 0.2 }); } g.leaves(V(0, 1.35, -0.1), [0.55, 0.22, 0.6], 60, 0.26, ['#3a9a5a', '#57c46a'], { wind: 0 });
    g.tube(curve([V(0, 0.55, 0.85), V(0, 0.75, 1.25), V(0, 0.75, 1.55)], 6), [0.22, 0.24, 0.16], { seg: 8, col: c, w: HEAD }); legs(g, { gap: 0.6, front: 0.55, back: -0.6, hip: 0.5, r: 0.2, col: c }); eyes(g, 0.17, 0.88, 1.5, 0.06, '#9dffd0'); return g;
  },
  ...BEYOND()
};
// k: a kind, or a changed companion such as hop-ember-2
// lite: the version for far away
let grown = null; export const old = () => grown || (grown = growth({ Geo, curve, rand, reseed }));
export const beast = (k, lite = false) => { const [name, path, stage] = k.split('-'), { NEW, MORE } = old(); Geo.lite = lite; const g = (NEW[name] || MODELS[name] || NEW.gnaw)(path, +stage || 0); MORE[name]?.(g, path, +stage || 0); Geo.lite = false; return g.build(); };

// ---------- the beasts, bosses and friends of the zones beyond ----------
function BEYOND() { return {
  // the hunters of these zones are in wilds.js
  // the White Wyrm: a river of ice with a crown of antlers
  wyrm() {
    const g = new Geo(), c = '#6f9cbc', d = '#28486c', E = '#b8f0ff', line = curve([V(0.5, 0.14, -4.2), V(-0.85, 0.36, -3.1), V(0.85, 0.52, -1.95), V(-0.55, 0.72, -0.75), V(0.1, 1.1, 0.2), V(0, 2.2, 0.75), V(0, 3.05, 0.9), V(0, 3.4, 1.35)], 34), fat = u => 0.1 + 0.56 * Math.sin(Math.min(1, u * 1.12 + 0.03) * 2.75) ** 0.9, sway = u => [0, 0, u > 0.72 ? (u - 0.72) * 3.2 : 0, u < 0.62 ? (0.62 - u) * 2.2 : 0];
    g.tube(line, u => fat(u) * (1 + 0.05 * Math.sin(u * 90)), { seg: 12, col: d, col2: c, w: sway });
    reseed(8); for (let i = 0; i < 25; i++) { const u = (i + 3) / 34, p = line[i + 3], r = fat(u); g.crystal(V(p.x, p.y + r * 0.7, p.z), V(rand(-0.25, 0.25), 1, -0.7), 0.42 + r * rand(0.9, 1.5), 0.13, { col: i % 2 ? '#d8f6ff' : '#5fa8d8', glow: i % 2 ? 0.12 : 0.03, sides: 4, w: sway(u) }); pairs(s => { if (i % 3 === 0) g.crystal(V(p.x + r * 0.75 * s, p.y, p.z), V(s, 0.35, -0.6), 0.5 * r + 0.2, 0.09, { col: '#8cc8ec', glow: 0.03, sides: 4, w: sway(u) }); }); }
    g.tube([V(0, 3.38, 1.15), V(0, 3.32, 1.75), V(0, 3.12, 2.4)], [0.46, 0.4, 0.17], { seg: 10, col: c, col2: '#c0dcec', w: HEAD }); g.tube([V(0, 3.12, 1.3), V(0, 2.92, 2.15)], [0.3, 0.09], { seg: 7, col: d, w: HEAD }); g.ball(V(0, 3.08, 1.85), [0.18, 0.08, 0.4], { seg: 7, col: E, glow: 0.6, w: HEAD });
    pairs(s => { const m = curve([V(0.24 * s, 3.66, 1.25), V(0.85 * s, 4.15, 0.75), V(1.5 * s, 4.6, 0.6), V(1.6 * s, 5.4, 0.85)], 10); g.tube(m, [0.14, 0.11, 0.08, 0.005], { seg: 6, col: '#a8d0e8', col2: E, glow: 0.1, w: HEAD }); for (const [k, x, y, z] of [[3, 0.2, 0.7, 0.5], [5, 0.75, 0.3, 0.3], [7, 0.6, 0.45, -0.3]]) g.tube([m[k], m[k].clone().add(V(x * s, y, z))], [0.08, 0.004], { seg: 5, col: '#a8d0e8', col2: E, glow: 0.14, w: HEAD });
      for (let i = 0; i < 4; i++) g.tube([V(0.14 * s, 3.14, 1.75 + i * 0.17), V(0.13 * s, 2.88 + i * 0.03, 1.79 + i * 0.17)], [0.05, 0.004], { seg: 4, col: '#f4fdff', glow: 0.3, w: HEAD }); g.tube(curve([V(0.14 * s, 3.2, 2.2), V(0.75 * s, 3, 2.5), V(1.15 * s, 2.4, 2.1)], 7), [0.05, 0.03, 0.004], { seg: 4, col: c, col2: E, glow: 0.4, w: HEAD });
      g.tube(curve([V(0.45 * s, 0.95, 0.25), V(1.15 * s, 0.85, 0.6), V(1.2 * s, 0.08, 0.95)], 6), [0.27, 0.19, 0.12], { seg: 7, col: d, col2: c }); for (const a of [-0.5, 0, 0.5]) g.crystal(V(1.2 * s, 0.1, 0.95), V(Math.sin(a), -0.05, Math.cos(a)), 0.45, 0.07, { col: '#e0f6ff', glow: 0.2, sides: 4 }); });
    eyes(g, 0.32, 3.52, 1.72, 0.1, '#e8fcff'); return g;
  },
  // the Drowned King: a sunken giant dragging itself on its knuckles, roots for a crown
  king() {
    const g = new Geo(), c = '#2c5a4a', d = '#122822', E = '#5affc0', R = '#4a3a24';
    g.tube(curve([V(0, 0.75, -1.15), V(0, 1.45, -0.7), V(0, 2.2, 0.05), V(0, 2.35, 0.55)], 12), [0.6, 1.05, 1.22, 0.6], { seg: 14, col: d, col2: c, bump: 0.12 }); g.ball(V(0, 1.55, 0.62), [0.52, 0.6, 0.36], { seg: 10, col: '#1a4a3c', col2: E, glow: 0.42, bump: 0.12 });
    for (let i = 0; i < 4; i++) pairs(s => g.tube(curve([V(0.05 * s, 2.15 - i * 0.3, 0.98 - i * 0.02), V(0.5 * s, 2.08 - i * 0.3, 0.92), V(0.92 * s, 1.95 - i * 0.28, 0.4)], 5), [0.09, 0.085, 0.05], { seg: 5, col: '#8a9a7a', col2: d }));
    g.ball(V(0, 2.62, 1), [0.56, 0.58, 0.58], { seg: 12, col: d, col2: '#4a7a62', bump: 0.1, w: HEAD }); g.ball(V(0, 2.28, 1.22), [0.42, 0.2, 0.42], { seg: 9, col: '#0a1814', w: HEAD });
    reseed(21); for (let i = 0; i < 13; i++) { const x = (i - 6) * 0.085, l = rand(0.7, 1.3); g.tube(curve([V(x, 2.3, 1.42 - Math.abs(x) * 0.5), V(x * 1.2, 2 - l * 0.35, 1.5), V(x * 1.1, 2.1 - l, 1.32)], 5), [0.075, 0.06, 0.005], { seg: 5, col: '#2f5a2a', col2: '#7a9a3a', w: [0, 0, 1, 0.25] }); }
    const hoop = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.283; hoop.push(V(Math.cos(a) * 0.55, 3.02 + 0.05 * Math.sin(a * 4), 0.95 + Math.sin(a) * 0.55)); } g.tube(hoop, () => 0.13, { seg: 6, col: R, col2: '#6a5432', bump: 0.2, w: HEAD });
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, x = Math.cos(a), z = Math.sin(a), h = i % 2 ? 0.75 : 1.25; g.tube(curve([V(x * 0.52, 3, 0.95 + z * 0.52), V(x * 0.8, 3.1 + h * 0.5, 0.95 + z * 0.8), V(x * 0.62, 3.05 + h, 0.95 + z * 0.62)], 5), [0.11, 0.08, 0.005], { seg: 5, col: R, col2: E, glow: 0.22, w: HEAD }); }
    // arms that carry it, and short legs behind
    legs(g, { gap: 1.2, front: 0.95, back: -0.95, hip: 1.75, r: 0.34, col: c, foot: '#0e1e18' }); pairs(s => { g.ball(V(1.02 * s, 2.1, 0.4), [0.55, 0.52, 0.55], { seg: 10, col: d, col2: '#4a7a52', bump: 0.16 }); g.leaves(V(1.02 * s, 2.42, 0.32), [0.52, 0.22, 0.52], 34, 0.32, ['#4a7a2a', '#6a9a34', '#2a5a2a'], { wind: 0 }); });
    for (let i = 0; i < 9; i++) { const a = i * 2.4; g.ball(V(Math.cos(a) * 0.72, 2.1 + 0.55 * Math.sin(i), -0.35 - (i % 3) * 0.28), [0.13, 0.1, 0.13], { seg: 6, col: '#a8c8a0', col2: E, glow: 0.4 }); }
    eyes(g, 0.23, 2.68, 1.5, 0.1, '#c8ffe8'); return g;
  },
  // the Storm Roc: wings wider than your crown, lightning in every quill
  roc() {
    const g = new Geo(), c = '#4c3e78', d = '#1c1634', E = '#e0b8ff';
    g.tube(curve([V(0, 1.45, -1.25), V(0, 1.7, -0.4), V(0, 1.95, 0.45), V(0, 2.3, 0.95)], 11), [0.25, 0.62, 0.68, 0.36], { seg: 12, col: d, col2: c, bump: 0.08 }); g.leaves(V(0, 1.82, 0.2), [0.66, 0.6, 0.9], 130, 0.42, ['#3a2f60', '#5e4e92', '#241c44'], { wind: 0 });
    g.tube(curve([V(0, 2.2, 0.85), V(0, 2.75, 1.2), V(0, 2.9, 1.5)], 6), [0.37, 0.3, 0.33], { seg: 9, col: c, col2: '#7a68b0', w: HEAD }); g.tube(curve([V(0, 2.92, 1.68), V(0, 2.9, 2.15), V(0, 2.52, 2.42)], 6), [0.24, 0.17, 0.01], { seg: 7, col: '#d8a848', col2: '#fff0b0', w: HEAD });
    for (let i = 0; i < 7; i++) g.tube([V((i - 3) * 0.07, 3.12, 1.42), V((i - 3) * 0.15, 3.35 + (i % 2) * 0.16, 1), V((i - 3) * 0.2, 3.6 + (i % 2) * 0.35, 0.62)], [0.07, 0.05, 0.004], { seg: 4, col: c, col2: E, glow: 0.6, w: HEAD });
    pairs(s => { feathers(g, s, V(0.45 * s, 2.1, 0.45), 4.1, 13, { r: 0.24, col: '#33285c', col2: '#6450a4', tip: E, glow: 0.75 }); for (let i = 0; i < 6; i++) g.tube([V((0.9 + i * 0.42) * s, 2.32 + i * 0.05, 0.72 - i * 0.05), V((1 + i * 0.42) * s, 2.1 + i * 0.05, 0.05 - i * 0.05)], [0.13, 0.01], { seg: 4, flat: 0.4, col: '#7a68b0', w: [0.12 + i * 0.1, 10, 0, 0] });
      g.tube(curve([V(0.28 * s, 1.35, -0.05), V(0.34 * s, 0.85, 0.1), V(0.34 * s, 0.6, 0.3)], 5), [0.24, 0.12, 0.09], { seg: 6, col: d, col2: '#d8a848' }); for (const a of [-0.55, 0, 0.55, 3.14]) g.tube(curve([V(0.34 * s, 0.6, 0.3), V((0.34 + Math.sin(a) * 0.28) * s, 0.55, 0.3 + Math.cos(a) * 0.32), V((0.34 + Math.sin(a) * 0.34) * s, 0.28, 0.3 + Math.cos(a) * 0.4)], 4), [0.075, 0.06, 0.004], { seg: 4, col: '#d8a848', col2: '#fff6d8' }); });
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.2; g.sheet(V(0, 1.5, -1.05), [V(Math.sin(a - 0.09) * 1.5, 1.42, -1.05 - Math.cos(a) * 1.5), V(Math.sin(a) * 2.2, 1.35, -1.05 - Math.cos(a) * 2.2), V(Math.sin(a + 0.09) * 1.5, 1.42, -1.05 - Math.cos(a) * 1.5)], { col: '#33285c', col2: E, glow: 0.4, w: [0, 0, 0, 0.35] }); }
    eyes(g, 0.24, 3, 1.68, 0.09, '#fff2c0'); return g;
  },
  // ---------- friends ----------
  moth(path, stage) {
    const g = new Geo(), c = { frost: '#a8d8f4', storm: '#8a68d0' }[path] || '#a8b0dc', E = { frost: '#e4f8ff', storm: '#e0b0ff' }[path] || '#e8ecff', d = { frost: '#3a6c94', storm: '#38265e' }[path] || '#5a6290', w = 1 + 0.16 * stage;
    g.tube(curve([V(0, 0.42, -0.62), V(0, 0.6, -0.15), V(0, 0.72, 0.25)], 8), [0.08, 0.2, 0.22], { seg: 9, col: d, col2: c }); g.leaves(V(0, 0.76, 0.2), [0.25, 0.23, 0.25], 44, 0.2, ['#eef0ff', c, '#c8cef0'], { wind: 0 }); g.ball(V(0, 0.86, 0.46), 0.17, { seg: 9, col: c, w: HEAD });
    pairs(s => {
      g.sheet(V(0.1 * s, 0.76, 0.25), [V(0.7 * s * w, 1.12, 0.72 * w), V(1.35 * s * w, 1.2, 0.5 * w), V(1.3 * s * w, 1.08, 0), V(0.7 * s, 0.9, -0.12)], { col: d, col2: c, glow: 0.3 }); g.sheet(V(0.1 * s, 0.7, 0.05), [V(0.8 * s, 0.86, 0), V(1.05 * s * w, 0.86, -0.5 * w), V(0.62 * s * w, 0.76, -1 * w), V(0.2 * s, 0.66, -0.4)], { col: d, col2: c, glow: 0.3, beat: 0.7 });
      g.ball(V(0.95 * s * w, 1.15, 0.36 * w), [0.15, 0.03, 0.15], { seg: 7, col: E, glow: 0.8, w: [0.7, 10, 0, 0] }); g.tube(curve([V(0.06 * s, 1, 0.52), V(0.24 * s, 1.3, 0.72), V(0.42 * s, 1.38, 0.95)], 5), [0.03, 0.025, 0.01], { seg: 4, col: d, col2: E, glow: 0.4, w: HEAD });
      if (path === 'frost') for (let i = 0; i < 1 + 2 * stage; i++) g.crystal(V((0.55 + i * 0.2) * s * w, 1.1 + 0.02 * i, 0.62 * w - i * 0.04), V(0.5 * s, 0.4, 1), 0.26 + 0.1 * stage, 0.05, { col: E, glow: 0.55, sides: 4, w: [0.45 + i * 0.15, 10, 0, 0] });
      if (path === 'storm') for (let i = 0; i < 1 + stage; i++) g.tube([V(0.28 * s, 0.68, -0.4 - i * 0.1), V((0.5 + i * 0.1) * s, 0.62, -0.95 - i * 0.12), V((0.36 + i * 0.14) * s, 0.6, -1.15 - i * 0.12), V((0.62 + i * 0.16) * s, 0.56, -1.75 - i * 0.2)], [0.05, 0.045, 0.04, 0.003], { seg: 4, col: c, col2: E, glow: 0.8, w: [0, 0, 0, 0.7] });
    });
    if (stage > 1) for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; path === 'frost' ? g.crystal(V(Math.cos(a) * 0.4, 1.32, 0.35 + Math.sin(a) * 0.4), V(Math.cos(a) * 0.4, 1, Math.sin(a) * 0.4), 0.34, 0.05, { col: E, glow: 0.7, sides: 4 }) : g.ball(V(Math.cos(a) * 0.62, 0.62 + 0.3 * Math.sin(a * 2), 0.05 + Math.sin(a) * 0.62), 0.065, { seg: 6, col: E, glow: 1.5 }); }
    eyes(g, 0.11, 0.9, 0.57, 0.06, '#c8e0ff'); return g;
  },
  kit(path, stage) {
    const g = new Geo(), c = { frost: '#90b8d8', storm: '#6c5a9c' }[path] || '#cdb8a4', c2 = { frost: '#e4f4ff', storm: '#a890e0' }[path] || '#f4e8dc', E = { frost: '#c4f2ff', storm: '#e4b8ff' }[path] || '#ffd8a0', d = { frost: '#36587c', storm: '#2c2248' }[path] || '#7a5a4c';
    g.tube(curve([V(0, 0.6, -0.55), V(0, 0.64, -0.1), V(0, 0.72, 0.35)], 8), [0.2, 0.27, 0.25], { seg: 10, col: c, col2: c2 }); g.leaves(V(0, 0.76, 0.36), [0.27, 0.27, 0.24], 46, 0.22, [c2, '#ffffff', c], { wind: 0 }); g.ball(V(0, 0.98, 0.6), [0.27, 0.24, 0.26], { seg: 10, col: c, w: HEAD }); g.tube([V(0, 0.94, 0.76), V(0, 0.9, 1.02)], [0.13, 0.05], { seg: 7, col: c2, w: HEAD }); g.ball(V(0, 0.93, 1.03), 0.04, { seg: 5, col: '#1a1018', w: HEAD });
    pairs(s => { g.tube([V(0.14 * s, 1.12, 0.56), V(0.24 * s, 1.56 + 0.06 * stage, 0.46)], [0.13, 0.01], { seg: 6, flat: 0.5, col: c, col2: d, w: HEAD }); });
    const tails = path === 'storm' ? 1 + stage : 1; for (let i = 0; i < tails; i++) { const a = (i - (tails - 1) / 2) * 0.75; if (path === 'storm') g.tube([V(0, 0.66, -0.5), V(Math.sin(a) * 0.5 + 0.12, 0.98, -0.88), V(Math.sin(a) * 0.62 - 0.12, 1.15, -1.02), V(Math.sin(a) * 1.05, 1.75, -1.42)], [0.13, 0.12, 0.11, 0.004], { seg: 5, col: c, col2: E, glow: 0.65, w: u => [0, 0, 0, u] }); else g.tube(curve([V(0, 0.64, -0.5), V(0, 0.72, -1.05), V(0, 1.15 + 0.1 * stage, -1.5)], 9), u => (0.1 + 0.2 * Math.sin(u * 2.9)) * (1 + 0.16 * stage), { seg: 9, col: c, col2: '#ffffff', w: u => [0, 0, 0, u] }); }
    if (path === 'frost') { for (let i = 0; i < 4 + 4 * stage; i++) { const z = 0.35 - i * 0.12; g.crystal(V((i % 2 ? 1 : -1) * 0.1, 0.92 - Math.max(0, i - 6) * 0.02, z), V((i % 2 ? 1 : -1) * 0.35, 1, -0.7), 0.24 + 0.12 * stage, 0.06, { col: E, glow: 0.55, sides: 4 }); } if (stage > 1) for (let i = 0; i < 5; i++) g.crystal(V((i - 2) * 0.1, 1.18, 0.6), V((i - 2) * 0.3, 1, -0.2), 0.42 - Math.abs(i - 2) * 0.07, 0.05, { col: '#f0fcff', glow: 0.7, sides: 4, w: HEAD }); }
    if (path === 'storm') pairs(s => { for (let i = 0; i < 1 + stage; i++) g.tube([V(0.22 * s, 0.86 - i * 0.05, 0.3 - i * 0.26), V(0.36 * s, 0.96, 0.18 - i * 0.26), V(0.32 * s, 1.02, 0.08 - i * 0.26), V(0.52 * s, 1.24, -0.08 - i * 0.26)], [0.05, 0.05, 0.04, 0.003], { seg: 4, col: c2, col2: E, glow: 0.8 }); });
    legs(g, { gap: 0.18, front: 0.35, back: -0.4, hip: 0.6, r: 0.085, col: c, foot: d }); eyes(g, 0.16, 1.03, 0.79, 0.055, { frost: '#c0f4ff', storm: '#f0d0ff' }[path] || '#ffc860'); return g;
  },
  mud(path, stage) {
    const g = new Geo(), c = { tide: '#2f7486', frost: '#7f9cb0' }[path] || '#7a6244', c2 = { tide: '#7ad0c8', frost: '#d4e8f4' }[path] || '#c8ac7c', E = { tide: '#4af0e0', frost: '#c8f0ff' }[path] || '#ffdc8a', d = '#3a2e24';
    g.tube(curve([V(0, 0.42, -0.95), V(0, 0.52, -0.35), V(0, 0.54, 0.35), V(0, 0.6, 0.75)], 11), [0.22, 0.36, 0.36, 0.26], { seg: 11, col: c, col2: c2, bump: 0.05 }); g.ball(V(0, 0.72, 0.98), [0.31, 0.26, 0.32], { seg: 11, col: c, col2: c2, w: HEAD }); g.ball(V(0, 0.64, 1.24), [0.19, 0.13, 0.13], { seg: 8, col: c2, w: HEAD }); g.ball(V(0, 0.71, 1.36), [0.07, 0.05, 0.04], { seg: 6, col: '#1a1210', w: HEAD });
    pairs(s => { for (let i = 0; i < 3; i++) g.tube(curve([V(0.13 * s, 0.64 - i * 0.04, 1.28), V(0.42 * s, 0.7 - i * 0.12, 1.36), V((0.74 - i * 0.06) * s, 0.62 - i * 0.18, 1.18)], 6), [0.024, 0.018, 0.004], { seg: 4, col: c2, col2: E, glow: 0.45, w: HEAD }); g.ball(V(0.23 * s, 0.93, 0.9), [0.08, 0.08, 0.05], { seg: 6, col: c, w: HEAD }); });
    g.tube(curve([V(0, 0.42, -0.88), V(0, 0.3, -1.45), V(0, 0.36, -2)], 8), [0.23, 0.22, 0.05], { seg: 8, flat: path ? 1.5 : 1.25, col: c, col2: d, w: u => [0, 0, 0, u] });
    if (path === 'tide') { pairs(s => { for (let i = 0; i < 1 + stage; i++) g.sheet(V(0.28 * s, 0.68, 0.45 - i * 0.42), [V((0.62 + 0.14 * stage) * s, 1.05, 0.2 - i * 0.42), V((0.8 + 0.16 * stage) * s, 0.82, -0.08 - i * 0.42), V(0.5 * s, 0.6, -0.15 - i * 0.42)], { col: c, col2: E, glow: 0.4, beat: 0.18 }); }); g.sheet(V(0, 0.78, 0.4), [V(0, 1.2 + 0.18 * stage, 0.05), V(0, 1.1 + 0.12 * stage, -0.4), V(0, 0.72, -0.75)], { col: c, col2: E, glow: 0.5, w: [0, 0, 0, 0.12] }); if (stage > 1) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.ball(V(Math.cos(a) * 0.85, 0.75 + 0.25 * Math.sin(a * 2), Math.sin(a) * 1.1), 0.09, { seg: 7, col: E, glow: 0.9 }); } }
    if (path === 'frost') { for (let i = 0; i < 4 + 3 * stage; i++) { const z = 0.6 - i * 0.18; g.crystal(V((i % 2 ? 1 : -1) * 0.12, 0.8, z), V((i % 2 ? 1 : -1) * 0.3, 1, -0.5), 0.3 + 0.12 * stage, 0.12, { col: i % 2 ? E : '#7ab4d8', glow: 0.35 }); } pairs(s => g.tube([V(0.1 * s, 0.56, 1.28), V(0.13 * s, 0.3 - 0.1 * stage, 1.4)], [0.05, 0.004], { seg: 5, col: '#f0fcff', glow: 0.3, w: HEAD })); if (stage > 1) for (const s of [-1, 0, 1]) g.ball(V(s * 0.42, 0.85 - Math.abs(s) * 0.12, -0.15), [0.3, 0.09, 0.62], { seg: 8, col: '#8cc0dc', col2: '#eefaff', bump: 0.12 }); }
    legs(g, { gap: 0.32, front: 0.45, back: -0.5, hip: 0.42, r: 0.12, col: c, foot: d }); eyes(g, 0.2, 0.83, 1.18, 0.05, { tide: '#a0fff0', frost: '#d8f6ff' }[path] || '#ffe09a'); return g;
  },
  crag(path, stage) {
    const g = new Geo(), c = { ember: '#7c4232', storm: '#6a5e8c' }[path] || '#b08474', c2 = { ember: '#c87a4a', storm: '#b0a4d8' }[path] || '#dcb8a4', E = { ember: '#ff8a2a', storm: '#dca8ff' }[path] || '#ffd0a0', d = '#33242c', k = 1 + 0.45 * stage;
    g.tube(curve([V(0, 0.78, -0.55), V(0, 0.82, -0.05), V(0, 0.86, 0.42)], 8), [0.27, 0.34, 0.27], { seg: 10, col: c, col2: c2, bump: 0.05 }); g.tube([V(0, 0.92, 0.36), V(0, 1.22, 0.6)], [0.22, 0.19], { seg: 8, col: c2, w: HEAD }); g.tube([V(0, 1.28, 0.55), V(0, 1.24, 0.8), V(0, 1.06, 1.08)], [0.22, 0.21, 0.11], { seg: 9, col: c2, col2: c, w: HEAD }); g.tube([V(0, 1.02, 0.95), V(0, 0.78, 0.98)], [0.07, 0.005], { seg: 5, col: '#f0e0d0', w: HEAD });
    pairs(s => {
      g.tube([V(0.17 * s, 1.32, 0.58), V(0.42 * s, 1.24, 0.5)], [0.08, 0.01], { seg: 5, flat: 0.5, col: c, w: HEAD });
      if (path === 'storm') { g.tube([V(0.1 * s, 1.44, 0.58), V(0.24 * s, 1.44 + 0.22 * k, 0.4), V(0.18 * s, 1.44 + 0.32 * k, 0.32), V(0.36 * s, 1.44 + 0.62 * k, 0.08)], [0.075, 0.07, 0.06, 0.004], { seg: 5, col: c, col2: E, glow: 0.8, w: HEAD }); if (stage > 1) g.sheet(V(0.24 * s, 1.02, 0.18), [V(0.9 * s, 1.5, 0.22), V(1.4 * s, 1.42, -0.1), V(1.05 * s, 1.12, -0.42), V(0.4 * s, 0.95, -0.35)], { col: c, col2: E, glow: 0.4, beat: 0.55 }); }
      else g.tube(curve([V(0.1 * s, 1.44, 0.58), V(0.2 * s, 1.44 + 0.3 * k, 0.36), V(0.34 * s * k, 1.42 + 0.22 * k, 0.36 - 0.42 * k)], 7), [0.085 * Math.sqrt(k), 0.07 * Math.sqrt(k), 0.005], { seg: 6, col: '#d8c0a0', col2: path ? E : '#f4e4cc', glow: path ? 0.45 : 0, ridge: 0.12, twist: 14, w: HEAD });
      if (path === 'ember') for (let i = 0; i < 2 + 2 * stage; i++) g.crystal(V(0.25 * s, 1.02 - (i % 2) * 0.12, 0.32 - i * 0.16), V(0.8 * s, 0.8, -0.3), 0.22 + 0.1 * stage, 0.075, { col: E, glow: 0.6 });
      if (path === 'storm') for (let i = 0; i < stage; i++) g.ball(V(0.36 * s, 0.95, 0.2 - i * 0.4), 0.07, { seg: 6, col: E, glow: 1.4 });
    });
    g.leaves(V(0, 0.84, 0.38), [0.33, 0.27, 0.22], 40, 0.2, [c2, '#f4e4d4', c], { wind: 0 }); if (path === 'ember' && stage > 1) g.ball(V(0, 0.86, 0), [0.4, 0.33, 0.52], { seg: 11, col: '#2a1a1e', col2: '#5a3028', bump: 0.14 });
    legs(g, { gap: 0.22, front: 0.32, back: -0.4, hip: 0.78, r: 0.095, col: c, foot: d }); g.tube([V(0, 0.92, -0.52), V(0, 1.1, -0.72)], [0.09, 0.01], { seg: 5, col: c2, w: [0, 0, 0, 0.5] }); eyes(g, 0.17, 1.3, 0.84, 0.05, { ember: '#ffd24a', storm: '#f0d4ff' }[path] || '#ffe8b0'); return g;
  }
}; }
