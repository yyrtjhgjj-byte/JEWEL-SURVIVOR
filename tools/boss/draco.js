// 赤い竜（黙示録 12 章 3・4 節「七つの頭と十の角、その頭に七つの冠」。尾は天の星の三分の一を引き落とす）。ゲヘナ・ドラゴンが変身した姿なので、
// 同じ太い四つ足と、溶岩の割れ目・金の飾りを受け継ぐ。角はまん中と両端の頭が 2 本、ほかが 1 本（合わせて 10 本）。
// 首は 1 本ずつ動かすので、部品に分けて書き出す：draco（全身。図鑑・影）、dracobody（体）、dracowing（左の翼）、draconeck（首の帯。0 背・1 腹）、
// dracohead（横顔。左向き。0 角 2 本・1 その口を開く・2 角 1 本・3 その口を開く）、dracoface（正面。0 ふだん・1 口を開く）、
// dracocrown（冠。頭の絵に重ねる。0 角 2 本の横顔・1 正面・2 角 1 本の横顔）
import { D2R, W, Scene, canvas, paint, path, horn, scales, glow, gem, ink, css, tone, lerp, clamp, rng, curve, GOLD } from './kit.js';
import { Rig, V, form, seam, cuff } from './rig.js';
import { scaly, spikes } from './parts.js';
import { dragonHead, dragonWing, drakeFoot, plates } from './dragon.js';
import { above, wrap } from './fafnir.js';
import { lava } from './gehenna.js';
import { even, tube, flipFor } from '../../js/neck.js';
import { HEADS, ORDER, neckOf, drawNeck, drawHead, drawWing, drawBody, tailLine, tailWid } from '../../js/draco-body.js';

const SC = ['#0a0103', '#3a040a', '#8e0f16', '#de2c1e', '#ff9a68'], BL = ['#1c0a04', '#70340a', '#c88428', '#ffd070', '#fff8d8'], WG = ['#08020c', '#2c0618', '#7c0c1e', '#e23a1c', '#ffc878'];
const HN = ['#140804', '#6a3c16', '#d8a850', '#fff2cc'], RIM = '#ffa066', EYE = ['#fffbe0', '#ffd040', '#ff5a00'];

// ---------------------------------------------------------------- 冠
// 頭の座標系 R の上に載る金の冠。c 輪の中心、r 半径、t 前後の傾き（度）、n 山の数、col 石の色。mid() は輪の奥と手前の間に描くもの（冠を貫く角）
export function crown(S, R, o = {}) {
  const { c = [0, 0.5, -0.14], r = 0.46, t = -10, n = 10, h = 0.2, up = 0.74, col = '#ff2038', mid } = o, vw = R.view(), ct = Math.cos(t * D2R), st = Math.sin(t * D2R);
  const P = (a, k, y) => { const X = Math.sin(a) * r * k, Z = Math.cos(a) * r * k; return [c[0] + X, c[1] + y * ct - Z * st, c[2] + y * st + Z * ct]; }, N = (a) => [Math.sin(a), 0, Math.cos(a)], face = (a) => V.dot(N(a), vw), u = R.u(...c);
  const M = 84, A = Array.from({ length: M + 1 }, (_, i) => (i / M) * 6.28319), lit = (a, k = 0) => clamp(0.46 + 0.34 * Math.sin(a * 1 - 0.9) + 0.18 * Math.sin(a * 5 + 1) + k);
  // 帯（輪の一部）と、その上の山
  const band = (x, on, k, dim) => { for (let i = 0; i < M; i++) { const a = A[i], b = A[i + 1], m = (a + b) / 2; if (on(m)) { path(x, R.l([[...P(a, k, 0), 1], [...P(b + 0.02, k, 0), 1], [...P(b + 0.02, k * 1.07, h), 1], [...P(a, k * 1.07, h), 1]])); x.fillStyle = css(tone(GOLD, lit(m, dim))); x.fill(); } } };
  // 山：いばらのように反った刃。1 本おきに高い
  const peak = (x, a, i, dim) => {
    const tall = up * (i % 2 ? 0.62 : 1), w = 2.1 / n * r * u, l = R.l([P(a, 1.05, h * 0.5), P(a, 1.12, h + tall * 0.42), P(a, 1.42, h + tall)]);
    horn(x, l, w, GOLD, { lw: 2.4, lum: 0.02 + dim, pow: 0.86 });
  };
  const pk = Array.from({ length: n }, (_, i) => (i / n) * 6.28319 + (o.ph || 0)), back = (a) => face(a) <= 0.02, front = (a) => face(a) > -0.02;
  S.layer((x) => { pk.forEach((a, i) => { if (back(a)) peak(x, a, i, -0.26); }); band(x, back, 1, -0.36); }, { ol: o.ol ?? 3, sh: 0 });
  if (mid) mid();
  S.layer((x) => {
    pk.map((a, i) => [a, i]).filter(([a]) => front(a)).sort((a, b) => face(a[0]) - face(b[0])).forEach(([a, i]) => peak(x, a, i, 0.04));
    band(x, front, 1, 0);
    // 縁の筋と、帯の石（山の下ごとに、赤と青を交互に）
    for (const y of [0.015, h - 0.015]) { const l = A.filter(front).map((a) => R.p(...P(a, 1 + 0.07 * (y / h), y))), i = l.findIndex((q, j) => j && Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) > u * 0.2), s = i > 0 ? [...l.slice(i), ...l.slice(0, i)] : l; ink(x, s, u * 0.05, css(GOLD[0], 0.85), 0.8, 0.8); ink(x, s.map((q) => [q[0], q[1] - u * 0.012]), u * 0.026, css(GOLD[4]), 0.7, 0.7); }
    pk.filter((a) => face(a) > 0.1).forEach((a, i) => { const p = R.p(...P(a, 1.06, h * 0.5)), q = Math.max(0.35, face(a)); gem(x, p[0], p[1], u * 0.078 * q, u * 0.085, Math.abs(Math.sin(a)) < 0.3 || i % 2 === 0 ? col : '#3ad0ff', { set: '#ffe08a', a: 0.6 }); });
  }, { ol: o.ol ?? 3, sh: 0.5, shB: 6, shX: 3, shY: 6 });
}

