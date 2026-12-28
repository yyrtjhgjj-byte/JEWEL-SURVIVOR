// 赤い竜（STAGE 30）の第 1 形態：ゲヘナ・ドラゴンの姿のまま、縦の STG のボスのように撃つ（ユーザーの指定）
// 撃っている間は止まり（弾幕がきれいな形で出る）、技の終わりがけに、撃ちながら次の場所へ動く（同じ所に居続けては避けられない。draco.js の stepOne）。技は段ごとに 2 つ（js/draco.js の PLAN）。1 つの技は 9〜11 秒続く。
// 弾は敵弾（g.ebullets）の stg（絵の種類）。この形態の間は自機が小さくなり（g.duel.mini）、当たり判定もその大きさ（HIT）。絵は drawStg が描く
import { TAU, rand, pick } from './util.js';
import { audio } from './audio.js';
import { bakedArt } from './render.js';
import { thinOf } from './veil.js';

// 弾の種類ごとの、自機の中心から当たるまでの距離と、絵の半分の大きさ
const HIT = { dot: 6.5, rice: 6, orb: 10, big: 23, star: 8 }, HALF = { dot: 17, rice: 20, orb: 24, big: 52, star: 24 };
const COL = { red: ['#ff2a2a', '#5a0008'], fire: ['#ff7a14', '#5a1c00'], gold: ['#ffc21e', '#5a3400'], rose: ['#ff3f9a', '#4e0030'], sky: ['#3fb8ff', '#00264e'], lime: ['#7fe04a', '#143c00'], jade: ['#2fd8b8', '#003a34'], ice: ['#9fe4ff', '#0c3450'], white: ['#ffffff', '#3a3a4a'], violet: ['#a86aff', '#260a52'] };
// 弾を撃つ。a 向き、v 速さ。o：acc だんだん速く [1 秒に増える分, 上限]、turn 曲がる速さ、fuse 弾けるまでの秒数と burst(b)、bounce 囲いの左右と上の壁で跳ね返る回数
export function fireStg(g, e, kind, col, x, y, a, v, o) {
  g.ebullets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: HIT[kind] + 3 - g.player.r, dmg: e.dmg * (kind === 'big' ? 0.5 : 0.38), life: 12, color: COL[col][0], stg: kind, sc: col, na: a, ...o });
}
// 決まった間隔で fn(何回目) を呼ぶ。at は初めの 1 回までの秒数
export const tick = (c, k, gap, dt, fn, at = 0) => { c[k] = (c[k] ?? at) - dt; while (c[k] <= 0) { c[k] += gap; c[k + 'n'] = (c[k + 'n'] ?? -1) + 1; fn(c[k + 'n']); } };
const ring = (g, e, kind, col, x, y, n, a0, v, o) => { for (let i = 0; i < n; i++) fireStg(g, e, kind, col, x, y, a0 + (i / n) * TAU, v, o); };
const aim = (g, x, y) => Math.atan2(g.player.y - y, g.player.x - x);
const pop = (g, x, y, col) => g.fx.ring(x, y, 6, 46, 0.2, COL[col][0], 4);

// 口（絵は左向き。faceTo が -1 なら右を向いている）と、左右の翼のつけね
export const gehMouth = (e) => [e.x - 1.75 * e.r * (e.faceTo || 1), e.y - 0.95 * e.r];
const side = (e, s) => [e.x + s * 2.25 * e.r, e.y - 0.55 * e.r];

