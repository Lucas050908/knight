{
/* 1. the regions strip (from the shell's first draft)  2. the explorable world */
{
const { $, $$, el, reduced } = KS, getJSON = KS.json, openViewer = KS.viewer, PREVIEW = '3D preview, made outside Unity', BROWSER = 'Browser game';
const REGIONS = [
  ['Hearthglen and the Greenfields', 'The middle', 'Rolling hills, wheat, orchards, mills and old stone walls.', 'the Forgotten Watchtower on Windmill Hills', 'Millbrook, Goldmere, Oakstead', 'hearthglen'],
  ['Silvermere Basin', 'The lake', 'Reeds, islands, a monastery in ruins and a drowned city below.', 'the red and white lighthouse', 'Silvermere, Lantern Bay, Reedwick', 'silvermere'],
  ['Elderwood', 'West', 'Trees of 60 metres, moss arches, glowing plants, hidden falls.', 'the Heartroot Tree, 250 metres high', 'Mosswick, Willowrest', 'elderwood'],
  ['Goblin Territories', 'By Goblin Woods', 'Camps, tunnels and watchtowers.', 'Grukk\'s fortress', 'the goblin market', 'goblin'],
  ['Crownhaven', 'East of the middle', 'White walls in seven steps, gardens, a cathedral, bridges.', 'the High Keep, 200 metres above the plain', 'the capital, its districts and harbour stairs', 'crownhaven'],
  ['Ironpeak Mountains', 'North east', 'Walls of rock 600 to 1200 metres high, gorges, hanging valleys, stone bridges.', 'the Hollow Mountain, with a gate 40 metres high', 'Ironhold, Stonegate, Deepforge', 'ironpeak'],
  ['Frostlands', 'North', 'Glaciers, frozen falls, ice canyons, northern lights.', 'the giant ice spire, and the frozen city under it', 'Frostwick, Rimeholt, Rimewatch', 'frostlands'],
  ['Ashlands', 'South', 'Volcanoes, rivers and falls of lava, black roads, burnt castles.', 'Mount Cinder, 900 metres, smoke by day and fire by night', 'Emberfall, Blackforge, Cinderwatch', 'ashlands'],
  ['Stormcoast', 'Far east coast', 'Cliffs of 150 metres, sea stacks, wrecks, lighthouses in the spray.', 'the Broken Arch, a rock gate over the sea', 'Stormport, Gullhaven, Saltwick', null],
  ['Whispering Isles', 'The sea in the east', 'Green islands and drowned temples.', 'the Tide Temple', 'hidden villages', null],
  ['Sunreach Desert', 'South west', 'Dunes of 80 metres, canyons, buried palaces, oases.', 'the Temple of the First Sun, between two seated stone kings of 120 metres', 'Amberspire, Amber Oasis, Dusthaven', 'sunreach'],
  ['Hollow Marsh', 'West, by the Swamp', 'Fog, twisted trees, plank ways, sinking chapels.', 'the Cathedral Beneath the Water', 'Mirewatch, Hollowbend', null],
  ['Golden Highlands', 'North west', 'Autumn woods, golden grass, castles, mountain lakes.', 'the Twin Castles, on both sides of a gorge with a bridge', 'Goldcrest, Highmere, Ravensfield', 'highlands'],
  ['The Underrealm', 'Below', 'Caverns as big as valleys, crystal light, an underground sea, machines.', 'the Great Engine', 'the City Beneath, the Crystal Sea', null],
  ['The Shattered Sky', 'Above the farthest north', 'Islands in the air, falls into the clouds.', 'the Celestial Observatory', 'for later', null],
  ['The Forsaken Kingdom', 'Behind the last pass', 'A beautiful land gone still, in eternal twilight.', 'the Broken Beacon', 'for later', null],
];
{ const sc = $('#reg-scroller');
  for (const [name, where, look, mark, places, pic] of REGIONS) {
    const top = pic ? el('div', { class: 'region-pic' }, el('img', { src: `sections/map/assets/reg-${pic}.jpg`, alt: '', loading: 'lazy', width: 640, height: 480 }))
                    : el('div', { class: 'region-pic empty' }, el('span', { text: 'not drawn yet' }));
    sc.append(el('article', { class: 'region cut' }, top, el('div', { class: 'region-body' },
      el('p', { class: 'label', text: where }), el('h3', { text: name }), el('p', { text: look }),
      el('p', { class: 'mark', text: 'Landmark: ' + mark + '.' }), el('p', { class: 'muted', text: 'Places: ' + places + '.' }))));
  }
  const by = (d) => sc.scrollBy({ left: d * Math.min(sc.clientWidth * 0.8, 680), behavior: reduced ? 'auto' : 'smooth' });
  $('#reg-prev').onclick = () => by(-1); $('#reg-next').onclick = () => by(1);
  sc.addEventListener('keydown', (e) => { if (e.key === 'ArrowLeft') { by(-0.5); e.preventDefault(); } if (e.key === 'ArrowRight') { by(0.5); e.preventDefault(); } });
}
}
/* Knight Shift: the explorable world of Aetherwyn.
   window.KnightMap.mount(element, { places, onOpen }) draws it into the element. Data comes from build.py (heights, colours, trees, places).
   Scene: x east, z south, in map tiles (2 m) from tile (800, 600); y up, 0.75 units a metre, so the land stands 1.5 times too high, as relief models do. */
(function () {
'use strict';
var BASE = ((document.currentScript && document.currentScript.src) || 'sections/map/section.js').replace(/[^/]*$/, '') + 'assets/';
var THREE_SRC = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'];
var VS = .75, G = 32, S0 = 128, LEVELS = 8, MARGIN = 48, CLOUD_Y = 1250, CLOUD_TILE = 5200;
var KINDS = [['all', 'All'], ['town', 'Towns'], ['castle', 'Castles'], ['wild', 'Wild places'], ['dungeon', 'Dungeons'], ['boss', 'Bosses']];
var KIND_WORD = { city: 'Capital', town: 'Town', village: 'Village', outpost: 'Outpost', keep: 'Castle', fort: 'Fortress', twin: 'Castles', tower: 'Tower', light: 'Lighthouse', beacon: 'Eternal Beacon', bridge: 'Bridge', lake: 'Lake', poi: 'Landmark', warden: 'Warden', boss: 'Boss', gate: 'Dungeon', temple: 'Temple', sun: 'Temple', church: 'Sunken cathedral', tree: 'Great tree', spire: 'Ice spire', cinder: 'Volcano', arch: 'Sea arch' };
var REACH = [1e9, 6500, 3000, 1500, 900];        // how far a label of each rank is read
var TOUR = [['hearthglen', 900, 30, 20], ['crownhaven', 1300, 24, -50], ['the-lantern-bay-light', 800, 20, -120], ['the-broken-arch', 900, 16, -80], ['the-hollow-mountain', 1500, 22, -10], ['the-ice-spire', 1100, 20, 30], ['the-twin-castles', 900, 26, 70], ['the-heartroot-tree', 1000, 20, 110], ['mount-cinder', 2400, 18, 150], ['the-temple-of-the-first-sun', 1100, 22, 200], ['the-cathedral-beneath-the-water', 900, 26, 250], ['hearthglen', 5200, 40, 360]];
var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;

function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function mix(a, b, t) { return a + (b - a) * t; }
function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
function script(urls) { return new Promise(function (ok, no) { if (window.THREE) return ok(); (function next(i) { if (i >= urls.length) return no(new Error('three.js did not load')); var s = document.createElement('script'); s.src = urls[i]; s.onload = ok; s.onerror = function () { next(i + 1); }; document.head.appendChild(s); })(0); }); }
function json(f) { return fetch(BASE + f).then(function (r) { if (!r.ok) throw new Error(f + ': ' + r.status); return r.json(); }); }
function image(f) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { no(new Error(f + ' did not load')); }; i.src = BASE + f; }); }
function heights(meta, world) {   // the PNG holds, in red and green, what a plane through the three neighbours did not foresee; out come scene heights
  return fetch(BASE + meta.file).then(function (r) { return r.blob(); }).then(function (b) { return createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }).catch(function () { return createImageBitmap(b); }); }).then(function (bm) {
    var w = meta.w, h = meta.h, c = el('canvas'); c.width = w; c.height = h; var x2 = c.getContext('2d', { willReadFrequently: true }); x2.drawImage(bm, 0, 0);
    var d = x2.getImageData(0, 0, w, h).data, q = new Uint16Array(w * h), out = new Float32Array(w * h);
    for (var y = 0, i = 0; y < h; y++) for (var x = 0; x < w; x++, i++) { var z = d[i * 4] << 8 | d[i * 4 + 1], s = (z >>> 1) ^ -(z & 1), p = x && y ? q[i - 1] + q[i - w] - q[i - w - 1] : x ? q[i - 1] : y ? q[i - w] : 0; q[i] = p + s; out[i] = (world.h0 + world.hstep * q[i]) * VS; }
    return out;
  });
}
function bytes(img) { var c = el('canvas'); c.width = img.naturalWidth; c.height = img.naturalHeight; var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0); var d = g.getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(d.length / 4 * 3); for (var i = 0, j = 0; i < d.length; i += 4) { o[j++] = d[i]; o[j++] = d[i + 1]; o[j++] = d[i + 2]; } return o.buffer; }   // a PNG as plain bytes: the host serves no .bin
var ICON = {
  list: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h10"/></svg>',
  close: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  north: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l5 16-5-4-5 4z"/></svg>',
  wing: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9c4-3 6-1 9 4 3-5 5-7 9-4-3 0-5 2-6 5l-3 4-3-4c-1-3-3-5-6-5z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><rect x="7" y="7" width="10" height="10"/></svg>',
  sun: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>',
  prev: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  next: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>'
};

// ---------- what every shader shares: the ground, the light, the haze
var COMMON = [
'uniform sampler2D tFarH, tNearH, tCloud;',
'uniform vec4 uFar, uNear, uNearBox;',
'uniform vec3 uCam, uSun, uSunCol, uSkyCol, uGroundCol, uFogCol, uZenith;',
'uniform float uTime, uFogK, uNight; uniform vec2 uWind;',
'float groundY(vec2 p) {',
'  float y = texture2D(tFarH, (p - uFar.xy) * uFar.zw).r;',
'  vec2 e = min(p - uNearBox.xy, uNearBox.zw - p); float w = clamp(min(e.x, e.y) / ' + MARGIN.toFixed(1) + ', 0., 1.);',
'  if (w > 0.) y = mix(y, texture2D(tNearH, (p - uNear.xy) * uNear.zw).r, w);',
'  return y; }',
'float cloudShade(vec3 w) { vec2 q = w.xz + uSun.xz * ((' + CLOUD_Y.toFixed(1) + ' - w.y) / max(uSun.y, .3)); return 1. - .55 * texture2D(tCloud, (q - uWind) / ' + CLOUD_TILE.toFixed(1) + ').r; }',
'vec3 lit(vec3 albedo, vec3 n, vec3 w) { float nl = dot(n, uSun), d = smoothstep(-.05, .9, nl); return albedo * (uSunCol * d * cloudShade(w) + mix(uGroundCol, uSkyCol, n.y * .5 + .5) * (.75 + .25 * max(nl, 0.))); }',
'vec3 haze(vec3 c, vec3 w) { float d = distance(w, uCam); float f = 1. - exp(-pow(d * uFogK, 1.35)); f *= mix(1., .55, clamp(w.y / 1100., 0., 1.)); f = max(f * .94, smoothstep(5200., 7300., length(w.xz))); return mix(c, uFogCol, f); }',
'vec3 screen(vec3 c) { c = (c * (2.51 * c + .03)) / (c * (2.43 * c + .59) + .14); return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }'
].join('\n');

function mount(root, opt) {
  opt = opt || {}; root.innerHTML = ''; root.classList.add('km');
  var ui = {}, api = { ready: null };
  ui.wait = el('div', 'km-wait', '<span>Unrolling the map of Aetherwyn</span><i><b></b></i>'); root.appendChild(ui.wait);
  function fail(why) {
    root.classList.add('km-flat'); ui.wait.remove();
    root.appendChild(el('div', 'km-fallback', '<img src="' + BASE + 'world-still.jpg" alt="Aetherwyn at dusk, seen from the west: Hearthglen in the green heartland, the snow of the Frostlands on the left, Crownhaven and the sea beyond"><p><strong>The 3D map needs WebGL 2,</strong> and this browser will not give it one' + (why ? ' (' + esc(why) + ')' : '') + '. This is a still picture of the same world.</p>'));
  }
  var probe = el('canvas'), gl = null; try { gl = probe.getContext('webgl2'); } catch (e) {}
  if (!gl) { fail(); return api; }
  var lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
  var steps = 0, bar = ui.wait.querySelector('b'), step = function (v) { steps++; bar.style.width = Math.min(100, steps * 12) + '%'; return v; };
  var tick = function (p) { return p.then(step); };
  api.ready = tick(json('world.json')).then(function (world) {
    return Promise.all([world, tick(window.KS && KS.three ? KS.three() : script(THREE_SRC)), opt.places || world.places, tick(heights(world.far, world)), tick(heights(world.near, world)), tick(image(world.far.colour)), tick(image(world.near.colour)),
      tick(image(world.trees.file).then(bytes))]);
  }).then(function (a) { return start(root, opt, ui, api, { world: a[0], places: a[2], farH: a[3], nearH: a[4], farC: a[5], nearC: a[6], trees: a[7] }); })
    .catch(function (e) { if (window.console) console.error(e); fail(e && e.message); });
  return api;
}

