// Your tree, kept on this device. This key is the 3D game's own: the 2D game's save (glimmerwood-1) is never read or
// written here. Keep the key and v: 1, and only ever add optional fields, filled in by Sim.upgrade(). The shape is the
// same plain object G as the 2D save, so one can be brought across later. Its map differs (G.valley marks this one).
const KEY = 'glimmerwood-3d-1';
let seenAt = 0;
const stamp = () => { try { return +localStorage.getItem(KEY + '-at') || 0; } catch { return 0; } };
const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };

export function load() {
  const raw = read(); let G = null; seenAt = stamp(); if (!raw) return { G, bad: false };
  try { const o = JSON.parse(raw); if (o && o.v === 1 && o.valley && Array.isArray(o.nodes)) G = o; } catch { /* unreadable */ }
  if (!G) { try { localStorage.setItem(KEY + '-backup', raw); } catch { /* no room */ } return { G, bad: true }; }
  seenAt = Math.max(G.at || 0, seenAt); return { G, bad: false };
}
// 'ok', 'stale' when another tab has played on since, or 'off' when this browser keeps nothing
export function save(G) {
  try {
    if (stamp() > seenAt) return 'stale';
    G.at = Date.now(); seenAt = Math.max(seenAt, G.at); localStorage.setItem(KEY, JSON.stringify(G)); localStorage.setItem(KEY + '-at', seenAt); return 'ok';
  } catch { return 'off'; }
}
export const setting = (k, v) => { try { if (v === undefined) return localStorage.getItem('glimmerwood-3d-' + k); localStorage.setItem('glimmerwood-3d-' + k, v); } catch { /* not kept */ } return null; };
