{
/* Monsters: a book. One page per monster, the model itself on the page (three.js), moved by the same sums as the game's KnightMonsterVisual.cs.
   Facts (names, places, numbers, quotes) are the browser game's own data. Models: assets/m-<id>.json (work/pack.py). Pictures and silhouettes: assets/atlas.webp (work/shots.py). */
const { $, el, reduced, phone } = KS, A = 'sections/monsters/assets/';
const sec = $('#monsters'), book = $('#mon-book'), canvas = $('#mon-canvas'), pic = $('#mon-pic'), rail = $('#mon-rail'), frame = $('#mon-frame'), tip = $('#mon-tip');
/* where each one lives: cell of assets/homes.webp (work/homes.py: the game's own region pictures, blurred) and the kind of ground it stands on */
const HOME = { goblin: [0, 'grass'], ashgoblin: [1, 'ash'], wolf: [2, 'stone'], icewolf: [3, 'snow'], spider: [4, 'web'], sandspider: [5, 'sand'], skeleton: [6, 'flag'], mummy: [5, 'sand'], ogre: [2, 'stone'], frosttroll: [3, 'snow'], wisp: [9, 'flag'], boneguard: [9, 'flag'], mimic: [9, 'flag'], ledgerkeeper: [9, 'flag'], sergeant: [9, 'flag'], grukk: [8, 'grass'], morg: [2, 'stone'], fallen: [6, 'flag'], dragon: [7, 'lava'] };
const GROUND = { grass: ['#5d8a3a', '#6b5137', '#7d8794'], ash: ['#51464b', '#2e2629', '#6a5f63'], stone: ['#8d8a84', '#5e5a55', '#a6a39b'], snow: ['#eef3fa', '#9fb6cf', '#c9d8ea'], web: ['#46503f', '#2c2a24', '#5d6356'], sand: ['#dcc086', '#b39256', '#c9ad78'], flag: ['#6f6b74', '#3c3a44', '#8a8690'], lava: ['#2f2426', '#170f10', '#40302f'] };
const webgl = () => { try { const c = document.createElement('canvas'), g = window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')); if (g) { const x = g.getExtension('WEBGL_lose_context'); x && x.loseContext(); } return !!g; } catch (e) { return false; } };

/* id, name, kind line, where, what it does, how to beat it, [health, hit, xp, gold], drop, warden glow (the game's own light colours), height in metres, movement kind */
const M = [
  ['goblin', 'Goblin', 'Monster', 'Goblin Woods, east of the river, and the Wildwood', 'Small, green and loud. The Hush has made the goblins wild, and Old Aldric wants five of them gone before he trusts you with anything bigger.', 'Get a better sword from Brenna, and take fish to eat when you are hurt.', [12, 2, 10, '2 to 5'], 'A bone, one time in four', 0, 1.4, 'goblin'],
  ['ashgoblin', 'Ash Goblin', 'Monster', 'The Ashlands', 'A goblin with a torch, a helmet and a sack that is never his own. One job on the board reads: "Ash goblins nicked my coal again. Six of them. Get it back, or get even."', 'A little tougher than his green cousin and he hits for 3. The same sword and the same fish will do.', [16, 3, 14, '3 to 6'], 'A bone, one time in four', 0, 1.64, 'goblin'],
  ['wolf', 'Wolf', 'Monster', 'Troll Mountains, the south Meadows and the Wildwood', 'Fast, and it sees you from further off than a goblin does. At night every monster sees 40% further still.', 'It carries no gold at all, but six in ten leave a pelt. Lose it and it heals, so finish what you start.', [18, 3, 16, 'none'], 'A pelt, six times in ten', 0, 1.58, 'wolf'],
  ['icewolf', 'Ice Wolf', 'Monster', 'The Frostlands', 'The fastest thing in this book. No common monster notices you from further away, and it bites harder than the grey wolf.', 'You will not outwalk it. Stand, strike, eat fish.', [22, 4, 20, 'none'], 'A pelt, six times in ten', 0, 1.69, 'wolf'],
  ['spider', 'Giant Spider', 'Monster', 'The Darkwood and the Swamp', 'Bites harder than a wolf and sees worse than anything else above ground, so you can pass closer than you would like to.', 'Go round it by day if you are low on fish. At night it sees 40% further, like everything else.', [16, 4, 18, '1 to 3'], 'A bone, one time in ten', 0, 1.36, 'spider'],
  ['sandspider', 'Sand Spider', 'Monster', 'The Desert', 'The desert cousin: quicker, and it bites for 5. It shares the sand with the mummies.', 'It still sees badly. Keep your distance and choose your own moment.', [18, 5, 21, '1 to 4'], 'A bone, one time in ten', 0, 1.41, 'spider'],
  ['skeleton', 'Skeleton', 'Monster', 'The Ruins', 'Slow, patient and still in uniform. The Ruins are where the old Watch never clocked off.', 'It is slower than a goblin, so you choose when the fight starts. Seven in ten leave a bone.', [28, 5, 28, '4 to 9'], 'A bone, seven times in ten', 0, 2.12, 'skeleton'],
  ['mummy', 'Mummy', 'Monster', 'The Desert', 'A skeleton with better wrapping and a harder hit. As slow as a troll.', 'Walk away when you need to: nothing in the sand is slower. Come back with fish.', [32, 6, 32, '5 to 11'], 'A bone, seven times in ten', 0, 2.19, 'skeleton'],
  ['ogre', 'Troll', 'Monster', 'Dragon Peak, and the wild Swamp, mountains and Ashlands', 'Nearly three metres of troll with a club to match. Slow, but one hit takes 8.', 'Nothing above ground walks slower. Bring armor, and expect them to be tougher the further you are from the village.', [50, 8, 50, '8 to 16'], 'A pelt, half the time', 0, 2.93, 'ogre'],
  ['frosttroll', 'Frost Troll', 'Monster', 'The Frostlands', 'The toughest common monster in the game: 58 health and a club of ice that hits for 9.', 'It is no faster than a troll. Armor first, then patience.', [58, 9, 58, '9 to 18'], 'A pelt, half the time', 0, 3.04, 'ogre'],
  ['wisp', 'Hush Wisp', 'The Undercroft', 'The Undercroft under the village well, from the first floor down', 'A teardrop of dusk smoke round a heart of lantern glass. It stretches forward and its heart burns white to strike.', 'Down there a monster has to see you first, then follows you two seconds round a corner. Ten health: one good blow.', [10, 3, 14, '2 to 4'], '', 0, 1.8, 'wisp'],
  ['boneguard', 'Boneguard', 'The Undercroft', 'The Undercroft, from floor 3', 'A skeleton of the fifth watch still at its post: kettle helm, faded tabard with the gold lantern, tower shield, and a halberd with the watch lantern on its hook.', 'It chops the halberd down to strike, and it is slow. Half of them leave a bone.', [30, 5, 30, '3 to 8'], 'A bone, half the time', 0, 2.36, 'skeleton'],
  ['mimic', 'Lantern Mimic', 'The Undercroft', 'The Undercroft, from floor 5', 'An iron floor lantern with amber panes, until it wakes. Then it stands on four iron legs, the panes become a grin, and it flips its cap open on a row of teeth. Tap it.', 'It only wakes when you are about two steps away, and then it is as fast as a wolf and hits for 7. Be wary of lanterns.', [26, 7, 36, '8 to 16'], '', 0, 2.09, 'mimic'],
  ['ledgerkeeper', 'The Ledger Keeper', 'Guard of the stairs', 'The Undercroft, floor 5, and every tenth floor after it', 'The clerk of the fifth shift, still filing. Old Aldric: "He hits like an overdue bill. Roll."', 'Bring sword and armor level 8. When the ring shows on the floor, roll out of it. Relieved, he leaves you half of page 8: the Ledger Page, 10% more experience.', [260, 9, 400, '150'], '2 gems and the Ledger Page', '255,200,120', 3.42, 'ledgerkeeper'],
  ['sergeant', 'Sergeant of the Fifth', 'Guard of the stairs', 'The Undercroft, floor 10, and every tenth floor after it', 'He has the last page of the ledger, and he never lets go. Over four metres of boneguard with a crest.', 'Old Aldric: "Take fish. Then more fish." Relieved, he hands over the last page and the Warden\'s Buckle: 10% less damage taken.', [420, 12, 700, '260'], '3 gems and the Warden\'s Buckle', '255,200,120', 4.17, 'skeleton'],
  ['grukk', 'Goblin King Grukk', 'Warden of the Gate', 'His camp at the far end of the east road', 'He guards a gate that fell down years ago. He never turned bad. He was just never relieved. A note from his cook: "Grukk, please stop shouting \'Halt!\' at the pigeons."', 'He hits hard, so get armor first: sword level 3, armor level 2. When a red ring shows on the ground, roll out of it with Q.', [120, 6, 150, '60'], '1 gem and his Watch Badge', '255,200,120', 2.95, 'goblin', 1],
  ['morg', 'Morg the Stone Troll', 'Warden of the Stone', 'Troll Mountains, north and then west', 'He was told to hold the Stone. He is still holding it. Scratched into the rock nearby: "Morg was here. Morg is STILL here."', 'Sword level 6, armor level 5. Every four seconds he winds up for a slam that hurts double: leave the ring before it lands.', [240, 10, 320, '120'], '2 gems and his Watch Badge', '255,200,120', 4.47, 'ogre', 1],
  ['fallen', 'The Fallen Knight', 'Warden of the Oath', 'The Ruins, south and then west', 'A knight who still keeps his oath. He kept it longer than the king kept his kingdom. Tell him the war is over.', 'The quickest of the four. Sword level 6, armor level 6, and roll when the ring shows: you take no damage for almost half a second.', [290, 10, 520, '200'], '3 gems and his Watch Badge', '190,120,255', 3.73, 'knight', 1],
  ['dragon', 'Emberscale the Dragon', 'Warden of the Flame', 'Dragon Peak, the black mountain to the northeast', 'Nine metres of dragon keeping the Flame. A scorched sign below the peak: "Emberscale: keep the fire in. Do NOT sit on it."', 'Do not go up there without the finest gear: sword and armor level 8 if you can. A slam costs you 36. The daily board pays gems.', [650, 18, 1000, '400'], '6 gems and the last Watch Badge', '255,120,60', 4.26, 'dragon', 1],
];
const N = M.length, COLS = 5, cell = (i) => `${(i % COLS) / (COLS - 1) * 100}% ${Math.floor(i / COLS) / 3 * 100}%`;
let SPAN = null;   // metres across each atlas cell (assets/atlas.json), for the size drawing
let cur = -1, stage = null, model = null, wants = 0, dragged = false;

/* ---------- the page ---------- */
const railBtns = M.map((m, i) => {
  const b = el('button', { type: 'button', class: 'mon-tab' + (m[11] ? ' warden' : ''), onclick: () => open(i) }, el('span', { style: `-webkit-mask-position:${cell(i)};mask-position:${cell(i)}` }));
  b.setAttribute('aria-label', m[1]); rail.append(b);
  const say = () => { tip.textContent = m[1]; tip.classList.add('on'); const r = b.getBoundingClientRect(), o = rail.parentNode.getBoundingClientRect(), w = tip.offsetWidth / 2 + 6; tip.style.left = Math.min(o.width - w, Math.max(w, r.left + r.width / 2 - o.left)) + 'px'; }, hush = () => tip.classList.remove('on');
  b.addEventListener('mouseenter', say); b.addEventListener('focus', say); b.addEventListener('mouseleave', hush); b.addEventListener('blur', hush);
  return b;
});
function open(i, quiet) {
  i = (i + N) % N; if (i === cur) return; const back = cur >= 0 && (i === (cur - 1 + N) % N || (i < cur && i !== (cur + 1) % N)); cur = i; const m = M[i], warden = !!m[11], home = HOME[m[0]];
  sec.dataset.land = home[1]; frame.style.setProperty('--home', `${home[0] % 5 * 25}% ${Math.floor(home[0] / 5) * 100}%`); frame.style.setProperty('--land', GROUND[home[1]][0]);
  sec.dataset.kind = warden ? 'warden' : m[8] ? 'guard' : 'monster'; sec.classList.toggle('fire', m[0] === 'dragon');
  sec.style.setProperty('--glow', m[8] || '243,179,61');
  $('#mon-kind').textContent = m[2]; $('#mon-name').textContent = m[1]; $('#mon-where').textContent = m[3]; $('#mon-does').textContent = m[4];
  $('#mon-beat-h').textContent = warden || m[8] ? 'How to relieve him.' : 'How to beat it.'; $('#mon-beat').textContent = m[5];
  const st = $('#mon-stats'); st.textContent = '';
  [['Health', m[6][0]], ['Hits for', m[6][1]], ['Experience', m[6][2]], ['Gold', m[6][3]]].forEach(([k, v]) => st.append(el('div', {}, el('dt', { text: k }), el('dd', { text: String(v) }))));
  if (m[7]) st.append(el('div', { class: 'wide' }, el('dt', { text: 'Leaves' }), el('dd', { text: m[7] })));
  $('#mon-no').textContent = (i + 1) + ' of ' + N;
  pic.style.backgroundPosition = cell(i); pic.setAttribute('aria-label', m[1] + ', 3D model from the game'); pic.classList.remove('gone');
  railBtns.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  rail.scrollTo({ left: railBtns[i].offsetLeft - rail.clientWidth / 2 + railBtns[i].offsetWidth / 2, behavior: reduced || quiet ? 'auto' : 'smooth' });   // only the row moves, never the page
  size(i);
  if (!reduced && !quiet) { book.classList.remove('turned', 'back'); void book.offsetWidth; book.classList.add('turned'); book.classList.toggle('back', back); }
  show(i);
}
function size(i) {   // the knight (2.1 m) beside the monster's own outline, on one ground line
  const m = M[i], box = $('#mon-size'), sh = $('#mon-shape'), S = SPAN ? SPAN[i] : m[9] * 1.3, Hpx = phone ? 120 : 150, Wpx = box.clientWidth || 300;
  const ppm = Math.min(Hpx / Math.max(S * .96, 2.3), (Wpx - 16) / (S + 1.3));
  sh.style.width = sh.style.height = S * ppm + 'px'; sh.style.marginBottom = -S * .04 * ppm + 'px';
  sh.style.webkitMaskPosition = sh.style.maskPosition = cell(i);
  $('.mon-knight', box).style.height = 2.1 * ppm + 'px';
  $('#mon-tall').textContent = `${m[1]}: ${m[9].toFixed(1)} m${m[0] === 'dragon' ? ' high, about 9 m long' : ''}. The knight: 2.1 m.`;
}
$('#mon-prev').onclick = () => open(cur - 1); $('#mon-next').onclick = () => open(cur + 1);
$('#mon-strike').onclick = () => strike(); $('#mon-hit').onclick = () => { if (model) { model.hit = 0; stage.start(); } };
book.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowLeft') { open(cur - 1); e.preventDefault(); } else if (e.key === 'ArrowRight') { open(cur + 1); e.preventDefault(); }
});
{ let x0 = null, y0 = 0;   // swipe on the text page turns it (a drag on the monster turns the monster)
  const t = $('#mon-text');
  t.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  t.addEventListener('touchend', (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) open(cur + (dx < 0 ? 1 : -1)); });
}

