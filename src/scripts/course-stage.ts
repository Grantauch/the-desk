// course-stage.ts — behavior for the three course showcase pages (CourseStage.astro).
// The backdrop is a WebGL wall of the course's own StoryHub covers. The title plate is drawn
// through a shader with HTML in canvas where the browser supports it. Both are decoration:
// every link and label is ordinary HTML, and both fall back to CSS when WebGL or HTML in
// canvas is missing. Nothing here stores or sends anything.

type AnyGL = WebGL2RenderingContext & Record<string, any>;

const qs = <T extends Element>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
const qsa = <T extends Element>(sel: string, root: ParentNode = document) => [...root.querySelectorAll<T>(sel)];
const fold = (text: string) => text.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '');

export function startCourseStage() {
  const root = qs<HTMLElement>('[data-cs]');
  if (!root || root.dataset.csReady) return;
  root.dataset.csReady = 'true';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mode = Number(root.dataset.mode || 0);
  measureFrame(root);
  setupNavigator(root);
  setupSearch(root);
  setupDialogs();
  setupTilt(root, reduce);
  setupDate(root);
  try { backdrop(root, mode, reduce); } catch (error) { console.warn('[course stage] backdrop', error); }
  try { titlePlate(root, mode, reduce); } catch (error) { console.warn('[course stage] title plate', error); }
}

/* ---------------------------------------------------------------- layout measurements */
function measureFrame(root: HTMLElement) {
  const header = qs<HTMLElement>('.site-header');
  const nav = qs<HTMLElement>('[data-cs-nav]', root);
  const set = () => {
    const h = header && getComputedStyle(header).position === 'sticky' ? header.getBoundingClientRect().height : 0;
    document.documentElement.style.setProperty('--cs-header', `${Math.round(h)}px`);
    if (nav) document.documentElement.style.setProperty('--cs-navh', `${Math.round(nav.getBoundingClientRect().height)}px`);
  };
  set();
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(set);
    if (header) ro.observe(header);
    if (nav) ro.observe(nav);
  } else addEventListener('resize', set);
}

/* ---------------------------------------------------------------- unit chips and scrollspy */
function setupNavigator(root: HTMLElement) {
  const nav = qs<HTMLElement>('[data-cs-nav]', root);
  const list = qs<HTMLElement>('.cs-chips', root);
  const chips = qsa<HTMLAnchorElement>('[data-chip]', root);
  const sections = qsa<HTMLElement>('[data-cs-section]', root);
  const toggle = qs<HTMLButtonElement>('[data-cs-findtoggle]', root);
  if (!nav || !list) return;

  toggle?.addEventListener('click', () => {
    const open = !nav.hasAttribute('data-open');
    nav.toggleAttribute('data-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) qs<HTMLInputElement>('[data-cs-search]', nav)?.focus();
  });

  let active = '';
  const mark = () => {
    const offset = nav.getBoundingClientRect().bottom + 24;
    let current = '';
    for (const section of sections) {
      if (section.hidden) continue;
      if (section.getBoundingClientRect().top <= offset) current = section.id;
    }
    if (current === active) return;
    active = current;
    for (const chip of chips) {
      const on = chip.dataset.chip === current;
      if (on) {
        chip.setAttribute('aria-current', 'true');
        const left = chip.offsetLeft - list.clientWidth / 2 + chip.offsetWidth / 2;
        list.scrollTo({ left, behavior: 'smooth' });
      } else chip.removeAttribute('aria-current');
    }
  };
  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; mark(); });
  }, { passive: true });
  mark();
}

