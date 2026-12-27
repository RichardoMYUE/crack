// 玩法：来一位歪的，点最弯的那一节，“咔”声往两头传，全响完就“吧！”一下直了。没有失败，点偏了就再补一下。
import { CAST, IDS, BIG, BIGS, bit } from './cast.js';
import { make, bend, nudge, stiff, sharpest, solve, spring, box } from './spine.js';
import { burst, stepFx, clearFx } from './fx.js';
import { audio } from './audio.js';
import { stepAct } from './acts.js';
const min = Math.min, max = Math.max, abs = Math.abs, D = Math.PI / 180, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const S = { time: 0, mode: 'run', L: { cx: 360, w: 540, floor: 1280, top: 600, x0: 0, x1: 720, y0: 0, y1: 1560 }, round: 1, plan: [], i: 0, toys: [], out: [], shelf: [], big: null, calm: null, lab: null, cam: { x: 360, z: 1, y: 0 }, freeze: 0, shake: 0, punch: 0, kick: 0, flash: 0, rays: 0, dim: 0, pops: [], word: null, say: null, tip: 0, idle: 0, press: null, clean: 0, hits: 0, links: 0, streak: 0, hue: 0, q: 1, seen: 0, best: 0, total: 0, from: 0, open: 2.4, rounds: 0, dragon: 0, long: 0, touched: false, onSave() {}, vibrate() {}, rnd: Math.random };
const o = { x0: 0, x1: 0, y0: 0, y1: 0 };

