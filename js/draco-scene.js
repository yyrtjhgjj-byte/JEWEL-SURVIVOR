// =====================================================================
//  赤い竜の演出。
//  変身（rise）：ゲヘナ・ドラゴンが倒れ、暗くなった天に星が灯り、合唱だけの聖歌の中で光に包まれて浮かぶ。歌詞の「habens capita septem（七つの頭）」に合わせて
//  翼と頭が 1 組ずつ現れ、「septem」の終わりで光がはじけて姿を見せる（CUT は曲の小節に合わせた時刻）。ゲームは動いているが、武器は止める（g.duel.hush）。2 回目からはタップで飛ばせる
//  決着（hurl）：自機の光が天へ昇り、槍になって降りて竜を貫く → 頭が 1 つずつ消えて冠が落ちる → 竜が火の玉になって地へ落ちる → 落とされていた星が空へ帰る。
//  ゲームを止めて流し、2 回目からは「スキップ」を出す（save.seen.dracoEnd。仕組みは nid-scene.js の play）
// =====================================================================
import { TAU, rand, pick } from './util.js';
import { audio } from './audio.js';
import { save } from './save.js';
import { softSprite, starSprite } from './render.js';
import { coinRain } from './duel.js';
import { hashRng } from './gimmick-kit.js';
import { play, gem } from './nid-scene.js';
import { HEADS } from './draco-body.js';
import { frame, place, sway, drawDraco, drawGehenna, drawHeaven, drawClouds, view, now, smooth, span, setRed, setDim, topOf, mouthOf, begin, FORM, GOLD } from './draco.js';
import { LAND, dropMoves, drawCrown } from './draco-moves.js';

