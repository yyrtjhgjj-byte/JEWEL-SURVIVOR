// =====================================================================
//  ペルーダ（第5章 STAGE 25）：卵形の体に、緑の毛と毒の針。弱点は尾だけ（原典どおり）。
//  体は硬く、尾に当たると大きく効く（尾は、HP を本体と共有する的 peludatail）。自機の方へゆっくり向き直るので、回り込んで尾をねらう。
//  撃った針は囲いの壁に刺さって残り（弾の stuck）、合図のあと一斉に本体へ戻る。丸まって壁で跳ね返り、止まると目を回して尾がむき出しになる。
//  体力 2/3 で川があふれ（潜る・流す）、1/3 で針を逆立てたままになる（回りながら撃つ・炎の帯）。
//  e.nd.c はいましている技、e.nd.lv は段（0〜2）。技は 1 つずつ
// =====================================================================
import { TAU, rand, pick } from './util.js';
import { audio } from './audio.js';
import { AI, warn } from './enemies.js';
import { BOSS_ART } from './boss-art.js';
import { enemySprite, softSprite, starSprite, bakedArt } from './render.js';
import { inBeam, drawBeamWarn, warnLine } from './gimmick-kit.js';
import { rubble } from './rubble.js';
import { DRAGON, descend, coinRain } from './duel.js';

// 絵の上の位置（画像の幅を 1 とした値。tools/boss/peluda.js の peludaSpots）
const SPOT = { mouth: [0.068, 0.498], tail: [0.877, 0.56], root: [0.758, 0.644], head: [0.13, 0.4] };
const VENOM = '#d868ff', GOLD = '#ffd24a', WATER = '#6fe0c8';
// 体と尾の、ダメージの通り方：ふだん・目を回している間・丸まっている間・ブレイク中
const SOFT = { calm: [0.5, 1.5], dizzy: [0.9, 2.4], ball: [0.3, 0.3], down: [0.9, 1.5] };
const SHOTS = [14, 16, 18], V_NEEDLE = 470, MAX_STUCK = 60;
const ROLL = { n: [3, 4, 5], T: [1.15, 1, 0.9], v: [700, 780, 860], r: 46 };
const SWEEP = { R: 178, half: 1.75, T: 0.8 }, FIN = { v: 215, turn: 2.5, T: [2.3, 2.6] }, POP = 112, TORCH = { len: 760, w: 50, T: 0.95, dur: 1.9 }, FLOW = { v: 142, T: 1.1, dur: 2 };

const face = (e) => e.faceTo || 1;
const at = (e, u) => { const { c, k } = BOSS_ART.peluda, S = e.r * 4.1 * k; return [e.x + (u[0] - c[0]) * S * face(e), e.y + (u[1] - c[1]) * S]; };
const soft = (e, k) => { const n = e.nd; [e.thick, n.tailMul] = SOFT[k]; if (n.tail) { n.tail.shareMul = n.tailMul; n.tail.weak = k !== 'ball'; } };
const needle = (g, e, x, y, a, v = V_NEEDLE) => g.ebullets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 9, dmg: e.dmg * 0.55, life: 9, color: VENOM, needle: a });
const splash = (g, x, y, k = 1) => { g.fx.ring(x, y, 10, 120 * k, 0.45, WATER, 8); for (let i = 0; i < 26 * k; i++) { const a = rand(TAU), v = rand(60, 330) * k; g.fx.add(x, y, Math.cos(a) * v, Math.sin(a) * v * 0.6 - rand(120, 300), 0.8, rand(5, 13), pick(['#bff6ea', WATER, '#2f9c8c']), 'dot', { g: 760, drag: 0.98 }); } };
// 尾がはみ出さない所
const inner = (A, x, y) => ({ x: Math.max(A.x0 + 122, Math.min(A.x1 - 122, x)), y: Math.max(A.y0 + 84, Math.min(A.y1 - 84, y)) });

// 丸まる・ほどける
function curl(g, e, on) {
  const n = e.nd;
  n.ball = on;
  // 玉はこのファイルで描くので、ふつうの絵は出さない（air と z = 1）。当たるのはこちらで見る
  e.air = e.asleep = on;
  n.z = on ? 1 : 0;
  soft(e, on ? 'ball' : 'calm');
  if (on) n.rot = 0;
  g.fx.burst(e.x, e.y, '#86b430', 12, 200, 0.4, 10);
}
const settle = (e) => { e.nd.hx = e.x; e.nd.hy = e.y; };

