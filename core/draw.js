// 画面：木头玩具剧场。每一块木头都是预先雕好上漆的图，关节、脸和字现场画。
import { S, toScreen, jx, jy, bigId, twist, HINT } from './game.js';
import { CAST, BIG } from './cast.js';
import { sharpest, stiff, make, solve } from './spine.js';
import { drawFx } from './fx.js';
import { drawActs, drawBig, setDraw } from './acts.js';
import { base, raw, sprite, imageOf, upload } from './sprites.js';
const TAU = 6.28318, sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, abs = Math.abs, exp = Math.exp; export const INK = '#33211a';
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v, soft = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); }, back = u => { u = clamp(u, 0, 1) - 1; return 1 + 2.7 * u * u * u + 1.7 * u * u; };
let m = null, V = null, FONT = 'sans-serif'; const M = { s: 1, ox: 0, oy: 0 };       // m 画布坐标，M 镜头坐标（推拉、震动）

// ---------- 字和贴图 ----------
const fits = new Map(); let fitFont = '';
function fit(ctx, s, size, w) { if (fitFont !== FONT) { fits.clear(); fitFont = FONT; } const k = s + '|' + size + '|' + (w | 0); let v = fits.get(k); if (!v) { ctx.font = '900 100px ' + FONT; const t = ctx.measureText(s).width / 100; v = Math.floor(w ? min(size, w / t) : size); if (fits.size > 160) fits.clear(); fits.set(k, v); } return v; }
export function text(ctx, s, x, y, size, color = '#fff8ea', maxW = 0, edge = INK, sc = 1, rot = 0, alpha = 1, q = m) {
  size = fit(ctx, s, Math.round(size), maxW); const c = cos(rot) * q.s * sc, n = sin(rot) * q.s * sc; raw(ctx, c, n, -n, c, q.ox + x * q.s, q.oy + y * q.s); ctx.font = '900 ' + size + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; if (alpha < 1) ctx.globalAlpha = max(0, alpha);
  if (edge) { ctx.lineJoin = 'round'; ctx.strokeStyle = edge; ctx.lineWidth = max(7, size * 0.2); ctx.strokeText(s, 0, 0); } ctx.fillStyle = color; ctx.fillText(s, 0, 0); if (alpha < 1) ctx.globalAlpha = 1;
}
export function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r); ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath(); }
export function at(ctx, q, x, y, a, sx, sy) { const c = cos(a), n = sin(a); raw(ctx, c * sx * q.s, n * sx * q.s, -n * sy * q.s, c * sy * q.s, q.ox + x * q.s, q.oy + y * q.s); }
export function img(ctx, id) { const e = sprite(id); if (!e) return false; const u = e[7]; ctx.drawImage(imageOf(e), e[1], e[2], e[3], e[4], -e[5] / u, -e[6] / u, e[3] / u, e[4] / u); return true; }
export function icon(ctx, id, x, y, k, alpha = 1, rot = 0, q = m) { at(ctx, q, x, y, rot, k, k); if (alpha < 1) ctx.globalAlpha = max(0, alpha); const ok = img(ctx, id); if (alpha < 1) ctx.globalAlpha = 1; return ok; }
export function button(ctx, r, s, down, id = 'pill') { const k = r.w / 332, d = down ? 0.95 : 1 + 0.012 * sin(S.time * 3); at(ctx, m, r.x + r.w / 2, r.y + r.h / 2, 0, k * d, r.h / 100 * d * (down ? 0.92 : 1)); if (!img(ctx, id)) { ctx.fillStyle = '#e8452c'; rr(ctx, -166, -48, 332, 96, 30); ctx.fill(); } text(ctx, s, r.x + r.w / 2, r.y + r.h / 2 - 3 + (down ? 3 : 0), 42, '#fff8ea', r.w - 44, '#8c1f10', d); }

