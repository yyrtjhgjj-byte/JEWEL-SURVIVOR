// 水：水面・泡の輪・飛沫（紙の上の座標）
import { D2R, ink, css, tone, mix, lerp, rng, fbm, curve, path, clamp } from './kit.js';

export const SEA = ['#020a16', '#07304e', '#10708e', '#58ccd6', '#f0fffc'];
export const drop = (x, X, Y, q, cols) => { x.beginPath(); x.arc(X, Y, q, 0, 7); const g = x.createRadialGradient(X - q * 0.4, Y - q * 0.4, 0, X, Y, q); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, css(tone(cols, 0.78))); g.addColorStop(1, css(tone(cols, 0.35))); x.fillStyle = g; x.fill(); };
// 水面 1 枚。top は波の線（左から右）、deep はまんなかの深さ。両端は細くとがり、下へ行くほど暗い
export function swell(S, top, deep, cols, o = {}) {
  const c = curve(top, 12), n = c.length - 1, r = rng(o.seed || 3), g = o.gain ?? 1, dp = (t) => deep * Math.sin(Math.min(1, Math.max(0, t)) * Math.PI) ** 0.55, at = (t, d) => { const p = c[clamp(Math.round(t * n), 0, n)]; return [p[0], p[1] + d * dp(t)]; };
  const pts = [...c.map((p) => [p[0], p[1]]), ...Array.from({ length: 24 }, (_, i) => { const t = 1 - (i + 0.5) / 24; return at(t, 1 + Math.sin(i * 1.9) * 0.05); })];
  S.layer((x) => {
    path(x, pts); x.save(); x.clip();
    // 列ごとに、波の頂から底へ暗くする
    for (let i = 0; i < n; i++) { const p = c[i], d = dp(i / n) + 14, w = c[i + 1][0] - p[0] + 1.5, sl = clamp((c[i + 1][1] - p[1]) / (w || 1), -0.6, 0.6), l = g * (0.72 - sl * 0.35), q = x.createLinearGradient(0, p[1], 0, p[1] + d); q.addColorStop(0, css(tone(cols, l + 0.12))); q.addColorStop(0.16, css(tone(cols, l * 0.82))); q.addColorStop(0.55, css(tone(cols, l * 0.48))); q.addColorStop(1, css(tone(cols, l * 0.2))); x.fillStyle = q; x.fillRect(p[0], p[1] - 4, w, d + 30); }
    // さざ波：奥ほど細かく、明暗の筋を互い違いに
    for (let j = 0; j < 120; j++) { const d = r() ** 1.3 * 0.92, t = r(), l = (0.03 + d * 0.09) * (0.6 + r()), a = [0, 0.33, 0.66, 1].map((k, m) => { const p = at(t + (k - 0.5) * l * 2, d); return [p[0], p[1] + [0, -3, 3, 0][m] * (0.6 + d)]; }), up = j % 3; ink(x, a, (2 + d * 7) * (up ? 1 : 1.3), css(up ? tone(cols, clamp(g * (0.95 - d * 0.5) + r() * 0.1)) : tone(cols, 0.06), up ? 0.75 : 0.6), 0.05, 0.05); }
    // 頂の泡
    for (let i = 0; i < n * 5; i++) { const t = r(), q = 1.2 + r() ** 3 * 8, p = at(t, 0), k = 0.5 + 0.5 * fbm(p[0] * 0.03, 3.7); if (k < 0.7) continue; x.beginPath(); x.arc(p[0], p[1] + r() ** 2 * 26 + 3, q, 0, 7); x.fillStyle = css(mix(tone(cols, 0.9), '#ffffff', r() * 0.7), 0.55 + 0.4 * g * r()); x.fill(); }
    x.restore();
  }, { ol: o.ol ?? 3.4, sh: o.sh ?? 0.6 });
}
// 体が水から出る所の泡の輪。rx・ry は輪の半径。手前半分は体に重なり、上へ飛沫が散る
export function foam(S, px, py, rx, ry, o = {}) {
  const r = rng(o.seed || 7), cols = o.cols || SEA, g = o.gain ?? 1, P = [];
  for (let i = 0; i < (o.n || 90); i++) { const a = (o.back ? -180 : 0) * D2R + r() * Math.PI, k = 0.82 + r() * 0.36, m = Math.abs(Math.cos(a)), up = r() ** 2.2 * ry * (o.up ?? 1.5) * (0.4 + 0.6 * m); P.push([px + Math.cos(a) * rx * k, py + Math.sin(a) * ry * k - up, (0.05 + r() ** 2 * 0.13) * rx * (o.k || 1) * (1 - up / (ry * 4)), r()]); }
  P.sort((a, b) => a[1] - b[1]);
  // 外へ広がる波紋
  S.layer((x) => { for (const [k, w] of [[1.3, 5], [1.62, 3.5], [1.95, 2.2]]) for (const [a0, a1] of [[0.12, 0.44], [0.52, 0.9]]) ink(x, Array.from({ length: 6 }, (_, i) => { const a = lerp(a0, a1, i / 5) * Math.PI; return [px + Math.cos(a) * rx * k, py + Math.sin(a) * ry * k]; }), w, css(tone(cols, 0.85 * g), 0.9), 0.1, 0.1); }, { ol: 0, sh: 0 });
  S.layer((x) => { for (const [X, Y, q, v] of P) { const t = clamp(0.62 + 0.38 * v) * g; x.beginPath(); x.arc(X, Y, q, 0, 7); const h = x.createRadialGradient(X - q * 0.4, Y - q * 0.5, 0, X, Y, q); h.addColorStop(0, css(tone(cols, Math.min(1, t + 0.25)))); h.addColorStop(0.55, css(tone(cols, t * 0.95))); h.addColorStop(1, css(tone(cols, t * 0.62))); x.fillStyle = h; x.fill(); } }, { ol: o.ol ?? 2.6, sh: 0.5, shB: 6 });
  S.layer((x) => { for (let i = 0; i < (o.drops ?? 22); i++) { const a = (-90 + (r() - 0.5) * 150) * D2R, d = rx * (0.55 + r() * 0.85), q = rx * (0.014 + r() ** 2 * 0.05); drop(x, px + Math.cos(a) * d * 1.15, py + Math.sin(a) * d * (o.high ?? 0.9), q, cols); } }, { ol: 1.8, sh: 0 });
}
// 水の舌：骨の点（[x, y, 太さ]）に沿って、筋の通った水の帯がのびる。先で巻き、飛沫になる
export function stream(S, pts, cols, o = {}) {
  const c = curve(pts, 14), n = c.length - 1, r = rng(o.seed || 5), nrm = (i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; }, at = (i, k) => { const m = nrm(i); return [c[i][0] + m[0] * c[i][2] * k, c[i][1] + m[1] * c[i][2] * k]; }, g = o.gain ?? 1, sd = o.light || -1, mw = Math.max(...c.map((p) => p[2])) * 0.8;
  S.layer((x) => {
    path(x, [...c.map((_, i) => at(i, 1)), ...c.map((_, i) => at(n - i, -1))]); x.fillStyle = css(tone(cols, 0.3 * g)); x.fill(); x.save(); x.clip();
    const K = 13; for (let j = 0; j < K; j++) { const v = (j + 0.5) / K * 2 - 1, l = clamp((0.5 + v * sd * 0.34 + (r() - 0.5) * 0.26) * g), i0 = (r() * n * 0.2) | 0; ink(x, c.slice(i0).filter((_, i) => i % 3 === 0).map((_, i) => at(Math.min(n, i0 + i * 3), v + Math.sin(i * 0.8 + j) * 0.09)), mw * 2.5 / K * (0.7 + r() * 0.9), css(tone(cols, l), 0.95), 0.8, 0.3); }
    for (let j = 0; j < 7; j++) { const v = r() * 1.7 - 0.85, i0 = (r() * n * 0.6) | 0; ink(x, Array.from({ length: 5 }, (_, i) => at(Math.min(n, i0 + ((i * n * 0.08) | 0)), v + i * 0.03)), 2 + r() * 3, 'rgba(255,255,255,.8)', 0.1, 0.1); }
    x.restore();
  }, { ol: o.ol ?? 3.4, sh: o.sh ?? 0.6 });
}
