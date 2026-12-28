// ウロボロス（凝固の最終ボス）：動きと攻撃。体の絵は serpent.js
//  第一形態：画面を横切って這い回る。胴は頭の通った道をなぞる（自分の体とは重なってよい）
//  境目    ：自機のまわりをひと回りし、尾をくわえて輪を閉じる（無敵・接触なし）
//  第二形態：カメラを引き、大きな輪で自機を囲んで締めつける。弾は決まった順番（RING）で撃ち、ひと回りごとに休む。半分を切ると、逆向きに巻き直して速くなる
// 背骨 e.ob.sp は頭から DS おきの点。節（当たり判定）は背骨の上に並べる
import { ENEMIES } from './data.js';
import { TAU, rand, chance } from './util.js';
import { audio } from './audio.js';
import { DS, girth, bodyLen, drawSerpent, drawSerpentHead } from './serpent.js';
import { SIZE } from './size.js';

// 節の数、輪にしたときに頭のために空ける分、輪を閉じるときの速さ
const N = 30, HEAD = 1.6, COIL_V = 560;
// カメラの引き（第二形態）と、第一形態の体の長さ（輪になったときの長さに対して。長いと、すぐ囲まれて動けなくなる）
const CAM = 0.8, SHORT = 0.5;
// 第二形態の技の順番：[秒, 技]。len はひと回りの長さで、最後の技のあとが休み。hot は体力が半分を切ってから
const RING = {
  calm: { len: 8.4, seq: [[0.7, 'fan'], [2.5, 'fan'], [4.3, 'belly'], [5.8, 'big']] },
  hot: { len: 7.8, seq: [[0.6, 'fan'], [2.1, 'fan'], [3.6, 'belly'], [4.8, 'fan'], [5.7, 'big']] },
};
const GLOW = 0.7; // 胴が弾を撃つ前に、撃つ鱗が光る秒数
// 第二形態に入る HP（最大 HP に対する割合）
export const FORM2 = ENEMIES.ouroboros.form2;
// 今の形態の残り HP の割合（HP バーと、怒る境目に使う）
export const formHp = (e) => { const f = e.maxHp * FORM2; return e.ob && !e.ob.form2 ? (e.hp - f) / (e.maxHp - f) : Math.min(1, e.hp / f); };

const wrap = (a) => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
const bullet = (g, e, x, y, a, v, r, mul, color, o) => g.ebullets.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r, dmg: e.dmg * mul, life: 7, color, ...o });
const banner = (g, a, b, c) => { g.hooks.banner(a, b, c); };

function init(g, e) {
  const p = g.player;
  // 輪の半径は画面の幅に合わせる（縦長の画面でも頭が画面の外へ出にくいように）
  const R0 = Math.max(170, Math.min(300, (g.W / (g.zoom * CAM)) * 0.44)), L = bodyLen(R0), n = Math.floor(L / DS) + 1;
  const a = Math.atan2(p.y - e.y, p.x - e.x);
  const o = e.ob = {
    form2: e.hp <= e.maxHp * FORM2 + 1, mode: 'roam', R0, L, Lf: L, seg: 0, x: e.x, y: e.y, hd: a, v: 0, f: 0, nx: [], ny: [], sp: { x: new Float32Array(n), y: new Float32Array(n), n },
    gild: 0, open: 0, tongue: 0, tgT: 1, legT: 0, tx: 0, ty: 0, sk: 1,
    fan: 2.4, wave: 5, wv: -1, act: 6, pat: 0, rush: 0, ph: '', pT: 0, turn: 0, trailT: 0, drop: 0,
    px: p.x, py: p.y, pv: 0, cy: 0, step: 0, pat2: 0, k3: 0, blend: 0, off: null, w: 0.45,
  };
  // 出てくるとき、体は頭のうしろへまっすぐ伸びている
  for (let i = 0; i <= n; i++) { o.nx.push(e.x - Math.cos(a) * i * DS); o.ny.push(e.y - Math.sin(a) * i * DS); }
  e.kbk = 0;
  e.segs = [];
  for (let i = 0; i < N; i++) {
    const s = g.spawnEnemy('ouroseg', e.x, e.y);
    s.parent = e; s.idx = i; s.dmg = e.dmg * 0.25; 
    e.segs.push(s);
  }
  setLen(e, o, o.form2 ? L : L * SHORT);
  if (o.form2) {
    // 途中保存から、輪を閉じたあとで再開したとき
    // 半分を切っていれば、巻き直したあとの向きと速さで始める
    o.rev = formHp(e) < 0.5;
    setRing(g, e, o, p.x, p.y, Math.atan2(e.y - p.y, e.x - p.x), o.rev ? -1 : 1);
    o.gild = L * 2;
    audio.playBgm('ouroboros');
  }
  return o;
}

