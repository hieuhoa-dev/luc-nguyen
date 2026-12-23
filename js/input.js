// Bàn phím, chuột và cảm ứng đa điểm quy về cùng một bộ lệnh.
export const I = { x: 0, z: 0, atk: false, q: {}, touch: matchMedia('(pointer:coarse)').matches };
const keys = new Set(), $ = id => document.getElementById(id);
const MAP = { KeyJ: 'atk', KeyK: 'skill', KeyL: 'ult', Space: 'dash', ShiftLeft: 'dash', KeyE: 'skill', KeyQ: 'ult' };
export const press = k => I.q[k] = performance.now();
export const took = k => { if (I.q[k] && performance.now() - I.q[k] < 260) { I.q[k] = 0; return true; } return false; };
export function initInput(canvas, { form, pause, active, any }) {
  addEventListener('keydown', e => {
    any(); if (e.code === 'Escape' || e.code === 'KeyP') return pause();
    if (!active()) return; if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat) return; keys.add(e.code); const k = MAP[e.code]; if (k) press(k);
    const n = /^(Digit|Numpad)([1-7])$/.exec(e.code); if (n) form(+n[2] - 1);
  });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); mouse = false; ptr.clear(); reset(); });
  let mouse = false; canvas.addEventListener('contextmenu', e => e.preventDefault());
  const ptr = new Map(), joy = $('joy'), nub = $('nub'); let jid = null, jx = 0, jy = 0, tx = 0, tz = 0;
  const reset = () => { jid = null; tx = tz = 0; nub.style.transform = ''; joy.style.cssText = ''; I.hold = false; };
  canvas.addEventListener('pointerdown', e => {
    any(); if (!active()) return;
    if (e.pointerType === 'mouse') { if (e.button === 2) press('skill'); else { mouse = true; press('atk'); } return; }
    document.body.classList.add('touch'); I.touch = true;
    if (e.clientX < innerWidth * .55 && jid === null) { jid = e.pointerId; jx = e.clientX; jy = e.clientY; joy.style.cssText = `left:${jx}px;top:${jy}px;bottom:auto;margin:-60px 0 0 -60px;opacity:1`; canvas.setPointerCapture?.(e.pointerId); }
  });
  canvas.addEventListener('pointermove', e => { if (e.pointerId !== jid) return; const dx = e.clientX - jx, dy = e.clientY - jy, l = Math.hypot(dx, dy) || 1, k = Math.min(1, l / 46); tx = l < 7 ? 0 : dx / l * k; tz = l < 7 ? 0 : dy / l * k; nub.style.transform = `translate(${dx / l * k * 44}px,${dy / l * k * 44}px)`; });
  const up = e => { if (e.pointerType === 'mouse') mouse = false; if (e.pointerId === jid) reset(); ptr.delete(e.pointerId); if (![...ptr.values()].includes('atk')) I.hold = false; };
  addEventListener('pointerup', up); addEventListener('pointercancel', up);
  for (const k of ['atk', 'skill', 'ult', 'dash']) $('b-' + k).addEventListener('pointerdown', e => { e.preventDefault(); any(); if (!active()) return; ptr.set(e.pointerId, k); press(k); if (k === 'atk') I.hold = true; });
  I.poll = () => {
    if (I.bot) return; const h = (a, b) => keys.has(a) || keys.has(b) ? 1 : 0; let x = h('KeyD', 'ArrowRight') - h('KeyA', 'ArrowLeft'), z = h('KeyS', 'ArrowDown') - h('KeyW', 'ArrowUp');
    const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; } I.x = x || tx; I.z = z || tz; I.atk = mouse || keys.has('KeyJ') || !!I.hold;
  };
  I.reset = () => { keys.clear(); mouse = false; ptr.clear(); reset(); I.q = {}; };
}
