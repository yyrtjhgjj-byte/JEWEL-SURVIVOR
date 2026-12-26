// =====================================================================
//  ニーズヘッグ（第5章 STAGE 29）：二幕の戦い。原典でだれにも倒されず、世界の終わりのあと、羽に死者を乗せてまた飛んでくる竜（『巫女の予言』66）。
//  一幕「根の底」：世界樹の根に巻きついて、かじる。かじるリズムがそのまま攻撃になる（段 0 かじる・飛びかかる、段 1 蛇の群れ・毒の奔流）。
//  幕間：一幕の体力が尽きると根が断たれ、世界が燃えて海に沈み、朝が来る。大鷲が自機をさらって空へ上がる（e.nd.cut）。
//  二幕「朝の空」：大鷲の背で、昇ってきた竜と戦う（段 2 羽ばたき・死者の列、段 3 急降下・羽の嵐）。道中で捕まえたリスの数だけ、大鷲の羽の矢が増える。
//  決着：大鷲が竜を貫き、死者が光になって羽を離れ、竜は雲の下の闇へ沈む（nid-scene.js。最後の一行「いまや沈まねばならぬ」）。
//  体は節 e.nd.Q（頭から尾へ）。根に巻く形・浮かぶ形へは寄せ、飛びかかるときは道（e.nd.P）を頭が進んで、体があとを追う。
//  e.nd.c いましている技、e.nd.lv 段
// =====================================================================
import { TAU, rand, randi, pick, chance } from './util.js';
import { audio } from './audio.js';
import { AI } from './enemies.js';
import { bossPic } from './boss-art.js';
import { softSprite, bakedArt } from './render.js';
import { warnLine, routeArrow, hashRng } from './gimmick-kit.js';
import { rubble } from './rubble.js';
import { DRAGON, coinRain, routed, finish, again, showForm, stepShow } from './duel.js';
import { even, tube, headAt, flipFor } from './neck.js';
import { sinking } from './nid-scene.js';

const R0 = 46, N = 66, SP = 9, HW = 27;
const ICE = '#7fdcff', PALE = '#d8f6ff', BILE = '#9fe8b0', DAWN = '#ffd98a', GOLD = '#ffd24a', INK = '#06101a';
// 段の境目（体力の割合）と、段ごとの最低の秒数（[ふつう, BOSS モード]。火力が高くても、技をひととおり見せる）
const EDGE = [0.787, 0.556, 0.334, 0], CUTS = EDGE.slice(0, 3);
// ダメージの通り方：ふだん・急降下で通り過ぎる体・的になる体の節
const SOFT = { body: 1, part: 0.8 };
const PARTS = 3, AWAY = 5000;
// かじる：gap 間隔、fan 木片の数、v 木片の速さ、fall 根のかけら（v 落ち始めの速さ、g だんだん速く、r 当たりの半径）
const GNAW = { gap: 0.66, fan: [7, 8], v: [140, 195], fall: { v: 230, g: 190, r: 27 } };
// 飛びかかる・急降下：T 予告の秒数、v 速さ
const SWOOP = { T: 1.05, v: 980 }, DIVE = { T: 0.95, v: 1150, gap: 52, left: { aim: 0.7, v: 400, clear: 62 } };
// 毒の奔流：T 予告、go 動く秒数、hold 止まっている秒数、w 1 本の幅、D 動く距離、gap 迫るときに残す幅の半分、open 広がるときの始めの間隔の半分、off 自機から安全な所までの距離、gapT 次の予告までの秒数
const VENOM = { T: 1.05, go: 1.75, hold: 0.2, w: 60, D: 235, gap: 60, open: 66, off: [75, 150], next: 2.5 };
const CHOIR = { gap: 1.05, v: 168, hole: 128 };
// 大鷲の加勢：cd 間隔、dmg 羽の矢 1 本（最大 HP の割合）、max リスを数える上限
export const ALLY = { cd: 1.25, dmg: 0.001, max: 8, rush: 3 };
// 幕間の時計：根が断たれる・炎・海・静けさ・朝・竜が昇る・戦い始め
const CUT = { snap: 0.5, fire: 1.3, sea: 2.9, dark: 4.1, dawn: 4.9, rise: 6.3, end: 7.9 };
// 決着の演出（nid-scene.js）の間はゲームの時計が止まるので、絵の動きは、その分 xt を足した時計で動かす
export const now = (g) => g.clock + ((g.duel && g.duel.xt) || 0);
export const big = (e) => e.r / R0;
const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const span = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const stage = (left) => Math.max(0, EDGE.findIndex((x) => left >= x - 1e-6));
const gate = (e) => { e.floor = Math.max(1, Math.round(e.maxHp * EDGE[e.nd.lv])); e.over = 0; e.cuts = CUTS; };
const allies = (g) => Math.min(ALLY.max, g.rush ? ALLY.rush : (g.hazards.s && g.hazards.s.tattle) || 0);
// 自機が動く所（一幕は根の下から）
const field = (g, e) => { const A = g.duel.arena, y0 = A.y0 + (e.nd.lv < 2 ? 320 : 350) * big(e); return { x0: A.x0, x1: A.x1, y0, y1: A.y1, w: A.x1 - A.x0, h: A.y1 - y0 }; };
// 敵弾。kind：0 木片、1 羽、2 死者の魂
const shot = (g, e, x, y, a, v, kind, o) => g.ebullets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: kind === 2 ? 10 : 7, dmg: e.dmg * 0.42, life: 9, color: ICE, nid: kind, na: a, ...o });

// ---------------------------------------------------------------- 体の形
// 根：絵の置き場所と、かじる所
export const rootAt = (A, b) => ({ x: (A.x0 + A.x1) / 2, y: A.y0 - 30 * b, S: 460 * b });
function coilPath(A, b) {
  const R = rootAt(A, b), gx = R.x + R.S * 0.075, gy = R.y + R.S * 0.47, P = [[gx + 104 * b, gy + 4 * b], [gx + 140 * b, gy + 2 * b], [gx + 170 * b, gy - 26 * b], [gx + 158 * b, gy - 66 * b]], back = [0, 0, 0, 0];
  // 根のまわりを、奥・手前と回りながら上へ
  for (let i = 0; i <= 60; i++) { const t = i / 26, th = t * Math.PI * 2, r = 94 * b; P.push([R.x + Math.cos(th) * r + 58 * b * (1 - Math.min(1, t * 2)), gy - 84 * b - t * 100 * b - Math.sin(th) * 64 * b]); back.push(Math.sin(th) > 0 ? 1 : 0); }
  // 間隔をそろえ、奥か手前かを近い点から写す
  const Q = even(P.map((q) => q.slice()), SP * b), B = Q.map(([x, y]) => { let bd = 1e9, k = 0; P.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd) { bd = d; k = back[i]; } }); return k; });
  return { Q, B, gx, gy };
}
export function hoverAt(e, i, t) {
  const n = e.nd, b = big(e), d = i * SP, k = Math.min(1, d / 170);
  return [n.hx + Math.sin(d * 0.0115 - t * 1.7) * 70 * b * k, n.hy - 40 * b - d * 0.56 * b];
}
function setup(g, e) {
  const n = e.nd, A = g.duel.arena, b = Math.max(0.62, Math.min(1, (A.y1 - A.y0) / 960));
  n.lv = n.lv ?? 0;
  e.r = Math.round(R0 * b);
  Object.assign(n, { C: coilPath(A, b), aw: A.W, ah: A.H, pose: n.lv < 2 ? 'coil' : 'hover', P: null, u: 0, c: null, falls: [], brood: [], venom: [], arrows: [], heads: n.heads || [], bite: 0, roar: 0, flap: 0, ally: 1, hurtT: 0, cut: null });
  n.hx = (A.x0 + A.x1) / 2; n.hy = A.y0 + 226 * b;
  n.Q = Array.from({ length: N }, (_, i) => (n.pose === 'coil' ? (n.C.Q[Math.min(i, n.C.Q.length - 1)]).slice(0, 2) : hoverAt(e, i, 0)));
  seat(e);
  if (n.lv > 1) sky(g); else if (!g.duel.decor.length && g.duel.decor0) g.duel.decor = g.duel.decor0;
}
// 当たり判定の中心を、頭に合わせる
function seat(e) {
  const n = e.nd, b = big(e), [x, y] = n.Q[0];
  if (n.pose === 'hover') { e.x = n.hx; e.y = n.hy + 34 * b; } else { const a = headDir(n); e.x = x + Math.cos(a) * 52 * b; e.y = y + Math.sin(a) * 52 * b; }
}
const headDir = (n) => Math.atan2(n.Q[0][1] - n.Q[2][1], n.Q[0][0] - n.Q[2][0]);
// 二幕の空：囲いの炎と財宝をしまう
let open = false;
export function sky(g) { open = true; const d = g.duel; if (d.decor.length) d.decor0 = d.decor; d.decor = []; }

// 体を進める
export function moveBody(g, e, dt) {
  const n = e.nd, b = big(e), T = now(g);
  if (n.pose === 'path') {
    n.u += n.pv * dt;
    const i = Math.min(n.P.length - 1, Math.floor(n.u / 6));
    n.Q[0] = n.P[i].slice(0, 2);
    for (let k = 1; k < N; k++) { const [x0, y0] = n.Q[k - 1], q = n.Q[k], dx = q[0] - x0, dy = q[1] - y0, d = Math.hypot(dx, dy) || 1, s = SP * b; q[0] = x0 + (dx / d) * s; q[1] = y0 + (dy / d) * s; }
    if (i >= n.P.length - 1) n.pathEnd = true;
    return;
  }
  const hov = n.pose === 'hover';
  if (hov) { const A = g.duel.arena, cx = (A.x0 + A.x1) / 2, w = (A.x1 - A.x0) * (n.c && n.c.k === 'storm' ? 0.05 : 0.2), k = Math.min(1, dt * 2.2); n.hx += (cx + Math.sin(T * 0.62) * w - n.hx) * k; n.hy += (A.y0 + (226 + 16 * Math.sin(T * 1.3)) * b - n.hy) * k; }
  const r = 1 - Math.exp(-dt * (n.back ? 5 : 11));
  for (let i = 0; i < N; i++) {
    let t = hov ? hoverAt(e, i, T) : n.C.Q[Math.min(i, n.C.Q.length - 1)], x = t[0], y = t[1];
    if (!hov) { const w = Math.sin(T * 1.6 - i * 0.22) * 3.2 * b * Math.min(1, i / 8); x += w; y += w * 0.4; if (i < 14) { const k = 1 - i / 14; x += (-n.bite * 24 + Math.sin(T * 2.3) * 4) * b * k; y += (Math.sin(T * 1.7) * 3 - n.roar * 10) * b * k; } }
    n.Q[i][0] += (x - n.Q[i][0]) * r; n.Q[i][1] += (y - n.Q[i][1]) * r;
  }
}
// 道をたどって飛ぶ。pts は曲線の通る点
function fly(n, b, pts, v) {
  const Q = n.Q, start = Q[0], C = [start, ...pts], L = [];
  for (let i = 0; i < C.length - 1; i++) { const p0 = C[Math.max(0, i - 1)], p1 = C[i], p2 = C[i + 1], p3 = C[Math.min(C.length - 1, i + 2)]; for (let j = 0; j < 22; j++) { const t = j / 22, t2 = t * t, t3 = t2 * t, f = (k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3); L.push([f(0), f(1)]); } }
  L.push(C[C.length - 1].slice());
  n.P = even(L, 6); n.u = 0; n.pv = v; n.pathEnd = false; n.pose = 'path';
}
// 囲いの外から根を降りてきて、また巻きつく
function recoil(n) { const Q = n.C.Q, m = Q.length - 1; for (let i = 0; i < N; i++) n.Q[i] = [Q[m][0], Q[m][1] - 40 - i * 4]; n.pose = 'coil'; n.back = 0.9; }

