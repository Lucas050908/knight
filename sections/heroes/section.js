{
/* Heroes: a character select. Each hero has a place of his own behind him (bd-<id>.webp, shot in the game's world), stands in 3D (KSModel, assets/model3d.js) on a carved plinth
   that carries his sign, and has one power that reaches over the whole section (a canvas of light, .hs-fx). Changing hero: the old one steps back into the dark, the new one walks in.
   three.js and the first model load only when the section comes near; the other five after. Without WebGL the cut-out pictures stay and the powers still light up. */
const { $, $$, el } = KS, A = 'sections/heroes/assets/', sec = $('#heroes');
const HEROES = [   // id (as in the question "hero" of #decide), file, name, who, weapon, planned strength, planned weakness, [power label, clip, effect], sign (an SVG path in a 24 x 24 box)
  ['ranger', 'hero_ranger', 'The Road Ranger', 'She knows every road in Aetherwyn, and shoots before anyone sees her.', 'A longbow as tall as she is', 'From far away', 'When something gets close', ['Kneeling shot', 'heavy', 'arrow'], 'M4 20L19 5M12 5h7v7M4 15v5h5'],
  ['wizard', 'hero_wizard', 'The Lamp Wizard', 'A robe full of stars and a staff with a lit lantern on top.', 'The lantern staff', 'Many enemies at once', 'A robe is no armour', ['Light storm', 'heavy', 'storm'], 'M8 9h8l2 3v6l-2 3H8l-2-3v-6zM10 5h4v4h-4zM12 2v3M12 13v4'],
  ['knight', 'knight', 'The Knight', 'Sword, shield and a red plume. He is the one who was 13 pixels wide.', 'Sword and shield', 'Takes a blow and stays up', 'Only reaches an arm and a sword', ['Sword blow', 'attack', 'slash'], 'M12 3v18M3 12h18M9 3h6M9 21h6M3 9v6M21 9v6'],
  ['forge', 'hero_forge', 'The Forge Guard', 'A smith\'s apron over armour, a braided red beard and a hammer for two hands.', 'The forge hammer', 'One blow that ends it', 'Slow to lift it again', ['Anvil blow', 'heavy', 'hammer'], 'M5 4h10l4 3v4H5zM10 11h3v10h-3z'],
  ['bell', 'hero_bell', 'The Bellkeeper', 'White robes, a golden hand bell on a pole and a shield like a full moon.', 'Hand bell and moon shield', 'Friends near her', 'Fighting alone', ['Ring the bell', 'heavy', 'bell'], 'M12 4a6 6 0 0 1 6 6v4l2 3H4l2-3v-4a6 6 0 0 1 6-6zM10 20a2 2 0 0 0 4 0M12 2v2'],
  ['scout', 'hero_scout', 'The Night Scout', 'Dark clothes, a red scarf over the face, a knife and a small lantern.', 'A knife, and a lantern at the belt', 'Fast, and hard to see at night', 'One hit is one too many', ['Night strike', 'heavy', 'night'], 'M12 2l3 10-3 3-3-3zM8 15h8M12 15v7'],
];
const TINT = { ranger: '#7fc76a', wizard: '#f3b33d', knight: '#8fb3ff', forge: '#ff7a2e', bell: '#dfe6ef', scout: '#e0523f' };
const stageEl = $('.hs-stage', sec), canvas = $('.hs-canvas', sec), cut = $('.hs-cut', sec), roster = $('.hs-roster', sec), big = $('.hs-big', sec), panel = $('.hs-panel', sec), bds = $$('.hs-bd', sec);
let at = 0, shown = 0, stage = null, THREE = null, effect = null, timer = 0, bdOn = 0, bdAsk = 0, busy = 0; const models = {}, wait = {}, offs = {};
const live = () => !!stage && stageEl.classList.contains('live');
const again = (node, cls, ms) => {   // a class that starts an animation, put on afresh, and taken off when it is over
  if (KS.reduced) return; node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); clearTimeout(offs[cls]); offs[cls] = setTimeout(() => node.classList.remove(cls), ms);
};

