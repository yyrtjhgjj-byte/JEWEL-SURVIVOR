// =====================================================================
//  赤い竜の第 2 形態の技（段ごとに 2 つ。js/draco.js の PLAN）。[ゲヘナ] はゲヘナ・ドラゴンの技の強化・変化
//   organ 七つの息 [火の息]：七つの頭が、七つの列へ火を吐く。燃えない列がいつも残る   tail 星を引き落とす尾：画面の三分の一に星が降る（12 章 4 節）
//   flood 洪水：口から水を川のように吐く。地の裂け目のまわりだけ、水が飲み込まれて助かる（15・16 節）。その間、天から雨の弾が降る
//   river 火の川 [横切る飛行・飛びかかり]：空へ上がって 3 回横切り、燃える筋を残して、元の場所へ落ちる
//   horns 十の角の光：角から 10 本の光が伸びて、ゆっくり回る   crowns 七つの冠：冠が飛んで来て、輪を撃つ
//   medley 七つの頭の技：第5章で倒した 7 体の竜の技を、頭が使う。2 本の炎の柱（間を動く）と、跳ね返る輪から始まり、ほかの技が重なる
//   wrath 七つの頭の大合唱：自機がまた小さくなり、七つの頭がそれぞれの色の弾を、縦の STG のように撃つ（いちばん最後の段の技）
//  冠を奪われた頭（n.lost）は、crowns と medley と wrath で働かない。どの技にも逃げ道があるかは tools/test/draco-escape.js で確かめる
// =====================================================================
import { TAU, rand, randi, pick, chance } from './util.js';
import { audio } from './audio.js';
import { softSprite, starSprite } from './render.js';
import { inBeam, drawBeamWarn, warnLine, hashRng } from './gimmick-kit.js';
import { turn, drawShadow } from './duel.js';
import { spine, headAt } from './neck.js';
import { bossPic } from './boss-art.js';
import { drawNeck } from './draco-body.js';
import { frame, mouthOf, topOf, imgs, view, now, smooth, RED, GOLD, EMBER } from './draco.js';
import { fireStg, tick, bounce } from './draco-stg.js';

// 頭ごとの色（左から：ズメイ・ペルーダ・ファフニール・ゲヘナ・ラードーン・オロチ・ニーズヘッグ）。弾の色の名前と、光の色
export const LAND = [{ c: 'violet', h: '#8f9bff' }, { c: 'lime', h: '#a8e05a' }, { c: 'gold', h: '#ffd24a' }, { c: 'fire', h: '#ff8a3d' }, { c: 'jade', h: '#4fd8c8' }, { c: 'red', h: '#ff5a4a' }, { c: 'ice', h: '#8fdcff' }];
// 1 拍（曲は 168 BPM）
const B = 60 / 168;
const ORGAN = { T: 1.1, door: 1.3, swap: 1.25, D: 0.44 }, TAIL = { T: 1.3, D: 1.05 }, FLOOD = { T: 1.6, run: 0.55, D: 1.35, R: 92 }, RIVER = { T: 0.95, G: 0.5, w: 124, burn: 1.7 }, RAYS = { T: 1.15, D: 4.4, w: 17, va: 0.155, r0: 176 };
// 第 2 形態の攻撃。1 発ごとの重さは、ここでまとめて決める
const POWER = 0.76;
const hurt = (g, e, k) => g.hurtPlayer(e.dmg * POWER * k, { src: 'draco' });
const lane = (F, i) => [F.x0 + (i / 7) * F.w, F.x0 + ((i + 1) / 7) * F.w];
const laneOf = (F, x) => Math.max(0, Math.min(6, Math.floor(((x - F.x0) / F.w) * 7)));
const alive = (n, i) => !n.lost.has(i);

// 列に火の柱を立てる。頭 i がその列を向いて、口に光をためる
function column(g, e, i, delay = 0, T = ORGAN.T) { const n = e.nd, F = frame(g); (n.lanes ||= []).push({ i, t: -delay, T, D: ORGAN.D, hit: false }); void F; }
// 節：いっぺんに燃える列を組にする（1 列ずつ順に燃やすと、隣り合う列の炎が重なって、逃げ道がなくなる）。返すのは、次の節までの秒数
const PHRASE = {
  // 1 列おき → 残りの列：はじめの炎が消えてから、消えた隣の列へ移る
  comb(g, e) { const o = laneOf(frame(g), g.player.x) % 2; for (let i = 0; i < 7; i++) column(g, e, i, i % 2 === o ? ORGAN.swap : 0); return ORGAN.T + ORGAN.swap + 0.55; },
  // 近くの 2 列だけ残す
  door(g, e) { const F = frame(g), w = F.w / 7, x = g.player.x, far = (k) => Math.max(F.x0 + k * w - x, x - (F.x0 + (k + 2) * w)), L = [0, 1, 2, 3, 4, 5].filter((k) => far(k) > 6 && far(k) < 128), k = pick(L); for (let i = 0; i < 7; i++) if (i !== k && i !== k + 1) column(g, e, i, 0, ORGAN.door); return ORGAN.door + 0.5; },
};

