// =====================================================================
//  ファフニール（第5章 STAGE 26）：黄金の山にとぐろを巻く、翼のない大蛇。
//  囲いの中に穴が 3 つある（原典：シグルズは竜の這う道に穴を掘って隠れ、上を通った腹を突いた。毒は頭の上を飛び越した。
//  老人は「穴をいくつも掘れ。血はそこへ流し、お前は 1 つに座れ」と教えた）。
//  這ってくるとき穴の中にいれば、体は上を通り過ぎ、腹を突ける。突いた穴は血で埋まり、しばらく使えない。画面いっぱいの毒の息は、穴の中だけが安全。
//  穴の中でも、敵弾と光には当たる（居座れないように）。
//  体力 2/3 で恐怖の兜（ægishjálmr）をかぶって 8 本の光を回し、1/3 で黄金が燠のように赤く燃える（glóðrauða fé）。
//  箱を開けた数（呪い。hazards5.js）だけ、HP と攻撃力が上がる。
//  e.nd.c はいましている技、e.nd.lv は段（0〜2）。穴は g.duel.pits
// =====================================================================
import { TAU, rand, randi, pick } from './util.js';
import { audio } from './audio.js';
import { AI, warn } from './enemies.js';
import { BOSS_ART, bossPic } from './boss-art.js';
import { softSprite, starSprite, bakedArt } from './render.js';
import { inBeam, warnLine, routeArrow, hashRng } from './gimmick-kit.js';
import { rubble } from './rubble.js';
import { DRAGON, descend, coinRain, heap } from './duel.js';

// 絵の上の位置（画像の幅を 1 とした値。tools/boss/fafnir.js の fafnirSpots）
const SPOT = { mouth: [0.252, 0.376], eye: [0.33, 0.309], chest: [0.559, 0.57] };
const GOLD = '#ffd24a', VENOM = '#a8e04a', EMBER = '#ff7a2a', BLOOD = '#d8142e';
// ダメージの通り方：ふだん・這っている間・腹を突かれてのびている間・ブレイク中
const SOFT = { calm: 0.85, crawl: 1, dizzy: 1.8, down: 1 };
// 穴：r 大きさ、drain 血が引くまでの秒数。stab は腹を突いたときのダメージ（最大 HP の割合）と、ブレイクゲージ
const PIT = { r: 46, drain: 13, stab: 0.07, brk: 0.45 };
// 這う：w 体の幅、L 体の長さ、v 速さ、T 予告の秒数（段ごと）
const CRAWL = { w: 76, L: 430, v: [560, 620, 690], T: [1.5, 1.3, 1.1] };
const EITR = { T: 2.4, dur: 1.5 }, HELM = { T: 1.15, dur: [0, 3.4, 4], w: 30, spin: [0, 0.2, 0.26], len: 1100 };
export const CURSE = { hp: 0.1, dmg: 0.03 };

const at = (e, u) => { const { c, k } = BOSS_ART.fafnir, S = e.r * 4.1 * k; return [e.x + (u[0] - c[0]) * S * (e.faceTo || 1), e.y + (u[1] - c[1]) * S]; };
const mouth = (e) => at(e, SPOT.mouth);
const soft = (e, k) => { e.thick = SOFT[k]; };
const hot = (e) => (e.nd.lv === 2 ? EMBER : GOLD);
const shot = (g, e, x, y, a, v, o) => g.ebullets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 11, dmg: e.dmg * 0.5, life: 7, color: hot(e), ...o });
const spill = (g, x, y, n, v) => { for (let i = 0; i < n; i++) { const a = rand(TAU), q = rand(0.3, 1) * v; g.fx.add(x, y, Math.cos(a) * q, Math.sin(a) * q * 0.6 - v * 0.5, 1, rand(5, 11), pick(['#ffd24a', '#fff0b0', '#f2a81e']), 'conf', { g: 720, drag: 0.97 }); } };

// ---------------------------------------------------------------- 穴
// 囲いの中の割合で置く（画面の大きさが変わってもついてくる）
const PITS = [[0.22, 0.56], [0.78, 0.62], [0.47, 0.86]];
function pits(g) {
  const d = g.duel, A = d.arena;
  if (!d.pits) d.pits = PITS.map(([u, v], i) => ({ u: u + rand(-0.03, 0.03), v: v + rand(-0.02, 0.02), i, fill: 0, born: g.clock + i * 0.16 }));
  for (const q of d.pits) { q.x = A.x0 + (A.x1 - A.x0) * q.u; q.y = A.y0 + (A.y1 - A.y0) * q.v; }
  return d.pits;
}
const open = (q) => q.fill <= 0;
// 自機が入っている、使える穴
const shelter = (g) => (g.duel.pits || []).find((q) => open(q) && (g.player.x - q.x) ** 2 + (g.player.y - q.y) ** 2 < (PIT.r * 0.78) ** 2);

