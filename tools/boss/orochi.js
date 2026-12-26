// ヤマタノオロチ：身一つに八頭八尾。目は赤いほおずき、背に苔と檜と杉が生え、腹はいつも血にただれている（『古事記』）。頭ごとに松が生える（『日本書紀』一書）。
// 手足の記述はないので付けない。配色は石見神楽の大蛇から：白銀の大きな鱗に墨の縁、朱の腹、金の角、黒いたてがみ。
// 首は 1 本ずつ動かすので、部品に分けて書き出す：orochi（0 全身。図鑑と影・1 体だけ）、orochineck（首の帯。0 背・1 腹。横は端がつながる）、
// orochihead（真上から。0 ふだん・1 酔って眠る）、orochiface（もたげた頭。0 ふだん・1 口を開く）
import { D2R, W, Scene, canvas, paint, horn, glow, css, tone, mix, lerp, clamp, rng, ink, path, lock, hair, curve, fbm, noise } from './kit.js';
import { Rig, V, form, seam } from './rig.js';
import { scaly } from './parts.js';
import { plates } from './dragon.js';
import { above, wrap } from './fafnir.js';
import { HOME, BODY, pose, tube, risen, headAt, flipFor } from '../../js/neck.js';

const SC = ['#05060a', '#2a2e3a', '#767e90', '#c6ccd8', '#ffffff'], FC = ['#07080d', '#343947', '#8a92a4', '#d6dbe4', '#ffffff'];
const BL = ['#1c0204', '#6e0a10', '#c8241c', '#ff6a3c', '#ffdcb0'], LIP = ['#1a0204', '#7a0c12', '#d8281e', '#ff7a4a', '#ffd8b8'];
const HN = ['#1c0e02', '#7a4e08', '#dca428', '#ffe07a', '#fffbe6'], MN = ['#020308', '#0a1014', '#1a2628', '#38524c', '#a8ccb4'];
const MOSS = ['#030a06', '#123420', '#2c6a38', '#62a44a', '#c4e88a'], BARK = ['#0a0604', '#2c1c12', '#5a3c26', '#94684a', '#d8b48c'];
const EYE = ['#fff6c8', '#ff5a1c', '#a80c00'], RIM = '#ff9a6a';