// 体の長さを L にする（節の間隔と太さも合わせる）
function setLen(e, o, L) {
  o.L = L; o.seg = (L + 24) / (N + HEAD);
  for (const s of e.segs) s.r = Math.max(10, girth((s.idx + 1) * o.seg, L) * 0.94) * SIZE.boss;
}
// 輪にする。(cx, cy) は中心、a は頭のある角度、dir は回る向き
function setRing(g, e, o, cx, cy, a, dir) {
  o.mode = 'ring';
  e.ring = { cx, cy, R: o.R0, R0: o.R0, step: TAU / (N + HEAD), dir, sqT: 0 };
  e.ang = a;
}

// 頭を d だけ進めて、道に点を残す
function crawl(o, d) {
  o.x += Math.cos(o.hd) * d;
  o.y += Math.sin(o.hd) * d;
  o.f += d;
  let x = o.x, y = o.y;
  const max = Math.floor(o.Lf / DS) + 2;
  while (o.f >= DS) {
    o.f -= DS;
    o.nx.unshift(x - Math.cos(o.hd) * o.f); o.ny.unshift(y - Math.sin(o.hd) * o.f);
  }
  if (o.nx.length > max) { o.nx.length = max; o.ny.length = max; }
}
// 道の上に、背骨と節を並べる
function follow(e, o) {
  const { sp, nx, ny } = o, n = Math.min(Math.floor(o.L / DS) + 1, nx.length), t = 1 - o.f / DS;
  sp.n = n;
  sp.x[0] = o.x; sp.y[0] = o.y;
  for (let i = 1; i < n; i++) { sp.x[i] = nx[i - 1] + (nx[i] - nx[i - 1]) * t; sp.y[i] = ny[i - 1] + (ny[i] - ny[i - 1]) * t; }
  for (const s of e.segs) { const k = Math.min(n - 1, Math.round(((s.idx + 1) * o.seg) / DS)); s.x = sp.x[k]; s.y = sp.y[k]; }
  e.x = o.x; e.y = o.y;
}
// 向き a へ、1 秒に w ラジアンまで曲がる
function steer(o, a, w, dt) { const d = wrap(a - o.hd); o.hd += Math.max(-w * dt, Math.min(w * dt, d)); return Math.abs(d); }

