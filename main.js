// Glimmerwood in 3D: all four zones. The rules are the 2D game's own, in valleys that lie all around you.
// Saved under its own key (save.js); the 2D game's save is never read or written.
import * as THREE from 'three';
import { eye, U, S, wx, wz, mx, my, ground, updateSeen, snapSeen, lit, tintTo, Post, HALF, COLS, ROWS } from './look.js';
import { PLACES } from './places.js';
import { World, warm } from './world.js';
import { seatOf } from './landing.js';
import { Life, NEAR, formOf, ELEMENT } from './life.js';
import { Fall, WORDS, cast, puppet } from './fall.js';
import { newValley } from './valley.js';
import { Grove } from './grove.js';
import { makePanels, COL } from './panels.js';
import { WOVEN } from './shapes.js';
import { makeTale } from './tale.js';
import * as Save from './save.js';

const $ = id => document.getElementById(id), { TRUNK, POWERS } = Sim, touch = matchMedia('(pointer:coarse)').matches;
const Q = {
  low: { near: 0, rich: 0, name: 'Low', px: 1, min: 0.7, aa: 0, bloom: 4, ground: 110, grass: 6000, tile: 46, inner: 46, outer: 80, leaf: 170, caps: 50, mist: 70, crown: 3600, sparks: 500, flies: 90 },
  medium: { near: 24, rich: 0, name: 'Medium', px: 1.6, min: 0.8, aa: 2, bloom: 5, ground: 150, grass: 16000, tile: 56, inner: 64, outer: 130, leaf: 300, caps: 110, mist: 130, crown: 6500, sparks: 900, flies: 160 },
  high: { near: 42, rich: 1, name: 'High', px: 2, min: 0.8, aa: 4, bloom: 6, ground: 210, grass: 52000, tile: 72, inner: 84, outer: 230, leaf: 560, caps: 160, mist: 240, crown: 12000, sparks: 1800, flies: 260 }
};
const chosen = Save.setting('quality'); let level = Q[chosen] ? chosen : touch ? 'medium' : 'high', auto = !Q[chosen], scale = 1;

// ---------- your tree: the one you left, or a new sapling in a new valley ----------
function start() { newValley(); const G = Sim.fresh(); G.valley = 1; return G; }
const kept = Save.load(), hot = window.claude?.hot?.data?.G; let G = kept.G || (hot?.valley && hot.v === 1 ? hot : null); const isNew = !G, leftAt = G?.at || 0; if (!G) G = start(); Sim.upgrade(G);
let keeps = true, saveT = 5;
function save() {
  const how = Save.save(G); keeps = how !== 'off'; if (how !== 'stale' || game.stale) return; panels.queue.length = 0;
  panels.info('Open in another window', ['This tree has been played in another tab or window since. Reload to carry on from there.'], 'Reload', () => location.reload()); game.stale = true;
}
window.claude?.hot?.snapshot?.(() => { if (!game.stale) save(); return { G }; });
addEventListener('pagehide', () => { if (!game.stale) save(); }); document.addEventListener('visibilitychange', () => { if (game.stale) return; if (document.hidden) save(); else if (playing) panels.welcome(G.at); });

// ---------- the stage ----------
const canvas = $('c'), renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', stencil: false }); renderer.info.autoReset = true; renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.5, 700), post = new Post(renderer), ink = $('ink'), g2 = ink.getContext('2d');
NEAR.d = Q[level].near; const world = new World(scene, Q[level], G), life = new Life(scene, Q[level]), grove = new Grove(); world.ending.life = life; let W = 1, H = 1, D = 1;
function size() {
  W = innerWidth; H = innerHeight; const q = Q[level]; D = Math.max(q.min, Math.min(devicePixelRatio || 1, q.px) * scale);
  renderer.setPixelRatio(D); renderer.setSize(W, H, false); post.size(Math.round(W * D), Math.round(H * D), q.aa, q.bloom);
  const k = Math.min(2, devicePixelRatio || 1); ink.width = W * k; ink.height = H * k; g2.setTransform(k, 0, 0, k, 0, 0);
  camera.aspect = W / H; camera.fov = W < H ? 58 : 42; camera.updateProjectionMatrix(); life.scale.value = H * D / (2 * Math.tan(camera.fov * Math.PI / 360));
}
function setLevel(l) { if (l === level) return; level = l; scale = 1; NEAR.d = Q[l].near; world.build(Q[l]); G.nodes.forEach(n => { const a = G.nodes.find(m => m.id === n.p); if (a) world.clearWood(n, a); }); world.mistCount = -1; size(); }

// ---------- the camera: low and wide for wonder, high for a fight ----------
const roomy = lvl => innerWidth < innerHeight ? 46 + lvl * 0.25 : 39 + lvl * 0.5; // a taller tree is seen from further back
const cam = { x: 0, z: 0, d: roomy(G.lvl), yaw: 0 }, live = { x: 0, z: 0, d: 24, yaw: 0.35, e: 0.12 };
const rise = d => 0.2 + 0.7 * Math.min(1, Math.max(0, (d - 12) / 52)) ** 0.8; let playing = false, stage = null, turn = 0, fall = null; const shift = { x: 0, y: 0 };
// stage: null while you play, 'scenic' to admire, 'fall' while a boss goes down, 'grove' for your tree up close beside a panel
const peeks = [0, 1, 2, 3].map(() => ({ o: null, w: 0 }));
function look(t, dt) {
  const near = stage === 'grove', show = !playing || !!stage, tall = W < H ? 1.35 : 1, to = fall ? fall.view(tall) : tale.on ? tale.view({ x: 0, z: 0, d: Math.min(106, 21 * tall * world.high * 0.08 + 6), yaw: cam.yaw, e: 0.1 }) : near ? { x: 0, z: 0, d: Math.min(100, (W < H ? 15.5 : 13) * (box().t === 'Your grove' ? world.grown * 1.35 : world.high * 0.118) + 4.5), yaw: turn, e: 0.13 } : show ? { x: 0, z: 0, d: Math.min(106, 21 * tall * world.high * 0.08 + 6), yaw: cam.yaw + (playing ? 0 : 0.35 + Math.sin(t * 0.12) * 0.25), e: 0.1 } : { x: cam.x, z: cam.z, d: cam.d, yaw: cam.yaw, e: rise(cam.d) };
  const k = 1 - Math.exp(-dt * (fall ? 3.2 : show || cam.ease > 0 ? 2.2 : 12)); cam.ease = Math.max(0, (cam.ease || 0) - dt); for (const i in to) live[i] += (to[i] - live[i]) * k;
  const { x, z, d, yaw, e } = live, gy = ground(x, z), sh = life.shake * life.shake * 0.35, j = () => (Math.random() - 0.5) * sh, low = 1 - Math.min(1, e / 0.3);
  camera.position.set(x + Math.sin(yaw) * Math.cos(e) * d + j(), gy + Math.sin(e) * d + 1.2 + j(), z + Math.cos(yaw) * Math.cos(e) * d + j()); camera.position.y = Math.max(camera.position.y, ground(camera.position.x, camera.position.z) + 1.3);
  // the World Tree is taller than the valley is wide: a wider lens takes it in, from inside the ring of hills
  const vast = show && !(near && box().t === 'Your grove') && world.high > 56 ? Math.min(1, (world.high - 56) / 44) * Math.max(0, 1 - Math.hypot(x, z) / 12) : 0, fov = (W < H ? 58 : 42) + 27 * vast; if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * k; camera.updateProjectionMatrix(); }
  camera.lookAt(x, gy + 1 + d * 0.13 + low * d * (W < H ? 0.12 : 0.14) + 25 * vast, z); eye.copy(camera.position); U.uFocus.value.set(x - Math.sin(yaw) * d * 0.25, 0, z - Math.cos(yaw) * d * 0.25); U.uFade.value += ((show ? 0 : 0.86) - U.uFade.value) * k;
  // admiring: nothing in front of your tree but grass
  U.uNear.value.set(show ? Math.max(7, d - 9) : 7, show ? Math.max(15, d - 5) : 15);
  // your own trunk turns to a ghost when it stands between you and what you are looking at
  const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, thick = 1.1 * world.grown, behind = (px, pz, wide) => { const bx = px - cx, bz = pz - cz, u = -(cx * bx + cz * bz) / (bx * bx + bz * bz || 1); return u > 0.05 && u < 0.95 && Math.hypot(cx + bx * u, cz + bz * u) < thick + wide && cy * (1 - u) < world.high * 0.5; };
  // and opens a window onto a beast, or the spot under your finger, behind it
  const block = !show && Math.hypot(x, z) > 5 && behind(x, z, 2.5), hidden = show || block ? [] : [grow?.to, hover && seatOf(hover), ...G.beasts.filter(b => !b.under && (b.wave || Sim.isSeen(G, b)))].filter(o => o && behind(wx(o.x), wz(o.y), 0.8)).slice(0, 4);
  for (const s of peeks) if (!hidden.includes(s.o)) { s.w -= dt * 3; if (s.w <= 0) { s.w = 0; s.o = null; } } else s.w = Math.min(0.92, s.w + dt * 4);
  for (const o of hidden) if (!peeks.some(s => s.o === o)) { const s = peeks.find(s => !s.o); if (s) { s.o = o; s.w = 0.01; } }
  peeks.forEach((s, i) => { if (s.o) U.uPeek.value[i].set(wx(s.o.x), ground(wx(s.o.x), wz(s.o.y)) + 1, wz(s.o.y), s.w); else U.uPeek.value[i].w = 0; });
  U.uGhost.value += ((block ? (Math.hypot(cx, cz) < 21 ? 1.01 : 0.8) : 0) - U.uGhost.value) * Math.min(1, dt * 6); camera.updateMatrixWorld();
  // make room for the panel: your tree moves up on a phone, aside on a wide screen
  const sx = near && W >= 900 ? 0.17 * W : 0, sy = near && W < 900 ? Math.min(0.36, $('sheet').offsetHeight / H * 0.46) * H : 0; shift.x += (sx - shift.x) * k; shift.y += (sy - shift.y) * k; if (Math.abs(shift.x) + Math.abs(shift.y) > 0.5) camera.setViewOffset(W, H, shift.x, shift.y, W, H); else if (camera.view?.enabled) camera.clearViewOffset();
}
const ray = new THREE.Raycaster(), v3 = new THREE.Vector3();
function pick(px, py) { ray.setFromCamera({ x: px / W * 2 - 1, y: 1 - py / H * 2 }, camera); const o = ray.ray.origin, d = ray.ray.direction; if (d.y > -0.03) return null; let y = 0; for (let i = 0; i < 5; i++) { const t = (y - o.y) / d.y; y = ground(o.x + d.x * t, o.z + d.z * t); } const t = (y - o.y) / d.y; return { x: mx(o.x + d.x * t), y: my(o.z + d.z * t) }; }
const onNode = (n, up) => { const s = seatOf(n); return onScreen(s.x, s.y, up); }; // a branch point, where its bush or tower is drawn
function onScreen(x, y, up = 0) { v3.set(wx(x), ground(wx(x), wz(y)) + up, wz(y)).project(camera); return { x: (v3.x + 1) / 2 * W, y: (1 - v3.y) / 2 * H, ok: v3.z < 1 }; }

