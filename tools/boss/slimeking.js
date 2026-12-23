// ダスク・キング：ふくれ上がった粘体の王。傾いた冠をかぶり、飲み込んだ骸骨や剣が体の中に透ける
import { D2R, Scene, path, glow, gem, ink, drip, css, tone, mix, clamp, lerp, rng, GOLD } from './kit.js';
import { Rig, V, form, seam, hand } from './rig.js';
import { crown } from './human.js';
import { slimy, maw } from './parts.js';

const SL = ['#0a0420', '#301868', '#6a42c4', '#a88af4', '#f0e4ff'], IN = ['#1a0634', '#5a2ab0', '#9a6af0', '#d8b8ff', '#ffffff'], RIM = '#ff9af0', BN = ['#1a1040', '#6a5a9c', '#c8b8ec', '#ffffff'];
export function boss1() {
  const S = new Scene(), r = rng(19), R = new Rig({ yaw: -22, pitch: 13, k: 80, c: [540, 610], at: [0, 2.7, 0], eye: 12 });
  // 体の色：縁は暗く、奥の光が透ける所は明るい
  const C = R.p(0.2, 2.4, 1), sk = (X, Y) => { const k = clamp(1 - Math.hypot((X - C[0]) / 300, (Y - C[1]) / 250)); return SL.map((c, i) => mix(c, IN[i], k * 0.9)); };
  const goo = (b, o = {}) => slimy(S, form(R, b, { k: o.k || 14, th: 10, bumps: o.bumps }), sk, { rim: RIM, rimA: 0.9, wet: 700, ...o });
  glow(S.x, 510, 560, 440, '#8a4aff', 0.4);
  // ---- 画面の右の腕：振り上げてしたたる
  const hnd = (at, rot, k, side, o) => { const Q = R.sub(at, ...rot, k), h = hand(Q, { spread: 21, curl: 20, side, thin: 1.25, len: 1.05, ...o }); slimy(S, form(Q, h.bones, { k: 10, th: 8 }), sk, { rim: RIM, rimA: 0.9, wet: 300, gain: 1 }); return h.tips.map(([p]) => Q.p(...p)); };
  const drips = (P, l) => S.layer((x) => { P.forEach((p, i) => i % 5 !== 4 && drip(x, p[0], p[1], l * (0.5 + ((i * 7) % 5) * 0.2), 13, sk(p[0], p[1]))); }, { ol: 2.4, sh: 0.5 });
  goo([[[1.3, 3.1, 0.0, 0.78], [2.5, 2.7, 0.4, 0.5], [3.1, 3.6, 0.8, 0.36], [3.3, 4.2, 0.95, 0.34]]], { k: 10, bumps: [[[2.5, 3.0, 0.8], [2.6, 2.9, 0.8], 0.2, 0.16], [[3.0, 3.3, 1.1], [3.02, 3.3, 1.1], 0.16, 0.14]] }); drips(hnd([3.4, 4.45, 1.0], [24, 54, -12], 0.98, -1), 40);
  S.layer((x) => { for (const [a, b, z, l, w] of [[1.9, 2.5, 0.7, 0.9, 0.15], [2.4, 2.3, 0.7, 1.3, 0.18], [2.85, 2.9, 0.9, 0.8, 0.13]]) { const p = R.p(a, b, z), u = R.u(a, b, z); drip(x, p[0], p[1], l * u, w * u, sk(p[0], p[1])); } }, { ol: 2.6, sh: 0.5 });
  // ---- 体：たるみが何段にも垂れる
  const sag = (y, k, z) => seam([[-k, y + 0.35, z * 0.5], [-k * 0.55, y - 0.05, z], [0, y - 0.22, z * 1.12], [k * 0.55, y, z], [k, y + 0.4, z * 0.5]], 0.1, -0.24);
  const foot = Array.from({ length: 15 }, (_, i) => { const t = (-196 + i * 14.8 + (r() - 0.5) * 8) * D2R, l = 2.5 + (i % 3) * 0.6 + r() * 0.4, e = [Math.cos(t) * l * 1.12, 0, -Math.sin(t) * l * 0.72 + 0.2]; return [[Math.cos(t) * 1.3, 0.55, -Math.sin(t) * 1.0, 0.66], [e[0] * 0.72, 0.14, e[2] * 0.72, 0.36], [...e, 0.1 + r() * 0.08]]; }), flow = Array.from({ length: 17 }, (_, i) => { const t = (-186 + i * 12) * D2R, c = Math.cos(t), z = -Math.sin(t); return seam([[c * 1.25, 3.4, z * 1.2 + 0.3], [c * 1.7, 2.0, z * 1.6 + 0.2], [c * 2.0, 0.9, z * 1.9 + 0.1], [c * 2.5, 0.35, z * 2.2]], 0.1, i % 2 ? -0.13 : 0.1); }).flat();
  goo([[[0.1, 0.7, 0, 1.75], [0.12, 1.7, 0.1, 1.62], [0.1, 2.9, 0.2, 1.4], [-0.05, 3.9, 0.35, 1.26], [-0.2, 4.7, 0.5, 1.1]], [[-1.0, 3.2, 0.4, 0.7]], [[1.1, 3.3, 0.2, 0.72]], ...foot], { ol: 5, k: 20, bumps: [...flow, ...sag(2.75, 1.4, 1.5), ...Array.from({ length: 16 }, () => { const a = (-160 + r() * 140) * D2R, y = 0.6 + r() * 2.6, k = 2.0 - y * 0.18, p = [Math.cos(a) * k, y, -Math.sin(a) * k]; return [p, V.add(p, [0.02, 0, 0]), 0.1 + r() * 0.12, 0.18]; })],
    over: (x) => {
      // 飲み込んだもの：骸骨・骨・剣が、粘体の色をかぶって沈んで見える
      x.save(); x.globalCompositeOperation = 'source-atop';
      const at = (a, b, z = 1.7) => { const p = R.p(a, b, z); return [p[0], p[1], R.u(a, b, z)]; };
      const skl = (a, b, k, t) => { const [X, Y, u] = at(a, b); x.save(); x.translate(X, Y); x.rotate(t); x.scale(u * k, u * k); x.globalAlpha = 0.78; const g = x.createLinearGradient(0, -0.5, 0, 0.6); g.addColorStop(0, css(BN[3])); g.addColorStop(1, css(BN[1])); x.fillStyle = g; x.strokeStyle = css(BN[0]); x.lineWidth = 0.07; x.beginPath(); x.moveTo(-0.24, 0.52); x.lineTo(-0.26, 0.28); x.bezierCurveTo(-0.62, 0.2, -0.6, -0.55, 0, -0.55); x.bezierCurveTo(0.6, -0.55, 0.62, 0.2, 0.26, 0.28); x.lineTo(0.24, 0.52); x.closePath(); x.fill(); x.stroke(); x.fillStyle = css(BN[0]); for (const s of [-1, 1]) { x.beginPath(); x.ellipse(0.21 * s, -0.04, 0.14, 0.16, 0.2 * s, 0, 7); x.fill(); } x.beginPath(); x.moveTo(0, 0.1); x.lineTo(-0.06, 0.24); x.lineTo(0.06, 0.24); x.fill(); for (const v of [-0.12, 0, 0.12]) { x.beginPath(); x.moveTo(v, 0.32); x.lineTo(v, 0.5); x.lineWidth = 0.035; x.stroke(); } x.restore(); };
      const bone = (a, b, c, d, w) => { const p = at(a, b), q = at(c, d); x.globalAlpha = 0.5; for (const [k, col] of [[1.7, BN[0]], [1, BN[2]]]) { ink(x, [p, q], w * k, css(col), 1, 1); for (const e of [p, q]) for (const o of [-1, 1]) { x.beginPath(); x.arc(e[0] + o * w * 0.35, e[1] + o * w * 0.35, w * 0.5 * k, 0, 7); x.fillStyle = css(col); x.fill(); } } };
      bone(-1.4, 1.1, -0.5, 1.7, 14); bone(1.6, 2.4, 1.1, 1.6, 13); bone(0.2, 0.7, 1.0, 0.5, 13); skl(-0.75, 0.85, 0.62, -0.3); skl(1.3, 0.95, 0.72, 0.35); skl(0.35, 1.75, 0.5, 0.1);
      { const a = at(0.7, 2.6), b = at(1.75, 0.2), d = [(b[0] - a[0]), (b[1] - a[1])], n = Math.hypot(...d), v = [d[0] / n, d[1] / n], w = [-v[1], v[0]], m = (t, s) => [a[0] + v[0] * n * t + w[0] * s, a[1] + v[1] * n * t + w[1] * s]; x.globalAlpha = 0.72; path(x, [[...m(0.28, -9), 1], [...m(0.94, -7), 1], [...m(1, 0), 1], [...m(0.94, 7), 1], [...m(0.28, 9), 1]]); x.fillStyle = css(BN[2]); x.fill(); x.lineWidth = 3; x.strokeStyle = css(BN[0]); x.stroke(); ink(x, [m(0.26, -32), m(0.26, 32)], 13, css(GOLD[2]), 1, 1); ink(x, [m(0, 0), m(0.26, 0)], 12, css(GOLD[1]), 1, 1); }
      // 泡
      for (let i = 0; i < 46; i++) { const p = at(-1.8 + r() * 3.6, 0.2 + r() * 3.4), q = 3 + r() * 10; x.globalAlpha = 0.55; x.beginPath(); x.arc(p[0], p[1], q, 0, 7); x.strokeStyle = css(IN[3]); x.lineWidth = 1.6; x.stroke(); x.beginPath(); x.arc(p[0] - q * 0.35, p[1] - q * 0.35, q * 0.22, 0, 7); x.fillStyle = '#ffffff'; x.fill(); }
      x.restore();
    } });
  // 体に埋まった石
  S.layer((x) => { for (const [a, b, z, k, c, t] of [[-1.55, 2.2, 1.1, 0.2, '#3ac8ff', -0.3], [0.75, 2.55, 1.6, 0.16, '#ffc83a', 0.2], [-0.35, 2.0, 1.95, 0.15, '#5aff9a', -0.1], [1.75, 1.75, 1.3, 0.19, '#ff4a9a', 0.35], [-1.2, 0.5, 2.0, 0.17, '#ffc83a', 0.1], [0.5, 0.35, 2.4, 0.18, '#3ac8ff', -0.2]]) { const p = R.p(a, b, z), u = R.u(a, b, z) * k; x.save(); x.translate(p[0], p[1]); x.rotate(t); gem(x, 0, 0, u, u * 1.35, c, { set: '#f0e0ff' }); x.restore(); } }, { ol: 3, sh: 0.6 });
  // ---- 顔：目の上のひだがかぶさり、裂けた口
  const F = R.sub([-0.26, 4.35, 0.6], 2, -6, -5, 1.02);
  // 目：落ちくぼんだ穴の奥で、裂けた瞳が光る
  S.layer((x) => { for (const s of [-1, 1]) { path(x, F.l([[0.1, 0.14, 1.06, 1], [0.3, 0.52, 1.0], [0.62, 0.72, 0.78], [0.98, 0.78, 0.36, 1], [0.92, 0.36, 0.55], [0.62, 0.06, 0.88], [0.34, 0.02, 1.02]].map((q) => [q[0] * s, ...q.slice(1)]))); x.fillStyle = '#0c0216'; x.fill(); x.lineWidth = 5; x.strokeStyle = css(SL[1]); x.stroke(); x.save(); x.clip(); const c = F.p(0.5 * s, 0.34, 0.92), u = F.u(0.5 * s, 0.34, 0.9), g = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], u * 0.46); [['#ffffff', 0], ['#ffc0dc', 0.22], ['#ff2f86', 0.5], ['rgba(150,0,70,.75)', 0.8], ['rgba(40,0,30,0)', 1]].forEach(([v, t]) => g.addColorStop(t, v)); x.fillStyle = g; x.fillRect(c[0] - u, c[1] - u, u * 2, u * 2); x.beginPath(); x.ellipse(c[0] - u * 0.03, c[1], u * 0.055, u * 0.24, 0.1, 0, 7); x.fillStyle = '#1a0010'; x.fill(); x.restore(); ink(x, F.l([[0.04, 0.1, 1.12], [0.32, 0.56, 1.04], [0.66, 0.78, 0.8], [1.04, 0.84, 0.32]].map((q) => [q[0] * s, ...q.slice(1)])), 13, css(SL[0]), 0.6, 0.2); } }, { ol: 0, sh: 0 });
  for (const s of [-1, 1]) { const c = F.p(0.5 * s, 0.34, 0.95); glow(S.x, c[0], c[1], 95, '#ff3a8a', 0.75); }
  maw(S, F.sub([0, -0.62, 1.12], 0, 8, 0, 1), 1.02, 0.52, { cols: SL, rim: RIM, throat: ['#14000c', '#6a0a34', '#e03a7a', '#4a0a30'], smile: 0.3, n: 13, tw: 0.085, bulge: 0.42, seed: 6, lip: 0.085 });
  // 顔に垂れるしずく
  S.layer((x) => { for (const [a, b, z, l, w] of [[-0.98, 0.15, 0.72, 0.75, 0.13], [-0.75, -0.9, 0.95, 0.7, 0.12], [0.55, -0.95, 1.0, 0.95, 0.15], [1.0, 0.1, 0.6, 0.9, 0.14], [0.1, -1.05, 1.2, 0.5, 0.1]]) { const p = F.p(a, b, z), u = F.u(a, b, z); drip(x, p[0], p[1], l * u, w * u, sk(p[0], p[1])); } }, { ol: 2.4, sh: 0.5 });
  // ---- 傾いた冠：縁から粘液があふれる
  { const K = F.sub([0.08, 1.02, 0.12], 0, -8, 13, 1.02), arc = (k, y, a0 = 198, a1 = -18) => Array.from({ length: 9 }, (_, i) => { const a = lerp(a0, a1, i / 8) * D2R; return [Math.cos(a) * k, y, Math.sin(a) * k * 0.9]; });
    S.layer((x) => { path(x, K.l([...arc(0.86, 0.45), ...arc(0.86, 0.45, -18, -162)])); x.fillStyle = '#5a0a2a'; x.fill(); }, { ol: 2 });
    crown(S, K.l(arc(0.98, 0.1)), 19, [[0.02, 95, 14, -20], [0.2, 80, 12, -12], [0.36, 118, 16, -6], [0.54, 150, 19, 2], [0.72, 118, 16, 10], [0.86, 80, 12, 16], [0.98, 95, 14, 24]], GOLD, [[0.3, 0.75, '#3ac8ff'], [0.53, 1.15, '#ff2a6a'], [0.76, 0.75, '#5aff9a']]);
    S.layer((x) => { for (const [t, l, w] of [[1, 0.3, 0.12], [3, 0.42, 0.14], [5, 0.24, 0.1], [7, 0.5, 0.13]]) { const p = K.p(...arc(1.02, -0.06)[t]), u = K.u(0, 0, 0.9); drip(x, p[0], p[1], l * u, w * u, sk(p[0], p[1])); } }, { ol: 2.2, sh: 0.5 }); }
  // ---- 伸ばす腕（画面の左）：手前へ
  goo([[[-1.1, 2.35, 0.3, 0.6], [-2.4, 1.7, 1.4, 0.48], [-3.2, 1.75, 2.3, 0.36], [-3.55, 1.95, 2.65, 0.34]]], { gain: 1.04, k: 10, bumps: [[[-2.3, 2.1, 1.8], [-2.32, 2.1, 1.8], 0.2, 0.16]] }); drips(hnd([-3.65, 2.05, 2.8], [-34, 26, 26], 1.06, 1), 44);
  S.layer((x) => { for (const [a, b, z, l, w] of [[-1.9, 1.75, 1.7, 0.7, 0.14], [-2.5, 1.4, 1.9, 0.8, 0.17], [-3.0, 1.45, 2.3, 0.55, 0.12]]) { const p = R.p(a, b, z), u = R.u(a, b, z); drip(x, p[0], p[1], l * u, w * u, sk(p[0], p[1])); } }, { ol: 2.6, sh: 0.5 });
  // 飛び散るしずく
  S.layer((x) => { for (let i = 0; i < 16; i++) { const a = (200 + r() * 140) * D2R, k = 300 + r() * 110, X = 505 + Math.cos(a) * k, Y = 560 + Math.sin(a) * k, q = 4 + r() * 11; x.beginPath(); x.arc(X, Y, q, 0, 7); const g = x.createRadialGradient(X - q * 0.4, Y - q * 0.4, 0, X, Y, q); g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, css(tone(IN, 0.7))); g.addColorStop(1, css(SL[1])); x.fillStyle = g; x.fill(); } }, { ol: 2.4, sh: 0 });
  return S.finish({ edge: '#d8b0ff', edgeA: 0.7, glow: [[510, 520, 480, '#6a2ae0', 0.4]] });
}
