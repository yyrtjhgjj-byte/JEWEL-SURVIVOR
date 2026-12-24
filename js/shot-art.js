// =====================================================================
//  ウェポンの攻撃の絵（弾・刃・波・畑・光の尾・破片。イルカは render.js の dolphinSprite）
//  座標は半径 1。石は平らな面に分け、面の向きで明暗をつける（光は左上から。敵の絵の「結晶カット」と同じ考え方）
// =====================================================================
import { TAU, rand, ease } from './util.js';
import { softSprite as soft0, dotSprite as dot0, starSprite as star0 } from './render.js';
import { K, isRed, redRGB, reddenCtx, onRedChange } from './red.js';

// 色はどれも K() を通す（賢者の石のランでは赤になる。red.js）。描いておく絵は sprite・big の中で置き換わるので、その場で描く色だけ書く
const softSprite = (c) => soft0(K(c)), dotSprite = (c) => dot0(K(c)), starSprite = (c) => star0(K(c));

// [いちばん暗い, 暗い, 中間, 明るい, 光]、edge：外の縁、rim：内の縁、glow：まわりの光
export const SHOT_COL = {
  ruby: { ramp: ['#4a0314', '#960a2a', '#e0103c', '#ff4a66', '#ffd9dd'], edge: '#2a030d', rim: '#ffc4cd', glow: '#ff2d55' },
  sapphire: { ramp: ['#071650', '#1231a0', '#2358e0', '#5f97ff', '#e4efff'], edge: '#050d33', rim: '#cfe2ff', glow: '#3f7dff' },
  diamond: { ramp: ['#2d5f88', '#7fb4d6', '#c6e6f6', '#f0fbff', '#ffffff'], edge: '#0d2233', rim: '#ffffff', glow: '#8fd8ff' },
  alexG: { ramp: ['#04382a', '#0b6b50', '#17a87e', '#6fe8bd', '#e2fff4'], edge: '#021c15', rim: '#c4ffe8', glow: '#2fe0a0' },
  alexR: { ramp: ['#470a2c', '#8c1447', '#d02a63', '#ff7f9f', '#ffe4ea'], edge: '#260417', rim: '#ffc9d6', glow: '#ff4f86' },
  tourP: { ramp: ['#5a0c38', '#a81f63', '#ec4a90', '#ff9cc4', '#ffeaf3'], edge: '#1a0a18', rim: '#ffe0ec', glow: '#ff5f9a' },
  tourG: { ramp: ['#0b4023', '#14753f', '#2cb868', '#8cf0b0', '#ebfff2'], edge: '#1a0a18', rim: '#ffe0ec', glow: '#5fffa0' },
  kyanite: { ramp: ['#0a1b56', '#1a3fa4', '#3f74de', '#93bfff', '#eff7ff'], edge: '#050f30', rim: '#d3e6ff', glow: '#4f7dff' },
  amethyst: { ramp: ['#270a52', '#51209a', '#8a48dc', '#c69aff', '#f5eaff'], edge: '#12042a', rim: '#e6d2ff', glow: '#a566ff' },
  moonstone: { ramp: ['#27315f', '#5a6fb6', '#a3b6ee', '#e0e8ff', '#ffffff'], edge: '#0e1430', rim: '#f4f7ff', glow: '#8fa8ff' },
  amber: { ramp: ['#5a2200', '#a84a00', '#ec8a10', '#ffc64a', '#fff3c4'], edge: '#2c1000', rim: '#ffe9a8', glow: '#ffb52e' },
  obsidian: { ramp: ['#0c0616', '#23123c', '#4a2c78', '#9c74d8', '#f0e6ff'], edge: '#05020a', rim: '#b896ea', glow: '#8a55d8' },
  angelite: { ramp: ['#3f6da6', '#7fb0de', '#bcdcf8', '#e8f5ff', '#ffffff'], edge: '#1c3350', rim: '#ffffff', glow: '#8cc8ff' },
  angeliteE: { ramp: ['#96701c', '#d0a63c', '#f4dc8a', '#fff6cf', '#ffffff'], edge: '#40300a', rim: '#ffffff', glow: '#ffe28a' },
  angeliteP: { ramp: ['#983a62', '#d8709a', '#f8b4cc', '#ffe6ee', '#ffffff'], edge: '#401226', rim: '#ffffff', glow: '#ff9cc0' },
  rose: { ramp: ['#6a1026', '#b8264a', '#f0587a', '#ffa4b4', '#ffeef0'], edge: '#30050f', rim: '#ffd0d8', glow: '#ff6a7a' },
  garnet: { ramp: ['#430322', '#880a44', '#d01c68', '#ff5f9c', '#ffdfeb'], edge: '#26031a', rim: '#ffc9dd', glow: '#ff4d8d' },
};

const cache = new Map();
const RES = 3;
const UP = -Math.PI / 2;
// 大きさは 4 刻みに丸めて描いておく（引き伸ばしてぼやけないように、使う大きさに近い絵を持つ）
function sprite(key, half, draw) {
  const h = Math.min(72, Math.max(4, Math.ceil(half / 4) * 4));
  const k = `${key}:${h}`;
  let c = cache.get(k);
  if (c) return c;
  const pad = 1.28;
  c = document.createElement('canvas');
  c.width = c.height = Math.ceil(h * 2 * pad * RES);
  const x = reddenCtx(c.getContext('2d'));
  x.translate(c.width / 2, c.height / 2);
  x.scale(h * RES, h * RES);
  x.lineJoin = 'round';
  draw(x, 1 / h);
  c.pad = pad;
  cache.set(k, c);
  return c;
}
const put = (ctx, spr, half) => { const s = half * spr.pad; ctx.drawImage(spr, -s, -s, s * 2, s * 2); };

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function shade(ramp, v) {
  const t = Math.max(0, Math.min(0.999, v)) * (ramp.length - 1), i = Math.floor(t), f = t - i;
  const a = hex(ramp[i]), b = hex(ramp[i + 1]);
  return `rgb(${a.map((n, k) => Math.round(n + (b[k] - n) * f)).join(',')})`;
}
function poly(x, pts) {
  x.beginPath();
  pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])));
  x.closePath();
}
function facet(x, pts, col) {
  poly(x, pts);
  x.fillStyle = x.strokeStyle = col;
  x.lineWidth = 0.012;
  x.fill();
  x.stroke();
}
// 縁取り（暗い外縁と明るい縁）
function edges(x, pts, C, u) {
  poly(x, pts);
  x.strokeStyle = C.edge; x.lineWidth = 3.6 * u; x.stroke();
  x.strokeStyle = C.rim; x.lineWidth = 1.5 * u; x.stroke();
}

// ---- 先の尖った結晶の弾（右向き）
const BOLT = [[1, 0], [0.3, -0.4], [-0.62, -0.27], [-0.95, 0], [-0.62, 0.27], [0.3, 0.4]];
function drawBolt(x, u, C) {
  const [n, a, b, t, d, e] = BOLT, r0 = [0.34, -0.09], r1 = [-0.5, -0.06], r2 = [-0.5, 0.08], r3 = [0.34, 0.1];
  edges(x, BOLT, C, u);
  facet(x, [n, a, r0], shade(C.ramp, 0.8));
  facet(x, [n, r0, r3], shade(C.ramp, 1));
  facet(x, [n, r3, e], shade(C.ramp, 0.5));
  facet(x, [a, b, r1, r0], shade(C.ramp, 0.56));
  facet(x, [r0, r1, r2, r3], shade(C.ramp, 0.7));
  facet(x, [r3, r2, d, e], shade(C.ramp, 0.28));
  facet(x, [b, t, r1], shade(C.ramp, 0.42));
  facet(x, [t, r2, r1], shade(C.ramp, 0.3));
  facet(x, [t, d, r2], shade(C.ramp, 0.12));
}