export const MOVES = {
  organ(g, e, c) {
    if (!c.Q) { c.Q = pick([['comb', 'door', 'door', 'comb', 'door'], ['door', 'comb', 'door', 'door', 'comb']]).slice(); c.at = 0.1; e.nd.roar = 0.7; audio.roar(0.5); }
    if (c.Q.length && c.t >= c.at) { const k = c.Q.shift(); c.at = c.t + PHRASE[k](g, e); audio.warning(); }
    return !c.Q.length && !e.nd.lanes.length;
  },
  // 1・2 回目は自機のいる所、3 回目は 2 か所いっしょに
  tail(g, e, c) {
    const n = e.nd, F = frame(g);
    if (c.i >= 3) return !n.thirds.length && c.t > c.at;
    if (c.t < (c.at ?? 0.1)) return false;
    const k = Math.max(0, Math.min(2, Math.floor(((g.player.x - F.x0) / F.w) * 3)));
    let L = [k];
    if (c.i === 2) { const safe = k === 1 ? pick([0, 2]) : 1; L = [0, 1, 2].filter((q) => q !== safe); }
    (n.thirds ||= []).push({ L, t: 0, T: TAIL.T + (c.i === 2 ? 0.25 : 0), D: TAIL.D, dir: chance(0.5) ? 1 : -1, S: L.flatMap((q) => Array.from({ length: 13 }, (_, i) => (i < 3 ? { q, big: true, x: F.x0 + ((q + rand(0.32, 0.68)) / 3) * F.w, y: F.y0 + ((i + rand(0.2, 0.8)) / 3) * F.h, at: 0.12 + i * 0.24, done: false } : { q, x: F.x0 + ((q + rand(0.06, 0.94)) / 3) * F.w, y: F.y0 + rand(0.02, 0.98) * F.h, at: rand(0, 0.72), done: false }))) });
    audio.warning(); n.roar = 0.5;
    c.i++; c.at = c.t + 2.5;
    return false;
  },
  flood(g, e, c) {
    const n = e.nd, F = frame(g), p = g.player;
    if (c.i >= 3) return !n.floods.length;
    if (c.t < (c.at ?? 0.1)) return false;
    // 裂け目：自機から少し離れた、縁に近すぎない所
    let x = p.x, y = p.y, best = -1;
    for (let q = 0; q < 26; q++) { const a = rand(TAU), d = rand(150, 285), u = p.x + Math.cos(a) * d, v = p.y + Math.sin(a) * d, k = Math.min(u - F.x0, F.x1 - u, v - F.y0, F.y1 - v); if (k > best) { best = k; x = u; y = v; } if (k > 108) break; }
    (n.floods ||= []).push({ x: Math.max(F.x0 + 74, Math.min(F.x1 - 74, x)), y: Math.max(F.y0 + 60, Math.min(F.y1 - 74, y)), t: 0, T: FLOOD.T, hit: false, sd: randi(1, 99) });
    audio.warning(); audio.thunder(); g.fx.shake(7); n.roar = 0.5;
    c.i++; c.at = c.t + 3.75;
    return false;
  },
  river(g, e, c, dt) {
    const n = e.nd, F = frame(g), p = g.player;
    // 飛び立つ
    if (c.t < 0.75) { if (!c.up) { c.up = true; n.beat = 1.6; audio.whoosh(); audio.roar(0.7); g.fx.shake(8); } n.lift = 980 * smooth(c.t / 0.75) ** 1.6; return false; }
    if (c.i < 3) {
      n.lift = 980;
      if (c.t >= 0.75 + c.i * 1.15) {
        const len = Math.hypot(F.w, F.h) * 1.7, a = (c.a = c.a === undefined ? rand(0.25, 0.7) + (chance(0.5) ? Math.PI / 2 : 0) : c.a + Math.PI / 3 + rand(-0.12, 0.12));
        (n.rivers ||= []).push({ x: p.x - Math.cos(a) * len / 2, y: p.y - Math.sin(a) * len / 2, a, len, w: RIVER.w * F.q, t: 0, T: RIVER.T, color: '#ff5a2a', hit: false, d: 0 });
        audio.warning(); c.i++;
      }
      return false;
    }
    // 元の場所へ落ちる
    const at = 0.75 + 3 * 1.15 + 0.7;
    if (c.t < at) return false;
    n.lift = 980 * (1 - Math.min(1, (c.t - at) / 0.32) ** 2);
    if (n.lift <= 0 && !c.down) {
      c.down = true; n.lift = 0;
      g.fx.shake(26); g.hooks.haptic(); audio.bomb(true);
      g.fx.ring(F.x, F.y + 120 * F.q, 20, 560, 0.6, '#ffd08a', 14); g.fx.burst(F.x, F.y + 120 * F.q, GOLD, 40, 560, 0.9, 14);
      const x = F.x, y = F.y + 130 * F.q, o = rand(TAU);
      for (let i = 0; i < 40; i++) fireStg(g, e, 'dot', 'fire', x, y, o + (i / 40) * TAU, 178);
      for (let i = 0; i < 26; i++) fireStg(g, e, 'orb', 'red', x, y, o + ((i + 0.5) / 26) * TAU, 116);
    }
    void dt;
    return c.down && c.t > at + 1.2;
  },
  horns(g, e, c, dt) {
    const n = e.nd, F = frame(g);
    if (!c.on) { c.on = true; n.rays = { t: 0, a0: 0, s: chance(0.5) ? 1 : -1, hit: 0 }; audio.warning(); n.roar = 0.6; }
    // 光のすき間に居座れないよう、まん中の頭がねらって撃つ
    c.f = (c.f ?? 1.6) - dt;
    if (c.f <= 0 && n.rays) { c.f = 1.05; const [x, y] = mouthOf(n, 3), a = Math.atan2(g.player.y - y, g.player.x - x); for (const k of [-0.2, 0, 0.2]) fireStg(g, e, 'orb', 'rose', x, y, a + k, 142); n.H[3].on = 0.3; n.H[3].glow = 0.7; audio.danmaku(2); }
    void F;
    return !n.rays;
  },
  crowns(g, e, c) {
    const n = e.nd, F = frame(g);
    if (!c.K) {
      c.K = [0, 1, 2, 3, 4, 5, 6].filter((i) => alive(n, i));
      if (!c.K.length) return true;
      const o = rand(TAU);
      n.crowns = { t: 0, rot: o, s: chance(0.5) ? 1 : -1, end: null, L: c.K.map((i, k) => { const [x, y] = topOf(n, i); return { i, k, x, y, x0: x, y0: y, sp: rand(TAU), shot: 0, pop: 0 }; }) };
      for (const i of c.K) n.H[i].crown = false;
      audio.clink(1); audio.whoosh();
    }
    const W = n.crowns, m = c.K.length;
    if (!W) return true;
    // 1 拍に 1 つずつ、2 周
    while (c.i < m * 2 && c.t >= 1.15 + c.i * B) {
      const o = W.L[c.i % m], a = Math.atan2(g.player.y - o.y, g.player.x - o.x), v = c.i < m ? 138 : 168, N = c.i < m ? 14 : 18;
      for (let i = 0; i < N; i++) fireStg(g, e, 'rice', LAND[o.i].c, o.x, o.y, a + ((i + 0.5) / N) * TAU, v);
      o.pop = 1; g.fx.ring(o.x, o.y, 8, 74, 0.3, LAND[o.i].h, 6); audio.bell(c.i % 7);
      c.i++;
    }
    if (c.i >= m * 2 && W.end === null && c.t > 1.15 + m * 2 * B + 0.4) W.end = 0;
    void F;
    return false;
  },
  medley(g, e, c) {
    const n = e.nd;
    if (!c.Q) { const mix = (l) => l.map((v) => [rand(), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); c.Q = [...mix([3, ...(alive(n, 2) || alive(n, 6) ? [2] : [])]), ...mix([0, 1, 4, 5].filter((i) => alive(n, i)))]; c.at = 0.2; }
    if (c.Q.length && c.t >= c.at) { const i = c.Q.shift(); c.at = c.t + 1.25; const o = { i, t: 0 }; (n.solos ||= []).push(o); if (i !== 2) n.H[i].col = LAND[i].h; SOLO[i].init(g, e, o); }
    // 働く頭がない：ひるんでいる間
    return !c.Q.length && !n.solos.length && c.t > 2.4;
  },
  // 12 拍ずつの 3 節：虹の波（音階のように左右へ流れる扇）→ 歯車（逆に回る渦のかみ合い）→ 七重の輪。おしまいに全部の頭がいっせいに
  wrath(g, e, c, dt) {
    const n = e.nd, p = g.player, H = [0, 1, 2, 3, 4, 5, 6].filter((i) => i === 3 || alive(n, i)), W = 12 * B, t = c.t - 0.9;
    const shot = (i, on = 0.2) => { const h = n.H[i]; h.on = on; h.glow = Math.max(h.glow, 0.75); h.col = LAND[i].h; return mouthOf(n, i); };
    if (!c.on) { c.on = true; c.r = rand(TAU); c.s = chance(0.5) ? 1 : -1; n.roar = 1.3; n.beat = 1; audio.roar(1); g.fx.shake(14); audio.warning(); }
    if (t < 0) return false;
    if (t < W) {
      tick(c, 'a', B / 2, dt, (i) => { const m = i % 12, k = c.s > 0 ? (m < 7 ? m : 12 - m) : 6 - (m < 7 ? m : 12 - m); if (!H.includes(k)) return; const [x, y] = shot(k); for (let j = -4; j <= 4; j++) fireStg(g, e, 'rice', LAND[k].c, x, y, Math.PI / 2 + j * 0.26 + 0.1 * Math.sin(i * 1.9), 176); audio.bell(k); });
      tick(c, 'b', B * 3, dt, () => { const [x, y] = shot(3), a = Math.atan2(p.y - y, p.x - x); for (const k of [-0.16, 0, 0.16]) fireStg(g, e, 'orb', 'rose', x, y, a + k, 176); audio.danmaku(2); }, B * 2);
      return false;
    }
    if (t < W * 2) {
      c.r += dt * 1.5;
      tick(c, 'd', 0.108, dt, (i) => { for (const k of [0, 6, 2, 4]) { if (!H.includes(k)) continue; const [x, y] = shot(k), s = k === 0 || k === 4 ? 1 : -1; for (let j = 0; j < 3; j++) fireStg(g, e, 'rice', LAND[k].c, x, y, s * c.r + (j / 3) * TAU + k, 158); } if (i % 2 === 0) audio.danmaku(1); });
      tick(c, 'e', B * 2, dt, () => { const [x, y] = shot(3); for (let i = 0; i < 15; i++) fireStg(g, e, 'orb', 'fire', x, y, Math.atan2(p.y - y, p.x - x) + ((i + 0.5) / 15) * TAU, 116); audio.danmaku(0); }, B * 1.5);
      return false;
    }
    if (t < W * 3) {
      tick(c, 'f', B, dt, (i) => { for (const k of [[0, 6], [1, 5], [2, 4], [3]][i % 4]) { if (!H.includes(k)) continue; const [x, y] = shot(k), N = k === 3 ? 26 : 19, a = Math.atan2(p.y - y, p.x - x); for (let j = 0; j < N; j++) fireStg(g, e, k === 3 ? 'star' : 'dot', LAND[k].c, x, y, a + ((j + 0.5) / N) * TAU, 160); g.fx.ring(x, y, 8, 80, 0.3, LAND[k].h, 6); } audio.organ([0, 2, 4, 6][i % 4]); g.fx.shake(3); });
      return false;
    }
    if (!c.end) { c.end = true; n.roar = 1.6; n.beat = 1.5; audio.roar(1); audio.thunder(); g.hooks.haptic(); g.fx.shake(22); for (const k of H) { const [x, y] = shot(k, 0.8); for (let j = 0; j < 17; j++) fireStg(g, e, 'star', LAND[k].c, x, y, (j / 17) * TAU + k * 0.4, 132); g.fx.ring(x, y, 10, 220, 0.5, LAND[k].h, 9); } }
    return t > W * 3 + 3;
  },
};

// ---------------------------------------------------------------- 七つの頭の技
const SOLO = [
  // ズメイ：自機を通る 3 本の雷
  { init(g, e, o) { const p = g.player, F = frame(g), len = Math.hypot(F.w, F.h) * 1.5, a = (o.a = rand(-0.5, 0.5) + Math.PI / 2 + (chance(0.5) ? 0.5 : -0.5)); o.L = [-1, 0, 1].map((k) => ({ x: p.x - Math.sin(a) * k * 138 - Math.cos(a) * len / 2, y: p.y + Math.cos(a) * k * 138 - Math.sin(a) * len / 2, a, len, w: 48, t: 0, T: 0.95, color: '#b8c0ff' })); audio.warning(); },
    step(g, e, o, dt) { for (const L of o.L) { L.t += dt; if (L.done || L.t < L.T) continue; L.done = true; const ax = Math.cos(L.a), ay = Math.sin(L.a); for (let i = 0; i < 5; i++) { const d0 = (i / 5) * L.len, d1 = ((i + 1) / 5) * L.len; g.fx.bolt(L.x + ax * d0, L.y + ay * d0, L.x + ax * d1, L.y + ay * d1, '#c8ceff', 0.3, 9); } audio.thunder(); g.fx.shake(6); e.nd.H[0].on = 0.3; if (inBeam(g.player.x, g.player.y, L.x, L.y, L.a, L.len, L.w, g.player.r * 0.6)) hurt(g, e, 0.85); } return o.t > 1.15; } },
  // ペルーダ：壁に刺さって、合図で戻ってくる針
  { init(g, e, o) { const [x, y] = mouthOf(e.nd, 1), a = Math.atan2(g.player.y - y, g.player.x - x); for (let i = 0; i < 17; i++) fireStg(g, e, 'rice', 'lime', x, y, a + (i - 8) * 0.13, 390, { stick: o }); e.nd.H[1].on = 0.5; audio.slash(); o.L = []; },
    step(g, e, o) { const A = g.duel.arena, [x, y] = mouthOf(e.nd, 1); for (const b of g.ebullets) if (b.stick === o) { if (!b.back && (b.x < A.x0 + 9 || b.x > A.x1 - 9 || b.y > A.y1 - 9 || b.y < A.y0 + 9)) { b.vx = b.vy = 0; b.x = Math.max(A.x0 + 9, Math.min(A.x1 - 9, b.x)); b.y = Math.max(A.y0 + 9, Math.min(A.y1 - 9, b.y)); } if (o.t > 2 && !b.back) { b.back = true; b.na = Math.atan2(y - b.y, x - b.x); b.vx = Math.cos(b.na) * 330; b.vy = Math.sin(b.na) * 330; } if (b.back && Math.hypot(b.x - x, b.y - y) < 30) b.life = 0; } if (o.t > 2 && !o.snd) { o.snd = true; audio.whoosh(); } return o.t > 4; } },
  // ファフニールとニーズヘッグ：2 つの首から黄色と青の輪が 4 回ずつ出て、囲いの左右と上の壁で跳ね返る（どちらかの冠を奪うと 1 色になる。撃つ首は毎回変わる）
  { init(g, e, o) { const n = e.nd, H = [0, 1, 2, 4, 5, 6].filter((i) => alive(n, i)).map((v) => [rand(), v]).sort((a, b) => a[0] - b[0]).map((q) => q[1]); o.L = [[2, 'gold', '#ffc21e'], [6, 'sky', '#3fb8ff']].filter(([i]) => alive(n, i)).map(([, c, h], k) => ({ i: H[k % H.length], c, h, at: [0, 1, 2, 3].map((j) => BOUNCE.T + (k + j * 2) * BOUNCE.gap), a: rand(TAU) })); audio.warning(); },
    step(g, e, o) {
      const n = e.nd;
      for (const q of o.L) {
        const h = n.H[q.i], [x, y] = mouthOf(n, q.i);
        if (q.at.length) { h.col = q.h; h.glow = Math.max(h.glow, Math.min(1, 0.3 + o.t / BOUNCE.T)); h.look = [g.player.x, g.player.y]; }
        while (q.at.length && o.t >= q.at[0]) { q.at.shift(); q.a += TAU / BOUNCE.n / 2; h.on = 0.35; h.kick = 1; for (let i = 0; i < BOUNCE.n; i++) fireStg(g, e, 'dot', q.c, x, y, q.a + (i / BOUNCE.n) * TAU, BOUNCE.v, { bounce: BOUNCE.k }); g.fx.ring(x, y, 8, 110, 0.35, q.h, 7); audio.danmaku(2); if (!q.at.length) h.look = null; }
      }
      return o.L.every((q) => !q.at.length);
    } },
  // ゲヘナ：2 本の炎の柱。口から扇の両端へ吐き続け、首をゆっくり振って戻す。柱の間を、いっしょに動く
  { init(g, e, o) { const p = g.player, [x, y] = mouthOf(e.nd, 3); o.a0 = o.a = Math.max(Math.PI / 2 - 0.55, Math.min(Math.PI / 2 + 0.55, Math.atan2(p.y - y, p.x - x))); o.x = x; o.y = y; o.s = Math.abs(o.a0 - Math.PI / 2) > 0.08 ? Math.sign(Math.PI / 2 - o.a0) : chance(0.5) ? 1 : -1; audio.warning(); },
    step(g, e, o, dt) {
      const p = g.player, h = e.nd.H[3], u = o.t - JET.T;
      [o.x, o.y] = mouthOf(e.nd, 3);
      h.glow = Math.max(h.glow, Math.min(1, o.t));
      if (u < 0) return false;
      if (!o.on) { o.on = true; h.kick = 1; audio.roar(0.6); g.fx.shake(10); }
      h.on = 0.2; o.a = o.a0 + o.s * JET.sway * (1 - Math.cos((u / JET.D) * TAU));
      o.n = (o.n || 0) - dt; if (o.n <= 0) { o.n = 0.3; audio.whoosh(); }
      for (const L of jets(o)) {
        if (Math.random() < 0.8) { const d = rand(40, L.len * 0.8), a = L.a + rand(-0.03, 0.03), v = rand(260, 620); g.fx.add(o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, Math.cos(a) * v, Math.sin(a) * v, 0.4, rand(14, 30), pick(['#ff5a1f', '#ff8a3d', '#ffd23d']), 'dot', { drag: 0.985 }); }
        if (!(o.cool > o.t) && u < JET.D && inBeam(p.x, p.y, L.x, L.y, L.a, reach(o), L.w * 0.8, p.r * 0.3)) { o.cool = o.t + 0.9; hurt(g, e, 1); }
      }
      return u > JET.D + 0.2;
    } },
  // ラードーン：回りながら広がる渦
  { init(g, e, o) { o.f = 0; o.a = rand(TAU); audio.roar(0.4); }, step(g, e, o, dt) { const [x, y] = mouthOf(e.nd, 4); o.f -= dt; e.nd.H[4].on = 0.2; while (o.f <= 0) { o.f += 0.075; o.a += 0.2; for (let i = 0; i < 4; i++) fireStg(g, e, 'dot', 'jade', x, y, o.a + (i / 4) * TAU, 168); audio.danmaku(1); } return o.t > 1.5; } },
  // ヤマタノオロチ：囲いの外から、左右の首が突き出す
  { init(g, e, o) { const A = g.duel.arena, F = frame(g), y = Math.max(F.y0 + 50, Math.min(F.y1 - 120, g.player.y)), d = y > (F.y0 + F.y1) / 2 ? -1 : 1; o.L = [{ s: 1, y }, { s: -1, y: y + d * 128 }].map((q, k) => ({ ...q, t: -k * 0.18, T: 0.95, hit: false, x: q.s > 0 ? A.x0 : A.x1 })); audio.warning(); },
    step(g, e, o, dt) { const p = g.player, A = g.duel.arena; for (const q of o.L) { const was = q.t; q.t += dt; if (was < q.T && q.t >= q.T) { audio.slash(); audio.roar(0.6); g.fx.shake(8); } const r = thrust(q); if (r > 0.05 && !q.hit && Math.abs(p.y - q.y) < 40 + p.r * 0.4 && (q.s > 0 ? p.x < A.x0 + r * (A.x1 - A.x0) * 0.94 : p.x > A.x1 - r * (A.x1 - A.x0) * 0.94)) { q.hit = true; hurt(g, e, 0.95); } } return o.t > 2.1; } },
];
// 洪水の間の雨：gap 1 発ごとの間隔、v 速さ、lean 傾き
const RAIN = { gap: 0.062, v: [195, 250], lean: 0.07 };
// 跳ね返る輪：T 始めの 1 発までの秒数、gap 次の輪まで、n 1 つの輪の弾の数、v 速さ、k 跳ね返る回数
const BOUNCE = { T: 0.9, gap: 0.42, n: 28, v: 180, k: 3 };
// 炎の柱：T 予告、D 吐き続ける秒数、fan 2 本の間の角度の半分、sway 首を振る角度の半分、w 太さ
const JET = { T: 1.2, D: 5.4, fan: 0.235, sway: 0.24, w: 52, len: 1300 };
const jets = (o) => [-1, 1].map((k) => ({ x: o.x, y: o.y, a: o.a + k * JET.fan, len: JET.len, w: JET.w, t: o.t, T: JET.T, color: '#ff7a4a' }));
// 炎の先が届いている長さ（吐き始めに伸びる）
const reach = (o) => JET.len * Math.min(1, Math.max(0, o.t - JET.T) / 0.3);
// 突き出した首の伸び（0〜1）
const thrust = (q) => { const u = q.t - q.T; return u < 0 ? 0 : u < 0.13 ? smooth(u / 0.13) : u < 0.45 ? 1 : 1 - smooth((u - 0.45) / 0.3); };

// ---------------------------------------------------------------- 毎コマ：出ている攻撃を進める
export function stepMoves(g, e, dt) {
  const n = e.nd, F = frame(g), p = g.player;
  for (const k of ['lanes', 'thirds', 'floods', 'rivers', 'solos']) n[k] ||= [];
  // 火の柱
  for (const L of n.lanes) {
    const was = L.t; L.t += dt;
    const h = n.H[L.i], [x0, x1] = lane(F, L.i);
    if (L.t > 0 && L.t < L.T + L.D) h.look = [(x0 + x1) / 2, F.y0 + 260];
    if (L.t > 0 && L.t < L.T) { h.glow = Math.max(h.glow, L.t / L.T); h.col = EMBER; }
    if (was < L.T && L.t >= L.T) { h.on = L.D; h.kick = 1; audio.organ(L.i); g.fx.shake(5); }
    if (L.t >= L.T && L.t < L.T + L.D) {
      if (Math.random() < 0.7) g.fx.add(rand(x0, x1), rand(F.y0, F.y1), rand(-40, 40), rand(100, 500), 0.4, rand(14, 32), pick(['#ff5a1f', '#ff8a3d', '#ffd23d']), 'dot');
      if (!L.hit && p.x > x0 + 7 && p.x < x1 - 7) { L.hit = true; hurt(g, e, 0.9); }
    }
  }
  n.lanes = n.lanes.filter((L) => L.t < L.T + L.D + 0.16);
  if (!n.lanes.length) for (const h of n.H) h.look = null;
  // 星の雨
  n.tl = null;
  for (const Q of n.thirds) {
    const was = Q.t; Q.t += dt;
    // 尾：その列の上へ伸びて、しなって引き落とす
    const mid = Q.L.reduce((a, q) => a + (q + 0.5) / 3, 0) / Q.L.length, k = smooth(Q.t / (Q.T * 0.6)), sw = smooth((Q.t - Q.T) / 0.3), A = g.duel.arena, tx = F.x0 + mid * F.w + (sw * 2 - 1) * 90 * Q.dir * (Q.L.length > 1 ? 2 : 1), ty = A.y0 + 26 + 190 * F.q * Math.sin(sw * Math.PI * 0.55), q = F.q, x = F.x, y = F.y;
    if (Q.t < Q.T + 0.55) { const z = Q.t < Q.T ? k : 1 - smooth((Q.t - Q.T - 0.3) / 0.25), R = [x + 250 * q, y - 196 * q], P = [R[0] + (tx - R[0]) * z, R[1] + (ty - R[1]) * z]; n.tl = spine([x + 70 * q, y + 96 * q], [x + 330 * q, y + 190 * q], [x + 380 * q - 120 * q * z, y - 300 * q], P, 10); }
    if (was < Q.T && Q.t >= Q.T) { audio.whoosh(); audio.roar(0.8); g.fx.shake(14); n.beat = 1; for (const s of n.stars) if (Q.L.includes(s.k)) { s.on = 0; s.off = 5; } }
    const u = Q.t - Q.T;
    if (u >= 0) {
      for (const s of Q.S) if (!s.done && u >= s.at + 0.2) {
        s.done = true; g.fx.ring(s.x, s.y, 6, s.big ? 92 : 52, 0.28, '#ffe6a0', s.big ? 9 : 6); g.fx.burst(s.x, s.y, GOLD, s.big ? 16 : 9, s.big ? 380 : 240, 0.45, 9); if (s.big || Math.random() < 0.6) audio.danmaku(4);
        // 大きい星は、落ちた瞬間に弾けて飛び散る
        if (s.big) { g.fx.shake(5); const a = rand(TAU); for (let i = 0; i < 7; i++) fireStg(g, e, 'star', 'gold', s.x, s.y, a + (i / 7) * TAU, 150); }
      }
      if (u > 0.12 && u < Q.D) { const k3 = Math.floor(((p.x - F.x0) / F.w) * 3), d = Math.min(p.x - (F.x0 + (k3 / 3) * F.w), F.x0 + ((k3 + 1) / 3) * F.w - p.x); if (Q.L.includes(k3) && d > 9) hurt(g, e, 0.85); }
    }
  }
  n.thirds = n.thirds.filter((Q) => Q.t < Q.T + Q.D + 0.3);
  // 洪水
  // 裂け目が開いてから水が引くまで、天から雨の弾が降る
  if (n.floods.some((W) => W.t < W.T + FLOOD.D)) { n.rain = (n.rain || 0) - dt; while (n.rain <= 0) { n.rain += RAIN.gap; const A = g.duel.arena; fireStg(g, e, 'rice', 'sky', rand(A.x0 + 6, A.x1 + 60), A.y0 - 60, Math.PI / 2 + RAIN.lean, rand(...RAIN.v)); } }
  for (const W of n.floods) {
    const was = W.t; W.t += dt;
    if (W.t > W.T - 0.35 && W.t < W.T + FLOOD.D) for (const i of [1, 2, 3, 4, 5]) { n.H[i].on = 0.1; n.H[i].glow = 0.5; n.H[i].col = '#4ac8ff'; }
    if (was < W.T && W.t >= W.T) { audio.splash(); audio.whoosh(); g.fx.shake(12); }
    const front = F.y0 - 90 + ((F.y1 + 160 - F.y0) * (W.t - W.T)) / FLOOD.run, d = Math.hypot(p.x - W.x, p.y - W.y);
    if (W.t > W.T && W.t < W.T + FLOOD.D && p.y < front && d > FLOOD.R - 3) { if (!W.hit) { W.hit = true; hurt(g, e, 1); } p.y += 60 * dt; }
    if (W.t > W.T && Math.random() < dt * 40) { const a = rand(TAU); g.fx.add(W.x + Math.cos(a) * FLOOD.R, W.y + Math.sin(a) * FLOOD.R * 0.94, -Math.cos(a) * 160, -Math.sin(a) * 150, 0.4, rand(6, 12), pick(['#bff4ff', '#ffffff', '#5ac8f0']), 'dot'); }
  }
  n.floods = n.floods.filter((W) => W.t < W.T + FLOOD.D + 0.55);
  // 火の川
  for (const L of n.rivers) {
    L.t += dt;
    const k = (L.t - L.T) / RIVER.G;
    if (k > 0 && !L.go) { L.go = true; audio.whoosh(); audio.roar(0.5); g.fx.shake(9); }
    if (k > 0 && k < 1.05) {
      while (L.d < k * L.len) { L.d += 92; const x = L.x + Math.cos(L.a) * L.d, y = L.y + Math.sin(L.a) * L.d; if (x > F.x0 && x < F.x1 && y > F.y0 - 30 && y < F.y1) for (const s of [-1, 1]) fireStg(g, e, 'rice', 'fire', x, y, L.a + s * Math.PI / 2, 118); }
      if (!L.hit && inBeam(p.x, p.y, L.x, L.y, L.a, L.len * Math.min(1, k), L.w, p.r * 0.5)) { L.hit = true; hurt(g, e, 1); }
    }
    // 燃える筋
    if (k >= 0.4 && L.t < L.T + RIVER.G + RIVER.burn && !L.hit && inBeam(p.x, p.y, L.x, L.y, L.a, L.len * Math.min(1, k), L.w * 0.74, 0)) { L.hit = true; hurt(g, e, 0.7); }
    if (k >= 1 && L.hit && !L.again) { L.again = true; L.hit = false; }
  }
  n.rivers = n.rivers.filter((L) => L.t < L.T + RIVER.G + RIVER.burn + 0.3);
  // 十の角の光
  if (n.rays) {
    const R = n.rays; R.t += dt; R.hit = Math.max(0, R.hit - dt);
    const u = R.t - RAYS.T;
    if (u > 0 && u - dt <= 0) { audio.thunder(); audio.organ(3); g.fx.shake(10); }
    if (u > 0) R.a0 += RAYS.va * R.s * dt * (u < RAYS.D / 2 ? 1 : -1.25);
    for (const i of [0, 1, 2, 3, 4, 5, 6]) n.H[i].glow = Math.max(n.H[i].glow, 0.3);
    if (u > 0.05 && u < RAYS.D && !R.hit) for (let i = 0; i < 10; i++) { const [x, y, a] = ray(F, R, i); if (inBeam(p.x, p.y, x, y, a, 1500, RAYS.w, p.r * 0.35)) { R.hit = 0.8; hurt(g, e, 0.8); break; } }
    if (u > RAYS.D + 0.25) n.rays = null;
  }
  // 七つの冠
  if (n.crowns) {
    const W = n.crowns; W.t += dt; W.rot += 0.17 * W.s * dt;
    if (W.end !== null) W.end += dt;
    const cx = F.x, cy = F.y0 + F.h * 0.5, k = smooth(W.t / 0.85), back = W.end === null ? 0 : smooth(W.end / 0.6);
    for (const o of W.L) {
      const a = W.rot + (o.k / W.L.length) * TAU, hx = cx + Math.cos(a) * F.w * 0.385, hy = cy + Math.sin(a) * F.h * 0.4, [tx, ty] = topOf(n, o.i);
      o.x = o.x0 + (hx - o.x0) * k; o.y = o.y0 + (hy - o.y0) * k; o.x += (tx - o.x) * back; o.y += (ty - o.y) * back;
      o.pop = Math.max(0, o.pop - dt * 3); o.hurt = Math.max(0, (o.hurt || 0) - dt);
      if (k > 0.98 && back < 0.05 && !o.hurt && Math.hypot(p.x - o.x, p.y - o.y) < 30) { o.hurt = 1; hurt(g, e, 0.7); }
    }
    if (back >= 1) { for (const o of W.L) n.H[o.i].crown = !n.lost.has(o.i); audio.clink(0.8); n.crowns = null; }
  }
  // 七つの頭の技
  for (const o of n.solos) { o.t += dt; const h = n.H[o.i]; if (o.i === 3) h.look = [o.x + Math.cos(o.a) * 400, o.y + Math.sin(o.a) * 400]; else if (o.i !== 2) { h.look = [p.x, p.y]; h.glow = Math.max(h.glow, o.t < 0.8 ? 0.7 : 0.2); } if (SOLO[o.i].step(g, e, o, dt)) o.done = true; }
  n.solos = n.solos.filter((o) => { if (o.done) n.H[o.i].look = null; return !o.done; });
  for (const b of g.ebullets) if (b.bounce > 0) bounce(g, b);
  // 弾の片づけ（囲いの外へ出たもの）
  const A = g.duel.arena;
  for (const b of g.ebullets) if (b.stg && !b.stick && (b.x < A.x0 - 26 || b.x > A.x1 + 26 || b.y > A.y1 + 26 || b.y < A.y0 - 70)) b.life = 0;
}
// 点 (x, y) にいたら、いま当たるか（stepMoves の当たりと同じ条件。逃げ道があるかを確かめるテストが使う。弾は別に見る）。
// 列の境目は、隣どうしが燃えていても細い隙間が当たらないが、見た目では分からないので、ここでは当たる側に数える
export function dangerAt(g, e, x, y) {
  const n = e.nd, F = frame(g), pr = g.player.r, on = (L, w, r, len = L.len) => inBeam(x, y, L.x, L.y, L.a, len, w, r);
  for (const L of n.lanes) { const [x0, x1] = lane(F, L.i); if (L.t >= L.T && L.t < L.T + L.D && x > x0 - 1 && x < x1 + 1) return true; }
  for (const Q of n.thirds) { const u = Q.t - Q.T, k = Math.floor(((x - F.x0) / F.w) * 3); if (u > 0.12 && u < Q.D && Q.L.includes(k)) return true; }
  for (const W of n.floods) if (W.t > W.T && W.t < W.T + FLOOD.D && y < F.y0 - 90 + ((F.y1 + 160 - F.y0) * (W.t - W.T)) / FLOOD.run && Math.hypot(x - W.x, y - W.y) > FLOOD.R - 3) return true;
  for (const L of n.rivers) { const k = (L.t - L.T) / RIVER.G; if (k > 0 && k < 1.05 && on(L, L.w, pr * 0.5, L.len * Math.min(1, k))) return true; if (k >= 0.4 && L.t < L.T + RIVER.G + RIVER.burn && on(L, L.w * 0.74, 0, L.len * Math.min(1, k))) return true; }
  if (n.rays) { const u = n.rays.t - RAYS.T; if (u > 0.05 && u < RAYS.D) for (let i = 0; i < 10; i++) { const [a, b, c] = ray(F, n.rays, i); if (inBeam(x, y, a, b, c, 1500, RAYS.w, pr * 0.35)) return true; } }
  if (n.crowns && n.crowns.t > 0.9 && n.crowns.end === null) for (const o of n.crowns.L) if (Math.hypot(x - o.x, y - o.y) < 30) return true;
  for (const o of n.solos) {
    if (o.i === 0) for (const L of o.L) if (L.t >= L.T - 1 / 60 && L.t < L.T + 1 / 60 && on(L, L.w, pr * 0.6)) return true;
    if (o.i === 3 && o.t > JET.T && o.t < JET.T + JET.D && jets(o).some((L) => inBeam(x, y, L.x, L.y, L.a, reach(o), L.w * 0.8, pr * 0.3))) return true;
    if (o.i === 5) for (const q of o.L) { const A = g.duel.arena, k = thrust(q); if (k > 0.05 && Math.abs(y - q.y) < 40 + pr * 0.4 && (q.s > 0 ? x < A.x0 + k * F.w * 0.94 : x > A.x1 - k * F.w * 0.94)) return true; }
  }
  return false;
}
// 光 i の始まりと向き。角のまわりの輪から、扇に伸びる
const ray = (F, R, i) => { const a = 0.13 + (i / 9) * (Math.PI - 0.26) + R.a0, r = RAYS.r0 * F.q; return [F.x + Math.cos(a) * r * 1.25, F.y - 30 * F.q + Math.sin(a) * r, a]; };
export function dropMoves(e) {
  const n = e.nd;
  for (const k of ['lanes', 'thirds', 'floods', 'rivers', 'solos']) n[k] = [];
  n.rays = null; n.tl = null;
  if (n.crowns) { for (const o of n.crowns.L) n.H[o.i].crown = !n.lost.has(o.i); n.crowns = null; }
  if (n.H) for (const h of n.H) { h.look = null; h.on = 0; }
}

// ---------------------------------------------------------------- 描く。layer 0 竜の下（予告・床）、1 竜の上（炎・水）
const chevrons = (ctx, x, y0, y1, t, col, w = 1) => { for (let i = 0; i < 6; i++) { const u = (i + ((t * 1.7) % 1)) / 6, y = y0 + (y1 - y0) * u; ctx.beginPath(); ctx.moveTo(x - 15, y - 8); ctx.lineTo(x, y + 8); ctx.lineTo(x + 15, y - 8); ctx.lineJoin = 'round'; warnLine(ctx, col, Math.sin(u * Math.PI) ** 0.7, w); } };
export function warnMoves(ctx, g, e, w, layer) {
  const n = e.nd, F = frame(g), A = g.duel.arena, T = now(g);
  if (!n.lanes) return;
  if (!layer) {
    for (const L of n.lanes) if (L.t > 0 && L.t < L.T) { const [x0, x1] = lane(F, L.i), k = L.t / L.T; ctx.fillStyle = RED; ctx.globalAlpha = 0.12 + 0.2 * k; ctx.fillRect(x0, F.y0 - 40, x1 - x0, F.y1 - F.y0 + 40); ctx.globalAlpha = 0.24; ctx.fillRect(x0, F.y0 - 40, x1 - x0, (F.y1 - F.y0 + 40) * k); ctx.globalAlpha = 1; for (const x of [x0 + 2, x1 - 2]) { ctx.beginPath(); ctx.moveTo(x, F.y0 - 40); ctx.lineTo(x, F.y1); warnLine(ctx, '#ff7a4a', 1, w * 0.7); } chevrons(ctx, (x0 + x1) / 2, F.y0, F.y1, L.t, '#ffc09a', 0.9); }
    for (const Q of n.thirds) if (Q.t < Q.T) for (const q of Q.L) { const x0 = F.x0 + (q / 3) * F.w, W = F.w / 3, k = Q.t / Q.T; ctx.fillStyle = GOLD; ctx.globalAlpha = 0.1 + 0.12 * k; ctx.fillRect(x0, A.y0, W, A.y1 - A.y0); ctx.globalAlpha = 0.2; ctx.fillRect(x0, A.y0, W, (A.y1 - A.y0) * k); ctx.globalAlpha = 1; for (const x of [x0 + 2, x0 + W - 2]) { ctx.beginPath(); ctx.moveTo(x, A.y0); ctx.lineTo(x, A.y1); warnLine(ctx, '#ffe09a', 1, w * 0.7); } for (const u of [0.25, 0.75]) chevrons(ctx, x0 + W * u, F.y0, F.y1, Q.t + u, '#fff0c0', 0.9); for (const s of Q.S) if (s.big && s.q === q) { const z = 22 + 5 * Math.sin(T * 12 + s.at * 9); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.5 + 0.5 * k; ctx.drawImage(softSprite(GOLD), s.x - z * 1.5, s.y - z * 1.5, z * 3, z * 3); ctx.drawImage(starSprite('#fff4c8'), s.x - z, s.y - z, z * 2, z * 2); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; } }
    for (const W of n.floods) drawFlood(ctx, g, F, A, W, w);
    for (const L of n.rivers) { if (L.t < L.T) drawBeamWarn(ctx, L, w); else drawBurn(ctx, L, T); }
    for (const o of n.solos) { if (o.i === 0) for (const L of o.L) if (!L.done) drawBeamWarn(ctx, L, w); if (o.i === 3 && o.t < JET.T) for (const L of jets(o)) drawBeamWarn(ctx, L, w); if (o.i === 5) for (const q of o.L) if (q.t > -0.2 && q.t < q.T) { const k = Math.max(0, q.t / q.T); ctx.fillStyle = '#ff5a4a'; ctx.globalAlpha = 0.12 + 0.2 * k; ctx.fillRect(A.x0, q.y - 44, F.w, 88); ctx.globalAlpha = 0.25; ctx.fillRect(q.s > 0 ? A.x0 : A.x1 - F.w * k, q.y - 44, F.w * k, 88); ctx.globalAlpha = 1; for (const y of [q.y - 43, q.y + 43]) { ctx.beginPath(); ctx.moveTo(A.x0, y); ctx.lineTo(A.x1, y); warnLine(ctx, '#ff9a8a', 1, w * 0.7); } for (let i = 0; i < 5; i++) { const u = (i + ((q.t * 1.8 + 1) % 1)) / 5, x = q.s > 0 ? A.x0 + u * F.w : A.x1 - u * F.w; ctx.beginPath(); ctx.moveTo(x - 9 * q.s, q.y - 16); ctx.lineTo(x + 9 * q.s, q.y); ctx.lineTo(x - 9 * q.s, q.y + 16); warnLine(ctx, '#ffd0c8', Math.sin(u * Math.PI) ** 0.7, 1); } } }
    if (n.rays && n.rays.t < RAYS.T) for (let i = 0; i < 10; i++) { const [x, y, a] = ray(F, n.rays, i); drawBeamWarn(ctx, { x, y, a, len: 1300, w: RAYS.w, t: n.rays.t, T: RAYS.T, color: '#ffb43a' }, w * 0.8); }
    return;
  }
  // 横切る影
  for (const L of n.rivers) { const k = (L.t - L.T) / RIVER.G; if (k > 0 && k < 1.1) { const x = L.x + Math.cos(L.a) * L.len * k, y = L.y + Math.sin(L.a) * L.len * k; drawShadow(ctx, 'draco', x, y, 520 * F.q, L.a, 0.85); } }
  // 火の柱
  for (const L of n.lanes) if (L.t >= L.T) { const [x0, x1] = lane(F, L.i), m = mouthOf(n, L.i), u = (L.t - L.T) / L.D; flame(ctx, m, x0, x1, F.y0 - 24, F.y1 + 20, T, Math.min(1, u * 9) * (1 - smooth((u - 0.8) / 0.55)), L.i); }
  if (n.rays && n.rays.t >= RAYS.T) drawRays(ctx, g, n, F, T);
  // 炎の柱
  for (const o of n.solos) if (o.i === 3 && o.t > JET.T) for (const L of jets(o)) drawBurn(ctx, L, T, reach(o) / JET.len, Math.min(1, Math.max(0, JET.T + JET.D + 0.2 - o.t) / 0.25));
  // 突き出す首
  for (const o of n.solos) if (o.i === 5) for (const q of o.L) { const r = thrust(q); if (r <= 0.02 || !imgs()) continue; const V = view(g), xs = q.s > 0 ? A.x0 - 60 : A.x1 + 60, xe = q.s > 0 ? A.x0 + r * F.w * 0.8 : A.x1 - r * F.w * 0.8, L = spine([xs, q.y + 26], [xs + q.s * 60, q.y - 26], [xe - q.s * 90, q.y + 10], [xe, q.y], 9), I = imgs(), a = q.s > 0 ? 0 : Math.PI; ctx.save(); drawThrust(ctx, I, L, a, F.q, V); ctx.restore(); }
}
// 囲いの外から来る首（横を向いた頭）
function drawThrust(ctx, I, L, a, q, V) {
  const i = 1; drawNeck(ctx, { ...I, belly: I.back }, i, L, q * 1.5, V);
  headAt(ctx, I.head[3], [L[L.length - 1][0], L[L.length - 1][1], a], [0.628, 0.566], Math.PI, 300 * q, Math.cos(a) > 0, V);
  headAt(ctx, I.crown[2], [L[L.length - 1][0], L[L.length - 1][1], a], [0.628, 0.566], Math.PI, 300 * q, Math.cos(a) > 0, V);
}
// 火の柱：口から出て、列いっぱいに広がって下まで届く
function flame(ctx, m, x0, x1, y0, y1, T, k, sd) {
  if (k <= 0) return;
  const cx = (x0 + x1) / 2, W = (x1 - x0) / 2, N = 16;
  ctx.globalCompositeOperation = 'lighter';
  for (const [w, c, a] of [[1.12, '#c81a06', 0.75], [0.86, '#ff6a14', 0.8], [0.56, '#ffc040', 0.85], [0.26, '#fffbe0', 0.95]]) {
    ctx.beginPath();
    const edge = (s, j) => { const u = j / N, y = y0 + (y1 - y0) * u; return [cx + s * W * w * k * (0.86 + 0.14 * Math.sin(y * 0.034 - T * 26 + sd * 2 + s + w * 5)), y]; };
    ctx.moveTo(m[0] - 9 * w * k, m[1]); ctx.quadraticCurveTo(m[0] - 14 * w * k, (m[1] + y0) / 2, ...edge(-1, 0));
    for (let j = 1; j <= N; j++) ctx.lineTo(...edge(-1, j));
    for (let j = N; j >= 0; j--) ctx.lineTo(...edge(1, j));
    ctx.quadraticCurveTo(m[0] + 14 * w * k, (m[1] + y0) / 2, m[0] + 9 * w * k, m[1]);
    ctx.closePath(); ctx.globalAlpha = a * k; ctx.fillStyle = c; ctx.fill();
  }
  const R = 60 * k; ctx.globalAlpha = k; ctx.drawImage(softSprite('#fff0c0'), m[0] - R, m[1] - R, R * 2, R * 2);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// 燃える筋
function drawBurn(ctx, L, T, k = Math.min(1, (L.t - L.T) / RIVER.G), al = Math.min(1, (L.T + RIVER.G + RIVER.burn + 0.3 - L.t) / 0.5)) {
  const len = L.len * k;
  ctx.save(); ctx.translate(L.x, L.y); ctx.rotate(L.a); ctx.globalCompositeOperation = 'lighter';
  for (const [w, c, a] of [[1, '#a81404', 0.6], [0.68, '#ff5a10', 0.6], [0.36, '#ffc84a', 0.7]]) { ctx.globalAlpha = a * al; ctx.fillStyle = c; ctx.beginPath(); const N = 30, f = (s, i) => [(i / N) * len, s * L.w * 0.5 * w * (0.8 + 0.2 * Math.sin(i * 1.9 + T * 13 + s * 2 + w * 9))]; for (let i = 0; i <= N; i++) ctx.lineTo(...f(-1, i)); for (let i = N; i >= 0; i--) ctx.lineTo(...f(1, i)); ctx.closePath(); ctx.fill(); }
  ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// 十の角の光
function drawRays(ctx, g, n, F, T) {
  const u = n.rays.t - RAYS.T, k = Math.min(1, u / 0.12) * Math.min(1, Math.max(0, RAYS.D + 0.25 - u) / 0.25);
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) {
    const [x, y, a] = ray(F, n.rays, i), ex = x + Math.cos(a) * 1300, ey = y + Math.sin(a) * 1300, w = RAYS.w * k * (0.92 + 0.08 * Math.sin(T * 40 + i));
    for (const [m, c, al] of [[2.5, '#c81a10', 0.34], [1.35, '#ff7a1c', 0.7], [0.62, '#fff4c8', 1]]) { ctx.globalAlpha = al * k; ctx.strokeStyle = c; ctx.lineWidth = w * m; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke(); }
    ctx.globalAlpha = k; const R = 26 * F.q; ctx.drawImage(starSprite('#ffe6a0'), x - R, y - R, R * 2, R * 2);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'butt'; void g;
}
// 洪水：助かる円の外を、水が埋める
function drawFlood(ctx, g, F, A, W, w) {
  const R = FLOOD.R, T = now(g), u = W.t - W.T, hole = () => { ctx.moveTo(W.x + R, W.y); ctx.arc(W.x, W.y, R, 0, TAU, true); };
  if (u < 0) {
    const k = Math.min(1, W.t / 0.3), p = W.t / W.T;
    ctx.beginPath(); ctx.rect(A.x0, A.y0, F.w, A.y1 - A.y0); hole(); ctx.fillStyle = '#1a7ac8'; ctx.globalAlpha = (0.14 + 0.16 * p) * k; ctx.fill('evenodd'); ctx.globalAlpha = 1;
    // 裂け目へ集まる矢印
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, d = R + 26 + 74 * (1 - ((W.t * 1.5 + i * 0.13) % 1)), x = W.x + Math.cos(a) * d, y = W.y + Math.sin(a) * d; ctx.beginPath(); for (const s of [-1, 0, 1]) ctx.lineTo(x + Math.cos(a) * (s ? 11 : -3) - Math.sin(a) * s * 11, y + Math.sin(a) * (s ? 11 : -3) + Math.cos(a) * s * 11); warnLine(ctx, '#dffaff', k * Math.sin(((d - R - 26) / 74) * Math.PI) ** 0.6 || 0, 1.05); }
  } else {
    const al = 1 - smooth((u - FLOOD.D) / 0.5), y = Math.min(A.y1 + 30, F.y0 - 90 + ((F.y1 + 160 - F.y0) * u) / FLOOD.run);
    ctx.save(); ctx.beginPath(); ctx.rect(A.x0, A.y0, F.w, A.y1 - A.y0); hole(); ctx.clip('evenodd');
    ctx.globalAlpha = al * 0.9; const G = ctx.createLinearGradient(0, A.y0, 0, y); G.addColorStop(0, '#04182e'); G.addColorStop(0.7, '#0c4a78'); G.addColorStop(1, '#2a9ad0'); ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(A.x0, A.y0); ctx.lineTo(A.x1, A.y0); for (let i = 20; i >= 0; i--) ctx.lineTo(A.x0 + (i / 20) * F.w, y + Math.sin(i * 1.1 + T * 11) * 11); ctx.closePath(); ctx.fill();
    // 流れの筋と、先の泡
    ctx.lineCap = 'round'; for (let i = 0; i < 46; i++) { const r = (i * 0.618) % 1, x = A.x0 + r * F.w, yy = A.y0 + ((i * 197 + T * 1500) % (A.y1 - A.y0 + 200)) - 100; if (yy > y) continue; ctx.strokeStyle = i % 3 ? 'rgba(120,210,250,0.5)' : 'rgba(230,250,255,0.75)'; ctx.lineWidth = 2 + (i % 3); ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x, yy + 60 + 40 * r); ctx.stroke(); }
    ctx.strokeStyle = '#f0fdff'; ctx.lineWidth = 9; ctx.beginPath(); for (let i = 0; i <= 20; i++) ctx.lineTo(A.x0 + (i / 20) * F.w, y + Math.sin(i * 1.1 + T * 11) * 11); ctx.stroke();
    ctx.restore(); ctx.globalAlpha = 1;
    // 飲み込まれる渦
    ctx.globalAlpha = al; for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + T * 3.4; ctx.strokeStyle = i % 2 ? 'rgba(190,240,255,0.85)' : 'rgba(80,180,230,0.8)'; ctx.lineWidth = 5; ctx.beginPath(); for (let j = 0; j <= 7; j++) { const d = R * (1.02 - j * 0.085), b = a + j * 0.16; ctx.lineTo(W.x + Math.cos(b) * d, W.y + Math.sin(b) * d); } ctx.stroke(); } ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  }
  // 裂け目
  const k = smooth(W.t / 0.35) * (1 - smooth((u - FLOOD.D - 0.1) / 0.45)), r = hashRng(W.sd, 5, 2);
  ctx.save(); ctx.translate(W.x, W.y); ctx.scale(k, k); ctx.lineCap = ctx.lineJoin = 'round';
  // 横に裂けた口と、そこから走るひび
  for (let i = 0; i < 8; i++) { let a = (i / 8) * TAU + r() * 0.4, x = Math.cos(a) * 34, y = Math.sin(a) * 14; const L = [[x, y]]; for (let m = 0; m < 3; m++) { a += (r() - 0.5) * 0.8; x += Math.cos(a) * 15; y += Math.sin(a) * 12; L.push([x, y]); } for (const [lw, c] of [[8, '#050104'], [3, '#ff8a3a'], [1.2, '#ffe0a0']]) { ctx.beginPath(); L.forEach(([u, v]) => ctx.lineTo(u, v)); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.stroke(); } }
  ctx.beginPath(); const P = Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * TAU, c = Math.cos(a); return [c * (56 + r() * 5), Math.sin(a) * (24 + r() * 6) * (1 - 0.55 * c * c)]; }); P.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.strokeStyle = '#ff8a3a'; ctx.lineWidth = 6; ctx.stroke(); ctx.fillStyle = '#030002'; ctx.fill(); ctx.strokeStyle = '#ffd08a'; ctx.lineWidth = 1.8; ctx.stroke(); ctx.lineCap = 'butt'; ctx.restore();
  if (u < FLOOD.D) { ctx.beginPath(); ctx.arc(W.x, W.y, R, 0, TAU); ctx.setLineDash([12, 9]); ctx.lineDashOffset = -T * 40; warnLine(ctx, '#ffffff', 1, 1.1); ctx.setLineDash([]); ctx.lineDashOffset = 0; }
  void w;
}
// 飛んでくる冠の絵（正面の冠の絵から切り抜く）
const CUT = [0.374, 0.17, 0.252, 0.232];
export function drawCrown(ctx, x, y, S, a = 0, al = 1) {
  const im = bossPic('dracocrown', 1);
  if (!im) return;
  const w = im.naturalWidth;
  ctx.save(); ctx.globalAlpha = al; ctx.translate(x, y); ctx.rotate(a); ctx.drawImage(im, CUT[0] * w, CUT[1] * w, CUT[2] * w, CUT[3] * w, -S / 2, -S * 0.46, S, S * 0.92); ctx.restore();
}
// 自機より上：落ちてくる星・飛ぶ冠
export function overMoves(ctx, g, e) {
  const n = e.nd, F = frame(g), T = now(g);
  if (!n.lanes) return;
  const fall = (x, y, k, S) => { if (k <= 0 || k >= 1) return; const h = (1 - k) * 620, px = x + h * 0.16, py = y - h; ctx.globalCompositeOperation = 'lighter'; const G = ctx.createLinearGradient(px + 20, py - 130, px, py); G.addColorStop(0, 'rgba(255,190,90,0)'); G.addColorStop(1, 'rgba(255,236,170,0.9)'); ctx.strokeStyle = G; ctx.lineWidth = S * 0.34; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(px + 20, py - 130); ctx.lineTo(px, py); ctx.stroke(); ctx.drawImage(softSprite(GOLD), px - S * 1.5, py - S * 1.5, S * 3, S * 3); ctx.drawImage(starSprite('#ffffff'), px - S, py - S, S * 2, S * 2); ctx.globalCompositeOperation = 'source-over'; ctx.lineCap = 'butt'; };
  for (const Q of n.thirds) for (const s of Q.S) if (!s.done) fall(s.x, s.y, (Q.t - Q.T - s.at) / 0.2, s.big ? 44 : 26);
  if (n.crowns) for (const o of n.crowns.L) { const S = (94 + 20 * o.pop) * F.q, h = LAND[o.i].h; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.8 + 0.2 * o.pop; ctx.drawImage(softSprite(h), o.x - S, o.y - S, S * 2, S * 2); ctx.drawImage(softSprite('#fff0b0'), o.x - S * 0.5, o.y - S * 0.5, S, S); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; drawCrown(ctx, o.x, o.y, S, Math.sin(T * 3 + o.sp) * 0.2); }
}

