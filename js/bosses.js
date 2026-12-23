// Mỗi đòn là một generator: yield số giây để chờ, yield 0 để chờ khung hình kế.
import { S, targets, hitstop } from './state.js';
import { BOSS, EL, DIFF, ARENA, INK, PAPER, ORDER, mult } from './data.js';
import { TAU, rand, pick, clamp, dist, angTo, angDiff, damp, ease } from './util.js';
import { V, scene, makeBoss, shake } from './render.js';
import * as fx from './fx.js';
import * as hz from './hazards.js';
import { sfx, setHeat } from './audio.js';

const P = () => S.player, wide = (x, z, m = ARENA - 1.5) => { const d = Math.hypot(x, z); return d > m ? [x * m / d, z * m / d] : [x, z]; };
class Body {
  root(t) { if ((this.rootImm || 0) <= 0) { this.rooted = t; this.rootImm = t + 5; } }
  step(dt) {
    this.dt = dt; if (this.rootImm > 0) this.rootImm -= dt; if (this.rooted > 0) { this.rooted -= dt; return; } if (this.stun > 0) { this.stun -= dt; if (this.stun <= 0) this.unstun?.(); return; }
    this.w -= dt; let n = 0; while (this.w <= 0 && n++ < 20) { const r = this.gen.next(); if (r.done) { this.gen = this.next(); this.w = 0; } else if (r.value === 0) { this.w = 0; return; } else this.w += r.value; }
  }
  *glide(x, z, t) { [x, z] = wide(x, z, ARENA - this.r); const a = this.x, b = this.z; for (let e = 0; e < t;) { e += this.dt; const k = ease(Math.min(1, e / t)); this.x = a + (x - a) * k; this.z = b + (z - b) * k; yield 0; } }
  *hop(x, z, t = .7, h = 5) { [x, z] = wide(x, z, ARENA - this.r); this.sq = -.35; yield .22; this.sq = .25; const a = this.x, b = this.z; for (let e = 0; e < t;) { e += this.dt; const k = Math.min(1, e / t); this.x = a + (x - a) * k; this.z = b + (z - b) * k; this.y = Math.sin(k * Math.PI) * h; yield 0; } this.y = 0; this.sq = -.45; }
  // Lao thẳng; trả về 'wall' nếu húc tường đá, 'edge' nếu chạm mép sân
  *charge(a, len, v, dmg) {
    this.touch = dmg; this.spinV = 14; let go = 0, res = '';
    while (go < len) { const s = v * this.dt; this.x += Math.cos(a) * s; this.z += Math.sin(a) * s; go += s; if (Math.random() < .5) fx.burst(this.x, .3, this.z, { el: this.el, n: 1, speed: 3 });
      const w = S.walls.find(w => dist(w, this) < w.r + this.r * .8); if (w) { hz.breakWall(w); res = 'wall'; break; }
      if (Math.hypot(this.x, this.z) > ARENA - this.r) { [this.x, this.z] = wide(this.x, this.z, ARENA - this.r); res = 'edge'; break; } yield 0; }
    this.touch = 0; this.spinV = 0; return res;
  }
  touching() { if (this.touch && this.y < 1.2 && dist(this, P()) < this.r + P().r) P().hit(this.touch, this); }
}

