// グラーキ：湖の底の主。金属のとげを逆立てた巨大な蛞蝓が身を起こし、三つの目で見下ろす
import { D2R, Scene, paint, horn, BONE, gem, glow, ink, path, css, tone, mix, clamp, lerp, rng, fbm, curve, tentacle } from './kit.js';
import { Rig, V, form, seam } from './rig.js';
import { slimy, eyes, spikes } from './parts.js';

const SK = ['#07051a', '#2a2458', '#6660ac', '#b4b4ea', '#f8f6ff'], BE = ['#120a20', '#5a3a6a', '#b088b0', '#ecd0d8', '#ffffff'], LP = ['#14020e', '#5a123c', '#a43a68', '#e88a9c', '#ffe4dc'], MT = ['#04060e', '#28344c', '#6c86a8', '#c4dcf0', '#ffffff'], RIM = '#a8c8ff';
export function glaaki() {
  const S = new Scene(), r = rng(11), R = new Rig({ yaw: -30, pitch: 13, k: 92, c: [505, 560], at: [0, 3.2, 0], eye: 16 });
  const bone = [[2.6, 0.7, -4.4, 0.35], [1.9, 0.95, -3.2, 0.85], [0.9, 1.35, -1.9, 1.4], [0.2, 1.8, -0.4, 1.75], [0, 2.7, 0.7, 1.7], [0, 3.7, 1.2, 1.4], [0, 4.4, 1.3, 1.05]];
  const L = []; for (let i = 0; i < 13; i++) { const t = 0.1 + i * 0.066, big = Math.sin(clamp((t - 0.05) / 0.8) * 3.1); for (let a = -118 + (i % 2) * 14; a <= 118; a += 27) L.push([t + (r() - 0.5) * 0.02, a + (r() - 0.5) * 10, (0.7 + 1.25 * big) * (0.75 + r() * 0.5), 0.085 + 0.05 * big]); }
  const sp = spikes(R, bone, L, { cols: MT, ref: [0, 0.8, -0.6], lean: -0.3, ribs: 0, pow: 0.8, lum: 0.02 });
  sp.back(S);
  // ---- 腹の下の、角錐の足
  const foot = (side, n, g) => S.layer((x) => { const c = curve(bone.map((q) => [q[0], q[1], q[2], q[3]]), 12); for (let i = 0; i < n; i++) { const q = c[Math.round(lerp(10, c.length * 0.62, i / (n - 1)))], p = [q[0] + side * q[3] * 0.72, 0.62, q[2] + 0.2], u = R.u(...p); horn(x, R.l([p, [p[0] + side * 0.12, 0.2, p[2] + 0.1], [p[0] + side * 0.1, -0.5, p[2] + 0.18]]), 0.26 * u, BE, { lw: 3.4, pow: 0.7, lum: g, ribs: 0 }); } }, { ol: 3.2, sh: 0.6 });
  foot(-1, 9, -0.2);
  // ---- 体：背は暗い鋼の紫、腹は生白い
  const bl = R.l([[-0.1, 4.0, 2.6], [0, 2.6, 2.4], [0.1, 1.2, 1.4]]);
  const cols = (X, Y) => { const t = clamp((Y - bl[0][1]) / (bl[2][1] - bl[0][1])), m = lerp(bl[0][0], bl[2][0], t) - 8, k = clamp((96 - Math.abs(X - m) + (fbm(X * 0.03, Y * 0.03) - 0.5) * 60) / 40) * clamp((Y - bl[0][1] + 60) / 60); return k > 0.98 ? BE : k <= 0 ? SK : SK.map((c, i) => mix(c, BE[i], k)); };
  const body = form(R, [bone, [[-0.9, 1.2, 0.5, 0.9], [0, 1.1, 1.0, 1.0], [0.9, 1.2, 0.5, 0.9]]], { k: 26, lean: [0, -0.2, 0], bumps: [...Array.from({ length: 9 }, (_, i) => seam([[-1.35, 3.0 - i * 0.3, 1.3], [0, 2.75 - i * 0.29, 2.5 - i * 0.09], [1.35, 3.0 - i * 0.3, 1.2]], 0.07, -0.16)).flat(), ...Array.from({ length: 12 }, (_, i) => seam([[1.0 - i * 0.02, 0.7 + i * 0.05, -3.0 + i * 0.36], [1.75, 1.3 + i * 0.13, -2.9 + i * 0.36], [1.5, 2.4 + i * 0.15, -2.8 + i * 0.34]], 0.08, -0.12)).flat()] });
  slimy(S, body, cols, { rim: RIM, wart: 5, bare: 0.52, wet: 900, ol: 4.6 });
  foot(1, 11, 0.02);
  sp.front(S);
  // ---- 目の柄
  const st = [[[-0.5, 4.5, 1.3, 0.4], [-1.3, 5.5, 1.3, 0.27], [-2.1, 5.9, 2.0, 0.24], [-2.5, 5.9, 2.6, 0.3]], [[0.5, 4.5, 1.2, 0.42], [1.7, 5.2, 1.1, 0.28], [2.6, 5.9, 1.2, 0.24], [2.8, 6.4, 1.6, 0.3]], [[0, 4.8, 1.2, 0.46], [0.45, 6.1, 0.7, 0.32], [0.1, 7.2, 0.9, 0.28], [-0.3, 7.6, 1.5, 0.36]]];
  const ring = (b) => Array.from({ length: 8 }, (_, i) => { const c = curve(b, 10), q = c[3 + i * 3]; return seam([[q[0] - q[3] * 0.9, q[1], q[2] + q[3] * 0.4], [q[0], q[1] - 0.06, q[2] + q[3]], [q[0] + q[3] * 0.9, q[1], q[2] + q[3] * 0.4]], 0.05, -0.09); }).flat();
  const EC = ['#f4e8c0', '#fffbd0', '#ffc21a', '#8a3a02'], sk = (g) => (x, f) => paint(x, f, SK, { rim: RIM, gain: g, tex: (X, Y) => (fbm(X * 0.06, Y * 0.06) - 0.5) * 0.3 });
  [[0, 0.39, [-0.3, 0.42], 0.9, 24], [1, 0.38, [-0.6, 0.36], 0.95, -20], [2, 0.5, [-0.34, 0.5], 1.05, -12]].forEach(([i, rr, look, g, roll]) => { slimy(S, form(R, [st[i]], { k: 8, bumps: ring(st[i]) }), SK, { rim: RIM, gain: g, wart: 3, wet: 200 }); const e = st[i][3]; eyes(S, R, [{ p: [e[0], e[1], e[2] + 0.12], r: rr, look, cols: EC, slit: 1, slitA: roll * 0.5, open: 1, frown: 0.36, roll, iris: 0.7 }], sk(g), { glow: 0.45, lid: 1.15 }); });
  // ---- 口：厚い唇と、輪に並ぶ歯
  const H = R.sub([-0.02, 3.66, 2.42], 4, -10, -8, 1.12), rg = (k, n = 28, z = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return [Math.cos(a) * 1.02 * k, Math.sin(a) * 0.74 * k - 0.05 * Math.cos(a * 2), z - 0.34 * (Math.cos(a) * k) ** 2]; });
  const lipF = form(H, [[...rg(1.0, 20).map((p, i) => [...p, 0.19 + 0.05 * Math.sin(i * 1.9)]), [...rg(1.0, 20)[0], 0.2]]], { k: 8, bumps: rg(1.0, 30).map((p, i) => [V.add(p, [p[0] * 0.18, p[1] * 0.22, 0.2]), V.add(p, [-p[0] * 0.18, -p[1] * 0.2, 0.2]), 0.045, i % 2 ? -0.1 : 0.04]) });
  S.layer((x) => { path(x, H.l(rg(1.0))); x.fillStyle = '#0a020e'; x.fill(); x.save(); x.clip(); const c = H.p(0, 0, -0.2), u = H.u(0, 0, 0), g = x.createRadialGradient(c[0], c[1], u * 0.06, c[0], c[1], u); g.addColorStop(0, '#04000a'); g.addColorStop(0.3, '#3a0828'); g.addColorStop(0.75, '#a02c50'); g.addColorStop(1, '#4a0a28'); x.fillStyle = g; x.fillRect(0, 0, 1000, 1000); for (const k of [0.36, 0.52, 0.68, 0.84]) { x.strokeStyle = 'rgba(20,0,14,.7)'; x.lineWidth = u * 0.03; path(x, H.l(rg(k, 28, -0.1))); x.stroke(); } x.restore();
    for (const [k, n, h, w] of [[0.62, 15, 0.3, 0.055], [0.98, 19, 0.56, 0.085]]) for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * 6.283, q = (t) => [Math.cos(a) * 1.02 * t, Math.sin(a) * 0.74 * t, -0.3 * (Math.cos(a) * t) ** 2 + (0.98 - t) * 0.5], hh = h * (0.75 + r() * 0.5); horn(x, H.l([q(k), q(k - hh * 0.55), q(k - hh)]), w * u, BONE, { lw: 2.6, lum: 0.08 - (k < 0.8 ? 0.16 : 0), pow: 0.85 }); } }, { ol: 0, sh: 0 });
  slimy(S, lipF, LP, { rim: '#ffc0e0', wet: 500 });
  { const g = R.p(0.02, 4.82, 2.1); S.layer((x) => gem(x, g[0], g[1], 17, 24, '#8fa8ff', { set: MT[4], a: -0.1 }), { ol: 3.4, sh: 0.6 }); glow(S.x, g[0], g[1], 70, '#8fa8ff', 0.45); }
  return S.finish({ edge: '#b4c4ff', edgeA: 0.65, glow: [[480, 500, 490, '#4a4ac8', 0.34]] });
}
