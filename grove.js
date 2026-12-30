// The homes you build, standing on your own tree, and the companions living in them.
import * as THREE from 'three';
import { Geo, V, curve, reseed } from './shapes.js';
import { solid } from './world.js';
import { trophy } from './basin.js';
import { trophy as saltDoor } from './shore.js';
import { trophy as lanterns } from './under.js';
import { ground, lift, U } from './look.js';

const WOOD = '#5a3a4a', WOOD2 = '#8a5a56', LAMP = '#ffd27a', LEAF = ['#7fc23a', '#a8dc4a', '#4f9a35'];
// where each home sits, in the tree's own measure (about 10 tall), always on the side the Grove view looks from
function spots(type, stage) {
  const r = type === 'spire' ? 1.3 + 0.25 * stage : type === 'grove' ? 0.5 : (type ? 1.12 + 0.12 * stage : 0.72) * 0.72, z = type === 'grove' ? 2.35 : 0;
  return { trunk: V(0, type === 'spire' ? 1.35 : type === 'grove' ? 1.75 : 2.15, z + r), branch: V(type === 'grove' ? 2.1 : 1.75, 4.55, 1.5), root: V(-2.7, 0.05, 1.9), from: V(type === 'grove' ? 0.7 : 0.25, 4, type === 'grove' ? 1.3 : 0.3) };
}
const lamp = (g, at, r = 0.1) => { g.ball(at, r, { seg: 8, col: LAMP, glow: 1 }); };
const hoop = (g, at, w, h, r, o) => { const pts = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * 6.283; pts.push(V(at.x + Math.cos(a) * w, at.y + Math.sin(a) * h, at.z)); } g.tube(pts, () => r, { seg: 7, ...o }); };
const BUILD = {
  branch(g, p, big, from) {
    const R = big ? 0.95 : 0.72;
    for (const s of [-0.35, 0.35]) g.tube(curve([from, from.clone().lerp(p, 0.55).add(V(s, -0.35, 0)), p.clone().add(V(s, -0.12, 0))], 8), [0.22, 0.15, 0.1], { seg: 7, col: '#4a2a48', col2: WOOD, ridge: 0.12 });
    for (let k = 0; k < 4; k++) { const pts = [], q = R * (0.62 + k * 0.13); for (let i = 0; i <= 20; i++) { const a = i / 20 * 6.283; pts.push(V(p.x + Math.cos(a) * q, p.y - 0.12 + k * 0.13 + Math.sin(a * 5 + k) * 0.03, p.z + Math.sin(a) * q)); } g.tube(pts, () => 0.1, { seg: 5, col: k % 2 ? WOOD : WOOD2, bump: 0.2 }); }
    g.ball(p, [R * 0.7, 0.08, R * 0.7], { seg: 10, col: '#6f8a3a' });
    for (let i = 0; i < (big ? 5 : 2); i++) { const a = i * 2.4 + 0.6, q = V(p.x + Math.cos(a) * R, p.y - 0.5 - (i % 2) * 0.25, p.z + Math.sin(a) * R); g.tube([q.clone().setY(p.y), q], [0.02, 0.02], { seg: 4, col: WOOD }); lamp(g, q); }
    if (big) { for (const s of [-1, 1]) g.tube(curve([V(p.x + s * R, p.y, p.z - 0.3), V(p.x + s * R * 0.95, p.y + 1, p.z - 0.35), V(p.x, p.y + 1.55, p.z - 0.3)], 7), [0.09, 0.05], { seg: 5, col: WOOD }); g.leaves(V(p.x, p.y + 1.5, p.z - 0.25), [R * 1.15, 0.35, R * 0.9], 90, 0.36, LEAF, { glow: 0.05, wind: 0.2 }); }
  },
  trunk(g, p, big) {
    const w = big ? 0.52 : 0.4, h = big ? 0.68 : 0.52; g.ball(V(p.x, p.y, p.z), [w, h, 0.16], { seg: 12, col: '#1a0a18' }); g.ball(V(p.x, p.y + h * 0.1, p.z + 0.05), [w * 0.6, h * 0.62, 0.13], { seg: 10, col: '#ff9a3a', glow: 0.3 });
    hoop(g, V(p.x, p.y, p.z + 0.1), w, h, big ? 0.13 : 0.1, { col: WOOD2, col2: WOOD, bump: 0.15 }); g.ball(V(p.x, p.y - h - 0.12, p.z + 0.32), [w * 1.6, 0.13, 0.55], { seg: 12, col: '#7a4a5a', col2: '#c98a5a', bump: 0.08 }); lamp(g, V(p.x + w + 0.16, p.y + h * 0.55, p.z + 0.22), 0.11);
    if (big) { lamp(g, V(p.x - w - 0.16, p.y + h * 0.55, p.z + 0.22), 0.11); g.leaves(V(p.x, p.y + h + 0.16, p.z + 0.25), [w * 1.5, 0.2, 0.4], 50, 0.28, LEAF, { glow: 0.05, wind: 0.1 }); }
  },
  root(g, p, big) {
    const k = big ? 1.25 : 1; g.ball(V(p.x, p.y, p.z - 0.45), [1.05 * k, 0.95 * k, 0.8 * k], { seg: 13, col: '#241a34', col2: '#4c6a3a', bump: 0.14 }); g.ball(V(p.x, p.y + 0.36 * k, p.z + 0.22 * k), [0.42 * k, 0.44 * k, 0.16], { seg: 10, col: '#1a0a18' }); g.ball(V(p.x, p.y + 0.34 * k, p.z + 0.27 * k), [0.27 * k, 0.3 * k, 0.13], { seg: 9, col: '#ff9a3a', glow: 0.3 });
    for (let i = 0; i < 3; i++) { const r = (0.52 + i * 0.11) * k; g.tube(curve([V(p.x - r, p.y - 0.1, p.z + 0.25 - i * 0.12), V(p.x - r * 0.75, p.y + r * 1.15, p.z + 0.22 - i * 0.12), V(p.x + r * 0.7, p.y + r * 1.2, p.z + 0.22 - i * 0.12), V(p.x + r, p.y - 0.1, p.z + 0.25 - i * 0.12)], 12), () => 0.085, { seg: 6, col: i % 2 ? WOOD : WOOD2, bump: 0.15 }); }
    lamp(g, V(p.x + 0.72 * k, p.y + 0.62 * k, p.z + 0.4), 0.1); if (big) { lamp(g, V(p.x - 0.72 * k, p.y + 0.62 * k, p.z + 0.4), 0.1); for (let i = 0; i < 5; i++) { const a = i * 1.1 - 0.4; g.tube([V(p.x + Math.cos(a) * 1.35, p.y - 0.1, p.z + Math.sin(a) * 0.8), V(p.x + Math.cos(a) * 1.37, p.y + 0.35 + (i % 2) * 0.15, p.z + Math.sin(a) * 0.8)], [0.05, 0.04], { seg: 5, col: '#cdb8d8' }); g.ball(V(p.x + Math.cos(a) * 1.37, p.y + 0.4 + (i % 2) * 0.15, p.z + Math.sin(a) * 0.8), [0.17, 0.09, 0.17], { seg: 8, col: '#7ff4ff', glow: 0.5 }); } }
  }
};
// what the Hollow Stag leaves in your wood: its antlers, still burning, rising from your crown
function antlers(g) {
  for (const s of [1, -1]) { const m = curve([V(0.3 * s, 4.3, 0.5), V(1.6 * s, 5.4, 1.4), V(2.7 * s, 7, 1.7), V(2.5 * s, 8.9, 1.5)], 12); g.tube(m, [0.26, 0.2, 0.14, 0.02], { seg: 7, col: '#b8a890', col2: '#ff6a1a', glow: 0.1, ridge: 0.12 }); for (const [k, x, y, z] of [[4, 0.9, 0.9, 0.7], [7, 1.2, 0.8, 0.1], [9, -0.7, 1.2, 0.3]]) g.tube(curve([m[k], m[k].clone().add(V(x * 0.7 * s, y * 0.4, z * 0.6)), m[k].clone().add(V(x * s, y, z))], 5), [0.13, 0.08, 0.01], { seg: 6, col: '#b8a890', col2: '#ff6a1a', glow: 0.14 }); }
}

