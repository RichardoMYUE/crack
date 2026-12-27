// 脊梁骨：关节角度、正向求位置、弹簧、从哪节开始响能响到哪。纯规则，不碰画面和声音。
const D = Math.PI / 180, abs = Math.abs, min = Math.min, max = Math.max;
export const len = (h, i) => h.c.L * (h.k || 1) * (h.gap ?? 1);                              // 第 i 段中段的长度
export function make(c, id, k = 1) {
  const n = c.n; return { id, c, k, n, th: new Float32Array(n), v: new Float32Array(n), to: new Float32Array(n), kink: new Float32Array(n), done: new Uint8Array(n), rust: -1, x: 0, y: 0, a: 0, gap: 1, vg: 0, px: new Float32Array(n + 1), py: new Float32Array(n + 1), pa: new Float32Array(n + 2), left: 0, t: 0, st: 'in', taps: 0, bump: new Float32Array(n + 2), lag: 0, vl: 0, mood: 'pain', cx: 0, cy: 0, ox: 0, oy: 0 };
}
// 按角色的姿势拧歪它：只有一节最弯，其余都比它小一截（ratio 越接近 1 越难看出来）
export function bend(h, ratio, rnd, at = -1) {
  const p = h.c.pose, n = h.n; let s = at >= 0 ? at : h.id === 'question' ? 2 + Math.floor(rnd() * 3) : 1 + Math.floor(rnd() * (n - 2)), top = 0; for (let i = 0; i < n; i++) { h.kink[i] = p[i] * (0.82 + 0.26 * rnd()); if (i !== s) top = max(top, abs(h.kink[i])); }
  const peak = min(64, max(26, top * ratio)), f = min(1, peak / ratio / top); for (let i = 0; i < n; i++) h.kink[i] *= i === s ? 0 : f; h.kink[s] = (p[s] < 0 ? -1 : 1) * peak; h.sharp = s;
  for (let i = 0; i < n; i++) { h.kink[i] *= D; h.to[i] = h.th[i] = h.kink[i]; h.done[i] = 0; h.v[i] = 0; } h.left = n; h.taps = 0; h.rust = -1;
}
export const stiff = (h, i) => h.done[i] ? 0 : abs(h.kink[i]) + (h.rust === i ? 9 : 0);
export function sharpest(h) { let b = -1, v = 0; for (let i = 0; i < h.n; i++) { const s = stiff(h, i); if (s > v) { v = s; b = i; } } return b; }
// 从第 j 节响起：往两头传，遇到比它更僵的就停。返回先后顺序和两头各被谁挡住
export function wave(h, j) {
  const p = stiff(h, j) + 1e-6, q = [j], stop = []; let a = j - 1, b = j + 1, ga = true, gb = true;
  while (ga || gb) { if (gb) { while (b < h.n && h.done[b]) b++; if (b >= h.n) gb = false; else if (stiff(h, b) > p) { stop.push(b); gb = false; } else q.push(b++); } if (ga) { while (a >= 0 && h.done[a]) a--; if (a < 0) ga = false; else if (stiff(h, a) > p) { stop.push(a); ga = false; } else q.push(a--); } }
  return { q, stop };
}
// 点偏了也别只响一声：两边都比它僵时，从稍僵的那位邻居借力，除非邻居就是全身最僵的那节
export function nudge(h, j) {
  const w = wave(h, j); if (w.q.length > 1 || !w.stop.length) return w; const top = sharpest(h); let b = -1; for (const i of w.stop) if (i !== top && (b < 0 || stiff(h, i) < stiff(h, b))) b = i; if (b < 0) return w;
  const r = wave(h, b); r.q.splice(r.q.indexOf(j), 1); r.q.unshift(j); return r;
}
// 正向求位置：px/py 是第 i 个关节，pa[i] 是第 i 块的朝向（0 = 摆正）。横着的先让整体放平
export function solve(h) {
  const c = h.c, up = c.up, k = h.k, g = h.gap, n = h.n; let a = 0; if (!up && !h.fix) { let s = 0, m = 0; for (let i = 0; i < n; i++) { s += h.th[i]; m += s; } a = -m / (n + 1); } h.a = a; h.pa[0] = a;
  let x = up ? 0 : Math.cos(a) * c.base * k * g, y = up ? -c.base * k * (0.5 + 0.5 * g) : Math.sin(a) * c.base * k * g; h.px[0] = x; h.py[0] = y;
  for (let i = 0; i < n; i++) { a += h.th[i]; h.pa[i + 1] = a; const l = c.L * k * g; if (i < n - 1) { x += (up ? Math.sin(a) : Math.cos(a)) * l; y += (up ? -Math.cos(a) : Math.sin(a)) * l; h.px[i + 1] = x; h.py[i + 1] = y; } }
  const e = c.top * k * g; h.px[n] = x + (up ? Math.sin(a) : Math.cos(a)) * e; h.py[n] = y + (up ? -Math.cos(a) : Math.sin(a)) * e;       // 头顶
}
// 外框：摆放和镜头都用它。横着的要让最低点贴地
export function box(h, o) {
  const r = h.c.r * h.k; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const add = (x, y) => { if (x - r < x0) x0 = x - r; if (x + r > x1) x1 = x + r; if (y - r < y0) y0 = y - r; if (y + r > y1) y1 = y + r; };
  for (let i = 0; i <= h.n; i++) add(h.px[i], h.py[i]); if (h.c.up) { add(0, -r); } else { if (h.c.foot) { y1 = -1e9; const f = h.c.foot * h.k; for (let i = 0; i < h.n; i++) y1 = max(y1, h.py[i] + (i === 0 || i === h.n - 1 || h.c.foot < 70 ? f : r)); } const a = h.pa[0], b = h.c.base * h.k; add(h.px[0] - Math.cos(a) * b, h.py[0] - Math.sin(a) * b); }
  o.x0 = x0; o.x1 = x1; o.y0 = y0; o.y1 = y1; return o;
}
// 弹簧：没响的关节僵着微微抖；响过的先松开大半，等最后那声“吧”才一起弹直，欠阻尼自然带出跟随和余势
export function spring(h, dt, t) {
  const hold = !h.fix && (h.left || h.st === 'hold') ? 0.36 : 0; let left = dt; while (left > 0) { const d = min(left, 1 / 240); left -= d;
    for (let i = 0; i < h.n; i++) { const w = h.done[i] ? 38 : 20, z = h.done[i] ? 0.3 : 0.5, to = h.done[i] ? h.kink[i] * hold : h.to[i] * (1 + 0.035 * Math.sin(t * 2.3 + i * 0.9)); h.v[i] += (-(h.th[i] - to) * w * w - 2 * z * w * h.v[i]) * d; h.th[i] += h.v[i] * d; }
    const w = 24, to = h.left ? 0.965 : 1.03; h.vg += (-(h.gap - to) * w * w - 2 * 0.26 * w * h.vg) * d; h.gap += h.vg * d;
    const hv = h.v[h.n - 1] || 0; h.vl += (-(h.lag + hv * 0.02) * 260 - 9 * h.vl) * d; h.lag += h.vl * d;
  }
  for (let i = 0; i < h.bump.length; i++) h.bump[i] *= Math.exp(-dt * 9);
}
