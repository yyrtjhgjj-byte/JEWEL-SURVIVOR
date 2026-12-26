// =====================================================================
//  第5章の瓦礫の絵。ステージごとに描き分ける（stages.js の rubble。ステージの見た目の違いは、ほとんどここで出る。ユーザーの希望）。
//  どれも 3 種類（v）× 掘れた割合の 3 段（k。進むほど崩れて、下の金が見える）
// =====================================================================
import { TAU } from './util.js';
import { bakedArt } from './render.js';
import { hashRng, paintTaru } from './gimmick-kit.js';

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

// ---- 針の獣（ペルーダ）：住みかの橋・乗せてもらえなかった方舟・あふれた川に壊された水車
const leaf = (x, cx, cy, s, a, c) => { x.save(); x.translate(cx, cy); x.rotate(a); poly(x, [[0, -s], [s * 0.42, -s * 0.36], [s, -s * 0.3], [s * 0.52, s * 0.2], [s * 0.3, s * 0.8], [0, s * 0.42], [-s * 0.3, s * 0.8], [-s * 0.52, s * 0.2], [-s, -s * 0.3], [-s * 0.42, -s * 0.36]]); x.fillStyle = c; x.fill(); x.lineWidth = 0.9; x.strokeStyle = '#0a1a06'; x.stroke(); x.strokeStyle = 'rgba(220,255,170,0.5)'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(0, -s * 0.8); x.lineTo(0, s * 0.3); x.stroke(); x.restore(); };
const IVY = ['#2c5c1a', '#3f7c22', '#5a9e2e', '#7cc23e'];
// ツタの絡む石橋
function bridge(x, r, k) {
  const n = 9, R0 = 25, R1 = 45, cy = 20, up = [n, 5, 2][k];
  x.lineJoin = 'round';
  // 散った石
  for (let i = 0; i < 3 + k * 3; i++) { const a = r() * TAU, d = 22 + r() * 24, cx = Math.cos(a) * d, y = 12 + Math.sin(a) * d * 0.45, s = 6 + r() * 5; poly(x, [[cx - s, y - s * 0.4], [cx - s * 0.2, y - s * 0.9], [cx + s, y - s * 0.5], [cx + s * 0.9, y + s * 0.5], [cx - s * 0.8, y + s * 0.6]]); x.fillStyle = lin(x, cx - s, y - s, cx + s, y + s, '#9aa090', '#4a5046'); x.fill(); x.lineWidth = 1.8; x.strokeStyle = '#0c100a'; x.stroke(); }
  for (let i = 0; i < up; i++) {
    const a0 = Math.PI + (i / n) * Math.PI + 0.02, a1 = Math.PI + ((i + 1) / n) * Math.PI - 0.02, p = (R, a) => [Math.cos(a) * R, cy + Math.sin(a) * R], q = [p(R0, a0), p(R1 + (i % 2) * 3, a0), p(R1 + (i % 2) * 3, a1), p(R0, a1)], l = 0.5 - 0.5 * Math.cos(a0 + 0.6);
    // 厚み
    poly(x, q.map(([a, b]) => [a + 3, b + 6])); x.fillStyle = '#23281f'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#0c100a'; x.stroke();
    poly(x, q); x.fillStyle = lin(x, q[1][0], q[1][1], q[3][0], q[3][1], ['#b8bda8', '#8c927e'][l > 0.5 ? 0 : 1], '#565c4c'); x.fill(); x.stroke();
    x.strokeStyle = 'rgba(240,250,220,0.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(q[1][0] * 0.96, cy + (q[1][1] - cy) * 0.96); x.lineTo(q[2][0] * 0.96, cy + (q[2][1] - cy) * 0.96); x.stroke();
  }
  // 垂れるツタ
  for (let i = 0; i < [7, 4, 2][k]; i++) {
    const a = Math.PI * (1.08 + i * 0.125), x0 = Math.cos(a) * 45, y0 = cy + Math.sin(a) * 45, L = 16 + r() * 20;
    x.strokeStyle = '#1c3a10'; x.lineWidth = 1.8; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(x0 + 5, y0 + L * 0.5, x0 - 1 + r() * 5, y0 + L); x.stroke();
    for (let j = 0; j < 4; j++) leaf(x, x0 + (r() - 0.5) * 12, y0 + (j / 3) * L, 5 + r() * 2.6, (r() - 0.5) * 2 + 2.6, IVY[(i + j) % 4]);
  }
  for (let i = 0; i < 5; i++) leaf(x, (r() - 0.5) * 80, 14 + r() * 14, 4.6 + r() * 2.4, r() * TAU, IVY[i % 4]);
}
// 方舟の残骸：湾曲した肋材と、割れた舷側板
function ark(x, r, k) {
  const C = ['#1a100a', '#5a3a20', '#a87a48'];
  const rib = (x0, h, t) => { x.beginPath(); x.moveTo(x0 - 4, 18); x.quadraticCurveTo(x0 - 13 + t, -h * 0.4, x0 + 6 + t, -h); x.lineTo(x0 + 13 + t, -h + 3); x.quadraticCurveTo(x0 - 4 + t, -h * 0.4, x0 + 5, 19); x.closePath(); x.fillStyle = lin(x, x0 - 12, 0, x0 + 12, 0, C[2], C[1], C[0]); x.fill(); x.lineWidth = 2; x.strokeStyle = '#0c0704'; x.lineJoin = 'round'; x.stroke(); };
  [-34, -17, 0, 17, 34].slice(0, [5, 4, 2][k]).forEach((q, i) => rib(q, [40, 50, 56, 50, 38][i] * (1 - k * 0.24), 2 - i));
  // 板：舳先へ向かって反り上がる
  const N = [4, 2, 1][k];
  for (let i = 0; i < N; i++) {
    const y = 16 - i * 12, x1 = 46 - (i % 2) * 14 - k * 10, w = 9.5;
    x.beginPath(); x.moveTo(-48 + i * 3, y - 6 - i * 2); x.quadraticCurveTo(-10, y + 5, x1, y - 2); x.lineTo(x1 + 3, y - 2 - w * 0.45); x.lineTo(x1 - 4, y - w * 0.8); x.lineTo(x1 + 1, y - w - 2); x.quadraticCurveTo(-10, y + 5 - w, -48 + i * 3, y - 6 - i * 2 - w); x.closePath();
    x.fillStyle = lin(x, 0, y - w, 0, y + 4, '#c49a62', '#7a5028', '#3a2210'); x.fill(); x.lineWidth = 2; x.strokeStyle = '#0c0704'; x.stroke();
    x.strokeStyle = 'rgba(30,14,4,0.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-42 + i * 3, y - 10 - i * 2); x.quadraticCurveTo(-8, y + 1, x1 - 6, y - 6); x.stroke();
    // 木釘と、継ぎ目の瀝青
    for (const q of [-34, -17, 0, 17]) if (q < x1 - 6) { x.fillStyle = '#1a0d05'; x.beginPath(); x.arc(q, y - 5 + (Math.abs(q) < 20 ? 2.4 : -0.5), 1.7, 0, TAU); x.fill(); }
  }
  // 流れ着いた綱
  if (k < 2) { x.strokeStyle = '#0c0704'; x.lineWidth = 5; const rope = () => { x.beginPath(); x.moveTo(24, -30 + k * 14); x.quadraticCurveTo(46, -8, 34, 14); x.quadraticCurveTo(26, 26, 40, 24); x.stroke(); }; rope(); x.strokeStyle = '#d8bc84'; x.lineWidth = 2.8; rope(); }
  for (let i = 0; i < 4 + k * 3; i++) { const a = r() * TAU, d = 28 + r() * 18; x.save(); x.translate(Math.cos(a) * d, 14 + Math.sin(a) * d * 0.42); x.rotate(r() * TAU); poly(x, [[-9, -1.6], [7, -2.4], [10, 0], [-8, 2]]); x.fillStyle = i % 2 ? '#a87a48' : '#5a3a20'; x.fill(); x.lineWidth = 1.2; x.strokeStyle = '#0c0704'; x.stroke(); x.restore(); }
}
// 壊れた水車
function mill(x, r, k) {
  const R = 36, cx = 0, cy = -6, n = 10, from = -2.6, len = [TAU, 3.9, 2][k], C = '#0c0704', tall = 0.92;
  const at = (a, q) => [cx + Math.cos(a) * q, cy + Math.sin(a) * q * tall];
  soft(x, 0, 6, 56, 'rgba(90,220,200,0.2)');
  x.lineJoin = 'round'; x.lineCap = 'butt';
  const arc = (q, w, c) => { x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(...at(from + (i / 40) * len, q)); x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
  // 羽根板
  for (let i = 0; i < n; i++) { const a = from + (i / n) * TAU; if (a - from > len - 0.1) continue; const [x0, y0] = at(a, R - 5), [x1, y1] = at(a, R + 10), px = -Math.sin(a) * 6, py = Math.cos(a) * 6 * tall; poly(x, [[x0 - px, y0 - py], [x1 - px, y1 - py], [x1 + px, y1 + py], [x0 + px, y0 + py]]); x.fillStyle = lin(x, x0 - px, y0 - py, x0 + px, y0 + py, '#b08450', '#4e3018'); x.fill(); x.lineWidth = 1.8; x.strokeStyle = C; x.stroke(); }
  for (const q of [R, R - 14]) { arc(q, 7.5, C); arc(q, 4.4, '#8a5e30'); arc(q - 0.8, 1.3, '#d0a468'); }
  for (let i = 0; i < 5; i++) { const a = from + ((i + 0.5) / 5) * TAU; if (a - from > len) continue; const p = at(a, R); for (const [w, c] of [[7, C], [4, '#7a5028'], [1.2, '#c49a62']]) { x.beginPath(); x.moveTo(cx, cy); x.lineTo(...p); x.lineWidth = w; x.strokeStyle = c; x.stroke(); } }
  x.beginPath(); x.arc(cx, cy, 7.5, 0, TAU); x.fillStyle = '#5a5f58'; x.fill(); x.lineWidth = 2; x.strokeStyle = C; x.stroke(); x.beginPath(); x.arc(cx - 1.5, cy - 1.5, 2.6, 0, TAU); x.fillStyle = '#aab0a4'; x.fill();
  // 水草としぶき
  for (let i = 0; i < 6; i++) { const q = -34 + i * 13 + r() * 5; x.strokeStyle = ['#2f6a2c', '#4a9238'][i % 2]; x.lineWidth = 2.6; x.beginPath(); x.moveTo(q, 28); x.quadraticCurveTo(q + 3, 14, q + (r() - 0.5) * 16, 4 + r() * 8); x.stroke(); }
  for (let i = 0; i < 4 + k * 4; i++) { const a = r() * TAU, d = 28 + r() * 20; x.save(); x.translate(Math.cos(a) * d, 14 + Math.sin(a) * d * 0.42); x.rotate(r() * TAU); poly(x, [[-8, -2.4], [8, -2], [8, 2], [-8, 2.4]]); x.fillStyle = i % 2 ? '#b08450' : '#6a4220'; x.fill(); x.lineWidth = 1.2; x.strokeStyle = C; x.stroke(); x.restore(); }
}

// ---- 黄金の竜（ファフニール）：ねぐらの鉄の扉・黄金の眠るヒースの岩・黄金を詰めたカワウソの皮（神々が償いに払った袋 otrsgjöld）
// ヒース：低い茂みと、紫の小花
const HEATH = ['#3a2a3a', '#7a3f86', '#b05ab8', '#e79be6'];
function heath(x, r, cx, cy, w, n) {
  for (let i = 0; i < n; i++) {
    const q = cx + (r() - 0.5) * w, h = 9 + r() * 9, t = (r() - 0.5) * 9, y = cy + r() * 5;
    x.strokeStyle = i % 3 ? '#2c3a22' : '#46552e'; x.lineWidth = 1.7; x.beginPath(); x.moveTo(q, y); x.quadraticCurveTo(q + t * 0.3, y - h * 0.6, q + t, y - h); x.stroke();
    for (let j = 0; j < 5; j++) { x.fillStyle = HEATH[1 + ((i + j) % 3)]; x.beginPath(); x.arc(q + t * (0.45 + j * 0.13) + (r() - 0.5) * 3.4, y - h * (0.45 + j * 0.14), 1.5 + r() * 1.1, 0, TAU); x.fill(); }
  }
}
// 鉄の扉：「扉は鉄、枠も鉄、家の柱も鉄で、地に埋められていた」
function irondoor(x, r, k) {
  const C = '#08090c', lean = [0, 0.16, 0.5][k];
  soft(x, 0, 4, 58, `rgba(255,190,70,${0.18 + k * 0.12})`);
  x.lineJoin = 'round';
  // 扉の奥：金の光
  if (k) { poly(x, [[-25, 16], [-25, -22 + k * 14], [25, -24 + k * 16], [25, 16]]); x.fillStyle = lin(x, 0, -24, 0, 18, '#1a0c02', '#c8780e', '#ffe08a'); x.fill(); }
  // 柱と梁
  const bar = (pts) => { poly(x, pts); x.fillStyle = lin(x, pts[0][0], 0, pts[2][0], 0, '#8c95a6', '#4a515f', '#1c2028'); x.fill(); x.lineWidth = 2.2; x.strokeStyle = C; x.stroke(); };
  if (k < 2) { bar([[-36, 20], [-34, -40 + k * 12], [-25, -42 + k * 12], [-25, 20]]); bar([[25, 20], [25, -42 + k * 16], [34, -40 + k * 16], [36, 20]]); if (!k) bar([[-40, -36], [-38, -48], [38, -48], [40, -36]]); }
  // 扉の 2 枚：開くにつれて傾いて落ちる
  for (const s of k < 2 ? [-1, 1] : [1]) {
    x.save(); x.translate(s * 12 + (k === 2 ? -14 : 0), 16 + k * 2); x.rotate(s * lean + (k === 2 ? 0.7 : 0)); x.transform(1, 0, 0, k === 2 ? 0.55 : 1, 0, 0);
    poly(x, [[-12.5, 0], [-12.5, -52], [12.5, -52], [12.5, 0]]); x.fillStyle = lin(x, -12, -50, 12, 0, '#7c8698', '#3c4350', '#22262f'); x.fill(); x.lineWidth = 2.2; x.strokeStyle = C; x.stroke();
    for (const y of [-43, -26, -9]) { x.fillStyle = lin(x, 0, y - 4, 0, y + 4, '#a8b2c4', '#4c5462'); x.fillRect(-12, y - 3.5, 24, 7); x.lineWidth = 1; x.strokeRect(-12, y - 3.5, 24, 7); for (const q of [-8, 0, 8]) { x.fillStyle = '#d8e0ee'; x.beginPath(); x.arc(q, y - 0.6, 1.7, 0, TAU); x.fill(); } }
    x.fillStyle = 'rgba(160,70,20,0.35)'; for (let i = 0; i < 5; i++) x.fillRect(-11 + r() * 20, -50 + r() * 44, 2 + r() * 3, 5 + r() * 8);
    // 環の引き手
    x.strokeStyle = C; x.lineWidth = 4.4; x.beginPath(); x.arc(-s * 6, -30, 5, 0, TAU); x.stroke(); x.strokeStyle = '#ffc94a'; x.lineWidth = 2.3; x.stroke();
    x.restore();
  }
  heath(x, r, -34, 22, 22, 6); heath(x, r, 36, 22, 20, 5);
}
// ヒースの岩：割れ目から金がのぞく
function moor(x, r, k) {
  const R = [[[-40, 14], [-36, -12], [-18, -30], [4, -34], [14, -10], [6, 18], [-20, 22]], [[8, 18], [16, -10], [8, -32], [26, -28], [40, -8], [42, 14], [24, 22]], [[-18, 24], [-10, 6], [10, 4], [22, 22], [4, 30]]];
  soft(x, 4, -6, 56, `rgba(210,110,220,${0.2 - k * 0.04})`);
  if (k) { x.fillStyle = lin(x, 0, -20, 0, 20, '#8a4a06', '#ffd24a'); x.beginPath(); x.ellipse(6, 4, 22, 17, 0.2, 0, TAU); x.fill(); }
  R.slice(0, [3, 3, 2][k]).forEach((p, i) => {
    const o = k * (i ? 7 : -7), q = p.map(([a, b]) => [a * (1 - k * 0.1) + o, b * (1 - k * 0.24) + k * 3]);
    x.lineJoin = 'round'; poly(x, q.map(([a, b]) => [a + 1, b + 6])); x.fillStyle = '#1c1820'; x.fill(); x.lineWidth = 2.2; x.strokeStyle = '#0a080c'; x.stroke();
    poly(x, q); x.fillStyle = lin(x, q[1][0], q[2][1], q[4][0], q[q.length - 1][1], '#a59cae', '#655d70', '#3a3442'); x.fill(); x.stroke();
    x.save(); poly(x, q); x.clip(); x.strokeStyle = 'rgba(12,8,16,0.6)'; x.lineWidth = 1.4; for (let j = 0; j < 3; j++) { x.beginPath(); x.moveTo(q[1][0] + j * 13, q[2][1]); x.lineTo(q[1][0] + j * 13 + 8, q[2][1] + 20); x.lineTo(q[1][0] + j * 13 - 2, q[2][1] + 44); x.stroke(); }
    x.fillStyle = 'rgba(150,200,120,0.4)'; for (let j = 0; j < 4; j++) { x.beginPath(); x.ellipse(q[1][0] + r() * 34, q[2][1] + 5 + r() * 26, 4 + r() * 5, 2 + r() * 2, 0, 0, TAU); x.fill(); }
    x.restore(); x.strokeStyle = 'rgba(255,240,255,0.4)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(q[1][0] + 2, q[1][1] + 1); x.lineTo(q[2][0] + 1, q[2][1] + 2); x.lineTo(q[3][0], q[3][1] + 2); x.stroke();
  });
  heath(x, r, -30, 20, 34, 11 - k * 2); heath(x, r, 28, 22, 34, 11 - k * 2); if (!k) heath(x, r, 2, -30, 26, 6);
}
// 黄金を詰めたカワウソの皮。掘るにつれて縫い目が裂けて、中身があふれる
function otter(x, r, k) {
  soft(x, 0, 4, 58, `rgba(255,190,70,${0.2 + k * 0.1})`);
  const C = '#0c0705', sq = 1 - k * 0.22, F = ['#d2a274', '#8a5a36', '#432514'];
  x.lineJoin = 'round'; x.save(); x.translate(0, k * 5); x.scale(1, sq);
  // 尾 → 後ろ足 → 胴 → 前足 → 頭
  const part = (f, g) => { f(); x.fillStyle = g; x.fill(); x.lineWidth = 2.2; x.strokeStyle = C; x.stroke(); };
  part(() => { x.beginPath(); x.moveTo(26, 4); x.quadraticCurveTo(46, 0, 52, -20); x.quadraticCurveTo(58, 2, 44, 16); x.quadraticCurveTo(34, 22, 24, 18); x.closePath(); }, lin(x, 26, -18, 50, 20, F[1], F[2]));
  for (const [a, b, t] of [[22, 20, 0.3], [-14, 22, -0.2]]) part(() => { x.beginPath(); x.ellipse(a, b, 9, 5.4, t, 0, TAU); }, F[2]);
  part(() => { x.beginPath(); x.ellipse(4, 0, 33, 22, 0, 0, TAU); }, lin(x, 0, -22, 0, 22, F[0], F[1], F[2]));
  // 毛並み
  x.save(); x.beginPath(); x.ellipse(4, 0, 32, 21, 0, 0, TAU); x.clip(); for (let i = 0; i < 70; i++) { const a = -28 + r() * 64, b = -20 + r() * 40; x.strokeStyle = i % 2 ? 'rgba(40,18,8,0.55)' : 'rgba(255,220,170,0.4)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(a, b); x.quadraticCurveTo(a + 4, b + 1, a + 7, b + 3.4); x.stroke(); }
  // 縫い目：裂けた所から金
  const w = [2, 9, 19][k]; x.beginPath(); x.ellipse(6, 3, 24, w, 0.05, 0, TAU); x.fillStyle = C; x.fill();
  if (k) for (let i = 0; i < 26; i++) { const a = r() * TAU, d = Math.sqrt(r()); const px = 6 + Math.cos(a) * d * 22, py = 3 + Math.sin(a) * d * (w - 2); x.fillStyle = '#7a4a08'; x.beginPath(); x.ellipse(px, py + 1.3, 4.4, 2.5, 0, 0, TAU); x.fill(); x.fillStyle = i % 4 ? '#ffc94a' : '#fff0b0'; x.beginPath(); x.ellipse(px, py, 4.4, 2.5, 0, 0, TAU); x.fill(); }
  x.restore();
  x.strokeStyle = '#f0dcb0'; x.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const a = -15 + i * 5.3; if (k && i % 2) continue; x.beginPath(); x.moveTo(a - 1.5, 3 - w * 0.8 - 4); x.lineTo(a + 1.5, 3 + w * 0.8 + 4); x.stroke(); }
  part(() => { x.beginPath(); x.ellipse(-16, 17, 8.5, 5, 0.3, 0, TAU); }, F[1]);
  part(() => { x.beginPath(); x.ellipse(-33, -9, 17, 13.5, -0.12, 0, TAU); }, lin(x, -36, -22, -28, 6, F[0], F[1], F[2]));
  part(() => { x.beginPath(); x.arc(-24, -21, 4.6, 0, TAU); }, F[1]); part(() => { x.beginPath(); x.ellipse(-44, -4, 8, 6, -0.1, 0, TAU); }, '#e2c09a');
  x.fillStyle = C; x.beginPath(); x.ellipse(-50, -7, 3.2, 2.4, 0, 0, TAU); x.fill();
  // 閉じた目とひげ
  x.strokeStyle = C; x.lineWidth = 2; x.beginPath(); x.arc(-36, -12, 3.4, 0.3, 2.8); x.stroke(); x.lineWidth = 0.9; x.strokeStyle = '#fff4e0'; for (const q of [-3, 0, 3]) { x.beginPath(); x.moveTo(-43, -3 + q * 0.4); x.lineTo(-34, -1 + q * 1.4); x.stroke(); }
  x.restore();
  heath(x, r, -38, 26, 20, 4); heath(x, r, 40, 26, 18, 4);
}

// ---- 番人の竜（ラードーン）：ヘスペリデスの園の林檎の木・アトラスが支えていた天の柱（星の付いた天のかけらが載る）・ヘラクレスが蹴って湧かせた泉
// 小さな金の林檎
export function gold(x, px, py, R) {
  x.beginPath(); x.moveTo(px, py - R * 0.7); x.bezierCurveTo(px + R * 0.5, py - R * 1.15, px + R * 1.15, py - R * 0.7, px + R, py + R * 0.1); x.bezierCurveTo(px + R * 0.9, py + R * 0.86, px + R * 0.36, py + R * 1.06, px, py + R * 0.88); x.bezierCurveTo(px - R * 0.36, py + R * 1.06, px - R * 0.9, py + R * 0.86, px - R, py + R * 0.1); x.bezierCurveTo(px - R * 1.15, py - R * 0.7, px - R * 0.5, py - R * 1.15, px, py - R * 0.7); x.closePath();
  const g = x.createRadialGradient(px - R * 0.35, py - R * 0.35, R * 0.05, px, py, R * 1.25); g.addColorStop(0, '#fffff0'); g.addColorStop(0.3, '#ffe68a'); g.addColorStop(0.65, '#f0ac28'); g.addColorStop(1, '#9a5a08');
  x.fillStyle = g; x.fill(); x.lineWidth = Math.max(1.2, R * 0.15); x.strokeStyle = '#3a1c02'; x.stroke();
  x.beginPath(); x.moveTo(px, py - R * 0.66); x.quadraticCurveTo(px + R * 0.05, py - R * 1.05, px + R * 0.28, py - R * 1.28); x.lineWidth = Math.max(1.3, R * 0.17); x.strokeStyle = '#3a2412'; x.stroke();
}
// 葉むら：下から上へ、葉を 1 枚ずつ
function bush(x, r, cx, cy, w, h, n) {
  x.fillStyle = '#04140e'; x.beginPath(); x.ellipse(cx, cy, w * 0.94, h * 0.92, 0, 0, TAU); x.fill();
  const L = Array.from({ length: n }, () => { const a = r() * TAU, d = Math.sqrt(r()); return [cx + Math.cos(a) * w * d, cy + Math.sin(a) * h * d, a, d]; }).sort((a, b) => a[1] - b[1]);
  for (const [px, py, a, d] of L) { const o = a + (r() - 0.5) * 1.8, l = 6 + r() * 4, up = -Math.sin(a) * d + r() * 0.5; x.save(); x.translate(px, py); x.rotate(o); x.beginPath(); x.moveTo(-2, 0); x.quadraticCurveTo(l * 0.3, -2.8, l, 0); x.quadraticCurveTo(l * 0.3, 2.8, -2, 0); x.closePath(); x.fillStyle = up > 0.75 ? '#7ed08a' : up > 0.3 ? '#38905a' : up > -0.2 ? '#1c6242' : '#0e3e2c'; x.fill(); x.lineWidth = 0.8; x.strokeStyle = 'rgba(2,14,10,0.85)'; x.stroke(); x.restore(); }
}
const grass = (x, r, cx, cy, w, n) => { for (let i = 0; i < n; i++) { const q = cx + (r() - 0.5) * w, h = 6 + r() * 8, t = (r() - 0.5) * 8; x.strokeStyle = ['#1c5a40', '#2f8058', '#0f3c2c'][i % 3]; x.lineWidth = 1.6; x.beginPath(); x.moveTo(q, cy + r() * 5); x.quadraticCurveTo(q + t * 0.3, cy - h * 0.6, q + t, cy - h); x.stroke(); if (i % 5 === 0) { x.fillStyle = '#ffe9b0'; x.beginPath(); x.arc(q + t, cy - h, 1.6, 0, TAU); x.fill(); } } };
function appletree(x, r, k) {
  const C = '#120a06', bark = lin(x, -14, 0, 14, 0, '#a07a50', '#5e4028', '#2a1a10');
  soft(x, 0, -14, 60, `rgba(255,200,80,${0.2 + k * 0.08})`);
  x.lineJoin = 'round'; x.lineWidth = 2.2; x.strokeStyle = C;
  // 幹：掘るにつれて傾き、最後は折れて倒れる
  x.save(); x.translate(0, 18); x.rotate([0, 0.14, 0][k]);
  x.beginPath(); x.moveTo(-17, 4); x.quadraticCurveTo(-8, -6, -7, -22); x.lineTo(k === 2 ? -4 : -20, k === 2 ? -28 : -42); x.lineTo(k === 2 ? 1 : -14, k === 2 ? -20 : -45); x.lineTo(0, -30); x.lineTo(k === 2 ? 6 : 15, k === 2 ? -30 : -46); x.lineTo(k === 2 ? 8 : 21, k === 2 ? -20 : -42); x.lineTo(8, -22); x.quadraticCurveTo(9, -6, 19, 4); x.quadraticCurveTo(0, 9, -17, 4); x.closePath(); x.fillStyle = bark; x.fill(); x.stroke();
  x.strokeStyle = 'rgba(20,10,4,0.6)'; x.lineWidth = 1.2; for (const q of [-4, 0, 4]) { x.beginPath(); x.moveTo(q * 1.6, 2); x.quadraticCurveTo(q, -10, q * 1.1, -22); x.stroke(); }
  if (k < 2) { bush(x, r, -20, -46, 23, 16, 70 - k * 22); bush(x, r, 20, -46, 23, 16, 70 - k * 22); bush(x, r, 0, -56, 27, 17, 90 - k * 30); [[-26, -42], [22, -40], [-6, -50], [13, -60], [-16, -60]].slice(0, 5 - k * 2).forEach(([a, b]) => gold(x, a, b, 6)); }
  x.restore();
  if (k === 2) { bush(x, r, 32, 10, 24, 13, 60); bush(x, r, -34, 14, 16, 9, 34); [[24, 8], [40, 12], [-34, 12]].forEach(([a, b]) => gold(x, a, b, 5.5)); }
  grass(x, r, -34, 24, 30, 12); grass(x, r, 34, 26, 30, 12);
}
function skypillar(x, r, k) {
  const C = '#0a0e16', M = (a, b) => lin(x, a, 0, b, 0, '#f0ece0', '#a8a498', '#565a62');
  soft(x, 0, -20, 58, `rgba(110,150,255,${0.24 - k * 0.04})`);
  x.lineJoin = 'round'; x.lineWidth = 2.2; x.strokeStyle = C;
  const drum = (cx, cy, w, h, a) => { x.save(); x.translate(cx, cy); x.rotate(a); poly(x, [[-w, -h], [w, -h], [w, h], [-w, h]]); x.fillStyle = M(-w, w); x.fill(); x.stroke(); x.strokeStyle = 'rgba(30,34,44,0.5)'; x.lineWidth = 1.6; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo((i * w) / 2.7, -h); x.lineTo((i * w) / 2.7, h); x.stroke(); } x.strokeStyle = C; x.lineWidth = 2.2; x.beginPath(); x.ellipse(0, -h, w, w * 0.26, 0, 0, TAU); x.fillStyle = '#d8d4c8'; x.fill(); x.stroke(); x.restore(); };
  // 台座 → 柱の輪切り
  poly(x, [[-26, 22], [-22, 10], [22, 10], [26, 22]]); x.fillStyle = M(-26, 26); x.fill(); x.stroke();
  if (k < 2) { drum(0, 0, 15, 11, 0); drum(k * 3, -21, 14, 11, k * 0.1); if (!k) drum(0, -40, 13, 9, 0); else drum(34, 14, 13, 9, 1.3); } else { drum(-30, 16, 14, 9, 1.4); drum(30, 18, 13, 9, -1.2); drum(2, 2, 14, 8, 0.1); }
  // 天のかけら：星の付いた、半球の割れ端
  const sk = [[0, -52, 0, 1], [6, -40, 0.24, 1], [0, 0, 0.5, 0.86]][k];
  x.save(); x.translate(sk[0], sk[1]); x.rotate(sk[2]); x.scale(sk[3], sk[3]);
  poly(x, [[-34, 6], [-30, -10], [-14, -19], [4, -21], [22, -16], [34, -4], [30, 9], [12, 5], [-4, 11], [-20, 5]]); x.fillStyle = lin(x, 0, -20, 0, 12, '#3a5ae0', '#16246e', '#080c2c'); x.fill(); x.lineWidth = 2.4; x.strokeStyle = C; x.stroke();
  const st = Array.from({ length: 9 }, () => [-26 + r() * 52, -13 + r() * 15, 0.8 + r() * 1.5]); x.strokeStyle = 'rgba(190,214,255,0.6)'; x.lineWidth = 0.9; x.beginPath(); st.slice(0, 5).sort((a, b) => a[0] - b[0]).forEach(([a, b]) => x.lineTo(a, b)); x.stroke();
  for (const [a, b, q] of st) { x.fillStyle = '#ffffff'; x.beginPath(); for (let i = 0; i < 8; i++) { const t = i * 0.7854, d = i % 2 ? q * 0.5 : q * 2; x.lineTo(a + Math.cos(t) * d, b + Math.sin(t) * d); } x.closePath(); x.fill(); }
  x.restore();
  grass(x, r, -32, 26, 28, 9); grass(x, r, 34, 26, 26, 9);
}
function spring(x, r, k) {
  const C = '#0a1012', R = [[[-42, 18], [-40, -6], [-26, -28], [-8, -36], [-2, -14], [-8, 20]], [[4, 20], [-1, -12], [6, -36], [26, -30], [42, -8], [42, 20]], [[-22, 26], [-16, 8], [6, 4], [24, 12], [26, 28]]];
  soft(x, 0, -4, 58, `rgba(90,240,220,${0.24 + k * 0.05})`);
  // 割れ目から噴く水
  const jet = [22, 34, 44][k]; x.fillStyle = lin(x, 0, -jet - 16, 0, 18, 'rgba(230,255,250,0.95)', '#7af0e0', '#1a9a98'); x.beginPath(); x.moveTo(-7 - k * 3, 16); x.quadraticCurveTo(-3, -12, -9 - k * 2, -jet - 8); x.quadraticCurveTo(0, -jet - 20, 9 + k * 2, -jet - 8); x.quadraticCurveTo(4, -12, 7 + k * 3, 16); x.closePath(); x.fill();
  x.lineJoin = 'round';
  R.forEach((p, i) => { const o = k * (i === 0 ? -8 : i === 1 ? 8 : 0), q = p.map(([a, b]) => [a * (1 - k * 0.06) + o, b * (1 - k * 0.26) + k * 4]); poly(x, q.map(([a, b]) => [a, b + 5])); x.fillStyle = '#10181a'; x.fill(); poly(x, q); x.fillStyle = lin(x, q[0][0], -34, q[q.length - 1][0], 24, '#b0bcb4', '#5e6c68', '#2a3634'); x.fill(); x.lineWidth = 2.2; x.strokeStyle = C; x.stroke();
    x.save(); poly(x, q); x.clip(); x.strokeStyle = 'rgba(8,16,16,0.55)'; x.lineWidth = 1.3; for (let j = 0; j < 3; j++) { const a = q[0][0] + 8 + j * 12; x.beginPath(); x.moveTo(a, -36); x.lineTo(a + 7, -10); x.lineTo(a - 2, 20); x.stroke(); } x.fillStyle = 'rgba(70,170,110,0.5)'; for (let j = 0; j < 5; j++) { x.beginPath(); x.ellipse(q[1][0] + r() * 34, q[2][1] + 4 + r() * 24, 4 + r() * 5, 2 + r() * 2, 0, 0, TAU); x.fill(); } x.restore(); });
  // 溜まりとしぶき
  x.fillStyle = 'rgba(60,210,200,0.6)'; x.beginPath(); x.ellipse(0, 26, 30 + k * 9, 8 + k * 2, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(220,255,250,0.8)'; x.lineWidth = 1.3; for (const q of [0.5, 0.8]) { x.beginPath(); x.ellipse(0, 26, (30 + k * 9) * q, (8 + k * 2) * q, 0, 0.3, 2.6); x.stroke(); }
  for (let i = 0; i < 18 + k * 8; i++) { const a = -Math.PI / 2 + (r() - 0.5) * 1.8, d = jet * (0.5 + r() * 0.8); x.fillStyle = i % 3 ? '#a8fff0' : '#ffffff'; x.beginPath(); x.arc(Math.cos(a) * d * 0.8, -4 + Math.sin(a) * d, 1 + r() * 1.7, 0, TAU); x.fill(); }
  grass(x, r, -38, 28, 22, 8); grass(x, r, 40, 28, 20, 8);
}

// ---- 八岐の大蛇（オロチ）：崩れた鳥居・大蛇に荒らされた酒蔵・注連縄を巻いた御神木
const pine = (x, r, cx, cy, w) => { for (const [q, c] of [[1, '#0e3a20'], [0.72, '#2a6a34'], [0.42, '#6aa84a']]) for (let i = 0; i < 9; i++) { const u = (i / 8) * 2 - 1, a = -Math.PI / 2 + u * 1.35 + (r() - 0.5) * 0.2; x.strokeStyle = c; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + u * w * q * 0.7, cy); x.lineTo(cx + u * w * q * 0.7 + Math.cos(a) * w * 0.4, cy + Math.sin(a) * w * 0.42); x.stroke(); } };
// 紙垂（ギザギザの白い紙）
const shide = (x, px, py, s) => { poly(x, [[px, py], [px + 4 * s, py], [px + 2.6 * s, py + 5 * s], [px + 6 * s, py + 5 * s], [px + 4 * s, py + 11 * s], [px + 7.4 * s, py + 11 * s], [px + 1.6 * s, py + 19 * s], [px + 2.6 * s, py + 13 * s], [px - 0.4 * s, py + 13 * s], [px + 1.6 * s, py + 7 * s], [px - 1.6 * s, py + 7 * s]]); x.fillStyle = '#ffffff'; x.fill(); x.lineWidth = 0.9; x.strokeStyle = 'rgba(30,14,10,0.8)'; x.stroke(); };
const nawa = (x, P, w) => { const go = () => { x.beginPath(); P(x); }; x.lineCap = 'round'; go(); x.lineWidth = w + 2.4; x.strokeStyle = '#2a1608'; x.stroke(); go(); x.lineWidth = w; x.strokeStyle = '#e6c078'; x.stroke(); go(); x.setLineDash([1.8, 3.4]); x.lineWidth = w; x.strokeStyle = 'rgba(128,80,26,0.7)'; x.stroke(); x.setLineDash([]); };
function torii(x, r, k) {
  const C = '#1c0604', red = (x0, x1) => lin(x, x0, 0, x1, 0, '#ff7a52', '#d8321c', '#7a1408');
  soft(x, 0, -14, 58, `rgba(255,110,60,${0.2 - k * 0.04})`);
  x.lineJoin = 'round'; x.lineWidth = 2.4; x.strokeStyle = C;
  const beam = (cx, cy, l, h, a, top) => { x.save(); x.translate(cx, cy); x.rotate(a); poly(x, top ? [[-l, -h - 3], [-l * 0.5, -h], [l * 0.5, -h], [l, -h - 3], [l - 3, h], [-l + 3, h]] : [[-l, -h], [l, -h], [l, h], [-l, h]]); x.fillStyle = lin(x, 0, -h - 2, 0, h, '#ff8a60', '#dc3a20', '#8a1a0c'); x.fill(); x.stroke(); if (top) { poly(x, [[-l - 2, -h - 7], [-l * 0.5, -h - 4], [l * 0.5, -h - 4], [l + 2, -h - 7], [l, -h - 3], [l * 0.5, -h], [-l * 0.5, -h], [-l, -h - 3]]); x.fillStyle = '#2a2430'; x.fill(); x.stroke(); } x.restore(); };
  const post = (cx, y0, y1, w, a, cut) => { x.save(); x.translate(cx, y1); x.rotate(a); const h = y1 - y0; poly(x, cut ? [[-w, 0], [-w, -h + 4], [-w * 0.3, -h - 3], [w * 0.2, -h + 5], [w, -h], [w, 0]] : [[-w, 0], [-w * 0.86, -h], [w * 0.86, -h], [w, 0]]); x.fillStyle = red(-w, w); x.fill(); x.stroke(); poly(x, [[-w - 1.6, 1], [-w - 1.2, -8], [w + 1.2, -8], [w + 1.6, 1]]); x.fillStyle = '#26202a'; x.fill(); x.stroke(); x.restore(); };
  if (k < 2) { post(-24, -38, 20, 5.4, -0.04 - k * 0.06, false); post(24, k ? -4 : -36, 20, 5.4, 0.06, k > 0); if (!k) { beam(0, -27, 26, 3, 0.03); beam(0, -42, 42, 4.2, 0.04, true); nawa(x, (c) => { c.moveTo(-20, -22); c.quadraticCurveTo(0, -10, 20, -21); }, 4); shide(x, -11, -15, 0.8); shide(x, 6, -14, 0.8); } else { beam(4, -14, 40, 4.2, 0.62, true); nawa(x, (c) => { c.moveTo(-22, -20); c.quadraticCurveTo(-14, 2, -2, 10); }, 4); shide(x, -16, -6, 0.8); } } else { post(-24, 4, 20, 5.4, -0.1, true); beam(8, 14, 36, 4, 0.12, true); beam(-14, 22, 20, 3, -0.3); shide(x, 18, 12, 0.7); }
  grass(x, r, -34, 26, 28, 9); grass(x, r, 36, 27, 26, 9);
}
function sakagura(x, r, k) {
  soft(x, 0, -6, 58, `rgba(255,226,170,${0.2 + k * 0.05})`);
  // こぼれた酒
  x.fillStyle = lin(x, 0, 8, 0, 34, 'rgba(255,252,240,0.9)', 'rgba(214,196,150,0.75)'); x.beginPath(); x.ellipse(2, 22, 34 + k * 8, 10 + k * 2, 0, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 1.4; x.beginPath(); x.ellipse(-6, 20, 16, 4, 0, 3.4, 5.8); x.stroke();
  const taru = (cx, cy, s, a, st) => { x.save(); x.translate(cx, cy); x.rotate(a); x.scale(s, s); paintTaru(x, st); x.restore(); };
  const L = [[-24, 2, 0.86, 0, 0], [24, 2, 0.86, 0, 0], [0, -24, 0.86, 0, 0], [-2, 12, 0.9, 0, 1]], M = [[-28, 6, 0.86, -0.3, 0], [28, 4, 0.86, 0.1, 1], [2, 2, 0.86, 1.5, 2]], N = [[-28, 12, 0.8, -1.4, 2], [26, 12, 0.82, 0.3, 1]];
  for (const q of [L, M, N][k]) taru(...q);
  // 割れた樽板と、はずれた縄
  x.lineJoin = 'round'; for (let i = 0; i < 3 + k * 3; i++) { x.save(); x.translate(-34 + r() * 68, 16 + r() * 16); x.rotate(r() * 3); poly(x, [[-10, -2.4], [9, -2], [11, 1], [8, 2.6], [-9, 2.2]]); x.fillStyle = lin(x, 0, -3, 0, 3, '#f0cc94', '#a8733c'); x.fill(); x.lineWidth = 1.6; x.strokeStyle = '#2a1408'; x.stroke(); x.restore(); }
  if (k) nawa(x, (c) => { c.arc(k === 2 ? 0 : -8, 24, 11, 0.3, 5.2); }, 3);
}
function goshinboku(x, r, k) {
  const C = '#100a06', bark = lin(x, -24, 0, 24, 0, '#b08a60', '#6a4a30', '#2c1c12');
  soft(x, 0, -8, 56, `rgba(120,220,130,${0.18 - k * 0.03})`);
  x.lineJoin = 'round'; x.lineWidth = 2.4; x.strokeStyle = C;
  const h = [48, 32, 14][k];
  // 折れた太い幹
  x.beginPath(); x.moveTo(-34, 24); x.quadraticCurveTo(-22, 14, -20, -h * 0.4); x.lineTo(-19, -h + 6); x.lineTo(-11, -h - 6); x.lineTo(-5, -h + 5); x.lineTo(3, -h - 9); x.lineTo(9, -h + 3); x.lineTo(18, -h - 2); x.lineTo(20, -h * 0.4); x.quadraticCurveTo(23, 14, 36, 24); x.quadraticCurveTo(0, 33, -34, 24); x.closePath(); x.fillStyle = bark; x.fill(); x.stroke();
  x.save(); x.clip(); x.strokeStyle = 'rgba(16,8,4,0.55)'; x.lineWidth = 1.5; for (let i = -4; i <= 4; i++) { x.beginPath(); x.moveTo(i * 8.4, 30); x.quadraticCurveTo(i * 4.6, 6, i * 4.4, -h - 10); x.stroke(); }
  // 苔
  for (let i = 0; i < 46; i++) { const px = -30 + r() * 60, py = -h + 4 + r() * (h + 22); x.fillStyle = ['#1c5a2c', '#3a8a3e', '#7ab84e'][i % 3]; x.globalAlpha = 0.8; x.beginPath(); x.ellipse(px, py, 2.6 + r() * 4, 1.6 + r() * 2, 0, 0, TAU); x.fill(); } x.globalAlpha = 1; x.restore();
  if (k < 2) { nawa(x, (c) => { c.moveTo(-21, -8 + k * 6); c.quadraticCurveTo(0, 4 + k * 6, 21, -9 + k * 6); }, 6.4); for (const q of k ? [-9] : [-15, -3, 9]) shide(x, q, -2 + k * 6 - Math.abs(q + 2) * 0.12, 1); } else nawa(x, (c) => { c.moveTo(-30, 26); c.quadraticCurveTo(-6, 14, 16, 26); }, 5.4);
  if (k) { x.save(); x.translate(k === 1 ? 34 : -36, 20); x.rotate(k === 1 ? 0.2 : -0.24); poly(x, [[-16, -7], [15, -8], [18, 0], [14, 7], [-17, 8]]); x.fillStyle = lin(x, 0, -8, 0, 8, '#a07a50', '#4a3020'); x.fill(); x.stroke(); x.beginPath(); x.ellipse(-16.5, 0.5, 3.6, 7.6, 0, 0, TAU); x.fillStyle = '#e8c48c'; x.fill(); x.stroke(); x.restore(); }
  pine(x, r, -26, 12, 16); pine(x, r, 28, 14, 15); if (!k) pine(x, r, 16, -44, 14);
  grass(x, r, 0, 30, 60, 12);
}

// ---- 世界樹の根の底：かじられた根のかたまり・竜がすすった死者の骨・凍りついた泉
function gnawn(x, r, k) {
  const C = '#0a0604', bark = lin(x, -30, -20, 30, 20, '#b89068', '#6a4c34', '#241810');
  soft(x, 0, -6, 60, `rgba(120,210,255,${0.2 - k * 0.03})`);
  x.lineJoin = x.lineCap = 'round';
  const root = (P, w) => { for (const [lw, c] of [[w + 5, C], [w, '#5a4030'], [w * 0.6, '#8a6a4a'], [w * 0.2, '#d0a878']]) { x.beginPath(); x.moveTo(P[0], P[1]); x.bezierCurveTo(...P.slice(2)); x.lineWidth = lw; x.strokeStyle = c; x.stroke(); } };
  if (k < 2) root([-44, 26, -40, -4, -20, -34, 4, -42 + k * 12], 13); root([46, 26, 40, 4, 26, -16, 8, -20 + k * 8], 11); if (!k) root([-30, 28, -10, -16, 20, -30, 34, -40], 8);
  // 太い根の切り株と、かじり跡
  const h = [30, 18, 6][k]; poly(x, [[-26, 24], [-22, -h], [-8, -h - 9], [10, -h - 4], [22, -h + 6], [25, 24]]); x.lineWidth = 3; x.strokeStyle = C; x.stroke(); x.fillStyle = bark; x.fill();
  x.save(); x.clip(); x.lineWidth = 1.6; for (let i = -3; i <= 3; i++) { x.strokeStyle = i % 2 ? 'rgba(16,8,4,0.6)' : 'rgba(255,220,170,0.3)'; x.beginPath(); x.moveTo(i * 8, 28); x.quadraticCurveTo(i * 5 + 2, 0, i * 6, -h - 10); x.stroke(); }
  x.beginPath(); x.moveTo(30, -h - 6); for (let i = 0; i <= 6; i++) { const t = i / 6; x.lineTo(24 - 26 * Math.sin(t * Math.PI) - (i % 2 ? 5 : 0), -h + 2 + t * (h + 14)); } x.lineTo(34, 18); x.closePath(); x.fillStyle = lin(x, -2, 0, 26, 0, '#fff0c0', '#e8a850', '#a05a20'); x.fill(); x.strokeStyle = '#5a2c0c'; x.lineWidth = 1.6; x.stroke(); x.restore();
  for (let i = 0; i < 5 + k * 5; i++) { x.save(); x.translate(-40 + r() * 80, 14 + r() * 18); x.rotate(r() * 6); poly(x, [[-7, -2], [5, -3], [8, 1], [-5, 3]]); x.fillStyle = ['#e8a850', '#ffe0a0', '#7a5438'][i % 3]; x.fill(); x.strokeStyle = C; x.lineWidth = 1; x.stroke(); x.restore(); }
}
function bones(x, r, k) {
  const C = '#0a0e14', bn = lin(x, 0, -30, 0, 28, '#f4f8f6', '#b4c4c8', '#5a6c78');
  soft(x, 0, -6, 58, `rgba(140,230,255,${0.24 - k * 0.04})`);
  x.lineJoin = x.lineCap = 'round';
  const limb = (px, py, l, a) => { x.save(); x.translate(px, py); x.rotate(a); x.beginPath(); for (const s of [-1, 1]) for (const q of [-2.6, 2.6]) { x.moveTo(s * l + 3.4, q); x.arc(s * l, q, 3.4, 0, TAU); } x.rect(-l, -2.4, l * 2, 4.8); x.lineWidth = 3; x.strokeStyle = C; x.stroke(); x.fillStyle = bn; x.fill(); x.restore(); };
  const skull = (px, py, s, a) => { x.save(); x.translate(px, py); x.rotate(a); x.scale(s, s); x.beginPath(); x.moveTo(-9, 8); x.lineTo(-9, 3); x.bezierCurveTo(-15, -4, -12, -16, 0, -16); x.bezierCurveTo(12, -16, 15, -4, 9, 3); x.lineTo(9, 8); x.lineTo(4, 11); x.lineTo(-4, 11); x.closePath(); x.lineWidth = 3; x.strokeStyle = C; x.stroke(); x.fillStyle = bn; x.fill(); x.fillStyle = C; for (const q of [-5, 5]) { x.beginPath(); x.ellipse(q, -3, 3.4, 4, 0, 0, TAU); x.fill(); } x.beginPath(); x.moveTo(0, 1); x.lineTo(-2, 5); x.lineTo(2, 5); x.fill(); x.fillStyle = '#7fdcff'; for (const q of [-5, 5]) { x.beginPath(); x.arc(q, -3, 1.3, 0, TAU); x.fill(); } x.restore(); };
  // あばら
  if (k < 2) for (let i = 0; i < 4; i++) { x.beginPath(); x.arc(8, 22, 34 - i * 6 - k * 6, -2.6 + i * 0.14, -0.6 - i * 0.1); x.lineWidth = 7; x.strokeStyle = C; x.stroke(); x.lineWidth = 4.2; x.strokeStyle = i % 2 ? '#c8d8dc' : '#eef6f4'; x.stroke(); }
  for (let i = 0; i < 9 - k * 2; i++) limb(-34 + r() * 68, 6 + r() * 20, 9 + r() * 7, r() * 3.1);
  const L = [[[-20, 4, 0.9, -0.2], [16, 8, 1, 0.16], [-2, -14, 1.1, 0.04]], [[-24, 10, 0.86, -0.5], [20, 12, 0.94, 0.3], [-2, 0, 1, 0.1]], [[-26, 18, 0.8, -1.1], [24, 18, 0.84, 0.7]]][k]; for (const q of L) skull(...q);
}
function icewell(x, r, k) {
  const C = '#06141e';
  soft(x, 0, 0, 62, `rgba(120,220,255,${0.3 + k * 0.05})`);
  x.lineJoin = 'round';
  // 凍った泉と、立ち並ぶ氷柱
  x.beginPath(); x.ellipse(0, 18, 46, 15, 0, 0, TAU); x.fillStyle = lin(x, 0, 4, 0, 34, '#bff0ff', '#3a9ac8', '#0c3a5a'); x.fill(); x.lineWidth = 2.6; x.strokeStyle = C; x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 1.4; for (let i = 0; i < 4 + k * 3; i++) { const a = r() * TAU; x.beginPath(); x.moveTo(0, 18); x.lineTo(Math.cos(a) * 20, 18 + Math.sin(a) * 6); x.lineTo(Math.cos(a + 0.3) * 42, 18 + Math.sin(a + 0.3) * 13); x.stroke(); }
  const P = [[-34, 20, 26, 7, -0.16], [32, 20, 30, 8, 0.14], [-17, 14, 42, 9, -0.06], [16, 12, 48, 10, 0.05], [0, 10, 58, 12, 0]];
  P.forEach(([px, py, h, w, a], i) => { const q = k === 0 ? 1 : k === 1 ? (i % 2 ? 0.42 : 0.8) : 0.26; x.save(); x.translate(px, py); x.rotate(a); const H = h * q; poly(x, q === 1 ? [[-w, 0], [-w * 0.7, -H * 0.72], [0, -H], [w * 0.7, -H * 0.68], [w, 0]] : [[-w, 0], [-w * 0.8, -H], [-w * 0.2, -H - 5], [w * 0.3, -H + 3], [w * 0.8, -H - 3], [w, 0]]); x.fillStyle = lin(x, -w, 0, w, 0, '#ffffff', '#8fdcf6', '#2a7aa8'); x.fill(); x.lineWidth = 2.4; x.strokeStyle = C; x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-w * 0.3, -3); x.lineTo(-w * 0.16, -H * 0.8); x.stroke(); x.restore(); });
  for (let i = 0; i < k * 7; i++) { x.save(); x.translate(-42 + r() * 84, 14 + r() * 18); x.rotate(r() * 6); poly(x, [[-6, 0], [0, -4], [7, 1], [-1, 4]]); x.fillStyle = i % 2 ? '#d8f6ff' : '#6fc8ec'; x.fill(); x.strokeStyle = C; x.lineWidth = 1; x.stroke(); x.restore(); }
}

