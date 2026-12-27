// 每个角色松快以后的小动作，和压轴场面里的配角。
import { S } from './game.js';
import { burst } from './fx.js';
import { audio } from './audio.js';
import { at, img, text, soft, back, clamp, face } from './draw.js';
import { base, sprite, imageOf } from './sprites.js';
const sin = Math.sin, cos = Math.cos, min = Math.min, max = Math.max, abs = Math.abs;
let m, M, V; export function setDraw(a, b, c) { m = a; M = b; V = c; }
// 头部坐标里的一点，换成场景坐标
export function local(h, lx, ly) { const i = h.n - 1, a = h.pa[h.n], c = cos(a), s = sin(a), k = h.k; return { x: h.x + h.ox + h.px[i] + (lx * c - ly * s) * k, y: h.y + h.oy + h.py[i] + (lx * s + ly * c) * k, a }; }
const HOP = { shrimp: 46, question: 64, dog: 34, cater: 16, haws: 24, flamingo: 26, cane: 30, banana: 34, giraffe: 10, tower: 8 };
const once = (h, k, t) => { if (h.act < t || (h.did || (h.did = {}))[k]) return false; h.did[k] = 1; return true; };
export function stepAct(h, dt) {
  h.act += dt; const a = h.act, id = h.id; if (h.st !== 'bliss') { h.oy *= Math.exp(-dt * 14); return; }
  // 一阵舒服从脚底滚到头顶
  for (let i = 0; i <= h.n; i++) if (once(h, 'r' + i, 0.6 + i * 0.045)) h.bump[i] = max(h.bump[i], 0.75);
  const g = HOP[id] || 0, u = a - 0.62; h.oy = g && u > 0 && u < 0.9 ? -abs(sin(u / 0.45 * Math.PI)) * g * (u < 0.45 ? 1 : 0.55) : 0; if (g > 20 && once(h, 'd1', 1.07)) burst('dust', h.x, S.L.floor - h.c.lift, 6);
  const p = local(h, 0, 0);
  if (id === 'hose' && u > 0) { const q = local(h, 122, 0); burst('water', q.x, q.y, 2); }
  else if (id === 'train') { const q = local(h, 114, -84); if (once(h, 'p' + Math.floor(a * 9), 0.6)) burst('puff', q.x, q.y, 1); h.ox = u > 0 ? sin(u * 22) * 4 : 0; }
  else if (id === 'palm') { if (once(h, 'nut', 0.55)) { h.nuts = h.c.bits.map(([, x, y]) => { const q = local(h, x, y); return { x: q.x, y: q.y, vx: x * 1.6, vy: -120, r: 0 }; }); } if (h.nuts) for (const n of h.nuts) { n.vy += 2400 * dt; n.x += n.vx * dt; n.y += n.vy * dt; n.r += n.vx * dt * 0.03; if (n.y > S.L.floor - 20 && n.vy > 0) { n.y = S.L.floor - 20; n.vy *= -0.42; n.vx *= 0.8; } } }
  else if (id === 'chair') h.ox = u > 0 ? sin(u * 7) * 46 * Math.exp(-u * 1.2) : 0;
  else if (['banana', 'haws', 'cane', 'fish', 'snake', 'flamingo'].includes(id)) { if (once(h, 'g', 0.62)) burst('glint', h.x + (h.c.up ? 0 : (h.px[0] + h.px[h.n]) / 2), h.y + (h.py[0] + h.py[h.n]) / 2, 9, 0, h.c.up ? 1.2 : 1.8); }
}
function road(ctx, h, u, front) {      // 开到大巴那一段的画在大巴后面，别从它脸上压过去； 桥上的车：堵着的时候一辆挨一辆，直了就一辆接一辆开走
  for (let i = 0; i < h.n - 1; i++) { let s = i + 0.5; const go = u - (h.n - 2 - i) * 0.09; if (go > 0) s += go * go * 16 + go * 2; const j = min(h.n - 1, Math.floor(s)), f = s - j; if (s > h.n + 6 || (s > h.n - 1) === !!front) continue; const a = h.pa[j + 1], L = h.c.L * h.k * h.gap, x = h.x + h.ox + h.px[j] + cos(a) * L * f + sin(a) * 26, y = h.y + h.oy + h.py[j] + sin(a) * L * f - cos(a) * 26 - (h.left ? abs(sin(S.time * 7 + i * 2)) * 2 : 0); at(ctx, M, x, y, a, h.k, h.k); img(ctx, 'car' + (1 + i % 3)); }
}
export function drawActs(ctx, h, front) {
  const a = h.act === undefined ? -1 : h.act, u = a - 0.62, id = h.id;
  if (id === 'road') road(ctx, h, u, front);
  if (id === 'lamp' && !front && a > 0.55 && h.st === 'bliss') { const p = local(h, 0, -44), k = min(1, (a - 0.55) * 6) * (a < 0.72 && a > 0.62 ? 0.4 : 1), f = S.L.floor; base(ctx, M); ctx.fillStyle = '#fff0aa'; for (let q = 0; q < 3; q++) { const y = p.y + (f - p.y) * (1 - q * 0.3), w = 60 + 240 * (1 - q * 0.3); ctx.globalAlpha = k * 0.24; ctx.beginPath(); ctx.moveTo(p.x - 60, p.y); ctx.lineTo(p.x + 60, p.y); ctx.lineTo(p.x + w, y); ctx.lineTo(p.x - w, y); ctx.closePath(); ctx.fill(); } ctx.globalAlpha = 1; }
  if (!front) return;
  if (id === 'giraffe' && u > -0.1 && u < 0.62 && h.st === 'bliss') { const p = local(h, 112, -34), k = u < 0 ? back((u + 0.1) / 0.1) : 1 - 0.28 * Math.floor(u / 0.2); at(ctx, M, p.x, p.y, -0.2 + 0.12 * sin(S.time * 32), k, k); img(ctx, 'leaf'); }
  if (id === 'tower' && u > 0 && u < 1 && h.st === 'bliss') { const p = local(h, 0, -196); base(ctx, M); ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = u * 1.7 - i * 0.28; if (q <= 0 || q > 1) continue; ctx.globalAlpha = 1 - q; for (const s of [0, Math.PI]) { ctx.beginPath(); ctx.arc(p.x, p.y + 26, 60 + q * 90, s - 0.5, s + 0.5); ctx.stroke(); } } ctx.globalAlpha = 1; }
  if (h.nuts) for (const n of h.nuts) { at(ctx, M, n.x, n.y, n.r, 1, 1); img(ctx, 'coco'); }
}

