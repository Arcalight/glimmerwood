// How the story is shown: remarks that fade by themselves while you play, and short scenes with now and then a choice.
// The words and what they do are in rules/story.js. A scene holds the game still, and Skip goes straight to its choice.
const $ = id => document.getElementById(id), { Story } = Sim, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const HUE = { '': '#a8f4ff', 'The World Tree': '#ffe2a0', 'The Hollow Stag': '#ffb080', 'The White Wyrm': '#d8f4ff', 'The Drowned King': '#7ff0c8', 'The Storm Roc': '#dcc0ff', 'The Dust Scarab': '#ffcf8a', 'The Salt Hermit': '#b8ffe8', 'The Blind Queen': '#ffc0e4' };

// game: { G, touch, save, stage(name), say(text) }. life, world: for the light around your tree
export function makeTale(game, life, world, setting) {
  const box = $('tale'), who = $('taleWho'), line = $('taleLine'), asks = $('taleAsk'), skip = $('taleSkip'), more = $('taleMore'), voice = $('voice');
  let now = null, mind = Story.mind(), left = 0, chatty = setting('remarks') !== 'off';

  // ---------- scenes ----------
  function play(id, done) {
    const G = game.G, S = Story.MOMENTS[id] && Story.of(G).c[id] ? null : Story.scene(G, id); if (!S || !S.lines.length) { done(); return; }
    hush(); mind.rest(); now = { id, S, done, t: 0, held: 0.35, steps: S.lines.map(l => ({ l })), at: -1, asked: false }; if (S.options.length) now.steps.push({ ask: 1 }); else now.steps.push(...S.after.map(l => ({ l }))); if (S.name) now.steps.push({ title: S.name });
    game.stage('scenic'); game.say(''); box.hidden = false; next();
  }
  function next() {
    const s = now.steps[++now.at]; if (!s) { end(); return; } now.held = 0.25; asks.hidden = !s.ask; more.hidden = skip.hidden = !!s.ask; box.classList.toggle('asking', !!s.ask); box.classList.toggle('titled', !!s.title);
    if (s.ask) { now.asked = true; asks.innerHTML = ''; now.held = 0.4; now.S.options.forEach((o, i) => { const b = document.createElement('button'), w = document.createElement('b'), k = document.createElement('small'); w.textContent = o.words; k.textContent = o.perk; b.append(w, k); b.onclick = e => { e.stopPropagation(); choose(i); }; asks.append(b); }); return; } // the question stays above its answers
    who.textContent = s.title ? 'You have become' : s.l[0]; line.textContent = s.title || s.l[1]; box.style.setProperty('--hue', HUE[s.title ? '' : s.l[0]] || HUE['']); more.textContent = `${game.touch ? 'Tap' : 'Click'} to go on`;
    if (!calm) { line.classList.remove('in'); void line.offsetWidth; line.classList.add('in'); }
  }
  function choose(i) { const o = now?.S.options[i]; if (!o || now.held > 0 || !now.steps[now.at]?.ask) return; Story.answer(game.G, now.id, o.way); game.save(); world.surge = 1; now.steps.push({ l: o.reply }, ...now.S.after.map(l => ({ l }))); next(); }
  function end() { const { done } = now; now = null; box.hidden = true; asks.innerHTML = ''; done(); }
  // past the talk, but never past a choice: that one is yours to make
  function jump() { if (!now || now.steps[now.at].ask) return; const i = now.asked ? -1 : now.steps.findIndex(s => s.ask); if (i < 0) end(); else { const last = now.steps[i - 1].l; who.textContent = last[0]; line.textContent = last[1]; box.style.setProperty('--hue', HUE[last[0]] || HUE['']); now.at = i - 1; next(); } }
  const onward = () => { if (now && now.held <= 0 && !now.steps[now.at].ask) next(); };
  box.addEventListener('click', onward); skip.onclick = e => { e.stopPropagation(); jump(); };
  addEventListener('keydown', e => {
    if (!now || e.ctrlKey || e.metaKey || e.altKey) return; const asking = now.steps[now.at].ask;
    if (e.key === 'Escape') { if (!asking) jump(); } else if (asking && +e.key >= 1 && +e.key <= now.S.options.length) choose(+e.key - 1); else if (!asking && (e.key === ' ' || e.key === 'Enter') && !e.repeat && e.target !== skip) onward(); else return;
    e.stopImmediatePropagation(); e.preventDefault();
  }, true);

  // ---------- remarks ----------
  function hush() { left = 0; voice.classList.remove('on'); }
  function speak(t) { voice.textContent = t; voice.classList.add('on'); left = 4 + t.length * 0.055; }

  return {
    play, get on() { return !!now; }, get chatty() { return chatty; }, set chatty(on) { chatty = on; setting('remarks', on ? 'on' : 'off'); if (!on) hush(); },
    // run: the game is moving, so your tree may have something to say
    tick(dt, run) {
      if (run) { const G = game.G; if (left > 0 && ((left -= dt) <= 0 || !Story.quiet(G))) hush(); if (chatty && left <= 0) { const t = mind.step(G, dt); if (t) speak(t); } }
      if (!now) return; now.t += dt; now.held -= dt; const c = now.S.tint || [0.45, 0.95, 1], h = world.high || 8;
      if (Math.random() < dt * (now.S.tint ? 26 : 7)) { const a = Math.random() * 6.283, r = h * (0.1 + Math.random() * 0.3), up = { reach: 5, shelter: -0.6, listen: 0.2 }[now.S.end] ?? 0.5, y = now.S.end === 'listen' ? 0.6 : h * (0.15 + Math.random() * 0.7); life.spark(Math.cos(a) * r, y, Math.sin(a) * r, 1, c, { speed: now.S.end === 'listen' ? 5 : 0.6, up, size: 0.4, life: 3 }); }
    },
    // where the camera goes in a scene. at: where it would be to admire your tree
    view(at) {
      const t = calm ? 0 : now.t, u = Math.min(1, t / 26), way = now.S.end; at.yaw += t * 0.02;
      if (way === 'shelter') { at.d *= 1 - 0.2 * u; at.e = 0.08; } if (way === 'reach') { at.d *= 1 + 0.12 * u; at.e = 0.1 + 0.45 * u * u; } if (way === 'listen') at.e = 0.1 + 0.25 * u; return at;
    }
  };
}