// ---------- 背景：烤在画布上，每帧整张贴 ----------
const HUE = [['#37a198', '#1c6764', '#145452'], ['#e27a55', '#a8452f', '#8c3524'], ['#4a72c4', '#28448a', '#1e3570'], ['#eab03c', '#b97f1a', '#9a6510'], ['#a0609a', '#653568', '#502653']];
const layer = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, reuse = (c, w, h) => { if (!c) return layer(w, h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } return c; };      // 尺寸变了也用同一张，不新建
let room = null, kRoom = '', big = null, kBig = '', mini = null, kMini = '';
function bakeRoom(w, h) {
  const hue = S.big && S.big.st !== 'in' ? S.round : S.hue, k = [w, h, hue % 5, S.L.floor | 0, S.L.cx | 0, !!sprite('plank')].join(); if (k === kRoom) return; kRoom = k; room = reuse(room, w, h); const c = room.getContext('2d'), p = HUE[hue % 5], L = S.L, fy = m.oy + (L.floor - 46) * m.s, cx = m.ox + L.cx * m.s, cy = m.oy + (L.top + L.floor) / 2 * m.s, u = m.s;
  c.globalAlpha = 1; const g = c.createLinearGradient(0, 0, 0, fy); g.addColorStop(0, p[0]); g.addColorStop(1, p[1]); c.fillStyle = g; c.fillRect(0, 0, w, h);
  const step = 72 * u, x0 = ((cx - step / 2) % step) - step; c.fillStyle = p[2]; for (let x = x0; x < w + step; x += step) { c.globalAlpha = 0.5; c.fillRect(Math.round(x), 0, Math.max(1, 3 * u), fy); } c.fillStyle = '#ffffff'; for (let x = x0; x < w + step; x += step) { c.globalAlpha = 0.1; c.fillRect(Math.round(x + 3 * u), 0, Math.max(1, 3 * u), fy); } c.globalAlpha = 1;
  const l = c.createRadialGradient(cx, cy, 0, cx, cy, 700 * u); l.addColorStop(0, 'rgba(255,244,214,.62)'); l.addColorStop(0.42, 'rgba(255,240,205,.24)'); l.addColorStop(1, 'rgba(255,240,205,0)'); c.fillStyle = l; c.fillRect(0, 0, w, fy); const v = c.createRadialGradient(cx, cy, 500 * u, cx, cy, 1150 * u); v.addColorStop(0, 'rgba(20,12,10,0)'); v.addColorStop(1, 'rgba(20,12,10,.5)'); c.fillStyle = v; c.fillRect(0, 0, w, fy);
  c.fillStyle = '#c98a4e'; c.fillRect(0, fy, w, h - fy); const e = sprite('plank'); if (e) { const pw = 900 * u, ph = e[4] / e[7] * u; for (let j = 0, y = fy; y < h; j++, y += ph * 0.97) for (let x = cx - pw * (3 + [0.18, 0.62, 0.4, 0.86, 0.02][j % 5]); x < w; x += pw) if (x + pw > 0) c.drawImage(imageOf(e), e[1], e[2], e[3], e[4], x, y, pw + 1, ph); }
  const s = c.createLinearGradient(0, fy, 0, h); s.addColorStop(0, 'rgba(60,28,12,.42)'); s.addColorStop(min(0.5, 26 * u / max(1, h - fy)), 'rgba(60,28,12,.05)'); s.addColorStop(min(0.9, 130 * u / max(1, h - fy)), 'rgba(60,28,12,.12)'); s.addColorStop(1, 'rgba(40,16,8,.72)'); c.fillStyle = s; c.fillRect(0, fy, w, h - fy);
}
// 压轴的布景：地球和北斗在夜空里，长城在山上
function bakeBig(w, h, id) {
  const k = [w, h, id, S.L.floor | 0, S.L.shelf | 0, !!sprite('hill1')].join(); if (k === kBig) return; kBig = k; big = reuse(big, w, h); const c = big.getContext('2d'), u = m.s, fy = m.oy + (S.L.floor - 46) * u, cx = m.ox + S.L.cx * u, day = id === 'wall' || id === 'rainbow', g = c.createLinearGradient(0, 0, 0, fy); c.globalAlpha = 1; g.addColorStop(0, day ? '#4fa8d8' : '#10143c'); g.addColorStop(0.7, day ? '#bfe6e0' : '#2f3a86'); g.addColorStop(1, day ? '#ffe9b8' : '#6a5fb0'); c.fillStyle = g; c.fillRect(0, 0, w, h);
  if (day) { const put = (n, x, y, s) => { const e = sprite(n); if (e) { const z = s * u / e[7]; c.drawImage(imageOf(e), e[1], e[2], e[3], e[4], cx + x * u - e[5] * z, fy + y * u - e[6] * z, e[3] * z, e[4] * z); } }; c.fillStyle = '#6fae62'; c.fillRect(0, fy - 20 * u, w, h); put('hill1', -210, -40, 1.05); put('hill1', 330, -20, 0.9); put('hill2', 60, 10, 1.25); put('hill2', -330, 50, 1.1); put('hill2', 400, 70, 1.2); put('su', 190, S.L.shelf + 60 - S.L.floor + 46, 1.5); const s = c.createLinearGradient(0, fy, 0, h); s.addColorStop(0, 'rgba(20,50,30,0)'); s.addColorStop(1, 'rgba(14,40,26,.75)'); c.fillStyle = s; c.fillRect(0, fy, w, h - fy); return; }
  const e = c.createRadialGradient(cx, fy * 0.7, 0, cx, fy * 0.7, 620 * u); e.addColorStop(0, 'rgba(150,170,255,.45)'); e.addColorStop(1, 'rgba(150,170,255,0)'); c.fillStyle = e; c.fillRect(0, 0, w, h); let sd = 7; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 110; i++) { const x = r() * w, y = r() * fy, q = (1 + r() * r() * 4.5) * u; c.globalAlpha = 0.3 + r() * 0.6; c.fillStyle = r() < 0.3 ? '#ffe9a8' : '#ffffff'; c.beginPath(); c.arc(x, y, q, 0, TAU); c.fill(); } c.globalAlpha = 1; if (room) c.drawImage(room, 0, fy, w, h - fy, 0, fy, w, h - fy);
}
// 墙上的搁板：掰直的都站上去，站满一排就快到压轴的了
function shelf(ctx) {
  if (S.mode !== 'run' || S.calm) return; const y = S.L.shelf + 9 * S.kick * cos(S.time * 40), W = min(500, S.L.w * 0.96), n = S.shelf.length; at(ctx, m, S.L.cx, y, 0, W / 500, 1); if (!img(ctx, 'shelf')) { ctx.fillStyle = '#c98a4e'; ctx.fillRect(-250, 0, 500, 16); }
  const k = [n, m.s, !!sprite('ball'), S.round, n && !!sprite(S.shelf[n - 1].id + '9')].join(), w = Math.ceil(W * m.s), h = Math.ceil(120 * m.s); if (k !== kMini || (mini && mini.width !== w)) { kMini = k; mini = reuse(mini, w, h); const c = mini.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); S.shelf.forEach((q, i) => toy(c, slotM(i, W), q.h, 1)); }
  if (n) { raw(ctx, 1, 0, 0, 1, 0, 0); ctx.drawImage(mini, Math.round(m.ox + (S.L.cx - W / 2) * m.s), Math.round(m.oy + (y - 118) * m.s)); }
}
export const miniK = h => min(100 / (h.c.up ? h.c.base + h.c.L * (h.n - 1) + h.c.top : 300), 96 / (h.c.up ? 200 : h.c.base + h.c.L * (h.n - 1) + h.c.top)) / h.k;
function slotM(i, W) { const h = S.shelf[i].h, k = miniK(h), sw = W / 5; const x = h.c.up ? 0 : -(h.c.base + h.c.L * (h.n - 1) + h.c.top) / 2 * h.k; for (let j = 0; j < h.n; j++) h.th[j] = 0; S.solve(h); return { s: k * m.s, ox: (sw * (i + 0.5) + x * k) * m.s, oy: (118 - (h.c.up ? 0 : h.c.r * h.k * k)) * m.s }; }

