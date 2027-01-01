// 子竜の絵：自機とおそろい（黒い影・白いふち・ジュエルの色に光る目）。その場でコードで描いて、ためておく ◆
import { GEMS } from './data.js';

const TAU = Math.PI * 2, INK = '#060609', cache = new Map();
// 座標は、体の半径を 1 とした値（下が +y、左向き）。輪郭の点は [x, y] がなめらか、[x, y, 1] が角
const trace = (x, r, L) => { const n = L.length, g = (k) => L[(k + n) % n]; x.beginPath(); for (let i = 0; i < n; i++) { const b = g(i), c = g(i + 1), a = b[2] ? b : g(i - 1), d = c[2] ? c : g(i + 2), k1 = b[2] ? 3 : 6, k2 = c[2] ? 3 : 6; if (!i) x.moveTo(b[0] * r, b[1] * r); x.bezierCurveTo((b[0] + (c[0] - a[0]) / k1) * r, (b[1] + (c[1] - a[1]) / k1) * r, (c[0] - (d[0] - b[0]) / k2) * r, (c[1] - (d[1] - b[1]) / k2) * r, c[0] * r, c[1] * r); } x.closePath(); };
const alpha = (h, a) => `rgba(${[1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))},${a})`;
const oval = (cx, cy, rx, ry, a = 0) => Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * TAU, X = Math.cos(t) * rx, Y = Math.sin(t) * ry; return [cx + X * Math.cos(a) - Y * Math.sin(a), cy + X * Math.sin(a) + Y * Math.cos(a)]; });
// ジュエルの色：glow 光・c 石・l 明るい所・d 暗い所（自機の目と同じ選び方）
export const whelpColor = (id) => { const g = GEMS[id] || GEMS.ruby; return g.rainbow ? { glow: '#d9c4ff', c: '#e0c9ff', l: '#9ff6ff', d: '#8a6fc4' } : { glow: g.glow || g.color, c: g.color, l: g.light, d: g.dark }; };

// 翼：0 上げた・1 下ろした・2 たたんだ。[2] が手首、[4]・[6]・[8] が指の先
const WINGS = [
  [[0.12, 0.02, 1], [0.32, -0.74], [0.6, -1.24, 1], [1.12, -1.34], [1.76, -1.18, 1], [1.42, -0.94], [1.54, -0.42, 1], [1.2, -0.42], [1.1, 0.04, 1], [0.8, -0.02], [0.62, 0.3, 1]],
  [[0.12, -0.02, 1], [0.5, -0.38], [1.0, -0.54, 1], [1.5, -0.36], [1.92, 0.1, 1], [1.5, 0.1], [1.46, 0.58, 1], [1.14, 0.4], [0.88, 0.74, 1], [0.7, 0.46], [0.5, 0.34, 1]],
  [[0.1, -0.04, 1], [0.34, -0.5], [0.66, -0.74, 1], [1.02, -0.46], [1.5, 0.06, 1], [1.12, 0.06], [1.16, 0.36, 1], [0.92, 0.28], [0.84, 0.56, 1], [0.66, 0.42], [0.5, 0.42, 1]],
];
const TAIL = [[0.62, 0.3], [1.06, 0.72], [1.5, 0.72], [1.7, 0.4], [1.58, 0.14, 1], [1.5, 0.42], [1.36, 0.5], [1.1, 0.42], [0.8, 0.06]], BODY = [oval(0.32, 0.4, 0.58, 0.44, 0.12), [[-0.62, -0.1], [0.12, -0.5], [0.62, 0.2], [0.1, 0.72], [-0.24, 0.42]]], HEAD = oval(-0.4, -0.44, 0.62, 0.53, -0.08), NOSE = oval(-0.88, -0.22, 0.35, 0.26, 0.1);
// 足・後ろへ流れる角（奥・手前）・首すじのとげ
const BITS = [oval(0.56, 0.8, 0.2, 0.17), oval(0.02, 0.8, 0.18, 0.17), [[-0.66, -0.84, 1], [-0.42, -1.2], [0.08, -1.44, 1], [-0.12, -1.12], [-0.26, -0.84, 1]], [[-0.26, -0.92, 1], [0.08, -1.08], [0.56, -1.1, 1], [0.3, -0.86], [0.1, -0.6, 1]], [[0.08, -0.56, 1], [0.38, -0.56, 1], [0.24, -0.26, 1]]];
const EYES = [[-0.79, -0.5, 0.115, 0.22], [-0.35, -0.48, 0.165, 0.265]];