// 頭。R は頭の座標系（z が鼻先。長さはおよそ 2.3）。神楽の蛇頭のように、鼻づらが広く、目が丸く張り出し、まゆとたてがみがうねる
export function orochiHead(S, R, o = {}) {
  const jaw = o.jaw ?? 20, J = R.sub([0, -0.17, -0.02], 0, -jaw), u = R.u(0, 0, 0.8), sz = o.size || 10, r = rng(o.seed || 7);
  const vw = R.view(), seen = (s) => V.dot(V.norm([0.8 * s, 0.55, 0.25]), vw) > 0.12, near = V.dot([1, 0, 0], vw) > 0 ? 1 : -1, both = (f) => [-1, 1].flatMap(f);
  const M = (l, s) => l.map((q) => [q[0] * s, ...q.slice(1)]);
  const tuft = (x, p, v, len, w, bend, cols, lum, wave = 0.7) => { const d = R.d(p, v); lock(x, d[0], d[1], d[2] * D2R, len * u * d[3], w * u, bend, cols, { lum, wave, lw: 2.6, seed: (r() * 9999) | 0 }); };
  // ---- たてがみ：頭の後ろから首へ流れる。奥の側から
  const mane = (s, a, k) => S.layer((x) => { for (let i = 0; i < 13; i++) { const t = i / 12, y = lerp(0.5, -0.42, t), z = lerp(-0.1, 0.1, t); tuft(x, [lerp(0.12, 0.46, Math.sin(t * 2.6)) * s, y, z - 0.1], [s * (0.35 + 0.5 * t + (r() - 0.5) * 0.3), lerp(0.5, -0.75, t), -1.2], lerp(1.75, 1.15, t) * (0.8 + r() * 0.4) * k, 0.26, (r() - 0.5) * 1.1, MN, a + (r() - 0.5) * 0.16); } }, { ol: 2.4, sh: 0.5, shB: 7 });
  mane(-near, 0.34, 1); mane(near, 0.44, 0.9);
  // ---- 角：金に黒い輪。後ろへまっすぐ長く、先だけ反る
  for (const s of [-near, near]) S.layer((x) => {
    const P = R.l(M([[0.25, 0.42, 0.02], [0.42, 0.86, -0.62], [0.54, 1.16, -1.5], [0.5, 1.72, -2.35]], s)), w = 0.125 * u; horn(x, P, w, HN, { lw: 3, ribs: 10, lum: s === near ? 0.16 : 0.02, pow: 0.62 });
    const c = curve(P, 14), n = c.length - 1; for (const t of [0.16, 0.3, 0.44, 0.58, 0.72]) { const i = Math.round(t * n), a = c[i - 1], b = c[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = w * (1 - t) ** 0.62, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d; ink(x, [[c[i][0] - nx * q, c[i][1] - ny * q], [c[i][0] + (b[0] - a[0]) / d * q * 0.4, c[i][1] + (b[1] - a[1]) / d * q * 0.4], [c[i][0] + nx * q, c[i][1] + ny * q]], q * 0.62, 'rgba(16,8,4,.85)', 0.9, 0.9); }
  }, { ol: 2.4, sh: 0.6, shB: 6 });
  // ---- 下あご：朱のくちびる。先に短い髭
  S.layer((x) => { for (let i = 0; i < 7; i++) { const k = (i - 3) / 3, d = J.d([k * 0.2, -0.24, 1.35 - Math.abs(k) * 0.2], [k * 0.5, -1.1, -0.55]); lock(x, d[0], d[1], d[2] * D2R, 0.62 * u * d[3] * (0.8 + r() * 0.4), 0.13 * u, (r() - 0.5) * 0.8, MN, { lum: 0.4, lw: 2.2, seed: i + 3 }); } }, { ol: 1.8, sh: 0.4 });
  scaly(S, form(J, [...both((s) => [M([[0.38, 0.02, -0.1, 0.2], [0.33, -0.08, 0.7, 0.15], [0.2, -0.1, 1.5, 0.13]], s)]), [[0, -0.12, 0.2, 0.2], [0, -0.13, 1.58, 0.16]]], { k: 6, th: 7 }), LIP, { rim: RIM, size: sz * 0.8, gain: 0.8, ol: 3 });
  // ---- 口の中：赤い喉と舌、下の牙
  const T = (x, Q, p, l, w, d) => horn(x, Q.l([p, [p[0] * 1.02, p[1] + d * l * 0.55, p[2] + 0.02], [p[0] * 0.95, p[1] + d * l, p[2] - 0.08]]), w * u, ['#2a1a16', '#b8a890', '#fbf4e2', '#ffffff'], { lw: 1.8, lum: 0.18, pow: 0.8 });
  const up = [[-0.4, -0.12, 0.05], [-0.36, -0.2, 0.8], [-0.3, -0.26, 1.5], [-0.17, -0.28, 1.96], [0, -0.28, 2.04], [0.17, -0.28, 1.96], [0.3, -0.26, 1.5], [0.36, -0.2, 0.8], [0.4, -0.12, 0.05]], lo = [[0.4, 0.12, 0.0], [0.34, 0.06, 0.7], [0.24, 0.04, 1.3], [0.12, 0.03, 1.64], [0, 0.03, 1.7], [-0.12, 0.03, 1.64], [-0.24, 0.04, 1.3], [-0.34, 0.06, 0.7], [-0.4, 0.12, 0.0]];
  S.layer((x) => {
    path(x, [...R.l(up), ...J.l(lo)]); const c = R.p(0, -0.2, 0.2), g = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], u * 1.8); ['#ffb070', '#e8281a', '#6a0610', '#1c0206'].forEach((v, i) => g.addColorStop([0, 0.22, 0.6, 1][i], v)); x.fillStyle = g; x.fill(); x.save(); x.clip();
    const t = form(J, [[[0, 0.02, 0.0, 0.16], [0, 0.12, 0.8, 0.15], [0, 0.2, 1.4, 0.1], [0, 0.34, 1.78, 0.04]]], { k: 3, th: 6 }); paint(x, t, ['#2a0206', '#a01818', '#ff6a50', '#ffd0b8'], { rim: '#ffd0b0' }); x.restore();
    for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const z = 0.35 + i * 0.19, k = z / 1.7; T(x, J, [lerp(0.38, 0.14, k) * s, 0.05, z], i === 6 ? 0.3 : 0.11 + (i % 2) * 0.04, i === 6 ? 0.06 : 0.045, 1); }
  }, { ol: 0, sh: 0 });
  // 上の牙：ずらりと並ぶ歯と、前の太い 1 対
  const fangs = (s) => S.layer((x) => { for (let i = 0; i < 9; i++) { const z = 0.32 + i * 0.175, k = z / 1.9; T(x, R, [lerp(0.38, 0.22, k) * s, lerp(-0.13, -0.28, k), z], 0.12 + (i % 2) * 0.05, 0.046, -1); } T(x, R, [0.2 * s, -0.27, 1.88], 0.4, 0.078, -1); T(x, R, [0.08 * s, -0.27, 2.02], 0.16, 0.042, -1); }, { ol: 1.2, sh: 0.4, shB: 4 });
  if (jaw > 6) fangs(-near);
  // ---- 頭：広い鼻づら、ふくれた小鼻、めくれた上くちびる、張り出した眉の骨
  const f = form(R, [[[0, 0.14, -0.42, 0.46], [0, 0.2, 0.1, 0.44], [0, 0.1, 0.62, 0.35]], [[0, 0.02, 0.5, 0.33], [0, -0.03, 1.2, 0.27], [0, -0.02, 1.86, 0.22]],
    ...both((s) => [M([[0.3, -0.06, 0.0, 0.26], [0.3, -0.12, 0.8, 0.17], [0.22, -0.18, 1.62, 0.15], [0.12, -0.17, 1.94, 0.13]], s), M([[0.13, 0.1, 1.9, 0.135], [0.16, 0.13, 1.72, 0.1]], s), M([[0.14, 0.3, 0.98, 0.08], [0.33, 0.42, 0.66, 0.12], [0.44, 0.36, 0.2, 0.12]], s)])],
  { k: 7, th: 7, bumps: both((s) => [...seam(M([[0.34, 0.12, 1.0], [0.3, 0.06, 1.4], [0.24, 0.02, 1.7]], s), 0.06, -0.14), ...seam(M([[0.4, -0.02, 0.75], [0.45, -0.14, 0.3], [0.42, -0.2, -0.2]], s), 0.06, -0.14), ...seam(M([[0.06, 0.24, 1.2], [0.2, 0.22, 1.3], [0.32, 0.1, 1.35]], s), 0.035, -0.1), ...seam(M([[0.06, 0.2, 1.45], [0.2, 0.18, 1.54], [0.3, 0.06, 1.58]], s), 0.035, -0.1), [M([[0.34, 0.22, 0.68]], s)[0], M([[0.38, 0.2, 0.52]], s)[0], 0.15, -0.2]]) });
  scaly(S, f, FC, { rim: RIM, size: sz, ol: 3, gain: 1.02, over: (x) => {
    // 鼻の穴・朱のくちびる
    for (const s of [-1, 1].filter(seen)) { const c = R.p(0.13 * s, 0.1, 2.02); x.beginPath(); x.ellipse(c[0], c[1], u * (o.top ? 0.03 : 0.062), u * (o.top ? 0.02 : 0.044), R.d([0.13 * s, 0.1, 2.02], [0.4 * s, 0.4, -0.6])[2] * D2R, 0, 7); x.fillStyle = '#0c0204'; x.fill(); }
    for (const s of [-1, 1]) { const l = R.l(M([[0.42, -0.2, 0.1], [0.4, -0.29, 0.8], [0.33, -0.34, 1.55], [0.16, -0.33, 1.98], [0, -0.3, 2.06]], s)); ink(x, l, u * 0.12, css(LIP[2]), 0.7, 0.9); ink(x, l.map(([a, b]) => [a, b - u * 0.02]), u * 0.035, css(LIP[4], 0.7), 0.6, 0.6); }
  } });
  if (jaw > 6) fangs(near);
  // ---- 目：赤いほおずき。眠っている目は、弓なりのまぶたと酔いの赤み
  for (const s of [-near, near].filter(seen)) {
    const p = [(o.top ? 0.43 : 0.36) * s, 0.24, 0.66], c = R.p(...p), e = R.u(...p) * (o.top ? 0.165 : 0.19), q = R.d(p, [0, 0, 1])[2] * D2R;
    S.layer((x) => {
      x.save(); x.translate(c[0], c[1]); x.rotate(q);
      // 真上から見ると、丸い目が 2 つ並んで飛び出た目玉に見える。眉の下の、つり上がった細い目にする
      if (o.top && !o.sleep) { x.rotate(s * -0.3); x.scale(1.24, 0.66); }
      x.beginPath(); x.ellipse(0, 0, e * 1.24, e * 1.12, 0, 0, 7); x.fillStyle = '#0a0304'; x.fill();
      if (o.sleep) {
        x.beginPath(); x.ellipse(0, 0, e * 1.08, e * 0.98, 0, 0, 7); const g = x.createRadialGradient(-e * 0.3, -e * 0.4, 0, 0, 0, e * 1.1); g.addColorStop(0, css(FC[4])); g.addColorStop(0.6, css(FC[2])); g.addColorStop(1, css(FC[1])); x.fillStyle = g; x.fill();
        x.strokeStyle = '#120406'; x.lineCap = 'round'; x.lineWidth = e * 0.24; x.beginPath(); x.arc(0, -e * 0.3, e * 0.92, 0.35, Math.PI - 0.35); x.stroke();
      } else {
        x.beginPath(); x.arc(0, 0, e, 0, 7); const g = x.createRadialGradient(-e * 0.28, -e * 0.32, 0, 0, 0, e * 1.08); g.addColorStop(0, '#fffbe0'); g.addColorStop(0.2, EYE[0]); g.addColorStop(0.55, EYE[1]); g.addColorStop(1, EYE[2]); x.fillStyle = g; x.fill();
        // ほおずきの袋のすじ
        x.strokeStyle = 'rgba(120,6,0,.55)'; x.lineWidth = e * 0.07; for (const k of [-0.62, -0.3, 0.3, 0.62]) { x.beginPath(); x.ellipse(0, 0, e * Math.abs(k), e * 0.96, 0, k > 0 ? -1.4 : 1.74, k > 0 ? 1.4 : 4.54); x.stroke(); }
        x.beginPath(); x.ellipse(e * 0.12, 0, e * 0.15, e * 0.66, 0, 0, 7); x.fillStyle = '#1a0202'; x.fill();
        x.beginPath(); x.arc(-e * 0.34, -e * 0.36, e * 0.2, 0, 7); x.fillStyle = '#ffffff'; x.fill();
      }
      x.restore();
    }, { ol: 1.4, sh: 0.4, shB: 4 });
    if (!o.sleep) { const k = o.top ? 0.72 : 1; glow(S.x, c[0], c[1], e * 2.7 * k, '#ff4a14', 0.5); glow(S.x, c[0], c[1], e * 1.1 * k, '#ffd08a', 0.3); }
  }
  if (o.sleep) {
    S.layer((x) => { const P = R.l([[0.06, -0.3, 1.8], [0.14, -0.4, 2.25], [0.34, -0.44, 2.5], [0.62, -0.46, 2.46]]), f = u * 0.2; ink(x, P, f * 1.3, '#5a0a10', 1, 0.7); ink(x, P, f, '#ff7a6a', 1, 0.7); ink(x, P, f * 0.24, '#c8323a', 1, 0.3); }, { ol: 1.8, sh: 0.4 });
    const x = S.x; x.save(); x.globalCompositeOperation = 'source-atop'; for (const [a, b, c, r0, k] of [[0.4, 0.1, 0.98, 0.5, 0.75], [-0.4, 0.1, 0.98, 0.5, 0.75], [0, 0.1, 1.86, 0.4, 0.6]]) { const p = R.p(a, b, c), g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], u * r0); g.addColorStop(0, `rgba(255,44,36,${k})`); g.addColorStop(1, 'rgba(255,44,36,0)'); x.fillStyle = g; x.fillRect(p[0] - u, p[1] - u, u * 2, u * 2); } x.restore();
  }
  // ---- まゆ：金と白の炎のような房。目の上から後ろへ
  S.layer((x) => { for (const s of [-near, near].filter(seen)) for (let i = 0; i < 6; i++) { const t = i / 5; tuft(x, o.top ? [lerp(0.1, 0.27, t) * s, 0.42, lerp(0.92, 0.3, t)] : [lerp(0.16, 0.44, t) * s, lerp(0.38, 0.4, t), lerp(0.98, 0.42, t)], [s * lerp(0.1, o.top ? 0.34 : 0.7, t), 0.62, -0.9], lerp(0.5, 0.74, t), 0.17, s * near * (o.sleep ? 0.2 : o.top ? -0.2 : -0.5), ['#2a1602', '#a87018', '#f0c050', '#fff0b0', '#ffffff'], 0.62, 0.5); } }, { ol: 2, sh: 0.5, shB: 5 });
  // ---- ひげ：小鼻から外へふくらんで、後ろへ流れる長い 1 対
  for (const s of [-near, near]) S.layer((x) => { const P = R.l(M([[0.24, 0.0, 1.88], [0.66, 0.02, 2.0], [1.02, -0.3, 1.5], [1.0, -0.72, 0.6], [1.22, -0.8, -0.3], [1.6, -0.5, -1.0]], s)); ink(x, P, u * 0.1, '#1a0406', 1, 0.1); ink(x, P, u * 0.062, css(s === near ? LIP[3] : LIP[2]), 1, 0.1); }, { ol: 1.4, sh: 0.4 });
  return { J, u };
}