// a grown tower spot under a finger or the mouse
function bushAt(p) { let id = 0, best = touch ? 40 : 30; for (const n of G.nodes) if (Defense.canHold(G, n)) { const s = onNode(n, n.job ? 1.2 : 0.5), d = s.ok ? Math.hypot(s.x - p.x, s.y - p.y) : 1e9; if (d < best) { best = d; id = n.id; } } return id; }

// ---------- touch and mouse ----------
const ptr = new Map(); let ges = null, grow = null, armed = null, mouse = null;
const clampCam = () => { cam.x = Math.max(-HALF, Math.min(HALF, cam.x)); cam.z = Math.max(-HALF, Math.min(HALF, cam.z)); cam.d = Math.max(13, Math.min(72 + (world.high || 0) * 0.4, cam.d)); };
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('pointerdown', e => {
  if (!playing) return; e.preventDefault(); try { canvas.setPointerCapture(e.pointerId); } catch { /* synthetic */ } const p = { x: e.clientX, y: e.clientY };
  if (stage === 'grove' && !panels.busy()) { ptr.set(e.pointerId, p); ges = { k: 'around', from: p, turn }; return; } if (panels.busy()) return; if (stage) { show(null); return; }
  ptr.set(e.pointerId, p); if (panels.isOpen()) { ptr.delete(e.pointerId); const other = box().node && bushAt(p); if (other && other !== +box().node) panels.jobs(other); else panels.close(); return; } // from one spot straight to the next
  if (ptr.size === 2) { grow = null; const [a, b] = [...ptr.values()]; ges = { k: 'two', d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), cd: cam.d, yaw: cam.yaw }; return; }
  if (e.button === 2 || e.button === 1) { ges = { k: 'turn', from: p, yaw: cam.yaw, cd: cam.d }; return; }
  let node = null, best = touch ? 40 : 30; if (!armed) for (const n of G.nodes) if (n.g >= 1) { const s = onNode(n, n.id ? n.job ? 1.2 : 0.5 : 1.5), d = s.ok ? Math.hypot(s.x - p.x, s.y - p.y) * (n.id ? 1 : 0.7) : 1e9; if (d < best) { best = d; node = n; } }
  if (node) { grow = { id: node.id, to: null }; ges = { k: 'grow', from: p, moved: 0 }; } else ges = { k: 'pan', from: p, w: pick(p.x, p.y), moved: 0 };
});
canvas.addEventListener('pointermove', e => {
  const p = { x: e.clientX, y: e.clientY }; if (e.pointerType === 'mouse') mouse = p; if (!ptr.has(e.pointerId) || !ges) return; const old = ptr.get(e.pointerId); ptr.set(e.pointerId, p);
  if (ges.from) ges.moved = Math.max(ges.moved || 0, Math.hypot(p.x - ges.from.x, p.y - ges.from.y));
  if (ges.k === 'around') { turn = ges.turn - (p.x - ges.from.x) * 0.008; return; }
  if (ges.k === 'grow') grow.to = pick(p.x, p.y);
  if (ges.k === 'pan' && ges.moved > 8) { const m = live.d / H * 1.05, dx = (p.x - old.x) * m, dy = (p.y - old.y) * m / Math.max(0.45, Math.sin(live.e)), c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); cam.x -= dx * c + dy * s; cam.z -= -dx * s + dy * c; clampCam(); }
  if (ges.k === 'turn') { cam.yaw = ges.yaw - (p.x - ges.from.x) * 0.006; cam.d = ges.cd + (p.y - ges.from.y) * 0.08; clampCam(); }
  if (ges.k === 'two' && ptr.size === 2) { const [a, b] = [...ptr.values()], q = Math.atan2(b.y - a.y, b.x - a.x) - ges.a; cam.d = ges.cd * ges.d / Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)); cam.yaw = ges.yaw + Math.atan2(Math.sin(q), Math.cos(q)); clampCam(); }
});
function lift(e, cancel) {
  const p = ptr.get(e.pointerId); if (!p) return; ptr.delete(e.pointerId);
  if (!cancel && ges?.k === 'grow' && grow) { if (ges.moved <= 10) { if (grow.id) panels.jobs(grow.id); else say('Drag out from your tree to grow a branch.'); } else if (grow.to) { const n = Sim.sprout(G, grow.id, grow.to); if (!n && Sim.dist(G.nodes.find(m => m.id === grow.id) || grow.to, grow.to) > 30) say(G.nodes.find(m => m.id === grow.id)?.ice > 0 ? 'That branch is frozen.' : 'Not enough sap yet.'); } }
  if (!cancel && ges?.k === 'pan' && ges.moved <= 8 && armed) { const w = pick(p.x, p.y); if (w && Sim.cast(G, armed, w.x, w.y)) armed = null; }
  if (ges?.k !== 'two' || !ptr.size) ges = null; grow = null;
}
canvas.addEventListener('pointerup', e => lift(e, false)); canvas.addEventListener('pointercancel', e => lift(e, true));
canvas.addEventListener('wheel', e => { e.preventDefault(); if (!playing || stage) return; cam.d *= e.deltaY > 0 ? 1.09 : 0.92; clampCam(); }, { passive: false });
addEventListener('keydown', e => { if (skipScene && e.key === 'Escape') { skipScene(); return; } if (fall && e.key === 'Escape') { fall.end(); return; } if (!playing || panels.busy()) return; if (e.key === 'Escape') { armed = null; if (panels.isOpen()) panels.close(); else if (stage) show(null); return; } if (panels.isOpen()) return; if (e.ctrlKey || e.metaKey || e.altKey) return; if (MOVE[e.code]) { held.add(e.code); if (stage) show(null); e.preventDefault(); } if (e.code === 'KeyH' && !e.repeat) home(); const id = Sim.powers(G)[+e.key - 1]; if (id) use(id, true); });
// WASD or the arrows slide the view, Q and E turn it, H goes home
const held = new Set(), MOVE = { KeyW: [0, -1, 0], ArrowUp: [0, -1, 0], KeyS: [0, 1, 0], ArrowDown: [0, 1, 0], KeyA: [-1, 0, 0], ArrowLeft: [-1, 0, 0], KeyD: [1, 0, 0], ArrowRight: [1, 0, 0], KeyQ: [0, 0, 1], KeyE: [0, 0, -1] };
addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => held.clear());
function slide(dt) {
  if (!held.size) return; let x = 0, y = 0, r = 0; for (const k of held) { x += MOVE[k][0]; y += MOVE[k][1]; r += MOVE[k][2]; }
  cam.yaw += Math.sign(r) * dt * 1.5; const l = Math.hypot(x, y); if (!l) return; const v = cam.d * 0.85 * dt / l, c = Math.cos(cam.yaw), s = Math.sin(cam.yaw); cam.x += (x * c + y * s) * v; cam.z += (-x * s + y * c) * v; clampCam();
}
function home() { cam.x = cam.z = 0; cam.ease = 1.2; if (stage) show(null); }
addEventListener('resize', size);
function use(id, key) {
  if (G.cool[id] > 0) { say(`${POWERS[id].name} is ready in ${Math.ceil(G.cool[id])} s.`); return; } if (!Sim.aims(G, id)) { Sim.cast(G, id, TRUNK.x, TRUNK.y); return; }
  if (key && mouse) { const w = pick(mouse.x, mouse.y); if (w) Sim.cast(G, id, w.x, w.y); return; } armed = armed === id ? null : id; if (armed) say(armed === 'plant' ? 'Choose a branch end to become a second trunk.' : `Choose where ${POWERS[id].name} should land.`);
}

