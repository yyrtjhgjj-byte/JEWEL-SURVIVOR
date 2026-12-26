// =====================================================================
//  赤い竜の決着（hurl）。筋は、ヨハネの黙示録 12 章 7〜9 節（天の戦いと墜落）と 20 章 1〜3 節（鎖で縛り、底知れぬ所に投げ込み、封印する）。
//  あがく竜に、自機が天へ光を放つ → 天が開き、六つの翼の剣と、光の軍勢が降りる → 光が頭を 1 つずつ撃ち、頭になっていた竜の幻が離れて昇っていく
//  → 剣が胸を貫く → 竜が天から投げ落とされ、雲を破って地に激突する → 光の鎖が縛り、開いた淵へ引きずり込む → 闇の中で七対の目が消え、封印が閉じる → 落とされた星が空へ帰り、夜が明ける。
//  ゲームを止めて流し、2 回目からは「スキップ」を出す（save.seen.dracoEnd。仕組みは nid-scene.js の play）。時刻は曲（dracoend。150 BPM）の小節に合わせる
// =====================================================================
import { TAU, rand, pick } from './util.js';
import { audio } from './audio.js';
import { softSprite, starSprite, bakedArt } from './render.js';
import { GEMS } from './data.js';
import { coinRain } from './duel.js';
import { hashRng } from './gimmick-kit.js';
import { play, gem } from './nid-scene.js';
import { HEADS, neckOf } from './draco-body.js';
import { frame, place, sway, drawDraco, drawHeaven, drawClouds, now, smooth, span, topOf, mouthOf, GOLD } from './draco.js';
import { LAND, dropMoves, drawCrown } from './draco-moves.js';
import { mix, out, lum, cam, wave, fan, bits, burst, tmp, snap, freeTmp, spirit, again } from './draco-scene.js';

