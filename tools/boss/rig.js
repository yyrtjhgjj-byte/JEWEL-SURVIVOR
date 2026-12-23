// 立体の骨格。x は体の左（正面から見て右）、y は上、z は前。少し上から見下ろした斜めの視点で紙に写す。
// 奥行きも残すので、手前の足は大きく、奥の尻は小さくなり、縞は体に巻きつく
import { W, D2R, clamp, lerp, curve, blur, tubes, addBumps, shade, flow, horn, path, ink, css, paint, BONE } from './kit.js';

const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
const app = (A, v) => A.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]);
const rot = (yaw = 0, pitch = 0, roll = 0) => { const [a, b, c] = [yaw, pitch, roll].map((d) => d * D2R), [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)]; return mul(mul([[ca, 0, sa], [0, 1, 0], [-sa, 0, ca]], [[1, 0, 0], [0, cb, sb], [0, -sb, cb]]), [[cc, -sc, 0], [sc, cc, 0], [0, 0, 1]]); };
export const V = { add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len: (a) => Math.hypot(...a), norm: (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] };

// 視点。yaw 体の向き（負で左前を向く）、pitch 見下ろす角度、k 1 単位の画素数、c 画面の中心、eye 遠近の強さ（小さいほど強い）、at 中心に置く点
export class Rig {
  constructor(o) { this.o = { yaw: -38, pitch: 20, k: 80, c: [500, 520], eye: 22, at: [0, 3, 0], ...o }; this.R = rot(this.o.yaw); this.O = [0, 0, 0]; this.s = 1; const p = this.o.pitch * D2R; this.cp = Math.cos(p); this.sp = Math.sin(p); }
  // 部品の座標系：at を原点に、向き（yaw・pitch 鼻先が上がる・roll 首をかしげる）と大きさ k を変える
  sub(at, yaw = 0, pitch = 0, roll = 0, k = 1) { const r = Object.create(this); r.O = this.world(at); r.R = mul(this.R, rot(yaw, pitch, roll)); r.s = this.s * k; return r; }
  world(v) { return V.add(this.O, app(this.R, v), this.s); }
  // 紙の上へ：[x, y, 太さ, 奥行き]。mirror を付けると、形だけ左右を返す（光の向きはそのまま）
  p(x, y, z, r = 0) {
    const w = this.world([x, y, z]), c = this.o.at, a = app(this.base || (this.base = rot(this.o.yaw)), c), X = w[0] - a[0], Y = w[1] - a[1], Z = w[2] - a[2];
    const up = Y * this.cp - Z * this.sp, d = Y * this.sp + Z * this.cp, f = this.o.eye / (this.o.eye - d), k = this.o.k * f;
    return [this.o.c[0] + X * k * (this.o.mirror ? -1 : 1), this.o.c[1] - up * k, r * this.s * k, 600 + d * this.o.k];
  }
  // 骨 [x, y, z, 太さ] の並び → tubes に渡す形
  t(pts) { return pts.map((q) => this.p(...q)); }
  // 線・輪郭（[x, y, z, 角なら 1]）→ 紙の点
  l(pts) { return pts.map((q) => { const a = this.p(q[0], q[1], q[2]); return q[3] ? [a[0], a[1], 1] : [a[0], a[1]]; }); }
  // その場所の 1 単位の画素数
  u(x, y, z) { return this.p(x, y, z, 1)[2]; }
  // 向き：点 a から v の方へ。[x, y, 角度, 縮んで見える割合]
  d(a, v) { const p = this.p(...a), n = V.norm(v), q = this.p(...V.add(a, n, 0.2)), dx = q[0] - p[0], dy = q[1] - p[1]; return [p[0], p[1], Math.atan2(dy, dx) / D2R, clamp(Math.hypot(dx, dy) / (this.u(...a) * 0.2 || 1), 0.4, 1)]; }
  // 骨に沿った毛の流れ。lean は骨の向きに足す重力など
  g(pts, lean = [0, -0.25, 0], n = 3) { const c = curve(pts, n), out = []; for (let i = 0; i < c.length - 1; i++) out.push(this.d(c[i], V.add(V.norm(V.sub(c[i + 1], c[i])), lean))); return out; }
  // 視点へ向かう向き（この座標系で）
  view() { const v = [0, this.sp, this.cp], R = this.R; return V.norm([0, 1, 2].map((j) => R[0][j] * v[0] + R[1][j] * v[1] + R[2][j] * v[2])); }
  // 骨 a–b の途中 t に巻く輪のうち、見えている所の線。from〜to は巻く範囲（度。0 が上／前）、ref は 0 度の向き
  hoop(pts, t, o = {}) {
    const c = curve(pts, 12), i = clamp(Math.round(t * (c.length - 1)), 1, c.length - 2), q = c[i], ax = V.norm(V.sub(c[i + 1], c[i - 1])), ref = o.ref || [0, 1, 0], u = V.norm(V.add(ref, ax, -V.dot(ref, ax))), v = V.cross(ax, u), vw = this.view(), out = [];
    const [a0, a1] = [o.from ?? -180, o.to ?? 180], N = 26;
    let run = [], best = [];
    for (let j = 0; j <= N; j++) { const a = lerp(a0, a1, j / N) * D2R, n = V.add(V.add([0, 0, 0], u, Math.cos(a)), v, Math.sin(a)), sl = (o.slant || 0) * Math.cos(a * (o.freq || 1) + (o.ph || 0)); if (V.dot(n, vw) > -0.12) run.push(this.p(...V.add(V.add(q, n, q[3] * 0.97), ax, sl)).slice(0, 2)); else { if (run.length > best.length) best = run; run = []; } }
    if (run.length > best.length) best = run;
    for (let j = 0; j < best.length; j += Math.max(1, (best.length / 6) | 0)) out.push(best[j]);
    return out.length > 1 ? out : null;
  }
}
// 奥行きの段差（重なった部品の境）に、奥の側へ落ちる影と線を入れる
export function crease(F, th = 16, r = 5, a = 0.75) {
  const { M, H, L } = F, B = blur(H, r), mx = new Float32Array(W * W);
  for (let y = 3; y < W - 3; y++) for (let x = 3; x < W - 3; x++) { const q = y * W + x; if (M[q] < 0.5) continue; let m = 0; for (const [i, j] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2]]) { const p = q + i + j * W; if (M[p] > 0.5 && H[p] - H[q] > m) m = H[p] - H[q]; } mx[q] = m; }
  for (let q = 0; q < L.length; q++) if (M[q] > 0) { if (mx[q] > th) L[q] *= 1 - a * Math.min(1, (mx[q] - th) / th); const g = B[q] - H[q]; if (g > 6) L[q] *= 1 - Math.min(0.55, (g - 6) * 0.012); }
  return F;
}