// ---------- words and buttons ----------
let sayT = 0;
function say(t) { $('say').textContent = t; sayT = 3.4 + t.length * 0.03; }
// 'home' is the grove view of your first tree, wherever your mind is now
function show(to) { world.home = to === 'home' && G.zone !== 'glimmer'; if (to === 'home') to = 'grove'; if (to === stage) return; stage = to; cam.ease = 1.6; held.clear(); if (to === 'grove') turn = 0; document.body.classList.toggle('scenic', !!to); document.body.classList.toggle('near', to === 'grove'); if (to === 'scenic') say(touch ? 'Tap to go back.' : 'Click to go back.'); }
const speedText = () => { const s = stats(); return `${s.avg} frames a second on average, ${s.low} in the slowest moments. ${Q[level].name} at ${Math.round(W * D)} × ${Math.round(H * D)}.`; };
const game = {
  get G() { return G; }, get keeps() { return keeps; }, stale: false, touch, save, say, stage: show, hud: () => hud(), events: () => events(), speed: speedText, level: () => (auto ? 'auto' : level),
  quality(k) { auto = k === 'auto'; Save.setting('quality', k); if (!auto) setLevel(k); frames.length = 0; },
  preview(type, n) { world.preview = type && !(type === G.type && n === G.stage) ? { type, stage: n } : null; },
  // the change itself: a gathering of light, a burst, then your new shape rising
  ceremony(done) {
    armed = null; show('scenic'); say(''); const gather = setInterval(() => life.spark((Math.random() - 0.5) * 22, 1 + Math.random() * 7, (Math.random() - 0.5) * 22, 5, [0.5, 1, 0.9], { home: 1, size: 0.26, life: 1.5, speed: 0.6 }), 60);
    setTimeout(() => { world.treeKey = null; world.surge = 1; life.shake = 0.8; life.spark(0, 3, 0, 170, [0.4, 1, 1], { speed: 9, up: 9, size: 0.3, life: 2.2 }); }, 250); setTimeout(() => { clearInterval(gather); done(); }, 3600);
  },
  // a boss has fallen: watch it go before anything is asked of you
  fall(done) {
    const b = [...life.was].find(o => o.hp <= 0 && Sim.BEASTS[o.k].boss), v = b && life.seen.get(b); if (!v) { done(); return; }
    G.beasts = G.beasts.filter(o => !o.gone); armed = null; grow = null; ges = null; ptr.clear(); show('fall'); $('say').textContent = ''; sayT = 0; save(); $('fell').children[0].textContent = Sim.BEASTS[b.k].name; $('fell').children[1].textContent = WORDS[b.k]; $('fell').hidden = false; $('fell').style.opacity = 0;
    fall = new Fall(life, world, v, ELEMENT[b.k], live, () => { fall = null; $('fell').hidden = true; done(); });
  },
  fed(k) { const c = { ember: [1, 0.45, 0.12], tide: [0.2, 0.9, 1] }[k] || [1, 1, 1]; for (let i = 0; i < 5; i++) life.spark((Math.random() - 0.5) * 6, 0.6, 3 + Math.random() * 2, 6, c, { home: 1, size: 0.24, life: 1.3, speed: 1.5 }); },
  built(k) { grove.pop[k] = 0; },
  // keep the spot you are choosing for in the clear part of the screen, above the tray and below the totals
  frame(n) {
    const p = onNode(n, 1), low = H - $('sheet').offsetHeight - 70, high = W < 900 ? 230 : 130; if (!p.ok) return;
    const to = { x: Math.max(W * 0.18, Math.min(W * 0.82, p.x)), y: Math.max(Math.min(high, low), Math.min(low, p.y)) }; if (Math.hypot(to.x - p.x, to.y - p.y) < 6) return;
    const a = pick(p.x, p.y), b = pick(to.x, to.y); if (!a || !b) return; cam.x += wx(a.x) - wx(b.x); cam.z += wz(a.y) - wz(b.y); clampCam(); cam.ease = 1;
  },
  // only the tree you are with starts over; any others you have are kept
  restart() { const { others, cycle, heir } = G; newValley(); G = Sim.fresh(cycle ? { cycle, heir } : {}); G.valley = 1; if (others) G.others = others; arrive(); save(); say('A fresh sapling, in a new valley.'); },
  // to another of your trees, or to a new sapling: swap is given the way there and hands back the tree to be with
  cross(name, col, swap, done) {
    armed = null; show('scenic'); say(''); $('veil').firstChild.textContent = name; $('veil').style.background = col; const seed = setInterval(() => life.spark((Math.random() - 0.5) * 8, world.high * (0.3 + Math.random() * 0.4), (Math.random() - 0.5) * 8, 3, [1, 0.9, 0.5], { speed: 3, up: 3, size: 0.5, life: 2 }), 50);
    setTimeout(() => $('veil').classList.add('on'), 1200);
    setTimeout(() => { clearInterval(seed); const N = swap(); if (N) { G = N; G.valley = 1; arrive(); save(); } setTimeout(() => $('veil').classList.remove('on'), 700); }, 2400); setTimeout(done, 5200);
  },
  newValley, scene: (id, done) => tale.play(id, done), get chatty() { return tale.chatty; }, set chatty(on) { tale.chatty = on; },
  // another tree has joined yours: stand back and watch it rise
  joined(id, done) {
    armed = null; grow = null; ges = null; ptr.clear(); show('scenic'); say(''); world.surge = 1; life.shake = calm ? 0 : 1; const c = new THREE.Color(WOVEN[id]).toArray(), rise = setInterval(() => { const a = Math.random() * 6.283, h = Math.random() * world.high * 0.7; life.spark(Math.cos(a) * 6, h, Math.sin(a) * 6, 5, c, { speed: 3, up: 9, size: 0.6, life: 2.4 }); }, 50);
    $('fell').children[0].textContent = id === 'glimmer' ? 'Your roots reach out' : `The tree from ${Sim.ZONES[id].name} joins you`; $('fell').children[1].textContent = Sim.World.TREES[id].gift; $('fell').hidden = false; $('fell').style.opacity = 1; let over = false;
    skipScene = () => { if (over) return; over = true; skipScene = null; clearInterval(rise); $('fell').hidden = true; done(); }; setTimeout(() => skipScene?.(), 6500);
  },
  // the World Tree stands: its own moment, under a new sky
  crowned(done) {
    show('scenic'); say(''); world.surge = 1; const glow = setInterval(() => { const a = Math.random() * 6.283, id = G.world.trees[Math.random() * G.world.trees.length | 0]; life.spark(Math.cos(a) * 9, Math.random() * world.high, Math.sin(a) * 9, 4, new THREE.Color(WOVEN[id]).toArray(), { speed: 5, up: 6, size: 0.7, life: 3 }); }, 60);
    $('fell').children[0].textContent = 'The World Tree'; $('fell').children[1].textContent = 'Every root is joined, and every spring runs again.'; $('fell').hidden = false; $('fell').style.opacity = 1; let over = false;
    skipScene = () => { if (over) return; over = true; skipScene = null; clearInterval(glow); $('fell').hidden = true; done(); }; setTimeout(() => skipScene?.(), 10000);
  },
  // down through the roots: light runs out along the ground, the dark closes over, and a sprout opens somewhere else
  travel(id, done) {
    const place = Sim.ZONES[id].name; armed = null; show('scenic'); say(`Your roots reach out toward ${place}.`); $('veil').firstChild.textContent = place; $('veil').style.background = PLACES[id].map[0];
    const flow = setInterval(() => { for (let i = 0; i < 4; i++) { const a = Math.random() * 6.283; life.spark(Math.cos(a) * 2, 0.5, Math.sin(a) * 2, 1, [0.4, 1, 1], { speed: 12, up: 0.6, size: 0.3, life: 1.6 }); } }, 40);
    setTimeout(() => $('veil').classList.add('on'), 1000);
    setTimeout(() => { clearInterval(flow); if (!Sim.stateOf(G, id)) newValley(id); if (Sim.travel(G, id)) { arrive(); save(); } say(''); setTimeout(() => $('veil').classList.remove('on'), 700); }, 2200);
    setTimeout(done, 5400);
  }
};
// everything drawn belongs to one valley: put the old one away and lay out the new
function arrive() {
  world.preview = null; world.home = false; world.reset(G); snapSeen(G); life.was = new Set(); life.ghosts = []; life.spikeList = []; if (life.sleeper) { life.sleeper.m.visible = false; life.sleeper = null; } armed = null; grow = null; ges = null; ptr.clear(); hover = null; cam.x = cam.z = cam.yaw = 0; cam.d = roomy(G.lvl); world.high = null; frames.length = 0; stormT = 6; U.uFlash.value = 0; resShown = '';
  kinds().forEach(k => life.herd(k)); understudy(); hud();
}
// every creature this valley can show, so none has to be made in the middle of a fight
const kinds = () => [...new Set([...(G.zone === 'glimmer' && Sim.World.open(G) || G.finale || G.world ? ['hunger', 'maw', ...Object.values(Sim.World.TREES).flatMap(T => T.kinds)] : []), ...(Sim.Threats.now(G)?.zone === G.zone ? Sim.Threats.kindsAt(G, Sim.Threats.now(G)) : []), ...G.lairs.map(l => l.k), Sim.ZONES[G.zone].boss, ...(Sim.ZONES[G.zone].boss === 'hermit' ? ['hermit-shut-0', 'hermit-shut-1', 'hermit-shut-2'] : []), ...G.finds.map(f => f.k).filter(k => Sim.ALLIES[k]), ...Object.keys(G.allies).map(k => formOf(G, k))])];
// now and then the sky over the crag lights up. Two soft pulses, and none for anyone who asked for less motion
let stormT = 6, flashT = 9; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
function storm(dt) {
  if (G.zone !== 'crag' || calm) { U.uFlash.value = 0; return; }
  if ((stormT -= dt) <= 0) { stormT = 9 + Math.random() * 13; flashT = 0; } flashT += dt; U.uFlash.value = flashT > 1.4 ? 0 : 0.55 * (Math.exp(-flashT * 5) + 0.6 * Math.exp(-Math.max(0, flashT - 0.35) * 4) * (flashT > 0.35 ? 1 : 0));
}
const tale = makeTale(game, life, world, Save.setting), panels = makePanels(game);
$('home').onclick = home; $('menu').onclick = () => panels.menu(); $('tree').onclick = () => { armed = null; panels.tree(); };
let skipScene = null; $('skip').onclick = () => (skipScene ? skipScene() : fall?.end());
$('wave').onclick = () => { if (G.finale) { if (G.finale.phase === 'rest') panels.grove('world'); else if (G.finale.phase === 'lull') { Sim.World.wake(G); events(); hud(); } else { const b = Sim.World.beast(G); if (b) { cam.x = wx(b.x) * 0.6; cam.z = wz(b.y) * 0.6; cam.ease = 1.2; } } return; } if (Sim.Threats.here(G) ? Sim.Threats.start(G) : Defense.call(G)) { events(); hud(); } };
$('threat').onclick = () => { armed = null; panels.threat(); };
$('go').textContent = isNew ? 'Wake the tree' : 'Carry on'; if (!isNew) $('lead').textContent = `${panels.treeName()}, level ${G.lvl}${G.zone === 'glimmer' ? '' : `, in ${Sim.ZONES[G.zone].name}`}. Your tree is as you left it.`; else if (kept.bad) $('lead').textContent = 'Your saved 3D tree could not be read, so a new one is growing. A copy of the old save is kept on this device.';
$('go').onclick = () => {
  playing = true; document.body.classList.add('playing'); frames.length = 0; cam.ease = 2.6; save();
  if (isNew) { panels.scene('wake', () => panels.info('Glimmerwood', [`Grow your branches out to explore this wood, take what it holds, and find out what is making its beasts so hungry. ${touch ? 'Drag' : 'Click and drag'} from your tree to begin. The Menu has the rest.`], 'Open your eyes')); return; }
  panels.welcome(leftAt); panels.owed(); if (!G.stage && Sim.evolveDue(G)) panels.show(() => panels.shape('form')); if (G.won && Sim.Traits.owned(G).length > (+G.sawGrafts || 0)) panels.show(() => panels.newGraft());
  // a save that beat the Stag before there was anywhere to go hears about the new springs once
  if (Sim.opened(G) && !G.sawZones) panels.show(() => panels.zones()); panels.herald();
};

