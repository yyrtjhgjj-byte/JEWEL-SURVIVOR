// ペルーダ（la Velue）：大きな牛ほどの卵形の体に、長い緑の毛と、刺されば死ぬ針。頭と尾は蛇、足は陸亀。弱点は尾だけ（1889 年の小冊子の記述どおり）
// コマ 0 ふだん、1 針を逆立てて炎を吐く。丸まって転がる姿は peludaball、切れた尾は peludatail
import { D2R, W, Scene, paint, fur, horn, lock, glow, tone, lerp, clamp, rng, ink, curve, flow, tubes, shade } from './kit.js';
import { Rig, V, form, seam } from './rig.js';
import { scaly } from './parts.js';
import { dragonHead, plates } from './dragon.js';

const FUR = ['#040a02', '#17300a', '#3a6a14', '#86b430', '#e0f294'], RIM = '#d4ff86', LINE = '#071002';
const QL = ['#150c10', '#5c4636', '#d2bf96', '#fff6dc'], TIP = ['#26053c', '#7a1cc4', '#d868ff', '#ffe6ff'];
const SN = ['#0c0602', '#5a3808', '#c08a1c', '#f6cc50', '#fffad0'], ZZ = ['#030101', '#120804', '#2c160a', '#5a3416', '#a06c34'], BL = ['#1c1206', '#6c5024', '#c8a45c', '#f6e2ac', '#fffdf0'], LG = ['#070605', '#2a251a', '#665a3e', '#ae9e70', '#ece0b4'], CL = ['#0e0a08', '#4c4032', '#b0a080', '#fff4d8'];
// 体：だ円の球。o は前からの角度（0 が前、180 が後ろ）、a は上からの角度（90 が体の左＝手前）
const C = [0, 4.35, -0.6], RX = 3.1, RY = 3.2, RZ = 4.0;
const surf = (o, a, k = 1) => { const so = Math.sin(o * D2R), co = Math.cos(o * D2R), sa = Math.sin(a * D2R), ca = Math.cos(a * D2R), e = 1 - 0.13 * co; return { p: [C[0] + RX * e * so * sa * k, C[1] + RY * e * so * ca * k, C[2] + RZ * co * k], n: V.norm([so * sa / RX, so * ca / RY, co / RZ]) }; };
const rig = () => new Rig({ yaw: -54, pitch: 13, k: 50, c: [530, 560], at: [0, 4.0, 0], eye: 21 });
const NECK = [[0, 3.9, 2.9, 1.25], [-0.05, 3.3, 3.9, 1.02], [-0.15, 3.05, 5.0, 0.86], [-0.2, 3.6, 5.9, 0.76], [-0.15, 4.6, 6.1, 0.68], [-0.1, 5.35, 6.4, 0.62], [-0.05, 5.5, 6.9, 0.56]];
const TAIL = [[0, 3.7, -3.6, 1.4], [0.1, 2.3, -5.0, 1.12], [0.6, 1.25, -6.2, 0.95], [1.5, 1.05, -7.2, 0.82], [2.5, 1.9, -7.6, 0.7], [2.9, 3.4, -7.3, 0.58], [2.6, 4.9, -6.9, 0.46], [2.1, 6.0, -6.9, 0.33], [1.8, 6.9, -7.3, 0.2], [1.5, 7.3, -7.9, 0.07]];
const HEAD = [-0.05, 5.3, 7.0];

