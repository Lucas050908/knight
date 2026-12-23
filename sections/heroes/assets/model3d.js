/* Knight Shift: window.KSModel. Reads a KSM1 figure (format: sections/heroes/MODEL3D.md) and shows it on a turntable. Needs THREE r128 (KS.three()).

   const model = await KSModel.load(url, THREE)            url of a .ksm.json file ({"ksm": base64})
     model.object   THREE.Group, feet at y = 0, faces +z    model.height, model.tint, model.clips (names)
     model.play(name) -> seconds or 0 if there is no such clip (plays once, then back to "idle")
     model.update(dt)   call each frame if you do not use the stage     model.onAt = (clipName) => {}  the moment of the blow
     model.dispose()
   const stage = KSModel.stage(canvas, { THREE, tint: '#f3b33d', dpr: 1.75, still: false, onTap: fn, plinth: true })
     stage.show(model)   puts it on the plinth (the one before is taken off, not disposed)
     stage.start() / stage.stop()   the loop     stage.turn(radians)     stage.setTint('#rrggbb')
     stage.burst('ring' | 'fountain' | 'flash' | 'sparks' | 'storm', '#rrggbb', from)   a short effect of sparks (from: THREE.Vector3, optional)
     stage.leave() / stage.enter(model, fn)   the one on the plinth steps back into the dark, the next walks into the light (fn when he stands there)
     stage.setSign(svgPath)   the sign that glows on the front of the plinth     stage.flash(k), stage.pulse(k)   lights and ring flare
     stage.point(part, tip) -> [x, y] on the canvas     stage.place(part, tip) -> Vector3     stage.aim(angle, seconds)
     stage.dispose()
   The canvas is transparent: put your own picture behind it. Drag, touch and left/right arrow keys turn the figure; a tap calls onTap. */
