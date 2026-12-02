/* AFTERGLOW 3D — chrome collectibles. ES module.
   <script type="module" src="afterglow-3d.js"></script>
   Markup:  <div class="ag-object ag-object--glow" data-ag-object="keychain" data-ag-charm="hearts" data-ag-material="night"></div>
            <div class="ag-object" data-ag-object="tin" data-ag-charm="heart" data-ag-material="iris"></div>
   Charms (built in): heart, hearts, flag, suitcase, drop, star, note, bolt, check, or data-ag-path="<svg path d>" (any icon, 0..24 box).
   Materials: night (dark chrome, lilac + amber rim light — party keychains), iris (thin-film iridescent — heart tin).
   Forms: keychain (ring + chain + tube-outline charm, swings), tin (solid extruded object with lid seams, slow turn), badge (solid extruded charm, no chain).
   JS: import { object } from './afterglow-3d.js'; object(el, {form, charm, material, path, accent}) */
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- charm outlines, 24x24 icon space (y down, like SVG) ---------- */
export const CHARMS = {
  heart: 'M12 21.2C11.4 20.7 2.6 14.4 2.6 8.3 2.6 5.2 5 2.9 7.9 2.9c1.8 0 3.3.9 4.1 2.3.8-1.4 2.3-2.3 4.1-2.3 2.9 0 5.3 2.3 5.3 5.4 0 6.1-8.8 12.4-9.4 12.9z',
  drop: 'M12 2.5C12 2.5 4.5 11 4.5 15.5a7.5 7.5 0 0 0 15 0C19.5 11 12 2.5 12 2.5z',
  star: 'M12 2.5l2.9 6.2 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z',
  note: 'M9 18.5a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM9 18.5V4.5l11-2v13a3 3 0 1 1-3-3 3 3 0 0 1 3 3',
  bolt: 'M13.5 2.5L4.5 13.5h6.5l-1.5 8 9-11h-6.5z',
  check: 'M3.5 12.5l5.5 5.5L20.5 6.5',
  suitcase: 'M5.5 7.5h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2zM9 7.5V4.5h6v3',
  flag: 'M5 21.5V3.5M5 4c3-1.5 5 .5 8 0s4-1.5 6-.5v9c-2-1-3 0-6 .5s-5-1.5-8 0',
};
const SOLID = { heart: 1, drop: 1, star: 1, bolt: 1, suitcase: 1 }; // can be extruded as a closed shape

function samplePath(d, n = 220) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg'); svg.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden';
  const subs = d.split(/(?=M)/i).filter(s => s.trim());
  document.body.appendChild(svg);
  const out = subs.map(sd => {
    const p = document.createElementNS(ns, 'path'); p.setAttribute('d', sd); svg.appendChild(p);
    const L = p.getTotalLength(), k = Math.max(12, Math.round(n * L / 60)), pts = [];
    for (let i = 0; i <= k; i++) { const q = p.getPointAtLength(L * i / k); pts.push(new THREE.Vector2((q.x - 12) / 10, -(q.y - 12) / 10)); }
    const closed = /z\s*$/i.test(sd.trim()); return { pts, closed };
  });
  svg.remove(); return out;
}

/* ---------- materials ---------- */
const COMMON_VS = `varying vec3 vN;varying vec3 vV;varying vec3 vW;
void main(){vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);vW=normalize((modelMatrix*vec4(normal,0.)).xyz);gl_Position=projectionMatrix*mv;}`;

