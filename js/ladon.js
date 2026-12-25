// =====================================================================
//  ラードーン（第5章 STAGE 27）：黄金の林檎の木に巻きつく、百の頭の大蛇。囲いの真ん中から動かないので、まわりを回って戦う。
//  首が伸びて噛みつき、しばらく伸びきったまま戻れない。その間の頭が弱点（HP を本体と共有する的 ladonhead）。
//  声（弾）は 4 種類。「百の頭を持ち、ありとあらゆる声を使った」（アポロドーロス）。中身は、同じ百の頭を持つ父テューポーンの声
//  （『神統記』829〜835 行：雄牛・獅子・子犬・シューという音）から。
//  「眠りに負けず、目を閉じない」（ヒュギーヌス）ので、2 段目から光る目が自機を追う。見つかると噛みつかれる。
//  3 段目は夜になり、星をつなぐ線が走る（女神が星にした「りゅう座」。形は本物の星の位置から）。倒すと、星座になって空へ昇る。
//  技は e.nd.c（いましている技）と e.nd.s（同時に走らせる技）、伸びている首は e.nd.N、段は e.nd.lv（0〜2）
// =====================================================================
import { TAU, rand, pick } from './util.js';
import { audio } from './audio.js';
import { AI } from './enemies.js';
import { BOSS_ART, bossPic } from './boss-art.js';
import { softSprite, starSprite } from './render.js';
import { inBeam, warnLine } from './gimmick-kit.js';
import { rubble } from './rubble.js';
import { DRAGON, descend, coinRain, turn } from './duel.js';

// 絵の上の位置（画像の幅を 1 とした値。tools/boss/ladon.js の ladonSpots）
const SPOT = { mouth: [0.435, 0.379] };
const GOLD = '#ffc84a', FLAME = '#ff7a3a', STAR = '#a8c8ff';
// ダメージの通り方：木に巻きついた体・伸びきった頭
const SOFT = { body: 0.88, head: 1.7 };
// 噛みつき：w 首の幅、L 届く長さ、T 予告の秒数（段ごと）、hit 当たる秒数、stay 伸びきっている秒数、back 戻る秒数
const BITE = { w: 50, L: 520, T: [0.95, 0.85, 0.75], out: 0.13, hit: 0.24, stay: 1.25, back: 0.4 };
// 的 HEADS 個。使っていないものは、弾が当たらないよう遠くへ置く
const HEADS = 4, AWAY = 5000;
// 目の光：half 半分の角度、w 追いかける速さ（1 秒の角度。段ごと）、see 見つかるまでの秒数、dur 続く秒数
const GAZE = { half: 0.27, w: [0, 0.66, 0.78], see: 0.55, dur: 7 };
// りゅう座：尾から頭へ λ κ α ι θ η ζ χ ε δ ξ γ β ν ξ（赤経・赤緯から。縦長の囲いに合わせて回してある）
const DRACO = [[1, 1], [0.66, 0.8], [-0.03, 0.62], [-0.59, 0.24], [-0.66, -0.01], [-0.47, -0.17], [-0.16, -0.41], [0.42, -0.61], [0.59, -1], [0.3, -0.97], [-0.63, -0.82], [-0.97, -0.96], [-1, -0.73], [-0.8, -0.7], [-0.63, -0.82]];
const LINE = { show: 1.0, wait: 0.55, step: 0.05, on: 0.3, w: 24 };

const at = (e, u) => { const { c, k } = BOSS_ART.ladon, S = e.r * 4.1 * k; return [e.x + (u[0] - c[0]) * S, e.y + (u[1] - c[1]) * S]; };
const mouth = (e) => at(e, SPOT.mouth);
const hub = (e) => [e.x, e.y + 18];
const hue = (e) => (e.nd.lv === 2 ? STAR : e.nd.lv ? FLAME : GOLD);
const shot = (g, e, x, y, a, v, o) => g.ebullets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 10, dmg: e.dmg * 0.5, life: 8, color: hue(e), ...o });
// 声の輪（どの声が鳴いたかを、色で見せる）
const cry = (g, e, col, k = 1) => { const [x, y] = mouth(e); g.fx.ring(x, y, 14, 190 * k, 0.45, col, 7); g.fx.ring(x, y, 8, 110 * k, 0.3, '#ffffff', 4); };
const VOICE = { lion: '#ffb03a', bull: '#ff5a4a', pups: '#7ad8ff', hiss: '#c8f05a' };