const T0 = 2, at = (bar, beat = 0) => T0 + ((bar - 1) * 4 + beat) * 0.4;
const K = { charge: 0.6, beam: 1.35, open: at(1), sword: at(1, 1.5), wings: at(2), last: at(4, 2), dive: at(5) - 0.28, hit: at(5), go: at(5) + 0.3, cast: at(5) + 0.8, cloud: at(6, 2.2), land: at(7), pit: at(8, 2), eyes: at(9, 1), shut: at(10) - 0.45, seal: at(10), dawn: at(10, 2.5), end: at(13, 1) };
const STRIKE = [[0, at(3)], [6, at(3, 1)], [1, at(3, 2)], [5, at(3, 3)], [2, at(4)], [4, at(4, 1)]], CHAIN = [at(7, 2), at(7, 3), at(8), at(8, 1)];
export function hurl(g, e) {
  const n = e.nd, A = g.duel.arena, p = g.player, F = frame(g), q = F.q, C = { x: F.x, y: A.y1 - Math.min(262, F.h * 0.42) }, from = { x: p.x, y: p.y }, low = { x: F.x, y: A.y1 - 70 }, r = hashRng(30, 20, 3);
  n.c = null; dropMoves(e); coinRain(g); n.lift = 0; n.gift = null;
  g.duel.shots = null;
  n.roar = 1.6; audio.stopBgm(); audio.roar(1); g.hooks.haptic();
  const D = { F, C, low, mini: g.duel.mini || 0, hov: { x: F.x, y: F.y - 372 * q }, fly: HEADS.map(() => null), souls: [], up: [], hit: [], lances: [],
    // 光の軍勢：剣を囲む三重の輪
    host: Array.from({ length: 42 }, (_, j) => { const ring = j % 3, m = Math.floor(j / 3); return { R: [150, 200, 250][ring], a: -Math.PI / 2 + ((m + (ring % 2) * 0.5) / 13.5 - 0.5) * 4.2, t: K.open + 0.25 + j * 0.022, w: ring % 2 ? 0.05 : -0.05, squad: Math.floor(j / 7), ph: r() * TAU }; }),
    rocks: Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * TAU + r() * 0.14; return { a, d: 1 + r() * 0.16, s: 13 + r() * 21, v: Array.from({ length: 6 }, () => 0.7 + r() * 0.5) }; }),
    cracks: Array.from({ length: 20 }, (_, i) => { let a = (i / 20) * TAU + r() * 0.2, d = 0; const L = []; for (let j = 0; j < 6; j++) { L.push([a, d]); a += (r() - 0.5) * 0.26; d += 26 + r() * 40; } return L; }),
    drop: Array.from({ length: 12 }, () => ({ x: r(), y: r(), v: 0.5 + r() * 0.9, s: 0.5 + r() })), puff: Array.from({ length: 46 }, () => ({ x: r(), y: r(), z: 0.35 + r() })) };
  const done = (M) => {
    freeTmp();
    g.duel.mini = 0;
    p.x = low.x; p.y = low.y;
    for (const s of n.stars) { s.on = 1; s.off = 0; }
    g.duel.heaven = n; g.duel.seal = C; g.duel.hymn = !M.skip;
    e.floor = 0; e.invulnT = 0; e.asleep = false; e.x = C.x; e.y = C.y;
    g.damage(e, e.hp * 2 + 9, { wid: null, fixed: true });
  };
  if (again(g)) { p.x = from.x; p.y = from.y; low.x = from.x; low.y = from.y; done({ skip: true }); return; }
  play(g, e, 'dracoEnd', K.end, {
    step(M, dt) { step(M, dt, D, { g, e, n, F, C, A, p, from, low }); },
    draw(M, ctx, S) { draw(M, ctx, S, D); },
    done,
  });
}
// 頭と首を、力なく振り回される形・垂れた形にする
function flail(n, F, T, limp) {
  for (let i = 0; i < 7; i++) {
    const s = HEADS[i].h[0] < 0 ? -1 : 1, o = limp ? { ox: HEADS[i].face ? 0 : s * 16, oy: (HEADS[i].face ? 96 : 128 - i % 3 * 16) + 3 * Math.sin(T * 1.6 + i), oa: HEADS[i].face ? 0 : s * 0.75 } : { ox: Math.sin(T * 9 + i * 1.3) * 30, oy: -34 + Math.cos(T * 8 + i) * 26, oa: Math.sin(T * 10 + i * 2) * 0.55 };
    n.H[i].oa = o.oa; n.H[i].open = 1; n.H[i].glow = 0;
    n.N[i] = neckOf(i, F.x, F.y, F.q, { ox: o.ox * F.q, oy: o.oy * F.q, oa: o.oa, k: 1 });
  }
}
function step(M, dt, D, { g, e, n, F, C, A, p, from, low }) {
  const t = M.t, on = M.once, q = F.q, T = now(g), ring = (x, y, r, c, T1 = 0.6, d = 0) => D.hit.push({ x, y, r, c, t: -d, T: T1 });
  n.roar = Math.max(0, n.roar - dt * 0.8);
  if (t < K.go) { place(g, e); sway(g, e, dt); }
  p.x = mix(from.x, low.x, smooth(span(t, 0, 0.8))); p.y = mix(from.y, low.y, smooth(span(t, 0, 0.8)));
  // 1 あがき：冠のひびから光がもれ、七つの頭が吠える
  if (t < K.open && Math.random() < dt * 26) { const i = Math.floor(rand(7)), [x, y] = mouthOf(n, i); burst(M, x, y, 3, 420, 24, ['#ff5a1f', '#ffb03a'], { a: -Math.PI / 2, fan: 0.9 }); }
  on('r2', 0.75, () => { n.roar = 1.2; audio.roar(0.7); M.shake(10); });
  on('charge', K.charge, () => audio.evolve());
  if (t > K.charge && t < K.beam) { const a = rand(TAU), d = rand(60, 150); M.P.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, vx: -Math.cos(a) * d * 3, vy: -Math.sin(a) * d * 3, t: 0, T: 0.32, s: rand(8, 16), c: pick(['#ffffff', '#ffd27a']) }); }
  on('beam', K.beam, () => { audio.thunder(); audio.whoosh(); g.hooks.haptic(); M.shake(16); ring(p.x, p.y, 200, '#ffffff'); });
  // 2 天が開く
  on('open', K.open, () => { audio.playBgm('dracoend'); audio.miracle(); M.shake(8); ring(F.x, F.y - 560 * q, 620, '#ffe6b0', 1.2); });
  on('wings', K.wings, () => { audio.whoosh(); audio.eagle(); M.shake(8); ring(D.hov.x, D.hov.y, 420, '#fff6d8', 0.8); burst(M, D.hov.x, D.hov.y, 40, 620, 18, ['#ffffff', '#ffe6a8']); });
  if (t > K.wings && t < K.last && Math.random() < dt * 22) { const L = [0, 1, 2, 3, 4, 5, 6].filter((i) => !n.H[i].dead), i = pick(L), [x, y] = mouthOf(n, i); n.H[i].on = 0.3; M.P.push({ x, y, vx: rand(-90, 90), vy: rand(-760, -480), drag: 0.5, t: 0, T: rand(0.5, 0.8), s: rand(18, 34), c: pick(['#ff5a1f', '#ff8a3d', '#ffd23d']) }); }
  // 3 光が、頭を 1 つずつ撃つ
  STRIKE.forEach(([i, s], k) => {
    if (t > s - 0.2 && !D.lances[k] && !M.skip) { const L = D.host.filter((o) => o.squad === k), [x, y] = topOf(n, i); D.lances[k] = L.map((o) => { const P = post(D, o, t); o.gone = true; return { x0: P[0], y0: P[1], x: x + rand(-16, 16), y: y + rand(0, 40), t: 0 }; }); audio.whoosh(); }
    on(`s${i}`, s, () => { const [x, y] = topOf(n, i), h = LAND[i].h; M.shake(20); audio.slash(); audio.thunder(); audio.bell(k); g.hooks.haptic(); ring(x, y, 260, h); ring(x, y, 130, '#ffffff', 0.35); burst(M, x, y + 20, 26, 640, 22, [h, '#ffffff', '#ffe6a8']); n.H[i].kick = 3; lose(D, n, i, x, y, F, C); D.souls.push({ i, x, y: y + 20, t: 0 }); });
  });
  for (const L of D.lances) if (L) for (const o of L) o.t += dt;
  on('last', K.last, () => { n.roar = 2; n.beat = 1.2; audio.roar(1); g.hooks.haptic(); M.shake(16); });
  if (t > K.last && t < K.hit) { n.H[3].on = 0.2; n.H[3].glow = 1; const [x, y] = mouthOf(n, 3); for (let i = 0; i < 3; i++) M.P.push({ x: x + rand(-10, 10), y, vx: rand(-70, 70), vy: rand(-1300, -900), drag: 0.4, t: 0, T: rand(0.2, 0.34), s: rand(22, 46), c: pick(['#ff5a1f', '#ff8a3d', '#ffd23d']) }); M.sh = Math.max(M.sh, 5); }
  // 4 剣が貫く
  on('dive', K.dive, () => { audio.whoosh(); audio.eagle(); });
  on('hit', K.hit, () => { M.P.length = 0; audio.slash(); audio.bomb(true); audio.organ(0); g.hooks.haptic(); });
  on('go', K.go, () => { const [x, y] = [F.x, F.y - 20 * q]; audio.thunder(); audio.bomb(true); audio.roar(0.8); g.hooks.haptic(); M.shake(44); for (let i = 0; i < 4; i++) ring(x, y, 760, ['#ffffff', '#ffe6a8', '#ff8a3d', '#ff3a24'][i], 0.8, i * 0.06); burst(M, x, y, 90, 1100, 28, ['#ffffff', '#ffe6a8', '#ff8a3d']); for (let i = 0; i < 40; i++) { const a = rand(TAU), v = rand(500, 1500); M.P.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.4, t: 0, T: rand(0.4, 0.9), s: rand(10, 28), k: 'shard', c: pick(['#ffffff', '#ffd98a', '#ff9a6a']), a, w: 0 }); } n.H[3].dead = true; { const [cx, cy] = topOf(n, 3); lose(D, n, 3, cx, cy, F, C); D.souls.push({ i: 3, x: F.x, y: F.y - 60 * q, t: 0 }); } });
  // 5 墜落
  on('cast', K.cast, () => { M.P.length = 0; D.hit.length = 0; audio.whoosh(); audio.roar(0.6); });
  on('cloud', K.cloud, () => { audio.whoosh(); audio.thunder(); M.shake(20); });
  if (t >= K.go && t < K.land) { n.flap = Math.sin(T * 13); flail(n, F, T, false); }
  // 6 地に落ちる・鎖・淵・封印
  on('land', K.land, () => { M.P.length = 0; audio.bomb(true); audio.thunder(); audio.gnaw(); g.hooks.haptic(); M.shake(60); for (let i = 0; i < 4; i++) ring(C.x, C.y, 700, ['#ffffff', '#ffd27a', '#ff6a3a', '#6a3a2a'][i], 1, i * 0.08); burst(M, C.x, C.y, 70, 980, 34, ['#ff5a1f', '#ffb03a', '#ffe08a'], { sy: 0.6 }); burst(M, C.x, C.y, 46, 880, 15, ['#3a201c', '#5a342a', '#7a4a38'], { a: -Math.PI / 2, fan: 1.25, p: { k: 'rock', g: 1100, drag: 0.4 } }); for (let i = 0; i < 26; i++) { const a = rand(TAU); M.P.push({ x: C.x + Math.cos(a) * 130, y: C.y + Math.sin(a) * 80, vx: Math.cos(a) * rand(60, 260), vy: Math.sin(a) * rand(30, 130) - rand(20, 90), drag: 1.6, t: 0, T: rand(1, 2), s: rand(50, 110), c: '#4a2a22', al: 0.5 }); } });
  if (t >= K.land) { n.flap = -0.4; flail(n, F, T, true); }
  CHAIN.forEach((s, i) => on(`ch${i}`, s, () => { audio.clink(1); audio.taiko(0.9); audio.slash(); M.shake(13); for (const d of [0, 1]) { const [x, y] = anchor(C, q, i, d); burst(M, x, y, 10, 330, 16, ['#ffe6a8', '#ffffff']); } }));
  on('pit', K.pit, () => { audio.deep(); audio.gnaw(); g.hooks.haptic(); M.shake(24); });
  if (t > K.pit && t < K.shut) M.sh = Math.max(M.sh, 4);
  on('moan', K.pit + 0.5, () => { audio.roar(0.35); });
  on('shut', K.shut, () => audio.whoosh());
  on('seal', K.seal, () => { audio.bomb(true); audio.taiko(1); audio.thunder(); g.hooks.haptic(); M.shake(40); for (let i = 0; i < 3; i++) ring(C.x, C.y, 640, ['#ffffff', '#ffe6a8', '#ffb84a'][i], 1, i * 0.09); burst(M, C.x, C.y, 50, 700, 20, ['#ffe6a8', '#ffffff', '#ffc24a'], { sy: 0.62 }); burst(M, C.x, C.y, 26, 640, 11, ['#3a201c', '#5a342a'], { a: -Math.PI / 2, fan: 1.4, p: { k: 'rock', g: 1000, drag: 0.5 } }); });
  // 7 星が空へ帰り、夜が明ける
  const L = n.stars;
  if (t < K.dawn) for (const s of L) { if (t > K.cast) s.on = Math.max(0, s.on - dt * 0.8); s.off = 9; }
  if (t > K.dawn && D.up.length < 96) { const m = Math.min(96, Math.floor(span(t, K.dawn, K.dawn + 1.9) * 96)); while (D.up.length < m) { const j = D.up.length, s = L[(j * 7) % L.length]; D.up.push({ x: A.x0 + rand(0.02, 0.98) * F.w, y: rand(F.y0 + 60, A.y1 - 10), t: 0, T: rand(1.1, 1.8), s, v: rand(-30, 30) }); if (j % 10 === 0) audio.bell((j / 10) % 7); } }
  for (const o of D.up) { const was = o.t; o.t += dt; if (was < o.T && o.t >= o.T) { o.s.on = 1; o.s.off = 0; } }
  for (const o of D.souls) o.t += dt;
  for (const o of D.fly) if (o) { o.t += dt; o.vy += 760 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.w * dt; }
  for (const o of D.hit) o.t += dt;
  D.hit = D.hit.filter((o) => o.t < o.T);
}
// 頭が力を失う：冠が飛ぶ
function lose(D, n, i, x, y, F, C) { n.H[i].dead = true; n.H[i].on = 0; if (n.H[i].crown) D.fly[i] = { x, y, vx: (x - F.x) * 0.9 + rand(-60, 60), vy: rand(-420, -260), a: 0, w: rand(-8, 8), t: 0 }; n.H[i].crown = false; void C; }
const post = (D, o, t) => { const u = out((t - o.t) / 0.7), a = o.a + (t - o.t) * o.w; return [D.F.x + Math.cos(a) * o.R * u, D.hov.y + 20 * D.F.q + Math.sin(a) * o.R * 0.92 * u + Math.sin(t * 2 + o.ph) * 4]; };
const anchor = (C, q, i, d) => { const a = [0.42, -0.42, 0.95, -0.95][i] + d * Math.PI; return [C.x + Math.cos(a) * 252 * q, C.y + Math.sin(a) * 172 * q]; };

