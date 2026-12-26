// =====================================================================
//  赤い竜（第5章 STAGE 30。黙示録 12 章）：第 1 形態はゲヘナ・ドラゴンとして現れ、縦の STG のように撃つ（draco-stg.js）。
//  体力が尽きると、光に包まれて七つの頭の赤い竜に変身し（draco-scene.js の rise）、第 2 形態になる。
//  第 2 形態：天の縁から身を乗り出し、動かずに七つの頭と尾で攻める（技は draco-moves.js）。
//  決着：天からの光に打たれて地へ落ち、落とされた星が空へ帰る（draco-end.js の hurl）。
//  体力は 1 本を FORM で 2 つに分け、体力バーは形態ごとに満ちて見える（e.bar）。段は EDGE（0〜3 第 1 形態、4〜7 第 2 形態）
//  e.nd.c いましている技、e.nd.lv 段、e.nd.clk その段の秒数、e.nd.H 頭の動き、e.nd.N 首の骨
// =====================================================================
import { TAU, rand, randi, pick } from './util.js';
import { audio } from './audio.js';
import { AI } from './enemies.js';
import { bossPic, loadBossArt } from './boss-art.js';
import { enemySprite, softSprite, starSprite, bakedArt } from './render.js';
import { hashRng } from './gimmick-kit.js';
import { rubble } from './rubble.js';
import { DRAGON, coinRain, descend, turn, routed, finish, again } from './duel.js';
import { CURSE } from './fafnir.js';
import { even, tube, flipFor } from './neck.js';
import { HEADS, ORDER, neckOf, drawNeck, drawHead, drawWing, drawBody, tailLine, tailWid, spot, MOUTH, TOP } from './draco-body.js';
import { SHOTS, LONG, stepStg, stepShots, drawShots, gehMouth } from './draco-stg.js';
import { MOVES, LAND, stepMoves, warnMoves, overMoves, dropMoves, avoidMoves } from './draco-moves.js';
import { rise, SPIRIT } from './draco-scene.js';
import { hurl, goneSky } from './draco-end.js';

const R0 = 48;
// 形態の境目（体力の割合）と、段の境目（第 1 形態は 4 等分。第 2 形態は LEFT：段の終わりに残っている割合。最後の段だけ 1.6 倍長い）、段ごとの最低の秒数（[ふつう, BOSS モード]。火力が高くても、技をひととおり見せる）
export const FORM = 0.6814;
const LEFT = [3.6, 2.6, 1.6, 0].map((k) => k / 4.6), EDGE = [0.75, 0.5, 0.25, 0].map((k) => FORM + (1 - FORM) * k).concat(LEFT.map((k) => FORM * k)), MIN = [[15, 16, 16, 17, 16, 16, 16, 30], [4, 4, 4, 5, 5, 5, 5, 6]];
// 的（HP を本体と共有する見えない的）：頭 PARTS とその通り方 SOFT。腹と左右の前足 LIMBS（体のまんなかからの場所と半径）は胸と合わせて 1 つの体で、通り方は胸と同じ。上まで寄れば短い射程でも届く
const PARTS = [0, 3, 6], SOFT = 0.35, AWAY = 5000, LIMBS = [[0, 66, 68], [-74, 124, 50], [74, 124, 50]];
// 技の順番：[次の技までの秒数, 技]
const PLAN = [
  [[1, 'rings'], [1, 'spray']], [[1, 'cross'], [1, 'flower']], [[1, 'snake'], [1, 'stars']], [[1, 'works'], [1, 'frenzy']],
  [[0.9, 'organ'], [0.9, 'tail']], [[0.9, 'flood'], [0.9, 'fangs'], [0.9, 'river']], [[0.9, 'horns'], [0.9, 'crowns']], [[0.5, 'wrath']],
];
// 曲（draco）：第 2 形態の前半は聖歌と管弦楽だけ。体力が半分になった段（lv 6）の次の小節から、同じ曲にバンドが重なる（audio.js の layerBgm。はじめから重なっている形が draco2）。
// 重なった小節で竜が吠えて頭が燃え上がり、その 1 小節のあとに攻撃が始まる。BEAT は 1 拍（秒）
export const BEAT = 60 / 168;
export const RED = '#ff3a24', GOLD = '#ffd24a', EMBER = '#ff8a2a', INK = '#0c0306';
export const now = (g) => g.clock + ((g.duel && g.duel.xt) || 0);
export const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
export const span = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
// 体力バーに引く区切り（いまの形態のバーの長さを 1 とした割合）
const CUTS = [EDGE.slice(0, 3).map((x) => (x - FORM) / (1 - FORM)), LEFT.slice(0, 3)];
const stage = (left) => Math.max(0, EDGE.findIndex((x) => left >= x - 1e-6));
const gate = (e) => { const lv = e.nd.lv; e.floor = Math.max(1, Math.round(e.maxHp * EDGE[lv])); e.over = 0; e.bar = lv < 4 ? [FORM, 1] : [0, FORM]; e.cuts = CUTS[lv < 4 ? 0 : 1]; e.title = lv < 4 ? 'ゲヘナ・ドラゴン' : ''; };
const scaleOf = (A) => Math.max(0.66, Math.min(1, (A.y1 - A.y0) / 980, (A.x1 - A.x0) / 560));
// 第 2 形態：竜の体のまんなか・大きさ・自機が動く所
export const frame = (g) => { const A = g.duel.arena, q = scaleOf(A); return { q, x: (A.x0 + A.x1) / 2, y: A.y0 + 262 * q, x0: A.x0, x1: A.x1, y0: A.y0 + 440 * q, y1: A.y1, w: A.x1 - A.x0, h: A.y1 - A.y0 - 440 * q }; };

