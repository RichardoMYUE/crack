// 信息流：只认独立单击。按下时先有反应，抬手或按满 0.15 秒算一下；手指一滑就取消，那是在翻页。
import { S, camera, press, cancel, commit, startRound } from '../core/game.js';
import { render as draw, button } from '../core/draw.js';
const SLOP = 9, hit = (p, r) => r && p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
export function createScene() {
  let app = null, pr = null, solo = null, duo = null, go = null; const hud = { cx: 360, y: 300, cap: 380, w: 430 };
  function layout() {
    const s = app.safe, b = app.centeredBand(s.top, s.top + 200), L = S.L; hud.cx = b.cx; hud.w = Math.min(610, b.width); hud.y = s.top + 92; hud.cap = hud.y + 86;
    const c = app.centeredBand(s.top + 320, s.bottom - 40); L.cx = c.cx; L.w = Math.min(600, c.width); L.x0 = app.view.left; L.x1 = app.view.right; L.y0 = app.view.top; L.y1 = app.view.bottom; L.floor = s.bottom - 124; L.shelf = hud.cap + 130; L.top = L.shelf + 56;
    const e = app.placeCenteredHitbox({ width: 300, height: 100, hardMinWidth: 200, preferredY: L.floor + 72, bottomGap: 4 }); solo = { x: e.x, y: e.y, w: e.width, h: e.height };
    const y = Math.min(L.floor + 22, s.bottom - 104), d = app.centeredBand(y, y + 100), W = Math.min(580, d.width - 8), w = Math.round((W - 14) * 0.56); go = { x: d.cx - W / 2, y, w, h: 100 }; duo = { x: go.x + w + 14, y, w: W - 14 - w, h: 100 }; camera(0, true);
  }
  // 第一屏只教一件事：点最弯的那节。合影时给两颗按钮：大的是下一轮，小的去工作台；点过以后停手五秒，也露出工作台入口
  const entryOn = () => S.calm ? S.calm.t > 1.2 : !S.big && S.idle > (S.touched ? 5 : 12) && S.toys.length > 0 && S.toys.every(h => h.st === 'ask');
  const door = () => S.calm ? duo : solo, fire = () => { const q = pr; q.done = true; if (q.on === 'play') commit(q.p); };
  return {
    mount(a) { app = a; pr = null; layout(); if (S.mode === 'lab') { startRound(true); camera(0, true); } }, unmount() { cancel(); pr = null; app = null; }, onLayout() { layout(); }, cancelPress() { cancel(); pr = null; },
    update(dt) { if (pr && !pr.done && pr.on === 'play' && (pr.t += dt) > 0.15) fire(); },
    onPointer(type, p, e) {
      if (type === 'pointerdown') {
        if (pr && e.timeStamp - pr.time < 750) return; const on = entryOn() && hit(p, door()) ? 'entry' : 'play'; if (on === 'play' && !app.isPointInteractive(p)) return;
        pr = { id: e.pointerId, x: e.clientX, y: e.clientY, p, time: e.timeStamp, t: 0, on, done: false, go: S.calm && hit(p, go) }; if (on === 'play') press(p); return;
      }
      if (!pr || e.pointerId !== pr.id) return;
      if (type === 'pointercancel' || Math.hypot(e.clientX - pr.x, e.clientY - pr.y) > SLOP) { if (!pr.done) cancel(); pr = null; return; }
      if (type !== 'pointerup') return; const q = pr; if (!q.done) fire(); pr = null; if (q.on === 'entry' && hit(p, door())) { if (S.calm) S.round++; return 'enter-detail'; }      // 从合影离开，回来就是新的一轮
    },
    render(ctx) { draw(ctx, app, hud); if (!entryOn()) return; if (S.calm) button(ctx, go, '下一轮', pr && pr.go); button(ctx, door(), '捋一条龙', pr && pr.on === 'entry', S.calm ? 'pill2' : 'pill'); },
  };
}
