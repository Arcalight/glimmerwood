// What the ending adds to the wood: the other trees' roots coming home, water falling from the World Tree, and its motes.
import * as THREE from 'three';
import { U, COMMON, paint, STRETCH, wx, wz, mx, my, ground, lift, HALF } from './look.js';
import { Geo, V, curve, rand, reseed, WOVEN, girth } from './shapes.js';

const rgb = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; }, FAR = HALF + 26;
export class Ending {
  constructor(world) { this.world = world; this.roots = new Map(); this.falls = null; this.t = 0; }
  clear() { for (const r of this.roots.values()) { this.world.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); } this.roots.clear(); }

  // the clearest straight way in from the edge of the valley, away from the ways already taken
  way(G) {
    const P = [...G.deposits, ...G.lairs].map(o => [wx(o.x), wz(o.y)]), used = [...this.roots.values()].map(r => r.a).filter(a => a != null); let best = 0, most = -1;
    for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, c = Math.cos(a), s = Math.sin(a); let room = 9; for (const [x, z] of P) if (x * c + z * s > 4) room = Math.min(room, Math.abs(x * s - z * c)); for (const u of used) room = Math.min(room, Math.abs(Math.atan2(Math.sin(a - u), Math.cos(a - u))) * 7); if (room > most) { most = room; best = a; } }
    return best;
  }
  // u runs from far away to your trunk; your own roots run the other way, out into the wood
  root(G, id) {
    const g = new Geo(), own = id === 'glimmer', col = WOVEN[id], bark = { seg: 9, col: '#2c1e38', col2: '#4a2a48', ridge: 0.18, ribs: 5, bump: 0.08 }; reseed(id.length * 71 + 9); let a = null;
    const lay = (pts, r) => { const line = curve(pts.map(p => { p.y = ground(p.x, p.z) + p.y; return p; }), 60); g.tube(line, u => r * (1.15 - 0.5 * (own ? u : 1 - u)) + 0.06 * r * Math.sin(u * 60), { ...bark, twist: 26, w: u => [0, u, 0, 0] }); return line; };
    if (own) for (let k = 0; k < 9; k++) { const b = k / 9 * 6.283 + rand(-0.15, 0.15), l = rand(20, 34), pts = []; for (let i = 0; i <= 6; i++) { const u = i / 6, r = 3 + l * u, t = b + Math.sin(u * 5 + k) * 0.1; pts.push(V(Math.cos(t) * r, i === 6 ? -0.5 : 0.05, Math.sin(t) * r)); } lay(pts, 0.42); }
    else {
      a = this.way(G); const c = Math.cos(a), s = Math.sin(a), clear = [...G.deposits, ...G.lairs].map(o => [wx(o.x), wz(o.y)]), bent = [];
      for (let i = 0; i <= 22; i++) { const u = i / 22, r = FAR + (2.6 - FAR) * u, w = Math.sin(u * 11) * 1.3 * Math.sin(u * 3.14), p = V(c * r - s * w, u < 0.03 ? -1 : 0.28, s * r + c * w); for (const [x, z] of clear) { const d = Math.hypot(p.x - x, p.z - z); if (d < 4.4) { p.x += (p.x - x) / (d || 1) * (4.4 - d); p.z += (p.z - z) / (d || 1) * (4.4 - d); } } bent.push(p); }
      const line = lay(bent, 0.95);
      for (let i = 6; i < 58; i += 4) { const p = line[i], q = i % 8 ? 1 : -1, l = rand(2.5, 5.5), u = i / 60, e = V(p.x - c * l * 0.8 - s * q * l, 0, p.z - s * l * 0.8 + c * q * l), m = p.clone().lerp(e, 0.5); m.y = ground(m.x, m.z) + 0.35; e.y = ground(e.x, e.z) - 0.2; g.tube(curve([p, m, e], 7), [0.36, 0.22, 0.03], { ...bark, seg: 6, w: v => [0, Math.min(1, u + v * 0.05), 0, 0] }); }
      this.world.clearWood({ x: mx(0), y: my(0) }, { x: mx(c * FAR), y: my(s * FAR) });
    }
    const m = new THREE.Mesh(g.build(), paint({ near: false, side: THREE.DoubleSide, head: 'uniform float uG,uLive; uniform vec3 uSelf;', uniforms: { uG: { value: 0 }, uLive: { value: 0 }, uSelf: { value: new THREE.Vector3(...rgb(col)) } }, surf: `
      if(vA.y>uG) discard; float vein=smoothstep(.12,.0,abs(noise(vec2(vO.x*1.1+vO.y*2.,vO.z*1.1-vO.y))-.5)); float run=exp(-fract(vA.y*${own ? '2.' : '5.'}-uT*.3)*4.);
      em+=uSelf*vein*(.3+1.5*run)*(.35+.65*uLive); em+=uSelf*2.4*smoothstep(uG-.035,uG,vA.y)*step(uG,1.);` })); m.frustumCulled = false; this.world.scene.add(m);
    const r = { m, a, g: 0, id }; this.roots.set(id, r); return r;
  }

  sync(G, t, dt) {
    const f = G.finale, here = G.zone === 'glimmer', stand = here && f?.phase === 'stand' ? f : null, want = here ? [...(G.world ? G.world.trees : []), ...(stand ? [stand.zone] : [])] : [], life = this.life;
    for (const [id, r] of this.roots) if (!want.includes(id)) { r.g -= dt * 0.5; r.m.material.uniforms.uG.value = r.g; if (r.g <= 0) { this.world.scene.remove(r.m); r.m.geometry.dispose(); r.m.material.dispose(); this.roots.delete(id); } } // an attempt that failed: the root draws back
    for (const id of want) {
      const fresh = !this.roots.has(id), r = this.roots.get(id) || this.root(G, id), to = stand?.zone === id ? 0.04 + 0.96 * stand.p : 1.02; if (fresh && to > 1 && f?.phase !== 'boss') r.g = to; r.g += Math.max(-dt, Math.min(dt * 0.9, to - r.g)); const u = r.m.material.uniforms; u.uG.value = r.g; u.uLive.value += ((stand?.zone === id || f?.phase === 'boss' ? 1 : 0.25) - u.uLive.value) * Math.min(1, dt * 2);
      if (life && stand?.zone === id && r.a != null) { const d = FAR + (2.6 - FAR) * r.g, x = Math.cos(r.a) * d, z = Math.sin(r.a) * d; life.spark(x, ground(x, z) + 0.6, z, 1, rgb(WOVEN[id]), { speed: 3, size: 0.32, life: 1, up: 3 }); }
    }
    // water and motes, once it is the World Tree
    const w = this.world, big = here || w.home ? G.world?.trees.length || 0 : 0, key = big && w.tree ? w.treeKey : null;
    if (this.falls && (this.falls.parent !== w.tree || !key)) { this.falls.removeFromParent(); this.falls.geometry.dispose(); this.falls = null; }
    if (key && !this.falls) { this.falls = new THREE.Mesh(falls(w.shape(G).type, big), this.water || (this.water = water())); this.falls.frustumCulled = false; w.tree.add(this.falls); }
    if (life && big && Math.random() < dt * 9 * big) { const a = Math.random() * 6.283, h = w.high * (0.3 + Math.random() * 0.6), r = w.high * (0.12 + Math.random() * 0.28); life.spark(Math.cos(a) * r, h, Math.sin(a) * r, 1, rgb(WOVEN[G.world.trees[Math.random() * big | 0]]), { speed: 0.8, up: 0.3, size: 0.55, life: 3.4 }); }
  }
}
const water = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: U,
  vertexShader: `uniform vec4 uUp; attribute vec4 aW; varying vec4 vA; void main(){ vec3 p=position,n=normal; vA=aW; ${STRETCH} gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
  fragmentShader: COMMON + `uniform float uFade,uGhost; varying vec4 vA; void main(){ float s=noise(vec2(vA.z*6.,vA.y*7.-uT*1.3))*.6+noise(vec2(vA.z*17.,vA.y*18.-uT*2.8))*.4, e=1.-abs(vA.z*2.-1.);
    gl_FragColor=vec4(vec3(.45,.78,1.)*smoothstep(.3,.85,s+e*.3)*smoothstep(0.,.6,e)*smoothstep(0.,.06,vA.y)*smoothstep(1.,.75,vA.y)*(.75-uFade*.5)*(1.-min(uGhost,1.)),1.); }` });
// ribbons of water down the sides of the foot. vA.y runs down each one, vA.z across it
function falls(type, n) {
  const g = new Geo(); reseed(23); const at = [[0.9, 3.1], [2.5, 2.6], [4.3, 3.3], [5.6, 2.3]];
  at.slice(0, n + 1).forEach(([a, top]) => { const N = 14, c = Math.cos(a), s = Math.sin(a), ids = []; for (let i = 0; i <= N; i++) { const u = i / N, y = top * (1 - u) + 0.05, r = girth(type, y) + 0.05, w = 0.13 + 0.2 * u; for (const q of [0, 1]) { const o = (q - 0.5) * 2 * w; ids.push(g.vert(c * r - s * o, y, s * r + c * o, {}, [0.6, 0.8, 1], [0, u, q, 0], [c, 0.3, s])); } } for (let i = 0; i < N; i++) { const k = i * 2; g.i.push(ids[k], ids[k + 1], ids[k + 2], ids[k + 1], ids[k + 3], ids[k + 2]); } });
  return g.build();
}