// 技。c は { k, t 経った秒数, i 何回目, … }。終わったら true を返す
const CAST = {
  // 針の斉射：全方向の線の予告 → 撃つ。次の列は、前の列のすき間を通る。針は壁に刺さって残る
  volley(g, e, c) {
    const m = SHOTS[e.nd.lv], T = c.i ? 0.62 : 0.85;
    if (!c.A) { c.A = c.a0 === undefined ? (c.a0 = Math.atan2(g.player.y - e.y, g.player.x - e.x)) : (c.a0 += Math.PI / m); c.m = m; c.T = T; c.u = 0; audio.warning(); }
    c.u = c.t - (c.t0 || 0);
    if (c.u < T) return false;
    for (let i = 0; i < m; i++) { const a = c.A + (i / m) * TAU; needle(g, e, e.x + Math.cos(a) * e.r * 0.8, e.y + Math.sin(a) * e.r * 0.8, a); }
    g.fx.ring(e.x, e.y, e.r, e.r * 2.6, 0.3, VENOM, 6);
    g.fx.shake(5);
    audio.whoosh();
    c.t0 = c.t; c.A = 0;
    return ++c.i >= c.n;
  },
  // 刺さった針が、線の予告のあと一斉に本体へ戻る
  pull(g, e, c) {
    if (!c.L) {
      c.L = g.ebullets.filter((b) => b.stuck);
      if (c.L.length < 5) return true;
      audio.warning();
    }
    if (c.t < 0.95) return false;
    for (const b of c.L) if (b.life > 0) { const a = Math.atan2(e.y - b.y, e.x - b.x); b.stuck = false; b.back = true; b.needle = a; b.vx = Math.cos(a) * 400; b.vy = Math.sin(a) * 400; b.life = 6; }
    g.fx.shake(4);
    audio.whoosh();
    return true;
  },
  // 転がる：跳ね返る道筋を全部見せてから走る。最後は囲いの内側で止まり、目を回す
  roll(g, e, c, dt) {
    const n = e.nd, A = g.duel.arena, lv = n.lv, T = ROLL.T[lv];
    if (!c.L) {
      const m = ROLL.r + 4, x0 = A.x0 + m, x1 = A.x1 - m, y0 = A.y0 + m, y1 = A.y1 - m;
      let x = Math.max(x0, Math.min(x1, e.x)), y = Math.max(y0, Math.min(y1, e.y)), a = Math.atan2(g.player.y - y, g.player.x - x);
      c.L = [];
      for (let i = 0; i < ROLL.n[lv]; i++) {
        let ax = Math.cos(a), ay = Math.sin(a), last = i === ROLL.n[lv] - 1, len;
        if (last) { const to = inner(A, (A.x0 + A.x1) / 2 + rand(-90, 90), (A.y0 + A.y1) / 2 + rand(-110, 110)); a = Math.atan2(to.y - y, to.x - x); ax = Math.cos(a); ay = Math.sin(a); len = Math.hypot(to.x - x, to.y - y); }
        else len = Math.max(30, Math.min(ax > 0 ? (x1 - x) / ax : ax < 0 ? (x0 - x) / ax : 1e9, ay > 0 ? (y1 - y) / ay : ay < 0 ? (y0 - y) / ay : 1e9));
        c.L.push({ x, y, a, len, w: ROLL.r * 2, t: 0, T, color: '#c6f04a' });
        x += ax * len; y += ay * len;
        // 当たった壁の側へ跳ね返る
        const hx = x <= x0 + 1 || x >= x1 - 1, hy = y <= y0 + 1 || y >= y1 - 1;
        a = Math.atan2(hy ? -ay : ay, hx ? -ax : ax);
        // まっすぐ当たると同じ道を戻るだけになるので、少し斜めにずらす
        if (Math.min(Math.abs(ax), Math.abs(ay)) < 0.3) a += pick([-1, 1]) * rand(0.35, 0.6);
      }
      curl(g, e, true);
      audio.warning();
      c.s = 0; c.d = 0;
    }
    if (c.t < T) { for (const L of c.L) L.t = c.t; n.rot += dt * (4 + 26 * (c.t / T)); return false; }
    if (!c.go) { c.go = true; audio.roar(0.5); for (const L of c.L) L.t = L.T; }
    const L = c.L[c.s], ax = Math.cos(L.a), ay = Math.sin(L.a), last = c.s === c.L.length - 1, v = ROLL.v[lv] * (last ? Math.max(0.35, 1 - 0.65 * (c.d / L.len)) : 1);
    c.d += v * dt;
    n.rot += (ax >= 0 ? 1 : -1) * (v / ROLL.r) * dt * 0.8;
    const d = Math.min(c.d, L.len);
    e.x = L.x + ax * d; e.y = L.y + ay * d;
    g.fx.add(e.x + rand(-26, 26), e.y + rand(10, 40), -ax * rand(40, 160), -ay * rand(40, 160) - 50, 0.5, rand(8, 18), pick(['#86b430', '#3a6a14', '#d2bf96']), 'dot');
    c.hit = Math.max(0, (c.hit || 0) - dt);
    if (!c.hit && Math.hypot(g.player.x - e.x, g.player.y - e.y) < ROLL.r + g.player.r) { c.hit = 0.5; g.hurtPlayer(e.dmg * 1.1, { src: 'peluda' }); }
    if (c.d < L.len) return false;
    if (last) { curl(g, e, false); settle(e); n.dizzy = 2.3; soft(e, 'dizzy'); g.fx.shake(8); audio.bomb(true); return true; }
    // 跳ね返り：針が散る
    const q = c.L[c.s + 1].a;
    for (const o of [-0.7, 0, 0.7]) needle(g, e, e.x + Math.cos(q + o) * 40, e.y + Math.sin(q + o) * 40, q + o, 330);
    g.fx.ring(e.x, e.y, 20, 130, 0.35, '#c6f04a', 8);
    g.fx.shake(11);
    audio.bomb(false);
    c.s++; c.d = 0;
    return false;
  },
  // 尾の一薙ぎ：尾のそばに居座ると返してくる
  sweep(g, e, c) {
    const n = e.nd;
    if (c.t < SWEEP.T) { if (!c.w) { c.w = true; audio.warning(); } return false; }
    const [x, y] = at(e, SPOT.root), p = g.player, a = face(e) > 0 ? 0 : Math.PI;
    n.slash = { x, y, a, s: face(e), t: 0 };
    const d = Math.hypot(p.x - x, p.y - y), q = Math.atan2(p.y - y, p.x - x);
    if (d < SWEEP.R + p.r * 0.6 && Math.abs(Math.atan2(Math.sin(q - a), Math.cos(q - a))) < SWEEP.half) g.hurtPlayer(e.dmg * 1.2, { src: 'peluda' });
    g.fx.shake(9);
    audio.whoosh();
    n.near = 0; n.sweepCd = 4.5;
    return true;
  },
  // 氾濫：刺さった針のいちばん多い壁へ向かって流れる。流れそのものは痛くない
  flow(g, e, c, dt) {
    const A = g.duel.arena, p = g.player;
    if (!c.D) {
      const m = 30, L = g.ebullets.filter((b) => b.stuck), W = [[1, 0, (b) => b.x > A.x1 - m], [-1, 0, (b) => b.x < A.x0 + m], [0, 1, (b) => b.y > A.y1 - m], [0, -1, (b) => b.y < A.y0 + m]].map(([x, y, f]) => [x, y, L.filter(f).length]).sort((a, b) => b[2] - a[2]);
      if (W[0][2] < 3) return true;
      c.D = W[0];
      audio.warning();
    }
    c.w = c.t < FLOW.T ? 0 : Math.min(1, (c.t - FLOW.T) / 0.3) * Math.min(1, (FLOW.T + FLOW.dur - c.t) / 0.3);
    if (c.t >= FLOW.T && !c.on) { c.on = true; audio.roar(0.4); audio.whoosh(); }
    if (c.w > 0) { p.x += c.D[0] * FLOW.v * c.w * dt; p.y += c.D[1] * FLOW.v * c.w * dt; }
    return c.t > FLOW.T + FLOW.dur;
  },
  // 川に潜り、針だけを水面に出して追ってくる → 飛び出す
  dive(g, e, c, dt) {
    const n = e.nd, A = g.duel.arena, p = g.player, T = FIN.T[n.lv === 2 ? 1 : 0];
    if (!c.in) { c.in = true; e.air = e.asleep = true; n.z = 1; splash(g, e.x, e.y + 20); audio.whoosh(); n.fin = { x: e.x, y: e.y, a: Math.atan2(p.y - e.y, p.x - e.x), v: 0 }; if (n.tail) n.tail.asleep = true; }
    const f = n.fin;
    e.invulnT = 0.2;
    if (c.t < T) {
      // 曲がりは鈍い：切り返すと外せる
      const to = Math.atan2(p.y - f.y, p.x - f.x), d = Math.atan2(Math.sin(to - f.a), Math.cos(to - f.a));
      f.a += Math.max(-1, Math.min(1, d * 3)) * FIN.turn * dt;
      f.v += (FIN.v * (n.lv === 2 ? 1.12 : 1) - f.v) * Math.min(1, dt * 3);
      f.x = Math.max(A.x0 + 20, Math.min(A.x1 - 20, f.x + Math.cos(f.a) * f.v * dt)); f.y = Math.max(A.y0 + 20, Math.min(A.y1 - 20, f.y + Math.sin(f.a) * f.v * dt));
      e.x = f.x; e.y = f.y;
      if (Math.random() < dt * 40) g.fx.add(f.x, f.y, -Math.cos(f.a) * 60 + rand(-70, 70), -Math.sin(f.a) * 60 + rand(-90, -10), 0.5, rand(4, 9), pick(['#bff6ea', WATER]), 'dot', { g: 300 });
      c.hit = Math.max(0, (c.hit || 0) - dt);
      if (c.t > 0.35 && !c.hit && Math.hypot(p.x - f.x, p.y - f.y) < 24 + p.r) { c.hit = 0.6; g.hurtPlayer(e.dmg * 0.8, { src: 'peluda' }); }
      return false;
    }
    if (!c.pop) { c.pop = inner(A, f.x, f.y); f.sink = true; warn(g, c.pop.x, c.pop.y, POP, 0.85, WATER, () => {}, e); audio.warning(); }
    e.x += (c.pop.x - e.x) * Math.min(1, dt * 9); e.y += (c.pop.y - e.y) * Math.min(1, dt * 9);
    if (c.t < T + 0.85) return false;
    e.x = c.pop.x; e.y = c.pop.y;
    e.air = e.asleep = false; e.invulnT = 0; n.z = 0; n.fin = null;
    if (n.tail) n.tail.asleep = false;
    settle(e);
    splash(g, e.x, e.y, 1.5);
    g.fx.shake(14);
    audio.bomb(true);
    if (Math.hypot(p.x - e.x, p.y - e.y) < POP + p.r * 0.5) g.hurtPlayer(e.dmg * 1.1, { src: 'peluda' });
    const m = 12, o = rand(TAU);
    for (let i = 0; i < m; i++) needle(g, e, e.x, e.y, o + (i / m) * TAU, 300);
    return true;
  },
  // 丸まって回りながら、針を渦に撃つ
  spin(g, e, c, dt) {
    const n = e.nd;
    if (!c.in) { c.in = true; curl(g, e, true); c.a = rand(TAU); c.f = 0; c.w = pick([-1, 1]); audio.warning(); }
    n.rot += c.w * dt * Math.min(1, c.t / 0.7) * 17;
    if (c.t < 0.75) return false;
    if (c.t > 0.75 + 2.5) { curl(g, e, false); return true; }
    c.f -= dt;
    while (c.f <= 0) { c.f += 0.115; for (let i = 0; i < 3; i++) needle(g, e, e.x, e.y, c.a + (i / 3) * TAU, 250); c.a += c.w * 0.235; }
    c.hit = Math.max(0, (c.hit || 0) - dt);
    if (!c.hit && Math.hypot(g.player.x - e.x, g.player.y - e.y) < ROLL.r + g.player.r) { c.hit = 0.6; g.hurtPlayer(e.dmg, { src: 'peluda' }); }
    return false;
  },
  // 炎の帯：口から 3 本。しばらく燃え続けて、囲いを区切る
  torch(g, e, c, dt) {
    const p = g.player;
    // 後ろにいたら、振り向いてから吐く
    if (!c.L) { if ((p.x - e.x) * face(e) > 0) e.faceTo = -face(e); const [x, y] = at(e, SPOT.mouth), a = Math.atan2(p.y - y, p.x - x); c.L = [-0.5, 0, 0.5].map((o) => ({ x, y, a: a + o, len: TORCH.len, w: TORCH.w, t: 0, T: TORCH.T, color: '#ff7a2a' })); audio.warning(); }
    for (const L of c.L) L.t = Math.min(L.T, c.t);
    if (c.t < TORCH.T) return false;
    if (!c.on) { c.on = true; audio.roar(0.8); g.fx.shake(8); }
    c.fire = Math.min(1, (c.t - TORCH.T) / 0.25) * Math.min(1, (TORCH.T + TORCH.dur - c.t) / 0.3);
    for (const L of c.L) { const d = rand(20, L.len * 0.9); g.fx.add(L.x + Math.cos(L.a) * d, L.y + Math.sin(L.a) * d, rand(-40, 40), rand(-160, -40), 0.5, rand(14, 30), pick(['#ff5a1f', '#ff8a3d', '#ffd23d']), 'dot'); }
    c.hit = Math.max(0, (c.hit || 0) - dt);
    if (!c.hit && c.fire > 0.6 && c.L.some((L) => inBeam(p.x, p.y, L.x, L.y, L.a, L.len, L.w * 0.8, p.r * 0.6))) { c.hit = 0.6; g.hurtPlayer(e.dmg * 0.9, { src: 'peluda' }); }
    return c.t > TORCH.T + TORCH.dur;
  },
};
// 技の順番（段ごと）：[次の技までの秒数, 技, 指定]。also は同時に走らせる技（針の引き戻しだけ。e.nd.s）
const PLAN = [
  [[0.6, 'volley', { n: 2 }], [0.7, 'roll'], [0.6, 'pull'], [0.5, 'volley', { n: 1 }], [0.4, 'volley', { n: 2 }], [0.8, 'pull'], [0.8, 'roll'], [0.7, 'pull']],
  [[0.5, 'dive'], [0.4, 'volley', { n: 2 }], [0.4, 'flow'], [0.7, 'roll', { also: 'pull' }], [0.3, 'volley', { n: 3 }], [0.3, 'flow'], [0.6, 'pull'], [0.5, 'roll']],
  [[0.4, 'spin'], [0.3, 'flow'], [0.5, 'torch', { also: 'pull' }], [0.5, 'volley', { n: 3 }], [0.3, 'roll', { also: 'pull' }], [0.4, 'dive'], [0.3, 'volley', { n: 2 }], [0.5, 'torch', { also: 'pull' }], [0.4, 'roll']],
];