/* ---------- the model: rigid parts on joints, posed as in KnightMonsterVisual.Pose (standing still: idle and attack) ---------- */
const files = new Map(), load = (id) => files.get(id) || files.set(id, KS.json(A + 'm-' + id + '.json')).get(id);
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const lin = (c) => Math.pow(c / 255, 2.2);
function build(THREE, d, kind) {
  const pos = new Int16Array(bytes(d.pos).buffer), col = bytes(d.col), root = new THREE.Group(), bones = []; let o = 0;
  const mats = [new THREE.MeshLambertMaterial({ vertexColors: true }), new THREE.MeshBasicMaterial({ vertexColors: true })];
  for (const p of d.parts) {
    const n = p.lit + p.glow, P = new Float32Array(n * 9), C = new Float32Array(n * 9), Nn = new Float32Array(n * 9);
    for (let t = 0; t < n; t++) {
      for (let k = 0; k < 9; k++) { P[t * 9 + k] = pos[(o + t) * 9 + k] * d.unit; C[t * 9 + k] = lin(col[(o + t) * 3 + k % 3]) * (t >= p.lit ? 1.25 : 1); }
      const a = t * 9, ux = P[a + 3] - P[a], uy = P[a + 4] - P[a + 1], uz = P[a + 5] - P[a + 2], vx = P[a + 6] - P[a], vy = P[a + 7] - P[a + 1], vz = P[a + 8] - P[a + 2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (let k = 0; k < 3; k++) { Nn[a + k * 3] = nx; Nn[a + k * 3 + 1] = ny; Nn[a + k * 3 + 2] = nz; }
    }
    o += n;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
    g.addGroup(0, p.lit * 3, 0); g.addGroup(p.lit * 3, p.glow * 3, 1);
    const mesh = new THREE.Mesh(g, mats); (p.parent < 0 ? root : bones[p.parent].o).add(mesh);
    let role = p.role, index = 0, side = 0, end = role.slice(-1);
    if (end >= '0' && end <= '9') { index = +end; role = role.slice(0, -1); end = role.slice(-1); }
    if (end === 'L' || end === 'R') { side = end === 'R' ? 1 : -1; role = role.slice(0, -1); }
    bones.push({ o: mesh, rest: p.rest, role, side, index, parent: p.parent, q: new THREE.Quaternion() });
  }
  return { root, bones, kind, height: d.height, clock: 3, attack: 9, hit: 9, awake: 0, spin: 0, strike: 0, mats, THREE };
}
const ease = (t, a, b) => { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t); };
const R = Math.PI / 180, S0 = .28;
function pose(m, dt) {
  const H = m.height, k = m.kind, sin = Math.sin; m.clock += dt; m.attack += dt; m.hit += dt; const flinch = ease(m.hit, 0, .05) - ease(m.hit, .05, .32), t = m.clock, hold = k === 'dragon' ? .45 : .22;
  const wind = ease(m.attack, 0, S0) - ease(m.attack, S0, S0 + .08), strike = ease(m.attack, S0, S0 + .08) - ease(m.attack, S0 + hold, S0 + hold + .33);
  if (m.attack < 2 || m.hit < 2) m.awake = 1; else m.awake = Math.max(0, m.awake - dt);
  const up = Math.min(1, m.awake * 3); m.spin += dt * (60 + 500 * (wind + strike)); m.strike = strike;
  const floats = k === 'wisp' || k === 'ledgerkeeper', crawls = k === 'spider' || k === 'mimic', four = k === 'wolf' || k === 'dragon';
  m.root.position.set(0, 0, (-.12 * wind + (four || crawls || floats ? .3 : .12) * strike - .06 * flinch) * Math.min(H, 2.4));
  for (const b of m.bones) {
    let rx = 0, ry = 0, rz = 0, px = b.rest[0], py = b.rest[1], pz = b.rest[2], sx = 1, sy = 1, sz = 1, size = 1, vis = true; const s = b.side, i = b.index;
    switch (b.role) {
      case 'body':
        if (floats) { py += sin(t * 2.2) * .05 * H; rx = -14 * wind + 16 * strike - 16 * flinch; rz = sin(t * 1.3) * 3; if (k === 'wisp') { sx = 1 + .12 * wind - .15 * strike; sy = 1 - .1 * wind - .1 * strike; sz = 1 - .2 * wind + .5 * strike; } }
        else if (crawls) { rx = -16 * wind + 9 * strike - 10 * flinch; py += sin(t * 2) * .012 * H + wind * .06 * H; if (k === 'mimic') py -= b.rest[1] * (1 - up); }
        else if (four) { rx = 6 * wind - 9 * strike - 5 * flinch; py += sin(t * 1.8) * .008 * H - .05 * H * wind; }
        else { rx = sin(t * 1.9) * 1.2 - 11 * wind + 20 * strike - 16 * flinch; ry = 24 * wind - 24 * strike; py += sin(t * 1.9) * .006 * H; }
        break;
      case 'head': rx = 8 * wind - 10 * strike - 14 * flinch; ry = sin(t * .7) * 12 * (1 - wind) - (four || crawls ? 0 : 14 * wind - 14 * strike); rz = sin(t * .9) * 2;
        if (k === 'wolf') rx -= 14 * wind; else if (k === 'dragon') rx += 22 * wind - 8 * strike; break;
      case 'jaw': rx = Math.max(0, sin(t * 1.9)) * 3 + 12 * wind + (four ? 34 : 24) * strike + 16 * flinch; break;
      case 'neck': rx = -15 * wind + 13 * strike + sin(t * 1.1 - i) * 2; ry = sin(t * .8 - i * .6) * 6 * (1 - strike); break;
      case 'arm': rz = s * (3 + sin(t * 1.9) * 1.5); if (s > 0) { rx = -108 * wind - 38 * strike; rz += 8 * wind; } else rx = -(22 * wind - 20 * strike); break;
      case 'fore': rx = s > 0 ? -24 * wind + 34 * strike : -10 * wind; break;
      case 'weapon': rx = 12 * wind + (k === 'ogre' ? 88 : 72) * strike; break;
      case 'leg':
        if (crawls) { ry = -(i === 0 ? s * 22 * strike : 0); rz = s * (sin(t * 3 + i * 2 + s) * 1.2 + (i === 0 ? 42 * wind : 0)); if (k === 'mimic') size = Math.max(.02, up); }
        else rx = -(four && i === 0 ? 34 * strike + 18 * wind : 0) - (four ? 14 * wind : 0);
        break;
      case 'shin': if (crawls) rz = -s * (i === 0 ? 20 * wind : 0); else rx = four ? 30 * wind : 0; break;
      case 'abdomen': rx = sin(t * 2) * 2 + 8 * wind - 8 * strike; break;
      case 'fang': rx = -24 * wind - 40 * strike + sin(t * 5) * 3; ry = s * 10 * wind; break;
      case 'tail': rx = sin(t * 1.2 - i) * 3 - (k === 'wolf' ? 20 * wind : 0); ry = sin(t * 1.7 - i * .8) * (k === 'dragon' ? 7 : 10); break;
      case 'wing': rz = s * (sin(t * 2.2) * 7 + 24 * wind - 14 * strike); break;
      case 'tip': ry = s * (12 - 12 * wind - 12 * strike); rz = s * (sin(t * 2.2 - .9) * 10 - 14 * strike); break;
      case 'cape': rx = 4 + sin(t * 2.6 + i) * 3 - 8 * wind + 8 * strike; rz = sin(t * 1.7 + i) * 2; break;
      case 'flag': ry = sin(t * 4) * 14; break;
      case 'quill': rx = sin(t * 9) * 5; rz = sin(t * 7) * 6; break;
      case 'cover': ry = s * (-52 * wind + 14 * strike + sin(t * 1.5) * 4); break;
      case 'grin': size = Math.max(.02, up); break;
      case 'lid': rx = -(10 * wind + 62 * strike); break;
      case 'fire': size = strike * (1 + .08 * sin(t * 40)); vis = size > .02; rz = k === 'dragon' ? t * 200 % 360 : 0; break;
      case 'orbit': { const a = m.spin * R, c = Math.cos(a), n = Math.sin(a), f = 1 + .35 * strike, x = b.rest[0], z = b.rest[2];
        px = (x * c + z * n) * f; pz = (-x * n + z * c) * f; py = b.rest[1] + sin(t * 2 + i * 2) * .05 * H + .02; rx = sin(t * 2 + i) * 15; ry = m.spin * 1.4; break; }
      case 'lantern': rx = sin(t * 2.3) * 8; break;
    }
    const o = b.o; o.position.set(px, py, pz); o.rotation.set(rx * R, ry * R, rz * R, 'YXZ'); o.scale.set(sx * size, sy * size, sz * size); o.visible = vis;
    if (b.role === 'lantern') { o.quaternion.premultiply(b.q.copy(m.bones[b.parent].q).invert()); b.q.copy(m.bones[b.parent].q).multiply(o.quaternion); }   // hangs straight whatever the halberd does
    else if (b.parent < 0) b.q.copy(o.quaternion); else b.q.copy(m.bones[b.parent].q).multiply(o.quaternion);
  }
}