// ---------------------------------------------------------------- 第一形態
function roam(g, e, o, dt) {
  const p = g.player, hot = formHp(e) < 0.4, k = g.hyper ? 1.2 : 1;
  // 自機が走っていれば、その分だけ速く泳ぐ（画面の外へ置いていかれないように。画面の外にいるときはさらに速く）
  const V = (hot ? 215 : 180) * k + o.pv * (g.inView(o, 0) ? 0.6 : 1.5);
  const dx = p.x - o.x, dy = p.y - o.y, dist = Math.hypot(dx, dy) || 1, aim = Math.atan2(dy, dx);
  o.open = Math.max(0, o.open - dt);
  if (o.rush > 0) {
    // 突進：弧を描いて自機の方を向き、狙いを決めて一瞬ためてから、まっすぐ突っ切る。続けて何度か
    o.pT -= dt;
    o.open = 0.2;
    if (o.ph === 'turn') {
      o.v += (Math.max(270, V) - o.v) * Math.min(1, dt * 6);
      if ((steer(o, aim, 4.4, dt) < 0.12 && dist > 120) || o.pT <= 0) { o.ph = 'aim'; o.pT = hot ? 0.7 : 0.85; o.la = o.hd + Math.max(-0.25, Math.min(0.25, wrap(aim - o.hd))); }
    } else if (o.ph === 'aim') {
      // ためている間は狙いを変えない（線を見て避けられるように）
      o.v += (40 - o.v) * Math.min(1, dt * 9);
      steer(o, o.la, 2.5, dt);
      e.windup = 0.05; e.dvx = Math.cos(o.la); e.dvy = Math.sin(o.la);
      if (o.pT <= 0) { o.ph = 'go'; o.pT = 0.66; o.hd = o.la; o.v = 700 * k + o.pv * 0.4; e.windup = 0; audio.whoosh(); g.fx.shake(5); }
    } else {
      // 画面の外へ出たら、そこで切り上げて折り返す
      if (o.pT > 0.14 && Math.cos(o.hd) * dx + Math.sin(o.hd) * dy < 0 && !g.inView(o, 20)) o.pT = 0.14;
      if (o.pT < 0.14) o.v += (300 - o.v) * Math.min(1, dt * 10);
      if (o.pT <= 0) { o.rush--; o.ph = 'turn'; o.pT = 1.6; if (!o.rush) o.legT = 0; }
    }
    crawl(o, o.v * dt);
    return;
  }
  // 遊泳：画面の反対側の端を目指して横切り、着いたら次の端へ。自機のすぐ脇を通るが、頭はぶつけない
  o.legT -= dt;
  const gx = p.x + o.tx, gy = p.y + o.ty;
  if (o.legT <= 0 || Math.hypot(gx - o.x, gy - o.y) < 70) {
    const a = Math.atan2(o.y - p.y, o.x - p.x) + Math.PI + rand(-0.85, 0.85);
    o.tx = Math.cos(a) * g.viewW * 0.56; o.ty = Math.sin(a) * g.viewH * 0.46;
    o.legT = 4.5; o.sk = chance(0.5) ? 1 : -1;
  }
  let a = Math.atan2(gy - o.y, gx - o.x);
  const near = wrap(aim - a);
  if (dist < 330 && Math.abs(near) < 1.1) a = aim - (Math.abs(near) < 0.12 ? o.sk : Math.sign(near)) * Math.min(1.35, Math.asin(Math.min(1, 185 / dist)));
  o.v += (V - o.v) * Math.min(1, dt * 2.5);
  steer(o, a + Math.sin(g.clock * 3.3) * 0.45, Math.max(3.1, o.v / 92), dt);
  crawl(o, o.v * dt);

  // 頭：自機へ扇
  o.fan -= dt;
  if (o.fan <= 0 && dist > 90) {
    o.fan = hot ? 2.2 : 2.7;
    o.open = 0.45;
    const n = 5;
    for (let i = 0; i < n; i++) bullet(g, e, o.x + Math.cos(o.hd) * 40, o.y + Math.sin(o.hd) * 40, aim + (i - (n - 1) / 2) * 0.17, 170, 8, 0.55, '#ff4a5f');
  }
  // 鱗の波：光が頭から尾へ走り、通ったところの両脇から弾が出る
  o.wave -= dt;
  if (o.wave <= 0 && o.wv < 0) { o.wave = hot ? 5 : 6.2; o.wv = 0; }
  // 光の粒：這った跡に粒が残り、しばらくすると順に自機へ飛ぶ
  if (o.trailT > 0) {
    o.trailT -= dt;
    o.drop -= o.v * dt;
    if (o.drop <= 0) { o.drop = 62; bullet(g, e, o.sp.x[7], o.sp.y[7], 0, 0, 7, 0.5, '#8affc0', { wait: 1.5, go: 150, life: 8 }); }
  }
  o.act -= dt;
  if (o.act <= 0) {
    o.act = hot ? 6.2 : 7.6;
    o.pat = (o.pat + 1) % 2;
    if (o.pat) { o.rush = hot ? 3 : 2; o.ph = 'turn'; o.pT = 2; o.act += 6; banner(g, 'SOLVE', 'warning', '頭から突っ込んでくる'); audio.warning(); } else o.trailT = 2.6;
  }
}
// 鱗の波を進める
function scaleWave(g, e, o, dt) {
  if (o.wv < 0) return;
  const s0 = o.wv, hot = formHp(e) < 0.4;
  o.wv += 880 * dt;
  const sp = o.sp;
  for (const s of e.segs) {
    const at = (s.idx + 1) * o.seg;
    if (at < s0 || at >= o.wv || !s.alive || s.idx % (hot ? 3 : 4)) continue;
    const k = Math.min(sp.n - 2, Math.round(at / DS)), a = Math.atan2(sp.y[k - 1] - sp.y[k + 1], sp.x[k - 1] - sp.x[k + 1]);
    for (const d of [-1, 1]) bullet(g, e, s.x + Math.cos(a + (d * Math.PI) / 2) * s.r, s.y + Math.sin(a + (d * Math.PI) / 2) * s.r, a + (d * Math.PI) / 2, 92, 7, 0.5, '#ffd27a');
  }
  if (o.wv > o.L) o.wv = -1;
}

