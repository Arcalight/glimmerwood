// A new valley each time: treasures, dens and the boss lie in every direction from your tree.
// Sim reads a zone's layout from ZONES[id] when it plants the zone, so this only has to fill those lists first.
import { LAYOUT } from './places.js';
const { TRUNK, ZONES } = Sim, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
export function newValley(id = 'glimmer') {
  const L = LAYOUT[id], [one, two] = L.pair, all = [], gap = { boss: 300, den: 210 };
  const put = (list, k, angle, r, need = 150) => { const o = { x: TRUNK.x + Math.cos(angle) * r, y: TRUNK.y + Math.sin(angle) * r, need }; all.push(o); list.push([k, Math.round(o.x), Math.round(o.y)]); return o; };
  // try places until one is clear of everything else, easing off if the valley is crowded
  const place = (list, k, near, far, need = 150, mid = 0, spread = Math.PI) => { for (let i = 0; ; i++) { const a = mid + rnd(-spread, spread), r = Math.sqrt(rnd(near * near, far * far)), x = TRUNK.x + Math.cos(a) * r, y = TRUNK.y + Math.sin(a) * r, ease = Math.max(0, 1 - i / 400); if (all.every(o => Math.hypot(o.x - x, o.y - y) > Math.max(need, o.need) * ease)) return put(list, k, a, r, need); } };
  const deposits = [], lairs = [], finds = [], turn = Math.random() < 0.5 ? 1 : -1; let a = rnd(0, TAU);
  // on the shore, one of your first two ambers stands on low ground and the other on high, so the tide matters from the start
  if (ZONES[id].tides) { const wet = (b, r) => Sim.Shore.low({ x: TRUNK.x + Math.cos(b) * r, y: TRUNK.y + Math.sin(b) * r }); for (let i = 0; i < 300 && wet(a, 200) === wet(a + 4.1 * turn, 230); i++) a = rnd(0, TAU); }
  // within your first reach: amber toward a companion's nest, a sap spring, more amber
  put(deposits, 'amber', a, 200); put(finds, L.friend[0], a + 0.12 * turn, L.friend[1]); put(deposits, 'sap', a + 2 * turn, 215); put(deposits, 'amber', a + 4.1 * turn, 230);
  // the next ring out, one thing in each direction, so every early branch finds something (honeycomb has a gnawer on it)
  L.ring.forEach((k, i) => put(deposits, k, a + (0.75 + i * 1.18) * turn, rnd(340, 470), 120));
  const lair = place(finds, 'boss', 1080, 1300, gap.boss);
  // in the Underdark Garden, lantern caps stand around the boss: one toward your tree, one to either side
  if (L.watched) { const back = Math.atan2(TRUNK.y - lair.y, TRUNK.x - lair.x); for (const off of [0, 1.7, -1.7]) { const o = { x: lair.x + Math.cos(back + off) * L.watched, y: lair.y + Math.sin(back + off) * L.watched, need: 120 }; o.x = Math.max(120, Math.min(2880, o.x)); o.y = Math.max(120, Math.min(2880, o.y)); all.push(o); deposits.push(['lamp', Math.round(o.x), Math.round(o.y)]); } }
  // one crystal lies on one side of the valley and the other across from it, but which side is anyone's guess
  const first = rnd(0, TAU), way = side => first + (side ? Math.PI : 0);
  for (const k in L.dens) for (let i = 0; i < L.dens[k]; i++) place(lairs, k, k === 'gnaw' ? 580 : 760, 1300, gap.den, way(L.side[k]), k === 'gnaw' ? Math.PI : 1.4);
  if (L.other) place(finds, L.other, 620, 900); place(finds, 'stone', 900, 1300); place(finds, 'stone', 900, 1300);
  for (const k in L.more) { const pair = k === one || k === two; for (let i = 0; i < L.more[k]; i++) place(deposits, k, pair ? 600 : { amber: 420, honey: 440, sap: 500, lamp: 560 }[k], 1330, 150, way(k === two), pair ? 1.45 : Math.PI); }
  Object.assign(ZONES[id], { deposits, lairs, finds });
  return { a, turn };
}
