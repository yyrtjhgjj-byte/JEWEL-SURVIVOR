// インフェルノ・ドラゴン：財宝の上に構える炎の竜。四つ足で踏みしめた重い体、溶岩のように割れ目が光る鱗、金の腹と金の飾り、王冠のような角、燃える翼
import { D2R, W, canvas, Scene, paint, path, horn, glow, gem, ink, css, tone, mix, clamp, lerp, rng, fbm, cells, curve, solid, maskOf, shade, lock, scales, GOLD } from './kit.js';
import { Rig, V, form, seam, limb, cuff } from './rig.js';
import { scaly, spikes } from './parts.js';
import { dragonHead, dragonWing, plates } from './dragon.js';

const SC = ['#030103', '#13060a', '#46080e', '#b22214', '#ff7a42'], LV = ['#7a1402', '#e8480a', '#ff9420', '#ffd050', '#fff6c0'], BL = ['#1c0a04', '#70340a', '#c88428', '#ffd070', '#fff8d8'], WG = ['#0a0103', '#3c0508', '#a01e0a', '#ff7a14', '#fff09a'], HN = ['#050306', '#1e1418', '#5c4034', '#e0a648', '#fff0b8'], FIRE = ['#4a0802', '#c8300a', '#ff7a10', '#ffb428', '#ffe878'], RIM = '#ff9a4a';
export function inferno() {
  const S = new Scene(), r = rng(41), R = new Rig({ yaw: -50, pitch: 11, k: 54, c: [560, 640], at: [0, 3.9, 0], eye: 19 }), VN = [0, -0.6, 0.8], DR = [0, 0.8, -0.6];
  // 溶岩の割れ目：鱗の上から、板の境に沿って光らせる。濃い所と途切れる所がある
  const lava = (x, f, k = 1) => {
    const c = canvas(), y = c.getContext('2d'), im = y.createImageData(W, W), d = im.data;
    for (let q = 0; q < W * W; q++) { if (f.M[q] < 0.5) continue; const X = q % W, Y = (q / W) | 0, m = clamp((fbm(X * 0.008 + 4, Y * 0.008 + 1) - 0.43) / 0.16) * k; if (m <= 0.02) continue; const e = cells(X * 0.0155 + fbm(X * 0.03, Y * 0.03) * 0.5, Y * 0.0155 + fbm(X * 0.03 + 9, Y * 0.03) * 0.5)[0] / (0.1 * m); if (e >= 1) continue; const t = 1 - e, v = tone(LV, 0.12 + t * 0.88); d[q * 4] = v[0]; d[q * 4 + 1] = v[1]; d[q * 4 + 2] = v[2]; d[q * 4 + 3] = 255 * clamp(t * 1.9); }
    y.putImageData(im, 0, 0); x.save(); x.globalCompositeOperation = 'source-atop'; x.drawImage(c, 0, 0); x.globalCompositeOperation = 'lighter'; x.filter = 'blur(6px)'; x.globalAlpha = 0.85; const g = canvas(), z = g.getContext('2d'); z.filter = 'blur(6px)'; z.drawImage(c, 0, 0); z.filter = 'none'; z.globalCompositeOperation = 'destination-in'; const mk = canvas(), mz = mk.getContext('2d'), mi = mz.createImageData(W, W); for (let q = 0; q < W * W; q++) mi.data[q * 4 + 3] = f.M[q] > 0.5 ? 255 : 0; mz.putImageData(mi, 0, 0); z.drawImage(mk, 0, 0); x.filter = 'none'; x.drawImage(g, 0, 0); x.restore();
  };
  const claw = { len: 0.6, w: 0.13, cols: HN };
  const sc = (b, g = 1, o = {}) => scaly(S, form(R, b, { k: o.k || 9, th: o.th || 9, bumps: o.bumps }), SC, { rim: RIM, size: 9.5, gain: g, ol: 3.8, ...o, over: (x, f) => { if (o.lava !== 0) lava(x, f, o.lava ?? 1); if (o.over) o.over(x, f); } });
  const skin = (x, m, g = 1) => { paint(x, m, SC, { gain: g * 0.7, rim: RIM }); scales(x, m, { size: 7, gap: 6.6, cols: () => SC, dir: m.dir, rim: RIM, gain: g }); };
  const foot = (s, g, a, f, rot, k) => limb(S, R, [V.add(f.slice(0, 3), V.sub(a, f), 0.3).concat(f[3] * 1.1), f], { at: V.add(f.slice(0, 3), [0, -0.2, 0.16]), rot, k, spread: 21, curl: 24, side: -s, thin: 1.12, len: 0.92 }, skin, { claw, gain: g, ol: 3 });
  const flame = (x, p, a, l, w, b, lum, sd) => lock(x, p[0], p[1], a * D2R, l, w, b, FIRE, { lum, seed: sd, wave: 1.4, lw: 2, line: '#4a0a02' });
  // 輪に宝石を並べる
  const stones = (n, w, h, col, big) => (x, a, b) => { const N = Math.min(a.length, b.length), at = (l, t) => { const i = Math.min(l.length - 2, Math.floor(t * (l.length - 1))), f = t * (l.length - 1) - i; return [lerp(l[i][0], l[i + 1][0], f), lerp(l[i][1], l[i + 1][1], f)]; }; if (N < 2) return; for (const v of [0.14, 0.86]) ink(x, Array.from({ length: 7 }, (_, j) => { const p = at(a, j / 6), q = at(b, j / 6); return [lerp(p[0], q[0], v), lerp(p[1], q[1], v)]; }), 2.4, css(GOLD[1], 0.85), 1, 1); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, p = at(a, t), q = at(b, t), k = big !== undefined && i === big ? 1.55 : 1, an = Math.atan2(q[1] - p[1], q[0] - p[0]) - Math.PI / 2; gem(x, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, w * k, h * k, Array.isArray(col) ? col[i % col.length] : col, { a: an, set: '#ffe08a' }); } };
  glow(S.x, 540, 480, 480, '#ff5a14', 0.4);

  // ---- 奥の翼
  dragonWing(S, [508, 500], [440, 330], [372, 158], [[[335, 60], [290, 6]], [[230, 80], [128, 62]], [[170, 150], [36, 206]], [[190, 250], [52, 372]], [[290, 350], [168, 500]]], [470, 520], WG, SC, { lum: 0.34, d: 1, rim: RIM, claw: HN, seed: 11 });
  // ---- 尾：太く、体の右へ回って、先は燃える槍
  const T = [[0, 4.6, -3.2, 1.0], [0.2, 3.4, -5.0, 0.78], [0.9, 2.1, -6.6, 0.6], [1.8, 1.05, -7.5, 0.47], [3.1, 0.8, -7.1, 0.36], [3.9, 1.5, -6.2, 0.27], [4.0, 2.6, -5.7, 0.19], [3.8, 3.5, -5.7, 0.11]];
  { const tp = R.p(3.8, 3.4, -5.7), up = R.p(3.6, 4.8, -5.9), an = Math.atan2(up[1] - tp[1], up[0] - tp[0]) / D2R; glow(S.x, tp[0], tp[1] - 40, 150, '#ff8a20', 0.7);
    S.layer((x) => { for (let i = 0; i < 15; i++) flame(x, [tp[0] + (r() - 0.5) * 22, tp[1] + (r() - 0.3) * 40], an + (r() - 0.5) * 66, 70 + r() * 70, 26 + r() * 16, (r() - 0.5) * 0.9, 0.44 + r() * 0.2, i); }, { ol: 2, line: '#2a0602' });
    const sp = spikes(R, T, Array.from({ length: 17 }, (_, i) => [0.05 + i * 0.05, 0, 0.72 - i * 0.03, 0.15 - i * 0.004]), { cols: HN, ref: [0.2, 1, -0.2], ribs: 0, lum: 0.06, lean: 0.8 }); sp.back(S);
    S.layer((x) => { const e = [[3.82, 3.3, -5.7], [4.45, 3.9, -5.5], [4.15, 4.6, -5.7], [3.55, 6.0, -6.0], [3.3, 4.6, -5.9], [3.15, 4.0, -5.9], [3.76, 3.3, -5.7]].map((q, i) => [...q, i === 3 ? 1 : 0]), l = R.l(e), m = maskOf((y) => { path(y, l); y.fill(); }), k = R.l([[3.8, 3.4, -5.7], [3.7, 4.5, -5.8], [3.55, 6.0, -6.0]]), f = shade(solid(m, 12, [[...k[0], ...k[1], 9, 12], [...k[1], ...k[2], 7, 10]]), { soft: 1.6 }); paint(x, f, GOLD, { gain: 0.95, rim: RIM }); ink(x, k, 6, css(GOLD[4], 0.85), 0.6, 0); }, { ol: 3.4 });
    sc([T], 0.84, { th: 7, over: (x, f) => plates(x, R, f, T, [-0.3, -1, 0.2], 40, 34, BL, { gain: 0.7, rim: RIM }) }); sp.front(S);
    cuff(S, R, T, 0.86, 0.91, GOLD, { w: 1.3, trim: 3 }); }
  // ---- 奥の脚
  const lR = [[-0.95, 4.6, -2.9, 1.1], [-1.75, 3.2, -1.7, 0.66], [-1.75, 1.75, -3.0, 0.36], [-1.75, 0.72, -2.5, 0.32]], aR = [[-1.1, 5.3, 1.4, 0.86], [-1.85, 3.6, 1.2, 0.52], [-1.85, 1.9, 2.6, 0.36], [-1.85, 0.75, 3.1, 0.31]];
  sc([lR], 0.6); foot(-1, 0.6, lR[2], lR[3], [-6, -8, 0], 0.84);
  sc([aR], 0.66); foot(-1, 0.68, aR[2], aR[3], [-6, -8, 0], 0.86); cuff(S, R, aR, 0.7, 0.84, GOLD, { ref: [0, 0, 1], w: 1.2, gain: 0.72, trim: 4 });
  // ---- 手前の翼
  dragonWing(S, [600, 505], [716, 335], [700, 150], [[[742, 50], [806, -6]], [[860, 60], [956, 62]], [[915, 160], [1000, 220]], [[895, 260], [985, 380]], [[830, 350], [890, 500]]], [700, 560], WG, SC, { lum: 0.56, d: 1, rim: RIM, claw: HN, seed: 4 });
  { const ring = (x, a, b, t, w, h) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, p = [a[0] + dx * t, a[1] + dy * t], q = (i, j) => [p[0] + ux * h * i - uy * w * j, p[1] + uy * h * i + ux * w * j]; path(x, [[...q(-1, -1), 1], q(-1.25, 0), [...q(-1, 1), 1], [...q(1, 1), 1], q(1.25, 0), [...q(1, -1), 1]]); const m = q(0, -1), n = q(0, 1), g = x.createLinearGradient(...m, ...n); [GOLD[1], GOLD[3], GOLD[4], GOLD[2], GOLD[1]].forEach((v, i) => g.addColorStop(i / 4, v)); x.fillStyle = g; x.fill(); for (const i of [-0.62, 0.62]) ink(x, [q(i, -1), q(i * 1.2, 0), q(i, 1)], 2.6, css(GOLD[1], 0.9), 1, 1); return p; };
    S.layer((x) => { const e = [716, 335], w = [700, 150], p = ring(x, [600, 505], e, 0.62, 25, 15); gem(x, p[0], p[1], 8, 11, '#ff2038', { set: '#ffe08a', a: 0.7 }); ring(x, e, w, 0.3, 21, 9); const k = ring(x, e, w, 0.82, 20, 13); gem(x, k[0], k[1], 7, 10, '#ffb020', { set: '#ffe08a' }); }, { ol: 3, sh: 0.6, shB: 6 }); }
  // ---- 首と背すじに立つ炎
  const bd = [[0, 4.6, -3.7, 0.9], [0, 4.85, -2.6, 1.24], [0, 4.85, -1.1, 1.06], [0, 4.95, 0.5, 1.6], [0, 5.4, 1.7, 1.52], [0, 6.7, 2.5, 1.1], [0, 8.1, 2.5, 0.86], [0, 9.4, 2.8, 0.7], [0, 10.1, 3.8, 0.58], [0, 9.9, 4.9, 0.5], [0, 9.5, 5.4, 0.46]];
  { const c = curve(bd, 10), n = c.length - 1, u = R.u(0, 7, 2); S.layer((x) => { for (let i = 0; i < 40; i++) { const t = lerp(0.3, 0.92, i / 39), q = c[Math.round(t * n)], ax = V.norm(V.sub(c[Math.min(n, Math.round(t * n) + 1)], c[Math.round(t * n) - 1])), d = V.norm(V.add(DR, ax, -V.dot(DR, ax))), p = R.p(...V.add(q, d, q[3] * 0.8)), e = R.p(...V.add(V.add(q, d, q[3] + 1), ax, -0.8)), an = Math.atan2(e[1] - p[1], e[0] - p[0]) / D2R; flame(x, p, an + Math.sin(i * 2.1) * 14, u * (1.5 + r() * 1.1), u * 0.56, 0.5 * Math.sin(i * 1.7), 0.5 + r() * 0.16, i + 40); } }, { ol: 2.2, line: '#2a0602', sh: 0.5 }); }
  // ---- 胴から首まで
  const lL = [[0.95, 4.7, -2.9, 1.24], [2.0, 3.35, -1.4, 0.8], [1.95, 1.8, -2.85, 0.42], [1.95, 0.74, -2.25, 0.37]], aL = [[1.15, 5.45, 1.3, 1.0], [2.05, 3.7, 0.5, 0.62], [2.05, 1.95, 1.15, 0.42], [2.1, 0.78, 1.5, 0.36]];
  { const sp = spikes(R, bd, Array.from({ length: 22 }, (_, i) => [0.05 + i * 0.043, 0, 0.7 + 0.75 * Math.sin(i / 21 * 3.1), 0.19]), { cols: HN, ref: DR, ribs: 0, lum: 0.06, lean: -0.6 }); sp.back(S);
    const rib = [-1.7, -1.0, -0.3, 0.4].map((z) => seam([[1.0, 5.9 + z * 0.1, z - 0.5], [1.4, 4.9 + z * 0.1, z], [1.1, 4.0 + z * 0.1, z + 0.4]], 0.13, -0.24)).flat(), nk = [[0.95, 0], [0.7, 0.45]].flatMap(([k, d]) => seam([[k, 6.3 - d, 2.0 + d * 0.7], [k * 0.86, 7.6 - d * 0.2, 2.3 + d * 0.9], [k * 0.72, 9.1, 2.5 + d], [k * 0.62, 10.0 - d * 0.7, 3.6 + d * 0.4]], 0.1, -0.2));
    const keep = maskOf((y) => { for (const [l, m] of [[lL, 1.02], [aL, 1.02]]) for (const q of curve(l, 8)) { const p = R.p(...q); y.beginPath(); y.arc(p[0], p[1], p[2] * m, 0, 7); y.fill(); } });
    sc([bd, [[0.55, 6.0, 0.6, 0.95], [0.8, 6.7, 0.2, 0.6]]], 1, { k: 12, th: 12, size: 10.5, bumps: [...rib, ...nk], ol: 4, over: (x, f) => { const c = canvas(), y = c.getContext('2d'); plates(y, R, f, bd, VN, 44, 34, BL, { gain: 0.98, rim: RIM }); const im = y.getImageData(0, 0, W, W); for (let q = 0; q < keep.length; q++) if (keep[q]) im.data[q * 4 + 3] *= 1 - keep[q]; y.putImageData(im, 0, 0); x.save(); x.globalCompositeOperation = 'source-atop'; x.drawImage(c, 0, 0); x.restore(); } }); sp.front(S); }
  // ---- 手前の脚：後ろ → 前
  sc([lL], 1, { k: 8, bumps: [...seam([[1.5, 5.5, -2.4], [2.4, 4.5, -1.5], [2.75, 3.3, -1.1]], 0.17, -0.24), ...seam([[1.8, 5.2, -3.2], [2.5, 4.0, -2.4], [2.5, 2.9, -2.2]], 0.15, -0.22), ...seam([[1.65, 5.4, -2.85], [2.45, 4.3, -1.95], [2.65, 3.3, -1.65]], 0.22, 0.16), ...seam([[2.3, 2.7, -1.9], [2.35, 2.1, -2.5], [2.25, 1.3, -2.5]], 0.09, -0.16)] }); foot(1, 0.98, lL[2], lL[3], [6, -8, 0], 0.98);
  sc([aL], 1.04, { k: 8, bumps: [...seam([[1.6, 6.2, 1.8], [2.35, 5.0, 1.3], [2.6, 3.9, 0.8]], 0.15, -0.24), ...seam([[1.7, 6.0, 0.9], [2.4, 4.8, 0.5], [2.55, 3.8, 0.25]], 0.14, -0.22), ...seam([[1.65, 6.15, 1.35], [2.45, 4.95, 0.9], [2.65, 3.95, 0.5]], 0.2, 0.16), ...seam([[2.5, 3.3, 0.8], [2.45, 2.6, 1.0], [2.4, 1.8, 1.4]], 0.09, -0.16)] }); foot(1, 1.02, aL[2], aL[3], [4, -8, 0], 1.0);
  cuff(S, R, aL, 0.68, 0.84, GOLD, { ref: [0, 0, 1], w: 1.2, trim: 5, deco: stones(4, 7, 11, ['#ff2a4a', '#2ad0ff', '#ff2a4a', '#40e080']) });
  cuff(S, R, lL, 0.72, 0.84, GOLD, { ref: [0, 0, 1], w: 1.2, trim: 4 });
  // ---- 首の飾り：幅の広い金の輪と、大粒の石
  cuff(S, R, bd, 0.475, 0.545, GOLD, { ref: VN, w: 1.12, trim: 6, deco: stones(5, 12, 18, ['#ff2038', '#ffb020', '#ff2038', '#ffb020', '#ff2038'], 2) });
  cuff(S, R, bd, 0.72, 0.75, GOLD, { ref: VN, w: 1.14, trim: 4 });
  { const q = curve(bd, 12), c = q[Math.round(0.452 * (q.length - 1))], n = V.norm(VN), p = R.p(...V.add(c, n, c[3] * 0.98)), w = R.u(...c.slice(0, 3));
    S.layer((x) => { path(x, [[p[0] - w * 0.46, p[1] - w * 0.4, 1], [p[0], p[1] - w * 0.62], [p[0] + w * 0.46, p[1] - w * 0.36, 1], [p[0] + w * 0.4, p[1] + w * 0.28], [p[0] + w * 0.04, p[1] + w * 0.86, 1], [p[0] - w * 0.38, p[1] + w * 0.24]]); const g = x.createLinearGradient(p[0] - w * 0.5, p[1] - w * 0.6, p[0] + w * 0.5, p[1] + w * 0.8); [GOLD[4], GOLD[3], GOLD[2], GOLD[1]].forEach((v, i) => g.addColorStop(i / 3, v)); x.fillStyle = g; x.fill(); gem(x, p[0], p[1] - w * 0.04, w * 0.26, w * 0.36, '#ff1830', { set: '#7a4408' }); }, { ol: 3.4, sh: 0.7, shB: 7 }); }
  // ---- 頭
  const H = R.sub([0, 9.3, 5.4], 8, -13, 6, 0.95);
  { const c = H.p(0, 0, 0.6); glow(S.x, c[0], c[1], 170, '#ff7a20', 0.3); }
  const c = H.p(0, -0.42, 1.3), u = H.u(0, 0, 1.4), fire = Array.from({ length: 26 }, () => { const a = (152 + (r() - 0.5) * 40) * D2R, k = u * (0.5 + r() * 2.2); return [c[0] + Math.cos(a) * k, c[1] + Math.sin(a) * k * 0.9, u * (0.66 - 0.13 * k / u) * (0.7 + r() * 0.6), r() < 0.66 ? '#ff5a10' : '#ffd060', 0.5]; });
  // 王冠のような大角：根もとに金の輪
  const big = (l, w, lum, bands) => S.layer((x) => { const p = H.l(l), W0 = w * u; horn(x, p, W0, HN, { lw: 3.4, ribs: 15, lum, pow: 0.72, tipLum: 0.3 }); const q = curve(p, 14), n = q.length - 1; for (const t of bands) { const i = Math.round(t * n), a = q[i], b = q[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, dx = (b[0] - a[0]) / L, dy = (b[1] - a[1]) / L, ww = W0 * (1 - t) ** 0.72 * 1.14, h = u * 0.075; x.beginPath(); x.moveTo(a[0] - dy * ww - dx * h, a[1] + dx * ww - dy * h); x.lineTo(a[0] + dy * ww - dx * h, a[1] - dx * ww - dy * h); x.lineTo(a[0] + dy * ww + dx * h, a[1] - dx * ww + dy * h); x.lineTo(a[0] - dy * ww + dx * h, a[1] + dx * ww + dy * h); x.closePath(); x.lineWidth = 3; x.strokeStyle = '#140802'; x.stroke(); const g = x.createLinearGradient(a[0] - dy * ww, a[1] + dx * ww, a[0] + dy * ww, a[1] - dx * ww); [GOLD[1], GOLD[3], GOLD[4], GOLD[2], GOLD[1]].forEach((v, j) => g.addColorStop(j / 4, v)); x.fillStyle = g; x.fill(); } }, { ol: 3, sh: 0.6, shB: 6 });
  for (const s of [-1, 1]) big([[0.3 * s, 0.42, -0.05], [0.72 * s, 1.35, -0.45], [1.05 * s, 2.0, -1.5], [0.85 * s, 3.25, -2.3]], 0.25, s > 0 ? 0.12 : -0.02, [0.12, 0.2, 0.44]);
  dragonHead(S, H, { cols: SC.map((_, i) => tone(SC, Math.min(1, i * 0.25 + (i ? 0.06 : 0)))), under: BL, horns: HN, eye: ['#fffff0', '#ffe040', '#ff6a00'], jaw: 36, rim: RIM, breath: ['#fffbd8', '#ffb030', '#c83404', '#2a0602'], glow: 0.3 });
  // 額から頬へ回る金の輪（目の後ろ）と石
  cuff(S, H, [[0, 0.08, -0.8, 0.45], [0, 0.17, -0.35, 0.47], [0, 0.2, 0.1, 0.45], [0, 0.1, 0.65, 0.36]], 0.4, 0.56, GOLD, { ref: [0, 1, 0], w: 1.05, trim: 3, deco: stones(3, 5.5, 8, '#ff2038', 1) });
  // 口からあふれる炎：あごの間から前へ。上あごと前の牙は炎の手前に残す
  { const c = canvas(), y = c.getContext('2d'), keep = form(H, [[[0, 0.16, -0.45, 0.46], [0, 0.2, 0.05, 0.42], [0, 0.06, 0.6, 0.36]], [[0, 0.02, 0.5, 0.34], [0, -0.07, 1.3, 0.24], [0, -0.12, 2.12, 0.2]]], { k: 5, crease: false }).M;
    for (let i = 0; i < 20; i++) { const wide = i < 9, p = H.p((r() - 0.5) * 0.14, -0.6 - r() * 0.28, 0.7 + r() * 0.8); flame(y, p, 164 + (r() - 0.5) * 36, u * (wide ? 1.3 + r() * 0.8 : 1.7 + r() * 0.8), u * (wide ? 0.42 + r() * 0.2 : 0.16 + r() * 0.1), (r() - 0.5) * 0.8, 0.6 + r() * 0.2, i + 90); }
    y.globalCompositeOperation = 'destination-out'; const k = canvas(), z = k.getContext('2d'), im = z.createImageData(W, W); for (let q = 0; q < W * W; q++) im.data[q * 4 + 3] = keep[q] > 0.5 ? 255 : 0; z.putImageData(im, 0, 0); y.drawImage(k, 0, 0);
    for (const [px, pz, l, w] of [[0.1, 2.0, 0.36, 0.07], [0.045, 2.2, 0.15, 0.04], [0.14, 1.75, 0.16, 0.045]]) { const q = H.l([[px - 0.0, -0.22, pz - w], [px, -0.27 - l, pz - 0.09, 1], [px, -0.22, pz + w]]); path(y, q); y.fill(); }
    S.layer((x) => x.drawImage(c, 0, 0), { ol: 0, sh: 0 }); }
  { const p = H.p(0, -0.7, 1.5); glow(S.x, p[0], p[1], u * 1.5, '#ff8a20', 0.4); glow(S.x, p[0] + u * 0.35, p[1], u * 0.6, '#fff0a0', 0.5); }
  { const x = S.x, t = canvas(), y = t.getContext('2d'); for (const f of fire) glow(y, ...f); y.globalCompositeOperation = 'destination-in'; y.drawImage(S.c, 0, 0); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.3; x.drawImage(t, 0, 0); x.restore(); }
  return S.finish({ edge: '#ffc890', edgeA: 0.75, glow: [[520, 470, 500, '#e03a08', 0.42], [c[0] - u * 0.9, c[1] + u * 0.35, u * 1.9, '#ff6a14', 0.55]] });
}