// ---------------------------------------------------------------- 頭
const HEAD = { cols: SC.map((_, i) => tone(SC, Math.min(1, i * 0.25 + (i ? 0.05 : 0)))), under: BL, horns: HN, eye: EYE, rim: RIM, breath: ['#fffdf0', '#ffb020', '#7a1002', '#1a0202'], glow: 0.5, size: 13, finned: true, eyeGlow: 0.45 };
const M2 = (l, s) => l.map((q) => [q[0] * s, ...q.slice(1)]);
const HORN2 = [[0.3, 0.4, -0.12], [0.5, 0.86, -0.85], [0.66, 1.16, -1.75], [0.62, 1.86, -2.55]], HORNF = [[0.32, 0.34, 0.0], [0.98, 0.52, -0.3], [1.5, 1.0, -0.55], [1.42, 1.9, -0.7]], HORN1 = [[0, 0.42, 0.02], [0, 1.0, -0.36], [0, 1.62, -1.02], [0, 2.4, -1.66]];
const horns = (S, R, two, L2 = HORN2) => { const u = R.u(0, 0.4, 0), near = V.dot([1, 0, 0], R.view()) > 0 ? 1 : -1; for (const s of two ? [-near, near] : [0]) S.layer((x) => horn(x, R.l(two ? M2(L2, s) : HORN1), (two ? 0.17 : 0.2) * u, HN, { lw: 3.4, ribs: two ? 13 : 15, lum: (s === near || !two ? 0.1 : -0.04), pow: 0.72 }), { ol: 3, sh: 0.6, shB: 7 }); };
// 横顔：斜め前から。首とつながる所 DJ のまわりで回して貼る
export const DJ = [628, 566];
const sideRig = () => new Rig({ yaw: -57, pitch: 14, k: 158, c: DJ, at: [0, -0.15, -0.55], eye: 26 });
export function dracohead(n = 0) {
  const S = new Scene(), R = sideRig(), two = n < 2, open = n % 2;
  { const b = [[0, -0.75, -2.5, 0.62], [0, -0.42, -1.4, 0.6], [0, -0.1, -0.5, 0.48]], sp = spikes(R, b, [0.2, 0.42, 0.64, 0.84].map((t) => [t, 0, 0.42, 0.1]), { cols: HN, ref: [0, 1, 0], ribs: 0, lum: 0.06, lean: -0.6 }); sp.back(S);
    scaly(S, form(R, [b], { k: 9, th: 10 }), SC, { rim: RIM, size: 25, over: (x, f) => { lava(x, f, 0.8, 2.6); plates(x, R, f, b, [0, -1, 0.1], 46, 9, BL, { gain: 1, rim: '#ffd0a0' }); } }); sp.front(S); }
  horns(S, R, two);
  dragonHead(S, R, { ...HEAD, jaw: open ? 44 : 15 });
  // のどの奥の火
  { const m = R.p(0, open ? -0.42 : -0.36, open ? 0.95 : 1.5), u = R.u(0, 0, 1.2); glow(S.x, m[0], m[1], u * (open ? 0.85 : 0.5), '#ff7a1c', open ? 0.8 : 0.4); }
  const c = S.finish({ fit: false, edge: '#ffd0a8', edgeA: 0.6, glow: [] }), x = c.getContext('2d'), m = canvas(), y = m.getContext('2d'), e = R.p(0, -0.55, -2.15), f = R.p(0, -0.36, -1.3), g = y.createLinearGradient(f[0], f[1], e[0], e[1]);
  // 首のほうの端だけを、帯に溶けるように消す（角は残す）
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); y.fillStyle = g; y.fillRect(f[0] - 40, f[1] - 122, 420, 300); x.globalCompositeOperation = 'destination-out'; x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-over';
  return c;
}
// 正面の顔：少し上から見下ろす。首は奥（上）へのびる
export const DF = [500, 392];
const faceRig = (n) => new Rig({ yaw: 0, pitch: n ? 10 : 24, k: 158, c: [500, 452], at: [0, 0, 0], eye: 15 });
export function dracoface(n = 0) {
  const S = new Scene(), R = faceRig(n), H = R.sub([0, -0.05, -0.1], 0, n ? 4 : -4, 0, 1.06);
  { const b = [[0, 1.5, -3.0, 0.74], [0, 0.66, -1.7, 0.74], [0, 0.05, -0.6, 0.56]]; scaly(S, form(R, [b], { k: 9, th: 10 }), SC, { rim: RIM, size: 25, gain: 1, over: (x, f) => lava(x, f, 0.8, 2.6) }); }
  horns(S, H, true, HORNF);
  dragonHead(S, H, { ...HEAD, jaw: n ? 54 : 16, size: 12 });
  { const m = H.p(0, n ? -0.6 : -0.42, 1.8), u = H.u(0, 0, 1.6); glow(S.x, m[0], m[1], u * (n ? 0.9 : 0.5), '#ff7a1c', n ? 0.7 : 0.4); glow(S.x, m[0], m[1], u * 0.3, '#fff0b0', n ? 0.7 : 0.3); }
  const c = S.finish({ fit: false, edge: '#ffd0a8', edgeA: 0.6, glow: [] }), x = c.getContext('2d'), m = canvas(), y = m.getContext('2d'), g = y.createLinearGradient(0, 60, 0, 215);
  g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(368, 0, 264, 215); x.globalCompositeOperation = 'destination-out'; x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-over';
  return c;
}
export function dracocrown(n = 0) {
  const S = new Scene(), front = n === 1, R = front ? faceRig(0) : sideRig(), H = front ? R.sub([0, -0.05, -0.1], 0, -4, 0, 1.06) : R;
  crown(S, H, { mid: n === 2 ? () => horns(S, R, false) : null, ph: front ? 0 : 0.12, c: n === 2 ? [0, 0.5, -0.06] : [0, 0.5, -0.14] });
  return S.finish({ fit: false, edge: '#fff0c0', edgeA: 0.7, glow: [] });
}