// ---------------------------------------------------------------- 首の帯（真上から。右が頭の側）
// 苔と小さな松：帯のまんなかに、ふぞろいに生える
function ridge(S, n, w, sd, dim = 0) {
  const r = rng(sd), L = [];
  for (let i = 0; i < n; i++) { const px = r() * W, k = (r() + r() + r()) / 1.5 - 1, py = 500 + k * w * (0.75 + 0.5 * noise(px * 0.02, sd)); L.push([px, py, r()]); }
  L.sort((a, b) => a[1] - b[1]);
  S.layer((x) => { for (const [px, py, k] of L) for (const d of [0, W, -W]) if (px + d > -60 && px + d < W + 60) for (let j = 0; j < 4; j++) hair(x, px + d, py, Math.PI + (k - 0.5) * 1.2 + (j - 1.5) * 0.34, 20 + k * 20, 6, (k - 0.5) * 14, css(tone(MOSS, clamp(0.2 + 0.36 * k + 0.14 * j - dim - (py - 500) * 0.0016)))); }, { ol: 2.6, sh: 0.7, shB: 7 });
}
// 松の梢（真上から）：針の葉が放射に広がる
function pineTop(x, px, py, R0, sd, k = 0) {
  const r = rng(sd);
  for (const [q, l] of [[1, 0.24], [0.74, 0.42], [0.46, 0.62], [0.22, 0.84]]) for (let i = 0, n = Math.round(26 * q + 8); i < n; i++) { const a = (i / n) * 6.283 + r() * 0.2, d = R0 * q * 0.45; hair(x, px + Math.cos(a) * d * 0.4, py + Math.sin(a) * d * 0.4, a, R0 * q * (0.8 + r() * 0.3), R0 * 0.13, (r() - 0.5) * 6, css(tone(MOSS, clamp(l + k - 0.16 * Math.sin(a) - 0.1 * Math.cos(a) + (r() - 0.5) * 0.12)))); }
}
// 帯の周期は 800 画素。鱗も板もこの長さで割り切れる間隔に並べる（割り切れないと、つなぎ目がにじむ）
const PERIOD = 800, SCALE = (n) => PERIOD / n / 0.93;
export function orochineck(n = 0) {
  const S = new Scene(), R = above(100, [500, 500]), tube = (w) => form(R, [[[0, 0, -9, w], [0, 0, 0, w], [0, 0, 9, w]]], { k: 9, th: 10 });
  if (!n) {
    // 背：両側の縁に、朱の腹のひだがのぞく
    S.layer((x) => { for (const s of [-1, 1]) for (let i = -1; i < 24; i++) { const px = i * 50 + 12, py = 500 + s * 138; ink(x, [[px + 30, py - s * 14], [px + 6, py + s * 18], [px - 34, py - s * 8]], 40, css(tone(BL, 0.46 + 0.16 * (s < 0 ? 1 : -0.4))), 0.7, 0.4); } }, { ol: 3 });
    scaly(S, tube(1.38), SC, { rim: RIM, size: SCALE(18), gain: 1.02, ol: 4 });
    ridge(S, 210, 44, 5);
    S.layer((x) => { for (const [px, py, q, sd] of [[130, 488, 46, 3], [400, 512, 54, 9], [690, 490, 44, 14], [930, 488, 46, 3]]) pineTop(x, px, py, q, sd, 0.04); }, { ol: 2.6, sh: 0.8, shB: 9 });
  } else {
    // 腹：朱の板が横に並び、両側に白銀の鱗
    const H = 104, N = 13, w = PERIOD / N;
    scaly(S, tube(1.5), SC, { rim: RIM, size: SCALE(20), gain: 1, ol: 4 });
    S.layer((x) => {
      for (let i = -2; i < 20; i++) {
        const px = i * w, bow = 15, edge = (d) => { x.moveTo(px + d, 500 - H); x.quadraticCurveTo(px + d + bow * 2, 500, px + d, 500 + H); };
        x.beginPath(); edge(0); x.lineTo(px + w + 3, 500 + H); x.quadraticCurveTo(px + w + 3 + bow * 2, 500, px + w + 3, 500 - H); x.closePath();
        // 丸みの明暗（上が明るい）と、板ごとの前の縁の明るさ
        const g = x.createLinearGradient(0, 500 - H, 0, 500 + H); [0.74, 0.9, 0.6, 0.36, 0.16].forEach((t, k) => g.addColorStop(k / 4, css(tone(BL, t)))); x.fillStyle = g; x.fill();
        x.save(); x.clip(); const q = x.createLinearGradient(px + bow, 0, px + bow + w, 0); q.addColorStop(0, 'rgba(24,0,2,.72)'); q.addColorStop(0.42, 'rgba(24,0,2,.1)'); q.addColorStop(0.84, 'rgba(255,226,190,.05)'); q.addColorStop(1, 'rgba(255,226,190,.42)'); x.fillStyle = q; x.fillRect(px - 20, 500 - H, w + 60, H * 2);
        x.restore(); x.lineWidth = 5; x.strokeStyle = css(BL[0]); x.beginPath(); edge(0); x.stroke();
      }
      for (const s of [-1, 1]) { x.lineWidth = 7; x.strokeStyle = css(BL[0]); x.beginPath(); x.moveTo(-10, 500 + s * H); x.lineTo(W + 10, 500 + s * H); x.stroke(); }
    }, { ol: 2.6, sh: 0.5, shB: 6 });
  }
  return wrap(S.finish({ fit: false, edge: '#ffd8c8', edgeA: 0.6, glow: [] }));
}
// 頭（真上から。右が鼻先）
export function orochihead(n = 0) {
  const S = new Scene(), R = above(150, [430, 500]), H = R.sub([0, 0, -0.3], 0, 0, 0, 1.44);
  { const b = [[0, -0.5, -4.4, 0.92], [0, -0.4, -2.6, 0.9], [0, -0.3, -1.2, 0.84], [0, -0.2, -0.2, 0.7]]; scaly(S, form(R, [b], { k: 9, th: 10 }), SC, { rim: RIM, size: 40 }); }
  orochiHead(S, H, { jaw: n ? 4 : 16, sleep: n, size: 27, top: 1 });
  // 頭の松（『日本書紀』一書「頭ごとに各々石松有り」）
  S.layer((x) => { const p = H.p(0, 0.7, -0.42); pineTop(x, p[0], p[1], 66, 21, 0.08); }, { ol: 2.6, sh: 0.8, shB: 8 });
  const c = S.finish({ fit: false, edge: '#ffd8c8', edgeA: 0.6, glow: [] }), x = c.getContext('2d'), g = x.createLinearGradient(20, 0, 170, 0);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, 170, W); x.globalCompositeOperation = 'source-over';
  return c;
}
// もたげた頭（斜め前から。左向き）。n 1 は口を開く。首とつながる所 J のまわりで回して貼る
export const FJ = [600, 560];
export function orochiface(n = 0) {
  const S = new Scene(), R = new Rig({ yaw: -58, pitch: 16, k: 168, c: FJ, at: [0, -0.1, -0.5], eye: 26 });
  { const b = [[0, -0.6, -2.4, 0.6], [0, -0.35, -1.3, 0.58], [0, -0.1, -0.5, 0.48]]; scaly(S, form(R, [b], { k: 9, th: 10 }), SC, { rim: RIM, size: 30, over: (x, f) => plates(x, R, f, b, [0, -1, 0.1], 46, 9, BL, { gain: 1, rim: '#ffc0a0' }) }); }
  orochiHead(S, R, { jaw: n ? 40 : 20, size: 21 });
  S.layer((x) => { const p = R.p(0, 0.62, -0.45); bonsai(x, p[0], p[1] + 8, 118, 5); }, { ol: 2.4, sh: 0.7, shB: 7 });
  const c = S.finish({ fit: false, edge: '#ffd8c8', edgeA: 0.6, glow: [] }), x = c.getContext('2d'), m = canvas(), y = m.getContext('2d'), e = R.p(0, -0.42, -2.0), f = R.p(0, -0.3, -1.25), g = y.createLinearGradient(f[0], f[1], e[0], e[1]);
  // 首のほうの端だけを、帯に溶けるように消す（角とたてがみは残す）
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, '#000'); y.fillStyle = g; y.fillRect(f[0] - 40, f[1] - 118, 400, 250); x.globalCompositeOperation = 'destination-out'; x.drawImage(m, 0, 0); x.globalCompositeOperation = 'source-over';
  return c;
}
// 風になびく松（横から）：後ろ（右）へ曲がった幹に、平たい葉の雲が 3 つ
export function bonsai(x, px, py, h, sd, dir = 1, k = 0) {
  const r = rng(sd), P = [[px, py], [px - dir * h * 0.1, py - h * 0.34], [px + dir * h * 0.2, py - h * 0.62], [px + dir * h * 0.56, py - h * 0.86]];
  ink(x, P, h * 0.17, css(tone(BARK, 0.1)), 1, 0.4); ink(x, P, h * 0.11, css(tone(BARK, 0.55 + k)), 1, 0.4); ink(x, [P[1], [px - dir * h * 0.4, py - h * 0.52]], h * 0.08, css(tone(BARK, 0.45 + k)), 1, 0.3);
  for (const [u, v, w] of [[-0.42, 0.58, 0.3], [0.2, 0.68, 0.36], [0.62, 0.96, 0.42]]) pad(x, px + dir * u * h, py - v * h, w * h, r, k);
}
// 葉の雲 1 つ：上へ向いた針の葉が扇に並び、下は平ら
function pad(x, cx, cy, w, r, k = 0) {
  for (const [q, l] of [[1, 0.2], [0.82, 0.4], [0.6, 0.6], [0.36, 0.82]]) for (let j = 0, n = Math.round(24 * q + 6); j < n; j++) { const u = (j / (n - 1)) * 2 - 1, a = -Math.PI / 2 + u * 1.5 + (r() - 0.5) * 0.3; hair(x, cx + u * w * q * 0.72, cy + w * 0.08 * (1 - q), a, w * 0.46 * (0.75 + r() * 0.5) * (0.6 + 0.4 * q), w * 0.085, (r() - 0.5) * 3, css(tone(MOSS, clamp(l + k - 0.16 * u + (r() - 0.5) * 0.14)))); }
}
// 杉（横から）：細長く、下がった枝が段になる。h は高さ
export function cedar(x, px, py, h, sd, k = 0) {
  const r = rng(sd), lean = (r() - 0.5) * 0.1, N = 11;
  ink(x, [[px, py], [px + lean * h * 0.5, py - h * 0.5], [px + lean * h, py - h * 0.97]], h * 0.06, css(tone(BARK, 0.36 + k)), 1, 0.3);
  for (let i = N - 1; i >= 0; i--) { const t = i / (N - 1), y = py - h * lerp(1, 0.16, t), w = h * lerp(0.03, 0.17, t ** 0.75) * (0.86 + r() * 0.28), cx = px + lean * (py - y); for (let j = 0, n = 7 + Math.round(t * 12); j < n; j++) { const u = (j / (n - 1)) * 2 - 1, a = Math.PI / 2 - u * 1.05 + (r() - 0.5) * 0.3; hair(x, cx + u * w * 0.55, y + Math.abs(u) * h * 0.02, a, h * 0.11 * (0.8 + r() * 0.5), h * 0.03, (r() - 0.5) * 4, css(tone(MOSS, clamp(0.46 + k - 0.26 * u - 0.1 * t + (r() - 0.5) * 0.22)))); } }
}

