// =====================================================================
//  絵：ぜんぶ コードで かく（宝石のアイコンだけは、js/gem-gl.js の計算で書き出した画像）
// =====================================================================
import { ENEMY_ART, drawEnemyArt, drawHalo } from './enemy-art.js';
import { clearSerpent } from './serpent.js';
import { BOSS_ART, bossPic, bossFrame, bossFrames, bossRoom, drawBossPic, loadBossArt } from './boss-art.js';
import './enemy-art1.js';
import './enemy-art2.js';
import './enemy-art3.js';
import './enemy-art4.js';
import { GEMS } from './data.js';
import { TAU, mix, rgba } from './util.js';
import { drawArtifact } from './artifact-art.js';
import { drawShopIcon } from './shop-art.js';
import { drawCutGem } from './gem-art.js';
import { paintChest } from './gimmick-kit.js';
import { gemImage } from './gem-gl.js';
import { diagCanvas } from './diag.js';
import { K, reddenCtx, onRedChange } from './red.js';

const RES = 2; // スプライトの 解像度倍率

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  diagCanvas(c.width * c.height * 4);
  return c;
}

// 使い捨ての絵（アイコンの dataURL、縁取りの下ごしらえ）は、決まったキャンバスを使い回す。
// iOS の Safari はキャンバスのメモリに上限があり、捨てたキャンバスもしばらく数えられたままになるので、作っては捨てるを繰り返さない。
// 使い終わったら 1×1 に縮めてメモリを手放す
const iconCanvas = makeCanvas(1, 1);
export function iconBegin(w, h) {
  iconCanvas.width = Math.ceil(w);
  iconCanvas.height = Math.ceil(h);
  return iconCanvas;
}
function iconEnd(c) {
  const u = c.toDataURL();
  c.width = c.height = 1;
  return u;
}
// この先に開く画面のアイコンを、手の空いている間に 1 枚ずつ描いておく（jobs は、描いて覚える関数の並び）。
// 開いた瞬間にまとめて描くと、押してから画面が出るまで待たされる
let iconTimer = 0;
export function warmIcons(jobs) {
  clearTimeout(iconTimer);
  const next = () => { const f = jobs.shift(); if (f) { f(); iconTimer = setTimeout(next, 30); } };
  if (jobs.length) iconTimer = setTimeout(next, 400);
}

// 0=dark 0.5=color 1=light
function shade3(g, t) {
  return t < 0.5 ? mix(g.dark, g.color, t * 2) : mix(g.color, g.light, (t - 0.5) * 2);
}

const OPAL_COLS = ['#ffd6f2', '#d6f0ff', '#e8ffd6', '#fff3c4', '#ecd6ff', '#c9fff6', '#ffe0cc', '#dcd6ff'];
const LABRA_COLS = ['#1b3f5c', '#3fb6c9', '#2a6a8a', '#e8c14a', '#1b3f5c', '#5ad0a0', '#2a6a8a', '#3f7fd9'];

// ------------------------------------------------------------------ 形
function shapePoints(cut, r) {
  const pts = [];
  if (cut === 'round' || cut === 'oval') {
    const sx = cut === 'oval' ? 0.8 : 1;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU - Math.PI / 2 + Math.PI / 8;
      pts.push([Math.cos(a) * r * sx, Math.sin(a) * r]);
    }
  } else if (cut === 'emerald') {
    const w = r * 0.78, h = r, c = r * 0.3;
    pts.push([-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]);
  } else if (cut === 'long') {
    pts.push([0, -r], [r * 0.42, -r * 0.45], [r * 0.42, r * 0.45], [0, r], [-r * 0.42, r * 0.45], [-r * 0.42, -r * 0.45]);
  } else if (cut === 'drop') {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - Math.PI / 2;
      const k = 1 - 0.45 * Math.max(0, -Math.sin(a)); // 上が とがる
      let x = Math.cos(a) * r * 0.78 * k, y = Math.sin(a) * r * 0.9 + r * 0.1;
      if (i === 0) { x = 0; y = -r; }
      pts.push([x, y]);
    }
  } else if (cut === 'heart') {
    for (let i = 0; i < 20; i++) {
      const t = (i / 20) * TAU;
      const x = 16 * Math.pow(Math.sin(t), 3);
      const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      pts.push([(x / 17) * r, (y / 17) * r + r * 0.08]);
    }
  } else if (cut === 'star') {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU - Math.PI / 2;
      const rr = i % 2 ? r * 0.48 : r;
      pts.push([Math.cos(a) * rr, Math.sin(a) * rr]);
    }
  }
  return pts;
}

function poly(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}

export function sparkle(ctx, x, y, s, color = '#fff') {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x, y, x + s, y);
  ctx.quadraticCurveTo(x, y, x, y + s);
  ctx.quadraticCurveTo(x, y, x - s, y);
  ctx.quadraticCurveTo(x, y, x, y - s);
  ctx.fill();
}

// 原点に 半径 r の ジュエルを かく
export function drawGem(ctx, r, g, cutOverride) {
  const cut = cutOverride || g.cut || 'round';
  const outer = shapePoints(cut, r);
  // 中心を すこし 上に
  const cx = 0, cy = cut === 'heart' ? -r * 0.05 : cut === 'drop' ? r * 0.12 : 0;
  const k = cut === 'long' ? 0.35 : 0.52;
  const inner = outer.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k]);
  const light = Math.atan2(-0.8, -0.6);

  // ぼんやり グロー
  ctx.save();
  ctx.shadowColor = g.rainbow ? '#ffffff' : g.color;
  ctx.shadowBlur = r * 0.5;
  poly(ctx, outer);
  ctx.fillStyle = g.color;
  ctx.fill();
  ctx.restore();

  // ファセット
  const n = outer.length;
  for (let i = 0; i < n; i++) {
    const a = outer[i], b = outer[(i + 1) % n];
    const ia = inner[i], ib = inner[(i + 1) % n];
    const mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy;
    const ang = Math.atan2(my, mx);
    let t = 0.5 + 0.5 * Math.cos(ang - light);
    t = t * 0.9 + (i % 2 ? 0.05 : -0.05);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.lineTo(ib[0], ib[1]);
    ctx.lineTo(ia[0], ia[1]);
    ctx.closePath();
    if (g.rainbow) ctx.fillStyle = mix(OPAL_COLS[i % 8], '#ffffff', t * 0.4);
    else if (g.shimmer) ctx.fillStyle = mix(LABRA_COLS[i % 8], g.light, t * 0.35);
    else ctx.fillStyle = shade3(g, t);
    ctx.fill();
    // 三角ファセット
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo((ia[0] + ib[0]) / 2 * 0.9 + (a[0] + b[0]) / 2 * 0.1, (ia[1] + ib[1]) / 2 * 0.9 + (a[1] + b[1]) / 2 * 0.1);
    ctx.lineTo(b[0], b[1]);
    ctx.closePath();
    ctx.fillStyle = g.rainbow ? rgba('#ffffff', 0.25 * t) : rgba(t > 0.5 ? g.light : g.dark, 0.25);
    ctx.fill();
  }
  // テーブル面
  const grd = ctx.createLinearGradient(-r * 0.5, -r * 0.5, r * 0.5, r * 0.5);
  if (g.rainbow) {
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.3, '#ffd6f5');
    grd.addColorStop(0.55, '#d6f7ff');
    grd.addColorStop(0.8, '#fff7c9');
    grd.addColorStop(1, '#e3d6ff');
  } else {
    grd.addColorStop(0, g.light);
    grd.addColorStop(0.55, g.color);
    grd.addColorStop(1, mix(g.color, g.dark, 0.5));
  }
  poly(ctx, inner);
  ctx.fillStyle = grd;
  ctx.fill();
  // 線
  ctx.strokeStyle = rgba('#ffffff', 0.35);
  ctx.lineWidth = Math.max(0.5, r * 0.035);
  for (let i = 0; i < n; i++) {
    ctx.beginPath();
    ctx.moveTo(outer[i][0], outer[i][1]);
    ctx.lineTo(inner[i][0], inner[i][1]);
    ctx.stroke();
  }
  poly(ctx, inner);
  ctx.stroke();
  // ふち
  poly(ctx, outer);
  ctx.strokeStyle = g.rainbow ? '#b9a4d6' : g.dark;
  ctx.lineWidth = Math.max(1, r * 0.08);
  ctx.lineJoin = 'round';
  ctx.stroke();
  // ハイライト
  ctx.fillStyle = rgba('#ffffff', 0.55);
  ctx.beginPath();
  ctx.ellipse(-r * 0.22, -r * 0.3, r * 0.2, r * 0.1, -0.6, 0, TAU);
  ctx.fill();
  sparkle(ctx, -r * 0.38, -r * 0.42, r * 0.28, '#ffffff');
  sparkle(ctx, r * 0.3, r * 0.25, r * 0.12, rgba('#ffffff', 0.8));
}