// ---------------------------------------------------------------- 這う道
// 点の並びをなめらかにつなぎ、ちょうど STEP px ごとに [x, y, 向き] にする（間隔がそろっていないと、胴の絵に隙間が空く）
const STEP = 6;
function route(P) {
  const Q = [], n = P.length, G = (i) => P[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < 40; j++) {
    const t = j / 40, a = G(i - 1), b = G(i), c = G(i + 1), d = G(i + 2);
    Q.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
  }
  Q.push(P[n - 1]);
  const out = [Q[0]];
  let left = STEP;
  for (let i = 1; i < Q.length; i++) {
    let [x, y] = Q[i - 1];
    for (;;) {
      const dx = Q[i][0] - x, dy = Q[i][1] - y, L = Math.hypot(dx, dy);
      if (L < left) { left -= L; break; }
      x += (dx / L) * left; y += (dy / L) * left;
      out.push([x, y]);
      left = STEP;
    }
  }
  return out.map((q, i) => { const a = out[Math.max(0, i - 2)], b = out[Math.min(out.length - 1, i + 2)]; return [q[0], q[1], Math.atan2(b[1] - a[1], b[0] - a[0])]; });
}
// 道の上の d 進んだ所：[x, y, 向き]
const on = (R, d) => { const f = Math.max(0, Math.min(R.length - 1, d / STEP)), i = Math.min(R.length - 2, Math.floor(f)), k = f - i, a = R[i], b = R[i + 1]; let q = b[2] - a[2]; if (q > Math.PI) q -= TAU; if (q < -Math.PI) q += TAU; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + q * k]; };
// ねぐらから穴の上をひと回りして戻る。開いている穴を全部通る（埋まった穴の所は、よけて外を回る）
function path(g, e, flip) {
  const A = g.duel.arena, m = CRAWL.w * 0.62, fit = ([x, y]) => [Math.max(A.x0 + m, Math.min(A.x1 - m, x)), Math.max(A.y0 + m, Math.min(A.y1 - m, y))], x = e.x, y = e.y;
  const [L, R, B] = pits(g).map((q) => (open(q) ? [q.x, q.y] : [q.x + (q.i === 2 ? 0 : q.i ? 60 : -60), q.y + (q.i === 2 ? 90 : 0)]));
  // 左の穴 → 下の穴を横切る → 右の穴（flip なら逆回り）
  const P = [[x - 78, y + 74], L, [(L[0] + A.x0) / 2 + 20, (L[1] + B[1]) / 2 + 20], [B[0] - 112, B[1] - 6], B, [B[0] + 112, B[1] - 6], [(R[0] + A.x1) / 2 - 20, (R[1] + B[1]) / 2 + 10], R, [x + 96, y + 84]].map(fit);
  if (flip) P.reverse();
  return route([[x, y + 10], ...P, [x, y + 6]]);
}

