// What moves: beasts and friends, thorns in flight, bursts, sparks and fireflies.
import * as THREE from 'three';
import { eye, U, S, wx, wz, ground, paint, LIGHTS, COMMON, HALF } from './look.js';
import { Geo, V, curve, beast, rand, reseed } from './shapes.js';
import { COATED } from './growth.js';
import { LIFE, dune } from './basin.js';
import { LIFE as SHORE, seaY } from './shore.js';
import { LIFE as DEEP, furrow } from './under.js';
import { seatOf, shotFrom } from './landing.js';

export const ELEMENT = { gnaw: [1, 0.35, 0.12], cinder: [1, 0.36, 0.08], snap: [0.1, 0.95, 0.85], boss: [1, 0.3, 0.05], hop: [0.25, 1, 0.8], shell: [0.4, 1, 0.55],
  wolf: [0.4, 0.8, 1], elk: [0.7, 0.4, 1], leech: [0.5, 1, 0.2], heron: [0.5, 0.9, 1], drake: [1, 0.42, 0.08], ram: [0.72, 0.48, 1], wyrm: [0.35, 0.8, 1], king: [0.15, 1, 0.62], roc: [0.75, 0.5, 1], moth: [0.55, 0.7, 1], kit: [1, 0.7, 0.35], mud: [0.45, 0.95, 0.6], crag: [1, 0.55, 0.3], hunger: [1, 0.22, 0.45], maw: [1, 0.2, 0.4], ...LIFE.ELEMENT, ...DEEP.ELEMENT, ...SHORE.ELEMENT };
const SIZE = { gnaw: 0.8, cinder: 0.95, snap: 1.05, boss: 1.55, hop: 0.95, shell: 0.95, wolf: 0.95, elk: 1, leech: 1.05, heron: 1, drake: 1, ram: 1.05, wyrm: 1.6, king: 1.7, roc: 1.45, moth: 0.95, kit: 0.95, mud: 0.95, crag: 0.95, hunger: 2.4, maw: 1.15, ...LIFE.SIZE, ...DEEP.SIZE, ...SHORE.SIZE }, CAP = 48;
// flyers: how high they hang, and how fast their wings beat. top: where a boss's name goes
const HOVER = { moth: 0.9, drake: 1.1, roc: 1.6, ...DEEP.HOVER, ...SHORE.HOVER }, BEAT = { moth: 11, drake: 7.5, roc: 3.2, crag: 6, mud: 4, ...DEEP.BEAT, ...SHORE.BEAT }, TOP = { boss: 7.4, wyrm: 6.2, king: 5.4, roc: 5.2, hunger: 4.7, maw: 3, ...LIFE.TOP, ...DEEP.TOP, ...SHORE.TOP }, DIGS = { scarab: 9, queen: 9 }; // those that go right under, and how deep
const TINT = { ember: [1, 0.4, 0.08], tide: [0.15, 0.75, 1], frost: [0.5, 0.85, 1], storm: [0.78, 0.45, 1] };
// which model a companion wears now
export const formOf = (G, who) => { const a = G.allies[who], s = Sim.allyStage(a); return s ? `${who}-${a.path}-${s}` : who; };
const lerpAngle = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;

// beasts are lifted out of the dark and wear a red edge, the same in every zone; friends a softer sea-green one
const edge = (tint, col, k) => `alb*=1.5/(1.+.9*max(alb.r,max(alb.g,alb.b))); alb=mix(alb,vec3(${tint}),.3)+.02; em+=vec3(${col})*smoothstep(.5,.95,1.-max(dot(n,V),0.))*${k};`, FOE = edge('.36,.12,.07', '1.15,.12,.03', '1.1'), PAL = edge('.1,.34,.3', '.15,.8,.6', '.3') + 'em*=.55;', OLD = 'alb*=1.5/(1.+.9*max(alb.r,max(alb.g,alb.b))); alb=mix(alb,vec3(.2,.05,.1),.18); em+=vec3(1.1,.1,.2)*smoothstep(.55,.97,1.-max(dot(n,V),0.))*.9;'; // the last beast stays dark, so its mouth and its stumps are what glows