// ------------------------------------------------------------------ キャッシュ
const gemCache = new Map();
export function gemSprite(id, size = 32, cutOverride) {
  const idKey = typeof id === 'string' ? id : (id._k || (id._k = JSON.stringify(id)));
  const key = idKey + ':' + size + ':' + (cutOverride || '');
  let c = gemCache.get(key);
  if (c) return c;
  const g = typeof id === 'string' ? GEMS[id] : id;
  const pad = size * 0.45;
  c = makeCanvas((size + pad * 2) * RES, (size + pad * 2) * RES);
  const ctx = c.getContext('2d');
  ctx.scale(RES, RES);
  ctx.translate(size / 2 + pad, size / 2 + pad);
  // 宝石の id で呼んだときはカット別の新しい絵（gem-art.js）。形を指定したとき（弾のハートや槍など）は従来の絵
  if (typeof id === 'string' && !cutOverride) drawCutGem(ctx, size / 2, g, id);
  else drawGem(ctx, size / 2, g, cutOverride);
  c.logical = size + pad * 2;
  c.base = size;
  gemCache.set(key, c);
  return c;
}

const iconCache = new Map();
// 原石（岩の塊から結晶がのぞく）
const ROUGH_LOOK = {
  shard: { n: 1, size: 0.62, glow: 0 },
  rough: { n: 2, size: 0.8, glow: 0.2 },
  large: { n: 3, size: 1, glow: 0.35 },
  mystic: { n: 4, size: 1, glow: 0.7 },
};
function drawRough(ctx, r, tier, color) {
  const L = ROUGH_LOOK[tier] || ROUGH_LOOK.rough;
  r *= L.size;
  // 岩
  const pts = [];
  const N = 9;
  for (let i = 0; i < N; i++) {
    const a = (i / N) * TAU + 0.2;
    const k = 0.78 + 0.22 * Math.sin(i * 2.7 + r) * Math.cos(i * 1.3);
    pts.push([Math.cos(a) * r * k, Math.sin(a) * r * k * 0.86 + r * 0.06]);
  }
  if (L.glow) {
    ctx.shadowColor = color;
    ctx.shadowBlur = r * L.glow * 1.4;
  }
  const g = ctx.createLinearGradient(-r, -r, r, r);
  g.addColorStop(0, '#5d5870');
  g.addColorStop(0.55, '#34303f');
  g.addColorStop(1, '#1b1922');
  ctx.fillStyle = g;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = Math.max(1, r * 0.05);
  ctx.stroke();
  // 岩肌の筋
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, r * 0.1); ctx.lineTo(-r * 0.1, r * 0.35); ctx.lineTo(r * 0.3, r * 0.2);
  ctx.stroke();
  // 結晶
  const spots = [[0.1, -0.25, 0.5, -0.3], [-0.38, -0.05, 0.38, 0.5], [0.42, 0.05, 0.34, 0.9], [-0.05, 0.3, 0.3, 0.2]];
  for (let i = 0; i < L.n; i++) {
    const [x, y, s, rot] = spots[i];
    ctx.save();
    ctx.translate(x * r, y * r);
    ctx.rotate(rot);
    const w = s * r * 0.45, h = s * r;
    const cg = ctx.createLinearGradient(0, -h, 0, h * 0.4);
    cg.addColorStop(0, '#ffffff');
    cg.addColorStop(0.35, color);
    cg.addColorStop(1, 'rgba(40,30,60,0.9)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(0, -h); ctx.lineTo(w, -h * 0.35); ctx.lineTo(w * 0.7, h * 0.4); ctx.lineTo(-w * 0.7, h * 0.4); ctx.lineTo(-w, -h * 0.35);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = Math.max(0.8, r * 0.03);
    ctx.stroke();
    ctx.restore();
  }
  if (L.glow >= 0.35) sparkle(ctx, r * 0.35, -r * 0.45, r * 0.28, '#ffffff');
}
const roughCache = new Map();
export function roughSprite(tier, color, size = 14) {
  const key = tier + ':' + color + ':' + size;
  let c = roughCache.get(key);
  if (c) return c;
  const S = size * 2.8;
  c = makeCanvas(S * RES, S * RES);
  const ctx = c.getContext('2d');
  ctx.scale(RES, RES);
  ctx.translate(S / 2, S / 2);
  drawRough(ctx, size, tier, color);
  c.logical = S;
  roughCache.set(key, c);
  return c;
}
export function roughIcon(tier, color, size = 72) {
  const key = 'rough:' + tier + ':' + color + ':' + size;
  let u = iconCache.get(key);
  if (u) return u;
  const c = iconBegin(size * 2, size * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(size / 2, size / 2);
  drawRough(ctx, size * 0.4, tier, color);
  u = iconEnd(c);
  iconCache.set(key, u);
  return u;
}
export { drawRough };

// 秘宝のアイコン（金の縁取りのカードに、描き下ろしの絵）
export function artifactIcon(id, size = 72) {
  const key = 'art:' + id + ':' + size;
  let u = iconCache.get(key);
  if (u) return u;
  const W = size;
  const c = iconBegin(W * 2, W * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  const m = W * 0.03, rr = W * 0.12;
  ctx.beginPath();
  ctx.moveTo(m + rr, m); ctx.arcTo(W - m, m, W - m, W - m, rr); ctx.arcTo(W - m, W - m, m, W - m, rr);
  ctx.arcTo(m, W - m, m, m, rr); ctx.arcTo(m, m, W - m, m, rr); ctx.closePath();
  const bg = ctx.createRadialGradient(W / 2, W / 2, 1, W / 2, W / 2, W * 0.7);
  bg.addColorStop(0, '#1d1830'); bg.addColorStop(1, '#0b0a12');
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = 'rgba(232,197,106,0.8)'; ctx.lineWidth = Math.max(1, W * 0.025); ctx.stroke();
  ctx.save();
  ctx.clip();
  ctx.translate(W / 2, W / 2);
  drawArtifact(ctx, id, W * 0.92);
  ctx.restore();
  u = iconEnd(c);
  iconCache.set(key, u);
  return u;
}

// 工房の強化のアイコン（描き下ろし。shop-art.js）。枠は付けない（工房のカードの中に置くため）
export function shopIcon(id, size = 72) {
  const key = 'shop:' + id + ':' + size;
  let u = iconCache.get(key);
  if (u) return u;
  const c = iconBegin(size * 2, size * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(size / 2, size / 2);
  drawShopIcon(ctx, id, size * 0.96);
  u = iconEnd(c);
  iconCache.set(key, u);
  return u;
}

// 採掘画面のピッケル
// 宝箱を開ける画面の、大きな宝箱（part は paintChest。箱とふたを同じ枠に描いて、重ねて置く）
export function chestIcon(part) {
  const key = 'chest:' + part;
  let u = iconCache.get(key);
  if (u) return u;
  const k = 9, c = iconBegin(52 * k, 44 * k), ctx = c.getContext('2d');
  ctx.scale(k, k);
  ctx.translate(26, 22.5);
  paintChest(ctx, part);
  u = iconEnd(c);
  iconCache.set(key, u);
  return u;
}
export function pickaxeIcon(size = 120) {
  const key = 'pick:' + size;
  let u = iconCache.get(key);
  if (u) return u;
  const c = iconBegin(size * 2, size * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(size / 2, size / 2);
  ctx.rotate(Math.PI / 4);
  const s = size;
  ctx.lineJoin = 'round';
  // 柄：黒地に白の輪郭
  ctx.beginPath();
  ctx.roundRect(-s * 0.045, -s * 0.3, s * 0.09, s * 0.72, s * 0.03);
  const hg = ctx.createLinearGradient(-s * 0.05, 0, s * 0.05, 0);
  hg.addColorStop(0, '#1a1822');
  hg.addColorStop(0.5, '#34303f');
  hg.addColorStop(1, '#0c0b10');
  ctx.fillStyle = hg;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = s * 0.014;
  ctx.stroke();
  // 握りの巻き
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = s * 0.01;
  for (let i = 0; i < 5; i++) {
    const y = s * (0.2 + i * 0.04);
    ctx.beginPath();
    ctx.moveTo(-s * 0.045, y + s * 0.015);
    ctx.lineTo(s * 0.045, y - s * 0.015);
    ctx.stroke();
  }
  // 頭：鋼の三日月
  ctx.save();
  ctx.shadowColor = 'rgba(190,210,255,0.55)';
  ctx.shadowBlur = s * 0.08;
  ctx.beginPath();
  ctx.moveTo(-s * 0.44, -s * 0.1);
  ctx.quadraticCurveTo(0, -s * 0.58, s * 0.44, -s * 0.1);
  ctx.quadraticCurveTo(0, -s * 0.37, -s * 0.44, -s * 0.1);
  ctx.closePath();
  const mg = ctx.createLinearGradient(0, -s * 0.36, 0, -s * 0.22);
  mg.addColorStop(0, '#ffffff');
  mg.addColorStop(0.35, '#c9d2e4');
  mg.addColorStop(1, '#5a6278');
  ctx.fillStyle = mg;
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(20,20,30,0.9)';
  ctx.lineWidth = s * 0.012;
  ctx.stroke();
  // 刃先の光
  sparkle(ctx, s * 0.42, -s * 0.12, s * 0.06, '#ffffff');
  // 継ぎ目の金具と宝石
  ctx.beginPath();
  ctx.roundRect(-s * 0.075, -s * 0.36, s * 0.15, s * 0.13, s * 0.025);
  ctx.fillStyle = '#15141c';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = s * 0.012;
  ctx.stroke();
  ctx.save();
  ctx.translate(0, -s * 0.295);
  ctx.rotate(-Math.PI / 4);
  drawGem(ctx, s * 0.05, GEMS.diamond);
  ctx.restore();
  u = iconEnd(c);
  iconCache.set(key, u);
  return u;
}

// オークションの木槌（ガベル）と、打ちつける台
export function gavelIcon(size = 120) {
  const key = 'gavel:' + size;
  let u = iconCache.get(key);
  if (u) return u;
  const c = iconBegin(size * 2, size * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(size / 2, size / 2);
  const s = size;
  ctx.lineJoin = 'round';
  const wood = (x0, y0, x1, y1) => {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#e0a868');
    g.addColorStop(0.45, '#9a5f2c');
    g.addColorStop(1, '#4a2a12');
    return g;
  };
  // 台：丸い木の台（側面と上面）と金の縁
  const bx = s * 0.08, by = s * 0.3, rx = s * 0.34, ry = s * 0.1, th = s * 0.08;
  ctx.beginPath();
  ctx.ellipse(bx, by + th, rx, ry, 0, 0, Math.PI);
  ctx.lineTo(bx - rx, by);
  ctx.ellipse(bx, by, rx, ry, 0, Math.PI, 0, true);
  ctx.closePath();
  ctx.fillStyle = wood(bx - rx, 0, bx + rx, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,12,6,0.9)';
  ctx.lineWidth = s * 0.012;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(bx, by, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = wood(bx, by - ry, bx, by + ry);
  ctx.fill();
  ctx.strokeStyle = '#f1c35a';
  ctx.lineWidth = s * 0.016;
  ctx.stroke();
  // 木槌：柄と頭を右上から振り下ろす向きに
  ctx.save();
  ctx.translate(-s * 0.04, -s * 0.06);
  ctx.rotate(-0.62);
  // 柄
  ctx.beginPath();
  ctx.roundRect(-s * 0.035, -s * 0.02, s * 0.07, s * 0.5, s * 0.03);
  ctx.fillStyle = wood(-s * 0.035, 0, s * 0.035, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,12,6,0.9)';
  ctx.lineWidth = s * 0.012;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-s * 0.045, s * 0.4, s * 0.09, s * 0.1, s * 0.035);
  ctx.fillStyle = '#5a3416';
  ctx.fill();
  ctx.stroke();
  // 頭（横向きの円柱）と金の帯
  const hw = s * 0.5, hh = s * 0.2;
  ctx.beginPath();
  ctx.roundRect(-hw / 2, -hh / 2 - s * 0.06, hw, hh, s * 0.05);
  ctx.fillStyle = wood(0, -hh / 2 - s * 0.06, 0, hh / 2 - s * 0.06);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#f1c35a';
  for (const x of [-hw / 2 + s * 0.06, hw / 2 - s * 0.1]) {
    ctx.beginPath();
    ctx.rect(x, -hh / 2 - s * 0.06, s * 0.04, hh);
    ctx.fill();
  }
  // 端の面（明るい木口）
  ctx.fillStyle = 'rgba(255,220,170,0.28)';
  ctx.beginPath();
  ctx.roundRect(-hw / 2 + s * 0.01, -hh / 2 - s * 0.05, s * 0.03, hh - s * 0.02, s * 0.015);
  ctx.fill();
  // 上面の照り
  ctx.fillStyle = 'rgba(255,240,215,0.35)';
  ctx.beginPath();
  ctx.roundRect(-hw / 2 + s * 0.06, -hh / 2 - s * 0.045, hw - s * 0.12, s * 0.035, s * 0.02);
  ctx.fill();
  ctx.restore();
  sparkle(ctx, s * 0.32, s * 0.2, s * 0.05, '#ffffff');
  u = iconEnd(c);
  iconCache.set(key, u);
  return u;
}

// コイン報酬のアイコン（3枚重ねの金貨）
export function coinIcon(size = 72) {
  const key = 'coin:' + size;
  let u = iconCache.get(key);
  if (u) return u;
  const c = iconBegin(size * 2, size * 2);
  const ctx = c.getContext('2d');
  ctx.scale(2, 2);
  ctx.translate(size / 2, size / 2);
  const coin = (x, y, r) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = 'rgba(255,190,40,0.6)';
    ctx.shadowBlur = r * 0.5;
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
    g.addColorStop(0, '#fff8c4');
    g.addColorStop(0.6, '#ffc21a');
    g.addColorStop(1, '#c47a00');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#8a5200';
    ctx.lineWidth = r * 0.1;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, TAU);
    ctx.strokeStyle = 'rgba(138,82,0,0.55)';
    ctx.lineWidth = r * 0.07;
    ctx.stroke();
    sparkle(ctx, 0, 0, r * 0.45, '#fff6b0');
    ctx.restore();
  };
  const r = size * 0.2;
  coin(-size * 0.15, size * 0.08, r);
  coin(size * 0.15, size * 0.1, r);
  coin(0, -size * 0.08, r * 1.08);
  u = iconEnd(c);
  iconCache.set(key, u);
  return u;
}

// 宝石のアイコン：光線追跡で書き出した画像（js/gem-gl.js）。大きさによらず同じ画像を縮めて使う
export function gemIcon(id) {
  return gemImage(id);
}

// キラキラ（加算合成用）
const starCache = new Map();
export function starSprite(color) {
  let c = starCache.get(color);
  if (c) return c;
  const S = 64;
  c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rg = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  rg.addColorStop(0, rgba(color, 0.9));
  rg.addColorStop(0.25, rgba(color, 0.4));
  rg.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, S, S);
  sparkle(ctx, S / 2, S / 2, S * 0.42, rgba(color, 0.9));
  sparkle(ctx, S / 2, S / 2, S * 0.22, '#ffffff');
  starCache.set(color, c);
  return c;
}
const dotCache = new Map();
export function dotSprite(color) {
  let c = dotCache.get(color);
  if (c) return c;
  const S = 32;
  c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rg = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  rg.addColorStop(0, '#ffffff');
  rg.addColorStop(0.3, rgba(color, 1));
  rg.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, S, S);
  dotCache.set(color, c);
  return c;
}

// 中心が白く飛ばない やわらかい光（炎など）
const softCache = new Map();
export function softSprite(color) {
  let c = softCache.get(color);
  if (c) return c;
  const S = 32;
  c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const rg = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  rg.addColorStop(0, rgba(color, 0.9));
  rg.addColorStop(0.45, rgba(color, 0.45));
  rg.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, S, S);
  softCache.set(color, c);
  return c;
}

