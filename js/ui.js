// Lớp giao diện HTML: chân dung, bản đồ, hội thoại, bảng thông tin.
import { EL, KIT, ORDER, FORMS, BOSS, BEATS, SKILL_TEXT, INK, PAPER, RED, SHAPE_NAME, DIFF } from './data.js';
import { sfx } from './audio.js';
export const $ = id => document.getElementById(id);
const ui = $('ui'), TAU = Math.PI * 2, f2 = n => n.toFixed(2);
const pts = (n, off, r, r2) => Array.from({ length: r2 ? n * 2 : n }, (_, i, m = r2 ? n * 2 : n) => { const a = off + i / m * TAU, q = r2 && i % 2 ? r2 : r; return f2(Math.cos(a) * q) + ' ' + f2(Math.sin(a) * q); });
export function path(k, r = 1) {
  if (k === 'circle') return `M${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
  if (k === 'star') return 'M' + pts(5, -Math.PI / 2, r * 1.12, r * .64).join('L') + 'z';
  if (k === 'hex') return 'M' + pts(6, Math.PI / 6, r).join('L') + 'z';
  if (k === 'square') { const q = f2(r * .86); return `M-${q} -${q}H${q}V${q}H-${q}z`; }
  if (k === 'tri') return 'M' + pts(3, -Math.PI / 2, r * 1.15).join('L') + 'z';
  if (k === 'crescent') { const x = f2(r * .75), y = f2(r * .66); return `M${x} -${y}A${r} ${r} 0 1 0 ${x} ${y}A${f2(r * .69)} ${f2(r * .69)} 0 1 1 ${x} -${y}z`; }
  return `M0 ${-1.45 * r}C${.35 * r} ${-.8 * r} ${r} ${-.4 * r} ${r} ${.1 * r}A${r} ${r} 0 1 1 ${-r} ${.1 * r}C${-r} ${-.4 * r} ${-.35 * r} ${-.8 * r} 0 ${-1.45 * r}z`;
}
// Chân dung vẽ bằng các lớp màu lệch bản in
export function figure(k, body, inn, { mood = 'calm', face = 1, x = 0, y = 0, s = 1, blank, tilt = 0 } = {}) {
  const c = k === 'crescent', ox = c ? -.6 : 0, oy = k === 'tri' ? .22 : k === 'drop' ? .15 : 0, z = c ? .36 : k === 'tri' ? .56 : k === 'star' ? .62 : .8, bad = mood === 'angry';
  if (blank) return `<g transform="translate(${x} ${y})rotate(${tilt})scale(${s})"><path d="${path(k)}" fill="${PAPER}" stroke="#94866f" stroke-width=".06" stroke-dasharray=".16 .1"/></g>`;
  const eye = m => `<g transform="translate(${ox + m * .36 * z} ${oy})"><circle r="${.26 * z}" fill="${INK}"/><circle r="${.2 * z}" fill="${PAPER}"/><circle r="${.11 * z}" fill="${bad ? RED : INK}"/>${bad ? `<path d="M${-.2 * z} ${(m > 0 ? -.2 : -.36) * z}L${.2 * z} ${(m > 0 ? -.36 : -.2) * z}" stroke="${INK}" stroke-width="${.13 * z}"/>` : ''}</g><circle cx="${ox + m * .68 * z}" cy="${oy + .26 * z}" r="${.1 * z}" fill="${RED}"/>`;
  return `<g transform="translate(${x} ${y})rotate(${tilt})scale(${s})"><path d="${path(k)}" fill="${INK}" transform="translate(.07 .08)" stroke="${INK}" stroke-width=".15" stroke-linejoin="round"/><path d="${path(k)}" fill="${body}" stroke="${INK}" stroke-width=".11" stroke-linejoin="round"/>${k === 'drop' ? '' : `<g transform="translate(${c ? -.04 : 0} 0)"><path d="${path(k, .8)}" fill="${inn}"/><path d="${path(k, .64)}" fill="${body}"/></g>`}${face ? eye(-1) + eye(1) + `<path d="M${ox - .17 * z} ${oy + (bad ? .5 : .34) * z}Q${ox} ${oy + (bad ? .28 : .56) * z} ${ox + .17 * z} ${oy + (bad ? .5 : .34) * z}" fill="none" stroke="${k === 'drop' ? PAPER : INK}" stroke-width="${.08 * z}" stroke-linecap="round"/>` : ''}</g>`;
}
const wrap = (g, v = '-1.5 -1.6 3 3') => `<svg viewBox="${v}" aria-hidden="true">${g}</svg>`;
export const icon = (el, o = {}) => wrap(figure(EL[el].shape, el === 'none' ? INK : EL[el].body, EL[el].in, { face: 0, ...o }), el === 'none' ? '-1.6 -1.8 3.2 3.2' : '-1.35 -1.3 2.7 2.7');
export const portrait = (el, mood) => el === 'void' ? wrap(figure('circle', INK, RED, { mood }) ) : wrap(figure(EL[el].shape, el === 'none' ? INK : EL[el].body, EL[el].in, { mood }), el === 'none' ? '-1.6 -1.8 3.2 3.2' : undefined);
const show = (h, thru) => { ui.className = thru ? 'thru' : ''; ui.innerHTML = h; ui.scrollTop = 0; };
export const clearUI = () => { ui.innerHTML = ''; };

// ---------- Tranh kể chuyện ----------
const ring6 = (f) => ORDER.map((e, i) => { const a = -Math.PI / 2 + i / 6 * TAU; return f(e, +(Math.cos(a) * 5.4).toFixed(2), +(Math.sin(a) * 2.55).toFixed(2), i); }).join('');
const blot = (r, seed = 1) => { const n = 18; let d = ''; for (let i = 0; i < n; i++) { const a = i / n * TAU, q = r * (1 + .28 * Math.sin(i * 2.7 + seed) + (i % 3 ? 0 : .3)); d += (i ? 'L' : 'M') + f2(Math.cos(a) * q * 1.5) + ' ' + f2(Math.sin(a) * q); } return `<path d="${d}z" fill="${INK}" stroke="${INK}" stroke-width=".3" stroke-linejoin="round"/>`; };
function art(k, shape) {
  const F = { world: '#d59a3e', fade: '#cbbb96', possess: '#c9472c', dot: '#f6eedb', erase: '#fbf6ea', gift: '#8cc3b4', two: '#f3b42f', worldtwo: '#2f7596' }[k], one = (e, x, y, o) => figure(EL[e].shape, EL[e].body, EL[e].in, { x, y, s: 1.05, ...o });
  const drop = (x, y, s, o) => figure('drop', INK, INK, { x, y, s, ...o }), rays = c => Array.from({ length: 24 }, (_, i) => i % 2 ? '' : `<path d="M0 0L${f2(Math.cos(i / 24 * TAU) * 20)} ${f2(Math.sin(i / 24 * TAU) * 20)}L${f2(Math.cos((i + 1) / 24 * TAU) * 20)} ${f2(Math.sin((i + 1) / 24 * TAU) * 20)}z" fill="${c}"/>`).join('');
  const gift = figure(shape || 'circle', PAPER, RED, { x: 2.1, y: 0, s: 1.7 });
  const g = {
    world: () => rays('#e9b85a') + ring6((e, x, y) => one(e, x, y)) + `<path d="${path('circle')}" transform="scale(1.1)" fill="${RED}" stroke="${INK}" stroke-width=".11"/>`,
    fade: () => ring6((e, x, y, i) => one(e, x, y, { blank: i % 2 })) + blot(1.5),
    possess: () => rays('#a53220') + ring6((e, x, y) => `<g transform="translate(${x} ${y})scale(.95)">${blot(.85, x)}</g>` + one(e, x, y, { mood: 'angry', s: .92 })) + blot(1.1),
    dot: () => `<path d="M-8 3.2Q0 2.5 8 3.3V5H-8z" fill="#cbbb96" stroke="${INK}" stroke-width=".09"/><path d="M1.2 -6L4.6 -3.4L-.2 -1.4z" fill="#8c4a2b" stroke="${INK}" stroke-width=".12"/>` + drop(-.2, 1.9, .95),
    erase: () => ring6((e, x, y) => one(e, x, y, { blank: 1, s: .8 })) + drop(0, 0, .5),
    gift: () => rays('#a8d4c7') + drop(-2.6, .3, 1.2) + figure(shape || 'circle', PAPER, PAPER, { x: 2.1, y: 0, s: 1.7, blank: 1 }) + `<g transform="translate(2.1 0)">${blot(.38)}</g>`,
    two: () => rays('#f7c859') + drop(-2.1, .3, 1.35, { tilt: -8 }) + gift,
    worldtwo: () => rays('#3b86a8') + ring6((e, x, y) => one(e, x, y)) + drop(-1.1, .1, .62) + figure(shape || 'circle', PAPER, RED, { x: 1.1, y: 0, s: .75 }),
  }[k]();
  return `<svg viewBox="-8 -4.2 16 8.4" preserveAspectRatio="xMidYMid meet" style="background:${F}" aria-hidden="true">${g}</svg>`;
}
const typer = (p, text) => { let i = 0; const t = setInterval(() => { i += 2; p.textContent = text.slice(0, i); if (i >= text.length) clearInterval(t); }, 24); return () => { if (i < text.length) { clearInterval(t); i = text.length; p.textContent = text; return false; } return true; }; };
// Đi từng câu; bấm lần một hiện hết chữ, lần hai sang câu sau
function pages(n, draw) {
  return new Promise(done => {
    let i = 0, fin; const end = () => { removeEventListener('keydown', key); ui.onclick = null; clearUI(); done(); };
    const go = () => { if (fin && !fin()) return; if (i >= n) return end(); sfx.ui(); fin = draw(i++); };
    const key = e => { if (['Space', 'Enter', 'KeyJ', 'ArrowRight'].includes(e.code) && !e.repeat) { e.preventDefault(); e.stopPropagation(); go(); } if (e.code === 'Escape') { e.stopPropagation(); end(); } };
    addEventListener('keydown', key); ui.onclick = e => { if (e.target.closest('.skip')) end(); else if (e.target.closest('.talk,.panel')) go(); }; go();
  });
}
export const panels = (L, shape) => pages(L.length, i => { show(`<section class="panel">${art(L[i].art, shape)}<div><p></p><footer><button class="link skip">Bỏ qua</button><span>Chạm để tiếp, ${i + 1}/${L.length}</span></footer></div></section>`); return typer(ui.querySelector('p'), L[i].t.replace('{shape}', SHAPE_NAME[shape] || '')); });
export const talk = (L, boss, form) => pages(L.length, i => {
  const [w, t] = L[i], me = w === 'c', el = me ? 'none' : boss; show(`<section class="talk ${me ? 'me' : ''}" style="--el:${me ? '#e9b85a' : EL[boss].field}"><div class="face">${me ? portrait(form) : portrait(el, w === 'b' ? 'angry' : 'calm')}</div><div><h3>${me ? 'Chấm' : BOSS[boss].name}</h3><p></p><footer><button class="link skip">Bỏ qua</button><span>Chạm để tiếp</span></footer></div></section>`, true); return typer(ui.querySelector('p'), t);
});

// Hộp lựa chọn chung: trả về giá trị data-v của nút được bấm
export function ask(html, thru) { show(html, thru); return new Promise(r => { ui.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { sfx.ui(); ui.onclick = null; r(b.dataset.v); } }; }); }
const btn = (v, t, c = '') => `<button class="btn ${c}" data-v="${v}">${t}</button>`, link = (v, t) => `<button class="link" data-v="${v}">${t}</button>`;
export const title = has => ask(`<main class="title"><h1>Lục Nguyên</h1><p>Sáu hình giữ sáu nguyên tố. Bạn là giọt mực chưa có hình.</p><div class="row">${btn('go', has ? 'Chơi tiếp' : 'Bắt đầu', 'main')}${has ? btn('new', 'Chơi lại từ đầu') : ''}</div></main>`);
export const confirmNew = () => ask(`<section class="sheet"><div class="box"><h2>Chơi lại từ đầu?</h2><p>Các nguyên tố đã nhận trên thiết bị này sẽ bị xóa.</p><div class="row">${btn('no', 'Giữ lại', 'main')}${btn('yes', 'Xóa và chơi lại')}</div></div></section>`);
export function map(save, sel) {
  const next = ORDER.find(e => !save.done.includes(e)) || 'void', all = next === 'void', open = e => e === 'void' ? all : save.done.includes(e) || e === next, d = EL[sel], B = BOSS[sel], done = save.done.includes(sel);
  const pos = i => { const a = -Math.PI / 2 + i / 6 * TAU; return [50 + Math.cos(a) * 37, 49 + Math.sin(a) * 37]; }, weak = ORDER.find(e => BEATS[e] === sel);
  const node = (e, x, y) => `<button class="node ${sel === e ? 'on' : ''} ${open(e) ? '' : 'lock'}" ${open(e) ? '' : 'disabled'} data-v="sel:${e}" style="left:${x}%;top:${y}%">${e === 'void' ? wrap(figure('circle', INK, RED, open(e) ? { mood: save.done.includes('void') ? 'calm' : 'angry' } : { blank: 1 })) : wrap(figure(EL[e].shape, EL[e].body, EL[e].in, open(e) ? { mood: save.done.includes(e) ? 'calm' : 'angry' } : { blank: 1 }))}<b>${BOSS[e].land}</b></button>`;
  const seg = ORDER.map((e, i) => { const [x, y] = pos(i), [u, v] = pos(i + 1); return `<path d="M${x} ${y}L${u} ${v}" stroke="${save.done.includes(e) ? EL[e].in : '#cbbb96'}" stroke-width="2.2" stroke-dasharray="${save.done.includes(e) ? '' : '1.6 2'}"/>`; }).join('');
  return ask(`<section class="map" style="--field:${sel === 'void' ? '#ddd2ba' : `color-mix(in srgb,${d.field} 55%,#f6eedb)`}"><div class="ring"><div><svg viewBox="0 0 100 100">${seg}</svg>${ORDER.map((e, i) => node(e, ...pos(i))).join('')}${node('void', 50, 49)}</div></div>
  <div class="info"><h2>${B.name}</h2><div class="row"><span class="tag">${sel === 'void' ? 'Đổi cả sáu hệ' : 'Hệ ' + d.name}</span>${done ? '<span class="tag" style="background:var(--red)">Đã tỉnh</span>' : ''}</div>
  <p>${sel === 'void' ? 'Nó mặc thử từng hình một. Hãy đổi nguyên tố theo hình nó đang mang.' : `Bị ${EL[weak].name} khắc${save.done.includes(weak) ? ', bạn đã có nguyên tố này' : ''}. Thắng sẽ nhận nguyên tố ${d.name} và ${SHAPE_NAME[d.shape]}.`}</p>
  <div>${btn('fight', done ? 'Đấu lại' : 'Vào trận', 'main')}</div>
  <div class="seg">${Object.entries(DIFF).map(([k, v]) => `<button data-v="diff:${k}" class="${save.diff === k ? 'on' : ''}">${v.name}</button>`).join('')}</div><p style="font-weight:400">${DIFF[save.diff].hint}.</p>
  <div class="row foot">${link('kit', 'Sổ chiêu thức')}${link('sound', save.sound ? 'Tắt tiếng' : 'Bật tiếng')}${link('shake', save.shake ? 'Tắt rung hình' : 'Bật rung hình')}${link('title', 'Màn hình chính')}</div></div></section>`);
}
export const kit = save => ask(`<section class="sheet" style="--field:#d59a3e"><div class="box wide"><h2>Sổ chiêu thức</h2><p>Chiêu 1 đánh thường, chuỗi 3 nhát. Chiêu 2 có hồi chiêu. Chiêu 3 cần đầy thanh nộ: đánh trúng, né sát hoặc trúng đòn đều tích nộ.</p><div class="kit">${FORMS.map(e => { const ok = e === 'none' || save.done.includes(e); return `<div class="${ok ? '' : 'no'}">${icon(e, ok ? {} : { blank: 1 })}<div><h3>${EL[e].name}${BEATS[e] ? `, khắc ${EL[BEATS[e]].name}` : ''}</h3>${ok ? `<b>${KIT[e].s}</b> (${KIT[e].cd} giây): ${SKILL_TEXT[e]}<br><b>Tuyệt kỹ:</b> ${KIT[e].u}` : 'Chưa nhận nguyên tố này.'}</div></div>`; }).join('')}</div><div>${btn('x', 'Đóng', 'main')}</div></div></section>`);
export const reward = el => ask(`<section class="sheet" style="--field:${EL[el].field}"><div class="box">${portrait(el)}<h2>Nhận nguyên tố ${EL[el].name}</h2><p>Chấm học được ${SHAPE_NAME[EL[el].shape]}. Hệ ${EL[el].name} khắc hệ ${EL[BEATS[el]].name}. Máu tối đa tăng 10.</p><div class="kit"><div>${icon(el)}<div><h3>${KIT[el].s}</h3>${SKILL_TEXT[el]}</div></div><div>${icon(el)}<div><h3>${KIT[el].u}</h3>Tuyệt kỹ khi đầy nộ.</div></div></div><div>${btn('x', 'Mang theo', 'main')}</div></div></section>`);
export const results = (id, s) => ask(`<section class="sheet"><div class="box"><h2>${BOSS[id].name} đã tỉnh</h2><div class="stats"><div><b>${s.time}</b>giây</div><div><b>${s.near}</b>lần né sát</div><div><b>${s.hurt}</b>máu đã mất</div></div><div class="row">${btn('map', 'Về bản đồ', 'main')}${btn('again', 'Đấu lại')}</div></div></section>`);
export const lose = (id, pc, tip) => ask(`<section class="sheet"><div class="box"><h2>Nét bị nhòe</h2><p>${BOSS[id].name} còn ${pc}% máu.</p><p><b>Mẹo:</b> ${tip}</p><div class="row">${btn('again', 'Đấu lại', 'main')}${btn('map', 'Về bản đồ')}</div></div></section>`);
export const pause = save => ask(`<section class="sheet"><div class="box"><h2>Tạm dừng</h2><div class="row">${btn('x', 'Chơi tiếp', 'main')}${btn('again', 'Đấu lại')}${btn('map', 'Về bản đồ')}</div><div class="row">${link('sound', save.sound ? 'Tắt tiếng' : 'Bật tiếng')}${link('shake', save.shake ? 'Tắt rung hình' : 'Bật rung hình')}</div><p>Di chuyển WASD, đánh J hoặc chuột trái, chiêu 2 K hoặc chuột phải, chiêu 3 L, lướt Space, đổi hệ phím 1 đến 7. Trên điện thoại kéo nửa trái màn hình để đi.</p></div></section>`);
export const choice = () => ask(`<section class="sheet" style="--field:transparent"><div class="box" style="align-self:end"><h2>Chấm sẽ làm gì?</h2><div class="row">${btn('draw', 'Vẽ cho nó một hình', 'main')}${btn('erase', 'Xóa Điểm Không')}</div></div></section>`);
export const pickShape = () => ask(`<section class="sheet" style="--field:#8cc3b4"><div class="box"><h2>Điểm Không muốn hình nào?</h2><div class="picks">${ORDER.map(e => `<button data-v="${EL[e].shape}">${wrap(figure(EL[e].shape, PAPER, RED, {}))}${SHAPE_NAME[EL[e].shape]}</button>`).join('')}</div></div></section>`);
export const theEnd = (e, n) => ask(`<section class="sheet" style="--field:${e === 'draw' ? '#f3b42f' : '#ddd2ba'}"><div class="box"><h2>${ENDNAME[e]}</h2><p>Kết truyện ${n}/2 đã mở. ${n < 2 ? 'Đấu lại Điểm Không để chọn cách khác.' : 'Bạn đã xem hết cả hai kết truyện.'}</p><div>${btn('x', 'Về bản đồ', 'main')}</div></div></section>`);
const ENDNAME = { erase: 'Trang giấy sạch', draw: 'Giọt mực thứ hai' };

// ---------- HUD ----------
let tt; export const toast = (t, ms = 3600) => { $('toast').innerHTML = `<span></span>`; $('toast').firstChild.textContent = t; clearTimeout(tt); if (ms) tt = setTimeout(() => $('toast').innerHTML = '', ms); };
export const untoast = () => { clearTimeout(tt); $('toast').innerHTML = ''; };
export const card = b => { const c = $('card'); c.hidden = !b; if (b) { c.style.setProperty('--el', EL[b].in); c.innerHTML = `<div><p>${BOSS[b].land}</p><h2>${BOSS[b].name}</h2></div>`; } };
let ct; export const cut = el => { const c = $('cut'); c.hidden = false; c.style.setProperty('--el', el === 'none' ? '#cbbb96' : EL[el].field); c.innerHTML = `<div>${portrait(el, 'angry')}<h2>${KIT[el].u}</h2></div>`; clearTimeout(ct); ct = setTimeout(() => c.hidden = true, 960); };
const last = {}; const set = (id, k, v) => { const q = id + k; if (last[q] === v) return; last[q] = v; const e = $(id); k === 'sx' ? e.style.transform = `scaleX(${v})` : k === 'p' ? e.style.setProperty('--p', v) : e.textContent = v; };
export function buildHud(p, b, onForm) {
  $('b-ico').innerHTML = portrait(b.id === 'void' ? 'void' : b.el, 'angry'); $('b-name').textContent = BOSS[b.id].name; $('b-el').textContent = 'Hệ ' + EL[b.el].name;
  $('forms').innerHTML = p.owned.map(e => `<button data-f="${e}" aria-label="${EL[e].name}" class="${e === p.el ? 'on' : ''} ${BEATS[e] === b.el ? 'adv' : ''}">${icon(e)}<kbd>${FORMS.indexOf(e) + 1}</kbd></button>`).join('');
  $('forms').hidden = p.owned.length < 2; $('forms').onpointerdown = e => { const q = e.target.closest('[data-f]'); if (q) onForm(q.dataset.f); };
  $('acts').querySelectorAll('svg').forEach(s => s.remove());
  const a = { atk: 'M3 21L14 10M12 5l7 7 3-10z', dash: 'M3 7h11M3 12h15M3 17h11M15 6l7 6-7 6' }; for (const k in a) $('b-' + k).insertAdjacentHTML('beforeend', `<svg viewBox="0 0 24 24" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"><path d="${a[k]}"/></svg>`);
  for (const k of ['skill', 'ult']) { $('b-' + k).insertAdjacentHTML('beforeend', icon(p.el)); $('b-' + k).children[1].textContent = KIT[p.el][k[0]]; }
}
export function hud(p, b) {
  const r = v => Math.round(v * 200) / 200; set('p-hp', 'sx', r(p.hp / p.max)); set('p-lag', 'sx', r(p.hp / p.max)); set('p-num', 't', `${Math.ceil(p.hp)}/${p.max}`); set('p-rage', 'sx', r(p.rage / 100)); set('b-hp', 'sx', r(b.hp / b.max)); set('b-lag', 'sx', r(b.hp / b.max));
  set('b-skill', 'p', r(Math.max(0, p.cd / p.cdMax))); set('b-ult', 'p', r(1 - p.rage / 100)); set('b-dash', 'p', r(Math.max(0, p.dashCd / .75)));
  const full = p.rage >= 100; if (last.full !== full) { last.full = full; $('b-ult').classList.toggle('full', full); $('p-rage').parentNode.classList.toggle('full', full); } const low = p.hp < p.max * .3; if (last.low !== low) { last.low = low; $('p-hp').parentNode.classList.toggle('low', low); }
}
export const hurtFlash = () => { const h = $('hurt'); h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); };
