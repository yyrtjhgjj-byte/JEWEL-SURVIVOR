// ニーズヘッグ：世界樹の根をかじり、死者の血をすする竜。最後の節では「輝く蛇」と呼ばれ、羽に死者を乗せて飛ぶ（『巫女の予言』39・66）。
// 翼は膜ではなく羽（í fjöðrum）。足の記述はないので付けない。色は、根の底の闇の黒に、死者の青白さ。
// ラン中は体をくねらせて動かすので、部品に分けて書き出す：nidhogg（0 全身。図鑑と影）、nidbody（体の帯・真上から。右が頭の側。横は端がつながる）、
// nidhead（真上から。右が鼻先）、nidface（こちらを向いた顔。0 ふだん・1 口を開く）、nidwing（右の翼・真上から。根もとが左、下が尾の側。0 死者を乗せている・1 降ろしたあと）、
// nideagle（大鷲。0 体・1 右の翼。頭が上）、nidroot（世界樹の根。0〜2 かじられた深さ）
import { W, D2R, Scene, canvas, paint, horn, glow, css, tone, mix, lerp, clamp, rng, ink, path, curve, feather, fbm, noise, ribbon } from './kit.js';
import { Rig, V, form } from './rig.js';
import { scaly } from './parts.js';
import { dragonHead } from './dragon.js';
import { above, wrap } from './fafnir.js';
import { plume, plumage, birdHead } from './bird.js';
import { even, tube, headAt, flipFor } from '../../js/neck.js';

const SC = ['#010206', '#0a101e', '#1e2d4c', '#46669c', '#a8d0f6'], BL = ['#0a0c14', '#39424f', '#8b98a6', '#d3dde4', '#ffffff'];
const FE = ['#010207', '#0b0f1e', '#1d2745', '#46608f', '#b4d6ff'], HN = ['#0c0a10', '#4a4250', '#a89c9c', '#eee4d4', '#ffffff'];
const DEAD = ['#101a24', '#3a5668', '#8fb8c4', '#d8f2f4', '#ffffff'], EYE = ['#ffffff', '#7ffcff', '#0a6a9a'], RIM = '#8fd8ff';
const AU = ['#160a02', '#5a3208', '#b87a20', '#f4c860', '#fff6d0'], AW = ['#1c1006', '#6a4418', '#c49444', '#f6dc98', '#ffffff'];
const BARK = ['#050405', '#1a1412', '#3a2e28', '#6c5846', '#b09a7c'], WOOD = ['#2a1006', '#8a4a1c', '#dc9a4c', '#ffdca0', '#ffffff'];

