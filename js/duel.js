// 一対一（第5章のボス。data.js の ENEMIES に duel: true）：ボスが来る場面（ゲームを止めて、カメラを引く）、画面の大きさの囲い、竜の動き。
// 状態は g.duel（囲い・場面・飾り）と e.nd（竜の動き）。カメラは g.cam（位置）と g.camK（引く倍率）
// 竜ごとに違うところは DRAGON にまとめる（ゲヘナ・ドラゴンはこのファイル、ズメイは zmey.js）
import { TAU, rand, randi, pick, chance } from './util.js';
import { ENEMIES } from './data.js';
import { softSprite, enemySprite, bakedArt } from './render.js';
import { audio } from './audio.js';
import { AI, warn } from './enemies.js';
import { hashRng, inBeam, drawBeamWarn, warnLine } from './gimmick-kit.js';

// カメラを引く倍率と、囲いの内側の余白（画面の画素。上は HUD、下は iPhone の横線の分）
const DUEL = { cam: 0.64, top: 84, bottom: 40, side: 9 };
// 竜ごと：glow 体の光、floor 床の光（中・外）、wall 囲いの炎（外・芯・線）、mouth(e) 咆哮の口、decor 囲いの縁に積む絵、
// begin(e, 段) 戦い始め・再開、fall(g, e, 段) 体力が 2/3・1/3 を切ったとき、stop(e) ブレイクで技をやめる、die(g, e) 倒したとき、
// under・warn・over・after 描く（床・敵の下・囲いの上・倒したあと）、avoid 自動プレイ、at 構える高さ（囲いの上からの割合か、囲いを受け取って高さを返す関数。省くと奥）、
// rise 空からではなく地面から生えてくる、own 場面でも戦いでも自分で描く（ふつうの絵・影・落ちてくる動きを使わない）、cine 場面の間・step 戦いの間の毎コマ（ブレイク中も）、dark 囲いの外の暗さ、fire 囲いの炎の強さ、gone 倒したあとの床、
// look 登場の場面と影で使う別の竜の絵と、そのときの名前 title、
// stage(残りの体力の割合) 段を自分で決める（省くと 2/3・1/3 で fall を呼ぶ。決める竜は、切り替えも自分でする）
export const DRAGON = {};
// 姿の絵の名前（look：正体を隠して、別の竜の姿で現れる竜。title はそのときの名前）
export const skin = (type) => (DRAGON[type] && DRAGON[type].look) || type;
const kind = (g) => DRAGON[(g.duel.cine ? g.duel.cine.e : g.boss || {}).type] || DRAGON[g.duel.type] || DRAGON.gehenna;
const Q = (s) => document.querySelector(s);
const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const span = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));

// 飛んでいるボスの影：絵を黒で塗りつぶしたもの（種類ごとに 1 枚）
const SHADE = 256;
const shades = new Map();
function shadow(type) {
  const s = enemySprite(type, ENEMIES[type].r, 0), had = shades.get(type);
  // 画像が読み込めて絵が入れ替わったら、影も作り直す
  if (had && had.s === s) return had.c;
  const c = had ? had.c : document.createElement('canvas');
  c.width = c.height = SHADE;
  const x = c.getContext('2d'), b = s.box, k = SHADE / Math.max(b[2], b[3]);
  x.drawImage(s, SHADE / 2 - (b[2] * k) / 2, SHADE / 2 - (b[3] * k) / 2, b[2] * k, b[3] * k);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#000';
  x.fillRect(0, 0, SHADE, SHADE);
  shades.set(type, { s, c });
  return c;
}
// 絵は左向きなので、進む向き a に合わせて裏返し、少しだけ傾ける
const pose = (ctx, a) => {
  const left = Math.cos(a) < 0;
  ctx.rotate(left ? Math.atan2(-Math.sin(a), -Math.cos(a)) : Math.atan2(Math.sin(a), Math.cos(a)));
  if (!left) ctx.scale(-1, 1);
};
export const wing = () => (chance(0.5) ? 0 : Math.PI) + rand(-0.7, 0.7);
export const drawShadow = (ctx, type, x, y, size, a, alpha) => {
  ctx.save(); ctx.translate(x, y); pose(ctx, a); ctx.globalAlpha = alpha;
  ctx.drawImage(shadow(type), -size / 2, -size / 2, size, size);
  ctx.restore(); ctx.globalAlpha = 1;
};

// 金貨の山（3 種類。z は画面の細かさ）
export function heap(z, v) {
  return bakedArt(`nestheap${v}`, 32, z, (x) => {
    const r = hashRng(v + 3, 19, 8);
    x.fillStyle = 'rgba(0,0,0,0.4)'; x.beginPath(); x.ellipse(0, 7, 24, 9, 0, 0, TAU); x.fill();
    const cs = [];
    for (let i = 0; i < 30; i++) { const a = r() * TAU, d = Math.sqrt(r()); cs.push([Math.cos(a) * d * 19, 6 + Math.sin(a) * d * 6 - (1 - d) * 11]); }
    cs.sort((a, b) => a[1] - b[1]);
    for (const [cx, cy] of cs) {
      x.fillStyle = '#6e4206'; x.beginPath(); x.ellipse(cx, cy + 1.6, 5, 2.8, 0, 0, TAU); x.fill();
      x.fillStyle = '#f2b22e'; x.beginPath(); x.ellipse(cx, cy, 5, 2.8, 0, 0, TAU); x.fill();
      x.fillStyle = '#fff2b8'; x.beginPath(); x.ellipse(cx - 1, cy - 0.7, 2.4, 1, 0, 0, TAU); x.fill();
    }
    [['#ff4a5f', -8, -4], ['#5fd0ff', 9, 0], ['#6fe08a', 1, -8]].slice(0, 1 + v).forEach(([c, a, b]) => { x.fillStyle = c; x.strokeStyle = '#1a0e06'; x.lineWidth = 1; x.beginPath(); x.moveTo(a, b - 4.5); x.lineTo(a + 4, b); x.lineTo(a, b + 4.5); x.lineTo(a - 4, b); x.closePath(); x.fill(); x.stroke(); x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillRect(a - 1.6, b - 2, 1.6, 1.6); });
  });
}

// ---------------------------------------------------------------- 囲い
// カメラを止めた所の画面の大きさ。上は HUD の下から、下はフィーバーのゲージの上まで
function makeArena(g, cam) {
  const z = g.zoom * DUEL.cam, w = g.W / z, h = g.H / z;
  const pb = Q('#pausebtn'), safe = pb ? Math.max(0, pb.getBoundingClientRect().top - 8) : 0;
  return { W: g.W, H: g.H, x0: cam.x - w / 2 + DUEL.side / z, x1: cam.x + w / 2 - DUEL.side / z, y0: cam.y - h / 2 + (DUEL.top + safe) / z, y1: cam.y + h / 2 - DUEL.bottom / z };
}
function keep(a, o, m) {
  o.x = Math.max(a.x0 + m, Math.min(a.x1 - m, o.x));
  o.y = Math.max(a.y0 + m, Math.min(a.y1 - m, o.y));
}

