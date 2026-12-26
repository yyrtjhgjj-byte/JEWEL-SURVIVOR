// =====================================================================
//  ステージの風景（ステージ選択のカードの背景）。1 度だけ描いて dataURL を使い回す
// =====================================================================
import { iconBegin } from './render.js';
import { TAU } from './util.js';
import { paintGoldBox, paintTaru } from './gimmick-kit.js';
import { HEADS, ORDER, neckOf, onHead, tailLine, tailWid, EYE } from './draco-body.js';

const W = 360, H = 130, K = 2;
const cache = new Map();

// 決まった乱数（ステージごとに同じ絵になるように）
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const lin = (ctx, x0, y0, x1, y1, stops) => {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
};
const rad = (ctx, x, y, r, stops) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
};
function sky(ctx, top, bottom) {
  ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, top], [1, bottom]]);
  ctx.fillRect(0, 0, W, H);
}
function glow(ctx, x, y, r, col) {
  ctx.fillStyle = rad(ctx, x, y, r, [[0, col], [1, 'rgba(0,0,0,0)']]);
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
// 山並みの影（jag が大きいほどギザギザ）
function ridge(ctx, R, y0, amp, step, jag, fill) {
  ctx.beginPath();
  ctx.moveTo(0, H);
  let y = y0;
  for (let x = 0; x <= W + step; x += step) {
    y = Math.max(y0 - amp, Math.min(y0 + amp * 0.4, y + (R() - 0.5) * jag));
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function dots(ctx, R, n, col, rMax, yMax = H) {
  ctx.fillStyle = col;
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = 0.3 + R() * 0.7;
    ctx.beginPath();
    ctx.arc(R() * W, R() * yMax, 0.3 + R() * rMax, 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}
function spike(ctx, x, base, w, h, fill, edge) {
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.lineTo(x + w * 0.1, base - h);
  ctx.lineTo(x + w / 2, base);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.1, base - h);
    ctx.lineTo(x + w / 2, base);
    ctx.stroke();
  }
}
// 水墨の山（上が濃く、下へ霞む）
function inkMountain(ctx, x, base, w, h, col) {
  ctx.fillStyle = lin(ctx, 0, base - h, 0, base, [[0, col], [1, 'rgba(0,0,0,0)']]);
  ctx.beginPath();
  ctx.moveTo(x - w / 2, base);
  ctx.quadraticCurveTo(x - w * 0.22, base - h * 0.55, x - w * 0.06, base - h);
  ctx.quadraticCurveTo(x + w * 0.04, base - h * 1.04, x + w * 0.12, base - h * 0.86);
  ctx.quadraticCurveTo(x + w * 0.3, base - h * 0.4, x + w / 2, base);
  ctx.closePath();
  ctx.fill();
}

// 第5章の竜の巣：折れた柱・金貨・財宝の山
function nestPillars(ctx) {
  // 折れた柱
  for (const [x, w, h] of [[34, 15, 66], [70, 12, 40], [304, 14, 74]]) {
    ctx.fillStyle = lin(ctx, x - w / 2, 0, x + w / 2, 0, [[0, '#1c120b'], [0.4, '#5a3f28'], [1, '#150c07']]);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, 122);
    ctx.lineTo(x - w / 2, 122 - h);
    ctx.lineTo(x - w * 0.1, 122 - h - 6);
    ctx.lineTo(x + w * 0.15, 122 - h + 5);
    ctx.lineTo(x + w / 2, 122 - h - 2);
    ctx.lineTo(x + w / 2, 122);
    ctx.fill();
  }
}
function nestCoin(ctx, x, y, r) { ctx.fillStyle = '#5a3204'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.3, r, r * 0.55, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#f0ac28'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.55, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff0b4'; ctx.beginPath(); ctx.ellipse(x - r * 0.2, y - r * 0.12, r * 0.45, r * 0.18, 0, 0, TAU); ctx.fill(); }
function nestHoard(ctx, R) {
  // 財宝の山
  ctx.fillStyle = lin(ctx, 0, 108, 0, H, [[0, '#8a5410'], [1, '#2a1404']]);
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, 126);
  ctx.quadraticCurveTo(120, 112, 220, 112);
  ctx.quadraticCurveTo(290, 112, W, 124);
  ctx.lineTo(W, H);
  ctx.fill();
  for (let y = 114; y < H + 6; y += 5) for (let i = 0; i < 26; i++) { const x = R() * W, top = 112 + Math.abs(x - 225) * 0.06; if (y > top) nestCoin(ctx, x, y + R() * 3, 2.6 + (y - 110) * 0.06 + R()); }
  for (const [x, y, c] of [[150, 126, '#ff4a5f'], [208, 134, '#5fd0ff'], [246, 122, '#6fe08a']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 5, y); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.fillRect(x - 2, y - 3, 2, 2); }
}

const SCENES = {
  // 黒曜の荒野：赤紫の地平と、黒曜石の尖った岩
  wastes(ctx, R) {
    sky(ctx, '#0b0716', '#2b0f30');
    glow(ctx, 250, 92, 120, 'rgba(255,70,140,0.42)');
    dots(ctx, R, 30, '#d8c8ff', 0.9, 60);
    ridge(ctx, R, 84, 14, 10, 10, '#1a0f28');
    // 黒曜石の塊：割れた面の片側だけ紫に光る
    for (let i = 0; i < 7; i++) {
      const x = 140 + i * 34 + R() * 12, h = 26 + R() * 50, w = 22 + R() * 22, tip = x + (R() - 0.3) * w * 0.5;
      const base = H - 4;
      ctx.fillStyle = '#08060e';
      ctx.beginPath();
      ctx.moveTo(x - w / 2, base);
      ctx.lineTo(x - w * 0.36, base - h * 0.55);
      ctx.lineTo(tip, base - h);
      ctx.lineTo(x + w * 0.42, base - h * 0.4);
      ctx.lineTo(x + w / 2, base);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = lin(ctx, tip, base - h, x + w / 2, base, [[0, 'rgba(190,120,255,0.55)'], [1, 'rgba(60,20,90,0.2)']]);
      ctx.beginPath();
      ctx.moveTo(tip, base - h);
      ctx.lineTo(x + w * 0.42, base - h * 0.4);
      ctx.lineTo(x + w / 2, base);
      ctx.lineTo(x + w * 0.08, base);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(225,180,255,0.8)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(tip, base - h);
      ctx.lineTo(x + w * 0.42, base - h * 0.4);
      ctx.stroke();
    }
    ctx.fillStyle = '#06040a';
    ctx.fillRect(0, 118, W, 12);
    for (let i = 0; i < 6; i++) glow(ctx, 160 + R() * 200, 112 + R() * 12, 6, 'rgba(190,110,255,0.8)');
  },
  // 水晶洞窟：天井のつららと、光る水晶柱
  cavern(ctx, R) {
    sky(ctx, '#03080f', '#0a1e30');
    glow(ctx, 270, 80, 110, 'rgba(60,180,255,0.3)');
    ctx.fillStyle = '#02060b';
    for (let x = 0; x < W; x += 14) spike(ctx, x, 0, 16, -(8 + R() * 26), '#02060b');
    for (let i = 0; i < 8; i++) {
      const x = 150 + i * 28 + R() * 14, h = 30 + R() * 64, w = 9 + R() * 8;
      ctx.save();
      ctx.shadowColor = '#5fd8ff';
      ctx.shadowBlur = 12;
      ctx.fillStyle = lin(ctx, x - w, 0, x + w, 0, [[0, 'rgba(70,170,230,0.85)'], [0.5, 'rgba(210,250,255,0.95)'], [1, 'rgba(40,120,200,0.85)']]);
      ctx.beginPath();
      ctx.moveTo(x - w / 2, H);
      ctx.lineTo(x - w / 2, H - h);
      ctx.lineTo(x, H - h - w * 0.9);
      ctx.lineTo(x + w / 2, H - h);
      ctx.lineTo(x + w / 2, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = lin(ctx, 0, 116, 0, H, [[0, 'rgba(10,40,60,0.9)'], [1, '#020810']]);
    ctx.fillRect(0, 116, W, 14);
    dots(ctx, R, 24, '#bff0ff', 0.8);
  },
  // 灼熱鉱脈：溶岩の川と火の粉
  magma(ctx, R) {
    sky(ctx, '#140504', '#3a0e05');
    glow(ctx, 260, 120, 140, 'rgba(255,110,30,0.45)');
    ridge(ctx, R, 70, 22, 12, 16, '#1c0806');
    ridge(ctx, R, 92, 12, 9, 10, '#100403');
    ctx.fillStyle = lin(ctx, 0, 104, 0, H, [[0, '#ffd27a'], [0.4, '#ff7a22'], [1, '#a82208']]);
    ctx.beginPath();
    ctx.moveTo(0, 112);
    for (let x = 0; x <= W; x += 12) ctx.lineTo(x, 108 + Math.sin(x * 0.05) * 3 + R() * 2);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.fill();
    dots(ctx, R, 40, '#ffb35a', 1.2, 100);
  },
  // 凍晶氷原：オーロラと雪原、氷の棘
  tundra(ctx, R) {
    sky(ctx, '#0a1424', '#28405a');
    ctx.fillStyle = lin(ctx, 0, 10, 0, 60, [[0, 'rgba(120,255,200,0)'], [0.5, 'rgba(120,255,200,0.28)'], [1, 'rgba(120,200,255,0)']]);
    ctx.beginPath();
    ctx.moveTo(0, 30);
    for (let x = 0; x <= W; x += 20) ctx.lineTo(x, 26 + Math.sin(x * 0.03) * 12);
    for (let x = W; x >= 0; x -= 20) ctx.lineTo(x, 56 + Math.sin(x * 0.03 + 1) * 10);
    ctx.fill();
    ridge(ctx, R, 88, 12, 18, 10, '#3e5a74');
    ridge(ctx, R, 104, 8, 16, 8, lin(ctx, 0, 96, 0, H, [[0, '#8fb0c8'], [1, '#2a3e52']]));
    for (let i = 0; i < 7; i++) spike(ctx, 160 + R() * 200, H - 4, 8 + R() * 10, 16 + R() * 34, 'rgba(190,235,255,0.9)', '#ffffff');
    dots(ctx, R, 60, '#ffffff', 1.1);
  },
  // 虚空聖堂：尖塔のアーチと、紫の裂け目
  void(ctx, R) {
    sky(ctx, '#020104', '#0a0412');
    glow(ctx, 250, 64, 70, 'rgba(200,80,255,0.45)');
    ctx.save();
    ctx.shadowColor = '#e05cff';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = '#f0b8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    let y = 18;
    ctx.moveTo(250, y);
    while (y < 112) { y += 8; ctx.lineTo(250 + (R() - 0.5) * 12, y); }
    ctx.stroke();
    ctx.restore();
    for (let i = 0; i < 5; i++) {
      const x = 120 + i * 58, w = 34, h = 96;
      ctx.strokeStyle = 'rgba(160,90,220,0.55)';
      ctx.fillStyle = '#05030a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, H);
      ctx.lineTo(x - w / 2, H - h * 0.55);
      ctx.quadraticCurveTo(x - w / 2, H - h, x, H - h - 6);
      ctx.quadraticCurveTo(x + w / 2, H - h, x + w / 2, H - h * 0.55);
      ctx.lineTo(x + w / 2, H);
      ctx.lineTo(x + w / 2 - 6, H);
      ctx.lineTo(x + w / 2 - 6, H - h * 0.55);
      ctx.quadraticCurveTo(x + w / 2 - 6, H - h + 10, x, H - h + 4);
      ctx.quadraticCurveTo(x - w / 2 + 6, H - h + 10, x - w / 2 + 6, H - h * 0.55);
      ctx.lineTo(x - w / 2 + 6, H);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    dots(ctx, R, 30, '#d9a8ff', 0.9);
  },
  // 深海：差し込む光の筋、海藻、泡
  deep(ctx, R) {
    sky(ctx, '#03203a', '#000308');
    for (let i = 0; i < 5; i++) {
      const x = 170 + i * 40 + R() * 20;
      ctx.fillStyle = lin(ctx, 0, 0, 0, H, [[0, 'rgba(160,220,255,0.22)'], [1, 'rgba(160,220,255,0)']]);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 14, 0);
      ctx.lineTo(x + 50, H);
      ctx.lineTo(x + 20, H);
      ctx.fill();
    }
    ctx.strokeStyle = '#04140f';
    ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const x = 130 + R() * 230, h = 30 + R() * 60;
      ctx.lineWidth = 3 + R() * 3;
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.bezierCurveTo(x - 10, H - h * 0.3, x + 10, H - h * 0.7, x - 4, H - h);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(190,235,255,0.7)';
    ctx.lineWidth = 0.8;
    for (let i = 0; i < 18; i++) {
      ctx.beginPath();
      ctx.arc(150 + R() * 210, R() * H, 1 + R() * 3, 0, TAU);
      ctx.stroke();
    }
  },
  // ルルイエ：傾いた巨石の都と緑の月
  rlyeh(ctx, R) {
    sky(ctx, '#020a07', '#0a2a1c');
    glow(ctx, 290, 34, 40, 'rgba(120,255,170,0.5)');
    ctx.fillStyle = '#c9ffd8';
    ctx.beginPath();
    ctx.arc(290, 34, 12, 0, TAU);
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const x = 130 + i * 26 + R() * 10, w = 12 + R() * 14, h = 30 + R() * 40, sk = (R() - 0.5) * 18;
      ctx.fillStyle = 'rgba(20,70,50,0.5)';
      ctx.beginPath();
      ctx.moveTo(x, H - 10);
      ctx.lineTo(x + sk, H - 10 - h);
      ctx.lineTo(x + w + sk * 0.4, H - 10 - h - R() * 10);
      ctx.lineTo(x + w, H - 10);
      ctx.fill();
    }
    for (let i = 0; i < 8; i++) {
      const x = 140 + i * 28 + R() * 10, w = 16 + R() * 18, h = 40 + R() * 60, sk = (R() - 0.5) * 22;
      ctx.fillStyle = lin(ctx, x, H - h, x + w, H, [[0, '#0d3324'], [1, '#020a06']]);
      ctx.strokeStyle = 'rgba(80,230,150,0.55)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(x + sk, H - h);
      ctx.lineTo(x + w + sk * 0.4, H - h - R() * 14);
      ctx.lineTo(x + w, H);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(20,80,60,0.55)';
    ctx.fillRect(0, 112, W, 18);
  },
  // ハリ湖：月と湖面の光、岸辺のお茶会
  lake(ctx, R) {
    sky(ctx, '#0b1018', '#202a3a');
    glow(ctx, 250, 34, 50, 'rgba(220,230,255,0.4)');
    ctx.fillStyle = '#eef2ff';
    ctx.beginPath();
    ctx.arc(250, 34, 13, 0, TAU);
    ctx.fill();
    ridge(ctx, R, 74, 6, 12, 6, '#0d121c');
    ctx.fillStyle = lin(ctx, 0, 76, 0, H, [[0, '#1a2436'], [1, '#070a10']]);
    ctx.fillRect(0, 76, W, H - 76);
    ctx.fillStyle = 'rgba(230,236,255,0.5)';
    for (let i = 0; i < 9; i++) ctx.fillRect(244 - i * 1.5 + R() * 4, 80 + i * 5, 12 + i * 3, 1.4);
    ctx.fillStyle = 'rgba(200,210,240,0.12)';
    for (let i = 0; i < 3; i++) ctx.fillRect(0, 70 + i * 9, W, 4);
    // 岸のテーブルとティーポット
    ctx.fillStyle = '#05070b';
    ctx.fillRect(150, 108, 46, 3);
    ctx.fillRect(156, 111, 3, 14);
    ctx.fillRect(187, 111, 3, 14);
    ctx.beginPath();
    ctx.ellipse(170, 103, 7, 5, 0, 0, TAU);
    ctx.fill();
    ctx.fillRect(176, 101, 6, 2);
    ctx.fillRect(184, 104, 6, 4);
  },
  // カルコサ：二つの太陽と黒い星、尖塔の都
  carcosa(ctx, R) {
    sky(ctx, '#1a1206', '#5a3a0c');
    glow(ctx, 240, 82, 90, 'rgba(255,200,80,0.5)');
    for (const [x, r] of [[226, 14], [262, 9]]) {
      ctx.fillStyle = '#ffe9a0';
      ctx.beginPath();
      ctx.arc(x, 84, r, 0, TAU);
      ctx.fill();
    }
    for (let i = 0; i < 14; i++) {
      const x = 140 + R() * 220, y = 8 + R() * 40;
      glow(ctx, x, y, 5, 'rgba(255,220,120,0.5)');
      ctx.fillStyle = '#000';
      ctx.beginPath();
      ctx.arc(x, y, 1.6, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#0d0904';
    for (let i = 0; i < 10; i++) {
      const x = 130 + i * 24 + R() * 8, h = 22 + R() * 40;
      ctx.fillRect(x, H - h, 9, h);
      ctx.beginPath();
      ctx.moveTo(x - 2, H - h);
      ctx.lineTo(x + 4.5, H - h - 12 - R() * 10);
      ctx.lineTo(x + 11, H - h);
      ctx.fill();
    }
    ctx.fillRect(0, 118, W, 12);
  },
  // 宇宙の旅：星の海、環のある惑星、黒い石板
  space(ctx, R) {
    sky(ctx, '#020208', '#0a0a1c');
    dots(ctx, R, 120, '#ffffff', 0.9);
    glow(ctx, 300, 40, 60, 'rgba(130,150,255,0.35)');
    ctx.fillStyle = lin(ctx, 280, 20, 320, 60, [[0, '#a9b8ff'], [1, '#2a2f6a']]);
    ctx.beginPath();
    ctx.arc(300, 40, 18, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(210,220,255,0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(300, 40, 32, 7, -0.3, 0, TAU);
    ctx.stroke();
    ctx.fillStyle = '#000';
    ctx.strokeStyle = 'rgba(160,170,255,0.6)';
    ctx.lineWidth = 1;
    ctx.fillRect(196, 50, 18, 76);
    ctx.strokeRect(196, 50, 18, 76);
    ctx.fillStyle = '#05050a';
    ctx.fillRect(0, 124, W, 6);
  },
  // アザトース：渦巻く混沌と泡
  azathoth(ctx, R) {
    sky(ctx, '#05020a', '#120624');
    glow(ctx, 260, 64, 110, 'rgba(180,70,255,0.45)');
    glow(ctx, 220, 50, 60, 'rgba(255,90,200,0.35)');
    glow(ctx, 300, 90, 70, 'rgba(80,140,255,0.35)');
    ctx.strokeStyle = 'rgba(230,180,255,0.5)';
    ctx.lineWidth = 1.2;
    for (let k = 0; k < 4; k++) {
      ctx.beginPath();
      for (let t = 0; t < 26; t += 0.2) {
        const r = 4 + t * 3.2, a = t * 0.55 + k * (TAU / 4);
        const x = 260 + Math.cos(a) * r, y = 64 + Math.sin(a) * r * 0.6;
        t ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const x = 150 + R() * 210, y = 10 + R() * 110, r = 4 + R() * 9;
      ctx.fillStyle = rad(ctx, x - r * 0.3, y - r * 0.3, r, [[0, 'rgba(255,255,255,0.8)'], [0.4, 'rgba(200,140,255,0.35)'], [1, 'rgba(120,60,220,0.15)']]);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
  },
  // 窮奇（北・玄）：水墨の山と吹きすさぶ風
  yushu(ctx, R) {
    sky(ctx, '#0a0f1a', '#1c2636');
    ctx.fillStyle = '#d8e0f0';
    ctx.beginPath();
    ctx.arc(300, 30, 11, 0, TAU);
    ctx.fill();
    ctx.fillStyle = '#1c2636';
    ctx.beginPath();
    ctx.arc(305, 27, 10, 0, TAU);
    ctx.fill();
    inkMountain(ctx, 200, 120, 140, 78, 'rgba(120,150,200,0.55)');
    inkMountain(ctx, 300, 125, 150, 92, 'rgba(70,95,140,0.75)');
    inkMountain(ctx, 250, 130, 120, 54, 'rgba(10,14,24,0.95)');
    ctx.strokeStyle = 'rgba(220,235,255,0.5)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      const y = 30 + R() * 70, x = 130 + R() * 120;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + 40, y - 10, x + 80, y + 10, x + 110, y - 4);
      ctx.stroke();
    }
  },
  // 檮杌（東・青）：青い山と逆巻く濁流
  uzan(ctx, R) {
    sky(ctx, '#06100f', '#123028');
    inkMountain(ctx, 230, 110, 150, 84, 'rgba(70,170,150,0.5)');
    inkMountain(ctx, 320, 112, 120, 66, 'rgba(40,110,100,0.7)');
    for (let row = 0; row < 3; row++) {
      const y0 = 96 + row * 11;
      ctx.fillStyle = ['#1f6a5e', '#14483f', '#0a2a25'][row];
      ctx.beginPath();
      ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 6) ctx.lineTo(x, y0 + Math.sin(x * 0.06 + row) * 4);
      ctx.lineTo(W, H);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(220,255,245,0.75)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) {
      const x = 140 + i * 38 + R() * 10, y = 96 + R() * 8;
      ctx.beginPath();
      ctx.arc(x, y, 6, Math.PI, Math.PI * 2.3);
      ctx.stroke();
    }
  },
  // 饕餮（西・白）：三危山と青銅の鼎
  sanki(ctx, R) {
    sky(ctx, '#151410', '#3a362a');
    glow(ctx, 250, 70, 100, 'rgba(240,225,180,0.25)');
    inkMountain(ctx, 200, 112, 90, 60, 'rgba(200,190,160,0.45)');
    inkMountain(ctx, 255, 112, 110, 84, 'rgba(170,160,130,0.55)');
    inkMountain(ctx, 315, 112, 90, 56, 'rgba(200,190,160,0.45)');
    ctx.fillStyle = '#0e0c08';
    ctx.fillRect(0, 112, W, 18);
    // 鼎
    const x = 255, y = 112;
    ctx.fillStyle = lin(ctx, x - 16, 0, x + 16, 0, [[0, '#4a3a1c'], [0.5, '#b8955a'], [1, '#3a2c14']]);
    ctx.beginPath();
    ctx.moveTo(x - 15, y - 22);
    ctx.lineTo(x + 15, y - 22);
    ctx.quadraticCurveTo(x + 16, y - 6, x, y - 5);
    ctx.quadraticCurveTo(x - 16, y - 6, x - 15, y - 22);
    ctx.fill();
    ctx.fillRect(x - 12, y - 6, 3, 8);
    ctx.fillRect(x + 9, y - 6, 3, 8);
    ctx.fillRect(x - 1.5, y - 5, 3, 7);
    ctx.fillRect(x - 13, y - 28, 3, 7);
    ctx.fillRect(x + 10, y - 28, 3, 7);
    dots(ctx, R, 20, '#f0e8d0', 0.7, 90);
  },
  // 渾沌（中央・黄）：黄土の大地と舞の輪
  chuou(ctx, R) {
    sky(ctx, '#1a1006', '#4a2c0a');
    glow(ctx, 250, 70, 120, 'rgba(255,170,60,0.4)');
    ctx.fillStyle = '#ffd890';
    ctx.beginPath();
    ctx.arc(250, 62, 16, 0, TAU);
    ctx.fill();
    ctx.fillStyle = lin(ctx, 0, 84, 0, H, [[0, '#5a3610'], [1, '#1c1004']]);
    ctx.fillRect(0, 84, W, H - 84);
    ctx.strokeStyle = 'rgba(255,215,140,0.6)';
    for (let i = 1; i <= 4; i++) {
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(250, 108, i * 26, i * 6, 0, 0, TAU);
      ctx.stroke();
    }
    dots(ctx, R, 30, '#ffe0a0', 0.9);
  },
  // ---------------------------------------------------------------- 第4章（錬金術）
  // 焼成：灰の空と、火を噴く炉（アタノール）
  calcinatio(ctx, R) {
    sky(ctx, '#140806', '#3a160c');
    glow(ctx, 255, 92, 120, 'rgba(255,110,40,0.45)');
    ridge(ctx, R, 104, 10, 12, 8, '#1a0c08');
    // 炉の塔
    const x = 255, base = 118;
    ctx.fillStyle = lin(ctx, x - 26, 0, x + 26, 0, [[0, '#2a1810'], [0.5, '#5a3424'], [1, '#22140c']]);
    ctx.beginPath();
    ctx.moveTo(x - 28, base);
    ctx.lineTo(x - 22, base - 52);
    ctx.quadraticCurveTo(x, base - 74, x + 22, base - 52);
    ctx.lineTo(x + 28, base);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,100,70,0.5)';
    ctx.lineWidth = 0.8;
    for (let y = base - 8; y > base - 56; y -= 9) {
      ctx.beginPath();
      ctx.moveTo(x - 26, y);
      ctx.lineTo(x + 26, y);
      ctx.stroke();
    }
    ctx.fillStyle = '#0c0402';
    ctx.beginPath();
    ctx.arc(x, base - 14, 11, Math.PI, 0);
    ctx.lineTo(x + 11, base);
    ctx.lineTo(x - 11, base);
    ctx.fill();
    glow(ctx, x, base - 10, 26, 'rgba(255,200,80,0.9)');
    // 煙突の炎
    ctx.fillStyle = '#ff8a3d';
    ctx.beginPath();
    ctx.moveTo(x - 8, base - 66);
    ctx.quadraticCurveTo(x - 6, base - 90, x + 2, base - 104);
    ctx.quadraticCurveTo(x + 6, base - 86, x + 8, base - 66);
    ctx.fill();
    glow(ctx, x, base - 78, 30, 'rgba(255,140,60,0.5)');
    ctx.fillStyle = '#0a0503';
    ctx.fillRect(0, base, W, H - base);
    dots(ctx, R, 40, '#ffb070', 0.9, 110);
  },
  // 溶解：上の空がそのまま湖に映る（下なるものは上なるもののごとし）
  solutio(ctx, R) {
    const hy = 72;
    sky(ctx, '#050c16', '#0a1e30');
    glow(ctx, 250, 40, 80, 'rgba(120,200,255,0.35)');
    ctx.fillStyle = '#e8f6ff';
    ctx.beginPath();
    ctx.arc(250, 38, 12, 0, TAU);
    ctx.fill();
    dots(ctx, R, 24, '#d8f0ff', 0.8, hy - 6);
    // 水面より下は、空を上下にひっくり返した映り込み
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, hy, W, H - hy);
    ctx.clip();
    ctx.fillStyle = lin(ctx, 0, hy, 0, H, [[0, '#0a1e30'], [1, '#04101c']]);
    ctx.fillRect(0, hy, W, H - hy);
    glow(ctx, 250, hy * 2 - 40, 70, 'rgba(120,200,255,0.25)');
    ctx.fillStyle = 'rgba(232,246,255,0.75)';
    ctx.beginPath();
    ctx.ellipse(250, hy * 2 - 38, 12, 11, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,240,255,0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      const y = hy + 6 + i * 6, x = 180 + R() * 60, w = 30 + R() * 80;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + w, y);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(180,230,255,0.6)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.lineTo(W, hy);
    ctx.stroke();
  },
  // 分離：上は白く軽いもの（昇る鷲）、下は重い大地。境に光の筋
  separatio(ctx, R) {
    sky(ctx, '#1a1a24', '#3a3a4a');
    glow(ctx, 250, 30, 110, 'rgba(240,240,255,0.3)');
    // 白い鷲の影
    ctx.fillStyle = 'rgba(245,248,255,0.9)';
    const ex = 255, ey = 34;
    ctx.beginPath();
    ctx.moveTo(ex, ey + 6);
    ctx.quadraticCurveTo(ex - 18, ey - 10, ex - 40, ey - 4);
    ctx.quadraticCurveTo(ex - 20, ey + 2, ex - 6, ey + 10);
    ctx.lineTo(ex, ey + 18);
    ctx.lineTo(ex + 6, ey + 10);
    ctx.quadraticCurveTo(ex + 20, ey + 2, ex + 40, ey - 4);
    ctx.quadraticCurveTo(ex + 18, ey - 10, ex, ey + 6);
    ctx.fill();
    dots(ctx, R, 20, '#ffffff', 0.7, 70);
    // 境の光
    ctx.fillStyle = lin(ctx, 0, 78, 0, 90, [[0, 'rgba(255,255,255,0)'], [0.5, 'rgba(235,240,255,0.7)'], [1, 'rgba(255,255,255,0)']]);
    ctx.fillRect(0, 78, W, 12);
    // 重い大地と岩
    ctx.fillStyle = lin(ctx, 0, 88, 0, H, [[0, '#2a2620'], [1, '#0c0a08']]);
    ctx.fillRect(0, 88, W, H - 88);
    for (let i = 0; i < 6; i++) {
      const x = 150 + i * 36 + R() * 14, w = 18 + R() * 16, h = 8 + R() * 10;
      ctx.fillStyle = '#16120e';
      ctx.beginPath();
      ctx.ellipse(x, 104 + R() * 10, w, h, 0, 0, TAU);
      ctx.fill();
    }
  },
  // 結合：太陽と月が寄り添い、光が結ばれる
  coniunctio(ctx, R) {
    sky(ctx, '#0e0b06', '#2c2410');
    glow(ctx, 250, 56, 110, 'rgba(255,220,140,0.35)');
    dots(ctx, R, 26, '#fff2c0', 0.8, 90);
    // 太陽
    ctx.fillStyle = '#ffd23d';
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU;
      ctx.beginPath();
      ctx.moveTo(228 + Math.cos(a - 0.12) * 18, 56 + Math.sin(a - 0.12) * 18);
      ctx.lineTo(228 + Math.cos(a) * 30, 56 + Math.sin(a) * 30);
      ctx.lineTo(228 + Math.cos(a + 0.12) * 18, 56 + Math.sin(a + 0.12) * 18);
      ctx.fill();
    }
    ctx.fillStyle = rad(ctx, 224, 52, 20, [[0, '#fff6c0'], [1, '#ffb03d']]);
    ctx.beginPath();
    ctx.arc(228, 56, 19, 0, TAU);
    ctx.fill();
    // 月（太陽に重なる）
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(266, 56, 19, Math.PI * 0.35, Math.PI * 1.65);
    ctx.arc(276, 56, 15, Math.PI * 1.55, Math.PI * 0.45, true);
    ctx.closePath();
    ctx.fill();
    glow(ctx, 248, 56, 30, 'rgba(255,255,255,0.45)');
    ctx.fillStyle = lin(ctx, 0, 100, 0, H, [[0, '#2a2210'], [1, '#0a0804']]);
    ctx.fillRect(0, 100, W, H - 100);
    ctx.strokeStyle = 'rgba(255,230,160,0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(248, 112, 70, 7, 0, 0, TAU);
    ctx.stroke();
  },
  // 発酵：緑の霧の沼と、地平に広がる孔雀の尾の虹
  fermentatio(ctx, R) {
    sky(ctx, '#06100a', '#12301e');
    const cols = ['#ff5f7a', '#ffb03d', '#ffe85f', '#7fff8a', '#5fd0ff', '#9a7fff'];
    ctx.lineWidth = 5;
    cols.forEach((c, i) => {
      ctx.strokeStyle = c;
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(250, 110, 92 - i * 7, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();
    });
    ctx.globalAlpha = 1;
    // 目玉模様
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.12 + (i / 6) * 0.76);
      const x = 250 + Math.cos(a) * 100, y = 110 + Math.sin(a) * 100;
      ctx.fillStyle = '#e8c040';
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#2f6aa8';
      ctx.beginPath();
      ctx.arc(x, y, 3.5, 0, TAU);
      ctx.fill();
    }
    ctx.fillStyle = lin(ctx, 0, 96, 0, H, [[0, 'rgba(30,80,50,0.9)'], [1, '#04100a']]);
    ctx.fillRect(0, 96, W, H - 96);
    ctx.strokeStyle = 'rgba(180,255,210,0.6)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.arc(140 + R() * 200, 100 + R() * 26, 1.5 + R() * 3, 0, TAU);
      ctx.stroke();
    }
    glow(ctx, 250, 100, 120, 'rgba(120,255,170,0.18)');
  },
  // 蒸留：ガラスの蒸留器から昇る湯気と、降る雫
  distillatio(ctx, R) {
    sky(ctx, '#0a0e12', '#1e2a34');
    glow(ctx, 250, 40, 100, 'rgba(200,235,255,0.3)');
    // 雲
    ctx.fillStyle = 'rgba(220,235,245,0.35)';
    for (const [x, y, w] of [[220, 26, 40], [260, 22, 46], [300, 28, 34]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, w, 10, 0, 0, TAU);
      ctx.fill();
    }
    // 雫
    ctx.fillStyle = 'rgba(210,240,255,0.85)';
    for (let i = 0; i < 10; i++) {
      const x = 180 + R() * 150, y = 38 + R() * 40;
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.quadraticCurveTo(x + 2.5, y, x, y + 2.5);
      ctx.quadraticCurveTo(x - 2.5, y, x, y - 4);
      ctx.fill();
    }
    // 蒸留器（ガラスの球と首）
    const x = 250, y = 106;
    ctx.strokeStyle = 'rgba(220,245,255,0.9)';
    ctx.lineWidth = 1.5;
    ctx.fillStyle = 'rgba(160,220,255,0.18)';
    ctx.beginPath();
    ctx.arc(x, y, 18, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 4, y - 17);
    ctx.lineTo(x - 4, y - 32);
    ctx.quadraticCurveTo(x + 10, y - 44, x + 36, y - 30);
    ctx.moveTo(x + 4, y - 17);
    ctx.lineTo(x + 4, y - 29);
    ctx.quadraticCurveTo(x + 14, y - 36, x + 36, y - 24);
    ctx.stroke();
    ctx.fillStyle = 'rgba(120,200,255,0.55)';
    ctx.beginPath();
    ctx.arc(x, y, 16, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.fill();
    ctx.strokeStyle = 'rgba(235,248,255,0.5)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(x - 6 + i * 6, y - 36);
      ctx.bezierCurveTo(x - 12 + i * 6, y - 52, x + i * 6, y - 60, x - 6 + i * 6, y - 74);
      ctx.stroke();
    }
    ctx.fillStyle = '#0a0e12';
    ctx.fillRect(0, 124, W, 6);
  },
  // 凝固：紅の空に浮かぶ賢者の石と、それを囲む己の尾を噛む蛇
  coagulatio(ctx, R) {
    sky(ctx, '#140406', '#3a0c14');
    glow(ctx, 250, 62, 110, 'rgba(255,60,80,0.45)');
    dots(ctx, R, 30, '#ffd27a', 0.9, 120);
    // 輪になった蛇
    ctx.strokeStyle = '#3a8a4a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(250, 62, 40, 0.35, TAU - 0.1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,215,120,0.8)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 4]);
    ctx.beginPath();
    ctx.arc(250, 62, 40, 0.35, TAU - 0.1);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#4a9a5a';
    ctx.beginPath();
    ctx.ellipse(250 + Math.cos(0.2) * 40, 62 + Math.sin(0.2) * 40, 8, 6, 0.2 + Math.PI / 2, 0, TAU);
    ctx.fill();
    // 賢者の石（赤い宝石）
    const sx = 250, sy = 62;
    ctx.fillStyle = lin(ctx, sx - 16, sy - 18, sx + 16, sy + 18, [[0, '#ffb0c0'], [0.5, '#d82a4a'], [1, '#5a0a1a']]);
    ctx.beginPath();
    ctx.moveTo(sx, sy - 22);
    ctx.lineTo(sx + 16, sy - 6);
    ctx.lineTo(sx + 10, sy + 18);
    ctx.lineTo(sx - 10, sy + 18);
    ctx.lineTo(sx - 16, sy - 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,230,0.8)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 22);
    ctx.lineTo(sx, sy + 18);
    ctx.moveTo(sx - 16, sy - 6);
    ctx.lineTo(sx + 16, sy - 6);
    ctx.stroke();
    glow(ctx, sx, sy, 34, 'rgba(255,120,140,0.5)');
    ctx.fillStyle = lin(ctx, 0, 112, 0, H, [[0, '#2a0a0e'], [1, '#0a0204']]);
    ctx.fillRect(0, 112, W, H - 112);
  },
  // お通しの竜：財宝の山に居座る竜の影
  otoshi(ctx, R) {
    sky(ctx, '#0c0603', '#4a2208');
    glow(ctx, 226, 78, 120, 'rgba(255,140,40,0.5)');
    dots(ctx, R, 26, '#ffcf7a', 1, 110);
    nestPillars(ctx);
    // 竜の影（img/bosses/gehenna.webp の輪郭。1 辺 200 の座標）
    const D = [55,6,57,6,62,11,68,20,70,17,72,17,73,31,78,38,80,37,79,36,80,34,82,35,84,43,87,45,87,47,84,50,85,51,89,51,92,49,94,47,94,43,96,42,97,46,100,47,100,49,93,58,97,59,102,54,104,54,102,60,99,63,101,66,107,65,111,62,114,63,109,69,109,72,105,76,106,83,102,85,110,92,115,90,114,85,116,85,120,91,122,90,127,81,131,79,136,73,133,46,134,33,131,30,130,26,137,29,148,13,156,6,159,6,162,11,169,16,179,18,189,17,193,20,192,21,189,20,185,25,184,35,187,40,193,46,197,48,197,51,192,53,187,58,187,67,192,77,195,80,197,86,196,87,192,82,183,81,180,82,176,86,175,89,175,100,177,108,178,109,180,108,183,113,185,112,189,116,191,122,192,133,188,138,184,140,186,146,185,147,186,157,182,162,176,162,170,159,159,150,157,150,155,147,152,148,153,152,150,161,148,163,149,166,141,176,135,179,133,175,128,178,128,175,125,174,110,189,105,189,102,193,99,187,96,190,93,190,94,186,93,184,90,187,88,187,84,182,87,175,90,174,95,168,103,165,101,162,98,161,98,157,108,149,108,145,104,141,99,142,91,139,88,140,81,152,79,165,75,171,65,174,63,176,58,176,56,178,51,176,48,173,48,169,50,165,60,158,63,158,65,154,65,148,67,146,67,141,69,139,70,133,70,130,66,121,66,112,71,106,70,103,72,99,69,97,50,98,37,104,30,110,29,108,32,103,33,96,31,87,27,86,22,93,21,92,19,93,16,86,13,89,12,88,11,85,14,82,13,81,6,84,6,82,12,75,18,64,18,58,16,54,11,50,6,49,3,51,2,49,5,46,19,39,24,34,26,30,26,24,23,20,20,20,22,17,27,18,44,17,49,15,55,9,54,7];
    ctx.save();
    ctx.translate(146, -6);
    ctx.scale(0.68, 0.68);
    ctx.beginPath();
    for (let i = 0; i < D.length; i += 2) ctx.lineTo(D[i], D[i + 1]);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(255,176,90,0.8)';
    ctx.stroke();
    ctx.fillStyle = lin(ctx, 0, 0, 0, 190, [[0, '#170803'], [1, '#050201']]);
    ctx.fill();
    ctx.restore();
    glow(ctx, 177, 37, 13, 'rgba(255,205,80,0.95)');
    ctx.fillStyle = '#fff4b8';
    ctx.beginPath();
    ctx.ellipse(177.5, 37, 3.2, 1.5, -0.25, 0, TAU);
    ctx.fill();
    nestHoard(ctx, R);
  },
  // 川の竜：炎・氷・雷の三つの流れと、その奥の三つ首の影
  puchai(ctx, R) {
    sky(ctx, '#05061a', '#20265e');
    glow(ctx, 232, 58, 120, 'rgba(120,130,255,0.5)');
    dots(ctx, R, 34, '#dfe4ff', 1, 90);
    // 針葉樹の岸
    ctx.fillStyle = '#070a1c';
    for (let i = 0; i < 26; i++) { const x = i * 15 - 6 + R() * 8, h = 20 + R() * 26, y = 98; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + 7, y); ctx.lineTo(x - 7, y); ctx.closePath(); ctx.fill(); }
    ctx.fillRect(0, 94, W, H - 94);
    // 竜の影（img/bosses/zmey_0.webp の輪郭。1 辺 200 の座標）
    const D = [37,1,41,4,49,19,52,27,55,46,58,50,62,51,65,49,66,50,66,53,62,58,62,61,67,75,71,77,71,80,86,93,91,88,91,85,95,81,95,78,98,75,97,58,95,56,89,65,86,67,82,67,80,65,81,61,76,59,71,52,71,49,76,44,79,43,86,35,95,33,101,26,103,26,102,30,103,31,108,31,112,25,115,24,113,33,104,38,105,39,111,38,109,45,114,51,115,57,117,59,119,75,116,90,117,92,130,79,134,77,130,71,136,70,134,68,129,67,124,62,121,55,123,54,133,63,135,62,131,56,132,54,134,54,139,59,140,58,146,44,148,29,151,21,156,11,163,2,165,3,164,9,166,13,172,19,178,21,188,20,194,21,194,23,191,23,188,27,186,38,189,45,195,51,199,53,199,56,196,55,190,61,188,65,189,76,197,92,196,93,192,89,186,89,184,91,187,95,184,94,180,95,179,110,182,122,181,123,172,114,159,109,140,110,133,114,135,120,138,128,137,140,140,141,143,147,145,149,148,149,149,152,154,152,154,154,158,155,159,158,164,159,165,155,162,141,161,140,151,140,151,138,156,132,158,127,159,114,162,113,168,128,176,137,176,139,173,140,174,141,173,144,175,146,175,149,177,150,176,154,180,157,178,160,178,168,176,175,172,180,168,182,159,181,148,175,147,178,150,186,149,189,145,186,143,190,137,187,135,191,134,190,132,191,132,194,129,194,129,192,125,189,122,195,117,189,112,194,110,194,109,189,102,193,101,187,104,174,95,171,88,165,79,165,77,168,76,175,65,188,63,188,61,184,55,188,53,183,51,183,49,186,47,186,46,182,44,184,41,183,42,178,46,171,56,162,57,148,59,145,58,127,60,117,63,112,61,110,54,108,40,108,25,114,18,121,17,118,20,111,20,95,18,91,13,87,7,87,5,90,3,90,3,87,7,82,11,72,11,63,4,54,0,55,0,51,6,48,10,44,13,38,12,27,10,23,5,20,8,18,20,20,29,17,35,11,37,7,35,2];
    ctx.save();
    ctx.translate(160, -4);
    ctx.scale(0.66, 0.66);
    ctx.beginPath();
    for (let i = 0; i < D.length; i += 2) ctx.lineTo(D[i], D[i + 1]);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(150,160,255,0.85)';
    ctx.stroke();
    ctx.fillStyle = lin(ctx, 0, 0, 0, 190, [[0, '#0a0c26'], [1, '#03040c']]);
    ctx.fill();
    ctx.restore();
    // 三つの首の目
    for (const [u, v, c, d] of [[0.146, 0.365, '130,225,255', '#eafcff'], [0.444, 0.224, '255,150,60', '#fff0c8'], [0.8, 0.391, '255,232,90', '#fffce0']]) { const x = 160 + u * 132, y = -4 + v * 132; glow(ctx, x, y, 12, `rgba(${c},0.95)`); ctx.fillStyle = d; ctx.beginPath(); ctx.ellipse(x, y, 2.8, 1.4, 0, 0, TAU); ctx.fill(); }
    // 三つの流れ（手前へ広がる）
    [['#2a7ad0', '#9fecff', -1], ['#c8300a', '#ffc060', 0], ['#a87a10', '#fff39a', 1]].forEach(([a, b, k]) => {
      const x0 = 226 + k * 22, x1 = 214 + k * 116, w0 = 5, w1 = 38;
      ctx.beginPath();
      ctx.moveTo(x0 - w0, 98);
      ctx.bezierCurveTo(x0 - w0 + k * 8, 112, x1 - w1, 118, x1 - w1, H);
      ctx.lineTo(x1 + w1, H);
      ctx.bezierCurveTo(x1 + w1, 118, x0 + w0 + k * 8, 112, x0 + w0, 98);
      ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, 98, 0, H, [[0, b], [0.5, a], [1, '#080818']]);
      ctx.fill();
      ctx.strokeStyle = b;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.7;
      for (let i = 0; i < 9; i++) { const t = 0.15 + R() * 0.8, y = 98 + (H - 98) * t, q = t * t * (3 - 2 * t), cx = x0 + (x1 - x0) * q, ww = (w0 + (w1 - w0) * q) * 0.7, s = (R() - 0.5) * ww; ctx.beginPath(); ctx.moveTo(cx + s - ww * 0.28, y); ctx.quadraticCurveTo(cx + s, y - 2, cx + s + ww * 0.28, y); ctx.stroke(); }
      ctx.globalAlpha = 1;
    });
  },
  // 針の獣：ツタに覆われた石橋の下に、針を逆立てた影。川があふれ、手前に折れた針が刺さる
  huisne(ctx, R) {
    sky(ctx, '#040c08', '#1c4a30');
    glow(ctx, 236, 40, 118, 'rgba(170,240,120,0.5)');
    ctx.fillStyle = '#eaffc8'; ctx.beginPath(); ctx.arc(236, 34, 13, 0, TAU); ctx.fill();
    dots(ctx, R, 24, '#e4ffd0', 1, 80);
    // 岸の木立ち
    ctx.fillStyle = '#04100a';
    for (let i = 0; i < 24; i++) { const x = i * 17 - 8 + R() * 9, r0 = 9 + R() * 10; ctx.beginPath(); ctx.arc(x, 88 - r0 * 0.5, r0, 0, TAU); ctx.fill(); }
    ctx.fillRect(0, 86, W, H - 86);
    // 川
    ctx.fillStyle = lin(ctx, 0, 92, 0, H, [[0, '#2f8c78'], [0.35, '#12463c'], [1, '#04120e']]); ctx.fillRect(0, 100, W, H - 100);
    ctx.strokeStyle = 'rgba(190,255,225,0.4)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 26; i++) { const y = 103 + R() * (H - 106), x = R() * W, l = 10 + R() * 34; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + l / 2, y - 2.4, x + l, y); ctx.stroke(); }
    // 橋：太いアーチと、垂れるツタ
    const arch = (x0, x1, y, h) => { ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y - h * 2, x1, y); };
    ctx.fillStyle = lin(ctx, 0, 6, 0, 104, [[0, '#4e5c48'], [1, '#161e16']]);
    ctx.beginPath(); ctx.moveTo(W + 4, 14); ctx.quadraticCurveTo(262, -2, 128, 34); ctx.lineTo(128, 104); ctx.lineTo(150, 104); ctx.quadraticCurveTo(238, -14, 334, 104); ctx.lineTo(W + 4, 104); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(200,220,170,0.5)'; ctx.lineWidth = 1.6; arch(150, 334, 104, 59); ctx.stroke();
    ctx.strokeStyle = 'rgba(6,12,6,0.55)'; ctx.lineWidth = 1; for (let i = 0; i <= 14; i++) { const t = i / 14, x = 150 + 184 * t, y = 104 - 4 * 59 * t * (1 - t), a = Math.atan2(-4 * 59 * (1 - 2 * t), 184) - Math.PI / 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 13, y + Math.sin(a) * 13); ctx.stroke(); }
    // 獣の影（img/bosses/peluda_1.webp の輪郭。1 辺 200 の座標）
    const D = [129,31,132,32,128,46,130,49,132,48,139,34,141,34,142,37,137,48,138,52,141,48,144,46,148,40,151,41,151,44,140,66,140,68,156,48,159,49,158,52,161,52,162,54,146,77,145,80,146,82,150,82,153,88,153,90,155,92,154,96,156,97,156,100,157,103,158,111,157,113,159,116,157,120,160,121,164,121,167,119,168,112,163,94,163,84,166,77,168,74,170,73,173,75,174,88,184,112,182,126,180,132,170,139,162,140,154,140,152,143,150,151,146,156,141,159,134,159,124,155,122,152,123,148,122,147,120,150,121,154,119,158,120,160,113,168,107,170,96,170,88,166,88,162,90,157,90,150,86,152,78,154,76,156,64,150,64,142,55,142,47,138,40,133,37,128,34,119,27,127,20,130,15,128,16,122,14,120,12,120,6,122,0,121,0,116,4,116,2,115,0,112,1,106,8,102,16,102,24,96,28,96,38,92,42,94,46,93,46,96,50,100,57,101,58,98,60,96,50,90,50,88,52,87,60,90,62,90,40,74,40,72,42,72,51,76,54,72,43,61,42,59,44,58,50,62,53,62,62,70,64,70,66,70,58,60,58,58,60,56,56,52,58,50,60,50,67,58,66,55,67,52,64,47,66,45,67,45,76,58,84,72,86,72,84,66,81,58,81,54,84,53,82,46,82,43,84,44,92,64,94,59,91,44,94,42,95,38,96,38,98,40,100,51,102,52,104,54,104,38,105,37,108,38,108,44,111,44,113,34,114,32,116,32,117,33,117,48,120,49,122,44,125,43];
    ctx.save();
    ctx.translate(176, -4);
    ctx.scale(0.66, 0.66);
    ctx.beginPath();
    for (let i = 0; i < D.length; i += 2) ctx.lineTo(D[i], D[i + 1]);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(200,255,120,0.85)';
    ctx.stroke();
    ctx.fillStyle = lin(ctx, 0, 0, 0, 180, [[0, '#0c2010'], [1, '#030a05']]);
    ctx.fill();
    ctx.restore();
    // 目
    { const x = 176 + 0.128 * 132, y = -4 + 0.45 * 132; glow(ctx, x, y, 13, 'rgba(255,90,50,0.95)'); ctx.fillStyle = '#ffe6c0'; ctx.beginPath(); ctx.ellipse(x, y, 3.2, 1.5, 0.1, 0, TAU); ctx.fill(); }
    // ツタ
    for (let i = 0; i < 34; i++) { const t = R(), x = 134 + t * 226, y0 = 30 - Math.sin(t * Math.PI) * 21 + R() * 8, l = 8 + R() * 24; ctx.strokeStyle = '#1f4a18'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + 2, y0 + l); ctx.stroke(); for (let j = 0; j < 4; j++) { ctx.fillStyle = ['#2f6a20', '#4a9030', '#74bc44'][(i + j) % 3]; ctx.beginPath(); ctx.ellipse(x + (R() - 0.5) * 5, y0 + (j / 3) * l, 3, 2, R() * 3, 0, TAU); ctx.fill(); } }
    // 水面に刺さった針
    for (const [x, y, h, a] of [[150, 128, 34, 0.3], [292, 134, 40, -0.35], [330, 120, 26, 0.18], [222, 140, 30, 0.12], [356, 138, 36, -0.12]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-2.6, 0); ctx.lineTo(0, -h); ctx.lineTo(2.6, 0); ctx.closePath(); ctx.fillStyle = lin(ctx, 0, 0, 0, -h, [[0, '#cbb98c'], [0.5, '#f0e2bc'], [0.6, '#a83cf0'], [1, '#ffb0ff']]); ctx.fill(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.stroke(); ctx.restore(); ctx.strokeStyle = 'rgba(200,255,235,0.7)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x, y, 8, 2.4, 0, 0, TAU); ctx.stroke(); }
  },
  // 黄金の竜：ヒースの咲く荒野の夕暮れ。鉄の扉のねぐらの前で、黄金の山に巻きつく影
  gnita(ctx, R) {
    sky(ctx, '#0b0514', '#5a2450');
    glow(ctx, 222, 74, 150, 'rgba(255,150,90,0.42)');
    dots(ctx, R, 26, '#ffd8f0', 1, 60);
    // 遠い丘
    for (const [y, h, c, k] of [[92, 26, '#2a1230', 0.021], [100, 18, '#1a0a20', 0.034]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W; x += 6) ctx.lineTo(x, y - h * (0.5 + 0.5 * Math.sin(x * k + h)) - 3 * Math.sin(x * 0.13)); ctx.lineTo(W, H); ctx.fill(); }
    // ねぐら：地に埋もれた鉄の家
    ctx.fillStyle = lin(ctx, 0, 30, 0, 104, [[0, '#2c1a34'], [1, '#0c0612']]); ctx.beginPath(); ctx.moveTo(262, 108); ctx.quadraticCurveTo(286, 26, 344, 30); ctx.quadraticCurveTo(W, 34, W + 8, 60); ctx.lineTo(W + 8, 108); ctx.closePath(); ctx.fill();
    ctx.fillStyle = lin(ctx, 0, 48, 0, 106, [[0, '#ffb84a'], [1, '#ffe9a0']]); ctx.fillRect(318, 50, 32, 58);
    glow(ctx, 334, 80, 46, 'rgba(255,190,80,0.7)');
    ctx.fillStyle = '#1a1c24'; ctx.strokeStyle = '#07080c'; ctx.lineWidth = 1.6;
    for (const p of [[[308, 108], [308, 44], [318, 44], [318, 108]], [[350, 108], [350, 44], [360, 44], [360, 108]], [[302, 48], [304, 38], [364, 38], [366, 48]], [[350, 106], [350, 50], [372, 44], [372, 112]]]) { ctx.beginPath(); p.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.fillStyle = '#6a7284'; for (const y of [56, 76, 96]) for (const x of [354, 361, 368]) ctx.fillRect(x, y + (x - 350) * 0.02, 2, 2);
    // 黄金の山
    ctx.fillStyle = lin(ctx, 0, 84, 0, H, [[0, '#d08a1c'], [0.4, '#7a4508'], [1, '#2a1404']]);
    ctx.beginPath(); ctx.moveTo(140, H); ctx.quadraticCurveTo(186, 96, 238, 92); ctx.quadraticCurveTo(300, 92, 352, H); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 90; i++) { const x = 156 + R() * 180, t = Math.abs(x - 244) / 100; nestCoin(ctx, x, 98 + t * t * 40 + R() * 34, 2.2 + R() * 2.4); }
    // 竜の影（img/bosses/fafnir_1.webp の輪郭。1 辺 200 の座標）
    const D = [104,32,105,35,101,41,102,42,111,33,113,33,114,34,109,41,109,43,111,45,118,47,128,56,129,62,133,68,134,87,132,96,132,105,136,110,137,115,148,123,150,131,160,138,164,143,164,146,167,147,172,154,174,152,173,150,176,148,176,145,174,143,172,135,164,127,161,122,161,119,164,117,167,110,170,110,170,116,172,118,173,117,177,118,174,124,179,125,178,130,183,131,182,135,183,136,187,134,188,135,186,142,191,143,188,147,189,149,188,150,189,151,188,160,175,174,173,174,170,177,170,179,167,181,166,184,160,185,157,183,155,186,147,187,144,190,140,191,134,190,133,192,126,194,123,191,119,191,111,191,108,193,94,190,88,191,86,187,75,186,71,183,65,181,61,183,47,171,47,169,44,167,43,163,44,155,50,148,50,145,60,136,64,130,73,121,75,121,77,119,81,120,82,118,87,119,88,115,91,115,93,117,96,114,98,114,100,116,102,115,102,100,104,91,107,85,109,74,108,70,104,66,101,65,87,66,82,69,79,69,73,76,73,78,70,81,71,82,68,85,61,88,59,86,58,77,57,76,54,78,49,78,43,75,41,72,41,67,44,66,47,62,49,61,51,62,55,59,68,45,74,41,80,40,85,43,90,43,94,41];
    ctx.save();
    ctx.translate(160, -14);
    ctx.scale(0.72, 0.72);
    ctx.beginPath();
    for (let i = 0; i < D.length; i += 2) ctx.lineTo(D[i], D[i + 1]);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = 'rgba(255,206,110,0.9)';
    ctx.stroke();
    ctx.fillStyle = lin(ctx, 0, 20, 0, 190, [[0, '#1c1024'], [1, '#07040a']]);
    ctx.fill();
    ctx.restore();
    // 兜の目
    { const x = 160 + 0.33 * 144, y = -14 + 0.309 * 144; glow(ctx, x, y, 15, 'rgba(255,190,60,0.95)'); ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.ellipse(x, y, 3.4, 1.6, -0.4, 0, TAU); ctx.fill(); }
    // 影の裾にかかる金貨と、手前のヒース
    for (let i = 0; i < 34; i++) { const x = 178 + R() * 124; nestCoin(ctx, x, 116 + Math.abs(x - 240) * 0.06 + R() * 10, 2.4 + R() * 2.2); }
    for (let i = 0; i < 150; i++) { const x = R() * W, near = R(), y = 122 + near * 30, h = 6 + near * 12, t = (R() - 0.5) * 6; ctx.strokeStyle = '#20301a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + t, y - h); ctx.stroke(); for (let j = 0; j < 4; j++) { ctx.fillStyle = ['#7a3f86', '#a852b4', '#d88ad8'][(i + j) % 3]; ctx.beginPath(); ctx.arc(x + t * (0.4 + j * 0.2) + (R() - 0.5) * 2, y - h * (0.4 + j * 0.2), 1 + near * 0.8, 0, TAU); ctx.fill(); } }
  },
  // 番人の竜：世界の西の果て、海に日が沈む岬。黄金の林檎の木に巻きつく、百の頭の影
  hesperis(ctx, R) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, 88, [[0, '#04101e'], [0.45, '#0f4a58'], [0.8, '#c87a3a'], [1, '#ffd88a']]); ctx.fillRect(0, 0, W, 88);
    dots(ctx, R, 34, '#d8fff4', 1.1, 46);
    glow(ctx, 172, 86, 130, 'rgba(255,190,90,0.6)');
    ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, 87); ctx.clip(); ctx.fillStyle = '#fff2c0'; ctx.beginPath(); ctx.arc(172, 88, 21, 0, TAU); ctx.fill(); ctx.restore();
    // 横にたなびく雲
    for (const [x, y, w, h] of [[40, 60, 62, 3], [96, 70, 78, 2.4], [150, 54, 54, 2.2], [214, 64, 60, 2.6]]) { ctx.fillStyle = 'rgba(255,170,100,0.5)'; ctx.beginPath(); ctx.ellipse(x, y, w, h, 0, 0, TAU); ctx.fill(); }
    // 天を支えるアトラスの山
    ctx.fillStyle = lin(ctx, 0, 0, 0, 88, [[0, '#0a1c30'], [1, '#1c4a5a']]); ctx.beginPath(); ctx.moveTo(-6, 88); for (const [x, y] of [[8, 60], [18, 52], [26, 26], [34, 18], [38, -4], [58, -4], [60, 16], [70, 28], [74, 48], [90, 62], [112, 88]]) ctx.lineTo(x, y); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,130,0.35)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (const [x, y] of [[58, 0], [60, 16], [70, 28], [74, 48], [90, 62], [112, 88]]) ctx.lineTo(x, y); ctx.stroke();
    // 海と、日の道
    ctx.fillStyle = lin(ctx, 0, 87, 0, H, [[0, '#c8924a'], [0.16, '#1f6a70'], [1, '#04181e']]); ctx.fillRect(0, 87, W, H - 87);
    for (let i = 0; i < 70; i++) { const t = R(), y = 89 + t * t * 40, w = 4 + t * 20; ctx.fillStyle = `rgba(255,${200 + Math.floor(R() * 50)},140,${0.55 - t * 0.35})`; ctx.fillRect(172 + (R() - 0.5) * (22 + t * 60) - w / 2, y, w, 1 + t); }
    // 岬
    ctx.fillStyle = lin(ctx, 0, 96, 0, H, [[0, '#0e2e2c'], [1, '#020a0a']]); ctx.beginPath(); ctx.moveTo(186, H); ctx.quadraticCurveTo(210, 112, 248, 110); ctx.quadraticCurveTo(310, 100, W + 10, 108); ctx.lineTo(W + 10, H); ctx.closePath(); ctx.fill();
    // 木と竜の影（img/bosses/ladon_0.webp の輪郭。1 辺 1000 の座標）
    const D = [567,70,591,83,602,78,634,89,655,86,666,91,683,89,692,94,714,92,725,103,733,105,733,114,728,120,745,134,758,136,769,144,798,145,812,166,823,166,823,175,830,181,847,180,858,189,878,191,895,202,909,205,914,211,912,234,934,247,934,256,927,258,909,273,922,284,917,302,934,331,956,334,953,352,964,361,962,369,955,377,956,395,938,420,925,430,939,438,956,456,956,466,948,477,925,484,911,500,883,489,855,495,834,512,848,530,845,544,831,548,822,545,812,556,798,564,803,578,812,588,822,595,834,595,883,689,898,703,906,717,909,725,906,734,891,741,867,738,858,748,844,748,817,727,823,711,814,688,792,672,781,652,747,617,698,589,658,575,645,575,639,581,634,606,617,631,650,662,659,698,650,733,644,742,675,780,678,808,695,825,708,830,716,825,731,830,739,825,761,828,767,819,784,814,794,806,795,795,806,781,806,772,814,764,830,767,831,794,827,811,819,822,814,848,792,875,773,886,753,895,698,897,684,891,670,892,658,886,642,888,636,884,630,891,638,898,680,917,686,923,683,941,625,939,572,927,556,922,545,933,538,942,539,966,530,972,520,970,497,955,462,947,441,930,319,933,312,928,312,911,327,900,316,873,320,842,339,817,350,812,362,798,344,784,333,759,333,741,341,719,355,700,369,697,378,684,353,652,353,627,359,608,370,594,380,592,395,580,388,567,361,559,338,559,277,581,248,598,173,675,167,689,172,703,162,706,141,727,131,727,122,716,95,717,88,711,84,697,92,681,109,664,159,575,173,575,195,555,177,538,192,503,173,486,173,477,192,458,192,450,169,423,159,427,138,452,134,467,106,481,92,480,92,453,86,447,78,458,69,458,55,452,48,444,45,434,67,406,56,386,34,364,34,355,41,355,48,347,52,320,75,312,89,297,80,286,86,272,81,266,84,253,78,245,81,225,78,205,106,183,123,177,141,180,148,172,169,173,191,153,212,142,242,117,273,117,291,123,297,117,297,105,305,98,330,92,355,78,384,84,391,78,414,81,441,75,469,80,481,75,505,77,514,73,539,80,566,72];
    glow(ctx, 288, 40, 96, 'rgba(255,200,90,0.3)');
    ctx.save();
    ctx.translate(214, -10);
    ctx.scale(0.142, 0.142);
    ctx.beginPath();
    for (let i = 0; i < D.length; i += 2) ctx.lineTo(D[i], D[i + 1]);
    ctx.closePath();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 11;
    ctx.strokeStyle = 'rgba(255,200,110,0.85)';
    ctx.stroke();
    ctx.fillStyle = lin(ctx, 0, 60, 0, 960, [[0, '#0c3230'], [0.5, '#071a1c'], [1, '#020808']]);
    ctx.fill();
    // 首 7 本：影の中で、上のふちだけが光る
    for (const [x, y, cx, cy] of [[228, 238, 330, 250], [770, 268, 690, 260], [112, 412, 300, 330], [890, 436, 700, 340], [136, 664, 210, 500], [856, 688, 790, 500], [478, 326, 560, 420]]) {
      const neck = (w, c, o) => { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(500 + (x < 500 ? -26 : 26), 590 + o); ctx.quadraticCurveTo(cx, cy + o, x, y + o); ctx.stroke(); };
      ctx.lineCap = 'round'; neck(76, '#020a0a', 0); neck(66, 'rgba(226,170,96,0.75)', -3); neck(64, '#0a2624', 3);
    }
    // 黄金の林檎と、眠らない目
    for (const [x, y] of [[345, 148], [522, 118], [686, 158], [142, 250], [862, 272], [88, 372], [916, 388]]) { glow(ctx, x, y, 92, 'rgba(255,200,80,0.8)'); ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(x, y, 20, 0, TAU); ctx.fill(); }
    for (const [x, y] of [[228, 238], [770, 268], [112, 412], [890, 436], [478, 326], [136, 664], [856, 688]]) { glow(ctx, x, y, 46, 'rgba(255,90,50,1)'); ctx.fillStyle = '#fff0d0'; ctx.beginPath(); ctx.ellipse(x, y, 11, 6, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
    // 手前の草
    for (let i = 0; i < 90; i++) { const x = 196 + R() * 170, h = 5 + R() * 11, t = (R() - 0.5) * 7, y = 118 + R() * 14; ctx.strokeStyle = ['#0f3c34', '#1c5a48', '#08221e'][i % 3]; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + t * 0.3, y - h * 0.6, x + t, y - h); ctx.stroke(); }
  },
  // 赤い竜：海辺の砂の上に立ち、天に七つの頭をもたげる影。尾が星を引き落とす。左の空に、日を着て月を踏み、十二の星の冠をいただく女（黙示録 12 章）
  // 頭（D 二本角・S 一本角・F 正面）・冠（CD・CS・CF）・体（B）・翼（G）の輪郭は、ボスの絵からなぞったもの（絵の幅を 1000 とした値）
  patmos(ctx, R) {
    const D = [825,200,841,216,769,316,639,420,828,342,955,233,883,355,728,444,711,478,767,445,769,481,797,469,772,716,747,706,575,644,409,706,409,731,316,736,227,664,214,592,298,527,372,519,456,436,562,405,823,202],
      S = [769,141,772,189,655,375,681,384,628,439,673,461,719,441,712,480,767,445,769,481,797,469,772,716,578,644,542,658,409,706,409,731,316,736,227,664,216,588,553,398,767,142],
      F = [255,102,272,119,275,259,378,338,375,127,623,127,617,338,727,253,731,105,753,112,769,184,767,284,719,348,609,420,550,700,491,745,452,709,392,422,291,358,231,284,225,206,253,103],
      CD = [505,295,536,359,561,350,580,398,611,311,644,334,639,384,703,330,689,395,677,473,645,497,500,478,472,448,472,355,497,348,503,297],
      CS = [461,355,486,350,491,298,523,359,544,345,564,381,600,312,620,317,640,440,659,483,575,514,489,480,461,441],
      CF = [436,183,477,295,498,223,525,294,561,183,570,266,598,212,617,216,606,280,603,364,567,391,494,402,403,380,380,222,398,211,428,266,434,184],
      B = [490,331,553,357,621,339,654,383,703,381,733,437,779,473,741,574,737,678,753,786,804,854,786,872,782,928,748,907,731,937,696,910,681,941,649,910,633,937,618,931,592,844,607,796,504,840,393,797,403,878,373,938,349,908,322,940,303,907,268,937,251,907,217,928,213,872,194,864,206,827,248,786,262,672,258,566,223,509,224,462,268,437,283,389,344,381,369,344,419,338,450,358,489,332],
      G = [373,2,506,95,733,411,908,592,938,648,891,680,822,809,677,723,572,688,442,675,314,695,175,755,200,658,195,575,131,519,16,530,91,422,109,352,84,308,28,278,0,284,0,264,103,212,156,162,164,109,120,69,123,53,322,55,377,25,372,3];
    ctx.fillStyle = lin(ctx, 0, 0, 0, 96, [[0, '#07030e'], [0.45, '#2a0818'], [0.8, '#6e1420'], [1, '#c8482a']]); ctx.fillRect(0, 0, W, 96);
    glow(ctx, 262, 58, 150, 'rgba(255,60,36,0.5)'); glow(ctx, 196, 20, 90, 'rgba(120,40,150,0.4)');
    dots(ctx, R, 110, '#ffe8d8', 1.2, 80);
    // 遠い島かげ
    ridge(ctx, R, 96, 9, 15, 6, '#1c0710');
    // 夜の海と、砂浜
    ctx.fillStyle = lin(ctx, 0, 92, 0, H, [[0, '#7a2220'], [0.2, '#2c0c1a'], [1, '#0a040c']]); ctx.fillRect(0, 95, W, H - 95);
    for (let i = 0; i < 90; i++) { const t = R() ** 1.3, y = 96 + 30 * t, x = i % 2 ? 262 + (R() - 0.5) * (70 + 150 * t) : R() * W, l = 3 + 13 * t; ctx.strokeStyle = i % 2 ? 'rgba(255,120,80,0.5)' : 'rgba(200,120,150,0.2)'; ctx.lineWidth = 0.6 + t * 0.7; ctx.beginPath(); ctx.moveTo(x - l, y); ctx.lineTo(x + l, y); ctx.stroke(); }
    ctx.fillStyle = lin(ctx, 0, 112, 0, H, [[0, '#4a2420'], [1, '#12070a']]); ctx.beginPath(); ctx.moveTo(130, H); ctx.quadraticCurveTo(190, 118, 262, 116); ctx.quadraticCurveTo(330, 114, W, 110); ctx.lineTo(W, H); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(255,190,150,0.5)'; ctx.lineWidth = 1; ctx.stroke();
    // 日を着た女・足もとの月・十二の星
    { const x = 78, y = 34; glow(ctx, x, y, 52, 'rgba(255,206,110,0.8)'); glow(ctx, x, y, 20, 'rgba(255,250,224,1)');
      ctx.strokeStyle = 'rgba(255,224,150,0.6)'; ctx.lineWidth = 0.9; for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, r = i % 2 ? 28 : 35; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * 18, y + Math.sin(a) * 18); ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.stroke(); }
      ctx.fillStyle = '#5a2a16'; ctx.beginPath(); ctx.arc(x, y - 8, 2.7, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 2, y - 5.4); ctx.quadraticCurveTo(x - 5.6, y + 2, x - 6.4, y + 14); ctx.lineTo(x + 6.4, y + 14); ctx.quadraticCurveTo(x + 5.6, y + 2, x + 2, y - 5.4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.arc(x, y + 11, 11, 0.12 * Math.PI, 0.88 * Math.PI); ctx.quadraticCurveTo(x, y + 21, x + Math.cos(0.12 * Math.PI) * 11, y + 11 + Math.sin(0.12 * Math.PI) * 11); ctx.fill();
      for (let i = 0; i < 12; i++) { const a = Math.PI + (i / 11) * Math.PI; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x + Math.cos(a) * 11, y - 7 + Math.sin(a) * 11, 0.95, 0, TAU); ctx.fill(); } }
    // 引き落とされる星
    for (let i = 0; i < 17; i++) { const x = i < 9 ? 100 + R() * 74 : 160 + R() * 180, y = 12 + R() * 70, l = 12 + R() * 22; ctx.strokeStyle = lin(ctx, x + l * 0.5, y - l, x, y, [[0, 'rgba(255,200,110,0)'], [1, 'rgba(255,238,190,0.95)']]); ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(x + l * 0.5, y - l); ctx.lineTo(x, y); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, 1.2, 0, TAU); ctx.fill(); }
    // 竜
    const cx = 262, cy = 80, q = 0.268, RIM = '#ff7a4a', dark = lin(ctx, 0, 10, 0, 124, [[0, '#4a0c14'], [0.5, '#28060e'], [1, '#0c0308']]);
    const poly = (P, f, fill, rim = RIM, w = 1.9) => { ctx.beginPath(); for (let i = 0; i < P.length; i += 2) ctx.lineTo(...f(P[i] / 1000, P[i + 1] / 1000)); ctx.closePath(); if (rim) { ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = rim; ctx.stroke(); } ctx.fillStyle = fill; ctx.fill(); };
    const line = (L, wid) => { ctx.lineCap = 'round'; for (const [c, o] of [[RIM, 1.9], ['#3a0a12', 0]]) for (let i = 1; i < L.length; i++) { ctx.strokeStyle = c; ctx.lineWidth = Math.max(0.6, wid(i / (L.length - 1)) * 2 + o); ctx.beginPath(); ctx.moveTo(L[i - 1][0], L[i - 1][1]); ctx.lineTo(L[i][0], L[i][1]); ctx.stroke(); } };
    for (const s of [-1, 1]) {
      const a = 0.1, k = 470 * q, wing = (u, v) => { const x = (u - 0.9) * k, y = (v - 0.64) * k; return [cx + s * 74 * q - s * (x * Math.cos(a) - y * Math.sin(a)), cy - 6 * q + x * Math.sin(a) + y * Math.cos(a)]; };
      poly(G, wing, lin(ctx, 0, 10, 0, 110, [[0, '#7a1420'], [1, '#22060c']]), '#ff9a6a', 1.5);
      ctx.strokeStyle = 'rgba(255,140,100,0.5)'; ctx.lineWidth = 0.9; for (const [u, v] of [[0.02, 0.53], [0.18, 0.75], [0.57, 0.69]]) { ctx.beginPath(); ctx.moveTo(...wing(0.34, 0.03)); ctx.quadraticCurveTo(...wing((u + 0.34) / 2 + 0.05, v * 0.45), ...wing(u, v)); ctx.stroke(); }
    }
    line(tailLine(cx, cy, q, 1.2, 0), tailWid(q));
    for (const i of [...ORDER, 3]) {
      const H0 = HEADS[i], L = neckOf(i, cx, cy, q), f = (u, v) => onHead(i, L, q, [u, v]);
      if (i === 3) {
        const b = (u, v) => [cx + (u - 0.5) * 430 * q, cy + (v - 0.5) * 430 * q], w = 430 * q;
        poly(B, b, dark);
        // 腹の板・腕の線・帯・胸の宝石・腕輪・燠の割れ目
        ctx.lineCap = 'round';
        for (let k = 0; k < 7; k++) { const [x, y] = b(0.5, 0.56 + k * 0.038), l = w * (0.052 + 0.012 * Math.sin((k / 6) * Math.PI)); ctx.strokeStyle = '#c88a4a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - l, y); ctx.quadraticCurveTo(x, y + 2.6, x + l, y); ctx.stroke(); }
        for (const m of [-1, 1]) {
          ctx.strokeStyle = 'rgba(255,122,74,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...b(0.5 + m * 0.1, 0.55)); ctx.quadraticCurveTo(...b(0.5 + m * 0.145, 0.68), ...b(0.5 + m * 0.11, 0.79)); ctx.stroke();
          ctx.strokeStyle = '#ffd06a'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(...b(0.5 + m * 0.17, 0.79)); ctx.lineTo(...b(0.5 + m * 0.27, 0.775)); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,190,80,0.9)'; ctx.lineWidth = 0.8; ctx.beginPath(); for (const [u, v] of [[0.2, 0.6], [0.225, 0.64], [0.205, 0.68], [0.235, 0.73]]) ctx.lineTo(...b(0.5 + m * u, v)); ctx.stroke();
        }
        ctx.strokeStyle = '#ffd06a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(...b(0.262, 0.56)); ctx.quadraticCurveTo(...b(0.5, 0.35), ...b(0.738, 0.56)); ctx.stroke();
        { const [x, y] = b(0.5, 0.515); glow(ctx, x, y, 9, 'rgba(255,60,70,0.8)'); ctx.fillStyle = '#ff4a5a'; ctx.beginPath(); ctx.moveTo(x, y - 3.4); ctx.lineTo(x + 3, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 3, y); ctx.closePath(); ctx.fill(); }
      }
      line(L, (u) => (H0.w[0] + (H0.w[1] - H0.w[0]) * u) * q);
      poly(H0.face ? F : H0.horn === 1 ? S : D, f, '#4a0c14', '#ff8a5a', 1.6);
      poly(H0.face ? CF : H0.horn === 1 ? CS : CD, f, '#ffc84a', '#3a1004', 0.7);
      for (const e of H0.face ? [[0.43, 0.44], [0.57, 0.44]] : [EYE.side]) { const [x, y] = f(...e); glow(ctx, x, y, 5, 'rgba(255,220,120,0.9)'); ctx.fillStyle = '#fffbe0'; ctx.beginPath(); ctx.arc(x, y, 0.9, 0, TAU); ctx.fill(); }
    }
  },
  // ニーズヘッグ：世界が沈んだあとの夜明け。海からまた緑の大地が上がり、暗い竜が、羽に死者を乗せて野の上を飛んでくる。手前に、かじり切られた世界樹の根。左の空に大鷲
  hvergelmir(ctx, R) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, 92, [[0, '#050a18'], [0.45, '#12304a'], [0.8, '#5a6a6e'], [1, '#ffc878']]); ctx.fillRect(0, 0, W, 92);
    dots(ctx, R, 46, '#e0f4ff', 1.1, 44);
    glow(ctx, 96, 88, 130, 'rgba(255,190,96,0.75)'); glow(ctx, 96, 90, 34, 'rgba(255,250,220,0.95)');
    // ニザフィヨル（暗い山なみ）と、朝日の海
    ridge(ctx, R, 92, 17, 12, 11, '#16283a');
    ctx.fillStyle = lin(ctx, 0, 88, 0, H, [[0, '#d89a5a'], [0.14, '#3a5a68'], [0.5, '#123244'], [1, '#061420']]); ctx.fillRect(0, 90, W, H - 90);
    for (let i = 0; i < 80; i++) { const t = R() ** 1.4, y = 91 + 38 * t, x = i % 2 ? 96 + (R() - 0.5) * (18 + 96 * t) : R() * W, l = 3 + 12 * t; ctx.strokeStyle = i % 2 ? 'rgba(255,224,160,0.6)' : 'rgba(150,210,226,0.22)'; ctx.lineWidth = 0.7 + t * 0.7; ctx.beginPath(); ctx.moveTo(x - l, y); ctx.lineTo(x + l, y); ctx.stroke(); }
    // 海から上がった緑の大地
    const isle = (x0, x1, y, h, c0, c1) => { ctx.beginPath(); ctx.moveTo(x0, y); for (let i = 0; i <= 16; i++) { const u = i / 16; ctx.lineTo(x0 + u * (x1 - x0), y - h * Math.sin(u * Math.PI) ** 0.7 * (0.8 + 0.3 * R())); } ctx.lineTo(x1, y + 1.5); ctx.lineTo(x0, y + 1.5); ctx.closePath(); ctx.fillStyle = lin(ctx, x0, 0, x1, 0, [[0, c1], [1, c0]]); ctx.fill(); };
    isle(8, 70, 95, 5, '#1c4a3a', '#6a9a58'); isle(118, 196, 98, 7, '#143c34', '#7aa85a'); isle(214, 372, 108, 9, '#0c2a2a', '#3a7a4c');
    // 竜：背の光をさえぎる影。羽を大きく広げ、こちらへ飛んでくる
    glow(ctx, 246, 50, 92, 'rgba(110,200,255,0.34)');
    const cx = 246, cy = 50, EDGE = 'rgba(126,190,226,0.8)', ink = lin(ctx, 0, 0, 0, 100, [[0, '#101c38'], [0.6, '#0a1024'], [1, '#050812']]);
    // 尾
    for (const [w, c] of [[11, EDGE], [9, '#0a1226']]) { ctx.lineCap = 'round'; for (let i = 0; i < 30; i++) { const f = (u) => [cx + 10 + 86 * u + 12 * Math.sin(u * 5), cy - 6 - 40 * u + 20 * Math.sin(u * 3.6)], u = i / 30, q0 = f(u), q1 = f(u + 1 / 30); ctx.lineWidth = Math.max(0.8, w * (1 - u) + (w > 10 ? 1 : 0)); ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(...q0); ctx.lineTo(...q1); ctx.stroke(); } }
    for (const s of [-1, 1]) {
      // 翼：骨から羽が扇のように並ぶ
      const B = (u) => [cx + s * (6 + 84 * u), cy - 4 - 38 * Math.sin(u * 2.2) + 16 * u * u];
      for (let i = 15; i >= 0; i--) { const u = i / 15, q = B(u), l = 30 + 16 * Math.sin(u * 2.6), a = Math.PI / 2 - s * (0.1 + 1.02 * u); ctx.save(); ctx.translate(...q); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-3, -4.4); ctx.quadraticCurveTo(l * 0.6, -6.4, l, 0); ctx.quadraticCurveTo(l * 0.6, 5, -3, 4.4); ctx.closePath(); ctx.fillStyle = i % 2 ? '#0c1630' : '#13234a'; ctx.fill(); ctx.lineWidth = 0.7; ctx.strokeStyle = 'rgba(120,180,220,0.55)'; ctx.stroke(); ctx.restore(); }
      ctx.beginPath(); for (let i = 0; i <= 14; i++) ctx.lineTo(...B(i / 14)); ctx.lineWidth = 6.5; ctx.strokeStyle = EDGE; ctx.stroke(); ctx.lineWidth = 5; ctx.strokeStyle = '#0e1a36'; ctx.stroke();
      // 羽の間の死者
      for (let i = 0; i < 6; i++) { const u = 0.2 + i * 0.14, q = B(u), x = q[0] + s * 2, y = q[1] + 11 + (i % 2) * 7; glow(ctx, x, y, 6, 'rgba(150,226,255,0.6)'); ctx.fillStyle = '#dcf4ff'; ctx.beginPath(); ctx.ellipse(x, y, 1.9, 2.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#0a1424'; ctx.fillRect(x - 1.1, y - 0.8, 0.8, 1); ctx.fillRect(x + 0.4, y - 0.8, 0.8, 1); }
    }
    // 首と頭（正面）・枝角・牙・青白い目
    ctx.beginPath(); ctx.moveTo(cx - 11, cy - 12); ctx.quadraticCurveTo(cx - 14, cy + 4, cx - 8, cy + 14); ctx.lineTo(cx - 4, cy + 34); ctx.lineTo(cx + 4, cy + 34); ctx.lineTo(cx + 8, cy + 14); ctx.quadraticCurveTo(cx + 14, cy + 4, cx + 11, cy - 12); ctx.closePath(); ctx.lineWidth = 1.8; ctx.strokeStyle = EDGE; ctx.stroke(); ctx.fillStyle = ink; ctx.fill();
    ctx.strokeStyle = '#c8d4d8'; for (const s of [-1, 1]) for (const [w, P] of [[2.6, [7, 2, 20, -8, 24, -24]], [1.6, [17, -6, 26, -8, 33, -15]], [1.5, [12, -1, 12, -10, 13, -18]]]) { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(cx + s * P[0], cy + P[1]); ctx.quadraticCurveTo(cx + s * P[2], cy + P[3], cx + s * P[4], cy + P[5]); ctx.stroke(); }
    ctx.fillStyle = '#f0f6f4'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + s * 1, cy + 28); ctx.lineTo(cx + s * 1.8, cy + 44); ctx.lineTo(cx + s * 4.4, cy + 29); ctx.closePath(); ctx.fill(); }
    for (const s of [-1, 1]) { glow(ctx, cx + s * 5.6, cy + 13, 9, 'rgba(120,226,255,0.8)'); ctx.fillStyle = '#e8fbff'; ctx.beginPath(); ctx.ellipse(cx + s * 5.6, cy + 13, 2.1, 1, s * 0.5, 0, TAU); ctx.fill(); }
    // 大鷲
    ctx.save(); ctx.translate(58, 34); ctx.rotate(-0.1); ctx.fillStyle = '#e8b050'; ctx.strokeStyle = '#2a1404'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(0, -3); ctx.quadraticCurveTo(-10, -12, -26, -7); ctx.quadraticCurveTo(-14, -4, -4, 3); ctx.lineTo(-3, 9); ctx.lineTo(3, 9); ctx.lineTo(4, 3); ctx.quadraticCurveTo(14, -4, 26, -7); ctx.quadraticCurveTo(10, -12, 0, -3); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    // 手前：かじり切られた世界樹の根
    const wood = lin(ctx, 0, 92, 0, H, [[0, '#5a4430'], [1, '#120c08']]);
    ctx.beginPath(); ctx.moveTo(-6, H); ctx.lineTo(-6, 104); ctx.quadraticCurveTo(20, 96, 40, 104); for (let i = 0; i <= 5; i++) ctx.lineTo(44 + i * 3 + (i % 2 ? 5 : 0), 104 + i * 4.4); ctx.quadraticCurveTo(80, 124, 108, H); ctx.closePath(); ctx.fillStyle = wood; ctx.fill(); ctx.strokeStyle = 'rgba(255,214,150,0.55)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = '#e8b468'; ctx.beginPath(); ctx.moveTo(38, 104); for (let i = 0; i <= 5; i++) ctx.lineTo(44 + i * 3 + (i % 2 ? 5 : 0), 104 + i * 4.4); ctx.quadraticCurveTo(44, 120, 38, 104); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(10,6,2,0.6)'; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-4, 110 + i * 4); ctx.quadraticCurveTo(24, 102 + i * 5, 46 + i * 8, 122 + i * 3); ctx.stroke(); }
    for (let i = 0; i < 26; i++) { const x = R() * W, y = 100 + R() * 28; ctx.fillStyle = 'rgba(255,226,160,0.7)'; ctx.beginPath(); ctx.arc(x, y, 0.4 + R() * 0.7, 0, TAU); ctx.fill(); }
  },
  // 八岐の大蛇：八重の雲がたなびく出雲の夕暮れ。山のような八つ首の影の下から、赤く染まった河が流れる。手前に鳥居と、待ち受ける酒樽
  izumo(ctx, R) {
    ctx.fillStyle = lin(ctx, 0, 0, 0, 96, [[0, '#0a0612'], [0.42, '#3c1020'], [0.78, '#b43a24'], [1, '#ffa45e']]); ctx.fillRect(0, 0, W, 96);
    dots(ctx, R, 26, '#ffe0d0', 1, 40);
    glow(ctx, 262, 74, 150, 'rgba(255,120,60,0.6)');
    // 遠い山
    ridge(ctx, R, 78, 20, 13, 12, '#4a1620'); ridge(ctx, R, 88, 14, 11, 9, '#260a12');
    // 八雲：下の縁だけ夕日に光る、横にたなびく雲
    for (const [x, y, w, h] of [[30, 20, 92, 5], [120, 13, 74, 4], [66, 38, 84, 5.5], [168, 30, 66, 4.5], [14, 56, 64, 5], [126, 52, 70, 5], [334, 22, 60, 4.6], [196, 66, 60, 4.4]]) {
      ctx.beginPath(); ctx.moveTo(x - w / 2, y); for (let i = 0; i <= 6; i++) { const u = i / 6, r = h * (0.8 + 0.7 * Math.sin(u * Math.PI) + 0.4 * R()); ctx.arc(x - w / 2 + u * w, y - r * 0.4, r, Math.PI, 0); } ctx.lineTo(x + w / 2 + h, y + 1.4); ctx.lineTo(x - w / 2 - h, y + 1.4); ctx.closePath();
      ctx.fillStyle = lin(ctx, 0, y - h * 2, 0, y + 2, [[0, 'rgba(60,20,40,0.85)'], [0.7, 'rgba(150,50,46,0.85)'], [1, 'rgba(255,176,120,0.95)']]); ctx.fill();
    }
    // 岸
    ctx.fillStyle = lin(ctx, 0, 90, 0, H, [[0, '#2a0c10'], [1, '#0a0305']]); ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, 98); for (let x = 0; x <= W; x += 8) ctx.lineTo(x, 97 - 4 * Math.sin(x * 0.03) - 2 * R()); ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    // 赤い河：影の下から手前へ蛇行する
    const mid = (t) => 262 - 128 * t ** 1.15 + 20 * Math.sin(t * 5.4), wid = (t) => 13 + 50 * t ** 1.3;
    ctx.beginPath(); for (let i = 0; i <= 20; i++) { const t = i / 20; ctx.lineTo(mid(t) - wid(t), 98 + 34 * t); } for (let i = 20; i >= 0; i--) { const t = i / 20; ctx.lineTo(mid(t) + wid(t), 98 + 34 * t); } ctx.closePath();
    ctx.fillStyle = lin(ctx, 0, 98, 0, H, [[0, '#ff8a5a'], [0.35, '#d8301c'], [1, '#5a0a0c']]); ctx.fill(); ctx.save(); ctx.clip();
    for (let i = 0; i < 46; i++) { const t = R(), q = (R() - 0.5) * 1.8, l = 3 + 10 * t, x = mid(t) + q * wid(t), y = 98 + 34 * t; ctx.strokeStyle = i % 3 ? 'rgba(255,190,150,0.65)' : 'rgba(60,4,6,0.7)'; ctx.lineWidth = 0.8 + t; ctx.beginPath(); ctx.moveTo(x - l, y); ctx.quadraticCurveTo(x - l * 0.4, y + 1.6 + t, x, y); ctx.quadraticCurveTo(x + l * 0.4, y + 1.6 + t, x + l, y); ctx.stroke(); }
    ctx.restore();
    // 八つ首の影。奥の 5 本は頭をもたげ、手前の 3 本は酒樽へ頭を下げる
    const EDGE = 'rgba(214,132,92,0.9)', ink = lin(ctx, 0, 0, 0, 118, [[0, '#2c0d16'], [0.5, '#170709'], [1, '#080203']]);
    const shape = (w = 1.7) => { ctx.closePath(); ctx.lineJoin = 'round'; ctx.lineWidth = w; ctx.strokeStyle = EDGE; ctx.stroke(); ctx.fillStyle = ink; ctx.fill(); };
    // 首 1 本：[根もと, 曲がり 2 つ, 頭の付け根]、太さ、頭の大きさ、頭の傾き、向き（1 左・-1 右）
    const neck = (Q, w0, w1, k, tilt, dir) => {
      const A = [], B = [], at = (t, q) => { const u = 1 - t; return u * u * u * Q[q] + 3 * u * u * t * Q[q + 2] + 3 * u * t * t * Q[q + 4] + t * t * t * Q[q + 6]; };
      for (let i = 0; i <= 22; i++) { const t = i / 22, x = at(t, 0), y = at(t, 1), dx = at(Math.min(1, t + 0.02), 0) - at(Math.max(0, t - 0.02), 0), dy = at(Math.min(1, t + 0.02), 1) - at(Math.max(0, t - 0.02), 1), l = Math.hypot(dx, dy) || 1, w = w0 + (w1 - w0) * t; A.push([x - (dy / l) * w, y + (dx / l) * w]); B.unshift([x + (dy / l) * w, y - (dx / l) * w]); }
      // 縁は両わきだけ（根もとは、とぐろに隠れる）
      ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 1.7; ctx.strokeStyle = EDGE; for (const M of [A, B]) { ctx.beginPath(); for (const [x, y] of M) ctx.lineTo(x, y); ctx.stroke(); }
      ctx.beginPath(); for (const [x, y] of [...A, ...B]) ctx.lineTo(x, y); ctx.closePath(); ctx.fillStyle = ink; ctx.fill();
      // 背のひれ
      if (tilt > -0.9) { ctx.fillStyle = EDGE; const M = dir > 0 ? B : A; for (let i = 3; i < 20; i += 2) { const [x, y] = M[i], [u, v] = M[i + 1], t = dir > 0 ? 1 - i / 22 : i / 22, ox = at(t, 0), oy = at(t, 1); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(u, v); ctx.lineTo((x + u) / 2 + (x - ox) * 0.55, (y + v) / 2 + (y - oy) * 0.55); ctx.fill(); } }
      // 頭（横顔）
      ctx.save(); ctx.translate(Q[6], Q[7]); ctx.scale(dir * k, k); ctx.rotate(tilt);
      ctx.beginPath(); for (const [x, y] of [[0.26, -0.24], [0.36, -0.44], [0.1, -0.38], [0.52, -0.98], [-0.08, -0.46], [0.22, -1.02], [-0.24, -0.42], [-0.44, -0.3], [-0.66, -0.2], [-0.84, -0.28], [-1.02, -0.14], [-1.02, 0.02], [-0.9, 0.05], [-0.86, 0.16], [-0.78, 0.04], [-0.42, 0.08], [-0.34, 0.16], [-0.62, 0.24], [-0.84, 0.3], [-0.7, 0.42], [-0.36, 0.44], [-0.22, 0.66], [-0.1, 0.42], [0.08, 0.6], [0.16, 0.34], [0.3, 0.24]]) ctx.lineTo(x, y);
      shape(1.7 / k);
      glow(ctx, -0.34, -0.16, 0.62, 'rgba(255,60,20,1)'); ctx.fillStyle = '#fff0c0'; ctx.beginPath(); ctx.ellipse(-0.34, -0.17, 0.13, 0.08, 0.2, 0, TAU); ctx.fill();
      // ひげ
      ctx.lineWidth = 1 / k; ctx.strokeStyle = EDGE; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-0.92, -0.04); ctx.quadraticCurveTo(-1.36, 0.1, -1.2, 0.52); ctx.stroke();
      ctx.restore();
    };
    // 奥の尾
    ctx.lineCap = 'round'; for (const [x0, y0, x1, y1, x2, y2] of [[216, 82, 186, 78, 184, 50], [322, 82, 354, 80, 356, 48], [300, 70, 330, 40, 322, 12], [236, 70, 208, 36, 214, 8]]) for (const [w, c] of [[6.6, '#c0744e'], [4.8, '#1a070c']]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.stroke(); }
    // 背の杉
    const cedar = (x, y, h) => { ctx.beginPath(); ctx.moveTo(x, y - h); for (const d of [1, -1]) for (let i = 0; i < 4; i++) { const u = d > 0 ? (i + 1) / 4 : 1 - i / 4, w = h * 0.24 * u; if (d > 0) { ctx.lineTo(x + w, y - h + h * u); ctx.lineTo(x + w * 0.55, y - h + h * u - 1); } else { ctx.lineTo(x - w * 0.55, y - h + h * u - 1); ctx.lineTo(x - w, y - h + h * u); } } ctx.lineTo(x, y - h); shape(1.4); };
    neck([254, 74, 250, 34, 262, 14, 240, 20], 7, 5.4, 15, 0.05, 1);
    neck([286, 74, 288, 38, 276, 16, 300, 18], 7, 5.4, 15, 0.05, -1);
    for (const [x, h] of [[246, 24], [258, 32], [270, 38], [281, 30], [292, 24]]) cedar(x, 74, h);
    // とぐろの山
    ctx.beginPath(); ctx.moveTo(212, 104); ctx.bezierCurveTo(208, 78, 240, 62, 269, 62); ctx.bezierCurveTo(300, 62, 332, 78, 327, 104); shape();
    for (const [y, r] of [[78, 44], [90, 54]]) { ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,176,124,0.45)'; ctx.beginPath(); ctx.ellipse(269, y, r, 11, 0, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke(); }
    neck([236, 84, 220, 52, 226, 40, 208, 50], 8, 6, 17, -0.02, 1);
    neck([304, 84, 320, 48, 308, 34, 328, 46], 8, 6, 17, -0.02, -1);
    for (const [x, y, h] of [[222, 88, 15], [318, 88, 16]]) cedar(x, y, h);
    neck([270, 86, 276, 50, 262, 38, 252, 58], 8.4, 6.2, 18, -0.42, 1);
    ctx.fillStyle = '#12060a'; ctx.beginPath(); ctx.ellipse(270, 107, 60, 6, 0, 0, TAU); ctx.fill();
    neck([252, 104, 246, 70, 226, 68, 230, 98], 8.6, 6.4, 18, -1.05, 1);
    neck([290, 104, 290, 74, 274, 66, 275, 98], 8.6, 6.4, 18, -1.05, 1);
    neck([302, 104, 310, 72, 334, 68, 328, 98], 8.6, 6.4, 18, -1.05, -1);
    // 手前の鳥居と垣
    const bar = (x0, y0, x1, y1, w, c) => { ctx.lineCap = 'butt'; ctx.lineWidth = w; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); };
    for (let i = 0; i < 11; i++) { const x = 8 + i * 13.4; bar(x, 104 + (i % 2), x, 128, 3.4, '#140507'); }
    for (const y of [110, 119]) bar(0, y, 152, y + 1, 2.4, '#1c0709');
    for (const [w, c] of [[8.4, '#1a0405'], [5.4, '#d8341e']]) { bar(158, 78, 157, 130, w, c); bar(196, 78, 197, 130, w, c); bar(151, 90, 203, 90, w * 0.9, c); ctx.lineWidth = w * 1.1; ctx.strokeStyle = c; ctx.beginPath(); ctx.moveTo(143, 74); ctx.quadraticCurveTo(177, 81, 211, 74); ctx.stroke(); }
    ctx.lineWidth = 1.2; ctx.strokeStyle = 'rgba(255,190,150,0.7)'; ctx.beginPath(); ctx.moveTo(143, 71.6); ctx.quadraticCurveTo(177, 78.6, 211, 71.6); ctx.stroke();
    // 酒樽
    for (const [x, y, k, st] of [[228, 119, 0.56, 1], [258, 121, 0.6, 1], [338, 118, 0.56, 1], [308, 122, 0.62, 1]]) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); paintTaru(ctx, st); ctx.restore(); }
  },
  // 第5章のチュートリアル：同じ場所に竜はいない。右に金の宝箱
  otoshi_tut(ctx, R) {
    sky(ctx, '#0c0603', '#4a2208');
    glow(ctx, 312, 66, 120, 'rgba(255,170,60,0.55)');
    dots(ctx, R, 26, '#ffcf7a', 1, 110);
    nestPillars(ctx);
    // 箱から広がる光の筋
    ctx.save();
    ctx.translate(312, 66);
    ctx.fillStyle = rad(ctx, 0, 0, 104, [[0, 'rgba(255,214,110,0.75)'], [1, 'rgba(255,170,40,0)']]);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU + 0.12, w = i % 2 ? 0.05 : 0.1, r = i % 2 ? 72 : 104; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r, a - w, a + w); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    nestHoard(ctx, R);
    // 箱の下の山を少し盛る
    ctx.fillStyle = lin(ctx, 0, 92, 0, 120, [[0, '#a8691a'], [1, '#5a3208']]);
    ctx.beginPath(); ctx.moveTo(236, 124); ctx.quadraticCurveTo(312, 78, W + 20, 120); ctx.lineTo(W + 20, H); ctx.lineTo(236, H); ctx.fill();
    for (let i = 0; i < 46; i++) { const x = 244 + R() * 116; nestCoin(ctx, x, 101 + Math.abs(x - 312) * 0.16 + R() * 22, 2.6 + R() * 2); }
    ctx.fillStyle = 'rgba(20,8,0,0.5)';
    ctx.beginPath(); ctx.ellipse(312, 95, 42, 8, 0, 0, TAU); ctx.fill();
    ctx.save();
    ctx.translate(312, 66);
    ctx.scale(1.7, 1.7);
    paintGoldBox(ctx);
    ctx.restore();
    // 箱の手前にこぼれた金貨
    for (const [x, y, r] of [[268, 103, 4], [280, 99, 4.5], [292, 104, 5], [306, 100, 4.5], [320, 104, 5], [334, 99, 4.5], [347, 103, 4]]) nestCoin(ctx, x, y, r);
  },
};

// ステージの風景の dataURL（JPEG。キャッシュする）
// 描き済みの風景（まだなら null）
export const stageSceneCached = (id) => cache.get(id) || null;

export function stageScene(id, seed = 1) {
  let u = cache.get(id);
  if (u) return u;
  const draw = SCENES[id];
  if (!draw) return null;
  const c = iconBegin(W * K, H * K);
  const ctx = c.getContext('2d');
  ctx.setTransform(K, 0, 0, K, 0, 0);
  draw(ctx, rng(seed * 7919 + 13));
  u = c.toDataURL('image/jpeg', 0.86);
  c.width = c.height = 1;
  cache.set(id, u);
  return u;
}
