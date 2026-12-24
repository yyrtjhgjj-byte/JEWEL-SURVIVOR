// =====================================================================
//  ステージギミックの共通の道具（hazards.js と、章ごとのギミック hazards2〜4.js が使う）
// =====================================================================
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

// 雑魚（ボス・置物・胴体を除く）を順に返す
export function* minions(g) {
  for (const e of g.enemies) if (e.alive && !e.boss && !e.prop && !e.segment) yield e;
}

// 画面の端（自機を中心に半径 R の円の上）の点
export function rimPoint(g, a, R = g.viewR + 60) {
  return { x: g.player.x + Math.cos(a) * R, y: g.player.y + Math.sin(a) * R };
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
