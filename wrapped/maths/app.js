/* maths buddy — cambridge igcse 0580: rule → worked example → bootiful version → your turn */
(() => {
'use strict';

// ---------------------------------------------------------------- data
const CH = [
  [1,'','Numbers Foundation'],[2,'','Fractions, Percentages & Standard Form'],
  [3,'','Algebra Basics'],[4,'','Equations 1'],[5,'','Straight Line Graphs'],
  [6,'','Quadratic Expressions and Equations'],[7,'','Simultaneous Equations, Inequalities & Regions'],
  [8,'','Equation Setup & Formulae Manipulation'],[9,'','Curve Graphs'],
  [10,'','Gradient, Differentiation & Kinematics'],[11,'','Geometry Foundation'],
  [12,'','Mensuration of Shapes'],[13,'','Measurement'],
  [14,'','Pythagoras, Shape, Size & Scale'],[15,'','Scale Drawing, Bearings & Trigonometry'],
  [16,'','Trigonometry Problem Solving'],[17,'','Transformations and Vectors'],
  [18,'','Sequences, Surds & Sets'],[19,'','Data Collection & Visualisation'],
  [20,'','Mean, Mode, Median, Range & IQR'],[21,'','Scatter, Histograms & Cumulative Frequency'],
  [22,'','Introduction to Probability'],[23,'','Tree Diagrams & Conditional Probability'],
  [24,'','Ratio, Rate and Proportion'],[25,'','Symmetry and Circle Theorems'],
  [26,'','Functions'],[27,'','Money and Finance']
].map(([id,vid,title]) => ({id,vid,title}));
const PARTS = [
  {name:'part 1 · number & algebra foundations', unit:'number', ids:[1,2,3,4]},
  {name:'part 2 · graphs & equations', unit:'algebra', ids:[5,6,7,8,9,10]},
  {name:'part 3 · geometry, measure & trig', unit:'geometry', ids:[11,12,13,14,15,16,17]},
  {name:'part 4 · sequences, surds & sets', unit:'algebra', ids:[18]},
  {name:'part 5 · statistics & probability', unit:'stats', ids:[19,20,21,22,23]},
  {name:'part 6 · ratio, circles, functions & money', unit:'graphs', ids:[24,25,26,27]},
];
const UNIT_OF = {}; PARTS.forEach(p => p.ids.forEach(i => UNIT_OF[i] = p.unit));
const pad = n => String(n).padStart(2,'0');

// ---------------------------------------------------------------- storage (per-viewer convenience)
const KEY = 'mathsbuddy:v1';
let S = {done:{}, prac:{}, tests:{}, wrong:[], streak:{last:'',n:0}, voice:false, last:null};
try { S = Object.assign(S, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
function bumpStreak(){
  const d = new Date().toISOString().slice(0,10);
  if (S.streak.last === d) return;
  const y = new Date(Date.now()-864e5).toISOString().slice(0,10);
  S.streak.n = S.streak.last === y ? S.streak.n + 1 : 1; S.streak.last = d; save(); paintBar();
}

// ---------------------------------------------------------------- lesson loading
let INDEX = null; const cache = {};
async function loadIndex(){
  if (INDEX) return INDEX;
  try { INDEX = await (await fetch('lessons/index.json', {cache:'no-cache'})).json(); } catch { INDEX = {}; }
  return INDEX;
}
async function loadLesson(id){
  if (cache[id]) return cache[id];
  const r = await fetch(`lessons/${pad(id)}.json`, {cache:'no-cache'});
  if (!r.ok) throw new Error('missing');
  return cache[id] = await r.json();
}

// ---------------------------------------------------------------- helpers
const $ = (s, el=document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function h(html){ const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }
const MATH_OPTS = {delimiters:[{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false},{left:'$$',right:'$$',display:true}], throwOnError:false, macros:{'\\frac':'\\dfrac'}};
function math(el){ if (window.renderMathInElement) renderMathInElement(el, MATH_OPTS); return el; }
function tex(src, display=true){
  try { return katex.renderToString((display ? '\\displaystyle ' : '') + src, {throwOnError:false, displayMode:false}); }
  catch { return esc(src); }
}
const txt = s => esc(s); // text with \( \) math, rendered by math()
const wait = ms => new Promise(r => setTimeout(r, ms));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function win(title, body, cls='', tools=''){
  return `<div class="win ${cls}"><div class="win-bar"><span class="lights"><i class="r"></i><i class="y"></i><i class="g"></i></span><span class="win-title">${esc(title)}</span>${tools?`<span class="win-tools">${tools}</span>`:''}</div><div class="win-body">${body}</div></div>`;
}
function toast(msg){ const t = h(`<div class="toast"><span class="bubble">${esc(msg)}</span></div>`); document.body.append(t); setTimeout(()=>t.remove(), 2200); }

// ---------------------------------------------------------------- visuals
function sanitizeSvg(s){ return String(s).replace(/<script[\s\S]*?<\/script>/gi,'').replace(/\son\w+\s*=\s*(['"]).*?\1/gi,''); }
function makeFn(expr){
  const e = String(expr).replace(/\^/g,'**').replace(/(\d)\s*x/g,'$1*x');
  try { return new Function('x', `with(Math){ return (${e}); }`); } catch { return () => NaN; }
}
function plot(v){
  const W=420,H=320,P=26, [x0,x1]=v.x, [y0,y1]=v.y;
  const X = x => P + (x-x0)/(x1-x0)*(W-2*P), Y = y => H-P - (y-y0)/(y1-y0)*(H-2*P);
  const step = r => { const raw=r/10, m=Math.pow(10,Math.floor(Math.log10(raw))); return [1,2,5,10].map(k=>k*m).find(k=>r/k<=12) || raw; };
  const sx=step(x1-x0), sy=step(y1-y0); let g='';
  if (v.grid !== false){
    for (let x=Math.ceil(x0/sx)*sx; x<=x1+1e-9; x+=sx) g+=`<line x1="${X(x)}" x2="${X(x)}" y1="${Y(y0)}" y2="${Y(y1)}"/>`;
    for (let y=Math.ceil(y0/sy)*sy; y<=y1+1e-9; y+=sy) g+=`<line y1="${Y(y)}" y2="${Y(y)}" x1="${X(x0)}" x2="${X(x1)}"/>`;
  }
  let ax=''; const ox = Math.min(Math.max(0,x0),x1), oy = Math.min(Math.max(0,y0),y1);
  ax+=`<line class="axis" x1="${X(x0)}" x2="${X(x1)}" y1="${Y(oy)}" y2="${Y(oy)}"/><line class="axis" y1="${Y(y0)}" y2="${Y(y1)}" x1="${X(ox)}" x2="${X(ox)}"/>`;
  for (let x=Math.ceil(x0/sx)*sx; x<=x1+1e-9; x+=sx) if (Math.abs(x)>1e-9) ax+=`<text x="${X(x)}" y="${Y(oy)+12}" text-anchor="middle">${+x.toFixed(4)}</text>`;
  for (let y=Math.ceil(y0/sy)*sy; y<=y1+1e-9; y+=sy) if (Math.abs(y)>1e-9) ax+=`<text x="${X(ox)-4}" y="${Y(y)+3}" text-anchor="end">${+y.toFixed(4)}</text>`;
  ax+=`<text x="${X(x1)-4}" y="${Y(oy)-5}" text-anchor="end" font-style="italic">x</text><text x="${X(ox)+6}" y="${Y(y1)+10}" font-style="italic">y</text>`;
  const cols=['var(--blue)','var(--pen-red)','var(--good)','#c77700'];
  let fns='';
  (v.fns||[]).forEach((f,i)=>{
    const fn=makeFn(f); let d='', pen=false, prev=null;
    for (let k=0;k<=600;k++){
      const x=x0+(x1-x0)*k/600; let y; try{ y=fn(x); }catch{ y=NaN; }
      const ok = Number.isFinite(y) && y>y0-(y1-y0) && y<y1+(y1-y0) && !(prev!==null && Math.abs(y-prev)>(y1-y0)*.8);
      if (ok){ d+=(pen?'L':'M')+X(x).toFixed(1)+' '+Y(y).toFixed(1); pen=true; } else pen=false;
      prev = Number.isFinite(y)?y:null;
    }
    fns+=`<path class="fn" d="${d}" stroke="${cols[i%4]}"/>`;
  });
  let segs=''; (v.segments||[]).forEach(s=>{ segs+=`<polyline fill="none" stroke="var(--ink)" stroke-width="2" points="${s.map(p=>X(p[0])+','+Y(p[1])).join(' ')}"/>`; });
  let pts=''; (v.points||[]).forEach(p=>{ pts+=`<circle class="pt" cx="${X(p[0])}" cy="${Y(p[1])}" r="3.5"/>${p[2]?`<text class="ptl" x="${X(p[0])+6}" y="${Y(p[1])-6}">${esc(p[2])}</text>`:''}`; });
  return `<svg class="plot" viewBox="0 0 ${W} ${H}"><defs><clipPath id="c"><rect x="${P}" y="${P}" width="${W-2*P}" height="${H-2*P}"/></clipPath></defs><g class="grid">${g}</g>${ax}<g clip-path="url(#c)">${fns}${segs}</g>${pts}</svg>`;
}
function visual(v){
  if (!v) return '';
  let inner='';
  if (v.kind==='plot') inner = plot(v);
  else if (v.kind==='svg') inner = sanitizeSvg(v.svg);
  else if (v.kind==='table') inner = `<table>${v.head?`<tr>${v.head.map(c=>`<th>${txt(c)}</th>`).join('')}</tr>`:''}${(v.rows||[]).map(r=>`<tr>${r.map(c=>`<td>${txt(c)}</td>`).join('')}</tr>`).join('')}</table>`;
  return `<div class="visual">${inner}</div>`;
}

window.__visual = visual; // debug hook for diagram QA

// ---------------------------------------------------------------- voice
// recorded voice lines (from the voice booth). only recorded lines are spoken.
const VOICE_DB = {url:'https://yjgxkwtybcoztbmrssah.supabase.co', key:'sb_publishable_jiWFRm8qwNZPtf2LzCh-AQ_ViDx_RKS', cast:['racon','pijoon','dino','eshnee']};
const VOICES = [
  {id:'racon', av:'🦝', name:'racon', note:'the raccoon'},
  {id:'pijoon', av:'🐦', name:'pijoon', note:'the pigeon'},
  {id:'dino', av:'🦖', name:'dino', note:'the dinosaur'},
  {id:'eshnee', av:'🪿', name:'eshnee', note:'the goose'},
];
let clips = {}, clipsAt = 0, clipAudio = null;
async function loadClips(){
  if (Date.now() - clipsAt < 60e3) return; clipsAt = Date.now();
  try {
    const r = await fetch(`${VOICE_DB.url}/rest/v1/voicelines?select=who,line_id,path,trim_s,trim_e,processed_path`, {headers:{apikey:VOICE_DB.key}});
    if (!r.ok) return;
    const next = {}; // line_id -> {racon: row, dino: row, ...}
    for (const row of await r.json()) (next[row.line_id] ||= {})[row.who] = row;
    clips = next;
  } catch {}
}
function playClip(c){
  return new Promise(res => {
    // a studio-processed take is already trimmed and mastered; a raw take plays between its trim points
    const proc = !!c.processed_path;
    const a = clipAudio = new Audio(`${VOICE_DB.url}/storage/v1/object/public/voicelines/${proc ? c.processed_path : c.path}`);
    const end = ok => { a.ontimeupdate = a.onended = a.onerror = null; res(ok); };
    if (!proc){
      a.onloadedmetadata = () => { try { a.currentTime = c.trim_s || 0; } catch {} };
      a.ontimeupdate = () => { if (c.trim_e && a.currentTime >= c.trim_e){ a.pause(); end(true); } };
    }
    a.onended = () => end(true); a.onerror = () => end(false);
    a.play().catch(() => end(false));
  });
}
// only real recorded voices. a line nobody has voiced yet stays silent.
function speak(s, id){
  const set = S.voice && id && clips[id];
  const c = set && (set[S.voiceWho] || VOICE_DB.cast.map(w => set[w]).find(Boolean));
  if (!c) return Promise.resolve(false);
  hush(); return playClip(c);
}function hush(){ if (clipAudio){ try { clipAudio.pause(); } catch {} clipAudio = null; } }

// ---------------------------------------------------------------- buddy cursor (points at what it's talking about)
const cur = $('#cursor'); let curTarget = null;
function pointAt(el){ curTarget = el; placeCursor(); }
function placeCursor(){
  if (!curTarget || !document.contains(curTarget)){ cur.classList.remove('on'); return; }
  const r = (curTarget.querySelector('.katex') || curTarget).getBoundingClientRect();
  if (r.bottom < 40 || r.top > innerHeight){ cur.classList.remove('on'); return; }
  cur.style.transform = `translate(${Math.min(r.right+6, innerWidth-80)}px, ${r.top + r.height*0.55}px)`;
  cur.classList.add('on');
}
addEventListener('scroll', () => requestAnimationFrame(placeCursor), {passive:true});
addEventListener('resize', () => requestAnimationFrame(placeCursor));
function cursorOff(){ curTarget = null; cur.classList.remove('on'); }


// ---------------------------------------------------------------- answer checking
function parseNum(raw){
  let s = String(raw).trim().toLowerCase().replace(/−/g,'-').replace(/,(?=\d{3}\b)/g,'').replace(/\s*(×|x)\s*10\s*\^\s*/g,'e').replace(/^[a-z]\w*\s*=\s*/,'');
  s = s.replace(/[a-z%°£$€²³]+$/g,'').replace(/[£$€]/g,'').trim();
  const mixed = s.match(/^(-?)(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return (mixed[1]?-1:1) * (+mixed[2] + mixed[3]/mixed[4]);
  if (/^-?[\d.]+(e-?\d+)?$/.test(s)) return parseFloat(s);
  const e = s.replace(/π|pi/g,'(Math.PI)').replace(/√\s*\(?([\d.]+)\)?/g,'Math.sqrt($1)').replace(/sqrt/g,'Math.sqrt').replace(/\^/g,'**').replace(/÷/g,'/').replace(/×/g,'*');
  if (!/^([\d.+\-*/()\s]|Math\.(PI|sqrt)|e)+$/.test(e)) return NaN;
  try { const v = Function(`"use strict";return (${e})`)(); return typeof v==='number'?v:NaN; } catch { return NaN; }
}
const norm = s => String(s).toLowerCase().replace(/\\\(|\\\)|\$/g,'').replace(/−/g,'-').replace(/\\left|\\right/g,'').replace(/[\s{}\\]/g,'').replace(/\.$/,'');
function check(item, given){
  if (item.type==='num'){
    const v = parseNum(given); if (!Number.isFinite(v)) return null;
    const a = +item.answer, tol = +item.tol || 0;
    if (Math.abs(v-a) <= Math.max(tol, 1e-9*Math.max(1,Math.abs(a)))) return true;
    if (tol===0 && !Number.isInteger(a) && Number(v.toPrecision(3)) === Number(a.toPrecision(3)) ) return true; // 3 s.f. rule
    return false;
  }
  if (item.type==='text'){ const g = norm(given); if (!g) return null; return (item.accept||[]).some(x => norm(x)===g); }
  return null;
}
const PRAISE = ['nice, that\'s exactly it!','perfect. you\'re getting this.','yes! clean working.','that\'s it ✓','spot on. next one?'];
const NUDGE = ['not quite. check your signs and try again.','close! have another look at the last step.','hmm, not yet. want a hint?'];
const pick = a => a[Math.floor(Math.random()*a.length)];

// practice key "3-2-0" → voice line "3-2-hint1"; test key "3-t-0" → "3-test-hint1"
const hintId = key => { const [c, s, q] = String(key).split('-'); return s === 't' ? `${c}-test-hint${+q+1}` : `${c}-${s}-hint${+q+1}`; };

// ---------------------------------------------------------------- practice card (used in sections, tests, review)
function practiceCard(item, opts){
  const {key, n, total, title='your turn', test=false, onDone=()=>{}} = opts;
  const el = h(win(title, `
    <div class="prac-head"><span class="tag ${esc(item.level)}">${esc(item.level)}</span><span class="score-pill">${n} / ${total}</span></div>
    <div class="prac-q">${txt(item.q)}</div>${visual(item.visual)}
    <div class="ans"></div><div class="fb"></div><div class="sol-wrap"></div>
    <div class="prac-actions"></div>`, 'prac-win stage'));
  math(el);
  const ans = $('.ans', el), fb = $('.fb', el), solW = $('.sol-wrap', el), act = $('.prac-actions', el);
  let tries = 0, shown = 0, finished = false;
  const sol = item.solution || [];
  const record = ok => {
    if (finished) return; finished = true;
    if (!test){ S.prac[key] = ok && tries<=1 && shown===0 ? 'right' : (ok ? 'helped' : 'shown'); }
    if (!ok || tries>1 || shown>0){ if (!S.wrong.some(w=>w.key===key)) S.wrong.push({key, at:Date.now()}); }
    else S.wrong = S.wrong.filter(w=>w.key!==key);
    save(); bumpStreak();
    act.innerHTML=''; const nx = h(`<button class="btn primary">next →</button>`); act.append(nx);
    nx.onclick = () => { nx.disabled = true; onDone({ok, firstTry: ok && tries<=1 && shown===0}); };
    nx.focus({preventScroll:true});
  };
  const showStep = () => {
    if (shown >= sol.length) return;
    if (!solW.firstChild) solW.append(h(`<div class="sol"></div>`));
    const st = sol[shown++]; const row = h(`<div class="beauty-step ${shown===sol.length?'final':''}"><div class="m">${tex(st.tex)}</div><div class="why">${txt(st.why||'')}</div></div>`);
    $('.sol', solW).append(math(row)); pointAt(row);
    if (shown >= sol.length){ stuckBtn && stuckBtn.remove(); revealBtn && revealBtn.remove(); if (item.type==='self') selfMark(); else if (!finished && item.type!=='mcq') { /* allow them to still type it */ } }
  };
  const feedback = (ok, msg) => { fb.innerHTML = `<div class="feedback ${ok?'good':'bad'}">${esc(msg)}</div>`; };
  let stuckBtn, revealBtn;
  const addHelp = () => {
    if (item.hint){ const hb = h(`<button class="btn ghost small">💡 hint</button>`); hb.onclick = () => { fb.innerHTML = `<div class="say-row"><div class="who">v</div><div class="bubble">${txt(item.hint)}</div></div>`; math(fb); hb.remove(); speak(item.hint, hintId(key)); }; act.append(hb); }
    if (sol.length){
      stuckBtn = h(`<button class="btn ghost small">i'm stuck → next step</button>`); stuckBtn.onclick = showStep; act.append(stuckBtn);
      revealBtn = h(`<button class="btn ghost small">show the full solution</button>`); revealBtn.onclick = () => { while (shown < sol.length) showStep(); if (item.type!=='self') record(false); }; act.append(revealBtn);
    }
  };
  function selfMark(){
    act.innerHTML=''; const y = h(`<button class="btn primary small">✓ i got it</button>`), n2 = h(`<button class="btn small">✗ not quite</button>`);
    y.onclick = () => { tries=1; shown=0; record(true); }; n2.onclick = () => record(false); act.append(y, n2);
  }
  if (item.type==='mcq'){
    const box = h(`<div class="mcq">${(item.options||[]).map((o,i)=>`<button data-i="${i}">${String.fromCharCode(65+i)}. ${txt(o)}</button>`).join('')}</div>`);
    math(box); ans.append(box);
    box.onclick = e => {
      const b = e.target.closest('button'); if (!b || finished) return; tries++;
      const ok = +b.dataset.i === +item.answer;
      b.classList.add(ok?'right':'wrong');
      if (ok){ feedback(true, pick(PRAISE)); while (shown < sol.length) showStep(); record(true); }
      else { feedback(false, pick(NUDGE)); if (tries>=2){ box.querySelector(`[data-i="${item.answer}"]`).classList.add('right'); while (shown<sol.length) showStep(); record(false); } }
    };
    addHelp();
  } else if (item.type==='self'){
    ans.innerHTML = `<div class="say-row"><div class="who">v</div><div class="bubble">work this one out on paper, then check it against my solution.</div></div>`;
    const rv = h(`<button class="btn primary small">reveal solution</button>`); rv.onclick = () => { rv.remove(); while (shown<sol.length) showStep(); selfMark(); };
    act.append(rv); if (item.hint){ const hb = h(`<button class="btn ghost small">💡 hint</button>`); hb.onclick=()=>{ fb.innerHTML=`<div class="say-row"><div class="who">v</div><div class="bubble">${txt(item.hint)}</div></div>`; math(fb); hb.remove(); }; act.append(hb); }
  } else {
    const row = h(`<form class="ans-row"><input autocomplete="off" spellcheck="false" placeholder="${item.type==='num'?'type a number, e.g. 3/4 or 2.5':'type your answer'}" aria-label="your answer">${item.unit?`<span class="unit">${esc(item.unit)}</span>`:''}<button class="btn primary small">check</button></form>`);
    ans.append(row); const inp = $('input', row);
    row.onsubmit = e => {
      e.preventDefault(); if (finished) return;
      const r = check(item, inp.value);
      if (r===null){ feedback(false, item.type==='num' ? 'i can\'t read that as a number. try something like 12.5 or 3/4.' : 'type an answer first.'); return; }
      tries++;
      if (r){ feedback(true, pick(PRAISE)); inp.disabled = true; while (shown < sol.length) showStep(); record(true); }
      else { feedback(false, tries>=2 ? 'still not right. use "next step" and i\'ll walk you through it.' : pick(NUDGE)); inp.select(); }
    };
    addHelp();
    setTimeout(()=>inp.focus({preventScroll:true}), 50);
  }
  return el;
}

// ---------------------------------------------------------------- worked example: guided walkthrough
// one step at a time: what we do + why, right next to the working. past steps fade back, the working stays.
function boardStage(ex, ctx){
  const labels = [ex.label && `<span class="tag">${txt(ex.label)}</span>`, `<span class="tag ${esc(ex.level)}">${esc(ex.level)}</span>`, ex.calculator && `<span class="tag calc">🧮 calculator</span>`].filter(Boolean).join('');
  const beats = ex.board || [];
  const el = h(win('worked example', `
    <div class="walk-q"><div class="labels">${labels}</div><div class="q">${txt(ex.question)}</div>${visual(ex.visual)}</div>
    <ol class="walk"></ol>
    <div class="walk-ctrl">
      <button class="btn primary" data-a="next">next step ▸</button>
      <button class="btn small ghost" data-a="auto">▶ auto-play</button>
      <button class="btn small ghost" data-a="replay">↺ start over</button>
      <span class="count"></span>
    </div>`, 'walk-win stage'));
  math($('.walk-q', el));
  const list = $('.walk', el), cnt = $('.count', el), nextB = el.querySelector('[data-a=next]'), autoB = el.querySelector('[data-a=auto]');
  let i = -1, auto = false, timer = null, token = 0, finished = false;
  const setAuto = a => { auto = a; autoB.textContent = a ? '❚❚ pause' : '▶ auto-play'; if (!a){ clearTimeout(timer); } };
  function step(quiet){
    clearTimeout(timer); hush();
    if (i >= beats.length-1) return finish();
    const b = beats[++i], my = ++token;
    list.querySelectorAll('.wstep.now').forEach(x => { x.classList.remove('now'); x.classList.add('past'); });
    const li = h(`<li class="wstep now">
      <span class="wnum">${i+1}</span>
      <div class="wbody">
        <p class="wsay">${txt(b.say)}</p>
        ${b.write?`<div class="wmath"><span class="ink">${tex(b.write)}</span></div>`:''}
        ${b.calc?`<div class="keys"><span class="klabel">on the calculator</span>${String(b.calc).split(/\s+/).map(k=>`<span class="key">${esc(k)}</span>`).join('')}</div>`:''}
      </div></li>`);
    math($('.wsay', li)); list.append(li);
    const ink = $('.ink', li);
    pointAt(ink || $('.wsay', li));
    cnt.textContent = `step ${i+1} of ${beats.length}`;
    nextB.textContent = i === beats.length-1 ? 'got it ✓' : 'next step ▸';
    const target = ink || (b.mark ? [...list.querySelectorAll('.ink')].pop() : null);
    if (b.mark && target && window.RoughNotation){
      const type = {underline:'underline',circle:'circle',box:'box',highlight:'highlight',arrow:'bracket'}[b.mark];
      setTimeout(() => { if (my!==token) return; try { RoughNotation.annotate(target, {type, color: b.mark==='highlight'?'rgba(255,225,0,.6)':'#d9362b', strokeWidth:2, padding:[2,6], brackets:['left'], animationDuration: reduced?0:650}).show(); } catch {} }, reduced?0:550);
    }
    li.scrollIntoView({behavior: reduced?'auto':'smooth', block:'nearest'});
    const spoke = quiet ? Promise.resolve(false) : speak(b.say, ctx.lineBase && `${ctx.lineBase}-b${i+1}`);
    if (auto && !quiet){
      const t0 = Date.now(), min = Math.max(2600, String(b.say).length*55);
      spoke.then(said => { if (my!==token || !auto) return; timer = setTimeout(() => { if (auto && my===token) step(); }, said ? 600 : Math.max(0, min-(Date.now()-t0))); });
    }
  }
  function finish(){
    if (finished) return; finished = true; setAuto(false); cursorOff();
    list.querySelectorAll('.wstep.now').forEach(x => { x.classList.remove('now'); x.classList.add('past'); });
    nextB.disabled = true; autoB.disabled = true; cnt.textContent = 'done ✓';
    ctx.next(`✨ see the bootiful version`);
  }
  el.addEventListener('click', e => {
    const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
    if (a==='next'){ setAuto(false); step(); }
    if (a==='auto'){ setAuto(!auto); if (auto) step(); }
    if (a==='replay'){ token++; setAuto(false); hush(); list.innerHTML=''; i=-1; finished=false; nextB.disabled=false; autoB.disabled=false; step(); }
  });
  el._start = () => setTimeout(step, 250);
  // deep link: lay out steps 1..n silently, then say step n
  el._goto = n => { n = Math.max(1, Math.min(beats.length, n)); while (i < n-2) step(true); step(); const li = list.lastElementChild;
    if (li){ li.classList.add('jumped'); const b = beats[n-1], id = ctx.lineBase && `${ctx.lineBase}-b${n}`, hb = h(`<button class="btn small primary hear">🔊 hear this line</button>`);
      hb.onclick = async () => { clipsAt = 0; await loadClips(); const was = S.voice; S.voice = true; speak(b.say, id).finally(() => { S.voice = was; }); };
      $('.wbody', li).append(hb); } setTimeout(() => li && li.scrollIntoView({behavior: reduced?'auto':'smooth', block:'center'}), 350); };
  el._keyNext = () => { if (!finished){ setAuto(false); step(); return true; } return false; };
  return el;
}

// ---------------------------------------------------------------- the more bootiful version
function beautyStage(ex){
  const steps = ex.beautiful || [];
  const el = h(win('✨ the bootiful version', `
    ${steps.map((s,k)=>`<div class="beauty-step ${k===steps.length-1?'final':''}"><div class="m">${tex(s.tex)}</div><div class="why">${txt(s.why||'')}</div></div>`).join('')}
    ${ex.answer?`<div class="answer-line">answer: <span class="hl">${txt(ex.answer)}</span></div>`:''}`, 'beauty-win stage', `<button class="btn small ghost" data-a="again" style="padding:2px 10px" title="replay">↺</button>`));
  math(el);
  const run = async () => { const rows = el.querySelectorAll('.beauty-step'); rows.forEach(r=>r.classList.remove('in')); for (const r of rows){ await wait(reduced?0:520); r.classList.add('in'); } };
  el.querySelector('[data-a=again]').onclick = run;
  el._start = run;
  return el;
}

// ---------------------------------------------------------------- pages
const app = $('#app');
function setNav(){ document.querySelectorAll('.mb-nav a').forEach(a => a.classList.toggle('on', location.hash.startsWith(a.getAttribute('href')) && a.getAttribute('href')!=='#/' || (a.getAttribute('href')==='#/' && (location.hash===''||location.hash==='#/')))); }
function chProgress(id){
  const n = INDEX?.[id]?.sections || 0; if (!n) return 0;
  let d = 0; for (let k=1;k<=n;k++) if (S.done[`${id}-${k}`]) d++;
  return d/n;
}

// ---------------------------------------------------------------- the deck: step 1 on top, the rest tucked underneath, dealt down one by one as you scroll
const LOOP_CARDS = [
  {t:'the rule', n:1, h:'one idea, said simply', d:'each topic starts with a short rule and the few words you need. nothing extra.',
   art:`<div class="art-slide"><b>adding fractions</b><span>find a common denominator, then add the tops.</span></div>`},
  {t:'worked example', n:2, h:'watch it worked out, step by step', d:'every step tells you what we\'re doing and why, right next to the working. you go at your own pace.',
   art:`<div class="art-walk"><div><i>1</i><span>add 5 to both sides</span><em>3x = 21</em></div><div class="now"><i>2</i><span>divide by 3</span><em>x = 7</em></div></div>`},
  {t:'✨ bootiful version', n:3, h:'then the clean version', d:'the same solution, tidy and typeset, so you can see the whole shape of it at once.',
   art:`<div class="art-steps"><div>3x − 5 = 16</div><div>3x = 21</div><div class="f">x = 7</div></div>`},
  {t:'your turn', n:4, h:'your turn, straight away', d:'questions go warm-up → medium → exam. stuck? reveal just the next step, not the whole answer.',
   art:`<div class="art-ans"><span>x =</span><b>7</b><em>✓ nice</em></div>`},
  {t:'watch out', n:5, h:'the traps, before you fall in', d:'the classic mistakes and exam tips, on sticky notes at the end of every section.',
   art:`<div class="art-sticky">watch out! −3² ≠ 9</div>`},
  {t:'review', n:6, h:'mistakes come back', d:'anything you got wrong or needed help with lands in review, so you can try it again later.',
   art:`<div class="art-ans"><span>review</span><b>3</b><em>to redo</em></div>`},
];
function deck(cards){
  return `<div class="deck">${cards.map((c,i)=>`<div class="dcard${i===0?' first':''}" style="--i:${i}">${win(c.t, `<div class="dc-in"><div class="dc-n">${c.n}</div><div class="dc-txt"><h3>${c.h}</h3><p>${c.d}</p></div><div class="dc-art">${c.art}</div></div>`)}</div>`).join('')}</div>`;
}
function wireDecks(){
  document.querySelectorAll('.deck').forEach(dk => {
    const cards = [...dk.children]; let dealt = 1, busy = false;
    const lay = () => {
      const base = cards[dealt-1];
      cards.forEach((c,j) => {
        if (j < dealt){ c.style.transform = ''; c.style.zIndex = 50-j; c.classList.add('out'); return; }
        const depth = j-dealt+1;
        const dy = (base.offsetTop + base.offsetHeight) - c.offsetTop - c.offsetHeight + Math.min(depth,3)*9;
        c.style.transform = `translateY(${dy}px) scale(${1-Math.min(depth,3)*0.035})`;
        c.style.zIndex = 40-j; c.classList.remove('out'); c.classList.toggle('hidden', depth>3);
      });
    };
    const tick = () => {
      if (busy || dealt >= cards.length || !document.contains(dk)) return;
      const base = cards[dealt-1].getBoundingClientRect();
      if (base.bottom < innerHeight*0.62){ busy = true; dealt++; lay(); setTimeout(()=>{ busy=false; tick(); }, reduced?0:420); }
    };
    if (reduced){ dealt = cards.length; }
    lay(); requestAnimationFrame(()=>dk.classList.add('ready'));
    addEventListener('scroll', tick, {passive:true}); addEventListener('resize', lay); setTimeout(tick, 300);
  });
}

// ---------------------------------------------------------------- x vs y: a worked example where the variables fight
// a = the one who gets blasted, b = the one with the bazooka (random each round)
const FIGHT = [
  {w:'a', say:"i'll start. x squared. easy. underlining it so everyone knows it's mine.", write:'(x+y)^2 = x^2', mark:'underline'},
  {w:'b', say:"an underline? cute. i'm adding the middle term AND circling it.", write:'(x+y)^2 = x^2 + 2xy', mark:'circle'},
  {w:'a', say:"a circle?? i'm putting y² in a BOX. boxes beat circles. that's geometry.", write:'(x+y)^2 = x^2 + 2xy + y^2', mark:'box'},
  {w:'b', say:'fluorescent highlighter. legally a weapon in four countries.', mark:'highlight'},
  {w:'a', say:"i'm bracketing the entire board. it's my board now. pigeon, hold this.", mark:'bracket'},
  {w:'b', say:'i brought a bazooka to a maths lesson. 🚀', attack:true},
  {w:'b', say:'and the answer, written by the only variable still alive:', write:'(x+y)^2 = x^2 + 2xy + y^2 \\;\\checkmark', mark:'box', final:true},
];
function raceScene(){
  const el = h(`<div class="race-mini">${win('worked example · x vs y', `
      <div class="walk-q"><div class="labels"><span class="tag">expand</span><span class="tag exam">fight</span></div><div class="q">who finishes \\((x + y)^2\\) first?</div></div>
      <ol class="walk fight"></ol>
      <div class="walk-ctrl"><span class="race-score">wins <b class="sx">x 0</b> · <b class="sy">y 0</b> · boards destroyed <b class="sp">0</b></span><button class="btn small ghost rematch">↺ rematch</button></div>`, 'walk-win')}</div>`);
  math($('.walk-q', el));
  const list = $('.walk', el), W = $('.win', el), score = {x:0, y:0, p:0};
  const col = k => k === 'x' ? '#1d3f9a' : '#d9362b';
  let run = 0;
  const alive = id => id === run && el.isConnected;
  const mark = (t, type, color, extra={}) => { try { RoughNotation.annotate(t, {type, color, strokeWidth: type==='crossed-off'?3.5:2.2, padding:[2,6], brackets:['left','right'], animationDuration: reduced?0:700, ...extra}).show(); } catch {} };
  const settle = () => list.querySelectorAll('.wstep.now').forEach(x => { x.classList.remove('now'); x.classList.add('past'); });
  const bottom = () => list.scrollTo({top: list.scrollHeight, behavior: reduced ? 'auto' : 'smooth'});
  async function play(){
    const id = ++run;
    const [a, b] = Math.random() < .5 ? ['x','y'] : ['y','x'];
    list.innerHTML = '';
    await wait(reduced ? 0 : 700);
    for (const st of FIGHT){
      if (!alive(id)) return;
      const me = st.w === 'a' ? a : b, them = me === a ? b : a;
      settle();
      const li = h(`<li class="wstep now f-${me}"><span class="wnum">${me}</span><div class="wbody">
        <p class="wsay">${esc(st.say)}</p>${st.write ? `<div class="wmath"><span class="ink">${tex(st.write)}</span></div>` : ''}</div></li>`);
      list.append(li); bottom();
      await wait(reduced ? 0 : st.write ? 1150 : 500); if (!alive(id)) return;
      if (st.attack){
        list.scrollTo({top: 0, behavior: reduced ? 'auto' : 'smooth'});
        await wait(reduced ? 0 : 700); if (!alive(id)) return;
        list.querySelectorAll(`.f-${them} .ink`).forEach(t => mark(t, 'crossed-off', col(me)));
        list.querySelectorAll(`.f-${them} .wnum`).forEach(n => n.textContent = '👻');
        { const bm = h(`<span class="fight-boom">💥</span>`); el.append(bm); setTimeout(() => bm.remove(), 1100); }
        W.classList.remove('shake'); void W.offsetWidth; W.classList.add('shake'); score.p++;
      } else {
        const inks = [...list.querySelectorAll('.ink')];
        const t = st.write ? $('.ink', li) : inks[inks.length - 1];
        if (t) mark(t, st.mark, st.mark === 'highlight' ? 'rgba(255,225,0,.6)' : col(me), st.final ? {iterations:3, strokeWidth:3} : {});
      }
      await wait(reduced ? 0 : 2400);
    }
    if (!alive(id)) return;
    score[b]++; $('.sx', el).textContent = 'x ' + score.x; $('.sy', el).textContent = 'y ' + score.y; $('.sp', el).textContent = score.p;
    settle();
    list.append(h(`<li class="wstep now f-${a}"><span class="wnum">👻</span><div class="wbody"><p class="wsay">${a} (deceased): rematch. i'm getting a bigger highlighter.</p></div></li>`));
    bottom();
    if (reduced) return;
    await wait(4200); if (alive(id)) play();
  }
  $('.rematch', el).onclick = () => play();
  el._play = play;
  return el;
}

function openFight(){
  if ($('.fight-pop')) return;
  const pop = h(`<div class="fight-pop" role="dialog" aria-label="x vs y"><div class="fight-back"></div></div>`);
  const scene = raceScene();
  scene.querySelector('.win-bar').insertAdjacentHTML('beforeend', `<button class="btn small ghost fight-x" style="margin-left:auto" title="close">✕</button>`);
  pop.append(scene); document.body.append(pop);
  const close = () => { pop.remove(); removeEventListener('keydown', esc); };
  const esc = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', esc);
  pop.querySelector('.fight-back').onclick = close; scene.querySelector('.fight-x').onclick = close;
  scene._play();
}
window.openFight = openFight;
const BAZOOKA_SVG = `<svg viewBox="0 0 80 26" width="96" height="31"><rect x="2" y="6" width="66" height="13" rx="3" fill="#56622f"/><rect x="66" y="3" width="12" height="19" rx="2" fill="#3c4520"/><rect x="0" y="4" width="8" height="17" rx="2" fill="#3c4520"/><rect x="26" y="18" width="7" height="8" rx="1" fill="#2b2b2b"/><rect x="40" y="18" width="5" height="7" fill="#2b2b2b"/><text x="14" y="16" font-size="7" font-weight="700" fill="#e8e3c8" font-family="Inter,sans-serif">BAZOOKA</text></svg>`;

async function pageHome(){
  await loadIndex();
  const nextUp = CH.find(c => INDEX[c.id] && chProgress(c.id) < 1) || CH[0];
  const sections = Object.values(INDEX).reduce((a,c)=>a+c.sections,0), qs = Object.values(INDEX).reduce((a,c)=>a+c.practice+c.test,0);
  app.innerHTML = `
  <section class="hero">
    <div class="hero-grid">
    <div class="hside l">
      <div class="float f1 go" onclick="location.hash='#/how'" title="how it works">${win('the rule', `<div class="cyc"><div style="--i:0"><b>adding fractions</b><span>same bottom number first, then add the tops.</span></div><div style="--i:1"><b>pythagoras</b><span>a² + b² = c². c is the longest side.</span></div><div style="--i:2"><b>gradient</b><span>rise ÷ run. how steep, as one number.</span></div></div>`)}<span class="perch" style="right:0.41em;top:-0.88em;font-size:2.43em">🦖</span></div>
      <div class="float k1 doodle">π</div>
      <div class="float lp" style="rotate:-9deg"><div class="stamp item"><svg viewBox="0 0 10 10" width="58" height="58" shape-rendering="crispEdges"><rect x="3" y="1" width="1" height="1" fill="#16296b"/><rect x="4" y="1" width="1" height="1" fill="#16296b"/><rect x="5" y="1" width="1" height="1" fill="#16296b"/><rect x="6" y="1" width="1" height="1" fill="#16296b"/><rect x="2" y="2" width="1" height="1" fill="#16296b"/><rect x="3" y="2" width="1" height="1" fill="#2548b8"/><rect x="4" y="2" width="1" height="1" fill="#2548b8"/><rect x="5" y="2" width="1" height="1" fill="#4a74e8"/><rect x="6" y="2" width="1" height="1" fill="#2548b8"/><rect x="7" y="2" width="1" height="1" fill="#16296b"/><rect x="1" y="3" width="1" height="1" fill="#16296b"/><rect x="2" y="3" width="1" height="1" fill="#2548b8"/><rect x="3" y="3" width="1" height="1" fill="#4a74e8"/><rect x="4" y="3" width="1" height="1" fill="#2548b8"/><rect x="5" y="3" width="1" height="1" fill="#2548b8"/><rect x="6" y="3" width="1" height="1" fill="#2548b8"/><rect x="7" y="3" width="1" height="1" fill="#2548b8"/><rect x="8" y="3" width="1" height="1" fill="#16296b"/><rect x="1" y="4" width="1" height="1" fill="#16296b"/><rect x="2" y="4" width="1" height="1" fill="#2548b8"/><rect x="3" y="4" width="1" height="1" fill="#2548b8"/><rect x="4" y="4" width="1" height="1" fill="#2548b8"/><rect x="5" y="4" width="1" height="1" fill="#cfe0ff"/><rect x="6" y="4" width="1" height="1" fill="#2548b8"/><rect x="7" y="4" width="1" height="1" fill="#2548b8"/><rect x="8" y="4" width="1" height="1" fill="#16296b"/><rect x="1" y="5" width="1" height="1" fill="#16296b"/><rect x="2" y="5" width="1" height="1" fill="#4a74e8"/><rect x="3" y="5" width="1" height="1" fill="#2548b8"/><rect x="4" y="5" width="1" height="1" fill="#2548b8"/><rect x="5" y="5" width="1" height="1" fill="#2548b8"/><rect x="6" y="5" width="1" height="1" fill="#2548b8"/><rect x="7" y="5" width="1" height="1" fill="#4a74e8"/><rect x="8" y="5" width="1" height="1" fill="#16296b"/><rect x="1" y="6" width="1" height="1" fill="#16296b"/><rect x="2" y="6" width="1" height="1" fill="#2548b8"/><rect x="3" y="6" width="1" height="1" fill="#2548b8"/><rect x="4" y="6" width="1" height="1" fill="#cfe0ff"/><rect x="5" y="6" width="1" height="1" fill="#2548b8"/><rect x="6" y="6" width="1" height="1" fill="#2548b8"/><rect x="7" y="6" width="1" height="1" fill="#2548b8"/><rect x="8" y="6" width="1" height="1" fill="#16296b"/><rect x="2" y="7" width="1" height="1" fill="#16296b"/><rect x="3" y="7" width="1" height="1" fill="#2548b8"/><rect x="4" y="7" width="1" height="1" fill="#2548b8"/><rect x="5" y="7" width="1" height="1" fill="#2548b8"/><rect x="6" y="7" width="1" height="1" fill="#4a74e8"/><rect x="7" y="7" width="1" height="1" fill="#16296b"/><rect x="3" y="8" width="1" height="1" fill="#16296b"/><rect x="4" y="8" width="1" height="1" fill="#16296b"/><rect x="5" y="8" width="1" height="1" fill="#16296b"/><rect x="6" y="8" width="1" height="1" fill="#16296b"/></svg><div class="hand">la peace</div></div><div class="cap">stuck? breathe.</div></div>
      <div class="float k3 doodle o">√9 = 3</div>
      <div class="float f3"><div class="stamp"><div>IGCSE<b>0580</b>EXTENDED</div></div><span class="perch" style="right:-0.28em;top:-0.21em;font-size:2.00em">🦕</span></div>
    </div>
    <div class="core">
      <h1>maths <span class="u">iceman<svg viewBox="0 0 200 20" preserveAspectRatio="none"><path pathLength="1" d="M3 14 C 50 4, 120 4, 197 10" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg></span></h1>
      <p class="sub"><span class="hand" style="font-size:26px;color:var(--pen-red)">menace to math <span style="font-size:.7em;opacity:.8">(maths shivering its timbers rn)</span></span><br>igcse maths, explained like a great teacher would: <span class="hand" style="font-size:22px;color:var(--blue-ink)">one step at a time, with you (and a pigeon, probably).</span></p>
      <div class="ctas"><a class="btn primary" href="#/c/${nextUp.id}">${Object.keys(S.done).length ? '▶ continue · ch '+nextUp.id : '▶ start chapter 1'}</a><a class="btn" href="#/how">how it works</a></div>
      <div class="fine">cambridge igcse 0580 · 27 chapters · free, no account · 🦖 dinosaurs were bad at maths. you won't be · 🐦 the pigeon knows what x is</div>
      <div class="baz-trigger"><span class="baz-art">${BAZOOKA_SVG}</span><span class="baz-btn"><span class="spk s1">✨</span><span class="spk s2">✦</span><span class="spk s3">✨</span><button class="btn small" onclick="openFight()">💥 click me</button></span></div>
    </div>
    <div class="hside r">
      <div class="float f2 go" onclick="location.hash='#/how'" title="how it works">${win('worked example', `<div class="mini-board"><span class="ln" style="--i:0">3x − 5 = 16</span><span class="ln" style="--i:1">3x = 21 <span style="color:var(--pen-red)">← +5 both sides</span></span><span class="ln circ" style="--i:2"><span style="border:2px solid var(--pen-red);border-radius:50%;padding:0 6px">x = 7</span></span></div>`)}<span class="perch" style="left:0.65em;top:-0.93em;font-size:2.00em;scale:-1 1">🐦</span></div>
      <div class="float k2 doodle o">x²</div>
      <div class="float ls" style="rotate:7deg"><div class="stamp item"><svg viewBox="0 0 10 10" width="58" height="58" shape-rendering="crispEdges"><rect x="8" y="1" width="1" height="1" fill="#4a2f12"/><rect x="9" y="1" width="1" height="1" fill="#9a6b2f"/><rect x="7" y="2" width="1" height="1" fill="#4a2f12"/><rect x="8" y="2" width="1" height="1" fill="#9a6b2f"/><rect x="9" y="2" width="1" height="1" fill="#9a6b2f"/><rect x="6" y="3" width="1" height="1" fill="#4a2f12"/><rect x="7" y="3" width="1" height="1" fill="#9a6b2f"/><rect x="8" y="3" width="1" height="1" fill="#9a6b2f"/><rect x="5" y="4" width="1" height="1" fill="#4a2f12"/><rect x="6" y="4" width="1" height="1" fill="#9a6b2f"/><rect x="7" y="4" width="1" height="1" fill="#9a6b2f"/><rect x="4" y="5" width="1" height="1" fill="#4a2f12"/><rect x="5" y="5" width="1" height="1" fill="#9a6b2f"/><rect x="6" y="5" width="1" height="1" fill="#9a6b2f"/><rect x="3" y="6" width="1" height="1" fill="#4a2f12"/><rect x="4" y="6" width="1" height="1" fill="#9a6b2f"/><rect x="5" y="6" width="1" height="1" fill="#9a6b2f"/><rect x="2" y="7" width="1" height="1" fill="#4a2f12"/><rect x="3" y="7" width="1" height="1" fill="#9a6b2f"/><rect x="4" y="7" width="1" height="1" fill="#9a6b2f"/><rect x="1" y="8" width="1" height="1" fill="#4a2f12"/><rect x="2" y="8" width="1" height="1" fill="#9a6b2f"/><rect x="3" y="8" width="1" height="1" fill="#9a6b2f"/><rect x="0" y="9" width="1" height="1" fill="#4a2f12"/><rect x="1" y="9" width="1" height="1" fill="#9a6b2f"/></svg><div class="hand">la stik</div></div><div class="cap">poke the question.</div><span class="perch" style="right:-0.23em;top:-0.84em;font-size:1.86em;scale:-1 1">🐦</span></div>
      <div class="float k4 doodle">∠ 90°</div>
      <div class="float f4 go" onclick="location.hash='#/how'" title="how it works">${win('✨ bootiful version', `<div class="mini-steps"><div>3x − 5 = 16</div><div>3x = 21</div><div style="color:var(--blue-ink);font-weight:600">x = 7 ✓</div></div>`)}</div>
    </div>
    </div>
  </section>

  <section class="section" id="loop">
    <div class="section-head"><span class="tag">the loop</span><h2>every topic, the way a goated teacher teaches it</h2><p>rule, worked example, clean version, your turn. on repeat until it clicks.</p></div>
    ${deck(LOOP_CARDS.slice(0,4))}
  </section>

  <section class="section" id="course" style="padding-top:20px">
    <div class="section-head"><span class="tag">the course</span><h2>start at chapter 1. i'll hold your hand.</h2><p>27 chapters, each one building on the last.</p></div>
    <div class="path">${PARTS.map(p => `
      <div class="unit-label"><i style="background:var(--u-${p.unit})"></i>${p.name}</div>
      <div class="unit-row">${p.ids.map(id => { const c = CH[id-1], ok = !!INDEX[id], pr = chProgress(id);
        return `<a class="ch-card ${ok?'':'soon'}" style="--u:var(--u-${p.unit})" href="#/c/${id}">${win(ok ? `${INDEX[id].sections} sections · ${INDEX[id].practice} questions` : 'coming soon', `<div class="num">${pad(id)}</div><div class="t">${esc(c.title)}</div><div class="meta">${ok?`<span class="bar"><i style="width:${Math.round(pr*100)}%"></i></span><span>${pr>=1?'done ✓':Math.round(pr*100)+'%'}</span>`:''}</div>`)}</a>`; }).join('')}</div>`).join('')}
    </div>
  </section>

  <div class="stats"><div><b>27</b><span>chapters</span></div><div><b>${sections||'—'}</b><span>bite-size sections</span></div><div><b>${qs||'—'}</b><span>questions to try</span></div><div><b>0580</b><span>cambridge igcse extended, 2026–28</span></div></div>

  <section class="section">
    <div class="note">${win('a note from vrehaan', `
      <p>everyone has the same textbook, yet very few people actually <span class="hl">get</span> maths.</p>
      <p>we think it's a teaching problem. a wall of worked solutions doesn't teach you. watching someone <b>think</b> through it does: the rule, the working step by step, then the clean version, then you try one straight away.</p>
      <p>so that's all this is. press start and do one section a day. a pigeon sat on my homework once and got 9/10. be better than the pigeon.</p>
      <div class="sig">vrehaan 🦖 ✎</div>`)}</div>
  </section>
  <footer><span class="hand" style="font-size:20px">maths iceman</span> · 🐦 coo coo · made for cambridge igcse maths 0580 · your progress stays on this device</footer>`;
  wireDecks();
}

function pageHow(){
  app.innerHTML = `<div class="prose stage">
    <h1>how it works</h1>
    <p>every chapter is split into small sections. each section is a mini lesson that goes like this:</p>
    <div style="margin-top:26px">${deck(LOOP_CARDS)}</div>
    <p style="margin-top:34px;text-align:center"><a class="btn primary" href="#/c/1">start chapter 1 →</a></p></div>`;
  wireDecks();
}

async function pageChapter(id){
  const meta = CH[id-1]; if (!meta) return pageHome();
  let L; try { L = await loadLesson(id); } catch {
    app.innerHTML = `<div class="prose stage"><div class="crumb"><a href="#/">course</a> / chapter ${id}</div><h1>${esc(meta.title)}</h1>${win('note', `<p>this lesson is still being written ✎</p>`)}</div>`; return;
  }
  S.last = `#/c/${id}`; save();
  const firstOpen = L.sections.findIndex((s,k) => !S.done[`${id}-${k+1}`]);
  app.innerHTML = `<div class="lesson">${sidebar(L, id, null)}
    <div class="stream">
      <div class="stage"><div class="crumb"><a href="#/">course</a> / chapter ${id}</div>
        <h1 class="sec-title">${esc(L.title)}</h1><p style="color:var(--muted);margin:6px 0 0">${esc(L.tagline||'')}</p></div>
      <div class="say-row stage"><div class="who">v</div><div class="bubble">${txt(L.intro)}</div></div>
      ${win('chapter outline', `<ol style="margin:0;padding-left:20px;display:grid;gap:8px">${L.sections.map((s,k)=>`<li><a href="#/c/${id}/s/${k+1}" style="text-decoration:none">${txt(s.title)}</a> ${S.done[`${id}-${k+1}`]?'<span class="tag warm-up">done</span>':''} <span style="color:var(--faint);font-size:12px">· ${s.examples.length} example${s.examples.length>1?'s':''} · ${s.practice.length} questions</span></li>`).join('')}</ol>`, 'stage')}
      <div class="continue stage"><a class="btn primary" href="#/c/${id}/s/${firstOpen<0?1:firstOpen+1}">${firstOpen<0?'↺ go again':firstOpen===0?'▶ start the first section':'▶ continue: section '+(firstOpen+1)}</a><a class="btn" href="#/c/${id}/test">chapter test</a></div>
    </div></div>`;
  math(app);
}

function sidebar(L, id, active){
  const n = L.sections.length;
  return `<aside class="side">${win(`chapter ${pad(id)}`, `
    <div class="ch-name">chapter ${id}<b>${esc(L.title)}</b></div>
    <div class="links">
    ${L.sections.map((s,k)=>`<a href="#/c/${id}/s/${k+1}" class="${active===k+1?'on':''} ${S.done[`${id}-${k+1}`]?'done':''}"><span class="dot">${S.done[`${id}-${k+1}`]?'✓':''}</span><span>${txt(s.title)}</span></a>`).join('')}
    <hr><a href="#/c/${id}/test" class="${active==='test'?'on':''} ${S.tests[id]!=null?'done':''}"><span class="dot">${S.tests[id]!=null?'✓':''}</span><span>recap + chapter test</span></a>
    ${id<27?`<a href="#/c/${id+1}"><span class="dot">→</span><span>next: ${esc(CH[id].title)}</span></a>`:''}
    </div>`)}</aside>`;
}

let keyHandler = null;
async function pageSection(id, k, target){
  let L; try { L = await loadLesson(id); } catch { return pageChapter(id); }
  // deep links from the voice booth: "ex2-b3" = example 2, step 3; "practice" = the practice part
  const mt = /^ex(\d+)-b(\d+)$/.exec(target || '');
  let jump = mt ? {ex: +mt[1]-1, b: +mt[2]} : null;
  const sec = L.sections[k-1]; if (!sec) return pageChapter(id);
  S.last = `#/c/${id}/s/${k}`; save();
  app.innerHTML = `<div class="lesson">${sidebar(L, id, k)}<div class="stream" id="stream">
    <div class="stage"><div class="crumb"><a href="#/">course</a> / <a href="#/c/${id}">chapter ${id}</a> / section ${k} of ${L.sections.length}</div>
      <h1 class="sec-title">${txt(sec.title)}</h1>
      <div class="progress-dots" id="pdots"></div></div></div></div>`;
  math(app);
  const stream = $('#stream');

  // stage plan: rule → (board → beauty) per example → practice → notes
  const plan = [{t:'rule'}];
  sec.examples.forEach((ex,i)=>{ plan.push({t:'board',i}); plan.push({t:'beauty',i}); });
  plan.push({t:'practice'}); plan.push({t:'notes'});
  const dots = $('#pdots'); dots.innerHTML = plan.map(()=>'<i></i>').join('');
  let at = -1, current = null, skipping = false;
  const ctx = { ch: L, sec, next: label => addContinue(label) };

  function addContinue(label){
    const c = h(`<div class="continue stage"><button class="btn primary">${label}</button></div>`);
    stream.append(c); const b = $('button', c);
    b.onclick = () => { c.remove(); advance(); };
    c.scrollIntoView({behavior: reduced?'auto':'smooth', block:'end'});
  }
  function advance(){
    at++; [...dots.children].forEach((d,j)=>d.classList.toggle('on', j<=at));
    const p = plan[at]; if (!p) return;
    let el;
    if (p.t==='rule'){
      const r = sec.rule || {};
      el = h(`<div class="win slide stage"><div class="win-bar"><span class="lights"><i class="r"></i><i class="y"></i><i class="g"></i></span><span class="win-title">the rule</span></div>
        <div class="slide-head">${txt(sec.title)}</div><div class="win-body"><h3>${txt(r.heading||'')}</h3>
        <ul>${(r.points||[]).map(x=>`<li>${txt(x)}</li>`).join('')}</ul>
        ${(r.tex&&r.tex.length)?`<div class="formulas">${r.tex.map(t=>`<div>${tex(t)}</div>`).join('')}</div>`:''}${visual(r.visual)}</div></div>`);
      math(el); stream.append(el);
      const ex0 = sec.examples[0];
      addContinue(ex0 ? `okay, show me how →` : `your turn →`);
    }
    if (p.t==='board'){
      const ex = sec.examples[p.i];
      if (p.i>0){ const s = h(`<div class="say-row stage"><div class="who">v</div><div class="bubble">alright, let's step it up. here's a ${esc(ex.level==='exam'?'proper exam-style':ex.level)} one.</div></div>`); stream.append(s); }
      ctx.lineBase = `${id}-${k}-ex${p.i+1}`;
      el = boardStage(ex, ctx); stream.append(el);
      if (jump && jump.ex === p.i){ el._goto(jump.b); jump = null; } else if (!skipping) el._start();
    }
    if (p.t==='beauty'){
      const ex = sec.examples[p.i];
      el = beautyStage(ex); stream.append(el); el._start();
      const more = p.i < sec.examples.length-1, myAt = at;
      setTimeout(() => at === myAt && addContinue(more ? 'next example →' : 'okay, my turn →'), reduced?0:(ex.beautiful||[]).length*520+400);
    }
    if (p.t==='practice'){
      const items = sec.practice; let q = 0;
      const intro = h(`<div class="say-row stage"><div class="who">v</div><div class="bubble">now try to solve these yourself before i reveal the answer. they get harder as you go.</div></div>`);
      stream.append(intro); speak(intro.textContent, `${id}-${k}-practice-intro`);
      const showQ = () => {
        const it = items[q];
        el = practiceCard(it, {key:`${id}-${k}-${q}`, n:q+1, total:items.length, onDone: () => { q++; if (q < items.length) showQ(); else addContinue('finish the section →'); }});
        stream.append(el); current = el; el.scrollIntoView({behavior: reduced?'auto':'smooth', block:'center'});
      };
      showQ(); return;
    }
    if (p.t==='notes'){
      S.done[`${id}-${k}`] = true; save(); bumpStreak();
      const traps = sec.traps || [];
      el = h(`<div class="stage" style="display:grid;gap:18px">
        ${traps.length?`<div class="notes">${traps.map(t=>`<div class="sticky"><b>watch out!</b>${txt(t)}</div>`).join('')}</div>`:''}
        ${sec.tip?win('exam tip', `<div class="tip-note">${txt(sec.tip)}</div>`):''}
        <div class="say-row"><div class="who">v</div><div class="bubble">that's section ${k} done ✓ ${k<L.sections.length?'ready for the next one?':'that\'s the whole chapter. let\'s do the recap and test.'}</div></div>
        <div class="continue">${k<L.sections.length?`<a class="btn primary" href="#/c/${id}/s/${k+1}">next: ${txt(L.sections[k].title)} →</a>`:`<a class="btn primary" href="#/c/${id}/test">recap + chapter test →</a>`}<a class="btn ghost" href="#/c/${id}">chapter overview</a></div></div>`);
      math(el); stream.append(el);
      // refresh sidebar ticks
      const sideLink = document.querySelector(`.side a[href="#/c/${id}/s/${k}"]`); if (sideLink){ sideLink.classList.add('done'); $('.dot', sideLink).textContent='✓'; }
    }
    current = el;
    if (el && p.t!=='board') el.scrollIntoView({behavior: reduced?'auto':'smooth', block:'start'});
    if (el && p.t==='board') setTimeout(()=>el.scrollIntoView({behavior: reduced?'auto':'smooth', block:'start'}), 50);
  }
  keyHandler = e => {
    if (e.target.closest('input,textarea')) return;
    if (e.code==='Space' || e.key==='ArrowRight'){
      if (current?._keyNext && current._keyNext()){ e.preventDefault(); return; }
      const c = stream.querySelector('.continue:last-child button, .continue:last-child a.btn.primary');
      if (c && e.code==='Space'){ e.preventDefault(); c.click(); }
    }
  };
  advance();
  // fast-forward to a deep-linked spot (silently: skipped examples don't talk)
  const want = jump ? (p => p.t==='board' && p.i===jump.ex) : target==='practice' ? (p => p.t==='practice') : null;
  if (want && plan.some(want)){
    skipping = true;
    while (plan[at+1] && !want(plan[at+1])){ stream.querySelectorAll('.continue').forEach(c => c.remove()); advance(); }
    stream.querySelectorAll('.continue').forEach(c => c.remove()); skipping = false; advance();
    if (target==='practice') setTimeout(() => current && current.scrollIntoView({behavior: reduced?'auto':'smooth', block:'center'}), 350);
  }
}

async function pageTest(id){
  let L; try { L = await loadLesson(id); } catch { return pageChapter(id); }
  const items = L.test || []; let q = 0, score = 0;
  app.innerHTML = `<div class="lesson">${sidebar(L, id, 'test')}<div class="stream" id="stream">
    <div class="stage"><div class="crumb"><a href="#/">course</a> / <a href="#/c/${id}">chapter ${id}</a> / test</div><h1 class="sec-title">recap + chapter test</h1></div>
    ${win('recap', `<ul class="recap" style="margin:0;padding-left:20px">${(L.recap||[]).map(r=>`<li>${txt(r)}</li>`).join('')}</ul>`, 'stage')}
    <div class="say-row stage"><div class="who">v</div><div class="bubble">${items.length} mixed questions, exam style. first-try answers count for your score. no pressure.</div></div>
  </div></div>`;
  math(app);
  const stream = $('#stream');
  const showQ = () => {
    const el = practiceCard(items[q], {key:`${id}-t-${q}`, n:q+1, total:items.length, title:'chapter test', test:true, onDone: r => { if (r.firstTry) score++; q++; q<items.length ? showQ() : end(); }});
    stream.append(el); el.scrollIntoView({behavior: reduced?'auto':'smooth', block:'center'});
  };
  const end = () => {
    S.tests[id] = Math.max(S.tests[id]||0, Math.round(score/items.length*100)); save(); bumpStreak();
    const pct = Math.round(score/items.length*100);
    const el = h(win('results', `<div class="test-summary"><div class="big-score">${score}/${items.length}</div><p>${pct>=80?'brilliant. you\'ve got this chapter.':pct>=50?'solid. redo the sections you wobbled on.':'that\'s okay. go back through the board examples, then try again.'}</p>
      <div class="continue">${id<27?`<a class="btn primary" href="#/c/${id+1}">next chapter: ${esc(CH[id].title)} →</a>`:''}<a class="btn" href="#/review">review mistakes</a><a class="btn ghost" href="#/c/${id}/test" onclick="setTimeout(()=>dispatchEvent(new HashChangeEvent('hashchange')),0)">↺ retake</a></div></div>`, 'stage'));
    stream.append(el); el.scrollIntoView({behavior:'smooth', block:'center'});
  };
  items.length ? showQ() : end();
}

async function pageReview(){
  app.innerHTML = `<div class="prose"><h1>review</h1><p>questions you got wrong or needed help with. get one right first try and it leaves the list.</p><div class="review-list" id="rl"></div></div>`;
  const rl = $('#rl');
  if (!S.wrong.length){ rl.innerHTML = `<div class="empty-state">${win('review', `<p class="doodle o">✓ all clear</p><p>nothing to review. go learn something new!</p><a class="btn primary" href="#/">back to the course</a>`)}</div>`; return; }
  const list = S.wrong.slice(-15).reverse();
  let idx = 0;
  const next = async () => {
    if (idx >= list.length){ rl.append(h(`<div class="continue"><a class="btn primary" href="#/review" onclick="setTimeout(()=>dispatchEvent(new HashChangeEvent('hashchange')),0)">↺ go again</a></div>`)); return; }
    const w = list[idx++]; const [c, s, q] = w.key.split('-');
    let item; try { const L = await loadLesson(+c); item = s==='t' ? L.test[+q] : L.sections[+s-1].practice[+q]; } catch {}
    if (!item){ S.wrong = S.wrong.filter(x=>x.key!==w.key); save(); return next(); }
    const el = practiceCard(item, {key:w.key, n:idx, total:list.length, title:`review · chapter ${c}`, onDone: next});
    rl.append(el); el.scrollIntoView({behavior:'smooth', block:'center'});
  };
  next();
}

// ---------------------------------------------------------------- router + chrome
async function route(){
  hush(); cursorOff(); keyHandler = null; loadClips();
  const m = location.hash.replace(/^#\/?/,'').split('/');
  setNav();
  if (m[0]==='c' && m[1]){
    const id = +m[1];
    if (m[2]==='s') await pageSection(id, +m[3], m[4]);
    else if (m[2]==='test') await pageTest(id);
    else await pageChapter(id);
  } else if (m[0]==='how') pageHow();
  else if (m[0]==='review') await pageReview();
  else await pageHome();
  if (!location.hash.includes('/s/')) scrollTo({top:0, behavior:'auto'});
  else scrollTo({top:0});
  paintBar();
}
addEventListener('hashchange', route);
addEventListener('keydown', e => keyHandler && keyHandler(e));

function paintBar(){
  const v = $('#voiceToggle'), who = VOICES.find(x => x.id === S.voiceWho);
  const icon = S.voice
    ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16 9a4 4 0 0 1 0 6M19 6a8 8 0 0 1 0 12"/></svg>'
    : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M17 9l5 6M22 9l-5 6"/></svg>';
  v.innerHTML = `${icon}<span class="vt-label">${S.voice ? (who ? `${who.av} ${who.name}` : 'voice on') : who ? 'voice off' : 'turn on voice'}</span>`;
  v.classList.toggle('on', !!S.voice);
  v.title = !who ? 'pick a voice to read lessons out loud' : S.voice ? `${who.name} is reading · tap to mute · double-tap to switch voice` : 'tap to unmute · double-tap to switch voice';
  $('#mbStreak').textContent = S.streak.n ? `🔥 ${S.streak.n}` : '';
  const r = $('#mbResume'); r.href = S.last || '#/c/1'; r.textContent = S.last ? 'resume' : 'start learning';
}
const applyTheme = () => { document.documentElement.dataset.theme = S.theme || 'light'; const t = $('#themeToggle'); if (t) t.textContent = (S.theme||'light')==='light' ? '☾' : '☀'; };
if ($('#themeToggle')) $('#themeToggle').onclick = () => { S.theme = (S.theme||'light')==='light' ? 'dark' : 'light'; save(); applyTheme(); };
applyTheme();
// voice button: first time → pick a voice (with a mini tutorial). after that: tap = mute/unmute, double-tap = switch voice
function setVoice(on){
  S.voice = on; save(); paintBar(); if (!on) hush();
  const who = VOICES.find(x => x.id === S.voiceWho);
  toast(on ? `${who ? who.av + ' ' + who.name : 'voice'} on 🔊` : 'voice off');
}
function voicePicker(first){
  closePicker();
  const b = $('#voiceToggle'), r = b.getBoundingClientRect();
  const pop = h(`<div class="voice-pop" role="dialog" aria-label="choose a voice">
    ${first ? `<div class="vp-tut"><b>pick who reads the lessons to you</b><ol><li>tap a voice below to turn it on</li><li>tap the 🔊 button to mute or unmute</li><li><b>double-tap</b> it any time to switch voice</li></ol></div>` : `<div class="vp-head">switch voice</div>`}
    ${VOICES.map(v => `<button data-v="${v.id}" class="${v.id===S.voiceWho?'on':''}"><span class="vp-av">${v.av}</span><span class="vp-n">${v.name}<small>${v.note}</small></span>${v.id===S.voiceWho?'<span class="vp-tick">✓</span>':''}</button>`).join('')}
    ${!first && S.voice ? `<button data-v="off" class="vp-off">🔇 turn voice off</button>` : ''}
  </div>`);
  pop.style.top = (r.bottom + 8) + 'px'; pop.style.right = Math.max(8, innerWidth - r.right - 8) + 'px';
  document.body.append(pop);
  pop.onclick = e => {
    const v = e.target.closest('[data-v]')?.dataset.v; if (!v) return;
    closePicker();
    if (v === 'off') return setVoice(false);
    const firstPick = !S.voiceWho; S.voiceWho = v; setVoice(true);
    if (firstPick) setTimeout(() => toast('tip: double-tap the voice button to switch voice'), 2300);
  };
  setTimeout(() => addEventListener('pointerdown', outside), 0);
}
function outside(e){ if (!e.target.closest('.voice-pop, #voiceToggle')) closePicker(); }
function closePicker(){ document.querySelectorAll('.voice-pop').forEach(p => p.remove()); removeEventListener('pointerdown', outside); }
let tapT = null;
$('#voiceToggle').onclick = () => {
  if (!S.voiceWho) return voicePicker(true);
  if (tapT){ clearTimeout(tapT); tapT = null; return voicePicker(false); } // second tap = double-tap
  tapT = setTimeout(() => { tapT = null; if (document.querySelector('.voice-pop')) return closePicker(); setVoice(!S.voice); }, 260);
};
addEventListener('keydown', e => { if (e.key === 'Escape') closePicker(); });
const clock = () => { const c = $('#mbClock'); if (c) c.textContent = new Date().toLocaleTimeString([], {hour:'numeric', minute:'2-digit'}); };
clock(); setInterval(clock, 15000);
route();
})();
