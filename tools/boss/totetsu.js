// 饕餮：首だけの貪欲の怪物。青銅の獣の頭が、煙の尾を引いて大口で食らいつく
import { D2R, Scene, paint, horn, BONE, GOLD, gem, glow, ink, lock, path, css, tone, mix, clamp, lerp, rng, fbm, noise, shade, tubes, hair } from './kit.js';
import { Rig, V, form, ridge, seam, limb, cuff } from './rig.js';

const BZ = ['#010b0b', '#08302e', '#1f6a5c', '#6cc0a0', '#e6ffd8'], OLD = ['#0a0502', '#40240c', '#96602a', '#e0b068', '#fff0c8'], HN = ['#08080a', '#2c2a26', '#76705c', '#cfc8a4', '#fffbe4'], SMOKE = ['#010809', '#06262a', '#125448', '#36a084', '#a8ffe0'], RIM = '#8affd8';
export function totetsu(f = 0) {
  const S = new Scene(), r = rng(4), R = new Rig({ yaw: -30, pitch: 9, k: 98, c: [470, 455], at: [0, 0, 0], eye: 11 }), H = R.sub([0, 0, 0], 4, f ? 10 : 4, -8, 1.42), u = H.u(0, 0, 0.6), px = (v) => v * u / 172, mir = (l, s) => l.map((q) => [q[0] * s, ...q.slice(1)]), both = (g) => [-1, 1].flatMap(g);
  const jaw = f ? 56 : 42, J = H.sub([0, -0.2, 0.0], 0, -jaw);
  const bronze = (x, m, g = 1) => paint(x, m, (X, Y) => (fbm(X * 0.026 + 5, Y * 0.026) > 0.63 ? OLD : BZ), { gain: g, rim: RIM, rimA: 0.6, tex: (X, Y) => (fbm(X * 0.06, Y * 0.06) - 0.5) * 0.3 + (noise(X * 0.35, Y * 0.35) - 0.5) * 0.1 });
  // 彫り込んだ雷文（四角い渦）。金の象嵌
  const fret = (x, Q, at, ux, uy, k, dir, w) => { const P = [[1, -1], [1, 1], [-1, 1], [-1, -0.62], [0.62, -0.62], [0.62, 0.62], [-0.62, 0.62], [-0.62, -0.24], [0.26, -0.24], [0.26, 0.26], [-0.2, 0.26]].map(([a, b]) => { const p = Q.p(...V.add(V.add(at, ux, a * k * dir), uy, b * k)); return [p[0], p[1]]; }); const go = (c, l, o) => { x.strokeStyle = c; x.lineWidth = l; x.lineJoin = x.lineCap = 'round'; x.beginPath(); P.forEach((p) => x.lineTo(p[0] + o, p[1] + o)); x.stroke(); }; go('rgba(0,8,8,.85)', px(w * 1.7), 1); go(css(GOLD[2]), px(w), 0); go(css(GOLD[4], 0.8), px(w * 0.35), -0.6); };
  // ---- 煙の体：頭の後ろから右上へ、渦を巻いて消える
  const smoke = (x, at, v, l, w, lum, i, b, wave = 1.6) => { const d = R.d(at, v), q = R.u(...at); lock(x, d[0], d[1], d[2] * D2R + (r() - 0.5) * 0.25, l * q * (0.8 + r() * 0.4), w * q, b, SMOKE, { root: 1, lum: lum + (r() - 0.5) * 0.12, seed: i * 3 + 7, wave, lw: 2.8, line: '#010608' }); };
  for (const [z, n, l, w, lum, up] of [[-2.6, 13, 2.5, 1.0, 0.24, 0.62], [-1.9, 15, 2.3, 0.86, 0.32, 0.45], [-1.2, 17, 2.0, 0.74, 0.4, 0.28]]) S.layer((x) => { for (let i = 0; i < n; i++) { const a = lerp(-200, 40, (i * 5 % n) / (n - 1)) * D2R, c = Math.cos(a), s = -Math.sin(a), k = 1.2 + z * 0.1; smoke(x, [c * k - z * 0.42, s * k - z * 0.38, z], [c * 0.55 + 0.75, s * 0.7 + up, -0.8], l, w, lum + s * 0.08, i, (s > 0 ? 0.5 : -0.4) * (c > 0 ? 1 : -1)); } }, { ol: 3.2, sh: 0.6 });
  // ---- 腕：煙の中から出て、つかみかかる
  const arm = (bones, foot, g) => { limb(S, R, bones, foot, bronze, { gain: g, claw: { len: 0.5 }, bumps: ridge(bones.slice(0, 3).map((q) => [q[0] + 0.1, q[1] + 0.12, q[2]]), 0.12, 0.06) }); cuff(S, R, bones, 0.72, 0.9, GOLD, { gain: g, w: 1.3 }); };
  arm([[1.2, -0.6, -1.6, 0.52], [2.5, -0.8, -1.0, 0.42], [2.9, -1.7, 0.2, 0.32], [2.75, -2.15, 0.7, 0.27]], { at: [2.7, -2.25, 0.85], rot: [-22, -34, 0], k: 1.05, spread: 26, curl: 26, side: 1, len: 1.2 }, 0.85);
  arm([[-1.5, -0.9, -1.4, 0.54], [-2.9, -1.3, -0.6, 0.44], [-2.95, -2.1, 0.7, 0.34], [-2.85, -2.35, 1.15, 0.29]], { at: [-2.82, -2.42, 1.3], rot: [-6, -16, 6], k: 1.1, spread: 27, curl: 28, side: -1, len: 1.15 }, 0.95);
  // ---- 角：奥 → （顔） → 手前。根元は頭に埋め、巻いてから先を外へ張り出す
  const ram = (s, g) => { const P = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = (112 - t * 345) * D2R, q = lerp(0.62, 0.36, t); P.push([s * (0.62 + t * 0.95 + Math.max(0, t - 0.8) * 1.1), 0.52 + Math.sin(a) * q, -0.52 + Math.cos(a) * q * -0.95 + t * 0.35]); } S.layer((x) => horn(x, H.l(P), 0.235 * u, HN, { ribs: 19, pow: 0.8, lw: 4, lum: g, base: 1 }), { ol: 3, sh: 0.7 }); };
  ram(-1, -0.02);
  // ---- 首まわりの煙のたてがみ
  for (const [rad, z, n, l, w, lum] of [[0.98, -0.75, 27, 1.2, 0.46, 0.42], [0.95, -0.4, 25, 0.9, 0.38, 0.54]]) S.layer((x) => { for (let i = 0; i < n; i++) { const a = lerp(-255, 75, (i * 4 % n) / (n - 1)) * D2R, c = Math.cos(a), s = Math.sin(a), at = [c * rad, s * rad * 0.9 + 0.05, z], d = H.d(at, [c + 0.45, s + 0.25, -0.6]), q = H.u(...at); lock(x, d[0], d[1], d[2] * D2R, l * (0.75 + r() * 0.5) * q, w * q, (c > 0 ? 1 : -1) * (s > 0 ? 0.6 : -0.3), SMOKE, { root: 1, lum: lum + (r() - 0.5) * 0.12, seed: i + n, wave: 1.5, lw: 2.4, line: '#010608' }); } }, { ol: 3, sh: 0.6 });
  // ---- 耳
  for (const s of [-1, 1]) { const e = form(H, [mir([[0.72, 0.28, -0.3, 0.2], [1.06, 0.34, -0.42, 0.17], [1.42, 0.2, -0.6, 0.04]], s)], { k: 8 }); S.layer((x) => { bronze(x, e, s < 0 ? 0.75 : 1); path(x, H.l(mir([[0.8, 0.3, -0.12], [1.06, 0.42, -0.26], [1.34, 0.22, -0.5], [1.02, 0.22, -0.26]], s))); x.fillStyle = 'rgba(2,14,14,.85)'; x.fill(); }, { ol: 3.6 }); }
  // ---- 下あご
  { const m = form(J, [...both((s) => [mir([[0.66, 0.0, -0.1, 0.3], [0.52, -0.16, 0.45, 0.24], [0.28, -0.22, 0.92, 0.22], [0, -0.24, 1.06, 0.22]], s)]), [[0, -0.2, 0.3, 0.34], [0, -0.26, 0.9, 0.24]]], { k: 14, th: 14, bumps: [...ridge([[-0.3, -0.36, 1.08], [0, -0.4, 1.24], [0.3, -0.36, 1.08]], 0.07, 0.08), ...both((s) => ridge(mir([[0.66, -0.12, 0.3], [0.5, -0.24, 0.7], [0.36, -0.3, 1.0]], s), 0.05, -0.08))] });
    S.layer((x) => bronze(x, m, 0.9), { ol: 4 });
    // あごひげ
    S.layer((x) => { for (let i = 0; i < 13; i++) { const t = i / 12 * 2 - 1, at = [0.42 * t, -0.4, 1.0 - Math.abs(t) * 0.35], d = J.d(at, [t * 0.6, -1, -0.1]), q = J.u(...at); lock(x, d[0], d[1], d[2] * D2R, (0.62 - Math.abs(t) * 0.2) * q * (0.8 + r() * 0.4), 0.2 * q, -t * 0.7, GOLD, { root: 1, lum: 0.5 - t * 0.08, seed: i + 90, wave: 1.4, lw: 2.2 }); } }, { ol: 2.4, sh: 0.6, shB: 6 }); }
  // ---- 顔の上半分：重い眉、しわの寄った鼻づら
  const wr = both((s) => [ridge(mir([[0.1, 0.36, 1.04], [0.26, 0.38, 0.92], [0.36, 0.28, 0.84]], s), 0.045, -0.1), ridge(mir([[0.1, 0.24, 1.18], [0.28, 0.25, 1.04], [0.42, 0.14, 0.94]], s), 0.045, -0.1), ridge(mir([[0.24, 0.12, 1.26], [0.4, 0.1, 1.08], [0.54, 0.0, 0.92]], s), 0.045, -0.09)].flat());
  const face = form(H, [[[0, 0.38, -0.4, 0.84], [0, 0.42, 0.05, 0.64]], [[0, 0.34, 0.5, 0.32], [0, 0.16, 0.95, 0.27], [0, 0.06, 1.2, 0.22]], ...both((s) => [mir([[0.24, -0.06, 1.12, 0.235], [0.46, -0.14, 0.78, 0.24], [0.62, -0.14, 0.3, 0.27]], s), mir([[0.68, 0.02, 0.0, 0.38], [0.6, 0.0, 0.34, 0.3]], s), mir([[0.14, 0.4, 0.68, 0.17], [0.46, 0.56, 0.52, 0.2], [0.8, 0.52, 0.12, 0.16]], s), mir([[0.15, 0.12, 1.28, 0.13]], s)])],
    { k: 13, th: 13, shade: { ao: 34 }, bumps: [...both((s) => [[[0.36 * s, 0.24, 0.78], [0.54 * s, 0.26, 0.6], 0.16, -0.3], ...ridge(mir([[0.3, -0.1, 1.3], [0.42, 0.0, 1.06], [0.6, -0.06, 0.7]], s), 0.05, 0.05)]), ...wr] });
  S.layer((x) => { bronze(x, face); for (const s of [-1, 1]) { fret(x, H, [0.76 * s, 0.02, 0.36], [s * 0.4, 0, -0.9], [0, 1, 0], 0.13, 1, 7); fret(x, H, [0.27 * s, 0.86, 0.38], [s, 0, -0.2], [0, 0.8, -0.6], 0.12, 1, 6.5); fret(x, H, [0.6 * s, 0.86, 0.16], [s, -0.3, -0.4], [0, 0.8, -0.6], 0.1, 1, 6); } }, { ol: 4.2, sh: 0.8 });
  // ---- 口
  const U = [[-0.72, -0.36, 0.12], [-0.68, -0.38, 0.45], [-0.52, -0.34, 0.86], [-0.32, -0.27, 1.22], [-0.12, -0.2, 1.36], [0, -0.17, 1.38], [0.12, -0.2, 1.36], [0.32, -0.27, 1.22], [0.52, -0.34, 0.86], [0.68, -0.38, 0.45], [0.72, -0.36, 0.12]], L = [[0.68, 0.02, 0.14], [0.56, 0.02, 0.52], [0.34, 0.0, 0.96], [0, -0.02, 1.16], [-0.34, 0.0, 0.96], [-0.56, 0.02, 0.52], [-0.68, 0.02, 0.14]];
  const lipU = H.l(U), lipL = J.l(L), mc = [(H.p(0, -0.3, 0.7)[0] + J.p(0, 0, 0.7)[0]) / 2, (H.p(0, -0.3, 0.7)[1] + J.p(0, 0, 0.7)[1]) / 2];
  S.layer((x) => {
    path(x, [...lipU, ...lipL]); x.fillStyle = '#060206'; x.fill(); x.clip();
    const g = x.createRadialGradient(mc[0], mc[1], 0, mc[0], mc[1], px(f ? 170 : 130)), hot = f ? ['#fffbe0', '#ffb02a', '#a02a08'] : ['#ff9a3a', '#a02c10', '#3a0812']; g.addColorStop(0, hot[0]); g.addColorStop(0.2, hot[1]); g.addColorStop(0.55, hot[2]); g.addColorStop(1, 'rgba(8,2,8,0)'); x.fillStyle = g; x.fillRect(0, 0, 1000, 1000);
    for (let i = 0; i < 6; i++) ink(x, H.l([[-0.5, -0.36 - i * 0.02, 1.05 - i * 0.16], [0, -0.22 - i * 0.02, 1.22 - i * 0.17], [0.5, -0.36 - i * 0.02, 1.05 - i * 0.16]]), px(12), css('#c04a4a', 0.6 - i * 0.09), 0.4, 0.4);
    if (f) for (let j = 0; j < 5; j++) { const P = []; for (let i = 0; i <= 26; i++) { const t = i / 26, a = j * 1.2566 + t * 4.6, q = px(lerp(190, 6, t)); P.push([mc[0] + Math.cos(a) * q, mc[1] + Math.sin(a) * q * 0.8]); } ink(x, P, px(13), css('#ffe08a', 0.75), 0.1, 0.4); }
    if (!f) { const t = shade(tubes([J.t([[0, 0.02, 0.1, 0.22], [-0.04, 0.12, 0.55, 0.24], [-0.1, 0.1, 0.95, 0.2], [-0.16, 0.0, 1.2, 0.12]])]), { soft: 2 }); paint(x, t, ['#1c0410', '#8a1a34', '#e0506a', '#ffc0b8'], { rimA: 0 }); ink(x, J.l([[-0.01, 0.3, 0.3], [-0.06, 0.35, 0.62], [-0.11, 0.28, 1.0]]), px(9), 'rgba(70,0,24,.8)'); }
  }, { ol: 0, sh: 0 });
  S.layer((x) => { path(x, [...lipU, ...lipL]); x.lineJoin = 'round'; x.strokeStyle = '#120408'; x.lineWidth = px(13); x.stroke(); x.strokeStyle = css(BZ[1]); x.lineWidth = px(4); x.stroke(); }, { ol: 0, sh: 0 });
  S.layer((x) => {
    const T = (Q, a, h, w, up, out = 0.06) => horn(x, Q.l([[a[0], a[1] - up * 0.05, a[2]], [a[0] * (1 + out), a[1] + up * h * 0.55, a[2] + 0.04], [a[0], a[1] + up * h, a[2] - h * 0.14]]), w * Q.u(...a), BONE, { lw: 2.8, lum: 0.1, pow: 0.9 });
    const far = H.p(-0.5, 0, 0.5)[3] < H.p(0.5, 0, 0.5)[3] ? [-1, 1] : [1, -1];
    for (const s of far) { for (const [a, b, c, h] of [[0.62, 0.0, 0.34, 0.2], [0.55, 0.0, 0.56, 0.24], [0.46, 0.0, 0.76, 0.22], [0.13, -0.02, 1.13, 0.14]]) T(J, [a * s, b, c], h, 0.062, 1); T(J, [0.3 * s, -0.01, 1.0], 0.46, 0.09, 1, 0.12); }
    for (const s of far) { for (const [a, b, c, h] of [[0.68, -0.36, 0.34, 0.2], [0.63, -0.36, 0.56, 0.26], [0.55, -0.33, 0.78, 0.26], [0.2, -0.22, 1.32, 0.17], [0.07, -0.18, 1.37, 0.14]]) T(H, [a * s, b, c], h, 0.066, -1); T(H, [0.36 * s, -0.27, 1.16], 0.62, 0.105, -1, 0.1); }
  }, { ol: 0, sh: 0.6, shB: 5, shX: 2, shY: 5 });
  // ---- 鼻の穴・目
  S.layer((x) => { for (const s of [-1, 1]) { path(x, H.l(mir([[0.09, 0.08, 1.42], [0.15, 0.17, 1.41], [0.25, 0.14, 1.33], [0.21, 0.05, 1.37]], s))); x.fillStyle = '#010606'; x.fill(); } }, { ol: 1.4, sh: 0 });
  for (const s of [-1, 1]) {
    const c = H.p(0.43 * s, 0.27, 0.74), q = H.u(0.43 * s, 0.27, 0.74), k = clamp(Math.abs(H.p(0.24 * s, 0.27, 0.82)[0] - H.p(0.62 * s, 0.27, 0.56)[0]) / (0.4 * q), 0.5, 1), w = q * 0.15;
    S.layer((x) => {
      const ring = (a, col) => { x.beginPath(); x.ellipse(c[0], c[1], w * a * k, w * a, -0.12, 0, 7); x.fillStyle = col; x.fill(); };
      ring(1.4, '#020808'); const g = x.createLinearGradient(c[0] - w, c[1] - w, c[0] + w, c[1] + w); g.addColorStop(0, GOLD[4]); g.addColorStop(0.4, GOLD[2]); g.addColorStop(1, GOLD[0]); ring(1.22, g); ring(1.0, '#1a0a02');
      const e = x.createRadialGradient(c[0] - w * 0.2, c[1] - w * 0.2, 1, c[0], c[1], w * 0.95); (f ? ['#fff6d0', '#ff7a2a', '#a01204', '#2a0002'] : ['#fffbe0', '#ffc23a', '#c85a08', '#3a1202']).forEach((v, i) => e.addColorStop([0, 0.35, 0.75, 1][i], v)); ring(0.92, e);
      x.fillStyle = '#080204'; x.beginPath(); x.ellipse(c[0], c[1], w * 0.14, w * 0.66, -0.12, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(c[0] - w * 0.3, c[1] - w * 0.2, w * 0.14, w * 0.1, -0.5, 0, 7); x.fill();
    }, { ol: 2, sh: 0 });
    // まぶた：怒った眉が目の上半分を隠す
    const lid = form(H, [mir([[0.1, 0.24, 1.0, 0.07], [0.28, 0.36, 0.88, 0.11], [0.52, 0.46, 0.72, 0.12], [0.78, 0.5, 0.42, 0.07]], s)], { k: 4 }); S.layer((x) => bronze(x, lid, 1.02), { ol: 3, sh: 0.8, shB: 6 });
    // 炎のような金の眉
    S.layer((x) => { for (let i = 0; i < 9; i++) { const t = i / 8, at = [lerp(0.16, 0.8, t) * s, lerp(0.4, 0.62, t), lerp(0.92, 0.38, t)], d = H.d(at, [s * (0.5 + t * 0.6), 0.9, -0.3]), z = H.u(...at); lock(x, d[0], d[1], d[2] * D2R, (0.26 + t * 0.34) * z, 0.17 * z, s * 0.7, GOLD, { root: 1, lum: 0.56 + (s < 0 ? -0.06 : 0), seed: i + 40, wave: 1.2, lw: 2.2 }); } }, { ol: 2.4, sh: 0.6, shB: 5 });
    glow(S.x, c[0], c[1], w * 2.8, f ? '#ff5a1a' : '#ffb03a', 0.45);
  }
  { const g = H.p(0, 0.66, 0.72); S.layer((x) => gem(x, g[0], g[1], px(15), px(24), '#4affd8', { set: GOLD[4], a: -0.14 }), { ol: 3, sh: 0.6 }); glow(S.x, g[0], g[1], px(80), '#4affd8', 0.4); }
  ram(1, 0.1);
  if (f) glow(S.x, mc[0], mc[1], px(230), '#ff9a2a', 0.5);
  return S.finish({ edge: '#8affd8', edgeA: 0.6, glow: [[500, 500, 490, f ? '#c86a10' : '#1f9a80', 0.32]] });
}
