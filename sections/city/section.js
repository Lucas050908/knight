{
/* city: the far view of Crownhaven is one quad in WebGL. Three pictures go in: the day render, the night render and our own light map
   (red = how much lamp light a pixel gets, green = the moment its lamp is lit, blue = halo and beam of the Crown Lantern).
   t runs 0 (day) to 1 (night) from the scroll or the dial. Without WebGL the two pictures simply fade. */
const { $, $$, el, reduced, phone, whenNear, visible } = KS;
const root = $('#city'), far = $('.cv-far', root), stage = $('.cv-stage', root), canvas = $('.cv-sky', root);
const range = $('#city-time'), out = $('#city-time-out'), beats = $$('.cv-beats li', root), marks = $$('.cv-marks button', root);
const A = 'sections/city/assets/', ASPECT = 16 / 9;
let t = reduced ? 1 : 0, goal = t, live = false, draw = null, raf = 0, clock = 0;

const name = (v) => v < .18 ? 'Day' : v < .34 ? 'Late afternoon' : v < .6 ? 'Dusk' : v < .84 ? 'Lamps are lit' : 'Night';
const show = () => {
  const v = Math.round(goal * 1000); if (+range.value !== v) range.value = v;
  const n = name(goal); if (out.textContent !== n) { out.textContent = n; range.setAttribute('aria-valuetext', n); }
  for (const b of beats) b.classList.toggle('on', reduced ? b === beats[beats.length - 1] : goal >= +b.dataset.from && goal < +b.dataset.to);
  for (const m of marks) m.setAttribute('aria-pressed', String(Math.abs(goal - +m.dataset.t) < .08));
};
const fromScroll = () => {
  if (reduced) return;
  const r = far.getBoundingClientRect(), room = r.height - innerHeight; if (room <= 0) return;
  goal = Math.min(1, Math.max(0, (-r.top / room - .04) / .8)); show();
};
range.addEventListener('input', () => { goal = range.value / 1000; show(); });
for (const m of marks) m.addEventListener('click', () => { goal = +m.dataset.t; show(); });

/* how the picture sits in the stage: wide screens crop it, narrow ones show the middle half and get more sky above (the beam has room there) */
const place = () => {
  const w = stage.clientWidth, h = stage.clientHeight, a = w / h, f = Math.min(1, Math.max(.44, a / ASPECT)), span = f * ASPECT / a, tall = span > 1.001;
  return { map: [f, span, .5 - f / 2, tall ? 1 - span : (1 - span) * .36], tall, w, h };
};

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FRAG = `precision highp float;
uniform sampler2D D,N,L;uniform vec2 res;uniform vec4 map;uniform float T,clock,tall;
vec3 sky(sampler2D s){vec3 c=vec3(0.);for(int i=0;i<6;i++){float x=.05+.05*float(i);c+=texture2D(s,vec2(x,.012)).rgb+texture2D(s,vec2(1.-x,.012)).rgb;}return c/12.;}
float hash(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 s=vec2(gl_FragCoord.x/res.x,1.-gl_FragCoord.y/res.y),uv=s*map.xy+map.zw,q=vec2(uv.x,max(uv.y,.004));
  vec3 d=texture2D(D,q).rgb,n=texture2D(N,q).rgb,l=texture2D(L,q).rgb;
  float up=max(-uv.y,0.),k=tall*smoothstep(.07,-.03,uv.y);
  if(k>0.){                                              /* above the picture: its own sky goes on, darker towards the top, with stars at night */
    vec2 g=floor(gl_FragCoord.xy/3.);float st=step(.9965,hash(g))*(.5+.5*sin(clock*1.3+hash(g+7.)*40.));
    d=mix(d,sky(D)*(1.-.10*min(up,1.)),k);n=mix(n,sky(N)*(1.-.30*min(up,1.))+vec3(.75,.8,1.)*st*.8,k);
    l=mix(l,vec3(0.,0.,texture2D(L,vec2(uv.x,.006)).b*exp(-up*1.1)),k);}
  float dusk=smoothstep(.2,.68,T),gold=smoothstep(0.,.3,T)*(1.-smoothstep(.36,.66,T));
  float band=exp(-pow((uv.y-.5)/.2,2.)),low=smoothstep(.1,.6,uv.y);
  vec3 dg=d*mix(vec3(1.),mix(vec3(1.06,.93,.82),vec3(1.1,.84,.68),low),gold)+vec3(.7,.3,.1)*band*gold*.1;   /* golden hour: warm low sky, rose walls */
  vec3 c=mix(dg,n,dusk);
  float on=step(.004,l.g)*smoothstep(l.g-.012,l.g+.012,(T-.3)/.52),fl=.93+.07*sin(clock*3.1+l.g*90.);
  c+=vec3(1.,.76,.38)*l.r*(on*fl-dusk);
  float beam=smoothstep(.84,.98,T),pulse=.94+.06*sin(clock*1.7);
  c+=mix(vec3(1.,.72,.42),vec3(.9,.95,1.),smoothstep(0.,.2,.224-uv.y))*l.b*.62*beam*pulse;
  gl_FragColor=vec4(c,1.);}`;

const picture = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = A + src; });
const fade = (imgs) => {                                  /* no WebGL: night over day, plain */
  const [d, n] = imgs; d.alt = canvas.getAttribute('aria-label'); n.alt = ''; d.className = n.className = 'cv-still'; canvas.replaceWith(d, n);
  draw = () => { n.style.opacity = Math.min(1, t * 1.25); };
};
const start = async () => {
  let imgs; try { imgs = await Promise.all(['far-day.jpg', 'far-night.jpg', 'far-light.png'].map(picture)); } catch (e) { return; }
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
  if (!gl) return fade(imgs);
  const sh = (kind, src) => { const s = gl.createShader(kind); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return fade(imgs);
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
  const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  imgs.forEach((im, i) => {
    let src = im; if (im.width > max) { src = el('canvas', { width: max, height: Math.round(max / ASPECT) }); src.getContext('2d').drawImage(im, 0, 0, src.width, src.height); }
    gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, src);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.uniform1i(gl.getUniformLocation(pr, 'DNL'[i]), i);
  });
  const U = Object.fromEntries(['res', 'map', 'T', 'clock', 'tall'].map((n) => [n, gl.getUniformLocation(pr, n)]));
  let size = '';
  draw = () => {
    const p = place(), dpr = Math.min(devicePixelRatio || 1, phone ? 1.25 : 1.75), W = Math.round(p.w * dpr), H = Math.round(p.h * dpr);
    if (size !== W + 'x' + H) { size = W + 'x' + H; canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
    gl.uniform2f(U.res, W, H); gl.uniform4fv(U.map, p.map); gl.uniform1f(U.tall, p.tall ? 1 : 0); gl.uniform1f(U.T, t); gl.uniform1f(U.clock, clock); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); draw = null; });
  stage.style.backgroundImage = 'none'; tick();
};

/* the closer views: --p runs 0 to 1 while a view crosses the screen; the CSS moves its layers apart with it */
const views = $$('.cv-view', root);
const depth = () => { if (reduced) return; for (const v of views) { const r = v.getBoundingClientRect(); if (r.bottom > -200 && r.top < innerHeight + 200) v.style.setProperty('--p', Math.min(1, Math.max(0, 1 - r.bottom / (innerHeight + r.height))).toFixed(4)); } };

const tick = () => {
  cancelAnimationFrame(raf); if (!live) return;
  t += (goal - t) * .14; if (Math.abs(goal - t) < .0005) t = goal;
  if (!reduced) clock = performance.now() / 1000;
  if (far.getBoundingClientRect().bottom > 0) draw?.();
  depth(); raf = requestAnimationFrame(tick);
};
addEventListener('scroll', () => { if (live) fromScroll(); }, { passive: true });
whenNear(root, () => { stage.style.backgroundImage = `url(${A}far-${reduced ? 'night' : 'day'}.jpg)`; start(); }, 1400);
visible(root, () => { live = true; fromScroll(); tick(); }, () => { live = false; cancelAnimationFrame(raf); });
show();
}
