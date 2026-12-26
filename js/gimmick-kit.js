// ステージの仕掛けの共通の道具：予告の線・宝箱の絵・地形の置き方など
import { TAU } from './util.js';

// 地形を置く単位（この大きさの区画ごとに、座標から決まる乱数で置く）
export const CHUNK = 360;

// 座標から決まる乱数（同じ場所には毎回同じ地形）
export function hashRng(cx, cy, salt) {
  let h = (cx * 374761393 + cy * 668265263 + salt * 2246822519) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

// 点 (px, py) が、(x, y) から角度 a へ長さ len・幅 w の帯の中にあるか（r は点の半径）
export function inBeam(px, py, x, y, a, len, w, r = 0) {
  const ax = Math.cos(a), ay = Math.sin(a);
  const t = (px - x) * ax + (py - y) * ay;
  if (t < -r || t > len + r) return false;
  const nx = px - (x + ax * t), ny = py - (y + ay * t);
  return nx * nx + ny * ny < (w / 2 + r) ** 2;
}
// 自動プレイの逃げる向き：(x, y) の半径 r の中なら、そこから離れる
export const awayFrom = (p, x, y, r, w = 0.4) => {
  const dx = p.x - x, dy = p.y - y, d = Math.hypot(dx, dy) || 1;
  return d < r ? [(dx / d) * w, (dy / d) * w] : null;
};
// 線の予告の上なら、線から離れる
export function beamAway(p, list, extra = 30) {
  for (const b of list) {
    if (b.fired || !inBeam(p.x, p.y, b.x, b.y, b.a, b.len, b.w + extra, p.r)) continue;
    const nx = -Math.sin(b.a), ny = Math.cos(b.a);
    const side = (p.x - b.x) * nx + (p.y - b.y) * ny >= 0 ? 1 : -1;
    return [nx * side * 0.6, ny * side * 0.6];
  }
  return null;
}

// 予告の線。敵弾と同じく 黒の外縁 → 白の縁 → 色の芯 の順に重ねる（どんな背景・攻撃の上でも見えるように。形は先に作っておく）。
// w は太さの倍率（雑魚の細い予告など）
export function warnLine(ctx, color, alpha = 1, w = 1) {
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 7.4 * w;
  ctx.stroke();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 5 * w;
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.6 * w;
  ctx.stroke();
}
// 予告の中の塗り：暗く落としてから色をのせる（明るい攻撃の上でも、範囲がわかるように）
const SHADE = 0.3;

// 帯の予告（予告の間は細い線が太くなっていく）。s：{ x, y, a, len, w, t, T, color }。w は線の太さの倍率
export function drawBeamWarn(ctx, s, w = 1) {
  const k = Math.min(1, s.t / s.T);
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.a);
  ctx.globalAlpha = SHADE;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, -s.w / 2, s.len, s.w);
  ctx.globalAlpha = 0.3 + 0.3 * k;
  ctx.fillStyle = s.color;
  ctx.fillRect(0, (-s.w / 2) * k, s.len, s.w * k);
  ctx.beginPath();
  ctx.rect(0, -s.w / 2, s.len, s.w);
  warnLine(ctx, s.color, 1, w);
  ctx.restore();
}

// 予告の円（k は 0〜1 の進み具合。a：塗りの濃さ）
export function drawCircleWarn(ctx, x, y, r, k, color, a = 0.3 + 0.3 * k) {
  ctx.globalAlpha = SHADE;
  ctx.fillStyle = '#000';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.globalAlpha = a;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r * k, 0, TAU);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  warnLine(ctx, color);
  ctx.globalAlpha = 1;
}

