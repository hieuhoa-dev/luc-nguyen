// Phong cách tranh khắc gỗ: màu phẳng, bóng là nét khắc, viền mực rung như in tay.
import * as THREE from 'three';
import { EL, INK, PAPER, RED, ARENA } from './data.js';
import { TAU, rand, damp, clamp } from './util.js';

THREE.ColorManagement.enabled = false;
export const V = THREE;
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(36, 1, .5, 160);
export let renderer;
export const G = { time: { value: 0 }, res: { value: new THREE.Vector2(1, 1) }, px: { value: 1 }, ink: { value: new THREE.Color(INK) }, paper: { value: new THREE.Color(PAPER) } };

export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;

// ---------- Hình 2D ----------
export function shape2(kind, r = 1) {
  const s = new THREE.Shape(), poly = (n, off, r2) => {
    const m = r2 ? n * 2 : n;
    for (let i = 0; i < m; i++) {
      const a = off + i / m * TAU, q = r2 && i % 2 ? r2 : r;
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q);
    }
    s.closePath();
  };
  if (kind === 'circle') s.absarc(0, 0, r, 0, TAU);
  else if (kind === 'star') poly(5, Math.PI / 2, r * .56);
  else if (kind === 'hex') poly(6, Math.PI / 6);
  else if (kind === 'square') { const q = r * .86; s.moveTo(-q, -q); s.lineTo(q, -q); s.lineTo(q, q); s.lineTo(-q, q); s.closePath(); }
  else if (kind === 'tri') poly(3, Math.PI / 2);
  else if (kind === 'crescent') {
    // cung ngoài bán kính r, cung trong khoét bên phải
    const a = .72, x = Math.cos(a) * r, y = Math.sin(a) * r, cx = r * .56, ri = Math.hypot(x - cx, y), b = Math.atan2(y, x - cx);
    s.absarc(0, 0, r, a, TAU - a, false); s.absarc(cx, 0, ri, TAU - b, b, true); s.closePath();
  } else if (kind === 'drop') { s.moveTo(0, r * 1.5); s.bezierCurveTo(r * .35, r * .8, r, r * .4, r, -.1 * r); s.absarc(0, -.1 * r, r, 0, Math.PI, true); s.bezierCurveTo(-r, r * .4, -r * .35, r * .8, 0, r * 1.5); }
  else if (kind === 'flame') { s.moveTo(-r * .6, 0); s.bezierCurveTo(-r * 1.1, r * .9, -r * .2, r * 1.1, -r * .35, r * 2); s.bezierCurveTo(r * .1, r * 1.7, r * .2, r * 1.4, r * .15, r * 1.1); s.bezierCurveTo(r * .5, r * 1.3, r * .5, r * 1.6, r * .45, r * 1.75); s.bezierCurveTo(r * 1.1, r * 1.1, r * .9, r * .4, r * .6, 0); s.closePath(); }
  else if (kind === 'half') { s.absarc(0, 0, r, 0, Math.PI); s.closePath(); }
  else if (kind === 'peak') { s.moveTo(-r * .75, 0); s.lineTo(-r * .3, r * 1.2); s.lineTo(-r * .18, r); s.lineTo(r * .08, r * 2.2); s.lineTo(r * .3, r * 1.15); s.lineTo(r * .42, r * 1.35); s.lineTo(r * .8, 0); s.closePath(); }
  return s;
}
// Pháp tuyến mượt để viền mực không hở ở cạnh sắc
function smooth(g) {
  if (g.index) g = g.toNonIndexed();
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, m = new Map(), key = i => `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
  for (let i = 0; i < p.count; i++) {
    const k = key(i), v = m.get(k) || m.set(k, { v: new THREE.Vector3(), s: new Set() }).get(k);
    const nk = [n.getX(i), n.getY(i), n.getZ(i)].map(x => x.toFixed(1)).join();
    if (!v.s.has(nk)) { v.s.add(nk); v.v.x += n.getX(i); v.v.y += n.getY(i); v.v.z += n.getZ(i); }
  }
  const a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = m.get(key(i)).v; const l = v.length() || 1; a.set([v.x / l, v.y / l, v.z / l], i * 3); }
  g.setAttribute('sn', new THREE.BufferAttribute(a, 3));
  return g;
}
const geoCache = {};
export const geo = (k, f) => geoCache[k] ??= f();
export const solid = (kind, depth = .5, bevel = .08) => geo(`s${kind}${depth}${bevel}`, () => {
  const g = new THREE.ExtrudeGeometry(shape2(kind), { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 26 });
  g.translate(0, 0, -depth / 2); return smooth(g);
});
export const flatShape = kind => geo('f' + kind, () => new THREE.ShapeGeometry(shape2(kind), 16));
export const box = () => geo('box', () => smooth(new THREE.BoxGeometry(1, 1, 1)));
export const cone = () => geo('cone', () => { const g = new THREE.ConeGeometry(.5, 1, 5); g.translate(0, .5, 0); return smooth(g); });
export const ball = () => geo('ball', () => { const g = new THREE.IcosahedronGeometry(1, 3); return smooth(g); });

// ---------- Vật liệu ----------
const fillV = `varying vec3 vN,vW;void main(){vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const fillF = NOISE + `uniform vec3 color,ink,paper;uniform float flash,hatch,px;varying vec3 vN,vW;
void main(){float s=dot(normalize(vN),normalize(vec3(-.5,.75,.45)))*.5+.5;vec2 q=gl_FragCoord.xy/px;
 float t=abs(fract((q.x+q.y*.8)/6.5+vn(q*.06)*.7)-.5)*2.;
 float w=smoothstep(.72,.12,s)*hatch;vec3 c=mix(color,color*.78,step(s,.5)*hatch);
 c=mix(c,ink,step(t,w*.72)*.85);
 float g=vn(vec2(vW.x*2.+vW.z,vW.y*22.+vW.z*9.));c=mix(c,paper,smoothstep(.86,.93,g)*.4);
 c=mix(c,paper,flash);gl_FragColor=vec4(c,1.);}`;
const lineV = `attribute vec3 sn;uniform float width,time;uniform vec2 res;
void main(){vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.);vec4 n=projectionMatrix*modelViewMatrix*vec4(sn,0.);
 vec2 d=n.xy*res;d/=max(length(d),1e-4);
 float b=floor(time*7.);float j=sin(position.x*9.+b*2.1)*sin(position.y*8.-b*1.7+position.z*5.);
 p.xy+=d*(width*(1.+.38*j))*res.y/900./res*2.*p.w;p.z+=.0004*p.w;gl_Position=p;}`;
export function fillMat(color, hatch = 1) {
  return new THREE.ShaderMaterial({ vertexShader: fillV, fragmentShader: fillF, uniforms: { color: { value: new THREE.Color(color) }, flash: { value: 0 }, hatch: { value: hatch }, ink: G.ink, paper: G.paper, px: G.px } });
}
export function lineMat(width = 4, color = INK) {
  return new THREE.ShaderMaterial({ vertexShader: lineV, fragmentShader: `uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);}`, side: THREE.BackSide, uniforms: { width: { value: width }, c: { value: new THREE.Color(color) }, time: G.time, res: G.res } });
}
// Khối tô màu kèm viền mực
export function inked(g, color, width = 4, hatch = 1) {
  const o = new THREE.Group();
  o.fill = new THREE.Mesh(g, fillMat(color, hatch)); o.line = new THREE.Mesh(g, lineMat(width));
  o.add(o.fill, o.line);
  o.color = c => o.fill.material.uniforms.color.value.set(c);
  o.flash = v => o.fill.material.uniforms.flash.value = v;
  return o;
}
export const decal = (kind, color, r = 1) => { const m = new THREE.Mesh(flatShape(kind), fillMat(color, 0)); m.scale.setScalar(r); return m; };

// ---------- Nhân vật có mặt ----------
export function makeFace(size, angry) {
  const f = new THREE.Group(); f.eyes = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * .36 * size, 0, 0);
    const rim = decal('circle', INK, .27 * size), w = decal('circle', PAPER, .21 * size), p = decal('circle', angry ? RED : INK, .115 * size);
    w.position.z = .012; p.position.z = .024; e.add(rim, w, p); e.pupil = p; f.eyes.push(e); f.add(e);
    if (angry) { const b = decal('square', INK, 1); b.scale.set(.3 * size, .075 * size, 1); b.position.set(s * .36 * size, .27 * size, .05); b.rotation.z = s * .42; f.add(b); }
    const ch = decal('circle', RED, .1 * size); ch.position.set(s * .66 * size, -.26 * size, .01); f.add(ch);
  }
  const m = decal('half', INK, .2 * size); m.position.set(0, angry ? -.46 * size : -.24 * size, .02); m.rotation.z = angry ? 0 : Math.PI; f.add(m);
  f.look = (x, y) => f.eyes.forEach(e => { e.pupil.position.x = clamp(x, -1, 1) * .08 * size; e.pupil.position.y = clamp(y, -1, 1) * .08 * size; });
  return f;
}
export function makeBoss(el, r, form = el) {
  const o = new THREE.Group(), d = EL[el], k = EL[form].shape, parts = [];
  const add = (m, p = o) => { parts.push(m); p.add(m); return m; };
  const spin = o.spin = new THREE.Group(); o.add(spin);
  const main = add(inked(solid(k, .42, .07), d.body, 6), spin); main.scale.setScalar(r);
  const inn = add(inked(solid(k, .1, 0), d.in, 3), spin); inn.scale.setScalar(r * .78); inn.position.z = r * .3;
  if (k === 'crescent') inn.position.x = -r * .06;
  const core = add(inked(solid(k, .1, 0), d.body, 2.5), spin); core.scale.setScalar(r * .62); core.position.z = r * .36; if (k === 'crescent') core.position.x = -r * .11;
  const faces = [true, false].map(angry => { const f = makeFace(r * (k === 'crescent' ? .42 : k === 'tri' ? .6 : k === 'star' ? .66 : .82), angry); f.position.set(k === 'crescent' ? -r * .66 : 0, k === 'tri' ? -r * .1 : 0, r * .46); f.visible = angry; o.add(f); return f; });
  o.face = faces[0]; o.calm = v => { faces[0].visible = !v; faces[1].visible = v; o.face = faces[v ? 1 : 0]; };
  if (el === 'void') { core.color(EL[form].in); inn.color(PAPER); }
  // mảnh vệ tinh
  o.orbs = [];
  const n = { circle: 5, star: 5, hex: 6, square: 4, tri: 3, crescent: 3 }[k];
  for (let i = 0; i < n; i++) { const m = add(inked(solid(k, .5, .08), i % 2 ? d.in : d.body, 3)); m.scale.setScalar(r * .17); o.orbs.push(m); }
  o.flash = v => parts.forEach(p => p.flash(v));
  o.orbit = (t, rad = 1.45, sp = 1) => o.orbs.forEach((m, i) => { const a = t * sp + i / n * TAU; m.position.set(Math.cos(a) * r * rad, Math.sin(a) * r * rad * .9, Math.sin(a * 2 + t) * .3); m.rotation.set(0, 0, a); });
  o.orbit(0);
  return o;
}
export function makeHero(el) {
  const o = new THREE.Group(), d = EL[el], none = el === 'none';
  const b = o.bodyMesh = inked(solid(d.shape, .7, .14), d.body, 4.5); b.scale.setScalar(none ? .56 : .62); o.add(b);
  const f = o.face = makeFace(none ? .5 : el === 'crescent' ? .3 : .42, false); f.position.set(el === 'phong' ? -.36 : 0, el === 'loi' ? -.08 : -.04, .32); if (el === 'phong') f.scale.setScalar(.62); o.add(f);
  if (none) f.children.at(-1).material.uniforms.color.value.set(PAPER);
  o.flash = v => b.flash(v);
  return o;
}

