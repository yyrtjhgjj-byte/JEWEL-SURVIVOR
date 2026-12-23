// マグマ・ワーム：渦を巻く牙の口をこちらへ開く。岩の殻の割れ目から溶岩が光る。胴の節（wormseg）は 1 つずつ別に貼る
import { D2R, Scene, paint, path, horn, glow, ink, drip, css, tone, lerp, rng, fbm, noise, cells } from './kit.js';
import { Rig, V, form, seam } from './rig.js';
import { eyes } from './parts.js';

const RK = ['#050308', '#24181e', '#574044', '#a07c70', '#ffdcb4'], MT = ['#1a0206', '#7a1410', '#d8421a', '#ff9a3a', '#ffe8a0'], HOT = ['#5a0a02', '#e03a08', '#ff8a14', '#ffd84a', '#fffce0'], HN = ['#120a0c', '#54403c', '#b09a88', '#fff0d8'], RIM = '#ff9a3a';
const rock = (S, f, g = 1, o = {}) => S.layer((x) => { paint(x, f, RK, { gain: g, rim: RIM, rimA: 0.75, tex: (X, Y) => { const w = (fbm(X * 0.03, Y * 0.03) - 0.5) * 26, z = o.cell || 46, [e, i] = cells((X + w) / z, (Y - w) / z), [e2, i2] = cells((X - w) / (z * 0.42) + 9, (Y + w) / (z * 0.42)); return (e < 0.09 ? -0.42 : e < 0.17 ? 0.16 : 0) + (i - 0.5) * 0.24 + (e2 < 0.07 ? -0.13 : 0) + (i2 - 0.5) * 0.12 + (noise(X * 0.5, Y * 0.5) - 0.5) * 0.08; } }); if (o.over) { x.save(); x.globalCompositeOperation = 'source-atop'; o.over(x); x.restore(); } }, { ol: o.ol ?? 4, sh: o.sh });
// 溶岩の割れ目：線に沿って、暗い縁 → 赤 → 黄
const lava = (x, P, w) => { ink(x, P, w * 1.9, '#140204', 0.6, 0.1); ink(x, P, w * 1.2, '#ff4a0a', 0.6, 0); ink(x, P, w * 0.55, '#ffe07a', 0.5, 0); };
export function worm() {
  const S = new Scene(), r = rng(23), R = new Rig({ yaw: -24, pitch: 4, k: 104, c: [500, 500], at: [0, 0, 0], eye: 9 }), TA = Math.PI * 2, ring = (k, z, n = 32, w = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * TA, q = k * (1 + w * Math.sin(a * 5 + 1)); return [Math.cos(a) * q, Math.sin(a) * q, z]; });
  glow(S.x, 500, 500, 470, '#ff4a0a', 0.5);
  // ---- 首の節：奥から
  for (const [z, k, g] of [[-3.6, 1.9, 0.5], [-2.5, 2.2, 0.66], [-1.35, 2.45, 0.82]]) {
    S.layer((x) => { for (let i = 0; i < 13; i++) { const a = i / 13 * TA + z, c = Math.cos(a), s = Math.sin(a); horn(x, R.l([[c * k * 0.92, s * k * 0.92, z], [c * k * 1.28, s * k * 1.28, z - 0.1], [c * k * 1.62, s * k * 1.62, z - 0.65]]), R.u(0, 0, z) * 0.22, HN, { lw: 4, lum: (g - 1) * 0.5 + 0.1, ribs: 4 }); } }, { ol: 3 });
    const pts = [...ring(k, z, 18, 0.03).map((p) => [...p, 0.62])]; pts.push(pts[0]); rock(S, form(R, [pts, [[0, 0, z, k]]], { k: 10, th: 14, bumps: Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TA; return [[Math.cos(a) * k * 0.9, Math.sin(a) * k * 0.9, z + 0.6], [Math.cos(a) * k * 1.3, Math.sin(a) * k * 1.3, z], 0.09, -0.24]; }) }), g, { over: (x) => { for (let i = 0; i < 12; i++) { const a = (i + 0.5) / 12 * TA; lava(x, R.l([[Math.cos(a) * k * 0.96, Math.sin(a) * k * 0.96, z + 0.62], [Math.cos(a + 0.05) * k * 1.12, Math.sin(a + 0.05) * k * 1.12, z + 0.5], [Math.cos(a) * k * 1.3, Math.sin(a) * k * 1.3, z]]), 12); } } });
  }
  // ---- 大あご：左右から挟む 4 本
  const jaw = (a, l, w, g) => { const c = Math.cos(a), s = Math.sin(a), P = [[c * 2.6, s * 2.6, -0.2, 0.6 * w], [c * 3.35, s * 3.35, 0.6, 0.5 * w], [c * 3.35 * l, s * 3.35 * l, 1.5, 0.36 * w], [c * 2.9 * l, s * 2.9 * l, 2.1, 0.27 * w]]; S.layer((x) => horn(x, R.l([[c * 3.15 * l, s * 3.15 * l, 1.9], [c * 2.7 * l - s * 0.1, s * 2.7 * l, 2.7], [c * 1.95 * l, s * 1.95 * l, 2.9], [c * 1.35 * l, s * 1.35 * l, 2.7]]), 0.3 * w * R.u(0, 0, 2.4), HN, { lw: 4.4, lum: (g - 1) * 0.5 + 0.16 }), { ol: 3.2 }); rock(S, form(R, [P], { k: 8, bumps: [0.2, 0.45, 0.7].flatMap((t) => { const i = Math.floor(t * 3), m = t * 3 - i, p = [0, 1, 2].map((j) => lerp(P[i][j], P[i + 1][j], m)); return [[p, V.add(p, [0.02, 0, 0]), 0.2, 0.2]]; }) }), g, { over: (x) => lava(x, R.l([[c * 2.9, s * 2.9, 0.6], [c * 3.3, s * 3.3, 1.1], [c * 3.2 * l, s * 3.2 * l, 1.8]]), 11) }); };
  // 額の角
  S.layer((x) => { for (const [a, l, w] of [[64, 1.8, 0.4], [116, 1.6, 0.38], [90, 1.2, 0.3], [36, 1.1, 0.26], [146, 1.0, 0.25]]) { const c = Math.cos(a * D2R), s = Math.sin(a * D2R); horn(x, R.l([[c * 2.2, s * 2.2, 0.2], [c * (2.3 + l * 0.6), s * (2.3 + l * 0.6), 0.5], [c * (2.2 + l * 1.05), s * (2.3 + l), -0.7]]), w * R.u(0, 2, 0), HN, { lw: 4.4, ribs: 5, lum: 0.1 }); } }, { ol: 3.4 });
  jaw(28 * D2R, 0.98, 0.9, 0.95); jaw(152 * D2R, 0.98, 0.86, 0.8);
  // ---- 頭の殻：口のまわりの厚い輪
  const hood = ring(2.25, 0.2, 20, 0.05).map((p, i) => [...p, 0.72 + 0.1 * Math.sin(i * 2.1)]); hood.push(hood[0]);
  rock(S, form(R, [hood], { k: 9, th: 12, bumps: [...Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TA + 0.2; return [[Math.cos(a) * 1.7, Math.sin(a) * 1.7, 0.9], [Math.cos(a + 0.06) * 3, Math.sin(a + 0.06) * 3, 0], 0.08, -0.3]; }), ...Array.from({ length: 22 }, () => { const a = r() * TA, k = 2 + r() * 0.8, p = [Math.cos(a) * k, Math.sin(a) * k, 0.8]; return [p, V.add(p, [0.02, 0, 0]), 0.1 + r() * 0.12, 0.16]; })] }), 1, { over: (x) => { for (let i = 0; i < 10; i++) { const a = i / 10 * TA + 0.2; let k = 1.75, b = a; const P = []; while (k < 3) { P.push([Math.cos(b) * k, Math.sin(b) * k, 0.9 - (k - 1.7) * 0.6]); k += 0.24; b += (r() - 0.5) * 0.12; } lava(x, R.l(P), 13); } } });
  // ---- 口：肉の壁に、牙の輪が 4 段。奥で溶岩が煮える
  const mouth = ring(1.72, 0.66, 40, 0.03);
  S.layer((x) => { path(x, R.l(mouth)); x.save(); x.clip(); const c = R.p(0, 0, -2.6), o = R.p(0, 0, 0.6), g = x.createRadialGradient(c[0], c[1], 6, o[0], o[1], R.u(0, 0, 0.6) * 1.8); [['#fffbd0', 0], ['#ffc83a', 0.13], ['#ff5a0a', 0.28], ['#8a1408', 0.52], ['#3a0608', 0.8], ['#140206', 1]].forEach(([v, t]) => g.addColorStop(t, v)); x.fillStyle = g; x.fillRect(0, 0, 1000, 1000);
    for (let j = 0; j < 9; j++) { const z = 0.4 - j * 0.36, k = 1.6 - j * 0.11; const P = R.l(ring(k, z, 36, 0.03)); x.beginPath(); P.forEach((p) => x.lineTo(...p)); x.closePath(); x.lineWidth = 9 - j * 0.6; x.strokeStyle = css(tone(MT, 0.62 - j * 0.02), 0.5); x.stroke(); x.lineWidth = 3; x.strokeStyle = 'rgba(20,0,4,.7)'; x.stroke(); }
    x.restore(); }, { ol: 0, sh: 0 });
  for (const [k, z, n, l, w, lum] of [[0.92, -2.1, 11, 0.42, 0.1, -0.06], [1.16, -1.2, 13, 0.52, 0.12, 0], [1.4, -0.35, 15, 0.62, 0.14, 0.06], [1.66, 0.5, 17, 0.78, 0.17, 0.14]]) S.layer((x) => { for (let i = 0; i < n; i++) { const a = (i + (n % 2) * 0.5) / n * TA + z, c = Math.cos(a), s = Math.sin(a), q = l * (0.8 + ((i * 7) % 5) * 0.1); horn(x, R.l([[c * k, s * k, z], [c * (k - q * 0.45), s * (k - q * 0.45), z + 0.34], [c * (k - q), s * (k - q), z + 0.18]]), w * R.u(0, 0, z), HN, { lw: 3.4, lum, tipLum: 0.3 }); } }, { ol: 2, sh: 0.6, shB: 5, shX: 3, shY: 5 });
  // 歯ぐき
  { const g = mouth.filter((_, i) => i % 2 === 0).map((p, i) => [p[0], p[1], p[2] + 0.02, 0.17 + 0.04 * Math.sin(i * 2.3)]); g.push(g[0]); const f = form(R, [g], { k: 5 }); S.layer((x) => paint(x, f, MT, { gain: 0.86, rim: '#ffe0a0', tex: (X, Y) => (fbm(X * 0.08, Y * 0.08) - 0.5) * 0.4 }), { ol: 3.4 }); }
  // よだれの溶岩
  S.layer((x) => { for (const [a, l, w] of [[-112, 1.1, 0.2], [-84, 0.6, 0.15], [-68, 1.4, 0.22], [-46, 0.55, 0.14]]) { const p = R.p(Math.cos(a * D2R) * 1.74, Math.sin(a * D2R) * 1.74, 0.8), u = p[3] && R.u(0, 0, 0.8); drip(x, p[0], p[1], l * u, w * u, HOT); } }, { ol: 2.6, sh: 0.5 });
  // ---- 目：殻のすきまに並ぶ
  eyes(S, R, [[62, 2.5, 0.3, -28], [118, 2.5, 0.29, 28], [92, 2.62, 0.2, 0], [38, 2.62, 0.19, -46], [143, 2.6, 0.18, 46], [18, 2.68, 0.13, -60]].map(([a, k, q, roll]) => ({ p: [Math.cos(a * D2R) * k, Math.sin(a * D2R) * k, 0.82], r: q, look: [-0.2, 0.35], cols: ['#ffd890', '#fffbd0', '#ffc21a', '#a82a02'], open: 1, frown: 0.35, roll, iris: 0.86, slit: 1, slitA: 0 })), (x, f) => paint(x, f, RK, { gain: 0.75, rim: RIM }), { glow: 0.6, lid: 1.22, dim: 0.4 });
  jaw(-34 * D2R, 0.95, 0.96, 1.06); jaw(-146 * D2R, 0.95, 0.92, 0.95);
  S.layer((x) => { for (let i = 0; i < 26; i++) { const a = r() * TA, k = 380 + r() * 90, q = 2 + r() * 5; x.beginPath(); x.arc(500 + Math.cos(a) * k, 500 + Math.sin(a) * k, q, 0, 7); x.fillStyle = css(tone(HOT, 0.4 + r() * 0.5)); x.fill(); } }, { ol: 1.6, sh: 0 });
  return S.finish({ edge: '#ffb070', edgeA: 0.7, glow: [[500, 500, 490, '#e04a0a', 0.4]] });
}
export function wormseg() {
  const S = new Scene(), r = rng(9), R = new Rig({ yaw: -7, pitch: 12, k: 150, c: [500, 500], at: [0, 0, 0], eye: 14 }), TA = Math.PI * 2;
  S.layer((x) => { for (let i = 0; i < 12; i++) { const a = i / 12 * TA + 0.2, c = Math.cos(a), s = Math.sin(a); horn(x, R.l([[c * 1.85, s * 1.85, -0.3], [c * 2.35, s * 2.35, -0.2], [c * 2.9, s * 2.9, -0.7]]), 0.36 * 150, HN, { lw: 7, ribs: 4, lum: 0.08 }); } }, { ol: 6 });
  const plate = Array.from({ length: 8 }, (_, i) => { const a = i / 8 * TA + 0.4; return [Math.cos(a) * 1.35, Math.sin(a) * 1.35]; });
  rock(S, form(R, [[[0, 0, -0.2, 2.0]], ...plate.map(([a, b]) => [[a, b, 0.7, 0.72]]), [[0, 0, 1.3, 0.85]]], { k: 12, th: 14, bumps: [...plate.map(([a, b], i) => { const n = plate[(i + 1) % 8], m = [(a + n[0]) / 2, (b + n[1]) / 2]; return [[m[0] * 0.7, m[1] * 0.7, 1.6], [m[0] * 1.5, m[1] * 1.5, 0.6], 0.12, -0.34]; }), ...Array.from({ length: 26 }, () => { const a = r() * TA, k = r() * 1.8, p = [Math.cos(a) * k, Math.sin(a) * k, 1.2]; return [p, V.add(p, [0.02, 0, 0]), 0.1 + r() * 0.14, 0.16]; })] }), 1, { ol: 7, cell: 92, over: (x) => { plate.forEach(([a, b], i) => { const n = plate[(i + 1) % 8], m = [(a + n[0]) / 2, (b + n[1]) / 2]; lava(x, R.l([[m[0] * 0.62, m[1] * 0.62, 1.7], [m[0] * 0.95 + 0.06, m[1] * 0.95, 1.4], [m[0] * 1.2, m[1] * 1.2, 1.0], [m[0] * 1.6, m[1] * 1.6, 0.3]]), 23); }); for (let i = 0; i < 7; i++) { let a = i / 7 * TA, k = 0.1; const P = []; while (k < 0.95) { P.push([Math.cos(a) * k, Math.sin(a) * k, 1.95 - k * 0.3]); k += 0.2; a += (r() - 0.5) * 0.7; } lava(x, R.l(P), 17); } } });
  return S.finish({ edge: '#ffb070', edgeA: 0.6, glow: [[500, 500, 480, '#e04a0a', 0.3]] });
}