// ---------------------------------------------------------------- 体：とぐろが山になり、谷と丘に木が茂る。まわりを雲気が巻く
const ring = (a, r, y, w, k = 0.8) => [Math.sin(a * D2R) * r, y, Math.cos(a * D2R) * r * k, w];
export const bodyRig = () => new Rig({ yaw: 0, pitch: 13, k: 55, c: [500, 560], at: [0, 3.2, 0], eye: 30 });
// 胴 1 まわりの手前半分：白銀の鱗、下の縁に朱の腹。上に苔
function coil(S, R, r0, y, w, o = {}) {
  const b = Array.from({ length: 13 }, (_, i) => { const a = lerp(-112, 112, i / 12); return ring(a, r0 * (1 + 0.03 * Math.sin(i * 1.7 + r0)), y + 0.28 * Math.sin(i * 1.25 + r0 * 2), w * (1 + 0.05 * Math.sin(i * 2.1))); });
  scaly(S, form(R, [b], { k: 9, th: 14 }), SC, { rim: RIM, size: o.size || 27, gain: o.gain ?? 1, ol: 4.4, over: (x, f) => plates(x, R, f, b, [0, -0.86, 0.6], 40, o.n || 34, BL, { gain: 1.02 * (o.gain ?? 1), rim: '#ffc0a0' }) });
  const c = curve(b, 6), r = rng((r0 * 31) | 0), vis = c.filter((q) => q[2] > -0.5);
  // 苔：背すじから手前へ垂れる
  S.layer((x) => { for (let i = 0; i < (o.moss ?? 300); i++) { const q = vis[(r() * vis.length) | 0], a = (r() * 1.15 - 0.55) * (0.6 + 0.8 * noise(q[0] * 1.6 + r0, 3)), p = R.p(q[0], q[1] + Math.cos(a) * q[3], q[2] + Math.sin(a) * q[3]); for (let j = 0; j < 3; j++) hair(x, p[0], p[1], Math.PI / 2 + (r() - 0.5) * 1.1, 13 + r() * 15, 5, (r() - 0.5) * 8, css(tone(MOSS, clamp((0.3 + r() * 0.42 - a * 0.16) * (o.gain ?? 1))))); } }, { ol: 2, sh: 0.6, shB: 6 });
  return { b, c: vis };
}
// 木立ち：骨 c の上に、奥から手前へ。L は [骨の上の位置 0〜1, 高さ, 種類 0 松・1 杉, 奥へのずれ]
function grove(S, R, c, L, o = {}) {
  const Q = L.map(([t, h, kind, dz = 0], i) => { const q = c[clamp(Math.round(t * (c.length - 1)), 0, c.length - 1)], p = R.p(q[0], q[1] + q[3] * 0.86, q[2] + dz); return { p, h, kind, i }; }).sort((a, b) => a.p[3] - b.p[3]);
  S.layer((x) => { for (const { p, h, kind, i } of Q) { const k = (o.k || 0) + 0.05 * ((i * 7) % 3 - 1); if (kind) cedar(x, p[0], p[1] + 5, h, i * 13 + 5, k); else bonsai(x, p[0], p[1] + 5, h, i * 17 + 3, i % 2 ? 1 : -1, k); } }, { ol: 2.6, sh: 0.6, shB: 9 });
}
// 尾 8 本：体の後ろから左右へ跳ね上がる。先は剣のようにとがる
const TAILS = [
  [[-2.0, 3.6, -3, 1.0], [-5.6, 4.4, -3.4, 0.86], [-8.0, 6.4, -3.4, 0.62], [-8.35, 9.0, -3.3, 0.4], [-7.1, 10.6, -3.1, 0.16]],
  [[-1.6, 4.4, -3.2, 1.0], [-4.4, 6.4, -3.8, 0.8], [-6.1, 8.8, -3.8, 0.56], [-5.9, 10.8, -3.6, 0.34], [-4.6, 11.7, -3.4, 0.13]],
  [[-1.0, 4.6, -3.2, 1.0], [-2.5, 7.4, -4.2, 0.76], [-3.2, 9.8, -4.2, 0.5], [-2.5, 11.6, -4, 0.3], [-1.3, 12.0, -3.8, 0.1]],
  [[-3.0, 1.6, -2.2, 0.95], [-6.0, 1.8, -1.8, 0.8], [-7.6, 3.1, -1.2, 0.56], [-7.9, 5.0, -0.9, 0.34], [-7.1, 6.5, -0.7, 0.12]],
];
function tails(S, R) {
  const C = SC.map((c) => mix(c, '#2a1a2e', 0.38)), B = BL.map((c) => mix(c, '#2a0a18', 0.36));
  for (const T of [TAILS[2], TAILS[1], TAILS[0], TAILS[3]]) for (const s of [-1, 1]) { const b = T.map((q, i) => [q[0] * s, q[1] + (s > 0 ? 0.35 * Math.sin(i * 1.6) : 0), q[2], q[3]]); scaly(S, form(R, [b], { k: 7, th: 9 }), C, { rim: RIM, size: 21, gain: 0.86, ol: 3.6, over: (x, f) => plates(x, R, f, b, [s * 0.5, -0.6, 0.6], 34, 22, B, { gain: 0.8, rim: '#ffc0a0' }) }); }
}
// part 1：奥の胴・尾・森（奥の 4 本の首は、この絵より先に描く）。2：手前の胴と雲（手前の 4 本の首は、この絵より先に描く）
export function orochibody(part = 1) {
  const S = new Scene(), R = bodyRig();
  if (part === 1) {
    tails(S, R);
    const top = coil(S, R, 3.5, 5.7, 1.36, { gain: 0.8, n: 20, moss: 200 });
    grove(S, R, top.c, [[0.04, 150, 1], [0.13, 196, 1], [0.22, 230, 1], [0.3, 176, 1], [0.38, 262, 1], [0.47, 208, 1], [0.55, 276, 1], [0.63, 190, 1], [0.71, 244, 1], [0.8, 200, 1], [0.88, 168, 1], [0.96, 140, 1], [0.18, 96, 0, 1.0], [0.44, 104, 0, 1.1], [0.67, 96, 0, 1.0], [0.84, 88, 0, 0.9]], { k: -0.06 });
    const mid = coil(S, R, 5.7, 3.7, 1.46, { gain: 0.92, n: 30 });
    grove(S, R, mid.c, [[0.02, 150, 1], [0.08, 118, 1], [0.13, 96, 0, 0.7], [0.92, 122, 1], [0.98, 146, 1], [0.87, 94, 0, 0.7], [0.34, 80, 0, 0.9], [0.5, 92, 0, 1.0], [0.66, 82, 0, 0.9]], { k: 0 });
  } else {
    const low = coil(S, R, 6.9, 1.35, 1.5, { gain: 1, n: 38, moss: 360 });
    grove(S, R, low.c, [[0.03, 120, 1], [0.1, 98, 0, 0.6], [0.24, 80, 0, 0.9], [0.41, 74, 0, 1.0], [0.6, 82, 0, 1.0], [0.77, 78, 0, 0.9], [0.9, 100, 0, 0.6], [0.97, 116, 1]], { k: 0.04 });

  }
  return S.finish({ fit: false, edge: '#ffd8c8', edgeA: 0.6, glow: part === 1 ? [[500, 420, 470, '#c8401a', 0.3]] : [] });
}

