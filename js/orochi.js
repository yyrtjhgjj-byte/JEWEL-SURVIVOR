// =====================================================================
//  ヤマタノオロチ（第5章 STAGE 28）：囲いの奥に、山のような体。八つの首が、囲いの外から回り込んで門を破ってくる（自機が囲まれる）。
//  首は 1 本ずつ動かして描くので、いつ数えても 8 本。体力は 4 段に区切り、1 段につき技は 2 つ、首は 2 本ずつ落ちる。
//  段の終わりは『古事記』の筋のとおり：区切りまで削ると体力が止まり、攻撃がやんで、酒樽が 1 つ落ちてくる。左右の首が自機を狙うので、樽の近くへ誘うと、
//  首は樽で止まって飲み、酔って眠る（弱点）。眠った首には十拳剣が落ちて、斬り落とす。首が落ちるのはこのときだけ。
//  斬ったときのダメージは、道中で開けた樽の数で増える（hazards5.js の BREW）。
//  段 0 首の噛みつきと櫛の歯、段 1 ほおずきの灯と首の薙ぎ、段 2 嵐の中の八本の尾と吸い込み、段 3 首と尾の格子・灯の雨。
//  段 3 は長く、半分まで削ると、尾に当たった十拳剣の刃が欠けて草薙剣が出る。拾えば決着：剣が次々に斬りつけ（e.nd.rush）、最後の大斬りで倒れる。
//  e.nd.N 八つの首、e.nd.G 床を走る首と尾、e.nd.c いましている技（s は同時に走らせる技）、e.nd.lv 段、e.nd.fin 段の終わりの流れ。酒樽は g.duel.vats
// =====================================================================
import { TAU, rand, randi, pick } from './util.js';
import { audio } from './audio.js';
import { AI } from './enemies.js';
import { bossPic } from './boss-art.js';
import { softSprite, starSprite, bakedArt } from './render.js';
import { inBeam, warnLine, paintTaru } from './gimmick-kit.js';
import { vatTip } from './nest-tut.js';
import { rubble } from './rubble.js';
import { DRAGON, coinRain, turn, routed, finish, quick } from './duel.js';
import { HOME, BODY, pose, even, tube, risen, headAt, flipFor } from './neck.js';

// 大きさの基準（e.r がこの値のとき、体の絵の幅が BODY）。囲いの低い画面では小さくする
const R0 = 78, BC = 0.58;
const RED = '#ff5a34', GOLD = '#ffd24a', BLOOD = '#e0241c', LAMP = '#ff7a2a', RAIN = '#a8d0ff', JADE = '#b8ffe4';
// ダメージの通り方：山のような体・伸びきった首・眠った首
const SOFT = { body: 0.9, stay: 1.4, sleep: 2.3 };
// 噛みつき：w 首の幅、T 予告の秒数（段ごと）、out 突き出す・hit 当たる・stay 伸びきっている・back 戻る秒数
const BITE = { w: 74, T: [1.05, 1, 0.95, 0.86], out: 0.13, hit: 0.24, stay: 0.95, back: 0.42 };
// 段の境目（体力の割合。体力バーの区切り e.cuts にもなる）と、首が落ちる組（左右から 1 本ずつ）
const EDGE = [0.89, 0.74, 0.596, 0], CUTS = EDGE.slice(0, 3);
// 最後の段で草薙剣が出る所（段の半分）
const HALF = 0.298;
const PAIRS = [[0, 3], [4, 7], [1, 6], [2, 5]];
// 段の終わり：aim 首が狙いをつける秒数（2 回目からは again）、lock 狙いが止まってから突き出すまで、near 樽からこの距離に首の通り道があれば飲む、drink 飲む秒数、
// sleep 眠ってから剣が現れるまで、hang 剣が上に現れてから落ち始めるまで、cut・per 斬られたときのダメージ（最大 HP の割合。体力が止まっていた間の分を足す）と、
// 道中で開けた樽 1 つごとに増える分（max まで。BOSS モードは rush 個ぶん）、into 1 回で次の段へ食い込める深さ（段の長さの割合。段を飛ばさないため）、
// burst 止めた分がこれ（最大 HP の倍数。[ふつう, BOSS モード]）を超えたら、草薙剣の出る所まで一気に進む
export const SAKE = { aim: 1.7, again: 1.25, lock: 0.38, near: 66, drink: 0.8, sleep: 0.75, hang: 0.42, cut: 0.045, per: 0.011, max: 8, rush: 3, into: 0.5, burst: [5, 1] };
// 草薙剣の連撃：R 斬る範囲（始め・終わり）、n 振る回数（[ふつう, BOSS モード]）、cd 間隔（始め・終わり。だんだん速くなる）、keep 最後の大斬りまで残す体力（始めの割合）、rest 大斬りの前の間
const SWORD = { R: [190, 300], n: [34, 16], cd: [0.21, 0.095], keep: 0.14, rest: 0.5 };
const GULP = { T: 0.9, dur: 3.3, half: 0.36, w: 0.34, pull: 116 };
const HEADS = 4, AWAY = 5000;

const big = (e) => e.r / R0;
// 自機が歩ける所の上の端（体の手前）と、技の届くあいている床
const foot = (e) => e.y + 108 * big(e);
const field = (g, e) => { const A = g.duel.arena; return { x0: A.x0, x1: A.x1, y0: e.y + 176 * big(e), y1: A.y1, w: A.x1 - A.x0, h: A.y1 - (e.y + 176 * big(e)) }; };
const wide = (g) => g.duel.arena.x1 - g.duel.arena.x0 > 760;
const mouth = (e) => [e.x, e.y - 20 * big(e)];
const shot = (g, e, x, y, a, v, o) => g.ebullets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, dmg: e.dmg * 0.5, life: 9, color: LAMP, ...o });
// 血の代わりに散る、赤いほおずきの皮
const petals = (g, x, y, n, v, a0 = null) => { for (let i = 0; i < n; i++) { const a = a0 === null ? rand(TAU) : a0 + rand(-0.7, 0.7), q = rand(0.25, 1) * v; g.fx.add(x + rand(-10, 10), y + rand(-10, 10), Math.cos(a) * q, Math.sin(a) * q - v * 0.22, rand(0.7, 1.4), rand(6, 13), pick(['#ff4a2a', BLOOD, '#8a0a10', '#ff9a5a']), 'conf', { g: 420, drag: 0.97 }); } };

// ---------------------------------------------------------------- 首
const live = (n) => n.N.filter((q) => !q.cut);
// 残りの体力（割合）→ 段。境目ちょうどは、まだ前の段（酒樽が落ちてくるところ）
const stage = (left) => Math.max(0, EDGE.findIndex((x) => left >= x - 1e-6));
// 構えている首の骨（揺れ・ブレイクの垂れ・吸い込みの構えを足す）
function rest(g, e, q) {
  const n = e.nd, T = g.clock, b = big(e), H = q.H, d = n.droop || 0, k = q.g ? q.k : 0;
  let ox = Math.sin(T * 1.1 + q.ph) * 9 * b, oy = Math.cos(T * 0.86 + q.ph * 1.3) * 8 * b + d * (H.row ? 150 : 26) * b, oa = Math.sin(T * 0.8 + q.ph * 0.7) * 0.12;
  if (d) oa += turn(Math.PI / 2 + (H.h[0] < 0 ? 0.35 : -0.35), H.a) * d;
  if (n.roar) { ox += Math.sign(H.h[0]) * 12 * n.roar * b; oy -= (H.row ? 16 : 4) * n.roar * b; }
  if (k) { ox += (q.g.x - e.x - H.h[0] * b - ox) * k; oy += (q.g.y - e.y - H.h[1] * b - oy) * k; oa += (turn(q.g.a, H.a) - oa) * k; }
  return pose(H, e.x, e.y, b, ox, oy, oa, g.ultraMode ? 14 : 9);
}
const headOf = (g, e, q) => { const L = rest(g, e, q); return L[L.length - 1]; };
// 床を走る首・尾：[x, y] から a の向きへ len。いまの長さは len × u
const tip = (L, k = 1) => [L.x + Math.cos(L.a) * L.len * L.u * k, L.y + Math.sin(L.a) * L.len * L.u * k];
const lying = (L) => L.q && !L.q.cut && (L.st === 'drink' || L.st === 'sleep' || L.st === 'slash' || L.st === 'sweep' || (L.st === 'go' && L.t >= L.out));
// 使える首を 1 本：出てくる側の首から
const free = (n, side) => { let best = null, bs = -1; for (const q of n.N) { if (q.cut || q.st !== 'home') continue; const s = ((q.H.h[0] < 0 ? -1 : 1) === side ? 2 : 0) + Math.random(); if (s > bs) { bs = s; best = q; } } return best; };
// 門から突き出す。o：{ x, y, a, len, T, stay, side, tail 尾を使う, sweep 薙ぎ }。使える首がなければ尾が代わりをする
function thrust(g, e, o) {
  const n = e.nd, q = o.tail ? null : o.q || free(n, o.side), L = { q, x: o.x, y: o.y, a: o.a, len: o.len, w: BITE.w * Math.max(0.8, big(e)), t: 0, T: o.T, out: o.out || BITE.out, stay: o.stay ?? BITE.stay, st: 'warn', fin: !!o.fin, u: 0, hit: false, s: rand(TAU), sweep: o.sweep || null, ck: 0 };
  if (q) {
    q.st = 'out'; q.t = 0;
  }
  n.G.push(L);
  return L;
}
// 首が落ちる。L は床に出ているとき
function sever(g, e, q, L) {
  const n = e.nd;
  if (q.cut) return;
  const [x, y, a] = L ? [...tip(L, 0.8), L.a] : headOf(g, e, q), low = !!L || !q.H.row, fall = Math.max(foot(e) + 46, y);
  q.cut = true; q.st = 'dead'; q.g = null; q.cutT = 0;
  if (L) { L.st = 'off'; L.t = 0; }
  n.bits.push({ x, y, a, vx: rand(-150, 150), vy: rand(-420, -260), va: rand(-5, 5), t: 0, low, face: q.i % 2 });
  petals(g, x, y, 34, 460);
  g.fx.ring(x, y, 10, 210, 0.4, '#ffffff', 9); g.fx.ring(x, y, 8, 130, 0.5, BLOOD, 7);
  for (let i = 0; i < 9; i++) g.dropPickup('coin', x + rand(-34, 34), fall + rand(0, 34), randi(3, 7));
  g.fx.shake(15);
  g.hooks.haptic();
  audio.slash(); audio.bomb(true);
}
// ---------------------------------------------------------------- 毎コマ（ブレイク中も動く）
function setup(g, e) {
  const n = e.nd, A = g.duel.arena, h = A.y1 - A.y0, k = Math.max(0.6, Math.min(1, h / 960)), left = 8 - 2 * (n.lv ?? (n.lv = 0));
  e.r = Math.round(R0 * k);
  e.x = n.hx = (A.x0 + A.x1) / 2; e.y = n.hy = place(A);
  Object.assign(n, { N: HOME.map((H, i) => ({ i, H, st: 'home', t: 0, ext: 1, ph: i * 1.73, k: 0, g: null, cut: false, cutT: 9 })), G: [], bits: [], S: [], lamps: [], heads: n.heads || [], droop: 0, roar: 0, sword: null, fin: null });
  // 途中から始まるとき：もう落ちている首（外側から）
  for (const i of PAIRS.flat().slice(0, 8 - left)) n.N[i].cut = true, n.N[i].st = 'dead';
  g.duel.vats = [];
  n.quick = quick(g);
  gate(e);
}
// 段の終わりで体力を止める所。最後の段は、草薙剣が出る所（quick：最終ボス連戦では剣を出さず、止めずにそのまま倒しきる。0 にしないと、HP 1 で止まって倒れない）
const gate = (e) => { const { lv, quick: q } = e.nd; e.floor = lv === 3 && q ? 0 : Math.max(1, Math.round(e.maxHp * (lv === 3 ? HALF : EDGE[lv]))); e.over = 0; e.cuts = CUTS; };
const sips = (g) => (g.rush ? SAKE.rush : Math.min(SAKE.max, (g.hazards.s && g.hazards.s.opens) || 0));
// 構える高さ：囲いの上の端から。首の角が、画面の上の表示にかかりすぎない所
const place = (A) => A.y0 + 172 * Math.max(0.6, Math.min(1, (A.y1 - A.y0) / 960));
function step(g, e, dt) {
  const n = e.nd, p = g.player, d = g.duel;
  if (n.mode !== 'roam') return;
  if (!n.N) setup(g, e);
  if (routed(g, e)) { stop(e); n.fin = null; finish(g, e); return; }
  e.air = true; n.z = 1; e.asleep = false;
  e.x = n.hx; e.y = n.hy; e.vx = e.vy = 0;
  if (d.arena.W !== n.aw || d.arena.H !== n.ah) { if (n.aw) { e.x = n.hx = (d.arena.x0 + d.arena.x1) / 2; e.y = n.hy = place(d.arena); } n.aw = d.arena.W; n.ah = d.arena.H; }
  // 山のような体には登れない。落とし物も、歩ける所まで転がり出る
  const fy = foot(e), hw = 205 * big(e), side = wide(g), inside = (o, r) => o.y < fy + r && (!side || Math.abs(o.x - e.x) < hw + r);
  if (inside(p, p.r)) { if (side && hw - Math.abs(p.x - e.x) < fy - p.y) p.x = e.x + Math.sign(p.x - e.x || 1) * (hw + p.r); else p.y = fy + p.r; }
  for (const k of g.pickups) if (!k.vac && inside(k, 34)) k.y += (fy + 46 - k.y) * Math.min(1, dt * 7);
  const down = e.breakT > 0;
  const doze = down ? 1 : n.fin && (n.fin.st === 'sleep' || n.fin.st === 'cut') ? 0.56 : 0;
  n.droop += (doze - n.droop) * Math.min(1, dt * (down ? 7 : 4));
  n.roar = Math.max(0, n.roar - dt * 1.4);
  for (const q of n.N) {
    q.t += dt; if (q.cut) q.cutT += dt;
    if (q.st === 'out') { q.ext = Math.max(0, q.ext - dt / 0.34); if (!q.ext) q.st = 'gone'; } else if (q.st === 'in') { q.ext = Math.min(1, q.ext + dt / 0.42); if (q.ext >= 1) q.st = 'home'; }
    q.k += ((q.g ? 1 : 0) - q.k) * Math.min(1, dt * 7);
  }
  for (const v of g.duel.vats) stepVat(g, v, dt);
  g.duel.vats = g.duel.vats.filter((v) => !(v.gone > 0.7));
  stepLimbs(g, e, dt);
  stepLamps(g, e, dt);
  stepFin(g, e, dt);
  if (!e.alive) return;
  stepSword(g, e, dt);
  for (const s of n.S) { s.t += dt; if (!s.done && s.t >= s.T) { s.done = true; s.fn && s.fn(); } }
  n.S = n.S.filter((s) => s.t < s.T + 0.5);
  for (const b of n.bits) { b.t += dt; b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt; }
  n.bits = n.bits.filter((b) => b.t < 1.3);
  // 的を、床に出ている頭へ。眠っている頭を先に、あとは近いものから
  while (n.heads.length < HEADS) { const t = g.spawnEnemy('orochihead', e.x, e.y); Object.assign(t, { shareTo: e, shareMul: SOFT.stay, weak: true, hp: 1e12, maxHp: 1e12, dmg: 0, air: true, asleep: true }); n.heads.push(t); }
  const S = n.G.filter(lying).map((L) => { const [x, y] = tip(L, L.st === 'sweep' ? 0.92 : 0.84), z = L.st === 'sleep' || L.st === 'slash'; return { x, y, z, d: Math.hypot(x - p.x, y - p.y) - (z ? 4000 : 0) }; });
  for (const q of n.N) if (q.g && q.k > 0.9) { const [x, y] = headOf(g, e, q); S.push({ x, y, z: false, d: Math.hypot(x - p.x, y - p.y) }); }
  S.sort((a, b) => a.d - b.d);
  n.heads.forEach((h, i) => { const s = S[i]; h.asleep = !s; h.x = s ? s.x : e.x; h.y = s ? s.y : e.y - AWAY; h.shareMul = s && s.z ? SOFT.sleep : SOFT.stay; });
}
AI.orochihead = (g, e, dt, dist, mv) => { mv.spd = 0; e.vx = e.vy = 0; if (!e.shareTo || !e.shareTo.alive) e.alive = false; };