// ---------------------------------------------------------------- 首の帯（横は端がつながる）。0 背：赤い鱗に溶岩の割れ目と背のとげ、1 腹：金の板
const PERIOD = 800, SCALE = (n) => PERIOD / n / 0.93;
export function draconeck(n = 0) {
  const S = new Scene(), R = above(100, [500, 500]), tube = (w) => form(R, [[[0, 0, -9, w], [0, 0, 0, w], [0, 0, 9, w]]], { k: 9, th: 10 });
  if (!n) {
    scaly(S, tube(1.5), SC, { rim: RIM, size: SCALE(20), gain: 1.02, ol: 4 });
    // 割れ目：1 周期でつながるように、同じ形を 1 周期ずらして重ねる
    { const x = S.x, r = rng(12); x.save(); x.globalCompositeOperation = 'source-atop'; for (const [w, col, a] of [[15, '#e8480a', 0.35], [6, '#ff9420', 0.95], [2.4, '#fff0b0', 1]]) for (const [px, py, sd] of [[60, 440, 1], [330, 548, 5], [560, 452, 9], [700, 560, 13]]) { const q = rng(sd), L = [[px, py]]; for (let k = 0; k < 5; k++) L.push([L[k][0] + 26 + q() * 26, L[k][1] + (q() - 0.5) * 58]); for (const d of [-PERIOD, 0, PERIOD]) ink(x, L.map(([a, b]) => [a + d, b]), w, css(col, a), 0.3, 0.2); } x.restore(); void r; }
    // 背のとげ：進む向きと逆へ寝る
    S.layer((x) => { for (let k = -1; k < 11; k++) { const px = k * 100 + 50; horn(x, [[px + 26, 500], [px - 14, 497], [px - 52, 500]], 15, HN, { lw: 2.6, lum: 0.1, pow: 0.9 }); } }, { ol: 3, sh: 0.6, shB: 7 });
  } else {
    const H = 108, N = 12, w = PERIOD / N;
    scaly(S, tube(1.5), SC, { rim: RIM, size: SCALE(20), gain: 1, ol: 4 });
    S.layer((x) => {
      for (let i = -2; i < 18; i++) {
        const px = i * w, bow = 16, edge = (d) => { x.moveTo(px + d, 500 - H); x.quadraticCurveTo(px + d + bow * 2, 500, px + d, 500 + H); };
        x.beginPath(); edge(0); x.lineTo(px + w + 3, 500 + H); x.quadraticCurveTo(px + w + 3 + bow * 2, 500, px + w + 3, 500 - H); x.closePath();
        const g = x.createLinearGradient(0, 500 - H, 0, 500 + H); [0.62, 0.86, 0.62, 0.38, 0.16].forEach((t, k) => g.addColorStop(k / 4, css(tone(BL, t)))); x.fillStyle = g; x.fill();
        x.save(); x.clip(); const q = x.createLinearGradient(px + bow, 0, px + bow + w, 0); q.addColorStop(0, 'rgba(40,10,0,.74)'); q.addColorStop(0.4, 'rgba(40,10,0,.1)'); q.addColorStop(0.84, 'rgba(255,240,200,.05)'); q.addColorStop(1, 'rgba(255,240,200,.45)'); x.fillStyle = q; x.fillRect(px - 20, 500 - H, w + 60, H * 2);
        x.restore(); x.lineWidth = 5; x.strokeStyle = css(BL[0]); x.beginPath(); edge(0); x.stroke();
      }
      for (const s of [-1, 1]) { x.lineWidth = 7; x.strokeStyle = css(BL[0]); x.beginPath(); x.moveTo(-10, 500 + s * H); x.lineTo(W + 10, 500 + s * H); x.stroke(); }
    }, { ol: 2.6, sh: 0.5, shB: 6 });
  }
  return wrap(S.finish({ fit: false, edge: '#ffd0a8', edgeA: 0.6, glow: [] }));
}

