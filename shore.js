// The Saltglass Shore: how the seventh zone looks. Its colours and layout, the sea itself, its beasts and the Salt Hermit, Tidepip, its woods and sand.
// How it plays is in rules/shore.js. Made with the same tools as growth.js, and every model has a light version (Geo.lite) there too.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), HEAD = [0, 0, 1, 0], pairs = f => { f(1); f(-1); }, TAU = Math.PI * 2;

// ---------- the place ----------
export const PLACE = { // pale sand and green glass under a pearl evening
  amb: [[0.03, 0.045, 0.07], [0.17, 0.2, 0.27]], moon: [0.86, 0.72, 0.68], disc: [1, 0.94, 0.86], mist: [[0.02, 0.045, 0.07], [0.17, 0.2, 0.235]], rim: [0.6, 0.85, 0.85], fog: [[0.07, 0.13, 0.17], [0.38, 0.44, 0.46]], tint: [0.97, 1.02, 1.06],
  sky: [[0.86, 0.6, 0.55], [0.3, 0.29, 0.4], [0.05, 0.11, 0.21], [0.006, 0.02, 0.055]], cloud: [[0.96, 0.76, 0.68], [0.24, 0.26, 0.36], [0.02, 0.05, 0.1]],
  soil: ['.13,.12,.12', '.3,.27,.245', '.1,.115,.13'], hill: 1.5, map: ['#0a1722', '#8f8a80'], far: ['#122230', '#1b3040', '#2c4450', '#d8fff0'],
  grass: { foot: [0.05, 0.055, 0.045], tip: [0.42, 0.44, 0.32], tall: 0.9, many: 0.34, patch: 0 }, rock: ['#262c38', '#8a8a90']
};
export const LAY = { friend: ['pip', 455], other: null, dens: { gnaw: 3, ray: 4, tusk: 4 }, pair: ['tide', 'frost'], side: { ray: 0, tusk: 1 }, more: { tide: 6, frost: 6, amber: 6, honey: 6, sap: 6 }, ring: ['amber', 'sap', 'honey', 'amber', 'honey'] };
export const WEAVE = '#a8ffe6', CROWN = ['#9adcc8', '#e4fff4', '#5aa8a0', '#c8e8d8'];
// light, size, name height, and for what floats: how high and how fast its wings beat (life.js)
export const LIFE = {
  ELEMENT: { ray: [0.3, 0.95, 0.85], tusk: [0.65, 0.88, 1], hermit: [0.45, 0.95, 0.8], pip: [1, 0.85, 0.7] },
  SIZE: { ray: 1, tusk: 0.95, hermit: 1.45, pip: 0.95 }, TOP: { hermit: 5.4 }, HOVER: { ray: 0.45 }, BEAT: { ray: 4 }
};
// Dry sand above, wet and combed by the water below, with a white crust where the sea stops
export const SOIL = `float rise=ground(vW.xz)/uHill, low=smoothstep(.05,-.1,rise), sea=noise(vW.xz*.4)*.09; float near=1.-smoothstep(45.,85.,dist);
  float comb=sin(vW.x*2.3+vW.z*3.1+noise(vW.xz*.5)*7.); alb*=1.+.13*comb*low*near; n=normalize(n+vec3(.16*comb,0.,.2*comb)*low*near);
  alb=mix(alb,alb*vec3(.4,.5,.56),low); alb=mix(alb,vec3(.03,.075,.085),smoothstep(-.4,-.62,rise)); rimK=low*.9;
  float crust=smoothstep(.075,.0,abs(rise+.03-sea+.045)); alb=mix(alb,vec3(.5,.53,.52)*(.6+.6*noise(vW.xz*6.)),crust*.62*smoothstep(.3,.6,noise(vW.xz*1.7)+.25));
  alb*=.82+.36*noise(vW.xz*8.); vec2 cell=floor(vW.xz*5.), at=fract(vW.xz*5.)-.5; float shard=step(.99,hash(cell))*smoothstep(.34,.1,abs(at.x*.8+at.y*.6)*2.4+abs(at.y*.8-at.x*.6)); alb+=vec3(.12,.24,.22)*shard*near; em+=vec3(.3,.75,.65)*shard*near*.2*(.5+.5*sin(uT*1.3+hash(cell+3.)*60.));`;

// The sea: one sheet of water that rises and sinks. Where it is shallow you see the sand, and foam runs along its edge.
// tools: { U, COMMON } from look.js, which already know the lie of the land
export function makeSea({ U, COMMON }) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(360, 360).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...U, uRun: { value: 0 } },
    vertexShader: 'varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: COMMON + /* glsl */`