// ---------- Bộ đòn ----------
const A = {
  *roll(b) { for (let i = 0; i < b.phase; i++) { const a = angTo(b, P()); hz.lane({ x: b.x, z: b.z, a, len: 24, w: b.r * 2, delay: .85, silent: 1 }); b.spinV = 8; yield .85; sfx.dash(); const r = yield* b.charge(a, 24, 21, 16); if (r) { shake(.5); sfx.boom(3); fx.erupt(b.x, b.z, 1.8, b.el); } yield .35; } b.dizzy(b.phase > 1 ? 1.1 : 1.5); yield .1; },
  *tide(b) { for (let i = 0; i < 1 + b.phase; i++) { yield* b.hop(i ? b.x : P().x * .4, i ? b.z : P().z * .4, .6, 4); sfx.boom(3); shake(.4); hz.ring({ x: b.x, z: b.z, el: b.el, speed: 8 + b.phase, dmg: 13 }); yield .45; } yield .8; },
  *rain(b) { for (let i = 0; i < 4 + b.phase * 2; i++) { const [x, z] = i % 2 ? wide(P().x + rand(-5, 5), P().z + rand(-5, 5)) : [P().x, P().z]; hz.circle({ x, z, r: 2.1, delay: 1, dmg: 12, el: b.el, fall: 1 }); yield .3; } yield .7; },
  *spray(b) { yield* b.glide(0, 0, .8); const o = rand(TAU); for (let k = 0; k < 4; k++) { const n = 12; for (let i = 0; i < n; i++) hz.shot({ x: b.x, z: b.z, a: o + i / n * TAU + k * .13, speed: 6.5, el: b.el, dmg: 9 }); sfx.slash(0); b.sq = -.2; yield .55; } yield .6; },

  *sweep(b) { yield* b.glide(0, 0, .9); b.spinV = b.phase > 1 ? 2.4 : 1.6; const d = pick([-1, 1]), n = b.phase > 1 ? 4 : 3; hz.sweep({ o: b, arms: n, omega: d * (b.phase > 1 ? .72 : .62), el: b.el, dur: 4.6, dmg: 13 }); yield 1.4; for (let i = 0; i < 4; i++) { hz.circle({ x: P().x, z: P().z, r: 1.5, delay: 1.1, dmg: 9, el: b.el, fall: 1 }); yield 1; } b.spinV = 0; yield .7; },
  *embers(b) { b.sq = .3; for (let i = 0; i < 5 + b.phase * 2; i++) { const a = rand(TAU), q = rand(2, 11); hz.circle({ x: i % 3 ? Math.cos(a) * q : P().x, z: i % 3 ? Math.sin(a) * q : P().z, r: 1.9, delay: 1.05, dmg: 11, el: b.el, linger: 3.2, fall: 1 }); yield .22; } yield 1.1; },
  *fan(b) { for (let k = 0; k < 2 + b.phase; k++) { const a = angTo(b, P()); b.sq = -.25; for (let i = -2; i <= 2; i++) hz.shot({ x: b.x, z: b.z, a: a + i * .26 + (k % 2 ? .13 : 0), speed: 9.5, el: b.el, dmg: 9 }); sfx.slash(1); yield .5; } yield .5; },
  *starfall(b) { const [x, z] = wide(P().x, P().z); hz.circle({ x, z, r: 3.1, delay: 1.1, dmg: 16, el: b.el }); yield .2; yield* b.hop(x, z, .68, 7); const o = -Math.PI / 2; for (let i = 0; i < 5; i++) hz.lane({ x: b.x, z: b.z, a: o + i / 5 * TAU, len: 13, w: 1.7, delay: .75, dmg: 13, el: b.el }); yield 1.1; if (b.phase > 1) { for (let i = 0; i < 5; i++) hz.lane({ x: b.x, z: b.z, a: o + (i + .5) / 5 * TAU, len: 13, w: 1.7, delay: .75, dmg: 13, el: b.el }); yield 1; } yield .5; },

  *comb(b) { const s = 2.35, cells = []; for (let q = -4; q <= 4; q++) for (let r = -4; r <= 4; r++) { const x = s * 1.5 * q * 1.02, z = s * 1.732 * (r + q / 2) * 1.02; if (Math.hypot(x, z) < ARENA - .5) cells.push([x, z, ((q - r) % 3 + 3) % 3]); } const o = Math.random() * 3 | 0; for (let k = 0; k < 1 + b.phase; k++) { let first = 1; for (const [x, z, c] of cells) if ((c + o + k) % 3) { hz.circle({ x, z, r: s, kind: 2, delay: 1.25, dmg: 14, el: b.el, quiet: !first }); first = 0; } yield 1.5; } yield .5; },
  *creep(b) { b.sq = -.2; for (let i = 0; i < 6 + b.phase * 2; i++) { hz.circle({ x: P().x, z: P().z, r: 1.7, delay: .75, dmg: 12, el: b.el }); yield .36; } yield .6; },
  *buds(b) { const k = S.minions.filter(m => m.bud).length; for (let i = k; i < 1 + b.phase; i++) { const a = rand(TAU), m = new Minion({ el: 'moc', x: Math.cos(a) * 8, z: Math.sin(a) * 8, r: .8, hp: 34, bud: 1, life: 7.5 }); fx.erupt(m.x, m.z, 1.2, 'moc'); yield .3; } yield .3; },
  *pollen(b) { const o = rand(TAU), d = pick([-1, 1]); for (let i = 0; i < 20 + b.phase * 6; i++) { for (let j = 0; j < 1 + b.phase; j++) hz.shot({ x: b.x, z: b.z, a: o + d * i * .37 + j / (1 + b.phase) * TAU, speed: 6, el: b.el, dmg: 8 }); yield .1; } yield .7; },

  *walls(b) { for (let i = S.walls.length; i < 2 + b.phase; i++) { const a = rand(TAU), q = rand(5, 9.5), x = Math.cos(a) * q, z = Math.sin(a) * q; hz.circle({ x, z, r: 1.5, delay: .9, dmg: 10, el: 'tho' }); b.later(.92, () => hz.addWall(x, z)); yield .18; } yield 1.1; },
  *ram(b) { if (S.walls.length < 1) yield* A.walls(b); for (let i = 0; i < b.phase; i++) { let a = angTo(b, P()); hz.lane({ x: b.x, z: b.z, a, len: 22, w: b.r * 2, delay: 1.05, silent: 1 }); b.sq = -.3; yield 1.05; sfx.dash(); const r = yield* b.charge(a, 22, 19, 18); shake(.6); sfx.boom(4); if (r === 'wall') { b.crack(); yield .1; return; } yield .5; } yield .5; },
  *stomp(b) { for (let i = 0; i < 2 + b.phase; i++) { const a = angTo(b, P()), d = Math.min(6.5, dist(b, P())), [x, z] = wide(b.x + Math.cos(a) * d, b.z + Math.sin(a) * d, ARENA - b.r); hz.circle({ x, z, r: 2.5, kind: 3, delay: .85, dmg: 15, el: b.el }); yield .05; b.flip = 1; yield* b.hop(x, z, .55, 3.6); if (b.phase > 1 || i === 2) hz.ring({ x: b.x, z: b.z, el: 'tho', speed: 8, dmg: 11, from: 2.6, h: 1.1 }); yield .4; } yield .8; },
  *quake(b) { const s = 2.3; for (let k = 0; k < 1 + b.phase; k++) { let first = 1; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if ((i + j + k & 1) && Math.hypot(i, j) * s * 1.75 < ARENA) { hz.circle({ x: i * s * 1.75, z: j * s * 1.75, r: s * .84, kind: 3, delay: 1.15, dmg: 14, el: b.el, quiet: !first }); first = 0; } yield 1.4; } yield .4; },

  *zigzag(b) { const n = 3 + b.phase; let a = angTo(b, P()); for (let i = 0; i < n; i++) { a = angTo(b, P()) + (i < n - 1 ? (i % 2 ? .55 : -.55) : 0); const len = Math.min(11, dist(b, P()) + 4); hz.lane({ x: b.x, z: b.z, a, len, w: 1.9, delay: .48, dmg: 13, el: b.el }); yield .5; const [x, z] = wide(b.x + Math.cos(a) * len, b.z + Math.sin(a) * len, ARENA - b.r); b.x = x; b.z = z; b.sq = .4; yield .16; } b.dizzy(1.2); yield .1; },
  *trine(b) { for (let k = 0; k < b.phase; k++) { const o = rand(TAU), R = 7, c = wide(P().x, P().z, 6), v = [0, 1, 2].map(i => [c[0] + Math.cos(o + i / 3 * TAU) * R, c[1] + Math.sin(o + i / 3 * TAU) * R]); for (let i = 0; i < 3; i++) { const [x, z] = v[i], [x2, z2] = v[(i + 1) % 3]; hz.circle({ x, z, r: 1.4, delay: .7, dmg: 11, el: b.el, quiet: i }); hz.lane({ x, z, a: Math.atan2(z2 - z, x2 - x), len: Math.hypot(x2 - x, z2 - z), w: 1.5, delay: .95, dmg: 13, el: b.el }); } yield .75; hz.circle({ x: c[0], z: c[1], r: 3.1, delay: 1, dmg: 15, el: b.el }); yield 1.25; } yield .4; },
  *smite(b) { for (let i = 0; i < 7 + b.phase * 2; i++) { hz.circle({ x: P().x, z: P().z, r: 1.5, delay: .6, dmg: 11, el: b.el, quiet: 1 }); yield .27; } yield .7; },
  *split(b) { if (S.minions.length < 2) for (const s of [-1, 1]) { const a = angTo(b, P()) + s * 1.6, [x, z] = wide(b.x + Math.cos(a) * 5, b.z + Math.sin(a) * 5); new Minion({ el: b.form, x, z, r: 1, hp: 42, life: 11, ai: 'dart' }); fx.erupt(x, z, 1.2, b.el); } yield .8; yield* A.zigzag(b); },

  *moons(b) { for (let k = 0; k < 1 + b.phase; k++) { const a = angTo(b, P()); for (let i = -1; i <= 1; i++) hz.shot({ x: b.x, z: b.z, a: a + i * .5, speed: 13, r: .8, size: .85, back: 1.15, el: b.el, dmg: 13 }); sfx.slash(1); b.spinV = 12; yield .75; } b.spinV = 0; yield 1.2; },
  *vortex(b) { yield* b.glide(0, 0, .8); b.spinV = 10; hz.circle({ x: 0, z: 0, r: 3.4, delay: 1, dmg: 14, el: b.el }); const o = rand(TAU), t0 = 4.2; let e = 0, k = 0, s = 0; while (e < t0) { e += b.dt; const a = angTo(P(), b), f = 3.6 + b.phase * .5; S.windX = Math.cos(a) * f; S.windZ = Math.sin(a) * f; if ((k -= b.dt) <= 0) { k = .34; s++; for (let j = 0; j < 2; j++) hz.shot({ x: b.x, z: b.z, a: o + s * .42 + j * Math.PI, speed: 7, el: b.el, dmg: 9 }); fx.slash(0, 0, s * 2, { r: 3 + s % 4 * 2, color: PAPER, life: .5, y: .2 }); } yield 0; } S.windX = S.windZ = 0; b.spinV = 0; yield .8; },
  *cuts(b) { for (let i = 0; i < 2 + b.phase; i++) { const o = rand(TAU), q = 9, x0 = P().x + Math.cos(o) * q, z0 = P().z + Math.sin(o) * q, [x, z] = wide(x0, z0, ARENA - b.r); fx.burst(b.x, 1, b.z, { el: b.el, n: 10 }); b.x = x; b.z = z; b.sq = .5; const a = angTo(b, P()); hz.lane({ x, z, a, len: 20, w: 2.6, delay: .72, dmg: 15, el: b.el }); yield .74; const [x2, z2] = wide(x + Math.cos(a) * 15, z + Math.sin(a) * 15, ARENA - b.r); b.x = x2; b.z = z2; yield .22; } b.dizzy(1.1); yield .1; },
  *mirage(b) { if (S.minions.length < 2) for (let i = 0; i < 2; i++) { const a = rand(TAU); const m = new Minion({ el: b.form, x: Math.cos(a) * 8, z: Math.sin(a) * 8, r: 1.1, hp: 42, life: 11, ai: 'throw' }); fx.erupt(m.x, m.z, 1.4, b.el); } yield .6; yield* A.moons(b); },
};
const SETS = {
  thuy: [['roll', 'tide', 'rain'], ['roll', 'tide', 'rain', 'spray']],
  hoa: [['embers', 'fan', 'starfall', 'sweep'], ['starfall', 'sweep', 'fan', 'embers']],
  moc: [['creep', 'comb', 'buds', 'pollen'], ['comb', 'buds', 'pollen', 'creep']],
  tho: [['ram', 'stomp', 'ram', 'quake'], ['ram', 'stomp', 'quake', 'ram']],
  loi: [['zigzag', 'smite', 'trine'], ['split', 'trine', 'smite', 'zigzag']],
  phong: [['moons', 'cuts', 'vortex'], ['mirage', 'cuts', 'vortex', 'moons']],
};
const VSET = { thuy: ['tide', 'roll', 'spray'], hoa: ['starfall', 'sweep'], moc: ['comb', 'pollen'], tho: ['stomp', 'quake'], loi: ['zigzag', 'trine'], phong: ['cuts', 'moons'] };
export const TIPS = {
  thuy: 'Triều Mẫu lăn vào mép sân sẽ choáng. Đó là lúc đánh.',
  hoa: 'Dùng Thủy để gây thêm sát thương. Đi theo chiều xoay của cánh lửa.',
  moc: 'Đánh vỡ nụ xanh trước khi nó nở, nếu không Rễ Già sẽ hồi máu.',
  tho: 'Giáp rất cứng. Đứng sau tường đá để Trấn Sơn húc vào và vỡ giáp.',
  loi: 'Nó luôn đánh theo tam giác. Tìm khoảng hở giữa các cạnh.',
  phong: 'Lưỡi trăng bay đi rồi quay lại. Lướt ngược gió khi bị hút.',
  void: 'Điểm Không đổi hệ liên tục. Nhìn hình nó đang mang và đổi sang hệ khắc.',
};