// 尾：本体と HP を共有する的。絵は本体に描いてあるので出さない
AI.peludatail = (g, e, dt, dist, mv) => {
  const b = e.shareTo;
  mv.spd = 0;
  if (!b || !b.alive) { e.alive = false; return; }
  const [x, y] = b.nd && (b.nd.ball || b.nd.fin) ? [b.x, b.y] : at(b, SPOT.tail);
  e.x = x; e.y = y; e.vx = e.vy = 0;
};
const grow = (g, e) => { const t = g.spawnEnemy('peludatail', e.x, e.y); Object.assign(t, { shareTo: e, shareMul: e.nd.tailMul || 1, weak: true, hp: 1e12, maxHp: 1e12, dmg: 0, air: true }); return t; };

AI.peluda = (g, e, dt, dist, mv) => {
  const n = e.nd, A = g.duel && g.duel.arena, p = g.player;
  mv.spd = 0;
  if (!n || !A || n.mode === 'cine') return;
  if (n.mode === 'air') { if (descend(g, e, dt, '#c6f04a')) begin(e, 0); return; }
  if (!n.tail || !n.tail.alive) { n.tail = grow(g, e); }
  if (n.hx === undefined) settle(e);
  // 撃った針：壁に着いたら刺さる。戻ってきた針は本体に吸い込まれる
  let stuck = 0;
  for (const b of g.ebullets) {
    if (b.needle === undefined) continue;
    if (b.back) { if (Math.hypot(b.x - e.x, b.y - e.y) < e.r * 0.8) b.life = 0; } else if (b.stuck) stuck++;
    else if (b.x < A.x0 + 9 || b.x > A.x1 - 9 || b.y < A.y0 + 9 || b.y > A.y1 - 9) {
      b.x = Math.max(A.x0 + 9, Math.min(A.x1 - 9, b.x)); b.y = Math.max(A.y0 + 9, Math.min(A.y1 - 9, b.y));
      b.vx = b.vy = 0; b.stuck = true; b.life = 60; stuck++;
      g.fx.burst(b.x, b.y, VENOM, 3, 90, 0.3, 6);
    }
  }
  if (stuck > MAX_STUCK) for (const b of g.ebullets) if (b.stuck && stuck > MAX_STUCK) { b.life = 0; stuck--; }
  if (n.slash) { n.slash.t += dt; if (n.slash.t > 0.35) n.slash = null; }
  const c = n.c;
  if (!c || !['roll', 'dive'].includes(c.k)) { const q = Math.min(1, dt * 12), h = inner(A, n.hx, n.hy); n.hx = h.x; n.hy = h.y; e.x += (n.hx - e.x) * q; e.y += (n.hy - e.y) * q; }
  n.hold = Math.max(0, (n.hold || 0) - dt);
  if (n.hold > 0) return;
  if (n.dizzy > 0) { n.dizzy -= dt; if (n.dizzy <= 0) soft(e, 'calm'); return; }
  // 向き直る：自機が反対側に回ってしばらくすると、のっそり返す
  const back = (p.x - e.x) * face(e) > 34;
  n.sweepCd = Math.max(0, (n.sweepCd || 0) - dt);
  if (!n.ball && !n.fin && (!c || c.k === 'volley' || c.k === 'pull' || c.k === 'flow')) {
    n.turn = back ? (n.turn || 0) + dt : 0;
    if (n.turn > [1.9, 1.6, 1.3][n.lv]) { n.turn = 0; e.faceTo = -face(e); audio.whoosh(); }
  }
  // 尾のそばに居座っている長さ
  const [rx, ry] = at(e, SPOT.root);
  n.near = back && Math.hypot(p.x - rx, p.y - ry) < SWEEP.R * 0.85 ? (n.near || 0) + dt : Math.max(0, (n.near || 0) - dt * 2);
  e.sprFrame = n.lv === 2 || (c && ['volley', 'pull', 'torch'].includes(c.k)) ? 1 : 0;
  if (n.s) { n.s.t += dt; if (CAST[n.s.k](g, e, n.s, dt)) n.s = null; }
  if (c) { c.t += dt; if (CAST[c.k](g, e, c, dt)) n.c = null; return; }
  if (n.near > 1.1 && !n.sweepCd) { n.c = { k: 'sweep', t: 0, i: 0 }; n.turn = 0; return; }
  n.cd -= dt;
  if (n.cd > 0) return;
  const plan = PLAN[n.lv], [cd, k, o] = plan[n.i++ % plan.length];
  n.cd = cd;
  n.c = { k, t: 0, i: 0, ...o };
  if (n.c.also) n.s = { k: n.c.also, t: 0, i: 0 };
};
function begin(e, lv) {
  const n = e.nd;
  Object.assign(n, { lv, i: 0, c: null, s: null, hold: 0, dizzy: 0, ball: false, fin: null, slash: null, near: 0, turn: 0, sweepCd: 2, tipT: 6, z: 0 });
  e.sprFrame = lv === 2 ? 1 : 0;
  // 向きはこちらで決める（尾をねらえるように、すぐには返さない）
  e.holdFace = true; e.faceTo = e.face = 1;
  soft(e, 'calm');
}
// ブレイク：していた技をやめて、その場に倒れる
function stop(e) {
  const n = e.nd;
  if (n.ball || n.fin) { n.ball = false; n.fin = null; e.air = e.asleep = false; e.invulnT = 0; n.z = 0; if (n.tail) n.tail.asleep = false; settle(e); }
  n.c = n.s = null; n.dizzy = 0;
  soft(e, e.breakT > 0 ? 'down' : 'calm');
}
// 体力の節目：弾は全部コインになる。2/3 で川があふれ、1/3 で針を逆立てる
function fall(g, e, lv) {
  const n = e.nd, col = lv === 1 ? WATER : VENOM;
  stop(e);
  soft(e, 'calm');
  Object.assign(n, { lv, i: 0, hold: 1.6, cd: 0.3 });
  coinRain(g);
  g.fx.screenFlash(0.35, col);
  g.fx.ring(e.x, e.y, 20, 420, 0.7, col, 12);
  if (lv === 1) splash(g, e.x, e.y, 2); else g.fx.burst(e.x, e.y, VENOM, 50, 520, 0.9, 14);
  g.fx.shake(20);
  g.hooks.haptic();
  audio.bomb(true);
}