HEROES.forEach(([id, , name], i) => {
  const b = el('button', { type: 'button', class: 'hs-shield', onclick: () => choose(i, true) }, el('i', { class: 'hs-rim' }, el('i', { class: 'hs-field' })));
  b.style.setProperty('--t', TINT[id]); b.style.setProperty('--n', i); b.setAttribute('aria-label', name); b.setAttribute('aria-pressed', 'false'); roster.append(b);
});
const get = (i) => wait[i] || (wait[i] = KSModel.load(`${A}${HEROES[i][1]}.ksm.json`, THREE).then((m) => {
  models[i] = m; m.onAt = () => { if (effect) fire(effect); effect = null; }; return m;
}));
function put(i, walk) {   // the model of hero i onto the plinth, if he is still the chosen one
  if (!stage) return;
  get(i).then((m) => {
    if (i !== at) return;
    const on = () => { stage.setTint(m.tint); stage.setSign(HEROES[i][8]); stage.face(-0.3); stageEl.classList.add('live'); if (walk) { m.play('cheer') || m.play('attack'); stage.burst('ring', TINT[HEROES[i][0]]); } };
    if (walk) stage.enter(m, on); else { stage.show(m); on(); }
  }).catch(() => { if (i === at) stageEl.classList.remove('live'); });
}
function backdrop(id) {   // the hero's own place fades in over the last one
  const src = `${A}bd-${id}.webp`, ask = ++bdAsk; if (bds[bdOn].getAttribute('src') === src) return;
  const old = bds[bdOn], nx = bds[bdOn = 1 - bdOn], on = () => { if (ask !== bdAsk) return; nx.classList.add('on'); old.classList.remove('on'); };
  nx.onload = on; nx.src = src; if (nx.complete && nx.naturalWidth) on();
}
function apply(walk) {   // everything that says who stands there
  const [id, , name, who, weapon, strong, weak, power, sign] = HEROES[shown = at], words = name.replace(/^The /, '').split(' ');
  sec.style.setProperty('--tint', TINT[id]); backdrop(id);
  big.replaceChildren(...words.map((w) => el('span', { text: w }))); big.style.setProperty('--len', Math.max(...words.map((w) => w.length)));
  $('.hs-name', sec).textContent = name; $('.hs-who', sec).textContent = who; $('.hs-count', sec).textContent = `${at + 1} of ${HEROES.length}`;
  $('.hs-weapon', sec).textContent = weapon; $('.hs-strong', sec).textContent = strong; $('.hs-weak', sec).textContent = weak;
  $('.hs-power b', sec).textContent = power[0]; $('.hs-power path', sec).setAttribute('d', sign);
  cut.src = `${A}cut-${id}.webp`; cut.alt = name + ', the 3D model as a picture.';
  canvas.setAttribute('aria-label', name + ' in 3D. Left and right arrow keys turn the figure, Enter strikes.');
  stageEl.classList.remove('leave'); if (walk) { again(stageEl, 'arrive', 900); again(panel, 'swap', 700); }
  for (const m of motes) m.max = Math.min(m.max, m.life + 0.5);   // the last one's leaves or embers die away
  if (stage && !models[at]) stageEl.classList.remove('live');
  put(at, walk);
}
function choose(i, byHand) {
  at = (i + HEROES.length) % HEROES.length; clearTimeout(timer); effect = null;
  $$('button', roster).forEach((b, k) => { b.setAttribute('aria-pressed', k === at ? 'true' : 'false'); if (k === at && roster.contains(document.activeElement)) b.focus(); });
  if (byHand && !KS.reduced && at !== shown) { stageEl.classList.remove('arrive'); stageEl.classList.add('leave'); if (stage) stage.leave(); timer = setTimeout(apply, 250, true); }
  else apply(false);
}

