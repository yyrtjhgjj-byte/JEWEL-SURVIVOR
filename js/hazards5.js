// 第5章の仕掛け：残り時間・瓦礫・金の宝箱と、竜ごとの箱の仕掛け（三つぞろい・二つから一つ・呪い・林檎・酒樽・ラタトスク・七つの星）
// nest（お通しの竜）：3 分のカウントダウン。瓦礫の上にとどまると金の宝箱が出て、開けると中身は運しだい、代わりに残り時間が飛ぶ。
// 0 になると竜が来て、一対一になる（duel.js）
import { TAU, rand, randi, pick, weightedPick, imgUrl } from './util.js';
import { GEAR_COLORS, WIN_ROLLS, winGear } from './gear-core.js';
import { spriteOf, bakedArt, softSprite, starSprite } from './render.js';
import { audio } from './audio.js';
import { paintGoldBox, paintTaru, inBeam, minions } from './gimmick-kit.js';
import { CURSE } from './fafnir.js';
import { reach, lane, drawNeck } from './ladon.js';
import { SAKE, strike } from './orochi.js';
import { ALLY } from './nidhogg.js';
import { DRAGON, heap, drawShadow, wing, turn, skin } from './duel.js';
import { rubble, dust, gold } from './rubble.js';
import { tutStart, tutStep, tutDraw } from './nest-tut.js';

const NEST_BOT = 4;
const NEST_SET = {
  dig: 2.2,        // 掘り終わるまでの秒数
  cost: [10, 5],   // 箱を開けると飛ぶ秒数：1 個目、そのあと 1 個ごとに増える分
  roll: 0.9,       // 数字が飛ぶのにかける秒数
  reel: 1.15,      // 中身が決まるまでの秒数
  rush: 2.5,       // 残り時間が 0 になったあと、残りの中身を決める速さ
  xp: 4,           // 経験値の倍率
};
const nestCost = (n) => NEST_SET.cost[0] + NEST_SET.cost[1] * n;

// 金の宝箱の中身。w は出やすさ
const LOOTS = [
  { id: 'coin', w: 18, t: 'コイン', c: '#ffd24a', k: 0 },
  { id: 'up3', w: 30, t: '強化 ×3', c: '#8fd0ff', k: 0 },
  { id: 'lv3', w: 18, t: 'レベル +3', c: '#7dffb0', k: 1 },
  { id: 'up6', w: 15, t: '強化 ×6', c: '#c99bff', k: 1 },
  { id: 'fever', w: 8, t: 'FEVER', c: '#ff8ad8', k: 2 },
  { id: 'evo', w: 8, t: '進化', c: '#ffb33a', k: 2 },
  { id: 'jack', w: 3, t: 'JACKPOT', c: '#ffffff', k: 3 },
];
const ID = Object.fromEntries(LOOTS.map((l) => [l.id, l]));
const rubKey = (o) => `${Math.round(o.x)},${Math.round(o.y)}`;
// 中身 id で止まるリール
function spin(id) {
  const list = [];
  for (let i = 0; i < 16; i++) { let q; do q = pick(LOOTS).id; while (q === list[list.length - 1]); list.push(q); }
  if (list[list.length - 1] === id) list.pop();
  list.push(id);
  return { t: 0, pos: 0, list, id, done: false };
}
const canEvo = (g) => g.weapons.some((w) => !w.evolved);

