// Âm thanh tổng hợp: trống da, đàn dây ngũ cung, tiếng khắc gỗ. Không dùng file ngoài.
let ac, out, music, noise, on = true, next = 0, step = 0, mode = 'title', heat = 0, root = 0;
export function unlock() {
  if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); const c = ac.createDynamicsCompressor(); out = ac.createGain(); music = ac.createGain();
    out.gain.value = on ? .6 : 0; music.gain.value = .5; music.connect(out); out.connect(c); c.connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    next = ac.currentTime + .1;
  } catch { ac = null; }
}
export const setSound = v => { on = v; if (ac) out.gain.setTargetAtTime(v ? .6 : 0, ac.currentTime, .05); };
export const setMusic = (m, r = 0) => { mode = m; root = r; heat = 0; }; export const setHeat = v => heat = v;
function tone(f, f2, t, len, vol, type = 'sine', dst = out) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + len); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g); g.connect(dst); o.start(t); o.stop(t + len + .02); }
function hiss(t, len, vol, f, f2 = f, q = 1, dst = out, type = 'bandpass') { if (!ac) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b); b.connect(g); g.connect(dst); s.start(t, Math.random() * .5); s.stop(t + len); }
const T = () => ac ? ac.currentTime : 0;
let last = {}; const lim = (k, ms, f) => (...a) => { const t = performance.now(); if (!ac || t - (last[k] || 0) < ms) return; last[k] = t; f(...a); };
export const sfx = {
  slash: lim('s', 40, i => { hiss(T(), .13, .32, 1400 + i * 500, 4200, 1.4); }),
  hit: lim('h', 40, w => { tone(w ? 190 : 260, 60, T(), .13, .5, 'triangle'); hiss(T(), .06, .4, 2200, 900, .8); }),
  hurt: lim('u', 60, () => { tone(150, 45, T(), .3, .7, 'square'); hiss(T(), .2, .4, 500, 200); }),
  dash: lim('d', 60, () => hiss(T(), .2, .3, 600, 3200, 2)),
  near: lim('n', 200, () => { tone(880, 1320, T(), .25, .25, 'triangle'); tone(1320, 1760, T() + .07, .3, .2, 'triangle'); }),
  boom: lim('b', 55, r => { tone(100 + 40 / r, 34, T(), .35, .6); hiss(T(), .22, .3, 400, 120, .6); }),
  wave: lim('w', 80, () => hiss(T(), .7, .35, 300, 1500, .7)),
  zap: lim('z', 55, () => { tone(1400, 90, T(), .16, .22, 'sawtooth'); hiss(T(), .12, .35, 5000, 1500, .7); }),
  heal: lim('e', 200, () => [0, 4, 7].forEach((n, i) => pluck(72 + n, T() + i * .07, .3, out))),
  ui: lim('i', 40, () => { tone(700, 480, T(), .05, .25, 'square'); }),
  ready: lim('r', 300, () => { pluck(76, T(), .3, out); pluck(83, T() + .09, .3, out); }),
  ult: lim('l', 200, () => { [0, .12, .24].forEach(d => { tone(120, 40, T() + d, .3, .8); hiss(T() + d, .1, .4, 900, 300); }); tone(80, 320, T(), .8, .3, 'sawtooth'); }),
  gong: lim('g', 300, () => { [110, 167, 231, 318].forEach((f, i) => tone(f, f * .97, T(), 2.6 - i * .4, .3 / (i + 1))); hiss(T(), .5, .2, 2500, 900); }),
  win: lim('v', 500, () => [60, 62, 65, 67, 69, 72, 74, 77].forEach((n, i) => pluck(n + 5, T() + i * .11, .35, out))),
};
const hz = n => 440 * 2 ** ((n - 69) / 12);
function pluck(n, t, v, dst = music) { if (!ac) return; const f = hz(n); tone(f * 1.018, f, t, .9, v, 'triangle', dst); tone(f * 2.01, f * 2, t, .35, v * .35, 'sawtooth', dst); hiss(t, .02, v * .4, 3000, 2000, 1, dst); }
const SC = [0, 2, 5, 7, 9, 12, 14, 17, 19], MEL = [4, 2, 3, 0, 4, 5, 3, 2, 5, 4, 6, 3, 2, 3, 1, 0];
export function updateMusic() {
  if (!ac || ac.state !== 'running') return; const fight = mode === 'fight', bpm = fight ? 126 + heat * 22 : 74, s = 60 / bpm / 4; if (next < ac.currentTime - .5) next = ac.currentTime;
  while (next < ac.currentTime + .15) {
    const i = step % 16, bar = step / 16 | 0, base = 50 + root;
    if (fight) {
      if ([0, 6, 10].includes(i) || heat && [3, 13].includes(i)) { tone(130, 42, next, .24, .75, 'sine', music); hiss(next, .04, .3, 700, 200, .7, music); }
      if (i === 4 || i === 12) { hiss(next, .1, .4, 1900, 900, 1.6, music); tone(330, 210, next, .07, .3, 'triangle', music); }
      if (i % 2 === 0) hiss(next, .03, .14, 6500, 5000, 2, music);
      if (i % 4 === 0) tone(hz(base - 12 + [0, 0, 5, 3][bar % 4]), hz(base - 12 + [0, 0, 5, 3][bar % 4]), next, s * 3, .3, 'triangle', music);
      if ([0, 3, 6, 8, 11, 14].includes(i) && (bar % 8 < 6 || heat)) pluck(base + 12 + SC[(MEL[(i + bar * 5) % 16] + (heat ? 2 : 0)) % 9], next, .2);
    } else {
      if (i % 4 === 0 && (bar + i) % 3) pluck(base + 12 + SC[MEL[(i / 4 + bar * 3) % 16]], next, .22);
      if (i === 0) { tone(hz(base - 12), hz(base - 12), next, 2.4, .2, 'sine', music); if (bar % 4 === 0) tone(100, 45, next, .5, .4, 'sine', music); }
      if (i === 10 && bar % 2) pluck(base + SC[MEL[bar % 16]], next, .14);
    }
    next += s; step++;
  }
}
