// The Underdark Garden: how the sixth zone looks. Its colours and layout, its beasts and the Blind Queen, Wicknewt, its mushrooms, lantern caps and cave roof.
// How it plays is in rules/under.js. Made with the same tools as growth.js, and every model has a light version (Geo.lite) there too.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), HEAD = [0, 0, 1, 0], pairs = f => { f(1); f(-1); }, TAU = Math.PI * 2;

// ---------- the place ----------
export const PLACE = { // ink and orchid: a cavern lit only by what grows in it
  amb: [[0.016, 0.02, 0.045], [0.1, 0.115, 0.21]], moon: [0.42, 0.42, 0.62], disc: [0, 0, 0], mist: [[0.002, 0.002, 0.007], [0.012, 0.008, 0.028]], rim: [0.95, 0.45, 0.85], fog: [[0.004, 0.003, 0.012], [0.014, 0.007, 0.03]], tint: [1, 0.98, 1.08],
  sky: [[0.12, 0.04, 0.15], [0.036, 0.024, 0.075], [0.012, 0.01, 0.032], [0.005, 0.004, 0.016]], cloud: [[0.12, 0.05, 0.17], [0.04, 0.018, 0.075], [0.008, 0.005, 0.02]],
  soil: ['.036,.042,.066', '.092,.094,.122', '.026,.052,.066'], hill: 1.1, map: ['#0b0a18', '#6a5a86'], far: ['#120a22', '#1c1030', '#2a1640', '#ff9ae8'],
  grass: { foot: [0.02, 0.012, 0.04], tip: [0.15, 0.13, 0.24], tall: 0.6, many: 0.4, patch: 0 }, rock: ['#161026', '#4a3a62']
};
export const LAY = { friend: ['newt', 455], other: null, watched: 265, dens: { gnaw: 3, angler: 4, gloom: 4 }, pair: ['ember', 'frost'], side: { angler: 0, gloom: 1 }, more: { ember: 6, frost: 6, amber: 9, honey: 6, sap: 5, lamp: 6 }, ring: ['lamp', 'amber', 'honey', 'lamp', 'sap'] };
export const WEAVE = '#ff8ee0', CROWN = ['#d86ac0', '#ffb0ec', '#8a3a90', '#b890ff'];
// light, size, flight and name height of each beast (life.js)
export const LIFE = {
  ELEMENT: { gloom: [0.62, 0.45, 1], angler: [1, 0.55, 0.25], queen: [1, 0.5, 0.85], newt: [1, 0.72, 0.85] },
  SIZE: { gloom: 0.95, angler: 1, queen: 1.5, newt: 0.95 }, TOP: { queen: 5 }, HOVER: { gloom: 1.3 }, BEAT: { gloom: 10 }
};
// Black earth, damp in the hollows, with pale threads running through it that join one mushroom to the next. Brighter where your light falls
export const SOIL = `float lit=smoothstep(.55,.95,seenAt(vW.xz)); alb*=.72+1.15*lit; float damp=smoothstep(.55,.68,noise(vW.xz*.12+9.)); alb*=1.-.45*damp;
  if(dist<80.){ float near=1.-smoothstep(45.,80.,dist), d2=noise(vW.xz*8.+4.); vec2 g=vW.xz+vec2(noise(vW.xz*.6),noise(vW.xz*.6+8.))*2.4; float th=smoothstep(.035,.0,abs(noise(g*.42)-.5))+.6*smoothstep(.04,.0,abs(noise(g*.95+31.)-.5));
    alb+=vec3(.07,.06,.1)*th*near; em+=vec3(.5,.16,.42)*th*near*.07*(.4+.6*pow(.5+.5*sin(uT*.8-length(vW.xz)*.22),4.)); float peb=smoothstep(.62,.8,noise(vW.xz*3.1+2.)); alb=mix(alb,alb*1.5+vec3(.02,.015,.03),peb*near*.7); alb*=.8+.4*d2; n=normalize(n+vec3(d2-.5,0.,b-.5)*.55*near); }
  { vec3 toCam=normalize(cameraPosition-vW); em+=damp*uMist[1]*pow(1.-max(toCam.y,0.),2.5)*.8; }`;

