// 不死鳥：炎を引いてまっすぐ昇る赤い鳥。翼を高く振り上げ、長い尾羽が炎へ溶けて渦を巻く
import { D2R, Scene, feather, paint, glow, css, tone, rng, lerp, mix, lock, fbm, clamp, curve, GOLD } from './kit.js';
import { Rig, V, form } from './rig.js';
import { plume, plumage, foot, birdHead } from './bird.js';
import { use, wing } from './cat.js';

const C = ['#1c0206', '#840c12', '#e0301a', '#ff8a3a', '#fff0b0'], Y = ['#3a0c02', '#c0480a', '#ffa01c', '#ffdc5a', '#fffde0'], FIRE = ['#3a0602', '#b42a04', '#ff7a10', '#ffcc3a', '#fffce0'], RIM = '#ffd06a';
export function phoenix() {
  const S = new Scene(), r = rng(53), R = new Rig({ yaw: -34, pitch: 4, k: 58, c: [455, 425], at: [0, 1.0, 0], eye: 18 });
  use({ F: C, WH: Y, ST: C, WG: C, EY: ['#fff', '#fff', '#fff'], GEM: null, NS: C });
  glow(S.x, 500, 430, 470, '#ff8a2a', 0.42);
  const flame = (x, p, a, l, w, b, lum, sd) => lock(x, p[0], p[1], a * D2R, l, w, b, FIRE, { lum, seed: sd, wave: 1.4, lw: 2, line: '#5a0e02' });
  // ---- 翼。羽先から炎が立つ：炎 → 羽の順
  const W1 = [[-0.45, 1.0, 0.2], [-1.4, 2.0, 0.1], [-2.0, 3.35, 0.2], [-2.9, 4.95, 0.0]], W2 = [[0.5, 1.0, 0.0], [1.75, 1.75, -0.4], [2.75, 3.0, -0.4], [4.0, 4.5, -0.8]];
  const burn = (Q, w, d, a0, a1, L, n, g) => S.layer((x) => { const c = curve(w, 10); for (let i = 0; i < n; i++) { const k = i / (n - 1), q = c[Math.round((1 - k * 0.86) * (c.length - 1))], a = lerp(a0, a1, k) * D2R, v = [d * Math.cos(a), Math.sin(a), -0.3], l = L * lerp(1.0, 0.6, k), e = Q.d(V.add(q, v, l * 0.72), v); flame(x, [e[0], e[1]], e[2] + (r() - 0.5) * 16, Q.u(...q) * (0.9 + r() * 0.7), Q.u(...q) * 0.42, 0.6 * (r() - 0.5) - d * 0.3, g + r() * 0.1, i + 11); } }, { ol: 2, line: '#4a0a02' });
  const Qa = R.sub([0, 0, 0], 14, 0, 0), Qb = R.sub([0, 0, 0], 16, 0, 0), tip = { tip: '#ffe470', tipA: 0.9 };
  burn(Qa, W1, -1, 88, -62, 2.4, 20, 0.44); wing(S, Qa, W1, -1, { len: 2.3, lum: 0.48, a0: 88, a1: -66, feather: tip });
  burn(Qb, W2, 1, 66, -66, 2.8, 24, 0.5); wing(S, Qb, W2, 1, { len: 2.7, lum: 0.62, a0: 66, a1: -72, feather: tip });
  // ---- 尾羽：長くうねって、先は炎になる
  const tb = R.p(0, -1.2, -0.5), tails = [[122, 270, 24, 1.5, 0.42], [50, 300, 24, -1.7, 0.42], [112, 330, 26, 1.0, 0.48], [62, 370, 26, -1.35, 0.5], [100, 330, 27, 0.45, 0.55], [74, 390, 28, -0.95, 0.58], [88, 345, 29, -0.3, 0.64]];
  S.layer((x) => { for (const [a, l, w, b, q] of tails) for (const d of [-9, 8]) lock(x, tb[0], tb[1], (a + d) * D2R, l * 1.02, w * 1.7, b, FIRE, { lum: q * 0.85, seed: a + d, wave: 0.9, lw: 2, line: '#5a0e02' }); }, { ol: 2.2, line: '#3a0802' });
  // 飾り羽：軸の細い長い羽と、先の目玉模様の炎
  for (const [a, l, w, b, q] of tails) S.layer((x) => { feather(x, tb[0], tb[1], a * D2R, l, w * 1.25, C, { bend: b, lum: q, tip: '#ffe470', tipA: 0.95, lw: 2.4 }); let X = tb[0], Z = tb[1]; for (let i = 0; i < 16; i++) { const an = a * D2R + b * i / 16; X += Math.cos(an) * l / 16 * 0.93; Z += Math.sin(an) * l / 16 * 0.93; } const e = a * D2R + b; for (let i = 0; i < 7; i++) lock(x, X, Z, e + (i - 3) * 0.42, w * (2.3 - Math.abs(i - 3) * 0.3), w * 1.0, (i - 3) * 0.1, FIRE, { lum: 0.62, seed: i + a, lw: 1.6, line: '#5a0e02' }); for (const [k, col] of [[0.8, C[1]], [0.64, Y[3]], [0.44, C[2]], [0.24, '#fffbe0']]) { x.beginPath(); x.ellipse(X, Z, w * k * 1.15, w * k * 0.86, e, 0, 7); x.fillStyle = css(col); x.fill(); } }, { ol: 2.6, sh: 0.5 });
  // ---- 脚：体に引き寄せる
  const leg = (s, g) => { const a = [0.34 * s, -0.55, 0.35], b = [0.4 * s, -1.05, 0.95], m = form(R, [[[...a, 0.36], [...V.add(a, V.sub(b, a), 0.55), 0.22], [...b, 0.13]]], { k: 5, auto: false, guides: [R.d(a, V.sub(b, a))] }); plumage(S, m, C, { size: 12, gain: g, rim: RIM }); const f = [0.42 * s, -1.6, 0.8], q = form(R, [[[...b, 0.115], [...f, 0.1]]], { k: 4 }); S.layer((x) => paint(x, q, GOLD, { gain: g }), { ol: 3 }); foot(S, R, f, [s * 12, -52, 0], 0.86, GOLD, { open: 26, curl: 0.5, gain: g }); };
  leg(-1, 0.8);
  // ---- 胴と首：胸は金、背は赤
  const chest = R.p(-0.1, 0.7, 0.9), uu = R.u(0, 0.7, 0.9), hue = (X, Z) => { const k = clamp(1.15 - Math.hypot((X - chest[0]) * 1.3, (Z - chest[1]) * 0.72) / uu * 0.92 + (fbm(X * 0.03, Z * 0.03) - 0.5) * 0.7); return k <= 0 ? C : C.map((c, i) => mix(c, Y[i], k)); };
  plumage(S, form(R, [[[0, -1.35, -0.6, 0.28], [0, -0.75, -0.25, 0.56], [0, 0.05, 0.12, 0.74], [0, 0.85, 0.32, 0.62], [0, 1.5, 0.28, 0.38], [0, 2.1, 0.22, 0.28], [0, 2.65, 0.42, 0.27], [0, 2.9, 0.75, 0.3]], ...[-1, 1].map((s) => [[0.42 * s, 0.75, 0.15, 0.42], [0.46 * s, 0.1, 0.0, 0.4]])], { k: 12, th: 11, auto: false, guides: [R.d([0, 2.6, 0.5], [0, -1, -0.5]), R.d([0, 1.6, 0.6], [0, -1, 0]), R.d([0, 0.7, 0.9], [0, -1, 0]), R.d([0.5, 0.4, 0.5], [0.15, -1, -0.3]), R.d([-0.5, 0.4, 0.5], [-0.15, -1, -0.3]), R.d([0, -0.8, 0.2], [0, -1, -0.5])] }), hue, { size: 17, gain: 1.08, rim: RIM });
  leg(1, 1);
  // ---- 頭と、炎の冠羽
  const H = R.sub([0, 3.0, 1.02], -10, -4, -6, 0.8);
  S.layer((x) => { for (const [a, l, w, v, y] of [[-0.2, 1.5, 0.24, -0.36, 0.7], [0.2, 1.6, 0.24, 0.32, 0.62], [-0.1, 2.0, 0.28, -0.16, 0.95], [0.1, 2.1, 0.28, 0.16, 0.85], [0, 2.5, 0.3, 0, 1.15]]) { const d = H.d([a, 0.42, -0.05], [v, y, -1]); lock(x, d[0], d[1], d[2] * D2R, H.u(0, 0, 0) * l, H.u(0, 0, 0) * w * 1.5, 0.75, FIRE, { lum: 0.62, seed: l * 10, wave: 1.1, lw: 2, line: '#5a0e02' }); } }, { ol: 2.2, line: '#3a0802' });
  S.layer((x) => { for (let i = 0; i < 24; i++) { const a = lerp(-200, 20, (i * 7 % 24) / 23) * D2R, c = Math.cos(a), s = Math.sin(a), at = [c * 0.4, s * 0.36 - 0.04, -0.1]; plume(x, H, at, [c * 0.55, s * 0.4 - 0.7, -0.5], 0.72 + (i % 4) * 0.1, 0.2, i % 3 ? C : Y, { lum: 0.55 + 0.08 * (i % 3), bend: c * -0.25, tip: '#ffd85a', tipA: 0.5 }); } }, { ol: 2.4, sh: 0.7 });
  birdHead(S, H, { cols: C.map((c, i) => mix(c, Y[i], 0.45)), rim: RIM, beak: GOLD, open: 26, long: 0.95, hook: 1.0, eye: ['#fff', '#ffffff', '#ffe44a', '#ff7a08'], glow: 1, socket: '#200204', brow: 0, size: 9, gain: 1.14 });
  // ---- 火の粉
  S.layer((x) => { for (let i = 0; i < 46; i++) { const a = r() * 6.283, k = 180 + r() * 290, q = 1.6 + r() ** 2 * 5; x.beginPath(); x.arc(500 + Math.cos(a) * k, 520 + Math.sin(a) * k, q, 0, 7); x.fillStyle = css(tone(FIRE, 0.55 + r() * 0.4)); x.fill(); } }, { ol: 1.4, line: '#6a1202', sh: 0 });
  return S.finish({ edge: '#ffd890', edgeA: 0.7, glow: [[500, 470, 490, '#d84a0a', 0.42]] });
}