function setup(g, e) {
  const n = e.nd, A = g.duel.arena, q = scaleOf(A), F = frame(g);
  n.lv = n.lv ?? 0;
  // 呪いの箱を開けた数だけ、攻撃力も上がる（HP は出したときに掛けてある）
  if (e.curse === undefined) { const s = g.hazards.s; e.curse = (!g.rush && s && s.curse) || 0; e.dmg *= 1 + CURSE.dmg * e.curse; }
  Object.assign(n, { q, aw: A.W, ah: A.H, c: null, clk: 0, sw: 0, hurtT: 0, heads: n.heads || [], limbs: n.limbs || [], flap: 0, tw: 0, roar: 0, lift: 0, fx: [], stars: n.stars || heaven() });
  n.H = HEADS.map((h, i) => ({ ox: 0, oy: 0, oa: 0, k: 1, open: 0, on: 0, look: null, glow: 0, kick: 0, crown: true }));
  n.N = HEADS.map((h, i) => neckOf(i, F.x, F.y, q));
  e.r = Math.round((n.lv < 4 ? R0 : 74) * q);
  // 登場の場面の大きさ（R0）から、戦いの大きさへ縮んでいく（small 0〜1）
  n.small = n.lv ? 1 : 0; n.from = R0 / e.r;
  n.rage = n.lv > 5 ? 1 : 0; n.bt = 0; n.wt = 0; n.cue = null;
  if (n.lv < 4) { n.hx = F.x; n.hy = A.y0 + 150 * q; } else place(g, e);
}
// 第 2 形態の居場所（当たり判定の中心は胸）
export function place(g, e) { const F = frame(g); e.x = F.x; e.y = F.y - 4 * F.q - (e.nd.lift || 0); }