// ---------------------------------------------------------------- 首
// 向き a へ首を 1 本伸ばす。T：予告の秒数（省くと段の値）
function neck(g, e, a, T, len = BITE.L) {
  const [x, y] = hub(e), A = g.duel.arena, ax = Math.cos(a), ay = Math.sin(a), m = 26;
  const tx = ax > 0 ? (A.x1 - m - x) / ax : ax < 0 ? (A.x0 + m - x) / ax : 1e9, ty = ay > 0 ? (A.y1 - m - y) / ay : ay < 0 ? (A.y0 + m - y) / ay : 1e9;
  e.nd.N.push({ a, len: Math.max(110, Math.min(len, tx, ty)), t: 0, T: T ?? BITE.T[e.nd.lv], s: rand(TAU), hit: false });
}
// 伸びている長さ（0〜1）
// 道中の番人（hazards5.js）は、秒数を q.B に持つ
export const reach = (q) => { const t = q.t - q.T, B = q.B || BITE; if (t < 0) return 0; if (t < B.out) return (t / B.out) ** 0.6; if (t < B.out + B.stay) return 1; return Math.max(0, 1 - (t - B.out - B.stay) / B.back); };
const stuck = (q) => { const B = q.B || BITE; return q.t > q.T + B.out && q.t < q.T + B.out + B.stay; };
const tip = (e, q, k = 1) => { const [x, y] = hub(e); return [x + Math.cos(q.a) * q.len * k, y + Math.sin(q.a) * q.len * k]; };
function stepNecks(g, e, dt) {
  const n = e.nd, p = g.player, [x, y] = hub(e);
  let snap = 0;
  for (const q of n.N) {
    const was = q.t;
    q.t += dt;
    if (was < q.T && q.t >= q.T) {
      snap++;
      for (let i = 0; i < 6; i++) g.fx.add(x + Math.cos(q.a) * 60, y + Math.sin(q.a) * 60, Math.cos(q.a) * rand(200, 620) + rand(-60, 60), Math.sin(q.a) * rand(200, 620) + rand(-60, 60), 0.4, rand(6, 14), hue(e), 'dot');
    }
    const u = q.t - q.T;
    if (u >= 0 && u < BITE.hit && !q.hit && inBeam(p.x, p.y, x, y, q.a, q.len * reach(q) + 24, BITE.w * 0.78, p.r * 0.5)) { q.hit = true; g.hurtPlayer(e.dmg, { src: 'ladon' }); }
    if (was < q.T + BITE.out && u >= BITE.out) { const [tx, ty] = tip(e, q); g.fx.ring(tx, ty, 6, 54, 0.25, '#fff0c8', 5); g.fx.burst(tx, ty, hue(e), 6, 170, 0.4, 8); }
  }
  if (snap) { audio.whoosh(); audio.clink(0.9); g.fx.shake(3 + Math.min(5, snap)); }
  n.N = n.N.filter((q) => q.t < q.T + BITE.out + BITE.stay + BITE.back);
  // 的を、伸びきった頭へ。多いときは自機に近いものから
  const S = n.N.filter(stuck).map((q) => tip(e, q)).sort((a, b) => Math.hypot(a[0] - p.x, a[1] - p.y) - Math.hypot(b[0] - p.x, b[1] - p.y));
  n.heads.forEach((h, i) => { const q = S[i]; h.asleep = !q; h.x = q ? q[0] : e.x; h.y = q ? q[1] : e.y - AWAY; });
}
AI.ladonhead = (g, e, dt, dist, mv) => { mv.spd = 0; e.vx = e.vy = 0; if (!e.shareTo || !e.shareTo.alive) e.alive = false; };
const grow = (g, e) => { const t = g.spawnEnemy('ladonhead', e.x, e.y); Object.assign(t, { shareTo: e, shareMul: SOFT.head, weak: true, hp: 1e12, maxHp: 1e12, dmg: 0, air: true, asleep: true }); return t; };

// ---------------------------------------------------------------- 星
// りゅう座を囲いに合わせて置く。左右と上下はそのつど変える
function stars(g) {
  const A = g.duel.arena, cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2, w = (A.x1 - A.x0) * 0.43, h = (A.y1 - A.y0) * 0.44, fx = Math.random() < 0.5 ? -1 : 1, fy = Math.random() < 0.5 ? -1 : 1;
  return DRACO.map(([u, v]) => [cx + u * w * fx, cy + v * h * fy]);
}
const seg = (P, i) => { const [a, b] = [P[i], P[i + 1]], dx = b[0] - a[0], dy = b[1] - a[1]; return { x: a[0], y: a[1], a: Math.atan2(dy, dx), len: Math.hypot(dx, dy) }; };