// 技ごとの長さ（秒）
export const LONG = { rings: 9, spray: 9, cross: 10, flower: 9.5, stars: 9.5, snake: 10, works: 10, frenzy: 11 };
// 技。c は { k, t 経った秒数, … }。終わったら true を返す
export const SHOTS = {
  // 円：二重の輪が、向きをゆっくり変えながら続く（行ったり来たり）。ときどき、自機ねらいの大きな輪
  rings(g, e, c, dt) {
    const [x, y] = gehMouth(e);
    c.a = c.a ?? rand(TAU); c.ph = c.ph ?? pick([0, Math.PI]);
    c.a += dt * 0.2 * Math.sin(c.t * 0.8 + c.ph + 0.5);
    tick(c, 'q', 0.4, dt, (i) => { ring(g, e, 'dot', i % 2 ? 'fire' : 'red', x, y, 46, c.a + (i % 2) * TAU / 92, 152); if (i % 2) ring(g, e, 'dot', 'gold', x, y, 40, c.a, 106); pop(g, x, y, 'fire'); audio.danmaku(0); });
    tick(c, 'w', 2.5, dt, (i) => { ring(g, e, 'orb', 'rose', x, y, 14, aim(g, x, y) + (i % 2) * TAU / 28, 92); audio.danmaku(2); }, 1.3);
    return c.t > LONG.rings;
  },
  // ばら撒き：広く撒く弾の雨に、自機ねらいの列が混じる
  spray(g, e, c, dt) {
    const [x, y] = gehMouth(e);
    tick(c, 'q', 0.034, dt, (i) => { fireStg(g, e, i % 3 ? 'dot' : 'rice', pick(['red', 'fire', 'gold']), x, y, Math.PI / 2 + rand(-1.4, 1.4), rand(100, 235)); if (i % 4 === 0) audio.danmaku(1); });
    tick(c, 'w', 1.3, dt, () => { const a = aim(g, x, y); for (const k of [-1, 0, 1]) for (let j = 0; j < 5; j++) fireStg(g, e, 'rice', 'rose', x, y, a + k * 0.21, 218 + j * 24); pop(g, x, y, 'rose'); audio.danmaku(2); }, 0.9);
    return c.t > LONG.spray;
  },
  // 交差弾：左右の口から、逆向きに首を振る扇
  cross(g, e, c, dt) {
    c.ph = c.ph ?? rand(TAU);
    tick(c, 'q', 0.13, dt, (i) => { const th = 0.98 * Math.sin(c.t * 0.95 + c.ph); for (const s of [-1, 1]) { const [x, y] = side(e, s); for (let j = 0; j < 5; j++) fireStg(g, e, 'rice', s < 0 ? 'red' : 'gold', x, y, Math.PI / 2 + s * th + (j - 2) * 0.4, 182); } if (i % 2 === 0) audio.danmaku(1); });
    tick(c, 'w', 2.4, dt, () => { const [x, y] = gehMouth(e); fireStg(g, e, 'big', 'fire', x, y, aim(g, x, y), 128); pop(g, x, y, 'fire'); audio.danmaku(3); }, 1.7);
    return c.t > LONG.cross;
  },
  // 花：逆に回る 2 組の渦が重なって、花びらになる
  flower(g, e, c, dt) {
    const [x, y] = gehMouth(e);
    c.a = c.a ?? rand(TAU);
    tick(c, 'q', 0.125, dt, (i) => { c.a += 0.172; for (let j = 0; j < 6; j++) { fireStg(g, e, 'rice', 'rose', x, y, c.a + (j / 6) * TAU, 225); fireStg(g, e, 'rice', 'fire', x, y, -c.a + (j / 6) * TAU, 225); } if (i % 2 === 0) audio.danmaku(1); });
    tick(c, 'w', 2.1, dt, () => { ring(g, e, 'dot', 'gold', x, y, 28, rand(TAU), 137); audio.danmaku(0); }, 1.4);
    return c.t > LONG.flower;
  },
  // 星形：星の形のまま広がっていく輪が、向きをゆっくり変えながら続く（行ったり来たり）。自機ねらいの星が混じる
  stars(g, e, c, dt) {
    const [x, y] = gehMouth(e), V = 196;
    c.a = c.a ?? -Math.PI / 2; c.ph = c.ph ?? pick([0, Math.PI]);
    c.a += dt * 0.3 * Math.sin(c.t * 0.75 + c.ph + 0.5);
    tick(c, 'q', 0.62, dt, (i) => {
      for (let k = 0; k < 10; k++) { const r0 = k % 2 ? 0.5 : 1, r1 = k % 2 ? 1 : 0.5, a0 = c.a + (k / 10) * TAU, a1 = c.a + ((k + 1) / 10) * TAU; for (let j = 0; j < 6; j++) { const u = j / 6, vx = Math.cos(a0) * r0 * (1 - u) + Math.cos(a1) * r1 * u, vy = Math.sin(a0) * r0 * (1 - u) + Math.sin(a1) * r1 * u; fireStg(g, e, 'dot', i % 2 ? 'gold' : 'red', x, y, Math.atan2(vy, vx), V * Math.hypot(vx, vy)); } }
      pop(g, x, y, 'gold'); audio.danmaku(2);
    });
    tick(c, 'w', 1.05, dt, () => { const a = aim(g, x, y); for (let k = -2; k <= 2; k++) fireStg(g, e, 'star', 'rose', x, y, a + k * 0.3, 214); audio.danmaku(1); }, 0.55);
    return c.t > LONG.stars;
  },
  // うねる道：上から降りる壁に、左右へくねるすき間が 1 本だけ続く
  snake(g, e, c, dt) {
    const A = g.duel.arena, w = A.x1 - A.x0, cx = (A.x0 + A.x1) / 2;
    if (c.ph === undefined) { c.ph = Math.asin(Math.max(-0.95, Math.min(0.95, (g.player.x - cx) / (w * 0.3)))); if (g.player.x > cx) c.ph = Math.PI - c.ph; audio.warning(); }
    tick(c, 'q', 0.175, dt, (i) => {
      const u = Math.max(0, c.t - 0.8), gx = cx + w * 0.3 * Math.sin(u * 0.82 + c.ph), half = c.t < 1.6 ? 78 : 56, n = Math.ceil(w / 31);
      for (let k = 0; k <= n; k++) { const x = A.x0 + 4 + (k / n) * (w - 8); if (Math.abs(x - gx) > half) fireStg(g, e, 'dot', i % 2 ? 'fire' : 'red', x, A.y0 + 4, Math.PI / 2, 205); }
      if (i % 3 === 0) audio.danmaku(1);
    });
    return c.t > LONG.snake;
  },
  // 花火：打ち上げた大玉が弾けて、輪になる
  works(g, e, c, dt) {
    const [x, y] = gehMouth(e), A = g.duel.arena, w = A.x1 - A.x0, h = A.y1 - A.y0, p = g.player;
    tick(c, 'q', 1.3, dt, () => {
      for (let j = 0; j < 3; j++) {
        let tx = 0, ty = 0;
        for (let q = 0; q < 12; q++) { tx = A.x0 + w * ((j + rand(0.15, 0.85)) / 3); ty = A.y0 + h * rand(0.32, 0.72); if (Math.hypot(tx - p.x, ty - p.y) > 175) break; }
        const T = 0.95 + j * 0.12;
        fireStg(g, e, 'big', ['fire', 'rose', 'gold'][j], x, y, Math.atan2(ty - y, tx - x), Math.hypot(tx - x, ty - y) / T, { fuse: T, burst: j });
      }
      pop(g, x, y, 'gold'); audio.danmaku(3);
    });
    tick(c, 'w', 0.8, dt, () => { const a = aim(g, x, y); for (const k of [-1, 1]) for (let j = 0; j < 3; j++) fireStg(g, e, 'rice', 'red', x, y, a + k * 0.12, 200 + j * 26); audio.danmaku(1); }, 0.6);
    return c.t > LONG.works;
  },
  // 発狂：輪と交差弾をいっしょに
  frenzy(g, e, c, dt) {
    const [x, y] = gehMouth(e);
    c.a = c.a ?? rand(TAU); c.ph = c.ph ?? rand(TAU);
    tick(c, 'q', 0.6, dt, (i) => { c.a += 0.13; ring(g, e, 'dot', i % 2 ? 'fire' : 'red', x, y, 30, c.a, 166); pop(g, x, y, 'red'); audio.danmaku(0); });
    tick(c, 'w', 0.17, dt, (i) => { const th = 1.05 * Math.sin(c.t * 1.15 + c.ph); for (const s of [-1, 1]) { const [sx, sy] = side(e, s); for (let j = 0; j < 3; j++) fireStg(g, e, 'rice', s < 0 ? 'rose' : 'gold', sx, sy, Math.PI / 2 + s * th + (j - 1) * 0.62, 204); } if (i % 2 === 0) audio.danmaku(1); });
    tick(c, 'r', 2.6, dt, () => { fireStg(g, e, 'big', 'fire', x, y, aim(g, x, y), 136); audio.danmaku(3); }, 1.2);
    return c.t > LONG.frenzy;
  },
};
// 弾の動き：加速・曲がる・弾ける。囲いの外へ出たら消す
// 囲いの左右と上の壁で、b.bounce 回だけ跳ね返す（下へは抜ける）。どちらの形態でも、毎コマ呼ぶ
export function bounce(g, b) {
  const A = g.duel.arena, w = 11, l = b.x < A.x0 + w, r = b.x > A.x1 - w, u = b.y < A.y0 + w;
  if (!((l && b.vx < 0) || (r && b.vx > 0) || (u && b.vy < 0))) return;
  if (l || r) b.vx = Math.abs(b.vx) * (l ? 1 : -1);
  if (u) b.vy = Math.abs(b.vy);
  b.na = Math.atan2(b.vy, b.vx); b.bounce--;
  g.fx.ring(b.x, b.y, 4, 26, 0.18, COL[b.sc][0], 3);
}
export function stepStg(g, e, dt) {
  const A = g.duel.arena, more = [];
  for (const b of g.ebullets) {
    if (!b.stg) continue;
    if (b.acc || b.turn) { const v = Math.hypot(b.vx, b.vy), w = b.acc ? Math.min(b.acc[1], v + b.acc[0] * dt) : v; b.na += (b.turn || 0) * dt; b.vx = Math.cos(b.na) * w; b.vy = Math.sin(b.na) * w; }
    if (b.fuse > 0 && (b.fuse -= dt) <= 0) { b.life = 0; more.push(b); continue; }
    if (b.bounce > 0) bounce(g, b);
    const m = b.stg === 'big' ? 56 : 24;
    if (b.x < A.x0 - m || b.x > A.x1 + m || b.y > A.y1 + m || b.y < A.y0 - (b.up || 70)) b.life = 0;
  }
  for (const b of more) {
    const a = rand(TAU), col = b.sc, two = { fire: 'gold', rose: 'violet', gold: 'red' }[col] || 'gold';
    ring(g, e, 'dot', col, b.x, b.y, 18, a, 138);
    ring(g, e, 'orb', two, b.x, b.y, 9, a + TAU / 36, 84);
    g.fx.ring(b.x, b.y, 10, 120, 0.35, COL[col][0], 7);
    g.fx.burst(b.x, b.y, COL[col][0], 14, 300, 0.45, 9);
    audio.danmaku(4);
  }
}

