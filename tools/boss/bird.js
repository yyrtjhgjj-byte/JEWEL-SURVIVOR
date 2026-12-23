// 鳥の仲間（鷲・孔雀）の部品：羽におおわれた体、くちばし、足、顔
import { W, D2R, paint, scales, feather, horn, ink, css, tone, lerp, GOLD, BONE } from './kit.js';
import { V, form } from './rig.js';
import { glare } from './parts.js';
import { use, wing } from './cat.js';

// 羽 1 枚：立体の根元 a から向き v へ長さ l
export const plume = (x, R, a, v, l, wd, cols, o = {}) => { const A = R.p(...a), B = R.p(...V.add(a, V.norm(v), l)), len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len > 6) feather(x, A[0], A[1], Math.atan2(B[1] - A[1], B[0] - A[0]), len, wd * R.u(...a), cols, o); };
// 体の羽：形の流れに沿って、小さな羽を重ねる
export const plumage = (S, f, cols, o = {}) => S.layer((x) => {
  // 重ねる順は形のまんなかから測る（向きが場所で変わっても、前後が入れ替わらない）
  const at = typeof cols === 'function' ? cols : () => cols, z = o.size || 17, c = [0, 0, 0]; for (let q = 0; q < f.M.length; q += 7) if (f.M[q] > 0.5) { c[0] += q % W; c[1] += (q / W) | 0; c[2]++; }
  paint(x, f, cols, { gain: 0.6 * (o.gain || 1), rim: o.rim });
  scales(x, f, { size: z, gap: z * 0.8, long: 1.5, dir: f.dir, org: [c[0] / c[2], c[1] / c[2]], cols: at, ridge: 1, jit: 0.2, rim: o.rim, gain: o.gain || 1, seed: o.seed || 4 }); if (o.over) o.over(x);
}, { ol: o.ol ?? 3.6, sh: o.sh });
// 足：前に 3 本・後ろに 1 本の指と爪。open は指の開き（度）、curl は曲がり
export function foot(S, R, at, rot, k, cols, o = {}) {
  const Q = R.sub(at, ...rot, k), c = o.curl ?? 0.3, T = [[-1, 0.9], [0, 1.05], [1, 0.9], [2, 0.7]].map(([i, l]) => { const a = i === 2 ? 180 * D2R : i * (o.open ?? 34) * D2R, s = Math.sin(a), z = Math.cos(a); return [[0, 0, 0, 0.14], [s * l * 0.4, 0.12, z * l * 0.4, 0.105], [s * l * 0.78, 0.04 - c * 0.3, z * l * 0.78, 0.095], [s * l, -c * 0.7, z * l, 0.075]]; });
  const f = form(Q, T, { k: 5, th: 6, bumps: T.flatMap((t) => [0.3, 0.5, 0.7, 0.9].map((v) => { const i = Math.min(2, Math.floor(v * 3)), m = v * 3 - i, p = [0, 1, 2].map((j) => lerp(t[i][j], t[i + 1][j], m)); return [p, V.add(p, [0.01, 0, 0]), 0.1, 0.07]; })) });
  S.layer((x) => paint(x, f, cols, { gain: o.gain || 1 }), { ol: 3.2, sh: 0.6 });
  S.layer((x) => { for (const t of T) { const e = t[3].slice(0, 3), v = V.norm(V.sub(e, t[2].slice(0, 3))); horn(x, Q.l([V.add(e, v, -0.04), V.add(V.add(e, v, 0.2), [0, -0.03, 0]), V.add(V.add(e, v, 0.36), [0, -0.22, 0])]), 0.085 * Q.u(...e), o.claw || BONE, { lw: 2.8, lum: 0.14 }); } }, { ol: 0, sh: 0 });
}
// 頭。原点は頭の中心、z がくちばしの先。o: { cols 羽, beak くちばし, eye 目の色, open 口の開き, size 羽の大きさ, long くちばしの長さ, hook 先の曲がり, face(x, y) => 色 }
export function birdHead(S, R, o) {
  const J = R.sub([0, -0.17, 0.5], 0, -(o.open || 0)), L = o.long || 1, hk = o.hook ?? 1, both = (f) => [-1, 1].flatMap(f), bk = o.beak || GOLD;
  const f = form(R, [[[0, 0.02, -0.12, 0.52], [0, 0.04, 0.2, 0.42]], ...both((s) => [[[0.2 * s, -0.16, 0.1, 0.36], [0.16 * s, -0.12, 0.34, 0.24]]])], { k: 10, th: 9, auto: false, guides: [R.d([0, 0.5, 0.3], [0, 0.5, -1]), R.d([0, 0.1, 0.6], [0, 0.6, -1]), ...both((s) => [R.d([0.45 * s, 0.1, 0.2], [s * 0.3, 0, -1]), R.d([0.4 * s, -0.3, 0.2], [s * 0.2, -0.7, -0.8]), R.d([0.3 * s, 0.35, 0.3], [s * 0.4, 0.5, -1])])] });
  plumage(S, f, o.cols, { size: o.size || 11, gain: o.gain, rim: o.rim });
  if (o.under) o.under();
  // 下のくちばしと口の中：顔の羽より手前、上のくちばしより奥
  if (o.open) { const lo = form(J, [[[0, -0.06, -0.05, 0.2], [0, -0.06, 0.34 * L, 0.13], [0, 0.0, 0.66 * L, 0.04]]], { k: 5 }); S.layer((x) => paint(x, lo, bk, { gain: 0.8 }), { ol: 3.2 }); const tg = form(J, [[[0, 0.07, 0.0, 0.1], [0, 0.11, 0.25 * L, 0.08], [0, 0.14, 0.46 * L, 0.03]]], { k: 4 }); S.layer((x) => paint(x, tg, ['#2a0416', '#a01c46', '#f0607c', '#ffc4c8']), { ol: 2, sh: 0 }); }
  // 上のくちばし：付け根のろう膜と、かぎ形の先
  // 奥の側の目は、くちばしの付け根に隠れるので先に描く
  const far = R.p(-0.35, 0, 0)[3] < R.p(0.35, 0, 0)[3] ? -1 : 1, eye = (s) => {
    glare(S, R, s, { dark: o.socket || '#0a0c18', sock: [[0.21, 0.02, 0.5, 1], [0.24, 0.17, 0.49], [0.36, 0.25, 0.39], [0.5, 0.22, 0.2, 1], [0.49, 0.05, 0.24], [0.38, -0.06, 0.37], [0.27, -0.05, 0.47]], lid: [[0.25, 0.06, 0.48, 1], [0.3, 0.155, 0.45], [0.38, 0.18, 0.37], [0.465, 0.155, 0.25, 1], [0.44, 0.05, 0.29], [0.37, -0.01, 0.38], [0.3, 0.0, 0.45]], c: [0.365, 0.085, 0.385], r: 0.105, cols: [o.eye[1], o.eye[2], o.eye[3]], pupil: 0.44, glow: o.glow ?? 0.4 });
    if (o.brow !== 0) plumage(S, form(R, [[[0.15 * s, 0.19, 0.58, 0.035], [0.3 * s, 0.27, 0.49, 0.062], [0.46 * s, 0.29, 0.28, 0.062], [0.56 * s, 0.27, 0.02, 0.025]]], { k: 4 }), o.cols, { size: 7, gain: 1.05, sh: 0.8, ol: 2.6 });
  };
  eye(far);
  const up = form(R, [[[0, 0.03, 0.42, 0.2], [0, 0.07, 0.74 * L, 0.18], [0, 0.0, 1.04 * L, 0.135], [0, -0.17 * hk, 1.22 * L, 0.08], [0, -0.38 * hk, 1.24 * L, 0.02]], [[0, -0.06, 0.44, 0.17], [0, -0.05, 0.84 * L, 0.12]]], { k: 5, bumps: [[[0, 0.24, 0.5], [0, 0.22, 0.92 * L], 0.055, 0.06]] });
  S.layer((x) => { paint(x, up, bk, { gain: o.bgain || 1 }); for (const s of [far, -far]) { ink(x, R.l([[0.17 * s, -0.17, 0.46], [0.15 * s, -0.12, 0.78 * L], [0.1 * s, -0.12 * hk, 1.06 * L]]), 0.045 * R.u(0, 0, 0.6), css(bk[0], 0.8), 0.6, 0); if (s === far) continue; const n = R.p(0.14 * s, 0.13, 0.62 * L); x.beginPath(); x.ellipse(n[0], n[1], R.u(0, 0, 0.6) * 0.05, R.u(0, 0, 0.6) * 0.03, 0, 0, 7); x.fillStyle = css(bk[0]); x.fill(); } }, { ol: 3.2 });
  eye(-far);
}
// 鷲。R は胴のまんなかの座標系。o: { up 翼の上がり 0〜1, open くちばしの開き, head [yaw, pitch, roll], reach 足を前へ出す 0〜1, cols, tips, eye }
export function eagle(S, R, o = {}) {
  const C = o.cols || ['#0c1024', '#4a5684', '#a8b6dc', '#eef4ff', '#ffffff'], up = o.up ?? 0.6, rim = '#cfe4ff', rc = o.reach ?? 1, both = (f) => [1, -1].forEach(f), g = o.gain || 1;
  use({ F: C, WH: C, ST: C, WG: C, EY: ['#fff', '#fff', '#fff'], NS: C });
  // 尾羽
  S.layer((x) => { for (const i of [-4, 4, -3, 3, -2, 2, -1, 1, 0]) plume(x, R, [i * 0.07, -0.75, -1.1], [i * 0.17, -0.55 - (o.dive || 0), -0.9], 2.3 - Math.abs(i) * 0.08, 0.46, C, { lum: 0.42 * g + (i % 2 ? 0.03 : 0), bend: i * 0.03, tip: o.tips }); }, { ol: 3 });
  both((s) => wing(S, R, [[0.45 * s, 0.55, -0.1], [1.35 * s, 0.75 + up * 0.7, -0.6], [2.15 * s, 0.8 + up * 1.8, -0.4], [3.4 * s, 0.7 + up * 2.9, -0.8]], s, { len: 2.25, lum: (s > 0 ? 0.56 : 0.5) * g, a0: 20 + up * 48, a1: -96 + up * 22, feather: { tip: o.tips, tipA: 0.7 } }));
  // 胴：胸の羽は下へ流れる
  const body = form(R, [[[0, 1.15, 0.75, 0.42], [0, 0.5, 0.6, 0.7], [0, -0.2, 0.1, 0.78], [0, -0.7, -0.7, 0.5], [0, -0.9, -1.3, 0.24]], ...[-1, 1].map((s) => [[0.4 * s, -0.4, 0.2, 0.46], [0.5 * s, -0.8 + rc * 0.1, 0.5 + rc * 0.35, 0.33], [0.52 * s, -1.2 + rc * 0.15, 0.5 + rc * 0.8, 0.17]])], { k: 10, th: 10, auto: false, guides: [R.d([0, 1.1, 1.1], [0, -1, 0.1]), R.d([0, 0.3, 1.2], [0, -1, -0.2]), R.d([0, -0.5, 0.8], [0, -1, -0.5]), R.d([0.6, 0.2, 0.4], [0.3, -1, -0.5]), R.d([-0.6, 0.2, 0.4], [-0.3, -1, -0.5]), ...[-1, 1].map((s) => R.d([0.5 * s, -0.8, 0.8], [0, -0.7, 0.7]))] });
  plumage(S, body, C, { size: 19, gain: g, rim });
  both((s) => { const a = [0.52 * s, -1.12 + rc * 0.15, 0.45 + rc * 0.8], b = [0.56 * s, -1.6 + rc * 0.4, 0.5 + rc * 1.25], l = form(R, [[[...a, 0.12], [...b, 0.1]]], { k: 4, bumps: [0.2, 0.45, 0.7, 0.95].map((t) => { const p = a.map((v, j) => lerp(v, b[j], t)); return [V.add(p, [-0.1, 0, 0.1]), V.add(p, [0.1, 0, 0.1]), 0.05, 0.05]; }) }); S.layer((x) => paint(x, l, GOLD, { gain: 0.9 }), { ol: 3 }); foot(S, R, b, o.foot || [s * 14, 26 * rc, 0], 1.0, GOLD, { open: 40, curl: 0.34 }); });
  // 首の長い羽と頭
  const H = R.sub([0, 1.5, 0.98], ...(o.head || [0, -6, 0]), 0.98);
  S.layer((x) => { for (let i = 0; i < 26; i++) { const a = lerp(-200, 20, (i * 7 % 26) / 25) * D2R, c = Math.cos(a), s = Math.sin(a), at = [c * 0.42, s * 0.36 - 0.05, -0.1 - (i % 3) * 0.05]; plume(x, H, at, [c * 0.7, s * 0.6 - 0.75, -0.25], 0.85 + (i % 4) * 0.12, 0.2, C, { lum: (0.52 + 0.1 * (i % 3) - c * 0.06) * g, bend: c * -0.25 }); } }, { ol: 2.6, sh: 0.7 });
  birdHead(S, H, { cols: C, rim, open: o.open ?? 26, eye: o.eye || ['#fff0b0', '#fffbd0', '#ffc21a', '#d06a08'], size: 10, gain: 1.08 * g });
  return { H };
}