// ---------------------------------------------------------------- 毎コマ
function step(g, e, dt) {
  const n = e.nd, p = g.player, A = g.duel.arena;
  if (n.mode !== 'roam') return;
  if (!n.Q) setup(g, e);
  if (!n.cut) stepShow(e, dt);
  // BOSS モードで力の差が大きいときは、残りの段を飛ばす（前半の幕なら、必ず後半の幕が出る）
  if (!n.cut && routed(g, e)) { if (n.lv < 2) curtain(g, e, true); else { clearFight(g, e); finish(g, e); return; } }
  if (A.W !== n.aw || A.H !== n.ah) { const b = Math.max(0.62, Math.min(1, (A.y1 - A.y0) / 960)); e.r = Math.round(R0 * b); n.C = coilPath(A, b); n.aw = A.W; n.ah = A.H; }
  e.air = true; n.z = 1; e.asleep = false; e.vx = e.vy = 0;
  if (n.lv > 1 && !n.song) { n.song = true; audio.playBgm('nidhogg2'); }
  const b = big(e), down = e.breakT > 0;
  n.bite = Math.max(0, n.bite - dt * 4.5); n.roar = Math.max(0, n.roar - dt * 1.2); n.hurtT = Math.max(0, n.hurtT - dt); n.back = Math.max(0, (n.back || 0) - dt);
  n.flap += dt * (n.c && (n.c.k === 'plume' || n.c.k === 'storm') ? 7.5 : 4.2);
  moveBody(g, e, dt); seat(e);
  if (n.cut) { stepCut(g, e, dt); return; }
  // 体に触れる：飛んでいる間だけ
  if (n.pose === 'path' && !n.hurtT) for (let i = 0; i < N; i += 2) { const q = n.Q[i]; if (Math.hypot(q[0] - p.x, q[1] - p.y) < HW * b * 0.8 + p.r * 0.5) { n.hurtT = 0.9; g.hurtPlayer(e.dmg, { src: 'nidhogg' }); break; } }
  stepFalls(g, e, dt); stepBrood(g, e, dt); stepVenom(g, e, dt); stepAlly(g, e, dt);
  stepLeft(g, e, dt);
  // 的：体の節のうち、囲いの中に見えている所
  while (n.heads.length < PARTS) { const t = g.spawnEnemy('nidpart', e.x, e.y); Object.assign(t, { shareTo: e, shareMul: SOFT.part, hp: 1e12, maxHp: 1e12, dmg: 0, air: true, asleep: true }); n.heads.push(t); }
  n.heads.forEach((h, i) => { const q = n.Q[12 + i * 13], on = q[1] > A.y0 + 10 && q[1] < A.y1 && q[0] > A.x0 && q[0] < A.x1; h.asleep = !on; h.x = on ? q[0] : e.x; h.y = on ? q[1] : e.y - AWAY; });
  // 段の境目まで削れたら、すぐ次の段へ進む。飛びかかっている途中なら、体は根へ戻っていく
  if (e.hp <= e.floor && !down) {
    if (n.pose === 'path' && n.lv < 2) { n.pose = 'coil'; n.back = 0.9; n.P = null; }
    if (n.lv === 1) curtain(g, e); else if (n.lv === 3) sinkStart(g, e); else fall(g, e, n.lv + 1);
  }
}
AI.nidpart = (g, e, dt, dist, mv) => { mv.spd = 0; e.vx = e.vy = 0; if (!e.shareTo || !e.shareTo.alive) e.alive = false; };

// 急降下が残した羽（b.left。自機のすぐそば DIVE.left.clear には落とさない）：その場で自機の方へ向きをそろえ、合図で、そのとき自機がいた一点へ一斉に飛ぶ
function stepLeft(g, e, dt) {
  const n = e.nd, p = g.player, L = n.left;
  if (!L) return;
  L.t += dt;
  const K = DIVE.left, over = L.end !== null, aim = over ? L.t - L.end : 0;
  for (const o of g.ebullets) if (o.left === L.id && !o.go) { let d = Math.atan2(p.y - o.y, p.x - o.x) - o.na; d = Math.atan2(Math.sin(d), Math.cos(d)); o.na += d * Math.min(1, dt * (over ? 12 : 3)); o.life = 9; }
  if (!over || aim < K.aim) return;
  for (const o of g.ebullets) if (o.left === L.id) { const a = Math.atan2(p.y - o.y, p.x - o.x); o.go = true; o.na = a; o.vx = Math.cos(a) * K.v; o.vy = Math.sin(a) * K.v; }
  n.left = null;
  audio.whoosh(); g.fx.ring(p.x, p.y, 70, 12, 0.3, ICE, 5);
}
// 根のかけら：かじった振動で、画面の上の外からまっすぐ落ちてくる。床へ抜けるまでずっと当たる
function stepFalls(g, e, dt) {
  const n = e.nd, p = g.player, A = g.duel.arena;
  for (const f of n.falls) {
    f.t += dt;
    if (f.t < 0) continue;
    f.v += GNAW.fall.g * dt; f.y += f.v * dt; f.a += f.w * dt;
    if (Math.random() < dt * 22) g.fx.add(f.x + rand(-14, 14), f.y - 20, rand(-20, 20), rand(-60, 0), 0.5, rand(4, 8), pick(['#8a6c4e', '#dc9a4c', '#4c382a']), 'conf', { g: 200 });
    if (!f.hit && Math.hypot(p.x - f.x, p.y - f.y) < GNAW.fall.r + p.r * 0.5) { f.hit = true; g.hurtPlayer(e.dmg * 0.8, { src: 'nidhogg' }); g.fx.burst(f.x, f.y, '#dc9a4c', 14, 260, 0.5, 10); audio.bomb(); }
  }
  n.falls = n.falls.filter((f) => f.y < A.y1 + 90);
}
// 蛇の群れ：囲いの端から端へ、波を描いて這う
const snakeY = (s, x) => s.y + Math.sin(x * 0.017 + s.ph) * 26;
function stepBrood(g, e, dt) {
  const n = e.nd, p = g.player, A = g.duel.arena;
  for (const s of n.brood) {
    s.t += dt;
    if (s.t < s.T) continue;
    s.d += s.v * dt;
    const hx = s.dir > 0 ? A.x0 - 20 + s.d : A.x1 + 20 - s.d;
    if (!s.hit) for (let i = 0; i < 9; i++) { const x = hx - s.dir * i * 15; if (Math.hypot(p.x - x, p.y - snakeY(s, x)) < 11 + p.r * 0.5) { s.hit = true; g.hurtPlayer(e.dmg * 0.7, { src: 'nidhogg' }); break; } }
  }
  n.brood = n.brood.filter((s) => s.d < A.x1 - A.x0 + 200);
}
// 毒の奔流：ランダムな角度の線（安全な所を通る。向き a がその線と直角）を挟んで、k 0 両側から迫る（通ったあとも流れ続ける）、1 線の両脇から 2 本が離れていく。
// 線を基準にした位置 [始まり, 終わり, 進む向き] で返す。線は、自機からいつも少し離れた所を通るので、立ち止まったままでは当たる
function flows(v, q = Math.max(0, Math.min(1, (v.t - VENOM.T) / VENOM.go))) {
  const far = 1600, W = VENOM.w;
  if (v.k === 0) { const x = VENOM.gap + VENOM.D * (1 - q); return [[-far, -x, 1], [x, far, -1]]; }
  const x = VENOM.open + VENOM.D * q;
  return [[-x - W / 2, -x + W / 2, -1], [x - W / 2, x + W / 2, 1]];
}
const pouring = (v) => v.t >= VENOM.T && v.t < VENOM.T + VENOM.go + VENOM.hold;
const across = (v, x, y) => (x - v.x) * Math.cos(v.a) + (y - v.y) * Math.sin(v.a);
function stepVenom(g, e, dt) {
  const n = e.nd, p = g.player, A = g.duel.arena;
  for (const v of n.venom) {
    v.t += dt; v.ck = Math.max(0, (v.ck || 0) - dt);
    if (!pouring(v)) continue;
    if (!v.on) { v.on = true; audio.splash(); g.fx.shake(6); }
    const s = across(v, p.x, p.y), cs = Math.cos(v.a), sn = Math.sin(v.a);
    for (const [x0, x1, d] of flows(v)) {
      if (!v.ck && s > x0 - p.r * 0.3 && s < x1 + p.r * 0.3) { v.ck = 0.7; g.hurtPlayer(e.dmg * 0.7, { src: 'nidhogg' }); }
      if (Math.random() < dt * 40) { const l = d > 0 ? x1 : x0, m = rand(-420, 420), x = v.x + cs * l - sn * m, y = v.y + sn * l + cs * m; if (x > A.x0 && x < A.x1 && y > A.y0 && y < A.y1) g.fx.add(x, y, cs * d * rand(30, 180), sn * d * rand(30, 180), 0.45, rand(5, 11), pick([BILE, PALE, '#5fc890']), 'dot', { drag: 0.96 }); }
    }
  }
  n.venom = n.venom.filter((v) => v.t < VENOM.T + VENOM.go + VENOM.hold + 0.25);
}
// 大鷲の加勢：羽の矢を束で放つ（二幕だけ）
function stepAlly(g, e, dt) {
  const n = e.nd, p = g.player, b = big(e);
  if (n.lv > 1) {
    n.ally -= dt;
    if (n.ally <= 0) { n.ally = ALLY.cd; const m = 1 + allies(g); for (let i = 0; i < m; i++) { const q = n.Q[randi(0, 22)], w = (i - (m - 1) / 2) * 17; n.arrows.push({ x: p.x + w, y: p.y - 6 + Math.abs(w) * 0.4, tx: q[0] + rand(-20, 20) * b, ty: q[1] + rand(-16, 16) * b, t: -0.03 * i, T: 0.34 }); } audio.shoot(); }
  }
  for (const a of n.arrows) { a.t += dt; if (a.t >= a.T && !a.hit) { a.hit = true; g.fx.burst(a.tx, a.ty, GOLD, 5, 190, 0.35, 9); g.damage(e, e.maxHp * ALLY.dmg, { wid: null, fixed: true, silent: true }); } }
  n.arrows = n.arrows.filter((a) => !a.hit);
}