// ---------------------------------------------------------------- 竜が来る場面
// 秒：ZOOM 引く、FALL 落ちてくる、HIT 着地、ROAR 咆哮と名前、END 戦い始め
const T = { zoom: [0.45, 2.0], fall: [2.05, 2.6], hit: 2.6, wall: [2.7, 3.7], roar: 3.15, roarEnd: 4.35, end: 4.8 };
// 一度見たら、次からはタップで飛ばせる（アプリを開いている間）
let seen = false;
// 囲いを作り、縁に財宝を積む。カメラは、自機が囲いの下の方に来る所（to）で止める
function layout(g) {
  const p = g.player, vh = g.H / (g.zoom * DUEL.cam), to = { x: p.x, y: p.y - vh * 0.17 }, a = makeArena(g, to), w = a.x1 - a.x0, h = a.y1 - a.y0, decor = [];
  for (let i = 0; i < 38; i++) {
    const q = edge(a, (i / 38) * 2 * (w + h) + rand(-14, 14));
    decor.push({ x: q[0] - q[2] * rand(-6, 20), y: q[1] - q[3] * rand(-6, 20), v: randi(0, 2), k: rand(0.8, 1.7), t: rand(0.35), o: i % 3 === 1 });
  }
  // bits：切れて飛んでいく体の一部（die で足す）
  return { arena: a, to, decor, wall: 0, gift: 0, cine: null, bits: [] };
}
// BOSS モードの 2 体目から：空から降りてくる。着いたコマだけ true（自分で空を飛ばない竜が使う）
export function descend(g, e, dt, color) {
  const n = e.nd;
  n.t += dt;
  n.z = Math.max(0, 1 - Math.max(0, n.t - 0.7) / 0.55);
  e.air = e.asleep = true; e.invulnT = 0.2;
  e.x = n.x; e.y = n.y;
  if (n.z > 0) return false;
  e.air = e.asleep = false; e.invulnT = 0;
  g.fx.shake(15); g.fx.ring(e.x, e.y + 30, 20, 240, 0.45, color, 10); audio.bomb(true);
  e.nd = { mode: 'roam', t: 0, cd: 1.2, x: e.x, y: e.y };
  return true;
}
// 技を、段ごとの順番 PLAN[段] の [次までの秒数, 技, 添える値] で 1 つずつ出す。also の技は lag 秒おくれて重ねる。CAST の技は、終わったら true を返す
export function castPlan(g, e, CAST, PLAN, dt, lag) {
  const n = e.nd;
  if (n.s) { n.s.t += dt; if (n.s.t >= 0 && CAST[n.s.k](g, e, n.s, dt)) n.s = null; }
  if (n.c) { n.c.t += dt; if (CAST[n.c.k](g, e, n.c, dt)) n.c = null; return; }
  if (n.s) return;
  n.cd -= dt;
  if (n.cd > 0) return;
  const plan = PLAN[n.lv], [cd, k, o] = plan[n.i++ % plan.length];
  n.cd = cd;
  n.c = { k, t: 0, i: 0, ...o };
  if (n.c.also) n.s = { k: n.c.also, t: -lag, i: 0, ...n.c.ao };
}
// 体力の節目：盤面の弾を全部コインにする。落ちたままだと敵弾と紛らわしいので、コインはすぐ自機へ集める
export function coinRain(g) {
  g.ebullets.forEach((b, i) => { if (i < 90) g.fx.burst(b.x, b.y, '#ffd24a', 2, 90, 0.35, 7); if (i < 60) g.dropPickup('coin', b.x, b.y, randi(2, 5)); });
  for (const k of g.pickups) if (k.kind === 'coin') k.vac = true;
  g.ebullets.length = g.warns.length = 0;
}
// BOSS モードで力の差が大きいとき：段の区切りで止めた分のダメージが最大 HP の半分を超えたら、仕掛けも演出も待たずに決着にする（周回のテンポを止めない）
export const routed = (g, e) => !!g.rush && e.floor > 0 && e.hp <= e.floor && (e.over || 0) > e.maxHp * 0.5;
export function finish(g, e) { e.floor = 0; e.invulnT = 0; e.breakT = 0; e.asleep = false; g.ebullets.length = 0; coinRain(g); g.damage(e, e.hp * 2 + 9, { wid: null, fixed: true }); }
// 瞬殺で形態の境目を越えたとき、次の形態の姿が見えるように、出てから SHOW 秒だけは倒れない（nd.show で数える。竜の invulnT は、ひとりでには減らない）
const SHOW = 0.8;
export function showForm(e) { e.nd.show = SHOW; e.invulnT = SHOW; }
export function stepShow(e, dt) { const n = e.nd; if (!(n.show > 0)) return; n.show -= dt; e.invulnT = Math.max(0, n.show); }
// 最終ボス連戦（stages.js の FINALE_STAGES）：来る場面・幕間・変身・段の締めの仕掛け・決着の演出を、1 周目から全部飛ばす（ユーザーの指定）
export const quick = (g) => !!g.rush && !!g.stage.finale;
// 幕間と決着の演出を飛ばすか。ふつうの BOSS モードは 2 周目から（毎周流すと長い）
export const again = (g) => !!g.rush && (g.rushKills > 0 || quick(g));
// 倒したとき（game.js の bossDefeated）
export function duelWon(g, e) { const K = DRAGON[e.type]; if (K && K.die) K.die(g, e); }
// ボスを置く所：囲いの奥の真ん中
const perch = (A, type) => { const at = DRAGON[type].at ?? 0.3; return { x: (A.x0 + A.x1) / 2, y: typeof at === 'function' ? at(A) : A.y0 + (A.y1 - A.y0) * at }; };
// 戦っている間の姿勢（着地した所から）
const stance = (e, cd, lv = 0) => { e.air = e.asleep = e.holdFace = false; e.invulnT = 0; e.nd = { mode: 'roam', t: 0, z: 0, cd, i: 0, fan: 1, x: e.x, y: e.y }; if (DRAGON[e.type].begin) DRAGON[e.type].begin(e, lv); };

