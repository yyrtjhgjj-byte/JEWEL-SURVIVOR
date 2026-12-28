// ウロボロスの体と頭の絵：1 本につながった蛇
// 背骨は、頭から尾へ DS おきに並べた点（頭が 0 番）。鱗の帯（1 模様ぶん）を背骨に沿って短く切って貼り、
// 体の向きと光の向きの差で、明るい側を変えた帯を使い分ける
import { cut } from './strip.js';
const TAU = Math.PI * 2;
// 背骨の点の間隔・胴の太さ（半分）・模様 1 つの長さ・鱗の帯の細かさ（1 あたりの画素）・光の向きの段の数
export const DS = 8;
const GIRTH = 23;
const P = 72, Q = 2.5, LV = 7, MARGIN = 1.1;
// 体の全長（輪になったとき、尾の先が口に入る長さ）
export const bodyLen = (R) => TAU * R - 24;
const LX = -0.59, LY = -0.8;

// 頭からの距離 s での太さ（半分）。首で細く、胴で太く、尾へ細くなる
export function girth(s, L) {
  const neck = 0.7 + 0.3 * Math.min(1, s / 190) ** 0.8;
  const t = Math.min(1, (L - s) / (L * 0.5));
  if (t <= 0) return 0;
  const tail = 0.36 + 0.64 * t ** 0.8;
  return GIRTH * neck * tail * Math.min(1, (L - s) / 34) ** 0.7;
}