// 技。c は { k, t 経った秒数, i 何回目, … }。終わったら true を返す
const CAST = {
  // 腕輪：扇や輪に投げ、弧を描いて持ち主へ戻ってくる（「その環はお前の死となる」）
  rings(g, e, c) {
    if (c.i >= c.n) return true;
    if (c.t < c.i * 0.72) return false;
    const [x, y] = at(e, SPOT.chest), lv = e.nd.lv, m = [9, 11, 13][lv], a0 = Math.atan2(g.player.y - y, g.player.x - x), s = c.i % 2 ? 1 : -1, V = [430, 480, 520][lv];
    for (let i = 0; i < m; i++) { const a = a0 + ((i + (c.i % 2) * 0.5) / m) * TAU; g.ebullets.push({ x, y, vx: Math.cos(a) * V, vy: Math.sin(a) * V, r: 13, dmg: e.dmg * 0.55, life: 6, color: hot(e), baug: { a, V, s, t: 0 } }); }
    g.fx.ring(x, y, 12, 120, 0.3, hot(e), 6);
    c.i++;
    audio.whoosh(); audio.clink(0.4 + c.i * 0.2);
    return false;
  },
  // 金貨を吐く：自機をねらう扇
  coins(g, e, c) {
    if (c.i >= c.n) return true;
    if (c.t < c.i * 0.42) return false;
    const [x, y] = mouth(e), a = Math.atan2(g.player.y - y, g.player.x - x), m = [5, 6, 7][e.nd.lv];
    for (let i = 0; i < m; i++) shot(g, e, x, y, a + (i - (m - 1) / 2) * 0.19, 225 + c.i * 16, { r: 9 });
    c.i++;
    audio.coinDrop();
    return false;
  },
  // 黄金の雨：円の予告 → 金の塊が落ちて、あとに本物のコインが残る。1 つは必ず自機の足元
  rain(g, e, c) {
    if (c.i >= c.n) return true;
    if (c.t < c.i * 0.62) return false;
    c.i++;
    const A = g.duel.arena, p = g.player, lv = e.nd.lv, col = hot(e);
    audio.whoosh();
    for (let i = 0; i < 5 + lv; i++) {
      const x = i ? rand(A.x0 + 50, A.x1 - 50) : p.x, y = i ? rand(A.y0 + 90, A.y1 - 50) : p.y, R = 60;
      const w = { x, y, t: 0 };
      (g.duel.fall || (g.duel.fall = [])).push(w);
      warn(g, x, y, R, 1, col, () => {
        w.done = true;
        g.fx.ring(x, y, 8, R, 0.3, col, 8);
        spill(g, x, y, 14, 330);
        g.fx.shake(3);
        audio.coinDrop();
        if (Math.hypot(p.x - x, p.y - y) < R + p.r * 0.5) g.hurtPlayer(e.dmg * 0.8, { src: 'fafnir' });
        // 欲しくなる場所に、少しだけ残る
        for (let k = 0; k < 3; k++) g.dropPickup('coin', x + rand(-26, 26), y + rand(-20, 20), randi(2, 4));
        // 燠になった黄金は、火の粉を散らす
        if (lv === 2) for (let k = 0; k < 5; k++) shot(g, e, x, y, (k / 5) * TAU + rand(0.6), 150, { r: 9 });
      }, e);
    }
    return false;
  },
  // 這う：道筋の矢印 → ねぐらから出て、穴の上を通り、ひと回りして戻る。穴の中なら無傷で、腹を突ける
  crawl(g, e, c, dt) {
    const n = e.nd, lv = n.lv, p = g.player, T = CRAWL.T[lv] * (c.i ? 0.8 : 1);
    if (!c.R) { c.R = path(g, e, c.flip); c.len = (c.R.length - 1) * STEP; c.d = 0; c.stab = false; audio.warning(); }
    if (c.u === undefined) c.u = 0;
    c.u += dt;
    if (c.u < T) { if (Math.random() < dt * 30) g.fx.shake(2.4); return false; }
    if (!c.go) {
      c.go = true; n.out = true;
      e.air = e.asleep = true; n.z = 1;
      soft(e, 'crawl');
      audio.roar(0.8); audio.bomb(true);
      g.fx.shake(14);
      spill(g, e.x, e.y + 40, 34, 420);
    }
    // 突かれたあとは、痛みでねぐらへ逃げ帰る
    c.d += CRAWL.v[lv] * (c.stab ? 1.75 : 1) * dt;
    const h = on(c.R, c.d);
    e.x = h[0]; e.y = h[1];
    g.fx.shake(2.6);
    c.rum = (c.rum || 0) - dt;
    if (c.rum <= 0) { c.rum = 0.2; audio.bomb(false); }
    for (let i = 0; i < 2; i++) { const q = on(c.R, c.d - rand(0, CRAWL.L)); g.fx.add(q[0] + rand(-34, 34), q[1] + rand(-20, 34), rand(-70, 70), rand(-120, -20), 0.6, rand(8, 18), pick(['#6a5a48', '#8a7660', '#ffd24a']), 'dot'); }
    // 自機のいちばん近い胴
    let near = 1e9;
    for (let d = Math.max(0, c.d - CRAWL.L * 0.9); d <= Math.min(c.len, c.d + 30); d += 18) { const q = on(c.R, d), k = (q[0] - p.x) ** 2 + (q[1] - p.y) ** 2; if (k < near) near = k; }
    near = Math.sqrt(near);
    const S = shelter(g);
    if (S) {
      if (!c.stab && near < 30) stab(g, e, c, S);
    } else if (!c.stab && near < CRAWL.w * 0.46 + p.r) g.hurtPlayer(e.dmg * 1.15, { src: 'fafnir' });
    if (c.d < c.len + CRAWL.L * 0.8) return false;
    // ねぐらへ戻って、とぐろを巻く
    e.x = n.hx; e.y = n.hy;
    n.out = false;
    e.air = e.asleep = false; n.z = 0;
    g.fx.shake(9);
    spill(g, e.x, e.y + 40, 26, 360);
    audio.bomb(false);
    if (c.stab) { n.dizzy = 2.6; soft(e, 'dizzy'); return true; }
    soft(e, 'calm');
    if (++c.i >= (c.n || 1)) return true;
    c.R = null; c.go = false; c.u = 0; c.flip = !c.flip;
    return false;
  },
  // 毒の息（eitr）：囲いの中いっぱいに吹く。穴の中だけは、頭の上を通り過ぎる
  eitr(g, e, c, dt) {
    const p = g.player;
    if (!c.in) { c.in = true; if (!pits(g).some(open)) return true; audio.warning(); audio.roar(0.5); }
    if (c.t < EITR.T) { const [x, y] = mouth(e); if (Math.random() < dt * 60) { const a = rand(TAU), d = rand(60, 150); g.fx.add(x + Math.cos(a) * d, y + Math.sin(a) * d, -Math.cos(a) * d * 2.2, -Math.sin(a) * d * 2.2, 0.42, rand(8, 18), pick([VENOM, '#e2ff9a', '#5a8a1c']), 'dot'); } return false; }
    if (!c.on) { c.on = true; audio.roar(1); audio.whoosh(); g.fx.shake(16); g.fx.screenFlash(0.3, VENOM); }
    const A = g.duel.arena, [mx, my] = mouth(e), k = (c.t - EITR.T) / EITR.dur;
    for (let i = 0; i < 9; i++) { const x = rand(A.x0, A.x1), y = rand(A.y0, A.y1), a = Math.atan2(y - my, x - mx), v = rand(300, 620); g.fx.add(x, y, Math.cos(a) * v, Math.sin(a) * v, rand(0.3, 0.55), rand(20, 46), pick(['#6a9a20', VENOM, '#3a5a10', '#d8ff8a']), 'dot', { drag: 0.98 }); }
    g.fx.shake(3);
    c.snd = (c.snd || 0) - dt;
    if (c.snd <= 0) { c.snd = 0.24; audio.whoosh(); }
    c.hit = Math.max(0, (c.hit || 0) - dt);
    if (k < 0.86 && !c.hit && !shelter(g)) { c.hit = 0.6; g.hurtPlayer(e.dmg * 1.1, { src: 'fafnir' }); }
    return k >= 1;
  },
  // 恐怖の兜（ægishjálmr）：8 本の腕の光が、体のまわりをゆっくり回る。腕の間を歩いてついて行く
  helm(g, e, c, dt) {
    const p = g.player, lv = e.nd.lv, D = HELM.dur[lv] || 3;
    if (c.a === undefined) { c.a = Math.atan2(p.y - e.y, p.x - e.x) + Math.PI / 8 + rand(-0.1, 0.1); c.w = (Math.random() < 0.5 ? -1 : 1) * (HELM.spin[lv] || 0.2); audio.warning(); }
    [c.x, c.y] = at(e, SPOT.eye);
    if (c.t < HELM.T) return false;
    if (!c.on) { c.on = true; audio.roar(0.9); g.fx.shake(10); }
    const u = c.t - HELM.T;
    c.a += c.w * dt * Math.min(1, u / 0.5);
    c.fire = Math.min(1, u / 0.2) * Math.min(1, (D - u) / 0.3);
    g.fx.shake(1.6);
    c.hit = Math.max(0, (c.hit || 0) - dt);
    if (!c.hit && c.fire > 0.6) for (let i = 0; i < 8; i++) if (inBeam(p.x, p.y, c.x, c.y, c.a + (i / 8) * TAU, HELM.len, HELM.w * 0.8, p.r * 0.5)) { c.hit = 0.6; g.hurtPlayer(e.dmg * 1.15, { src: 'fafnir' }); break; }
    return u >= D;
  },
};
// 穴の中から、上を通る腹を突く
function stab(g, e, c, S) {
  c.stab = true;
  S.fill = 1;
  const p = g.player;
  g.fx.screenFlash(0.25, '#ff5a6a');
  g.fx.shake(22);
  g.fx.ring(S.x, S.y, 10, 210, 0.5, BLOOD, 12);
  g.fx.ring(S.x, S.y, 6, 120, 0.3, '#ffffff', 7);
  for (let i = 0; i < 54; i++) { const a = -Math.PI / 2 + rand(-1.1, 1.1), v = rand(140, 640); g.fx.add(S.x + rand(-16, 16), S.y, Math.cos(a) * v, Math.sin(a) * v, rand(0.6, 1.1), rand(6, 15), pick(['#ff4a5a', BLOOD, '#8a0618']), 'dot', { g: 880, drag: 0.98 }); }
  g.fx.text(p.x, S.y + 92, '腹を突いた', { size: 26, color: '#ffe39a', stroke: 'rgba(60,0,8,0.9)', life: 1.3, vy: -8, crit: true, pri: true });
  audio.bossBreak(); audio.roar(1);
  g.hooks.haptic();
  p.iT = Math.max(p.iT, 1.2);
  // のびるのは、ねぐらへ戻ってから。ゲージがたまれば、その場でブレイクする
  e.breakG = Math.min(0.99, (e.breakG || 0) + PIT.brk);
  g.damage(e, e.maxHp * PIT.stab, { wid: null, fixed: true });
}
// 技の順番（段ごと）：[次の技までの秒数, 技, 指定]。also は同時に走らせる技（e.nd.s）
const PLAN = [
  [[0.7, 'rings', { n: 2 }], [0.9, 'crawl'], [0.6, 'rain', { n: 2 }], [0.6, 'coins', { n: 3 }], [0.9, 'eitr'], [0.6, 'rings', { n: 3 }], [0.9, 'crawl', { flip: true }], [0.6, 'coins', { n: 4 }], [0.7, 'rain', { n: 2 }]],
  [[0.7, 'helm'], [0.8, 'crawl', { flip: true }], [0.5, 'rings', { n: 3 }], [0.5, 'rain', { n: 3 }], [0.8, 'eitr'], [0.4, 'coins', { n: 4 }], [0.8, 'crawl', { n: 2 }], [0.6, 'helm'], [0.5, 'rings', { n: 3 }]],
  [[0.5, 'crawl', { n: 2 }], [0.5, 'helm', { also: 'coins', an: 5 }], [0.7, 'eitr'], [0.4, 'rain', { n: 4 }], [0.5, 'rings', { n: 4 }], [0.6, 'crawl', { flip: true }], [0.4, 'helm', { also: 'rain', an: 3 }], [0.5, 'rings', { n: 3 }], [0.7, 'eitr']],
];