// the White Wyrm's ice stands in a ring around your trunk; the Drowned King's crown circles it; the Roc's quills fan out of your leaves
const TROPHY = {
  basin: g => trophy(g, curve),
  shore: saltDoor,
  under: lanterns,
  glimmer: antlers,
  rime(g) { for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283 + 0.2, c = Math.cos(a), s = Math.sin(a), h = 0.9 + (i * 7 % 5) * 0.28; g.crystal(V(c * 2, -0.1, s * 2), V(c * 0.55, 1, s * 0.55), h * 1.3, 0.17, { col: i % 2 ? '#bfeaff' : '#6fb4dc', glow: 0.3, sides: 4 }); } },
  mire(g) { const pts = []; for (let i = 0; i <= 30; i++) { const a = i / 30 * 6.283; pts.push(V(Math.cos(a) * 1.75, 3.35 + 0.16 * Math.sin(a * 5), Math.sin(a) * 1.75)); } g.tube(pts, () => 0.13, { seg: 6, col: '#4a3a24', col2: '#4a3a24', bump: 0.2 }); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283, c = Math.cos(a), s = Math.sin(a), h = i % 2 ? 0.55 : 0.95; g.tube(curve([V(c * 1.75, 3.35, s * 1.75), V(c * 2.1, 3.4 + h * 0.5, s * 2.1), V(c * 1.95, 3.4 + h, s * 1.95)], 5), [0.12, 0.08, 0.005], { seg: 5, col: '#4a3a24', col2: '#5affc0', glow: 0.35 }); } },
  crag(g) { for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, x = u * 2.3, y = 6.2 - Math.abs(u) * 1.3; const tip = V(x * 1.75, y + 2.7 - Math.abs(u) * 0.9, -0.5), root = V(x * 0.45, 5, -0.4); g.tube(curve([root, root.clone().lerp(tip, 0.55).add(V(0, 0.2, 0)), tip], 8), u2 => 0.07 + 0.2 * Math.sin(u2 * 3), { seg: 6, flat: 0.35, col: '#33285c', col2: '#e0b8ff', glow: 0.32 }); } }
};

