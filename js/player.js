import { S, after, targets, strike, hitstop, slowmo } from './state.js';
import { EL, KIT, PLAYER, ARENA, INK, PAPER, DIFF } from './data.js';
import { TAU, rand, clamp, dist, angTo, angDiff, damp, segDist, faceY } from './util.js';
import { V, scene, makeHero, shake, inked, solid } from './render.js';
import * as fx from './fx.js';
import * as hz from './hazards.js';
import { sfx } from './audio.js';
import { I, took } from './input.js';

const forms = {};
export class Player {
  constructor(owned, form, maxHp, ui) {
    Object.assign(this, { x: 0, z: 7, r: PLAYER.r, face: -Math.PI / 2, hp: maxHp, max: maxHp, rage: 0, owned, el: form, ui, atkT: 0, combo: 0, comboT: 0, cd: 0, cdMax: 1, dashT: 0, dashCd: 0, inv: 0, shield: 0, swap: 0, nearT: 0, castT: 0, bob: 0, pop: 1, bolts: [], vortex: [], flashT: 0, speed: 0, dashHit: null });
    this.g = new V.Group();
    scene.add(this.g); this.shadow = fx.take('blob'); this.halo = fx.take('ring'); this.setForm(form, true);
    this.sh = inked(solid('square', .2, .05), EL.tho.in, 4); this.sh.visible = false; this.g.add(this.sh);
  }
  setForm(el, silent) {
    if (!silent && (this.swap > 0 || el === this.el || !this.owned.includes(el) || this.castT > 0)) return false;
    if (this.mesh) this.g.remove(this.mesh);
    this.el = el; this.mesh = forms[el] ??= makeHero(el); this.g.add(this.mesh); fx.setU(this.halo, { color: PAPER, w: .16 });
    this.pop = .2; this.swap = .35; this.combo = 0;
    if (!silent) { fx.burst(this.x, .7, this.z, { el, n: 10, speed: 5 }); sfx.ui(); S.stats.swaps++; }
    return true;
  }
  aim() { let b, m = 1e9; for (const t of targets()) { const d = dist(this, t) - t.r; if (d < m) { m = d; b = t; } } return b; }
  gain(v) { const was = this.rage; this.rage = Math.min(PLAYER.rage, this.rage + v); if (was < 100 && this.rage >= 100) { sfx.ready(); this.ui.ready(); } }
  // 0: né được, 1: trúng, 2: chặn hoặc đang bất tử
  hit(dmg, src) {
    if (S.over) return 2;
    if (this.dashT > 0 || this.graceT > 0) { if (this.nearT <= 0) { this.nearT = .9; this.gain(12); slowmo(.35, .28); sfx.near(); fx.num(this.x, 2, this.z, 'Né!', 'near'); fx.shock(this.x, this.z, 2.4, { color: PAPER }); S.stats.near++; } return 0; }
    if (this.shield > 0) { this.shield = Math.min(this.shield, .25); if (!this.parry) { this.parry = true; this.reflect(); } return 2; }
    if (this.inv > 0) return 2;
    const d = Math.max(1, Math.round(dmg * DIFF[S.diff].dmg)); this.hp = Math.max(0, this.hp - d); this.inv = .85; this.flashT = .16; this.gain(8); S.stats.hurt += d;
    if (src) { const a = angTo(src, this); this.kx = Math.cos(a) * 11; this.kz = Math.sin(a) * 11; }
    sfx.hurt(); shake(.5); hitstop(.06); fx.num(this.x, 2, this.z, d, 'bad'); fx.burst(this.x, .8, this.z, { shape: 'drop', colors: [INK, INK, '#d23a22'], n: 10 }); this.ui.hurt();
    if (this.hp <= 0) S.onLose(); return 1;
  }
  heal(v) { this.hp = Math.min(this.max, this.hp + v); sfx.heal(); fx.num(this.x, 2.2, this.z, '+' + v, 'good'); }
  reflect() { const t = this.aim(); fx.shock(this.x, this.z, 5, { color: EL.tho.in, life: .5 }); fx.burst(this.x, 1, this.z, { el: 'tho', n: 16, speed: 10 }); sfx.boom(2); hitstop(.1); shake(.5); if (t) { const a = angTo(this, t); fx.stroke(this.x, this.z, a, dist(this, t), 1.6, { color: EL.tho.body }); t.hurt(70, 'tho', { big: 1 }); this.gain(15); } }

