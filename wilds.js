// Old growth beyond Glimmerwood: the beasts, bosses, friends, woods and ground of Rimefen, the Sunken Mire and Stormcrag.
// Made with the same tools as growth.js (fur, legs, hanging strands), and every model has a light version there too.
import * as THREE from 'three';
const V = (x, y, z) => new THREE.Vector3(x, y, z), HEAD = [0, 0, 1, 0], pairs = f => { f(1); f(-1); }, STRIDE = (f, b) => [[1, f, 0], [-1, f, Math.PI], [1, b, Math.PI], [-1, b, 0]];
const hex = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; }, mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), circle = (n, f) => { for (let i = 0; i < n; i++) { const a = i / n * 6.283; f(Math.cos(a), Math.sin(a), i, a); } };

export function wilds({ Geo, curve, rand, reseed, fur, leg, eye, strands }) {
  const fang = (g, x, y, z, l, col = '#f4ecd8') => g.tube([V(x, y, z), V(x * 1.02, y - l, z + l * 0.15)], [l * 0.24, 0.003], { seg: 4, col, w: HEAD });
  const ear = (g, s, x, y, z, h, col, col2) => g.sheet(V(x * s, y, z), [V((x + h * 0.12) * s, y + h * 0.75, z + h * 0.08), V((x + h * 0.42) * s, y + h, z - h * 0.1), V((x + h * 0.4) * s, y + h * 0.4, z - h * 0.22), V((x + h * 0.25) * s, y - h * 0.1, z - h * 0.15)], { col, col2, w: HEAD });
  const NEW = {
    // lean and high-shouldered, frost in its coat and ice down its spine
    wolf() {
      const g = new Geo(), d = '#16263a', c = '#36546f', E = '#a8e4ff'; reseed(161);
      const line = curve([V(0, 0.94, -0.95), V(0, 1, -0.4), V(0, 1.1, 0.25), V(0, 1.06, 0.7)], 14), fat = u => 0.1 + 0.37 * Math.sin(Math.min(1, u * 0.85 + 0.2) * 2.6); g.tube(line, fat, { seg: 12, col: d, col2: c });
      fur(g, line, fat, 520, { col: '#1f3650', tip: '#8fb4d0', len: (u, a) => 0.2 + 0.12 * u, arc: 2.6, lift: 0.3 });
      const neck = curve([V(0, 1.04, 0.45), V(0, 1.26, 0.82), V(0, 1.32, 1.12)], 6), nr = u => 0.36 - 0.13 * u; g.tube(neck, nr, { seg: 11, col: c, col2: '#6f92ae', w: HEAD }); fur(g, neck, nr, 330, { col: '#28425e', tip: '#c8e2f2', len: u => 0.44 - 0.2 * u, arc: 3, lift: 0.5, w: HEAD });
      g.ball(V(0, 1.35, 1.24), [0.21, 0.2, 0.25], { seg: 11, col: '#5f83a0', col2: '#36546f', w: HEAD }); g.tube(curve([V(0, 1.34, 1.34), V(0, 1.26, 1.6), V(0, 1.21, 1.86)], 6), [0.17, 0.11, 0.075], { seg: 9, col: '#7f9fba', col2: '#c4dae8', w: HEAD }); g.ball(V(0, 1.24, 1.89), [0.06, 0.05, 0.045], { seg: 7, col: '#0c1420', w: HEAD });
      g.tube(curve([V(0, 1.2, 1.3), V(0, 1.08, 1.55), V(0, 1.06, 1.72)], 5), [0.13, 0.08, 0.04], { seg: 8, col: c, col2: '#9ab8cc', w: HEAD }); g.ball(V(0, 1.15, 1.55), [0.08, 0.04, 0.17], { seg: 7, col: '#4a1826', w: HEAD });
      pairs(s => { ear(g, s, 0.11, 1.5, 1.14, 0.36, '#6f92ae', d); fang(g, 0.06 * s, 1.2, 1.78, 0.17); for (let i = 0; i < 3; i++) fang(g, 0.075 * s, 1.2, 1.68 - i * 0.07, 0.07); fur(g, curve([V(0.17 * s, 1.34, 1.26), V(0.24 * s, 1.24, 1.06)], 3), () => 0.03, 40, { col: '#5f83a0', tip: '#d8ecf8', len: 0.24, arc: 3, lift: 0.6, w: HEAD }); });
      for (let i = 0; i < 13; i++) { const u = 0.1 + i / 14, p = line[Math.round(u * 14)], x = (i % 3 - 1) * 0.1; g.crystal(V(x, p.y + fat(u) * 0.9, p.z), V(x * 2, 1, -0.75), 0.3 + 0.32 * u * rand(0.8, 1.2), 0.055, { col: i % 3 ? '#6fa8cc' : E, glow: i % 3 ? 0.06 : 0.4, sides: 4 }); }
      for (const [s, z, ph] of STRIDE(0.5, -0.74)) { leg(g, s, z, ph, { gap: 0.26, hip: 0.96, r: z > 0 ? 0.115 : 0.135, col: '#28425e', top: c, foot: '#8fb0c6', claw: '#0e1826' }); fur(g, [V(0.26 * s, 0.7, z), V(0.27 * s, 0.5, z)], () => 0.1, 14, { col: c, tip: '#a8c8de', len: 0.2, arc: 3, lift: 0.3, w: [0.4, ph, 0, 0] }); }
      const tail = curve([V(0, 0.98, -0.9), V(0, 0.78, -1.3), V(0, 0.8, -1.75), V(0, 0.98, -2.05)], 8), tr = u => 0.05 + 0.13 * Math.sin(u * 2.7), tw = u => [0, 0, 0, u]; g.tube(tail, tr, { seg: 7, col: c, col2: '#8fb0c6', w: tw }); fur(g, tail, tr, 170, { col: '#28425e', tip: '#cfe6f4', len: 0.32, arc: 3.1, lift: 0.25, w: tw });
      eye(g, 0.125, 1.43, 1.4, 0.05, '#d8f8ff', d); return g;
    },
    // a mountain of an elk, its antlers forked like lightning
    elk() {
      const g = new Geo(), c = '#3c2c5a', d = '#191130', E = '#c890ff', B = '#5a3a90'; reseed(162);
      const line = curve([V(0, 1.25, -1.1), V(0, 1.42, -0.4), V(0, 1.62, 0.35), V(0, 1.55, 0.9)], 14), fat = u => 0.18 + 0.51 * Math.sin(Math.min(1, u * 0.85 + 0.12) * 2.6); g.tube(line, fat, { seg: 13, col: d, col2: c });
      fur(g, line, fat, 620, { col: '#21173a', tip: '#6a5494', len: (u, a) => 0.2 + 0.18 * u + 0.12 * Math.abs(Math.sin(a)), arc: 2.7, lift: 0.28 });
      const neck = curve([V(0, 1.62, 0.65), V(0, 1.98, 1.06), V(0, 2.08, 1.38)], 6), nr = u => 0.46 - 0.2 * u; g.tube(neck, nr, { seg: 11, col: d, col2: c, w: HEAD }); fur(g, neck, nr, 380, { col: '#120b22', tip: '#584680', len: u => 0.6 - 0.28 * u, arc: 2.9, lift: 0.3, w: HEAD });
      strands(g, 15, i => { const u = i / 14; return [V(rand(-0.16, 0.16), 1.42 + 0.42 * u, 0.98 + 0.42 * u)]; }, { len: [0.4, 0.85], r: 0.055, col: '#1c1232', tip: '#7a66a8', w: [0, 0, 1, 0.15] }); // its beard
      g.tube(curve([V(0, 2.12, 1.32), V(0, 1.98, 1.66), V(0, 1.8, 1.98), V(0, 1.72, 2.1)], 8), [0.25, 0.2, 0.17, 0.13], { seg: 11, col: c, col2: '#8a76ac', w: HEAD }); g.tube([V(0, 1.86, 1.5), V(0, 1.66, 1.92)], [0.16, 0.09], { seg: 8, col: c, col2: '#6a5890', w: HEAD });
      pairs(s => {
        g.ball(V(0.07 * s, 1.8, 2.13), [0.035, 0.045, 0.03], { seg: 6, col: '#0c0716', w: HEAD }); ear(g, s, 0.17, 2.18, 1.3, 0.34, '#6a5890', d);
        const m = [V(0.13 * s, 2.26, 1.34), V(0.6 * s, 2.52, 1.12), V(0.72 * s, 2.94, 1.36), V(1.28 * s, 3.16, 1.06), V(1.34 * s, 3.78, 1.3)]; g.tube(m, [0.12, 0.105, 0.085, 0.07, 0.005], { seg: 6, col: '#33225a', col2: E, glow: 0.3, w: HEAD }); g.ball(m[0], [0.15, 0.1, 0.15], { seg: 7, col: '#2a1c48', bump: 0.3, w: HEAD });
        for (const [i, x, y, z] of [[1, 0.1, 0.5, 0.55], [2, 0.6, 0.12, 0.3], [3, 0.55, 0.1, 0.35], [3, -0.2, 0.55, -0.25], [1, 0.45, 0.3, -0.35]]) g.tube([m[i], m[i].clone().add(V(x * 0.4 * s, y * 0.7, z * 0.4)), m[i].clone().add(V(x * s, y, z))], [0.075, 0.05, 0.004], { seg: 5, col: B, col2: E, glow: 0.45, w: HEAD });
        for (let i = 0; i < 4; i++) g.tube([V((0.5 + i * 0.03) * s, 1.95 - i * 0.22, 0.4 - i * 0.28), V((0.63 + i * 0.03) * s, 1.75 - i * 0.2, 0.32 - i * 0.28), V((0.6 + i * 0.03) * s, 1.62 - i * 0.18, 0.44 - i * 0.28), V((0.66 + i * 0.02) * s, 1.42 - i * 0.15, 0.36 - i * 0.28)], [0.02, 0.026, 0.024, 0.004], { seg: 4, col: B, col2: E, glow: 0.4 }); // sparks caught in its flanks
      });
      for (const [s, z, ph] of STRIDE(0.62, -0.84)) { leg(g, s, z, ph, { gap: 0.36, hip: 1.36, r: z > 0 ? 0.165 : 0.185, col: d, top: '#2c2048', foot: '#0c0818', hoof: 1 }); fur(g, [V(0.36 * s, 0.42, z), V(0.36 * s, 0.22, z)], () => 0.09, 22, { col: '#33264e', tip: '#8a76ac', len: 0.26, arc: 3.1, lift: 0.35, w: [1, ph, 0, 0] }); }
      fur(g, curve([V(0, 1.4, -1.1), V(0, 1.15, -1.38)], 3), () => 0.06, 50, { col: d, tip: '#6a5494', len: 0.3, arc: 3.1, w: [0, 0, 0, 0.6] }); eye(g, 0.18, 2.12, 1.6, 0.055, '#ecd0ff', d); return g;
    },
    // a fat ringed thing that rears up to show its teeth
    leech() {
      const g = new Geo(), c = '#3a5524', d = '#121f14', E = '#a8ff5a', line = curve([V(0, 0.16, -1.75), V(0.18, 0.34, -1.05), V(-0.1, 0.44, -0.3), V(0, 0.56, 0.4), V(0, 1.02, 0.86), V(0, 1.28, 1.16)], 34); reseed(163);
      const fat = u => 0.12 + 0.42 * Math.sin(Math.min(1, u * 1.15 + 0.08) * 2.5), sway = u => [0, 0, u > 0.7 ? (u - 0.7) * 3.3 : 0, u < 0.6 ? (0.6 - u) * 1.6 : 0];
      g.tube(line, u => fat(u) * (1 + 0.1 * Math.sin(u * 72)), { seg: 13, col: d, col2: c, w: sway });
      // warts, a ragged crest of skin and a coat of weed
      for (let i = 0; i < 46; i++) { const u = rand(0.06, 0.9), p = line[Math.round(u * 34)], a = rand(-1.7, 1.7), r = fat(u), k = rand(0.035, 0.09); g.ball(V(p.x + Math.sin(a) * r, p.y + Math.cos(a) * r, p.z), [k, k * 0.8, k], { seg: 6, col: '#26381a', col2: '#7a9440', w: sway(u) }); }
      for (let i = 0; i < 15; i++) { const u = 0.08 + i * 0.055, p = line[Math.round(u * 34)], r = fat(u), h = 0.14 + 0.18 * Math.sin(u * 3); g.sheet(V(p.x, p.y + r * 0.9, p.z + 0.09), [V(p.x, p.y + r + h, p.z - 0.06), V(p.x + 0.03, p.y + r + h * 0.7, p.z - 0.16), V(p.x, p.y + r * 0.9, p.z - 0.12)], { col: '#33501f', col2: '#9ab84a', w: sway(u) }); }
      fur(g, line, fat, 200, { col: '#1a3018', tip: '#5a7a2c', len: 0.22, arc: 1.3, lift: 0.15, wide: 0.3, from: 0.05, to: 0.72, w: sway });
      strands(g, 16, i => { const u = 0.1 + (i >> 1) * 0.085, p = line[Math.round(u * 34)], s = i % 2 ? 1 : -1; return [V(p.x + fat(u) * 0.92 * s, p.y, p.z), sway(u)]; }, { len: [0.14, 0.32], r: 0.035, col: '#26401c', tip: '#7a9a3a' });
      // the mouth: a lip, a throat, and two rings of hooks
      const lip = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * 6.283; lip.push(V(Math.cos(a) * 0.32, 1.31 + Math.sin(a) * 0.32, 1.3 + 0.03 * Math.sin(a * 5))); } g.tube(lip, () => 0.075, { seg: 6, col: '#6a3440', col2: '#6a3440', bump: 0.2, w: HEAD }); g.ball(V(0, 1.31, 1.22), [0.32, 0.32, 0.12], { seg: 11, col: '#5a1c30', glow: 0.15, w: HEAD }); g.ball(V(0, 1.32, 1.31), [0.15, 0.15, 0.07], { seg: 8, col: '#12060c', w: HEAD });
      for (const [n, r, l] of [[13, 0.28, 0.22], [8, 0.18, 0.14]]) circle(n, (x, y) => g.tube(curve([V(x * r, 1.31 + y * r, 1.3), V(x * r * 0.95, 1.31 + y * r * 0.95, 1.3 + l * 0.7), V(x * r * 0.5, 1.31 + y * r * 0.5, 1.3 + l)], 3), [0.04, 0.03, 0.003], { seg: 4, col: '#c8c890', col2: '#f8ffe0', w: HEAD }));
      circle(6, (x, y) => g.tube(curve([V(x * 0.36, 1.31 + y * 0.36, 1.24), V(x * 0.6, 1.31 + y * 0.6, 1.36), V(x * 0.7, 1.2 + y * 0.7, 1.55)], 4), [0.035, 0.022, 0.003], { seg: 4, col: c, col2: E, glow: 0.15, w: HEAD }));
      for (let i = 0; i < 9; i++) { const u = 0.1 + i * 0.09, p = line[Math.round(u * 34)], r = fat(u); pairs(s => { const at = V(p.x + r * 0.86 * s, p.y + r * 0.5, p.z); g.ball(at, [0.09, 0.09, 0.09], { seg: 6, col: '#1a2a12', w: sway(u) }); g.ball(V(at.x + 0.035 * s, at.y + 0.015, at.z), 0.066, { seg: 6, col: E, glow: 0.65, w: sway(u) }); }); } return g;
    },
    // tall, pale and patient, with a spear for a beak
    heron() {
      const g = new Geo(), c = '#7f9a9e', d = '#33484e', E = '#c8f4ff', UP = [0, 0, 1.2, 0]; reseed(164);
      const line = curve([V(0, 1.5, -1), V(0, 1.66, -0.4), V(0, 1.72, 0.2), V(0, 1.84, 0.55)], 11), fat = u => 0.05 + 0.34 * Math.sin(Math.min(1, u * 0.92 + 0.06) * 2.9) ** 0.8; g.tube(line, fat, { seg: 11, col: d, col2: c });
      fur(g, line, fat, 330, { col: '#46606a', tip: '#b8d0d2', len: 0.26, arc: 2.9, lift: 0.12, wide: 0.34 });
      const nk = curve([V(0, 1.8, 0.45), V(0, 2.2, 0.85), V(0, 2.65, 0.55), V(0, 3.1, 0.8)], 14), nr = u => 0.18 - 0.09 * u + 0.05 * u * u, nw = u => [0, 0, u * 1.2, 0]; g.tube(nk, nr, { seg: 8, col: c, col2: '#c0d6d6', w: nw }); fur(g, nk, nr, 230, { col: '#8aa4a6', tip: '#e4f2f0', len: u => 0.26 - 0.13 * u, arc: 3, lift: 0.18, wide: 0.28, w: nw });
      g.ball(V(0, 3.14, 0.9), [0.14, 0.14, 0.22], { seg: 10, col: '#d8e8e6', col2: '#8aa4a6', w: UP }); g.tube(curve([V(0, 3.15, 1.02), V(0, 3.08, 1.5), V(0, 2.94, 2.05)], 6), [0.08, 0.05, 0.003], { seg: 6, col: '#8a6a24', col2: '#ffe08a', w: UP }); g.tube([V(0, 3.08, 1.02), V(0, 3, 1.45), V(0, 2.93, 1.9)], [0.055, 0.03, 0.003], { seg: 5, col: '#6a5020', col2: '#d8b050', w: UP });
      for (let i = 0; i < 7; i++) g.tube(curve([V((i - 3) * 0.03, 3.24, 0.82), V((i - 3) * 0.09, 3.36, 0.42), V((i - 3) * 0.14, 3.12 - (i % 2) * 0.1, -0.12)], 5), [0.03, 0.022, 0.003], { seg: 4, col: d, col2: E, glow: 0.2, w: UP });
      strands(g, 16, i => [V(rand(-0.13, 0.13), 1.86 + rand(-0.12, 0.2), 0.62 + rand(-0.08, 0.14))], { len: [0.35, 0.75], r: 0.03, col: '#a8c0c0', tip: '#f0fcfa', w: [0, 0, 0.3, 0.12] });
      pairs(s => {
        // folded wings: two courses of feathers over long dark quills
        for (let i = 0; i < 9; i++) g.tube(curve([V(0.26 * s, 1.88 - i * 0.045, 0.4 - i * 0.075), V((0.42 - i * 0.012) * s, 1.68 - i * 0.05, -0.2 - i * 0.1), V(0.16 * s, 1.4 - i * 0.02, -0.95 - i * 0.09)], 5), [0.06, 0.1, 0.004], { seg: 5, flat: 0.35, col: i % 2 ? '#2c4048' : '#3a525a', col2: '#7a98a0' });
        fur(g, curve([V(0.24 * s, 1.92, 0.42), V(0.34 * s, 1.78, 0), V(0.3 * s, 1.62, -0.45)], 6), () => 0.12, 90, { col: '#5a7680', tip: '#d0e4e4', len: 0.3, arc: 2, lift: 0.1, wide: 0.36 });
        g.ball(V(0.115 * s, 3.18, 0.98), 0.042, { seg: 7, col: '#ffe86a', glow: 1.7, w: UP }); g.tube([V(0.08 * s, 3.25, 1.06), V(0.14 * s, 3.24, 0.95), V(0.13 * s, 3.18, 0.8)], [0.02, 0.035, 0.012], { seg: 5, col: '#24343a', w: UP });
      });
      // legs like reeds, knees behind, long toes
      for (const [s, ph] of [[1, 0], [-1, Math.PI]]) { const x = 0.16 * s, w = u => [u * 1.5, ph, 0, 0], F = [1.5, ph, 0, 0]; fur(g, [V(x, 1.55, -0.02), V(x, 1.2, -0.08)], () => 0.1, 34, { col: '#5a7680', tip: '#c0d6d6', len: 0.2, arc: 3.1, lift: 0.1, wide: 0.3, w: [0.2, ph, 0, 0] }); g.tube(curve([V(x, 1.5, -0.02), V(x, 0.8, -0.2), V(x, 0.05, -0.02)], 8), u => 0.045 + 0.035 * Math.exp(-(((u - 0.5) * 9) ** 2)), { seg: 6, col: '#8a7030', col2: '#6a5428', w }); for (const a of [-0.65, 0, 0.65, 3.14]) { const l = a > 3 ? 0.22 : 0.4; g.tube([V(x, 0.07, -0.02), V(x + Math.sin(a) * l * 0.55, 0.06, -0.02 + Math.cos(a) * l * 0.55), V(x + Math.sin(a) * l, 0.01, -0.02 + Math.cos(a) * l)], [0.04, 0.028, 0.004], { seg: 4, col: '#8a7030', col2: '#2a2214', w: F }); } }
      return g;
    },
    // a wiry hunter on leather wings, embers under its scales
    drake() {
      const g = new Geo(), c = '#6a3226', d = '#241318', E = '#ff8a3a'; reseed(165);
      const line = curve([V(0, 0.62, -0.7), V(0, 0.72, -0.1), V(0, 0.86, 0.45), V(0, 1.12, 0.85)], 11), fat = u => 0.13 + 0.22 * Math.sin(Math.min(1, u * 0.9 + 0.08) * 2.8); g.tube(line, fat, { seg: 11, col: d, col2: c }); fur(g, line, fat, 330, { col: '#381a1c', tip: '#a85a34', len: 0.13, arc: 2.4, lift: 0.12, wide: 0.42 });
      const neck = curve([V(0, 1.04, 0.76), V(0, 1.34, 1.03), V(0, 1.42, 1.26)], 6), nr = u => 0.19 - 0.03 * u; g.tube(neck, nr, { seg: 9, col: c, col2: '#8a4630', w: HEAD }); fur(g, neck, nr, 120, { col: '#4a2220', tip: '#c87040', len: 0.13, arc: 2.6, lift: 0.14, wide: 0.42, w: HEAD });
      g.tube(curve([V(0, 1.45, 1.2), V(0, 1.41, 1.5), V(0, 1.32, 1.82)], 6), [0.18, 0.12, 0.06], { seg: 9, col: '#7a3c2a', col2: '#c87848', w: HEAD }); g.tube(curve([V(0, 1.33, 1.22), V(0, 1.2, 1.48), V(0, 1.18, 1.7)], 5), [0.12, 0.075, 0.03], { seg: 7, col: d, col2: '#8a4630', w: HEAD }); g.ball(V(0, 1.28, 1.48), [0.075, 0.035, 0.16], { seg: 7, col: E, glow: 0.5, w: HEAD });
      pairs(s => {
        for (let i = 0; i < 4; i++) fang(g, (0.085 - i * 0.012) * s, 1.33 - i * 0.015, 1.48 + i * 0.09, 0.09); g.ball(V(0.03 * s, 1.36, 1.83), [0.015, 0.015, 0.02], { seg: 5, col: '#140a0c', w: HEAD });
        g.tube(curve([V(0.1 * s, 1.56, 1.2), V(0.2 * s, 1.78, 0.95), V(0.24 * s, 1.76, 0.56)], 6), [0.065, 0.048, 0.004], { seg: 6, col: '#6a4a3c', col2: '#f0d8b0', ridge: 0.12, twist: 16, w: HEAD }); g.tube([V(0.16 * s, 1.44, 1.2), V(0.32 * s, 1.5, 1)], [0.045, 0.004], { seg: 5, col: '#6a4a3c', col2: '#f0d8b0', w: HEAD });
        // wings: an arm, a thumb, four long fingers and torn skin between them
        const arm = V(0.24 * s, 0.98, 0.4), el = V(1.05 * s, 1.38, 0.42), tips = [V(2.4 * s, 1.2, 0.5), V(2.22 * s, 1.05, -0.38), V(1.55 * s, 0.95, -0.92), V(0.85 * s, 0.85, -1), V(0.2 * s, 0.7, -0.55)], web = [el]; tips.forEach((t, i) => { web.push(t); if (i < 4) web.push(t.clone().lerp(tips[i + 1], 0.35).lerp(el, 0.2), t.clone().lerp(tips[i + 1], 0.62).lerp(el, 0.27)); });
        g.sheet(arm, web, { col: '#2c1218', col2: '#b04c26', glow: 0.1 }); g.tube(curve([arm, el, tips[0]], 6), [0.095, 0.07, 0.01], { seg: 6, col: d, col2: c, w: u => [u, 10, 0, 0] }); for (const t of tips.slice(1, 4)) g.tube(curve([el, el.clone().lerp(t, 0.5).add(V(0, 0.08, 0)), t], 4), [0.048, 0.032, 0.004], { seg: 5, col: d, col2: '#8a4630', w: u => [0.4 + u * 0.5, 10, 0, 0] }); g.tube([el, V(1.1 * s, 1.5, 0.64)], [0.05, 0.004], { seg: 5, col: '#f0d8b0', w: [0.45, 10, 0, 0] });
        g.tube(curve([V(0.17 * s, 0.62, -0.3), V(0.25 * s, 0.34, -0.42), V(0.22 * s, 0.14, -0.22)], 5), [0.13, 0.065, 0.045], { seg: 7, col: c, col2: d }); for (let i = -1; i < 2; i++) g.tube([V(0.22 * s, 0.14, -0.22), V((0.22 + i * 0.07) * s, 0.1, -0.08), V((0.22 + i * 0.08) * s, 0, -0.03)], [0.03, 0.022, 0.003], { seg: 4, col: d, col2: '#f0d8b0' });
      });
      for (let i = 0; i < 12; i++) { const u = i / 11, p = line[Math.round((1 - u) * 11)]; g.tube([V(0, p.y + fat(1 - u) * 0.8, p.z + 0.05), V(0, p.y + fat(1 - u) + 0.2 - 0.08 * u, p.z - 0.16)], [0.055, 0.004], { seg: 4, col: '#4a1c14', col2: E, glow: 0.45 }); }
      const tail = curve([V(0, 0.62, -0.62), V(0.12, 0.5, -1.3), V(-0.08, 0.62, -2.1)], 10), tw = u => [0, 0, 0, u]; g.tube(tail, u => 0.16 * (1 - 0.86 * u), { seg: 7, col: d, col2: c, w: tw }); fur(g, tail, u => 0.16 * (1 - 0.86 * u), 90, { col: '#381a1c', tip: '#a85a34', len: 0.11, arc: 2.2, lift: 0.12, wide: 0.42, w: tw }); g.sheet(V(-0.06, 0.6, -1.95), [V(-0.3, 0.64, -2.2), V(-0.08, 0.66, -2.6), V(0.14, 0.64, -2.2)], { col: '#8a3a1c', col2: E, glow: 0.35, w: [0, 0, 0, 1] });
      eye(g, 0.135, 1.5, 1.38, 0.05, '#ffe04a', d); return g;
    },
    // a wall of wool and horn, sparking where the curls touch
    ram() {
      const g = new Geo(), d = '#201c2c', E = '#c8a0ff'; reseed(166);
      const line = curve([V(0, 1, -0.95), V(0, 1.12, -0.3), V(0, 1.14, 0.45), V(0, 1.1, 0.8)], 12), fat = u => 0.22 + 0.46 * Math.sin(Math.min(1, u * 0.88 + 0.1) * 2.8) ** 0.7; g.tube(line, fat, { seg: 13, col: '#2c283a', col2: '#443e58' });
      // locks of wool, matted at the hem
      for (let i = 0; i < 44; i++) { const u = rand(0.04, 0.96), p = line[Math.round(u * 12)], a = rand(-2.1, 2.1), r = fat(u), k = rand(0.15, 0.25); g.ball(V(Math.sin(a) * r, p.y + Math.cos(a) * r, p.z + rand(-0.05, 0.05)), [k, k * 0.85, k], { seg: 7, col: '#443e58', col2: '#7a7492', bump: 0.35 }); }
      fur(g, line, u => fat(u) + 0.12, 560, { col: '#443e58', tip: '#8e88a6', len: (u, a) => 0.16 + 0.12 * Math.abs(Math.sin(a)), arc: 2.7, lift: 0.75, wide: 0.36 }); strands(g, 18, i => { const s = i % 2 ? 1 : -1, z = 0.7 - (i >> 1) * 0.18; return [V(0.52 * s, 0.82, z)]; }, { len: [0.2, 0.42], r: 0.06, col: '#4a445c', tip: '#8a84a0' });
      g.tube(curve([V(0, 1.24, 0.72), V(0, 1.24, 1.12), V(0, 1.02, 1.46), V(0, 0.9, 1.6)], 8), [0.34, 0.31, 0.21, 0.13], { seg: 11, col: d, col2: '#5a5268', w: HEAD }); g.tube([V(0, 0.98, 1.2), V(0, 0.84, 1.48)], [0.16, 0.08], { seg: 7, col: d, col2: '#3c364a', w: HEAD }); fur(g, curve([V(0, 1.36, 1.24), V(0, 1.42, 0.8)], 4), () => 0.2, 90, { col: '#4e4862', tip: '#9a94b2', len: 0.22, arc: 1.7, lift: 0.7, wide: 0.34, w: HEAD });
      pairs(s => {
        g.ball(V(0.06 * s, 0.93, 1.63), [0.03, 0.035, 0.025], { seg: 5, col: '#0a0810', w: HEAD }); ear(g, s, 0.26, 1.2, 0.98, 0.26, '#5a5268', d);
        const pts = []; for (let i = 0; i <= 30; i++) { const a = -0.6 + i / 30 * 5.6, r = 0.52 - i * 0.0105; pts.push(V((0.25 + i * 0.0145) * s, 1.3 + Math.cos(a) * r, 0.92 - Math.sin(a) * r)); } g.tube(pts, u => 0.2 * (1 - 0.88 * u) * (1 + 0.1 * Math.sin(u * 95)), { seg: 9, col: '#8a7a68', col2: '#e0d0ea', ridge: 0.08, twist: 12, w: HEAD }); g.tube(pts.slice(14).map(p => p.clone().add(V(0.02 * s, 0, 0))), u => 0.1 * (1 - 0.7 * u), { seg: 5, col: '#7a5ab8', col2: E, glow: 0.4, w: HEAD }); g.ball(pts[30], 0.075, { seg: 7, col: '#f0e0ff', glow: 1.2, w: HEAD });
      });
      for (const [s, z, ph] of STRIDE(0.55, -0.64)) leg(g, s, z, ph, { gap: 0.4, hip: 0.84, r: z > 0 ? 0.16 : 0.175, col: '#2c283a', top: d, foot: '#0e0b14', hoof: 1 }); g.ball(V(0, 1, -1.08), [0.12, 0.16, 0.12], { seg: 7, col: '#8a84a0', bump: 0.3, w: [0, 0, 0, 0.6] }); eye(g, 0.225, 1.29, 1.24, 0.05, '#ecd4ff', '#100c18'); return g;
    }
  };

  // bosses and friends keep their shapes and gain a coat
  const MORE = {
    wyrm(g) {
      reseed(170); const line = curve([V(0.5, 0.14, -4.2), V(-0.85, 0.36, -3.1), V(0.85, 0.52, -1.95), V(-0.55, 0.72, -0.75), V(0.1, 1.1, 0.2), V(0, 2.2, 0.75), V(0, 3.05, 0.9), V(0, 3.4, 1.35)], 34), fat = u => 0.1 + 0.56 * Math.sin(Math.min(1, u * 1.12 + 0.03) * 2.75) ** 0.9, sway = u => [0, 0, u > 0.72 ? (u - 0.72) * 3.2 : 0, u < 0.62 ? (0.62 - u) * 2.2 : 0];
      fur(g, line, fat, 1150, { col: '#335a80', tip: '#b4dcf0', len: u => 0.2 + 0.16 * Math.sin(u * 3), arc: 2.3, lift: 0.1, wide: 0.42, w: sway }); // plates of ice, laid like scales
      fur(g, curve([V(0, 3.5, 1.3), V(0, 3.2, 0.72), V(0, 2.4, 0.5), V(0, 1.5, 0.1)], 9), () => 0.34, 260, { col: '#4a7c9e', tip: '#b8dcec', len: 0.62, arc: 1.5, lift: 0.4, wide: 0.13, w: HEAD }); // a mane of hoarfrost
      strands(g, 20, i => [V(rand(-0.24, 0.24), 2.98 + rand(-0.06, 0.06), 1.2 + i * 0.045)], { len: [0.3, 0.8], r: 0.045, col: '#8cc0dc', tip: '#f4fdff', w: [0, 0, 1, 0.2] });
      for (let i = 0; i < 12; i++) { const y = 1.15 + i * 0.16, z = 0.62 + 0.42 * Math.sin(i * 0.2); g.ball(V(0, y, z + 0.2), [0.42 - i * 0.012, 0.13, 0.19], { seg: 9, col: '#4f7894', col2: '#8fb4c8', w: [0, 0, i / 14, 0] }); }
      pairs(s => { for (let i = 0; i < 6; i++) fang(g, (0.26 - i * 0.022) * s, 3.12 - i * 0.012, 1.55 + i * 0.13, i % 2 ? 0.14 : 0.24, '#f4fdff'); g.ball(V(0.09 * s, 3.28, 2.36), [0.035, 0.03, 0.04], { seg: 6, col: '#0c1c30', w: HEAD }); g.tube(curve([V(0.12 * s, 3.62, 1.95), V(0.36 * s, 3.68, 1.75), V(0.46 * s, 3.52, 1.4)], 5), [0.06, 0.1, 0.03], { seg: 6, col: '#28486c', col2: '#a8d0e8', w: HEAD }); });
    },
    king(g) {
      reseed(171); const back = curve([V(0, 0.8, -1.2), V(0, 1.45, -0.7), V(0, 2.2, 0.05), V(0, 2.4, 0.5)], 12), fat = u => 0.7 + 0.66 * Math.sin(Math.min(1, u * 0.95 + 0.04) * 2.7);
      fur(g, back, fat, 620, { col: '#12301f', tip: '#4a7a34', len: 0.42, arc: 1.9, lift: 0.18, wide: 0.22 });
      strands(g, 30, i => { const a = i / 30 * 6.283, s = Math.sin(a), c = Math.cos(a); return [V(s * 1.02, 1.5 + 0.25 * Math.cos(a * 3), -0.35 + c * 0.85)]; }, { len: [0.4, 1.1], r: 0.06, col: '#1c3c22', tip: '#6a9034', w: [0, 0, 0, 0.15] }); // weed trailing from its ribs
      pairs(s => {
        strands(g, 14, i => [V((0.95 + (i % 4) * 0.13) * s, 1.95 - (i % 3) * 0.14, 0.1 + i * 0.055)], { len: [0.5, 1.2], r: 0.055, col: '#1c3c22', tip: '#7a9a3a', w: [0.25, s > 0 ? 0 : Math.PI, 0, 0.1] });
        for (let i = 0; i < 4; i++) g.tube(curve([V((1.02 + i * 0.12) * s, 0.2, 1.08), V((1 + i * 0.15) * s, 0.2, 1.4), V((1 + i * 0.16) * s, 0.02, 1.58)], 4), [0.12, 0.1, 0.03], { seg: 6, col: '#2c5a4a', col2: '#8aa07a', w: [1.75, s > 0 ? 0 : Math.PI, 0, 0] }); // knuckles
        for (let i = 0; i < 9; i++) { const k = rand(0.06, 0.13), a = rand(0, 1.6); g.tube([V((1.05 + 0.42 * Math.sin(a)) * s, 2.1 + 0.4 * Math.cos(a), 0.5 - i * 0.06), V((1.05 + 0.6 * Math.sin(a)) * s, 2.1 + 0.6 * Math.cos(a), 0.5 - i * 0.06)], [k, k * 0.55], { seg: 7, col: '#5a6a58', col2: '#b4bc9c' }); } // barnacles
        g.tube(curve([V(0.08 * s, 2.9, 1.52), V(0.28 * s, 2.92, 1.5), V(0.46 * s, 2.72, 1.32)], 5), [0.07, 0.11, 0.05], { seg: 7, col: '#0e2019', col2: '#2c5a4a', w: HEAD }); for (let i = 0; i < 4; i++) g.tube([V((0.08 + i * 0.09) * s, 2.24, 1.62 - i * 0.05), V((0.08 + i * 0.09) * s, 2.42, 1.64 - i * 0.05)], [0.035, 0.004], { seg: 4, col: '#c8d0a8', w: HEAD });
      });
    },
    roc(g) {
      reseed(172); const line = curve([V(0, 1.45, -1.25), V(0, 1.7, -0.4), V(0, 1.95, 0.45), V(0, 2.3, 0.95)], 12), fat = u => 0.24 + 0.46 * Math.sin(Math.min(1, u * 0.95 + 0.02) * 2.75);
      fur(g, line, fat, 560, { col: '#251c44', tip: '#7a66b4', len: 0.4, arc: 2.8, lift: 0.14, wide: 0.32 }); fur(g, curve([V(0, 2.15, 0.8), V(0, 2.75, 1.18), V(0, 3, 1.5)], 6), u => 0.38 - 0.03 * u, 300, { col: '#4c3e78', tip: '#c0aae8', len: 0.34, arc: 2.8, lift: 0.35, wide: 0.24, w: HEAD });
      pairs(s => {
        // a second course of feathers along the arm of each wing
        for (let i = 0; i < 16; i++) { const u = i / 15, x = 0.5 + u * 2.9, y = 2.2 + 0.36 * Math.sin(u * 2.4), z = 0.62 - 0.12 * u, l = 0.7 - 0.2 * u, w = [0.05 + u * 0.72, 10, 0, 0]; for (const [k, dy] of [[1, 0.06], [0.55, 0.13]]) g.sheet(V(x * s, y + dy, z), [V((x - 0.13) * s, y + dy - 0.02, z - l * k * 0.7), V((x + 0.08) * s, y + dy - 0.05, z - l * k), V((x + 0.17) * s, y + dy - 0.02, z - l * k * 0.7)], { col: k === 1 ? '#3c3068' : '#5a4a90', col2: k === 1 ? '#7a66b4' : '#a894dc', w }); }
        fur(g, [V(0.28 * s, 1.5, -0.05), V(0.33 * s, 1, 0.05)], () => 0.18, 60, { col: '#251c44', tip: '#6450a4', len: 0.3, arc: 3.1, lift: 0.1, wide: 0.3 }); g.ball(V(0.08 * s, 3, 1.98), [0.02, 0.03, 0.05], { seg: 5, col: '#3a2410', w: HEAD }); g.tube(curve([V(0.12 * s, 3.18, 1.86), V(0.28 * s, 3.16, 1.7), V(0.36 * s, 3.04, 1.4)], 5), [0.05, 0.08, 0.02], { seg: 6, col: '#1c1634', col2: '#4c3e78', w: HEAD });
      });
    },
    moth(g, path, stage) {
      reseed(173); const [a, b] = { frost: ['#6fa8cc', '#f0fbff'], storm: ['#5a4090', '#d0b4ff'] }[path] || ['#8a92c0', '#f4f6ff'], w = 1 + 0.16 * stage;
      fur(g, curve([V(0, 0.5, -0.45), V(0, 0.64, -0.05), V(0, 0.76, 0.32)], 7), u => 0.12 + 0.1 * u, 210, { col: a, tip: b, len: u => 0.12 + 0.12 * u, arc: 2.9, lift: 0.6 });
      pairs(s => {
        for (let i = 0; i < 6; i++) { const t = V((0.7 + 0.12 * i) * s * w, 1.13 + 0.015 * i, (0.72 - i * 0.14) * w); g.tube([V(0.12 * s, 0.77, 0.24), t], [0.014, 0.004], { seg: 3, col: a, col2: b, w: u => [u * 0.62, 10, 0, 0] }); }
        for (let i = 0; i < 6; i++) { const u = 0.3 + i * 0.13, p = V((0.06 + 0.36 * u) * s, 1 + 0.38 * Math.sin(u * 1.57), 0.52 + 0.43 * u); g.tube([p, V(p.x + 0.09 * s, p.y + 0.07, p.z - 0.05)], [0.012, 0.003], { seg: 3, col: b, w: HEAD }); g.tube([p, V(p.x - 0.07 * s, p.y + 0.09, p.z + 0.03)], [0.012, 0.003], { seg: 3, col: b, w: HEAD }); }
        for (let i = 0; i < 3; i++) g.tube(curve([V(0.1 * s, 0.6, 0.3 - i * 0.12), V(0.26 * s, 0.46, 0.36 - i * 0.18), V(0.22 * s, 0.26, 0.4 - i * 0.2)], 4), [0.022, 0.016, 0.005], { seg: 4, col: a });
      });
    },
    kit(g, path) {
      reseed(174); const [a, b] = { frost: ['#6a98bc', '#f0faff'], storm: ['#4a3a7a', '#bca4ee'] }[path] || ['#a8907c', '#fff6ec'];
      fur(g, curve([V(0, 0.6, -0.55), V(0, 0.64, -0.1), V(0, 0.72, 0.35)], 8), u => 0.21 + 0.07 * Math.sin(u * 3), 270, { col: a, tip: b, len: 0.16, arc: 2.7, lift: 0.35 }); fur(g, curve([V(0, 1.02, 0.66), V(0, 0.96, 0.48), V(0, 0.78, 0.36)], 5), u => 0.23 + 0.04 * u, 170, { col: a, tip: b, len: u => 0.1 + 0.16 * u, arc: 2.9, lift: 0.4, w: HEAD });
      if (path !== 'storm') fur(g, curve([V(0, 0.64, -0.5), V(0, 0.72, -1.05), V(0, 1.15, -1.5)], 8), u => 0.1 + 0.2 * Math.sin(u * 2.9), 230, { col: a, tip: '#ffffff', len: 0.24, arc: 3.1, lift: 0.3, w: u => [0, 0, 0, u] });
      pairs(s => { for (let i = 0; i < 3; i++) g.tube([V(0.07 * s, 0.92, 0.95), V(0.33 * s, 0.97 - i * 0.05, 0.94)], [0.008, 0.002], { seg: 3, col: '#ffffff', w: HEAD }); });
    },
    mud(g, path) {
      reseed(175); const [a, b] = { tide: ['#1c5064', '#6ac4c0'], frost: ['#5a7a92', '#dcf0fa'] }[path] || ['#4e3c28', '#b09468'];
      fur(g, curve([V(0, 0.44, -0.95), V(0, 0.52, -0.35), V(0, 0.54, 0.35), V(0, 0.62, 0.8)], 11), u => 0.25 + 0.15 * Math.sin(u * 3), 380, { col: a, tip: b, len: 0.15, arc: 2.3, lift: 0.12, wide: 0.24 }); fur(g, curve([V(0, 0.76, 1.12), V(0, 0.76, 0.85)], 4), () => 0.27, 90, { col: a, tip: b, len: 0.12, arc: 2.1, lift: 0.16, w: HEAD });
      pairs(s => { for (const z of [0.45, -0.5]) for (let i = -1; i < 2; i++) g.tube([V(0.32 * s + i * 0.05, 0.06, z + 0.1), V(0.34 * s + i * 0.1, 0.02, z + 0.27)], [0.035, 0.012], { seg: 4, col: '#3a2e24', w: [0.42, (s > 0) === (z > 0) ? 0 : Math.PI, 0, 0] }); }); for (let i = 0; i < 5; i++) g.tube([V(-0.2, 0.37 + 0.01 * i, -1.25 - i * 0.14), V(0, 0.45, -1.28 - i * 0.14), V(0.2, 0.37 + 0.01 * i, -1.25 - i * 0.14)], [0.006, 0.02, 0.006], { seg: 3, col: '#241a12', w: [0, 0, 0, 0.5 + i * 0.1] });
    },
    crag(g, path, stage) {
      reseed(176); const [a, b] = { ember: ['#5a2a22', '#d08850'], storm: ['#483e68', '#c4b8ea'] }[path] || ['#8a6050', '#f4dcc8'];
      fur(g, curve([V(0, 0.78, -0.55), V(0, 0.82, -0.05), V(0, 0.88, 0.42)], 8), u => 0.27 + 0.06 * Math.sin(u * 3), path === 'ember' && stage > 1 ? 150 : 290, { col: a, tip: b, len: (u, t) => 0.14 + 0.14 * Math.abs(Math.sin(t)), arc: 2.7, lift: 0.3 }); fur(g, curve([V(0, 1.2, 0.58), V(0, 0.92, 0.38)], 4), () => 0.21, 120, { col: a, tip: b, len: 0.2, arc: 2.8, lift: 0.35, w: HEAD });
      strands(g, 5, i => [V((i - 2) * 0.025, 1.04, 0.95)], { len: [0.16, 0.32], r: 0.025, col: b, tip: '#ffffff', w: HEAD }); pairs(s => g.ball(V(0.045 * s, 1.1, 1.13), [0.018, 0.02, 0.015], { seg: 5, col: '#1a0e10', w: HEAD }));
    }
  };

  // ---------- the woods ----------
  // roots that grip the ground at the foot of a tree
  const grip = (g, n, r, l, far, bark) => circle(n, (c0, s0, i, a0) => { const a = a0 + rand(-0.3, 0.3), c = Math.cos(a), s = Math.sin(a), k = l * rand(0.8, 1.2); g.tube(curve([V(c * r * 0.4, 1, s * r * 0.4), V(c * r * 1.3, 0.35, s * r * 1.3), V(c * k, -0.25, s * k)], far ? 3 : 6), [r * 0.55, r * 0.4, 0.03], { ...bark, seg: far ? 4 : 6 }); });
  const WOODS = {
    // firs bowed under snow, and one long dead and glazed with ice
    rime(g, k, leaf, far) {
      if (k === 1) {
        const bark = { seg: far ? 6 : 10, col: '#1e3450', col2: '#6a9abc', ridge: 0.2, ribs: 5, twist: 4, bump: 0.08 }; g.tube(curve([V(0, -0.4, 0), V(0.25, 2.2, 0), V(-0.15, 4.4, 0.2), V(0.35, 6.4, 0)], far ? 6 : 12), u => 0.4 * (1 - 0.92 * u), bark); grip(g, 5, 0.42, 1.3, far, bark);
        for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1.8 + i * 0.45, l = 1.8 - i * 0.13, c = Math.cos(a), s = Math.sin(a), arm = curve([V(0.1, y, 0), V(c * l * 0.6, y + 0.3, s * l * 0.6), V(c * l, y + 1, s * l)], far ? 3 : 6); g.tube(arm, [0.14, 0.075, 0.005], { ...bark, seg: far ? 4 : 6 }); g.ball(V(c * l * 0.5, y + 0.36, s * l * 0.5), [0.3, 0.07, 0.3], { seg: 6, col: '#6f98b4', col2: '#b4d2e2', bump: 0.2 }); if (!far) for (const t of [-0.6, 0.6]) g.tube([V(c * l * 0.6, y + 0.3, s * l * 0.6), V(c * l * 0.85 - s * t, y + 0.85, s * l * 0.85 + c * t)], [0.05, 0.004], { seg: 4, col: '#2a4a6c', col2: '#8cb8d2' }); for (let j = 0; j < (far ? 1 : 4); j++) { const u = 0.4 + j * 0.14; g.crystal(V(c * l * u, y + 0.2 + u * 0.3, s * l * u), V(0, -1, 0), rand(0.25, 0.7), 0.045, { col: '#5f9cc8', sides: far ? 3 : 4 }); } }
        return;
      }
      const wide = k ? 1.5 : 2, bark = { seg: far ? 5 : 9, col: '#0f1628', col2: '#24324a', ridge: 0.18, ribs: 5 }, tiers = far ? 6 : 8; g.tube([V(0, -0.4, 0), V(0.05, 3, 0), V(0, 6.9, 0)], [0.36, 0.22, 0.03], bark); grip(g, 5, 0.38, 1.1, far, bark);
      for (let i = 0; i < tiers; i++) { const u = i / (tiers - 1), n = far ? 5 : 7, R = wide * (1 - u * 0.86), y = 1.45 + u * 5.1; if (far) g.tube([V(0, y - 0.5, 0), V(0, y + 0.7, 0)], [R * 0.72, 0.05], { seg: 6, col: '#091a2e', col2: '#173450', w: [0.3, 0, 0, 0] });
        for (let j = 0; j < n; j++) { const a = j / n * 6.283 + i * 0.9, c = Math.cos(a), s = Math.sin(a), l = R * rand(0.85, 1.15), at = V(c * l * 0.62, y - 0.12 * R, s * l * 0.62), many = Math.max(3, Math.round(leaf / (tiers * n) * (far ? 0.65 : 1.1))); if (!far) g.tube(curve([V(0, y + 0.2, 0), V(c * l * 0.5, y + 0.1, s * l * 0.5), V(c * l, y - 0.42 * R, s * l)], 4), [0.08, 0.05, 0.01], { seg: 4, col: '#0f1628', w: q => [q * 0.4, 0, 0, 0] });
          g.leaves(at, [l * 0.5, 0.26, l * 0.5], many, far ? 0.5 : 0.36, ['#123450', '#1d4a68', '#0c2440'], { wind: 0.4 }); g.leaves(V(at.x, at.y + 0.2, at.z), [l * 0.46, 0.12, l * 0.46], Math.ceil(many * 0.8), far ? 0.5 : 0.36, ['#8fb8d4', '#c4dcec', '#6f9cbc'], { wind: 0.4 }); } }
    },
    // swamp trees on stilts, their crowns wide and dripping
    mire(g, k, leaf, far) {
      const h = [3.6, 4.6, 2.9][k], lean = [0.5, -0.3, 0.9][k], top = V(lean, h, 0.2), cols = [['#1c4a24', '#2f6a2a', '#123a24', '#4a7a2a'], ['#14402e', '#1f5a3c', '#0e3026', '#3a7048'], ['#3a5a1c', '#55782a', '#24441c', '#6a8a30']][k], bark = { seg: far ? 6 : 11, col: '#10170f', col2: '#2c3820', ridge: 0.2, ribs: 5, twist: 3, bump: 0.12 };
      g.tube(curve([V(0, 0.9, 0), V(lean * 0.2 - 0.2, h * 0.6, 0.1), top], far ? 5 : 10), u => 0.46 * (1 - 0.45 * u), bark);
      const stilts = far ? 6 : 10; for (let i = 0; i < stilts; i++) { const a = i / stilts * 6.283 + rand(-0.2, 0.2), c = Math.cos(a), s = Math.sin(a), l = rand(0.9, 1.8), y = rand(1.1, 1.7); g.tube(curve([V(c * 0.15, y, s * 0.15), V(c * l * 0.65, y * 0.85, s * l * 0.65), V(c * l, -0.35, s * l)], far ? 3 : 7), [0.17, 0.12, 0.08], { ...bark, seg: far ? 4 : 6, ribs: 3 }); }
      if (!far) { for (let i = 0; i < 4; i++) g.ball(V(lean * 0.2 + Math.cos(i * 1.4) * 0.42, 1.7 + i * 0.32, Math.sin(i * 1.4) * 0.42), [0.24, 0.05, 0.24], { seg: 7, col: '#4a4a24', col2: '#a09a5a' }); g.ball(V(0, 1.35, 0), [0.6, 0.22, 0.6], { seg: 9, col: '#122a14', col2: '#3c6428', bump: 0.3 }); }
      const n = far ? 5 : 7; for (let i = 0; i < n; i++) { const a = i * 6.283 / (n - 1), r = i ? rand(1.2, 1.65) : 0, c = V(top.x + Math.cos(a) * r, top.y + rand(0, 0.55), top.z + Math.sin(a) * r), q = rand(0.95, 1.35) * (far ? 1.12 : 1); if (i) g.tube(curve([V(lean * 0.6, h * 0.72, 0.1), V((c.x + lean) / 2, h * 0.92, c.z / 2), c], far ? 2 : 5), [0.2, 0.12, 0.06], { ...bark, seg: far ? 4 : 6 });
        g.ball(c, [q * 0.92, q * 0.4, q * 0.92], { seg: 7, bump: 0.2, col: '#08160e', col2: cols[0], w: [0.5, 0, 0, 0] }); g.leaves(c, [q * 1.1, q * 0.5, q * 1.1], Math.round(leaf / n * 0.8), far ? 0.44 : 0.33, cols, { wind: 0.7 }); if (!far) g.leaves(V(c.x, c.y + 0.16, c.z), [q * 1.15, q * 0.42, q * 1.15], Math.round(leaf / n * 0.4), 0.25, [cols[1], cols[3]], { wind: 0.9 });
        for (let j = 0; j < (far ? 2 : 6); j++) { const b = a + j * (far ? 1.1 : 1.05), x = c.x + Math.cos(b) * q * 0.95, z = c.z + Math.sin(b) * q * 0.95, l = rand(0.8, 2.3); g.tube([V(x, c.y, z), V(x + 0.08, c.y - l * 0.5, z), V(x, c.y - l, z)], far ? [0.1, 0.07, 0.01] : [0.05, 0.075, 0.006], { seg: far ? 3 : 4, col: '#26401c', col2: '#7a8f4a', w: u => [0.3 + 1.5 * u, 0, 0, 0] }); } }
    },
    // wind has the crag: thorn trees bent flat one way, and pillars of standing rock
    crag(g, k, leaf, far) {
      if (k === 2) { // laid down in beds, cracked, with lichen on the ledges
        for (const [x, z, s] of [[0, 0, 1], [0.95, 0.35, 0.62], [-0.75, 0.5, 0.42]]) { const beds = far ? 5 : Math.round(9 * Math.sqrt(s)), h = 5.8 * s; let y = -0.4; for (let i = 0; i < beds; i++) { const u = i / beds, t = h / beds * rand(0.45, 1.6), r = 0.88 * s * (1 - 0.55 * u) * rand(0.8, 1.16), X = x + u * 0.4 + rand(-0.13, 0.13) * s, Z = z + rand(-0.13, 0.13) * s, q = rand(-0.12, 0.12) * s; g.tube([V(X, y - 0.1, Z), V(X + q * 0.2, y + t * 0.1, Z), V(X + q, y + t * 0.9, Z + q), V(X + q, y + t, Z + q)], [r * 0.95, r, r * 0.9, r * 0.74], { seg: 5 + i % 2, flat: i % 3 ? 1.15 : 0.85, col: i % 2 ? '#221b26' : '#181320', col2: i % 2 ? '#54443f' : '#3e3238', bump: 0.18 }); if (!far && i % 2) g.ball(V(X + r * 0.5, y + t, Z + r * 0.3), [r * 0.55, 0.05, r * 0.5], { seg: 7, col: '#4a4420', col2: '#8f8238', bump: 0.3 }); y += t * 0.94; } } return; }
      const cols = k ? ['#7a4a1c', '#a06a24', '#4a2c18', '#5e3a1a'] : ['#5e2c1c', '#86421e', '#3a1c18', '#9a5a22'], h = k ? 3.5 : 2.6, bark = { seg: far ? 6 : 11, col: '#140f16', col2: '#46302c', ridge: 0.24, ribs: 4, twist: 7, bump: 0.1 }, line = curve([V(0, -0.4, 0), V(-0.2, h * 0.45, 0), V(0.5, h * 0.85, 0.1), V(2, h, 0.2)], 10); g.tube(line, u => 0.44 * (1 - 0.78 * u), bark); grip(g, far ? 5 : 8, 0.46, 1.5, far, bark);
      for (let i = 0; i < (far ? 6 : 9); i++) { const p = line[3 + i % 7], s = i % 2 ? 1 : -1, l = rand(0.9, 1.6), end = p.clone().add(V(l * 1.25, rand(0.3, 1), s * l * 0.75)), arm = curve([p, p.clone().lerp(end, 0.5).add(V(0, 0.28, 0)), end], far ? 3 : 6); g.tube(arm, [0.14, 0.08, 0.03], { ...bark, seg: far ? 4 : 6 }); const r = rand(0.65, 0.95);
        g.ball(end, [r * 1.2, r * 0.26, r * 0.72], { seg: 7, bump: 0.2, col: '#120a0e', col2: cols[2], w: [0.5, 0, 0, 0] }); g.leaves(end, [r * 1.55, r * 0.36, r * 0.95], Math.round(leaf / (far ? 7 : 8)), far ? 0.4 : 0.27, cols, { wind: 0.9 });
        if (!far) for (let j = 1; j < 6; j++) { const q = arm[j], t = j % 2 ? 1 : -1; g.tube([q, V(q.x - 0.08, q.y + 0.24 * t, q.z + 0.12 * s)], [0.028, 0.003], { seg: 3, col: '#46302c', col2: '#b08a5a' }); } }
    }
  };

  // ---------- what lies on the ground: low, dull, in patches, and never like anything you gather ----------
  // blades from one root: sedge, reeds, dry grass
  const tuft = (n, h, spread, wide, a, b) => { const g = new Geo(), A = hex(a), B = hex(b); for (let i = 0; i < n; i++) { const t = i * 2.4, c = Math.cos(t), s = Math.sin(t), l = h * rand(0.65, 1.15), o = spread * rand(0.4, 1.2), r = rand(0, 0.12), N = [c * 0.3, 1, s * 0.3], w = u => [0.5 * u, 0, 0, 0], q = [[-1, 0, 0], [1, 0, 0], [-0.7, 0.6, 0.35], [0.7, 0.6, 0.35], [0, 1, 1]].map(([x, y, k]) => g.vert(c * (r + o * k) - s * wide * x, l * y * (1 - 0.18 * k * k), s * (r + o * k) + c * wide * x, {}, mixc(A, B, y), w(y), N)); g.i.push(q[0], q[1], q[2], q[1], q[3], q[2], q[2], q[3], q[4]); } return g; };
  const stones = (list, a, b, cap) => { const g = new Geo(); for (const [x, z, r] of list) { g.ball(V(x, r * 0.3, z), [r * 1.1, r * 0.75, r], { seg: Geo.lite ? 13 : 9, col: a, col2: b, bump: 0.28 }); if (cap) g.ball(V(x, r * 0.62, z), [r * 0.86, r * 0.44, r * 0.8], { seg: Geo.lite ? 11 : 8, col: cap[0], col2: cap[1], bump: 0.22 }); } return g; };
  const log = (a, b, cap) => { const g = new Geo(); g.tube(curve([V(-1.5, 0.18, 0), V(0, 0.28, 0.12), V(1.4, 0.16, -0.05)], 8), u => 0.32 - 0.08 * u, { seg: 10, col: a, col2: b, ridge: 0.16, ribs: 6, twist: 2, bump: 0.12 }); g.tube([V(0.3, 0.4, 0.1), V(0.7, 0.95, 0.3)], [0.12, 0.04], { seg: 6, col: a }); g.tube([V(-0.6, 0.35, 0), V(-0.8, 0.8, -0.35)], [0.09, 0.02], { seg: 5, col: a }); g.ball(V(-0.3, 0.5, 0.05), [0.95, 0.13, 0.27], { seg: 9, col: cap[0], col2: cap[1], bump: 0.22 }); return g; };
  const PILE = [[0, 0, 0.62], [0.75, 0.25, 0.36], [-0.5, 0.5, 0.28]];
  // each: model, how many, smallest and largest, and where: 'dry', 'wet' or anywhere
  const FLOORS = {
    rime() { reseed(181); const drift = new Geo(); drift.ball(V(0, -0.05, 0), [1.5, 0.34, 0.95], { seg: 11, col: '#4a708e', col2: '#8cb0c8', bump: 0.12 }); drift.ball(V(1.1, -0.08, 0.4), [0.8, 0.22, 0.6], { seg: 8, col: '#4a708e', col2: '#84a8c0', bump: 0.12 }); return [[tuft(16, 0.6, 0.32, 0.03, '#1c3850', '#9cc0d4'), 260, 0.7, 1.5], [drift, 60, 0.6, 1.5], [log('#141c2e', '#33465e', ['#6f98b4', '#b4d2e2']), 15, 0.8, 1.4], [stones(PILE, '#121e32', '#3a5674', ['#6a92ae', '#a8c8da']), 50, 0.6, 1.5]]; },
    mire() {
      reseed(182); const pads = new Geo(), knees = new Geo(), caps = new Geo(), reeds = tuft(13, 1.7, 0.4, 0.035, '#12301a', '#6a8a34'); circle(6, (c, s, i) => { const R = 0.32 + 0.1 * (i % 3), x = c * (0.55 + 0.25 * (i % 2)), z = s * (0.55 + 0.25 * (i % 2)), col = hex(i % 2 ? '#1f4a22' : '#3a6428'), m = pads.vert(x, 0.075, z, {}, col.map(v => v * 0.6), [0, 0, 0, 0], [0, 1, 0]); let last = null; for (let j = 0; j <= 9; j++) { const a = i + 0.25 + j / 9 * 5.8, v = pads.vert(x + Math.cos(a) * R, 0.09 + 0.015 * (j % 2), z + Math.sin(a) * R, {}, col, [0, 0, 0, 0], [0, 1, 0]); if (last !== null) pads.i.push(m, v, last); last = v; } });
      for (let i = 0; i < 5; i++) { const x = rand(-0.8, 0.8), z = rand(-0.6, 0.6), a = rand(0, 6), l = rand(0.4, 0.8); knees.tube(curve([V(x, -0.15, z), V(x + Math.cos(a) * l * 0.5, rand(0.35, 0.7), z + Math.sin(a) * l * 0.5), V(x + Math.cos(a) * l, -0.15, z + Math.sin(a) * l)], 6), [0.09, 0.11, 0.07], { seg: 6, col: '#141c12', col2: '#38482a', bump: 0.15 }); }
      for (const [x, z, h, r] of [[0, 0, 0.3, 0.22], [0.26, 0.1, 0.2, 0.15], [-0.18, 0.2, 0.16, 0.12]]) { caps.tube([V(x, -0.05, z), V(x, h, z)], [0.05, 0.035], { seg: 5, col: '#6a6a4a' }); caps.tube([V(x, h - 0.04, z), V(x, h + r * 0.3, z), V(x, h + r * 0.6, z)], [r, r * 0.8, 0.01], { seg: 9, col: '#3a3418', col2: '#7a6c34' }); }
      return [[pads, 150, 0.8, 1.7, 'wet'], [reeds, 190, 0.7, 1.4, 'edge'], [tuft(9, 0.6, 0.6, 0.075, '#12321a', '#3f7030'), 180, 0.8, 1.5, 'dry'], [knees, 40, 0.8, 1.5], [log('#12180f', '#2c3820', ['#1a3a18', '#4a7430']), 18, 0.8, 1.5], [caps, 40, 0.8, 1.5, 'dry']];
    },
    crag() {
      reseed(183); const slate = new Geo(), brush = new Geo(); for (let i = 0; i < 5; i++) { const x = rand(-0.6, 0.6), z = rand(-0.5, 0.5), h = rand(0.4, 1), t = rand(-0.25, 0.5); slate.tube([V(x, -0.2, z), V(x + t * 0.6, h * 0.7, z), V(x + t, h, z + 0.05)], [0.3, 0.26, 0.1], { seg: 5, flat: 0.32, col: '#16121c', col2: '#4e4242', bump: 0.15 }); }
      for (let i = 0; i < 9; i++) { const a = i * 0.7, c = Math.cos(a), s = Math.sin(a), l = rand(0.5, 0.9), m = V(c * l * 0.5, rand(0.35, 0.6), s * l * 0.5); brush.tube([V(0, -0.05, 0), m, V(c * l, rand(0.5, 0.85), s * l)], [0.035, 0.025, 0.003], { seg: 4, col: '#241a1c', col2: '#7a5a3a' }); brush.tube([m, V(m.x - s * 0.25, m.y + 0.28, m.z + c * 0.25)], [0.02, 0.003], { seg: 3, col: '#241a1c', col2: '#8a6a44' }); }
      return [[tuft(18, 0.55, 0.36, 0.028, '#2c1e16', '#a07838'), 280, 0.7, 1.5], [slate, 70, 0.6, 1.5], [brush, 75, 0.8, 1.5], [stones(PILE, '#15111a', '#4a3c3e', ['#2e2a1c', '#6a6234']), 55, 0.5, 1.4]];
    }
  };
  return { NEW, MORE, tree: (k, leaf, zone, far) => { reseed(300 + k * 47); const g = new Geo(); WOODS[zone](g, k, leaf, far); return g.build(); }, floor: zone => FLOORS[zone](), tuft, stones, PILE, WOODS };
}

