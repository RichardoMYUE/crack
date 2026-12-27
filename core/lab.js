// 详情页的工作台：一条越养越长的龙，手指顺着脊梁骨捋过去，捋到哪响到哪；也能挑任何一位，拖着拧歪，再一路捋直。
import { S, crackOne, finish, pose, hushPops } from './game.js';
import { CAST, IDS, DRAGON, bit } from './cast.js';
import { make, bend, solve, box } from './spine.js';
import { burst, clearFx } from './fx.js';
import { audio } from './audio.js';
import { stepAct } from './acts.js';
const min = Math.min, max = Math.max, abs = Math.abs, PI = Math.PI, clamp = (v, a, b) => v < a ? a : v > b ? b : v; let STEP = 54;
const count = v => { let n = 0; while (v) { n += v & 1; v >>= 1; } return n; };
export const joints = () => 14 + count(S.dragon);
let b = null;

// ---------- 龙：盘成一个 S，骨节一节节错开着 ----------
// 路线是一条折线，按走过的距离取点；盘着时头在终点，飞起来就绕一大圈再盘回原处
function route() {
  const L = S.L, n = b.n; STEP = 54 * (1 - 0.01 * max(0, n - 24)); const r = 96, len = (n + 1.6) * STEP, w = max(40, (len - 2 * PI * r) / 3), cx = L.cx - 22, cy = (L.top + L.floor) / 2 + 30, x0 = cx - w / 2, x1 = cx + w / 2, pts = []; const put = (x, y) => pts.push([x, y]);
  const row = (a, c, y) => { for (let i = 0; i <= 12; i++) put(a + (c - a) * i / 12, y); }, arc = (x, y, a, d) => { for (let i = 1; i < 14; i++) { const t = a + d * PI * i / 14; put(x + Math.cos(t) * r, y + Math.sin(t) * r); } };
  row(x0, x1, cy + 2 * r); arc(x1, cy + r, PI / 2, -1); row(x1, x0, cy); arc(x0, cy - r, PI / 2, 1); row(x0, x1, cy - 2 * r); const coil = pts.length;
  // 起飞：在台面上空绕两圈，再从尾巴那头钻进去盘好
  const X = L.cx, P = [[x1, cy - 2 * r], [x1 + 90, cy - 2 * r + 6], [X + 318, cy - 90], [X + 190, cy + 130], [X - 90, cy + 40], [X - 316, cy - 110], [X - 130, cy - 300], [X + 180, cy - 210], [X + 316, cy + 60], [X + 120, cy + 260], [X - 200, cy + 60], [X - 330, cy + 130], [x0 - 110, cy + 2 * r - 20], [x0, cy + 2 * r]];
  for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], q = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let j = 1; j <= 14; j++) { const t = j / 14, t2 = t * t, t3 = t2 * t, f = k => 0.5 * (2 * q[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * q[k] + 4 * c[k] - d[k]) * t2 + (3 * q[k] - a[k] - 3 * c[k] + d[k]) * t3); put(f(0), f(1)); } }
  const first = pts.slice(0, coil); for (const p of first) put(p[0], p[1]);
  const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); b.pts = pts; b.at = at; b.end = at[coil - 1]; b.all = at[at.length - 1];
}
const spot = { x: 0, y: 0 };
function where(s) { const { pts, at } = b; s = clamp(s, 0, b.all); let lo = 0, hi = at.length - 1; while (hi - lo > 1) { const q = (lo + hi) >> 1; if (at[q] > s) hi = q; else lo = q; } const t = (s - at[lo]) / max(1e-6, at[hi] - at[lo]); spot.x = pts[lo][0] + (pts[hi][0] - pts[lo][0]) * t; spot.y = pts[lo][1] + (pts[hi][1] - pts[lo][1]) * t; return spot; }
// 第 i 块（0 是尾巴，n 是头）的起点、朝向，已经算上错位
export const bone = { x: 0, y: 0, a: 0, bump: 0 };
export function place(i) {
  const s = b.head - (b.n + 1.6 - 1 - i) * STEP - STEP * 0.6, p = where(s), x = p.x, y = p.y, q = where(s + STEP), a = Math.atan2(q.y - y, q.x - x), d = i ? b.off[i - 1] : 0, w = b.fly ? Math.sin(S.time * 9 - i * 0.55) * 7 : 0; bone.x = x - Math.sin(a) * (d + w); bone.y = y + Math.cos(a) * (d + w); bone.a = a + (i ? b.rot[i - 1] : 0); bone.bump = i ? b.bump[i - 1] : 0; return bone;
}
function tangle() {
  const n = b.n; b.fly = false; b.left = n; b.done = new Uint8Array(n); b.off = new Float32Array(n); b.vo = new Float32Array(n); b.rot = new Float32Array(n); b.vr = new Float32Array(n); b.bump = new Float32Array(n); b.aim = new Float32Array(n); b.turn = new Float32Array(n); b.mood = 'pain'; route(); b.head = b.end;
  for (let i = 0; i < n; i++) { const s = i % 2 ? 1 : -1, k = 0.6 + 0.4 * Math.random(); b.aim[i] = s * 24 * k; b.turn[i] = -s * 0.36 * k; }
}

