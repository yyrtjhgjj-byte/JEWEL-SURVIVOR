// =====================================================================
//  ズメイ（第5章 STAGE 24）：とぐろを巻いたまま動かない、三つ首の竜。氷（絵の左）・雷（右）・炎（真ん中）の首が、違う弾を撃つ。
//  体力が 2/3・1/3 を切るたびに氷・雷の首が落ち（盤面の弾はコインになる）、残った首ほど激しくなる。
//  e.nd.q はいま撃っている技の並び（同時に走る）、e.nd.lv は落ちた首の数
// =====================================================================
import { TAU, rand, randi, pick } from './util.js';
import { audio } from './audio.js';
import { AI, warn } from './enemies.js';
import { BOSS_ART } from './boss-art.js';
import { enemySprite, softSprite, starSprite } from './render.js';
import { inBeam, drawBeamWarn } from './gimmick-kit.js';
import { rubble } from './rubble.js';
import { DRAGON } from './duel.js';

const HEAD = {
  // u：口の位置（画像の幅を 1 とした位置。tools/boss/zmey.js の zmeyMouths）、c：弾の色、cut：落ちる首の絵の中心と大きさ
  ice: { u: [0.087, 0.421], c: '#7fe4ff', hot: '#6fdcff', f: 0, cut: [0.21, 0.38] },
  bolt: { u: [0.873, 0.453], c: '#ffe95a', hot: '#ffe95a', f: 1, cut: [0.77, 0.41] },
  fire: { u: [0.393, 0.281], c: '#ff8a3d', hot: '#ff7a2a' },
};
const SIDE = ['ice', 'bolt'];
// 画像の上の点 → 盤面の座標（絵は裏返さない）
const at = (e, u) => { const { c, k } = BOSS_ART.zmey, S = e.r * 4.1 * k; return [e.x + (u[0] - c[0]) * S, e.y + (u[1] - c[1]) * S]; };
const mouth = (e, id) => at(e, HEAD[id].u);
const shot = (g, e, id, x, y, a, v, o) => g.ebullets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 11, dmg: e.dmg * 0.55, life: 7, color: HEAD[id].c, ...o });
const aim = (g, x, y) => Math.atan2(g.player.y - y, g.player.x - x);

