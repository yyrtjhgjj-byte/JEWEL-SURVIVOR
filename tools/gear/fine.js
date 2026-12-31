// 竜の撃破ボーナスのケースの飾り（書き出し用。case.js の fine）：金の帯・角金具・錠前の座金と、蓋の裏の紋を、浮き彫りの地図に描く（白いほど高い）。
// 1 枚に上から、蓋（奥が上。蓋の前面から上面までを平らに伸ばした形）・下の箱の前面・蓋の裏。長さ 1 が 1000 画素（蓋の裏だけ 700）
const W = 1360, LID = 1340, BOX = 440, BACK = 620, TAU = Math.PI * 2;
export const FINE = { W, LID, BOX, BACK, H: LID + BOX + BACK };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const at = (x, px, py, sx, sy, fn) => { x.save(); x.translate(px, py); x.scale(sx, sy); fn(); x.restore(); };
// 葉：a 向き、l 長さ、w 幅。真ん中に筋を彫る
function leaf(x, px, py, a, l, w) {
  x.save(); x.translate(px, py); x.rotate(a);
  x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(l * 0.25, -w, l * 0.75, -w * 0.8, l, 0); x.bezierCurveTo(l * 0.75, w * 0.8, l * 0.25, w, 0, 0); x.fill();
  x.strokeStyle = '#3a3a3a'; x.lineWidth = Math.max(3, w * 0.16); x.beginPath(); x.moveTo(l * 0.12, 0); x.lineTo(l * 0.86, 0); x.stroke();
  x.restore();
}
// 渦：半径 r から内へ巻く、先細りの帯。先に玉、外側に葉
function scroll(x, cx, cy, r, a0, turns, dir, w, leaves) {
  const pt = (t) => { const a = a0 + dir * t * turns * TAU, q = r * (1 - 0.86 * t); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q, a]; }, N = 90;
  for (let i = 0; i < N; i++) { const [a, b] = pt(i / N), [c, d] = pt((i + 1) / N); x.lineWidth = w * (1 - 0.55 * i / N); x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
  const [ex, ey] = pt(1); x.beginPath(); x.arc(ex, ey, w * 0.62, 0, TAU); x.fill();
  for (let i = 0; i < leaves; i++) { const [a, b, q] = pt(0.04 + i * 0.13); leaf(x, a, b, q + dir * 0.75, r * (0.62 - i * 0.1), w * (0.95 - i * 0.12)); }
}
// 角金具：角 (0, 0) から右下へ広がる
function corner(x) {
  x.beginPath(); x.moveTo(0, 0); x.lineTo(230, 0); x.bezierCurveTo(225, 46, 176, 40, 166, 78); x.bezierCurveTo(156, 128, 128, 150, 78, 164); x.bezierCurveTo(42, 176, 46, 222, 0, 230); x.closePath(); x.fill();
  scroll(x, 262, 46, 46, Math.PI * 1.08, 1.15, 1, 24, 1); scroll(x, 46, 262, 46, Math.PI * 0.42, 1.15, -1, 24, 1);
  leaf(x, 118, 118, Math.PI / 4, 150, 34); leaf(x, 128, 100, Math.PI / 4 - 0.55, 96, 24); leaf(x, 100, 128, Math.PI / 4 + 0.55, 96, 24);
  x.strokeStyle = '#2c2c2c'; x.lineWidth = 9; x.beginPath(); x.moveTo(30, 200); x.bezierCurveTo(60, 150, 100, 130, 122, 96); x.bezierCurveTo(140, 66, 160, 46, 204, 28); x.stroke();
}
// 紋：月桂樹の輪と、宝石
function crest(x, cx, cy) {
  for (const q of [-1, 1]) {
    const P = (t) => { const a = Math.PI / 2 - q * (0.16 + t * 2.35); return [cx + Math.cos(a) * 205, cy + Math.sin(a) * 205]; };
    x.lineWidth = 10.5; x.beginPath(); for (let i = 0; i <= 60; i++) x.lineTo(...P(i / 60)); x.stroke();
    for (let i = 0; i < 13; i++) { const t = (i + 0.3) / 13, [a, b] = P(t), [c, d] = P(t + 0.01), v = Math.atan2(d - b, c - a), k = 1 - 0.35 * t; leaf(x, a, b, v - 0.62, 74 * k, 21 * k); leaf(x, a, b, v + 0.62, 74 * k, 21 * k); }
  }
  const line = (P, w) => { x.lineWidth = w; x.beginPath(); P.forEach(([a, b]) => x.lineTo(cx + a, cy + b + 6)); };
  line([[-96, -46], [-52, -94], [52, -94], [96, -46], [0, 96]], 15); x.closePath(); x.stroke();
  for (const L of [[[-96, -46], [96, -46]], [[-52, -94], [-34, -46], [0, 96]], [[52, -94], [34, -46], [0, 96]], [[-34, -46], [0, -94], [34, -46]]]) { line(L, 11); x.stroke(); }
}
export function fineMap() {
  const [c, x] = cv(W, FINE.H);
  x.fillStyle = '#000'; x.fillRect(0, 0, W, FINE.H);
  x.fillStyle = x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
  for (const [px, py, sx, sy, k] of [[18, LID - 40, 1, -1, 1.16], [W - 18, LID - 40, -1, -1, 1.16], [30, 60, 1, 1, 1.16], [W - 30, 60, -1, 1, 1.16], [18, LID + BOX - 8, 1, -1, 0.96], [W - 18, LID + BOX - 8, -1, -1, 0.96]]) at(x, px, py, sx * k, sy * k, () => corner(x));
  // 縦の帯。途中に花形
  for (const q of [380, W - 380]) {
    x.fillRect(q - 38, 0, 76, LID + BOX);
    x.save(); x.fillStyle = '#2a2a2a'; x.fillRect(q - 27, 0, 6, LID + BOX); x.fillRect(q + 21, 0, 6, LID + BOX); x.restore();
    for (const y of [LID - 190, 560]) { for (let i = 0; i < 4; i++) leaf(x, q, y, i * Math.PI / 2 + Math.PI / 4, 112, 32); x.beginPath(); x.arc(q, y, 46, 0, TAU); x.fill(); }
  }
  // 錠前の座金と、鍵穴
  const cx = W / 2, cy = LID + 196;
  for (let i = 0; i < 8; i++) leaf(x, cx, cy, i * Math.PI / 4 + Math.PI / 8, 158, 36);
  x.beginPath(); x.ellipse(cx, cy, 84, 98, 0, 0, TAU); x.fill();
  for (const q of [-1, 1]) scroll(x, cx + q * 158, cy + 62, 46, q > 0 ? Math.PI : 0, 1.15, q, 22, 0);
  x.fillStyle = '#000'; x.beginPath(); x.arc(cx, cy + 16, 22, 0, TAU); x.fill(); x.fillRect(cx - 10, cy + 20, 20, 58);
  x.fillStyle = '#fff'; crest(x, cx, LID + BOX + BACK / 2);
  // 縁に丸みを付ける
  const [d, y] = cv(W, FINE.H); y.filter = 'blur(4px)'; y.drawImage(c, 0, 0);
  return d;
}
