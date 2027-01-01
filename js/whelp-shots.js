// 子竜の技：食べた宝石を弾にして吐く。弾の形は基本のものだけで、凝った効果は付けない ◆
import { TAU, rand } from './util.js';
import { audio } from './audio.js';
import { softSprite, starSprite } from './render.js';
import { bodyOf } from './weapons.js';
import { shotPic, bigPic, tailPic, moonPic, whelpColor, WIDE, MOUTH } from './whelp-art.js';

// 画面の 1 画素が、盤面でいくつぶんか。竜との戦いではカメラを引くので、大きさや速さは画面の画素で決めて、これを掛ける（いつも同じ大きさに見える）
export const unit = (g) => 1 / (g.zoom * (g.camK || 1));
// 体の横幅。自機が小さくなる戦い（赤い竜）では、子竜も小さく
export const sizeOf = (g, w) => w.S.size * unit(g) * (0.3 + 0.7 * g.bodyScale);
export const mouth = (g, w) => { const D = sizeOf(g, w) / WIDE; return [w.x + w.face * MOUTH[0] * D, w.y + MOUTH[1] * D]; };

// 音：何度も鳴るので、短く小さく
const SOUND = {
  spit: [0.16, () => { audio.tone(640, 0.08, { type: 'triangle', vol: 0.07, slide: 1500 }); audio.tone(3100, 0.1, { vol: 0.02, when: 0.015 }); }],
  dart: [0.12, () => { audio.tone(980, 0.07, { type: 'triangle', vol: 0.045, slide: 2100 }); }],
  ring: [0.4, () => { [1568, 2093, 2637].forEach((f, i) => audio.tone(f, 0.3, { type: 'triangle', vol: 0.035, when: i * 0.025 })); audio.noise(0.16, { vol: 0.07, freq: 1800, slide: 6000, q: 1.2 }); }],
  heavy: [0.36, () => { audio.tone(190, 0.3, { vol: 0.2, slide: 84, attack: 0.012 }); audio.noise(0.2, { vol: 0.05, freq: 500, slide: 1400, q: 1.5 }); }],
  cut: [0.24, () => { audio.noise(0.15, { vol: 0.12, freq: 6200, slide: 1500, q: 1 }); audio.tone(2500, 0.2, { type: 'triangle', vol: 0.025, slide: 2300, when: 0.02 }); }],
  beam: [0.62, () => { audio.tone(880, 0.56, { type: 'sawtooth', vol: 0.022, slide: 700, attack: 0.03 }); audio.tone(1760, 0.5, { vol: 0.03, slide: 1400, attack: 0.03 }); }],
  fall: [0.4, () => { audio.tone(2500, 0.34, { vol: 0.03, slide: 820 }); }],
  land: [0.2, () => { audio.noise(0.09, { vol: 0.1, freq: 2600, slide: 900, q: 1 }); audio.tone(1900, 0.14, { type: 'triangle', vol: 0.03, slide: 1700 }); }],
};
const snd = (k) => { if (audio.throttle(`wh-${k}`, 70)) audio.sample(`wh-${k}`, ...SOUND[k]); };