// 段の終わり：酒樽が落ちてくる → 左右の首が自機を狙う（樽の近くへ誘うと、樽に食いつく）→ 飲む → 眠る → 十拳剣が落ちて、首が 2 本落ちる
function stepVat(g, v, dt) {
  const was = v.t; v.t += dt;
  if (was < 0.42 && v.t >= 0.42) { g.fx.ring(v.x, v.y + 12, 10, 110, 0.34, '#fff2d0', 8); g.fx.shake(9); g.hooks.haptic(); audio.taiko(1); for (let i = 0; i < 18; i++) g.fx.add(v.x + rand(-22, 22), v.y + 18, rand(-210, 210), rand(-190, -40), 0.6, rand(6, 13), '#c8a878', 'dot', { g: 420 }); }
  if (v.gone !== undefined) v.gone += dt;
}
function stepFin(g, e, dt) {
  const n = e.nd, p = g.player, d = g.duel, F = field(g, e);
  if (!n.fin) {
    if (n.quick) {
      // 最終ボス連戦：酒樽を出さず、区切りまで削れたらすぐ首が落ちる
      if (n.lv === 3 || e.hp > e.floor || e.breakT > 0) return;
      for (const i of PAIRS[n.lv]) sever(g, e, n.N[i], null);
      fall(g, e, n.lv + 1);
      return;
    }
    if (n.sword || e.hp > e.floor || e.breakT > 0 || n.hold > 0) return;
    if (n.lv === 3) { unsheathe(g, e); return; }
    // 攻撃をやめて、弾を片づける
    stop(e); coinRain(g);
    n.fin = { st: 'drop', t: 0, H: [] };
    n.roar = 0;
    d.vats = [{ x: (F.x0 + F.x1) / 2, y: F.y0 + F.h * 0.46, t: -0.35, full: true }];
    audio.whoosh();
    return;
  }
  const f = n.fin, v = d.vats[0];
  f.t += dt;
  e.breakLock = Math.max(e.breakLock || 0, 0.3);
  if (f.st === 'drop') {
    if (f.t < 1.05) return;
    f.st = 'aim'; f.t = 0;
    // この段で落ちる 2 本。左右の門から 1 本ずつ
    f.H = PAIRS[n.lv].map((i, j) => ({ q: n.N[i], side: j ? 1 : -1, L: null, cd: j * 0.25, n: 0 }));
    vatTip(g, v);
    return;
  }
  if (f.st === 'aim') {
    for (const h of f.H) {
      if (h.L && h.L.st === 'gone') h.L = null;
      if (h.L) { if (h.L.st === 'warn') aim(g, h, v); continue; }
      h.cd -= dt;
      if (h.cd > 0 || h.q.st !== 'home') continue;
      const x = h.side < 0 ? F.x0 - 34 : F.x1 + 34, y = Math.max(F.y0 + 20, Math.min(F.y1 - 40, v.y + h.side * 46));
      h.L = thrust(g, e, { q: h.q, fin: true, x, y, a: 0, len: 200, T: h.n ? SAKE.again : SAKE.aim, stay: 0.35, side: h.side });
      h.cd = 0.45; h.n++;
      aim(g, h, v);
      audio.warning();
    }
    if (f.H.every((h) => h.L && h.L.st === 'drink')) { f.st = 'drink'; f.t = 0; }
  } else if (f.st === 'drink') {
    if (f.t < SAKE.drink) return;
    f.st = 'sleep'; f.t = 0; f.T = SAKE.sleep + SAKE.hang;
    // 眠っている間は体力が動く（次の段の途中まで）
    e.floor = Math.max(1, Math.round(e.maxHp * deep(n.lv))); v.full = false;
    for (const h of f.H) { h.L.st = 'sleep'; h.L.t = 0; h.L.T = f.T; }
    g.fx.text(v.x, v.y - 62, '酔いつぶれた', { size: 30, color: '#ffe6b0', stroke: 'rgba(70,20,0,0.9)', life: 1.3, vy: -26, crit: true, pri: true });
  } else if (f.st === 'sleep') {
    if (f.t < SAKE.sleep) return;
    // 剣が上に現れて光り、落ちてくる
    f.st = 'cut'; f.t = 0;
    audio.clink(0.9);
    f.H.forEach((h, j) => { const [x, y] = tip(h.L, 0.5); n.S.push({ kind: 'sword', x, y, t: -SAKE.hang - 0.11 * j, T: 0.26, a: h.L.a, big: true, hang: true, fn: () => { h.L.st = 'slash'; sever(g, e, h.q, h.L); if (j) behead(g, e); } }); });
  }
}
// 首の狙い：自機を追い、突き出す少し前に止まる。通り道が樽の近くなら、樽に食いつく
function aim(g, h, v) {
  const L = h.L, p = g.player;
  if (L.t > L.T - SAKE.lock) return;
  const to = Math.atan2(p.y - L.y, p.x - L.x), far = Math.hypot(p.x - L.x, p.y - L.y), dx = v.x - L.x, dy = v.y - L.y, d = Math.hypot(dx, dy), s = Math.abs(-dx * Math.sin(to) + dy * Math.cos(to));
  L.vat = s < SAKE.near && d < far + 110 ? v : null;
  L.a = L.vat ? Math.atan2(dy, dx) : to;
  L.len = L.vat ? d - 14 : far + 120;
}
// 1 回の斬首で削れる所（体力の割合）
const deep = (lv) => EDGE[lv] - (EDGE[lv] - (EDGE[lv + 1] || HALF)) * SAKE.into;
// 2 本とも落ちた：止まっていた間の分もまとめて入り、次の段へ
function behead(g, e) {
  const n = e.nd, v = g.duel.vats[0], over = e.over || 0, all = over > e.maxHp * SAKE.burst[g.rush ? 1 : 0], lv = all ? 3 : n.lv + 1, was = n.lv;
  n.fin = null; e.floor = 0; e.over = 0;
  if (v) v.gone = 0;
  g.damage(e, Math.min(e.hp - e.maxHp * (all ? HALF : deep(n.lv)), e.maxHp * (SAKE.cut + SAKE.per * sips(g)) + over) / SOFT.body, { wid: null, fixed: true });
  PAIRS.slice(was + 1, lv).flat().forEach((i) => sever(g, e, n.N[i], null));
  g.fx.text(e.x, foot(e) + 150 * big(e), `残り ${8 - 2 * lv} 本`, { size: 34, color: '#ffffff', stroke: 'rgba(120,16,0,0.95)', life: 1.6, vy: -14, crit: true, pri: true });
  fall(g, e, lv);
}
// 床を走る首と尾：予告 → 突き出す → 伸びきる → 戻る。樽があれば、飲む → 眠る → 斬られる
function stepLimbs(g, e, dt) {
  const n = e.nd, p = g.player;
  let snap = 0;
  for (const L of n.G) {
    L.t += dt;
    L.ck = Math.max(0, L.ck - dt);
    if (L.st === 'warn') { L.u = Math.min(1, (L.t / L.T) * 3) * (46 / L.len); if (L.t < L.T) continue; L.st = 'go'; L.t = 0; snap++; }
    if (L.st === 'go') {
      const full = Math.min(1, L.t / L.out) ** 0.6, was = L.u; L.u = Math.max(was, full);
      if (L.t < BITE.hit && !L.hit && !L.vat && inBeam(p.x, p.y, L.x, L.y, L.a, L.len * L.u + 16, L.w * 0.78, p.r * 0.5)) { L.hit = true; g.hurtPlayer(e.dmg, { src: 'orochi' }); }
      if (L.t >= L.out && !L.land) { L.land = true; const [x, y] = tip(L); g.fx.ring(x, y, 8, 74, 0.26, '#ffe0c8', 6); g.fx.burst(x, y, RED, 7, 200, 0.4, 9); if (L.vat) { L.st = 'drink'; L.t = 0; quaff(g, L); continue; } }
      if (L.sweep && L.t >= L.out) { L.st = 'sweep'; L.t = 0; continue; }
      if (L.t >= L.out + L.stay) { L.st = 'back'; L.t = 0; }
    } else if (L.st === 'sweep') {
      // 首の壁：横たわったまま、床を端から端へ。頭の先だけ空いている
      const w = L.sweep, k = L.t / w.dur;
      L.y = w.y0 + (w.y1 - w.y0) * Math.min(1, k);
      if (Math.random() < dt * 24) { const [x] = tip(L, Math.random()); g.fx.add(x, L.y + rand(-20, 20), rand(-50, 50), rand(-80, 20), 0.5, rand(8, 16), pick(['#8a6a52', '#c8a888']), 'dot'); }
      if (!L.ck && inBeam(p.x, p.y, L.x, L.y, L.a, L.len + 6, L.w * 0.76, p.r * 0.5)) { L.ck = 0.8; g.hurtPlayer(e.dmg * 0.95, { src: 'orochi' }); }
      if (L.st === 'sweep' && k >= 1) { L.st = 'back'; L.t = 0; }
    } else if (L.st === 'drink') {
      L.gulp = (L.gulp || 0) - dt;
      if (L.gulp <= 0) { L.gulp = 0.24; audio.gulp(); const v = L.vat; g.fx.add(v.x + rand(-14, 14), v.y - 12, rand(-90, 90), rand(-220, -90), 0.5, rand(5, 10), pick(['#ffffff', '#fff0c8', GOLD]), 'dot', { g: 520 }); }
    } else if (L.st === 'slash') { if (L.t > 1.2) { L.st = 'back'; L.t = 0; } } else if (L.st === 'back' || L.st === 'off') {
      const k = L.st === 'off' ? 0.34 : BITE.back; L.u = Math.max(0, (L.u0 ?? (L.u0 = L.u)) * (1 - L.t / k));
      if (L.t >= k) { L.st = 'gone'; if (L.q && !L.q.cut) { L.q.st = 'in'; L.q.ext = 0; } }
    }
  }
  if (snap) { audio.whoosh(); audio.taiko(0.8); g.fx.shake(4 + Math.min(6, snap * 1.6)); }
  for (const L of n.G) if (L.st === 'gone' && L.q && !L.q.cut && L.q.st === 'gone') { L.q.st = 'in'; L.q.ext = 0; }
  n.G = n.G.filter((L) => L.st !== 'gone');
}
// 樽に首を突っ込んだ
function quaff(g, L) {
  const v = L.vat;
  g.fx.ring(v.x, v.y, 10, 130, 0.4, '#fff4d8', 9);
  for (let i = 0; i < 30; i++) { const a = rand(TAU), q = rand(80, 360); g.fx.add(v.x, v.y - 10, Math.cos(a) * q, Math.sin(a) * q * 0.6 - rand(80, 280), rand(0.5, 0.9), rand(5, 13), pick(['#ffffff', '#fff4d8', '#e8d8a8', GOLD]), 'dot', { g: 720, drag: 0.98 }); }
  g.fx.shake(7);
  audio.splash();
}