function nightMaterial(accent = '#a7a6ff') {
  return new THREE.ShaderMaterial({
    uniforms: { uRim: { value: new THREE.Color(accent) }, uWarm: { value: new THREE.Color('#f6cf6a') }, uLime: { value: new THREE.Color('#d4ea8a') }, uBase: { value: new THREE.Color('#2a2678') } },
    vertexShader: COMMON_VS,
    fragmentShader: `uniform vec3 uRim,uWarm,uLime,uBase;varying vec3 vN;varying vec3 vV;varying vec3 vW;
void main(){vec3 N=normalize(vN),V=normalize(vV);float f=clamp(dot(N,V),0.,1.);
 // deep indigo body, darker where it faces the camera (reads as polished dark chrome)
 vec3 col=mix(uBase*1.25,uBase*.55,pow(f,1.5));
 // broad lilac fresnel: edges glow almost white-lilac
 float fr=pow(1.-f,1.8);col+=uRim*fr*1.6+vec3(.9,.9,1.)*pow(1.-f,6.)*.6;
 // warm key light from top-left gives the amber/lime rim seen on the charms
 vec3 L=normalize(vec3(-.55,.75,.45));float w=pow(max(dot(N,L),0.),3.5);
 col+=mix(uLime,uWarm,smoothstep(-.2,.8,N.x*-.6+N.y*.4))*w*1.5;
 // secondary cool fill from lower right
 vec3 L2=normalize(vec3(.8,-.4,.5));col+=uRim*pow(max(dot(N,L2),0.),2.)*.55;
 vec3 H=normalize(L+V);col+=vec3(1.)*pow(max(dot(N,H),0.),80.)*1.2;
 gl_FragColor=vec4(col,1.);}`,
  });
}
function irisMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 } },
    vertexShader: COMMON_VS,
    fragmentShader: `uniform float uT;varying vec3 vN;varying vec3 vV;varying vec3 vW;
void main(){vec3 N=normalize(vN),V=normalize(vV),W=normalize(vW);float f=clamp(dot(N,V),0.,1.);
 // anodised-tin palette keyed to WORLD normal (matches reference heart tin):
 // top face teal-green, camera-facing walls hot orange-red, right walls green→black, left walls crimson-pink
 vec3 top=mix(vec3(.30,.62,.52),vec3(.42,.70,.62),smoothstep(-.6,.6,W.x+uT));
 vec3 front=vec3(1.,.45,.16);
 vec3 right=mix(vec3(.25,.6,.25),vec3(.03,.08,.05),smoothstep(.7,1.,W.x));
 vec3 left=vec3(.82,.24,.2);
 float up=smoothstep(.55,.9,W.y);
 vec3 side=mix(front,right,smoothstep(.05,.75,W.x));side=mix(side,left,smoothstep(-.1,-.75,W.x));
 vec3 col=mix(side,top,up);
 // bevel band between top and side: pink → blue iridescent rim
 float band=smoothstep(.3,.55,W.y)*(1.-smoothstep(.6,.85,W.y));
 col=mix(col,mix(vec3(1.,.45,.7),vec3(.25,.5,1.),smoothstep(-.4,.5,W.x)),band*.9);
 col*=.62+.45*f;
 col+=vec3(1.,.6,.8)*pow(1.-f,5.)*.6;
 vec3 L=normalize(vec3(-.3,.9,.5));vec3 H=normalize(L+V);col+=vec3(1.,.9,.9)*pow(max(dot(N,H),0.),30.)*.25;
 gl_FragColor=vec4(col,1.);}`,
  });
}

/* ---------- builders ---------- */
function tubeFromPts(pts, closed, r, mat) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p.x, p.y, 0)), closed, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(c, Math.max(60, pts.length * 2), r, 18, closed), mat);
}
function charmOutline(d, mat, r = .085) {
  const g = new THREE.Group();
  samplePath(d).forEach(({ pts, closed }) => g.add(tubeFromPts(pts, closed, r, mat)));
  return g;
}
function charmSolid(d, mat, depth = .5) {
  const { pts } = samplePath(d, 160)[0];
  const shape = new THREE.Shape(pts.slice(0, -1));
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: .14, bevelSize: .12, bevelSegments: 10, curveSegments: 48 });
  geo.center(); return new THREE.Mesh(geo, mat);
}
function hearts(mat) {
  const g = new THREE.Group();
  const a = charmOutline(CHARMS.heart, mat, .13); a.scale.setScalar(.95); a.position.set(-.38, .05, 0); a.rotation.z = .22;
  const b = charmOutline(CHARMS.heart, mat, .13); b.scale.setScalar(.95); b.position.set(.42, -.28, .12); b.rotation.z = -.18; b.rotation.y = .25;
  g.add(a, b); return g;
}
function flag(mat) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 2.4, 16), mat); pole.position.set(-.9, -.2, 0); pole.rotation.z = .35; g.add(pole);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(.12, 20, 16), mat); knob.position.set(-1.3, .9, 0); g.add(knob);
  const plate = new THREE.Group();
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
    const raised = (i + j) % 2 === 0;
    const m = new THREE.Mesh(new THREE.BoxGeometry(.42, .42, raised ? .2 : .08), mat);
    m.position.set(i * .43, -j * .43 + Math.sin(i * 1.3) * .08, raised ? .06 : 0); m.rotation.y = Math.sin(i) * .25; plate.add(m);
  }
  plate.position.set(-.75, .75, 0); plate.rotation.z = .35; g.add(plate); return g;
}
function chain(mat, n = 4) {
  const g = new THREE.Group(); const link = new THREE.TorusGeometry(.12, .035, 10, 24);
  for (let i = 0; i < n; i++) { const m = new THREE.Mesh(link, mat); m.scale.set(.8, 1.25, 1); m.position.y = -i * .24; m.rotation.y = i % 2 ? Math.PI / 2 : 0; g.add(m); }
  return g;
}

