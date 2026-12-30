// The place itself: ground, grass, wood, treasures, your tree and its branches.
import * as THREE from 'three';
import { U, COMMON, paint, SWAY, STRETCH, lift, S, wx, wz, ground, sky, settle, COLS, ROWS, HALF } from './look.js';
import { PLACES } from './places.js';
import { Ending } from './ending.js';
import { plan, landed, bend, grip, tint, drink, REACHES, SWALLOW, GLOW } from './landing.js';
import { Geo, V, curve, rand, reseed, heroTree, forestTree, old } from './shapes.js';
import { LITTER } from './growth.js';
import { GROUND } from './wilds.js';
import { SOIL as DRY, skyline, underfoot as roots, well, water } from './basin.js';
import { SOIL as SALT, skyline as stacks, underfoot as snail, makeSea, moveSea } from './shore.js';
import { SOIL as DEEP, skyline as cavern, underfoot as caps, lantern, flame } from './under.js';

const LIGHT = { none: [0.1, 0.95, 1], ember: [1, 0.5, 0.12], tide: [0.12, 0.6, 1.15] };
const flora = () => paint({ world: SWAY, leafy: true, vlit: true, side: THREE.DoubleSide, surf: 'rimK=.35;' });
export const solid = paint({ near: false, world: SWAY, surf: 'alb*=.8+.45*noise(vO.xz*5.+vO.y*4.); em*=.75+.25*sin(uT*2.+vW.x+vW.z);', side: THREE.DoubleSide });
const at = (o, x, z, y = 0) => { o.position.set(x, ground(x, z) + y, z); return o; };

// What the soil of each place adds on top of its colours: wind-packed snow, standing water, or slate split by old lightning.
const SOIL = {
  basin: DRY,
  shore: SALT,
  under: DEEP,
  glimmer: LITTER,
  rime: `float drift=smoothstep(.42,.6,fbm(vW.xz*vec2(.1,.24)+3.)); alb=mix(alb,vec3(.27,.4,.54),drift*.75); em+=vec3(.5,.8,1.)*step(.986,hash(floor(vW.xz*7.)))*(.5+.5*sin(uT*1.7+hash(floor(vW.xz*7.))*900.))*.5*drift;
    float ice=smoothstep(.6,.66,noise(vW.xz*.1+21.)); float crack=smoothstep(.05,.0,abs(noise(vW.xz*.55)-.5)); alb=mix(alb,vec3(.03,.1,.19)+crack*vec3(.05,.1,.14),ice); rimK=ice*1.5; ${GROUND.rime}`,
  mire: `float wet=pool(vW.xz); vec3 toCam=normalize(cameraPosition-vW); float rip=noise(vW.xz*1.3+vec2(uT*.25,-uT*.18))*.6+noise(vW.xz*3.1-uT*.3)*.4; float skim=pow(1.-max(toCam.y,0.),2.5);
    alb=mix(alb,vec3(.008,.03,.026),wet); em+=wet*(uMist[1]*(.12+.75*skim)*(.55+.6*rip)+uTreeCol*.1*smoothstep(.62,.74,rip)*uTree.w/(1.+dot(vW.xz,vW.xz)*.01)); n=normalize(mix(n,vec3((rip-.5)*.5,1.,(rip-.5)*.4),wet));
    float edge=wet*(1.-wet)*4.; alb+=edge*vec3(.05,.1,.03); ${GROUND.mire}`,
  crag: `float slab=noise(floor(vW.xz*.42+noise(vW.xz*.3)*2.)*1.7); alb*=.6+.75*slab; float seam=smoothstep(.045,.0,abs(noise(vW.xz*.3+noise(vW.xz*.9)*.7)-.5)); alb*=1.-seam*.7; float vein=smoothstep(.028,.0,abs(noise(vW.xz*.11+noise(vW.xz*.7)*.35+31.)-.5));
    em+=vec3(1.,.62,.2)*vein*(.05+.16*pow(.5+.5*sin(uT*.9+vW.x*.12+vW.z*.09),6.)+uFlash*.5); ${GROUND.crag}`
};

// where the mire stands in water: the same sum as pool() in look.js, 0 dry to 1 wet
const fract = v => v - Math.floor(v), ease = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const HASH = (x, z) => { const a = fract(x * 123.34), b = fract(z * 456.21), d = a * (a + 45.32) + b * (b + 45.32); return fract((a + d) * (b + d)); };
const pool = (x, z) => { const px = x * 0.085 + 3.7, pz = z * 0.085 + 3.7, ix = Math.floor(px), iz = Math.floor(pz), f = v => v * v * (3 - 2 * v), u = f(px - ix), v = f(pz - iz), lerp = (a, b, t) => a + (b - a) * t; return ease(0.5, 0.56, lerp(lerp(HASH(ix, iz), HASH(ix + 1, iz), u), lerp(HASH(ix, iz + 1), HASH(ix + 1, iz + 1), u), v)) * ease(5, 9, Math.hypot(x, z)); };

// How tall your tree stands in each shape, and how much each level adds. The wood around it is 4 to 15 tall.
const HIGH = [[5, 1.1], [13, 1.2], [24, 1.6], [41, 4]];

export class World {
  constructor(scene, q, G) { this.G = G; this.scene = scene; this.branches = new Map(); this.things = new Map(); this.claims = new Map(); this.leafMat = flora(); this.ways = new Map(); this.surge = 0; this.preview = null; this.home = false; this.ending = new Ending(this); scene.add(this.sky = sky()); this.build(q); }

