// =====================================================================
//  赤い竜の体の組み立て：体・翼・首の帯・頭・冠の絵を、1 頭の竜にして描く。首は 1 本ずつ動く。
//  neck.js だけを使う（ラン中の js/draco.js と、全身の絵の書き出し tools/boss/draco.js の両方が使う）
//  場所は、体の絵のまんなかを (0, 0)、体の絵の幅を BODY とした長さで書く
// =====================================================================
import { spine, tube, risen, headAt, flipFor } from './neck.js';

export const BODY = 430;
// 絵の上の、首とつながる所（tools/boss/draco.js の DJ・DF を 1000 で割った値）と、翼の肩（WS）
const DJ = [0.628, 0.566], WS = [0.9, 0.64];
const FACE = [0.5, 0.17];
// 7 本の首：b 付け根、h 頭のつなぎ目、up 立ち上がる高さ、a 頭の向き（絵の座標で、右が 0・下が π/2）、w 太さの半分（付け根・頭）、horn 角の数。まん中（face）は正面を向く
export const HEADS = [
  { b: [-101, -14], h: [-222, -30], up: 96, a: 2.72, w: [19, 16], horn: 2 },
  { b: [-79, -38], h: [-184, -132], up: 156, a: 2.8, w: [20, 16.5], horn: 1 },
  { b: [-44, -55], h: [-96, -204], up: 176, a: 2.66, w: [21, 17], horn: 1 },
  { b: [0, -52], h: [0, -214], up: 120, a: Math.PI / 2, w: [26, 21], horn: 2, face: true },
  { b: [44, -55], h: [102, -198], up: 172, a: 0.46, w: [21, 17], horn: 1 },
  { b: [79, -38], h: [186, -126], up: 150, a: 0.36, w: [20, 16.5], horn: 1 },
  { b: [101, -14], h: [224, -24], up: 92, a: 0.42, w: [19, 16], horn: 2 },
];
// 描く順：外の首 → 内の首
export const ORDER = [0, 6, 1, 5, 2, 4];
// 首 i の骨。(x, y) 体のまんなか、q 大きさ、o.ox・o.oy 頭のずれ、o.oa 向きのずれ、o.k 伸び具合（0 で縮んで体に隠れる）
export function neckOf(i, x, y, q, o = {}) {
  const H = HEADS[i], k = o.k ?? 1, ease = k * k * (3 - 2 * k), B = [x + H.b[0] * q, y + H.b[1] * q], hx = H.b[0] + (H.h[0] - H.b[0]) * ease, hy = H.b[1] + (H.h[1] - H.b[1]) * ease, P = [x + hx * q + (o.ox || 0), y + hy * q + (o.oy || 0)], a = H.a + (o.oa || 0), s = H.h[0] < 0 ? -1 : 1;
  if (H.face) return spine(B, [B[0], B[1] - H.up * q * ease], [P[0], P[1] - 26 * q * ease], P, 9 * q);
  const d = 74 * q * ease;
  return spine(B, [B[0] + s * 4 * q, B[1] - H.up * q * ease], [P[0] - Math.cos(a) * d, P[1] - Math.sin(a) * d - 34 * q * ease], P, 9 * q);
}
const widOf = (i, q) => { const [a, b] = HEADS[i].w; return (u) => (a + (b - a) * u) * q; };
export const headSize = (i, q) => (HEADS[i].face ? 262 : 208) * q;
// 首の絵
export function drawNeck(ctx, I, i, L, q, V, al = 1) {
  if (L.length < 3) return;
  const flip = flipFor(L[L.length >> 1][2]), w = widOf(i, q);
  if (HEADS[i].face) tube(ctx, L, I.belly, w, V, { step: 9 * q, flip, alpha: al < 1 ? () => al : null });
  else risen(ctx, L, I.belly, I.back, w, V, { step: 9 * q, flip, alpha: al < 1 ? () => al : null });
}
// 頭と冠。open 口、crown 冠をかぶっているか
export function drawHead(ctx, I, i, L, q, V, o = {}) {
  const H = HEADS[i], m = L[L.length - 1], S = headSize(i, q) * (o.sc || 1), open = o.open ? 1 : 0;
  ctx.globalAlpha = o.al ?? 1;
  if (H.face) {
    const x = m[0] - FACE[0] * S, y = m[1] - FACE[1] * S;
    ctx.drawImage(I.face[open], x, y, S, S);
    if (o.crown !== false) ctx.drawImage(I.crown[1], x, y, S, S);
  } else {
    const right = Math.cos(m[2]) > 0, at = [m[0], m[1], H.a + (o.oa || 0)];
    headAt(ctx, I.head[(H.horn === 1 ? 2 : 0) + open], at, DJ, Math.PI, S, right, V);
    if (o.crown !== false) headAt(ctx, I.crown[H.horn === 1 ? 2 : 0], at, DJ, Math.PI, S, right, V);
  }
  ctx.globalAlpha = 1;
}
// 頭の上の点（絵の幅を 1 とした値）→ 盤面。口・目・冠の場所
export function onHead(i, L, q, u, o = {}) {
  const H = HEADS[i], m = L[L.length - 1], S = headSize(i, q);
  if (H.face) return [m[0] + (u[0] - FACE[0]) * S, m[1] + (u[1] - FACE[1]) * S];
  const right = Math.cos(m[2]) > 0, r = H.a + (o.oa || 0) - Math.PI, dx = (u[0] - DJ[0]) * S, dy = (u[1] - DJ[1]) * S * (right ? -1 : 1);
  return [m[0] + Math.cos(r) * dx - Math.sin(r) * dy, m[1] + Math.sin(r) * dx + Math.cos(r) * dy];
}
export const MOUTH = { side: [0.3, 0.63], face: [0.5, 0.78] }, EYE = { side: [0.487, 0.53], face: [0.5, 0.44] }, TOP = { side: [0.575, 0.41], face: [0.5, 0.3] };
export const spot = (i, L, q, kind, o) => onHead(i, L, q, HEADS[i].face ? kind.face : kind.side, o);
// 翼。s は −1 で左・1 で右、f は羽ばたき（−1〜1）、k は開き具合
export function drawWing(ctx, I, x, y, q, s, f, k = 1, al = 1) {
  const S = 470 * q;
  ctx.save();
  ctx.globalAlpha *= al;
  ctx.translate(x + s * 74 * q, y - 6 * q);
  ctx.scale(-s, 1);
  ctx.rotate(0.1 - f * 0.16 + (1 - k) * 1.15);
  ctx.scale(0.5 + 0.5 * k, 1 - 0.1 * f);
  ctx.drawImage(I.wing, -WS[0] * S, -WS[1] * S, S, S);
  ctx.restore();
}
// 尾：体の後ろから右の外へ回って立つ。t は揺れの時計、w はしなり
export function tailLine(x, y, q, t = 0, w = 0) {
  const a = Math.sin(t * 1.1) * 14 + w * 60, P = [[70, 96], [178, 150], [286, 70 + a * 0.3], [300 + a, -84], [250 + a * 1.4, -196 + a * 0.4]], C = [];
  const S = P.map(([u, v]) => [x + u * q, y + v * q]);
  for (let i = 0; i < S.length - 1; i++) { const p0 = S[Math.max(0, i - 1)], p1 = S[i], p2 = S[i + 1], p3 = S[Math.min(S.length - 1, i + 2)]; for (let j = 0; j < 14; j++) { const u = j / 14, u2 = u * u, u3 = u2 * u, g = (k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u3); C.push([g(0), g(1)]); } }
  C.push(S[S.length - 1]);
  return C;
}
export const tailWid = (q) => (u) => (27 * (1 - u) ** 0.8 + 3.5) * q;
// 体の絵
export const drawBody = (ctx, I, x, y, q, al = 1) => { const S = BODY * q; ctx.globalAlpha = al; ctx.drawImage(I.body, x - S / 2, y - S / 2, S, S); ctx.globalAlpha = 1; };