// 体の色：jade（第一形態）と aurum（輪を閉じたあと）。base 地の鱗、dia 菱形の模様、rim 菱形の縁、side 脇の腹板、gem 菱形の中の石
const SKIN = {
  jade: { edge: '#010806', base: ['#052018', '#0f6a42', '#5fe39a'], dia: ['#3a1c02', '#c8902a', '#fff0b0'], rim: '#010705', side: ['#3a2606', '#c69a4a', '#fff0c0'], line: ['#241602', '#a87c2c', '#f0dc9a'], gem: '#ff2f4a', eye: ['#ff5a3a', '#a8061c'] },
  aurum: { edge: '#0c0302', base: ['#4a1c02', '#e0a02a', '#fff2b4'], dia: ['#3a0208', '#d01c34', '#ffa08c'], rim: '#160402', side: ['#4a3010', '#e8cf9a', '#ffffff'], line: ['#3a2006', '#f2dca0', '#ffffff'], gem: '#5affc0', eye: ['#5affc0', '#067a5a'] },
};
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const css = (c, a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`;
const tone = (cols, t) => { const c = cols.map(hex); t = Math.max(0, Math.min(1, t)); return t < 0.5 ? mix(c[0], c[1], t * 2) : mix(c[1], c[2], t * 2 - 1); };

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const skins = new Map();
const H = GIRTH * MARGIN;
// 鱗の帯を描く（右が頭、左が尾）。鱗は胴の丸みで、脇へいくほど細く見える
function paintBase(kind) {
  const K = SKIN[kind], c = canvas(P * 2 * Q, Math.ceil(H * 2 * Q)), x = c.getContext('2d');
  x.setTransform(Q, 0, 0, Q, 0, c.height / 2);
  const W = GIRTH;
  x.fillStyle = K.edge;
  x.fillRect(0, -W, P * 2, W * 2);
  // 脇の腹板
  for (const s of [-1, 1]) for (let u = 0; u < P * 2; u += P / 10) {
    x.fillStyle = css(tone(K.side, 0.42));
    x.fillRect(u + 0.5, s > 0 ? W * 0.86 : -W * 0.985, P / 10 - 1.2, W * 0.125);
  }
  // 鱗：頭の側が尾の側に重なるので、尾の側から並べる
  const COLS = 15, sx = P / COLS, ROWS = 13;
  const y = (r) => W * 0.88 * Math.sin((r / (ROWS / 2 + 0.6)) * 1.28) / Math.sin(1.28);
  for (let i = -2; i <= COLS * 2 + 1; i++) for (let r = -(ROWS - 1) / 2; r <= (ROWS - 1) / 2; r++) {
    const u = (i + (r & 1 ? 0.5 : 0)) * sx, v = y(r), h = (y(r + 1) - y(r - 1)) / 2;
    // 菱形の模様：背の真ん中に並ぶ。縁の 1 列は黒く、外に細い明るい縁
    const du = Math.abs((((u % P) + P) % P) - P / 2) / (P / 2), d = du * 1.22 + Math.abs(r) / 5.4;
    const flat = 1 - Math.abs(r) / 9;
    const cols = d < 0.7 ? K.dia : d < 0.92 ? null : d < 1.04 ? K.line : K.base;
    const L = sx * 1.75, hh = h * 1.16;
    const shape = (k) => { x.beginPath(); x.moveTo(u + sx * 0.75, v - hh * 0.72 * k); x.quadraticCurveTo(u - L * 0.32 * k, v - hh * 0.98 * k, u - L * 0.62 * k, v); x.quadraticCurveTo(u - L * 0.32 * k, v + hh * 0.98 * k, u + sx * 0.75, v + hh * 0.72 * k); x.closePath(); };
    shape(1.12); x.fillStyle = K.rim; x.fill();
    if (!cols) { shape(0.86); x.fillStyle = css(mix(hex(K.rim), hex(K.base[1]), 0.22)); x.fill(); continue; }
    const g = x.createLinearGradient(u - L * 0.6, 0, u + sx * 0.8, 0);
    g.addColorStop(0, css(tone(cols, 0.62 * flat + 0.2)));
    g.addColorStop(0.45, css(tone(cols, 0.44 * flat + 0.06)));
    g.addColorStop(1, css(tone(cols, 0.12)));
    shape(0.9); x.fillStyle = g; x.fill();
    // 鱗の筋と、尾の側の光る縁
    x.strokeStyle = css(tone(cols, 0.95), 0.5 * flat); x.lineWidth = 0.32;
    x.beginPath(); x.moveTo(u + sx * 0.4, v); x.lineTo(u - L * 0.42, v); x.stroke();
    x.strokeStyle = css(tone(cols, 1), 0.72 * flat); x.lineWidth = 0.42;
    x.beginPath(); x.moveTo(u - L * 0.18, v - hh * 0.74); x.quadraticCurveTo(u - L * 0.42, v - hh * 0.5, u - L * 0.55, v); x.quadraticCurveTo(u - L * 0.42, v + hh * 0.5, u - L * 0.18, v + hh * 0.74); x.stroke();
  }
  // 菱形の真ん中の石
  for (const m of [0.5, 1.5]) {
    const u = P * m, gem = hex(K.gem), k = 1.15;
    const pt = [[4.6, 0], [0, -3.4], [-4.6, 0], [0, 3.4]].map((q) => [u + q[0] * k, q[1] * k]);
    x.beginPath(); pt.forEach((q) => x.lineTo(u + (q[0] - u) * 1.42, q[1] * 1.42)); x.closePath(); x.fillStyle = K.rim; x.fill();
    [[0, 1, 1], [1, 2, 0.45], [2, 3, 0.05], [3, 0, 0.6]].forEach(([a, b, t]) => { x.beginPath(); x.moveTo(u, 0); x.lineTo(...pt[a]); x.lineTo(...pt[b]); x.closePath(); x.fillStyle = css(t > 0.5 ? mix(gem, [255, 255, 255], (t - 0.5) * 1.3) : mix([20, 0, 10], gem, 0.4 + t)); x.fill(); });
  }
  return c;
}
// 光の向き l（-1〜1。+1 は帯の下の側から光が当たる）に合わせて、丸みの明暗を重ねた帯
function lit(kind, i) {
  const key = kind + i;
  let c = skins.get(key);
  if (c) return c;
  const base = skins.get(kind) || skins.set(kind, paintBase(kind)).get(kind);
  c = canvas(base.width, base.height);
  const x = c.getContext('2d'), l = (i / (LV - 1)) * 2 - 1, W = GIRTH;
  x.drawImage(base, 0, 0);
  x.setTransform(Q, 0, 0, Q, 0, c.height / 2);
  x.globalCompositeOperation = 'source-atop';
  // 影：光の反対側の脇ほど濃い
  const g = x.createLinearGradient(0, -W, 0, W);
  const N = 10;
  for (let j = 0; j <= N; j++) { const v = (j / N) * 2 - 1, nz = Math.sqrt(Math.max(0, 1 - v * v)), d = v * l * 0.72 + nz * 0.72; g.addColorStop(j / N, `rgba(0,0,8,${Math.max(0, Math.min(0.86, 0.9 - d * 1.05)).toFixed(3)})`); }
  x.fillStyle = g; x.fillRect(0, -W * 1.2, P * 2, W * 2.4);
  // つや：光の側に細く走る
  x.globalCompositeOperation = 'lighter';
  const hv = l * 0.5 * W, hw = W * 0.3, h = x.createLinearGradient(0, hv - hw, 0, hv + hw);
  const tint = css(tone(SKIN[kind].base, 0.95), 1).replace(/,1\)$/, '');
  h.addColorStop(0, `${tint},0)`); h.addColorStop(0.5, `${tint},0.34)`); h.addColorStop(1, `${tint},0)`);
  x.fillStyle = h; x.fillRect(0, hv - hw, P * 2, hw * 2);
  // 縁：外側の黒と、その内側の明るい線
  x.globalCompositeOperation = 'source-over';
  for (const s of [-1, 1]) {
    x.fillStyle = 'rgba(2,2,8,1)'; x.fillRect(0, s > 0 ? W * 0.97 : -W * 1.05, P * 2, W * 0.08);
    x.fillStyle = `${tint},${(0.42 + 0.4 * Math.max(0, s * l)).toFixed(2)})`; x.fillRect(0, s > 0 ? W * 0.95 : -W * 0.985, P * 2, W * 0.035);
  }
  skins.set(key, c);
  return c;
}
// ---------------------------------------------------------------- 頭（上から見た形。右が前。原点は首の付け根より前の、頭の真ん中）
const HW = 156, HH = 128, HX = 70;
// 輪郭の半分（+y の側）。upper は口を開けたときの上あご（持ち上がるので短く見える）
const SKULL = [[61, 0], [59, 7], [52, 12.5], [42, 16], [33, 17.5], [25, 21.5], [12, 27], [-2, 33], [-16, 35.5], [-28, 32], [-40, 24], [-52, 17.5], [-66, 16.5]];
const UPPER = [[43, 0], [41, 8], [36, 14], [29, 17.5], [22, 20.5], [12, 27], [-2, 34], [-16, 37], [-28, 33], [-40, 24], [-52, 17.5], [-66, 16.5]];
const LOWER = [[72, 0], [70, 7.5], [63, 13.5], [50, 18], [34, 22], [16, 28], [-6, 33], [-24, 30]];
const smooth = (x, half, close = true) => {
  const pt = [...half, ...half.slice(1).reverse().map((q) => [q[0], -q[1]])], n = pt.length;
  x.beginPath();
  for (let i = 0; i < n; i++) {
    const a = pt[(i + n - 1) % n], b = pt[i], d = pt[(i + 1) % n], e = pt[(i + 2) % n];
    if (!i) x.moveTo(b[0], b[1]);
    if (i === half.length - 1) x.lineTo(d[0], d[1]);
    else x.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
  }
  if (close) x.closePath();
};
const poly = (x, pts) => { x.beginPath(); pts.forEach((q) => x.lineTo(q[0], q[1])); x.closePath(); };
// 盾のような大きな鱗：暗い縁・面の明暗・光る縁
function plate(x, pts, cols, K, t = 0) {
  const ys = pts.map((q) => q[1]), xs = pts.map((q) => q[0]), cx = xs.reduce((a, b) => a + b) / xs.length, cy = ys.reduce((a, b) => a + b) / ys.length;
  const inn = (k) => pts.map((q) => [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k]);
  poly(x, pts); x.fillStyle = K.rim; x.fill(); x.lineWidth = 1.3; x.lineJoin = 'round'; x.strokeStyle = K.rim; x.stroke();
  const g = x.createLinearGradient(Math.max(...xs), 0, Math.min(...xs), 0);
  g.addColorStop(0, css(tone(cols, 0.62 + t))); g.addColorStop(0.5, css(tone(cols, 0.42 + t))); g.addColorStop(1, css(tone(cols, 0.22 + t)));
  poly(x, inn(0.93)); x.fillStyle = g; x.fill();
  x.strokeStyle = css(tone(cols, 0.95), 0.7); x.lineWidth = 0.6; poly(x, inn(0.86)); x.stroke();
  // 細い筋
  x.save(); poly(x, inn(0.8)); x.clip(); x.strokeStyle = css(tone(cols, 1), 0.2); x.lineWidth = 0.5;
  for (let i = -6; i <= 6; i++) { x.beginPath(); x.moveTo(cx + 14, cy + i * 1.8 - 3); x.lineTo(cx - 14, cy + i * 1.8 + 1.5); x.stroke(); }
  x.restore();
}
const mir = (f) => { for (const s of [1, -1]) f(s); };
const flip = (pts, s) => pts.map((q) => [q[0], q[1] * s]);
function horn(x, pts, w, cols, K) {
  // 根元から先へ細くなる角。pts は 2 次曲線の 3 点
  const N = 14, L = [], R = [], at = (t) => [(1 - t) ** 2 * pts[0][0] + 2 * t * (1 - t) * pts[1][0] + t * t * pts[2][0], (1 - t) ** 2 * pts[0][1] + 2 * t * (1 - t) * pts[1][1] + t * t * pts[2][1]];
  for (let i = 0; i <= N; i++) { const t = i / N, a = at(Math.max(0, t - 0.03)), b = at(Math.min(1, t + 0.03)), p = at(t), dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, q = w * (1 - t) ** 0.8; L.push([p[0] - (dy / d) * q, p[1] + (dx / d) * q]); R.push([p[0] + (dy / d) * q, p[1] - (dx / d) * q]); }
  const all = [...L, ...R.reverse()];
  poly(x, all); x.lineJoin = 'round'; x.strokeStyle = K.rim; x.lineWidth = 2.4; x.stroke();
  const g = x.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
  g.addColorStop(0, css(tone(cols, 0.3))); g.addColorStop(0.5, css(tone(cols, 0.55))); g.addColorStop(1, css(tone(cols, 0.95)));
  x.fillStyle = g; x.fill();
  x.save(); poly(x, all); x.clip(); x.strokeStyle = css(tone(cols, 0.05), 0.65); x.lineWidth = 0.8;
  for (let i = 1; i < 11; i++) { const p = at(i / 12), b = at(i / 12 + 0.03), dx = b[0] - p[0], dy = b[1] - p[1], d = Math.hypot(dx, dy) || 1; x.beginPath(); x.moveTo(p[0] - (dy / d) * w, p[1] + (dx / d) * w); x.lineTo(p[0] + (dy / d) * w, p[1] - (dx / d) * w); x.stroke(); }
  x.strokeStyle = css(tone(cols, 1), 0.8); x.lineWidth = 0.9; x.beginPath(); for (let i = 0; i <= N; i++) { const p = at(i / N); x.lineTo(p[0], p[1]); } x.stroke();
  x.restore();
}
// part：0 閉じた口、1 開いた口の下あご（尾や舌の下）、2 開いた口の上あご
function paintHead(kind, part) {
  const K = SKIN[kind], c = canvas(HW * Q, HH * Q), x = c.getContext('2d');
  x.setTransform(Q, 0, 0, Q, HX * Q, (HH / 2) * Q);
  x.lineJoin = 'round';
  if (part === 1) {
    smooth(x, LOWER); x.strokeStyle = 'rgba(2,2,8,1)'; x.lineWidth = 3; x.stroke();
    let g = x.createLinearGradient(70, 0, -10, 0); g.addColorStop(0, css(tone(K.base, 0.5))); g.addColorStop(1, css(tone(K.base, 0.12)));
    x.fillStyle = g; x.fill();
    x.strokeStyle = css(tone(K.base, 0.95), 0.8); x.lineWidth = 0.9; x.stroke();
    const inn = LOWER.map((q) => [q[0] * 0.95 - 1, q[1] * 0.78]);
    smooth(x, inn); g = x.createRadialGradient(50, 0, 2, 30, 0, 46); g.addColorStop(0, '#c23a4c'); g.addColorStop(0.45, '#6a0f24'); g.addColorStop(1, '#14020a');
    x.fillStyle = g; x.fill();
    // 下の歯
    mir((s) => { for (const [a, b, h] of [[64, 8, 7], [56, 12, 5.5], [48, 14.4, 5], [40, 16.4, 4.6]]) { poly(x, flip([[a + 2, b + 0.6], [a - 2.4, b + 1.4], [a - 1.4, b - h]], s)); x.fillStyle = '#f6f0ff'; x.fill(); x.strokeStyle = '#1a0510'; x.lineWidth = 0.6; x.stroke(); } });
    return c;
  }
  const open = part === 2, SH = open ? UPPER : SKULL;
  // 角：後ろへ流れる 2 対。頭の下に敷く
  mir((s) => {
    horn(x, flip([[-14, 28], [-38, 40], [-58, 58]], s), 5, K.dia, K);
    horn(x, flip([[-2, 27], [-18, 47], [-36, 53]], s), 3.6, K.dia, K);
  });
  // 牙：上あごの先から前へ
  if (open) mir((s) => { poly(x, flip([[34, 14.5], [38, 7.5], [60, 6]], s)); x.fillStyle = '#fbf6ff'; x.fill(); x.strokeStyle = '#1a0510'; x.lineWidth = 1; x.stroke(); poly(x, flip([[36, 5], [39, 2], [50, 2.6]], s)); x.fillStyle = '#dcd2ec'; x.fill(); x.stroke(); });
  smooth(x, SH); x.strokeStyle = 'rgba(2,2,8,1)'; x.lineWidth = 3.2; x.stroke(); x.fillStyle = K.edge; x.fill();
  x.save(); smooth(x, SH); x.clip();
  // 首と頬の細かい鱗
  const sx = 4.6, ex = open ? 40 : 58;
  for (let u = -72; u < ex; u += sx) for (let r = -11; r <= 11; r++) {
    const o = r & 1 ? sx / 2 : 0, v = r * 3.35, mid = Math.abs(r) < 3 && u < -30;
    const cols = mid ? K.dia : Math.abs(v) > 27 ? K.side : K.base, fl = 1 - Math.abs(v) / 52;
    x.beginPath(); x.ellipse(u + o, v, 3.9, 2.35, 0, 0, TAU); x.fillStyle = K.rim; x.fill();
    const g = x.createLinearGradient(u + o - 3.4, 0, u + o + 3, 0); g.addColorStop(0, css(tone(cols, 0.72 * fl))); g.addColorStop(1, css(tone(cols, 0.18)));
    x.beginPath(); x.ellipse(u + o - 0.2, v, 3.2, 1.8, 0, 0, TAU); x.fillStyle = g; x.fill();
  }
  // 頭の大きな鱗。口を開けたときは前半分を縮める
  const f = (pts) => pts.map((q) => [open && q[0] > 6 ? 6 + (q[0] - 6) * 0.68 : q[0], q[1]]);
  mir((s) => {
    plate(x, flip(f([[8, 0.4], [6, 9], [-8, 15], [-30, 11], [-34, 0.4]]), s), K.base, K, 0.12);
    plate(x, flip(f([[-8, 16.5], [6, 10.5], [10, 20], [-6, 27], [-24, 24], [-28, 13]]), s), K.base, K);
    plate(x, flip(f([[44, 0.4], [43, 7.5], [31, 10], [29, 0.4]]), s), K.base, K, 0.12);
    plate(x, flip(f([[56, 0.4], [54, 6.5], [45, 8], [46, 0.4]]), s), K.base, K, 0.2);
    plate(x, flip(f([[44, 8.8], [53, 8], [47, 13], [36, 15], [32, 11.4]]), s), K.base, K, 0.06);
  });
  plate(x, f([[29, 0], [27, 7.5], [9, 8], [3, 0], [9, -8], [27, -7.5]]), K.dia, K, 0.12);
  // 眉の金の鱗：目の上に張り出す
  mir((s) => plate(x, flip(f([[36, 11], [31, 15], [14, 21], [5, 19], [7, 11], [27, 9]]), s), K.dia, K, 0.1));
  x.restore();
  smooth(x, SH); x.strokeStyle = css(tone(K.base, 0.95), 0.75); x.lineWidth = 0.9; x.stroke();
  // 目：脇に張り出す赤い目
  mir((s) => {
    const q = f([[24, 21]])[0], a = -0.36;
    x.save(); x.translate(q[0], q[1] * s); x.scale(1, s); x.rotate(a);
    x.beginPath(); x.ellipse(0, 0, 8.6, 4.8, 0, 0, TAU); x.fillStyle = '#0a0206'; x.fill();
    const e = x.createRadialGradient(1, 0.4, 0.5, 0, 0, 7.6); e.addColorStop(0, '#fff3b8'); e.addColorStop(0.35, K.eye[0]); e.addColorStop(1, K.eye[1]);
    x.beginPath(); x.ellipse(0, 0.2, 7.2, 3.7, 0, 0, TAU); x.fillStyle = e; x.fill();
    x.beginPath(); x.ellipse(0.4, 0.2, 5.6, 0.9, 0, 0, TAU); x.fillStyle = '#12020a'; x.fill();
    x.beginPath(); x.ellipse(2.6, -1.4, 1.5, 0.8, 0, 0, TAU); x.fillStyle = '#ffffff'; x.fill();
    x.restore();
    // 眉の縁を目にかぶせる
    x.beginPath(); f([[37, 12.4], [28, 17.4], [15, 21.6], [7, 21]]).forEach((v) => x.lineTo(v[0], v[1] * s)); x.strokeStyle = K.rim; x.lineWidth = 3; x.stroke(); x.strokeStyle = css(tone(K.dia, 0.9)); x.lineWidth = 1.3; x.stroke();
    // 鼻の穴
    const no = f([[52, 6.4]])[0]; x.beginPath(); x.ellipse(no[0], no[1] * s, 2.1, 1, -0.5 * s, 0, TAU); x.fillStyle = '#020108'; x.fill();
  });
  // 額の石
  {
    const [u] = f([[17, 0]])[0], gem = hex(K.gem), pt = [[9, 0], [0, -5.2], [-9, 0], [0, 5.2]].map((q) => [u + q[0] * (open ? 0.8 : 1), q[1]]);
    poly(x, pt.map((q) => [u + (q[0] - u) * 1.3, q[1] * 1.34])); x.fillStyle = K.rim; x.fill(); x.strokeStyle = css(tone(K.dia, 0.95)); x.lineWidth = 0.8; x.stroke();
    [[0, 1, 1], [1, 2, 0.5], [2, 3, 0.05], [3, 0, 0.62]].forEach(([a, b, t]) => { poly(x, [[u + 1.4, -0.6], pt[a], pt[b]]); x.fillStyle = css(t > 0.5 ? mix(gem, [255, 255, 255], (t - 0.5) * 1.4) : mix([20, 0, 10], gem, 0.4 + t)); x.fill(); });
  }
  // 首の側は、胴の鱗へなじむように薄くする（角には掛けない）
  x.globalCompositeOperation = 'destination-out';
  const nk = x.createLinearGradient(-68, 0, -42, 0); nk.addColorStop(0, '#000'); nk.addColorStop(0.35, '#000'); nk.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = nk; x.fillRect(-HX, -22, 30, 44);
  return c;
}
const heads = new Map();
const headArt = (kind, part) => { const k = kind + part; let c = heads.get(k); if (!c) heads.set(k, c = paintHead(kind, part)); return c; };
// 頭にかける明暗（光の向きごと。なめらかなので粗く描いておく）
function headShade(part, i) {
  const k = 'sh' + part + ':' + i;
  let c = heads.get(k);
  if (c) return c;
  c = canvas(HW, HH);
  const x = c.getContext('2d'), l = (i / (LV - 1)) * 2 - 1, W = 36;
  x.setTransform(1, 0, 0, 1, HX, HH / 2);
  smooth(x, part === 2 ? UPPER : part === 1 ? LOWER : SKULL); x.fillStyle = '#000'; x.fill();
  x.globalCompositeOperation = 'source-in';
  const g = x.createLinearGradient(0, -W, 0, W);
  for (let j = 0; j <= 10; j++) { const v = (j / 10) * 2 - 1, d = v * l * 0.7 + Math.sqrt(Math.max(0, 1 - v * v)) * 0.75; g.addColorStop(j / 10, `rgba(0,0,8,${Math.max(0, Math.min(0.8, 0.78 - d * 1.05)).toFixed(3)})`); }
  x.fillStyle = g; x.fillRect(-HX, -HH / 2, HW, HH);
  x.globalCompositeOperation = 'destination-out';
  const nk = x.createLinearGradient(-68, 0, -42, 0); nk.addColorStop(0, '#000'); nk.addColorStop(0.35, '#000'); nk.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = nk; x.fillRect(-HX, -22, 30, 44);
  heads.set(k, c);
  return c;
}
// 頭を描く。(x, y) は頭の真ん中、a は向き。o：kind、open 口を開ける、tongue 舌の長さ（0〜1）、between() 下あごと上あごの間に描くもの（くわえた尾）、flash 光らせる強さ
export function drawSerpentHead(ctx, x, y, a, o = {}) {
  const m = ctx.getTransform(), z = m.a, k = o.k || 1, cs = Math.cos(a), sn = Math.sin(a), kind = o.kind || 'jade';
  const l = -sn * LX + cs * LY, li = Math.max(0, Math.min(LV - 1, Math.round(((l + 1) / 2) * (LV - 1))));
  const put = (dx = 0, dy = 0) => ctx.setTransform(cs * z * k, sn * z * k, -sn * z * k, cs * z * k, (x + dx) * z + m.e, (y + dy) * z + m.f);
  const img = (part) => { put(); ctx.drawImage(headArt(kind, part), -HX, -HH / 2, HW, HH); ctx.drawImage(headShade(part, li), -HX, -HH / 2, HW, HH); };
  // 影
  if (!o.flat) { put(4, 6); ctx.globalAlpha = 0.45; ctx.drawImage(headShade(o.open ? 2 : 0, 0), -HX, -HH / 2, HW, HH); ctx.globalAlpha = 1; }
  if (o.open) img(1);
  if (o.tongue > 0) {
    // 二股の舌
    const s = o.open ? 40 : 56, e = s + 40 * o.tongue, w = Math.sin((o.t || 0) * 26) * 5 * o.tongue;
    put(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [col, lw] of [['rgba(2,2,8,.9)', 4.4], ['#ff3a5c', 2.2]]) {
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(s, 0); ctx.quadraticCurveTo(s + (e - s) * 0.5, w * 0.6, e - 11, w); ctx.lineTo(e, w - 5); ctx.moveTo(e - 11, w); ctx.lineTo(e, w + 5); ctx.stroke();
    }
  }
  if (o.between) { ctx.setTransform(m); o.between(); }
  img(o.open ? 2 : 0);
  if (o.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = o.flash; put(); ctx.drawImage(headArt(kind, o.open ? 2 : 0), -HX, -HH / 2, HW, HH); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  ctx.setTransform(m);
}

// 描いておいた絵を捨てる（ランの始め）
export function clearSerpent() { for (const m of [skins, heads]) { for (const c of m.values()) c.width = c.height = 1; m.clear(); } }
// 出てきた瞬間・金に変わる瞬間に止まらないよう、ランの始めに 1 枚ずつ描いておく（i は 0 から SERPENT_WARM - 1）
export const SERPENT_WARM = LV * 2 + 6;
export function warmSerpent(i) {
  if (i < LV * 2) lit(i < LV ? 'jade' : 'aurum', i % LV);
  else headArt(i % 2 ? 'aurum' : 'jade', ((i - LV * 2) / 2) | 0);
}

// 体を描く。sp：背骨 { x, y, n, off }（頭から DS おき。off は、途中から描くときの最初の点の番号）、L：全長、o：
//   gild  頭から金に変わった長さ（0 で全部 jade、L 以上で全部 aurum）
//   glow  [{ s, a }] 光らせる所（当たった節。s は頭からの距離、a は強さ）
//   flat  影を付けない（アイコン用）、thick 太さの倍率
//   step  貼る間隔（1 か 2。低負荷で 2）、see(x, y) 画面の中か
export function drawSerpent(ctx, sp, L, o = {}) {
  const m = ctx.getTransform(), z = m.a, st = o.step || 1, X = sp.x, Y = sp.y, n = sp.n, off = sp.off || 0, thick = o.thick || 1;
  const strip = (i, kind, ext) => {
    const a = Math.max(0, i - st), b = Math.min(n - 1, i + st), dx = X[a] - X[b], dy = Y[a] - Y[b], d = Math.hypot(dx, dy) || 1, cs = dx / d, sn = dy / d;
    const w = girth((i + off) * DS, L) * thick;
    if (w < 0.6) return;
    // 帯の下の側（進む向きの右）と、光の来る向きの内積
    const l = -sn * LX + cs * LY, img = lit(kind, Math.max(0, Math.min(LV - 1, Math.round(((l + 1) / 2) * (LV - 1)))));
    const len = DS * st + ext * 2, u = (((-(i + off) * DS) % P) + P) % P + P * 0.5 - len / 2;
    ctx.setTransform(cs * z, sn * z, -sn * z, cs * z, X[i] * z + m.e, Y[i] * z + m.f);
    // 帯の上の位置 u は決まった数しか出てこないので、切り出した絵を使い回せる
    ctx.drawImage(cut(img, Math.round(u * Q), 0, Math.round(len * Q), img.height), -len / 2, -w * MARGIN, len, w * 2 * MARGIN);
  };
  // 尾から頭へ、少しずつ描く。影（地面と、下になった胴に落ちる）は 1 つ頭の側の分を先に敷き、つなぎ目が帯の下に隠れるようにする
  const CH = 6 * st, shade = (k) => {
    if (k < 0 || o.flat) return;
    const e = Math.min(n - 1, k + CH), w = girth(((k + e) / 2 + off) * DS, L) * thick;
    if (w < 1) return;
    ctx.setTransform(z, 0, 0, z, m.e, m.f);
    ctx.lineCap = 'butt'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(0,0,6,.42)'; ctx.lineWidth = w * 2 + 6;
    ctx.beginPath();
    for (let i = k; i <= e; i++) ctx.lineTo(X[i] + 2.5, Y[i] + 4);
    ctx.stroke();
  };
  const last = Math.floor((n - 1) / CH) * CH;
  shade(last);
  for (let k = last; k >= 0; k -= CH) {
    const e = Math.min(n - 1, k + CH), mid = Math.min(n - 1, k + (CH >> 1));
    if (o.see && !o.see(X[mid], Y[mid])) { shade(k - CH); continue; }
    shade(k - CH);
    for (let i = e; i >= k; i -= st) strip(i, (i + off) * DS < (o.gild || 0) ? 'aurum' : 'jade', DS * st * 0.16 + 0.6);
  }
  if (o.glow && o.glow.length) {
    ctx.globalCompositeOperation = 'lighter';
    for (const g of o.glow) {
      ctx.globalAlpha = g.a;
      const c = Math.round(g.s / DS);
      for (let i = Math.min(n - 1, c + 2); i >= Math.max(0, c - 2); i--) strip(i, (i + off) * DS < (o.gild || 0) ? 'aurum' : 'jade', 0);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.setTransform(m);
}
