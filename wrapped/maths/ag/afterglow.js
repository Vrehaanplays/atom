/* AFTERGLOW runtime — zero dependencies. window.Afterglow
   Auto-initialises on DOMContentLoaded for any markup using data-ag-* attributes.
   API summary (full spec in AGENTS.md):
     Afterglow.field(el, opts)      living light field background (WebGL, shared context)
     Afterglow.streaks(el, opts)    hyperspace light streaks (canvas 2D)
     Afterglow.story(el, opts)      vertical snap story or tap story with progress
     Afterglow.holo(el)             trading card tilt + sparkle dust
     Afterglow.countUp(el)          animate a number to data-ag-count
     Afterglow.reveal(root)         mark [data-ag-reveal] children in (stagger)
     Afterglow.deck(el)             swipe-to-browse stacked cards
     Afterglow.carousel(el, dotsEl) snap carousel with dots
     Afterglow.react(trayEl, {name, host})  emoji reactions that float up
     Afterglow.init(root)           scan root for data-ag-* and wire everything
*/
(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hex = h => { h = h.replace('#', ''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16) / 255); };

  /* ---------------------------------------------------------------- ramps
     A ramp maps field intensity 0..1 to colour. Stops were sampled from the
     reference: thermal = maroon → red → green → blue → lilac → white-hot core. */
  /* Ramps are sampled from the reference: dusty film colours, never pure RGB.
     Each is [stop, colour] pairs (max 8) mapped from the screen ground upward. */
  const RAMPS = {
    thermal: [[.08, '#2e2522'], [.2, '#5d3a35'], [.33, '#a16d67'], [.46, '#888c59'], [.58, '#65af6d'], [.7, '#55a69e'], [.84, '#508de2'], [.98, '#d6ddff']],
    violet:  [[.1, '#28243f'], [.24, '#332a5e'], [.38, '#403582'], [.52, '#514ab5'], [.66, '#6e7ada'], [.78, '#959af7'], [.9, '#a5c19a'], [1.0, '#d9e6a4']],
    lime:    [[.1, '#232518'], [.24, '#3e4527'], [.38, '#656e44'], [.52, '#8d9d5f'], [.66, '#b1c472'], [.8, '#c1d87d'], [.9, '#a3b5f7'], [1.0, '#eef5d2']],
    coral:   [[.08, '#2b2223'], [.2, '#5a3737'], [.34, '#825b55'], [.48, '#a16d67'], [.62, '#c16b53'], [.76, '#eb776a'], [.88, '#dc7f8e'], [1.0, '#f6d6cf']],
    aurora:  [[.06, '#2c2d22'], [.18, '#3a3d27'], [.3, '#83654d'], [.44, '#a86e7d'], [.57, '#a475b1'], [.7, '#959af7'], [.84, '#94d8e5'], [.98, '#eff0fa']],
    ticket:  [[.08, '#24281f'], [.2, '#3a5a2c'], [.32, '#5e8a44'], [.44, '#8c7a3e'], [.56, '#cf5a48'], [.7, '#c66a82'], [.84, '#8f7be0'], [1.0, '#c3bbff']],
    dusk:    [[.12, '#2b2646'], [.3, '#332a5e'], [.48, '#403582'], [.64, '#5048b4'], [.78, '#5c50c0'], [.88, '#6a62d8'], [.95, '#8a84e0'], [1.0, '#b0a8f0']],
    plum:    [[.12, '#2a2638'], [.3, '#352f4f'], [.48, '#463a5d'], [.64, '#5e5a83'], [.78, '#6f66b0'], [.88, '#7f76cc'], [.95, '#9a92e0'], [1.0, '#b8b2f0']],
  };
  const MODES = { blobs: 0, ripples: 1, bands: 2, capsule: 3, swirl: 4, halo: 5, corners: 6, rings: 7 };

  /* ------------------------------------------------------- field renderer */
  const VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FS = `precision highp float;
uniform vec2 R;uniform float T;uniform int M;uniform vec3 C[8];uniform float S[8];uniform vec3 BG;uniform float SEED;uniform float AMP;uniform vec4 P;
float h1(float n){return fract(sin(n)*43758.5453);}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+17.1;a*=.5;}return v;}
vec3 ramp(float v){vec3 col=BG;vec3 pc=BG;float pv=0.;for(int i=0;i<8;i++){if(v>=pv)col=mix(pc,C[i],clamp((v-pv)/max(S[i]-pv,.001),0.,1.));pc=C[i];pv=S[i];}return col;}
float blob(vec2 q,vec2 c,vec2 r,float a){vec2 d=q-c;float s=sin(a),co=cos(a);d=mat2(co,-s,s,co)*d;d/=r;return exp(-dot(d,d));}
void main(){
  vec2 uv=gl_FragCoord.xy/R;float asp=R.x/R.y;vec2 p=vec2((uv.x-.5)*asp,uv.y-.5);
  float t=T*.12;float v=0.;
  vec2 w=vec2(fbm(p*1.6+vec2(t,SEED)),fbm(p*1.6+vec2(SEED,-t)))-.5;
  if(M==0||M==6){ /* drifting elongated blobs, hugging an edge or the corners */
    vec2 q=p+w*.35;
    for(int i=0;i<4;i++){float fi=float(i)+SEED*7.;
      float ang=h1(fi*3.1)*6.283;
      vec2 c;
      if(M==6){float k=floor(h1(fi*1.7)*4.);vec2 cc=vec2(k==0.||k==3.?-.5*asp:.5*asp,k<2.?.5:-.5);c=cc*mix(.75,1.05,h1(fi*5.3));}
      else{c=vec2((h1(fi*1.3)-.5)*asp*1.1,P.y+(h1(fi*2.9)-.5)*P.z);}
      c+=.08*vec2(sin(t*2.+fi),cos(t*1.7+fi*1.3));
      vec2 r=vec2(mix(.08,.2,h1(fi*4.7)),mix(.035,.07,h1(fi*6.1)))*P.x;
      v+=blob(q,c,r,ang+sin(t+fi)*.4)*mix(.7,1.15,h1(fi*8.3));}
    v=1.-exp(-v*1.25);
  } else if(M==1){ /* sound ripples: crescents above & below centre */
    vec2 d=p-vec2(0.,P.y);d+=w*.06;
    float r=length(vec2(d.x*.95,d.y));
    float wave=pow(.5+.5*sin(r*P.x*30.-T*1.6),2.2);
    float cone=smoothstep(.55,1.5,abs(d.y)/(abs(d.x)+.03));
    float fade=smoothstep(.06,.2,r)*(1.-smoothstep(.55,.95,r));
    v=wave*cone*fade*(.55+r*1.2);
  } else if(M==2){ /* stacked ribbons top & bottom: 3 offset strands per side so hues interleave */
    float x=p.x+w.x*.3;float acc=0.;
    for(int k=0;k<3;k++){float fk=float(k);
      float off=(fk-1.)*P.z*.9;
      float yt=P.y+off+.05*sin(x*(2.2+fk*.4)+t*3.+fk)+.03*sin(x*5.1-t*2.+fk*2.);
      float yb=-P.y-off+.05*sin(x*(2.6-fk*.3)-t*2.4+fk)+.03*sin(x*4.3+t*1.6-fk);
      float th=P.z*(.55-.12*fk);float a=1.-.22*fk;
      acc+=a*(exp(-pow((p.y-yt)/th,2.))+exp(-pow((p.y-yb)/th,2.)));}
    v=1.-exp(-acc*1.1);
    v*=.85+.25*noise(vec2(x*3.,t*4.));
  } else if(M==3){ /* stadium capsule: crisp bright rim, dark inside, warm glow bleeding outward */
    vec2 q=p+w*.04;float hh=P.y,rr=P.x;q.y=max(abs(q.y)-hh,0.);float sd=length(q)-rr;
    float rim=exp(-pow(sd/.022,2.));
    float glow=exp(-pow(max(sd,0.)/P.z,1.25))*step(0.,sd);
    float inner=exp(-pow(min(sd,0.)/.03,2.))*step(sd,0.);
    v=max(max(rim*.97,glow*.72),inner*.55);
    v*=.88+.24*fbm(p*3.+t);
  } else if(M==4){ /* domain-warped swirl clouds */
    vec2 q=p*P.x;float f=fbm(q+2.*vec2(fbm(q+t),fbm(q-t+3.1)));
    v=exp(-pow((f-.52)/.075,2.))*1.05+.25*smoothstep(.5,.8,f); /* iso-ribbons: neon contour lines */
    v*=smoothstep(-.1,.4,(p.y-P.y)*P.z);
  } else if(M==5){ /* halo ring around a point */
    float r=length(p-vec2(0.,P.y))+w.x*.04;
    v=exp(-pow((r-P.x)/P.z,2.))+.35*exp(-pow(r/(P.x*1.3),2.));
  } else if(M==7){ /* concentric rings (globe / vortex) */
    float r=length(vec2(p.x,(p.y-P.y)*1.2))+w.y*.08;
    v=pow(.5+.5*sin(r*P.x*20.-T),3.)*smoothstep(.9,.2,r)*P.z;
  }
  v=clamp(v*AMP,0.,1.);
  vec3 col=ramp(v);
  float vig=1.-.25*dot(uv-.5,uv-.5);
  gl_FragColor=vec4(col*vig,1.);
}`;

  let G = null; // shared GL state
  function gl() {
    if (G) return G;
    const cv = document.createElement('canvas');
    const ctx = cv.getContext('webgl', { premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: false });
    if (!ctx) return (G = { fail: true });
    const sh = (t, s) => { const o = ctx.createShader(t); ctx.shaderSource(o, s); ctx.compileShader(o); if (!ctx.getShaderParameter(o, ctx.COMPILE_STATUS)) console.error(ctx.getShaderInfoLog(o)); return o; };
    const pr = ctx.createProgram(); ctx.attachShader(pr, sh(ctx.VERTEX_SHADER, VS)); ctx.attachShader(pr, sh(ctx.FRAGMENT_SHADER, FS)); ctx.linkProgram(pr); ctx.useProgram(pr);
    const b = ctx.createBuffer(); ctx.bindBuffer(ctx.ARRAY_BUFFER, b); ctx.bufferData(ctx.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), ctx.STATIC_DRAW);
    const loc = ctx.getAttribLocation(pr, 'p'); ctx.enableVertexAttribArray(loc); ctx.vertexAttribPointer(loc, 2, ctx.FLOAT, false, 0, 0);
    const U = {}; ['R', 'T', 'M', 'C', 'S', 'BG', 'SEED', 'AMP', 'P'].forEach(n => U[n] = ctx.getUniformLocation(pr, n));
    G = { cv, ctx, U, fields: new Set(), raf: 0 };
    return G;
  }
  const PRESET_P = { blobs: [1, .48, .12, 0], corners: [1.2, 0, 0, 0], ripples: [1, 0, 0, 0], bands: [0, .36, .11, 0], capsule: [.165, .25, .16, 0], swirl: [1.6, .1, 2, 0], halo: [.28, 0, .08, 0], rings: [1, -.4, 1, 0] };

  function field(el, o = {}) {
    const g = gl(); if (g.fail) { el.style.background = 'radial-gradient(circle at 50% 0,#5a4de0,#111111 70%)'; return; }
    o = Object.assign({ ramp: 'thermal', shape: 'blobs', seed: Math.random() * 10, speed: 1, amp: 1, scale: .4, blur: 'auto', bg: getComputedStyle(el).getPropertyValue('--ag-field-bg').trim() || '#111111' }, o);
    if (typeof o.params === 'string') o.params = o.params.split(',').map(Number);
    el.classList.add('ag-field');
    if (o.blur === 'auto') { const w0 = el.getBoundingClientRect().width || 400; o.blur = Math.round(Math.max(3, Math.min(12, w0 * .02))); }
    if (o.amp === 1 && (o.shape === 'blobs' || o.shape === 'corners')) o.amp = 1.3;
    const c = document.createElement('canvas'); c.className = 'ag-field__c'; el.prepend(c); c.style.filter = `blur(${o.blur}px)`; c.style.inset = `-${o.blur * 2}px`; c.style.width = c.style.height = `calc(100% + ${o.blur * 4}px)`; if (getComputedStyle(el).position === 'static') el.style.position = 'relative'; el.style.isolation = 'isolate';
    const f = { el, c, ctx2: c.getContext('2d'), o, visible: true, t0: performance.now() - Math.random() * 1e5 };
    const io = new IntersectionObserver(es => es.forEach(e => f.visible = e.isIntersecting), { rootMargin: '100px' }); io.observe(el);
    g.fields.add(f); f.destroy = () => { g.fields.delete(f); io.disconnect(); c.remove(); };
    if (!g.raf) loop(); el._agField = f; return f;
  }
  function drawField(f, now) {
    if (!f.el.isConnected) { f.destroy(); return; }
    const { ctx, U, cv } = G; const r = f.el.getBoundingClientRect(); if (!r.width) return;
    const w = Math.max(16, Math.round(r.width * f.o.scale)), h = Math.max(16, Math.round(r.height * f.o.scale));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    if (f.c.width !== w || f.c.height !== h) { f.c.width = w; f.c.height = h; }
    ctx.viewport(0, 0, w, h);
    const ramp = typeof f.o.ramp === 'string' ? RAMPS[f.o.ramp] || RAMPS.thermal : f.o.ramp;
    ctx.uniform2f(U.R, w, h); ctx.uniform1f(U.T, (now - f.t0) / 1000 * f.o.speed); ctx.uniform1i(U.M, MODES[f.o.shape] ?? 0);
    const rp = ramp.slice(0, 8); while (rp.length < 8) rp.push([1.01 + rp.length * .01, rp[rp.length - 1][1]]);
    ctx.uniform3fv(U.C, new Float32Array(rp.flatMap(s => hex(s[1])))); ctx.uniform1fv(U.S, new Float32Array(rp.map(s => s[0])));
    ctx.uniform3fv(U.BG, new Float32Array(hex(f.o.bg))); ctx.uniform1f(U.SEED, f.o.seed); ctx.uniform1f(U.AMP, f.o.amp);
    ctx.uniform4fv(U.P, new Float32Array(f.o.params || PRESET_P[f.o.shape] || [1, 0, 0, 0]));
    ctx.drawArrays(ctx.TRIANGLES, 0, 3);
    f.ctx2.drawImage(cv, 0, 0);
  }
  function loop() {
    G.raf = requestAnimationFrame(function tick(now) {
      for (const f of G.fields) if (f.visible && (!reduce || !f.drawn)) { drawField(f, now); f.drawn = true; }
      G.raf = G.fields.size ? requestAnimationFrame(tick) : 0;
    });
  }

  /* ------------------------------------------------------------- streaks */
  function streaks(el, o = {}) {
    o = Object.assign({ count: 48, colors: ['#8f87ff', '#6b5cff', '#cfe487', '#f2c86f', '#a9d6ee'], speed: 1, bg: '#16122e' }, o);
    el.style.isolation = 'isolate'; if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
    const c = document.createElement('canvas'); const host = document.createElement('div'); host.className = 'ag-streaks'; host.appendChild(c); el.prepend(host);
    const x = c.getContext('2d'); let W, H, D = Math.min(devicePixelRatio, 2);
    const fit = () => { const r = el.getBoundingClientRect(); W = c.width = r.width * D; H = c.height = r.height * D; };
    fit(); new ResizeObserver(fit).observe(el);
    const P = Array.from({ length: o.count }, () => spawn(true));
    function spawn(init) { return { a: Math.random() * Math.PI * 2, d: init ? Math.random() * .9 : Math.random() * .05, v: .0015 + Math.random() * .004, w: .6 + Math.random() * 2.2, c: o.colors[(Math.random() * o.colors.length) | 0], hot: Math.random() < .25 }; }
    let last = performance.now(), vis = true; new IntersectionObserver(e => vis = e[0].isIntersecting).observe(el);
    (function frame(now) {
      const dt = Math.min(50, now - last); last = now;
      if (vis) {
        const cx = W / 2, cy = H / 2, R = Math.hypot(W, H) / 2;
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, '#0d0b14'); g.addColorStop(.55, '#17123a'); g.addColorStop(1, '#3d2f9a');
        x.globalCompositeOperation = 'source-over'; x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.globalCompositeOperation = 'lighter';
        for (const p of P) {
          p.d += p.v * (1 + p.d * 6) * dt / 16 * o.speed * (reduce ? 0 : 1);
          if (p.d > 1.15) Object.assign(p, spawn(false));
          const r1 = p.d * R, r0 = Math.max(0, r1 - (40 + p.d * p.d * 420) * D);
          const ca = Math.cos(p.a), sa = Math.sin(p.a);
          const gr = x.createLinearGradient(cx + ca * r0, cy + sa * r0, cx + ca * r1, cy + sa * r1);
          gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.7, p.c); gr.addColorStop(1, p.hot ? '#ffffff' : p.c);
          x.strokeStyle = gr; x.lineCap = 'round'; x.lineWidth = p.w * (1 + p.d * 9) * D; x.globalAlpha = Math.min(1, p.d * 3);
          x.beginPath(); x.moveTo(cx + ca * r0, cy + sa * r0); x.lineTo(cx + ca * r1, cy + sa * r1); x.stroke();
        }
        x.globalAlpha = 1;
      }
      requestAnimationFrame(frame);
    })(last);
    c.style.filter = 'blur(1.2px)';
  }

  /* ------------------------------------------------------------- reveal / count */
  function reveal(root) {
    [...root.querySelectorAll('[data-ag-reveal]')].forEach((n, i) => { if (!n.style.getPropertyValue('--i')) n.style.setProperty('--i', i); requestAnimationFrame(() => n.classList.add('is-in')); });
    root.querySelectorAll('[data-ag-count]').forEach(countUp);
  }
  function unreveal(root) { root.querySelectorAll('[data-ag-reveal]').forEach(n => n.classList.remove('is-in')); }
  function countUp(el) {
    const to = parseFloat(el.dataset.agCount), dec = (el.dataset.agCount.split('.')[1] || '').length, dur = +el.dataset.agDuration || 1600, pre = el.dataset.agPrefix || '', suf = el.dataset.agSuffix || '';
    const fmt = v => pre + v.toLocaleString(undefined, { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
    if (reduce) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    (function f(now) { const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 4); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(f); })(t0);
  }

  /* ------------------------------------------------------------- story */
  function story(el, o = {}) {
    const slides = [...el.querySelectorAll(':scope > .ag-slide')];
    const tap = el.classList.contains('ag-story--tap') || o.mode === 'tap';
    let idx = -1, timer = 0;
    const activate = i => {
      i = Math.max(0, Math.min(slides.length - 1, i)); if (i === idx) return;
      if (idx >= 0) { slides[idx].classList.remove('is-active'); unreveal(slides[idx]); }
      idx = i; const s = slides[i]; s.classList.add('is-active'); reveal(s);
      el.dispatchEvent(new CustomEvent('ag:slide', { detail: { index: i, slide: s } }));
      if (tap) { bar && [...bar.children].forEach((b, k) => { b.style.setProperty('--p', k < i ? 1 : 0); b.style.transition = 'none'; }); auto(); }
    };
    let bar;
    if (tap) {
      bar = document.createElement('div'); bar.className = 'ag-progress ag-story__progress'; bar.innerHTML = slides.map(() => '<i></i>').join(''); el.appendChild(bar);
      el.addEventListener('click', e => { if (e.target.closest('button,a,input,.ag-object,.ag-deck,.ag-carousel')) return; const r = el.getBoundingClientRect(); activate(idx + (e.clientX - r.left < r.width * .3 ? -1 : 1)); });
    } else {
      const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting && e.intersectionRatio > .6) activate(slides.indexOf(e.target)); }), { root: el, threshold: [.6] });
      slides.forEach(s => io.observe(s));
    }
    function auto() {
      clearTimeout(timer); const s = slides[idx]; const d = +(s.dataset.agDuration || o.duration || 6000); const seg = bar.children[idx];
      seg.style.setProperty('--p', 0);
      requestAnimationFrame(() => requestAnimationFrame(() => { seg.style.transition = `--p ${d}ms linear`; seg.style.setProperty('--p', 1); }));
      timer = setTimeout(() => idx < slides.length - 1 && activate(idx + 1), d);
    }
    const go = d => tap ? activate(idx + d) : slides[Math.max(0, Math.min(slides.length - 1, idx + d))].scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    el.querySelectorAll('[data-ag-next]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); go(1); }));
    el.querySelectorAll('[data-ag-prev]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); go(-1); }));
    el.tabIndex = 0; el.addEventListener('keydown', e => { if (['ArrowDown', 'ArrowRight', ' '].includes(e.key)) { e.preventDefault(); go(1); } if (['ArrowUp', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); go(-1); } });
    activate(0);
    return { go, activate, get index() { return idx; } };
  }
  try { CSS.registerProperty({ name: '--p', syntax: '<number>', inherits: true, initialValue: '0' }); } catch (e) { }

  /* ------------------------------------------------------------- holo card */
  function holo(el) {
    const card = el.querySelector('.ag-holo__card'); if (!card) return;
    // sparkle dust: 4-point stars, denser toward the left / photo
    const dust = document.createElement('canvas'); dust.className = 'ag-holo__dust'; card.appendChild(dust);
    const paint = () => {
      const r = card.getBoundingClientRect(), D = 2; dust.width = r.width * D; dust.height = r.height * D; const x = dust.getContext('2d');
      const n = Math.round(r.width * r.height / 90);
      for (let i = 0; i < n; i++) {
        const px = Math.pow(Math.random(), 1.15) * dust.width * .86, py = (.1 + Math.pow(Math.random(), .9) * .85) * dust.height;
        const big = Math.random() < .03; const s = (big ? 2.6 : Math.random() * .9 + .25) * D; const a = big ? .9 : .2 + Math.random() * .6;
        x.fillStyle = `rgba(255,255,240,${a})`;
        x.beginPath(); x.moveTo(px, py - s * 2); x.quadraticCurveTo(px, py, px + s * 2, py); x.quadraticCurveTo(px, py, px, py + s * 2); x.quadraticCurveTo(px, py, px - s * 2, py); x.quadraticCurveTo(px, py, px, py - s * 2); x.fill();
      }
    };
    paint(); new ResizeObserver(paint).observe(card);
    const move = e => {
      const r = el.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ty', ((px - .5) * 22).toFixed(2) + 'deg'); el.style.setProperty('--tx', ((.5 - py) * 18).toFixed(2) + 'deg');
      el.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', () => { ['--tx', '--ty'].forEach(p => el.style.setProperty(p, '0deg')); });
    if (!reduce && el.dataset.agIdle !== 'off') { // idle drift so the sheen is alive on touch devices
      let t = Math.random() * 10; (function idle() { if (!el.matches(':hover')) { t += .012; el.style.setProperty('--ty', (Math.sin(t) * 7).toFixed(2) + 'deg'); el.style.setProperty('--tx', (Math.cos(t * .8) * 4).toFixed(2) + 'deg'); el.style.setProperty('--mx', (50 + Math.sin(t) * 40) + '%'); el.style.setProperty('--my', (40 + Math.cos(t * .7) * 30) + '%'); } requestAnimationFrame(idle); })();
    }
  }

  /* ------------------------------------------------------------- deck */
  function deck(el) {
    let sx = 0, dx = 0, top = null;
    const topCard = () => el.lastElementChild;
    el.addEventListener('pointerdown', e => { top = topCard(); sx = e.clientX; dx = 0; top.style.transition = 'none'; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => { if (!top) return; dx = e.clientX - sx; top.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; });
    const end = () => {
      if (!top) return; top.style.transition = '';
      if (Math.abs(dx) > 70) { const t = top; t.style.transform = `translateX(${Math.sign(dx) * 140}%) rotate(${Math.sign(dx) * 20}deg)`; t.style.opacity = 0; setTimeout(() => { t.style.transition = 'none'; t.style.transform = ''; t.style.opacity = ''; el.prepend(t); requestAnimationFrame(() => t.style.transition = ''); }, 380); el.dispatchEvent(new CustomEvent('ag:deck')); }
      else top.style.transform = ''; top = null;
    };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  }

  /* ------------------------------------------------------------- carousel */
  function carousel(el, dots) {
    dots = dots || el.nextElementSibling?.classList.contains('ag-dots') && el.nextElementSibling;
    const items = [...el.children];
    if (dots) dots.innerHTML = items.map(() => '<i></i>').join('');
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.intersectionRatio > .6) { const i = items.indexOf(e.target); items.forEach((n, k) => n.classList.toggle('is-current', k === i)); dots && [...dots.children].forEach((d, k) => d.classList.toggle('is-on', k === i)); } }), { root: el, threshold: .6 });
    items.forEach(n => io.observe(n));
  }

  /* ------------------------------------------------------------- reactions */
  function react(tray, o = {}) {
    const host = o.host || tray.closest('.ag-slide') || document.body; const name = o.name || 'you';
    tray.querySelectorAll('button').forEach(b => b.addEventListener('click', e => {
      e.stopPropagation(); const f = document.createElement('div'); f.className = 'ag-react-float';
      f.innerHTML = `<i>${b.textContent.trim()}</i><span>${name}</span>`;
      f.style.right = (4 + Math.random() * 8) + '%'; f.style.bottom = (22 + Math.random() * 20) + '%'; host.appendChild(f); setTimeout(() => f.remove(), 2700);
      navigator.vibrate?.(8);
    }));
  }


  /* ------------------------------------------------------------- grain
     Film grain measured off the reference: ~1 device-pixel speckle, luminance
     σ≈4/255 on the #1f1f1f ground and σ≈5–8 on lit areas. An overlay blend
     can't reach that on near-black, so the tile is uniform grey noise drawn
     at device resolution and laid on with normal blend at low alpha. */
  function grain() {
    const d = Math.min(3, Math.max(1, Math.round(devicePixelRatio || 1))), n = 256;
    const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d');
    const im = x.createImageData(n, n), a = im.data;
    for (let i = 0; i < a.length; i += 4) { const v = (Math.random() + Math.random() + Math.random()) / 3 * 255; a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; }
    x.putImageData(im, 0, 0);
    const st = document.documentElement.style;
    st.setProperty('--ag-grain', `url(${c.toDataURL()})`); st.setProperty('--ag-grain-size', `${n / d}px`);
  }
  grain();

  /* ------------------------------------------------------------- init */
  function opts(el, prefix) { const o = {}; for (const [k, v] of Object.entries(el.dataset)) if (k.startsWith(prefix) && k !== prefix) { const key = k.slice(prefix.length); o[key[0].toLowerCase() + key.slice(1)] = isNaN(v) || v === '' ? v : +v; } return o; }
  function init(root = document) {
    root.querySelectorAll('[data-ag-field]').forEach(el => { if (el._agField) return; const o = opts(el, 'agField'); if (el.dataset.agField) o.shape = el.dataset.agField; field(el, o); });
    root.querySelectorAll('[data-ag-streaks]').forEach(el => { if (el._agS) return; el._agS = 1; streaks(el, opts(el, 'agStreaks')); });
    root.querySelectorAll('.ag-holo').forEach(el => { if (el._agH) return; el._agH = 1; holo(el); });
    root.querySelectorAll('.ag-deck').forEach(el => { if (el._agD) return; el._agD = 1; deck(el); });
    root.querySelectorAll('.ag-carousel').forEach(el => { if (el._agC) return; el._agC = 1; carousel(el); });
    root.querySelectorAll('.ag-reactions__tray').forEach(el => { if (el._agR) return; el._agR = 1; react(el, { name: el.dataset.agName }); });
    root.querySelectorAll('.ag-story').forEach(el => { if (el._agSt) return; el._agSt = story(el); });
    // standalone reveals outside stories: reveal when scrolled into view
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); if (e.target.dataset.agCount) countUp(e.target); io.unobserve(e.target); } }), { threshold: .2 });
    root.querySelectorAll('[data-ag-reveal],[data-ag-count]').forEach(n => { if (!n.closest('.ag-story')) io.observe(n); });
  }

  window.Afterglow = { field, streaks, story, holo, deck, carousel, react, reveal, countUp, init, RAMPS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init()); else init();
})();