/* ---------- its own bit of home: a ragged slab one unit across with stones, and snow, grass, sand, flagstones, a web or glowing cracks on it ---------- */
function land(THREE, type, seed) {
  const g = new THREE.Group(), P = GROUND[type], col = (h) => new THREE.Color(h).convertSRGBToLinear(); let s = seed * 97 + 13; const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const lit = (h) => new THREE.MeshLambertMaterial({ color: col(h) }), glow = (h, o) => new THREE.MeshBasicMaterial({ color: col(h), transparent: o < 1, opacity: o }), add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  const slab = new THREE.CylinderGeometry(1, .74, .2, 13, 1).toNonIndexed(), sp = slab.attributes.position;
  for (let i = 0; i < sp.count; i++) { const a = Math.atan2(sp.getZ(i), sp.getX(i)), k = 1 + .12 * Math.sin(a * 3 + seed) + .07 * Math.sin(a * 5 + seed * 2.3); sp.setX(i, sp.getX(i) * k); sp.setZ(i, sp.getZ(i) * k); }
  slab.computeVertexNormals(); slab.clearGroups(); const n = sp.count; let top = 0; for (let i = 0; i < n; i += 3) if (sp.getY(i) > 0 && sp.getY(i + 1) > 0 && sp.getY(i + 2) > 0) top++;   // side faces first, then the caps
  slab.addGroup(0, n - top * 6, 0); slab.addGroup(n - top * 6, top * 3, 1); slab.addGroup(n - top * 3, top * 3, 0);
  add(slab, [lit(P[1]), lit(P[0])], 0, -.1, 0);
  const rock = lit(P[2]);
  for (let i = 0; i < 7; i++) { const a = rnd() * 6.283, r = .72 + rnd() * .26, m = add(new THREE.IcosahedronGeometry(.07 + rnd() * .08, 0), rock, Math.cos(a) * r, .03, Math.sin(a) * r); m.rotation.set(rnd() * 3, rnd() * 3, 0); m.scale.y = .7; }
  if (type === 'grass') { const m = lit('#7fb04a'); for (let i = 0; i < 16; i++) { const a = rnd() * 6.283, r = .35 + rnd() * .58; add(new THREE.ConeGeometry(.03, .13 + rnd() * .1, 4), m, Math.cos(a) * r, .06, Math.sin(a) * r); } }
  if (type === 'snow') { const m = lit('#ffffff'); for (let i = 0; i < 6; i++) { const a = rnd() * 6.283, r = .5 + rnd() * .42; add(new THREE.IcosahedronGeometry(.16 + rnd() * .1, 1), m, Math.cos(a) * r, 0, Math.sin(a) * r).scale.y = .32; } }
  if (type === 'sand') { const m = lit('#ecd6a2'); for (let i = 0; i < 4; i++) { const a = rnd() * 6.283, r = .45 + rnd() * .4; add(new THREE.IcosahedronGeometry(.3, 1), m, Math.cos(a) * r, -.01, Math.sin(a) * r).scale.set(1, .16, .6); } }
  if (type === 'flag') { const m = lit('#8d8794'); for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, z) < 2.5) add(new THREE.BoxGeometry(.3, .03, .3), m, x * .34 + (rnd() - .5) * .03, .005, z * .34 + (rnd() - .5) * .03).rotation.y = (rnd() - .5) * .12; }
  if (type === 'lava' || type === 'ash') { const m = glow(type === 'lava' ? '#ff8a2a' : '#d2571c', 1); for (let i = 0; i < (type === 'lava' ? 9 : 5); i++) { const a = rnd() * 6.283, l = .35 + rnd() * .5, c = add(new THREE.BoxGeometry(.035 + rnd() * .03, .012, l), m, Math.sin(a) * (.2 + l / 2), .006, Math.cos(a) * (.2 + l / 2)); c.rotation.y = a + (rnd() - .5) * .5; } }
  if (type === 'web') { const pts = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, b = (i + 1) / 9 * 6.283; pts.push(0, 0, 0, Math.cos(a) * 1.08, 0, Math.sin(a) * 1.08); for (const r of [.3, .55, .8, 1.02]) pts.push(Math.cos(a) * r, 0, Math.sin(a) * r, Math.cos(b) * r * .97, 0, Math.sin(b) * r * .97); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); const l = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xf2f5f7, transparent: true, opacity: .8 })); l.position.y = .012; g.add(l); }
  return g;
}