  attack() {
    const k = KIT[this.el], i = this.combo % 3, dmg = k.hit[i], t = this.aim(), big = i === 2, el = this.el;
    if (t && dist(this, t) - t.r < k.reach + 3.5) this.face = angTo(this, t);
    this.combo++; this.comboT = .75; this.atkT = k.gap * (big ? 1.45 : 1); this.lunge = big ? .16 : .1; sfx.slash(i);
    const a = this.face, c = Math.cos(a), s = Math.sin(a), col = el === 'none' ? INK : EL[el].in;
    if (k.shot) { const n = big ? 3 : 1; for (let j = 0; j < n; j++) this.fire(k.shot, a + (j - (n - 1) / 2) * .22, big && j !== 1 ? dmg * .5 : dmg, el, k.reach); return; }
    fx.slash(this.x + c * .3, this.z + s * .3, a, { r: k.reach + (big ? .7 : 0), color: col, flip: i % 2, life: big ? .32 : .24 });
    let n = 0; const R = k.reach + (big ? .7 : 0);
    for (const t of targets()) { const d = dist(this, t) - t.r; if (d < R && (d < .8 || Math.abs(angDiff(a, angTo(this, t))) < 1.5)) { t.hurt(dmg, el, { big }); n++; } }
    if (n) { this.gain(big ? 9 : 5); hitstop(big ? .07 : .03); if (big) shake(.25); }
    if (big && n) { const q = t || this; if (el === 'hoa') fx.erupt(this.x + c * 2, this.z + s * 2, 1.4, 'hoa', 3); if (el === 'loi') fx.bolt(q.x, q.z, {}); if (el === 'thuy') fx.wave(this.x, this.z, 3, { h: .9, life: .4 }); if (el === 'tho') fx.erupt(this.x + c * 2, this.z + s * 2, 1.5, 'tho', 4); }
  }
  fire(shape, a, dmg, el, reach) { const m = fx.take('s_' + shape); m.color(EL[el].in); m.scale.setScalar(shape === 'hex' ? .3 : .6); this.bolts.push({ m, x: this.x, z: this.z, a, dmg, el, d: 0, reach, v: 23 }); }
  dash(ix, iz) {
    const a = Math.hypot(ix, iz) > .2 ? Math.atan2(iz, ix) : this.face; this.dashA = a; this.dashT = PLAYER.dashTime; this.dashCd = PLAYER.dashCd; this.atkT = 0; this.dashHit = null; this.dashV = PLAYER.dashSpeed;
    sfx.dash(); fx.stroke(this.x, this.z, a, 5, .8, { color: this.el === 'none' ? INK : EL[this.el].in, life: .4 }); S.stats.dashes++;
  }
  skill() {
    const el = this.el, t = this.aim(), a = t ? angTo(this, t) : this.face, k = KIT[el]; this.cd = this.cdMax = k.cd; this.face = a; S.stats.skills++; this.gain(4);
    if (el === 'none' || el === 'hoa') {
      const x = this.x, z = this.z; this.dashA = a; this.dashT = .3; this.dashV = 27; this.dashHit = new Set(); this.dashDmg = el === 'hoa' ? 30 : 42; sfx.dash(); sfx.slash(2); fx.stroke(x, z, a, 8.5, 2, { color: el === 'hoa' ? EL.hoa.in : INK, life: .7 });
      if (el === 'hoa') for (let i = 1; i < 6; i++) { const px = x + Math.cos(a) * i * 1.6, pz = z + Math.sin(a) * i * 1.6; for (let j = 0; j < 4; j++) after(.12 * i + j * .5, () => { fx.erupt(px, pz, 1, 'hoa', 2); strike(px, pz, 1.1, 6, 'hoa', { dot: 1 }); }); }
    } else if (el === 'thuy') { fx.wave(this.x, this.z, 6, { h: 2 }); fx.shock(this.x, this.z, 6); sfx.wave(); this.heal(14); hz.clearShots(this.x, this.z, 7); strike(this.x, this.z, 5.5, 32, el, { big: 1, push: 2, a }); this.inv = Math.max(this.inv, .5); fx.burst(this.x, .5, this.z, { el, shape: 'drop', n: 18, speed: 11 }); }
    else if (el === 'moc') { sfx.boom(2); const q = t || { x: this.x + Math.cos(a) * 5, z: this.z + Math.sin(a) * 5, r: 1 }; q.root?.(1.7); for (let i = 0; i < 4; i++) after(i * .22, () => { fx.erupt(q.x, q.z, (q.r || 1) + .7, 'moc', 6); strike(q.x, q.z, 1.2, 11, el, { dot: i > 0 }); sfx.boom(1.5); }); }
    else if (el === 'tho') { this.shield = 1.6; this.parry = false; sfx.boom(3); fx.burst(this.x, .3, this.z, { el, n: 10 }); }
    else if (el === 'loi') { const ox = this.x, oz = this.z; if (t) { const d = Math.min(dist(this, t) + t.r + 1.6, 15); this.x += Math.cos(a) * d; this.z += Math.sin(a) * d; } else { this.x += Math.cos(a) * 5; this.z += Math.sin(a) * 5; } this.bound(); this.face = a + Math.PI; this.inv = Math.max(this.inv, .45); const len = Math.hypot(this.x - ox, this.z - oz); fx.boltLine(ox, oz, a, len, { w: 2.6 }); sfx.zap(); fx.bolt(this.x, this.z); shake(.35); for (const q of targets()) if (segDist(q, ox, oz, a, len) < q.r + 1) q.hurt(44, el, { big: 1 }); }
    else if (el === 'phong') { const x = this.x + Math.cos(a) * 4, z = this.z + Math.sin(a) * 4; this.vortex.push({ x, z, a, t: 0, tick: 0, dur: 3 }); sfx.wave(); }
  }
  ult() {
    const el = this.el, t = this.aim() || { x: 0, z: 0, r: 1 }; this.rage = 0; this.castT = .95; this.inv = 2.2; S.stats.ults++;
    this.ui.cut(el); sfx.ult(); slowmo(.12, .95); S.ultCam = .95; this.face = angTo(this, t);
    const D = (d, r = 1.6, o) => strike(t.x, t.z, r, d, el, { big: 1, ...o }), at = (s, f) => after(.13 + s, f);
    if (el === 'none') for (let i = 0; i < 3; i++) at(i * .16, () => { const a = [.5, 2.4, Math.PI / 2][i]; fx.stroke(t.x - Math.cos(a) * 9, t.z - Math.sin(a) * 9, a, 18, 3.4, { color: INK, life: .9, y: 1.2 + i * .2 }); D(i === 2 ? 70 : 38); shake(.6); sfx.slash(2); sfx.boom(2); });
    if (el === 'thuy') { this.heal(15); for (let i = 0; i < 4; i++) at(i * .22, () => { fx.wave(this.x, this.z, 15, { h: 3.4 - i * .4, life: 1.1 }); sfx.wave(); D(36, 30); hz.clearShots(0, 0, 40); shake(.5); }); }
    if (el === 'hoa') for (let i = 0; i < 7; i++) at(i * .13, () => { const x = t.x + (i ? rand(-3, 3) : 0), z = t.z + (i ? rand(-3, 3) : 0); fx.drop(x, z, 1.1, 'hoa', .4, () => { fx.erupt(x, z, 2.4, 'hoa', 6); D(23); shake(.5); sfx.boom(3); }); });
    if (el === 'moc') { t.root?.(2.6); this.heal(12); for (let i = 0; i < 6; i++) at(i * .22, () => { for (let j = 0; j < 4; j++) { const a = rand(TAU); fx.erupt(t.x + Math.cos(a) * rand(1, 4), t.z + Math.sin(a) * rand(1, 4), 1.6, 'moc', 4); } fx.erupt(t.x, t.z, 2.8, 'moc', 6); D(26); shake(.4); sfx.boom(2); }); }
    if (el === 'tho') at(.05, () => fx.drop(t.x, t.z, 4, 'tho', .6, () => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fx.erupt(t.x + Math.cos(a) * 3, t.z + Math.sin(a) * 3, 1.7, 'tho', 4); } fx.shock(t.x, t.z, 10); D(165); t.root?.(2); shake(1.1); hitstop(.14); sfx.boom(5); sfx.gong(); }));
    if (el === 'loi') for (let i = 0; i < 9; i++) at(i * .1, () => { fx.bolt(t.x + rand(-1.6, 1.6), t.z + rand(-1, 1), { w: 3.6, h: 16 }); fx.shock(t.x, t.z, 3, { color: EL.loi.body }); D(18); shake(.45); sfx.zap(); });
    if (el === 'phong') for (let i = 0; i < 12; i++) at(i * .09, () => { const a = i * 2.4; fx.slash(t.x, t.z, a, { r: 4.6, color: i % 2 ? PAPER : EL.phong.in, life: .4, y: .6 + i * .12 }); D(13.5); hz.clearShots(0, 0, 40); shake(.3); sfx.slash(i % 3); });
  }
  bound() { const d = Math.hypot(this.x, this.z), m = ARENA - this.r; if (d > m) { this.x *= m / d; this.z *= m / d; } }

  update(dt) {
    for (const k of ['atkT', 'comboT', 'cd', 'dashCd', 'inv', 'shield', 'swap', 'nearT', 'castT', 'flashT', 'graceT', 'lunge']) { const v = this[k] || 0; if (v > 0) { this[k] = v - dt; if (k === 'cd' && this.cd <= 0) this.ui.cdReady(); } }
    if (this.comboT <= 0) this.combo = 0;
    I.poll(); let vx = 0, vz = 0; const free = this.castT <= 0 && !S.over;
    if (free) {
      if (took('dash') && this.dashCd <= 0) this.dash(I.x, I.z);
      else if (this.dashT <= 0) {
        if (I.q.ult && this.rage >= 100 && took('ult')) this.ult();
        else if (I.q.skill && this.cd <= 0 && took('skill')) this.skill();
        else if (this.atkT <= 0 && (I.atk || took('atk'))) this.attack();
      }
    }
    if (this.dashT > 0) {
      this.dashT -= dt; vx = Math.cos(this.dashA) * this.dashV; vz = Math.sin(this.dashA) * this.dashV; this.face = this.dashA; if (this.dashT <= 0) this.graceT = .07;
      if (this.dashHit) for (const t of targets()) if (!this.dashHit.has(t) && dist(this, t) < t.r + 1.2) { this.dashHit.add(t); t.hurt(this.dashDmg, this.el, { big: 1 }); hitstop(.07); shake(.35); this.gain(8); }
    } else if (free) {
      const k = this.atkT > 0 ? .55 : 1; vx = I.x * PLAYER.speed * k; vz = I.z * PLAYER.speed * k; if (Math.hypot(vx, vz) > .5 && this.atkT <= 0) this.face = Math.atan2(vz, vx);
      if (this.lunge > 0) { const t = this.aim(); if (!KIT[this.el].shot && t && dist(this, t) - t.r > 1) { vx += Math.cos(this.face) * 9; vz += Math.sin(this.face) * 9; } }
    }
    this.kx = damp(this.kx || 0, 0, 9, dt); this.kz = damp(this.kz || 0, 0, 9, dt);
    this.x += (vx + this.kx + (S.windX || 0)) * dt; this.z += (vz + this.kz + (S.windZ || 0)) * dt; this.speed = Math.hypot(vx, vz);
    const b = S.boss; if (b && b.hp > 0 && b.y < 1 && this.dashT <= 0) this.push(b, b.r * .8 + this.r); for (const w of S.walls) this.push(w, w.r + this.r); this.bound();
    // đạn
    this.bolts = this.bolts.filter(o => { o.x += Math.cos(o.a) * o.v * dt; o.z += Math.sin(o.a) * o.v * dt; o.d += o.v * dt; o.m.position.set(o.x, .8, o.z); o.m.rotation.set(-1.2, 0, o.d); for (const t of targets()) if (dist(o, t) < t.r + .4) { t.hurt(o.dmg, o.el, {}); this.gain(4); fx.burst(o.x, .8, o.z, { el: o.el, n: 4, size: .13 }); fx.give(o.m); return false; } if (o.d > o.reach + 2) { fx.give(o.m); return false; } return true; });
    this.vortex = this.vortex.filter(v => { v.t += dt; v.tick -= dt; v.x += Math.cos(v.a) * dt; v.z += Math.sin(v.a) * dt; if (v.tick <= 0) { v.tick = .22; fx.slash(v.x, v.z, v.t * 9, { r: 2.6, color: PAPER, life: .35, y: .3 }); fx.slash(v.x, v.z, v.t * 9 + 3, { r: 3.4, color: EL.phong.in, life: .35, y: 1.4 }); strike(v.x, v.z, 2.6, 7, 'phong', { dot: 1 }); hz.clearShots(v.x, v.z, 4.5); this.gain(1); } return v.t < v.dur; });
    this.draw(dt);
  }
  push(o, m) { const d = dist(this, o); if (d < m) { const a = d > .01 ? angTo(o, this) : 0; this.x = o.x + Math.cos(a) * m; this.z = o.z + Math.sin(a) * m; } }
  draw(dt) {
    this.pop = damp(this.pop, 1, 14, dt); this.bob += dt * (3 + this.speed * 1.4); const mv = clamp(this.speed / 8, 0, 1), d = this.dashT > 0, h = Math.abs(Math.sin(this.bob)) * .22 * mv;
    this.g.position.set(this.x, .82 + h, this.z); const m = this.mesh, yaw = clamp(angDiff(Math.PI / 2, this.face), -1.1, 1.1);
    m.rotation.set(-.42 + Math.sin(this.face) * .22 * mv, damp(m.rotation.y, -yaw * .5, 14, dt), damp(m.rotation.z, d ? 0 : -Math.cos(this.face) * .24 * mv + (this.atkT > 0 ? Math.sin(this.atkT * 22) * .3 : 0), 16, dt));
    const s = this.pop * (S.over && this.hp <= 0 ? .001 : 1), q = d ? .32 : Math.sin(this.bob * 2) * .05 * mv; m.scale.set(s * (1 + q), s * (1 - q), s); m.face.look(Math.cos(this.face), -Math.sin(this.face));
    m.flash(this.flashT > 0 ? 1 : 0); m.visible = !(this.inv > 0 && this.castT <= 0 && this.flashT <= 0 && this.inv * 14 % 2 < .7 && this.inv < .85);
    this.shadow.position.set(this.x, .02, this.z); this.shadow.scale.setScalar(1.5); this.halo.position.set(this.x, .03, this.z); this.halo.scale.setScalar(1.9 + (this.rage >= 100 ? Math.sin(S.time * 9) * .15 + .3 : 0)); fx.setU(this.halo, { color: this.rage >= 100 ? '#d23a22' : PAPER });
    this.sh.visible = this.shield > 0; if (this.shield > 0) { this.sh.position.set(Math.cos(this.face) * 1, .2, Math.sin(this.face) * 1); this.sh.rotation.y = faceY(this.face); this.sh.scale.setScalar(.95 + Math.sin(S.time * 20) * .04); }
  }
  dispose() { scene.remove(this.g); fx.give(this.shadow); fx.give(this.halo); this.bolts.forEach(o => fx.give(o.m)); this.bolts = []; }
}
