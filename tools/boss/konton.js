// 渾沌：顔のない中央の帝。黄色い袋の体に六本の脚と四枚の翼で舞う。体の表はつるつるで何もなく、f は開いた竅の数（0〜6。左目・右目・左耳・右耳・左の鼻・右の鼻の順）
import { D2R, Scene, paint, gem, glow, mix, clamp, lerp, sstep, rng, GOLD, lock } from './kit.js';
import { Rig, V, form, seam, limb, cuff } from './rig.js';
import { use, wing, leg } from './cat.js';

const SK = ['#240406', '#8a200e', '#e87418', '#ffc44c', '#fff6d0'], LOW = ['#180208', '#6a0c14', '#c8301a', '#ff7a34', '#ffd8a0'], RED = ['#1c0206', '#6a0a14', '#c8281e', '#ff6a3a', '#ffd0a0'];
export function konton(f = 0) {
  use({ F: ['#160206', '#6a120c', '#d0461a', '#ffa440', '#fff0b8'], WH: ['#1c0a08', '#7a4a20', '#d8a850', '#fff0b0', '#ffffff'], ST: ['#0a0104', '#1c0408', '#3a0a0c', '#7a2010'], WG: ['#160408', '#6a1c10', '#cc6a1a', '#ffcf6a', '#fffbe4'] });
  const S = new Scene(), R = new Rig({ yaw: -28, pitch: 13, k: 80, c: [480, 490], at: [0, 0, 0], eye: 15 }), B = R.sub([0, 0.1, 0], 14, 2, -11, 1.46);
  const yb = R.p(0, -1.9, 0)[1], yt = R.p(0, 0.6, 0)[1];
  // ---- 翼：上の一対は高く、下の一対は横へ
  const tip = { tip: '#ff4a1a', tipA: 0.35 };
  wing(S, R, [[-0.9, 0.6, -1.2], [-2.0, 1.0, -1.5], [-3.0, 0.9, -1.4], [-3.7, 0.4, -1.5]], -1, { lum: 0.36, len: 1.7, a0: 10, a1: -78, feather: tip });
  wing(S, R, [[-0.7, 1.5, -1.0], [-1.5, 2.6, -1.4], [-2.4, 3.4, -1.3], [-3.2, 3.7, -1.5]], -1, { lum: 0.46, len: 2.1, a0: 84, a1: -50, feather: tip });
  wing(S, R, [[1.0, 0.4, -1.2], [2.2, 0.5, -1.6], [3.2, 0.2, -1.5], [3.9, -0.4, -1.6]], 1, { lum: 0.46, len: 1.7, a0: 2, a1: -84, feather: tip });
  wing(S, R, [[0.7, 1.5, -1.1], [1.8, 2.5, -1.5], [2.8, 3.2, -1.4], [3.6, 3.4, -1.7]], 1, { lum: 0.6, len: 2.1, a0: 68, a1: -60, feather: tip });
  // ---- 六本の脚：踏む脚と、舞って上げた脚
  const r0 = rng(8), lg = (b, at, yaw, k, g, o = {}) => {
    // かかとから立ちのぼる、火のような毛
    S.layer((x) => { for (let i = 0; i < 11; i++) { const t = i / 10 * 2 - 1, p = b[2].slice(0, 3).map((v, j) => lerp(v, b[3][j], 0.2)), q = [p[0] + t * 0.26, p[1] + 0.1 * r0(), p[2] - 0.12], d = R.d(q, [t * 0.9, 0.75, -0.8]), u = R.u(...q); lock(x, d[0], d[1], d[2] * D2R + (r0() - 0.5) * 0.4, 1.25 * u * (0.7 + r0() * 0.6), 0.36 * u, t * 0.7, RED, { root: 1, lum: (0.55 + (r0() - 0.5) * 0.14) * g, seed: i + 60, wave: 1.6, lw: 2 }); } }, { ol: 2.6, sh: 0.5 });
    leg(S, R, b, [at, yaw, k], { gain: g, sh: 0.6, ...o }); cuff(S, R, b, 0.72, 0.85, GOLD, { gain: g, w: 1.24, trim: 4 });
  };
  lg([[-0.9, -1.6, -1.0, 0.76], [-1.8, -2.4, -1.5, 0.56], [-1.7, -3.1, -1.2, 0.4], [-1.65, -3.5, -1.1, 0.36]], [-1.65, -3.6, -0.86], -10, 1.15, 0.6);
  lg([[-1.1, -1.5, 0.0, 0.78], [-2.2, -2.0, 0.1, 0.58], [-2.35, -2.9, 0.5, 0.42], [-2.3, -3.35, 0.6, 0.37]], [-2.3, -3.46, 0.85], -10, 1.2, 0.72);
  lg([[1.1, -1.5, -1.0, 0.8], [2.6, -1.6, -1.2, 0.6], [3.2, -2.3, -0.6, 0.42], [3.35, -2.7, -0.3, 0.37]], [3.42, -2.85, -0.05], -44, 1.2, 0.8, { paw: { pitch: -24, roll: 10 } });
  lg([[-0.7, -1.5, 0.9, 0.82], [-1.8, -1.3, 2.0, 0.64], [-2.3, -1.9, 2.8, 0.46], [-2.4, -2.2, 3.1, 0.4]], [-2.45, -2.34, 3.4], -26, 1.3, 0.95, { paw: { pitch: -20, roll: -8 } });
  lg([[1.2, -1.5, 0.0, 0.82], [2.3, -2.1, 0.4, 0.64], [2.3, -3.1, 0.6, 0.46], [2.25, -3.55, 0.65, 0.4]], [2.25, -3.68, 0.92], -10, 1.32, 0.95);
  lg([[0.6, -1.7, 1.0, 0.86], [0.9, -2.5, 1.9, 0.66], [0.8, -3.3, 1.9, 0.48], [0.78, -3.65, 1.9, 0.42]], [0.78, -3.78, 2.2], -10, 1.38, 1.02);
  // 腰まわりの火の毛（体と脚の境を隠す）
  for (const [y, q, l, lum] of [[-1.55, 1.5, 1.3, 0.44], [-1.25, 1.72, 1.15, 0.56]]) S.layer((x) => { for (let i = 0; i < 34; i++) { const a = lerp(-120, 120, (i * 11 % 34) / 33) * D2R, s = Math.sin(a), c = Math.cos(a), p = [s * q, y + Math.abs(s) * 0.25, c * q], d = R.d(p, [s * 0.7, -0.9, c * 0.4]), u = R.u(...p); lock(x, d[0], d[1], d[2] * D2R + (r0() - 0.5) * 0.3, l * u * (0.7 + r0() * 0.6), 0.42 * u, s * -0.8, RED, { root: 1, lum: lum - s * 0.06 + (r0() - 0.5) * 0.12, seed: i + 200, wave: 1.5, lw: 2.2 }); } }, { ol: 2.6, sh: 0.7 });
  // ---- 体：縛った口のきわだけに短いしわがあり、その下はつるつるに張る
  const fold = Array.from({ length: 11 }, (_, i) => { const a = lerp(-100, 100, i / 10) * D2R, s = Math.sin(a), c = Math.cos(a); return seam([[s * 0.34, 1.42, c * 0.34], [s * 0.5, 1.24, c * 0.5 + 0.03], [s * 0.66, 1.06 - (i % 3) * 0.05, c * 0.68]], 0.07, i % 2 ? -0.16 : 0.1); }).flat();
  // 太さをなめらかに変える（節が粗い・ao が大きいと、表に輪の筋が出る）
  const egg = Array.from({ length: 21 }, (_, i) => { const y = -0.5 + i * 0.1; return [0, y, -0.01, Math.max(0.28, 1.38 - 0.36 * (y + 0.5) ** 2)]; });
  const body = form(B, [egg], { k: 26, bumps: fold, shade: { ao: 3, soft: 5 } });
  // 体の表の点（az 横の角度、el 縦の角度）
  const at = (az, el) => { const t = az * D2R, e = el * D2R; return [1.36 * Math.cos(e) * Math.sin(t), -0.42 + 1.3 * Math.sin(e), 0.06 + 1.32 * Math.cos(e) * Math.cos(t)]; };
  S.layer((x) => {
    paint(x, body, (X, Y) => { const t = sstep(yt, yb + 120, Y); return SK.map((c, i) => mix(c, LOW[i], t)); }, { gain: 1.06, rim: '#fff0a0', rimA: 0.45 });
    // つやの照り返し
    x.save(); x.globalCompositeOperation = 'source-atop';
    const q = B.p(...at(-34, 40)), u = B.u(...at(-34, 40)); x.translate(q[0], q[1]); x.rotate(-0.75); x.scale(1, 0.5); const g = x.createRadialGradient(0, 0, 0, 0, 0, u * 0.5); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(0.45, 'rgba(255,255,255,.32)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, u * 0.5, 0, 7); x.fill();
    x.restore();
  }, { ol: 4.6 });
  // ---- 竅：ただの黒い穴。目は横長、耳は縦長、鼻は真円（ユーザーの希望。光・縁・ひびは付けない）
  const HOLES = [[-14, 20, 13, 6.5], [36, 20, 13, 6.5], [-46, 6, 6.5, 13], [70, 6, 6.5, 13], [4, -5, 0], [18, -5, 0]], n = clamp(f | 0, 0, 6);
  S.layer((x) => { x.fillStyle = '#050103'; for (const [az, el, w, h] of HOLES.slice(0, n)) { x.beginPath(); if (w) for (let i = 0; i < 40; i++) { const t = i / 40 * 6.2832, p = B.p(...at(az + Math.cos(t) * w, el + Math.sin(t) * h)); i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); } else { const p = B.p(...at(az, el)); x.arc(p[0], p[1], B.u(...at(az, el)) * 0.085, 0, 6.2832); } x.closePath(); x.fill(); } }, { ol: 0, sh: 0 });
  // ---- 縛った口：ひだの花と、金の縄、赤い布
  for (const [n, q, l, w, lum, z] of [[9, 0.24, 1.0, 0.66, 0.5, -1], [8, 0.26, 0.9, 0.62, 0.62, 1]]) S.layer((x) => { const u = B.u(0, 1.5, 0); for (let i = 0; i < n; i++) { const a = lerp(-80, 80, (i * 5 % n) / (n - 1)) * D2R, s = Math.sin(a), c = Math.cos(a) * z, p = [s * q, 1.44, c * q], d = B.d(p, [s * 1.1, 1.0 - Math.abs(s) * 0.25, c * 0.4]); lock(x, d[0], d[1], d[2] * D2R, l * u * (0.85 + r0() * 0.35), w * u, s * 0.9, SK, { lum: lum - s * 0.08 + (r0() - 0.5) * 0.08, seed: i + 300, wave: 0.8, lw: 2.8, line: '#2a0406' }); } }, { ol: 3.2, sh: 0.6, shB: 6 });
  const nk = [[0, 1.2, -0.02, 0.4], [0, 1.42, -0.02, 0.33], [0, 1.6, -0.02, 0.32]];
  // 風に流れる赤い布
  const rib = (l, w, lum) => S.layer((x) => { const q = B.l(l), d = B.d(l[0], V.sub(l[1], l[0])), len = q.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - q[i][0], p[1] - q[i][1]), 0); lock(x, d[0], d[1], d[2] * D2R, len, w, 0.5, RED, { lum, seed: 3 + w, wave: 2.2, lw: 3 }); }, { ol: 3, sh: 0.6, shB: 7 });
  rib([[0.3, 1.4, 0.2], [1.2, 1.6, 0.3], [2.1, 1.3, 0.2]], 62, 0.5); rib([[0.26, 1.36, 0.28], [0.9, 1.0, 0.6], [1.5, 0.6, 0.7]], 54, 0.62);
  cuff(S, B, nk, 0.2, 0.5, GOLD, { w: 1.12, ref: [0, 0, 1] }); cuff(S, B, nk, 0.45, 0.72, GOLD, { w: 1.16, ref: [0, 0, 1] });
  const g = B.p(0.02, 1.38, 0.42); S.layer((x) => gem(x, g[0], g[1], 21, 27, '#ff3a2a', { set: GOLD[4] }), { ol: 3.4, sh: 0.6 }); glow(S.x, g[0], g[1], 60, '#ff5a2a', 0.4);
  return S.finish({ edge: '#ffd27a', edgeA: 0.7, glow: [[480, 510, 480, '#c84a10', 0.36]] });
}
