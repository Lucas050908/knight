/* The time machine. Data: assets/history.json, counted by work/history.py. The range input underneath is the real control
   (keyboard, touch, screen reader); lantern, chain, stage, wheels and curves only follow it. */
{
  const { $, el, json, whenNear, visible, reduced } = KS, root = $('#time'), A = 'sections/time/assets/';
  whenNear(root, async () => {
    let H; try { H = await json(A + 'history.json'); } catch (e) { $('#tm-say').textContent = 'The numbers did not load.'; return; }
    const M = H.moments, N = M.length, S = H.series, keys = [...H.order, ...H.extra];
    const range = $('#tm-range'), track = $('#tm-track'), lantern = $('#tm-lantern'), say = $('#tm-say');
    const fmtDay = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/Copenhagen' });
    const fmtTime = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Copenhagen' });
    const day = (t) => fmtDay.format(t * 1000), stamp = (t) => day(t) + ' ' + fmtTime.format(t * 1000);
    const timeOf = (v) => { const i = Math.min(N - 2, Math.floor(v)); return M[i].t + (v - i) * (M[i + 1].t - M[i].t); };
    const posOf = (t) => { if (t <= M[0].t) return 0; for (let i = 0; i < N - 1; i++) if (t < M[i + 1].t) return (i + (t - M[i].t) / (M[i + 1].t - M[i].t)) / (N - 1); return 1; };
    const at = (s, t) => { let r = null; for (const p of s.points) { if (p[0] > t) break; r = p; } return r; };
    const show = (s, p, t, full) => p ? (typeof p[1] === 'number' ? (p[1] >= 1e7 && !full ? (p[1] / 1e6).toFixed(2) + ' million' : p[1].toLocaleString('en-GB', { maximumFractionDigits: 2 })) : p[1]) : (s.before && t < H.t3d ? 'none yet' : 'not measured');

    /* ---- wheels: every digit is a column 0 to 9 that rolls to its place */
    const roll = (box, text, unit) => {
      if (box.dataset.t === text) return; box.dataset.t = text;
      const none = !/\d/.test(text); box.classList.toggle('none', none);
      if (none) { box.textContent = text; box.dataset.shape = ''; return; }
      const shape = text.replace(/\d/g, '0') + (unit || '');
      if (box.dataset.shape !== shape) {
        box.dataset.shape = shape; box.textContent = '';
        for (const ch of text) box.append(/\d/.test(ch) ? el('span', { class: 'tm-d' }, el('i', { text: '0\n1\n2\n3\n4\n5\n6\n7\n8\n9' })) : ch);
        if (unit) box.append(el('small', { text: unit }));
      }
      let i = 0; const cols = box.querySelectorAll('.tm-d i');
      for (const ch of text) if (/\d/.test(ch)) cols[i++].style.transform = `translateY(-${ch}em)`;
    };

    /* ---- the ledger */
    const cells = {}; let chosen = null;
    const explain = (k) => {
      chosen = k; const s = S[k], t = timeOf(v), p = at(s, t);
      for (const [key, c] of Object.entries(cells)) c.btn.setAttribute('aria-pressed', key === k);
      say.textContent = ''; say.append(el('b', { text: s.label + '. ' }), s.what + ' Counted from ' + s.source + '. ',
        p ? `Here: ${show(s, p, t, true)}${s.unit ? ' ' + s.unit : ''}, since ${stamp(p[0])}${p[2] ? ' (' + p[2] + ')' : ''}.`
          : (s.before && t < H.t3d ? 'Here: ' + s.before + '.' : `Here: not measured. The first count is from ${s.points.length ? stamp(s.points[0][0]) : 'no day yet'}.`));
    };
    for (const k of H.order) {
      const val = el('span', { class: 'tm-v' }), btn = el('button', { class: 'tm-c', type: 'button', onclick: () => explain(k) }, el('span', { class: 'label', text: S[k].label }), val);
      btn.setAttribute('aria-pressed', 'false'); cells[k] = { btn, val }; $('#tm-counters').append(btn);
    }

    /* ---- curves: one stepped line each, all on the chain's own axis */
    const rows = {}; let curves = false;
    const drawCurves = () => {
      const box = $('#tm-curves');
      for (const k of keys) {
        const s = S[k], pts = s.points.map((p, i) => [posOf(p[0]) * 1000, typeof p[1] === 'number' ? p[1] : i + 1]), max = Math.max(1e-9, ...pts.map((p) => p[1]));
        let d = ''; for (const [x, y] of pts) { const yy = (96 - 90 * y / max).toFixed(1); d += d ? `H${x.toFixed(1)}V${yy}` : `M${x.toFixed(1)},${yy}`; } if (d) d += 'H1000';
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('viewBox', '0 0 1000 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
        const x0 = pts.length ? pts[0][0] : 1000;
        svg.innerHTML = (x0 > 1 ? `<line x1="0" y1="97" x2="${x0}" y2="97"/>` : '') + (d ? `<path class="fill" d="${d}V100H${x0}Z"/><path d="${d}"/>` : '');
        const out = el('output'), row = el('button', { class: 'tm-row', type: 'button', onclick: () => explain(k) }, el('span', { class: 'label', text: s.label }), out, el('div', { class: 'tm-plot' }, svg, el('i')));
        rows[k] = out; box.append(row);
      }
    };
    const view = (c) => {
      curves = c; if (c && !Object.keys(rows).length) drawCurves();
      $('#tm-curves').hidden = !c; $('#tm-counters').hidden = c; $('#tm-view-c').setAttribute('aria-pressed', c); $('#tm-view-n').setAttribute('aria-pressed', !c); numbers();
    };
    $('#tm-view-n').onclick = () => view(false); $('#tm-view-c').onclick = () => view(true);

    /* ---- chain: day names and the marks one can jump to */
    let lastDay = '';
    M.forEach((m, i) => {
      const b = el('button', { class: 'tm-mark', type: 'button', tabIndex: -1, title: `${m.title} (${stamp(m.t)})`, onclick: () => glide(i) }); b.style.setProperty('--m', i / (N - 1));
      b.setAttribute('aria-label', `Jump to ${m.title}, ${stamp(m.t)}`); $('#tm-marks').append(b); m.mark = b;
      if (day(m.t) !== lastDay) { lastDay = day(m.t); const d = el('span', { text: lastDay }); d.style.setProperty('--m', i / (N - 1)); $('#tm-days').append(d); }
    });
    const fitDays = () => { let edge = -1e9; for (const d of $('#tm-days').children) { d.style.visibility = ''; const r = d.getBoundingClientRect(); if (r.left < edge + 8) d.style.visibility = 'hidden'; else edge = r.right; } };
    addEventListener('resize', () => { fitDays(); light(); }); 

    /* ---- stage: two pictures that fade over each other */
    const pics = [$('#tm-a'), $('#tm-b')]; let top = 0, shown = N - 1, want = 0;
    const picture = (k) => {
      if (k === shown) return; shown = k; const ticket = ++want, next = pics[1 - top], m = M[k];
      const swap = () => { if (ticket !== want) return; next.alt = `${m.title}: ${m.kind}`; pics[top].alt = ''; next.style.opacity = 1; pics[top].style.opacity = 0; top = 1 - top; };
      next.style.imageRendering = m.kind.startsWith('browser') ? 'pixelated' : ''; next.style.objectPosition = m.focus || ''; next.src = A + m.picture; (next.decode ? next.decode().catch(() => {}) : Promise.resolve()).then(swap);
    };

    /* ---- everything follows v, the place on the chain: 0 is the first moment, N - 1 is now */
    let v = 0, k = -1;
    const numbers = () => {
      const t = timeOf(v);
      for (const key of curves ? keys : H.order) {
        const s = S[key], p = at(s, t), text = show(s, p, t);
        if (curves) { const o = rows[key]; if (o.textContent !== text) { o.textContent = text + (p && s.unit ? ' ' + s.unit : ''); o.className = p ? '' : 'none'; } }
        else { roll(cells[key].val, text.replace(' million', ''), p ? (text.endsWith(' million') ? 'million' : s.unit) : ''); cells[key].btn.setAttribute('aria-label', `${s.label}: ${text}${p && s.unit ? ' ' + s.unit : ''}. What does it count?`); }
      }
      if (chosen) explain(chosen);
    };
    const light = () => root.style.setProperty('--lx', (track.offsetLeft + 24 + v / (N - 1) * (track.offsetWidth - 48)) + 'px');
    const set = (nv, fromInput) => {
      v = Math.max(0, Math.min(N - 1, nv)); if (!fromInput) range.value = Math.round(v * 100);
      root.style.setProperty('--p', v / (N - 1)); light();
      const t = timeOf(v), nk = Math.round(v); $('#tm-date').textContent = stamp(t);
      if (nk !== k) {
        k = nk; const m = M[k]; picture(k);
        $('#tm-kind').textContent = m.kind; $('#tm-title').textContent = m.title; $('#tm-text').textContent = m.text;
        M.forEach((x, i) => { x.mark.classList.toggle('past', i < k); x.mark.classList.toggle('on', i === k); });
      }
      range.setAttribute('aria-valuetext', `${stamp(t)}: ${M[k].title}. ${M[k].text}`);
      numbers();
    };

    /* ---- moving: drag, keys, jump, play */
    let raf = 0, timer = 0, playing = false;
    const stop = () => { cancelAnimationFrame(raf); clearInterval(timer); raf = timer = 0; if (playing) { playing = false; lantern.classList.remove('swing'); $('#tm-play-icon').setAttribute('d', 'M7 4l13 8-13 8z'); $('#tm-play-text').textContent = v >= N - 1 ? 'Play it again' : 'Play on'; } };
    const glide = (to) => {
      stop(); to = Math.max(0, Math.min(N - 1, to)); if (reduced) return set(to);
      const from = v, t0 = performance.now(), run = (now) => { const u = Math.min(1, (now - t0) / 420); set(from + (to - from) * (1 - (1 - u) ** 3)); if (u < 1) raf = requestAnimationFrame(run); else raf = 0; };
      raf = requestAnimationFrame(run);
    };
    const play = () => {
      if (playing) return stop();
      if (v >= N - 1) set(0);
      playing = true; $('#tm-play-icon').setAttribute('d', 'M6 4h4v16H6zM14 4h4v16h-4z'); $('#tm-play-text').textContent = 'Pause';
      const speed = (N - 1) / 40000;                    // the whole chain in 40 seconds
      if (reduced) { timer = setInterval(() => { set(Math.floor(v) + 1); if (v >= N - 1) stop(); }, 1 / speed); return; }
      lantern.classList.add('swing'); let last = performance.now();
      const run = (now) => { set(v + (now - last) * speed); last = now; if (v >= N - 1) stop(); else raf = requestAnimationFrame(run); };
      raf = requestAnimationFrame(run);
    };
    range.max = (N - 1) * 100;
    range.addEventListener('input', () => { stop(); set(range.value / 100, true); });
    range.addEventListener('keydown', (e) => {             // arrows go from moment to moment; with Shift they creep
      const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (!d || e.shiftKey) return;
      e.preventDefault(); glide(d > 0 ? Math.floor(v + 1e-6) + 1 : Math.ceil(v - 1e-6) - 1);
    });
    $('#tm-prev').onclick = () => glide(Math.ceil(v - 1e-6) - 1); $('#tm-next').onclick = () => glide(Math.floor(v + 1e-6) + 1); $('#tm-play').onclick = play;
    visible(root, null, stop);
    for (const c of H.checks) $('#tm-checks').append(el('li', { text: c.replace(/(\d{4})-(\d\d)-(\d\d)T(\d\d:\d\d)\+01:00/g, (_, y, mo, d, h) => `${+d} Dec ${h}`) }));
    set(N - 1); fitDays();                       // opens on today, with every number full; play starts from the first knight
    (async () => { for (const m of M) await new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = A + m.picture; }); })();   // the rest of the pictures, one at a time
  }, 900);
}