// ---------------------------------------------------------------- 自動プレイ
export function avoidMoves(g, e, side, v) {
  const n = e.nd, F = frame(g), p = g.player;
  if (!n.lanes) return;
  const to = (x, y, f) => { const d = Math.hypot(x - p.x, y - p.y) || 1; v[0] += ((x - p.x) / d) * f; v[1] += ((y - p.y) / d) * f; };
  const hot = new Set(n.lanes.filter((L) => L.t > -0.1 && L.t < L.T + L.D).map((L) => L.i)), l = laneOf(F, p.x);
  if (hot.has(l)) { let b = -1; for (let i = 0; i < 7; i++) if (!hot.has(i) && (b < 0 || Math.abs(i - l) < Math.abs(b - l))) b = i; if (b < 0) { const s = n.lanes.filter((L) => L.t > 0).sort((a, c) => a.t - c.t)[0]; b = s ? s.i : l; } const x = (lane(F, b)[0] + lane(F, b)[1]) / 2; v[0] += Math.sign(x - p.x) * 0.6; }
  for (const Q of n.thirds) if (Q.t < Q.T + Q.D) { const k = Math.floor(((p.x - F.x0) / F.w) * 3); if (Q.L.includes(k)) { const ok = [0, 1, 2].filter((q) => !Q.L.includes(q)).sort((a, b) => Math.abs(a - k) - Math.abs(b - k))[0]; v[0] += Math.sign(F.x0 + ((ok + 0.5) / 3) * F.w - p.x) * 0.6; } }
  for (const W of n.floods) if (W.t < W.T + FLOOD.D && Math.hypot(p.x - W.x, p.y - W.y) > 36) to(W.x, W.y, 0.7);
  for (const L of n.rivers) side(L.x, L.y, L.a, L.w / 2 + 34);
  for (const o of n.solos) { if (o.i === 0) for (const L of o.L) if (!L.done) side(L.x, L.y, L.a, L.w / 2 + 34); if (o.i === 3) { const d = Math.hypot(p.x - o.x, p.y - o.y), k = turn(Math.atan2(p.y - o.y, p.x - o.x), o.a); if (Math.abs(k) < JET.fan + 0.1 && Math.abs(k) > 0.05) v[0] += Math.sign(o.x + Math.cos(o.a) * d - p.x) * Math.min(0.6, Math.abs(k) * 4); else for (const L of jets(o)) side(L.x, L.y, L.a, L.w / 2 + 34); } if (o.i === 5) for (const q of o.L) if (q.t < q.T + 0.5) side(F.x0, q.y, 0, 76); }
  if (n.rays) { let b = null, bd = 1e9; for (let i = 0; i < 10; i++) { const [x, y, a] = ray(F, n.rays, i), d = -(p.x - x) * Math.sin(a) + (p.y - y) * Math.cos(a); if (Math.abs(d) < bd) { bd = Math.abs(d); b = [a, d]; } } if (b && bd < 46) { const s = b[1] < 0 ? -1 : 1; v[0] += -Math.sin(b[0]) * s * 0.4; v[1] += Math.cos(b[0]) * s * 0.4; } }
  if (n.crowns) for (const o of n.crowns.L) { const d = Math.hypot(p.x - o.x, p.y - o.y); if (d < 90) { v[0] += ((p.x - o.x) / (d || 1)) * 0.3; v[1] += ((p.y - o.y) / (d || 1)) * 0.3; } }
}
