// Vòng lặp, tiến trình cốt truyện, lưu game và đạo diễn góc máy.
import { S, runTasks, clearTasks, slowmo } from './state.js';
import { EL, ORDER, FORMS, BOSS, STORY, PROLOGUE, ENDINGS, PLAYER, PAPER, INK, BEATS } from './data.js';
import { lerp, dist, TAU, clamp } from './util.js';
import * as R from './render.js';
import * as fx from './fx.js';
import * as hz from './hazards.js';
import * as au from './audio.js';
import * as ui from './ui.js';
import { I, initInput, press } from './input.js';
import { Player } from './player.js';
import { Boss, TIPS } from './bosses.js';

const KEY = 'luc-nguyen-1', $ = ui.$;
const fresh = () => ({ done: [], diff: 'ke', sound: true, shake: !matchMedia('(prefers-reduced-motion:reduce)').matches, ends: [], intro: false, form: 'none' });
let save = fresh(), state = 'load', paused = false, cur = 'thuy', kill = 0, hints = null, titleG = null;
const load = d => { let s = d; try { s ||= JSON.parse(localStorage.getItem(KEY)); } catch {} if (s?.done) { save = { ...fresh(), ...s }; save.done = save.done.filter(e => BOSS[e]); if (!FORMS.includes(save.form)) save.form = 'none'; } };
const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch {} };
const wait = s => new Promise(r => setTimeout(r, s * 1000));
const owned = () => ['none', ...ORDER.filter(e => save.done.includes(e))];
const apply = () => { au.setSound(save.sound); R.setShake(save.shake); S.diff = save.diff; };

function clean() {
  clearTasks(); hz.clearHazards(); hz.clearWalls(); [...S.minions].forEach(m => m.dispose()); S.player?.dispose(); S.boss?.dispose(); fx.clearFx();
  S.player = S.boss = null; S.over = S.hold = false; S.slowT = S.stop = S.ultCam = kill = 0; hints = null; $('hud').hidden = true; ui.card(); ui.untoast(); if (titleG) { R.scene.remove(titleG); titleG = null; } $('cut').hidden = true; I.reset();
}
// ---------- Màn hình ngoài trận ----------
function titleScene() {
  clean(); state = 'title'; R.setArena('none'); titleG = new R.V.Group(); R.scene.add(titleG); titleG.b = [];
  ORDER.forEach((e, i) => { const m = R.makeBoss(e, 1.7), a = Math.PI + (i + .5) / 6 * Math.PI; m.position.set(Math.cos(a) * 9.5, 2, Math.sin(a) * 7); m.rotation.set(-.2, -Math.cos(a) * .4, 0); titleG.add(m); titleG.b.push(m); });
  const h = R.makeHero('none'); h.scale.setScalar(1.5); h.position.set(0, 1.4, 4); h.rotation.x = -.25; titleG.add(h); titleG.h = h;
  R.shot({ x: 0, y: 3.6 + (R.portrait() - 1) * 3, z: 0, d: 27 * R.portrait() * (R.portrait() > 1.3 ? 1.22 : 1), e: .32, a: .12 }, 2, true); au.setMusic('title');
}
async function goTitle() {
  titleScene(); const has = save.done.length || save.intro; const v = await ui.title(has); au.unlock();
  if (v === 'new') { if (await ui.confirmNew() === 'no') return goTitle(); const { sound, shake, diff } = save; save = { ...fresh(), sound, shake, diff }; store(); }
  if (!save.intro) { state = 'story'; await ui.panels(PROLOGUE); save.intro = true; store(); } goMap();
}
async function goMap() {
  if (!titleG) titleScene(); state = 'map'; au.setMusic('title', 2); let sel = ORDER.find(e => !save.done.includes(e)) || 'void';
  while (true) {
    const v = await ui.map(save, sel); au.unlock();
    if (v.startsWith('sel:')) sel = v.slice(4); else if (v.startsWith('diff:')) { save.diff = v.slice(5); apply(); store(); }
    else if (v === 'sound' || v === 'shake') { save[v] = !save[v]; apply(); store(); } else if (v === 'kit') await ui.kit(save); else if (v === 'title') return goTitle(); else if (v === 'fight') return fight(sel);
  }
}
// ---------- Trận đấu ----------
const hooks = { ready: () => ui.toast(I.touch ? 'Đầy nộ! Bấm nút đỏ để tung tuyệt kỹ' : 'Đầy nộ! Nhấn L để tung tuyệt kỹ', 2600), cdReady() { }, hurt: ui.hurtFlash, cut: ui.cut, toast: ui.toast, phase: () => ui.toast('Mực đen trào lên. Giai đoạn hai!', 2400), morph: e => { S.player && ui.buildHud(S.player, S.boss, form); ui.toast(`Điểm Không mang ${EL[e].name}`, 2000); } };
function form(e) { const el = typeof e === 'number' ? FORMS[e] : e; if (S.player && state === 'fight' && S.player.setForm(el)) { save.form = el; ui.buildHud(S.player, S.boss, form); } }
async function fight(id, quick) {
  clean(); ui.clearUI(); cur = id; state = 'intro'; paused = false; const el = id === 'void' ? 'void' : id; R.setArena(el); apply();
  S.stats = { time: 0, dmg: 0, hurt: 0, near: 0, skills: 0, ults: 0, dashes: 0, swaps: 0 };
  const own = owned(), wk = ORDER.find(e => BEATS[e] === (id === 'void' ? 'thuy' : id)), start = own.includes(wk) ? wk : own.at(-1);
  S.player = new Player(own, start, PLAYER.hp + PLAYER.hpPerWin * (own.length - 1), hooks); S.boss = new Boss(id, hooks); S.hold = true; const tok = S.boss;
  if (!quick) {
    au.setMusic('title', 3); au.sfx.gong(); ui.card(id); R.shot({ x: 0, y: 2.6, z: -4, d: 11 * R.portrait(), e: .06, a: -.9 }, 9, true); R.shot({ d: 15 * R.portrait(), e: .3, a: .35 }, 1.1);
    await wait(2.3); if (S.boss !== tok) return; ui.card(); R.shot({ x: 0, y: -1.6, z: 3, d: 25 * R.portrait(), e: .5, a: -.18 }, 1.6); await ui.talk(STORY[id].before, id, start); if (S.boss !== tok) return;
  }
  I.reset(); S.hold = false; state = 'fight'; au.setMusic('fight', { thuy: 0, hoa: 2, moc: -2, tho: -4, loi: 3, phong: 1, void: -5 }[id]); if (quick) R.shot({ a: 0, e: .9 }, 6, true); else R.cam.k = 3;
  $('hud').hidden = false; ui.buildHud(S.player, S.boss, form); if (id === 'thuy' && !save.done.length) startHints(); else ui.toast(TIPS[id], 5200);
}
// Hướng dẫn trong trận đầu, mỗi bước tự qua khi người chơi làm được
function startHints() {
  const t = I.touch, s = S.stats; hints = [[t ? 'Kéo nửa trái màn hình để di chuyển' : 'WASD hoặc phím mũi tên để di chuyển', () => S.player.speed > 3], [t ? 'Giữ nút Đánh khi ở gần boss' : 'Giữ J hoặc chuột trái để đánh khi ở gần boss', () => s.dmg > 20], [t ? 'Vùng đỏ là nơi sắp trúng đòn. Bấm Lướt để né' : 'Vùng đỏ là nơi sắp trúng đòn. Nhấn Space để lướt né', () => s.dashes > 0], [t ? 'Bấm Đâm Mực, chiêu 2 có hồi chiêu' : 'Nhấn K dùng chiêu 2, chiêu này có hồi chiêu', () => s.skills > 0], [TIPS.thuy, () => false]]; hints.t = 0; ui.toast(hints[0][0], 0);
}
function updateHints(dt) { if (!hints) return; hints.t += dt; if (hints.length === 1 ? hints.t > 5 : hints.t > .8 && hints[0][1]()) { hints.shift(); hints.t = 0; if (!hints.length) { hints = null; ui.untoast(); } else ui.toast(hints[0][0], 0); } }