// ---------- Sân đấu ----------
const floorF = NOISE + `uniform vec3 field,deep,bg,ink,paper;uniform int pat;uniform float time,R,wake;varying vec2 p;
float aa(float d){return clamp(.5-d/max(fwidth(d),1e-4),0.,1.);}
float hex(vec2 q){q=abs(q);return max(q.x*.866+q.y*.5,q.y);}
float pattern(vec2 q){
 if(pat==1){float o=0.;q*=.62;for(int i=0;i<3;i++){float row=floor(q.y*2.)+float(2-i)-1.;vec2 c=vec2(floor(q.x-mod(row,2.)*.5)+.5+mod(row,2.)*.5,row*.5);float d=length(q-c);if(d<.56){o=aa(abs(fract(d*5.4)-.5)-.17);}}return o;}
 if(pat==2){float a=atan(q.y,q.x),r=length(q);float w=abs(fract(a/6.2832*20.+.5*step(.5,fract(r*.17)))-.5)*2.;float f=fract(r*.34);return aa(abs(f-.18-w*.62)-.1);}
 if(pat==3){vec2 s=vec2(1.732,1.),u=q*.42;vec2 a=mod(u,s)-s*.5,b=mod(u-s*.5,s)-s*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;float d=max(abs(g.x)*.866+abs(g.y)*.5,abs(g.y));return max(aa(abs(d-.43)-.035),aa(abs(d-.22)-.03));}
 if(pat==4){vec2 g=abs(fract(q*.38)-.5);float d=max(g.x,g.y);return max(aa(abs(d-.44)-.03),aa(abs(d-.24)-.05));}
 if(pat==5){float z=abs(fract(q.x*.32)-.5)*2.;return aa(abs(fract(q.y*.42+z*.8)-.5)-.13);}
 if(pat==6){float r=length(q),a=atan(q.y,q.x);return aa(abs(fract(a/6.2832*9.+r*.11+sin(r*.9)*.05)-.5)-.13)*step(.8,r);}
 float n=vn(q*.35)+.5*vn(q*.9);return aa(abs(n-.75)-.012);}
void main(){float r=length(p);float n=vn(vec2(p.x*.55,p.y*9.));float n2=vn(p*1.7);
 float ins=step(r,R);float pt=pattern(p);vec3 c=mix(field,deep,pt*(.55+.45*step(.35,n2)));
 vec3 o=mix(mix(field,bg,.45),mix(deep,bg,.4),pattern(p*.5)*.7);
 float far=smoothstep(R+2.,R+26.,r);o=mix(o,bg,far);c=mix(o,c,ins);
 c=mix(c,paper,smoothstep(.8,.88,n)*.30*(1.-far));
 float e=r-R+.12*(vn(p/max(r,.01)*9.+20.)-.5);
 float tick=aa(abs(fract(atan(p.y,p.x)/6.2832*72.)-.5)-.2);
 c=mix(c,paper,aa(abs(e-.55)-.55));c=mix(c,ink,aa(abs(e-.55)-.3)*tick);
 c=mix(c,ink,aa(abs(e)-.11));c=mix(c,ink,aa(abs(e-1.1)-.07));
 float g=h21(floor(p*26.));c+=step(.9965,g)*.22*(.5+.5*sin(time*2.+g*900.));
 gl_FragColor=vec4(c,1.);}`;