// 技。c は { k, t 経った秒数, i 何回目, … }。終わったら true を返す
const CAST = {
  // 噛みつき：aim 自機とその左右・clock 時計の針のように順に・cross 八方へ、そのあと間へ
  bite(g, e, c) {
    const kind = c.kind || 'aim', p = g.player, [x, y] = hub(e), to = Math.atan2(p.y - y, p.x - x), lv = e.nd.lv;
    if (kind === 'clock') {
      if (c.a === undefined) { c.w = Math.random() < 0.5 ? 1 : -1; c.a = to + c.w * 0.9; c.m = [11, 14, 18][lv]; audio.warning(); }
      while (c.i < c.m && c.t > c.i * 0.13) neck(g, e, c.a + (c.w * c.i++ * TAU) / 12, 0.8);
      return c.i >= c.m;
    }
    if (c.i >= (c.n || 1)) return true;
    if (c.t < c.i * (kind === 'cross' ? 0.95 : 1.05)) return false;
    if (!c.i) audio.warning();
    if (kind === 'cross') { const m = [6, 8, 8][lv]; if (c.a === undefined) c.a = rand(TAU); for (let i = 0; i < m; i++) neck(g, e, c.a + ((i + (c.i % 2) * 0.5) / m) * TAU); } else for (let i = 0, m = lv ? 5 : 3; i < m; i++) neck(g, e, to + (i - (m - 1) / 2) * 0.4);
    c.i++;
    return false;
  },
  // シューという音：木から渦を巻いて広がる毒の弾
  hiss(g, e, c) {
    const lv = e.nd.lv, m = [3, 4, 5][lv], [x, y] = hub(e);
    if (c.a === undefined) { c.a = rand(TAU); c.w = Math.random() < 0.5 ? 1 : -1; cry(g, e, VOICE.hiss); audio.whoosh(); }
    while (c.i < 26 && c.t > c.i * 0.125) { const a = c.a + c.w * c.i * 0.15; for (let j = 0; j < m; j++) { const q = a + (j / m) * TAU; shot(g, e, x + Math.cos(q) * 46, y + Math.sin(q) * 46, q, 185, { color: VOICE.hiss, r: 9 }); } if (c.i++ % 4 === 0) audio.clink(0.2); }
    return c.i >= 26;
  },
  // 獅子の声：すき間のある輪が、続けて広がる
  lion(g, e, c) {
    if (c.i >= (c.n || 2)) return true;
    if (c.t < c.i * 0.95) return false;
    const [x, y] = hub(e), p = g.player, m = 40, half = [0.36, 0.33, 0.3][e.nd.lv];
    // すき間は、自機の近くと、その反対側。続けて来る輪では少しずつずれる
    if (c.a === undefined) c.a = Math.atan2(p.y - y, p.x - x) + rand(-0.3, 0.3);
    else c.a += (Math.random() < 0.5 ? -1 : 1) * rand(0.45, 0.8);
    for (let i = 0; i < m; i++) { const a = (i / m) * TAU; if (Math.abs(turn(a, c.a)) < half || Math.abs(turn(a, c.a + Math.PI)) < half) continue; shot(g, e, x + Math.cos(a) * 40, y + Math.sin(a) * 40, a, 215, { color: VOICE.lion, r: 11 }); }
    cry(g, e, VOICE.lion, 1.4);
    audio.roar(0.7); g.fx.shake(7);
    c.i++;
    return false;
  },
  // 雄牛の声：大きな重い弾が、木のまわりを回りながら広がっていく
  bull(g, e, c) {
    const [x, y] = hub(e), m = [6, 8, 9][e.nd.lv];
    if (!c.i) { c.w = Math.random() < 0.5 ? 1 : -1; c.a = rand(TAU); cry(g, e, VOICE.bull, 1.2); audio.roar(0.5); }
    while (c.i < m && c.t > c.i * 0.24) { const a = c.a + (c.i * TAU * 2) / 5; c.i++; shot(g, e, x + Math.cos(a) * 60, y + Math.sin(a) * 60, a, 60, { r: 21, dmg: e.dmg * 0.7, color: VOICE.bull, life: 9, orb: { w: c.w, x, y } }); g.fx.shake(2); audio.bomb(false); }
    return c.i >= m;
  },
  // 子犬の声：散らばって待ち、順に自機へ駆けてくる
  pups(g, e, c) {
    const m = [8, 11, 14][e.nd.lv], [x, y] = hub(e), A = g.duel.arena;
    cry(g, e, VOICE.pups); audio.clink(1);
    for (let i = 0; i < m; i++) { const a = (i / m) * TAU + rand(-0.1, 0.1), d = i % 2 ? rand(150, 200) : rand(230, 290), tx = Math.max(A.x0 + 20, Math.min(A.x1 - 20, x + Math.cos(a) * d)), ty = Math.max(A.y0 + 20, Math.min(A.y1 - 20, y + Math.sin(a) * d)); g.ebullets.push({ x, y, vx: (tx - x) / 0.55, vy: (ty - y) / 0.55, r: 11, dmg: e.dmg * 0.5, life: 9, color: VOICE.pups, stop: 0.55, wait: 0.95 + i * 0.16, go: 320 }); }
    return true;
  },
  // 眠らない目：光が自機を追う。照らされ続けると見つかり、噛みつかれる。回り続ければ追いつかれない
  gaze(g, e, c, dt) {
    const p = g.player, [x, y] = hub(e), to = Math.atan2(p.y - y, p.x - x), lv = e.nd.lv;
    if (c.a === undefined) { c.a = to + (Math.random() < 0.5 ? 1 : -1) * 1.5; c.see = 0; audio.warning(); }
    c.on = Math.min(1, c.t / 0.7) * Math.min(1, (GAZE.dur - c.t) / 0.4);
    const d = turn(to, c.a), w = GAZE.w[lv] || 0.66;
    c.a += Math.max(-w * dt, Math.min(w * dt, d));
    c.see = c.on > 0.9 && Math.abs(turn(to, c.a)) < GAZE.half ? c.see + dt : Math.max(0, c.see - dt * 1.6);
    if (c.see >= GAZE.see) {
      c.see = -0.9;
      g.fx.text(p.x, p.y - 40, '！', { size: 34, color: '#ff5a3a', life: 0.7, vy: -30, crit: true, pri: true });
      audio.countdown(); cry(g, e, '#ff5a3a');
      for (let i = -1; i <= 1; i++) neck(g, e, to + i * 0.34, 0.6);
    }
    return c.t >= GAZE.dur;
  },
  // りゅう座：星が尾から順に灯り、つないだ線が端から光る
  draco(g, e, c, dt) {
    const p = g.player, n = DRACO.length - 1;
    if (!c.P) { c.P = stars(g); c.lit = 0; audio.warning(); }
    const k = Math.min(n + 1, Math.floor((c.t / LINE.show) * (n + 1)));
    while (c.lit < k) { const [x, y] = c.P[c.lit++]; g.fx.ring(x, y, 4, 34, 0.3, STAR, 4); audio.clink(0.2 + (c.lit / n) * 0.8); }
    const T = LINE.show + LINE.wait;
    c.hit = Math.max(0, (c.hit || 0) - dt);
    for (let i = 0; i < n; i++) {
      const u = c.t - T - i * LINE.step;
      if (u < 0 || u > LINE.on) continue;
      const q = seg(c.P, i);
      if (!c[i]) { c[i] = true; if (i % 3 === 0) audio.whoosh(); g.fx.shake(3); for (let j = 0; j < 5; j++) { const d = rand(q.len); g.fx.add(q.x + Math.cos(q.a) * d, q.y + Math.sin(q.a) * d, rand(-90, 90), rand(-90, 90), 0.5, rand(6, 14), pick([STAR, '#ffffff']), 'dot'); } }
      if (!c.hit && u < 0.22 && inBeam(p.x, p.y, q.x, q.y, q.a, q.len, LINE.w, p.r * 0.5)) { c.hit = 0.7; g.hurtPlayer(e.dmg * 0.95, { src: 'ladon' }); }
    }
    if (c.t < T + n * LINE.step + LINE.on) return false;
    // 星は落ちて、ゆっくり散る
    for (const [x, y] of c.P) { const a = rand(TAU); for (let i = 0; i < 2; i++) shot(g, e, x, y, a + i * Math.PI, 95, { r: 8, color: STAR, life: 5 }); }
    return true;
  },
};
// 技の順番（段ごと）：[次の技までの秒数, 技, 指定]。also は同時に走らせる技（e.nd.s）
const PLAN = [
  [[0.8, 'bite', { n: 2 }], [1.0, 'hiss'], [0.8, 'bite', { kind: 'clock' }], [1.1, 'lion', { n: 2 }], [0.8, 'bite', { n: 3 }], [1.0, 'bull'], [1.6, 'bite', { kind: 'cross', n: 2 }], [0.9, 'pups']],
  [[0.5, 'gaze', { also: 'hiss' }], [0.7, 'bite', { kind: 'cross', n: 2 }], [1.0, 'pups'], [1.0, 'lion', { n: 3 }], [0.8, 'bite', { kind: 'clock' }], [0.8, 'gaze', { also: 'bull' }], [0.7, 'bite', { n: 3 }], [1.0, 'hiss', { also: 'bite' }]],
  [[0.4, 'draco'], [0.6, 'bite', { kind: 'cross', n: 2 }], [0.8, 'hiss', { also: 'bite', ao: { kind: 'clock' } }], [0.8, 'draco', { also: 'pups' }], [0.7, 'lion', { n: 3 }], [0.6, 'gaze', { also: 'bull' }], [0.5, 'draco', { also: 'bite', ao: { n: 2 } }], [0.7, 'bite', { n: 3 }]],
];