'use strict';
window.KSModel = (() => {
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };

  function parse(buf) {
    const dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x314d534b) throw new Error('not a KSM1 file');
    const n = dv.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n)));
    let o = 8 + n;
    const take = (T, count) => { const a = new T(buf.slice(o, o + count * T.BYTES_PER_ELEMENT)); o += count * T.BYTES_PER_ELEMENT; return a; };
    for (const p of head.parts) p.pos = take(Int16Array, p.verts * 3);
    for (const p of head.parts) p.tri = take(Uint16Array, p.tris * 3);
    for (const p of head.parts) p.col = take(Uint8Array, p.tris * 4);
    for (const c of head.clips) c.data = c.tracks.map(([, kind]) => take(Int16Array, c.frames * (kind === 'q' ? 4 : kind === 'p' ? 3 : 1)));
    return head;
  }

  function geometry(THREE, p, unit) {
    // triangles sorted by kind (paint, metal, glow) so one mesh draws each kind with its own material
    const order = [...Array(p.tris).keys()].sort((a, b) => p.col[a * 4 + 3] - p.col[b * 4 + 3]);
    const P = new Float32Array(p.tris * 9), N = new Float32Array(p.tris * 9), C = new Float32Array(p.tris * 9), g = new THREE.BufferGeometry();
    let sm = null;
    if (p.smooth) sm = new Float32Array(p.verts * 3);
    let kind = -1, start = 0; const groups = [];
    order.forEach((t, k) => {
      const kd = Math.min(p.col[t * 4 + 3], 2);
      if (kd !== kind) { if (kind >= 0) groups.push([start, k * 3 - start, kind]); kind = kd; start = k * 3; }
      for (let c = 0; c < 3; c++) {
        const v = p.tri[t * 3 + c] * 3, w = k * 9 + c * 3;
        P[w] = p.pos[v] * unit; P[w + 1] = p.pos[v + 1] * unit; P[w + 2] = p.pos[v + 2] * unit;
        C[w] = lin(p.col[t * 4]); C[w + 1] = lin(p.col[t * 4 + 1]); C[w + 2] = lin(p.col[t * 4 + 2]);
      }
      const w = k * 9, ax = P[w + 3] - P[w], ay = P[w + 4] - P[w + 1], az = P[w + 5] - P[w + 2], bx = P[w + 6] - P[w], by = P[w + 7] - P[w + 1], bz = P[w + 8] - P[w + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      if (sm) for (let c = 0; c < 3; c++) { const v = p.tri[t * 3 + c] * 3; sm[v] += nx; sm[v + 1] += ny; sm[v + 2] += nz; }   // weighted by area
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      for (let c = 0; c < 3; c++) { N[w + c * 3] = nx; N[w + c * 3 + 1] = ny; N[w + c * 3 + 2] = nz; }
    });
    if (kind >= 0) groups.push([start, p.tris * 3 - start, kind]);
    if (sm) order.forEach((t, k) => { for (let c = 0; c < 3; c++) { const v = p.tri[t * 3 + c] * 3, w = k * 9 + c * 3, l = Math.hypot(sm[v], sm[v + 1], sm[v + 2]) || 1; N[w] = sm[v] / l; N[w + 1] = sm[v + 1] / l; N[w + 2] = sm[v + 2] / l; } });
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    groups.forEach(([s, n, k]) => g.addGroup(s, n, k));
    return g;
  }

  function build(THREE, head) {
    const mats = [
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.25 }),
      new THREE.MeshBasicMaterial({ vertexColors: true }),
    ];
    const object = new THREE.Group(), nodes = [], geos = [], Q = THREE.Quaternion, V = THREE.Vector3;
    head.parts.forEach((p) => {
      const node = p.tris ? new THREE.Mesh(geometry(THREE, p, head.unit), mats) : new THREE.Group();
      if (p.tris) geos.push(node.geometry);
      node.name = p.name; node.position.fromArray(p.pivot); node.quaternion.fromArray(p.rest); node.visible = !p.hide;
      (p.parent < 0 ? object : nodes[p.parent]).add(node); nodes.push(node);
    });
    const rest = head.parts.map((p) => ({ q: new Q().fromArray(p.rest), p: new V().fromArray(p.pivot), s: p.hide ? 0 : 1 }));
    const tips = head.parts.map((p) => { let far = -1, k = 0; for (let i = 0; i < p.verts; i++) { const d = p.pos[i * 3] ** 2 + p.pos[i * 3 + 1] ** 2 + p.pos[i * 3 + 2] ** 2; if (d > far) { far = d; k = i; } } const far1 = k; far = -1; for (let i = 0; i < p.verts; i++) { const d = (p.pos[i * 3] - p.pos[far1 * 3]) ** 2 + (p.pos[i * 3 + 1] - p.pos[far1 * 3 + 1]) ** 2 + (p.pos[i * 3 + 2] - p.pos[far1 * 3 + 2]) ** 2; if (d > far) { far = d; k = i; } }
      return p.verts ? [new V(p.pos[far1 * 3], p.pos[far1 * 3 + 1], p.pos[far1 * 3 + 2]).multiplyScalar(head.unit), new V(p.pos[k * 3], p.pos[k * 3 + 1], p.pos[k * 3 + 2]).multiplyScalar(head.unit)] : [new V(), new V()]; });
    const pose = () => rest.map((r) => ({ q: r.q.clone(), p: r.p.clone(), s: r.s }));
    const cur = pose(), from = pose(), q2 = new Q(), v2 = new V();
    const clips = {}; head.clips.forEach((c) => { clips[c.name] = c; });
    // the pose of a clip at a time, into `out`
    function sample(c, t, out) {
      out.forEach((o, i) => { o.q.copy(rest[i].q); o.p.copy(rest[i].p); o.s = rest[i].s; });
      (c.show || []).forEach((i) => { out[i].s = 1; });
      const x = Math.min(Math.max(t * c.fps, 0), c.frames - 1), a = Math.min(Math.floor(x), c.frames - 2 < 0 ? 0 : c.frames - 2), u = x - a, b = Math.min(a + 1, c.frames - 1);
      c.tracks.forEach(([part, kind], k) => {
        const d = c.data[k], o = out[part];
        if (kind === 'q') { o.q.set(d[a * 4], d[a * 4 + 1], d[a * 4 + 2], d[a * 4 + 3]); q2.set(d[b * 4], d[b * 4 + 1], d[b * 4 + 2], d[b * 4 + 3]); o.q.normalize().slerp(q2.normalize(), u); }
        else if (kind === 'p') { o.p.set(d[a * 3], d[a * 3 + 1], d[a * 3 + 2]); v2.set(d[b * 3], d[b * 3 + 1], d[b * 3 + 2]); o.p.lerp(v2, u).multiplyScalar(head.unit); }
        else o.s = (u < 0.5 ? d[a] : d[b]) > 16000 ? 1 : 0;
      });
    }
    let clip = clips.idle || null, time = 0, idleTime = 0, fade = 1, told = true;
    const hangs = head.parts.map((p, i) => (p.hang ? { node: nodes[i], last: null, sw: new V(), sp: new V() } : null)).filter(Boolean);
    const wq = new Q(), rq = new Q(), wp = new V(), e = new THREE.Euler();
    const model = {
      object, height: head.height, tint: head.tint || '#f3b33d', name: head.name, clips: Object.keys(clips), onAt: null,
spot(name, tip, out) { const i = head.parts.findIndex((p) => p.name === name); if (i < 0) return null; if (tip) out.copy(tips[i][tip === 2 ? 1 : 0]); else out.set(0, 0, 0); return nodes[i].localToWorld(out); },   // where a part is in the world: its joint, its far end (tip 1) or the end opposite that (tip 2)
            play(name) {
        const c = clips[name]; if (!c) return 0;
        cur.forEach((o, i) => { from[i].q.copy(o.q); from[i].p.copy(o.p); });
        clip = c; time = 0; fade = 0; told = !(c.at > 0); return c.seconds;
      },
      update(dt, idleScale = 1) {
        if (clip) {
          const idle = clip === clips.idle;
          if (idle) { idleTime = (idleTime + dt * idleScale) % clip.seconds; sample(clip, idleTime, cur); }
          else {
            time += dt; sample(clip, time, cur);
            if (!told && time >= clip.at) { told = true; if (model.onAt) model.onAt(clip.name); }
            if (time >= clip.seconds) { cur.forEach((o, i) => { from[i].q.copy(o.q); from[i].p.copy(o.p); }); clip = clips.idle || null; fade = 0; }
          }
          if (fade < 1) { fade = Math.min(1, fade + dt / 0.18); const k = fade * fade * (3 - 2 * fade); cur.forEach((o, i) => { o.q.copy(q2.copy(from[i].q).slerp(o.q, k)); o.p.copy(v2.copy(from[i].p).lerp(o.p, k)); }); }
          cur.forEach((o, i) => { nodes[i].quaternion.copy(o.q); nodes[i].position.copy(o.p); nodes[i].visible = !!o.s; });
        }
        if (hangs.length && dt > 0) {   // a lantern or a bell hangs down and swings when its hook moves (as KnightPersonVisual.Hang)
          object.updateMatrixWorld(true); const h = Math.min(dt, 0.033);
          nodes[0].getWorldQuaternion(rq);
          for (const g of hangs) {
            g.node.getWorldPosition(wp);
            if (g.last) {
              v2.copy(wp).sub(g.last).divideScalar(h).applyQuaternion(wq.copy(rq).invert());
              const px = Math.max(-48, Math.min(48, v2.z * 2.4 * 57.3 / 57.3)), pz = Math.max(-48, Math.min(48, -v2.x * 2.4));
              g.sp.x += ((px - g.sw.x) * 90 - g.sp.x * 5) * h; g.sp.z += ((pz - g.sw.z) * 90 - g.sp.z * 5) * h; g.sw.x += g.sp.x * h; g.sw.z += g.sp.z * h;
            } else g.last = new V();
            g.last.copy(wp);
            g.node.parent.getWorldQuaternion(wq).invert();
            g.node.quaternion.copy(wq).multiply(rq).multiply(q2.setFromEuler(e.set(g.sw.x * 0.01745, 0, g.sw.z * 0.01745)));
          }
        }
      },
      dispose() { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); },
    };
    model.update(0);
    return model;
  }

  async function load(url, THREE) {
    const r = await fetch(url); if (!r.ok) throw new Error(url + ': ' + r.status);
    const b64 = (await r.json()).ksm, bin = atob(b64), bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return build(THREE, parse(bytes.buffer));
  }

  function dot(THREE, stops) {   // a soft round picture for shadow and sparks
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    stops.forEach(([at, col]) => g.addColorStop(at, col)); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  function stage(canvas, opts) {
    const THREE = opts.THREE, renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    renderer.outputEncoding = THREE.sRGBEncoding; renderer.setClearColor(0, 0);
    // scene > slot (steps back into the dark and forward again) > table (turns) > figure; the plinth stands still
    const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60), slot = new THREE.Group(), table = new THREE.Group(); scene.add(slot); slot.add(table);
    // the game's light: a warm key from the front right, blue from the sky, and a cold rim from behind
    const key = new THREE.DirectionalLight(0xffdfae, 1.25); key.position.set(2.2, 3.6, 3.2); scene.add(key);
    const sky = new THREE.HemisphereLight(0x7f9fe6, 0x3a2c22, 0.62); scene.add(sky);
    const rim = new THREE.DirectionalLight(0x9cc2ff, 1.1); rim.position.set(-2.6, 2.4, -3.4); scene.add(rim);
    const rim2 = new THREE.DirectionalLight(0xffffff, 0.5); rim2.position.set(3, 1.2, -3); scene.add(rim2);
    const lamps = [[key, 1.25], [sky, 0.62], [rim, 1.1], [rim2, 0.5]];
    const tint = new THREE.Color(opts.tint || '#f3b33d'), tmp = new THREE.Color();
    // the plinth: dark stone in three steps, carved blocks round the drum, a ring of light cut into the top and the figure's sign on the front
    const plinth = new THREE.Group(); scene.add(plinth); let ring = null, sign = null, signX = null;
    if (opts.plinth !== false) {
      const stone = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true });
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.86, 0.1, 16), stone(0x030407)); top.position.y = -0.05; top.rotation.y = Math.PI / 16;
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.18, 16), stone(0x010204)); drum.position.y = -0.18;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 1.06, 0.15, 16), stone(0x020306)); base.position.y = -0.335; base.rotation.y = Math.PI / 16;
      plinth.add(top, drum, base);
      const block = new THREE.BoxGeometry(0.17, 0.11, 0.1), bm = stone(0x040509);
      for (let k = 1; k < 14; k++) { const a = k / 14 * 6.2832, b = new THREE.Mesh(block, bm); b.position.set(Math.sin(a) * 0.74, -0.18, Math.cos(a) * 0.74); b.rotation.y = a; plinth.add(b); }
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.1), stone(0x020306)); plate.position.set(0, -0.18, 0.76); plinth.add(plate);
      const glow = (map) => new THREE.MeshBasicMaterial({ map, color: tint.clone(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
      ring = new THREE.Mesh(new THREE.RingGeometry(0.7, 0.735, 56), glow(null)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.006;
      const sc = document.createElement('canvas'); sc.width = sc.height = 128; signX = sc.getContext('2d');
      sign = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 0.25), glow(new THREE.CanvasTexture(sc))); sign.position.set(0, -0.18, 0.815);
      plinth.add(ring, sign);
    }
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: dot(THREE, [[0, 'rgba(0,0,0,.62)'], [0.55, 'rgba(0,0,0,.3)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.004; table.add(shadow);
    // sparks: 48 motes of dust that drift up through the light, and the rest kept for bursts
    const AMB = 48, N = 300, sp = { p: new Float32Array(N * 3), c: new Float32Array(N * 3), v: new Float32Array(N * 3), life: new Float32Array(N), max: new Float32Array(N), col: new Float32Array(N * 3), k: new Float32Array(N * 3) };
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp.p, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sp.c, 3));
    const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.085, map: dot(THREE, [[0, 'rgba(255,255,255,1)'], [0.35, 'rgba(255,255,255,.5)'], [1, 'rgba(255,255,255,0)']]), vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    sparks.frustumCulled = false; scene.add(sparks);
    let H = 2.2;
    const born = (i, anywhere) => {
      const a = Math.random() * 6.283, r = 0.2 + Math.random() * 0.95;
      sp.p[i * 3] = Math.cos(a) * r; sp.p[i * 3 + 1] = anywhere ? Math.random() * H * 1.1 : -0.1; sp.p[i * 3 + 2] = Math.sin(a) * r;
      sp.v[i * 3] = (Math.random() - 0.5) * 0.05; sp.v[i * 3 + 1] = 0.06 + Math.random() * 0.16; sp.v[i * 3 + 2] = (Math.random() - 0.5) * 0.05;
      sp.max[i] = 5 + Math.random() * 6; sp.life[i] = anywhere ? Math.random() * sp.max[i] : 0; const pale = 0.45 * Math.random(); sp.col[i * 3] = tint.r + (1 - tint.r) * pale; sp.col[i * 3 + 1] = tint.g + (1 - tint.g) * pale; sp.col[i * 3 + 2] = tint.b + (1 - tint.b) * pale;
    };
    for (let i = 0; i < AMB; i++) born(i, true);
    for (let i = AMB; i < N; i++) sp.life[i] = sp.max[i] = 1;
    let next = AMB;
    // burst(shape, colour, from): 'ring' along the floor, 'fountain' from the head, 'flash' all round, 'sparks' struck off a point (they fall and bounce), 'storm' lights that wind outwards and up
    function burst(shape, colour, from) {
      tmp.set(colour || '#' + tint.getHexString()); const count = shape === 'flash' ? 36 : shape === 'storm' ? 150 : shape === 'sparks' ? 110 : 72;
      for (let k = 0; k < count; k++) {
        const i = next; next = next + 1 >= N ? AMB : next + 1; const a = (k / count) * 6.283 + Math.random() * 0.2;
        let x = 0, y = H * 0.55, z = 0.2, vx, vy, vz, g = 1.6, drag = 1.8, wind = 0, life = 0.7 + Math.random() * 0.7, hot = 1.6;
        if (from) { x = from.x; y = from.y; z = from.z; }
        if (shape === 'ring') { y = 0.06; x = Math.cos(a) * 0.3; z = Math.sin(a) * 0.3; vx = Math.cos(a) * 2.4; vz = Math.sin(a) * 2.4; vy = 0.25 + Math.random() * 0.5; }
        else if (shape === 'fountain') { if (!from) y = H * 0.9; vx = Math.cos(a) * (0.3 + Math.random() * 0.7); vz = Math.sin(a) * (0.3 + Math.random() * 0.7); vy = 1.4 + Math.random() * 1.6; }
        else if (shape === 'sparks') { const s = 1.2 + Math.random() * 3.4; vx = Math.cos(a) * s; vz = Math.sin(a) * s * 0.7; vy = 0.6 + Math.random() * 3.2; g = 7; drag = 0.5; life = 0.8 + Math.random() * 0.9; hot = 2.2; }
        else if (shape === 'storm') { const s = 0.5 + Math.random() * 2.2; vx = Math.cos(a) * s; vz = Math.sin(a) * s; vy = 0.2 + Math.random() * 1.9; g = -0.25; drag = 0.55; wind = (Math.random() < 0.5 ? -1 : 1) * (1.6 + Math.random() * 2.4); life = 1.5 + Math.random() * 1.6; hot = 1.9; }
        else { const b = (Math.random() - 0.5) * 3; vx = Math.cos(a) * Math.cos(b) * 2.2; vz = Math.sin(a) * Math.cos(b) * 2.2; vy = Math.sin(b) * 2.2; }
        sp.p[i * 3] = x; sp.p[i * 3 + 1] = y; sp.p[i * 3 + 2] = z; sp.v[i * 3] = vx; sp.v[i * 3 + 1] = vy; sp.v[i * 3 + 2] = vz; sp.k[i * 3] = g; sp.k[i * 3 + 1] = drag; sp.k[i * 3 + 2] = wind;
        sp.max[i] = life; sp.life[i] = 0; const w = Math.random() < 0.3 ? 0.6 : 0; sp.col[i * 3] = (tmp.r + (1 - tmp.r) * w) * hot; sp.col[i * 3 + 1] = (tmp.g + (1 - tmp.g) * w) * hot; sp.col[i * 3 + 2] = (tmp.b + (1 - tmp.b) * w) * hot;
      }
    }
    function moveSparks(dt, slow) {
      for (let i = 0; i < N; i++) {
        const amb = i < AMB, h = amb ? dt * slow : dt; sp.life[i] += h;
        if (sp.life[i] >= sp.max[i]) { if (amb) born(i, false); else { sp.c[i * 3] = sp.c[i * 3 + 1] = sp.c[i * 3 + 2] = 0; continue; } }
        if (!amb) {
          sp.v[i * 3 + 1] -= sp.k[i * 3] * h; const d = 1 - sp.k[i * 3 + 1] * h, wd = sp.k[i * 3 + 2] * h; sp.v[i * 3] *= d; sp.v[i * 3 + 2] *= d;
          if (wd) { const c = Math.cos(wd), s = Math.sin(wd), vx = sp.v[i * 3], vz = sp.v[i * 3 + 2]; sp.v[i * 3] = vx * c - vz * s; sp.v[i * 3 + 2] = vx * s + vz * c; }
          if (sp.p[i * 3 + 1] < 0.01 && sp.v[i * 3 + 1] < 0 && Math.hypot(sp.p[i * 3], sp.p[i * 3 + 2]) < 0.82) { sp.v[i * 3 + 1] *= -0.4; sp.p[i * 3 + 1] = 0.01; }   // bounce on the plinth
        } else sp.p[i * 3] += Math.sin(sp.life[i] * 1.3 + i) * 0.06 * h;
        sp.p[i * 3] += sp.v[i * 3] * h; sp.p[i * 3 + 1] += sp.v[i * 3 + 1] * h; sp.p[i * 3 + 2] += sp.v[i * 3 + 2] * h;
        const u = sp.life[i] / sp.max[i], f = amb ? Math.sin(u * 3.1416) * (0.4 + 0.3 * Math.sin(sp.life[i] * 5 + i)) * lit : (1 - u) * (1 - u);
        sp.c[i * 3] = sp.col[i * 3] * f; sp.c[i * 3 + 1] = sp.col[i * 3 + 1] * f; sp.c[i * 3 + 2] = sp.col[i * 3 + 2] * f;
      }
      sg.attributes.position.needsUpdate = true; sg.attributes.color.needsUpdate = true;
    }

    let model = null, yaw = -0.35, spin = 0, raf = 0, last = 0, w = 0, h = 0, alive = false, clock = 0;
    let lit = 1, move = null, waiting = null, boost = 0, pulse = 0, aim = null;   // lit: 0 in the dark .. 1; move: the step back or forward that is going on
    const BACK = -1.6, v3 = new THREE.Vector3();
    function frame() {
      const top = H + 0.3, bottom = opts.plinth !== false ? -0.72 : -0.08, mid = (top + bottom) / 2, t = Math.tan(camera.fov * Math.PI / 360);
      const d = Math.max((top - bottom) / 2 / t, 1.12 / (t * camera.aspect)) * 1.02;
      camera.position.set(0, mid + d * 0.13, d); camera.lookAt(0, mid, 0);
    }
    function size() {
      const W = canvas.clientWidth, Hh = canvas.clientHeight; if (!W || !Hh || (W === w && Hh === h)) return;
      w = W; h = Hh; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, opts.dpr || 1.75)); renderer.setSize(W, Hh, false); camera.aspect = W / Hh; camera.updateProjectionMatrix(); frame();
    }
    function put(m) { if (model) table.remove(model.object); model = m; if (m) { table.add(m.object); H = m.height; frame(); } }
    function draw(dt) {
      size(); clock += dt;
      if (move) {
        move.t += dt;
        if (move.out) {   // the one who stood here steps back into the dark
          const u = Math.min(move.t / 0.24, 1); slot.position.z = move.z + (BACK - move.z) * u * u; lit = move.lit * (1 - u);
          if (u >= 1) { put(null); move = null; if (waiting) { const x = waiting; waiting = null; enter(x.m, x.fn); } }
        } else {          // the new one comes forward into the light
          const u = Math.min(move.t / 0.5, 1); slot.position.z = BACK * Math.pow(1 - u, 3); lit = Math.min(1, u * 1.7); if (u >= 1) move = null;
        }
      }
      if (aim && !drag) { aim.t += dt; const u = Math.min(aim.t / aim.d, 1); yaw = aim.a + (aim.b - aim.a) * u * u * (3 - 2 * u); spin = 0; if (u >= 1) aim = null; }
      else if (!drag) { yaw += spin * dt; spin *= Math.exp(-3 * dt); }
      table.rotation.y = yaw; boost *= Math.exp(-5 * dt); pulse *= Math.exp(-2.4 * dt);
      for (const [l, k] of lamps) l.intensity = k * lit * (1 + boost);
      if (ring) { ring.material.opacity = Math.min(1, (0.3 + 0.12 * Math.sin(clock * 1.7)) * (0.25 + 0.75 * lit) + pulse); sign.material.opacity = Math.min(1, 0.6 + 0.18 * Math.sin(clock * 1.7 + 1) + pulse); ring.scale.setScalar(1 + pulse * 0.05); }
      let lift = 0; if (model) { model.update(dt, opts.still ? 0 : 1); lift = Math.max(0, model.object.children[0].position.y); }
      const s = 1.35 / (1 + lift * 2); shadow.scale.set(s, s, 1); shadow.material.opacity = (model ? lit : 0) / (1 + lift * 3);
      moveSparks(dt, opts.still ? 0 : 1);
      renderer.render(scene, camera);
    }
    function loop(now) { raf = requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000, 0.05); last = now; draw(dt); }
    function show(m) { move = null; waiting = null; slot.position.z = 0; lit = 1; put(m); if (!alive) draw(0); }
    function leave() { if (opts.still || !alive || !model || (move && move.out)) return; move = { out: true, t: 0, z: slot.position.z, lit }; }
    function enter(m, fn) {   // after leave(): waits until the old one is gone, then walks m in; fn runs the moment m stands on the plinth
      if (move && move.out) { waiting = { m, fn }; return; }
      if (opts.still || !alive) { show(m); if (fn) fn(); return; }
      put(m); if (fn) fn(); move = { out: false, t: 0 }; slot.position.z = BACK; lit = 0; pulse = 1;
    }
    // turning: drag and touch (sideways only, so the page still scrolls), arrow keys
    let drag = null;
    const down = (e) => { drag = { x: e.clientX, x0: e.clientX, t: performance.now(), moved: false }; aim = null; };
    const moved = (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (Math.abs(e.clientX - drag.x0) > 6) drag.moved = true; const now = performance.now(); yaw += dx * 0.011; spin = dx * 0.011 / Math.max((now - drag.t) / 1000, 0.008); spin = Math.max(-9, Math.min(9, spin)); drag.x = e.clientX; drag.t = now; if (!alive) draw(0); };
    const up = (e) => { if (!drag) return; const tap = !drag.moved; if (performance.now() - drag.t > 120) spin = 0; drag = null; if (tap && e.type === 'pointerup' && opts.onTap) opts.onTap(); };
    const keyd = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { yaw += e.key === 'ArrowLeft' ? -0.3 : 0.3; aim = null; e.preventDefault(); e.stopPropagation(); if (!alive) draw(0); } else if ((e.key === 'Enter' || e.key === ' ') && opts.onTap) { e.preventDefault(); opts.onTap(); } };
    canvas.style.touchAction = 'pan-y'; canvas.addEventListener('pointerdown', down); window.addEventListener('pointermove', moved); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); canvas.addEventListener('keydown', keyd);
    const ro = new ResizeObserver(() => { size(); if (!alive) draw(0); }); ro.observe(canvas);
    return {
      renderer, scene, camera, burst, show, leave, enter,
      setTint(c) { tint.set(c); for (let i = 0; i < AMB; i++) { sp.col[i * 3] = tint.r; sp.col[i * 3 + 1] = tint.g; sp.col[i * 3 + 2] = tint.b; } rim2.color.copy(tint).lerp(new THREE.Color(0xffffff), 0.4); if (ring) { ring.material.color.copy(tint); sign.material.color.copy(tint).lerp(new THREE.Color(0xffffff), 0.25); } },
      setSign(d) {   // the sign on the plinth: an SVG path in a 24 x 24 box, drawn as a line of light ('' = none)
        if (!signX) return; const x = signX; x.clearRect(0, 0, 128, 128);
        if (d) { const p = new Path2D(d); x.save(); x.translate(16, 16); x.scale(4, 4); x.lineWidth = 2; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#fff'; x.shadowColor = '#fff'; x.shadowBlur = 14; x.stroke(p); x.shadowBlur = 0; x.stroke(p); x.restore(); }
        sign.material.map.needsUpdate = true; if (!alive) draw(0);
      },
      point(name, tip) {   // where a part of the figure is on the canvas, in CSS pixels from its top left corner (null without a figure or such a part)
        if (!model) return null; scene.updateMatrixWorld(); if (!model.spot(name, tip, v3)) return null; v3.project(camera); return [(v3.x * 0.5 + 0.5) * w, (0.5 - v3.y * 0.5) * h];
      },
      place(name, tip) { if (!model) return null; scene.updateMatrixWorld(); return model.spot(name, tip, new THREE.Vector3()); },   // the same in the scene's metres, for burst(shape, colour, from)
      aim(to, seconds) { to += Math.round((yaw - to) / 6.2832) * 6.2832; aim = { a: yaw, b: to, t: 0, d: seconds || 0.3 }; },   // turn the figure to an angle (0 = facing us, + = to our right)
      flash(k) { boost = Math.max(boost, k); }, pulse(k) { pulse = Math.max(pulse, k); },   // the lights flare; the ring on the plinth flares
      turn(a) { yaw += a; if (!alive) draw(0); }, face(a) { yaw = a; spin = 0; aim = null; },
      start() { if (alive) return; alive = true; last = performance.now(); raf = requestAnimationFrame(loop); },
      stop() { alive = false; cancelAnimationFrame(raf); },
      dispose() { this.stop(); ro.disconnect(); canvas.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', moved); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); canvas.removeEventListener('keydown', keyd); renderer.dispose(); },
    };
  }
  return { load, stage, parse };
})();