const floorMat = new THREE.ShaderMaterial({
  vertexShader: `varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: floorF,
  uniforms: { field: { value: new THREE.Color() }, deep: { value: new THREE.Color() }, bg: { value: new THREE.Color() }, pat: { value: 0 }, R: { value: ARENA }, wake: { value: 0 }, time: G.time, ink: G.ink, paper: G.paper },
});
const world = new THREE.Group(); scene.add(world);
{ const f = new THREE.Mesh(new THREE.CircleGeometry(90, 48), floorMat); f.rotation.x = -Math.PI / 2; scene.add(f); }
const PROP = { none: ['half', 'peak'], thuy: ['half', 'half'], hoa: ['flame', 'flame'], moc: ['hex', 'hex'], tho: ['square', 'square'], loi: ['peak', 'tri'], phong: ['crescent', 'half'], void: ['half', 'flame', 'hex', 'square', 'peak', 'crescent'] };
let seed = 1; const sr = (a, b) => { seed = (seed * 16807) % 2147483647; return a + seed / 2147483647 * (b - a); };
export function setArena(el) {
  const d = EL[el], u = floorMat.uniforms;
  u.field.value.set(d.field); u.deep.value.set(d.deep); u.bg.value.set(d.bg);
  u.pat.value = ['none', 'thuy', 'hoa', 'moc', 'tho', 'loi', 'phong', 'void'].indexOf(el) % 7;
  scene.background = new THREE.Color(d.bg);
  world.traverse(m => m.material?.dispose()); world.clear(); seed = 97 + el.length * 31 + el.charCodeAt(0);
  const pal = el === 'void' ? [PAPER, PAPER, PAPER] : [d.deep, d.body, d.in];
  const N = 23;
  for (let i = 0; i < N; i++) {
    const a = Math.PI * (.93 + 1.14 * i / (N - 1)) + sr(-.05, .05), rr = 17.5 + (i % 3) * 4.5 + sr(0, 2), s = (i % 3 + 1) * .75 + sr(1, 2.1);
    const k = PROP[el][i % PROP[el].length], g = new THREE.Group();
    for (let j = 0; j < 3; j++) { const m = inked(solid(k, .18, 0), pal[(i + j) % 3], 4 - j); m.scale.setScalar(s * (1 - j * .28)); m.position.z = j * .22 * s; g.add(m); if (['square', 'hex', 'crescent', 'tri'].includes(k)) m.position.y = s * (k === 'tri' ? .5 : .84); }
    if (el === 'moc') { const t = inked(box(), '#7a4a2a', 4); t.scale.set(s * .24, s * 1.7, .3); t.position.set(0, s * .6, -.3); g.children.forEach(c => c.position.y += s * .9); g.add(t); }
    if (el === 'phong' && k === 'crescent') { g.children.forEach(c => { c.position.y += 1.4 * s; }); g.float = sr(0, 6); }
    if (k === 'crescent') g.rotation.z = sr(-.5, .5);
    g.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); g.rotation.y = -Math.cos(a) * .7; g.sway = sr(0, 6);
    world.add(g);
  }
  const sun = inked(solid('circle', .1, 0), el === 'void' ? PAPER : el === 'hoa' ? '#f7e3a8' : RED, 6, 0); sun.scale.setScalar(6.5); sun.position.set(-13, 10, -44); world.add(sun);
}
export function animateWorld(t) { for (const g of world.children) if (g.sway !== undefined) { g.rotation.x = Math.sin(t * .8 + g.sway) * .035; if (g.float !== undefined) g.position.y = Math.sin(t + g.float) * .5; } }

// ---------- Camera ----------
export const cam = { x: 0, y: 1, z: 0, d: 26, e: .9, a: 0, sh: 0, k: 5, want: { x: 0, y: 1, z: 0, d: 26, e: .9, a: 0 } };
export const shot = (o, k = 5, cut) => { Object.assign(cam.want, o); cam.k = k; if (cut) Object.assign(cam, cam.want); };
export let shakeOn = true; export const setShake = v => shakeOn = v;
export const shake = v => { if (shakeOn) cam.sh = Math.min(1.2, Math.max(cam.sh, v)); };
export const portrait = () => clamp(1.25 / camera.aspect, 1, 1.75);
export function updateCam(dt) {
  for (const k in cam.want) cam[k] = damp(cam[k], cam.want[k], cam.k, dt);
  cam.sh = Math.max(0, cam.sh - dt * 2.4);
  const s = cam.sh * cam.sh * .7, c = Math.cos(cam.e) * cam.d;
  camera.position.set(cam.x + Math.sin(cam.a) * c + rand(-s, s), cam.y + Math.sin(cam.e) * cam.d + rand(-s, s), cam.z + Math.cos(cam.a) * c);
  camera.lookAt(cam.x + rand(-s, s) * .5, cam.y, cam.z);
}
let quality = 1;
export function setQuality(q) { quality = q; resize(); }
export function resize() {
  const w = innerWidth, h = innerHeight, pr = Math.min(devicePixelRatio || 1, 2) * quality;
  renderer.setPixelRatio(pr); renderer.setSize(w, h); G.res.value.set(w * pr, h * pr); G.px.value = pr;
  camera.aspect = w / h; camera.fov = 36; camera.updateProjectionMatrix();
}
export function initRender(canvas) {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  addEventListener('resize', resize); resize();
}
export const project = (() => { const v = new THREE.Vector3(); return (x, y, z) => { v.set(x, y, z).project(camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }; })();