AI.ladon = (g, e, dt, dist, mv) => {
  const n = e.nd, A = g.duel && g.duel.arena;
  mv.spd = 0;
  if (!n || !A || n.mode === 'cine') return;
  if (n.mode === 'air') { if (descend(g, e, dt, GOLD)) begin(e, 0); return; }
  if (n.hx === undefined) { n.hx = e.x; n.hy = e.y; }
  const q = Math.min(1, dt * 12); e.x += (n.hx - e.x) * q; e.y += (n.hy - e.y) * q;
  while (n.heads.length < HEADS) n.heads.push(grow(g, e));
  stepNecks(g, e, dt);
  // 雄牛の弾：まわりを回りながら、外へ広がる
  for (const b of g.ebullets) if (b.orb) { const o = b.orb, a = Math.atan2(b.y - o.y, b.x - o.x), R = Math.max(40, Math.hypot(b.x - o.x, b.y - o.y)), v = 150 * o.w; b.vx = Math.cos(a) * 46 - Math.sin(a) * v; b.vy = Math.sin(a) * 46 + Math.cos(a) * v; if (R > 520) b.life = 0; }
  n.hold = Math.max(0, (n.hold || 0) - dt);
  if (n.hold > 0) return;
  if (n.s) { n.s.t += dt; if (n.s.t >= 0 && CAST[n.s.k](g, e, n.s, dt)) n.s = null; }
  if (n.c) { n.c.t += dt; if (CAST[n.c.k](g, e, n.c, dt)) n.c = null; return; }
  if (n.s) return;
  n.cd -= dt;
  if (n.cd > 0) return;
  const plan = PLAN[n.lv], [cd, k, o] = plan[n.i++ % plan.length];
  n.cd = cd;
  n.c = { k, t: 0, i: 0, ...o };
  if (n.c.also) n.s = { k: n.c.also, t: -0.8, i: 0, ...n.c.ao };
};
function begin(e, lv) {
  Object.assign(e.nd, { lv, i: 0, c: null, s: null, hold: 0, N: [], heads: e.nd.heads || [] });
  e.sprFrame = lv;
  e.thick = SOFT.body;
  e.holdFace = true; e.faceTo = e.face = 1;
}
// ブレイク：していた技をやめ、伸ばしかけた首を引っ込める（伸びきった首は、そのまま弱点として残る）
function stop(e) { const n = e.nd; n.c = n.s = null; if (n.N) n.N = n.N.filter((q) => q.t > q.T); }
// 体力の節目：2/3 で百の首が目を覚まし、1/3 で夜になって体に星が灯る
function fall(g, e, lv) {
  const n = e.nd, col = lv === 1 ? FLAME : STAR, [x, y] = mouth(e);
  stop(e);
  Object.assign(n, { lv, i: 0, hold: 1.8, cd: 0.2, N: [] });
  e.sprFrame = lv;
  coinRain(g);
  // 木がゆれて、林檎が落ちる
  for (let i = 0; i < 9; i++) { const a = rand(TAU), d = rand(70, 150); g.fx.add(e.x + Math.cos(a) * d * 0.7, e.y - 90, Math.cos(a) * d, rand(-260, -80), 1.1, rand(12, 20), GOLD, 'dot', { g: 900 }); }
  g.fx.screenFlash(0.35, col);
  g.fx.ring(x, y, 16, 480, 0.8, col, 13);
  g.fx.ring(x, y, 10, 240, 0.45, '#ffffff', 7);
  if (lv === 2) n.night = g.clock;
  for (let i = 0; i < 40; i++) g.fx.add(e.x + rand(-110, 110), e.y + rand(-130, 60), rand(-80, 80), rand(-300, -60), rand(0.6, 1.2), rand(8, 20), lv === 2 ? pick([STAR, '#ffffff', '#5a7aff']) : pick(['#38905a', '#7ed08a', GOLD]), lv === 2 ? 'dot' : 'conf', { g: lv === 2 ? 0 : 420 });
  g.fx.shake(22);
  g.hooks.haptic();
  audio.bomb(true); audio.roar(1);
}