export function under({ Geo, curve, rand, reseed, fur, leg, eye, strands }) {
  // a mushroom standing at `at`: its stalk, its cap and the soft light under it. All small ones come from here
  const shroom = (g, at, h, r, { lean = V(0, 0, 0), stalk = '#8a7a9a', cap = '#4a2a5a', cap2 = '#a868a0', under = '#ff9ae0', glow = 0.4, w, seg = 9, flat = 0.55 } = {}) => {
    const top = at.clone().add(V(lean.x * h, h, lean.z * h)); g.tube(curve([at, at.clone().lerp(top, 0.5).add(V(lean.x * -0.12 * h, 0, lean.z * -0.12 * h)), top], 4), [r * 0.26, r * 0.17, r * 0.15], { seg: 6, col: stalk, col2: '#c8b8d0', w });
    g.ball(top.clone().add(V(0, r * 0.02, 0)), [r * 0.82, r * 0.16, r * 0.82], { seg, col: under, glow, w }); g.ball(top.clone().add(V(0, r * 0.17, 0)), [r, r * flat, r], { seg, col: cap, col2: cap2, bump: 0.05, w }); return top;
  };
  const NEW = {
    // a bat that has never seen a moon: mostly ears and wings, with cold light in its throat
    gloom() {
      const g = new Geo(), d = '#1c1430', c = '#5a4a80', E = '#b088ff'; reseed(221);
      const line = curve([V(0, 0.52, -0.5), V(0, 0.68, -0.12), V(0, 0.86, 0.26), V(0, 0.98, 0.5)], 8), fat = u => 0.15 + 0.17 * Math.sin(Math.min(1, u + 0.12) * 2.6); g.tube(line, fat, { seg: 10, col: d, col2: c }); fur(g, line, fat, 300, { col: '#2c2048', tip: '#9a88c8', len: 0.2, arc: 2.7, lift: 0.4 });
      g.ball(V(0, 1.08, 0.66), [0.25, 0.23, 0.25], { seg: 10, col: d, col2: c, w: HEAD }); fur(g, curve([V(0, 1.02, 0.46), V(0, 1.1, 0.62), V(0, 1.06, 0.78)], 4), () => 0.23, 120, { col: '#2c2048', tip: '#a898d0', len: 0.13, arc: 2.5, lift: 0.35, w: HEAD });
      // a folded leaf of a nose, and an open mouth with light behind the teeth
      g.ball(V(0, 1.04, 0.9), [0.1, 0.09, 0.08], { seg: 8, col: '#7a5a88', col2: '#b890b0', w: HEAD }); g.tube(curve([V(0, 1.06, 0.95), V(0, 1.2, 0.98), V(0, 1.32, 0.9)], 4), [0.05, 0.065, 0.005], { seg: 6, flat: 1.4, col: '#a87aa0', col2: '#e0b0d0', w: HEAD }); g.ball(V(0, 0.94, 0.86), [0.1, 0.06, 0.08], { seg: 7, col: E, glow: 0.7, w: HEAD });
      pairs(s => {
        g.tube([V(0.05 * s, 0.98, 0.93), V(0.05 * s, 0.86, 0.95)], [0.022, 0.003], { seg: 4, col: '#f4ecff', w: HEAD });
        g.sheet(V(0.13 * s, 1.18, 0.6), [V(0.02 * s, 1.55, 0.62), V(0.14 * s, 1.95, 0.52), V(0.42 * s, 2.02, 0.4), V(0.52 * s, 1.65, 0.42), V(0.34 * s, 1.24, 0.5)], { col: '#c088b0', col2: '#4a3870', w: HEAD }); g.tube(curve([V(0.15 * s, 1.18, 0.58), V(0.12 * s, 1.6, 0.58), V(0.34 * s, 2.06, 0.42)], 6), [0.04, 0.03, 0.006], { seg: 5, col: d, col2: '#8a78b8', w: HEAD });
        const arm = V(0.22 * s, 0.86, 0.28), el = V(0.95 * s, 1.22, 0.34), tips = [V(2.15 * s, 1.12, 0.52), V(2.1 * s, 0.96, -0.3), V(1.5 * s, 0.86, -0.78), V(0.82 * s, 0.76, -0.84), V(0.16 * s, 0.58, -0.45)], web = [el]; tips.forEach((t, i) => { web.push(t); if (i < 4) web.push(t.clone().lerp(tips[i + 1], 0.35).lerp(el, 0.18), t.clone().lerp(tips[i + 1], 0.65).lerp(el, 0.22)); });
        g.sheet(arm, web, { col: '#241a3c', col2: '#7a5ab0', glow: 0.08 }); g.tube(curve([arm, el, tips[0]], 6), [0.08, 0.055, 0.008], { seg: 6, col: d, col2: c, w: u => [u, 10, 0, 0] }); for (const t of tips.slice(1, 4)) g.tube(curve([el, el.clone().lerp(t, 0.5).add(V(0, 0.07, 0)), t], 4), [0.04, 0.026, 0.004], { seg: 5, col: d, col2: '#9a88c8', w: u => [0.4 + u * 0.5, 10, 0, 0] });
        g.tube([V(0.1 * s, 0.5, -0.4), V(0.13 * s, 0.32, -0.5), V(0.12 * s, 0.2, -0.42)], [0.05, 0.03, 0.006], { seg: 5, col: c, col2: '#c8b8e0' });
      });
      eye(g, 0.12, 1.16, 0.85, 0.045, '#d8b8ff', d); return g;
    },
    // a toad as broad as a boulder, which fishes in the dark with a light of its own
    angler() {
      const g = new Geo(), d = '#2a1a24', c = '#6a4038', b = '#c89a78', E = '#ffb060', L = { gap: 0.72, hip: 0.5, r: 0.13, col: '#3a2430', top: '#7a4a3c', foot: '#a87058', claw: '#e8c8a0' }; reseed(222);
      const back = curve([V(0, 0.5, -1.05), V(0, 0.72, -0.5), V(0, 0.78, 0.1), V(0, 0.66, 0.7)], 11), fat = u => 0.25 + 0.42 * Math.sin(Math.min(1, u * 0.85 + 0.15) * 2.6); g.tube(back, fat, { seg: 14, flat: 1.35, col: d, col2: c, bump: 0.05 }); g.ball(V(0, 0.45, 0.1), [0.72, 0.36, 0.85], { seg: 12, col: '#8a5a48', col2: b });
      for (let i = 0; i < 34; i++) { const u = rand(0.08, 0.92), a = rand(-1.25, 1.25), p = back[Math.round(u * 11)], r = fat(u), q = rand(0.05, 0.12); g.ball(V(p.x + Math.sin(a) * r * 1.32, p.y + Math.cos(a) * r * 0.97, p.z + rand(-0.1, 0.1)), [q, q * 0.7, q], { seg: 6, col: i % 4 ? '#5a342e' : '#8a5a3c', col2: i % 4 ? '#a0684c' : E, glow: i % 4 ? 0 : 0.12 }); }
      for (let i = 0; i < 6; i++) { const p = back[2 + i], r = fat((2 + i) / 11); g.tube([V(0, p.y + r * 0.8, p.z), V(0, p.y + r + 0.32 - Math.abs(i - 2.5) * 0.05, p.z - 0.2)], [0.055, 0.004], { seg: 5, col: '#5a342e', col2: b }); }
      // a mouth that goes most of the way round, full of glass needles
      g.ball(V(0, 0.72, 0.85), [0.72, 0.36, 0.52], { seg: 13, col: c, col2: '#8a5444', w: HEAD }); g.ball(V(0, 0.5, 1.02), [0.63, 0.14, 0.4], { seg: 12, col: '#ff7a40', glow: 0.28, w: HEAD }); g.ball(V(0, 0.32, 0.95), [0.7, 0.17, 0.5], { seg: 12, col: '#7a4a3c', col2: b, w: HEAD });
      for (let i = 0; i < 13; i++) { const a = -1.25 + i * 0.208, x = Math.sin(a) * 0.62, z = 0.98 + Math.cos(a) * 0.4, l = rand(0.13, 0.24); g.tube([V(x, 0.41, z), V(x * 1.03, 0.41 + l, z + 0.03)], [0.026, 0.002], { seg: 4, col: '#e8d8c8', col2: '#ffffff', w: HEAD }); if (i % 2) g.tube([V(x, 0.62, z), V(x, 0.62 - l * 0.8, z + 0.04)], [0.024, 0.002], { seg: 4, col: '#e8d8c8', col2: '#ffffff', w: HEAD }); }
      pairs(s => { g.ball(V(0.42 * s, 1.02, 0.8), [0.17, 0.16, 0.17], { seg: 9, col: d, col2: c, w: HEAD }); g.ball(V(0.46 * s, 1.05, 0.92), [0.075, 0.09, 0.06], { seg: 7, col: '#ffd890', glow: 1.7, w: HEAD }); leg(g, s, 0.55, s > 0 ? 0 : Math.PI, L); leg(g, s, -0.6, s > 0 ? Math.PI : 0, { ...L, gap: 0.82, r: 0.17, hip: 0.56 }); });
      const rod = curve([V(0, 1.0, 0.62), V(0, 1.7, 0.45), V(0, 2.15, 0.95), V(0, 1.86, 1.5)], 12), rw = u => [0, 0, 1, 0.5 * u]; g.tube(rod, u => 0.055 - 0.035 * u, { seg: 6, col: '#5a342e', col2: b, w: rw }); g.ball(V(0, 1.72, 1.53), [0.17, 0.21, 0.17], { seg: 11, col: '#ffc070', col2: '#fff0d0', glow: 0.95, w: rw(1) }); strands(g, 5, i => [V(Math.cos(i * 1.26) * 0.08, 1.54, 1.53 + Math.sin(i * 1.26) * 0.08), [0, 0, 1, 0]], { len: [0.12, 0.25], r: 0.018, col: b, tip: E, w: rw(1) }); return g;
    },
    // The Blind Queen. She wears the mushrooms that grew on her while she sat listening
    queen() {
      const g = new Geo(), P = '#cc6a80', P2 = '#f4a4b0', E = '#ff8ee0'; reseed(223);
      const back = curve([V(0, 0.95, -2.15), V(0, 1.3, -1.4), V(0, 1.48, -0.4), V(0, 1.42, 0.5), V(0, 1.28, 1.15)], 18), fat = u => 0.42 + 0.92 * Math.sin(Math.min(1, u * 0.86 + 0.1) * 2.55);
      const coat = { col: '#94808e', tip: '#fff4f4', len: 0.36, arc: 2.75, lift: 0.22 }; g.tube(back, fat, { seg: 18, flat: 1.12, col: '#8c7886', col2: '#c4aeb8' }); fur(g, back, u => fat(u) * 1.04, 1500, coat); g.ball(V(0, 0.78, -0.2), [1, 0.5, 1.5], { seg: 13, col: '#9a7c88', col2: '#c0a0a8' });
      // the head: a wedge of velvet running down to a bare pink snout
      const snout = curve([V(0, 1.42, 1), V(0, 1.4, 1.6), V(0, 1.24, 2.1), V(0, 1.1, 2.5)], 9), sr = u => 0.8 * (1 - u) ** 1.15 + 0.2; g.tube(snout, sr, { seg: 14, col: '#c4aeb8', col2: P, w: HEAD }); fur(g, snout, sr, 620, { ...coat, len: u => 0.32 - 0.2 * u, to: 0.78, arc: 3, w: HEAD }); g.tube(curve([V(0, 1.06, 1.35), V(0, 0.88, 1.8), V(0, 0.86, 2.15)], 5), [0.42, 0.26, 0.09], { seg: 9, col: '#8a5a68', col2: P, w: HEAD }); g.ball(V(0, 0.97, 1.95), [0.2, 0.08, 0.3], { seg: 8, col: '#5a1430', w: HEAD });
      // her star: she sees with it, in a way. Two rings of feelers around the nostrils
      for (let i = 0; i < 22; i++) { const a = i / 11 * TAU + (i > 10 ? 0.28 : 0), k = i > 10 ? 0.62 : 1, c = Math.cos(a), s = Math.sin(a), l = k * (0.5 + 0.13 * Math.abs(c)); g.tube(curve([V(c * 0.12, 1.08 + s * 0.12, 2.6), V(c * l * 0.7, 1.07 + s * l * 0.7, 2.74), V(c * l * 1.25, 1.06 + s * l * 1.25, 2.68 + 0.18 * k)], 5), [0.075, 0.07, 0.025], { seg: 6, col: P, col2: '#ffd0e4', glow: 0.2, bump: 0.1, w: HEAD }); g.ball(V(c * l * 1.27, 1.06 + s * l * 1.27, 2.68 + 0.2 * k), 0.045, { seg: 6, col: E, glow: 1.1, w: HEAD }); }
      g.ball(V(0, 1.08, 2.62), [0.17, 0.16, 0.1], { seg: 9, col: '#ff9ab0', glow: 0.18, w: HEAD }); pairs(s => g.ball(V(0.06 * s, 1.09, 2.71), [0.035, 0.045, 0.03], { seg: 6, col: '#3a0a20', w: HEAD }));
      pairs(s => {
        // where eyes would be: a seam in the fur, long healed. No ears to see either, only two whorls
        g.tube(curve([V(0.4 * s, 1.72, 1.62), V(0.47 * s, 1.67, 1.75), V(0.44 * s, 1.58, 1.88)], 4), [0.012, 0.04, 0.01], { seg: 5, col: '#8a4a60', w: HEAD }); for (let i = 0; i < 5; i++) g.tube([V(0.2 * s, 1.15, 2.2), V((0.75 + 0.1 * (i % 2)) * s, 1.4 - i * 0.16, 2.42 - i * 0.04)], [0.014, 0.003], { seg: 3, col: '#fff0f4', w: HEAD });
        // spades: hands as big as a door, turned outward the way a digger's are
        const ph = s > 0 ? 0 : Math.PI, w = u => [1.1 * u, ph, 0, 0], F = w(1); g.ball(V(1 * s, 1.12, 0.85), [0.5, 0.55, 0.55], { seg: 11, col: '#a48e9a', col2: '#d0bcc4' }); const arm = curve([V(0.95 * s, 1.1, 0.9), V(1.5 * s, 0.95, 1.15), V(1.72 * s, 0.45, 1.5)], 8); g.tube(arm, [0.42, 0.36, 0.28], { seg: 10, col: '#b8a0ac', col2: P, w }); fur(g, arm.slice().reverse(), u => 0.3 + 0.12 * u, 190, { ...coat, len: 0.26, from: 0.3, arc: 3.1, lift: 0.15, w: u => w(1 - u) });
        g.ball(V(1.82 * s, 0.32, 1.78), [0.52, 0.2, 0.56], { seg: 12, col: '#b85a70', col2: P2, bump: 0.06, w: F }); for (let i = 0; i < 5; i++) { const a = (-0.55 + i * 0.32) * s + 0.25 * s, c = Math.sin(a), k = Math.cos(a), l = 1.02 - Math.abs(i - 2) * 0.12, B = V(1.82 * s + c * 0.4, 0.34, 1.82 + k * 0.42); g.tube(curve([B, V(B.x + c * l * 0.5, 0.42, B.z + k * l * 0.5), V(B.x + c * l, 0.04, B.z + k * l)], 6), [0.13, 0.115, 0.012], { seg: 7, flat: 1.25, col: '#e8c0b0', col2: '#fffaf0', w: F }); g.ball(B, [0.14, 0.12, 0.16], { seg: 7, col: P, col2: P2, w: F }); }
        leg(g, s, -1.35, s > 0 ? Math.PI : 0, { gap: 0.85, hip: 0.75, r: 0.22, col: '#6a5260', top: '#8a707c', foot: P, claw: '#fff4e4' });
      });
      g.tube(curve([V(0, 0.95, -2.1), V(0.1, 0.8, -2.6), V(-0.05, 0.75, -3.05)], 6), [0.15, 0.1, 0.03], { seg: 7, col: P, col2: P2, w: u => [0, 0, 0, u] });
      // her crown, and what else has grown on her
      for (let i = 0; i < 9; i++) { const a = -2.1 + i * 0.525, c = Math.sin(a), k = Math.cos(a), h = i % 2 ? 0.42 : 0.72 - 0.05 * Math.abs(i - 4); shroom(g, V(c * 0.62, 1.95 - Math.abs(c) * 0.12, 1.12 + k * 0.4), h, i % 2 ? 0.16 : 0.24, { lean: V(c * 0.5, 0, k * 0.25), cap: '#6a2a70', cap2: '#ff9ae0', glow: 0.75, w: HEAD, seg: 9, flat: 0.75 }); }
      for (const [x, y, z, h, r] of [[0.55, 2.1, -0.35, 0.42, 0.22], [0.8, 1.95, -0.7, 0.26, 0.15], [-0.6, 2.2, -0.1, 0.32, 0.18], [-0.35, 2.05, -1.05, 0.48, 0.25], [-0.75, 1.8, -0.85, 0.24, 0.14], [0.2, 1.85, -1.4, 0.26, 0.16]]) shroom(g, V(x, y, z), h, r, { lean: V(x * 0.4, 0, -0.2), cap: '#4a3a6a', cap2: '#b898d8', under: '#c8a0ff', glow: 0.45 });
      return g;
    },
    // Wicknewt: soft, damp, pleased to see you, and carrying a lamp. Path and stage: what crystals have made of it
    newt(path, stage) {
      const g = new Geo(), Q = { ember: ['#7a2a28', '#e88a5a', '#ffd8a8', '#ff7a2a'], frost: ['#34588a', '#8ac0e0', '#eefaff', '#a0e4ff'] }[path] || ['#a85a7a', '#f0a8bc', '#ffe8ea', '#ffb0dc'], [d, c, b, E] = Q, k = stage; reseed(225);
      const back = curve([V(0, 0.34, -0.95), V(0.05, 0.42, -0.5), V(-0.03, 0.46, 0), V(0, 0.52, 0.42)], 11), fat = u => 0.14 + 0.15 * Math.sin(Math.min(1, u * 0.9 + 0.1) * 2.7); g.tube(back, fat, { seg: 11, col: c, col2: c }); g.ball(V(0, 0.33, -0.1), [0.2, 0.13, 0.6], { seg: 9, col: b }); for (let i = 0; i < 9; i++) g.ball(V((i % 2 ? 0.12 : -0.1), 0.6 + 0.02 * (i % 3), -0.55 + i * 0.11), [0.045, 0.025, 0.05], { seg: 6, col: d, col2: E, glow: k ? 0.25 : 0.05 });
      g.ball(V(0, 0.66, 0.66), [0.36, 0.25, 0.32], { seg: 12, col: b, col2: c, w: HEAD }); g.tube(curve([V(-0.2, 0.58, 0.93), V(0, 0.54, 0.99), V(0.2, 0.58, 0.93)], 5), () => 0.012, { seg: 4, col: d, w: HEAD });
      const tail = curve([V(0, 0.34, -0.9), V(0.12, 0.34, -1.35), V(-0.1, 0.36, -1.85), V(0.05, 0.4, -2.3)], 9), tw = u => [0, 0, 0, u]; g.tube(tail, u => 0.14 * (1 - 0.85 * u), { seg: 7, col: c, col2: c, w: tw }); g.sheet(V(0, 0.42, -0.95), [V(0.1, 0.72, -1.4), V(-0.08, 0.8 + 0.1 * k, -1.85), V(0.02, 0.62, -2.4), V(-0.1, 0.36, -1.9), V(0.1, 0.34, -1.4)], { col: c, col2: E, glow: 0.18, w: [0, 0, 0, 0.7] });
      pairs(s => {
        // feathered gills, three a side
        for (let i = 0; i < 3; i++) { const l = (0.5 + 0.1 * k) * (1 - i * 0.12), q = curve([V(0.28 * s, 0.76 - i * 0.12, 0.5), V((0.28 + l * 0.6) * s, 0.98 - i * 0.2, 0.34), V((0.28 + l) * s, 1.12 - i * 0.3, 0.08)], 7); g.tube(q, [0.04, 0.03, 0.008], { seg: 5, col: d, col2: E, glow: 0.2, w: HEAD }); for (let j = 1; j < 8; j++) for (const e of [1, -1]) g.tube([q[j], V(q[j].x + 0.05 * s, q[j].y + 0.13 * e, q[j].z - 0.07)], [0.014, 0.003], { seg: 3, col: d, col2: E, glow: 0.35, w: HEAD }); }
        leg(g, s, 0.3, s > 0 ? 0 : Math.PI, { gap: 0.36, hip: 0.32, r: 0.055, col: c, top: c, foot: b, claw: b }); leg(g, s, -0.55, s > 0 ? Math.PI : 0, { gap: 0.36, hip: 0.3, r: 0.06, col: c, top: c, foot: b, claw: b });
        g.ball(V(0.25 * s, 0.74, 0.86), [0.075, 0.08, 0.06], { seg: 9, col: '#1a0a18', w: HEAD }); g.ball(V(0.265 * s, 0.76, 0.905), [0.04, 0.045, 0.03], { seg: 7, col: path ? E : '#ffd0ec', glow: 1.3, w: HEAD });
        if (k > 1) for (let i = 0; i < 4; i++) g.tube(curve([V(0.08 * s, 0.62, -0.5 + i * 0.26), V(0.3 * s, 0.98 + 0.06 * i, -0.66 + i * 0.26), V(0.4 * s, 1.28 + 0.08 * i, -0.9 + i * 0.26)], 4), [0.045, 0.03, 0.004], { seg: 5, col: d, col2: E, glow: 0.35 });
      });
      // the lamp on its brow
      const top = 1.25 + 0.16 * k, st = curve([V(0, 0.86, 0.62), V(0, 1.1 + 0.1 * k, 0.55), V(0, top, 0.78)], 6), r = 0.12 + 0.035 * k; g.tube(st, [0.04, 0.028, 0.022], { seg: 5, col: c, col2: b, w: HEAD }); g.ball(V(0, top - r * 0.6, 0.84), [r, r * 1.2, r], { seg: 10, col: path ? E : '#ffd8f0', col2: '#fffaf0', glow: 1.05, w: HEAD }); g.ball(V(0, top + r * 0.35, 0.83), [r * 1.35, r * 0.6, r * 1.35], { seg: 9, col: d, col2: c, w: HEAD });
      if (path === 'ember') for (let i = 0; i < 6 + 3 * k; i++) { const u = i / (5 + 3 * k); g.tube([V(0, 0.6, -0.8 + u * 1.15), V(0, 0.82 + 0.12 * k * Math.sin(u * 3), -0.95 + u * 1.1)], [0.05, 0.003], { seg: 4, col: d, col2: E, glow: 0.4 }); }
      if (path === 'frost') for (let i = 0; i < 5 + 3 * k; i++) { const u = i / (4 + 3 * k); g.crystal(V((i % 2 ? 0.07 : -0.07), 0.58, -0.75 + u * 1.05), V(i % 2 ? 0.35 : -0.35, 1, -0.6), 0.2 + 0.09 * k, 0.05, { col: i % 2 ? '#d8f4ff' : E, glow: 0.35, sides: 4 }); }
      return g;
    }
  };

  // ---------- the wood: mushrooms as tall as houses ----------
  const WOOD = (g, k, leaf, far) => {
    const wind = [0.35, 0, 0, 0];
    if (k === 0) { // a broad parasol, gilled beneath, with a skirt on its stalk
      const top = 5, stalk = curve([V(0, -0.4, 0), V(0.25, 1.5, 0.05), V(0.05, 3.4, 0), V(0.12, top, 0)], far ? 5 : 11), n = far ? 11 : 22, R = 2.7; g.tube(stalk, u => 0.34 + 0.32 * (1 - u) ** 3, { seg: far ? 7 : 13, col: '#3a2c50', col2: '#8a7298', ridge: 0.07, ribs: 9 });
      const at = (r, y, a) => V(0.12 + Math.cos(a) * r, y, Math.sin(a) * r), prof = [[0.05, 1.45], [0.35, 1.32], [0.7, 0.92], [0.92, 0.42], [1, 0.02], [0.9, 0.06], [0.14, 0.3]], cols = ['#c87ab8', '#a85aa0', '#7a3c88', '#4a2464', '#c878b8', '#e89ad0', '#5a3a70'].map(h => { const q = new THREE.Color(h); return [q.r, q.g, q.b]; }), rows = prof.map(([r, y], i) => { const row = []; for (let j = 0; j < n; j++) { const a = j / n * TAU, wob = 1 + 0.05 * Math.sin(a * 3 + 1) + (i > 2 && i < 6 ? 0.03 * Math.sin(a * 7) : 0); row.push(g.vert(...at(r * R * wob, top - 0.35 + y * 1.25 - (i > 2 && i < 6 ? 0.12 * Math.sin(a * 2) : 0), a).toArray(), { glow: i > 4 ? 0.05 : 0 }, cols[i].map(v => v * (i > 4 && j % 2 ? 0.45 : 1)), wind)); } return row; });
      for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n; j++) { const q = (j + 1) % n; g.i.push(rows[i][j], rows[i][q], rows[i + 1][j], rows[i][q], rows[i + 1][q], rows[i + 1][j]); }
      if (!far) { for (let i = 0; i < 16; i++) { const a = i * 2.4, u = 0.25 + 0.6 * ((i * 0.37) % 1), r = u * R, y = top - 0.35 + 1.25 * (1.42 - 1.05 * u ** 2.6); g.ball(at(r, y, a), [0.2, 0.09, 0.2], { seg: 6, col: '#e8c8e0', col2: '#fff0f8', w: wind }); } const s = []; for (let j = 0; j <= 14; j++) { const a = j / 14 * TAU; s.push(at(0.62 + 0.05 * Math.sin(a * 5), 3.65 + 0.06 * Math.sin(a * 4), a)); } g.tube(s, () => 0.1, { seg: 5, col: '#6a5478', col2: '#6a5478' }); for (const [x, z, h, r] of [[0.95, 0.4, 1.1, 0.42], [-0.7, 0.75, 0.75, 0.32], [0.5, -0.9, 0.55, 0.26]]) shroom(g, V(x, -0.1, z), h, r, { lean: V(x * 0.15, 0, z * 0.15), cap: '#4a2464', cap2: '#a85aa0', glow: 0.1 }); }
      return;
    }
    if (k === 1) { // a family of tall bells, nodding, with threads of light hanging from the rims
      for (const [x, z, h, r, lx, lz] of [[0, 0, 6.2, 1.05, 0.12, 0.03], [0.8, 0.35, 4.4, 0.8, 0.2, 0.08], [-0.6, 0.6, 3.3, 0.66, -0.2, 0.15]].slice(0, far ? 2 : 3)) {
        const T = V(x + lx * h, h, z + lz * h); g.tube(curve([V(x, -0.4, z), V(x - lx * 0.6, h * 0.5, z), V(x + lx * h * 0.7, h * 0.97, z + lz * h * 0.7), T], far ? 5 : 10), [0.2, 0.13, 0.1, 0.08], { seg: far ? 5 : 8, col: '#28304e', col2: '#6a7a9c' });
        g.tube(curve([V(T.x, h + 0.25, T.z), V(T.x + 0.03, h - 0.1, T.z), V(T.x + 0.05, h - r * 0.9, T.z), V(T.x + 0.06, h - r * 1.7, T.z)], far ? 4 : 8), [0.12, r * 0.72, r * 0.86, r * 1.12], { seg: far ? 8 : 14, col: '#5a86a8', col2: '#2c3c6c', ridge: 0.05, ribs: 8, w: wind }); g.ball(V(T.x + 0.06, h - r * 1.62, T.z), [r * 0.95, 0.1, r * 0.95], { seg: far ? 7 : 12, col: '#7ac0d8', glow: 0.09, w: wind });
        if (!far) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, X = T.x + 0.06 + Math.cos(a) * r * 1.02, Z = T.z + Math.sin(a) * r * 1.02, l = rand(0.35, 1); g.tube([V(X, h - r * 1.65, Z), V(X, h - r * 1.65 - l, Z)], [0.018, 0.006], { seg: 3, col: '#6aa0b8', col2: '#a8e8f0', glow: 0.1, w: u => [0.35 + u, 0, 0, 0] }); }
      }
      return;
    }
    // a pillar of dripped stone with shelves of fungus climbing it
    const h = 6.4; g.tube(curve([V(0, -0.5, 0), V(0.15, 1.8, 0.1), V(-0.1, 4, 0), V(0.05, h, 0)], far ? 6 : 13), u => 0.95 * (1 - u) ** 1.3 + 0.07, { seg: far ? 7 : 14, col: '#1c1830', col2: '#564a70', ridge: 0.16, ribs: 7, bump: 0.12 }); if (!far) for (const [x, z, q] of [[1.05, 0.3, 2.1], [-0.8, 0.8, 1.4], [0.2, -1.1, 1.7]]) g.tube(curve([V(x, -0.4, z), V(x * 0.98, q * 0.5, z), V(x * 0.95, q, z)], 5), [0.4, 0.22, 0.03], { seg: 8, col: '#1c1830', col2: '#4a4064', ridge: 0.14, ribs: 5 });
    for (let i = 0; i < (far ? 5 : 11); i++) { const y = 0.9 + i * (far ? 0.9 : 0.42), a = i * 1.9, R = 0.95 * (1 - y / h) ** 1.3 + 0.1, r = rand(0.42, 0.72) * (1 - y / 10), c = Math.cos(a), s = Math.sin(a); g.ball(V(c * (R + r * 0.45), y, s * (R + r * 0.45)), [r, r * 0.2, r], { seg: far ? 6 : 9, col: '#e0a060', col2: '#8a4a58', bump: 0.08, glow: 0.03 }); }
  };

  // ---------- what lies on the ground, dull enough that nobody tries to gather it ----------
  const FLOOR = tools => {
    reseed(226); const { tuft, stones, PILE } = tools, drip = new Geo(), puff = new Geo(), dead = new Geo(), ring = new Geo();
    for (const [x, z, h, r] of [[0, 0, 1.5, 0.3], [0.45, 0.2, 0.95, 0.22], [-0.35, 0.35, 0.65, 0.2], [0.1, -0.42, 0.5, 0.17]]) drip.tube(curve([V(x, -0.15, z), V(x * 1.02, h * 0.5, z), V(x, h, z)], 5), [r, r * 0.5, 0.02], { seg: 8, col: '#1a162c', col2: '#5a4e74', ridge: 0.12, ribs: 5, bump: 0.1 });
    for (const [x, z, r] of [[0, 0, 0.34], [0.5, 0.15, 0.24], [-0.32, 0.36, 0.2], [0.18, -0.4, 0.15]]) puff.ball(V(x, r * 0.75, z), [r, r * 0.92, r], { seg: 10, col: '#3a3048', col2: '#8a7a98', bump: 0.06 });
    // a length of old root, gnawed through at both ends
    dead.tube(curve([V(-1.6, 0.12, 0.1), V(-0.5, 0.42, 0), V(0.6, 0.3, 0.15), V(1.5, 0.05, -0.1)], 10), u => 0.28 - 0.06 * u, { seg: 10, col: '#241a30', col2: '#4c3a50', ridge: 0.2, ribs: 6, twist: 3, bump: 0.1 }); pairs(s => { for (let i = 0; i < 5; i++) { const a = i * 1.257; dead.tube([V(-1.55 + (s < 0 ? 3 : 0), 0.12, 0), V(-1.78 + (s < 0 ? 3.5 : 0), 0.12 + Math.sin(a) * 0.2, Math.cos(a) * 0.2)], [0.09, 0.01], { seg: 4, col: '#4c3a50', col2: '#a08a90' }); } });
    for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; shroom(ring, V(Math.cos(a) * 0.9, -0.05, Math.sin(a) * 0.9), 0.22 + 0.1 * (i % 3), 0.12 + 0.03 * (i % 2), { cap: '#2a2040', cap2: '#6a5a88', under: '#6a5480', glow: 0.03, seg: 7 }); }
    return [[tuft(14, 0.5, 0.3, 0.026, '#1a1430', '#5a4a80'), 170, 0.7, 1.4], [drip, 70, 0.7, 1.7], [puff, 60, 0.6, 1.3], [dead, 24, 0.8, 1.6], [ring, 34, 0.7, 1.4], [stones(PILE, '#12101e', '#4a4266', ['#1c2438', '#3c4a6a']), 60, 0.5, 1.6]];
  };
  return { NEW, WOOD, FLOOR };
}

