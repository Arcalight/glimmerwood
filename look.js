// The look: light, mist, paint and glow. Every surface in the world shares one light and one mist,
// so changing a colour here changes the whole place.
import * as THREE from 'three';
import { PLACES } from './places.js';

// map units (the rules') to world units: 20 to 1, with your trunk at the origin
export const S = 1 / 20, wx = x => (x - Sim.TRUNK.x) * S, wz = y => (y - Sim.TRUNK.y) * S, mx = x => x / S + Sim.TRUNK.x, my = z => z / S + Sim.TRUNK.y;
export const HALF = Sim.W * S / 2; // the valley reaches this far from your tree on every side
// each place has its own lie of the land: the mire almost flat, the crag steep
let hill = 1;
export const ground = (x, z) => hill * (0.5 * Math.sin(x * 0.13 + 1) * Math.cos(z * 0.11) + 0.22 * Math.sin(x * 0.31 + z * 0.23)) + 1.1 * Math.exp(-(x * x + z * z) / 26);

export const eye = new THREE.Vector3(); // where you look from, as of the last frame
export const LIGHTS = 8;
export const COLS = Math.ceil(Sim.W / Sim.CELL), ROWS = Math.ceil(Sim.H / Sim.CELL);
const seenTex = new THREE.DataTexture(new Uint8Array(COLS * ROWS), COLS, ROWS, THREE.RedFormat);
seenTex.magFilter = seenTex.minFilter = THREE.LinearFilter; seenTex.unpackAlignment = 1; seenTex.needsUpdate = true;
const v3s = n => ({ value: Array.from({ length: n }, () => new THREE.Vector3()) });
export const U = {
  // the colours of the place you are in (places.js). uPlace: how much of it is ice, mire and storm
  uAmb: v3s(2), uMist: v3s(2), uSky: v3s(4), uCloud: v3s(3), uFog: v3s(2), uMoonC: v3s(1), uDisc: v3s(1), uRimC: v3s(1), uTint: v3s(1), uPlace: { value: new THREE.Vector3() }, uHill: { value: 1 }, uCave: { value: 0 }, uDeep: { value: 0 }, uFlash: { value: 0 },
  uT: { value: 0 }, uSeen: { value: seenTex }, uFocus: { value: new THREE.Vector3() },
  uL: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector4(0, -99, 0, 1)) }, uLC: { value: Array.from({ length: LIGHTS }, () => new THREE.Vector3()) },
  uTree: { value: new THREE.Vector4(0, 4, 0, 1) }, uTreeCol: { value: new THREE.Vector3(0.1, 0.95, 1) },
  uMoon: { value: new THREE.Vector3(0.55, 0.42, -0.72).normalize() }, uFade: { value: 0 }, uGhost: { value: 0 }, uUp: { value: new THREE.Vector4() }, uPeek: { value: Array.from({ length: 4 }, () => new THREE.Vector4()) }, uNear: { value: new THREE.Vector2(7, 15) }
};
// Move the colours toward a place: all at once, or a little each frame. The land itself only changes with settle().
const PARTS = { uAmb: 'amb', uMist: 'mist', uSky: 'sky', uCloud: 'cloud', uFog: 'fog', uMoonC: 'moon', uDisc: 'disc', uRimC: 'rim', uTint: 'tint' }, KIND = { glimmer: [0, 0, 0], rime: [1, 0, 0], mire: [0, 1, 0], crag: [0, 0, 1], basin: [0, 0, 1] };
export function tintTo(id, k = 1) {
  const P = PLACES[id], go = (v, c) => { v.x += (c[0] - v.x) * k; v.y += (c[1] - v.y) * k; v.z += (c[2] - v.z) * k; };
  for (const u in PARTS) { const c = P[PARTS[u]]; U[u].value.forEach((v, i) => go(v, U[u].value.length > 1 ? c[i] : c)); } go(U.uPlace.value, KIND[id] || KIND.glimmer); U.uCave.value += ((id === 'under' ? 1 : 0) - U.uCave.value) * k; U.uDeep.value = U.uCave.value;
}
export function settle(id) { hill = U.uHill.value = PLACES[id].hill; tintTo(id); }
// darkness lifts slowly where your branches have reached
const seenNow = new Float32Array(COLS * ROWS);
// In the Underdark Garden, ground you have found goes dark again until your light falls on it (rules/under.js). lit.n goes up when the light moves
export const lit = { map: new Uint8Array(COLS * ROWS), n: 0, on: false }; const DIM = 0, held = new Uint8Array(COLS * ROWS); let litT = 0;
export function relight(G) {
  lit.on = !!Sim.ZONES[G.zone].dark; litT = 0.12; if (!lit.on) return; held.set(lit.map); Sim.Under.chart(G, lit.map); if (held.some((v, i) => v !== lit.map[i])) lit.n++;
}
const shown = (G, i) => (G.seen[i] ? (lit.on && !lit.map[i] ? DIM : 255) : 0);
export function updateSeen(G, dt) {
  const d = seenTex.image.data; let moved = false; if ((litT -= dt) <= 0) relight(G);
  for (let i = 0; i < d.length; i++) { const to = shown(G, i); if (Math.abs(seenNow[i] - to) < 0.5) continue; seenNow[i] += (to - seenNow[i]) * Math.min(1, dt * 2.2); d[i] = seenNow[i]; moved = true; }
  if (moved) seenTex.needsUpdate = true;
}
export function snapSeen(G) { relight(G); for (let i = 0; i < seenNow.length; i++) seenTex.image.data[i] = seenNow[i] = shown(G, i); seenTex.needsUpdate = true; }