AI.fafnir = (g, e, dt, dist, mv) => {
  const n = e.nd, A = g.duel && g.duel.arena;
  mv.spd = 0;
  if (!n || !A || n.mode === 'cine') return;
  if (n.mode === 'air') { if (descend(g, e, dt, GOLD)) begin(e, 0); return; }
  // 呪い：箱を開けた数だけ攻撃力も上がる（HP は出したときに掛けてある）
  if (e.curse === undefined) { const s = g.hazards.s; e.curse = (!g.rush && s && s.curse) || 0; e.dmg *= 1 + CURSE.dmg * e.curse; }
  if (n.hx === undefined) { n.hx = e.x; n.hy = e.y; }
  for (const q of pits(g)) if (q.fill > 0) q.fill = Math.max(0, q.fill - dt / PIT.drain);
  // 投げた腕輪：外へ行くほど遅くなり、弧を描いて戻る。戻ってきたら、とぐろの中へ消える
  for (const b of g.ebullets) if (b.baug) { const q = b.baug; q.t += dt; q.a += q.s * 0.42 * dt; const v = q.V - 340 * q.t; if (v > 0) { b.vx = Math.cos(q.a) * v; b.vy = Math.sin(q.a) * v; } else { const a = Math.atan2(n.hy - b.y, n.hx - b.x), w = Math.min(420, -v * 1.3 + 40); b.vx = Math.cos(a) * w; b.vy = Math.sin(a) * w; if (Math.hypot(b.x - n.hx, b.y - n.hy) < e.r) b.life = 0; } }
  if (g.duel.fall) g.duel.fall = g.duel.fall.filter((w) => { w.t += dt; return !w.done && w.t < 1.2; });
  const c = n.c;
  if (!n.out) { const q = Math.min(1, dt * 12); e.x += (n.hx - e.x) * q; e.y += (n.hy - e.y) * q; }
  n.hold = Math.max(0, (n.hold || 0) - dt);
  if (n.hold > 0) return;
  if (n.dizzy > 0) { n.dizzy -= dt; if (n.dizzy <= 0) soft(e, 'calm'); return; }
  if (n.s) { n.s.t += dt; if (CAST[n.s.k](g, e, n.s, dt)) n.s = null; }
  if (c) { c.t += dt; if (CAST[c.k](g, e, c, dt)) n.c = null; return; }
  n.cd -= dt;
  if (n.cd > 0) return;
  const plan = PLAN[n.lv], [cd, k, o] = plan[n.i++ % plan.length];
  n.cd = cd;
  n.c = { k, t: 0, i: 0, ...o };
  if (n.c.also) n.s = { k: n.c.also, t: -0.6, i: 0, n: n.c.an };
};
function begin(e, lv) {
  Object.assign(e.nd, { lv, i: 0, c: null, s: null, hold: 0, dizzy: 0, out: false, z: 0, tipT: 7 });
  e.sprFrame = lv;
  // 首が左へ向いた絵。大きな山ごと裏返ると軽く見えるので、向きは変えない
  e.holdFace = true; e.faceTo = e.face = 1;
  soft(e, 'calm');
}
// ブレイク：していた技をやめて倒れる。這っている途中なら、ねぐらへ引き戻す
function stop(e) {
  const n = e.nd;
  if (n.out) { n.out = false; e.air = e.asleep = false; n.z = 0; e.x = n.hx; e.y = n.hy; }
  n.c = n.s = null; n.dizzy = 0;
  soft(e, e.breakT > 0 ? 'down' : 'calm');
}
// 体力の節目：弾は全部コインになる。2/3 で恐怖の兜をかぶり、1/3 で黄金が燃える
function fall(g, e, lv) {
  const n = e.nd, col = lv === 1 ? GOLD : EMBER;
  stop(e);
  soft(e, 'calm');
  Object.assign(n, { lv, i: 0, hold: 1.9, cd: 0.2, don: g.clock });
  e.sprFrame = lv;
  coinRain(g);
  const [x, y] = at(e, SPOT.eye);
  g.fx.screenFlash(0.4, col);
  g.fx.ring(x, y, 16, 460, 0.8, col, 13);
  g.fx.ring(x, y, 10, 230, 0.45, '#ffffff', 7);
  spill(g, e.x, e.y + 40, 60, 560);
  if (lv === 2) for (let i = 0; i < 46; i++) g.fx.add(e.x + rand(-90, 90), e.y + rand(-20, 80), rand(-60, 60), rand(-420, -120), rand(0.6, 1.2), rand(12, 28), pick(['#ff5a1f', '#ff8a3d', '#ffd23d']), 'dot');
  g.fx.shake(22);
  g.hooks.haptic();
  audio.bomb(true);
}