varying vec3 vW; uniform vec3 uSky[4]; uniform float uRun;
void main(){
  vec2 p=vW.xz; float swell=noise(p*.22+uT*.12); float dep=vW.y+.05*swell-ground(p); if(dep<0.) discard;
  float r1=noise(p*1.1+vec2(uT*.3,-uT*.2)), r2=noise(p*2.7-vec2(uT*.35,uT*.15)); vec3 V=normalize(cameraPosition-vW), n=normalize(vec3((r1-.5)*.42+(r2-.5)*.22,1.,(r2-.5)*.4+(r1-.5)*.16));
  float deep=smoothstep(0.,1.1,dep), f=pow(1.-max(dot(n,V),0.),3.);
  vec3 c=mix(vec3(.1,.34,.31),vec3(.012,.085,.115),deep)*(lightAt(vW,n)*1.5+.12); c+=mix(uSky[1],uSky[0],f)*vec3(.5,.8,.85)*f*.3;
  float net=smoothstep(.07,.0,abs(r1-r2+.02))*(1.-deep); c+=vec3(.12,.3,.26)*net*.35; // light through the shallows
  c+=uMoonC[0]*pow(max(dot(reflect(-V,n),uMoon),0.),90.)*.7;
  float edge=dep+(noise(p*1.6+uT*.25)-.5)*.1, foam=smoothstep(.13,.02,edge)+smoothstep(.05,.0,abs(edge-.24-.07*sin(uT*.7+swell*6.)))*(.12+.5*uRun); foam*=.55+.45*noise(p*5.+uT*.2);
  foam*=1.-.6*smoothstep(30.,90.,distance(cameraPosition,vW)); c=mix(c,vec3(.42,.56,.55)*(lightAt(vW,vec3(0.,1.,0.))+.18),clamp(foam,0.,.85)); float a=mix(.42,.9,deep); a=max(a,clamp(foam,0.,.85)); a=max(a,f*.6);
  gl_FragColor=vec4(finish(c,vW),a);
}` }));
  m.frustumCulled = false; m.renderOrder = 1; return m;
}
// how high the water stands in the drawn world
export const seaY = G => PLACE.hill * Sim.Shore.level(G);
export function moveSea(m, G, dt) { const y = seaY(G), run = Math.abs(y - m.position.y) > 0.002 ? 1 : 0; m.position.y = y; const u = m.material.uniforms.uRun; u.value += (run - u.value) * Math.min(1, dt * 2); }

export function shore({ Geo, curve, rand, reseed, fur, leg, eye, strands }) {
  // salt crystals growing out of something, a clump at a time
  const salt = (g, at, out, n, len, o = {}) => { for (let i = 0; i < n; i++) { const d = out.clone().add(V(rand(-0.7, 0.7), rand(-0.3, 0.7), rand(-0.7, 0.7))).normalize(); g.crystal(at.clone().add(V(rand(-0.12, 0.12), rand(-0.05, 0.05), rand(-0.12, 0.12)).multiplyScalar(len * 3)), d, len * rand(0.6, 1.3), len * rand(0.16, 0.26), { col: i % 3 ? '#8fc4bc' : '#dcf8f0', glow: i % 3 ? 0.03 : o.glow ?? 0.14, sides: 5, w: o.w }); } };
  const NEW = {
    // a wide flat ray that rides just above the sand, or just under the water, with a barb of salt glass
    ray() {
      const g = new Geo(), d = '#24404a', c = '#5a8488', b = '#d8dcc8', E = '#7affe0'; reseed(311);
      g.tube(curve([V(0, 0.36, -1), V(0, 0.42, -0.45), V(0, 0.47, 0.2), V(0, 0.42, 0.78)], 12), u => 0.1 + 0.36 * Math.sin(Math.min(1, u * 0.9 + 0.08) * 2.75), { seg: 13, flat: 1.25, col: d, col2: c }); g.ball(V(0, 0.29, 0.1), [0.42, 0.13, 0.75], { seg: 11, col: b, col2: b });
      pairs(s => {
        const rim = [V(0.22 * s, 0.4, 1), V(0.72 * s, 0.42, 0.88), V(1.3 * s, 0.46, 0.42), V(1.92 * s, 0.52, -0.12), V(1.32 * s, 0.43, -0.42), V(0.78 * s, 0.39, -0.82), V(0.2 * s, 0.37, -1.02)]; g.sheet(V(0.22 * s, 0.42, 0.05), curve(rim, Geo.lite ? 7 : 15), { col: c, col2: '#33585e' }); g.sheet(V(0.22 * s, 0.375, 0.05), curve(rim.map(p => V(p.x * 0.97, p.y - 0.035, p.z * 0.97)), Geo.lite ? 7 : 15), { col: b, col2: '#8aa49c' });
        const wing = k => u => [u * k, 10, 0, 0]; for (let i = 0; i < 6; i++) { const p = rim[i + (i > 2 ? 1 : 0)]; g.tube(curve([V(0.25 * s, 0.45, 0.4 - i * 0.16), V(p.x * 0.55, 0.49, p.z * 0.6), V(p.x * 0.93, p.y + 0.02, p.z * 0.93)], 5), [0.045, 0.03, 0.008], { seg: 4, col: d, col2: '#7aa8a4', w: wing(0.9) }); }
        for (let i = 0; i < 9; i++) { const u = rand(0.3, 0.8), a = rand(-0.9, 1.1), r = rand(0.03, 0.07); g.ball(V((0.25 + u * 1.2) * s, 0.475, a * (1 - u) * 0.9), [r * 1.6, 0.018, r * 1.6], { seg: 6, col: E, glow: 0.42, w: [u * 0.8, 10, 0, 0] }); }
        g.tube(curve([V(0.26 * s, 0.42, 0.85), V(0.36 * s, 0.42, 1.18), V(0.24 * s, 0.35, 1.36)], 5), [0.1, 0.075, 0.02], { seg: 6, flat: 0.6, col: c, col2: d, w: HEAD }); g.ball(V(0.27 * s, 0.6, 0.62), [0.13, 0.12, 0.17], { seg: 8, col: c, col2: '#7aa8a4', w: HEAD });
      });
      const tail = curve([V(0, 0.37, -0.95), V(0, 0.42, -1.5), V(0, 0.52, -2.1), V(0, 0.44, -2.9)], 12); g.tube(tail, u => 0.09 * (1 - 0.8 * u) + 0.012, { seg: 6, col: d, col2: '#86aaa6', w: u => [0, 0, 0, 0.2 + u] }); g.crystal(V(0, 0.48, -1.8), V(0, 0.75, -1), 0.6, 0.075, { col: '#c8fff0', glow: 0.35, sides: 4, w: [0, 0, 0, 0.6] }); g.crystal(V(0, 0.47, -1.55), V(0, 0.9, -1), 0.36, 0.055, { col: '#9ae8d8', glow: 0.25, sides: 4, w: [0, 0, 0, 0.45] });
      for (let i = 0; i < 6; i++) g.crystal(V(0, 0.84 - Math.abs(i - 2) * 0.05, 0.35 - i * 0.2), V(0, 1, -0.8), 0.17, 0.05, { col: '#bfe8dc', glow: 0.06, sides: 4 });
      eye(g, 0.33, 0.63, 0.7, 0.05, '#fff0a0', d); return g;
    },
    // a bull of the salt pans: all neck and shoulder, with tusks that grew instead of teeth
    tusk() {
      const g = new Geo(), d = '#4a3e46', c = '#8a7478', b = '#c8b0a8', E = '#c8f4ff'; reseed(312);
      const body = curve([V(0, 0.28, -1.75), V(0, 0.42, -1.1), V(0, 0.66, -0.35), V(0, 0.95, 0.3), V(0, 1.32, 0.66)], 14), fat = u => 0.14 + 0.52 * Math.sin(Math.min(1, u * 0.78 + 0.05) * 2.75); g.tube(body, fat, { seg: 16, col: d, col2: c, bump: 0.05, w: u => [0, 0, 0, u < 0.25 ? 0.25 - u : 0] });
      // rolls of hide, and the salt that has dried in them
      for (let i = 2; i < 13; i++) { const u = i / 14, p = body[i], r = fat(u); g.tube(curve([-1.35, -0.7, 0, 0.7, 1.35].map(a => V(Math.sin(a) * r * 1.02, p.y + Math.cos(a) * r * 0.96, p.z - Math.cos(a) * 0.1)), 8), u2 => 0.055 * Math.sin(0.25 + u2 * 2.65), { seg: 5, col: i % 2 ? '#6a5860' : '#a08a88', col2: i % 2 ? '#6a5860' : '#a08a88' }); }
      for (const [z, x, n] of [[-0.75, 0.12, 4], [-0.2, -0.14, 5], [0.3, 0.12, 5]]) { const i = Math.round((z + 1.75) / 2.41 * 14), p = body[i]; salt(g, V(x, p.y + fat(i / 14) * 0.94, p.z), V(x, 1, -0.4), n, 0.27); }
      pairs(s => {
        const w = u => [u * 0.8, s > 0 ? 0 : Math.PI, 0, 0]; g.ball(V(0.46 * s, 0.68, 0.3), [0.24, 0.33, 0.33], { seg: 9, col: d, col2: c }); g.tube(curve([V(0.5 * s, 0.62, 0.34), V(0.82 * s, 0.36, 0.45), V(1.02 * s, 0.07, 0.72)], 7), [0.21, 0.17, 0.13], { seg: 8, col: d, col2: '#6a5860', w });
        g.sheet(V(0.94 * s, 0.1, 0.56), [V(0.74 * s, 0.04, 0.88), V(0.94 * s, 0.03, 1.12), V(1.18 * s, 0.03, 1.08), V(1.36 * s, 0.03, 0.86), V(1.36 * s, 0.04, 0.6)], { col: d, col2: '#7a666c', w: [0.8, s > 0 ? 0 : Math.PI, 0, 0] });
        g.sheet(V(0.1 * s, 0.24, -1.65), [V(0.02 * s, 0.14, -2.2), V(0.26 * s, 0.1, -2.42), V(0.56 * s, 0.08, -2.34), V(0.62 * s, 0.1, -2), V(0.34 * s, 0.18, -1.72)], { col: d, col2: '#7a666c', w: [0, 0, 0, 0.5] });
        g.ball(V(0.13 * s, 1.36, 1.2), [0.17, 0.15, 0.18], { seg: 9, col: b, col2: b, w: HEAD }); const t = curve([V(0.14 * s, 1.3, 1.26), V(0.2 * s, 0.95, 1.42), V(0.25 * s, 0.55, 1.42), V(0.22 * s, 0.22, 1.24)], 8); g.tube(t, u => 0.085 * (1 - u) + 0.008, { seg: 6, col: '#e8f4ec', col2: E, glow: 0.12, w: HEAD });
        for (let i = 0; i < 7; i++) g.tube(curve([V((0.08 + i * 0.03) * s, 1.36 - i * 0.025, 1.36), V((0.2 + i * 0.05) * s, 1.27 - i * 0.03, 1.5), V((0.24 + i * 0.06) * s, 1.12 - i * 0.03, 1.5)], 3), [0.012, 0.009, 0.003], { seg: 3, col: '#f0e4d0', w: HEAD });
      });
      g.ball(V(0, 1.52, 0.88), [0.33, 0.31, 0.38], { seg: 12, col: d, col2: c, w: HEAD }); g.ball(V(0, 1.44, 1.3), [0.075, 0.05, 0.05], { seg: 6, col: '#2a1c24', w: HEAD }); salt(g, V(0, 1.78, 0.75), V(0, 1, -0.3), 6, 0.24, { w: HEAD }); eye(g, 0.24, 1.6, 1.13, 0.048, '#d8fbff', '#2a1c24'); return g;
    },
    // The Salt Hermit, and the last of the tree that drank the sea. 'shut': only the stump, and a claw for a door; stage says how cracked
    hermit(path, stage) {
      const g = new Geo(), in0 = path === 'shut', d = '#5a2c30', c = '#b0604c', t = '#eab890', E = '#a8ffe4', W = [0, 0, 0, 0.02]; reseed(313); // that small weight marks the stump for deaths.js
      // the stump: he wears it like a shell, its hollow foot forward and its broken top behind
      const axis = in0 ? [V(0, -0.1, 0.1), V(0, 0.9, 0), V(0, 2.1, -0.08), V(0, 3.4, 0.02)] : [V(0, 1.05, 0.55), V(0, 1.55, -0.05), V(0, 2.4, -0.7), V(0, 3.5, -1.2)], line = curve(axis, Geo.lite ? 10 : 18), fat = u => 1.02 + 0.5 * (1 - u) ** 4 - 0.12 * u, n = line.length - 1, up = V(0, 0, 0).subVectors(axis[3], axis[2]).normalize(), fore = V(0, 0, 0).crossVectors(V(1, 0, 0), up).normalize();
      g.tube(line, fat, { seg: 24, col: '#4a4a50', col2: '#b4b0a4', ridge: 0.11, ribs: 9, twist: 1.3, bump: 0.05, w: W }); const top = line[n];
      const round = (p, a, r) => p.clone().add(V(Math.cos(a) * r, 0, 0)).addScaledVector(fore, Math.sin(a) * r);
      for (let i = 0; i < 15; i++) { const a = i / 15 * TAU, r = fat(1) * 0.92, l = 0.35 + 0.55 * ((i * 7) % 5) / 4 + (i > 9 ? 0.45 : 0), p = round(top, a, r); g.tube([p.clone().addScaledVector(up, -0.25), p.clone().addScaledVector(up, l * 0.6), round(top, a, r * 0.95).addScaledVector(up, l)], [0.23, 0.15, 0.01], { seg: 5, col: '#8a867c', col2: '#dcd8c8', w: W }); } g.ball(top.clone().addScaledVector(up, 0.05), [0.82, 0.2, 0.82], { seg: 14, col: '#1a1a22', col2: '#24282e', w: W });
      // what is left of its roots, still holding on to nothing
      for (let i = 0; i < 9; i++) { const a = (in0 ? 0.35 : 0.55) + i / 8 * (in0 ? 5.6 : 4.4) + (in0 ? 1.57 : 0.95), x = Math.cos(a), z = Math.sin(a), base = in0 ? V(x * 1.05, 0.55, z * 1.05) : V(x * 1.2, 1.5 - z * 0.3, 0.15 - Math.abs(x) * 0.1 + z * 0.75), l = rand(0.9, 1.5); const q = in0 ? [base, V(x * 1.8, 0.28, z * 1.8), V(x * (1.8 + l * 0.6), -0.1, z * (1.8 + l * 0.6))] : [base, base.clone().add(V(x * 0.65, -0.05, z * 0.35 + 0.1)), base.clone().add(V(x * (0.8 + l * 0.35), -0.45 - l * 0.12, z * 0.5 + 0.25))]; g.tube(curve(q, 7), [0.36, 0.22, 0.03], { seg: 7, col: '#6a6864', col2: '#a8a498', ridge: 0.14, twist: 3, w: W }); }
      // salt has grown where the bark split
      for (let i = 0; i < (Geo.lite ? 7 : 13); i++) { const u = rand(0.15, 0.92), a = rand(0, TAU), p = line[Math.round(u * n)], q = round(p, a, fat(u) * 0.98), out = q.clone().sub(p).normalize(); salt(g, q, out.addScaledVector(up, 0.4), 5, rand(0.28, 0.5), { w: W }); }
      // one living shoot, on the side he keeps out of the wind
      { const p = round(line[Math.round(n * 0.8)], 2.6, fat(0.8)), out = V(-0.8, 0.9, 0.1), e = p.clone().addScaledVector(out, 0.9); g.tube(curve([p, p.clone().addScaledVector(out, 0.45).add(V(0, 0.12, 0)), e], 5), [0.07, 0.045, 0.015], { seg: 5, col: '#5a6a40', w: W }); g.leaves(e, [0.36, 0.26, 0.36], 26, 0.26, ['#4a8a34', '#78b04a', '#2f6a30'], { wind: 0 }); }
      if (in0) { // the great claw, drawn across the way in and sealed with salt
        g.ball(V(0, 0.95, 1.18), [0.86, 0.92, 0.42], { seg: 16, col: d, col2: c, bump: 0.06 }); for (let i = 0; i < 9; i++) { const a = i * 0.7; g.ball(V(Math.cos(a) * 0.52, 0.95 + Math.sin(a) * 0.58, 1.52), 0.1, { seg: 6, col: t }); } g.tube(curve([V(-0.72, 1.35, 1.35), V(0, 1.12, 1.66), V(0.75, 1.3, 1.35)], 7), [0.03, 0.06, 0.03], { seg: 5, col: '#2a1218' });
        for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; salt(g, V(Math.cos(a) * 0.98, 0.98 + Math.sin(a) * 1.02, 1.22), V(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.9), 3, 0.42, { glow: 0.3 }); }
        for (let k = 0; k < (stage || 0); k++) for (let j = 0; j < 4; j++) { const a = k * 1.9 + j * 1.57 + 0.4, pts = []; for (let i = 0; i < 6; i++) { const r = 0.12 + i * 0.17; pts.push(V(Math.cos(a + (i % 2 ? 0.16 : -0.1)) * r, 0.95 + Math.sin(a + (i % 2 ? 0.16 : -0.1)) * r, 1.63 - 0.055 * i * i * 0.35)); } g.tube(pts, [0.05, 0.045, 0.01], { seg: 4, col: E, glow: 1 }); }
        return g;
      }
      // the crab: soft behind, armoured in front. The curl of him inside the stump is never seen until it comes off
      g.tube(curve([V(0, 1.12, 0.5), V(0, 1.35, 0.05), V(0, 1.7, -0.3), V(0.1, 1.95, -0.2), V(0.18, 1.9, 0.02)], 9), [0.62, 0.55, 0.42, 0.26, 0.06], { seg: 11, col: '#a8685c', col2: '#e8b8a0', ribs: 5, ridge: 0.05 });
      g.ball(V(0, 1.12, 0.85), [0.86, 0.6, 0.72], { seg: 15, col: d, col2: c, bump: 0.05 }); g.ball(V(0, 0.92, 1.12), [0.6, 0.4, 0.5], { seg: 11, col: '#8a4a40', col2: t }); g.ball(V(0, 1.3, 1.25), [0.55, 0.36, 0.46], { seg: 13, col: c, col2: t, w: HEAD }); for (let i = 0; i < 7; i++) { const a = -0.95 + i * 0.317; g.tube([V(Math.sin(a) * 0.5, 1.5, 1.2 + Math.cos(a) * 0.3), V(Math.sin(a) * 0.66, 1.72, 1.35 + Math.cos(a) * 0.42)], [0.085, 0.01], { seg: 5, col: c, col2: '#fff0d8', w: HEAD }); }
      pairs(s => {
        const w = u => [0.25 + 0.75 * u, 0, 0, 0], LEG = [[0.95, 0.55, 1.85, 1.75, 1.05, 2.3, 1.25], [0.95, 0.0, 2.1, 1.7, 0.1, 2.62, 0.1], [0.85, -0.5, 1.8, 1.6, -1.0, 2.25, -1.45]];
        LEG.forEach(([y, z, kx, ky, kz, fx, fz], i) => { const ph = (i + (s > 0 ? 0 : 1)) % 2 * Math.PI, W2 = (a, b) => u => [Math.max(0.06, (a + (b - a) * u) * 1.05), ph, 0, 0], H = V(0.6 * s, y, z), K = V(kx * s, ky, kz), F = V(fx * s, 0, fz); g.tube(curve([H, H.clone().lerp(K, 0.5).add(V(0, 0.18, 0)), K], 6), [0.24, 0.27, 0.17], { seg: 9, col: d, col2: c, w: W2(0, 0.45) }); g.ball(K, 0.2, { seg: 8, col: c, col2: t, w: [0.47, ph, 0, 0] }); g.tube(curve([K, K.clone().lerp(F, 0.5).add(V(0.12 * s, 0.05, 0)), F], 6), [0.18, 0.15, 0.02], { seg: 8, col: c, col2: '#fff0d8', w: W2(0.45, 1) }); for (let j = 1; j < 5; j++) { const p = K.clone().lerp(F, j * 0.18); g.tube([p, p.clone().add(V(0.24 * s, 0.1, 0.05))], [0.05, 0.003], { seg: 4, col: t, col2: '#fff0d8', w: [0.45 + j * 0.1, ph, 0, 0] }); } });
        // one claw for work, and one for a door. ph 1 and 2 mark them for deaths.js
        const k = s > 0 ? 1.45 : 0.85, C = [0, s > 0 ? 1 : 2, 0.7, 0], X = (x, y, z) => V((0.62 + x * k) * s, 1.05 + y * k, 1.15 + z * k); g.tube(curve([V(0.5 * s, 1.05, 1.05), X(0.4, 0.02, 0.3), X(0.42, 0.15, 0.78)], 7), [0.22 * k, 0.25 * k, 0.17 * k], { seg: 9, col: d, col2: c, w: C }); g.ball(X(0.3, 0.18, 1.12), [0.36 * k, 0.32 * k, 0.45 * k], { seg: 13, col: d, col2: c, bump: 0.07, w: C });
        g.tube(curve([X(0.42, 0.2, 1.4), X(0.4, 0.24, 1.78), X(0.14, 0.18, 2.02)], 6), [0.2 * k, 0.15 * k, 0.012], { seg: 8, col: c, col2: '#fff0d8', w: C }); g.tube(curve([X(0.12, 0.08, 1.42), X(0.02, 0.0, 1.7), X(0.06, 0.06, 1.95)], 6), [0.15 * k, 0.11 * k, 0.01], { seg: 7, col: c, col2: '#fff0d8', w: C }); for (let i = 0; i < 8; i++) { const a = i * 2.4; g.ball(X(0.3 + Math.cos(a) * 0.2, 0.44 - (i % 3) * 0.05, 1.1 + Math.sin(a) * 0.26), 0.055 * k, { seg: 5, col: t, w: C }); }
        // eyes on stalks, and feelers that never stop
        g.tube(curve([V(0.2 * s, 1.5, 1.5), V(0.26 * s, 1.85, 1.68), V(0.3 * s, 2.12, 1.72)], 5), [0.075, 0.055, 0.06], { seg: 6, col: c, col2: t, w: HEAD }); g.ball(V(0.3 * s, 2.2, 1.74), [0.12, 0.15, 0.12], { seg: 9, col: '#10161a', w: HEAD }); g.ball(V(0.31 * s, 2.22, 1.81), [0.075, 0.09, 0.07], { seg: 8, col: '#a8ffe4', glow: 1.6, w: HEAD });
        g.tube(curve([V(0.12 * s, 1.35, 1.65), V(0.5 * s, 1.95, 2.3), V(1.15 * s, 1.9, 2.75), V(1.7 * s, 1.35, 2.7)], 9), [0.045, 0.028, 0.006], { seg: 4, col: t, col2: '#fff0d8', w: u => [0, 0, 1, u * 0.015] }); for (let i = 0; i < 3; i++) g.tube(curve([V((0.08 + i * 0.09) * s, 1.12, 1.55), V((0.1 + i * 0.11) * s, 0.92, 1.72), V((0.06 + i * 0.09) * s, 0.72, 1.62)], 4), [0.06, 0.045, 0.01], { seg: 5, col: '#8a4a40', col2: t, w: HEAD });
      }); return g;
    },
    // Tidepip: a round bird on stilts, always running from the last wave to the next one
    pip(path, stage) {
      const g = new Geo(), P = { tide: ['#1f5a70', '#58b0b8', '#e0fff8', '#4af0e0'], frost: ['#48688c', '#9cc4e0', '#ffffff', '#a8e4ff'] }[path] || ['#8a6450', '#d8b098', '#fff4e6', '#ffd8a8'], [d, c, b, E] = P, k = stage; reseed(315);
      const body = curve([V(0, 0.9, -0.42), V(0, 0.95, -0.1), V(0, 1.02, 0.25)], 8), fat = u => 0.2 + 0.2 * Math.sin(Math.min(1, u + 0.12) * 2.7); g.tube(body, fat, { seg: 12, col: c, col2: c }); g.ball(V(0, 0.86, 0.1), [0.32, 0.27, 0.4], { seg: 11, col: b, col2: b }); fur(g, body, fat, 260, { col: d, tip: c, len: 0.16, arc: 1.7, lift: 0.22, wide: 0.34 });
      g.ball(V(0, 1.36, 0.42), [0.25, 0.25, 0.27], { seg: 11, col: b, col2: c, w: HEAD }); fur(g, curve([V(0, 1.38, 0.2), V(0, 1.42, 0.42), V(0, 1.36, 0.6)], 5), () => 0.22, 90, { col: d, tip: c, len: 0.11, arc: 1.5, lift: 0.25, w: HEAD }); g.tube(curve([V(0, 1.33, 0.62), V(0, 1.32, 0.86), V(0, 1.24, 1.14)], 6), [0.06, 0.035, 0.006], { seg: 6, col: '#e88a4a', col2: '#40242a', w: HEAD });
      pairs(s => {
        const w = u => [1.1 * u, s > 0 ? 0 : Math.PI, 0, 0], l = k > 1 ? 1 : 0; g.tube(curve([V(0.13 * s, 0.78, 0.02), V(0.15 * s, 0.45, -0.1), V(0.14 * s, 0.05, 0.03)], 6), [0.06, 0.03, 0.026], { seg: 5, col: c, col2: '#e88a4a', w }); for (const q of [-0.09, 0, 0.09]) g.tube([V(0.14 * s, 0.05, 0.02), V((0.14 + q) * s, 0.02, 0.21 - Math.abs(q) * 0.4)], [0.025, 0.012], { seg: 4, col: '#e88a4a', w: w(1) });
        // folded wings; grown ones spread
        const tip = l ? V(1.15 * s, 1.5, -0.55) : V(0.42 * s, 0.92, -0.72); g.sheet(V(0.28 * s, 1.08, 0.22), l ? [V(0.55 * s, 1.5, 0.3), V(1 * s, 1.68, 0), tip, V(0.8 * s, 1.18, -0.6), V(0.42 * s, 0.92, -0.35)] : [V(0.42 * s, 1.12, 0.1), V(0.46 * s, 1.06, -0.28), tip, V(0.34 * s, 0.8, -0.35), V(0.3 * s, 0.82, 0)], { col: d, col2: k ? E : b, glow: k ? 0.1 : 0, beat: l ? 0.55 : 0.12 }); if (!l) g.ball(V(0.33 * s, 0.98, -0.08), [0.09, 0.17, 0.32], { seg: 8, col: d, col2: c });
        g.ball(V(0.17 * s, 1.42, 0.58), [0.075, 0.082, 0.07], { seg: 8, col: '#140e14', w: HEAD }); g.ball(V(0.195 * s, 1.44, 0.62), [0.042, 0.046, 0.04], { seg: 7, col: path ? E : '#ffe0a0', glow: 1.3, w: HEAD });
      });
      g.sheet(V(0, 0.92, -0.42), [V(-0.18, 0.98, -0.85), V(0, 1.02, -0.98 - 0.2 * k), V(0.18, 0.98, -0.85)], { col: d, col2: b, w: [0, 0, 0, 0.5] }); g.tube(curve([V(0.02, 1.56, 0.34), V(0.05, 1.75, 0.22), V(0, 1.82, 0.02)], 4), [0.035, 0.025, 0.004], { seg: 4, col: d, col2: k ? E : c, glow: k ? 0.2 : 0, w: HEAD });
      if (path === 'tide') { strands(g, 8 + 6 * k, i => { const u = i / (7 + 6 * k), a = (i % 3 - 1) * 0.5; return [V(Math.sin(a) * 0.3, 1.22, 0.2 - u * 0.62), [0, 0, 0, 0.4]]; }, { len: [0.2, 0.42 + 0.15 * k], r: 0.026, col: E, tip: '#f0fffc' }); for (let i = 0; i < 3 * k; i++) g.ball(V(rand(-0.24, 0.24), rand(1.12, 1.3), rand(-0.4, 0.2)), 0.05 + 0.015 * (i % 3), { seg: 6, col: '#d0fff4', glow: 0.5 }); }
      if (path === 'frost') { for (let i = 0; i < 4 + 3 * k; i++) { const u = i / (3 + 3 * k); g.crystal(V((i % 3 - 1) * 0.12, 1.24 - 0.1 * u, 0.24 - u * 0.62), V((i % 3 - 1) * 0.5, 1, -0.7), 0.24 + 0.1 * k, 0.055, { col: '#c8f0ff', glow: 0.3, sides: 4 }); } if (k > 1) for (let i = 0; i < 5; i++) g.crystal(V((i - 2) * 0.07, 1.58, 0.36), V((i - 2) * 0.35, 1, -0.15), 0.34 - Math.abs(i - 2) * 0.06, 0.045, { col: '#e8fbff', glow: 0.4, sides: 4, w: HEAD }); }
      return g;
    }
  };

  // ---------- the wood: whatever salt and wind have not finished with ----------
  const WOOD = (g, k, leaf, far) => {
    if (k === 0) { // a tamarisk, combed flat to one side by the wind
      const cols = ['#7a9a86', '#a8bca0', '#4a6a62', '#c8a8a0'], bark = { seg: far ? 6 : 10, col: '#2c2830', col2: '#7a6c68', ridge: 0.18, ribs: 5, twist: 6, bump: 0.1 }; g.tube(curve([V(0, -0.4, 0), V(-0.35, 0.9, 0.05), V(0.1, 2, -0.05), V(1, 3, 0)], far ? 5 : 11), u => 0.38 * (1 - 0.5 * u) + 0.22 * (1 - u) ** 5, bark);
      const n = far ? 7 : 11; for (let i = 0; i < n; i++) { const u = i / (n - 1), a = i * 2.4, e = V(0.7 + u * 2.6, 3 + 0.9 * Math.sin(u * 2.4) + rand(-0.2, 0.2), Math.sin(a) * (0.5 + 0.7 * Math.sin(u * 2.8))), r = 0.95 - 0.4 * u; g.tube(curve([V(0.35 + 0.5 * u, 2.3 + 0.6 * u, 0), V(0.5 + u * 1.4, 2.9, e.z * 0.5), e], far ? 3 : 5), [0.17, 0.09, 0.02], { ...bark, seg: far ? 4 : 6 }); g.ball(e, [r * 0.95, r * 0.34, r * 0.6], { seg: 6, col: '#16201f', col2: cols[2], bump: 0.25, w: [0.6, 0, 0, 0] }); g.leaves(e, [r * 1.25, r * 0.5, r * 0.8], Math.round(leaf / n), far ? 0.36 : 0.22, cols, { wind: 1.1 }); } return;
    }
    if (k === 1) { // a stilt tree, standing well clear of the water on its own roots
      const cols = ['#3a7a68', '#6aa884', '#24544e', '#94c494'], bark = { seg: far ? 6 : 10, col: '#241e28', col2: '#6a5656', ridge: 0.12, ribs: 5, bump: 0.06 }; g.tube(curve([V(0, 1.5, 0), V(0.08, 2.6, 0), V(-0.05, 3.7, 0.05)], far ? 4 : 8), u => 0.36 - 0.12 * u, bark); const n = far ? 6 : 10; for (let i = 0; i < n; i++) { const a = i / n * TAU + rand(-0.15, 0.15), r = rand(1, 1.75), c = Math.cos(a), s = Math.sin(a), y = rand(1.35, 2.3); g.tube(curve([V(c * 0.15, y, s * 0.15), V(c * r * 0.62, y * 0.86, s * r * 0.62), V(c * r, 0.5, s * r), V(c * r * 1.05, -0.4, s * r * 1.05)], far ? 5 : 9), [0.16, 0.11, 0.075, 0.06], { ...bark, seg: far ? 4 : 6 }); }
      const m = far ? 6 : 9; for (let i = 0; i < m; i++) { const a = i * 2.4, l = i ? rand(0.6, 1.3) : 0, e = V(Math.cos(a) * l, 4.2 + rand(-0.25, 0.75), Math.sin(a) * l), r = rand(0.65, 0.95); g.tube([V(0, 3.4, 0), e], [0.15, 0.04], { ...bark, seg: 5 }); g.ball(e, [r * 0.9, r * 0.6, r * 0.9], { seg: 7, col: '#0e1a1c', col2: cols[2], bump: 0.2, w: [0.4, 0, 0, 0] }); g.leaves(e, [r * 1.15, r * 0.78, r * 1.15], Math.round(leaf / m), far ? 0.42 : 0.28, cols, { wind: 0.5 }); } return;
    }
    // a dead one, bleached and grown over with salt glass, like antlers left in the sand
    const bark = { seg: far ? 6 : 10, col: '#5a5a62', col2: '#c0baac', ridge: 0.14, ribs: 5, twist: 5, bump: 0.05 }; g.tube(curve([V(0, -0.4, 0), V(0.15, 1.3, 0), V(-0.1, 2.7, 0.1), V(0.2, 4.6, 0)], far ? 5 : 11), u => 0.4 * (1 - 0.85 * u) + 0.25 * (1 - u) ** 5, bark);
    for (let i = 0; i < (far ? 5 : 8); i++) { const a = i * 2.4, y = 1.7 + i * 0.36, l = rand(1, 1.9), c = Math.cos(a), s = Math.sin(a), e = V(c * l, y + rand(0.9, 1.6), s * l); g.tube(curve([V(0.05, y, 0), V(c * l * 0.6, y + 0.3, s * l * 0.6), e], far ? 3 : 6), [0.17, 0.1, 0.012], { ...bark, seg: far ? 4 : 6 }); if (!far) g.tube(curve([V(c * l * 0.6, y + 0.3, s * l * 0.6), V(c * l * 1.1 - s * 0.3, y + 0.55, s * l * 1.1 + c * 0.3)], 3), [0.06, 0.008], { ...bark, seg: 4 }); }
    for (const [x, y, z, n, l] of [[0.35, 0.1, 0.2, 7, 0.75], [-0.4, 0.05, -0.1, 6, 0.6], [0.1, 1.5, 0.28, 4, 0.36], [-0.15, 2.6, -0.1, 3, 0.3]]) for (let i = 0; i < (far ? Math.ceil(n / 2) : n); i++) g.crystal(V(x + rand(-0.25, 0.25), y, z + rand(-0.25, 0.25)), V(x + rand(-0.6, 0.6), 1, z + rand(-0.6, 0.6)), l * rand(0.6, 1.4), l * 0.17, { col: i % 2 ? '#5a9890' : '#98c8bc', glow: 0.02, sides: 5 });
  };

  // ---------- what lies on the sand, dull enough that nobody tries to gather it ----------
  const FLOOR = tools => {
    reseed(316); const { tuft, stones, PILE } = tools, shells = new Geo(), star = new Geo(), kelp = new Geo(), log = new Geo(), glass = new Geo();
    for (const [x, z, r, a] of [[0, 0, 0.3, 0.4], [0.5, 0.22, 0.2, 2.3], [-0.35, 0.4, 0.16, 4]]) for (let i = 0; i < 8; i++) { const t = a - 0.9 + i * 0.26; shells.tube(curve([V(x, 0.05, z), V(x + Math.cos(t) * r * 0.6, 0.06 + r * 0.5, z + Math.sin(t) * r * 0.6), V(x + Math.cos(t) * r * 1.15, 0.03, z + Math.sin(t) * r * 1.15)], 4), [r * 0.08, r * 0.17, r * 0.12], { seg: 5, col: '#6a5458', col2: i % 2 ? '#a88a84' : '#c0a89c' }); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, c = Math.cos(a), s = Math.sin(a); star.tube(curve([V(0, 0.07, 0), V(c * 0.25, 0.09, s * 0.25), V(c * 0.5 - s * 0.06, 0.03, s * 0.5 + c * 0.06)], 5), [0.13, 0.09, 0.015], { seg: 6, flat: 1.2, col: '#7a4440', col2: '#a8685a' }); }
    for (let i = 0; i < 9; i++) { const a = i * 2.4, c = Math.cos(a), s = Math.sin(a), l = rand(0.6, 1.2); kelp.tube(curve([V(0, 0.04, 0), V(c * l * 0.4, 0.1, s * l * 0.4), V(c * l * 0.7 - s * 0.2, 0.04, s * l * 0.7 + c * 0.2), V(c * l, 0.05, s * l)], 7), [0.05, 0.09, 0.07, 0.01], { seg: 4, flat: 0.4, col: '#1c2c24', col2: i % 3 ? '#44583c' : '#5a4a34' }); }
    log.tube(curve([V(-1.2, 0.12, 0), V(-0.3, 0.2, 0.12), V(0.6, 0.17, -0.05), V(1.3, 0.28, 0.1)], 9), [0.17, 0.2, 0.15, 0.07], { seg: 8, col: '#4e4a50', col2: '#8c867e', ridge: 0.13, twist: 5, bump: 0.08 }); log.tube(curve([V(0.2, 0.25, 0), V(0.45, 0.6, 0.15), V(0.5, 0.95, 0.4)], 5), [0.09, 0.06, 0.012], { seg: 5, col: '#5e5a5c', col2: '#a49c90' });
    for (let i = 0; i < 8; i++) { const a = i * 2.4, r = 0.05 + 0.04 * i; glass.crystal(V(Math.cos(a) * r, -0.08, Math.sin(a) * r), V(Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6), rand(0.35, 0.8), rand(0.09, 0.15), { col: i % 2 ? '#3a5e60' : '#5c8480', sides: 5 }); }
    return [[tuft(20, 0.85, 0.42, 0.024, '#2c3230', '#9aa07c'), 230, 0.7, 1.5], [shells, 60, 0.7, 1.4], [star, 34, 0.7, 1.3], [kelp, 75, 0.8, 1.6], [log, 26, 0.8, 1.7], [glass, 55, 0.7, 1.7], [stones(PILE, '#22262e', '#6a6a70', ['#3a4a44', '#7c8a78']), 50, 0.5, 1.6]];
  };
  return { NEW, WOOD, FLOOR };
}

// ---------- pieces world.js and grove.js place ----------
// small and dull underfoot: a spire snail going nowhere
export const underfoot = (g, curve) => { const pts = []; for (let i = 0; i <= 14; i++) { const u = i / 14, a = u * 14, r = 0.16 * (1 - u); pts.push(V(Math.cos(a) * r, 0.1 + u * 0.42, Math.sin(a) * r)); } g.tube(pts, u => 0.1 * (1 - u) + 0.01, { seg: 6, col: '#5c5054', col2: '#a4948c' }); g.tube(curve([V(-0.1, 0.03, -0.1), V(0.05, 0.05, 0.12), V(0.08, 0.06, 0.32)], 4), [0.06, 0.07, 0.03], { seg: 5, col: '#4a5450' }); return g; };
// stacks of rock standing in the sea, some worn through. And once, the crown of the tree that drank it, where it fell
export function skyline(far, x, z, h, i, L, { curve, rand }) {
  const w = rand(8, 15), y = h * 1.5, rock = { seg: 9, col: L.far[0], col2: L.far[1], bump: 0.16 }; far.tube([V(x, -8, z), V(x + 1, y * 0.3, z), V(x - 2, y * 0.8, z), V(x, y, z)], [w * 1.2, w * 0.8, w * 0.95, w * 0.7], rock); far.ball(V(x, y, z), [w * 0.85, 2.6, w * 0.85], { seg: 9, col: L.far[2], bump: 0.15 });
  if (i % 3 === 1) { const a = Math.atan2(z, x) + Math.PI / 2, X = x + Math.cos(a) * w * 3, Z = z + Math.sin(a) * w * 3; far.tube(curve([V(X, -8, Z), V(X * 0.97 + x * 0.03, y * 0.6, Z * 0.97 + z * 0.03), V((X + x) / 2, y * 0.92, (Z + z) / 2), V(x, y * 0.78, z)], 9), [w * 0.6, w * 0.45, w * 0.36, w * 0.5], rock); }
  if (i) return; const bark = { seg: 11, col: '#5c6470', col2: '#a8a8a4', ridge: 0.16, ribs: 6, twist: 2 }, Z = -172; far.tube(curve([V(-150, 26, Z - 10), V(-100, 25, Z), V(-50, 17, Z + 4), V(0, 5, Z + 2)], 14), u => 15 * (1 - 0.6 * u), bark);
  for (let k = 0; k < 10; k++) { const u = 0.3 + k * 0.075, X = -150 + 150 * u, Y = 26 - 21 * u * u, l = rand(24, 46) * (1.1 - 0.5 * u), s = k % 3 - 1, e = V(X + l * 0.55, Y + l * 0.95, Z + s * 16); far.tube(curve([V(X, Y, Z), V(X + l * 0.12, Y + l * 0.5, Z + s * 7), e], 7), [4.4 - u * 2, 2.2, 0.25], { ...bark, seg: 6 }); far.tube([V(X + l * 0.12, Y + l * 0.5, Z + s * 7), V(X - l * 0.12, Y + l * 0.82, Z + s * 4)], [1.5, 0.15], { ...bark, seg: 5 }); }
  for (let k = 0; k < 12; k++) far.crystal(V(-140 + k * 11, 24 - k * 1.2, Z + 12), V((k % 3 - 1) * 0.4, 1, 0.5), rand(6, 13), 1.6, { col: '#8fd0c4', glow: 0.05, sides: 5 });
}
// what the Salt Hermit leaves you: plates of salt glass, leaning together round the foot of your trunk like a door left open
export function trophy(g) {
  for (let i = 0; i < 9; i++) { const a = 0.62 + i * 0.63, c = Math.sin(a), k = Math.cos(a), h = 1.5 + 0.75 * ((i * 5) % 4) / 3; g.crystal(V(c * 1.95, -0.15, k * 1.95), V(-c * 0.24, 1, -k * 0.24), h, 0.36, { col: i % 2 ? '#7fc0b4' : '#c4ece0', glow: 0.1, sides: 5 }); g.crystal(V(c * 2.2 + k * 0.3, -0.1, k * 2.2 - c * 0.3), V(c * 0.35, 1, k * 0.35), h * 0.45, 0.15, { col: '#e4fff6', glow: 0.24, sides: 5 }); }
}

// The Salt Hermit's end, for deaths.js. His claws come up for a door that will not shut, the great one drops, and the stump slides
// off his back and lands on its own feet, standing again. Small without it, he turns, reaches for it once, and lies down in the last of the water
export const fall = leg => ({
  time: { light: 5.9, gone: 8, fly: 7.1, land: 9.2, end: 10.4 }, heart: [0, 1, 0.7, 4.6], edge: [0.5, 1, 0.85], lamp: 'body', away: [[0, 21], [2.6, 20], [5, 17]], tilt: [[0, 0.17], [3, 0.24], [5, 0.3]],
  bones: [['body', null, [0, 1.05, 0.75], 0.08], ['stump', 'body', [0, 2.1, -0.4], 0.12], ['head', 'body', [0, 1.35, 1.2], 0.5], ['eyes', 'head', [0, 1.55, 1.5], 0.8], ['clawL', 'body', [0.5, 1.05, 1.05], 0.4], ['clawR', 'body', [-0.5, 1.05, 1.05], 0.4]],
  legs: Object.fromEntries([['F', 0.95, 0.55, 1.85, 1.75, 1.05, 2.3, 1.25], ['M', 0.95, 0, 2.1, 1.7, 0.1, 2.62, 0.1], ['B', 0.85, -0.5, 1.8, 1.6, -1, 2.25, -1.45]].flatMap(([n, y, z, kx, ky, kz, x, fz]) => [['L', 1], ['R', -1]].map(([w, s]) => [n + w, { on: 'body', hip: [0.6 * s, y, z], knee: [kx * s, ky, kz], foot: [x * s, 0.03, fz], pole: [0.6 * s, 1, 0] }]))),
  bind(p) {
    const s = p.x > 0 ? 'L' : 'R'; if (p.leg > 0) return leg((p.z > 0.42 + 0.16 * (Math.abs(p.x) - 0.6) ? 'F' : p.z > -0.3 - 0.2 * (Math.abs(p.x) - 0.6) ? 'M' : 'B') + s, 'body', p.leg, 0.47);
    if (p.head > 0.6 && p.head < 0.8) return [[p.ph > 1.5 ? 'clawR' : 'clawL', 1]]; if (p.head > 0.8) return [[p.y > 1.75 && p.tail === 0 ? 'eyes' : 'head', 1]]; return [[p.tail > 0.018 || p.y > 2.3 ? 'stump' : 'body', 1]];
  },
  turn: {
    body: [[0.45, -0.24, 0, 0.04, 'out'], [1, -0.16, 0.05, -0.08], [1.55, 0.3, 0, 0.12, 'in'], [2.1, 0.1, 0, -0.05], [2.45, -0.3, 0, -0.1, 'io'], [2.95, 0.24, 0, 0, 'out'], [3.4, 0.06, 0.1, 0], [4.2, 0, 0.75, 0.04], [4.9, 0.1, 0.8, 0.03], [5.7, 0.2, 0.78, 0.16, 'in']],
    stump: [[0.45, -0.08, 0, 0, 'out'], [1.55, 0.14, 0, 0.1, 'in'], [2.1, -0.02, 0, -0.1], [2.5, -0.3, 0, 0, 'in']],
    head: [[0.4, -0.35, 0, 0, 'out'], [1.55, 0.3, 0, 0, 'in'], [2.2, -0.15, 0.3, 0], [3, 0.1, 0, 0], [3.7, -0.2, 0.7, 0], [4.9, -0.12, 0.7, 0.1], [5.8, 0.42, 0.5, 0.15, 'in']], eyes: [[0.4, -0.3, 0, 0, 'out'], [1.6, 0.3, 0, 0], [3.7, -0.1, 0.4, 0], [5, 0, 0.3, 0], [5.9, 0.9, 0.2, 0.3, 'in']],
    clawL: [[0.5, -0.75, -0.5, 0, 'out'], [1, -0.65, -0.55, 0.1], [1.5, 0.42, 0.1, 0, 'in'], [2.3, 0.3, 0.1, 0], [3, 0.1, 0.3, 0], [4.2, -0.45, 1.0, 0], [4.9, -0.5, 1.15, 0], [5.6, 0.3, 1.05, 0.1, 'in']], clawR: [[0.5, -0.9, 0.5, 0, 'out'], [1.1, -0.3, -0.1, 0], [1.65, 0.45, -0.2, 0, 'in'], [3, 0.1, -0.2, 0], [4.4, 0.35, -0.3, 0], [5.6, 0.45, -0.5, 0, 'in']]
  },
  pos: [[0.45, 0, 0.18, -0.2, 'out'], [1, 0, 0.1, -0.1], [1.55, 0, -0.42, 0.1, 'in'], [2.2, 0, -0.15, 0], [2.6, 0, 0, -0.1], [3, 0, 0.12, 0.5, 'out'], [3.5, 0, -0.1, 0.55], [4.5, 0.1, -0.12, 0.45], [5.6, 0.1, -0.62, 0.4, 'in']],
  feet: { FL: [[2.6, 0, 0, 0], [2.85, 0, 0.6, 0.4], [3.1, 0, 0, 0.7, 'in'], [3.8, 0, 0, 0.7], [4, 0, 0.5, 0.2], [4.2, 0.2, 0, -0.2, 'in'], [5.6, 0.5, 0, -0.1]], FR: [[2.7, 0, 0, 0], [2.95, 0, 0.6, 0.4], [3.2, 0, 0, 0.6, 'in'], [3.6, 0, 0, 0.6], [3.85, 0.3, 0.5, 1], [4.1, 0.6, 0, 1.2, 'in'], [5.6, 0.2, 0, 1.4]], ML: [[3.9, 0, 0, 0], [5.6, 0.35, 0, 0]], MR: [[3.9, 0, 0, 0], [5.6, -0.35, 0, 0]], BL: [[2.7, 0, 0, 0], [2.95, 0, 0.5, 0.5], [3.2, 0, 0, 0.6, 'in'], [5.6, 0.4, 0, 0.5]], BR: [[2.6, 0, 0, 0], [2.85, 0, 0.5, 0.5], [3.1, 0, 0, 0.6, 'in'], [5.6, -0.4, 0, 0.5]] },
  free: { stump: { t: 2.5, to: [0.5, 1.42, -3.1], turn: [0.62, 0.5, 0], fall: 0.5, roll: 0.9 } },
  life: [[2, 1], [5.6, 0]], gone: [[6, 0], [8, 1]], glow: { all: [[2.4, 1], [5.4, 0.2]], stump: [[2.4, 1], [3.2, 1.6], [5, 1.2], [6, 2]], eyes: [[4.8, 1], [5.4, 0.5], [5.9, 0]] }, shine: [[0, 1], [0.5, 1.4], [1.6, 0.9], [3, 1.3], [4.6, 0.8], [5.9, 0.4]],
  play(f) {
    const sea = [0.25, 0.8, 0.75], salt = [0.75, 0.9, 0.86]; if (f.at(0.1)) f.sound('breath'); if (f.at(1.52)) { f.thud('clawL', 0.7, [1.1, 0.6, 3], salt); f.spark(f.body.where('stump'), 40, salt, { speed: 5, up: 4, size: 0.18, life: 1.2 }); } if (f.at(2.2)) f.sound('creak');
    if (f.at(3)) { f.thud('stump', 1, null, salt); f.spark(f.body.where('stump'), 60, sea, { speed: 7, up: 6, size: 0.22, life: 1.3 }); f.sound('pour', 0.8); } for (const [s, r] of [[3.1, 14], [4.2, 10], [5.5, 13], [6.4, 16]]) if (f.at(s)) f.wave(f.body.where('stump'), r, sea, 0.7, 2.4); // it gives back a little of what it drank
    if (f.during(3, 6.6) && f.often(24)) { const p = f.body.where('stump'), a = Math.random() * 6.283; p.x += Math.cos(a) * 1.7; p.z += Math.sin(a) * 1.7; f.spark(p, 2, sea, { speed: 0.7, up: 0.6, size: 0.18, life: 1.2 }); } for (const s of [3.1, 3.2, 4.15]) if (f.at(s)) f.sound('knee', 0.3); if (f.at(4.8)) f.sound('breath', 0.6); if (f.at(5.6)) f.thud('body', 0.45, null, salt);
  }
});