// 当てる。a：その 1 回。与えた分は、少し間が空いてから 1 つの数字にまとめて出す（w.tell。whelp.js）。
// 貫通や範囲の技は、1 回で当たった 2 体目からだんだん弱める（TRICKS の q。そのままだと、群れを子竜だけで片づけてしまう）
function hit(g, w, e, v, a) {
  const b = bodyOf(e), T = TRICKS[a.id], M = (a.b ||= new Map()), m = M.get(b) || { i: M.size, n: 0 };
  M.set(b, m);
  if (++m.n > (T.most || 99)) return;
  v /= 1 + (T.q || 0) * m.i;
  const d = g.damage(e, v, { wid: null, fixed: true, silent: true }); w.own += d; w.dmg += d; w.shown += v; w.at = e; w.tell = 0.26;
}
const Q = [], S1 = new Set();
// (x, y) から R の中の敵みんなに 1 回ずつ（部位の多い敵も 1 体として数える）
function blast(g, w, x, y, R, v, a) { S1.clear(); for (const e of g.grid.query(x, y, R + 40, Q)) { const b = bodyOf(e); if (!e.alive || e.prop || S1.has(b) || Math.hypot(e.x - x, e.y - y) > R + e.r) continue; S1.add(b); hit(g, w, e, v, a); } }
const aim = (g, w, e) => { const [x, y] = mouth(g, w); return Math.atan2(e.y - y, e.x - x); };
// 石を 1 つ吐く。q 向き・spd 速さ（画面の画素／秒）・o そのほか（v ダメージ、T 飛ぶ秒数、turn 曲がりやすさ、pass 敵を通り抜ける、again 同じ敵にもう一度当たるまでの秒数）
function spit(g, w, a, q, spd, o) { const U = unit(g), [x, y] = mouth(g, w); w.open = 0.14; w.shots.push({ k: 'gem', x, y, vx: Math.cos(q) * spd * U, vy: Math.sin(q) * spd * U, r: 7 * U, h: 8 * U, t: 0, T: 1.5, foe: a.foe, hits: null, a, ...o }); }
// n 発を gap 秒おきに
const beat = (a, n, gap, f) => { while (a.n < n && a.t >= a.n * gap) f(a.n++); return a.n >= n; };
const BEAM = 0.56, REACH = 240;

// name 画面に出す名前・e 撃つ間隔の倍率・k ダメージの倍率（竜 1 体と戦ったとき、どれも同じくらいになるように測って決めた）・q 群れに当たったとき、2 体目から弱める強さ・most 1 回で同じ敵に当たる数の上限（体が重なるほど近いと、全部当たってしまう）・near この近さまで来たら使う。
// run：撃っている間、1 コマごとに呼ぶ。a：t 秒数・n 出した数・v 1 回ぶんのダメージ・foe 狙う敵。終わったら true
export const TRICKS = {
  ball: { name: '火の玉', e: 0.7, k: 1.15, run: (g, w, a) => beat(a, 3, 0.1, () => { spit(g, w, a, aim(g, w, a.foe), 540, { v: a.v / 3 }); snd('spit'); }) },
  flame: { name: '火炎放射', e: 1, k: 1.12, q: 1, near: REACH, run(g, w, a) {
    const U = unit(g), [x, y] = mouth(g, w), q0 = aim(g, w, a.foe);
    if (!a.n) audio.whoosh();
    w.open = 0.12;
    for (let i = 0; i < 3; i++) { const q = q0 + rand(-0.25, 0.25), v = rand(420, 580) * U; w.puffs.push({ x, y, vx: Math.cos(q) * v, vy: Math.sin(q) * v, t: 0, T: rand(0.38, 0.54), s: rand(0.7, 1.05) * U }); }
    return beat(a, 8, 0.08, () => { S1.clear(); for (const e of g.grid.query(x, y, (REACH + 60) * U, Q)) { const b = bodyOf(e), dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) - e.r; if (!e.alive || e.prop || S1.has(b) || d > (REACH + 20) * U) continue; const q = Math.atan2(dy, dx) - q0; if (Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) > 0.3 + e.r / Math.max(40, d + e.r)) continue; S1.add(b); hit(g, w, e, a.v / 8, a); } });
  } },
  three: { name: '3方向', e: 0.9, k: 1.2, run: (g, w, a) => beat(a, 2, 0.17, () => { const q = aim(g, w, a.foe); for (const d of [-0.22, 0, 0.22]) spit(g, w, a, q + d, 500, { v: a.v / 4 }); snd('spit'); }) },
  ring: { name: '全方位', e: 1.1, k: 1.7, q: 0.9, most: 2, run(g, w, a) { const q = rand(TAU); for (let i = 0; i < 14; i++) spit(g, w, a, q + (i / 14) * TAU, 390, { v: a.v / 2 }); snd('ring'); return true; } },
  homing: { name: '追尾', e: 1, k: 1.05, run: (g, w, a) => beat(a, 5, 0.07, (i) => { const L = g.nearestEnemies(w.x, w.y, 5, 900); spit(g, w, a, aim(g, w, a.foe) + (i - 2) * 0.62, 430, { v: a.v / 5, turn: 8, T: 2.6, foe: L[i % L.length] || a.foe }); snd('dart'); }) },
  big: { name: '大玉', e: 1.5, k: 1.35, q: 0.6, run(g, w, a) { const U = unit(g); spit(g, w, a, aim(g, w, a.foe), 170, { v: a.v / 3, k: 'big', r: 18 * U, h: 19 * U, T: 3.2, pass: true, again: 0.24 }); snd('heavy'); return true; } },
  slash: { name: '斬撃', e: 1, k: 1, q: 1, run(g, w, a) { spit(g, w, a, aim(g, w, a.foe), 460, { v: a.v, k: 'moon', r: 30 * unit(g), T: 1.05, pass: true, again: 9 }); snd('cut'); return true; } },
  laser: { name: 'レーザー', e: 1.4, k: 1.08, q: 0.8, run(g, w, a, dt) {
    const U = unit(g), [x, y] = mouth(g, w), q = aim(g, w, a.foe), L = 620 * U;
    if (a.q === undefined) { a.q = q; snd('beam'); }
    a.q += Math.max(-1.6 * dt, Math.min(1.6 * dt, Math.atan2(Math.sin(q - a.q), Math.cos(q - a.q)))); w.open = 0.12;
    const cx = Math.cos(a.q), cy = Math.sin(a.q);
    beat(a, 6, 0.09, () => { S1.clear(); for (const e of g.enemies) { if (!e.alive || e.prop || S1.has(bodyOf(e))) continue; const dx = e.x - x, dy = e.y - y, u = dx * cx + dy * cy; if (u < -e.r || u > L + e.r || Math.abs(dx * cy - dy * cx) > e.r + 8 * U) continue; S1.add(bodyOf(e)); hit(g, w, e, a.v / 6, a); } });
    return a.t >= BEAM;
  } },
  star: { name: '流星', e: 1.3, k: 1.08, q: 0.6, run: (g, w, a) => beat(a, 4, 0.11, (i) => { const U = unit(g), L = g.nearestEnemies(w.x, w.y, 4, 900), e = L[i % L.length] || a.foe, s = e.r * 0.5; w.open = 0.14; w.shots.push({ k: 'star', foe: e, ox: rand(-s, s), oy: rand(-s, s), x: e.x, y: e.y - 900, vx: -150 * U, vy: 340 * U, h: 11 * U, t: 0, T: 0.42, v: a.v / 4, a }); snd('fall'); }) },
};