/* ---- the canvas of light over the whole section: what drifts through each hero's air, and the powers ---- */
const fxc = $('.hs-fx', sec), fx = fxc.getContext('2d'), S = KS.phone ? 0.6 : 0.75, motes = [], sparks = [], acts = [], glows = {};
let W = 1, Hh = 1, SR = { x: 0, y: 0, w: 1, h: 1 }, run = false, raf = 0, last = 0;
const rand = (a, b) => a + Math.random() * (b - a), ease = (u) => 1 - Math.pow(1 - Math.min(Math.max(u, 0), 1), 3);
const glow = (c) => glows[c] || (glows[c] = (() => { const k = document.createElement('canvas'); k.width = k.height = 48; const x = k.getContext('2d'), g = x.createRadialGradient(24, 24, 0, 24, 24, 24); g.addColorStop(0, '#fff'); g.addColorStop(0.28, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 48, 48); return k; })());
const AIR = {   // n, kind, colours, speed sideways and down (px a second), size, life (s), where they are born
  ranger: [16, 'leaf', ['#e8842c', '#f3b33d', '#c9512b', '#9aae3f'], [-40, -12], [28, 62], [5, 9], [6, 10], 'top'],
  wizard: [12, 'glow', ['#ffc46a', '#ffe09a'], [-6, 6], [-28, -10], [7, 15], [8, 14], 'bottom'],
  knight: [14, 'glow', ['#ffe3b0'], [-8, 8], [-8, 4], [2, 4.5], [5, 9], 'any'],
  forge: [22, 'glow', ['#ff8a3c', '#ffc46a'], [-14, 14], [-95, -40], [2.5, 5.5], [2.5, 5], 'bottom'],
  bell: [16, 'glow', ['#dfe9ff', '#ffffff'], [-5, 5], [6, 18], [2, 4.5], [7, 12], 'top'],
  scout: [9, 'glow', ['#e0523f', '#ffb27a'], [-22, 22], [-6, 6], [2, 4], [4, 8], 'any'],
};
function mote(id, anywhere) {
  const [, kind, cols, vx, vy, size, life, from] = AIR[id], max = rand(life[0], life[1]);
  return { id, kind, col: cols[Math.floor(Math.random() * cols.length)], x: SR.x + rand(-0.08, 1.08) * SR.w, y: SR.y + (anywhere || from === 'any' ? rand(0.05, 0.95) : from === 'top' ? rand(-0.02, 0.2) : rand(0.7, 0.98)) * SR.h,
    vx: rand(vx[0], vx[1]), vy: rand(vy[0], vy[1]), size: rand(size[0], size[1]), max, life: anywhere ? rand(0, max) : 0, rot: rand(0, 6.28), vr: rand(-2.5, 2.5), ph: rand(0, 6.28) };
}
const spark = (x, y, vx, vy, o) => Object.assign({ x, y, vx, vy, g: 0, drag: 0, wind: 0, life: 0, max: 1, size: 4, col: '#fff', streak: 0, floor: 0 }, o);
function measure() {
  const s = sec.getBoundingClientRect(), r = stageEl.getBoundingClientRect(); W = Math.max(1, s.width); Hh = Math.max(1, s.height); SR = { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height };
  const w = Math.round(W * S), h = Math.round(Hh * S); if (fxc.width !== w || fxc.height !== h) { fxc.width = w; fxc.height = h; }
}
function origin(part, tip) {   // a part of the hero (or its far end), in pixels of the section; the middle of the stage if he is not there in 3D
  const s = sec.getBoundingClientRect(), r = canvas.getBoundingClientRect(), p = live() ? stage.point(part, tip) : null;
  return p ? [r.left - s.left + p[0], r.top - s.top + p[1]] : [r.left - s.left + r.width / 2, r.top - s.top + r.height * 0.45];
}
function tick(now) {
  raf = requestAnimationFrame(tick); const dt = Math.min((now - last) / 1000, 0.05), id = HEROES[shown][0]; last = now; let mine = 0;
  fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, fxc.width, fxc.height); fx.setTransform(S, 0, 0, S, 0, 0);
  for (let i = motes.length - 1; i >= 0; i--) {
    const m = motes[i]; m.life += dt; if (m.life >= m.max) { motes.splice(i, 1); continue; } if (m.id === id) mine++;
    m.x += (m.vx + Math.sin(m.life * 1.4 + m.ph) * 14) * dt; m.y += m.vy * dt; const u = m.life / m.max, a = Math.sin(u * 3.1416) * Math.min(1, Math.max(0, (SR.y + SR.h - m.y) / 90));
    if (m.kind === 'leaf') { m.rot += m.vr * dt; fx.globalCompositeOperation = 'source-over'; fx.globalAlpha = a * 0.9; fx.fillStyle = m.col; fx.save(); fx.translate(m.x, m.y); fx.rotate(m.rot); fx.scale(1, 0.25 + 0.75 * Math.abs(Math.cos(m.life * 2.2 + m.ph))); fx.beginPath(); fx.ellipse(0, 0, m.size, m.size * 0.5, 0, 0, 6.2832); fx.fill(); fx.restore(); }
    else { fx.globalCompositeOperation = 'lighter'; fx.globalAlpha = a * (0.55 + 0.45 * Math.sin(m.life * 5 + m.ph)); const r = m.size * 2.6; fx.drawImage(glow(m.col), m.x - r, m.y - r, r * 2, r * 2); }
  }
  if (mine < AIR[id][0]) motes.push(mote(id, last - born < 400));
  fx.globalCompositeOperation = 'lighter';
  for (let i = acts.length - 1; i >= 0; i--) { const a = acts[i]; a.t += dt; if (a.t < 0) continue; if (a.t >= a.d) { acts.splice(i, 1); continue; } fx.globalAlpha = 1; a.f(a.t / a.d, a.t); }
  for (let i = sparks.length - 1; i >= 0; i--) {
    const p = sparks[i]; p.life += dt; if (p.life >= p.max) { sparks.splice(i, 1); continue; }
    p.vy += p.g * dt; const d = 1 - p.drag * dt; p.vx *= d; p.vy *= d;
    if (p.wind) { const c = Math.cos(p.wind * dt), s = Math.sin(p.wind * dt), vx = p.vx; p.vx = vx * c - p.vy * s; p.vy = vx * s + p.vy * c; }
    p.x += p.vx * dt; p.y += p.vy * dt; if (p.floor && p.y > p.floor && p.vy > 0) { p.y = p.floor; p.vy *= -0.38; p.vx *= 0.6; }
    const u = p.life / p.max; fx.globalAlpha = (1 - u) * (1 - u);
    if (p.streak) { fx.strokeStyle = p.col; fx.lineWidth = p.size; fx.lineCap = 'round'; fx.beginPath(); fx.moveTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); fx.lineTo(p.x, p.y); fx.stroke(); }
    else { const r = p.size * 2.4; fx.drawImage(glow(p.col), p.x - r, p.y - r, r * 2, r * 2); }
  }
}
let born = 0;
const ring = (x, y, r, col, a, wd) => { fx.strokeStyle = col; fx.beginPath(); fx.arc(x, y, Math.max(r, 1), 0, 6.2832); fx.globalAlpha = a * 0.2; fx.lineWidth = wd * 6; fx.stroke(); fx.globalAlpha = a; fx.lineWidth = wd; fx.stroke(); };
const col = () => TINT[HEROES[shown][0]];
const POWER = {   // what the canvas of light draws at the moment of the blow
  arrow() {   // a line of light from the bow, out over the right edge of the section
    const [x, y] = origin('item'), x1 = W + 160, c = col(); let done = x + 30;
    acts.push({ t: 0, d: 1.3, f(u) {
      const k = Math.min(u / 0.26, 1), hx = x + (x1 - x) * k, hy = y - 30 * k, fade = u < 0.26 ? 1 : Math.pow(1 - (u - 0.26) / 0.74, 2), g = fx.createLinearGradient(x, y, hx, hy);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.65, c); g.addColorStop(1, '#fff'); fx.strokeStyle = g; fx.lineCap = 'round'; fx.beginPath(); fx.moveTo(x, y); fx.lineTo(hx, hy);
      fx.globalAlpha = 0.3 * fade; fx.lineWidth = 18; fx.stroke(); fx.globalAlpha = fade; fx.lineWidth = 3.5; fx.stroke();
      if (k < 1) { fx.globalAlpha = 1; fx.drawImage(glow(c), hx - 50, hy - 50, 100, 100); }
      for (; done < hx && done < W; done += 22) sparks.push(spark(done, y - 30 * (done - x) / (x1 - x), rand(-30, 30), rand(-60, 30), { g: 70, max: rand(0.5, 1.3), size: rand(2.5, 6), col: Math.random() < 0.4 ? '#ffffff' : c }));
    } });
  },
  storm() {   // the lantern lets go of its light: a flare, beams that turn, rings, and a hundred lights that wind out over everything
    const [x, y] = origin('lantern'), R = Math.hypot(W, Hh), c = col(); again(sec, 'flash', 1000);
    acts.push({ t: 0, d: 0.9, f(u) { const k = (1 - u) * (1 - u), g = fx.createRadialGradient(x, y, 0, x, y, R * 0.7); g.addColorStop(0, `rgba(255,238,190,${0.8 * k})`); g.addColorStop(0.3, `rgba(243,179,61,${0.3 * k})`); g.addColorStop(1, 'rgba(243,179,61,0)'); fx.fillStyle = g; fx.fillRect(0, 0, W, Hh); } });
    acts.push({ t: 0, d: 1.9, f(u, t) {
      fx.fillStyle = c; fx.globalAlpha = 0.2 * Math.pow(1 - u, 1.5); const L = R * Math.min(1, u * 3.2);
      for (let k = 0; k < 14; k++) { const a = k / 14 * 6.2832 + t * 0.45 + (k % 2) * 0.12, wd = 0.028 + (k % 3) * 0.014; fx.beginPath(); fx.moveTo(x, y); fx.lineTo(x + Math.cos(a - wd) * L, y + Math.sin(a - wd) * L); fx.lineTo(x + Math.cos(a + wd) * L, y + Math.sin(a + wd) * L); fx.fill(); }
    } });
    for (let k = 0; k < 3; k++) acts.push({ t: -k * 0.24, d: 1.7, f(u) { ring(x, y, R * 0.7 * ease(u), '#ffe09a', (1 - u) * (1 - u), 2.5); } });
    for (let k = 0; k < 120; k++) { const a = Math.random() * 6.2832, s = rand(90, 640); sparks.push(spark(x, y, Math.cos(a) * s, Math.sin(a) * s - 60, { g: -40, drag: 0.7, wind: (k % 2 ? 1 : -1) * rand(1.2, 3.2), max: rand(1.4, 3.1), size: rand(4, 14), col: k % 3 ? c : '#fff3cf' })); }
  },
  bell() {   // four rings from the bell that run out to the corners; the shields on the wall swing
    const [x, y] = origin('bell'), R = Math.hypot(Math.max(x, W - x), Math.max(y, Hh - y)) + 40; again(sec, 'rung', 1800);
    for (let k = 0; k < 4; k++) acts.push({ t: -k * 0.2, d: 2.3, f(u) { ring(x, y, R * ease(u), k % 2 ? '#ffe09a' : '#f4f1e6', Math.pow(1 - u, 1.4) * (1 - k * 0.16), 3.6 - u * 2.2); } });
    for (let k = 0; k < 30; k++) { const a = Math.random() * 6.2832, s = rand(40, 260); sparks.push(spark(x, y, Math.cos(a) * s, Math.sin(a) * s, { drag: 1.4, max: rand(0.7, 1.6), size: rand(2.5, 6), col: k % 2 ? '#ffe09a' : '#ffffff' })); }
  },
  hammer() {   // sparks off the hammer's head that fall, bounce and die; the stage jumps
    const [x, y] = origin('item', 2), c = col(), floor = SR.y + SR.h * 0.93; again(stageEl, 'shake', 400);
    acts.push({ t: 0, d: 0.45, f(u) { fx.globalAlpha = (1 - u) * (1 - u); fx.drawImage(glow('#ffd9a0'), x - 210, y - 210, 420, 420); } });
    acts.push({ t: 0, d: 0.8, f(u) { const rx = 30 + ease(u) * SR.w * 0.6; fx.strokeStyle = c; fx.globalAlpha = Math.pow(1 - u, 1.5); fx.lineWidth = 5 - 4 * u; fx.beginPath(); fx.ellipse(x, Math.min(Math.max(y, floor - 60), floor), rx, rx * 0.15, 0, 0, 6.2832); fx.stroke(); } });
    for (let k = 0; k < 100; k++) { const a = -Math.random() * Math.PI, s = rand(160, 1050); sparks.push(spark(x, y, Math.cos(a) * s, Math.sin(a) * s * 0.8, { g: 1700, drag: 0.5, max: rand(0.6, 1.6), size: rand(1.5, 3.6), col: k % 4 ? '#ffb45e' : '#fff2c8', streak: 1, floor })); }
  },
  slash() {   // the sword's arc, and a second one that flies on
    const [x, y] = origin('torso'), R = SR.h * 0.33, a0 = -2.75, a1 = 0.6;
    acts.push({ t: 0, d: 0.62, f(u) {
      const hd = a0 + (a1 - a0) * ease(u / 0.36), tl = a0 + (a1 - a0) * ease((u - 0.2) / 0.8); if (hd - tl < 0.01) return;
      fx.lineCap = 'round'; fx.strokeStyle = '#dfeaff'; fx.beginPath(); fx.arc(x, y, R, 3.1416 - tl, 3.1416 - hd, true); fx.globalAlpha = 0.3 * (1 - u); fx.lineWidth = 28; fx.stroke(); fx.globalAlpha = 1 - u * u; fx.lineWidth = 5; fx.stroke();
    } });
    acts.push({ t: -0.14, d: 0.8, f(u) { fx.lineCap = 'round'; fx.strokeStyle = col(); fx.globalAlpha = 0.7 * (1 - u) * (1 - u); fx.lineWidth = 4 + 10 * (1 - u); fx.beginPath(); fx.arc(x, y, R * (1.05 + 1.3 * ease(u)), 2.79, 4.39); fx.stroke(); } });
    for (let k = 0; k < 18; k++) { const a = rand(-0.4, 0.7), s = rand(120, 520); sparks.push(spark(x - Math.cos(a1) * R, y + Math.sin(a1) * R, -Math.cos(a) * s, Math.sin(a) * s, { g: 500, drag: 1, max: rand(0.4, 0.9), size: rand(1.5, 3), col: '#dfeaff', streak: 1 })); }
  },
  night() {   // out of the dark: two cuts of red light across the stage
    const [x, y] = origin('torso'), L = Math.max(SR.w * 0.6, 240);
    const cutOf = (y0, y1, late) => acts.push({ t: -late, d: 0.66, f(u) {
      const k = Math.min(u / 0.13, 1), fade = u < 0.13 ? 1 : 1 - (u - 0.13) / 0.87; fx.lineCap = 'round'; fx.beginPath(); fx.moveTo(x - L, y + y0); fx.lineTo(x - L + 2 * L * k, y + y0 + (y1 - y0) * k);
      fx.strokeStyle = '#ff5a48'; fx.globalAlpha = 0.4 * fade; fx.lineWidth = 20; fx.stroke(); fx.strokeStyle = '#ffffff'; fx.globalAlpha = fade; fx.lineWidth = 0.5 + 3 * fade; fx.stroke();
    } });
    cutOf(-L * 0.42, L * 0.42, 0); cutOf(L * 0.3, -L * 0.3, 0.13);
    for (let k = 0; k < 26; k++) { const u = Math.random(), s = rand(40, 240), a = Math.random() * 6.2832; sparks.push(spark(x - L + 2 * L * u, y - L * 0.42 + L * 0.84 * u, Math.cos(a) * s, Math.sin(a) * s, { drag: 2, max: rand(0.4, 1), size: rand(2, 5), col: '#ff5a48' })); }
  },
};
const IN3D = {   // and what the plinth and the lights do with it
  arrow: () => stage.pulse(0.7),
  storm: () => { stage.flash(1.6); stage.pulse(1); stage.burst('storm', col(), stage.place('lantern')); },
  bell: () => { stage.pulse(1); stage.burst('ring', col()); },
  hammer: () => { stage.flash(1.3); stage.pulse(1); stage.burst('sparks', '#ffb45e', stage.place('item', 2)); },
  slash: () => stage.burst('flash', col(), stage.place('item', true)),
  night: () => { stage.flash(0.9); stage.burst('flash', col()); },
  tap: () => stage.burst('flash', col()),
};
const BEFORE = {   // the breath before the blow
  arrow: () => { if (live()) stage.aim(1.2, 0.34); },          // she turns to shoot along the screen
  night: () => again(sec, 'dark', 1000),                        // the lights go down
};
function fire(name) { if (live()) (IN3D[name] || IN3D.tap)(); if (run && POWER[name]) { measure(); POWER[name](); } }
function act(clip, name) {
  const m = models[at], now = performance.now(); if (at !== shown || now < busy) return; busy = now + 450;
  if (BEFORE[name]) BEFORE[name]();
  if (!m || !live()) { setTimeout(fire, 320, name); return; }   // no 3D: the light alone
  effect = name; if (!m.play(clip)) m.play('attack');
}