// 七つの地（stage.lands）：瓦礫が、これまでに戦った 7 体の竜の地のもの（見た目だけ。箱はどれも同じ）。瓦礫 o・箱 b・リール R の home がどの地か（landOf で引く。ほかのステージでは、ステージの定義をそのまま返す）
const LANDS = ['river', 'ark', 'heath', 'stone', 'garden', 'izumo', 'hvergelmir'].map((rubble) => ({ rubble }));
const landOf = (g, o) => (g.stage.lands ? LANDS[(o && o.home) ?? 3] : g.stage);
// 七つの星（stage.lands）：箱を開けると、竜の尾が払い落とした星が 7 つ、北斗七星の形に落ちてくる。消える前に拾った数だけ強化、7 つ全部で JACKPOT。
// s.stars の 1 組 = { t 秒数, T 拾える秒数, n 拾った数, end 終わってからの秒数（−1 は拾っている間）, L 星 [{ x, y, on 落ちたか, got 拾ってからの秒数（−1 はまだ） }] }
// P 北斗七星の形（柄の先から、ひしゃくの口まで。中心が原点）、k 大きさの幅、at・gap・fall 落ち始め・1 つごとのずれ・落ちるのにかける秒数、slack 落ちきってから拾える時間（柄の先から口まで走り抜ける時間の何倍か。箱を開けるほど短い）、get 触れたと見なす距離（自機の半径を足す）、
// hit・elite 落ちた所の雑魚を倒す広さと、エリートへのダメージ（最大 HP の割合）、clear はじめに自機から離す距離
const STAR = { P: [[-12.2, 6.3], [-8.9, 0.7], [-4.7, -0.4], [0.6, -1.4], [3.6, 1.9], [10.9, -0.8], [10.7, -6.2]], k: [11.5, 16], at: 0.35, gap: 0.09, fall: 0.4, slack: [1.5, 1.35, 1.2, 1.1], get: 26, hit: 78, elite: 0.35, clear: 58 };
const STAR_ON = STAR.at + STAR.gap * 6 + STAR.fall;
function starfall(h) {
  const g = h.g, p = g.player, W = g.viewW * 0.5 - 38, up = g.viewH * 0.3, dn = g.viewH * 0.36;
  let best = null, bs = -Infinity;
  // 画面に収まり、自機のすぐそばに 1 つも落ちない置き方を選ぶ
  for (let i = 0; i < 60 && bs < 0; i++) {
    const a = rand(TAU), m = i % 2 ? 1 : -1, c = Math.cos(a), s = Math.sin(a), Q = STAR.P.map(([x, y]) => [x * c - y * m * s, x * s + y * m * c]), xs = Q.map((q) => q[0]), ys = Q.map((q) => q[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.max(STAR.k[0], Math.min(STAR.k[1], (W * 2) / (x1 - x0), (up + dn) / (y1 - y0)));
    const lx = -W - x0 * k, hx = W - x1 * k, ly = -up - y0 * k, hy = dn - y1 * k, ox = lx < hx ? rand(lx, hx) : (lx + hx) / 2, oy = ly < hy ? rand(ly, hy) : (ly + hy) / 2, L = Q.map((q) => [q[0] * k + ox, q[1] * k + oy]);
    const near = Math.min(...L.map(([x, y]) => Math.hypot(x, y))), out = Math.max(0, ...L.map(([x, y]) => Math.max(Math.abs(x) - W, -up - y, y - dn))), v = Math.min(0, near - STAR.clear) - out;
    if (v > bs) { bs = v; best = L; }
  }
  // 柄の先と口のうち、自機に近い方から落とす
  if (Math.hypot(...best[6]) < Math.hypot(...best[0])) best.reverse();
  const way = best.reduce((d, q, i) => d + (i ? Math.hypot(q[0] - best[i - 1][0], q[1] - best[i - 1][1]) : Math.hypot(...q)), 0), T = (way / (150 * g.stats.moveSpeed)) * (STAR.slack[h.s.opens - 1] ?? STAR.slack[3]);
  h.s.stars.push({ t: 0, T, n: 0, end: -1, L: best.map(([x, y]) => ({ x: p.x + x, y: p.y + y, on: false, got: -1 })) });
  audio.whoosh();
}
function stepStars(h, dt) {
  const g = h.g, s = h.s, p = g.player;
  // 途中保存で拾いかけだった分
  if (s.due) { const n = s.due; s.due = 0; g.hooks.lootLines(g, give(g, `up${n}`)); }
  for (const S of s.stars) {
    // 初めての説明を出すまでは、消え始めない
    S.t = s.starTip ? Math.min(S.t + dt, STAR_ON + 0.05) : S.t + dt;
    if (S.end >= 0) { S.end += dt; for (const q of S.L) if (q.got >= 0) q.got += dt; continue; }
    S.L.forEach((q, i) => {
      if (!q.on && S.t >= STAR.at + i * STAR.gap + STAR.fall) {
        q.on = true;
        g.fx.ring(q.x, q.y, 8, STAR.hit * 1.1, 0.32, '#ffd24a', 7);
        g.fx.burst(q.x, q.y, '#fff0b0', 14, 300, 0.5, 10);
        g.fx.shake(4);
        audio.taiko(0.6);
        const L = [];
        for (const e of minions(g)) if (e.ai !== 'thief' && !e.wall && !e.segs && !(e.charmT > 0) && (e.x - q.x) ** 2 + (e.y - q.y) ** 2 < (STAR.hit + e.r) ** 2) L.push(e);
        for (const e of L) if (e.elite) g.damage(e, e.maxHp * STAR.elite, { wid: null, fixed: true }); else g.kill(e, null);
      }
      if (q.got >= 0) { q.got += dt; return; }
      if (!q.on || (p.x - q.x) ** 2 + (p.y - q.y) ** 2 > (p.r + STAR.get) ** 2) return;
      q.got = 0; S.n++;
      audio.bell(S.n - 1);
      g.fx.ring(q.x, q.y, 6, 54 + S.n * 9, 0.35, '#ffe9a0', 5);
      g.fx.burst(q.x, q.y, '#ffd24a', 10 + S.n * 2, 260, 0.5, 9);
      g.fx.text(q.x, q.y - 30, `${S.n}`, { size: 26 + S.n * 3, color: '#ffe07a', stroke: 'rgba(60,20,0,0.95)', life: 0.8, vy: -30, crit: true, pri: true });
    });
    if (S.n < 7 && S.t < STAR_ON + S.T) continue;
    S.end = 0;
    if (!S.n) continue;
    const all = S.n === 7;
    g.hooks.lootLines(g, give(g, all ? 'jack' : `up${S.n}`));
    g.fx.text(p.x, p.y - 60, all ? 'JACKPOT' : `強化 ×${S.n}`, { size: all ? 40 : 26, color: all ? '#ffffff' : '#8fd0ff', stroke: all ? 'rgba(150,60,0,0.95)' : 'rgba(0,20,50,0.95)', life: all ? 1.6 : 1.1, vy: -20, crit: true, pri: true });
    if (all) { audio.slotJackpot(); g.fx.confetti(p.x, p.y, 90, 520); g.fx.shake(12); g.hooks.haptic(); for (const q of S.L) g.fx.ring(q.x, q.y, 10, 120, 0.5, '#ffd24a', 8); } else audio.slotLine(1);
  }
  s.stars = s.stars.filter((S) => S.end < 0.9);
}
// 落ちてきた星の絵：金の五角星。面ごとに明るさを変える
const fallenStar = (z) => bakedArt('neststar', 24, z, (x) => {
  const V = Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 8 : 18; return [Math.cos(a) * r, Math.sin(a) * r]; }), path = () => { x.beginPath(); V.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); };
  x.lineJoin = 'round';
  for (const [w, c] of [[8, '#1a0a02'], [4.6, '#fff6d8']]) { path(); x.lineWidth = w; x.strokeStyle = c; x.stroke(); }
  V.forEach(([a, b], i) => { const [c, d] = V[(i + 1) % 10]; x.beginPath(); x.moveTo(0, 0); x.lineTo(a, b); x.lineTo(c, d); x.closePath(); x.fillStyle = i % 2 ? '#f2a81e' : '#ffe07a'; x.fill(); x.lineWidth = 0.6; x.strokeStyle = x.fillStyle; x.stroke(); });
  x.fillStyle = 'rgba(255,255,255,0.75)'; x.beginPath(); x.ellipse(-3.4, -5.4, 3.2, 1.8, -0.7, 0, TAU); x.fill();
});
// 星座の線（床）
function drawStarLines(h, ctx) {
  for (const S of h.s.stars) {
    const al = S.end < 0 ? 1 : Math.max(0, 1 - S.end / 0.9), all = S.n === 7;
    ctx.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = S.L[i], b = S.L[i + 1], lit = a.got >= 0 && b.got >= 0;
      if (!b.on || (S.end >= 0 && !lit)) continue;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      if (lit) { ctx.globalCompositeOperation = 'lighter'; for (const [w, c, k] of [[all ? 18 : 12, '#ff9a2a', 0.4], [5, '#ffe9a0', 0.95]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.globalAlpha = al * k; ctx.stroke(); } ctx.globalCompositeOperation = 'source-over'; } else { ctx.setLineDash([3, 10]); ctx.lineDashOffset = -h.t * 34; ctx.lineWidth = 3; ctx.strokeStyle = '#ffe9b0'; ctx.globalAlpha = 0.6 * al; ctx.stroke(); ctx.setLineDash([]); }
    }
    ctx.globalAlpha = 1; ctx.lineCap = 'butt';
  }
}
function drawStars(h, ctx) {
  const g = h.g, c = fallenStar(g.zoom * g.dpr);
  for (const S of h.s.stars) {
    const left = STAR_ON + S.T - S.t;
    S.L.forEach((q, i) => {
      const u = (S.t - STAR.at - i * STAR.gap) / STAR.fall;
      if (u <= 0) return;
      if (!q.on) {
        // 落ちてくる：右上から、尾を引いて
        const e = Math.min(1, u) ** 1.6, x = q.x + 250 * (1 - e), y = q.y - 520 * (1 - e), G = ctx.createLinearGradient(x, y, x + 82, y - 170);
        G.addColorStop(0, 'rgba(255,236,170,0.95)'); G.addColorStop(1, 'rgba(255,150,40,0)');
        ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(x - 11, y - 5); ctx.lineTo(x + 82, y - 170); ctx.lineTo(x + 11, y + 5); ctx.closePath(); ctx.fill(); ctx.drawImage(softSprite('#ffd24a'), x - 44, y - 44, 88, 88); ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(c, x - c.half, y - c.half, c.half * 2, c.half * 2);
        return;
      }
      if (q.got >= 0) {
        // 拾ったあと：小さい光だけ残る
        const r = 13 * (S.end < 0 ? 1 : Math.max(0, 1 - S.end / 0.9)) + 26 * Math.max(0, 1 - q.got / 0.25);
        ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(starSprite('#fff0b0'), q.x - r, q.y - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over';
        return;
      }
      if (S.end >= 0) { const k = 1 - S.end / 0.35; if (k > 0) { ctx.globalAlpha = k; ctx.drawImage(c, q.x - c.half * k, q.y - c.half * k, c.half * 2 * k, c.half * 2 * k); ctx.globalAlpha = 1; } return; }
      const a = Math.min(1, S.t - STAR.at - i * STAR.gap - STAR.fall), pop = 1 + 0.5 * Math.max(0, 1 - a / 0.16), L = c.half * 1.15 * pop, off = left < 1.2 && Math.floor(left * 9) % 2;
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(q.x, q.y + 20, 17, 5.5, 0, 0, TAU); ctx.fill();
      ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.75; ctx.drawImage(softSprite('#ffc23a'), q.x - 46, q.y - 46, 92, 92); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      // 消えるまでの残り
      const v = Math.max(0, Math.min(1, left / S.T));
      ctx.beginPath(); ctx.arc(q.x, q.y, 29, -Math.PI / 2, -Math.PI / 2 + TAU * v); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.stroke(); ctx.lineWidth = 3.2; ctx.strokeStyle = left < 1.2 ? '#ff7a5a' : '#ffd24a'; ctx.stroke();
      ctx.globalAlpha = off ? 0.35 : 1; ctx.save(); ctx.translate(q.x, q.y - 2 + Math.sin(h.t * 5 + i) * 2.5); ctx.rotate(Math.sin(h.t * 2.4 + i * 1.3) * 0.2); ctx.drawImage(c, -L, -L, L * 2, L * 2); ctx.restore(); ctx.globalAlpha = 1;
    });
  }
}

// 針の獣（stage.pair）：瓦礫 1 つから箱が 2 つ出て、中身が先に見える。片方を開けると、もう片方は川に流される（方舟に乗れるのは片方だけ）。
// 箱の pick が、上で回っている中身（止まるまで開かない）、wash が流されてからの秒数
const PAIR = { fan: 1.26, d: 112 };
function stepPicks(h, dt) {
  for (const b of h.s.boxes) {
    const R = b.pick;
    if (!R || R.done || !b.land) continue;
    R.t += dt;
    const u = Math.min(1, R.t / NEST_SET.reel), pos = (R.list.length - 1) * (1 - (1 - u) ** 2.6);
    if (Math.floor(pos + 0.5) !== Math.floor(R.pos + 0.5)) audio.slotTick(Math.floor(pos) % 8);
    R.pos = pos;
    if (u >= 1) { R.done = true; R.t = 0; const k = ID[R.id].k; if (k === 0) audio.slotStop(2); else if (k === 1) audio.slotLine(1); else audio.slotBig(); }
  }
}
// 川の竜（stage.trio）：瓦礫 1 つから箱が 3 つ出る。箱を 1 つ開けるとスピンが 1 回増え、スピン 1 回で枠が左から 1 つ埋まる。
// 枠 3 つのうち 2 つそろうとスピン +1、3 つそろうと JACKPOT。3 つ埋まったら、次のスピンは空の枠から（ユーザーの指定：残りの回数を枠の右に出し、もう 1 回はそこに足す）
// s.slot = { got 枠の中身, left 残りのスピン, num 画面に出している残りの数, add・up 増えた数と増えてからの秒数, gap 次に回り始めるまで, t 最後に止まってからの秒数, hit そろった知らせ { id, n 数, t 秒数 } }
// n 枠の数、fan・d 箱の散らばり方、show 止まったあとに見せておく秒数、wait 増えた数を見せてから回り始めるまで、orb そろった枠から残りの数へ光が届くまで
const TRIO = { n: 3, fan: 0.78, d: 112, show: 2.6, wait: 0.3, orb: 0.42 };
function settle(h, R) {
  const g = h.g, S = h.s.slot;
  if (!R.slot) return [];
  S.got.push(R.id);
  S.t = 0;
  const n = S.got.filter((q) => q === R.id).length;
  if (n < 2) return [];
  S.hit = { id: R.id, n, t: 0 };
  audio.slotBig();
  g.fx.shake(7);
  if (n < TRIO.n) { S.left++; return []; }
  audio.slotJackpot(); g.fx.confetti(g.player.x, g.player.y, 90, 520);
  return give(g, 'jack');
}

// 中身を渡す。返すのは、宝箱と同じ形の一覧（頭の上に出す）
function give(g, id) {
  const p = g.player, items = [];
  const ups = (n) => {
    const coins = g.coins, r = g.rollChest(false, 0, n);
    g.coins = coins;
    items.push(...r.items.filter((c) => c.type !== 'coins'));
  };
  const evo = (w) => {
    w.level = 8;
    const c = { type: 'evo', id: w.id };
    g.applyChoice(c);
    items.unshift(c);
  };
  if (id === 'coin' || id === 'jack') for (let i = 0; i < (id === 'jack' ? 60 : 34); i++) g.dropPickup('coin', p.x + rand(-30, 30), p.y + rand(-30, 30), randi(4, 9));
  if (id.startsWith('up')) ups(+id.slice(2));
  if (id === 'lv3') for (let i = 0; i < 3; i++) g.addLevel();
  if (id === 'fever') g.startFever();
  if (id === 'evo') evo(pick(g.weapons.filter((w) => !w.evolved)));
  if (id === 'jack') { for (const w of g.weapons) if (!w.evolved) evo(w); ups(6); }
  return items;
}

// 黄金の竜（stage.curse）：箱の中身が 2 倍になる代わりに、開けた数（s.curse）だけ竜の HP と攻撃力が上がる
const again = (g, id) => {
  if (id !== 'fever') return give(g, id === 'evo' && !canEvo(g) ? 'up6' : id);
  g.feverT = g.feverDur *= 2;
  return [];
};
// 呪いの箱：黒鉄の帯と、にらむ赤い目の付いた金の箱
function cursedBox(z) {
  return bakedArt('nestcurse', 32, z, (x) => {
    paintGoldBox(x);
    x.save(); x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(0, -20, 0, 20); g.addColorStop(0, 'rgba(70,0,30,0.15)'); g.addColorStop(1, 'rgba(50,0,40,0.6)'); x.fillStyle = g; x.fillRect(-40, -40, 80, 80); x.restore();
    x.lineJoin = 'round';
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 13, -17); x.lineTo(s * 17, -16); x.lineTo(s * 16, 17); x.lineTo(s * 12, 17); x.closePath(); x.fillStyle = '#2a2632'; x.fill(); x.lineWidth = 1.6; x.strokeStyle = '#08060a'; x.stroke(); for (const y of [-11, 3, 12]) { x.fillStyle = '#b8b0c4'; x.beginPath(); x.arc(s * 14.4, y, 1.3, 0, TAU); x.fill(); } }
    x.beginPath(); x.moveTo(-10, 1); x.quadraticCurveTo(0, -9, 10, 1); x.quadraticCurveTo(0, 10, -10, 1); x.closePath(); x.fillStyle = '#ff2a3a'; x.fill(); x.lineWidth = 2; x.strokeStyle = '#1a0206'; x.stroke();
    x.beginPath(); x.ellipse(0, 1, 1.9, 5, 0, 0, TAU); x.fillStyle = '#12020a'; x.fill(); x.beginPath(); x.arc(-3, -1.6, 1.2, 0, TAU); x.fillStyle = '#fff'; x.fill();
  });
}

