// ペリカン：巣の上で首を深く曲げ、くちばしで自分の胸を裂く。落ちる血を三羽の雛が待つ
import { D2R, Scene, paint, path, glow, ink, css, tone, rng, lerp, mix, clamp, fbm, curve, maskOf, solid, shade } from './kit.js';
import { Rig, V, form, seam } from './rig.js';
import { plume, plumage, birdHead } from './bird.js';
import { use, wing } from './cat.js';
import { eyes } from './parts.js';

const C = ['#10122a', '#56608e', '#b0bcdc', '#f0f3fc', '#ffffff'], CK = ['#141224', '#5e5a7a', '#a8a4c0', '#e6e4f0', '#ffffff'], BL = ['#2c0c02', '#a8480c', '#f29a34', '#ffd488', '#fffbe4'], PO = ['#300806', '#a83018', '#ee7a3c', '#ffbc80', '#fff0dc'], RD = ['#24000a', '#8a0420', '#e0203c', '#ff7a80', '#ffe4e0'], TW = ['#0c0604', '#3e2614', '#7e542c', '#c4945a', '#ffe8bc'], RIM = '#ffc0cc';
export function pelican() {
  const S = new Scene(), r = rng(41), R = new Rig({ yaw: -56, pitch: 10, k: 82, c: [430, 520], at: [0, 1.7, 0], eye: 19 });
  use({ F: C, WH: C, ST: C, WG: C, EY: ['#fff', '#fff', '#fff'], GEM: null, NS: C });
  glow(S.x, 480, 420, 460, '#ff8aa0', 0.3);
  // 小枝 1 本
  const twig = (x, p, q, w, l) => { const m = [(p[0] + q[0]) / 2 + (r() - 0.5) * 16, (p[1] + q[1]) / 2 + (r() - 0.5) * 10], P = [p, m, q]; ink(x, P, w + 3.4, css(TW[0]), 0.5, 0.3); ink(x, P, w, css(tone(TW, l)), 0.5, 0.3); ink(x, P.map((v) => [v[0] - 0.6, v[1] - w * 0.24]), w * 0.34, css(tone(TW, l + 0.28)), 0.4, 0.2); };
  const nest = (a0, a1, n, y0, y1, k0, k1, g, out = 0.3) => S.layer((x) => { const L = Array.from({ length: n }, () => { const t = r(), a = lerp(a0, a1, r()) * D2R, k = lerp(k0, k1, t) + (r() - 0.5) * 0.16, y = lerp(y0, y1, t) + (r() - 0.5) * 0.12, d = (0.16 + r() * 0.2) * (r() < 0.5 ? 1 : -1), at = (b, e, f) => R.p(Math.sin(b) * k * f, y + e, 0.35 + Math.cos(b) * k * f); return [at(a - d, (r() - 0.5) * 0.24, 1 + r() * out * 0.3), at(a + d, (r() - 0.5) * 0.3, 1 + r() * out * 0.4), t]; }).sort((p, q) => p[2] - q[2]); for (const [p, q, t] of L) twig(x, p, q, 6 + r() * 6, g * (0.24 + t * 0.34 + r() * 0.12)); }, { ol: 2.6 });
  // ---- 巣の奥
  nest(150, 320, 120, -1.3, 0.0, 1.9, 2.75, 0.66);
  // ---- 尾と、白鳥のように後ろへ持ち上げた翼（手前の翼は胴のあとに描く）
  S.layer((x) => { for (const i of [-3, 3, -2, 2, -1, 1, 0]) plume(x, R, [i * 0.12, 0.7, -1.7], [i * 0.17, 0.12, -1], 1.5 - Math.abs(i) * 0.08, 0.44, C, { lum: 0.5 + (i % 2 ? 0.05 : 0), bend: i * 0.04 }); }, { ol: 3 });
  const dark = { tip: '#141834', tipA: 0.9 };
  wing(S, R.sub([0, 0, 0], 74, 0, 0), [[-0.1, 1.5, -0.75], [0.7, 2.8, -1.15], [1.8, 3.5, -1.2], [3.3, 3.55, -1.1]], 1, { len: 2.0, lum: 0.42, a0: 12, a1: -84, feather: dark });
  const near = () => wing(S, R.sub([0, 0, 0], 56, 0, 0), [[0.0, 1.45, 0.85], [0.95, 2.5, 1.15], [2.15, 2.95, 1.1], [3.75, 2.65, 0.8]], 1, { len: 2.35, lum: 0.6, a0: -8, a1: -92, feather: dark });
  // ---- 胴と首：後ろへ引いて前へ折れる
  const body = [[0, 0.62, -1.7, 0.34], [0, 0.55, -0.9, 0.76], [0, 0.7, 0.1, 0.96], [0, 1.25, 0.85, 0.8], [0, 1.85, 0.95, 0.52]], neck = [[0, 1.85, 0.95, 0.5], [0, 2.55, 0.62, 0.35], [0, 3.25, 0.16, 0.3], [0, 3.95, 0.16, 0.3], [0, 4.4, 0.62, 0.32], [0, 4.4, 1.05, 0.34]];
  const wound = [0.06, 1.72, 1.55], wp = R.p(...wound), blush = (X, Y) => { const d = Math.hypot(X - wp[0], (Y - wp[1] - 30) * 0.7) / R.u(...wound), k = clamp((0.62 - d) * 1.6 + (fbm(X * 0.05, Y * 0.05) - 0.5)); return k > 0.02 ? C.map((c, i) => mix(c, RD[i], k)) : C; };
  plumage(S, form(R, [body, neck], { k: 14, th: 11, auto: false, guides: [R.d([0, 4.2, 0.5], [0, -0.6, -1]), R.d([0, 3.4, 0.2], [0, -1, -0.1]), R.d([0.2, 2.6, 0.7], [0, -1, 0.3]), R.d([0, 1.7, 1.5], [0, -1, 0]), R.d([0.7, 1.2, 0.6], [0.1, -0.8, -0.7]), R.d([0.8, 0.8, -0.3], [0, -0.4, -1]), R.d([0, 0.8, -1.4], [0, 0, -1]), R.d([-0.5, 1.2, 1.1], [0, -1, -0.2])], bumps: seam([[0.72, 1.6, 0.9], [0.9, 1.0, 0.3], [0.7, 0.4, -0.7]], 0.09, -0.12) }), blush, { size: 18, gain: 1.06, rim: RIM });
  near();
  // ---- 頭
  const H = R.sub([0, 4.42, 1.18], 0, -79, 0, 0.94), u = H.u(0, 0, 0.6);
  // 後ろ頭の冠羽（風になびく）
  S.layer((x) => { for (const [a, l, v, y] of [[-0.12, 1.0, -0.3, 0.4], [0.12, 1.1, 0.26, 0.3], [-0.05, 1.25, -0.1, 0.62], [0.06, 1.35, 0.12, 0.56], [0, 1.5, 0, 0.84]]) plume(x, H, [a, 0.24, -0.2], [v, y, -1], l, 0.16, C, { lum: 0.62, bend: 0.4 + v * 0.4, lw: 2.2 }); }, { ol: 2.4 });
  // 下のくちばしの袋
  { const f = form(H, [[[0, -0.16, 0.2, 0.22], [0, -0.34, 0.72, 0.29], [0, -0.32, 1.3, 0.24], [0, -0.18, 1.95, 0.13], [0, -0.09, 2.5, 0.06]]], { k: 8, bumps: [...[-0.1, 0.06, 0.2].flatMap((v) => seam([[v, -0.3, 0.3], [v * 1.3, -0.5, 0.9], [v * 0.7, -0.36, 1.7]], 0.04, -0.07))] }); S.layer((x) => paint(x, f, PO, { gain: 0.94, rim: RIM, tex: (X, Y) => (fbm(X * 0.07, Y * 0.07) - 0.5) * 0.2 }), { ol: 3.4 }); }
  const eye = (s) => eyes(S, H, [{ p: [0.27 * s, 0.1, 0.12], r: 0.105, look: [-0.2, 0.3], cols: ['#fff4d0', '#ffe08a', '#d8901c', '#3a1402'], iris: 0.84, pupil: 0.5, frown: 0.2 }], (x, f) => paint(x, f, PO, { gain: 1.05 }), { lid: 1.4, glow: 0, ol: 2 });
  eye(-1);
  plumage(S, form(H, [[[0, 0.02, -0.22, 0.35], [0, 0.04, 0.08, 0.3], [0, 0.03, 0.34, 0.2]]], { k: 8, auto: false, guides: [H.d([0, 0.3, 0], [0, 0.3, -1]), H.d([0.3, 0, 0], [0.2, 0, -1])] }), C, { size: 9, gain: 1.12, rim: RIM });
  { const f = form(H, [[[0, 0.06, 0.24, 0.18], [0, 0.08, 0.8, 0.145], [0, 0.03, 1.6, 0.15], [0, 0.0, 2.35, 0.15], [0, -0.06, 2.62, 0.1], [0, -0.17, 2.74, 0.04]]], { k: 5, bumps: [...seam([[0, 0.24, 0.3], [0, 0.22, 1.2], [0, 0.17, 2.4]], 0.045, 0.07), ...both((s) => seam([[0.1 * s, 0.1, 0.4], [0.11 * s, 0.08, 1.4], [0.11 * s, 0.04, 2.4]], 0.03, -0.05))] }); S.layer((x) => { paint(x, f, BL, { gain: 1.08, rim: RIM }); const t = H.p(0, -0.05, 2.7), g = x.createRadialGradient(t[0], t[1], 0, t[0], t[1], u * 0.62); g.addColorStop(0, css(RD[2])); g.addColorStop(0.4, css(RD[2], 0.75)); g.addColorStop(1, css(RD[2], 0)); x.save(); x.globalCompositeOperation = 'source-atop'; x.fillStyle = g; x.fillRect(0, 0, 1000, 1000); x.restore(); }, { ol: 3.4 }); }
  eye(1);
  // ---- 傷と、落ちる血
  glow(S.x, wp[0], wp[1], R.u(...wound) * 1.2, '#ff2a4a', 0.5);
  { const w = R.u(...wound), X = wp[0], Y = wp[1] + w * 0.04, run = (l, q, o) => [[X + o * w, Y, 0.5 * q * w], [X + (o + 0.04) * w, Y + l * 0.35 * w, 0.42 * q * w], [X + (o - 0.02) * w, Y + l * 0.72 * w, 0.4 * q * w], [X + o * w, Y + l * w, 0.62 * q * w]], m = maskOf((x) => { x.fillStyle = '#fff'; path(x, [[X - w * 0.17, Y - w * 0.06, 1], [X + w * 0.02, Y - w * 0.16], [X + w * 0.24, Y - w * 0.02, 1], [X + w * 0.1, Y + w * 0.2], [X - w * 0.08, Y + w * 0.16]]); x.fill(); for (const [l, q, o] of [[0.8, 0.17, 0.05], [0.44, 0.13, 0.16], [0.32, 0.12, -0.08]]) { const c = curve(run(l, q, o), 8); for (const p of c) { x.beginPath(); x.arc(p[0], p[1], p[2], 0, 7); x.fill(); } } }), f = shade(solid(m, 5)); S.layer((x) => paint(x, f, RD, { gain: 1.1 }), { ol: 2.2, sh: 0.5, shB: 5 }); }
  // ---- 雛：くちばしを上へ開ける
  const chick = (at, yaw, k, op) => {
    const Q = R.sub(at, yaw, 0, 0, k); plumage(S, form(Q, [[[0, -0.7, -0.4, 0.62], [0, 0.0, -0.1, 0.6], [0, 0.6, 0.1, 0.34], [0, 1.05, 0.24, 0.3]]], { k: 10, auto: false, guides: [Q.d([0, 0.5, 0.4], [0, -1, -0.2]), Q.d([0.5, 0, 0], [0.4, -1, -0.3])] }), CK, { size: 10, gain: 1.0, rim: RIM });
    const h = Q.sub([0, 1.3, 0.36], 0, 48, 0, 0.92);
    S.layer((x) => { for (let i = 0; i < 9; i++) plume(x, h, [(i - 4) * 0.08, 0.42, -0.2 - (i % 2) * 0.1], [(i - 4) * 0.2, 1, -0.7], 0.36 + (i % 3) * 0.08, 0.09, CK, { lum: 0.66, lw: 1.6 }); }, { ol: 1.8, sh: 0.4 });
    birdHead(S, h, { cols: CK, beak: BL, open: op, long: 1.05, hook: 0.3, eye: ['#fff', '#3a2a4a', '#181024', '#0a0410'], glow: 0, brow: 0, size: 7, gain: 1.1, rim: RIM }); };
  chick([-0.9, 0.3, 2.5], 122, 0.52, 38); chick([1.55, 0.3, 1.1], -10, 0.54, 38); chick([0.95, -0.35, 2.15], 8, 0.56, 42);
  S.layer((x) => { for (const [a, b, c, q] of [[0.12, 0.72, 1.6, 0.075]]) { const p = R.p(a, b, c), w = R.u(a, b, c) * q; path(x, [[p[0], p[1] - w * 2.4, 1], [p[0] + w, p[1]], [p[0], p[1] + w], [p[0] - w, p[1]]]); const g = x.createRadialGradient(p[0] - w * 0.3, p[1] - w * 0.2, 0, p[0], p[1], w * 1.4); g.addColorStop(0, css(RD[4])); g.addColorStop(0.4, css(RD[2])); g.addColorStop(1, css(RD[1])); x.fillStyle = g; x.fill(); } }, { ol: 2, sh: 0 });
  // ---- 巣の手前
  nest(-66, 178, 170, -1.6, -0.5, 1.5, 2.4, 0.8); nest(-64, 176, 280, -1.45, -0.08, 2.0, 2.8, 1);
  S.layer((x) => { for (let i = 0; i < 16; i++) { const a = lerp(-50, 160, r()) * D2R, k = 2.7, p = R.p(Math.sin(a) * k, -0.5 - r() * 0.7, 0.35 + Math.cos(a) * k), q = R.p(Math.sin(a + 0.1) * (k + 0.6 + r() * 0.5), -0.5 - r() * 0.9, 0.35 + Math.cos(a + 0.1) * (k + 0.6)); twig(x, p, q, 5 + r() * 3, 0.45 + r() * 0.2); } }, { ol: 2.2 });
  S.layer((x) => { for (const [a, b, k] of [[-34, 0.1, 0.9], [66, 0.05, 0.8], [128, 0.1, 0.8]]) { const A = a * D2R; plume(x, R, [Math.sin(A) * 2.5, b, 0.35 + Math.cos(A) * 2.5], [Math.sin(A + 0.8), 0.2, Math.cos(A + 0.8)], k, 0.24, C, { lum: 0.6, bend: 0.4 }); } }, { ol: 2.2 });
  return S.finish({ edge: '#ffd0d8', edgeA: 0.68, glow: [[490, 460, 480, '#a83a5a', 0.34]] });
}
const both = (f) => [-1, 1].flatMap(f);