// ---------- 打开、换人 ----------
export function openLab() {
  S.mode = 'lab'; S.toys = []; S.out = []; S.shelf = []; S.big = null; S.calm = null; S.dim = 0; S.pops.length = 0; S.word = null; S.say = null; S.press = null; S.rays = 0; S.flash = 0; clearFx(); audio.calm(false); Object.assign(S.cam, { x: S.L.cx, z: 1, y: 0 });
  b = S.lab = { id: 'dragon', toys: [], n: joints(), t: 0, idle: 0, run: 0, queue: [], qt: 0, drag: null, tip: '', grew: 0, laps: 0, step }; tangle();
}
export function relayLab() { if (!b || S.lab !== b) return; Object.assign(S.cam, { x: S.L.cx, z: 1, y: 0 }); if (b.id === 'dragon' && !b.fly) { route(); b.head = b.end; } else if (b.h) stand(b.h); }
export function choose(id) {
  if (!b || (id === b.id && id !== 'dragon' && b.h.left)) return; b.queue.length = 0; b.drag = null; b.idle = 0; b.t = 0; S.word = null; S.say = null; S.pops.length = 0; audio.play('slide'); b.id = id;
  if (id === 'dragon') { b.toys = []; b.h = null; b.n = joints(); tangle(); b.slide = 1; return; }
  const c = CAST[id], h = make(c, id, 1); bend(h, 1.4, Math.random); h.off = 0; h.ox = 620; h.oy = 0; h.pitch = 1; h.seed = 3; h.st = 'ask'; h.fix = 1; b.toys = [h]; b.h = h; stand(h); audio.play('ow', h);
}
// 工作台上的玩具底座固定不动，这样捋的时候骨节就在手指底下
function stand(h) { const L = S.L, c = h.c, long = c.base + c.L * (h.n - 1) + c.top; h.k = c.up ? min(1.1, (L.floor - L.top) / long) : min(1.1, L.w / long); h.x = c.up ? L.cx + (c.dx || 0) * h.k : L.cx - long * h.k / 2 + 0; h.y = c.up ? L.floor : L.floor - (c.lift + (c.foot || c.r)) * h.k; }
// 横着的尾巴固定、身子往下垂，垂到台面以下就整个抬起来，别从台子里穿过去
const bx = { x0: 0, x1: 0, y0: 0, y1: 0 };
function lift(h, dt) { if (h.c.up) return; box(h, bx); const top = S.L.floor - (h.c.lift + (h.c.foot || h.c.r)) * h.k, y = max(top - 280, min(top, S.L.floor - h.c.lift * h.k - bx.y1)); h.y += (y - h.y) * min(1, dt * 16); }
export function scramble() { const h = b.h; b.idle = 0; if (!h) { if (!b.left && !b.fly) tangle(); return; } if (h.left) return; bend(h, 1.4, Math.random); for (let i = 0; i < h.n; i++) h.th[i] = 0; reset(h); audio.play('strain'); audio.play('ow', h); }
function reset(h) { h.st = 'ask'; h.mood = 'pain'; h.act = undefined; h.did = null; h.nuts = null; h.oy = 0; S.say = null; b.run = 0; }