function events() {
  const list = G.events.splice(0), won = list.findIndex(e => e[0] === 'won'); if (won > 0) list.unshift(...list.splice(won, 1));
  for (const [k, a, b] of list) {
    if (k === 'say') say(a); if (k === 'level' && !fall) say(Sim.allLearned(G) && !G.type ? `Level ${G.lvl}. You grow hardier.` : `Level ${G.lvl}. A skill point is waiting.`); if (k === 'snap') say('A branch was broken!'); if (k === 'story') { say(a); sayT = 10; }
    if (k === 'fell') life.shake = 1; if (k === 'wakes') understudy(); if (k === 'ally') say(`${Sim.ALLIES[a].name} joins you.`); panels.told[k]?.(a, b);
  }
}
const RESC = { amber: '#ff9d1c', honey: '#ffe06a', ember: '#ff5a2a', tide: '#35f0dc', frost: '#d8f4ff', storm: '#c99bff' };
// one sign for each thing worth finding, the same over the world and beside your totals
const SIGNS = {
  amber: ['Amber', '#ff9d1c', 'M6 5l7-2 7 6-1 9-8 3-7-5z'], honey: ['Honeycomb', '#ffe06a', 'M12 2l9 5v10l-9 5-9-5V7z'], ember: ['Ember crystal', '#ff5a2a', 'M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-4 3-7 2 1 2 2 2 4 2-2 3-6 2-10z'], tide: ['Tide crystal', '#35f0dc', 'M12 1l7 9-7 13-7-13z'],
  frost: ['Frost crystal', '#d8f4ff', 'M12 1l2.6 6.6 7-1.1L17.2 12l4.4 5.5-7-1.1L12 23l-2.6-6.6-7 1.1L6.8 12 2.4 6.5l7 1.1z'], storm: ['Storm crystal', '#c99bff', 'M14 1L4 14h6l-2 9 12-14h-7z'],
  lamp: ['Lantern cap', '#ff9ae8', 'M2 13C2 6 6 2 12 2s10 4 10 11c-3 1-6 1-8 1l1 8H9l1-8c-2 0-5 0-8-1z'], sap: ['Sap spring', '#8fdcff', 'M12 2c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 2-7 7-13z'], den: ['Den', '#ff6a5a', 'M2 5h20l-5 14-3-9h-4l-3 9z'], stone: ['Standing stone', '#d8d0ff', 'M7 22V8l5-6 5 6v14z'], nest: ['Nest', '#8dffb8', 'M2 11h20c0 6-4 10-10 10S2 17 2 11z']
}, ink2d = {}; for (const k in SIGNS) ink2d[k] = new Path2D(SIGNS[k][2]);
let resShown = '';
// the ending in one button: what is happening, how far along it is, and the one thing to do about it
function finale() {
  const f = G.finale, T = Sim.World; if (!f) return { p: 0, words: '' };
  if (f.phase === 'rest') return { p: 0, words: `The World Tree<small>${T.toCall(G) ? 'Tap to call the next tree' : 'Tap to face what is coming'}</small>` };
  if (f.phase === 'stand') return { p: f.p, words: `${f.zone === 'glimmer' ? 'Your roots reach out' : `The ${{ rime: 'ice', mire: 'mire', crag: 'crag', basin: 'basin', under: 'cavern', shore: 'shore' }[f.zone]} tree is coming`}<small>${Math.floor(f.p * 100)}%${f.bitten ? ', slowed: beasts at your trunk' : '. Hold your ground'}</small>` };
  if (f.phase === 'lull') return { p: 0, words: `Something is coming<small>${Math.ceil(f.t)} s. Tap to begin</small>` };
  const b = T.beast(G), n = T.maws(G).length; if (!b) return { p: 0, words: 'The Old Hunger' };
  return { p: b.hp / b.max, words: `The Old Hunger<small>${b.dig > 0 ? 'Under the ground' : n ? `Feeding: break ${n} ${n === 1 ? 'root' : 'roots'}` : b.open > 0 ? 'Wide open: strike!' : b.aim?.trunk ? 'It leaps! Snare it' : `Part ${b.stage} of 3`}</small>` };
}
// an attack on an old zone, once you are there to meet it
function threatWords(w) {
  if (w.phase === 'ready') return `From the ${Defense.where(w.from[0])}<small>Attack in ${Math.ceil(w.t)} s. Tap to begin</small>`; const n = w.left + Defense.alive(G);
  return `Attack, part ${w.push + 1} of ${Sim.Threats.PUSHES}<small>${n} ${n === 1 ? 'beast' : 'beasts'} left</small>`;
}
function hud() {
  const due = Sim.evolveDue(G); $('lv').textContent = due ? `Level ${G.lvl}: evolve to go on` : `Level ${G.lvl} ${panels.treeName()}`; const bar = (id, v, m) => { $(id).style.width = `${Math.max(0, Math.min(1, v / m)) * 100}%`; };
  bar('xp', G.xp, Sim.xpNeed(G.lvl)); bar('hp', G.hp, Sim.maxHp(G)); bar('sap', G.sap, Sim.sapMax(G)); $('hpn').textContent = Math.ceil(G.hp); $('sapn').textContent = Math.floor(G.sap);
  const res = ['amber', 'honey', ...Sim.ZONES[G.zone].crystals].map(r => `<span title="${Sim.RES[r]}"><svg viewBox="0 0 24 24" width="17" height="17"><path d="${SIGNS[r][2]}" fill="${RESC[r]}"/></svg>${G.res[r]}</span>`).join(''); if (res !== resShown) $('res').innerHTML = resShown = res;
  // amber gained or lost each 30 seconds, then the upkeep alone
  const f = panels.flow(), tide = Sim.Shore.words(G), money = `${tide && `<b class="tide">${tide}${G.sea > 0.9 && Sim.Shore.resting(G) ? ` · ${Sim.Shore.resting(G)} resting` : ''}</b>${f.got || f.cost ? '<br>' : ''}`}${!f.got && !f.cost ? '' : `Amber <b class="${f.cls}">${f.text}</b>${f.cost ? ` · −${f.cost}` : ''} / ${Defense.BILL_EVERY}s`}`; if ($('flow').dataset.k !== money) { $('flow').dataset.k = money; $('flow').innerHTML = money; }
  const ids = Sim.powers(G), key = ids.join(); if ($('powers').dataset.k !== key) { $('powers').dataset.k = key; document.body.classList.toggle('many', ids.length > 5); $('powers').classList.toggle('four', ids.length > 6); $('powers').innerHTML = ids.map((id, i) => `<button data-p="${id}"><i></i><b></b><span>${POWERS[id].name}</span>${touch ? '' : `<kbd>${i + 1}</kbd>`}</button>`).join(''); }
  for (const b of $('powers').children) { const id = b.dataset.p; if (armed === id && G.cool[id] > 0) armed = null; const c = Math.max(0, G.cool[id] || 0) / Sim.cooldown(G, id); b.firstChild.style.transform = `scaleX(${1 - c})`; b.children[1].textContent = c > 0 ? Math.ceil(G.cool[id]) : ''; if (b.classList.contains('wait') && !c) { b.classList.add('back'); setTimeout(() => b.classList.remove('back'), 700); } b.classList.toggle('on', armed === id); b.classList.toggle('wait', c > 0); }
  $('home').hidden = Math.hypot(cam.x, cam.z) < 18;
  const s = G.siege, w = $('wave'); w.hidden = s.phase === 'calm' && !Defense.ready(G); const ending = finale(); if (G.finale) w.hidden = false; const foe = Sim.Threats.here(G); const words = G.finale ? ending.words : foe ? threatWords(foe) : s.phase === 'calm' ? `Next wave in ${Math.ceil(s.t)} s<small>Tap to call it now</small>` : s.phase === 'warn' ? `Wave ${s.n + 1} from the ${Defense.where(s.from)}<small>${Math.ceil(s.t)} s. Tap to begin</small>` : `Wave ${s.n}<small>${s.left + Defense.alive(G)} ${s.left + Defense.alive(G) === 1 ? 'beast' : 'beasts'} left</small>`; if (w.dataset.k !== words) { w.dataset.k = words; w.innerHTML = words; } w.classList.toggle('hot', G.finale ? G.finale.phase !== 'rest' : s.phase !== 'calm'); w.classList.toggle('world', !!G.finale); w.style.setProperty('--p', `${100 * ending.p}%`);
  const far = foe ? null : Sim.Threats.now(G), cry = far && !Sim.World.busy(G) ? `${Sim.ZONES[far.zone].name} is under attack<small>${Math.floor(far.t / 60)}:${String(Math.floor(far.t % 60)).padStart(2, '0')} left. Tap to answer</small>` : ''; if ($('threat').dataset.k !== cry) { $('threat').dataset.k = cry; $('threat').innerHTML = cry; $('threat').hidden = !cry; document.body.classList.toggle('threat', !!cry); }
  // one button for everything about your tree, with a count of what is waiting to be done
  const n = Object.values(panels.todo()).reduce((a, b) => a + b, 0), label = `${due ? 'Evolve' : 'Your tree'}${n ? ` <u>${n}</u>` : ''}`; if ($('tree').dataset.k !== label) { $('tree').dataset.k = label; $('tree').innerHTML = label; } $('tree').classList.toggle('due', due);
}
$('powers').onclick = e => { const id = e.target.closest('button')?.dataset.p; if (id) { use(id); hud(); } };