// 地形の結晶（壊すと宝石が出る）
function drawCrystal(ctx, r) {
  const cols = [
    { color: '#ffd6f5', light: '#ffffff', dark: '#d07bb8' },
    { color: '#d6f0ff', light: '#ffffff', dark: '#6fa6d0' },
    { color: '#fff3b0', light: '#ffffff', dark: '#d0a84a' },
  ];
  ctx.save(); ctx.translate(-r * 0.45, r * 0.15); ctx.rotate(-0.35); drawGem(ctx, r * 0.6, cols[1], 'long'); ctx.restore();
  ctx.save(); ctx.translate(r * 0.45, r * 0.2); ctx.rotate(0.35); drawGem(ctx, r * 0.55, cols[2], 'long'); ctx.restore();
  ctx.save(); ctx.translate(0, -r * 0.1); drawGem(ctx, r * 0.85, cols[0], 'long'); ctx.restore();
}

// 敵の絵を描く枠の大きさ（半径の何倍か）。翼や武器の先が切れないように広めに取る
const EXT = 4.1;
const enemyCache = new Map();
// 描いた絵を捨てるたびに増やす番号（spriteOf が、捨てた絵を使い続けないように見る）
let enemyGen = 0;
// 次のランで使わない敵の絵を捨てる（ステージごとに敵が違うので、遊ぶほど溜まり続けないように。
// iOS の Safari はキャンバスのメモリの上限が小さい。渾沌は穴の数ごとに大きな絵を作る）。
// list は次のランで使う絵（game.js の warmList）。同じステージをもう一度遊ぶときは、描いてある絵をそのまま使える
export function clearEnemySprites(list = []) {
  const plan = warmPlan(list), keep = new Set(plan.map((it) => (typeof it === 'function' ? '' : enemyKey(...it))));
  for (const [k, c] of enemyCache) if (!keep.has(k)) { c.width = c.height = 1; enemyCache.delete(k); }
  for (const c of bakes.values()) c.width = c.height = 1;
  bakes.clear();
  enemyGen++;
  if (!plan.some((it) => typeof it === 'function')) clearSerpent();
  clearTimeout(warmTimer);
}
// ボスの画像を読み込む（first なら最初のコマだけ。図鑑などのアイコン用）。読み込む前に enemy-art の絵で描いてしまったものは捨てて、次から画像で描く
export async function readyBossArt(types, first) {
  const need = types.filter((t) => BOSS_ART[t] && Array.from({ length: first ? 1 : bossFrames(t) }, (_, f) => f).some((f) => !bossPic(t, f)));
  if (!need.length) return;
  await loadBossArt(need, first);
  for (const m of [enemyCache, iconCache]) for (const k of m.keys()) if (need.some((t) => k.startsWith(t + ':') || k.startsWith(`enemy:${t}:`))) m.delete(k);
  enemyGen++;
}
// 敵の絵は、雑魚で数ミリ秒、線の多いボスで数十ミリ秒かかる。出てきた瞬間に止まらないよう、間を空けて 1 枚ずつ先に描いておく。
// list は [絵の名前, 半径, 色違いの色, コマの数の上限（雑魚だけ）]。先に出るものから並べる。
// menu：ステージを選ぶ画面を開いている間（動きの速い絵がないので、間を詰める）
let warmTimer = 0;
const WARM_FRAMES = { konton: 7, bufo: 4, rebis: 3, homunculus: 3 };
// list を 1 枚ずつに分ける：[絵の名前, 半径, コマ, 色, 雑魚か] か、関数
function warmPlan(list) {
  const q = [];
  for (const it of list) {
    // 絵の名前の代わりに関数があれば、それを呼ぶ（ウロボロスの体）
    if (typeof it === 'function') { q.push(it); continue; }
    const [type, r, col, frames] = it;
    // 画像のまま貼る絵は、敵の絵としては描いておかない
    if (BOSS_ART[type] && BOSS_ART[type].raw) continue;
    const a = ENEMY_ART[type], n = bossFrames(type) || (!a || a.f.length < 3 ? 1 : frames || WARM_FRAMES[type] || 2);
    for (let f = 0; f < n; f++) q.push([type, r, f, col, !!frames]);
  }
  return q;
}
export function warmEnemySprites(list, menu) {
  const q = warmPlan(list);
  const next = () => {
    while (q.length && typeof q[0] !== 'function' && enemyCache.has(enemyKey(...q[0]))) q.shift();
    if (!q.length) return;
    const it = q.shift();
    if (typeof it === 'function') it(); else enemySprite(...it);
    warmTimer = setTimeout(next, menu ? 40 : it[4] ? 90 : 260);
  };
  clearTimeout(warmTimer);
  warmTimer = setTimeout(next, 400);
}
const enemyKey = (type, r, frame, col) => type + ':' + r + ':' + frame + ':' + (col || '');
export function enemySprite(type, r, frame = 0, colOverride) {
  // コマで変わらない絵（f を受け取らない）は 1 枚で済ませる
  if (BOSS_ART[type]) frame = bossFrame(type, frame);
  else if (ENEMY_ART[type] && ENEMY_ART[type].f.length < 3) frame = 0;
  const key = enemyKey(type, r, frame, colOverride);
  let c = enemyCache.get(key);
  if (c) return c;
  const pic = bossPic(type, frame), S = r * EXT * (pic ? bossRoom(type) : 1);
  c = makeCanvas(S * RES, S * RES);
  if (pic) paintBoss(c, pic, type, r, colOverride);
  else paintEnemy(c, type, r, frame, colOverride);
  trimSprite(c, S);
  enemyCache.set(key, c);
  return c;
}
// ラン中の敵 1 体の絵。毎コマ百体を超えるので、前のコマと同じ絵なら、名前を組み立てて探し直さずに済ませる（敵の _art に覚えておく）
export function spriteOf(e, frame) {
  const r = Math.round(e.r);
  let a = e._art;
  if (a && a.c && a.frame === frame && a.r === r && a.gen === enemyGen && a.spr === e.spr && a.tint === e.tint) return a.c;
  if (!a) a = e._art = { c: null, frame: 0, r: 0, gen: 0, spr: '', tint: null };
  a.c = enemySprite(e.spr, r, frame, e.tint);
  a.frame = frame; a.r = r; a.gen = enemyGen; a.spr = e.spr; a.tint = e.tint;
  return a.c;
}
// まわりの透明な余白を切り落とす（貼る面積とメモリを減らす）。box は、絵の中心から見た [左, 上, 幅, 高さ]
function trimSprite(c, S) {
  const W = c.width, k = S / W;
  outlineSrc.width = outlineSrc.height = W;
  const t = outlineSrc.getContext('2d');
  t.drawImage(c, 0, 0);
  const d = new Uint32Array(t.getImageData(0, 0, W, W).data.buffer);
  const row = (y) => { for (let i = y * W, e = i + W; i < e; i++) if (d[i]) return true; return false; };
  let y0 = 0, y1 = W - 1, x0 = W, x1 = 0;
  while (y0 < y1 && !row(y0)) y0++;
  while (y1 > y0 && !row(y1)) y1--;
  for (let y = y0; y <= y1; y++) {
    const o = y * W;
    for (let x = 0; x < x0; x++) if (d[o + x]) { x0 = x; break; }
    for (let x = W - 1; x > x1; x--) if (d[o + x]) { x1 = x; break; }
  }
  // 縁がなめらかに消えるよう、透明な 2 画素を残す
  x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(W - 1, y1 + 2);
  if (x1 <= x0) { x0 = y0 = 0; x1 = y1 = W - 1; }
  c.width = x1 - x0 + 1; c.height = y1 - y0 + 1;
  c.getContext('2d').drawImage(outlineSrc, -x0, -y0);
  c.box = [x0 * k - S / 2, y0 * k - S / 2, c.width * k, c.height * k];
}
// 敵の絵を (x, y) を中心に貼る。sx・sy は伸び縮み
export function putEnemy(ctx, spr, x, y, sx = 1, sy = 1) {
  const b = spr.box;
  ctx.drawImage(spr, x + b[0] * sx, y + b[1] * sy, b[2] * sx, b[3] * sy);
}
// 光のにじみ（shadowBlur）のある絵や、たくさん並ぶ線の絵を、画面の細かさの 2 倍で 1 度だけ描いておく。half は中心から端まで、z は 1 あたりの画素数。
// paint の 2 つ目の引数は、にじみの大きさ（画面の画素数）に掛ける倍率
const bakes = new Map();
export function bakedArt(key, half, z, paint) {
  let c = bakes.get(key);
  if (c && c.z === z) return c;
  if (!c) bakes.set(key, c = makeCanvas(1, 1));
  c.width = c.height = Math.ceil(half * 2 * z * 2);
  c.z = z;
  c.half = c.width / (z * 4);
  const x = c.getContext('2d');
  x.setTransform(z * 2, 0, 0, z * 2, c.width / 2, c.height / 2);
  paint(x, 2);
  return c;
}
// 図鑑などの敵のアイコン（dataURL）。r は敵の大きさ（ボスか雑魚か）で、絵はどれも同じ大きさで描き、形に合わせて余白を切る
const ICON_R = 40;
const iconKey = (type, r, col, old) => (old ? 'enemy-old:' : 'enemy:') + type + ':' + (r >= 30 ? 1 : 0) + ':' + (col || '');
export function enemyIcon(type, r, colOverride, old = false) {
  const key = iconKey(type, r, colOverride, old);
  let u = iconCache.get(key);
  if (u) return u;
  const S = ICON_R * EXT;
  const c = iconBegin(S * RES, S * RES);
  if (old && oldArt.hasOldEnemy(type)) paintOldEnemy(c, type, r, colOverride);
  else if (bossPic(type)) { const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; const draw = () => x.drawImage(bossPic(type), 0, 0, c.width, c.height); draw(); tintBoss(x, colOverride, draw); }
  else paintEnemy(c, type, ICON_R, 0, colOverride, r >= 30);
  const W = c.width, d = c.getContext('2d').getImageData(0, 0, W, W).data;
  let x0 = W, y0 = W, x1 = 0, y1 = 0;
  for (let y = 0; y < W; y += 2) for (let x = 0; x < W; x += 2) if (d[(y * W + x) * 4 + 3] > 130) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const q = Math.min(W, Math.max(x1 - x0, y1 - y0) + 12);
  outlineSrc.width = outlineSrc.height = W;
  outlineSrc.getContext('2d').drawImage(c, 0, 0);
  c.width = c.height = q;
  c.getContext('2d').drawImage(outlineSrc, (q - x0 - x1) / 2, (q - y0 - y1) / 2);
  outlineSrc.width = outlineSrc.height = 1;
  u = iconEnd(c);
  iconCache.set(key, u);
  return u;
}
// 敵のアイコンの <img>。まだ描いていない絵は、画面を出したあとに fillEnemyIcons が 1 枚ずつ描いて入れる
// （まとめて描くと、図鑑や BOSS モードの一覧を開くときに待たされる）。old は旧グラ
export function enemyImg(type, r, col, old) {
  const u = iconCache.get(iconKey(type, r, col, old));
  return u ? `<img src="${u}" alt="">` : `<img data-enemy="${iconArgs(type, r, col, old)}" alt="">`;
}
const iconArgs = (type, r, col, old) => `${type}|${r}|${col || ''}|${old ? 1 : ''}`;
// すでにある <img> の絵を差し替える（描けるまでは前の絵のまま。このあと fillEnemyIcons を呼ぶ）
export function setEnemyImg(im, type, r, col, old) {
  const u = iconCache.get(iconKey(type, r, col, old));
  if (u) { im.removeAttribute('data-enemy'); im.src = u; } else im.dataset.enemy = iconArgs(type, r, col, old);
}
// 旧グラ（js/enemy-old.js）は、使うときに読み込む
let oldArt = null;
export const loadOldEnemyArt = async () => { oldArt = oldArt || (await import('./enemy-old.js')); };
let fillTimer = 0;
export async function fillEnemyIcons(root) {
  clearTimeout(fillTimer);
  const q = [...root.querySelectorAll('img[data-enemy]')];
  const next = () => {
    const t0 = performance.now();
    while (q.length && performance.now() - t0 < 10) {
      const im = q.shift();
      if (!im.isConnected || !im.dataset.enemy) continue;
      const [type, r, col, old] = im.dataset.enemy.split('|');
      if (old && !oldArt) continue;
      im.removeAttribute('data-enemy');
      im.src = enemyIcon(type, +r, col || undefined, !!old);
    }
    if (q.length) fillTimer = setTimeout(next, 16);
  };
  const start = () => { clearTimeout(fillTimer); fillTimer = setTimeout(next, 30); };
  if (!oldArt && q.some((im) => im.dataset.enemy.endsWith('|1'))) await loadOldEnemyArt().catch(() => {});
  await readyBossArt([...new Set(q.filter((im) => !im.dataset.enemy.endsWith('|1')).map((im) => im.dataset.enemy.split('|')[0]))], true);
  start();
}
// 旧グラ。縁取りは、敵の大きさに対する太さを当時に合わせる
function paintOldEnemy(c, type, r, col) {
  const ctx = c.getContext('2d');
  ctx.setTransform(RES, 0, 0, RES, c.width / 2, c.height / 2);
  oldArt.drawOldEnemy(ctx, type, ICON_R, col || ENEMY_COLORS[type] || '#6b5a8e');
  outline(c, (r >= 30 ? 1.6 : 1.1) * (ICON_R / Math.min(r, ICON_R)));
}
// ボスの画像を、当たり判定の円に体のまんなかを合わせて貼る（縁取りと光は描き込んである）
// 色違い：絵の明るさを残して色みだけを col に寄せ、暗い色ならそのぶん沈める。もとの形で切り抜く
function tintBoss(ctx, col, redraw) {
  if (!col || col === 'gold') return;
  const { width: W, height: H } = ctx.canvas;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const [op, c, a] of [['color', col, 0.78], ['multiply', mix(col, '#ffffff', 0.5), 0.55]]) { ctx.globalCompositeOperation = op; ctx.globalAlpha = a; ctx.fillStyle = c; ctx.fillRect(0, 0, W, H); }
  ctx.restore();
  ctx.globalCompositeOperation = 'destination-in';
  redraw();
  ctx.globalCompositeOperation = 'source-over';
}
function paintBoss(c, pic, type, r, col) {
  const ctx = c.getContext('2d');
  ctx.setTransform(RES, 0, 0, RES, c.width / 2, c.height / 2);
  ctx.imageSmoothingQuality = 'high';
  const draw = () => drawBossPic(ctx, pic, type, r * EXT);
  draw();
  tintBoss(ctx, col, draw);
}
function paintEnemy(c, type, r, frame, colOverride, big) {
  const S = r * EXT;
  const ctx = c.getContext('2d');
  ctx.scale(RES, RES);
  ctx.translate(S / 2, S / 2);
  // 'gold'：黄金の波で金になった敵。絵を描いてから、形の上を金で塗りつぶす（金の像に見えるように）
  const gold = colOverride === 'gold';
  const col = gold ? '#ffd23d' : colOverride || (ENEMY_COLORS[type] || '#6b5a8e');
  const isArt = type !== 'crystal';
  let halo = null;
  if (isArt) halo = drawEnemyArt(ctx, ENEMY_ART[type] ? type : 'slime', r, col, frame, colOverride && !gold, big);
  else drawCrystal(ctx, r);
  if (gold) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    const gr = ctx.createLinearGradient(0, 0, c.width, c.height);
    gr.addColorStop(0, '#ffe27a');
    gr.addColorStop(0.3, '#f2b01e');
    gr.addColorStop(0.46, '#fff1a8');
    gr.addColorStop(0.6, '#e09a12');
    gr.addColorStop(1, '#8a5a06');
    ctx.globalAlpha = 0.8;
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  outline(c, r >= 30 ? 1.6 : 1.1, isArt ? 0.5 : 1, isArt ? '#cfc8ec' : '#fff');
  if (halo && halo.length) {
    ctx.setTransform(RES, 0, 0, RES, c.width / 2, c.height / 2);
    drawHalo(ctx, halo);
  }
}