// ---------- pieces world.js and grove.js place ----------
const cap = (g, x, z, h, r, o) => { g.tube([V(x, -0.08, z), V(x * 1.1, h, z * 1.1)], [r * 0.24, r * 0.16], { seg: 5, col: '#5a4c6c' }); g.ball(V(x * 1.1, h, z * 1.1), [r, r * 0.6, r], { seg: 8, ...o }); };
export const underfoot = g => { cap(g, 0, 0, 0.36, 0.17, { col: '#2c2244', col2: '#6a5890' }); cap(g, 0.16, 0.08, 0.22, 0.11, { col: '#2c2244', col2: '#5c4c80' }); return g; };
// a lantern cap: a stout hooked stalk with a shut bell hanging from it. Its light is a piece of its own, folded small inside while it sleeps
export const lantern = (g, curve) => {
  g.tube(curve([V(-0.55, -0.3, 0), V(-0.75, 1.3, 0), V(-0.35, 2.9, 0), V(0.35, 3.3, 0), V(0.62, 2.95, 0)], 14), u => 0.36 - 0.24 * u, { seg: 11, col: '#3c2c50', col2: '#9a80a8', ridge: 0.09, ribs: 7 });
  g.tube(curve([V(0.62, 3.15, 0), V(0.62, 2.95, 0), V(0.62, 2.45, 0), V(0.62, 1.75, 0)], 9), [0.1, 0.45, 0.72, 0.98], { seg: 16, col: '#5a2c68', col2: '#8a4a90', ridge: 0.05, ribs: 8 });
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + 0.3; cap(g, -0.55 + Math.cos(a) * 0.8, Math.sin(a) * 0.75, 0.25 + 0.13 * (i % 3), 0.17, { col: '#3c2450', col2: '#8a5a98' }); } return g;
};
export const flame = (g, curve) => { // hung from its own middle, so that it can swell from a bud until the whole bell is alight
  g.tube(curve([V(0, 0.99, 0), V(0, 0.79, 0), V(0, 0.29, 0), V(0, -0.42, 0)], 9), [0.12, 0.47, 0.745, 1.01], { seg: 16, col: '#ff7ad0', col2: '#ffc4ee', glow: 0.42, ridge: 0.05, ribs: 8 });
  g.ball(V(0, -0.1, 0), [0.62, 0.62, 0.62], { seg: 16, col: '#ff9ae0', col2: '#fff0fa', glow: 0.95 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, c = Math.cos(a), s = Math.sin(a); g.tube([V(c * 0.32, 0.62, s * 0.32), V(c * 0.76, 0.12, s * 0.76), V(c * 1.01, -0.5, s * 1.01)], [0.02, 0.045, 0.055], { seg: 5, col: '#ffb0e8', glow: 0.75 }); } return g;
};
// what you see of her while she is under: a furrow of thrown earth and roots, and the mushrooms that were standing on it. It faces +z
export const furrow = (g, { curve, rand }) => {
  g.tube(curve([V(0, -0.5, 2), V(0, -0.05, 1.2), V(0, 0.12, 0.1), V(0, -0.3, -2.6), V(0, -0.6, -5.2)], 16), u => 0.25 + 0.95 * Math.sin(Math.min(1, u * 0.72 + 0.2) * 2.8), { seg: 14, flat: 1.45, col: '#5a4668', col2: '#2a1e38', bump: 0.14 });
  for (let i = 0; i < 24; i++) { const a = rand(-1.25, 1.25), z = rand(-3.4, 1.7), k = z < -1 ? 0.7 : 1, r = rand(0.18, 0.42); g.ball(V(Math.sin(a) * 1.4 * k, 0.15 + Math.cos(a) * 0.75 * k - Math.max(0, z - 0.8) * 0.5, z), [r, r * 0.8, r], { seg: 6, col: '#2a1e38', col2: i % 3 ? '#6a5478' : '#8a6a80', bump: 0.3 }); }
  for (let i = 0; i < 7; i++) { const a = rand(-0.8, 0.8), z = rand(-2.4, 1), x = Math.sin(a) * 1.2; g.tube([V(x, 0.7, z), V(x * 1.3, 1.3, z + rand(-0.2, 0.3))], [0.07, 0.05], { seg: 5, col: '#8a7a9a' }); g.ball(V(x * 1.3, 1.34, z + 0.05), [0.24, 0.14, 0.24], { seg: 8, col: '#ff9ae0', glow: 0.5 }); }
  return g;
};
// a forest of giant caps along the edge, stone teeth between floor and roof, and once, what is left of the tree: its gnawed
// foot, coming down through the roof, with nothing under it
export function skyline(far, x, z, h, i, L, { curve, rand }) {
  const H = h * 1.7, r = rand(18, 30); if (i % 3) { far.tube(curve([V(x, -8, z), V(x + rand(-5, 5), H * 0.5, z), V(x, H, z)], 7), [5, 3.4, 2.6], { seg: 8, col: L.far[0], col2: L.far[1] }); far.ball(V(x, H, z), [r, r * 0.42, r], { seg: 14, col: L.far[1], col2: L.far[2], bump: 0.06 }); far.ball(V(x, H - 1, z), [r * 0.86, 2, r * 0.86], { seg: 12, col: L.far[3], glow: 0.03 }); }
  else { far.tube(curve([V(x, -8, z), V(x, 30, z), V(x + 3, 75, z), V(x, 150, z)], 9), u => 7 + 15 * (2 * u - 1) ** 4, { seg: 9, col: L.far[0], col2: L.far[1], ridge: 0.12, bump: 0.12 }); }
  far.tube([V(x * 0.85, 150, z * 0.85), V(x * 0.85, 95 + h * 0.4, z * 0.85), V(x * 0.85, 66 + h * 0.5, z * 0.85)], [14, 7, 0.3], { seg: 7, col: L.far[0], col2: L.far[1], ridge: 0.12, bump: 0.15 });
  if (i) return; const X = -62, Z = -168, bark = { seg: 12, col: '#2a1634', col2: '#4a2a48', ridge: 0.2, ribs: 6, twist: 2 }; far.tube(curve([V(X, 170, Z), V(X, 120, Z), V(X + 2, 84, Z), V(X, 64, Z)], 9), [30, 25, 20, 13], bark);
  for (let k = 0; k < 13; k++) { const a = k * 2.4, c = Math.cos(a), s = Math.sin(a) * 0.7, l = rand(22, 46), y = 66 - (k % 4) * 9, e = V(X + c * l, y - rand(4, 14), Z + s * l); far.tube(curve([V(X + c * 9, 82, Z + s * 9), V(X + c * l * 0.6, 78, Z + s * l * 0.6), e], 6), [6, 4.2, 2.6], { ...bark, seg: 7 }); for (let j = 0; j < 4; j++) { const b = j * 1.6; far.tube([e, V(e.x + Math.cos(b) * 2.6, e.y - 5, e.z + Math.sin(b) * 2.6)], [1.3, 0.1], { seg: 4, col: '#4a2a48', col2: '#c890a0' }); } } // every root bitten off
}
// what the Blind Queen leaves you: her crown, grown into a ring around your foot
export function trophy(g) {
  for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + 0.1, c = Math.cos(a), s = Math.sin(a), h = [1.5, 0.7, 1.05, 0.55][i % 4], r = [0.42, 0.24, 0.32, 0.2][i % 4], R = 2.15 + 0.12 * (i % 3), x = c * R, z = s * R; g.tube([V(x, -0.15, z), V(x + c * h * 0.1, h * 0.5, z + s * h * 0.1), V(x + c * h * 0.24, h, z + s * h * 0.24)], [r * 0.3, r * 0.2, r * 0.17], { seg: 6, col: '#6a5478', col2: '#d0b8d8' }); const X = x + c * h * 0.24, Z = z + s * h * 0.24; g.ball(V(X, h, Z), [r * 0.84, r * 0.2, r * 0.84], { seg: 9, col: '#ff9ae0', glow: 0.75 }); g.ball(V(X, h + r * 0.2, Z), [r, r * 0.72, r], { seg: 10, col: '#5a2468', col2: '#e88ad0', glow: 0.06 }); }
}
