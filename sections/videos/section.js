{
const { $, el, reduced, visible, whenNear } = KS, A = 'sections/videos/assets/', CH = 'https://www.youtube.com/@knightshiftdev', yt = (id) => id ? 'https://www.youtube.com/shorts/' + id : CH;
const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

whenNear($('#videos'), (e) => e.classList.add('near'), 1400);

/* ---------- 1. the theatre ---------- */
// file number, title, one sentence, YouTube id (none = link to the channel)
const PRE = '3D preview, made outside Unity', WEB = 'Browser game';
const FILMS = [
  [51, 'From a flat green floor to a living meadow', 'Tufts, clumps, colour, wind, and grass that bends round the knight.', 'PRPDUlNwmrw', PRE],
  [50, 'I had 20 AI agents work on my game in one night', 'What they built, and the one lock that made them all wait.', 'k-mJfFxqHOc', PRE],
  [49, '27 landmarks to find in my world', 'A ship in the dunes, a hut on frog legs, a tower that fell asleep on duty.', '22UslEIByjc', PRE],
  [48, 'Every monster in my game, now in 3D', 'All 19, from the goblin to Emberscale the Dragon.', 'Bq0CyLqvv-Q', PRE],
  [47, 'From 13 pixels wide to this: my knight', 'One knight through all the versions, until he walks, runs and swings a sword in 3D.', 'oFfRwQzTPuc', PRE],
  [46, 'My pixel game is now 3D', 'Six spots on the same map, first as pixels, then in 3D.', 'aN8V1U1W5BU', PRE],
  [41, 'My game before the HD remaster, and after', 'Six places filmed twice. The lava is worth the wait.', '', WEB],
  [40, 'Same places in my game, before and now', 'Same spot, same camera, same hour. Only the graphics changed.', 'Tu1ohLXesN0', WEB],
  [38, 'I mined 1,000 rocks to test my own drop rate', '19 gems, and one dry spell of 238 veins in a row.', 'CRioNlsaAGc', WEB],
  [36, 'Same village, every version of my game', 'One walk over the village square, from version 0.2 to 0.16.', 'LLrxLUSRd_k', WEB],
  [34, 'There are 10 fish in my game', 'The Moon Salmon only bites at night.', 'JcdO2ieUkyo', WEB],
  [25, 'Every outpost in my game has a beacon', 'Nine cold towers and a can of lantern oil. Light them all.', '', WEB],
  [20, 'I hid a dungeon under my village well', 'Climb down: new floors for every knight, and a mini-boss on each fifth.', '', WEB],
  [10, 'My game world got 100x bigger', 'From one valley to a whole land with 6,000 monsters in it.', '', WEB],
];
const REST = [['My whole world in 30 seconds'], ['Same game, redrawn from scratch'], ['This tree is worth 7x a normal one', 'yfTHnraRM8U'], ['Every region in my game has its own ore now', 'tvWkWm8hZko'], ['Level 99 now takes 6,994,087 XP', 'eNcRMha_YA8'], ['My knight finally holds the axe'], ['In my game, your horse can save your stuff', 'EH12xSnLrAI'], ['You can play my game right now, in your browser'], ['Same tree. Two axes.'], ['I added animals to my game'], ['My map is blank until you ride there'], ['Same plot. Level 1 vs level 5'], ['This horse cost 400 gold. Worth it?'], ['I hid 54 secrets in my game'], ['My world was empty, so I filled it'], ['Now you can dress your knight'], ['My browser game now works on your phone'], ['My mountains were flat. Now they have cliffs.'], ['I gave every boss a home'], ['My game finally has a title screen'], ['Every third night, this thing attacks my village'], ['Every boss in my game has last words'], ['Day and night in my game'], ['The grass in my game was boring'], ['How my medieval game started'], ['My game got a dragon'], ['The 4 bosses in my game'], ['From empty plot to my own manor'], ['I hid secret notes all over my game'], ['My game finally has a story'], ['I added a dodge roll to my game'], ['Is losing your loot on death too harsh?'], ['Should bosses have last words?']];
const root = $('#videos-cinema'), screen = $('#th-screen'), poster = $('#th-poster'), video = $('#th-video'), bar = $('#th-bar'), seek = $('#th-seek'), strip = $('#th-strip');
const N = FILMS.length, at = (n) => ((n % N) + N) % N, src = (n) => A + FILMS[at(n)][0] + '.jpg';
let cur = 3, turn = 0, idle = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, reduced ? 0 : ms));
const slides = FILMS.map(([, title], i) => { const b = el('button', { type: 'button', onclick: () => go(i) }, el('img', { src: src(i), alt: '', loading: 'lazy', width: 92, height: 164 })); b.setAttribute('aria-label', title); strip.append(el('li', {}, b)); return b; });
const leans = ['c', 'a', 'b', 'd'].map((k, j) => { const step = [-2, -1, 1, 2][j], b = el('button', { type: 'button', class: 'th-lean ' + k, onclick: () => go(cur + step) }, el('img', { alt: '', width: 540, height: 960, loading: 'lazy' })); b.step = step; $('#th-leans').append(b); return b; });
for (const [title, id] of REST) $('#th-rest').append(el('li', {}, el('a', { href: yt(id), text: title })));
const bill = () => {
  const [, title, text, id, kind] = FILMS[cur];
  poster.src = src(cur); $('#th-kind').textContent = kind; $('#th-title').textContent = title; $('#th-text').textContent = text; $('#th-play-text').textContent = 'Play: ' + title;
  const a = $('#th-link'); a.href = yt(id); a.textContent = id ? 'Watch on YouTube' : 'Find it on the channel';
  for (const b of leans) { const n = at(cur + b.step); b.firstChild.src = src(n); b.setAttribute('aria-label', (b.step < 0 ? 'Earlier film: ' : 'Next film: ') + FILMS[n][1]); }
  slides.forEach((b, i) => i === cur ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
};
const centre = () => { const li = slides[cur].parentNode; strip.scrollTo({ left: li.offsetLeft - strip.clientWidth / 2 + li.offsetWidth / 2, behavior: reduced ? 'auto' : 'smooth' }); };
const stop = () => { video.pause(); video.hidden = true; bar.hidden = true; root.classList.remove('on', 'paused'); if (video.getAttribute('src')) { video.removeAttribute('src'); video.load(); } };
// the curtain closes, the film is changed behind it, the curtain opens
async function go(n, play = root.classList.contains('on')) {
  const my = ++turn; cur = at(n); video.pause(); screen.classList.add('shut'); await wait(520); if (my !== turn) return;
  stop(); bill(); centre(); await poster.decode().catch(() => {}); if (my !== turn) return;
  screen.classList.remove('shut'); if (play) start();
}
async function start() {
  video.src = A + FILMS[cur][0] + '.mp4'; video.hidden = false; bar.hidden = false; root.classList.add('on'); root.classList.remove('paused'); wake();
  try { await video.play(); } catch (e) { if (e.name !== 'AbortError') root.classList.add('paused'); }
}
const toggle = () => { if (video.hidden) return start(); video.paused ? video.play().catch(() => {}) : video.pause(); };
const wake = () => { root.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => root.classList.add('idle'), 2600); };
const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
$('#th-play').onclick = () => { if (root.classList.contains('idle') && !video.paused && KS.phone) return wake(); toggle(); };
$('#th-next').innerHTML = svg('M6 5l9 7-9 7zM18.5 5v14'); $('#th-next').onclick = () => go(cur + 1);
$('#th-pause').onclick = toggle;
$('#th-mute').onclick = () => { video.muted = !video.muted; };
$('#th-full').innerHTML = svg('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5');
$('#th-full').onclick = async () => { try { if (document.fullscreenElement) await document.exitFullscreen(); else if (screen.requestFullscreen) await screen.requestFullscreen(); else video.webkitEnterFullscreen(); } catch (_) { try { video.webkitEnterFullscreen(); } catch (__) { $('#th-full').hidden = true; } } };
const face = () => { root.classList.toggle('paused', video.paused && !video.hidden); const p = $('#th-pause'); p.innerHTML = video.paused ? svg('M7 4l12 8-12 8z') : svg('M8 5v14M16 5v14'); p.setAttribute('aria-label', video.paused ? 'Play' : 'Pause'); const m = $('#th-mute'); m.innerHTML = svg('M4 9v6h4l5 4V5L8 9z' + (video.muted ? 'M17 9l5 6M22 9l-5 6' : 'M17 8.5a5 5 0 010 7M19.5 6a8.5 8.5 0 010 12')); m.setAttribute('aria-label', video.muted ? 'Sound on' : 'Sound off'); };
for (const e of ['play', 'pause', 'volumechange']) video.addEventListener(e, face); face();
video.addEventListener('timeupdate', () => { const k = video.duration ? video.currentTime / video.duration : 0; if (!seek.matches(':active')) seek.value = k * 1000; seek.style.setProperty('--p', seek.value / 10 + '%'); const t = clock(video.currentTime); if ($('#th-time').textContent !== t) $('#th-time').textContent = t; });
seek.addEventListener('input', () => { if (video.duration) video.currentTime = seek.value / 1000 * video.duration; seek.style.setProperty('--p', seek.value / 10 + '%'); wake(); });
video.addEventListener('ended', () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); go(cur + 1, false); });
video.addEventListener('error', () => { if (video.getAttribute('src')) stop(); });
for (const e of ['pointermove', 'pointerdown', 'keydown']) screen.addEventListener(e, wake);
screen.addEventListener('keydown', (e) => { if (e.target === seek) return; if (e.key === 'ArrowRight') go(cur + 1); if (e.key === 'ArrowLeft') go(cur - 1); });
{ let x = null, y = 0; screen.addEventListener('touchstart', (e) => { x = e.target === seek ? null : e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
  screen.addEventListener('touchend', (e) => { if (x === null) return; const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; x = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { e.preventDefault(); go(cur + (dx < 0 ? 1 : -1)); } }); }
visible(screen, () => {}, () => { if (!document.fullscreenElement) video.pause(); });
whenNear(root, () => { bill(); const li = slides[cur].parentNode; strip.scrollLeft = li.offsetLeft - strip.clientWidth / 2 + li.offsetWidth / 2; });

/* ---------- 2. the workshop: rooms in the order of the picture (assets/workshop.webp: 4 x 5, wide rooms take two) ---------- */
// name, number, its unit, text, what went wrong. Every number is counted from the files or taken from the agent's own report.
const ROOMS = [
  [1, 'The human', '1', 'human', 'Decides what Knight Shift should be, looks at every picture and says what stays. Writes no code.'],
  [1, 'The lead', '15', 'packages joined into one game', 'An agent too. Reads what the others hand in, fits it together and sends back what does not fit. Each box is one package.'],
  [0, 'The land', '1,288,029', 'squares one can walk to', 'Hills, cliffs, rivers and lava. A test walked from the village to every single square, and none was cut off.'],
  [0, 'The light', '17:00', 'golden hour begins', 'Sun, fog, rain and stars. The sun goes at eight, then comes the blue hour, then the moon.'],
  [0, 'Grass and trees', '163', 'models of plants', 'Oaks, palms, ferns, reeds. The grass leans with the wind and bends round the knight.'],
  [0, 'The houses', '90', 'models for the village', 'The inn, the mill, cottages, market stalls, and fields with real rows of wheat.'],
  [0, 'The monsters', '19', 'kinds, from goblin to dragon', 'They walk, wind up, strike and fall. 6,306 of them have a home on the map.'],
  [0, 'The people', '18', 'villagers, and one knight', 'Built from loose parts that swing at the joints. Another agent painted 25 faces that blink and talk.'],
  [0, 'The landmarks', '27', 'kinds to find', 'The lighthouse, the fallen Colossus, the Ice Spire, and a hut that stands on frog legs.'],
  [0, 'The animals', '22', 'sorts, tame and wild', 'Horses, hens, foxes, an owl. Walk too close and one of them warns the whole herd.'],
  [0, 'The windows', '113', 'icons', 'Bag, map, journal, crafting and shop, all framed in brass.', 'On the first run in Unity every letter came out as garbage. Five minutes later they were letters again.'],
  [0, 'The sound', '61', 'sounds, worked out in code', 'Steps, swords, crickets and four pieces of music.', 'This agent has no ears. It checked its work by looking at pictures of the sound.'],
  [0, 'The tests', '345', 'checks for the rooms alone', 'A stand-in for Unity plays the game without drawing it: a test knight tries every door and walks into every wall.'],
  [0, 'The speed', '122', 'frames a second, best run so far', 'Makes far trees simpler and leaves out what nobody sees. Unity itself did the measuring.'],
  [1, 'The Undercroft', '57', 'models for the dungeon', 'It lies under the village well: cellars, a drowned crypt, an archive. Lantern 15 still burns down here.'],
  [1, 'The night of the lock', '10', 'minutes in line', 'Only one heavy job may run at a time, so there is a lock.', 'One night a helper program kept the key, and every agent stood waiting at a door that nobody was using.'],
];
const rooms = $('#sh-rooms'); let col = 0, row = 0;
const cells = ROOMS.map(([wide, name, , , , wrong], i) => {
  const b = el('button', { type: 'button', class: 'sh-room' + (wide ? ' wide' : '') + (wrong ? ' oops' : ''), onclick: () => pick(i) }, el('span', { text: name }));
  b.style.backgroundPosition = (wide ? col / 2 * 100 : col / 3 * 100) + '% ' + row * 25 + '%'; col += wide ? 2 : 1; if (col > 3) { col = 0; row++; }
  rooms.append(b); return b;
});
const pick = (i) => {
  const [, name, num, unit, text, wrong] = ROOMS[i]; cells.forEach((b, k) => b.setAttribute('aria-pressed', k === i));
  $('#sh-name').textContent = name; $('#sh-num').textContent = num; $('#sh-unit').textContent = unit; $('#sh-text').textContent = text; const w = $('#sh-wrong'); w.hidden = !wrong; w.textContent = wrong || '';
};
rooms.addEventListener('keydown', (e) => { const i = cells.indexOf(document.activeElement), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && cells[i + d]) { e.preventDefault(); cells[i + d].focus(); pick(i + d); } });
pick(0);

/* ---------- 3. the road: x and y of each milestone and of its lantern in assets/road.webp, printed by work/scenes/road.js ---------- */
const STONES = [[0.6756, 0.1096, 0.6595, 0.0617], [0.4725, 0.207, 0.4887, 0.1592], [0.521, 0.3043, 0.5049, 0.2577], [0.379, 0.3897, 0.3951, 0.3424], [0.6189, 0.5032, 0.6028, 0.4643], [0.5249, 0.5999, 0.541, 0.5522], [0.5899, 0.6985, 0.5738, 0.6513], [0.338, 0.7949, 0.3541, 0.7459], [0.4561, 0.8886, 0.44, 0.841]];
const ROAD = [
  ['built', 'The browser game', 'Version 0.17 is online and free. The HD version, 0.18, is drawn and waits for its turn.', 'https://knightshiftdev-lab.github.io/game/', 'Play it'],
  ['built', 'It runs in Unity', 'The old world stands in 3D, and the knight walks through it.'],
  ['built', 'Somebody lives there', '19 kinds of monster, villagers, animals, roads, and 17 rooms to walk into.'],
  ['now', 'A land to get lost in', 'Gorges, mountains of 600 to 1,200 metres, and a map four times as big.', '#map', 'Look round'],
  ['now', 'Crownhaven', 'The capital on its rock, seven terraces up, a light in every window.', '#city', 'Go there'],
  ['now', 'Six heroes', 'They stand, walk and fight in pictures. One of them comes first.', '#decide', 'Choose who'],
  ['after', 'The rules move over', 'Chopping, fishing, fighting, saving. The browser game has them, the 3D world does not yet.'],
  ['after', 'What you choose', 'Raid Night, dragon riding, your own castle, ships, pets.', '#decide', 'Have your say'],
  ['after', 'The gate opens', 'A 3D version that everybody can play.'],
];
const WORD = { built: 'Built', now: 'Being built', after: 'Comes after' };
ROAD.forEach(([state, name, text, href, go], i) => {
  const li = el('li', { class: state + (i % 2 ? ' left' : '') + (i ? '' : ' first') + (i === 8 ? ' last' : '') }, el('div', { class: 'rd-sign' }, el('p', { class: 'label', text: WORD[state] }), el('h3', { text: name }), el('p', { text }), href && el('a', { href, text: go })));
  const [x, y, lx, ly] = STONES[i]; li.style.setProperty('--x', x); li.style.setProperty('--y', y); $('#rd-stones').append(li);
  if (state !== 'after') { const g = el('li', { class: 'rd-glow ' + state }); g.setAttribute('aria-hidden', 'true'); g.style.setProperty('--lx', lx); g.style.setProperty('--ly', ly); $('#rd-stones').append(g); }
});

// The knight keeps to the middle of the screen while the page moves; the road's curve is the one in work/scenes/road.js (118 m long, 36 m wide)
{
  const LEN = 118, WIDE = 36, curve = (s) => .5 + (Math.sin(s * .105 + .4) * 3.3 + Math.sin(s * .043) * 1.1) / WIDE;
  const land = $('.rd-land', $('#videos-road')), man = $('#rd-knight'), pic = man.firstElementChild, glows = [...land.querySelectorAll('.rd-glow')];
  let s = 5, back = 0, raf = 0;
  const goal = () => { const r = land.getBoundingClientRect(); return Math.max(5, Math.min(109, (innerHeight * .5 - r.top) / r.height * LEN)); };
  const draw = () => {
    const h = land.clientHeight, rw = land.querySelector('img').clientWidth;
    man.style.transform = `translate(${land.clientWidth / 2 + (curve(s) - .5) * rw}px, ${s / LEN * h}px)`;
    pic.style.setProperty('--f', Math.floor(s / .3) % 8); pic.style.setProperty('--b', back); man.style.setProperty('--dark', Math.max(0, Math.min(1, (s - 45) / 30)));
    for (const g of glows) g.classList.toggle('lit', reduced || s / LEN > +g.style.getPropertyValue('--y') - .012);
  };
  const step = () => { const d = goal() - s; if (Math.abs(d) > .05) { back = d < 0 ? 1 : 0; s += Math.sign(d) * Math.min(Math.abs(d), Math.max(.06, Math.abs(d) * .07)); draw(); } raf = requestAnimationFrame(step); };
  glows.forEach((g) => g.style.setProperty('--y', g.previousElementSibling.style.getPropertyValue('--y')));
  draw(); addEventListener('resize', draw);
  if (!reduced) visible(land, () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(step); }, () => cancelAnimationFrame(raf));
}
for (const id of ['videos-cinema', 'videos-made']) { const e = document.getElementById(id); visible(e, () => e.classList.add('live'), () => e.classList.remove('live')); }
}
