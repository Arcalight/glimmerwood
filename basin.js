// The Parched Basin: how the fifth zone looks. Its colours and layout, its beasts and the Dust Scarab, Dustskip, its woods, wells and ground.
// How it plays is in rules/basin.js. Made with the same tools as growth.js, and every model has a light version (Geo.lite) there too.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), HEAD = [0, 0, 1, 0], pairs = f => { f(1); f(-1); }, TAU = Math.PI * 2;

// ---------- the place ----------
export const PLACE = { // baked clay under a coral dusk that cools to deep blue
  amb: [[0.05, 0.03, 0.055], [0.2, 0.13, 0.2]], moon: [0.95, 0.5, 0.36], disc: [1, 0.8, 0.66], mist: [[0.055, 0.022, 0.05], [0.25, 0.085, 0.115]], rim: [0.98, 0.5, 0.42], fog: [[0.15, 0.06, 0.1], [0.5, 0.24, 0.22]], tint: [1.03, 0.96, 1.05],
  sky: [[1, 0.4, 0.25], [0.44, 0.13, 0.2], [0.075, 0.075, 0.24], [0.008, 0.018, 0.065]], cloud: [[1, 0.46, 0.34], [0.32, 0.1, 0.2], [0.04, 0.025, 0.1]],
  soil: ['.15,.07,.05', '.3,.17,.105', '.1,.045,.05'], hill: 0.8, map: ['#1c0d12', '#a8623c'], far: ['#2a1220', '#3c1a26', '#54262c', '#ffb48a'],
  grass: { foot: [0.06, 0.035, 0.022], tip: [0.42, 0.29, 0.14], tall: 0.55, many: 0.26, patch: 0 }, rock: ['#2c1720', '#8a5440']
};
export const LAY = { friend: ['skip', 455], other: null, dens: { gnaw: 3, asp: 4, scorp: 4 }, pair: ['tide', 'storm'], side: { asp: 0, scorp: 1 }, more: { tide: 6, storm: 6, amber: 9, honey: 6, sap: 5 }, ring: ['amber', 'sap', 'honey', 'amber', 'honey'] };
export const WEAVE = '#ff9a78', CROWN = ['#e8866a', '#ffc09a', '#a84a4a', '#f0a878'];
// light, size and name height of each beast (life.js)
export const LIFE = {
  ELEMENT: { asp: [1, 0.55, 0.2], scorp: [0.72, 0.4, 1], scarab: [0.6, 0.35, 0.13], skip: [1, 0.78, 0.45] },
  SIZE: { asp: 0.95, scorp: 0.95, scarab: 1.5, skip: 0.95 }, TOP: { scarab: 5.6 }
};
// Clay dried into plates in the hollows, and sand the wind has combed on the rises. Cracks and ripples only as far as you could make them out.
export const SOIL = `float sand=smoothstep(.44,.6,fbm(vW.xz*.085+13.)); alb=mix(alb,vec3(.36,.205,.12)*(.8+.35*b),sand*.8);
  if(dist<85.){ float near=1.-smoothstep(50.,85.,dist); vec2 g=vW.xz*.62+noise(vW.xz*.5)*.5, id=floor(g), fr=fract(g); float f1=9.,f2=9.; vec2 own=id;
    for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o=vec2(float(i),float(j)), h=vec2(hash(id+o),hash(id+o+17.3)); vec2 q=o+.15+.7*h-fr; float d=dot(q,q); if(d<f1){ f2=f1; f1=d; own=id+o; } else if(d<f2) f2=d; }
    float gap=sqrt(f2)-sqrt(f1), clay=(1.-sand)*near, crack=smoothstep(.1,.03,gap)*clay; alb*=1.+(.5*hash(own+5.)-.25)*clay; alb=mix(alb,vec3(.028,.012,.02),crack*.88); alb+=vec3(.07,.04,.025)*smoothstep(.2,.11,gap)*(1.-crack)*clay; n=normalize(n+vec3(fr.x-.5,0.,fr.y-.5)*.28*clay);
    float rp=sin(vW.x*3.4+vW.z*1.5+noise(vW.xz*.45)*8.); alb*=1.+.15*rp*sand*near; n=normalize(n+vec3(.24*rp,0.,.1*rp)*sand*near); alb*=.84+.32*noise(vW.xz*8.); }`;