// 針 1 本：骨の色で、先だけ毒の紫
function quill(x, R, b, d, l, w, lum = 0.12) {
  const at = (k, s = 0) => R.p(...V.add(V.add(b, d, l * k), [0, 1, 0], s)), u = R.u(...b), P = [at(0), at(0.5, 0.03 * l), at(1)], T = [at(0.6, 0.026 * l), at(0.8, 0.018 * l), at(1)];
  horn(x, P, w * u, QL, { lw: 2.6, lum, pow: 0.72, ribs: 7, tipLum: 0.1 });
  horn(x, T, w * u * 0.52, TIP, { lw: 0, line: 'rgba(0,0,0,0)', lum: lum + 0.1, pow: 0.72 });
}
// 針の並び：体の表をらせん状に。手前の低い所と首・脚の付け根は空ける
const quills = (r) => {
  const L = [];
  for (let i = 0; i < 118; i++) { const o = lerp(26, 164, (0.5 + i * 0.7548776) % 1), a = lerp(-112, 112, (0.5 + i * 0.5698403) % 1); if ((o < 50 && Math.abs(a) > 62) || (o > 112 && a > 34)) continue; L.push({ o: o + (r() - 0.5) * 6, a: a + (r() - 0.5) * 6, l: 1.9 + r() * 1.3, w: 0.1 + r() * 0.03 }); }
  return L;
};
// 体の毛の流れ：前から後ろへ、重さで下へ
const flowOf = (R) => { const G = [], vw = R.view(); for (let o = 14; o < 176; o += 13) for (let a = -170; a < 180; a += 14) { const { p, n } = surf(o, a); if (V.dot(n, vw) < -0.05) continue; const g = [0, -0.55, -0.85], t = V.add(g, n, -V.dot(g, n)); G.push(R.d(p, t)); } return flow(G, 2.6); };
const tuft = (x, R, o, a, l, w, lum, sd, up = 0) => { const { p, n } = surf(o, a, 0.99), g = [0, -0.6 + up, -0.8], t = V.norm(V.add(V.add(g, n, -V.dot(g, n)), n, 0.3)), q = R.d(p, t), u = R.u(...p); lock(x, q[0], q[1], q[2] * D2R, l * u * q[3], w * u, (((sd * 37) % 10) / 10 - 0.5) * 0.7, FUR, { lum, seed: sd, wave: 0.8, lw: 1.3, line: LINE, root: 1 }); };

// 陸亀の脚：太い柱と、大きな鱗、低い爪
function leg(S, R, b, g) {
  const f = b[b.length - 1], F = form(R, [b, [[f[0] - 0.42, 0.42, f[2] + 0.5, 0.42], [f[0] + 0.42, 0.42, f[2] + 0.5, 0.42]], [[f[0], 0.5, f[2] - 0.3, 0.8], [f[0], 0.45, f[2] + 0.45, 0.7]]], { k: 8, th: 10, bumps: [...seam([[f[0] - 0.7, 1.8, f[2] + 0.4], [f[0], 1.6, f[2] + 0.9], [f[0] + 0.8, 1.85, f[2] + 0.4]], 0.1, -0.16), ...seam([[f[0] - 0.7, 1.3, f[2] + 0.5], [f[0], 1.1, f[2] + 1.0], [f[0] + 0.8, 1.3, f[2] + 0.5]], 0.1, -0.16)] });
  scaly(S, F, LG, { rim: RIM, size: 14, gain: g, ol: 4 });
  S.layer((x) => { for (const i of [-1.5, -0.5, 0.5, 1.5]) { const px = f[0] + i * 0.36, z = f[2] + (Math.abs(i) < 1 ? 1.0 : 0.86); horn(x, R.l([[px, 0.42, z - 0.12], [px, 0.36, z + 0.2], [px, 0.1, z + 0.4]]), R.u(px, 0.4, z) * 0.17, CL, { lw: 3, lum: g < 0.8 ? 0 : 0.14, pow: 0.6 }); } }, { ol: 1.5, sh: 0.4 });
}
// 蛇の皮：背に黒い菱形の並び（鎖蛇）。l は骨、ref は背の向き
const viper = (R, l, ref) => { const c = curve(l, 12).map((q, i, A) => { const ax = V.norm(V.sub(A[Math.min(A.length - 1, i + 1)], A[Math.max(0, i - 1)])), e = V.norm(V.add(ref, ax, -V.dot(ref, ax))); return [...R.p(...V.add(q.slice(0, 3), e, q[3] * 0.55)).slice(0, 2), R.u(...q.slice(0, 3)) * q[3]]; }); let L = 0; const s = c.map((q, i) => (i ? (L += Math.hypot(q[0] - c[i - 1][0], q[1] - c[i - 1][1]) / (q[2] || 1)) : 0)); return (X, Y) => { let b = 1e9, k = 0; for (let i = 0; i < c.length; i++) { const d = (c[i][0] - X) ** 2 + (c[i][1] - Y) ** 2; if (d < b) { b = d; k = i; } } const w = c[k][2] || 1, d = Math.sqrt(b) / w, z = Math.abs(((s[k] / 1.05) % 1) - 0.5) * 2; return d < 0.18 + 0.5 * z ? ZZ : SN; }; };
const snake = (S, R, l, ref, belly, o = {}) => scaly(S, form(R, [l], { k: 8, th: 9, ...o.form }), viper(R, l, ref), { rim: '#ffe6a0', size: o.size || 8.6, gain: o.gain || 1, ol: 3.8, over: (x, f) => plates(x, R, f, l, belly, o.a || 40, o.n || 24, BL, { gain: 0.86, rim: '#ffe6a0' }) });