// 骨から、陰影まで付けた形を作る。bumps は [a, b, 幅, 高さ]（1 単位で書く）。extra は別の座標系の骨 [座標系, 骨の並び]（手首から先など。1 つの形に溶かして継ぎ目を出さない）
export function form(R, bones, o = {}) {
  const f = tubes([...bones.map((b) => R.t(b)), ...(o.extra || []).flatMap(([q, l]) => l.map((b) => q.t(b)))], o.k || 14);
  if (o.bumps) addBumps(f.H, o.bumps.map(([a, b, r, h, id, k]) => { const p = R.p(...a), q = R.p(...b), u = R.u(...a); return [p[0], p[1], q[0], q[1], r * u, h * u, id, k]; }));
  shade(f, { ao: 28, soft: 2.2, ...o.shade });
  if (o.crease !== false) crease(f, o.th || 16);
  f.dir = flow([...(o.guides || []), ...(o.auto === false ? [] : bones.flatMap((b) => R.g(b, o.lean || [0, 0, 0])))]);
  return f;
}
// 曲がった線をなぞって、しわ・筋を作る（bumps に渡す形）
export const ridge = (l, w, h) => { const c = curve(l, 6); return c.slice(1).map((p, i) => [c[i], p, w, h]); };
// 継ぎ目のない長い筋（ひだ・しわ・血管）。両端は浅くなる
let seamId = 0;
export const seam = (l, w, h) => { const c = curve(l, 5), id = ++seamId, n = c.length - 1; return c.slice(1).map((p, i) => [c[i], p, w, h, id, Math.min(1, 0.25 + 3 * Math.min(i + 0.5, n - i - 0.5) / n)]); };
// 手。R は手首の座標系（z が指先、-y が手のひら）。spread 指の開き・curl 指の曲げ（度）・side 親指の側
export function hand(R, o = {}) {
  const sp = o.spread ?? 15, cu = o.curl ?? 24, side = o.side || 1, k = o.thin || 1, F = [], T = [], L = o.len || 1;
  const joint = (a, dirv, segs, r) => { let p = a, v = dirv; const out = [[...p, r[0]]]; segs.forEach((l, i) => { p = V.add(p, v, l); out.push([...p, r[i + 1]]); if (i < segs.length - 1) { const c = cu * D2R * (i ? 1 : 0.8), y = v[1], h = Math.hypot(v[0], v[2]) || 1, a2 = Math.atan2(y, h) - c; v = [v[0] / h * Math.cos(a2), Math.sin(a2), v[2] / h * Math.cos(a2)]; } }); T.push(out); F.push([p, v]); };
  for (let i = 0; i < 4; i++) { const a = (i - 1.5) * sp * side * D2R, x = (i - 1.5) * 0.24 * side; joint([x, 0, 0.42], [Math.sin(a), 0.16, Math.cos(a)], [0.42, 0.34, 0.27].map((l) => l * L * [0.88, 1, 1.02, 0.82][i]), [0.17, 0.155, 0.135, 0.1].map((r) => r * k)); }
  joint([-0.26 * side, -0.05, 0.1], V.norm([-0.8 * side, -0.05, 0.62]), [0.32, 0.3], [0.18, 0.16, 0.12].map((r) => r * k));
  return { bones: [[[0, 0, -0.2, 0.3 * k], [0, 0, 0.2, 0.36 * k]], ...[-0.24, 0, 0.24].map((x) => [[x * 0.6, 0, 0, 0.24 * k], [x, 0, 0.42, 0.2 * k]]), ...T], tips: F, T };
}
export function handClaws(S, R, h, o = {}) { S.layer((x) => { for (const [p, v] of h.tips) { const l = o.len || 0.42, a = V.add(p, v, 0.02), m = V.add(p, v, l * 0.55), e = V.add(V.add(p, v, l), [0, -l * (o.hook ?? 0.4), 0]); horn(x, R.l([a, m, e]), R.u(...p) * (o.w || 0.085), o.cols || BONE, { lw: 2.8, lum: 0.16 }); } }, { ol: 0, sh: 0 }); }

