// 孔雀：身を乗り出して叫ぶ。尾羽の目玉模様は本物の目。f = 1 で尾を広げ、目がすべて開く
import { D2R, Scene, paint, horn, glow, gem, ink, hair, css, tone, mix, clamp, lerp, rng, fbm, curve, GOLD } from './kit.js';
import { Rig, V, form } from './rig.js';
import { plume, plumage, foot, birdHead } from './bird.js';
import { use, wing } from './cat.js';

const BL = ['#030a2a', '#0c2a86', '#1a5ae0', '#4ab4ff', '#d0fbff'], TL = ['#021a1c', '#046a5c', '#0cb48a', '#5af0b0', '#e8ffd8'], VI = ['#10062e', '#3c1a8c', '#7a3ae0', '#c48cff', '#f8e8ff'], GR = ['#04160a', '#1a5a1c', '#5aa82a', '#c0e84a', '#fffcc0'], BZ = ['#2a0e04', '#8a4210', '#e09a30', '#ffe08a', '#fffbe0'], RIM = '#9affe8';
export function pavo(f = 0) {
  const on = f === 1, S = new Scene(), r = rng(12), R = new Rig({ yaw: -30, pitch: 10, k: 71, c: [425, 640], at: [0, 2.4, 0], eye: 13 });
  // 目玉模様：緑の羽枝 → 青銅 → 金 → 青緑 → 藍の瞳。開くと縦の瞳孔が光る
  const ocellus = (x, px, py, a, q, lum) => {
    x.save(); x.translate(px, py); x.rotate(a + Math.PI / 2);
    for (let i = 0; i < 46; i++) { const t = i / 45, b = lerp(-250, 70, t) * D2R, c = Math.cos(b), s = Math.sin(b), l = q * (0.62 + r() * 0.3) * (1 + 0.25 * Math.max(0, -s)); hair(x, c * q * 0.62, s * q * 0.78, b + (c > 0 ? -0.25 : 0.25), l, q * 0.13, 0.3 * (c > 0 ? 1 : -1), css(tone(i % 3 === 0 ? BZ : GR, clamp(lum * (0.6 + r() * 0.6))))); }
    const el = (w, h, y, a1, b1) => { x.beginPath(); x.ellipse(0, y * q, w * q, h * q, 0, 0, 7); const g = x.createRadialGradient(-w * q * 0.3, (y - h * 0.4) * q, 0, 0, y * q, h * q * 1.1); g.addColorStop(0, css(a1)); g.addColorStop(1, css(b1)); x.fillStyle = g; x.fill(); };
    const d = (c) => mix('#04040c', c, clamp(0.35 + lum)); el(0.84, 1.0, 0, d('#0a1a08'), d('#04080c')); el(0.78, 0.94, 0, d('#ffd86a'), d('#8a3c08')); el(0.63, 0.77, 0.06, d('#f0ff8a'), d('#2a8a1a')); el(0.53, 0.63, 0.1, d('#b8fff0'), d('#04a8a0'));
    el(0.37, 0.45, 0.16, d(on ? '#8a5aff' : '#4a5aff'), d('#0a0850')); 
    if (on) { x.beginPath(); x.ellipse(0, 0.16 * q, 0.085 * q, 0.36 * q, 0, 0, 7); x.fillStyle = '#fffbd0'; x.fill(); } x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(-0.22 * q, -0.12 * q, 0.1 * q, 0.07 * q, -0.5, 0, 7); x.fill(); x.restore();
  };
  // 尾羽 1 本：軸と、両側の羽枝
  const train = (x, P, q, lum, eye = true) => {
    const c = curve(P, 14), n = c.length - 1; for (let i = 3; i < n; i += 0.55) { const j = Math.floor(i), t = i / n, a = Math.atan2(c[j + 1][1] - c[j][1], c[j + 1][0] - c[j][0]), px = lerp(c[j][0], c[j + 1][0], i - j), py = lerp(c[j][1], c[j + 1][1], i - j); for (const s of [-1, 1]) hair(x, px, py, a + s * (0.75 - t * 0.15), q * (0.6 + 0.7 * t) * (0.8 + r() * 0.4), 3.2, s * -0.2, css(tone(r() < 0.25 ? BZ : t > 0.5 ? GR : TL, clamp(lum * (0.45 + t * 0.5 + r() * 0.35))))); }
    ink(x, c, q * 0.14, css(tone(BZ, lum)), 1, 0.7); if (eye) { const e = c[n], b = c[n - 3]; ocellus(x, e[0], e[1], Math.atan2(e[1] - b[1], e[0] - b[0]), q, lum); }
  };
  const B = [0, 2.2, -1.5];
  if (on) {
    const o = R.p(...B), u = R.u(...B); glow(S.x, o[0], o[1] - u * 1.5, u * 6, '#2affc8', 0.4);
    for (const [rad, n, q, lum, a0, dz] of [[5.5, 15, 0.52, 0.5, 104, -1.1], [4.5, 14, 0.5, 0.58, 101, -0.8], [3.5, 11, 0.46, 0.64, 98, -0.5], [2.6, 8, 0.4, 0.72, 90, -0.2]]) S.layer((x) => { const L = Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2)); for (const i of L) { const a = lerp(-a0, a0, i / (n - 1)) * D2R + (r() - 0.5) * 0.05, s = Math.sin(a), c = Math.cos(a), at = (k, w = 0) => { const p = R.p(B[0] + s * rad * k + c * w, B[1] + 0.4 + c * rad * k - s * w, B[2] + dz * k); return [p[0], p[1]]; }; train(x, [at(0.05), at(0.35, 0.1 * s), at(0.7, 0.12 * s), at(1)], q * u, lum * (0.9 + 0.2 * r())); } }, { ol: 2.6, sh: 0.7, shB: 10 });
  } else {
    // 閉じた尾は、後ろから右へ長く流れて跳ね上がる
    const u = R.u(...B); for (const [n, lum, up, k0] of [[9, 0.44, 0.5, 1], [9, 0.54, 0.1, 0.86], [8, 0.64, -0.2, 0.7]]) S.layer((x) => { for (let i = 0; i < n; i++) { const t = i / (n - 1) - 0.5, w = t * 2.9; const P = [[0.1 + t * 0.3, 2.3, -1.4], [1.4 + t * 0.5, 1.9 + up * 0.5 + t * 1.3, -2.6], [2.9 * k0 + 0.3, 1.4 + up + w * 0.9, -3.0], [4.3 * k0 + 0.3 - Math.abs(t), 1.9 + up * 1.6 + w * 1.25, -2.4]]; train(x, R.l(P), u * 0.44, lum * (0.9 + r() * 0.2)); } }, { ol: 2.8, sh: 0.7, shB: 10 });
  }
  // ---- 翼
  use({ F: BL, WH: BL, ST: BL, WG: VI, NS: BL }); const up = on ? 0.2 : 1;
  wing(S, R, [[0.7, 3.1, 0.0], [1.7, 3.3 + up * 0.7, -0.5], [2.5, 3.0 + up * 1.7, -0.4], [3.6, 2.5 + up * 3.0, -0.9]], 1, { len: 2.1, lum: 0.52, a0: -8 + up * 60, a1: -96, feather: { tip: '#ffb84a', tipA: 0.75 } });
  wing(S, R, [[-0.7, 3.1, 0.0], [-1.7, 3.3 + up * 0.7, -0.3], [-2.5, 3.0 + up * 1.7, 0.0], [-3.6, 2.5 + up * 3.0, -0.2]], -1, { len: 2.1, lum: 0.46, a0: -8 + up * 60, a1: -96, feather: { tip: '#ffb84a', tipA: 0.75 } });
  // ---- 脚：手前は地を踏み、奥は爪を突き出す
  const leg = (P, rot, g) => { const m = form(R, [P.slice(0, 3)], { k: 6, auto: true }); plumage(S, m, BL, { size: 14, gain: g, rim: RIM }); const l = form(R, [P.slice(2).map((p) => [p[0], p[1], p[2], 0.14])], { k: 4, bumps: [0.1, 0.3, 0.5, 0.7, 0.9].map((t) => { const p = [0, 1, 2].map((j) => lerp(P[2][j], P[3][j], t)); return [V.add(p, [-0.1, 0, 0.12]), V.add(p, [0.1, 0, 0.12]), 0.05, 0.05]; }) }); S.layer((x) => paint(x, l, GOLD, { gain: g * 0.85 })); foot(S, R, P[3].slice(0, 3), rot, 1.15, GOLD, { gain: g, curl: 0.4, open: 38 }); };
  leg([[0.5, 2.0, -0.2, 0.62], [0.75, 1.3, 0.2, 0.42], [0.75, 0.8, -0.1, 0.17], [0.85, -0.5, 0.5, 0.14]], [10, -4, 0], 0.95);
  leg([[-0.5, 2.0, 0.3, 0.6], [-0.9, 1.5, 1.1, 0.42], [-1.0, 1.0, 1.6, 0.17], [-1.5, 1.1, 2.8, 0.14]], [-20, 24, 0], 1.02);
  // ---- 胴と首：藍から青緑へ
  const N = [[0, 2.7, 0.3, 1.05], [0, 3.3, 1.15, 0.8], [0.05, 4.2, 1.35, 0.5], [0.05, 5.1, 1.0, 0.38], [-0.05, 5.75, 1.25, 0.35], [-0.12, 6.05, 1.6, 0.34]], sky = (X, Y) => { const k = clamp((fbm(X * 0.012 + 5, Y * 0.012) - 0.42) * 5), b = clamp((Y - 640) / 200); return BL.map((c, i) => mix(mix(c, TL[i], k * 0.75), VI[i], b * 0.4)); };
  plumage(S, form(R, [[[0, 2.3, -1.4, 0.6], [0, 2.4, -0.6, 0.95], [0, 2.55, 0.2, 1.05]], N], { k: 14, th: 14, auto: false, guides: [...R.g(N.slice().reverse(), [0, 0, 0], 4), R.d([0, 2.2, 1.2], [0, -1, -0.4]), R.d([0.9, 2.6, 0], [0.2, -0.5, -1])] }), sky, { size: 17, gain: 1, rim: RIM });
  // 胸元の石
  { const g = R.p(0, 3.35, 1.98), u = R.u(0, 3.3, 2); glow(S.x, g[0], g[1], u * 0.9, '#ffc83a', 0.45); S.layer((x) => gem(x, g[0], g[1], u * 0.17, u * 0.24, '#ffc21a', { set: '#fff6c0' }), { ol: 3, sh: 0.6 }); }
  // ---- 頭：冠羽は石を頂く
  const H = R.sub([-0.14, 6.2, 1.72], 2, 2, -8, 0.86);
  S.layer((x) => { for (const i of [-3, 3, -2, 2, -1, 1, 0]) { const a = i * 17 * D2R, p = H.l([[Math.sin(a) * 0.12, 0.42, -0.1], [Math.sin(a) * 0.6, 0.45 + Math.cos(a) * 0.65, -0.4], [Math.sin(a) * 1.15, 0.45 + Math.cos(a) * 1.25, -0.55]]), u = H.u(0, 1, 0); ink(x, p, u * 0.09, '#04040c', 1, 0.8); ink(x, p, u * 0.05, css(TL[3]), 1, 0.8); const e = p[2]; for (let j = 0; j < 9; j++) hair(x, e[0], e[1] + u * 0.05, a - 1.57 + (j - 4) * 0.3, u * 0.36, 4, 0, css(tone(j % 2 ? TL : BL, 0.6 + r() * 0.3))); gem(x, e[0], e[1], u * 0.085, u * 0.12, i % 2 ? '#3a8aff' : '#2affc0', { set: '#fff0b0', a }); } }, { ol: 2.8 });
  birdHead(S, H, { cols: BL, rim: RIM, open: 34, size: 9, long: 0.95, hook: 0.75, beak: BZ, eye: ['#fff0c0', '#fffbd0', '#ffb01a', '#d04a04'], lids: ['#8a9ab8', '#d8e4f4', '#ffffff', '#ffffff'], frown: 0.3, glow: 0.6,
    under: () => S.layer((x) => { for (const s of [-1, 1]) for (const l of [[[0.2, 0.24, 0.5], [0.4, 0.34, 0.36], [0.56, 0.3, 0.1]], [[0.2, -0.06, 0.52], [0.38, -0.16, 0.34], [0.52, -0.12, 0.06]]]) { const p = H.l(l.map((q) => [q[0] * s, q[1], q[2]])), u = H.u(0, 0, 0.4); ink(x, p, u * 0.17, '#e8f0ff', 0.4, 0.1); } }, { ol: 1.6, sh: 0 }) });
  return S.finish({ fit: false, edge: '#8affe0', edgeA: 0.7, glow: [[500, 460, 490, on ? '#1ac8a0' : '#2a5aff', on ? 0.42 : 0.34]] });
}