// ほおずきの灯：口から飛んで床に浮き、しばらくして弾ける
function stepLamps(g, e, dt) {
  const n = e.nd, p = g.player;
  for (const o of n.lamps) {
    o.t += dt;
    if (o.t < o.fly) { const k = o.t / o.fly, u = 1 - (1 - k) ** 2; o.x = o.x0 + (o.x1 - o.x0) * u; o.y = o.y0 + (o.y1 - o.y0) * u - Math.sin(k * Math.PI) * 70; continue; }
    o.x = o.x1 + Math.sin(o.t * 1.6 + o.s) * 5; o.y = o.y1 + Math.sin(o.t * 2.1 + o.s) * 4;
    if (!o.hit && Math.hypot(p.x - o.x, p.y - o.y) < 15 + p.r * 0.7) { o.hit = true; g.hurtPlayer(e.dmg * 0.55, { src: 'orochi' }); o.t = Math.max(o.t, o.T); }
    if (o.t < o.T) continue;
    o.dead = true;
    const m = o.m, a0 = rand(TAU);
    for (let i = 0; i < m; i++) shot(g, e, o.x, o.y, a0 + (i / m) * TAU, 138);
    g.fx.ring(o.x, o.y, 8, 58, 0.3, LAMP, 6); g.fx.burst(o.x, o.y, '#ff9a4a', 8, 190, 0.45, 9);
    audio.clink(0.3);
  }
  n.lamps = n.lamps.filter((o) => !o.dead);
}

// 草薙剣：床に刺さって待ち、拾うと連撃が始まる（しばらく拾わなければ、剣の方から飛んでくる）
function stepSword(g, e, dt) {
  const n = e.nd, s = n.sword, p = g.player;
  if (!s) return;
  s.t += dt;
  n.hold = 9; e.breakLock = Math.max(e.breakLock || 0, 0.3);
  if (!s.got) {
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (s.t > 4.5 && d > 1) { const v = Math.min(d, 760 * dt); s.x += ((p.x - s.x) / d) * v; s.y += ((p.y - s.y) / d) * v; }
    if (s.t < 0.9 || d > 40 + p.r) return;
    s.got = true;
    g.fx.text(p.x, p.y - 62, '草薙剣', { size: 38, color: '#f0fff8', stroke: 'rgba(8,60,48,0.95)', life: 1.5, vy: -16, crit: true, pri: true });
    g.fx.ring(p.x, p.y, 14, 320, 0.6, JADE, 12); g.fx.ring(p.x, p.y, 10, 170, 0.4, '#ffffff', 7);
    for (let i = 0; i < 44; i++) { const a = rand(TAU), v = rand(120, 520); g.fx.add(p.x, p.y, Math.cos(a) * v, Math.sin(a) * v, rand(0.5, 1), rand(7, 16), pick([JADE, '#ffffff', GOLD]), 'dot'); }
    g.fx.shake(14); g.hooks.haptic();
    audio.slash(); audio.evolve();
    n.rush = { i: 0, n: SWORD.n[g.rush ? 1 : 0], cd: 0.35, hp: e.hp, fire: 0.3, cuts: [], waves: [], marks: [], end: null };
    e.floor = Math.max(1, Math.round(e.hp * SWORD.keep));
    n.roar = 1;
    return;
  }
  const R = n.rush, k = R.i / R.n;
  for (const L of [R.cuts, R.waves, R.marks]) for (const c of L) c.t += dt;
  R.cuts = R.cuts.filter((c) => c.t < c.T); R.marks = R.marks.filter((c) => c.t < 0.26);
  for (const w of R.waves) if (!w.hit && w.t >= w.T) { w.hit = true; g.fx.ring(w.tx, w.ty, 10, 100 + 60 * k, 0.24, JADE, 7); petals(g, w.tx, w.ty, 4, 340); }
  R.waves = R.waves.filter((w) => !w.hit);
  // 自機のまわりの弾は、剣風でかき消える（ここからは被弾しない）
  const near = 150 + 60 * k; let c = 0;
  g.ebullets = g.ebullets.filter((b) => { if (Math.hypot(b.x - p.x, b.y - p.y) > near) return true; if (c++ < 8) { g.fx.burst(b.x, b.y, JADE, 2, 110, 0.3, 7); if (c % 3 === 0) g.dropPickup('coin', b.x, b.y, randi(1, 3)); } return false; });
  if (R.end === null) {
    // 大蛇の最後のあがき：残った口から弾をばらまく
    R.fire -= dt;
    if (R.fire <= 0) { R.fire = 0.2; for (const q of live(n)) { const [x, y] = headOf(g, e, q), a = Math.atan2(p.y - y, p.x - x); for (let i = -2; i <= 2; i++) shot(g, e, x, y, a + i * 0.24 + rand(-0.08, 0.08), rand(230, 320)); } }
    R.cd -= dt;
    if (R.cd > 0) return;
    R.i++;
    R.cd = SWORD.cd[0] + (SWORD.cd[1] - SWORD.cd[0]) * Math.min(1, k * 1.25);
    swing(g, e, R, k);
    if (R.i >= R.n) { R.end = 0; g.ebullets.length = 0; audio.whoosh(); }
    return;
  }
  // 大斬り：ひと呼吸おいて、囲いを横いっぱいに薙ぐ
  const was = R.end; R.end += dt;
  if (was < SWORD.rest * 0.45 && R.end >= SWORD.rest * 0.45) { audio.clink(1); g.fx.ring(p.x, p.y - 60, 90, 8, 0.24, '#ffffff', 6); }
  if (was < SWORD.rest && R.end >= SWORD.rest) {
    g.fx.shake(30); g.hooks.haptic();
    audio.slash(); audio.bomb(true); audio.thunder();
    for (const q of live(n)) sever(g, e, q, null);
    g.duel.last = { t: 0, x: e.x, y: e.y + 30 * big(e) };
    e.floor = 0;
    g.damage(e, e.hp * 2 + 9, { wid: null, fixed: true });
  }
}
// 連撃の 1 振り：左右交互に薙ぎ、斬撃が体に届く
function swing(g, e, R, k) {
  const p = g.player, b = big(e), tx = e.x + rand(-130, 130) * b, ty = e.y + rand(-70, 90) * b, a = Math.atan2(e.y - p.y, e.x - p.x), side = R.i % 2 ? 1 : -1;
  R.cuts.push({ t: 0, T: 0.3, a: a + rand(-0.35, 0.35), side, R: SWORD.R[0] + (SWORD.R[1] - SWORD.R[0]) * k });
  R.waves.push({ t: 0, T: 0.07 + Math.hypot(tx - p.x, ty - p.y) / 2600, x: p.x, y: p.y, tx, ty });
  for (let i = 0; i < (k > 0.4 ? 2 : 1); i++) R.marks.push({ t: -0.04 * i, x: tx + rand(-50, 50) * i * b, y: ty + rand(-50, 50) * i * b, a: rand(-0.6, 0.6) + (side > 0 ? 0.5 : Math.PI - 0.5), l: rand(130, 230) * b });
  g.damage(e, Math.max(1, (R.hp * (1 - SWORD.keep)) / R.n / SOFT.body), { wid: null, fixed: true });
  if (R.i % 3 === 0) g.dropPickup('coin', tx, foot(e) + rand(20, 60), randi(3, 6));
  e.nd.roar = Math.max(e.nd.roar, 0.7);
  g.fx.shake(5 + 6 * k);
  if (R.i % 4 === 0) g.hooks.haptic();
  audio.slash();
}

