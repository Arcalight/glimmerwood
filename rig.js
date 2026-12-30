// Joints for a beast that has to act. In play every beast is one piece drawn many at a time (life.js); when a boss dies, a
// Puppet takes its place: the same model, bent by bones, with legs that stay planted until they give and loose parts that swing on.
// What each boss does with them is in deaths.js.
import * as THREE from 'three';
import { hide, NEAR } from './life.js';
import { ground } from './look.js';
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), MAX = 24;
export const smooth = (a, b, t) => { const u = Math.max(0, Math.min(1, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
// how a part moves toward a key: in = falling, out = arriving softly, io = by its own will
const EASE = { in: u => u * u, out: u => 1 - (1 - u) ** 2, io: u => u * u * (3 - 2 * u) };
// keys: [time, ...values, ease]. Everything starts from rest
export function track(keys, t, out, n = 3) {
  let a = null, b = null; for (const k of keys || []) { if (k[0] <= t) a = k; else { b = k; break; } }
  for (let i = 0; i < n; i++) { const from = a ? a[i + 1] : n === 1 && keys ? keys[0][1] : 0; out[i] = b ? from + (b[i + 1] - from) * EASE[b[n + 1] || 'io']((t - (a ? a[0] : 0)) / (b[0] - (a ? a[0] : 0))) : from; } return out;
}

const RIG = { head: `uniform float uLife, uGone; uniform vec3 uEdge; varying float vGl, vLast;`, vhead: `attribute vec4 bI, bK; uniform mat4 uB[${MAX}]; uniform float uG[${MAX}], uFlap, uGy, uDrape, uMelt, uSink; uniform vec4 uHeart;`,
  pre: `mat4 bm=uB[int(bI.x)]*bK.x+uB[int(bI.y)]*bK.y+uB[int(bI.z)]*bK.z; p=(bm*vec4(p,1.)).xyz; n=mat3(bm)*n; vGl=uG[int(bI.x)]; vLast=1.-clamp(distance(position,uHeart.xyz)/uHeart.w,0.,1.);`,
  // the fallen follow the lie of the land, press flat where they touch it, and may melt into it or sink
  world: `w.y+=(ground(w.xz)-uGy)*uDrape; float gy=ground(w.xz)+.06, low=max(0.,gy-w.y)*uDrape; w.y+=low*.8;
  if(uMelt>0.){ float q=smoothstep(0.,1.,uMelt*1.7-(w.y-gy)*.12); w.xz+=N.xz*q*.4; w.y=mix(w.y,gy+.1+.12*sin(w.x*3.+uT*2.)*sin(w.z*2.6-uT),q*.96); N=normalize(mix(N,vec3(0.,1.,0.),q*.8)); } w.y-=uSink;`,
  surf: `em*=vGl; alb*=mix(.62,1.,uLife); if(uGone>0.){ float z=noise(vO.xz*6.+vO.y*6.)*.5+vLast*.5+.03, q=uGone*1.05; if(z<q) discard; em+=uEdge*3.*smoothstep(.13,0.,z-q); }` };

export class Puppet {
  // D: an entry of deaths.js
  constructor(life, k, D) {
    this.life = life; this.k = k; this.D = D; const herd = life.herd(k), src = (NEAR.d && herd.full || herd.lite).m.geometry, g = new THREE.BufferGeometry();
    for (const n of ['position', 'normal', 'aC', 'aG', 'aW']) g.setAttribute(n, src.attributes[n]); g.setIndex(src.index);
    this.bones = []; this.by = {}; const bone = (name, parent, at, loose = 0) => { const b = { name, i: this.bones.length, parent: this.by[parent], at: v(...at), loose, a: [0, 0, 0], s: [0, 0, 0], to: [0, 0, 0], m: new THREE.Matrix4(), free: null }; this.bones.push(b); return this.by[name] = b; };
    for (const b of D.bones) bone(...b);
    // a leg is two bones that reach from the hip to wherever the foot stands
    this.legs = Object.entries(D.legs || {}).map(([name, L]) => { const a = bone(name, L.on, L.hip), b = bone(name + '2', name, L.knee), F = v(...L.foot), hip = a.at, knee = b.at; a.isLeg = b.isLeg = true; return { name, a, b, F, l1: hip.distanceTo(knee), l2: knee.distanceTo(F), d1: knee.clone().sub(hip).normalize(), d2: F.clone().sub(knee).normalize(), bend: L.pole ? v(...L.pole) : v(0, 0, L.bend || 1), off: [0, 0, 0], sp: [0, 0, 0], to: [0, 0, 0] }; });
    const P = src.attributes.position, W = src.attributes.aW, G = src.attributes.aG, C = src.attributes.aC, N = P.count, I = new Float32Array(N * 4), K = new Float32Array(N * 4);
    for (let i = 0; i < N; i++) {
      const w = D.bind({ x: P.getX(i), y: P.getY(i), z: P.getZ(i), leg: W.getX(i), ph: W.getY(i), head: W.getZ(i), tail: W.getW(i), glow: G.getX(i), red: C.getX(i) > C.getY(i) }).filter(q => q[1] > 0.001).sort((a, b) => b[1] - a[1]).slice(0, 3), sum = w.reduce((a, q) => a + q[1], 0);
      w.forEach(([n, q], j) => { I[i * 4 + j] = this.by[n].i; K[i * 4 + j] = q / sum; });
    }
    g.setAttribute('bI', new THREE.BufferAttribute(I, 4)); g.setAttribute('bK', new THREE.BufferAttribute(K, 4));
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(4), 4); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b);
    this.u = { uB: { value: Array.from({ length: MAX }, () => new THREE.Matrix4()) }, uG: { value: new Array(MAX).fill(1) }, uFlap: { value: 1 }, uGy: { value: 0 }, uDrape: { value: 0 }, uMelt: { value: 0 }, uSink: { value: 0 }, uHeart: { value: new THREE.Vector4(...(D.heart || [0, 1.5, 0, 4])) }, uLife: { value: 1 }, uGone: { value: 0 }, uEdge: { value: v(...(D.edge || [0.1, 0.95, 1])) } };
    this.m = new THREE.InstancedMesh(g, hide(k, RIG, this.u), 1); this.m.frustumCulled = false; this.m.visible = false; life.scene.add(this.m); this.pos = [0, 0, 0]; this.ps = [0, 0, 0]; this.pt = [0, 0, 0]; this.off = v();
  }
  // stand where the living beast stood. side: -1 plays everything mirrored, so it always falls open to the camera
  start(at, side = 1) {
    Object.assign(this, { x: at.x, z: at.z, h: at.h, size: at.size, ph: at.ph || 0, go: at.go || 0, bite: at.lunge || 0, side, t: 0, hit: 0.5 }); this.gy = ground(at.x, at.z); this.hover = (at.y - this.gy) / at.size;
    for (const b of this.bones) { b.a.fill(0); b.s.fill(0); b.free = null; } for (const l of this.legs) { l.off.fill(0); l.sp.fill(0); } this.pos.fill(0); this.ps.fill(0);
    this.m.setMatrixAt(0, new THREE.Matrix4().compose(v(at.x, this.gy, at.z), new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), at.h), v(at.size, at.size, at.size))); this.m.instanceMatrix.needsUpdate = true; this.world = new THREE.Matrix4(); this.m.getMatrixAt(0, this.world); this.u.uGy.value = this.gy; this.step(0); this.m.visible = true;
  }
  // begin partway, with every part already where its keys have it by then
  skip(t) {
    const { D } = this, S = this.side; this.t = t; for (const b of this.bones) if (!b.isLeg) { track(D.turn[this.twin(b.name)], t, b.a); b.a[1] *= S; b.a[2] *= S; } track(D.pos, t, this.pos); this.pos[0] *= S; for (const l of this.legs) { track(D.feet?.[this.twin(l.name)], t, l.off); l.off[0] *= S; } this.hover = 0; this.step(0);
  }
  // a part's own keys, or its twin's when mirrored
  twin(n) { return this.side > 0 ? n : n.replace(/[LR](?=2?$)/, c => (c === 'L' ? 'R' : 'L')); }
  // a blow through the whole body
  jolt(p) { for (const b of this.bones) if (b.loose) { b.s[0] += p * b.loose * (Math.random() - 0.7) * 5; b.s[2] += p * b.loose * (Math.random() - 0.5) * 5; } }
  num(name, d) { const q = this.D[name]; return q ? track(q, this.t, N1, 1)[0] : d; }
  step(dt) {
    const { D, u } = this, S = this.side, pull = (x, s, to, f, z, h) => { for (let i = 0; i < 3; i++) { s[i] += ((to[i] - x[i]) * f * f - 2 * z * f * s[i]) * h; x[i] += s[i] * h; } }; let left = dt;
    // small even steps, so a slow phone sees the same fall as a fast one
    do {
      const h = Math.min(left, 1 / 90); left -= h; this.t += h; const t = this.t;
      for (const b of this.bones) { if (b.isLeg) continue; track(D.turn[this.twin(b.name)], t, b.to); b.to[1] *= S; b.to[2] *= S; pull(b.a, b.s, b.to, 34 - 22 * b.loose, 0.95 - 0.55 * b.loose, h); }
      track(D.pos, t, this.pt); this.pt[0] *= S; pull(this.pos, this.ps, this.pt, 34, 0.9, h);
      for (const l of this.legs) { track(D.feet?.[this.twin(l.name)], t, l.to); l.to[0] *= S; pull(l.off, l.sp, l.to, 26, 0.85, h); }
    } while (left > 1e-5);
    const t = this.t, root = this.bones[0], lift = this.hover * this.num('lift', 1 - smooth(0, 0.5, t)); this.go *= Math.exp(-dt * 5); this.bite *= Math.exp(-dt * 6); this.hit = Math.max(0, this.hit - dt * 1.6);
    for (const b of this.bones) {
      if (b.isLeg) continue; Q.setFromEuler(E.set(...b.a)); M.compose(A.copy(b.at), Q, ONE).multiply(M2.makeTranslation(-b.at.x, -b.at.y, -b.at.z));
      if (b === root) b.m.makeTranslation(this.pos[0], this.pos[1] + lift, this.pos[2]).multiply(M); else b.m.multiplyMatrices(b.parent.m, M);
      const F = D.free?.[b.name]; if (F && t >= F.t) this.loose(b, F, t - F.t);
    }
    for (const l of this.legs) this.reach(l);
    for (const b of this.bones) { u.uB.value[b.i].copy(b.m); const q = D.glow?.[this.twin(b.name)] || D.glow?.[b.name] || D.glow?.all; u.uG.value[b.i] = q ? track(q, t, N1, 1)[0] : 1; }
    u.uLife.value = this.num('life', 1); u.uGone.value = this.num('gone', 0); u.uMelt.value = this.num('melt', 0); u.uSink.value = this.num('sink', 0) * this.size; u.uFlap.value = this.num('flap', 1); u.uDrape.value = this.num('drape', smooth(0, 0.8, t));
    this.a.setXYZW(0, this.ph, this.go, this.bite, this.hit); this.a.needsUpdate = true; this.off.set(this.pos[0], 0, this.pos[2]);
  }
  // the foot stays where it stands; the knee finds its own place between it and the hip
  reach(l) {
    const { a, b } = l, m = a.parent.m, h = a.at.clone().applyMatrix4(m); QP.setFromRotationMatrix(m); const f = l.F.clone().add(A.set(...l.off)); f.y = Math.max(0.03, f.y);
    const d = f.clone().sub(h); let r = d.length(); const far = (l.l1 + l.l2) * 0.995, near = Math.abs(l.l1 - l.l2) + 0.12; if (r > far || r < near) { const k = Math.min(far, Math.max(near, r)); d.multiplyScalar(k / (r || 1)); r = k; } const dir = d.clone().normalize();
    const pole = l.bend.clone().applyQuaternion(QP); pole.addScaledVector(dir, -pole.dot(dir)); if (pole.lengthSq() < 0.001) pole.set(0, 0, 1); pole.normalize();
    const c = (l.l1 * l.l1 + r * r - l.l2 * l.l2) / (2 * r), knee = h.clone().addScaledVector(dir, c).addScaledVector(pole, Math.sqrt(Math.max(0, l.l1 * l.l1 - c * c))), foot = h.clone().add(d);
    for (const [q, rest, from, to] of [[a, l.d1, h, knee], [b, l.d2, knee, foot]]) { Q.setFromUnitVectors(A.copy(rest).applyQuaternion(QP), B.subVectors(to, from).normalize()).multiply(QP); q.m.compose(from, Q, ONE).multiply(M2.makeTranslation(-q.at.x, -q.at.y, -q.at.z)); }
  }
  // a part that comes off: it drops, bounces once and comes to rest. F: { t, to: [x, y, z], turn: [x, y, z], fall: seconds, roll: seconds }
  loose(b, F, t) {
    if (!b.free) { b.free = { p: b.at.clone().applyMatrix4(b.m), q: new THREE.Quaternion().setFromRotationMatrix(b.m) }; b.free.q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(F.turn[0], F.turn[1] * this.side, F.turn[2] * this.side)); }
    const { p, q, q1 } = b.free, k = Math.min(1, t / F.fall), r = EASE.out(Math.min(1, t / F.roll)), hop = t > F.fall ? Math.max(0, Math.sin(Math.min(1, (t - F.fall) / 0.42) * Math.PI)) * 0.32 : 0;
    A.set(p.x + (F.to[0] * this.side - p.x) * r, p.y + (F.to[1] - p.y) * k * k + hop, p.z + (F.to[2] - p.z) * r); b.m.compose(A, Q.slerpQuaternions(q, q1, r), ONE).multiply(M2.makeTranslation(-b.at.x, -b.at.y, -b.at.z));
  }
  // where a part is now, in the valley
  where(name, at) { const b = this.by[this.twin(name)] || this.bones[0], p = at ? v(at[0] * this.side, at[1], at[2]) : b.at.clone(); p.applyMatrix4(b.m).applyMatrix4(this.world); p.y = Math.max(p.y + (ground(p.x, p.z) - this.gy) * this.u.uDrape.value, ground(p.x, p.z) + 0.2) - this.u.uSink.value; return p; }
}
const N1 = [0], A = v(), B = v(), ONE = v(1, 1, 1), E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4();
