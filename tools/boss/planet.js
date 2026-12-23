// 七つの惑星の金属の王に共通の部品：金属の肌・胴・はだしの足・板金・惑星の印
import { D2R, paint, path, ink, css, solid, shade, maskOf, fbm, lock, feather, lerp } from './kit.js';
import { V, form, seam } from './rig.js';
import { kit } from './mikado.js';

export const both = (f) => [-1, 1].flatMap(f), M = (l, s) => l.map((q) => [q[0] * s, ...q.slice(1)]);
// 金属の映り込み：明るさに波を足して、明暗の帯を作る。a 帯の強さ
export const gloss = (a = 0.08, n = 13) => (X, Y, L) => Math.sin(L * n + 0.4) * a + (fbm(X * 0.05, Y * 0.05) - 0.5) * 0.08;
// 部品の座標系 T の点を、親の座標系 R の点に直す
export const from = (R, T) => (v) => { const w = V.sub(T.world(v), R.O); return [0, 1, 2].map((j) => (R.R[0][j] * w[0] + R.R[1][j] * w[1] + R.R[2][j] * w[2]) / R.s); };
// 惑星の印（紙の上の座標。s は半分の大きさ）
export function sigil(x, kind, px, py, s, col, w, a = 0) {
  const C = (X, Y, r, r2 = r, f = 0, t = 7) => { x.beginPath(); x.ellipse(X * s, Y * s, r * s, r2 * s, 0, f, t); x.stroke(); }, L = (...p) => { x.beginPath(); p.forEach((q) => x.lineTo(q[0] * s, q[1] * s)); x.stroke(); };
  x.save(); x.translate(px, py); x.rotate(a); x.strokeStyle = x.fillStyle = col; x.lineWidth = w; x.lineCap = x.lineJoin = 'round';
  if (kind === 'sol') { C(0, 0, 0.78); x.beginPath(); x.arc(0, 0, s * 0.2, 0, 7); x.fill(); }
  if (kind === 'luna') { x.beginPath(); x.arc(0, 0, s * 0.85, 0.9, 5.4); x.arc(s * 0.42, 0, s * 0.68, 5.05, 1.24, true); x.closePath(); x.fill(); }
  if (kind === 'venus' || kind === 'mercurius') { C(0, -0.3, 0.42); L([0, 0.12], [0, 0.95]); L([-0.34, 0.55], [0.34, 0.55]); if (kind === 'mercurius') C(0, -1.04, 0.36, 0.32, 0.1, 3.04); }
  if (kind === 'mars') { C(-0.15, 0.2, 0.52); L([0.22, -0.17], [0.78, -0.73]); L([0.3, -0.76], [0.8, -0.76], [0.8, -0.25]); }
  if (kind === 'iuppiter') { L([-0.6, -0.5], [-0.35, -0.8], [-0.05, -0.68], [-0.02, -0.35], [-0.25, 0], [-0.62, 0.32], [0.7, 0.32]); L([0.38, -0.7], [0.38, 0.85]); }
  if (kind === 'saturnus') { L([-0.2, -0.95], [-0.2, 0.6]); L([-0.55, -0.6], [0.2, -0.6]); L([-0.2, -0.1], [0.12, -0.32], [0.42, -0.2], [0.42, 0.1], [0.18, 0.45], [0.2, 0.75], [0.44, 0.8]); }
  x.restore();
}

// 小さな翼（帽子・足首・杖の先）。p 付け根（紙の点）、a 前の縁の向き（度）、L 長さ、side 羽が開く側（1 で時計回り）
export const winglet = (S, p, a, L, side, cols, o = {}) => S.layer((x) => {
  const g = o.lum ?? 1, A = a * D2R, e = [Math.cos(A), Math.sin(A)];
  for (const [n, l, w, lu, sp, k0] of [[7, 1, 0.19, 0.5, 74, 0.34], [6, 0.68, 0.16, 0.66, 66, 0.3], [6, 0.42, 0.14, 0.82, 60, 0.26]]) for (let i = n - 1; i >= 0; i--) { const t = i / (n - 1), b = (a + side * (4 + t * sp)) * D2R, d = L * k0 * (1 - t); feather(x, p[0] + e[0] * d, p[1] + e[1] * d, b, L * l * lerp(0.78, 0.5, t) * (i ? 1 : 0.94), L * w, cols, { bend: side * 0.34, lum: lu * g, lw: 2.2, seed: i + n }); }
  ink(x, [[p[0] - e[0] * L * 0.04, p[1] - e[1] * L * 0.04], [p[0] + e[0] * L * 0.2, p[1] + e[1] * L * 0.2], [p[0] + e[0] * L * 0.46, p[1] + e[1] * L * 0.46]], L * 0.13, css(cols[1]), 1, 0.2); ink(x, [[p[0], p[1]], [p[0] + e[0] * L * 0.2, p[1] + e[1] * L * 0.2], [p[0] + e[0] * L * 0.44, p[1] + e[1] * L * 0.44]], L * 0.085, css(cols[3]), 1, 0.2);
}, { ol: o.ol ?? 2.8, sh: 0.6, shB: 6 });