// 落ちている宝箱を、囲いの下の隅に並べる（場面と幕間の間は game.js の render が描かない。竜の登場に重ねない）
function tidyChests(g) {
  const a = g.duel.arena;
  g.pickups.filter((k) => k.kind === 'chest' || k.kind === 'bigchest').forEach((k, i) => { k.x = i % 2 ? a.x1 - 44 - 46 * (i >> 1) : a.x0 + 44 + 46 * (i >> 1); k.y = a.y1 - 44; k.vx = k.vy = 0; });
}
// 最終ボス連戦：始めから囲いの中にいる（game.js の rushDirector）。type は次に来る竜
export function enterArena(g, type) {
  const d = (g.duel = layout(g));
  g.cam = { ...d.to };
  setCam(g, DUEL.cam);
  d.wall = 1; d.type = type;
  tidyChests(g);
  g.hooks.duel('fight');
}
// 前の竜が残したものを片づける（続けて別の竜が来る最終ボス連戦）
function sweepArena(g, type) {
  const d = g.duel;
  if (d.type === type) return;
  if (!d.decor.length && d.decor0) d.decor = d.decor0;
  d.type = type;
  d.sky = d.pits = d.last = d.heaven = d.seal = d.shots = d.seeks = null;
  d.hush = d.cut = false;
  d.thin = d.mini = 0;
}
// ボスが来る：雑魚を消し、場面を始める。囲いの中で次のボスが来るとき（BOSS モード）は、場面なしで空から降りてくる。spawn はボスを作る関数
export function beginDuel(g, spawn) {
  if (g.duel) {
    const e = spawn(0, 0), at = perch(g.duel.arena, e.type);
    sweepArena(g, e.type);
    e.quick = quick(g);
    e.x = at.x; e.y = at.y;
    e.glow = DRAGON[e.type].glow;
    e.faceTo = e.face = 1;
    e.nd = { mode: 'air', t: 0.7, z: 1, cd: 1, i: 0, fan: 1, x: at.x, y: at.y, goal: at };
    g.duel.gift = 0;
    return e;
  }
  const p = g.player, d = (g.duel = layout(g));
  // 雑魚・弾・予告はその場で消す（灰になる）。落ちている経験値とコインは全部集める
  for (const e of g.enemies) { if (e.alive && g.inView(e, 20)) g.fx.burst(e.x, e.y, '#ffb84a', 3, 90, 0.6, 8); e.alive = false; }
  g.enemies.length = 0;
  g.ebullets.length = g.lasers.length = g.warns.length = g.projs.length = g.areas.length = 0;
  for (const k of g.pickups) if (k.kind === 'xp' || k.kind === 'coin') k.vac = true;
  tidyChests(g);
  if (g.feverT > 0) { g.feverT = 0; audio.tempoMul = 1; g.hooks.fever(false); }
  // 時間停止・スローモーションが残っていたら終わらせる（場面の間は減らないため）
  g.timeStopT = 0;
  g.slowT = 0;
  g.timeScale = 1;
  p.moving = false;
  p.iT = 0;
  const e = spawn(0, 0), land = perch(d.arena, e.type);
  e.x = land.x; e.y = land.y;
  d.type = e.type;
  e.air = e.asleep = true;
  e.invulnT = 99;
  e.faceTo = e.face = 1;
  e.glow = DRAGON[e.type].glow;
  e.nd = { mode: 'cine', t: 0, z: 1, sc: 1 };
  g.cam = { x: p.x, y: p.y };
  d.cine = { t: 0, from: { x: p.x, y: p.y }, to: d.to, land, e, done: {}, tap: false, name: DRAGON[e.type].title || ENEMIES[e.type].name };
  g.hooks.duel('cine');
  audio.stopBgm();
  audio.bomb(true);
  g.fx.screenFlash(0.5, '#ff9a3d');
  g.fx.shake(14);
  // ポーズの間は数えない（「再開」を押した指で飛ばさないように）。場面の途中でランをやめたときは、次に押したときに外す
  const c = d.cine, tap = () => { if (g.state === 'over') c.off(); else if (seen && g.state === 'play' && c.t > 0.7) c.tap = true; };
  c.off = () => window.removeEventListener('pointerdown', tap);
  window.addEventListener('pointerdown', tap);
  return e;
}
// 途中保存から戻ったとき：場面なしで、囲いの中の戦いから始める
export function resumeDuel(g, e) {
  const d = (g.duel = layout(g)), at = perch(d.arena, e.type), left = e.hp / e.maxHp;
  g.cam = { ...d.to };
  setCam(g, DUEL.cam);
  d.wall = 1;
  d.gift = left < 1 / 3 ? 2 : left < 2 / 3 ? 1 : 0;
  tidyChests(g);
  d.type = e.type;
  e.quick = quick(g);
  e.x = at.x; e.y = at.y;
  e.glow = DRAGON[e.type].glow;
  e.faceTo = e.face = 1;
  stance(e, 2.5, DRAGON[e.type].stage ? DRAGON[e.type].stage(left) : d.gift);
  g.hooks.duel('fight');
}
// 縁の上の点（左上から時計まわりに d 進んだ所）と、外向き
function edge(a, d) {
  const w = a.x1 - a.x0, h = a.y1 - a.y0, L = 2 * (w + h);
  d = ((d % L) + L) % L;
  if (d < w) return [a.x0 + d, a.y0, 0, -1];
  if (d < w + h) return [a.x1, a.y0 + d - w, 1, 0];
  if (d < 2 * w + h) return [a.x1 - (d - w - h), a.y1, 0, 1];
  return [a.x0, a.y1 - (d - 2 * w - h), -1, 0];
}
const setCam = (g, k) => { g.camK = k; g.viewW = g.W / (g.zoom * k); g.viewH = g.H / (g.zoom * k); g.viewR = Math.hypot(g.viewW, g.viewH) / 2; g.fx.textK = 1 + (1 / k - 1) * 0.75; };