// ---------------------------------------------------------------- 体（正面）
export const bodyRig = () => new Rig({ yaw: 0, pitch: 9, k: 54, c: [500, 600], at: [0, 4.6, 0], eye: 22 });
// 首の付け根 7 か所：[x, y, z, 太さ, 外へ倒れる角度]
export const NECKS = [[-3.75, 6.35, -0.5, 0.74, -58], [-2.95, 7.25, -0.45, 0.76, -38], [-1.62, 7.85, -0.2, 0.8, -17], [0, 7.75, 0.55, 0.98, 0], [1.62, 7.85, -0.2, 0.8, 17], [2.95, 7.25, -0.45, 0.76, 38], [3.75, 6.35, -0.5, 0.74, 58]];
const stub = ([x, y, z, w, a]) => { const d = [Math.sin(a * D2R), Math.cos(a * D2R), 0.05]; return [[x - d[0] * 1.5, y - d[1] * 1.5, z, w * 1.35], [x - d[0] * 0.6, y - d[1] * 0.6, z, w * 1.12], [x, y, z, w], [x + d[0] * 0.5, y + d[1] * 0.5, z, w]]; };
export function dracobody() {
  const S = new Scene(), R = bodyRig(), VN = [0, -0.35, 0.94];
  const sc = (b, g = 1, o = {}) => scaly(S, form(R, b, { k: o.k || 10, th: o.th || 10, bumps: o.bumps }), SC, { rim: RIM, size: 10, gain: g, ol: 4, ...o, over: (x, f) => { lava(x, f, o.lava ?? 1, 1.15); if (o.over) o.over(x, f); } });
  const skin = (x, m, g = 1) => { paint(x, m, SC, { gain: g * 0.7, rim: RIM }); scales(x, m, { size: 7, gap: 6.6, cols: () => SC, dir: m.dir, rim: RIM, gain: g }); };
  const foot = (at, yaw, k, g) => drakeFoot(S, R, at, yaw, k, skin, { cols: HN, gain: g });
  const stones = (n, w, h, col) => (x, a, b) => { const N = Math.min(a.length, b.length), at = (l, t) => { const i = Math.min(l.length - 2, Math.floor(t * (l.length - 1))), f = t * (l.length - 1) - i; return [lerp(l[i][0], l[i + 1][0], f), lerp(l[i][1], l[i + 1][1], f)]; }; if (N < 2) return; for (let i = 0; i < n; i++) { const t = 0.12 + (i / Math.max(1, n - 1)) * 0.76, p = at(a, t), q = at(b, t), e = Math.sin(t * Math.PI) * 0.45 + 0.6; gem(x, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, w * e, h, col[i % col.length], { set: '#ffe08a', a: 0.6 }); } };
  glow(S.x, 500, 470, 440, '#ff3a14', 0.34);
  // ---- 後ろ足：座って左右へ張り出した太もも
  const hind = (s) => { const A = [[1.7 * s, 2.2, -1.7, 1.5], [3.15 * s, 2.25, -0.6, 1.34], [3.6 * s, 1.1, 0.1, 0.9], [3.4 * s, 0.7, 0.0, 0.64]], g = s > 0 ? 0.86 : 0.8;
    sc([A], g, { bumps: [...seam([[2.4 * s, 3.6, -0.8], [3.6 * s, 3.1, 0.1], [4.2 * s, 2.0, 0.4]], 0.18, -0.24), ...seam([[2.2 * s, 3.0, 0.0], [3.2 * s, 2.5, 0.7], [3.7 * s, 1.6, 1.0]], 0.15, -0.2)] }); foot([3.6 * s, 0.5, 0.45], 30 * s, 1.06, g); };
  hind(-1); hind(1);
  // ---- 首の付け根：外の首 → 内の首。胴より奥
  const collar = (N, g) => { const b = stub(N); sc([b], g, { lava: 0.6, k: 7, over: (x, f) => plates(x, R, f, b, [0, -0.2, 1], 38, 8, BL, { gain: 0.8 * g, rim: RIM }) }); };
  for (const i of [0, 6, 1, 5, 2, 4]) collar(NECKS[i], 0.84);
  // ---- 胴：蛇腹はのどから腹の真ん中だけで、肩との間に鱗の帯を残す
  const trunk = [[0, 1.6, -1.9, 1.95], [0, 2.8, -1.1, 2.2], [0, 4.2, -0.2, 2.3], [0, 5.5, 0.5, 2.3], [0, 6.7, 0.65, 1.62], [0, 7.75, 0.55, 1.02], [0, 8.2, 0.5, 0.98]], yoke = [[-3.5, 5.75, -0.5, 0.95], [-2.3, 6.3, -0.15, 1.3], [0, 6.6, 0.1, 1.55], [2.3, 6.3, -0.15, 1.3], [3.5, 5.75, -0.5, 0.95]];
  const rib = [5.0, 4.0, 3.0].flatMap((y) => [-1, 1].flatMap((s) => seam([[2.1 * s, y + 0.5, 0.2], [2.0 * s, y, 1.2], [1.35 * s, y - 0.45, 1.8]], 0.16, -0.24))), pec = [-1, 1].flatMap((s) => [...seam([[0.5 * s, 6.9, 1.5], [1.7 * s, 6.6, 1.2], [2.9 * s, 6.3, 0.6]], 0.2, -0.26), ...seam([[0.7 * s, 5.8, 2.5], [1.7 * s, 5.5, 2.2], [2.5 * s, 5.5, 1.3]], 0.2, -0.28)]);
  sc([trunk, yoke], 1, { k: 13, th: 14, bumps: [...rib, ...pec], over: (x, m) => plates(x, R, m, trunk, [0, -0.35, 0.94], 31, 30, BL.map((c, i) => (i ? tone(BL, Math.min(1, i * 0.25 + 0.16)) : c)), { gain: 1.45, rim: RIM }) });
  // 首輪：付け根ごとに金の輪
  for (const i of [0, 6, 1, 5, 2, 4]) cuff(S, R, stub(NECKS[i]), 0.66, 0.84, GOLD, { ref: [0, 0, 1], w: 1.14, trim: 4, gain: 0.92, deco: stones(3, 6, 8, ['#ff2038', '#ffb020', '#ff2038']) });
  cuff(S, R, trunk, 0.83, 0.93, GOLD, { ref: VN, w: 1.14, trim: 5, deco: stones(5, 10, 13, ['#ff2038', '#ffb020', '#ff2038', '#ffb020', '#ff2038']) });
  // ---- 前足：脇腹の肩から、まっすぐ下りて踏ん張る太い柱
  const fore = (s) => { const X = 2.85 * s, A = [[X, 5.5, 0.35, 1.12], [X + 0.35 * s, 4.4, 0.45, 1.04], [X + 0.25 * s, 3.1, 0.95, 0.76], [X, 2.0, 1.6, 0.6], [X, 1.25, 1.8, 0.62]], g = s > 0 ? 1 : 0.94;
    sc([A], g, { k: 9, bumps: [...seam([[X - 0.25 * s, 6.4, 1.1], [X + 0.6 * s, 5.5, 1.35], [X + 0.95 * s, 4.3, 1.2]], 0.18, -0.26), ...seam([[X - 0.4 * s, 5.5, 1.45], [X + 0.15 * s, 4.6, 1.55], [X + 0.35 * s, 3.6, 1.55]], 0.16, -0.22), ...seam([[X + 0.55 * s, 3.3, 1.45], [X + 0.35 * s, 2.6, 1.95], [X + 0.25 * s, 1.9, 2.2]], 0.12, -0.16)] });
    cuff(S, R, A, 0.6, 0.78, GOLD, { ref: [0, 0, 1], w: 1.2, trim: 5, gain: g, deco: stones(4, 8, 12, ['#ff2a4a', '#2ad0ff', '#ff2a4a', '#40e080']) }); foot([X, 0.76, 2.15], 8 * s, 1.36, g); };
  fore(-1); fore(1);
  // ---- 胸の大きな紅玉（ゲヘナ・ドラゴンの首飾りの石）
  { const p = R.p(0, 6.2, 2.35), w = R.u(0, 6.2, 2.35) * 1.15;
    S.layer((x) => { path(x, [[p[0] - w * 0.62, p[1] - w * 0.42, 1], [p[0], p[1] - w * 0.6], [p[0] + w * 0.62, p[1] - w * 0.42, 1], [p[0] + w * 0.5, p[1] + w * 0.26], [p[0], p[1] + w * 0.95, 1], [p[0] - w * 0.5, p[1] + w * 0.26]]); const g = x.createLinearGradient(p[0] - w * 0.6, p[1] - w * 0.6, p[0] + w * 0.5, p[1] + w * 0.8); [0.95, 0.7, 0.36, 0.62, 0.3].forEach((t, i) => g.addColorStop(i / 4, css(tone(GOLD, t)))); x.fillStyle = g; x.fill(); gem(x, p[0], p[1] + w * 0.02, w * 0.36, w * 0.44, '#ff1a34', { set: '#fff0b0', a: 0.9 }); }, { ol: 3.4, sh: 0.7 });
    glow(S.x, p[0], p[1], w * 1.5, '#ff3a2a', 0.45); }
  return S.finish({ fit: false, edge: '#ffd0a8', edgeA: 0.7, glow: [[500, 470, 460, '#e0301a', 0.26]] });
}
// 付け根の場所（画像の幅を 1 とした値と、太さの半分）。js/draco.js に写す
export const sockets = () => { const R = bodyRig(); return NECKS.map((N) => { const q = stub(N)[2], p = R.p(...q); return [p[0] / W, p[1] / W, p[2] / W].map((v) => +v.toFixed(4)); }); };