// 小さなカット石
function stone(x, r, X, Y, s, g, lw, blur) {
  const H = [[0, -1.2], [0.85, -0.45], [0.85, 0.4], [0, 1.1], [-0.85, 0.4], [-0.85, -0.45]], put = (l) => { x.beginPath(); l.forEach(([a, b]) => x.lineTo((X + a * s) * r, (Y + b * s) * r)); x.closePath(); };
  put(H); const q = x.createLinearGradient((X - s) * r, (Y - s) * r, (X + s) * r, (Y + s) * r); q.addColorStop(0, g.l); q.addColorStop(0.5, g.c); q.addColorStop(1, g.d);
  x.shadowColor = g.glow; x.shadowBlur = 0.6 * r * blur; x.fillStyle = q; x.fill(); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = lw; x.lineJoin = 'round'; x.stroke();
  put([[0, -1.2], [-0.85, -0.45], [-0.25, -0.4]]); x.fillStyle = 'rgba(255,255,255,.72)'; x.fill();
}
// o：wing 翼、open 口、shut 目を閉じて笑う、deco 飾りの多さ（育つほど、尾の先の石が大きくなり、背中と額にも石が生える）
function paint(x, r, g, o, blur) {
  const wing = WINGS[o.wing || 0], lw = 0.125 * r, deco = o.deco || 0, all = [wing, TAIL, ...BODY, ...BITS, HEAD, NOSE];
  // 1 つの影にまとめて、外側だけに白いふちを付ける
  x.lineJoin = 'round'; x.shadowColor = g.glow; x.shadowBlur = 0.7 * r * blur; x.strokeStyle = '#fff'; x.lineWidth = lw * 2;
  for (const q of all) { trace(x, r, q); x.stroke(); }
  x.shadowBlur = 0; x.fillStyle = x.strokeStyle = INK; x.lineWidth = 0.02 * r;
  for (const q of all) { trace(x, r, q); x.fill(); x.stroke(); }
  // 翼の膜と骨
  const w = wing[2], G = x.createRadialGradient(w[0] * r, w[1] * r, 0, w[0] * r, w[1] * r, 1.5 * r);
  G.addColorStop(0, alpha(g.glow, 0.5)); G.addColorStop(1, alpha(g.glow, 0.05));
  x.save(); trace(x, r, wing); x.clip(); x.fillStyle = G; x.fillRect(-3 * r, -3 * r, 6 * r, 6 * r); x.strokeStyle = alpha(g.glow, 0.8); x.lineWidth = 0.05 * r;
  for (const i of [4, 6, 8]) { x.beginPath(); x.moveTo(w[0] * r, w[1] * r); x.quadraticCurveTo(((w[0] + wing[i][0]) / 2) * r, ((w[1] + wing[i][1]) / 2 - 0.05) * r, wing[i][0] * r, wing[i][1] * r); x.stroke(); }
  x.restore();
  // 胴と頭を、翼の手前に重ねる
  x.fillStyle = INK; for (const q of [...BODY, HEAD]) { trace(x, r, q); x.fill(); }
  x.strokeStyle = alpha(g.glow, 0.5); x.lineWidth = 0.045 * r; x.lineCap = 'round';
  for (const [a, b, c, d] of [[-0.31, 0.18, -0.07, 0.28], [-0.22, 0.4, 0.03, 0.48], [-0.04, 0.61, 0.15, 0.63]]) { x.beginPath(); x.moveTo(a * r, b * r); x.quadraticCurveTo(((a + c) / 2) * r, (b + 0.12) * r, c * r, d * r); x.stroke(); }
  stone(x, r, 1.6, 0, 0.19 + 0.05 * deco, g, lw * 0.55, blur);
  if (deco) for (const [a, b, s] of [[0.36, 0.06, 0.085], [0.6, 0.18, 0.075], [0.8, 0.34, 0.06]]) stone(x, r, a, b, s, g, lw * 0.3, blur * 0.5);
  if (deco > 1) stone(x, r, -0.58, -0.87, 0.1, g, lw * 0.35, blur * 0.7);
  for (const [ex, ey, a, b] of EYES) {
    x.shadowColor = g.glow; x.shadowBlur = 0.5 * r * blur;
    if (o.shut) { x.beginPath(); x.arc(ex * r, (ey + 0.06) * r, a * 1.15 * r, Math.PI * 1.1, Math.PI * 1.9); x.strokeStyle = g.glow; x.lineWidth = 0.075 * r; x.stroke(); x.shadowBlur = 0; continue; }
    const q = x.createLinearGradient(0, (ey - b) * r, 0, (ey + b) * r); q.addColorStop(0, g.d); q.addColorStop(0.5, g.c); q.addColorStop(1, g.l);
    x.beginPath(); x.ellipse(ex * r, ey * r, a * r, b * r, 0, 0, TAU); x.fillStyle = q; x.fill(); x.shadowBlur = 0;
    x.beginPath(); x.arc((ex - a * 0.3) * r, (ey - b * 0.4) * r, a * 0.4 * r, 0, TAU); x.fillStyle = '#fff'; x.fill();
  }
  x.fillStyle = alpha(g.glow, 0.9); x.beginPath(); x.arc(-1.07 * r, -0.28 * r, 0.034 * r, 0, TAU); x.fill();
  if (!o.open) return;
  // 開けた口：奥が光る。小さな牙 2 本
  x.beginPath(); x.moveTo(-1.17 * r, -0.13 * r); x.quadraticCurveTo(-0.86 * r, -0.1 * r, -0.6 * r, -0.17 * r); x.quadraticCurveTo(-0.7 * r, 0.24 * r, -0.98 * r, 0.17 * r); x.closePath();
  const q = x.createRadialGradient(-0.88 * r, 0, 0, -0.88 * r, 0, 0.34 * r); q.addColorStop(0, '#fff'); q.addColorStop(0.4, g.l); q.addColorStop(1, g.c); x.fillStyle = q; x.shadowColor = g.glow; x.shadowBlur = 0.55 * r * blur; x.fill(); x.shadowBlur = 0;
  x.fillStyle = '#fff'; for (const [a, b] of [[-1.08, -0.115], [-0.72, -0.13]]) { x.beginPath(); x.moveTo((a - 0.055) * r, b * r); x.lineTo((a + 0.055) * r, b * r); x.lineTo(a * r, (b + 0.13) * r); x.fill(); }
}