/* ---------- the stage: one canvas over the page (it reaches past the frame), see-through, drag to turn ---------- */
function makeStage(THREE) {
  const r = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  r.outputEncoding = THREE.sRGBEncoding; r.setClearColor(0, 0);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 200), spin = new THREE.Group(), off = new THREE.Group(), mirror = new THREE.Group();
  mirror.scale.x = -1; off.add(mirror); spin.add(off); scene.add(spin);   // the game's axes are left-handed
  scene.add(new THREE.HemisphereLight(0xdfe6ff, 0x5a4630, .58));
  const key = new THREE.DirectionalLight(0xffe6b8, 1.05); key.position.set(-3, 6, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xa9c8ff, 1.5); rim.position.set(5, 3.5, -6); scene.add(rim);   // light from behind on both shoulders: it stands out from the painted place
  const rim2 = new THREE.DirectionalLight(0xa9c8ff, .9); rim2.position.set(-6, 2.5, -5); scene.add(rim2);
  const c2 = document.createElement('canvas'); c2.width = c2.height = 128; const g = c2.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  gr.addColorStop(0, 'rgba(10,6,2,.85)'); gr.addColorStop(.55, 'rgba(10,6,2,.45)'); gr.addColorStop(1, 'rgba(20,12,4,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c2), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .03; shadow.renderOrder = 2; spin.add(shadow);
  const st = { THREE, r, scene, cam, spin, off, mirror, shadow, yaw: -.55, vel: 0, raf: 0, last: 0, on: false, box: null, mid: 1, land: null, corners: [], ext: .14, hy: .8, wx: 1, pitch: .16, foot: 1 }, v3 = new THREE.Vector3();
  st.fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h || !model) return;
    r.setPixelRatio(Math.min(devicePixelRatio || 1, (phone ? 1.25 : 1.75) / (st.ext > .3 ? 1.4 : 1))); r.setSize(w, h, false); cam.aspect = w / h;
    // the frame is the middle of the canvas (1 / (1 + 2 ext) of it): the monster's height fills st.hy of the frame, unless its width (st.wx) stops it, and its feet stand low on the page
    const k = 1 / (1 + 2 * st.ext), T = Math.tan(cam.fov / 2 * R), p = st.pitch; let d = model.height * 4, ty = st.mid;
    for (let n = 0; n < 7; n++) {
      cam.position.set(0, ty + d * Math.sin(p), d * Math.cos(p)); cam.lookAt(0, ty, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
      let x1 = 0, y0 = 9, y1 = -9; for (const c of st.corners) { v3.copy(c).project(cam); x1 = Math.max(x1, Math.abs(v3.x)); y0 = Math.min(y0, v3.y); y1 = Math.max(y1, v3.y); }
      if (n === 6) break;
      d *= Math.max(x1 / (st.wx * k), (y1 - y0) / 2 / (st.hy * k)); ty += (y0 + .74 * k) * d * T;
    }
    if (st.land) st.land.scale.setScalar(Math.min(Math.max(st.foot * .56, model.height * .34), d * T * cam.aspect * k * .9));
  };
  st.frame = (now) => {
    st.raf = st.on ? requestAnimationFrame(st.frame) : 0; const dt = Math.min(.05, (now - st.last) / 1000 || 0); st.last = now;
    if (!model) return;
    if (!dragged && !reduced) st.yaw = st.yaw0 + Math.sin(now / 2600) * .22;
    spin.rotation.y = st.yaw; pose(model, reduced && model.attack > 2 ? 0 : dt);
    if (st.rise < 1) { st.rise = Math.min(1, st.rise + dt / st.riseT); const e = 1 - Math.pow(1 - st.rise, 3); off.scale.setScalar(.6 + .4 * e); off.position.y = -(1 - e) * model.height * .5; }
    sec.style.setProperty('--heat', model.strike.toFixed(2));
    r.render(scene, cam);
    if (reduced && model.attack > 2) st.stop();
  };
  st.start = () => { if (!st.on && model) { st.on = true; st.last = performance.now(); st.raf = requestAnimationFrame(st.frame); } };
  st.stop = () => { st.on = false; cancelAnimationFrame(st.raf); };
  st.put = (m, entrance) => {
    if (model) { mirror.remove(model.root); model.root.traverse((o) => o.geometry && o.geometry.dispose()); model.mats.forEach((x) => x.dispose()); }
    if (st.land) { spin.remove(st.land); st.land.traverse((o) => { o.geometry && o.geometry.dispose(); [].concat(o.material || []).forEach((x) => x.dispose()); }); }
    const dragon = m.kind === 'dragon', wide = m.kind === 'spider' || m.kind === 'wolf', ground = HOME[m.id || M[cur][0]][1];
    st.land = land(THREE, ground, m.id ? m.id.length + m.height : cur + 1); spin.add(st.land);
    rim.color.set(ground === 'lava' || ground === 'ash' ? 0xff9a5a : ground === 'snow' ? 0xcfe8ff : ground === 'flag' ? 0xffd9a0 : 0xa9c8ff); rim2.color.copy(rim.color);
    st.ext = dragon ? (phone ? .2 : .42) : .14; st.hy = dragon ? 1.5 : .84; st.wx = dragon ? (phone ? 1.5 : 2.2) : wide ? 1.04 : 1;   // the dragon's box is mostly air round the wings: he may be far wider than his frame st.pitch = m.kind === 'spider' ? .5 : dragon ? .2 : .16;
    frame.style.setProperty('--ext', st.ext);
    model = m; mirror.add(m.root); off.position.set(0, 0, 0); off.scale.setScalar(1); pose(m, 0); m.root.updateMatrixWorld(true);
    spin.rotation.y = 0; spin.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(m.root), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
    off.position.set(-c.x, 0, -c.z); st.box = b; st.mid = (b.max.y) * .5; st.foot = Math.hypot(s.x, s.z);
    const f = st.foot * .8; shadow.scale.set(f, f, 1);
    st.yaw0 = st.yaw = dragon ? .9 : m.kind === 'wolf' ? -.62 : -.5; dragged = false;
    st.corners = []; for (let i = 0; i < 8; i++) st.corners.push(new THREE.Vector3((i & 1 ? b.max.x : b.min.x) - c.x, i & 2 ? b.max.y : 0, (i & 4 ? b.max.z : b.min.z) - c.z).applyAxisAngle(new THREE.Vector3(0, 1, 0), st.yaw0));
    st.rise = entrance && !reduced ? 0 : 1; st.riseT = entrance === 2 ? 1.1 : .6; st.fit();
    if (entrance && !reduced) setTimeout(() => { if (model === m) m.attack = 0; }, entrance === 2 ? 900 : 600);   // a Warden announces himself
  };
  let px = null, moved = 0;
  frame.addEventListener('pointerdown', (e) => { px = e.clientX; moved = 0; frame.setPointerCapture(e.pointerId); });
  frame.addEventListener('pointermove', (e) => { if (px === null) return; const dx = e.clientX - px; px = e.clientX; moved += Math.abs(dx); if (moved > 6) { dragged = true; st.yaw += dx * .012; st.start(); } });
  const upF = () => { if (px !== null && moved <= 6) strike(); px = null; };
  frame.addEventListener('pointerup', upF); frame.addEventListener('pointercancel', () => { px = null; });
  new ResizeObserver(() => { st.fit(); if (!st.on && model) r.render(scene, cam); }).observe(canvas);
  return st;
}
function strike() { if (!model) return; if (model.attack > .9) model.attack = 0; stage.start(); }
let near = false, seen = false;
async function show(i) {
  const want = ++wants; if (!near) return;
  try {
    if (!stage && !webgl()) throw 0;   // ask the browser first: three.js writes an error to the console when it finds no WebGL
    const THREE = await KS.three(); if (!stage) stage = makeStage(THREE);
    const d = await load(M[i][0]); if (want !== wants) return;
    stage.put(Object.assign(build(THREE, d, M[i][10]), { id: M[i][0] }), M[i][11] ? (M[i][0] === 'dragon' ? 2 : 1) : 0);
    sec.classList.add('live'); pic.classList.add('gone'); if (seen) stage.start(); else stage.r.render(stage.scene, stage.cam);
    load(M[(i + 1) % N][0]).catch(() => {});   // the next page is ready when it is turned
  } catch (e) { sec.classList.remove('live'); pic.classList.remove('gone'); $('.mon-head .lead').textContent = 'Turn the pages. This browser cannot show 3D, so here they are as pictures of the same models.'; }   // no WebGL, no three.js: the pictures stay
}
KS.whenNear(sec, () => {
  near = true; sec.style.setProperty('--atlas', `url("${new URL(A + 'atlas.webp', document.baseURI).href}")`); sec.style.setProperty('--homes', `url("${new URL(A + 'homes.webp', document.baseURI).href}")`)   // a whole address: a url in a variable is read from the stylesheet's folder;
  KS.json(A + 'atlas.json').then((s) => { SPAN = s; size(cur); }).catch(() => {});
  show(cur);
}, 700);
KS.visible(book, () => { seen = true; stage && stage.start(); }, () => { seen = false; stage && stage.stop(); });
addEventListener('resize', () => size(cur));
open(0, true);

/* for work/shots.py only: a level, straight-on picture of a monster with a clear background, and how many metres it is across */
window.KSMonsters = { open, stage: () => stage, snap: async (i, px) => {
  const THREE = await KS.three(); if (!stage) stage = makeStage(THREE); stage.stop();
  const m = build(THREE, await load(M[i][0]), M[i][10]); m.id = M[i][0]; m.awake = 1; m.attack = 2.5; stage.put(m, 0); stage.shadow.visible = false; stage.land.visible = false;
  stage.spin.rotation.y = stage.yaw0; stage.spin.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(stage.off), S = Math.max(b.max.y / .93, (b.max.x - b.min.x) / .94), cx = (b.max.x + b.min.x) / 2;
  const cam = new THREE.OrthographicCamera(cx - S / 2, cx + S / 2, S * .96, -S * .04, -100, 100); cam.position.set(0, 0, 50);
  stage.r.setPixelRatio(1); stage.r.setSize(px, px, false); stage.r.render(stage.scene, cam);
  return { url: canvas.toDataURL('image/png'), span: +S.toFixed(3) };
} };
}
