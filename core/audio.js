// 声音：只播放包内预先做好的 MP3。一串“咔”按五声音阶往上走，最后一声正好落在最高音，接着才是“吧”。
// 配乐在内容露面时就尝试播（宿主不允许就等第一次点按）；音效只在玩家点过之后才响；切到后台就停。
import { SFX, LOOP } from './sfx-map.js';
const PRE = 0.15, VOL = 0.42;
let ac = null, master = null, musicBus = null, live = false, paused = false, turn = 0, voices = 0, track = null, pos = 0, quiet = false, bus = VOL, duckTo = 1, duckT = 0;
const FILES = ['first', 'sfx'], buffers = {}, loading = {}, files = {}, shift = {}, late = [];
function context() {
  if (ac) return ac; const Ctor = window.AudioContext || window.webkitAudioContext;
  ac = typeof dy !== 'undefined' && typeof dy.getAudioContext === 'function' ? dy.getAudioContext() : Ctor ? new Ctor() : null; if (!ac) return null;
  master = ac.createGain(); master.gain.value = 0.92; master.connect(ac.destination); musicBus = ac.createGain(); musicBus.gain.value = VOL; musicBus.connect(master); return ac;
}
const fetchFile = name => files[name] || (files[name] = fetch('assets/' + name + '.mp3').then(r => { if (!r.ok) throw new Error(name + ' ' + r.status); return r.arrayBuffer(); }).catch(e => { delete files[name]; throw e; }));
// 进场就把声音解码好，第一下点按才能马上响。宿主的声音上下文只有解码、播放、增益这几样，没有 resume / suspend / state，别去碰
function decode(name) {
  if (buffers[name] || loading[name]) return loading[name] || Promise.resolve(); const c = context(); if (!c) return Promise.resolve();
  return loading[name] = fetchFile(name).then(b => c.decodeAudioData(b.slice(0))).then(buf => {
    buffers[name] = buf; let s = 0;                         // 各家解码器开头多出来的空白不一样长，用 0.05 秒处的标记对齐
    if (name !== 'bgm') { const d = buf.getChannelData(0), n = Math.min(d.length, buf.sampleRate * 0.4 | 0); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > 0.2) { s = Math.max(0, i / buf.sampleRate - 0.05); break; } } else s = shift.first || 0;
    shift[name] = s; const now = Date.now(); for (const q of late.splice(0)) if (now - q.at < 450) q.go();
  }).catch(e => console.warn('[audio] 加载失败', name, e)).then(() => { delete loading[name]; });
}
function voice(name, gain, rate, delay) {
  const c = SFX[name]; if (!c || paused || !live || voices > 26) return; const file = FILES[c[2]], buf = buffers[file]; if (!buf) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g); g.connect(master); voices++;
  s.onended = () => { voices--; s.disconnect(); g.disconnect(); }; s.start(ac.currentTime + delay, c[0] + shift[file], c[1]);
}
const clip = (name, { gain = 1, rate = 1, delay = 0 } = {}) => { if (live && SFX[name] && !buffers[FILES[SFX[name][2]]]) { if (late.length < 8) late.push({ at: Date.now(), go: () => voice(name, gain, rate, delay) }); return; } voice(name, gain, rate, delay); };
// 配乐：切走时自己停掉并记住放到哪，回来从那儿接着放
function music() {
  if (track || paused || !buffers.bgm) return; const s = ac.createBufferSource(), a = PRE + (shift.bgm || 0); s.buffer = buffers.bgm; s.loop = true; s.loopStart = a; s.loopEnd = a + LOOP; s.connect(musicBus); s.start(ac.currentTime + 0.03, a + pos); track = { s, t: ac.currentTime + 0.03 };
}
function hold() { if (!track) return; pos = (pos + Math.max(0, ac.currentTime - track.t)) % LOOP; try { track.s.stop(); } catch { /* 还没开始 */ } track.s.disconnect(); track = null; }
const duck = (to, t) => { duckTo = to; duckT = t; };
const ORDER = () => decode('first').then(() => decode('bgm')).then(music).then(() => decode('sfx'));
const NOTE = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93], KEY = [72, 79, 84, 91], semi = n => Math.pow(2, n / 12);
// 一串“咔”有四种走法，换着来才听不腻；都用同一组音，都落在最高那个音上
const LAST = 9, ARP = [0, 2, 3, 5, 7, 8, 9], TUNE = [u => u * 9, (u, k) => u >= 1 ? LAST : u * 8 + (k % 2 ? 1.6 : -0.6), u => ARP[Math.round(u * 6)], u => u < 0.34 ? 5 - u * 12 : 1 + (u - 0.34) / 0.66 * 8];
export const audio = {
  load() { ORDER(); },                                    // 露面就放配乐；浏览器不许的话会先憋着，点第一下时自动响起来
  unlock() { if (live) return; live = true; if (!context()) return; try { if ('resume' in ac) ac.resume(); } catch { /* 宿主没有这一项 */ } ORDER(); },
  pause() { if (paused) return; if (ac) hold(); paused = true; },
  resume() { if (!paused) return; paused = false; if (ac) music(); },
  calm(on) { quiet = on; },
  update(dt) { if (!ac || paused) return; if (duckT > 0) duckT -= dt; const to = VOL * (quiet ? 0.55 : duckT > 0 ? duckTo : 1); if (Math.abs(to - bus) > 0.002) { bus += (to - bus) * Math.min(1, dt * (duckT > 0 ? 16 : 2.2)); musicBus.gain.value = bus; } },
  play(name, v) {
    turn++; const r = 0.97 + Math.random() * 0.06;
    switch (name) {
      case 'crack': { duck(0.25, 0.6); const m = NOTE[Math.max(0, Math.min(9, Math.round(TUNE[v.tune || 0](v.u, v.k))))]; let j = 0; while (j < 3 && KEY[j + 1] <= m) j++; return clip(v.fam + j + turn % 2, { gain: 0.46 + 0.3 * v.u, rate: semi(m - KEY[j]) * v.pitch }); }
      case 'fin': duck(0.12, 1.5); return clip('fin_' + v.fam, { gain: 1, rate: v.pitch });
      case 'sigh': return clip('sigh' + turn % 4, { gain: 0.5, rate: r * v.pitch * (v.c.up ? 1 : 1.12), delay: 0.34 });
      case 'who': return clip(v.id === 'rainbow' ? 'dawn' : 'w_' + v.id, { gain: 0.62, rate: v.pitch, delay: 0.62 });
      case 'ow': return clip('ow' + turn % 3, { gain: 0.34, rate: r * v.pitch, delay: 0.3 });
      case 'stuck': return clip('stuck' + turn % 2, { gain: 0.85, rate: r });
      case 'press': return clip('press', { gain: 0.5, rate: r });
      case 'tap': return clip('tap', { gain: 0.5, rate: r });
      case 'creak': return clip('creak' + turn % 2, { gain: 0.3, rate: r });
      case 'strain': return clip('strain', { gain: 0.5 });
      case 'slide': return clip('whoosh', { gain: 0.5, rate: r });
      case 'whoosh': return clip('whoosh', { gain: 0.35, rate: 1.3 });
      case 'land': return clip('land' + turn % 3, { gain: 0.42, rate: 1.25 });
      case 'thud': return clip('land' + turn % 3, { gain: 0.8, rate: 0.8 });
      case 'oops': duck(0, 1.2); clip('stuck0', { gain: 0.8, rate: 0.7 }); return clip('ow2', { gain: 0.6, rate: 0.8, delay: 0.1 });
      case 'all': return clip('all', { gain: 0.6, delay: 0.7 });
      case 'season': return clip('season', { gain: 0.9, delay: 0.1 });
      case 'hush': return clip('hush', { gain: 0.6 });
      case 'dawn': return clip('dawn', { gain: 0.6 });
      case 'rat': return clip('rat' + turn % 3, { gain: 0.6, rate: 0.85 + 0.5 * (v || 0) });
      default: return clip(name, { gain: 0.5, rate: r });
    }
  },
};