// ---- ふちの点と中央の平らな面から、面に分けた石を描く。turn：光の向き（きらめきのコマ用）
function drawCut(x, u, C, rim, table, turn, spark) {
  const n = rim.length, cx = 0, cy = 0;
  edges(x, rim, C, u);
  for (let i = 0; i < n; i++) {
    const a = rim[i], b = rim[(i + 1) % n], p = table[i], q = table[(i + 1) % n];
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const lit = (pt, k) => 0.42 + 0.4 * Math.cos(Math.atan2(pt[1], pt[0]) - turn) + k;
    facet(x, [a, m, p], shade(C.ramp, lit([a[0] + p[0], a[1] + p[1]], 0.1)));
    facet(x, [m, b, q], shade(C.ramp, lit([b[0] + q[0], b[1] + q[1]], -0.08)));
    facet(x, [p, m, q], shade(C.ramp, lit(m, i % 2 ? 0.22 : -0.02)));
  }
  // 中央の面：中をのぞき込む三角に分ける
  for (let i = 0; i < n; i++) {
    const p = table[i], q = table[(i + 1) % n];
    const ang = Math.atan2(p[1] + q[1], p[0] + q[0]);
    facet(x, [p, q, [cx, cy]], shade(C.ramp, 0.5 - 0.3 * Math.cos(ang - turn) + (i % 2 ? 0.13 : -0.05)));
  }
  poly(x, table);
  x.strokeStyle = C.rim; x.globalAlpha = 0.55; x.lineWidth = 0.7 * u; x.stroke(); x.globalAlpha = 1;
  // 白い照り返し
  if (spark) facet(x, spark, '#ffffff');
}
const ring = (n, r, off, sx = 1) => Array.from({ length: n }, (_, i) => { const a = off + (i / n) * TAU; return [Math.cos(a) * r * sx, Math.sin(a) * r]; });
const ORB_RIM = ring(10, 1, -Math.PI / 2, 0.9), ORB_TAB = ring(10, 0.55, -Math.PI / 2, 0.9);
const H = [[0, -0.42], [0.3, -0.8], [0.7, -0.78], [0.97, -0.42], [0.9, 0.02], [0.52, 0.52]];
const HEART = [...H, [0, 0.98], ...H.slice(1).reverse().map(([a, b]) => [-a, b])];
const HEART_TAB = HEART.map(([a, b]) => [a * 0.54, b * 0.5 - (b < -0.4 && Math.abs(a) < 0.1 ? -0.03 : 0)]);
const LIGHT = -Math.PI * 0.75;

export const boltSprite = (id, half) => sprite(`bolt:${id}`, half, (x, u) => drawBolt(x, u, SHOT_COL[id]));
export const orbSprite = (f, half) => sprite(`orb:${f}`, half, (x, u) => drawCut(x, u, SHOT_COL.sapphire, ORB_RIM, ORB_TAB, LIGHT + (f ? 1.5 : 0), f ? null : [[-0.4, -0.3], [-0.14, -0.44], [-0.3, -0.12]]));
export const heartSprite = (half) => sprite('heart', half, (x, u) => drawCut(x, u, SHOT_COL.garnet, HEART, HEART_TAB, LIGHT, [[-0.42, -0.34], [-0.2, -0.4], [-0.34, -0.14]]));
const chipSprite = (id) => sprite(`chip:${id}`, 8, (x, u) => {
  const C = SHOT_COL[id], P = [[0.9, -0.1], [-0.3, -0.7], [-0.8, 0.45]];
  edges(x, P, { edge: C.edge, rim: C.ramp[3] }, u);
  facet(x, [P[0], P[1], [-0.15, -0.05]], shade(C.ramp, 0.95));
  facet(x, [P[1], P[2], [-0.15, -0.05]], shade(C.ramp, 0.6));
  facet(x, [P[2], P[0], [-0.15, -0.05]], shade(C.ramp, 0.35));
});

// ---- ダイヤモンド：細いひし形の破片（面にうすく虹の色が差す）
const DART = [[1, 0], [0.08, -0.4], [-0.95, 0], [0.08, 0.4]];
function drawDart(x, u) {
  const C = SHOT_COL.diamond, [n, a, t, b] = DART, m = [0.14, -0.06];
  edges(x, DART, C, u);
  facet(x, [n, a, m], '#ffffff');
  facet(x, [n, m, b], shade(C.ramp, 0.42));
  facet(x, [a, t, m], shade(C.ramp, 0.62));
  facet(x, [t, b, m], shade(C.ramp, 0.16));
  facet(x, [[0.55, -0.03], [0.14, -0.06], [0.2, 0.17]], '#ffd3ea');
  facet(x, [[-0.4, -0.03], [0.14, -0.06], [-0.1, -0.2]], '#fff3bf');
}

// ---- 縦に長い結晶（右向き）。cols：先から根元への色の並び、grain：縦の筋の数
function drawPrism(x, u, out, C, cols, grain) {
  const top = Math.max(...out.map((p) => p[1])), tip = out[0], n = out.length, neck = out[1][0];
  edges(x, out, C, u);
  x.save();
  poly(x, out);
  x.clip();
  const band = (y0, y1, v) => {
    const g = x.createLinearGradient(1, 0, -1, 0);
    cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), shade(k, v)));
    x.fillStyle = g;
    x.fillRect(-1, y0, 2, y1 - y0);
  };
  band(-top, -top * 0.3, 0.72);
  band(-top * 0.3, top * 0.34, 0.5);
  band(top * 0.34, top, 0.22);
  facet(x, [tip, out[1], [neck - 0.1, -top * 0.3]], shade(cols[0], 0.95));
  facet(x, [tip, [neck - 0.1, -top * 0.3], [neck - 0.1, top * 0.34]], shade(cols[0], 0.8));
  facet(x, [tip, [neck - 0.1, top * 0.34], out[n - 1]], shade(cols[0], 0.36));
  x.strokeStyle = '#ffffff';
  for (let i = 0; i < grain; i++) {
    const y = -top * 0.8 + (i / grain) * top * 1.6, a = -0.85 + ((i * 37) % 10) * 0.05;
    x.globalAlpha = i % 2 ? 0.16 : 0.34;
    x.lineWidth = 0.6 * u;
    x.beginPath();
    x.moveTo(a, y);
    x.lineTo(neck - 0.16 - ((i * 53) % 10) * 0.03, y);
    x.stroke();
  }
  x.restore();
}
const BLADE = [[1, 0], [0.12, -0.2], [-0.62, -0.12], [-1, 0], [-0.62, 0.12], [0.12, 0.2]];
const STICK = [[1, 0], [0.62, -0.3], [-0.76, -0.3], [-0.92, -0.12], [-0.92, 0.12], [-0.76, 0.3], [0.62, 0.3]];

// ---- 三日月の刃（面に分け、内側へ向かって暗くする）
function drawCrescent(x, u) {
  const C = SHOT_COL.moonstone, N = 10, o = [], c = [], m = [];
  for (let i = 0; i <= N; i++) {
    const v = (i / N) * 2 - 1, th = v * 1.85, k = [0.36 - 0.63 * v * v, 0.96 * v];
    o.push([Math.cos(th), Math.sin(th)]);
    c.push(k);
    m.push([o[i][0] * 0.55 + k[0] * 0.45, o[i][1] * 0.55 + k[1] * 0.45]);
  }
  edges(x, [...o, ...c.slice().reverse()], C, u);
  for (let i = 0; i < N; i++) {
    const v = i / N;
    facet(x, [o[i], o[i + 1], m[i + 1], m[i]], shade(C.ramp, 0.98 - v * 0.34 - (i % 2) * 0.1));
    facet(x, [m[i], m[i + 1], c[i + 1], c[i]], shade(C.ramp, 0.56 - v * 0.3 + (i % 2) * 0.1));
  }
}
// ---- 満月（乳白色の石の中に青い光がただよう）
function drawFullMoon(x, u) {
  const C = SHOT_COL.moonstone, disc = () => { x.beginPath(); x.arc(0, 0, 1, 0, TAU); };
  disc();
  x.strokeStyle = C.edge; x.lineWidth = 3.6 * u; x.stroke();
  x.save();
  disc();
  x.clip();
  let g = x.createRadialGradient(-0.35, -0.4, 0.05, 0, 0, 1.05);
  g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, '#dfe7ff'); g.addColorStop(0.85, '#93a7e6'); g.addColorStop(1, '#5569b4');
  x.fillStyle = g; x.fillRect(-1, -1, 2, 2);
  x.fillStyle = '#7f93d6';
  for (const [a, b, q, al] of [[0.34, -0.3, 0.26, 0.4], [0.05, 0.02, 0.2, 0.32], [-0.36, 0.3, 0.24, 0.3], [0.42, 0.3, 0.15, 0.42], [-0.02, 0.6, 0.13, 0.36], [-0.55, -0.1, 0.1, 0.26]]) {
    x.globalAlpha = al; x.beginPath(); x.arc(a, b, q, 0, TAU); x.fill();
    x.globalAlpha = al * 0.9; x.strokeStyle = '#ffffff'; x.lineWidth = 0.7 * u; x.beginPath(); x.arc(a, b, q, 0.3, 2.1); x.stroke();
  }
  x.globalAlpha = 0.75;
  g = x.createRadialGradient(0.3, 0.45, 0, 0.3, 0.45, 0.75);
  g.addColorStop(0, 'rgba(110,170,255,0.9)'); g.addColorStop(1, 'rgba(110,170,255,0)');
  x.fillStyle = g; x.fillRect(-1, -1, 2, 2);
  x.restore();
  disc();
  x.strokeStyle = C.rim; x.lineWidth = 1.5 * u; x.stroke();
}