// ---------------------------------------------------------------- 毎コマ
function step(g, e, dt) {
  const n = e.nd, p = g.player, A = g.duel.arena;
  if (n.mode !== 'roam') return;
  if (!n.H) setup(g, e);
  if (A.W !== n.aw || A.H !== n.ah) { n.q = scaleOf(A); n.aw = A.W; n.ah = A.H; e.r = Math.round((n.lv < 4 ? R0 : 74) * n.q); }
  e.air = true; n.z = 1; e.vx = e.vy = 0;
  // 弾が多いので、この竜と戦っている間は、自機の攻撃をずっと薄く描く（veil.js）
  g.duel.thin = Math.min(1, (g.duel.thin || 0) + dt * SHRINK);
  reach(g, n.lv < 4 ? REACH : 1);
  const down = e.breakT > 0;
  n.clk += down ? 0 : dt;
  n.hurtT = Math.max(0, n.hurtT - dt); n.roar = Math.max(0, n.roar - dt * 1.1);
  if (n.lv < 4) stepOne(g, e, dt, down); else stepTwo(g, e, dt, down);
  // 体力バーは、最低の秒数より速くは減って見えない（空になったまま待つように見えないように）
  { const a = n.lv ? EDGE[n.lv - 1] : 1, b = EDGE[n.lv]; e.least = b + (a - b) * Math.max(0, 1 - n.clk / MIN[g.rush ? 1 : 0][n.lv]); }
  // 段の境目：最低の秒数を過ぎてから進む
  // BOSS モードで力の差が大きいときは、秒数を待たずに、その形態を終わらせる（2 周目からは、そのまま決着）
  const rout = routed(g, e);
  if (rout && again(g)) { n.c = null; n.lift = 0; dropMoves(e); finish(g, e); return; }
  if (e.hp <= e.floor && (rout || n.clk > MIN[g.rush ? 1 : 0][n.lv]) && !down && !n.lift) {
    if (n.lv === 3 || (rout && n.lv < 3)) { e.hp = Math.min(e.hp, Math.round(e.maxHp * FORM)); rise(g, e); } else if (n.lv === 7 || (rout && n.lv > 3)) hurl(g, e); else fall(g, e, n.lv + 1);
  }
  void p;
}
// 第 1 形態と戦っている間だけの、攻撃範囲の倍率。囲いが縦に長く、竜が奥で動くので、短い射程のウェポンでも届くように（第 2 形態は体が大きいので要らない）
const REACH = 1.2;
function reach(g, k) { if (g.duel.reach === k) return; g.duel.reach = k; g.weaponStat(); }
// 第 1 形態：撃っている間は止まり、技の終わりがけに、撃ちながら次の場所へ動く。MOVE：動く秒数と、技の終わりの何秒前から動くか
const MOVE = { T: 1.7, lead: 2.1 };
function go(g, e, x, y, T) { e.nd.mv = { t: 0, T, x0: e.x, y0: e.y, x1: x, y1: y }; }
// 次の場所：いまの場所から離れた、自機の上あたり
function nextSpot(g, e) {
  const n = e.nd, A = g.duel.arena, w = A.x1 - A.x0, cx = (A.x0 + A.x1) / 2, L = Array.from({ length: 8 }, () => cx + rand(-0.26, 0.26) * w).filter((x) => Math.abs(x - e.x) > w * 0.2), x = L.length ? L.sort((a, b) => Math.abs(a - g.player.x) - Math.abs(b - g.player.x))[Math.min(1, L.length - 1)] : cx + (e.x > cx ? -1 : 1) * w * 0.2;
  go(g, e, x, A.y0 + rand(140, 182) * n.q, MOVE.T);
}
function stepOne(g, e, dt, down) {
  const n = e.nd, A = g.duel.arena, cx = (A.x0 + A.x1) / 2;
  // 戦いの始まりに、竜と自機がいっしょに縮む
  if (n.small < 1) { if (!n.small) { g.fx.ring(e.x, e.y, 4.2 * e.r, 1.6 * e.r, 0.5, '#ffd08a', 6); audio.whoosh(); } n.small = Math.min(1, n.small + dt * SHRINK); }
  shrink(g, dt, 1);
  if (!n.mv) go(g, e, cx, A.y0 + 150 * n.q, 1);
  if (n.c && !n.c.mv && n.c.t > LONG[n.c.k] - MOVE.lead) { n.c.mv = true; nextSpot(g, e); }
  const m = n.mv, was = e.x;
  if (!down && m.t < m.T) { m.t += dt; const k = smooth(m.t / m.T); e.x = m.x0 + (m.x1 - m.x0) * k; e.y = m.y0 + (m.y1 - m.y0) * k; }
  // 体の傾き：動く速さに合わせる
  n.vx = (n.vx || 0) + ((e.x - was) / Math.max(dt, 1e-3) * 0.3 - (n.vx || 0)) * Math.min(1, dt * 8);
  stepStg(g, e, dt);
  stepShots(g, e, dt, { x: e.x, w: e.r * 1.9, y: e.y + e.r * 0.8 });
}
// 弾幕の間は、自機が当たり判定の大きさまで縮む。to 1 縮む・0 戻る。SHRINK：1 秒に進む割合
const SHRINK = 1.25;
function shrink(g, dt, to) {
  const D = g.duel, p = g.player, was = D.mini || 0;
  if (to === was) return;
  if (was === 1 - to) { g.fx.ring(p.x, p.y, to ? 56 : 8, to ? 8 : 56, 0.6, '#ffffff', 4); audio.clink(1); }
  D.mini = to ? Math.min(1, was + dt * SHRINK) : Math.max(0, was - dt * SHRINK);
}
// バンドが重なった小節：[拍, 燃え上がる頭] と、攻撃が始まる拍
const CUE = [[0, [3]], [0.5, [2, 4]], [1, [1, 5]], [1.5, [0, 6]]], GO = 4;
// 曲の拍 n.bt（音が出ないときは、同じ速さで数える）と、バンドが重なるところ n.cue { at 重なった拍, q そこからの拍 }
function stepBeat(g, e, dt) {
  const n = e.nd, b = audio.bgmBeat(), F = frame(g), c = n.cue;
  n.wt += dt;
  n.bt = b >= 0 ? b : n.bt + dt / BEAT;
  if (!c) { n.rage = Math.min(1, n.rage + dt); return; }
  if (c.at === null) {
    if (!audio.layered && n.wt < (b >= 0 ? 2.5 : 0.5)) return;
    c.at = b >= 0 ? Math.round(n.bt / 4) * 4 : n.bt;
    n.roar = 1.6; n.beat = 1.7;
    audio.roar(1); g.hooks.haptic(); g.fx.shake(26);
    for (const [R, col, w] of [[720, '#ffffff', 12], [520, '#ffd27a', 14], [380, '#ff5a3a', 12]]) g.fx.ring(F.x, F.y, 24, R, 0.6, col, w);
  }
  const was = c.q, q = c.q = n.bt - c.at;
  n.rage = Math.min(1, n.rage + dt);
  for (const [t, L] of CUE) if (was < t && q >= t) for (const i of L) { const h = n.H[i], [x, y] = mouthOf(n, i); h.on = (GO + 0.5 - t) * BEAT; h.glow = 1; h.col = LAND[i].h; h.kick = 0.7; g.fx.ring(x, y, 8, 130, 0.4, LAND[i].h, 8); }
  for (const h of n.H) if (h.on > 0) h.glow = Math.max(h.glow, 0.7);
  if (q >= GO) { n.cue = null; n.hold = 0; n.cd = 0; }
}
// 拍ごとに 1 から 0 へ引いていく強さ（背景の光と、頭の揺れ）
export const pulse = (n, late = 0) => (n.rage > 0 && n.bt > late ? n.rage * Math.exp(-4.5 * ((n.bt - late) % 1)) : 0);
// 第 2 形態：首がゆらぎ、狙う所があればそちらを向く
export function sway(g, e, dt) {
  const n = e.nd, F = frame(g), T = now(g), down = e.breakT > 0, r = 1 - Math.exp(-dt * 7);
  n.flap = Math.sin(T * 1.5) * 0.55 + (n.beat || 0);
  n.beat = (n.beat || 0) * Math.exp(-dt * 3);
  n.tw += ((n.tg || 0) - n.tw) * (1 - Math.exp(-dt * 4));
  for (let i = 0; i < 7; i++) {
    const h = n.H[i], S = HEADS[i], sg = S.h[0] < 0 ? -1 : 1;
    let oa = Math.sin(T * 0.9 + i * 1.3) * 0.05, ox = Math.sin(T * 1.05 + i * 1.7) * 5, oy = Math.cos(T * 0.85 + i * 2.1) * 6;
    if (h.look && !S.face) { const m = n.N[i][n.N[i].length - 1], to = Math.atan2(h.look[1] - m[1], h.look[0] - m[0]); oa += Math.max(-1.15, Math.min(1.15, turn(to, S.a))); }
    if (S.face && h.look) ox += Math.max(-1, Math.min(1, (h.look[0] - F.x) / 200)) * 16;
    if (down) { oy += 46 + 8 * Math.sin(T * 2 + i); oa += sg * 0.4; }
    // 冠を奪われた頭は、うなだれている
    // 決着で撃たれた頭は、力なく垂れる
    if (h.dead) { oy += S.face ? 60 : 96; oa += S.face ? 0 : sg * 0.7; }
    h.ox += (ox * F.q - h.ox) * r; h.oy += (oy * F.q - h.oy) * r; h.oa += (oa - h.oa) * r;
    h.kick *= Math.exp(-dt * 6);
    h.open += ((h.on > 0 || n.roar > 0.25 ? 1 : 0) - h.open) * (1 - Math.exp(-dt * 16));
    h.on = Math.max(0, h.on - dt); h.glow = Math.max(0, h.glow - dt * 1.6);
    // バンドが入ってからは、頭が拍に乗って揺れる
    n.N[i] = neckOf(i, F.x, F.y - n.lift, F.q, { ox: h.ox - sg * h.kick * 18, oy: h.oy - h.kick * 26 + 8 * pulse(n, 0.05 * Math.abs(i - 3)), oa: h.oa, k: h.k });
  }
  for (const s of n.stars) { if (s.on < 1 && !s.off) s.on = Math.min(1, s.on + dt * 0.7); if (s.off > 0) s.off = Math.max(0, s.off - dt); }
}
function stepTwo(g, e, dt, down) {
  const n = e.nd, p = g.player, F = frame(g);
  // 途中保存から第 2 形態に戻ったときは、曲も赤い竜のものにする
  if (!n.song) { n.song = true; const k = n.lv > 5 ? 'draco2' : 'draco'; if (!audio.bgmTrack || audio.bgmTrack.name !== k) audio.playBgm(k, false, true); }
  if (n.lv > 5) stepBeat(g, e, dt);
  sway(g, e, dt); place(g, e);
  // 竜のいる天へは上がれない
  if (p.y < F.y0 - 24) p.y = F.y0 - 24;
  stepMoves(g, e, dt);
  // 自機は第 1 形態と同じ大きさまで縮む。最後の段（弾幕だけ）では、上へ撃ち返す
  const stg = n.lv === 7;
  shrink(g, dt, 1);
  stepShots(g, e, dt, { x: F.x, w: 128 * F.q, y: F.y + 150 * F.q }, stg && !!n.c && n.c.t > 0.6);
  // 的：腹と前足、頭。技で空へ上がっている間は当たらない
  while (n.limbs.length < LIMBS.length) { const t = g.spawnEnemy('dracopart', e.x, e.y); Object.assign(t, { shareTo: e, limb: e, hp: 2e12, maxHp: 2e12, dmg: 0, air: true, asleep: true }); n.limbs.push(t); }
  e.limb = e;
  while (n.heads.length < PARTS.length) { const t = g.spawnEnemy('dracopart', e.x, e.y); Object.assign(t, { shareTo: e, shareMul: SOFT, hp: 1e12, maxHp: 1e12, dmg: 0, air: true, asleep: true }); n.heads.push(t); }
  e.asleep = n.lift > 160;
  const on = !e.asleep;
  n.heads.forEach((h, i) => { const [x, y] = headAt(n, PARTS[i]); h.asleep = !on; h.x = on ? x : e.x; h.y = on ? y : e.y - AWAY; });
  n.limbs.forEach((h, i) => { const [x, y, r] = LIMBS[i]; h.asleep = !on; h.r = Math.round(r * F.q); h.x = F.x + x * F.q; h.y = on ? F.y - n.lift + y * F.q : e.y - AWAY; });
  void down;
}
AI.dracopart = (g, e, dt, dist, mv) => { mv.spd = 0; e.vx = e.vy = 0; if (!e.shareTo || !e.shareTo.alive) e.alive = false; };
// 頭 i の口・冠の場所と、頭のまんなか
export const mouthOf = (n, i) => spot(i, n.N[i], n.q, MOUTH, { oa: n.H[i].oa });
export const topOf = (n, i) => spot(i, n.N[i], n.q, TOP, { oa: n.H[i].oa });
const headAt = (n, i) => { const [a, b] = mouthOf(n, i), [c, d] = topOf(n, i); return [(a + c) / 2, (b + d) / 2]; };