// ---- 卵。k ひびの数（0〜3）、part 割れたあとの 'top'・'bottom' だけを描く。c は描く先のキャンバス
const SHELL = [[0, -1.04], [0.45, -0.74], [0.75, -0.06], [0.68, 0.48], [0.38, 0.82], [0, 0.91], [-0.38, 0.82], [-0.68, 0.48], [-0.75, -0.06], [-0.45, -0.74]];
const RIFT = [[-0.9, -0.02], [-0.56, -0.2], [-0.36, 0.04], [-0.12, -0.2], [0.1, 0.04], [0.32, -0.18], [0.54, 0.02], [0.9, -0.14]], CRACKS = [[[0.12, -1.0], [0.0, -0.8], [0.2, -0.64], [0.06, -0.46], [0.2, -0.32]], RIFT.slice(0, 5), RIFT];
export function drawEgg(c, gem, k, part) {
  const S = c.width, x = c.getContext('2d'), r = S * 0.27, g = whelpColor(gem), lw = 0.1 * r, line = (l) => { x.beginPath(); l.forEach(([a, b]) => x.lineTo(a * r, b * r)); };
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S); x.translate(S * 0.5, S * 0.535); x.lineJoin = x.lineCap = 'round';
  if (part) { line([...RIFT, ...(part === 'top' ? [[2, -2], [-2, -2]] : [[2, 2], [-2, 2]])]); x.closePath(); x.clip(); }
  trace(x, r, SHELL); x.shadowColor = g.glow; x.shadowBlur = part ? 0 : 0.75 * r; x.strokeStyle = '#fff'; x.lineWidth = lw * 2; x.stroke(); x.shadowBlur = 0; x.fillStyle = INK; x.fill();
  x.save(); x.clip();
  // 中の光と、うろこの模様
  const G = x.createRadialGradient(0, 0.35 * r, 0, 0, 0.35 * r, 1.05 * r); G.addColorStop(0, alpha(g.glow, 0.2 + 0.1 * k)); G.addColorStop(1, alpha(g.glow, 0)); x.fillStyle = G; x.fillRect(-r, -1.2 * r, 2 * r, 2.4 * r);
  x.strokeStyle = alpha(g.glow, 0.42); x.lineWidth = 0.036 * r;
  for (let j = 0; j < 4; j++) for (let i = -3; i <= 3; i++) { x.beginPath(); x.arc((i + (j % 2) / 2) * 0.27 * r, (0.12 + j * 0.2) * r, 0.135 * r, 0.12 * Math.PI, 0.88 * Math.PI); x.stroke(); }
  if (part) { line(RIFT); x.strokeStyle = '#fff'; x.lineWidth = lw; x.stroke(); }
  // ひび：光がもれる
  else for (const l of CRACKS.slice(0, k)) { line(l); x.strokeStyle = g.glow; x.lineWidth = 0.1 * r; x.shadowColor = g.glow; x.shadowBlur = 0.5 * r; x.stroke(); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = 0.045 * r; x.stroke(); }
  x.restore();
  if (part !== 'top') stone(x, r, 0, 0.47, 0.17, g, lw * 0.5, 1);
}