// 場面を進める（game.update の代わりに呼ぶ。ゲームは止まったまま）
export function stepScene(g, dt) {
  const d = g.duel, c = d.cine, e = c.e, n = e.nd, h = g.hazards;
  c.t = c.tap ? T.end : c.t + dt;
  const t = c.t, once = (key, at, fn) => { if (t >= at && !c.done[key]) { c.done[key] = true; if (!c.tap) fn(); } };
  h.t += dt;
  const z = smooth(span(t, ...T.zoom));
  setCam(g, 1 + (DUEL.cam - 1) * z);
  g.cam.x = c.from.x + (c.to.x - c.from.x) * z;
  g.cam.y = c.from.y + (c.to.y - c.from.y) * z;
  once('wind', 0.5, () => { audio.whoosh(); });
  // 影が下から上へ横切る
  const rise = kind(g).rise, own = kind(g).own;
  c.fly = rise || own ? 0 : span(t, 0.7, 1.95);
  once('wing', 1.2, () => { audio.roar(0.4); g.fx.shake(5); });
  // 地面から生えてくる竜：足もとが割れて、土と葉が噴き出す
  if (rise && t > 1.1 && t < T.hit) { const k = span(t, 1.1, T.hit); if (Math.random() < 0.3 + k) g.fx.shake(2 + 8 * k); for (let i = 0; i < 1 + 4 * k; i++) g.fx.add(c.land.x + rand(-90, 90) * (0.4 + k), c.land.y + 70 + rand(-16, 22), rand(-120, 120), rand(-420, -90) * (0.5 + k), rand(0.5, 1), rand(4, 10), pick(['#6a5a48', '#3a2c20', '#38905a', '#7ed08a', '#ffd24a']), 'conf', { g: 760, drag: 0.98 }); }
  if (t > 0.6 && t < 2 && Math.random() < 0.8) g.fx.add(g.cam.x + rand(-g.viewW / 2, g.viewW / 2), g.cam.y + g.viewH / 2, rand(-30, 30), rand(-900, -500), 0.8, rand(3, 7), pick(['#ffd24a', '#a4968a', '#fff0b0']), 'conf', { g: 0, drag: 0.99 });
  // 落ちてくる
  n.z = own ? 1 : rise ? 1 - smooth(span(t, 1.5, T.hit)) : 1 - span(t, ...T.fall) ** 2;
  once('hit', T.hit, () => {
    g.fx.shake(30);
    g.fx.ring(e.x, e.y + 20, 20, 420, 0.6, '#ffd08a', 14);
    g.fx.ring(e.x, e.y + 20, 10, 240, 0.4, '#ffffff', 8);
    g.fx.burst(e.x, e.y + 30, '#ffd24a', 60, 620, 1, 16);
    for (let i = 0; i < 70; i++) { const a = rand(TAU), v = rand(160, 620); g.fx.add(e.x, e.y + 30, Math.cos(a) * v, Math.sin(a) * v * 0.6 - 220, 1.1, rand(5, 11), pick(['#ffd24a', '#fff0b0', '#f2a81e', '#a4968a']), 'conf', { g: 700, drag: 0.97 }); }
    audio.bomb(true);
  });
  d.wall = smooth(span(t, ...T.wall));
  once('fire', T.wall[0], () => audio.whoosh());
  once('roar', T.roar, () => { audio.roar(1); g.hooks.haptic(); });
  c.roar = t > T.roar && t < T.roarEnd ? Math.sin(span(t, T.roar, T.roarEnd) * Math.PI) : 0;
  n.sc = 1 + 0.1 * c.roar;
  if (c.roar > 0) {
    g.fx.shake(7 * c.roar);
    c.ringT = (c.ringT || 0) - dt;
    if (c.ringT <= 0) { c.ringT = 0.11; const [mx, my] = kind(g).mouth(e); g.fx.ring(mx, my, 14, 460, 0.55, kind(g).wall[2], 7); }
  }
  if (t < 2.2) g.updatePickups(dt);
  if (kind(g).cine) kind(g).cine(g, e, t, dt);
  if (h.gm && h.gm.duelStep) h.gm.duelStep(h, dt, t >= T.hit, t >= T.end);
  g.fx.update(dt);
  if (t < T.end) return;
  // 戦い始め
  c.off();
  seen = true;
  d.cine = null;
  d.wall = 1;
  setCam(g, DUEL.cam);
  g.cam.x = c.to.x; g.cam.y = c.to.y;
  e.x = c.land.x; e.y = c.land.y;
  stance(e, 1.5);
  g.player.iT = 1;
  g.hooks.bossBar(e);
  g.hooks.duel('fight');
  audio.playBgm(g.bossBgm(e.type, g.rushHome || g.stage));
}

// 戦いの間、毎コマ：自機と落とし物を囲いの中に留める。体力 2/3・1/3 で財宝とハートを落とす
export function stepArena(g, dt) {
  const d = g.duel, p = g.player;
  // 画面の大きさが変わったら、囲いも合わせる
  if (d.arena.W !== g.W || d.arena.H !== g.H) { setCam(g, DUEL.cam); d.arena = makeArena(g, g.cam); }
  keep(d.arena, p, p.r + 2);
  for (const k of g.pickups) keep(d.arena, k, 14);
  const e = g.boss;
  if (!e || !e.alive || !e.nd) return;
  if (kind(g).step) kind(g).step(g, e, dt);
  if (!e.alive) return;
  // ブレイクしたら、していた技をやめてその場に倒れる
  if (e.breakT > 0 && kind(g).stop) kind(g).stop(e);
  if (e.breakT > 0 && e.nd.mode !== 'roam') { const n = e.nd; n.mode = 'roam'; n.cd = 1.4; n.L = null; n.go = n.again = false; n.goal = null; n.hx = e.x; n.hy = e.y; e.holdFace = false; }
  // 段の数と切り替えを自分で決める竜（stage）は、ここから先を使わない
  if (kind(g).stage) return;
  const left = e.hp / e.maxHp, lv = left < 1 / 3 ? 2 : left < 2 / 3 ? 1 : 0;
  while (d.gift < lv) {
    d.gift++;
    g.dropPickup('heart', e.x, e.y);
    for (let i = 0; i < 16; i++) g.dropPickup('coin', e.x + rand(-40, 40), e.y + rand(-40, 40), randi(3, 7));
    g.fx.burst(e.x, e.y, '#ffd24a', 30, 380, 0.8, 13);
    audio.roar(0.8);
    if (kind(g).fall) kind(g).fall(g, e, d.gift);
  }
}

// 自動プレイ：囲いの壁から離れ、線と扇の予告から横へ出る
export function duelAvoid(g, p) {
  const a = g.duel.arena, w = (d) => Math.max(0, 1 - d / 90) * 0.12;
  const v = [w(p.x - a.x0) - w(a.x1 - p.x), w(p.y - a.y0) - w(a.y1 - p.y)], n = g.boss && g.boss.nd;
  // 線と扇の予告から、横へ離れる
  const side = (x, y, q, half) => { const nx = -Math.sin(q), ny = Math.cos(q), d = (p.x - x) * nx + (p.y - y) * ny; if (Math.abs(d) < half) { const f = 0.3 * (d < 0 ? -1 : 1); v[0] += nx * f; v[1] += ny * f; } };
  if (n && (n.mode === 'fly' || n.mode === 'charge') && n.L) side(n.L.x, n.L.y, n.L.a, n.L.w / 2 + 40);
  if (n && kind(g).avoid) kind(g).avoid(g, side, v);
  if (n && n.mode === 'breath' && n.mx !== undefined) side(n.mx, n.my, n.a, Math.hypot(p.x - n.mx, p.y - n.my) * 0.4 + 40);
  return v;
}