$('.hs-prev', sec).onclick = () => choose(at - 1, true); $('.hs-next', sec).onclick = () => choose(at + 1, true);
$('.hs-power', sec).onclick = () => { const p = HEROES[at][7]; act(p[1], p[2]); };
$('.hs-pick', sec).onclick = (e) => {   // to the question "Who do you want to play first?", on this hero's answer if the page has it
  const input = document.getElementById('q-hero-' + HEROES[at][0]); if (!input) return;
  e.preventDefault(); input.closest('label, fieldset').scrollIntoView({ behavior: KS.reduced ? 'auto' : 'smooth', block: 'center' }); input.focus({ preventScroll: true });
};
sec.addEventListener('keydown', (e) => { if (e.target.matches('input, textarea')) return; if (e.key === 'ArrowLeft') choose(at - 1, true); if (e.key === 'ArrowRight') choose(at + 1, true); });
{ // swipe: on the roster and the words (on the figure a drag turns it)
  let x0 = null, y0 = 0;
  for (const n of [panel, roster, $('.hs-buttons', sec)]) {
    n.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    n.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) choose(at + (dx < 0 ? 1 : -1), true); });
  }
}
choose(0, false);
KS.whenNear(sec, async () => {
  sec.classList.add('near');   // the faces on the shields
  HEROES.forEach(([id]) => { new Image().src = `${A}bd-${id}.webp`; });
  if (!KS.reduced) {
    new ResizeObserver(measure).observe(sec); measure();
    KS.visible(sec, () => { if (run) return; run = true; measure(); last = born = performance.now(); raf = requestAnimationFrame(tick); }, () => { run = false; cancelAnimationFrame(raf); });
  }
  try {
    await new Promise((ok, no) => { if (window.KSModel) return ok(); document.head.append(el('script', { src: A + 'model3d.js', onload: ok, onerror: no })); });
    { const c = document.createElement('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'); if (!gl) return; const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext(); }   // no WebGL: say nothing, keep the pictures
    THREE = await KS.three();
    stage = KSModel.stage(canvas, { THREE, tint: TINT[HEROES[at][0]], dpr: KS.phone ? 1.25 : 1.75, still: KS.reduced, onTap: () => act('attack', HEROES[at][0] === 'knight' ? 'slash' : 'tap') });
  } catch (err) { stage = null; return; }   // no WebGL, or three.js did not come: the pictures stay
  canvas.addEventListener('webglcontextlost', () => stageEl.classList.remove('live'));
  KS.visible(stageEl, () => stage.start(), () => stage.stop());
  put(at, false);
  get(at).then(async () => { for (let i = 0; i < HEROES.length; i++) await get(i).catch(() => {}); });   // the other five, one after another
}, 500);
}
