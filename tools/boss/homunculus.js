// ホムンクルス：フラスコの中の小人。f は 0 内側からガラスに手をつく・1 ひびが入り腕が突き抜ける・2 割れたふちをつかんで身を乗り出す
import { D2R, Scene, paint, path, horn, glow, gem, ink, css, tone, mix, clamp, lerp, rng, fbm, solid, shade, maskOf, tentacle, GOLD, BONE } from './kit.js';
import { Rig, V, form, seam, hand, handClaws } from './rig.js';
import { slimy, eyes } from './parts.js';

const FL = ['#1a0418', '#6e2448', '#d0708a', '#ffc0b8', '#fff4ea'], VN = ['#0c0224', '#4a1a5a', '#a04a80', '#f0a0b0', '#fff0ea'], GL = ['#04141c', '#1a5a6a', '#6ac8d0', '#d0fff8', '#ffffff'], RIM = '#8affea', TAU = Math.PI * 2;
export function homunculus(f = 0) {
  const out = f === 2, S = new Scene(), r = rng(17), R = new Rig({ yaw: -20, pitch: 9, k: 82, c: [566, 585], at: [0, 3, 0], eye: 13 }), both = (g) => [-1, 1].flatMap(g), x0 = S.x;
  const c = R.p(0, 2.7, 0), Q = R.u(0, 2.7, 0) * 3.25, tilt = 13 * D2R, G = (a, k = 1) => [c[0] + Math.cos(a) * Q * k, c[1] + Math.sin(a) * Q * k], up = (d, w = 0) => [c[0] + Math.sin(tilt) * d * Q + Math.cos(tilt) * w * Q, c[1] - Math.cos(tilt) * d * Q + Math.sin(tilt) * w * Q];
  const EY = out ? ['#ffe8f0', '#fff0c0', '#ff2a7a', '#5a0040'] : ['#d8fff8', '#f0ffff', '#2affe0', '#045a7a'], EG = out ? '#ff2a7a' : '#2affd8';
  const skin = (m, g = 1, o = {}) => slimy(S, m, (X, Y) => { const k = clamp((fbm(X * 0.02 + 2, Y * 0.02) - 0.52) * 6); return FL.map((v, i) => mix(v, VN[i], k)); }, { rim: RIM, rimA: 0.7, gain: g, wet: 420, wart: 0, ...o });
  // 血管：肌に透ける青紫の枝
  const veins = (H, l) => (x) => { x.globalCompositeOperation = 'source-atop'; for (const p of l) ink(x, H.l(p), 5, 'rgba(110,30,130,.55)', 0.8, 0.1); x.globalCompositeOperation = 'source-over'; };
  const arm = (b, at, rot, k, side, g, h = {}) => { skin(form(R, [b], { k: 7, bumps: seam([V.add(b[0], [0, 0, b[0][3]]), V.add(b[1], [0, 0, b[1][3]]), V.add(b[2], [0, 0, b[2][3]])], 0.05, 0.08) }), g); const P = R.sub(at, ...rot, k), q = hand(P, { spread: 17, curl: 10, side, len: 1.45, thin: 0.72, ...h }); skin(form(P, q.bones, { k: 5, th: 7, bumps: q.T.flatMap((t) => t.slice(1, 3).map((e) => [e.slice(0, 3), V.add(e, [0.01, 0, 0]), 0.14, 0.15])) }), g, { wet: 260 }); handClaws(S, P, q, { len: h.claw || 0.34, w: 0.075, hook: 0.5 }); };
  // 頭：大きな頭蓋と、落ちくぼんだ目。jaw は口の開き
  const skull = (H, jaw, g = 1) => {
    const J = H.sub([0, -0.3, 0.2], 0, -jaw);
    for (const s of [-1, 1]) { const e = form(H, [[[0.8 * s, 0.05, -0.1, 0.17], [1.15 * s, 0.22, -0.3, 0.14], [1.55 * s, 0.5, -0.5, 0.05]], [[0.8 * s, -0.14, -0.1, 0.14], [1.1 * s, 0.05, -0.28, 0.11]]], { k: 5, bumps: seam([[0.85 * s, 0.05, 0.08], [1.15 * s, 0.24, -0.14], [1.4 * s, 0.4, -0.35]], 0.06, -0.14) }); skin(e, g * 0.92, { wet: 120, ol: 3.2 }); }
    skin(form(J, [[[-0.42, -0.02, 0.0, 0.2], [-0.32, -0.2, 0.4, 0.17], [0, -0.28, 0.62, 0.18], [0.32, -0.2, 0.4, 0.17], [0.42, -0.02, 0.0, 0.2]], [[0, -0.2, 0.2, 0.24]]], { k: 8 }), g * 0.9, { wet: 160, ol: 3.4 });
    const m = form(H, [[[0, 0.72, -0.5, 1.0], [0, 0.78, -0.05, 0.92]], [[0, 0.2, 0.2, 0.62], [0, -0.1, 0.42, 0.42]], ...both((s) => [[[0.5 * s, 0.02, 0.24, 0.25], [0.3 * s, -0.2, 0.52, 0.2]], [[0.1 * s, 0.42, 0.78, 0.13], [0.45 * s, 0.52, 0.62, 0.16], [0.7 * s, 0.4, 0.3, 0.14]]]), [[0, 0.24, 0.76, 0.08], [0, 0.02, 0.86, 0.09]]], { k: 14, th: 11, bumps: [...seam([[0, 1.72, 0.1], [0, 1.3, 0.72], [0, 0.8, 0.86]], 0.07, -0.13), ...both((s) => [[[0.32 * s, 0.24, 0.76], [0.42 * s, 0.24, 0.7], 0.2, -0.26], ...seam([[0.14 * s, 1.66, 0.2], [0.4 * s, 1.3, 0.6], [0.5 * s, 0.86, 0.72]], 0.07, 0.1), ...seam([[0.5 * s, 1.6, -0.1], [0.75 * s, 1.1, 0.3], [0.8 * s, 0.7, 0.3]], 0.06, 0.08), ...seam([[0.12 * s, 0.0, 0.84], [0.3 * s, -0.16, 0.72], [0.36 * s, -0.34, 0.56]], 0.05, -0.11), [[0.05 * s, -0.03, 0.96], [0.06 * s, -0.05, 0.94], 0.04, -0.13]])] });
    skin(m, g, { over: veins(H, both((s) => [[[0.62 * s, 0.7, 0.45], [0.55 * s, 1.1, 0.5], [0.24 * s, 1.5, 0.45]], [[0.58 * s, 1.0, 0.5], [0.8 * s, 1.24, 0.1]], [[0.4 * s, 1.36, 0.5], [0.46 * s, 1.62, 0.1]], [[0.6 * s, -0.02, 0.4], [0.76 * s, 0.24, 0.2], [0.86 * s, 0.6, 0.1]]])) });
    // 口：針のような歯
    const U = [[-0.36, -0.36, 0.44], [-0.2, -0.32, 0.68], [0, -0.3, 0.78], [0.2, -0.32, 0.68], [0.36, -0.36, 0.44]], L = [[0.36, -0.02, 0.24], [0.2, -0.08, 0.56], [0, -0.1, 0.72], [-0.2, -0.08, 0.56], [-0.36, -0.02, 0.24]], u = H.u(0, 0, 0.6);
    S.layer((x) => {
      const a = H.p(0, -0.3, 0.7), b = J.p(0, -0.1, 0.7); path(x, [...H.l(U), ...J.l(L)]); const g2 = x.createLinearGradient(0, a[1], 0, b[1]); g2.addColorStop(0, '#0a0110'); g2.addColorStop(1, out ? '#c0204a' : '#5a1038'); x.fillStyle = g2; x.fill();
      const th = (P, a2, d, l) => horn(x, P.l([a2, [a2[0], a2[1] + d * l * 0.6, a2[2] + 0.02], [a2[0] * 0.96, a2[1] + d * l, a2[2]]]), u * 0.036, BONE, { lw: 1.8, lum: 0.2, pow: 0.9 });
      for (let i = -4; i <= 4; i++) { const v = i * 0.075, z = 0.75 - Math.abs(i) * 0.055; th(J, [v, -0.1 + Math.abs(i) * 0.012, z - 0.05], 1, jaw > 12 ? 0.17 + (i & 1) * 0.05 : 0.07); th(H, [v, -0.31 - Math.abs(i) * 0.01, z], -1, jaw > 12 ? 0.19 + (i & 1) * 0.07 : 0.08); }
      ink(x, H.l(U), u * 0.06, '#1a0418', 0.6, 0.6); ink(x, J.l(L), u * 0.05, '#1a0418', 0.6, 0.6);
    }, { ol: 0, sh: 0 });
    // 目
    eyes(S, H, both((s) => [{ p: [0.36 * s, 0.24, 0.66], r: 0.25, look: [-0.25, 0.2], cols: EY, open: 1, frown: out ? 0.3 : 0.12, roll: s * (out ? -22 : -14), iris: 0.8, slit: out ? 1 : 0, pupil: 0.24 }]), (x, q) => paint(x, q, FL, { gain: 0.72, rim: RIM }), { glow: 0.7, lid: 1.12, ol: 2.6, dim: 0.5 });
    const g3 = H.p(0, 0.98, 0.88), gu = H.u(0, 1, 0.8); S.layer((x) => gem(x, g3[0], g3[1], gu * 0.1, gu * 0.15, out ? '#ff2a7a' : '#2affd8', { set: '#fff0c0' }), { ol: 0, sh: 0.7 });
  };
  // ---- フラスコの奥の面
  const rimPts = (k) => Array.from({ length: 48 }, (_, i) => G(i / 48 * TAU, k)), lipY = (t) => 0.02 + 0.1 * Math.sin(t * 9) + (r() - 0.5) * 0.16;
  // 割れたあとの縁：左から右へギザギザ
  const jag = Array.from({ length: 13 }, (_, i) => { const t = i / 12, X = lerp(-1, 1, t); return [c[0] + X * Q * 0.985, c[1] + lipY(t) * Q - (i % 2 ? Q * 0.2 : 0)]; });
  const bowl = (k = 1) => { const a0 = Math.asin((jag[12][1] - c[1]) / Q), a1 = Math.PI - Math.asin((jag[0][1] - c[1]) / Q); return [...jag.map((p) => [...p, 1]), ...Array.from({ length: 24 }, (_, i) => G(lerp(a0, a1, i / 23), k))]; };
  const shape = (x, k) => { if (out) path(x, bowl(k)); else path(x, rimPts(k)); };
  glow(x0, c[0], c[1], Q * 1.7, EG, out ? 0.4 : 0.34);
  // 台座の金の輪
  { const b = up(-1.0), m = shade(solid(maskOf((x) => { x.save(); x.translate(b[0], b[1]); x.rotate(tilt); x.beginPath(); x.ellipse(0, 6, Q * 0.46, Q * 0.11, 0, 0, TAU); x.fill(); x.restore(); }), 16)); S.layer((x) => paint(x, m, GOLD, { gain: 0.95 }), { ol: 4 }); }
  S.layer((x) => { shape(x, 1); const g = x.createRadialGradient(c[0] - Q * 0.2, c[1] - Q * 0.1, Q * 0.1, c[0], c[1], Q); g.addColorStop(0, '#0e4a56'); g.addColorStop(0.6, '#062430'); g.addColorStop(1, '#020a14'); x.fillStyle = g; x.fill(); }, { ol: 5 });
  // 首と栓（割れた後は、かけらになって飛ぶ）
  if (!out) {
    const m = shade(solid(maskOf((x) => { path(x, [[...up(0.9, -0.34), 1], up(1.12, -0.23), [...up(1.5, -0.22), 1], [...up(1.5, 0.22), 1], up(1.12, 0.23), [...up(0.9, 0.34), 1]]); x.fill(); }), 22)); S.layer((x) => paint(x, m, ['#021018', '#0a3a48', '#2a8a98', '#a0f0f0', '#ffffff'], { gain: 0.8 }), { ol: 4.5 });
    const col = (a, b, w, cols, g) => { const q = shade(solid(maskOf((x) => { path(x, [[...up(a, -w), 1], [...up(b, -w), 1], [...up(b, w), 1], [...up(a, w), 1]]); x.fill(); }), 16)); S.layer((x) => paint(x, q, cols, { gain: g, tex: (X, Y) => (fbm(X * 0.1, Y * 0.1) - 0.5) * 0.3 }), { ol: 4 }); };
    col(1.6, 1.82, 0.19, ['#1a0a04', '#5a3014', '#a86a34', '#e8b878', '#fff0d0'], 1); col(1.44, 1.6, 0.28, GOLD, 1); const g = up(1.52); S.layer((x) => gem(x, g[0], g[1], 15, 20, '#2affd8', { set: '#fff6c0', a: tilt }), { ol: 0, sh: 0.6 });
    S.layer((x) => { ink(x, [up(0.98, -0.2), up(1.15, -0.13), up(1.4, -0.12)], 9, 'rgba(255,255,255,.85)', 0.6, 0.3); }, { ol: 0, sh: 0 });
  }
  // ---- 小人
  const body = (T, P, g) => skin(form(R, [T, ...P], { k: 13, th: 12, bumps: [0, 1, 2, 3].flatMap((i) => both((s) => seam([V.add(T[1], [0.1 * s, 0.35 - i * 0.24, T[1][3] * 0.95]), V.add(T[1], [0.42 * s, 0.4 - i * 0.24, T[1][3] * 0.75]), V.add(T[1], [0.68 * s, 0.55 - i * 0.24, 0.1])], 0.05, 0.13))) }), g);
  if (!out) {
    arm([[0.7, 3.0, -0.2, 0.32], [1.75, 2.0, 0.1, 0.22], [1.7, 2.7, 0.9, 0.16]], [1.7, 2.82, 1.0], [2, 72, 4], 0.86, -1, 0.72);
    body([[0.1, 1.2, -0.7, 0.62], [0.05, 2.3, -0.3, 0.7], [0, 3.0, 0.1, 0.4]], both((s) => [[[0.6 * s, 2.95, -0.1, 0.34]]]), 0.78);
    for (const s of [1, -1]) { const m = form(R, [[[0.4 * s, 1.0, -0.6, 0.42], [1.25 * s, 1.5, 0.7, 0.3], [0.95 * s, 0.4, 0.9, 0.18], [0.7 * s, 0.1, 1.5, 0.15]]], { k: 8 }); skin(m, 0.8); }
    if (!f) arm([[-0.75, 2.6, 0.1, 0.3], [-1.5, 1.15, 0.9, 0.22], [-1.0, 1.0, 1.9, 0.16]], [-1.0, 1.1, 2.05], [4, 74, 12], 0.92, 1, 1);
    skull(R.sub([-0.05, 3.55, 0.9], -4, -8, -6, 1.28), f ? 26 : 5, 0.98);
  } else {
    body([[0.15, 1.6, -0.2, 0.7], [0.05, 3.2, 0, 0.85], [0, 4.2, 0.35, 0.48]], both((s) => [[[0.75 * s, 4.0, 0.1, 0.42]]]), 0.95);
    tentacle(S, R.t([[0.1, 2.2, 0.75, 0.2], [0.7, 1.9, 1.4, 0.19], [1.2, 2.5, 1.5, 0.17], [1.7, 2.3, 1.3, 0.15], [1.9, 1.4, 1.1, 0.12]]), VN, { suck: 0, rim: RIM, gain: 0.95 });
  }
  // ---- 手前の液：透ける青緑。水面と泡
  const wl = out ? 0.42 : 0.34, surf = Array.from({ length: 21 }, (_, i) => { const X = lerp(-1, 1, i / 20) * Math.sqrt(1 - wl * wl); return [c[0] + X * Q, c[1] + wl * Q + Math.sin(i * 0.9) * Q * (out ? 0.05 : 0.022)]; }), a0 = Math.asin(wl), liq = [...surf, ...Array.from({ length: 24 }, (_, i) => G(lerp(a0, Math.PI - a0, i / 23), 0.985))];
  S.layer((x) => {
    x.beginPath(); liq.forEach((p) => x.lineTo(...p)); x.closePath(); const g = x.createLinearGradient(0, c[1] + wl * Q, 0, c[1] + Q); g.addColorStop(0, 'rgba(60,255,220,.34)'); g.addColorStop(0.5, 'rgba(10,150,150,.55)'); g.addColorStop(1, 'rgba(2,50,70,.86)'); x.fillStyle = g; x.fill();
    ink(x, surf, 9, 'rgba(200,255,245,.95)', 0.8, 0.8); ink(x, surf.map((p) => [p[0], p[1] + 13]), 5, 'rgba(120,255,230,.5)', 0.6, 0.6);
    for (let i = 0; i < 34; i++) { const a = r() * Math.PI, k = Math.sqrt(r()) * 0.9, p = G(a, k), q = 3 + r() * r() * 17; if (p[1] < c[1] + wl * Q + q * 1.5) continue; x.beginPath(); x.arc(p[0], p[1], q, 0, TAU); x.fillStyle = 'rgba(160,255,240,.16)'; x.fill(); x.lineWidth = 1.8; x.strokeStyle = 'rgba(210,255,248,.8)'; x.stroke(); x.beginPath(); x.arc(p[0] - q * 0.32, p[1] - q * 0.34, q * 0.24, 0, TAU); x.fillStyle = '#fff'; x.fill(); }
  }, { ol: 0, sh: 0 });
  // ---- ガラスの手前の面：縁の濃さと映り込み
  S.layer((x) => {
    x.save(); shape(x, 1); x.clip();
    const g = x.createRadialGradient(c[0], c[1], Q * 0.7, c[0], c[1], Q); g.addColorStop(0, 'rgba(120,255,240,0)'); g.addColorStop(0.7, 'rgba(120,240,240,.22)'); g.addColorStop(0.93, 'rgba(180,255,250,.62)'); g.addColorStop(1, 'rgba(10,60,80,.9)'); x.fillStyle = g; x.fillRect(0, 0, 1000, 1000);
    const arc = (b0, b1, k, w, col) => ink(x, Array.from({ length: 14 }, (_, i) => G(lerp(b0, b1, i / 13) * D2R, k)), w, col, 0.1, 0.1);
    if (!out) { arc(186, 250, 0.86, Q * 0.13, 'rgba(255,255,255,.62)'); arc(258, 274, 0.87, Q * 0.09, 'rgba(255,255,255,.5)'); path(x, [[...G(-1.02, 0.62), 1], [...G(-0.74, 0.7), 1], [...G(-0.62, 0.52), 1], [...G(-0.98, 0.44), 1]]); x.fillStyle = 'rgba(220,255,255,.2)'; x.fill(); }
    arc(20, 78, 0.9, Q * 0.07, 'rgba(210,255,250,.6)'); arc(100, 168, 0.92, Q * 0.05, 'rgba(160,255,240,.42)');
    x.restore();
    if (out) { x.lineJoin = 'round'; x.beginPath(); jag.forEach((p) => x.lineTo(...p)); x.lineWidth = 9; x.strokeStyle = '#04202c'; x.stroke(); x.lineWidth = 5; x.strokeStyle = '#e8fffc'; x.stroke(); }
  }, { ol: 0, sh: 0 });
  // 割れたふちを両手でつかんで、身を乗り出す（腕と頭はガラスの手前に出るので、ガラスより後に描く）
  if (out) {
    arm([[-0.8, 3.95, 0.3, 0.42], [-2.2, 4.0, 0.9, 0.29], [-2.05, 3.55, 1.75, 0.2]], [-2.02, 3.5, 1.92], [-14, -58, 6], 1.12, 1, 0.92, { curl: 26, claw: 0.42, spread: 17 });
    arm([[0.85, 4.0, 0.2, 0.42], [2.5, 4.25, 0.7, 0.29], [2.62, 3.6, 1.7, 0.2]], [2.64, 3.55, 1.88], [16, -58, -6], 1.16, -1, 1.04, { curl: 26, claw: 0.42, spread: 17 });
    skull(R.sub([-0.15, 4.95, 1.7], -4, -2, -10, 1.3), 40, 1);
  }
  // ---- ひびと、突き抜けた腕
  const crack = (o, n, len, sd, dir = 0) => { const q = rng(sd); S.layer((x) => { for (let i = 0; i < n; i++) { let a = dir + i / n * TAU + q() * 0.4, p = o.slice(); const P = [p.slice()], m = 3 + q() * 3 | 0; for (let j = 0; j < m; j++) { a += (q() - 0.5) * 1.3; const l = len * (0.18 + q() * 0.2); p = [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l]; if (Math.hypot(p[0] - c[0], p[1] - c[1]) > Q * 0.97) break; P.push(p.slice()); if (q() < 0.4) { const b = a + (q() < 0.5 ? 0.9 : -0.9); ink(x, [p, [p[0] + Math.cos(b) * l * 0.8, p[1] + Math.sin(b) * l * 0.8]], 4, '#f0fffc', 1, 0); } } x.lineJoin = 'miter'; x.beginPath(); P.forEach((e) => x.lineTo(...e)); x.lineWidth = 7; x.strokeStyle = 'rgba(2,20,30,.8)'; x.stroke(); x.lineWidth = 3.4; x.strokeStyle = '#f4fffd'; x.stroke(); } }, { ol: 0, sh: 0 }); };
  const shard = (x, px, py, q, a) => { const P = [[-0.5, 0.5], [0.05, -0.9], [0.55, 0.25], [0.1, 0.7]].map(([u, v]) => [px + (u * Math.cos(a) - v * Math.sin(a)) * q, py + (u * Math.sin(a) + v * Math.cos(a)) * q]), f2 = (l, col) => { x.beginPath(); l.forEach((p) => x.lineTo(...p)); x.closePath(); x.fillStyle = col; x.fill(); }; f2(P, '#3a98a8'); f2([P[0], P[1], P[3]], '#c8fffa'); f2([P[1], P[2], [(P[1][0] + P[3][0]) / 2, (P[1][1] + P[3][1]) / 2]], '#0e4a5c'); x.beginPath(); P.forEach((p) => x.lineTo(...p)); x.closePath(); x.lineWidth = 2.4; x.strokeStyle = '#f0fffc'; x.stroke(); };
  if (f === 1) {
    const o = R.p(-1.3, 1.9, 2.5), u = Q * 0.3; crack(G(-0.5, 0.66), 8, Q * 0.4, 5); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + 0.3; crack([o[0] + Math.cos(a) * u * 0.9, o[1] + Math.sin(a) * u * 0.9], 1, Q * 0.5, 40 + i, a); }
    S.layer((x) => { x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, k = u * (i % 2 ? 0.72 : 1.12) * (0.85 + r() * 0.3); x.lineTo(o[0] + Math.cos(a) * k, o[1] + Math.sin(a) * k); } x.closePath(); x.fillStyle = '#021018'; x.fill(); x.lineWidth = 5; x.strokeStyle = '#e8fffc'; x.stroke(); }, { ol: 3, sh: 0 });
    glow(x0, o[0], o[1], u * 2.2, EG, 0.5);
    arm([[-1.1, 1.95, 2.1, 0.24], [-1.4, 1.9, 2.8, 0.22], [-1.5, 2.05, 3.4, 0.18]], [-1.52, 2.1, 3.5], [10, 22, 8], 1.12, 1, 1.05, { curl: 20, claw: 0.46, spread: 20 });
    S.layer((x) => { for (const [a, b, q, t] of [[-1.5, 0.8, 34, 0.5], [-1.7, -0.5, 26, 1.8], [-0.7, 1.25, 28, 2.9], [-1.25, -1.3, 20, 0.2], [-2.0, 0.2, 18, 4]]) shard(x, o[0] + a * u * 0.8 + 20, o[1] + b * u * 1.1, q, t); }, { ol: 3 });
  }
  if (out) S.layer((x) => { for (const [a, k, q, t] of [[-2.9, 1.16, 50, 0.4], [-2.45, 1.32, 38, 1.9], [-2.05, 1.36, 30, 3.1], [-0.28, 1.2, 52, 5.2], [0.12, 1.24, 34, 0.9], [-1.2, 1.5, 32, 2.2], [2.95, 1.18, 28, 2.6], [-0.62, 0.98, 30, 4.4], [0.5, 1.2, 24, 1.1]]) shard(x, ...G(a, k), q, t); }, { ol: 3.4 });
  return S.finish({ fit: false, edge: out ? '#ff9ac8' : '#9affee', edgeA: 0.7, glow: [[500, 520, 480, out ? '#d01a6a' : '#0aa890', 0.36]] });
}
