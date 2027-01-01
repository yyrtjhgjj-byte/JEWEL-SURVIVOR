// 子竜：自機のそばを飛ぶ仲間。敵に弾を吐き、自機へ向かってくる敵弾を飛んでいって食べる。アクセサリーを食べさせて育てる（画面は whelp-ui.js、絵は whelp-art.js、技は whelp-shots.js）
// 火力は、自機がこの数秒に与えたダメージの何割か（share）。だから、いつでも自機に見合った強さになる
import { TAU, rand } from './util.js';
import { audio } from './audio.js';
import { veil, thinOf } from './veil.js';
import { sixGot } from './gear-core.js';
import { whelpPic, whelpColor, shotPic, bigPic, tailPic, moonPic, WIDE, MOUTH } from './whelp-art.js';
import { TRICKS, unit, sizeOf, mouth, stepShots, drawShots } from './whelp-shots.js';

// 飾りの増える Lv（絵の deco）と、技を 2 つ付けられるようになる Lv
const LOOKS = [1, 30, 100];
export const SLOT2 = 100;
// 育ちごとの強さ。伸びはだんだん鈍く、上限はない：share 自機の火力の何割か（付けた技で分け合う）・bite 敵弾を食べる間隔（秒）・every 吐く間隔（秒）・size 体の横幅（画面の画素）・slots 付けられる技の数
export const whelpAt = (lv) => ({ share: 0.08 * lv ** 0.3 * (lv >= SLOT2 ? 1.3 : 1), bite: 0.7 + 1.6 / (1 + lv / 25), every: 1.5 + 1.1 / (1 + lv / 40), size: 34 + (14 * lv) / (lv + 60), look: LOOKS.filter((v) => lv >= v).length - 1, slots: lv >= SLOT2 ? 2 : 1 });
// 次の Lv までに食べる数
export const needOf = (lv) => 1 + Math.floor(lv / 8);
// n 個食べたあとの育ち
export function grown({ lv, xp }, n) { xp += n; while (xp >= needOf(lv)) { xp -= needOf(lv); lv++; } return { lv, xp }; }
// セーブ save.whelp：lv 育ち（0 は卵）・xp 次の Lv までに食べた数・ate 食べた数の合計・on 付けている技・got 覚えた技・won 呼び出した竜に勝った強さ（ステージ → 段。call.js）・off 連れて行かない・keep 食べさせるときに何位まで残すか・last 直前に食べさせた分（取り消し用）
export function whelpState(s) {
  const W = s.whelp && typeof s.whelp === 'object' ? s.whelp : (s.whelp = {}), D = { lv: 0, xp: 0, ate: 0, on: ['ball'], got: ['ball'], won: {} };
  for (const k in D) if (typeof W[k] !== typeof D[k] || Array.isArray(W[k]) !== Array.isArray(D[k])) W[k] = D[k];
  return W;
}
// 2 つの人生の子竜を合わせる（転生の合流）：食べた数は足し、技と、呼び出した竜に勝った強さは、良いほうを残す
export function mergeWhelp(P, N) {
  if (!P || !N) return P || N;
  const a = whelpState({ whelp: { ...P } }), b = whelpState({ whelp: { ...N } }), ate = a.ate + b.ate, got = [...new Set([...a.got, ...b.got])], won = { ...a.won };
  for (const k in b.won) won[k] = Math.max(won[k] || 0, b.won[k]);
  return { ...(a.lv || b.lv ? grown({ lv: 1, xp: 0 }, ate) : { lv: 0, xp: 0 }), ate, on: (b.lv ? b : a).on.filter((x) => got.includes(x)), got, won, keep: b.keep ?? a.keep, off: !!(b.lv ? b : a).off };
}
// 卵が現れる条件：★6 をこれだけ手に入れた ◆。ホームの宝石の横に置かれる
const EGG = 30;
export const eggReady = (s) => sixGot(s.gear) >= EGG || !!(s.whelp && s.whelp.lv);
// ランに連れて行く子竜（まだ卵・出撃設定で「連れて行く」を切っているなら無し）
export function whelpOf(s) { if (!s.whelp || !s.whelp.lv || s.whelp.off) return null; const { lv, on } = whelpState(s); return { lv, on: on.slice(0, whelpAt(lv).slots) }; }