// 縁取り：外側に黒、内側に白の線を付ける（攻撃エフェクトの上でも敵の形が分かるように）。w は論理ピクセル
const outlineSrc = makeCanvas(1, 1), outlineTint = makeCanvas(1, 1);
function outline(c, w, kw = 1, rim = '#fff') {
  const W = c.width, H = c.height;
  // 元の絵を退避（幅を設定し直すと中身と状態がリセットされる）
  outlineSrc.width = W; outlineSrc.height = H;
  outlineSrc.getContext('2d').drawImage(c, 0, 0);
  outlineTint.width = W; outlineTint.height = H;
  const t = outlineTint.getContext('2d');
  const ctx = c.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = 'source-over';
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, W, H);
  // 形を単色で塗った絵を、少しずつずらして周りに重ねる
  const ring = (color, d) => {
    t.globalCompositeOperation = 'source-over';
    t.clearRect(0, 0, W, H);
    t.drawImage(outlineSrc, 0, 0);
    t.globalCompositeOperation = 'source-in';
    t.fillStyle = color;
    t.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      ctx.drawImage(outlineTint, Math.cos(a) * d, Math.sin(a) * d);
    }
  };
  ring('#000', w * 2 * RES);
  ring(rim, w * RES * kw);
  ctx.drawImage(outlineSrc, 0, 0);
  outlineSrc.width = outlineSrc.height = 1;
  outlineTint.width = outlineTint.height = 1;
}
const ENEMY_COLORS = {
  dummy: '#8a6240',
  slime: '#7a64a8', bat: '#5a4a80', ghost: '#9c90c8', toge: '#6a3a70', golem: '#7a6a60', knight: '#3c3456',
  boss1: '#6a48a0', boss2: '#35235a', boss3: '#1a0d2a',
  spitter: '#3a5a7a', splitter: '#3a7a5a', charger: '#6a4a3a', phantom: '#2a1a4a',
  jelly: '#7f88e8', eel: '#2f7a7a', angler: '#4a4a78', squid: '#b0588a', crab: '#b8543a', deepone: '#2f7a62',
  motherjelly: '#b070d8', serpent: '#1f6a8a', dagon: '#1f5a6a',
  spawn: '#5a5a70', byakhee: '#4a4a62', eyes: '#4e4c66', thorn: '#5a3a5a', crawler: '#7a5a5a', cultist: '#2a2438',
  starspawn: '#3f8a6a', mindeye: '#6a4a8a', shoggoth: '#1f3a32', nightgaunt: '#2a2a3a', cthulhu: '#2f7a5a',
  teapot: '#c8b8d8', servant: '#7a8a7a', lady: '#8a94c8', kelpie: '#3a5a6a', glaaki: '#6a6a8a',
  yellowsign: '#e0b030', masked: '#5a2a4a', kingyellow: '#d8b030',
  hal: '#8a8aa0', migo: '#b0708a', monolith: '#05030a', byakheelord: '#8a7a3a', halcore: '#8a8aa0', migoqueen: '#c85a9a', yog: '#b890ff', cassilda: '#c8a84a', outershoggoth: '#5a2a9a',
  piper: '#3a2a5a', flutist: '#4a3a6a', azathoth: '#2a1a4a',
  moryo: '#5a2a32', kochou: '#5a4a38', chimi: '#4a6a5a', kyubi: '#b8783a', kui: '#3a5a7a', keiten: '#6a5040',
  hippou: '#3a6ab8', yokko: '#3a4a6a', bunyo: '#3a7ab0', tsuchi: '#7a5a3a', kanae: '#4f8a72', seicho: '#3a7ad8', houkyou: '#c8c0b0', maiko: '#f0b030', nomi: '#9aa0b0',
  kyuei: '#4a3a5a', taifu: '#4a5a7a', fuki: '#5a3a2a', shuda: '#2a4a3a', atsuyu: '#8a2a2a', sakushi: '#6a5a4a', shuku: '#a83a2a', kotsu: '#2a2a5a',
  kyuki: '#2a3a5a', tokotsu: '#3a4a3a', totetsu: '#3f6a5a', konton: '#f0b030',
  sulphur: '#b8902a', quicksilver: '#8a90a0', salt: '#a8b0c0', misbirth: '#a07a6a', ashman: '#6a6460', leadknight: '#4a4e5a',
  hinoko: '#ff6a2a', fuigo: '#a8784a', ousui: '#7fe83a', shishiko: '#8fd85a', washiko: '#f4f6ff', hiki: '#7a8a4a', kotaiyo: '#ffd23d', kotsuki: '#dfe6ff',
  hane: '#2a8a6a', taru: '#9a5a2a', alembic: '#c8783a', retort: '#3a8ae8', kakera: '#d82a4a', kogane: '#e8b030',
  saturnus: '#5a5e6a', iuppiter: '#8a96a8', mars: '#8a4a40', venus: '#c8784a', mercurius: '#b8c0d0', luna: '#c8d0e8', sol: '#e8b830',
  salamander: '#c83a1a', undine: '#3a8ab8', sylph: '#c8e0f0', gnome: '#6a4a2a', corvus: '#2e2a3e', pelican: '#e8ecf4', phoenix: '#e83a2a',
  leoruber: '#c8402a', leoviridis: '#4a9a3a', bufo: '#6a7a3a', aquila: '#e8eef8', rebis: '#c8a860', pavo: '#2a6ad8', homunculus: '#a8d8f0', ouroboros: '#3a8a4a', ouroseg: '#3a8a4a', gehenna: '#8a1f1f', zmey: '#1f7a5c', zmeyhead: '#1f7a5c', peluda: '#5a9a1e', peludaball: '#5a9a1e', peludatail: '#c08a1c', fafnir: '#c8901c', ladon: '#c85a24', orochi: '#b8bcc8', nidhogg: '#3a5c9c', draco: '#c8281e',
};