// ---------------------------------------------------------------- 技。c は { k, t 経った秒数, i 何回目, … }。終わったら true を返す
const CAST = {
  // かじる：ひとかじりごとに木片が散り、2 回に 1 回、根のかけらが自機の上へ落ちてくる
  gnaw(g, e, c) {
    if (c.i >= c.n) return c.t > c.n * GNAW.gap + 0.5;
    if (c.t < 0.35 + c.i * GNAW.gap) return false;
    const n = e.nd, p = g.player, A = g.duel.arena, m = GNAW.fan[Math.min(1, n.lv)], x = n.C.gx + 20 * big(e), y = n.C.gy + 10 * big(e), a0 = Math.atan2(p.y - y, p.x - x) + (c.i % 2 ? 0.5 : 0) * (2.3 / m);
    n.bite = 1;
    for (let i = 0; i < m; i++) { const a = a0 + ((i - (m - 1) / 2) / m) * 2.3; shot(g, e, x, y, a, GNAW.v[(i + c.i) % 2], 0, { sp: rand(-9, 9) }); }
    // 根のかけら：1 つは自機の列、もう 1 つは離れた列
    if (c.i % 2 === 0) { const w = A.x1 - A.x0 - 80, x0 = Math.max(A.x0 + 40, Math.min(A.x1 - 40, p.x)), x1 = A.x0 + 40 + ((x0 - A.x0 - 40 + w * rand(0.3, 0.7)) % w); [x0, x1].forEach((fx, i) => n.falls.push({ x: fx, y: A.y0 - 130, v: GNAW.fall.v, t: -0.25 * i, a: rand(TAU), w: rand(-2.6, 2.6), k: randi(0, 2), hit: false })); }
    for (let i = 0; i < 14; i++) { const a = rand(-0.4, 1.9), v = rand(90, 380); g.fx.add(x, y, Math.cos(a) * v, Math.sin(a) * v - 80, rand(0.4, 0.9), rand(5, 12), pick(['#dc9a4c', '#ffdca0', '#8a4a1c']), 'conf', { g: 640 }); }
    g.fx.shake(7); audio.gnaw(); audio.taiko(0.6);
    c.i++;
    return false;
  },
  // 飛びかかる：根をほどいて、弧を描いて自機を通り、囲いの外から根を降りて戻る
  swoop(g, e, c) {
    const n = e.nd, p = g.player, A = g.duel.arena, b = big(e);
    if (c.i >= c.n) return n.pose === 'coil' && !n.back;
    if (!c.R) {
      if (n.pose !== 'coil' || n.back) return false;
      const s = c.side ?? (c.side = chance(0.5) ? 1 : -1), Q0 = n.Q[0], ex = s > 0 ? A.x0 - 230 : A.x1 + 230;
      c.pts = [[Q0[0] - 40 * b, Q0[1] + 90 * b], [(A.x0 + A.x1) / 2 + s * 200, (Q0[1] + p.y) / 2 + 10], [p.x, p.y], [ex, p.y + Math.max(-260, Math.min(200, A.y1 - 150 - p.y))], [ex - s * 700, p.y]];
      const keep = n.pose; fly(n, b, c.pts, 0); c.R = n.P.filter((_, i) => i % 5 === 0); n.P = null; n.pose = keep;
      c.t0 = c.t; n.roar = 0.8; audio.warning(); audio.roar(0.5);
    }
    if (n.pose === 'coil' && !c.go) { if (c.t - c.t0 < SWOOP.T) return false; c.go = true; fly(n, b, c.pts, SWOOP.v); audio.whoosh(); audio.roar(0.7); g.fx.shake(8); return false; }
    if (n.pose === 'path' && n.pathEnd) { recoil(n); c.R = null; c.go = false; c.side = -c.side; c.i++; }
    return false;
  },
  // 蛇の群れ：一列おきに、左右の端から
  brood(g, e, c) {
    if (c.i >= c.n) return !e.nd.brood.length;
    if (c.t < c.i * 1.35) return false;
    const F = field(g, e), rows = Math.max(3, Math.round(F.h / 92)), P = F.h / rows;
    if (c.o === undefined) { c.o = randi(0, 1); audio.warning(); }
    for (let r = (c.i + c.o) % 2; r < rows; r += 2) e.nd.brood.push({ y: F.y0 + (r + 0.5) * P, dir: ((r >> 1) + c.i) % 2 ? 1 : -1, ph: rand(TAU), v: 330, t: 0, T: 0.85, d: 0, hit: false });
    c.i++;
    return false;
  },
  // 毒の奔流：角度を変えて、迫る・離れるを続けて
  venom(g, e, c) {
    if (c.i >= c.n) return !e.nd.venom.length;
    if (c.t < c.i * VENOM.next) return false;
    const p = g.player, F = field(g, e), L = e.nd.venom;
    // 同じ動きが 3 回続かないように。角度は、前と 35 度以上変える
    const k = c.k2 !== undefined && c.k2 === c.k1 ? 1 - c.k1 : randi(0, 1); c.k2 = c.k1; c.k1 = k;
    let a = rand(TAU); for (let i = 0; i < 12 && c.a !== undefined && Math.abs(Math.sin(a - c.a)) < 0.57; i++) a = rand(TAU); c.a = a;
    // 安全な線は、自機から少し離れた所。囲いの内側に収まる向きを選ぶ
    const d = rand(...VENOM.off); let x = p.x, y = p.y; for (const s of chance(0.5) ? [1, -1] : [-1, 1]) { x = p.x + Math.cos(a) * d * s; y = p.y + Math.sin(a) * d * s; if (x > F.x0 + 60 && x < F.x1 - 60 && y > F.y0 + 30 && y < F.y1 - 60) break; }
    x = Math.max(F.x0 + 70, Math.min(F.x1 - 70, x)); y = Math.max(F.y0 + 30, Math.min(F.y1 - 70, y));
    audio.warning(); e.nd.roar = 0.6;
    L.push({ k, a, x, y, t: 0 });
    c.i++;
    return false;
  },
  // 羽ばたき：左右の翼から、羽の弾が弓なりに広がる
  plume(g, e, c) {
    if (c.i >= c.n) return c.t > c.n * 0.62 + 0.3;
    if (c.t < 0.3 + c.i * 0.62) return false;
    const n = e.nd, p = g.player, b = big(e);
    n.flap = Math.round(n.flap / TAU) * TAU + Math.PI * 0.5;
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = n.hx + s * (60 + i * 32) * b, y = n.hy - (10 + 11 * i) * b, a = Math.atan2(p.y - y, p.x - x) + s * (c.i % 2 ? 0.34 : 0.1) + (i - 2.5) * 0.085 * s; shot(g, e, x, y, a, 128 + 17 * i, 1); }
    audio.whoosh(); g.fx.shake(4);
    c.i++;
    return false;
  },
  // 死者の列：羽から滑り落ちた魂が、横一列で降りてくる。1 か所だけあいている
  choir(g, e, c) {
    if (c.i >= c.n) return c.t > c.n * CHOIR.gap + 1.6;
    if (c.t < 0.3 + c.i * CHOIR.gap) return false;
    const A = g.duel.arena, p = g.player, y = e.nd.hy + 30 * big(e), m = Math.floor((A.x1 - A.x0) / 37);
    if (c.x === undefined) c.x = p.x;
    c.x = Math.max(A.x0 + 80, Math.min(A.x1 - 80, c.x + (c.w || (c.w = chance(0.5) ? 1 : -1)) * rand(80, 135)));
    if (c.x < A.x0 + 90 || c.x > A.x1 - 90) c.w *= -1;
    for (let i = 0; i <= m; i++) { const x = A.x0 + 12 + (i / m) * (A.x1 - A.x0 - 24); if (Math.abs(x - c.x) < CHOIR.hole / 2) continue; shot(g, e, x, y - 50 * Math.sin((i / m) * Math.PI), Math.PI / 2, CHOIR.v, 2, { y: y - 26 * Math.sin((i / m) * Math.PI) }); }
    e.nd.roar = 0.7; audio.choir();
    c.i++;
    return false;
  },
  // 急降下：空の上から斜めに貫く。通ったあとに羽が残り、少しして自機へ向かう
  dive(g, e, c) {
    const n = e.nd, p = g.player, A = g.duel.arena, b = big(e);
    if (c.i >= c.n) { if (n.pose === 'path') { if (!c.up) { c.up = true; const Q = n.Q; n.hx = (A.x0 + A.x1) / 2; n.hy = A.y0 - 340; for (let i = 0; i < N; i++) Q[i] = [n.hx, n.hy - i * SP * b]; n.pose = 'hover'; n.back = 1.1; } return false; } return !n.back; }
    if (!c.R) {
      if (!c.off) { c.off = true; fly(n, b, [[n.hx, n.hy - 60], [n.hx + 120, A.y0 - 200], [n.hx, A.y0 - 900]], 1000); audio.whoosh(); return false; }
      if (!n.pathEnd || n.left) return false;
      const s = c.i % 2 ? 1 : -1, x0 = Math.max(A.x0 + 60, Math.min(A.x1 - 60, p.x + s * rand(150, 260)));
      c.pts = [[x0, A.y0 - 260], [x0, A.y0 - 40], [p.x, p.y], [Math.max(A.x0 - 60, Math.min(A.x1 + 60, 2 * p.x - x0)), A.y1 + 260], [2 * p.x - x0, A.y1 + 900]];
      for (let i = 0; i < N; i++) n.Q[i] = [x0, A.y0 - 300 - i * SP * b];
      fly(n, b, c.pts, 0); c.R = n.P.filter((_, i) => i % 5 === 0); c.t0 = c.t; audio.warning();
      return false;
    }
    if (!c.go) { if (c.t - c.t0 < DIVE.T) return false; c.go = true; n.pv = DIVE.v; c.d = 0; n.left = { id: (n.leftNo = (n.leftNo || 0) + 1), t: 0, end: null }; audio.whoosh(); audio.roar(0.6); return false; }
    c.d += DIVE.v * (1 / 60);
    if (c.d > DIVE.gap && n.left) { c.d -= DIVE.gap; const q = n.Q[8]; if (q[1] > A.y0 + 30 && q[1] < A.y1 - 10) for (const s of [-1, 1]) { const x = q[0] + s * 34; if (Math.hypot(x - p.x, q[1] - p.y) > DIVE.left.clear) shot(g, e, x, q[1], Math.PI / 2 + s, 0, 1, { left: n.left.id, dmg: e.dmg * 0.34 }); } else if (q[1] > A.y1 && n.left.end === null) n.left.end = n.left.t; }
    if (n.pathEnd) { if (n.left && n.left.end === null) n.left.end = n.left.t; c.R = null; c.go = false; c.i++; g.fx.shake(6); }
    return false;
  },
  // 羽の嵐：体を中心に、羽が渦を巻いて広がる
  storm(g, e, c, dt) {
    const n = e.nd, x = n.hx, y = n.hy, A = g.duel.arena;
    c.f = (c.f || 0) - dt;
    while (c.f <= 0) { c.f += 0.115; c.a = (c.a ?? rand(TAU)) + 0.235; for (let i = 0; i < 4; i++) { const a = c.a + (i / 4) * TAU; if (y + Math.sin(a) * 200 > A.y0 - 120) shot(g, e, x, y, a, 142, 1); } }
    if (c.t > (c.j || 0) * 1.4 + 0.9) { c.j = (c.j || 0) + 1; const p = g.player, a = Math.atan2(p.y - y, p.x - x); for (let i = -1; i <= 1; i++) shot(g, e, x, y, a + i * 0.34, 176, 2); audio.whoosh(); }
    return c.t > 4.6;
  },
};
// 技の順番（段ごとに 2 つ）：[次の技までの秒数, 技, 指定]
const PLAN = [
  [[1, 'gnaw', { n: 6 }], [1, 'swoop', { n: 2 }]],
  [[1.1, 'brood', { n: 3 }], [1.1, 'venom', { n: 4 }]],
  [[1, 'plume', { n: 7 }], [1, 'choir', { n: 5 }]],
  [[0.8, 'dive', { n: 3 }], [1.2, 'storm']],
];