// ---- 金貨（まん中に琥珀）
function drawCoin(x, u) {
  const C = SHOT_COL.amber;
  const gold = (r, a, b) => { const g = x.createLinearGradient(-r, -r, r, r); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); };
  x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.strokeStyle = '#3a1c00'; x.lineWidth = 3.6 * u; x.stroke();
  gold(1, '#fff0a0', '#b87408');
  x.strokeStyle = 'rgba(110,60,0,0.55)'; x.lineWidth = 0.035;
  for (let i = 0; i < 32; i++) { const a = (i / 32) * TAU; x.beginPath(); x.moveTo(Math.cos(a) * 0.86, Math.sin(a) * 0.86); x.lineTo(Math.cos(a) * 0.97, Math.sin(a) * 0.97); x.stroke(); }
  gold(0.82, '#c98612', '#ffe07a');
  gold(0.76, '#ffd95a', '#d8920f');
  x.save();
  x.scale(0.56, 0.56);
  drawCut(x, u * 1.5, C, ring(8, 1, UP - Math.PI / 8), ring(8, 0.55, UP - Math.PI / 8), LIGHT, [[-0.4, -0.3], [-0.14, -0.44], [-0.3, -0.12]]);
  x.restore();
  x.strokeStyle = '#fffbe0'; x.lineWidth = 1.2 * u; x.globalAlpha = 0.9;
  x.beginPath(); x.arc(0, 0, 0.93, Math.PI * 1.02, Math.PI * 1.5); x.stroke();
}

// ---- 羽根・花びら・葉
function drawFeather(x, u, C) {
  const up = [[1, -0.06], [0.7, -0.3], [0.3, -0.38], [0.22, -0.26], [0.02, -0.38], [-0.12, -0.24], [-0.34, -0.32], [-0.5, -0.12]];
  const dn = [[-0.5, 0.06], [-0.3, 0.18], [-0.02, 0.16], [0.1, 0.24], [0.5, 0.2], [1, -0.06]];
  edges(x, [...up, ...dn], C, u * 0.7);
  facet(x, [...up, [-0.5, 0]], shade(C.ramp, 0.9));
  facet(x, [[-0.5, 0], ...dn], shade(C.ramp, 0.55));
  x.strokeStyle = '#ffffff'; x.lineWidth = 0.05;
  x.beginPath(); x.moveTo(-1, 0.1); x.quadraticCurveTo(-0.2, -0.06, 0.92, -0.06); x.stroke();
}
function drawPetal(x, u) {
  const C = SHOT_COL.rose, P = [[0.95, -0.12], [0.6, -0.6], [0, -0.72], [-0.6, -0.42], [-0.9, 0], [-0.55, 0.45], [0.05, 0.62], [0.66, 0.4], [0.8, 0.1]], q = [-0.1, 0.02];
  edges(x, P, C, u);
  P.forEach((a, i) => facet(x, [a, P[(i + 1) % P.length], q], shade(C.ramp, [0.85, 0.95, 0.8, 0.6, 0.4, 0.3, 0.42, 0.55, 0.7][i])));
}
// 光を帯びたクローバー（葉ごとに明るい面と暗い面）
function drawCloverLeaf(x, u, four) {
  const ramp = four ? ['#a87408', '#e0ac1c', '#ffd83e', '#fff0a0', '#ffffff'] : ['#0a6a3c', '#17a860', '#36e08c', '#a4ffcd', '#ffffff'];
  const k = four ? 4 : 3, L = [[0, 0], [-0.3, -0.28], [-0.46, -0.62], [-0.32, -0.9], [-0.1, -0.92], [0, -0.78]], M = L.map(([a, b]) => [-a, b]);
  for (let i = 0; i < k; i++) {
    x.save();
    x.rotate((i / k) * TAU);
    poly(x, [...L, ...M.slice(1).reverse()]);
    x.strokeStyle = four ? '#5a3a00' : '#04331c'; x.lineWidth = 1.8 * u; x.stroke();
    facet(x, L, shade(ramp, 0.78 - i * 0.05));
    facet(x, M, shade(ramp, 0.52 - i * 0.05));
    x.restore();
  }
  x.fillStyle = '#ffffff';
  x.beginPath(); x.arc(0, 0, 0.14, 0, TAU); x.fill();
}
// 紅と翠が半分ずつの石（アレキサンドライトの進化後）
const CUSH = ring(8, 1, UP - Math.PI / 8), CUSH_T = ring(8, 0.55, UP - Math.PI / 8);
function drawAlex(x, u, id) {
  const one = (k) => drawCut(x, u, SHOT_COL[k], CUSH, CUSH_T, LIGHT, null);
  if (id !== 'alexB') one(id);
  else {
    one('alexG');
    x.save(); x.beginPath(); x.moveTo(-1.3, 1.3); x.lineTo(1.3, -1.3); x.lineTo(1.3, 1.3); x.closePath(); x.clip(); one('alexR'); x.restore();
    x.strokeStyle = '#ffffff'; x.lineWidth = 1.1 * u; x.globalAlpha = 0.8; x.beginPath(); x.moveTo(-0.68, 0.68); x.lineTo(0.68, -0.68); x.stroke(); x.globalAlpha = 1;
  }
  facet(x, [[-0.42, -0.34], [-0.14, -0.46], [-0.3, -0.14]], '#ffffff');
}

// 弾の絵（shot.kind ごと）
const ART = {
  bolt: (id, h) => boltSprite(id, h),
  dart: (id, h) => sprite('dart', h, drawDart),
  blade: (id, h) => sprite('blade', h, (x, u) => drawPrism(x, u, BLADE, SHOT_COL.kyanite, [SHOT_COL.kyanite.ramp, SHOT_COL.kyanite.ramp], 9)),
  stick: (id, h) => sprite('stick', h, (x, u) => drawPrism(x, u, STICK, SHOT_COL.tourP, [SHOT_COL.tourP.ramp, SHOT_COL.tourP.ramp, ['#a08a90', '#d8c8c8', '#fff2ee', '#fffafa', '#ffffff'], SHOT_COL.tourG.ramp, SHOT_COL.tourG.ramp], 4)),
  gem: (id, h) => sprite(`alex:${id}`, h, (x, u) => drawAlex(x, u, id)),
  moon: (id, h) => sprite('crescent', h, drawCrescent),
  coin: (id, h) => sprite('coin', h, drawCoin),
};
const PIECE = {
  shard: (id) => chipSprite(id),
  heart: () => heartSprite(8),
  feather: (id) => sprite(`feather:${id}`, 12, (x, u) => drawFeather(x, u, SHOT_COL[id])),
  petal: () => sprite('petal', 8, drawPetal),
};
export const isPiece = (kind) => kind in PIECE;

