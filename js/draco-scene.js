// =====================================================================
//  赤い竜の変身（rise）と、奪った冠の光。決着は draco-end.js。
//  倒したと思わせる偽の撃破（draco-feint.js）→ 出たままの「BOSS DEFEATED」が砕け、かけらが光になって倒した所へ集まる → 大地が割れて、竜が光の中から生まれ直す → 合唱だけの聖歌に合わせて、これまでに戦った竜の幻が 1 体ずつ現れる
//  → 歌詞の「habens capita septem（七つの頭）」で、翼が開き、幻が光に飛び込んで 1 つずつ頭になる → 「septem」の終わりで光が砕けて姿を見せ、七つの冠が降りる
//  → 尾が天を払い、星の三分の一が地に落ちる（黙示録 12 章 4 節）→ 咆哮と名前。
//  流れている間はゲームを止め、2 回目からは「スキップ」を出す（save.seen.dracoRise。仕組みは nid-scene.js の play）。BOSS モードの 2 周目からは流さない
// =====================================================================
import { TAU, rand, pick } from './util.js';
import { audio } from './audio.js';
import { save } from './save.js';
import { bossPic } from './boss-art.js';
import { softSprite, starSprite } from './render.js';
import { coinRain, drawDuelFloor, drawDuelWall } from './duel.js';
import { hashRng } from './gimmick-kit.js';
import { spine } from './neck.js';
import { play, gem } from './nid-scene.js';
import { feint } from './draco-feint.js';
import { frame, place, sway, drawDraco, drawGehenna, drawHeaven, drawClouds, view, now, smooth, span, setRed, setDim, topOf, mouthOf, begin, FORM, GOLD } from './draco.js';
import { LAND, dropMoves, drawCrown } from './draco-moves.js';

