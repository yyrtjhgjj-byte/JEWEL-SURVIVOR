// ダスク・キング：盛り上がった粘体の王。大波のように身を起こし、冠を傾けて、大口を開けたまま覆いかぶさってくる。飲み込んだ骸骨や剣が体の中に透ける
import { D2R, Scene, path, glow, gem, ink, drip, css, tone, mix, clamp, lerp, rng, GOLD } from './kit.js';
import { Rig, V, form, seam } from './rig.js';
import { crown } from './human.js';
import { slimy, maw, glare } from './parts.js';

const SL = ['#0a0420', '#301868', '#6a42c4', '#a88af4', '#f0e4ff'], IN = ['#1a0634', '#5a2ab0', '#9a6af0', '#d8b8ff', '#ffffff'], RIM = '#ff9af0', BN = ['#1a1040', '#6a5a9c', '#c8b8ec', '#ffffff'];
export function boss1() {
  const S = new Scene(), r = rng(19), R = new Rig({ yaw: -18, pitch: 14, k: 88, c: [520, 610], at: [0, 2.4, 0], eye: 11 });
  // 体の色：縁は暗く、奥の光が透ける所は明るい
  const C = R.p(0.3, 1.8, 1), sk = (X, Y) => { const k = clamp(1 - Math.hypot((X - C[0]) / 340, (Y - C[1]) / 250)); return SL.map((c, i) => mix(c, IN[i], k * 0.85)); };
  const goo = (b, o = {}) => slimy(S, form(R, b, { k: o.k || 14, th: o.th || 12, bumps: o.bumps }), sk, { rim: RIM, rimA: 0.9, wet: 700, ...o });
  const drips = (l, ol = 2.6) => S.layer((x) => { for (const [a, b, z, h, w] of l) { const p = R.p(a, b, z), u = R.u(a, b, z); drip(x, p[0], p[1], h * u, w * u, sk(p[0], p[1])); } }, { ol, sh: 0.5 });
  glow(S.x, 510, 520, 450, '#8a4aff', 0.45);
  // ---- 背後に立ち上がる波がしら：先が前へ巻く
  const wave = (b, g) => goo([b], { gain: g, k: 8, ol: 4 });
  wave([[-2.3, 0.6, -1.2, 0.95], [-3.1, 2.2, -1.2, 0.62], [-3.3, 3.6, -0.8, 0.4], [-2.9, 4.4, -0.2, 0.25], [-2.35, 4.35, 0.2, 0.12]], 0.7);
  wave([[2.4, 0.6, -1.2, 1.1], [3.2, 2.6, -1.4, 0.74], [3.5, 4.5, -1.1, 0.5], [3.0, 5.6, -0.6, 0.32], [2.2, 5.6, -0.2, 0.17]], 0.8);
  wave([[1.7, 1.5, -0.8, 0.9], [2.4, 3.3, -0.6, 0.5], [2.35, 4.3, -0.1, 0.3], [1.85, 4.55, 0.3, 0.13]], 0.9);
  drips([[-2.75, 4.2, -0.1, 0.5, 0.11], [-3.4, 3.3, -0.5, 0.5, 0.12], [2.7, 5.35, -0.4, 0.75, 0.14], [3.55, 4.1, -0.8, 0.6, 0.14], [2.2, 4.2, 0.1, 0.45, 0.1]]);
  // ---- 体：山のように盛り上がり、裾は前へ流れ出す
  const foot = Array.from({ length: 13 }, (_, i) => { const t = (-200 + i * 18.3 + (r() - 0.5) * 9) * D2R, l = 3.1 + (i % 3) * 0.4 + r() * 0.35, e = [Math.cos(t) * l * 1.1, 0, -Math.sin(t) * l * 0.62 + 0.3]; return [[Math.cos(t) * 1.7, 0.6, -Math.sin(t) * 1.3, 0.8], [e[0] * 0.76, 0.16, e[2] * 0.76, 0.44], [...e, 0.2 + r() * 0.12]]; });
  const flow = Array.from({ length: 13 }, (_, i) => { const t = (-190 + i * 16.6) * D2R, c = Math.cos(t), z = -Math.sin(t); return seam([[c * 1.7, 2.6, z * 1.5 + 0.2], [c * 2.15, 1.5, z * 1.9 + 0.2], [c * 2.6, 0.6, z * 2.2 + 0.2]], 0.12, i % 2 ? -0.13 : 0.11); }).flat();
  const blob = Array.from({ length: 15 }, () => { const a = (-165 + r() * 150) * D2R, y = 0.7 + r() * 2.4, k = 2.35 - y * 0.12, p = [Math.cos(a) * k, y, -Math.sin(a) * k]; return [p, V.add(p, [0.02, 0, 0]), 0.1 + r() * 0.13, 0.18]; });
  goo([[[0, 0.7, 0, 2.05], [0, 1.7, 0.2, 2.0], [-0.05, 2.8, 0.45, 1.75], [-0.15, 3.7, 0.7, 1.35], [-0.25, 4.3, 0.85, 0.95]], [[-1.3, 1.9, 0.6, 1.0]], [[1.35, 2.0, 0.4, 1.05]], ...foot], { ol: 5, k: 24, bumps: [...flow, ...blob],
    over: (x) => {
      // 飲み込んだもの：骸骨・骨・剣が、粘体の色をかぶって沈んで見える
      x.save(); x.globalCompositeOperation = 'source-atop';
      const at = (a, b, z = 1.9) => { const p = R.p(a, b, z); return [p[0], p[1], R.u(a, b, z)]; };
      const skl = (a, b, k, t) => { const [X, Y, u] = at(a, b); x.save(); x.translate(X, Y); x.rotate(t); x.scale(u * k, u * k); x.globalAlpha = 0.78; const g = x.createLinearGradient(0, -0.5, 0, 0.6); g.addColorStop(0, css(BN[3])); g.addColorStop(1, css(BN[1])); x.fillStyle = g; x.strokeStyle = css(BN[0]); x.lineWidth = 0.07; x.beginPath(); x.moveTo(-0.24, 0.52); x.lineTo(-0.26, 0.28); x.bezierCurveTo(-0.62, 0.2, -0.6, -0.55, 0, -0.55); x.bezierCurveTo(0.6, -0.55, 0.62, 0.2, 0.26, 0.28); x.lineTo(0.24, 0.52); x.closePath(); x.fill(); x.stroke(); x.fillStyle = css(BN[0]); for (const s of [-1, 1]) { x.beginPath(); x.ellipse(0.21 * s, -0.04, 0.14, 0.16, 0.2 * s, 0, 7); x.fill(); } x.beginPath(); x.moveTo(0, 0.1); x.lineTo(-0.06, 0.24); x.lineTo(0.06, 0.24); x.fill(); for (const v of [-0.12, 0, 0.12]) { x.beginPath(); x.moveTo(v, 0.32); x.lineTo(v, 0.5); x.lineWidth = 0.035; x.stroke(); } x.restore(); };
      const bone = (a, b, c, d, w) => { const p = at(a, b), q = at(c, d); x.globalAlpha = 0.7; for (const [k, col] of [[1.7, BN[0]], [1, BN[2]]]) { ink(x, [p, q], w * k, css(col), 1, 1); for (const e of [p, q]) for (const o of [-1, 1]) { x.beginPath(); x.arc(e[0] + o * w * 0.35, e[1] + o * w * 0.35, w * 0.5 * k, 0, 7); x.fillStyle = css(col); x.fill(); } } };
      bone(1.5, 0.35, 2.4, 0.9, 13); bone(-2.2, 0.5, -1.5, 1.05, 13); skl(-1.15, 0.5, 0.62, -0.3); skl(1.55, 1.35, 0.7, 0.35); skl(0.35, 0.3, 0.56, 0.12);
      { const a = at(2.0, 3.1), b = at(2.7, 0.7), d = [(b[0] - a[0]), (b[1] - a[1])], n = Math.hypot(...d), v = [d[0] / n, d[1] / n], w = [-v[1], v[0]], m = (t, s) => [a[0] + v[0] * n * t + w[0] * s, a[1] + v[1] * n * t + w[1] * s]; x.globalAlpha = 0.72; path(x, [[...m(0.28, -9), 1], [...m(0.94, -7), 1], [...m(1, 0), 1], [...m(0.94, 7), 1], [...m(0.28, 9), 1]]); x.fillStyle = css(BN[2]); x.fill(); x.lineWidth = 3; x.strokeStyle = css(BN[0]); x.stroke(); ink(x, [m(0.26, -32), m(0.26, 32)], 13, css(GOLD[2]), 1, 1); ink(x, [m(0, 0), m(0.26, 0)], 12, css(GOLD[1]), 1, 1); }
      for (let i = 0; i < 50; i++) { const p = at(-2.4 + r() * 4.8, 0.1 + r() * 3.2), q = 3 + r() * 10; x.globalAlpha = 0.55; x.beginPath(); x.arc(p[0], p[1], q, 0, 7); x.strokeStyle = css(IN[3]); x.lineWidth = 1.6; x.stroke(); x.beginPath(); x.arc(p[0] - q * 0.35, p[1] - q * 0.35, q * 0.22, 0, 7); x.fillStyle = '#ffffff'; x.fill(); }
      x.restore();
    } });
  // 体に埋まった石
  S.layer((x) => { for (const [a, b, z, k, c, t] of [[-1.95, 1.65, 1.35, 0.2, '#3ac8ff', -0.3], [2.1, 2.05, 1.1, 0.18, '#ff4a9a', 0.35], [0.95, 0.8, 2.15, 0.17, '#ffc83a', 0.2], [-0.4, 0.62, 2.35, 0.15, '#5aff9a', -0.1], [-1.75, 0.2, 2.2, 0.17, '#ff4a9a', 0.1]]) { const p = R.p(a, b, z), u = R.u(a, b, z) * k; x.save(); x.translate(p[0], p[1]); x.rotate(t); gem(x, 0, 0, u, u * 1.35, c, { set: '#f0e0ff' }); x.restore(); } }, { ol: 3, sh: 0.6 });
  // ---- 顔：体いっぱいに裂けた口と、つり上がった目
  maw(S, R.sub([-0.1, 2.35, 2.15], 0, 4, -3, 1), 1.5, 0.82, { cols: SL, rim: RIM, throat: ['#14000c', '#6a0a34', '#e03a7a', '#4a0a30'], smile: 0.24, n: 15, tw: 0.075, bulge: 0.42, seed: 6, lip: 0.075 });
  // 口の中の舌
  { const T = R.sub([-0.1, 2.35, 2.0], 0, 4, -3, 1), m = form(T, [[[0.1, -0.42, -0.3, 0.42], [0.05, -0.5, 0.2, 0.42], [-0.1, -0.78, 0.62, 0.34], [-0.25, -1.3, 0.72, 0.24], [-0.2, -1.75, 0.62, 0.1]]], { k: 5, bumps: seam([[0.1, -0.2, 0.2], [-0.1, -0.5, 0.86], [-0.24, -1.2, 0.95], [-0.2, -1.65, 0.72]], 0.06, -0.14) }); slimy(S, m, ['#2a0214', '#9a1c4a', '#f0508c', '#ffb8d0', '#ffffff'], { rim: '#ffd0f0', wet: 260, ol: 3.4 }); }
  const F = R.sub([-0.22, 3.5, 0.9], 0, -4, -4, 1.16);
  for (const s of [-1, 1]) glare(S, F, s, { dark: '#0c0216', sock: [[0.1, 0.06, 1.14, 1], [0.24, 0.42, 1.08], [0.6, 0.7, 0.86], [1.02, 0.78, 0.42, 1], [0.96, 0.36, 0.62], [0.66, 0.02, 0.92], [0.34, -0.06, 1.08]], lid: [[0.17, 0.08, 1.12, 1], [0.32, 0.36, 1.05], [0.62, 0.58, 0.84], [0.93, 0.66, 0.5, 1], [0.86, 0.32, 0.7], [0.62, 0.07, 0.94], [0.36, 0.0, 1.07]], c: [0.54, 0.28, 0.95], r: 0.26, cols: ['#ffd8ec', '#ff3a8a', '#8a0440'], slit: 1, glow: 0.55 });
  // 口の端と顔から垂れるしずく
  drips([[-1.55, 2.35, 1.75, 0.9, 0.14], [1.3, 2.4, 1.85, 1.15, 0.16], [0.75, 1.62, 2.35, 0.7, 0.12], [-0.85, 1.62, 2.4, 0.55, 0.11], [1.72, 3.1, 1.0, 0.8, 0.13], [-1.6, 3.2, 1.1, 0.6, 0.11]], 2.4);
  // ---- 傾いた冠：縁から粘液があふれる
  { const K = R.sub([-0.32, 4.55, 0.78], 0, -10, 12, 1.02), arc = (k, y, a0 = 198, a1 = -18) => Array.from({ length: 9 }, (_, i) => { const a = lerp(a0, a1, i / 8) * D2R; return [Math.cos(a) * k, y, Math.sin(a) * k * 0.9]; });
    S.layer((x) => { path(x, K.l([...arc(0.8, 0.45), ...arc(0.8, 0.45, -18, -162)])); x.fillStyle = '#5a0a2a'; x.fill(); }, { ol: 2 });
    crown(S, K.l(arc(0.92, 0.1)), 18, [[0.02, 90, 13, -20], [0.2, 76, 12, -12], [0.36, 112, 15, -6], [0.54, 142, 18, 2], [0.72, 112, 15, 10], [0.86, 76, 12, 16], [0.98, 90, 13, 24]], GOLD, [[0.3, 0.75, '#3ac8ff'], [0.53, 1.15, '#ff2a6a'], [0.76, 0.75, '#5aff9a']]);
    S.layer((x) => { for (const [t, l, w] of [[1, 0.26, 0.11], [3, 0.2, 0.1], [5, 0.24, 0.1], [7, 0.46, 0.13]]) { const p = K.p(...arc(0.96, -0.06)[t]), u = K.u(0, 0, 0.9); drip(x, p[0], p[1], l * u, w * u, sk(p[0], p[1])); } }, { ol: 2.2, sh: 0.5 }); }
  // 飛び散るしずく
  S.layer((x) => { for (let i = 0; i < 15; i++) { const a = (205 + r() * 130) * D2R, k = 330 + r() * 100, X = 505 + Math.cos(a) * k, Y = 540 + Math.sin(a) * k, q = 4 + r() * 11; x.beginPath(); x.arc(X, Y, q, 0, 7); const g = x.createRadialGradient(X - q * 0.4, Y - q * 0.4, 0, X, Y, q); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, css(tone(IN, 0.7))); g.addColorStop(1, css(SL[1])); x.fillStyle = g; x.fill(); } }, { ol: 2.4, sh: 0 });
  return S.finish({ edge: '#d8b0ff', edgeA: 0.7, glow: [[510, 520, 480, '#6a2ae0', 0.4]] });
}