// flat marks over the world: health, numbers, names, the branch you are drawing
// which towers can strike a spot, and which come close: shown only while you drag a branch, choose a tower or point at one
const reachAs = (n, job) => job === 'thorn' ? Defense.TRAP : job === 'harvest' ? (G.skills.vines ? 230 : 160) : Sim.reach(G, { ...n, job, off: false, wet: false });
const guards = at => G.nodes.filter(n => n.g >= 1 && Defense.gunOf(n)).map(n => { const R = Sim.reach(G, n), d = Sim.dist(n, at); return { n, R, d, on: d <= R }; }).filter(g => g.d < g.R + 90).sort((a, b) => a.d - a.R - b.d + b.R).slice(0, 8);
function growEnd() { const a = grow?.to && G.nodes.find(n => n.id === grow.id); if (!a) return null; const d = Sim.dist(a, grow.to) || 1, L = Math.min(d, Sim.segMax(G)); return { x: a.x + (grow.to.x - a.x) / d * L, y: a.y + (grow.to.y - a.y) / d * L }; }
let hover = null;
function reaches() {
  const spot = box().node && !$('sheet').hidden ? G.nodes.find(n => n.id === +box().node) : null, at = growEnd() || spot, col = n => { const c = new THREE.Color(n.job ? Defense.JOBS[n.job].col : '#8ff6ff'); return [c.r, c.g, c.b]; };
  if (spot) life.ring(wx(spot.x), wz(spot.y), reachAs(spot, box().job) * S, 0.97, col({ job: box().job }), 0.9, 0.6), life.ring(wx(spot.x), wz(spot.y), 1.5, 0.9, [0.45, 0.9, 1], 1.3, 0); // what you are about to grow, and the bush it is for
  if (at) for (const g of guards(at)) if (g.n !== spot) life.ring(wx(g.n.x), wz(g.n.y), g.R * S, 0.97, col(g.n), g.on ? 0.48 : 0.2, g.on ? 0.5 : 0);
  else if (hover?.job && Defense.gunOf(hover)) life.ring(wx(hover.x), wz(hover.y), Sim.reach(G, hover) * S, 0.97, col(hover), 0.48, 0.5);
}
// two small waves in a ring: under the sea for now
function tideMark(x, y, r) { g2.fillStyle = '#0b3440f0'; g2.strokeStyle = '#a8f0e0'; g2.lineWidth = 2; g2.beginPath(); g2.arc(x, y, r, 0, 7); g2.fill(); g2.stroke(); g2.lineCap = 'round'; for (const h of [-0.24, 0.24]) { g2.beginPath(); for (let i = 0; i <= 8; i++) { const u = i / 8 - 0.5; g2.lineTo(x + u * r * 1.15, y + h * r + Math.sin(u * 12.6) * r * 0.15); } g2.stroke(); } }
// In the dark a beast is a pair of eyes, and the Blind Queen, who has none, the faint star of her nose. Sleeping lantern caps glimmer from far off
function night() {
  const t = U.uT.value;
  for (const b of G.beasts) {
    if (b.under || b.dig > 0 || b.lit !== false || !Sim.Under.eyes(G, b)) continue; const boss = Sim.BEASTS[b.k].boss, v = life.seen.get(b), p = onScreen(b.x, b.y, (v ? v.top * v.size : 2) * (boss ? 0.3 : 0.55)); if (!p.ok || p.x < -20 || p.x > W + 20 || p.y < -20 || p.y > H + 20) continue; const near = Math.min(1.5, Math.max(0.75, 34 / live.d));
    if (boss) { g2.strokeStyle = '#ff8ee0'; g2.lineWidth = 2; g2.globalAlpha = 0.55 + 0.25 * Math.sin(t * 2); g2.beginPath(); for (let i = 0; i < 11; i++) { const a = i * 0.571 + 0.1 * Math.sin(t * 3 + i); g2.moveTo(p.x + Math.cos(a) * 3 * near, p.y + Math.sin(a) * 3 * near); g2.lineTo(p.x + Math.cos(a) * 9 * near, p.y + Math.sin(a) * 9 * near); } g2.stroke(); g2.globalAlpha = 1; continue; }
    const ph = v ? v.ph : 0, shut = (t * 0.37 + (b.hx || 0) * 0.013) % 1 > 0.95, w = (b.lead ? 6 : 4.2) * near, r = (b.lead ? 3.4 : 2.4) * near; g2.fillStyle = b.wave ? '#ff6a50' : '#ffd890';
    for (const s of [-1, 1]) { g2.beginPath(); g2.ellipse(p.x + s * w, p.y + Math.sin(ph) * 0.8, r, shut ? 0.5 : r * 0.72, s * 0.35, 0, 7); g2.fill(); }
  }
  for (const d of Sim.Under.glimpses(G)) { const p = onScreen(d.x, d.y, 2.6), k = 0.5 + 0.5 * Math.sin(t * 1.6 + d.x); if (!p.ok || p.x < 0 || p.x > W || p.y < 0 || p.y > H) continue; const r = 4 + 4 * k; g2.globalAlpha = 0.35 + 0.5 * k; g2.fillStyle = '#ffb0ec'; g2.beginPath(); g2.moveTo(p.x, p.y - r); g2.quadraticCurveTo(p.x, p.y, p.x + r, p.y); g2.quadraticCurveTo(p.x, p.y, p.x, p.y + r); g2.quadraticCurveTo(p.x, p.y, p.x - r, p.y); g2.quadraticCurveTo(p.x, p.y, p.x, p.y - r); g2.fill(); g2.globalAlpha = 1; }
}
function marks() {
  g2.clearRect(0, 0, W, H); if (!playing || stage === 'scenic' || stage === 'fall') return; g2.textAlign = 'center'; const T = Defense.TRAITS;
  const text = (s, x, y, px, c) => { g2.font = `700 ${px}px "Alegreya Sans",system-ui,sans-serif`; g2.lineWidth = 3; g2.strokeStyle = '#0a0418cc'; g2.strokeText(s, x, y); g2.fillStyle = c; g2.fillText(s, x, y); };
  const bar = (p, w, v, c) => { g2.fillStyle = '#0a0418b0'; g2.fillRect(p.x - w / 2 - 1, p.y - 1, w + 2, 6); g2.fillStyle = c; g2.fillRect(p.x - w / 2, p.y, w * Math.max(0, v), 4); };
  if (stage) { if (box().t === 'Your grove') for (const l of grove.labels(G, world)) if (l.built) { v3.set(l.x, l.y, l.z).project(camera); const x = (v3.x + 1) / 2 * W, y = (1 - v3.y) / 2 * H, who = G.homes[l.k].who; text(Sim.HOMES[l.k].name, x, y, 15, '#ffe2a8'); if (who) text(Sim.allyName(G, who), x, y + 16, 13, '#f4ecff'); } return; }
  // who gets to write where: beasts first, bosses and rivals before the rest. Words that would print over others are left out
  const wrote = [], fits = (s, x, y, px) => { const w = s.length * px * 0.27, r = [x - w, y - px, x + w, y + 3]; if (wrote.some(q => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) return false; wrote.push(r); return true; }, called = new Map();
  for (const b of G.beasts) { if (b.under || !Sim.isSeen(G, b)) continue; const q = Sim.BEASTS[b.k], name = b.flee > 0 ? 'Running' : q.boss ? q.name : b.lead ? 'Pack leader' : b.rival ? Sim.Rivals.fullName(b.rival) : b.trait ? T[b.trait].name : ''; if (name) called.set(b, [name, q.boss ? 2 : b.rival || b.lead ? 1 : 0]); }
  for (const [b, [name, rank]] of [...called].sort((a, b) => b[1][1] - a[1][1])) { const v = life.seen.get(b), p = onScreen(b.x, b.y, v ? v.top * v.size : 2); if (!p.ok || !fits(name, p.x, p.y - 5, rank === 2 ? 16 : 13)) called.delete(b); }
  // signs over treasures, and a plus over the bush under the mouse
  const taken = [], words = [], names = live.d < (W < H ? 34 : 50), sign = (k, o, up, state, full = 1) => { const p = onScreen(o.x, o.y, up); if (state === 'wet') { if (p.ok) { tideMark(p.x, p.y, 12); taken.push({ x: p.x, y: p.y }); wrote.push([p.x - 12, p.y - 12, p.x + 12, p.y + 12]); if (names) words.push([o.mine ? 'Under water' : SIGNS[k][0], p.x, p.y + 27, 14, '#a8f0e0']); } return; } if (!p.ok || p.x < -30 || p.x > W + 30 || p.y < -30 || p.y > H + 30) return; const [name, own] = SIGNS[k], col = own, foot = p.y; const room = names ? 46 : 28; for (let i = 0; i < 3; i++) for (const q of taken) if (Math.abs(q.x - p.x) < 32 && q.y > p.y - 26 && q.y < p.y + room) p.y = q.y - room; taken.push({ x: p.x, y: p.y }); if (foot - p.y > 8 && !state) { g2.strokeStyle = col; g2.lineWidth = 2; g2.beginPath(); g2.moveTo(p.x, p.y + 14); g2.lineTo(p.x, foot + 16); g2.stroke(); } const r = state === 'empty' ? 9 : 14, z = r / 14 * 0.7; g2.globalAlpha = state === 'empty' ? 0.5 : 1; g2.fillStyle = state === 'yours' ? col : '#0d0624e6'; g2.strokeStyle = col; g2.lineWidth = 2; g2.beginPath(); g2.arc(p.x, p.y, r, 0, 7); g2.fill(); if (o.mine) g2.strokeStyle = '#c8f25a'; if (!state) g2.stroke(); g2.save(); g2.translate(p.x - 12 * z, p.y - 12 * z); g2.scale(z, z); g2.fillStyle = state === 'yours' ? '#160a2c' : col; g2.fill(ink2d[k]); g2.restore();
    if (state === 'yours') { g2.strokeStyle = '#0d0624e6'; g2.lineWidth = 5; g2.beginPath(); g2.arc(p.x, p.y, 17, 0, 7); g2.stroke(); g2.strokeStyle = '#c8f25a'; g2.lineWidth = 3; g2.beginPath(); g2.arc(p.x, p.y, 17, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * full); g2.stroke(); }
    const y = p.y + (state === 'yours' ? 34 : r + 15); wrote.push([p.x - r, p.y - r, p.x + r, p.y + r]); if (names && state !== 'empty') words.push([o.word || name, p.x, y, 14, state === 'yours' ? '#d8f79a' : col]); g2.globalAlpha = 1; };
  let over = null; if (mouse && !touch && !ges && !armed) { let best = 30; for (const n of G.nodes) if (n.id && n.g >= 1 && !n.post) { const p = onNode(n, n.job ? 1.2 : 0.8), q = Math.hypot(p.x - mouse.x, p.y - mouse.y); if (p.ok && q < best) { best = q; over = n; } } } canvas.style.cursor = over ? 'pointer' : ''; hover = over;
  for (const n of G.nodes) if (n === over && !n.job) { const p = onNode(n, 2.7); if (!p.ok) continue; taken.push(p); const r = over === n ? 13 : 10; g2.fillStyle = over === n ? '#c8f25a' : '#24401cf0'; g2.strokeStyle = '#c8f25a'; g2.lineWidth = 2; g2.beginPath(); g2.arc(p.x, p.y, r, 0, 7); g2.fill(); g2.stroke(); g2.strokeStyle = over === n ? '#1a3010' : '#e6ff9a'; g2.lineWidth = 2.5; g2.lineCap = 'round'; g2.beginPath(); g2.moveTo(p.x - r / 2, p.y); g2.lineTo(p.x + r / 2, p.y); g2.moveTo(p.x, p.y - r / 2); g2.lineTo(p.x, p.y + r / 2); g2.stroke(); }
  const shows = o => Sim.Under.shows(G, o);
  for (const d of G.deposits) if (d.found && shows(d)) { if (d.k === 'lamp') { sign('lamp', { x: d.x, y: d.y, mine: d.near, word: d.near && (d.out > 0 ? 'Smothered' : 'Lit') }, 5.2, d.near ? 'yours' : '', d.out > 0 ? 1 - d.out / Sim.Under.DIG.out : 1); continue; } const most = d.k === 'honey' ? 4 : 8, sap = d.k === 'sap', state = d.wet ? 'wet' : !sap && d.left < 1 ? 'empty' : d.near ? 'yours' : ''; sign(d.k, { x: d.x, y: d.y, mine: d.near, word: d.wet ? 'Under water' : state && (sap ? (d.dry ? 'Dry, resting' : d.water < 30 ? 'Running low' : 'Sap flowing') : d.busy ? 'Gathering' : 'Beasts near') }, 3.4, state, sap ? (d.water ?? 100) / 100 : d.left / most); } for (const l of G.lairs) if (l.found && !l.dead && shows(l)) sign('den', l, 4.4); for (const f of G.finds) if (f.found && !f.done && f.k !== 'boss' && shows(f)) sign(f.k === 'stone' ? 'stone' : 'nest', f, 3.8);
  for (const w of words) if (fits(...w)) text(...w);
  if (over) { const p = onNode(over, over.job === 'watch' ? 5.4 : 3.6); text(over.job ? Defense.JOBS[over.job].name : 'Add a tower', p.x, p.y - 12, 15, '#eaffb0'); }
  for (const b of G.beasts) { if (b.under || !Sim.isSeen(G, b)) continue; const q = Sim.BEASTS[b.k], v = life.seen.get(b), p = onScreen(b.x, b.y, (v ? v.top * v.size : 2)); if (!p.ok || p.x < -40 || p.x > W + 40) continue; if (b.hp < b.max || q.boss) bar(p, q.boss ? 110 : b.lead ? 64 : 34, b.hp / b.max, q.boss ? Sim.ELEMENTS[q.elem].col : '#ff6a6a'); if (b.flee > 0 || b.angry > 0 && !b.wave && !q.boss && !(b.strand > 0)) text('!', p.x + 24, p.y + 6, 20, b.flee > 0 ? '#ffffff' : '#ff6a4a'); if (b.shut > 0 || b.k === 'hermit' && b.open > 0) text(b.open > 0 ? 'Door open: strike now!' : `Shut in: ${Sim.Shore.DOOR.cracks - (b.cracks || 0)} more ${Sim.Shore.DOOR.cracks - (b.cracks || 0) === 1 ? 'power' : 'powers'} to open`, p.x, p.y + 20, 14, '#a8ffe4'); else if (q.boss && Sim.pierce(G) < 1) text(`Hide blocks ${Math.round(100 * (1 - Sim.pierce(G)))}%, full harm at level ${Sim.BOSS.full}`, p.x, p.y + 20, 14, '#ffd9a0'); }
  for (const n of G.nodes) if (n.id && n.g >= 1 && n.hp < Sim.nodeMax(G, n) * 0.98) bar(onNode(n, 0.2), 30, n.hp / Sim.nodeMax(G, n), '#6fe8ff'); for (const l of G.lairs) if (l.found && !l.dead && l.hp < l.max) bar(onScreen(l.x, l.y, 3.2), 44, l.hp / l.max, '#ff9a6a');
  // names go over the signs and bars, never under them
  for (const [b, [name, rank]] of called) { const v = life.seen.get(b), p = onScreen(b.x, b.y, v ? v.top * v.size : 2); text(name, p.x, p.y - 5, rank === 2 ? 16 : 13, b.trait && !b.rival && !b.lead ? '#d8c8ff' : '#ffd9a0'); }
  for (const n of G.nodes) if (n.off && n.job) { const p = onNode(n, 2.6); if (p.ok) text(Defense.JOBS[n.job].kind === 'economy' ? 'Asleep' : 'No amber', p.x, p.y, 14, '#cfe0ff'); }
  for (const [who, a, v] of life.friends) if (a.hp < Sim.allyMax(G, who) * 0.98) { const p = onScreen(a.x, a.y, v.top * v.size); if (p.ok) bar(p, 30, a.hp / Sim.allyMax(G, who), '#8dffb8'); }
  for (const o of G.deposits.concat(G.finds)) if (o.scout) { const p = onScreen(o.x, o.y, 1.4), u = (U.uT.value * 0.7) % 1; if (p.ok) { g2.globalAlpha = 1 - u; g2.strokeStyle = '#ffffff'; g2.lineWidth = 3; g2.beginPath(); g2.arc(p.x, p.y, 16 + 26 * u, 0, 7); g2.stroke(); g2.globalAlpha = 1; } }
  // a wave shows through the dark
  if (lit.on) night(); else for (const b of G.beasts) if (b.wave && !b.under && !Sim.isSeen(G, b)) { const p = onScreen(b.x, b.y, 1); if (p.ok) { g2.fillStyle = '#ff5a48'; g2.beginPath(); g2.moveTo(p.x, p.y + 7); g2.lineTo(p.x - 7, p.y - 6); g2.lineTo(p.x + 7, p.y - 6); g2.fill(); } }
  // the shore: towers the sea has put to rest, what it has just washed back in, and the rays it left behind
  if (Sim.Shore.here(G)) {
    if (G.sea > 0.05) for (const n of G.nodes) if (n.wet && n.job && n.job !== 'watch' && !n.off) { const p = onNode(n, 2.8); if (!p.ok) continue; tideMark(p.x, p.y, 11); if (names && fits('Resting', p.x, p.y + 26, 14, '#a8f0e0')) text('Resting', p.x, p.y + 26, 14, '#a8f0e0'); }
    for (const f of G.fx) if (f.k === 'wash') { const p = onScreen(f.x, f.y, 2.4 + (2.4 - f.t) * 1.1); if (p.ok) { g2.globalAlpha = Math.min(1, f.t * 1.4); text(`${f.n} washed in`, p.x, p.y - 26, 16, COL[f.r]); g2.globalAlpha = 1; } }
    for (const b of G.beasts) if (b.strand > 0 && Sim.isSeen(G, b)) { const p = onScreen(b.x, b.y, 2.4); if (p.ok) text('Stranded', p.x, p.y - 8, 14, '#ffe08a'); }
  }
  for (const f of G.fx) if (f.k === 'got') { const p = onScreen(f.x, f.y, 3 + (1.2 - f.t) * 1.6); if (p.ok) { g2.globalAlpha = Math.min(1, f.t * 2); text(`+${f.n || 1} ${Sim.RES[f.r]}`, p.x, p.y, 15, COL[f.r]); g2.globalAlpha = 1; } }
  for (const f of G.fx) if (f.k === 'num' && f.n > 0) { const p = onScreen(f.x, f.y, 1.9 + (0.7 - f.t) * 2.2); g2.globalAlpha = Math.min(1, f.t * 3); text(f.n, p.x, p.y, f.n > 40 ? 20 : 15, f.n > 40 ? '#fff0a0' : '#ffffff'); g2.globalAlpha = 1; }
  if (grow?.to) { const a = G.nodes.find(n => n.id === grow.id); if (a) { const d = Sim.dist(a, grow.to), L = Math.min(d, Sim.segMax(G)), c = Sim.cost(G, L), ok = c <= G.sap, e = { x: a.x + (grow.to.x - a.x) / (d || 1) * L, y: a.y + (grow.to.y - a.y) / (d || 1) * L }; g2.strokeStyle = ok ? '#8ff6ff' : '#ff8a7a'; g2.lineWidth = 4; g2.lineCap = 'round'; g2.setLineDash([2, 10]); g2.beginPath(); const s = seatOf(a); for (let i = 0; i <= 12; i++) { const p = onScreen(s.x + (e.x - s.x) * i / 12, s.y + (e.y - s.y) * i / 12, 0.4); i ? g2.lineTo(p.x, p.y) : g2.moveTo(p.x, p.y); } g2.stroke(); g2.setLineDash([]); const p = onScreen(e.x, e.y, 1.4); text(`${c} sap${Sim.Shore.here(G) && Sim.Shore.low(e) ? ', low ground' : ''}`, p.x, p.y, 16, ok ? '#c8fbff' : '#ffb0a0'); const by = guards(e).filter(g => g.on).map(g => g.n.id ? Defense.JOBS[g.n.job]?.name || 'New trunk' : 'Your trunk'), kinds = [...new Set(by)]; text(by.length ? `Defended by ${kinds.slice(0, 2).join(' and ').replace('Your', 'your')}${kinds.length > 2 ? ' and more' : ''}` : 'No tower reaches here', p.x, p.y + 18, 14, by.length ? '#c8f25a' : '#ffc08a'); } }
  const old = Sim.World.beast(G), oldAt = old && onScreen(old.x, old.y, 3), lostIt = oldAt && !(old.dig > 0) && (!oldAt.ok || oldAt.x < 0 || oldAt.x > W || oldAt.y < 0 || oldAt.y > H);
  for (const s of lostIt ? [null] : G.siege.phase !== 'calm' ? G.siege.from : []) { const an = (s ? Defense.SIDES[s] : Math.atan2(wz(old.y) - cam.z, wx(old.x) - cam.x)) + cam.yaw, x = W / 2 + Math.cos(an) * W * 0.42, y = H / 2 + Math.sin(an) * H * 0.34; g2.save(); g2.translate(x, y); g2.rotate(an); g2.globalAlpha = 0.6 + 0.4 * Math.sin(U.uT.value * 6); g2.fillStyle = '#ff5a48'; g2.beginPath(); g2.moveTo(16, 0); g2.lineTo(-9, -12); g2.lineTo(-4, 0); g2.lineTo(-9, 12); g2.fill(); g2.restore(); }
}

const box = () => ($('sheet').hidden ? {} : $('sheet').dataset);

// ---------- the small map: up is always the way you are looking. The boss is on it only once you have found it. ----------
const map = $('map'), g3 = map.getContext('2d'), dark = document.createElement('canvas'), gd = dark.getContext('2d'); dark.width = COLS; dark.height = ROWS; const pools = document.createElement('canvas'), gp = pools.getContext('2d'), FINE = 100; pools.width = pools.height = FINE; let mapped = -1, mapped2 = null, mapped3 = '', mapped4 = 0;
function chart() {
  const R = map.clientWidth, k = Math.min(2, devicePixelRatio || 1); if (!R) return; if (map.width !== R * k) map.width = map.height = R * k;
  if (mapped !== G.seenCount || mapped2 !== G || mapped3 !== G.zone || mapped4 !== lit.n) { mapped4 = lit.n; mapped = G.seenCount; mapped2 = G; mapped3 = G.zone; const [dim, lit3] = PLACES[G.zone].map.map(c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255, 255]; }), half = dim.map((v, i) => (v * 7 + lit3[i] * 3) / 10), im = gd.createImageData(COLS, ROWS); for (let i = 0; i < COLS * ROWS; i++) im.data.set(G.seen[i] ? (lit.on && !lit.map[i] ? half : lit3) : dim, i * 4); gd.putImageData(im, 0, 0);
    if (Sim.Shore.here(G)) { const w = gp.createImageData(FINE, FINE), side = Sim.W / FINE; for (let i = 0; i < FINE * FINE; i++) { const x = i % FINE, y = Math.floor(i / FINE); if (G.seen[Math.floor(y * ROWS / FINE) * COLS + Math.floor(x * COLS / FINE)] && Sim.Shore.low({ x: (x + 0.5) * side, y: (y + 0.5) * side })) w.data.set([24, 96, 104, 255], i * 4); } gp.putImageData(w, 0, 0); } }
  const c = R / 2, z = (c - 3) / (HALF * 1.12); g3.setTransform(k, 0, 0, k, 0, 0); g3.clearRect(0, 0, R, R); g3.save(); g3.beginPath(); g3.arc(c, c, c - 2, 0, 7); g3.fillStyle = PLACES[G.zone].map[0]; g3.fill(); g3.clip(); g3.translate(c, c); g3.rotate(cam.yaw); g3.drawImage(dark, -HALF * z, -HALF * z, 2 * HALF * z, 2 * HALF * z); if (Sim.Shore.here(G)) { g3.globalAlpha = 0.2 + 0.55 * (G.sea || 0); g3.drawImage(pools, -HALF * z, -HALF * z, 2 * HALF * z, 2 * HALF * z); g3.globalAlpha = 1; }
  const dot = (o, col, r) => { g3.fillStyle = col; g3.beginPath(); g3.arc(wx(o.x) * z, wz(o.y) * z, r, 0, 7); g3.fill(); }; g3.strokeStyle = '#8ff6ff'; g3.lineWidth = 1.4; g3.beginPath(); for (const n of G.nodes) { const a = G.nodes.find(m => m.id === n.p); if (a) { const q = Sim.tip(G, n); g3.moveTo(wx(a.x) * z, wz(a.y) * z); g3.lineTo(wx(q.x) * z, wz(q.y) * z); } } g3.stroke();
  for (const d of G.deposits) if (d.found) { if (d.near) dot(d, '#c8f25a', 3.2); dot(d, d.k === 'lamp' ? (d.near && !(d.out > 0) ? '#ffd0f4' : '#a8589a') : d.left || d.k === 'sap' ? COL[d.k] : '#9a90b4', d.near ? 1.8 : d.left || d.k === 'sap' ? 2 : 1.1); } for (const l of G.lairs) if (l.found && !l.dead) dot(l, '#ff4a3a', 3); for (const f of G.finds) if (f.found && !f.done && f.k !== 'boss') dot(f, '#ffffff', 2.4); dot(TRUNK, '#c8fbff', 3.4);
  for (const r of world.ending.roots.values()) if (r.a != null) { const c = Math.cos(r.a) * z, s = Math.sin(r.a) * z, d = Math.max(3, HALF * 1.35 * (1 - r.g)); g3.strokeStyle = WOVEN[r.id]; g3.lineWidth = 3; g3.beginPath(); g3.moveTo(c * HALF * 1.35, s * HALF * 1.35); g3.lineTo(c * d, s * d); g3.stroke(); }
  if (lit.on) for (const d of Sim.Under.glimpses(G)) dot(d, '#a8589a', 1.5);
  for (const b of G.beasts) if (b.lit === false && !Sim.BEASTS[b.k].boss && !Sim.Under.eyes(G, b)) continue; else if (b.wave) dot(b, b.lit === false ? '#a83a48' : '#ff5a48', b.lead ? 4 : b.lit === false ? 1.8 : 2.4); else if (Sim.BEASTS[b.k].boss) dot(b, '#ffb060', 4.5); else if (b.rival && Sim.isSeen(G, b)) dot(b, '#ffcf4a', 3);
  g3.strokeStyle = '#f4ecffcc'; g3.lineWidth = 1.5; g3.beginPath(); g3.arc(cam.x * z, cam.z * z, Math.max(5, cam.d * 0.36 * z), 0, 7); g3.stroke(); g3.restore(); const nx = c + Math.sin(cam.yaw) * (c - 10), ny = c - Math.cos(cam.yaw) * (c - 10); g3.font = '700 13px "Alegreya Sans",system-ui,sans-serif'; g3.textAlign = 'center'; g3.lineWidth = 3; g3.strokeStyle = '#120a2a'; g3.strokeText('N', nx, ny + 4); g3.fillStyle = '#f4ecff'; g3.fillText('N', nx, ny + 4);
}
map.onclick = e => { const r = map.getBoundingClientRect(), c = r.width / 2, z = (c - 3) / (HALF * 1.12), x = (e.clientX - r.left - c) / z, y = (e.clientY - r.top - c) / z, a = Math.cos(cam.yaw), s = Math.sin(cam.yaw); cam.x = x * a + y * s; cam.z = -x * s + y * a; cam.ease = 1.2; clampCam(); };