// ---------------------------------------------------------------- 輪を閉じる（巻き直すときも同じ）
function startCoil(g, e, o, dir) {
  const p = g.player, r = e.ring;
  if (o.mode === 'ring') {
    // 輪から離れて這い出す：輪の上の点を、そのまま道にする
    o.x = e.x; o.y = e.y; o.f = 0; o.hd = e.ang + r.dir * Math.PI / 2;
    const n = Math.floor(o.L / DS) + 2;
    o.nx.length = o.ny.length = 0;
    for (let i = 0; i <= n; i++) { const a = e.ang - (r.dir * i * DS) / r.R; o.nx.push(r.cx + Math.cos(a) * r.R); o.ny.push(r.cy + Math.sin(a) * r.R); }
    o.v = 260;
    // 逆向きに巻き直すときは、まず外側へ折り返す（自機のいる内側へ飛び込まない）
    o.turn = r.dir * -1;
  }
  o.mode = 'coil';
  o.rush = 0; o.trailT = 0; o.wv = -1; e.windup = 0;
  e.ring = { cx: r ? r.cx : p.x, cy: r ? r.cy : p.y, R: o.R0, R0: o.R0, step: TAU / (N + HEAD), dir: dir || (wrap(o.hd - Math.atan2(o.y - p.y, o.x - p.x)) > 0 ? 1 : -1), sqT: 0 };
  o.swept = 0; o.la = null; o.cT = 0;
}
function coil(g, e, o, dt) {
  const r = e.ring, p = g.player;
  o.cT += dt;
  // 輪になれる長さまで、体が伸びる
  if (o.L < o.Lf) setLen(e, o, Math.min(o.Lf, o.L + o.Lf * dt));
  // 自機が走っても抜け出せないように、輪の中心と蛇の体をまるごと、自機の動いた分だけ動かす
  const k = Math.min(1, o.cT / 0.25), q = Math.min(1, dt * 3.5);
  const sx = o.dx * k, sy = o.dy * k;
  const mx = sx + (p.x - r.cx - sx) * q, my = sy + (p.y - r.cy - sy) * q;
  r.cx += mx; r.cy += my; o.x += mx; o.y += my;
  for (let i = 0; i < o.nx.length; i++) { o.nx[i] += mx; o.ny[i] += my; }
  const dx = o.x - r.cx, dy = o.y - r.cy, d = Math.hypot(dx, dy) || 1, th = Math.atan2(dy, dx);
  // 遠くにいるほど速く寄る
  o.v += ((o.turn ? 330 : COIL_V * Math.min(2.2, 1 + Math.max(0, d / r.R - 2) * 0.4)) - o.v) * Math.min(1, dt * 4);
  // 輪の外なら内へ、内なら外へ寄せながら、輪に沿って進む
  const a = th + r.dir * (Math.PI / 2 + Math.max(-1.15, Math.min(1.15, (d - r.R) / 70)));
  // 曲がりの急さは、体が折れない半径まで
  const df = wrap(a - o.hd), w = o.v / 62;
  if (o.turn && Math.abs(df) > 0.7) o.hd += o.turn * w * dt;
  else { o.turn = 0; steer(o, a, w, dt); }
  crawl(o, o.v * dt);
  // 輪に乗ってから、ひと回りしたら閉じる
  if (Math.abs(d - r.R) < 34 && Math.abs(df) < 0.6) {
    if (o.la !== null) o.swept += Math.max(0, wrap(th - o.la) * r.dir);
    o.la = th;
  } else if (o.swept < 1) { o.swept = 0; o.la = null; }
  return o.swept > TAU * 0.93 || o.cT > 6;
}
// 輪の中心は自機をゆっくり追う。自機が端へ寄るほど強く引かれて、走っても輪ごとついてくる（輪の外へは出られない）。
// 締めつけている間は引く力が少しゆるみ、走り回ると体に触れる
function center(g, r, dt) {
  const p = g.player, dx = p.x - r.cx, dy = p.y - r.cy, d = Math.hypot(dx, dy) || 1;
  const f = Math.min(d, 45 * dt + Math.max(0, d - r.R * (0.45 + 0.42 * (1 - Math.min(1, r.R / r.R0)))) * Math.min(1, dt * 14));
  r.cx += (dx / d) * f;
  r.cy += (dy / d) * f;
}
function closeRing(g, e, o) {
  const r = e.ring, first = !o.form2;
  // 道をなぞっていた位置と、きれいな輪の上の位置の差を、少しずつ消す
  const th = Math.atan2(o.y - r.cy, o.x - r.cx);
  setRing(g, e, o, r.cx, r.cy, th, r.dir);
  o.off = [];
  for (let i = 0; i < o.sp.n; i++) { const a = th - (r.dir * i * DS) / o.R0; o.off.push(o.sp.x[i] - r.cx - Math.cos(a) * o.R0, o.sp.y[i] - r.cy - Math.sin(a) * o.R0); }
  o.blend = 1;
  o.w = o.v / o.R0;
  o.cy = 0; o.step = 0;
  setLen(e, o, o.Lf);
  g.fx.ring(e.x, e.y, 14, 190, 0.6, '#ffd24a', 10);
  if (!first) return;
  o.form2 = true;
  e.invulnT = 0;
  o.gild = 1;
  g.fx.shake(22);
  g.fx.screenFlash(0.75, '#ffd98a');
  g.fx.ring(r.cx, r.cy, o.R0, g.viewR * 1.1, 0.9, '#ffd24a', 14);
  banner(g, 'OUROBOROS', 'boss', '己の尾を咥える');
  audio.playBgm('ouroboros');
}