const mix = (a, b, k) => a + (b - a) * k;
const lum = (ctx, c, x, y, r, a) => { if (a <= 0 || r <= 0) return; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a); ctx.drawImage(softSprite(c), x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };
// ---------------------------------------------------------------- 変身
// 曲（draco）の前奏は 168 BPM の 8 小節。1 小節に「et-ce・dra-co・ma-gnus・ru-fus・ha-bens・ca-pi-ta・sep・tem」
const BAR = 240 / 168, S0 = 1.35;
const CUT = { fall: 0.1, dark: 0.7, song: S0, float: S0 + 0.5 * BAR, wings: S0 + 4 * BAR, h1: S0 + 5 * BAR, h2: S0 + 5.375 * BAR, h3: S0 + 5.5 * BAR, h4: S0 + 6 * BAR, show: S0 + 7 * BAR, roar: S0 + 7 * BAR + 0.42, end: S0 + 8 * BAR };
const POP = [CUT.h1, CUT.h2, CUT.h3, CUT.h4, CUT.h3 + 0.12, CUT.h2 + 0.12, CUT.h1 + 0.12];
export function rise(g, e) {
  const n = e.nd;
  n.c = null; dropMoves(e); coinRain(g);
  g.projs.length = g.areas.length = g.lasers.length = 0;
  g.duel.shots = null;
  n.cut = { t: 0, done: {}, tap: false, can: !!save.seen.enemies.draco, sky: 0, x0: e.x, y0: e.y };
  g.duel.cut = g.duel.hush = true;
  setDim(true);
  audio.stopBgm();
  audio.roar(1); audio.bomb(true); g.hooks.haptic(); g.fx.shake(26);
  g.fx.ring(e.x, e.y, 16, 520, 0.8, '#ffd08a', 14); g.fx.burst(e.x, e.y, GOLD, 60, 620, 1, 16);
  const c = n.cut, tap = () => { if (g.state === 'over' || !e.nd || e.nd.cut !== c) c.off(); else if (c.can && g.state === 'play' && c.t > 0.6) c.tap = true; };
  c.off = () => window.removeEventListener('pointerdown', tap);
  window.addEventListener('pointerdown', tap);
}
export function stepRise(g, e, dt) {
  const n = e.nd, c = n.cut, p = g.player, F = frame(g), once = (k, at, fn) => { if (c.t >= at && !c.done[k]) { c.done[k] = true; if (!c.tap) fn(); } };
  c.t = c.tap ? CUT.end : c.t + dt;
  const t = c.t;
  e.invulnT = 0.3; e.asleep = true; g.ebullets.length = 0; g.duel.hush = true;
  g.duel.core = 1 - span(t, 0, 0.6);
  c.sky = smooth(span(t, CUT.dark, CUT.song + BAR));
  // 倒れる → 光に包まれて、まん中へ浮かぶ
  const up = smooth(span(t, CUT.float, CUT.wings));
  e.x = mix(c.x0, F.x, up); e.y = mix(c.y0 + 26 * smooth(span(t, 0, 0.6)), F.y - 40 * F.q, up);
  c.lit = smooth(span(t, CUT.float, CUT.wings + 0.2));
  once('thud', 0.55, () => { audio.bomb(true); g.fx.shake(14); g.fx.ring(e.x, e.y + 60, 10, 260, 0.45, '#a4968a', 8); });
  once('song', CUT.song, () => audio.playBgm('draco'));
  // 光の粒が集まる
  if (t > CUT.float && t < CUT.show && Math.random() < dt * (20 + 50 * c.lit)) { const a = rand(TAU), d = rand(220, 430); g.fx.add(e.x + Math.cos(a) * d, e.y + Math.sin(a) * d, -Math.cos(a) * d * 1.5, -Math.sin(a) * d * 1.5, 0.6, rand(6, 15), pick(['#fff6d8', '#ffd27a', '#ffffff']), 'dot'); }
  once('wings', CUT.wings, () => { audio.whoosh(); audio.taiko(1); g.fx.shake(12); g.fx.ring(F.x, F.y, 20, 560, 0.7, '#fff0c0', 12); });
  // 頭：歌詞の音に合わせて伸びる
  n.lv = t >= CUT.wings ? 4 : 3;
  for (let i = 0; i < 7; i++) { n.H[i].k = smooth(span(t, POP[i], POP[i] + 0.32)); n.H[i].crown = t >= CUT.show + 0.02 + i * 0.055 && !n.lost.has(i); }
  [CUT.h1, CUT.h2, CUT.h3, CUT.h4].forEach((at, i) => once(`h${i}`, at, () => { audio.taiko(0.8); audio.whoosh(); g.fx.shake(9 + (i === 3 ? 6 : 0)); g.fx.ring(F.x, F.y - 90 * F.q, 16, 380 + i * 40, 0.5, '#ffffff', 9); }));
  if (t >= CUT.wings) { const y0 = e.y; sway(g, e, dt); e.y = y0; }
  // 光がはじけて、姿を見せる
  once('show', CUT.show, () => { save.seen.enemies.draco = true; setRed(true); n.roar = 0; e.bar = [0, FORM]; e.barK = 0; e.title = ''; g.hooks.bossBar(e); audio.thunder(); audio.bomb(true); g.hooks.haptic(); g.fx.shake(30); for (let k = 0; k < 3; k++) g.fx.ring(F.x, F.y - 40, 20, 420 + k * 170, 0.6 + k * 0.15, ['#ffffff', '#ffd27a', '#ff5a3a'][k], 14); for (let i = 0; i < 70; i++) { const a = rand(TAU), v = rand(200, 900); g.fx.add(F.x, F.y - 40, Math.cos(a) * v, Math.sin(a) * v, rand(0.5, 1.1), rand(8, 22), pick(['#fff6d8', '#ffb03a', '#ff4a24']), 'dot', { drag: 0.95 }); } });
  for (let i = 0; i < 7; i++) if (!n.lost.has(i)) once(`c${i}`, CUT.show + 0.05 + i * 0.055, () => audio.bell(i));
  once('roar', CUT.roar, () => { n.roar = 1.5; n.beat = 1.6; audio.roar(1); audio.roar(0.6); g.hooks.haptic(); g.fx.shake(26); });
  if (t > CUT.roar && t < CUT.end - 0.2) { c.ring = (c.ring || 0) - dt; if (c.ring <= 0) { c.ring = 0.13; const [x, y] = mouthOf(n, 3); g.fx.ring(x, y, 14, 480, 0.55, '#ffb08a', 7); } g.fx.shake(5); }
  if (t > CUT.show) e.barK = smooth(span(t, CUT.show + 0.1, CUT.end - 0.1));
  if (t < CUT.end) return;
  // 戦い始め
  c.off(); save.seen.enemies.draco = true;
  const crowns = [...n.lost];
  begin(e, 4);
  setRed(true);
  e.barK = undefined; e.asleep = false; e.invulnT = 0; e.title = '';
  g.hooks.bossBar(e);
  g.duel.cut = g.duel.hush = false; g.duel.core = 0;
  if (c.tap) audio.playBgm('draco', false, true);
  Object.assign(e.nd, { stars: n.stars, hold: 0.5, cd: 0.2, clk: 0, gift: crowns.map((i, k) => ({ i, t: -0.7 - k * 0.24 })) });
  g.dropPickup('heart', p.x, p.y - 70);
}
// 光の形：竜の絵を白く塗りつぶしたもの（変身の間だけ使う 1 枚）
let cv = null;
function ghost(g, e, col, o) {
  const F = frame(g), W = 820, H = 720, s = 0.9;
  cv ||= document.createElement('canvas');
  if (cv.width !== Math.round(W * s)) { cv.width = Math.round(W * s); cv.height = Math.round(H * s); }
  const x = cv.getContext('2d'), keep = g.fx.view;
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, cv.width, cv.height);
  g.fx.view = { ...keep, z: s, ex: (W / 2 - F.x) * s, ey: (H * 0.55 - F.y) * s };
  view(g); x.setTransform(s, 0, 0, s, g.fx.view.ex, g.fx.view.ey);
  drawDraco(x, g, e, o);
  g.fx.view = keep; view(g);
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.globalAlpha = 1; x.fillStyle = col; x.fillRect(0, 0, cv.width, cv.height); x.globalCompositeOperation = 'source-over';
  return { c: cv, x: F.x - W / 2, y: F.y - H * 0.55, w: W, h: H };
}
export function drawRise(ctx, g, e) {
  const n = e.nd, c = n.cut, t = c.t, F = frame(g), T = now(g);
  const q = F.q, wing = smooth(span(t, CUT.wings, CUT.wings + 0.55));
  drawClouds(ctx, g, smooth(span(t, CUT.wings, CUT.show)));
  // 後ろの光
  const lit = c.lit * (t < CUT.show ? 1 : 1 - 0.75 * smooth(span(t, CUT.show, CUT.show + 0.9)));
  lum(ctx, '#ff8a3a', e.x, e.y, (170 + 330 * lit) * (1 + 0.04 * Math.sin(T * 9)), 0.6 * lit); lum(ctx, '#ffc46a', e.x, e.y, (90 + 190 * lit) * (1 + 0.05 * Math.sin(T * 13)), 0.6 * lit);
  // 光の筋
  if (lit > 0.05 && t < CUT.show + 0.5) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU + T * 0.35 + (i % 2) * 0.1, L = (260 + 260 * lit) * (0.75 + 0.25 * Math.sin(T * 3 + i * 2)), w = 0.03 + 0.03 * Math.sin(i * 3.1) ** 2; ctx.globalAlpha = 0.2 * lit * (t < CUT.show ? 1 : 1 - span(t, CUT.show, CUT.show + 0.5)); ctx.fillStyle = '#fff0c8'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(a - w) * L, e.y + Math.sin(a - w) * L); ctx.lineTo(e.x + Math.cos(a + w) * L, e.y + Math.sin(a + w) * L); ctx.fill(); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  if (t < CUT.wings + 0.3) {
    const al = 1 - smooth(span(t, CUT.wings - 0.5, CUT.wings + 0.2)), up = smooth(span(t, CUT.float, CUT.wings));
    if (al > 0) drawGehenna(ctx, g, e, { still: true, al, tilt: 0.16 * smooth(span(t, 0.05, 0.55)) * (1 - up), sc: 1 + 0.16 * up });
    lum(ctx, '#fff2d0', e.x, e.y - 6, (70 + 90 * up) * q, up); lum(ctx, '#ffffff', e.x, e.y - 6, 60 * q * up, up);
  }
  if (t >= CUT.wings) {
    const white = t < CUT.show ? 1 : 1 - smooth(span(t, CUT.show, CUT.show + 0.55));
    if (t >= CUT.show) { drawDraco(ctx, g, e); drawClouds(ctx, g, 1, true); }
    if (white > 0) {
      const a = white * smooth(span(t, CUT.wings - 0.05, CUT.wings + 0.4)), put = (o, k, m) => { ctx.globalAlpha = k; ctx.drawImage(o.c, o.x - m, o.y - m, o.w + m * 2, o.h + m * 2); };
      put(ghost(g, e, '#ff9a34', { wing, ws: 0.4 + 0.6 * wing, only: 'wings', noTail: t < CUT.h1 }), a * 0.92, 0);
      put(ghost(g, e, '#fffbf0', { only: 'body' }), a, 0);
      ctx.globalCompositeOperation = 'lighter'; put({ c: cv, x: F.x - 410, y: F.y - 396, w: 820, h: 720 }, a * 0.22, 9);
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    else if (cv && cv.width > 1) cv.width = cv.height = 1;
    if (t >= CUT.show) lum(ctx, '#ffffff', F.x, F.y - 40, 460 * smooth(span(t, CUT.show, CUT.show + 0.3)), 1 - smooth(span(t, CUT.show + 0.05, CUT.show + 0.6)));
  }
}
// 名前（登場の場面と同じ形）
export function overRise(ctx, g, e) {
  const t = e.nd.cut.t, k = smooth(span(t, CUT.roar, CUT.roar + 0.3)) * (1 - span(t, CUT.end - 0.3, CUT.end));
  if (k <= 0) return;
  const F = frame(g), C = g.cam || g.player, w = g.viewW, y = F.y0 + F.h * 0.5, s = 58;
  ctx.globalAlpha = k; ctx.fillStyle = 'rgba(0,0,0,0.62)'; ctx.fillRect(C.x - w / 2, y - s * 1.15, w, s * 2.3);
  ctx.fillStyle = '#ff5a46'; const lw = w * k; ctx.fillRect(C.x - lw / 2, y - s * 1.15, lw, 1.6); ctx.fillRect(C.x - lw / 2, y + s * 1.15 - 1.6, lw, 1.6);
  ctx.font = `700 ${s}px "IBM Plex Sans JP", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.fillText('赤い竜', C.x, y + 2); ctx.textBaseline = 'alphabetic'; ctx.globalAlpha = 1;
}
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

// ---------------------------------------------------------------- 決着
const K = { up: 0.15, spear: 1.25, hit: 1.5, heads: 2.15, step: 0.2, fall: 3.95, land: 5.05, stars: 5.75, end: 9 };
export function hurl(g, e) {
  const n = e.nd, A = g.duel.arena, p = g.player, F = frame(g), C = { x: F.x, y: A.y1 - Math.min(230, F.h * 0.36) }, from = { x: p.x, y: p.y }, to = { x: F.x, y: A.y1 - 70 };
  n.c = null; dropMoves(e); coinRain(g); n.lift = 0; n.gift = null;
  n.roar = 1.4; audio.roar(1); g.hooks.haptic();
  const fly = HEADS.map(() => null), up = [];
  play(g, e, 'dracoEnd', K.end, {
    step(M, dt) {
      const t = M.t, on = M.once;
      sway(g, e, dt); place(g, e);
      if (t < K.spear) { p.x = mix(from.x, to.x, smooth(span(t, 0, 0.8))); p.y = mix(from.y, to.y, smooth(span(t, 0, 0.8))); }
      on('light', K.up, () => { audio.stopBgm(); audio.evolve(); });
      on('spear', K.spear, () => { audio.whoosh(); audio.slash(); });
      on('hit', K.hit, () => { audio.thunder(); audio.bomb(true); audio.slash(); g.hooks.haptic(); M.shake(36); n.roar = 1.6; for (let i = 0; i < 60; i++) { const a = rand(TAU), v = rand(140, 900); M.P.push({ x: F.x, y: F.y - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2, t: 0, T: rand(0.5, 1.3), s: rand(10, 30), c: pick(['#ffd27a', '#fff6d8', '#ff5a3a']) }); } });
      // 頭が 1 つずつ消えて、冠が落ちる
      [3, 0, 6, 1, 5, 2, 4].forEach((i, k) => {
        on(`x${i}`, K.heads + k * K.step, () => {
          const [x, y] = topOf(n, i); M.shake(12); audio.bell(k); audio.taiko(0.7); g.hooks.haptic();
          for (let j = 0; j < 22; j++) { const a = rand(TAU), v = rand(80, 480); M.P.push({ x, y: y + 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.2, g: 120, t: 0, T: rand(0.5, 1.2), s: rand(8, 20), c: pick([LAND[i].h, '#ffffff', '#ff8a4a']) }); }
          if (!n.lost.has(i)) fly[i] = { x, y, vx: (x - F.x) * 0.9 + rand(-40, 40), vy: rand(-330, -210), a: 0, w: rand(-7, 7), t: 0, floor: C.y + rand(20, 120) };
          n.H[i].crown = false; n.H[i].gone = M.t;
        });
        if (M.skip) n.H[i].crown = false;
      });
      for (const o of fly) if (o) { o.t += dt; o.vy += 760 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.w * dt; if (o.y > o.floor && o.vy > 0) { if (o.vy > 120) audio.clink(0.7); o.y = o.floor; o.vy *= -0.34; o.vx *= 0.5; o.w *= 0.4; if (Math.abs(o.vy) < 60) { o.vy = 0; o.vx = 0; o.w = 0; } } }
      on('fall', K.fall, () => { n.roar = 1.6; audio.roar(1); audio.whoosh(); M.shake(16); });
      if (t > K.fall && t < K.land) { const k = span(t, K.fall, K.land), [x, y] = drop(k); for (let i = 0; i < 3; i++) M.P.push({ x: x + rand(-60, 60) * (1 - k * 0.5), y: y + rand(-60, 30), vx: rand(-60, 60), vy: rand(-420, -120), drag: 1.4, t: 0, T: rand(0.4, 0.9), s: rand(16, 44), c: pick(['#ff5a1f', '#ffb03a', '#ffe08a']) }); }
      on('land', K.land, () => { audio.bomb(true); audio.thunder(); audio.gnaw(); g.hooks.haptic(); M.shake(48); for (let i = 0; i < 90; i++) { const a = rand(TAU), v = rand(120, 900); M.P.push({ x: C.x, y: C.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 160, drag: 1.6, g: 420, t: 0, T: rand(0.6, 1.5), s: rand(8, 30), c: pick(['#ff5a1f', '#ffb03a', '#ffe08a', '#6a3a2a']) }); } });
      // 落とされていた星が、空へ帰る
      on('song', K.stars - 0.3, () => audio.playBgm('dracoend'));
      if (t > K.stars && up.length < 90) { const m = Math.min(90, Math.floor(span(t, K.stars, K.stars + 1.9) * 90)); while (up.length < m) { const s = n.stars[(up.length * 7) % n.stars.length]; up.push({ x: A.x0 + rand(0.02, 0.98) * F.w, y: rand(C.y - 120, A.y1 - 10), t: 0, T: rand(1.1, 1.7), s, v: rand(-30, 30) }); if (up.length % 9 === 0) audio.bell((up.length / 9) % 7); } }
      for (const o of up) { const was = o.t; o.t += dt; if (was < o.T && o.t >= o.T) { o.s.on = 1; o.s.off = 0; } }
      for (const s of n.stars) if (t < K.stars) { s.on = Math.max(0, s.on - dt * 0.8); s.off = 9; }
    },
    draw(M, ctx, S) { final(M, ctx, S, { F, C, fly, up, drop, n, e, g, A }); },
    done() {
      p.x = to.x; p.y = to.y;
      for (const s of n.stars) { s.on = 1; s.off = 0; }
      g.duel.heaven = n;
      e.floor = 0; e.invulnT = 0; e.asleep = false; e.x = C.x; e.y = C.y;
      g.damage(e, e.hp * 2 + 9, { wid: null, fixed: true });
    },
  });
  // 落ちる竜：弧を描いて、地のまんなかへ
  function drop(k) { const q = k * k; return [F.x + Math.sin(k * Math.PI) * 60, mix(F.y - 30, C.y, q)]; }
}
function look(M, ctx, S, x, y, k) {
  const g = M.g, z = g.zoom * g.dpr * (g.camK || 1) * k, ex = S.W / 2 - x * z + M.sx, ey = S.H / 2 - y * z + M.sy;
  ctx.setTransform(z, 0, 0, z, ex, ey);
  g.fx.view = { x, y, w: g.viewW / 2 / k, h: g.viewH / 2 / k, z, ex, ey };
  view(g);
}
function final(M, ctx, S, { F, C, fly, up, drop, n, e, g, A }) {
  const t = M.t, T = now(g), p = g.player, H = M.home, q = F.q, push = smooth(span(t, K.hit, K.hit + 0.7)) * (1 - smooth(span(t, K.fall, K.fall + 0.5))), low = smooth(span(t, K.fall + 0.1, K.land)) * (1 - smooth(span(t, K.stars, K.stars + 1.6)));
  look(M, ctx, S, mix(H.x, F.x, push), mix(mix(H.y, F.y + 150 * q, push), C.y - 60, low), 1 + 0.2 * push + 0.16 * low);
  const calm = smooth(span(t, K.stars, K.stars + 2));
  drawHeaven(ctx, g, n, 1);
  // 空が晴れていく：赤い雲が引いて、地平に朝の光
  if (calm > 0) { const y0 = H.y - g.viewH * 0.6, G = ctx.createLinearGradient(0, y0, 0, y0 + g.viewH * 1.2); G.addColorStop(0, `rgba(6,10,38,${0.72 * calm})`); G.addColorStop(0.5, `rgba(20,30,78,${0.62 * calm})`); G.addColorStop(0.8, `rgba(190,120,90,${0.42 * calm})`); G.addColorStop(1, `rgba(255,190,110,${0.35 * calm})`); ctx.fillStyle = G; ctx.fillRect(H.x - g.viewW, y0, g.viewW * 2, g.viewH * 1.2); ctx.globalCompositeOperation = 'lighter'; for (const s of n.stars) { if (s.on <= 0.02) continue; const w = g.viewW + 80, x = H.x - w / 2 + s.u * w, y = H.y - (g.viewH + 80) / 2 + s.v * (g.viewH + 80) * 0.62, R = s.s * 4 * s.on; ctx.globalAlpha = calm * s.on * (0.6 + 0.4 * Math.sin(T * 2 + s.ph)); ctx.drawImage(starSprite(s.c), x - R, y - R, R * 2, R * 2); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  drawClouds(ctx, g, 1 - calm);
  // 天の裂け目からの光
  const sk = smooth(span(t, K.up + 0.4, K.hit)) * (1 - smooth(span(t, K.heads + 1.2, K.fall)));
  if (sk > 0) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const w = (26 + 18 * Math.sin(T * 2 + i * 2)) * sk, x = F.x + (i - 3) * 26, G = ctx.createLinearGradient(0, A.y0 - 260, 0, F.y + 240 * q); G.addColorStop(0, `rgba(255,236,170,${0.4 * sk})`); G.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(x - w * 0.3, A.y0 - 280); ctx.lineTo(x + w * 0.3, A.y0 - 280); ctx.lineTo(x + w * 2.4 + (i - 3) * 40, F.y + 250 * q); ctx.lineTo(x - w * 2.4 + (i - 3) * 40, F.y + 250 * q); ctx.fill(); } ctx.globalCompositeOperation = 'source-over'; }
  // 竜：頭が消えていき、火の玉になって落ちる
  if (t < K.fall) {
    const sh = t > K.hit ? Math.sin(T * 50) * 3.5 : 0;
    ctx.save(); ctx.translate(sh, 0);
    for (let i = 0; i < 7; i++) if (n.H[i].gone !== undefined) n.H[i].k = Math.max(0, 1 - (t - n.H[i].gone) / 0.35);
    drawDraco(ctx, g, e); ctx.restore(); drawClouds(ctx, g, 1, true);
    if (t > K.hit) { const k = span(t, K.hit, K.fall); lum(ctx, '#ff7a2a', F.x, F.y - 10, 150 + 220 * k, 0.4 + 0.5 * k); lum(ctx, '#fff0c0', F.x, F.y - 10, 60 + 150 * k * k, 0.7 + 0.3 * Math.sin(T * 30)); }
  } else if (t < K.land) {
    const k = span(t, K.fall, K.land), [x, y] = drop(k), R = mix(210, 120, k) * q;
    lum(ctx, '#ff3a14', x, y - 60, R * 2.3, 0.9); lum(ctx, '#ff9a2a', x, y - 20, R * 1.5, 1); lum(ctx, '#fff4d0', x, y, R * 0.8, 1);
  }
  // 槍
  const sp = span(t, K.spear, K.hit), fade = 1 - span(t, K.hit, K.hit + 0.6);
  if (sp > 0 && fade > 0) { const y1 = mix(A.y0 - 700, F.y + 30 * q, sp * sp); ctx.globalCompositeOperation = 'lighter'; for (const [w, c, a] of [[46, '#ffae3a', 0.6], [22, '#ffe08a', 0.85], [8, '#ffffff', 1]]) { ctx.globalAlpha = a * fade; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(F.x, y1 + 40); ctx.lineTo(F.x + w, y1 - 40); ctx.lineTo(F.x + w * 0.34, y1 - 1300); ctx.lineTo(F.x - w * 0.34, y1 - 1300); ctx.lineTo(F.x - w, y1 - 40); ctx.fill(); } if (t > K.hit) { const k = span(t, K.hit, K.hit + 0.6); for (const [a, L] of [[0, 520], [Math.PI / 2, 620]]) { ctx.save(); ctx.translate(F.x, F.y - 10); ctx.rotate(a); ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.moveTo(-L * k, 0); ctx.lineTo(0, -16 * (1 - k)); ctx.lineTo(L * k, 0); ctx.lineTo(0, 16 * (1 - k)); ctx.fill(); ctx.restore(); } } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  // 落ちた跡
  if (t > K.land) {
    const k = smooth(span(t, K.land, K.land + 0.3)), hot = 1 - smooth(span(t, K.land + 0.3, K.stars + 1.4)), r = hashRng(30, 9, 4);
    ctx.save(); ctx.translate(C.x, C.y); ctx.scale(k, k * 0.6); ctx.lineCap = ctx.lineJoin = 'round';
    for (let i = 0; i < 15; i++) { let a = (i / 15) * TAU + r() * 0.3, d = 78; const L = [[Math.cos(a) * d, Math.sin(a) * d]]; for (let m = 0; m < 4; m++) { d += 14 + r() * 20; a += (r() - 0.5) * 0.34; L.push([Math.cos(a) * d, Math.sin(a) * d]); } for (const [w, c] of [[7, 'rgba(6,2,3,0.7)'], [4, `rgba(255,120,40,${hot})`], [2, `rgba(255,226,160,${hot})`]]) { ctx.beginPath(); L.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); } }
    const G = ctx.createRadialGradient(0, 14, 8, 0, 0, 112); G.addColorStop(0, `rgb(${Math.round(20 + 235 * hot)},${Math.round(6 + 120 * hot)},${Math.round(6 + 30 * hot)})`); G.addColorStop(0.5, `rgb(${Math.round(10 + 150 * hot)},${Math.round(3 + 30 * hot)},4)`); G.addColorStop(0.86, '#0a0304'); G.addColorStop(1, '#3a1a14'); ctx.beginPath(); for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU, d = 103 + 9 * Math.sin(i * 2.7) + 6 * Math.sin(i * 5.3); ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); } ctx.closePath(); ctx.fillStyle = G; ctx.fill(); ctx.strokeStyle = '#6a3a2a'; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore(); ctx.lineCap = 'butt'; lum(ctx, '#ff6a1c', C.x, C.y, 260, 0.8 * hot); const s = span(t, K.land, K.land + 0.9); if (s < 1) for (let i = 0; i < 3; i++) { const r = (120 + 620 * (1 - (1 - s) ** 3)) * (1 - i * 0.2); ctx.globalAlpha = 1 - s; ctx.strokeStyle = ['#ffffff', '#ffd27a', '#ff6a3a'][i]; ctx.lineWidth = 20 * (1 - s) + 2; ctx.beginPath(); ctx.ellipse(C.x, C.y, r, r * 0.6, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; }
  // 冠
  for (const o of fly) if (o) { lum(ctx, GOLD, o.x, o.y, 40, 0.4); drawCrown(ctx, o.x, o.y, 62 * q, o.a); }
  for (const o of M.P) { if (o.t < 0) continue; const k = o.t / o.T; lum(ctx, o.c, o.x, o.y, o.s, Math.min(1, (1 - k) * 2)); }
  // 空へ帰る星
  { const w = g.viewW + 80, hh = g.viewH + 80; ctx.globalCompositeOperation = 'lighter'; for (const o of up) { if (o.t >= o.T) continue; const k = smooth(o.t / o.T), x1 = H.x - w / 2 + o.s.u * w, y1 = H.y - hh / 2 + o.s.v * hh * 0.62, x = mix(o.x, x1, k) + Math.sin(k * Math.PI) * o.v, y = mix(o.y, y1, k ** 1.4), R = 15 - 5 * k; ctx.globalAlpha = 0.9; ctx.drawImage(softSprite(GOLD), x - R * 1.6, y - R * 1.6, R * 3.2, R * 3.2); ctx.drawImage(starSprite('#ffffff'), x - R, y - R, R * 2, R * 2); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  // 自機：光を天へ送る
  const beam = smooth(span(t, K.up, K.up + 0.4)) * (1 - smooth(span(t, K.spear - 0.1, K.hit)));
  if (beam > 0) { ctx.globalCompositeOperation = 'lighter'; for (const [w, c] of [[26, '#ff4a6a'], [12, '#ffd0c0'], [4, '#ffffff']]) { const G = ctx.createLinearGradient(0, p.y, 0, A.y0 - 200); G.addColorStop(0, c); G.addColorStop(1, `${c}00`); ctx.globalAlpha = 0.7 * beam; ctx.fillStyle = G; ctx.fillRect(p.x - (w * beam) / 2, A.y0 - 300, w * beam, p.y - A.y0 + 300); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; lum(ctx, '#ffd0c0', p.x, p.y, 70 * beam, 0.9); }
  gem(ctx, g, p.x, p.y, 1);
}
// 倒したあとも、晴れた星空を残す
export function goneSky(ctx, g) {
  const n = g.duel.heaven;
  if (!n) return;
  drawHeaven(ctx, g, n, 0.9);
  const C = g.cam || g.player, y0 = C.y - g.viewH * 0.6, G = ctx.createLinearGradient(0, y0, 0, y0 + g.viewH * 1.2); G.addColorStop(0, 'rgba(6,10,38,0.72)'); G.addColorStop(0.5, 'rgba(20,30,78,0.62)'); G.addColorStop(0.8, 'rgba(190,120,90,0.42)'); G.addColorStop(1, 'rgba(255,190,110,0.35)'); ctx.fillStyle = G; ctx.fillRect(C.x - g.viewW, y0, g.viewW * 2, g.viewH * 1.2);
}