// ---- 技の弾。石（先が上）・尾（右が先）・三日月の刃（右向き）
const small = (key, w, h, f) => { let c = cache.get(key); if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); cache.set(key, c); } return c; };
export const shotPic = (gem) => small(`shot:${gem}`, 72, 72, (x) => { x.translate(36, 37); stone(x, 20, 0, 0, 1, whelpColor(gem), 2.6, 0.7); });
// 大玉の石：カットの面が見える大きさ
export const bigPic = (gem) => small(`big:${gem}`, 168, 168, (x) => {
  const g = whelpColor(gem), s = 46, H = [[0, -1.2], [0.85, -0.45], [0.85, 0.4], [0, 1.1], [-0.85, 0.4], [-0.85, -0.45]], I = H.map(([a, b]) => [a * 0.52, b * 0.5 - 0.04]), put = (l) => { x.beginPath(); l.forEach(([a, b]) => x.lineTo(a * s, b * s)); x.closePath(); };
  x.translate(84, 86); x.lineJoin = 'round'; put(H); x.shadowColor = g.glow; x.shadowBlur = 18; x.fillStyle = g.c; x.fill(); x.shadowBlur = 0;
  // 面ごとの明るさ（左上から光が当たる）
  H.forEach((p, i) => { const q = H[(i + 1) % 6]; put([p, q, I[(i + 1) % 6], I[i]]); x.fillStyle = [g.c, g.d, g.d, g.d, g.c, g.l][i]; x.globalAlpha = [0.4, 0.45, 0.85, 0.65, 0.75, 0.9][i]; x.fill(); });
  x.globalAlpha = 1; put(I); const G = x.createLinearGradient(-20, -26, 20, 26); G.addColorStop(0, '#ffffff'); G.addColorStop(0.35, g.l); G.addColorStop(1, g.c); x.fillStyle = G; x.fill();
  x.strokeStyle = 'rgba(255,255,255,.5)'; x.lineWidth = 1.4; H.forEach((p, i) => { x.beginPath(); x.moveTo(p[0] * s, p[1] * s); x.lineTo(I[i][0] * s, I[i][1] * s); x.stroke(); }); put(I); x.stroke();
  put(H); x.strokeStyle = '#fff'; x.lineWidth = 4.6; x.stroke();
});
export const tailPic = (gem) => small(`tail:${gem}`, 128, 32, (x) => {
  const g = whelpColor(gem);
  for (const [h, c, a] of [[15, g.glow, 0.75], [6, '#ffffff', 0.85]]) { const G = x.createLinearGradient(0, 0, 128, 0); G.addColorStop(0, alpha(c, 0)); G.addColorStop(1, alpha(c, a)); x.fillStyle = G; x.beginPath(); x.moveTo(0, 16); x.quadraticCurveTo(90, 16 - h, 120, 16 - h); x.quadraticCurveTo(128, 16, 120, 16 + h); x.quadraticCurveTo(90, 16 + h, 0, 16); x.fill(); }
});
export const moonPic = (gem) => small(`moon:${gem}`, 128, 128, (x) => {
  const g = whelpColor(gem), G = x.createLinearGradient(44, 0, 100, 0); G.addColorStop(0, alpha(g.glow, 0)); G.addColorStop(0.55, g.glow); G.addColorStop(1, '#ffffff');
  x.beginPath(); x.arc(44, 64, 52, -1.2, 1.2); x.arc(18, 64, 63, 0.88, -0.88, true); x.closePath(); x.shadowColor = g.glow; x.shadowBlur = 12; x.fillStyle = G; x.fill(); x.shadowBlur = 0; x.strokeStyle = '#fff'; x.lineWidth = 2.4; x.beginPath(); x.arc(44, 64, 52, -1.16, 1.16); x.stroke();
});