// ---------------------------------------------------------------- 技。c は { k, t 経った秒数, i 何回目, … }。終わったら true を返す
const CAST = {
  // 門から噛みつく：m 本ずつ n 回。左右の門から、自機のいる所へ
  bite(g, e, c) {
    if (c.i >= c.n) return true;
    if (c.t < c.i * 1.2) return false;
    const n = e.nd, F = field(g, e), p = g.player, T = BITE.T[n.lv], s0 = c.i % 2 ? 1 : -1;
    if (!c.i) audio.warning();
    for (let j = 0; j < c.m; j++) {
      const side = j % 2 ? -s0 : s0, x = side < 0 ? F.x0 - 34 : F.x1 + 34, y = Math.max(F.y0 + 20, Math.min(F.y1 - 40, p.y + [rand(-60, 60), rand(-190, -110), rand(110, 190)][j % 3])), a = Math.atan2(p.y - y, p.x - x), len = Math.min(Math.hypot(p.x - x, p.y - y) + 150, F.w * (wide(g) ? 0.6 : 0.96));
      thrust(g, e, { x, y, a, len, T, side });
    }
    c.i++;
    return false;
  },
  // 櫛の歯：左右の門から、横一列おきに。次の列は、前の列のすき間を通る（クシナダヒメの櫛）
  comb(g, e, c) {
    if (c.i >= c.n) return true;
    if (c.t < c.i * 1.35) return false;
    const F = field(g, e), rows = Math.max(2, Math.round((F.h - 20) / 98)), P = (F.h - 20) / rows, T = BITE.T[e.nd.lv] + 0.08;
    if (c.o === undefined) { c.o = randi(0, 1); audio.warning(); }
    for (let r = (c.i + c.o) % 2; r < rows; r += 2) { const side = ((r >> 1) + c.i) % 2 ? 1 : -1; thrust(g, e, { x: side < 0 ? F.x0 - 34 : F.x1 + 34, y: F.y0 + 10 + (r + 0.5) * P, a: side < 0 ? 0 : Math.PI, len: F.w + 34 - 34, T, stay: 0.45, side }); }
    c.i++;
    return false;
  },
  // 八本の尾：囲いの下から、縦に突き上げる。一列おきに 2 回
  tails(g, e, c) {
    if (c.i >= c.n) return true;
    if (c.t < c.i * (c.gap || 1.2)) return false;
    const F = field(g, e), cols = Math.max(3, Math.round(F.w / 94)), P = F.w / cols, T = BITE.T[e.nd.lv] + 0.1;
    if (c.o === undefined) { c.o = randi(0, 1); audio.warning(); }
    for (let r = (c.i + c.o) % 2; r < cols; r += 2) thrust(g, e, { x: F.x0 + (r + 0.5) * P, y: F.y1 + 40, a: -Math.PI / 2, len: F.h + 30, T, stay: 0.3, side: 1, tail: true });
    c.i++;
    return false;
  },
  // 格子：横の首と、縦の尾が交互に
  lattice(g, e, c) {
    if (c.i >= c.n) return true;
    if (c.t < c.i * 1.3) return false;
    const o = { t: 0, i: 0, n: 1, o: randi(0, 1) };
    (c.i % 2 ? CAST.tails : CAST.comb)(g, e, o);
    if (!c.i) audio.warning();
    c.i++;
    return false;
  },
  // 首の薙ぎ：横たわった首が、床を端から端へ動く。空いているのは頭の先だけ
  sweep(g, e, c) {
    if (c.i >= c.n) return true;
    if (c.t < c.i * 1.75) return false;
    const F = field(g, e), side = (c.i + (c.o ?? (c.o = randi(0, 1)))) % 2 ? 1 : -1, up = c.i % 2 === 1, y0 = up ? F.y1 - 34 : F.y0 + 6, y1 = up ? F.y0 + 6 : F.y1 - 34;
    if (!c.i) audio.warning();
    thrust(g, e, { x: side < 0 ? F.x0 - 34 : F.x1 + 34, y: y0, a: side < 0 ? 0 : Math.PI, len: (F.w + 34) * (wide(g) ? 0.74 : 0.62), T: 1, out: 0.26, side, sweep: { y0, y1, dur: Math.max(1.7, F.h / 250) } });
    c.i++;
    return false;
  },
  // 吸い込み：手前の首が口を開け、向いている方のものを吸い込む
  gulp(g, e, c, dt) {
    const n = e.nd, p = g.player, b = big(e), F = field(g, e);
    if (!c.q) {
      c.q = [5, 6, 4, 7, 1, 2, 0, 3].map((i) => n.N[i]).find((q) => !q.cut && q.st === 'home');
      if (!c.q) return true;
      c.q.g = { x: e.x + Math.max(-70, Math.min(70, (p.x - e.x) * 0.4)) * b, y: e.y + 176 * b, a: Math.PI / 2 };
      c.q.st = 'gulp'; c.a = Math.PI / 2;
      audio.warning(); audio.roar(0.5);
    }
    const q = c.q, G = q.g, done = () => { q.g = null; if (!q.cut) q.st = 'home'; return true; };
    if (q.cut || !G) return true;
    const mx = G.x + Math.cos(c.a) * 60 * b, my = G.y + Math.sin(c.a) * 60 * b, to = Math.atan2(p.y - G.y, p.x - G.x);
    c.a += Math.max(-GULP.w * dt, Math.min(GULP.w * dt, turn(to, c.a))) * (c.t < GULP.T ? 3 : 1);
    c.a = Math.max(0.5, Math.min(Math.PI - 0.5, c.a)); G.a = c.a; c.x = mx; c.y = my;
    if (c.t < GULP.T) return false;
    if (c.t > GULP.T + GULP.dur) return done();
    c.on = Math.min(1, (c.t - GULP.T) / 0.3) * Math.min(1, (GULP.T + GULP.dur - c.t) / 0.25);
    c.snd = (c.snd || 0) - dt; if (c.snd <= 0) { c.snd = 0.3; audio.whoosh(); }
    g.fx.shake(1.6);
    const hit = (x, y) => Math.abs(turn(Math.atan2(y - my, x - mx), c.a)) < GULP.half;
    if (hit(p.x, p.y)) { const d = Math.hypot(p.x - mx, p.y - my) || 1, v = GULP.pull * c.on * dt; p.x -= ((p.x - mx) / d) * v; p.y -= ((p.y - my) / d) * v; if (d < 40 + p.r) { g.hurtPlayer(e.dmg * 1.15, { src: 'orochi' }); g.fx.shake(12); p.y = Math.min(F.y1 - 30, p.y + 90); return done(); } }
    return false;
  },
  // ほおずき：八つの口から灯を吐く。床に浮いて、順に弾ける
  hozuki(g, e, c) {
    const n = e.nd, F = field(g, e), p = g.player, m = [9, 11, 12, 13][n.lv], H = live(n).filter((q) => q.st === 'home'), P = [];
    audio.roar(0.4); n.roar = 1;
    for (let i = 0; i < m; i++) {
      let best = null, bs = -1;
      for (let j = 0; j < 14; j++) { const x = rand(F.x0 + 34, F.x1 - 34), y = rand(F.y0 + 10, F.y1 - 34), s = Math.min(200, ...P.map((q) => Math.hypot(q[0] - x, q[1] - y))) + Math.min(80, Math.hypot(p.x - x, p.y - y)) * 0.9; if (s > bs) { bs = s; best = [x, y]; } }
      P.push(best);
      const q = H[i % Math.max(1, H.length)], [x, y] = q ? headOf(g, e, q) : [e.x, e.y];
      n.lamps.push({ x0: x, y0: y, x, y, x1: best[0], y1: best[1], t: -0.05 * i, fly: 0.8, T: 2.1 + i * 0.13, m: n.lv ? 7 : 6, s: rand(TAU) });
    }
    return true;
  },
  // 叢雲の雨：斜めに降る
  rain(g, e, c, dt) {
    const A = g.duel.arena;
    if (c.w === undefined) c.w = rand(-60, 60);
    c.f = (c.f || 0) - dt;
    while (c.f <= 0) { c.f += 0.095; g.ebullets.push({ x: rand(A.x0 - 40, A.x1 + 40), y: A.y0 + 6, vx: c.w, vy: rand(215, 265), r: 7, dmg: e.dmg * 0.4, life: 7, color: RAIN }); }
    return c.t > 4.2;
  },
};
// 技の順番（段ごとに 2 つ）：[次の技までの秒数, 技, 指定]。also は同時に走らせる技（e.nd.s）
const PLAN = [
  [[1.8, 'bite', { n: 3, m: 2 }], [2, 'comb', { n: 2 }]],
  [[4, 'hozuki'], [1.8, 'sweep', { n: 2 }]],
  [[1.6, 'tails', { n: 4, gap: 1.02, also: 'rain' }], [1.2, 'gulp', { also: 'rain' }]],
  [[1.8, 'lattice', { n: 5 }], [3.4, 'hozuki', { also: 'rain' }]],
];

AI.orochi = (g, e, dt, dist, mv) => {
  const n = e.nd, A = g.duel && g.duel.arena;
  mv.spd = 0;
  if (!n || !A || n.mode === 'cine') return;
  // BOSS モードで次に来るとき：霧の中に目が灯り、山が動く
  if (n.mode === 'air') {
    if (!n.N) setup(g, e);
    n.t += dt; e.air = e.asleep = true; e.invulnT = 0.2; n.z = 1;
    omen(g, e, 1.0 + (n.t - 0.7) * 1.25, dt);
    if (n.t < 1.98) return;
    e.asleep = false; e.invulnT = 0;
    e.nd = { mode: 'roam', t: 0, cd: 1.2, x: e.x, y: e.y };
    begin(e, 0);
    return;
  }
  if (!n.N) return;
  n.hold = Math.max(0, (n.hold || 0) - dt);
  if (n.hold > 0 || n.fin) return;
  if (n.s) { n.s.t += dt; if (n.s.t >= 0 && CAST[n.s.k](g, e, n.s, dt)) n.s = null; }
  if (n.c) { n.c.t += dt; if (CAST[n.c.k](g, e, n.c, dt)) n.c = null; return; }
  if (n.s) return;
  n.cd -= dt;
  if (n.cd > 0) return;
  const plan = PLAN[n.lv], [cd, k, o] = plan[n.i++ % plan.length];
  n.cd = cd;
  n.c = { k, t: 0, i: 0, ...o };
  if (n.c.also) n.s = { k: n.c.also, t: -0.7, i: 0, ...n.c.ao };
};
function begin(e, lv) {
  Object.assign(e.nd, { lv, i: 0, c: null, s: null, hold: 0, heads: e.nd.heads || [], N: null, z: 1 });
  e.air = true; e.thick = SOFT.body; e.holdFace = true; e.faceTo = e.face = 1;
}
// ブレイク・段の終わり：していた技をやめ、伸ばした首を引っ込める
function stop(e) {
  const n = e.nd;
  if (!n.N || n.fin) return;
  for (const c of [n.c, n.s]) if (c && c.q && c.q.g) { c.q.g = null; if (!c.q.cut) c.q.st = 'home'; }
  n.c = n.s = null;
  for (const L of n.G) if (L.st === 'warn' || L.st === 'go' || L.st === 'sweep') { L.st = 'back'; L.t = 0; }
  n.lamps.length = 0;
}
// 段が進む：1 灯、2 雲が湧いて嵐、3 赤く染まる
function fall(g, e, lv) {
  const n = e.nd, F = field(g, e), [x, y] = mouth(e);
  if (!n.N) return;
  stop(e);
  Object.assign(n, { lv, i: lv === 3 ? 0 : randi(0, 1), hold: 2, cd: 0.2, roar: 1.4, storm: g.clock });
  gate(e);
  coinRain(g);
  g.dropPickup('heart', e.x, foot(e) + 40);
  g.fx.ring(x, y, 16, 480, 0.8, [0, LAMP, RAIN, BLOOD][lv], 13); g.fx.ring(x, y, 10, 240, 0.45, '#ffffff', 7);
  g.fx.shake(22); g.hooks.haptic();
  audio.roar(1); if (lv > 1) audio.thunder();
}
// 最後の段の半分：尾が床に打ち下ろされ、十拳剣が落ちて、刃が欠ける。中から草薙剣が跳ね上がる
function unsheathe(g, e) {
  const n = e.nd, F = field(g, e);
  stop(e); coinRain(g);
  // ここから先は草薙剣で決まる
  e.decided = true;
  n.hold = 9; n.river = g.clock;
  audio.roar(1);
  const ty = F.y0 + F.h * 0.36, L = { q: null, x: F.x1 + 40, y: ty, a: Math.PI, len: F.w * 0.62 + 40, w: BITE.w * 1.1 * Math.max(0.8, big(e)), t: 0, T: 0.12, out: 0.2, stay: 9, st: 'warn', u: 0, hit: true, s: 0, ck: 9, show: true }, tx = L.x - L.len * 0.72;
  n.G.push(L);
  n.sword = { x: tx, y: ty, t: -99, got: false };
  n.S.push({ kind: 'sword', x: tx, y: ty, t: -0.62, T: 0.26, a: 0, chip: true, hang: true, fn: () => {
    g.fx.shake(24);
    g.fx.ring(tx, ty, 10, 260, 0.5, '#ffffff', 11); g.fx.ring(tx, ty, 8, 160, 0.4, JADE, 8);
    for (let i = 0; i < 34; i++) { const a = -Math.PI / 2 + rand(-1.2, 1.2), v = rand(200, 720); g.fx.add(tx, ty, Math.cos(a) * v, Math.sin(a) * v, rand(0.4, 0.9), rand(4, 10), pick(['#ffffff', '#ffe9a0', '#c8d8e8']), 'conf', { g: 900 }); }
    g.fx.text(tx, ty - 60, '刃が欠けた', { size: 24, color: '#ffffff', stroke: 'rgba(20,40,60,0.9)', life: 1.1, vy: -24, crit: true, pri: true });
    petals(g, tx, ty, 30, 420);
    audio.bladeBreak(); audio.bomb(true); g.hooks.haptic();
    L.st = 'off'; L.t = 0;
    n.sword = { x: e.x, y: F.y0 + F.h * 0.42, x0: tx, y0: ty, t: 0, got: false };
  } });
}