export const COMMON = /* glsl */`
uniform float uT,uDeep; uniform sampler2D uSeen; uniform vec3 uFocus, uMoon, uTreeCol; uniform vec4 uTree;
uniform vec4 uL[${LIGHTS}]; uniform vec3 uLC[${LIGHTS}]; uniform vec3 uAmb[2], uMist[2], uMoonC[1]; uniform float uHill, uFlash;
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*noise(p); p=p*2.03+17.1; a*=.5; } return s; }
float ground(vec2 p){ return uHill*(.5*sin(p.x*.13+1.)*cos(p.y*.11)+.22*sin(p.x*.31+p.y*.23))+1.1*exp(-dot(p,p)/26.); }
// standing water in the mire, 0 to 1
float pool(vec2 p){ return smoothstep(.5,.56,noise(p*.085+3.7))*smoothstep(5.,9.,length(p)); }
float seenAt(vec2 p){ return texture2D(uSeen,p/${(2 * HALF).toFixed(1)}+.5).r; }
vec3 lightAt(vec3 p, vec3 n){
  vec3 c=mix(uAmb[0],uAmb[1],n.y*.5+.5)+uFlash*vec3(.3,.26,.46)*(n.y*.4+.6);
  c+=uMoonC[0]*pow(max(dot(n,uMoon)*.6+.4,0.),2.)*.55;
  vec3 d=uTree.xyz-p; float r=length(d); c+=uTreeCol*(max(dot(n,d/r),0.)*.9+.22)*uTree.w/(1.+r*r*.022);
  for(int i=0;i<${LIGHTS};i++){ d=uL[i].xyz-p; r=length(d); float a=max(0.,1.-r/uL[i].w); c+=uLC[i]*a*a*(max(dot(n,d/max(r,.01)),0.)*.8+.35); }
  return c;
}
vec3 mistCol(float d){ return mix(uMist[0],uMist[1],smoothstep(38.,190.,d))*(1.+uFlash*.8); }
vec3 finish(vec3 col, vec3 w){
  float d=distance(cameraPosition,w), edge=noise(w.xz*.35+uT*.06);
  float seen=smoothstep(.15,.75,seenAt(w.xz)+(edge-.5)*.35);
  float high=w.y-ground(w.xz);
  col=mix(col,mistCol(d)*(.55+.5*edge),(1.-seen)*mix(.93+.055*uDeep,.72+.21*uDeep,smoothstep(1.,9.,high)));
  float f=1.-exp(-pow(d*.0088,1.8)); f=clamp(f+.22*exp(-max(high,0.)*.35)*smoothstep(34.,100.,d),0.,.86)*mix(1.,.62,smoothstep(16.,30.,w.y));
  return mix(col,mistCol(d),f);
}`;

