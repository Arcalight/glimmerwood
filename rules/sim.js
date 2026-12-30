// Rules of one explorable zone. Everything lives in the plain object G, so saving is JSON.
var Sim = (() => {
  const Siege = typeof Defense !== 'undefined' ? Defense : require('./defense.js');
  const W = 3000, H = 3000, CELL = 60, TRUNK = { x: 1500, y: 1500 }; // 3D version only: the valley surrounds the tree
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const xpNeed = l => 90 + 80 * l;
  // other files (rivals.js, traits.js) listen here; run() is true if any of them says so
  const hooks = { step: [], move: [], bite: [], broke: [], kill: [], fall: [], cast: [], drain: [], team: [] };
  const run = (name, ...args) => hooks[name].reduce((any, fn) => !!fn(...args) || any, false);

  // the companions out in the world: the ones walking with you, then any that other files post as guards
  const team = G => G.out.map(who => ({ who, mult: 1, post: null })).concat(hooks.team.flatMap(fn => fn(G)));

  const BEASTS = {
    gnaw: { name: 'Gnawer', hp: 30, dmg: 5, speed: 45, r: 11, col: '#c9885f', xp: 7 },
    cinder: { name: 'Cinder boar', hp: 55, dmg: 9, speed: 58, r: 14, col: '#e0603a', xp: 13, drop: 'ember' },
    snap: { name: 'Mire snapper', hp: 95, dmg: 7, speed: 32, r: 16, col: '#4fa7b5', xp: 15, drop: 'tide' },
    wolf: { name: 'Frost wolf', hp: 60, dmg: 11, speed: 70, r: 14, col: '#b9d4ee', xp: 14, drop: 'frost' },
    elk: { name: 'Thunder elk', hp: 120, dmg: 12, speed: 38, r: 18, col: '#8d6fc0', xp: 18, drop: 'storm' },
    wyrm: { name: 'The White Wyrm', elem: 'frost', hp: 13000, dmg: 40, speed: 38, r: 44, col: '#dff4ff', xp: 220, boss: true },
    boss: { boss: true, name: 'The Hollow Stag', elem: 'fire', hp: 10000, dmg: 34, speed: 34, r: 40, col: '#e8dcc0', xp: 150 },
    leech: { name: 'Bog leech', hp: 80, dmg: 8, speed: 40, r: 13, col: '#6f9f5a', xp: 14, drop: 'tide' },
    heron: { name: 'Pale heron', hp: 55, dmg: 10, speed: 62, r: 14, col: '#dfe9e4', xp: 14, drop: 'frost' },
    drake: { name: 'Crag drake', hp: 75, dmg: 12, speed: 66, r: 15, col: '#d9774a', xp: 16, drop: 'ember' },
    ram: { name: 'Spark ram', hp: 130, dmg: 12, speed: 40, r: 18, col: '#a9a3c9', xp: 18, drop: 'storm' },
    king: { boss: true, name: 'The Drowned King', elem: 'tide', hp: 11000, dmg: 36, speed: 30, r: 46, col: '#4f8f7a', xp: 220 },
    roc: { boss: true, name: 'The Storm Roc', elem: 'storm', hp: 14000, dmg: 38, speed: 46, r: 40, col: '#7d6bb0', xp: 240 }
  };
  const RES = { amber: 'Amber', honey: 'Honeycomb', ember: 'Ember crystal', tide: 'Tide crystal', frost: 'Frost crystal', storm: 'Storm crystal' };
  const PAIR = r => r === 'ember' || r === 'tide' ? 0 : r === 'frost' || r === 'storm' ? 1 : -1;

  // Three limbs of four skills. Each needs the one before it. [id, name, text, amber]
  const SKILLS = {
    Boughs: [['long', 'Long boughs', 'Each branch reaches much farther.', 0], ['eyes', 'Seeing leaves', 'Branches reveal far more of the dark.', 8], ['vines', 'Gathering vines', 'Gather from twice as far, twice as fast.', 18], ['canopy', 'Great canopy', 'Branches cost half the sap and grow twice as fast.', 30], ['wander', 'Wandering roots', 'Much more sap, and room to hold it.', 40]],
    Thorns: [['barbs', 'Barbed bark', 'Thorns hit much harder.', 0], ['lash', 'Twin lash', 'Your trunk and thorn towers strike two beasts at once.', 8], ['burst', 'Bramble burst', 'Thorn burst grows huge and recharges faster.', 18], ['whip', 'Whip boughs', 'Thorns reach farther and knock beasts back.', 30], ['rain5', 'Thorn rain', 'Every thorn strikes far harder.', 40]],
    Heart: [['trunk', 'Deep heart', 'A much tougher trunk that mends itself.', 0], ['limbs', 'Iron limbs', 'Branches are three times as tough and heal.', 8], ['bond', 'Beast bond', 'Companions are far stronger.', 18], ['pack', 'Pack den', 'Both companions come out at once.', 30], ['hearth', 'Hearth keeper', 'Creature homes give double.', 40]]
  };
  const ALLIES = {
    hop: { name: 'Fernhop', col: '#9bd77a', hp: 90, dps: 9, speed: 100, pair: ['ember', 'tide'], home: 'branch', forms: { ember: ['Cinderhare', 'Wildfire stag'], tide: ['Mistbuck', 'Raincaller'] }, text: { ember: 'sets what it bites on fire', tide: 'heals your trunk and branches' } },
    shell: { name: 'Pebbleback', col: '#b3aa90', hp: 240, dps: 6, speed: 55, pair: ['ember', 'tide'], home: 'root', forms: { ember: ['Magmaback', 'Volcanoback'], tide: ['Reefback', 'Islandback'] }, text: { ember: 'burns everything near its shell', tide: 'draws beasts in and slows them' } },
    moth: { name: 'Dewmoth', col: '#cdd6ff', hp: 80, dps: 11, speed: 95, pair: ['frost', 'storm'], home: 'branch', forms: { frost: ['Rimemoth', 'Auroramoth'], storm: ['Sparkmoth', 'Tempest moth'] }, text: { frost: 'freezes what it touches', storm: 'throws sparks to a second beast' } },
    kit: { name: 'Snowkit', col: '#f1e3d3', hp: 110, dps: 13, speed: 105, pair: ['frost', 'storm'], home: 'trunk', forms: { frost: ['Rimefox', 'Glacier fox'], storm: ['Voltkit', 'Thunder fox'] }, text: { frost: 'freezes what it touches', storm: 'throws sparks to a second beast' } },
    mud: { name: 'Mudwhisker', col: '#c2a878', hp: 170, dps: 8, speed: 70, pair: ['tide', 'frost'], home: 'root', forms: { tide: ['Silt otter', 'River warden'], frost: ['Hoarwhisker', 'Floe warden'] }, text: { tide: 'heals your trunk and branches', frost: 'freezes what it touches' } },
    crag: { name: 'Cragling', col: '#e0a48f', hp: 130, dps: 12, speed: 90, pair: ['ember', 'storm'], home: 'trunk', forms: { ember: ['Flintkid', 'Forge ram'], storm: ['Boltkid', 'Skyram'] }, text: { ember: 'sets what it bites on fire', storm: 'throws sparks to a second beast' } }
  };
  const TREE_PATHS = {
    ember: { name: ['Emberwood', 'Pyre crown'], text: ['Thorns set beasts burning. You learn Fire bloom.', 'Burning beasts burst, and your crown scorches all who come near.'] },
    tide: { name: ['Tidewood', 'Deepwillow'], text: ['Thorns slow beasts and branches drink back health. You learn Rainfall.', 'Your towers see farther, thorns strike harder, slowed beasts take double, and Rainfall lands wherever you choose.'] },
    frost: { name: ['Rime crown', 'Winter crown'], text: ['Thorns sometimes freeze beasts solid. You learn Blizzard.', 'Thorns freeze far more often, and Blizzard grows.'] },
    storm: { name: ['Spark crown', 'Thunder crown'], text: ['Every third volley, lightning leaps from your trunk. You learn Lightning.', 'The lightning strikes many more beasts, far harder.'] }
  };
  const ALLY_STEPS = [5, 14], TREE_STEPS = [8, 22];

  // Bosses: their hide turns harm aside until you have grown, only a few thorn points
  // can reach them at once, and they slam the ground to break the branches around them.
  const BOSS = { full: 10, floor: 0.15, points: 5, every: 7, warn: 1.8, reach: 210, slam: 170, aim: 130 };

  // Homes on your first tree. A creature living there lends you something.
  const HOMES = {
    branch: { name: 'Branch nest', text: 'see farther and draw more sap' },
    trunk: { name: 'Trunk hollow', text: 'a tougher trunk' },
    root: { name: 'Root den', text: 'faster gathering, and crystals dug up over time' }
  };
  const HOME_COST = [{ amber: 12, honey: 0 }, { amber: 30, honey: 6 }];
  const SHAPES = { crown: ['Round', 'Spreading', 'Tall', 'Weeping'], trunk: ['Straight', 'Broad', 'Twisted'], roots: ['Splayed', 'Arched', 'Deep'] };

  // ---------- tree types ----------
  // At each gate level you must evolve to keep levelling. The first evolution picks your type;
  // the next two make it stronger. Spare skill points go into the type's three boons.
  const GATES = [5, 10, 15], EVOLVE_COST = [{ amber: 0, honey: 0 }, { amber: 20, honey: 3 }, { amber: 40, honey: 6 }], CHANGE_COST = { amber: 30, honey: 5 }, BOON_MAX = 5;
  const TYPES = {
    guardian: { name: 'Guardian', shape: 'One great trunk', power: 'stonebark', stages: ['Oakheart', 'Ironwood', 'Great Guardian'],
      text: 'Tough and hard-hitting. Thorns strike much harder and your trunk and branches last far longer, but each branch costs more sap.',
      steps: ['You learn Stonebark: for a while, your whole tree shrugs off most harm.', 'Harder thorns, a mightier trunk, tougher branches. Stonebark lasts longer.', 'You stand like a mountain. Every part of you grows stronger again.'],
      boons: [['heartwood', 'Iron heartwood', 'Your trunk holds 80 more.'], ['heavy', 'Heavy limbs', 'Thorns hit 5% harder.'], ['bark', 'Deep bark', 'Branches hold 10% more.']] },
    spire: { name: 'Spire', shape: 'Twisted trunks around a glowing heart', power: 'starfall', stages: ['Twinbole', 'Heartspire', 'Great Spire'],
      text: 'A tree of powers and crystals. Powers hit harder and return sooner, and crystals come faster. Plain thorns are a little weaker.',
      steps: ['You learn Starfall, a heavy strike that grows with every crystal you have taken in.', 'Stronger powers, shorter waits, richer crystals.', 'Your heart blazes. Every power grows again.'],
      boons: [['bright', 'Bright heart', 'Powers hit 8% harder.'], ['quick', 'Quick currents', 'Powers return 4% sooner.'], ['sense', 'Crystal sense', 'Crystals drop and gather more readily.']] },
    grove: { name: 'Grove', shape: 'Many trunks, spread wide', power: 'plant', stages: ['Thicket', 'Wildgrove', 'Great Grove'],
      text: 'Spreads wide with room for creatures and one more tower spot per evolution. Branches are cheap and long, one more companion walks with you, and you can raise new trunks. Each thorn is a little weaker.',
      steps: ['You learn New trunk: turn a branch end into a second trunk that fights, heals and warms.', 'A second new trunk, cheaper branches, stronger companions.', 'A third new trunk. Your wood is a forest.'],
      boons: [['runners', 'Running roots', 'Branches cost 5% less sap.'], ['soil', 'Rich soil', 'Half a sap more each second.'], ['kin', 'Kinship', 'Companions are 10% stronger.']] }
  };
  const of = (G, type) => G.type === type ? G.stage : 0;
  // 3D version only: the World Tree (world.js). grown: its own boons. joined: has that zone's tree become part of it. force: how much harder a later cycle is
  const grown3 = (G, id) => (G.world && G.world.boons[id]) || 0, joined = (G, id) => !!(G.world && G.world.trees.includes(id)), force = G => 1 + 0.4 * (G.cycle || 0);
  const boon = (G, id) => (G.type && G.boons[id]) || 0;
  const bestLevel = G => Math.max(G.best || 1, G.lvl);
  const canAfford = (G, c) => G.res.amber >= c.amber && G.res.honey >= c.honey;
  const pay = (G, c) => { G.res.amber -= c.amber; G.res.honey -= c.honey; };
  // is an evolution waiting on level alone, and can it be paid for right now
  const evolveDue = G => G.stage < 3 && bestLevel(G) >= GATES[G.stage];
  const evolveReady = G => evolveDue(G) && canAfford(G, EVOLVE_COST[G.stage]);
  function evolve(G, type) {
    if (!evolveReady(G) || (G.stage === 0 && !TYPES[type])) return false;
    pay(G, EVOLVE_COST[G.stage]);
    if (!G.stage) G.type = type;
    G.stage++; G.hp = maxHp(G);
    G.nodes.forEach(n => n.hp = nodeMax(G, n));
    for (const k in G.allies) G.allies[k].hp = allyMax(G, k);
    // the change throws back whatever was close to your trunk
    for (const b of G.beasts) if (!BEASTS[b.k].boss && dist(b, TRUNK) < 320) { const d = dist(b, TRUNK) || 1; b.x += (b.x - TRUNK.x) / d * 220; b.y += (b.y - TRUNK.y) / d * 220; b.hold = 3; }
    gain(G, 0);
    return true;
  }
  // take another shape: the stage stays, spare points come back
  function changeType(G, type) {
    if (!G.type || !TYPES[type] || type === G.type || !canAfford(G, CHANGE_COST)) return false;
    pay(G, CHANGE_COST);
    for (const id in G.boons) G.points += G.boons[id];
    G.boons = {}; G.type = type; G.bark = 0; delete G.cool[TYPES[type].power];
    for (const z of [G, ...Object.values(G.away)]) for (const n of z.nodes) if (n.post) { n.post = false; if (n.p < 0) n.p = 0; }
    for (const z of [G, ...Object.values(G.away)]) Siege.balance({ lvl: z.lvl, type, stage: G.stage, nodes: z.nodes });
    G.out = G.out.slice(0, allySlots(G)); G.hp = Math.min(G.hp, maxHp(G));
    G.nodes.forEach(n => n.hp = Math.min(n.hp, nodeMax(G, n)));
    return true;
  }
  function takeBoon(G, id) {
    if (!G.type || G.points < 1 || boon(G, id) >= BOON_MAX || !TYPES[G.type].boons.some(b => b[0] === id)) return false;
    G.points--; G.boons[id] = boon(G, id) + 1;
    if (id === 'heartwood') G.hp += 80;
    return true;
  }
  const thornPower = G => (1 + 0.1 * of(G, 'guardian') + 0.05 * boon(G, 'heavy')) * (G.type === 'spire' ? 0.95 : G.type === 'grove' ? 0.9 : 1) * (1 + 0.05 * grown3(G, 'roots') + (joined(G, 'glimmer') ? 0.1 : 0));
  const powerPower = G => 1 + 0.3 * of(G, 'spire') + 0.08 * boon(G, 'bright');
  const crystalKnack = G => 0.2 * of(G, 'spire') + 0.12 * boon(G, 'sense');
  const companionPower = G => 1 + 0.15 * of(G, 'grove') + 0.1 * boon(G, 'kin');
  // harm your tree takes while Stonebark holds
  const soak = G => G.bark > 0 ? 0.3 : 1;
  const soaked = (G, n, fn) => { const before = n.hp; fn(); n.hp = before - (before - n.hp) * (n.hard > G.t ? 0 : soak(G)); }; // 3D version only: hard is the Scarab shell (basin.js)

  // ---------- the maps ----------
  const DEPOSITS = [
    ['amber', 760, 1560], ['sap', 1070, 1540], ['amber', 560, 1420], ['honey', 1240, 1400], ['sap', 760, 1180], ['amber', 1080, 1150], ['honey', 420, 1680], ['amber', 1420, 1720],
    ['ember', 1400, 1230], ['ember', 1620, 940], ['ember', 1340, 620], ['ember', 1640, 420], ['sap', 1500, 760], ['amber', 1220, 860], ['honey', 1700, 1400],
    ['tide', 380, 1130], ['tide', 180, 880], ['tide', 470, 620], ['tide', 170, 340], ['sap', 300, 760], ['amber', 620, 850], ['honey', 120, 1350],
    ['amber', 900, 620], ['sap', 920, 420], ['honey', 640, 300], ['amber', 1180, 260]
  ];
  const LAIRS = [['gnaw', 500, 1220], ['gnaw', 1180, 980], ['cinder', 1520, 1080], ['cinder', 1480, 520], ['snap', 280, 1000], ['snap', 330, 460], ['gnaw', 880, 820]];
  const FINDS = [['hop', 620, 1330], ['shell', 1330, 1010], ['stone', 130, 120], ['stone', 1690, 150], ['boss', 900, 160]];
  const ZONES = {
    glimmer: { name: 'Glimmerwood', crystals: ['ember', 'tide'], boss: 'boss', tough: 1, stories: 0, deposits: DEPOSITS, lairs: LAIRS, finds: FINDS, guards: { ember: 'cinder', tide: 'snap', honey: 'gnaw' } },
    rime: {
      name: 'Rimefen', crystals: ['frost', 'storm'], boss: 'wyrm', tough: 2.5, cold: true, stories: 2, guards: { frost: 'wolf', storm: 'elk', honey: 'gnaw' },
      rank: 'Harder', col: '#8fe0ff', land: 'Bitter cold: branch ends far from your trunk or a sap spring work half as fast.',
      arrive: ['“Small again. Cold, too. But I remember everything.”', 'Branch ends far from your trunk or a sap spring grow numb: they strike and gather half as fast. Tap springs to carry warmth outward.' /* 3D version only: the boss may lie any way */, 'Frost and storm crystals grow here. They shape your crown, and the companions hiding out there.'],
      ending: '“Under the ice there was a root older than mine. It knew my name.”',
      deposits: [['amber', 1040, 1580], ['sap', 700, 1500], ['amber', 1260, 1360], ['honey', 520, 1620], ['sap', 1180, 1140], ['amber', 640, 1200], ['honey', 1560, 1600],
        ['frost', 420, 1220], ['frost', 240, 860], ['frost', 520, 520], ['frost', 200, 280], ['sap', 440, 880], ['amber', 300, 1500], ['honey', 760, 700],
        ['storm', 1380, 1140], ['storm', 1600, 780], ['storm', 1280, 520], ['storm', 1620, 260], ['sap', 1360, 820], ['amber', 1680, 1100], ['honey', 1160, 300],
        ['sap', 900, 860], ['amber', 900, 460], ['amber', 660, 240]],
      lairs: [['gnaw', 1300, 1520], ['wolf', 340, 1060], ['wolf', 380, 420], ['elk', 1500, 960], ['elk', 1440, 380], ['wolf', 720, 940], ['elk', 1080, 720], ['gnaw', 620, 1380]],
      finds: [['moth', 500, 1420], ['kit', 1300, 960], ['stone', 130, 120], ['stone', 1690, 130], ['boss', 900, 150]]
    },
    mire: {
      name: 'Sunken Mire', crystals: ['tide', 'frost'], boss: 'king', tough: 1.8, slowGrowth: 0.5, stories: 4, guards: { tide: 'leech', frost: 'heron', honey: 'gnaw' },
      rank: 'Hard', col: '#5fd6b0', land: 'Thick water: branches grow half as fast, but honeycomb is plentiful.',
      arrive: ['“The ground drinks at me here. Slowly, then. I can be slow.”', 'Branches grow half as fast in the mire, so reach out before you need to. Honeycomb is plentiful.', 'Tide crystals shape your body and frost crystals your crown.'],
      ending: '“The king wore a ring of roots for a crown. Whose were they?”',
      deposits: [['amber', 720, 1600], ['sap', 1100, 1600], ['honey', 540, 1500], ['honey', 1280, 1540], ['amber', 900, 1320], ['sap', 620, 1180], ['honey', 340, 1340], ['honey', 1500, 1300], ['amber', 1180, 1260],
        ['tide', 460, 960], ['tide', 200, 700], ['tide', 560, 540], ['tide', 260, 320], ['sap', 380, 620], ['amber', 180, 1100], ['honey', 700, 820],
        ['frost', 1340, 1040], ['frost', 1620, 820], ['frost', 1240, 580], ['frost', 1560, 340], ['sap', 1420, 700], ['amber', 1660, 1120], ['honey', 1100, 800],
        ['sap', 960, 560], ['amber', 820, 420], ['honey', 1200, 300], ['amber', 620, 220]],
      lairs: [['gnaw', 440, 1400], ['leech', 360, 860], ['leech', 440, 420], ['heron', 1460, 940], ['heron', 1400, 460], ['leech', 800, 960], ['heron', 1060, 660], ['gnaw', 1340, 1440]],
      finds: [['mud', 1320, 1380], ['stone', 130, 120], ['stone', 1690, 150], ['boss', 900, 150]]
    },
    crag: {
      name: 'Stormcrag', crystals: ['storm', 'ember'], boss: 'roc', tough: 3, sapCost: 1.4, farSight: 60, stories: 6, guards: { storm: 'ram', ember: 'drake', honey: 'gnaw' },
      rank: 'Hardest', col: '#c99bff', land: 'Thin high air: your branches see much farther, but cost more sap.',
      arrive: ['“I can see forever from here. So can everything that hunts.”', 'Your branches see much farther on the crag, but each costs more sap. Tap springs early.', 'Storm crystals shape your crown and ember crystals your body.'],
      ending: '“From the peak I saw them: seven stumps, in a ring as wide as the sky.”',
      deposits: [['amber', 820, 1520], ['sap', 1020, 1480], ['amber', 1220, 1620], ['amber', 560, 1600], ['sap', 900, 1220], ['honey', 360, 1520], ['honey', 1480, 1500],
        ['storm', 500, 1260], ['storm', 300, 940], ['storm', 560, 700], ['storm', 240, 420], ['sap', 420, 1080], ['amber', 160, 680], ['honey', 640, 400],
        ['ember', 1300, 1240], ['ember', 1540, 920], ['ember', 1220, 680], ['ember', 1600, 380], ['sap', 1400, 1080], ['amber', 1680, 660], ['honey', 1160, 420],
        ['sap', 900, 700], ['amber', 900, 940], ['amber', 1060, 240], ['sap', 700, 260]],
      lairs: [['gnaw', 1160, 1420], ['ram', 420, 820], ['ram', 420, 320], ['drake', 1420, 800], ['drake', 1440, 280], ['ram', 760, 1060], ['drake', 1060, 880], ['gnaw', 660, 1420]],
      finds: [['crag', 640, 1380], ['stone', 130, 130], ['stone', 1690, 130], ['boss', 900, 150]]
    }
  };
  // after Glimmerwood the roots find these, in any order; taking NEEDED of them is enough
  const CHOICES = ['mire', 'rime', 'crag'], NEEDED = 2, SURGE = 0.3;
  const STORIES = ['A standing stone. “The Stag kept this wood, until a voice under the soil asked if it was hungry.”', 'A cracked stone. “Seven trees grew taller than the clouds. They drank every spring, and left none.”', 'A frozen stone. “The voice asked the Wyrm if it was hungry. The Wyrm said no, and lay down around the last living root.”', 'A split stone. “A small gnawer buried one seed before the winter. She did not come back for it.”', 'A sunken stone. “The king asked for more years. The water gave him all of them.”', 'A mossy stone. “The drowned tree knew the king when he was a boy. It let him climb.”', 'A scorched stone. “The storm only finished it. Something had already eaten the roots.”', 'A high stone. “A bird nested in the tallest of the seven. She has not forgiven it for falling.”']; // 3D version only: the words differ from the 2D game

  // what belongs to one zone; everything else travels with your mind
  const LOCAL = ['lvl', 'xp', 'sap', 'hp', 'nodes', 'nextId', 'seen', 'seenCount', 'deposits', 'lairs', 'finds', 'beasts', 'raidT', 'won', 'stories', 'surge', 'siege'];
  // honeycomb spots are smaller and fill again slowly
  const holds = k => k === 'honey' ? 4 : 8, regrows = k => k === 'honey' ? 90 : 35;
  function plant(G, id, surge = 1) {
    const zone = ZONES[id];
    Object.assign(G, {
      zone: id, surge, lvl: 1, xp: 0, sap: 60, hp: 200, nodes: [{ id: 0, x: TRUNK.x, y: TRUNK.y, p: -1, g: 1, hp: 1 }], nextId: 1,
      seen: new Array(Math.ceil(W / CELL) * Math.ceil(H / CELL)).fill(0), seenCount: 0,
      deposits: zone.deposits.map(([k, x, y]) => ({ k, x, y, left: k === 'sap' ? 1 : holds(k), t: 0, found: false })),
      lairs: zone.lairs.map(([k, x, y]) => ({ k, x, y, hp: 600 * zone.tough, max: 600 * zone.tough, t: 0, found: false, dead: false })),
      finds: zone.finds.map(([k, x, y]) => ({ k, x, y, done: false, found: false })),
      beasts: [], raidT: 50, won: false, stories: zone.stories, siege: Siege.fresh()
    });
    // guards on the crystals and by each den
    const evolved = () => (G.cycle && Math.random() < 0.5 ? ['chew', 'shell', 'spit'][Math.random() * 3 | 0] : undefined); // 3D version only: a later cycle's beasts already know some answers
    for (const d of G.deposits) if (zone.guards[d.k]) guard(G, zone.guards[d.k], d, evolved());
    for (const l of G.lairs) { guard(G, l.k, l, evolved()); guard(G, l.k, l); }
    const points = G.points;
    planting = true; reveal(G, TRUNK, 280); planting = false; // 3D version only: a new sprout's first look around is not experience
    G.xp = 0; G.points = points; G.events = [];
    G.hp = maxHp(G);
  }
  // add what older saves do not have
  function upgrade(G) {
    if (!G.zone) Object.assign(G, { zone: 'glimmer', away: {}, path2: null, form2: 0 });
    G.homes = G.homes || { branch: { lvl: 0, who: null }, trunk: { lvl: 0, who: null }, root: { lvl: 0, who: null } };
    G.shape = G.shape || { crown: 0, trunk: 0, roots: 0 };
    for (const r of ['frost', 'storm']) { G.res[r] = G.res[r] || 0; G.feed[r] = G.feed[r] || 0; }
    G.type = G.type || null; G.stage = G.stage || 0; G.boons = G.boons || {};
    G.best = Math.max(G.best || 1, G.lvl || 1, ...Object.values(G.away || {}).map(z => z.lvl || 1));
    // waves are newer than some saves, and every zone keeps its own count
    for (const z of [G, ...Object.values(G.away || {})]) z.siege = z.siege || Siege.fresh();
    // only armed ends fight now: arm what an older save had grown, so it is not left helpless
    if (!G.towers) {
      G.towers = 1;
      let n = 0; for (const z of [G, ...Object.values(G.away || {})]) if (z.nodes) n += Siege.rearm(Object.assign({}, z, { type: G.type, stage: G.stage }), TRUNK);
      if (n) G.rearmed = n;
    }
    if (G.towerMode !== 'upkeep') Siege.toUpkeep(G);
    if (!G.homeShare) { G.homeShare = 1; catchUp(G); } // 3D version only
    // a boss already awake in an older save takes on its new size, keeping the same share of health
    for (const z of [G, ...Object.values(G.away || {})]) for (const b of z.beasts || []) { const q = BEASTS[b.k]; if (q.boss && b.max < q.hp) { b.hp *= q.hp / b.max; b.max = q.hp; } }
    return G;
  }
  function fresh(extra = {}) { // 3D version only: extra is what a later cycle's sapling brings along
    const G = upgrade({ v: 1, towers: 1, towerMode: 'upkeep', sawUpkeep: 1, t: 0, points: 0, skills: {}, res: { amber: 0, honey: 0, ember: 0, tide: 0 }, feed: { ember: 0, tide: 0 }, path: null, form: 0, allies: {}, out: [], cool: {}, fx: [], events: [], falls: 0, zone: null, ...extra });
    plant(G, 'glimmer', force(G));
    return G;
  }
  // your mind flows down through the roots into another tree
  function travel(G, id) {
    if (!ZONES[id] || id === G.zone) return false;
    const surge = (1 + SURGE * taken(G)) * force(G);
    const stash = {}; for (const k of LOCAL) stash[k] = G[k];
    G.away[G.zone] = stash;
    if (G.away[id]) { Object.assign(G, G.away[id]); G.zone = id; delete G.away[id]; } else plant(G, id, surge);
    G.cool = {}; G.fx = []; G.events = []; G.bark = 0;
    for (const k in G.allies) { const a = G.allies[k]; a.x = TRUNK.x; a.y = TRUNK.y - 40; a.down = 0; a.hp = allyMax(G, k); }
    return true;
  }
  // a zone's own state, wherever your mind is now; undefined if you have never been
  const stateOf = (G, id) => (id === G.zone ? G : G.away[id]);
  const wonIn = (G, id) => !!(stateOf(G, id) || {}).won;
  const taken = G => CHOICES.filter(id => wonIn(G, id)).length;
  const conquered = G => (wonIn(G, 'glimmer') ? 1 : 0) + taken(G);
  // the roots reach outward once Glimmerwood is yours (or you have already left it)
  const opened = G => wonIn(G, 'glimmer') || CHOICES.some(id => stateOf(G, id));

  // ---------- homes ----------
  function homeStrength(G, k) {
    const h = G.homes[k]; if (!h.lvl || !h.who) return 0;
    return h.lvl * (ALLIES[h.who].home === k ? 2 : 1) * (G.skills.hearth ? 2 : 1) * (1 + 0.25 * allyStage(G.allies[h.who]));
  }
  function build(G, k) {
    const h = G.homes[k], c = HOME_COST[h.lvl];
    if (!c || G.res.amber < c.amber || G.res.honey < c.honey) return false;
    G.res.amber -= c.amber; G.res.honey -= c.honey; h.lvl++; return true;
  }
  function settle(G, k, who) {
    if (!G.homes[k].lvl || (who && !G.allies[who])) return false;
    for (const o in G.homes) if (G.homes[o].who === who) G.homes[o].who = null;
    G.homes[k].who = who; G.hp = Math.min(G.hp, maxHp(G)); return true;
  }

  // beasts farther from your trunk are stronger, and they evolve as lairs fall and as you do
  const menace = (G, p) => (0.8 + dist(p, TRUNK) / 650) * (1 + 0.08 * G.lairs.filter(l => l.dead).length + 0.02 * G.lvl) * ZONES[G.zone].tough * (G.surge || 1);
  // ordinary beasts thicken as you grow, so thorns do not fell them in one blow
  const vigor = G => 1.5 + 0.08 * G.lvl;
  function guard(G, k, at, trait) {
    const b = BEASTS[k], m = b.boss ? G.surge || 1 : menace(G, at), x = at.x + rnd(-45, 45), y = at.y + rnd(-45, 45);
    const hp = b.hp * m * (b.boss ? 1 : vigor(G));
    G.beasts.push({ k, x, y, hx: at.x, hy: at.y, hp, max: hp, dmg: b.dmg * (0.8 + 0.7 * m), slow: 0, burn: 0, hold: 0, raid: false, ...(trait && { trait }) });
    return G.beasts[G.beasts.length - 1];
  }

  // A boss fights with its element. Give any new boss an elem and it gets these.
  //  touch: what its ordinary attack does to a branch end. breath: what its aimed attack does.
  const ELEMENTS = {
    fire: { name: 'Fire', col: '#ff7a2a', says: 'breathes fire', warn: 'It fights with fire. Flames keep burning and spread down a branch: Thorn burst on them puts them out.',
      touch(G, n) { ignite(n); }, breath(G, n) { ignite(n); n.hp -= 30; } },
    frost: { name: 'Frost', col: '#8fe0ff', says: 'breathes frost', warn: 'It fights with frost. Frozen branch ends cannot strike or grow: Thorn burst on them cracks the ice.',
      touch(G, n, dt) { if ((n.chill = (n.chill || 0) + dt) > 1.2) { n.chill = 0; n.ice = 5; } }, breath(G, n) { n.ice = 6; n.hp -= 40; } },
    storm: { name: 'Lightning', col: '#d2a8ff', says: 'calls lightning', warn: 'It fights with lightning, which leaps between branch ends that are close together: spread them out.',
      touch(G, n, dt) { let k = 0; for (const m of G.nodes) if (m.id && m !== n && k < 2 && dist(m, n) < 130) { k++; m.hp -= 12 * dt; G.fx.push({ k: 'bolt', x: n.x, y: n.y, x2: m.x, y2: m.y, t: 0.1 }); } }, breath(G, n) { n.hp -= 140; G.fx.push({ k: 'bolt', x: n.x, y: n.y - 260, x2: n.x, y2: n.y, t: 0.4 }); } },
    tide: { name: 'Tide', col: '#3fd0c0', says: 'sends a wave', warn: 'It drinks: every bite drains your sap and closes its wounds. Snare it to make it let go.',
      touch(G, n, dt, boss) { if (!run('drain', G)) G.sap = Math.max(0, G.sap - 6 * dt); boss.hp = Math.min(boss.max, boss.hp + 45 * dt); }, breath(G, n) { n.hp -= 70; if (!run('drain', G)) G.sap = Math.max(0, G.sap - 12); } }
  };
  const ignite = n => { if (!(n.burn > 0)) n.lit = 0; n.burn = 6; };

  const has = (G, id) => !!G.skills[id];
  // how much of your harm gets through a boss's hide, from BOSS.floor at level 1 up to all of it
  const pierce = G => Math.min(1, BOSS.floor + (1 - BOSS.floor) * (G.lvl - 1) / (BOSS.full - 1));
  const maxHp = G => 200 + 20 * (G.lvl - 1) + 150 * of(G, 'guardian') + 80 * boon(G, 'heartwood') + (has(G, 'trunk') ? 250 : 0) + 100 * (G.form + G.form2) + 50 * homeStrength(G, 'trunk') + (G.world ? 150 * G.world.trees.length + 90 * grown3(G, 'ring') : 0);
  const nodeHp = G => (40 + 6 * G.lvl) * (has(G, 'limbs') ? 3 : 1) * (1 + 0.3 * of(G, 'guardian') + 0.1 * boon(G, 'bark')) * (joined(G, 'glimmer') ? 1.3 : 1) * (1 + 0.06 * grown3(G, 'ring'));
  const nodeMax = (G, n) => nodeHp(G) * (n.post ? 4 : n.job === 'thorn' ? 2.5 : n.job && n.job !== 'harvest' ? 1.6 : 1);
  const segMax = G => (has(G, 'long') ? 230 : 150) + (G.type === 'grove' ? 30 : 0);
  const sight = G => ZONES[G.zone].sight || (has(G, 'eyes') ? 280 : 180) + (ZONES[G.zone].farSight || 0) + 20 * homeStrength(G, 'branch');
  const sapMax = G => 60 + 6 * G.lvl + (has(G, 'wander') ? 60 : 0);
  const sapRate = G => (ZONES[G.zone].rise ?? 0.9) + G.deposits.reduce((n, d) => n + (d.k === 'sap' ? Sim.flowOf(d) : 0), 0) + (has(G, 'canopy') ? 1 : 0) + (has(G, 'wander') ? 2 : 0) + 0.25 * homeStrength(G, 'branch') + 0.4 * of(G, 'grove') + 0.5 * boon(G, 'soil') + 0.6 * G.nodes.filter(n => n.post).length + (joined(G, 'mire') ? 3 : 0);
  const sapPerStep = G => (has(G, 'canopy') ? 0.05 : 0.1) * (ZONES[G.zone].sapCost || 1) * (G.type === 'guardian' ? 1.25 : 1) * (G.type === 'grove' ? 0.87 - 0.07 * G.stage : 1) * (1 - 0.05 * boon(G, 'runners'));
  const cost = (G, len) => Math.ceil(len * sapPerStep(G));
  const thornRange = (G, i) => (i ? 95 : 140) + (has(G, 'whip') ? 30 : 0) + (G.path === 'tide' && G.form > 1 ? 20 : 0);

  function reveal(G, p, r) {
    const cols = Math.ceil(W / CELL); let n = 0;
    for (let cy = Math.floor((p.y - r) / CELL); cy <= (p.y + r) / CELL; cy++) for (let cx = Math.floor((p.x - r) / CELL); cx <= (p.x + r) / CELL; cx++) {
      if (cx < 0 || cy < 0 || cx >= cols || cy * CELL >= H) continue;
      const i = cy * cols + cx;
      if (!G.seen[i] && Math.hypot((cx + 0.5) * CELL - p.x, (cy + 0.5) * CELL - p.y) < r) { G.seen[i] = 1; n++; }
    }
    if (!n) return;
    G.seenCount += n; gain(G, n * 0.5);
    for (const [list, what] of [[G.deposits, 'res'], [G.lairs, 'lair'], [G.finds, 'find']]) for (const o of list) if (!o.found && dist(o, p) < r + 20) {
      o.found = true;
      if (what === 'lair') G.events.push(['say', `A ${BEASTS[o.k].name.toLowerCase()} den. Thorns from a nearby branch can break it.`]);
      if (o.k === 'boss') { G.events.push(['say', `Something vast is waking. ${ELEMENTS[BEASTS[ZONES[G.zone].boss].elem].warn}`]); guard(G, ZONES[G.zone].boss, o); }
      if (PAIR(o.k) >= 0 && !(G.taught || (G.taught = {}))[o.k]) { G.taught[o.k] = 1; G.events.push(['crystal', o.k]); }
    }
  }
  const isSeen = (G, p) => p.lit !== false && !!G.seen[Math.floor(p.y / CELL) * Math.ceil(W / CELL) + Math.floor(p.x / CELL)]; // 3D version only: lit is false for a beast in the dark of the Underdark Garden (under.js)
  // 3D version only (Andrew, 29 December 2026): experience from any zone also levels your first tree, the one the ending
  // begins in. Every other zone's tree still starts at level 1 and levels on its own.
  let planting = false;
  function gain(G, n) {
    grow(G, n);
    if (G.zone !== 'glimmer' && !planting) feedHome(G, n);
  }
  function feedHome(G, n) {
    const home = G.away && G.away.glimmer; if (!home) return;
    const best = bestLevel(G), H = Object.assign({}, G, home, { zone: 'glimmer', events: [], fx: [] });
    grow(H, n); home.xp = H.xp;
    if (H.lvl === home.lvl) return;
    home.lvl = H.lvl; home.hp = H.hp; G.points = H.points; G.best = H.best;
    G.events.push(['say', `Your first tree, in Glimmerwood, grows to level ${H.lvl}.`]);
    if (best < GATES[G.stage] && H.lvl >= GATES[G.stage]) G.events.push(['gate']);
  }
  // what was earned in other zones before they counted goes to the first tree, once
  function catchUp(G) {
    const earned = z => { let t = z.xp || 0; for (let l = 1; l < z.lvl; l++) t += xpNeed(l); return t; };
    const others = Object.entries(G.away || {}).filter(([id]) => id !== 'glimmer').map(([, z]) => z);
    if (G.zone !== 'glimmer') others.push(G);
    const n = others.reduce((t, z) => t + earned(z), 0); if (!n) return;
    G.events = G.events || []; G.fx = G.fx || [];
    if (G.zone === 'glimmer') grow(G, n); else feedHome(G, n);
  }
  function grow(G, n) {
    G.xp += n;
    // levelling stops at a gate until you evolve; one full level of experience waits for you
    const gate = GATES[G.stage] || Sim.World.cap(G) + 1, top = Sim.World.cap(G); // 3D version only: the World Tree grows on past 16
    while (G.lvl < top && G.lvl < gate && G.xp >= xpNeed(G.lvl)) {
      G.xp -= xpNeed(G.lvl); G.lvl++; G.points++; G.best = bestLevel(G); G.hp = maxHp(G); G.events.push(['level']); G.fx.push({ k: 'level', x: TRUNK.x, y: TRUNK.y, r: 220, t: 1 });
      if (G.lvl === gate && G.stage < 3) G.events.push(['gate']);
    }
    if (G.lvl >= gate || G.lvl >= top) G.xp = Math.min(G.xp, xpNeed(G.lvl));
  }

  // Grow a branch from node id toward p. Returns the new node, or null when there is no sap.
  function sprout(G, id, p) {
    const from = G.nodes.find(n => n.id === id);
    if (!from || from.g < 1 || from.ice > 0) return null;
    const d = dist(from, p); if (d < 30) return null;
    let len = Math.min(d, segMax(G));
    if (cost(G, len) > G.sap) len = G.sap / sapPerStep(G);
    if (len < 30) return null;
    const n = { id: G.nextId++, p: id, x: clamp(from.x + (p.x - from.x) / d * len, 20, W - 20), y: clamp(from.y + (p.y - from.y) / d * len, 20, H - 20), g: 0.01, hp: nodeHp(G) };
    G.sap = Math.max(0, G.sap - cost(G, len)); G.nodes.push(n); return n;
  }
  // where a node is right now, part way along while it grows
  function tip(G, n) { if (n.g >= 1) return n; const a = G.nodes.find(m => m.id === n.p); return { x: a.x + (n.x - a.x) * n.g, y: a.y + (n.y - a.y) * n.g }; }
  function breakNode(G, id) {
    const dead = new Set([id]);
    // children always come after parents; a new trunk has its own roots and stays standing
    for (const n of G.nodes) if (dead.has(n.p)) { if (n.post) n.p = -1; else dead.add(n.id); }
    G.nodes = G.nodes.filter(n => !dead.has(n.id));
  }

  // ---------- crystals and companions ----------
  const allyStage = a => a.path ? (a.fed >= ALLY_STEPS[1] ? 2 : 1) : 0;
  const allyName = (G, k) => { const a = G.allies[k], s = a ? allyStage(a) : 0; return s ? ALLIES[k].forms[a.path][s - 1] : ALLIES[k].name; };
  const allyMax = (G, k) => { const a = G.allies[k]; return ALLIES[k].hp * (1 + 0.08 * (G.lvl - 1)) * (1 + 0.6 * allyStage(a) + 0.12 * a.honey) * (has(G, 'bond') ? 1.7 : 1) * companionPower(G); };
  const allySlots = G => (has(G, 'pack') ? 2 : 1) + (G.type === 'grove' && G.stage ? 1 : 0);
  function feedAlly(G, k, r) {
    const a = G.allies[k]; if (!a || G.res[r] < 1) return false;
    if (r === 'honey') { if (a.honey >= 8) return false; G.res[r]--; a.honey++; a.hp = allyMax(G, k); return true; }
    if (!ALLIES[k].pair.includes(r)) return false;
    if (a.path && a.path !== r) return false;
    G.res[r]--; a.mix[r]++; a.fed++;
    if (!a.path && a.fed >= ALLY_STEPS[0]) { const [p, q] = ALLIES[k].pair; a.path = a.mix[p] >= a.mix[q] ? p : q; a.fed = ALLY_STEPS[0]; G.events.push(['evolved', allyName(G, k)]); }
    else if (a.path && a.fed === ALLY_STEPS[1]) G.events.push(['evolved', allyName(G, k)]);
    a.hp = allyMax(G, k);
    return true;
  }
  // your first pair of crystals shapes your body, the second your crown
  function feedTree(G, r) {
    const i = PAIR(r); if (i < 0) return false;
    const P = i ? 'path2' : 'path', F = i ? 'form2' : 'form', [a, b] = i ? ['frost', 'storm'] : ['ember', 'tide'];
    if (G.res[r] < 1 || (G[P] && G[P] !== r) || G[F] >= 2) return false;
    G.res[r]--; G.feed[r]++;
    const total = G[P] ? G.feed[G[P]] : G.feed[a] + G.feed[b];
    if (total >= TREE_STEPS[G[F]]) {
      if (!G[P]) { G[P] = G.feed[a] >= G.feed[b] ? a : b; G.feed[G[P]] = total; }
      G[F]++; G.hp = maxHp(G); G.events.push(['evolved', TREE_PATHS[G[P]].name[G[F] - 1], TREE_PATHS[G[P]].text[G[F] - 1]]);
    }
    return true;
  }
  function join(G, k) {
    G.allies[k] = { fed: 0, honey: 0, mix: { [ALLIES[k].pair[0]]: 0, [ALLIES[k].pair[1]]: 0 }, path: null, hp: 1, x: TRUNK.x, y: TRUNK.y - 40, down: 0 };
    G.allies[k].hp = allyMax(G, k);
    if (G.out.length < allySlots(G)) G.out.push(k);
  }
  function learn(G, limb, i) {
    const [id, , , amber] = SKILLS[limb][i];
    if (G.points < 1 || has(G, id) || (i && !has(G, SKILLS[limb][i - 1][0])) || G.res.amber < amber) return false;
    G.points--; G.res.amber -= amber; G.skills[id] = 1;
    if (id === 'trunk') G.hp = maxHp(G);
    if (id === 'limbs') G.nodes.forEach(n => n.hp = nodeMax(G, n));
    return true;
  }

  // skills that could be learned this moment, so the button only lights up when there is something to do
  const learnable = G => G.points < 1 ? 0 : (G.world ? Sim.World.BOONS.filter(b => grown3(G, b[0]) < Sim.World.BOON_MAX).length : 0) + Object.values(SKILLS).filter(list => { const i = list.findIndex(s => !has(G, s[0])); return i >= 0 && G.res.amber >= list[i][3]; }).length + (G.type ? TYPES[G.type].boons.filter(b => boon(G, b[0]) < BOON_MAX).length : 0);
  const allLearned = G => Object.values(SKILLS).every(list => list.every(s => has(G, s[0])));
  const canBuild = G => {
    const free = Object.keys(G.allies).some(a => !Object.values(G.homes).some(h => h.who === a));
    return Object.values(G.homes).some(h => (h.lvl ? h.who : free) && HOME_COST[h.lvl] && G.res.amber >= HOME_COST[h.lvl].amber && G.res.honey >= HOME_COST[h.lvl].honey);
  };

  // ---------- powers ----------
  const own = G => ['burst', 'snare', ...(G.stage ? [TYPES[G.type].power] : []), ...(G.form ? [G.path === 'ember' ? 'bloom' : 'rain'] : []), ...(G.form2 ? [G.path2 === 'frost' ? 'blizzard' : 'lightning'] : []), ...(G.world ? ['light'] : [])];
  const powers = G => { const list = own(G); if (G.heir && !list.includes(G.heir)) list.splice(2, 0, G.heir); return list; }; // 3D version only: heir is the power a sapling was given
  const POWERS = {
    burst: { name: 'Thorn burst', icon: '✸', cool: 7, r: 80 }, snare: { name: 'Snare', icon: '⌘', cool: 11, r: 100 },
    bloom: { name: 'Fire bloom', icon: '🔥', cool: 14, r: 130 }, rain: { name: 'Rainfall', icon: '💧', cool: 18, r: 190 },
    blizzard: { name: 'Blizzard', icon: '❄', cool: 16, r: 170 }, lightning: { name: 'Lightning', icon: '⚡', cool: 10, r: 150 },
    stonebark: { name: 'Stonebark', icon: '🛡', cool: 22, r: 0, self: true }, starfall: { name: 'Starfall', icon: '★', cool: 15, r: 95 }, plant: { name: 'New trunk', icon: '🌳', cool: 8, r: 70 }, light: { name: 'Worldlight', icon: '☀', cool: 40, r: 380, self: true }
  };
  const radius = (G, k) => POWERS[k].r * (k === 'burst' && has(G, 'burst') ? 1.6 : 1) * (1 + 0.2 * Math.max(0, G.form - 1)) * (k === 'blizzard' && G.form2 > 1 ? 1.4 : 1) * (k === 'light' && G.world ? 2.2 : 1);
  const cooldown = (G, k) => POWERS[k].cool * (k === 'burst' && has(G, 'burst') ? 0.6 : 1) * (1 - 0.08 * of(G, 'spire') - 0.04 * boon(G, 'quick')) * (k === G.heir ? 0.75 : 1) * (k === 'light' ? 1 - 0.03 * grown3(G, 'crown') : 1);
  function hurt(G, b, n, show) {
    if (b.gone) return;
    if (b.slow > 0 && G.path === 'tide' && G.form > 1) n *= 2;
    if (BEASTS[b.k].boss) n *= pierce(G);
    n *= Sim.World.hide(G, b); // 3D version only: the last beast's shield
    b.hp -= n; b.hit = 0.4; if (b.floor) b.hp = Math.max(b.floor, b.hp);
    if (!BEASTS[b.k].boss && !b.wave) for (const o of G.beasts) if (o === b || (!o.wave && !BEASTS[o.k].boss && (o.hx === b.hx && o.hy === b.hy || dist(o, b) < 120))) o.angry = 7;
    if (show) G.fx.push({ k: 'num', x: b.x + rnd(-8, 8), y: b.y - 14, n: Math.round(n), t: 0.7 });
    if (b.hp > 0) return;
    b.gone = true; const q = BEASTS[b.k];
    gain(G, q.xp); G.fx.push({ k: 'pop', x: b.x, y: b.y, t: 0.5 });
    if (q.drop && Math.random() < 0.45 + crystalKnack(G) * 0.4) { G.res[q.drop]++; G.fx.push({ k: 'got', x: b.x, y: b.y, r: q.drop, t: 1.2 }); }
    if (b.burn > 0 && G.path === 'ember' && G.form > 1) { G.fx.push({ k: 'bloom', x: b.x, y: b.y, r: 80, t: 0.6 }); G.beasts.forEach(o => { if (dist(o, b) < 80) hurt(G, o, 30, true); }); }
    if (q.boss && b.k !== 'hunger') { G.won = true; G.events.push(['won']); }
    run('kill', G, b);
  }
  // 3D version only: Rainfall falls on your trunk until your body reaches its second form (whichever crystal shaped it), then wherever you choose
  const aims = (G, id) => !POWERS[id].self && (id !== 'rain' || G.form > 1);
  // 3D version only: Worldlight runs out along your branches, so it reaches every one you have grown and the beasts beside it
  const LIT = 150, lightReach = G => Math.max(radius(G, 'light'), ...G.nodes.map(n => (n.g >= 1 ? dist(n, TRUNK) + LIT : 0)));
  const lightHits = (G, b) => { const r = BEASTS[b.k].r; if (dist(b, TRUNK) <= radius(G, 'light') + r) return true; if (BEASTS[b.k].boss && !b.wave && b.hp >= b.max) return false; return G.nodes.some(n => n.g >= 1 && dist(n, b) <= LIT + r); };
  function cast(G, id, x, y) {
    if (!powers(G).includes(id) || G.cool[id] > 0) return false;
    const R = id === 'light' ? lightReach(G) : radius(G, id), at = id === 'light' || (id === 'rain' && !aims(G, id)) ? TRUNK : { x, y }, m = (1 + 0.09 * G.lvl + 0.4 * (G.form + G.form2)) * powerPower(G);
    let post = null;
    if (id === 'plant') {
      post = G.nodes.filter(n => n.id && n.g >= 1 && !n.post && dist(n, at) <= R).sort((a, b) => dist(a, at) - dist(b, at))[0];
      if (!post) return false;
    }
    G.cool[id] = cooldown(G, id);
    const near = G.beasts.filter(b => (id === 'light' ? lightHits(G, b) : dist(b, at) <= R + BEASTS[b.k].r));
    // your own branches: a burst or bloom cracks ice, a burst or rain puts out flames
    for (const n of G.nodes) if (id === 'stonebark' || dist(n, at) <= R) { if (id === 'stonebark') { n.ice = 0; n.burn = 0; }
      if (id === 'burst' || id === 'bloom' || id === 'rain') n.ice = 0; if (id === 'burst' || id === 'rain') n.burn = 0; }
    // a snare on a boss that is winding up stops the attack
    if (id === 'snare') for (const b of near) if (b.wind > 0) { b.wind = 0; b.slamT = 0; G.events.push(['say', 'Your snare breaks its attack.']); }
    if (id === 'burst') { near.forEach(b => hurt(G, b, 34 * m, true)); G.lairs.forEach(l => { if (!l.dead && l.found && dist(l, at) < R) hitLair(G, l, 25 * m); }); }
    if (id === 'snare') near.forEach(b => { b.hold = BEASTS[b.k].boss ? 1.5 : 4.5; hurt(G, b, 8 * m, true); });
    if (id === 'bloom') near.forEach(b => { b.burn = 5; hurt(G, b, 45 * m, true); });
    if (id === 'rain') { G.hp = Math.min(maxHp(G), G.hp + maxHp(G) * 0.4); G.nodes.forEach(n => { if (dist(n, at) < R) n.hp = nodeMax(G, n); }); near.forEach(b => { b.slow = 6; hurt(G, b, 15 * m, true); }); for (const { who: k } of team(G)) { G.allies[k].hp = allyMax(G, k); G.allies[k].down = 0; } }
    if (id === 'blizzard') near.forEach(b => { b.hold = BEASTS[b.k].boss ? 1.5 : 4; hurt(G, b, 30 * m, true); });
    if (id === 'lightning') near.slice(0, 5 + 3 * G.form2).forEach(b => { G.fx.push({ k: 'bolt', x: b.x, y: b.y - 260, x2: b.x, y2: b.y, t: 0.3 }); hurt(G, b, 70 * m, true); });
    if (id === 'light') { // 3D version only: light from your crown harms what is near, and mends what is yours
      near.forEach(b => { if (!b.under) { if (!BEASTS[b.k].boss) b.hold = Math.max(b.hold, 1.2); hurt(G, b, (3 + 0.3 * grown3(G, 'crown')) * thornDamage(G) * powerPower(G), true); } });
      G.hp = Math.min(maxHp(G), G.hp + maxHp(G) * 0.25); for (const n of G.nodes) { n.hp = Math.min(nodeMax(G, n), n.hp + nodeMax(G, n) * 0.5); n.ice = 0; n.burn = 0; }
    }
    if (id === 'stonebark') { G.bark = 6 + 2 * G.stage; G.hp = Math.min(maxHp(G), G.hp + maxHp(G) * 0.2); G.fx.push({ k: 'level', x: TRUNK.x, y: TRUNK.y, r: 180, t: 1 }); }
    if (id === 'starfall') {
      // every crystal you have taken in adds to it
      const fed = Math.min(30, Object.values(G.feed).reduce((a, n) => a + n, 0)), harm = 85 * m * (1 + 0.02 * fed);
      G.fx.push({ k: 'bolt', x: x + 90, y: y - 320, x2: x, y2: y, t: 0.35 });
      near.forEach(b => hurt(G, b, harm, true)); G.lairs.forEach(l => { if (!l.dead && l.found && dist(l, at) < R) hitLair(G, l, harm * 0.6); });
    }
    if (post) {
      const old = G.nodes.filter(n => n.post);
      if (old.length >= Math.max(1, G.type === 'grove' ? G.stage : 0)) { const o = old.sort((a, b) => a.planted - b.planted)[0]; o.post = false; if (o.p < 0) breakNode(G, o.id); else o.hp = Math.min(o.hp, nodeHp(G)); }
      delete post.job; post.post = true; post.planted = G.t; post.hp = nodeMax(G, post); post.ice = 0; post.burn = 0;
    }
    run('cast', G, id, at.x, at.y, id === 'light' ? radius(G, id) : R);
    if (id !== 'stonebark') G.fx.push({ k: id, x: post ? post.x : at.x, y: post ? post.y : at.y, r: R, t: id === 'light' ? 1.5 : 0.6 });
    return true;
  }
  function hitLair(G, l, n) {
    l.hp -= n;
    if (l.hp > 0) return;
    l.dead = true; gain(G, 45); Siege.earn(G, 4); G.res.honey += 1;
    const drop = BEASTS[l.k].drop; if (drop) G.res[drop] += 3;
    G.events.push(['say', `The den breaks. +4 amber, +1 honeycomb${drop ? `, +3 ${RES[drop].toLowerCase()}s` : ''}. The others grow fiercer.`]);
    G.fx.push({ k: 'level', x: l.x, y: l.y, r: 120, t: 1 });
  }

  // a branch point takes a job, or gives it up with job null
  const setJob = (G, id, job) => Siege.assign(G, id, job, n => nodeMax(G, n));
  const thornDamage = G => (8 + 1.3 * G.lvl) * (has(G, 'barbs') ? 1.8 : 1) * (1 + 0.35 * (G.form + G.form2)) * (has(G, 'rain5') ? 1.6 : 1) * thornPower(G);
  // one beast of a wave: an ordinary kind of this zone that walks for your trunk
  function raider(G, side, n, i) {
    const kinds = Sim.World.kinds(G) || [...new Set(G.lairs.map(l => l.k))], k = kinds[Math.random() * Math.min(kinds.length, 1 + Math.ceil(n / 2)) | 0];
    const q = BEASTS[k], m = (0.7 + 0.11 * Math.min(n, 10) + 0.26 * Math.max(0, G.lvl - 4)) * (1 + 0.02 * G.lvl) * (G.surge || 1) * Sim.World.tide(G), at = Siege.entry(G, side, W, H, TRUNK);
    G.beasts.push({ k, x: at.x, y: at.y, hx: TRUNK.x, hy: TRUNK.y, hp: q.hp * m * vigor(G), max: q.hp * m * vigor(G), dmg: q.dmg * (0.8 + 0.6 * m), slow: 0, burn: 0, hold: 0, hit: 0, raid: true, wave: true, trait: Siege.traitFor(n + 2 * (G.cycle || 0), i) });
  }

  function step(G, dt) {
    G.t += dt;
    run('step', G, dt);
    for (const k in G.cool) G.cool[k] -= dt;
    G.sap = Math.min(sapMax(G), G.sap + sapRate(G) * dt);
    if (G.bark > 0) G.bark -= dt;
    if (has(G, 'trunk')) G.hp = Math.min(maxHp(G), G.hp + 5 * dt);
    const tide = G.path === 'tide' && G.form, ember = G.path === 'ember' && G.form, frost = G.path2 === 'frost' && G.form2, storm = G.path2 === 'storm' && G.form2;
    // in a cold zone, branch ends far from your trunk or a tapped spring grow numb
    const warm = G.deposits.filter(d => d.k === 'sap' && d.tapped);
    if (ZONES[G.zone].cold) for (const n of G.nodes) n.cold = n.id && !n.post && dist(n, TRUNK) > 380 && !warm.some(d => dist(n, d) < 300) && !G.nodes.some(m => m.post && dist(n, m) < 300);
    const digs = homeStrength(G, 'root');
    if (digs && (G.dig = (G.dig || 0) + dt * digs) > 60) { G.dig = 0; const c = ZONES[G.zone].crystals[Math.random() * 2 | 0]; G.res[c]++; G.events.push(['say', `Your root den dug up a ${RES[c].toLowerCase()}.`]); }

    // branches grow, reveal, mend
    for (const n of G.nodes) {
      if (n.id && n.g < 1) {
        const a = G.nodes.find(m => m.id === n.p);
        n.g = Math.min(1, n.g + dt * (has(G, 'canopy') ? 200 : 100) * (ZONES[G.zone].slowGrowth || 1) / Math.max(30, dist(a, n)));
        reveal(G, tip(G, n), sight(G) * (n.job === 'watch' ? 1.6 : 1));
      } else if (n.id && (has(G, 'limbs') || tide)) n.hp = Math.min(nodeMax(G, n), n.hp + 4 * dt);
    }
    // new trunks mend themselves and the branches around them
    for (const p of G.nodes) if (p.post) for (const n of G.nodes) if (n.id && n.g >= 1 && dist(n, p) < 220) n.hp = Math.min(nodeMax(G, n), n.hp + 4 * dt);
    // burning and frozen branches
    for (const n of G.nodes.slice(1)) {
      if (!G.nodes.includes(n)) continue;
      if (n.ice > 0) n.ice -= dt;
      if (!(n.burn > 0)) continue;
      n.burn -= dt; n.hp -= 12 * dt * soak(G);
      // after a moment the flames catch the branch behind, once
      if ((n.lit += dt) > 2.5 && n.lit - dt <= 2.5) { const a = G.nodes.find(m => m.id === n.p); if (a && a.id) ignite(a); }
      if (n.hp <= 0) { breakNode(G, n.id); G.events.push(['snap']); }
    }
    const grown = G.nodes.filter(n => n.g >= 1);

    // gathering, and finds
    const reachG = has(G, 'vines') ? 140 : 70;
    for (const d of G.deposits) {
      if (!d.found) continue;
      const reachOf = n => n.job === 'harvest' && !n.off && !n.wet ? reachG + 90 : reachG;
      const near = d.near = grown.some(n => dist(n, d) < reachOf(n)); // 3D version only: near is kept, to draw it as yours
      if (d.k === 'sap') { if (near && !d.tapped) G.events.push(['say', 'Your branch taps a sap spring. Sap flows faster.']); d.tapped = near; continue; }
      if (d.k === 'lamp') { d.tapped = near; continue; } // 3D version only: a lantern cap (under.js)
      if (d.left < holds(d.k)) { d.regrow = (d.regrow || 0) + dt; if (d.regrow > regrows(d.k)) { d.regrow = 0; d.left++; } }
      d.busy = near && d.left > 0 && !d.wet && !G.beasts.some(b => dist(b, d) < 80);
      const numb = !grown.some(n => !n.cold && dist(n, d) < reachOf(n)), reaped = grown.some(n => n.job === 'harvest' && !n.off && dist(n, d) < reachOf(n));
      if (d.busy && (d.t += dt * (has(G, 'vines') ? 2 : 1) * (1 + 0.25 * homeStrength(G, 'root')) * (PAIR(d.k) >= 0 ? 1 + crystalKnack(G) : 1) * (numb ? 0.5 : 1) * (reaped ? 2.5 : 1)) > 1.6) { d.t = 0; d.left--; if (d.k === 'amber') Siege.earn(G, 1); else G.res[d.k]++; gain(G, 3); G.fx.push({ k: 'got', x: d.x, y: d.y, r: d.k, t: 1.2 }); }
    }
    for (const f of G.finds) {
      if (f.done || !f.found || f.k === 'boss' || !grown.some(n => dist(n, f) < 90)) continue;
      f.done = true; gain(G, 30);
      const crystals = ZONES[G.zone].crystals;
      if (f.k === 'stone') { for (const c of crystals) G.res[c] += 2; G.events.push(['story', STORIES[G.stories++]]); }
      else if (G.allies[f.k]) { for (const c of crystals) G.res[c] += 3; G.events.push(['say', `An old nest, long empty. +3 of each crystal.`]); }
      else { join(G, f.k); G.events.push(['ally', f.k]); }
    }

    // thorns strike from the trunk and every branch end
    G.swing = (G.swing || 0) - dt;
    if (G.swing <= 0) {
      G.swing = 0.8; G.volley = (G.volley || 0) + 1;
      const dmg = thornDamage(G), shots = has(G, 'lash') ? 2 : 1;
      // only your trunk, new trunks and armed ends shoot
      const reachT = n => thornRange(G, n.id) + Siege.gunOf(n).range, armed = grown.filter(n => Siege.gunOf(n));
      if (storm && G.volley % 3 === 0) G.beasts.filter(b => !b.gone && !b.under && isSeen(G, b) && dist(b, TRUNK) < 420).slice(0, 2 + 3 * (G.form2 - 1)).forEach(b => { G.fx.push({ k: 'bolt', x: TRUNK.x, y: TRUNK.y - 80, x2: b.x, y2: b.y, t: 0.3 }); hurt(G, b, dmg * (1 + G.form2), true); });
      const strike = (G2, n, b, gun, harm) => {
        if (ember) b.burn = 3; if (tide) b.slow = 2; if (frost && !BEASTS[b.k].boss && Math.random() < 0.08 * (G.form2 > 1 ? 2.5 : 1)) b.hold = 1.6;
        if (has(G, 'whip') && !BEASTS[b.k].boss && !b.fixed) { const d = dist(n, b) || 1; b.x += (b.x - n.x) / d * 16; b.y += (b.y - n.y) / d * 16; }
        hurt(G, b, b.trait === 'shell' && !gun.pierce ? harm * Siege.SHIELD : harm, true);
      };
      // nearest first, so only so many of them get a swing at a boss
      const bossHits = new Map();
      armed.forEach(n => {
        const gun = Siege.gunOf(n);
        const boss = G.beasts.find(b => !b.gone && BEASTS[b.k].boss);
        if (boss && !bossHits.has(boss)) bossHits.set(boss, new Set(armed.map(m => [m, dist(m, boss)]).filter(([m, d]) => d < reachT(m) && !(m.ice > 0) && !(m.cold && G.volley % 2)).sort((a, b) => a[1] - b[1]).slice(0, BOSS.points).map(([m]) => m)));
        if (n.ice > 0 || (n.cold && G.volley % 2) || (G.volley + n.id) % gun.every) return;
        const R = reachT(n), many = gun.splash || gun.pierce ? 1 : shots + (n.post ? 1 : 0);
        const t = G.beasts.filter(b => !b.gone && !b.under && b.lit !== false && dist(n, b) < R && (!BEASTS[b.k].boss || bossHits.get(b).has(n))).sort((a, b) => dist(n, a) - dist(n, b)).slice(0, many);
        for (const b of t) {
          G.fx.push({ k: 'thorn', x: n.x, y: n.y, x2: b.x, y2: b.y, t: gun.pierce ? 0.3 : 0.18 });
          if (gun.splash) { G.fx.push({ k: 'bloom', x: b.x, y: b.y, r: gun.splash, t: 0.4 }); G.beasts.filter(o => !o.gone && !o.under && !BEASTS[o.k].boss && o !== b && dist(o, b) < gun.splash).forEach(o => strike(G, n, o, gun, dmg * gun.dmg)); }
          strike(G, n, b, gun, dmg * gun.dmg);
        }
        if (!t.length) { const l = G.lairs.find(l => !l.dead && l.found && dist(n, l) < R + 20); if (l) { G.fx.push({ k: 'thorn', x: n.x, y: n.y, x2: l.x, y2: l.y, t: 0.18 }); hitLair(G, l, dmg * gun.dmg); } }
      });
    }

    const wave = { gain: n => gain(G, n), hurt: (b, n) => hurt(G, b, n), boss: b => BEASTS[b.k].boss, fx: e => G.fx.push(e), damage: thornDamage(G), spawn: (side, n, i) => raider(G, side, n, i) };
    Siege.traps(G, dt, wave);

    // companions
    for (const { who: k, mult, post } of team(G)) {
      const a = G.allies[k], q = ALLIES[k], s = allyStage(a);
      if (a.down > 0) { a.down -= dt; if (a.down <= 0) { a.down = 0; a.hp = allyMax(G, k); a.x = TRUNK.x; a.y = TRUNK.y - 40; } continue; }
      if (a.hp <= 0) { a.down = 15; continue; }
      const tips = G.nodes.map(n => tip(G, n));
      // a guard never strays from the trunk
      const foe = G.beasts.filter(b => !b.gone && !b.under && (post ? dist(b, TRUNK) < Sim.Jobs.GUARD_R : (b.wave || isSeen(G, b)) && tips.some(n => dist(n, b) < 190))).sort((x, y) => dist(a, x) - dist(a, y))[0];
      const goal = foe || post || { x: TRUNK.x, y: TRUNK.y - 60 }, d = dist(a, goal) || 1;
      if (d > (foe ? BEASTS[foe.k].r + 16 : 20)) { const v = q.speed * (1 + 0.2 * s) * dt / d; a.x += (goal.x - a.x) * v; a.y += (goal.y - a.y) * v; }
      else if (foe) {
        if (a.path === 'ember') foe.burn = 3;
        if (a.path === 'frost' && !BEASTS[foe.k].boss && Math.random() < dt * 0.3 * s) foe.hold = 1.5;
        if (a.path === 'storm') { const other = G.beasts.find(b => b !== foe && !b.gone && dist(b, foe) < 130); if (other) { hurt(G, other, q.dps * (1 + 0.6 * s) * dt * 2 * mult); if (Math.random() < dt * 4) G.fx.push({ k: 'bolt', x: foe.x, y: foe.y, x2: other.x, y2: other.y, t: 0.15 }); } }
        hurt(G, foe, q.dps * (1 + 0.1 * (G.lvl - 1)) * (1 + 0.9 * s) * (1 + 0.12 * a.honey) * (has(G, 'bond') ? 1.7 : 1) * companionPower(G) * mult * dt); }
      if (post && !foe) a.hp = Math.min(allyMax(G, k), a.hp + allyMax(G, k) * 0.05 * dt);
      if ((k === 'hop' || k === 'mud' || k === 'skip' || k === 'pip') && a.path === 'tide') { G.hp = Math.min(maxHp(G), G.hp + 3 * s * dt); G.nodes.forEach(n => { if (dist(n, a) < 150) n.hp = Math.min(nodeMax(G, n), n.hp + 8 * s * dt); }); }
      if (k === 'shell' && a.path === 'ember') G.beasts.forEach(b => { if (dist(a, b) < 60 + 25 * s) { b.burn = 1; hurt(G, b, 9 * s * dt); } });
      if (k === 'shell' && a.path === 'tide') G.beasts.forEach(b => { if (dist(a, b) < 90 + 35 * s) b.slow = 0.5; });
    }

    // beasts
    const mates = team(G);
    const targets = G.nodes.map(n => ({ n, ...tip(G, n) }));
    for (const b of G.beasts) {
      if (b.gone) continue;
      const q = BEASTS[b.k];
      b.hit -= dt; b.hold -= dt; b.slow -= dt; if (b.angry > 0) b.angry -= dt;
      // burrowers stay under until a trap catches them or they near your trunk
      b.under = b.dig > 0 || b.trait === 'burrow' && !b.up && dist(b, TRUNK) > Siege.SURFACE;
      if (b.burn > 0) { b.burn -= dt; hurt(G, b, (5 + 0.8 * G.lvl) * (1 + G.form) * 0.6 * dt); if (b.gone) continue; }
      if (ember && G.form > 1 && dist(b, TRUNK) < 130) hurt(G, b, 25 * dt);
      if (b.hold > 0 || run('move', G, b, dt)) continue;
      // slam and breath take turns, each shown by a warning circle before it lands
      if (q.boss) {
        let E = ELEMENTS[b.elem || q.elem]; const last = b.k === 'hunger'; // 3D version only: the last beast changes element and hits as hard as you have grown
        if (b.wind > 0) {
          if ((b.wind -= dt) <= 0) {
            const at = b.aim || b, R = b.aim ? b.aim.r || BOSS.aim : BOSS.reach;
            G.fx.push({ k: 'slam', x: at.x, y: at.y, r: R, t: 0.6, col: b.aim ? E.col : null });
            for (const n of G.nodes.slice(1)) {
              if (!G.nodes.includes(n) || dist(tip(G, n), at) >= R) continue;
              soaked(G, n, () => { if (b.aim) E.breath(G, n); else n.hp -= BOSS.slam * ZONES[G.zone].tough ** 0.5; if (last) n.hp -= nodeMax(G, n) * (b.aim ? 0.25 : 0.4); });
              if (n.hp <= 0) { breakNode(G, n.id); G.events.push(['snap']); }
            }
            if (b.aim && b.aim.trunk) Sim.World.lands(G, b);
            b.turn = (b.turn || 0) + 1; b.slamT = 0; b.aim = null;
          }
          continue;
        }
        const near = G.nodes.filter(n => n.id && dist(tip(G, n), b) < 340);
        if (near.length && (b.slamT = (b.slamT || 0) + dt) >= (last ? 7.5 - b.stage : BOSS.every)) {
          if (last) E = ELEMENTS[b.elem = Sim.World.element(G, b)];
          const t = b.turn % 2 ? near[Math.random() * near.length | 0] : null;
          if (t || near.some(n => dist(tip(G, n), b) < BOSS.reach)) { b.wind = BOSS.warn; b.aim = t && { x: t.x, y: t.y }; if (t) G.events.push(['say', `${q.name} ${E.says}!`]); }
          else b.turn = (b.turn || 0) + 1;
        }
      }
      const home = { x: b.hx, y: b.hy };
      let ally = null; if (!b.under) for (const { who: k } of mates) { const a = G.allies[k]; if (!a.down && dist(a, b) < (k === 'shell' ? 110 : 45)) { ally = a; break; } }
      let goal = ally, node = null;
      if (!goal) {
        const rage = b.angry > 0 && !b.wave;
        // a wave beast only stops for what is in its way (plain wood barely holds it), and otherwise makes for the trunk
        let best = b.wave ? Siege.BLOCK : b.raid || rage ? 1e9 : q.boss ? 320 : 170;
        if (rage && !b.raid) best = 450;
        if (b.under) best = 0;
        for (const t of targets) { const d = dist(t, b); if (d < best && !(b.wave && !Siege.gunOf(t.n) && !Siege.working(t.n) && d > Siege.SLIP)) { best = d; node = t; } }
        if (b.trait === 'chew' && !b.under) { let near = 240; for (const t of targets) { const d = dist(t, b); if (t.n.id && Siege.gunOf(t.n) && d < near) { near = d; node = t; } } }
        if (node && !b.raid && !rage && dist(b, home) > (q.boss ? 420 : 320)) node = null;
        goal = node || (b.wave || b.under ? targets[0] : home);
      }
      const d = dist(b, goal), spits = b.trait === 'spit' && goal !== home && goal !== ally, stop = goal === home && !b.wave ? 30 : spits ? Siege.SPIT : q.r + (node && !node.n.id ? 26 : 8);
      if (d > stop) { const v = q.speed * (b.wave ? 1.2 : 1) * (b.slow > 0 ? 0.5 : 1) * (joined(G, 'rime') && dist(b, TRUNK) < 480 ? 0.75 : 1) * (b.wave && !b.under && Siege.tangled(G, b) ? 0.6 : 1) * (b.angry > 0 && !b.wave ? 1.4 : 1) * dt / d; b.x += (goal.x - b.x) * v; b.y += (goal.y - b.y) * v; }
      else if (ally) ally.hp -= b.dmg * dt;
      else if (b.under && !(node || goal === targets[0])) continue;
      else if (node || b.under) { if (!node) node = targets[0]; run('bite', G, b);
        if (spits && (b.spat = (b.spat || 0) - dt) <= 0) { b.spat = 0.8; G.fx.push({ k: 'spit', x: b.x, y: b.y, x2: node.x, y2: node.y, t: 0.25 }); }
        if (!node.n.id) { G.hp -= b.dmg * dt * soak(G); if (!(G.warned > G.t)) { G.warned = G.t + 12; G.events.push(['say', 'Your trunk is under attack!']); } } else if ((soaked(G, node.n, () => { if (q.boss) ELEMENTS[b.elem || q.elem].touch(G, node.n, dt, b); node.n.hp -= b.dmg * dt * (b.trait === 'chew' ? 3 : b.k === 'hunger' ? 6 : 1); }), node.n.hp <= 0)) { run('broke', G, b); breakNode(G, node.n.id); targets.splice(targets.indexOf(node), 1); G.fx.push({ k: 'pop', x: node.x, y: node.y, t: 0.5 }); G.events.push(['snap']); } }
      else if (b.hp < b.max) b.hp = Math.min(b.max, b.hp + b.max * 0.1 * dt);
    }
    G.beasts = G.beasts.filter(b => !b.gone);

    Siege.step(G, dt, wave);

    // dens keep breeding, and now and then send a hunter after you
    if (!Sim.World.busy(G)) for (const l of G.lairs) { // 3D version only: dens hold their breath during the ending
      if (l.dead || !l.found) continue;
      if ((l.t += dt) > 22) { l.t = 0; if (G.beasts.filter(b => b.hx === l.x && b.hy === l.y).length < 3) { const got = [G.lvl >= 4 && 'chew', G.lvl >= 7 && 'shell', G.lvl >= 10 && 'spit'].filter(Boolean); l.bred = (l.bred || 0) + 1; guard(G, l.k, l, l.bred % 2 ? got[(l.bred >> 1) % got.length] : undefined); } }
    }
    if (!Siege.active(G) && !Sim.World.busy(G) && (G.raidT -= dt) <= 0) {
      G.raidT = 40;
      const live = G.lairs.filter(l => l.found && !l.dead).sort((a, b) => dist(a, TRUNK) - dist(b, TRUNK))[0];
      if (live) { for (let i = 0; i < 2 + Math.floor(G.t / 300); i++) { guard(G, live.k, live); G.beasts[G.beasts.length - 1].raid = true; } G.events.push(['say', 'Hunters leave a den and come for you.']); }
    }

    for (const f of G.fx) f.t -= dt;
    G.fx = G.fx.filter(f => f.t > 0);
    if (G.hp <= 0) Sim.World.busy(G) ? Sim.World.fellBack(G) : Sim.Threats.here(G) ? Sim.Threats.lost(G) : fall(G); // 3D version only: the ending and threats (threats.js) cost less than a fall
  }
  function fall(G) {
    run('fall', G);
    G.falls++; G.hp = maxHp(G);
    for (const r in G.res) G.res[r] -= Math.floor(G.res[r] * 0.25);
    G.nodes = [G.nodes[0]]; G.sap = sapMax(G);
    Siege.broken(G);
    G.beasts.forEach(b => { b.raid = false; b.x = b.hx; b.y = b.hy; b.hp = b.max; });
    G.events.push(['fell']);
  }

  const reach = (G, n) => thornRange(G, n.id) + (Siege.GUNS[n.job]?.range ?? Siege.gunOf(n)?.range ?? 0); // 3D version only: how far a tower or your trunk strikes, to draw it
  const flowOf = d => (d.tapped ? 0.9 : 0); // 3D version only: what one spring gives a second; wells in the Parched Basin differ (basin.js)
  return { reveal, STORIES, flowOf, thornDamage, vigor, own, force, joined, grown3, reach, Siege, setJob, hooks, guard, gain, hurt, W, H, CELL, TRUNK, TYPES, GATES, EVOLVE_COST, CHANGE_COST, BOON_MAX, boon, canAfford, evolve, changeType, takeBoon, evolveDue, evolveReady, nodeMax, team, ZONES, CHOICES, NEEDED, stateOf, wonIn, taken, opened, HOMES, HOME_COST, SHAPES, PAIR, upgrade, travel, conquered, homeStrength, build, settle, BEASTS, RES, SKILLS, ALLIES, TREE_PATHS, TREE_STEPS, ALLY_STEPS, POWERS, dist, fresh, step, sprout, tip, cast, learn, feedAlly, feedTree, powers, aims, radius, cooldown, maxHp, nodeHp, segMax, sapMax, sapRate, cost, thornRange, xpNeed, pierce, BOSS, ELEMENTS, isSeen, allyStage, allyName, allyMax, allySlots, learnable, allLearned, canBuild };
})();
if (typeof module !== 'undefined') module.exports = Sim;