// ---------------------------------------------------------------- 描く
const V = { z: 1, ex: 0, ey: 0 };
const imgs = () => ({ back: bossPic('orochi', 1), front: bossPic('orochi', 2), dorsal: bossPic('orochineck', 0), belly: bossPic('orochineck', 1), top: [bossPic('orochihead', 0), bossPic('orochihead', 1)], face: [bossPic('orochiface', 0), bossPic('orochiface', 1)] });
const FACE = [0.6, 0.56], TOP = [0.2, 0.5];
// 切り口：燃え残りのように赤く光る面
function stump(ctx, x, y, a, h) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a);
  ctx.beginPath(); ctx.ellipse(0, 0, h * 0.44, h * 1.04, 0, 0, TAU); ctx.fillStyle = '#140305'; ctx.fill();
  const G = ctx.createRadialGradient(0, 0, 1, 0, 0, h); G.addColorStop(0, '#ff9a5a'); G.addColorStop(0.35, '#e8321a'); G.addColorStop(0.8, '#8a0c10'); G.addColorStop(1, '#3a0508');
  ctx.beginPath(); ctx.ellipse(0, 0, h * 0.36, h * 0.9, 0, 0, TAU); ctx.fillStyle = G; ctx.fill();
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= 0.5; ctx.drawImage(softSprite('#ff4a20'), -h * 1.2, -h * 1.6, h * 2.4, h * 3.2);
  ctx.restore();
}
// 構えている首 1 本
function drawRest(ctx, g, e, q, I) {
  const b = big(e), H = q.H, ext = q.cut ? (H.row ? 0.2 : 0.26) + Math.max(0, 0.8 - q.cutT * 2.4) : q.ext;
  if (ext < 0.05) return;
  const L = rest(g, e, q), m = L.length - 1, to = Math.max(1, Math.round(m * Math.min(1, ext))), stp = g.ultraMode ? 14 : 9, off = m * stp * (1 - ext), wd = (u) => (H.row ? 26 - 5 * u : 27 - 2 * u) * b, [x, y, a] = L[to], flip = flipFor(L[m >> 1][2]), o = { to, off, step: stp, flip };
  if (H.row) risen(ctx, L, I.belly, I.dorsal, wd, V, o); else tube(ctx, L, I.dorsal, wd, V, { ...o, cap: true });
  if (q.cut) { stump(ctx, x, y, a, wd(to / m) * 0.96); return; }
  const hw = wd(1);
  if (H.row) headAt(ctx, I.face[e.nd.roar > 0.35 || q.g ? 1 : 0], L[to], FACE, Math.PI, hw / 0.104, Math.cos(a) > 0, V); else headAt(ctx, I.top[e.nd.droop > 0.5 ? 1 : 0], L[to], TOP, 0, hw / 0.148, flipFor(a), V);
}
// 床を走る首・尾 1 本
function drawLimb(ctx, g, L, I) {
  const D = L.len * L.u, stp = g.ultraMode ? 14 : 9, hw = L.w / 2, T = g.clock, z = L.st === 'sleep' || L.st === 'slash', tail = !L.q, joint = tail ? D : D - hw * 3.7, sway = (z ? 9 : 5) * Math.min(1, D / 200), ca = Math.cos(L.a), sa = Math.sin(L.a), P = [];
  if (D < 6) return;
  for (let d = -46; d <= Math.max(-37, joint); d += 9) { const w = Math.sin(d / 44 + L.s + T * (z ? 0.9 : 2.4)) * sway * Math.min(1, Math.max(0, d) / 90) * (tail ? 1 : Math.min(1, Math.max(0, joint - d + 30) / 90)); P.push([L.x + ca * d - sa * w, L.y + sa * d + ca * w]); }
  if (P.length < 2) P.push([P[0][0] + ca * 9, P[0][1] + sa * 9]);
  const Q = even(P, stp), m = Q.length - 1, flip = flipFor(L.a), drink = L.st === 'drink' ? 1 - ((L.t * 1.5) % 1) : -1;
  // 影
  ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = L.w * (tail ? 0.6 : 0.94); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); for (let i = 0; i <= m; i += 3) ctx.lineTo(Q[i][0] + 6, Q[i][1] + 14); ctx.stroke();
  // 飲んでいる間は、酒のかたまりが首を下っていく
  const wid = tail ? (u) => Math.max(3, hw * Math.min(1, (1 - u) ** 0.62 * 1.12)) : (u) => hw * (1 + (drink >= 0 ? 0.2 * Math.exp(-(((u - drink) / 0.07) ** 2)) : z ? 0.03 * Math.sin(T * 3 + u * 6) : 0));
  tube(ctx, Q, I.dorsal, wid, V, { step: stp, flip, off: L.len - D });
  if (L.st === 'off' && L.q) { stump(ctx, Q[m][0], Q[m][1], Q[m][2], hw * 0.96); return; }
  if (tail) { const [x, y, a] = Q[m]; ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-14, -5); ctx.lineTo(30, 0); ctx.lineTo(-14, 5); ctx.closePath(); ctx.fillStyle = '#e8ecf4'; ctx.strokeStyle = '#0a0c12'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.fill(); ctx.restore(); return; }
  const [x, y, a] = Q[m], bob = L.st === 'drink' ? Math.sin(L.t * 22) * 4 : 0;
  headAt(ctx, I.top[z ? 1 : 0], [x + ca * bob, y + sa * bob, a + (z ? Math.sin(T * 1.4 + L.s) * 0.05 : 0)], TOP, 0, hw / 0.148, flip, V);
}
// 首の通り道の予告：門の所で目が光り、帯が伸びる。樽に向かう首は金色
function drawLane(ctx, g, L, w) {
  const k = Math.min(1, L.t / L.T), col = L.vat ? GOLD : RED, W = L.w * 0.78, R = L.len + 14, shape = (l) => { ctx.beginPath(); ctx.moveTo(0, -W / 2); ctx.lineTo(l - 30, -W / 2); ctx.lineTo(l, 0); ctx.lineTo(l - 30, W / 2); ctx.lineTo(0, W / 2); ctx.closePath(); };
  ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(L.a);
  shape(R); ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.fill();
  shape(Math.max(70, R * Math.min(1, k * 1.12))); ctx.globalAlpha = 0.2 + 0.32 * k; ctx.fillStyle = col; ctx.fill();
  shape(R); warnLine(ctx, col, 1, w * 0.72); ctx.globalAlpha = 1;
  ctx.restore();
  // 薙ぐ首は、動いていく向きの矢印を添える
  if (L.sweep) { const s = L.sweep, d = Math.sign(s.y1 - s.y0), q = (g.clock * 1.6) % 1; ctx.save(); ctx.translate(L.x + Math.cos(L.a) * L.len * 0.55, L.y); for (let i = 0; i < 3; i++) { const y = d * (46 + (i + q) * 38); ctx.globalAlpha = 0.9 * (1 - (i + q) / 3.2); ctx.beginPath(); ctx.moveTo(-24, y); ctx.lineTo(0, y + d * 20); ctx.lineTo(24, y); ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = 11; ctx.strokeStyle = '#1a0604'; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = col; ctx.stroke(); } ctx.restore(); ctx.globalAlpha = 1; }
}
const vatArt = (z, st) => bakedArt(`taru${st}`, 34, z, (x) => { x.scale(1.22, 1.22); paintTaru(x, st); });
function drawVats(ctx, g, e) {
  const z = g.zoom * g.dpr, f = e.nd.fin, B = 1.36 + 0.03 * sips(g);
  for (const v of g.duel.vats) {
    if (v.t <= 0) continue;
    const k = Math.min(1, v.t / 0.42), fallY = (1 - k * k) * -620, on = f && f.H.some((h) => h.L && h.L.vat), drink = f && f.H.some((h) => h.L && h.L.st === 'drink'), c = vatArt(z * 1.4, v.full ? (drink ? 1 : 0) : 2), al = v.gone > 0 ? Math.max(0, 1 - v.gone / 0.6) : 1;
    ctx.globalAlpha = 0.5 * k * al; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(v.x, v.y + 19 * B, 30 * k * B, 10 * k * B, 0, 0, TAU); ctx.fill();
    // 上から差す光。この場でいちばん目立たせる
    if (v.full) { const G = ctx.createLinearGradient(0, v.y - 460, 0, v.y + 20); G.addColorStop(0, 'rgba(255,214,120,0)'); G.addColorStop(1, `rgba(255,214,120,${0.34 * al})`); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1; ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(v.x - 26, v.y - 460); ctx.lineTo(v.x + 26, v.y - 460); ctx.lineTo(v.x + 62, v.y + 20); ctx.lineTo(v.x - 62, v.y + 20); ctx.closePath(); ctx.fill(); ctx.globalAlpha = on ? 0.95 : 0.55 + 0.15 * Math.sin(g.clock * 5); const R = on ? 112 : 92; ctx.drawImage(softSprite('#ffcf7a'), v.x - R, v.y - R, R * 2, R * 2); ctx.globalCompositeOperation = 'source-over'; }
    // 近づく目安の輪：この中にいれば、首は樽に食いつく
    if (f && f.st === 'aim') { ctx.beginPath(); ctx.arc(v.x, v.y, SAKE.near + 6 + 3 * Math.sin(g.clock * 9), 0, TAU); warnLine(ctx, GOLD, 1, 0.8); ctx.globalAlpha = 1; }
    ctx.globalAlpha = al;
    ctx.save(); ctx.translate(v.x, v.y + fallY); ctx.rotate(drink ? Math.sin(g.clock * 26) * 0.05 : 0); ctx.scale(B, B); ctx.drawImage(c, -c.half, -c.half, c.half * 2, c.half * 2); ctx.restore();
    ctx.globalAlpha = 1;
  }
}
// ほおずき：赤い袋に、ふくろのすじと、がく
const lampArt = (z) => bakedArt('hozuki', 24, z, (x) => {
  x.lineJoin = 'round'; const shape = () => { x.beginPath(); x.moveTo(0, 17); x.quadraticCurveTo(-6, 11, -13, 5); x.quadraticCurveTo(-18, -4, -10, -11); x.quadraticCurveTo(0, -16, 10, -11); x.quadraticCurveTo(18, -4, 13, 5); x.quadraticCurveTo(6, 11, 0, 17); x.closePath(); };
  shape(); x.lineWidth = 6; x.strokeStyle = '#000'; x.stroke(); shape(); x.lineWidth = 3.4; x.strokeStyle = '#fff'; x.stroke();
  const g = x.createRadialGradient(-3, -1, 1, 0, 0, 17); g.addColorStop(0, '#fffbd0'); g.addColorStop(0.35, '#ffb23a'); g.addColorStop(0.75, '#f04a14'); g.addColorStop(1, '#a01806'); shape(); x.fillStyle = g; x.fill();
  x.strokeStyle = 'rgba(130,16,0,0.75)'; x.lineWidth = 1.3; for (const q of [-9, -4, 0, 4, 9]) { x.beginPath(); x.moveTo(q * 0.5, -12); x.quadraticCurveTo(q * 1.5, 2, 0, 16); x.stroke(); }
  x.beginPath(); x.moveTo(-7, -11); x.lineTo(0, -16); x.lineTo(7, -11); x.lineTo(0, -8); x.closePath(); x.fillStyle = '#4a8a2a'; x.fill(); x.lineWidth = 1.2; x.strokeStyle = '#12300a'; x.stroke(); x.beginPath(); x.moveTo(0, -15); x.quadraticCurveTo(2, -19, 6, -20); x.lineWidth = 2.2; x.strokeStyle = '#3a6a20'; x.stroke();
});
function drawLamps(ctx, g, e) {
  const L = e.nd.lamps; if (!L.length) return;
  const c = lampArt(g.zoom * g.dpr);
  ctx.globalCompositeOperation = 'lighter'; for (const o of L) if (o.t > 0) { const R = 34 + 8 * Math.sin(g.clock * 5 + o.s); ctx.globalAlpha = 0.7; ctx.drawImage(softSprite(LAMP), o.x - R, o.y - R, R * 2, R * 2); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const o of L) {
    if (o.t <= 0) continue;
    const k = o.t < o.fly ? 0.5 + 0.5 * (o.t / o.fly) : 1, d = o.T - o.t, s = (d < 0.5 ? 1 + 0.16 * Math.sin(o.t * 46) + (0.5 - d) * 0.5 : 1) * k * 1.06;
    if (o.t < o.fly) { ctx.setLineDash([5, 5]); ctx.strokeStyle = LAMP; ctx.lineWidth = 2; ctx.globalAlpha = 0.8; ctx.beginPath(); ctx.arc(o.x1, o.y1, 15, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1; }
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(Math.sin(g.clock * 2 + o.s) * 0.14); ctx.scale(s, s); ctx.drawImage(c, -c.half, -c.half, c.half * 2, c.half * 2); ctx.restore();
    if (d < 0.5 && d > 0) { ctx.beginPath(); ctx.arc(o.x, o.y, 16 + d * 52, 0, TAU); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4; ctx.stroke(); }
  }
}
// 剣の絵：十拳剣（古代のまっすぐな太刀。柄頭は環）と、草薙剣（菖蒲の葉の形で、中ほどに厚みがあり、手元は魚の背骨のように筋立ち、全体に白い）。先が下
const totsuka = (z) => bakedArt('totsuka', 130, z / 2, (x) => {
  const blade = () => { x.beginPath(); x.moveTo(-9, -46); x.lineTo(-8, 96); x.lineTo(0, 122); x.lineTo(9, 92); x.lineTo(9, -46); x.closePath(); }; x.lineJoin = 'round';
  blade(); x.lineWidth = 9; x.strokeStyle = '#000'; x.stroke(); blade(); x.lineWidth = 5; x.strokeStyle = '#fff'; x.stroke();
  const g = x.createLinearGradient(-9, 0, 9, 0); [[0, '#ffffff'], [0.4, '#c8d4e4'], [0.52, '#5a6880'], [0.6, '#dce6f2'], [1, '#8a98ae']].forEach(([o, c]) => g.addColorStop(o, c)); blade(); x.fillStyle = g; x.fill();
  const au = x.createLinearGradient(-20, 0, 20, 0); [[0, '#fff0b0'], [0.4, '#e8a828'], [1, '#7a4a08']].forEach(([o, c]) => au.addColorStop(o, c)); x.fillStyle = au; x.strokeStyle = '#2a1602'; x.lineWidth = 2.6;
  x.beginPath(); x.rect(-20, -54, 40, 9); x.fill(); x.stroke(); x.beginPath(); x.rect(-6, -90, 12, 36); x.fillStyle = '#7a1c14'; x.fill(); x.stroke(); x.strokeStyle = '#ffd88a'; x.lineWidth = 1.8; for (let y = -86; y < -56; y += 6) { x.beginPath(); x.moveTo(-6, y); x.lineTo(6, y + 4); x.stroke(); }
  x.beginPath(); x.arc(0, -101, 11, 0, TAU); x.lineWidth = 9; x.strokeStyle = '#2a1602'; x.stroke(); x.lineWidth = 5.4; x.strokeStyle = '#f0b83a'; x.stroke();
});
const kusanagi = (z) => bakedArt('kusanagi', 88, z, (x) => {
  const blade = () => { x.beginPath(); x.moveTo(-4.6, -22); x.quadraticCurveTo(-5.4, 0, -9, 26); x.quadraticCurveTo(-10.6, 52, 0, 84); x.quadraticCurveTo(10.6, 52, 9, 26); x.quadraticCurveTo(5.4, 0, 4.6, -22); x.closePath(); }; x.lineJoin = 'round';
  blade(); x.lineWidth = 7; x.strokeStyle = '#03241c'; x.stroke(); blade(); x.lineWidth = 3.6; x.strokeStyle = '#ffffff'; x.stroke();
  const g = x.createLinearGradient(-10, 0, 10, 0); [[0, '#ffffff'], [0.45, '#dcfff2'], [0.5, '#6ad8b8'], [0.56, '#f6fffc'], [1, '#9ae0ca']].forEach(([o, c]) => g.addColorStop(o, c)); blade(); x.fillStyle = g; x.fill();
  x.save(); blade(); x.clip(); const s = x.createLinearGradient(0, -20, 0, 84); s.addColorStop(0, 'rgba(30,120,100,0.35)'); s.addColorStop(0.4, 'rgba(255,255,255,0)'); s.addColorStop(1, 'rgba(255,255,255,0.75)'); x.fillStyle = s; x.fillRect(-12, -24, 24, 110); x.restore();
  // 手元の、背骨のような筋
  x.strokeStyle = 'rgba(16,96,78,0.8)'; x.lineWidth = 1.4; for (let y = -17; y < 18; y += 5) { x.beginPath(); x.moveTo(-5 - y * 0.05, y + 3.4); x.lineTo(0, y); x.lineTo(5 + y * 0.05, y + 3.4); x.stroke(); }
  const au = x.createLinearGradient(-14, 0, 14, 0); [[0, '#fff2b8'], [0.45, '#e6a92c'], [1, '#7c4c0a']].forEach(([o, c]) => au.addColorStop(o, c)); x.strokeStyle = '#2a1602'; x.lineWidth = 2.2;
  x.beginPath(); x.moveTo(-15, -25); x.quadraticCurveTo(0, -31, 15, -25); x.lineTo(12, -19); x.quadraticCurveTo(0, -23, -12, -19); x.closePath(); x.fillStyle = au; x.fill(); x.stroke();
  x.beginPath(); x.rect(-3.8, -60, 7.6, 33); x.fillStyle = '#f6f2e6'; x.fill(); x.stroke(); x.strokeStyle = '#c8281a'; x.lineWidth = 2; for (let y = -57; y < -30; y += 6) { x.beginPath(); x.moveTo(-3.8, y); x.lineTo(3.8, y + 4); x.stroke(); }
  // 柄頭の勾玉と、なびく朱の緒
  x.strokeStyle = '#2a0604'; x.lineWidth = 4.6; x.lineCap = 'round'; const cord = () => { x.beginPath(); x.moveTo(0, -64); x.quadraticCurveTo(16, -72, 14, -54); x.quadraticCurveTo(12, -40, 22, -34); }; cord(); x.stroke(); cord(); x.strokeStyle = '#ff4a2c'; x.lineWidth = 2.6; x.stroke();
  x.beginPath(); x.arc(0, -66, 6.4, 0, TAU); x.fillStyle = '#4ad0a8'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#04281e'; x.stroke(); x.beginPath(); x.arc(-1.8, -68, 2, 0, TAU); x.fillStyle = '#eafff8'; x.fill();
});
// 霧と雲：体のすそを隠し、荒れてからは上にも湧く
function mist(ctx, g, e, k, dark = 0) {
  const T = g.clock, b = big(e), n = g.ultraMode ? 5 : 11, s = softSprite(dark ? '#3a2a34' : '#cfd6e4');
  for (let i = 0; i < n; i++) { const u = (i / (n - 1)) * 2 - 1, x = e.x + u * 236 * b + Math.sin(T * 0.4 + i * 2.1) * 16, y = e.y + (86 + 14 * Math.cos(i * 1.9 + T * 0.5) - 10 * u * u) * b, R = (62 + 16 * Math.sin(i * 2.7)) * b; ctx.globalAlpha = 0.24 * k; ctx.drawImage(s, x - R * 1.5, y - R * 0.6, R * 3, R * 1.2); }
  ctx.globalAlpha = 1;
}
// 場面：霧の中に、赤い目が二つずつ、八つの頭ぶん灯る → 山が動いて全身が現れる。t は場面の時計（秒）
function omen(g, e, t, dt) {
  const n = e.nd, k = Math.floor((t - 1.0) / 0.17);
  if (k > (n.lit ?? -1) && k < 8 && k >= 0) { n.lit = k; audio.taiko(0.5 + k * 0.07); g.fx.shake(2 + k * 0.6); }
}
function arrival(ctx, g, e, t, I) {
  const n = e.nd, b = big(e), up = Math.max(0, Math.min(1, (t - 2.42) / 0.2)), hit = Math.max(0, Math.min(1, (t - 2.6) / 0.4));
  // 黒い霧
  const fog = Math.min(1, Math.max(0, (t - 0.7) / 0.6)) * (1 - hit);
  if (fog > 0) { const s = softSprite('#0a0608'); for (let i = 0; i < 16; i++) { const a = i * 2.4, x = e.x + Math.cos(a) * (60 + i * 13) * b, y = e.y - 30 * b + Math.sin(a) * (30 + i * 8) * b, R = 150 * b; ctx.globalAlpha = 0.6 * fog; ctx.drawImage(s, x - R, y - R, R * 2, R * 2); } ctx.globalAlpha = 1; }
  if (up > 0) { ctx.save(); n.pop = 0.86 + 0.14 * up + 0.07 * Math.sin(hit * Math.PI); ctx.globalAlpha = up; drawBody(ctx, g, e, I, up); ctx.restore(); ctx.globalAlpha = 1; }
  if (hit >= 1) return;
  // 目
  ctx.globalCompositeOperation = 'lighter';
  n.N.forEach((q, i) => { const o = t - 1.0 - i * 0.17; if (o < 0) return; const [x, y, a] = headOf(g, e, q), f = Math.min(1, o / 0.12) * (1 - up), R = (26 + 34 * Math.max(0, 1 - o / 0.3)) * b; ctx.globalAlpha = f; for (const s of [-1, 1]) { const ex = x + Math.cos(a) * 46 * b - Math.sin(a) * 15 * s * b, ey = y + Math.sin(a) * 46 * b + Math.cos(a) * 15 * s * b; ctx.drawImage(softSprite('#ff3a10'), ex - R, ey - R, R * 2, R * 2); ctx.drawImage(softSprite('#ffe0a0'), ex - R * 0.3, ey - R * 0.3, R * 0.6, R * 0.6); } });
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// 奥の胴 → 奥の首 → 手前の胴 → 手前の首
function drawBody(ctx, g, e, I, al = 1) {
  const n = e.nd, b = big(e) * (n.pop || 1), S = BODY * b, sq = Math.sin(g.clock * 2.2) * 0.012, put = (im) => { if (im) ctx.drawImage(im, e.x - (S / 2) * (1 + sq), e.y - S * BC * (1 - sq), S * (1 + sq), S * (1 - sq)); }, glow = e.flash > 0 ? Math.min(1, e.flash / 0.07) * 0.3 : 0;
  put(I.back);
  if (glow) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = glow; put(I.back); ctx.globalAlpha = al; ctx.globalCompositeOperation = 'source-over'; }
  if (I.dorsal && I.belly && I.top[0] && I.face[0]) for (const q of n.N) if (q.H.row) drawRest(ctx, g, e, q, I);
  put(I.front);
  if (I.dorsal && I.belly && I.top[0]) for (const q of n.N) if (!q.H.row) drawRest(ctx, g, e, q, I);
}
// 攻撃の上・自機の下
function warnDraw(ctx, e, w, g) {
  const n = e.nd, c = g.duel.cine, I = imgs();
  if (!n.N) setup(g, e);
  Object.assign(V, { z: g.fx.view.z, ex: g.fx.view.ex, ey: g.fx.view.ey });
  if (c || n.mode === 'air') { const t = c ? c.t : 1.0 + (n.t - 0.7) * 1.25; if (c) { n.roar = c.roar * 1.4; } arrival(ctx, g, e, t, I); return; }
  n.pop = 1;
  drawBody(ctx, g, e, I);
  for (const q of [n.c, n.s]) if (q && q.k === 'gulp' && q.x !== undefined) drawGulp(ctx, g, e, q, w);
  for (const L of n.G) if (L.st === 'warn' && !L.show) drawLane(ctx, g, L, w);
  if (g.duel.vats) drawVats(ctx, g, e);
  if (I.dorsal && I.top[0]) for (const L of n.G) drawLimb(ctx, g, L, I);
  // 門の奥で光る目
  ctx.globalCompositeOperation = 'lighter';
  for (const L of n.G) if (L.st === 'warn' && L.q) { const k = Math.min(1, L.t / 0.25), x = L.x + Math.cos(L.a) * 22, y = L.y + Math.sin(L.a) * 22; for (const s of [-1, 1]) { ctx.globalAlpha = k; ctx.drawImage(softSprite('#ff5a20'), x - Math.sin(L.a) * 14 * s - 20, y + Math.cos(L.a) * 14 * s - 20, 40, 40); } }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  drawLamps(ctx, g, e);
}
// 吸い込む風：口へ集まる筋
function drawGulp(ctx, g, e, c, w) {
  const pre = c.t < GULP.T, k = pre ? c.t / GULP.T : 1, R = 760, h = GULP.half;
  const A = g.duel.arena;
  ctx.save(); ctx.beginPath(); ctx.rect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0); ctx.clip();
  const G = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, R); G.addColorStop(0, `rgba(255,120,80,${0.5 * k})`); G.addColorStop(1, 'rgba(255,160,120,0.06)');
  ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(c.x, c.y); ctx.arc(c.x, c.y, R, c.a - h, c.a + h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(c.x + Math.cos(c.a + h * s) * 30, c.y + Math.sin(c.a + h * s) * 30); ctx.lineTo(c.x + Math.cos(c.a + h * s) * R, c.y + Math.sin(c.a + h * s) * R); } warnLine(ctx, RED, 0.85, w * 0.5); ctx.globalAlpha = 1;
  if (!pre) { ctx.strokeStyle = 'rgba(255,244,232,0.75)'; ctx.lineCap = 'round'; for (let i = 0; i < 26; i++) { const u = (i * 0.618034) % 1, q = (((i * 0.37 + g.clock * 1.5) % 1) + 1) % 1, d = R * (1 - q) ** 1.4, a = c.a + (u * 2 - 1) * h * 0.94, l = 20 + 70 * (1 - q); ctx.globalAlpha = Math.min(1, q * 3) * 0.7; ctx.lineWidth = 1.6 + 2 * (i % 3 === 0); ctx.beginPath(); ctx.moveTo(c.x + Math.cos(a) * d, c.y + Math.sin(a) * d); ctx.lineTo(c.x + Math.cos(a) * (d + l), c.y + Math.sin(a) * (d + l)); ctx.stroke(); } ctx.globalAlpha = 1; }
  ctx.restore();
}
// 弾む矢印と短い字（酒樽の上）
function sign(ctx, g, x, y, text, col) {
  const b = y - 44 - Math.abs(Math.sin(g.clock * 6)) * 8;
  ctx.beginPath(); ctx.moveTo(x, b + 18); ctx.lineTo(x - 12, b + 2); ctx.lineTo(x, b + 7); ctx.lineTo(x + 12, b + 2); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.stroke(); ctx.fillStyle = col; ctx.fill();
  ctx.font = '700 20px "IBM Plex Sans JP", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeText(text, x, b - 6); ctx.fillText(text, x, b - 6);
}
// 床：灯の段はほの暗く、嵐の段は青く、最後の段は赤い河
function under(ctx, g, e) {
  const n = e.nd, A = g.duel.arena;
  if (!n.lv || n.storm === undefined && n.lv === undefined) return;
  const k = n.storm === undefined ? 1 : Math.min(1, (g.clock - n.storm) / 1.2);
  ctx.fillStyle = [0, `rgba(20,4,10,${0.5 * k})`, `rgba(6,10,26,${0.55 * k})`, `rgba(40,6,4,${0.42 * k})`][n.lv];
  ctx.fillRect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
  if (n.river !== undefined) river(ctx, e.x, e.y + 60 * big(e), 84 * big(e), (A.x1 - A.x0) * 0.27, (A.y1 + 80 - e.y) * Math.min(1, (g.clock - n.river) / 1.2), g.clock, 0.36);
}
// 河：蛇行するひとつの流れ。流れに沿った線・水面の波・縁と先のしぶき（浮世絵の川の描き方）。x・y わき出る所、w0・w1 上と下の幅の半分、len いまの長さ、al 濃さ
const hsh = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
function river(ctx, x, y, w0, w1, len, t, al) {
  if (len < 24) return;
  const M = 30, ALL = 1000, W = (d) => w0 + (w1 - w0) * Math.min(1, d / 760) ** 1.1, mid = (d) => x + 58 * Math.sin(d / 128 + 0.5) * Math.min(1, d / 260) + 5 * Math.sin(d / 60 - t * 3), at = (q, d) => mid(d) + q * W(d), edge = (q, d) => at(q, d) + q * (6 * Math.sin(d / 34 - t * 3 + q * 2) + 4 * Math.sin(d / 15 - t * 4.4)) * Math.min(1, d / 90), front = (q) => len - 34 * q * q - 16 * Math.abs(Math.sin(q * 8 + t * 1.4)), foam = [];
  const body = () => { ctx.beginPath(); for (let i = 0; i <= M; i++) { const d = (i / M) * (len - 40); ctx.lineTo(edge(-1, d), y + d); } for (let i = 0; i <= 26; i++) { const q = (i / 26) * 2 - 1, d = front(q); ctx.lineTo(at(q, d), y + d); } for (let i = M; i >= 0; i--) { const d = (i / M) * (len - 40); ctx.lineTo(edge(1, d), y + d); } ctx.closePath(); };
  ctx.save();
  body();
  const G = ctx.createLinearGradient(0, y, 0, y + ALL); G.addColorStop(0, 'rgba(110,6,8,0)'); G.addColorStop(0.07, '#7a080a'); G.addColorStop(0.35, '#b4170f'); G.addColorStop(1, '#e0392a');
  ctx.globalAlpha = al; ctx.fillStyle = G; ctx.fill(); ctx.clip();
  ctx.lineCap = ctx.lineJoin = 'round';
  // 流れに沿った線
  for (let i = 0; i < 13; i++) {
    const q = ((i + 0.5) / 13) * 2 - 1, k = i % 3;
    ctx.beginPath(); for (let d = 0; d <= len; d += 26) ctx.lineTo(at(q + 0.05 * Math.sin(d / 52 + i * 2.1 - t * 1.6), d), y + d);
    ctx.globalAlpha = al * [0.42, 0.5, 0.36][k]; ctx.strokeStyle = ['#4a0406', '#ff7250', '#6a080a'][k]; ctx.lineWidth = [8, 2.4, 4][k]; ctx.stroke();
  }
  // 水面の波：流れていく小さな山形
  for (let i = 0; i < 40; i++) {
    const q = hsh(i) * 1.7 - 0.85, d = (hsh(i + 50) * ALL + t * (150 + 70 * hsh(i + 9))) % ALL, l = 9 + 13 * hsh(i + 21);
    if (d > len - 30) continue;
    const X = at(q, d), Y = y + d; ctx.globalAlpha = al * 0.8 * Math.min(1, d / 80); ctx.strokeStyle = i % 3 ? '#ffb498' : '#fff0e6'; ctx.lineWidth = 2 + hsh(i + 33) * 1.6; ctx.beginPath(); ctx.moveTo(X - l, Y); ctx.quadraticCurveTo(X - l * 0.4, Y + l * 0.62, X, Y + l * 0.12); ctx.quadraticCurveTo(X + l * 0.4, Y + l * 0.62, X + l, Y); ctx.stroke();
  }
  ctx.restore();
  // 縁と先のしぶき
  for (const q of [-1, 1]) for (let i = 4; i < 74; i++) { const d = (i / 74) * (len - 46), r = 1.4 + 4.2 * hsh(i * 3 + q) * (0.6 + 0.4 * Math.sin(i + t * 6)); foam.push([edge(q, d) + q * (hsh(i + 70) * 7 - 3), y + d, r]); }
  for (let i = 0; i <= 44; i++) { const q = (i / 44) * 2 - 1, d = front(q); foam.push([at(q, d) + 6 * Math.sin(i * 2.7), y + d + 5 * Math.sin(i * 1.9 + t * 7), 4 + 7 * hsh(i + 11)]); }
  ctx.globalAlpha = al; ctx.fillStyle = '#7a0a0a'; ctx.beginPath(); for (const [a, b, c] of foam) { ctx.moveTo(a + c + 1.6, b); ctx.arc(a, b, c + 1.6, 0, TAU); } ctx.fill();
  ctx.fillStyle = '#ffe8dc'; ctx.beginPath(); for (const [a, b, c] of foam) { ctx.moveTo(a + c, b); ctx.arc(a, b, c, 0, TAU); } ctx.fill();
  ctx.globalAlpha = 1;
}
// 自機より上：霧・落ちる頭・寝息・落ちてくる剣・草薙剣
function over(ctx, g, e) {
  const n = e.nd, T = g.clock, p = g.player, z = g.zoom * g.dpr;
  if (!n.N) return;
  if (n.mode === 'cine' || n.mode === 'air') { const c = g.duel.cine, t = c ? c.t : 1 + (n.t - 0.7) * 1.25; if (t > 2.6) mist(ctx, g, e, Math.min(1, (t - 2.6) / 0.5)); return; }
  mist(ctx, g, e, 1, n.lv === 2);
  // 荒れた空：体の上に湧く黒い雲と、ときどきの稲光
  if (n.lv === 2) { const A = g.duel.arena, k = n.storm === undefined ? 1 : Math.min(1, (T - n.storm) / 1.2), s = softSprite('#1a1c2c'), f = Math.sin(T * 1.7) > 0.965 ? 1 : 0; for (let i = 0; i < 9; i++) { const x = A.x0 + ((i / 8) * (A.x1 - A.x0)) + Math.sin(T * 0.3 + i) * 24, R = 96; ctx.globalAlpha = 0.6 * k; ctx.drawImage(s, x - R * 1.4, A.y0 - R * 0.9, R * 2.8, R * 1.5); if (f && i % 3 === 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.drawImage(softSprite(RAIN), x - R * 1.4, A.y0 - R * 0.9, R * 2.8, R * 1.5); ctx.globalCompositeOperation = 'source-over'; } } ctx.globalAlpha = 1; }
  // 飛んでいく頭
  const I = imgs(); Object.assign(V, { z: g.fx.view.z, ex: g.fx.view.ex, ey: g.fx.view.ey });
  if (I.top[0] && I.face[1]) for (const b of n.bits) { ctx.globalAlpha = Math.max(0, Math.min(1, (1.3 - b.t) / 0.4)); const k = 0.24 * R0 * big(e) * (b.low ? 12 : 10.4); if (b.low) headAt(ctx, I.top[1], [b.x, b.y, b.a], TOP, 0, k * 0.8, flipFor(b.a), V); else headAt(ctx, I.face[1], [b.x, b.y, b.a], FACE, Math.PI, k, Math.cos(b.a) > 0, V); ctx.globalAlpha = 1; }
  // 眠っている頭：寝息と、弱点の輪。残り時間が短い弧で減る
  for (const L of n.G) if (L.st === 'sleep') {
    const [x, y] = tip(L, 0.84), r = 46 + 3 * Math.sin(T * 9), k = 1 - L.t / L.T;
    ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + k * TAU); warnLine(ctx, GOLD, 1, 0.9); ctx.globalAlpha = 1;
    ctx.font = '700 22px "Rajdhani", sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (let i = 0; i < 3; i++) { const u = (T * 0.55 + i / 3) % 1, s = 0.6 + u * 0.7; ctx.save(); ctx.translate(x + 26 + u * 26 + Math.sin(u * 7) * 5, y - 26 - u * 44); ctx.scale(s, s); ctx.globalAlpha = Math.sin(u * Math.PI); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,8,30,0.9)'; ctx.strokeText('Z', 0, 0); ctx.fillStyle = '#e8f0ff'; ctx.fillText('Z', 0, 0); ctx.restore(); }
  }
  // 酒樽の使い道：首が狙っている間だけ
  if (n.fin && n.fin.st === 'aim') { const v = g.duel.vats[0], bad = n.fin.H.some((h) => !h.L || !h.L.vat); if (bad) sign(ctx, g, v.x, v.y - 18, '首に飲ませる', GOLD); }
  // 十拳剣が落ちてくる
  for (const s of n.S) strike(ctx, g, s);
  drawSword(ctx, g, e, z);
}
// 十拳剣が落ちて斬る（道中の酒だまりでも使う）。s：{ x, y, t, T 落ちきる秒数, a 斬る首の向き, chip 刃が欠ける, l 光の長さ }
export function strike(ctx, g, s) {
  if (s.t <= (s.hang ? -SAKE.hang : 0)) return;
  {
    // hang：上に現れて光ってから落ちる
    const wait = s.hang && s.t < 0 ? 1 + s.t / SAKE.hang : 1, k = Math.max(0, Math.min(1, s.t / s.T)), c = totsuka(g.zoom * g.dpr), y = s.y - 30 - (1 - k ** 3) * (s.hang ? 300 : 620) - (s.t < 0 ? 26 * Math.sin(wait * Math.PI * 0.5) : 26 * (1 - k)), q = s.big ? 1.5 : 1.05, al = s.t > s.T ? Math.max(0, 1 - (s.t - s.T) / 0.45) : s.hang ? Math.min(1, wait * 2.4) : Math.min(1, k * 3);
    if (s.hang && s.t < 0.05) { const u = Math.min(1, Math.max(0, (wait - 0.25) / 0.6)), R = 74 * Math.sin(u * Math.PI); if (R > 1) { ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(softSprite('#fff0c8'), s.x - R * 1.5, y - 40 - R * 1.5, R * 3, R * 3); ctx.drawImage(starSprite('#ffffff'), s.x - R, y + 6 * q - R, R * 2, R * 2); ctx.globalCompositeOperation = 'source-over'; } }
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 * al; ctx.fillStyle = '#ffe8d0'; ctx.beginPath(); ctx.moveTo(s.x - 5, y - 520); ctx.lineTo(s.x + 5, y - 520); ctx.lineTo(s.x + 12, y + 60); ctx.lineTo(s.x - 12, y + 60); ctx.closePath(); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = al; ctx.save(); ctx.translate(s.x, y - 60); if (s.chip && s.t > s.T) ctx.rotate((s.t - s.T) * 2.4); ctx.drawImage(c, -c.half * q, -c.half * q, c.half * 2 * q, c.half * 2 * q); ctx.restore(); ctx.globalAlpha = 1;
    // 斬った瞬間の、横一文字の光
    const u = (s.t - s.T) / 0.3; if (u >= 0 && u < 1) { const a = s.chip ? 0 : s.a + Math.PI / 2, l = (s.l || 260) * Math.min(1, u * 5), h = 13 * (1 - u); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(-l, 0); ctx.lineTo(0, -h); ctx.lineTo(l, 0); ctx.lineTo(0, h); ctx.closePath(); ctx.fill(); ctx.restore(); }
  }
}
function drawSword(ctx, g, e, z) {
  const s = e.nd.sword, p = g.player, T = g.clock;
  if (!s || s.t < 0) return;
  const c = kusanagi(z);
  if (!s.got) {
    // 跳ね上がって、床に刺さる
    const k = Math.min(1, s.t / 0.85), x = s.x0 === undefined ? s.x : s.x0 + (s.x - s.x0) * k, y = (s.y0 === undefined ? s.y : s.y0 + (s.y - s.y0) * k) - Math.sin(k * Math.PI) * 240, bob = k >= 1 ? 0 : (1 - k) * 14;
    if (k >= 1) { ctx.globalCompositeOperation = 'lighter'; const G = ctx.createLinearGradient(0, y - 420, 0, y + 20); G.addColorStop(0, 'rgba(184,255,228,0)'); G.addColorStop(1, 'rgba(184,255,228,0.55)'); ctx.fillStyle = G; const w = 24 + 4 * Math.sin(T * 5); ctx.fillRect(x - w, y - 420, w * 2, 440); ctx.globalCompositeOperation = 'source-over'; ctx.beginPath(); ctx.arc(x, y + 14, 44 + 5 * Math.sin(T * 6), 0, TAU); warnLine(ctx, JADE, 1, 0.7); ctx.globalAlpha = 1; }
    ctx.save(); ctx.translate(x, y - 40); ctx.rotate(bob); ctx.scale(1.1, 1.1); ctx.drawImage(c, -c.half, -c.half, c.half * 2, c.half * 2); ctx.restore();
    if (k >= 1) sign(ctx, g, x, y - 78, '剣を取る', JADE);
    return;
  }
  // 連撃：左右に薙ぐ三日月の光。剣は、いちばん新しい一振りの先にある
  const R = e.nd.rush, last = R.cuts[R.cuts.length - 1];
  ctx.globalCompositeOperation = 'lighter';
  for (const w of R.cuts) { const u = Math.min(1, w.t / 0.13), a0 = w.a - w.side * 1.75; crescent(ctx, p.x, p.y, w.R, a0, a0 + w.side * 3.5 * u, 1 - Math.max(0, (w.t - 0.1) / 0.2)); }
  for (const w of R.waves) { const u = w.t / w.T, q = Math.atan2(w.ty - w.y, w.tx - w.x), h = 66; ctx.save(); ctx.translate(w.x + (w.tx - w.x) * u, w.y + (w.ty - w.y) * u); ctx.rotate(q); for (const [k, col] of [[1, '#3ac8a0'], [0.8, JADE], [0.5, '#ffffff']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-10, -h); ctx.quadraticCurveTo(34 * k + 8, 0, -10, h); ctx.quadraticCurveTo(4 * k, 0, -10, -h); ctx.fill(); } ctx.restore(); }
  // 体に走る斬り跡
  for (const m of R.marks) { const u = Math.max(0, m.t) / 0.26, l = m.l * Math.min(1, u * 5), h = 11 * (1 - u); ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(m.a); for (const [k, col] of [[1.9, '#3ac8a0'], [1, '#ffffff']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-l, 0); ctx.lineTo(0, -h * k); ctx.lineTo(l, 0); ctx.lineTo(0, h * k); ctx.closePath(); ctx.fill(); } ctx.restore(); }
  ctx.globalCompositeOperation = 'source-over';
  let x = p.x + 34, y = p.y - 34, r = Math.PI * 0.8, k = 0.9;
  if (R.end !== null) {
    // 大斬りの前：剣を天へ掲げる
    const u = Math.min(1, R.end / (SWORD.rest * 0.6)); x = p.x; y = p.y - 60 - 26 * u; r = Math.PI; k = 1.1 + 0.6 * u;
    ctx.globalCompositeOperation = 'lighter'; const q = 90 + 70 * u; ctx.drawImage(softSprite(JADE), x - q, y - q, q * 2, q * 2); const G = ctx.createLinearGradient(0, y - 460, 0, y); G.addColorStop(0, 'rgba(184,255,228,0)'); G.addColorStop(1, `rgba(214,255,240,${0.7 * u})`); ctx.fillStyle = G; ctx.fillRect(x - 16 * u, y - 460, 32 * u, 460); ctx.globalCompositeOperation = 'source-over';
  } else if (last) { const u = Math.min(1, last.t / 0.13), q = last.a - last.side * 1.75 + last.side * 3.5 * u; x = p.x + Math.cos(q) * last.R * 0.5; y = p.y + Math.sin(q) * last.R * 0.5; r = q - Math.PI / 2; k = 1.35; }
  ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.scale(k, k); ctx.drawImage(c, -c.half, -c.half, c.half * 2, c.half * 2); ctx.restore();
}
// 三日月の光。a0 から a1 まで薙ぐ、f 濃さ
function crescent(ctx, x, y, R0, a0, a1, f) {
  const m = 20;
  for (const [R, R1, col, al] of [[R0, 0.52, '#3ac8a0', 0.4], [R0 * 0.97, 0.72, JADE, 0.6], [R0 * 0.93, 0.86, '#ffffff', 0.9]]) { ctx.globalAlpha = al * f; ctx.fillStyle = col; ctx.beginPath(); for (let i = 0; i <= m; i++) { const q = a0 + (a1 - a0) * (i / m); ctx.lineTo(x + Math.cos(q) * R, y + Math.sin(q) * R); } for (let i = m; i >= 0; i--) { const t = i / m, q = a0 + (a1 - a0) * t, r = R * (1 - (1 - R1) * Math.sin(t * Math.PI * 0.9 + 0.12)); ctx.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r); } ctx.closePath(); ctx.fill(); }
  ctx.globalAlpha = 1;
}
// 倒したあと：体が赤い河になって流れ落ち、雲が割れて、剣が天へ昇る（「天照大御神に白し上げたまひき」）
function after(ctx, g, dt) {
  const s = g.duel.sky;
  if (!s) return;
  if (g.boss && g.boss.alive) { g.duel.sky = null; return; }
  s.t += dt;
  const Z = g.duel.last, zu = Z ? s.t / 0.5 : 1;
  if (zu < 1) { const A = g.duel.arena, l = (A.x1 - A.x0) * 0.75 * Math.min(1, zu * 6), h = 46 * (1 - zu); ctx.save(); ctx.translate(Z.x, Z.y); ctx.rotate(-0.16); ctx.globalCompositeOperation = 'lighter'; for (const [q, col] of [[2, '#3ac8a0'], [1.3, JADE], [0.7, '#ffffff']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-l, 0); ctx.quadraticCurveTo(0, -h * q, l, 0); ctx.quadraticCurveTo(0, h * q * 0.6, -l, 0); ctx.fill(); } ctx.restore(); }
  const A = g.duel.arena, k = Math.min(1, s.t / 1.3), W = A.x1 - A.x0, I = imgs(), S = BODY * s.b, f = Math.max(0, 1 - s.t / 0.9);
  if (f > 0 && I.back) { ctx.globalAlpha = f; for (const im of [I.back, I.front]) if (im) ctx.drawImage(im, s.x - S / 2, s.y - S * BC + (1 - f) * 60, S, S * (1 - (1 - f) * 0.3)); ctx.globalAlpha = 1; }
  // 河
  ctx.save(); ctx.beginPath(); ctx.rect(A.x0, A.y0, W, A.y1 - A.y0); ctx.clip();
  river(ctx, s.x, s.y + 10 * s.b, 84 * s.b, W * 0.32, (A.y1 + 90 - s.y) * (1 - (1 - k) ** 2), s.t, 0.96);
  ctx.restore(); ctx.globalAlpha = 1;
  // 割れる雲と、差し込む光、昇る剣
  const q = Math.max(0, Math.min(1, (s.t - 0.5) / 0.9)), cx = s.sx + (s.x - s.sx) * q, cy = s.sy + (A.y0 - 60 - s.sy) * Math.max(0, (s.t - 0.7) / 1.9) ** 1.7;
  ctx.globalCompositeOperation = 'lighter';
  for (const [w, al] of [[1, 0.2], [0.72, 0.22], [0.42, 0.3]]) { const R = ctx.createLinearGradient(0, A.y0 - 120, 0, A.y1); R.addColorStop(0, `rgba(236,255,246,${al * 2 * q})`); R.addColorStop(1, 'rgba(184,255,228,0)'); ctx.fillStyle = R; ctx.beginPath(); ctx.moveTo(cx - 34 * w, A.y0 - 140); ctx.lineTo(cx + 34 * w, A.y0 - 140); ctx.lineTo(cx + 170 * q * w, A.y1); ctx.lineTo(cx - 170 * q * w, A.y1); ctx.closePath(); ctx.fill(); }
  ctx.globalCompositeOperation = 'source-over';
  const C = softSprite('#eef4ff'); for (let i = 0; i < 12; i++) { const d = i % 2 ? 1 : -1, x = s.x + d * (40 + i * 24 + q * 90), y = A.y0 - 30 + (i % 4) * 16, r = 80; ctx.globalAlpha = 0.5 * q; ctx.drawImage(C, x - r * 1.4, y - r * 0.5, r * 2.8, r); } ctx.globalAlpha = 1;
  const c = kusanagi(g.zoom * g.dpr), L = 1.25 + 0.3 * q; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(softSprite(JADE), cx - 100, cy - 100, 200, 200); ctx.drawImage(starSprite('#ffffff'), cx - 46, cy - 46, 92, 92); ctx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.PI); ctx.scale(L, L); ctx.drawImage(c, -c.half, -c.half, c.half * 2, c.half * 2); ctx.restore();
}