// 光の尾（右端が弾の側。なめらかな濃淡なので伸ばして使う）
const tails = new Map();
// 尾の形（濃さと、芯の色の混ぜ具合）は色によらず同じなので、1 度だけ求めて使い回す
let tailForm = null;
function tailMap() {
  const a = new Float64Array(128 * 32), h = new Float64Array(128 * 32);
  for (let i = 0; i < 128; i++) {
    const t = (i + 0.5) / 128, w = (0.18 + 0.82 * Math.pow(t, 0.8)) * (t > 0.7 ? Math.sqrt(Math.max(0.0001, 1 - ((t - 0.7) / 0.3) ** 2)) : 1), long = Math.pow(t, 1.5), end = Math.min(1, (1 - t) * 9);
    for (let j = 0; j < 32; j++) {
      const s = Math.max(0, 1 - Math.abs((j - 15.5) / 16) / w), o = j * 128 + i;
      a[o] = Math.pow(s, 1.5) * long * end;
      h[o] = Math.pow(s, 4) * t;
    }
  }
  return { a, h };
}
function tailSprite(col, core) {
  const k = col + core;
  let c = tails.get(k);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = 128; c.height = 32;
  const x = c.getContext('2d'), im = x.createImageData(128, 32), px = im.data, A = hex(K(col)), B = hex(K(core));
  const { a, h } = tailForm || (tailForm = tailMap());
  for (let i = 0, o = 0; i < a.length; i++, o += 4) {
    px[o] = A[0] + (B[0] - A[0]) * h[i];
    px[o + 1] = A[1] + (B[1] - A[1]) * h[i];
    px[o + 2] = A[2] + (B[2] - A[2]) * h[i];
    px[o + 3] = 255 * a[i];
  }
  x.putImageData(im, 0, 0);
  tails.set(k, c);
  return c;
}
function tail(ctx, col, core, len, wid, alpha) {
  ctx.globalAlpha = alpha;
  ctx.drawImage(tailSprite(col, core), -len, -wid / 2, len, wid);
}

// 通ってきた道をたどる帯（pts は新しい順の [x, y] の並び。弾の座標のまま）
function ribbon(ctx, pts, w, col, alpha, off = 0) {
  const n = pts.length / 2;
  if (n < 3) return;
  ctx.globalAlpha = alpha;
  ctx.fillStyle = K(col);
  ctx.beginPath();
  for (let q = 0; q < n * 2; q++) {
    const side = q < n ? 1 : -1, i = q < n ? q : n * 2 - 1 - q, j = Math.min(i, n - 2), k = i / (n - 1);
    const dx = pts[j * 2] - pts[j * 2 + 2], dy = pts[j * 2 + 1] - pts[j * 2 + 3], d = Math.hypot(dx, dy) || 1;
    const z = side * w * (1 - k) + off * Math.sin(i * 0.55) * Math.min(1, k * 4), x = pts[i * 2] - (dy / d) * z, y = pts[i * 2 + 1] + (dx / d) * z;
    if (q) ctx.lineTo(x, y); else ctx.moveTo(x, y);
  }
  ctx.fill();
}
// 円の軌道に沿って先へ細くなる帯。layers：[長さ, 太さ, 濃さ, 色]。as は始まりの角度の並び（同じ輪の分はまとめて塗る）
function arcTail(ctx, cx, cy, R, as, d, span, half, layers, M, scale) {
  for (const [len, wid, al, col] of layers) {
    ctx.globalAlpha = al * scale;
    ctx.fillStyle = K(col);
    ctx.beginPath();
    for (const a0 of as) {
      for (let i = 0; i <= M * 2; i++) {
        const out = i <= M, k = (out ? i : M * 2 - i) / M, a = a0 - d * span * len * k, rr = R + (out ? 1 : -1) * half * wid * (1 - k), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      }
    }
    ctx.fill();
  }
}