/* ---------------------------------------------------------------- search and filters */
function setupSearch(root: HTMLElement) {
  const input = qs<HTMLInputElement>('[data-cs-search]', root);
  const count = qs<HTMLElement>('[data-cs-count]', root);
  const empty = qs<HTMLElement>('[data-cs-noresults]', root);
  const filters = qsa<HTMLButtonElement>('[data-cs-filter]', root);
  const cards = qsa<HTMLElement>('[data-card]', root);
  const groups = qsa<HTMLElement>('[data-cs-group]', root);
  const sections = qsa<HTMLElement>('[data-cs-section]', root);
  const chips = qsa<HTMLAnchorElement>('[data-chip]', root);
  const total = cards.length;
  let kind = 'all';

  const apply = () => {
    const words = fold(input?.value ?? '').split(/\s+/).filter(Boolean);
    const filtering = words.length > 0 || kind !== 'all';
    let shown = 0;
    for (const card of cards) {
      const haystack = card.dataset.search ?? '';
      const ok = (kind === 'all' || card.dataset.kind === kind) && words.every((word) => haystack.includes(word));
      card.hidden = !ok;
      if (ok) shown += 1;
    }
    for (const group of groups) group.hidden = !group.querySelector('[data-card]:not([hidden])');
    for (const section of sections) section.hidden = filtering && !section.querySelector('[data-card]:not([hidden])');
    for (const chip of chips) {
      const section = document.getElementById(chip.dataset.chip ?? '');
      chip.parentElement!.hidden = Boolean(section?.hidden);
    }
    if (empty) empty.hidden = shown > 0;
    if (count) count.textContent = filtering ? `${shown} of ${total} lessons` : `${total} lessons`;
  };

  input?.addEventListener('input', apply);
  for (const button of filters) {
    button.addEventListener('click', () => {
      kind = button.dataset.csFilter ?? 'all';
      for (const other of filters) other.setAttribute('aria-pressed', String(other === button));
      apply();
    });
  }
  qs<HTMLButtonElement>('[data-cs-clear]', root)?.addEventListener('click', () => {
    if (input) input.value = '';
    kind = 'all';
    for (const other of filters) other.setAttribute('aria-pressed', String(other.dataset.csFilter === 'all'));
    apply();
    input?.focus();
  });
  apply();
}

/* ---------------------------------------------------------------- unit materials dialogs */
function setupDialogs() {
  for (const button of qsa<HTMLButtonElement>('[data-materials-open]')) {
    button.addEventListener('click', () => {
      const dialog = document.getElementById(button.dataset.materialsOpen ?? '');
      if (dialog instanceof HTMLDialogElement) dialog.showModal();
    });
  }
  for (const dialog of qsa<HTMLDialogElement>('.materials-dialog')) {
    qs<HTMLButtonElement>('[data-materials-close]', dialog)?.addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    const search = qs<HTMLInputElement>('[data-materials-search]', dialog);
    const empty = qs<HTMLElement>('[data-materials-empty]', dialog);
    search?.addEventListener('input', () => {
      const query = search.value.trim().toLowerCase();
      let visible = 0;
      for (const item of qsa<HTMLElement>('[data-material-item]', dialog)) {
        const ok = (item.dataset.searchText ?? '').includes(query);
        item.hidden = !ok;
        if (ok) visible += 1;
      }
      for (const group of qsa<HTMLElement>('[data-material-group]', dialog)) group.hidden = !group.querySelector('[data-material-item]:not([hidden])');
      if (empty) empty.hidden = visible > 0;
    });
    dialog.addEventListener('close', () => {
      if (!search || search.value === '') return;
      search.value = '';
      search.dispatchEvent(new Event('input'));
    });
  }
}