// ---------- added to the ground shader, close to you only ----------
export const GROUND = {
  // ripples the wind left in the snow, and fir needles blown across it
  rime: `if(dist<70.){ float near=1.-smoothstep(45.,70.,dist), rp=sin(vW.x*2.1+vW.z*4.6+noise(vW.xz*.7)*7.); alb*=1.+.13*rp*(1.-ice)*near; n=normalize(n+vec3(.1*rp,0.,.2*rp)*(1.-ice)*near); vec2 id=floor(vW.xz*3.1), fr=fract(vW.xz*3.1)-.5; float a=hash(id)*6.28; fr+=(vec2(hash(id+3.),hash(id+7.))-.5)*.5; vec2 q=vec2(cos(a)*fr.x+sin(a)*fr.y,cos(a)*fr.y-sin(a)*fr.x); alb=mix(alb,vec3(.025,.05,.08),smoothstep(.035,.01,abs(q.y))*step(abs(q.x),.24)*step(.55,hash(id+1.))*(1.-ice)*.7*near); alb*=.86+.28*noise(vW.xz*8.); }`,
  // rotting leaves on the banks, duckweed on still water
  mire: `if(dist<70.){ float near=1.-smoothstep(45.,70.,dist); vec2 id=floor(vW.xz*2.7), fr=fract(vW.xz*2.7)-.5; float a=hash(id)*6.28; fr+=(vec2(hash(id+3.),hash(id+7.))-.5)*.5; vec2 q=vec2(cos(a)*fr.x+sin(a)*fr.y,cos(a)*fr.y-sin(a)*fr.x); float leaf=smoothstep(.02,-.03,abs(q.y)+q.x*q.x*1.1-.12)*step(.45,hash(id+1.))*(1.-wet); alb=mix(alb,mix(vec3(.07,.05,.015),vec3(.05,.075,.02),hash(id+9.))*(.6+3.*abs(q.y)),leaf*.85*near); alb*=mix(1.,.7+.6*noise(vW.xz*7.),near*(1.-wet));
    float weed=smoothstep(.56,.66,noise(vW.xz*.42+60.))*wet*near; vec2 wi=floor(vW.xz*7.), wf=fract(vW.xz*7.)-.5+(vec2(hash(wi+2.),hash(wi+6.))-.5)*.4; weed*=mix(smoothstep(.5,.36,length(wf))*step(.18,hash(wi)),.75,smoothstep(12.,34.,dist)); alb=mix(alb,vec3(.045,.11,.025)*(.65+.6*hash(wi+4.)),weed*.85); em*=1.-.8*weed; n=normalize(n+vec3(noise(vW.xz*6.)-.5,0.,noise(vW.xz*6.+9.)-.5)*.5*(1.-wet)*near); }`,
  // loose stones, and lichen where the slate is sheltered
  crag: `if(dist<70.){ float near=1.-smoothstep(45.,70.,dist); vec2 id=floor(vW.xz*2.4), fr=fract(vW.xz*2.4)-.5; fr+=(vec2(hash(id+3.),hash(id+7.))-.5)*.5; float r=.1+.16*hash(id+5.), k=smoothstep(r,r-.05,length(fr*vec2(1.,1.+.5*hash(id+2.))))*step(.5,hash(id+1.))*near; alb=mix(alb,vec3(.1,.078,.075)*(.5+hash(id+9.)),k*.85); n=normalize(n+vec3(fr.x,0.,fr.y)*k*3.);
    float moss=smoothstep(.6,.72,noise(vW.xz*.5+17.))*smoothstep(.35,.65,noise(vW.xz*5.)); alb=mix(alb,vec3(.13,.115,.03)*(.6+.7*noise(vW.xz*9.)),moss*.7*near); alb*=.82+.36*noise(vW.xz*7.); }`
};