// 折れ線 P に沿った 1 本の矢印（竜が転がる・這う道筋の予告）。k は伸びた割合（0〜1）、al は濃さ、t は流れる模様の時間（0 なら流さない）、w は通る幅
export function routeArrow(ctx, P, k, al, t, w, col = '#c6f04a', dark = '#0a1204') {
  const len = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])), all = len.reduce((a, b) => a + b, 0);
  // 道の上の d 進んだ所と、その向き
  const on = (d) => { for (let i = 0; i < len.length; i++) { if (d <= len[i] || i === len.length - 1) { const u = Math.min(1, d / (len[i] || 1)), a = P[i], b = P[i + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0]), i]; } d -= len[i]; } return [...P[0], 0, 0]; };
  const head = 34, tip = all * k, [tx, ty, ta, ti] = on(tip), [bx, by] = [tx - Math.cos(ta) * head * 0.7, ty - Math.sin(ta) * head * 0.7];
  const line = () => { ctx.beginPath(); ctx.moveTo(...P[0]); for (let i = 1; i <= ti; i++) ctx.lineTo(...P[i]); ctx.lineTo(bx, by); };
  const cap = () => { ctx.beginPath(); for (const [u, v] of [[0, 0], [-head, -head * 0.72], [-head * 0.66, 0], [-head, head * 0.72]]) ctx.lineTo(tx + Math.cos(ta) * u - Math.sin(ta) * v, ty + Math.sin(ta) * u + Math.cos(ta) * v); ctx.closePath(); };
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // 玉の幅：ひと続きの、ごく薄い帯
  ctx.globalAlpha = 0.13 * al; ctx.strokeStyle = col; ctx.lineWidth = w; line(); ctx.stroke();
  ctx.globalAlpha = al;
  ctx.strokeStyle = dark; ctx.lineWidth = 19; line(); ctx.stroke(); cap(); ctx.lineWidth = 9; ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 11; line(); ctx.stroke(); ctx.fillStyle = col; cap(); ctx.fill();
  // 軸の中を流れる、向きの印
  if (t) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath();
    for (let d = (t * 330) % 46; d < tip - head; d += 46) { const [x, y, a] = on(d), ax = Math.cos(a), ay = Math.sin(a); ctx.moveTo(x - ax * 6 - ay * -5, y - ay * 6 + ax * -5); ctx.lineTo(x, y); ctx.lineTo(x - ax * 6 - ay * 5, y - ay * 6 + ax * 5); }
    ctx.stroke();
  }
  ctx.restore();
}

// 雑魚（ボス・置物・胴体を除く）を順に返す
export function* minions(g) {
  for (const e of g.enemies) if (e.alive && !e.boss && !e.prop && !e.segment) yield e;
}

