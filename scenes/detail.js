// 详情页：工作台。先捋那条龙；下面的架子上随便挑一位，捋直它，龙就长一节；捋直了还能拖着再拧歪。
import { S } from '../core/game.js';
import { render as draw, rr, text, icon, toy, at, img, face, miniK, button, soft, clamp } from '../core/draw.js';
import { CAST, IDS, bit } from '../core/cast.js';
import { make, solve } from '../core/spine.js';
import { base, sprite } from '../core/sprites.js';
import { openLab, relayLab, choose, scramble, labDown, labMove, labUp, place, joints } from '../core/lab.js';
const hit = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h, sin = Math.sin, max = Math.max, min = Math.min;
const minis = IDS.map(id => { const h = make(CAST[id], id, 1); h.gap = 1; h.pitch = 1; h.seed = 1; solve(h); return h; });
export function createScene() {
  let app = null, pr = null, cells = [], box = null, act = null, panel = null, kPanel = ''; const hud = { cx: 360, y: 300, cap: 380, w: 500 };
  function layout() {
    const s = app.safe, b = app.centeredBand(s.top, s.top + 200), c = app.centeredBand(s.bottom - 500, s.bottom - 92), w = min(600, c.width), l = c.cx - w / 2, cw = w / 6, L = S.L, top = s.bottom - 288 - 92;      // 再抬 92：右下角系统的声音按钮不上报，要自己让开
    hud.cx = b.cx; hud.w = b.width; hud.y = s.top + 84; hud.cap = hud.y + 62;
    box = { x: l - 12, y: top, w: w + 24, h: 288 }; cells = IDS.map((id, i) => ({ id, x: l + (i % 6) * cw, y: top + 12 + Math.floor(i / 6) * 88, w: cw, h: 88 })); act = { x: c.cx - 160, y: top - 112, w: 320, h: 96 };
    L.cx = c.cx; L.w = min(590, w); L.x0 = app.view.left; L.x1 = app.view.right; L.y0 = app.view.top; L.y1 = app.view.bottom; L.floor = top - 150; L.top = hud.cap + 90; L.shelf = hud.y + 14; relayLab();
  }
  function paint(ctx, M) {          // 龙：从尾巴画到头，后一块压前一块
    const b = S.lab; if (b.h) return; const n = b.n, dx = b.slide ? -900 * soft(b.slide) : 0; for (let i = 0; i <= n; i++) { const p = place(i), k = 0.86 + 0.12 * p.bump, id = i === 0 ? 'dragon0' : i === n ? 'dragon9' : 'dragon' + (1 + i % 2), bad = i && !b.done[i - 1]; if (bad && i % 2 === 0) { at(ctx, M, p.x + dx, p.y, 0, 0.5, 0.5); img(ctx, 'ballr'); } if (i > 1 && i < n && (i === 4 || i === n - 3)) { at(ctx, M, p.x + dx, p.y, p.a + 0.25 * sin(S.time * (b.fly ? 14 : 2) + i), k, k); img(ctx, 'dleg'); } const flip = i === n && Math.cos(p.a) < 0 ? -1 : 1; at(ctx, M, p.x + dx, p.y, p.a, k * (i === n ? 1.12 : 1.1), k * flip * (i === n ? 1.12 : 1)); img(ctx, id); if (i === n) face(ctx, { mood: b.fly ? 'bliss' : b.queue.length || b.run && b.drag ? 'shock' : 'pain', t: 9, seed: 2 }, { face: [84, -44, 27, 14] }, 0); }
  }
  function shelf(ctx) {             // 架子和十八位小玩具烤成一张，换人、长节时才重画
    const m = app.mat, b = S.lab, w = Math.ceil(box.w * m.s), h = Math.ceil(box.h * m.s), k = [w, h, b.id, S.dragon, ['c1', 'c2', 'c3', 'c4', 'first'].map((_, i) => !!sprite(['shrimp9', 'cell', 'dog9', 'chair9', 'ball'][i])).join('')].join(); if (k !== kPanel) { kPanel = k; if (!panel) panel = document.createElement('canvas'); if (panel.width !== w) panel.width = w; if (panel.height !== h) panel.height = h; const c = panel.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); const q0 = { s: m.s, ox: -box.x * m.s, oy: -box.y * m.s };
      const q = m.s; c.fillStyle = 'rgba(60,24,8,.35)'; rr(c, 0, 8 * q, w, h - 8 * q, 30 * q); c.fill(); c.fillStyle = '#ad6a38'; rr(c, 0, 0, w, h - 6 * q, 28 * q); c.fill(); const g0 = c.createLinearGradient(0, 0, 0, h); g0.addColorStop(0, '#c98146'); g0.addColorStop(1, '#94532a'); c.fillStyle = g0; rr(c, 0, 0, w, h - 6 * q, 28 * q); c.fill(); c.fillStyle = '#6d3a1c'; rr(c, 8 * q, 8 * q, w - 16 * q, h - 22 * q, 20 * q); c.fill(); c.fillStyle = '#824a27'; rr(c, 8 * q, 14 * q, w - 16 * q, h - 28 * q, 20 * q); c.fill(); cells.forEach((r, i) => { const on = r.id === b.id; icon(c, on ? 'cellon' : 'cell', r.x + r.w / 2, r.y + r.h / 2, min(r.w, r.h) / 106, 1, 0, q0); const g = minis[i], up = g.c.up, u = miniK(g) * (up ? 0.72 : 0.84), wide = g.c.base + g.c.L * (g.n - 1) + g.c.top, s = u * m.s, x = r.x + r.w / 2 - (up ? (g.c.dx || 0) * -u * 0.6 : wide / 2 * u), y = up ? r.y + 80 : r.y + r.h / 2 + 6; toy(c, { s, ox: (x - box.x) * m.s, oy: (y - box.y) * m.s }, g, 1); if (S.dragon & bit(r.id)) { c.setTransform(m.s, 0, 0, m.s, 0, 0); const X = r.x + r.w - 20 - box.x, Y = r.y + 20 - box.y; c.fillStyle = '#2fa35f'; c.beginPath(); c.arc(X, Y, 13, 0, 6.2832); c.fill(); c.strokeStyle = '#fff8ea'; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(X - 6, Y); c.lineTo(X - 1, Y + 5); c.lineTo(X + 7, Y - 5); c.stroke(); } }); }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(panel, Math.round(m.ox + box.x * m.s), Math.round(m.oy + box.y * m.s));
  }
  // 台面上那颗按钮：捋直了是“拧成麻花”，不是龙的时候多一条回龙的路
  const label = () => { const b = S.lab; return !b.h ? '' : b.h.st === 'bliss' && b.h.t > 1 ? '拧成麻花' : b.h.left && b.idle > 0.2 && b.h.st === 'ask' ? '回去捋龙' : ''; };
  return {
    mount(a) { app = a; pr = null; openLab(); layout(); S.lab.paint = paint; }, unmount() { labUp(); pr = null; S.lab = null; app = null; }, onLayout() { layout(); }, cancelPress() { labUp(); pr = null; },
    onPointer(type, p, e) {
      if (type === 'pointerdown') { if (pr || !app.isPointInteractive(p)) return; const cell = cells.find(r => hit(p, r)), btn = !cell && label() && hit(p, act) ? label() : ''; pr = { id: e.pointerId, p, cell, btn }; if (!cell && !btn && p.y < box.y) labDown(p); return; }
      if (!pr || e.pointerId !== pr.id) return; if (type === 'pointermove') { if (pr.btn && Math.hypot(p.x - pr.p.x, p.y - pr.p.y) > 16) { pr.btn = ''; labDown(pr.p); } if (!pr.cell && !pr.btn) labMove(p); return; }      // 从按钮上起手一滑，就当是在捋
      const q = pr; pr = null; if (type === 'pointercancel') { labUp(); return; } if (type !== 'pointerup') return; if (q.cell) { if (hit(p, q.cell)) choose(q.cell.id); } else if (q.btn) { if (hit(p, act)) { if (q.btn === '拧成麻花') scramble(); else choose('dragon'); } } else labUp();
    },
    render(ctx) {
      draw(ctx, app, hud); const m = app.mat, b = S.lab; if (!b) return; const h = b.h, N = joints(), full = N >= 14 + IDS.length; let t, s;
      if (!h) { t = b.fly ? (b.one ? '一笔捋了 ' + b.n + ' 节！' : '舒服得飞起来了') : b.left < b.n ? '还有 ' + b.left + ' 节' : '顺着脊梁骨，一路捋过去'; s = '这条龙 ' + b.n + ' 节' + (full ? '，长齐了' : '，捋直一位新朋友就长一节'); }
      else { t = b.grew > 0 ? '龙又长了一节！' : S.say ? S.say.s : h.left ? (h.st === 'ask' && b.run ? '还有 ' + h.left + ' 节' : h.c.up ? '从下往上，一路捋过去' : '从左往右，一路捋过去') : '拖着它，随便拧'; s = b.grew > 0 ? '现在有 ' + N + ' 节' : h.c.name + (S.long > 5 ? ' · 一笔最多捋过 ' + S.long + ' 节' : ''); }
      if (!S.word || S.word.t > 1.05) { text(ctx, s, hud.cx, hud.y - 52, 32, '#ffe2a6', hud.w); text(ctx, t, hud.cx, hud.y + 8, 54, '#fff8ea', hud.w); } shelf(ctx); const l = label(); if (l) button(ctx, act, l, pr && pr.btn, l === '拧成麻花' ? 'pill' : 'pill2');
      // 半透明的手，顺着要捋的方向走一遍
      if (!b.drag && b.idle > (b.laps || b.h ? 2.4 : 0.8) && !b.fly && (h ? h.left && h.st === 'ask' : b.left)) { const u = (S.time * 0.42) % 1, v = clamp(u * 1.25, 0, 1); let x, y; if (h) { const a = (h.c.base + h.c.L * (h.n - 1) * v) * h.k; x = h.c.up ? h.x : h.x + a; y = h.c.up ? h.y - a : h.y; } else { const f = v * (b.n - 1), i = Math.floor(f), q = place(i + 1), x0 = q.x, y0 = q.y, r = place(min(b.n, i + 2)); x = x0 + (r.x - x0) * (f - i); y = y0 + (r.y - y0) * (f - i); } base(ctx, m); icon(ctx, 'hand', x + 6, y + 6, 0.62, min(1, u * 8) * min(1, (1 - u) * 8) * 0.92); }
    },
  };
}