export class Grove {
  constructor() { this.group = null; this.pop = {}; this.key = ''; this.who = []; }
  sync(G, world, life, t, dt, close) {
    const tree = world.tree, shape = world.shape(G), own = G.zone === 'glimmer' || world.home, worn = Object.keys(TROPHY).filter(id => Sim.Traits.has(G, id)), key = [shape.type, shape.stage, own, ...Object.values(G.homes).map(h => h.lvl), ...worn].join();
    if (this.group?.parent !== tree || key !== this.key) {
      if (this.group) { this.group.removeFromParent(); this.group.traverse(o => o.geometry?.dispose()); }
      this.key = key; this.group = new THREE.Group(); tree.add(this.group); this.at = spots(shape.type, shape.stage); this.parts = {}; this.up = {}; this.worn = [];
      // homes stand on your first tree, so a sprout elsewhere has none; what bosses left goes wherever your mind does
      if (own) for (const k in G.homes) { const lvl = G.homes[k].lvl; if (!lvl) continue; reseed(k.length * 53); const g = new Geo(), p = this.at[k]; BUILD[k](g, p.clone(), lvl > 1, this.at.from); const m = new THREE.Mesh(g.build(), solid); m.frustumCulled = false; this.group.add(m); this.parts[k] = m; }
      for (const id of worn) { const g = new Geo(); TROPHY[id](g); const m = new THREE.Mesh(g.build(), solid); m.frustumCulled = false; this.group.add(m); this.worn.push([id, m]); }
    }
    // your tree stretches as it grows: homes ride up on a low bough, and what bosses left goes with the trunk and the crown
    const wide = 1 + U.uUp.value.y, HOLD = { trunk: 1, branch: 0.42, root: 0 }; for (const k in this.parts) this.up[k] = (lift(this.at[k].y) - this.at[k].y) * HOLD[k];
    for (const [id, m] of this.worn) if (id === 'glimmer' || id === 'crag') { m.scale.setScalar(wide); m.position.y = lift(4.4) - 4.4 * wide; } else if (id === 'basin' || id === 'under' || id === 'shore') { const k = 1 + U.uUp.value.z; m.scale.set(k, 1, k); } else if (id === 'mire') { const k = 1 + U.uUp.value.z; m.scale.set(k, 1, k); m.position.y = lift(3.35) - 3.35; }
    // a new home springs up from where it stands
    for (const k in this.parts) { const u = this.pop[k] = Math.min(1, (this.pop[k] ?? 1) + dt * 1.6), e = Math.max(0.01, 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2), p = this.at[k]; this.parts[k].scale.setScalar(e); this.parts[k].position.copy(p).multiplyScalar(1 - e); this.parts[k].position.y += this.up[k]; if (k === 'trunk') this.parts[k].position.z += this.at[k].z * U.uUp.value.z; }
    // whoever is at home, and in the Grove view also those with nowhere to live yet
    const s = world.grown, y0 = tree.position.y, size = 0.42 * Math.max(0.75, s); this.who = []; if (!own) return;
    for (const k in G.homes) {
      const h = G.homes[k]; if (!h.lvl) continue; const q = this.at[k], p = { x: q.x, y: q.y + this.up[k], z: q.z * (k === 'trunk' ? 1 + U.uUp.value.z : 1) }, big = h.lvl > 1;
      life.light(p.x * s, y0 + (p.y + 0.4) * s, (p.z + 0.9) * s, 3.4 * s + 1, [1.1, 0.62, 0.22], 3);
      if (!h.who || G.out.includes(h.who) || Sim.Jobs.jobOf(G, k) === 'guard' && !close) continue;
      const at = k === 'branch' ? [p.x, p.y + 0.06, p.z] : k === 'trunk' ? [p.x, p.y - (big ? 0.68 : 0.52), p.z + 0.38] : [p.x + 0.15, 0, p.z + (big ? 1.25 : 1)], x = at[0] * s, z = at[2] * s;
      life.resident(h.who, G, x, k === 'root' ? ground(x, z) : y0 + at[1] * s, z, 0.25 * Math.sin(t * 0.4 + k.length), size); this.who.push(h.who);
    }
    if (close) Object.keys(G.allies).filter(a => !this.who.includes(a)).forEach((a, i) => { const x = (2.4 + i * 1.6) * s, z = (3 - i * 0.5) * s; life.resident(a, G, x, ground(x, z), z, -0.3 + 0.3 * Math.sin(t * 0.3 + i), size * 1.15); });
  }
  // where to write each home's name in the Grove view
  labels(G, world) { return Object.keys(G.homes).map(k => { const p = this.at[k]; return { k, x: p.x * world.grown, y: world.tree.position.y + (p.y + (this.up[k] || 0) + (k === 'branch' ? 1.9 : k === 'trunk' ? 0.95 : 1.65)) * world.grown, z: p.z * world.grown, built: G.homes[k].lvl }; }); }
}