// 追いかける石の道（描くたびに配列を作らないように使い回す）
const PATH = [];
const DRAW = {
  dart(ctx, pr, S) {
    const h = S.half, C = SHOT_COL.diamond;
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    ctx.globalCompositeOperation = 'lighter';
    tail(ctx, C.glow, '#ffffff', h * 3.6 * Math.min(1, pr.age / 0.09), h * 0.95, 0.85);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    put(ctx, ART.dart(0, h), h);
  },
  // 槍：長い刃と、横に流れる細い光
  blade(ctx, pr, S, time, lite) {
    const h = S.half, C = SHOT_COL.kyanite, k = Math.min(1, pr.age / 0.1);
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    ctx.globalCompositeOperation = 'lighter';
    tail(ctx, C.glow, C.ramp[4], h * 3.4 * k, h * 0.8, 1);
    if (!lite) for (const y of [-0.3, 0.3]) { ctx.translate(-h * 0.2, h * y); tail(ctx, C.glow, '#ffffff', h * 1.9 * k, h * 0.13, 0.7); ctx.translate(h * 0.2, -h * y); }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    put(ctx, ART.blade(0, h), h);
  },
  // 紅と翠の結晶が、放電しながら跳ねる
  stick(ctx, pr, S, time, lite) {
    const h = S.half, k = Math.min(1, pr.age / 0.08);
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    ctx.globalCompositeOperation = 'lighter';
    tail(ctx, '#38d880', '#eafff2', h * 3.2 * k, h * 1.1, 0.85);
    if (!lite) {
      ctx.lineJoin = 'round';
      for (const [c, w, q] of [['#ff7fb4', 1.6, 1], ['#a8ffc8', 1.4, -1]]) {
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = K(c);
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(h * 0.8, 0);
        for (let i = 1; i <= 6; i++) ctx.lineTo(h * (0.8 - i * 0.55 * k), h * q * (i % 2 ? 0.5 : 0.1) * (0.6 + 0.6 * Math.sin(time * 90 + i * 7 + q)));
        ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    put(ctx, ART.stick(0, h), h);
  },
  // 追いかける石：曲がった道のとおりに光の帯が残る
  gem(ctx, pr, S, time, lite) {
    const h = S.half, both = S.id === 'alexB', T = pr.tr || (pr.tr = []);
    if (!(pr.trAt > pr.age - 0.02)) { pr.trAt = pr.age; T.unshift(pr.x, pr.y); if (T.length > (lite ? 14 : 28)) T.length = lite ? 14 : 28; }
    const C = SHOT_COL[both ? 'alexG' : S.id], pts = PATH;
    pts.length = 0;
    pts.push(pr.x, pr.y);
    for (let i = 0; i < T.length; i++) pts.push(T[i]);
    ctx.save();
    ctx.translate(-pr.x, -pr.y);
    ctx.globalCompositeOperation = 'lighter';
    if (both) {
      ribbon(ctx, pts, h * 0.4, SHOT_COL.alexG.glow, 0.6, h * 0.5);
      ribbon(ctx, pts, h * 0.4, SHOT_COL.alexR.glow, 0.6, -h * 0.5);
    } else {
      ribbon(ctx, pts, h * 0.75, C.glow, 0.32);
      ribbon(ctx, pts, h * 0.34, C.ramp[3], 0.6);
    }
    ctx.restore();
    const g = h * 2;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.6;
    ctx.drawImage(softSprite(C.glow), -g, -g, g * 2, g * 2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.rotate(pr.age * 5);
    put(ctx, ART.gem(S.id, h), h);
  },
  // 回る三日月：回った跡が弧になって残る
  moon(ctx, pr, S, time, lite) {
    const h = S.half, spr = ART.moon(0, h);
    ctx.rotate(pr.rot);
    ctx.globalCompositeOperation = 'lighter';
    const g = h * 1.7;
    ctx.globalAlpha = 0.45;
    ctx.drawImage(softSprite(SHOT_COL.moonstone.glow), -g, -g, g * 2, g * 2);
    arcTail(ctx, 0, 0, h * 0.78, [0.9], 1, 3.6, h, lite ? [[0.8, 0.22, 0.4, '#8fa8ff']] : [[1, 0.24, 0.26, '#6f8cff'], [0.7, 0.2, 0.34, '#9fb4ff'], [0.45, 0.12, 0.5, '#e6ecff']], 9, 1);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    put(ctx, spr, h);
  },
  // 落ちてくる金貨：くるくる裏返る（薄くなる向きでは縁の厚みが見える）
  coin(ctx, pr, S, time) {
    const h = S.half, c = Math.cos(time * 12 + pr.tx), f = Math.max(0.08, Math.abs(c));
    ctx.save();
    ctx.rotate(Math.PI / 2);
    ctx.globalCompositeOperation = 'lighter';
    tail(ctx, '#ffa21f', '#fff3c0', h * 4, h * 1.5, 0.7);
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = K('#8a5200');
    ctx.beginPath();
    ctx.ellipse(h * 0.16 * (1 - f), 0, h * f + h * 0.08, h, 0, 0, TAU);
    ctx.fill();
    ctx.scale(f, 1);
    put(ctx, ART.coin(0, h), h);
  },
};

// ---------------------------------------------------------------- 弾を描く（game.js の render から）
export function drawShot(ctx, pr, time, lite) {
  const S = pr.shot, C = SHOT_COL[S.id];
  ctx.save();
  ctx.translate(pr.x, pr.y);
  if (DRAW[S.kind]) DRAW[S.kind](ctx, pr, S, time, lite);
  else if (S.kind === 'bolt') {
    const h = S.half, grow = Math.min(1, pr.age / 0.09);
    ctx.rotate(Math.atan2(pr.vy, pr.vx));
    ctx.globalCompositeOperation = 'lighter';
    if (S.fire) {
      // 進化後：揺れる炎の尾
      const f = Math.sin(time * 38 + pr.max * 50 + pr.dmg) * 0.16;
      tail(ctx, '#ff5a1f', '#ffd27a', h * 4.8 * grow, h * (2.5 + f * 2), 1);
      if (!lite) { ctx.rotate(f * 0.35); tail(ctx, '#ff8a3a', '#fff0c0', h * 3 * grow, h * (1.5 - f), 1); ctx.rotate(-f * 0.35); }
    } else {
      tail(ctx, C.glow, C.ramp[4], h * 4.6 * grow, h * 1.7, 1);
      tail(ctx, C.glow, C.ramp[4], h * 2.6 * grow, h * 1.1, 0.8);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    put(ctx, boltSprite(S.id, h), h);
  } else if (S.kind === 'heart') {
    const h = S.half, spr = heartSprite(h);
    if (pr.fall) {
      // 進化後：空から落ちてくる
      ctx.globalCompositeOperation = 'lighter';
      ctx.save();
      ctx.rotate(Math.PI / 2);
      tail(ctx, C.glow, C.ramp[4], h * 5, h * 1.9, 0.75);
      ctx.restore();
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.rotate(Math.sin(pr.ft * 14 + pr.tx) * 0.16);
      put(ctx, spr, h);
    } else {
      // 地面の影（高く上がるほど離れて薄くなる）
      const up = Math.max(0, S.y0 - pr.y);
      ctx.globalAlpha = Math.max(0.1, 0.32 - up * 0.0012);
      ctx.fillStyle = '#05030a';
      ctx.beginPath();
      ctx.ellipse(0, h + 7 + Math.min(34, up * 0.22), h * 0.75, h * 0.26, 0, 0, TAU);
      ctx.fill();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5;
      const g = Math.max(pr.r, h) * 1.7;
      ctx.drawImage(softSprite(C.glow), -g, -g, g * 2, g * 2);
      ctx.globalCompositeOperation = 'source-over';
      // 残像（少し前にいた場所）
      const tilt = (t) => Math.max(-0.5, Math.min(0.5, pr.vx * 0.0024)) * Math.min(1.6, 0.4 + (pr.age - t) * 1.6) + Math.sin((pr.age - t) * 9) * 0.12;
      if (!lite) {
        for (const [t, a, k] of [[0.09, 0.16, 0.74], [0.045, 0.32, 0.88]]) {
          if (pr.age < t) continue;
          ctx.save();
          ctx.translate(-pr.vx * t, -pr.vy * t + 0.5 * pr.gravity * t * t);
          ctx.rotate(tilt(t));
          ctx.globalAlpha = a;
          put(ctx, spr, h * k);
          ctx.restore();
        }
      }
      ctx.globalAlpha = 1;
      ctx.rotate(tilt(0));
      // 投げた直後と落ちるときに、少し縦へ伸びる
      const st = Math.min(0.14, Math.abs(pr.vy) * 0.00022), pop = Math.min(1, 0.45 + pr.age * 6);
      ctx.scale((1 - st) * pop, (1 + st) * pop);
      put(ctx, spr, h);
    }
  }
  ctx.restore();
}

// サファイア：石・軌道の光の帯・石どうしを結ぶ線。orbs は { x, y, a, R, d }（d：回る向き）、n：1 つの輪の石の数
export function drawOrbs(ctx, p, orbs, n, half, time, scale, lite) {
  const C = SHOT_COL.sapphire;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  // 帯：先へ細くなる三日月形を、長さを変えて重ねる（継ぎ目のない濃淡になる）
  const span = Math.min(1.25, (TAU / n) * 0.85), LY = lite ? [[0.8, 0.7, 0.4, C.glow]] : [[1, 0.72, 0.3, C.glow], [0.62, 0.54, 0.38, C.glow], [0.32, 0.26, 0.45, '#a9caff']];
  for (let r = 0; r < orbs.length; r += n) if (orbs[r].R >= 4) arcTail(ctx, p.x, p.y, orbs[r].R, orbs.slice(r, r + n).map((o) => o.a), orbs[r].d, span, half, LY, lite ? 5 : 9, scale * (orbs.length > n ? 0.65 : 1));
  // 結ぶ線と、その上を走る光
  for (let r = 0; r < orbs.length; r += n) {
    if (n < 2) break;
    ctx.globalAlpha = 0.42 * scale;
    ctx.strokeStyle = K('#9cc4ff');
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    for (let k = 0; k < n; k++) ctx[k ? 'lineTo' : 'moveTo'](orbs[r + k].x, orbs[r + k].y);
    if (n > 2) ctx.closePath();
    ctx.stroke();
    if (lite) continue;
    const spr = dotSprite('#9cc4ff'), t = (time * 0.9) % 1;
    ctx.globalAlpha = 0.95 * scale;
    for (let k = 0; k < (n > 2 ? n : 1); k++) {
      const a = orbs[r + k], b = orbs[r + ((k + 1) % n)];
      ctx.drawImage(spr, a.x + (b.x - a.x) * t - 4, a.y + (b.y - a.y) * t - 4, 8, 8);
    }
  }
  const glow = softSprite(C.glow);
  ctx.globalAlpha = 0.6 * scale;
  for (const o of orbs) ctx.drawImage(glow, o.x - half * 1.75, o.y - half * 1.75, half * 3.5, half * 3.5);
  ctx.globalCompositeOperation = 'source-over';
  const A = orbSprite(0, half), B = orbSprite(1, half);
  orbs.forEach((o, i) => {
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = 1;
    put(ctx, A, half);
    // 光の当たる面が入れ替わって、石がきらめく
    ctx.globalAlpha = Math.pow(0.5 + 0.5 * Math.sin(time * 3.4 + i * 1.9), 2);
    if (ctx.globalAlpha > 0.12) put(ctx, B, half);
    ctx.restore();
  });
  ctx.restore();
}

// ---------------------------------------------------------------- 弾ではない攻撃（weapons.js の draw・drawArea から）
// 大きな輪・畑の絵：1 枚を描いておき、広さに合わせて伸ばす（やわらかい絵なので伸ばしてよい）
const bigs = new Map();
function big(key, unit, pad, draw) {
  let c = bigs.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = c.height = Math.ceil(unit * 2 * pad);
  const x = reddenCtx(c.getContext('2d'));
  x.translate(c.width / 2, c.height / 2);
  x.scale(unit, unit);
  x.lineJoin = 'round';
  draw(x, 1 / unit);
  c.pad = pad;
  bigs.set(key, c);
  return c;
}
const radial = (x, r0, r1, stops) => { const g = x.createRadialGradient(0, 0, r0, 0, 0, r1); for (const [k, c] of stops) g.addColorStop(k, c); return g; };
const rgba = (c, a) => `rgba(${hex(c).join(',')},${a})`;

// エンジェライト：羽根を編んだ輪
function auraSprite(id) {
  return big(`aura:${id}`, 280, 1.2, (x, u) => {
    const C = SHOT_COL[id];
    x.fillStyle = radial(x, 0.1, 1, [[0, rgba(C.glow, 0.02)], [0.7, rgba(C.glow, 0.1)], [1, rgba(C.glow, 0.34)]]);
    x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill();
    x.strokeStyle = C.ramp[3]; x.lineWidth = 2.4 * u; x.globalAlpha = 0.85; x.stroke();
    x.lineWidth = 1.2 * u; x.globalAlpha = 0.4; x.beginPath(); x.arc(0, 0, 0.86, 0, TAU); x.stroke();
    const N = 26;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * TAU;
      x.save();
      x.rotate(a);
      x.translate(1, 0);
      x.rotate(Math.PI / 2 + (i % 2 ? -0.42 : 0.34));
      x.scale(0.135, 0.135);
      x.globalAlpha = 0.72;
      drawFeather(x, u * 5, C);
      x.restore();
    }
  });
}
export function drawAura(ctx, p, R, id, time) {
  const c = auraSprite(id), s = R * c.pad;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(time * 0.22);
  ctx.drawImage(c, -s, -s, s * 2, s * 2);
  ctx.restore();
}

// アクアマリン：波（外は白い波がしら、内へ向かって水の色が薄れる）
function waveSprite(evo) {
  return big(`wave:${evo ? 1 : 0}`, 220, 1.1, (x, u) => {
    const col = evo ? ['#0f3fb8', '#3f8cff', '#cfe4ff'] : ['#0a8f98', '#3fe0da', '#e6fffe'];
    const R = (a, k) => 1 + (0.022 * Math.sin(a * 9 + k) + 0.014 * Math.sin(a * 23 + k * 3)) * 1;
    const loop = (k, r) => { x.beginPath(); for (let i = 0; i <= 240; i++) { const a = (i / 240) * TAU, q = r * R(a, k); x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); };
    loop(0, 1);
    x.fillStyle = radial(x, 0.62, 1.02, [[0, rgba(col[0], 0)], [0.55, rgba(col[0], 0.32)], [0.85, rgba(col[1], 0.62)], [1, rgba(col[1], 0.95)]]);
    x.fill();
    x.strokeStyle = col[2]; x.lineWidth = 5 * u; x.stroke();
    x.globalAlpha = 0.65; loop(2, 0.93); x.lineWidth = 2.4 * u; x.stroke();
    x.globalAlpha = 0.35; loop(4, 0.84); x.lineWidth = 1.6 * u; x.stroke();
    // 泡
    for (let i = 0; i < (evo ? 70 : 90); i++) {
      const a = i * 2.39996, q = 0.8 + ((i * 37) % 100) / 100 * 0.22, r = (evo ? 3 : 1.5) + ((i * 13) % 7) * (evo ? 1 : 0.7);
      x.beginPath();
      x.arc(Math.cos(a) * q, Math.sin(a) * q, r * u, 0, TAU);
      x.globalAlpha = 0.8;
      if (evo) { x.lineWidth = 1.4 * u; x.strokeStyle = col[2]; x.stroke(); } else { x.fillStyle = col[2]; x.fill(); }
    }
  });
}
export function drawWave(ctx, p, r, alpha, evo, spin) {
  const c = waveSprite(evo), s = r * c.pad;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(spin);
  ctx.globalAlpha = alpha;
  ctx.drawImage(c, -s, -s, s * 2, s * 2);
  ctx.restore();
}

// オブシディアン：黒曜石の刃の軌跡。外縁は自機を中心とする円、内縁は両端の刃先と結ぶ別の円弧（どちらも 1 本の弧なので、うねらない）
export function drawSlash(ctx, p, sl, half, k) {
  const sweep = Math.min(1, k * 2.2), h = Math.max(0.05, half * sweep), R = sl.R, al = 1 - k * k;
  const blade = (depth) => {
    const m = R * (1 - Math.min(depth, (1 - Math.cos(h)) * 0.62)), c = (m * m - R * R) / (2 * (m - R * Math.cos(h))), b = Math.atan2(R * Math.sin(h), R * Math.cos(h) - c);
    ctx.beginPath();
    ctx.arc(0, 0, R, -h, h);
    ctx.arc(c, 0, m - c, b, -b, true);
    ctx.closePath();
  };
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(sl.a - half * sl.dir + h * sl.dir);
  // 内へ溶ける紫の光
  const g = ctx.createRadialGradient(0, 0, R * 0.45, 0, 0, R);
  g.addColorStop(0, K('rgba(110,60,190,0)'));
  g.addColorStop(0.6, K('rgba(120,68,200,0.2)'));
  g.addColorStop(1, K('rgba(165,115,240,0.6)'));
  ctx.globalAlpha = al;
  ctx.fillStyle = g;
  blade(0.55);
  ctx.fill();
  // 黒い刃と、縁の照り返し
  for (const [d, col, a] of [[0.24, '#170a2b', 0.85], [0.1, '#8f62d6', 1], [0.035, '#f6eeff', 1]]) {
    ctx.globalAlpha = al * a;
    ctx.fillStyle = K(col);
    blade(d);
    ctx.fill();
  }
  ctx.restore();
}
// 闇の裂け目：ぎざぎざに割れた黒い口と、縁の紫の光
const RIFT = [[-1, 0.02], [-0.6, -0.12], [-0.42, -0.06], [-0.1, -0.3], [0.12, -0.14], [0.5, -0.2], [1, -0.02], [0.55, 0.1], [0.3, 0.08], [0.02, 0.28], [-0.24, 0.12], [-0.62, 0.16]];
export function drawRift(ctx, a, alpha, time) {
  const c = big('rift', 90, 1.25, (x, u) => {
    x.fillStyle = radial(x, 0, 1, [[0, 'rgba(140,80,230,0.55)'], [0.5, 'rgba(110,50,200,0.2)'], [1, 'rgba(90,40,180,0)']]);
    x.save(); x.scale(1, 0.55); x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill(); x.restore();
    poly(x, RIFT);
    x.strokeStyle = '#7a3fd0'; x.lineWidth = 7 * u; x.stroke();
    x.strokeStyle = '#d9bcff'; x.lineWidth = 2.6 * u; x.stroke();
    x.fillStyle = '#08020f'; x.fill();
  });
  const s = a.r * c.pad * (1 + 0.05 * Math.sin(time * 16 + a.seed * 9));
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.seed);
  ctx.globalAlpha = alpha;
  // 裂け目は横に平たいので、上下の透明なところは貼らない
  const f = 0.48, W = c.width;
  ctx.drawImage(c, 0, W * (0.5 - f / 2), W, W * f, -s, -s * f, s * 2, s * 2 * f);
  ctx.restore();
}

// エメラルド：光の畑（縁ほど明るい）。小さなクローバーがゆっくり巡り、光の粒が立ちのぼる
export function drawClovers(ctx, a, time, alpha, lite) {
  const c = big('field', 200, 1.06, (x, u) => {
    x.fillStyle = radial(x, 0, 1, [[0, 'rgba(120,255,180,0.10)'], [0.62, 'rgba(40,214,124,0.24)'], [0.9, 'rgba(30,196,110,0.46)'], [1, 'rgba(60,232,140,0.7)']]);
    x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.fill();
    // 縁の光（外は明るい線、内は細い線と、線の上の小さな葉）
    x.strokeStyle = '#a8ffd0'; x.lineWidth = 2 * u; x.globalAlpha = 0.9; x.beginPath(); x.arc(0, 0, 0.992, 0, TAU); x.stroke();
    x.strokeStyle = '#6dffb0'; x.lineWidth = 1.1 * u; x.globalAlpha = 0.45; x.beginPath(); x.arc(0, 0, 0.9, 0, TAU); x.stroke();
    x.globalAlpha = 0.75;
    for (let i = 0; i < 24; i++) {
      x.save();
      x.rotate((i / 24) * TAU);
      x.translate(0.9, 0);
      x.rotate(Math.PI / 2 + (i % 2 ? 0.5 : -0.5));
      facet(x, [[0, 0], [0.03, -0.017], [0.075, 0]], '#b4ffd8');
      facet(x, [[0, 0], [0.03, 0.017], [0.075, 0]], '#38d88a');
      x.restore();
    }
  });
  const age = a.max - a.life, s = a.r * c.pad * (0.7 + 0.3 * ease.outBack(Math.min(1, age / 0.25)));
  ctx.save();
  ctx.translate(a.x, a.y);
  // 葉ごとの位置と向きは、変換を 1 回で入れる（畑が重なると葉は 100 枚近くになる）
  const B = ctx.getTransform(), z = B.a;
  const turn = (x, y, q) => { const cs = Math.cos(q) * z, sn = Math.sin(q) * z; ctx.setTransform(cs, sn, -sn, cs, B.e + x * z, B.f + y * z); };
  turn(0, 0, a.seed + time * 0.12);
  ctx.globalAlpha = alpha * 0.9;
  ctx.drawImage(c, -s, -s, s * 2, s * 2);
  ctx.setTransform(B);
  // クローバー（範囲が大きくても描く数は 9 まで）。後ろにやわらかい光
  const n = Math.min(9, Math.max(4, Math.floor(a.r / 13)));
  const leaf = [sprite('clover3', 12, (q, u) => drawCloverLeaf(q, u, false)), a.clover ? sprite('clover4', 12, (q, u) => drawCloverLeaf(q, u, true)) : null];
  for (let pass = lite ? 1 : 0; pass < 2; pass++) {
    ctx.globalCompositeOperation = pass ? 'source-over' : 'lighter';
    if (pass) ctx.globalAlpha = alpha;
    for (let i = 0; i < n; i++) {
      const four = a.clover && i % 4 === 0, ang = a.seed + i * 2.4 + time * 0.4, d = a.r * (0.2 + ((i * 37) % 10) / 14);
      const pop = ease.outBack(Math.min(1, Math.max(0.01, (age - i * 0.03) / 0.25))), h = (7 + (i % 3) * 1.3) * (four ? 1.15 : 1) * pop, x = Math.cos(ang) * d, y = Math.sin(ang) * d;
      if (pass) {
        turn(x, y, (time + i) * 0.7);
        put(ctx, leaf[four ? 1 : 0], h);
      } else {
        const g = h * 2.3;
        ctx.globalAlpha = alpha * (0.5 + 0.25 * Math.sin(time * 3 + i * 2));
        ctx.drawImage(softSprite(four ? '#ffd23e' : '#2fe08a'), x - g, y - g, g * 2, g * 2);
      }
    }
  }
  ctx.setTransform(B);
  // 立ちのぼる光の粒（1 粒ずつ、出る場所と間隔をずらしてまたたく）
  const m = lite ? 5 : Math.min(18, Math.max(9, Math.floor(a.r / 6)));
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < m; i++) {
    const t = time * (0.45 + (i % 5) * 0.07) + i * 0.618, f = t - Math.floor(t), q = i * 2.39996 + Math.floor(t) * 1.7 + a.seed, d = a.r * Math.sqrt(((i * 0.618 + Math.floor(t) * 0.37) % 1) * 0.86);
    const h = (i % 4 === 0 ? 9 : 5.5) * (0.6 + 0.4 * Math.sin(f * Math.PI)), gold = a.clover && i % 5 === 0;
    ctx.globalAlpha = alpha * Math.sin(f * Math.PI) * (0.75 + 0.25 * Math.sin(time * 17 + i * 3));
    ctx.drawImage((i % 4 === 0 ? starSprite : dotSprite)(gold ? '#ffe27a' : i % 3 ? '#7dffb8' : '#d8ffe6'), Math.cos(q) * d + Math.sin(f * 5 + i) * 3 - h, Math.sin(q) * d + 8 - f * 26 - h, h * 2, h * 2);
  }
  ctx.restore();
  ctx.globalAlpha = 1;
}
// 火だまり：ゆらめく炎の舌
export function drawFire(ctx, a, time, alpha) {
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = alpha * 0.28;
  const s = a.r * (1 + Math.sin(time * 20 + a.x) * 0.08);
  ctx.drawImage(softSprite('#ff5a3d'), a.x - s, a.y - s, s * 2, s * 2);
  for (let i = 0; i < 3; i++) {
    const f = Math.sin(time * (11 + i * 3) + i * 2 + a.x);
    ctx.save();
    ctx.translate(a.x + (i - 1) * a.r * 0.45, a.y + a.r * 0.3);
    ctx.rotate(Math.PI / 2 + f * 0.12);
    tail(ctx, '#ff5a2f', '#ffd98a', a.r * (1.15 + f * 0.25 + (i === 1 ? 0.35 : 0)), a.r * 0.5, alpha * 0.4);
    ctx.restore();
  }
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
}
// 花びら（ロードクロサイトの炎に混じる）
export function drawFlamePetal(ctx, pr, t) {
  const h = Math.min(9, 4.5 + pr.r * 0.16);
  ctx.save();
  ctx.translate(pr.x, pr.y);
  ctx.rotate(pr.petal + pr.age * 9);
  ctx.scale(1, 0.45 + 0.55 * Math.abs(Math.cos(pr.age * 11 + pr.petal)));
  ctx.globalAlpha = Math.min(1, t * 2.5);
  put(ctx, PIECE.petal(), h);
  ctx.restore();
}

// オパール：太い光線。虹色の光が外へ流れ、その中をオパールの色のかけら（遊色）が駆け抜ける
const hsl = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); }; return [f(0), f(8), f(4)]; };
const BT = 512, BH = 128;
let beamTex = null;
// 横につなぎ目なく繰り返す 2 枚の絵（光の帯と、色のかけら）
// オパールの光線の彩度（1 で原色の虹。下げるほど乳白色に寄る）
const BEAM_SAT = 0.4;
const soften = (hex) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)), g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
  return `rgb(${c.map((v) => Math.round(g + (v - g) * BEAM_SAT))})`;
};
function beamPatterns(ctx) {
  if (beamTex) return beamTex;
  const make = (draw) => { const c = document.createElement('canvas'); c.width = BT; c.height = BH; draw(reddenCtx(c.getContext('2d'))); return ctx.createPattern(c, 'repeat'); };
  const body = make((x) => {
    const im = x.createImageData(BT, BH);
    // 赤のランでは、虹の色の代わりに赤の濃淡を流す
    const at = (i) => (isRed() ? redRGB(Array(3).fill(140 + 45 * Math.sin((i / BT) * TAU * 4))) : hsl((720 - (i / BT) * 360) % 360, 0.95 * BEAM_SAT, 0.58)), white = isRed() ? redRGB([255, 255, 255]) : [255, 255, 255];
    // 帯の太さの方向の濃淡は列によらず同じなので、行ごとに 1 度だけ求める
    const px = im.data, rows = Array.from({ length: BH }, (_, j) => {
      const v = Math.abs(j - BH / 2 + 0.5) / (BH / 2), core = Math.exp(-((v * 5.2) ** 2)), rim = Math.exp(-(((v - 0.6) * 22) ** 2)) * 0.5, wide = Math.exp(-((v * 1.5) ** 8)) * 0.5 + Math.exp(-((v * 1.5) ** 2)) * 0.22 + rim;
      return { wide, edge: Math.min(1, (1 - v) * 4), core, mix: Math.min(1, core * 0.92 + rim * 0.7) };
    });
    for (let i = 0; i < BT; i++) {
      const col = at(i), flow = 0.85 + 0.15 * Math.sin((i / BT) * TAU * 3);
      for (let j = 0; j < BH; j++) {
        const { wide, edge, core, mix } = rows[j], o = (j * BT + i) * 4;
        px[o] = col[0] + (white[0] - col[0]) * mix;
        px[o + 1] = col[1] + (white[1] - col[1]) * mix;
        px[o + 2] = col[2] + (white[2] - col[2]) * mix;
        px[o + 3] = 255 * Math.min(1, wide * flow * edge + core * 0.85);
      }
    }
    x.putImageData(im, 0, 0);
  });
  const fire = make((x) => {
    ['#ff5f8f', '#ffb03a', '#7dff8a', '#3fd8ff', '#8f7bff', '#ff7fe0', '#4ff5c8', '#ffe75a', '#5f9bff', '#ff8a5a', '#b8ff6a', '#d07bff'].forEach((c, i) => {
      const cx = (i / 12) * BT + ((i * 7) % 5) * 6, cy = BH * (0.5 + (((i * 5) % 7) / 7 - 0.43) * 0.74), w = 22 + ((i * 3) % 4) * 10, h = 8 + ((i * 5) % 3) * 4;
      for (const off of [-BT, 0, BT]) {
        const P = [[cx + w + off, cy], [cx + w * 0.1 + off, cy - h], [cx - w + off, cy - h * 0.2], [cx - w * 0.2 + off, cy + h]];
        x.globalAlpha = 0.95; poly(x, P); x.fillStyle = soften(c); x.fill();
        x.globalAlpha = 0.55; poly(x, [P[0], P[1], [cx + off, cy]]); x.fillStyle = '#ffffff'; x.fill();
      }
    });
  });
  return (beamTex = { body, fire });
}
// W は当たり判定の半分の幅。見た目の縁（帯の絵の 0.6 の所）は、その 65% に合わせる（ユーザーの指定。範囲が育っても画面を埋めないように）
const BEAM_LOOK = 0.65;
export function drawBeams(ctx, p, ang, n, L, W, time, lite) {
  const T = beamPatterns(ctx), tile = 190, hw = (W * BEAM_LOOK) / 0.6;
  const flow = (pat, h, speed, alpha, len) => {
    const kx = len / BT, off = (time * speed) % len;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.scale(kx, (h * 2) / BH);
    ctx.translate(off / kx, -BH / 2);
    ctx.fillStyle = pat;
    ctx.fillRect(-off / kx, 0, L / kx, BH);
    ctx.restore();
  };
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ang);
  ctx.globalCompositeOperation = 'lighter';
  for (let k = 0; k < n; k++) {
    flow(T.body, hw, 260, 0.95, tile);
    flow(T.fire, hw * 0.74, 430, 0.62, tile * 0.8);
    if (!lite) {
      // 光線に巻きつく 2 本の細い光
      ctx.lineWidth = 1.1;
      for (const [c, q] of [['#ffc2ea', 0], ['#b0f4ff', Math.PI]]) {
        ctx.strokeStyle = K(c);
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        for (let x = 0; x <= L; x += hw * 0.3) ctx[x ? 'lineTo' : 'moveTo'](x, Math.sin((x * 1.3) / hw - time * 20 + q) * hw * 0.5 * Math.min(1, x / 40));
        ctx.stroke();
      }
    }
    // 先端ではじける光
    const f = W * (1.55 + 0.2 * Math.sin(time * 40 + k)), st = starSprite('#e8dcff');
    ctx.globalAlpha = 0.9;
    ctx.drawImage(softSprite('#c8b0ff'), L - f, -f, f * 2, f * 2);
    ctx.save();
    ctx.translate(L, 0);
    ctx.rotate(time * 2.4);
    ctx.drawImage(st, -f, -f, f * 2, f * 2);
    ctx.restore();
    ctx.rotate(TAU / n);
  }
  ctx.restore();
}
// ムーンストーン（進化後）：軌道に光を引く満月
export function drawFullMoonAt(ctx, p, R, ang, h, lite) {
  const x = p.x + Math.cos(ang) * R, y = p.y + Math.sin(ang) * R, g = h * 1.9;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  arcTail(ctx, p.x, p.y, R, [ang], 1, 1.5, h, lite ? [[0.8, 0.8, 0.3, '#6f8cff']] : [[1, 0.85, 0.24, '#6f8cff'], [0.55, 0.6, 0.28, '#a9bcff']], 10, 1);
  ctx.globalAlpha = 0.7;
  ctx.drawImage(softSprite('#8fa8ff'), x - g, y - g, g * 2, g * 2);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.translate(x, y);
  put(ctx, sprite('fullmoon', h, drawFullMoon), h);
  ctx.restore();
}
// アメジスト：飛ぶ結晶と、敵に育つ結晶（外向きに生える）
export function drawAmeShot(ctx, x, y, a, h) {
  const C = SHOT_COL.amethyst;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.globalCompositeOperation = 'lighter';
  tail(ctx, C.glow, C.ramp[4], h * 4.4, h * 1.4, 1);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  put(ctx, boltSprite('amethyst', h), h);
  ctx.restore();
}
const quartz = (h) => sprite('quartz', h, (x, u) => {
  const C = SHOT_COL.amethyst, one = (dx, dy, rot, k) => { x.save(); x.translate(dx, dy); x.rotate(rot); x.scale(k, k); drawPrism(x, u / k, STICK, C, [C.ramp, C.ramp, C.ramp.map((c, i) => C.ramp[Math.max(0, i - 1)])], 2); x.restore(); };
  one(-0.4, -0.24, -0.42, 0.56);
  one(-0.4, 0.26, 0.5, 0.5);
  one(0, 0, 0, 0.92);
});
export function drawQuartz(ctx, x, y, a, h) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.translate(h * 0.45, 0);
  put(ctx, quartz(12), h);
  ctx.restore();
}