function start(root, opt, ui, api, D) {
  var T = window.THREE, world = D.world, far = world.far, near = world.near, places = D.places;
  var phone = coarse && Math.min(screen.width, screen.height) < 820, quality = phone ? .6 : 1;
  // ---------- the ground on the CPU: for the camera, the labels and the models
  var FX0 = far.x0 - 800, FZ0 = far.y0 - 600, FX1 = FX0 + (far.w - 1) * far.step, FZ1 = FZ0 + (far.h - 1) * far.step, NX0 = near.x0 - 800, NZ0 = near.y0 - 600, NX1 = NX0 + (near.w - 1) * near.step, NZ1 = NZ0 + (near.h - 1) * near.step;
  (function sink() {   // the land ends in the sea at the edge of what is known
    for (var j = 0, i = 0; j < far.h; j++) for (var k = 0; k < far.w; k++, i++) { var e = Math.min(k, far.w - 1 - k, j, far.h - 1 - j) * far.step, s = smooth(0, 2200, e); if (s < 1) D.farH[i] = mix(-40, D.farH[i], s * s); }
  })();
  function sample(a, m, x0, z0, X, Z) { var u = clamp((X - x0) / m.step, 0, m.w - 1.001), v = clamp((Z - z0) / m.step, 0, m.h - 1.001), i = u | 0, j = v | 0, k = j * m.w + i; u -= i; v -= j; return (a[k] * (1 - u) + a[k + 1] * u) * (1 - v) + (a[k + m.w] * (1 - u) + a[k + m.w + 1] * u) * v; }
  function groundY(X, Z) { var y = sample(D.farH, far, FX0, FZ0, X, Z), w = clamp(Math.min(X - NX0, NX1 - X, Z - NZ0, NZ1 - Z) / MARGIN, 0, 1); return w > 0 ? mix(y, sample(D.nearH, near, NX0, NZ0, X, Z), w) : y; }
  var SEA = world.sea * VS;
  places.forEach(function (p, i) { p.X = p.x - 800; p.Z = p.y - 600; p.Y = Math.max(groundY(p.X, p.Z), SEA); p.i = i; });
  var byId = {}; places.forEach(function (p) { byId[p.id] = p; });

  // ---------- renderer, camera, shared uniforms
  var canvas = el('canvas', 'km-canvas'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'The world of Aetherwyn in 3D. Use the list of places to travel.'); root.appendChild(canvas);
  var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: !phone, alpha: false, powerPreference: 'high-performance' }); renderer.setClearColor(0x0b1322, 1);
  var scene = new T.Scene(), camera = new T.PerspectiveCamera(36, 1, 5, 140000), ratio = 1;
  function tex(img, repeat) { var t = new T.Texture(img); t.flipY = false; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); if (repeat) t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t; }
  function htex(a, m) { var h = new Uint16Array(a.length); for (var i = 0; i < a.length; i++) h[i] = T.DataUtils.toHalfFloat(a[i]); var t = new T.DataTexture(h, m.w, m.h, T.RedFormat, T.HalfFloatType); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; }
  function noiseTex() { var n = 256, d = new Uint8Array(n * n * 4), s = 2212; for (var i = 0; i < d.length; i++) { s = (s * 1664525 + 1013904223) >>> 0; d[i] = s >>> 24; } var t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
  // clouds: one field of puffs, drawn once as a shadow picture and built once as meshes, so shadow and cloud agree
  var puffs = [], seed = 77; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var c = 0; c < 9; c++) puffs.push({ x: rnd() * CLOUD_TILE, z: rnd() * CLOUD_TILE, r: 200 + rnd() * 260, a: rnd() * 6.28, s: .5 + rnd() * .5 });
  function cloudTex() {
    var n = 256, c2 = el('canvas'); c2.width = c2.height = n; var g = c2.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, n, n);
    puffs.forEach(function (p) { for (var dx = -1; dx <= 1; dx++) for (var dz = -1; dz <= 1; dz++) { var x = (p.x / CLOUD_TILE + dx) * n, y = (p.z / CLOUD_TILE + dz) * n, r = p.r / CLOUD_TILE * n * 1.15, gr = g.createRadialGradient(x, y, r * .25, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.save(); g.translate(x, y); g.rotate(p.a); g.scale(1.5, .8); g.translate(-x, -y); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.restore(); } });
    var t = new T.CanvasTexture(c2); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }
  var U = {
    tFarH: { value: htex(D.farH, far) }, tNearH: { value: htex(D.nearH, near) }, tCloud: { value: cloudTex() }, tNoise: { value: noiseTex() },
    tFarC: { value: tex(D.farC) }, tNearC: { value: tex(D.nearC) },
    uFar: { value: new T.Vector4(FX0 - far.step / 2, FZ0 - far.step / 2, 1 / (far.w * far.step), 1 / (far.h * far.step)) },
    uNear: { value: new T.Vector4(NX0 - near.step / 2, NZ0 - near.step / 2, 1 / (near.w * near.step), 1 / (near.h * near.step)) },
    uFarC: { value: new T.Vector4(FX0, FZ0, 1 / (FX1 - FX0), 1 / (FZ1 - FZ0)) }, uNearC: { value: new T.Vector4(NX0, NZ0, 1 / (NX1 - NX0), 1 / (NZ1 - NZ0)) },
    uNearBox: { value: new T.Vector4(NX0, NZ0, NX1, NZ1) }, uCam: { value: new T.Vector3() }, uSun: { value: new T.Vector3(0, 1, 0) }, uSunDisc: { value: new T.Vector3(0, 1, 0) },
    uSunCol: { value: new T.Vector3() }, uSkyCol: { value: new T.Vector3() }, uGroundCol: { value: new T.Vector3() }, uFogCol: { value: new T.Vector3() }, uZenith: { value: new T.Vector3() },
    uTime: { value: 0 }, uFogK: { value: 5e-5 }, uNight: { value: 0 }, uWind: { value: new T.Vector2() }, uR0: { value: 400 }, uTreeFar: { value: 9000 }, uPx: { value: 800 }
  };
  function material(vs, fs, more) { var m = new T.ShaderMaterial(Object.assign({ uniforms: U, vertexShader: COMMON + '\n' + vs, fragmentShader: COMMON + '\n' + fs }, more || {})); return m; }

  var extras = [];
  // ---------- the land: one patch of 32 x 32 squares, drawn once for every node of a quadtree; finer near the camera, and each level melts into the next
  var patch = new T.InstancedBufferGeometry(), pv = [], pi = [];
  for (var j = 0; j <= G; j++) for (var i = 0; i <= G; i++) pv.push(i / G, 0, j / G);
  for (j = 0; j < G; j++) for (i = 0; i < G; i++) { var a = j * (G + 1) + i, b = a + 1, c3 = a + G + 1, d3 = c3 + 1; if ((i + j) & 1) pi.push(a, c3, b, b, c3, d3); else pi.push(a, c3, d3, a, d3, b); }
  patch.setAttribute('position', new T.Float32BufferAttribute(pv, 3)); patch.setIndex(pi);
  var NODES = 1500, nodes = new Float32Array(NODES * 4), nodeAttr = new T.InstancedBufferAttribute(nodes, 4); nodeAttr.setUsage(T.DynamicDrawUsage); patch.setAttribute('aNode', nodeAttr);
  var CN = (world.cones || []).filter(function (c) { return c.high > 300 && Math.abs(c.x) < 3000; })[0] || { x: -9e5, y: 0 };      // Mount Cinder lights its own flanks at night
  var land = new T.Mesh(patch, material([
    'attribute vec4 aNode; uniform float uR0; varying vec3 vW;',
    'void main() {',
    '  vec2 g = position.xz * ' + G.toFixed(1) + '; float cell = aNode.z / ' + G.toFixed(1) + '; vec2 p = aNode.xy + g * cell; float y = groundY(p);',
    '  float r1 = uR0 * exp2(aNode.w + 1.), k = clamp((distance(vec3(p.x, y, p.y), uCam) - .8 * r1) / (.2 * r1), 0., 1.);',
    '  p -= fract(g * .5) * 2. * cell * k; y = groundY(p); vW = vec3(p.x, y, p.y);',
    '  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }'].join('\n'), [
    'uniform sampler2D tFarC, tNearC, tNoise; uniform vec4 uFarC, uNearC; varying vec3 vW;',
    'void main() {',
    '  vec2 p = vW.xz; vec3 c = texture2D(tFarC, (p - uFarC.xy) * uFarC.zw).rgb;',
    '  vec2 e = min(p - uNearBox.xy, uNearBox.zw - p); float w = clamp(min(e.x, e.y) / ' + MARGIN.toFixed(1) + ', 0., 1.);',
    '  if (w > 0.) c = mix(c, texture2D(tNearC, (p - uNearC.xy) * uNearC.zw).rgb, w);',
    '  float lava = smoothstep(.16, .34, c.r - c.g * 1.6 - c.b);',
    '  c = pow(c, vec3(2.2)); float grain = texture2D(tNoise, p / 37.).r; c *= .93 + .14 * grain;',
    '  vec3 nf = normalize(cross(dFdy(vW), dFdx(vW))); if (nf.y < 0.) nf = -nf;',
    '  float q = max(3., distance(vW, uCam) * .0035); vec3 ns = normalize(vec3(groundY(p - vec2(q, 0.)) - groundY(p + vec2(q, 0.)), 2. * q, groundY(p - vec2(0., q)) - groundY(p + vec2(0., q))));',
    '  vec3 n = normalize(mix(ns, nf, .3));',
    '  float steep = smoothstep(.80, .56, ns.y) * (1. - lava), snowy = smoothstep(.55, .8, min(c.r, min(c.g, c.b)));',
    '  vec3 rock = mix(vec3(.40, .36, .36), vec3(.66, .68, .74), snowy) * (.86 + .2 * sin(vW.y * .11 + texture2D(tNoise, p / 300.).g * 6.));',
    '  c = mix(c, pow(rock, vec3(2.2)), steep * step(' + '0.' + ', vW.y) * .85);',
    '  float wet = smoothstep(.07, .16, c.b - max(c.r, c.g) * 1.02) * step(' + '0.' + ', vW.y);',
    '  if (wet > 0.) { vec3 a = texture2D(tNoise, p / 60. + uTime * vec2(.02, .013)).rgb; n = normalize(mix(n, vec3(a.r - .5, 2., a.b - .5), wet)); }',
    '  vec3 col = lit(c, n, vW);',
    '  if (wet > 0.) { vec3 v = normalize(uCam - vW); col += wet * uSunCol * pow(max(dot(n, normalize(uSun + v)), 0.), 60.) * .5; }',
    '  col = mix(vec3(dot(col, vec3(.3, .59, .11))), col, 1. + .08 * (1. - uNight));',
    '  col += lava * vec3(2.6, .7, .12) * (.55 + .45 * sin(uTime * 1.3 + grain * 9.)) * (.35 + 1.5 * uNight);',
    '  col += uNight * vec3(1., .3, .07) * (.2 + .8 * c.r) * .6 * exp(-distance(p, vec2(' + (CN.x - 800).toFixed(1) + ', ' + (CN.y - 600).toFixed(1) + ')) / 330.) * (.85 + .15 * sin(uTime * .8));',
    '  gl_FragColor = vec4(screen(haze(col, vW)), 1.); }'].join('\n')));
  land.frustumCulled = false; scene.add(land);
  var frustum = new T.Frustum(), pm = new T.Matrix4(), box = new T.Box3(), nNodes = 0, YMIN = -40, YMAX = 1600;
  function pick(x, z, size, level) {
    if (x > FX1 || z > FZ1 || x + size < FX0 || z + size < FZ0) return;
    box.min.set(x, YMIN, z); box.max.set(x + size, YMAX, z + size); if (!frustum.intersectsBox(box)) return;
    if (level > 0 && box.distanceToPoint(camera.position) < U.uR0.value * (1 << level)) { var h = size / 2; pick(x, z, h, level - 1); pick(x + h, z, h, level - 1); pick(x, z + h, h, level - 1); pick(x + h, z + h, h, level - 1); return; }
    if (nNodes < NODES) { nodes[nNodes * 4] = x; nodes[nNodes * 4 + 1] = z; nodes[nNodes * 4 + 2] = size; nodes[nNodes * 4 + 3] = level; nNodes++; }
  }

  // ---------- sea and lakes: depth from the same ground, foam where it is shallow, light that moves
  var waterMat = material('varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', [
    'uniform sampler2D tNoise; varying vec3 vW;',
    'void main() {',
    '  vec2 p = vW.xz; float depth = (vW.y - groundY(p)) / ' + VS.toFixed(2) + '; if (depth < -.02) discard;',
    '  vec2 uv = p / 110.; vec3 a = texture2D(tNoise, uv + uTime * vec2(.011, .007)).rgb, b = texture2D(tNoise, uv * 2.7 - uTime * vec2(.009, .013)).rgb, big = texture2D(tNoise, uv * .13 + uTime * vec2(.002, .001)).rgb;',
    '  vec3 n = normalize(vec3((a.r + b.g - 1.) * .5, 1., (a.b + b.r - 1.) * .5)); vec3 v = normalize(uCam - vW);',
    '  float fres = pow(1. - max(dot(n, v), 0.), 3.);',
    '  vec3 water = mix(vec3(.07, .30, .36), vec3(.012, .06, .16), smoothstep(0., 10., depth)) * (.92 + .16 * big.g);',
    '  water *= uSkyCol * 1.5 + uSunCol * (.25 + .35 * max(uSun.y, 0.)) * cloudShade(vW);',
    '  vec3 c = mix(water, mix(uFogCol, uZenith, .4) , fres * .55);',
    '  vec3 h = normalize(uSun + v); float glint = pow(max(dot(n, h), 0.), 90.) + step(.985, a.g * b.b + big.r * .5) * pow(max(dot(normalize(vec3(0., 1., 0.)), h), 0.), 6.);',
    '  c += uSunCol * glint * (.9 + 9. * uNight) * cloudShade(vW);',
    '  float wave = sin(depth * 4.5 - uTime * 1.5 + a.g * 5.) * .5 + .5;',
    '  float foam = smoothstep(1.7, .1, depth) * smoothstep(.45, .95, wave + b.b * .35) * .9; foam = max(foam, smoothstep(.3, .05, depth));',
    '  c = mix(c, (uSunCol * (.3 + .5 * max(uSun.y, 0.)) + uSkyCol) * .95, foam);',
    '  gl_FragColor = vec4(screen(haze(c, vW)), max(smoothstep(-.02, 2.4, depth) * .93 + .05, foam)); }'].join('\n'), { transparent: true, depthWrite: false });
  var sea = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), waterMat); sea.scale.set(260000, 1, 260000); sea.position.y = SEA; sea.frustumCulled = false; sea.renderOrder = 5; scene.add(sea);
  (world.lakes || []).forEach(function (l) { if (l.frozen) return; var m = new T.Mesh(new T.CircleGeometry(1, 28).rotateX(-Math.PI / 2), waterMat); m.scale.set(l.rx * 1.25, 1, l.ry * 1.25); m.position.set(l.x - 800, l.level * VS, l.y - 600); m.renderOrder = 5; scene.add(m); });

  // ---------- sky
  var dome = new T.Mesh(new T.SphereGeometry(1, 24, 12), material('varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position * 100000. + cameraPosition, 1.); }', [
    'uniform vec3 uSunDisc; varying vec3 vD;',
    'float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }',
    'void main() {',
    '  vec3 d = normalize(vD); float t = clamp(d.y, 0., 1.); vec3 c = mix(uFogCol, uZenith, pow(t, .5));',
    '  float s = max(dot(d, uSunDisc), 0.); c += uSunCol * (pow(s, 900.) * 3. + pow(s, 24.) * .12) * (1. - uNight);',
    '  vec3 g = floor(d * 190.); float star = step(.9965, hash(g)) * (.4 + .6 * hash(g + 3.)); c += vec3(.9, .95, 1.) * star * uNight * smoothstep(.02, .3, d.y);',
    '  vec3 m = normalize(vec3(-uSunDisc.x, max(-uSunDisc.y, .25), .45)); c += vec3(.85, .9, 1.) * smoothstep(.9991, .9994, dot(d, m)) * uNight;',
    '  gl_FragColor = vec4(screen(c), 1.); }'].join('\n'), { side: T.BackSide, depthWrite: false, depthTest: false }));
  dome.frustumCulled = false; dome.renderOrder = -10; scene.add(dome);

  // ---------- trees: thousands of small ones, in squares that are culled as one
  var treeFar = 9000, treeMeshes = [];
  (function trees() {
    function shape(tris) { var p = [], n = [], s = []; tris.forEach(function (t) { var u = [t[1][0] - t[0][0], t[1][1] - t[0][1], t[1][2] - t[0][2]], v = [t[2][0] - t[0][0], t[2][1] - t[0][1], t[2][2] - t[0][2]], nx = u[1] * v[2] - u[2] * v[1], ny = u[2] * v[0] - u[0] * v[2], nz = u[0] * v[1] - u[1] * v[0], l = Math.hypot(nx, ny, nz) || 1; for (var k = 0; k < 3; k++) { p.push(t[k][0], t[k][1], t[k][2]); n.push(nx / l, ny / l, nz / l); s.push(t[3]); } }); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('aShade', new T.Float32BufferAttribute(s, 1)); return g; }
    function cone(r, y0, y1, n, sh, out) { for (var i = 0; i < n; i++) { var a = i / n * 6.283, b = (i + 1) / n * 6.283; out.push([[Math.cos(a) * r, y0, Math.sin(a) * r], [0, y1, 0], [Math.cos(b) * r, y0, Math.sin(b) * r], sh]); } }
    function ball(r, ry, y, sh, out) { var top = [0, y + ry, 0], bot = [0, y - ry * .8, 0], ring = []; for (var i = 0; i < 6; i++) { var a = i / 6 * 6.283 + .3; ring.push([Math.cos(a) * r, y - ry * .1 + (i % 2) * ry * .3, Math.sin(a) * r]); } for (i = 0; i < 6; i++) { out.push([ring[i], top, ring[(i + 1) % 6], sh * (1.02 + (i % 3) * .06)]); out.push([ring[(i + 1) % 6], bot, ring[i], sh * .62]); } }
    function trunk(r, h, out) { for (var i = 0; i < 4; i++) { var a = i / 4 * 6.283, b = (i + 1) / 4 * 6.283, A = [Math.cos(a) * r, 0, Math.sin(a) * r], B = [Math.cos(b) * r, 0, Math.sin(b) * r], C = [Math.cos(a) * r * .7, h, Math.sin(a) * r * .7], E = [Math.cos(b) * r * .7, h, Math.sin(b) * r * .7]; out.push([A, C, B, -1]); out.push([B, C, E, -1]); } }
    var con = [], blob = []; cone(.36, .1, .72, 5, .78, con); cone(.26, .45, 1, 5, 1.05, con); trunk(.05, .2, con); trunk(.055, .5, blob); ball(.36, .3, .68, 1, blob);
    var geo = [shape(con), shape(blob)], mat = material([
      'attribute vec4 aT; attribute vec3 aC; attribute float aShade; uniform float uTreeFar; varying vec3 vC, vN, vW;',
      'void main() {',
      '  vec3 q = position; float kind = aT.w, leaf = step(0., aShade);',
      '  if (kind > 1.5 && kind < 2.5) { q.xz *= mix(1.5, 1.35, leaf); q.y = leaf > .5 ? .62 + (q.y - .5) * .75 : q.y * 1.25; }',       // the old trees of the Elderwood: wide crowns on long trunks
      '  if (kind > 2.5) { q.xz *= mix(1., .62, leaf); q.y = leaf > .5 ? .8 + (q.y - .68) * .5 : q.y * 1.7; }',                           // palms
      '  float gy = groundY(aT.xy), d = distance(vec3(aT.x, gy, aT.y), uCam), s = aT.z * (1. - smoothstep(uTreeFar * .7, uTreeFar, d));',
      '  float r = fract(aT.x * .137 + aT.y * .731) * 6.283, cs = cos(r), sn = sin(r); mat2 R = mat2(cs, sn, -sn, cs);',
      '  q.xz = R * q.xz; vN = normal; vN.xz = R * vN.xz;',
      '  vW = vec3(aT.x, gy, aT.y) + q * s * vec3(.8, 1., .8); vC = aShade < 0. ? vec3(.30, .21, .14) : aC * aShade * (.85 + .3 * fract(r * 7.3));',
      '  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }'].join('\n'),
      'varying vec3 vC, vN, vW; void main() { vec3 c = pow(vC, vec3(2.2)); gl_FragColor = vec4(screen(haze(lit(c, normalize(vN), vW), vW)), 1.); }');
    var rec = new DataView(D.trees), pal = world.trees.palette, share = phone ? .4 : 1;
    world.trees.chunks.forEach(function (ch) {
      var by = [[], []];
      for (var i = ch[2]; i < ch[2] + ch[3]; i++) { var p = pal[rec.getUint8(i * 6 + 5)]; by[p[3] ? 1 : 0].push(i); }
      by.forEach(function (list, k) {
        var n = Math.ceil(list.length * share); if (!n) return;
        var t = new Float32Array(n * 4), col = new Uint8Array(n * 3);
        for (var m = 0; m < n; m++) { var i = list[m], p = pal[rec.getUint8(i * 6 + 5)]; t[m * 4] = rec.getUint16(i * 6, true) / 8 + NX0; t[m * 4 + 1] = rec.getUint16(i * 6 + 2, true) / 8 + NZ0; t[m * 4 + 2] = rec.getUint8(i * 6 + 4); t[m * 4 + 3] = p[3]; col[m * 3] = p[0]; col[m * 3 + 1] = p[1]; col[m * 3 + 2] = p[2]; }
        var g = new T.InstancedBufferGeometry(); g.setAttribute('position', geo[k].attributes.position); g.setAttribute('normal', geo[k].attributes.normal); g.setAttribute('aShade', geo[k].attributes.aShade);
        g.setAttribute('aT', new T.InstancedBufferAttribute(t, 4)); g.setAttribute('aC', new T.InstancedBufferAttribute(col, 3, true)); g.instanceCount = n;
        var cx = ch[0] - 800 + world.trees.chunk / 2, cz = ch[1] - 600 + world.trees.chunk / 2; g.boundingSphere = new T.Sphere(new T.Vector3(cx, groundY(cx, cz), cz), world.trees.chunk * .75 + 220);
        var mesh = new T.Mesh(g, mat); scene.add(mesh); treeMeshes.push(mesh);
      });
    });
  })();

  // ---------- little models of the towns and landmarks: boxes, roofs and cones in one mesh. Colour per corner; the fourth number is how much it glows at night
  var lights = [], beamMat = material('varying vec3 vW; varying float vX; void main() { vX = position.x; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', 'varying vec3 vW; varying float vX; void main() { gl_FragColor = vec4(vec3(1., .86, .5), .34 * uNight * exp(-vX / 260.)); }', { transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide });
  (function models() {
    var mv = [], mc = [], O = [0, 0, 0], S = 1, CS = 1, SN = 0;
    function at(X, Z, s, rot, y) { O = [X, y == null ? Math.max(groundY(X, Z), SEA) : y, Z]; S = s || 1; CS = Math.cos(rot || 0); SN = Math.sin(rot || 0); }
    function P(p) { mv.push(O[0] + (p[0] * CS + p[2] * SN) * S, O[1] + p[1] * S, O[2] + (p[2] * CS - p[0] * SN) * S); }
    function tri(a, b, c, col, g) { P(a); P(b); P(c); for (var i = 0; i < 3; i++) mc.push(col[0], col[1], col[2], g || 0); }
    function quad(a, b, c, d, col, g) { tri(a, b, c, col, g); tri(a, c, d, col, g); }
    function box(x, y, z, w, h, d, col, g) { var a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h; quad([a, y, f], [b, y, f], [b, t, f], [a, t, f], col, g); quad([b, y, e], [a, y, e], [a, t, e], [b, t, e], col, g); quad([b, y, f], [b, y, e], [b, t, e], [b, t, f], col, g); quad([a, y, e], [a, y, f], [a, t, f], [a, t, e], col, g); quad([a, t, f], [b, t, f], [b, t, e], [a, t, e], col, g); }
    function roof(x, y, z, w, h, d, col) { var a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y + h; quad([a, y, f], [b, y, f], [b, t, z], [a, t, z], col); quad([b, y, e], [a, y, e], [a, t, z], [b, t, z], col); tri([a, y, e], [a, y, f], [a, t, z], col); tri([b, y, f], [b, y, e], [b, t, z], col); }
    function cyl(x, y, z, r0, r1, h, n, col, g) { for (var i = 0; i < n; i++) { var a = i / n * 6.2832, b = (i + 1) / n * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); if (r1 > 0) quad([x + ca * r0, y, z + sa * r0], [x + ca * r1, y + h, z + sa * r1], [x + cb * r1, y + h, z + sb * r1], [x + cb * r0, y, z + sb * r0], col, g); else tri([x + ca * r0, y, z + sa * r0], [x, y + h, z], [x + cb * r0, y, z + sb * r0], col, g); if (r1 > 0) tri([x + ca * r1, y + h, z + sa * r1], [x, y + h, z], [x + cb * r1, y + h, z + sb * r1], col, g); } }
    var GLOW = [1, .72, .32], STONE = [.62, .6, .55], WHITE = [.9, .88, .82], DARK = [.2, .19, .2], WOOD = [.42, .29, .18], RED = [.62, .2, .14], GOLD = [.8, .6, .2];
    function house(x, z, w, d, h, wall, rf, rot) { var o = O, s = S, c = CS, n = SN; O = [o[0] + (x * c + z * n) * s, o[1], o[2] + (z * c - x * n) * s]; O[1] = Math.max(groundY(O[0], O[2]), SEA); CS = Math.cos(rot); SN = Math.sin(rot); box(0, -2, 0, w, h + 2, d, wall); roof(0, h, 0, w + .8, h * .75, d + .8, rf); box(-w * .22, h * .3, d / 2, w * .26, h * .42, .5, GLOW, 1); box(w * .22, h * .3, -d / 2, w * .26, h * .42, .5, GLOW, 1); box(w / 2, h * .3, 0, .5, h * .42, d * .3, GLOW, 1); box(-w / 2, h * .3, 0, .5, h * .42, d * .3, GLOW, 1); O = o; S = s; CS = c; SN = n; }
    function tower(x, z, r, h, wall, rf, n) { cyl(x, -3, z, r, r * .9, h + 3, n || 6, wall); cyl(x, h, z, r * 1.25, 0, r * 1.7, n || 6, rf); box(x, h * .7, z + r * .9, r * .4, r * .7, .4, GLOW, 1); box(x + r * .9, h * .45, z, .4, r * .7, r * .4, GLOW, 1); }
    var seed = 5; function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    var LOOKS = { 'Frostlands': [[.74, .78, .82], [.86, .9, .95]], 'The Frostlands': [[.74, .78, .82], [.86, .9, .95]], 'Sunreach Desert': [[.86, .74, .52], [.72, .46, .28]], 'The Desert': [[.86, .74, .52], [.72, .46, .28]], 'Ashlands': [[.3, .27, .27], [.16, .14, .15]], 'The Ashlands': [[.3, .27, .27], [.16, .14, .15]], 'Hollow Marsh': [[.45, .4, .32], [.3, .33, .24]], 'Elderwood': [[.5, .4, .28], [.25, .38, .2]], 'Goblin Territories': [[.38, .34, .26], [.3, .36, .16]], 'Golden Highlands': [[.78, .72, .6], [.6, .3, .16]], 'Ironpeak Mountains': [[.58, .57, .56], [.28, .32, .4]], 'Stormcoast': [[.8, .78, .72], [.25, .36, .5]], 'Crownhaven': [[.9, .88, .82], [.62, .36, .28]] };
    function village(p, n, spread) { var L = LOOKS[p.region] || [[.84, .78, .66], [.62, .28, .2]]; at(p.X, p.Z, 1); for (var i = 0; i < n; i++) { var a = i / n * 6.283 + rnd(), r = spread * (.35 + .65 * rnd()), w = 9 + rnd() * 5; house(Math.cos(a) * r, Math.sin(a) * r, w, w * .75, 6 + rnd() * 3, L[0], L[1], rnd() * 3.1); } }
    function castle(X, Z, s, wall, rf) { at(X, Z, s); box(0, -6, 0, 26, 18, 22, wall); roof(0, 12, 0, 27, 8, 23, rf); [[-14, -12], [14, -12], [-14, 12], [14, 12]].forEach(function (c) { tower(c[0], c[1], 4.5, 22, wall, rf, 6); }); tower(0, 0, 6, 36, wall, rf, 8); box(0, 4, 11.2, 5, 6, .5, GLOW, 1); box(-7, 6, 11.2, 2, 3, .5, GLOW, 1); box(7, 6, 11.2, 2, 3, .5, GLOW, 1); }
    function lighthouse(X, Z, s) { at(X, Z, s); for (var i = 0; i < 5; i++) cyl(0, i * 7 - 2, 0, 5 - i * .5, 4.5 - i * .5, 7 + (i ? 0 : 2), 8, i % 2 ? RED : WHITE); cyl(0, 33, 0, 3.6, 3.6, 1, 8, DARK); cyl(0, 34, 0, 2.2, 2.2, 4, 6, [1, .9, .6], 1.6); cyl(0, 38, 0, 3.6, 0, 4, 8, RED); lights.push([O[0], O[1] + 36 * s, O[2], 2.2, 1, .8, .45, 420]); }
    places.forEach(function (p) {
      var k = p.sub; p.lift = 30;
      if (k === 'city') { at(p.X, p.Z - 62, 1); var cx = O[0], cz = O[2]; for (var i = 0; i < 90; i++) { var a = rnd() * 6.283, r = 22 + rnd() * 92; at(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 1); if (O[1] < 4) continue; if (i % 9 === 0) tower(0, 0, 3.4, 15, WHITE, [.3, .4, .62], 6); else house(0, 0, 8 + rnd() * 4, 7, 5 + rnd() * 3, WHITE, i % 3 ? [.62, .36, .28] : [.3, .4, .62], a); } lights.push([cx, groundY(cx, cz) + 20, cz, 3]); p.lift = 40; }
      else if (k === 'town') { village(p, 13, 44); at(p.X, p.Z, 1); tower(0, 0, 4, 20, STONE, (LOOKS[p.region] || [0, RED])[1], 6); lights.push([p.X, p.Y + 14, p.Z, 2]); p.lift = 44; }
      else if (k === 'village') { village(p, 7, 30); lights.push([p.X, p.Y + 10, p.Z, 1.4]); }
      else if (k === 'outpost') { at(p.X, p.Z, .8); tower(0, 0, 4, 16, STONE, WOOD, 6); house(10, 4, 9, 7, 5, [.7, .62, .5], WOOD, .4); cyl(-9, 0, 3, 1.2, 1.2, 5, 5, DARK); cyl(-9, 5, 3, 1.6, 0, 3, 5, [1, .6, .2], 1.5); lights.push([p.X, p.Y + 8, p.Z, 1]); }
      else if (k === 'keep') { castle(p.X, p.Z, 1.5, WHITE, [.3, .4, .62]); lights.push([p.X, p.Y + 86, p.Z, 3.4, 1, .8, .45, 900]); p.lift = 96; }
      else if (k === 'twin') { castle(p.X + 34, p.Z + 20, 1, [.72, .68, .6], [.5, .24, .16]); castle(p.X - 34, p.Z - 20, 1, [.72, .68, .6], [.5, .24, .16]); lights.push([p.X, p.Y + 20, p.Z, 1.6]); p.lift = 60; }
      else if (k === 'fort') { at(p.X, p.Z, 1.2); cyl(0, -4, 0, 24, 22, 13, 9, [.3, .24, .18]); for (i = 0; i < 9; i++) cyl(Math.cos(i * .698) * 23, 8, Math.sin(i * .698) * 23, 2.4, 0, 8, 4, [.24, .19, .14]); tower(4, -3, 6, 30, [.26, .24, .22], [.2, .3, .12], 5); box(0, 2, 22.6, 6, 7, .6, [.5, 1, .3], 1.2); lights.push([p.X, p.Y + 16, p.Z, 1.6, .5, 1, .3]); p.lift = 60; }
      else if (k === 'tower') { at(p.X, p.Z, 1.2); tower(0, 0, 5, 30, STONE, [.4, .3, .24], 6); p.lift = 60; }
      else if (k === 'light') { lighthouse(p.X, p.Z, 1.5); p.lift = 70; }
      else if (k === 'tree') { at(p.X, p.Z, 1); cyl(0, -6, 0, 16, 9, 150, 7, [.36, .25, .16]); [[0, 150, 0, 70], [40, 130, 20, 44], [-36, 136, -24, 48], [10, 190, -10, 50], [-20, 120, 40, 36]].forEach(function (b) { cyl(b[0], b[1], b[2], b[3], b[3] * .6, b[3] * .3, 7, [.2, .42, .2]); cyl(b[0], b[1] + b[3] * .3, b[2], b[3] * .6, 0, b[3] * .4, 7, [.27, .52, .24]); cyl(b[0], b[1] - b[3] * .25, b[2], b[3] * .5, b[3], b[3] * .25, 7, [.14, .3, .16]); }); lights.push([p.X, p.Y + 120, p.Z, 2, .5, 1, .7]); p.lift = 260; }
      else if (k === 'spire') { at(p.X, p.Z, 1); [[0, 0, 13, 150], [12, 6, 7, 80], [-10, 9, 6, 64], [5, -12, 6, 96], [-13, -7, 4, 44]].forEach(function (c) { cyl(c[0], -4, c[1], c[2], 0, c[3], 5, [.6, .84, .98], .35); }); lights.push([p.X, p.Y + 60, p.Z, 1.6, .5, .8, 1]); p.lift = 160; }
      else if (k === 'gate') { at(p.X, p.Z, 1.4); box(0, -4, 0, 30, 44, 8, [.3, .29, .3]); box(0, 0, 4.2, 16, 30, .6, [1, .55, .2], 1.3); cyl(-18, -4, 3, 5, 4, 50, 6, [.36, .35, .36]); cyl(18, -4, 3, 5, 4, 50, 6, [.36, .35, .36]); lights.push([O[0], O[1] + 24, O[2] + 8, 2, 1, .5, .2]); p.lift = 80; }
      else if (k === 'arch') { at(p.X, p.Z, 1.3, .4); cyl(-22, -12, 0, 10, 7, 60, 6, [.42, .4, .38]); cyl(22, -12, 0, 9, 6, 52, 6, [.42, .4, .38]); box(-4, 44, 0, 44, 9, 11, [.45, .43, .4]); p.lift = 80; }
      else if (k === 'sun' || k === 'temple' || k === 'monastery') { at(p.X, p.Z, 1.2); var col = k === 'sun' ? [.86, .72, .46] : [.66, .66, .6]; for (i = 0; i < 4; i++) box(0, i * 6 - 3, 0, 44 - i * 9, 6 + (i ? 0 : 3), 34 - i * 7, col); box(0, 21, 0, 10, 9, 8, col); box(0, 23, 4.2, 4, 5, .5, GLOW, 1); if (k === 'sun') [-38, 38].forEach(function (x) { box(x, -3, 6, 14, 22, 14, col); box(x, 19, 2, 11, 22, 9, col); box(x, 41, 2, 8, 9, 8, col); }); lights.push([p.X, p.Y + 20, p.Z, 1.4]); p.lift = 64; }
      else if (k === 'church') { at(p.X, p.Z, 1.2, 0, SEA - 2); box(0, -8, 0, 16, 16, 40, [.5, .52, .5]); roof(0, 8, 0, 17, 9, 41, [.3, .36, .36]); cyl(0, -8, 24, 6, 5, 34, 6, [.5, .52, .5]); cyl(0, 26, 24, 7, 0, 22, 6, [.3, .36, .36]); box(0, 12, 29.2, 3, 6, .5, [.5, .9, 1], 1.2); lights.push([p.X, SEA + 20, p.Z + 28, 1.4, .5, .9, 1]); p.lift = 60; }
      else if (k === 'cinder') { p.lift = 60; lights.push([p.X, p.Y + 6, p.Z, 5, 1, .35, .1]); }
      else if (k === 'beacon') { at(p.X, p.Z, 1); cyl(0, -4, 0, 6, 4, 50, 6, [.2, .2, .23]); cyl(0, 46, 0, 12, 12, 4, 10, [.24, .23, .25]); cyl(0, 50, 0, 12, 9, 2, 10, [.5, .4, .16]); p.lift = 64; }
      else if (k === 'boss' || k === 'warden') { at(p.X, p.Z, 1); cyl(0, 0, 0, .7, .5, 16, 4, DARK); box(2.6, 9, 0, 5, 7, .4, [.7, .16, .1]); p.lift = 22; }
      else if (k === 'poi') { at(p.X, p.Z, 1); cyl(0, -1, 0, 2.6, 1.6, 9, 5, [.56, .55, .52]); p.lift = 16; }
      else if (k === 'lake') p.lift = 8;
    });
    (world.bridges || []).forEach(function (b) { var x0 = b.from[0] - 800, z0 = b.from[1] - 600, x1 = b.to[0] - 800, z1 = b.to[1] - 600, len = Math.hypot(x1 - x0, z1 - z0), y = Math.max(groundY(x0, z0), groundY(x1, z1), SEA + 3) + 2; at((x0 + x1) / 2, (z0 + z1) / 2, 1, Math.atan2(-(z1 - z0), x1 - x0), y); box(0, -1.6, 0, len + 8, 1.6, 6, STONE); box(0, 0, 2.8, len + 8, 1.4, .7, STONE); box(0, 0, -2.8, len + 8, 1.4, .7, STONE); for (var i = 0, n = Math.max(2, Math.round(len / 22)); i <= n; i++) box(-len / 2 + len * i / n, -40, 0, 3, 39, 5, [.5, .49, .46]); });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(mv, 3)); g.setAttribute('aC', new T.Float32BufferAttribute(mc, 4));
    var m = new T.Mesh(g, material('attribute vec4 aC; varying vec4 vC; varying vec3 vW; void main() { vC = aC; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      'varying vec4 vC; varying vec3 vW; void main() { vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); vec3 c = lit(pow(vC.rgb, vec3(2.2)), n, vW); c = mix(c, pow(vC.rgb, vec3(2.2)) * (.5 + 3.5 * uNight), min(vC.a, 1.)); gl_FragColor = vec4(screen(haze(c, vW)), 1.); }'));
    m.frustumCulled = false; scene.add(m);
    // lights of the night: one soft point over every town, seen from far away
    var lp = [], lc = []; lights.forEach(function (l) { lp.push(l[0], l[1], l[2]); lc.push(l[4] == null ? 1 : l[4], l[5] == null ? .7 : l[5], l[6] == null ? .3 : l[6], l[3]); });
    lights.forEach(function (l, n) { if (!l[7]) return; var bgm = new T.CylinderGeometry(l[7] * .09, 1, l[7], 10, 1, true).rotateZ(Math.PI / 2).translate(l[7] / 2, 0, 0), bm = new T.Mesh(bgm, beamMat); bm.position.set(l[0], l[1], l[2]); bm.rotation.z = -.06; bm.renderOrder = 9; bm.frustumCulled = false; var pivot = new T.Group(); pivot.position.copy(bm.position); bm.position.set(0, 0, 0); pivot.add(bm); scene.add(pivot); extras.push(function (t) { pivot.rotation.y = t * .5 + n; pivot.visible = U.uNight.value > .05; }); });
    var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setAttribute('aC', new T.Float32BufferAttribute(lc, 4));
    var pts = new T.Points(lg, material('attribute vec4 aC; varying vec4 vC; uniform float uPx; void main() { vC = aC; vec4 v = viewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(aC.a * uPx * 90. / -v.z, 3., 90.) * (.15 + .85 * uNight); }',
      'varying vec4 vC; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(1. - d, 0.), 2.2) * (.1 + .9 * uNight); gl_FragColor = vec4(vC.rgb * 1.6, a); }', { transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
    pts.frustumCulled = false; pts.renderOrder = 8; scene.add(pts);
  })();
  var shipMat = material('attribute vec3 aC; varying vec3 vC, vW; void main() { vC = aC; vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }', 'varying vec3 vC, vW; void main() { vec3 n = normalize(cross(dFdx(vW), dFdy(vW))); gl_FragColor = vec4(screen(haze(lit(pow(vC, vec3(2.2)), n, vW), vW)), 1.); }');
  // ---------- what lives: clouds (the same puffs as their shadows), birds, ships, the smoke of Mount Cinder
  (function life() {
    var ico = new T.IcosahedronGeometry(1, 0).toNonIndexed(), ip = ico.attributes.position.array, cp = [], cn = [], seed2 = 9; function r2() { seed2 = (seed2 * 16807) % 2147483647; return seed2 / 2147483647; }
    for (var tx = 0; tx < 3; tx++) for (var tz = 0; tz < 3; tz++) puffs.forEach(function (p) {
      for (var b = 0; b < 5; b++) { var a = p.a + (b - 2) * .5, ox = Math.cos(p.a) * (b - 2) * p.r * .42 + (r2() - .5) * p.r * .2, oz = -Math.sin(p.a) * (b - 2) * p.r * .42 + (r2() - .5) * p.r * .3, s = p.r * (.5 - Math.abs(b - 2) * .09) * (.8 + r2() * .4);
        for (var i = 0; i < ip.length; i += 9) { var ax = ip[i + 3] - ip[i], ay = ip[i + 4] - ip[i + 1], az = ip[i + 5] - ip[i + 2], bx = ip[i + 6] - ip[i], by = ip[i + 7] - ip[i + 1], bz = ip[i + 8] - ip[i + 2], nx = ay * bz - az * by, ny = (az * bx - ax * bz) / .45, nz = ax * by - ay * bx, l = Math.hypot(nx, ny, nz);
          for (var k = 0; k < 9; k += 3) { cp.push(p.x + tx * CLOUD_TILE + ox + ip[i + k] * s, CLOUD_Y + (ip[i + k + 1] * .45 + .3) * s, p.z + tz * CLOUD_TILE + oz + ip[i + k + 2] * s); cn.push(nx / l, ny / l, nz / l); } } }
    });
    var cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(cp, 3)); cg.setAttribute('normal', new T.Float32BufferAttribute(cn, 3));
    var clouds = new T.Mesh(cg, material('varying vec3 vW, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normal; gl_Position = projectionMatrix * viewMatrix * w; }',
      'varying vec3 vW, vN; void main() { vec3 n = normalize(vN); vec3 c = vec3(.95) * (uSunCol * (.25 + .75 * smoothstep(-.4, .8, dot(n, uSun))) * .55 + mix(uGroundCol, uSkyCol, n.y * .5 + .5) * 1.5); float d = distance(vW, uCam); float a = smoothstep(500., 1700., d) * (1. - smoothstep(9000., 13000., d)) * .9; gl_FragColor = vec4(screen(haze(c, vW)), a); }', { transparent: true, depthWrite: false }));
    clouds.frustumCulled = false; clouds.renderOrder = 7; scene.add(clouds);
    extras.push(function () { var wx = U.uWind.value.x % CLOUD_TILE, wz = U.uWind.value.y % CLOUD_TILE; clouds.position.set(wx + Math.floor((camera.position.x - wx) / CLOUD_TILE - 1) * CLOUD_TILE, 0, wz + Math.floor((camera.position.z - wz) / CLOUD_TILE - 1) * CLOUD_TILE); });
    // birds: two triangles each, flapping, in rings over the coasts and the village
    var bp = [], bb = [], bw = [];
    [['hearthglen', 150, 90], ['the-lantern-bay-light', 120, 80], ['stormport', 160, 110], ['crownhaven', 200, 260], ['the-heartroot-tree', 180, 300], ['the-twin-castles', 140, 120]].forEach(function (f, n) { var p = byId[f[0]]; if (!p) return; for (var i = 0; i < 9; i++) { var ph = n * 2 + i * .22 + r2() * .1, rr = f[1] + (i % 3) * 14, yy = p.Y + f[2] + (i % 4) * 7; [[0, 0, 0], [-1, 0, -.5], [0, 0, 1.1], [0, 0, 0], [0, 0, 1.1], [1, 0, -.5]].forEach(function (v) { bp.push(v[0], v[1], v[2]); bb.push(p.X, yy, p.Z, rr); bw.push(ph, Math.abs(v[0])); }); } });
    var bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); bg.setAttribute('aB', new T.Float32BufferAttribute(bb, 4)); bg.setAttribute('aW', new T.Float32BufferAttribute(bw, 2));
    var birds = new T.Mesh(bg, material('attribute vec4 aB; attribute vec2 aW; varying vec3 vW; void main() { float a = uTime * 22. / aB.w + aW.x, cs = cos(a), sn = sin(a); vec3 q = position * 7.; q.y += aW.y * sin(uTime * 9. + aW.x * 7.) * 4.; vW = vec3(aB.x + cs * aB.w, aB.y + sin(a * 3.) * 6., aB.z + sn * aB.w) + vec3(q.x * cs - q.z * sn, q.y, q.x * sn + q.z * cs); gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }',
      'varying vec3 vW; void main() { gl_FragColor = vec4(screen(haze(vec3(.05, .05, .06) + uSkyCol * .25, vW)), 1.); }', { side: T.DoubleSide }));
    birds.frustumCulled = false; scene.add(birds);
    // ships: a hull and two sails, each on its own round of open water
    var white = [.93, .9, .82], hull = [.36, .22, .13];
    [[1960, 760, 70], [2100, 1180, 60], [2330, 900, 90], [2480, 520, 120], [1640, 1320, 40], [2560, 1500, 130], [1230, 20, 30]].forEach(function (s, n) {
      var X = s[0] - 800, Z = s[1] - 600, ok = true; for (var i = 0; i < 12; i++) if (groundY(X + Math.cos(i * .524) * s[2], Z + Math.sin(i * .524) * s[2]) > SEA - 1.2) ok = false; if (!ok) return;
      var g = new T.Group(), add = function (geo, col, x, y, z) { var m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0 })); m.material = shipMat; geo.translate(x, y, z); var c = new Float32Array(geo.attributes.position.count * 3); for (var k = 0; k < c.length; k += 3) { c[k] = col[0]; c[k + 1] = col[1]; c[k + 2] = col[2]; } geo.setAttribute('aC', new T.BufferAttribute(c, 3)); g.add(m); };
      add(new T.BoxGeometry(5, 3, 16), hull, 0, 1, 0); add(new T.ConeGeometry(2.6, 6, 4).rotateX(Math.PI / 2), hull, 0, 1.2, 10.6); add(new T.BoxGeometry(9, 9, .5), white, 0, 9, 2.5); add(new T.BoxGeometry(7, 6, .5), white, 0, 7.5, -3.5); add(new T.BoxGeometry(.5, 14, .5), hull, 0, 7, 2); g.scale.setScalar(1.5); scene.add(g);
      extras.push(function (t) { var a = t * 5 / s[2] * (n % 2 ? 1 : -1) + n; g.position.set(X + Math.cos(a) * s[2], SEA + Math.sin(t * 1.3 + n) * .5, Z + Math.sin(a) * s[2]); g.rotation.set(Math.sin(t * 1.1 + n) * .05, -a + (n % 2 ? 0 : Math.PI), Math.sin(t * .9 + n) * .06); });
    });
    // smoke: soft balls that rise from the crater, widen and fade
    var cone = (world.cones || []).filter(function (c) { return c.high > 300 && Math.abs(c.x) < 3000; })[0];
    if (cone) { var sp = [], sa = []; for (var i = 0; i < 26; i++) { sp.push(cone.x - 800, Math.max(groundY(cone.x - 800, cone.y - 600), 0) + 20, cone.y - 600); sa.push(i / 26, r2()); }
      var sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); sg.setAttribute('aS', new T.Float32BufferAttribute(sa, 2));
      var smoke = new T.Points(sg, material('attribute vec2 aS; uniform float uPx; varying float vT; void main() { float t = fract(aS.x + uTime * .035); vT = t; vec3 p = position + vec3(t * t * 520. + sin(aS.y * 40. + t * 5.) * 40. * t, t * 900., t * 160. + cos(aS.y * 30.) * 50. * t); vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp((50. + 320. * t) * uPx * 1.6 / -v.z, 2., 400.); }',
        'varying float vT; void main() { float d = length(gl_PointCoord - .5) * 2.; float a = smoothstep(1., .2, d) * smoothstep(0., .08, vT) * (1. - vT) * .55; vec3 c = mix(vec3(.9, .35, .1) * (.6 + 2. * uNight), vec3(.16, .15, .16) * (uSunCol * .3 + uSkyCol + .02), smoothstep(0., .14, vT)); gl_FragColor = vec4(screen(c), a); }', { transparent: true, depthWrite: false }));
      smoke.frustumCulled = false; smoke.renderOrder = 6; scene.add(smoke); }
  })();
  // ---------- light of the hour
  var hour = 18.2, sunDir = new T.Vector3();
  function v3(t, a) { t.set(a[0], a[1], a[2]); }
  function mix3(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
  function setHour(h) {
    hour = h; var a = (h - 6) / 12 * Math.PI, e = Math.sin(a) * .82; sunDir.set(Math.cos(a) * .9, e, .42).normalize(); U.uSunDisc.value.copy(sunDir);
    var day = smooth(.02, .32, e), night = smooth(.06, -.12, e), gold = (1 - day) * (1 - night);
    var sun = mix3(mix3([2.34, 2.02, 1.64], [2.3, 1.4, .8], gold), [.19, .27, .52], night), skyc = mix3(mix3([.42, .50, .80], [.40, .36, .62], gold), [.06, .085, .18], night), grd = mix3(mix3([.22, .2, .26], [.2, .15, .2], gold), [.024, .029, .05], night);
    var fog = mix3(mix3([.34, .48, .74], [.42, .34, .50], gold), [.02, .034, .08], night), zen = mix3(mix3([.06, .18, .50], [.07, .10, .32], gold), [.005, .01, .035], night);
    v3(U.uSunCol.value, sun); v3(U.uSkyCol.value, skyc); v3(U.uGroundCol.value, grd); v3(U.uFogCol.value, fog); v3(U.uZenith.value, zen); U.uNight.value = night;
    if (night > .5) U.uSun.value.set(-sunDir.x * .7, Math.max(-sunDir.y, .35), .5).normalize(); else U.uSun.value.copy(sunDir).setY(Math.max(sunDir.y, .12)).normalize();
    root.classList.toggle('km-night', night > .5);
  }

  // ---------- the camera: a point on the ground, a distance, a turn and a tilt
  var view = coarse && Math.min(screen.width, screen.height) < 820 ? { x: 120, z: 20, dist: 1350, yaw: -1.12, pitch: .42 } : { x: 240, z: 40, dist: 1500, yaw: -1.12, pitch: .4 }, want = Object.assign({}, view), fly = null, tour = null, W = 1, H = 1, offX = 0, offY = 0;
  function limit(v) { v.dist = clamp(v.dist, 140, 15000); v.pitch = clamp(v.pitch, .16, 1.45); v.x = clamp(v.x, NX0 - 1500, NX1 + 1500); v.z = clamp(v.z, NZ0 - 1500, NZ1 + 1500); return v; }
  function place() {
    var ty = Math.max(groundY(view.x, view.z), SEA), cp = Math.cos(view.pitch), x = view.x + Math.sin(view.yaw) * cp * view.dist, z = view.z + Math.cos(view.yaw) * cp * view.dist, y = ty + Math.sin(view.pitch) * view.dist;
    y = Math.max(y, Math.max(groundY(x, z), SEA) + 30);
    camera.position.set(x, y, z); camera.lookAt(view.x, ty, view.z); camera.near = clamp(view.dist * .04, 3, 300); camera.far = 160000;
    if (offX || offY) camera.setViewOffset(W, H, offX, offY, W, H); else camera.clearViewOffset();
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  }
  function angle(a, b, t) { var d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * t; }
  function flyTo(v, secs) {
    tour = null; ui.tour && ui.tour.classList.remove('km-on'); v = limit(Object.assign({}, want, v));
    if (reduced || secs === 0) { Object.assign(view, v); Object.assign(want, v); fly = null; return; }
    var far2 = Math.hypot(v.x - view.x, v.z - view.z); fly = { t: 0, T: secs || clamp(.7 + far2 / 2600, .7, 2.4), a: Object.assign({}, view), b: v, hump: far2 * .32 }; Object.assign(want, v);
  }
  function move(dt) {
    if (tour) {
      tour.t += dt / 60; if (tour.t >= 1) { tour = null; ui.tour.classList.remove('km-on'); Object.assign(want, view); return; }
      var k = tour.keys, f = tour.t * (k.length - 1), i = Math.min(f | 0, k.length - 2), u = f - i, p0 = k[Math.max(i - 1, 0)], p1 = k[i], p2 = k[i + 1], p3 = k[Math.min(i + 2, k.length - 1)];
      ['x', 'z', 'dist', 'yaw', 'pitch'].forEach(function (n) { var a = p0[n], b = p1[n], c4 = p2[n], d4 = p3[n]; view[n] = .5 * ((2 * b) + (-a + c4) * u + (2 * a - 5 * b + 4 * c4 - d4) * u * u + (-a + 3 * b - 3 * c4 + d4) * u * u * u); });
      limit(view); Object.assign(want, view); return;
    }
    if (fly) {
      fly.t += dt / fly.T; var s = fly.t >= 1 ? 1 : fly.t * fly.t * fly.t * (fly.t * (fly.t * 6 - 15) + 10);
      view.x = mix(fly.a.x, fly.b.x, s); view.z = mix(fly.a.z, fly.b.z, s); view.yaw = angle(fly.a.yaw, fly.b.yaw, s); view.pitch = mix(fly.a.pitch, fly.b.pitch, s);
      view.dist = Math.exp(mix(Math.log(fly.a.dist), Math.log(fly.b.dist), s)) + Math.sin(Math.PI * s) * fly.hump; if (fly.t >= 1) { fly = null; view.yaw = want.yaw = ((view.yaw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; } return;
    }
    var k2 = 1 - Math.exp(-dt * 12); view.x = mix(view.x, want.x, k2); view.z = mix(view.z, want.z, k2); view.dist = mix(view.dist, want.dist, k2); view.yaw = mix(view.yaw, want.yaw, k2); view.pitch = mix(view.pitch, want.pitch, k2);
  }
  function startTour() {
    if (tour) { tour = null; ui.tour.classList.remove('km-on'); return; }
    select(null); var keys = [Object.assign({}, view)], yaw = view.yaw;
    TOUR.forEach(function (s) { var p = byId[s[0]]; if (!p) return; var y = s[3] * Math.PI / 180; yaw = angle(yaw, y, 1); keys.push({ x: p.X, z: p.Z, dist: s[1], pitch: s[2] * Math.PI / 180, yaw: yaw }); });
    if (reduced) { var i = 0; (function hop() { if (++i >= keys.length) return; Object.assign(view, keys[i]); Object.assign(want, keys[i]); draw(); setTimeout(hop, 4000); })(); return; }
    fly = null; tour = { t: 0, keys: keys }; ui.tour.classList.add('km-on');
  }

  // ---------- the page round the picture: labels, list, panel, controls
  ui.labels = el('div', 'km-labels'); root.appendChild(ui.labels);
  var filter = 'all', selected = null, order = [];
  places.forEach(function (p) {
    var b = el('button', 'km-l km-k-' + p.kind + ' km-s-' + p.sub + ' km-r' + p.rank, '<i></i><span>' + esc(p.name) + '</span>'); b.type = 'button'; b.tabIndex = -1; b.setAttribute('aria-hidden', 'true');
    b.addEventListener('click', function (e) { e.stopPropagation(); select(p, true); }); ui.labels.appendChild(b); p.el = b; p.on = false; p.op = -1;
  });
  (world.regions || []).forEach(function (r) { var d = el('div', 'km-region', esc(r.name)); ui.labels.appendChild(d); r.el = d; r.X = r.x - 800; r.Z = r.y - 600; r.Y = groundY(r.X, r.Z) + 60; r.op = -1; });
  function sizes() { places.forEach(function (p) { p.w = p.el.offsetWidth; p.h = p.el.offsetHeight; }); (world.regions || []).forEach(function (r) { r.w = r.el.offsetWidth; }); }
  var pv3 = null, shown = [];
  function label() {
    pv3 = pv3 || new T.Vector3(); shown.length = 0; var cand = [];
    for (var i = 0; i < places.length; i++) {
      var p = places[i], ok = filter === 'all' || p.kind === filter || p === selected, d = Math.hypot(p.X - camera.position.x, p.Y - camera.position.y, p.Z - camera.position.z), reach = REACH[p.rank] * (filter === 'all' ? 1 : 2.2);
      p.want = 0; if (!ok || (d > reach && p !== selected)) continue;
      pv3.set(p.X, p.Y + (p.lift || 14), p.Z).project(camera); if (pv3.z > 1 || pv3.z < -1) continue;
      p.sx = (pv3.x * .5 + .5) * W; p.sy = (-pv3.y * .5 + .5) * H; if (p.sx < -40 || p.sx > W + 40 || p.sy < 20 || p.sy > H + 20) continue;
      p.fade = p === selected ? 1 : clamp((reach - d) / (reach * .18), 0, 1); p.score = (p === selected ? -100 : p.rank) * 1e5 + d - (p.on ? 600 : 0); cand.push(p);
    }
    cand.sort(function (a, b) { return a.score - b.score; }); var most = W < 760 ? 9 : 16;
    for (i = 0; i < cand.length; i++) {
      p = cand[i]; var x0 = p.sx - p.w / 2 - 4, x1 = p.sx + p.w / 2 + 4, y1 = p.sy + 8, y0 = p.sy - p.h - 6, hit = false;
      for (var k = 0; k < shown.length; k++) { var q = shown[k]; if (x0 < q[2] && x1 > q[0] && y0 < q[3] && y1 > q[1]) { hit = true; break; } }
      if (!hit && p !== selected) { if (shown.length >= most) hit = true; else { var ex = camera.position.x - p.X, ey = camera.position.y - p.Y - (p.lift || 14), ez = camera.position.z - p.Z; for (var st = 1; st <= 14 && !hit; st++) { var tt = st / 15 * Math.min(1, 2600 / Math.hypot(ex, ez)); if (groundY(p.X + ex * tt, p.Z + ez * tt) > p.Y + (p.lift || 14) + ey * tt + 6) hit = true; } } }
      if (!hit) { shown.push([x0, y0, x1, y1]); p.want = p.fade; }
    }
    for (i = 0; i < places.length; i++) {
      p = places[i]; var on = p.want > .02;
      if (on) p.el.style.transform = 'translate3d(' + (p.sx - p.w / 2).toFixed(1) + 'px,' + (p.sy - p.h).toFixed(1) + 'px,0)';
      if (on !== p.on) { p.on = on; p.el.classList.toggle('km-on', on); }
      var o = Math.round(p.want * 10) / 10; if (on && o !== p.op) { p.op = o; p.el.style.setProperty('--o', o); }
    }
    (world.regions || []).forEach(function (r) {
      pv3.set(r.X, r.Y, r.Z).project(camera); var o = pv3.z < 1 && pv3.z > -1 ? smooth(2600, 4000, view.dist) * (1 - smooth(11000, 14000, view.dist)) * .8 : 0, x = (pv3.x * .5 + .5) * W, y = (-pv3.y * .5 + .5) * H, w = r.w / 2 + 8;
      if (o > 0) for (var k = 0; k < shown.length; k++) { var q = shown[k]; if (x - w < q[2] && x + w > q[0] && y - 12 < q[3] && y + 12 > q[1]) { o = 0; break; } }
      o = Math.round(o * 10) / 10; if (o > 0) { shown.push([x - w, y - 12, x + w, y + 12]); r.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0) translate(-50%,-50%)'; }
      if (o !== r.op) { r.op = o; r.el.style.opacity = o; }
    });
  }

  ui.top = el('div', 'km-top'); root.appendChild(ui.top);
  ui.views = el('div', 'km-switch'); ui.views.setAttribute('role', 'group'); ui.views.setAttribute('aria-label', 'How to see the map'); ui.top.appendChild(ui.views);
  ui.v3 = el('button', 'km-btn km-on', '<span>3D</span>'); ui.vp = el('button', 'km-btn', '<span>Painted map</span>'); [ui.v3, ui.vp].forEach(function (b, i) { b.type = 'button'; b.setAttribute('aria-pressed', !i); b.addEventListener('click', function () { setPainted(!!i); }); ui.views.appendChild(b); });
  ui.listBtn = el('button', 'km-btn', ICON.list + '<span>Places</span>'); ui.listBtn.type = 'button'; ui.listBtn.setAttribute('aria-expanded', 'false'); ui.top.appendChild(ui.listBtn);
  ui.tour = el('button', 'km-btn km-tour', '<span class="km-go">' + ICON.wing + '</span><span class="km-halt">' + ICON.stop + '</span><span>Fly me round</span>'); ui.tour.type = 'button'; ui.top.appendChild(ui.tour); ui.tour.addEventListener('click', startTour);
  ui.side = el('div', 'km-side'); root.appendChild(ui.side);
  [['plus', 'Zoom in', function () { if (painted) return paintZoom(1.6, null, null, true); want.dist *= .6; }], ['minus', 'Zoom out', function () { if (painted) return paintZoom(1 / 1.6, null, null, true); want.dist *= 1.6; }], ['north', 'Turn north up', function () { flyTo({ yaw: 0, pitch: .6 }, .7); }]].forEach(function (b) { var e = el('button', 'km-btn km-sq', ICON[b[0]]); e.type = 'button'; e.title = b[1]; e.setAttribute('aria-label', b[1]); e.addEventListener('click', function () { stopFlight(); b[2](); limit(want); }); ui.side.appendChild(e); if (b[0] === 'north') { ui.north = e; e.classList.add('km-north'); } });
  ui.time = el('label', 'km-time', '<span class="km-ico">' + ICON.sun + '</span><input type="range" min="0" max="24" step="0.1" value="' + hour + '" aria-label="Time of day"><span class="km-ico">' + ICON.moon + '</span><output></output>'); root.appendChild(ui.time);
  var slider = ui.time.querySelector('input'), clock = ui.time.querySelector('output');
  function showHour() { var h = Math.floor(hour) % 24, m = Math.round((hour - Math.floor(hour)) * 60); if (m === 60) { m = 0; h = (h + 1) % 24; } clock.textContent = (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; slider.setAttribute('aria-valuetext', clock.textContent); }
  slider.addEventListener('input', function () { setHour(+slider.value); showHour(); });
  ui.help = el('p', 'km-help', coarse ? 'One finger moves, two fingers turn and zoom.' : 'Drag to move, right-drag to turn, scroll to zoom. Arrow keys work too.'); root.appendChild(ui.help);

  ui.list = el('div', 'km-list', '<div class="km-list-in"><div class="km-list-head"><input type="search" placeholder="Search ' + places.length + ' places" aria-label="Search places"><button type="button" class="km-btn km-sq km-x" aria-label="Close the list">' + ICON.close + '</button></div><div class="km-chips" role="group" aria-label="Kind of place"></div><ul></ul><p class="km-none" hidden>No place by that name. The map has only question marks there.</p></div>'); root.appendChild(ui.list);
  var search = ui.list.querySelector('input'), chips = ui.list.querySelector('.km-chips'), ul = ui.list.querySelector('ul'), none = ui.list.querySelector('.km-none');
  KINDS.forEach(function (k) { var b = el('button', 'km-chip' + (k[0] === 'all' ? ' km-on' : ''), k[1]); b.type = 'button'; b.setAttribute('aria-pressed', k[0] === 'all'); b.addEventListener('click', function () { filter = k[0]; [].forEach.call(chips.children, function (c) { c.classList.toggle('km-on', c === b); c.setAttribute('aria-pressed', c === b); }); fill(); }); chips.appendChild(b); });
  function route(list) {   // a walk through the world: always on to the nearest place not yet seen, starting at the village
    var left = list.slice(), out = [], at = byId.hearthglen || left[0]; left.sort(function (a, b) { return a.rank - b.rank; });
    while (left.length) { var best = 0, bd = 1e18; for (var i = 0; i < left.length; i++) { var d = Math.hypot(left[i].X - at.X, left[i].Z - at.Z) + left[i].rank * 260; if (d < bd) { bd = d; best = i; } } at = left.splice(best, 1)[0]; out.push(at); }
    return out;
  }
  function fill() {
    var q = search.value.trim().toLowerCase(), list = places.filter(function (p) { return (filter === 'all' || p.kind === filter) && (!q || (p.name + ' ' + p.region + ' ' + (KIND_WORD[p.sub] || '')).toLowerCase().indexOf(q) >= 0); });
    order = route(places.filter(function (p) { return filter === 'all' || p.kind === filter; }));
    list.sort(function (a, b) { return a.rank - b.rank || a.name.localeCompare(b.name); }); ul.innerHTML = ''; none.hidden = list.length > 0;
    places.forEach(function (p) { if (p.hot) p.hot.classList.toggle('km-off', !(filter === 'all' || p.kind === filter)); });
    list.forEach(function (p) { var li = el('li'), b = el('button', 'km-item km-k-' + p.kind + ' km-s-' + p.sub + (p === selected ? ' km-on' : ''), '<i></i><span><b>' + esc(p.name) + '</b><small>' + esc((KIND_WORD[p.sub] || p.kind) + ' · ' + p.region) + '</small></span>'); b.type = 'button'; b.addEventListener('click', function () { select(p, true); if (W < 760) openList(false); }); li.appendChild(b); ul.appendChild(li); p.item = b; });
  }
  search.addEventListener('input', fill);
  function openList(on) { root.classList.toggle('km-list-open', on); ui.listBtn.setAttribute('aria-expanded', on); if (on && !coarse) search.focus(); frame(); }
  ui.listBtn.addEventListener('click', function () { openList(!root.classList.contains('km-list-open')); });
  ui.list.querySelector('.km-x').addEventListener('click', function () { openList(false); ui.listBtn.focus(); });

  ui.card = el('div', 'km-card', '<div class="km-card-in" role="region" aria-live="polite" aria-label="Place"></div>'); root.appendChild(ui.card);
  var cardIn = ui.card.firstChild;
  function pic(p) { return p.picture || null; }
  function select(p, go) {
    if (selected && selected.item) selected.item.classList.remove('km-on'); if (selected) selected.el.classList.remove('km-sel');
    selected = p; root.classList.toggle('km-card-open', !!p); if (selHot) selHot.classList.remove('km-sel'); selHot = p && p.hot; if (selHot) selHot.classList.add('km-sel');
    if (!p) { frame(); return; }
    p.el.classList.add('km-sel'); if (p.item) p.item.classList.add('km-on');
    var src = pic(p), n = order.indexOf(p);
    cardIn.innerHTML = '<button type="button" class="km-x" aria-label="Close">' + ICON.close + '</button><p class="km-kind">' + esc((KIND_WORD[p.sub] || p.kind) + ' · ' + p.region) + '</p><h3>' + esc(p.name) + '</h3>' +
      (src ? '<button type="button" class="km-pic" aria-label="See the picture of ' + esc(p.name) + '"><img src="' + esc(src) + '" alt="" loading="lazy"></button><p class="km-cap">3D preview, made outside Unity</p>' : '') + '<p class="km-blurb">' + esc(p.blurb) + '</p>' +
      '<div class="km-nav"><button type="button" class="km-step" data-d="-1">' + ICON.prev + '<span>Previous</span></button><span class="km-count">' + (n >= 0 ? (n + 1) + ' of ' + order.length : '') + '</span><button type="button" class="km-step" data-d="1"><span>Next</span>' + ICON.next + '</button></div>';
    cardIn.querySelector('.km-x').addEventListener('click', function () { select(null); });
    [].forEach.call(cardIn.querySelectorAll('.km-step'), function (b) { b.addEventListener('click', function () { stepPlace(+b.getAttribute('data-d')); }); });
    var pb = cardIn.querySelector('.km-pic'); if (pb) pb.addEventListener('click', function () { if (opt.onOpen) opt.onOpen(Object.assign({}, p, { el: undefined, item: undefined })); });
    frame();
    if (go) { var d = { city: 1150, town: 760, village: 560, outpost: 420, keep: 900, twin: 820, fort: 700, cinder: 2300, tree: 900, gate: 1300, spire: 900, lake: 800, bridge: 520, beacon: 520, poi: 330, boss: 330, warden: 380, arch: 800, sun: 900 }[p.sub] || 640; flyTo({ x: p.X, z: p.Z, dist: d, pitch: .5, yaw: view.yaw + .35 }); if (painted) paintTo(p); }
  }
  function stepPlace(d) { if (!order.length) return; var i = order.indexOf(selected); select(order[((i < 0 ? (d > 0 ? -1 : 0) : i) + d + order.length) % order.length], true); var b = cardIn.querySelector('.km-step[data-d="' + d + '"]'); if (b) b.focus(); }
  function frame() {   // keep the place clear of the panels: move the middle of the picture
    var wide = W >= 760; offX = 0; offY = 0;
    if (wide) offX = (root.classList.contains('km-card-open') ? 170 : 0) - (root.classList.contains('km-list-open') ? 150 : 0); else if (root.classList.contains('km-card-open')) offY = Math.min(ui.card.offsetHeight, H * .5) / 2;
  }

  // ---------- hands: mouse, touch, keys
  var pointers = {}, npt = 0, active = false, moved = 0, pinch = null, downAt = null;
  function stopFlight() { if (tour) { tour = null; ui.tour.classList.remove('km-on'); } if (fly) { fly = null; } Object.assign(want, view); }
  function pan(dx, dy) { var s = view.dist * 2 * Math.tan(camera.fov * Math.PI / 360) / H, f = s / Math.max(Math.sin(view.pitch), .3), cy = Math.cos(view.yaw), sy = Math.sin(view.yaw); want.x -= cy * dx * s + sy * dy * f; want.z -= -sy * dx * s + cy * dy * f; limit(want); }
  function setActive(on) { active = on; root.classList.toggle('km-active', on); if (on) root.classList.add('km-used'); }
  if (coarse) { ui.enter = el('button', 'km-enter', '<span>Tap to explore</span>'); ui.enter.type = 'button'; root.appendChild(ui.enter); ui.enter.addEventListener('click', function () { setActive(true); }); ui.leave = el('button', 'km-btn km-leave', '<span>Done</span>'); ui.leave.type = 'button'; ui.top.appendChild(ui.leave); ui.leave.addEventListener('click', function () { setActive(false); }); root.classList.add('km-touch'); }
  canvas.addEventListener('pointerdown', function (e) {
    if (coarse && !active) return; setActive(true); stopFlight(); canvas.setPointerCapture(e.pointerId); pointers[e.pointerId] = { x: e.clientX, y: e.clientY, b: e.button, shift: e.shiftKey || e.ctrlKey }; npt = Object.keys(pointers).length; moved = 0; downAt = { x: e.clientX, y: e.clientY }; pinch = null; root.classList.add('km-drag');
  });
  canvas.addEventListener('pointermove', function (e) {
    var p = pointers[e.pointerId]; if (!p) return; var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
    if (npt === 1) { if (p.b === 2 || p.b === 1 || p.shift) { want.yaw -= dx * .005; want.pitch += dy * .004; limit(want); } else pan(dx, dy); return; }
    var ids = Object.keys(pointers); if (ids.length < 2) return; var a = pointers[ids[0]], b = pointers[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x), my = (a.y + b.y) / 2;
    if (pinch) { want.dist *= pinch.d / Math.max(d, 1); var da = an - pinch.a; if (da > Math.PI) da -= 2 * Math.PI; if (da < -Math.PI) da += 2 * Math.PI; want.yaw -= da; want.pitch += (my - pinch.y) * .004; limit(want); }
    pinch = { d: d, a: an, y: my };
  });
  function up(e) {
    var p = pointers[e.pointerId]; if (!p) return; delete pointers[e.pointerId]; npt = Object.keys(pointers).length; pinch = null; if (!npt) root.classList.remove('km-drag');
    if (!npt && moved < 6 && downAt) {   // a tap on the land: the nearest place under the finger
      var r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, best = null, bd = 30;
      places.forEach(function (q) { if (!q.on) return; var d = Math.hypot(q.sx - x, q.sy - 6 - y); if (d < bd) { bd = d; best = q; } }); if (best) select(best, true);
    }
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('wheel', function (e) { if (!active) { root.classList.add('km-hint'); clearTimeout(ui.hintT); ui.hintT = setTimeout(function () { root.classList.remove('km-hint'); }, 1600); return; } e.preventDefault(); stopFlight(); want.dist *= Math.exp(clamp(e.deltaY, -240, 240) * (e.ctrlKey ? .01 : .0016)); limit(want); }, { passive: false });
  document.addEventListener('pointerdown', function (e) { if (active && !root.contains(e.target)) setActive(false); });
  root.tabIndex = 0; ui.aria3 = 'Map of Aetherwyn. Arrow keys move, Q and E turn, R and F tilt, plus and minus zoom, square brackets step through the places.'; root.setAttribute('aria-label', 'Map of Aetherwyn. Arrow keys move, Q and E turn, R and F tilt, plus and minus zoom, square brackets step through the places.');
  var keys = {};
  root.addEventListener('keydown', function (e) {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { if (e.key === 'Escape') { openList(false); ui.listBtn.focus(); } return; }
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (k === 'Escape') { if (tour || fly) stopFlight(); else if (selected) select(null); else if (root.classList.contains('km-list-open')) openList(false); else { setActive(false); } return; }
    if (k === ']' || k === '[') { stepPlace(k === ']' ? 1 : -1); e.preventDefault(); return; }
    if (e.target !== root && e.target !== canvas && (k === ' ' || k === 'Enter' || k.indexOf('Arrow') === 0)) return;      // buttons keep their own keys
    if ('ArrowUp ArrowDown ArrowLeft ArrowRight w a s d q e r f + - ='.split(' ').indexOf(k) >= 0) { keys[k] = true; stopFlight(); e.preventDefault(); }
  });
  root.addEventListener('keyup', function (e) { delete keys[e.key.length === 1 ? e.key.toLowerCase() : e.key]; }); root.addEventListener('blur', function () { keys = {}; }, true);
  function held(dt) {
    var m = 620 * dt, x = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), y = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
    if (painted) { if (x || y) { ui.sheet.classList.remove('km-glide'); paintSet(pz.s, pz.x - x * m, pz.y - y * m); } if (keys['+'] || keys['=']) paintZoom(Math.exp(dt * 1.6)); if (keys['-']) paintZoom(Math.exp(-dt * 1.6)); return; }
    if (x || y) pan(-x * m, -y * m); if (keys.q) want.yaw += dt * 1.2; if (keys.e) want.yaw -= dt * 1.2; if (keys.r) want.pitch += dt * .8; if (keys.f) want.pitch -= dt * .8;
    if (keys['+'] || keys['=']) want.dist *= Math.exp(-dt * 1.4); if (keys['-']) want.dist *= Math.exp(dt * 1.4); limit(want);
  }

  // ---------- the painted map: the cartographer's sheet (work/world/agents/cartographer/atlas.py, version 2 of the land) with the same places on it. Plain HTML: drag, wheel, pinch, keys
  var painted = false, PW = 6172, PH = 4072, BW = 1000, BH = BW * PH / PW, PMAX = 4096 * 1.25 / BW, pz = { s: 1, x: 0, y: 0 }, selHot = null, pptr = {}, ppinch = null, pmoved = 0;
  ui.paint = el('div', 'km-paint'); ui.sheet = el('div', 'km-sheet'); ui.sheet.style.width = BW + 'px'; ui.sheet.style.height = BH.toFixed(1) + 'px'; ui.paintImg = el('img'); ui.paintImg.draggable = false; ui.paintImg.width = 1600; ui.paintImg.height = 1056;
  ui.paintImg.alt = 'The painted map of Aetherwyn: Hearthglen in the middle, the Frostlands and the Ironpeak Mountains in the north, Elderwood in the west, Mount Cinder in the south west, the Sunreach Desert in the south, Crownhaven and the Eastern Sea in the east.';
  ui.sheet.appendChild(ui.paintImg); ui.paint.appendChild(ui.sheet); root.insertBefore(ui.paint, ui.labels.nextSibling);
  places.forEach(function (p) {
    var u = ((p.x + 800) * 1.5 + 236) / PW, v = ((p.y + 600) * 1.5 + 236) / PH; if (u < .045 || u > .955 || v < .065 || v > .935) return;      // atlas.py's own sum, tiles to its design px; off the sheet = no dot
    var b = el('button', 'km-h km-k-' + p.kind + ' km-s-' + p.sub + ' km-r' + p.rank, '<i></i>'); b.type = 'button'; b.tabIndex = -1; b.title = p.name; b.setAttribute('aria-label', p.name); b.style.left = (u * 100).toFixed(2) + '%'; b.style.top = (v * 100).toFixed(2) + '%'; p.u = u; p.v = v; p.hot = b;
    b.addEventListener('click', function (e) { e.stopPropagation(); if (pmoved < 6) select(p, true); }); ui.sheet.appendChild(b);
  });
  function paintSet(s, x, y, glide) {   // the sheet never leaves the frame: centred when smaller, edge to edge when larger. It is sized, not scaled: a scaled layer stays as blurred as it was first drawn
    var lo = Math.min(W / BW, H / BH); s = clamp(s, lo, Math.max(lo, PMAX)); var w = BW * s, h = BH * s; x = w <= W ? (W - w) / 2 : clamp(x, W - w, 0); y = h <= H ? (H - h) / 2 : clamp(y, H - h, 0); pz.s = s; pz.x = x; pz.y = y;
    ui.sheet.classList.toggle('km-glide', !!glide && !reduced); ui.sheet.style.width = w.toFixed(1) + 'px'; ui.sheet.style.height = h.toFixed(1) + 'px'; ui.sheet.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; ui.paint.classList.toggle('km-mid', s > 1.5); ui.paint.classList.toggle('km-near', s > 2.3);      // more dots the closer one looks
  }
  function paintZoom(k, cx, cy, glide) { cx = cx == null ? W / 2 : cx; cy = cy == null ? H / 2 : cy; var s = clamp(pz.s * k, Math.min(W / BW, H / BH), PMAX); k = s / pz.s; paintSet(s, cx - (cx - pz.x) * k, cy - (cy - pz.y) * k, glide); }
  function paintTo(p) { if (p.u == null) return; var s = Math.max(pz.s, 2.6), wide = W >= 760; paintSet(s, W / 2 - (wide ? 170 : 0) - p.u * BW * s, H * (wide ? .5 : .3) - p.v * BH * s, true); }
  function setPainted(on) {
    on = !!on; painted = on; root.classList.toggle('km-painted', on); ui.v3.classList.toggle('km-on', !on); ui.vp.classList.toggle('km-on', on); ui.v3.setAttribute('aria-pressed', !on); ui.vp.setAttribute('aria-pressed', on); stopFlight();
    ui.help3 = ui.help3 || ui.help.textContent; ui.help.textContent = on ? (coarse ? 'One finger moves, two fingers zoom. Tap a dot.' : 'Drag to move, scroll to zoom, click a dot. Arrow keys work too.') : ui.help3;
    root.setAttribute('aria-label', on ? 'Painted map of Aetherwyn. Arrow keys move, plus and minus zoom, square brackets step through the places.' : ui.aria3);
    if (!on) return;
    if (!ui.paintImg.getAttribute('src')) { ui.paintImg.src = BASE + 'painted-s.jpg'; var big = new Image(); big.onload = function () { ui.paintImg.src = big.src; }; big.src = BASE + 'painted.webp'; }      // 1600 px first, then the 4096 px sheet
    if (selected && selected.u != null) paintTo(selected); else if (W >= 760) paintSet(0, 0, 0); else { var s = H / BH; paintSet(s, W / 2 - .43 * BW * s, 0); }      // wide: the whole sheet; a phone: full height, Hearthglen in the middle
  }
  ui.paint.addEventListener('pointerdown', function (e) { if (coarse && !active) return; setActive(true); ui.sheet.classList.remove('km-glide'); if (!Object.keys(pptr).length) pmoved = 0; pptr[e.pointerId] = { x: e.clientX, y: e.clientY }; ppinch = null; root.classList.add('km-drag'); });
  function pmove(e) {
    var p = pptr[e.pointerId]; if (!p) return; var dx = e.clientX - p.x, dy = e.clientY - p.y, ids = Object.keys(pptr); p.x = e.clientX; p.y = e.clientY; pmoved += Math.abs(dx) + Math.abs(dy);
    if (ids.length === 1) { paintSet(pz.s, pz.x + dx, pz.y + dy); return; }
    var a = pptr[ids[0]], b = pptr[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y), r = ui.paint.getBoundingClientRect(), mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
    if (ppinch) { paintZoom(d / Math.max(ppinch.d, 1), mx, my); paintSet(pz.s, pz.x + mx - ppinch.x, pz.y + my - ppinch.y); } ppinch = { d: d, x: mx, y: my };
  }
  function pup(e) { if (!pptr[e.pointerId]) return; delete pptr[e.pointerId]; ppinch = null; if (!Object.keys(pptr).length) { root.classList.remove('km-drag'); setTimeout(function () { pmoved = 0; }, 0); } }
  window.addEventListener('pointermove', pmove); window.addEventListener('pointerup', pup); window.addEventListener('pointercancel', pup);
  ui.paint.addEventListener('wheel', function (e) { if (!active) { root.classList.add('km-hint'); clearTimeout(ui.hintT); ui.hintT = setTimeout(function () { root.classList.remove('km-hint'); }, 1600); return; } e.preventDefault(); var r = ui.paint.getBoundingClientRect(); ui.sheet.classList.remove('km-glide'); paintZoom(Math.exp(-clamp(e.deltaY, -240, 240) * (e.ctrlKey ? .01 : .0022)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  ui.paint.addEventListener('dblclick', function (e) { var r = ui.paint.getBoundingClientRect(); paintZoom(2, e.clientX - r.left, e.clientY - r.top, true); });

  // ---------- drawing
  var last = 0, clockT = 0, running = false, onScreen = true, raf = 0, slow = 0, frames = 0;
  function resize() {
    var w = root.clientWidth, h = root.clientHeight; if (!w || !h) return; W = w; H = h; var cap = phone ? 1.25 : 1.75; ratio = Math.min(window.devicePixelRatio || 1, cap) * (api.scale || 1);
    renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; frame(); sizes(); if (painted) paintSet(pz.s, pz.x, pz.y);
  }
  function draw(t) {
    var now = t == null ? performance.now() : t, dt = clamp((now - last) / 1000 || 0, 0, .1); last = now; if (!reduced || api.still) clockT += dt; if (api.still != null) clockT = api.still;
    if (painted) { held(dt); return; }      // the sheet is plain HTML: nothing to render
    held(dt); move(dt); place();
    U.uCam.value.copy(camera.position); U.uPx.value = H * ratio; U.uTime.value = clockT; U.uWind.value.set(clockT * 14, clockT * 5); U.uR0.value = S0 * (phone ? 2.2 : 3) * Math.min(1.25, Math.max(.8, H / 800)) * (api.detail || 1);
    U.uFogK.value = 6.5e-5;
    pm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); frustum.setFromProjectionMatrix(pm); nNodes = 0; var R = S0 << (LEVELS - 1); pick(-R, -R, R, LEVELS - 1); pick(0, -R, R, LEVELS - 1); pick(-R, 0, R, LEVELS - 1); pick(0, 0, R, LEVELS - 1);
    patch.instanceCount = nNodes; nodeAttr.needsUpdate = true;
    sea.position.x = camera.position.x; sea.position.z = camera.position.z;
    var tf = treeFar * quality; U.uTreeFar.value = tf; for (var i = 0; i < treeMeshes.length; i++) { var m = treeMeshes[i]; m.visible = m.geometry.boundingSphere.center.distanceTo(camera.position) < tf + m.geometry.boundingSphere.radius; }
    for (i = 0; i < extras.length; i++) extras[i](clockT, dt);
    renderer.render(scene, camera); label();
    if (ui.north) ui.north.firstChild.style.transform = 'rotate(' + (view.yaw * 180 / Math.PI).toFixed(1) + 'deg)';
  }
  function loop(t) {
    raf = 0; if (!running) return; var before = performance.now(); draw(t); raf = requestAnimationFrame(loop);
    var dtms = t - (loop.t || t); loop.t = t; if (dtms > (phone ? 45 : 26)) slow++; if (++frames >= 90) { if (slow > 45 && (api.scale || 1) > .55) { api.scale = (api.scale || 1) * .82; resize(); } slow = frames = 0; }
  }
  function run() { var go = onScreen && !api.stopped; if (go && !running) { running = true; last = performance.now(); loop.t = 0; raf = requestAnimationFrame(loop); } else if (!go && running) { running = false; if (raf) cancelAnimationFrame(raf); } }
  if (window.KS && KS.visible) KS.visible(root, function () { onScreen = true; run(); }, function () { onScreen = false; setActive(false); run(); });
  else { if (window.IntersectionObserver) new IntersectionObserver(function (es) { onScreen = es[0].isIntersecting; if (!onScreen) setActive(false); run(); }).observe(root); document.addEventListener('visibilitychange', run); } window.addEventListener('resize', resize); if (window.ResizeObserver) new ResizeObserver(resize).observe(root);
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); api.stopped = true; run(); }); canvas.addEventListener('webglcontextrestored', function () { api.stopped = false; run(); });

  setHour(hour); showHour(); fill(); resize(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizes);
  ui.wait.remove(); root.classList.add('km-ready');
  Object.assign(api, {   // for the shell and for tests
    open: function (id) { if (byId[id]) select(byId[id], true); }, close: function () { select(null); }, setHour: function (h) { slider.value = h; setHour(h); showHour(); }, setView: function (v) { fly = tour = null; Object.assign(view, limit(Object.assign({}, view, v))); Object.assign(want, view); },
    view: view, draw: draw, stop: function () { api.stopped = true; run(); }, play: function () { api.stopped = false; run(); }, tour: startTour, paint: setPainted, sheet: pz, places: places, scene: scene, extras: extras, groundY: groundY, U: U, world: world, T: T, material: material, camera: camera, stats: function () { return { nodes: nNodes, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, ratio: ratio }; }
  });
  api.stopped = !!opt.still; run();
  return api;
}
window.KnightMap = { mount: mount };
var host = document.getElementById('world-map');
if (host && !/nomap/.test(location.search)) { var go = function () { window.KnightMap.map = mount(host, { still: /still/.test(location.hash), onOpen: function (p) { if (window.KS && KS.viewer) KS.viewer([{ src: p.picture, cap: p.name, kind: '3D preview, made outside Unity' }]); } }); }; if (window.KS && KS.whenNear) KS.whenNear(host, go, 700); else go(); }
})();
}