  // everything that depends on the quality level
  build(q) {
    this.fixed && this.scene.remove(this.fixed); this.fixed?.traverse(o => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material && o.material !== solid && o.material !== this.leafMat) o.material.dispose(); });
    const zone = this.G.zone, L = PLACES[zone], T = L.grass; settle(zone);
    const F = this.fixed = new THREE.Group(); this.scene.add(F); this.q = q;

    const gm = new THREE.PlaneGeometry(360, 360, q.ground, q.ground).rotateX(-Math.PI / 2), n = gm.attributes.position.count;
    for (let i = 0, p = gm.attributes.position; i < n; i++) p.setY(i, ground(p.getX(i), p.getZ(i)));
    gm.computeVertexNormals(); gm.setAttribute('aC', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); gm.setAttribute('aG', new THREE.BufferAttribute(new Float32Array(n), 1)); gm.setAttribute('aW', new THREE.BufferAttribute(new Float32Array(n * 4), 4));
    F.add(new THREE.Mesh(gm, paint({ near: false, surf: `float a=fbm(vW.xz*.22), b=noise(vW.xz*1.9);
      alb=mix(vec3(${L.soil[0]}),vec3(${L.soil[1]}),a+b*.3-.1); alb=mix(alb,vec3(${L.soil[2]}),smoothstep(.5,.72,fbm(vW.xz*.13+7.)));
      alb*=.75+.5*b; rimK=0.; ${SOIL[zone]} alb*=mix(.35,1.,smoothstep(.6,3.6,length(vW.xz)));` })));

    // grass: one patch that follows you, each blade finding its own place in the world
    const blade = new THREE.InstancedBufferGeometry(), cb = T.foot, ct = T.tip, wide = zone === 'glimmer' ? '.09' : '.12', blades = Math.round(q.grass * T.many);
    blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.32, 0.55, 0, 0.32, 0.55, 0, 0, 1, 0], 3)); blade.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(5).fill([0, 1, 0]).flat(), 3));
    blade.setAttribute('aC', new THREE.Float32BufferAttribute([...cb, ...cb, ...cb.map((v, i) => (v + ct[i]) / 2), ...cb.map((v, i) => (v + ct[i]) / 2), ...ct], 3)); blade.setAttribute('aG', new THREE.Float32BufferAttribute(new Array(5).fill(0), 1)); blade.setAttribute('aW', new THREE.Float32BufferAttribute(new Array(20).fill(0), 4));
    blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]); blade.instanceCount = blades;
    const io = new Float32Array(blades * 4); for (let i = 0; i < io.length; i++) io[i] = Math.random(); blade.setAttribute('iO', new THREE.InstancedBufferAttribute(io, 4));
    const grass = new THREE.Mesh(blade, paint({ vlit: true, leafy: true, near: false, side: THREE.DoubleSide, vhead: `attribute vec4 iO; const float TILE=${q.tile.toFixed(1)};`, surf: 'rimK=0.;', world: `
      vec2 c=mod(iO.xy*TILE-uFocus.xz,TILE)-TILE*.5+uFocus.xz; float far=length(c-uFocus.xz)/(TILE*.5);
      float tall=(.35+iO.w*.55)*(.55+.9*noise(c*.35))${zone === 'glimmer' ? '*(.35+.95*smoothstep(.38,.6,noise(c*.14+2.)))' : ''}*smoothstep(1.,.75,far)*smoothstep(1.3,3.4,length(c))*${T.tall.toFixed(2)}${zone === 'mire' ? '*(1.-pool(c)*.97)' : zone === 'shore' ? '*smoothstep(-.14,.12,ground(c)/uHill)' : ''};
      float a=iO.z*6.283; vec2 dir=vec2(cos(a),sin(a)); float gust=noise(c*.16+vec2(uT*.55,uT*.2))-.35;
      vec2 bend=(vec2(.55,.25)*gust+dir.yx*.3+vec2(sin(uT*2.2+iO.x*40.))*.05)*position.y*position.y*tall;
      w=vec4(c.x+dir.x*position.x*${wide}+bend.x,ground(c)+position.y*tall-.03,c.y+dir.y*position.x*${wide}+bend.y,1.);
      N=normalize(vec3(dir.y*.35,1.,-dir.x*.35)); vC*=.65+.7*iO.w; vC=mix(vC,vC.zxy*1.3,smoothstep(.5,.72,noise(c*.13+7.))*${T.patch.toFixed(2)});` }));
    grass.frustumCulled = false; F.add(grass);

    // the wood: thin inside the zone, thick around it
    reseed(77); const spots = [], P = [...this.G.deposits, ...this.G.lairs, ...this.G.finds].map(o => [wx(o.x), wz(o.y)]), R = HALF - 1;
    const clear = (x, z, d) => Math.hypot(x, z) > 13 && !P.some(([a, b]) => Math.hypot(a - x, b - z) < d);
    for (let i = 0; i < 4000 && spots.length < q.inner; i++) { const x = rand(-R, R), z = rand(-R, R); if (Math.hypot(x, z) < R && clear(x, z, 4.5) && !spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 6)) spots.push([x, z, rand(0.55, 0.95)]); }
    for (let i = 0; i < 6000 && spots.length < q.inner + q.outer; i++) { const a = rand(0, 6.283), r = rand(R + 1, R + 46), x = Math.cos(a) * r, z = Math.sin(a) * r; if ( !spots.some(s => Math.hypot(s[0] - x, s[1] - z) < 5)) spots.push([x, z, rand(1, 2.1)]); }
    this.trees = []; const m = new THREE.Matrix4(), e = new THREE.Euler(), qt = new THREE.Quaternion();
    for (let k = 0; k < 3; k++) {
      const wall = forestTree(k, q.leaf, zone, true), near = q.rich ? forestTree(k, q.leaf, zone) : wall; // full trees inside the zone, light ones in the wall around it
      // nine patches, so the ones behind you cost nothing
      for (let c = 0; c < 18; c++) { const cell = v => Math.max(0, Math.min(2, Math.floor((v + 40) / 80 + 0.5))), mine = spots.filter(([x, z], i) => i % 3 === k && cell(x) * 3 + cell(z) + (i < q.inner ? 9 : 0) === c), shape = c > 8 ? near : wall; if (!mine.length) continue; const mesh = new THREE.InstancedMesh(shape, this.leafMat, mine.length);
      mine.forEach(([x, z, s], i) => { m.compose(V(x, ground(x, z), z), qt.setFromEuler(e.set(0, rand(0, 6), 0)), V(s, s * rand(0.85, 1.2), s)); mesh.setMatrixAt(i, m); });
      mesh.computeBoundingSphere(); F.add(mesh); this.trees.push({ mesh, mine }); }
    }
    // glowing caps and stones underfoot
    const cap = underfoot(zone);
    const rock = new Geo().ball(V(0, 0.1, 0), [0.7, 0.5, 0.6], { seg: 8, col: L.rock[0], col2: L.rock[1], bump: 0.16 });
    for (const [g, count, a, b, fixedMat] of [[cap, q.caps, 0.6, 1.5, solid], [rock, 140, 0.4, 1.7, solid]]) {
      const mesh = new THREE.InstancedMesh(g.build(), fixedMat, count); let i = 0, cx = 0, cz = 0;
      while (i < count) { if (i % 5 === 0) { cx = rand(-R, R); cz = rand(-R, R); } const x = cx + rand(-1.3, 1.3), z = cz + rand(-1.3, 1.3); if (!clear(cx, cz, 6.5)) { cx = rand(-R, R); cz = rand(-R, R); continue; } const s = rand(a, b); m.compose(V(x, ground(x, z), z), qt.setFromEuler(e.set(rand(-0.2, 0.2), rand(0, 6), rand(-0.2, 0.2))), V(s, s, s)); mesh.setMatrixAt(i++, m); }
      mesh.frustumCulled = false; F.add(mesh);
    }
    // fern, fallen logs, mossy stones and mushrooms, in patches well away from anything to gather
    { Geo.lite = !q.rich; const lying = old().floor(zone); Geo.lite = false; for (const [g, count, a, b, where] of lying) {
      const many = Math.round(count * q.caps / 160), mesh = new THREE.InstancedMesh(g.build(), g.fixed[0] ? this.leafMat : solid, many), mine = []; let cx = 0, cz = 0, tries = 0;
      while (mine.length < many) { if (mine.length % 6 === 0) { cx = rand(-R, R); cz = rand(-R, R); } if (!clear(cx, cz, 7)) { cx = rand(-R, R); cz = rand(-R, R); continue; } const x = cx + rand(-3, 3), z = cz + rand(-3, 3), s = rand(a, b); if (where && tries++ < 9000) { const w = pool(x, z); if (where === 'wet' ? w < 0.9 : where === 'dry' ? w > 0.1 : w < 0.05 || w > 0.95) { if (mine.length % 6 === 0 || tries % 5 === 0) { cx = rand(-R, R); cz = rand(-R, R); } continue; } } m.compose(V(x, ground(x, z) - 0.03, z), qt.setFromEuler(e.set(0, rand(0, 6), 0)), V(s, s, s)); mesh.setMatrixAt(mine.length, m); mine.push([x, z, s]); }
      mesh.frustumCulled = false; F.add(mesh); this.trees.push({ mesh, mine }); } }
    // far hills and drifting islands
    const far = new Geo(); reseed(31);
    for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, r = rand(150, 235), h = rand(14, 40); far.ball(V(Math.cos(a) * r, -6, Math.sin(a) * r), [rand(35, 60), zone === 'mire' ? h * 0.5 : h, rand(30, 50)], { seg: 14, col: L.far[0], bump: 0.14 });
      const x = Math.cos(a + 0.14) * r, z = Math.sin(a + 0.14) * r; // peaks of ice, drowned giants, or leaning horns of rock
      if (zone === 'rime') far.tube([V(x, -8, z), V(x + rand(-4, 4), h * 1.2, z), V(x + rand(-8, 8), h * 2.3, z)], [rand(20, 32), 11, 0.3], { seg: 6, col: L.far[0], col2: L.far[2], bump: 0.12 });
      if (zone === 'shore') stacks(far, x, z, h, i, L, { curve, rand });
      if (zone === 'basin') skyline(far, x, z, h, i, L, { curve, rand }); if (zone === 'under') cavern(far, x, z, h, i, L, { curve, rand });
      if (zone === 'crag') { const t = rand(-22, 22); far.tube(curve([V(x, -8, z), V(x + t * 0.2, h, z), V(x + t, h * 2.6, z)], 6), [rand(12, 20), 9, 0.4], { seg: 6, col: L.far[0], col2: L.far[1], bump: 0.2 }); }
      if (zone === 'mire') { far.tube(curve([V(x, -4, z), V(x + 3, h * 1.1, z), V(x - 2, h * 2, z)], 7), u => 7 * (1 - 0.55 * u) + 9 * (1 - u) ** 6, { seg: 8, col: L.far[0], col2: L.far[1], ridge: 0.15 }); far.ball(V(x, h * 2.1, z), [rand(20, 34), rand(5, 8), rand(20, 30)], { seg: 10, col: L.far[2], bump: 0.2 }); for (let j = 0; j < 4; j++) { const b = j * 1.6 + i, X = x + Math.cos(b) * 17, Z = z + Math.sin(b) * 17; far.tube([V(X, h * 2, Z), V(X, h * 2 - rand(14, 24), Z)], [1.1, 0.1], { seg: 4, col: L.far[1] }); } } }
    if (zone !== 'mire' && zone !== 'basin' && zone !== 'under' && zone !== 'shore') for (const [x, y, z, s] of [[-105, 34, -150, 1.4], [70, 44, -190, 1.8], [120, 26, -110, 1], [-60, 52, -215, 1.2], [-140, 40, -60, 1.1], [90, 40, 170, 1.5], [-110, 30, 140, 1.3], [165, 48, 40, 1.2]]) {
      far.ball(V(x, y, z), [15 * s, 2.2 * s, 10 * s], { seg: 12, col: L.far[1], bump: 0.15 }); far.tube([V(x, y, z), V(x + s, y - 5 * s, z), V(x - s, y - 13 * s, z)], [12 * s, 7 * s, 0.3], { seg: 9, col: L.far[1], bump: 0.2 });
      for (let i = 0; i < 6; i++) { const p = V(x + rand(-9, 9) * s, y + 4 * s, z + rand(-4, 4) * s); far.ball(p, rand(1.4, 2.8) * s, { seg: 7, col: L.far[2], bump: 0.2 }); }
      far.tube([V(x + 4 * s, y - 1, z + 8 * s), V(x + 4 * s, y - 32 * s, z + 8 * s)], [0.5 * s, 0.9 * s], { seg: 5, col: L.far[3], glow: 0.22 });
    }
    const hills = new THREE.Mesh(far.build(), solid); hills.frustumCulled = false; F.add(hills);
    this.sea = zone === 'shore' ? makeSea({ U, COMMON }) : null; if (this.sea) F.add(this.sea);

    // banks of mist where your branches have not reached
    const mg = new THREE.InstancedBufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0], 3)); mg.setIndex([0, 1, 2, 1, 3, 2]);
    mg.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(q.mist * 3), 3)); mg.instanceCount = 0; this.mist = mg; this.mistCount = -1;
    const mist = new THREE.Mesh(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U,
      vertexShader: `attribute vec3 iP; uniform float uT; varying vec2 vQ; varying vec3 vP; void main(){ vQ=position.xy; vP=iP; vec4 v=viewMatrix*vec4(iP.x+sin(uT*.2+iP.z)*.8,1.1,iP.z,1.); v.xy+=position.xy*vec2(5.2,2.5); gl_Position=projectionMatrix*v; }`,
      fragmentShader: `varying vec2 vQ; varying vec3 vP; uniform float uT; uniform sampler2D uSeen; uniform vec3 uFog[2];
        void main(){ float r=length(vQ); float n=sin(vQ.x*4.+uT*.4+vP.x)*sin(vQ.y*5.-uT*.3+vP.z)*.12; float a=smoothstep(1.,.1,r+n)*.34*(1.-texture2D(uSeen,vP.xz/${(2 * HALF).toFixed(1)}+.5).r);
        gl_FragColor=vec4(mix(uFog[0],uFog[1],vQ.y*.5+.5),a); }` }));
    mist.frustumCulled = false; mist.renderOrder = 5; F.add(mist);
    this.treeKey = null;
  }

  mistEdge(G) {
    if (G.seenCount === this.mistCount) return; this.mistCount = G.seenCount; let n = 0; const p = this.mist.attributes.iP;
    const s = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS && G.seen[y * COLS + x];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS && n < this.q.mist; x++) if (!s(x, y) && (s(x + 1, y) || s(x - 1, y) || s(x, y + 1) || s(x, y - 1))) p.setXYZ(n++, -HALF + x * 3 + 1.5, 0, -HALF + y * 3 + 1.5);
    this.mist.instanceCount = n; p.needsUpdate = true;
  }

  // ---------- your tree ----------
  // the shape on show: your own, or one you are thinking of taking
  shape(G) { return this.preview || G; }
  hero(G, t, dt) {
    const { type, stage } = this.shape(G), W = stage === 3 && (G.zone === 'glimmer' || this.home) && G.world, key = `${type}${stage}${W ? W.trees.join('') : ''}`, vast = !!W && !!this.tree && !this.preview;
    if (key !== this.treeKey) {
      const first = !this.tree; if (this.tree) { this.scene.remove(this.tree); this.tree.traverse(o => o.geometry?.dispose()); }
      const h = heroTree(type, stage, this.q.crown, W ? W.trees : null), g = this.tree = new THREE.Group(); this.treeKey = key;
      const bark = paint({ near: false, head: 'uniform vec4 uUp; uniform vec4 uPeek[4];', pre: STRETCH, surf: `if(dither()<uGhost||uFade>.01&&dither()>smoothstep(4.,10.+uUp.x*1.6,dist)) discard;
        if(uFade>.01&&vO.y>4.4&&dither()<min(.9,uUp.x*.15)*smoothstep(4.4,5.4,vO.y)*smoothstep(190.,120.,cameraPosition.y*dist/max(cameraPosition.y-vW.y,.001))) discard; // and the boughs, like the leaves
        // a window through the trunk onto each beast behind it
        for(int i=0;i<4;i++) if(uPeek[i].w>.01){ vec3 to=uPeek[i].xyz-cameraPosition, r=(vW-cameraPosition)/dist; if(dot(r,to)>dist&&dither()<uPeek[i].w*smoothstep(3.4,1.7,length(cross(r,to)))) discard; }
        float a=atan(vO.x,vO.z), h=vO.y, k=1.+uUp.x*.2, s=fbm(vec2(a*2.6*(.6+.4*k)+h*.75,h*.55*k+3.)), r2=noise(vec2(a*11.+h*2.4,h*.9*k)); // the pattern gets finer as the trunk stretches
        alb*=.55+.8*r2; float up=smoothstep(-.2,.9,h)*smoothstep(6.2,3.2,h);
        float slit=smoothstep(.5,.58,s)*smoothstep(.35,.62,r2)*up; em+=uTreeCol*slit*(1.25+.35*sin(uT*1.4+h*1.5));
        em+=uTreeCol*.22*up*smoothstep(.4,.55,s);` });
      g.add(new THREE.Mesh(h.wood, bark));
      g.add(new THREE.Mesh(h.crown, paint({ head: 'uniform vec4 uUp;', pre: STRETCH, world: SWAY, leafy: true, vlit: true, near: false, side: THREE.DoubleSide, surf: `
        // while you play, leaves thin out wherever they would hide the ground, and close to the eye. Against the sky they stay
        vec3 ray=vW-cameraPosition; float hides=smoothstep(190.,120.,cameraPosition.y/max(-ray.y/dist,.001)), close=smoothstep(16.,8.,dist);
        if((vA.y<.01?dither()<hides*step(.01,uFade):vA.y<uFade*(1.02+uUp.x*.018)*max(hides,close))||dither()<uGhost*hides||uFade>.01&&dither()<close) discard; em+=vC*.16; rimK=.7;
        if(vA.y<.01){ float z=1.+uUp.y*.8, q=noise((vO.xz*5.5+vO.y*4.)*z)*.6+noise((vO.zy*11.+vO.x*7.)*z)*.4; alb=mix(alb*.7,vec3(.5,.03,.16),smoothstep(.5,.68,q)); em+=vec3(.2,.01,.06)*smoothstep(.55,.72,q); }` })));
      if (h.heart) { const b = this.heart = new THREE.Mesh(new Geo().ball(V(0, 0, 0), type === 'spire' ? 0.5 : 0.28, { seg: 14, col: '#d8ffff', glow: 1.6 }).build(), solid); b.userData.y = h.heart.y; g.add(b); } else this.heart = null;
      g.traverse(o => { o.frustumCulled = false; }); this.high = first ? null : this.preview ? this.high * 0.86 : vast ? this.high * 0.8 : this.high * 0.4; this.scene.add(g);
    }
    // a sprout in a new zone starts small, whatever it has become; your first tree back home keeps its size and gains with each zone taken
    const first = G.zone === 'glimmer' || this.home, lvl = first ? Sim.stateOf(G, 'glimmer')?.lvl || G.lvl : G.lvl, step = first ? stage : Math.min(stage, Sim.GATES.filter(l => l <= lvl).length); let size = HIGH[step][0] + HIGH[step][1] * Math.max(0, lvl - [1, ...Sim.GATES][step]) + (first ? 1.5 * Sim.taken(G) : 0);
    if (W) size = 46 + 13 * W.trees.length + (W.won ? 14 : 0) + 0.5 * Math.max(0, lvl - 18);
    this.high = this.high == null ? size : this.high + (size - this.high) * Math.min(1, dt * (W ? 0.9 : 1.8));
    // grown: how wide it stands on the ground. The rest of its height comes from the trunk and the crown
    const big = Math.max(0, (this.high - 5) / 40), over = Math.max(0, this.high / (this.grown = Math.min(2.35, 0.55 + 1.35 * big ** 0.72)) - 9.9); U.uUp.value.set(over * 0.45, over * (W ? 0.088 : 0.1), over * 0.02, U.uUp.value.w + ((W && this.afar ? 2.1 : 0) - U.uUp.value.w) * Math.min(1, dt * 2.5));
    this.tree.scale.setScalar(this.grown); at(this.tree, 0, 0); if (this.heart) this.heart.position.y = lift(this.heart.userData.y);
    U.uTree.value.set(0, ground(0, 0) + 3.2 * this.grown, 0, (1.05 + 0.1 * Math.sin(t * 1.4)) * (0.75 + 0.25 * this.grown) * (1 + 2.5 * this.surge)); this.surge = Math.max(0, this.surge - dt * 0.45);
    // fire or water in your wood shows in the light it gives
    const col = LIGHT[G.path] || LIGHT.none, k = Math.min(1, dt * 1.5), c = U.uTreeCol.value, far = G.path ? 0.45 + 0.275 * G.form : 1; ['x', 'y', 'z'].forEach((a, i) => { c[a] += (LIGHT.none[i] + (col[i] - LIGHT.none[i]) * far - c[a]) * k; });
  }

  // ---------- branches and what grows on them ----------
  branch(G, n, dt) {
    let b = this.branches.get(n.id); const a = G.nodes.find(m => m.id === n.p), way = this.ways.get(n.id), land = way?.land;
    if (b && way && b.key !== way.key) { this.fell(b); this.branches.delete(n.id); b = null; } // its way changed, so draw it again
    if (!b) {
      b = { g: new THREE.Group(), pop: 0, job: '', key: way?.key }; this.branches.set(n.id, b); this.scene.add(b.g);
      if (a) {
        reseed(n.id * 97 + 3); const A = way.from.clone(), B = way.to.clone(), full = land?.first ? REACHES : 1, d = B.clone().sub(A), L = d.length(); d.normalize(); const side = V(-d.z, 0, d.x), pts = [], k = way.avoid.length ? Math.max(7, Math.ceil(L / 1.1)) : 7; b.len = L;
        if (!a.id) A.addScaledVector(d, 0.7);
        for (let i = 0; i <= k; i++) { const u = i / k, p = A.clone().lerp(B, u).addScaledVector(side, i && i < k ? rand(-0.45, 0.45) : 0); pts.push(p); }
        bend(pts, A, B, way.avoid); pts.forEach((p, i) => { p.y = ground(p.x, p.z) + 0.16 + (i && i < k ? rand(-0.12, 0.42) : 0.1) + (a.id ? 0 : 0.7 * (1 - i / k) ** 3); });
        const g = new Geo(), line = curve(pts, 26), r = a.id ? 0.27 : 0.4;
        g.tube(line, u => r * (1 - 0.42 * u), { seg: 9, col: '#33233f', col2: '#4a2a48', ridge: 0.16, twist: L * 1.5, bump: 0.08, w: u => [0, u * full, 0, 0] });
        if (land?.first) { grip(g, land, line[line.length - 1]); b.on = land.d; }
        for (let i = 3; i < 25; i += 3) { const p = line[i], s = i % 2 ? 1 : -1, u = i / 26, q = p.clone().addScaledVector(side, s * rand(0.5, 1.1)).addScaledVector(d, rand(0.2, 0.6)); q.y += rand(0.2, 0.9); g.tube(curve([p, p.clone().lerp(q, 0.5).add(V(0, 0.18, 0)), q], 4), [0.1, 0.05, 0.015], { seg: 5, col: '#4a2a48', w: [0, u * full, 0, 0] }); }
        const res = tint(land?.k);
        b.mat = paint({ near: false, pre: SWALLOW, world: SWAY, side: THREE.DoubleSide, head: 'uniform float uG,uLen; uniform vec4 uAil,uDrink;', uniforms: { uG: { value: 0 }, uLen: { value: L / full }, uDrink: { value: new THREE.Vector4(res.r, res.g, res.b, 0) }, uAil: { value: new THREE.Vector4() } }, surf: `
          if(vA.y>uG) discard; float s=vA.y*uLen; float v=smoothstep(.13,.02,abs(noise(vec2(s*1.1,vO.y*4.+vO.x*1.5+vO.z*1.5))-.5));
          float pulse=exp(-fract(s*.09-uT*.35)*5.); vec3 sapc=mix(uTreeCol,vec3(.7,.9,1.),uAil.y);
          if(vA.x<.1&&vA.z<.5) em+=sapc*v*(.35+1.9*pulse)*(1.-uAil.w*.7); em+=uTreeCol*2.*smoothstep(uG-.07,uG,vA.y)*step(uG,.999);
          em+=vec3(1.4,.35,.05)*uAil.x*noise(vec2(s*3.,uT*5.+vO.y*3.)); alb=mix(alb,vec3(.5,.75,.95),uAil.y*.7); em+=vec3(.9,.06,.05)*uAil.z;
          ${GLOW}` });
        const mesh = new THREE.Mesh(g.build(), b.mat); mesh.castShadow = false; b.g.add(mesh); this.clearWood(n, a);
      }
      b.top = at(new THREE.Group(), land ? land.at.x : wx(n.x), land ? land.at.z : wz(n.y)); b.g.add(b.top); b.hp = n.hp;
    }
    if (b.mat) { const u = b.mat.uniforms; u.uG.value = n.g >= 1 ? 1.01 : n.g; b.hurt = Math.max(0, (b.hurt || 0) - dt * 3); if (n.hp < b.hp - 0.01) b.hurt = 1; b.hp = n.hp; u.uAil.value.set(n.burn > 0 ? 1 : 0, n.ice > 0 ? 1 : 0, b.hurt * 0.6, n.cold ? 1 : 0); if (b.on) u.uDrink.value.w += (drink(b.on) - u.uDrink.value.w) * Math.min(1, dt * 2); }
    const job = n.g < 1 ? '' : n.post ? 'post' : n.job || 'bud';
    if (job !== b.job) { b.job = job; b.top.clear(); b.pop = 0; if (job) { const m = new THREE.Mesh(tower(job, land), solid); m.rotation.y = land && job === 'thorn' ? -land.seat : n.id * 2.1; b.top.add(m); if (job !== 'bud' && job !== 'post') b.top.add(new THREE.Mesh(tower('collar'), solid)); } }
    b.pop = Math.min(1, b.pop + dt * 2.2); const e = 1 + 1.9 * (b.pop - 1) ** 3 + 0.9 * (b.pop - 1) ** 2; b.top.scale.setScalar(Math.max(0.01, e) * (n.off || n.wet && n.job && n.job !== 'watch' ? 0.7 : 1));
  }
  fell(b) { this.scene.remove(b.g); if (b.mat) { b.g.children[0].geometry.dispose(); b.mat.dispose(); } }
  // trees make way for your branches
  clearWood(n, a) {
    const m = new THREE.Matrix4(), ax = wx(a.x), az = wz(a.y), dx = wx(n.x) - ax, dz = wz(n.y) - az, L = dx * dx + dz * dz || 1;
    for (const { mesh, mine } of this.trees) { mine.forEach(([x, z], i) => { const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)); if (Math.hypot(x - ax - dx * u, z - az - dz * u) < 2.6) { mesh.getMatrixAt(i, m); m.scale(V(0.001, 0.001, 0.001)); mesh.setMatrixAt(i, m); mine[i] = [999, 999, 0]; } }); mesh.instanceMatrix.needsUpdate = true; }
  }

  // another valley: nothing of the old one stays
  reset(G) { this.G = G; this.ending.clear(); this.wood = null; for (const m of [...this.things.values(), ...this.claims.values()]) this.scene.remove(m); this.things.clear(); this.claims.clear(); for (const b of this.branches.values()) this.fell(b); this.branches.clear(); this.mistCount = -1; this.build(this.q); }

  // ---------- deposits, dens and finds ----------
  thing(o, scale, on) {
    let m = this.things.get(o); if (!on) { if (m) m.visible = false; return; }
    if (!m) { const dry = o.k === 'sap' && Sim.ZONES[this.G.zone].wells; m = at(new THREE.Mesh(dry ? once('well', () => { const g = new Geo(); reseed(217); return well(g, rand); }) : treasure(o), solid), wx(o.x), wz(o.y)); if (dry) m.add(new THREE.Mesh(once('water', () => water(new Geo())), solid)); if (o.k === 'lamp') { const f = new THREE.Mesh(once('flame', () => flame(new Geo(), curve)), solid); f.position.set(0.62, 2.18, 0); f.scale.setScalar(0.3); m.add(f); } m.rotation.y = (o.x * 7 + o.y) % 6; m.scale.setScalar(0.01); this.things.set(o, m); this.scene.add(m); }
    m.visible = true; m.scale.setScalar(m.scale.x + (scale - m.scale.x) * 0.08);
    // the water in a well sinks as you drink, and is gone while it rests
    const w = m.children[0]; if (w && o.k === 'lamp') { w.scale.setScalar(w.scale.x + ((Sim.Under.awake(o) ? 1 : 0.3) - w.scale.x) * 0.06); w.position.y = 2.45 - 0.29 * w.scale.x; } else if (w) { const u = o.dry ? 0.04 + 0.2 * (o.water || 0) / 100 : 0.3 + 0.7 * (o.water ?? 100) / 100, s = w.scale.x + (u ** 0.6 - w.scale.x) * 0.05; w.scale.set(s, 1, s); w.position.y = 0.02 + 0.34 * s * s; }
  }

  // small roots close around a deposit in reach, and let go if you lose that branch. One a root ends on has the big ring instead (landing.js)
  claim(d) {
    let m = this.claims.get(d); const p = this.things.get(d), on = d.near && !landed(d); if (!on && !m || !p) return;
    if (!m) { m = new THREE.Mesh(once('claim', claimed), solid); m.scale.setScalar(0.01); m.rotation.y = d.x % 6; this.claims.set(d, m); this.scene.add(m); }
    const s = m.scale.x + ((on ? 1 : 0) - m.scale.x) * 0.08; m.visible = s > 0.03; m.scale.setScalar(Math.max(0.01, s)); m.position.copy(p.position);
  }

  sync(G, t, dt) {
    this.hero(G, t, dt); this.ending.sync(G, t, dt); this.mistEdge(G); if (this.sea) moveSea(this.sea, G, dt);
    const live = new Set(G.nodes.map(n => n.id));
    for (const [id, b] of this.branches) if (!live.has(id)) { this.fell(b); this.branches.delete(id); }
    const wood = G.nodes.map(n => n.id).join() + '/' + G.deposits.length; if (wood !== this.wood) { this.wood = wood; this.ways = plan(G); }
    for (const n of G.nodes) if (n.id) this.branch(G, n, dt);
    for (const d of G.deposits) { this.thing(d, d.k === 'sap' ? 1.15 : d.k === 'lamp' ? 1.3 : 0.55 + 0.85 * d.left / (d.k === 'honey' ? 4 : 8), d.found && Sim.Under.shows(G, d)); this.claim(d); }
    for (const l of G.lairs) this.thing(l, l.dead ? 0.35 : 1, l.found && Sim.Under.shows(G, l));
    for (const f of G.finds) this.thing(f, 1, f.found && !f.done && f.k !== 'boss' && Sim.Under.shows(G, f));
  }
}