// hair catches light on every tip, so a coated beast keeps more of its own colour and wears its edge thinner
const thin = foe => foe.replace(',.3)+.02', ',.12)+.02').replace('smoothstep(.5,.95', 'smoothstep(.64,.96');
// a beast's surface. rig: the extra shader code of a jointed one (rig.js), more: its uniforms
export function hide(k, rig = null, more = {}) {
  const [name, path] = k.split('-'), coat = COATED.includes(name), foe = Sim.ALLIES[name] ? PAL : k === 'hunger' ? OLD : FOE, c = TINT[path] || ELEMENT[name] || ELEMENT.gnaw, edged = coat ? thin(foe) : foe;
  return paint({ near: false, coat, foe: rig ? `vec3 e0=em; ${edged} em=e0+(em-e0)*uLife;` : edged, world: rig?.world || '', uniforms: { ...more, uEl: { value: new THREE.Vector3(...c) }, uBeat: { value: BEAT[name] || 5 } }, head: 'uniform vec3 uEl; varying vec4 vI, vJ;' + (rig?.head || ''), vhead: 'attribute vec4 iA, iB; uniform float uBeat;' + (rig?.vhead || ''), pre: `vI=iA; vJ=iB;
      float wing=step(9.,aW.y), leg=aW.x*(1.-wing), st=sin(iA.x+aW.y); p.z+=st*leg*.42*iA.y; p.y+=max(0.,cos(iA.x+aW.y))*leg*.28*iA.y;
      float still=1.-step(.001,leg); p.y+=still*(abs(sin(iA.x))*.09*iA.y+sin(uT*2.1+iA.x)*.012); p.z+=aW.z*iA.z*.42; p.y-=aW.z*iA.z*.16; p.z+=still*iA.z*.14;
      p.x+=aW.w*sin(uT*4.+iA.x*.5)*.22${rig ? '*uLife' : ''}; float up=wing*aW.x*${rig ? 'uFlap' : '(1.-iB.y*.8)'}; p.y+=up*(sin(uT*uBeat+iA.x*.4-aW.x*.9)+.25)*.5*abs(p.x)*.62; p.x*=1.-up*.08; p.y*=1.-iB.w*.45; ${rig?.pre || ''}`, surf: `
      float up=smoothstep(-.3,.6,n.y); vec3 q=vO*3.1; float cr=abs(noise(q.xz+q.y*.7)-.5)+abs(noise(q.zy*1.3+4.)-.5)*.6;
      em+=uEl*smoothstep(.12,.02,cr)*(.55+.35*sin(uT*3.+vI.x*.3))*${coat ? '.1' : '.8'}; alb*=.75+.5*noise(vO.xz*7.+vO.y*5.);
      float face=max(dot(n,normalize(cameraPosition-vW)),0.); em+=vec3(1.1,.34,.04)*vJ.x*${k === 'hunger' ? '.22' : '1.'}*smoothstep(.55,.85,noise(vec2(vO.x*4.+vO.z*3.,vO.y*4.-uT*6.)))*face; // burning: licks of flame, not a coat of it
      em+=vec3(.12,.62,.16)*vJ.y*smoothstep(.72,.95,sin(vO.y*11.+vO.x*3.+vO.z*4.))*face; // held: bands of green vine, so its own colours still show
      em+=vec3(.5,.65,1.)*vJ.z*pow(1.-abs(dot(n,normalize(cameraPosition-vW))),2.)*1.4;
      em+=vec3(1.,.85,.7)*max(vI.w,0.)*.6*face*face*face; ${rig?.surf || ''} if(vJ.w>0.){ float z=noise(vO.xz*6.+vO.y*6.); if(z<vJ.w) discard; em+=uTreeCol*3.*smoothstep(.16,0.,z-vJ.w); }` });
}
// Two herds of each kind: the full model close to you and the light one beyond NEAR units (set by the quality level).
export const NEAR = { d: 30 };
class Herd { constructor(scene, k) { this.full = null; this.make = () => { this.full = new Flock(scene, k); }; this.lite = new Flock(scene, k, true); if (NEAR.d) this.make(); }
  add(x, y, z, ...r) { const d = NEAR.d * (this.lite.big ? 2.5 : 1), close = d && Math.hypot(x - eye.x, y - eye.y, z - eye.z) < d; if (close && !this.full) this.make(); (close ? this.full : this.lite).add(x, y, z, ...r); }
  done() { this.lite.done(); this.full?.done(); } }
class Flock {
  constructor(scene, k, lite) {
    const g = beast(k, lite), name = k.split('-')[0];
    this.a = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); this.b = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 4), 4); g.setAttribute('iA', this.a); g.setAttribute('iB', this.b);
    // iA: stride, how hard it walks, lunge, hit flash. iB: burning, held, shield, fading away
    this.m = new THREE.InstancedMesh(g, hide(k), CAP);
    this.m.frustumCulled = false; this.m.count = 0; this.m.visible = false; scene.add(this.m); this.n = 0; this.big = !!Sim.BEASTS[name]?.boss;
  }
  add(x, y, z, heading, size, a, b, roll = 0) {
    if (this.n >= CAP) return; const i = this.n++; M.compose(P.set(x, y, z), roll ? Q.setFromAxisAngle(UP, heading).multiply(TIP.setFromAxisAngle(FORE, roll)) : Q.setFromAxisAngle(UP, heading), Z.setScalar(size)); this.m.setMatrixAt(i, M); this.a.setXYZW(i, ...a); this.b.setXYZW(i, ...b);
  }
  done() { this.m.count = this.n; this.m.visible = this.n > 0; this.n = 0; this.m.instanceMatrix.needsUpdate = this.a.needsUpdate = this.b.needsUpdate = true; }
}
const M = new THREE.Matrix4(), P = V(0, 0, 0), Q = new THREE.Quaternion(), TIP = new THREE.Quaternion(), FORE = V(0, 0, 1), UP = V(0, 1, 0), Z = V(1, 1, 1);

const COLORS = { thorn: [0.75, 1, 0.55], bolt: [0.75, 0.65, 1], spit: [0.6, 1, 0.2], burst: [0.75, 1, 0.45], snare: [0.35, 1, 0.5], bloom: [1, 0.45, 0.12], starfall: [0.65, 0.85, 1], blizzard: [0.6, 0.85, 1], lightning: [0.75, 0.65, 1], bark: [1, 0.7, 0.35], plant: [0.4, 1, 0.8], level: [0.4, 1, 1], slam: [1, 0.35, 0.15], warn: [1, 0.12, 0.05], rain: [0.3, 0.7, 1], aim: [1, 1, 0.85], light: [1, 0.92, 0.6] };
const RESCOL = { amber: [1, 0.6, 0.1], honey: [1, 0.75, 0.25], ember: [1, 0.35, 0.1], tide: [0.2, 1, 0.9], frost: [0.6, 0.85, 1], storm: [0.8, 0.6, 1], lamp: [1, 0.55, 0.88] };