// ------------------------------------------------------------------ プレイヤー
// 輪郭（体＋耳）を 1本のパスで
function silhouette(ctx, r) {
  const D = Math.PI / 180;
  const at = (deg) => [Math.cos(deg * D) * r, Math.sin(deg * D) * r];
  const lo = at(-148), li = at(-112), ro = at(-32);
  ctx.beginPath();
  ctx.moveTo(lo[0], lo[1]);
  ctx.quadraticCurveTo(-r * 1.0, -r * 1.25, -r * 0.74, -r * 1.55);
  ctx.quadraticCurveTo(-r * 0.46, -r * 1.25, li[0], li[1]);
  ctx.arc(0, 0, r, -112 * D, -68 * D);
  ctx.quadraticCurveTo(r * 0.46, -r * 1.25, r * 0.74, -r * 1.55);
  ctx.quadraticCurveTo(r * 1.0, -r * 1.25, ro[0], ro[1]);
  ctx.arc(0, 0, r, -32 * D, 212 * D);
  ctx.closePath();
}

// 体・輪郭の光・瞳（動かない絵なので、描いておいて貼る）
function paintPlayer(ctx, r, g, glow, hurt, blur) {
  // からだ（黒地）
  silhouette(ctx, r);
  ctx.fillStyle = hurt ? '#3a0a14' : '#060609';
  ctx.fill();
  // 輪郭
  ctx.shadowColor = hurt ? '#ff2d55' : glow;
  ctx.shadowBlur = 10 * blur;
  ctx.strokeStyle = hurt ? '#ff8aa0' : '#ffffff';
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.shadowBlur = 0;
  // 瞳（ジュエル）
  for (const s of [-1, 1]) {
    const ex = s * r * 0.36 + r * 0.08, ey = -r * 0.02;
    ctx.save();
    ctx.shadowColor = glow;
    ctx.shadowBlur = 8 * blur;
    const eg = ctx.createLinearGradient(ex, ey - r * 0.35, ex, ey + r * 0.35);
    eg.addColorStop(0, g.rainbow ? '#8a6fc4' : g.dark);
    eg.addColorStop(0.5, g.rainbow ? '#e0c9ff' : g.color);
    eg.addColorStop(1, g.rainbow ? '#9ff6ff' : g.light);
    ctx.beginPath();
    ctx.ellipse(ex, ey, r * 0.19, r * 0.3, 0, 0, TAU);
    ctx.fillStyle = eg;
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(ex - r * 0.06, ey - r * 0.12, r * 0.075, 0, TAU);
    ctx.fill();
    sparkle(ctx, ex + r * 0.06, ey + r * 0.11, r * 0.07, '#fff');
  }
}
// 自機の絵。hurt：被弾して赤くなった絵（初めて当たった瞬間に止まらないよう、main.js がランの始めに描いておく）
const PLAYER_R = 15;
const playerGlow = (g) => (g.rainbow ? '#d9c4ff' : g.glow || g.color);
export function playerArt(gemId, hurt, z) {
  const g = GEMS[gemId] || GEMS.ruby;
  return bakedArt(`player:${gemId}:${hurt ? 1 : 0}`, PLAYER_R * 1.8 + 16 / z, z, (x, blur) => paintPlayer(x, PLAYER_R, g, playerGlow(g), hurt, blur));
}
// z：1 あたりの画素数（ラン中は game.js の zoom × dpr）
// k：体の大きさ（赤い竜の第 1 形態では、当たり判定の大きさまで縮める。まわりの光はそのまま残して、見失わないようにする）
export function drawPlayer(ctx, p, time, gemId, z = ctx.getTransform().a, k = 1) {
  const glow = playerGlow(GEMS[gemId] || GEMS.ruby), r = PLAYER_R;
  const bob = Math.sin(time * 6) * (p.moving ? 2 : 1.2);
  const hurt = p.hurtT > 0 && Math.floor(time * 30) % 2 === 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  // 足元の光
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.4;
  const halo = dotSprite(glow);
  ctx.drawImage(halo, -r * 2.4, -r * 2.4 + bob, r * 4.8, r * 4.8);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.strokeStyle = rgba(glow, 0.35);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(0, (r + 5) * k, r * 0.9 * k, r * 0.28 * k, 0, 0, TAU);
  ctx.stroke();

  ctx.translate(0, (bob - 2) * k);
  ctx.scale(p.face * k, k);
  const c = playerArt(gemId, hurt, z);
  ctx.drawImage(c, -c.half, -c.half, c.half * 2, c.half * 2);
  ctx.restore();
}

