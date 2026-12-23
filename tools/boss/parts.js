// 海と宇宙のものの部品：鱗の肌、ひれ、立体の目玉、とげ
import { W, D2R, paint, scales, warts, wet, maskOf, solid, shade, tubes, path, ink, horn, BONE, css, tone, mix, clamp, lerp, curve, rng, fbm, glow } from './kit.js';
import { V, form } from './rig.js';

// 体の一部の色替え：立体の線 left と right（上から下へ、同じ数の点）にはさまれた所だけ cols2 にする
export function zone(R, left, right, cols, cols2, soft = 26) {
  const A = R.l(left), B = R.l(right), at = (l, Y) => { if (Y <= l[0][1]) return l[0][0]; for (let i = 1; i < l.length; i++) if (Y <= l[i][1]) { const t = (Y - l[i - 1][1]) / (l[i][1] - l[i - 1][1] || 1), k = t * t * (3 - 2 * t); return lerp(l[i - 1][0], l[i][0], k); } return l[l.length - 1][0]; }, top = Math.min(A[0][1], B[0][1]);
  return (X, Y) => { const a = at(A, Y), b = at(B, Y), n = (fbm(X * 0.035, Y * 0.035) - 0.5) * soft * 1.6, k = clamp((Math.min(X - a, b - X) + n) / soft + 0.5) * clamp((Y - top) / 40); return k <= 0 ? cols : k >= 1 ? cols2 : cols.map((c, i) => mix(c, cols2[i], k)); };
}
// 鱗の肌を塗って 1 枚重ねる。cols は色の段、または (x, y) => 色の段
export const scaly = (S, f, cols, o = {}) => S.layer((x) => {
  const at = typeof cols === 'function' ? cols : () => cols;
  paint(x, f, typeof cols === 'function' ? (X, Y) => cols(X, Y) : cols, { gain: 0.7 * (o.gain || 1), rim: o.rim });
  scales(x, f, { size: o.size || 12, gap: (o.size || 12) * 0.93, dir: f.dir, cols: at, seed: o.seed || 4, rim: o.rim, gain: o.gain || 1 }); if (o.over) o.over(x);
}, { ol: o.ol ?? 4, sh: o.sh });
// ぬめった肌。wart はいぼの大きさ（0 でなし）
export const slimy = (S, f, cols, o = {}) => S.layer((x) => {
  paint(x, f, cols, { gain: o.gain || 1, rim: o.rim, rimA: o.rimA ?? 0.6, tex: (X, Y) => (fbm(X * 0.04, Y * 0.04) - 0.5) * 0.3 + (fbm(X * 0.14 + 9, Y * 0.14) - 0.5) * 0.16 });
  if (o.wart) warts(x, f, { n: 5200, size: (X, Y) => (fbm(X * 0.02, Y * 0.02) > (o.bare ?? 0.5) ? o.wart * (0.4 + fbm(X * 0.03 + 4, Y * 0.03)) : 0), cols: typeof cols === 'function' ? cols : () => cols, seed: o.seed || 6 });
  wet(x, f, { dir: f.dir, n: o.wet ?? 600, min: 0.66, len: 10, w: 2, col: '#ffffff', a: 0.6 }); if (o.over) o.over(x);
}, { ol: o.ol ?? 4, sh: o.sh });
// ひれ：付け根の線 base と、とげの先 tips（どちらも [x, y, z]、同じ数）の間に膜を張る
export function fin(S, R, base, tips, cols, o = {}) {
  const B = R.l(base), T = R.l(tips), n = T.length, out = [B[0]], g = o.gain || 1;
  for (let i = 0; i < n; i++) { out.push([...T[i], 1]); if (i < n - 1) { const m = [(T[i][0] + T[i + 1][0]) / 2, (T[i][1] + T[i + 1][1]) / 2], b = [(B[i][0] + B[i + 1][0]) / 2, (B[i][1] + B[i + 1][1]) / 2]; out.push([lerp(m[0], b[0], o.cut ?? 0.22), lerp(m[1], b[1], o.cut ?? 0.22)]); } }
  out.push([...B[n - 1], 1], ...B.slice(0, -1).reverse().map((p) => [...p, 1]));
  const wd = (i) => Math.hypot(T[i][0] - B[i][0], T[i][1] - B[i][1]) * 0.05 + 2, bow = (i) => { const d = [T[i][0] - B[i][0], T[i][1] - B[i][1]], k = (o.bow ?? 0.08); return [B[i], [(B[i][0] + T[i][0]) / 2 - d[1] * k, (B[i][1] + T[i][1]) / 2 + d[0] * k], T[i]]; };
  const f = shade(solid(maskOf((x) => { path(x, out); x.fill(); }), 10, B.flatMap((_, i) => { const l = bow(i); return [[...l[0], ...l[1], 7, 9], [...l[1], ...l[2], 6, 7]]; })), { soft: 2 });
  return S.layer((x) => {
    paint(x, f, cols, { gain: g, rim: o.rim, tex: (X, Y) => (fbm(X * 0.05, Y * 0.05) - 0.5) * 0.4 });
    for (let i = 0; i < n - 1; i++) for (const k of [0.3, 0.5, 0.72]) ink(x, [[lerp(B[i][0], B[i + 1][0], k), lerp(B[i][1], B[i + 1][1], k)], [lerp(T[i][0], T[i + 1][0], k) * 0.8 + lerp(B[i][0], B[i + 1][0], k) * 0.2, lerp(T[i][1], T[i + 1][1], k) * 0.8 + lerp(B[i][1], B[i + 1][1], k) * 0.2]], 2, css(cols[0], 0.5), 1, 0);
    for (let i = 0; i < n; i++) horn(x, bow(i), wd(i), o.bone || cols, { lw: 2.4, lum: (g - 1) * 0.3 + 0.08 });
  }, { ol: o.ol ?? 3.4, sh: o.sh ?? 0.6, shB: 8 });
}
// 目玉の集まり。E は { p: [x, y, z], r（1 単位）, look: [右, 下]（−1〜1）, cols: [白目, 虹彩の光, 虹彩, 虹彩の縁], open 0〜1, slit, roll, lash }。まぶたは肌 skin(x, 形) で塗る
export function eyes(S, R, E, skin, o = {}) {
  const q = E.map((e) => { const a = R.p(...e.p), r = R.u(...e.p) * e.r; return { ...e, x: a[0], y: a[1], r, z: a[3], a: (e.roll || 0) * D2R }; }).sort((a, b) => a.z - b.z);
  const almond = (e, k = 1) => { const c = Math.cos(e.a), s = Math.sin(e.a), h = e.open ?? 1, w = 1 - (e.frown || 0); return [[-1.0, 0.04, 1], [-0.55, -0.62 * h * w], [0, -0.86 * h * w], [0.55, -0.66 * h * w], [1.0, 0, 1], [0.5, 0.52 * h], [0, 0.68 * h], [-0.52, 0.5 * h]].map(([u, v, t]) => { const X = u * e.r * k, Y = v * e.r * k; return t ? [e.x + X * c - Y * s, e.y + X * s + Y * c, 1] : [e.x + X * c - Y * s, e.y + X * s + Y * c]; }); };
  const open = q.filter((e) => (e.open ?? 1) > 0);
  if (open.length) S.layer((x) => {
    for (const e of open) {
      const [w, hi, md, dk] = e.cols, r = e.r, l = e.look || [0, 0], c = [e.x + l[0] * r * 0.42, e.y + l[1] * r * 0.42], sq = 1 - 0.3 * Math.hypot(...l), an = Math.atan2(l[1], l[0]), ir = r * (e.iris || 0.56), rr = rng((e.x * 3 + e.y) | 0);
      x.save(); x.beginPath(); x.arc(e.x, e.y, r * 1.02, 0, 7); x.clip();
      const g = x.createRadialGradient(e.x - r * 0.35, e.y - r * 0.4, 0, e.x, e.y, r * 1.1); g.addColorStop(0, css(mix(w, '#ffffff', 0.5))); g.addColorStop(0.55, css(w)); g.addColorStop(1, css(mix(w, '#1a0418', 0.75))); x.fillStyle = g; x.fillRect(e.x - r * 1.1, e.y - r * 1.1, r * 2.2, r * 2.2);
      for (let i = 0; i < 12 && r > 14; i++) { const a = i / 12 * 6.283 + rr(), p = (t, d) => [e.x + Math.cos(a + d) * r * t, e.y + Math.sin(a + d) * r * t]; ink(x, [p(1, 0), p(0.85, 0.1 * (rr() - 0.5)), p(0.68, 0.3 * (rr() - 0.5))], r * 0.035, 'rgba(170,20,50,.7)', 1, 0); }
      x.save(); x.translate(c[0], c[1]); x.rotate(an); x.scale(sq, 1);
      const i = x.createRadialGradient(0, 0, 0, 0, 0, ir); i.addColorStop(0, css(hi)); i.addColorStop(0.45, css(md)); i.addColorStop(0.86, css(mix(md, dk, 0.6))); i.addColorStop(1, css(mix(dk, '#04000a', 0.6))); x.fillStyle = i; x.beginPath(); x.arc(0, 0, ir, 0, 7); x.fill();
      const N = Math.max(12, Math.round(r * 0.9)); for (let k = 0; k < N; k++) { const a = k / N * 6.283, d = 0.3 + rr() * 0.2, e2 = 0.72 + rr() * 0.22; x.strokeStyle = css(k % 2 ? hi : dk, 0.55); x.lineWidth = Math.max(0.8, r * 0.022); x.beginPath(); x.moveTo(Math.cos(a) * ir * d, Math.sin(a) * ir * d); x.lineTo(Math.cos(a) * ir * e2, Math.sin(a) * ir * e2); x.stroke(); }
      x.rotate(-an); x.fillStyle = '#04000a'; x.beginPath(); if (e.slit) x.ellipse(0, 0, ir * 0.17, ir * 0.78, (e.slitA || 0) * D2R, 0, 7); else x.arc(0, 0, ir * (e.pupil || 0.36), 0, 7); x.fill(); x.restore();
      // 上まぶたの影と、照り
      const s = x.createLinearGradient(0, e.y - r, 0, e.y + r * 0.1); s.addColorStop(0, `rgba(6,0,16,${o.dim ?? 0.85})`); s.addColorStop(1, 'rgba(6,0,16,0)'); x.fillStyle = s; x.fillRect(e.x - r * 1.1, e.y - r * 1.1, r * 2.2, r * 1.3);
      x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(e.x - r * 0.3, e.y - r * 0.3, r * 0.17, r * 0.11, -0.6, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.arc(e.x + r * 0.34, e.y + r * 0.34, r * 0.07, 0, 7); x.fill(); x.restore();
    }
  }, { ol: 0, sh: 0 });
  // まぶた：ひとまわり大きい球を肌で塗り、目の形に抜く
  const f = shade(tubes(q.map((e) => [[e.x, e.y, e.r * (o.lid || 1.24), e.z]]), 6), { soft: 2, ao: 16 });
  S.layer((x) => {
    skin(x, f); x.save(); x.globalCompositeOperation = 'destination-out'; for (const e of open) { path(x, almond(e)); x.fill(); } x.restore();
    for (const e of q) {
      const c = Math.cos(e.a), s = Math.sin(e.a), P = (l) => l.map(([u, v]) => [e.x + (u * c - v * s) * e.r, e.y + (u * s + v * c) * e.r]), h = e.open ?? 1, w = 1 - (e.frown || 0) * 0.8, L = e.line || '#0a0214';
      if (h > 0) { ink(x, P([[-1.14, 0.1], [-0.6, -0.86 * h * w - 0.06], [0, -1.02 * h * w - 0.02], [0.6, -0.88 * h * w - 0.06], [1.14, 0.04]]), e.r * 0.09, css(L, 0.75), 0.2, 0.2); ink(x, P([[-0.8, 0.5 * h + 0.1], [0, 0.82 * h + 0.06], [0.8, 0.5 * h + 0.1]]), e.r * 0.06, css(L, 0.6), 0.1, 0.1); }
      else { ink(x, P([[-1.0, -0.02], [-0.5, 0.3], [0, 0.4], [0.5, 0.3], [1.0, -0.04]]), e.r * 0.13, L, 0.5, 0.4); ink(x, P([[-0.86, -0.3], [0, -0.06], [0.86, -0.32]]), e.r * 0.05, css(L, 0.55), 0.1, 0.1); ink(x, P([[-0.7, -0.56], [0, -0.36], [0.7, -0.58]]), e.r * 0.045, css(L, 0.45), 0.1, 0.1); for (const [y, q, w] of [[0.58, 0.8, 0.05], [0.76, 0.6, 0.04], [-0.76, 0.5, 0.035]]) ink(x, P([[-q, y - 0.16], [0, y], [q, y - 0.18]]), e.r * w, css(L, 0.5), 0.1, 0.1); for (let i = 0; i < 9 && e.r > 30; i++) { const t = i / 8 * 2 - 1; ink(x, P([[t * 0.9, -0.12 - (1 - t * t) * 0.1], [t * 0.96, -0.34 - (1 - t * t) * 0.2], [t * 0.82, -0.6 - (1 - t * t) * 0.16]]), e.r * 0.02, 'rgba(255,120,190,.35)', 0.6, 0); } }
    }
  }, { ol: o.ol ?? 3, sh: o.sh ?? 0.7, shB: 8 });
  for (const e of open) if (o.glow !== 0) glow(S.x, e.x, e.y, e.r * 1.7, e.cols[2], o.glow ?? 0.3);
}
// 骨のまわりに生えるとげ。list は [骨の上の位置 0〜1, 角度（0 が上）, 長さ, 太さ]。返すのは { back, front }：体の前後に分けて描く関数
export function spikes(R, bone, list, o = {}) {
  const c = curve(bone, 12), vw = R.view(), Q = list.map(([t, a, l, w]) => {
    const i = clamp(Math.round(t * (c.length - 1)), 1, c.length - 2), q = c[i], ax = V.norm(V.sub(c[i + 1], c[i - 1])), ref = o.ref || [0, 1, 0], u = V.norm(V.add(ref, ax, -V.dot(ref, ax))), v = V.cross(ax, u), n = V.add(V.add([0, 0, 0], u, Math.cos(a * D2R)), v, Math.sin(a * D2R)), b = V.add(q, n, q[3] * 0.9), d = V.norm(V.add(n, ax, o.lean ?? -0.35));
    return { f: V.dot(n, vw), z: R.p(...b)[3], P: [b, V.add(V.add(b, d, l * 0.5), [0, 0.04 * l, 0]), V.add(b, d, l)], w: w * R.u(...b), n };
  }).sort((a, b) => a.z - b.z), put = (S, l, k) => l.length && S.layer((x) => { for (const e of l) horn(x, R.l(e.P), e.w, o.cols, { ribs: o.ribs, lw: 3, pow: o.pow || 0.9, lum: k + 0.12 * (e.n[1] - 0.3) }); }, { ol: 2.6, sh: 0.6, shB: 7 });
  return { back: (S) => put(S, Q.filter((e) => e.f <= 0.02), (o.lum || 0) - 0.14), front: (S) => put(S, Q.filter((e) => e.f > 0.02), o.lum || 0) };
}

// 体の表面に開いた口。H は口の座標系（z が外向き）、w・h は半分の幅と高さ、open 0〜1。bulge は体の丸みに沿った反り
export function maw(S, H, w, h, o = {}) {
  const r = rng(o.seed || 3), open = o.open ?? 1, bg = o.bulge ?? 0.3, sm = o.smile || 0, hh = h * Math.max(0.12, open), P = (k, a, z = 0) => { const c = Math.cos(a), s = Math.sin(a); return [c * w * k, s * hh * k * (1 - 0.25 * c * c) + sm * c * c * w, z - bg * (c * k) ** 2 * w]; }, rg = (k, n = 28, z = 0) => Array.from({ length: n }, (_, i) => P(k, i / n * 6.283, z)), u = H.u(0, 0, 0) * w;
  S.layer((x) => {
    path(x, H.l(rg(1))); x.fillStyle = '#08010c'; x.fill(); x.save(); x.clip();
    const c = H.p(0, 0, 0), g = x.createRadialGradient(c[0], c[1], u * 0.04, c[0], c[1], u); (o.throat || ['#04000a', '#4a0a30', '#b03058', '#3a0820']).forEach((v, i) => g.addColorStop([0, 0.35, 0.8, 1][i], v)); x.fillStyle = g; x.fillRect(0, 0, 1000, 1000); x.restore();
    if (open > 0.25) for (const up of [-1, 1]) { const n = o.n || 11; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = up > 0 ? lerp(0.12, 3.02, t) : lerp(-0.12, -3.02, t), p = P(0.98, a), l = hh * (0.55 + r() * 0.5) * (0.4 + 0.6 * Math.abs(Math.sin(a))) * (i % 3 === 1 ? 1.3 : 1); horn(x, H.l([p, [p[0] * 0.98, p[1] - up * l * 0.55, p[2] + 0.04], [p[0] * 0.93, p[1] - up * l, p[2] + 0.02]]), u * (o.tw || 0.085), BONE, { lw: 2.4, lum: 0.08, pow: 0.85 }); } }
  }, { ol: 0, sh: 0 });
  const lp = rg(1, 20).map((p, i) => [...p, (o.lip || 0.16) * w * (1 + 0.2 * Math.sin(i * 1.9))]); lp.push(lp[0]);
  slimy(S, form(H, [lp], { k: 6, bumps: rg(1, 30).map((p, i) => [V.add(p, [p[0] * 0.14, p[1] * 0.2, 0.14 * w]), V.add(p, [-p[0] * 0.14, -p[1] * 0.2, 0.14 * w]), 0.05 * w, (i % 2 ? -0.1 : 0.04) * w]) }), o.cols, { rim: o.rim, wet: 300, gain: o.gain, ol: 3 });
}
