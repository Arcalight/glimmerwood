// When a root ends on a resource. The resource never moves: the root splits into a ring around it, the bush or
// tower stands on that ring, and a few feeders reach in, lit in the resource's color, and drink it.
// Only the picture changes: the rules still use the branch point's real place.
import * as THREE from 'three';
import { wx, wz, mx, my, ground } from './look.js';
import { V, curve } from './shapes.js';

const LANDS = 3, RING = 2.65, SEAT = 2.95, CLEAR = 2.55; // a root this near has landed; the ring; the tower on it; how far other roots keep away
const TINT = { amber: '#ff9a1e', honey: '#ffd45a', ember: '#ff5a18', tide: '#30f0d8', frost: '#c8ecff', storm: '#a868ff', sap: '#5fdcff', lamp: '#ff9ae8' };
const BUSH = ['#7fc23a', '#a8dc4a', '#4f9a35', '#d0ee6a'];

let seats = new WeakMap(), owners = new Map(), origins = new Map();
// where a branch point's bush, tower, sign and light are drawn, in the rules' units
export const seatOf = n => seats.get(n) || n;
// where a shot from this place is drawn from
export const shotFrom = f => origins.get(f.x + ',' + f.y) || f;
export const landed = d => owners.has(d);

const spin = (c, a, r) => V(c.x + Math.cos(a) * r, 0, c.z + Math.sin(a) * r), apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
// the tower goes to the side of the resource nearest its root: never in front of it or straight behind, as the camera first sees it
function side(th, taken) {
  const tilt = Math.max(-0.6, Math.min(0.1, Math.asin(Math.sin(th)))), a = Math.cos(th) >= 0 ? tilt : Math.PI - tilt;
  const back = Math.sin(a + 0.9) < Math.sin(a - 0.9) ? 0.9 : -0.9; // a second tower goes behind the first before it goes in front
  for (const o of [0, back, Math.PI, -back, 2 * back, -2 * back]) if (taken.every(t => apart(t, a + o) > 0.8)) return a + o;
  return a;
}

// Works out every root's way. Returns a Map: branch id -> { from, to, land, avoid, key }; a new key means it must be drawn again
export function plan(G) {
  seats = new WeakMap(); owners = new Map(); origins = new Map();
  const by = new Map(G.nodes.map(n => [n.id, n])), out = new Map(), on = new Map(), D = G.deposits.map(d => ({ d, x: wx(d.x), z: wz(d.y) }));
  for (const n of G.nodes) {
    const a = by.get(n.p); if (!n.id || !a) continue;
    const B = V(wx(n.x), 0, wz(n.y)), pa = out.get(a.id)?.land; let from = V(wx(a.x), 0, wz(a.y)), to = B, land = null, c = null, best = LANDS;
    for (const q of D) { const r = Math.hypot(q.x - B.x, q.z - B.z); if (r < best) { best = r; c = q; } }
    if (pa) from = spin(pa.c, pa.c === c ? pa.seat : Math.atan2(B.z - pa.c.z, B.x - pa.c.x), RING); // a root growing on from a ring starts at its rim
    if (c) {
      const taken = on.get(c) || on.set(c, []).get(c), th = Math.atan2(from.z - c.z, from.x - c.x), first = !taken.length, seat = side(th, taken); taken.push(seat);
      land = { c, k: c.d.k, d: c.d, th: first ? th : seat, seat, first }; to = spin(c, land.th, RING); if (first) owners.set(c.d, n.id);
      const s = spin(c, seat, SEAT); seats.set(n, { x: mx(s.x), y: my(s.z) }); origins.set(n.x + ',' + n.y, { x: mx(s.x), y: my(s.z) }); land.at = s;
    }
    const L = to.clone().sub(from), l2 = L.x * L.x + L.z * L.z || 1;
    const avoid = D.filter(q => !(q === c && land.first)).filter(q => { const u = Math.max(0, Math.min(1, ((q.x - from.x) * L.x + (q.z - from.z) * L.z) / l2)); return Math.hypot(q.x - from.x - L.x * u, q.z - from.z - L.z * u) < CLEAR; });
    out.set(n.id, { from, to, land, avoid, key: [from.x, from.z, to.x, to.z, land ? land.seat + (land.first ? 'r' : 's') : 0].map(v => typeof v === 'number' ? v.toFixed(2) : v).join() + avoid.map(q => q.x.toFixed(1) + q.z.toFixed(1)).join() });
  }
  return out;
}