export function suit(S, R, C) {
  const K = kit(S, R, C), skin = (x, m, g = 1) => paint(x, m, C.skin, { gain: g, rim: C.rim, rimA: 0.6, tex: C.tex || gloss(0.06) });
  const flesh = (b, g = 1, bumps = [], o = {}) => { const m = form(o.R || R, Array.isArray(b[0][0]) ? b : [b], { k: 9, th: 10, bumps, ...o }); S.layer((x) => skin(x, m, g), { ol: o.ol ?? 3.8 }); return m; };
  // 板金・平たい物。pts は紙の点、T は縁の丸み
  const plate = (pts, T, cols, o = {}) => { const m = shade(solid(maskOf((x) => { path(x, pts); x.fill(); }), T, o.bumps || []), { soft: o.soft || 1.6 }); const draw = (x) => { paint(x, m, cols, { gain: o.gain ?? 1, rim: C.rim, tex: o.tex || gloss(0.07) }); x.save(); path(x, pts); x.clip(); if (o.edge) { path(x, pts); x.lineWidth = (o.ew || 5) * 2; x.strokeStyle = css(o.edge); x.stroke(); } if (o.deco) o.deco(x); x.restore(); }; if (o.on) draw(o.on); else S.layer(draw, { ol: o.ol ?? 3.6, sh: o.sh, shB: o.shB }); return m; };
  // はだしの足。at は足首、rot は [向き, つま先の上がり, 傾き]、s は親指の側、strap はサンダルの革ひもの色
  const foot = (at, rot, k, g, s, strap) => {
    const Q = R.sub(at, ...rot, k), m = form(Q, [[[0, 0.34, -0.1, 0.27], [0, 0.0, -0.18, 0.32]], [[0, 0.1, 0.1, 0.31], [0.02 * s, -0.12, 0.6, 0.27], [0.02 * s, -0.2, 0.9, 0.22]], ...[-2, -1, 0, 1, 2].map((i) => [[i * 0.11, -0.18, 0.85, 0.135], [i * 0.125, -0.22, 1.2 - (i * s + 2) * 0.05, i * s === -2 ? 0.14 : 0.1]])], { k: 5, th: 7 });
    if (strap) S.layer((x) => { path(x, Q.l([[-0.3, -0.36, -0.42], [0.3, -0.36, -0.42], [0.36, -0.36, 0.6], [0.3, -0.36, 1.28], [-0.3, -0.36, 1.28], [-0.36, -0.36, 0.6]])); x.fillStyle = css(strap[1]); x.fill(); }, { ol: 3 });
    S.layer((x) => { skin(x, m, g); const u = Q.u(0, 0, 1); if (strap) for (const l of [[[-0.3, -0.2, 0.75], [0, 0.12, 0.72], [0.3, -0.2, 0.75]], [[-0.32, -0.15, 0.4], [0, 0.26, 0.36], [0.32, -0.15, 0.4]], [[0, -0.02, 0.95], [0, 0.12, 0.72], [0, 0.26, 0.36], [0, 0.42, 0.12]], [[-0.3, 0.1, -0.2], [-0.1, 0.38, 0.14], [0.1, 0.38, 0.14], [0.3, 0.1, -0.2]]]) { ink(x, Q.l(l), u * 0.12, css(strap[0]), 1, 1); ink(x, Q.l(l), u * 0.075, css(strap[2]), 1, 1); } for (const i of [-2, -1, 0, 1, 2]) { const p = Q.p(i * 0.125, -0.14, 1.27 - (i * s + 2) * 0.05); x.beginPath(); x.ellipse(p[0], p[1], u * 0.055, u * 0.036, 0, 0, 7); x.fillStyle = css(C.skin[4], 0.7 * g); x.fill(); } }, { ol: 3.6 });
    return Q;
  };
  // 男の胴（T は腰の座標系。首の付け根が y = 2）。肩の先は (±1.02, 1.7)
  // 胴の長さ（腰から肩）を S.torso に残す。頭の比率を測るのに使う
  const chestM = (T, o = {}) => (S.torso = T.u(0, 0.8, 0.2) * 1.65, form(T, [[[0, 0, 0, 0.6], [0, 0.5, 0.06, 0.58], [0, 1.1, 0.1, 0.74], [0, 1.6, 0.04, 0.62]], ...both((s) => [M([[0.34, 1.36, 0.36, 0.45], [0.66, 1.54, 0.2, 0.4]], s), M([[0.18, 2.0, 0.03, 0.27], [0.62, 1.88, 0.03, 0.29]], s), M([[0.68, 1.68, 0.03, 0.42], [1.0, 1.7, 0.05, 0.38]], s)]), [[0, 1.8, 0.16, 0.34], [0, 2.3, 0.34, 0.25]]], { k: 12, th: 11, bumps: [...seam([[0, 1.7, 0.66], [0, 1.2, 0.86], [0, 0.6, 0.72], [0, 0.1, 0.62]], 0.05, -0.18), ...[0.86, 0.56, 0.26].flatMap((y) => both((s) => seam(M([[0.04, y, 0.76], [0.24, y + 0.02, 0.7], [0.42, y + 0.07, 0.56]], s), 0.045, -0.12))), ...both((s) => [...seam(M([[0.03, 1.14, 0.84], [0.36, 1.05, 0.82], [0.72, 1.22, 0.56], [0.92, 1.5, 0.36]], s), 0.055, -0.22), ...seam(M([[0.47, 0.9, 0.62], [0.5, 0.45, 0.54], [0.38, 0.05, 0.56]], s), 0.05, -0.12), ...[0, 1, 2].flatMap((i) => seam(M([[0.62, 0.95 - i * 0.2, 0.54], [0.78, 0.86 - i * 0.2, 0.32]], s), 0.035, -0.09)), ...seam(M([[0.06, 1.96, 0.42], [0.36, 1.9, 0.4], [0.7, 1.94, 0.28]], s), 0.04, 0.08)]), ...(o.bumps || [])] }));
  // 帯より下を描かない切り抜き（腰の丸みが衣の上にはみ出さない）。y は帯の高さ
  const waist = (x, T, y) => { path(x, T.l([[-2.4, 4, 0, 1], [2.4, 4, 0, 1], [2.4, y + 0.1, 0, 1], [0.5, y, 0.44], [0, y - 0.03, 0.56], [-0.5, y, 0.44], [-2.4, y + 0.1, 0, 1]])); x.clip(); };
  // 女の胴。衣で包む分と、首から肩の肌を同じ形から塗る。line は襟ぐり（左から右。T の座標）
  const chestF = (T, line, cols, o = {}) => {
    S.torso = T.u(0, 0.8, 0.2) * 1.55;
    const m = form(T, [[[0, -0.05, 0, 0.5], [0, 0.45, 0.04, 0.45], [0, 1.0, 0.05, 0.56], [0, 1.4, 0.0, 0.5]], ...both((s) => [M([[0.29, 1.12, 0.36, 0.31], [0.31, 1.1, 0.42, 0.29]], s), M([[0.14, 1.62, 0, 0.2], [0.5, 1.56, 0, 0.22], [0.76, 1.48, 0, 0.25]], s)]), [[0, 1.5, 0.02, 0.24], [0, 1.9, 0.1, 0.17], [0, 2.25, 0.2, 0.165]]], { k: 9, th: 10, bumps: [...both((s) => [...seam(M([[0.05, 1.56, 0.26], [0.34, 1.6, 0.26], [0.66, 1.6, 0.18]], s), 0.035, 0.08), ...seam(M([[0.06, 1.62, 0.24], [0.13, 1.95, 0.28]], s), 0.03, 0.06), ...(o.folds || []).flatMap((l) => seam(M(l, s), 0.045, 0.1))])] });
    S.layer((x) => { waist(x, T, o.cut ?? -0.02); skin(x, m, o.gain ?? 1); x.save(); path(x, T.l([...line, [1.4, line[line.length - 1][1], 0], [1.4, -0.7, 0], [-1.4, -0.7, 0], [-1.4, line[0][1], 0]].map((q) => [q[0], q[1], q[2], 1]))); x.clip(); paint(x, m, cols, { gain: o.gain ?? 1, rim: C.rim, tex: (X, Y) => ((X + Y * 2) % 5 < 1.4 ? -0.025 : 0.01) }); x.restore(); if (o.deco) o.deco(x); const l = T.l(line), u = T.u(0, 1, 0.5); ink(x, l, u * 0.12, css(C.trim[1]), 1, 1); ink(x, l, u * 0.075, css(C.trim[3]), 1, 1); }, { ol: 3.8 });
    return m;
  };
  // 髪・ひげの束を、座標系 Q の線に沿って垂らす
  const strands = (Q, list, cols, o = {}) => S.layer((x) => { for (const [a, v, l, w, b, lum, seed] of list) { const d = Q.d(a, v), u = Q.u(...a); lock(x, d[0], d[1], d[2] * D2R, l * u, w * u, b, cols, { root: 1, lum, seed, wave: o.wave ?? 1, lw: o.lw ?? 2 }); } }, { ol: o.ol ?? 2.4, sh: 0.6, shB: 6 });
  return { ...K, waist, skin, flesh, plate, foot, chestM, chestF, strands };
}