AI.nidhogg = (g, e, dt, dist, mv) => {
  const n = e.nd, A = g.duel && g.duel.arena;
  mv.spd = 0;
  if (!n || !A || n.mode === 'cine') return;
  // BOSS モードで次に来るとき：根が降りてきて、体が巻きつく
  if (n.mode === 'air') {
    if (!n.Q) { open = false; setup(g, e); }
    n.t += dt; e.air = e.asleep = true; e.invulnT = 0.2; n.z = 1;
    slide(g, e, 1 + (n.t - 0.7) * 1.25, dt);
    if (n.t < 1.98) return;
    e.asleep = false; e.invulnT = 0;
    e.nd = { mode: 'roam', t: 0, cd: 1.2, x: e.x, y: e.y };
    begin(e, 0);
    return;
  }
  if (!n.Q || n.cut) return;
  n.hold = Math.max(0, (n.hold || 0) - dt);
  if (n.hold > 0) return;
  if (n.c) { n.c.t += dt; if (CAST[n.c.k](g, e, n.c, dt)) n.c = null; return; }
  n.cd -= dt;
  if (n.cd > 0) return;
  if (e.hp <= e.floor) return;
  const plan = PLAN[n.lv], [cd, k, o] = plan[n.i++ % plan.length];
  n.cd = cd;
  n.c = { k, t: 0, i: 0, ...o };
};
function begin(e, lv) {
  open = lv > 1;
  Object.assign(e.nd, { lv, i: 0, c: null, hold: 0, heads: e.nd.heads || [], Q: null, z: 1, song: false });
  e.air = true; e.thick = SOFT.body; e.holdFace = true; e.faceTo = e.face = 1;
  gate(e);
}
// ブレイク：していた技をやめる（飛んでいる間は、飛びきらせる）
function stop(e) {
  const n = e.nd;
  if (!n.Q || n.cut || n.pose === 'path') return;
  n.c = null; n.falls.length = n.brood.length = n.venom.length = 0;
}
// 同じ幕の中で段が進む
function fall(g, e, lv) {
  const n = e.nd;
  n.c = null; n.falls.length = n.brood.length = n.venom.length = 0;
  Object.assign(n, { lv, i: randi(0, 1), hold: 1.6, cd: 0.2, roar: 1.4 });
  gate(e); coinRain(g);
  g.dropPickup('heart', e.x, field(g, e).y0 + 30);
  g.fx.ring(e.x, e.y, 16, 460, 0.8, lv === 1 ? BILE : DAWN, 12); g.fx.ring(e.x, e.y, 10, 230, 0.45, '#ffffff', 7);
  g.fx.shake(20); g.hooks.haptic();
  audio.roar(1); if (lv === 1) audio.gnaw();
}

// ---------------------------------------------------------------- 幕間
function clearFight(g, e) {
  const n = e.nd;
  n.c = n.left = null;
  n.falls.length = n.brood.length = n.venom.length = n.arrows.length = 0;
  for (const h of n.heads) { h.asleep = true; h.y = e.y - AWAY; }
  coinRain(g);
}
let seen = false;
function curtain(g, e, rout) {
  const n = e.nd;
  clearFight(g, e);
  n.cut = { t: 0, done: {}, tap: again(g), rout };
  g.duel.cut = true;
  n.over = e.over || 0;
  audio.stopBgm();
  const c = n.cut, tap = () => { if (g.state === 'over' || !e.nd || e.nd.cut !== c) c.off(); else if (seen && g.state === 'play' && c.t > 0.6) c.tap = true; };
  c.off = () => window.removeEventListener('pointerdown', tap);
  window.addEventListener('pointerdown', tap);
}
function stepCut(g, e, dt) {
  const n = e.nd, c = n.cut, p = g.player, A = g.duel.arena, b = big(e), once = (k, at, fn) => { if (c.t >= at && !c.done[k]) { c.done[k] = true; if (!c.tap) fn(); } };
  c.t = c.tap ? CUT.end : c.t + dt;
  const t = c.t;
  e.invulnT = 0.3; e.asleep = true; p.iT = Math.max(p.iT, 0); g.ebullets.length = 0;
  for (const h of n.heads) { h.asleep = true; h.y = e.y - AWAY; }
  // 海に沈んで暗い間は、武器を止める（真っ暗なのに撃つ音がすると、台なしになる。ユーザーの指定）
  const hush = t > CUT.sea + 0.3 && t < CUT.dawn + 0.5;
  if (hush && !g.duel.hush) g.projs.length = g.areas.length = g.lasers.length = 0;
  g.duel.hush = hush;
  once('bite', 0.1, () => { n.bite = 1; audio.gnaw(); });
  // 根が断たれる
  once('snap', CUT.snap, () => { n.bite = 1; n.snap = now(g); audio.gnaw(); audio.thunder(); audio.bomb(true); g.hooks.haptic(); g.fx.shake(30); g.fx.ring(n.C.gx, n.C.gy, 10, 520, 0.7, '#ffffff', 14); for (let i = 0; i < 70; i++) { const a = rand(TAU), v = rand(120, 700); g.fx.add(n.C.gx, n.C.gy, Math.cos(a) * v, Math.sin(a) * v - 160, rand(0.6, 1.3), rand(6, 16), pick(['#dc9a4c', '#ffdca0', '#8a4a1c', '#4c382a']), 'conf', { g: 700 }); } });
  // 炎
  once('fire', CUT.fire, () => { audio.roar(0.8); audio.whoosh(); });
  if (t > CUT.fire && t < CUT.sea + 0.3) { g.fx.shake(6); for (let i = 0; i < 3; i++) g.fx.add(rand(A.x0, A.x1), A.y1 + 10, rand(-60, 60), rand(-900, -400), rand(0.5, 0.9), rand(8, 18), pick(['#ff7a1c', '#ffb03a', '#ff3a10']), 'dot', { g: -200 }); }
  once('sea', CUT.sea, () => { audio.splash(); audio.whoosh(); g.fx.shake(14); });
  once('cry', CUT.dark + 0.2, () => audio.eagle());
  once('dawn', CUT.dawn, () => { sky(g); n.lv = 2; n.pose = 'hover'; n.song = true; audio.playBgm('nidhogg2'); audio.whoosh(); });
  once('wing', CUT.dawn + 0.5, () => audio.eagle());
  // 竜が下から昇ってくる
  once('rise', CUT.rise, () => { audio.whoosh(); audio.roar(0.6); });
  once('roar', CUT.rise + 0.95, () => { n.roar = 1.5; audio.roar(1); audio.thunder(); g.hooks.haptic(); g.fx.shake(24); g.fx.ring(n.hx, n.hy, 14, 520, 0.7, PALE, 12); });
  if (t < CUT.end) return;
  c.off(); seen = true;
  if (c.tap && !c.done.dawn2) { c.done.dawn2 = true; sky(g); n.lv = 2; n.pose = 'hover'; if (!n.song) { n.song = true; audio.playBgm('nidhogg2'); } }
  // 一幕で止まっていた分は、段の半分まで持ち越す
  const over = Math.min(n.over, e.maxHp * (EDGE[1] - EDGE[2]) * 0.5);
  g.duel.cut = false;
  n.cut = null; n.pose = 'hover'; n.lv = 2; e.asleep = false; e.invulnT = 0;
  Object.assign(n, { i: 0, hold: 0.7, cd: 0.2, ally: 0.8 });
  for (let i = 0; i < N; i++) n.Q[i] = hoverAt(e, i, now(g));
  gate(e);
  if (over > 0) g.damage(e, over, { wid: null, fixed: true, silent: true });
  if (c.rout && again(g)) showForm(e);
  g.dropPickup('heart', p.x, p.y - 60);
}

// ---------------------------------------------------------------- 決着：沈む（ゲームを止めて、nid-scene.js の演出を流す）
function sinkStart(g, e) {
  clearFight(g, e);
  if (again(g)) { finish(g, e); return; }
  sinking(g, e, (x, y, souls) => {
    e.floor = 0; e.invulnT = 0; e.asleep = false;
    e.x = x; e.y = y;
    g.duel.sky = { t: 0, x, y, souls };
    g.damage(e, e.hp * 2 + 9, { wid: null, fixed: true });
  });
}

// ---------------------------------------------------------------- 描く
const V = { z: 1, ex: 0, ey: 0 };
export const view = (g) => Object.assign(V, { z: g.fx.view.z, ex: g.fx.view.ex, ey: g.fx.view.ey });
export const imgs = () => ({ body: bossPic('nidbody'), head: bossPic('nidhead'), face: [bossPic('nidface', 0), bossPic('nidface', 1)], wing: [bossPic('nidwing', 0), bossPic('nidwing', 1)], root: [0, 1, 2].map((i) => bossPic('nidroot', i)), eagle: bossPic('nideagle', 0), ew: bossPic('nideagle', 1) });
const wid = (b) => (u) => HW * b * Math.min(1, (1 - u) * 1.9 + 0.05);
// 翼 1 対。at 付け根、a 体の向き（頭の方）、k 大きさ、open 広げ具合、f 羽ばたき
export function wings(ctx, I, x, y, a, k, spread, f, dead = 0, al = 1) {
  const im = I.wing[dead]; if (!im) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2); ctx.globalAlpha *= al;
  for (const s of [-1, 1]) { ctx.save(); ctx.scale(s * k * (0.84 + 0.16 * Math.cos(f)) * spread, k * (0.94 + 0.06 * Math.sin(f))); ctx.rotate(-0.2 + 0.15 * Math.sin(f) + (1 - spread) * 0.9); ctx.drawImage(im, -60, -520, 1000, 1000); ctx.restore(); }
  ctx.restore();
}
// 体を貼る。from〜to の節だけ。帯は尾から頭へ向かう並びなので、逆順にして渡す
export function drawTube(ctx, g, Q, b, i0, i1, I, back = null) {
  const stp = SP * b, L = [];
  for (let i = N - 1; i >= 0; i--) { const q = Q[i], a = Q[Math.max(0, i - 1)], c = Q[Math.min(N - 1, i + 1)]; L.push([q[0], q[1], Math.atan2(a[1] - c[1], a[0] - c[0])]); }
  const w = wid(b), o = { step: stp, flip: false };
  const run = (a, z) => { if (z > a) tube(ctx, L, I.body, (u) => w(1 - u), V, { ...o, from: N - 1 - z, to: N - 1 - a }); };
  if (!back) { run(i0, i1); return L; }
  // back が渡されたら、その印の節だけ
  let s = -1;
  for (let i = i0; i <= i1 + 1; i++) { const on = i <= i1 && back(i); if (on && s < 0) s = Math.max(i0, i - 1); if (!on && s >= 0) { run(s, Math.min(i1, i)); s = -1; } }
  return L;
}
export function topHead(ctx, I, Q, b) { const a = Math.atan2(Q[0][1] - Q[2][1], Q[0][0] - Q[2][0]); if (I.head) headAt(ctx, I.head, [Q[0][0], Q[0][1], a], [0.2, 0.5], 0, (HW * b) / 0.14, flipFor(a), V); }
function faceAt(ctx, g, I, x, y, b, roar, tilt = 0, al = 1) { const im = I.face[roar > 0.3 ? 1 : 0], S = 440 * b; if (!im) return; ctx.save(); ctx.globalAlpha *= al; ctx.translate(x, y); ctx.rotate(tilt); ctx.drawImage(im, -S * 0.5, -S * 0.3, S, S); ctx.restore(); }