// 自機のショット：弾幕の間（第 1 形態と、第 2 形態の wrath）だけ、真上へ撃ち続ける（近くにしか届かないウェポンばかりでも戦えるように。竜の真下にいるほど削れる）。
// 当たった分は、竜の最大 HP の割合で、まとめて当てる。dps は真下に居続けたときの 1 秒ぶん
const SHOT = { gap: 0.085, v: 1350, dx: 7, dps: 0.0038, every: 0.3 };
// STG 風モード（g.stgMode。INTENDED の「ボスから開始」から選ぶ）◆：ウェポンもチャームも持たず、戦いの始めから終わりまで、針と四角弾を同時に撃ち続ける。
// 四角弾は左右から出て、竜へひとりでに曲がっていく（どこにいても当たる、最低保証の分）。needle・seek は、それぞれが当たり続けたときに 1 秒で削る割合（竜の体力を増やす前の。intended.js の STG_FOE）。
// 当て続けても、段ごとの技がひと回りするまでは次へ進まない（intended.js の PACE）。四角弾だけだと 1.4 倍ほどかかる
const STG = { needle: 0.0042, needleGap: 0.05, seek: 0.003, gap: 0.12, v: [360, 980], side: 13, half: 6.5 };
// box：当たる範囲 { x, w 半分の幅, y 下の端, cy・r 四角弾の当たる円 }。fire：撃つか（撃ち終わったあとも、飛んでいる弾は進める）
export function stepShots(g, e, dt, box, fire = true) {
  const D = g.duel, n = e.nd, L = (D.shots ||= []), p = g.player, top = D.arena.y0 - 8, solo = g.stgMode, soft = e.asleep, gap = solo ? STG.needleGap : SHOT.gap;
  const hit = (x, y, k, col) => { n.dent = (n.dent || 0) + k; if (Math.random() < 0.4) g.fx.add(x, y, rand(-120, 120), rand(20, 190), 0.25, rand(6, 12), col, 'dot'); };
  n.gun = (n.gun || 0) - dt;
  if ((fire || solo) && n.gun <= 0) { n.gun = Math.max(n.gun + gap, 0); for (const s of [-1, 1]) L.push({ x: p.x + s * SHOT.dx, y: p.y - 14, on: true }); }
  for (const b of L) {
    b.y -= SHOT.v * dt;
    if (!soft && Math.abs(b.x - box.x) < box.w && b.y < box.y) { b.on = false; hit(b.x, b.y, (solo ? STG.needle : SHOT.dps) * gap * 0.5, '#d8f4ff'); }
    else if (b.y < top) b.on = false;
  }
  D.shots = L.filter((b) => b.on);
  if (solo) seek(g, e, dt, box, hit);
  n.dentT = (n.dentT || 0) - dt;
  if (n.dentT <= 0 && n.dent > 0) { n.dentT = SHOT.every; g.damage(e, (e.maxHp / g.foeHp) * n.dent, { wid: null, fixed: true, pace: true }); n.dent = 0; }
}
// 四角弾：初めは外へ開き、時間がたつほど強く竜へ曲がる
function seek(g, e, dt, box, hit) {
  const D = g.duel, n = e.nd, S = (D.seeks ||= []), p = g.player, A = D.arena;
  n.gun2 = (n.gun2 || 0) - dt;
  if (n.gun2 <= 0) {
    n.gun2 = Math.max(n.gun2 + STG.gap, 0); n.volley = (n.volley || 0) + 1;
    for (const s of [-1, 1]) S.push({ x: p.x + s * STG.side, y: p.y - 4, a: -Math.PI / 2 + s * 0.62, t: 0, on: true });
    if (n.volley % 3 === 1) audio.shoot();
  }
  for (const b of S) {
    b.t += dt;
    if (!e.asleep) { let d = Math.atan2(box.cy - b.y, box.x - b.x) - b.a; d -= TAU * Math.round(d / TAU); const w = (2 + b.t * 26) * dt; b.a += Math.max(-w, Math.min(w, d)); }
    const v = Math.min(STG.v[1], STG.v[0] + b.t * 1500);
    b.x += Math.cos(b.a) * v * dt; b.y += Math.sin(b.a) * v * dt;
    if (!e.asleep && Math.hypot(b.x - box.x, b.y - box.cy) < box.r) { b.on = false; hit(b.x, b.y, STG.seek * STG.gap * 0.5, '#ffffff'); }
    else if (b.t > 4 || b.y < A.y0 - 60 || b.y > A.y1 + 40 || b.x < A.x0 - 60 || b.x > A.x1 + 60) b.on = false;
  }
  D.seeks = S.filter((b) => b.on);
}
export function drawShots(ctx, g) {
  const L = g.duel.shots || [], S = g.duel.seeks || [];
  if (!L.length && !S.length) return;
  const k = thinOf(g);
  if (S.length) {
    // 白い四角（◆）。飛びながら回る
    const path = (h) => { ctx.beginPath(); for (const b of S) { const a = b.t * 7, c = Math.cos(a) * h * Math.SQRT2, s = Math.sin(a) * h * Math.SQRT2; ctx.moveTo(b.x + c, b.y + s); ctx.lineTo(b.x - s, b.y + c); ctx.lineTo(b.x - c, b.y - s); ctx.lineTo(b.x + s, b.y - c); ctx.closePath(); } };
    path(STG.half); ctx.globalAlpha = 0.9 * k; ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.globalCompositeOperation = 'lighter';
  for (const [w, h, c, a] of [[7, 40, '#3f9ad8', 0.4], [2.6, 32, '#e8faff', 0.75]]) { ctx.globalAlpha = a * k; ctx.fillStyle = c; ctx.beginPath(); for (const b of L) { ctx.moveTo(b.x, b.y - h * 0.6); ctx.lineTo(b.x + w / 2, b.y); ctx.lineTo(b.x, b.y + h * 0.4); ctx.lineTo(b.x - w / 2, b.y); ctx.closePath(); } ctx.fill(); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}

// ---------------------------------------------------------------- 描く
// 白い芯・濃い色の縁・黒い外縁。まわりに淡い光
function shape(kind, z) {
  const P = (x, k) => {
    x.beginPath();
    if (kind === 'rice') { x.ellipse(0, 0, 11.5 * k + (k - 1) * 3, 5.6 * k + (k - 1) * 6, 0, 0, TAU); return; }
    if (kind === 'star') { for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, r = (i % 2 ? 5.4 : 12.4) * k; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath(); return; }
    x.arc(0, 0, { dot: 7.4, orb: 12, big: 30 }[kind] * k, 0, TAU);
  };
  void z;
  return P;
}
function stgSprite(kind, col, z) {
  return bakedArt(`stg${kind}${col}`, HALF[kind], z, (x) => {
    const [c, d] = COL[col], P = shape(kind), big = kind === 'big', R = { dot: 7.4, rice: 9, orb: 12, big: 30, star: 11 }[kind];
    const h = x.createRadialGradient(0, 0, R * 0.7, 0, 0, HALF[kind]); h.addColorStop(0, `${c}aa`); h.addColorStop(0.5, `${c}33`); h.addColorStop(1, `${c}00`); x.fillStyle = h; x.fillRect(-HALF[kind], -HALF[kind], HALF[kind] * 2, HALF[kind] * 2);
    x.lineJoin = 'round';
    P(x, 1); x.lineWidth = big ? 5 : 3.4; x.strokeStyle = '#0a0206'; x.stroke();
    if (big) { const q = x.createRadialGradient(0, 0, 4, 0, 0, R); q.addColorStop(0, '#ffffff'); q.addColorStop(0.42, '#fff4e0'); q.addColorStop(0.62, c); q.addColorStop(1, d); x.fillStyle = q; P(x, 1); x.fill(); P(x, 0.985); x.lineWidth = 2.4; x.strokeStyle = '#ffffff'; x.stroke(); return; }
    P(x, 1); x.fillStyle = c; x.fill();
    P(x, 1); x.lineWidth = 1.1; x.strokeStyle = '#ffffff'; x.stroke();
    P(x, 0.56); x.fillStyle = '#ffffff'; x.fill();
  });
}
export function drawStg(ctx, g) {
  const z = g.zoom * g.dpr, L = g.ebullets;
  // 大玉を先に（小さい弾が隠れないように）
  for (const pass of [0, 1]) for (const b of L) {
    if (!b.stg || (b.stg === 'big') === !!pass || !g.inView(b, 40)) continue;
    const s = stgSprite(b.stg, b.sc, z), h = s.half, turn = b.stg === 'rice' || b.stg === 'star';
    if (!turn) { ctx.drawImage(s, b.x - h, b.y - h, h * 2, h * 2); continue; }
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.stg === 'star' ? g.clock * 5 + b.na : b.na); ctx.drawImage(s, -h, -h, h * 2, h * 2); ctx.restore();
  }
}