// 技。c は { k, h 撃つ首, t 経った秒数（溜めの間は負）, … }。終わったら true を返す
const CAST = {
  // 炎：自機をねらう扇。n 段、少しずつ向きを合わせ直す
  fan(g, e, c) {
    if (c.i >= c.n) return true;
    if (c.t < c.i * 0.3) return false;
    const [x, y] = mouth(e, 'fire'), a = aim(g, x, y), m = c.m || 5;
    for (let i = 0; i < m; i++) shot(g, e, 'fire', x, y, a + (i - (m - 1) / 2) * 0.2, 225 + c.i * 18);
    c.i++;
    audio.whoosh();
    return false;
  },
  // 炎：回りながら広がる渦。arm 本、w は回る速さ（負で逆回り）
  spiral(g, e, c, dt) {
    if (c.t > c.dur) return true;
    c.f = (c.f || 0) - dt;
    while (c.f <= 0) {
      c.f += 0.105;
      const [x, y] = mouth(e, 'fire');
      for (let i = 0; i < c.arm; i++) shot(g, e, 'fire', x, y, c.a + (i / c.arm) * TAU, 160);
      c.a += c.w;
    }
    return false;
  },
  // 氷：自機のまわりに弾を置いて、順番に自機へ飛ばす。置くまで（stop の間）は当たらない（game.js の updateBullets）
  hang(g, e, c) {
    const [x, y] = mouth(e, 'ice'), p = g.player, A = g.duel.arena, n = 12, o = rand(TAU);
    for (let i = 0; i < n; i++) {
      const q = o + (i / n) * TAU, R = i % 2 ? 175 : 235, tx = Math.max(A.x0 + 16, Math.min(A.x1 - 16, p.x + Math.cos(q) * R)), ty = Math.max(A.y0 + 16, Math.min(A.y1 - 16, p.y + Math.sin(q) * R));
      g.ebullets.push({ x, y, vx: (tx - x) / 0.55, vy: (ty - y) / 0.55, r: 12, dmg: e.dmg * 0.55, life: 7, color: HEAD.ice.c, stop: 0.55, wait: 1.2 + i * 0.13, go: 330 });
    }
    audio.warning();
    return true;
  },
  // 氷：上から下へ流れる壁。すき間は毎回ずれる
  wall(g, e, c) {
    if (c.i >= 3) return true;
    if (c.t < c.i * 0.95) return false;
    const A = g.duel.arena, step = 40, n = Math.floor((A.x1 - A.x0) / step), hole = c.hole = Math.max(1, Math.min(n - 5, (c.hole ?? randi(1, n - 5)) + (c.i ? pick([-4, -3, 3, 4]) : 0)));
    for (let i = 0; i <= n; i++) if (i < hole || i > hole + 3) shot(g, e, 'ice', A.x0 + 6 + i * step, A.y0 + 6, Math.PI / 2, 150, { r: 12, life: 9 });
    c.i++;
    audio.whoosh();
    return false;
  },
  // 雷：囲いを貫く線の予告 → 落ちる。1 本は必ず自機を通る。two なら、交わる向きにもう 1 組
  lanes(g, e, c, dt) {
    const p = g.player, A = g.duel.arena, len = Math.hypot(A.x1 - A.x0, A.y1 - A.y0) * 1.3;
    const set = (a) => [-1, 0, 1].forEach((k) => { const ax = Math.cos(a), ay = Math.sin(a), cx = p.x - ay * k * 150, cy = p.y + ax * k * 150; c.L.push({ x: cx - ax * len / 2, y: cy - ay * len / 2, a, len, w: 50, t: 0, T: 0.95, color: HEAD.bolt.hot }); });
    if (!c.L) { c.L = []; c.a = rand(TAU); set(c.a); audio.warning(); }
    if (c.two && !c.second && c.t > 0.6) { c.second = true; set(c.a + Math.PI / 2 + rand(-0.3, 0.3)); audio.warning(); }
    for (const L of c.L) {
      L.t += dt;
      if (L.done || L.t < L.T) continue;
      L.done = true;
      const ax = Math.cos(L.a), ay = Math.sin(L.a), n = 5;
      for (let i = 0; i < n; i++) { const d0 = (i / n) * len, d1 = ((i + 1) / n) * len; g.fx.bolt(L.x + ax * d0, L.y + ay * d0, L.x + ax * d1, L.y + ay * d1, '#ffe95a', 0.3, 9); }
      g.fx.shake(6);
      audio.thunder();
      if (inBeam(p.x, p.y, L.x, L.y, L.a, L.len, L.w, p.r * 0.6)) g.hurtPlayer(e.dmg * 0.95, { src: 'zmey' });
    }
    return c.L.every((L) => L.done) && (!c.two || c.second);
  },
  // 雷：自機の足元を追って、n 回続けて落ちる。1 つ落ちてから次の印を出す（詰めると、よけた先でもう一度踏む。ユーザーの指定）
  chase(g, e, c) {
    if (c.i >= c.n) return true;
    if (c.t < c.i * 0.85) return false;
    c.i++;
    const x = g.player.x, y = g.player.y, R = 58;
    warn(g, x, y, R, 0.8, HEAD.bolt.hot, () => {
      g.fx.bolt(x + rand(-60, 60), y - 420, x, y, '#ffe95a', 0.28, 9);
      g.fx.ring(x, y, 8, R, 0.3, '#fff3a0', 7);
      g.fx.burst(x, y, '#ffe95a', 10, 220, 0.4, 9);
      g.fx.shake(3);
      if (Math.hypot(g.player.x - x, g.player.y - y) < R + g.player.r * 0.5) g.hurtPlayer(e.dmg * 0.85, { src: 'zmey' });
      for (let i = 0; i < 4; i++) shot(g, e, 'bolt', x, y, (i / 4) * TAU + Math.PI / 4, 190, { r: 9 });
    }, e);
    return false;
  },
  // 残っている首が、いっせいに輪を撃つ（首ごとに速さが違うので、模様がずれていく）
  chorus(g, e, c) {
    if (c.i >= c.n) return true;
    if (c.t < c.i * 0.62) return false;
    for (const id of ['ice', 'bolt', 'fire'].slice(e.nd.lv)) { const [x, y] = mouth(e, id), m = id === 'fire' ? 16 : 13, v = { ice: 125, bolt: 235, fire: 175 }[id]; for (let i = 0; i < m; i++) shot(g, e, id, x, y, ((i + (c.i % 2) * 0.5) / m) * TAU, v, id === 'bolt' ? { r: 9 } : null); }
    c.i++;
    g.fx.shake(4);
    audio.roar(0.35);
    return false;
  },
  // 最後の首：炎の帯を、横から下へなぎ払う（自機のいない側から始める）
  sweep(g, e, c, dt) {
    const [x, y] = mouth(e, 'fire');
    if (!c.L) {
      const right = g.player.x < x;
      c.muz = { x, y, alive: true };
      c.L = { owner: c.muz, a: right ? -0.12 : Math.PI + 0.12, va: right ? 0.56 : -0.56, len: 1100, w: 40, tele: 1.05, dur: 4, dmg: e.dmg, color: '#ff7a2a' };
      g.lasers.push(c.L);
      audio.warning();
    }
    const L = c.L;
    if (L.tele > 0) return false;
    if (!c.lit) { c.lit = true; audio.roar(0.9); }
    for (let i = 0; i < 4; i++) { const d = rand(30, L.len * 0.8), v = rand(300, 700); g.fx.add(x + Math.cos(L.a) * d, y + Math.sin(L.a) * d, Math.cos(L.a) * v + rand(-60, 60), Math.sin(L.a) * v + rand(-60, 60), 0.4, rand(18, 40), pick(['#ff5a1f', '#ff8a3d', '#ffd23d']), 'dot'); }
    g.fx.shake(2.5);
    c.r = (c.r ?? 0.5) - dt;
    if (c.r <= 0) { c.r = 1.15; for (let i = 0; i < 14; i++) shot(g, e, 'fire', x, y, (i / 14) * TAU + c.t, 120); }
    return L.dur <= 0;
  },
  // 最後の首：火の雨。1 つは必ず自機の足元
  rain(g, e, c) {
    if (c.i >= c.n) return true;
    if (c.t < c.i * 0.5) return false;
    c.i++;
    const A = g.duel.arena, p = g.player;
    audio.whoosh();
    for (let i = 0; i < 6; i++) {
      const x = i ? rand(A.x0 + 50, A.x1 - 50) : p.x, y = i ? rand(A.y0 + 50, A.y1 - 50) : p.y, R = 62;
      warn(g, x, y, R, 0.95, HEAD.fire.hot, () => {
        g.fx.ring(x, y, 8, R, 0.3, '#ffb84a', 8);
        for (let q = 0; q < 12; q++) g.fx.add(x + rand(-R, R) * 0.6, y + rand(-R, R) * 0.6, rand(-40, 40), rand(-220, -60), 0.5, rand(16, 32), pick(['#ff5a1f', '#ff8a3d', '#ffd23d']), 'dot');
        if (Math.hypot(p.x - x, p.y - y) < R + p.r * 0.5) g.hurtPlayer(e.dmg * 0.8, { src: 'zmey' });
      }, e);
    }
    return false;
  },
};
// 技の順番（落ちた首の数ごと）：[次の技までの秒数, 技…]。h は撃つ首（溜めの光る所）
const PLAN = [
  [[1.9, ['hang', 'ice']], [1.7, ['fan', 'fire', { n: 3 }]], [1.9, ['lanes', 'bolt']], [2.6, ['chorus', 'fire', { n: 3 }]],
    [2.4, ['wall', 'ice']], [1.9, ['chase', 'bolt', { n: 3 }]], [2.6, ['spiral', 'fire', { arm: 3, w: 0.23, dur: 2 }]], [2.4, ['hang', 'ice'], ['lanes', 'bolt']]],
  [[2.5, ['spiral', 'fire', { arm: 3, w: 0.21, dur: 2.2 }], ['chase', 'bolt', { n: 3 }]], [2.2, ['lanes', 'bolt', { two: true }]], [1.7, ['fan', 'fire', { n: 4, m: 7 }]], [2.7, ['chorus', 'fire', { n: 4 }]],
    [2.3, ['lanes', 'bolt'], ['fan', 'fire', { n: 3 }]], [2.4, ['chase', 'bolt', { n: 4 }]]],
  [[5.4, ['sweep', 'fire']], [2.7, ['spiral', 'fire', { arm: 4, w: 0.19, dur: 2.4 }]], [2.0, ['rain', 'fire', { n: 3 }]], [2.7, ['spiral', 'fire', { arm: 4, w: -0.19, dur: 2.4 }]], [1.9, ['fan', 'fire', { n: 5, m: 7 }]], [2.6, ['chorus', 'fire', { n: 4 }], ['rain', 'fire', { n: 2 }]]],
];
// 溜め：撃つ首の口が光ってから撃つ
const WIND = 0.5;