// ---------------------------------------------------------------- 描く
// 腕輪の弾（game.js の敵弾の番で描く）：切れ目のある金の環が回る
export function drawBaugar(ctx, g) {
  const e = g.boss, lv = e && e.nd ? e.nd.lv : 0, col = lv === 2 ? EMBER : GOLD;
  const s = bakedArt(`baug${lv === 2 ? 1 : 0}`, 22, g.zoom * g.dpr * (g.camK || 1), (x) => {
    x.lineCap = 'round';
    const C = lv === 2 ? ['#5a0a02', '#e8501a', '#ffd24a'] : ['#5a3204', '#e8a01c', '#fff6c8'];
    for (const [w, q] of [[13, '#000'], [10.4, '#fff'], [7.4, C[0]], [5.6, C[1]], [1.8, C[2]]]) { x.lineWidth = w; x.strokeStyle = q; x.beginPath(); x.arc(0, w < 2 ? -1 : 0, 11, 0.42, TAU - 0.42); x.stroke(); }
    for (const q of [0.42, TAU - 0.42]) { x.beginPath(); x.arc(Math.cos(q) * 11, Math.sin(q) * 11, 4, 0, TAU); x.fillStyle = C[2]; x.fill(); x.lineWidth = 1.4; x.strokeStyle = C[0]; x.stroke(); }
  }), glow = softSprite(col);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.5;
  for (const b of g.ebullets) if (b.baug) ctx.drawImage(glow, b.x - 24, b.y - 24, 48, 48);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  for (const b of g.ebullets) if (b.baug) { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.baug.t * 9 * b.baug.s + b.baug.a); ctx.drawImage(s, -s.half, -s.half, s.half * 2, s.half * 2); ctx.restore(); }
}
const pitArt = (z) => bakedArt('fafpit', 74, z, (x) => {
  const r = hashRng(5, 9, 2), R = PIT.r;
  // 掘り返した土の縁 → 暗い口 → 手前の壁
  for (let i = 0; i < 54; i++) { const a = (i / 54) * TAU, d = R + 4 + r() * 11, s = 5 + r() * 6; x.fillStyle = ['#4a3a30', '#5e4a3c', '#7a6450', '#342820'][i % 4]; x.beginPath(); x.ellipse(Math.cos(a) * d, Math.sin(a) * d * 0.86, s, s * 0.76, a, 0, TAU); x.fill(); }
  const e = (k, y = 0) => { x.beginPath(); x.ellipse(0, y, R * k, R * k * 0.86, 0, 0, TAU); };
  e(1.02); x.fillStyle = '#1c130e'; x.fill(); x.lineWidth = 2.5; x.strokeStyle = '#0a0604'; x.stroke();
  x.save(); e(1); x.clip();
  const g = x.createLinearGradient(0, -R, 0, R); g.addColorStop(0, '#120b08'); g.addColorStop(0.55, '#080504'); g.addColorStop(1, '#2c1f18'); x.fillStyle = g; x.fillRect(-R, -R, R * 2, R * 2);
  x.strokeStyle = 'rgba(150,120,92,0.4)'; x.lineWidth = 1.3; for (let i = 0; i < 15; i++) { const a = 0.25 + (i / 14) * 2.64; x.beginPath(); x.moveTo(Math.cos(a) * R, Math.sin(a) * R * 0.86); x.lineTo(Math.cos(a) * R * 0.8, Math.sin(a) * R * 0.86 - 9); x.stroke(); }
  x.restore();
  // 縁のヒース
  for (let i = 0; i < 20; i++) { const a = r() * TAU, cx = Math.cos(a) * (R + 13), cy = Math.sin(a) * (R + 13) * 0.86; for (let j = 0; j < 4; j++) { x.fillStyle = ['#7a3f86', '#b05ab8', '#e79be6', '#3a4a24'][j]; x.beginPath(); x.arc(cx + (r() - 0.5) * 9, cy - r() * 9, 1.6 + r() * 1.3, 0, TAU); x.fill(); } }
});
// 床：穴。突いた穴は血がたまり、引くまで使えない
function under(ctx, g) {
  if (!g.duel.pits) return;
  const z = g.zoom * g.dpr, c = pitArt(z), T = g.clock;
  for (const q of g.duel.pits) {
    const k = Math.max(0, Math.min(1, (T - q.born) / 0.3)), H = c.half * (0.6 + 0.4 * k);
    if (k <= 0) continue;
    ctx.globalAlpha = k;
    ctx.drawImage(c, q.x - H, q.y - H, H * 2, H * 2);
    if (q.fill > 0) {
      const u = Math.min(1, q.fill * 1.25), R = PIT.r * (0.55 + 0.42 * u);
      ctx.globalAlpha = 0.95;
      const G = ctx.createRadialGradient(q.x - 10, q.y - 10, 2, q.x, q.y, R); G.addColorStop(0, '#ff3a4a'); G.addColorStop(0.5, '#a80a1e'); G.addColorStop(1, '#4a0410');
      ctx.fillStyle = G; ctx.beginPath(); ctx.ellipse(q.x, q.y + 2, R, R * 0.84, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,190,190,0.55)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(q.x - R * 0.2, q.y - R * 0.24, R * 0.4, R * 0.16, -0.3, 3.4, 5.6); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
// 予告：毒の息（穴だけを残して塗る）・這う道筋・兜の印。攻撃の上・敵の下
function warnDraw(ctx, e, w, g) {
  const n = e.nd, A = g.duel.arena, T = g.clock;
  // 落ちてくる黄金
  for (const q of g.duel.fall || []) { const k = Math.min(1, q.t), s = heap(g.zoom * g.dpr, 1), L = s.half * (0.8 + 0.2 * k), y = q.y - (1 - k * k) * 520; ctx.globalAlpha = Math.min(1, k * 2.4); ctx.drawImage(s, q.x - L, y - L, L * 2, L * 2); ctx.globalAlpha = 1; }
  if (e.breakT > 0) return;
  for (const c of [n.c, n.s]) {
    if (!c || c.t < 0) continue;
    if (c.k === 'crawl' && c.R) {
      if (!c.go) routeArrow(ctx, c.R.filter((_, i) => i % 3 === 0 || i === c.R.length - 1), Math.min(1, (c.u || 0) / (CRAWL.T[n.lv] * 0.6)), 1, c.u || 0.01, CRAWL.w, hot(e), '#1a0a04');
    }
    if (c.k === 'eitr' && c.in) {
      const pre = c.t < EITR.T, k = pre ? c.t / EITR.T : 1, out = pre ? 1 : Math.max(0, 1 - (c.t - EITR.T) / EITR.dur);
      ctx.beginPath(); ctx.rect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
      for (const q of g.duel.pits) if (open(q)) { ctx.moveTo(q.x + PIT.r, q.y); ctx.ellipse(q.x, q.y, PIT.r, PIT.r * 0.86, 0, 0, TAU, true); }
      ctx.fillStyle = `rgba(0,0,0,${0.24 * out})`; ctx.fill('evenodd');
      ctx.fillStyle = pre ? `rgba(168,224,74,${0.1 + 0.2 * k + 0.05 * Math.sin(T * 14)})` : `rgba(150,214,60,${0.42 * out})`; ctx.fill('evenodd');
      if (pre) for (const q of g.duel.pits) if (open(q)) { ctx.beginPath(); ctx.ellipse(q.x, q.y, PIT.r + 5 + 5 * Math.sin(T * 9), (PIT.r + 5 + 5 * Math.sin(T * 9)) * 0.86, 0, 0, TAU); warnLine(ctx, '#ffffff', 1, w * 0.8); ctx.globalAlpha = 1; }
    }
    if (c.k === 'helm' && c.a !== undefined) stave(ctx, g, e, c, w);
  }
}
// ægishjálmr：8 本の腕と、腕に交わる短い棒・先の三つまた。予告では細い線、光っている間は太い帯
function stave(ctx, g, e, c, w) {
  const col = hot(e), pre = c.t < HELM.T, k = Math.min(1, c.t / HELM.T);
  ctx.save();
  ctx.translate(c.x, c.y);
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate(c.a + (i / 8) * TAU);
    if (pre) {
      ctx.globalAlpha = 0.28; ctx.fillStyle = '#000'; ctx.fillRect(0, -HELM.w / 2, HELM.len, HELM.w);
      ctx.globalAlpha = 0.25 + 0.3 * k; ctx.fillStyle = col; ctx.fillRect(0, (-HELM.w / 2) * k, HELM.len, HELM.w * k);
      ctx.beginPath(); ctx.moveTo(0, -HELM.w / 2); ctx.lineTo(HELM.len, -HELM.w / 2); ctx.moveTo(0, HELM.w / 2); ctx.lineTo(HELM.len, HELM.w / 2); warnLine(ctx, col, 1, w * 0.6);
    } else {
      ctx.globalCompositeOperation = 'lighter';
      const f = c.fire * (0.86 + 0.14 * Math.sin(g.clock * 40 + i));
      for (const [q, a, s] of [[HELM.w * 1.5, 0.22, col], [HELM.w, 0.5, col], [HELM.w * 0.36, 0.95, '#fffbe0']]) { ctx.globalAlpha = a * f; ctx.fillStyle = s; ctx.fillRect(0, -q / 2, HELM.len, q); }
      ctx.globalCompositeOperation = 'source-over';
    }
    // 印：棒と三つまた
    ctx.beginPath();
    for (const d of [92, 116, 140]) { ctx.moveTo(d, -20); ctx.lineTo(d, 20); }
    ctx.moveTo(172, -26); ctx.quadraticCurveTo(168, 0, 158, 0); ctx.quadraticCurveTo(168, 0, 172, 26);
    ctx.lineCap = 'round';
    warnLine(ctx, pre ? col : '#fffbe0', pre ? k : c.fire, w * 0.8);
    ctx.globalAlpha = 1;
    ctx.restore();
  }
  ctx.restore();
}
// 這っている体：道に沿って、胴の絵を細切りで貼る。ねぐらの山から出て、山へ戻る
// 体は道の左右へくねる（波は道に付いているので、頭が通った所を胴と尾がなぞる）。当たりと腹突きは道のほうで見る
const WAVE = { a: 11, l: 25 };
const sway = (R, d) => { const [x, y, a] = on(R, d), w = Math.sin(d / WAVE.l) * WAVE.a, t = Math.atan((Math.cos(d / WAVE.l) * WAVE.a) / WAVE.l); return [x - Math.sin(a) * w, y + Math.cos(a) * w, a + t]; };
const PIC = 640, BODY = { half: 104 / PIC, period: 512 }, SL = 7;
function serpent(ctx, g, e, c) {
  const R = c.R, lv = e.nd.lv, body = bossPic('fafnircrawl', lv === 2 ? 4 : 3), head = bossPic('fafnircrawl', lv), half = CRAWL.w / 2;
  // 太さ：首で少し細く、尾へ向かって細くなる。u は頭からの割合
  const wide = (u) => (u < 0.22 ? 0.8 + 0.2 * (u / 0.22) : u < 0.55 ? 1 : Math.max(0.1, 1 - ((u - 0.55) / 0.45) ** 1.25 * 0.9));
  const seen = (d) => d >= 0 && d <= c.len;
  // 影
  ctx.beginPath();
  let pen = false;
  for (let d = Math.max(0, c.d - CRAWL.L); d <= Math.min(c.len, c.d + 40); d += 14) { const q = sway(R, d); if (pen) ctx.lineTo(q[0] + 8, q[1] + 18); else ctx.moveTo(q[0] + 8, q[1] + 18); pen = true; }
  ctx.strokeStyle = 'rgba(0,0,0,0.38)'; ctx.lineWidth = CRAWL.w * 0.92; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke();
  for (let d = c.d - CRAWL.L; d < c.d - 52; d += SL) {
    if (!seen(d)) continue;
    const u = (c.d - d) / CRAWL.L, h = half * wide(u), [x, y, a] = sway(R, d);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    if (body) { const k = h / (BODY.half * PIC), sx = ((d / (half / (BODY.half * PIC))) % BODY.period + BODY.period) % BODY.period, sw = SL / (half / (BODY.half * PIC)) + 3; ctx.drawImage(body, Math.min(sx, BODY.period - sw), 0, sw, PIC, -SL / 2 - 0.8, (-PIC / 2) * k, SL + 1.8, PIC * k); } else { ctx.fillStyle = '#2a2632'; ctx.fillRect(-SL / 2, -h, SL + 1, h * 2); }
    ctx.restore();
  }
  // 尾の先のとげ
  { const d = c.d - CRAWL.L + 4; if (seen(d)) { const [x, y, a] = sway(R, d); ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI); ctx.fillStyle = '#8f8794'; ctx.strokeStyle = '#08070a'; ctx.lineWidth = 2; for (const q of [-0.6, 0, 0.6]) { ctx.beginPath(); ctx.moveTo(-4, -5); ctx.lineTo(Math.cos(q) * 26, Math.sin(q) * 26); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill(); ctx.stroke(); } ctx.restore(); } }
  // 首（頭の絵の後ろの方）は道に沿って細切りで、頭はひとつの塊で貼る
  if (head && c.d < c.len + 40) {
    const K = 0.385, X0 = 0.545 * PIC, CUT = 0.44 * PIC, W = 12, face = () => ctx.drawImage(head, CUT, 0, PIC - CUT, PIC, CUT - X0, -0.5 * PIC, PIC - CUT, PIC);
    for (let q = 0; q < CUT; q += W) { const d = c.d + (q + W / 2 - X0) * K; if (!seen(d)) continue; const [x, y, a] = sway(R, d); ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(K, K); ctx.drawImage(head, q, 0, W + 4, PIC, -W / 2 - 1, -0.5 * PIC, W + 4, PIC); ctx.restore(); }
    const [x, y, a] = sway(R, c.d); ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.sin(c.d * 0.03) * 0.05); ctx.scale(K, K); face(); if (e.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.4; face(); } ctx.restore();
  }
}
// 弾む矢印と短い字（穴の上）
function sign(ctx, g, x, y, text, col) {
  const b = y - 58 - Math.abs(Math.sin(g.clock * 6)) * 8;
  ctx.beginPath(); ctx.moveTo(x, b + 20); ctx.lineTo(x - 13, b + 2); ctx.lineTo(x, b + 7); ctx.lineTo(x + 13, b + 2); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.stroke(); ctx.fillStyle = col; ctx.fill();
  ctx.font = '700 21px "IBM Plex Sans JP", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeText(text, x, b - 6); ctx.fillText(text, x, b - 6);
}
// 自機より上：這う体・穴の手前の縁・合図
function over(ctx, g, e) {
  const n = e.nd, S = g.duel.pits && shelter(g), p = g.player, T = g.clock;
  if (n.mode === 'cine' || n.mode === 'air') return;
  const c = n.c;
  // 穴に入っている：暗がりに沈み、手前の縁が足元を隠す
  if (S) {
    ctx.fillStyle = 'rgba(6,3,2,0.42)'; ctx.beginPath(); ctx.ellipse(S.x, S.y, PIT.r * 0.98, PIT.r * 0.84, 0, 0, TAU); ctx.fill();
    ctx.lineWidth = 9; ctx.strokeStyle = '#5e4a3c'; ctx.beginPath(); ctx.ellipse(S.x, S.y + 3, PIT.r * 1.02, PIT.r * 0.88, 0, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#8a7258'; ctx.beginPath(); ctx.ellipse(S.x, S.y, PIT.r * 1.0, PIT.r * 0.86, 0, 0.3, Math.PI - 0.3); ctx.stroke();
  }
  if (c && c.k === 'crawl' && c.go && c.R) serpent(ctx, g, e, c);
  // ねぐらに残った黄金の山（体は、この下から出て、この下へ戻る）
  if (n.out) { const z = g.zoom * g.dpr; for (const [dx, dy, k, v] of [[-46, 44, 2.1, 0], [48, 46, 2.1, 1], [0, 24, 2.6, 2], [-18, 62, 2.2, 1], [26, 66, 2, 0]]) { const s = heap(z, v), L = s.half * k; ctx.drawImage(s, n.hx + dx - L, n.hy + dy - L, L * 2, L * 2); } }
  if (e.breakT > 0) return;
  // 合図：毒の息の前は、開いている穴へ。這ってくる前は、初めのうちだけ穴の使い道を出す
  if (c && c.k === 'eitr' && c.in && c.t < EITR.T && !S) for (const q of g.duel.pits) if (open(q)) sign(ctx, g, q.x, q.y, '穴へ', '#e2ff9a');
  if (c && c.k === 'crawl' && c.R && !c.go && !S && (n.told || 0) < 3) for (const q of g.duel.pits) if (open(q)) sign(ctx, g, q.x, q.y, '腹を突ける', GOLD);
  if (c && c.k === 'crawl' && c.go && !c.said) { c.said = true; n.told = (n.told || 0) + 1; }
  // のびている間の星
  if (n.dizzy > 0) { const [hx, hy] = at(e, SPOT.eye); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const a = T * 5 + (i / 3) * TAU; ctx.drawImage(starSprite('#ffe39a'), hx + Math.cos(a) * 36 - 14, hy - 26 + Math.sin(a) * 10 - 14, 28, 28); } ctx.globalCompositeOperation = 'source-over'; }
  // 兜をかぶった瞬間：八本腕の印が、頭の上に浮かぶ
  const u = n.don === undefined ? 9 : T - n.don;
  if (u < 1.5) { const [x, y] = at(e, SPOT.eye), k = Math.min(1, u / 0.35), al = 1 - Math.max(0, (u - 0.8) / 0.7); ctx.save(); ctx.translate(x, y); ctx.scale(0.6 + 0.5 * k, 0.6 + 0.5 * k); ctx.rotate(u * 0.5); ctx.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, ax = Math.cos(a), ay = Math.sin(a), q = (d, s) => [ax * d - ay * s, ay * d + ax * s]; ctx.moveTo(...q(14, 0)); ctx.lineTo(...q(118, 0)); for (const d of [52, 68, 84]) { ctx.moveTo(...q(d, -13)); ctx.lineTo(...q(d, 13)); } ctx.moveTo(...q(122, -18)); ctx.quadraticCurveTo(...q(118, 0), ...q(106, 0)); ctx.quadraticCurveTo(...q(118, 0), ...q(122, 18)); } ctx.lineCap = 'round'; warnLine(ctx, hot(e), al, 1.2); ctx.restore(); ctx.globalAlpha = 1; }
}
DRAGON.fafnir = {
  glow: GOLD, floor: ['150,80,150', '60,20,60'], wall: ['#c8741a', '#ffd24a', '#fff0b0'],
  mouth, decor: (z, v) => rubble('heath', z, v, 1), begin, fall, stop, under, over, warn: warnDraw,
  // 倒すと、抱えていた黄金が噴き出す
  die(g, e) { const n = e.nd; spill(g, n.hx, n.hy + 30, 90, 760); g.fx.ring(n.hx, n.hy, 20, 520, 0.9, GOLD, 14); if (n.out) { e.x = n.hx; e.y = n.hy; } },
  avoid(g, side, v) {
    const e = g.boss, n = e.nd, p = g.player, c = n.c, P = (g.duel.pits || []).filter(open);
    const go = P.length && c && ((c.k === 'eitr' && c.t < EITR.T + EITR.dur) || (c.k === 'crawl' && !c.stab));
    if (go) { const q = P.reduce((a, b) => (Math.hypot(b.x - p.x, b.y - p.y) < Math.hypot(a.x - p.x, a.y - p.y) ? b : a)), d = Math.hypot(q.x - p.x, q.y - p.y); v[0] = d < 10 ? 0 : ((q.x - p.x) / d) * 0.8; v[1] = d < 10 ? 0 : ((q.y - p.y) / d) * 0.8; return; }
    for (const h of [c, n.s]) if (h && h.k === 'helm' && h.a !== undefined) { const a = Math.atan2(p.y - h.y, p.x - h.x), s = TAU / 8, b = h.a + Math.round((a - h.a) / s) * s; side(h.x, h.y, b, HELM.w / 2 + 44); }
  },
};