// ---------- 木头玩具 ----------
const FALL = { tower: '#f4e6c6', giraffe: '#f0b429', shrimp: '#ff7a59', question: '#e8452c', lamp: '#2b4a72', train: '#2f8f5b', road: '#56627a', banana: '#ffd52e', cater: '#7cbf3f', dog: '#b5652b', snake: '#2a9d8f', flamingo: '#ff8fab', palm: '#b9783f', chair: '#34507a', cane: '#ffffff', haws: '#e0332b', fish: '#f3e6cf', hose: '#2fa36b', globe: '#3f8fd0', wall: '#c9b28a', dipper: '#ffcf3f', dragon: '#e8452c' };
function block(ctx, h, id, w, l) { if (img(ctx, id)) return; ctx.fillStyle = FALL[h.id] || '#c98a4e'; if (h.c.up) rr(ctx, -w, -l, w * 2, l, min(l, w) * 0.3); else rr(ctx, 0, -w, l, w * 2, min(l, w) * 0.3); ctx.fill(); }
// 画一个玩具。still=1 是搁板上和收尾画面里的静物
export function toy(ctx, q, h, still) {
  const c = h.c, n = h.n, k = h.k, up = c.up, X = still ? 0 : h.x + h.ox, Y = still ? 0 : h.y + h.oy, t = S.time, g = h.gap, r = c.r;
  let top = 0; if (!still) for (let i = 0; i < n; i++) top = max(top, abs(h.kink[i])); const sh = !still && h.left && h.st === 'ask' && !c.big ? sharpest(h) : -9, swell = 0.07 + 0.04 * sin(S.time * 5), pr = !still && S.press && S.press.h === h ? S.press.i : -1;
  if (!c.noball) for (let i = 0; i < n; i++) { const u = h.done[i] || still ? 0 : min(1, abs(h.th[i]) / max(0.01, top)), s = c.star ? k * 1.35 : min(46, r) * k * 0.0135 * (c.ball || 1) * (1 + 0.25 * max(0, h.bump[i])); at(ctx, q, X + h.px[i], Y + h.py[i], 0, s, s); if (!img(ctx, c.star ? 'star' : 'ball')) { ctx.fillStyle = '#e0b072'; ctx.beginPath(); ctx.arc(0, 0, 50, 0, TAU); ctx.fill(); } if (!c.star && (u > 0.25 || h.bump[i] < 0)) { ctx.globalAlpha = min(1, u * u + (h.bump[i] < 0 ? 1 : 0)); if (!img(ctx, 'ballr')) { ctx.fillStyle = '#ff2f1f'; ctx.beginPath(); ctx.arc(0, 0, 50, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1; } }
  const id = h.id, bt = h.bump, breathe = still || !h.left ? 0 : 0.012 * sin(t * 2.6 + h.seed);
  // 底座：竖的顺着底座一起压扁拉高，横的跟着尾巴转
  { const b = 1 + 0.1 * bt[0]; if (up) at(ctx, q, X, Y - c.base * k, 0, k * (b - (g - 1) * 0.3), k * (0.5 + 0.5 * g)); else at(ctx, q, X + h.px[0], Y + h.py[0], h.pa[0], k * g, k * b); if (!img(ctx, id + '0')) { ctx.fillStyle = FALL[id]; if (up) rr(ctx, -r, 0, r * 2, c.base, 16); else rr(ctx, -c.base, -r, c.base, r * 2, 16); ctx.fill(); } }
  const lim = q.s > 0 && !still && !up ? 1 : 0;
  for (let i = 0; i < n - 1; i++) {
    const tp = c.taper[0] + (c.taper[1] - c.taper[0]) * i / max(1, n - 2), b = 1 + 0.13 * bt[i + 1] + (pr === i || pr === i + 1 ? -0.07 : 0) + (sh === i || sh === i + 1 ? swell : 0) + breathe, x = X + h.px[i], y = Y + h.py[i]; if (lim) { const sx = q.ox + x * q.s; if (sx < -160 * q.s || sx > ctx.canvas.width + 160 * q.s) continue; }
    if (up) at(ctx, q, x, y, h.pa[i + 1], k * tp * b, k * g); else at(ctx, q, x, y, h.pa[i + 1], k * g, k * tp * b); block(ctx, h, id + c.seg[i % c.seg.length], r, c.L);
  }
  const b = 1 + 0.08 * bt[n], a = h.pa[n] + h.lag * 0.5; at(ctx, q, X + h.px[n - 1], Y + h.py[n - 1], a, k * b * (up ? 1 - (g - 1) * 0.4 : g), k * b * (up ? g : 1 - (g - 1) * 0.4)); block(ctx, h, id + '9', r * 1.1, c.top); if (c.on) { const j = c.on; at(ctx, q, X + h.px[j - 1], Y + h.py[j - 1], h.pa[j], k, k * g); } face(ctx, h, c, still);
  if (c.bits) for (const [bi, lx, ly, gain, drop] of c.bits) { if (drop && h.nuts) continue; const w = h.pa[n] + h.lag * 0.5, co = cos(w), si = sin(w); at(ctx, q, X + h.px[n - 1] + (lx * co - ly * si) * k, Y + h.py[n - 1] + (lx * si + ly * co) * k, w + h.lag * gain + (still ? 0 : 0.05 * sin(t * 3 + lx)), k, k); img(ctx, bi); }
  if (h.rust >= 0 && !h.done[h.rust]) { const i = h.rust; at(ctx, q, X + h.px[i], Y + h.py[i], (h.pa[i] + h.pa[i + 1]) / 2 + (up ? 0 : Math.PI / 2), k * r / 62, k * r / 62); if (!img(ctx, 'rust')) { ctx.fillStyle = '#9a4a1c'; rr(ctx, -70, -16, 140, 32, 12); ctx.fill(); } }
}
// ---------- 脸 ----------
function face(ctx, h, c, still) {
  const fx = c.face[0], y = c.face[1], ex = c.face[2] * 1.1, r = c.face[3] * 1.2, mood = still === 1 ? 'bliss' : h.mood, t = S.time, sd = h.seed || 0; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.fillStyle = INK; const w = r * 0.36;
  for (const s of [-1, 1]) {
    const x = fx + s * ex; ctx.lineWidth = w;
    if (mood === 'pain') { const j = sin(t * 17 + s) * 0.05; ctx.beginPath(); ctx.moveTo(x - s * r * 0.85, y - r * (0.62 + j)); ctx.lineTo(x + s * r * 0.55, y); ctx.lineTo(x - s * r * 0.85, y + r * (0.62 + j)); ctx.stroke(); }
    else if (mood === 'bliss') { ctx.beginPath(); ctx.arc(x, y + r * 0.35, r * 0.85, 3.5, 5.92); ctx.stroke(); }
    else { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, r * 1.12, 0, TAU); ctx.fill(); ctx.lineWidth = w * 0.6; ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x, y, r * 0.4, 0, TAU); ctx.fill(); }
    if (mood === 'bliss') { ctx.fillStyle = 'rgba(255,92,72,.5)'; ctx.beginPath(); ctx.ellipse(x + s * r * 0.75, y + r * 1.05, r * 0.62, r * 0.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = INK; }
  }
  const my = y + r * 1.35; ctx.lineWidth = w;
  if (mood === 'pain') { const a = r * 0.8, q = sin(t * 9 + sd) * r * 0.08; ctx.beginPath(); ctx.moveTo(fx - a, my + q); ctx.quadraticCurveTo(fx - a * 0.5, my - r * 0.55, fx, my); ctx.quadraticCurveTo(fx + a * 0.5, my + r * 0.55, fx + a, my - q); ctx.stroke(); const d = (t * 0.7 + sd) % 1; ctx.globalAlpha = 1 - d; ctx.fillStyle = '#9fe3ff'; const sx = fx + ex + r * 1.5, sy = y - r * 1.1 + d * r * 2.4; ctx.beginPath(); ctx.moveTo(sx, sy - r * 0.6); ctx.quadraticCurveTo(sx + r * 0.5, sy + r * 0.15, sx, sy + r * 0.32); ctx.quadraticCurveTo(sx - r * 0.5, sy + r * 0.15, sx, sy - r * 0.6); ctx.fill(); ctx.globalAlpha = 1; }
  else if (mood === 'bliss') { const o = !still && h.t > 0.3 && h.t < 1.05 ? 1 : 0; if (o) { ctx.beginPath(); ctx.ellipse(fx, my + r * 0.1, r * 0.3, r * 0.42, 0, 0, TAU); ctx.fill(); } else { ctx.beginPath(); ctx.arc(fx, my - r * 0.45, r * 0.75, 0.35, 2.8); ctx.stroke(); } }
  else { ctx.beginPath(); ctx.ellipse(fx, my + r * 0.25, r * 0.42, r * 0.6, 0, 0, TAU); ctx.fill(); }
}
export { face };

// ---------- 整张画面 ----------
const rayA = Array.from({ length: 12 }, (_, i) => i * TAU / 12);
function rays(ctx, x, y, a, R) { if (a < 0.01) return; at(ctx, m, x, y, S.time * 0.35, 1, 1); ctx.globalAlpha = a; ctx.fillStyle = '#fff1c2'; ctx.beginPath(); for (const w of rayA) { ctx.moveTo(0, 0); ctx.lineTo(cos(w - 0.1) * R, sin(w - 0.1) * R); ctx.lineTo(cos(w + 0.1) * R, sin(w + 0.1) * R); ctx.closePath(); } ctx.fill(); ctx.globalAlpha = 1; }
function plinth(ctx, h, dx, z) { if (!h.c.lift) return; const k = h.k; at(ctx, z || M, S.L.cx + h.off + h.ox + dx, S.L.floor - h.c.lift * k, 0, k, k); img(ctx, 'plinth'); text(ctx, h.c.name, S.L.cx + h.off + h.ox + dx, S.L.floor - (h.c.lift - 90) * k, 38 * k, '#6b3517', 180 * k, null, 1, 0, 1, z || M); }
function shadow(ctx, h) { const c = h.c, f = S.L.floor; if (h.c.big && h.id !== 'wall') return; let x0 = 1e9, x1 = -1e9; if (c.up) { x0 = -c.r * 1.25 * h.k; x1 = c.r * 1.25 * h.k; } else for (let i = 0; i <= h.n; i++) { x0 = min(x0, h.px[i]); x1 = max(x1, h.px[i]); } if (!c.up) x0 = min(x0, h.px[0] - c.base * h.k); const x = h.x + h.ox + (x0 + x1) / 2, w = (x1 - x0) / 2 + 16; at(ctx, M, x + 8, f - c.lift * h.k + (c.lift ? 8 : -2), 0, w / 100, c.lift ? 0.1 : 0.2); ctx.fillStyle = 'rgba(50,22,8,.34)'; ctx.beginPath(); ctx.arc(0, 0, 100, 0, TAU); ctx.fill(); }
// 趁画面站定时提前干活，一帧只干一件、隔两帧一件：图集进显存、烤压轴的布景、把下面几句词先排一遍。换场那一下就不用现做
let beat = 0;
function prepare(ctx, hud, cv) {
  if (++beat % 3) return; if (S.big) { const b = S.big, i = b.st === 'ask' && b.t > 0.25 ? 0 : (b.st === 'back' && b.t > 0.2) || (b.st === 'end' && b.t > 1.3) ? 1 : -1; if (i >= 0) { const f = frameOf(hud); bakeShot(i, f.iw, f.ih, b.id); } return; } if (S.lab) { upload(ctx); return; } if (S.calm ? S.calm.t < 0.9 : !(S.toys.length && S.toys.every(h => h.st === 'ask' && h.t > 0.3))) return;
  if (upload(ctx)) return; const k = kBig; if (!S.calm && S.i >= S.plan.length - 1) { bakeBig(cv.width, cv.height, bigId()); if (k !== kBig) return; } rehearse(ctx, hud);
}
export function render(ctx, app, hud) {
  m = app.mat; V = app.view; FONT = app.font; const cv = app.canvas, L = S.L; ctx.globalAlpha = 1; bakeRoom(cv.width, cv.height); prepare(ctx, hud, cv); raw(ctx, 1, 0, 0, 1, 0, 0); if (!(S.big && S.big.in >= 1)) ctx.drawImage(room, 0, 0); if (S.big) { bakeBig(cv.width, cv.height, S.big.id); ctx.globalAlpha = S.big.in; ctx.drawImage(big, 0, 0); ctx.globalAlpha = 1; }
  const cam = S.cam, z = cam.z * (1 + 0.035 * S.punch), sh = S.shake, sx = sin(S.time * 71) * sh * 0.7, sy = sin(S.time * 57 + 1) * sh; M.s = m.s * z; M.ox = m.ox + (L.cx - cam.x * z + sx) * m.s; M.oy = m.oy + (L.floor - (L.floor - cam.y) * z + sy) * m.s;
  setDraw(m, M, V, FONT); if (!S.lab && !S.big) shelf(ctx); const set = S.lab ? S.lab.toys : S.big ? [S.big.h] : S.toys, f = set[0]; if ((f || S.lab) && S.rays > 0) { const p = toScreen(S.big || !f ? L.cx : f.x, 0); rays(ctx, S.big || !f || !f.c.up ? L.cx : p.x, (L.top + L.floor) / 2 + 40, min(1, S.rays * 1.4) * 0.3, 1100); }
  if (S.big) drawBig(ctx, 0); for (const h of S.out) { plinth(ctx, h, -900 * soft(h.t / 0.42)); const u = soft(h.t / 0.5), k = miniK(h), i = S.shelf.length, W = min(500, L.w * 0.96), sxx = L.cx - W / 2 + W / 5 * (i + 0.5), z1 = (1 + (k - 1) * u) * (S.big ? 1 - u * u * 0.96 : 1), ax = h.c.up ? 0 : (h.px[0] - h.c.base * h.k + h.px[h.n]) / 2, x = L.cx + h.off * (1 - u) + (sxx - L.cx) * u, y = L.floor + (L.shelf - L.floor) * u - sin(u * Math.PI) * 120, q = { s: m.s * (cam.z + (1 - cam.z) * u) * z1 }; q.ox = m.ox + x * m.s - ax * q.s; q.oy = m.oy + y * m.s - (h.c.up ? 0 : h.c.r * h.k * q.s); toy(ctx, q, h, 1); if (h.nuts) { ctx.globalAlpha = 1 - u; for (const n of h.nuts) { at(ctx, M, n.x, n.y, n.r, 1, 1); img(ctx, 'coco'); } ctx.globalAlpha = 1; } }
  for (const h of set) { plinth(ctx, h, 0); shadow(ctx, h); if (S.big || h.act !== undefined) drawActs(ctx, h, 0); toy(ctx, M, h); drawActs(ctx, h, 1); }
  if (S.lab && S.lab.paint) S.lab.paint(ctx, M); if (S.big) drawBig(ctx, 1); marks(ctx); drawFx(ctx, M); pops(ctx); if (S.flash > 0) { raw(ctx, 1, 0, 0, 1, 0, 0); ctx.globalAlpha = min(0.34, S.flash * 0.4); ctx.fillStyle = '#fff6dc'; ctx.fillRect(0, 0, cv.width, cv.height); ctx.globalAlpha = 1; }
  if (S.lab) { word(ctx); return; } if (S.calm) { ending(ctx, hud); return; } word(ctx); caption(ctx, hud); hand(ctx);
}
// 酸痛的地方发红：越弯越红，一眼能比出来。红光先烤成一小张图
let glow = null;
function sore(ctx, h) {
  if (h.c.big || !h.left || h.st === 'crack' || h.st === 'hold') return; if (!glow) { glow = layer(96, 96); const c = glow.getContext('2d'), g = c.createRadialGradient(48, 48, 0, 48, 48, 48); g.addColorStop(0, 'rgba(255,40,16,.95)'); g.addColorStop(0.45, 'rgba(255,48,20,.55)'); g.addColorStop(1, 'rgba(255,60,30,0)'); c.fillStyle = g; c.fillRect(0, 0, 96, 96); }
  let top = 0; for (let i = 0; i < h.n; i++) top = max(top, stiff(h, i)); const r = min(84, max(46, h.c.r * 1.15)) * h.k; for (let i = 0; i < h.n; i++) { const u = stiff(h, i) / top, a = u * u * u * u * (0.62 + 0.2 * (u > 0.99 ? sin(S.time * 5) : 0)); if (a < 0.06) continue; at(ctx, M, jx(h, i), jy(h, i), 0, 1, 1); ctx.globalAlpha = a; ctx.drawImage(glow, -r, -r, r * 2, r * 2); } ctx.globalAlpha = 1;
}
// 最弯的那节冒红闪电：第一轮一直给，后面只在卡住时给
function marks(ctx) {
  for (const h of S.toys) sore(ctx, h); for (const h of S.toys) { if (!h.left || h.st === 'crack' || h.st === 'in') continue; const i = sharpest(h), show = S.round === 1 && S.i < 3 ? 1 : h.red > 0 || S.idle > 5 ? 0.9 : 0; if (!show || i < 0) continue; const x = jx(h, i), y = jy(h, i), s = h.kink[i] < 0 ? 1 : -1, a = (h.pa[i] + h.pa[i + 1]) / 2 + (h.c.up ? (s > 0 ? 0 : Math.PI) : (s > 0 ? -Math.PI / 2 : Math.PI / 2)), r = h.c.r * h.k * 0.9 + 16, p = 0.5 + 0.5 * sin(S.time * 9); at(ctx, M, x, y, a, 1, 1); ctx.strokeStyle = '#ff3b24'; ctx.lineCap = 'round'; ctx.lineWidth = 9; ctx.globalAlpha = show * (0.55 + 0.45 * p); ctx.beginPath(); for (const w of [-0.55, 0, 0.55]) { const q = r + 8 * p; ctx.moveTo(cos(w) * q, sin(w) * q); ctx.lineTo(cos(w) * (q + 26), sin(w) * (q + 26)); } ctx.stroke(); ctx.globalAlpha = 1; }
}
function pops(ctx) { for (const p of S.pops) { const u = p.t, s = p.s * back(u / 0.12) * (1 - 0.25 * soft((u - 0.75) / 0.4)), a = 1 - soft((u - 0.8) / 0.35); at(ctx, M, p.x + p.v * min(1, u * 3), p.y - 14 * u, p.r, s, s); ctx.globalAlpha = max(0, a); if (!img(ctx, 'ka')) { ctx.globalAlpha = 1; text(ctx, '咔', p.x + p.v * min(1, u * 3), p.y, 92 * s, '#fff8ea', 0, '#b3261a', 1, p.r, a, M); } ctx.globalAlpha = 1; } }
function word(ctx) {
  const w = S.word; if (!w) return; const u = w.t, s = (w.big ? 1.25 : w.one ? 1 : 0.78) * (u < 0.07 ? 1.6 - 0.72 * u / 0.07 : 0.88 + 0.12 * back((u - 0.07) / 0.16)), a = min(1, 0.45 + u / 0.05) * (1 - soft((u - 0.95) / 0.3)), x = clamp(w.x, S.L.cx - S.L.w / 2 + 130, S.L.cx + S.L.w / 2 - 130); at(ctx, m, x, w.y, -0.07, s, s); ctx.globalAlpha = max(0, a); if (!img(ctx, 'ba')) { ctx.globalAlpha = 1; text(ctx, '吧！', x, w.y, 190 * s, '#ffcf3f', 0, '#b3261a', 1, -0.07, a); } ctx.globalAlpha = 1;
}
const SAY = { globe: ['地轴歪了二十三度半，转着硌得慌', '地球掰正了！', '再掰回去！', '还是歪着好'], wall: ['趴了两千年，哪儿都僵', '从山海关，一路响到嘉峪关', '', ''], rainbow: ['弯着腰站了一辈子，酸', '彩虹掰直了！', '再掰回去！', '又能当滑梯了'], dipper: ['当了几十亿年的勺子，手酸', '北斗七星，直了！', '再掰回去！', '勺子回来了'] };
const END = { globe: ['我把地球掰正了', '又掰回去了'], wall: ['长城直了', '从山海关，一路响到嘉峪关'], rainbow: ['我把彩虹掰直了', '滑梯没了，又掰回去了'], dipper: ['我把北斗七星掰直了', '找不着北，又掰回去了'] };
const PAL = { globe: ['冬天呢？', '夏天呢？', '下雪了！', '出太阳了！'], wall: ['山海关', '嘉峪关'], rainbow: ['滑梯呢？', '这是条杠', '还能滑！', '好看！'], dipper: ['北在哪边？', '哦，在那儿'] };      // 和 acts.js 里配角的词一致，只用来提前排版
// 一句新台词头一次排版描边最费时，趁站定时把接下来会说的先排一遍，一帧一句，马上被背景盖住
const soon = []; let kSoon = '';
const guestLines = id => { for (const p of CAST[id].pain) soon.push([p, 50]); soon.push([CAST[id].name, 32]); };
function rehearse(ctx, hud) {
  const c = S.calm, k = S.round + '.' + S.i + !!c; if (k !== kSoon) { kSoon = k; soon.length = 0;
    if (c) { const h = HINT[twist(S.round + 1)]; if (h) soon.push([h, 50]); guestLines(c.plan[0]); }
    else { const id = S.plan[S.i + 1]; for (const h of S.toys) { for (const j of h.c.joy) soon.push([j, 58]); soon.push(['一口气响了 ' + h.n + ' 节', 32]); } if (id) guestLines(id); else { const b = bigId(); for (const t of SAY[b]) if (t) soon.push([t, 50]); soon.push(['压轴：' + BIG[b].name, 32]); for (const t of PAL[b]) soon.push([t, 38]); soon.push([END[b][0], 66], [END[b][1], 48], ['下一轮', 42], ['捋一条龙', 42]); } } }
  const q = soon.shift(); if (q) text(ctx, q[0], hud.cx, hud.y, q[1], '#fff8ea', hud.w);
}
function caption(ctx, hud) {
  const f = S.toys[0], y = hud.y, b = S.big; let t = '', sub = '', k = 1;
  if (b) { const N = SAY[b.id]; t = b.st === 'in' || b.st === 'ask' || b.st === 'crack' ? N[0] : b.st === 'oops' ? N[1] : b.st === 'back' || b.st === 'return' ? N[2] : b.id === 'wall' ? N[1] : N[3]; sub = b.st === 'ask' || b.st === 'in' ? '压轴：' + BIG[b.id].name : ''; }
  else if (S.say) { t = S.say.s; k = back(S.say.t / 0.2); sub = S.say.one && S.say.t > 0.2 ? '一口气响了 ' + S.say.n + ' 节' : ''; if (sub && S.streak > 1) sub += '，连着 ' + S.streak + ' 位'; }
  else if (f && S.toys.some(h => h.left)) { const hot = S.toys.find(h => h.red && h.left && h.st === 'ask'); t = hot ? '卡在红的这一节了' : S.tip > 0 && S.hint ? S.hint : f.c.pain[f.line]; sub = hot ? '还有 ' + hot.left + ' 节' : f.odd ? f.odd + f.c.name : S.toys[1] ? f.c.name + '和' + S.toys[1].c.name : f.c.name; if (S.open > 0 && S.i === 0 && !S.touched) { icon(ctx, 'title', hud.cx, hud.y - 14, min(1, hud.w / 600)); if (!sprite('title')) text(ctx, '咔吧一下', hud.cx, hud.y - 14, 120, '#ffcf3f', hud.w); text(ctx, S.total ? '你已经咔了 ' + S.total + ' 声' : '点最弯的那一节', hud.cx, hud.cap + 8, 46, '#fff8ea', hud.w); return; } }
  if (sub) text(ctx, sub, hud.cx, y - 56, 32, '#ffe2a6', hud.w); if (t) text(ctx, t, hud.cx, y + 10, S.say ? 58 : 50, '#fff8ea', hud.w, INK, k);
}
function hand(ctx) {
  if (S.press || S.calm) return; const b = S.big; let x, y; if (b) { if (!((b.st === 'ask' && b.t > 0.8) || (b.st === 'back' && b.t > 1))) return; const h = b.h, i = b.id === 'rainbow' ? h.n >> 1 : b.st === 'back' ? 0 : sharpest(h); [x, y] = [jx(h, max(0, i)), jy(h, max(0, i))]; }
  else { const wait = S.round === 1 ? S.i === 0 && !S.touched ? 0.7 : 2.6 : S.touched ? 6 : 2.6; if (S.idle < wait) return; let t = null, v = 0; for (const h of S.toys) if (h.st === 'ask') { const i = sharpest(h), s = stiff(h, i); if (s > v) { v = s; t = [h, i]; } } if (!t) return; [x, y] = [jx(t[0], t[1]), jy(t[0], t[1])]; }
  const p = toScreen(x, y), c = S.time * 1.5 % 1, d = c < 0.32 ? 1 - soft(c / 0.32) : c < 0.5 ? 0 : soft((c - 0.5) / 0.5); base(ctx, m); if (c > 0.3 && c < 0.7) { ctx.globalAlpha = 1 - (c - 0.3) / 0.4; ctx.strokeStyle = '#fff8e4'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(p.x, p.y, 20 + (c - 0.3) * 130, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; } icon(ctx, 'hand', p.x + 8 + d * 26, p.y + 6 + d * 30, 0.66 - 0.05 * (1 - d), 0.92);
}
// 收尾：两张合影，左边是来的时候，右边是掰完以后。各自先烤成一张图，再像盖章一样拍上去
const wide = c => c.base + c.L * (c.n - 1) + c.top, shots = [null, null]; let kShot = ['', ''];
function pose(id, was) { const c = CAST[id] || BIG[id], h = make(c, id, 1); if (was) h.th.set(was); h.mood = was ? 'pain' : 'bliss'; h.seed = 1; h.t = 9; solve(h); return h; }
const ends = h => { let a = 0, b = 0, t = 0, d = 0; for (let i = 0; i <= h.n; i++) { a = min(a, h.px[i]); b = max(b, h.px[i]); t = min(t, h.py[i]); d = max(d, h.py[i]); } if (!h.c.up) a = min(a, h.px[0] - h.c.base); return [a, b, t, d]; };
function frameOf(hud) { const W = min(580, S.L.w), y0 = hud.y + 100, w = (W - 14) / 2, h = min(S.L.floor - 92 - y0, w * 2.05); return { y0, w, h, iw: w - 22, ih: h - 78 }; }
function bakeShot(i, w, h, id) {
  const k = [i, id, S.round, S.from, S.plan.join('.'), w | 0, h | 0, m.s].join(); if (kShot[i] === k) return; kShot[i] = k; const s = m.s, W = Math.ceil(w * s), H = Math.ceil(h * s), cv = shots[i] = reuse(shots[i], W, H), c = cv.getContext('2d'), fy = 0.84 * h; raw(c, 1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
  // 背景直接从刚才的大场面里裁一块，缩一半
  { const z = 0.5, sw = w / z * s, sh = h / z * s, gx = m.ox + S.L.cx * s - sw / 2, gy = m.oy + (S.L.floor - 46) * s - fy / z * s, x = max(0, gx), y = max(0, gy); c.fillStyle = '#28448a'; c.fillRect(0, 0, W, H); if (big) c.drawImage(big, x, y, min(sw, big.width - x), min(sh, big.height - y), 0, 0, W, H); }
  const q = (x, y, z) => ({ s: z * s, ox: x * s, oy: y * s });
  if (i) { c.fillStyle = '#fff1c2'; c.globalAlpha = 0.24; c.beginPath(); for (const a of rayA) { const x = W / 2, y = H * 0.4, R = H; c.moveTo(x, y); c.lineTo(x + cos(a - 0.12) * R, y + sin(a - 0.12) * R); c.lineTo(x + cos(a + 0.12) * R, y + sin(a + 0.12) * R); c.closePath(); } c.fill(); c.globalAlpha = 1; } else { c.fillStyle = 'rgba(46,40,58,.42)'; c.fillRect(0, 0, W, H); }
  // 压轴的站中间
  const b = pose(id, i ? null : BIG[id].pose.map(v => v * Math.PI / 180)), e = ends(b), A = S.shelf.filter(o => o.h.c.up), B = S.shelf.filter(o => !o.h.c.up), low = B.length ? Math.ceil(B.length / 2) * 46 : 0;
  if (id === 'globe') { const z = min(w * 0.94 / 500, h * 0.62 / 640), t = q(w / 2, fy - 150 * z - 40, z); at(c, t, 0, 0, 0, 1, 1); img(c, 'globe0'); toy(c, t, b, 2 - i); at(c, t, b.px[b.n], b.py[b.n] + 6, b.pa[b.n], 1, 1); img(c, 'pin'); }
  else { const z = id === 'wall' ? 0.42 : w * 0.94 / (e[1] - e[0] + (id === 'dipper' ? 150 : 60)), x = id === 'wall' ? w - 14 - b.px[b.n] * z : w / 2 - (e[0] + e[1]) / 2 * z, y = h * (id === 'wall' ? 0.4 : 0.3) - (e[2] + e[3]) / 2 * z; toy(c, q(x, y, z), b, 2 - i); }
  // 客人站前面：高的一排，长的趴最前
  const n = A.length, slot = w / max(1, n), tall = h * (id === 'globe' ? 0.34 : 0.42); A.forEach((o, j) => { const g = pose(o.id, i ? null : o.h.was), z = min(tall / wide(g.c), slot * (n > 2 ? 0.96 : 0.62) / 210), r = ends(g), e1 = (g.c.r * 1.3 + 14) * z; let x = slot * (n === 1 ? 0.3 : j + 0.5) - (i ? 0 : (r[0] + r[1]) / 2 * z * 0.7); if (!i) x = max(4 - r[0] * z + e1, min(w - 4 - r[1] * z - e1, x)); toy(c, q(x, h - 14 - low, z), g, 2 - i); });
  B.forEach((o, j) => { const g = pose(o.id, i ? null : o.h.was), row = Math.floor(j / 2), two = j % 2 || j + 1 < B.length, z = w * (two ? 0.46 : 0.7) / wide(g.c), r = ends(g), y = h - 16 - (Math.ceil(B.length / 2) - 1 - row) * 46; toy(c, q((two ? (j % 2 ? 0.75 : 0.25) : 0.5) * w - (r[0] + r[1]) / 2 * z, y - (r[3] + (g.c.foot || g.c.r)) * z, z), g, 2 - i); });
  // 掰正以后，总有人不高兴
  const cry = { globe: '冬天呢？', dipper: '北呢？', rainbow: '滑梯呢？' }[id]; if (i && cry) { const r = cry.length * 14 + 12, t = q(r + 8, 42, 1); base(c, t); c.fillStyle = '#fff8ea'; c.beginPath(); c.ellipse(0, 0, r, 25, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-r * 0.5, 14); c.lineTo(-r * 0.1, 20); c.lineTo(-r * 0.5, 40); c.fill(); text(c, cry, 0, 2, 28, '#b3261a', 0, null, 1, 0, 1, t); }
}
function ending(ctx, hud) {
  const u = S.calm.t, L = S.L, { y0, w, h, iw, ih } = frameOf(hud); raw(ctx, 1, 0, 0, 1, 0, 0); ctx.globalAlpha = 0.55 * S.dim; ctx.fillStyle = '#1d0f1c'; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height); ctx.globalAlpha = 1;
  bakeShot(u < 0.1 ? 0 : 1, iw, ih, S.calm.id); const T = END[S.calm.id], a = soft((u - 0.1) / 0.3); text(ctx, T[0], hud.cx, hud.y - 30, 66, '#ffcf3f', hud.w, INK, 1, 0, a); text(ctx, T[1], hud.cx, hud.y + 48, 48, '#fff8ea', hud.w, INK, 1, 0, a);
  for (let i = 0; i < 2; i++) { const t = u - 0.2 - 0.55 * i; if (t < 0 || !shots[i]) continue; const k = 1 + 0.5 * (1 - back(t / 0.22)), r = (i ? 0.022 : -0.022) + 0.004 * sin(S.time * 1.3 + i * 2), x = L.cx + (i ? 1 : -1) * (w + 14) / 2, y = y0 + h / 2; at(ctx, m, x, y, r, k, k); ctx.fillStyle = 'rgba(20,8,8,.4)'; rr(ctx, -w / 2 + 5, -h / 2 + 9, w, h, 14); ctx.fill(); ctx.fillStyle = '#fff6e2'; rr(ctx, -w / 2, -h / 2, w, h, 14); ctx.fill(); ctx.drawImage(shots[i], -iw / 2, -h / 2 + 11, iw, ih); if (t < 0.25) { ctx.globalAlpha = 1 - t / 0.25; ctx.fillStyle = '#ffffff'; ctx.fillRect(-iw / 2, -h / 2 + 11, iw, ih); ctx.globalAlpha = 1; } text(ctx, i ? '掰后' : '掰前', x - sin(r) * (h / 2 - 34) * k, y + (h / 2 - 34) * k, 42, i ? '#d83a22' : '#7d6a5c', 0, null, k, r); }
  const b = soft((u - 1.2) / 0.35), y1 = y0 + h; text(ctx, '这一轮咔了 ' + S.calm.sum + ' 声，累计 ' + S.total + ' 声', hud.cx, y1 + 38, 36, '#ffe2a6', hud.w, INK, 1, 0, b); text(ctx, S.calm.next, hud.cx, y1 + 84, 32, '#fff8ea', hud.w, INK, 1, 0, b);
}