// 金の宝箱（第5章）。真ん中が原点で、横 44・縦 34 ほど。盤面と、チュートリアルのカードの絵で使う
export function paintGoldBox(x) {
  const line = (w, c) => { x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
  const body = () => { x.beginPath(); x.moveTo(-21, -1); x.lineTo(21, -1); x.lineTo(19, 17); x.lineTo(-19, 17); x.closePath(); };
  const lid = () => { x.beginPath(); x.moveTo(-22, 0); x.lineTo(-22, -7); x.lineTo(-15, -17); x.lineTo(15, -17); x.lineTo(22, -7); x.lineTo(22, 0); x.closePath(); };
  x.lineJoin = 'round';
  for (const f of [body, lid]) { f(); line(6, '#fff6d0'); }
  for (const f of [body, lid]) { f(); line(3.4, '#2a1602'); }
  const g1 = x.createLinearGradient(0, -1, 0, 17); g1.addColorStop(0, '#f6b52c'); g1.addColorStop(1, '#9c5c0c'); body(); x.fillStyle = g1; x.fill();
  const g2 = x.createLinearGradient(-22, -17, 22, 0); g2.addColorStop(0, '#fff3b4'); g2.addColorStop(0.35, '#ffd24a'); g2.addColorStop(1, '#c57a12'); lid(); x.fillStyle = g2; x.fill();
  x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.moveTo(-15, -17); x.lineTo(15, -17); x.lineTo(17, -12); x.lineTo(-18, -12); x.closePath(); x.fill();
  x.fillStyle = 'rgba(90,46,4,0.55)'; x.fillRect(-21, -2, 42, 3);
  for (const q of [-15, 11]) { x.fillStyle = '#fff0a8'; x.fillRect(q, -16, 4, 32); x.fillStyle = 'rgba(110,58,6,0.6)'; x.fillRect(q + 4, -16, 1.2, 32); }
  x.beginPath(); x.moveTo(0, -9); x.lineTo(8, -1); x.lineTo(0, 8); x.lineTo(-8, -1); x.closePath(); x.fillStyle = '#ff3b56'; x.fill(); line(2, '#fff0b0');
  x.fillStyle = 'rgba(255,255,255,0.8)'; x.beginPath(); x.moveTo(0, -7); x.lineTo(-6, -1); x.lineTo(-1, -2); x.closePath(); x.fill();
}

// ふつうの宝箱（黒塗りに金の縁）：金の宝箱と同じ形・同じ描き方。part：all（閉じた姿）・body（ふたを外した箱）・lid（ふたと留め具）。
// 宝石は写真のような絵を貼らず、箱と同じ平らな塗りの面で描く（貼ると浮いて見える。ユーザーの指定）
export function paintChest(x, part = 'all') {
  const line = (w, c) => { x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
  const poly = (...p) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
  const lin = (x0, y0, x1, y1, ...st) => { const g = x.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, c]) => g.addColorStop(o, c)); return g; };
  const body = () => poly([-21, -1], [21, -1], [19, 17], [-19, 17]), lid = () => poly([-22, 0], [-22, -7], [-15, -17], [15, -17], [22, -7], [22, 0]);
  const shapes = part === 'all' ? [body, lid] : part === 'body' ? [body] : [lid];
  x.lineJoin = 'round';
  for (const f of shapes) { f(); line(6, '#f2d694'); }
  for (const f of shapes) { f(); line(3.4, '#150d1c'); }
  const gold = (y0, y1) => lin(0, y0, 0, y1, [0, '#ffe9ae'], [0.45, '#e7b549'], [1, '#8f5f14']);
  // 縦の金具：左右 2 本。鋲つき
  const bands = (y0, y1, rivets) => {
    for (const q of [-15, 11]) {
      x.fillStyle = gold(y0, y1); x.fillRect(q, y0, 4, y1 - y0);
      x.fillStyle = 'rgba(255,250,220,0.55)'; x.fillRect(q, y0, 0.9, y1 - y0);
      x.fillStyle = 'rgba(20,10,0,0.55)'; x.fillRect(q + 4, y0, 1.1, y1 - y0);
      for (const y of rivets) { x.fillStyle = '#7a4c0c'; x.beginPath(); x.arc(q + 2, y + 0.3, 1.05, 0, TAU); x.fill(); x.fillStyle = '#fff3c4'; x.beginPath(); x.arc(q + 1.8, y, 0.7, 0, TAU); x.fill(); }
    }
  };
  if (part !== 'lid') {
    body(); x.fillStyle = lin(0, -1, 0, 17, [0, '#463c69'], [0.5, '#2a2342'], [1, '#15111f']); x.fill();
    x.save(); body(); x.clip();
    x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 0.6; x.beginPath(); for (const y of [6, 11.6]) { x.moveTo(-21, y); x.lineTo(21, y); } x.stroke();
    x.fillStyle = 'rgba(190,170,255,0.14)'; for (const y of [6.4, 12]) x.fillRect(-21, y, 42, 0.5);
    bands(-1, 17, [4, 13.6]);
    // 下の角の金具
    x.fillStyle = gold(11, 17); for (const m of [-1, 1]) { poly([m * 20, 17.4], [m * 20.4, 11], [m * 16.6, 17.4]); x.fill(); }
    x.restore();
  }
  if (part === 'body') {
    // ふたを開けた中：奥は暗く、手前の縁から金色の光がのぞく
    poly([-20.4, -1.4], [20.4, -1.4], [17.4, -6], [-17.4, -6]); line(3.4, '#150d1c'); x.fillStyle = lin(0, -6, 0, -1, [0, '#3a2208'], [1, '#ffcf66']); x.fill(); line(0.9, '#c9973a');
  }
  if (part !== 'body') {
    lid(); x.fillStyle = lin(-20, -17, 20, 0, [0, '#8579b8'], [0.4, '#4a4070'], [1, '#231d38']); x.fill();
    x.save(); lid(); x.clip();
    x.fillStyle = 'rgba(214,202,255,0.32)'; poly([-15, -17], [15, -17], [17.4, -13], [-18, -13]); x.fill();
    bands(-17, 0, [-9]);
    x.restore();
  }
  // 口の金の帯
  const y = part === 'lid' ? -2.6 : -2;
  x.fillStyle = gold(y, y + 3.2); x.fillRect(-21.6, y, 43.2, 3.2);
  x.fillStyle = 'rgba(40,20,0,0.5)'; x.fillRect(-21.6, y + 3.2, 43.2, 0.7);
  if (part === 'body') return;
  // 留め具の宝石：金の座に、4 つの面
  const G = [[0, -8.6], [7.6, -0.8], [0, 7.4], [-7.6, -0.8]];
  poly(...G); line(5, '#150d1c'); line(3, '#f2c968');
  const c = [-0.6, -1.6];
  for (const [i, col] of [[3, '#ff8f9e'], [0, '#ff4a62'], [2, '#d3203f'], [1, '#970f2b']]) { poly(G[i], G[(i + 1) % 4], c); x.fillStyle = col; x.fill(); }
  poly([-0.4, -6.6], [-5.4, -1.4], [-1.6, -2.4]); x.fillStyle = 'rgba(255,255,255,0.75)'; x.fill();
}