AI.draco = (g, e, dt, dist, mv) => {
  const n = e.nd, A = g.duel && g.duel.arena;
  mv.spd = 0;
  if (!n || !A || n.mode === 'cine' || n.mode === 'feint') return;
  // BOSS モードで次に来るとき：ゲヘナ・ドラゴンとして空から降りてくる
  if (n.mode === 'air') { if (descend(g, e, dt, '#ffb84a')) begin(e, 0); return; }
  if (!n.H) return;
  n.hold = Math.max(0, (n.hold || 0) - dt);
  if (n.hold > 0) return;
  const CAST = n.lv < 4 ? SHOTS : MOVES;
  if (n.c) {
    n.c.t += dt;
    // 区切りまで削れて最低の秒数も過ぎたら、いましている弾幕は切り上げる
    const cutIt = n.lv < 4 && e.hp <= e.floor && n.clk > MIN[g.rush ? 1 : 0][n.lv];
    if (n.c.t >= 0 && (cutIt || CAST[n.c.k](g, e, n.c, dt))) n.c = null;
    return;
  }
  n.cd -= dt;
  if (n.cd > 0) return;
  if (e.hp <= e.floor && n.clk > MIN[g.rush ? 1 : 0][n.lv]) return;
  const plan = PLAN[n.lv], [cd, k] = plan[n.i++ % plan.length];
  n.cd = cd;
  // 第 1 形態は、撃つ前に口が光る（t が負の間は溜め）
  n.c = { k, t: n.lv < 4 ? -0.6 : 0, i: 0 };
  if (n.lv < 4) { const right = g.player.x > e.x + 30; e.faceTo = e.face = right ? -1 : 1; }
};
export function begin(e, lv) {
  // 変身と決着で出る、七体の竜の絵（戦っている間に読んでおく）
  loadBossArt(SPIRIT, true);
  setRed(lv > 3);
  Object.assign(e.nd, { lv, i: 0, c: null, hold: 0, heads: e.nd.heads || [], H: null, z: 1, lift: 0, mv: null });
  e.air = true; e.holdFace = true; e.faceTo = e.face = 1; e.sprFrame = 0;
  gate(e);
}
// ブレイク：していた技をやめる（空へ上がっている間は、降りてくるまで続ける）
function stop(e) {
  const n = e.nd;
  if (!n.H || n.lift > 0) return;
  n.c = null;
  dropMoves(e);
}
// 同じ形態の中で段が進む。第 2 形態では、冠が 1 つか 2 つ落ちる
function fall(g, e, lv) {
  const n = e.nd;
  n.c = null; dropMoves(e);
  Object.assign(n, { lv, i: randi(0, 1), hold: lv < 4 ? 1.2 : 1.7, cd: 0.2, roar: 1.4, clk: 0, beat: 1.2 });
  if (lv === 7) n.i = 0;
  if (lv === 6) { audio.layerBgm('draco2'); Object.assign(n, { wt: 0, cue: { at: null, q: -1 }, hold: 9 }); }
  gate(e); coinRain(g);
  const x = e.x, y = lv < 4 ? g.duel.arena.y0 + 330 * n.q : frame(g).y0 + 30;
  g.dropPickup('heart', x, y);
  g.fx.ring(e.x, e.y, 16, 460, 0.8, EMBER, 12); g.fx.ring(e.x, e.y, 10, 230, 0.45, '#ffffff', 7);
  g.fx.shake(20); g.hooks.haptic();
  // バンドが重なるときは、その小節の頭で吠える
  if (lv !== 6) audio.roar(1);
}