export function basin({ Geo, curve, rand, reseed, fur, leg, eye, strands }) {
  // a leg with a high knee and a hard foot, for beasts that wear their bones outside. from, knee, foot: x is the distance from the middle
  const shank = (g, s, from, knee, foot, r, ph, o) => {
    const P = p => V(p[0] * s, p[1], p[2]), w = u => [u * o.swing, ph, 0, 0], K = P(knee), F = P(foot), mid = K.clone().lerp(F, 0.55).add(V(0.1 * s, 0, 0));
    g.tube(curve([P(from), P(from).lerp(K, 0.55).add(V(0, r * 0.8, 0)), K], 6), [r * 1.1, r * 1.35, r * 0.75], { seg: 8, col: o.col, col2: o.top, w: u => w(u * 0.45) });
    g.ball(K, r * 0.85, { seg: 7, col: o.top, w: w(0.45) }); g.tube(curve([K, mid, F], 6), [r * 0.8, r * 0.72, r * 0.16], { seg: 7, col: o.top, col2: o.foot, w: u => w(0.45 + 0.55 * u) });
    if (o.spurs) for (let i = 1; i < 4; i++) { const p = K.clone().lerp(F, i * 0.22 + 0.05); g.tube([p, V(p.x + r * 1.5 * s, p.y + r * 0.2, p.z + r * 0.9)], [r * 0.34, 0.004], { seg: 4, col: o.top, col2: o.foot, w: w(0.45 + 0.15 * i) }); }
  };
  const NEW = {
    // a horned viper the colour of the clay, reared to strike, with a fan of ribs behind its head
    asp() {
      const g = new Geo(), d = '#4a2420', c = '#b8733c', b = '#efd0a0', E = '#ffb040'; reseed(211);
      const line = curve([V(0.25, 0.12, -2.5), V(-0.5, 0.17, -1.8), V(0.55, 0.22, -1.05), V(-0.35, 0.27, -0.35), V(0.12, 0.38, 0.12), V(0.02, 0.95, 0.24), V(0, 1.4, 0.16), V(0, 1.55, 0.5)], 38), fat = u => 0.03 + 0.24 * Math.sin(Math.min(1, u * 0.8 + 0.06) * 2.6), sway = u => [0, 0, u > 0.66 ? (u - 0.66) * 2.9 : 0, u < 0.6 ? (0.6 - u) * 1.7 : 0];
      g.tube(line, fat, { seg: 11, col: d, col2: c, w: sway });
      // blotched scales down the back, pale plates up the throat
      for (let i = 2; i < 34; i++) { const u = i / 38, p = line[i], r = fat(u), w = sway(u); g.ball(V(p.x, p.y + r * (u > 0.62 ? 0.25 : 0.74), p.z - (u > 0.62 ? r * 0.72 : 0)), [r * (i % 3 ? 0.5 : 0.85), r * 0.34, r * 0.72], { seg: 6, col: i % 3 ? '#8a4c2c' : '#331820', col2: i % 3 ? '#e0a060' : '#6a3830', w }); if (u > 0.63) g.ball(V(p.x, p.y, p.z + r * 0.68), [r * 0.66, r * 0.42, r * 0.4], { seg: 7, col: '#c89a68', col2: b, w }); }
      pairs(s => {
        g.sheet(V(0, 0.95, 0.12), [V(0.16 * s, 1.52, 0.18), V(0.5 * s, 1.55, 0.06), V(0.66 * s, 1.25, 0.02), V(0.55 * s, 0.9, 0.06), V(0.2 * s, 0.62, 0.14)], { col: '#7a3c28', col2: '#e89a4a', w: [0, 0, 0.5, 0] }); for (let i = 0; i < 4; i++) g.tube(curve([V(0.08 * s, 1.32 - i * 0.16, 0.18), V(0.36 * s, 1.42 - i * 0.18, 0.12), V((0.6 - Math.abs(i - 1.2) * 0.06) * s, 1.46 - i * 0.19, 0.06)], 4), [0.035, 0.025, 0.006], { seg: 4, col: d, col2: E, glow: 0.1, w: [0, 0, 0.5, 0] });
        g.tube(curve([V(0.13 * s, 1.72, 0.56), V(0.2 * s, 1.95, 0.5), V(0.24 * s, 2.12, 0.34)], 4), [0.055, 0.035, 0.004], { seg: 5, col: d, col2: b, w: HEAD }); g.tube(curve([V(0.075 * s, 1.5, 0.93), V(0.08 * s, 1.36, 0.95), V(0.07 * s, 1.24, 0.86)], 4), [0.028, 0.02, 0.002], { seg: 4, col: '#fff4d8', w: HEAD });
      });
      g.ball(V(0, 1.62, 0.52), [0.25, 0.17, 0.3], { seg: 11, col: c, col2: '#d89a58', w: HEAD }); g.tube(curve([V(0, 1.62, 0.6), V(0, 1.59, 0.85), V(0, 1.53, 1.06)], 5), [0.2, 0.17, 0.07], { seg: 9, col: '#d89a58', col2: b, w: HEAD }); g.tube(curve([V(0, 1.5, 0.52), V(0, 1.37, 0.74), V(0, 1.33, 0.9)], 4), [0.14, 0.11, 0.05], { seg: 8, col: c, col2: b, w: HEAD }); g.ball(V(0, 1.45, 0.72), [0.1, 0.05, 0.16], { seg: 7, col: '#8a1c2c', glow: 0.12, w: HEAD });
      pairs(s => g.tube([V(0, 1.42, 0.86), V(0.01 * s, 1.41, 1.1), V(0.06 * s, 1.43, 1.24)], [0.014, 0.011, 0.003], { seg: 3, col: '#ff5a4a', w: HEAD })); eye(g, 0.17, 1.68, 0.76, 0.05, '#ffd23a', d); return g;
    },
    // lightning struck the sand and something climbed out of the glass
    scorp() {
      const g = new Geo(), d = '#1c1430', c = '#4a3470', E = '#c890ff', L = { col: d, top: '#6a4c98', foot: '#e8d0ff', swing: 0.7 }; reseed(212);
      const back = curve([V(0, 0.42, -1.05), V(0, 0.56, -0.5), V(0, 0.6, 0.1), V(0, 0.5, 0.62)], 12), fat = u => 0.2 + 0.25 * Math.sin(Math.min(1, u * 0.85 + 0.15) * 2.7); g.tube(back, fat, { seg: 12, col: d, col2: c, flat: 1.25 });
      for (let i = 0; i < 7; i++) { const u = 0.1 + i * 0.125, p = back[Math.round(u * 12)], r = fat(u); g.ball(V(0, p.y + r * 0.34, p.z), [r * 1.32, r * 0.78, 0.13], { seg: 11, col: i % 2 ? '#2c1f4c' : c, col2: i % 2 ? '#6a4c98' : '#9c7ac8' }); g.crystal(V(0, p.y + r * 0.95, p.z), V(0, 1, -0.9), 0.2 + 0.1 * (i % 2), 0.075, { col: i % 2 ? E : '#7a5ab0', glow: i % 2 ? 0.3 : 0.04, sides: 4 }); }
      g.ball(V(0, 0.52, 0.66), [0.38, 0.2, 0.28], { seg: 10, col: c, col2: '#8a68b8', w: HEAD }); pairs(s => { g.tube([V(0.08 * s, 0.44, 0.88), V(0.07 * s, 0.4, 1.06)], [0.055, 0.01], { seg: 5, col: '#8a68b8', col2: '#f0e0ff', w: HEAD });
        for (let i = 0; i < 4; i++) shank(g, s, [0.3, 0.46, 0.35 - i * 0.3], [0.86 + 0.06 * (i % 2), 0.78, 0.55 - i * 0.44], [1.24, 0, 0.74 - i * 0.58], 0.075, (i + (s > 0 ? 0 : 1)) % 2 * Math.PI + i * 0.4, L);
        // claws like split geodes
        g.tube(curve([V(0.32 * s, 0.5, 0.6), V(0.78 * s, 0.68, 0.82), V(0.68 * s, 0.6, 1.26)], 7), [0.1, 0.12, 0.09], { seg: 8, col: d, col2: '#6a4c98', w: [0, 0, 0.8, 0] }); g.ball(V(0.64 * s, 0.6, 1.42), [0.2, 0.17, 0.27], { seg: 10, col: c, col2: '#9c7ac8', bump: 0.1, w: HEAD });
        for (const q of [1, -1]) { const claw = curve([V((0.64 + 0.1 * q) * s, 0.6, 1.58), V((0.64 + 0.2 * q) * s, 0.62, 1.84), V((0.64 + 0.03 * q) * s, 0.58, 2.08)], 6); g.tube(claw, [0.11, 0.085, 0.006], { seg: 6, col: '#6a4c98', col2: '#e8d0ff', w: HEAD }); } g.ball(V(0.64 * s, 0.6, 1.62), [0.09, 0.07, 0.1], { seg: 7, col: E, glow: 0.7, w: HEAD }); });
      const tail = curve([V(0, 0.5, -1), V(0, 0.62, -1.65), V(0, 1.35, -1.95), V(0, 2.05, -1.5), V(0, 2.15, -0.8)], 14), tw = u => [0, 0, 0.5 * u, 0.5 * u]; g.tube(tail, u => 0.15 - 0.06 * u, { seg: 8, col: d, col2: c, w: tw }); for (let i = 1; i < 14; i += 2) { const p = tail[i]; g.ball(p, 0.2 - 0.006 * i, { seg: 8, col: c, col2: '#8a68b8', bump: 0.08, w: tw(i / 14) }); }
      g.ball(V(0, 2.12, -0.62), [0.17, 0.2, 0.24], { seg: 10, col: '#7a4ac8', col2: E, glow: 0.55, w: tw(1) }); g.tube(curve([V(0, 2.12, -0.45), V(0, 2.02, -0.18), V(0, 1.78, -0.02)], 5), [0.1, 0.06, 0.004], { seg: 6, col: E, col2: '#fff0ff', glow: 0.7, w: tw(1) });
      eye(g, 0.12, 0.68, 0.84, 0.045, '#f0c8ff', d); return g;
    },
    // The Dust Scarab. Fog still settles on her back, and she still carries it
    scarab() {
      const g = new Geo(), d = '#24140f', c = '#7a4526', t = '#c88a4a', E = '#ffb04a', L = { col: '#3a2018', top: '#9a6034', foot: '#1c100e', swing: 1.15, spurs: true }; reseed(213);
      // the pale jointed belly, only seen when she is on her back
      const under = curve([V(0, 1.02, -1.95), V(0, 0.95, -1.1), V(0, 0.93, -0.2), V(0, 1, 0.9)], 12); g.tube(under, u => 0.35 + 0.42 * Math.sin(Math.min(1, u + 0.1) * 2.7), { seg: 14, flat: 1.35, col: '#8a5a3a', col2: '#c89a6a' }); for (let i = 0; i < 7; i++) { const z = -1.65 + i * 0.36, r = 0.9 - Math.abs(i - 3.2) * 0.1; g.ball(V(0, 0.33, z), [r * 0.86, 0.2, 0.19], { seg: 11, col: '#f4dcae', col2: '#d8aa72' }); if (i < 6) g.ball(V(0, 0.3, z + 0.18), [r * 0.6, 0.14, 0.045], { seg: 9, col: E, glow: 0.5 }); }
      // wing cases, combed by the wind, with old light in the seams
      const skin = (a, u, k = 1) => { const z = -2.15 + u * 2.55, r = Math.sin(Math.min(1, 0.14 + u * 0.92) * 2.5) ** 0.7; return V(Math.sin(a) * 1.36 * r * k, 1.02 + Math.cos(a) * 1.12 * r * k, z); };
      pairs(s => {
        const R = Geo.lite ? 8 : 16, N = Geo.lite ? 7 : 14, rows = [], A = new THREE.Color(d), B = new THREE.Color(c); for (let i = 0; i <= R; i++) { const row = []; for (let j = 0; j <= N; j++) { const a = 0.03 + 1.72 * j / N, p = skin(a * s, i / R), q = 0.35 + 0.65 * Math.max(0, Math.cos(a)); row.push(g.vert(p.x, p.y, p.z, {}, [A.r + (B.r - A.r) * q, A.g + (B.g - A.g) * q, A.b + (B.b - A.b) * q])); } rows.push(row); }
        for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) { const [a, b, e, f] = [rows[i][j], rows[i][j + 1], rows[i + 1][j], rows[i + 1][j + 1]]; s > 0 ? g.i.push(a, e, b, b, e, f) : g.i.push(a, b, e, b, f, e); }
        for (let i = 0; i < 6; i++) { const a = (0.07 + i * 0.27) * s, pts = curve([0.06, 0.25, 0.5, 0.75, 0.97].map(u => skin(a, u, 1.015)), 12); g.tube(pts, u => (i ? 0.05 : 0.075) * Math.sin(0.25 + u * 2.6), { seg: 5, col: i % 2 ? '#a86a38' : '#4a281a', col2: i % 2 ? t : '#8a5430' }); if (i < 5) g.tube(curve([0.12, 0.35, 0.6, 0.86].map(u => skin(a + 0.135 * s, u, 0.995)), 10), u => 0.028 * Math.sin(0.2 + u * 2.7), { seg: 4, col: E, glow: 0.45 }); }
        for (let i = 0; i < 26; i++) { const p = skin(rand(0.1, 1.45) * s, rand(0.1, 0.92), 1.03), r = rand(0.035, 0.085); g.ball(p, [r, r * 0.8, r], { seg: 6, col: '#6ac0e0', col2: '#dcf8ff', glow: 0.3 }); } // dew
        fur(g, curve([V(1.05 * s, 0.85, 0.5), V(1.22 * s, 0.8, -0.5), V(0.9 * s, 0.85, -1.6)], 8), () => 0.1, 90, { col: '#5a3420', tip: '#e8b878', len: 0.34, arc: 3, lift: 0.7 });
        [[1.02, 0.85, 1.05, 1.95, 1.5, 1.75, 2.15, 0, 2.3], [1.15, 0.8, 0.05, 2.25, 1.5, 0.25, 2.65, 0, 0.35], [1.05, 0.82, -0.95, 2.05, 1.55, -1.45, 2.4, 0, -2.2]].forEach(([a, b, z, kx, ky, kz, fx, fy, fz], i) => shank(g, s, [a, b, z], [kx, ky, kz], [fx, fy, fz], i ? 0.2 : 0.24, (i + (s > 0 ? 0 : 1)) % 2 * Math.PI, L));
      });
      // shield, brow and the shovel she buries wells with
      g.ball(V(0, 1.18, 0.95), [1.2, 0.86, 0.72], { seg: 17, col: '#33190f', col2: '#9a5c30', bump: 0.05 }); for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.3; g.ball(V(Math.sin(a) * 1.12, 1.2 + Math.cos(a) * 0.74, 0.62), [0.13, 0.09, 0.16], { seg: 7, col: '#5a3018', col2: t }); }
      g.tube(curve([V(0, 0.95, 1.3), V(0, 0.95, 1.7), V(0, 0.82, 2.05)], 6), [0.62, 0.55, 0.42], { seg: 12, flat: 0.66, col: '#4a2616', col2: '#8a5430', w: HEAD });
      for (let i = 0; i < 7; i++) { const a = -0.95 + i * 0.317, r = 0.62; g.tube([V(Math.sin(a) * r * 0.8, 0.72, 1.85 + Math.cos(a) * 0.25), V(Math.sin(a) * r * 1.25, 0.55, 1.95 + Math.cos(a) * r * 0.75), V(Math.sin(a) * r * 1.4, 0.62, 2.05 + Math.cos(a) * r * 1.05)], [0.17, 0.13, 0.02], { seg: 6, flat: 0.7, col: '#6a3c20', col2: '#e8b878', w: HEAD }); }
      const horn = curve([V(0, 1.2, 1.75), V(0, 1.75, 2.35), V(0, 2.55, 2.45), V(0, 3.2, 1.95)], 12); g.tube(horn, [0.32, 0.25, 0.17, 0.02], { seg: 9, col: '#3a1e12', col2: E, ridge: 0.1, glow: 0.05, w: HEAD }); pairs(s => { g.tube(curve([horn[8], horn[8].clone().add(V(0.3 * s, 0.35, 0.05)), horn[8].clone().add(V(0.42 * s, 0.8, -0.25))], 5), [0.12, 0.08, 0.005], { seg: 6, col: '#5a3018', col2: E, glow: 0.12, w: HEAD });
        g.tube(curve([V(0.6 * s, 1.55, 1.25), V(0.85 * s, 1.95, 1.7), V(0.7 * s, 2.3, 2.1)], 6), [0.19, 0.13, 0.01], { seg: 7, col: '#3a1e12', col2: t, w: HEAD }); g.tube(curve([V(0.4 * s, 1, 1.95), V(0.85 * s, 1.25, 2.4), V(1.25 * s, 1.1, 2.6)], 6), [0.035, 0.025, 0.02], { seg: 4, col: t, w: HEAD }); for (let i = -1; i < 2; i++) g.sheet(V(1.22 * s, 1.1, 2.58), [V((1.4 + i * 0.05) * s, 1.32 - i * 0.05, 2.7 + i * 0.12), V((1.52 + i * 0.04) * s, 1.18, 2.72 + i * 0.14), V((1.42 + i * 0.03) * s, 1.04, 2.68 + i * 0.12)], { col: t, col2: E, glow: 0.2, w: HEAD }); });
      eye(g, 0.46, 1.12, 1.92, 0.12, '#ffd86a', '#24140f'); return g;
    },
    // Dustskip: mostly ears. Path and stage: what crystals have made of it
    skip(path, stage) {
      const g = new Geo(), P = { tide: ['#2c5a78', '#5fa0b8', '#d8f4f8', '#4ae0ff'], storm: ['#46346e', '#8a70b8', '#ece0ff', '#d0a0ff'] }[path] || ['#a06a3c', '#d8a468', '#fbe8c4', '#ffc870'], [d, c, b, E] = P, k = stage; reseed(215);
      const body = curve([V(0, 0.72, -0.5), V(0, 0.82, -0.12), V(0, 0.98, 0.24)], 8), fat = u => 0.24 + 0.14 * Math.sin(u * 2.9); g.tube(body, fat, { seg: 11, col: c, col2: c }); fur(g, body, fat, 260, { col: d, tip: b, len: 0.17, arc: 2.5, lift: 0.3 }); g.ball(V(0, 0.72, 0.08), [0.26, 0.24, 0.36], { seg: 9, col: b });
      g.ball(V(0, 1.24, 0.44), [0.27, 0.26, 0.29], { seg: 11, col: c, col2: c, w: HEAD }); g.tube(curve([V(0, 1.2, 0.56), V(0, 1.15, 0.74), V(0, 1.12, 0.86)], 4), [0.17, 0.11, 0.05], { seg: 8, col: c, col2: b, w: HEAD }); g.ball(V(0, 1.14, 0.88), [0.04, 0.033, 0.03], { seg: 6, col: '#24121a', w: HEAD }); fur(g, curve([V(0, 1.22, 0.24), V(0, 1.27, 0.46), V(0, 1.2, 0.62)], 5), () => 0.24, 110, { col: d, tip: b, len: 0.12, arc: 2.4, lift: 0.3, w: HEAD });
      const big = 1 + 0.12 * k; pairs(s => {
        g.sheet(V(0.13 * s, 1.4, 0.38), [V(0.1 * s, 1.75 * big, 0.36), V(0.3 * s, 2.25 * big, 0.2), V(0.52 * s, 2.3 * big, 0.1), V(0.56 * s, 1.9 * big, 0.14), V(0.32 * s, 1.44, 0.32)], { col: '#c87a6a', col2: c, w: HEAD }); g.tube(curve([V(0.14 * s, 1.42, 0.33), V(0.16 * s, 1.85 * big, 0.28), V(0.44 * s, 2.36 * big, 0.1)], 6), [0.055, 0.04, 0.012], { seg: 5, col: d, col2: k ? E : b, glow: k ? 0.25 : 0, w: HEAD });
        for (let i = 0; i < 3; i++) g.tube([V(0.07 * s, 1.14, 0.82), V(0.44 * s, 1.2 - i * 0.09, 0.92)], [0.009, 0.002], { seg: 3, col: b, w: HEAD });
        // long springs behind, small hands in front
        const w = u => [0.7 * u, s > 0 ? 0 : 0.5, 0, 0], l = k > 1 ? 1.15 : 1; g.ball(V(0.24 * s, 0.68, -0.28), [0.17, 0.26, 0.28], { seg: 9, col: c, col2: c }); g.tube(curve([V(0.26 * s, 0.6, -0.2), V(0.3 * s, 0.44, 0.08), V(0.31 * s, 0.24, -0.38 * l), V(0.3 * s, 0.05, -0.02)], 8), [0.13, 0.085, 0.05, 0.05], { seg: 7, col: c, col2: b, w }); g.ball(V(0.3 * s, 0.05, 0.16), [0.075, 0.05, 0.24], { seg: 7, col: b, w: w(1) });
        g.tube(curve([V(0.17 * s, 0.86, 0.28), V(0.2 * s, 0.7, 0.42), V(0.13 * s, 0.7, 0.54)], 4), [0.055, 0.04, 0.035], { seg: 5, col: c, col2: b, w: [0.12, Math.PI, 0, 0] });
      });
      const tail = curve([V(0, 0.72, -0.62), V(0, 0.55, -1.1), V(0, 0.85, -1.6), V(0, 1.45, -1.75)], 10); g.tube(tail, [0.07, 0.045, 0.035, 0.03], { seg: 6, col: c, col2: b, w: u => [0, 0, 0, u] }); fur(g, tail.slice(-4), () => 0.05, 70, { col: '#2a1a28', tip: k ? E : b, len: 0.3, arc: 3.1, lift: 0.8, w: [0, 0, 0, 1] });
      if (path === 'tide') { for (let i = 0; i < 6 + 4 * k; i++) { const u = i / (5 + 4 * k), a = (i % 3 - 1) * 0.7; g.ball(V(Math.sin(a) * 0.36, 0.95 + 0.28 * u + Math.cos(a) * 0.12, -0.5 + 0.85 * u), 0.05 + 0.02 * (i % 3), { seg: 6, col: '#a8f0ff', glow: 0.6 }); } if (k > 1) { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; g.ball(V(Math.cos(a) * 0.42, 1.62 + 0.05 * Math.sin(a * 3), 0.1 + Math.sin(a) * 0.36), [0.2, 0.13, 0.17], { seg: 7, col: '#4a88a8', col2: '#cdeef8', bump: 0.2, w: HEAD }); } strands(g, 12, i => { const a = i / 12 * TAU; return [V(Math.cos(a) * 0.46, 1.56, 0.1 + Math.sin(a) * 0.4), HEAD]; }, { len: [0.2, 0.5], r: 0.02, col: E, tip: '#e8fcff', w: HEAD }); } }
      if (path === 'storm') { for (let i = 0; i < 5 + 4 * k; i++) { const u = i / (4 + 4 * k), x = (i % 3 - 1) * 0.13; g.tube([V(x, 1.02 + 0.2 * u, -0.5 + 0.7 * u), V(x * 1.8, 1.32 + 0.2 * u + 0.1 * k, -0.66 + 0.62 * u), V(x * 1.4, 1.42 + 0.2 * u + 0.18 * k, -0.6 + 0.55 * u), V(x * 2.6, 1.62 + 0.2 * u + 0.26 * k, -0.85 + 0.55 * u)], [0.05, 0.035, 0.03, 0.003], { seg: 4, col: d, col2: E, glow: 0.35 }); } if (k > 1) pairs(s => { const m = curve([V(0.1 * s, 1.46, 0.5), V(0.3 * s, 1.9, 0.72), V(0.2 * s, 2.25, 0.85), V(0.45 * s, 2.75, 0.75)], 8); g.tube(m, [0.055, 0.04, 0.004], { seg: 5, col: '#5a4488', col2: E, glow: 0.4, w: HEAD }); g.tube([m[4], m[4].clone().add(V(0.3 * s, 0.25, 0.15))], [0.035, 0.003], { seg: 4, col: E, glow: 0.4, w: HEAD }); }); }
      pairs(s => { g.ball(V(0.19 * s, 1.29, 0.6), [0.085, 0.095, 0.085], { seg: 9, col: '#1a0e14', w: HEAD }); g.ball(V(0.215 * s, 1.31, 0.645), [0.05, 0.055, 0.045], { seg: 7, col: path ? E : '#ffc860', glow: 1.3, w: HEAD }); }); return g;
    }
  };

  // ---------- the wood: what can live on fog and patience ----------
  const WOOD = (g, k, leaf, far) => {
    if (k === 0) { // a bottle tree, swollen with rain from years ago, under a small tousled crown
      const cols = ['#7a8a5a', '#a8a868', '#4a5a48', '#c89a6a'], bark = { seg: far ? 7 : 14, col: '#4a2a30', col2: '#a8705a', ridge: 0.05, ribs: 9, twist: 1.2, bump: 0.06 }, line = curve([V(0, -0.4, 0), V(0.05, 1.4, 0), V(-0.05, 3.1, 0.05), V(0.1, 4.5, 0)], far ? 6 : 13); g.tube(line, u => 0.28 + 0.82 * Math.sin(Math.min(1, u * 0.92 + 0.2) * 2.75) ** 1.5, bark);
      if (!far) for (let i = 0; i < 6; i++) { const pts = [], y = 0.7 + i * 0.45, r = 0.29 + 0.82 * Math.sin(Math.min(1, (y + 0.4) / 4.9 * 0.92 + 0.2) * 2.75) ** 1.5; for (let j = 0; j <= 14; j++) { const a = j / 14 * TAU; pts.push(V(Math.cos(a) * r * 1.01, y + 0.04 * Math.sin(a * 3 + i), Math.sin(a) * r * 1.01)); } g.tube(pts, () => 0.03, { seg: 4, col: '#3a2028' }); }
      for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.5, c = Math.cos(a), s = Math.sin(a), l = rand(1.5, 2.3); g.tube(curve([V(c * 0.6, 0.35, s * 0.6), V(c * 1.15, 0.12, s * 1.15), V(c * l, -0.3, s * l)], far ? 3 : 5), [0.28, 0.18, 0.05], { ...bark, seg: far ? 4 : 6 }); }
      const n = far ? 6 : 8; for (let i = 0; i < n; i++) { const a = i * 2.4, l = rand(0.8, 1.5), e = V(0.1 + Math.cos(a) * l, 4.9 + rand(0, 0.9), Math.sin(a) * l); g.tube(curve([V(0.08, 4.2, 0), V(0.1 + Math.cos(a) * l * 0.6, 4.65, Math.sin(a) * l * 0.6), e], far ? 2 : 5), [0.2, 0.1, 0.03], { ...bark, seg: far ? 4 : 6 }); const r = rand(0.5, 0.75); g.ball(e, [r * 0.8, r * 0.4, r * 0.8], { seg: 6, col: '#1c1418', col2: cols[2], bump: 0.25, w: [0.5, 0, 0, 0] }); g.leaves(e, [r * 1.1, r * 0.6, r * 1.1], Math.round(leaf / n * 0.6), far ? 0.4 : 0.26, cols, { wind: 0.8 }); }
      return;
    }
    if (k === 1) { // an umbrella thorn: every leaf at one height, so the shade is worth having
      const cols = ['#8a7a3a', '#b89a4a', '#56502e', '#6a7a44'], bark = { seg: far ? 6 : 10, col: '#24141c', col2: '#6a4238', ridge: 0.2, ribs: 5, twist: 5, bump: 0.1 }, top = 4.5; g.tube(curve([V(0, -0.4, 0), V(0.3, 1, 0.05), V(-0.1, 2, 0), V(0.15, 2.9, 0)], far ? 5 : 10), u => 0.36 * (1 - 0.35 * u) + 0.2 * (1 - u) ** 5, bark);
      const n = far ? 6 : 9; for (let i = 0; i < n; i++) { const a = i * 2.4, l = i ? rand(1.4, 2.7) : 0.3, c = Math.cos(a), s = Math.sin(a), e = V(0.15 + c * l, top + rand(-0.12, 0.22), s * l), r = rand(0.85, 1.15); g.tube(curve([V(0.1, 2.6, 0), V(c * l * 0.4, 3.35, s * l * 0.4), V(c * l * 0.85, 4.05, s * l * 0.85), e], far ? 3 : 6), [0.2, 0.12, 0.07, 0.03], { ...bark, seg: far ? 4 : 6 }); g.ball(e, [r * 1.15, r * 0.16, r * 1.15], { seg: 7, col: '#1a1014', col2: cols[2], bump: 0.25, w: [0.5, 0, 0, 0] }); g.leaves(V(e.x, e.y + 0.08, e.z), [r * 1.3, r * 0.22, r * 1.3], Math.round(leaf / n), far ? 0.42 : 0.26, cols, { wind: 0.7 }); if (!far) for (let j = 0; j < 4; j++) g.tube([V(c * l * (0.4 + j * 0.13), 3.4 + j * 0.2, s * l * (0.4 + j * 0.13)), V(c * l * (0.4 + j * 0.13) - s * 0.26 * (j % 2 ? 1 : -1), 3.55 + j * 0.2, s * l * (0.4 + j * 0.13) + c * 0.26 * (j % 2 ? 1 : -1))], [0.025, 0.002], { seg: 3, col: '#d8c0a0' }); }
      return;
    }
    // ribbed columns, a family of them, each with a cap of shut flowers
    for (const [x, z, h, r] of [[0, 0, 5.6, 0.46], [0.95, 0.4, 3.4, 0.34], [-0.7, 0.75, 2.3, 0.3]]) {
      const col = (pts, R, w) => { g.tube(curve(pts, far ? 4 : 9), u => R * (0.86 + 0.14 * Math.sin(u * 9)) * (u > 0.93 ? 0.6 : 1), { seg: far ? 8 : 18, col: '#24382e', col2: '#6a8258', ridge: 0.13, ribs: far ? 4 : 9, w }); const e = pts[pts.length - 1]; for (let i = 0; i < (far ? 3 : 7); i++) { const a = i * TAU / (far ? 3 : 7); g.tube([V(e.x + Math.cos(a) * R * 0.4, e.y - 0.05, e.z + Math.sin(a) * R * 0.4), V(e.x + Math.cos(a) * R * 0.75, e.y + 0.2, e.z + Math.sin(a) * R * 0.75)], [0.1, 0.02], { seg: far ? 3 : 5, col: '#8a3a4a', col2: '#e08a7a' }); } if (!far) for (let i = 0; i < 13; i++) { const u = rand(0.05, 0.95), a = Math.round(rand(0, 9)) / 9 * TAU, p = pts[0].clone().lerp(e, u); g.tube([V(p.x + Math.cos(a) * R * 1.02, p.y, p.z + Math.sin(a) * R * 1.02), V(p.x + Math.cos(a) * R * 1.45, p.y + 0.1, p.z + Math.sin(a) * R * 1.45)], [0.016, 0.002], { seg: 3, col: '#f0dcb8' }); } };
      col([V(x, -0.4, z), V(x + 0.05, h * 0.5, z), V(x, h, z)], r); if (h > 3) for (const [a, y, l] of [[0.6, 0.45, 1.5], [3.5, 0.58, 1.1]]) { const c = Math.cos(a), s = Math.sin(a), Y = h * y; col([V(x + c * r * 0.6, Y, z + s * r * 0.6), V(x + c * 0.95, Y + 0.1, z + s * 0.95), V(x + c * 1.1, Y + 0.6, z + s * 1.1), V(x + c * 1.08, Y + 0.6 + l, z + s * 1.08)], r * 0.66); }
    }
  };

  // ---------- what lies on the ground, dull enough that nobody tries to gather it ----------
  const FLOOR = tools => {
    reseed(216); const { tuft, stones, PILE } = tools, ribs = new Geo(), shells = new Geo(), bank = new Geo(), aloe = new Geo(), B = '#6a5044', B2 = '#c0a488';
    ribs.tube(curve([V(0, 0.05, -1.3), V(0.05, 0.16, 0), V(0, 0.08, 1.2)], 7), [0.1, 0.13, 0.06], { seg: 6, col: B, col2: B2, bump: 0.2 }); for (let i = 0; i < 6; i++) pairs(s => { const z = -0.95 + i * 0.36, r = 0.72 - Math.abs(i - 2.2) * 0.1; if ((i * 7 + (s > 0 ? 1 : 0)) % 5) ribs.tube(curve([V(0.05 * s, 0.14, z), V(r * s, 0.35 + r * 0.45, z + 0.05), V(r * 1.05 * s, 0.75 * r + 0.3, z + 0.1), V(r * 0.55 * s, r * 1.25 + 0.1, z + 0.12)], 6), [0.06, 0.055, 0.015], { seg: 5, col: B, col2: B2 }); });
    for (const [x, z, r, a] of [[0, 0, 0.32, 0], [0.55, 0.25, 0.2, 2]]) { const pts = []; for (let i = 0; i <= 16; i++) { const u = i / 16, t = a + u * 11, q = r * (0.12 + 0.88 * u); pts.push(V(x + Math.cos(t) * q, 0.05 + r * 0.55 * (1 - u) + r * 0.2, z + Math.sin(t) * q)); } shells.tube(pts, u => r * (0.1 + 0.34 * u), { seg: 7, col: '#8a6a5a', col2: '#c89a7a' }); }
    bank.ball(V(0, -0.1, 0), [2, 0.36, 0.8], { seg: 13, col: '#7a452c', col2: '#c48a58', bump: 0.08 }); bank.ball(V(1.2, -0.12, 0.45), [1.3, 0.26, 0.5], { seg: 10, col: '#7a452c', col2: '#b87e50', bump: 0.08 });
    for (let i = 0; i < 13; i++) { const a = i * 2.4, r = 0.32 + 0.02 * i, c = Math.cos(a), s = Math.sin(a), h = 0.62 - i * 0.03; aloe.tube(curve([V(0, 0, 0), V(c * r * 0.7, h * 0.55, s * r * 0.7), V(c * r * 1.35, h, s * r * 1.35)], 4), [0.08, 0.075, 0.004], { seg: 5, flat: 0.45, col: '#2f4238', col2: i % 3 ? '#7f8a62' : '#a8685a' }); }
    return [[tuft(17, 0.65, 0.3, 0.024, '#3a2018', '#c89a5a'), 220, 0.7, 1.5], [bank, 75, 0.7, 1.9], [aloe, 80, 0.7, 1.5], [ribs, 14, 0.8, 1.9], [shells, 34, 0.7, 1.3], [stones(PILE, '#2c1720', '#94583e', ['#8a5236', '#d09a68']), 60, 0.5, 1.6]];
  };
  return { NEW, WOOD, FLOOR };
}