// 色の読み替えが切り替わったら、描いておいた絵を捨てて描き直す
onRedChange(() => {
  for (const m of [cache, tails, bigs]) {
    for (const c of m.values()) c.width = c.height = 1;
    m.clear();
  }
  beamTex = null;
});

// ---------------------------------------------------------------- 破片・羽根・花びら（位置と向きは fx.js が入れておく。fx.js の kind。PIECE のどれか。色の代わりに SHOT_COL の名前を渡す）
export function drawPiece(ctx, p, t) {
  ctx.globalAlpha = Math.min(1, t * 2.2);
  put(ctx, PIECE[p.kind](p.color), p.size * (0.45 + 0.55 * t));
}
// 弾の進む向きへ、扇の形に散らす
export function shatter(fx, id, x, y, dir, n, speed, size = 5, spread = 0.9, hearts = 0) {
  if (fx.ultra) return;
  // 粒が多いときは減らす（重くしない・ほかの光を押し出さない）
  const c = fx.parts.length;
  if (c > 240) return;
  if (fx.lite || c > 120) n = Math.ceil(n / 2);
  for (let i = 0; i < n; i++) {
    const a = dir + rand(-spread, spread), v = speed * rand(0.4, 1);
    fx.add(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(0.28, 0.5), size * rand(0.6, 1.15), id, i < hearts ? 'heart' : 'shard', { vr: rand(-14, 14) });
  }
}
// アイテムのボムの爆発：自機のところで火の玉が弾け、色とりどりの宝石のかけらが画面の端（R）まで飛ぶ
const BLAST = ['ruby', 'amber', 'alexG', 'sapphire', 'amethyst', 'diamond', 'tourP'];
export function gemBlast(fx, x, y, R) {
  const n = fx.ultra ? 10 : fx.lite ? 26 : 54;
  // 一掃した敵の光で粒がいっぱいのときは、古いものから捨てて場所を空ける
  const room = (fx.ultra ? 60 : fx.lite ? 200 : 500) - n - 16;
  if (fx.parts.length > room) fx.parts.splice(0, fx.parts.length - room);
  // 火の玉と煙
  fx.add(x, y, 0, 0, 0.42, 190, '#ff8a2a', 'dot');
  fx.add(x, y, 0, 0, 0.3, 110, '#ffd98a', 'dot');
  if (!fx.ultra) for (let i = 0; i < 9; i++) {
    const a = (i / 9) * TAU + rand(-0.2, 0.2), v = rand(150, 260);
    fx.add(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(0.5, 0.8), rand(24, 38), '#7a5a48', 'smoke');
    if (i % 2) fx.add(x, y, Math.cos(a) * v * 1.5, Math.sin(a) * v * 1.5, rand(0.35, 0.5), rand(40, 60), '#ff7a2a', 'dot');
  }
  // 衝撃の輪
  fx.ring(x, y, 24, R * 0.92, 0.5, '#ffb84a', 9);
  fx.ring(x, y, 12, R * 0.55, 0.36, '#fff0cc', 4);
  // かけら：drag 0.93 で、初速の約 0.23 倍の距離まで飛ぶ
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + rand(-0.12, 0.12), v = R * rand(1.3, 4.2);
    fx.add(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(0.55, 1), rand(8, 13), BLAST[i % BLAST.length], 'shard', { vr: rand(-12, 12), drag: 0.93 });
  }
}
// 弾が当たったときの散り方：[破片の数, 速さ, 大きさ, 広がり, ハートの数]
const HIT = { bolt: [4, 260, 5, 0.8], heart: [5, 260, 5, 2.6, 2], dart: [2, 240, 4, 1], blade: [3, 300, 5.5, 0.7], stick: [2, 220, 4.5, 1.2], gem: [3, 220, 4.5, 2], moon: [2, 200, 4.5, 1.4] };
export function shotHit(fx, pr) {
  const S = pr.shot, H = HIT[S.kind];
  if (!H) return;
  let id = S.id;
  if (S.kind === 'stick') id = pr.hit.size % 2 ? 'tourP' : 'tourG';
  else if (id === 'alexB') id = pr.hit.size % 2 ? 'alexG' : 'alexR';
  shatter(fx, id, pr.x, pr.y, Math.atan2(pr.vy, pr.vx), H[0] + (S.fire ? 2 : 0), H[1], H[2], H[3], H[4] || 0);
}