// Glow comes from inside: strong where a surface faces you, almost gone at its edge, so shapes stay crisp.
// foe is its own edge light instead, for beasts and friends (life.js).
const INNER = 'float core=max(dot(n,V),0.); em*=mix(.16,1.75,core*core*core); em+=em*em*.6*smoothstep(.8,1.,core);';
// coat: drawn from both sides; hair carries a glow just under 0, which marks that its light comes from the skin beneath.
// One painted surface. pre: object-space vertex code, world: world-space vertex code, surf: fragment code.
export function paint({ pre = '', world = '', surf = '', head = '', vhead = '', uniforms = {}, side = THREE.FrontSide, leafy = false, near = true, foe = '', vlit = false, coat = false, defines = {} } = {}) {
  return new THREE.ShaderMaterial({
    side: coat ? THREE.DoubleSide : side, defines, uniforms: { ...U, ...uniforms },
    vertexShader: COMMON + head + vhead + /* glsl */`
attribute vec3 aC; attribute float aG; attribute vec4 aW;
varying vec3 vC,vN,vW,vO,vL; varying float vG; varying vec4 vA;
void main(){
  vA=aW; vec3 p=position,n=normal; vC=aC; vG=aG; vO=position; mat4 M=modelMatrix;
  #ifdef USE_INSTANCING
  M=M*instanceMatrix;
  #endif
  ${pre}
  vec4 w=M*vec4(p,1.); vec3 N=normalize(mat3(M)*n);
  ${world}
  vW=w.xyz; vN=N; vL=${vlit ? 'lightAt(w.xyz,N)' : 'vec3(0.)'}; gl_Position=projectionMatrix*viewMatrix*w;
}`,
    fragmentShader: COMMON + head + /* glsl */`
varying vec3 vC,vN,vW,vO,vL; varying float vG; varying vec4 vA; uniform vec3 uRimC[1]; uniform float uFade,uGhost; uniform vec2 uNear;
float dither(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); }
void main(){
  vec3 n=normalize(vN); ${leafy ? '' : coat ? 'if(!gl_FrontFacing&&vG>-.0005) n=-n;' : 'if(!gl_FrontFacing) n=-n;'}
  float dist=distance(cameraPosition,vW);
  ${near ? 'if(dither()>smoothstep(uNear.x,uNear.y,dist)) discard;' : ''}
  vec3 alb=vC, em=vC*vG*2.6; float rimK=1.;
  ${surf}
  vec3 V=normalize(cameraPosition-vW); em*=1.15/(1.+max(em.r,max(em.g,em.b))*${foe ? '.19' : '.55'}); // very bright colours keep their colour instead of washing out to white
  ${foe || INNER} float rim=pow(1.-max(dot(n,V),0.),3.)*rimK;
  vec3 col=alb*${vlit ? 'vL' : 'lightAt(vW,n)'}+em+(alb+.06)*rim*uRimC[0]*.8;
  gl_FragColor=vec4(finish(col,vW),1.);
}`
  });
}

// Your tree grows up rather than out, so the ground around it stays free: the trunk stretches and thickens, and the
// crown rises and spreads. uUp: how far the trunk stretches, how much wider the crown gets, how much thicker the trunk.
// Its last part spreads the foot of the World Tree into a mountain, only while you stand back to admire it.
// STRETCH does it on the graphics card; lift() says where a height on the tree ends up.
export const STRETCH = `{ float foot=uUp.w*(.38*(1.-smoothstep(3.8,5.6,p.y))+pow(clamp(1.-p.y/3.9,0.,1.),1.7)); p.xz*=1.+foot; n=normalize(vec3(n.x,n.y+foot*.35,n.z)); float up=smoothstep(.3,4.4,p.y), top=smoothstep(3.6,5.2,p.y), hi=max(p.y-4.4,0.), wide=1.+mix(uUp.z*smoothstep(0.,2.4,p.y),uUp.y,top), q=clamp((p.y-.3)/4.1,0.,1.);
  n=normalize(vec3(n.x,n.y/(1.+uUp.x*6.*q*(1.-q)/4.1+uUp.y*top)*wide,n.z)); p.xz*=wide; p.y+=uUp.x*up+uUp.y*hi; }`;