// bends the middle of a root around resources it only passes
export function bend(pts, from, to, avoid) {
  const t = to.clone().sub(from).setY(0).normalize(), s = V(-t.z, 0, t.x);
  for (const q of avoid) {
    const off = (from.x - q.x) * s.x + (from.z - q.z) * s.z, way = off < 0 ? -1 : 1; // the side it already passes on
    pts.forEach((p, i) => { if (!i || i === pts.length - 1) return; const f = (p.x - q.x) * t.x + (p.z - q.z) * t.z, o = (p.x - q.x) * s.x + (p.z - q.z) * s.z, far = CLEAR + 0.35; if (Math.abs(f) >= far) return; const want = Math.sqrt(far * far - f * f) * way; if (o * way < want * way) p.addScaledVector(s, want - o); });
  }
}

export const REACHES = 0.74; // the root itself is this much of the growing; the ring and feeders are the rest
export function grip(g, land, end) {
  const { c, th, seat } = land, P = (a, r, y) => { const p = spin(c, a, r); p.y = ground(p.x, p.z) + y; return p; }, W = (f, t, z = 0) => u => [0, f + (t - f) * u, z && z + u, 0];
  for (const s of [1, -1]) {
    const pts = [end.clone()]; for (let i = 1; i <= 12; i++) { const u = i / 12; pts.push(P(th + s * u * 3.02, RING - 0.12 * Math.sin(u * 9 + s), 0.2 + 0.24 * Math.sin(u * 3.14) + (s > 0 ? 0.1 : -0.04) * Math.sin(u * 12))); }
    if (s > 0) pts.push(P(th + 3.4, 2.35, 0.5), P(th + 3.7, 2.25, 0.7)); else pts.push(P(th - 3.35, 2.95, 0.3), P(th - 3.6, 3.1, 0.55));
    g.tube(curve(pts, 40), u => 0.33 * (1 - 0.68 * u), { seg: 8, col: '#4a2a48', col2: '#7a8a3a', ridge: 0.16, twist: 7, bump: 0.08, w: W(REACHES, 0.93) });
    for (const u of [0.22, 0.45, 0.68, 0.9]) g.leaves(P(th + s * u * 3.02, 2.7, 0.42), [0.42, 0.18, 0.42], 11, 0.32, BUSH, { glow: 0.08, wind: 0.12, w: [0, REACHES + 0.19 * u, 0, 0] });
  }
  // four feeders, one from each side, clear of the tower. aW.z runs 1 at the ring to 2 at the tip, for the light and the swallowing
  for (const [o, r, h, k] of [[0.75, 0.3, 0.34, 0.32], [2.3, 0.42, 0.42, -0.3], [3.8, 0.36, 0.36, 0.34], [5.35, 0.45, 0.4, -0.3]]) {
    const a = seat + o; g.tube(curve([P(a, RING - 0.05, 0.36), P(a + k * 0.45, 2.15, 0.52), P(a + k, 1.45, h), P(a + k * 0.7, 0.85, h * 0.85), P(a + k * 0.3, r, 0.3)], 18), u => 0.15 - 0.085 * u, { seg: 7, col: '#4a2a48', w: W(0.86, 0.995, 1) });
  }
}
export const tint = k => new THREE.Color(TINT[k] || '#8ff6ff');
// swelling that travels from the resource to the ring, and light in the resource's own color. uDrink.w: 1 gathering, less when idle, near 0 when empty
export const SWALLOW = 'if(aW.z>.5) p+=n*.075*uDrink.w*pow(.5+.5*sin((aW.z-1.)*9.+uT*3.4),4.);';
export const GLOW = 'if(vA.z>.5){ float f=pow(.5+.5*sin((vA.z-1.)*9.+uT*3.4),4.); alb=mix(alb,uDrink.rgb*.7,.25+.55*uDrink.w); em+=uDrink.rgb*(.06+uDrink.w*(.3+1.1*f)); }';
export const drink = d => d.k === 'sap' ? 1 : d.k === 'lamp' ? (d.out > 0 ? 0 : 0.6) : d.left < 1 ? 0 : d.busy ? 1 : 0.35;