// 酒樽（STAGE 28。白い菰を巻き、太い縄で締めた樽。印は八塩折の酒の「八」）。真ん中が原点で、横 44・縦 42 ほど。st：0 ふたのある樽・1 ふたを割って酒が見える・2 からの樽
export function paintTaru(x, st = 0) {
  const T = -13, B = 14, W0 = 20.5, W1 = 18.5, line = (w, c) => { x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
  const side = () => { x.beginPath(); x.moveTo(-W0, T); x.quadraticCurveTo(-W0 - 1.6, 0, -W1, B); x.ellipse(0, B, W1, 5.6, 0, Math.PI, 0, true); x.quadraticCurveTo(W0 + 1.6, 0, W0, T); x.ellipse(0, T, W0, 6.6, 0, 0, Math.PI, true); x.closePath(); };
  x.lineJoin = x.lineCap = 'round';
  side(); line(6, '#fff2dc'); side(); line(3.4, '#2a1408');
  const g = x.createLinearGradient(-21, 0, 21, 0); [[0, '#c8a468'], [0.22, '#fff8e4'], [0.55, '#ecd29c'], [1, '#8a6432']].forEach(([o, c]) => g.addColorStop(o, c)); side(); x.fillStyle = g; x.fill();
  // 藁の筋
  x.save(); side(); x.clip(); x.strokeStyle = 'rgba(120,80,30,0.4)'; x.lineWidth = 0.6; for (let i = -19; i <= 19; i += 2.2) { x.beginPath(); x.moveTo(i, T); x.quadraticCurveTo(i * 1.05, 0, i * 0.92, B + 6); x.stroke(); }
  // 縄：横に 2 本、縦に 2 本。よった筋を付ける
  const rope = (P, w) => { x.beginPath(); P(x); x.lineWidth = w + 1.6; x.strokeStyle = '#4a2c0e'; x.stroke(); x.lineWidth = w; x.strokeStyle = '#e0b05a'; x.stroke(); x.setLineDash([1.1, 2]); x.lineWidth = w * 0.92; x.strokeStyle = 'rgba(120,72,18,0.75)'; x.stroke(); x.setLineDash([]); };
  for (const s of [-1, 1]) rope((c) => { c.moveTo(s * 13, T + 4); c.quadraticCurveTo(s * 14, 0, s * 12, B + 5); }, 2.2);
  rope((c) => { c.moveTo(-21, -6); c.quadraticCurveTo(0, 1.4, 21, -6); }, 3); rope((c) => { c.moveTo(-20, 10); c.quadraticCurveTo(0, 17.4, 20, 10); }, 3);
  x.restore();
  // 印：朱の丸に「八」
  x.beginPath(); x.arc(0, 4.4, 8.4, 0, TAU); x.fillStyle = '#d8281c'; x.fill(); line(1.3, '#fff0d8');
  x.fillStyle = '#fff8ea'; x.beginPath(); x.moveTo(-1.6, 0.2); x.quadraticCurveTo(-2.6, 5.4, -6, 8.4); x.lineTo(-4.4, 9.4); x.quadraticCurveTo(-0.8, 6.2, 0.2, 0.4); x.closePath(); x.fill(); x.beginPath(); x.moveTo(1, -0.4); x.quadraticCurveTo(2.4, 5.6, 6.4, 8.2); x.lineTo(4.6, 9.6); x.quadraticCurveTo(0.8, 6.2, -0.6, 0.2); x.closePath(); x.fill();
  // 口
  x.beginPath(); x.ellipse(0, T, W0, 6.6, 0, 0, TAU); x.fillStyle = '#5a3a1a'; x.fill(); line(1.6, '#2a1408');
  x.beginPath(); x.ellipse(0, T + 0.3, W0 - 2.2, 5.2, 0, 0, TAU);
  if (!st) { const l = x.createLinearGradient(-18, T - 5, 18, T + 5); l.addColorStop(0, '#fff0cc'); l.addColorStop(1, '#c89a58'); x.fillStyle = l; x.fill(); line(0.8, '#6a4420'); x.save(); x.clip(); x.strokeStyle = 'rgba(100,60,20,0.6)'; x.lineWidth = 0.7; for (const q of [-12, -4, 4, 12]) { x.beginPath(); x.moveTo(q, T - 6); x.lineTo(q, T + 6); x.stroke(); } x.restore(); x.beginPath(); x.ellipse(0, T - 1, 5, 2.6, 0, 0, TAU); x.fillStyle = '#e0b05a'; x.fill(); line(1, '#4a2c0e'); }
  else if (st === 1) { const l = x.createRadialGradient(-5, T - 1, 1, 0, T, 19); l.addColorStop(0, '#ffffff'); l.addColorStop(0.6, '#f6f0e0'); l.addColorStop(1, '#cdbf9c'); x.fillStyle = l; x.fill(); for (const [a, b] of [[-9, 0], [3, -2.4], [9, 1], [-2, 2.4]]) { x.fillStyle = '#ffc93a'; x.beginPath(); x.ellipse(a, T + b, 1.5, 0.8, a, 0, TAU); x.fill(); } } else { x.fillStyle = '#20100a'; x.fill(); }
}