// ---------------------------------------------------------------- 体の帯
const PERIOD = 800;
export function nidbody() {
  const S = new Scene(), R = above(100, [500, 500]);
  // 両側に、青白い腹の板がのぞく
  S.layer((x) => { for (const s of [-1, 1]) for (let i = -1; i < 26; i++) { const px = i * 40 + 10, py = 500 + s * 136; ink(x, [[px + 24, py - s * 14], [px + 4, py + s * 17], [px - 28, py - s * 8]], 32, css(tone(BL, 0.42 + 0.2 * (s < 0 ? 1 : -0.5))), 0.7, 0.4); } }, { ol: 3 });
  scaly(S, form(R, [[[0, 0, -9, 1.36], [0, 0, 0, 1.36], [0, 0, 9, 1.36]]], { k: 9, th: 10 }), SC, { rim: RIM, size: PERIOD / 20 / 0.93, gain: 1.06, ol: 4 });
  // 背すじに沿って、黒い羽が尾の側へ寝る
  S.layer((x) => { for (let i = 27; i >= -2; i--) for (const k of [-1, 1, 0]) { const px = i * 40 + (k ? 20 : 0); feather(x, px, 500 + k * 30, Math.PI + k * -0.34, 118 - Math.abs(k) * 22, 34, FE, { lum: 0.5 - k * 0.12 + ((((i % 20) + 20) % 20) % 3) * 0.03, seed: (((i % 20) + 20) % 20) * 5 + k + 40, lw: 2.4, bend: k * 0.12, tip: '#6fb4ff', tipA: 0.35 }); } }, { ol: 2.4, sh: 0.7, shB: 8 });
  return wrap(S.finish({ fit: false, edge: '#bfe8ff', edgeA: 0.55, glow: [] }));
}
// ---------------------------------------------------------------- 頭
const M = (l, s) => l.map((q) => [q[0] * s, ...q.slice(1)]);
// 頭の部品。R は頭の座標系（z が鼻先）。top は真上から見る形
function skull(S, H, o) {
  const r = rng(5), u0 = H.u(0, 0, 0);
  const mane = (n, zb, l0, lum, y) => S.layer((x) => { for (let i = 0; i < n; i++) { const k = ((i * 7) % n) / (n - 1) * 2 - 1, at = [k * 0.6, y - Math.abs(k) * 0.42, zb + Math.abs(k) * 0.3]; plume(x, H, at, [k * 1.0 + (r() - 0.5) * 0.24, o.top ? 0.1 : 0.55 - Math.abs(k) * 0.5, -0.85], l0 * (0.78 + r() * 0.4) * (1 - Math.abs(k) * 0.15), 0.3, FE, { lum: lum + (r() - 0.5) * 0.14 - k * 0.07, lw: 2.4, bend: k * -0.2, tip: '#6fb4ff', tipA: 0.35, seed: i * 7 + 3 }); } }, { ol: 2.6, sh: 0.6, shB: 8 });
  mane(25, -0.8, 2.1, 0.44, 0.35); mane(21, -0.45, 1.5, 0.58, 0.4);
  // 角：根のように節くれて、枝分かれする
  for (const s of [-1, 1]) S.layer((x) => {
    const P = M([[0.32, 0.42, -0.15], [0.66, 0.78, -0.7], [1.06, 1.12, -1.3], [1.12, 1.6, -2.1]], s), l = s < 0 ? 0.18 : 0.04;
    horn(x, H.l(P), 0.17 * u0, HN, { lw: 3, ribs: 9, lum: l, pow: 0.7 });
    for (const [a, b, c, w] of [[P[1], [1.12, 0.78, -0.5], [1.5, 1.0, -0.8], 0.09], [P[2], [1.5, 1.24, -1.2], [1.78, 1.6, -1.6], 0.08], [P[2], [0.86, 1.46, -1.5], [0.7, 1.86, -1.8], 0.06]]) horn(x, H.l([a, [b[0] * s, b[1], b[2]], [c[0] * s, c[1], c[2]]]), w * u0, HN, { lw: 2.6, lum: l });
  }, { ol: 2.6, sh: 0.6, shB: 7 });
  dragonHead(S, H, { cols: SC, under: BL, horns: HN, finned: 1, eye: EYE, jaw: o.jaw, eyeGlow: 0.4, rim: RIM, breath: ['#e8ffff', '#5fd8f0', '#0a3a5a', '#020a14'], glow: o.jaw > 30 ? 0.6 : 0.3, size: o.size });
  // かじる牙：上あごの先から前へ突き出す、のみのような太い 1 対と、両脇の牙
  S.layer((x) => { const u = H.u(0, 0, 1.8); for (const s of [-1, 1]) { horn(x, H.l(M([[0.24, -0.12, 1.5], [0.36, -0.34, 1.78], [0.3, -0.66, 1.9]], s)), 0.07 * u, HN, { lw: 2.4, lum: 0.3 }); horn(x, H.l(M([[0.1, -0.1, 2.02], [0.13, -0.3, 2.34], [0.07, -0.72, 2.4]], s)), 0.1 * u, HN, { lw: 2.6, lum: 0.36, pow: 0.5 }); } }, { ol: 2.2, sh: 0.5, shB: 5 });
  // 額から鼻すじへ、骨のとげが 1 列
  S.layer((x) => { for (let i = 0; i < 6; i++) { const z = 1.55 - i * 0.34, l = 0.03 + i * 0.045; horn(x, H.l([[0, 0.24 + i * 0.05, z], [0, 0.3 + i * 0.06 + l, z - 0.14], [0, 0.32 + i * 0.07 + l * 1.5, z - 0.42]]), (0.04 + i * 0.008) * H.u(0, 0, z), HN, { lw: 2.2, lum: 0.24 }); } }, { ol: 2, sh: 0.5, shB: 5 });
  for (const s of [-1, 1]) { const e = H.p(0.36 * s, 0.24, 0.66), k = H.u(0, 0, 0.66); glow(S.x, e[0], e[1], k * 0.24, '#3fd0ff', 0.42); glow(S.x, e[0], e[1], k * 0.075, '#ffffff', 0.5); }
}
export function nidhead() {
  const S = new Scene(), R = above(150, [430, 500]), H = R.sub([0, 0, -0.3], 0, 0, 0, 1.4);
  { const b = [[0, -0.5, -4.4, 0.9], [0, -0.4, -2.6, 0.88], [0, -0.3, -1.2, 0.8], [0, -0.2, -0.2, 0.62]]; scaly(S, form(R, [b], { k: 9, th: 10 }), SC, { rim: RIM, size: 34, gain: 1.05 }); }
  skull(S, H, { jaw: 14, size: 15, top: 1 });
  return faded(S.finish({ fit: false, edge: '#bfe8ff', edgeA: 0.6, glow: [] }));
}
// こちらを向いた顔。首は上の端で消える。NJ は首とつながる所
export const NJ = [500, 300];
export function nidface(n = 0) {
  const S = new Scene(), R = new Rig({ yaw: 0, pitch: n ? 12 : 30, k: 150, c: [500, 470], at: [0, 0, 0], eye: 14 });
  { const b = [[0, 1.6, -3.0, 0.72], [0, 0.7, -1.7, 0.72], [0, 0.05, -0.6, 0.56]]; scaly(S, form(R, [b], { k: 9, th: 10 }), SC, { rim: RIM, size: 26, gain: 1.05 }); }
  skull(S, R.sub([0, -0.1, -0.2], 0, n ? 5 : 2, 0, 1.12), { jaw: n ? 52 : 18, size: 11 });
  const c = S.finish({ fit: false, edge: '#bfe8ff', edgeA: 0.6, glow: [] }), x = c.getContext('2d'), m = canvas(), y = m.getContext('2d'), g = y.createLinearGradient(0, 90, 0, 250);
  g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(380, 0, 240, 250); x.globalCompositeOperation = 'destination-out'; x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-over';
  return c;
}
// 首の側の端を、帯に溶けるように消す
function faded(c) { const x = c.getContext('2d'), g = x.createLinearGradient(20, 0, 170, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, 170, W); x.globalCompositeOperation = 'source-over'; return c; }