// 根と、巻きついた体（一幕）
export function drawCoil(ctx, g, e, I, al = 1, drop = 0) {
  const n = e.nd, b = big(e), A = g.duel.arena, R = rootAt(A, b), fr = n.snap !== undefined ? 2 : n.lv ? 1 : 0, q = n.snap === undefined ? 0 : Math.min(1, (now(g) - n.snap) / 1.1), sh = n.bite * Math.sin(now(g) * 60) * 3 * b, B = (i) => n.C.B[Math.min(i, n.C.B.length - 1)];
  const free = n.pose === 'path', near = (i) => { const c = n.C.Q[Math.min(i, n.C.Q.length - 1)]; return Math.hypot(n.Q[i][0] - c[0], n.Q[i][1] - c[1]) < 60 * b; }, back = (i) => !free && B(i) && near(i), front = (i) => !back(i);
  ctx.globalAlpha = al;
  if (I.body) drawTube(ctx, g, n.Q, b, 0, N - 1, I, back);
  ctx.globalAlpha = al;
  // たたんだ翼：奥の側
  const sq = n.Q[15];
  const im = I.root[fr];
  if (im) {
    if (q <= 0) ctx.drawImage(im, R.x - R.S / 2 + sh, R.y + drop, R.S, R.S);
    else {
      // かじり切られて、下の半分が倒れて落ちる
      const c = 0.47, H = im.naturalHeight, W = im.naturalWidth;
      ctx.drawImage(im, 0, 0, W, H * c, R.x - R.S / 2, R.y - q * 40 * b, R.S, R.S * c);
      ctx.save(); ctx.globalAlpha = al * (1 - q * q); ctx.translate(R.x, R.y + R.S * c + q * q * 420 * b); ctx.rotate(q * q * 0.7); ctx.drawImage(im, 0, H * c, W, H * (1 - c), -R.S / 2, 0, R.S, R.S * (1 - c)); ctx.restore();
    }
  }
  if (!free && near(15)) wings(ctx, I, sq[0] - 6 * b, sq[1] + 6 * b, -Math.PI / 2 + 0.5, 0.2 * b, 0.62, n.flap * 0.4, 0, al);
  ctx.globalAlpha = al;
  if (I.body) drawTube(ctx, g, n.Q, b, 0, N - 1, I, front);
  if (free) wings(ctx, I, n.Q[9][0], n.Q[9][1], Math.atan2(n.Q[7][1] - n.Q[11][1], n.Q[7][0] - n.Q[11][0]), 0.25 * b, 0.86, n.flap * 1.6, 0, al);
  if (free && I.body) drawTube(ctx, g, n.Q, b, 0, 12, I);
  topHead(ctx, I, n.Q, b);
  ctx.globalAlpha = 1;
}
// 空に浮かぶ姿（二幕）。o：dead 死者のいない翼（1）、al 濃さ、演出用に x, y 場所のずれ・sc 大きさ・rot 回す角度（体のまんなか n.hx, n.hy を軸に）・spread 翼の開き・roar 口・flap 羽ばたき
export function drawHover(ctx, g, e, I, o = {}) {
  const n = e.nd, sc = o.sc ?? 1, rot = o.rot || 0, al = o.al ?? 1, dead = o.dead || 0, b = big(e) * sc, cs = Math.cos(rot) * sc, sn = Math.sin(rot) * sc, ox = n.hx + (o.x || 0), oy = n.hy + (o.y || 0), M = (x, y) => [ox + (x - n.hx) * cs - (y - n.hy) * sn, oy + (x - n.hx) * sn + (y - n.hy) * cs], Q = sc === 1 && !rot && !o.x && !o.y ? n.Q : n.Q.map((q) => M(q[0], q[1])), f = o.flap ?? n.flap, sp = o.spread ?? 1;
  ctx.globalAlpha = al;
  if (n.pose === 'path') { if (I.body) drawTube(ctx, g, Q, b, 0, N - 1, I); ctx.globalAlpha = al; wings(ctx, I, Q[9][0], Q[9][1], Math.atan2(Q[7][1] - Q[11][1], Q[7][0] - Q[11][0]), 0.27 * b, 0.8, n.flap * 1.4, dead); if (I.body) drawTube(ctx, g, Q, b, 0, 12, I); topHead(ctx, I, Q, b); ctx.globalAlpha = 1; return; }
  if (I.body) drawTube(ctx, g, Q, b, 5, N - 1, I);
  ctx.globalAlpha = al;
  wings(ctx, I, Q[6][0], Q[6][1], rot - Math.PI / 2, 0.292 * b, sp, f, dead);
  if (I.body) drawTube(ctx, g, Q, b, 0, 9, I);
  ctx.globalAlpha = al;
  const [fx, fy] = M(n.hx, n.hy - 34 * big(e));
  faceAt(ctx, g, I, fx, fy, b, o.roar ?? n.roar, rot + (rot ? 0 : Math.max(-0.3, Math.min(0.3, (n.hx - g.player.x) * 0.0011))));
  ctx.globalAlpha = 1;
}
// 大鷲を 1 羽。k 大きさ、o：rot 向き（0 が上）、fold 翼のたたみ（0 開く〜1 たたむ）、f 羽ばたき（-1〜1）、al 濃さ
export function eagleAt(ctx, I, x, y, k, o = {}) {
  if (!I.eagle || !I.ew) return;
  const S = 208 * k, f = o.f || 0, d = o.fold || 0;
  ctx.save(); ctx.globalAlpha = o.al ?? 1; ctx.translate(x, y); ctx.rotate(o.rot || 0);
  for (const s of [-1, 1]) { ctx.save(); ctx.translate(s * 12 * k, -14 * k); ctx.scale(s * (0.86 + 0.14 * f) * (1 - 0.42 * d) * S / 1000 * 0.74, S / 1000 * 0.74); ctx.rotate(-0.16 - 0.1 * f + d * 1.12); ctx.drawImage(I.ew, -60, -520, 1000, 1000); ctx.restore(); }
  ctx.drawImage(I.eagle, -S * 0.5, -S * 0.5, S, S);
  ctx.restore(); ctx.globalAlpha = 1;
}
// 大鷲と、その背の自機（鷲は自機の下に描く）
export function drawEagle(ctx, g, I, k = 1, al = 1) {
  const p = g.player, d = g.duel, T = now(g), dt = Math.min(0.05, Math.max(0, T - (d.eck ?? T))); d.eck = T;
  d.ex = d.ex ?? p.x; const vx = dt > 0 ? (p.x - d.ex) / dt : d.evx || 0; d.ex = p.x; d.evx = (d.evx || 0) + (vx - (d.evx || 0)) * 0.12;
  ctx.globalAlpha = 0.28 * al; ctx.fillStyle = '#041018'; ctx.beginPath(); ctx.ellipse(p.x + 26, p.y + 64, 112 * k, 26 * k, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1;
  eagleAt(ctx, I, p.x, p.y + 6, k, { al, rot: Math.max(-0.32, Math.min(0.32, d.evx * 0.0018)), f: Math.sin(T * 5.4) });
}

// 二幕の床：朝の光に照らされた、新しい緑の大地と海。雲が流れていく
const land = () => bakedArt('nidland', 300, 1.2, (x) => {
  const r = hashRng(29, 7, 3), G = x.createLinearGradient(0, -300, 0, 300); [[0, '#0c2c3a'], [0.5, '#103a48'], [1, '#0c2c3a']].forEach(([o, c]) => G.addColorStop(o, c)); x.fillStyle = G; x.fillRect(-300, -300, 600, 600);
  x.lineCap = 'round';
  for (let i = 0; i < 110; i++) { const px = r() * 600 - 300, py = r() * 580 - 290, l = 8 + r() * 22; x.strokeStyle = `rgba(140,216,226,${0.05 + r() * 0.1})`; x.lineWidth = 1.3; x.beginPath(); x.moveTo(px - l, py); x.quadraticCurveTo(px, py + 4, px + l, py); x.stroke(); }
  // 島：岸の白波・砂・草地・山なみ・森・川。上下左右の端をまたぐものは、反対の端にも描く
  for (const [cx, cy, R, sd] of [[-196, -160, 104, 1], [172, 46, 128, 4], [-150, 178, 80, 9], [236, -232, 62, 13], [6, -258, 34, 15], [-26, 84, 28, 21], [40, 236, 40, 27]]) for (const ox of [0, 600, -600]) for (const oy of [0, 600, -600]) {
    const X0 = cx + ox, Y0 = cy + oy, far = R * 1.7;
    if (X0 - far > 300 || X0 + far < -300 || Y0 - far > 300 || Y0 + far < -300) continue;
    const q = hashRng(sd, 3, 1), W = Array.from({ length: 9 }, (_, i) => [q() * TAU, (0.17 - i * 0.012) * (0.4 + q() * 0.6) / (1 + i * 0.42)]), edge = (a) => { let u = 1; W.forEach(([p, m], i) => { u += m * Math.sin(a * (i + 1) + p); }); return R * u; }, rim = (k, g = 0) => { x.beginPath(); for (let i = 0; i < 90; i++) { const a = (i / 90) * TAU, d = edge(a) * k + g; x.lineTo(X0 + Math.cos(a) * d, Y0 + Math.sin(a) * d * 0.9); } x.closePath(); };
    for (const [k, g, c] of [[1, 17, 'rgba(120,200,214,0.12)'], [1, 10, 'rgba(170,232,236,0.24)'], [1, 4.5, '#8a7c58'], [1, 0, '#1c4a34'], [0.78, 0, '#22583a']]) { rim(k, g); x.fillStyle = c; x.fill(); }
    rim(0.96); x.save(); x.clip();
    // 山：朝日の当たる右上を明るく
    if (R > 70) for (let i = 0; i < 5; i++) { const a = -0.7 + i * 0.36, d = R * 0.42, mx = X0 + Math.cos(a + 2.6) * d * 0.7 + (i - 2) * R * 0.13, my = Y0 + (i % 2) * R * 0.12 - R * 0.12, h = R * (0.2 + q() * 0.12); x.fillStyle = '#16302c'; x.beginPath(); x.moveTo(mx - h, my + h * 0.7); x.lineTo(mx, my - h); x.lineTo(mx + h * 0.9, my + h * 0.7); x.closePath(); x.fill(); x.fillStyle = '#6a8a6a'; x.beginPath(); x.moveTo(mx, my - h); x.lineTo(mx + h * 0.9, my + h * 0.7); x.lineTo(mx + h * 0.1, my + h * 0.5); x.lineTo(mx + h * 0.16, my); x.closePath(); x.fill(); x.fillStyle = '#e8d8a8'; x.beginPath(); x.moveTo(mx, my - h); x.lineTo(mx + h * 0.3, my - h * 0.42); x.lineTo(mx + h * 0.08, my - h * 0.5); x.lineTo(mx - h * 0.16, my - h * 0.36); x.closePath(); x.fill(); }
    for (let i = 0; i < R * 2.2; i++) { const a = q() * TAU, d = Math.sqrt(q()) * R * 0.98, s = 2.6 + q() * 4.6, X = X0 + Math.cos(a) * d, Y = Y0 + Math.sin(a) * d * 0.9; if (R > 70 && Math.hypot(X - X0, Y - Y0 + R * 0.1) < R * 0.36) continue; x.fillStyle = 'rgba(4,18,16,0.55)'; x.beginPath(); x.arc(X - 1.6, Y + 2, s, 0, TAU); x.fill(); x.fillStyle = ['#174030', '#23603a', '#357a42', '#a89048'][Math.floor(q() * 3.16)]; x.beginPath(); x.arc(X, Y, s, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,226,150,0.16)'; x.beginPath(); x.arc(X + s * 0.3, Y - s * 0.34, s * 0.5, 0, TAU); x.fill(); }
    if (R > 70) for (const [w, c] of [[5, '#0c2c3a'], [2.6, '#7ac8d8']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(X0 + R * 0.06, Y0 + R * 0.06); x.bezierCurveTo(X0 + R * 0.4, Y0 + R * 0.3, X0 - R * 0.2, Y0 + R * 0.5, X0 + R * 0.12, Y0 + R * 1.2); x.stroke(); }
    x.restore();
  }
});
export function drawSky(ctx, g, k = 1) {
  const C = g.cam || g.player, w = g.viewW + 80, h = g.viewH + 80, x0 = C.x - w / 2, y0 = C.y - h / 2, T = now(g), c = land(), S = Math.max(w, 640), off = (T * 74) % S;
  ctx.globalAlpha = k;
  for (let y = y0 - S + off; y < y0 + h; y += S) ctx.drawImage(c, C.x - S / 2, y, S, S + 1);
  // 朝日：上から差す金の光
  const G = ctx.createLinearGradient(0, y0, 0, y0 + h); G.addColorStop(0, 'rgba(255,186,88,0.46)'); G.addColorStop(0.3, 'rgba(255,140,84,0.17)'); G.addColorStop(0.62, 'rgba(8,24,44,0.3)'); G.addColorStop(1, 'rgba(4,12,28,0.62)'); ctx.fillStyle = G; ctx.fillRect(x0, y0, w, h);
  // 雲：3 つの高さで、手前ほど速い
  const n = g.ultraMode ? 7 : 15;
  for (let i = 0; i < n; i++) { const z = 0.6 + (i % 3) * 0.45, sp = 100 + 150 * z, H = h + 460, y = y0 - 230 + ((i * 397.3 + T * sp) % H), x = x0 + ((i * 211.7) % 1000) / 1000 * w, R = 92 * z; ctx.globalAlpha = k * (0.13 + 0.045 * (i % 3)); ctx.drawImage(softSprite(i % 4 ? '#eaf4ff' : '#ffe2b0'), x - R * 1.9, y - R * 0.7, R * 3.8, R * 1.4); ctx.drawImage(softSprite('#ffffff'), x - R * 0.6, y - R * 0.5, R * 1.8, R * 0.9); }
  ctx.globalAlpha = 1;
}
// 一幕の床：凍った泉の底。根の間に、青白い目がまばらに光る
function under(ctx, g, e) {
  const n = e.nd, A = g.duel.arena, b = big(e);
  if (n.lv > 1) { drawSky(ctx, g); return; }
  const T = now(g), G = ctx.createRadialGradient((A.x0 + A.x1) / 2, A.y0 + 250 * b, 40, (A.x0 + A.x1) / 2, A.y0 + 330 * b, 760); G.addColorStop(0, 'rgba(60,150,190,0.26)'); G.addColorStop(0.5, 'rgba(14,44,66,0.34)'); G.addColorStop(1, 'rgba(2,8,16,0.7)');
  ctx.fillStyle = G; ctx.fillRect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
  for (let i = 0; i < 9; i++) { const u = ((i * 0.618 + 0.13) % 1), v = ((i * 0.7548 + 0.31) % 1), x = A.x0 + 30 + u * (A.x1 - A.x0 - 60), y = A.y0 + (0.42 + v * 0.55) * (A.y1 - A.y0), on = Math.max(0, Math.sin(T * 0.7 + i * 2.1)); if (on < 0.2) continue; ctx.globalAlpha = 0.34 * on; for (const s of [-1, 1]) { ctx.drawImage(softSprite(ICE), x + s * 6 - 7, y - 7, 14, 14); } } ctx.globalAlpha = 1;
  if (n.cut) cutFloor(ctx, g, n.cut);
}
// 幕間の床：炎 → 海 → 闇
function cutFloor(ctx, g, c) {
  const C = g.cam || g.player, w = g.viewW + 80, h = g.viewH + 80, x0 = C.x - w / 2, y0 = C.y - h / 2, y1 = C.y + h / 2, T = now(g), t = c.t, f = smooth(span(t, CUT.fire, CUT.fire + 1.2));
  if (f <= 0 || t > CUT.dark + 0.2) return;
  const G = ctx.createLinearGradient(0, y0, 0, y1); G.addColorStop(0, `rgba(40,6,2,${0.9 * f})`); G.addColorStop(1, `rgba(190,40,6,${0.9 * f})`); ctx.fillStyle = G; ctx.fillRect(x0, y0, w, h);
  // 炎の舌を、奥から手前へ 4 段
  [[1.05, 120, '#4a0c04', '#8a1a06', 3.1], [0.86, 104, '#a01c04', '#e8460c', 4.3], [0.62, 88, '#e8500c', '#ff9a24', 5.6], [0.36, 70, '#ff8a14', '#ffc850', 7.1]].forEach(([k, a, c0, c1, sp], L) => {
    const top = y1 - h * k * f, q = ctx.createLinearGradient(0, top - a, 0, top + a * 2.4), n = 4 + L, W = w / n; q.addColorStop(0, c0); q.addColorStop(1, c1); ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(x0 - W * 2, y1); ctx.lineTo(x0 - W * 2, top + a * 0.7);
    // 舌 1 本：ふくらんだ根もとから、片側へなびいて細くとがる
    for (let i = -2; i <= n; i++) { const X = x0 + (i + 0.5 * (L % 2)) * W, H = a * (0.9 + 0.5 * Math.sin(T * sp + i * 2.3 + L)), sw = W * (0.34 + 0.2 * Math.sin(T * sp * 0.6 + i * 1.7)); ctx.bezierCurveTo(X + W * 0.02, top + a * 0.1, X + W * 0.42, top + a * 0.1, X + sw + W * 0.24, top - H); ctx.bezierCurveTo(X + W * 0.62, top - H * 0.3, X + W * 1.04, top + a * 0.05, X + W, top + a * 0.7); }
    ctx.lineTo(x0 + w + W * 2, y1); ctx.closePath(); ctx.fill();
  });
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.2 * f; ctx.drawImage(softSprite('#ff8a1c'), x0 - w * 0.2, y1 - h * 0.5, w * 1.4, h * 0.8); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// 幕間の、手前にかぶさるもの（海・闇・朝の光）
function cutOver(ctx, g, c) {
  const C = g.cam || g.player, w = g.viewW + 80, h = g.viewH + 80, x0 = C.x - w / 2, y0 = C.y - h / 2, T = now(g), t = c.t, s = smooth(span(t, CUT.sea, CUT.dark));
  if (s > 0 && t < CUT.dawn + 0.9) {
    const al = 1 - smooth(span(t, CUT.dawn, CUT.dawn + 0.9)), y = y0 + h * (1 - 1.1 * s); ctx.globalAlpha = al;
    [[-54, '#2a7a94', '#0c3a54', 26, 2.6], [-24, '#1c5c7a', '#082a42', 20, 3.4], [10, '#124460', '#041a2c', 15, 4.4]].forEach(([d, c0, c1, a, sp], L) => {
      const q = ctx.createLinearGradient(0, y + d - 30, 0, y + d + h * 0.6), path = (o) => { for (let i = 0; i <= 40; i++) { const u = i / 40; ctx.lineTo(x0 + u * w, y + d + o + Math.sin(u * (9 + L * 3) + T * sp + L) * a + Math.sin(u * (23 + L * 5) - T * sp * 1.3) * a * 0.4); } }; q.addColorStop(0, c0); q.addColorStop(1, c1); ctx.fillStyle = q; ctx.beginPath(); ctx.moveTo(x0, y0 + h * 2); path(0); ctx.lineTo(x0 + w, y0 + h * 2); ctx.closePath(); ctx.fill();
      for (const [o, lw, al2] of [[0, 7, 0.85], [15, 2.4, 0.4], [30, 1.6, 0.22]]) { ctx.beginPath(); path(o); ctx.lineWidth = lw; ctx.strokeStyle = `rgba(214,244,250,${al2})`; ctx.stroke(); }
    });
    ctx.fillStyle = `rgba(2,6,14,${0.9 * smooth(span(t, CUT.sea + 0.7, CUT.dark + 0.3))})`; ctx.fillRect(x0, y0, w, h); ctx.globalAlpha = 1;
  }
  // 夜明けの光：地平から金の帯が広がる
  const d = span(t, CUT.dark + 0.4, CUT.dawn + 1.2); if (d > 0 && d < 1) { const a = Math.sin(d * Math.PI), G = ctx.createLinearGradient(0, y0, 0, y0 + h * 0.8); G.addColorStop(0, `rgba(255,226,150,${0.85 * a})`); G.addColorStop(0.4, `rgba(255,150,80,${0.4 * a})`); G.addColorStop(1, 'rgba(255,120,60,0)'); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = G; ctx.fillRect(x0, y0, w, h); ctx.globalCompositeOperation = 'source-over'; }
}

// 弾：木片・羽・死者の魂（game.js の代わりに描く）
const chip = (z, v) => bakedArt(`nidchip${v}`, 14, z, (x) => { const P = [[[-11, -3], [2, -6], [11, 0], [1, 5], [-10, 3]], [[-10, -5], [6, -3], [11, 2], [-3, 6], [-9, 2]]][v], f = () => { x.beginPath(); P.forEach((q) => x.lineTo(...q)); x.closePath(); }; x.lineJoin = 'round'; f(); x.lineWidth = 6; x.strokeStyle = '#000'; x.stroke(); f(); x.lineWidth = 3.4; x.strokeStyle = '#fff'; x.stroke(); f(); const G = x.createLinearGradient(-8, -6, 6, 6); G.addColorStop(0, '#ffe8b8'); G.addColorStop(0.5, '#f0a040'); G.addColorStop(1, '#a04a10'); x.fillStyle = G; x.fill(); });
export const quill = (z) => bakedArt('nidquill', 20, z, (x) => { const f = () => { x.beginPath(); x.moveTo(18, 0); x.quadraticCurveTo(4, -9, -13, -4); x.lineTo(-18, 0); x.lineTo(-13, 4); x.quadraticCurveTo(4, 9, 18, 0); x.closePath(); }; x.lineJoin = 'round'; f(); x.lineWidth = 6; x.strokeStyle = '#000'; x.stroke(); f(); x.lineWidth = 3.2; x.strokeStyle = '#fff'; x.stroke(); f(); const G = x.createLinearGradient(-16, 0, 18, 0); G.addColorStop(0, '#0c1430'); G.addColorStop(0.55, '#3a5cc0'); G.addColorStop(1, '#a8e0ff'); x.fillStyle = G; x.fill(); x.strokeStyle = 'rgba(216,240,255,0.9)'; x.lineWidth = 1.4; x.beginPath(); x.moveTo(-17, 0); x.lineTo(14, 0); x.stroke(); });
export const ghost = (z) => bakedArt('nidsoul', 24, z, (x) => { const f = () => { x.beginPath(); x.moveTo(0, -14); x.bezierCurveTo(13, -14, 13, 2, 9, 7); x.quadraticCurveTo(6, 12, 3, 17); x.quadraticCurveTo(1, 13, -2, 18); x.quadraticCurveTo(-5, 12, -9, 7); x.bezierCurveTo(-13, 2, -13, -14, 0, -14); x.closePath(); }; x.lineJoin = 'round'; f(); x.lineWidth = 6.4; x.strokeStyle = '#000'; x.stroke(); f(); x.lineWidth = 3.6; x.strokeStyle = '#fff'; x.stroke(); f(); const G = x.createLinearGradient(0, -14, 0, 16); G.addColorStop(0, '#f4ffff'); G.addColorStop(0.5, '#8fdcf0'); G.addColorStop(1, '#2a6aa0'); x.fillStyle = G; x.fill(); x.fillStyle = '#06121e'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * 4.4, -4, 2.6, 3.6, s * 0.2, 0, TAU); x.fill(); } x.beginPath(); x.ellipse(0, 4, 2.2, 3.2, 0, 0, TAU); x.fill(); });
export function drawNid(ctx, g) {
  const z = g.zoom * g.dpr, C = [chip(z, 0), chip(z, 1)], q = quill(z), s = ghost(z), T = now(g);
  ctx.globalCompositeOperation = 'lighter';
  for (const b of g.ebullets) if (b.nid !== undefined && g.inView(b, 20)) { const R = b.nid === 2 ? 26 : 19; ctx.globalAlpha = 0.5; ctx.drawImage(softSprite(b.nid ? ICE : '#ff9a3a'), b.x - R, b.y - R, R * 2, R * 2); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const b of g.ebullets) {
    if (b.nid === undefined || !g.inView(b, 24)) continue;
    const c = b.nid === 0 ? C[b.sp > 0 ? 1 : 0] : b.nid === 1 ? q : s, a = b.nid === 0 ? T * b.sp : b.nid === 1 ? b.na : Math.sin(T * 4 + b.x * 0.05) * 0.16;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a); ctx.drawImage(c, -c.half, -c.half, c.half * 2, c.half * 2); ctx.restore();
  }
}
const chunk = (z, v) => bakedArt(`nidchunk${v}`, 46, z, (x) => { const r = hashRng(v + 5, 9, 2), P = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU, d = 26 + r() * 13; return [Math.cos(a) * d * 1.12, Math.sin(a) * d * 0.86]; }), f = () => { x.beginPath(); P.forEach((q) => x.lineTo(...q)); x.closePath(); }; x.lineJoin = 'round'; f(); x.lineWidth = 8; x.strokeStyle = '#000'; x.stroke(); f(); x.lineWidth = 4.4; x.strokeStyle = '#ffe2b0'; x.stroke(); f(); const G = x.createLinearGradient(-26, -22, 22, 24); G.addColorStop(0, '#c89a68'); G.addColorStop(0.5, '#6a4a30'); G.addColorStop(1, '#241810'); x.fillStyle = G; x.fill(); x.save(); f(); x.clip(); for (let i = 0; i < 9; i++) { x.strokeStyle = i % 2 ? 'rgba(20,10,4,0.7)' : 'rgba(255,220,160,0.35)'; x.lineWidth = 2.4; const y = -30 + i * 7.4; x.beginPath(); x.moveTo(-44, y + 8); x.quadraticCurveTo(0, y - 6, 44, y + 6); x.stroke(); } x.restore(); });