// ================================================================ 絵
// 翼：根もとが左下。羽を三重に並べる
const wingArt = () => tmp('wing', 460, 360, (x) => {
  const arm = (u) => [24 + 250 * u, 292 - 250 * Math.sin(u * 1.5) ** 0.9 + 26 * u], fea = (px, py, a, l, w, c0, c1) => { x.save(); x.translate(px, py); x.rotate(a); const G = x.createLinearGradient(0, 0, l, 0); G.addColorStop(0, c0); G.addColorStop(1, c1); x.fillStyle = G; x.beginPath(); x.moveTo(0, -w * 0.5); x.quadraticCurveTo(l * 0.55, -w, l, 0); x.quadraticCurveTo(l * 0.5, w * 0.9, 0, w * 0.5); x.closePath(); x.fill(); x.strokeStyle = 'rgba(214,146,40,0.55)'; x.lineWidth = 1.1; x.stroke(); x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(0, 0); x.lineTo(l * 0.9, 0); x.stroke(); x.restore(); };
  for (const [n, l0, l1, w, a0, a1, c0, c1] of [[13, 96, 196, 13, 1.75, -0.2, '#ffe9b4', 'rgba(255,206,110,0.92)'], [11, 74, 128, 13, 1.62, 0.02, '#fff4d4', 'rgba(255,226,150,0.96)'], [10, 44, 74, 12, 1.5, 0.15, '#ffffff', '#ffefc4']]) for (let i = 0; i < n; i++) { const u = i / (n - 1), [px, py] = arm(u * 0.98); fea(px, py, a0 + (a1 - a0) * u ** 1.15, l0 + (l1 - l0) * u, w, c0, c1); }
  x.lineCap = 'round'; for (const [w, c] of [[15, 'rgba(214,146,40,0.7)'], [12, '#fffaf0']]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); for (let i = 0; i <= 14; i++) x.lineTo(...arm(i / 14)); x.stroke(); }
});
// 剣：切っ先が下。柄頭は自機の宝石の色
const swordArt = (col) => tmp('sword', 240, 760, (x) => {
  const glow = x.createLinearGradient(0, 200, 0, 760); glow.addColorStop(0, 'rgba(255,214,120,0.5)'); glow.addColorStop(1, 'rgba(255,214,120,0)'); x.fillStyle = glow; x.beginPath(); x.moveTo(70, 210); x.lineTo(170, 210); x.lineTo(120, 758); x.closePath(); x.fill();
  const G = x.createLinearGradient(94, 0, 146, 0); G.addColorStop(0, '#fff6da'); G.addColorStop(0.42, '#ffffff'); G.addColorStop(0.5, '#e8c882'); G.addColorStop(0.58, '#fffdf4'); G.addColorStop(1, '#ffd98a');
  x.fillStyle = G; x.strokeStyle = '#a8680e'; x.lineWidth = 3; x.lineJoin = 'round'; x.beginPath(); x.moveTo(95, 222); x.lineTo(145, 222); x.lineTo(139, 640); x.lineTo(120, 738); x.lineTo(101, 640); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(190,120,20,0.8)'; x.lineWidth = 2; x.beginPath(); x.moveTo(120, 240); x.lineTo(120, 640); x.stroke(); for (let i = 0; i < 7; i++) { const y = 268 + i * 50; x.fillStyle = LAND[i].h; x.beginPath(); x.moveTo(120, y - 9); x.lineTo(127, y); x.lineTo(120, y + 9); x.lineTo(113, y); x.closePath(); x.fill(); x.lineWidth = 1.2; x.stroke(); }
  // つば：三日月の形
  x.beginPath(); x.moveTo(16, 176); x.quadraticCurveTo(120, 238, 224, 176); x.quadraticCurveTo(206, 238, 120, 246); x.quadraticCurveTo(34, 238, 16, 176); x.closePath(); const H = x.createLinearGradient(0, 176, 0, 246); H.addColorStop(0, '#fff2c4'); H.addColorStop(1, '#d8962a'); x.fillStyle = H; x.fill(); x.strokeStyle = '#7a4306'; x.lineWidth = 3; x.stroke();
  x.fillStyle = '#5a2f10'; x.beginPath(); x.roundRect(109, 96, 22, 122, 6); x.fill(); x.stroke(); x.strokeStyle = '#ffd27a'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(109, 112 + i * 18); x.lineTo(131, 104 + i * 18); x.stroke(); }
  const P = x.createRadialGradient(112, 60, 3, 120, 68, 30); P.addColorStop(0, '#ffffff'); P.addColorStop(0.4, col); P.addColorStop(1, '#1a0408'); x.beginPath(); x.arc(120, 68, 27, 0, TAU); x.fillStyle = P; x.fill(); x.strokeStyle = '#d8962a'; x.lineWidth = 6; x.stroke(); x.strokeStyle = '#7a4306'; x.lineWidth = 1.6; x.beginPath(); x.arc(120, 68, 30.5, 0, TAU); x.stroke();
});
// 光の軍勢の 1 人：翼の光
const angelArt = () => tmp('angel', 110, 96, (x) => { x.translate(55, 50); for (const s of [-1, 1]) { x.save(); x.scale(s, 1); const G = x.createLinearGradient(0, 0, 50, -20); G.addColorStop(0, '#ffffff'); G.addColorStop(1, 'rgba(255,214,130,0.85)'); x.fillStyle = G; x.beginPath(); x.moveTo(3, -6); x.quadraticCurveTo(20, -40, 50, -34); x.quadraticCurveTo(42, -20, 45, -14); x.quadraticCurveTo(34, -10, 33, 0); x.quadraticCurveTo(22, 0, 18, 12); x.quadraticCurveTo(9, 10, 3, 14); x.closePath(); x.fill(); x.restore(); } x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(0, -18); x.quadraticCurveTo(7, -4, 4, 14); x.lineTo(0, 40); x.lineTo(-4, 14); x.quadraticCurveTo(-7, -4, 0, -18); x.fill(); x.beginPath(); x.arc(0, -20, 5, 0, TAU); x.fill(); x.strokeStyle = '#ffd86a'; x.lineWidth = 1.8; x.beginPath(); x.ellipse(0, -29, 9, 3, 0, 0, TAU); x.stroke(); });
// 六つの翼の剣。wing 翼の開き、y は剣のまんなか、sc 大きさ
const SWORD = 440;
function sword(ctx, x, y, sc, wing, al, T, col, rot = 0) {
  if (al <= 0) return;
  const w = wingArt(), s = swordArt(col), h = SWORD * sc;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha = al;
  if (wing > 0) for (const [r0, k, dy] of [[0.62, 0.74, 34], [-0.62, 0.92, -26], [-0.02, 1.06, 4]]) for (const d of [-1, 1]) { ctx.save(); ctx.scale(d, 1); ctx.translate(10 * sc, (-110 + dy) * sc); ctx.rotate(r0 * wing + (1 - wing) * 1.35 + Math.sin(T * 2.6 + r0 * 3) * 0.05 * wing); ctx.scale((0.35 + 0.65 * wing) * k * sc * 0.62, k * sc * 0.62); ctx.drawImage(w, -24, -292); ctx.restore(); }
  ctx.drawImage(s, (-h * 240) / 760 / 2, -h / 2, (h * 240) / 760, h);
  ctx.restore(); ctx.globalAlpha = 1;
}
// 光の輪と、十二の星
function halo(ctx, x, y, R, a, T) {
  if (a <= 0) return;
  ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#ffdf9a';
  for (const [r, w, k] of [[1, 3, 0.9], [0.93, 1.2, 0.7], [1.16, 1.2, 0.5]]) { ctx.globalAlpha = a * k; ctx.lineWidth = w; ctx.beginPath(); ctx.arc(x, y, R * r, 0, TAU); ctx.stroke(); }
  for (let i = 0; i < 12; i++) { const q = (i / 12) * TAU + T * 0.24, s = 17; ctx.globalAlpha = a; ctx.drawImage(starSprite('#fff4d0'), x + Math.cos(q) * R * 1.05 - s, y + Math.sin(q) * R * 1.05 - s, s * 2, s * 2); }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
// 鎖：両端を結ぶ。k 伸び具合、sag たるみ
function chain(ctx, x0, y0, x1, y1, k, sag, glow) {
  const L = Math.hypot(x1 - x0, y1 - y0), m = Math.max(4, Math.round((L + Math.abs(sag)) / 15)), P = (u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + sag * 4 * u * (1 - u)];
  for (let i = 0; i < m * k; i++) {
    const u = (i + 0.5) / m, [x, y] = P(u), [a, b] = P(Math.min(1, u + 0.02)), r = Math.atan2(b - y, a - x);
    ctx.save(); ctx.translate(x, y); ctx.rotate(r); ctx.beginPath(); if (i % 2) ctx.roundRect(-10, -2.6, 20, 5.2, 2.6); else ctx.ellipse(0, 0, 10.5, 6.6, 0, 0, TAU);
    ctx.lineWidth = i % 2 ? 3 : 6.4; ctx.strokeStyle = '#2a1604'; ctx.stroke(); if (i % 2) { ctx.fillStyle = '#e0a83a'; ctx.fill(); } else { ctx.lineWidth = 3.6; ctx.strokeStyle = '#ffd76a'; ctx.stroke(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#fff6d0'; ctx.stroke(); }
    ctx.restore();
    if (glow > 0 && i % 2 === 0) lum(ctx, '#ffc24a', x, y, 24, 0.5 * glow);
  }
  if (k < 1) { const [x, y] = P(k); lum(ctx, '#ffffff', x, y, 40, 1); }
}
// 封印：石の円盤に、金の線と、七つの地の宝石。まわりの字は黙示録 20 章 3 節（ウルガタ）「彼を淵に投げ込み、閉ざし、その上に封印した」
const SEAL_R = 150;
const seal = (line) => bakedArt(`dracoseal${line}`, SEAL_R + 8, 1, (x) => {
  const R = SEAL_R, gold = line ? '#ffe6a0' : '#c8922e';
  if (!line) { const G = x.createRadialGradient(-30, -40, 10, 0, 0, R); G.addColorStop(0, '#6a5444'); G.addColorStop(0.7, '#3c2c26'); G.addColorStop(1, '#1e1412'); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.fillStyle = G; x.fill(); x.lineWidth = 6; x.strokeStyle = '#120a08'; x.stroke(); }
  x.strokeStyle = x.fillStyle = gold; x.lineJoin = 'round';
  for (const [r, w] of [[143, 3.4], [138, 1.2], [112, 2.4], [107, 1], [58, 2.2], [53, 1]]) { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }
  const S = 'ET MISIT EUM IN ABYSSUM · ET CLAUSIT · ET SIGNAVIT SUPER ILLUM · '; x.font = '700 15px "Space Grotesk", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < S.length; i++) { const a = (i / S.length) * TAU - Math.PI / 2; x.save(); x.rotate(a + Math.PI / 2); x.translate(0, -125); x.fillText(S[i], 0, 0); x.restore(); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU - Math.PI / 2, b = ((i + 3) / 7) * TAU - Math.PI / 2; x.lineWidth = 1.6; x.beginPath(); x.moveTo(Math.cos(a) * 107, Math.sin(a) * 107); x.lineTo(Math.cos(b) * 107, Math.sin(b) * 107); x.stroke(); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU - Math.PI / 2; x.beginPath(); x.arc(Math.cos(a) * 88, Math.sin(a) * 88, 10, 0, TAU); x.fillStyle = LAND[i].h; x.fill(); x.lineWidth = 3; x.strokeStyle = gold; x.stroke(); }
  // まんなかに剣
  x.fillStyle = line ? gold : '#241814'; x.beginPath(); x.arc(0, 0, 50, 0, TAU); if (!line) x.fill(); x.fillStyle = gold; x.beginPath(); x.moveTo(-5, -20); x.lineTo(5, -20); x.lineTo(4, 34); x.lineTo(0, 44); x.lineTo(-4, 34); x.closePath(); x.fill(); x.fillRect(-20, -25, 40, 6); x.fillRect(-3, -42, 6, 18); x.beginPath(); x.arc(0, -43, 6, 0, TAU); x.fill(); x.lineWidth = 3; for (const s of [-1, 1]) for (const k of [-0.5, 0, 0.5]) { x.beginPath(); x.moveTo(s * 7, -14); x.quadraticCurveTo(s * 26, -18 + k * 26, s * 42, -8 + k * 44); x.stroke(); }
});
export function drawSeal(ctx, x, y, k, rot, glow, T) {
  const b = seal(0), l = seal(1), h = b.half * k;
  ctx.save(); ctx.translate(x, y); ctx.scale(1, 0.62); ctx.rotate(rot);
  ctx.drawImage(b, -h, -h, h * 2, h * 2); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, glow); ctx.drawImage(l, -h, -h, h * 2, h * 2); if (glow > 0.5) { ctx.globalAlpha = (glow - 0.5) * 0.8; ctx.drawImage(l, -h * 1.02, -h * 1.02, h * 2.04, h * 2.04); }
  ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; void T;
}

// ================================================================ 場面
function draw(M, ctx, S, D) {
  if (M.t < K.cast) sky(M, ctx, S, D); else if (M.t < K.land) fall(M, ctx, S, D); else ground(M, ctx, S, D);
}
// 1〜4：天の戦い
function sky(M, ctx, S, D) {
  const { g, e, t } = M, n = e.nd, F = D.F, q = F.q, T = now(g), p = g.player, H = M.home, col = (GEMS[g.charId] || GEMS.ruby).color, gx = F.x, gy = F.y - 590 * q;
  const tilt = smooth(span(t, K.beam + 0.15, K.open + 1)), strike = smooth(span(t, at(3) - 0.5, at(3))), end = smooth(span(t, K.dive - 0.1, K.hit));
  let k = 1.04 - 0.08 * tilt + 0.1 * strike + 0.16 * end; for (const [, s] of STRIKE) { const u = t - s; if (u > 0 && u < 0.3) k += 0.035 * (1 - u / 0.3); }
  const fy = mix(mix(mix(H.y, F.y - 150 * q, tilt), F.y - 96 * q, strike), F.y - 20 * q, end);
  cam(M, ctx, S, H.x, fy, k);
  drawHeaven(ctx, g, n, 1);
  // 天の門：雲が輪になって開き、光が降る
  const op = out(span(t, K.open - 0.1, K.open + 1.1));
  if (op > 0) {
    lum(ctx, '#ffb84a', gx, gy, 640 * op, 0.75, 0.8); lum(ctx, '#ffe9b0', gx, gy, 400 * op, 0.85, 0.7); lum(ctx, '#ffffff', gx, gy, 210 * op, 0.9, 0.62);
    ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 9; i++) { const w = (30 + 22 * Math.sin(T * 1.7 + i * 2)) * op, x = gx + (i - 4) * 34, y1 = F.y + 420 * q, G = ctx.createLinearGradient(0, gy, 0, y1); G.addColorStop(0, `rgba(255,236,170,${0.42 * op * (0.7 + 0.3 * Math.sin(T * 2.3 + i * 1.3))})`); G.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(x - w * 0.4, gy); ctx.lineTo(x + w * 0.4, gy); ctx.lineTo(x + (i - 4) * 62 + w * 2.6, y1); ctx.lineTo(x + (i - 4) * 62 - w * 2.6, y1); ctx.fill(); } ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU + T * 0.06, r = (120 + 250 * op) * (1 + 0.1 * Math.sin(i * 3.7)), x = gx + Math.cos(a) * r, y = gy + Math.sin(a) * r * 0.6, R = 92 + 34 * Math.sin(i * 5.1); ctx.globalAlpha = 0.72 * op; ctx.drawImage(softSprite(i % 3 ? '#7a2a2e' : '#e8a060'), x - R, y - R * 0.55, R * 2, R * 1.1); } ctx.globalAlpha = 1;
  }
  drawClouds(ctx, g, 1);
  // 軍勢
  const an = angelArt();
  for (const o of D.host) { if (t < o.t || o.gone) continue; const [x, y] = post(D, o, t), u = Math.min(1, (t - o.t) / 0.3), s = 52 * q, f = 0.72 + 0.28 * Math.sin(T * 8 + o.ph); lum(ctx, '#ffd98a', x, y, 40 * q, 0.6 * u); ctx.globalAlpha = u; ctx.drawImage(an, x - s * 0.5 * f, y - s * 0.45, s * f, s * 0.87); } ctx.globalAlpha = 1;
  // 剣
  const rise = smooth(span(t, K.sword, K.wings)), wing = out(span(t, K.wings - 0.1, K.wings + 0.6)) * (1 - 0.25 * end), aim = smooth(span(t, K.last, K.dive)), dv = span(t, K.dive, K.hit) ** 2, sy = mix(mix(mix(gy, D.hov.y, rise), D.hov.y - 70 * q, aim), F.y - 116 * q, dv), hit = t >= K.hit;
  const sc = q * mix(0.5, 1, rise);
  halo(ctx, F.x, sy - 90 * q, 118 * q * wing, 0.9 * wing * (1 - end), T); lum(ctx, '#ffd98a', F.x, sy - 60 * q, 330 * q * rise, 0.55 * rise); fan(ctx, F.x, sy - 80 * q, 14, 380 * q, '#fff0c8', 0.2 * wing, T * 0.2, T);
  if (!hit) sword(ctx, F.x, sy, sc, wing, rise, T, col);
  // 竜
  const sh = t > K.go ? 0 : Math.sin(T * 40) * 1.6 * span(t, at(3), K.last);
  if (t < K.go) { ctx.save(); drawDraco(ctx, g, e); ctx.restore(); drawClouds(ctx, g, 1, true); }
  void sh;
  // 首が 1 本になった竜の、天へ吐く炎
  if (t > K.last && t < K.hit) { const [x, y] = mouthOf(n, 3), y1 = sy + SWORD * 0.47 * sc, a = smooth(span(t, K.last, K.last + 0.15)); ctx.globalCompositeOperation = 'lighter'; for (const [w, c] of [[52, '#ff4a14'], [30, '#ff9a2a'], [12, '#fff0c0']]) { ctx.globalAlpha = 0.8 * a; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - 8, y); for (let i = 0; i <= 8; i++) ctx.lineTo(x - w * (0.4 + 0.6 * (i / 8)) * (1 + 0.2 * Math.sin(T * 30 + i * 2)), mix(y, y1, i / 8)); for (let i = 8; i >= 0; i--) ctx.lineTo(x + w * (0.4 + 0.6 * (i / 8)) * (1 + 0.2 * Math.sin(T * 33 + i * 2.4)), mix(y, y1, i / 8)); ctx.fill(); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; lum(ctx, '#ffe6b0', x, y1, 110 * a, 0.9); sword(ctx, F.x, sy, sc, 0, 1, T, col); }
  // 光の槍
  for (const L of D.lances) if (L) for (const o of L) { const u = o.t / 0.2, f = 1 - span(o.t, 0.2, 0.45); if (f <= 0) continue; const h = Math.min(1, u), b = Math.max(0, h - 0.6) * (u < 1 ? 1 : 1), x1 = mix(o.x0, o.x, h), y1 = mix(o.y0, o.y, h), x0 = mix(o.x0, o.x, u < 1 ? b : 0.3), y0 = mix(o.y0, o.y, u < 1 ? b : 0.3); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; for (const [w, c] of [[11, '#ffb84a'], [4, '#ffffff']]) { ctx.globalAlpha = f; ctx.strokeStyle = c; ctx.lineWidth = w * f; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); } ctx.lineCap = 'butt'; ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  STRIKE.forEach(([i, s]) => { const u = span(t, s, s + 0.35); if (u <= 0 || u >= 1) return; const [x, y] = topOf(n, i); flare(ctx, x, y, 300 * out(u), 1 - u); });
  // 離れていく幻
  for (const o of D.souls) { const u = o.t / 1.9; if (u >= 1) continue; spirit(ctx, o.i, mix(o.x, F.x + (o.x - F.x) * 1.15, u) + Math.sin(o.t * 3 + o.i) * 12, o.y - 330 * q * out(u * 0.8), (96 + 110 * out(o.t / 0.5)) * q, Math.min(1, o.t * 6) * (1 - span(u, 0.55, 1)), o.i < 3 ? -1 : 1, T); }
  // 自機の光
  const beam = smooth(span(t, K.beam, K.beam + 0.18)) * (1 - smooth(span(t, K.open + 0.5, K.open + 1.1)));
  if (t > K.charge) lum(ctx, '#ffffff', p.x, p.y, 40 + 60 * span(t, K.charge, K.beam), 0.8 * (1 - span(t, K.open + 0.6, K.open + 1.4)));
  if (beam > 0) { const y1 = mix(p.y, gy, out(span(t, K.beam, K.beam + 0.3))); ctx.globalCompositeOperation = 'lighter'; for (const [w, c, a] of [[46, col, 0.7], [20, '#ffe6c8', 0.8], [8, '#ffffff', 1]]) { ctx.globalAlpha = a * beam; ctx.fillStyle = c; ctx.fillRect(p.x - (w * beam) / 2, y1, w * beam, p.y - y1); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; lum(ctx, '#ffffff', p.x, y1, 90, beam); }
  for (const o of D.fly) if (o && o.t < 1.6) { lum(ctx, GOLD, o.x, o.y, 40, 0.4); drawCrown(ctx, o.x, o.y, 60 * q, o.a); }
  // 貫いた瞬間：時が止まり、影絵になる
  if (hit) {
    const u = span(t, K.hit, K.go), y = F.y - 116 * q, off = t > K.go ? 1700 * ((t - K.go) / 0.5) ** 2 * 0.62 : 0;
    if (t < K.go) {
      ctx.fillStyle = '#0a0004'; ctx.fillRect(H.x - g.viewW, fy - g.viewH, g.viewW * 2, g.viewH * 2);
      const s = snap(g, e, {}, '#b0141a'); ctx.drawImage(s.c, s.x, s.y, s.w, s.h);
      flare(ctx, F.x, F.y - 10 * q, 1500 * out(u * 2), 1); sword(ctx, F.x, y, q, 0.75, 1, T, col); lum(ctx, '#ffffff', F.x, F.y + 20 * q, 160, 1);
    } else {
      const s = snap(g, e); ctx.drawImage(s.c, s.x, s.y + off, s.w, s.h); lum(ctx, '#ffb03a', F.x, F.y + off, 360, 0.8); lum(ctx, '#ffffff', F.x, F.y + off - 10, 190, 1 - 0.5 * span(t, K.go, K.cast)); sword(ctx, F.x, y + off, q, 0.6, 1, T, col); flare(ctx, F.x, F.y + off * 0.3, 900, 1 - span(t, K.go, K.go + 0.3));
    }
  }
  for (const o of D.hit) if (o.t > 0) { const u = o.t / o.T; wave(ctx, o.x, o.y, 14 + (o.r - 14) * out(u), 15 * (1 - u) + 1.5, o.c, 1 - u); }
  bits(M, ctx);
  gem(ctx, g, p.x, p.y, 1 - 0.5 * D.mini * (1 - smooth(span(t, 0, 0.5))));
}
// 十字の光
function flare(ctx, x, y, L, a) { if (a <= 0 || L <= 0) return; ctx.globalCompositeOperation = 'lighter'; for (const [w, c, k] of [[34, '#ffb84a', 0.6], [15, '#ffe9b8', 0.85], [5, '#ffffff', 1]]) for (const v of [0, 1]) { const l = L * (v ? 1 : 0.72), z = w * a; ctx.globalAlpha = k * a; ctx.fillStyle = c; ctx.beginPath(); if (v) { ctx.moveTo(x, y - l); ctx.lineTo(x + z, y); ctx.lineTo(x, y + l); ctx.lineTo(x - z, y); } else { ctx.moveTo(x - l, y); ctx.lineTo(x, y - z); ctx.lineTo(x + l, y); ctx.lineTo(x, y + z); } ctx.fill(); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
// 5：天から投げ落とされる。カメラが一緒に落ちるので、雲と火の粉が上へ流れる
function fall(M, ctx, S, D) {
  const { g, e, t } = M, T = now(g), u = S.W / 552, W = S.W / u, H = S.H / u, p = span(t, K.cast, K.land), brk = span(t, K.cloud, K.cloud + 0.5), far = smooth(span(t, K.cloud + 0.1, K.land)), col = (GEMS[g.charId] || GEMS.ruby).color;
  ctx.setTransform(u, 0, 0, u, M.sx, M.sy);
  const G = ctx.createLinearGradient(0, 0, 0, H); G.addColorStop(0, '#1a0620'); G.addColorStop(0.5, '#5a1020'); G.addColorStop(1, '#a83a22'); ctx.fillStyle = G; ctx.fillRect(-40, -40, W + 80, H + 80);
  const cx = W / 2 + Math.sin(T * 1.7) * 14 * (1 - far), cy = mix(-260, H * 0.43, out(span(t, K.cast, K.cast + 0.4))) + far * H * 0.09;
  // 雲を破ると、夜の海と島が見えてくる
  if (t > K.cloud) {
    const z = 0.25 + 1.5 * far ** 2.2; ctx.save(); ctx.globalAlpha = Math.min(1, brk * 3); const Q = ctx.createRadialGradient(cx, cy, 20, cx, cy, H * 0.75); Q.addColorStop(0, '#24466a'); Q.addColorStop(0.5, '#122a48'); Q.addColorStop(1, '#070f22'); ctx.fillStyle = Q; ctx.fillRect(-40, -40, W + 80, H + 80); ctx.translate(cx, cy); ctx.scale(z, z);
    const r = hashRng(30, 40, 2); ctx.strokeStyle = 'rgba(170,210,240,0.28)'; ctx.lineWidth = 2; for (let i = 0; i < 90; i++) { const a = r() * TAU, d = 90 + r() * 900, x = Math.cos(a) * d, y = Math.sin(a) * d, l = 8 + r() * 22; ctx.beginPath(); ctx.moveTo(x - l, y); ctx.quadraticCurveTo(x, y - 5, x + l, y); ctx.stroke(); }
    const isle = (k) => { ctx.beginPath(); for (let i = 0; i <= 150; i++) { const a = (i / 150) * TAU, d = (150 + 34 * Math.sin(a * 2 + 1) + 20 * Math.sin(a * 3 + 0.4) + 9 * Math.sin(a * 7) + 4 * Math.sin(a * 13 + 2)) * k + 5 * Math.sin(a * 23) * k; ctx.lineTo(Math.cos(a) * d * 0.82, Math.sin(a) * d * 1.16); } ctx.closePath(); }; isle(1.16); ctx.fillStyle = 'rgba(150,210,230,0.22)'; ctx.fill(); isle(1.07); ctx.fillStyle = 'rgba(220,240,244,0.4)'; ctx.fill(); isle(1); ctx.fillStyle = '#6a5a40'; ctx.fill(); isle(0.93); ctx.fillStyle = '#33402a'; ctx.fill(); isle(0.66); ctx.fillStyle = '#414a30'; ctx.fill(); isle(0.4); ctx.fillStyle = '#57523c'; ctx.fill(); isle(0.2); ctx.fillStyle = '#6e6650'; ctx.fill(); ctx.restore(); ctx.globalAlpha = 1;
    lum(ctx, '#ff7a2a', cx, cy, 300 * far, 0.9 * far);
  }
  // 風と、流れる雲
  ctx.strokeStyle = 'rgba(255,220,190,0.35)'; for (let i = 0; i < 30; i++) { const x = ((i * 97) % 100) / 100 * W, L = 90 + (i % 5) * 50, y = H + 200 - ((i * 211 + T * (1500 + (i % 7) * 160)) % (H + 500)); ctx.globalAlpha = (1 - far) * 0.8; ctx.lineWidth = 1 + (i % 3); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + L); ctx.stroke(); }
  for (const o of D.puff) { const y = H + 260 - ((o.y * 3000 + T * 1150 * o.z) % (H + 620)), R = 120 * o.z; ctx.globalAlpha = 0.42 * (1 - brk) * Math.min(1, p * 6); ctx.drawImage(softSprite(o.z > 0.8 ? '#c8705a' : '#6a2030'), o.x * (W + 200) - 100 - R, y - R * 0.55, R * 2, R * 1.1); } ctx.globalAlpha = 1;
  // いっしょに落とされる火
  for (const o of D.drop) { const y = mix(-160, H * 1.25, (o.y + p * o.v * 1.5) % 1), x = o.x * W, s = 13 * o.s * (1 - 0.7 * far); if (Math.abs(x - cx) < 90) continue; ctx.globalCompositeOperation = 'lighter'; const Q = ctx.createLinearGradient(0, y - 130 * o.s, 0, y); Q.addColorStop(0, 'rgba(255,90,20,0)'); Q.addColorStop(1, 'rgba(255,190,90,0.9)'); ctx.fillStyle = Q; ctx.globalAlpha = 1 - far; ctx.beginPath(); ctx.moveTo(x, y - 130 * o.s); ctx.lineTo(x + s, y); ctx.lineTo(x - s, y); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; lum(ctx, '#ffd27a', x, y, s * 2.4, 1 - far); }
  // 燃えながら落ちる竜
  const sc = mix(0.94, 0.72, smooth(p)) * (1 - 0.93 * far ** 1.5), rot = -0.35 + p * 3.7;
  for (let i = 0; i < 26; i++) { const a = (i * 0.618) % 1, v = (T * (1.7 + (i % 4) * 0.35) + a) % 1, x = cx + Math.sin(i * 2.4 + T * 3) * (150 - 70 * v) * sc, y = cy + 90 * sc - v * 620 * sc; lum(ctx, ['#ff3a14', '#ff8a2a', '#ffc24a'][i % 3], x, y, (120 - 70 * v) * sc, 0.75 * (1 - v)); }
  const s = snap(g, e, { wing: 0.62 }); ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc, sc); ctx.drawImage(s.c, -410, -396, 820, 720); ctx.restore();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(sc, sc); sword(ctx, 0, -116 * D.F.q, D.F.q, 0.22, 1, T, col); ctx.restore();
  lum(ctx, '#ff8a2a', cx, cy + 40 * sc, 330 * sc, 0.55); lum(ctx, '#fff0c0', cx, cy, 120 * sc, 0.6);
  // 雲を突き破る輪
  if (brk > 0 && brk < 1) for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, r = 90 + 620 * out(brk), R = 150 * (1 - 0.4 * brk); ctx.globalAlpha = 0.85 * (1 - brk); ctx.drawImage(softSprite(i % 2 ? '#e8b098' : '#a04a48'), cx + Math.cos(a) * r - R, cy + Math.sin(a) * r * 0.8 - R * 0.6, R * 2, R * 1.2); } ctx.globalAlpha = 1;
  if (far > 0.86) lum(ctx, '#fff0c0', cx, cy, 700 * span(far, 0.86, 1), span(far, 0.86, 1));
}
// 6〜7：地に落ちた竜・鎖・淵・封印・夜明け
function ground(M, ctx, S, D) {
  const { g, e, t } = M, n = e.nd, F = D.F, q = F.q, C = D.C, T = now(g), H = M.home, p = g.player, col = (GEMS[g.charId] || GEMS.ruby).color, back = smooth(span(t, K.dawn - 0.2, K.dawn + 2)), calm = smooth(span(t, K.dawn, K.dawn + 2.4)), near = 1 - back;
  cam(M, ctx, S, mix(C.x, H.x, back), mix(C.y - 66 * q, H.y, back), 1 + near * (0.3 - 0.08 * smooth(span(t, K.land, K.pit)) + 0.06 * smooth(span(t, K.pit, K.shut))));
  drawHeaven(ctx, g, n, 1);
  morning(ctx, g, n, H, calm, T);
  drawClouds(ctx, g, 1 - calm);
  const hot = 1 - smooth(span(t, K.land + 0.4, K.pit)), open = smooth(span(t, K.pit, K.pit + 0.75)), shut = smooth(span(t, K.shut, K.seal)), rx = 214 * q, ry = 133 * q, still = smooth(span(t, K.seal, K.seal + 0.2));
  // ひびと、すり鉢の穴
  const ck = out(span(t, K.land, K.land + 0.35)); ctx.lineCap = ctx.lineJoin = 'round';
  for (const [w, c] of [[10, 'rgba(6,2,3,0.75)'], [4.6, `rgba(255,110,30,${0.25 + 0.75 * Math.max(hot, open * (1 - still))})`], [1.7, `rgba(255,226,160,${Math.max(hot, open * (1 - still))})`]]) { ctx.strokeStyle = c; for (const L of D.cracks) { ctx.beginPath(); for (const [a, d] of L) { const k = (0.9 + (d / 200) * ck) * 1; ctx.lineTo(C.x + Math.cos(a) * rx * k, C.y + Math.sin(a) * ry * k); } ctx.lineWidth = w; ctx.stroke(); } } ctx.lineCap = 'butt';
  const B = ctx.createRadialGradient(C.x, C.y, 10, C.x, C.y, rx); const R = (a, b) => Math.round(mix(a, b, hot * (1 - open))); B.addColorStop(0, `rgb(${R(26, 255)},${R(8, 130)},${R(10, 40)})`); B.addColorStop(0.5, `rgb(${R(18, 150)},${R(5, 36)},${R(7, 10)})`); B.addColorStop(1, '#1c0c0c');
  ctx.beginPath(); ctx.ellipse(C.x, C.y, rx * ck, ry * ck, 0, 0, TAU); ctx.fillStyle = B; ctx.fill();
  // 淵
  if (open > 0) { const P = ctx.createRadialGradient(C.x, C.y + 14 * q, 8, C.x, C.y, rx * 0.94); P.addColorStop(0, '#000000'); P.addColorStop(0.7, '#020004'); P.addColorStop(0.9, '#1a0408'); P.addColorStop(1, '#ff5a1c'); ctx.beginPath(); ctx.ellipse(C.x, C.y, rx * 0.94 * open, ry * 0.94 * open, 0, 0, TAU); ctx.fillStyle = P; ctx.fill(); lum(ctx, '#ff3a14', C.x, C.y, rx * 1.3, 0.35 * open * (1 - still), 0.62); }
  // 縛られた竜：穴の手前のふちより下は見せない
  const sink = span(t, K.pit + 0.25, K.shut - 0.15) ** 1.7, dy = 430 * q * sink, sc = 0.66 * (1 - 0.3 * sink), by = C.y - 66 * q + dy, tug = t > K.pit - 0.3 && t < K.pit ? 8 * Math.sin(T * 60) : 0;
  if (sink < 1) {
    ctx.save(); ctx.beginPath(); ctx.moveTo(C.x - 900, C.y - 1200); ctx.lineTo(C.x + 900, C.y - 1200); ctx.lineTo(C.x + 900, C.y); ctx.lineTo(C.x + rx * 0.93, C.y); ctx.ellipse(C.x, C.y, rx * 0.93, ry * 0.93, 0, 0, Math.PI); ctx.lineTo(C.x - 900, C.y); ctx.closePath(); ctx.clip();
    const s = snap(g, e, { wing: 0.5, noTail: true }); ctx.globalAlpha = 1; ctx.drawImage(s.c, C.x - 410 * sc + tug, by - 396 * sc, 820 * sc, 720 * sc);
    if (sink > 0) { ctx.globalCompositeOperation = 'source-atop'; ctx.globalCompositeOperation = 'source-over'; }
    sword(ctx, C.x + tug, by - 88 * q * (sc / 0.66), q * 0.76 * (sc / 0.66), 0.2, 1, T, col); lum(ctx, '#ffd98a', C.x, by - 100 * q, 190 * q, 0.55);
    // 淵の闇にのまれていく
    if (sink > 0) { const N = ctx.createLinearGradient(0, C.y - 120 * q, 0, C.y + ry); N.addColorStop(0, 'rgba(0,0,0,0)'); N.addColorStop(1, `rgba(0,0,0,${0.95 * Math.min(1, sink * 2)})`); ctx.beginPath(); ctx.ellipse(C.x, C.y, rx * 0.92, ry * 0.92, 0, 0, TAU); ctx.fillStyle = N; ctx.fill(); }
    ctx.restore();
  }
  // 穴のふちの岩
  for (const o of D.rocks) { const x = C.x + Math.cos(o.a) * rx * o.d * ck, y = C.y + Math.sin(o.a) * ry * o.d * ck, s = o.s * q; ctx.beginPath(); o.v.forEach((v, i) => { const a = (i / 6) * TAU; ctx.lineTo(x + Math.cos(a) * s * v, y + Math.sin(a) * s * v * 0.72); }); ctx.closePath(); ctx.fillStyle = Math.sin(o.a) > 0 ? '#5a3a30' : '#3a221e'; ctx.fill(); ctx.strokeStyle = '#0c0405'; ctx.lineWidth = 2.4; ctx.stroke(); ctx.strokeStyle = `rgba(255,150,80,${0.5 * hot + 0.3 * open * (1 - still)})`; ctx.lineWidth = 1; ctx.stroke(); }
  // 鎖：四方から伸びて、体の上で交わる。引き込まれるほど、たわんで淵へ落ちる
  if (shut < 1) CHAIN.forEach((s, i) => { const k = out(span(t, s - 0.16, s)); if (k <= 0) return; const [x0, y0] = anchor(C, q, i, 0), [x1, y1] = anchor(C, q, i, 1), sag = mix(-58, 66, Math.min(1, sink * 2.2)) * q, f = 1 - span(sink, 0.4, 0.8); if (f <= 0) return; ctx.globalAlpha = f; chain(ctx, x0, y0, x1, y1, k, sag, 0.5 + 0.5 * Math.max(0, 1 - (t - s) / 0.5)); ctx.globalAlpha = 1; for (const [x, y] of [[x0, y0], [x1, y1]]) { lum(ctx, '#ffd98a', x, y, 40, 0.9 * f); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(starSprite('#ffffff'), x - 18, y - 18, 36, 36); ctx.globalCompositeOperation = 'source-over'; } });
  // 闇の中の、七対の目
  if (t > K.eyes && t < K.seal) for (let i = 0; i < 7; i++) { const o = [0, 6, 1, 5, 2, 4, 3].indexOf(i), a = smooth(span(t, K.eyes, K.eyes + 0.3)) * (1 - span(t, K.eyes + 0.45 + o * 0.085, K.eyes + 0.55 + o * 0.085)), x = C.x + HEADS[i].h[0] * 0.56 * q, y = C.y + (24 + (HEADS[i].h[1] + 110) * 0.3) * q; for (const d of [-1, 1]) { lum(ctx, '#ff4a1c', x + d * 6, y, 13, 0.7 * a); lum(ctx, '#ffc27a', x + d * 6, y, 6, 0.9 * a); } }
  // 封印
  if (t > K.shut) { const u = span(t, K.shut, K.seal), z = mix(1.9, 1, u * u) * q * 1.34, glow = t < K.seal ? 0.9 : 1.25 - 0.95 * smooth(span(t, K.seal + 0.3, K.dawn + 1.2)); ctx.globalAlpha = Math.min(1, u * 4); if (u >= 1) { ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.ellipse(C.x, C.y + 9, SEAL_R * z * 1.02, SEAL_R * z * 0.64, 0, 0, TAU); ctx.fill(); } drawSeal(ctx, C.x, C.y - 330 * (1 - u * u), z, 1.5 * (1 - u), glow, T); if (u >= 1) { const f = 1 - span(t, K.seal, K.seal + 1.3); lum(ctx, '#ffb84a', C.x, C.y - 170 * q, 230 * q * (0.6 + 0.4 * f), 0.9 * f, 2.4); lum(ctx, '#fff2cc', C.x, C.y - 190 * q, 120 * q * (0.5 + 0.5 * f), f, 4); } }
  for (const o of D.hit) if (o.t > 0) { const u = o.t / o.T; wave(ctx, o.x, o.y, 14 + (o.r - 14) * out(u), 18 * (1 - u) + 1.5, o.c, 1 - u, 0.62); }
  bits(M, ctx);
  // 空へ帰る星
  { const w = g.viewW + 80, hh = g.viewH + 80; for (const o of D.up) { if (o.t >= o.T) continue; const k = smooth(o.t / o.T), x1 = H.x - w / 2 + o.s.u * w, y1 = H.y - hh / 2 + o.s.v * hh * 0.62, x = mix(o.x, x1, k) + Math.sin(k * Math.PI) * o.v, y = mix(o.y, y1, k ** 1.4), r = 15 - 5 * k; lum(ctx, GOLD, x, y, r * 1.7, 0.9); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(starSprite('#ffffff'), x - r, y - r, r * 2, r * 2); ctx.globalCompositeOperation = 'source-over'; } }
  gem(ctx, g, p.x, p.y, 1);
}
// 晴れていく空：赤い雲が引いて、地平に朝の光がさす
function morning(ctx, g, n, H, calm, T) {
  if (calm <= 0) return;
  const y0 = H.y - g.viewH * 0.6, G = ctx.createLinearGradient(0, y0, 0, y0 + g.viewH * 1.2); G.addColorStop(0, `rgba(6,10,38,${0.72 * calm})`); G.addColorStop(0.5, `rgba(20,30,78,${0.62 * calm})`); G.addColorStop(0.8, `rgba(190,120,90,${0.42 * calm})`); G.addColorStop(1, `rgba(255,190,110,${0.35 * calm})`); ctx.fillStyle = G; ctx.fillRect(H.x - g.viewW, y0, g.viewW * 2, g.viewH * 1.2);
  ctx.globalCompositeOperation = 'lighter'; for (const s of n.stars) { if (s.on <= 0.02) continue; const w = g.viewW + 80, x = H.x - w / 2 + s.u * w, y = H.y - (g.viewH + 80) / 2 + s.v * (g.viewH + 80) * 0.62, r = s.s * 4 * s.on; ctx.globalAlpha = calm * s.on * (0.6 + 0.4 * Math.sin(T * 2 + s.ph)); ctx.drawImage(starSprite(s.c), x - r, y - r, r * 2, r * 2); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  // 地平の日の出
  const F = frame(g), y = F.y + 172 * F.q, up = smooth(span(calm, 0.35, 1)); if (up <= 0) return;
  lum(ctx, '#ff7a3a', F.x, y, 420, 0.5 * up, 0.42); lum(ctx, '#ffb45a', F.x, y, 250, 0.6 * up, 0.4); lum(ctx, '#fff0c8', F.x, y - 8 * up, 112, 0.95 * up, 0.62); lum(ctx, '#ffffff', F.x, y - 10 * up, 54, up, 0.7);
  ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 11; i++) { const a = -Math.PI / 2 + (i - 5) * 0.27 + Math.sin(T * 0.3 + i) * 0.03, L = 430 * up * (0.75 + 0.25 * Math.sin(i * 2.7 + T * 0.8)), w = 0.035 + 0.02 * Math.sin(i * 3.3) ** 2, Q = ctx.createRadialGradient(F.x, y, 20, F.x, y, L); Q.addColorStop(0, `rgba(255,220,150,${0.3 * up})`); Q.addColorStop(1, 'rgba(255,190,110,0)'); ctx.fillStyle = Q; ctx.beginPath(); ctx.moveTo(F.x, y); ctx.lineTo(F.x + Math.cos(a - w) * L, y + Math.sin(a - w) * L); ctx.lineTo(F.x + Math.cos(a + w) * L, y + Math.sin(a + w) * L); ctx.fill(); }
  { const Q = ctx.createLinearGradient(0, y - 10, 0, y + 10); Q.addColorStop(0, 'rgba(255,220,150,0)'); Q.addColorStop(0.5, `rgba(255,236,180,${0.75 * up})`); Q.addColorStop(1, 'rgba(255,220,150,0)'); ctx.fillStyle = Q; ctx.fillRect(F.x - g.viewW, y - 10, g.viewW * 2, 20); }
  ctx.globalCompositeOperation = 'source-over';
}
// 倒したあとも、晴れた空と封印を残す
export function goneSky(ctx, g) {
  const n = g.duel.heaven, C = g.duel.seal;
  if (!n) return;
  drawHeaven(ctx, g, n, 0.9);
  morning(ctx, g, n, g.cam || g.player, 1, now(g));
  if (C) drawSeal(ctx, C.x, C.y, frame(g).q * 1.34, 0, 0.3, 0);
}