/* ---------------------------------------------------------------- card tilt */
function setupTilt(root: HTMLElement, reduce: boolean) {
  if (reduce || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  for (const card of qsa<HTMLElement>('.cs-card', root)) {
    card.addEventListener('pointermove', (event) => {
      const r = card.getBoundingClientRect();
      const x = (event.clientX - r.left) / r.width;
      const y = (event.clientY - r.top) / r.height;
      card.style.setProperty('--ry', `${((x - 0.5) * 9).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${((0.5 - y) * 7).toFixed(2)}deg`);
      card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  }
}

function setupDate(root: HTMLElement) {
  const date = qs<HTMLTimeElement>('[data-cs-date]', root);
  if (!date) return;
  const now = new Date();
  date.dateTime = now.toISOString().slice(0, 10);
  date.textContent = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' }).format(now).toLowerCase();
}

/* ---------------------------------------------------------------- the cover wall backdrop
   One full screen triangle. Each pixel finds its tile on a tilted, drifting wall of covers and
   grades it for the course: an amber film print for US History, a dark evidence room with a
   flashlight and redaction bars for Hidden History, a stadium LED board under light towers for
   Beyond the Scoreboard. It renders at half resolution and 30 frames a second, pauses when
   the tab is hidden, and draws a single still frame for reduced motion. */
const WALL_FS = `
precision mediump float;
uniform sampler2D uWall;
uniform vec2 uRes, uMouse;
uniform float uTime, uScroll, uMode, uDim;
float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec2 wallUV(vec2 frag,out float inside,out vec2 tid,out vec2 inner){
  vec2 p=frag/uRes-0.5; p.x*=uRes.x/uRes.y;
  p+=(uMouse-0.5)*vec2(-0.05,-0.035);
  float persp=1.0/(1.25-p.y*0.5);
  vec2 q=vec2(p.x,p.y*1.6)*persp*2.7;
  float drift=uTime*0.022+uScroll*0.5;
  q.y+=drift;
  float row=floor(q.y);
  float dir=mod(row,2.0)*2.0-1.0;
  q.x+=row*0.37+uTime*0.016*dir;
  tid=floor(q); vec2 f=fract(q);
  vec2 g=vec2(0.05,0.08);
  inner=(f-g*0.5)/(1.0-g);
  inside=step(0.0,inner.x)*step(inner.x,1.0)*step(0.0,inner.y)*step(inner.y,1.0);
  float k=floor(h1(tid)*24.0);
  vec2 cell=vec2(mod(k,6.0),floor(k/6.0));
  vec2 iuv=clamp(vec2(inner.x,1.0-inner.y),0.003,0.997);
  return (cell+iuv)/vec2(6.0,4.0);
}
void main(){
  vec2 frag=gl_FragCoord.xy; vec2 uv=frag/uRes;
  float inside; vec2 tid; vec2 inner; vec3 col;
  if(uMode>1.5){
    float L=max(3.0,uRes.y/105.0);
    vec2 c=(floor(frag/L)+0.5)*L;
    vec3 s=texture2D(uWall,wallUV(c,inside,tid,inner)).rgb*inside;
    float lum=dot(s,vec3(0.299,0.587,0.114));
    float d=length(fract(frag/L)-0.5);
    float dotm=smoothstep(0.5,0.2,d);
    vec3 amber=vec3(1.0,0.66,0.16)*pow(lum,1.1)*1.7;
    vec3 led=mix(s*1.25,amber,0.55);
    col=led*dotm+led*0.08;
    vec2 a=uv-vec2(0.12,1.06); vec2 b=uv-vec2(0.88,1.06);
    vec2 ua=normalize(vec2(0.42+0.22*sin(uTime*0.21),-1.0));
    vec2 ub=normalize(vec2(-0.42+0.22*sin(uTime*0.17+2.0),-1.0));
    float haze=0.55+0.45*n2(uv*vec2(3.0,7.0)+vec2(uTime*0.05,0.0));
    float beam=smoothstep(0.965,0.999,dot(normalize(a),ua))*smoothstep(1.4,0.2,length(a))+smoothstep(0.965,0.999,dot(normalize(b),ub))*smoothstep(1.4,0.2,length(b));
    col+=vec3(0.72,0.84,1.0)*beam*haze*0.28;
    col+=vec3(0.18,0.32,0.62)*smoothstep(0.55,1.0,uv.y)*0.12;
  } else {
    vec3 s=texture2D(uWall,wallUV(frag,inside,tid,inner)).rgb;
    float lum=dot(s,vec3(0.299,0.587,0.114));
    if(uMode<0.5){
      col=mix(vec3(0.05,0.035,0.022),vec3(1.0,0.84,0.6),smoothstep(0.02,0.95,lum))*inside;
      col*=0.9+0.1*h1(vec2(floor(uTime*14.0),3.0));
      float sc=step(0.9965,h1(vec2(floor(frag.x/1.5),floor(uTime*9.0))));
      col+=vec3(0.5,0.42,0.3)*sc*0.35;
      float leak=smoothstep(0.8,0.0,distance(uv,vec2(0.82+0.16*sin(uTime*0.17),0.95)));
      col+=vec3(0.95,0.4,0.12)*leak*0.2;
    } else {
      col=vec3(lum)*vec3(0.8,0.9,0.87)*inside;
      float bt=floor(uTime*0.35);
      if(h1(tid+bt)>0.5){
        float y0=floor(h1(tid*1.7+bt)*6.0)/7.0+0.06;
        float w=0.25+0.6*h1(tid*2.3+bt);
        float bar=step(y0,inner.y)*step(inner.y,y0+0.09)*step(0.07,inner.x)*step(inner.x,0.07+w);
        col=mix(col,vec3(0.01),bar*inside);
      }
      if(h1(tid*5.1)>0.92) col=mix(col,vec3(0.9,0.2,0.15)*lum*1.5,0.5*inside);
      vec2 asp=vec2(uRes.x/uRes.y,1.0);
      float d=distance(uv*asp,uMouse*asp);
      col*=0.38+1.05*smoothstep(0.55,0.0,d);
      col*=0.9+0.1*sin(frag.y*2.2);
    }
  }
  col+=(h1(frag+fract(uTime)*91.0)-0.5)*0.045;
  float vig=smoothstep(1.3,0.3,length((uv-0.5)*vec2(1.15,1.0)));
  gl_FragColor=vec4(max(col,0.0)*vig*uDim,1.0);
}`;

function backdrop(root: HTMLElement, mode: number, reduce: boolean) {
  const canvas = qs<HTMLCanvasElement>('[data-cs-backdrop]', root);
  if (!canvas) return;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return;
  const program = link(gl, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}', WALL_FS);
  if (!program) return;
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(program, 'a');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  gl.useProgram(program);
  const U: Record<string, WebGLUniformLocation | null> = {};
  for (const name of ['uWall', 'uRes', 'uMouse', 'uTime', 'uScroll', 'uMode', 'uDim']) U[name] = gl.getUniformLocation(program, name);

  let scale = innerWidth < 700 ? 0.45 : 0.55;
  let fpsCap = 30;
  let ready = false;
  let raf = 0;
  let last = 0;
  let slow = 0;
  let frames = 0;
  const t0 = performance.now();
  const mouse = { x: 0.5, y: 0.6, tx: 0.5, ty: 0.6, moved: 0 };

  const size = () => {
    canvas.width = Math.max(2, Math.round(innerWidth * scale));
    canvas.height = Math.max(2, Math.round(innerHeight * scale));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  const draw = (now: number) => {
    const t = reduce ? 12 : (now - t0) / 1000;
    if (mode === 1 && now - mouse.moved > 3500) {
      mouse.tx = 0.5 + 0.32 * Math.sin(t * 0.23);
      mouse.ty = 0.55 + 0.22 * Math.sin(t * 0.31 + 1.3);
    }
    mouse.x += (mouse.tx - mouse.x) * 0.08;
    mouse.y += (mouse.ty - mouse.y) * 0.08;
    const vh = Math.max(1, innerHeight);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform2f(U.uMouse, mouse.x, mouse.y);
    gl.uniform1f(U.uTime, t);
    gl.uniform1f(U.uScroll, scrollY / vh);
    gl.uniform1f(U.uMode, mode);
    gl.uniform1f(U.uDim, Math.max(0.34, 0.66 - (scrollY / (vh * 1.4)) * 0.32));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const loop = (now: number) => {
    raf = 0;
    if (document.hidden) return;
    if (now - last >= 1000 / fpsCap - 1) {
      const dt = now - last;
      last = now;
      draw(now);
      frames += 1;
      if (frames > 20 && frames < 140 && dt > 55) slow += 1;
      if (slow > 25 && fpsCap > 15) { fpsCap = 15; scale = 0.35; size(); }
    }
    raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (ready && !reduce && !raf) raf = requestAnimationFrame(loop); };

  const image = new Image();
  image.decoding = 'async';
  image.onload = () => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    gl.uniform1i(U.uWall, 0);
    ready = true;
    size();
    draw(performance.now());
    root.dataset.gl = 'ready';
    kick();
  };
  image.src = canvas.dataset.wall ?? '';

  addEventListener('resize', () => { size(); if (reduce) draw(performance.now()); });
  if (reduce) addEventListener('scroll', () => { if (ready) draw(performance.now()); }, { passive: true });
  addEventListener('pointermove', (event) => {
    mouse.tx = event.clientX / Math.max(1, innerWidth);
    mouse.ty = 1 - event.clientY / Math.max(1, innerHeight);
    mouse.moved = performance.now();
  }, { passive: true });
  document.addEventListener('visibilitychange', kick);
  canvas.addEventListener('webglcontextlost', (event) => { event.preventDefault(); ready = false; root.dataset.gl = 'lost'; });
}

function link(gl: WebGLRenderingContext | WebGL2RenderingContext, vs: string, fs: string) {
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? 'shader');
    return shader;
  };
  try {
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, vs));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? 'link');
    return program;
  } catch (error) {
    console.warn('[course stage] shader', error);
    return null;
  }
}

