// 曲がる長い首（ヤマタノオロチ）：まっすぐな帯の絵を細切りにして、曲線に沿って貼る。
// ラン中の js/orochi.js と、絵の書き出し tools/boss/orochi.js の両方が使う
import { lay } from './strip.js';

// 付け根 B・控え点 C1・C2・頭 P の曲線を、step ごとの点 [x, y, 向き] にする（間隔がそろっていないと、帯に隙間が空く）
export function spine(B, C1, C2, P, step = 9) {
  const Q = [], n = 36;
  for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; Q.push([a * B[0] + b * C1[0] + c * C2[0] + d * P[0], a * B[1] + b * C1[1] + c * C2[1] + d * P[1]]); }
  return even(Q, step);
}
// 折れ線を、step ごとの点 [x, y, 向き] にする。向きは前後 w 個先の点から取る
export function even(Q, step = 9, w = 1) {
  const out = [Q[0]];
  let left = step;
  for (let i = 1; i < Q.length; i++) {
    let [x, y] = Q[i - 1];
    for (;;) {
      const dx = Q[i][0] - x, dy = Q[i][1] - y, L = Math.hypot(dx, dy);
      if (L < left) { left -= L; break; }
      x += (dx / L) * left; y += (dy / L) * left;
      out.push([x, y]);
      left = step;
    }
  }
  const m = out.length;
  return out.map((q, i) => { const a = out[Math.max(0, i - w)], b = out[Math.min(m - 1, i + w)]; return [q[0], q[1], Math.atan2(b[1] - a[1], b[0] - a[0])]; });
}
// 帯の絵：周期 PER（幅を 1 とした割合）、上下の余白を除いた半分の高さ HALF
export const PER = 0.8, HALF = 0.162;
// 点の並び L の i0〜i1 に帯を貼る。im 絵、wid(u) 太さの半分（u は 0 が付け根）、V 画面への変換 { z, ex, ey }、o.off 模様のずれ、o.step 点の間隔、o.flip 上下を返す、o.alpha(u) 濃さ、o.cap 始めの端を丸くする（胴を越えてくる首）
export function tube(ctx, L, im, wid, V, o = {}) {
  const S = im.naturalWidth || im.width, n = L.length - 1, i0 = o.from ?? 0, i1 = o.to ?? n, step = o.step || 9, fy = o.flip ? -1 : 1, all = n * step, at = (s) => wid(Math.max(0, Math.min(1, s / all)));
  // 伸び始めで、点が 1 つしかない間は描かない
  if (n < 1) return;
  let thick = 0;
  // いちばん太い所は、いつも全体から取る（体の一部だけを貼るときも、模様の並びがそろう）
  for (let i = 0; i <= 8; i++) thick = Math.max(thick, wid(i / 8));
  const y = Math.round(S * (0.5 - HALF)), H = Math.round(S * 2 * HALF), px = HALF * S;
  lay(im, { per: PER * S, y, h: H, from: (i0 - 0.5) * step, to: (i1 + 0.5) * step, off: (o.off || 0) / (at(0) / px), size: (s) => at(s) / px, step, thick: thick / px, res: V.z }, (c, s, len) => {
    const t = Math.max(0, Math.min(n, s / step)), i = Math.min(n - 1, Math.floor(t)), f = t - i, A = L[i], B = L[i + 1], turn = (a) => (a > Math.PI ? a - 2 * Math.PI : a < -Math.PI ? a + 2 * Math.PI : a);
    const x = A[0] + (B[0] - A[0]) * f, y = A[1] + (B[1] - A[1]) * f, a = A[2] + turn(B[2] - A[2]) * f, h0 = at(s), e = o.cap ? Math.max(0, Math.min(1, (s + 2) / h0)) : 1, h = e < 1 ? h0 * Math.sqrt(1 - (1 - e) ** 2) : h0;
    if (h <= 0) return;
    // 曲がっている所は、外側に隙間が空かないように長めに貼る
    const l = len + Math.abs(turn(L[Math.min(n, i + 1)][2] - L[Math.max(0, i - 1)][2])) * h * 0.55, cs = Math.cos(a) * V.z, sn = Math.sin(a) * V.z;
    if (o.alpha) ctx.globalAlpha = o.alpha(Math.max(0, Math.min(1, s / all)));
    ctx.setTransform(cs, sn, -sn * fy, cs * fy, x * V.z + V.ex, y * V.z + V.ey);
    ctx.drawImage(c, -l / 2, -h, l, h * 2);
  });
  if (o.alpha) ctx.globalAlpha = 1;
  ctx.setTransform(V.z, 0, 0, V.z, V.ex, V.ey);
}
// 光は左上から。帯の絵は上が明るいので、向き a の首は返すかどうかをここで決める
export const flipFor = (a) => 0.77 * Math.cos(a) - 0.64 * Math.sin(a) < 0;
// 帯の端に頭の絵を貼る。at 首とつながる所（絵の幅を 1 とした値）、face 絵の向き（0 が右向き・π が左向き）、k 絵の幅の大きさ
export function headAt(ctx, im, [x, y, a], at, face, k, flip, V) {
  const r = a - face, cs = Math.cos(r) * V.z, sn = Math.sin(r) * V.z, fy = flip ? -1 : 1;
  // 左向きの絵は、返すときに上下をひっくり返す（右を向いた頭が、逆さまにならないように）
  ctx.setTransform(cs, sn, -sn * fy, cs * fy, x * V.z + V.ex, y * V.z + V.ey);
  ctx.drawImage(im, -at[0] * k, -at[1] * k, k, k);
  ctx.setTransform(V.z, 0, 0, V.z, V.ex, V.ey);
}

