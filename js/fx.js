// Hiệu ứng cắt giấy. Mọi mesh được mượn từ kho và trả lại, không tạo mới giữa trận.
import * as THREE from 'three';
import { EL, INK, PAPER, RED } from './data.js';
import { scene, G, NOISE, inked, solid, cone, box, shape2, geo } from './render.js';
import { TAU, rand, clamp, lerp, laneY, faceY } from './util.js';

const V0 = `varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const mat = (frag, uni, side = THREE.DoubleSide) => new THREE.ShaderMaterial({ vertexShader: V0, fragmentShader: NOISE + 'uniform vec3 ink,paper;uniform float time;varying vec2 u;' + frag, uniforms: { ink: G.ink, paper: G.paper, time: G.time, ...uni }, transparent: true, depthWrite: false, side });
const C = c => ({ value: new THREE.Color(c) }), N = v => ({ value: v });
const plane = geo('plane', () => new THREE.PlaneGeometry(1, 1)), floorPlane = geo('fplane', () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
const arcGeo = geo('arc', () => {
  const p = [], uv = [], ix = [], n = 40;
  for (let i = 0; i <= n; i++) for (let j = 0; j < 2; j++) { const a = (i / n - .5) * 2.5, r = j ? 1 : .45; p.push(Math.cos(a) * r, 0, Math.sin(a) * r); uv.push(i / n, j); if (i < n && !j) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g;
});
// Nét cọ khô: đầu nét chạy, đuôi xơ dần
const brushF = `uniform vec3 color;uniform float p,flip,seed;void main(){float x=mix(u.x,1.-u.x,flip),v=u.y;float head=p*1.7;float tail=(p-.3)*2.6;
 float w=pow(sin(clamp(x,0.,1.)*3.1416),.45);float ed=abs(v-.5)*2.;if(x>head||ed>w)discard;
 float n=vn(vec2(x*3.+seed,v*17.+seed));if(n<clamp((tail-x)*1.6+.12,0.,1.))discard;
 vec3 c=mix(color,ink,step(w-.17,ed));c=mix(c,paper,step(.8,vn(vec2(x*5.,v*26.+seed)))*.7);gl_FragColor=vec4(c,1.);}`;
const teleF = `uniform vec2 size;uniform float p,kind,live;uniform vec3 color;void main(){vec2 q=(u-.5)*size;float d,f;
 if(kind<.5){d=size.x*.5-length(q);f=length(q)/(size.x*.5);}else if(kind<1.5){d=min(size.x*.5-abs(q.x),size.y*.5-abs(q.y));f=u.y;}
 else{vec2 a=abs(q);d=size.x*.5*.866-max(a.x*.866+a.y*.5,a.y);f=1.-d/(size.x*.433);}
 if(d<0.)discard;float h=step(.5,fract((q.x+q.y)*1.5));vec3 c=mix(paper,color,h);float al=mix(.62,.8,h);
 if(f<p){c=color;al=.9;}if(live>.5){c=mix(color,paper,step(.62,vn(q*2.+time*2.)));al=1.;}
 if(d<.26){c=color;al=1.;}if(d<.13){c=ink;al=1.;}gl_FragColor=vec4(c,al);}`;
// Vách giấy cắt: 0 sóng, 1 lửa
const crownF = `uniform vec3 color,col2;uniform float n,style,op;void main(){float x=u.x*n;float t;
 if(style<.5){float a=abs(fract(x+time*.4)-.5)*2.;t=.45+.55*sqrt(max(0.,1.-a*a));}
 else{float a=abs(fract(x+sin(time*7.+floor(x))*.12)-.5)*2.;t=.35+.65*(1.-a)*(.7+.3*sin(floor(x)*7.+time*13.));}
 t*=op;if(u.y>t)discard;float d=t-u.y;vec3 c=color;if(d>.3)c=col2;if(d>.36)c=color;if(d>.58)c=col2;if(d>.64)c=color;if(d<.09)c=ink;gl_FragColor=vec4(c,1.);}`;
const boltF = `uniform vec3 color;uniform float p,seed,n;void main(){float k=u.y*n+seed;float i=floor(k),f=fract(k);float a=h21(vec2(i,3.))-.5,b=h21(vec2(i+1.,3.))-.5;
 float x=u.x-.5-mix(a,b,f)*.62;float w=.16*(1.-p);float d=abs(x);if(d>w+.05*(1.-p))discard;gl_FragColor=vec4(d>w?ink:mix(paper,color,step(w*.35,d)),1.);}`;
const ringF = `uniform vec3 color;uniform float w;void main(){float r=length(u-.5)*2.;if(r>1.||r<1.-w)discard;float e=min(1.-r,r-1.+w);gl_FragColor=vec4(e<w*.18?ink:color,1.);}`;

const make = {
  tele: () => new THREE.Mesh(floorPlane, mat(teleF, { size: { value: new THREE.Vector2(1, 1) }, p: N(0), kind: N(0), live: N(0), color: C(RED) })),
  arc: () => new THREE.Mesh(arcGeo, mat(brushF, { color: C(INK), p: N(0), flip: N(0), seed: N(0) })),
  stroke: () => new THREE.Mesh(geo('strokeP', () => { const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); return g; }), mat(brushF, { color: C(INK), p: N(0), flip: N(0), seed: N(0) })),
  crown: () => new THREE.Mesh(geo('cyl', () => new THREE.CylinderGeometry(1, 1, 1, 80, 1, true).translate(0, .5, 0)), mat(crownF, { color: C(INK), col2: C(PAPER), n: N(20), style: N(0), op: N(1) })),
  wall: () => new THREE.Mesh(geo('wallP', () => new THREE.PlaneGeometry(1, 1).translate(.5, .5, 0)), mat(crownF, { color: C(INK), col2: C(PAPER), n: N(8), style: N(1), op: N(1) })),
  bolt: () => new THREE.Mesh(plane, mat(boltF, { color: C(INK), p: N(0), seed: N(0), n: N(7) })),
  boltF: () => new THREE.Mesh(floorPlane, mat(boltF, { color: C(INK), p: N(0), seed: N(0), n: N(7) })),
  ring: () => new THREE.Mesh(floorPlane, mat(ringF, { color: C(INK), w: N(.2) })),
  blob: () => { const m = new THREE.Mesh(floorPlane, mat(`void main(){vec2 q=u-.5;float r=length(q)*2.;if(r>1.||(r>.72&&fract((gl_FragCoord.x+gl_FragCoord.y)/7.)<.5))discard;gl_FragColor=vec4(ink,.55);}`, {})); m.renderOrder = 1; return m; },
  cone: () => inked(cone(), INK, 3.5), box: () => inked(box(), INK, 4),
};
for (const k of ['circle', 'star', 'hex', 'square', 'tri', 'crescent', 'drop', 'flame']) make['s_' + k] = () => inked(solid(k, .5, .08), INK, 3.5);
const pools = {};
export function take(k) { const m = pools[k]?.pop() || make[k](); m.pk = k; m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1); m.position.set(0, 0, 0); if (m.flash) m.flash(0); scene.add(m); return m; }
export function give(m) { if (!m.parent) return; scene.remove(m); (pools[m.pk] ??= []).push(m); }
const U = (m, o) => { for (const k in o) { const u = m.material.uniforms[k]; u.value?.isColor ? u.value.set(o[k]) : u.value?.isVector2 ? u.value.set(...o[k]) : u.value = o[k]; } return m; };
export const setU = U;

const live = [];
export function run(m, life, up, delay = 0) { live.push({ m, life, t: -delay, up }); if (delay) m.visible = false; up(m, 0); return m; }

// ---------- Vụn giấy ----------
const SH = ['circle', 'star', 'hex', 'square', 'tri', 'crescent', 'drop'], CAP = 110, bits = {};
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), Sc = new THREE.Vector3(), Col = new THREE.Color();
for (const k of SH) {
  const a = new THREE.ShapeGeometry(shape2(k), 6), pos = [], msk = [], ix = [], n = a.attributes.position.count;
  for (const [s, z, m] of [[1.32, 0, 0], [1, .06, 1], [1, -.06, 1]]) { const o = pos.length / 3; for (let i = 0; i < n; i++) { pos.push(a.attributes.position.getX(i) * s, a.attributes.position.getY(i) * s, z); msk.push(m); } for (const i of a.index.array) ix.push(i + o); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('msk', new THREE.Float32BufferAttribute(msk, 1)); g.setIndex(ix);
  const im = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ink: G.ink }, vertexShader: `attribute float msk;varying vec3 c;uniform vec3 ink;void main(){c=mix(ink,instanceColor,msk);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`, fragmentShader: `varying vec3 c;void main(){gl_FragColor=vec4(c,1.);}` }), CAP);
  im.setColorAt(0, Col); im.frustumCulled = false; im.count = 0; scene.add(im); bits[k] = { im, a: [] };
}
export function burst(x, y, z, o = {}) {
  const { n = 10, el = 'none', shape = EL[el].shape, colors = [EL[el].body, EL[el].in, PAPER], speed = 7, up = 5, size = .2, life = .7, ang, spread = TAU } = o, b = bits[shape];
  for (let i = 0; i < n; i++) {
    if (b.a.length >= CAP) b.a.shift();
    const a = ang === undefined ? rand(TAU) : ang + rand(-spread, spread) / 2, s = speed * rand(.35, 1);
    b.a.push({ x, y, z, vx: Math.cos(a) * s, vy: up * rand(.3, 1), vz: Math.sin(a) * s, r: rand(TAU), w: rand(-9, 9), s: size * rand(.6, 1.3), t: 0, l: life * rand(.6, 1.2), c: colors[i % colors.length] });
  }
}
function updateBits(dt) {
  for (const k of SH) {
    const b = bits[k]; b.a = b.a.filter(p => (p.t += dt) < p.l);
    b.a.forEach((p, i) => { p.vy -= 16 * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; if (p.y < .1) { p.y = .1; p.vy *= -.35; p.vx *= .8; p.vz *= .8; } p.r += p.w * dt; const s = p.s * clamp((1 - p.t / p.l) * 3, 0, 1); M.compose(P.set(p.x, p.y, p.z), Q.setFromEuler(E.set(p.r - .8, p.r * .7, p.r)), Sc.set(s, s, s)); b.im.setMatrixAt(i, M); b.im.setColorAt(i, Col.set(p.c)); });
    b.im.count = b.a.length; b.im.instanceMatrix.needsUpdate = true; b.im.instanceColor.needsUpdate = true;
  }
}
// ---------- Hiệu ứng ghép sẵn ----------
export function slash(x, z, a, { r = 3, color = INK, life = .26, flip = 0, y = .9 } = {}) {
  const m = U(take('arc'), { color, flip, seed: rand(9) }); m.position.set(x, y, z); m.rotation.y = -a; m.scale.setScalar(r);
  return run(m, life, (m, p) => U(m, { p }));
}
export function stroke(x, z, a, len, w, { color = INK, life = .5, y = .12, delay = 0 } = {}) {
  const m = U(take('stroke'), { color, flip: 0, seed: rand(9) }); m.position.set(x + Math.cos(a) * len / 2, y, z + Math.sin(a) * len / 2); m.rotation.y = -a; m.scale.set(len, 1, w);
  return run(m, life, (m, p) => U(m, { p }), delay);
}
export function shock(x, z, r, { color = PAPER, life = .4, w = .25, y = .1 } = {}) {
  const m = U(take('ring'), { color, w }); m.position.set(x, y, z);
  return run(m, life, (m, p) => { m.scale.setScalar(2 * r * (1 - (1 - p) ** 3) + .01); U(m, { w: w * (1 - p) + .01 }); });
}
export function bolt(x, z, { h = 12, w = 2.4, color = EL.loi.body, life = .28, delay = 0 } = {}) {
  const m = U(take('bolt'), { color, seed: rand(50) | 0, n: 7 }); m.position.set(x, h / 2, z); m.scale.set(w, h, 1);
  return run(m, life, (m, p) => U(m, { p }), delay);
}
export function boltLine(x, z, a, len, { w = 2, color = EL.loi.body, life = .35, y = .8 } = {}) {
  const m = U(take('boltF'), { color, seed: rand(50) | 0, n: Math.max(3, len / 1.6) }); m.position.set(x + Math.cos(a) * len / 2, y, z + Math.sin(a) * len / 2); m.rotation.y = laneY(a); m.scale.set(w, 1, len);
  return run(m, life, (m, p) => U(m, { p }));
}
export function wave(x, z, R, { h = 1.6, el = 'thuy', life = .8, style = 0 } = {}) {
  const m = U(take('crown'), { color: EL[el].in, col2: PAPER, style, n: 18 }); m.position.set(x, 0, z);
  return run(m, life, (m, p) => { const r = R * (1 - (1 - p) ** 2) + .3; m.scale.set(r, h, r); U(m, { op: Math.sin(Math.min(1, p * 1.02) * Math.PI) ** .6 + .01, n: Math.round(6 + r * 2.2) }); });
}
// Vật đâm lên khỏi sàn theo từng nguyên tố
export function erupt(x, z, r, el, n = 5) {
  if (el === 'loi') { bolt(x, z, { w: 1.4 + r }); burst(x, .5, z, { el, n: 6 }); shock(x, z, r, { color: EL.loi.body }); return; }
  if (el === 'thuy') { wave(x, z, r, { h: 1.1 + r * .4, life: .55 }); burst(x, .4, z, { shape: 'drop', el, n: 8, up: 8 }); return; }
  if (el === 'phong') { slash(x, z, rand(TAU), { r, color: PAPER, life: .4 }); slash(x, z, rand(TAU), { r, color: EL.phong.in, life: .4 }); burst(x, .4, z, { el, n: 6 }); return; }
  const k = el === 'hoa' ? 's_flame' : el === 'tho' ? 'box' : el === 'moc' ? 'cone' : 'cone';
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rand(.6), q = i ? r * rand(.35, .75) : 0, m = take(k), h = r * rand(.7, 1.2) * (i ? .8 : 1.2); m.color(i % 2 ? EL[el].in : EL[el].body);
    m.position.set(x + Math.cos(a) * q, 0, z + Math.sin(a) * q); if (k !== 's_flame') m.rotation.set(rand(-.35, .35), rand(TAU), rand(-.35, .35));
    run(m, .55, (m, p) => { const g = Math.sin(Math.min(1, p * 1.15 + .12) * Math.PI) ** .5 || .001; k === 's_flame' ? m.scale.set(h * .5, h * .6 * g, h * .4) : k === 'box' ? m.scale.set(h * .6, h * g * 1.2, h * .6) : m.scale.set(h * .6, h * 1.5 * g, h * .6); });
  }
  burst(x, .4, z, { el, n: 6 }); shock(x, z, r, { color: EL[el].body });
}
export function drop(x, z, r, el, t, cb) { // vật rơi từ trên trời
  const m = take('s_' + (el === 'tho' ? 'square' : EL[el].shape)); m.color(EL[el].body);
  return run(m, t, (m, p) => { m.position.set(x + (1 - p) * 4, 16 * (1 - p * p), z - (1 - p) * 3); m.rotation.set(p * 5, p * 4, 0); m.scale.setScalar(r); if (p >= 1) cb?.(); });
}
export function updateFx(dt) {
  G.time.value += dt; updateBits(dt);
  for (let i = live.length - 1; i >= 0; i--) { const f = live[i]; f.t += dt; if (f.t < 0) continue; f.m.visible = true; const p = Math.min(1, f.t / f.life); f.up(f.m, p); if (p >= 1) { live.splice(i, 1); give(f.m); } }
}
export function clearFx() { for (const f of live) { f.m.visible = true; give(f.m); } live.length = 0; for (const k of SH) bits[k].a.length = 0; }
// Dựng trước mọi vật liệu để không giật khi tung chiêu lần đầu
export function prewarm() { const a = Object.keys(make).map(k => { const m = take(k); m.position.set(0, -50, 0); m.frustumCulled = false; return m; }); return () => a.forEach(give); }

// ---------- Số sát thương ----------
const box2 = document.getElementById('nums'), nums = [];
export function num(x, y, z, text, cls = '') { let e = nums.find(n => n.t <= 0); if (!e) { if (nums.length > 24) return; e = { d: document.createElement('b') }; box2.append(e.d); nums.push(e); } Object.assign(e, { x: x + rand(-.6, .6), y, z, t: .8 }); e.d.textContent = text; e.d.className = cls; }
export function updateNums(dt, project) { for (const n of nums) { if (n.t <= 0) continue; n.t -= dt; const [a, b] = project(n.x, n.y + (.8 - n.t) * 2.4, n.z); n.d.style.transform = `translate(${a.toFixed(0)}px,${b.toFixed(0)}px) translate(-50%,-50%) scale(${(1 + Math.max(0, n.t - .65) * 4).toFixed(2)})`; n.d.style.opacity = n.t <= 0 ? 0 : Math.min(1, n.t * 4); } }