const BUSH = ['#7fc23a', '#a8dc4a', '#4f9a35', '#d0ee6a'];
const claimed = () => { // five roots curling in, tipped with green light
  const g = new Geo(); reseed(19);
  for (let i = 0; i < 5; i++) { const a = i * 1.257, at = (r, t, y) => new THREE.Vector3(Math.cos(a + t) * r, y, Math.sin(a + t) * r); g.tube(curve([at(3.1, 0, -0.15), at(2.7, 0.35, 0.3), at(2.15, 0.8, 0.22), at(1.75, 1.25, 0.55)], 10), [0.2, 0.17, 0.13, 0.05], { seg: 6, col: '#4a2a48', col2: '#a8dc4a', glow: 0.12, ridge: 0.12 }); g.ball(at(1.72, 1.28, 0.62), 0.17, { seg: 8, col: '#c8f25a', glow: 0.3 }); g.leaves(at(2.6, 0.45, 0.42), [0.45, 0.2, 0.45], 12, 0.32, BUSH, { glow: 0.08, wind: 0.15 }); }
  return g;
};
// small things underfoot, never bright enough to be taken for something to gather
function underfoot(zone) {
  const g = new Geo(); if (zone === 'basin') return roots(g, curve); if (zone === 'shore') return snail(g, curve); if (zone === 'under') return caps(g);
  if (zone === 'rime') { for (const [x, z, h, t] of [[0, 0, 0.75, 0.1], [0.16, 0.1, 0.5, 0.5], [-0.14, 0.06, 0.42, -0.45]]) g.crystal(V(x, -0.08, z), V(t, 1, t * 0.6), h, 0.08, { col: '#2f5a80', sides: 4 }); }
  else if (zone === 'mire') { for (const [x, z, h] of [[0, 0, 1.15], [0.12, 0.08, 0.85], [-0.1, 0.1, 0.95]]) { g.tube([V(x, -0.1, z), V(x * 1.5, h, z)], [0.022, 0.014], { seg: 4, col: '#2c4a20' }); g.tube([V(x * 1.5, h - 0.05, z), V(x * 1.52, h + 0.24, z)], [0.05, 0.045], { seg: 5, col: '#4a3218' }); } }
  else if (zone === 'crag') { for (let i = 0; i < 5; i++) { const a = i * 1.257; g.tube(curve([V(0, -0.05, 0), V(Math.cos(a) * 0.16, 0.26, Math.sin(a) * 0.16), V(Math.cos(a) * 0.38, 0.34 + (i % 2) * 0.16, Math.sin(a) * 0.38)], 3), [0.03, 0.02, 0.003], { seg: 4, col: '#3a2620', col2: '#7a5a34' }); } }
  else { g.tube([V(0, -0.1, 0), V(0.03, 0.42, 0)], [0.035, 0.03], { seg: 4, col: '#3a3a6a' }); g.ball(V(0.03, 0.42, 0), [0.17, 0.08, 0.17], { seg: 8, col: '#4a4a8c', glow: 0.1 }); }
  return g;
}
const made = {}, once = (k, f) => made[k] || (made[k] = f().build());
function treasure(o) {
  const k = o.max ? 'den' : o.k;
  return once(k, () => {
    const g = new Geo(); reseed(k.length * 131 + 5); const ring = { amber: '#ffa52e', honey: '#ffe27a', ember: '#ff5a18', tide: '#30f0d8', frost: '#c8ecff', storm: '#b070ff', sap: '#7ff4ff', lamp: '#ff9ae8', den: '#ff2a18' }[k];
    if (ring) { const r = k === 'den' ? 2.7 : 1.55, pts = []; for (let i = 0; i <= 28; i++) pts.push(V(Math.cos(i / 28 * 6.283) * r, 0.16, Math.sin(i / 28 * 6.283) * r)); g.tube(pts, () => 0.06, { seg: 4, col: ring, glow: 0.7 }); }
    if (k === 'amber') for (let i = 0; i < 6; i++) g.ball(V(rand(-0.6, 0.6), rand(0.15, 0.4), rand(-0.6, 0.6)), [rand(0.2, 0.42), rand(0.3, 0.75), rand(0.2, 0.42)], { seg: 9, col: '#ff8a10', col2: '#ffd070', glow: 0.32, bump: 0.12 });
    else if (k === 'honey') { g.tube(curve([V(-0.7, -0.2, 0), V(-0.6, 1.5, 0), V(0.1, 2.2, 0), V(0.5, 1.9, 0)], 9), [0.2, 0.14, 0.09, 0.05], { seg: 6, col: '#33233f' }); for (let i = 0; i < 5; i++) g.ball(V(0.4, 1.75 - i * 0.24, 0), [0.24 + 0.2 * Math.sin((i + 1) * 0.6), 0.16, 0.24 + 0.2 * Math.sin((i + 1) * 0.6)], { seg: 6, col: '#c97a10', col2: '#ffd45a', glow: 0.28 }); }
    else if (k === 'ember' || k === 'tide') for (let i = 0; i < 8; i++) { const a = i * 2.4, r = i ? 0.45 : 0; g.crystal(V(Math.cos(a) * r, -0.1, Math.sin(a) * r), V(Math.cos(a) * 0.5 * !!i, 1, Math.sin(a) * 0.5 * !!i), i ? rand(0.6, 1.3) : 2, i ? 0.17 : 0.28, { col: k === 'ember' ? (i % 2 ? '#ff5a18' : '#ff8a30') : (i % 2 ? '#18c8d8' : '#4af0d0'), glow: 0.5 }); }
    // frost: a fan of thin white blades, a star from above. storm: forked spires with sparks caught between them
    else if (k === 'frost') { for (let i = 0; i < 6; i++) { const a = i * 1.047, c = Math.cos(a), s = Math.sin(a); g.crystal(V(c * 0.2, 0, s * 0.2), V(c, 0.75, s), 1.45, 0.13, { col: i % 2 ? '#a8dcff' : '#e8f8ff', glow: 0.34, sides: 4 }); g.crystal(V(c * 0.65, 0.45, s * 0.65), V(c - s * 0.9, 0.5, s + c * 0.9), 0.55, 0.08, { col: '#e8f8ff', glow: 0.4, sides: 4 }); } g.crystal(V(0, -0.1, 0), V(0, 1, 0), 2.2, 0.17, { col: '#f4fcff', glow: 0.42, sides: 6 }); }
    else if (k === 'storm') { for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.3, c = Math.cos(a), s = Math.sin(a), h = i % 2 ? 1.5 : 2.1; g.tube([V(c * 0.45, -0.1, s * 0.45), V(c * 0.75, h * 0.38, s * 0.75), V(c * 0.42, h * 0.55, s * 0.42), V(c * 0.72, h, s * 0.72)], [0.17, 0.15, 0.12, 0.005], { seg: 4, col: '#5a20d0', col2: '#b880ff', glow: 0.3 }); } for (let i = 0; i < 4; i++) g.ball(V(Math.cos(i * 1.6) * 0.18, 0.7 + i * 0.38, Math.sin(i * 1.6) * 0.18), 0.08, { seg: 6, col: '#e0b8ff', glow: 0.9 }); }
    else if (k === 'lamp') lantern(g, curve);
    else if (k === 'sap') { g.ball(V(0, 0.02, 0), [1.15, 0.1, 1.15], { seg: 18, col: '#2f9fd0', glow: 0.4 }); for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283; g.ball(V(Math.cos(a) * 1.25, 0.05, Math.sin(a) * 1.25), rand(0.2, 0.36), { seg: 7, col: '#1b1c33', col2: '#3a3866', bump: 0.25 }); } }
    else if (k === 'den') {
      g.ball(V(0, 0, 0), [2, 1.5, 1.8], { seg: 14, col: '#120c1e', col2: '#3a2238', bump: 0.22 }); g.ball(V(0, 0.45, 1.4), [0.85, 0.75, 0.5], { seg: 10, col: '#ff3018', glow: 0.45 });
      for (let i = 0; i < 11; i++) { const a = i / 11 * 6.283, x = Math.cos(a), z = Math.sin(a); g.tube(curve([V(x * 1.7, 0, z * 1.6), V(x * 1.75, 1.2, z * 1.65), V(x * 1, 2.1 + rand(0, 0.7), z * 1.1)], 6), [0.17, 0.11, 0.005], { seg: 5, col: '#2a1830', col2: '#7a5a5a', ridge: 0.15 }); }
    } else if (k === 'stone') { g.ball(V(0, 1.2, 0), [0.75, 1.9, 0.42], { seg: 10, col: '#2a2a48', col2: '#4a4878', bump: 0.12 }); for (let i = 0; i < 4; i++) g.crystal(V(rand(-0.2, 0.2), 0.8 + i * 0.4, 0.38), V(0, 0, 1), 0.08, 0.1, { col: '#7ff4ff', glow: 1 }); }
    else { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.tube(curve([V(Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9), V(Math.cos(a + 0.6) * 1, 0.4, Math.sin(a + 0.6) * 1), V(Math.cos(a + 1.3) * 0.85, 0.3, Math.sin(a + 1.3) * 0.85)], 5), [0.1, 0.1, 0.03], { seg: 5, col: '#5a3a4a' }); } g.ball(V(0, 0.45, 0), [0.4, 0.5, 0.4], { seg: 10, col: '#4df0a8', glow: 0.55 }); }
    return g;
  });
}
// make the models before they are needed, so nothing stutters when one first appears
export const warm = () => [...Object.keys(Defense.JOBS), 'bud', 'collar'].map(j => () => tower(j)).concat(['amber', 'honey', 'ember', 'tide', 'frost', 'storm', 'sap', 'lamp', 'stone', 'hop'].map(k => () => treasure({ k })), () => treasure({ max: 1 }));
// on a ring, a thorn patch leaves out the spikes that would stand in the resource; its own +x then points away from it
function tower(job, land) {
  const half = !!land && job === 'thorn';
  return once('t-' + job + (half ? '-ring' : ''), () => {
    const g = new Geo(), col = Defense.JOBS[job]?.col || '#9dfff0', stem = '#3a2540'; reseed(job.length * 17);
    if (job === 'dart') { g.tube(curve([V(0, -0.2, 0), V(0.14, 0.9, 0), V(0, 1.9, 0)], 7), [0.26, 0.17, 0.12], { seg: 8, col: stem, ridge: 0.15, twist: 4 }); g.ball(V(0, 2.05, 0), [0.27, 0.32, 0.27], { seg: 10, col, glow: 0.75 }); for (let i = 0; i < 12; i++) { const a = i * 2.4, y = 0.5 + i * 0.15; g.tube([V(0, y, 0), V(Math.cos(a) * 0.62, y + 0.36, Math.sin(a) * 0.62)], [0.085, 0.005], { seg: 5, col: stem, col2: col, glow: 0.12 }); } }
    else if (job === 'watch') { g.tube(curve([V(0, -0.2, 0), V(0.3, 1.4, 0), V(-0.1, 2.8, 0), V(0, 3.7, 0.1)], 11), [0.3, 0.19, 0.15, 0.12], { seg: 8, col: stem, ridge: 0.15, twist: 6 }); g.ball(V(0, 3.95, 0.12), 0.36, { seg: 12, col, glow: 0.85 }); for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; g.tube(curve([V(0, 3.5, 0.1), V(Math.cos(a) * 0.6, 3.75, Math.sin(a) * 0.6 + 0.1), V(Math.cos(a) * 0.42, 4.5, Math.sin(a) * 0.42 + 0.1)], 5), [0.08, 0.07, 0.005], { seg: 5, flat: 0.5, col: '#4a2a58' }); } }
    else if (job === 'pod') { for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283, c = Math.cos(a), s = Math.sin(a), h = i ? 1.2 : 1.7; g.tube(curve([V(0, -0.1, 0), V(c * 0.4, h * 0.7, s * 0.4), V(c * 0.62, h, s * 0.62)], 6), [0.19, 0.11, 0.07], { seg: 6, col: stem }); g.ball(V(c * 0.66, h + 0.2, s * 0.66), [0.34, 0.42, 0.34], { seg: 10, col: '#7a2f28', col2: col, glow: 0.42, bump: 0.08 }); } }
    else if (job === 'thorn') for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.6 + (i % 5) * 0.72, h = rand(0.7, 1.5); if (half && Math.hypot(Math.cos(a) * r + 2.95, Math.sin(a) * r) < 3) continue; g.tube(curve([V(Math.cos(a) * r, -0.2, Math.sin(a) * r), V(Math.cos(a) * (r + 0.15), h * 0.6, Math.sin(a) * (r + 0.15)), V(Math.cos(a) * (r + 0.5), h, Math.sin(a) * (r + 0.5))], 4), [0.13, 0.08, 0.004], { seg: 5, col: stem, col2: col, glow: 0.16 }); }
    else if (job === 'harvest') { g.tube(curve([V(0, -0.2, 0), V(0, 0.6, 0), V(0, 1, 0)], 5), [0.26, 0.16, 0.2], { seg: 7, col: stem }); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; g.tube(curve([V(0, 0.8, 0), V(Math.cos(a) * 0.75, 0.95, Math.sin(a) * 0.75), V(Math.cos(a) * 0.95, 1.65, Math.sin(a) * 0.95)], 6), [0.1, 0.17, 0.02], { seg: 6, flat: 0.4, col: '#5a3a2a', col2: col, glow: 0.12 }); } g.ball(V(0, 1.15, 0), [0.5, 0.22, 0.5], { seg: 10, col, glow: 0.5 }); }
    else if (job === 'post') { const h = heroTree(null, 0, 1500); g.w = [...h.wood.attributes.aW.array]; for (const [k, n] of [['p', 'position'], ['n', 'normal'], ['c', 'aC'], ['g', 'aG']]) g[k] = [...h.wood.attributes[n].array]; g.i = [...h.wood.index.array]; const o = g.p.length / 3; for (const [k, n] of [['p', 'position'], ['n', 'normal'], ['c', 'aC'], ['g', 'aG'], ['w', 'aW']]) for (const v of h.crown.attributes[n].array) g[k].push(v); for (const v of h.crown.index.array) g.i.push(v + o); g.fixed = new Array(g.p.length / 3).fill(true); g.p = g.p.map(v => v * 0.45); }
    else if (job === 'collar') for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; g.leaves(V(Math.cos(a) * 0.75, 0.22, Math.sin(a) * 0.75), [0.36, 0.28, 0.36], 12, 0.34, BUSH); }
    // an empty tower spot: a round golden-green bush with a bright bud on top, unlike anything else in the wood
    else { g.ball(V(0, 0.55, 0), [0.8, 0.6, 0.8], { seg: 10, col: '#12301c', col2: '#2f7a30', bump: 0.12 }); g.leaves(V(0, 0.55, 0), [0.95, 0.75, 0.95], 110, 0.36, BUSH, { glow: 0.07 }); g.tube([V(0, 1, 0), V(0, 1.65, 0)], [0.09, 0.05], { seg: 5, col: '#3f7a35' }); g.ball(V(0, 1.75, 0), [0.2, 0.27, 0.2], { seg: 9, col: '#eaff8a', glow: 0.3 }); }
    return g;
  });
}