// ---------- 排一轮：四位客人加一个压轴的 ----------
const RATIO = [2.1, 1.6, 1.5, 1.38, 1.38, 1.3, 1.25, 1.2];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(S.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clock = () => { const h = new Date().getHours(); return h >= 22 || h < 5 ? 'lamp' : h >= 9 && h < 12 ? 'road' : h >= 14 && h < 19 ? 'chair' : h >= 19 ? 'dog' : 'train'; };
let last = [];
function makePlan(round) {
  if (round === 1) return ['tower', 'giraffe', 'shrimp', 'road'];
  const fresh = shuffle(IDS.filter(id => !(S.seen & bit(id)) && !last.includes(id))), old = shuffle(IDS.filter(id => S.seen & bit(id) && !last.includes(id))), p = fresh.concat(old).slice(0, 4), c = clock();
  if (round === 2 && !p.includes(c)) p[1] = c; return p;
}
export const twist = r => r < 2 ? '' : ['many', 'sway', 'rust', 'pair', 'mix'][min(4, r - 2)];
export const HINT = { many: '这轮弯的地方多，找最弯的那节', sway: '这轮它们站不稳，会晃', rust: '生了锈的那一节，最僵', pair: '两位挨着，响声会传过去', mix: '' };
export function startRound(first, plan) {
  S.mode = 'run'; S.lab = null; S.hue = S.round - 1; S.plan = plan || makePlan(S.round); last = S.plan.slice(); S.i = 0; S.toys = []; S.out = []; S.shelf = []; S.big = null; S.calm = null; S.from = S.total; S.clean = 0; S.hits = 0; S.links = 0; S.streak = 0; S.pops.length = 0; S.word = null; S.idle = 0; S.press = null; S.tw = twist(S.round); S.tip = S.tw && HINT[S.tw] ? 3.2 : 0; S.hint = HINT[S.tw] || ''; clearFx(); audio.calm(false); next(first);
}
export const bigId = () => BIGS[(S.round - 1) % BIGS.length];
function guest(id, k, x) {
  const c = CAST[id] || BIG[id], h = make(c, id, k), r = S.round, ratio = c.big ? 1.6 : S.round === 1 ? 2.1 - S.i * 0.12 : RATIO[min(RATIO.length - 1, r - 1)] - S.i * 0.03;
  if (c.big) { h.kink.set(c.pose.map(v => v * D)); h.th.set(h.kink); h.to.set(h.kink); h.left = h.n; h.sharp = sharpest(h); } else bend(h, ratio, S.rnd, r === 1 && S.i === 0 ? 2 : -1);
  h.off = x; h.x = S.L.cx + x; h.ox = 0; h.line = Math.floor(S.rnd() * c.pain?.length) || 0; h.sway = 0; h.pitch = 1; h.seed = S.rnd() * 9; h.was = Float32Array.from(h.kink); h.tune = c.big || (S.round === 1 && !S.i) ? 0 : (S.i + S.round - 1) % 4; return h;
}
function next(first) {
  S.press = null; S.idle = 0; if (S.i >= S.plan.length) return startBig(); const id = S.plan[S.i], mix = S.tw === 'mix', dice = S.rnd(), odd = mix ? ['sway', 'rust', 'pair', 'many'][Math.floor(S.rnd() * 4)] : S.tw, up = CAST[id].up;
  if (odd === 'pair' && up && S.i + 1 < S.plan.length + 1) { let b = S.plan[S.i + 1]; if (!b || !CAST[b].up) b = shuffle(IDS.filter(q => CAST[q].up && q !== id && !S.plan.includes(q)))[0]; else S.plan.splice(S.i + 1, 1); S.toys = [guest(id, 0.86, -150), guest(b, 0.86, 150)]; const [p, q] = S.toys; if (abs(q.kink[q.sharp]) > abs(p.kink[p.sharp]) * 0.88 && abs(p.kink[p.sharp]) > abs(q.kink[q.sharp]) * 0.88) for (let i = 0; i < q.n; i++) q.kink[i] = q.to[i] = q.th[i] = q.kink[i] * 0.82; }
  else S.toys = [guest(id, 1, 0)];
  if (S.toys[1]) {        // 两位并排：按各自歪着时占的宽度排开，别撞头
    const e = S.toys.map(h => { solve(h); box(h, o); const d = (h.c.dx || 0) * h.k, r = h.c.r * 1.25 * h.k; return [min(o.x0, -r, -(h.c.wl || 0) * h.k) + d, max(o.x1, r) + d]; }), W = e[0][1] - e[0][0] + e[1][1] - e[1][0] + 34; S.toys[0].off = -W / 2 - e[0][0]; S.toys[1].off = W / 2 - e[1][1];
  }
  for (const h of S.toys) {
    if (odd === 'sway') h.sway = 1; if (odd === 'rust' || (odd === 'pair' && dice < 0.3)) { let j; do j = Math.floor(S.rnd() * h.n); while (j === h.sharp); h.rust = j; h.sharp = j; }
    if (S.round > 1 && S.toys.length === 1 && dice < 0.14) { h.k = dice < 0.07 ? 0.5 : 1.25; h.pitch = dice < 0.07 ? 1.5 : 0.7; h.odd = dice < 0.07 ? '迷你款' : '巨型款'; }
    h.ox = first ? 0 : 640; h.st = first ? 'ask' : 'in'; h.t = first ? 1 : 0; solve(h); place(h);
  }
  if (!first) { audio.play('slide'); audio.play('ow', S.toys[0]); }
}
// 摆放：竖着的底座踩在地上，横着的让最低点贴地
function place(h) { const L = S.L; h.x = L.cx + h.off + (h.c.dx || 0) * h.k; if (h.c.up) { h.y = L.floor; return; } box(h, o); const y = L.floor - h.c.lift * h.k - o.y1, x = L.cx + h.off - (o.x0 + o.x1) / 2; if (!h.set) { h.y = y; h.x = x; h.set = 1; h.sx = x; h.sy = y; } h.sx += (x - h.sx) * 0.25; h.sy += (y - h.sy) * 0.4; h.x = h.sx; h.y = min(h.sy, y); }
export const jx = (h, i) => h.x + h.ox + h.px[i], jy = (h, i) => h.y + h.oy + h.py[i];

// ---------- 镜头 ----------
export function camera(dt, snap) {
  const L = S.L, c = S.cam; let x = L.cx, z = 1, y = 0; const set = S.big ? [S.big.h] : S.toys;
  if (S.calm || !set.length) { z = 1; } else if (S.big && S.big.cam) { [x, z, y] = S.big.cam(); } else { let w = 200, hh = 200; for (const h of set) { box(h, o); const q = h.k < 1 && h.odd ? h.k : h.odd ? 1.12 : 1; o.x0 /= q; o.x1 /= q; o.y0 /= q; o.y1 /= q; w = max(w, set.length > 1 ? 2 * max(abs(h.off + (h.c.dx || 0) * h.k + min(o.x0, -(h.c.wl || 0) * h.k)), abs(h.off + (h.c.dx || 0) * h.k + o.x1)) : h.c.up ? 2 * max(o.x1, -o.x0) : o.x1 - o.x0); hh = max(hh, o.y1 - o.y0 + h.c.lift); } z = clamp(min(L.w / w, (L.floor - L.top) / hh), 0.4, set.some(h => h.left && !h.c.up) ? 1.25 : 1.12); }
  const u = snap ? 1 : 1 - Math.exp(-dt * (S.big ? 5 : 6.5)); c.x += (x - c.x) * u; c.z += (z - c.z) * u; c.y += (y - c.y) * u;
}
export const toWorld = p => ({ x: S.cam.x + (p.x - S.L.cx) / S.cam.z, y: S.L.floor + (p.y - S.L.floor) / S.cam.z - S.cam.y });
export const toScreen = (x, y) => ({ x: S.L.cx + (x - S.cam.x) * S.cam.z, y: S.L.floor + (y + S.cam.y - S.L.floor) * S.cam.z });

// ---------- 点哪节 ----------
export function pick(p) {
  const w = toWorld(p), help = S.round === 1 ? 62 : S.round < 4 ? 48 : 36; let b = null, v = 1e9; let top = null, ts = 0; for (const h of S.toys) for (let i = 0; i < h.n; i++) { const s = stiff(h, i); if (s > ts) { ts = s; top = h.n * 1000 + i; } }
  for (const h of S.toys) for (let i = 0; i < h.n; i++) { if (h.done[i]) continue; let d = Math.hypot(jx(h, i) - w.x, jy(h, i) - w.y) * S.cam.z; if (stiff(h, i) === ts) d -= help; if (d < v) { v = d; b = { h, i }; } } return b;
}
export function press(p) {
  S.idle = 0; if (S.calm || S.big) { S.press = { p, t: 0, h: null }; audio.play('press'); return; } const c = S.toys.some(h => h.st === 'ask' || h.st === 'in') ? pick(p) : null; S.press = { p, t: 0, h: c && c.h, i: c && c.i }; if (c) { c.h.vg -= 1.1; c.h.bump[c.i] = Math.max(c.h.bump[c.i], 0.4); burst('tap', jx(c.h, c.i), jy(c.h, c.i), 4); } audio.play('press');
}
export function cancel() { S.press = null; }
export function commit(p) {
  S.touched = true; S.open = 0; S.idle = 0; S.press = null; if (S.calm) { if (S.calm.t > 1.2) { S.round++; startRound(false, S.calm.plan); } return; } if (S.big) { S.big.tap(p); return; }
  const live = S.toys.filter(h => h.left); if (S.toys.some(h => h.st === 'crack')) { tapFx(p); S.hurry = 1; return; }
  if (!live.length) { tapFx(p); if (S.toys.every(h => h.st === 'bliss' && h.t > 0.5)) S.toys.forEach(h => { h.t = 9; }); return; }
  const c = pick(p); if (!c) return; for (const h of S.toys) { h.st = h.left ? 'ask' : h.st; h.ox = h.ox > 60 ? 60 : h.ox; } S.hits++; begin(c.h, c.i);
}
const tapFx = p => { const w = toWorld(p); burst('tap', w.x, w.y, 5); audio.play('tap'); };
function begin(h, j) { h.pass = 0; h.red = 0; h.taps++; const w = nudge(h, j); h.pow = stiff(h, j); h.q = w.q; h.stop = w.stop; h.qi = 0; h.qt = 0; h.st = 'crack'; h.t = 0; h.run = 0; h.mood = 'shock'; S.hurry = 0; step(h, 0); }
const gapOf = k => max(0.042, 0.112 - 0.0098 * k);
function step(h, dt) {
  h.qt -= dt * (S.hurry ? 1.6 : 1); while (h.qt <= 0 && h.qi < h.q.length) { crackOne(h, h.q[h.qi++]); h.qt += gapOf(h.run++); }
  if (h.qi < h.q.length || h.qt > 0) return; if (!h.left) { h.st = 'hold'; h.t = 0; h.mood = 'shock'; return; }
  h.st = 'ask'; h.t = 0; h.mood = 'pain'; for (const i of h.stop) { h.v[i] += (i % 2 ? 1 : -1) * 9; h.bump[i] = -1; h.red = 1; } audio.play('stuck'); S.shake = max(S.shake, 5); S.vibrate('short');
}
export function crackOne(h, i) {      // 星星一节响两声：先松一半，再到位
  if (h.done[i]) return; const c = h.c, sg = h.kink[i] < 0 ? 1 : -1, nk = h.nick || (h.nick = new Uint8Array(h.n)), half = c.star && !nk[i], N = c.star ? h.n * 2 : h.n; h.v[i] += sg * 5; if (half) { nk[i] = 1; h.to[i] *= 0.5; } else { h.done[i] = 1; h.left--; } h.bump[i] = h.bump[i + 1] = 1; const x = jx(h, i), y = jy(h, i), a = h.pa[i] + (c.up ? 0 : -Math.PI / 2), k = c.star ? (h.n - h.left) * 2 - (half ? 0 : 1) : h.n - h.left - 1, side = k % 2 ? 1 : -1, r = min(110, c.r) * h.k + 48 + (i === h.n - 1 && c.up ? 60 : 0);
  audio.play('crack', { fam: c.fam, u: N > 1 ? k / (N - 1) : 1, k, pitch: h.pitch, tune: h.tune }); burst('chip', x, y, 5, a, side); S.total++; S.shake = min(9, S.shake + 2.2); S.vibrate('short');
  const px = x + Math.cos(a) * side * r, py = y + Math.sin(a) * side * r; S.pops.push({ t: 0, x: px, y: py, r: (side * 0.1 + (k % 3 - 1) * 0.07), s: 0.56 + 0.4 * k / max(5, N), v: side * 26, k }); if (S.pops.length > 14) S.pops.shift(); h.lastX = x; h.lastY = y;
}
// “吧”一出来，满屏的“咔”立刻让开，别挡脸
export function hushPops() { for (const p of S.pops) p.t = max(p.t, 1.04); }
export function finish(h) {
  hushPops();
  const one = h.taps <= 1; h.st = 'bliss'; h.t = 0; h.mood = 'bliss'; h.vg += 3.4; if (!h.fix) for (let i = 0; i < h.n; i++) h.v[i] -= h.kink[i] * 9; h.red = 0; S.freeze = 0.075; S.punch = 1; S.shake = one ? 20 : 13; S.flash = one ? 0.9 : 0.55; S.rays = one ? 1.5 : 0.8; h.one = one; h.act = 0; if (one) { S.clean++; S.links = max(S.links, h.n); S.streak++; S.best = max(S.best, S.streak); } else S.streak = 0;
  S.word = { t: 0, one, x: S.L.cx + h.off * S.cam.z, y: S.L.shelf - 24 }; box(h, o); burst('ba', h.x + (h.c.up ? 0 : (o.x0 + o.x1) / 2), h.y + (o.y0 + o.y1) / 2, one ? 34 : 18, 0, one ? 1 : 0.6); burst('dust', h.x + (h.c.up ? 0 : (o.x0 + o.x1) / 2), S.L.floor, 12); if (one) burst('win', S.L.cx, S.L.floor, 26);
  audio.play('fin', { fam: h.c.fam, pitch: h.pitch }); audio.play('sigh', h); audio.play('who', h); S.vibrate('long'); if (CAST[h.id]) S.seen |= bit(h.id); const j = h.c.joy; S.say = { t: 0, s: j[Math.floor(S.rnd() * j.length)], one, n: h.n }; S.onSave();
}
// 一口气把旁边那位也带响
function pass(h) { const q = S.toys.find(b => b !== h && b.left && b.st === 'ask'); if (!q || h.pow < stiff(q, sharpest(q))) return; const j = sharpest(q); q.taps = h.taps - 1; q.t = 0; q.pass = 0.16; q.passAt = j; }

// ---------- 压轴 ----------
function startBig() {
  S.toys = []; const id = bigId(), h = guest(id, 1, 0); h.st = 'in'; h.t = 0; h.ox = id === 'dipper' || id === 'rainbow' ? 0 : 760; solve(h); const L = S.L, b = S.big = { id, h, t: 0, st: 'in', sky: 0, n: 0, in: 0, home: 1 }; audio.play('slide'); audio.play('strain'); S.pops.length = 0;
  const go = () => { b.st = 'crack'; b.t = 0; h.taps = 1; h.q = Array.from({ length: h.c.star ? h.n * 2 : h.n }, (_, i) => h.c.star ? i >> 1 : i); h.stop = []; h.qi = 0; h.qt = 0; h.run = 0; h.st = 'crack'; h.mood = 'shock'; step(h, 0); };
  b.again = () => { b.st = 'return'; b.t = 0; b.n = 0; h.to.fill(0); audio.play('press'); };      // “吧”之后手快的先记下，一轮到就掰回去
  b.tap = p => { if (b.st === 'ask' || (b.st === 'in' && b.t > 0.5)) { h.ox = 0; go(); } else if (b.st === 'back') b.again(); else if (b.st === 'oops' && b.t > 0.3) { b.want = 1; tapFx(p); } else if (b.st === 'end' && b.t > 1.2) calm(); else tapFx(p); };
  b.lay = () => { if (id === 'globe') { h.x = L.cx; h.y = L.floor - 186; } else if (id !== 'wall') { box(h, o); h.x += (L.cx - (o.x0 + o.x1) / 2 - h.x) * (b.set ? 0.2 : 1); const z = S.cam.z; h.y += ((id === 'rainbow' ? L.floor - (300 - (L.floor - L.top) / 2 * (1 - z)) / z - o.y1 : (L.top + L.floor) / 2 + 20 - (o.y0 + o.y1) / 2) - h.y) * (b.set ? 0.2 : 1); b.set = 1; } else { h.off = 0; box(h, o); const y = L.floor - o.y1, x = L.cx - o.x0 - 270; if (!b.set) { h.x = x; h.y = y; b.set = 1; } h.x += (x - h.x) * 0.2; h.y = min(y, h.y + (y - h.y) * 0.4); } };
  b.cam = () => { if (id === 'globe') return [L.cx, clamp(min(L.w / 520, (L.floor - L.top) / 620), 0.5, 1.1), 0]; box(h, o); if (id !== 'wall') { const z = clamp(min(L.w / (o.x1 - o.x0 + 20), (L.floor - L.top) / (o.y1 - o.y0 + 80)), 0.4, 1.1); return [L.cx, z, (L.top - L.floor) / 2 * (1 / z - 1)]; } if (b.st === 'end') { const z = 0.8, e = h.x + h.px[h.n]; return [e - (L.w / 2 - 20) / z, z, 0]; } const j = b.st === 'crack' ? h.q[min(h.n - 1, h.qi)] : 1; return [max(L.cx, h.x + h.px[j] + 40), 0.92, 0]; };
}
const HOME = { globe: [23.5], dipper: BIG.dipper.pose, rainbow: BIG.rainbow.pose };
function stepBig(dt) {
  const b = S.big, h = b.h; b.t += dt; h.t += dt; b.in = min(1, b.in + dt * 2.2); if (h.act !== undefined) stepAct(h, dt); if (b.st === 'in') { h.ox *= Math.exp(-dt * 9); if (b.t > 0.8) { b.st = 'ask'; h.st = 'ask'; h.ox = 0; } }
  if (h.st === 'crack') step(h, dt); else if (h.st === 'hold' && h.t > 0.24) {
    h.st = 'bliss'; h.t = 0; h.mood = 'bliss'; h.vg += 2; hushPops(); S.freeze = 0.1; S.punch = 1.4; S.shake = 26; S.flash = 1; S.rays = 2; S.clean++; S.links = max(S.links, h.n); S.word = { t: 0, one: true, x: S.L.cx, y: S.L.shelf - 40, big: 1 }; burst('ba', S.L.cx, (S.L.top + S.L.floor) / 2, 50, 0, 1.4); burst('win', S.L.cx, S.L.floor, 40); audio.play('fin', { fam: h.c.fam, pitch: 0.84 }); audio.play('who', h); audio.play('all'); S.vibrate('long'); b.st = b.id === 'wall' ? 'end' : 'oops'; b.t = 0; }
  if (b.st === 'oops') { b.sky = min(1, b.sky + dt * 1.4); if (b.t > 0.65 && !b.cry) { b.cry = 1; h.mood = 'pain'; audio.play('oops'); } if (b.t > 1.05) { b.st = 'back'; b.t = 0; if (b.want) b.again(); } }
  if (b.st === 'return') { b.sky = max(0, b.sky - dt * 2.4); const home = HOME[b.id]; if (b.t > 0.06 && b.n < home.length) { const i = b.n++; b.t = -0.02; h.to[i] = home[i] * D; h.v[i] += home[i] * D * 9; h.back = 1; h.bump[i] = h.bump[i + 1] = 1; audio.play('crack', { fam: h.c.fam, u: b.n / home.length, k: b.n, pitch: 0.9 }); const x = jx(h, i), y = jy(h, i); burst('chip', x, y, 7, 0, 1); } else if (b.n >= home.length && b.t > 0.2) { b.st = 'end'; b.t = 0; h.mood = 'bliss'; h.vg += 1.6; S.punch = 1; S.shake = 18; S.flash = 0.7; S.rays = 1.4; S.word = { t: 0, one: true, x: S.L.cx, y: S.L.shelf - 40, big: 1 }; audio.play('fin', { fam: h.c.fam, pitch: 1.06 }); audio.play('season'); burst('season', S.L.cx, (S.L.top + S.L.floor) / 2, 40, 0, 1); S.vibrate('long'); } }
  if (b.st === 'end' && b.t > (b.id === 'wall' ? 3.4 : 2.6)) calm();
}
function calm() { const b = S.big; S.calm = { t: 0, id: b.id, plan: makePlan(S.round + 1), clean: S.clean, all: S.shelf.length + 1, sum: S.total - S.from, shot: 0, next: (['下一轮压轴：长城', '下一轮压轴：北斗七星', '下一轮压轴：彩虹', '下一轮两位一起来', '下一轮什么都有'][S.round - 1] || '下一轮压轴：' + BIG[BIGS[S.round % BIGS.length]].name) }; S.big = null; S.toys = []; S.out = []; S.rounds++; S.hue = S.round; S.word = null; S.say = null; S.pops.length = 0; S.idle = 0; audio.calm(true); audio.play('hush'); S.onSave(); }

// ---------- 每帧 ----------
const pose = (h, dt) => { if (h.back) { for (let i = 0; i < h.n; i++) { h.v[i] += (-(h.th[i] - h.to[i]) * 900 - 18 * h.v[i]) * dt; h.th[i] += h.v[i] * dt; } h.vg += (-(h.gap - 1) * 500 - 12 * h.vg) * dt; h.gap += h.vg * dt; for (let i = 0; i < h.bump.length; i++) h.bump[i] *= Math.exp(-dt * 9); } else spring(h, dt, S.time + h.seed); if (h.sway && h.left && h.st !== 'crack') { const s = Math.sin(S.time * 2.1 + h.seed); h.th[0] += s * 0.35 * dt; } solve(h); };
export { pose };
export function update(dt) {
  S.time += dt; if (S.open > 0 && S.total) S.open -= dt; if (S.freeze > 0) { S.freeze -= dt; if (S.word) S.word.t += dt; if (S.say) S.say.t += dt; audio.update(dt); return; } S.idle += dt; if (S.press) S.press.t += dt; S.shake *= Math.exp(-dt * 9); S.punch *= Math.exp(-dt * 8); S.kick *= Math.exp(-dt * 10); S.flash = max(0, S.flash - dt * 4.5); S.rays = max(0, S.rays - dt); if (S.tip > 0) S.tip -= dt; if (S.say && (S.say.t += dt) > 3) S.say = null; if (S.word && (S.word.t += dt) > 1.25) S.word = null;
  for (let i = S.pops.length - 1; i >= 0; i--) if ((S.pops[i].t += dt) > 1.15) S.pops.splice(i, 1); stepFx(dt); audio.update(dt); if (S.lab) { S.lab.step(dt); return; }
  if (S.calm) { const c = S.calm; c.t += dt; if (c.shot < 2 && c.t > [0.2, 0.75][c.shot]) { audio.play('crack', { fam: 'wood', u: 0.2 + 0.5 * c.shot, k: 1, pitch: 1.2 }); c.shot++; } S.dim = min(1, S.dim + dt * 1.6); camera(dt); return; } S.dim = max(0, S.dim - dt * 3);
  for (const h of S.shelf) h.t += dt; for (const h of S.out) { h.t += dt; pose(h, dt); place(h); if (h.t > 0.5) { h.gone = 1; S.shelf.push({ id: h.id, h, t: 0 }); S.kick = 1; audio.play('land'); } } if (S.out.length) S.out = S.out.filter(h => !h.gone);
  if (S.big) { pose(S.big.h, dt); S.big.lay(); stepBig(dt); camera(dt); return; }
  for (const h of S.toys) {
    h.t += dt; if (h.act !== undefined) stepAct(h, dt); pose(h, dt); place(h); if (h.ox > 0) { h.ox *= Math.exp(-dt * 8.5); if (h.ox < 1) h.ox = 0; } 
    if (h.st === 'in' && h.t > 0.5) { h.st = 'ask'; h.t = 0; audio.play('creak'); } if (h.st === 'crack') step(h, dt); else if (h.st === 'hold' && h.t > 0.17) { finish(h); pass(h); } else if (h.pass > 0 && (h.pass -= dt) <= 0 && h.st === 'ask' && !h.done[h.passAt]) begin(h, h.passAt);
  }
  camera(dt); if (S.toys.length && S.toys.every(h => h.st === 'bliss' && h.t > (S.round === 1 ? 1.75 : 1.5))) { for (const h of S.toys) { h.t = 0; h.st = 'out'; S.out.push(h); } S.i++; next(false); audio.play('whoosh'); }
}
S.solve = solve;
