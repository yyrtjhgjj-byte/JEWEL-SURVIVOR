// =====================================================================
//  第5章の瓦礫の絵。ステージごとに描き分ける（stages.js の rubble。ステージの見た目の違いは、ほとんどここで出る。ユーザーの希望）。
//  どれも 3 種類（v）× 掘れた割合の 3 段（k。進むほど崩れて、下の金が見える）
// =====================================================================
import { TAU } from './util.js';
import { bakedArt } from './render.js';
import { hashRng } from './gimmick-kit.js';

// 影と、下からのぞく金
function bed(x, r, k) {
  x.fillStyle = 'rgba(0,0,0,0.45)';
  x.beginPath(); x.ellipse(0, 12, 58, 26, 0, 0, TAU); x.fill();
  const coin = (cx, cy, R) => { x.fillStyle = '#7a4a08'; x.beginPath(); x.ellipse(cx, cy + 1.5, R, R * 0.5, 0, 0, TAU); x.fill(); x.fillStyle = '#ffc94a'; x.beginPath(); x.ellipse(cx, cy, R, R * 0.5, 0, 0, TAU); x.fill(); x.fillStyle = '#fff0b0'; x.beginPath(); x.ellipse(cx - R * 0.2, cy - R * 0.1, R * 0.45, R * 0.18, 0, 0, TAU); x.fill(); };
  for (let i = 0; i < 9 + k * 10; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 44; coin(Math.cos(a) * d, 10 + Math.sin(a) * d * 0.42, 4 + r() * 3); }
}
const lin = (x, x0, y0, x1, y1, ...st) => { const g = x.createLinearGradient(x0, y0, x1, y1); st.forEach((c, i) => g.addColorStop(i / (st.length - 1), c)); return g; };
const poly = (x, pts) => { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
const soft = (x, cx, cy, R, c) => { const g = x.createRadialGradient(cx, cy, 0, cx, cy, R); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(cx - R, cy - R, R * 2, R * 2); x.restore(); };

// ---- お通しの竜：折れた柱と石のかけら
function stone(x, r, v, k) {
  // 石：上面・左・右の 3 面で塗る
  const block = (cx, cy, w, h, d, a) => {
    x.save(); x.translate(cx, cy); x.rotate(a);
    const pts = [[-w, -h], [w, -h], [w, h], [-w, h]];
    x.lineJoin = 'round';
    x.fillStyle = '#3a332f'; x.strokeStyle = '#14100e'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(-w, h); x.lineTo(w, h); x.lineTo(w, h + d); x.lineTo(-w, h + d); x.closePath(); x.fill(); x.stroke();
    const gr = x.createLinearGradient(-w, -h, w, h); gr.addColorStop(0, '#a4968a'); gr.addColorStop(1, '#655a52');
    x.fillStyle = gr; x.beginPath(); pts.forEach(([a1, b1], i) => (i ? x.lineTo(a1, b1) : x.moveTo(a1, b1))); x.closePath(); x.fill(); x.stroke();
    x.strokeStyle = 'rgba(255,240,220,0.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-w + 1.5, h - 1.5); x.lineTo(-w + 1.5, -h + 1.5); x.lineTo(w - 1.5, -h + 1.5); x.stroke();
    x.strokeStyle = 'rgba(20,14,12,0.55)'; x.beginPath(); x.moveTo(-w * 0.3, -h); x.lineTo(-w * 0.05, 0); x.lineTo(-w * 0.35, h); x.stroke();
    x.restore();
  };
  const n = [9, 6, 3][k];
  const list = [];
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = 12 + r() * 34; list.push([Math.cos(a) * d, Math.sin(a) * d * 0.55 - 2, 8 + r() * 9, 6 + r() * 6, 5 + r() * 6, (r() - 0.5) * 0.9]); }
  list.slice(0, n).sort((a, b) => a[1] - b[1]).forEach((b) => block(...b));
  // 折れた柱（掘り切る前まで立っている）
  if (k < 2) {
    const cx = v === 1 ? -14 : v === 2 ? 16 : 0, h = 34 - k * 14, w = 13;
    const gr = x.createLinearGradient(cx - w, 0, cx + w, 0); gr.addColorStop(0, '#5a5049'); gr.addColorStop(0.35, '#c2b3a4'); gr.addColorStop(1, '#4a413b');
    x.fillStyle = gr; x.strokeStyle = '#14100e'; x.lineWidth = 2;
    x.beginPath(); x.moveTo(cx - w, 4); x.lineTo(cx - w, -h + 6); x.lineTo(cx - w * 0.3, -h); x.lineTo(cx + w * 0.2, -h + 9); x.lineTo(cx + w, -h + 2); x.lineTo(cx + w, 4); x.ellipse(cx, 4, w, 5, 0, 0, Math.PI); x.closePath(); x.fill(); x.stroke();
    x.strokeStyle = 'rgba(30,22,18,0.5)'; x.lineWidth = 1.4;
    for (const q of [-0.5, 0, 0.5]) { x.beginPath(); x.moveTo(cx + w * q, 6); x.lineTo(cx + w * q, -h + 10); x.stroke(); }
  }
}