export function peluda(f = 0) {
  const S = new Scene(), R = rig(), r = rng(12), vw = R.view(), up = f ? 1 : 0;
  glow(S.x, 520, 500, 460, '#6aa81c', 0.3);
  // ---- 尾：体の後ろから回って、手前で鎌首のように立つ（ここだけが弱点なので、いちばん目立つ色）
  snake(S, R, TAIL, [0.3, 0.9, -0.4], [0.1, -1, 0.2], { gain: 1.04, n: 40, size: 8.2 });
  // ---- 奥の脚
  leg(S, R, [[-1.6, 3.0, -2.4, 1.1], [-1.95, 1.7, -2.5, 0.96], [-2.0, 0.78, -2.3, 0.94]], 0.6);
  leg(S, R, [[-1.6, 3.0, 1.4, 1.08], [-1.95, 1.7, 1.9, 0.95], [-2.0, 0.78, 2.1, 0.92]], 0.66);
  // ---- 体の向こう側の針
  const Q = quills(r).map((q) => { const s = surf(q.o, q.a, 0.96), d = V.norm(V.add(V.add([0, 0, 0], s.n, up ? 1 : 0.8), [0, up ? 0.2 : 0.12, up ? -0.05 : -0.62], 1)); return { ...q, ...s, d, l: q.l * (up ? 1.38 : 1), f: V.dot(s.n, vw), z: R.p(...s.p)[3] }; }).filter((q) => { const e = R.p(...V.add(q.p, q.d, q.l)); return !(e[0] > 752 && e[1] > 340); });
  S.layer((x) => { for (const q of Q.filter((e) => e.f <= 0.12).sort((a, b) => a.z - b.z)) quill(x, R, q.p, q.d, q.l * 1.1, q.w, 0.04); }, { ol: 2.4, sh: 0 });
  S.layer((x) => { for (let i = 0; i < 90; i++) { const o = 20 + ((i * 0.7548776) % 1) * 148, a = -118 + ((i * 0.5698403) % 1) * 130; const { n } = surf(o, a); if (V.dot(n, vw) > 0.2) continue; tuft(x, R, o, a, 1.6, 0.3, 0.34, i, 0.35); } }, { ol: 2.4, sh: 0, line: LINE });
  // ---- 手前の脚（上は毛に隠れる）
  leg(S, R, [[1.7, 3.0, -2.5, 1.24], [2.3, 1.75, -2.5, 1.08], [2.4, 0.8, -2.2, 1.05]], 0.98);
  leg(S, R, [[1.7, 3.0, 1.2, 1.24], [2.35, 1.75, 1.6, 1.08], [2.45, 0.8, 1.9, 1.05]], 1.04);
  // ---- 体
  const body = form(R, [[[0, 4.2, 2.1, 1.6], [0, 4.3, 1.1, 2.4], [0, 4.35, -0.4, 3.12], [0, 4.35, -1.9, 3.0], [0, 4.2, -3.1, 2.1]]], { k: 14, th: 20 }), dir = flowOf(R);
  S.layer((x) => { paint(x, body, FUR, { gain: 0.6, rim: RIM }); fur(x, body, { dir, len: 40, w: 5.4, gap: 6.4, jit: 0.13, gain: 0.95, cols: () => FUR, rim: RIM, rimA: 0.45, mess: 0.4, seed: 7 }); }, { ol: 4, line: LINE });
  // ---- 毛の房と針を、後ろ（流れの先）から前へ重ねる。針の根もとは、前の房が隠す
  const T = []; for (let i = 0; i < 560; i++) { const o = 16 + ((i * 0.6180339) % 1) * 156, a = -125 + ((i * 0.7548776) % 1) * 262, s = surf(o, a), v = V.dot(s.n, vw); if (v < 0.02) continue; T.push({ k: 't', o, a, y: s.p[2] + (s.n[1] < 0 ? s.n[1] * 1.2 : 0), v, i, n: s.n }); }
  for (const q of Q) if (q.f > 0.12) T.push({ k: 'q', y: q.p[2] - 0.12 + (q.n[1] < 0 ? q.n[1] * 1.2 : 0), ...q });
  T.sort((a, b) => a.y - b.y);
  const light = (n) => clamp(0.5 + 0.34 * n[1] - 0.2 * n[0] * 0.4 + 0.12 * n[2]);
  for (let i = 0; i < T.length; i += 18) S.layer((x) => { for (const e of T.slice(i, i + 18)) { if (e.k === 'q') quill(x, R, e.p, e.d, e.l, e.w, 0.08 + 0.12 * Math.max(0, e.n[1])); else tuft(x, R, e.o, e.a, (e.a > 88 || e.a < -88 ? 1.9 : 1.55) + ((e.i * 7) % 5) * 0.1, 0.25, light(e.n) * (0.86 + ((e.i * 13) % 7) * 0.05), e.i, up * 0.3); } }, { ol: 0.8, sh: 0.5, shB: 5, shX: 3, shY: 5, line: LINE });
  // ---- 首と頭：毛の中から蛇の首が出る
  snake(S, R, NECK, [0, 0.7, -0.9], [0, -0.35, 1], { n: 26, a: 44, form: { bumps: [0.62, -0.62].flatMap((k) => seam(NECK.map((q) => V.add(q.slice(0, 3), [k * q[3], 0.2 * q[3], q[3] * 0.4])), 0.07, -0.1)) } });
  // 襟の毛：首の付け根を何段も巻いて、首の先の方へ流れる（先の段から描いて、付け根の段を上に重ねる）
  { const c = curve(NECK, 12); S.layer((x) => { for (const [t, w, l, dp = 0] of [[0.15, 1.02, 1.0], [0.1, 1.06, 1.25], [0.05, 1.1, 1.5], [0.012, 1.14, 1.8], [0.012, 1.02, 1.9, 0.6], [0.012, 0.78, 2.0, 1.0], [0.012, 0.44, 2.1, 1.25]]) { const i = Math.max(1, Math.round(t * (c.length - 1))), q0 = c[i], ax = V.norm(V.sub(c[i + 1], c[i - 1])), q = [...V.add(q0.slice(0, 3), ax, -dp * q0[3]), q0[3]], e = V.norm(V.add([0, 1, 0], ax, -ax[1])), v = V.cross(ax, e);
    for (let k = 0; k < 40; k++) { const a = (k / 40) * 6.283 + t * 9, n = V.add(V.add([0, 0, 0], e, Math.cos(a)), v, Math.sin(a)); if (V.dot(n, vw) < (dp ? -0.5 : -0.15)) continue; const p = V.add(q.slice(0, 3), n, q[3] * w), d = R.d(p, V.add(V.add(ax, n, 0.24), [0, -0.3, 0])), u = R.u(...p); lock(x, d[0], d[1], d[2] * D2R, l * (0.85 + ((k * 7) % 5) * 0.09) * u * Math.max(0.6, d[3]), 0.3 * u, ((k * 37) % 10) / 14 - 0.35, FUR, { lum: 0.36 + 0.3 * Math.max(0, n[1]), seed: k + 500, wave: 0.7, lw: 1.3, line: LINE }); } } }, { ol: 2.2, sh: 0.6, shB: 8, line: LINE }); }
  const H = R.sub(HEAD, -2, f ? 4 : -10, -4, 1.02), breath = f ? ['#fffbe0', '#ffb84a', '#c23a08', '#1c0602'] : ['#f6ffe0', '#a8e83c', '#2f5a08', '#0a1002'];
  const { u } = dragonHead(S, H, { cols: SN.map((_, i) => tone(SN, Math.min(1, i * 0.25 + (i ? 0.03 : 0)))), under: BL, horns: QL, eye: ['#fffff0', '#ff5a3a', '#a80812'], jaw: f ? 44 : 30, rim: '#ffe6a0', breath, glow: f ? 0.6 : 0.4, size: 6.6, finned: 1 });
  // 二またの舌
  { const a = H.p(0, -0.42, 1.3), b = H.p(0, -0.78, 2.05), c = H.p(0, -0.62, 2.6), d = H.p(0, -0.22, 2.9), e = H.p(0, -0.86, 3.05); S.layer((x) => { for (const t of [d, e]) ink(x, [a, b, c, t].map((q) => q.slice(0, 2)), u * 0.13, '#c81838', 0.9, 0.05); }, { ol: 1.8, sh: 0 }); }
  if (f) { const m = H.p(0, -0.45, 1.5); glow(S.x, m[0], m[1], u * 1.7, '#ff8a20', 0.6); glow(S.x, m[0], m[1], u * 0.7, '#fff0b0', 0.6); }
  return S.finish({ fit: false, edge: '#e2ffa8', edgeA: 0.75, glow: [[520, 500, 470, '#4f8a14', 0.34], ...(f ? [[H.p(0, 0, 3)[0], H.p(0, 0, 3)[1], 170, '#ff7a20', 0.4]] : [])] });
}
// 丸まって転がる姿：毛と針の玉。前の面に、巻き込んだ尾が 1 本渡る
export function peludaball() {
  const S = new Scene(), r = rng(8), R = 262, c = [500, 500], at = (a, b) => { const z = Math.sin(b), k = Math.cos(b); return [c[0] + Math.cos(a) * R * k, c[1] + Math.sin(a) * R * k, z]; };
  glow(S.x, 500, 500, 440, '#6aa81c', 0.4);
  const Q = Array.from({ length: 150 }, (_, i) => { const b = Math.asin(clamp((0.5 + i * 0.7548776) % 1 * 1.1 - 0.1, -0.1, 0.98)), a = ((0.5 + i * 0.5698403) % 1) * 6.283, [x, y, z] = at(a, b); return { a, b, x, y, z, l: 150 + r() * 80, w: 11 + r() * 3 }; });
  // 針は外へ向かって放射状。真ん中に近いほど、こちらへ向くので短く見える
  const put = (x, q, lum) => { const k = Math.cos(q.b) * 0.92 + 0.08, a = q.a + 0.22, p = (t) => [q.x + Math.cos(a) * q.l * k * t, q.y + Math.sin(a) * q.l * k * t]; horn(x, [p(-0.1), p(0.5), p(1)], q.w, QL, { lw: 2.6, lum, pow: 0.72, ribs: 6 }); horn(x, [p(0.6), p(0.8), p(1)], q.w * 0.52, TIP, { lw: 0, line: 'rgba(0,0,0,0)', lum: lum + 0.1, pow: 0.72 }); };
  S.layer((x) => { for (const q of Q.filter((e) => e.z < 0.12)) put(x, q, 0.06); }, { ol: 2.6, sh: 0 });
  const body = shade(tubes([[[500, 500, R, 600], [501, 501, R, 600]]], 10), { ao: 28, soft: 2.2 }), dir = (X, Y) => { const a = Math.atan2(Y - 500, X - 500); return [a + 1.25, 1]; };
  S.layer((x) => { paint(x, body, FUR, { gain: 0.6, rim: RIM }); fur(x, body, { dir, len: 40, w: 5.4, gap: 6.4, jit: 0.13, gain: 0.95, cols: () => FUR, rim: RIM, rimA: 0.45, mess: 0.4, seed: 7 }); }, { ol: 4, line: LINE });
  // 外の房から内の房へ：渦を巻くように重ねる
  const T = []; for (let i = 0; i < 300; i++) { const b = Math.asin((0.5 + i * 0.7548776) % 1), a = ((0.5 + i * 0.5698403) % 1) * 6.283, [x, y, z] = at(a, b); T.push({ k: 't', a, b, x, y, z, i }); }
  for (const q of Q) if (q.z >= 0.12 && q.z < 0.9) T.push({ k: 'q', ...q });
  T.sort((a, b) => a.z - b.z);
  for (let i = 0; i < T.length; i += 18) S.layer((x) => { for (const e of T.slice(i, i + 18)) { const lum = clamp(0.42 - 0.2 * (e.y - 500) / R - 0.12 * (e.x - 500) / R + 0.12 * e.z); if (e.k === 'q') put(x, e, 0.1); else lock(x, e.x, e.y, e.a + 1.2, 92 * (0.5 + 0.5 * Math.cos(e.b)) + ((e.i * 7) % 5) * 6, 15, 0.7, FUR, { lum: lum * (0.86 + ((e.i * 13) % 7) * 0.05), seed: e.i, wave: 0.6, lw: 1.3, line: LINE, root: 1 }); } }, { ol: 0.8, sh: 0.5, shB: 5, shX: 3, shY: 5, line: LINE });
  // 巻き込んだ尾
  { const P = new Rig({ yaw: 0, pitch: 0, k: 100, c: [500, 500], at: [0, 0, 0], eye: 30 }), l = [[-2.45, 0.9, 1.0, 0.2], [-1.7, -0.25, 2.1, 0.36], [-0.7, -0.75, 2.6, 0.44], [0.5, -0.55, 2.65, 0.4], [1.35, 0.2, 2.35, 0.3], [1.65, 1.1, 1.95, 0.19], [1.45, 1.8, 1.7, 0.07]]; snake(S, P, l, [0, 1, 0.3], [0, -1, 0.3], { n: 26, size: 8.2 }); }
  return S.finish({ fit: 968, edge: '#e2ffa8', edgeA: 0.75, glow: [[500, 500, 470, '#4f8a14', 0.3]] });
}
// 切れた尾：切り口は骨の芯
export function peludatail() {
  const S = new Scene(), R = rig(), l = curve(TAIL, 10).slice(22), q = l[0], ax = V.norm(V.sub(l[0], l[2])), p = R.p(...q), w = p[2];
  snake(S, R, l, [0.3, 0.9, -0.4], [0.1, -1, 0.2], { gain: 1.04, n: 32, size: 8.2 });
  const e = R.p(...V.add(q.slice(0, 3), ax, 0.4)), an = Math.atan2(e[1] - p[1], e[0] - p[0]), c = [p[0] + Math.cos(an) * w * 0.5, p[1] + Math.sin(an) * w * 0.5], z = rng(9);
  S.layer((x) => { x.save(); x.translate(...c); x.rotate(an); x.beginPath(); for (let k = 0; k <= 22; k++) { const a = k / 22 * 6.283, d = 1 + (k % 2 ? 0.12 : -0.05) + z() * 0.05; x.lineTo(Math.cos(a) * w * 0.5 * d, Math.sin(a) * w * 0.98 * d); } x.closePath(); const g = x.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, '#ffe0f0'); g.addColorStop(0.4, '#d04a7a'); g.addColorStop(0.8, '#5a0c30'); g.addColorStop(1, '#160408'); x.fillStyle = g; x.fill(); x.beginPath(); x.ellipse(0, 0, w * 0.16, w * 0.3, 0, 0, 7); x.fillStyle = '#f4ecd8'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#2a1a14'; x.stroke(); x.restore(); }, { ol: 3, sh: 0 });
  return S.finish({ edge: '#fff0b0', edgeA: 0.75, glow: [[500, 500, 330, '#c08a1c', 0.28]] });
}
// 書き出した絵の上の位置（幅を 1 とした値）：口・尾の真ん中・尾の先。js/peluda.js に写す
export const peludaSpots = () => { const R = rig(), at = (q) => { const p = R.p(...q); return [+(p[0] / W).toFixed(3), +(p[1] / W).toFixed(3)]; }; return { mouth: at([-0.05, 6.1, 8.5]), body: at(C), tail: at(TAIL[5]), tip: at(TAIL[7]), root: at(TAIL[2]) }; };