export const lift = y => { const q = Math.max(0, Math.min(1, (y - 0.3) / 4.1)); return y + U.uUp.value.x * q * q * (3 - 2 * q) + U.uUp.value.y * Math.max(0, y - 4.4); };
export const SWAY = 'w.xz+=aW.x*vec2(sin(uT*1.3+w.x*.35+w.y*.5),cos(uT*1.1+w.z*.4))*.13;';

// ---------- the sky ----------
export function sky() {
  const m = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: U,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
    fragmentShader: COMMON + /* glsl */`
varying vec3 vD; uniform vec3 uSky[4], uCloud[3], uDisc[1], uPlace; uniform float uCave;
void main(){
  vec3 d=normalize(vD); float h=max(d.y,0.);
  vec3 c=mix(uSky[0],uSky[1],smoothstep(0.,.17,h));
  c=mix(c,uSky[2],smoothstep(.1,.32,h)); c=mix(c,uSky[3],smoothstep(.26,.62,h));
  // long painted swirls of cloud
  vec2 q=vec2(atan(d.x,-d.z)*2.2,h*7.); vec2 bend=vec2(fbm(q*.8+uT*.008),fbm(q*.8+9.));
  float cl=fbm(vec2(q.x*.9+bend.x*2.4-uT*.006,q.y*1.5+bend.y*2.2));
  float band=smoothstep(.46,.72,cl)*smoothstep(.62,.05,h);
  c=mix(c,mix(uCloud[0],uCloud[1],smoothstep(.02,.3,h)),band*.75);
  // over the ice, curtains of light; over the crag, cloud lit from inside
  if(uPlace.x>.02){ float w=d.x*3.2+d.z*1.7+sin(d.x*5.+uT*.05)*.5; float cur=smoothstep(.55,1.,.5+.5*sin(w*4.+fbm(vec2(w*2.,uT*.04))*5.))*smoothstep(.1,.24,h)*smoothstep(.72,.2,h); c+=uCloud[0]*cur*(.55+.45*noise(vec2(w*26.,h*2.-uT*.1)))*.42*uPlace.x; }
  c+=vec3(.75,.68,1.)*uFlash*(.25+1.1*band);
  c=mix(c,uCloud[2],smoothstep(.5,.3,cl)*smoothstep(.08,.35,h)*.5);
  float mo=dot(d,normalize(vec3(.55,.27,-.8))); // the moon, with a soft halo
  c+=uDisc[0]*(smoothstep(.9966,.9972,mo)*2.2+pow(max(mo,0.),220.)*.8+pow(max(mo,0.),22.)*.22);
  vec2 s=d.xz/(d.y+.35)*46.; float st=hash(floor(s)); vec2 f=fract(s)-.5;
  c+=vec3(.75,.85,1.)*step(.965,st)*smoothstep(.16,.02,length(f))*smoothstep(.15,.45,h)*(.6+.4*sin(uT*2.+st*90.))*1.6*(1.-uCave);
  // a roof of stone instead of a sky, with glow-worms gathered along its seams
  if(uCave>.02){ vec2 r=d.xz/(d.y+.3)*3.; float rock=fbm(r*1.6), seam=smoothstep(.09,.0,abs(noise(r*.9+rock*1.5)-.5)); vec3 roof=mix(uSky[2],uSky[1],smoothstep(.3,.75,rock))*(1.-.45*seam);
    vec2 g=r*16.; float id=hash(floor(g)); vec2 at=fract(g)-.5+.5*(vec2(hash(floor(g)+3.),hash(floor(g)+7.))-.5); float worm=step(.55,id)*smoothstep(.13,.02,length(at))*smoothstep(.16,.03,abs(noise(r*.9+rock*1.5)-.5));
    c=mix(c,roof+vec3(.35,.95,.9)*worm*(.55+.45*sin(uT*.7+id*80.))*.9,uCave*smoothstep(.05,.2,h)); }
  c=mix(mistCol(170.)*1.05,c,smoothstep(-.02,.09,d.y));
  gl_FragColor=vec4(c,1.);
}` }));
  m.frustumCulled = false; m.renderOrder = -10; return m;
}