// ------------------------------------------------------------------ アイテム
export const XP_TIERS = [
  { min: 0, gem: { color: '#4da3ff', light: '#d6ebff', dark: '#1a4fa0', cut: 'round' }, size: 9 },
  { min: 5, gem: { color: '#27d98a', light: '#c9ffe6', dark: '#0a6a3c', cut: 'round' }, size: 11 },
  { min: 20, gem: { color: '#ff3d6e', light: '#ffc6d6', dark: '#8a0028', cut: 'round' }, size: 13 },
  { min: 100, gem: { color: '#f4e9ff', light: '#ffffff', dark: '#b9a4d6', cut: 'star', rainbow: true }, size: 17 },
];
export function xpSprite(value) {
  let t = XP_TIERS[0];
  for (const tier of XP_TIERS) if (value >= tier.min) t = tier;
  return gemSprite(t.gem, t.size, t.gem.cut);
}

const itemCache = new Map();
export function itemSprite(kind) {
  let c = itemCache.get(kind);
  if (c) return c;
  const S = 40;
  c = makeCanvas(S * RES, S * RES);
  const ctx = c.getContext('2d');
  ctx.scale(RES, RES);
  ctx.translate(S / 2, S / 2);
  if (kind === 'coin') {
    const r = 8;
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r);
    g.addColorStop(0, '#fff8c4');
    g.addColorStop(0.6, '#ffc21a');
    g.addColorStop(1, '#c47a00');
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, TAU);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#8a5200';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.7, 0, TAU);
    ctx.strokeStyle = 'rgba(138,82,0,0.5)';
    ctx.stroke();
    sparkle(ctx, 0, 0, r * 0.5, '#fff6b0');
  } else if (kind === 'heart') {
    drawGem(ctx, 11, { color: '#ff4d8d', light: '#ffc2d9', dark: '#9a0040' }, 'heart');
  } else if (kind === 'dew') {
    drawGem(ctx, 10, { color: K('#5fd4f5'), light: K('#f0fcff'), dark: K('#1a7fa8') }, 'drop');
  } else if (kind === 'magnet') {
    ctx.lineWidth = 6;
    ctx.lineCap = 'butt';
    ctx.strokeStyle = '#ff3b5c';
    ctx.beginPath();
    ctx.arc(0, -2, 9, Math.PI, 0);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-9, -2); ctx.lineTo(-9, 8);
    ctx.moveTo(9, -2); ctx.lineTo(9, 8);
    ctx.stroke();
    ctx.strokeStyle = '#e8e8f0';
    ctx.beginPath();
    ctx.moveTo(-9, 5); ctx.lineTo(-9, 11);
    ctx.moveTo(9, 5); ctx.lineTo(9, 11);
    ctx.stroke();
    sparkle(ctx, 8, -10, 4, '#fff');
  } else if (kind === 'bomb') {
    drawGem(ctx, 12, { color: '#f4e9ff', light: '#ffffff', dark: '#b9a4d6', rainbow: true }, 'star');
  } else if (kind === 'clock') {
    ctx.beginPath();
    ctx.arc(0, 0, 11, 0, TAU);
    ctx.fillStyle = '#e6f7ff';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#3a8fd6';
    ctx.stroke();
    ctx.strokeStyle = '#1a3a6a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, -7);
    ctx.moveTo(0, 0); ctx.lineTo(5, 2);
    ctx.stroke();
  } else if (kind === 'chest' || kind === 'bigchest') {
    const s = kind === 'bigchest' ? 0.76 : 0.6;
    ctx.scale(s, s);
    paintChest(ctx);
  }
  c.logical = S;
  c.base = kind === 'coin' ? 16 : 24;
  itemCache.set(kind, c);
  return c;
}