// 手足 1 本。bones は付け根から手首まで、foot は { at, rot: [yaw, pitch, roll], k, ...hand の指定 }、skin(x, 形, 明るさ) は肌の塗り
export function limb(S, R, bones, foot, skin, o = {}) {
  const g = o.gain ?? 1, a = form(R, [bones], { k: 10, bumps: o.bumps }); S.layer((x) => skin(x, a, g), { ol: o.ol ?? 4, sh: o.sh });
  const Q = R.sub(foot.at, ...foot.rot, foot.k || 1), h = hand(Q, foot), m = form(Q, h.bones, { k: 7, th: 8, bumps: h.T.flatMap((t) => t.slice(1, 3).map((q) => [q.slice(0, 3), q.slice(0, 3).map((v, i) => v + (i ? 0 : 0.01)), 0.14, 0.12])) });
  S.layer((x) => skin(x, m, g), { ol: o.ol ?? 4, sh: o.sh }); handClaws(S, Q, h, { len: 0.62, w: 0.12, ...o.claw });
}
// 腕・脚・首に巻く輪（腕輪・帯・首輪）。t0〜t1 は骨の上の位置
export function cuff(S, R, bone, t0, t1, cols, o = {}) {
  const fat = bone.map((q) => [q[0], q[1], q[2], q[3] * (o.w || 1.16)]), a = R.hoop(fat, t0, { ref: o.ref }), b = R.hoop(fat, t1, { ref: o.ref }); if (!a || !b) return;
  if (Math.hypot(a[0][0] - b[0][0], a[0][1] - b[0][1]) > Math.hypot(a[0][0] - b[b.length - 1][0], a[0][1] - b[b.length - 1][1])) b.reverse();
  const c = curve(fat, 12), cut = (t) => c[Math.round(t * (c.length - 1))], f = form(R, [[cut(Math.max(0, t0 - 0.12)), cut(t0), cut(t1), cut(Math.min(1, t1 + 0.12))]], { k: 4 });
  S.layer((x) => { x.save(); path(x, [...a, ...b.slice().reverse()]); x.clip(); paint(x, f, cols, { gain: o.gain ?? 1 }); x.restore(); for (const l of [a, b]) { ink(x, l, o.trim || 5, css(cols[cols.length - 1], 0.9), 0.5, 0.5); } if (o.deco) o.deco(x, a, b); }, { ol: 3.2, sh: 0.6, shB: 6 });
}
