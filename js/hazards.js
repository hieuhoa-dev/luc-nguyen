// Đòn của boss: mọi đòn đều có vùng báo trước màu son trên sàn, rồi mới gây sát thương.
import { S } from './state.js';
import { ARENA, EL, PAPER } from './data.js';
import { TAU, clamp, dist, segDist, laneY, angTo, angDiff, rand } from './util.js';
import * as fx from './fx.js';
import { shake } from './render.js';
import { sfx } from './audio.js';

let list = [];
const P = () => S.player;
const hit = (dmg, h) => P().hit(dmg, h);
const add = h => { h.t = 0; list.push(h); return h; };
const tele = (kind, x, z, w, l, a) => { const m = fx.setU(fx.take('tele'), { kind, size: [w, l], p: 0, live: 0 }); m.position.set(x, .04 + list.length % 9 * .004, z); m.scale.set(w, 1, l); if (a !== undefined) m.rotation.y = laneY(a); return m; };

// kind: 0 tròn, 2 lục giác, 3 vuông
export function circle({ x, z, r = 2, delay = 1, dmg = 14, el = 'none', linger = 0, kind = 0, fall, wait = 0, quiet, follow }) {
  const m = tele(kind === 3 ? 1 : kind, x, z, r * 2, r * 2); m.visible = !wait;
  const inside = () => { const p = P(), dx = p.x - x, dz = p.z - z; return kind === 3 ? Math.max(Math.abs(dx), Math.abs(dz)) < r + .2 : Math.hypot(dx, dz) < r * (kind === 2 ? .93 : 1) + .2; };
  let hot = 0, tick = 0;
  return add({ m, up(h, dt) {
    if (wait > 0) { wait -= dt; h.t = 0; return; } m.visible = true;
    if (!hot) {
      if (follow && h.t < delay * .6) { x = P().x; z = P().z; m.position.x = x; m.position.z = z; }
      fx.setU(m, { p: h.t / delay });
      if (fall && !h.f && h.t > delay - .45) { h.f = 1; fx.drop(x, z, Math.min(r * .5, 1.2), el, .45); }
      if (h.t >= delay) { hot = 1; fx.erupt(x, z, r, el, kind ? 3 : 5); if (!quiet) { sfx.boom(r); shake(.15 + r * .06); } if (inside()) hit(dmg, { x, z }); if (!linger) return true; fx.setU(m, { live: 1 }); h.t = 0; }
    } else {
      if ((tick -= dt) <= 0) { tick = .3; if (el === 'hoa') fx.burst(x + rand(-r, r) * .6, .2, z + rand(-r, r) * .6, { el, n: 2, up: 7, speed: 1 }); if (inside()) hit(dmg * .6, { x, z, tick: 1 }); }
      if (h.t > linger) return true;
    }
  } });
}
export function lane({ x, z, a, len = 12, w = 2, delay = .8, dmg = 15, el = 'none', silent, wait = 0 }) {
  const m = tele(1, x + Math.cos(a) * len / 2, z + Math.sin(a) * len / 2, w, len, a); m.visible = !wait;
  return add({ m, up(h, dt) {
    if (wait > 0) { wait -= dt; h.t = 0; return; } m.visible = true;
    fx.setU(m, { p: h.t / delay });
    if (h.t >= delay) {
      if (silent) return true;
      if (el === 'loi') { fx.boltLine(x, z, a, len, { w: w * 1.7 }); sfx.zap(); }
      else if (el === 'phong') { fx.stroke(x, z, a, len, w * 1.5, { color: PAPER, y: .8 }); sfx.slash(1); }
      else { const n = Math.ceil(len / (w * 1.1)); for (let i = 0; i < n; i++) fx.erupt(x + Math.cos(a) * len * (i + .5) / n, z + Math.sin(a) * len * (i + .5) / n, w * .6, el, 2); sfx.boom(2); }
      shake(.25); if (segDist(P(), x, z, a, len) < w / 2 + .25) hit(dmg, { x, z }); return true;
    }
  } });
}
export function ring({ x, z, speed = 8, dmg = 14, el = 'thuy', from = 1.5, max = 24, h: ht = 1.5 }) {
  const m = fx.setU(fx.take('crown'), { color: EL[el].in, col2: el === 'hoa' ? EL.hoa.body : PAPER, style: el === 'hoa' ? 1 : 0, op: 1 }); m.position.set(x, 0, z);
  let done; sfx.wave();
  return add({ m, up(h) {
    const r = from + h.t * speed; m.scale.set(r, ht * clamp(h.t * 5, .1, 1), r); fx.setU(m, { n: Math.round(8 + r * 2.4), op: clamp((max - r) / 3, .05, 1) });
    if (!done && Math.abs(Math.hypot(P().x - x, P().z - z) - r) < .5) { if (hit(dmg, { x, z }) !== 0) done = 1; }
    return r > max;
  } });
}
export function shot({ x, z, a, speed = 9, r = .45, dmg = 10, el = 'none', life = 4, turn = 0, back = 0, accel = 0, size = r * 1.25 }) {
  const m = fx.take('s_' + EL[el].shape); m.color(el === S.boss?.el ? EL[el].body : EL[el].in); m.scale.setScalar(size);
  const o = { x, z };
  return add({ m, shot: 1, o, up(h, dt) {
    if (turn) a += clamp(angDiff(a, angTo(o, P())), -turn * dt, turn * dt);
    let v = speed + accel * h.t; if (back) v = speed * (1 - h.t / back) * 1.6;
    o.x += Math.cos(a) * v * dt; o.z += Math.sin(a) * v * dt; m.position.set(o.x, .85, o.z); m.rotation.set(-1.1, 0, h.t * 9);
    for (const w of S.walls) if (dist(o, w) < w.r + r * .5) return pop(o, el);
    if (Math.hypot(o.x - P().x, o.z - P().z) < r + P().r * .7) { const q = hit(dmg, o); if (q === 1 && !back) return pop(o, el); }
    return h.t > (back ? back * 2 : life) || Math.hypot(o.x, o.z) > ARENA + 5;
  } });
}
const pop = (o, el) => { fx.burst(o.x, .8, o.z, { el, n: 5, size: .14 }); return true; };
// Cánh quét quanh một tâm chuyển động được
export function sweep({ o, arms = 3, len = 13, w = 1.1, omega = .7, delay = 1.1, dur = 4.5, dmg = 13, el = 'hoa', a0 = rand(TAU), from = 1.6 }) {
  const ms = [], ws = []; for (let i = 0; i < arms; i++) { ms.push(tele(1, 0, 0, w, len)); if (dmg) ws.push(fx.setU(fx.take('wall'), { color: EL[el].in, col2: EL[el].body, n: len * .9, style: 1, op: 0.01 })); }
  return add({ ms: [...ms, ...ws], up(h, dt) {
    const on = h.t > delay; if (on) a0 += omega * dt * clamp((h.t - delay) * 2, 0, 1);
    for (let i = 0; i < arms; i++) {
      const a = a0 + i / arms * TAU, x = o.x + Math.cos(a) * from, z = o.z + Math.sin(a) * from;
      ms[i].position.set(x + Math.cos(a) * len / 2, .05 + i * .004, z + Math.sin(a) * len / 2); ms[i].rotation.y = laneY(a); fx.setU(ms[i], { p: h.t / delay, live: on ? 1 : 0 });
      ws[i].position.set(x, 0, z); ws[i].rotation.y = -a; ws[i].scale.set(len, 1.7, 1); fx.setU(ws[i], { op: on ? 1 : .02 });
      if (on && segDist(P(), x, z, a, len) < w / 2 + .12) hit(dmg, { x: P().x - Math.sin(a) * -.1, z: P().z });
    }
    return h.t > delay + dur;
  } });
}
export const clearShots = (x, z, r) => { let n = 0; for (const h of list) if (h.shot && Math.hypot(h.o.x - x, h.o.z - z) < r) { h.dead = 1; pop(h.o, 'none'); n++; } return n; };
const drop = h => { if (h.m) { h.m.visible = true; fx.give(h.m); } h.ms?.forEach(fx.give); };
export function updateHazards(dt) { for (const h of [...list]) { h.t += dt; if (h.dead || h.up(h, dt) === true) h.dead = 1; } list = list.filter(h => h.dead ? drop(h) : true); }
export function clearHazards() { list.forEach(drop); list = []; }
export const threats = () => list; // dùng cho bot kiểm thử

// Tường đá
export function addWall(x, z, r = 1.15) {
  const m = fx.take('box'); m.color(EL.tho.in); m.position.set(x, 0, z); m.rotation.y = rand(-.3, .3);
  const w = { x, z, r, m, t: 0 }; S.walls.push(w); fx.erupt(x, z, r, 'tho', 3); return w;
}
export function breakWall(w) { S.walls = S.walls.filter(q => q !== w); fx.give(w.m); fx.burst(w.x, 1.2, w.z, { el: 'tho', n: 16, speed: 10, up: 9, size: .3 }); sfx.boom(4); }
export function updateWalls(dt) { for (const w of S.walls) { w.t += dt; const h = 2.6 * Math.min(1, w.t * 5); w.m.scale.set(w.r * 1.75, h, w.r * 1.75); w.m.position.y = h / 2; } }
export function clearWalls() { S.walls.forEach(w => fx.give(w.m)); S.walls = []; }