// ---------- 手指 ----------
// 骨节在“摆直以后”的位置：不管现在歪成什么样，手指顺着一条直线捋过去就能全部捋到
const axis = (h, i) => { const s = (h.c.base + h.c.L * i) * h.k; return h.c.up ? { x: h.x, y: h.y - s } : { x: h.x + s, y: h.y }; };
export function labDown(p) {
  b.idle = 0; b.run = 0; b.drag = { x: p.x, y: p.y, moved: 0, g: -1 }; const h = b.h; S.touched = true; audio.play('press'); if (!h) { sweep(p, p); return true; }
  if (!h.left && h.st !== 'hold') { let v = 190; for (let i = 0; i < h.n; i++) { const x = h.x + h.px[i + 1], y = h.y + h.py[i + 1], d = Math.hypot(x - p.x, y - p.y); if (d < v) { v = d; b.drag.g = i; } } b.drag.twist = b.drag.g >= 0; } else sweep(p, p); return true;
}
export function labMove(p) {
  const d = b.drag; if (!d) return; b.idle = 0; d.moved += Math.hypot(p.x - d.x, p.y - d.y); if (d.twist) { if (d.moved > 14) twist(p, d); } else sweep(d, p); d.x = p.x; d.y = p.y;
}
// 没拧出多少就松手：弹回去继续笑，不算又歪了
export function labUp() { if (!b) return; const d = b.drag, h = b.h; b.drag = null; if (d && d.twist && h && h.left && slight(h)) { h.done.fill(1); h.left = 0; h.st = 'bliss'; h.mood = 'bliss'; h.t = 1.1; h.kink.fill(0); } }
const slight = h => { for (let i = 0; i < h.n; i++) if (abs(h.to[i]) > 0.14) return false; return true; };
function sweep(a, c) {          // 手指两次上报之间也补上，划得再快也不漏
  const dist = Math.hypot(c.x - a.x, c.y - a.y), n = max(1, Math.ceil(dist / 24)), h = b.h; for (let j = 0; j <= n; j++) { const x = a.x + (c.x - a.x) * j / n, y = a.y + (c.y - a.y) * j / n;
    if (h) { for (let i = 0; i < h.n; i++) { if (h.done[i] || b.queue.includes(i)) continue; const q = axis(h, i), al = h.c.up ? abs(q.y - y) : abs(q.x - x), ac = h.c.up ? abs(q.x - x) : abs(q.y - y); if (al < 26 && ac < 190) b.queue.push(i); } }
    else if (!b.fly) for (let i = 0; i < b.n; i++) { if (b.done[i] || b.queue.includes(i)) continue; const q = where(b.end - (b.n + 0.6 - (i + 1)) * STEP - STEP * 0.6); if (Math.hypot(q.x - x, q.y - y) < 60) b.queue.push(i); } }
}
// 拖着拧：从抓住的那节往底座一节节掰过去，每过一格“嗒”一下
function twist(p, d) {
  const h = b.h, g = d.g, lim = 62 * PI / 180; if (h.left === 0) { reset(h); h.left = h.n; h.done.fill(0); h.kink.set(h.th); h.to.set(h.th); h.taps = 0; }
  for (let it = 0; it < 2; it++) for (let i = g; i >= 0; i--) { const jx = h.x + h.px[i], jy = h.y + h.py[i], ex = h.x + h.px[g + 1], ey = h.y + h.py[g + 1]; let a = Math.atan2(p.y - jy, p.x - jx) - Math.atan2(ey - jy, ex - jx); while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; const old = h.to[i], v = clamp(old + clamp(a, -0.2, 0.2) * 0.5, -lim, lim); h.to[i] = h.th[i] = v; if (Math.floor(v / 0.2) !== Math.floor(old / 0.2) && S.time - (b.tock || 0) > 0.03) { b.tock = S.time; audio.play('rat', abs(v)); S.vibrate('short'); } solve(h); }
  for (let i = 0; i < h.n; i++) h.kink[i] = abs(h.to[i]) < 0.03 ? 0.03 : h.to[i]; h.mood = slight(h) ? 'shock' : 'pain';
}

