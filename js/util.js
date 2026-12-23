// Hàm toán nhỏ dùng chung. Mặt phẳng chơi là x/z; góc a trỏ theo (cos a, sin a).
export const TAU = Math.PI * 2;
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.random() * a.length | 0];
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const angTo = (a, b) => Math.atan2(b.z - a.z, b.x - a.x);
export const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
export const ease = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
export const faceY = a => Math.atan2(Math.cos(a), Math.sin(a));   // +z cục bộ quay về hướng a
export const laneY = a => Math.atan2(-Math.cos(a), -Math.sin(a)); // -z cục bộ quay về hướng a
// Khoảng cách từ điểm p đến đoạn thẳng bắt đầu ở (x,z), hướng a, dài len
export function segDist(p, x, z, a, len) {
  const dx = p.x - x, dz = p.z - z, c = Math.cos(a), s = Math.sin(a);
  const t = clamp(dx * c + dz * s, 0, len);
  return Math.hypot(dx - c * t, dz - s * t);
}
