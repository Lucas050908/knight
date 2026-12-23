/* gallery: 1) one place in two versions with a line of light between them, 2) the hall of pictures.
   Words, crops and thumb positions come from assets/pics.json (made by work/pics.py). */
{
  const { $, $$, el, json, whenNear, visible, viewer, reduced, phone } = KS, DIR = 'sections/gallery/assets/';
  const data = json(DIR + 'pics.json');
  const middle = (b) => { const s = b.parentElement; s.scrollTo({ left: b.offsetLeft - s.offsetLeft - (s.clientWidth - b.offsetWidth) / 2, behavior: reduced ? 'auto' : 'smooth' }); };   // only the strip, never the page

  /* ---------- 1. the same place, twice ---------- */
  const stage = $('#twice'), cv = $('#twice-c'), g = cv.getContext('2d'), range = $('#twice-range'), line = $('#twice-line');
  const files = {};                                   // id -> Promise of an image: the browser game above, the 3D version below
  const load = (id) => files[id] || (files[id] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete files[id]; no(new Error(id)); }; i.src = `${DIR}pair-${id}.webp`; }));
  const noise = (a, b) => { const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return n - Math.floor(n); };
  const ease = (t) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
  let W = 0, H = 0, now = null, next = null, x = 1, move = null, dust = [], raf = 0, last = 0, on = false, swing = 0, vx = 0, loose = 0;   // x: the line, 0..1 of the width; loose: how far the blocks fly apart, 1 in a fast sweep
  /* one half (0 pixels, 1 3D) of a picture, cut to fill the stage */
  const paint = (img, half, x0, x1) => {
    const w = img.naturalWidth, h = img.naturalHeight / 2, k = Math.max(W / w, H / h), ox = (W - w * k) / 2, oy = (H - h * k) / 2;
    x0 = Math.max(0, Math.round(x0)); x1 = Math.min(W, Math.round(x1)); if (x1 <= x0) return;
    g.drawImage(img, (x0 - ox) / k, half * h - oy / k, (x1 - x0) / k, H / k, x0, 0, x1 - x0, H);
  };
  /* two pictures meet at X: the left one breaks up into blocks, the game's own pixels, before it gives way */
  const meet = (left, right, X) => {
    const c = Math.max(12, Math.round(W / 90)), n = Math.round((phone ? 1.6 : 2) + loose * (phone ? 3 : 5)), from = Math.floor(X / c) - n, cells = [], hot = [];
    left(0, (from) * c); right((from + 2 * n) * c, W); left(from * c, (from + 2 * n) * c);
    g.save(); g.beginPath();
    for (let i = from; i < from + 2 * n; i++) for (let j = 0; j * c < H; j++) {
      const d = ((i + .5) * c - X) / (n * c) + (noise(i, j) - .5) * .9;
      if (d > 0) g.rect(i * c, j * c, c, c); if (Math.abs(d) < .16) hot.push([i, j, 1 - Math.abs(d) / .16]);
    }
    g.clip(); right(from * c, (from + 2 * n) * c); g.restore();
    g.globalCompositeOperation = 'lighter';
    for (const [i, j, a] of hot) { g.fillStyle = `rgba(255,190,80,${(a * (.24 + .3 * loose)).toFixed(2)})`; g.fillRect(i * c, j * c, c, c); }
    const wide = 46 + 70 * loose, glow = g.createLinearGradient(X - wide, 0, X + wide, 0); glow.addColorStop(0, 'rgba(255,170,60,0)'); glow.addColorStop(.5, `rgba(255,190,90,${.26 + .2 * loose})`); glow.addColorStop(1, 'rgba(255,170,60,0)');
    g.fillStyle = glow; g.fillRect(X - wide, 0, wide * 2, H); g.fillStyle = 'rgba(255,244,206,.95)'; g.fillRect(X - 1.5, 0, 3, H);
    g.globalCompositeOperation = 'source-over';
  };
  const draw = () => {
    if (!now || !W) return;
    const X = x * W, pair = (img, at) => { if (at <= 0) paint(img, 1, 0, W); else if (at >= W) paint(img, 0, 0, W); else meet((a, b) => paint(img, 0, a, b), (a, b) => paint(img, 1, a, b), at); };
    if (next) {                                       // the new place comes in behind the line; the old one stays as it was on the right
      const old = move.was * W; meet((a, b) => paint(next, 0, a, b), (a, b) => { paint(now, 0, a, Math.min(b, old)); paint(now, 1, Math.max(a, old), b); }, X);
    } else pair(now, X);
    g.globalCompositeOperation = 'lighter';
    for (const p of dust) { g.fillStyle = `rgba(255,${150 + p.s * 8 | 0},70,${Math.max(0, p.l).toFixed(2)})`; g.fillRect(p.x, p.y, p.s, p.s); }
    g.globalCompositeOperation = 'source-over';
    line.style.transform = `translateX(${X}px)`; line.style.setProperty('--swing', swing.toFixed(1) + 'deg');
    range.value = Math.round(100 - x * 100);
    $('#twice-a').classList.toggle('off', x * W < (phone ? 150 : 230)); $('#twice-b').classList.toggle('off', (1 - x) * W < (phone ? 150 : 230));
  };
  const tick = (t) => {
    const dt = Math.min(.05, Math.max(.004, (t - last) / 1000)), was = x; last = t; raf = 0;
    if (move) {                                       // a frame's time can lie before the call that started the move, so u is held at 0 or more
      const u = Math.max(0, Math.min(1, (t - move.t0) / move.ms)); x = move.a + (move.b - move.a) * ease(u);
      if (u >= 1) { const then = move.then; move = null; then?.(t); }
    }
    vx = (x - was) * W / dt; swing += (Math.max(-16, Math.min(16, -vx * .02)) - swing) * Math.min(1, dt * 7);
    loose += (Math.min(1, Math.abs(vx) / 900) - loose) * Math.min(1, dt * 5);
    if (!reduced) for (let i = Math.min(6, Math.abs(vx) / 260 + .06 * !!move); i > Math.random(); i--) dust.push({ x: x * W + (Math.random() - .5) * 30, y: Math.random() * H, s: 3 + Math.random() * 7 | 0, l: .9, v: 30 + Math.random() * 90, d: (Math.random() - .5) * 60 });
    dust = dust.filter((p) => (p.l -= dt * 1.1) > 0 && p.y > -10).slice(-90); for (const p of dust) { p.y -= p.v * dt; p.x += p.d * dt; }
    draw(); if (on && (move || dust.length || Math.abs(swing) > .15 || loose > .02)) wake();
  };
  const wake = () => { if (!raf) raf = requestAnimationFrame(tick); };
  const glide = (b, ms, then, was) => { move = { a: x, b, ms: reduced ? 1 : ms, t0: performance.now(), then, was }; last = performance.now(); wake(); };
  const size = () => {
    const r = stage.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, phone ? 1.6 : 1.5); W = r.width; H = r.height;
    cv.width = Math.round(W * k); cv.height = Math.round(H * k); g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); draw();
  };
  const HOME = .5;
  data.then(({ pairs }) => {
    let at = 0, want = 0;
    const words = (p) => { $('#twice-name').textContent = p.name; $('#twice-where').textContent = p.where; cv.setAttribute('aria-label', `${p.name}: the browser game on the left, the 3D preview on the right`); };
    const go = async (i) => {
      want = i; buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i))); middle(buttons[i]);
      const img = await load(pairs[i].id).catch(() => null); if (!img || want !== i || at === i) return;
      if (next) { now = next; next = null; x = 1; }   // somebody is quicker than the sweep
      at = i; words(pairs[i]); const was = x; next = img; x = 0;
      glide(1, 1100, () => { now = img; next = null; glide(HOME, 1000); }, was);
      load(pairs[(i + 1) % pairs.length].id).catch(() => {});
    };
    const buttons = pairs.map((p, i) => el('button', { class: 'place', type: 'button', text: p.name, 'aria-pressed': String(!i), onclick: () => go(i) }));
    $('#twice-places').append(...buttons);
    whenNear(stage, () => load(pairs[0].id).then((img) => { now = img; new ResizeObserver(size).observe(stage); visible(stage, () => { on = true; if (x === 1 && !move) glide(HOME, 1600); wake(); }, () => { on = false; }); }), 900);
  }).catch(() => {});
  range.addEventListener('input', () => { if (next) return; glide(1 - range.value / 100, 120); });
  let drag = null;
  const pull = (e) => { x = Math.max(0, Math.min(1, (e.clientX - stage.getBoundingClientRect().left) / W)); wake(); };
  stage.addEventListener('pointerdown', (e) => { if (e.button || next || !now || e.target.closest('a, button, .twice-places')) return; drag = { id: e.pointerId, x: e.clientX, moved: false }; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => { if (!drag || drag.id !== e.pointerId) return; if (Math.abs(e.clientX - drag.x) > 3) drag.moved = true; if (drag.moved) { move = null; pull(e); } });
  stage.addEventListener('pointerup', (e) => { if (!drag) return; if (!drag.moved) glide(Math.max(0, Math.min(1, (e.clientX - stage.getBoundingClientRect().left) / W)), 520); drag = null; });
  stage.addEventListener('pointercancel', () => { drag = null; });

  /* ---------- 2. the hall ---------- */
  const wall = $('#hall-wall'), torch = $('#hall-torch');
  const FLAGS = [['all', 'All'], ['world', 'The world'], ['city', 'The city'], ['people', 'People'], ['monsters', 'Monsters'], ['light', 'Light and weather'], ['inside', 'Inside'], ['interface', 'Interface'], ['browser', 'Browser game'], ['unity', 'Unity']];
  /* A row is a list of blocks, a block is one picture or two above each other. All blocks of a row get the same height, so the row is solved for it.
     hang(list, width): [{ i, x, y, w, h }] and the height of the wall. */
  const hang = (list, width) => {
    const small = width < 700, f = small ? 13 : 24, gap = small ? 34 : 62, side = small ? 14 : Math.max(48, width * .045), inner = width - 2 * side, want = small ? width * .82 : Math.min(620, width * .4), max = small ? width * 1.35 : 720;
    const ways = small ? [[1], [1, 1], [1, 2], [2, 1]] : [[1, 1], [1, 2], [2, 1], [1, 1, 1], [1, 2, 1], [2, 1, 2], [1, 1, 2], [2, 1, 1], [1, 1, 1, 1], [1, 2, 1, 1]];
    const out = []; let y = 0, k = 0, before = '';
    const r = (p) => p.w / p.h;
    const solve = (way, row) => {
      let n = 0, a = 0, b = 0; const cols = way.map((m) => { const ps = row.slice(n, n += m); let u, v; if (m === 1) { u = r(ps[0]); v = 2 * f * (1 - u); } else { u = 1 / (1 / r(ps[0]) + 1 / r(ps[1])); v = 2 * f - u * (4 * f + gap); } a += u; b += v; return { ps, u, v }; });
      return { cols, n, h: (inner - gap * (way.length - 1) - b) / a };
    };
    while (k < list.length) {
      if (list[k].hero) { const h = Math.min(width * (small ? .8 : .5), small ? 520 : 860); y += out.length ? 22 : 0; out.push({ i: k, x: 0, y, w: width, h, f: 0, hero: 1 }); y += h + gap * 1.45; k++; before = ''; continue; }
      let end = list.findIndex((p, i) => i >= k && p.hero); if (end < 0) end = list.length;
      const row = list.slice(k, end); let best = null;
      for (const way of ways) {
        const n = way.reduce((a, b) => a + b, 0); if (n > row.length) continue;
        const s = solve(way, row); if (s.h < 120) continue;
        const thin = Math.min(...s.cols.map((c) => c.u * s.h + c.v)), talls = s.cols.some((c) => c.ps.length > 1 && c.ps.some((p) => r(p) < .95));
        const cost = Math.abs(Math.log(s.h / want)) + (String(way) === before ? .35 : 0) + (thin < (small ? 120 : 200) ? 1 : 0) + (talls ? .8 : 0) + (row.length - n === 1 && !small ? .7 : 0) + (s.h > max ? .6 : 0) + (s.cols.some((c) => c.u * s.h + c.v > c.ps[0].w * 1.5) ? .5 : 0);   // the last one: no small picture blown up
        if (!best || cost < best.cost) best = { ...s, way, cost };
      }
      if (!best) best = { ...solve([1], row), way: [1] };
      const h = Math.min(best.h, max), total = best.cols.reduce((s, c) => s + c.u * h + c.v, 0) + gap * (best.cols.length - 1); let x0 = side + (inner - total) / 2, n = k;
      for (const c of best.cols) {
        const w = c.u * h + c.v; let y0 = y; for (const p of c.ps) { const ph = c.ps.length === 1 ? h : (w - 2 * f) / r(p) + 2 * f; out.push({ i: n++, x: x0, y: y0, w, h: ph, f }); y0 += ph + gap; }
        x0 += w + gap;
      }
      y += h + gap * 1.15; k = n; before = String(best.way);
    }
    return { out, height: y - gap * .4 };
  };
  window.KSHang = hang;                               // for work/test.py

  data.then(({ pics }) => {
    let shown = pics, width = 0;
    /* the small pictures live only in a thumb sheet: cut one out for the viewer */
    let own = null; const sheet = () => own || (own = (async () => { const i = new Image(); i.src = DIR + 'small.webp'; await i.decode(); return i; })().catch((e) => { own = null; throw e; }));
    const source = async (p) => {
      if (p.s[0] !== 'small') return `${DIR}${p.id}.webp`;
      if (!p.url) { const i = await sheet(), c = el('canvas', { width: p.s[3], height: p.s[4] }); c.getContext('2d').drawImage(i, -p.s[1], -p.s[2]); p.url = await new Promise((ok) => c.toBlob((b) => ok(URL.createObjectURL(b)), 'image/webp', .92)); }
      return p.url;
    };
    const open = async (p) => { const list = shown, items = await Promise.all(list.map(async (q) => ({ src: await source(q), cap: `${q.name}. ${q.cap}`, kind: q.kind }))); viewer(items, list.indexOf(p)); };
    const thumb = (p) => { const [n, x0, y0, w, h, sw, sh] = p.s, s = p.inn.style; if (s.backgroundImage) return; s.backgroundImage = `url(${DIR}${n}.webp)`; s.backgroundSize = `${sw / w * 100}% ${sh / h * 100}%`; s.backgroundPosition = `${sw === w ? 0 : x0 / (sw - w) * 100}% ${sh === h ? 0 : y0 / (sh - h) * 100}%`; };
    const sharp = (p) => {                            // the thumb is enough for a small frame; a big one gets the whole picture
      if (p.img || p.s[0] === 'small' || p.box.clientWidth * Math.min(devicePixelRatio, phone ? 2 : 1.75) < p.s[3] * 1.25) return;
      p.img = el('img', { alt: '', decoding: 'async' }); p.img.onload = () => p.img.classList.add('in'); p.img.src = `${DIR}${p.id}.webp`; p.inn.append(p.img);
    };
    const near = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { const p = e.target.pic; thumb(p); sharp(p); } }, { rootMargin: '500px 0px' });
    for (const p of pics) {
      p.inn = el('span', { class: 'pic-in' });
      p.box = el('button', { class: 'pic' + (p.hero ? ' hero' : ''), type: 'button', onclick: () => open(p) }, p.inn, el('span', { class: 'pic-lamp' }), el('span', { class: 'pic-plate', text: p.name }));
      p.box.setAttribute('aria-label', `${p.name}. ${p.cap} ${p.kind}. Open the picture`); p.box.pic = p; wall.append(p.box);
    }
    const lay = (dance) => {
      const old = dance ? new Map(pics.filter((p) => !p.box.hidden).map((p) => [p, p.at])) : null;
      width = wall.clientWidth; const { out, height } = hang(shown, width); wall.style.height = height + 'px';
      for (const p of pics) p.box.hidden = !shown.includes(p);
      for (const o of out) {
        const p = shown[o.i], s = p.box.style; p.at = o; s.left = o.x + 'px'; s.top = o.y + 'px'; s.width = o.w + 'px'; s.height = o.h + 'px'; s.setProperty('--f', o.f + 'px'); s.setProperty('--b', o.f * 1.62 + 'px');
        near.unobserve(p.box); near.observe(p.box);
        if (!old || reduced) continue;
        const a = old.get(p);
        if (a && Math.abs(a.y - o.y) < innerHeight * 2) p.box.animate([{ transformOrigin: '0 0', transform: `translate(${a.x - o.x}px, ${a.y - o.y}px) scale(${a.w / o.w}, ${a.h / o.h})` }, { transformOrigin: '0 0', transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.3,.9,.3,1)' });
        else p.box.animate([{ opacity: 0, transform: 'translateY(26px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 120, fill: 'backwards', easing: 'ease-out' });
      }
      light();
    };
    /* the light: on the picture under the pointer or with the focus; without either on the one nearest the middle of the screen */
    let lit = null, hand = null;
    const shine = (p) => { if (p === lit) return; lit?.box.classList.remove('lit'); lit = p; lit?.box.classList.add('lit'); };
    const light = () => {
      if (hand) return shine(hand);
      const top = wall.getBoundingClientRect().top, cy = innerHeight * .5 - top, cx = width / 2; let best = null, d0 = 1e9;
      if (top < innerHeight && cy > -innerHeight && cy < wall.clientHeight + innerHeight) for (const p of shown) { const a = p.at, dy = Math.max(a.y - cy, 0, cy - a.y - a.h) + Math.abs(a.y + a.h / 2 - cy) * .25, d = dy + Math.abs(a.x + a.w / 2 - cx) * .04; if (d < d0) { d0 = d; best = p; } }
      shine(best);
    };
    let due = 0; const soon = () => { if (!due) due = requestAnimationFrame(() => { due = 0; light(); }); };
    visible(wall, () => { addEventListener('scroll', soon, { passive: true }); soon(); }, () => removeEventListener('scroll', soon));
    wall.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse') { hand = e.target.closest('.pic')?.pic || null; light(); } });
    wall.addEventListener('pointerleave', () => { hand = null; torch.classList.remove('on'); light(); });
    wall.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { hand = e.target.closest('.pic')?.pic || null; light(); } });
    wall.addEventListener('focusout', () => { hand = null; });
    if (!phone) wall.addEventListener('pointermove', (e) => { const r = wall.getBoundingClientRect(); torch.style.transform = `translate(${e.clientX - r.left}px, ${e.clientY - r.top}px)`; torch.classList.add('on'); });
    const flags = FLAGS.map(([k, name]) => {
      const list = k === 'all' ? pics : pics.filter((p) => p.cats.includes(k));
      const b = el('button', { class: 'flag', type: 'button', onclick: () => { shown = list; flags.forEach((x) => x.setAttribute('aria-pressed', String(x === b))); $('#hall-count').textContent = `${list.length} pictures: ${name}`; middle(b); lay(true); } }, name, el('small', { text: String(list.length) }));
      b.setAttribute('aria-pressed', String(k === 'all')); return b;
    });
    $('#hall-flags').append(...flags);
    lay(false); new ResizeObserver(() => { if (wall.clientWidth !== width) lay(false); }).observe(wall);
  }).catch(() => { wall.textContent = 'The pictures could not be loaded. Reload the page to try again.'; });
}