export class Life {
  constructor(scene, q) {
    this.scene = scene; this.herds = {}; this.seen = new WeakMap(); this.ghosts = []; this.was = new Set(); this.shake = 0; this.flashes = [];
    // sparks: a ring of particles the graphics card moves by itself
    const N = this.N = q.sparks, g = new THREE.BufferGeometry(); this.at = 0;
    for (const [n, s] of [['position', 3], ['aV', 3], ['aT', 4], ['aK', 3]]) g.setAttribute(n, new THREE.BufferAttribute(new Float32Array(N * s), s).setUsage(THREE.DynamicDrawUsage));
    g.attributes.aT.array.fill(-99); this.sparks = g;
    const glow = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
    const dot = 'varying vec3 vK; varying float vF; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vK*(smoothstep(1.,.0,r)*.5+smoothstep(.45,.1,r)*1.6)*vF,1.); }';
    this.scale = { value: 600 };
    const pts = new THREE.Points(g, new THREE.ShaderMaterial({ ...glow, uniforms: { ...U, uPx: this.scale }, fragmentShader: dot, vertexShader: `attribute vec3 aV,aK; attribute vec4 aT; uniform float uT,uPx; uniform vec4 uTree; varying vec3 vK; varying float vF;
      void main(){ float t=uT-aT.x, u=t/aT.y; vK=aK; vF=u<1.?1.-u*u:0.; vec3 p=position+aV*t; if(aT.w>0.){ float h=smoothstep(.25,1.,u); vec3 o=uTree.xyz+vec3(sin(aT.x*50.+t*5.),0.,cos(aT.x*50.+t*5.))*(1.-h)*2.; p=mix(position+aV*min(t,.5),o,h); p.y+=sin(h*3.14)*2.; } else p.y-=2.6*t*t;
      vec4 v=viewMatrix*vec4(p,1.); gl_Position=(u<0.||u>1.)?vec4(2.,2.,2.,1.):projectionMatrix*v; gl_PointSize=aT.z*uPx/max(-v.z,1.)*(1.-u*.4); }` }));
    pts.frustumCulled = false; scene.add(pts);
    // fireflies drift around wherever you look
    const f = new THREE.BufferGeometry(), F = q.flies; f.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: F * 3 }, Math.random), 3));
    const flies = new THREE.Points(f, new THREE.ShaderMaterial({ ...glow, uniforms: { ...U, uPx: this.scale }, fragmentShader: dot, vertexShader: `uniform float uT,uPx,uCave; uniform vec3 uFocus,uPlace; uniform sampler2D uSeen; varying vec3 vK; varying float vF;
      void main(){ vec3 r=position; vec2 c=r.xz*70.+vec2(sin(uT*.13+r.y*30.),cos(uT*.11+r.x*30.))*3.; c=mod(c-uFocus.xz,70.)-35.+uFocus.xz; float y=.6+r.y*7.+sin(uT*.5+r.x*20.)*.6, big=1.; vK=r.y>.8?vec3(1.,.55,.2):vec3(.45,1.,1.);
      // elsewhere the same motes are snow, marsh lights, or grit on the wind
      float snow=step(.5,uPlace.x), marsh=step(.5,uPlace.y), grit=step(.5,uPlace.z);
      if(snow>0.) y=mod(r.y*12.-uT*(.7+r.z*.8),12.)-.2; if(marsh>0.){ y=.5+r.y*r.y*4.5+sin(uT*.6+r.x*20.)*.4; vK=mix(vec3(.55,1.,.25),vec3(.9,1.,.4),r.z); big=1.25; }
      if(grit>0.){ c=r.xz*70.+vec2(uT*(4.+r.y*5.),uT*(1.+r.z*2.)); c=mod(c-uFocus.xz,70.)-35.+uFocus.xz; y=.3+r.y*8.+sin(uT*2.+r.x*40.)*.3; vK=vec3(1.,.72,.32)*.6; big=.6; }
      if(uCave>.5){ y=mod(r.y*9.+uT*(.12+r.z*.2),9.); vK=r.z>.7?vec3(.45,.95,.95):vec3(1.,.5,.85); big=.8; } // spores, going up
      if(snow>0.){ vK=vec3(.55,.72,.85); big=.62; } vF=mix(.25+.75*pow(.5+.5*sin(uT*1.3+r.x*60.),3.),.75,max(snow,grit))*(.25+.75*texture2D(uSeen,c/${(2 * HALF).toFixed(1)}+.5).r); vec4 v=viewMatrix*vec4(c.x,y,c.y,1.); gl_Position=projectionMatrix*v; gl_PointSize=big*(.1+.12*r.z)*uPx/max(-v.z,1.); }` }));
    flies.frustumCulled = false; scene.add(flies);
    // streaks: thorns, lightning, spit
    const B = this.B = 260, b = new THREE.InstancedBufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 0, 1, 0, 1, 1, 0], 3)); b.setIndex([0, 1, 2, 1, 3, 2]);
    for (const [n, s] of [['iP', 3], ['iQ', 3], ['iK', 4]]) b.setAttribute(n, new THREE.InstancedBufferAttribute(new Float32Array(B * s), s).setUsage(THREE.DynamicDrawUsage)); this.beams = b; b.instanceCount = 0;
    const bm = new THREE.Mesh(b, new THREE.ShaderMaterial({ ...glow, side: THREE.DoubleSide, vertexShader: `attribute vec3 iP,iQ; attribute vec4 iK; varying vec3 vK; varying float vCore; varying vec2 vQ; void main(){ vec3 p=mix(iP,iQ,position.x), d=normalize(iQ-iP+vec3(0.,1e-4,0.)); vec3 s=normalize(cross(d,cameraPosition-p)); p+=s*position.y*iK.w; vK=iK.rgb; vCore=iK.w>.5?0.:1.; vQ=position.xy; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
      fragmentShader: `varying vec3 vK; varying float vCore; varying vec2 vQ; void main(){ float e=1.-abs(vQ.y); gl_FragColor=vec4((vK*e*e+vec3(vCore)*pow(e,6.))*1.8*smoothstep(0.,.6,vQ.x),1.); }` }));
    bm.frustumCulled = false; scene.add(bm);
    // rings that hug the ground
    const rg = new THREE.PlaneGeometry(2, 2, 26, 26).rotateX(-Math.PI / 2);
    this.rings = Array.from({ length: 14 }, () => { const m = new THREE.Mesh(rg, new THREE.ShaderMaterial({ ...glow, side: THREE.DoubleSide, uniforms: { ...U, uAt: { value: new THREE.Vector4() }, uK: { value: new THREE.Vector4() }, uS: { value: 0 } },
      vertexShader: COMMON + 'uniform vec4 uAt; varying vec2 vQ; void main(){ vQ=position.xz*1.05; vec2 c=uAt.xy+vQ*uAt.z; gl_Position=projectionMatrix*viewMatrix*vec4(c.x,ground(c)+.28,c.y,1.); }',
      fragmentShader: COMMON + `uniform vec4 uK,uAt; uniform float uS; varying vec2 vQ; void main(){ float r=length(vQ), a=atan(vQ.y,vQ.x); float edge=smoothstep(.07,.0,abs(r-uAt.w))+.35*smoothstep(.2,.0,abs(r-uAt.w))*smoothstep(1.05,.98,r);
        float fill=smoothstep(uAt.w,uAt.w*.2,r)*0.+step(r,uAt.w)*(.1+.22*noise(vec2(a*3.,r*6.-uT*2.)))*uS; float rune=uS*smoothstep(.05,.0,abs(r-uAt.w*.86))*step(.4,fract(a*3.2+uT*.12)); gl_FragColor=vec4(uK.rgb*(edge+fill+rune*.5)*uK.w,1.); }` })); m.frustumCulled = false; m.visible = false; scene.add(m); return m; });
    // thorns that burst from the ground
    const sp = new Geo().tube(curve([V(0, -0.4, 0), V(0.08, 0.7, 0), V(0.3, 1.7, 0)], 6), [0.24, 0.15, 0.004], { seg: 6, col: '#3a2540', col2: '#c8ff7a', glow: 0.22, ridge: 0.12 }).build();
    reseed(214); this.dune = new THREE.Mesh(dune(new Geo(), { curve, rand }).build(), paint({ near: false, surf: 'alb*=.7+.6*noise(vO.xz*4.+vec2(0.,uT*3.));' })); this.dune.visible = false; this.dune.frustumCulled = false; scene.add(this.dune);
    reseed(227); this.furrow = new THREE.Mesh(furrow(new Geo(), { curve, rand }).build(), paint({ near: false, surf: 'alb*=.7+.6*noise(vO.xz*4.+vec2(0.,uT*3.));' })); this.furrow.visible = false; this.furrow.frustumCulled = false; scene.add(this.furrow);
    this.spikes = new THREE.InstancedMesh(sp, paint({ near: false }), 90); this.spikes.frustumCulled = false; this.spikes.count = 0; scene.add(this.spikes); this.spikeList = [];
  }
  spark(x, y, z, n, k, { speed = 3, size = 0.16, life = 0.8, home = 0, up = 2 } = {}) {
    const g = this.sparks.attributes;
    for (let i = 0; i < n; i++) { const j = this.at = (this.at + 1) % this.N, a = Math.random() * 6.283, v = speed * (0.3 + Math.random() * 0.7); g.position.setXYZ(j, x, y, z); g.aV.setXYZ(j, Math.cos(a) * v, up * (0.4 + Math.random()), Math.sin(a) * v); g.aT.setXYZW(j, U.uT.value + (home ? Math.random() * 0.15 : 0), life * (0.6 + Math.random() * 0.6), size * (0.5 + Math.random()), home); g.aK.setXYZ(j, ...k); }
    for (const a of [g.position, g.aV, g.aT, g.aK]) a.needsUpdate = true;
  }
  light(x, y, z, r, k, pri = 0) { this.lights.push([x, y, z, r, k, pri]); }
  beam(a, b, k, w) { const g = this.beams, i = this.nb; if (i >= this.B) return; this.nb++; g.attributes.iP.setXYZ(i, ...a); g.attributes.iQ.setXYZ(i, ...b); g.attributes.iK.setXYZW(i, ...k, w); }
  ring(x, z, R, at, k, power, fill = 0) { const m = this.rings[this.nr++]; if (!m) return; m.visible = true; const u = m.material.uniforms; u.uAt.value.set(x, z, R, at); u.uK.value.set(...k, power); u.uS.value = fill; }

  creature(o, k, G, dt, extra = {}) {
    let v = this.seen.get(o); const x = wx(o.x), z = wz(o.y); if (!v) { v = { x, z, h: Math.atan2(-x, -z), ph: Math.random() * 6, go: 0, bite: 0, up: o.under ? 0 : 1 }; this.seen.set(o, v); }
    const dx = x - v.x, dz = z - v.z, sp = Math.hypot(dx, dz) / Math.max(dt, 0.001); if (sp > 0.25 && sp < 40) v.h = lerpAngle(v.h, Math.atan2(dx, dz), Math.min(1, dt * 7));
    v.go += ((sp > 0.25 ? Math.min(1.2, 0.5 + sp / 4) : 0) - v.go) * Math.min(1, dt * 9); v.ph += Math.min(sp, 9) * dt * 2.6 / SIZE[k] ** 0.7; v.x = x; v.z = z; v.k = k;
    // standing against wood means it is biting
    let near = null, best = 1e9; if (extra.foe) for (const n of G.nodes) { const d = Sim.dist(n, o); if (d < best) { best = d; near = n; } }
    const biting = extra.foe && sp < 0.3 && best < (k === 'hunger' ? 130 : 75) && !(o.hold > 0) || extra.fight && sp < 1.5; if (biting && near && extra.foe) v.h = lerpAngle(v.h, Math.atan2(wx(near.x) - x, wz(near.y) - z), Math.min(1, dt * 6));
    v.bite = biting ? v.bite + dt * 7 : 0; const lunge = biting ? Math.max(0, Math.sin(v.bite)) : 0; if (biting && extra.foe && Math.random() < dt * 5 && near) this.spark(x + Math.sin(v.h) * 1.2, ground(x, z) + 0.7, z + Math.cos(v.h) * 1.2, 2, [0.4, 1, 1], { speed: 2, size: 0.1, life: 0.5 });
    v.up += ((o.under || DIGS[k] && o.dig > 0 ? 0 : 1) - v.up) * Math.min(1, dt * (DIGS[k] && o.dig > 0 ? 3 : 5)); if (o.under && Math.random() < dt * 14) this.spark(x, ground(x, z) + 0.1, z, 2, [0.35, 0.2, 0.4], { speed: 1.6, size: 0.3, life: 0.6 });
    v.size = SIZE[k] * (extra.scale || 1); v.top = TOP[k] || 2 + (HOVER[k] || 0); const fly = HOVER[k] || 0, y = ground(x, z) + ((k === 'ray' || k === 'pip') && Sim.ZONES[G.zone].tides ? Math.max(0, seaY(G) - ground(x, z)) : 0) + fly * (0.9 + 0.12 * Math.sin(U.uT.value * 1.7 + v.x)) * (o.hold > 0 ? 0.35 : 1) - (1 - v.up) * (k === 'hunger' ? 12 : DIGS[k] || 2.2 + fly * 1.5); v.y = y; if (k === 'scarab' || k === 'hermit') v.over = (v.over || 0) + ((o.open > 0 ? 1 : 0) - (v.over || 0)) * Math.min(1, dt * 7);
    // a flash for each fresh blow, never for the steady harm of fire or thorns
    v.wait = Math.max(0, (v.wait || 0) - dt); v.flash = Math.max(0, (v.flash || 0) - dt * 3); if ((v.hp ?? o.hp) - o.hp > Math.min(40, (o.max || 100) * 0.03) && !v.wait) { v.flash = 0.6; v.wait = 0.6; } v.hp = o.hp;
    const wind = o.wind > 0 ? Math.sin(U.uT.value * 40) * 0.05 : 0;
    if (extra.foe && o.lit === false && !o.wave && o.hp > 0 && !this.found(G, o)) return v; // in the Underdark Garden, nothing of yours has been there yet
    const back = v.over || 0; this.herd(extra.form || k).add(x + wind, y + (k === 'hermit' ? -0.3 * back : Math.sin(back * Math.PI / 2) * 2.1) * v.size, z, v.h, v.size, [v.ph, v.go, lunge + (o.wind > 0 ? -0.8 : 0) + (k === 'queen' && o.open > 0 ? -1 + 0.5 * Math.sin(U.uT.value * 13) : 0), v.flash], [o.burn > 0 ? 1 : 0, o.hold > 0 && !(o.open > 0) ? 1 : 0, o.trait === 'shell' ? 1 : 0, 0], back > 0.01 ? back * (k === 'hermit' ? 0.3 : Math.PI) + Math.sin(U.uT.value * 9) * 0.07 * back : 0);
    return v;
  }

  // the Dust Scarab on the move under the sand: the ground itself humps up and runs
  wave(b, v, dt) { const deep = b.k === 'queen', d = deep ? this.furrow : this.dune, y = ground(v.x, v.z), k = 1 - v.up; d.visible = true; d.position.set(v.x, y - 1.6 + 1.7 * k + (b.rise ? 0.3 * Math.sin(U.uT.value * 30) : 0), v.z); d.rotation.y = v.h; d.scale.setScalar(1.35 + (b.rise ? 0.35 : 0)); if (Math.random() < dt * 40) this.spark(v.x + (Math.random() - 0.5) * 5, y + 0.6, v.z + (Math.random() - 0.5) * 5, 4, deep ? [0.3, 0.2, 0.36] : [0.5, 0.27, 0.14], { speed: 4, size: 0.55, life: 0.8 }); this.light(v.x, 3.5, v.z, 10, deep ? [0.9, 0.4, 0.75] : [0.8, 0.45, 0.2], 9); }

  found(G, o) { return !!G.seen[Math.floor(o.y / Sim.CELL) * Math.ceil(Sim.W / Sim.CELL) + Math.floor(o.x / Sim.CELL)]; }
  herd(k) { return this.herds[k] || (this.herds[k] = new Herd(this.scene, k)); }
  // a companion at home on your tree: it stands, breathes and looks about
  resident(who, G, x, y, z, h, size) { this.herd(formOf(G, who)).add(x, y, z, h, size * SIZE[who] * (1 + 0.14 * Sim.allyStage(G.allies[who])), [U.uT.value * 0.9, 0, 0, 0], [0, 0, 0, 0]); this.light(x, y + 0.8, z + 0.6, 2.6, [0.35, 0.5, 0.45], 2); }
  // done by the caller once homes and their residents are in place
  finish() { for (const k in this.herds) this.herds[k].done(); }

  sync(G, dt) {
    this.lights = []; this.nb = 0; this.nr = 0; this.rings.forEach(m => { m.visible = false; }); this.dune.visible = this.furrow.visible = false; this.shake = Math.max(0, this.shake - dt * 2.5);
    const now = new Set(), t = U.uT.value;
    for (const b of G.beasts) {
      now.add(b); const boss = Sim.BEASTS[b.k].boss, v = this.creature(b, b.k, G, dt, { foe: true, form: b.k === 'hermit' && b.shut > 0 ? `hermit-shut-${b.cracks || 0}` : null, scale: b.lead ? 1.55 : b.rival ? 1.15 + 0.12 * b.rival.rank : 1 }); if (boss && b.dig > 0 && DIGS[b.k]) this.wave(b, v, dt); else if (boss && b.dig > 0) { if (Math.random() < dt * 30) this.spark(v.x + (Math.random() - 0.5) * 6, ground(v.x, v.z) + 0.3, v.z + (Math.random() - 0.5) * 6, 4, [0.4, 0.22, 0.3], { speed: 4, size: 0.6, life: 0.9 }); } else if (boss && b.lit !== false) this.light(v.x, 3, v.z, 11, b.k === 'boss' ? [1.6, 0.5, 0.1] : ELEMENT[b.k].map(c => c * 0.9), 9); else if (b.burn > 0) this.light(v.x, 1, v.z, 5, [0.8, 0.3, 0.07], 3);
      else if (b.k !== 'gnaw' && !boss) this.light(v.x, 1.4, v.z, 4.5, ELEMENT[b.k].map(c => c * 0.4), 1);
      if (b.wind > 0) { const at = b.aim || b, R = b.aim ? b.aim.r || Sim.BOSS.aim : Sim.BOSS.reach; this.ring(wx(at.x), wz(at.y), R * S, 1 - 0.0 * b.wind, COLORS.warn, 1.3, 1); this.ring(wx(at.x), wz(at.y), R * S, 1 - b.wind / (b.aim?.t || Sim.BOSS.warn), COLORS.warn, 0.9); }
    }
    // the last beast drinks from you through its roots; once they break it lies open
    const old = G.beasts.find(b => b.k === 'hunger'); if (old) { const v = this.seen.get(old), y = ground(v.x, v.z) + 4; for (const b of G.beasts) if (b.k === 'maw') { const w = this.seen.get(b), p = (t * 0.6 + w.x) % 1, a = [w.x, ground(w.x, w.z) + 1.6, w.z], m = q => [a[0] + (v.x - a[0]) * q, a[1] + (y - a[1]) * q + Math.sin(q * 3.14) * 3, a[2] + (v.z - a[2]) * q]; for (let i = 0; i < 8; i++) this.beam(m(i / 8), m((i + 1) / 8), [0.9, 0.12, 0.35].map(c => c * (Math.abs(p - i / 8) < 0.12 ? 1.6 : 0.5)), 0.24); this.light(w.x, 1.5, w.z, 6, [1.3, 0.15, 0.4], 5); this.ring(w.x, w.z, 1.8, 0.92, [1, 0.2, 0.4], 1); } if (old.open > 0) this.ring(v.x, v.z, 5.4, 0.93, [0.8, 1, 0.35], 1.4, 0.6); }
    // the fallen come apart into light, and the light goes home to your tree
    for (const b of this.was) if (!now.has(b)) { const v = this.seen.get(b); if (v && b.hp <= 0 && !this.fall) { this.ghosts.push({ ...v, t: 0 }); const boss = Sim.BEASTS[v.k].boss; this.spark(v.x, v.y + 0.9, v.z, boss ? 160 : 22, [0.35, 1, 1], { speed: 4, size: 0.24, life: boss ? 2.6 : 1.7, home: 1, up: 3 }); this.spark(v.x, v.y + 0.7, v.z, 12, ELEMENT[v.k], { speed: 4 }); } }
    this.was = now;
    this.ghosts = this.ghosts.filter(g => (g.t += dt) < 0.75); for (const g of this.ghosts) this.herds[g.k].add(g.x, g.y, g.z, g.h, g.size, [g.ph, 0, 0, 0.5 * (1 - g.t)], [0, 0, 0, g.t / 0.75]);
    this.fall?.shine?.(this); // a boss going down (fall.js) lights the wood around it
    if (this.sleeper && this.beacons && !this.fall) { this.sleeper.m.visible = false; this.sleeper = null; } // Nib sleeps until you play on
    this.friends = []; for (const { who } of Sim.team(G)) { const a = G.allies[who]; if (a.down > 0) continue; const foe = G.beasts.some(b => !b.gone && Sim.dist(a, b) < 45), v = this.creature(a, who, G, dt, { fight: foe, form: formOf(G, who), scale: 1 + 0.2 * Sim.allyStage(a) }); this.friends.push([who, a, v]); this.light(v.x, 1.5, v.z, 4, [0.15, 0.6, 0.5], 1); }
    for (const n of G.nodes) if (n.job && !n.off && !(n.wet && n.job !== 'watch') && n.g >= 1) { const c = new THREE.Color(Defense.JOBS[n.job].col), s = seatOf(n); this.light(wx(s.x), ground(wx(s.x), wz(s.y)) + 2.2, wz(s.y), 7.5, [c.r * 0.6, c.g * 0.6, c.b * 0.6], 2); } else if (n.burn > 0) this.light(wx(n.x), 1, wz(n.y), 6, [1.5, 0.5, 0.1], 4);
    // the Underdark Garden: lantern caps that are awake, the glow your powers leave, and what will dazzle the queen while she digs
    if (Sim.ZONES[G.zone].dark) { const digs = G.beasts.some(b => b.k === 'queen' && b.dig > 0); for (const d of G.deposits) if (Sim.Under.awake(d)) { const x = wx(d.x), z = wz(d.y); this.light(x, ground(x, z) + 3, z, 19, [1.35, 0.72, 1.15], 5); if (Math.random() < dt * 1.5) this.spark(x, ground(x, z) + 2, z, 1, RESCOL.lamp, { speed: 0.5, up: 1.4, size: 0.12, life: 2.2 }); if (digs) this.ring(x, z, Sim.Under.BRIGHT * S, 0.97, RESCOL.lamp, 0.15 + 0.05 * Math.sin(t * 4), 0.1); } }
    for (const g of G.glows || []) if (g.zone === G.zone) { const k = Math.min(1, g.t / 1.5), x = wx(g.x), z = wz(g.y); this.light(x, ground(x, z) + 2.5, z, Math.min(26, g.r * S * 1.3), [0.8 * k, 0.5 * k, 0.75 * k], 5); if (g.own) this.ring(x, z, Math.min(g.r, 400) * S, 0.98, RESCOL.lamp, 0.35 * k, 0.12); }
    for (const d of G.deposits) if (d.found && (d.left > 0 || d.k === 'sap')) { const x = wx(d.x), z = wz(d.y), y = ground(x, z), c = RESCOL[d.k] || [0.3, 0.9, 1]; if (this.beacons && !d.near) this.beam([x, y + 6, z], [x, y, z], c.map(v => v * 0.21), 0.7); if (d.k !== 'lamp' && (d.tapped || d.busy)) { if (Math.random() < dt * 2.2) this.spark(x, y + 0.6, z, 1, c, { home: 1, life: 1.7, size: 0.2, speed: 0.8, up: 1.5 }); } this.light(x, 1.2, z, d.k === 'sap' ? 6 : 5, (RESCOL[d.k] || [0.4, 1, 1]).map(c => c * 0.6), 0); }
    for (const l of G.lairs) if (l.found && !l.dead) this.light(wx(l.x), 1.5, wz(l.y), 6.5, [1.2, 0.18, 0.08], 1);

    // the rules' own effects, drawn in depth
    for (const f of G.fx) {
      const o = f.k === 'thorn' ? shotFrom(f) : f, x = wx(o.x), z = wz(o.y), y = ground(x, z), k = f.k === 'slam' && f.col ? new THREE.Color(f.col).toArray() : COLORS[f.k], fresh = !this.seen.has(f); if (fresh) this.seen.set(f, { t: f.t }); const u = 1 - f.t / this.seen.get(f).t;
      if (f.k === 'thorn' || f.k === 'spit') { const X = wx(f.x2), Z2 = wz(f.y2), y0 = y + (f.k === 'spit' ? 0.8 : f.x === Sim.TRUNK.x && f.y === Sim.TRUNK.y ? 3.4 : 2.1), y1 = ground(X, Z2) + 0.7, p = w => { w = Math.max(0, Math.min(1, w)); return [x + (X - x) * w, y0 + (y1 - y0) * w + Math.sin(w * 3.14) * 0.7, z + (Z2 - z) * w]; }; const h = u * 1.25; this.beam(p(h - 0.32), p(h), k, 0.14); if (h > 0.9 && !f.hitDone) { f.hitDone = 1; this.spark(X, y1, Z2, 5, k, { speed: 3.5, size: 0.12, life: 0.4 }); } }
      else if (f.k === 'bolt') { const X = wx(f.x2), Z2 = wz(f.y2), sky = f.y2 - f.y > 200, a = V(sky ? X + (f.x - f.x2) * S : x, sky ? 14 : y + 3, sky ? Z2 : z), b = V(X, ground(X, Z2) + 0.4, Z2); let p = a.clone(); for (let i = 1; i <= 7; i++) { const q = a.clone().lerp(b, i / 7); if (i < 7) q.add(V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(1.1)); this.beam(p.toArray(), q.toArray(), k, 0.22); p = q; } this.light(X, 2, Z2, 10, [1.6, 1.4, 2.4], 8); if (fresh) this.spark(X, 0.8, Z2, 14, k, { speed: 6 }); }
      else if (f.k === 'slam' || f.k === 'level' || POWER.has(f.k)) {
        const c = k || COLORS.burst, R = f.r * S; this.ring(x, z, R * 1.1, Math.min(0.95, 0.15 + u * 1.1), c, 1.6 * (1 - u), 0.4); this.light(x, 2, z, Math.min(42, R) * 1.8 + 3, c.map(v => v * 2.4 * (1 - u)), 7);
        if (fresh) { this.spark(x, y + 0.5, z, f.k === 'level' ? 50 : 34, c, { speed: Math.min(16, R * 1.5), size: 0.2, up: f.k === 'level' ? 6 : 3.5, life: 1 }); if (f.k === 'slam') this.shake = 1; else if (f.k !== 'level' && f.r > 60) this.shake = Math.max(this.shake, 0.3);
          if (f.k === 'rain' && Math.hypot(x, z) > R * 0.5) this.spark(x, y + 1, z, 16, c, { home: 1, life: 1.7, size: 0.26, speed: 2 }); // the water that mends your trunk
          if (f.k === 'burst' || f.k === 'snare') for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 26) * R; this.spikeList.push({ x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, a: -a + (f.k === 'snare' ? Math.PI : 0), s: 0.75 + Math.random() * 0.6, t: -r * 0.03, long: f.k === 'snare' ? 2.6 : 0.95 }); } }
      }
      // Worldlight: a bright front runs out along every branch, and each branch point flares as it passes
      if (f.k === 'light') { const at = new Map(G.nodes.map(n => [n.id, n])), front = u * f.r * S, last = (this.lit0 && this.lit0.f === f ? this.lit0.r : 0); this.lit0 = { f, r: front }; for (const n of G.nodes) { const a = at.get(n.p); if (!n.id || !a || n.g < 1) continue; const X0 = wx(a.x), Z0 = wz(a.y), X1 = wx(n.x), Z1 = wz(n.y), d = Math.hypot(X1, Z1), m = (Math.hypot(X0, Z0) + d) / 2, g = m < front ? Math.max(0, 1 - (front - m) / 26) * Math.min(1, (1 - u) * 5) : 0; if (g > 0.02) this.beam([X0, ground(X0, Z0) + 0.7, Z0], [X1, ground(X1, Z1) + 0.7, Z1], k.map(v => v * g), 0.5); if (d >= last && d < front) this.spark(X1, ground(X1, Z1) + 1, Z1, 5, k, { speed: 1.5, up: 5, size: 0.34, life: 1.2 }); } }
      else if (f.k === 'got' && fresh) this.spark(x, y + 1, z, 7, RESCOL[f.r] || [1, 1, 1], { home: 1, life: 1.5, size: 0.24, speed: 1.2 });
      else if (f.k === 'wash' && fresh) { this.spark(x, y + 0.6, z, 26, RESCOL[f.r] || [1, 1, 1], { speed: 2.6, up: 4.5, size: 0.24, life: 1.5 }); this.spark(x, y + 0.4, z, 16, [0.45, 0.95, 0.9], { speed: 4, up: 2, size: 0.2, life: 1 }); }
      else if (f.k === 'pop' && fresh) this.spark(x, y + 0.8, z, 10, [0.6, 0.4, 0.8], { speed: 3 });
    }
    this.spikeList = this.spikeList.filter(s => (s.t += dt) < s.long).slice(-90); this.spikeList.forEach((s, i) => { const e = s.t < 0 ? 0 : Math.min(1, s.t * 9) * Math.min(1, (s.long - s.t) * 4); M.compose(P.set(s.x, ground(s.x, s.z) - (1 - e) * 0.8, s.z), Q.setFromAxisAngle(UP, s.a), Z.set(s.s, s.s * Math.max(0.01, e) * 1.15, s.s)); this.spikes.setMatrixAt(i, M); }); this.spikes.count = this.spikeList.length; this.spikes.instanceMatrix.needsUpdate = true;
    this.beams.instanceCount = this.nb; for (const n of ['iP', 'iQ', 'iK']) this.beams.attributes[n].needsUpdate = true;
  }
  // only a few lights at a time: the ones that matter most where you are looking
  lit(focus) {
    const near = l => Math.hypot(l[0] - focus.x, l[2] - focus.z) - l[5] * 6; this.lights.sort((a, b) => near(a) - near(b));
    for (let i = 0; i < LIGHTS; i++) { const l = this.lights[i], p = U.uL.value[i], c = U.uLC.value[i]; if (l) { p.set(l[0], l[1], l[2], l[3]); c.set(...l[4]); } else c.set(0, 0, 0); }
  }
}
const POWER = new Set(['burst', 'snare', 'bloom', 'rain', 'blizzard', 'lightning', 'starfall', 'plant', 'light']);