// ---------------------------------------------------------------- 描く
const V = { z: 1, ex: 0, ey: 0 };
export const view = (g) => Object.assign(V, { z: g.fx.view.z, ex: g.fx.view.ex, ey: g.fx.view.ey });
let I = null;
export function imgs() {
  const f = (t, k) => bossPic(t, k), J = { body: f('dracobody'), wing: f('dracowing'), back: f('draconeck', 0), belly: f('draconeck', 1), head: [0, 1, 2, 3].map((k) => f('dracohead', k)), face: [f('dracoface', 0), f('dracoface', 1)], crown: [0, 1, 2].map((k) => f('dracocrown', k)) };
  I = J.body && J.wing && J.back && J.belly && J.head.every(Boolean) && J.face.every(Boolean) && J.crown.every(Boolean) ? J : null;
  return I;
}
// 尾の先：金の穂先
const tip = (z) => bakedArt('dracotip', 46, z, (x) => { const P = () => { x.beginPath(); x.moveTo(-24, -5); x.lineTo(-18, -17); x.quadraticCurveTo(8, -11, 40, 0); x.quadraticCurveTo(8, 11, -18, 17); x.lineTo(-24, 5); x.closePath(); }; x.lineJoin = 'round'; P(); x.lineWidth = 7; x.strokeStyle = '#0a0206'; x.stroke(); const G = x.createLinearGradient(0, -16, 0, 16); G.addColorStop(0, '#fff6d0'); G.addColorStop(0.35, '#ffc84a'); G.addColorStop(0.7, '#a86a12'); G.addColorStop(1, '#5a3406'); x.fillStyle = G; x.fill(); x.beginPath(); x.moveTo(-18, 0); x.lineTo(36, 0); x.lineWidth = 1.6; x.strokeStyle = '#fffbe6'; x.stroke(); });
// 尾。line を渡すと、その形で描く（星を引き落とすとき）
export function drawTail(ctx, g, n, x, y, line) {
  const q = n.q, L = even(line || tailLine(x, y, q, now(g), n.tw), 9 * q), m = L.length - 1, e = L[m], c = tip(g.zoom * g.dpr), s = c.half * 1.1 * q;
  if (m < 3) return;
  tube(ctx, L, I.back, tailWid(q), V, { step: 9 * q, flip: flipFor(L[m >> 1][2]) });
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.7; ctx.drawImage(softSprite(EMBER), e[0] - 46 * q, e[1] - 46 * q, 92 * q, 92 * q); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.translate(e[0], e[1]); ctx.rotate(e[2]); ctx.drawImage(c, -s + 14 * q, -s, s * 2, s * 2); ctx.restore();
}
// 赤い竜の全身。o.wing 翼の開き・o.al 濃さ
export function drawDraco(ctx, g, e, o = {}) {
  const n = e.nd, F = frame(g), q = F.q, x = F.x, y = F.y - n.lift;
  if (!imgs()) return;
  const wk = o.wing ?? 1, dy = Math.sin(now(g) * 1.5) * 4 * q;
  if (o.only !== 'body') for (const s of [-1, 1]) drawWing(ctx, I, x, y + dy, q * (o.ws || 1), s, n.flap, wk);
  if (!o.noTail && o.only !== 'body') drawTail(ctx, g, n, x, y + dy, n.tl);
  if (o.only === 'wings') return;
  const neck = (i) => { if (n.H[i].k > 0.04) drawNeck(ctx, I, i, n.N[i], q, V); }, head = (i) => { const h = n.H[i]; if (h.k <= 0.04) return; drawHead(ctx, I, i, n.N[i], q, V, { open: h.open > 0.5, oa: h.oa, crown: h.crown, sc: 0.3 + 0.7 * Math.min(1, h.k * 1.6) }); headGlow(ctx, n, i); };
  for (const i of ORDER) { neck(i); head(i); }
  neck(3);
  drawBody(ctx, I, x, y + dy * 0.4, q);
  // 胴に当たった瞬間、少し明るくなる
  { const f = Math.max(0, ...(n.limbs || []).map((h) => h.flash || 0)); if (f > 0) { ctx.globalCompositeOperation = 'lighter'; drawBody(ctx, I, x, y + dy * 0.4, q, 0.4 * Math.min(1, f / 0.14)); ctx.globalCompositeOperation = 'source-over'; } }
  head(3);
}
// 口にたまる光
function headGlow(ctx, n, i) {
  const h = n.H[i], k = h.glow;
  if (k <= 0.02) return;
  const [x, y] = mouthOf(n, i), R = (26 + 44 * k) * n.q;
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, 0.4 + 0.6 * k);
  ctx.drawImage(softSprite(h.col || EMBER), x - R, y - R, R * 2, R * 2);
  const s = R * 0.6; ctx.drawImage(starSprite('#ffffff'), x - s, y - s, s * 2, s * 2);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// ---- 天：星空。星は 3 つの列（x の 3 分の 1 ごと）に分かれ、尾で引き落とされると消える
