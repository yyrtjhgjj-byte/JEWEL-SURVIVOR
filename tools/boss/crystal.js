// 水晶と氷：面ごとに明るさの違う、両端のとがった角柱
import { css, tone, mix, clamp, lerp, rng } from './kit.js';
import { V } from './rig.js';

const LT = V.norm([-0.52, 0.66, 0.54]);
// 立体の向き（部品の座標系）を、画面の [右, 上, 手前] へ
const scr = (R, n) => { const w = R.R.map((q) => V.dot(q, n)); return [w[0], w[1] * R.cp - w[2] * R.sp, w[1] * R.sp + w[2] * R.cp]; };
// a から b へ伸びる 1 本。r は太さ、o: { n 角の数, t0・t1 とがり始める位置（0〜1）, blunt 根元の平らさ, lum 明るさ, seed }
export function crystal(x, R, a, b, r, cols, o = {}) {
  const q = rng(o.seed || ((a[0] * 71 + b[1] * 37 + r * 91) | 0) + 5), d = V.sub(b, a), L = V.len(d), ax = V.norm(d), ref = Math.abs(ax[1]) > 0.85 ? [1, 0, 0] : [0, 1, 0], u = V.norm(V.cross(ax, ref)), v = V.cross(ax, u), n = o.n || 6, ph = o.ph ?? q() * 1.5, w = Array.from({ length: n }, () => 0.8 + q() * 0.36);
  const ring = (t, k) => w.map((m, i) => { const g = ph + i / n * 6.283; return V.add(V.add(V.add(a, ax, L * (t + (q() - 0.5) * 0.05)), u, Math.cos(g) * r * k * m), v, Math.sin(g) * r * k * m); }), A = ring(o.t0 ?? 0.16, 0.86), B = ring(o.t1 ?? 0.66, 1), P0 = o.blunt ? ring(0, o.blunt) : null, tip = V.add(b, u, (q() - 0.5) * r * 0.3), F = [];
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; F.push(P0 ? [P0[i], P0[j], A[j], A[i]] : [a, A[j], A[i]], [A[i], A[j], B[j], B[i]], [B[i], B[j], tip]); }
  if (P0) F.push(P0.slice());
  const mid = V.add(a, ax, L * 0.5), faces = F.map((f) => { let m = V.norm(V.cross(V.sub(f[1], f[0]), V.sub(f[2], f[0]))); const c = f.reduce((s, p) => V.add(s, p, 1 / f.length), [0, 0, 0]); if (V.dot(m, V.sub(c, mid)) < 0) m = m.map((e) => -e); const s = scr(R, m); return { P: R.l(f), s, d: R.p(...c)[3] }; });
  const go = (f) => { x.beginPath(); f.P.forEach((p) => x.lineTo(p[0], p[1])); x.closePath(); }, vis = faces.filter((f) => f.s[2] > 0.02), U = R.u(...mid) * r;
  x.lineJoin = 'round'; x.strokeStyle = o.line || '#03040c'; x.lineWidth = o.lw || 7; for (const f of vis) { go(f); x.stroke(); }
  for (const f of vis.sort((g, h) => g.d - h.d)) {
    const l = clamp((o.lum || 0) + 0.03 + Math.max(0, V.dot(f.s, LT)) * 0.78 + (q() - 0.5) * 0.16), p = f.P, e = p[p.length > 3 ? 2 : 1], g = x.createLinearGradient(p[0][0], p[0][1], e[0], e[1]);
    g.addColorStop(0, css(tone(cols, clamp(l - 0.16)))); g.addColorStop(0.5, css(tone(cols, l))); g.addColorStop(1, css(tone(cols, clamp(l + 0.2)))); go(f); x.fillStyle = g; x.fill();
    // 中を走る光の筋（岩は、透けない面のざらつき）
    if (o.rock) { x.save(); x.clip(); const X = p.map((c) => c[0]), Y = p.map((c) => c[1]), ax0 = Math.min(...X), ay0 = Math.min(...Y), W = Math.max(...X) - ax0, Z = Math.max(...Y) - ay0; for (let i = W * Z / 90 | 0; i > 0; i--) { x.beginPath(); x.ellipse(ax0 + q() * W, ay0 + q() * Z, 1 + q() * 3.4, 0.8 + q() * 1.6, q() * 3, 0, 7); x.fillStyle = css(tone(cols, clamp(l + (q() - 0.5) * 0.4)), 0.4); x.fill(); } x.restore(); continue; }
    x.save(); x.clip(); for (let i = 0; i < 3; i++) { const t = q(), s = [lerp(p[0][0], p[1][0], t), lerp(p[0][1], p[1][1], t)], z = p[p.length - 1], h = [lerp(z[0], e[0], clamp(t + (q() - 0.5) * 0.7)), lerp(z[1], e[1], t)]; x.beginPath(); x.moveTo(...s); x.lineTo(...h); x.lineWidth = 1 + q() * U * 0.1; x.strokeStyle = css(tone(cols, clamp(l + 0.35)), 0.16 + q() * 0.22); x.stroke(); } x.restore();
  }
  // 裏の稜線が透けて見える
  if (!o.rock) { x.save(); x.beginPath(); for (const f of vis) { x.moveTo(...f.P[0]); f.P.slice(1).forEach((p) => x.lineTo(p[0], p[1])); x.closePath(); } x.clip(); x.lineWidth = 1.4; x.strokeStyle = css(cols[cols.length - 1], 0.22); for (const f of faces) if (f.s[2] <= 0.02) { go(f); x.stroke(); } x.restore(); }
  x.lineWidth = Math.max(1.3, U * 0.045); x.strokeStyle = css(mix(cols[cols.length - 1], cols[cols.length - 2], 0.3), o.rock ? 0.38 : 0.85); for (const f of vis) { go(f); x.stroke(); }
}
// 何本かをまとめて 1 枚に。list は [a, b, 太さ, 色, 追加の指定]。奥から描く
export const cluster = (S, R, list, o = {}) => S.layer((x) => { for (const [a, b, r, c, q] of list.map((e) => [e, R.p(...V.add(e[0], V.sub(e[1], e[0]), 0.5))[3]]).sort((g, h) => g[1] - h[1]).map((e) => e[0])) crystal(x, R, a, b, r, c, { lum: o.lum, ...q }); }, { ol: 3, sh: o.sh ?? 0.75, shB: o.shB });