// ---------------------------------------------------------------- 第二形態
function ringMove(g, e, o, dt) {
  const r = e.ring, hot = formHp(e) < 0.5;
  center(g, r, dt);
  // 締めつけ：尾をさらに呑み込んで輪が縮み、しばらくしてから戻る
  if (r.sqT > 0) {
    r.sqT -= dt;
    r.R += ((r.sqT > 1.6 ? r.R0 * (hot ? 0.72 : 0.8) : r.R0) - r.R) * Math.min(1, dt * 1.6);
  } else r.R += (r.R0 - r.R) * Math.min(1, dt * 1.2);
  o.w += ((hot ? 0.62 : 0.45) - o.w) * Math.min(1, dt * 2.6);
  e.ang += r.dir * o.w * dt;
  o.blend = Math.max(0, o.blend - dt * 1.8);
  // 背骨と節を輪の上へ
  const sp = o.sp, n = Math.min(sp.x.length, Math.floor(bodyLen(r.R) / DS) + 1), b = o.blend * o.blend * (3 - 2 * o.blend);
  sp.n = n;
  for (let i = 0; i < n; i++) {
    const a = e.ang - (r.dir * i * DS) / r.R;
    sp.x[i] = r.cx + Math.cos(a) * r.R + (b ? o.off[i * 2] * b : 0);
    sp.y[i] = r.cy + Math.sin(a) * r.R + (b ? o.off[i * 2 + 1] * b : 0);
  }
  for (const s of e.segs) { const a = e.ang - (s.idx + 1) * r.step * r.dir; s.x = r.cx + Math.cos(a) * r.R; s.y = r.cy + Math.sin(a) * r.R; }
  e.x = o.x = sp.x[0]; e.y = o.y = sp.y[0];
}
function ringAttack(g, e, o, dt) {
  const p = g.player, r = e.ring, hot = formHp(e) < 0.5, C = hot ? RING.hot : RING.calm;
  o.cy += dt;
  // 次に撃つ胴の鱗（撃つ少し前から光る）
  const next = C.seq[o.step];
  o.lit = next && next[1] === 'belly' && next[0] - o.cy < GLOW ? 1 - Math.max(0, next[0] - o.cy) / GLOW : 0;
  if (!next) { if (o.cy >= C.len) { o.cy -= C.len; o.step = 0; } return; }
  if (o.cy < next[0]) return;
  o.step++;
  if (next[1] === 'fan') {
    // 頭：内側（自機）へ扇
    const a0 = Math.atan2(p.y - e.y, p.x - e.x), n = hot ? 6 : 5;
    for (let i = 0; i < n; i++) bullet(g, e, e.x, e.y, a0 + (i - (n - 1) / 2) * 0.17, 170, 8, 0.55, '#ff4a5f');
  } else if (next[1] === 'belly') {
    // 胴：とびとびの鱗から、輪の中心を少しそらして弾（渦になって、まんなかには集まらない）
    for (let i = o.k3; i < e.segs.length; i += 3) { const s = e.segs[i]; if (s.alive) bullet(g, e, s.x, s.y, Math.atan2(r.cy - s.y, r.cx - s.x) + r.dir * 0.3, 100, 7, 0.5, '#ffd27a'); }
    o.k3 = (o.k3 + 1) % 3;
  } else {
    o.pat2 = (o.pat2 + 1) % 2;
    if (o.pat2 === 0) {
      r.sqT = 4.2;
      banner(g, 'COAGULATIO', 'warning', '輪が締めつけてくる');
      audio.warning();
    } else {
      // 牙の雨：輪の中のあちこちに牙が突き刺さる
      const n = hot ? 7 : 5;
      for (let i = 0; i < n; i++) {
        const a = rand(TAU), R = i < 2 ? rand(0, 25) : rand(40, r.R * 0.7), x = r.cx + Math.cos(a) * R, y = r.cy + Math.sin(a) * R;
        g.warns.push({ x, y, r: 40, t: 0, T: 1.2 + i * 0.09, color: '#ff4a5f', owner: e, fn: (g2) => {
          g2.fx.burst(x, y, '#ff6a7a', 10, 180, 0.4, 8);
          if (Math.hypot(g2.player.x - x, g2.player.y - y) < 40 + g2.player.r) g2.hurtPlayer(e.dmg * 0.8);
        } });
      }
    }
  }
}