// 全身（図鑑・影・カード）：部品を、ラン中と同じ構えに組む
const WORLD = 590;
export function orochi(f = 0) {
  if (f) return orochibody(f);
  const c = canvas(), x = c.getContext('2d'), V = { z: W / WORLD, ex: 0, ey: 0 }, cx = WORLD * 0.5, cy = WORLD * 0.5, N = [orochineck(0), orochineck(1)], G = orochihead(0), F = [orochiface(0), orochiface(1)], back = orochibody(1), front = orochibody(2);
  const OFF = [[-4, -10, 0.12], [8, -8, 0.06], [-8, 10, 0.16], [2, 14, -0.1], [0, -4, -0.06], [-6, 8, 0.1], [8, -10, -0.14], [-2, 8, 0.1]], neck = (H, i) => {
    const L = pose(H, cx, cy, 1, ...OFF[i]), w = (u) => (H.row ? 26 - 5 * u : 27 - 2 * u), m = L.length - 1, a = L[m][2], flip = flipFor(L[m >> 1][2]);
    if (H.row) risen(x, L, N[1], N[0], w, V, { flip }); else tube(x, L, N[0], w, V, { flip, cap: true });
    if (H.row) headAt(x, F[i % 2], L[m], [FJ[0] / W, FJ[1] / W], Math.PI, (w(1) / 104) * 1000, Math.cos(a) > 0, V); else headAt(x, G, L[m], [0.2, 0.5], 0, (w(1) / 148) * 1000, flipFor(a), V);
  }, body = (im) => { const q = BODY * V.z; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(im, W / 2 - q / 2, W / 2 - q * BC[1], q, q); };
  x.imageSmoothingQuality = 'high';
  body(back);
  HOME.forEach((H, i) => { if (H.row) neck(H, i); });
  body(front);
  HOME.forEach((H, i) => { if (!H.row) neck(H, i); });
  return c;
}
// 体の絵のまんなか（幅を 1 とした値。boss-art.js の c と同じ）
export const BC = [0.5, 0.58];