export function stepShots(g, w, dt, foe) {
  const U = unit(g);
  for (const a of w.acts) { a.t += dt; if (!a.foe.alive) a.foe = foe; a.end = !a.foe || TRICKS[a.id].run(g, w, a, dt); }
  w.acts = w.acts.filter((a) => !a.end);
  for (const s of w.shots) {
    s.t += dt;
    if (s.k === 'star') {
      // 空から、狙った敵へ落ちてくる
      if (s.foe.alive) { s.gx = s.foe.x + s.ox; s.gy = s.foe.y + s.oy; }
      const k = 1 - Math.min(1, s.t / s.T) ** 1.6; s.x = s.gx - s.vx * k; s.y = s.gy - s.vy * k;
      if (s.t >= s.T) { blast(g, w, s.gx, s.gy, 34 * U, s.v, s.a); g.fx.ring(s.gx, s.gy, 4 * U, 30 * U, 0.26, w.col.glow, 3 * U); g.fx.burst(s.gx, s.gy, w.col.glow, 5, 150 * U, 0.35, 8 * U); snd('land'); }
      continue;
    }
    if (s.turn) {
      if (!s.foe || !s.foe.alive) s.foe = foe;
      if (s.foe) { const c = Math.atan2(s.vy, s.vx), q = Math.atan2(s.foe.y - s.y, s.foe.x - s.x) - c, d = Math.atan2(Math.sin(q), Math.cos(q)), n = c + Math.max(-s.turn * dt, Math.min(s.turn * dt, d)), v = Math.hypot(s.vx, s.vy); s.vx = Math.cos(n) * v; s.vy = Math.sin(n) * v; }
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
    for (const e of g.grid.query(s.x, s.y, s.r + 40, Q)) {
      if (!e.alive || e.prop || Math.hypot(e.x - s.x, e.y - s.y) > s.r + e.r) continue;
      if (s.pass) { const b = bodyOf(e), H = (s.hits ||= new Map()); if (H.get(b) > s.t) continue; H.set(b, s.t + s.again); } else s.t = 9;
      hit(g, w, e, s.v, s.a); g.fx.burst(s.x, s.y, w.col.glow, 3, 120 * U, 0.3, 7 * U);
      if (!s.pass) break;
    }
  }
  w.shots = w.shots.filter((s) => s.t < s.T);
  for (const q of w.puffs) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - 1.6 * dt; q.vy *= 1 - 1.6 * dt; }
  w.puffs = w.puffs.filter((q) => q.t < q.T);
}

