// 粒子：固定大小的池子，一帧不新建对象。画质降档时少喷一些。
import { S } from './game.js';
import { base, raw, imageOf, sprite } from './sprites.js';
const N = 240, F = n => new Float32Array(n), x = F(N), y = F(N), vx = F(N), vy = F(N), life = F(N), full = F(N), size = F(N), rot = F(N), vr = F(N), grav = F(N), kind = new Uint8Array(N), col = new Array(N).fill('#fff');
const DUST = 0, RING = 1, CHIP = 2, CONF = 3, STAR = 4, DROP = 5, SNOW = 6;
let head = 0; const R = (a, b) => a + Math.random() * (b - a), FEST = ['#ffcf3f', '#e8452c', '#2a9d8f', '#fff6e0', '#3f7fd0'], WOOD = ['#e2b47c', '#c98f52', '#f0cf9e'];
function add(k, px, py, ux, uy, l, s, c = '#ffffff', g = 0) { const i = head; head = (head + 1) % N; kind[i] = k; x[i] = px; y[i] = py; vx[i] = ux; vy[i] = uy; life[i] = full[i] = l; size[i] = s; col[i] = c; grav[i] = g; rot[i] = R(0, 6.28); vr[i] = R(-9, 9); }
export function clearFx() { life.fill(0); }
export function burst(type, px, py, n, a = 0, p = 1) {
  n = Math.ceil(n * Math.max(0.4, S.q)); const c = Math.cos(a), s = Math.sin(a);
  switch (type) {
    case 'chip': add(RING, px, py, 0, 0, 0.2, 74); for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1, v = R(180, 520); add(CHIP, px + c * d * 20, py + s * d * 20, c * d * v + R(-90, 90), s * d * v - R(60, 260), R(0.4, 0.7), R(9, 18), WOOD[i % 3], 1500); } add(DUST, px, py, R(-30, 30), -R(10, 50), 0.34, R(30, 44)); break;
    case 'ba': add(RING, px, py, 0, 0, 0.36, 330 * p); for (let i = 0; i < n; i++) { const w = R(0, 6.28), v = R(260, 980) * p; if (i % 3 === 0) add(DUST, px + Math.cos(w) * 60, py + Math.sin(w) * 60, Math.cos(w) * v * 0.6, Math.sin(w) * v * 0.6, R(0.4, 0.7), R(34, 62)); else if (i % 3 === 1) add(STAR, px + Math.cos(w) * 80, py + Math.sin(w) * 80, Math.cos(w) * v, Math.sin(w) * v, R(0.3, 0.55), R(18, 34), '#fff3b0'); else add(CHIP, px, py, Math.cos(w) * v, Math.sin(w) * v - 200, R(0.6, 1), R(12, 24), WOOD[i % 3], 1500); } break;
    case 'dust': for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1; add(DUST, px + d * R(20, 110), py - 6, d * R(140, 380), -R(10, 70), R(0.35, 0.65), R(20, 38)); } break;
    case 'tap': add(RING, px, py, 0, 0, 0.28, 50); for (let i = 0; i < n; i++) { const w = R(0, 6.28); add(DUST, px, py, Math.cos(w) * 110, Math.sin(w) * 110, 0.3, R(10, 18)); } break;
    case 'win': for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : -1; add(CONF, S.L.cx + d * Math.min(330, S.L.w * 0.6), S.L.floor, -d * R(-60, 260), -R(800, 1500), R(1, 1.7), R(13, 24), FEST[i % 5], 1350); } break;
    case 'puff': for (let i = 0; i < n; i++) add(DUST, px + R(-8, 8), py, R(-40, 40), -R(90, 200), R(0.5, 0.9), R(22, 40)); break;
    case 'water': for (let i = 0; i < n; i++) { const v = R(500, 900), w = R(-0.35, 0.18); add(DROP, px, py, Math.cos(w) * v, Math.sin(w) * v - 120, R(0.5, 0.9), R(9, 17), i % 3 ? '#8fdcff' : '#ffffff', 1500); } break;
    case 'glint': for (let i = 0; i < n; i++) add(STAR, px + R(-1, 1) * p * 100, py + R(-1, 1) * p * 100, 0, -20, R(0.4, 0.9), R(14, 28), '#fff6c8'); break;
    case 'season': for (let i = 0; i < n; i++) { const w = R(0, 6.28), v = R(200, 760); add(i % 2 ? SNOW : CONF, px + Math.cos(w) * 100, py + Math.sin(w) * 100, Math.cos(w) * v, Math.sin(w) * v - 260, R(1.2, 2.2), R(12, 24), i % 2 ? '#ffffff' : ['#8fd06a', '#ff9f43', '#ff7fa0'][i % 3], i % 2 ? 260 : 700); } break;
  }
}
export function stepFx(dt) {
  const d = Math.exp(-dt * 3.4), e = Math.exp(-dt * 0.8);
  for (let i = 0; i < N; i++) { if (life[i] <= 0) continue; life[i] -= dt; const k = kind[i]; if (k === RING) continue; const q = k === DUST || k === STAR || k === SNOW ? d : e; vx[i] *= q; vy[i] = vy[i] * q + grav[i] * dt; x[i] += vx[i] * dt; y[i] += vy[i] * dt; rot[i] += vr[i] * dt; }
}
export function drawFx(ctx, m) {
  const puff = sprite('puff');
  for (let i = 0; i < N; i++) {
    if (life[i] <= 0) continue; const k = kind[i], u = life[i] / full[i];
    if (k === DUST) { const s = size[i] * (1.9 - 1.15 * u); ctx.globalAlpha = Math.min(1, u * 1.5) * 0.7; base(ctx, m); if (puff) ctx.drawImage(imageOf(puff), puff[1], puff[2], puff[3], puff[4], x[i] - s, y[i] - s, s * 2, s * 2); else { ctx.fillStyle = '#f7e6cc'; ctx.beginPath(); ctx.arc(x[i], y[i], s * 0.7, 0, 6.2832); ctx.fill(); } }
    else if (k === RING) { const s = size[i] * (1.25 - u * 0.95); base(ctx, m); ctx.globalAlpha = u; ctx.strokeStyle = '#fff8e4'; ctx.lineWidth = 3 + 9 * u; ctx.beginPath(); ctx.arc(x[i], y[i], s, 0, 6.2832); ctx.stroke(); }
    else if (k === STAR) { const s = size[i] * Math.sin(Math.min(1, u * 1.2) * 3.1416) + 1, px = x[i], py = y[i]; base(ctx, m); ctx.globalAlpha = 1; ctx.fillStyle = col[i]; ctx.beginPath(); ctx.moveTo(px, py - s); ctx.quadraticCurveTo(px, py, px + s, py); ctx.quadraticCurveTo(px, py, px, py + s); ctx.quadraticCurveTo(px, py, px - s, py); ctx.quadraticCurveTo(px, py, px, py - s); ctx.fill(); }
    else if (k === DROP || k === SNOW) { base(ctx, m); ctx.globalAlpha = Math.min(1, u * 3); ctx.fillStyle = col[i]; ctx.beginPath(); ctx.arc(x[i], y[i], size[i] * 0.55, 0, 6.2832); ctx.fill(); }
    else { const c = Math.cos(rot[i]) * m.s, n = Math.sin(rot[i]) * m.s, f = Math.cos(rot[i] * 1.7), s = size[i]; raw(ctx, c, n, -n * f, c * f, m.ox + x[i] * m.s, m.oy + y[i] * m.s); ctx.globalAlpha = Math.min(1, u * 3); ctx.fillStyle = col[i]; if (k === CHIP) { ctx.beginPath(); ctx.moveTo(-s, -s * 0.24); ctx.lineTo(s * 0.8, -s * 0.36); ctx.lineTo(s, s * 0.2); ctx.lineTo(-s * 0.7, s * 0.34); ctx.fill(); } else ctx.fillRect(-s / 2, -s / 3, s, s * 0.66); }
  }
  ctx.globalAlpha = 1;
}
export const alive = () => { let n = 0; for (let i = 0; i < N; i++) if (life[i] > 0) n++; return n; };