const FLY = 0.18; // 弾まで飛ぶ秒数
export function newWhelp(g, { lv, on }) {
  const S = whelpAt(lv), gem = g.charId;
  // 戦いの間に使う絵は、始める前に描いておく
  for (const f of [3, 4, 5, 6]) whelpPic(f, gem, S.look, 200);
  for (const f of [shotPic, bigPic, tailPic, moonPic]) f(gem);
  return { lv, S, on, col: whelpColor(gem), x: g.player.x - 50, y: g.player.y + 90, vx: 0, vy: 0, face: 1, side: -1, t: 0, in: 0, cds: on.map((_, i) => 1.4 + i * 0.7), biteT: 1.2, chew: 0, open: 0, dps: 0, sum: g.totalDmg, own: 0, dmg: 0, ate: 0, shown: 0, tell: 0, at: null, dash: null, streak: null, acts: [], shots: [], puffs: [] };
}
// 食べる弾：自機に当たるか、すぐそばを通る弾のうち、いちばん早く届くもの
function prey(g) {
  const p = g.player; let best = null, soon = 0.9;
  for (const b of g.ebullets) {
    if (!(b.life > 0) || b.stop > 0 || b.stuck || b.stick || b.r > 15) continue;
    const dx = p.x - b.x, dy = p.y - b.y, v2 = b.vx * b.vx + b.vy * b.vy;
    if (v2 < 400) continue;
    const t = (dx * b.vx + dy * b.vy) / v2;
    if (t < 0.12 || t > soon) continue;
    if (Math.hypot(dx - b.vx * t, dy - b.vy * t) < b.r + p.r + 24) { soon = t; best = b; }
  }
  return best;
}

export function stepWhelp(g, dt) {
  const w = g.whelp, p = g.player, S = w.S, A = g.duel && g.duel.arena, U = unit(g), size = sizeOf(g, w), C = w.col;
  w.t += dt; w.in = Math.min(1, w.in + dt * 1.4); w.chew = Math.max(0, w.chew - dt); w.open = Math.max(0, w.open - dt);
  if (w.streak && (w.streak.t += dt) > 0.42) w.streak = null;
  // 自機の火力：この 3 秒ほどの平均（子竜が与えた分は除く）
  const gain = Math.max(0, g.totalDmg - w.sum - w.own); w.sum = g.totalDmg; w.own = 0;
  w.dps += (gain / dt - w.dps) * (1 - Math.exp(-dt / 3));
  const foe = g.nearestEnemies(w.x, w.y, 1, 900)[0], calm = g.won() || (g.duel && g.duel.hush);

  // ---- 敵弾を食べる：光の筋を引いて飛びつき、食べた数を出す
  w.biteT -= dt;
  if (!w.dash && w.biteT <= 0 && !calm) { const b = prey(g); if (b) { w.dash = { b, t: 0, x: w.x, y: w.y }; audio.whoosh(); } }
  if (w.dash) {
    const d = w.dash, b = d.b, u = Math.min(1, (d.t += dt) / FLY), k = u * u * (3 - 2 * u), ahead = Math.max(0, FLY - d.t), bx = b.x + b.vx * ahead, by = b.y + b.vy * ahead, D = size / WIDE;
    w.face = bx < d.x ? 1 : -1; w.open = 0.1;
    w.x = d.x + (bx - w.face * MOUTH[0] * D - d.x) * k; w.y = d.y + (by - MOUTH[1] * D - d.y) * k; w.vx = w.vy = 0;
    if (u >= 1 || !(b.life > 0)) {
      if (b.life > 0) {
        b.life = 0; w.ate++; w.chew = 0.6;
        const [mx, my] = mouth(g, w); w.streak = { x0: d.x, y0: d.y, x1: w.x, y1: w.y, t: 0 };
        g.fx.burst(mx, my, '#ffffff', 5, 120 * U, 0.3, 10 * U); g.fx.burst(mx, my, C.glow, 9, 170 * U, 0.45, 9 * U); g.fx.ring(mx, my, 5 * U, 36 * U, 0.3, '#ffffff', 3.5 * U); g.fx.ring(mx, my, 3 * U, 24 * U, 0.38, C.glow, 5 * U);
        g.fx.text(w.x, w.y - size * 0.62, `×${w.ate}`, { size: 14 * U, color: '#ffffff', stroke: C.d, life: 0.9, vy: -34 * U, pri: true });
        audio.gulp(); audio.clink(0.2);
      }
      w.dash = null; w.biteT = S.bite;
    }
  } else {
    // ---- 自機の横、少し下を飛ぶ（自機と竜の間に入らない）。壁ぎわでは反対の横へ回る
    if (A) { if (p.x - size * 1.5 < A.x0) w.side = 1; else if (p.x + size * 1.5 > A.x1) w.side = -1; }
    const tx = p.x + w.side * (14 * U + size * 0.5), ty = p.y + 9 * U + Math.sin(w.t * 2.6) * 3.5 * U, k = 62, c = 13;
    w.vx += ((tx - w.x) * k - w.vx * c) * dt; w.vy += ((ty - w.y) * k - w.vy * c) * dt; w.x += w.vx * dt; w.y += w.vy * dt;
    if (foe) w.face = foe.x < w.x ? 1 : -1;
  }

  // ---- 付けた技を、それぞれの間隔で吐く
  if (calm) w.acts.length = 0;
  w.on.forEach((id, i) => {
    const T = TRICKS[id];
    w.cds[i] -= dt;
    if (w.cds[i] > 0 || w.dash || !foe || calm || w.dps < 1 || (T.near && Math.hypot(foe.x - w.x, foe.y - w.y) - foe.r > T.near * U)) return;
    w.cds[i] = S.every * T.e;
    w.acts.push({ id, t: 0, n: 0, foe, v: (w.dps * S.share * w.cds[i] * T.k) / w.on.length });
  });
  stepShots(g, w, dt, foe);
  // 与えた分を 1 つの数字で出す
  if (w.tell > 0 && (w.tell -= dt) <= 0 && w.shown >= 1) { g.fx.text(w.at.x + rand(-26, 26), w.at.y - w.at.r * 0.5, Math.round(w.shown), { size: 16, color: C.l, life: 0.7 }); w.shown = 0; }
}