// at 構える高さ、own 場面でも戦いでも自分で描く（ふつうの絵・影・落ちてくる動きを使わない）、cine 場面の間、step 毎コマ
DRAGON.orochi = {
  glow: '#5a1a10', floor: ['190,70,44', '70,18,14'], wall: ['#d8341a', '#ff9a5a', '#ffd8b8'], at: place, own: true,
  mouth, decor: (z, v) => rubble('izumo', z, v, 1), begin, fall, stop, step, under, over, after, warn: warnDraw,
  cine(g, e, t, dt) { if (!e.nd.N) setup(g, e); omen(g, e, t, dt); if (t > 2.6 && !e.nd.burst) { e.nd.burst = true; for (let i = 0; i < 46; i++) { const a = rand(TAU), v = rand(120, 620); g.fx.add(e.x + Math.cos(a) * 90, e.y + Math.sin(a) * 50, Math.cos(a) * v, Math.sin(a) * v * 0.7, rand(0.6, 1.2), rand(22, 54), pick(['#4a3a44', '#6a5a66', '#cfd6e4']), 'dot', { drag: 0.95 }); } } },
  stage,
  die(g, e) {
    const n = e.nd, p = g.player, s = n.sword;
    if (n.N) for (const q of n.N) if (!q.cut) { const [x, y] = headOf(g, e, q); petals(g, x, y, 22, 420); q.cut = true; }
    petals(g, e.x, e.y + 20, 90, 700);
    g.duel.sky = { t: 0, x: e.x, y: e.y, b: big(e), sx: s && s.got ? p.x : s ? s.x : e.x, sy: s && s.got ? p.y - 20 : s ? s.y : e.y + 60 };
    g.duel.vats = [];
    audio.slash();
  },
  // 自動プレイ：首の通り道からは横へ、段の終わりは樽の近くへ、剣は拾いに行く
  avoid(g, side, v) {
    const e = g.boss, n = e.nd, p = g.player;
    if (!n.N) return;
    const go = (x, y, f) => { const d = Math.hypot(x - p.x, y - p.y); if (d < 8) return; v[0] += ((x - p.x) / d) * f; v[1] += ((y - p.y) / d) * f; };
    for (const L of n.G) {
      if (L.st === 'warn' && !L.show && !L.fin && inBeam(p.x, p.y, L.x, L.y, L.a, L.len + 40, L.w * 1.9)) side(L.x, L.y, L.a, L.w / 2 + 30);
      if (L.sweep && (L.st === 'warn' || L.st === 'go' || L.st === 'sweep')) { const [x] = tip({ ...L, u: 1 }), d = Math.cos(L.a) > 0 ? 1 : -1; if (Math.abs(p.y - L.y) < 260) v[0] += (p.x - x) * d < 70 ? d * 0.4 : 0; }
      if (L.st === 'sleep') { const [x, y] = tip(L, 0.84); if (Math.hypot(x - p.x, y - p.y) > 120) go(x, y, 0.12); }
    }
    for (const o of n.lamps) { const d = Math.hypot(o.x1 - p.x, o.y1 - p.y); if (d < 90) go(2 * p.x - o.x1, 2 * p.y - o.y1, 0.3 * (1 - d / 90)); }
    for (const c of [n.c, n.s]) if (c && c.k === 'gulp' && c.a !== undefined && c.x !== undefined) { const to = Math.atan2(p.y - c.y, p.x - c.x), d = turn(to, c.a), k = d < 0 ? -1 : 1; if (Math.abs(d) < 0.55) { v[0] += -Math.sin(to) * k * 0.3; v[1] += Math.cos(to) * k * 0.3; } }
    if (n.fin && n.fin.st === 'aim') { const q = g.duel.vats[0]; go(q.x, q.y + 34, 0.8); return; }
    if (n.sword) { if (!n.sword.got && n.sword.t > 0.9) go(n.sword.x, n.sword.y, 0.8); return; }
    // 奥に構えているので、攻撃の届く所まで近づいて戦う
    if (p.y > foot(e) + 150) go(e.x + (p.x - e.x) * 0.5, foot(e) + 90, 0.07);
  },
};