// ---------------------------------------------------------------- 翼（真上から）
// 羽の間に横たわる死者：青白い、眠る人の形。a は頭の向き
function dead(x, px, py, a, k, sd) {
  const r = rng(sd), L = (p) => p.map(([u, v]) => [px + (Math.cos(a) * u - Math.sin(a) * v) * k, py + (Math.sin(a) * u + Math.cos(a) * v) * k]), limb = (p, w, l) => { ink(x, L(p), w * k + 5, '#05080e', 0.8, 0.7); ink(x, L(p), w * k, css(tone(DEAD, l)), 0.8, 0.6); };
  limb([[-6, -7], [-50, -10 - r() * 6], [-96, -7]], 17, 0.52); limb([[-6, 7], [-48, 12 + r() * 6], [-92, 9]], 17, 0.42);
  // 衣
  const robe = L([[36, -16], [10, -22], [-34, -25], [-66, -21], [-62, 20], [-32, 24], [10, 21], [36, 15]]); path(x, robe.map((q) => [q[0], q[1]])); x.lineWidth = 5; x.strokeStyle = '#05080e'; x.stroke(); const g = x.createLinearGradient(...L([[0, -24]])[0], ...L([[0, 24]])[0]); g.addColorStop(0, css(tone(DEAD, 0.78))); g.addColorStop(1, css(tone(DEAD, 0.32))); x.fillStyle = g; x.fill();
  for (const v of [-12, -2, 9]) ink(x, L([[26, v * 0.7], [-20, v], [-60, v * 1.2]]), 3, css(DEAD[1], 0.6));
  // 胸で組んだ腕と、頭
  limb([[30, -15], [12, -20], [4, 2]], 12, 0.7); limb([[30, 14], [10, 18], [8, -4]], 12, 0.56);
  const h = L([[52, 0]])[0]; x.beginPath(); x.ellipse(h[0], h[1], 17 * k, 13.5 * k, a, 0, 7); x.lineWidth = 5; x.strokeStyle = '#05080e'; x.stroke(); x.fillStyle = css(tone(DEAD, 0.82)); x.fill();
  for (const v of [-5, 5]) ink(x, L([[56, v - 2.6], [54, v], [56, v + 2.6]]), 2.6, css(DEAD[0]));
  ink(x, L([[64, -12], [72, 0], [64, 12], [50, 17], [36, 18]]), 7, css(tone(DEAD, 0.26)), 0.7, 0.2);
}
// 翼 1 枚。C 羽の色、body 死者を乗せるか
function wingArt(C, o = {}) {
  const S = new Scene(), P = [[60, 520], [200, 400], [370, 336], [550, 316], [672, 360]], c = curve(P, 20), n = c.length - 1, at = (t) => c[Math.round(clamp(t) * n)], tip = o.tip || '#6fb4ff', g = o.gain || 1;
  const fan = (k, t0, t1, a0, a1, l0, l1, w, lum, dy = 0, sd = 1) => S.layer((x) => { for (let i = 0; i < k; i++) { const t = i / (k - 1), p = at(lerp(t0, t1, t)); feather(x, p[0], p[1] + dy, lerp(a0, a1, t ** 1.15) * D2R, lerp(l0, l1, Math.sin(t * Math.PI * 0.62) ** 0.8), w * (1 - 0.22 * t), C, { lum: (lum + ((i * 7) % 3) * 0.03) * g, seed: i * 17 + sd, lw: 3, bend: -0.12, tip, tipA: o.tipA ?? 0.4, round: 1 }); } }, { ol: 3, sh: 0.7, shB: 10 });
  // 風切り羽：外へ開く長い羽 → 後ろへ流れる羽
  fan(9, 0.62, 1, 84, 16, 270, 318, 72, 0.5, 0, 3);
  fan(11, 0.02, 0.66, 108, 84, 220, 306, 66, 0.44, 6, 5);
  if (o.dead) S.layer((x) => { dead(x, 238, 588, 1.44, 0.86, 3); dead(x, 342, 548, 1.62, 0.92, 8); dead(x, 446, 528, 1.32, 0.92, 15); dead(x, 546, 492, 1.0, 0.82, 22); }, { ol: 2, sh: 0.7, shB: 8 });
  fan(15, 0.02, 0.98, 112, 34, 124, 172, 50, 0.6, 2, 9);
  fan(19, 0.0, 0.99, 116, 26, 70, 92, 37, 0.74, -2, 13);
  // 腕：鱗と、手首の鉤爪
  if (o.arm) { S.layer((x) => { const w = (t) => 23 * (1 - t * 0.62); x.fillStyle = css(tone(SC, 0.3)); ribbon(x, P, w, 16); for (let i = 0; i < 44; i++) { const t = i / 44, p = at(t), q = at(t + 0.03), a = Math.atan2(q[1] - p[1], q[0] - p[0]), k = w(t) * 0.9; for (const v of [-0.5, 0.5]) { x.save(); x.translate(p[0] - Math.sin(a) * k * v, p[1] + Math.cos(a) * k * v); x.rotate(a); x.beginPath(); x.ellipse(0, 0, 10, k * 0.62, 0, 0, 7); x.fillStyle = css(tone(SC, 0.62 - v * 0.36)); x.fill(); x.lineWidth = 2; x.strokeStyle = '#03050c'; x.stroke(); x.restore(); } } }, { ol: 3, sh: 0.8, shB: 8 }); S.layer((x) => { const p = at(0.6); horn(x, [[p[0], p[1]], [p[0] + 20, p[1] - 40], [p[0] + 60, p[1] - 58]], 13, HN, { lw: 3, lum: 0.24 }); }, { ol: 2.4 }); }
  else S.layer((x) => { for (let i = 0; i < 34; i++) { const t = i / 33, p = at(t); feather(x, p[0], p[1] - 8, lerp(60, 8, t) * D2R, 56, 26, C, { lum: 0.86 * g, seed: i * 3 + 2, lw: 2 }); } }, { ol: 2.6, sh: 0.6, shB: 6 });
  return S.finish({ fit: false, edge: o.edge || '#bfe8ff', edgeA: 0.6, glow: [] });
}
export const nidwing = (n = 0) => wingArt(FE, { dead: !n, arm: 1 });