// ---------- speed ----------
const frames = []; let tuneT = 0, gain0 = 0, stuck = 0, from = null;
function stats() { const f = [...frames].sort((a, b) => a - b), n = f.length || 1, sum = f.reduce((a, b) => a + b, 0); return { avg: Math.round(1000 * n / (sum || 1)), low: Math.round(1000 / (f[Math.floor(n * 0.99)] || 16.7)) }; }
// automatic: draw fewer pixels first, then fewer things, and stop if neither helps (some phones hold 30 to save power)
function tune(dt) {
  if (!auto || (tuneT += dt) < 2.5 || frames.length < 60) return; tuneT = 0; const f = frames.slice(-90), ms = f.reduce((a, b) => a + b, 0) / f.length;
  if (ms < 20.5 || stuck > 1) { gain0 = 0; return; } if (gain0 && ms > gain0 * 0.93 && ++stuck > 1) { setLevel(from.level); scale = from.scale; size(); return; } gain0 = ms; from = from || { level, scale };
  if (scale > 0.72) { scale -= 0.14; size(); } else if (level !== 'low') { setLevel(level === 'high' ? 'medium' : 'low'); }
}
let last = 0, hudT = 0;
function frame(ms) {
  requestAnimationFrame(frame); const real = ms - last, dt = Math.min(0.05, real / 1000 || 0); last = ms; if (document.hidden) return; if (playing && real < 250 && real > 0) { frames.push(real); if (frames.length > 7200) frames.shift(); }
  tick(dt); tune(dt);
}
function tick(dt) {
  U.uT.value += dt; const run = playing && !panels.isOpen() && !stage; if (run) Sim.step(G, dt); if (playing) events();
  // what was in the air when a boss fell finishes on its own
  if (fall) { G.fx = G.fx.filter(f => (f.t -= dt) > 0); fall.step(dt); if (fall) $('fell').style.opacity = fall.words; }
  // your first tree, seen from afar, brings its own light with it
  tale.tick(dt, run); if (run) slide(dt); world.afar = !playing || stage === 'scenic' || stage === 'fall'; tintTo(world.home || G.zone === 'glimmer' ? (Sim.World.busy(G) && !fall && !skipScene ? 'dusk' : Sim.World.has(G) ? 'dawn' : 'glimmer') : G.zone, Math.min(1, dt * 2.5)); storm(dt); updateSeen(G, dt); world.sync(G, U.uT.value, dt); life.beacons = playing && !stage; life.sync(G, dt); grove.sync(G, world, life, U.uT.value, dt, stage === 'grove'); life.finish(); look(U.uT.value, dt); life.lit(U.uFocus.value);
  if (G.bark > 0) life.ring(0, 0, 4.4, 0.92, [1, 0.7, 0.35], 1.2, 0.5);
  if (G.path && run && Math.random() < dt * 5 * G.form) life.spark((Math.random() - 0.5) * 7 * world.grown, G.path === 'ember' ? 2 : 6 * world.grown, (Math.random() - 0.5) * 7 * world.grown, 1, G.path === 'ember' ? [1, 0.45, 0.1] : [0.3, 0.8, 1], { up: G.path === 'ember' ? 4 : 0.2, speed: 0.4, size: 0.2, life: 1.6 });
  if (armed) { const p = mouse || { x: W / 2, y: H / 2 }, w = pick(p.x, p.y); if (w && !touch) life.ring(wx(w.x), wz(w.y), Sim.radius(G, armed) * S, 0.95, [0.9, 1, 0.7], 1, 1); }
  if (playing && !stage) reaches();
  post.mix.uniforms.hurt.value = playing && Math.max(0, 0.35 - G.hp / Sim.maxHp(G)) * 1.6; post.render(scene, camera); marks();
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').textContent = ''; if ((hudT -= dt) <= 0) { hudT = 0.15; hud(); chart(); }
  if (run && (saveT -= dt) <= 0) { saveT = 5; save(); }
}
// sound listens in through this: it follows the camera, so a noise comes from the side you would see it on
window.__game = { get G() { return playing ? G : null; }, cam: { where(at) { const p = onScreen(at.x, at.y, 1), x = p.x / W * 2 - 1, y = p.y / H * 2 - 1; return { side: Math.max(-0.85, Math.min(0.85, p.ok ? x : -x)), seen: p.ok && Math.abs(x) < 1 && Math.abs(y) < 1 }; } } };
// the work of building models, a piece at a time while nothing is waiting for it
const todo = []; let busyT = 0; function soon(...jobs) { todo.push(...jobs); if (!busyT) busyT = setTimeout(later, 400); } function later() { busyT = 0; todo.shift()?.(); if (todo.length) busyT = setTimeout(later, 30); }
// the jointed double that plays a boss's death is made well before it is needed
function understudy() { for (const k of kinds().filter(k => Sim.BEASTS[k]?.boss).flatMap(cast)) if (!life.puppets?.[k]) soon(() => puppet(life, k), () => renderer.compile(puppet(life, k).m, camera, scene)); }
soon(...warm(), ...kinds().map(k => () => life.herd(k))); understudy();
size(); requestAnimationFrame(frame); document.body.classList.add('ready'); window.glim = { get G() { return G; }, set G(N) { G = N; arrive(); }, tale, cam, panels, game, grove, tick, post, stats, life, world, setLevel, renderer, arrive };