// 絵の並びと、掘ったときに飛び散るかけらの色
const KINDS = {
  stone: [[(x, r, v, k) => stone(x, r, v, k)], [['#a4968a', '#655a52', '#3a332f']]],
  ark: [[(x, r, v, k) => bridge(x, r, k), (x, r, v, k) => ark(x, r, k), (x, r, v, k) => mill(x, r, k)], [['#9aa090', '#4a5046', '#5a9e2e'], ['#a87a48', '#5a3a20', '#d8bc84'], ['#b08450', '#4e3018', '#6fe0c8']]],
  heath: [[(x, r, v, k) => irondoor(x, r, k), (x, r, v, k) => moor(x, r, k), (x, r, v, k) => otter(x, r, k)], [['#8c95a6', '#3c4350', '#a85a20'], ['#a59cae', '#4a4454', '#b05ab8'], ['#d2a274', '#6a4024', '#ffe39a']]],
  garden: [[(x, r, v, k) => appletree(x, r, k), (x, r, v, k) => skypillar(x, r, k), (x, r, v, k) => spring(x, r, k)], [['#38905a', '#5e4028', '#ffe39a'], ['#d8d4c8', '#565a62', '#5a7aff'], ['#b0bcb4', '#3a4a48', '#7af0e0']]],
  izumo: [[(x, r, v, k) => torii(x, r, k), (x, r, v, k) => sakagura(x, r, k), (x, r, v, k) => goshinboku(x, r, k)], [['#e8462a', '#7a1408', '#ffd0b0'], ['#f0d29a', '#8a5a2a', '#ffffff'], ['#3a8a3e', '#5a3c26', '#a8d878']]],
  hvergelmir: [[(x, r, v, k) => gnawn(x, r, k), (x, r, v, k) => bones(x, r, k), (x, r, v, k) => icewell(x, r, k)], [['#e8a850', '#6a4c34', '#ffe0a0'], ['#eef6f4', '#8a9ca4', '#7fdcff'], ['#d8f6ff', '#6fc8ec', '#2a7aa8']]],
  river: [[(x, r, v, k) => burnt(x, r, k), (x, r, v, k) => frozen(x, r, k), (x, r, v, k) => riven(x, r, k)], [['#3a2c26', '#1c1614', '#ff7a2a'], ['#bdeeff', '#5ab4d4', '#ffffff'], ['#d8b070', '#4a3626', '#ffe95a']]],
};
export const rubble = (kind, z, v, k) => bakedArt(`nestrub:${kind}:${v}:${k}`, 76, z, (x) => {
  const r = hashRng(v + 11, 7, 5), [art] = KINDS[kind];
  bed(x, r, k);
  art[v % art.length](x, r, v, k);
});
export const dust = (kind, v) => { const l = KINDS[kind][1]; return l[v % l.length]; };