// コマ：0 立つ・1 もぐもぐ・2 あーん・3 と 4 飛ぶ（翼を上げる・下ろす）・5 と 6 飛びながら口を開ける
const POSE = [{ wing: 2 }, { wing: 2, shut: 1 }, { wing: 2, open: 1 }, {}, { wing: 1 }, { open: 1 }, { wing: 1, open: 1 }];
// 正方形の絵。1 辺を 1 としたとき、体の半径は R、体の横幅は WIDE、口は MOUTH（まんなかからの差。左向き）
const R = 0.205;
export const WIDE = 3.3 * R, MOUTH = [-1.33 * R, 0.17 * R];
// c に、1 辺 S 画素で描く（大きく見せる絵は、線を少し太く）。f コマ・gem ジュエル・deco 飾り
export function drawPet(c, S, f, gem, deco) { c.width = c.height = S; const x = c.getContext('2d'); x.translate(S * (0.5 - 0.35 * R), S * (0.5 + 0.2 * R)); paint(x, S * R, whelpColor(gem), { ...POSE[f], deco }, S > 300 ? 1.2 : 1); return c; }
// ためておく絵。px は見せる大きさの画素数
export function whelpPic(f, gem, deco, px) {
  const S = px > 260 ? 840 : 260, key = `${f}:${gem}:${deco}:${S}`;
  if (cache.has(key)) return cache.get(key);
  if (cache.size > 40) cache.clear();
  const c = drawPet(document.createElement('canvas'), S, f, gem, deco);
  cache.set(key, c);
  return c;
}
