{
/* You decide. Two halves: `book` keeps the choices and talks to the db, the rest draws them.
   Rules of the book: nothing is written before the first confirmed read, nothing is written on load, one write at a time per document,
   the newest `at` wins between two devices, and a tap that is not stored is always shown as not stored. */
const { $, $$, el, reduced } = KS, root = $('#decide'), A = 'sections/decide/assets/', q$ = (s) => $(s, root);
const SLOW = 10000, NOTE_PAUSE = 900, DOUBLE = 450;
const words = (id) => String(id).replace(/[-_]+/g, ' ').replace(/^./, (c) => c.toUpperCase());
const dead = (code) => !['unavailable', 'resource_exhausted', 'quota_exceeded', 'invalid_argument'].includes(code) && code !== undefined;

/* ---------- the book ---------- */
const book = {
  mood: 'load', db: null, recs: new Map(), listen: () => {},
  get open() { return this.mood === 'ready'; },
  rec(id) { if (!this.recs.has(id)) this.recs.set(id, { options: [], note: '', at: '', want: 0, sent: 0, busy: false, wrong: '' }); return this.recs.get(id); },
  setMood(m) { if (this.mood !== 'visitor' && this.mood !== m) { this.mood = m; this.listen(); } },
  async start() {
    const slow = setTimeout(() => { if (this.mood === 'load') this.setMood('slow'); }, SLOW);
    const db = await KS.db().catch(() => null);
    if (!db) { clearTimeout(slow); this.setMood('nobody'); return; }
    this.db = db;
    const may = Promise.race([window.claude.use('user').then((u) => (u && u.can ? u.can('data.write') : null)).then((ok) => { if (ok === false) this.setMood('visitor'); }).catch(() => {}), new Promise((ok) => setTimeout(ok, 4000))]);
    const fail = () => { clearTimeout(slow); this.setMood('gone'); };
    ideas.start(db);
    db.collection('choices').onSnapshot((snap) => {
      const sure = !snap.metadata.fromCache, seen = new Set();
      for (const d of snap.docs) { seen.add(d.id); this.take(d.id, d.data(), sure); }
      if (sure) {
        for (const [id, r] of this.recs) if (!seen.has(id) && !r.busy && r.want === r.sent) Object.assign(r, { options: [], note: '', stored: null });
        clearTimeout(slow); may.then(() => this.setMood('ready'));
      }
      this.listen();
    }, fail);
    addEventListener('online', () => { for (const [id, r] of this.recs) if (r.wrong === 'retry') this.save(id); });
  },
  take(id, doc, sure) {                                  // a document as the db has it
    if (!doc) return;
    const r = this.rec(id), at = typeof doc.at === 'string' ? doc.at : '', mine = r.busy || r.want !== r.sent;
    r.stored = { options: Array.isArray(doc.options) ? doc.options.map(String) : [], note: typeof doc.note === 'string' ? doc.note : '', at };
    if ((mine || !sure) && at < r.at) return;            // our own newer tap is on its way, or this is an old copy
    if (mine && at > r.at) { r.sent = r.want; r.wrong = ''; }   // another device chose later: that one counts
    Object.assign(r, r.stored);
  },
  change(id, part) {
    if (!this.open) return false;
    const r = this.rec(id), now = Date.now(), last = Date.parse(r.at) || 0;
    Object.assign(r, part, { at: new Date(Math.max(now, last + 1)).toISOString() }); r.want++;
    this.save(id); return true;
  },
  async save(id) {
    const r = this.rec(id); if (r.busy) return;
    r.busy = true; r.wrong = '';
    while (r.want !== r.sent && !r.wrong) {
      const n = r.want, doc = { options: [...r.options], note: r.note, at: r.at }; this.listen();
      const code = await this.write(() => this.db.doc('choices/' + id).set(doc), () => { r.wrong = 'slow'; this.listen(); });
      if (r.wrong === 'slow') r.wrong = '';
      if (!code) { if (r.sent < n) r.sent = n; continue; }
      if (code === 'invalid_argument') {                 // no right to write: back to what is stored, look only from here on
        Object.assign(r, r.stored || { options: [], note: '', at: '' }); r.sent = r.want; this.setMood('visitor');
      } else { r.wrong = 'retry'; if (dead(code)) this.setMood('gone'); }
    }
    r.busy = false; this.listen();
  },
  async write(fn, onSlow) {                              // '' when stored, else the error code; one more try when the db is only out of breath
    const t = setTimeout(onSlow, SLOW);
    try {
      for (let i = 0; ; i++) {
        try { await fn(); return ''; } catch (e) {
          const code = (e && e.code) || 'unavailable';
          if (i || (code !== 'unavailable' && code !== 'resource_exhausted')) return code;
          await new Promise((ok) => setTimeout(ok, 500 + Math.random() * 900));
        }
      }
    } finally { clearTimeout(t); }
  },
};

/* ---------- his own ideas ---------- */
const ideas = {
  rows: new Map(),
  start(db) {
    this.col = db.collection('ideas');
    this.col.orderBy('at').onSnapshot((snap) => {
      const seen = new Set();
      for (const d of snap.docs) { seen.add(d.id); this.row(d.id, d.data() || {}, d.metadata && d.metadata.hasPendingWrites); }
      for (const [id, li] of this.rows) if (!seen.has(id)) { li.remove(); this.rows.delete(id); }
    }, () => this.say('The list of ideas can’t be reached now.'));
  },
  row(id, d, wet) {
    let li = this.rows.get(id);
    if (!li) {
      li = el('li'); li.box = el('input', { type: 'checkbox' }); li.name = el('span'); li.append(el('label', {}, li.box, li.name));
      li.box.addEventListener('change', async () => {
        li.box.disabled = true; const done = li.box.checked;
        const code = await book.write(() => this.col.doc(id).update({ done }), () => this.say('Not saved yet. Still trying.'));
        li.box.disabled = !book.open; if (code) { li.box.checked = !done; li.classList.toggle('done', !done); this.say('That was not saved. Try once more.'); } else this.say('Saved.');
      });
      this.rows.set(id, li); q$('.ideas').append(li);
    }
    li.name.textContent = typeof d.text === 'string' ? d.text : ''; li.classList.toggle('done', !!d.done); li.classList.toggle('wet', !!wet);
    li.box.checked = !!d.done; if (!wet) li.box.disabled = !book.open; li.box.setAttribute('aria-label', 'Strike out: ' + li.name.textContent);
  },
  say(t) { q$('.heard').textContent = t; },
  async add() {
    const input = q$('#decide-idea'), button = q$('form button'), text = input.value.trim();
    if (!text || !book.open || button.disabled) return;
    this.busy = button.disabled = true; this.say('Saving…');
    const ref = this.col.doc(), doc = { text, done: false, at: new Date().toISOString() };      // one fresh id: a second try can never make two
    const code = await book.write(() => ref.set(doc), () => this.say('Not saved yet. Still trying.'));
    this.busy = false; button.disabled = !book.open;
    if (code === 'invalid_argument') { book.setMood('visitor'); this.say(''); return; }
    if (code) { this.say('That idea was not saved. Your words are still in the field: try once more.'); return; }
    if (input.value.trim() === text) { input.value = ''; draft(''); } this.say('Saved. It is on the list.');
  },
};
const draft = (v) => { try { if (v === undefined) return localStorage.getItem('ks-idea') || ''; v ? localStorage.setItem('ks-idea', v) : localStorage.removeItem('ks-idea'); } catch (_) { /* no storage here */ } return ''; };

/* ---------- the table ---------- */
let Q = [], at = -1, moved = false, noteTimer = 0;
const max = (q) => (q.multi ? q.max || q.options.length : 1);
const picks = (q) => book.rec(q.id).options.filter((o) => q.options.some((x) => x.id === o));
const count = () => Q.filter((q) => picks(q).length).length;

const MOODS = {
  load: '', ready: '',
  slow: 'The saved choices can’t be reached yet. Look at the cards meanwhile. A tap is not saved.',
  gone: 'The saved choices can’t be reached now. A tap is not saved. Open the page again to go on.',
  visitor: 'Only the maker of Knight Shift puts seals on these cards. Go through them all the same: this is what may come next.',
  nobody: 'Only the maker of Knight Shift puts seals on these cards. Go through them all the same: this is what may come next. (Are you the maker? Sign in to Claude first.)',
};

function card(q, o, i) {
  const pic = o.picture ? el('img', { src: o.picture, alt: '', width: 720, height: 720, decoding: 'async', draggable: false }) : el('span', { class: 'blank' });
  if (o.picture && /^(#[0-9a-f]{6} ?){3}$/i.test(o.tone || '')) pic.style.background = `linear-gradient(${o.tone.split(' ').join(',')})`;   // assets/questions.json `tone` (work/tones.py): no blank blue card while the picture comes
  pic.onerror = () => pic.replaceWith(el('span', { class: 'blank' }));
  const b = el('button', { class: 'card', type: 'button' },
    el('span', { class: 'cut' }, el('span', { class: 'cut' }, el('span', { class: 'cut leafs' }, pic, el('span', { class: 'plate' }, el('b', { text: o.label || words(o.id) }), el('span', { text: o.text || '' }))))),
    el('span', { class: 'wax' }));
  b.dataset.id = o.id; b.style.setProperty('--tilt', [-1.6, 1.1, -.7, 1.7][i % 4] + 'deg'); b.setAttribute('aria-pressed', 'false');
  b.addEventListener('click', () => tap(q, o.id, b));
  return el('li', {}, b);
}

function tap(q, id, b) {
  const now = performance.now(); if (now - (b.last || -1e9) < DOUBLE) return; b.last = now;     // a double tap is one tap
  moved = true;
  if (!book.open) {
    const m = q$('.mood'); if (book.mood === 'load') say('One moment. The choices made so far are still on their way.');
    shake(b); if (!m.hidden && !reduced) m.animate([{ scale: 1 }, { scale: 1.05 }, { scale: 1 }], 320);
    return;
  }
  const have = picks(q), on = have.includes(id), first = !have.length;
  if (!on && q.multi && have.length >= max(q)) { say(`${max(q)} seals are all you have here. Tap a sealed card to take one back.`); shake(b); return; }
  book.change(q.id, { options: on ? have.filter((x) => x !== id) : q.multi ? [...have, id] : [id] });
  if (!on) stamp(b, first ? q$('.rim').children[at] : null);
}
const shake = (b) => { if (!reduced) b.animate([{ translate: 0 }, { translate: '-7px' }, { translate: '6px' }, { translate: '-3px' }, { translate: 0 }], 300); };
function stamp(b, slot) {                                // the seal comes down on the card, the card gives, and the first one flies to its place in the rim
  if (reduced) return;
  const wax = $('.wax', b);
  wax.animate([{ scale: 2.6, opacity: 0, rotate: '18deg' }, { scale: 2.1, opacity: 1, rotate: '12deg', offset: .25, easing: 'cubic-bezier(.7,0,1,.6)' }, { scale: .86, rotate: '-10deg', offset: .62, easing: 'ease-out' }, { scale: 1.06, offset: .8 }, { scale: 1 }], 460);
  b.animate([{ translate: 0 }, { translate: 0, offset: .56 }, { translate: '0 9px', offset: .66 }, { translate: 0 }], { duration: 460, easing: 'ease-out' });
  const ring = el('span', { class: 'wax' }); ring.style.cssText = 'background:none;border-radius:50%;box-shadow:0 0 0 5px #ffe09a,0 0 26px 10px rgba(255,190,80,.8);opacity:0'; b.append(ring);
  ring.animate([{ scale: .6, opacity: 0 }, { scale: .7, opacity: 1, offset: .05 }, { scale: 1.9, opacity: 0 }], { duration: 520, delay: 280, easing: 'ease-out' }).onfinish = () => ring.remove();
  if (!slot) return;
  const from = wax.getBoundingClientRect(), i = $('i', slot), to = slot.getBoundingClientRect(), dx = from.x + from.width / 2 - to.x - to.width / 2, dy = from.y + from.height / 2 - to.y - to.height / 2, k = wax.offsetWidth / to.width / 1.14;
  slot.style.zIndex = 3;
  i.animate([{ translate: `${dx}px ${dy}px`, scale: k, opacity: 0 }, { opacity: 1, offset: .12 }, { translate: `${dx * .4}px ${dy * .35 - 60}px`, scale: k * .8, offset: .5 }, { translate: '0 0', scale: 1.25, offset: .9 }, { translate: '0 0', scale: 1 }], { duration: 760, delay: 420, easing: 'ease-in-out', fill: 'backwards' }).onfinish = () => { slot.style.zIndex = ''; };
}
const say = (t, bad, again) => { const p = q$('.say'); p.classList.toggle('bad', !!bad); if (p.firstElementChild.textContent !== t) p.firstElementChild.textContent = t; q$('.again').hidden = !again; };

function go(n, byHand) {
  n = Math.max(0, Math.min(Q.length, n)); if (byHand) { moved = true; flushNote(); }
  if (n === at) return;
  const dir = n < at ? -1 : 1, first = at < 0; at = n;
  const end = n === Q.length, play = q$('.play'), scroll = q$('.scroll');
  play.hidden = end; scroll.hidden = !end; say('');
  if (!end) {
    const q = Q[n], tray = q$('.cards');
    q$('.ask h3').textContent = q.title; q$('.ask p').textContent = q.text || '';
    tray.className = 'cards' + (q.multi ? '' : ' one'); tray.replaceChildren(...q.options.map((o, i) => card(q, o, i))); tray.scrollLeft = 0;
    q$('.next').textContent = n === Q.length - 1 ? 'Read the scroll' : 'Next question'; q$('.back').disabled = n === 0;
    const r = book.rec(q.id); q$('#decide-note').value = r.note; note(!!r.note);
    few(); paint();
    const chosen = $('[aria-pressed="true"]', tray); if (chosen) centre(chosen, false);
    if (!first && !reduced) $$('li', tray).slice(0, 6).forEach((li, i) => li.animate([{ transform: `translate(${dir * 46}vw, 90px) rotate(${dir * 14}deg)`, opacity: 0 }, { opacity: 1, offset: .5 }, { transform: 'none', opacity: 1 }], { duration: 440, delay: i * 55, easing: 'cubic-bezier(.15,.8,.3,1)', fill: 'backwards' }));
    if (Q[n + 1]) for (const o of Q[n + 1].options.slice(0, 3)) if (o.picture) new Image().src = o.picture;
  } else {
    paint();
    if (!reduced) { const s = $('.sheet', scroll); s.animate([{ height: 0, paddingBlock: 0 }, { height: s.offsetHeight + 'px' }], { duration: 760, easing: 'cubic-bezier(.3,.7,.2,1)' }); }
  }
  if (byHand) {
    const h = q$(end ? '.sheet h3' : '.ask h3'), y = h.getBoundingClientRect().top;
    if (y < 60 || y > innerHeight * .6) scrollTo({ top: root.getBoundingClientRect().top + scrollY - 51, behavior: reduced ? 'auto' : 'smooth' });
    h.focus({ preventScroll: true });
  }
}
const few = () => { const t = q$('.cards'); if (!t.children.length) return; t.classList.remove('few'); const w = t.firstElementChild.offsetWidth, gap = parseFloat(getComputedStyle(t).columnGap); t.classList.toggle('few', t.children.length * (w + gap) - gap + 48 <= t.clientWidth); arrows(); };
const arrows = () => { const t = q$('.cards'), [l, r] = $$('.move', root); l.disabled = t.scrollLeft < 8; r.disabled = t.scrollLeft > t.scrollWidth - t.clientWidth - 8; };
const centre = (b, smooth = true) => { const t = q$('.cards'), li = b.closest('li'); t.scrollTo({ left: li.offsetLeft + li.offsetWidth / 2 - t.clientWidth / 2, behavior: smooth && !reduced ? 'smooth' : 'auto' }); };

function paint() {                                       // patch what is on the table; nothing is rebuilt under his finger
  const m = q$('.mood'), look = !book.open; m.hidden = !MOODS[book.mood]; if (m.textContent !== MOODS[book.mood]) m.textContent = MOODS[book.mood];
  q$('.pen').hidden = look; if (look) note(false);
  const guest = book.mood === 'visitor' || book.mood === 'nobody';
  q$('form').hidden = guest; q$('.letter').hidden = guest && !ideas.rows.size; q$('#decide-idea').disabled = look; if (!ideas.busy) q$('form button').disabled = look; for (const li of ideas.rows.values()) li.box.disabled = look;
  q$('.leaf h3').textContent = guest ? 'The maker’s own ideas' : 'Your own idea';
  const n = count(), pill = q$('.pill'); pill.lastElementChild.textContent = `${n} of ${Q.length}`; pill.setAttribute('aria-label', `Your choices: ${n} of ${Q.length}`); pill.hidden = !book.open || onScreen;
  $$('.rim li', root).forEach((li, i) => {
    const b = li.firstElementChild, q = Q[i]; if (i === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    if (!q) return;
    const p = picks(q), r = book.rec(q.id); li.classList.toggle('done', !!p.length); li.classList.toggle('wet', r.want !== r.sent);
    b.setAttribute('aria-label', `Question ${i + 1}: ${q.title} ${p.length ? 'Chosen: ' + p.map((id) => name(q, id)).join(', ') : 'Not chosen yet'}`);
  });
  if (at === Q.length) { rows(); return; }
  const q = Q[at]; if (!q) return;
  const r = book.rec(q.id), p = picks(q), tray = q$('.cards');
  tray.classList.toggle('one', !q.multi && p.length > 0); tray.classList.toggle('wet', r.want !== r.sent);
  for (const b of $$('.card', tray)) { const i = p.indexOf(b.dataset.id); b.setAttribute('aria-pressed', String(i >= 0)); if (i >= 0) $('.wax', b).style.setProperty('--f', q.multi && max(q) <= 3 ? i + 2 : 1); }
  q$('.next').classList.toggle('lit', p.length >= max(q));
  const field = q$('#decide-note'); if (document.activeElement !== field && !noteTimer && field.value !== r.note) { field.value = r.note; if (r.note) note(true); }
  if (look) return;
  if (r.wrong === 'slow') say('Not saved yet. Still trying.', true);
  else if (r.wrong) say('Not saved.', true, book.open);
  else if (r.want !== r.sent) say('Saving…');
  else if (r.want) say(!p.length ? 'Saved. No card is sealed here now.' : q.multi && p.length < max(q) ? `Saved. You have ${max(q) - p.length} more seal${max(q) - p.length > 1 ? 's' : ''} here if you like.` : 'Saved.');
}
const name = (q, id) => { const o = q.options.find((x) => x.id === id); return (o && o.label) || words(id); };

function rows() {
  const list = q$('.rows'), known = new Set(Q.map((q) => q.id)), all = [...Q], look = !book.open, n = count();
  for (const [id, r] of book.recs) if (!known.has(id) && r.options.length) all.push({ id, title: words(id), options: r.options.map((o) => ({ id: o })), old: true });     // answered, and since taken out of questions.json
  q$('.sheet h3').textContent = look ? 'What the maker chose' : 'The scroll of the round table';
  q$('.sum').textContent = book.mood === 'nobody' ? 'Sign in to Claude to see the seals.' : n === Q.length ? (look ? 'Every question has its seal.' : 'Every question has its seal. The agents that build the game read this before they start on something new.') : `${n} of ${Q.length} questions have a seal.`;
  const keep = document.activeElement && document.activeElement.closest('.rows li'), focus = keep && keep.dataset.id;
  list.replaceChildren(...all.map((q) => {
    const r = book.rec(q.id), p = picks(q), pics = p.map((id) => q.options.find((x) => x.id === id).picture).filter(Boolean);
    const li = el('li', {}, el('div', { class: 'thumbs' }, ...(pics.length ? pics.map((src) => el('img', { src, alt: '', width: 64, height: 64 })) : [el('span', { class: 'none' })])),
      el('div', {}, el('h4', { text: q.title }), ...(p.length ? p.map((id, i) => el('b', { text: (p.length > 1 ? i + 1 + '. ' : '') + name(q, id) })) : [el('span', { class: 'un', text: 'No seal yet' })]),
        r.note ? el('q', { text: r.note }) : null, r.want !== r.sent ? el('em', { text: r.wrong === 'retry' ? 'Not saved' : 'Saving…' }) : null),
      look || q.old ? null : el('button', { class: 'btn', type: 'button', text: p.length ? 'Change' : 'Choose', onclick: () => go(Q.indexOf(q), true) }));
    li.dataset.id = q.id; if (li.lastElementChild.tagName === 'BUTTON') li.lastElementChild.setAttribute('aria-label', (p.length ? 'Change: ' : 'Choose: ') + q.title);
    return li;
  }));
  if (focus) { const b = $$('li', list).find((li) => li.dataset.id === focus)?.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
}

const note = (open) => { q$('.note').hidden = !open; q$('.pen').setAttribute('aria-expanded', String(open)); };
function flushNote() {
  clearTimeout(noteTimer); noteTimer = 0; const q = Q[at], v = q$('#decide-note').value.trim();
  if (q && book.open && v !== book.rec(q.id).note) book.change(q.id, { note: v, options: picks(q) });
}

/* the picture of the hall covers the stage from its lower edge; the seals follow the rim painted in it */
function place() {
  const s = q$('.stage'), W = s.clientWidth, H = s.clientHeight, ph = matchMedia('(max-width: 700px)').matches, [pw, pH, y0, k, most] = ph ? [900, 1900, 1794, 4.28e-4, 104] : [1920, 1200, 1131, 6.16e-4, 92];
  const u = Math.max(W / pw, H / pH), li = $$('.rim li', root), step = Math.min((W - 14) / li.length, most * u), slot = Math.min(step - 4, (ph ? 100 : 78) * u);
  root.style.setProperty('--slot', slot + 'px'); root.style.setProperty('--step', step + 'px'); root.style.setProperty('--rim', (pH - y0) * u + slot / 2 + 'px');
  li.forEach((e, i) => { const x = (i - (li.length - 1) / 2) * step; e.style.transform = `translate(${x}px, ${-(pH - y0) * u - k * x * x / u}px)`; });
  const lit = ph ? [[450, 170, 620]] : [[960, 40, 760], [205, 75, 420], [1712, 75, 420], [482, 318, 260], [1437, 318, 260]];      // the hearth and the candles: x, y, width of the glow in the picture
  $$('.fire', root).forEach((e, i) => { const f = lit[i]; e.hidden = !f; if (f) { e.style.transform = `translate(${W / 2 + (f[0] - pw / 2) * u}px, ${H - (pH - f[1]) * u}px) scale(${f[2] * u / 100})`; e.style.animationDelay = -i * .7 + 's'; } });
  few();
}

/* ---------- start ---------- */
let onScreen = false;
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (Q.length) q$('.pill').hidden = !book.open || onScreen; }).observe(root);
async function start() {
  Q = (await KS.json(A + 'questions.json')).filter((q) => q && q.id && Array.isArray(q.options));
  const rim = q$('.rim');
  Q.forEach((q, i) => rim.append(el('li', {}, el('button', { type: 'button', onclick: () => go(i, true) }, el('i')))));
  const end = el('button', { class: 'end', type: 'button', onclick: () => go(Q.length, true) }); end.setAttribute('aria-label', 'Read the scroll with all choices');
  end.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h12v16H6z"/><path d="M4 2.5h16v3.4H4zM4 18.1h16v3.4H4z"/><path d="M9 9.5h6M9 12h6M9 14.5h4"/></svg>'; rim.append(el('li', {}, end));
  book.listen = () => {
    if (book.open && !book.shown) { book.shown = true; if (!moved) { const i = Q.findIndex((q) => !picks(q).length); go(i < 0 ? Q.length : i); } }      // the first question without a seal
    paint();
  };
  go(0); place(); let was = ''; new ResizeObserver(([e]) => { const now = e.contentRect.width + ' ' + Math.round(e.contentRect.height / 4); if (now !== was) { was = now; requestAnimationFrame(place); } }).observe(q$('.stage'));
  book.start();
  if (!reduced) KS.visible(q$('.stage'), (e) => e.classList.add('live'), (e) => e.classList.remove('live'));
}
q$('.next').addEventListener('click', () => go(at + 1, true)); q$('.back').addEventListener('click', () => go(at - 1, true));
q$('.again').addEventListener('click', () => { if (Q[at]) book.save(Q[at].id); });
q$('.pen').addEventListener('click', () => { const open = q$('.note').hidden; note(open); if (open) q$('#decide-note').focus(); });
q$('#decide-note').addEventListener('input', () => { clearTimeout(noteTimer); noteTimer = setTimeout(flushNote, NOTE_PAUSE); });
q$('#decide-note').addEventListener('change', flushNote);
q$('.cards').addEventListener('scroll', arrows, { passive: true });
q$('.cards').addEventListener('keydown', (e) => {
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key], li = d && e.target.closest('li'), to = li && (d < 0 ? li.previousElementSibling : li.nextElementSibling);
  if (to) { e.preventDefault(); to.firstElementChild.focus({ preventScroll: true }); centre(to); }
});
for (const b of $$('.move', root)) b.addEventListener('click', () => { const t = q$('.cards'); t.scrollBy({ left: b.dataset.d * t.clientWidth * .7, behavior: reduced ? 'auto' : 'smooth' }); });
q$('form').addEventListener('submit', (e) => { e.preventDefault(); ideas.add(); });
q$('#decide-idea').addEventListener('input', (e) => draft(e.target.value)); q$('#decide-idea').value = draft();
KS.whenNear(root, () => start().catch((e) => { console.warn('decide', e); const m = q$('.mood'); m.hidden = false; m.textContent = 'The questions could not be loaded. Open the page again.'; }), 3200);
}