// ---------------------------------------------------------------- 演出の道具（draco-end.js も使う）
export const mix = (a, b, k) => a + (b - a) * k;
export const out = (k) => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3;
export const lum = (ctx, c, x, y, r, a = 1, sy = 1) => { if (a <= 0 || r <= 0) return; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(softSprite(c), x - r, y - r * sy, r * 2, r * 2 * sy); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };
// ゲームの世界を、点 (x, y) を真ん中に k 倍で映す
export function cam(M, ctx, S, x, y, k) {
  const g = M.g, z = g.zoom * g.dpr * (g.camK || 1) * k, ex = S.W / 2 - x * z + M.sx, ey = S.H / 2 - y * z + M.sy;
  ctx.setTransform(z, 0, 0, z, ex, ey);
  g.fx.view = { x, y, w: g.viewW / 2 / k, h: g.viewH / 2 / k, z, ex, ey };
  view(g);
}
// 広がる輪
export function wave(ctx, x, y, r, w, c, a, sy = 0.92) { if (a <= 0 || w <= 0) return; ctx.globalAlpha = Math.min(1, a); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.ellipse(x, y, r, r * sy, 0, 0, TAU); ctx.stroke(); ctx.globalAlpha = 1; }
// 放射の光
export function fan(ctx, x, y, n, L, c, a, rot, T) {
  if (a <= 0) return;
  ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = c;
  for (let i = 0; i < n; i++) { const q = (i / n) * TAU + rot + (i % 2) * 0.1, l = L * (0.72 + 0.28 * Math.sin(T * 3 + i * 2)), w = 0.026 + 0.03 * Math.sin(i * 3.1) ** 2; ctx.globalAlpha = a * (0.6 + 0.4 * Math.sin(T * 2.2 + i * 1.7)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(q - w) * l, y + Math.sin(q - w) * l); ctx.lineTo(x + Math.cos(q + w) * l, y + Math.sin(q + w) * l); ctx.fill(); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// 粒（M.P）：ふつうは光、coin 金貨、shard 光の破片、rock 岩のかけら
export function bits(M, ctx) {
  for (const o of M.P) {
    if (o.t < 0) continue;
    const k = o.t / o.T, al = Math.min(1, (1 - k) * 2.2) * (o.al ?? 1);
    if (!o.k) { lum(ctx, o.c, o.x, o.y, o.s, al); continue; }
    ctx.save(); ctx.globalAlpha = al; ctx.translate(o.x, o.y); ctx.rotate(o.a || 0); ctx.fillStyle = o.c;
    if (o.k === 'coin') { ctx.scale(0.35 + 0.65 * Math.abs(Math.sin(o.t * 9 + o.s)), 1); ctx.beginPath(); ctx.arc(0, 0, o.s, 0, TAU); ctx.fill(); ctx.strokeStyle = '#7a4306'; ctx.lineWidth = 1.2; ctx.stroke(); }
    else if (o.k === 'shard') { ctx.globalCompositeOperation = 'lighter'; ctx.beginPath(); ctx.moveTo(-o.s * 1.5, 0); ctx.lineTo(o.s * 0.1, -o.s * 0.2); ctx.lineTo(o.s * 1.9, 0); ctx.lineTo(-o.s * 0.2, o.s * 0.26); ctx.closePath(); ctx.fill(); ctx.globalAlpha = al * 0.35; ctx.scale(1.25, 2.4); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(-o.s, -o.s * 0.3); ctx.lineTo(o.s * 0.5, -o.s * 0.55); ctx.lineTo(o.s, o.s * 0.15); ctx.lineTo(-o.s * 0.4, o.s * 0.5); ctx.closePath(); ctx.fill(); if (o.k === 'rock') { ctx.strokeStyle = '#0a0304'; ctx.lineWidth = 1.4; ctx.stroke(); } }
    ctx.restore();
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
export const burst = (M, x, y, n, v, s, C, o = {}) => { for (let i = 0; i < n; i++) { const a = o.a !== undefined ? o.a + rand(-o.fan, o.fan) : rand(TAU), u = rand(0.25, 1) * v; M.P.push({ x, y, vx: Math.cos(a) * u, vy: Math.sin(a) * u * (o.sy ?? 1), drag: 2, t: 0, T: rand(0.5, 1.2), s: rand(0.5, 1) * s, c: pick(C), a: rand(TAU), w: rand(-7, 7), ...o.p }); } };
// 演出の間だけ使う絵。終わったら freeTmp で手放す
const TMP = new Map();
export function tmp(key, w, h, paint) {
  let c = TMP.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = w; c.height = h;
  paint(c.getContext('2d'), w, h);
  TMP.set(key, c);
  return c;
}
// 竜の姿を 1 枚の絵にする。col を渡すと、その色で塗りつぶす（回して描くとき・光の形にするときに使う）
let cv = null;
export function snap(g, e, o = {}, col = null, deep = 1) {
  const F = frame(g), W = 820, H = 720, s = 0.9;
  cv ||= document.createElement('canvas');
  if (cv.width !== Math.round(W * s)) { cv.width = Math.round(W * s); cv.height = Math.round(H * s); }
  const x = cv.getContext('2d'), keep = g.fx.view;
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, cv.width, cv.height);
  g.fx.view = { ...keep, z: s, ex: (W / 2 - F.x) * s, ey: (H * 0.55 - F.y) * s };
  view(g); x.setTransform(s, 0, 0, s, g.fx.view.ex, g.fx.view.ey);
  drawDraco(x, g, e, o);
  g.fx.view = keep; view(g);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
  if (col) { x.globalCompositeOperation = deep < 1 ? 'source-atop' : 'source-in'; x.globalAlpha = deep; x.fillStyle = col; x.fillRect(0, 0, cv.width, cv.height); x.globalAlpha = 1; }
  x.globalCompositeOperation = 'source-over';
  return { c: cv, x: F.x - W / 2, y: F.y - H * 0.55, w: W, h: H };
}
export function freeTmp() { for (const c of TMP.values()) c.width = c.height = 1; TMP.clear(); if (cv) cv.width = cv.height = 1; }
// 竜の幻：第 5 章で戦った 7 体（頭の並び順）。それぞれの地の色に染まり、足もとは光に溶ける
export const SPIRIT = ['zmey', 'peluda', 'fafnir', 'gehenna', 'ladon', 'orochi', 'nidhogg'];
export function spirit(ctx, i, x, y, size, al, flip = 1, T = 0) {
  if (al <= 0) return;
  const h = LAND[i].h, im = bossPic(SPIRIT[i], 0);
  lum(ctx, h, x, y, size * 0.62, 0.5 * al);
  if (!im) { lum(ctx, '#ffffff', x, y, size * 0.24, al); return; }
  const c = tmp(`sp${i}`, 330, 330, (q, w) => {
    q.drawImage(im, 0, 0, w, w);
    q.globalCompositeOperation = 'source-atop'; q.globalAlpha = 0.34; q.fillStyle = h; q.fillRect(0, 0, w, w); q.globalAlpha = 1;
    q.globalCompositeOperation = 'destination-in'; const G = q.createLinearGradient(0, w * 0.45, 0, w * 0.98); G.addColorStop(0, 'rgba(0,0,0,1)'); G.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = G; q.fillRect(0, 0, w, w);
  });
  ctx.save(); ctx.translate(x, y); ctx.scale(flip, 1);
  ctx.globalAlpha = 0.94 * al; ctx.drawImage(c, -size / 2, -size / 2, size, size);
  ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (0.34 + 0.14 * Math.sin(T * 9 + i * 2)) * al; ctx.drawImage(c, -size * 0.515, -size * 0.515, size * 1.03, size * 1.03);
  ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// 名前の帯（登場の場面と同じ形）
export function nameBand(ctx, g, x, y, k, text) {
  if (k <= 0) return;
  const w = g.viewW * 1.3, s = 58;
  ctx.globalAlpha = k; ctx.fillStyle = 'rgba(0,0,0,0.62)'; ctx.fillRect(x - w / 2, y - s * 1.15, w, s * 2.3);
  ctx.fillStyle = '#ff5a46'; const lw = w * k; ctx.fillRect(x - lw / 2, y - s * 1.15, lw, 1.6); ctx.fillRect(x - lw / 2, y + s * 1.15 - 1.6, lw, 1.6);
  ctx.font = `700 ${s}px "IBM Plex Sans JP", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText(text, x, y + 2); ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
}
// 降ってくる星：(x0, y0) から (x, y) へ。k 0〜1
export function falling(ctx, x0, y0, x, y, k, w = 9) {
  if (k <= 0 || k >= 1) return;
  const px = mix(x0, x, k), py = mix(y0, y, k * k), tx = mix(x0, x, Math.max(0, k - 0.22)), ty = mix(y0, y, Math.max(0, k - 0.22) ** 2), G = ctx.createLinearGradient(tx, ty, px, py);
  G.addColorStop(0, 'rgba(255,180,80,0)'); G.addColorStop(1, 'rgba(255,240,190,0.95)');
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = G; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(px, py); ctx.stroke(); ctx.lineCap = 'butt'; ctx.globalCompositeOperation = 'source-over';
  lum(ctx, GOLD, px, py, w * 3.4, 0.9); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(starSprite('#ffffff'), px - w * 1.7, py - w * 1.7, w * 3.4, w * 3.4); ctx.globalCompositeOperation = 'source-over';
}

// BOSS モードの 2 周目から：毎周流すと長いので、演出を飛ばす
export const again = (g) => !!g.rush && g.rushKills > 0;

// ---------------------------------------------------------------- 変身
// 曲（draco）の前奏は 168 BPM の 8 小節：「et-ce・dra-co・ma-gnus・ru-fus・ha-bens・ca-pi-ta・sep・tem」。at(小節, 拍) がその時刻。9 小節目から楽隊が入る
const BAR = 240 / 168, S0 = 3.4, at = (bar, beat = 0) => S0 + (bar - 1 + beat / 4) * BAR;
const R = { sign: 0.8, crack: 1.72, back: S0 - 0.06, song: S0, wings: at(5), legs: at(5, 2), h1: at(6), h2: at(6, 1.5), h3: at(6, 2), h4: at(7), show: at(8), crown: at(8, 1.2), tail: at(9), roar: at(11), end: at(12) };
// 幻の現れる時刻・光に飛び込む時刻・浮かぶ向き（3 番のゲヘナは、まん中の光そのもの）
const COME = [at(1, 2), at(2, 2), at(3, 2), at(4, 2), at(4), at(3), at(2)], JOIN = [R.h1, R.h2, R.h3, R.h4, R.h3, R.h2, R.h1], SIDE = [2.36, Math.PI, -2.36, 0, -0.78, 0, 0.78];
// 場面の始まり（「BOSS DEFEATED」が出たところから）
const FROM = R.sign + 0.36;
export function rise(g, e) {
  const n = e.nd;
  if (!again(g)) { feint(g, e, (sign) => scene(g, e, sign)); return; }
  n.c = null; dropMoves(e); coinRain(g); g.duel.shots = null;
  audio.stopBgm(); audio.bomb(true); audio.roar(1); g.hooks.haptic();
  scene(g, e, null);
}
// sign：出ていた「BOSS DEFEATED」の場所と大きさ
function scene(g, e, at) {
  const n = e.nd, F = frame(g), A = g.duel.arena, p = g.player, r = hashRng(30, 6, 1), lost = [...n.lost];
  setDim(true);
  const D = { F, at, x0: e.x, y0: e.y, mini: g.duel.mini || 0, stones: [], coins: [], falls: [], hit: [],
    cracks: Array.from({ length: 17 }, (_, i) => { let a = (i / 17) * TAU + r() * 0.3, x = 0, y = 0; const L = [[0, 0]]; for (let j = 0; j < 9; j++) { a += (r() - 0.5) * 0.7; const d = 34 + r() * 34; x += Math.cos(a) * d; y += Math.sin(a) * d * 0.8; L.push([x, y]); } return L; }) };
  // 囲いのまわりの財宝：金貨の流れになって、光に吸い込まれる
  for (const o of g.duel.decor) if (!o.o) for (let i = 0; i < 4; i++) D.coins.push({ x: o.x + rand(-16, 16), y: o.y + rand(-10, 10), t0: R.crack + 0.5 + rand(0, 4.4), T: rand(0.9, 1.5), s: rand(4, 7), w: rand(-90, 90), a: rand(TAU) });
  const O = { x: F.x, y: F.y + 34 * F.q };
  // 戦い始め
  const done = (M) => {
    freeTmp();
    save.seen.enemies.draco = true;
    begin(e, 4); setRed(true);
    e.asleep = false; e.invulnT = 0; e.title = '';
    g.duel.mini = 0; g.duel.hush = g.duel.cut = false;
    g.hooks.bossBar(e);
    if (M.skip) audio.playBgm('draco', false, true);
    Object.assign(e.nd, { stars: n.stars, hold: 0.5, cd: 0.2, clk: 0, gift: lost.map((i, k) => ({ i, t: -0.7 - k * 0.24 })) });
    g.dropPickup('heart', p.x, p.y - 70);
  };
  if (again(g)) { for (let i = 0; i < 3; i++) g.fx.ring(F.x, F.y, 20, 420 + i * 170, 0.7 + i * 0.15, ['#ffffff', '#ffd27a', '#ff5a3a'][i], 14); g.fx.shake(30); done({ skip: true }); return; }
  play(g, e, 'dracoRise', R.end, {
    from: FROM,
    step(M, dt) {
      const t = M.t, on = M.once;
      on('rumble', R.crack - 0.45, () => { audio.gnaw(); M.shake(8); });
      on('crack', R.crack, () => { audio.bladeBreak(); g.hooks.haptic(); M.shake(16); });
      // 砕けた文字とまわりの光が、倒した所へ集まる
      on('draw', R.crack + 0.5, () => audio.whoosh());
      on('draw2', R.crack + 1, () => { audio.whoosh(); audio.gnaw(); });
      if (t > R.crack + 0.35 && t < R.back - 0.3) for (let k = 0; k < 2; k++) if (Math.random() < dt * 34 * span(t, R.crack + 0.2, R.back - 0.3)) { const a = rand(TAU), d = rand(170, 420), T = rand(0.4, 0.7); M.P.push({ x: D.x0 + Math.cos(a) * d, y: D.y0 + Math.sin(a) * d, vx: (-Math.cos(a) * d) / T, vy: (-Math.sin(a) * d) / T, t: 0, T, s: rand(7, 15), c: pick(['#fff6d8', '#ffd27a', '#ff9a4a']) }); }
      on('back', R.back, () => { audio.thunder(); audio.bomb(true); audio.roar(1); g.hooks.haptic(); M.shake(34); burst(M, D.x0, D.y0, 46, 760, 26, ['#fff6d8', '#ffb03a', '#ff6a24']); for (const [r, T, c] of [[520, 0.7, '#fff0c0'], [300, 0.45, '#ffffff']]) D.hit.push({ x: D.x0, y: D.y0, t: 0, T, r, c }); });
      M.sh = Math.max(M.sh, t < R.crack - 0.45 ? 0 : t < R.crack ? 5 : t < R.back ? 1 + 5 * span(t, R.crack + 0.5, R.back) : t < R.song + 1 ? 5 : 0);
      on('song', R.song, () => audio.playBgm('draco'));
      // 光に包まれて浮かぶ
      const up = smooth(span(t, R.song + 0.2, R.wings - 0.5));
      e.x = mix(D.x0, F.x, up); e.y = mix(D.y0 + 26 * smooth(span(t, 0, 0.55)), F.y - 20 * F.q, up);
      // 幻が現れる
      for (let i = 0; i < 7; i++) {
        const q = i === 3 ? [F.x, F.y - 20 * F.q] : spot(O, F, A, i, COME[i] + 0.5);
        on(`come${i}`, COME[i], () => { audio.bell([0, 6, 1, 5, 2, 4, 3].indexOf(i)); audio.whoosh(); audio.roar(0.35); M.shake(5); D.hit.push({ x: q[0], y: q[1], t: 0, T: 0.6, r: 190, c: LAND[i].h }); burst(M, q[0], q[1], 20, 340, 20, [LAND[i].h, '#ffffff']); });
        on(`join${i}`, JOIN[i], () => { M.shake(i === 3 ? 20 : 12); D.hit.push({ x: F.x, y: F.y - 60 * F.q, t: 0, T: 0.5, r: 420, c: LAND[i].h }); burst(M, F.x + (i - 3) * 34 * F.q, F.y - 110 * F.q, 18, 520, 24, [LAND[i].h, '#ffffff']); if (i > 3) return; audio.taiko(1); audio.whoosh(); g.hooks.haptic(); });
      }
      on('wings', R.wings, () => { audio.whoosh(); audio.taiko(1); audio.roar(0.5); M.shake(16); D.hit.push({ x: F.x, y: F.y, t: 0, T: 0.7, r: 560, c: '#fff0c0' }); });
      on('legs', R.legs, () => { audio.taiko(1); M.shake(18); burst(M, F.x - 60 * F.q, F.y + 150 * F.q, 14, 360, 22, ['#8a4a34', '#ffb06a'], { sy: 0.4 }); burst(M, F.x + 60 * F.q, F.y + 150 * F.q, 14, 360, 22, ['#8a4a34', '#ffb06a'], { sy: 0.4 }); });
      if (t > R.song + 0.6 && t < R.show && Math.random() < dt * 60) { const a = rand(TAU), d = rand(220, 430); M.P.push({ x: e.x + Math.cos(a) * d, y: e.y + Math.sin(a) * d, vx: -Math.cos(a) * d * 1.5, vy: -Math.sin(a) * d * 1.5, t: 0, T: 0.6, s: rand(6, 15), c: pick(['#fff6d8', '#ffd27a', '#ffffff']) }); }
      // 体の動き
      for (let i = 0; i < 7; i++) n.H[i].k = smooth(span(t, JOIN[i], JOIN[i] + 0.3));
      if (t >= R.wings) { place(g, e); sway(g, e, dt); }
      // 姿を見せる
      on('dim', R.show - 0.4, () => audio.gulp());
      on('show', R.show, () => { save.seen.enemies.draco = true; setRed(true); n.roar = 0.9; n.beat = 1.6; audio.thunder(); audio.bomb(true); audio.roar(1); g.hooks.haptic(); M.shake(40); burst(M, F.x, F.y - 40, 80, 1000, 26, ['#fff6d8', '#ffb03a', '#ff4a24']); for (let i = 0; i < 64; i++) { const a = rand(TAU), v = rand(420, 1500); M.P.push({ x: F.x + Math.cos(a) * 70, y: F.y - 40 + Math.sin(a) * 90, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.5, t: 0, T: rand(0.5, 1.1), s: rand(9, 26), k: 'shard', c: pick(['#fffbf0', '#ffd98a', '#ff9a6a']), a, w: rand(-1.5, 1.5) }); } for (let i = 0; i < 3; i++) D.hit.push({ x: F.x, y: F.y - 40, t: -i * 0.07, T: 0.8, r: 700, c: ['#ffffff', '#ffd27a', '#ff5a3a'][i] }); });
      let c = 0;
      for (let i = 0; i < 7; i++) { if (n.lost.has(i)) continue; const h = R.crown + 0.34 + c++ * 0.11; on(`c${i}`, h, () => { n.H[i].crown = true; n.H[i].kick = 0.7; audio.bell(i); const [x, y] = topOf(n, i); D.hit.push({ x, y, t: 0, T: 0.35, r: 70, c: GOLD }); burst(M, x, y, 8, 240, 12, ['#ffe08a', '#ffffff']); }); }
      // 尾が天を払い、星の三分の一が落ちる
      const w = t - R.tail;
      on('tail', R.tail, () => { audio.roar(0.8); audio.whoosh(); });
      on('sweep', R.tail + 0.5, () => { audio.slash(); audio.thunder(); M.shake(22); n.beat = 1.4; });
      n.tl = w > 0 && w < 2 ? tailLine(F, w) : null;
      if (w > 0.5 && !D.shed && !M.skip) {
        D.shed = true;
        const L = n.stars.filter((s) => s.k === 2 || Math.random() < 0.12), C = g.cam, W = g.viewW + 80, H = g.viewH + 80;
        for (const s of L) { s.on = 0; s.off = 7; }
        for (let i = 0; i < 38; i++) { const s = L[i % L.length], big = i % 5 === 0 ? 1.8 : 1; let x = 0, y = 0; for (let q = 0; q < 14; q++) { x = rand(F.x0 + 16, F.x1 - 16); y = rand(F.y0 + 14, F.y1 - 14); if (Math.hypot(x - p.x, y - p.y) > 74) break; } D.falls.push({ x0: C.x - W / 2 + s.u * W, y0: C.y - H / 2 + s.v * H * 0.46 - 40, x, y, t: -((1 - s.u) * 0.45 + rand(0, 0.85)), T: rand(0.5, 0.75), big }); }
      }
      for (const o of D.falls) { const was = o.t; o.t += dt; if (was < o.T && o.t >= o.T) { D.hit.push({ x: o.x, y: o.y, t: 0, T: 0.4, r: 78 * o.big, c: '#ffe6a0' }); burst(M, o.x, o.y, 9 * o.big, 330 * o.big, 17, ['#ffe08a', '#ff8a3d', '#ffffff'], { sy: 0.7 }); if (o.big > 1) burst(M, o.x, o.y, 7, 420, 9, ['#4a2a22', '#7a4a38'], { a: -Math.PI / 2, fan: 1, p: { k: 'rock', g: 900, drag: 0.4 } }); D.stones.push({ x: o.x, y: o.y, t: 0, big: o.big }); M.shake(9 * o.big); audio.danmaku(4); } }
      D.falls = D.falls.filter((o) => o.t < o.T); for (const o of D.stones) o.t += dt;
      // 咆哮と名前
      on('roar', R.roar, () => { n.roar = 1.7; n.beat = 1.8; audio.roar(1); audio.roar(0.6); g.hooks.haptic(); M.shake(34); });
      if (t > R.roar && t < R.end - 0.3) { D.rt = (D.rt || 0) - dt; if (D.rt <= 0) { D.rt = 0.13; const [x, y] = mouthOf(n, 3); D.hit.push({ x, y, t: 0, T: 0.6, r: 560, c: '#ffb08a' }); for (let i = 0; i < 7; i++) { const [mx, my] = mouthOf(n, i); burst(M, mx, my, 3, 520, 26, ['#ff5a1f', '#ffb03a'], { a: i === 3 ? Math.PI / 2 : i < 3 ? Math.PI - 0.3 : 0.3, fan: 0.35 }); } } M.sh = Math.max(M.sh, 7); }
      n.roar = Math.max(0, n.roar - dt * 0.9);
      for (const o of D.hit) o.t += dt;
      D.hit = D.hit.filter((o) => o.t < o.T);
    },
    draw(M, ctx, S) { drawRise(M, ctx, S, D, O); },
    done,
  });
}
// 幻の浮かぶ所
function spot(O, F, A, i, t) { const a = SIDE[i] + Math.sin(t * 0.5 + i) * 0.1; return [O.x + Math.cos(a) * Math.min(184, F.w * 0.335), O.y + Math.sin(a) * 236 * F.q + Math.sin(t * 1.9 + i * 1.7) * 7]; }
// 天を払う尾：右の外で構えて、頭の上を左へ振り抜き、戻る。w 秒
function tailLine(F, w) {
  const q = F.q, x = F.x, y = F.y, up = smooth(span(w, 0, 0.42)), sw = smooth(span(w, 0.46, 0.82)), bk = smooth(span(w, 1.25, 1.95)), a = mix(-0.5, -2.75, sw), P0 = [x + 250 * q, y - 196 * q], P1 = [x + Math.cos(a) * 330 * q, y - 60 * q + Math.sin(a) * 350 * q], z = up * (1 - bk);
  return spine([x + 70 * q, y + 96 * q], [x + mix(330, 390, z) * q, y + 190 * q], [x + mix(mix(380, 420, z), 150, sw * z) * q, y + mix(mix(-240, -330, z), -430, sw * z) * q], [mix(P0[0], P1[0], z), mix(P0[1], P1[1], z)], 10);
}
// 「BOSS DEFEATED」が砕ける：文字ごとに 3 つのかけらに割れて漂い、光になって、倒した所へ吸い込まれる
const SIGN = 'BOSS DEFEATED';
const PIECE = [[[-1, -1.2], [1, -1.2], [-1, 0.1]], [[1, -1.2], [1, 0.5], [-1, 0.1]], [[-1, 0.1], [1, 0.5], [1, 1.3], [-1, 1.3]]];
function drawSign(M, ctx, S, D) {
  const t = M.t, V = M.g.fx.view;
  if (!D.at || t < R.sign || t > R.back + 0.1) return;
  const fs = D.at.s * S.W, y0 = S.H * D.at.y, H = fs * 0.62, gx = D.x0 * V.z + V.ex, gy = D.y0 * V.z + V.ey, heat = smooth(span(t, R.crack - 0.5, R.crack));
  D.sign ||= Array.from({ length: SIGN.length * 3 }, (_, k) => ({ d: rand(0, 0.14), vx: rand(-120, 120) + (((k / 3) | 0) - 6) * 26, vy: rand(-170, 90), w: rand(-4, 4), go: rand(0.42, 0.95), T: rand(0.42, 0.62), side: rand(-90, 90) }));
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.font = `700 ${fs}px "Space Grotesk", sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const ls = fs * 0.12, wid = [...SIGN].map((c) => ctx.measureText(c).width + ls), W = wid.reduce((a, b) => a + b, 0) - ls;
  let x = S.W / 2 - W / 2;
  for (let i = 0; i < SIGN.length; i++) {
    const cx = x + wid[i] / 2 - ls / 2, w = wid[i] - ls;
    x += wid[i];
    if (t < R.crack) {
      const jig = heat * 2.4 * S.u;
      ctx.save(); ctx.translate(cx + rand(-jig, jig), y0 + rand(-jig, jig));
      ctx.shadowColor = 'rgba(240,194,82,0.35)'; ctx.shadowBlur = 14 * S.u; ctx.fillStyle = heat > 0 ? `rgb(${Math.round(mix(245, 255, heat))},${Math.round(mix(247, 120, heat))},${Math.round(mix(252, 60, heat))})` : '#f5f7fc'; ctx.fillText(SIGN[i], -w / 2, 0); ctx.restore();
      continue;
    }
    for (let j = 0; j < 3; j++) {
      const o = D.sign[i * 3 + j], a = Math.max(0, t - R.crack - o.d), f = (1 - Math.exp(-a * 2.6)) / 2.6, u = span(a, o.go, o.go + o.T);
      if (u >= 1) continue;
      // 漂う → 弧を描いて、だんだん速く吸い込まれる
      const fx = cx + o.vx * f * S.u, fy = y0 + o.vy * f * S.u, k = u * u * u, l = Math.hypot(gx - fx, gy - fy) || 1, b = Math.sin(u * Math.PI) * o.side * S.u, px = mix(fx, gx, k) - ((gy - fy) / l) * b, py = mix(fy, gy, k) + ((gx - fx) / l) * b, lit = smooth(span(a, 0.12, o.go));
      if (lit < 1) { ctx.save(); ctx.translate(px, py); ctx.rotate(o.w * f); ctx.globalAlpha = 1 - lit; ctx.beginPath(); for (const [qx, qy] of PIECE[j]) ctx.lineTo(qx * (w / 2 + 2), qy * H); ctx.closePath(); ctx.clip(); ctx.fillStyle = '#ffd9a0'; ctx.fillText(SIGN[i], -w / 2, 0); ctx.restore(); }
      lum(ctx, '#ffb45a', px, py, (15 + 9 * lit) * S.u * (1 - 0.35 * u), 0.85 * lit); lum(ctx, '#ffffff', px, py, 6.5 * S.u, lit);
    }
  }
  ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
}
function drawRise(M, ctx, S, D, O) {
  const { g, e, t } = M, n = e.nd, F = D.F, q = F.q, T = now(g), H = M.home, A = g.duel.arena, p = g.player;
  const near = smooth(span(t, FROM, R.crack)) * (1 - smooth(span(t, R.song, R.song + 1.3))), form = smooth(span(t, R.wings - 0.7, R.wings + 0.3)), show = smooth(span(t, R.show, R.show + 0.22)), rest = smooth(span(t, R.tail + 0.6, R.end - 0.25));
  let k = 1 + 0.26 * near + 0.17 * form * (1 - show) - 0.05 * show * (1 - rest);
  for (const h of [R.wings, R.h1, R.h2, R.h3, R.h4]) { const u = t - h; if (u > 0 && u < 0.4) k += 0.05 * (1 - u / 0.4) ** 2; }
  const fx = mix(H.x, D.x0, near * 0.6), fy = mix(mix(mix(H.y, D.y0 + 130, near), F.y + 110 * q, form), H.y, rest), sky = smooth(span(t, R.song + 0.1, R.song + 1.9));
  cam(M, ctx, S, fx, fy, k);
  // 地面と、光のもれる割れ目
  if (sky < 1) {
    ctx.fillStyle = g.bgPattern || '#140709'; ctx.fillRect(fx - g.viewW, fy - g.viewH, g.viewW * 2, g.viewH * 2);
    drawDuelFloor(g, ctx);
  }
  drawHeaven(ctx, g, n, sky);
  const ck = out(span(t, R.back, R.back + 0.7)) * (1 - smooth(span(t, R.wings, R.show)));
  if (ck > 0) { ctx.lineCap = ctx.lineJoin = 'round'; for (const [w, c] of [[15, 'rgba(10,2,2,0.8)'], [9, 'rgba(255,90,20,0.75)'], [3.2, '#ffe6a8']]) { ctx.strokeStyle = c; for (const L of D.cracks) { const m = L.length * ck; ctx.beginPath(); for (let i = 0; i < m; i++) ctx.lineTo(D.x0 + L[i][0], D.y0 + 70 + L[i][1]); ctx.lineWidth = w * (0.5 + 0.5 * ck); ctx.stroke(); } } ctx.lineCap = 'butt'; lum(ctx, '#ff7a2a', D.x0, D.y0 + 70, 300, 0.6 * ck, 0.6); }
  drawClouds(ctx, g, smooth(span(t, R.wings, R.show)));
  // 財宝が、光に吸い込まれる
  for (const o of D.coins) { const u = (t - o.t0) / o.T; if (u <= 0 || u >= 1) continue; const z = u * u * (3 - 2 * u), dx = e.x - o.x, dy = e.y - o.y, l = Math.hypot(dx, dy) || 1, b = Math.sin(u * Math.PI) * o.w, x = o.x + dx * z - (dy / l) * b, y = o.y + dy * z + (dx / l) * b; ctx.save(); ctx.translate(x, y); ctx.rotate(o.a + T * 4); ctx.scale(0.35 + 0.65 * Math.abs(Math.sin(T * 8 + o.a)), 1); ctx.fillStyle = '#ffc93a'; ctx.beginPath(); ctx.arc(0, 0, o.s * (1 - 0.5 * z), 0, TAU); ctx.fill(); ctx.strokeStyle = '#7a4306'; ctx.lineWidth = 1.2; ctx.stroke(); ctx.restore(); }
  // まん中の光
  const lit = smooth(span(t, R.song + 0.1, R.wings)) * (t < R.show ? 1 : 1 - 0.8 * smooth(span(t, R.show, R.show + 0.9))), hush = smooth(span(t, R.show - 0.42, R.show - 0.05)) * (1 - span(t, R.show, R.show + 0.04)), L0 = lit * (1 - 0.6 * hush) * (1 - 0.42 * form);
  lum(ctx, '#ff8a3a', e.x, e.y, (170 + 340 * L0) * (1 + 0.04 * Math.sin(T * 9)), 0.6 * L0); lum(ctx, '#ffc46a', e.x, e.y, (90 + 170 * L0) * (1 + 0.05 * Math.sin(T * 13)), 0.45 * L0);
  fan(ctx, e.x, e.y, 18, 260 + 300 * L0, '#fff0c8', 0.24 * L0 * (t < R.show ? 1 : 1 - span(t, R.show, R.show + 0.5)), T * 0.35, T);
  // 竜の幻
  for (const i of [2, 4, 1, 5, 0, 6]) {
    if (t < COME[i] || t > JOIN[i]) continue;
    const u = t - COME[i], a = out(u / 0.55), P = spot(O, F, A, i, t), dx = P[0] - O.x, dy = P[1] - O.y, l = Math.hypot(dx, dy) || 1, d = span(t, JOIN[i] - 0.42, JOIN[i]) ** 2.2, far = (1 - a) * 300, size = 178 * Math.max(0.78, q) * (0.62 + 0.38 * a) * (1 - 0.7 * d);
    for (const [back, al] of d > 0 ? [[0.16, 0.25], [0.08, 0.45], [0, 1]] : [[0, 1]]) { const z = Math.max(0, d - back); spirit(ctx, i, mix(P[0] + (dx / l) * far, e.x, z), mix(P[1] + (dy / l) * far, e.y, z), size, Math.min(1, u * 5) * al, i < 3 ? -1 : 1, T); }
  }
  // 集まる光がふくらみ、消えたはずのゲヘナ・ドラゴンが生まれ直す → 光の形 → 赤い竜
  { const u = span(t, R.crack + 0.6, R.back), a = t < R.back ? u * u : 1 - span(t, R.back, R.back + 0.55); if (a > 0) { lum(ctx, '#ff8a3a', D.x0, D.y0, 60 + 210 * a, 0.7 * a); lum(ctx, '#ffffff', D.x0, D.y0, (18 + 92 * a) * (1 + 0.08 * Math.sin(T * 40)), a); } }
  if (t < R.wings + 0.2) {
    const al = (1 - smooth(span(t, R.wings - 0.5, R.wings + 0.15))) * smooth(span(t, R.back, R.back + 0.35)), up = smooth(span(t, R.song + 0.2, R.wings - 0.5)), sh = t < 0.5 ? Math.sin(T * 60) * 4 : t > R.crack - 0.45 && t < R.song ? Math.sin(T * 52) * 2.2 : 0;
    e.x += sh; if (al > 0) drawGehenna(ctx, g, e, { still: true, al, tilt: 0.2 * smooth(span(t, 0.1, 0.55)) * (1 - up), sc: 1 + 0.2 * up }); e.x -= sh;
    const core = smooth(span(t, R.song, R.wings)), fus = 1 + 0.5 * Math.max(0, 1 - Math.abs(t - COME[3] - 0.1) / 0.3); lum(ctx, '#fff2d0', e.x, e.y - 6, (60 + 110 * core) * q * fus, core); lum(ctx, '#ffffff', e.x, e.y - 6, 76 * q * core * fus, core);
  }
  if (t >= R.wings) {
    const wing = smooth(span(t, R.wings, R.wings + 0.5)), white = t < R.show ? 1 : 1 - smooth(span(t, R.show, R.show + 0.5));
    if (t >= R.show) { drawDraco(ctx, g, e); drawClouds(ctx, g, 1, true); }
    if (white > 0) {
      const a = white * smooth(span(t, R.wings - 0.05, R.wings + 0.35)), z = 1 - 0.07 * hush, put = (o, al, m) => { const w = (o.w + m * 2) * z, h = (o.h + m * 2) * z; ctx.globalAlpha = al; ctx.drawImage(o.c, F.x - w / 2, F.y - h * 0.55, w, h); };
      put(snap(g, e, { wing, ws: 0.4 + 0.6 * wing, only: 'wings', noTail: t < R.h1 }, '#ff9a34', 0.62), a, 0);
      put(snap(g, e, { only: 'body' }, '#ffe9b8', mix(0.6, 1, Math.max(hush, t >= R.show ? 1 : 0))), a, 0);
      ctx.globalCompositeOperation = 'lighter'; put({ c: cv, w: 820, h: 720 }, a * (0.5 + 0.12 * Math.sin(T * 11)), 0); put({ c: cv, w: 820, h: 720 }, a * 0.2, 10); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      // 頭に残る、それぞれの竜の色
      for (let i = 0; i < 7; i++) if (n.H[i].k > 0.5) { const [x, y] = mouthOf(n, i); lum(ctx, LAND[i].h, x, y - 14, 84 * q, (0.55 + 0.45 * Math.max(0, 1 - (t - JOIN[i]) / 0.8)) * a * (1 - hush)); }
    }
    if (hush > 0) { ctx.fillStyle = `rgba(8,0,6,${0.62 * hush})`; ctx.fillRect(fx - g.viewW, fy - g.viewH, g.viewW * 2, g.viewH * 2); put2(ctx, g, F, 1 - 0.07 * hush, hush); }
    if (t >= R.show) lum(ctx, '#ffffff', F.x, F.y - 40, 470 * smooth(span(t, R.show, R.show + 0.25)), 1 - smooth(span(t, R.show + 0.05, R.show + 0.55)));
  }
  // 降りてくる七つの冠
  { let c = 0; for (let i = 0; i < 7; i++) { if (n.lost.has(i)) continue; const h = R.crown + 0.34 + c++ * 0.11, u = span(t, h - 0.34, h); if (u <= 0 || u >= 1) continue; const [x, y] = topOf(n, i), yy = mix(y - 430, y, u * u); lum(ctx, GOLD, x, yy, 60, 0.7); ctx.globalCompositeOperation = 'lighter'; const G = ctx.createLinearGradient(0, yy - 150, 0, yy); G.addColorStop(0, 'rgba(255,220,130,0)'); G.addColorStop(1, 'rgba(255,240,190,0.8)'); ctx.fillStyle = G; ctx.fillRect(x - 13 * q, yy - 150, 26 * q, 150); ctx.globalCompositeOperation = 'source-over'; drawCrown(ctx, x, yy, 62 * q, 0); } }
  // 落ちた星の跡
  for (const o of D.stones) { const a = 1 - span(o.t, 0.8, 2); if (a <= 0) continue; ctx.globalAlpha = 0.7 * a; ctx.fillStyle = '#0a0304'; ctx.beginPath(); ctx.ellipse(o.x, o.y, 22 * o.big, 13 * o.big, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; lum(ctx, '#ff8a2a', o.x, o.y, 34 * o.big, 0.8 * a, 0.6); }
  drawDuelWall(g, ctx);
  for (const o of D.hit) if (o.t > 0) { const u = o.t / o.T, r = 14 + (o.r - 14) * out(u); wave(ctx, o.x, o.y, r, 13 * (1 - u) + 1.5, o.c, 1 - u); }
  for (const o of D.falls) falling(ctx, o.x0, o.y0, o.x, o.y, o.t / o.T, 9 * o.big);
  bits(M, ctx);
  const grow = 1 - 0.5 * D.mini * (1 - smooth(span(t, R.song, R.song + 0.8)));
  gem(ctx, g, p.x, p.y, grow);
  nameBand(ctx, g, fx, F.y0 + F.h * 0.5, smooth(span(t, R.roar + 0.1, R.roar + 0.4)) * (1 - span(t, R.end - 0.3, R.end)), '赤い竜');
  drawSign(M, ctx, S, D);
}
// 暗くした上に、もう一度だけ光の形を重ねる（まわりが息をひそめて、竜だけが光る）
function put2(ctx, g, F, z, a) { const w = 820 * z, h = 720 * z; ctx.globalAlpha = a; ctx.drawImage(cv, F.x - w / 2, F.y - h * 0.55, w, h); ctx.globalAlpha = 1; }
// ---------------------------------------------------------------- 奪った冠の光：戦いの始めに、天から頭へ降りる
const GIFT = 0.022;
export function stepAfter(g, e, dt) {
  const n = e.nd;
  if (!n.gift || !n.gift.length) return;
  for (const o of n.gift) { const was = o.t; o.t += dt; if (was < 0 && o.t >= 0) { const [x, y] = topOf(n, o.i), h = LAND[o.i].h; n.H[o.i].kick = 2.4; g.damage(e, e.maxHp * FORM * GIFT, { wid: null, fixed: true }); g.fx.ring(x, y, 10, 150, 0.4, h, 9); g.fx.burst(x, y, h, 22, 380, 0.6, 12); g.fx.shake(9); audio.thunder(); audio.bell(o.i); } }
  n.gift = n.gift.filter((o) => o.t < 0.5);
}
export function drawAfter(ctx, g) {
  const e = g.boss, n = e && e.nd;
  if (!n || !n.gift || !e.alive || !n.N) return;
  const A = g.duel.arena;
  for (const o of n.gift) {
    if (o.t < -0.3) continue;
    const [x, y] = topOf(n, o.i), h = LAND[o.i].h, k = o.t < 0 ? 1 + o.t / 0.3 : 1 - o.t / 0.5, y0 = A.y0 - 90, y1 = o.t < 0 ? mix(y0, y, k ** 2) : y;
    ctx.globalCompositeOperation = 'lighter';
    for (const [w, c, a] of [[34, h, 0.5], [15, h, 0.8], [6, '#ffffff', 1]]) { ctx.globalAlpha = a * (o.t < 0 ? 0.7 : k); ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w * 0.3, y0); ctx.lineTo(x + w * 0.3, y0); ctx.lineTo(x + w * (o.t < 0 ? 0.5 : k), y1); ctx.lineTo(x - w * (o.t < 0 ? 0.5 : k), y1); ctx.fill(); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    if (o.t < 0.2) drawCrown(ctx, x, y1 - 14, 54, 0, Math.min(1, k * 2));
  }
}