// ---------- 每帧 ----------
function snap(i) {              // 龙的一节归位
  const p = place(i + 1), k = b.n - b.left, side = k % 2 ? 1 : -1; b.done[i] = 1; b.left--; b.vo[i] = -Math.sign(b.aim[i]) * 260; b.vr[i] = -Math.sign(b.turn[i]) * 6; b.bump[i] = 1; b.run++; S.total++; audio.play('crack', { fam: DRAGON.fam === 'metal' ? ['wood', 'metal'][k % 2] : 'wood', u: k / max(1, b.n - 1), k, pitch: 1 }); burst('chip', p.x, p.y, 4, p.a, side); S.shake = min(8, S.shake + 1.6); S.vibrate('short');
  S.pops.push({ t: 0, x: p.x - Math.sin(p.a) * side * 92, y: p.y + Math.cos(p.a) * side * 92, r: side * 0.1, s: 0.42 + 0.34 * k / b.n, v: 0, k }); if (S.pops.length > 12) S.pops.shift(); if (b.left) return;
  hushPops(); S.freeze = 0.09; S.punch = 1.2; S.shake = 24; S.flash = 0.9; S.rays = 2; S.word = { t: 0, one: true, big: 1, x: S.L.cx, y: S.L.shelf }; audio.play('fin', { fam: 'metal', pitch: 0.92 }); audio.play('who', { id: 'dragon', pitch: 1 }); audio.play('all'); burst('ba', S.L.cx, (S.L.top + S.L.floor) / 2, 40, 0, 1.4); burst('win', S.L.cx, S.L.floor, 36); S.vibrate('long'); b.fly = true; b.t = 0; b.mood = 'bliss'; b.one = b.run >= b.n; b.laps++; S.long = max(S.long, b.run); S.onSave();
}
function step(dt) {
  b.t += dt; b.idle += dt; if (b.grew > 0) b.grew -= dt; if (b.slide > 0) b.slide = max(0, b.slide - dt * 3); const h = b.h; b.qt -= dt;
  while (b.queue.length && b.qt <= 0) { const i = b.queue.shift(); b.qt = 0.034; if (h) { if (h.done[i]) continue; h.st = 'crack'; h.mood = 'shock'; h.taps = 1; b.run++; crackOne(h, i); if (!h.left) { h.st = 'hold'; h.t = 0; } } else if (!b.done[i]) snap(i); }
  if (h) {
    h.t += dt; if (h.act !== undefined) stepAct(h, dt); h.ox *= Math.exp(-dt * 9); pose(h, dt); lift(h, dt); if (h.st === 'crack' && !b.queue.length && h.left && h.t > 0.3) { h.st = 'ask'; h.mood = 'pain'; }
    if (h.st === 'hold' && h.t > 0.17) { const keep = [S.streak, S.best, S.clean]; finish(h); [S.streak, S.best, S.clean] = keep; S.long = max(S.long, b.run); if (!(S.dragon & bit(h.id))) { S.dragon |= bit(h.id); b.grew = 3; S.onSave(); } }
    return;
  }
  for (let i = 0; i < b.n; i++) { const d = b.done[i], w = d ? 36 : 16, to = d ? 0 : b.aim[i] * (1 + 0.08 * Math.sin(S.time * 3 + i)), tr = d ? 0 : b.turn[i], z = d ? 0.28 : 0.6; let r = dt; while (r > 0) { const q = min(r, 1 / 240); r -= q; b.vo[i] += (-(b.off[i] - to) * w * w - 2 * z * w * b.vo[i]) * q; b.off[i] += b.vo[i] * q; b.vr[i] += (-(b.rot[i] - tr) * w * w - 2 * z * w * b.vr[i]) * q; b.rot[i] += b.vr[i] * q; } b.bump[i] *= Math.exp(-dt * 9); }
  if (b.fly) { const u = clamp((b.t - 0.55) / 3.3, 0, 1), e = u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); b.head = b.end + (b.all - b.end) * e; if (u > 0 && u < 1 && Math.random() < 0.5) { const p = place(b.n); burst('glint', p.x, p.y, 1, 0, 0.5); } if (b.t > 4.5) { b.n = joints(); tangle(); audio.play('creak'); } }
}
export { IDS };