export function drawWhelp(ctx, g) {
  const w = g.whelp, d = g.duel, S = w.S, U = unit(g), C = w.col, D = sizeOf(g, w) / WIDE;
  if (d && (d.cine || d.cut)) return;
  const up = Math.floor(w.t * 7) % 2, open = w.open > 0 || (w.chew > 0 && Math.floor(w.chew * 12) % 2 === 0), im = whelpPic(3 + up + (open ? 2 : 0), g.charId, S.look, 200);
  // 弾と、飛びついた筋（自機の攻撃と同じく、視認性アップモードでは薄く）
  const TH = thinOf(g); if (TH < 1) veil(ctx, TH);
  drawShots(ctx, g, w);
  const s = w.dash ? { x0: w.dash.x, y0: w.dash.y, x1: w.x, y1: w.y, t: 0 } : w.streak;
  if (s) {
    const k = 1 - s.t / 0.42; ctx.lineCap = 'round'; ctx.globalCompositeOperation = 'lighter';
    for (const [wd, c, a] of [[13, C.glow, 0.75], [4.5, '#ffffff', 0.8]]) { const G = ctx.createLinearGradient(s.x0, s.y0, s.x1, s.y1); G.addColorStop(0, `${c}00`); G.addColorStop(1, c); ctx.strokeStyle = G; ctx.globalAlpha = k * a; ctx.lineWidth = wd * k * U; ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x1, s.y1); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  if (TH < 1) veil(ctx);
  // 足もとの輪（自機とおそろい）
  ctx.globalAlpha = 0.4 * w.in; ctx.strokeStyle = C.glow; ctx.lineWidth = 0.8 * U; ctx.beginPath(); ctx.ellipse(w.x, w.y + D * 0.3, D * 0.15, D * 0.042, 0, 0, TAU); ctx.stroke();
  // 羽ばたきに合わせて上下。食べたあとは、ふくらんでもぐもぐする
  const q = w.chew > 0 ? 1 + 1.6 * Math.max(0, w.chew - 0.42) + 0.07 * Math.sin(w.chew * 40) : 1, tilt = Math.max(-0.28, Math.min(0.28, w.vx / U / 420));
  ctx.save(); ctx.translate(w.x, w.y + ((up ? -1.6 : 1.2) + (1 - w.in) * 40) * U); ctx.rotate(tilt); ctx.scale(w.face * q, q); ctx.globalAlpha = w.in;
  ctx.drawImage(im, -D / 2, -D / 2, D, D); ctx.restore(); ctx.globalAlpha = 1;
}