// ---------------------------------------------------------------- 描く
// 床：夜空（3 段目）と、木の根もとの影
const SKY = Array.from({ length: 70 }, (_, i) => [((i * 0.618034) % 1) * 2 - 1, ((i * 0.754878) % 1) * 2 - 1, 5 + ((i * 7) % 11), i * 1.7]);
function under(ctx, g, e) {
  const n = e.nd, A = g.duel.arena;
  if (n.lv !== 2) return;
  const k = n.night === undefined ? 1 : Math.min(1, (g.clock - n.night) / 1.2), cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2, w = (A.x1 - A.x0) / 2, h = (A.y1 - A.y0) / 2;
  ctx.fillStyle = `rgba(4,8,38,${0.66 * k})`;
  ctx.fillRect(A.x0, A.y0, w * 2, h * 2);
  ctx.globalCompositeOperation = 'lighter';
  const s = starSprite('#c8dcff');
  for (const [u, v, r, ph] of SKY) { const q = r * (0.7 + 0.3 * Math.sin(g.clock * 2 + ph)); ctx.globalAlpha = 0.55 * k; ctx.drawImage(s, cx + u * w - q, cy + v * h - q, q * 2, q * 2); }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
// 首 1 本：帯の絵を細切りで、頭の絵を先に貼る。伸びきっている間は、ゆらゆら揺れる
const PIC = 640, HALF = 100 / PIC, PER = 512, SL = 8;
export function drawNeck(ctx, g, [x0, y0], q, night) {
  const k = reach(q);
  if (k <= 0) return;
  const body = bossPic('ladonneck', night), head = bossPic('ladonhead', night), L = q.len * k - 30, w = BITE.w / 2, z = w / (HALF * PIC), slack = stuck(q) ? Math.min(1, (q.t - q.T) * 1.4) : 0;
  const amp = 5 + 9 * slack, wav = (d) => Math.sin(d / 38 + q.s + g.clock * 3 * slack) * amp * Math.min(1, d / 120) * Math.min(1, (L + 50 - d) / 80), side = Math.cos(q.a) < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(x0, y0); ctx.rotate(q.a); ctx.scale(1, side);
  // 影
  ctx.strokeStyle = 'rgba(0,0,0,0.36)'; ctx.lineWidth = BITE.w * 0.9; ctx.lineCap = 'round'; ctx.beginPath(); for (let d = 30; d < L; d += 20) ctx.lineTo(d, wav(d) + 13 * side); ctx.stroke();
  if (body) for (let d = 24; d < L; d += SL) { const sx = (d / z) % PER, sw = SL / z + 3, y = wav(d), s = 1.12 - 0.3 * (d / Math.max(1, L)); if (q.B) ctx.globalAlpha = Math.min(1, (d - 14) / 34); ctx.drawImage(body, Math.min(sx, PER - sw), 0, sw, PIC, d, y - (PIC / 2) * z * s, SL + 1.6, PIC * z * s); }
  ctx.globalAlpha = 1;
  if (head) { const K = z * 1.02, y = wav(L); ctx.translate(L, y); ctx.rotate(Math.sin(g.clock * 5 + q.s) * 0.1 * slack); ctx.drawImage(head, -0.32 * PIC * K, -0.5 * PIC * K, PIC * K, PIC * K); }
  ctx.restore();
}
// 予告と首：攻撃の上・竜の下
function warnDraw(ctx, e, w, g) {
  const n = e.nd, [x, y] = hub(e), night = n.lv === 2 ? 1 : 0, col = hue(e);
  if (!n.N) return;
  for (const c of [n.c, n.s]) if (c && c.k === 'gaze' && c.a !== undefined) lamp(ctx, g, e, c, w);
  for (const q of n.N) if (q.t < q.T) lane(ctx, x, y, q, col, w);
  for (const q of n.N) drawNeck(ctx, g, [x, y], q, night);
  for (const c of [n.c, n.s]) if (c && c.k === 'draco' && c.P) constellation(ctx, g, c.P, c.t, w);
}
// 首の通り道：根もとで目が光り、先のとがった帯が伸びていく
export function lane(ctx, x, y, q, col, w) {
  const k = q.t / q.T, W = BITE.w * 0.72, L = q.len + 22, shape = (l) => { ctx.beginPath(); ctx.moveTo(40, -W / 2); ctx.lineTo(l - 26, -W / 2); ctx.lineTo(l, 0); ctx.lineTo(l - 26, W / 2); ctx.lineTo(40, W / 2); ctx.closePath(); };
  ctx.save();
  ctx.translate(x, y); ctx.rotate(q.a);
  shape(L); ctx.globalAlpha = 0.3; ctx.fillStyle = '#000'; ctx.fill();
  shape(Math.max(80, L * Math.min(1, k * 1.15))); ctx.globalAlpha = 0.24 + 0.34 * k; ctx.fillStyle = col; ctx.fill();
  shape(L); warnLine(ctx, col, 1, w * 0.72);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'lighter';
  for (const s of [-1, 1]) ctx.drawImage(softSprite('#ffe28a'), 58 - 13, s * 9 - 13, 26, 26);
  ctx.globalCompositeOperation = 'source-over';
  ctx.restore();
}
// 目の光：木から広がる扇。見つかりかけると赤くなる
function lamp(ctx, g, e, c, w) {
  const [x, y] = hub(e), R = 760, k = Math.max(0, Math.min(1, c.see / GAZE.see)), h = GAZE.half * (0.4 + 0.6 * c.on), G = ctx.createRadialGradient(x, y, 40, x, y, R);
  const rgb = k > 0.05 ? `255,${Math.round(200 - 110 * k)},${Math.round(110 - 50 * k)}` : e.nd.lv === 2 ? '170,200,255' : '255,214,120';
  G.addColorStop(0, `rgba(${rgb},${0.6 * c.on})`); G.addColorStop(1, `rgba(${rgb},${0.12 * c.on})`);
  const A = g.duel.arena;
  ctx.save(); ctx.beginPath(); ctx.rect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0); ctx.clip();
  ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R, c.a - h, c.a + h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(x + Math.cos(c.a + h * s) * 60, y + Math.sin(c.a + h * s) * 60); ctx.lineTo(x + Math.cos(c.a + h * s) * R, y + Math.sin(c.a + h * s) * R); } warnLine(ctx, k > 0.05 ? '#ff5a3a' : hue(e), 0.8 * c.on, w * 0.5); ctx.globalAlpha = 1;
  ctx.restore();
}
// 星座：灯った星と、つなぐ線。光る前は細い予告、光ると太い帯
function constellation(ctx, g, P, t, w) {
  const n = P.length - 1, k = (t / LINE.show) * (n + 1), T = LINE.show + LINE.wait;
  for (let i = 0; i < n; i++) {
    if (k < i + 1) break;
    const u = t - T - i * LINE.step, q = seg(P, i);
    if (u > LINE.on) continue;
    ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.a);
    if (u < 0) { ctx.globalAlpha = 0.28; ctx.fillStyle = '#000'; ctx.fillRect(0, -LINE.w / 2, q.len, LINE.w); ctx.globalAlpha = 0.2 + 0.25 * Math.min(1, t / T); ctx.fillStyle = STAR; ctx.fillRect(0, -LINE.w / 2, q.len, LINE.w); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(q.len, 0); warnLine(ctx, STAR, 1, w * 0.7); } else {
      const f = 1 - (u / LINE.on) ** 2; ctx.globalCompositeOperation = 'lighter';
      for (const [m, a, col] of [[2.4, 0.25, '#5a7aff'], [1.3, 0.6, STAR], [0.5, 1, '#ffffff']]) { ctx.globalAlpha = a * f; ctx.fillStyle = col; ctx.fillRect(-4, (-LINE.w * m) / 2, q.len + 8, LINE.w * m); }
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'lighter';
  const s = starSprite('#ffffff'), h = softSprite(STAR);
  P.forEach(([x, y], i) => { if (k < i) return; const r = 20 + 5 * Math.sin(g.clock * 8 + i); ctx.drawImage(h, x - r * 1.6, y - r * 1.6, r * 3.2, r * 3.2); ctx.drawImage(s, x - r, y - r, r * 2, r * 2); });
  ctx.globalCompositeOperation = 'source-over';
}
// 自機より上：伸びきった頭の「弱点」の印
function over(ctx, g, e) {
  const n = e.nd;
  if (n.mode === 'cine' || n.mode === 'air' || !n.N) return;
  for (const q of n.N) if (stuck(q)) {
    const [x, y] = tip(e, q), r = 34 + 4 * Math.sin(g.clock * 10);
    ctx.beginPath(); for (let i = 0; i < 4; i++) { const a = g.clock * 1.6 + (i / 4) * TAU; ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); ctx.arc(x, y, r, a, a + 0.8); }
    warnLine(ctx, '#ffd24a', 1, 0.8); ctx.globalAlpha = 1;
  }
}
// 倒したあと：体が星になり、りゅう座が空へ昇る
function after(ctx, g, dt) {
  const s = g.duel.sky;
  if (!s) return;
  // BOSS モードで次の竜が来た
  if (g.boss && g.boss.alive) { g.duel.sky = null; return; }
  s.t += dt;
  const A = g.duel.arena, k = Math.min(1, s.t / 1.5), q = 1 - (1 - k) ** 3, n = DRACO.length - 1, w = (A.x1 - A.x0) * 0.4 * q, h = (A.y1 - A.y0) * 0.3 * q, cx = s.x + ((A.x0 + A.x1) / 2 - s.x) * q, cy = s.y + (A.y0 + (A.y1 - A.y0) * 0.36 - s.y) * q;
  const P = DRACO.map(([u, v]) => [cx + u * w, cy + v * h]), a = Math.min(1, s.t * 3);
  ctx.fillStyle = `rgba(3,6,28,${0.6 * a})`; ctx.fillRect(A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0);
  ctx.globalCompositeOperation = 'lighter';
  const m = Math.min(n, Math.max(0, (s.t - 0.7) / 0.9) * n);
  ctx.strokeStyle = 'rgba(190,214,255,0.85)'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(...P[0]);
  for (let i = 1; i <= Math.ceil(m); i++) { const f = Math.min(1, m - i + 1), b = P[i - 1], c = P[i]; ctx.lineTo(b[0] + (c[0] - b[0]) * f, b[1] + (c[1] - b[1]) * f); }
  ctx.stroke();
  const st = starSprite('#ffffff'), so = softSprite(STAR);
  P.forEach(([x, y], i) => { const r = 17 + 5 * Math.sin(g.clock * 6 + i * 1.9); ctx.globalAlpha = a; ctx.drawImage(so, x - r * 2, y - r * 2, r * 4, r * 4); ctx.drawImage(st, x - r, y - r, r * 2, r * 2); });
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}
// at 囲いのどの高さに構えるか、rise 空からではなく、地面から生えてくる
DRAGON.ladon = {
  glow: '#5a4a1c', floor: ['40,140,140', '14,56,70'], wall: ['#1a9a98', '#7af0d8', '#d8fff0'], at: 0.42, rise: true,
  mouth, decor: (z, v) => rubble('garden', z, v, 1), begin, fall, stop, under, over, after, warn: warnDraw,
  die(g, e) { const [x, y] = hub(e); g.duel.sky = { t: 0, x, y: y - 40 }; for (let i = 0; i < 80; i++) { const a = rand(TAU), v = rand(60, 520); g.fx.add(x + rand(-50, 50), y + rand(-130, 40), Math.cos(a) * v, Math.sin(a) * v - 120, rand(0.7, 1.5), rand(6, 18), pick([STAR, '#ffffff', GOLD]), 'dot'); } },
  // 自動プレイ：首と星の線からは横へ、目の光からは回り込む向きへ
  avoid(g, side, v) {
    const e = g.boss, n = e.nd, p = g.player, [x, y] = hub(e);
    if (!n.N) return;
    for (const q of n.N) if (q.t < q.T + BITE.hit) side(x, y, q.a, BITE.w / 2 + 26);
    for (const c of [n.c, n.s]) {
      if (c && c.k === 'draco' && c.P) for (let i = 0; i < c.P.length - 1; i++) { const q = seg(c.P, i); if (inBeam(p.x, p.y, q.x, q.y, q.a, q.len, LINE.w * 3)) side(q.x, q.y, q.a, LINE.w / 2 + 34); }
      if (c && c.k === 'gaze' && c.a !== undefined) { const to = Math.atan2(p.y - y, p.x - x), d = turn(to, c.a), s = d < 0 ? -1 : 1; if (Math.abs(d) < 0.9) { v[0] += -Math.sin(to) * s * 0.22; v[1] += Math.cos(to) * s * 0.22; } }
    }
  },
};