// ---------------------------------------------------------------- 翼（左。肩は右下）。膜は、星の見える夜空
export const WS = [900, 640];
export function dracowing() {
  const S = new Scene();
  dragonWing(S, WS, [716, 430], [560, 196], [[[470, 66], [392, 18]], [[322, 96], [148, 62]], [[214, 214], [22, 266]], [[232, 372], [40, 508]], [[352, 520], [196, 730]]], [820, 800], WG, SC, { lum: 0.5, d: 1, rim: RIM, claw: HN, stars: 1, seed: 11 });
  // 翼の金の輪
  return S.finish({ fit: false, edge: '#ffd0a8', edgeA: 0.7, glow: [] });
}

// ---------------------------------------------------------------- 尾の先：金の穂先と炎
export function tailTip(x, px, py, a, k) {
  x.save(); x.translate(px, py); x.rotate(a);
  const path0 = () => { x.beginPath(); x.moveTo(-6 * k, -5 * k); x.lineTo(-2 * k, -15 * k); x.quadraticCurveTo(16 * k, -9 * k, 44 * k, 0); x.quadraticCurveTo(16 * k, 9 * k, -2 * k, 15 * k); x.lineTo(-6 * k, 5 * k); x.closePath(); };
  path0(); x.lineWidth = 7 * k; x.lineJoin = 'round'; x.strokeStyle = '#05020a'; x.stroke(); const g = x.createLinearGradient(0, -14 * k, 0, 14 * k); [0.95, 0.72, 0.4, 0.2].forEach((t, i) => g.addColorStop(i / 3, css(tone(GOLD, t)))); x.fillStyle = g; x.fill(); x.beginPath(); x.moveTo(0, 0); x.lineTo(40 * k, 0); x.strokeStyle = '#fff6d0'; x.lineWidth = 1.6 * k; x.stroke(); x.restore();
}
// 全身（図鑑・影・カード）：部品を、ラン中と同じ構えに組む
const WORLD = 720;
export function draco() {
  const c = canvas(), x = c.getContext('2d'), V = { z: W / WORLD, ex: 0, ey: 0 }, cx = WORLD * 0.49, cy = WORLD * 0.6, q = 1.02;
  const I = { body: dracobody(), wing: dracowing(), back: draconeck(0), belly: draconeck(1), head: [0, 1, 2, 3].map(dracohead), face: [0, 1].map(dracoface), crown: [0, 1, 2].map(dracocrown) };
  x.imageSmoothingQuality = 'high';
  glow(x, 500, 500, 480, '#ff3a14', 0.3);
  x.setTransform(V.z, 0, 0, V.z, 0, 0);
  for (const s of [-1, 1]) drawWing(x, I, cx, cy, q, s, 0);
  { const L = even(tailLine(cx, cy, q), 9 * q), m = L.length - 1; tube(x, L, I.back, tailWid(q), V, { step: 9 * q, flip: flipFor(L[m >> 1][2]) }); tailTip(x, L[m][0], L[m][1], L[m][2], 1.1); }
  const OFF = [[-4, 4, 0.05], [6, -6, -0.05], [-6, 4, 0.1], [0, 0, 0], [4, 6, -0.08], [-6, -4, 0.06], [2, 6, -0.04]], N = (i) => neckOf(i, cx, cy, q, { ox: OFF[i][0], oy: OFF[i][1], oa: OFF[i][2] });
  for (const i of ORDER) { const L = N(i); drawNeck(x, I, i, L, q, V); drawHead(x, I, i, L, q, V, { oa: OFF[i][2], open: i % 3 === 0 }); }
  const L = N(3); drawNeck(x, I, 3, L, q, V);
  drawBody(x, I, cx, cy, q);
  drawHead(x, I, 3, L, q, V, { open: true });
  return c;
}
