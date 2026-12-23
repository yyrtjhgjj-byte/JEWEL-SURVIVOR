// レビス：太陽の王と月の女王が一つの体で立つ。王は剣を突き出し、女王は杯を掲げる。f は 0 日の頭が起きている・1 月の頭・2 両方
import { D2R, Scene, paint, path, horn, glow, gem, ink, lock, css, tone, mix, clamp, lerp, rng, fbm, cloth, solid, shade, maskOf, GOLD } from './kit.js';
import { Rig, V, form, seam, cuff } from './rig.js';
import { grip } from './parts.js';
import { head3, scalp, crown } from './human.js';
import { use, wing } from './cat.js';

const AU = ['#1a0802', '#7a3a06', '#d8921e', '#ffdc78', '#fffbe0'], AG = ['#080a1c', '#3a4678', '#94a4d8', '#dfe8ff', '#ffffff'], RD = ['#120208', '#5a0a18', '#b41e24', '#ee6a3c', '#ffd09a'], BL = ['#040418', '#161a58', '#3a42b0', '#8a94f0', '#e4e8ff'];
const KS = ['#2a0c04', '#8a4414', '#e09a40', '#ffdc9a', '#fff8e0'], QS = ['#10102c', '#525c92', '#a8b4e0', '#e8eeff', '#ffffff'], FIRE = ['#3a0802', '#b83204', '#ff8a14', '#ffd84a', '#fffce0'], HAIR = ['#0c0e2a', '#3c4688', '#98a8e4', '#e4ecff', '#ffffff'];
export function rebis(f = 0) {
  const day = f !== 1, night = f !== 0, S = new Scene(), R = new Rig({ yaw: -22, pitch: 9, k: 66, c: [519, 575], at: [0, 3.0, 0], eye: 14 }), r = rng(6), both = (g) => [-1, 1].flatMap(g);
  // 体のまんなかの線。左（絵の左）が金、右が銀
  const mid = R.l([[0, 7, 0.4], [0, 5, 0.6], [0, 3.6, 0.7], [0, 2, 0.9], [0.1, 0, 1.4]]), cx = (Y) => { for (let i = 1; i < mid.length; i++) if (Y <= mid[i][1]) return lerp(mid[i - 1][0], mid[i][0], clamp((Y - mid[i - 1][1]) / (mid[i][1] - mid[i - 1][1]))); return mid[mid.length - 1][0]; };
  const duo = (a, b) => (X, Y) => (X < cx(Y) ? a : b);
  const KH = R.sub([-0.86, 6.0, 0.5], -8, day ? -3 : -17, day ? 9 : 16, 0.84), QH = R.sub([0.94, 6.12, 0.35], 20, night ? 1 : -16, night ? -8 : -17, 0.8);
  // ---- 後光：王は炎の日輪、女王は三日月
  const kc = KH.p(0, 0.35, -0.7), qc = QH.p(0, 0.35, -0.7), ku = KH.u(0, 0, 0), qu = QH.u(0, 0, 0);
  if (day) glow(S.x, kc[0], kc[1], ku * 4.2, '#ffb020', 0.7); if (night) glow(S.x, qc[0], qc[1], qu * 4.2, '#9ab4ff', 0.7);
  // ---- 翼
  use({ F: AG, WH: AG, ST: AG, WG: AG, NS: AG }); wing(S, R, [[0.7, 4.9, -0.5], [1.9, 5.5, -1.1], [2.7, 6.3, -1.0], [3.7, 6.8, -1.4]], 1, { len: 2.6, lum: night ? 0.58 : 0.42, a0: 50, a1: -92, feather: { tip: '#6a7cff', tipA: 0.6 } });
  use({ F: AU, WH: AU, ST: AU, WG: AU, NS: AU }); wing(S, R, [[-0.7, 4.9, -0.5], [-1.9, 5.7, -1.0], [-2.8, 6.6, -0.8], [-4.2, 7.0, -1.1]], -1, { len: 2.9, lum: day ? 0.56 : 0.4, a0: 54, a1: -92, feather: { tip: '#ff5a1a', tipA: 0.6 } });
  S.layer((x) => { for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, l = i % 2 ? 1.0 : 1.6; lock(x, kc[0] + Math.cos(a) * ku * 1.55, kc[1] + Math.sin(a) * ku * 1.55, a + 0.15, ku * l, ku * 0.36, 0.5, FIRE, { lum: (day ? 0.58 : 0.3) + (i % 2) * 0.04, seed: i + 2, wave: 0.9, lw: 2.2 }); } }, { ol: 3 });
  { const ring = (k, n = 40) => Array.from({ length: n }, (_, i) => [kc[0] + Math.cos(i / n * 6.283) * ku * k, kc[1] + Math.sin(i / n * 6.283) * ku * k]); S.layer((x) => { path(x, ring(1.72)); x.fillStyle = css(AU[day ? 3 : 2]); x.fill(); path(x, ring(1.6)); x.fillStyle = css(AU[1]); x.fill(); path(x, ring(1.52)); const g = x.createRadialGradient(kc[0], kc[1], 0, kc[0], kc[1], ku * 1.5); g.addColorStop(0, css(FIRE[day ? 3 : 1])); g.addColorStop(1, css(FIRE[day ? 2 : 1])); x.fillStyle = g; x.fill(); }, { ol: 3 }); }
  { const P = []; for (let i = 0; i <= 24; i++) { const a = (-150 + i / 24 * 270) * D2R; P.push([qc[0] + Math.cos(a) * qu * 2.3, qc[1] + Math.sin(a) * qu * 2.3, i % 24 ? 0 : 1]); } for (let i = 24; i >= 0; i--) { const a = (-150 + i / 24 * 270) * D2R; P.push([qc[0] - qu * 0.42 + Math.cos(a) * qu * 1.78, qc[1] - qu * 0.12 + Math.sin(a) * qu * 1.78, i % 24 ? 0 : 1]); } const m = shade(solid(maskOf((x) => { path(x, P); x.fill(); }), 20), { soft: 2 }); S.layer((x) => paint(x, m, AG, { gain: night ? 1.15 : 0.6, rim: '#dfe8ff', tex: (X, Y) => (fbm(X * 0.03, Y * 0.03) - 0.5) * 0.35 }), { ol: 3.4 }); }
  // ---- 衣：風をはらんで右へ流れる
  const skirt = (pts, folds, cols, g, o = {}) => cloth(S, R.l(pts), folds.map(([l, w, h]) => [R.l(l), w, h]), cols, { gain: g, T: 24, ...o, deco: o.hem && ((x) => { const l = R.l(o.hem[0].map((q) => q.slice(0, 3))); x.save(); x.globalCompositeOperation = 'source-atop'; x.lineJoin = 'round'; for (const [w, k] of [[40, 0], [32, 2], [24, 0], [20, 1], [5, 4]]) { x.beginPath(); l.forEach((p) => x.lineTo(...p)); x.lineWidth = w; x.strokeStyle = css(o.hem[1][k]); x.stroke(); } if (o.sigil) o.sigil(x); x.restore(); }) });
  skirt([[-0.7, 3.5, -0.3, 1], [0.7, 3.5, -0.3, 1], [2.0, 2.2, -0.9], [3.6, 1.2, -1.2], [4.3, 0.2, -1.0, 1], [3.4, 0.3, -0.9, 1], [3.2, -0.6, -0.7, 1], [2.2, -0.2, -0.6, 1], [1.5, -0.9, -0.4, 1], [0.6, -0.4, -0.3, 1], [-0.4, -0.8, -0.4, 1], [-1.2, -0.3, -0.4, 1], [-1.9, -0.5, -0.4, 1], [-1.5, 1.4, -0.4]], [[[[0.4, 3.2, 0], [1.8, 1.9, -0.6], [3.7, 0.6, -0.8]], 14, 20], [[[0.3, 3.1, 0], [1.4, 1.4, -0.4], [2.6, 0.0, -0.5]], 15, 22], [[[0.1, 3, 0], [0.8, 1.2, 0], [1.2, -0.5, 0]], 13, 18], [[[-0.4, 3, 0], [-0.9, 1.4, 0], [-1.4, -0.2, 0]], 14, 20]], duo(['#0c0208', '#38061a', '#741220', '#b83a30', '#f0a070'], ['#02020e', '#0c0e38', '#24287a', '#5058c0', '#b0b8ff']), 0.8);
  // 前の衣：王の側は赤、女王の側は青。前が割れて脚の甲がのぞく
  skirt([[-0.86, 3.55, 0.35, 1], [0.04, 3.45, 0.72, 1], [-0.1, 2.2, 1.1], [-0.5, 0.9, 1.6], [-0.9, -0.5, 2.0, 1], [-1.4, 0.0, 1.8, 1], [-1.9, -0.6, 1.7, 1], [-2.3, 0.1, 1.2, 1], [-2.9, -0.2, 1.0, 1], [-2.3, 1.4, 0.7], [-1.4, 2.6, 0.5]], [[[[-0.7, 3.4, 0.5], [-1.4, 1.9, 0.9], [-2.4, 0.2, 1.1]], 13, 20], [[[-0.45, 3.4, 0.6], [-0.95, 1.7, 1.1], [-1.65, -0.1, 1.7]], 14, 22], [[[-0.2, 3.3, 0.7], [-0.45, 1.8, 1.2], [-1.0, -0.1, 1.8]], 13, 20]], RD, day ? 0.86 : 0.66, { hem: [[[-0.9, -0.5, 2.0], [-1.4, 0.0, 1.8], [-1.9, -0.6, 1.7], [-2.3, 0.1, 1.2], [-2.9, -0.2, 1.0]], AU], sigil: (x) => { const c = R.p(-1.4, 1.1, 1.4), u = R.u(-1.4, 1.1, 1.4); x.strokeStyle = css(AU[3]); x.fillStyle = css(AU[3]); x.lineWidth = 5; x.beginPath(); x.arc(c[0], c[1], u * 0.3, 0, 7); x.stroke(); x.beginPath(); x.arc(c[0], c[1], u * 0.08, 0, 7); x.fill(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; ink(x, [[c[0] + Math.cos(a) * u * 0.38, c[1] + Math.sin(a) * u * 0.38], [c[0] + Math.cos(a) * u * (i % 2 ? 0.52 : 0.64), c[1] + Math.sin(a) * u * (i % 2 ? 0.52 : 0.64)]], 8, css(AU[3]), 1, 0); } } });
  skirt([[0.86, 3.55, 0.35, 1], [0.04, 3.45, 0.72, 1], [0.3, 2.2, 1.1], [0.55, 0.9, 1.5], [0.7, -0.7, 1.8, 1], [1.2, -0.1, 1.6, 1], [1.8, -0.7, 1.4, 1], [2.3, 0.1, 1.0, 1], [3.1, -0.1, 0.7, 1], [2.4, 1.5, 0.5], [1.5, 2.7, 0.4]], [[[[0.7, 3.4, 0.5], [1.5, 1.9, 0.8], [2.6, 0.2, 0.9]], 13, 20], [[[0.48, 3.4, 0.6], [1.1, 1.7, 1.0], [1.7, -0.2, 1.4]], 14, 22], [[[0.22, 3.3, 0.7], [0.6, 1.8, 1.2], [0.9, -0.2, 1.7]], 13, 20]], BL, night ? 0.84 : 0.62, { hem: [[[0.7, -0.7, 1.8], [1.2, -0.1, 1.6], [1.8, -0.7, 1.4], [2.3, 0.1, 1.0], [3.1, -0.1, 0.7]], AG], sigil: (x) => { const c = R.p(1.5, 1.0, 1.2), u = R.u(1.5, 1.1, 1.2) * 0.42, P = []; for (let i = 0; i <= 16; i++) { const a = (-130 + i / 16 * 260) * D2R; P.push([c[0] + Math.cos(a) * u, c[1] + Math.sin(a) * u, i % 16 ? 0 : 1]); } for (let i = 16; i >= 0; i--) { const a = (-130 + i / 16 * 260) * D2R; P.push([c[0] - u * 0.32 + Math.cos(a) * u * 0.78, c[1] + Math.sin(a) * u * 0.86, i % 16 ? 0 : 1]); } path(x, P); x.fillStyle = css(AG[3]); x.fill(); for (const [a, b] of [[-0.9, -0.7], [-0.6, 0.2], [-1.0, 0.8]]) { x.beginPath(); for (let i = 0; i < 8; i++) { const t = i / 8 * 6.283, q = u * (i % 2 ? 0.05 : 0.17); x.lineTo(c[0] + a * u + Math.cos(t) * q, c[1] + b * u + Math.sin(t) * q); } x.closePath(); x.fill(); } } });
  // 裾の縁取り
  S.layer((x) => { x.globalCompositeOperation = 'source-over'; for (const [l, c] of [[[[0.04, 3.4, 0.74], [-0.1, 2.2, 1.12], [-0.5, 0.9, 1.62], [-0.9, -0.45, 2.02]], AU], [[[0.04, 3.4, 0.74], [0.3, 2.2, 1.12], [0.55, 0.9, 1.52], [0.7, -0.62, 1.82]], AG]]) { ink(x, R.l(l), 17, css(c[0]), 1, 1); ink(x, R.l(l), 12, css(c[2]), 1, 1); ink(x, R.l(l), 4, css(c[4]), 1, 1); } }, { ol: 2, sh: 0.6, shB: 6 });
  // ---- 胴の鎧
  const torso = form(R, [[[0, 3.55, 0, 0.74], [0, 4.2, 0.08, 0.86], [0, 4.75, 0.05, 0.92]], [[-0.55, 4.55, 0.35, 0.56], [-0.9, 4.95, 0.0, 0.46]], [[0.55, 4.55, 0.35, 0.56], [0.9, 4.95, 0.0, 0.46]], ...both((s) => [[[0.35 * s, 4.95, 0.05, 0.38], [0.8 * s, 5.55, 0.26, 0.27]]])], { k: 13, th: 12, bumps: [...seam([[0, 5.1, 0.7], [0, 4.4, 1.0], [0, 3.6, 0.8]], 0.05, -0.22), ...both((s) => [...seam([[0.08 * s, 4.25, 0.98], [0.6 * s, 4.1, 0.86], [0.95 * s, 4.4, 0.5]], 0.07, -0.2), ...seam([[0.06 * s, 3.95, 0.92], [0.45 * s, 3.85, 0.82], [0.75 * s, 4.0, 0.5]], 0.06, -0.15), ...seam([[0.1 * s, 5.0, 0.72], [0.6 * s, 5.12, 0.6], [1.0 * s, 5.0, 0.4]], 0.06, 0.16)])] });
  S.layer((x) => paint(x, torso, (X, Y) => (X < cx(Y) ? (Y < R.p(0, 5.18, 0.4)[1] ? KS : AU) : (Y < R.p(0, 5.18, 0.4)[1] ? QS : AG)), { gain: 0.92, tex: (X, Y) => (fbm(X * 0.12, Y * 0.12) - 0.5) * 0.14 }));
  // 腰の板
  for (const [s, c, g] of [[-1, AU, day], [1, AG, night]]) for (const [a, l, z] of [[0.86, 0.95, 0.35], [0.5, 1.15, 0.78], [0.2, 0.9, 1.02]]) {
    const P = R.l([[(a - 0.2) * s, 3.56, z, 1], [(a + 0.2) * s, 3.56, z - 0.08, 1], [(a * 1.3 + 0.24) * s, 3.56 - l * 0.62, z + 0.12], [(a * 1.42) * s, 3.56 - l, z + 0.24, 1], [(a * 1.25 - 0.2) * s, 3.56 - l * 0.6, z + 0.2]]), m = shade(solid(maskOf((x) => { path(x, P); x.fill(); }), 12), { soft: 1.8 });
    S.layer((x) => { paint(x, m, c, { gain: g ? 0.95 : 0.72 }); x.save(); path(x, P); x.clip(); path(x, P); x.lineWidth = 9; x.strokeStyle = css(c[4], 0.8); x.stroke(); x.restore(); ink(x, [P[0], P[3]].map((p, i) => [lerp(P[0][0], P[1][0], i ? 0 : 0.5) * (i ? 0 : 1) + (i ? P[3][0] : 0), i ? P[3][1] : P[0][1]]), 4, css(c[1], 0.8), 0.6, 0); }, { ol: 3, sh: 0.7, shB: 7 });
  }
  // 腰帯
  { const l = R.l([[-0.92, 3.62, 0.3], [-0.5, 3.5, 0.72], [0, 3.46, 0.86], [0.5, 3.5, 0.72], [0.92, 3.62, 0.3]]); S.layer((x) => { ink(x, l, 34, css(AU[0]), 1, 1); ink(x, l, 27, css(AU[2]), 1, 1); ink(x, l.map((p) => [p[0], p[1] - 6]), 8, css(AU[4], 0.8), 0.6, 0.6); }, { ol: 3 }); }
  // ---- 剣の腕（王）
  const plate = (b, c, g, bm = []) => { const m = form(R, [b], { k: 9, bumps: bm }); S.layer((x) => paint(x, m, c, { gain: g })); };
  const A = [-2.55, 3.55, 2.3], dv = V.norm([-0.62, -0.5, 0.62]), at = (d, o = [0, 0, 0]) => V.add(V.add(A, dv, d), o), nw = V.norm(V.cross(dv, R.view())), side = (d, w) => V.add(at(d), nw, w);
  plate([[-0.98, 4.95, 0.05, 0.5], [-1.9, 4.3, 0.75, 0.33]], AU, day ? 0.95 : 0.75); plate([[-1.9, 4.3, 0.75, 0.34], [-2.35, 3.85, 1.6, 0.27], [-2.5, 3.62, 2.05, 0.2]], AU, day ? 1 : 0.8, [[[-2.0, 4.55, 0.9], [-1.99, 4.55, 0.9], 0.2, 0.16]]);
  const sword = () => {
  S.layer((x) => {
    // 刀身は二つの面に分けて、片方を明るく
    const L = 3.5, w = 0.21, tip = at(L), l1 = [side(0.3, w), side(L * 0.8, w * 0.8), tip, at(L * 0.8), at(0.3)], l2 = [side(0.3, -w), side(L * 0.8, -w * 0.8), tip, at(L * 0.8), at(0.3)], fill = (l, a, b) => { const P = R.l(l); x.beginPath(); P.forEach((p) => x.lineTo(...p)); x.closePath(); const g = x.createLinearGradient(P[0][0], P[0][1], P[2][0], P[2][1]); g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, '#ffffff'); x.fillStyle = g; x.fill(); };
    fill(l1, '#ffd88a', '#fff4d0'); fill(l2, '#5a2a10', '#d08a3a'); ink(x, R.l([at(0.3), at(L * 0.7), at(L * 0.97)]), 5, day ? '#ff5a14' : '#8a3a10', 1, 0);
    for (let i = 0; i < 5; i++) { const p = R.p(...at(0.7 + i * 0.42)); x.save(); x.translate(p[0], p[1]); x.beginPath(); x.arc(0, 0, 5.5, 0, 7); x.lineWidth = 2; x.strokeStyle = '#7a1c04'; x.stroke(); x.beginPath(); x.arc(0, 0, 1.6, 0, 7); x.fillStyle = '#7a1c04'; x.fill(); x.restore(); }
  }, { ol: 4 });
  { const g = form(R, [[[...side(0.24, 0.62), 0.07], [...at(0.2), 0.13], [...side(0.24, -0.62), 0.07]], [[...at(-0.9), 0.09], [...at(0.2), 0.08]], [[...at(-1.0), 0.17]]], { k: 4 }); S.layer((x) => { paint(x, g, AU, { gain: 1.05 }); const p = R.p(...at(0.22)), u = R.u(...at(0.2)); gem(x, p[0], p[1], u * 0.1, u * 0.13, '#ff3a2a', { set: '#fff0b0' }); }, { ol: 3.4 }); }
  if (day) { const t = R.p(...at(2.6)); glow(S.x, t[0], t[1], 150, '#ff9a20', 0.45); }
  };
  // 手のひら → 剣 → 柄を握る指
  const hold = (p, q, k, w, c, g, item) => { const e = R.p(...p), t = R.p(...q); grip(S, e, Math.atan2(t[1] - e[1], t[0] - e[0]), R.u(...p) * k, R.p(...w), (x, f, n) => paint(x, f, c, { gain: n * g }), item, { nail: c[4] }); };
  hold(at(-0.36), at(0.6), 0.8, [-2.36, 3.86, 1.7, 0.2], AU, day ? 1 : 0.8, sword);
  // 胸の石
  { const g = R.p(0, 4.62, 0.98), u = R.u(0, 4.6, 1); glow(S.x, g[0], g[1], u * 1.1, '#ff3d6a', 0.6); S.layer((x) => gem(x, g[0], g[1], u * 0.2, u * 0.28, '#ff2a5a', { set: '#fff0c0' }), { ol: 3, sh: 0.6 }); }
  // ---- 女王の頭：髪は右へ流れる
  scalp(S, QH, HAIR, [[104, 16, 3.6, 0.42, night ? 0.44 : 0.3], [86, 16, 3.1, 0.38, night ? 0.54 : 0.36]], { wind: [1.1, -0.35], up: 0.3, out: 0.4, back: 0.5, curl: 0.5, wave: 1.5, seed: 4 });
  head3(S, QH, { cols: QS, eyes: night ? 'open' : 'shut', eye: ['#ffffff', '#6a9aff', '#1a1a8a'], lip: '#6a4ad8', lash: 1, brow: 5, angry: 0.5, nose: 0.85, shadow: '#3a2a8a', glow: 0.6, rim: '#cfdcff', gain: night ? 0.98 : 0.74 });
  scalp(S, QH, HAIR, [[60, 13, 1.7, 0.32, night ? 0.6 : 0.4]], { arc: [-10, 190], wind: [0.5, 0], up: 0.6, curl: 0.4, seed: 8 });
  crown(S, QH.l([[-0.7, 0.82, 0.3], [-0.36, 0.86, 0.66], [0, 0.88, 0.76], [0.36, 0.86, 0.66], [0.7, 0.82, 0.3]]), 7, [[0.05, 34, 5, -22], [0.28, 46, 6, -12], [0.5, 74, 8, 0], [0.72, 46, 6, 12], [0.95, 34, 5, 24]], AG, [[0.5, 1, '#5a7aff']]);
  // ---- 杯を掲げる腕（女王）：手前の腕なので、流れる髪より後に描く。手のひら → 杯の脚 → 指
  plate([[0.98, 4.95, 0.05, 0.48], [2.15, 4.7, 0.5, 0.32]], AG, night ? 0.95 : 0.75); plate([[2.15, 4.7, 0.5, 0.33], [2.75, 5.3, 0.95, 0.26], [3.0, 5.85, 1.15, 0.19]], AG, night ? 1 : 0.8, [[[2.2, 4.55, 0.85], [2.21, 4.55, 0.85], 0.2, 0.16]]);
  { const C = R.sub([3.1, 6.55, 1.3], 0, 0, -10, 0.95), cup = form(C, [[[0, -0.95, 0, 0.09], [0, -0.1, 0, 0.1]], [[0, 0.16, 0, 0.34], [0, 0.5, 0, 0.5]], [[-0.24, -1.0, 0, 0.09], [0.24, -1.0, 0, 0.09]]], { k: 6 }), e = C.p(0, 0.72, 0), u = C.u(0, 0.7, 0), E = Array.from({ length: 24 }, (_, i) => C.p(Math.cos(i / 24 * 6.283) * 0.52, 0.72, Math.sin(i / 24 * 6.283) * 0.52));
    const chalice = () => {
      if (night) glow(S.x, e[0], e[1], u * 2.6, '#8aa0ff', 0.7);
      // 杯の口の内側 → 月の炎 → 杯の手前
      S.layer((x) => { path(x, E.map((p) => [p[0], p[1]])); x.fillStyle = '#141a4a'; x.fill(); x.lineWidth = u * 0.08; x.strokeStyle = css(AG[2]); x.stroke(); }, { ol: 3 });
      S.layer((x) => { for (let i = 0; i < 9; i++) { const t = i / 8; lock(x, e[0] + (t - 0.5) * u * 0.7, e[1] + u * 0.08, (-160 + t * 140) * D2R, u * (0.7 + Math.sin(t * 3.1) * 0.8), u * 0.32, (0.5 - t) * 1.4, ['#10104a', '#4a50d0', '#a0b0ff', '#e8f0ff', '#ffffff'], { lum: night ? 0.6 : 0.34, seed: i + 9, wave: 1.4, lw: 2 }); } }, { ol: 2.6 });
      S.layer((x) => { x.save(); const low = E.slice(0, 13).reverse(), a = low[0], b = low[12]; path(x, [[a[0] - u, a[1], 1], ...low.map((p) => [p[0], p[1]]), [b[0] + u, b[1], 1], [b[0] + u, b[1] + u * 4, 1], [a[0] - u, a[1] + u * 4, 1]]); x.clip(); paint(x, cup, AG, { gain: 1.05 }); ink(x, low.map((p) => [p[0], p[1] + u * 0.04]), u * 0.09, css(AG[4]), 1, 1); const g = C.p(0, 0.3, 0.5); gem(x, g[0], g[1], u * 0.11, u * 0.15, '#6a7cff', { set: '#ffffff' }); x.restore(); }, { ol: 3.4 });
    };
    hold([3.02, 6.1, 1.3], [3.1, 6.7, 1.3], 0.7, [3.0, 5.7, 1.1, 0.18], AG, 1, chalice); }
  // ---- 肩当て
  for (const [s, c, g] of [[-1, AU, day], [1, AG, night]]) { const m = form(R, [[[0.9 * s, 5.12, 0.12, 0.33], [1.25 * s, 4.98, 0.2, 0.33]], [[1.0 * s, 4.86, 0.25, 0.32], [1.4 * s, 4.7, 0.3, 0.27]]], { k: 5, th: 7 }); S.layer((x) => { paint(x, m, c, { gain: (g ? 1.0 : 0.8) * (s > 0 ? 0.82 : 1) }); const p = R.p(1.05 * s, 5.1, 0.6), u = R.u(1, 5, 0.5); gem(x, p[0], p[1], u * 0.1, u * 0.14, s < 0 ? '#ff4a2a' : '#5a7aff', { set: c[4] }); }); }
  // ---- 王の頭：髪とひげは炎
  scalp(S, KH, FIRE, [[100, 18, 1.5, 0.42, day ? 0.42 : 0.24], [80, 18, 1.2, 0.38, day ? 0.52 : 0.3]], { wind: [-0.1, 0.45], up: 1.0, seed: 5, wave: 1.3 });
  head3(S, KH, { cols: KS, eyes: day ? 'open' : 'shut', eye: ['#ffffff', '#ffd23a', '#c84a04'], brow: 9, browCol: '#7a2404', angry: 1, nose: 1.1, old: true, shadow: '#7a2a08', glow: 0.7, rim: '#ffe0a0', gain: day ? 0.98 : 0.72, jaw: day ? 13 : 0 });
  S.layer((x) => { for (const i of [0, 8, 1, 7, 2, 6, 3, 5, 4]) { const t = i / 8 * 2 - 1, d = KH.d([t * 0.5, -0.62 - (1 - t * t) * 0.26, 0.3 + (1 - t * t) * 0.42], [t * 0.5, -1, 0.15]), u = KH.u(0, -0.6, 0.6); lock(x, d[0], d[1], d[2] * D2R + 0.1, u * (0.6 + (1 - t * t) * 0.6), u * 0.3, 0.3 * -t, FIRE, { root: 1, lum: day ? 0.56 : 0.32, seed: i + 30, wave: 0.9, lw: 2 }); } }, { ol: 2.6, sh: 0.6 });
  scalp(S, KH, FIRE, [[56, 14, 0.85, 0.32, day ? 0.6 : 0.36]], { arc: [0, 180], up: 0.9, seed: 6 });
  crown(S, KH.l([[-0.7, 0.84, 0.3], [-0.36, 0.88, 0.66], [0, 0.9, 0.76], [0.36, 0.88, 0.66], [0.7, 0.84, 0.3]]), 8, [[0.04, 46, 7, -20], [0.27, 58, 8, -10], [0.5, 82, 10, 0], [0.73, 58, 8, 10], [0.96, 46, 7, 22]], AU, [[0.27, 0.8, '#ff3a2a'], [0.5, 1.1, '#ffb01a'], [0.73, 0.8, '#ff3a2a']]);
  return S.finish({ fit: false, edge: f === 0 ? '#ffd890' : f === 1 ? '#c8d8ff' : '#ffe8ff', edgeA: 0.7, glow: [[330, 420, 400, '#ff9a1a', day ? 0.4 : 0.12], [670, 420, 400, '#5a74ff', night ? 0.42 : 0.14]] });
}