// ------------------------------------------------------------------ 背景
const bgCache = new Map();
const DEFAULT_PAL = { bg: '#07070d', grid: '160,140,255', mark: '200,180,255', dust: '210,200,255' };
export function backgroundTile(pal = DEFAULT_PAL) {
  const key = pal.bg + pal.grid;
  let t = bgCache.get(key);
  if (t) return t;
  const S = 256;
  t = makeCanvas(S, S);
  const ctx = t.getContext('2d');
  ctx.fillStyle = pal.bg;
  ctx.fillRect(0, 0, S, S);
  // うすい グリッド
  ctx.strokeStyle = `rgba(${pal.grid},0.06)`;
  ctx.lineWidth = 1;
  for (let i = 0; i <= S; i += 64) {
    ctx.beginPath(); ctx.moveTo(i + 0.5, 0); ctx.lineTo(i + 0.5, S); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i + 0.5); ctx.lineTo(S, i + 0.5); ctx.stroke();
  }
  // 交点の しるし
  ctx.fillStyle = `rgba(${pal.mark},0.16)`;
  for (let x = 0; x < S; x += 64) for (let y = 0; y < S; y += 64) {
    ctx.beginPath();
    ctx.moveTo(x, y - 3); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 3); ctx.lineTo(x - 3, y);
    ctx.closePath();
    ctx.fill();
  }
  // ちり
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * S, y = rnd() * S, a = 0.05 + rnd() * 0.18;
    ctx.fillStyle = `rgba(${pal.dust},${a})`;
    ctx.fillRect(x, y, 1, 1);
  }
  bgCache.set(key, t);
  return t;
}