// 番人の竜（stage.steal）：箱の代わりに黄金の林檎。後の実ほど中身が良い（続けるかを確率で考えさせる形は、3 分には重い。ユーザーの感想）。
// 取ると、木から番人の首が予告つきで噛みついてくる。避けると、同じ木に次の実（b.tier）がなる。噛まれたらその木は終わり
// 原典：アトラスの娘たちが林檎をもぎ続けるので、女神が番人として大蛇を置いた（ヒュギーヌス『天文詩』2 巻 3 章）
const STEAL = [{ k: 0 }, { k: 1, t: '良い実', c: '#7dffb0' }, { k: 2, t: '極上の実', c: '#ff8ad8' }, { k: 3, t: 'JACKPOT', c: '#ffffff' }];
// 噛みつき：n 首の数と T 予告の秒数（1 つ目・2 つ目・3 つ目を取ったとき）、fan 首どうしの角度、len 届く長さ、hurt 最大 HP に対するダメージ、B 突き出す・当たる・伸びきっている・戻る秒数
const GUARD = { n: [1, 3, 5], T: [1.15, 1.1, 1.05], fan: 0.44, len: 280, hurt: 0.15, w: 50, B: { out: 0.12, hit: 0.2, stay: 0.42, back: 0.32 } };
const APPLE_AURA = ['#ffc84a', '#6fffb0', '#ff7ad8', '#ffffff'];
function goldApple(z) {
  return bakedArt('nestapple', 32, z, (x) => { x.save(); x.translate(-4, -17); x.rotate(-0.5); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-9, -9, -20, -4); x.quadraticCurveTo(-10, 5, 0, 0); x.fillStyle = '#38905a'; x.fill(); x.lineWidth = 1.6; x.strokeStyle = '#06200f'; x.stroke(); x.restore(); gold(x, 0, 3, 17); });
}
// 中身を選ぶ：low 以上のものから
const loot = (g, low) => weightedPick(LOOTS.filter((l) => l.k >= low && (l.id !== 'evo' || canEvo(g))), (l) => l.w).id;
// 次の実がなる。o：もとの木の場所。木のまわりのうち、自機から少しだけ離れた所
function regrow(h, o, tier) {
  if (tier >= STEAL.length) return;
  const p = h.g.player;
  let to = null, best = -Infinity;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, x = o.x + Math.cos(a) * 74, y = o.y + Math.sin(a) * 60, v = -Math.abs(Math.hypot(x - p.x, y - p.y) - 88); if (v > best) { best = v; to = [x, y]; } }
  h.s.boxes.push({ x: o.x, y: o.y, x0: o.x, y0: o.y, x1: to[0], y1: to[1], t: 0, set: 0, tier, src: { x: o.x, y: o.y } });
}
// 番人が噛みついてくる。tier：いま取った実
function guard(h, o, tier) {
  const n = GUARD.n[tier], p = h.g.player, dx = p.x - o.x, dy = p.y - o.y, a = Math.hypot(dx, dy) < 8 ? rand(TAU) : Math.atan2(dy, dx);
  if (!n) return;
  h.s.guards.push({ x: o.x, y: o.y, a, tier, hit: false, grown: false, N: Array.from({ length: n }, (_, i) => ({ a: a + (i - (n - 1) / 2) * GUARD.fan, len: GUARD.len, t: 0, T: GUARD.T[tier], s: rand(TAU), B: GUARD.B })) });
  audio.warning();
}
function stepGuards(h, dt) {
  const g = h.g, s = h.s, p = g.player;
  for (const G of s.guards) {
    const q0 = G.N[0], was = q0.t, B = GUARD.B;
    for (const q of G.N) q.t += dt;
    if (was < q0.T && q0.t >= q0.T) { audio.whoosh(); audio.clink(0.9); g.fx.shake(4); }
    const u = q0.t - q0.T;
    if (u >= 0 && u < B.hit && !G.hit && G.N.some((q) => inBeam(p.x, p.y, G.x, G.y, q.a, q.len * reach(q) + 20, GUARD.w * 0.78, p.r * 0.5))) {
      G.hit = true;
      g.hurtPlayer(p.maxHp * GUARD.hurt, { src: 'ladon' });
      g.fx.text(p.x, p.y - 46, '噛まれた', { size: 24, color: '#ff6a5a', stroke: 'rgba(40,0,0,0.9)', life: 1.2, vy: -26, crit: true, pri: true });
      g.fx.shake(14);
      g.hooks.haptic();
      audio.roar(1);
    }
    if (u >= B.hit && !G.hit && !G.grown && !s.wait) { G.grown = true; regrow(h, G, G.tier + 1); g.fx.ring(G.x, G.y, 10, 90, 0.4, APPLE_AURA[G.tier + 1], 6); g.fx.burst(G.x, G.y, APPLE_AURA[G.tier + 1], 18, 260, 0.6, 11); audio.clink(0.4 + G.tier * 0.3); }
  }
  s.guards = s.guards.filter((G) => G.N[0].t < G.N[0].T + GUARD.B.out + GUARD.B.stay + GUARD.B.back);
}
// 八岐の大蛇（stage.brew）：箱の代わりに酒樽。割ると、中身のほかに酒がこぼれ、匂いにつられた雑魚が集まって酔いつぶれる。しばらくすると十拳剣が落ちて、まとめて斬る。
// 開けた数だけ、竜との戦いで首を斬るダメージが増える（orochi.js の SAKE）。「酔わせて、斬る」という戦い方を、道中で先に見せる形。
// つられた雑魚は敵の一覧から外して、酒だまりの客（P.E）として持つ：弾は当たらず、狙われず、触れても痛くない。斬られるときに戻して倒す。
// r 酒だまりの大きさ、pull 匂いの届く所、T 斬られるまでの秒数、v 寄ってくる速さ、n・grow つられて来る雑魚の数と、開けるたびに増える分、cap 1 つの酒だまりに寄る数、elite エリートへのダメージ（最大 HP の割合）、sweep 端から端まで斬る秒数
const BREW = { r: 146, pull: 470, T: 2.6, v: 330, n: 18, grow: 6, cap: 54, elite: 0.35, sweep: 0.24 };
export const vatsFor = (opens) => Math.min(SAKE.max, opens);
function pour(h, b) {
  const g = h.g, s = h.s, P = { x: b.x, y: b.y, t: 0, E: [], H: [], a: rand(-0.35, 0.35), n: 0 }, W = g.wave()[1];
  s.pools.push(P);
  // 鏡開き：ふたが割れて、酒と金箔が飛び散る
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + rand(0.4); g.fx.add(b.x, b.y - 14, Math.cos(a) * rand(120, 280), Math.sin(a) * 120 - rand(160, 320), 0.9, rand(8, 14), pick(['#f0cc94', '#c89a58']), 'conf', { g: 760, drag: 0.98 }); }
  for (let i = 0; i < 40; i++) { const a = rand(TAU), v = rand(60, 330); g.fx.add(b.x, b.y - 10, Math.cos(a) * v, Math.sin(a) * v * 0.6 - rand(60, 240), rand(0.5, 1), rand(5, 13), pick(['#ffffff', '#fff6e0', '#eadcb4', '#ffd24a']), 'dot', { g: 700, drag: 0.98 }); }
  audio.taiko(1); audio.splash();
  if (g.enemies.length > 280) return;
  for (let i = 0, n = BREW.n + BREW.grow * (s.opens - 1); i < n; i++) { const a = (i / n) * TAU + rand(-0.1, 0.1), d = rand(390, 520); invite(P, g.spawnEnemy(pick(W), b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, { soft: true })); }
  g.enemies = g.enemies.filter((e) => e.alive);
}
// 客にする：酒だまりの中の決まった場所へ、1 匹ずつ
function invite(P, e) {
  // 先に来た客からいちばん離れた、あいている所を選ぶ
  let best = null, bs = -1;
  for (let i = 0; i < 9; i++) { const q = rand(TAU), R = BREW.r * 0.94 * Math.sqrt(Math.random()), x = P.x + Math.cos(q) * R, y = P.y + Math.sin(q) * R * 0.86; let d = 1e9; for (const o of P.E) d = Math.min(d, (o.tx - x) ** 2 + (o.ty - y) ** 2); if (d > bs) { bs = d; best = [x, y]; } }
  e.alive = false;
  P.E.push({ e, x: e.x, y: e.y, tx: best[0], ty: best[1], t: 0, down: -1, side: P.E.length % 2 ? 1 : -1, done: false });
}
function stepPools(h, dt) {
  const g = h.g, s = h.s;
  if (!s.pools.length) return;
  let took = false;
  for (const e of minions(g)) {
    if (e.ai === 'thief' || e.wall || e.segs || e.charmT > 0) continue;
    let bd = BREW.pull ** 2, best = null;
    for (const P of s.pools) { if (P.t > BREW.T - 1.7 || P.E.length >= BREW.cap) continue; const d = (e.x - P.x) ** 2 + (e.y - P.y) ** 2; if (d < bd) { bd = d; best = P; } }
    if (best) { invite(best, e); took = true; }
  }
  if (took) g.enemies = g.enemies.filter((e) => e.alive);
  for (const P of s.pools) {
    if (P.t < BREW.T - 0.68 && P.t + dt >= BREW.T - 0.68 && P.E.length) audio.clink(0.9);
    P.t += dt;
    for (const o of P.E) {
      if (o.done) continue;
      o.t += dt;
      if (o.down >= 0) o.down += dt; else {
        const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy), v = Math.max(BREW.v, o.e.speed * 1.8) * dt;
        if (d > v) { o.x += (dx / d) * v; o.y += (dy / d) * v; } else { o.x = o.tx; o.y = o.ty; o.down = 0; for (let i = 0; i < 3; i++) g.fx.add(o.x, o.y + 6, rand(-90, 90), rand(-150, -50), 0.4, rand(4, 8), pick(['#ffffff', '#f4e6bc']), 'dot', { g: 520 }); }
      }
    }
    if (P.t < BREW.T) continue;
    if (!P.cut) { P.cut = true; g.fx.ring(P.x, P.y, 20, BREW.r * 1.8, 0.35, '#ffffff', 10); g.fx.shake(8 + Math.min(12, P.E.length * 0.2)); g.hooks.haptic(); audio.slash(); audio.taiko(1); }
    // 端から端へ、順に斬られていく
    const c = Math.cos(P.a), q = Math.sin(P.a), at = ((P.t - BREW.T) / BREW.sweep) * 2 - 1;
    for (const o of P.E) {
      if (o.done || ((o.x - P.x) * c + (o.y - P.y) * q) / (BREW.r * 1.05) > at) continue;
      o.done = true; P.n++;
      const e = o.e;
      e.x = o.x; e.y = o.y; e.alive = true;
      if (e.elite) { g.enemies.push(e); g.damage(e, e.maxHp * BREW.elite, { wid: null, fixed: true }); if (e.alive) continue; } else g.kill(e, null);
      P.H.push({ o, t: 0 });
    }
    if (!P.told && P.t > BREW.T + BREW.sweep + 0.05) {
      P.told = true;
      if (P.n) g.fx.text(P.x, P.y - 34, `${P.n} 斬`, { size: 28 + Math.min(20, P.n * 0.5), color: '#ffffff', stroke: 'rgba(120,16,0,0.95)', life: 1.1, vy: -22, crit: true, pri: true });
      if (P.n >= 20) audio.slotLine(1);
    }
    for (const x of P.H) x.t += dt;
  }
  s.pools = s.pools.filter((P) => P.t < BREW.T + 1);
}
const zzz = (z) => bakedArt('drunkz', 12, z, (x) => { x.font = '700 15px "Rajdhani", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 4; x.strokeStyle = 'rgba(20,8,30,0.9)'; x.strokeText('Z', 0, 0); x.fillStyle = '#dfe8ff'; x.fillText('Z', 0, 0); });
// 酔った雑魚の絵：いつもの絵に、赤らんだ色をのせる
function tipsy(e, z) {
  const spr = spriteOf(e, 0), b = spr.box;
  return bakedArt(`tipsy:${e.spr || e.type}:${e.r}:${e.tint || ''}`, Math.max(-b[0], -b[1], b[0] + b[2], b[1] + b[3]), z / 2, (x) => {
    x.drawImage(spr, b[0], b[1], b[2], b[3]);
    x.globalCompositeOperation = 'source-atop';
    x.fillStyle = 'rgba(255,120,120,0.2)'; x.fillRect(b[0], b[1], b[2], b[3]);
    // 頬の赤み
    for (const q of [-1, 1]) { const u = q * e.r * 0.42, v = e.r * 0.16, c = x.createRadialGradient(u, v, 0, u, v, e.r * 0.5); c.addColorStop(0, 'rgba(255,60,80,0.85)'); c.addColorStop(1, 'rgba(255,60,80,0)'); x.fillStyle = c; x.fillRect(b[0], b[1], b[2], b[3]); }
    x.globalCompositeOperation = 'source-over';
  });
}
function drawPools(h, ctx) {
  const g = h.g, z = g.zoom * g.dpr;
  for (const P of h.s.pools) {
    const k = Math.min(1, P.t / 0.4), q = 1 - (1 - k) ** 3, al = P.cut ? Math.max(0, 1 - (P.t - BREW.T) / 0.6) : 1, R = (BREW.r + 16) * q, G = ctx.createRadialGradient(P.x - R * 0.2, P.y - R * 0.2, 4, P.x, P.y, R);
    G.addColorStop(0, 'rgba(255,253,244,0.92)'); G.addColorStop(0.62, 'rgba(250,240,214,0.74)'); G.addColorStop(1, 'rgba(232,210,158,0.5)');
    ctx.globalAlpha = al; ctx.fillStyle = G; ctx.beginPath(); for (let i = 0; i <= 60; i++) { const a = (i / 60) * TAU, r = R * (1 + 0.07 * Math.sin(a * 5 + P.a * 9) + 0.04 * Math.sin(a * 3 - P.a * 20)); ctx.lineTo(P.x + Math.cos(a) * r, P.y + Math.sin(a) * r * 0.86); } ctx.closePath(); ctx.fill(); ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.stroke();
    // 斬られるまでの残り
    ctx.beginPath(); ctx.arc(P.x, P.y, BREW.r + 30, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, 1 - P.t / BREW.T)); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(40,10,0,0.75)'; ctx.stroke(); ctx.lineWidth = 4; ctx.strokeStyle = '#ffd24a'; ctx.stroke();
    ctx.globalAlpha = 1;
    // 客：千鳥足で寄ってきて、ばたんと倒れ、寝息に合わせてふくらむ
    for (const o of P.E) {
      if (o.done || !g.inView(o, 40)) continue;
      const c = tipsy(o.e, z), f = o.down < 0 ? 0 : Math.min(1, o.down / 0.22), rot = o.down < 0 ? Math.sin(o.t * 9 + o.side) * 0.34 : o.side * (1.5 * f + 0.22 * Math.sin(Math.min(1, o.down / 0.5) * Math.PI * 2) * (1 - Math.min(1, o.down / 0.5))), br = f < 1 ? 0 : 0.05 * Math.sin(h.t * 3.4 + o.tx);
      ctx.save(); ctx.translate(o.x + (o.down < 0 ? Math.sin(o.t * 5 + o.side) * 7 : 0), o.y - (o.down < 0 ? Math.abs(Math.sin(o.t * 11)) * 6 : 0)); ctx.rotate(rot); ctx.scale(1 + br, 1 - br); ctx.drawImage(c, -c.half, -c.half, c.half * 2, c.half * 2); ctx.restore();
    }
    // 真っ二つ：上と下に分かれて、離れていく
    for (const { o, t } of P.H) {
      if (t > 0.6) continue;
      const c = tipsy(o.e, z), u = t / 0.6, d = 30 * (1 - (1 - u) ** 2), W = c.width, H = c.height, m = c.half;
      ctx.globalAlpha = Math.min(1, (1 - u) * 2.2);
      for (const e of [-1, 1]) { ctx.save(); ctx.translate(o.x, o.y + 26 * u * u); ctx.rotate(o.side * 1.5); ctx.translate(0, e * d); ctx.rotate(e * u * 0.9 * o.side); ctx.drawImage(c, 0, e < 0 ? 0 : H / 2, W, H / 2, -m, e < 0 ? -m : 0, m * 2, m); if (t < 0.12) { ctx.fillStyle = '#ffffff'; ctx.fillRect(-m * 0.8, -1.5, m * 1.6, 3); } ctx.restore(); }
      ctx.globalAlpha = 1;
    }
  }
}
// 世界樹の根の底（stage.rata）：飛び出した宝箱を、リスのラタトスクがくわえて走り回る（『グリームニルの言葉』32：木を上り下りして、鷲と竜に互いの悪口を伝える）。
// 追いかけて触れると箱が開く（武器は当たらない。攻撃の範囲が広く、いつの間にか倒してしまうので。ユーザーの指定）。捕まえた数 s.tattle だけ、竜との戦いで大鷲の羽の矢が増える（nidhogg.js の ALLY）。
// 逃げ方：自機からまっすぐ離れる向きへ走り、止まって悪口を言う、をくり返す（止まっている間が捕まえどき）。
// b.rat = { x, y, z 跳ねる高さ, life 逃げている秒数, run 走り始めてからの秒数（RATA.run を過ぎると止まる）, a 走る向き, look 顔の向き }
// T この秒数を過ぎると箱を置いて去る、run 走る秒数、stop 止まる秒数、v 速さ（自機の速さの倍率と下限）、edge 自機から離れてよい所（画面の幅と高さの割合。外へ出ると見えない）、get 触れたと見なす距離（自機の半径を足す）
const RATA = { T: 9, run: 0.95, stop: 1.15, v: [1.6, 250], edge: [0.42, 0.3], get: 32 };
export const friendsFor = (n) => Math.min(ALLY.max, n);
const resting = (e) => e.run >= RATA.run;
// 走る向き：自機から離れる向きのうち、画面の端までいちばん余裕のある方（縦長の画面なら上下寄り）
function flee(g, e) {
  const p = g.player, x = e.x - p.x, y = e.y - p.y, away = Math.atan2(y, x), W = g.viewW * RATA.edge[0], H = g.viewH * RATA.edge[1], room = (a) => { const c = Math.cos(a), s = Math.sin(a); return Math.min((W - x * Math.sign(c)) / Math.max(0.01, Math.abs(c)), (H - y * Math.sign(s)) / Math.max(0.01, Math.abs(s))); };
  e.run = 0; e.a = away; for (const o of [-0.9, -0.45, 0.45, 0.9]) if (room(away + o) > room(e.a)) e.a = away + o;
  e.a += rand(-0.15, 0.15);
}
function snatch(h, b) {
  const g = h.g;
  b.rat = { x: b.x, y: b.y - 4, z: 0, life: 0, run: 0, a: 0, look: 1 };
  flee(g, b.rat);
  g.fx.ring(b.x, b.y, 8, 60, 0.3, '#ffd2a0', 5);
  audio.thief();
}
// くわえられている箱を進める
function stepRat(h, b, dt) {
  const g = h.g, e = b.rat, p = g.player, d = Math.hypot(p.x - e.x, p.y - e.y);
  // 初めての説明を出すまでは、その場で待つ
  if (h.s.rataTip) { e.life = Math.min(0.5, e.life + dt); e.run = 9; e.look = p.x > e.x ? 1 : -1; b.x = e.x; b.y = e.y; b.z = 0; return; }
  e.life += dt; e.run += dt;
  if (e.run > RATA.run + RATA.stop) flee(g, e);
  if (resting(e)) { e.z = 0; e.look = p.x > e.x ? 1 : -1; } else {
    const v = Math.max(RATA.v[1], 150 * g.stats.moveSpeed * RATA.v[0]), mx = Math.cos(e.a), my = Math.sin(e.a);
    e.x += mx * v * dt; e.y += my * v * dt; e.z = Math.abs(Math.sin(e.life * 12)) * 12;
    if (Math.abs(mx) > 0.12) e.look = mx > 0 ? 1 : -1;
    // 画面の外へは出ない（端の手前で止まる）
    if (e.run > 0.2 && (Math.abs(e.x - p.x) > g.viewW * RATA.edge[0] || Math.abs(e.y - p.y) > g.viewH * RATA.edge[1])) e.run = RATA.run;
    if (Math.random() < dt * 24) g.fx.add(e.x - e.look * 16, e.y + 22, -mx * 60 + rand(-30, 30), rand(-60, -5), 0.4, rand(6, 11), '#5a7a90', 'dot');
  }
  b.x = e.x; b.y = e.y; b.z = 0;
  if (e.life > RATA.T) {
    // 逃げきった：箱を置いて、根の間へ消える
    b.rat = null; b.freed = true; b.t = 0.56; b.x0 = b.x1 = e.x; b.y0 = b.y1 = e.y;
    g.fx.burst(e.x, e.y, '#d89a5a', 12, 200, 0.5, 9);
    return;
  }
  if (e.life < 0.35 || d > p.r + RATA.get) return;
  b.rat = null;
  h.s.tattle++;
  g.fx.text(p.x, p.y + 58, '捕まえた', { size: 24, color: '#ffe0a8', stroke: 'rgba(60,24,0,0.95)', life: 1, vy: -34, crit: true, pri: true });
  for (let i = 0; i < 10; i++) g.dropPickup('coin', e.x + rand(-24, 24), e.y + rand(-24, 24), randi(2, 6));
  g.fx.confetti(e.x, e.y, 24, 320);
  audio.eagle();
  b.gone = true; NEST.open(h, b);
}
export const ratStops = (b) => !!b.rat && b.rat.life > 0.35;
// リスの絵：大きな尾と、額の角（ラタは「きり」の意。写本では角のある姿）。足は f で走らせる
const rataArt = (z, f) => bakedArt(`rata${f}`, 40, z, (x) => {
  x.lineJoin = x.lineCap = 'round';
  const all = (fn) => { x.save(); fn('#0a0502', 7); x.restore(); x.save(); fn('#ffffff', 4); x.restore(); x.save(); fn(null, 0); x.restore(); };
  const el = (px, py, a, b, q, c, ol, w) => { x.beginPath(); x.ellipse(px, py, a, b, q, 0, TAU); if (ol) { x.lineWidth = w; x.strokeStyle = ol; x.stroke(); } else { x.fillStyle = c; x.fill(); } };
  const line = (P, w, c, ol, k) => { x.beginPath(); x.moveTo(P[0], P[1]); x.quadraticCurveTo(...P.slice(2)); x.lineWidth = w + (ol ? k : 0); x.strokeStyle = ol || c; x.stroke(); };
  all((ol, w) => {
    const tail = (k, c) => { x.beginPath(); x.moveTo(-12, 10); x.bezierCurveTo(-34, 14, -38, -12, -24, -24); x.bezierCurveTo(-16, -32, -4, -24, -10, -16); x.bezierCurveTo(-18, -14, -16, 0, -8, 4); x.closePath(); if (ol) { x.lineWidth = w; x.strokeStyle = ol; x.stroke(); } else { const G = x.createLinearGradient(-36, -20, -8, 10); G.addColorStop(0, '#ffcf8a'); G.addColorStop(0.45, '#e07a2c'); G.addColorStop(1, '#8a3a10'); x.fillStyle = G; x.fill(); } };
    tail();
    const s = f ? 1 : -1;
    line([-6, 10, -10 - s * 4, 14, -12 - s * 6, 18], 5, '#a04c18', ol, w); line([-1, 11, 2 + s * 3, 15, 2 + s * 7, 18], 5, '#c8661f', ol, w); line([12, 9, 16 + s * 4, 14, 17 + s * 6, 18], 4.4, '#a04c18', ol, w); line([15, 9, 18 - s * 4, 13, 19 - s * 6, 18], 4.4, '#c8661f', ol, w);
    el(3, 6, 17, 9, -0.12, '#d8702a', ol, w); if (!ol) el(6, 10, 11, 5, -0.1, '#ffe8c8');
    // 耳・頭・鼻先
    for (const [a, b] of [[17, -14], [23, -14]]) { x.beginPath(); x.moveTo(a - 3.4, b + 7); x.lineTo(a - 2, b - 5); x.lineTo(a + 3.6, b + 5); x.closePath(); if (ol) { x.lineWidth = w; x.strokeStyle = ol; x.stroke(); } else { x.fillStyle = '#a04c18'; x.fill(); } }
    el(21, -2, 10, 8.6, 0.1, '#e07a2c', ol, w); el(28, 1.6, 5, 4, 0.1, '#ffe0b8', ol, w);
    x.beginPath(); x.moveTo(23, -9); x.lineTo(33, -20); x.lineTo(27.4, -7.6); x.closePath(); if (ol) { x.lineWidth = w; x.strokeStyle = ol; x.stroke(); } else { x.fillStyle = '#f4ecd8'; x.fill(); }
    if (!ol) { el(23.4, -3, 2.8, 3.2, 0, '#120804'); el(24.2, -4.2, 1, 1, 0, '#ffffff'); el(32.4, 0.6, 1.5, 1.2, 0, '#120804'); x.strokeStyle = '#7a3410'; x.lineWidth = 1.4; for (const q of [-28, -24, -20]) { x.beginPath(); x.moveTo(q, -16); x.quadraticCurveTo(q - 3, -4, q + 5, 6); x.stroke(); } x.beginPath(); x.moveTo(20, -8); x.lineTo(26, -6.4); x.strokeStyle = '#4a1c06'; x.lineWidth = 2; x.stroke(); }
  });
});
function drawRat(ctx, g, b) {
  const e = b.rat, z = g.zoom * g.dpr, stay = resting(e), c = rataArt(z * 1.4, stay ? 0 : Math.floor(e.life * 14) % 2), k = e.look || 1;
  ctx.fillStyle = 'rgba(0,0,0,0.42)'; ctx.beginPath(); ctx.ellipse(e.x + k * 8, e.y + 25, 42 - e.z, 9, 0, 0, TAU); ctx.fill();
  ctx.save(); ctx.translate(e.x, e.y - e.z); ctx.rotate(stay ? 0 : -k * 0.12 * Math.cos(e.life * 12)); ctx.scale(k * 1.4, 1.4); ctx.drawImage(c, -c.half, -c.half, c.half * 2, c.half * 2); ctx.restore();
  // 去るまでの時間の弧
  const t = Math.max(0, 1 - e.life / RATA.T); ctx.beginPath(); ctx.arc(e.x + k * 8, e.y - 2, 52, -Math.PI / 2, -Math.PI / 2 + TAU * t); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.stroke(); ctx.lineWidth = 3.4; ctx.strokeStyle = '#ffd24a'; ctx.stroke();
  // 悪口の吹き出し
  if (!stay) return;
  const q = e.run - RATA.run, s = Math.min(1, q * 9, Math.max(0, (RATA.stop - q) * 9) + (e.run === 9 ? 1 : 0)); if (s <= 0) return;
  ctx.save(); ctx.translate(e.x + k * 6, e.y - 74); ctx.scale(s, s); ctx.rotate(Math.sin(e.life * 20) * 0.05); ctx.beginPath(); ctx.roundRect(-30, -15, 60, 28, 11); ctx.moveTo(k * 2, 12); ctx.lineTo(k * 18, 25); ctx.lineTo(k * 14, 12); ctx.lineWidth = 5; ctx.strokeStyle = '#0a0a10'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.font = '700 21px "Rajdhani", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#d8321c'; ctx.fillText(['#@!%', '%&$!', '!#*?'][Math.floor(e.life / 2.1) % 3], 0, 0); ctx.textBaseline = 'alphabetic'; ctx.restore();
}
// 金の宝箱と、うしろの光
function goldBox(z) {
  return bakedArt('nestbox', 32, z, paintGoldBox);
}
const taru = (z) => bakedArt('nesttaru', 32, z, (x) => paintTaru(x, 0));
function rays(z) {
  return bakedArt('nestrays', 78, z / 2, (x) => {
    const g = x.createRadialGradient(0, 0, 10, 0, 0, 76); g.addColorStop(0, 'rgba(255,205,90,0.75)'); g.addColorStop(1, 'rgba(255,170,40,0)');
    x.fillStyle = g;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, w = i % 2 ? 0.05 : 0.11; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, i % 2 ? 56 : 76, a - w, a + w); x.closePath(); x.fill(); }
  });
}
// アクセサリーのケース：箱を開けると飛び出して、自機へ飛んでくる。中身は見せず、合わせ目から漏れる光と★の数だけでレア度がわかる（鑑定はリザルト）。at は★の数を出す所（[列, 行]。続けて届いても重ならないように）
const CASE = { hop: 0.42, fly: 0.42, w: 46 };
// 絵：0 ふつうのケース、1 竜を倒してもらった分（飾り金具つき）
let casePic = null;
function dropCase(h, b) {
  // 頭の上は中身のリールが出るので、左右の下へ交互に飛び出す
  const it = h.g.gainGear(), side = h.s.opens % 2 ? 1 : -1;
  if (it) h.s.cases.push({ x0: b.x, y0: b.y - 14, x1: b.x + side * rand(66, 84), y1: b.y + rand(14, 30), x: b.x, y: b.y, t: -h.s.cases.length * 0.06, r: it.r, at: [0, h.s.cases.length] });
}
function moveCases(h, dt) {
  const g = h.g, s = h.s, p = g.player;
  if (!s.cases.length) return;
  for (const c of s.cases) {
    c.t += dt;
    const k = Math.max(0, Math.min(1, c.t / CASE.hop)), q = Math.max(0, Math.min(1, (c.t - CASE.hop - 0.12) / CASE.fly)), e = q * q;
    const x = c.x0 + (c.x1 - c.x0) * k, y = c.y0 + (c.y1 - c.y0) * k - Math.sin(k * Math.PI) * 44;
    c.x = x + (p.x - x) * e;
    c.y = y + (p.y - y) * e;
    c.k = 1 - 0.55 * e;
    if (q < 1) continue;
    c.gone = true;
    const col = GEAR_COLORS[c.r - 1];
    g.fx.text(p.x + c.at[0] * 62, p.y + 44 + c.at[1] * 20, '★'.repeat(c.r), { color: col, size: (c.at[0] ? 9 : 15) + c.r, life: 1.1, vy: -14, pri: true });
    g.fx.ring(p.x, p.y, 8, 40 + c.r * 16, 0.4, col, 3 + c.r * 0.5);
    if (c.r >= 4) g.fx.burst(p.x, p.y, col, 8 + c.r * 5, 260, 0.6, 10);
    if (c.r >= 5) audio.capsule(c.r - 2);
    else audio.cardFlip(c.r);
  }
  s.cases = s.cases.filter((c) => !c.gone);
}
function drawCases(h, ctx) {
  for (const c of h.s.cases) {
    const w = CASE.w * (c.k ?? 1), hh = w * 0.94, col = GEAR_COLORS[c.r - 1], y = c.y + hh * 0.24;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.75;
    ctx.drawImage(softSprite(col), c.x - w * 0.95, c.y - w * 0.95, w * 1.9, w * 1.9);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const im = casePic && casePic[c.fine ? 1 : 0];
    if (im && im.naturalWidth) ctx.drawImage(im, c.x - w / 2, c.y - hh / 2, w, hh);
    // 合わせ目から漏れる光
    ctx.fillStyle = col;
    ctx.fillRect(c.x - w * 0.34, y - 1.5, w * 0.68, 3);
    ctx.fillStyle = '#fff';
    ctx.fillRect(c.x - w * 0.24, y - 0.6, w * 0.48, 1.2);
  }
}
// 金の宝箱：飛び出す・触れると開く・竜が来ると空へ消える（TAKE 秒）。
// 飛んでいる間は、着地する所が自機から DROP より近くならないように逃がし続ける（落ちる所で待ち構えると、選ぶ間もなく開いてしまうため）
const TAKE = 0.6, DROP = 100;
const leave = (s) => s.boxes.forEach((b, i) => { b.rat = null; if (b.take === undefined) b.take = -0.05 * (i % 6); });
function moveBoxes(h, dt) {
  const g = h.g, s = h.s, p = g.player;
  moveCases(h, dt);
  if (!g.duel) { stepGuards(h, dt); stepPools(h, dt); }
  for (const b of s.boxes) {
    b.t += dt;
    if (b.wash !== undefined) {
      // 流されていく：下流（右）へ、揺れながら沈む
      b.wash += dt;
      b.x += (60 + b.wash * 260) * dt; b.y += Math.sin(b.wash * 9) * 26 * dt; b.z = 0;
      if (Math.random() < dt * 26) g.fx.add(b.x + rand(-20, 20), b.y + 14, rand(-60, 40), rand(-130, -40), 0.5, rand(4, 9), pick(['#bff6ea', '#6fe0c8']), 'dot', { g: 380 });
      if (b.wash > 1.2) b.gone = true;
      continue;
    }
    if (b.take !== undefined) {
      // 残り時間が 0 になったら、空へ吸い上げられて消える（竜の顔に重ねない）
      b.take += dt;
      if (b.take > 0) { b.y -= (120 + 3200 * b.take) * dt; if (Math.random() < dt * 60) g.fx.add(b.x + rand(-14, 14), b.y + 20, rand(-30, 30), rand(20, 120), 0.5, rand(5, 10), '#ffd24a', 'dot'); }
      if (b.take > TAKE) b.gone = true;
      continue;
    }
    if (b.rat) { stepRat(h, b, dt); continue; }
    // 説明を出すまでは、歩いていても自機の下に落ちるように追う（離れると、説明の置き場所がなくなる）
    if (s.tutHold && !b.land && b.ox !== undefined) { b.x1 = p.x + b.ox; b.y1 = p.y + b.oy; }
    else if (!b.land && !g.duel) { let dx = b.x1 - p.x, dy = b.y1 - p.y, d = Math.hypot(dx, dy); if (d < DROP) { if (d < 8) { dx = b.x1 - b.x0 || 1; dy = b.y1 - b.y0; d = Math.hypot(dx, dy) || 1; } b.x1 = p.x + (dx / d) * DROP; b.y1 = p.y + (dy / d) * DROP; } }
    const k = Math.max(0, Math.min(1, b.t / 0.5));
    b.x = b.x0 + (b.x1 - b.x0) * k;
    b.y = b.y0 + (b.y1 - b.y0) * k;
    b.z = Math.sin(k * Math.PI) * 62;
    if (k >= 1 && !b.land) { b.land = true; g.fx.ring(b.x, b.y + 10, 6, 46, 0.25, '#ffe9a0', 4); audio.coinDrop(); if (landOf(g, b).rata && !b.freed && !g.duel) snatch(h, b); }
    if (b.t > 0.55 && !s.tutHold && !(b.pick && !b.pick.done) && (p.x - b.x) ** 2 + (p.y - b.y) ** 2 < (p.r + 22) ** 2) { b.gone = true; NEST.open(h, b); }
  }
  stepPicks(h, dt);
  s.boxes = s.boxes.filter((b) => !b.gone);
}