// ---------------------------------------------------------------- 描く
// 飛んでいる針・刺さった針（game.js の敵弾の番で描く）。骨の色の軸に、毒の紫の先。右向きに描いておく
export function drawNeedles(ctx, g) {
  const s = bakedArt('peludaneedle', 30, g.zoom * g.dpr * (g.camK || 1), (x) => {
    const body = (w) => { x.beginPath(); x.moveTo(-26, -w * 0.55); x.lineTo(4, -w); x.lineTo(27, 0); x.lineTo(4, w); x.lineTo(-26, w * 0.55); x.closePath(); };
    x.lineJoin = 'round';
    body(4); x.lineWidth = 6; x.strokeStyle = '#000'; x.stroke(); x.lineWidth = 3; x.strokeStyle = '#fff'; x.stroke();
    const q = x.createLinearGradient(-26, 0, 27, 0); q.addColorStop(0, '#8a7450'); q.addColorStop(0.5, '#f0e2bc'); q.addColorStop(0.56, '#a83cf0'); q.addColorStop(1, '#ff9cff'); x.fillStyle = q; x.fill();
  }), glow = softSprite(VENOM);
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.5;
  for (const b of g.ebullets) if (b.needle !== undefined) ctx.drawImage(glow, b.x - 20, b.y - 20, 40, 40);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  for (const b of g.ebullets) {
    if (b.needle === undefined) continue;
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.needle); if (b.stuck) ctx.translate(-9, 0);
    ctx.drawImage(s, -s.half, -s.half, s.half * 2, s.half * 2);
    ctx.restore();
  }
}
// 川：床一面の水と、流れる波の線
function under(ctx, g, e) {
  const n = e.nd, A = g.duel.arena;
  if (!n.lv) { n.wet = 0; return; }
  n.wet = Math.min(1, (n.wet || 0) + 0.012);
  const c = n.c && n.c.k === 'flow' && n.c.D ? n.c : null, D = c ? c.D : [1, 0], pre = c && !c.on, T = g.clock, w = A.x1 - A.x0, h = A.y1 - A.y0;
  ctx.save();
  ctx.beginPath(); ctx.rect(A.x0, A.y0, w, h); ctx.clip();
  ctx.fillStyle = `rgba(20,92,84,${0.34 * n.wet})`;
  ctx.fillRect(A.x0, A.y0, w, h);
  // 波の線：ふだんはゆっくり、氾濫のときは流れる向きへ速く
  const hor = D[0] !== 0, L = hor ? w : h, W = hor ? h : w, s = hor ? D[0] : D[1], v = c ? (pre ? 90 : 430) : 26, lines = g.ultraMode ? 7 : 15;
  ctx.strokeStyle = c ? `rgba(190,255,240,${pre ? 0.4 : 0.6})` : `rgba(150,240,220,${0.2 * n.wet})`;
  ctx.lineWidth = c ? 3 : 2;
  ctx.beginPath();
  for (let i = 0; i < lines; i++) {
    const y = ((i + 0.5) / lines) * W, len = c ? 90 : 60, u = (((i * 0.618 * L + T * v * (1 + (i % 3) * 0.2)) % (L + len)) + L + len) % (L + len) - len, a = s > 0 ? u : L - u - len, q = Math.sin(T * 1.4 + i) * 5;
    if (hor) { ctx.moveTo(A.x0 + a, A.y0 + y + q); ctx.quadraticCurveTo(A.x0 + a + len / 2, A.y0 + y - 7 + q, A.x0 + a + len, A.y0 + y + q); } else { ctx.moveTo(A.x0 + y + q, A.y0 + a); ctx.quadraticCurveTo(A.x0 + y - 7 + q, A.y0 + a + len / 2, A.x0 + y + q, A.y0 + a + len); }
  }
  ctx.stroke();
  // 流れの予告：向きの矢じり
  if (pre) {
    const k = c.t / FLOW.T, cx = (A.x0 + A.x1) / 2, cy = (A.y0 + A.y1) / 2;
    ctx.lineJoin = 'round';
    for (let r = -1; r <= 1; r++) for (let i = 0; i < 4; i++) {
      const u = (i - 1.5) * 92 + ((T * 150) % 92), x = cx + (hor ? s * u : r * 150), y = cy + (hor ? r * 190 : s * u), a = Math.atan2(D[1], D[0]);
      ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(-14, -24); ctx.lineTo(12, 0); ctx.lineTo(-14, 24); ctx.lineWidth = 11; ctx.strokeStyle = `rgba(0,20,18,${0.7 * k})`; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = `rgba(200,255,240,${0.35 + 0.6 * k})`; ctx.stroke(); ctx.restore();
    }
  }
  ctx.restore();
}
// 折れ線 P に沿った矢印。k は伸びた割合（0〜1）、al は濃さ、t は流れる模様の時間（0 なら流さない）
function rollArrow(ctx, P, k, al, t) {
  const len = P.slice(1).map((q, i) => Math.hypot(q[0] - P[i][0], q[1] - P[i][1])), all = len.reduce((a, b) => a + b, 0);
  // 道の上の d 進んだ所と、その向き
  const on = (d) => { for (let i = 0; i < len.length; i++) { if (d <= len[i] || i === len.length - 1) { const u = Math.min(1, d / (len[i] || 1)), a = P[i], b = P[i + 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(b[1] - a[1], b[0] - a[0]), i]; } d -= len[i]; } return [...P[0], 0, 0]; };
  const head = 34, tip = all * k, [tx, ty, ta, ti] = on(tip), [bx, by] = [tx - Math.cos(ta) * head * 0.7, ty - Math.sin(ta) * head * 0.7];
  const line = () => { ctx.beginPath(); ctx.moveTo(...P[0]); for (let i = 1; i <= ti; i++) ctx.lineTo(...P[i]); ctx.lineTo(bx, by); };
  const cap = () => { ctx.beginPath(); for (const [u, v] of [[0, 0], [-head, -head * 0.72], [-head * 0.66, 0], [-head, head * 0.72]]) ctx.lineTo(tx + Math.cos(ta) * u - Math.sin(ta) * v, ty + Math.sin(ta) * u + Math.cos(ta) * v); ctx.closePath(); };
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  // 玉の幅：ひと続きの、ごく薄い帯
  ctx.globalAlpha = 0.13 * al; ctx.strokeStyle = '#c6f04a'; ctx.lineWidth = ROLL.r * 2; line(); ctx.stroke();
  ctx.globalAlpha = al;
  ctx.strokeStyle = '#0a1204'; ctx.lineWidth = 19; line(); ctx.stroke(); cap(); ctx.lineWidth = 9; ctx.stroke();
  ctx.strokeStyle = '#c6f04a'; ctx.lineWidth = 11; line(); ctx.stroke(); ctx.fillStyle = '#c6f04a'; cap(); ctx.fill();
  // 軸の中を流れる、向きの印
  if (t) {
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath();
    for (let d = (t * 330) % 46; d < tip - head; d += 46) { const [x, y, a] = on(d), ax = Math.cos(a), ay = Math.sin(a); ctx.moveTo(x - ax * 6 - ay * -5, y - ay * 6 + ax * -5); ctx.lineTo(x, y); ctx.lineTo(x - ax * 6 - ay * 5, y - ay * 6 + ax * 5); }
    ctx.stroke();
  }
  ctx.restore();
}
// 予告と、丸まった玉・水面の針（攻撃の上・敵の下）
function warnDraw(ctx, e, w, g) {
  const n = e.nd, c = n.c;
  if (c && !(e.breakT > 0)) {
    if (c.k === 'volley' && c.A !== undefined && c.u < c.T) {
      const k = c.u / c.T;
      ctx.beginPath();
      for (let i = 0; i < c.m; i++) { const a = c.A + (i / c.m) * TAU, ax = Math.cos(a), ay = Math.sin(a); ctx.moveTo(e.x + ax * e.r, e.y + ay * e.r); ctx.lineTo(e.x + ax * 900, e.y + ay * 900); }
      ctx.globalAlpha = 0.35 + 0.65 * k;
      warnLine(ctx, VENOM, 1, w * (0.5 + 0.5 * k));
      ctx.globalAlpha = 1;
    }
    if (c.k === 'roll' && c.L) {
      // 転がる道筋：矢印が、跳ね返る所を通って先まで伸びていく。走り出したら、残りの道だけを薄く残す
      const L = c.L, end = L[L.length - 1], P = [c.go ? [e.x, e.y] : [L[0].x, L[0].y], ...L.slice(c.go ? c.s + 1 : 1).map((q) => [q.x, q.y]), [end.x + Math.cos(end.a) * end.len, end.y + Math.sin(end.a) * end.len]];
      rollArrow(ctx, P, c.go ? 1 : Math.min(1, c.t / (c.L[0].T * 0.55)), c.go ? 0.45 : 1, c.go ? 0 : c.t);
    }
    if (c.k === 'torch' && c.L) {
      if (!c.on) for (const L of c.L) drawBeamWarn(ctx, L, w);
      else {
        ctx.globalCompositeOperation = 'lighter';
        const hot = softSprite('#ff5a1f'), core = softSprite('#ffc04a');
        for (const L of c.L) for (let d = 10; d < L.len; d += 38) { const f = 0.75 + 0.25 * Math.sin(g.clock * 22 + d), R = L.w * (0.9 + 0.3 * f), x = L.x + Math.cos(L.a) * d, y = L.y + Math.sin(L.a) * d; ctx.globalAlpha = 0.65 * c.fire; ctx.drawImage(hot, x - R, y - R, R * 2, R * 2); ctx.globalAlpha = 0.8 * c.fire * f; ctx.drawImage(core, x - R * 0.45, y - R * 0.45, R * 0.9, R * 0.9); }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      }
    }
    if (c.k === 'sweep') {
      const [x, y] = at(e, SPOT.root), a = face(e) > 0 ? 0 : Math.PI, k = Math.min(1, c.t / SWEEP.T), fan = (R) => { ctx.beginPath(); ctx.moveTo(x, y); ctx.arc(x, y, R, a - SWEEP.half, a + SWEEP.half); ctx.closePath(); };
      ctx.fillStyle = '#000'; ctx.globalAlpha = 0.3; fan(SWEEP.R); ctx.fill();
      ctx.fillStyle = '#ff9a3d'; ctx.globalAlpha = 0.28 + 0.3 * k; fan(SWEEP.R * (0.3 + 0.7 * k)); ctx.fill();
      fan(SWEEP.R); warnLine(ctx, '#ff9a3d', 1, w); ctx.globalAlpha = 1;
    }
  }
  const P = [c, n.s].find((q) => q && q.k === 'pull' && q.L);
  if (P && !(e.breakT > 0)) {
    const k = Math.min(1, P.t / 0.95);
    ctx.setLineDash([10, 9]); ctx.lineDashOffset = P.t * 160;
    ctx.beginPath();
    for (const b of P.L) if (b.life > 0) { ctx.moveTo(b.x, b.y); ctx.lineTo(e.x, e.y); }
    ctx.globalAlpha = 0.35 + 0.5 * k; ctx.strokeStyle = VENOM; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = 1;
  }
  if (n.ball) {
    const s = enemySprite('peludaball', e.r, 0), b = s.box, pop = c && c.k === 'roll' && !c.go ? 1 + Math.sin(g.clock * 40) * 0.02 : 1;
    ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.beginPath(); ctx.ellipse(e.x, e.y + e.r * 1.15, e.r * 1.3, e.r * 0.4, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(n.rot || 0); ctx.scale(pop, pop); ctx.drawImage(s, b[0], b[1], b[2], b[3]);
    if (e.flash > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.35; ctx.drawImage(s, b[0], b[1], b[2], b[3]); }
    ctx.restore();
  }
  const f = n.fin;
  if (f && !f.sink) {
    // 水面に出た針の列と、V 字の波
    const ax = Math.cos(f.a), ay = Math.sin(f.a);
    ctx.strokeStyle = 'rgba(200,255,240,0.75)'; ctx.lineWidth = 3; ctx.beginPath();
    for (const s of [-1, 1]) for (const d of [0, 26]) { ctx.moveTo(f.x + ax * (30 - d), f.y + ay * (30 - d)); ctx.lineTo(f.x - ax * (52 + d) - ay * s * (46 + d * 0.4), f.y - ay * (52 + d) + ax * s * (46 + d * 0.4)); }
    ctx.stroke();
    ctx.fillStyle = 'rgba(4,40,36,0.7)'; ctx.beginPath(); ctx.ellipse(f.x, f.y, 44, 22, f.a, 0, TAU); ctx.fill();
    for (let i = -3; i <= 3; i++) { const x = f.x + ax * i * 11, y = f.y + ay * i * 11 + Math.sin(g.clock * 9 + i) * 2, h = 46 - Math.abs(i) * 7, t = -ax * 9; ctx.lineCap = 'round'; for (const [col, lw] of [['#0a0610', 9], ['#e8d8b0', 5]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + t, y - h); ctx.stroke(); } ctx.strokeStyle = VENOM; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + t * 0.6, y - h * 0.6); ctx.lineTo(x + t, y - h); ctx.stroke(); ctx.lineCap = 'butt'; }
  }
}
// 尾の弱点の印・目を回す星・尾の一薙ぎの跡
function over(ctx, g, e) {
  const n = e.nd, dt = Math.min(0.05, Math.max(0, g.clock - (n.ck ?? g.clock)));
  n.ck = g.clock;
  if (n.mode === 'cine' || n.mode === 'air' || !n.tail) return;
  if (!n.ball && !n.fin) {
    const [x, y] = at(e, SPOT.tail), hot = n.dizzy > 0, q = 0.5 + 0.5 * Math.sin(g.clock * (hot ? 11 : 5)), R = hot ? 62 : 44;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (hot ? 0.55 : 0.28) + 0.2 * q;
    ctx.drawImage(softSprite(GOLD), x - R, y - R, R * 2, R * 2);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // 戦い始めと、目を回している間だけ、弱点の印を出す
    n.tipT = Math.max(0, (n.tipT || 0) - dt);
    if (n.tipT > 0 || hot) {
      const b = y - 62 - Math.abs(Math.sin(g.clock * 6)) * 8;
      ctx.beginPath(); ctx.moveTo(x, b + 20); ctx.lineTo(x - 13, b + 2); ctx.lineTo(x, b + 7); ctx.lineTo(x + 13, b + 2); ctx.closePath();
      ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.stroke(); ctx.fillStyle = GOLD; ctx.fill();
      ctx.font = '700 21px "IBM Plex Sans JP", sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 5; ctx.strokeText('弱点', x, b - 6); ctx.fillText('弱点', x, b - 6);
    }
    if (hot) { const [hx, hy] = at(e, SPOT.head); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { const a = g.clock * 5 + (i / 3) * TAU; ctx.drawImage(starSprite('#ffe39a'), hx + Math.cos(a) * 30 - 13, hy + Math.sin(a) * 9 - 13, 26, 26); } ctx.globalCompositeOperation = 'source-over'; }
  }
  const s = n.slash;
  if (s) {
    // 三日月の跡が、上から下へ走る
    const k = Math.min(1, s.t / 0.16), a0 = s.a - s.s * SWEEP.half, a1 = a0 + s.s * SWEEP.half * 2 * k, fade = 1 - Math.max(0, (s.t - 0.12) / 0.23);
    ctx.globalCompositeOperation = 'lighter';
    for (const [col, lw, r] of [['#c08a1c', 46, 0.8], [GOLD, 26, 0.88], ['#fffbe0', 9, 0.96]]) { ctx.globalAlpha = fade * 0.8; ctx.strokeStyle = col; ctx.lineWidth = lw * fade; ctx.beginPath(); ctx.arc(s.x, s.y, SWEEP.R * r, Math.min(a0, a1), Math.max(a0, a1)); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
}
DRAGON.peluda = {
  glow: '#a8d84a', floor: ['92,140,40', '26,60,18'], wall: ['#4fae2a', '#d8f08a', '#ecffb8'],
  mouth: (e) => at(e, SPOT.mouth), decor: (z, v) => rubble('ark', z, v, 1), begin, fall, stop, over, under, warn: warnDraw,
  // 倒すと、尾が切れて飛ぶ
  die(g, e) { const [x, y] = at(e, SPOT.tail), s = face(e); g.duel.bits.push({ type: 'peludatail', r: e.r, x, y, vx: s * 120, vy: -380, a: 0, va: s * 4.5, f: s, t: 0 }); g.fx.burst(x, y, GOLD, 40, 520, 0.9, 15); },
  avoid(g, side, v) {
    const e = g.boss, n = e.nd, c = n.c, p = g.player;
    if (n.fin) { const d = Math.hypot(p.x - n.fin.x, p.y - n.fin.y) || 1; if (d < 170) { v[0] += ((p.x - n.fin.x) / d) * 0.3; v[1] += ((p.y - n.fin.y) / d) * 0.3; } }
    const P = [c, n.s].find((q) => q && q.k === 'pull' && q.L);
    if (P) for (const b of P.L) if (b.life > 0) side(b.x, b.y, Math.atan2(e.y - b.y, e.x - b.x), 22);
    if (!c) return;
    if (c.k === 'volley' && c.A !== undefined && c.u < c.T) { const q = Math.atan2(p.y - e.y, p.x - e.x), s = TAU / c.m, a = c.A + Math.round((q - c.A) / s) * s; side(e.x, e.y, a, 26); }
    if (c.k === 'roll' && c.L) for (let i = c.s; i < Math.min(c.L.length, c.s + 2); i++) { const L = c.L[i]; if (inBeam(p.x, p.y, L.x, L.y, L.a, L.len, L.w + 90, 0)) side(L.x, L.y, L.a, L.w / 2 + 42); }
    if (c.k === 'torch' && c.L) for (const L of c.L) side(L.x, L.y, L.a, L.w / 2 + 30);
    if (c.k === 'flow' && c.D) { v[0] -= c.D[0] * 0.4; v[1] -= c.D[1] * 0.4; }
    if (c.k === 'sweep') { const [x, y] = at(e, SPOT.root), d = Math.hypot(p.x - x, p.y - y) || 1; if (d < SWEEP.R + 40) { v[0] += ((p.x - x) / d) * 0.5; v[1] += ((p.y - y) / d) * 0.5; } }
  },
};