AI.zmey = (g, e, dt, dist, mv) => {
  const n = e.nd, A = g.duel && g.duel.arena;
  mv.spd = 0;
  if (!n || !A || n.mode === 'cine') return;
  // BOSS モードの 2 体目から：空から降りてくる
  if (n.mode === 'air') {
    n.t += dt;
    n.z = Math.max(0, 1 - Math.max(0, n.t - 0.7) / 0.55);
    e.air = e.asleep = true; e.invulnT = 0.2;
    e.x = n.x; e.y = n.y;
    if (n.z > 0) return;
    e.air = e.asleep = false; e.invulnT = 0;
    g.fx.shake(15); g.fx.ring(e.x, e.y + 30, 20, 240, 0.45, '#8affd0', 10); audio.bomb(true);
    e.nd = { mode: 'roam', t: 0, cd: 1.2, x: e.x, y: e.y };
    begin(e, 0);
    return;
  }
  n.t += dt;
  if (n.hx === undefined) { n.hx = e.x; n.hy = e.y; }
  const k = Math.min(1, dt * 12);
  e.x += (n.hx - e.x) * k; e.y += (n.hy - e.y) * k;
  n.hold = Math.max(0, (n.hold || 0) - dt);
  // 首が落ちたひるみの間は撃たない
  if (n.hold > 0) return;
  n.q = n.q.filter((c) => { c.t += dt; return c.t < 0 || !CAST[c.k](g, e, c, dt); });
  n.cd -= dt;
  if (n.cd > 0) return;
  const plan = PLAN[n.lv], [cd, ...list] = plan[n.i++ % plan.length];
  n.cd = cd;
  for (const [id, h, o] of list) n.q.push({ k: id, h, t: -WIND, i: 0, a: rand(TAU), ...o });
};
function begin(e, lv) {
  const n = e.nd;
  n.q = []; n.lv = lv; n.i = 0; n.hold = 0; n.off = [];
  e.sprFrame = lv;
  // 三つの首が左右に分かれているので、自機の側へ裏返さない
  e.holdFace = true; e.faceTo = e.face = 1;
}
const stop = (e) => { const n = e.nd; for (const c of n.q || []) if (c.L && c.muz) c.L.dur = c.L.tele = 0; n.q = []; };
// 首が落ちる：弾は全部コインになり、切れた首が飛んで落ちる
function fall(g, e, lv) {
  const n = e.nd, H = HEAD[SIDE[lv - 1]], [x, y] = at(e, H.cut), s = H.f ? 1 : -1;
  stop(e);
  n.lv = lv; n.i = 0; n.hold = 1.7; n.cd = 0.2;
  e.sprFrame = lv;
  n.off.push({ f: H.f, x, y, vx: s * 110, vy: -330, a: 0, va: s * 2.6, t: 0 });
  g.ebullets.forEach((b, i) => { if (i < 90) g.fx.burst(b.x, b.y, '#ffd24a', 2, 90, 0.35, 7); if (i < 60) g.dropPickup('coin', b.x, b.y, randi(2, 5)); });
  // 落ちたままだと敵弾と紛らわしいので、コインはすぐ自機へ集める
  for (const k of g.pickups) if (k.kind === 'coin') k.vac = true;
  g.ebullets.length = g.warns.length = 0;
  g.fx.shock(x, y, H.hot, g.viewR * 0.75);
  g.fx.ring(x, y, 12, 300, 0.55, H.hot, 12);
  g.fx.ring(x, y, 8, 170, 0.35, '#ffffff', 7);
  g.fx.burst(x, y, H.hot, 46, 560, 0.9, 15);
  g.fx.shake(24);
  g.hooks.haptic();
  audio.bomb(true);
}
function over(ctx, g, e) {
  const n = e.nd;
  if (!n.q) return;
  // 撃つ前の口の光
  if (!(e.breakT > 0)) for (const c of n.q) if (c.t < 0) {
    const [x, y] = mouth(e, c.h), k = 1 + c.t / WIND, R = 16 + 46 * k;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.35 + 0.6 * k;
    ctx.drawImage(softSprite(HEAD[c.h].hot), x - R, y - R, R * 2, R * 2);
    const q = R * 0.8 * (0.8 + 0.2 * Math.sin(g.clock * 40));
    ctx.drawImage(starSprite('#ffffff'), x - q, y - q, q * 2, q * 2);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  // 落ちていく首
  const dt = Math.min(0.05, Math.max(0, g.clock - (n.ck ?? g.clock)));
  n.ck = g.clock;
  for (const o of n.off) {
    o.t += dt; o.vy += 900 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.va * dt;
    const spr = enemySprite('zmeyhead', e.r, o.f), b = spr.box;
    ctx.save();
    ctx.translate(o.x, o.y);
    ctx.rotate(o.a);
    ctx.globalAlpha = Math.max(0, Math.min(1, (1.25 - o.t) / 0.4));
    ctx.drawImage(spr, b[0], b[1], b[2], b[3]);
    ctx.restore();
  }
  n.off = n.off.filter((o) => o.t < 1.25);
}
DRAGON.zmey = {
  glow: '#4fe0b0', floor: ['58,70,190', '20,24,90'], wall: ['#5a4bff', '#b8c0ff', '#dfe4ff'],
  mouth: (e) => mouth(e, 'fire'), decor: (z, v) => rubble('river', z, v, 1), begin, fall, stop, over,
  warn(ctx, e, w) { if (!(e.breakT > 0)) for (const c of e.nd.q || []) if (c.k === 'lanes' && c.L) for (const L of c.L) if (!L.done) drawBeamWarn(ctx, L, w); },
  avoid(g, side) {
    for (const c of g.boss.nd.q || []) {
      if (c.k === 'lanes' && c.L) for (const L of c.L) if (!L.done) side(L.x, L.y, L.a, L.w / 2 + 34);
      if (c.k === 'sweep' && c.L) side(c.L.owner.x, c.L.owner.y, c.L.a + Math.sign(c.L.va) * 0.2, 110);
    }
  },
};