export function object(el, o = {}) {
  o = Object.assign({ form: el.dataset.agObject || 'keychain', charm: el.dataset.agCharm || 'heart', material: el.dataset.agMaterial || (el.dataset.agObject === 'tin' ? 'iris' : 'night'), path: el.dataset.agPath, accent: getComputedStyle(el).getPropertyValue('--ag-accent').trim() || '#a7a6ff' }, o);
  const W = () => el.clientWidth, H = () => el.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(W(), H()); el.appendChild(renderer.domElement);
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(30, W() / H(), .1, 100);
  const mat = o.material === 'iris' ? irisMaterial() : nightMaterial(o.accent);
  const d = o.path || CHARMS[o.charm] || CHARMS.heart;

  const pivot = new THREE.Group(); scene.add(pivot); let body;
  if (o.form === 'tin' || o.form === 'badge') {
    body = new THREE.Group();
    const top = charmSolid(d, mat, o.form === 'tin' ? .55 : .3); body.add(top);
    if (o.form === 'tin') { // lid seam + base: stacked slightly-smaller extrusions read as a tin
      const base = charmSolid(d, mat, .8); base.scale.set(.955, .955, 1); base.position.z = -.72; body.add(base);
      const seam = charmSolid(d, mat, .05); seam.scale.set(.975, .975, 1); seam.position.z = -.95; body.add(seam);
    }
    body.rotation.x = o.form === 'tin' ? -Math.PI / 2 : 0; pivot.add(body);
    if (o.form === 'tin') { cam.position.set(0, 4.2, 5.2); cam.lookAt(0, -.35, 0); } else { cam.position.set(0, 0, 6.2); cam.lookAt(0, 0, 0); }
  } else {
    body = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(.42, .06, 20, 64), mat); ring.position.y = 1.55; body.add(ring);
    const gap = new THREE.Mesh(new THREE.TorusGeometry(.42, .062, 8, 8, .12), mat); gap.position.y = 1.55; gap.rotation.z = -.4; // split-ring hint
    body.add(gap);
    const ch = chain(mat, 4); ch.position.y = 1.08; body.add(ch);
    const charm = o.charm === 'hearts' ? hearts(mat) : o.charm === 'flag' ? flag(mat) : (SOLID[o.charm] && o.material === 'iris') ? charmSolid(d, mat, .3) : charmOutline(d, mat, .13);
    const bb = new THREE.Box3().setFromObject(charm); const s = 1.9 / Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y); charm.scale.multiplyScalar(s);
    const bb2 = new THREE.Box3().setFromObject(charm); charm.position.y += .3 - bb2.max.y - .05;
    body.add(charm);
    body.position.y = -1.55 + .55; // pivot at the ring
    pivot.position.y = 1.0; pivot.add(body);
    cam.position.set(0, 0, 7.4); cam.lookAt(0, -.15, 0);
  }

  // interaction: drag spins, tap swings
  let vy = 0, swing = .35, swingT = 0, drag = null;
  el.addEventListener('pointerdown', e => { drag = { x: e.clientX, t: performance.now() }; el.setPointerCapture(e.pointerId); el.style.cursor = 'grabbing'; });
  el.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x; drag.x = e.clientX; vy = dx * .012; pivot.rotation.y += dx * .012; });
  el.addEventListener('pointerup', () => { if (drag && performance.now() - drag.t < 220) { swing = .55; swingT = 0; } drag = null; el.style.cursor = ''; });

  let vis = true; new IntersectionObserver(e => vis = e[0].isIntersecting).observe(el);
  new ResizeObserver(() => { renderer.setSize(W(), H()); cam.aspect = W() / H(); cam.updateProjectionMatrix(); }).observe(el);
  const t0 = performance.now();
  (function frame(now) {
    requestAnimationFrame(frame); if (!vis) return;
    const t = (now - t0) / 1000;
    if (!drag) { vy *= .95; pivot.rotation.y += vy + (reduce ? 0 : Math.sin(t * .5) * .0035); if (Math.abs(vy) < .001) pivot.rotation.y += (Math.sin(t * .45) * .5 - pivot.rotation.y) * .01; }
    if (o.form === 'keychain') { swingT += 1 / 60; pivot.rotation.z = reduce ? 0 : swing * Math.exp(-swingT * .9) * Math.sin(swingT * 3.2) + Math.sin(t * .9) * .03; }
    else if (!reduce) body.rotation.z = Math.sin(t * .4) * .06;
    if (mat.uniforms.uT) mat.uniforms.uT.value = Math.sin(t * .3) * .05 + pivot.rotation.y * .08;
    renderer.render(scene, cam);
  })(t0);
  return { renderer, scene, pivot };
}

export function initObjects(root = document) { root.querySelectorAll('[data-ag-object]').forEach(el => { if (el._ag3) return; el._ag3 = 1; object(el); }); }
initObjects();
window.Afterglow3D = { object, initObjects, CHARMS };