// ---------------------------------------------------------------- 構え
// 8 本の首：体のまんなかから見た、付け根 b と頭 h の場所、立ち上がる高さ up、頭の向き a。row 1 が奥（立ち上がって腹を見せる。付け根は手前の胴に隠れる）・
// 0 が手前（手前の胴を越えて、こちらへ垂れる。b は越える所）。奥の胴 → 奥の首 → 手前の胴 → 手前の首、の順に描く
export const HOME = [
  { row: 1, b: [-122, 46], h: [-202, -58], up: 162, a: 2.98 }, { row: 1, b: [-46, 38], h: [-104, -146], up: 216, a: 2.66 },
  { row: 1, b: [42, 38], h: [116, -124], up: 200, a: 0.36 }, { row: 1, b: [126, 46], h: [204, -30], up: 140, a: 0.3 },
  { row: 0, b: [-152, 14], h: [-204, 112], a: 2.14 }, { row: 0, b: [-60, 18], h: [-84, 146], a: 1.8 },
  { row: 0, b: [62, 18], h: [66, 128], a: 1.5 }, { row: 0, b: [150, 14], h: [198, 126], a: 1.06 },
];
export const BODY = 430; // 体の絵の幅（ラン中の長さ）
// 構えた首の骨。体のまんなか (x, y)、大きさ q、頭のずれ (ox, oy)、頭の向きのずれ oa
export function pose(H, x, y, q = 1, ox = 0, oy = 0, oa = 0, step = 9) {
  const B = [x + H.b[0] * q, y + H.b[1] * q], P = [x + H.h[0] * q + ox, y + H.h[1] * q + oy], a = H.a + oa, s = H.h[0] < 0 ? -1 : 1, d = (H.row ? 88 : 46) * q;
  return spine(B, H.row ? [B[0] - s * 12 * q, B[1] - H.up * q] : [B[0] + s * 4 * q, B[1] + 34 * q], [P[0] - Math.cos(a) * d, P[1] - Math.sin(a) * d - (H.row ? 40 * q : 0)], P, step);
}
// 奥の首：立ち上がる間は腹（belly）、横を向くにつれて背（back）が見える
export function risen(ctx, L, belly, back, wid, V, o = {}) {
  const n = L.length - 1, a = Math.round(n * 0.5), b = Math.round(n * 0.74), k = (u) => Math.max(0, Math.min(1, (0.74 - u) / 0.24));
  tube(ctx, L, back, wid, V, { ...o, from: a });
  tube(ctx, L, belly, wid, V, { ...o, to: b, alpha: (u) => k(u) * (o.alpha ? o.alpha(u) : 1) });
}