// 水晶柱
const pillarCache = new Map();
export function pillarSprite(r, v) {
  const key = r + ':' + v;
  let c = pillarCache.get(key);
  if (c) return c;
  const S = r * 4;
  c = makeCanvas(S * RES, S * RES);
  const ctx = c.getContext('2d');
  ctx.scale(RES, RES);
  ctx.translate(S / 2, S * 0.62);
  // 影
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(0, r * 0.15, r * 1.1, r * 0.45, 0, 0, TAU);
  ctx.fill();
  const cols = [
    { color: '#4fc8ff', light: '#e0fbff', dark: '#0f4a7a' },
    { color: '#8f7fff', light: '#ece8ff', dark: '#2a1f7a' },
    { color: '#5fffd0', light: '#e0fff4', dark: '#0f6a5a' },
    { color: '#9fd8ff', light: '#ffffff', dark: '#2a5a8a' },
  ];
  const cc = cols[v % 4];
  const parts = [[-0.55, -0.35, -0.45, 0.55], [0.55, -0.3, 0.4, 0.5], [0, -0.75, 0, 0.9], [0.25, -0.2, 0.2, 0.4]];
  for (const [x, y, rot, sz] of parts) {
    ctx.save(); ctx.translate(x * r, y * r); ctx.rotate(rot); drawGem(ctx, r * sz, cc, 'long'); ctx.restore();
  }
  c.logical = S;
  pillarCache.set(key, c);
  return c;
}

// 三日月／満月
// ペクトライトのイルカ（横向き、頭が +x）
let dolphinCache = null;
onRedChange(() => {
  dolphinCache = null;
  itemCache.delete('dew');
});
export function dolphinSprite() {
  if (dolphinCache) return dolphinCache;
  const S = 46;
  const c = makeCanvas(S * RES, S * RES);
  const ctx = reddenCtx(c.getContext('2d'));
  ctx.scale(RES, RES);
  ctx.translate(S / 2, S / 2);
  ctx.lineJoin = 'round';
  const fin = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0], pts[1]); ctx.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); ctx.quadraticCurveTo(pts[6], pts[7], pts[8], pts[9]); ctx.closePath(); };
  const body = () => {
    ctx.beginPath();
    ctx.moveTo(-15, -1);
    ctx.quadraticCurveTo(-4, -10, 8, -7);
    ctx.quadraticCurveTo(13, -6, 15, -3);
    ctx.lineTo(20.5, -1.4);
    ctx.quadraticCurveTo(21.5, 0, 20, 0.8);
    ctx.quadraticCurveTo(14, 4.5, 6, 5.2);
    ctx.quadraticCurveTo(-6, 6.2, -15, 1.2);
    ctx.closePath();
  };
  const parts = [
    [-2, -8, -1, -15, 4.5, -14, 1.5, -11, 3.5, -7.5],
    [-14, 0, -19, -4, -22.5, -7, -20, -1, -14, 1],
    [-14, 0, -19, 4, -22.5, 7, -20, 1, -14, 1],
    [3, 4, 0, 10.5, -3.5, 9.5, -1.5, 6, -1.5, 4],
  ];
  // 縁取り（暗い外縁と白い縁）
  for (const [col, lw] of [['#06243a', 4], ['#e8fbff', 1.6]]) {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    body(); ctx.stroke();
    for (const q of parts) { fin(q); ctx.stroke(); }
  }
  const grd = ctx.createLinearGradient(0, -9, 0, 6);
  grd.addColorStop(0, '#1e86c2');
  grd.addColorStop(0.5, '#5cc8ec');
  grd.addColorStop(0.75, '#bdeefc');
  grd.addColorStop(1, '#f2fdff');
  ctx.fillStyle = '#2a92c8';
  for (const q of parts) { fin(q); ctx.fill(); }
  ctx.fillStyle = grd;
  body(); ctx.fill();
  // ラリマーの白い筋
  ctx.strokeStyle = 'rgba(240,252,255,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-9, -4); ctx.lineTo(-3, -2); ctx.lineTo(2, -5);
  ctx.moveTo(-3, -2); ctx.lineTo(1, 1);
  ctx.moveTo(6, -6); ctx.lineTo(9, -3);
  ctx.stroke();
  ctx.fillStyle = '#04141f';
  ctx.beginPath();
  ctx.arc(12, -2.6, 1.2, 0, TAU);
  ctx.fill();
  c.logical = S;
  dolphinCache = c;
  return c;
}