const NEST = {
  init(h) {
    // dug：掘り終えた瓦礫（途中保存から戻っても、もう一度掘れないように）
    // skip：これから飛ぶ秒数、opens：開けた数、boxes：盤面の金の宝箱、reel：中身を決めているところ、wait：0 になり、中身が決まるのを待っている
    h.s = { skip: 0, rate: 0, opens: 0, boxes: [], cases: [], reels: [], reel: null, dig: null, wait: false, fly: null, sec: 999, dug: new Set(), tut: 99, aim: null, slot: { got: [], left: 0, num: 0, add: 0, up: 9, gap: 0, t: 9, hit: null }, setNo: 0, curse: 0, tattle: 0, guards: [], pools: [], stars: [], due: 0, lat: null };
    // 七つの地の並び：[ずらす数, 段ごとのずれ]。どの瓦礫も、まわりの瓦礫とは違う地になる
    if (h.g.stage.lands) h.s.lat = [randi(0, 6), pick([3, 4])];
    if (!casePic) casePic = ['case_0', 'fine_0'].map((id) => { const im = new Image(); im.src = imgUrl(`img/gear/${id}.webp`); return im; });
    tutStart(h);
  },
  terrain(h, r, ox, oy, c) {
    const L = h.s.lat;
    if (r() < (L ? 0.9 : 0.72)) c.push({ kind: 'rub', x: ox + 80 + r() * 200, y: oy + 80 + r() * 200, r: 56, v: Math.floor(r() * 3), dig: 0, done: false, ...(L ? { home: (((ox / 360 + (oy / 360) * L[1] + L[0]) % 7) + 7) % 7 } : {}) });
    for (const o of c) o.done = h.s.dug.has(rubKey(o));
    const n = r() < 0.5 ? 2 : 1;
    for (let i = 0; i < n; i++) c.push({ kind: 'heap', x: ox + 24 + r() * 312, y: oy + 24 + r() * 312, r: 24, v: Math.floor(r() * 3), done: false });
  },
  // 0 になった：開けた分の中身が決まるまで待ってから、竜の場面に入る。その間は、新しく掘ることも開けることもできない（待たせ続けると、いくらでも手に入ってしまう）
  arrive(h) { h.s.wait = true; },
  // 竜の場面の間：開けていない箱は、竜が現れる前に空へ消える。over：場面の終わり（タップで飛ばしたときは、途中でもここで片づける。
  // 戦いの間は update が動かないので、残すと固まったまま床に出続ける）
  duelStep(h, dt, landed, over) {
    const s = h.s;
    if (s.fly) { s.fly.t += dt; if (s.fly.t > s.fly.T) s.fly = null; }
    s.guards.length = s.pools.length = 0;
    leave(s);
    moveBoxes(h, dt);
    if (over) { s.boxes.length = s.cases.length = s.stars.length = 0; s.fly = null; }
  },
  // 竜を倒した：体からケースが飛び出す。fake：赤い竜の偽の撃破（draco-feint.js）。同じ数だけ出すが、手に入らない
  spoils(h, e, fake) {
    const g = h.g, n = winGear(g.heat), gap = Math.min(0.9, 5.2 / n);
    for (let i = 0; i < n; i++) {
      const it = fake ? g.drawGear(WIN_ROLLS) : g.gainGear(WIN_ROLLS), a = Math.PI / 2 + (i - (n - 1) / 2) * gap;
      if (!it) return;
      if (!fake) g.gearWin++;
      h.s.cases.push({ x0: e.x, y0: e.y, x1: e.x + Math.cos(a) * 120, y1: e.y + Math.sin(a) * 96, x: e.x, y: e.y, t: -0.14 * i, r: it.r, fine: true, at: n > 4 ? [i % 2 ? 1 : -1, i >> 1] : [0, i] });
    }
  },
  // 途中保存：開けた数・掘った瓦礫・まだ開けていない箱（戻ったら自機のそばに置く。竜が来たあとは、持っていかれたので残さない）・まだ決まっていない中身
  save(h) {
    const s = h.s;
    return { opens: s.opens, curse: s.curse, tattle: s.tattle, ...(s.lat ? { stars: s.stars.reduce((n, S) => n + (S.end < 0 ? S.n : 0), s.due), lat: s.lat } : {}), skip: s.skip, wait: s.wait, boxes: h.g.duel ? [] : s.boxes.filter((b) => b.take === undefined && b.wash === undefined).map((b) => (s.lat ? [b.set || 0, b.pick ? b.pick.id : '', b.tier || 0, b.home] : b.pick ? [b.set, b.pick.id] : b.tier ? [0, '', b.tier] : b.set || 0)).concat(s.guards.filter((G) => !G.hit && !G.grown).map((G) => [0, '', G.tier + 1, 4])), reels: [...(s.reel && !s.reel.done ? [s.reel] : []), ...s.reels].map((r) => [r.id, 0, r.home]), ...(h.g.stage.trio ? { slot: [s.slot.got, s.slot.left] } : {}), dug: [...s.dug] };
  },
  load(h, v) {
    const s = h.s, p = h.g.player;
    s.tut = 99;
    s.opens = v.opens || 0;
    s.curse = v.curse || 0;
    s.tattle = v.tattle || 0;
    if (s.lat && v.lat) { s.lat = v.lat; s.due = v.stars || 0; }
    s.skip = v.skip || 0;
    s.rate = Math.max(9, s.skip / NEST_SET.roll);
    s.wait = !!v.wait;
    s.dug = new Set(v.dug || []);
    h.chunks.clear();
    // v453 までの保存は、そろえている途中の中身が、箱の組ごと（sets）
    const [got, left] = v.slot || [((v.sets || []).slice(-1)[0] || [])[1] || [], 0];
    Object.assign(s.slot, { got: got.filter((id) => ID[id]), left, num: left });
    // v395 までの保存は、箱が数だけ・中身が id だけ
    const boxes = Array.isArray(v.boxes) ? v.boxes : Array(v.boxes || 0).fill(0);
    boxes.forEach((q, i) => { const [set, id, tier = 0, home] = Array.isArray(q) ? q : [q], a = -Math.PI / 2 + i * 0.9, d = 92 + Math.floor(i / 7) * 70, x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d; s.boxes.push({ x, y, x0: x, y0: y, x1: x, y1: y, t: 0, set, tier, home, src: { x, y }, ...(ID[id] ? { pick: { ...spin(id), t: NEST_SET.reel } } : {}) }); s.setNo = Math.max(s.setNo, set); });
    for (const q of v.reels || []) { const [id, , home] = Array.isArray(q) ? q : [q]; if (ID[id]) s.reels.push({ ...spin(id), slot: !!h.g.stage.trio, home }); }
  },
  // 画面の時計に足す分（箱を開けたとき）
  skip(h, dt) {
    const s = h.s;
    if (!(s.skip > 0)) return 0;
    const v = Math.min(s.skip, s.rate * dt);
    s.skip -= v;
    return v;
  },
  update(h, dt) {
    const g = h.g, p = g.player, s = h.s;
    // 竜を倒したあとは、もらったケースが飛んでくる
    if (g.duel) { if (g.won()) moveCases(h, dt); return; }
    const left = Math.max(0, g.stageTime - g.time);
    // 数字が飛ぶ音と、最後の 10 秒の秒読み
    const sec = Math.ceil(left);
    if (sec < s.sec) {
      if (s.skip > 0) audio.countTick();
      else if (sec <= 10 && sec > 0) audio.countdown();
    }
    s.sec = sec;
    if (s.fly) { s.fly.t += dt; if (s.fly.t > s.fly.T) s.fly = null; }
    if (s.wait && !s.reel && !s.reels.length && !s.slot.left && !(s.skip > 0) && !s.due && !s.stars.some((S) => S.end < 0)) { s.wait = false; s.aim = null; s.guards.length = 0; if (g.stage.tut) g.timeUp(); else g.startDuel(undefined, { mul: 1 + CURSE.hp * s.curse }); return; }
    stepStars(h, dt);
    tutStep(h, dt);

    // 瓦礫と金貨の山
    let on = null;
    for (const o of h.around(p.x, p.y, h._c || (h._c = []))) {
      if (o.done) continue;
      const d2 = (p.x - o.x) ** 2 + (p.y - o.y) ** 2;
      if (o.kind === 'heap') {
        if (d2 < (o.r + p.r) ** 2) {
          o.done = true;
          for (let i = 0; i < 5; i++) g.dropPickup('coin', o.x, o.y, randi(1, 3));
          g.fx.burst(o.x, o.y, '#ffd24a', 10, 190, 0.45, 8);
          audio.coinDrop();
        }
      } else if (d2 < o.r * o.r && !s.wait) on = o;
      else if (o.dig > 0) o.dig = Math.max(0, o.dig - dt * 0.35);
    }
    s.dig = on;
    if (on) {
      const k0 = Math.floor(on.dig * 7);
      on.dig += dt / NEST_SET.dig;
      const k1 = Math.floor(on.dig * 7);
      if (Math.random() < dt * 26) g.fx.add(on.x + rand(-34, 34), on.y + rand(-14, 14), rand(-70, 70), rand(-190, -80), 0.6, rand(3, 6), pick([...dust(landOf(g, on).rubble, on.v).slice(0, 2), '#ffd24a']), 'conf', { g: 520, drag: 0.97 });
      if (k1 > k0) { audio.clink(on.dig); g.fx.shake(1.6); }
      if (on.dig >= 1) {
        on.done = true;
        s.dug.add(rubKey(on));
        // 箱は、掘った人から離れる向きへ飛び出す（出た瞬間に開いてしまわないように。開けるかどうかは自分で決める）
        // 初めての説明を出すときは、説明が上に収まるように下へ
        const a = s.trioTip || s.pairTip || s.curseTip || s.stealTip || s.sakeTip || s.tut === 1 ? Math.PI / 2 : p.moving ? Math.atan2(p.dirY, p.dirX) : Math.atan2(on.y - p.y, on.x - p.x) || rand(TAU), { trio, pair } = landOf(g, on), d = trio ? TRIO.d : pair ? PAIR.d : 92, set = pair ? ++s.setNo : 0, n = trio ? TRIO.n : pair ? 2 : 1, ids = [];
        // 2 つの箱の中身は、必ず違うもの
        while (pair && ids.length < 2) { const id = weightedPick(LOOTS.filter((l) => !ids.includes(l.id) && (l.id !== 'evo' || canEvo(g))), (l) => l.w).id; ids.push(id); }
        for (let i = 0; i < n; i++) { const q = a + (trio ? (i - 1) * TRIO.fan : pair ? (i - 0.5) * PAIR.fan : 0); s.boxes.push({ x: on.x, y: on.y, x0: on.x, y0: on.y, x1: p.x + Math.cos(q) * d, y1: p.y + Math.sin(q) * d, tier: 0, home: on.home, src: { x: on.x, y: on.y }, ox: Math.cos(q) * d, oy: Math.sin(q) * d, t: -0.09 * i, set, ...(pair ? { pick: spin(ids[i]) } : {}) }); }
        g.fx.burst(on.x, on.y, '#ffd24a', 26, 320, 0.7, 13);
        g.fx.ring(on.x, on.y, 10, 90, 0.4, '#ffc94a', 6);
        for (let i = 0; i < 14; i++) g.fx.add(on.x + rand(-20, 20), on.y, rand(-190, 190), rand(-300, -120), 0.8, rand(4, 9), pick(dust(landOf(g, on).rubble, on.v)), 'conf', { g: 700, drag: 0.98 });
        g.fx.shake(6);
        audio.chestOpen();
      }
    }

    if (s.wait) leave(s);
    moveBoxes(h, dt);

    // 中身を決める。0 になったあとは、最後の 1 つ以外を手早く回す
    const S = s.slot, v = dt * (s.wait && (s.reels.length || S.left) ? NEST_SET.rush : 1);
    S.t += v; S.up += v; S.gap -= v;
    if (S.hit) S.hit.t += v;
    if (!s.reel) {
      if (!s.reels.length && S.left && S.gap <= 0) { S.left--; s.reels.push({ ...spin(loot(g, 0)), slot: true }); }
      s.reel = s.reels.shift() || null;
      if (s.reel && s.reel.slot && S.got.length >= TRIO.n) { S.got = []; S.hit = null; }
    }
    // 画面に出す残りの数。そろってもらった分は、光が届いてから足す
    const num = S.left - (S.hit && S.hit.n < TRIO.n && S.hit.t < TRIO.orb ? 1 : 0);
    if (num > S.num) { S.add = num - S.num + (S.up < 0.4 ? S.add : 0); S.up = 0; if (S.hit && S.hit.n < TRIO.n && !S.hit.paid) { S.hit.paid = true; audio.bell(6); } }
    S.num = num;
    const R = s.reel;
    if (R) {
      R.t += v;
      if (!R.done) {
        const u = Math.min(1, R.t / NEST_SET.reel), pos = (R.list.length - 1) * (1 - (1 - u) ** 2.6);
        if (Math.floor(pos + 0.5) !== Math.floor(R.pos + 0.5)) audio.slotTick(Math.floor(pos) % 8);
        R.pos = pos;
        if (u >= 1) {
          R.done = true;
          R.t = 0;
          // 決まるまでの間に全部進化していたら、進化の代わりに強化 ×6
          if ((R.id === 'evo') && !canEvo(g)) R.id = 'up6';
          R.list[R.list.length - 1] = R.id;
          const L = ID[R.id], items = give(g, R.id);
          items.push(...settle(h, R));
          if (landOf(g, R).curse) items.push(...again(g, R.id));
          if (items.length) g.hooks.lootLines(g, items, R.slot ? 142 : undefined);
          g.fx.burst(p.x, p.y - 60, L.c, 14 + L.k * 14, 240 + L.k * 70, 0.7, 11);
          if (L.k >= 1) g.fx.ring(p.x, p.y, 12, 90 + L.k * 45, 0.45, L.c, 6);
          if (L.k === 0) audio.slotStop(2);
          else if (L.k === 1) audio.slotLine(1);
          else if (L.k === 2) audio.slotBig();
          else { audio.slotJackpot(); g.fx.confetti(p.x, p.y, 90, 520); g.fx.shake(12); }
        }
      } else if (R.t > (ID[R.id].k >= 2 ? 1.5 : 0.9)) s.reel = null;
    }
  },
  open(h, b) {
    const g = h.g, s = h.s, L = landOf(g, b);
    const left = Math.max(0, g.stageTime - g.time - s.skip), cost = Math.min(left, nestCost(s.opens));
    s.skip += cost;
    if (cost) s.rate = Math.max(9, s.skip / NEST_SET.roll);
    s.opens++;
    if (g.stage.lands) starfall(h);
    if (L.curse) {
      s.curse++;
      for (let i = 0; i < 26; i++) g.fx.add(b.x + rand(-20, 20), b.y + rand(-10, 14), rand(-60, 60), rand(-210, -60), rand(0.6, 1.1), rand(12, 26), pick(['#8a0a2a', '#4a0a3a', '#ff2a4a']), 'dot');
      g.fx.ring(b.x, b.y, 8, 110, 0.4, '#ff2a4a', 7);
    }
    if (b.pick) {
      // 中身はもう見えているので、すぐ決まる。残った方は流される
      s.reels.push({ ...b.pick, t: NEST_SET.reel, done: false, home: b.home });
      for (const o of s.boxes) if (o !== b && o.set === b.set && o.pick && o.wash === undefined) { o.wash = 0; audio.whoosh(); }
    } else if (L.trio) { s.slot.left++; s.slot.gap = TRIO.wait; } else s.reels.push({ ...spin(loot(g, L.steal ? STEAL[b.tier || 0].k : 0)), home: b.home });
    if (L.steal) guard(h, b.src || b, b.tier || 0);
    if (L.brew) pour(h, b);
    // 箱 1 つにつき、アクセサリーも 1 つ（ユーザーの指定）
    dropCase(h, b);
    if (cost) g.hooks.skipPop(Math.round(cost));
    g.fx.burst(b.x, b.y, '#ffe07a', 30, 360, 0.7, 13);
    for (let i = 0; i < 16; i++) g.fx.add(b.x, b.y - 8, rand(-160, 160), rand(-360, -160), 0.9, rand(5, 9), pick(['#ffd24a', '#fff0b0', '#f2a81e']), 'conf', { g: 640, drag: 0.98 });
    g.fx.shake(9);
    audio.chestOpen();
    // 竜の咆哮と、横切る影（チュートリアルには竜がいない）
    if (!g.stage.tut) {
      audio.roar(Math.min(1, 0.45 + s.opens * 0.1));
      if (!DRAGON[g.stage.finalBoss].rise && !DRAGON[g.stage.finalBoss].own) s.fly = { t: 0, T: 1.5, a: wing(), off: rand(-60, 60) };
    }
    g.hooks.haptic();
  },
  xpMul: () => NEST_SET.xp,
  // 自動プレイ：NEST_BOT 個まで箱を開けに行く（計測では window.__nestBot で変える）
  avoid(h, p) {
    const s = h.s, g = h.g;
    // 番人の首からは、木のまわりを回って逃げる
    const G = s.guards.find((q) => !q.hit && q.N[0].t < q.N[0].T + GUARD.B.hit);
    if (G && !g.duel) { const to = Math.atan2(p.y - G.y, p.x - G.x), d = turn(to, G.a), k = d < 0 ? -1 : 1; if (Math.abs(d) < (G.N.length / 2) * GUARD.fan + 0.5) return [-Math.sin(to) * k * 0.5, Math.cos(to) * k * 0.5]; }
    if (g.duel) return null;
    // 落ちてきた星は、近いものから拾う
    let t = null, bd = Infinity;
    for (const S of s.stars) if (S.end < 0) for (const q of S.L) if (q.got < 0) { const d = (q.x - p.x) ** 2 + (q.y - p.y) ** 2; if (d < bd) { bd = d; t = q; } }
    if (t) { const d = Math.sqrt(bd) || 1; return [((t.x - p.x) / d) * 0.5, ((t.y - p.y) / d) * 0.5]; }
    if (s.wait || s.opens + s.reels.length >= (window.__nestBot ?? NEST_BOT)) return null;
    t = s.boxes.find((b) => b.wash === undefined);
    if (!t) for (const o of h.inView(p.x, p.y, h._bv || (h._bv = []))) { if (o.kind !== 'rub' || o.done) continue; const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2 - o.dig * 1e6; if (d < bd) { bd = d; t = o; } }
    if (!t) return null;
    const x = t.x1 !== undefined ? t.x1 : t.x, y = t.y1 !== undefined ? t.y1 : t.y, d = Math.hypot(x - p.x, y - p.y) || 1;
    if (t.kind && d < 30) return [0, 0];
    return [((x - p.x) / d) * 0.16, ((y - p.y) / d) * 0.16];
  },
  ground(h, ctx) {
    const g = h.g, p = g.player, s = h.s;
    if (s.fly) {
      const f = s.fly, k = f.t / f.T, L = g.viewW + 620, d = (k - 0.5) * L;
      drawShadow(ctx, skin(g.stage.finalBoss), p.x + Math.cos(f.a) * d - Math.sin(f.a) * f.off, p.y + Math.sin(f.a) * d + Math.cos(f.a) * f.off, 430, f.a, 0.72);
    }
  },
  // 瓦礫と金貨の山は、自機の攻撃に埋もれないよう、攻撃の上・敵の下に描く
  warn(h, ctx) {
    const g = h.g, p = g.player, s = h.s, z = g.zoom * g.dpr;
    if (g.duel) return;
    drawPools(h, ctx);
    for (const o of h.inView(p.x, p.y, h._v || (h._v = []))) {
      if (o.kind === 'heap') {
        if (o.done) continue;
        const c = heap(z, o.v);
        ctx.drawImage(c, o.x - c.half, o.y - c.half, c.half * 2, c.half * 2);
        const tw = (h.t * 0.7 + o.x * 0.013) % 1;
        if (tw < 0.22) { const q = Math.sin((tw / 0.22) * Math.PI) * 11; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(starSprite('#fff0b0'), o.x + 5 - q, o.y - 8 - q, q * 2, q * 2); ctx.globalCompositeOperation = 'source-over'; }
        continue;
      }
      const live = !o.done;
      if (live) {
        ctx.strokeStyle = s.dig === o ? 'rgba(255,214,110,0.85)' : 'rgba(255,214,110,0.5)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 8]);
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
      }
      const st = o.done ? 2 : o.dig > 0.66 ? 2 : o.dig > 0.33 ? 1 : 0, c = rubble(landOf(g, o).rubble, z, o.v, st);
      const sh = s.dig === o ? Math.sin(h.t * 46) * 1.3 : 0;
      ctx.globalAlpha = live ? 1 : 0.5;
      ctx.drawImage(c, o.x - c.half + sh, o.y - c.half, c.half * 2, c.half * 2);
      ctx.globalAlpha = 1;
      if (live && o.dig > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.5 * o.dig;
        ctx.drawImage(softSprite('#ffb33a'), o.x - 74, o.y - 74, 148, 148);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, o.dig) * TAU); ctx.stroke();
        ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 5; ctx.stroke();
      }
    }
    drawStarLines(h, ctx);
    // 番人の首：予告と、噛みつき（瓦礫の上）
    for (const G of s.guards) {
      for (const q of G.N) if (q.t < q.T) lane(ctx, G.x, G.y, q, '#ffb04a', 1);
      if (G.N[0].t < G.N[0].T) continue;
      ctx.fillStyle = `rgba(0,0,0,${0.85 * reach(G.N[0])})`; ctx.beginPath(); ctx.ellipse(G.x, G.y, 40, 26, 0, 0, TAU); ctx.fill();
      for (const q of G.N) drawNeck(ctx, g, [G.x, G.y], q, 0);
    }
  },
  overlay(h, ctx) {
    const g = h.g, s = h.s;
    // 酔いつぶれた雑魚の寝息と、落ちてくる剣
    if (s.pools.length && !g.duel) {
      const c = zzz(g.zoom * g.dpr);
      for (const P of s.pools) {
        // 鼻ちょうちんと、寝息
        P.E.forEach((o, i) => {
          if (o.done || o.down < 0.3 || i % 2 || i > 80) return;
          const r = o.e.r, u = (h.t * 0.9 + i * 0.37) % 1, b = 0.5 + 0.5 * Math.sin(h.t * 3.4 + o.tx), x = o.x + o.side * r * 0.5, y = o.y - r * 0.55;
          if (i % 4) { ctx.globalAlpha = 0.8; ctx.fillStyle = 'rgba(214,240,255,0.55)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(x + o.side * 4, y - 2, 2.5 + 5 * b, 0, TAU); ctx.fill(); ctx.stroke(); }
          else { ctx.globalAlpha = Math.sin(u * Math.PI); ctx.drawImage(c, x + 5 + u * 9 - c.half, y - 5 - u * 17 - c.half, c.half * 2, c.half * 2); }
        });
        ctx.globalAlpha = 1;
        strike(ctx, g, { x: P.x, y: P.y, t: P.t - BREW.T + 0.26, T: 0.26, hang: true, big: true, a: P.a - Math.PI / 2, l: BREW.r * 2.4 });
      }
    }
    if (!g.duel) drawStars(h, ctx);
    // 金の宝箱（攻撃の光より上）
    for (const b of s.boxes) {
      if (b.rat) { drawRat(ctx, g, b); const c = goldBox(g.zoom * g.dpr), L = c.half * 1.24, k = b.rat.look || 1; ctx.save(); ctx.translate(b.x + k * 56, b.y + 4 - b.rat.z); ctx.rotate(Math.sin(b.rat.life * 13) * 0.14); ctx.drawImage(c, -L / 2, -L / 2, L, L); ctx.restore(); label(ctx, `−${Math.round(Math.min(Math.max(0, g.stageTime - g.time - s.skip), nestCost(s.opens)))} 秒`, b.x + k * 8, b.y + 52, 16, '#ff8a7a'); continue; }
      const M = landOf(g, b), bob = b.land && b.take === undefined ? Math.sin(h.t * 5) * 2 : 0, y = b.y - (b.z || 0) + bob, spr = (M.curse ? cursedBox : M.steal ? goldApple : M.brew ? taru : goldBox)(g.zoom * g.dpr), ry = rays(g.zoom * g.dpr), L = spr.half * 2 * 1.15 * (b.take > 0 ? 1 - 0.5 * Math.min(1, b.take / TAKE) : 1);
      if (b.wash !== undefined) { ctx.globalAlpha = Math.max(0, 1 - b.wash / 1.2); ctx.drawImage(spr, b.x - L / 2, y - L / 2 + b.wash * 10, L, L); ctx.globalAlpha = 1; continue; }
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 17, 24, 8, 0, 0, TAU); ctx.fill();
      ctx.save();
      ctx.translate(b.x, y);
      ctx.globalCompositeOperation = 'lighter';
      ctx.rotate(h.t * 0.6);
      ctx.drawImage(ry, -ry.half, -ry.half, ry.half * 2, ry.half * 2);
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.6;
      ctx.drawImage(softSprite(M.curse ? '#ff2a4a' : M.steal ? APPLE_AURA[b.tier || 0] : '#ffb33a'), b.x - 58, y - 58, 116, 116);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(spr, b.x - L / 2, y - L / 2, L, L);
      if (b.pick && b.land && b.take === undefined && b.wash === undefined) { ctx.save(); ctx.translate(b.x, y - 66); ctx.scale(0.74, 0.74); drawReel(ctx, b.pick, 0, 0, h.t); ctx.restore(); }
      if (b.take === undefined && b.wash === undefined && b.land) label(ctx, `−${Math.round(Math.min(Math.max(0, g.stageTime - g.time - s.skip), nestCost(s.opens)))} 秒`, b.x, y - 38, 17, '#ff8a7a');
      if (b.tier && b.take === undefined && b.land) label(ctx, STEAL[b.tier].t, b.x, y - 57, 19, b.tier === 3 ? `hsl(${(h.t * 300) % 360},100%,72%)` : STEAL[b.tier].c);
      if (M.curse && b.take === undefined && b.land) label(ctx, `竜 +${Math.round(CURSE.hp * 100)}%`, b.x, y - 57, 17, '#ff5a78');
      if (g.stage.brew && b.take === undefined && b.land && vatsFor(s.opens) < SAKE.max) label(ctx, '大蛇の酒 +1', b.x, y - 57, 17, '#ffe6b0');
    }
  },
  // 中身のリール（自機の頭の上。数字に隠れないように、いちばん上に描く）
  top(h, ctx) {
    drawCases(h, ctx);
    const p = h.g.player, R = h.s.reel, L = landOf(h.g, R);
    if (L.trio) drawSlot(h, ctx);
    else if (R) {
      drawReel(ctx, R, p.x, p.y - 84, h.t);
      if (L.curse) label(ctx, '×2', p.x + 92, p.y - 84, 22, '#ffd24a');
    }
    tutDraw(h, ctx);
  },
};
function label(ctx, str, x, y, size, color) {
  ctx.font = `700 ${size}px "Rajdhani", "IBM Plex Sans JP", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.textBaseline = 'alphabetic';
}
function drawReel(ctx, R, x, y, t) {
  const W = 138, H = 38, cut = 10, end = ID[R.id];
  const pop = R.done ? 1 + 0.22 * Math.max(0, 1 - R.t / 0.22) : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pop, pop);
  const box = () => { ctx.beginPath(); ctx.moveTo(-W / 2, -H / 2); ctx.lineTo(W / 2, -H / 2); ctx.lineTo(W / 2, H / 2 - cut); ctx.lineTo(W / 2 - cut, H / 2); ctx.lineTo(-W / 2, H / 2); ctx.closePath(); };
  box();
  ctx.fillStyle = 'rgba(8,8,12,0.9)';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.font = '700 19px "Rajdhani", "IBM Plex Sans JP", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const pos = R.done ? R.list.length - 1 : R.pos, i0 = Math.floor(pos);
  if (R.done) { ctx.globalAlpha = 0.28; ctx.fillStyle = end.c; ctx.fillRect(-W / 2, -H / 2, W, H); ctx.globalAlpha = 1; }
  for (let i = i0 - 1; i <= i0 + 2; i++) {
    const L = ID[R.list[i]];
    if (!L) continue;
    ctx.fillStyle = L.id === 'jack' ? `hsl(${(t * 300) % 360},100%,72%)` : L.c;
    ctx.fillText(L.t, 0, (i - pos) * -30 + 1);
  }
  ctx.restore();
  box();
  ctx.lineWidth = R.done ? 2 : 1.2;
  ctx.strokeStyle = R.done ? (R.id === 'jack' ? `hsl(${(t * 300) % 360},100%,72%)` : end.c) : 'rgba(255,214,110,0.8)';
  ctx.stroke();
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}

// 3 つの枠と、残りのスピンの数。回っている枠・止まった枠・まだの枠。そろった枠は光り、そこから光が残りの数へ飛ぶ。
// 回っていない間も、残りがある間・止まってすぐの間・箱のそばにいる間は出す
function drawSlot(h, ctx) {
  const s = h.s, p = h.g.player, R = s.reel, S = s.slot, hit = S.hit;
  if (h.g.duel || !(R || S.num || S.t < TRIO.show || s.boxes.some((b) => b.take === undefined && Math.hypot(b.x - p.x, b.y - p.y) < 240))) return;
  const W = 76, H = 34, N = 40, GAP = 5, x0 = p.x - (W * TRIO.n + GAP * (TRIO.n + 1) + N) / 2, cy = p.y - 88, at = (i) => x0 + i * (W + GAP) + W / 2, nx = at(TRIO.n) - W / 2 + GAP + N / 2;
  // 埋まりきって、しばらくたったら、次のための空の枠を見せる
  const got = S.got.length >= TRIO.n && !R && !S.num && S.t >= TRIO.show ? [] : S.got, rolling = R && !R.done;
  const box = (w, cut) => { ctx.beginPath(); ctx.moveTo(-w / 2, -H / 2); ctx.lineTo(w / 2, -H / 2); ctx.lineTo(w / 2, H / 2 - cut); ctx.lineTo(w / 2 - cut, H / 2); ctx.lineTo(-w / 2, H / 2); ctx.closePath(); };
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < TRIO.n; i++) {
    const id = got[i], roll = rolling && i === got.length, L = id && ID[id], on = hit && id === hit.id;
    const pop = on ? 1 + 0.2 * Math.max(0, 1 - hit.t / 0.3) : i === got.length - 1 ? 1 + 0.14 * Math.max(0, 1 - S.t / 0.2) : 1;
    ctx.save();
    ctx.translate(at(i), cy);
    ctx.scale(pop, pop);
    box(W, 8);
    ctx.fillStyle = 'rgba(8,8,12,0.9)';
    ctx.fill();
    const col = L ? (id === 'jack' ? `hsl(${(h.t * 300) % 360},100%,72%)` : L.c) : roll ? 'rgba(255,214,110,0.85)' : 'rgba(255,255,255,0.28)';
    if (L) { ctx.globalAlpha = on ? 0.35 + 0.25 * Math.sin(h.t * 16) : 0.16; ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1; }
    ctx.lineWidth = on ? 2.6 : L ? 1.6 : 1.2;
    ctx.strokeStyle = col;
    ctx.stroke();
    ctx.font = '700 15px "Rajdhani", "IBM Plex Sans JP", sans-serif';
    if (roll) {
      ctx.clip();
      const pos = R.pos, i0 = Math.floor(pos);
      for (let q = i0 - 1; q <= i0 + 2; q++) { const l = ID[R.list[q]]; if (l) { ctx.fillStyle = l.c; ctx.fillText(l.t, 0, (q - pos) * -26 + 1); } }
    } else if (L) { ctx.fillStyle = col; ctx.fillText(L.t, 0, 1); }
    ctx.restore();
  }
  // 残りのスピン：増えると弾んで、上に増えた数が出る
  const pop = 1 + 0.4 * Math.max(0, 1 - S.up / 0.25);
  ctx.save();
  ctx.translate(nx, cy);
  ctx.scale(pop, pop);
  box(N, 0);
  ctx.fillStyle = S.num ? '#ffd24a' : 'rgba(8,8,12,0.9)';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = S.num ? '#fff0b0' : 'rgba(255,214,110,0.5)';
  ctx.stroke();
  ctx.font = '700 25px "Rajdhani", sans-serif';
  ctx.fillStyle = S.num ? '#1a1004' : 'rgba(255,214,110,0.6)';
  ctx.fillText(S.num, 0, 2);
  ctx.restore();
  // そろった枠から、残りの数へ
  if (hit && hit.n < TRIO.n && hit.t < TRIO.orb) {
    const u = hit.t / TRIO.orb, e = u * u * (3 - 2 * u), r = 22;
    ctx.globalCompositeOperation = 'lighter';
    got.forEach((id, i) => { if (id !== hit.id) return; const x = at(i) + (nx - at(i)) * e, y = cy - Math.sin(e * Math.PI) * 34; ctx.drawImage(softSprite(ID[id].c), x - r, y - r, r * 2, r * 2); ctx.drawImage(starSprite('#fff6d8'), x - r * 0.7, y - r * 0.7, r * 1.4, r * 1.4); });
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
  if (S.up < 0.8 && S.add) { ctx.globalAlpha = Math.min(1, (0.8 - S.up) * 4); label(ctx, `+${S.add}`, nx, cy - 27 - Math.min(1, S.up / 0.2) * 5, 20, '#ffd24a'); ctx.globalAlpha = 1; }
  if (hit && hit.t < 1.8) label(ctx, hit.n < TRIO.n ? '2 つそろった' : '3 つそろった　JACKPOT', at(1), cy - H / 2 - 16, 18, hit.n < TRIO.n ? ID[hit.id].c : `hsl(${(h.t * 300) % 360},100%,72%)`);
}

export const G5 = { nest: NEST };
