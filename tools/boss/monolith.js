// ニャルラトホテプ：黒い石板。裂け目から燃える三裂の目が開き、裏から無数の手足が這い出す
import { D2R, Scene, paint, horn, BONE, gem, glow, ink, path, css, tone, mix, clamp, lerp, rng, fbm, noise, solid, shade, maskOf, tentacle } from './kit.js';
import { Rig, V, form, seam, hand, handClaws } from './rig.js';
import { slimy } from './parts.js';

const ST = ['#010106', '#0c0a1c', '#28243e', '#5c5678', '#b4b0d0'], FL = ['#020106', '#1a0c28', '#4a2858', '#a0688c', '#f0c8d0'], UN = ['#1a0206', '#7a1420', '#dc4a2a', '#ffb060', '#fff4c8'], RIM = '#ff7a4a';
export function monolith() {
  const S = new Scene(), r = rng(9), R = new Rig({ yaw: -30, pitch: 10, k: 82, c: [500, 520], at: [0, 0, 0], eye: 14 }), B = R.sub([0, 0.35, 0], 0, 3, 9);
  const X = 1.85, Y = 2.75, Z = 0.55;
  const T = (Q, p, s, g, o = {}) => tentacle(S, Q.t(p), FL, { suck: s, under: ['#1c0408', '#8a2a24', '#f07a4a', '#fff0c0'], rim: RIM, gain: g, ...o });
  // ---- 裏から這い出す触手
  T(B, [[0.6, 2.2, -0.6, 0.5], [1.4, 3.6, -0.9, 0.42], [2.7, 4.0, -0.7, 0.33], [3.6, 3.2, -0.2, 0.24], [3.3, 2.4, 0.3, 0.15], [2.8, 2.6, 0.5, 0.06]], 1, 0.8);
  T(B, [[-0.6, 2.2, -0.6, 0.5], [-1.4, 3.5, -0.9, 0.42], [-2.6, 4.1, -0.5, 0.32], [-3.5, 3.7, 0.1, 0.23], [-3.7, 2.9, 0.5, 0.15], [-3.2, 2.6, 0.7, 0.06]], -1, 0.65);
  T(B, [[0, 2.4, -0.6, 0.5], [0.1, 3.7, -1.0, 0.38], [-0.5, 4.6, -0.9, 0.27], [0.1, 5.2, -0.6, 0.17], [0.7, 4.9, -0.4, 0.07]], 1, 0.72);
  T(B, [[1.2, 0.8, -0.6, 0.48], [2.6, 1.2, -1.0, 0.4], [3.8, 0.5, -0.9, 0.31], [4.3, -0.8, -0.5, 0.22], [3.8, -1.6, -0.2, 0.13], [3.3, -1.3, 0.0, 0.05]], 1, 0.75);
  T(B, [[-1.2, 0.4, -0.6, 0.46], [-2.7, 0.9, -0.8, 0.38], [-3.8, 0.2, -0.4, 0.28], [-4.0, -1.0, 0.1, 0.19], [-3.4, -1.5, 0.4, 0.11], [-3.0, -1.1, 0.5, 0.04]], -1, 0.62);
  // ---- 地を這う脚：関節のある長い指のよう
  const leg = (b, g) => { const f = form(R, [b], { k: 8, bumps: b.slice(1, 3).map((q) => [q.slice(0, 3), q.slice(0, 3).map((v, i) => v + (i ? 0 : 0.01)), q[3] * 1.1, 0.12]) }); slimy(S, f, FL, { rim: RIM, gain: g, wet: 200, wart: 2.4 }); const a = b[b.length - 1], c = b[b.length - 2], d = V.norm(V.sub(a, c)); S.layer((x) => horn(x, R.l([V.add(a.slice(0, 3), d, -0.05), V.add(V.add(a.slice(0, 3), d, 0.4), [0, 0.04, 0.05]), V.add(a.slice(0, 3), d, 0.95)]), a[3] * R.u(...a) * 0.95, BONE, { lw: 3.4, lum: (g - 1) * 0.4 + 0.1 }), { ol: 3.4 }); };
  leg([[-0.8, -1.9, -0.7, 0.5], [-2.0, -0.9, -1.3, 0.36], [-3.0, -2.2, -0.9, 0.26], [-3.3, -3.0, -0.6, 0.18]], 0.6);
  leg([[0.9, -1.9, -0.8, 0.5], [2.3, -0.7, -1.6, 0.36], [3.5, -2.0, -1.4, 0.26], [3.9, -2.9, -1.2, 0.18]], 0.7);
  leg([[-0.8, -2.2, -0.2, 0.55], [-2.2, -1.5, 0.7, 0.4], [-2.8, -2.7, 1.7, 0.29], [-2.9, -3.4, 2.0, 0.2]], 0.85);
  leg([[0.9, -2.2, -0.2, 0.56], [2.6, -1.4, 0.2, 0.42], [3.3, -2.8, 0.8, 0.3], [3.45, -3.5, 1.0, 0.2]], 0.95);
  // ---- 石板：前・横・上の面。欠けた角
  const jag = (a, b, n, k) => Array.from({ length: n }, (_, i) => { const t = i / n, p = a.map((v, j) => lerp(v, b[j], t)); return i ? p.map((v, j) => v + (j < 2 ? (r() - 0.5) * k : 0)) : p; });
  const FR = [...jag([-X, -Y, Z], [-X, Y - 0.5, Z], 9, 0.05), ...jag([-X, Y - 0.5, Z], [-X + 0.35, Y, Z], 3, 0.14), ...jag([-X + 0.35, Y, Z], [X, Y, Z], 7, 0.05), ...jag([X, Y, Z], [X, -Y + 0.6, Z], 9, 0.05), ...jag([X, -Y + 0.6, Z], [X - 0.5, -Y, Z], 3, 0.16), ...jag([X - 0.5, -Y, Z], [-X, -Y, Z], 7, 0.05)];
  const side = [[X, Y, Z], [X, Y, -Z], [X, -Y + 0.3, -Z], [X, -Y + 0.6, Z]], top = [[-X + 0.35, Y, Z], [-X + 0.35, Y, -Z], [X, Y, -Z], [X, Y, Z]];
  const slab = (pts, g, tex) => { const P = B.l(pts).map((p) => [...p, 1]), m = maskOf((x) => { path(x, P); x.fill(); }), f = shade(solid(m, 7, tex || []), { soft: 1.6, ao: 30 }); return S.layer((x) => { paint(x, f, ST, { gain: g, rim: RIM, rimA: 0.3, tex: (a, b) => (fbm(a * 0.02, b * 0.02) - 0.5) * 0.3 + (fbm(a * 0.12, b * 0.12) - 0.5) * 0.24 + (noise(a * 0.5, b * 0.5) - 0.5) * 0.08 }); }, { ol: 4 }); };
  slab(side, 0.55); slab(top, 1.25);
  const nick = Array.from({ length: 26 }, () => { const p = B.p((r() * 2 - 1) * X * 0.95, (r() * 2 - 1) * Y * 0.95, Z), a = r() * 6, l = 8 + r() * 26; return [p[0], p[1], p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l, 3 + r() * 7, -2 - r() * 6]; });
  slab(FR, 0.92, nick);
  // 刻まれた文字：下から火がともる
  S.layer((x) => {
    const G = [[[0, 1], [0, -1], [1, -1]], [[-1, 1], [0, -1], [1, 1]], [[-1, -1], [1, -1], [0, 1]], [[0, -1], [0, 1]], [[-1, 0], [1, 0], [1, 1]], [[-1, 1], [1, 1], [-1, -1], [1, -1]], [[-1, -1], [-1, 1], [1, 0], [-1, -1]], [[0, 1], [0, -1], [-1, 0], [1, 0]]];
    for (const [y, n, x0] of [[2.4, 6, 0.0], [2.06, 5, 0.2], [-1.5, 10, -1.55], [-1.85, 9, -1.55], [-2.2, 10, -1.55], [-2.52, 6, -1.55]]) for (let i = 0; i < n; i++) { const g = G[(i * 5 + n * 3 + (y * 7 | 0) + 40) % G.length], c = x0 + i * 0.33, P = B.l(g.map(([a, b]) => [c + a * 0.09, y + b * 0.12, Z])), lit = clamp(1.05 - Math.abs(y) * 0.1 - r() * 0.35); const go = (col, w, o) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); P.forEach((p) => x.lineTo(p[0] + o, p[1] + o)); x.stroke(); }; go('rgba(0,0,0,.9)', 8, 0.5); go(css('#ff4a1a', lit), 4.6, 0); go(css('#ffd890', lit), 1.8, 0); }
  }, { ol: 0, sh: 0 });
  // ---- 裂け目と、三裂の目
  const C = [-0.02, 0.38, Z], cp = B.p(...C), u = B.u(...C), on = (a, k, z = 0) => { const c = Math.cos(a), s = Math.sin(a); return [C[0] + c * k, C[1] + s * k, Z + z]; };
  glow(S.x, cp[0], cp[1], u * 2.6, '#ff4a14', 0.55);
  S.layer((x) => {
    // 亀裂
    for (let i = 0; i < 15; i++) { let a = i / 15 * 6.283 + r() * 0.3, k = 0.9, p = on(a, k); const P = [p], l = 1.3 + r() * 1.5; while (k < l) { k += 0.24; a += (r() - 0.5) * 0.34; p = on(a, k); p[0] = clamp(p[0], -X, X); p[1] = clamp(p[1], -Y, Y); P.push(p); } const q = B.l(P); ink(x, q, u * 0.13, '#020004', 1, 0); ink(x, q, u * 0.055, '#ff5a1a', 1, 0); ink(x, q, u * 0.022, '#ffe0a0', 1, 0); }
    const hole = (k) => B.l(Array.from({ length: 26 }, (_, i) => { const a = i / 26 * 6.283; return on(a, k * (1.0 + 0.1 * ((i * 7) % 5 - 2) * 0.5) * (0.92 + 0.14 * Math.cos(3 * (a - 1.5708)))); }));
    const H1 = hole(1.24); path(x, H1.map((p) => [...p, 1])); x.fillStyle = '#ff6a24'; x.fill(); path(x, hole(1.17).map((p) => [...p, 1])); x.fillStyle = '#08010a'; x.fill();
  }, { ol: 0, sh: 0 });
  // 三つの葉：それぞれが縦に割れた目
  for (let i = 0; i < 3; i++) {
    const a = Math.PI / 2 + i / 3 * 6.283, c = Math.cos(a), s = Math.sin(a), P = (t, v, z = 0.1) => [C[0] + c * t - s * v, C[1] + s * t + c * v, Z + z], leaf = (k, z) => B.l([[...P(0.02, 0, z), 1], P(0.3, 0.27 * k, z), P(0.62, 0.38 * k, z), P(0.92, 0.22 * k, z), [...P(1.16 - (1 - k) * 0.3, 0, z), 1], P(0.92, -0.22 * k, z), P(0.62, -0.38 * k, z), P(0.3, -0.27 * k, z)]);
    // まぶた（肉の縁）
    const rim = form(B, [[...[[0.06, 0], [0.32, 0.3], [0.64, 0.41], [0.96, 0.24], [1.2, 0]].map(([t, v]) => [...P(t, v, 0.06), 0.085])], [...[[0.06, 0], [0.32, -0.3], [0.64, -0.41], [0.96, -0.24], [1.2, 0]].map(([t, v]) => [...P(t, v, 0.06), 0.085])]], { k: 5 });
    S.layer((x) => { path(x, leaf(1, 0.06)); x.fillStyle = '#140208'; x.fill(); x.save(); x.clip(); const m = B.p(...P(0.6, 0, 0.1)), g = x.createRadialGradient(m[0], m[1], 0, m[0], m[1], u * 0.62); [[0, '#fffbe0'], [0.18, '#ffd84a'], [0.45, '#ff7a1a'], [0.75, '#c01a0a'], [1, '#2a0208']].forEach(([t, v]) => g.addColorStop(t, v)); x.fillStyle = g; x.fillRect(0, 0, 1000, 1000);
      for (let k = 0; k < 34; k++) { const b = k / 34 * 6.283, q = (d) => { const e = P(0.6 + Math.cos(b) * d * 1.3, Math.sin(b) * d, 0.1); return B.p(...e).slice(0, 2); }; ink(x, [q(0.12), q(0.24), q(0.34 + 0.08 * r())], 2.6, css(k % 2 ? '#fff0a0' : '#7a0a08', 0.6), 1, 0); }
      path(x, B.l([[...P(0.24, 0), 1], P(0.6, 0.075), [...P(0.98, 0), 1], P(0.6, -0.075)])); x.fillStyle = '#0a0004'; x.fill(); x.restore(); }, { ol: 3 });
    S.layer((x) => paint(x, rim, UN, { rim: '#ffd0a0', tex: (a2, b) => (fbm(a2 * 0.08, b * 0.08) - 0.5) * 0.3, gain: 0.85 }), { ol: 3, sh: 0.6, shB: 6 });
  }
  S.layer((x) => { const p = B.p(C[0], C[1], Z + 0.16); gem(x, p[0], p[1], u * 0.15, u * 0.17, '#ffd23a', { set: '#fff0b0' }); }, { ol: 3.4, sh: 0.7 }); glow(S.x, cp[0], cp[1], u * 1.7, '#ff7a1a', 0.4);
  // ---- 縁をつかむ手：裏にいるものが、石板を越えて出てこようとしている
  const grip = (at, rot, k, side2, g) => { const H = B.sub(at, ...rot, k), h = hand(H, { spread: 13, curl: 40, side: side2, len: 1.35, thin: 0.78 }); slimy(S, form(H, h.bones, { k: 6, th: 8, bumps: h.T.flatMap((t) => t.slice(1, 3).map((q) => [q.slice(0, 3), q.slice(0, 3).map((v, i) => v + (i ? 0 : 0.01)), 0.15, 0.14])) }), FL, { rim: RIM, gain: g, wet: 260 }); handClaws(S, H, h, { len: 0.55, w: 0.1 }); };
  grip([-1.0, Y + 0.2, 0.2], [4, -46, 0], 0.95, 1, 0.95);
  grip([X + 0.2, -0.95, 0.1], [-52, -4, 84], 0.92, -1, 1.05);
  // 目から垂れる触手、手前へ
  T(B, [[0.3, -0.35, 0.7, 0.24], [0.6, -1.2, 1.2, 0.22], [0.3, -2.1, 1.7, 0.19], [0.7, -2.8, 2.2, 0.15], [1.3, -2.8, 2.5, 0.1], [1.4, -2.4, 2.6, 0.04]], 1, 1.02);
  T(B, [[-0.35, -0.3, 0.7, 0.24], [-0.8, -1.0, 1.3, 0.22], [-1.0, -1.9, 1.9, 0.18], [-1.7, -2.4, 2.4, 0.14], [-2.3, -2.0, 2.6, 0.09], [-2.2, -1.6, 2.6, 0.04]], -1, 0.95);
  // ---- 飛び散る欠片
  S.layer((x) => { for (const [px, py, pz, k] of [[-2.3, 2.6, 0.9, 0.3], [2.3, 2.9, 0.4, 0.24], [-2.7, 1.2, 1.2, 0.2], [2.5, 1.9, 0.9, 0.18], [-1.2, 3.6, 0.6, 0.2], [1.5, 3.6, 0.6, 0.15]]) { const c = B.p(px, py, pz), q = k * u, a0 = r() * 6, P = Array.from({ length: 6 }, (_, i) => { const a = a0 + i / 6 * 6.283, d = q * (0.7 + r() * 0.5); return [c[0] + Math.cos(a) * d, c[1] + Math.sin(a) * d]; }); x.beginPath(); P.forEach((p) => x.lineTo(...p)); x.closePath(); x.fillStyle = css(ST[2]); x.fill(); for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(c[0] - q * 0.1, c[1] - q * 0.1); x.lineTo(...P[i]); x.lineTo(...P[(i + 1) % 6]); x.closePath(); const m = Math.atan2(P[i][1] - c[1], P[i][0] - c[0]); x.fillStyle = css(tone(ST, clamp(0.42 - 0.36 * Math.cos(m - 0.8)))); x.fill(); } } }, { ol: 3.4 });
  return S.finish({ edge: '#ff9a6a', edgeA: 0.65, glow: [[500, 480, 490, '#c03a14', 0.34]] });
}