S.onLose = async () => {
  if (S.over) return; S.over = true; state = 'end'; const tok = S.boss; slowmo(.25, 1); au.setMusic('title', -3); fx.burst(S.player.x, 1, S.player.z, { shape: 'drop', colors: [INK, INK, PAPER], n: 40, speed: 12, up: 11, size: .3 }); R.shot({ x: S.player.x, z: S.player.z, d: 14 * R.portrait(), e: .7 }, 3);
  await wait(1.7); if (S.boss !== tok) return; $('hud').hidden = true; ui.untoast(); const v = await ui.lose(cur, Math.ceil(tok.hp / tok.max * 100), TIPS[cur]); v === 'again' ? fight(cur, true) : (clean(), goMap());
};
S.onWin = async () => {
  if (S.over) return; S.over = true; state = 'end'; const b = S.boss, id = cur, st = S.stats, first = !save.done.includes(id); b.touch = b.y = b.spinV = b.stun = 0; hints = null; ui.untoast(); clearTasks(); hz.clearHazards(); [...S.minions].forEach(m => m.dispose()); S.windX = S.windZ = 0;
  if (first) { save.done.push(id); store(); }
  slowmo(.14, 1.5); kill = 1; au.sfx.gong(); au.setMusic('title', 5); R.shake(1); fx.shock(b.x, b.z, 14, { color: INK, life: .9 }); for (let i = 0; i < 3; i++) fx.burst(b.x, 2, b.z, { el: b.form, n: 24, speed: 8 + i * 5, up: 12, size: .32, life: 1.3 }); fx.burst(b.x, 2, b.z, { shape: 'drop', colors: [INK], n: 30, speed: 13, up: 12, life: 1.3 }); $('hud').hidden = true;
  await wait(2.6); if (S.boss !== b) return; kill = 0; b.m.calm(true); fx.shock(b.x, b.z, 5, { color: PAPER, life: .7 }); au.sfx.win(); R.shot({ x: (b.x + S.player.x) / 2, y: .6, z: (b.z + S.player.z) / 2, d: 17 * R.portrait(), e: .45, a: .2 }, 2);
  if (first || id === 'void') await ui.talk(STORY[id].after, id, S.player.el); if (S.boss !== b) return;
  if (id === 'void') {
    const c = await ui.choice(); state = 'story'; const sh = c === 'draw' ? await ui.pickShape() : null; await ui.panels(ENDINGS[c].lines, sh); if (!save.ends.includes(c)) save.ends.push(c); store(); await ui.theEnd(c, save.ends.length); clean(); return goMap();
  }
  if (first) { await ui.reward(id); clean(); return goMap(); }
  const v = await ui.results(id, { ...st, time: Math.round(st.time) }); v === 'again' ? fight(id, true) : (clean(), goMap());
};
async function togglePause() {
  if (state !== 'fight' || paused) { if (paused) document.querySelector('[data-v=x]')?.click(); return; }
  paused = true; I.reset(); while (true) { const v = await ui.pause(save); if (v === 'sound' || v === 'shake') { save[v] = !save[v]; apply(); store(); continue; } paused = false; ui.clearUI(); I.reset(); if (v === 'again') fight(cur, true); if (v === 'map') { clean(); goMap(); } return; }
}
// ---------- Góc máy ----------
function direct() {
  const p = S.player, b = S.boss; if (!p) { R.cam.want.a = Math.sin(S.time * .13) * .22; return; }
  if (kill) return R.shot({ x: b.x, y: 2, z: b.z, d: 13 * R.portrait(), e: .32, a: R.cam.want.a + .008 }, 3.5);
  if (state !== 'fight') return; if (S.ultCam > 0) return R.shot({ x: p.x, y: 1.4, z: p.z, d: 9, e: .34, a: Math.cos(p.face) > 0 ? -.55 : .55 }, 11);
  const q = R.portrait(), d = dist(p, b), tall = q > 1.3; R.shot({ x: lerp(p.x, b.x, .36), y: 0, z: lerp(p.z, b.z, .36) + (tall ? -2.4 : innerHeight < 480 ? -1.3 : -.2), d: 21.5 * Math.min(q, 1.55) + d * (tall ? .75 : .34), e: tall ? 1.02 : .92, a: clamp(p.x * -.008, -.1, .1) }, 5);
}
// ---------- Vòng lặp ----------
export function step(dt) { // dt là thời gian thật; hitstop và quay chậm xử lý ở đây
  if (S.stop > 0) { S.stop -= dt; return; } if (S.ultCam > 0) S.ultCam -= dt; if (S.slowT > 0) { S.slowT -= dt; dt *= S.slow; }
  S.time += dt; runTasks(dt); if (S.player) { S.player.update(dt); S.boss.update(dt); [...S.minions].forEach(m => m.update(dt)); hz.updateWalls(dt); if (!S.over && !S.hold) hz.updateHazards(dt); if (state === 'fight') { S.stats.time += dt; updateHints(dt); ui.hud(S.player, S.boss); } }
  if (titleG) { titleG.b.forEach((m, i) => { m.position.y = 2 + Math.sin(S.time * 1.3 + i) * .25; m.orbit(S.time * .6 + i); }); titleG.h.position.y = 1.4 + Math.abs(Math.sin(S.time * 2.2)) * .5; titleG.h.scale.y = 1.5 - Math.abs(Math.cos(S.time * 2.2)) * .14; }
  R.animateWorld(S.time); fx.updateFx(dt); fx.updateNums(dt, R.project);
}
let prev = 0, acc = 0, cnt = 0, qual = 1;
function frame(t) {
  requestAnimationFrame(frame); const raw = (t - prev) / 1000 || 0; prev = t; const dt = Math.min(.05, raw); if (LN.manual) return;
  if (!paused) { step(dt); direct(); R.updateCam(dt); } au.updateMusic(); R.renderer.render(R.scene, R.camera);
  if (state === 'fight' && raw < .3 && !paused) { acc += raw; if (++cnt === 80) { const ms = acc / cnt * 1000; if (ms > 23 && qual > .5) R.setQuality(qual -= .2); acc = cnt = 0; } }
}
const LN = window.LN = { S, I, press, form, step, direct, R, hz, fight, BEATS, get state() { return state; }, get save() { return save; }, manual: false };

function start(d) {
  load(d?.save); R.initRender($('c')); apply(); if (I.touch) document.body.classList.add('touch');
  initInput($('c'), { form, pause: togglePause, active: () => state === 'fight' && !paused, any: au.unlock }); $('b-pause').onclick = togglePause;
  addEventListener('pointerdown', au.unlock); document.addEventListener('visibilitychange', () => { if (document.hidden) { store(); if (state === 'fight' && !paused) togglePause(); } });
  R.setArena('void'); const un = fx.prewarm(); R.updateCam(.1); R.renderer.compile(R.scene, R.camera); R.renderer.render(R.scene, R.camera); un(); goTitle(); requestAnimationFrame(frame);
}
window.claude?.hot?.snapshot?.(() => ({ save }));
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});
