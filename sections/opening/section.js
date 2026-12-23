{
/* opening: the great gorge as a picture with depth. One fragment shader walks every ray through the depth map (assets/*-d.png: red = nearness, green = waterfall, blue = sky),
   so the camera can really move: a little with the pointer, a long way along the bridge with the scroll. Water, mist, birds, dust, stars and lantern light are drawn in the same shader.
   Without WebGL, or when less motion is wished, the plain picture stays and CSS does the evening (section.css). Numbers per picture come from work/r/pack.py. */
const { $, reduced, phone, visible } = KS;
const root = $('#opening'), journey = $('.journey', root), stage = $('.stage', root), canvas = $('.gl', root), logo = $('.logo img', root);
const SETS = {
  wide: { src: 'wide', w: 1920, h: 1080, tan: 0.57735, zn: 11.729, zn2: 8.059, gap: 22, dir: [0.077, -0.2724, 0.9591], vp: [0.5391, 0.746], knight: [0.5905, 0.8545], kz: 33.2, pos: [0.5, 0.62], walk: 27, birds: [0.58, 0.48] },
  tall: { src: 'tall', w: 900, h: 1900, tan: 0.96569, zn: 7.361, zn2: 7.361, gap: 16, dir: [-0.074, -0.3499, 0.9338], vp: [0.4133, 0.694], knight: [0.5525, 0.7794], kz: 25.9, pos: [0.5, 0.45], walk: 20, birds: [0.47, 0.5] },
};
const portrait = matchMedia('(max-aspect-ratio: 3/4)');
const ease = (t) => t * t * (3 - 2 * t), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

if (reduced) root.classList.add('still');
else {
  /* ---- the walk: --p on the stage, for the words, the fallback picture and the light at the end ---- */
  let p = 0, lastP = -1;
  const readP = () => { const r = journey.getBoundingClientRect(), span = r.height - innerHeight; p = span > 0 ? clamp(-r.top / span) : 0; };
  const writeP = () => { if (Math.abs(p - lastP) < 0.0005) return; lastP = p; stage.style.setProperty('--p', p.toFixed(4)); stage.classList.toggle('far', p > 0.22); };

  /* ---- the picture with depth ---- */
  const VERT = 'attribute vec2 a;varying vec2 s;void main(){s=a*.5+.5;s.y=1.-s.y;gl_Position=vec4(a,0.,1.);}';
  const FRAG = `precision highp float;
varying vec2 s;
uniform sampler2D uPic, uPic2, uDep;
uniform vec2 uRes, uImg, uPos, uVp, uLamp, uKnight, uBirds;
uniform vec3 uCam, uDir;
uniform vec2 uZn;
uniform float uMix, uGap;
uniform float uTime, uNight, uTan, uLampOn, uKz, uGlow;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.55+vn(p*2.1+7.)*.3+vn(p*4.3+3.)*.15;}
vec2 proj(vec3 P,float ai){return vec2(.5+P.x/P.z/(2.*uTan*ai),.5-P.y/P.z/(2.*uTan));}
float nearAt(vec2 c,float v){return texture2D(uDep,vec2(c.x,(clamp(c.y,.002,.998)+v)*.5)).r;}
// walk a ray of the moved camera from near to far through one key view (v = 0 or 1) until it goes behind what that view saw: xy = where in that picture, z = 1 when something was hit, w = 1 inside its frame
vec4 walk(vec3 cam,float zn,float v,vec3 ray,float ai,float jit){
  float sMax=min(1.,zn/(cam.z+1.5)), sa=sMax, sb=sMax, hit=0.; vec2 qs=proj(ray,ai);
  if(cam.z+1.5<=0.) sMax=1., sa=1., sb=1.;
  float fa=-1., fb=0., ps=sMax, pz=zn/sMax; bool hid=false;
  for(int i=1;i<=36;i++){
    float sc=sMax*(1.-(float(i)-jit)/36.), Pz=zn/max(sc,1e-4);
    vec2 c=proj(vec3(cam.xy+ray.xy*(Pz-cam.z),Pz),ai); float n=nearAt(clamp(c,0.,1.),v);
    if(n>=sc+.004){
      if(!hid){
        if(Pz-zn/n<3.+.12*Pz+(Pz-pz)){sa=ps;sb=sc;hit=1.;break;}      // it went into a surface
        hid=true; if(fa<0.){fa=ps;fb=sc;}                             // it went behind an edge: the picture does not know what is there, look on
      }
    } else hid=false;
    ps=sc; pz=Pz;
  }
  float sure=1.;
  if(hit<.5&&hid){sa=fa;sb=fb;hit=1.;sure=.03;}                      // never came out again: draw the edge's own stone, unless the other view knows better
  if(hit>.5){ for(int i=0;i<5;i++){ float sm=(sa+sb)*.5, Pz=zn/max(sm,1e-4);
      vec2 c=proj(vec3(cam.xy+ray.xy*(Pz-cam.z),Pz),ai);
      if(nearAt(clamp(c,0.,1.),v)>=sm+.004) sb=sm; else sa=sm; qs=c; } }
  vec2 e=smoothstep(vec2(0.),vec2(.03),qs)*smoothstep(vec2(0.),vec2(.03),1.-qs);
  return vec4(clamp(qs,0.,1.),hit,e.x*e.y*sure);
}
void main(){
  float ai=uImg.x/uImg.y, ac=uRes.x/uRes.y;
  vec2 k=vec2(min(1.,ac/ai),min(1.,ai/ac))/1.03;
  vec2 q=uPos+(s-uPos)*k;                                   // where this pixel looks in the picture's own frame (object-fit: cover)
  vec3 ray=vec3((q.x-.5)*2.*uTan*ai,(.5-q.y)*2.*uTan,1.);
  float jit=h1(gl_FragCoord.xy);
  // two key views along the bridge, each moved to where the camera is now, and mixed by how near each one is
  vec3 col=vec3(0.); float near=0., fall=0., sky=0., w=0.; vec4 A=vec4(0.), B=vec4(0.);
  if(uMix>.001){ B=walk(uCam-uDir*uGap,uZn.y,1.,ray,ai,jit); w=uMix*B.w; }
  if(w<.995){ A=walk(uCam,uZn.x,0.,ray,ai,jit); w=w/(w+(1.-uMix)*A.w+1e-4); }
  if(w>.001){ vec4 m=texture2D(uDep,vec2(B.x,.5+B.y*.5)); col=texture2D(uPic2,B.xy).rgb*w; near=m.r*w; fall=m.g*w; sky=m.b*(1.-B.z)*w; }
  if(w<.999){ vec4 m=texture2D(uDep,vec2(A.x,A.y*.5)); col+=texture2D(uPic,A.xy).rgb*(1.-w); near+=m.r*(1.-w); fall+=m.g*(1.-w); sky+=m.b*(1.-A.z)*(1.-w); }
  vec2 qo=clamp(q,0.,1.);                                    // the frame of the moved camera, for what should not stick to one view
  float N=uNight, t=uTime;
  // the falls: streaks that run down, foam that breaks up
  float run=fbm(vec2(qo.x*ai*110.,qo.y*5.-t*1.5))*.6+fbm(vec2(qo.x*ai*260.,qo.y*11.-t*2.6))*.4;
  col=mix(col,col*(.72+.75*run)+vec3(.10,.13,.16)*smoothstep(.55,.8,run),fall*.9);
  // haze that drifts across the far water, lit from the end of the gorge
  float far=1.-smoothstep(.0,.16,near);
  float band=exp(-pow((qo.y-uVp.y-.02)/.11,2.));
  float mist=fbm(vec2(qo.x*ai*3.-t*.035,qo.y*5.+t*.012))*band*far;
  col+=mix(vec3(1.,.82,.6),vec3(.35,.5,.9),N)*mist*mix(.26,.16,N);
  // dusk, then blue night
  float lum=dot(col,vec3(.3,.59,.11));
  vec3 night=mix(vec3(lum),col,.5)*vec3(.20,.30,.60)*1.15;
  night=mix(night,vec3(.035,.07,.19)+vec3(.05,.08,.2)*smoothstep(.2,.9,qo.y)+night*.35,sky);
  vec3 dusk=col*vec3(1.08,.86,.84);
  col=mix(mix(col,dusk,smoothstep(0.,.45,N)),night,smoothstep(.25,1.,N));
  // stars, only in sky
  vec2 sp=qo*vec2(ai,1.)*90.; vec2 sc2=floor(sp); float st=h1(sc2);
  float star=smoothstep(.09,.0,length(fract(sp)-.5-(vec2(h1(sc2+3.),h1(sc2+9.))-.5)*.7))*step(.82,st)*(.55+.45*sin(t*(1.+st*3.)+st*40.));
  col+=vec3(.8,.88,1.)*star*sky*smoothstep(.45,1.,N)*(1.-smoothstep(.55,.8,qo.y));
  // birds that circle between the walls
  vec2 bq=(qo-uBirds)*vec2(ai,1.);
  float bird=0.;
  for(int i=0;i<5;i++){ float fi=float(i), a=t*(.16+.03*fi)+fi*1.9, r=.05+.022*fi;
    vec2 c=vec2(cos(a)*r*1.5,sin(a)*r*.55+sin(a*.5+fi)*.02), d=bq-c; d.x*=sign(-sin(a));
    float sz=.0075+.002*sin(a), flap=.55*sin(t*7.+fi*2.)+.25;
    float wing=abs(d.y+abs(d.x)*flap-sz*.25)/sz;
    bird=max(bird,smoothstep(.22,.08,wing)*step(abs(d.x),sz*1.6)); }
  col=mix(col,vec3(.07,.07,.1),bird*(1.-.7*N)*step(near,.2));
  // lantern light: the end of the bridge, the knight, and the lantern of the logo
  vec2 px=s*uRes, un=vec2(uRes.y);
  vec2 vps=(uVp-uPos)/k+uPos;                                // the bridge's end on the screen: it stays put while one walks
  float dv=length((s-vps)*uRes/un);
  vec3 warm=vec3(1.,.7,.32);
  float flick=.9+.1*sin(t*9.)*sin(t*5.3);
  float glow=uGlow*min(1.,ac*.9);
  col+=warm*(exp(-dv*dv/(.012+.5*glow*glow))*(.35+1.3*glow)+exp(-dv*7.)*.25)*N*flick;
  vec3 Pk=vec3((uKnight.x-.5)*2.*uTan*ai,(.5-uKnight.y)*2.*uTan,1.)*uKz-uCam;
  vec2 ks=(proj(Pk,ai)-uPos)/k+uPos; float dk=length((s-ks)*uRes/un)*Pk.z/uKz;
  col+=warm*(exp(-dk*dk*900.)*.9+exp(-dk*14.)*.22*(.4+lum))*N*flick*step(.5,Pk.z);
  float dl=length((px-uLamp)/un);
  col+=warm*exp(-dl*3.2)*(.10+.5*N)*(.35+lum*1.4)*uLampOn*flick;
  // dust in the light
  float dust=0.;
  for(int i=0;i<2;i++){ float fi=float(i); vec2 dp=s*vec2(ac,1.)*(9.+fi*7.)+vec2(sin(t*.11+fi)*.6+uCam.x*(.5+fi*.4),t*(.045+.02*fi)-uCam.z*.06*(1.+fi));
    vec2 ci=floor(dp), f=fract(dp)-.5-(vec2(h1(ci+fi*17.),h1(ci+5.+fi))-.5)*.7;
    dust+=smoothstep(.035,.0,length(f))*step(.55,h1(ci+1.7))*(.5+.5*sin(t*1.7+h1(ci)*30.)); }
  col+=vec3(1.,.9,.7)*dust*(exp(-dv*2.6)*.8*(1.-.5*N)+exp(-dl*4.)*.7*uLampOn);
  float vg=length((s-.5)*vec2(.9,1.)); col*=1.-.38*smoothstep(.45,.95,vg);
  gl_FragColor=vec4(col,1.);
}`;
  let gl = null, prog, U = {}, set = null, ready = false, live = false, raf = 0, scale = phone ? 0.85 : 1, lamp = [0, 0], t0 = performance.now(), mx = 0, my = 0, tx = 0, ty = 0, slow = 0, frames = 0, lastT = 0, moved = 0;
  const tex = (unit, img, f = gl.LINEAR) => {
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, f], [gl.TEXTURE_MAG_FILTER, f], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return t;
  };
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(src)); i.src = 'sections/opening/assets/' + src; });
  const size = () => {
    const d = Math.min(devicePixelRatio || 1, phone ? 1.25 : 1.75) * scale, w = Math.round(stage.clientWidth * d), h = Math.round(stage.clientHeight * d);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
    const r = logo.getBoundingClientRect(), sr = stage.getBoundingClientRect(), f = w / Math.max(1, sr.width);
    lamp = [(r.left - sr.left + r.width * 0.445) * f, (r.top - sr.top + r.height * 0.168) * f];
  };
  const start = () => {
    try { gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'high-performance' }); } catch (_) { gl = null; }
    if (!gl) return false;
    const sh = (type, src) => { const o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    try {
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    } catch (e) { console.warn('opening: the picture stays still,', e.message); gl = null; return false; }
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    for (const n of ['uPic', 'uDep', 'uRes', 'uImg', 'uPos', 'uVp', 'uLamp', 'uKnight', 'uBirds', 'uCam', 'uDir', 'uTime', 'uNight', 'uTan', 'uZn', 'uMix', 'uGap', 'uPic2', 'uLampOn', 'uKz', 'uGlow']) U[n] = gl.getUniformLocation(prog, n);
    gl.uniform1i(U.uPic, 0); gl.uniform1i(U.uDep, 1); gl.uniform1i(U.uPic2, 2);
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); ready = false; canvas.classList.remove('on'); });
    canvas.addEventListener('webglcontextrestored', () => location.reload());
    return true;
  };
  let pics = {};
  const choose = async () => {
    const name = portrait.matches ? 'tall' : 'wide', S = SETS[name];
    try { pics[name] = pics[name] || await Promise.all([load(S.src + '.jpg'), load(S.src + '-d.png'), load(S.src + '2.jpg')]); } catch (e) { return; }
    if (name !== (portrait.matches ? 'tall' : 'wide') || !gl) return;
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); tex(0, pics[name][0]); tex(1, pics[name][1], gl.NEAREST); tex(2, pics[name][2]); set = S;
    gl.uniform2f(U.uImg, S.w, S.h); gl.uniform2f(U.uPos, ...S.pos); gl.uniform2f(U.uVp, ...S.vp); gl.uniform2f(U.uKnight, ...S.knight); gl.uniform2f(U.uBirds, ...S.birds);
    gl.uniform1f(U.uTan, S.tan); gl.uniform2f(U.uZn, S.zn, S.zn2); gl.uniform1f(U.uKz, S.kz); gl.uniform1f(U.uGap, S.gap); gl.uniform3f(U.uDir, ...S.dir);
    ready = true; size(); draw(performance.now()); canvas.classList.add('on'); if (live) loop();
  };
  const draw = (now) => {
    const t = (now - t0) / 1000, S = set, walk = ease(clamp(p / 0.9)) * S.walk;
    mx += (tx - mx) * 0.06; my += (ty - my) * 0.06;
    const idle = now - moved > 2500 ? 1 : 0, sx = mx * 0.9 + Math.sin(t * 0.23) * 0.35 * (idle ? 1 : 0.4), sy = -my * 0.45 + Math.sin(t * 0.31 + 1) * 0.12 + Math.abs(Math.sin(walk * 1.3)) * 0.05;
    gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform2f(U.uLamp, lamp[0], lamp[1] - p * 60 * canvas.height / stage.clientHeight);
    gl.uniform3f(U.uCam, sx + S.dir[0] * walk, sy + S.dir[1] * walk, S.dir[2] * walk);
    gl.uniform1f(U.uMix, ease(clamp((walk / S.gap - 0.04) / 0.6))); gl.uniform1f(U.uTime, t); gl.uniform1f(U.uNight, ease(clamp((p - 0.06) / 0.62))); gl.uniform1f(U.uLampOn, clamp(1 - p * 5) * clamp(t / 1.6 - 0.3)); gl.uniform1f(U.uGlow, ease(clamp((p - 0.55) / 0.45)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(frame); };
  const frame = (now) => {
    if (!live) return; raf = requestAnimationFrame(frame);
    readP(); writeP(); if (!ready) return;
    draw(now);
    if (lastT) { slow += now - lastT > 30 ? 1 : 0; if (++frames === 45) { if (slow > 22 && scale > 0.5) { scale *= 0.8; size(); } frames = slow = 0; } }   // a slow phone gets a smaller canvas, not a slide show
    lastT = now;
  };
  visible(stage, () => { live = true; lastT = 0; loop(); }, () => { live = false; cancelAnimationFrame(raf); });
  addEventListener('scroll', () => { if (!live) { readP(); writeP(); } }, { passive: true });
  addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; moved = performance.now(); }, { passive: true });
  addEventListener('resize', () => { if (gl && ready) size(); });
  portrait.addEventListener('change', () => { ready = false; choose(); });
  readP(); writeP();
  if (start()) choose();
}
}