// 奔流の線を縦の軸にした座標で描く（囲いの中だけ）
function inFlow(ctx, A, v, fn) { ctx.save(); ctx.beginPath(); ctx.rect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0); ctx.clip(); ctx.translate(v.x, v.y); ctx.rotate(v.a); fn(); ctx.restore(); ctx.globalAlpha = 1; }
// 攻撃の上・自機の下
function warnDraw(ctx, e, w, g) {
  const n = e.nd, c = g.duel.cine, I = imgs(), b = big(e), A = g.duel.arena, T = now(g);
  if (!n.Q) setup(g, e);
  view(g);
  if (c || n.mode === 'air') { const t = c ? c.t : 1 + (n.t - 0.7) * 1.25; if (c) n.roar = c.roar * 1.4; arrival(ctx, g, e, t, I); return; }
  if (n.cut) { drawCut(ctx, g, e, I); return; }
  // 予告：飛ぶ道
  const q = n.c; if (q && q.R && !q.go) routeArrow(ctx, q.R, Math.min(1, (q.t - q.t0) / (SWOOP.T * 0.55)), 1, q.t - q.t0 + 0.01, HW * 2.1 * b, ICE, INK);
  // 毒の奔流の予告：流れる所を塗り、これから通る所に、進む向きの矢印を並べて流す
  for (const v of n.venom) if (v.t < VENOM.T) inFlow(ctx, A, v, () => {
    const k = Math.min(1, v.t / 0.2), a = flows(v, 0), z = flows(v, 1);
    a.forEach(([x0, x1, d], i) => {
      const [y0, y1] = z[i], s0 = Math.min(x0, y0), s1 = Math.max(x1, y1), e0 = d > 0 ? x1 : x0;
      ctx.fillStyle = BILE; ctx.globalAlpha = 0.13 * k; ctx.fillRect(s0, -1600, s1 - s0, 3200); ctx.globalAlpha = (0.32 + 0.14 * Math.sin(v.t * 14)) * k; ctx.fillRect(x0, -1600, x1 - x0, 3200); ctx.globalAlpha = 1;
      ctx.beginPath(); ctx.moveTo(e0, -1600); ctx.lineTo(e0, 1600); warnLine(ctx, BILE, k, w * 0.8);
      for (let row = -5; row <= 5; row++) for (let j = 0; j < 4; j++) { const u = (j + (v.t * 1.9) % 1) / 4, x = e0 + d * (14 + u * (VENOM.D - 20)), y = row * 128, al = k * Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.6; ctx.beginPath(); ctx.moveTo(x, y - 22); ctx.lineTo(x + d * 20, y); ctx.lineTo(x, y + 22); ctx.lineJoin = 'round'; warnLine(ctx, '#d8ffe4', al || 0, w * 1.1); }
    });
  });
  // 蛇の通り道
  for (const s of n.brood) if (s.t < s.T) { const k = s.t / s.T, L = A.x1 - A.x0; ctx.beginPath(); for (let i = 0; i <= 26; i++) { const x = A.x0 + (i / 26) * L * 1; if (s.dir > 0 ? i / 26 > k * 1.2 : 1 - i / 26 > k * 1.2) continue; ctx.lineTo(x, snakeY(s, x)); } ctx.lineCap = 'round'; ctx.setLineDash([2, 13]); ctx.strokeStyle = '#000'; ctx.lineWidth = 9; ctx.stroke(); ctx.strokeStyle = ICE; ctx.lineWidth = 5; ctx.stroke(); ctx.setLineDash([]); const x = s.dir > 0 ? A.x0 + 12 : A.x1 - 12; ctx.globalCompositeOperation = 'lighter'; for (const o of [-6, 6]) ctx.drawImage(softSprite(ICE), x - 12, snakeY(s, x) + o - 12, 24, 24); ctx.globalCompositeOperation = 'source-over'; }
  if (n.lv < 2) drawCoil(ctx, g, e, I); else { drawHover(ctx, g, e, I); drawEagle(ctx, g, I); }
  // 蛇
  for (const s of n.brood) if (s.t >= s.T) { const hx = s.dir > 0 ? A.x0 - 20 + s.d : A.x1 + 20 - s.d, path = () => { ctx.beginPath(); for (let i = 0; i < 10; i++) { const x = hx - s.dir * i * 15; ctx.lineTo(x, snakeY(s, x)); } }; ctx.lineCap = ctx.lineJoin = 'round'; for (const [lw, col] of [[22, '#000'], [18, '#e8f8ff'], [14, '#16305c'], [7, '#4a86c8']]) { path(); ctx.lineWidth = lw; ctx.strokeStyle = col; ctx.stroke(); } const y = snakeY(s, hx); ctx.fillStyle = '#16305c'; ctx.strokeStyle = '#e8f8ff'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.ellipse(hx + s.dir * 7, y, 15, 11, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; for (const o of [-4.6, 4.6]) { ctx.beginPath(); ctx.arc(hx + s.dir * 11, y + o, 2.7, 0, TAU); ctx.fill(); } }
  // 毒の奔流
  for (const v of n.venom) if (v.t >= VENOM.T) inFlow(ctx, A, v, () => {
    const k = Math.min(1, (v.t - VENOM.T) / 0.14) * Math.min(1, (VENOM.T + VENOM.go + VENOM.hold + 0.25 - v.t) / 0.25);
    for (const [x0, x1, d] of flows(v)) {
      const lead = d > 0 ? x1 : x0, W = Math.min(x1 - x0, 560), a0 = d > 0 ? lead - W : lead;
      ctx.globalAlpha = k; ctx.fillStyle = '#0c4a38'; ctx.fillRect(x0, -1600, x1 - x0, 3200);
      // 先頭ほど明るい
      const G = ctx.createLinearGradient(lead - d * Math.min(W, 78), 0, lead, 0); G.addColorStop(0, 'rgba(60,170,120,0)'); G.addColorStop(0.55, '#5fc890'); G.addColorStop(0.86, '#d8ffe4'); G.addColorStop(1, '#5fc890'); ctx.fillStyle = G; ctx.fillRect(a0, -1600, W, 3200);
      ctx.lineCap = 'round'; const m = Math.round(W / 9);
      for (let i = 0; i < m; i++) { const u = (i * 0.618) % 1, y = -900 + ((i * 337 + T * (900 + 260 * u)) % 1800), x = a0 + 6 + u * (W - 12); ctx.strokeStyle = i % 3 ? 'rgba(150,232,186,0.6)' : 'rgba(240,255,246,0.8)'; ctx.lineWidth = 2 + 2 * u; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 70 + 70 * u); ctx.stroke(); }
    }
  });
}
// 自機より上
function over(ctx, g, e) {
  const n = e.nd, z = g.zoom * g.dpr;
  if (!n.Q) return;
  if (n.cut) { cutOver(ctx, g, n.cut); return; }
  // 毒の奔流の前縁と、進む向き（武器の光に埋もれないように、上にも描く）
  for (const v of n.venom) if (pouring(v)) inFlow(ctx, g.duel.arena, v, () => { const go = v.t < VENOM.T + VENOM.go; for (const [x0, x1, d] of flows(v)) { const x = d > 0 ? x1 : x0; ctx.beginPath(); ctx.moveTo(x, -1600); ctx.lineTo(x, 1600); warnLine(ctx, '#e8fff0', 1, 1.1); if (go) for (let i = -5; i <= 5; i++) { const y = i * 128, o = x + d * (10 + 8 * Math.sin(now(g) * 9)); ctx.beginPath(); ctx.moveTo(o, y - 17); ctx.lineTo(o + d * 16, y); ctx.lineTo(o, y + 17); warnLine(ctx, '#e8fff0', 1, 1); } } });
  // 根のかけら：落ちる筋と、縁の光で目立たせる
  for (const f of n.falls) if (f.t > 0) { const c = chunk(z, f.k), G = ctx.createLinearGradient(0, f.y - 150, 0, f.y); G.addColorStop(0, 'rgba(255,176,90,0)'); G.addColorStop(1, 'rgba(255,190,110,0.5)'); ctx.fillStyle = G; ctx.fillRect(f.x - 20, f.y - 150, 40, 150); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7; ctx.drawImage(softSprite('#ff9a3a'), f.x - 56, f.y - 56, 112, 112); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.a); ctx.drawImage(c, -c.half * 0.92, -c.half * 0.92, c.half * 1.84, c.half * 1.84); ctx.restore(); }
  // 大鷲の羽の矢
  ctx.globalCompositeOperation = 'lighter';
  for (const a of n.arrows) if (a.t > 0) { const k = a.t / a.T, x = a.x + (a.tx - a.x) * k, y = a.y + (a.ty - a.y) * k, q = Math.atan2(a.ty - a.y, a.tx - a.x); ctx.save(); ctx.translate(x, y); ctx.rotate(q); for (const [l, h, col] of [[46, 7, '#ff9a1c'], [34, 4.4, GOLD], [22, 2.2, '#ffffff']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-l, 0); ctx.quadraticCurveTo(0, -h, 14, 0); ctx.quadraticCurveTo(0, h, -l, 0); ctx.fill(); } ctx.restore(); }
  ctx.globalCompositeOperation = 'source-over';
}
export function drawSouls(ctx, g, L) {
  const c = ghost(g.zoom * g.dpr);
  for (const o of L) { const k = Math.min(1, o.t / 0.4), y = o.y - o.v * o.t - 40 * o.t * o.t, x = o.x + Math.sin(o.t * 2.4 + o.ph) * 22; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8 * k; ctx.drawImage(softSprite(DAWN), x - 34, y - 34, 68, 68); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = k; ctx.drawImage(c, x - c.half * 0.8, y - c.half * 0.8, c.half * 1.6, c.half * 1.6); }
  ctx.globalAlpha = 1;
}
// 幕間の竜と鷲
function drawCut(ctx, g, e, I) {
  const n = e.nd, t = n.cut.t, A = g.duel.arena, b = big(e);
  if (t < CUT.dark) { drawCoil(ctx, g, e, I, 1 - smooth(span(t, CUT.fire + 0.6, CUT.sea + 0.4))); return; }
  if (t < CUT.dawn) return;
  // 大鷲が下から自機をさらう
  const k = smooth(span(t, CUT.dawn + 0.35, CUT.dawn + 1.15)); if (k > 0) drawEagle(ctx, g, I, 0.3 + 0.7 * k, k);
  // 竜：下の雲の中の小さな影から、羽ばたいて昇ってくる
  const r = span(t, CUT.rise, CUT.rise + 0.95); if (r <= 0) return;
  const S = 0.16 + 0.84 * smooth(r) + 0.16 * Math.sin(r * Math.PI), y = A.y1 + 120 + (n.hy - A.y1 - 120) * smooth(r);
  drawHover(ctx, g, e, I, { sc: S, y: y - n.hy, al: Math.min(1, r * 3) });
}
// 登場：闇の中で、かり、かり、と音がして木片が落ちる → 根に沿って体が降りてくる → 目が灯る
function slide(g, e, t, dt) {
  const n = e.nd, k = smooth(span(t, 1.0, 2.5)), m = n.C.Q.length - 1;
  for (let i = 0; i < N; i++) { const j = Math.min(m, i + (1 - k) * m); const a = Math.floor(j), f = j - a, q = n.C.Q[a], r = n.C.Q[Math.min(m, a + 1)]; n.Q[i] = [q[0] + (r[0] - q[0]) * f, q[1] + (r[1] - q[1]) * f - (1 - k) * i * 3]; }
  seat(e);
  for (const at of [0.4, 0.75, 1.1]) if (t >= at && (n.nib ?? -1) < at) { n.nib = at; audio.gnaw(); for (let i = 0; i < 9; i++) g.fx.add(n.C.gx + rand(-10, 30), n.C.gy, rand(-120, 160), rand(-160, 60), rand(0.5, 0.9), rand(4, 9), pick(['#dc9a4c', '#ffdca0', '#8a4a1c']), 'conf', { g: 620 }); }
}
function arrival(ctx, g, e, t, I) {
  const n = e.nd, k = smooth(span(t, 0.5, 1.6)), z = g.zoom * g.dpr;
  // 二幕の陸と弾の絵は、暗いうちに描いておく（夜明けの瞬間に描くと引っかかる）
  if (!n.warm) { n.warm = true; land(); chip(z, 0); chip(z, 1); quill(z); ghost(z); for (let i = 0; i < 3; i++) chunk(z, i); }
  if (k <= 0) return;
  drawCoil(ctx, g, e, I, k);
}
// 倒したあと：雲が閉じ、朝の光の中を魂が昇っていく
function after(ctx, g, dt) {
  const s = g.duel.sky;
  if (!s) return;
  if (g.boss && g.boss.alive) { g.duel.sky = null; return; }
  s.t += dt;
  drawSouls(ctx, g, s.souls.map((o) => { o.t += dt; return o; }));
  const A = g.duel.arena, k = Math.min(1, s.t / 1.2);
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5; i++) { const x = A.x0 + ((i + 0.5) / 5) * (A.x1 - A.x0), G = ctx.createLinearGradient(0, A.y0 - 120, 0, A.y1); G.addColorStop(0, `rgba(255,226,150,${0.3 * k})`); G.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(x - 20, A.y0 - 140); ctx.lineTo(x + 20, A.y0 - 140); ctx.lineTo(x + 120, A.y1); ctx.lineTo(x + 10, A.y1); ctx.closePath(); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
}

