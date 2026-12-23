// マザー・ジェリー：傘を傾けて泳ぐ巨大なクラゲ。透ける傘の中で生殖腺が光り、ひだの腕と長い触手が後ろへ流れる
import { D2R, Scene, paint, glow, ink, css, tone, rng, fbm, noise, curve, solid, maskOf, shade, path } from './kit.js';

const BL = ['#0a0424', '#34188a', '#8a4ae0', '#e08cff', '#fff0ff'], AR = ['#1a0430', '#7a1a8a', '#e04ac0', '#ff9ae0', '#fff4ff'], TN = ['#0a0a30', '#2a3ab0', '#5a90ff', '#a8e0ff', '#ffffff'], GO = ['#ffffff', '#fff0a8', '#ff9a4a'];
// 傘の座標：(u, v) は横 −1〜1、縦 0（ふち）〜1（頂）。o は中心・大きさ・傾き
const bellOf = (o) => (u, v) => { const X = u * o.w, Y = -v * o.h, c = Math.cos(o.a * D2R), s = Math.sin(o.a * D2R); return [o.x + X * c - Y * s, o.y + X * s + Y * c]; };
function jelly(S, o) {
  const P = bellOf(o), r = rng(o.seed), k = o.w / 300, g = o.gain ?? 1, big = k > 0.5, n = big ? 17 : 8, dom = (q, m = 1) => { const a = q * Math.PI; return P(-Math.cos(a) * m, Math.sin(a) ** 0.78 * m); };
  // ふち：手前へふくらむ弧に、ひらひらした切れ込み
  const rimAt = (t, d = 0) => P(-1 + 2 * t, -0.24 * Math.sin(t * Math.PI) - d), D = o.flow, end = (p, l, j, q) => { const a = D[0] * D2R, w = (s, f) => Math.sin(s * f + j * 1.7) * q * s; return Array.from({ length: 13 }, (_, i) => { const s = i / 12, X = s * l; const b = a + (D[1] + Math.sin(j * 2.3) * 13) * s * D2R; return [p[0] + Math.cos(b) * X - Math.sin(b) * w(s, 5 + (j * 1.37) % 3.4), p[1] + Math.sin(b) * X + Math.cos(b) * w(s, 5 + (j * 1.37) % 3.4)]; }); };
  // ---- 奥の触手
  const ten = (N, l, w, lum, sd) => S.layer((x) => { for (let i = 0; i < N; i++) { const t = (i + 0.5) / N, p = rimAt(t, 0.02), q = end(p, l * (0.42 + r() * 0.62), i + sd, 78 * k); ink(x, q, w * k * 1.9, '#060218', 1, 0.2); ink(x, q, w * k, css(tone(TN, lum)), 1, 0.2); ink(x, q.map((v) => [v[0] - w * k * 0.16, v[1]]), w * k * 0.3, css(tone(TN, Math.min(1, lum + 0.35))), 1, 0.2); if (big) { const c = curve(q, 5); for (let j = 3; j < c.length; j += 3) { x.beginPath(); x.arc(c[j][0], c[j][1], w * k * 0.62 * (1 - j / c.length * 0.6), 0, 7); x.fillStyle = css(tone(TN, Math.min(1, lum + 0.25))); x.fill(); } } } }, { ol: 0, sh: 0 });
  ten(big ? 15 : 6, 640 * k, 7, 0.42 * g, 3);
  // ---- ひだの腕：波打つふちの帯を、奥から手前へ
  const arm = (t, l, w, j, lum, v = 0.05) => { const c = curve(end(P(t, v), l * k, j, 60 * k), 14), N = c.length - 1, side = (s) => c.map((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(N, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = i / N, m = w * k * Math.sin(Math.min(1, q * 5 + 0.25) * 1.57) * (1 - q) ** 0.6 * (0.34 + 0.5 * noise(i * 0.42 + j * 9, s * 5 + 3) + 0.36 * noise(i * 1.05 + j * 5, s * 7 + 20)); return [p[0] - (b[1] - a[1]) / d * m * s, p[1] + (b[0] - a[0]) / d * m * s]; }), A = side(1), B = side(-1), f = shade(solid(maskOf((x) => { path(x, [...A, ...B.slice().reverse()]); x.fill(); }), 13 * k + 3, c.filter((_, i) => i % 3 === 0 && i < N - 3).flatMap((_, m) => { const i = m * 3; return [[...c[i], ...A[Math.min(N, i + 3)], 5 * k + 1.5, m % 2 ? 9 * k : -9 * k], [...c[i], ...B[Math.min(N, i + 3)], 5 * k + 1.5, m % 2 ? -9 * k : 9 * k]]; }).map((q) => q.length === 6 ? q : [q[0], q[1], ...q.slice(-4)])), { ao: 12 });
    S.layer((x) => { paint(x, f, AR, { gain: lum * g, rim: '#ffd8ff', rimA: 0.7, tex: (X, Y) => (fbm(X * 0.05, Y * 0.05) - 0.5) * 0.3 }); for (const L of [A, B]) ink(x, L.filter((_, i) => i % 2 === 0), 3.4 * k + 0.6, css(AR[4], 0.85), 0.8, 0.3); ink(x, c.filter((_, i) => i % 6 === 0).map((p) => [p[0], p[1]]), 6 * k, css(AR[0], 0.5), 0.9, 0.1); }, { ol: 2 + 1.4 * k, sh: 0.6, shB: 7 }); };
  for (const [t, l, w, j, lum] of big ? [[0.42, 560, 50, 4, 0.66], [-0.4, 600, 52, 1, 0.72], [0.18, 680, 58, 2.4, 0.9], [-0.12, 610, 60, 5.6, 1.04]] : [[0.25, 420, 60, 2, 0.8], [-0.2, 460, 60, 5, 1]]) arm(t, l, w, j, lum);
  // ---- すそ：ふちから垂れる、レースのひだ
  if (big) for (const [t, l, w, j] of [[0.86, 150, 40, 1], [-0.86, 150, 40, 2], [0.64, 190, 46, 3], [-0.64, 185, 46, 4], [0.38, 170, 50, 6], [-0.4, 175, 50, 7], [0.12, 205, 54, 8], [-0.14, 190, 54, 9]]) { const e = -0.24 * Math.sin((t + 1) / 2 * Math.PI) + 0.06; arm(t, l, w, j, 0.82, e); }
  // ---- 傘：ドーム
  const lap = Array.from({ length: n * 2 + 1 }, (_, i) => { const t = 1 - i / (n * 2); return [...rimAt(t, i % 2 ? 0.1 + 0.05 * noise(i, 4) : 0.0), i % 2 ? 0 : 1]; }), out = [...Array.from({ length: 19 }, (_, i) => dom(i / 18)), ...lap.slice(1, -1)];
  const ribs = Array.from({ length: n }, (_, i) => { const t = (i + 0.5) / n, e = rimAt(t, 0.0), u = -1 + 2 * t; return [0, 1, 2, 3].map((j) => { const q = j / 3; const m = P(u * Math.sin(q * 1.45 + 0.1), 0.98 - (0.98 + 0.2 * Math.sin(t * Math.PI)) * (1 - Math.cos(q * 1.571))); return j === 3 ? e : m; }); });
  const f = shade(solid(maskOf((x) => { path(x, out); x.fill(); }), 175 * k, ribs.flatMap((l) => l.slice(1).map((p, i) => [...l[i], ...p, 11 * k, -11 * k]))), { ao: 50 * k + 4, soft: 3 });
  const cc = P(0.05, 0.3);
  S.layer((x) => {
    // ふちほど明るく、まんなかは中が透ける
    paint(x, f, BL, { gain: 0.86 * g, rim: '#ffd0ff', rimA: 1, tex: (X, Y) => { const v = Math.hypot(X - cc[0], Y - cc[1]) / o.w; return (fbm(X * 0.02, Y * 0.02) - 0.5) * 0.24 - 0.26 * Math.max(0, 1 - v) + 0.2 * Math.max(0, v - 0.72); } });
    x.save(); path(x, out); x.clip();
    const c = P(0, 0.34); glow(x, c[0], c[1], o.w * 0.75, '#ff6ae0', 0.55 * g); glow(x, c[0], c[1], o.w * 0.4, '#ffb070', 0.6 * g);
    // 四つ葉の生殖腺：馬のひづめ形の光る輪
    for (const [u, v, w, h, a] of [[-0.02, 0.62, 0.26, 0.15, 0], [-0.36, 0.38, 0.24, 0.18, -10], [0.34, 0.38, 0.24, 0.18, 10], [0, 0.14, 0.33, 0.19, 0]]) { const l = Array.from({ length: 15 }, (_, i) => { const t = (i / 14 * 300 + 120 + a) * D2R; const z = 1 + 0.16 * Math.sin(i * 2.4 + u * 9); return P(u + Math.cos(t) * w * 0.62 * z, v + Math.sin(t) * h * 0.72 * z); }); for (const [q, col, al] of [[46, '#6a126a', 0.5], [32, '#ff5a8a', 0.55], [22, GO[2], 0.8], [12, GO[1], 0.9], [4, GO[0], 0.9]]) ink(x, l, q * k, css(col, al), 0.8, 0.8); if (big) for (let i = 0; i < 40; i++) { const p = l[(r() * 15) | 0]; x.beginPath(); x.arc(p[0] + (r() - 0.5) * 26 * k, p[1] + (r() - 0.5) * 20 * k, 1 + r() * 3 * k, 0, 7); x.fillStyle = css(r() > 0.5 ? '#fff8d0' : '#ff9a5a', 0.85); x.fill(); } }
    x.fillStyle = 'rgba(150,70,230,.3)'; x.fillRect(0, 0, 1000, 1000);
    // 放射の管
    for (const l of ribs) { ink(x, l, 6 * k + 0.6, css(BL[0], 0.32), 0, 1); ink(x, l.map((p) => [p[0] - 3 * k, p[1]]), 3 * k + 0.4, css(BL[4], 0.34), 0, 1); }
    if (big) for (let i = 0; i < 90; i++) { const p = P((r() - 0.5) * 1.8, r()), q = 1 + r() * r() * 5; x.beginPath(); x.arc(p[0], p[1], q, 0, 7); x.fillStyle = `rgba(255,236,255,${0.25 + r() * 0.5})`; x.fill(); }
    // ふちの帯とつや
    ink(x, Array.from({ length: 13 }, (_, i) => rimAt(i / 12, -0.045)), 11 * k, css(BL[4], 0.6), 0.5, 0.5); ink(x, Array.from({ length: 13 }, (_, i) => rimAt(i / 12, -0.085)), 5 * k, css(BL[0], 0.55), 0.5, 0.5);
    ink(x, Array.from({ length: 9 }, (_, i) => dom(0.14 + i / 8 * 0.3, 0.88)), 34 * k, 'rgba(255,255,255,.75)', 0.1, 0.1); ink(x, Array.from({ length: 6 }, (_, i) => dom(0.52 + i / 5 * 0.1, 0.9)), 16 * k, 'rgba(255,255,255,.6)', 0.1, 0.1);
    x.restore();
  }, { ol: 2 + 2.6 * k });
  // ふちの光る眼点
  if (big) { S.layer((x) => { for (let i = 0; i < n; i++) { const p = rimAt((i + 0.5) / n, 0.045), q = 8.5 * k; x.beginPath(); x.arc(p[0], p[1], q * 1.3, 0, 7); x.fillStyle = '#0a0424'; x.fill(); const h = x.createRadialGradient(p[0] - 2, p[1] - 3, 0, p[0], p[1], q); h.addColorStop(0, '#ffffff'); h.addColorStop(0.5, '#a8fff0'); h.addColorStop(1, '#1a9ad8'); x.beginPath(); x.arc(p[0], p[1], q, 0, 7); x.fillStyle = h; x.fill(); } }, { ol: 0, sh: 0 }); for (let i = 0; i < n; i += 1) { const p = rimAt((i + 0.5) / n, 0.045); glow(S.x, p[0], p[1], 26 * k, '#5ae0ff', 0.6); } }
  // ---- 手前の触手
  ten(big ? 11 : 0, 700 * k, 9, 0.62 * g, 11);
}
export function motherjelly() {
  const S = new Scene(), r = rng(8);
  jelly(S, { x: 742, y: 150, w: 62, h: 58, a: -34, flow: [52, 18], seed: 4, gain: 0.8 });
  jelly(S, { x: 880, y: 330, w: 48, h: 45, a: -14, flow: [66, 24], seed: 9, gain: 0.72 });
  jelly(S, { x: 372, y: 330, w: 268, h: 268, a: -38, flow: [44, 16], seed: 21 });
  jelly(S, { x: 118, y: 640, w: 74, h: 68, a: -42, flow: [40, 26], seed: 14, gain: 0.95 });
  jelly(S, { x: 300, y: 810, w: 50, h: 46, a: -20, flow: [52, 20], seed: 17, gain: 0.9 });
  S.layer((x) => { for (let i = 0; i < 26; i++) { const X = 60 + r() * 880, Y = 60 + r() * 880, q = 2 + r() * r() * 9; x.beginPath(); x.arc(X, Y, q, 0, 7); x.strokeStyle = 'rgba(200,220,255,.9)'; x.lineWidth = 1.4; x.stroke(); x.beginPath(); x.arc(X - q * 0.35, Y - q * 0.35, q * 0.25, 0, 7); x.fillStyle = '#fff'; x.fill(); } }, { ol: 0, sh: 0 });
  return S.finish({ edge: '#e8b8ff', edgeA: 0.7, glow: [[430, 380, 470, '#a02ad8', 0.45], [640, 720, 330, '#2a4ae0', 0.3]] });
}