// ---- 川の竜（ズメイ）：三つの首に合わせて、焼け落ちた丸太・氷漬け・雷に裂かれた木
// 丸太 1 本。(cx, cy) 中心・l 長さの半分・w 太さの半分・a 傾き・c 色（暗い・中・明るい）・end 切り口の色
function log(x, cx, cy, l, w, a, c, end, ember) {
  x.save(); x.translate(cx, cy); x.rotate(a); x.lineJoin = 'round';
  const e = w * 0.5;
  x.beginPath(); x.moveTo(-l, -w); x.lineTo(l, -w); x.ellipse(l, 0, e, w, 0, -Math.PI / 2, Math.PI / 2); x.lineTo(-l, w); x.ellipse(-l, 0, e, w, 0, Math.PI / 2, Math.PI * 1.5); x.closePath();
  x.fillStyle = lin(x, 0, -w, 0, w, c[2], c[1], c[0]); x.fill(); x.lineWidth = 2; x.strokeStyle = '#0c0806'; x.stroke();
  x.save(); x.clip();
  x.strokeStyle = 'rgba(0,0,0,0.5)'; x.lineWidth = 1;
  for (let i = -2; i <= 2; i++) { x.beginPath(); for (let q = -l; q <= l; q += 7) x.lineTo(q, i * w * 0.38 + Math.sin(q * 0.4 + i * 2 + cx) * 1.1); x.stroke(); }
  // 焼けた木の、赤く残るひび
  if (ember) { for (const [col, lw] of [['#c8300a', 2.6], ['#ffb040', 1.1]]) { x.strokeStyle = col; x.lineWidth = lw; for (let i = 0; i < 3; i++) { const q = -l * 0.7 + i * l * 0.62; x.beginPath(); x.moveTo(q, -w); x.lineTo(q + 3, -w * 0.3); x.lineTo(q - 2, w * 0.2); x.lineTo(q + 4, w); x.moveTo(q + 3, -w * 0.3); x.lineTo(q + 12, -w * 0.05); x.stroke(); } } }
  x.restore();
  x.beginPath(); x.ellipse(l, 0, e, w, 0, 0, TAU); x.fillStyle = end; x.fill(); x.lineWidth = 1.6; x.strokeStyle = '#0c0806'; x.stroke();
  x.lineWidth = 0.9; x.strokeStyle = 'rgba(30,16,8,0.7)'; for (const q of [0.66, 0.34]) { x.beginPath(); x.ellipse(l, 0, e * q, w * q, 0, 0, TAU); x.stroke(); }
  x.restore();
}
const flame = (x, cx, cy, h) => { for (const [c, m] of [['#c8300a', 1], ['#ff8a1e', 0.72], ['#ffe07a', 0.4]]) { const H = h * m, W = h * 0.34 * m; x.fillStyle = c; x.beginPath(); x.moveTo(cx, cy - H); x.quadraticCurveTo(cx + W * 0.4, cy - H * 0.55, cx + W, cy - H * 0.2); x.quadraticCurveTo(cx + W * 0.9, cy + 2, cx, cy + 2); x.quadraticCurveTo(cx - W * 0.9, cy + 2, cx - W, cy - H * 0.28); x.quadraticCurveTo(cx - W * 0.3, cy - H * 0.5, cx, cy - H); x.fill(); } };
// 焼け落ちた丸太小屋
function burnt(x, r, k) {
  const C = ['#0e0a09', '#2e2420', '#6a584c'], E = '#4a3426';
  soft(x, 0, 6, 62, `rgba(255,90,20,${0.4 - k * 0.1})`);
  const L = [[-6, 12, 40, 7.5, 0.1], [10, 4, 36, 7.5, -0.34], [-14, 0, 32, 7, 0.52], [4, -9, 34, 7, 0.04], [-2, -19, 26, 6.5, -0.16]];
  L.slice(0, [5, 3, 2][k]).forEach((q, i) => log(x, q[0] + (k ? (i - 1) * 12 : 0), q[1] + k * 4, q[2] * (1 - k * 0.16), q[3], q[4] * (1 + k * 0.6), C, E, true));
  // 立ったまま燃え残った柱
  if (k < 2) { log(x, -30, -14 + k * 8, 24 - k * 9, 6.5, -1.42, C, E, true); if (!k) log(x, 32, -10, 18, 6, -1.75, C, E, true); }
  for (const [a, b, h] of [[-31, -32, 22], [14, -20, 17], [34, 2, 13], [-12, 6, 15]].slice(0, 4 - k)) flame(x, a, b + k * 16, h);
}
// 氷の柱 1 本：左の面・右の面・先
function shard(x, cx, by, h, w, t) {
  const top = [cx + t * h, by - h], A = [cx - w, by], B = [cx + w * 0.24, by + w * 0.3], C = [cx + w, by - 1], a = [cx - w + t * h * 0.78, by - h * 0.76], b = [cx + w * 0.24 + t * h * 0.78, by - h * 0.7], c = [cx + w + t * h * 0.78, by - h * 0.78];
  x.lineJoin = 'round';
  poly(x, [A, a, top, c, C, B]); x.lineWidth = 2.6; x.strokeStyle = '#04202e'; x.stroke();
  x.globalAlpha = 0.9;
  poly(x, [A, a, b, B]); x.fillStyle = lin(x, A[0], by, a[0], a[1], '#3a92b8', '#d8f7ff'); x.fill();
  poly(x, [B, b, c, C]); x.fillStyle = lin(x, B[0], by, c[0], c[1], '#0e4a68', '#58b4d4'); x.fill();
  poly(x, [a, top, b]); x.fillStyle = '#f4fdff'; x.fill();
  poly(x, [b, top, c]); x.fillStyle = '#9ce0f4'; x.fill();
  x.globalAlpha = 1;
  x.strokeStyle = 'rgba(255,255,255,0.75)'; x.lineWidth = 1; x.beginPath(); x.moveTo(...B); x.lineTo(...b); x.lineTo(...top); x.stroke();
}
// 氷漬けの丸太
function frozen(x, r, k) {
  soft(x, 0, 0, 62, 'rgba(70,180,230,0.32)');
  if (k < 2) log(x, -2, 8, 38 - k * 8, 7, -0.12, ['#0e1a22', '#2c4450', '#6e8e9c'], '#7a8e96', false);
  const S = [[-26, 6, 40, 10, -0.22], [22, 4, 46, 10, 0.24], [-4, 0, 60, 13, 0.02], [-38, 16, 24, 8, -0.4], [38, 16, 28, 8, 0.36], [8, 18, 32, 10, 0.12], [-16, 20, 26, 9, -0.12]];
  S.filter((_, i) => i >= [0, 2, 3][k] && (k < 2 || i % 2)).forEach((q) => shard(x, q[0], q[1], q[2] * (1 - k * 0.3), q[3], q[4]));
  // 割れて散った氷
  for (let i = 0; i < 4 + k * 4; i++) { const a = r() * TAU, d = 30 + r() * 18, cx = Math.cos(a) * d, cy = 12 + Math.sin(a) * d * 0.45, s = 3 + r() * 4; poly(x, [[cx - s, cy], [cx - s * 0.2, cy - s * 1.2], [cx + s, cy - s * 0.1], [cx + s * 0.2, cy + s * 0.7]]); x.fillStyle = '#bdeeff'; x.fill(); x.lineWidth = 1.2; x.strokeStyle = '#0a3448'; x.stroke(); }
}
// 雷に裂かれた木
function riven(x, r, k) {
  const h = [62, 36, 16][k], C = ['#1a120c', '#4a3626', '#a08462'];
  soft(x, 0, -12, 60, `rgba(255,220,70,${0.34 - k * 0.08})`);
  x.lineJoin = 'round';
  // 根
  for (const [a, b] of [[-34, 18], [-16, 25], [14, 25], [34, 17]]) { x.beginPath(); x.moveTo(-12, 4); x.quadraticCurveTo(a * 0.6, 8, a, b); x.quadraticCurveTo(a * 0.4, 18, 12, 6); x.closePath(); x.fillStyle = C[1]; x.fill(); x.lineWidth = 1.8; x.strokeStyle = '#0c0806'; x.stroke(); }
  // 二つに裂けた幹
  for (const s of [-1, 1]) {
    const t = s * (10 + h * 0.34), top = -h;
    poly(x, [[0, 8], [s * 17, 10], [s * 15 + t * 0.4, top * 0.45], [t + s * 9, top + 4], [t + s * 3, top - 7], [t - s * 1, top + 5], [t - s * 6, top - 1], [s * 4 + t * 0.3, top * 0.42]]);
    x.fillStyle = lin(x, s * 18, 0, 0, 0, C[s < 0 ? 2 : 0], C[1]); x.fill(); x.lineWidth = 2; x.strokeStyle = '#0c0806'; x.stroke();
    // 裂けた内側（生木の色）と、焦げの筋
    poly(x, [[0, 6], [s * 5, 4], [s * 7 + t * 0.32, top * 0.45], [t - s * 1, top + 6], [t - s * 6, top], [s * 4 + t * 0.3, top * 0.42]]); x.fillStyle = '#e0b878'; x.fill();
    x.strokeStyle = 'rgba(40,20,6,0.8)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(s * 2, 4); x.lineTo(s * 5 + t * 0.3, top * 0.45); x.lineTo(t - s * 3, top + 5); x.stroke();
  }
  // 残った電気
  for (const [c, w] of [['rgba(255,214,60,0.8)', 3.6], ['#fffbe0', 1.3]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(-3, 12); x.lineTo(4, -2); x.lineTo(-3, -10); x.lineTo(5, -h * 0.4 - 4); x.moveTo(22, 14); x.lineTo(31, 6); x.lineTo(34, 13); x.lineTo(43, 5); x.moveTo(-24, 16); x.lineTo(-32, 9); x.lineTo(-36, 16); x.stroke(); }
  // 飛び散った木ぎれ
  for (let i = 0; i < 5 + k * 4; i++) { const a = r() * TAU, d = 26 + r() * 22; x.save(); x.translate(Math.cos(a) * d, 14 + Math.sin(a) * d * 0.42); x.rotate(r() * TAU); poly(x, [[-8, 0], [0, -2.4], [9, 0.4], [0, 2.2]]); x.fillStyle = i % 2 ? '#d8b070' : C[1]; x.fill(); x.lineWidth = 1.2; x.strokeStyle = '#0c0806'; x.stroke(); x.restore(); }
}

// 絵の並びと、掘ったときに飛び散るかけらの色
const KINDS = {
  stone: [[(x, r, v, k) => stone(x, r, v, k)], [['#a4968a', '#655a52', '#3a332f']]],
  river: [[(x, r, v, k) => burnt(x, r, k), (x, r, v, k) => frozen(x, r, k), (x, r, v, k) => riven(x, r, k)], [['#3a2c26', '#1c1614', '#ff7a2a'], ['#bdeeff', '#5ab4d4', '#ffffff'], ['#d8b070', '#4a3626', '#ffe95a']]],
};
export const rubble = (kind, z, v, k) => bakedArt(`nestrub:${kind}:${v}:${k}`, 76, z, (x) => {
  const r = hashRng(v + 11, 7, 5), [art] = KINDS[kind];
  bed(x, r, k);
  art[v % art.length](x, r, v, k);
});
export const dust = (kind, v) => { const l = KINDS[kind][1]; return l[v % l.length]; };