// ---------- glow and grade ----------
export class Post {
  constructor(renderer) {
    this.r = renderer; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene();
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
    const pass = (frag, uniforms, extra) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, ...extra, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D tex; uniform vec2 px;' + frag });
    this.down = pass(`uniform float cut; void main(){ vec3 c=vec3(0.);
      for(int i=0;i<4;i++){ vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.); vec3 s=min(texture2D(tex,vUv+o*px).rgb,vec3(6.)); if(cut>0.){ float l=max(s.r,max(s.g,s.b)); s*=smoothstep(cut*.55,cut*1.6,l); } c+=s; }
      gl_FragColor=vec4(c*.25,1.); }`, { tex: { value: null }, px: { value: new THREE.Vector2() }, cut: { value: 0 } });
    this.up = pass(`void main(){ vec3 c=texture2D(tex,vUv).rgb*4.;
      c+=2.*(texture2D(tex,vUv+vec2(px.x,0)).rgb+texture2D(tex,vUv-vec2(px.x,0)).rgb+texture2D(tex,vUv+vec2(0,px.y)).rgb+texture2D(tex,vUv-vec2(0,px.y)).rgb);
      c+=texture2D(tex,vUv+px).rgb+texture2D(tex,vUv-px).rgb+texture2D(tex,vUv+px*vec2(1,-1)).rgb+texture2D(tex,vUv+px*vec2(-1,1)).rgb; gl_FragColor=vec4(c/16.,1.); }`,
      { tex: { value: null }, px: { value: new THREE.Vector2() } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mix = pass(`uniform sampler2D glow; uniform vec3 uTint[1]; uniform float uT,hurt;
      void main(){ vec3 c=texture2D(tex,vUv).rgb, g=texture2D(glow,vUv).rgb; c+=g*.13; // hardly any light spills past an edge
      vec2 q=vUv-.5; float v=dot(q,q); c*=1.-v*.95; c+=vec3(.6,.02,.04)*hurt*smoothstep(.12,.5,v);
      c*=1.25; c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);            // film curve
      float l=dot(c,vec3(.3,.55,.15)); c=mix(vec3(l),c,1.16); c=mix(c,c*uTint[0],1.-smoothstep(0.,.35,l)); // rich colour, blue shadows
      c=pow(max(c,0.),vec3(1./2.2)); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+uT)*43758.5453)-.5)*.018;
      gl_FragColor=vec4(c,1.); }`, { tex: { value: null }, glow: { value: null }, uT: U.uT, uTint: U.uTint, hurt: { value: 0 }, px: { value: new THREE.Vector2() } });
    this.levels = [];
  }
  size(w, h, samples, levels) {
    this.main?.dispose(); this.levels.forEach(t => t.dispose());
    const o = { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.main = new THREE.WebGLRenderTarget(w, h, { ...o, samples });
    this.levels = Array.from({ length: levels }, (_, i) => new THREE.WebGLRenderTarget(Math.max(2, w >> i + 1), Math.max(2, h >> i + 1), { ...o, depthBuffer: false }));
  }
  draw(mat, from, to) { this.quad.material = mat; if (from) { mat.uniforms.tex.value = from.texture; mat.uniforms.px.value.set(1 / from.width, 1 / from.height); } this.r.setRenderTarget(to); this.r.render(this.scene, this.cam); }
  render(scene, camera) {
    const r = this.r; r.autoClear = true; r.setRenderTarget(this.main); r.render(scene, camera); this.info = { calls: r.info.render.calls, tris: r.info.render.triangles };
    let from = this.main; this.levels.forEach((t, i) => { this.down.uniforms.cut.value = i ? 0 : 1; this.draw(this.down, from, t); from = t; });
    r.autoClear = false; for (let i = this.levels.length - 1; i > 0; i--) this.draw(this.up, this.levels[i], this.levels[i - 1]); r.autoClear = true;
    this.mix.uniforms.glow.value = this.levels[0].texture; this.draw(this.mix, this.main, null);
  }
}