// ---------------------------------------------------------------- 大鷲（真上から。頭が上）。背に自機が乗る
export function nideagle(n = 0) {
  if (n) return wingArt(AU, { tip: '#fff0c0', tipA: 0.5, edge: '#ffe6b0', gain: 1.12 });
  const S = new Scene(), R = new Rig({ yaw: 180, pitch: 84, k: 118, c: [500, 520], at: [0, 0, 0], eye: 40 });
  S.layer((x) => { for (const i of [-5, 5, -4, 4, -3, 3, -2, 2, -1, 1, 0]) feather(x, 500 + i * 13, 640, Math.PI / 2 - i * 0.1, 300 - Math.abs(i) * 12, 66, AU, { lum: 0.56 + (i % 2 ? 0.05 : 0) + i * -0.01, seed: i + 20, lw: 3, tip: '#fff0c0', tipA: 0.6, round: 1 }); }, { ol: 3 });
  const B = form(R, [[[0, 0, 1.7, 0.42], [0, 0.1, 0.9, 0.78], [0, 0.1, 0, 0.86], [0, 0, -0.9, 0.62], [0, 0, -1.5, 0.3]]], { k: 10, th: 10, auto: false, guides: [R.d([0, 0.8, 1.4], [0, 0, -1]), R.d([0, 0.8, 0], [0, 0, -1]), R.d([0.6, 0.4, 0.2], [0.25, 0, -1]), R.d([-0.6, 0.4, 0.2], [-0.25, 0, -1]), R.d([0, 0.5, -1.2], [0, 0, -1])] });
  plumage(S, B, AU, { size: 30, gain: 1.06, rim: '#fff0c0' });
  const H = R.sub([0, 0.2, 2.0], 0, -14, 0, 1.16);
  S.layer((x) => { for (let i = 0; i < 28; i++) { const k = ((i * 11) % 28) / 13.5 - 1; plume(x, H, [k * 0.4, 0.2, -0.05 - Math.abs(k) * 0.1], [k * 0.7, 0, -1], 0.95 + (i % 3) * 0.16, 0.24, AW, { lum: 0.66 - k * 0.08, bend: k * -0.2, lw: 2 }); } }, { ol: 2.6, sh: 0.6 });
  birdHead(S, H, { cols: AW, rim: '#ffffff', open: 0, long: 0.72, hook: 0.6, eye: ['#fff0b0', '#fffbd0', '#ffc21a', '#d06a08'], size: 13, gain: 1.12, glow: 0.3 });
  return S.finish({ fit: false, edge: '#ffe6b0', edgeA: 0.7, glow: [] });
}

