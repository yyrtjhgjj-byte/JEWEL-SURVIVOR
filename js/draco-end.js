// 赤い竜の決着（書きかけ）
import { TAU, rand, pick } from './util.js';
import { audio } from './audio.js';
import { softSprite, starSprite } from './render.js';
import { coinRain } from './duel.js';
import { hashRng } from './gimmick-kit.js';
import { play, gem } from './nid-scene.js';
import { HEADS } from './draco-body.js';
import { frame, place, sway, drawDraco, drawHeaven, drawClouds, view, now, smooth, span, topOf, GOLD } from './draco.js';
import { LAND, dropMoves, drawCrown } from './draco-moves.js';
import { mix, lum } from './draco-scene.js';

// ---------------------------------------------------------------- 決着
const K = { up: 0.15, spear: 1.25, hit: 1.5, heads: 2.15, step: 0.2, fall: 3.95, land: 5.05, stars: 5.75, end: 9 };
export function hurl(g, e) {
  const n = e.nd, A = g.duel.arena, p = g.player, F = frame(g), C = { x: F.x, y: A.y1 - Math.min(230, F.h * 0.36) }, from = { x: p.x, y: p.y }, to = { x: F.x, y: A.y1 - 70 };
  n.c = null; dropMoves(e); coinRain(g); n.lift = 0; n.gift = null;
  n.roar = 1.4; audio.roar(1); g.hooks.haptic();
  const fly = HEADS.map(() => null), up = [];
  play(g, e, 'dracoEnd', K.end, {
    step(M, dt) {
      const t = M.t, on = M.once;
      sway(g, e, dt); place(g, e);
      if (t < K.spear) { p.x = mix(from.x, to.x, smooth(span(t, 0, 0.8))); p.y = mix(from.y, to.y, smooth(span(t, 0, 0.8))); }
      on('light', K.up, () => { audio.stopBgm(); audio.evolve(); });
      on('spear', K.spear, () => { audio.whoosh(); audio.slash(); });
      on('hit', K.hit, () => { audio.thunder(); audio.bomb(true); audio.slash(); g.hooks.haptic(); M.shake(36); n.roar = 1.6; for (let i = 0; i < 60; i++) { const a = rand(TAU), v = rand(140, 900); M.P.push({ x: F.x, y: F.y - 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2, t: 0, T: rand(0.5, 1.3), s: rand(10, 30), c: pick(['#ffd27a', '#fff6d8', '#ff5a3a']) }); } });
      // 頭が 1 つずつ消えて、冠が落ちる
      [3, 0, 6, 1, 5, 2, 4].forEach((i, k) => {
        on(`x${i}`, K.heads + k * K.step, () => {
          const [x, y] = topOf(n, i); M.shake(12); audio.bell(k); audio.taiko(0.7); g.hooks.haptic();
          for (let j = 0; j < 22; j++) { const a = rand(TAU), v = rand(80, 480); M.P.push({ x, y: y + 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 2.2, g: 120, t: 0, T: rand(0.5, 1.2), s: rand(8, 20), c: pick([LAND[i].h, '#ffffff', '#ff8a4a']) }); }
          if (!n.lost.has(i)) fly[i] = { x, y, vx: (x - F.x) * 0.9 + rand(-40, 40), vy: rand(-330, -210), a: 0, w: rand(-7, 7), t: 0, floor: C.y + rand(20, 120) };
          n.H[i].crown = false; n.H[i].gone = M.t;
        });
        if (M.skip) n.H[i].crown = false;
      });
      for (const o of fly) if (o) { o.t += dt; o.vy += 760 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.a += o.w * dt; if (o.y > o.floor && o.vy > 0) { if (o.vy > 120) audio.clink(0.7); o.y = o.floor; o.vy *= -0.34; o.vx *= 0.5; o.w *= 0.4; if (Math.abs(o.vy) < 60) { o.vy = 0; o.vx = 0; o.w = 0; } } }
      on('fall', K.fall, () => { n.roar = 1.6; audio.roar(1); audio.whoosh(); M.shake(16); });
      if (t > K.fall && t < K.land) { const k = span(t, K.fall, K.land), [x, y] = drop(k); for (let i = 0; i < 3; i++) M.P.push({ x: x + rand(-60, 60) * (1 - k * 0.5), y: y + rand(-60, 30), vx: rand(-60, 60), vy: rand(-420, -120), drag: 1.4, t: 0, T: rand(0.4, 0.9), s: rand(16, 44), c: pick(['#ff5a1f', '#ffb03a', '#ffe08a']) }); }
      on('land', K.land, () => { audio.bomb(true); audio.thunder(); audio.gnaw(); g.hooks.haptic(); M.shake(48); for (let i = 0; i < 90; i++) { const a = rand(TAU), v = rand(120, 900); M.P.push({ x: C.x, y: C.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 160, drag: 1.6, g: 420, t: 0, T: rand(0.6, 1.5), s: rand(8, 30), c: pick(['#ff5a1f', '#ffb03a', '#ffe08a', '#6a3a2a']) }); } });
      // 落とされていた星が、空へ帰る
      on('song', K.stars - 0.3, () => audio.playBgm('dracoend'));
      if (t > K.stars && up.length < 90) { const m = Math.min(90, Math.floor(span(t, K.stars, K.stars + 1.9) * 90)); while (up.length < m) { const s = n.stars[(up.length * 7) % n.stars.length]; up.push({ x: A.x0 + rand(0.02, 0.98) * F.w, y: rand(C.y - 120, A.y1 - 10), t: 0, T: rand(1.1, 1.7), s, v: rand(-30, 30) }); if (up.length % 9 === 0) audio.bell((up.length / 9) % 7); } }
      for (const o of up) { const was = o.t; o.t += dt; if (was < o.T && o.t >= o.T) { o.s.on = 1; o.s.off = 0; } }
      for (const s of n.stars) if (t < K.stars) { s.on = Math.max(0, s.on - dt * 0.8); s.off = 9; }
    },
    draw(M, ctx, S) { final(M, ctx, S, { F, C, fly, up, drop, n, e, g, A }); },
    done() {
      p.x = to.x; p.y = to.y;
      for (const s of n.stars) { s.on = 1; s.off = 0; }
      g.duel.heaven = n;
      e.floor = 0; e.invulnT = 0; e.asleep = false; e.x = C.x; e.y = C.y;
      g.damage(e, e.hp * 2 + 9, { wid: null, fixed: true });
    },
  });
  // 落ちる竜：弧を描いて、地のまんなかへ
  function drop(k) { const q = k * k; return [F.x + Math.sin(k * Math.PI) * 60, mix(F.y - 30, C.y, q)]; }
}
function look(M, ctx, S, x, y, k) {
  const g = M.g, z = g.zoom * g.dpr * (g.camK || 1) * k, ex = S.W / 2 - x * z + M.sx, ey = S.H / 2 - y * z + M.sy;
  ctx.setTransform(z, 0, 0, z, ex, ey);
  g.fx.view = { x, y, w: g.viewW / 2 / k, h: g.viewH / 2 / k, z, ex, ey };
  view(g);
}
function final(M, ctx, S, { F, C, fly, up, drop, n, e, g, A }) {
  const t = M.t, T = now(g), p = g.player, H = M.home, q = F.q, push = smooth(span(t, K.hit, K.hit + 0.7)) * (1 - smooth(span(t, K.fall, K.fall + 0.5))), low = smooth(span(t, K.fall + 0.1, K.land)) * (1 - smooth(span(t, K.stars, K.stars + 1.6)));
  look(M, ctx, S, mix(H.x, F.x, push), mix(mix(H.y, F.y + 150 * q, push), C.y - 60, low), 1 + 0.2 * push + 0.16 * low);
  const calm = smooth(span(t, K.stars, K.stars + 2));
  drawHeaven(ctx, g, n, 1);
  // 空が晴れていく：赤い雲が引いて、地平に朝の光
  if (calm > 0) { const y0 = H.y - g.viewH * 0.6, G = ctx.createLinearGradient(0, y0, 0, y0 + g.viewH * 1.2); G.addColorStop(0, `rgba(6,10,38,${0.72 * calm})`); G.addColorStop(0.5, `rgba(20,30,78,${0.62 * calm})`); G.addColorStop(0.8, `rgba(190,120,90,${0.42 * calm})`); G.addColorStop(1, `rgba(255,190,110,${0.35 * calm})`); ctx.fillStyle = G; ctx.fillRect(H.x - g.viewW, y0, g.viewW * 2, g.viewH * 1.2); ctx.globalCompositeOperation = 'lighter'; for (const s of n.stars) { if (s.on <= 0.02) continue; const w = g.viewW + 80, x = H.x - w / 2 + s.u * w, y = H.y - (g.viewH + 80) / 2 + s.v * (g.viewH + 80) * 0.62, R = s.s * 4 * s.on; ctx.globalAlpha = calm * s.on * (0.6 + 0.4 * Math.sin(T * 2 + s.ph)); ctx.drawImage(starSprite(s.c), x - R, y - R, R * 2, R * 2); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  drawClouds(ctx, g, 1 - calm);
  // 天の裂け目からの光
  const sk = smooth(span(t, K.up + 0.4, K.hit)) * (1 - smooth(span(t, K.heads + 1.2, K.fall)));
  if (sk > 0) { ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const w = (26 + 18 * Math.sin(T * 2 + i * 2)) * sk, x = F.x + (i - 3) * 26, G = ctx.createLinearGradient(0, A.y0 - 260, 0, F.y + 240 * q); G.addColorStop(0, `rgba(255,236,170,${0.4 * sk})`); G.addColorStop(1, 'rgba(255,200,110,0)'); ctx.fillStyle = G; ctx.beginPath(); ctx.moveTo(x - w * 0.3, A.y0 - 280); ctx.lineTo(x + w * 0.3, A.y0 - 280); ctx.lineTo(x + w * 2.4 + (i - 3) * 40, F.y + 250 * q); ctx.lineTo(x - w * 2.4 + (i - 3) * 40, F.y + 250 * q); ctx.fill(); } ctx.globalCompositeOperation = 'source-over'; }
  // 竜：頭が消えていき、火の玉になって落ちる
  if (t < K.fall) {
    const sh = t > K.hit ? Math.sin(T * 50) * 3.5 : 0;
    ctx.save(); ctx.translate(sh, 0);
    for (let i = 0; i < 7; i++) if (n.H[i].gone !== undefined) n.H[i].k = Math.max(0, 1 - (t - n.H[i].gone) / 0.35);
    drawDraco(ctx, g, e); ctx.restore(); drawClouds(ctx, g, 1, true);
    if (t > K.hit) { const k = span(t, K.hit, K.fall); lum(ctx, '#ff7a2a', F.x, F.y - 10, 150 + 220 * k, 0.4 + 0.5 * k); lum(ctx, '#fff0c0', F.x, F.y - 10, 60 + 150 * k * k, 0.7 + 0.3 * Math.sin(T * 30)); }
  } else if (t < K.land) {
    const k = span(t, K.fall, K.land), [x, y] = drop(k), R = mix(210, 120, k) * q;
    lum(ctx, '#ff3a14', x, y - 60, R * 2.3, 0.9); lum(ctx, '#ff9a2a', x, y - 20, R * 1.5, 1); lum(ctx, '#fff4d0', x, y, R * 0.8, 1);
  }
  // 槍
  const sp = span(t, K.spear, K.hit), fade = 1 - span(t, K.hit, K.hit + 0.6);
  if (sp > 0 && fade > 0) { const y1 = mix(A.y0 - 700, F.y + 30 * q, sp * sp); ctx.globalCompositeOperation = 'lighter'; for (const [w, c, a] of [[46, '#ffae3a', 0.6], [22, '#ffe08a', 0.85], [8, '#ffffff', 1]]) { ctx.globalAlpha = a * fade; ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(F.x, y1 + 40); ctx.lineTo(F.x + w, y1 - 40); ctx.lineTo(F.x + w * 0.34, y1 - 1300); ctx.lineTo(F.x - w * 0.34, y1 - 1300); ctx.lineTo(F.x - w, y1 - 40); ctx.fill(); } if (t > K.hit) { const k = span(t, K.hit, K.hit + 0.6); for (const [a, L] of [[0, 520], [Math.PI / 2, 620]]) { ctx.save(); ctx.translate(F.x, F.y - 10); ctx.rotate(a); ctx.globalAlpha = 1 - k; ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.moveTo(-L * k, 0); ctx.lineTo(0, -16 * (1 - k)); ctx.lineTo(L * k, 0); ctx.lineTo(0, 16 * (1 - k)); ctx.fill(); ctx.restore(); } } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  // 落ちた跡
  if (t > K.land) {
    const k = smooth(span(t, K.land, K.land + 0.3)), hot = 1 - smooth(span(t, K.land + 0.3, K.stars + 1.4)), r = hashRng(30, 9, 4);
    ctx.save(); ctx.translate(C.x, C.y); ctx.scale(k, k * 0.6); ctx.lineCap = ctx.lineJoin = 'round';
    for (let i = 0; i < 15; i++) { let a = (i / 15) * TAU + r() * 0.3, d = 78; const L = [[Math.cos(a) * d, Math.sin(a) * d]]; for (let m = 0; m < 4; m++) { d += 14 + r() * 20; a += (r() - 0.5) * 0.34; L.push([Math.cos(a) * d, Math.sin(a) * d]); } for (const [w, c] of [[7, 'rgba(6,2,3,0.7)'], [4, `rgba(255,120,40,${hot})`], [2, `rgba(255,226,160,${hot})`]]) { ctx.beginPath(); L.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); } }
    const G = ctx.createRadialGradient(0, 14, 8, 0, 0, 112); G.addColorStop(0, `rgb(${Math.round(20 + 235 * hot)},${Math.round(6 + 120 * hot)},${Math.round(6 + 30 * hot)})`); G.addColorStop(0.5, `rgb(${Math.round(10 + 150 * hot)},${Math.round(3 + 30 * hot)},4)`); G.addColorStop(0.86, '#0a0304'); G.addColorStop(1, '#3a1a14'); ctx.beginPath(); for (let i = 0; i < 30; i++) { const a = (i / 30) * TAU, d = 103 + 9 * Math.sin(i * 2.7) + 6 * Math.sin(i * 5.3); ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d); } ctx.closePath(); ctx.fillStyle = G; ctx.fill(); ctx.strokeStyle = '#6a3a2a'; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore(); ctx.lineCap = 'butt'; lum(ctx, '#ff6a1c', C.x, C.y, 260, 0.8 * hot); const s = span(t, K.land, K.land + 0.9); if (s < 1) for (let i = 0; i < 3; i++) { const r = (120 + 620 * (1 - (1 - s) ** 3)) * (1 - i * 0.2); ctx.globalAlpha = 1 - s; ctx.strokeStyle = ['#ffffff', '#ffd27a', '#ff6a3a'][i]; ctx.lineWidth = 20 * (1 - s) + 2; ctx.beginPath(); ctx.ellipse(C.x, C.y, r, r * 0.6, 0, 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1; }
  // 冠
  for (const o of fly) if (o) { lum(ctx, GOLD, o.x, o.y, 40, 0.4); drawCrown(ctx, o.x, o.y, 62 * q, o.a); }
  for (const o of M.P) { if (o.t < 0) continue; const k = o.t / o.T; lum(ctx, o.c, o.x, o.y, o.s, Math.min(1, (1 - k) * 2)); }
  // 空へ帰る星
  { const w = g.viewW + 80, hh = g.viewH + 80; ctx.globalCompositeOperation = 'lighter'; for (const o of up) { if (o.t >= o.T) continue; const k = smooth(o.t / o.T), x1 = H.x - w / 2 + o.s.u * w, y1 = H.y - hh / 2 + o.s.v * hh * 0.62, x = mix(o.x, x1, k) + Math.sin(k * Math.PI) * o.v, y = mix(o.y, y1, k ** 1.4), R = 15 - 5 * k; ctx.globalAlpha = 0.9; ctx.drawImage(softSprite(GOLD), x - R * 1.6, y - R * 1.6, R * 3.2, R * 3.2); ctx.drawImage(starSprite('#ffffff'), x - R, y - R, R * 2, R * 2); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  // 自機：光を天へ送る
  const beam = smooth(span(t, K.up, K.up + 0.4)) * (1 - smooth(span(t, K.spear - 0.1, K.hit)));
  if (beam > 0) { ctx.globalCompositeOperation = 'lighter'; for (const [w, c] of [[26, '#ff4a6a'], [12, '#ffd0c0'], [4, '#ffffff']]) { const G = ctx.createLinearGradient(0, p.y, 0, A.y0 - 200); G.addColorStop(0, c); G.addColorStop(1, `${c}00`); ctx.globalAlpha = 0.7 * beam; ctx.fillStyle = G; ctx.fillRect(p.x - (w * beam) / 2, A.y0 - 300, w * beam, p.y - A.y0 + 300); } ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; lum(ctx, '#ffd0c0', p.x, p.y, 70 * beam, 0.9); }
  gem(ctx, g, p.x, p.y, 1);
}
// 倒したあとも、晴れた星空を残す
export function goneSky(ctx, g) {
  const n = g.duel.heaven;
  if (!n) return;
  drawHeaven(ctx, g, n, 0.9);
  const C = g.cam || g.player, y0 = C.y - g.viewH * 0.6, G = ctx.createLinearGradient(0, y0, 0, y0 + g.viewH * 1.2); G.addColorStop(0, 'rgba(6,10,38,0.72)'); G.addColorStop(0.5, 'rgba(20,30,78,0.62)'); G.addColorStop(0.8, 'rgba(190,120,90,0.42)'); G.addColorStop(1, 'rgba(255,190,110,0.35)'); ctx.fillStyle = G; ctx.fillRect(C.x - g.viewW, y0, g.viewW * 2, g.viewH * 1.2);
}