/* ---------------------------------------------------------------- the title plate, HTML in canvas
   Where the browser can draw live HTML into WebGL, the title plate moves inside a canvas and is
   drawn through a shader. US History develops like a photograph in a tray, Hidden History is
   declassified one redacted line at a time, and Beyond the Scoreboard lights up bulb by bulb on
   an LED board. Hovering replays a short version. Everywhere else the plate is plain HTML with a
   CSS reveal. */
const PLATE_VS = '#version 300 es\nout vec2 vUv;\nvoid main(){vec2 p=vec2(float((gl_VertexID<<1)&2),float(gl_VertexID&2));vUv=vec2(p.x,1.0-p.y);gl_Position=vec4(p*2.0-1.0,0.0,1.0);}';
const PLATE_FS = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uT;
uniform float uTime, uProg, uMode, uHover, uReady, uCell;
uniform vec2 uRes;
uniform vec3 uBg;
out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
vec3 tx(vec2 uv){return texture(uT,clamp(uv,0.0,1.0)).rgb;}
float L(vec3 c){return dot(c,vec3(0.299,0.587,0.114));}
void main(){
  vec2 uv=vUv; vec2 px=uv*uRes; float p=uProg; vec3 clean=tx(uv); vec3 col=clean;
  if(uMode<0.5){
    float front=(1.0-uv.y)*0.45+uv.x*0.2+n2(px*0.01)*0.35;
    float dev=smoothstep(front-0.3,front+0.05,p*1.45);
    vec2 rip=vec2(sin(uv.y*36.0+uTime*2.4),cos(uv.x*28.0+uTime*2.0))*0.003*(1.0-smoothstep(0.5,1.0,p));
    vec3 c2=tx(uv+rip);
    vec3 sep=uBg+(vec3(1.05,0.86,0.62)*L(c2)-uBg)*0.95;
    vec3 developing=mix(uBg+(1.0-L(c2))*0.035,sep,dev);
    col=mix(developing,c2,smoothstep(0.62,1.0,p));
    float band=fract(uTime*0.32)*1.8-0.4;
    col+=vec3(1.0,0.52,0.2)*exp(-pow((uv.x+uv.y*0.3-band)*5.0,2.0))*0.16*uHover;
    col*=0.97+0.03*h(vec2(floor(uTime*16.0),7.0));
    col+=(n2(px*0.9+uTime*40.0)-0.5)*0.05;
  } else if(uMode<1.5){
    float rows=max(10.0,uRes.y/(18.0*uCell/4.0));
    float row=floor(uv.y*rows);
    float jit=(h(vec2(row,floor(uTime*22.0)))-0.5)*0.02*(uHover+(1.0-smoothstep(0.7,1.0,p)));
    vec2 g=vec2(uv.x+jit,uv.y);
    clean=tx(g);
    float m=0.0;
    for(int i=-3;i<=3;i++){for(int j=-1;j<=1;j++){vec3 s=tx(g+vec2(float(i)*7.0,float(j)*5.0)/uRes);m=max(m,smoothstep(0.06,0.18,length(s-uBg)));}}
    float start=h(vec2(row,3.1))*0.45;
    float front=(p*1.7-start)*1.25;
    float covered=step(front,uv.x)*m;
    vec3 split=vec3(tx(g+vec2(0.004*uHover,0.0)).r,clean.g,tx(g-vec2(0.004*uHover,0.0)).b);
    col=mix(split,vec3(0.012,0.014,0.016),covered);
    col+=vec3(1.0,0.3,0.24)*exp(-pow((uv.x-front)*90.0,2.0))*m*step(p,0.999);
    col*=0.95+0.05*sin(px.y*1.7);
  } else {
    vec2 cc=(floor(px/uCell)+0.5)*uCell/uRes;
    vec3 s=tx(cc);
    float d=length(fract(px/uCell)-0.5);
    float dotm=smoothstep(0.5,0.18,d);
    float lit=smoothstep(uv.x-0.03,uv.x,p*1.15);
    vec3 led=uBg*0.7+(s-uBg)*dotm*1.35;
    vec3 intro=mix(uBg*0.7+(s-uBg)*dotm*0.08,led,lit);
    float glow=0.0;
    for(int i=0;i<8;i++){float a=float(i)*0.785;vec3 q=tx(uv+vec2(cos(a),sin(a))*uCell*1.6/uRes);glow+=max(L(q)-0.55,0.0);}
    vec3 rest=clean+vec3(1.0,0.72,0.25)*glow*0.11;
    col=mix(intro,rest,smoothstep(0.82,1.0,p));
    float band=fract(uTime*0.45)*1.6-0.3;
    col=mix(col,led*1.1,exp(-pow((uv.x-band)*6.0,2.0))*uHover);
  }
  o=vec4(mix(uBg,col,uReady),1.0);
}`;

function hicSupported() {
  try {
    const cp = HTMLCanvasElement.prototype as any;
    const g = ((window as any).WebGL2RenderingContext || {}).prototype || {};
    return ('requestPaint' in cp || 'onpaint' in cp) && ('texElementSubImage2D' in g || 'texElementImage2D' in g);
  } catch {
    return false;
  }
}

function titlePlate(root: HTMLElement, mode: number, reduce: boolean) {
  const pad = qs<HTMLElement>('[data-cs-titlepad]', root);
  const sheet = qs<HTMLElement>('[data-cs-sheet]', root);
  if (!pad || !sheet || /[#&]flat\b/.test(location.hash) || !hicSupported()) return;

  const canvas = document.createElement('canvas');
  canvas.className = 'cs-sk';
  canvas.setAttribute('layoutsubtree', '');
  canvas.setAttribute('content', 'drawable');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, premultipliedAlpha: false }) as AnyGL | null;
  if (!gl) return;
  const program = link(gl, PLATE_VS, PLATE_FS);
  if (!program) return;

  const ghost = sheet.cloneNode(true) as HTMLElement;
  ghost.removeAttribute('data-cs-sheet');
  ghost.classList.add('cs-ghost');
  ghost.setAttribute('aria-hidden', 'true');
  for (const node of qsa<HTMLElement>('[id]', ghost)) node.removeAttribute('id');
  const ghostTitle = qs<HTMLElement>('h1', ghost);
  if (ghostTitle) {
    const div = document.createElement('div');
    div.className = ghostTitle.className;
    div.innerHTML = ghostTitle.innerHTML;
    ghostTitle.replaceWith(div);
  }
  sheet.setAttribute('drawable', '');
  pad.insertBefore(ghost, sheet);
  pad.insertBefore(canvas, ghost);
  canvas.appendChild(sheet);
  pad.classList.remove('flat');
  pad.classList.add('live');

  const U: Record<string, WebGLUniformLocation | null> = {};
  for (const name of ['uT', 'uTime', 'uProg', 'uMode', 'uHover', 'uReady', 'uCell', 'uRes', 'uBg']) U[name] = gl.getUniformLocation(program, name);
  const vao = gl.createVertexArray();
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const bg = (() => {
    const m = getComputedStyle(sheet).backgroundColor.match(/[\d.]+/g)?.map(Number) ?? [20, 20, 20];
    return [m[0] / 255, m[1] / 255, m[2] / 255];
  })();
  const api = { sub: typeof gl.texElementSubImage2D === 'function', sig: 3, cfg: null as boolean | null, paints: 0, err: '' };
  let W = 1, H = 1, dpr = 1, size = [0, 0], ready = false, dirty = true;
  let prog = reduce ? 1 : 0, playing = !reduce, visible = false, raf = 0, last = 0, hover = 0, hoverTarget = 0;
  const t0 = performance.now();

  const layout = () => {
    const r = ghost.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    dpr = Math.min(1.75, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    sheet.style.width = `${W}px`;
    sheet.style.height = `${H}px`;
    dirty = true;
    kick();
  };
  const alloc = (w: number, h: number) => {
    if (size[0] === w && size[1] === h) return;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    size = [w, h];
  };
  const upload = () => {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    try {
      const tw = Math.round(W * dpr), th = Math.round(H * dpr);
      if (api.sub) {
        let done = false;
        if (api.cfg !== false) {
          alloc(tw, th);
          try {
            gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, sheet, { width: tw, height: th });
            done = true;
            if (api.cfg === null) { api.cfg = gl.getError() === gl.NO_ERROR; done = api.cfg; }
          } catch (e) { if (e instanceof TypeError) api.cfg = false; else throw e; }
        }
        if (!done) {
          const s = (canvas as any).getElementImageDefaultSize ? (canvas as any).getElementImageDefaultSize(sheet) : { width: tw, height: th };
          alloc(Math.max(1, Math.round(s.width)), Math.max(1, Math.round(s.height)));
          gl.texElementSubImage2D(gl.TEXTURE_2D, 0, 0, 0, sheet);
        }
      } else {
        if (api.sig === 3) { try { gl.texElementImage2D(gl.TEXTURE_2D, gl.RGBA8, sheet); } catch (e) { if (e instanceof TypeError) api.sig = 6; else throw e; } }
        if (api.sig === 6) gl.texElementImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
        size = [tw, th];
      }
      ready = true;
      dirty = false;
    } catch (e) {
      api.err = String(e);
    }
  };
  const draw = (now: number) => {
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (playing && visible) prog = Math.min(1, prog + dt / (mode === 1 ? 2.2 : 2.0));
    if (prog >= 1) playing = false;
    hover += (hoverTarget - hover) * Math.min(1, dt * 5);
    if (dirty) upload();
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(program);
    gl.bindVertexArray(vao);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(U.uT, 0);
    gl.uniform1f(U.uTime, (now - t0) / 1000);
    gl.uniform1f(U.uProg, prog);
    gl.uniform1f(U.uMode, mode);
    gl.uniform1f(U.uHover, reduce ? 0 : hover);
    gl.uniform1f(U.uReady, ready ? 1 : 0);
    gl.uniform1f(U.uCell, Math.max(3, Math.round(4 * dpr)));
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform3f(U.uBg, bg[0], bg[1], bg[2]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  canvas.addEventListener('paint', (event: any) => {
    api.paints += 1;
    if (!event || !event.changedElements || event.changedElements.length || !ready) dirty = true;
    draw(performance.now());
  });
  const animating = () => visible && !document.hidden && (playing || hover > 0.01 || hoverTarget > 0 || (!reduce && mode === 0));
  const loop = () => {
    raf = 0;
    if (!canvas.isConnected) return;
    try { (canvas as any).requestPaint(); } catch { /* older builds paint on their own */ }
    if (animating()) raf = requestAnimationFrame(loop);
  };
  function kick() { if (!raf) raf = requestAnimationFrame(loop); }

  pad.addEventListener('pointerenter', () => { hoverTarget = 1; kick(); });
  pad.addEventListener('pointerleave', () => { hoverTarget = 0; kick(); });
  new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; kick(); }, { threshold: 0.2 }).observe(pad);
  addEventListener('resize', layout);
  if ('ResizeObserver' in window) {
    let lastH = 0;
    new ResizeObserver(() => { const h = ghost.getBoundingClientRect().height; if (Math.abs(h - lastH) > 0.5) { lastH = h; layout(); } }).observe(ghost);
  }
  document.fonts?.ready.then(layout);
  document.addEventListener('visibilitychange', kick);
  layout();

  setTimeout(() => {
    if (api.paints && ready) return;
    console.warn('[course stage] HTML in canvas did not paint', api.err);
    sheet.style.width = '';
    sheet.style.height = '';
    sheet.removeAttribute('drawable');
    ghost.replaceWith(sheet);
    canvas.remove();
    pad.classList.remove('live');
    pad.classList.add('flat');
  }, 3500);
}