export function ouroborosAI(g, e, dt, dist, mv) {
  const o = e.ob || init(g, e);
  mv.spd = 0;
  e.warpT = 0;
  // このコマに自機が動いた分と、走っている速さ（ならした値）
  const p = g.player;
  // 輪を閉じに来るときから、カメラを引く
  { const to = o.mode === 'roam' ? 1 : CAM, k = g.camK || 1; if (Math.abs(to - k) > 0.001) g.setCam(k + (to - k) * Math.min(1, dt * 2.2)); }
  o.dx = p.x - o.px; o.dy = p.y - o.py;
  o.px = p.x; o.py = p.y;
  if (dt > 0) o.pv += (Math.min(450, Math.hypot(o.dx, o.dy) / dt) - o.pv) * Math.min(1, dt * 5);
  // 舌：ときどき出す
  o.tgT -= dt;
  if (o.tgT <= 0) o.tgT = rand(1.4, 3);
  o.tongue = o.tgT < 0.5 ? Math.sin((o.tgT / 0.5) * Math.PI) : 0;
  if (o.gild) o.gild += 1500 * dt;
  if (o.mode === 'roam') {
    if (e.hp <= e.maxHp * FORM2 + 1) {
      // 第一形態の終わり：弾を消し、自機のまわりをひと回りしに来る
      e.invulnT = 1e9;
      for (let i = 0; i < g.ebullets.length && i < 120; i++) g.fx.burst(g.ebullets[i].x, g.ebullets[i].y, '#ffe9a0', 2, 80, 0.35, 6);
      g.ebullets.length = 0;
      g.fx.shake(14);
      g.fx.screenFlash(0.5, '#8affc0');
      audio.evolve();
      startCoil(g, e, o, 0);
    } else {
      roam(g, e, o, dt);
      follow(e, o);
      scaleWave(g, e, o, dt);
    }
  } else if (o.mode === 'coil') {
    const done = coil(g, e, o, dt);
    follow(e, o);
    if (done) closeRing(g, e, o);
  } else {
    if (formHp(e) < 0.5 && !o.rev) {
      o.rev = true;
      banner(g, 'UNUS EST OMNIA', 'boss', '巻き直す');
      audio.evolve();
      startCoil(g, e, o, -e.ring.dir);
      return;
    }
    ringMove(g, e, o, dt);
    ringAttack(g, e, o, dt);
  }
}
// 輪を閉じに来る間は、体に触れてもダメージなし
export const harmless = (e) => !!e.ob && e.ob.mode === 'coil';

