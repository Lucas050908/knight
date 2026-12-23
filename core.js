/* Knight Shift: the shared helpers of the page, window.KS. Runs before every section.js (all deferred, in order).
   Text that comes from a file or the db is always set with textContent (el's `text`), never as markup. */
'use strict';
window.KS = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  /* el('button', { class: 'btn', text: 'Go', onclick: fn }, child, ...)   props that exist on the element are set as properties, the rest as attributes */
  const el = (tag, attrs = {}, ...children) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v;
      else if (k in e && k !== 'list') e[k] = v; else e.setAttribute(k, v);
    }
    e.append(...children.filter((c) => c !== null && c !== undefined && c !== false)); return e;
  };
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  const json = (path) => fetch(path).then((r) => { if (!r.ok) throw new Error(path + ': ' + r.status); return r.json(); });

  /* whenNear(element, fn, margin): fn(element) once, when the element comes within `margin` px of the screen */
  const whenNear = (element, fn, margin = 600) => {
    const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); fn(element); } }, { rootMargin: margin + 'px' });
    o.observe(element);
  };
  /* visible(element, on, off): on() each time it enters the screen, off() each time it leaves (or the tab is hidden). Pause loops in off. */
  const visible = (element, on, off) => {
    let inView = false, live = false;
    const tell = () => { const now = inView && !document.hidden; if (now !== live) { live = now; (now ? on : off)?.(element); } };
    const o = new IntersectionObserver(([e]) => { inView = e.isIntersecting; tell(); });
    o.observe(element); document.addEventListener('visibilitychange', tell);
    return () => { o.disconnect(); document.removeEventListener('visibilitychange', tell); };
  };

  /* viewer(items, start): the big picture viewer. items: [{ src, cap, kind }]. Arrow keys, swipe, Escape. */
  const V = { list: [], i: 0, box: null };
  const arrow = (d) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const step = (d) => { const n = V.list.length; if (n > 1) { V.i = (V.i + d + n) % n; show(); } };
  const show = () => {
    const it = V.list[V.i]; if (!it) return;
    V.img.src = it.src; V.img.alt = it.cap || ''; V.kind.textContent = it.kind || ''; V.cap.textContent = it.cap || '';
    const many = V.list.length > 1; V.count.textContent = many ? (V.i + 1) + ' of ' + V.list.length : ''; V.prev.hidden = V.next.hidden = !many;
    if (many) new Image().src = V.list[(V.i + 1) % V.list.length].src;
  };
  const build = () => {
    const b = (cls, label, d, fn) => { const x = el('button', { class: 'btn btn-stone ' + cls, type: 'button', onclick: fn }); x.setAttribute('aria-label', label); x.innerHTML = arrow(d); return x; };
    V.img = el('img', { alt: '' }); V.kind = el('span', { class: 'label' }); V.cap = el('span'); V.count = el('span', { class: 'muted' });
    V.prev = b('viewer-prev', 'Previous picture', 'M15 5l-7 7 7 7', () => step(-1)); V.next = b('viewer-next', 'Next picture', 'M9 5l7 7-7 7', () => step(1));
    const fig = el('figure', { class: 'viewer-fig' }, V.img, el('figcaption', {}, V.kind, V.cap, V.count));
    V.box = el('dialog', { class: 'viewer' }, b('viewer-close', 'Close', 'M6 6l12 12M18 6L6 18', () => V.box.close()), V.prev, fig, V.next);
    V.box.setAttribute('aria-label', 'Picture');
    V.box.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') step(-1); if (e.key === 'ArrowRight') step(1); });
    V.box.addEventListener('click', (e) => { if (e.target === V.box || e.target === fig) V.box.close(); });
    let x0 = null;
    V.box.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; }, { passive: true });
    V.box.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1); });
    document.body.append(V.box);
  };
  const viewer = (items, start = 0) => {
    if (!items || !items.length) return;
    if (!V.box) build();
    V.list = items; V.i = Math.max(0, Math.min(items.length - 1, start)); show();
    if (!V.box.open) V.box.showModal();
  };

  /* three(): Promise of THREE (r128 from cdnjs), loaded once, only when somebody asks */
  let threeP = null;
  const three = () => threeP || (threeP = new Promise((ok, no) => {
    if (window.THREE) return ok(window.THREE);
    const s = el('script', { src: 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js' });
    s.onload = () => (window.THREE ? ok(window.THREE) : no(new Error('three.js loaded without THREE')));
    s.onerror = () => { threeP = null; no(new Error('three.js did not load')); };
    document.head.append(s);
  }));
  /* db(): Promise of the page's db, or null (signed out, not granted, or opened outside claude.ai). Can take a minute to answer null. */
  let dbP = null;
  const db = () => dbP || (dbP = window.claude && window.claude.use ? window.claude.use('db').catch(() => null) : Promise.resolve(null));

  return { $, $$, el, json, whenNear, visible, viewer, reduced, phone, three, db };
})();

/* ---------- the bar: solid after the first scroll, marks the section on screen, jumps stop below the bar ---------- */
{
  const { $, $$, reduced } = KS, nav = $('#nav'), links = $$('.nav-links a', nav), strip = $('.nav-links', nav);
  const onScroll = () => {
    nav.classList.toggle('solid', scrollY > 40);
    nav.style.setProperty('--read', Math.min(1, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(4));
  };
  for (const s of $$('main > section + section')) if (s.previousElementSibling.dataset.handover !== 'none') s.before(KS.el('div', { class: 'handover' }, KS.el('i')));
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const jump = (id, smooth) => {
    const t = document.getElementById(id); if (!t) return false;
    scrollTo({ top: id === 'opening' ? 0 : t.getBoundingClientRect().top + scrollY - nav.offsetHeight + (t.matches('main > section') ? 24 : 1),   /* 24: the seam's seal goes behind the bar, not half under it */ behavior: smooth && !reduced ? 'smooth' : 'auto' });
    return true;
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a || a.getAttribute('href').length < 2) return;
    const id = a.getAttribute('href').slice(1);
    if (jump(id, true)) { e.preventDefault(); try { history.replaceState(null, '', '#' + id); } catch (_) { location.hash = id; } }
  });
  addEventListener('load', () => { if (location.hash.length > 1) setTimeout(() => jump(location.hash.slice(1), false), 60); });
  addEventListener('hashchange', () => jump(location.hash.slice(1), false));
  const mark = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) {
      for (const a of links) {
        const on = a.getAttribute('href') === '#' + e.target.id;
        if (on) { a.setAttribute('aria-current', 'true'); strip.scrollTo({ left: a.offsetLeft - strip.clientWidth / 2 + a.offsetWidth / 2, behavior: reduced ? 'auto' : 'smooth' }); }
        else a.removeAttribute('aria-current');
      }
    }
  }, { rootMargin: '-45% 0px -50% 0px' });
  for (const s of $$('main > section[id]')) mark.observe(s);
  /* a section out of sight does not work: its CSS animations stand still (site.css .away) */
  const away = new IntersectionObserver((es) => { for (const e of es) e.target.classList.toggle('away', !e.isIntersecting); }, { rootMargin: '200px' });
  for (const s of $$('main > section')) away.observe(s);
}
