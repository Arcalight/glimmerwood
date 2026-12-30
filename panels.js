// Everything you read and choose: help, skills, evolving, feeding, friends, the Grove, grafts, towers and settings.
// The wording and choices follow the 2D game's ui.js. The tree itself is the picture: some panels move the camera to it.
const { ZONES, HOMES, HOME_COST, BEASTS, RES, SKILLS, ALLIES, TREE_PATHS, TREE_STEPS, ALLY_STEPS, TYPES, GATES, EVOLVE_COST, CHANGE_COST, BOON_MAX, CHOICES, NEEDED, ELEMENTS, Rivals, Traits, Jobs, Threats } = Sim;
import { PLACES } from './places.js';
const $ = id => document.getElementById(id);
export const COL = { amber: '#ff9d1c', honey: '#ffe06a', ember: '#ff6a3a', tide: '#35f0dc', frost: '#d8f4ff', storm: '#c99bff', sap: '#8fdcff', lamp: '#ff9ae8' };
const el = (tag, cls, html, on) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (on) e.onclick = on; return e; };
const cap = r => r[0].toUpperCase() + r.slice(1), price = c => `${c.amber} amber, ${c.honey} honeycomb`;

// game: { G, touch, save, hud, stage(name), preview(type, stage), ceremony(done), restart, speed() ... } from main.js
export function makePanels(game) {
  const queue = [], box = $('sheet'), tap = game.touch ? 'Tap' : 'Click'; let busy = false, body = box, tab = 'Skills'; const at = { Shape: '', Grove: '' }, pick = {};
  const isOpen = () => !box.hidden || busy;
  // Lime always means "do this", a light blue outline "chosen", amber what it costs.
  // place: 'grove' shows your tree up close beside the panel, otherwise the wood stays where it was.
  // on: one of the four tabs of the tree menu. shut: false when the panel has to be answered. tray: the slim one for towers
  function panel(title, build, place = null, { on = null, shut = false, tray = false } = {}) {
    const same = !box.hidden && box.dataset.t === title, y = same ? body.scrollTop : 0; game.preview(null);
    box.hidden = false; box.innerHTML = ''; box.dataset.t = title; delete box.dataset.node; delete box.dataset.job; box.setAttribute('aria-label', title); document.body.classList.toggle('tray', tray);
    if (!tray) {
      const hd = el('div', 'hd'); box.append(hd); const due = on && todo();
      if (on) for (const t in TABS) { const b = el('button', t === on ? 'at' : '', `${t}${due[t] && t !== on ? '<u aria-label="something to do"></u>' : ''}`, () => { game.save(); TABS[t](); }); b.setAttribute('aria-pressed', t === on); hd.append(b); } else hd.append(el('h2', '', title));
      if (on || shut) { const x = el('button', 'x', '✕', close); x.setAttribute('aria-label', 'Close'); hd.append(x); }
    }
    if (on) tab = on; body = el('div', 'bd'); box.append(body); build(body); body.scrollTop = y;
    game.stage(place); if (!same) { box.style.pointerEvents = 'none'; setTimeout(() => { box.style.pointerEvents = ''; }, 300); }
  }
  // ---------- the World Tree: the ending, and what comes after ----------
  const World = Sim.World, PLACE = { rime: 'the ice', mire: 'the mire', crag: 'the crag', basin: 'the basin', under: 'the cavern', shore: 'the shore' };
  const worldOpen = G => World.open(G) || !!G.world || !!(G.others && G.others.length), worldDue = G => (World.ready(G) || World.late(G)) && !World.busy(G) && G.zone === 'glimmer';
  const spare = G => World.left(G).length - World.NEED; // trees that come by themselves at the end
  function worldTab(b) {
    const G = game.G, f = G.finale, call = id => { box.hidden = true; if (World.call(G, id)) { game.say(id === 'glimmer' ? 'Your oldest roots wake. Every beast in the wood can feel it.' : World.TREES[id].say); close(); } else grove('world'); };
    if (World.busy(G)) { p(b, 'It has begun. Hold on.'); main(b, 'Go back'); return; }
    if (Threats.here(G)) { p(b, 'Not while this zone is under attack.'); main(b, 'Go back'); return; }
    if (World.open(G) && G.zone !== 'glimmer') { p(b, 'The trees you left behind can grow together into one. It has to begin where you did.'); main(b, 'Go home to Glimmerwood', () => go('glimmer')); }
    else if (World.open(G) && G.stage < 3) p(b, `The trees you left behind can grow together into one, once your first tree has reached its last evolution. That is at level ${GATES[2]}. Experience from every zone counts toward it.`);
    else if (World.open(G) && !G.world) {
      p(b, '“They can hear me. All of them, through the ground.”', 'q'); p(b, 'The seven old trees stood apart and kept their water. Yours can grow together into one, the World Tree, and share it out until every spring runs again. First your own roots reach out, then you call the others home. The Old Hunger will smell it and send beasts from every side. Hold them off while each tree arrives.');
      p(b, `${G.lvl < 16 ? 'You begin at level 16, on the strength of the others. ' : ''}${spare(G) > 0 ? `You hold more zones than you need, so ${spare(G) > 1 ? 'the other trees' : 'a fourth tree'} will come when you need help most. ` : 'Take another zone as well and its tree will come to help. '}Losing costs a tenth of what you carry, and no tree that has joined you.`, 'hint'); main(b, 'Begin', () => call('glimmer'));
    } else if (World.open(G) && World.toCall(G)) {
      line(b, `${G.world.trees.length} of ${World.NEED + 1} joined`, 'Choose who comes next'); for (const id of World.left(G)) { const c = el('div', 'card', `<b>The tree from ${PLACE[id]}</b><p>Its gift: ${World.TREES[id].gift.toLowerCase().replace(/^./, x => x.toUpperCase())} Its own beasts will follow it: ${World.TREES[id].kinds.map(k => BEASTS[k].name.toLowerCase()).join(', ')}.</p>`); b.append(c); btn(c, `Call it${f?.kept?.zone === id ? `<small>${Math.round(f.kept.p * 100)}% of the way already</small>` : ''}`, () => call(id), { cls: 'main' }); }
      btn(b, 'Not yet', close, { cls: 'mid' });
    } else if (World.open(G)) { p(b, 'Your trees are one, and the Old Hunger is still under you.'); if (f?.stage > 1) p(b, `It is wounded. You will meet it at part ${f.stage} of 3.`); p(b, 'Mend, arm and grow first if you like. It waits until you call it.', 'hint'); main(b, 'Face it', () => { box.hidden = true; World.wake(G); game.events(); if (box.hidden) close(); }); btn(b, 'Not yet', close, { cls: 'mid' }); }
    if (World.has(G)) {
      if (G.tale?.end) h3(b, Sim.Story.ENDS[G.tale.end].name); p(b, `${G.world.trees.length} trees grown into one. Waves come from every zone now, and each is stronger than the last.`); for (const id of G.world.trees) line(b, `<b>${World.TREES[id].name}</b>`, World.TREES[id].gift);
      if (World.late(G)) for (const id of World.left(G)) { const c = el('div', 'card', `<b>The tree from ${PLACE[id]}</b><p>It can still join you. Its gift: ${World.TREES[id].gift} Its beasts will follow it.</p>`); b.append(c); if (G.zone === 'glimmer') btn(c, 'Call it', () => call(id), { cls: 'main' }); else btn(c, 'Go home to call it', () => go('glimmer')); }
      const c = el('div', 'card', '<b>A seed of your own</b><p>Plant a new sapling in a harder wood. It starts with one of your powers. This tree waits here, whole, for as long as you like.</p>'); b.append(c); btn(c, 'Choose its power', sowing, { cls: 'main' });
    }
    if (G.others?.length) { h3(b, 'Your other trees'); G.others.forEach((o, i) => btn(b, `${nameOf(o)}<small>Level ${o.lvl}${o.cycle ? `, cycle ${o.cycle + 1}` : ''}. Go to it; this one waits as it is.</small>`, () => cross(nameOf(o), () => World.visit(game.G, i), null))); }
  }
  // choosing what a new sapling inherits
  function sowing() {
    const G = game.G, list = World.seeds(G), on = list.includes(pick.seed) ? pick.seed : list[0], P = Sim.POWERS;
    panel('A new sapling', b => {
      p(b, '“One seed. This time, somebody will be watching over it.”', 'q'); h3(b, 'It is born with'); const r = el('div', 'cols boons'); b.append(r); for (const id of list) { const e = btn(r, P[id].name, () => { pick.seed = id; sowing(); }, { cls: `next${id === on ? ' pick' : ''}` }); e.setAttribute('aria-pressed', id === on); }
      p(b, World.TEXT[on]); p(b, `Everything else starts from nothing, in a new valley. Beasts there are about ${Math.round(40 * ((G.cycle || 0) + 1))}% stronger than in your first wood and already know some tricks.`); p(b, 'Your World Tree and all it has are kept. Go back to it any time from the Grove tab.', 'hint');
      main(b, `Plant it with ${P[on].name}`, () => cross('A new wood', () => { game.newValley(); return World.sow(game.G, on); }, () => scene('wake', () => info('Glimmerwood, again', [`You begin with ${P[on].name}. Your World Tree waits in the Grove tab.`], 'Open your eyes')))); btn(b, 'Not now', close, { cls: 'mid' });
    }, 'home');
  }
  function cross(name, swap, then) { queue.length = 0; box.hidden = true; busy = true; game.preview(null); game.cross(name, PLACES.glimmer.map[0], swap, () => { busy = false; pick.seed = null; tab = 'Skills'; at.Grove = ''; if (then) then(); else { close(); owed(); } }); }
  // ---------- the story: scenes hold everything else back until they are done (tale.js) ----------
  function scene(id, then = close) { box.hidden = true; document.body.classList.remove('tray'); busy = true; game.preview(null); game.scene(id, () => { busy = false; then(); }); }
  // what this tree grew past before it could be asked, or was asked as the game was shut
  const owed = () => { for (const id of Sim.Story.owed(game.G)) show(() => scene(id)); };
  function story() {
    const G = game.G, T = Sim.Story.of(G), told = Sim.Story.story(G);
    panel('Your story', b => {
      if (T.end) p(b, `You became <b>${Sim.Story.ENDS[T.end].name}</b>.`); else p(b, told.length ? 'What you have answered so far. Together, your answers decide what the World Tree becomes.' : 'Nobody has asked you anything yet. They will, when you evolve and when a great beast falls.');
      for (const s of told) b.append(el('div', 'card', `<b>${s.title}</b><p>“${s.words}”</p><small>${s.perk}</small>`));
      if (told.length) p(b, 'What each answer gives you rests while you face the Old Hunger.', 'hint'); h3(b, 'Remarks while you play'); seg(b, [['on', 'On'], ['off', 'Off']], game.chatty ? 'on' : 'off', k => { game.chatty = k === 'on'; story(); });
    }, null, { shut: true });
  }
  // a save that already holds enough zones hears about it once
  function herald() { const G = game.G; if (!World.open(G) || G.world || G.sawWorld) return; G.sawWorld = 1; show(() => grove('world')); }
  function close() { if (game.stale) return; box.hidden = true; document.body.classList.remove('tray'); game.preview(null); game.stage(null); game.save(); game.hud(); if (queue.length) queue.shift()(); }
  const show = fn => (isOpen() ? queue.push(fn) : fn());
  const btn = (b, html, on, { cls = '', off = false } = {}) => { const e = el('button', cls, html, on); e.disabled = off; b.append(e); return e; };
  const main = (b, text, on = close, off = false) => btn(b, text, on, { cls: 'main', off });
  // a strip of choices with one of them chosen. list: [id, label, small text, disabled]
  const seg = (b, list, now, on) => { const r = el('div', 'seg'); b.append(r); for (const [id, label, small, off] of list) { const e = btn(r, `${label}${small ? `<small>${small}</small>` : ''}`, () => on(id), { cls: id === now ? 'sel' : '', off }); e.setAttribute('aria-pressed', id === now); } return r; };
  const line = (b, left, right = '') => b.append(el('div', 'lb', `<span>${left}</span><span>${right}</span>`));
  const p = (b, html, cls = '') => b.append(el('p', cls, html));
  const h3 = (b, html) => b.append(el('h3', '', html));
  const meter = (label, have, need, col) => el('div', 'meter', `<span>${label}</span><div><i style="width:${Math.min(100, 100 * have / need)}%;background:${col}"></i></div><span>${Math.min(have, need)}/${need}</span>`);
  const info = (title, lines, text = 'Continue', on = close) => panel(title, b => { lines.forEach(t => p(b, t, t.startsWith('“') ? 'q' : '')); main(b, text, on); });
  const purse = () => { const G = game.G; return `You have ${G.res.amber} amber and ${G.res.honey} honeycomb.`; };

  // ---------- the tree menu: one button, four tabs ----------
  // what is waiting to be done on each tab; the button on screen shows the sum
  function todo() {
    const G = game.G, eats = k => { const a = G.allies[k]; return a.honey < 8 && G.res.honey || Sim.allyStage(a) < 2 && (a.path ? G.res[a.path] : ALLIES[k].pair.some(c => G.res[c])); };
    return { Skills: Math.min(G.points, Sim.learnable(G)), Shape: +!!Sim.evolveReady(G) + +feedable(G) + +graftable(G), Friends: +Object.keys(G.allies).some(eats), Grove: +!!Sim.canBuild(G) + +worldDue(G) + +farThreat(G) };
  }
  const graftable = G => Traits.grafts(G).length < Math.min(Traits.SLOTS, Traits.owned(G).length);
  const feedable = G => [['path', 'form', ['ember', 'tide']], ['path2', 'form2', ['frost', 'storm']]].some(([P, F, pair]) => G[F] < 2 && (G[P] ? G.res[G[P]] : pair.some(c => G.res[c])));
  const TABS = { Skills: () => skills(), Shape: () => shape(), Friends: () => friends(), Grove: () => grove() };
  // opens where there is something to do, or where you were last
  function tree() { const due = todo(); if (Sim.evolveDue(game.G)) return shape('form'); TABS[due[tab] ? tab : Object.keys(TABS).find(t => due[t]) || tab](); }

  // ---------- how to play ----------
  const help = () => panel('How to play', b => {
    const zone = ZONES[game.G.zone], [one, two] = zone.crystals, boss = BEASTS[zone.boss];
    const all = document.createElement('div'); all.className = 'help'; b.append(all);
    ['Your tree, at the lower right, holds everything you choose: Skills, Shape, Friends and Grove. The number on it counts what is waiting to be done.',
      `Drag out from your tree or a bush to grow a branch. That costs sap. ${game.touch ? 'Drag the ground to look around, pinch to zoom, and twist two fingers to turn.' : 'Drag the ground or use W A S D to look around, the wheel to zoom, and Q and E to turn.'}`,
      'Branches light up the dark and gather what is beside them, but they do not fight. Your trunk does, and so do the towers you add.',
      'A beam of light marks a resource no branch has reached. Once it is yours, your roots curl around it and its sign gets a green ring, which shows how much is left. A small, faint sign means it is empty for now and growing back.',
      'While you drag a branch, rings show how far your nearby towers reach, and words at the tip say whether it would be defended.',
      `${tap} a bush to choose a tower for it. A ring shows how far each would reach before you pay. It costs ${Defense.SAP} sap. A few towers are free; each one more costs amber every ${Defense.BILL_EVERY} seconds. When amber runs short, the newest shut down until you can pay.`,
      'From level 3, waves march on your trunk, from any side. The red arrows show which. The wave button counts down, and can start one early. Nothing attacks while you are away.',
      `${tap} a power, then ${tap.toLowerCase()} the ground to use it.${game.touch ? '' : ' Or point at a spot and press its number. Escape cancels.'}`,
      `At levels ${GATES.join(', ')} you stop levelling until you evolve. The first time, you choose your shape: Guardian, Spire or Grove. You can change it later, at a cost.`,
      `${cap(one)} crystals grow on one side of this valley and ${two} crystals on the other. Under Your tree, feed them to yourself on the Shape tab, or to a companion on the Friends tab, to change what you become.`,
      'The Grove tab is your own tree, up close. Build homes there, and a companion that stays behind can gather, scout or guard from one.',
      'A badly hurt beast may run. If it gets away, or fells your trunk, it comes back with a name, stronger, and worth far more. Snare stops a runner.',
      `Somewhere out there is ${boss.name.replace(/^The /, 'the ')}. Only your ${Sim.BOSS.points} nearest towers can reach it, and you do full harm from level ${Sim.BOSS.full}. A red circle warns you of its attacks: Snare it to stop them. ${ELEMENTS[boss.elem].warn}`,
      ...(zone.land ? [zone.land] : []), `Beating the Hollow Stag opens the way to ${['four', 'five', 'six'][CHOICES.length - 4] || CHOICES.length} more zones. Take any ${NEEDED}, in any order. A new sprout starts small, and keeps your skills, crystal changes and companions.`,
      `With Glimmerwood and any ${Sim.World.NEED} other zones won, your trees can join into the World Tree. Begin it in the Grove, whenever you like. Losing costs you a little, and nothing that has joined you is ever lost.`,
      'Now and then a stronger attack gathers at a zone you have won and left. Go back to beat it for a good reward, or leave it to the towers you built there. The zone stays yours either way, and time only counts while you play.',
      'Your tree is saved on this device as you play.'
    ].forEach(t => p(all, t)); main(b, 'Continue');
  });

  // ---------- Shape: evolving, feeding and grafts. The tree in front of you takes each shape as you choose it ----------
  const stageName = () => { const G = game.G; return G.stage ? TYPES[G.type].stages[G.stage - 1] : ''; };
  const treeName = () => { const G = game.G; return G.world?.won && G.zone === 'glimmer' ? 'World Tree' : [stageName(), G.path && TREE_PATHS[G.path].name[G.form - 1], G.path2 && TREE_PATHS[G.path2].name[G.form2 - 1]].filter(Boolean).join(', ') || (G.zone === 'glimmer' ? 'Sapling' : 'Sprout'); };
  const nameOf = o => [o.world?.won ? 'World Tree' : '', o.type && o.stage ? TYPES[o.type].stages[o.stage - 1] : 'Sapling'].filter(Boolean).join(', ');
  function become(change) { // light gathers, the old shape goes, the new one stands up
    const was = game.G.stage; if (!change()) return; const G = game.G, T = TYPES[G.type], stage = G.stage; pick.type = pick.change = null;
    box.hidden = true; busy = true; game.preview(null); game.save(); game.hud();
    const risen = () => panel(T.stages[stage - 1], b => { p(b, T.steps[stage - 1]); p(b, stage < 3 ? `You can level again. The next evolution waits at level ${GATES[stage]}.` : 'You can level again.'); main(b, 'Rise'); }, 'grove');
    game.ceremony(() => { busy = false; if (stage > was) scene(`evolve${stage}`, risen); else risen(); });
  }
  function shape(part = at.Shape) {
    const G = game.G, own = Traits.owned(G), dot = on => (on ? '<u aria-label="something to do"></u>' : ''), parts = [['form', `Form${dot(Sim.evolveReady(G))}`], ['feed', `Crystals${dot(feedable(G))}`], ...(own.length ? [['grafts', `Grafts${dot(graftable(G))}`]] : [])]; if (!parts.some(q => q[0] === part)) part = 'form'; at.Shape = part; let after = null;
    panel('Your shape', b => { seg(b, parts, part, k => { pick.change = null; shape(k); }); after = { form, feed, grafts }[part](b); }, 'grove', { on: 'Shape' }); after?.();
  }
  // choosing between the kinds of tree: tap one and the tree beside you tries it on
  function shapes(b, types, ok, go, word, note) {
    const on = types.includes(pick.type) ? pick.type : types[0], T = TYPES[on];
    seg(b, types.map(t => [t, TYPES[t].name]), on, t => { pick.type = t; shape('form'); });
    p(b, `<b>${T.shape}.</b> ${T.text}`); p(b, T.steps[Math.max(0, game.G.stage - 1)]); p(b, note, 'hint'); main(b, `${word} ${T.name}`, () => become(() => go(on)), !ok);
    return () => game.preview(on, Math.max(1, game.G.stage));
  }
  function form(b) {
    const G = game.G, due = Sim.evolveDue(G), cost = EVOLVE_COST[G.stage];
    if (!G.stage) {
      if (due) { p(b, '“My bark is splitting. I can be more than this. What do I reach for?”', 'q'); return shapes(b, Object.keys(TYPES), Sim.evolveReady(G), t => Sim.evolve(G, t), 'Become', 'You cannot level further until you choose. You can change later, at a cost.'); }
      h3(b, treeName()); p(b, `At level ${GATES[0]} you choose what kind of tree to be: a great trunk, twisted trunks, or many.`); return null;
    }
    const T = TYPES[G.type];
    if (pick.change) { const back = shapes(b, Object.keys(TYPES).filter(t => t !== G.type), Sim.canAfford(G, CHANGE_COST), t => Sim.changeType(G, t), 'Become', `Costs ${price(CHANGE_COST)}. ${purse()} Your stage stays, and points spent on ${T.name} come back.`); btn(b, `Stay ${stageName()}`, () => { pick.change = null; shape('form'); }, { cls: 'mid' }); return back; }
    h3(b, stageName()); p(b, T.text);
    if (G.stage >= 3) p(b, G.world?.won ? 'You are the World Tree. Each level still makes you greater.' : 'You have reached your last evolution. One thing is left to become: the World Tree, in your Grove.');
    else { const c = el('div', 'card', `<b>Next: ${T.stages[G.stage]}</b><p>${T.steps[G.stage]}</p>`); b.append(c); if (!due) c.append(el('p', 'cost', `Reach level ${GATES[G.stage]}. It costs ${price(cost)}.`)); else btn(c, `Evolve for ${price(cost)}`, () => become(() => Sim.evolve(G)), { cls: 'main', off: !Sim.canAfford(G, cost) }); if (due && !Sim.canAfford(G, cost)) p(c, purse(), 'hint'); }
    btn(b, `Take another shape<small>${price(CHANGE_COST)}</small>`, () => { pick.change = 1; shape('form'); }); return null;
  }
  function feed(b) {
    const G = game.G;
    for (const [P, F, pair, label] of [['path', 'form', ['ember', 'tide'], 'Your body'], ['path2', 'form2', ['frost', 'storm'], 'Your crown']]) {
      if (P === 'path2' && !Sim.opened(G) && !(G.form2 || G.res.frost || G.res.storm)) continue; // no such crystals in the first wood
      const path = G[P], n = G[F], [a, c] = pair; h3(b, `${label}${path ? ': ' + TREE_PATHS[path].name[n - 1] : ''}`);
      if (n >= 2) { p(b, TREE_PATHS[path].text[1]); continue; } const need = TREE_STEPS[n];
      if (path) { b.append(meter(cap(path), G.feed[path], need, COL[path])); p(b, `Next, ${TREE_PATHS[path].name[n]}: ${TREE_PATHS[path].text[n]}`); }
      else { b.append(meter('Fed', G.feed[a] + G.feed[c], need, `linear-gradient(90deg,${COL[a]},${COL[c]})`)); p(b, `<b>${cap(a)}</b> (${G.feed[a]} so far): ${TREE_PATHS[a].text[0]}<br><b>${cap(c)}</b> (${G.feed[c]} so far): ${TREE_PATHS[c].text[0]}`); p(b, `At ${need}, whichever is more decides your path for good.`, 'hint'); }
      const r = el('div', 'food'); b.append(r); for (const k of pair) btn(r, `Absorb ${k}<small>You have ${G.res[k]}</small>`, () => { if (Sim.feedTree(G, k)) { game.fed(k); game.save(); shape('feed'); game.events(); game.hud(); } }, { off: !G.res[k] || !!(path && path !== k) });
    }
  }
  function grafts(b, again = () => shape('grafts')) {
    const G = game.G, { TRAITS, SLOTS, SWAP_COST } = Traits, have = Traits.grafts(G), own = Traits.owned(G), can = Sim.canAfford(G, SWAP_COST), did = () => { pick.graft = null; game.save(); again(); game.hud(); }; G.sawGrafts = own.length;
    line(b, `${have.length} of ${SLOTS} grafts in place`, 'Filling an empty slot is free');
    for (const id of own) {
      const T = TRAITS[id], on = have.includes(id), c = el('div', `card${on ? ' got' : ''}`, `<b>${T.name}</b>${on ? '<em>✓ Grafted</em>' : ''}<p>From ${BEASTS[ZONES[id].boss].name.replace(/^The /, 'the ')}. ${T.text}</p>`); b.append(c);
      if (!on && have.length < SLOTS) btn(c, `Graft ${T.name}`, () => Traits.graft(G, id) && did(), { cls: 'main' });
      else if (!on && pick.graft !== id) btn(c, `Graft in place of another<small>${price(SWAP_COST)}</small>`, () => { pick.graft = id; again(); }, { off: !can });
      else if (!on) { const r = el('div', 'food'); c.append(r); have.forEach((old, i) => btn(r, `Replace ${TRAITS[old].name}`, () => Traits.graft(G, id, i) && did())); }
    }
  }
  // the moment after a boss, before anything else
  function newGraft(lead) { const again = () => panel('A new graft', b => { if (lead) p(b, lead, 'q'); grafts(b, again); btn(b, 'Go on', close, { cls: graftable(game.G) ? 'mid' : 'main' }); }, 'grove'); again(); }

  // ---------- Skills: three limbs side by side, each learned from the top down ----------
  function skills() {
    const G = game.G, full = Sim.allLearned(G), T = TYPES[G.type], all = [], again = q => { pick.skill = q.limb === 'boon' || q.limb === 'world' ? q.id : null; game.save(); skills(); game.hud(); }; // a boon stays chosen, so points can go into it one after another
    for (const limb in SKILLS) SKILLS[limb].forEach(([id, name, text, amber], i) => { const got = !!G.skills[id], open = !got && (!i || !!G.skills[SKILLS[limb][i - 1][0]]); all.push({ id, limb, name, text, state: got ? 'got' : open ? 'next' : 'lock', small: got ? '✓ Learned' : amber ? `${amber} amber` : 'Free of amber', why: !open && !got ? `Learn ${SKILLS[limb][i - 1][1]} first` : G.points < 1 ? 'Level up for a point' : G.res.amber < amber ? `Needs ${amber} amber` : '', word: `Learn for 1 point${amber ? ` and ${amber} amber` : ''}`, go: () => Sim.learn(G, limb, i) }); });
    if (T) for (const [id, name, text] of T.boons) { const n = Sim.boon(G, id); all.push({ id, limb: 'boon', name, text, state: n >= BOON_MAX ? 'got' : 'next', small: n >= BOON_MAX ? '✓ Full' : `${n} of ${BOON_MAX}`, why: G.points < 1 ? 'Level up for a point' : '', word: 'Strengthen for 1 point', go: () => Sim.takeBoon(G, id) }); }
    if (G.world) for (const [id, name, text] of Sim.World.BOONS) { const n = Sim.grown3(G, id), most = Sim.World.BOON_MAX; all.push({ id, limb: 'world', name, text, state: n >= most ? 'got' : 'next', small: n >= most ? '✓ Full' : `${n} of ${most}`, why: G.points < 1 ? 'Level up for a point' : '', word: 'Strengthen for 1 point', go: () => Sim.World.takeBoon(G, id) }); }
    const on = all.find(q => q.id === pick.skill) || all.find(q => q.state === 'next' && !q.why && q.limb !== 'boon' && q.limb !== 'world') || all.find(q => q.state === 'next' && !q.why) || all.find(q => q.state === 'next') || all[0];
    panel('Skills', b => {
      p(b, `<span>${G.points} ${G.points === 1 ? 'point' : 'points'} to spend</span><span class="cost">${G.res.amber} amber</span>`, 'top');
      const tile = (c, q) => { const e = btn(c, `${q.name}<small>${q.small}</small>`, () => { pick.skill = q.id; skills(); }, { cls: `${q.state}${q === on ? ' pick' : ''}${q.state === 'next' && !q.why ? ' can' : ''}` }); e.setAttribute('aria-pressed', q === on); };
      const boons = () => { if (!T) return; if (G.world) { b.append(el('h3', 'mid', 'World Tree')); const w = el('div', 'cols boons'); b.append(w); all.filter(q => q.limb === 'world').forEach(q => tile(w, q)); } b.append(el('h3', 'mid', `${T.name} boons`)); const r = el('div', 'cols boons'); b.append(r); all.filter(q => q.limb === 'boon').forEach(q => tile(r, q)); };
      if (full) boons(); const r = el('div', 'cols'); b.append(r); for (const limb in SKILLS) { const c = el('div', '', `<h3>${limb}</h3>`); r.append(c); all.filter(q => q.limb === limb).forEach(q => tile(c, q)); } if (!full) boons();
      const c = el('div', 'card foot', `<b>${on.name}</b><p>${on.text}</p>`); b.append(c); if (on.state !== 'got') main(c, on.why || on.word, () => on.go() && again(on), !!on.why);
    }, 'grove', { on: 'Skills' });
  }

  // ---------- Friends: one at a time ----------
  function doingNow(k) {
    const G = game.G; if (G.out.includes(k)) return 'walking with you'; const home = Jobs.homeOf(G, k);
    return home && Jobs.working(G, home) ? `${Jobs.JOBS[Jobs.jobOf(G, home)].doing.toLowerCase()} from the ${HOMES[home].name.toLowerCase()}` : 'resting, with no job';
  }
  function friends() {
    const G = game.G, ks = Object.keys(G.allies), built = Object.keys(HOMES).filter(h => G.homes[h].lvl), slots = Sim.allySlots(G), again = () => { game.save(); friends(); game.hud(); };
    panel('Friends', b => {
      if (!ks.length) { p(b, 'No companions yet. Something small is hiding out in the dark.'); return; }
      const k = ks.includes(pick.friend) ? pick.friend : ks[0], a = G.allies[k], s = Sim.allyStage(a), out = G.out.includes(k), q = ALLIES[k], home = Jobs.homeOf(G, k), name = o => Sim.allyName(G, o);
      const who = el('div', `who${ks.length > 4 ? ' many' : ''}`); b.append(who); for (const o of ks) { const e = btn(who, `${name(o)}<small>${G.out.includes(o) ? 'Walking with you' : Jobs.homeOf(G, o) ? `At home, ${Jobs.JOBS[Jobs.jobOf(G, Jobs.homeOf(G, o))].doing.toLowerCase()}` : 'Resting'}</small>`, () => { pick.friend = o; friends(); }, { cls: o === k ? 'sel' : '' }); e.setAttribute('aria-pressed', o === k); }
      // with you, or living somewhere
      const full = !out && G.out.length >= slots, now = out ? 'out' : home || 'rest'; line(b, 'Where', `Likes the <b>${HOMES[q.home].name.toLowerCase()}</b> best`);
      seg(b, [['out', 'With you', full ? `for ${name(G.out[0])}` : ''], ...built.map(h => { const w = G.homes[h].who; return [h, HOMES[h].name, w && w !== k ? name(w) : '']; }), ...(!built.length || now === 'rest' ? [['rest', 'Resting']] : [])], now, to => { if (to === 'out') Jobs.bring(G, k, true); else { if (to !== 'rest' && home !== to) Sim.settle(G, to, k); if (out) Jobs.bring(G, k, false); } again(); });
      if (!built.length) p(b, 'Build a home in the Grove and it can work there.', 'hint');
      if (home) {
        const job = Jobs.jobOf(G, home), w = Jobs.power(G, home); line(b, 'Job at home', out ? 'Waits while it walks with you' : `This home suits <b>${Jobs.JOBS[Jobs.HOME_JOB[home]].doing.toLowerCase()}</b>`);
        seg(b, Object.keys(Jobs.JOBS).map(id => [id, Jobs.JOBS[id].name]), job, id => { Jobs.setJob(G, home, id); again(); });
        p(b, job === 'gather' ? `Brings home amber, honeycomb and now and then a crystal, about every ${Math.round(Jobs.GATHER / w)} seconds, and a little while you are away.` : job === 'scout' ? `A new find about every ${Math.round(Jobs.SCOUT / w)} seconds, and wave warnings ${Math.min(20, Math.round(6 * w))} seconds sooner.` : `Stands by your trunk and fights whatever comes near, at ${Math.round(100 * Jobs.guardMult(w))}% of its usual strength.`, 'hint');
      }
      // food: honey for strength, crystals for its shape
      line(b, 'Food', `Honey <b>${a.honey}</b> of 8`); b.append(el('div', 'meter thin', `<div><i style="width:${a.honey / 8 * 100}%;background:${COL.honey}"></i></div>`));
      const [x, y] = q.pair; if (s < 2) { b.append(meter(a.path ? cap(a.path) : 'Crystals', a.fed, ALLY_STEPS[s], a.path ? COL[a.path] : `linear-gradient(90deg,${COL[x]},${COL[y]})`)); }
      p(b, a.path ? `It ${q.text[a.path]}.${s < 2 ? ` Next: ${q.forms[a.path][1]}.` : ''}` : `More ${x} makes a ${q.forms[x][0]}, which ${q.text[x]}. More ${y} makes a ${q.forms[y][0]}, which ${q.text[y]}.`, 'hint');
      const r = el('div', 'food'); b.append(r); for (const c of ['honey', x, y]) btn(r, `${cap(c)}<small>You have ${G.res[c] || 0}</small>`, () => { if (Sim.feedAlly(G, k, c)) { game.save(); friends(); game.events(); game.hud(); } }, { off: !G.res[c] || (c === 'honey' ? a.honey >= 8 : s >= 2 || !!(a.path && a.path !== c)) });
    }, 'home', { on: 'Friends' });
  }

  // ---------- Grove: homes, travel and rivals ----------
  function grove(part = at.Grove) {
    const G = game.G, foes = G.beasts.filter(o => o.rival).map(o => ({ k: o.k, ...o.rival, out: true })).concat(Rivals.hidden(G)), parts = [...(worldOpen(G) ? [['world', `World Tree${worldDue(G) ? '<u aria-label="something to do"></u>' : ''}`]] : []), ['homes', 'Homes'], ['travel', `Travel${farThreat(G) ? '<u aria-label="something to do"></u>' : ''}`], ...(foes.length ? [['rivals', 'Rivals']] : [])]; if (!parts.some(q => q[0] === part)) part = 'homes'; at.Grove = part;
    panel('Your grove', b => { seg(b, parts, part, grove); ({ world: worldTab, homes, travel: travelTab, rivals: () => { for (const r of foes) b.append(el('div', 'card', `<b>${Rivals.fullName(r)}</b><p>${cap(BEASTS[r.k].name.toLowerCase())}, rank ${r.rank} of ${Rivals.MAX_RANK}. ${r.out ? 'Hunting you now.' : 'Licking its wounds. It will be back.'}</p>`)); } })[part](b); }, 'home', { on: 'Grove' });
  }
  function homes(b) {
    const G = game.G; if (G.zone !== 'glimmer') p(b, 'Your first tree, back in Glimmerwood. It grows with each zone you take.', 'hint'); line(b, 'Homes for your companions', `<span class="cost">${G.res.amber} amber, ${G.res.honey} honeycomb</span>`);
    for (const k in HOMES) {
      const h = G.homes[k], cost = HOME_COST[h.lvl], likes = Object.keys(ALLIES).filter(a => ALLIES[a].home === k && G.allies[a]).map(a => Sim.allyName(G, a)), empty = h.lvl && !h.who && Object.keys(G.allies).length, can = cost && G.res.amber >= cost.amber && G.res.honey >= cost.honey;
      const c = el('div', 'card', `<b>${HOMES[k].name}</b>${h.lvl ? `<em>${h.lvl > 1 ? '✓ Large' : '✓ Built'}</em>` : ''}<p>${cap(HOMES[k].text)}. ${likes.length ? `${likes.join(' and ')} ${likes.length > 1 ? 'give' : 'gives'} double here. ` : ''}${h.who ? `${Sim.allyName(G, h.who)} lives here, ${doingNow(h.who)}.` : h.lvl ? 'Empty: it does nothing until a companion moves in.' : ''}</p>`); b.append(c);
      if (empty) btn(c, 'Choose who lives here', friends, { cls: 'main' });
      if (cost) btn(c, `${h.lvl ? 'Enlarge' : 'Build'} for ${cost.amber} amber${cost.honey ? ` and ${cost.honey} honeycomb` : ''}`, () => { if (Sim.build(G, k)) { game.built(k); game.save(); grove(); game.hud(); } }, { cls: empty ? 'mid' : 'main', off: !can });
    }
  }
  function travelTab(b) {
    const G = game.G; if (Sim.World.busy(G)) return p(b, 'Not now. The other trees are on their way to you, and so are the beasts.'); if (Sim.opened(G) || pick.ahead) return places(b);
    p(b, 'Beat the Hollow Stag to reach the zones beyond.'); btn(b, 'Skip ahead<small>For testing. The Stag can still be beaten later.</small>', () => { pick.ahead = 1; grove('travel'); }); return null;
  }

  // ---------- moving between zones ----------
  // on the Travel tab, and on its own right after a boss
  const zones = lead => panel('Where next?', b => { if (lead) p(b, lead, 'q'); places(b); btn(b, 'Stay here for now', close, { cls: 'mid' }); });
  function places(b) {
    const G = game.G, n = Sim.taken(G); G.sawZones = 1;
    p(b, `Take any ${NEEDED} of these zones, in the order you like (${Math.min(n, NEEDED)} of ${NEEDED} so far). A new sprout starts small, and keeps your skills, crystal changes and companions. Each zone keeps your sprout as you left it.`);
    for (const id of CHOICES) {
      const zone = ZONES[id], q = BEASTS[zone.boss], E = ELEMENTS[q.elem], here = id === G.zone, seen = Sim.stateOf(G, id), won = Sim.wonIn(G, id), tags = [zone.rank, won && 'yours', attacked(id) && 'under attack', here ? 'you are here' : seen && !won && 'your sprout is waiting'].filter(Boolean).join(', ');
      const lines = [zone.land, `Boss: ${q.name}, ${E.name.toLowerCase()}. ${E.warn}`, `Crystals: ${zone.crystals.map(c => `${c} (${Sim.PAIR(c) ? 'crown' : 'body'})`).join(' and ')}.`], fresh = zone.finds.map(f => f[0]).filter(k => ALLIES[k] && !G.allies[k]).map(k => ALLIES[k].name);
      if (fresh.length) lines.push(`New ${fresh.length > 1 ? 'companions' : 'companion'}: ${fresh.join(' and ')}.`); if (!seen && n) lines.push(`Its beasts have grown fiercer: you already hold ${n} of these zones.`);
      btn(b, `<b>${zone.name}</b> <em>${tags}</em>${lines.map(t => `<small>${t}</small>`).join('')}`, () => go(id), { cls: 'zone', off: here }).style.borderLeftColor = `rgb(${PLACES[id].sky[0].map(v => Math.round(255 * v ** 0.45))})`;
    }
    if (G.zone !== 'glimmer') btn(b, `Back to Glimmerwood<small>${attacked('glimmer') ? 'It is yours, and under attack.' : Sim.wonIn(G, 'glimmer') ? 'It is yours.' : 'The Hollow Stag is still there.'}</small>`, () => go('glimmer'));
  }
  function go(id) {
    if (Threats.fighting(game.G)) { close(); game.say('Not until this attack is beaten.'); return; }
    const first = !Sim.stateOf(game.G, id), zone = ZONES[id]; queue.length = 0; box.hidden = true; busy = true; game.preview(null);
    game.travel(id, () => { busy = false; if (first && zone.arrive) scene(`to ${id}`, () => info(zone.name, zone.arrive.slice(1), 'Open your eyes')); else { close(); owed(); } });
  }

  // ---------- an old zone under attack (rules/threats.js) ----------
  const farThreat = G => !!Threats.now(G) && !Threats.here(G) && !World.busy(G), attacked = id => Threats.now(game.G)?.zone === id;
  const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`, loot = (id, P) => `${P.amber} amber, ${P.honey} honeycomb, ${ZONES[id].crystals.map(c => `${P.crystals} ${c}`).join(' and ')} crystals${P.point ? ' and a skill point' : ''}`;
  function threat() {
    const G = game.G, w = Threats.now(G); if (!w || Threats.here(G)) return; const id = w.zone, r = Threats.rank(G, id), n = Threats.towers(G, id), need = Threats.need(G, id);
    panel(`${ZONES[id].name} is under attack`, b => {
      p(b, `Beasts are gathering around the tree you left there${r ? `, stronger than the last ${r === 1 ? 'time' : `${r} times`}` : ''}. They come in ${Threats.PUSHES} parts, with a pack leader at the end.`);
      p(b, `<b>If you go:</b> beat them for ${loot(id, Threats.prize(G, id))}. Branches broken there grow back if you win, and this place waits exactly as it is.`);
      p(b, `<b>If you stay:</b> ${Threats.holds(G, id) ? `the ${count(n, 'tower')} there will hold (${need} needed), for ${Threats.alonePrize(G, id)} amber.` : `${n ? `the ${count(n, 'tower')} there` : 'no towers stand there, so it'} cannot hold (${need} needed), and some outer branches will break. The zone stays yours.`}`);
      main(b, 'Go and defend it', () => go(id)); btn(b, 'Stay here', close, { cls: 'mid' });
    }, null, { shut: true });
  }
  // afterward: back to where you were, in one tap
  const after = (title, lines, src) => show(() => panel(title, b => { lines.forEach(t => p(b, t)); const back = src && src !== game.G.zone && Sim.stateOf(game.G, src); if (back) main(b, `Back to ${ZONES[src].name}`, () => go(src)); btn(b, 'Stay here for now', close, { cls: back ? 'mid' : 'main' }); }));
  const threats = {
    called: id => { const T = game.G.threat; if (T.told) game.say(`${ZONES[id].name} is under attack.`); else { T.told = 1; show(threat); } },
    arrived: () => game.say('They are almost here. Set your defenses.'),
    push: n => game.say(n === Threats.PUSHES ? 'The last of them, and their leader!' : n > 1 ? 'More are coming, from another side!' : 'Here they come!'),
    won: d => after(`${ZONES[d.zone].name} is safe`, [`You beat them all: ${loot(d.zone, d)}.${d.back ? ' The branches they broke have grown back.' : ''}`, 'The next attack here will be stronger, and worth more.'].slice(0, d.point ? 2 : 1), d.src),
    lost: d => after('They broke through', [`You dropped a tenth of what you carried, and they moved on. ${ZONES[d.zone].name} is still yours, and so are the branches that still stand.`, 'The next attack here will be a little weaker.'], d.src),
    held: d => game.say(`Your towers held ${ZONES[d.zone].name} without you. +${d.amber} amber.`),
    broke: d => game.say(`${ZONES[d.zone].name} was overrun${d.gone ? `: ${count(d.gone, 'outer branch', 'outer branches')} broken` : ''}. It is still yours.`)
  };

  // ---------- towers ----------
  // what amber is doing: earned, less tower upkeep, is what you gain or lose
  const flow = () => { const got = Defense.income(game.G), cost = Defense.upkeep(game.G), net = got - cost; return { got, cost, net, text: `${net > 0 ? '+' : net < 0 ? '−' : '±'}${Math.abs(net)}`, cls: net < 0 ? 'down' : net > 0 ? 'up' : '' }; };
  // The tray: all five side by side, and the spot itself in full view. Choosing one draws its reach around the bush (main.js);
  // nothing is paid until you confirm.
  const ICON = { dart: 'M12 1l4 9-2 13h-4L8 10z', watch: 'M1 12c5-9 17-9 22 0-5 9-17 9-22 0zm11-5a5 5 0 1 0 0 10 5 5 0 0 0 0-10z', pod: 'M12 1a6 6 0 0 1 0 12 6 6 0 0 1 0-12zM6 12a5 5 0 1 1 0 11A5 5 0 0 1 6 12zm12 0a5 5 0 1 1 0 11 5 5 0 0 1 0-11z', thorn: 'M2 22L6 6l3 11 3-15 3 15 3-11 4 16z', harvest: 'M2 9h20l-3 13H5zM6 8c0-9 12-9 12 0h-2c0-6-8-6-8 0z' };
  const SHORT = { dart: 'Quick thorns at beasts nearby. A good all-round fighter, but shields turn most of its harm aside.', watch: 'Slow, heavy shots from far off that punch through shields. It also sees farther and warns you of waves sooner.', pod: 'Lobs seeds that burst among beasts close together. Best against packs, weak against one big beast.', thorn: 'Slows, cuts and sometimes holds beasts in its ring. The only thing that drags burrowers up.', harvest: 'Gathers from farther and much faster, with extra amber after a wave. It does not fight.' };
  let last = 'dart';
  // the upkeep if this spot held that job instead
  function billWith(n, job) {
    const G = game.G, was = n.job && !n.off ? Defense.JOBS[n.job].kind : null, will = job && Defense.JOBS[job].kind;
    return Defense.billFor(['attack', 'defense'].reduce((sum, k) => sum + Math.max(0, Defense.used(G, k) - (was === k) + (will === k) - Defense.limit(G, k)), 0));
  }
  function jobs(id, want) {
    const G = game.G, n = G.nodes.find(m => m.id === id); if (!n || !Defense.canHold(G, n)) return;
    const kind = job => Defense.JOBS[job].kind, now = n.job || null, full = job => !Defense.open(G, kind(job)) && !(now && kind(now) === kind(job)) && Defense.built(G, kind(job)) >= Defense.limit(G, kind(job));
    const on = want || now || (full(last) ? 'dart' : last), J = Defense.JOBS[on], poor = G.sap < Defense.SAP, bill = billWith(n, on), cost = Defense.upkeep(G);
    panel(now ? Defense.JOBS[now].name : 'What should grow here?', b => {
      const r = el('div', 'tiles'); b.append(r);
      for (const job in Defense.JOBS) { const K = Defense.JOBS[job], e = btn(r, `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill-rule="evenodd" d="${ICON[job]}" fill="${K.col}"/></svg>${K.name}<small>${job === now ? (n.off ? 'Asleep' : n.wet && job !== 'watch' ? 'Under water' : '✓ Here now') : full(job) ? 'All in use' : Defense.KINDS[K.kind]}</small>`, () => jobs(id, job), { cls: `${job === on ? 'sel' : ''}${full(job) ? ' full' : ''}` }); e.setAttribute('aria-pressed', job === on); }
      const upkeep = kind(on) === 'economy' ? `${Defense.used(G, 'economy')} of ${Defense.limit(G, 'economy')} harvesters in use.` : bill === cost ? (cost ? `Upkeep stays at ${cost} amber every ${Defense.BILL_EVERY} s.` : 'No upkeep.') : `Upkeep goes from ${cost} to ${bill} amber every ${Defense.BILL_EVERY} s.`;
      const say = on === now ? (n.off ? (kind(now) === 'economy' ? '<span class="warn">Asleep: every harvester spot is taken. Clear another harvester to wake it.</span>' : '<span class="warn">Shut down: not enough amber. It starts again when you can pay for it.</span>') : '')
        : full(on) ? '<span class="warn">Every harvester spot is taken. Clear another one first, or gain levels for more.</span>'
          : `<span class="cost">${Defense.SAP} sap. ${upkeep}</span>${bill > G.res.amber && bill > cost ? ` <span class="warn">You have ${G.res.amber} amber, so it would shut down.</span>` : ''}`;
      const tide = Sim.Shore.here(G) && Sim.Shore.low(n) && on !== 'watch' ? ' <span class="warn">Low ground: it rests while the sea is in.</span>' : '';
      const f = el('div', 'foot', `<p>${SHORT[on]}${tide} ${say}</p>`); b.append(f); btn(f, on === now ? 'Close' : 'Cancel', close, { cls: 'mid' });
      if (on === now) btn(f, 'Clear this spot<small>Free</small>', () => { Sim.setJob(G, id, null); close(); }, { cls: 'mid' });
      else main(f, full(on) ? 'All in use' : poor ? `Needs ${Defense.SAP} sap, you have ${Math.floor(G.sap)}` : `${now ? 'Change to' : 'Grow'} ${J.name.toLowerCase()}`, () => { if (Sim.setJob(G, id, on)) { last = on; close(); } }, poor || full(on));
    }, null, { tray: true }); box.dataset.node = id; box.dataset.job = on; if (!want) game.frame(n);
  }

  // ---------- menu ----------
  function menu() {
    panel('Menu', b => {
      btn(b, 'Admire your tree', () => { close(); game.stage('scenic'); }); btn(b, 'How to play', help); btn(b, 'Your story', story);
      if (window.Sound) for (const [k, label] of [['music', 'Music'], ['sfx', 'Effects']]) {
        const r = el('div', 'meter vol'), s = el('input'); s.type = 'range'; s.min = 0; s.max = 150; s.step = 5; s.value = Math.round(Sound.prefs[k + 'Vol'] * 100); s.setAttribute('aria-label', `${label} volume`); s.oninput = () => Sound.volume(k, s.value / 100);
        const t = el('button', Sound.prefs[k] ? 'sel' : '', `${label} ${Sound.prefs[k] ? 'on' : 'off'}`, () => { Sound.set(k, !Sound.prefs[k]); menu(); }); r.append(t, s); b.append(r);
      }
      h3(b, 'Drawing quality'); p(b, game.speed(), 'hint'); seg(b, [['auto', 'Automatic'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']], game.level(), k => { game.quality(k); menu(); });
      h3(b, 'Your save'); p(b, game.keeps ? 'Saved on this device as you play. It is separate from your 2D game.' : 'This browser is not letting the game save, so your tree will be gone when you close it.');
      btn(b, 'Start over', () => panel('Start over?', c => { p(c, `This ${game.G.world?.won ? 'World Tree' : '3D tree'}, its homes and every valley it has reached will be gone, and a new valley grows. ${game.G.others?.length ? 'Your other trees are kept. ' : ''}Your 2D game is not touched.`); btn(c, 'Yes, start over', () => { queue.length = 0; pick.ahead = 0; game.restart(); scene('wake'); }); main(c, 'Keep my tree'); }));
    }, null, { shut: true });
  }

  // ---------- moments ----------
  const ALLY_LINES = { pip: 'It has never once caught a wave, or been caught by one.', newt: 'A small newt with a lamp on its brow. It lights whatever it goes near.', skip: 'All ears and hind legs. It hears trouble before you do.', hop: 'A quick little hunter.', shell: 'A slow, stubborn shell. Beasts go for it first.', moth: 'A pale moth that drifts after trouble.', kit: 'A sharp-toothed kit, fast and fierce.', mud: 'A patient digger, hard to hurt.', crag: 'A sure-footed kid that charges whatever comes close.' };
  const told = {
    gate: () => show(() => shape('form')),
    crystal: r => show(() => info(`${RES[r]}s`, ['“Something in these is alive. I could take it in, or give it to a friend.”', `Gather them by growing a branch beside them, once the guards are gone. ${{ ember: 'Ember pushes toward fire.', tide: 'Tide pushes toward water and healing.', frost: 'Frost pushes toward ice that holds beasts still.', storm: 'Storm pushes toward lightning.' }[r]}`])),
    ally: k => show(() => info(`${ALLIES[k].name} joins you`, [ALLY_LINES[k] || '', `Feed it honeycomb to make it stronger, and ${ALLIES[k].pair.join(' or ')} crystals to change it. You can also give it a home in your grove.`])),
    evolved: (name, text) => show(() => info(name, [text || 'Your companion has changed shape.'], 'Continue')),
    fell: () => show(() => info('You pulled back into the ground', ['Your branches are gone and you dropped a quarter of what you carried. What you have seen stays seen.', 'Skills, crystals and a companion can all make the next push stronger.'])),
    won: () => { const G = game.G, next = [() => scene(G.zone), () => newGraft(`${BEASTS[ZONES[G.zone].boss].name} leaves something behind: ${Traits.TRAITS[G.zone].name}.`)];
      if (G.zone === 'glimmer') next.push(() => zones());
      else {
        const zone = ZONES[G.zone], n = Sim.taken(G), left = NEEDED - n, more = left > 0 ? `${left} more ${left > 1 ? 'zones' : 'zone'} will be enough. Choose where on the Grove tab, under Travel.` : n < CHOICES.length ? 'You hold enough of the wild. Back in Glimmerwood, the trees you left can grow together into one. Every other zone you take first makes them stronger.' : 'Every zone is yours. Back in Glimmerwood, all of your trees can grow together into one.';
        next.push(() => info(`${zone.name} is yours`, [`${treeName()}, ${Math.round(G.t / 60)} minutes in all, ${G.falls} ${G.falls === 1 ? 'fall' : 'falls'}.`, more], 'See my grove'), () => grove(Sim.World.open(G) ? 'world' : 'homes'));
      }
      box.hidden = true; busy = true; game.fall(() => { busy = false; queue.unshift(...next.slice(1)); next[0](); });
    }
  };
  Object.assign(told, {
    threat: (what, d) => threats[what](d),
    joined: (id, help) => { if (help) { game.say(`The ${ZONES[id].name} tree was never called. It came anyway! ${Sim.World.TREES[id].gift}`); return; } queue.length = 0; box.hidden = true; busy = true; game.save(); game.joined(id, () => { busy = false; const G = game.G; if (Sim.World.has(G)) return; if (Sim.World.toCall(G)) grove('world'); else scene('eve', () => info('It is not over', ['All your trees are one now. Use the quiet to mend and arm yourself. The Old Hunger comes when the count runs out, or when you tap the button.'], 'Make ready')); }); },
    wakes: stage => { if (stage < 2 && !game.G.sawHunger) { game.G.sawHunger = 1; show(() => info('The Old Hunger', [game.G.cycle ? '“Hello, Nib. The great tree says you were sleeping so well.”' : '“Hello, Nib. You have been down there a very long time.”', 'Red circles warn of its blows: Snare it to stop them. When it dives, it sends up roots to drink from you, and nothing hurts it until you break them all. Then it lies open.', 'If it leaps for your trunk, Snare it in time or raise Stonebark.'], 'Stand')); } else game.say('The Old Hunger rises again.'); },
    dives: () => game.say('It goes under the ground.'), leaps: () => game.say('It is about to leap at your trunk! Snare it.'),
    stage: n => game.say(n === 2 ? 'It howls, and goes under. It will send up its roots.' : 'It is desperate now. Watch for its leap.'),
    fellback: how => show(() => info('You hold, but only just', [how === 'boss' ? 'It broke your trunk and drew back to lick its wounds. It has not healed past where you left it.' : how === 'late' ? 'The beasts reached your heart, and the new tree turned back.' : 'The beasts reached your heart, and the joining stopped. Half of its way is kept.', 'The trees that joined you are still yours, and your branches still stand. You dropped a tenth of what you carried. Try again when you are ready: nothing comes until you call.'])),
    worldwon: () => { queue.length = 0; box.hidden = true; busy = true; game.fall(() => game.crowned(() => scene('end', () => { const G = game.G; panel('The World Tree', b => { p(b, '“I remember the dark. I was small, and I could not see past my own leaves.”', 'q'); p(b, `You have become <b>${Sim.Story.ending(G).name}</b>. Your trees are one, ${Math.round(G.t / 60)} minutes and ${G.falls} ${G.falls === 1 ? 'fall' : 'falls'} from a sapling. You can go on growing past level 20, and stronger waves will come from every zone to test you.`); p(b, 'Or let one seed fall. It would grow in a harder wood with one of your powers from the start, and this tree would wait here for you.'); main(b, 'Keep growing'); btn(b, 'Plant a new sapling', () => sowing(), { cls: 'mid' }); }, 'home'); }))); }
  });
  function welcome(at) {
    if (!at || Date.now() - at < 6e5) return; const haul = Jobs.away(game.G, (Date.now() - at) / 1000); if (!haul) return;
    game.save(); show(() => info('While you were away', [`${haul.names.join(' and ')} kept gathering: ${Object.entries(haul.got).map(([r, n]) => `${n} ${RES[r].toLowerCase()}${n > 1 && Sim.PAIR(r) >= 0 ? 's' : ''}`).join(', ')}.`]));
  }
  return { isOpen, busy: () => busy, close, show, info, help, tree, todo, shape, skills, newGraft, friends, grove, herald, zones, scene, owed, go, threat, jobs, menu, told, welcome, flow, treeName, queue };
}
