// =====================================================================
//  ニーズヘッグの決着の演出。流れている間はゲームを止め（game.js の update と render が、g.duel.show に任せる）、自前で描く。
//  大鷲が光の筋になって竜を貫く → 死者が光になって羽を離れる → 竜が雲をつぎつぎ突き抜けて、雲の下の闇へ沈む → 闇の中で目だけがぼんやり光って、消える
//  2 回目からは「スキップ」を出す（save.seen.nidEnd）
// =====================================================================
import { TAU, rand, pick } from './util.js';
import { audio } from './audio.js';
import { save } from './save.js';
import { softSprite, drawPlayer, bakedArt } from './render.js';
import { drawHover, drawSky, drawSouls, eagleAt, imgs, big, now, hoverAt, view } from './nidhogg.js';

const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const span = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const mix = (a, b, k) => a + (b - a) * k;
const ease = (k) => 1 - (1 - k) ** 3;

// ---------------------------------------------------------------- 流す仕組み
// key 見たことにする印、end 秒数、step(M, dt) 進める、draw(M, ctx, F) 描く（F：画面の大きさ W, H と、文字や絵の単位 u）、done(M) 終わったとき
// from：途中の時刻から始める（それより前の合図は出さない）
export function play(g, e, key, end, { step, draw, done, from = 0 }) {
  const d = g.duel, p = g.player, home = { ...g.cam }, seen = !!save.seen[key], did = new Set();
  const M = { g, e, t: from, sh: 0, P: [], home, once: (k, at, fn) => { if (M.t >= at && !did.has(k)) { did.add(k); if (!M.skip && at >= from) fn(); } }, shake: (v) => { M.sh = Math.max(M.sh, v); } };
  g.projs.length = g.areas.length = g.ebullets.length = g.lasers.length = g.warns.length = 0;
  p.moving = false; p.hurtT = 0;
  g.hooks.duel('cine');
  const show = {
    step(dt) {
      d.xt = (d.xt || 0) + dt;
      M.t = M.skip ? end : M.t + dt;
      M.sh *= Math.exp(-dt * 5);
      for (const q of M.P) { q.t += dt; if (q.t < 0) continue; const k = Math.exp(-dt * (q.drag || 0)); q.vx *= k; q.vy = q.vy * k + (q.g || 0) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.a = (q.a || 0) + (q.w || 0) * dt; }
      M.P = M.P.filter((q) => q.t < q.T);
      step(M, dt);
      if (M.t < end) return;
      off();
      save.seen[key] = true;
      d.show = null;
      Object.assign(g.cam, home);
      p.iT = Math.max(p.iT, 1);
      g.hooks.duel('fight');
      done(M);
    },
    draw(ctx) {
      const W = g.canvas.width, H = g.canvas.height, F = { W, H, u: Math.min(W / 390, H / 700) };
      M.sx = M.sh * rand(-1, 1) * F.u; M.sy = M.sh * rand(-1, 1) * F.u;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#03070c'; ctx.fillRect(0, 0, W, H);
      draw(M, ctx, F);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      const bar = H * 0.075 * smooth(span(M.t, from, from + 0.4)) * (1 - smooth(span(M.t, end - 0.4, end)));
      ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
      if (seen && M.t > from + 0.4 && M.t < end - 0.5) { ctx.font = `700 ${Math.round(14 * F.u)}px "IBM Plex Sans JP", sans-serif`; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillText('スキップ', W - 20 * F.u, H - Math.max(bar, 30 * F.u) / 2 - 2 * F.u); ctx.textBaseline = 'alphabetic'; }
    },
  };
  const tap = (ev) => { if (g.state === 'over' || d.show !== show) off(); else if (seen && g.state === 'play' && M.t > from + 0.4 && ev.clientX > innerWidth - 150 && ev.clientY > innerHeight * 0.86) M.skip = true; };
  const off = () => window.removeEventListener('pointerdown', tap);
  window.addEventListener('pointerdown', tap);
  d.show = show;
}
// ゲームの世界を、点 (x, y) を真ん中に k 倍で映す
function look(M, ctx, F, x, y, k) {
  const g = M.g, z = g.zoom * g.dpr * (g.camK || 1) * k, ex = F.W / 2 - x * z + M.sx, ey = F.H / 2 - y * z + M.sy;
  ctx.setTransform(z, 0, 0, z, ex, ey);
  g.fx.view = { x, y, w: g.viewW / 2 / k, h: g.viewH / 2 / k, z, ex, ey };
  view(g);
}
export const gem = (ctx, g, x, y, k, a = 0) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(k, k); const p = g.player; drawPlayer(ctx, { x: 0, y: 0, face: p.face, moving: false, hurtT: 0, r: p.r }, now(g), g.charId, k); ctx.restore(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };
const lum = (ctx, col, x, y, r, a = 1, sy = 1) => { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.drawImage(softSprite(col), x - r, y - r * sy, r * 2, r * 2 * sy); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };
const puff = (ctx, x, y, r, a, col = '#eef6ff') => { ctx.globalAlpha = a; ctx.drawImage(softSprite(col), x - r, y - r * 0.62, r * 2, r * 1.24); ctx.globalAlpha = 1; };
// 粒：glow 光、plume 羽
const PLUME = (z) => bakedArt('nidplume', 24, z, (x) => { const G = x.createLinearGradient(-20, 0, 22, 0); G.addColorStop(0, '#060a1a'); G.addColorStop(0.6, '#24407c'); G.addColorStop(1, '#7ab4e8'); x.fillStyle = G; x.beginPath(); x.moveTo(22, 0); x.quadraticCurveTo(6, -12, -14, -6); x.lineTo(-22, 0); x.lineTo(-14, 6); x.quadraticCurveTo(6, 12, 22, 0); x.fill(); x.strokeStyle = 'rgba(200,230,255,0.75)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-22, 0); x.lineTo(18, 0); x.stroke(); });
function drawP(M, ctx, k = 1) {
  for (const q of M.P) {
    if (q.t < 0) continue;
    const u = q.t / q.T, al = Math.min(1, (1 - u) * 2.4) * (q.al ?? 1), s = q.s * k;
    if (q.k === 'glow') lum(ctx, q.c, q.x, q.y, s, al);
    else { ctx.save(); ctx.globalAlpha = al; ctx.translate(q.x, q.y); ctx.rotate(q.a || 0); if (q.k === 'plume') { const c = PLUME(2), L = s * 24; ctx.scale(1, 0.55 + 0.45 * Math.sin(q.t * 3 + q.s * 9)); ctx.drawImage(c, -L, -L, L * 2, L * 2); } else { ctx.fillStyle = q.c; ctx.beginPath(); ctx.moveTo(-s, -s * 0.3); ctx.lineTo(s * 0.7, -s * 0.42); ctx.lineTo(s, s * 0.2); ctx.lineTo(-s * 0.7, s * 0.4); ctx.closePath(); ctx.fill(); } ctx.restore(); }
  }
  ctx.globalAlpha = 1;
}
// ================================================================ 決着：沈む
// 時計：aim 狙う、dash 貫く、hit 当たる、free 死者が離れる、fall 落ちる、gulp 闇に消える、eyes 目が光る、out 目が消える、shut 雲が閉じる、end
const K = { aim: 0.35, dash: 1.0, hit: 1.2, free: 1.55, fall: 3.35, gulp: 5.4, eyes: 5.65, out: 7.05, shut: 7.15, end: 8 };
export function sinking(g, e, done) {
  const n = e.nd, A = g.duel.arena, b = big(e), p = g.player, C = { x: (A.x0 + A.x1) / 2, y: (A.y0 + A.y1) / 2 + 20 }, from = { x: p.x, y: p.y, hx: n.hx, hy: n.hy }, H0 = { x: C.x, y: A.y0 + 250 * b }, low = { x: C.x, y: A.y1 - Math.min(190, (A.y1 - A.y0) * 0.2) }, L = [];
  if (n.pose !== 'hover') { n.pose = 'hover'; from.hx = H0.x; from.hy = H0.y; }
  n.roar = 1.3; audio.roar(1); g.hooks.haptic();
  play(g, e, 'nidEnd', K.end, {
    step(M, dt) {
      const t = M.t, on = M.once;
      n.roar = Math.max(0, n.roar - dt * (t < K.hit ? 0.8 : 0.5)); n.flap += dt * (t < K.hit ? 5 : t < K.fall ? 12 : 22);
      n.hx = mix(from.hx, H0.x, smooth(span(t, 0, 0.7))); n.hy = mix(from.hy, H0.y, smooth(span(t, 0, 0.7)));
      for (let i = 0; i < n.Q.length; i++) { const q = hoverAt(e, i, now(g)), k = Math.min(1, dt * 14); n.Q[i][0] += (q[0] - n.Q[i][0]) * k; n.Q[i][1] += (q[1] - n.Q[i][1]) * k; }
      if (t < K.dash) { const q = smooth(span(t, 0.05, 0.75)); p.x = mix(from.x, low.x, q); p.y = mix(from.y, low.y, q) + 46 * smooth(span(t, 0.7, K.dash)); if (t > K.aim && Math.random() < dt * 80) { const a = rand(TAU), d = rand(90, 190); M.P.push({ x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, vx: -Math.cos(a) * d * 2.4, vy: -Math.sin(a) * d * 2.4, t: 0, T: 0.4, s: rand(8, 18), k: 'glow', c: '#ffd27a' }); } }
      on('cry', K.aim, () => { audio.eagle(); audio.evolve(); });
      on('dash', K.dash, () => { audio.whoosh(); audio.slash(); });
      on('hit', K.hit, () => {
        audio.stopBgm(); audio.slash(); audio.thunder(); audio.bomb(true); g.hooks.haptic(); M.shake(34); n.roar = 1.6;
        for (let i = 0; i < 74; i++) { const a = rand(TAU), v = rand(120, 760), big1 = i % 5 === 0; M.P.push({ x: n.hx + rand(-90, 90) * b, y: n.hy + rand(-60, 60) * b, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8, drag: 2.3, g: 26, t: 0, T: rand(2.6, 5), s: big1 ? rand(1.5, 2.4) : rand(0.5, 1.1), k: 'plume', a: rand(TAU), w: rand(-2.4, 2.4) }); }
        for (let i = 0; i < 50; i++) { const a = -Math.PI / 2 + rand(-0.5, 0.5), v = rand(200, 1100); M.P.push({ x: n.hx, y: n.hy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 1.8, t: 0, T: rand(0.4, 1), s: rand(10, 26), k: 'glow', c: pick(['#ffd27a', '#fff6d8', '#8fdcff']) }); }
      });
      // 死者が、光になって翼を離れる
      const m = Math.floor(span(t, K.free, K.fall - 0.25) * 40);
      while (L.length < m) { const i = L.length, sd = i % 2 ? 1 : -1; L.push({ x: n.hx + sd * rand(50, 250) * b, y: n.hy + rand(-70, 30) * b, t: 0, ph: rand(TAU), v: rand(90, 190) }); if (i % 3 === 0) audio.clink(Math.min(1, 0.15 + (i / 40) * 0.85)); }
      for (const o of L) o.t += dt;
      on('groan', K.free + 0.5, () => { n.roar = 0.9; audio.roar(0.3); });
      on('fall', K.fall, () => { n.roar = 1.6; audio.roar(0.7); audio.whoosh(); M.shake(10); });
      [0.5, 0.95, 1.4].forEach((d, i) => on(`c${i}`, K.fall + d, () => { audio.whoosh(); M.shake(9 - i * 2); }));
      if (t > K.fall && t < K.gulp && Math.random() < dt * 26) { const k = span(t, K.fall, K.gulp); M.P.push({ x: mix(n.hx, C.x, k) + rand(-70, 70) * (1 - k), y: mix(n.hy, C.y, k) + rand(-50, 50) * (1 - k), vx: rand(-60, 60), vy: rand(-120, 10), drag: 1, t: 0, T: rand(1.2, 2.2), s: rand(0.4, 1.1) * (1 - 0.6 * k), k: 'plume', a: rand(TAU), w: rand(-3, 3) }); }
      on('gulp', K.gulp, () => audio.deep());
      on('eyes', K.eyes, () => audio.roar(0.2));
      on('shut', K.shut, () => { audio.taiko(1); audio.whoosh(); g.hooks.haptic(); M.shake(8); });
      if (t > K.fall - 0.4) { p.x = low.x; p.y = low.y; }
    },
    draw(M, ctx, F) { finale(M, ctx, F, imgs(), { C, L, low }); },
    done() { p.x = low.x; p.y = low.y; done(C.x, C.y, L.filter((o) => o.t < 4)); },
  });
}
// 雲の下に開く闇。k 開き具合。まわりを雲がゆっくり巡り、縁は闇へ溶ける
function dark(ctx, T, C, k) {
  const r = 285 * k;
  if (r < 4) return;
  const G = ctx.createRadialGradient(C.x, C.y, r * 0.2, C.x, C.y, r); G.addColorStop(0, '#000104'); G.addColorStop(0.6, 'rgba(1,5,14,0.97)'); G.addColorStop(0.82, 'rgba(4,14,30,0.6)'); G.addColorStop(1, 'rgba(6,20,40,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.arc(C.x, C.y, r, 0, TAU); ctx.fill();
  for (let i = 0; i < 34; i++) { const out = i % 2, a = (i / 34) * TAU * 1.0 + T * (out ? 0.16 : 0.3), q = r * ((out ? 1.02 : 0.87) + 0.05 * Math.sin(i * 3 + T * 0.8)); puff(ctx, C.x + Math.cos(a) * q, C.y + Math.sin(a) * q * 0.94, (out ? 74 : 52) + 16 * Math.sin(i * 5.1), (out ? 0.5 : 0.3) * k, out ? '#eaf4ff' : '#8fa6c4'); }
}
// 闇の中で、ぼんやり光る目。輪郭も瞳も描かず、光のにじみだけで見せる（はっきり描くと安っぽくなる。ユーザーの指定）。k 0〜1 の時間：ゆっくり灯り、少し沈みながら遠のいて、すっと消える
function glare(ctx, C, k) {
  const al = smooth(span(k, 0, 0.34)) * (1 - smooth(span(k, 0.8, 1))), z = 1.08 - 0.3 * k, y = C.y + 12 * k, f = 0.9 + 0.1 * Math.sin(k * 26);
  for (const d of [-1, 1]) { const x = C.x + d * 23 * z; lum(ctx, '#2a8fd0', x, y, 40 * z, 0.42 * al * f); lum(ctx, '#7fdcff', x, y, 22 * z, 0.8 * al * f); lum(ctx, '#ffffff', x, y, 9 * z, 0.75 * al * f); }
}
function finale(M, ctx, F, I, { C, L, low }) {
  const { g, e, t } = M, n = e.nd, T = now(g), b = big(e), p = g.player, fall = span(t, K.fall, K.gulp), push = smooth(span(t, K.free - 0.2, K.free + 1)) * (1 - smooth(span(t, K.fall, K.fall + 0.8))), dive = smooth(span(t, K.fall + 0.2, K.eyes)) * (1 - smooth(span(t, K.shut, K.shut + 0.5))), fx = mix(M.home.x, C.x, dive), fy = mix(mix(M.home.y, n.hy + 130 * b, push), C.y, dive);
  look(M, ctx, F, fx, fy, 1 + 0.16 * push + 0.3 * dive + (t > K.hit && t < K.hit + 0.14 ? 0.08 : 0));
  drawSky(ctx, g);
  // 闇が落ちる：のまれる間、空は少し暗くなる
  const dim = 0.5 * smooth(span(t, K.fall, K.gulp)) * (1 - smooth(span(t, K.shut, K.shut + 0.5))); if (dim > 0) { ctx.fillStyle = `rgba(2,8,18,${dim})`; ctx.fillRect(fx - g.viewW, fy - g.viewH, g.viewW * 2, g.viewH * 2); }
  dark(ctx, T, C, smooth(span(t, K.fall + 0.05, K.fall + 1.2)) * (1 - smooth(span(t, K.shut - 0.1, K.shut + 0.55))));
  // 昇る魂を迎える光
  const ray = smooth(span(t, K.free - 0.1, K.free + 0.7)) * (1 - smooth(span(t, K.fall, K.fall + 1))); if (ray > 0) { ctx.globalCompositeOperation = 'lighter'; const y0 = fy - g.viewH * 0.55; for (let i = 0; i < 9; i++) { const x = C.x + (i - 4) * 62, w = 24 + 12 * Math.sin(T * 1.4 + i * 2), G = ctx.createLinearGradient(0, y0, 0, y0 + g.viewH * 0.8); G.addColorStop(0, `rgba(255,228,150,${0.3 * ray * (0.7 + 0.3 * Math.sin(T * 2 + i))})`); G.addColorStop(1, 'rgba(255,200,120,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(x - w * 0.5, y0); ctx.lineTo(x + w * 0.5, y0); ctx.lineTo(x + (i - 4) * 26 + w * 1.6, y0 + g.viewH * 0.8); ctx.lineTo(x + (i - 4) * 26 - w * 1.6, y0 + g.viewH * 0.8); ctx.fill(); } ctx.globalCompositeOperation = 'source-over'; }
  // 竜
  if (fall < 1) {
    const k = fall ** 1.7, tremble = t > K.hit && t < K.fall ? Math.sin(T * 46) * 3.4 * (1 - 0.5 * span(t, K.hit, K.fall)) : 0, lose = smooth(span(t, K.free, K.fall)), sc = 1 / (1 + 13 * fall * fall);
    drawHover(ctx, g, e, I, { dead: t > K.free + 0.7 ? 1 : 0, x: (C.x - n.hx) * smooth(fall) + tremble, y: (C.y - n.hy) * smooth(fall) + 26 * lose * (1 - fall) + tremble * 0.4, sc, rot: 0.16 * Math.sin(lose * 2.4) * (1 - fall) + 2.7 * k, spread: mix(mix(1, 0.78, lose), 0.42, smooth(span(fall, 0, 0.3))), al: 1 - 0.75 * span(fall, 0.72, 1), roar: n.roar });
    // 貫いた跡の光
    const cut = span(t, K.hit, K.hit + 0.5); if (t > K.hit && cut < 1) { ctx.globalCompositeOperation = 'lighter'; for (const [w, c] of [[70, '#ff9a1c'], [30, '#ffd27a'], [11, '#ffffff']]) { ctx.globalAlpha = 1 - cut; ctx.fillStyle = c; const q = w * b * (1 - cut); ctx.beginPath(); ctx.moveTo(n.hx, n.hy - 640); ctx.quadraticCurveTo(n.hx + q, n.hy, n.hx, n.hy + 560); ctx.quadraticCurveTo(n.hx - q, n.hy, n.hx, n.hy - 640); ctx.fill(); if (cut < 0.5) { ctx.beginPath(); ctx.moveTo(n.hx - 330 * b, n.hy + 30); ctx.quadraticCurveTo(n.hx, n.hy + 30 + q * 0.5, n.hx + 330 * b, n.hy + 30); ctx.quadraticCurveTo(n.hx, n.hy + 30 - q * 0.5, n.hx - 330 * b, n.hy + 30); ctx.fill(); } } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }
  // 突き抜けた雲の輪：近い層ほど大きく、早い
  [0.5, 0.95, 1.4].forEach((d, i) => { const q = span(t, K.fall + d, K.fall + d + 0.85); if (q <= 0 || q >= 1) return; const r0 = [150, 104, 66][i], r = r0 + [300, 190, 110][i] * ease(q), k = smooth(span(t, K.fall + d, K.gulp)), x = mix(n.hx, C.x, smooth(span(t, K.fall, K.fall + d + 0.4))), y = mix(n.hy, C.y, smooth(span(t, K.fall, K.fall + d + 0.4))); for (let j = 0; j < 22; j++) { const a = (j / 22) * TAU + i; puff(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, [86, 72, 60][i] * (1 + 0.36 * Math.sin(j * 5)) * (1 - 0.3 * q), [0.75, 0.55, 0.4][i] * (1 - q)); } });
  // 闇の中で光る目
  if (t > K.eyes && t < K.out) glare(ctx, C, span(t, K.eyes, K.out));
  drawSouls(ctx, g, L);
  drawP(M, ctx);
  // 雲が閉じたあとの、朝の光の輪
  const s = span(t, K.shut, K.end); if (s > 0) { for (let i = 0; i < 4; i++) { const q = span(s, i * 0.1, i * 0.1 + 0.7); if (q <= 0 || q >= 1) continue; ctx.globalAlpha = 0.85 * (1 - q); ctx.strokeStyle = i % 2 ? '#ffe6a8' : '#f2fcff'; ctx.lineWidth = 16 * (1 - q) + 2; ctx.beginPath(); ctx.ellipse(C.x, C.y, 40 + 620 * ease(q), 36 + 560 * ease(q), 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; lum(ctx, '#ffe6a8', C.x, C.y, 420 * ease(s), 0.5 * (1 - s)); }
  // 大鷲と自機：力をため、光の筋になって貫き、上で輪を描いて戻ってくる
  let x = p.x, y = p.y, rot = 0, fold = 0, z = 1, f = Math.sin(T * 5.4);
  if (t >= K.dash && t < K.fall - 0.4) {
    const q = span(t, K.dash, K.dash + 0.42), back = span(t, K.dash + 0.5, K.fall - 0.4);
    if (back <= 0) { y = mix(low.y + 46, n.hy - g.viewH * 0.8, q * q); fold = 0.85; f = 0; } else { const a = -Math.PI / 2 + smooth(back) * Math.PI; x = low.x + Math.cos(a) * g.viewW * 0.62 * Math.sin(back * Math.PI) ** 0.5; y = mix(n.hy - g.viewH * 0.8, low.y, smooth(back)); rot = Math.PI * (1 - smooth(span(back, 0.72, 1))); z = 1 + 0.25 * Math.sin(back * Math.PI); }
    if (q < 1) { ctx.globalCompositeOperation = 'lighter'; for (const [w, c, l] of [[64, 'rgba(255,140,30,0.55)', 620], [34, 'rgba(255,214,110,0.8)', 480], [13, '#ffffff', 340]]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x, y - 60); ctx.quadraticCurveTo(x + w, y + 20, x, y + l); ctx.quadraticCurveTo(x - w, y + 20, x, y - 60); ctx.fill(); } ctx.globalCompositeOperation = 'source-over'; }
  } else if (t < K.dash && t > K.aim) { const q = span(t, K.aim, K.dash); lum(ctx, '#ffd27a', x, y, 150 * q, 0.8); fold = 0.7 * smooth(span(t, K.dash - 0.25, K.dash)); }
  eagleAt(ctx, I, x, y + 6, z, { rot, fold, f }); gem(ctx, g, x, y, z);
}