// ---------- 压轴 ----------
const ORN = [['sp', -236, -470, 0.96], ['su', 232, -500, 1], ['au', 262, -250, 0.95], ['wi', -262, -230, 0.95]];
// 配角按屏幕坐标站，镜头拉远时它们不跟着变小
function pal(ctx, id, x, y, u, mood, say, flip) { if (u <= 0) return; const hop = abs(sin(S.time * (mood === 'pain' ? 9 : 6))) * (mood === 'pain' ? 9 : 16), X = x + (1 - back(u)) * flip * 340; at(ctx, m, X, y - hop, sin(S.time * 7) * 0.04, 0.92, 0.92); img(ctx, id); face(ctx, { mood, t: 9, seed: flip }, { face: id === 'peng' ? [0, -124, 23, 13] : [0, -122, 18, 11] }, 0); if (say) { const s = back((u - 0.5) * 3), bx = X - flip * 6, by = y - (id === 'peng' ? 262 : 292); if (s > 0) { base(ctx, m); ctx.fillStyle = '#fff8ea'; ctx.beginPath(); ctx.ellipse(bx, by, (40 + say.length * 17) * s, 42 * s, 0, 0, 6.2832); ctx.fill(); ctx.beginPath(); ctx.moveTo(bx - 14, by + 30); ctx.lineTo(bx + 14, by + 30); ctx.lineTo(bx, by + 62 * s); ctx.fill(); text(ctx, say, bx, by, 38, '#b3261a', 0, null, s, 0, 1, m); } } }
export function drawBig(ctx, front) {
  const b = S.big, h = b.h, L = S.L, id = b.id, gone = b.st === 'oops' || b.st === 'back' || b.st === 'return';
  if (id === 'globe') {
    if (!front) { at(ctx, M, h.x + h.ox, h.y, 0, 1, 1); img(ctx, 'globe0'); ORN.forEach(([k, x, y, s], i) => { const e = b.orn || (b.orn = ORN.map(() => ({ y: 0, v: 0, r: 0 }))), q = e[i]; if (gone) { q.v += 60; q.y = min(1300, q.y + q.v / 60 * (b.t > i * 0.12 || b.st !== 'oops' ? 1 : 0)); q.r += 0.05; } else { q.y += (0 - q.y) * 0.22; q.v = 0; q.r *= 0.8; } const X = h.x + h.ox + x, Y = h.y + y + q.y + sin(S.time * 1.7 + i) * 8, up = back((b.t - 0.2) * 3 + (b.st === 'in' ? 0 : 9)); if (!gone && q.y < 400) { base(ctx, M); ctx.strokeStyle = 'rgba(255,248,230,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(X, V.top - 400); ctx.lineTo(X, Y - 40); ctx.stroke(); } at(ctx, M, X, Y, q.r + sin(S.time * 1.7 + i) * 0.1, s * max(0, up), s * max(0, up)); img(ctx, k); }); }
    else { const p = { x: h.x + h.ox + h.px[h.n], y: h.y + h.py[h.n] }; at(ctx, M, p.x, p.y + 6, h.pa[h.n], 1, 1); img(ctx, 'pin'); const u = b.cry || gone ? (b.st === 'oops' ? (b.t - 0.25) * 3 : 1) : b.st === 'end' ? 1 : 0, mood = b.st === 'end' ? 'bliss' : 'pain'; pal(ctx, 'peng', L.cx - 205, L.floor + 34, u, mood, b.st === 'end' ? '下雪了！' : '冬天呢？', -1); pal(ctx, 'palmy', L.cx + 205, L.floor + 34, u, mood, b.st === 'end' ? '出太阳了！' : '夏天呢？', 1); }
  } else if (id === 'wall' && front) { const p = [h.px[0] - 52, h.py[0] - 150], q = [h.px[h.n - 1] + 84, h.py[h.n - 1] - 226]; for (const [w, s] of [[p, '山海关'], [q, '嘉峪关']]) text(ctx, s, h.x + h.ox + w[0], h.y + w[1], 44, '#fff8ea', 0, '#8c1f10', 1, 0, 1, M); }
  else if (id === 'rainbow' && front) { const u = b.st === 'oops' ? (b.t - 0.25) * 3 : gone || b.st === 'end' ? 1 : 0, e = b.st === 'end'; pal(ctx, 'peng', L.cx - 122, L.floor + 40, u, e ? 'bliss' : 'pain', e ? '还能滑！' : '滑梯呢？', -1); pal(ctx, 'palmy', L.cx + 122, L.floor + 40, u, e ? 'bliss' : 'pain', e ? '好看！' : '这是条杠', 1); }
  else if (id === 'dipper' && front) { const u = b.st === 'oops' ? (b.t - 0.25) * 3 : gone || b.st === 'end' ? 1 : 0; pal(ctx, 'peng', L.cx + 120, L.floor + 34, u, b.st === 'end' ? 'bliss' : 'pain', b.st === 'end' ? '哦，在那儿' : '北在哪边？', 1); }
}
