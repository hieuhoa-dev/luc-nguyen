// Trạng thái dùng chung của trận đấu
export const S = { player: null, boss: null, minions: [], walls: [], time: 0, slow: 1, slowT: 0, stop: 0, diff: 'ke', stats: null };
export const hitstop = t => S.stop = Math.max(S.stop, t);
export const slowmo = (k, t) => { S.slow = k; S.slowT = t; };
// Hẹn việc theo thời gian trong game (dừng khi tạm dừng)
let tasks = [];
export const after = (t, f) => tasks.push({ t, f });
export function runTasks(dt) { const due = []; tasks = tasks.filter(k => (k.t -= dt) > 0 || (due.push(k), false)); due.forEach(k => k.f()); }
export const clearTasks = () => tasks = [];
export const targets = () => [...(S.boss && S.boss.hp > 0 ? [S.boss] : []), ...S.minions];
// Gây sát thương vùng tròn lên boss và quân phụ
export function strike(x, z, r, dmg, el, o = {}) { let n = 0; for (const t of targets()) if (Math.hypot(t.x - x, t.z - z) < r + t.r) { t.hurt(dmg, el, o); n++; } return n; }