// ---- 描く。石は先を進む向きへ、大玉は回しながら
const gemAt = (x, pic, X, Y, h, a) => { const D = h * 1.8; x.save(); x.translate(X, Y); x.rotate(a); x.drawImage(pic, -D, -D, D * 2, D * 2); x.restore(); };
const tailAt = (x, pic, X, Y, len, h, a) => { x.save(); x.translate(X, Y); x.rotate(a); x.drawImage(pic, -len, -h, len, h * 2); x.restore(); };
const beamAt = (x, C, x0, y0, x1, y1, U, k) => { x.lineCap = 'round'; for (const [wd, c, al] of [[17, C.c, 0.5], [9, C.glow, 0.8], [3.4, '#ffffff', 1]]) { x.globalAlpha = al * k; x.strokeStyle = c; x.lineWidth = wd * U * (0.4 + 0.6 * k); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); } };
export function drawShots(ctx, g, w) {
  const U = unit(g), C = w.col, gem = g.charId, tail = tailPic(gem), pic = shotPic(gem);
  ctx.globalCompositeOperation = 'lighter';
  for (const q of w.puffs) { const k = q.t / q.T, r = (5 + 32 * k) * q.s; ctx.globalAlpha = 0.44 * (1 - k) ** 0.7; ctx.drawImage(softSprite(k < 0.24 ? C.l : k < 0.6 ? C.glow : C.c), q.x - r, q.y - r, r * 2, r * 2); }
  for (const a of w.acts) if (a.id === 'laser' && a.q !== undefined) { const [x, y] = mouth(g, w), k = Math.min(1, a.t / 0.07, (BEAM - a.t) / 0.14), r = 17 * U * k; beamAt(ctx, C, x, y, x + Math.cos(a.q) * 620 * U, y + Math.sin(a.q) * 620 * U, U, k); ctx.drawImage(starSprite('#ffffff'), x - r, y - r, r * 2, r * 2); }
  for (const s of w.shots) {
    const a = Math.atan2(s.vy, s.vx), out = Math.min(1, (s.T - s.t) / 0.15);
    if (s.k === 'moon') { const h = (30 + 34 * Math.min(1, s.t / 0.4)) * U; ctx.globalAlpha = Math.max(0, out); ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(a); ctx.drawImage(moonPic(gem), -h, -h, h * 2, h * 2); ctx.restore(); continue; }
    ctx.globalAlpha = 0.9 * Math.max(0, out);
    if (s.k === 'big') { const r = s.h * 2.3; ctx.drawImage(softSprite(C.glow), s.x - r, s.y - r, r * 2, r * 2); } else tailAt(ctx, tail, s.x, s.y, s.h * (s.k === 'star' ? 9 : 4.6) * Math.min(1, s.t / 0.1 + 0.2), s.h * 0.9, a);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  for (const s of w.shots) if (s.k === 'big') gemAt(ctx, bigPic(gem), s.x, s.y, s.h * 0.92, s.t * 3.4); else if (s.k !== 'moon') gemAt(ctx, pic, s.x, s.y, s.h, Math.atan2(s.vy, s.vx) + Math.PI / 2);
}

// 技の絵（画面で選ぶとき）。1 枚のキャンバスを使い回して、画像の文字列で返す
const icons = new Map(); let pad = null;
export function trickIcon(id, gem) {
  const key = `${id}:${gem}`;
  if (icons.has(key)) return icons.get(key);
  if (!pad) { pad = document.createElement('canvas'); pad.width = pad.height = 144; }
  const x = pad.getContext('2d'), C = whelpColor(gem), pic = shotPic(gem), tail = tailPic(gem), D = Math.PI / 180;
  x.setTransform(1.5, 0, 0, 1.5, 0, 0); x.clearRect(0, 0, 96, 96);
  // 石 1 つ：(X, Y) へ、a の向きに飛んできた形
  const one = (X, Y, h, a, len) => { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.95; tailAt(x, tail, X, Y, len, h * 0.95, a); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; gemAt(x, pic, X, Y, h, a + Math.PI / 2); };
  const from = (a, d) => [48 + Math.cos(a) * d, 48 + Math.sin(a) * d];
  if (id === 'ball') one(64, 32, 15, -45 * D, 62);
  else if (id === 'three') for (const a of [-125, -55, -90]) one(48 + Math.cos(a * D) * 50, 82 + Math.sin(a * D) * 58, 10.5, a * D, 48);
  else if (id === 'ring') for (let i = 0; i < 8; i++) one(...from(i * 45 * D, 33), 8, i * 45 * D, 25);
  else if (id === 'homing') {
    // 大きく曲がって、的へ向かう
    x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
    const G = x.createLinearGradient(20, 90, 60, 30); G.addColorStop(0, `${C.glow}00`); G.addColorStop(1, C.glow); x.strokeStyle = G;
    for (const [w, a] of [[11, 0.5], [4, 1]]) { x.lineWidth = w; x.globalAlpha = a; x.beginPath(); x.moveTo(30, 88); x.bezierCurveTo(4, 58, 18, 36, 46, 47); x.stroke(); }
    x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; gemAt(x, pic, 50, 48, 13, 100 * D);
    x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.arc(79, 45, 8, 0, TAU); x.moveTo(79, 32); x.lineTo(79, 41); x.moveTo(79, 49); x.lineTo(79, 58); x.moveTo(87, 45); x.lineTo(92, 45); x.stroke();
  }
  else if (id === 'big') { x.globalCompositeOperation = 'lighter'; x.drawImage(softSprite(C.glow), -10, -10, 116, 116); x.globalCompositeOperation = 'source-over'; gemAt(x, bigPic(gem), 48, 48, 30, 0.2); }
  else if (id === 'star') { x.strokeStyle = C.glow; x.lineWidth = 2; x.globalAlpha = 0.6; x.beginPath(); x.ellipse(46, 78, 30, 9, 0, 0, TAU); x.stroke(); x.globalAlpha = 1; for (const [X, Y] of [[26, 46], [68, 38], [45, 70]]) one(X, Y, 10, 114 * D, 52); }
  else if (id === 'slash') { x.save(); x.translate(44, 52); x.rotate(-45 * D); x.drawImage(moonPic(gem), -50, -50, 100, 100); x.restore(); }
  else if (id === 'laser') { x.globalCompositeOperation = 'lighter'; beamAt(x, C, 20, 76, 104, -8, 1.15, 1); x.globalAlpha = 1; x.drawImage(starSprite('#ffffff'), -4, 52, 48, 48); x.globalCompositeOperation = 'source-over'; }
  else {
    // 口から扇に広がる炎：外・中・芯の 3 枚
    x.globalCompositeOperation = 'lighter'; x.translate(12, 84); x.rotate(-45 * D);
    for (const [len, wd, c, a] of [[92, 34, C.c, 0.75], [74, 23, C.glow, 0.8], [48, 11, C.l, 0.95]]) { const G = x.createLinearGradient(0, 0, len, 0); G.addColorStop(0, c); G.addColorStop(0.6, c); G.addColorStop(1, `${C.glow}00`); x.fillStyle = G; x.globalAlpha = a; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(len * 0.3, -wd * 0.3, len * 0.5, -wd * 1.1, len * 0.86, -wd * 0.92); x.quadraticCurveTo(len * 0.8, -wd * 0.5, len, -wd * 0.12); x.quadraticCurveTo(len * 0.82, wd * 0.22, len * 0.88, wd * 0.86); x.bezierCurveTo(len * 0.5, wd * 1.05, len * 0.3, wd * 0.3, 0, 0); x.fill(); }
    x.setTransform(1.5, 0, 0, 1.5, 0, 0); x.globalCompositeOperation = 'source-over';
  }
  x.globalAlpha = 1; icons.set(key, pad.toDataURL());
  return icons.get(key);
}