DRAGON.nidhogg = {
  glow: '#0a2438', floor: ['50,130,170', '8,28,44'], own: true, stage,
  get wall() { return open ? ['#ffcf7a', '#ffffff', '#fff2cc'] : ['#1c6a9a', '#7fdcff', '#d8f6ff']; },
  get dark() { return open ? 0.3 : 0.62; },
  get fire() { return open ? 0.3 : 1; },
  at: (A) => A.y0 + 214 * Math.max(0.62, Math.min(1, (A.y1 - A.y0) / 960)),
  mouth: (e) => (e.nd && e.nd.C && e.nd.lv < 2 ? [e.nd.C.gx + 20, e.nd.C.gy] : [e.x, e.y]),
  decor: (z, v) => rubble('hvergelmir', z, v, 1), begin, fall, stop, step, under, over, after, warn: warnDraw,
  cine(g, e, t, dt) { if (!e.nd.Q) { open = false; setup(g, e); } slide(g, e, t, dt); },
  die(g, e) { const c = e.nd.cut; if (c && c.off) c.off(); g.duel.hush = g.duel.cut = false; audio.clink(1); },
  // 倒したあとも、空と鷲は残す（床と自機の下）
  gone(ctx, g) { if (open) { drawSky(ctx, g); drawEagle(ctx, g, imgs()); } },
  // 自動プレイ
  avoid(g, side, v) {
    const e = g.boss, n = e.nd, p = g.player, A = g.duel.arena;
    if (!n.Q) return;
    const c = n.c, F = field(g, e), away = (x, y, r, f) => { const d = Math.hypot(p.x - x, p.y - y); if (d < r) { v[0] += ((p.x - x) / (d || 1)) * f; v[1] += ((p.y - y) / (d || 1)) * f; } };
    if (c && c.R) for (let i = 0; i < c.R.length; i += 3) { const q = c.R[i]; if (Math.hypot(q[0] - p.x, q[1] - p.y) < 80) { const r = c.R[Math.min(c.R.length - 1, i + 1)]; side(q[0], q[1], Math.atan2(r[1] - q[1], r[0] - q[0]), 80); break; } }
    if (n.pose === 'path') for (let i = 0; i < N; i += 6) away(n.Q[i][0], n.Q[i][1], 90, 0.25);
    for (const f of n.falls) if (!f.hit && f.y < p.y + 20 && Math.abs(f.x - p.x) < 58) v[0] += (p.x < f.x ? -1 : 1) * 0.35;
    for (const s of n.venom) { const u = across(s, p.x, p.y), f = s.k === 0 || Math.abs(u) < 42 ? Math.max(-1, Math.min(1, -u / 40)) : Math.sign(u); v[0] += Math.cos(s.a) * f * 0.5; v[1] += Math.sin(s.a) * f * 0.5; }
    for (const s of n.brood) if (Math.abs(p.y - snakeY(s, p.x)) < 44) v[1] += (p.y < snakeY(s, p.x) ? -1 : 1) * 0.4;
    if (n.left && n.left.end !== null) v[0] += (p.x < (A.x0 + A.x1) / 2 ? 1 : -1) * 0.45;
    if (c && c.k === 'choir' && c.x !== undefined) v[0] += Math.max(-1, Math.min(1, (c.x - p.x) / 60)) * 0.5;
    if (p.y > F.y0 + 210) v[1] -= 0.06;
    if (p.x < A.x0 + 40 || p.x > A.x1 - 40) v[0] += p.x < (A.x0 + A.x1) / 2 ? 0.1 : -0.1;
  },
};