const meshes = {}, mesh = (el, r, form) => meshes[el + r + form] ??= makeBoss(el, r, form);
export class Boss extends Body {
  constructor(id, ui) {
    super(); const d = BOSS[id]; Object.assign(this, { id, ui, el: id === 'void' ? 'thuy' : id, form: id === 'void' ? 'thuy' : id, r: d.r, hp: Math.round(d.hp * DIFF[S.diff].hp), x: 0, z: -4, y: 0, w: 1.2, phase: 1, sq: 0, qs: 0, spinV: 0, armor: id === 'tho' ? .3 : 1, stun: 0, bag: [], n: 0, tl: [], flashT: 0, inv: 0, yaw: 0 });
    this.max = this.hp; this.shadow = fx.take('blob'); this.setMesh(); this.gen = (function* () { yield .1; })();
  }
  setMesh() { if (this.m) scene.remove(this.m); this.m = mesh(this.id, this.r, this.form); scene.add(this.m); this.m.spin.rotation.z = 0; this.m.calm(false); }
  later(t, f) { this.tl.push({ t, f }); }
  dizzy(t) { this.stun = t; this.star = 1; }
  crack() { this.armor = 1; this.stun = 4.6; this.cracked = 1; this.ui.toast('Vỡ giáp! Đánh dồn dập đi!'); fx.burst(this.x, 2, this.z, { el: 'tho', n: 26, speed: 12, up: 11, size: .34 }); fx.shock(this.x, this.z, 7); sfx.gong(); hitstop(.12); }
  unstun() { this.star = 0; if (this.cracked) { this.cracked = 0; this.armor = .3; fx.shock(this.x, this.z, 3, { color: EL.tho.body }); sfx.boom(2); } }
  hurt(dmg, el, o = {}) {
    if (this.hp <= 0) return; if (this.inv > 0) { fx.num(this.x, 3, this.z, 'Miễn nhiễm', 'weak'); return; }
    const k = mult(el, this.el), v = Math.max(1, Math.round(dmg * k * this.armor * (this.stun > 0 && !this.cracked ? 1.2 : 1) * rand(.93, 1.07)));
    this.hp = Math.max(0, this.hp - v); this.flashT = .09; S.stats.dmg += v; if (!o.dot) sfx.hit(o.big);
    fx.num(this.x, 3 + this.y, this.z, v, (k > 1 ? 'crit' : k < 1 || this.armor < 1 ? 'weak' : '') + (o.big ? ' big' : ''));
    if (!o.dot) fx.burst(this.x, 1.6 + this.y, this.z, { el: this.el, n: o.big ? 9 : 4, ang: angTo(P(), this), spread: 1.6, speed: o.big ? 11 : 7 });
    if (o.push && !this.touch) [this.x, this.z] = wide(this.x + Math.cos(o.a) * o.push, this.z + Math.sin(o.a) * o.push, ARENA - this.r);
    if (this.hp <= 0) S.onWin(); else if (this.phase === 1 && this.hp < this.max / 2) this.rage();
  }
  rage() { this.phase = 2; this.inv = 2; this.stun = this.rooted = this.touch = this.spinV = this.y = 0; this.unstun(); this.tl = []; S.windX = S.windZ = 0; hz.clearHazards(); setHeat(1); this.bag = []; this.ui.phase(this); const b = this; this.w = 0; this.gen = (function* () { b.sq = .5; sfx.gong(); shake(.9); fx.shock(b.x, b.z, 12, { color: INK, life: .7 }); fx.wave(b.x, b.z, 5, { el: b.form, style: b.el === 'hoa' ? 1 : 0 }); yield 1.5; if (b.id === 'void') b.morph(); hz.ring({ x: b.x, z: b.z, el: b.el, speed: 9, dmg: 12 }); yield .9; })(); }
  morph() { const i = pick(ORDER.filter(e => e !== this.form && mult(e, this.form) !== 1.5)); this.form = this.el = i; this.setMesh(); this.qs = .6; this.sq = .4; fx.burst(this.x, 2, this.z, { el: i, n: 20, speed: 10 }); fx.shock(this.x, this.z, 5, { color: EL[i].in }); sfx.gong(); this.ui.morph(i); }
  next() {
    const v = this.id === 'void'; if (v && this.n && this.n % 2 === 0 && this.last !== this.n) { this.last = this.n; this.morph(); this.bag = []; }
    if (!this.bag.length) this.bag = v ? [...VSET[this.form]].sort(() => rand() - .5) : [...SETS[this.id][this.phase - 1]];
    const k = this.bag.shift(), b = this; this.n++; this.move = k;
    return (function* () { yield b.phase > 1 ? .45 : .75; if (!['sweep', 'vortex', 'spray'].includes(k) && dist(b, P()) > 9) { const a = angTo(b, P()); yield* b.glide(b.x + Math.cos(a) * 4, b.z + Math.sin(a) * 4, .55); } yield* A[k](b); })();
  }
  update(dt) {
    this.dt = dt; if (this.inv > 0) this.inv -= dt; if (this.flashT > 0) this.flashT -= dt; const due = this.tl.filter(t => (t.t -= dt) <= 0); this.tl = this.tl.filter(t => t.t > 0); due.forEach(t => t.f());
    if (!S.over && !S.hold) { this.step(dt); this.touching(); } this.draw(dt);
  }
  draw(dt) {
    const m = this.m, t = S.time; this.sq = damp(this.sq, 0, 7, dt); this.qs = damp(this.qs, this.sq, 22, dt);
    this.yaw = damp(this.yaw, -clamp(angDiff(Math.PI / 2, angTo(this, P())), -1, 1) * .45, 5, dt); const st = this.stun > 0, sp = this.spinV * dt;
    m.position.set(this.x, this.y + this.r * 1.08 + (st ? -.15 : Math.sin(t * 2.2) * .12), this.z); m.rotation.set(-.46 + (st ? .3 : 0), this.yaw, st ? Math.sin(t * 9) * .13 : 0);
    if (this.spinV) m.spin.rotation.z -= sp; else m.spin.rotation.z = damp(m.spin.rotation.z % TAU, 0, 6, dt);
    if (this.flip) { this.fz = (this.fz || 0) + dt * 2.4; m.spin.rotation.z = ease(Math.min(1, this.fz)) * Math.PI / 2; if (this.fz >= 1) { this.flip = 0; this.fz = 0; m.spin.rotation.z = 0; } }
    const q = this.qs + (this.dead ? 0 : Math.sin(t * 2.2) * .02); m.scale.set(1 - q * .6, 1 + q, 1); m.orbit(t * (this.phase > 1 ? 1.7 : 1), st ? 1.15 : 1.45); m.flash(this.flashT > 0 ? .4 : this.inv > 0 && t * 10 % 2 < 1 ? .5 : 0);
    const a = angTo(this, P()); m.face.look(Math.cos(a), -Math.sin(a)); this.shadow.position.set(this.x, .022, this.z); this.shadow.scale.setScalar(this.r * 2.5 / (1 + this.y * .15));
    if (st && t % .3 < dt) fx.burst(this.x, this.r * 2.4, this.z, { shape: 'star', n: 1, speed: 3, up: 3, colors: ['#f7d23c'] });
    if (this.rooted > 0 && t % .25 < dt) fx.burst(this.x, .3, this.z, { el: 'moc', n: 2, speed: 4 });
  }
  dispose() { scene.remove(this.m); fx.give(this.shadow); S.windX = S.windZ = 0; }
}
export class Minion extends Body {
  constructor(o) {
    super(); Object.assign(this, { y: 0, w: .8, stun: 0, t: 0, phase: 1, sq: 0, spinV: 0, qs: 0 }, o); this.form = this.el; this.hp = Math.round(o.hp * DIFF[S.diff].hp); this.max = this.hp;
    this.m = fx.take('s_' + EL[this.el].shape); this.m.color(EL[this.el].body); this.shadow = fx.take('blob'); S.minions.push(this); this.gen = this.next();
  }
  next() { const b = this; if (this.bud) return (function* () { while (1) yield 1; })(); return (function* () { yield rand(.5, 1.2); const a = angTo(b, P()); if (b.ai === 'dart') { hz.lane({ x: b.x, z: b.z, a, len: 9, w: 1.4, delay: .8, silent: 1 }); yield .8; yield* b.charge(a, 9, 18, 9); } else { hz.shot({ x: b.x, z: b.z, a, speed: 11, r: .6, back: 1, el: b.el, dmg: 9 }); yield 1.4; } })(); }
  hurt(dmg, el, o = {}) { const v = Math.max(1, Math.round(dmg * mult(el, this.el))); this.hp -= v; this.fl = .08; fx.num(this.x, 2, this.z, v); if (!o.dot) sfx.hit(); if (this.hp <= 0) this.die(); }
  die() { if (this.gone) return; this.gone = 1; fx.burst(this.x, 1, this.z, { el: this.el, n: 14, speed: 9 }); sfx.boom(1.5); P().gain(this.bud ? 14 : 8); this.dispose(); }
  update(dt) {
    this.t += dt; if (this.fl > 0) this.fl -= dt; if (!S.over) { this.step(dt); this.touching(); }
    if (this.t > this.life && !this.gone) { if (this.bud && S.boss.hp > 0) { const h = Math.round(S.boss.max * .07); S.boss.hp = Math.min(S.boss.max, S.boss.hp + h); fx.num(S.boss.x, 4, S.boss.z, '+' + h, 'good'); fx.erupt(this.x, this.z, 2, 'moc'); sfx.heal(); S.boss.ui.toast('Nụ đã nở, Rễ Già hồi máu!'); } this.dispose(); return; }
    const g = this.bud ? .55 + .45 * this.t / this.life : 1, p = this.bud && this.life - this.t < 2 ? Math.sin(this.t * 18) * .08 : 0; this.m.position.set(this.x, this.r * 1.1, this.z); this.m.rotation.set(-.5, 0, this.bud ? this.t : this.touch ? this.t * 14 : Math.sin(this.t * 3) * .2); this.m.scale.setScalar(this.r * (g + p) * Math.min(1, this.t * 5) + .001); this.m.flash(this.fl > 0 ? 1 : 0);
    this.shadow.position.set(this.x, .02, this.z); this.shadow.scale.setScalar(this.r * 2.4);
  }
  dispose() { this.gone = 1; fx.give(this.m); fx.give(this.shadow); S.minions = S.minions.filter(m => m !== this); }
}