// ---------------------------------------------------------------- 描画
const near = { kind: '', open: false, tongue: 0, t: 0, flash: 0, between: null };
export function drawOuroboros(ctx, g, e, glowT, glowK) {
  const o = e.ob, sp = o.sp, ringed = o.mode === 'ring', L = o.L, lite = g.fx.lite || g.fx.ultra;
  const glow = [];
  for (const s of e.segs) if (s.flash > 0) glow.push({ s: (s.idx + 1) * (ringed ? e.ring.step * e.ring.R : o.seg), a: Math.min(1, s.flash / glowT) * glowK });
  if (ringed && o.lit > 0) for (let i = o.k3; i < e.segs.length; i += 3) glow.push({ s: (i + 1) * e.ring.step * e.ring.R, a: 0.9 * o.lit });
  if (o.wv >= 0) for (let i = 0; i < 4; i++) if (o.wv - i * 34 > 20) glow.push({ s: o.wv - i * 34, a: 0.8 - i * 0.18 });
  const pad = 40, see = (x, y) => Math.abs(x - g.player.x) < g.viewW / 2 + pad && Math.abs(y - g.player.y) < g.viewH / 2 + pad;
  const opt = { gild: o.gild, glow, step: ringed || lite ? 2 : 1, see, thick: SIZE.boss };
  drawSerpent(ctx, sp, L, opt);
  if (!see(o.x, o.y) && !g.inView(e, 90)) return;
  // 頭：首の先へ。輪のときは、尾が口に入るよう少し内へ向ける
  const a = Math.atan2(sp.y[0] - sp.y[2], sp.x[0] - sp.x[2]) + (ringed ? e.ring.dir * 0.17 : 0);
  near.kind = o.gild > 60 ? 'aurum' : 'jade';
  near.open = ringed || o.open > 0;
  near.tongue = ringed ? 0 : o.tongue;
  near.t = g.clock;
  near.flash = e.flash > 0 ? Math.min(1, e.flash / glowT) * glowK : 0;
  near.between = ringed && !(o.blend > 0.4) ? () => { const c = Math.floor(76 / DS); drawSerpent(ctx, { x: sp.x.subarray(sp.n - c, sp.n), y: sp.y.subarray(sp.n - c, sp.n), n: c, off: sp.n - c }, L, { gild: o.gild, thick: SIZE.boss }); } : null;
  near.k = SIZE.boss;
  drawSerpentHead(ctx, sp.x[0], sp.y[0], a, near);
}
// 倒したあと：輪が自分を呑み込みながら縮む（k は 0〜1）
export function drawDevour(ctx, f, R, a) {
  if (R < 14) return;
  const V = bodyLen(R), n = Math.max(2, Math.floor(V / DS) + 1), x = new Float32Array(n), y = new Float32Array(n);
  for (let i = 0; i < n; i++) { const b = a - (f.dir * i * DS) / R; x[i] = f.x + Math.cos(b) * R; y[i] = f.y + Math.sin(b) * R; }
  drawSerpent(ctx, { x, y, n }, f.L, { gild: 1e9, thick: SIZE.boss });
  drawSerpentHead(ctx, x[0], y[0], a + f.dir * (Math.PI / 2 + 0.17), { kind: 'aurum', open: true, k: Math.min(1, 0.3 + R / 110) * SIZE.boss });
}