function heaven() { const r = hashRng(30, 12, 3), L = []; for (let i = 0; i < 150; i++) { const u = r(), v = r() ** 1.15, big = r(); L.push({ u, v, s: big > 0.94 ? 2.6 : big > 0.72 ? 1.7 : 1.05, c: pick(['#ffffff', '#ffe6b0', '#ffb8a0', '#cfe0ff']), ph: r() * TAU, k: Math.min(2, Math.floor(u * 3)), on: 1, off: 0 }); } return L; }
// k：0 で地上のまま、1 で星空。床の上に重ねる
export function drawHeaven(ctx, g, n, k = 1) {
  if (k <= 0) return;
  const C = g.cam || g.player, A = g.duel.arena, w = g.viewW + 80, h = g.viewH + 80, x0 = C.x - w / 2, y0 = C.y - h / 2, F = frame(g), T = now(g);
  const G = ctx.createLinearGradient(0, y0, 0, y0 + h); G.addColorStop(0, `rgba(10,4,26,${0.96 * k})`); G.addColorStop(0.34, `rgba(44,6,30,${0.95 * k})`); G.addColorStop(0.56, `rgba(58,10,18,${0.92 * k})`); G.addColorStop(1, `rgba(18,6,8,${0.92 * k})`);
  ctx.fillStyle = G; ctx.fillRect(x0 - 400, y0 - 500, w + 800, h + 1000);
  // 赤い星雲。体力が半分になってからは燃え上がり、曲の拍で脈打つ
  const fire = 1 + 0.4 * (n.rage || 0) + 0.45 * pulse(n);
  ctx.globalCompositeOperation = 'lighter';
  for (const [u, v, R, c, a] of [[0.5, 0.2, 420, '#c81a14', 0.42], [0.12, 0.3, 260, '#7a1a5a', 0.4], [0.88, 0.26, 280, '#8a1420', 0.4], [0.3, 0.06, 240, '#3a1a7a', 0.45], [0.74, 0.05, 220, '#5a1a6a', 0.4]]) { ctx.globalAlpha = Math.min(1, a * k * fire * (0.85 + 0.15 * Math.sin(T * 0.7 + u * 9))); ctx.drawImage(softSprite(c), A.x0 + u * F.w - R, A.y0 + v * (A.y1 - A.y0) - R * 0.62, R * 2, R * 1.24); }
  // 星
  for (const s of n.stars) { if (s.on <= 0.02) continue; const x = x0 + s.u * w, y = y0 + s.v * h * 0.46, a = k * s.on * (0.55 + 0.45 * Math.sin(T * 1.7 + s.ph)); ctx.globalAlpha = a; const R = s.s * 3.4; ctx.drawImage(starSprite(s.c), x - R, y - R, R * 2, R * 2); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // 地：焼けた大地のひび
  const r = hashRng(7, 30, 5); ctx.lineCap = ctx.lineJoin = 'round';
  for (let i = 0; i < 11; i++) { let x = A.x0 + r() * F.w, y = F.y0 + 40 + r() * (A.y1 - F.y0 - 40), a = r() * TAU; ctx.beginPath(); ctx.moveTo(x, y); for (let j = 0; j < 5; j++) { a += (r() - 0.5) * 1.5; x += Math.cos(a) * 26; y += Math.sin(a) * 20; ctx.lineTo(x, y); } const f = 0.5 + 0.5 * Math.sin(T * 1.3 + i * 1.9); ctx.strokeStyle = `rgba(255,90,20,${0.13 * k * fire * (0.5 + f)})`; ctx.lineWidth = 8; ctx.stroke(); ctx.strokeStyle = `rgba(0,0,0,${0.5 * k})`; ctx.lineWidth = 3.4; ctx.stroke(); ctx.strokeStyle = `rgba(255,150,60,${0.4 * k * f})`; ctx.lineWidth = 1.2; ctx.stroke(); }
}
// 竜の足もとの、赤い雲海
export function drawClouds(ctx, g, k = 1, front = false) {
  if (k <= 0) return;
  const F = frame(g), T = now(g), y = F.y + 158 * F.q;
  for (let i = 0; i < (front ? 9 : 13); i++) { const u = (i + 0.5) / (front ? 9 : 13), x = F.x0 - 40 + u * (F.w + 80) + Math.sin(T * 0.4 + i * 1.9) * 16, R = (front ? 74 : 92) * (0.8 + 0.4 * Math.sin(i * 2.7) ** 2), yy = y + (front ? 34 : 6) + Math.sin(T * 0.6 + i * 2.3) * 7; ctx.globalAlpha = k * (front ? 0.62 : 0.8); ctx.drawImage(softSprite(i % 3 ? '#4a0c1e' : '#7a1622'), x - R * 1.5, yy - R * 0.5, R * 3, R); }
  ctx.globalAlpha = 1;
}
function under(ctx, g, e) {
  const n = e.nd;
  if (!n.H) return;
  view(g);
  if (n.lv > 3) { drawHeaven(ctx, g, n); drawClouds(ctx, g); }
}
function warnDraw(ctx, e, w, g) {
  const n = e.nd;
  if (g.duel.cine || n.mode !== 'roam') return;
  if (!n.H) setup(g, e);
  view(g);
  if (n.lv < 4) { drawShots(ctx, g); drawGehenna(ctx, g, e); return; }
  warnMoves(ctx, g, e, w, 0);
  drawShots(ctx, g);
  drawDraco(ctx, g, e);
  drawClouds(ctx, g, 1, true);
  warnMoves(ctx, g, e, w, 1);
}
// 第 1 形態の姿：ゲヘナ・ドラゴンの絵。撃つ前は口に光がたまる
export function drawGehenna(ctx, g, e, o = {}) {
  const n = e.nd, spr = enemySprite('gehenna', e.r, 0), b = spr.box, T = now(g), y = e.y - (o.up || 0);
  ctx.fillStyle = `rgba(0,0,0,${0.4 * (o.al ?? 1)})`; ctx.beginPath(); ctx.ellipse(e.x, y + e.r * 1.62, e.r * 1.75, e.r * 0.4, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.globalAlpha = o.al ?? 1; ctx.translate(e.x, y + Math.sin(T * 2.2) * 2.4); ctx.rotate(Math.max(-0.07, Math.min(0.07, (n.vx || 0) * 0.0016)) + (o.tilt || 0)); const sc = (o.sc || 1) * (n.small < 1 ? 1 + (n.from - 1) * (1 - smooth(n.small)) : 1); ctx.scale((e.faceTo || 1) * sc, sc); ctx.drawImage(spr, b[0], b[1], b[2], b[3]); ctx.restore(); ctx.globalAlpha = 1;
  if (o.still) return;
  const c = n.c, k = c && c.t < 0 ? 1 + c.t / 0.6 : 0;
  if (k > 0) { const [x, my] = gehMouth(e), R = 18 + 52 * k; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35 + 0.65 * k; ctx.drawImage(softSprite(EMBER), x - R, my - R, R * 2, R * 2); const s = R * 0.7; ctx.drawImage(starSprite('#ffffff'), x - s, my - s, s * 2, s * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
}
// 自機より上
function over(ctx, g, e) {
  const n = e.nd;
  if (!n.H) return;
  if (n.lv > 3) overMoves(ctx, g, e);
}

DRAGON.draco = {
  // 第 1 形態は、登場の場面も影も、ゲヘナ・ドラゴンの姿
  look: 'gehenna', title: 'ゲヘナ・ドラゴン',
  glow: '#ff8a3d', stage, begin, fall, stop, step, under, over, warn: warnDraw,
  get floor() { return ['196,112,36', '120,44,10']; },
  get wall() { return red ? ['#d8141e', '#ff8a5a', '#ffd0b0'] : ['#ff5a1f', '#ffc04a', '#ffdf9a']; },
  get fire() { return dimmed ? 0.18 : red ? 0.8 : 1; },
  mouth: (e) => (e.nd && e.nd.H && e.nd.lv > 3 ? mouthOf(e.nd, 3) : gehMouth(e)),
  decor: (z, v) => rubble('stone', z, v, 1), gone: goneSky,
  die(g, e) { void e; g.duel.hush = g.duel.cut = false; g.duel.mini = 0; reach(g, 1); audio.clink(1); },
  avoid(g, side, v) { const e = g.boss, n = e.nd; if (n.H && n.lv > 3) avoidMoves(g, e, side, v); else if (n.H) { const A = g.duel.arena, p = g.player; if (p.y < A.y0 + 460 * n.q) v[1] += 0.12; v[0] += Math.max(-1, Math.min(1, (e.x - p.x) / 160)) * 0.05; } },
};
// 囲いの炎の色：変身してからは赤
let red = false;
export const setRed = (v) => { red = v; dimmed = false; };
// 変身の間は、炎も暗くする
let dimmed = false;
export const setDim = (v) => { dimmed = v; };