// ---------------------------------------------------------------- 描く
export function drawDuelFloor(g, ctx) {
  const d = g.duel, C = g.cam, c = d.cine, t = c ? c.t : 99, K = kind(g);
  // 炎に照らされた床
  const k = c ? smooth(span(t, 0.4, 2)) : 1, R = Math.max(g.viewW, g.viewH) * 0.62;
  const gr = ctx.createRadialGradient(C.x, C.y, 0, C.x, C.y, R);
  gr.addColorStop(0, `rgba(${K.floor[0]},${0.34 * k})`);
  gr.addColorStop(1, `rgba(${K.floor[1]},${0.2 * k})`);
  ctx.fillStyle = gr;
  ctx.fillRect(C.x - g.viewW, C.y - g.viewH, g.viewW * 2, g.viewH * 2);
  if (t > T.hit) for (const o of d.decor) {
    const q = Math.min(1, (t - T.hit - o.t) / 0.25);
    if (q <= 0) continue;
    const spr = o.o && K.decor ? K.decor(g.zoom * g.dpr, o.v) : heap(g.zoom * g.dpr, o.v), L = spr.half * (o.o && K.decor ? 0.72 : o.k) * (q < 1 ? 0.6 + 0.4 * q : 1);
    ctx.drawImage(spr, o.x - L, o.y - L - (q < 1 ? Math.sin(q * Math.PI) * 60 : 0), L * 2, L * 2);
  }
  if (K.under && g.boss && g.boss.nd && !c) K.under(ctx, g, g.boss);
  else if (K.gone && !c && !(g.boss && g.boss.alive)) K.gone(ctx, g);
  if (c && c.fly > 0 && c.fly < 1) drawShadow(ctx, skin(c.e.type), C.x + 30, C.y + (0.5 - c.fly) * (g.viewH + 1100), 860, -Math.PI / 2, 0.8);
  const e = g.boss;
  if (c && K.rise) { if (t > 1.1 && t < T.hit) crack(ctx, c.land.x, c.land.y + 74, span(t, 1.1, T.hit)); } else if (c && !K.own && t > T.fall[0] - 0.35 && t < T.hit) drawShadow(ctx, skin(c.e.type), c.land.x, c.land.y + 16, (6.2 - 1.9 * span(t, ...T.fall)) * e.r, Math.PI, 0.35 + 0.45 * span(t, T.fall[0] - 0.35, T.hit));
  else if (e && e.alive && e.nd) dragonGround(ctx, e);
}
// 地面の割れ目（生えてくる竜の足もと）
function crack(ctx, x, y, k) {
  ctx.strokeStyle = 'rgba(0,0,0,0.75)'; ctx.lineWidth = 4; ctx.lineJoin = ctx.lineCap = 'round';
  for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU + 0.3, L = (56 + ((i * 7) % 5) * 13) * k; ctx.beginPath(); ctx.moveTo(x, y); for (let j = 1; j <= 4; j++) ctx.lineTo(x + Math.cos(a + (j % 2 ? 0.16 : -0.14)) * L * (j / 4) * 1.5, y + Math.sin(a + (j % 2 ? 0.16 : -0.14)) * L * (j / 4) * 0.62); ctx.stroke(); }
  ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.beginPath(); ctx.ellipse(x, y, 96 * k, 34 * k, 0, 0, TAU); ctx.fill();
}
// 囲い：竜の後ろから左右に走って、下で閉じる炎の線
export function drawDuelWall(g, ctx) {
  const d = g.duel, a = d.arena, k = d.wall, T0 = g.hazards.t, w = a.x1 - a.x0, hh = a.y1 - a.y0, C = g.cam;
  if (k <= 0) return;
  // 囲いの外は暗くする
  ctx.fillStyle = `rgba(4,2,2,${(kind(g).dark ?? 0.62) * k})`;
  const L = C.x - g.viewW / 2 - 30, Tp = C.y - g.viewH / 2 - 30, W = g.viewW + 60, H = g.viewH + 60;
  ctx.fillRect(L, Tp, W, a.y0 - Tp);
  ctx.fillRect(L, a.y1, W, Tp + H - a.y1);
  ctx.fillRect(L, a.y0, a.x0 - L, hh);
  ctx.fillRect(a.x1, a.y0, L + W - a.x1, hh);
  const half = w + hh, mid = w / 2, n = Math.floor(half / (g.ultraMode ? 64 : 34));
  ctx.globalCompositeOperation = 'lighter';
  const K = kind(g), hot = softSprite(K.wall[0]), core = softSprite(K.wall[1]), fire = K.fire ?? 1;
  for (const sgn of [-1, 1]) for (let i = 0; i <= n; i++) {
    const u = i / n;
    if (u > k) break;
    const q = edge(a, mid + sgn * u * half), f = 0.7 + 0.3 * Math.sin(T0 * 9 + i * 2.3 + sgn), y = q[1] - 9 * f;
    ctx.globalAlpha = 0.55 * f * fire;
    ctx.drawImage(hot, q[0] - 34, y - 38, 68, 68);
    if (g.ultraMode || fire < 0.5) continue;
    ctx.globalAlpha = 0.75 * f;
    ctx.drawImage(core, q[0] - 13, y - 15, 26, 26);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.beginPath();
  for (const sgn of [-1, 1]) {
    const q0 = edge(a, mid);
    ctx.moveTo(q0[0], q0[1]);
    for (const d of [mid, mid + hh, half]) {
      const q = edge(a, mid + sgn * Math.min(d, k * half));
      ctx.lineTo(q[0], q[1]);
      if (d >= k * half) break;
    }
  }
  ctx.strokeStyle = K.wall[2];
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (K.over && g.boss && g.boss.nd) K.over(ctx, g, g.boss);
  // 切れて飛んでいく体の一部
  const dt = Math.min(0.05, Math.max(0, g.clock - (d.ck ?? g.clock)));
  d.ck = g.clock;
  for (const o of d.bits) {
    o.t += dt; o.vy += 900 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.va * dt;
    const spr = enemySprite(o.type, o.r, 0), b = spr.box;
    ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.a); ctx.scale(o.f || 1, 1);
    ctx.globalAlpha = Math.max(0, Math.min(1, (1.3 - o.t) / 0.4));
    ctx.drawImage(spr, b[0], b[1], b[2], b[3]);
    ctx.restore();
  }
  if (d.bits.length) d.bits = d.bits.filter((o) => o.t < 1.3);
  if (K.after) K.after(ctx, g, dt);
}
// 場面の間だけ：咆哮の線と、竜の名前、上下の黒い帯（画面の座標）
export function drawScene(g, ctx, CW, CH, dpr) {
  const c = g.duel.cine, t = c.t;
  if (c.roar > 0) {
    const [mx, my] = kind(g).mouth(c.e), z = g.zoom * g.dpr * g.camK, x = (mx - g.cam.x) * z + CW / 2, y = (my - g.cam.y) * z + CH / 2, R = Math.hypot(CW, CH);
    ctx.fillStyle = '#ffe6c0';
    for (let i = 0; i < 34; i++) {
      const a = (i / 34) * TAU + Math.sin(i * 7.1 + Math.floor(t * 24)) * 0.09, r0 = (90 + 60 * Math.sin(i * 3.7 + Math.floor(t * 24) * 1.7)) * dpr, w = 0.006 + 0.006 * Math.sin(i * 5.3);
      ctx.globalAlpha = 0.3 * c.roar;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
      ctx.lineTo(x + Math.cos(a - w) * R, y + Math.sin(a - w) * R);
      ctx.lineTo(x + Math.cos(a + w) * R, y + Math.sin(a + w) * R);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  const bar = smooth(span(t, 0, 0.5)) * (1 - smooth(span(t, T.end - 0.35, T.end))) * CH * 0.075;
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, CW, bar);
  ctx.fillRect(0, CH - bar, CW, bar);
  const nk = smooth(span(t, T.roar + 0.05, T.roar + 0.35)) * (1 - span(t, T.end - 0.3, T.end));
  if (nk > 0) {
    const y = CH * 0.735, name = c.name, size = Math.min(36 * dpr, (CW * 0.84) / name.length);
    ctx.globalAlpha = nk;
    ctx.fillStyle = 'rgba(0,0,0,0.62)';
    ctx.fillRect(0, y - size * 1.15, CW, size * 2.3);
    ctx.fillStyle = g.stage.pal.accent;
    const lw = CW * nk;
    ctx.fillRect((CW - lw) / 2, y - size * 1.15, lw, dpr);
    ctx.fillRect((CW - lw) / 2, y + size * 1.15 - dpr, lw, dpr);
    ctx.font = `700 ${size}px "IBM Plex Sans JP", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    ctx.fillText(name, CW / 2, y + dpr);
    ctx.textBaseline = 'alphabetic';
    ctx.globalAlpha = 1;
  }
}

// ================================================================ 竜
// 地面にいる間は、その場でどっしり構えて動かない（hx・hy が居場所）。居場所が変わるのは、突進・飛びかかり・横切る飛行のときだけ。
// mode：roam（構えて火の玉を撃つ）・breath（火の息）・rain（火の雨）・charge（突進。壁まで走り抜ける）・air（空へ上がり、影の止まった所に落ちる）・fly（横切りながら火を落とし、囲いの奥へ戻る）
const MOVES = ['breath', 'charge', 'rain', 'air', 'breath', 'fly'];
const CHARGE_W = 116;
const AIR_T = 1.7, UP = 0.35, FLY_W = 108, SLAM = 116;
// 火の息：R 届く長さ、fan 扇の半分の角度、aim 狙いが自機を追う秒数、T 火が出るまでの秒数（aim のあとは狙いが止まる。扇のまんなかにいても、ふつうの足の速さで外へ出られる長さ）、turn 吐きながら追う強さ（後半）
const BREATH = { R: 430, fan: 0.28, aim: 0.45, T: 1.35, turn: [0.22, 0.3] };
// 口の位置（絵は左向き。faceTo が -1 なら右を向いている）
const mouth = (e) => [e.x - 1.75 * e.r * (e.faceTo || 1), e.y - 0.95 * e.r];
DRAGON.gehenna = { glow: '#ff8a3d', floor: ['196,112,36', '120,44,10'], wall: ['#ff5a1f', '#ffc04a', '#ffdf9a'], mouth };
export const turn = (a, b) => { let d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const fire = (g, e, a, v, x = e.x, y = e.y) => g.ebullets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 12, dmg: e.dmg * 0.55, life: 6, color: '#ff8a3d' });
const blaze = (g, x, y, r) => {
  g.fx.ring(x, y, 8, r, 0.3, '#ffb84a', 8);
  for (let i = 0; i < 16; i++) g.fx.add(x + rand(-r, r) * 0.6, y + rand(-r, r) * 0.6, rand(-40, 40), rand(-220, -60), 0.55, rand(16, 34), pick(['#ff5a1f', '#ff8a3d', '#ffd23d']), 'dot');
};
AI.gehenna = (g, e, dt, dist, mv) => {
  const p = g.player, mad = e.hp < e.maxHp * 0.5, n = e.nd, A = g.duel && g.duel.arena;
  if (!n || !A || n.mode === 'cine') { mv.spd = 0; return; }
  n.t += dt;
  mv.spd = 0;
  if (n.mode !== 'fly') keep(A, e, e.r * 1.1);
  if (n.hx === undefined) { n.hx = e.x; n.hy = e.y; }
  const settle = () => { n.hx = e.x; n.hy = e.y; };
  if (n.mode === 'roam' || n.mode === 'breath' || n.mode === 'rain') { const q = Math.min(1, dt * 12); e.x += (n.hx - e.x) * q; e.y += (n.hy - e.y) * q; }
  if (n.mode === 'air') {
    // 空にいる間は当たらない・触れない。影が自機（goal があればそこ）を追い、止まった所に落ちる
    const to = n.goal || p;
    e.air = true; e.asleep = true; e.invulnT = 0.2;
    n.z = n.t < UP ? n.t / UP : 1;
    if (n.t < AIR_T - 0.8) { n.x += (to.x - n.x) * Math.min(1, dt * 7); n.y += (to.y - n.y) * Math.min(1, dt * 7); keep(A, n, e.r * 1.1); }
    else if (!n.lock) { n.lock = true; warn(g, n.x, n.y, SLAM, 0.8, '#ff6a3d', () => {}, e); }
    if (n.t > AIR_T - 0.28) n.z = Math.max(0, (AIR_T - n.t) / 0.28);
    e.x = n.x; e.y = n.y;
    if (n.t >= AIR_T) {
      n.lock = false; e.air = false; e.asleep = false; e.invulnT = 0;
      settle();
      g.fx.shake(13);
      g.fx.ring(e.x, e.y, 20, SLAM * 1.3, 0.45, '#ffb84a', 10);
      g.fx.burst(e.x, e.y + 20, '#ffd24a', 30, 420, 0.8, 13);
      audio.bomb(true);
      if (Math.hypot(p.x - e.x, p.y - e.y) < SLAM + p.r) g.hurtPlayer(e.dmg * 1.1, { src: 'gehenna' });
      const c = mad ? 18 : 12, o = rand(TAU);
      for (let i = 0; i < c; i++) fire(g, e, o + (i / c) * TAU, 165);
      // 体力が半分を切ると、続けてもう 1 回
      if (mad && !n.again && !n.goal) { n.again = true; n.t = 0; } else { n.again = false; n.goal = null; n.mode = 'roam'; n.cd = mad ? 1.2 : 1.9; }
    }
    return;
  }
  if (n.mode === 'fly') {
    // 横切る：線の予告 → 火を落としながら通り過ぎる → 囲いの奥へ着地
    e.air = true; e.asleep = true; e.invulnT = 0.2;
    if (n.t < UP) { n.z = n.t / UP; return; }
    if (!n.L) {
      const a = wing(), len = g.viewW + 520;
      n.L = { a, len, x: p.x - Math.cos(a) * len / 2, y: p.y - Math.sin(a) * len / 2, w: FLY_W, t: 0, T: 0.95, color: '#ff6a3d' };
      n.dropped = 0;
      audio.warning();
    }
    const L = n.L;
    L.t += dt;
    if (L.t < L.T) { n.z = 1; e.x = L.x; e.y = L.y; return; }
    const k = (L.t - L.T) / 0.75;
    n.z = 0.12;
    n.ang = L.a;
    e.x = L.x + Math.cos(L.a) * L.len * k;
    e.y = L.y + Math.sin(L.a) * L.len * k;
    for (let i = 0; i < 3; i++) g.fx.add(e.x + rand(-40, 40), e.y + rand(-40, 40), rand(-40, 40), rand(-60, 20), 0.7, rand(16, 30), pick(['#ff7a3d', '#ffb84a', '#ff4a1f']), 'dot');
    if (!n.hit && inBeam(p.x, p.y, L.x, L.y, L.a, L.len * k, L.w, p.r) && !inBeam(p.x, p.y, L.x, L.y, L.a, L.len * Math.max(0, k - 0.25), L.w, p.r)) { n.hit = true; g.hurtPlayer(e.dmg, { src: 'gehenna' }); }
    while (n.dropped < Math.floor(k * 9)) { n.dropped++; for (const q of [-1, 1]) g.ebullets.push({ x: e.x, y: e.y, vx: -Math.sin(L.a) * q * 120, vy: Math.cos(L.a) * q * 120, r: 12, dmg: e.dmg * 0.5, life: 6, color: '#ff8a3d' }); }
    if (k >= 1) { n.mode = 'air'; n.L = null; n.hit = false; n.ang = undefined; n.goal = perch(A, e.type); n.x = n.goal.x; n.y = n.goal.y; n.t = UP; }
    return;
  }
  if (n.mode === 'charge') {
    // 突進：身を引いて溜め（帯の予告）、自機のいた方へ壁まで走り抜ける。壁に当たると少し隙ができる
    e.air = false; e.asleep = false;
    if (!n.L) {
      const a = Math.atan2(p.y - e.y, p.x - e.x), ax = Math.cos(a), ay = Math.sin(a), m = e.r * 1.1;
      const tx = ax > 0 ? (A.x1 - m - e.x) / ax : ax < 0 ? (A.x0 + m - e.x) / ax : 1e9, ty = ay > 0 ? (A.y1 - m - e.y) / ay : ay < 0 ? (A.y0 + m - e.y) / ay : 1e9;
      n.run = Math.max(0, Math.min(tx, ty));
      n.L = { a, len: n.run + e.r, x: e.x, y: e.y, w: CHARGE_W, t: 0, T: mad ? 0.75 : 0.95, color: '#ff6a3d' };
      n.hit = false;
      e.holdFace = true;
      if (Math.abs(ax) > 0.15) e.faceTo = ax > 0 ? -1 : 1;
      audio.warning();
    }
    const L = n.L, ax = Math.cos(L.a), ay = Math.sin(L.a);
    L.t += dt;
    if (L.t < L.T) { const q = smooth(L.t / L.T) * 20; e.x = L.x - ax * q; e.y = L.y - ay * q; return; }
    if (!n.go) { n.go = true; audio.roar(0.6); }
    const k = Math.min(1, (L.t - L.T) / (0.2 + n.run / 1700)), d = -20 + (n.run + 20) * k ** 1.5;
    e.x = L.x + ax * d; e.y = L.y + ay * d;
    for (let i = 0; i < 3; i++) g.fx.add(e.x + rand(-36, 36), e.y + rand(6, 50), -ax * rand(60, 200), -ay * rand(60, 200) - 40, 0.6, rand(14, 30), pick(['#ff7a3d', '#ffb84a', '#8a6a4a']), 'dot');
    if (!n.hit && Math.hypot(p.x - e.x, p.y - e.y) < CHARGE_W / 2 + p.r) { n.hit = true; g.hurtPlayer(e.dmg * 1.1, { src: 'gehenna' }); }
    if (k < 1) return;
    n.L = null; n.go = false; e.holdFace = false;
    settle();
    g.fx.shake(17);
    audio.bomb(true);
    const wx = e.x + ax * e.r * 1.3, wy = e.y + ay * e.r * 1.3;
    g.fx.burst(wx, wy, '#ffd24a', 26, 420, 0.8, 13);
    for (let i = 0; i < 26; i++) g.fx.add(wx, wy, -ax * rand(40, 320) + rand(-160, 160), -ay * rand(40, 320) + rand(-300, -60), 0.9, rand(5, 10), pick(['#ffd24a', '#fff0b0', '#f2a81e']), 'conf', { g: 680, drag: 0.97 });
    // 体力が半分を切ると、続けてもう 1 回
    if (mad && !n.again) { n.again = true; n.t = 0; } else { n.again = false; n.mode = 'roam'; n.cd = mad ? 1.6 : 2.2; n.fan = 1.1; }
    return;
  }
  e.air = false; e.asleep = false;
  if (n.mode === 'breath') {
    // 火の息：扇の予告（狙いが追う → 止まる）→ 吐き続ける
    e.holdFace = true;
    const [mx, my] = mouth(e), to = Math.atan2(p.y - my, p.x - mx);
    n.mx = mx; n.my = my;
    if (n.t < BREATH.T) { if (n.t < BREATH.aim) n.a += Math.max(-1, Math.min(1, turn(to, n.a))) * dt * 1.2; return; }
    n.a += turn(to, n.a) * dt * BREATH.turn[mad ? 1 : 0];
    for (let i = 0; i < 7; i++) {
      const a = n.a + rand(-BREATH.fan, BREATH.fan) * 0.9, v = rand(660, 1080);
      g.fx.add(mx, my, Math.cos(a) * v, Math.sin(a) * v, rand(0.44, 0.62), rand(20, 48), pick(['#ff5a1f', '#ff8a3d', '#ffd23d']), 'dot', { drag: 0.985 });
    }
    n.snd = (n.snd || 0) - dt;
    if (n.snd <= 0) { n.snd = 0.22; audio.whoosh(); g.fx.shake(3); }
    if (Math.hypot(p.x - mx, p.y - my) < BREATH.R + p.r && Math.abs(turn(to, n.a)) < BREATH.fan) g.hurtPlayer(e.dmg * 0.75, { src: 'gehenna' });
    if (n.t - BREATH.T > (mad ? 2 : 1.6)) { n.mode = 'roam'; e.holdFace = false; n.cd = mad ? 1.2 : 1.9; }
    return;
  }
  if (n.mode === 'rain') {
    // 火の雨：上を向いて吐いた火が、円の予告の所に落ちる。1 つは必ず自機の足元
    if (n.t < 0.7) { const [mx, my] = mouth(e); for (let i = 0; i < 2; i++) g.fx.add(mx, my, rand(-60, 60), rand(-620, -380), 0.6, rand(16, 34), pick(['#ff5a1f', '#ff8a3d', '#ffd23d']), 'dot'); return; }
    if (n.t < 0.7 + n.k * 0.62) return;
    if (n.k++ >= (mad ? 4 : 3)) { n.mode = 'roam'; n.cd = mad ? 1.1 : 1.7; return; }
    audio.whoosh();
    for (let i = 0; i < (mad ? 8 : 6); i++) {
      const o = i ? { x: rand(A.x0 + 50, A.x1 - 50), y: rand(A.y0 + 50, A.y1 - 50) } : { x: p.x, y: p.y };
      warn(g, o.x, o.y, 66, 1, '#ff6a3d', () => { blaze(g, o.x, o.y, 66); g.fx.shake(2);  if (Math.hypot(p.x - o.x, p.y - o.y) < 66 + p.r * 0.6) g.hurtPlayer(e.dmg * 0.8, { src: 'gehenna' }); }, e);
    }
    return;
  }
  // roam：構えたまま火の玉を扇に撃ち、間をおいて大技
  n.fan -= dt;
  if (n.fan <= 0) {
    n.fan = mad ? 1.4 : 2;
    const [mx, my] = mouth(e), a0 = Math.atan2(p.y - my, p.x - mx), c = mad ? 7 : 5;
    for (let i = 0; i < c; i++) fire(g, e, a0 + (i - (c - 1) / 2) * 0.19, 215, mx, my);
  }
  n.cd -= dt;
  if (n.cd > 0) return;
  // 火の息が届かない所にいるなら、突進で詰める
  let m = MOVES[n.i++ % MOVES.length];
  if (m === 'breath' && dist > BREATH.R - 30) m = 'charge';
  n.mode = m;
  n.t = 0;
  n.k = 0;
  if (m === 'breath') { const [mx, my] = mouth(e); n.mx = mx; n.my = my; n.a = Math.atan2(p.y - my, p.x - mx); audio.warning(); }
  else if (m === 'rain') audio.roar(0.6);
  else if (m === 'charge') n.L = null;
  else { n.x = e.x; n.y = e.y; audio.whoosh(); if (m === 'air' && chance(0.5)) audio.roar(0.6); }
};
function dragonGround(ctx, e) {
  const n = e.nd;
  if (!e.air) { ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 1.55, e.r * 1.75, e.r * 0.42, 0, 0, TAU); ctx.fill(); }
  if (e.air && n.mode === 'air' && !(DRAGON[e.type] || {}).rise && !(DRAGON[e.type] || {}).own) { const z = n.z || 0; drawShadow(ctx, skin(e.type), n.x, n.y + 10, (3.4 + 1.9 * z) * e.r, (e.faceTo || 1) > 0 ? Math.PI : 0, 0.75 - 0.15 * z); }
  if (e.air && n.mode === 'fly' && n.ang !== undefined) drawShadow(ctx, skin(e.type), e.x + 10, e.y + e.r, 4.4 * e.r, n.ang, 0.6);
}
// 竜の予告（攻撃の上・竜の下）。カメラを引いているので、線を太くする
const WARN_W = 1.4;
export function dragonWarn(ctx, e, g) {
  const n = e.nd, K = DRAGON[e.type];
  if (K && K.warn) K.warn(ctx, e, WARN_W, g);
  if ((n.mode === 'fly' || n.mode === 'charge') && n.L && n.L.t < n.L.T) drawBeamWarn(ctx, n.L, WARN_W);
  if (n.mode === 'breath' && !(e.breakT > 0) && n.t < BREATH.T) {
    // 狙いが止まってから、扇が満ちていく
    const k = Math.max(0, (n.t - BREATH.aim) / (BREATH.T - BREATH.aim)), cone = (R) => { ctx.beginPath(); ctx.moveTo(n.mx, n.my); ctx.arc(n.mx, n.my, R, n.a - BREATH.fan, n.a + BREATH.fan); ctx.closePath(); };
    ctx.fillStyle = '#000'; ctx.globalAlpha = 0.3;
    cone(BREATH.R); ctx.fill();
    ctx.fillStyle = '#ff6a3d'; ctx.globalAlpha = 0.3 + 0.3 * k;
    cone(BREATH.R * k); ctx.fill();
    cone(BREATH.R); warnLine(ctx, '#ff6a3d', 1, WARN_W);
    ctx.globalAlpha = 1;
  }
}
// 空にいる竜（影の上へ、落ちてくるほど近い）
export function dragonAir(ctx, e) {
  const n = e.nd, z = n.z || 0;
  if (z >= 0.985) return;
  const spr = enemySprite(skin(e.type), e.r, 0), b = spr.box, far = n.mode === 'cine' ? 1100 : 560, k = (1 + z * (n.mode === 'cine' ? 1.5 : 0.5)) * (n.sc || 1);
  // 地面から生えてくる：根もとを留めて、下から伸びる
  if ((DRAGON[e.type] || {}).rise) {
    const foot = e.y + b[1] + b[3] * 0.93, s = n.sc || 1;
    // BOSS モードで次に来るとき（登場の場面では drawDuelGround が描く）
    if (n.mode === 'air') crack(ctx, e.x, foot - 4, Math.min(1, 0.55 + 1.5 * (1 - z)));
    ctx.save();
    ctx.beginPath(); ctx.rect(e.x - 400, foot - 700, 800, 700 + 8 * (1 - z)); ctx.clip();
    ctx.translate(e.x, foot); ctx.scale(s, s);
    ctx.drawImage(spr, b[0], b[1] - (foot - e.y) + z * b[3] * 0.95, b[2], b[3]);
    ctx.restore();
    return;
  }
  ctx.save();
  ctx.translate(e.x, e.y - z * far);
  if (n.ang !== undefined) pose(ctx, n.ang);
  else if ((e.faceTo || 1) < 0) ctx.scale(-1, 1);
  ctx.scale(k, k);
  ctx.drawImage(spr, b[0], b[1], b[2], b[3]);
  ctx.restore();
}