// ---------- pieces world.js and grove.js place ----------
// small and dull underfoot: a knot of dry roots
export const underfoot = (g, curve) => { for (let i = 0; i < 6; i++) { const a = i * 1.047, c = Math.cos(a), s = Math.sin(a); g.tube(curve([V(0, -0.05, 0), V(c * 0.2, 0.3, s * 0.2), V(c * 0.12 - s * 0.14, 0.42, s * 0.12 + c * 0.14)], 4), [0.028, 0.02, 0.003], { seg: 4, col: '#4a2c24', col2: '#a87a54' }); } return g; };
// a well: a ring of old laid stones around a dark shaft. Its water is a piece of its own, so it can sink and rise
export const well = (g, rand) => {
  for (let r = 0; r < 2; r++) for (let i = 0; i < 11; i++) { const a = (i + r * 0.5) / 11 * TAU, R = 1.38 + r * 0.1; if (r && i % 4 === 3) continue; g.ball(V(Math.cos(a) * R, 0.12 + r * 0.32, Math.sin(a) * R), [rand(0.3, 0.38), 0.2, rand(0.26, 0.34)], { seg: 7, col: '#4a2a2c', col2: r ? '#c08a66' : '#8a5a48', bump: 0.22 }); }
  g.ball(V(0, -0.02, 0), [1.24, 0.06, 1.24], { seg: 16, col: '#160a10', col2: '#24121a' }); return g;
};
export const water = g => g.ball(V(0, 0, 0), [1.16, 0.09, 1.16], { seg: 18, col: '#2f9fd0', glow: 0.42 });
// what you see of her while she is under: a wave of sand with broken clay riding on it. It faces +z
export const dune = (g, { curve, rand }) => {
  g.tube(curve([V(0, -0.5, 2.2), V(0, -0.1, 1.3), V(0, 0.1, 0.1), V(0, -0.25, -2.4), V(0, -0.6, -4.6)], 16), u => 0.25 + 1.05 * Math.sin(Math.min(1, u * 0.72 + 0.2) * 2.8), { seg: 16, flat: 1.5, col: '#d89a60', col2: '#7a4630', bump: 0.07 });
  for (let i = 0; i < 20; i++) { const a = rand(-1.2, 1.2), z = rand(-0.8, 1.9); g.crystal(V(Math.sin(a) * 1.45, 0.25 + Math.cos(a) * 0.75 - Math.max(0, z - 0.8) * 0.5, z), V(Math.sin(a), 0.8, 0.9), rand(0.35, 0.8), rand(0.16, 0.34), { col: i % 2 ? '#5a2e22' : '#b0704a', sides: 4 }); }
  return g;
};
// tables of rock on the skyline, and once, the tree that drank its springs dry: hollow, and taller than all of them
export function skyline(far, x, z, h, i, L, { curve, rand }) {
  const w = rand(20, 34), y = h * 1.35; far.tube([V(x, -8, z), V(x, y * 0.45, z), V(x, y * 0.5, z), V(x, y * 0.95, z), V(x, y, z)], [w * 1.25, w * 0.98, w * 0.8, w * 0.74, w * 0.7], { seg: 9, col: L.far[0], col2: L.far[2], bump: 0.09 }); if (i % 3 === 0) far.tube([V(x + w * 1.3, -6, z), V(x + w * 1.3, y * 0.7, z), V(x + w * 1.3, y * 0.74, z)], [w * 0.3, w * 0.22, w * 0.2], { seg: 7, col: L.far[0], col2: L.far[1], bump: 0.12 });
  if (i) return; const X = -70, Z = -178, bark = { seg: 11, col: '#1c0c1a', col2: '#3a1a28', ridge: 0.2, ribs: 6, twist: 2 }; far.tube(curve([V(X, -10, Z), V(X + 4, 30, Z), V(X - 3, 66, Z), V(X + 2, 92, Z)], 14), u => 13 * (1 - 0.55 * u) + 16 * (1 - u) ** 5, bark);
  for (let k = 0; k < 9; k++) { const a = k * 2.4, l = rand(26, 44), Y = 62 + k * 4, c = Math.cos(a), s = Math.sin(a) * 0.5; far.tube(curve([V(X, Y, Z), V(X + c * l * 0.5, Y + 10, Z + s * l * 0.5), V(X + c * l, Y + 14 + rand(0, 16), Z + s * l)], 6), [4.6, 2.4, 0.3], { ...bark, seg: 6 }); far.tube([V(X + c * l * 0.5, Y + 10, Z + s * l * 0.5), V(X + c * l * 0.75 - s * 9, Y + 26, Z + s * l + c * 5)], [1.8, 0.2], { ...bark, seg: 5 }); }
  far.ball(V(X + 1.5, 24, Z + 12), [3.4, 11, 3], { seg: 10, col: '#ff9a6a', glow: 0.14 }); // the hollow, with the dusk showing through
}
// what the Dust Scarab leaves you: her wing cases, grown round the foot of your trunk like a collar, dew still on them
export function trophy(g, curve) {
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const a = s * (0.55 + i * 0.72), c = Math.sin(a), k = Math.cos(a), r = 1.75 - i * 0.05, h = 2.5 - i * 0.45; g.tube(curve([V(c * r * 1.25, 0.05, k * r * 1.25), V(c * r * 1.05, h * 0.45, k * r * 1.05), V(c * r * 0.92, h, k * r * 0.92)], 9), u => 0.62 * Math.sin(0.35 + u * 2.65), { seg: 10, flat: 0.34, col: '#3a1e12', col2: '#a86a38', ridge: 0.08, ribs: 7 }); g.tube(curve([V(c * r * 1.42, 0.3, k * r * 1.42), V(c * r * 1.24, h * 0.5, k * r * 1.24), V(c * r * 1.05, h * 0.92, k * r * 1.05)], 7), [0.03, 0.045, 0.01], { seg: 5, col: '#ffb04a', glow: 0.5 }); for (let j = 0; j < 4; j++) g.ball(V(c * r * (1.36 - j * 0.08) + k * 0.2 * (j % 2 ? 1 : -1), h * (0.3 + j * 0.16), k * r * (1.36 - j * 0.08) - c * 0.2 * (j % 2 ? 1 : -1)), 0.06, { seg: 6, col: '#dcf8ff', glow: 0.4 }); }
}