// ---------------------------------------------------------------- 世界樹の根（上から降りてくる太い根。右側をかじられる）
export function nidroot(n = 0) {
  const S = new Scene(), r = rng(12), main = [[470, -60, 0], [500, 200, 0], [470, 460, 0], [520, 700, 0], [500, 900, 0]], cw = (t) => lerp(168, 92, t);
  const strand = (pts, w0, w1, lum, sd) => S.layer((x) => {
    const wf = (t) => lerp(w0, w1, t ** 1.3), c = curve(pts, 26), m = c.length - 1; x.fillStyle = css(tone(BARK, lum * 0.5)); ribbon(x, pts, wf, 26);
    // 縦に走る木肌の筋：左上から当たる光で、丸みを付ける
    const K = Math.max(5, Math.round(w0 / 5)); for (let j = 0; j < K; j++) { const v = ((j + 0.5) / K) * 2 - 1, l = clamp(lum * (1.05 - 0.62 * v - 0.5 * v * v) + (noise(j * 1.7, sd) - 0.5) * 0.5), off = []; for (let i = 0; i <= m; i++) { const a = c[Math.max(0, i - 1)], b = c[Math.min(m, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, q = wf(i / m) * (v + 0.14 * (noise(i * 0.09, j * 0.6 + sd) - 0.5)); off.push([c[i][0] - (dy / d) * q, c[i][1] + (dx / d) * q]); } x.lineCap = 'round'; x.lineWidth = (w0 / K) * 1.5 * (0.6 + r() * 0.7); x.strokeStyle = css(tone(BARK, l), 0.95); x.beginPath(); off.forEach((q) => x.lineTo(...q)); x.stroke(); if (j % 2) { x.lineWidth = 2; x.strokeStyle = css(BARK[0], 0.85); x.stroke(); } }
    // 節
    for (let i = 0; i < w0 / 16; i++) { const t = 0.08 + r() * 0.8, p = c[Math.round(t * m)], q = (r() - 0.5) * wf(t) * 1.1; for (const [k, l] of [[1, 0.1], [0.66, 0.55], [0.34, 0.2]]) { x.beginPath(); x.ellipse(p[0] + q, p[1], 12 * k, 20 * k, 0.2, 0, 7); x.fillStyle = css(tone(BARK, l * lum * 1.6)); x.fill(); } }
  }, { ol: 4, sh: 0.8, shB: 14 });
  strand([[380, 480], [250, 640], [180, 820], [60, 960]], 62, 12, 0.6, 3); strand([[540, 700], [700, 740], [800, 850], [930, 960]], 54, 10, 0.5, 5);
  strand([[430, 700], [360, 830], [330, 960]], 40, 8, 0.6, 8); strand([[570, 740], [630, 860], [640, 980]], 38, 8, 0.5, 11);
  strand(main, 168, 70, 0.72, 1);
  strand([[330, -60], [390, 160], [340, 380], [400, 600], [380, 760]], 52, 12, 0.78, 14); strand([[650, -60], [590, 100], [650, 240], [610, 330]], 46, 14, 0.6, 17);
  // かじり跡：右からえぐれて、明るい木の中身と、にじむ樹液の光が見える
  { const D = [150, 230, 310][n], cy = 470, E = 668, pts = [[E + 40, cy - 150]]; for (let i = 0; i <= 9; i++) { const t = i / 9, a = lerp(-1, 1, t); pts.push([E + 26 - D * (1 - a * a) ** 0.6 + (i % 2 ? 17 : -9), cy + a * 140]); } pts.push([E + 40, cy + 150]);
    const cut = canvas(), y = cut.getContext('2d'); y.drawImage(S.c, 0, 0);
    S.x.save(); path(S.x, pts.map((q) => [q[0], q[1], 1])); S.x.clip(); S.x.globalCompositeOperation = 'source-atop'; const g = S.x.createLinearGradient(E + 30 - D, 0, E + 30, 0); g.addColorStop(0, css(WOOD[3])); g.addColorStop(0.35, css(WOOD[2])); g.addColorStop(1, css(WOOD[1])); S.x.fillStyle = g; S.x.fillRect(0, 0, W, W);
    for (let i = 0; i < 40; i++) { const yy = cy - 146 + i * 7.4; ink(S.x, [[E + 40, yy], [E - D * 0.5, yy + (r() - 0.5) * 14], [E + 20 - D, yy + (r() - 0.5) * 20]], 2.4, css(WOOD[0], 0.5)); }
    // 歯の跡
    for (let i = 0; i < 6 + n * 2; i++) { const t = (i + 0.5) / (6 + n * 2) * 2 - 1, q = E + 34 - D * (1 - t * t) ** 0.6; ink(S.x, [[q, cy + t * 136 - 12], [q + 46, cy + t * 136], [q + 100, cy + t * 136 + 8]], 15, css(WOOD[0], 0.72), 0.4, 0); ink(S.x, [[q + 2, cy + t * 136 - 4], [q + 46, cy + t * 136 + 7], [q + 90, cy + t * 136 + 13]], 5, css(WOOD[4], 0.55), 0.4, 0); }
    S.x.restore();
    // えぐれた所の外側は、なくなっている
    S.x.globalCompositeOperation = 'destination-out'; const o = pts.map((q, i) => [q[0] + (i && i < pts.length - 1 ? 74 : 40), q[1], 1]); path(S.x, o); S.x.fill(); S.x.globalCompositeOperation = 'source-over';
    glow(S.x, E + 30 - D * 0.8, cy, 150 + n * 40, '#8fe8ff', 0.3 + 0.12 * n); }
  const c = S.finish({ fit: false, edge: '#bfe0e8', edgeA: 0.35, glow: [] }), x = c.getContext('2d'); x.globalCompositeOperation = 'destination-out'; for (const [y0, y1] of [[W, 830]]) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); } x.globalCompositeOperation = 'source-over';
  return c;
}

// ---------------------------------------------------------------- 全身（図鑑・影・カード）：翼を広げて、下から昇ってくる
export function nidhogg() {
  const c = canvas(), x = c.getContext('2d'), V1 = { z: 1, ex: 0, ey: 0 }, body = nidbody(), face = nidface(1), wing = nidwing(0);
  x.imageSmoothingQuality = 'high';
  const L = even(curve([[250, 940], [420, 960], [640, 930], [720, 830], [600, 740], [420, 720], [340, 630], [430, 540], [530, 470], [520, 380], [500, 330]], 14).map((q) => [q[0], q[1]]), 7), m = L.length - 1, wid = (u) => 50 * Math.min(1, u * 1.4 + 0.05), k = Math.round(m * 0.86), at = L[k];
  tube(x, L, body, wid, V1, { step: 7, to: k, flip: true });
  for (const s of [-1, 1]) { x.save(); x.translate(at[0] + s * 26, at[1] - 10); x.scale(s * 0.56, 0.56); x.rotate(-0.3); x.drawImage(wing, -60, -520); x.restore(); }
  tube(x, L, body, wid, V1, { step: 7, from: k - 4, flip: true });
  x.drawImage(face, 500 - 260, 330 - 190, 520, 520);
  return c;
}
