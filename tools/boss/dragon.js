// 竜：頭（ほかの蛇や竜にも使う）・翼・腹の蛇腹と、ヴォイド・ドラゴン
import { D2R, canvas, Scene, paint, path, horn, glow, ink, css, tone, clamp, lerp, rng, fbm, curve, solid, maskOf, shade, tubes, addBumps, scales, flow } from './kit.js';
import { Rig, V, form, seam, limb } from './rig.js';
import { scaly, glare, spikes } from './parts.js';

const both = (f) => [-1, 1].flatMap(f), M = (l, s) => l.map((q) => [q[0] * s, ...q.slice(1)]);
// 竜の頭。R は頭の座標系（z が鼻先。長さはおよそ 3、幅の半分は 0.45）。細長い鼻づらと、後ろへ流れる角。
// cols 鱗・under あごの下・horns 角の色・eye 目の色・jaw 口の開き（度）・breath 口の奥の光・finned 角を付けない（ひれを持つ蛇など）
export function dragonHead(S, R, o) {
  const jaw = o.jaw ?? 30, J = R.sub([0, -0.14, -0.05], 0, -jaw), u = R.u(0, 0, 0.8), HN = o.horns, sz = o.size || 7, rim = o.rim;
  // 横顔に近いときは、向こう側の目・鼻の穴・眉のとげが見えない。側面が視点を向いているかで決める
  const vw = R.view(), seen = (s) => V.dot(V.norm([0.9 * s, 0.3, 0.25]), vw) > 0.12, near = V.dot([1, 0, 0], vw) > 0 ? 1 : -1;
  // ---- 角：奥の側 → 手前の側。大きい一対は後ろへ長く流れ、先だけ反り上がる
  for (const s of [-near, near]) {
    const g = s === near ? 0.1 : -0.04, H = (l, w, k = g) => S.layer((x) => horn(x, R.l(M(l, s)), w * u, HN, { lw: 3, ribs: 12, lum: k, pow: 0.75 }), { ol: 2.6, sh: 0.6, shB: 6 });
    if (o.finned) continue;
    H([[0.4, -0.14, -0.3], [0.62, -0.3, -0.85], [0.7, -0.28, -1.35]], 0.075); H([[0.44, 0.08, -0.35], [0.74, 0.05, -1.0], [0.88, 0.26, -1.65]], 0.095);
    H([[0.34, 0.42, -0.2], [0.56, 0.74, -1.1], [0.72, 0.8, -2.1], [0.68, 1.35, -3.0]], 0.17);
  }
  // ---- 下あご
  scaly(S, form(J, [...both((s) => [M([[0.36, 0.0, -0.15, 0.2], [0.27, -0.09, 0.7, 0.125], [0.1, -0.1, 1.72, 0.1]], s)]), [[0, -0.12, 0.3, 0.17], [0, -0.12, 1.76, 0.115]]], { k: 5, th: 7 }), o.under, { rim, size: sz, gain: 0.8, ol: 3 });
  S.layer((x) => { for (const [z, l] of [[1.6, 0.26], [1.2, 0.18]]) horn(x, J.l([[0, -0.18, z], [0, -0.24 - l * 0.5, z - 0.1], [0, -0.2 - l, z - 0.32]]), 0.06 * u, HN, { lw: 2.2, lum: 0.02 }); }, { ol: 2, sh: 0.4 });
  // ---- 口の中：奥の光・舌・下の牙
  const up = [[-0.36, -0.1, 0.1], [-0.3, -0.18, 0.8], [-0.17, -0.27, 1.6], [-0.08, -0.28, 2.16], [0, -0.28, 2.24], [0.08, -0.28, 2.16], [0.17, -0.27, 1.6], [0.3, -0.18, 0.8], [0.36, -0.1, 0.1]], lo = [[0.36, 0.1, 0.0], [0.28, 0.03, 0.7], [0.15, 0.0, 1.4], [0.06, 0.0, 1.76], [0, 0.0, 1.8], [-0.06, 0.0, 1.76], [-0.15, 0.0, 1.4], [-0.28, 0.03, 0.7], [-0.36, 0.1, 0.0]];
  const T = (x, Q, p, l, w, d) => horn(x, Q.l([p, [p[0] * 1.03, p[1] + d * l * 0.55, p[2] + 0.02], [p[0] * 0.96, p[1] + d * l, p[2] - 0.09]]), w * u, ['#241a20', '#a8988c', '#f4ecd8', '#ffffff'], { lw: 1.8, lum: 0.16, pow: 0.8 });
  S.layer((x) => { path(x, [...R.l(up), ...J.l(lo)]); const c = R.p(0, -0.2, 0.15), g = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], u * 1.7); (o.breath || ['#ffd0ff', '#c43af0', '#4a0a4c', '#1a0418']).forEach((v, i) => g.addColorStop([0, 0.24, 0.62, 1][i], v)); x.fillStyle = g; x.fill(); x.save(); x.clip(); const t = form(J, [[[0, 0.0, 0.0, 0.13], [0, 0.1, 0.8, 0.12], [0, 0.18, 1.35, 0.07], [0, 0.34, 1.7, 0.02]]], { k: 3, th: 6 }); paint(x, t, ['#2a0214', '#9a1c44', '#f0607c', '#ffc8cc'], { rim: '#ffd0f0' }); x.restore();
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const z = 0.3 + i * 0.185, k = z / 1.8; T(x, J, [lerp(0.35, 0.07, k) * s, 0.03, z], i === 7 ? 0.27 : 0.09 + (i % 3) * 0.035, i === 7 ? 0.055 : 0.036, 1); } }, { ol: 0, sh: 0 });
  // 上の牙：細かい歯の列と、前の長い牙。奥の列は鼻づらの向こうになるので先に描く
  const fangs = (s) => S.layer((x) => { for (let i = 0; i < 10; i++) { const z = 0.3 + i * 0.17, k = z / 2.1; T(x, R, [lerp(0.34, 0.1, k) * s, lerp(-0.12, -0.27, k), z], 0.08 + (i % 3) * 0.045, 0.034, -1); } T(x, R, [0.1 * s, -0.27, 2.0], 0.34, 0.062, -1); T(x, R, [0.045 * s, -0.27, 2.2], 0.13, 0.032, -1); }, { ol: 1.2, sh: 0.4, shB: 4 });
  fangs(-near);
  // ---- 頭：低い額・張り出した眉・細い鼻づら
  const f = form(R, [[[0, 0.16, -0.45, 0.42], [0, 0.2, 0.05, 0.38], [0, 0.08, 0.6, 0.31]], [[0, 0.04, 0.5, 0.29], [0, -0.05, 1.3, 0.2], [0, -0.1, 2.1, 0.155]], [[0, 0.32, 0.5, 0.12], [0, 0.13, 1.3, 0.09], [0, 0.02, 2.05, 0.09]], ...both((s) => [M([[0.33, -0.04, -0.2, 0.26], [0.27, -0.09, 0.7, 0.13], [0.11, -0.19, 2.05, 0.1]], s), M([[0.12, 0.27, 1.08, 0.06], [0.3, 0.4, 0.55, 0.105], [0.4, 0.46, -0.1, 0.1]], s), M([[0.1, 0.02, 2.12, 0.085]], s)])], { k: 6, th: 7, bumps: both((s) => [...seam(M([[0.36, 0.2, 0.75], [0.26, 0.1, 1.3], [0.16, 0.02, 1.85]], s), 0.05, -0.1), ...seam(M([[0.42, 0.06, 0.45], [0.46, -0.1, 0.0], [0.4, -0.2, -0.35]], s), 0.05, -0.12), [M([[0.32, 0.22, 0.66]], s)[0], M([[0.36, 0.2, 0.5]], s)[0], 0.11, -0.16]]) });
  // 頭頂から鼻先へ並ぶとげ：頭の輪郭の縁から生やす（根もとは頭の後ろに隠れるので、頭より先に描く）
  S.layer((x) => { for (const [y, z, l] of [[0.02, 1.95, 0.24], [0.13, 1.56, 0.18], [0.24, 1.17, 0.21], [0.36, 0.78, 0.24], [0.44, 0.4, 0.31], [0.5, 0.02, 0.38], ...(o.finned ? [[0.48, -0.36, 0.42]] : [])]) {
    const p = R.p(0, y, z), n = (v) => { const q = R.d([0, y, z], v)[2] * D2R; return [Math.cos(q), Math.sin(q)]; }, up = n([0, 1, 0]), bk = n([0, 0, -1]), k = u * 0.02;
    let q = [p[0], p[1]]; for (let i = 0; i < 30 && f.M[Math.round(q[1]) * 1000 + Math.round(q[0])] > 0.5; i++) q = [q[0] + up[0] * k, q[1] + up[1] * k];
    const at = (a, b) => [q[0] + (up[0] * a + bk[0] * b) * u, q[1] + (up[1] * a + bk[1] * b) * u];
    horn(x, [at(-0.12, -0.02), at(l * 0.5, l * 0.3), at(l * 0.9, l * 1.05)], u * 0.062, HN, { lw: 2, lum: 0.08 }); } }, { ol: 2, sh: 0.4, shB: 5 });
  scaly(S, f, o.cols, { rim, size: sz, ol: 3, over: (x) => { for (const s of [-1, 1].filter(seen)) { const c = R.p(0.135 * s, 0.02, 2.17), d = R.d([0.135 * s, 0.02, 2.17], [0, 0.4, -1]); x.beginPath(); x.ellipse(c[0], c[1], u * 0.06, u * 0.03, d[2] * D2R, 0, 7); x.fillStyle = '#040108'; x.fill(); } } });
  fangs(near);
  // ---- 目
  for (const s of [-near, near].filter(seen)) glare(S, R, s, { dark: '#06020c', sock: [[0.14, 0.17, 1.02, 1], [0.25, 0.32, 0.78], [0.36, 0.36, 0.5], [0.4, 0.33, 0.3, 1], [0.38, 0.17, 0.5], [0.28, 0.12, 0.8]], lid: [[0.19, 0.18, 0.93, 1], [0.28, 0.28, 0.72], [0.38, 0.31, 0.42, 1], [0.35, 0.18, 0.58], [0.27, 0.15, 0.78]], c: [0.31, 0.22, 0.68], r: 0.12, cols: o.eye, slit: 1, glow: o.eyeGlow ?? 1 });
  // 小さく映しても目が残るよう、手前の目に光を足す
  { const e = R.p(0.31 * near, 0.22, 0.68); glow(S.x, e[0], e[1], u * 0.62 * (o.eyeGlow ?? 1), o.eye[1], 0.5 * (o.eyeGlow ?? 1)); }
  const c = R.p(0, -0.3, 0.9); glow(S.x, c[0], c[1], u * 1.5, (o.breath || ['', '#d04aff'])[1], o.glow ?? 0.5);
  return { J, u };
}

// 骨 bone の表を回る点。a は ref の向きからの角度（度）
const around = (bone, a, ref, n = 8) => { const c = curve(bone, n); return c.map((q, i) => { const ax = V.norm(V.sub(c[Math.min(c.length - 1, i + 1)], c[Math.max(0, i - 1)])), e = V.norm(V.add(ref, ax, -V.dot(ref, ax))), v = V.cross(ax, e), t = a * D2R; return V.add(V.add(q.slice(0, 3), e, Math.cos(t) * q[3] * 0.98), v, Math.sin(t) * q[3] * 0.98); }); };
// 腹の蛇腹：ref の向き（腹）を中心に左右 a 度まで、鱗の上へ横長の板を n 枚重ねる。scaly の over で使う
export function plates(x, R, f, bone, ref, a, n, cols, o = {}) {
  const L = [-1, -0.62, 0, 0.62, 1].map((k) => R.l(around(bone, a * k, ref, 24))), N = L[0].length - 1, u = R.u(...bone[0].slice(0, 3)) * bone[0][3];
  x.save(); path(x, [...L[0], ...L[4].slice().reverse()]); x.save(); x.clip(); paint(x, f, cols, { gain: o.gain ?? 1, rim: o.rim, tex: (X, Y) => (fbm(X * 0.09, Y * 0.09) - 0.5) * 0.24 });
  for (let i = 0; i <= n; i++) { const t = Math.round(i / n * N), at = (j, k) => L[j][clamp(t + k, 0, N)], l = [at(0, 3), at(1, 1), at(2, -1), at(3, 1), at(4, 3)]; ink(x, l, u * 0.17, css(cols[0], 0.5), 0.8, 0.8); ink(x, l, u * 0.075, css(cols[0]), 0.8, 0.8); const h = l.map((_, j) => at(j, [5, 3, 1, 3, 5][j])); ink(x, h, u * 0.05, css(cols[4], 0.75), 0.4, 0.4); }
  x.restore(); x.strokeStyle = css(cols[0], 0.85); x.lineWidth = u * 0.07; for (const l of [L[0], L[4]]) { x.beginPath(); l.forEach((p) => x.lineTo(p[0], p[1])); x.stroke(); } x.restore();
}
// 竜の足：太い甲・短い 4 本の指（節が盛り上がる）・下へ曲がる鉤爪。人の手（rig.js の hand）は指が長く、竜に付けると人の腕に見えるので使わない。
// at は足首の下（地面の少し上）、yaw は爪先の向き、k は大きさ
export function drakeFoot(S, R, at, yaw, k, skin, o = {}) {
  const Q = R.sub(at, yaw, o.pitch ?? 0, o.roll ?? 0, k), X = [-0.54, -0.19, 0.19, 0.54], A = [-15, -5, 5, 15], L = [0.86, 1, 1, 0.86], T = X.map((x, i) => { const a = A[i] * D2R, d = (t, y, r) => [x + Math.sin(a) * t * L[i], y, 0.36 + Math.cos(a) * t * L[i], r]; return [d(-0.1, 0.12, 0.3), d(0.3, 0.2, 0.275), d(0.62, 0.02, 0.24), d(0.84, -0.14, 0.2)]; });
  const f = form(Q, [[[0, 0.42, -0.24, 0.5], [0, 0.2, 0.12, 0.6], [0, 0.08, 0.36, 0.56]], [[-0.3, 0.12, 0.0, 0.42], [-0.42, 0.06, 0.4, 0.34]], [[0.3, 0.12, 0.0, 0.42], [0.42, 0.06, 0.4, 0.34]], ...T], { k: 6, th: 8, bumps: T.map((t) => [t[1].slice(0, 3), V.add(t[1].slice(0, 3), [0.01, 0, 0]), 0.2, 0.16]) });
  S.layer((x) => skin(x, f, o.gain ?? 1), { ol: o.ol ?? 3.4 });
  S.layer((x) => { T.forEach((t, i) => { const p = t[3], a = A[i] * D2R, g = (u, y) => [p[0] + Math.sin(a) * u, p[1] + y, p[2] + Math.cos(a) * u]; horn(x, Q.l([g(0.02, 0.1), g(0.34, 0.1), g(0.6, -0.26)]), Q.u(...p.slice(0, 3)) * 0.17, o.cols, { lw: 2.8, lum: 0.14 }); }); }, { ol: 1.6, sh: 0.3 });
}
// 竜の翼（紙の上の座標）。s 肩・e ひじ・w 手首、F は指の骨 [しなりの控え点, 先] の並び、end は膜が体に付く所
export function dragonWing(S, s, e, w, F, end, cols, bone, o = {}) {
  const lum = o.lum ?? 0.5, qd = (a, c, b, t) => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * c[i] + t * t * b[i]), r = rng(o.seed || 5);
  S.layer((x) => {
    for (let i = F.length - 1; i >= 0; i--) {
      const [ma, a] = F[i], nx = F[i + 1], b = nx ? nx[1] : end, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = [lerp(m[0], w[0], 0.34), lerp(m[1], w[1], 0.34)], len = Math.hypot(m[0] - w[0], m[1] - w[1]);
      const shp = (y) => { y.beginPath(); y.moveTo(...w); y.quadraticCurveTo(...ma, ...a); y.quadraticCurveTo(...c, ...b); if (nx) y.quadraticCurveTo(...nx[0], ...w); else { y.lineTo(...s); y.lineTo(...e); } y.closePath(); };
      shp(x); x.fillStyle = '#02040a'; x.fill(); x.save(); shp(x); x.clip();
      const f = solid(maskOf((y) => { shp(y); y.fill(); }), 26, [[w[0], w[1], m[0], m[1], Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.28 + 8, -22]]), P = (t, k) => { const v = qd(a, c, b, t); return [lerp(w[0], v[0], k), lerp(w[1], v[1], k)]; };
      for (let j = 0; j < 7; j++) { const t = 0.1 + j * 0.135 + r() * 0.04; addBumps(f.H, [[...P(t, 0.28), ...P(t, 0.95), 4.5, j % 2 ? 5 : -5]]); }
      // 根もとは暗く、ふちへ向かって明るく透ける
      shade(f, { ao: 24 }); paint(x, f, cols, { gain: lum * 1.5, rimA: 0.15, tex: (X, Y) => (fbm(X * 0.03, Y * 0.03) - 0.5) * 0.22 + (Math.hypot(X - w[0], Y - w[1]) / len - 0.72) * 0.34 * lum });
      for (let j = 0; j < 5; j++) { const t = 0.08 + r() * 0.84, pts = Array.from({ length: 6 }, (_, k) => P(t + (r() - 0.5) * 0.09, 0.25 + k * 0.145)); ink(x, pts, 2.2, css(tone(cols, 0.08), 0.7), 1, 0); }
      if (o.stars) for (let j = 0; j < 9; j++) { const p = P(r(), 0.3 + r() * 0.6), q = 0.8 + r() * 1.7; x.beginPath(); x.arc(p[0], p[1], q, 0, 7); x.fillStyle = `rgba(255,236,255,${0.35 + r() * 0.6})`; x.fill(); }
      x.strokeStyle = css(tone(cols, clamp(lum + 0.4)), 0.9); x.lineWidth = 3; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...c, ...b); x.stroke();
      x.restore();
    }
  }, { ol: 4, sh: o.sh ?? 0.5 });
  const bn = (p, k = 1.9, sz = 0) => { const f = shade(tubes([p]), { soft: 1.4 }); S.layer((x) => { paint(x, f, bone, { gain: lum * k, rim: o.rim, tex: (X, Y) => (fbm(X * 0.08, Y * 0.08) - 0.5) * 0.3 }); if (sz) scales(x, f, { size: sz, gap: sz * 0.93, cols: () => bone, rim: o.rim, gain: lum * k, dir: flow(p.slice(1).map((q, i) => [q[0], q[1], Math.atan2(q[1] - p[i][1], q[0] - p[i][0]) / D2R])) }); }, { ol: 3.2, sh: 0.6, shB: 7 }); };
  F.forEach(([m, a]) => bn(Array.from({ length: 9 }, (_, i) => { const t = i / 8, p = qd(w, m, a, t); return [...p, lerp(9.5, 1.6, t) + (i === 3 ? 1.6 : 0)]; })));
  bn([[...s, 25], [lerp(s[0], e[0], 0.5), lerp(s[1], e[1], 0.5) + 6, 22], [...e, 15], [lerp(e[0], w[0], 0.4), lerp(e[1], w[1], 0.4), 17], [...w, 12]], 1.7, o.smooth ? 0 : 7.5);
  const d = o.d || 1; S.layer((x) => { horn(x, [w, [w[0] - d * 10, w[1] - 26], [w[0] - d * 34, w[1] - 46]], 8.5, o.claw, { lw: 2.6, lum: lum * 0.2 }); horn(x, [e, [e[0] + d * 14, e[1] + 6], [e[0] + d * 34, e[1] + 2]], 7, o.claw, { lw: 2.4, lum: lum * 0.1 }); F.forEach(([m, a]) => { const l = Math.hypot(a[0] - m[0], a[1] - m[1]) || 1, v = [(a[0] - m[0]) / l, (a[1] - m[1]) / l]; horn(x, [[a[0] - v[0] * 5, a[1] - v[1] * 5], [a[0] + v[0] * 8, a[1] + v[1] * 8], [a[0] + v[0] * 20, a[1] + v[1] * 20 + 5]], 3.6, o.claw, { lw: 1.8 }); }); }, { ol: 2, sh: 0 });
}

const SC = ['#04020c', '#160e34', '#382866', '#7660be', '#d6c4ff'], BL = ['#120820', '#4a3268', '#9a80c0', '#dcccf0', '#ffffff'], WG = ['#07020e', '#2a0a44', '#6a1a90', '#bc3cd8', '#ffb0f8'], HN = ['#0c0816', '#4a4060', '#b4a8c4', '#fff4ff'], RIM = '#d88aff';
export function boss2() {
  const S = new Scene(), r = rng(27), R = new Rig({ yaw: -52, pitch: 7, k: 53, c: [575, 590], at: [0, 5, 0], eye: 17 }), VN = [0, -0.5, 0.9], DR = [0, 0.5, -0.9];
  const skin = (x, m, g = 1) => { paint(x, m, SC, { gain: g * 0.7, rim: RIM }); scales(x, m, { size: 5.5, gap: 5.2, cols: () => SC, dir: m.dir, rim: RIM, gain: g }); }, claw = { len: 0.62, w: 0.11, cols: HN }, sc = (b, g = 1, o = {}) => scaly(S, form(R, b, { k: o.k || 9, th: o.th || 9, bumps: o.bumps }), o.cols || SC, { rim: RIM, size: 8.5, gain: g, ol: 3.6, ...o });
  glow(S.x, 560, 420, 460, '#8a3aff', 0.45);
  // ---- 奥の翼：首の後ろへ高く上げる
  dragonWing(S, [548, 470], [560, 300], [470, 150], [[[380, 40], [285, 18]], [[290, 70], [110, 62]], [[235, 140], [28, 215]], [[270, 240], [78, 378]]], [520, 440], WG, SC, { lum: 0.33, d: 1, rim: RIM, claw: HN, stars: 1, seed: 11 });
  // ---- 尾：腰から後ろへ下り、体の下をくぐって前へ跳ね上がる
  { const T = [[0, 3.1, -2.8, 0.74], [0.3, 2.0, -4.2, 0.58], [1.3, 0.5, -4.7, 0.46], [2.5, -0.7, -3.6, 0.36], [2.7, -1.3, -1.5, 0.28], [1.9, -1.3, 0.8, 0.2], [0.8, -0.6, 2.6, 0.13], [0.2, 0.4, 3.6, 0.05]], sp = spikes(R, T, Array.from({ length: 20 }, (_, i) => [0.05 + i * 0.043, 0, 0.5 - i * 0.012, 0.085]), { cols: HN, ref: [0.3, 1, -0.2], ribs: 0, lum: 0.08, lean: 0.9 }); sp.back(S);
    // 先は、薄い刃
    S.layer((x) => { const e = [[0.42, 0.0, 3.3], [0.75, 0.62, 3.5], [0.45, 1.35, 4.1], [-0.35, 2.3, 5.2], [-0.35, 1.3, 4.75], [-0.3, 0.45, 4.2], [0.05, -0.05, 3.55]].map((q, i) => [...q, i === 3 ? 1 : 0]), l = R.l(e), m = maskOf((y) => { path(y, l); y.fill(); }), k = R.l([[0.25, 0.0, 3.4], [0.18, 0.9, 4.0], [-0.35, 2.3, 5.2]]), f = shade(solid(m, 12, [[...k[0], ...k[1], 9, 12], [...k[1], ...k[2], 7, 10]]), { soft: 1.6 }); paint(x, f, HN, { gain: 0.85, rim: RIM, tex: (X, Y) => (fbm(X * 0.12, Y * 0.03) - 0.5) * 0.35 }); ink(x, k, 5, css(HN[3], 0.8), 0.6, 0); }, { ol: 3.2 });
    sc([T], 0.8, { th: 6, over: (x, f) => plates(x, R, f, T, [-0.3, -1, 0.2], 42, 40, BL, { gain: 0.72, rim: RIM }) }); sp.front(S); }
  // ---- 奥の脚と前足
  const foot = (s, g, a, f, rot, k) => limb(S, R, [V.add(f.slice(0, 3), V.sub(a, f), 0.3).concat(f[3] * 1.12), f], { at: V.add(f.slice(0, 3), [0, -0.06, 0.1]), rot, k, spread: 20, curl: 26, side: -s, thin: 0.9, len: 1.1 }, skin, { claw, gain: g, ol: 2.8 }), palm = (s, g, el, w, rot, k) => limb(S, R, [V.add(w.slice(0, 3), V.sub(el, w), 0.25).concat(w[3] * 1.05), w], { at: V.add(w.slice(0, 3), [0, -0.02, 0.1]), rot, k, spread: 17, curl: 38, side: -s, thin: 0.8, len: 1.1 }, skin, { claw, gain: g, ol: 2.8 });
  const lR = [[-0.7, 3.1, -2.5, 0.86], [-1.4, 2.4, -0.9, 0.56], [-1.4, 1.0, -1.3, 0.28], [-1.4, 0.3, -0.7, 0.2]], aR = [[-0.95, 5.5, 0.9, 0.6], [-1.4, 4.5, 1.0, 0.33], [-1.3, 4.5, 2.2, 0.18]];
  sc([lR], 0.6); foot(-1, 0.6, lR[2], lR[3], [6, -36, 0], 0.6); sc([aR], 0.62); palm(-1, 0.62, aR[1], aR[2], [4, -20, 0], 0.5);
  // ---- 手前の翼：後ろへ大きく広げる
  dragonWing(S, [600, 520], [742, 392], [745, 205], [[[850, 60], [955, 30]], [[905, 150], [992, 262]], [[890, 300], [965, 492]], [[820, 400], [862, 640]]], [688, 640], WG, SC, { lum: 0.58, d: 1, rim: RIM, claw: HN, stars: 1, seed: 4 });
  // ---- 胴から首まで、ひと続き
  const bd = [[0, 3.0, -3.0, 0.78], [0, 3.6, -1.8, 0.84], [0, 4.5, -0.5, 1.08], [0, 5.6, 0.6, 1.36], [0, 6.5, 1.35, 1.02], [0, 7.6, 1.95, 0.72], [0, 8.9, 1.9, 0.55], [0, 9.9, 2.4, 0.46], [0, 10.0, 3.4, 0.41], [0, 9.7, 4.1, 0.4]];
  const lL = [[0.6, 3.15, -2.4, 0.86], [1.5, 2.35, -1.1, 0.6], [1.45, 0.9, -1.8, 0.31], [1.45, 0.2, -1.15, 0.22]], aL = [[0.95, 6.0, 0.7, 0.26], [1.3, 5.35, 0.6, 0.5], [1.65, 4.6, 0.35, 0.37], [1.85, 4.0, 0.2, 0.28], [1.8, 4.0, 1.1, 0.26], [1.7, 4.15, 2.1, 0.17]];
  { const sp = spikes(R, bd, Array.from({ length: 21 }, (_, i) => [0.06 + i * 0.043, 0, (0.36 + 0.3 * Math.sin(i / 20 * 3.1)), 0.09]), { cols: HN, ref: DR, ribs: 0, lum: 0.08, lean: -0.7 }); sp.back(S);
    // あばら・首・肩・太もものすじ
    const rib = [-0.9, -0.45, 0, 0.4].map((z) => seam([[0.75, 5.0 + z * 0.9, z - 0.4], [1.14, 4.45 + z * 0.9, z], [0.95, 3.9 + z * 0.9, z + 0.5]], 0.09, -0.13)).flat(), nk = [[0.7, 0], [0.5, 0.35]].flatMap(([k, d]) => seam([[k, 6.4 - d, 1.1 + d * 0.6], [k * 0.9, 7.5 - d * 0.3, 1.8 + d * 0.8], [k * 0.7, 8.8, 1.8 + d], [k * 0.58, 9.8 - d * 0.6, 2.4 + d]], 0.08, -0.09)), mus = [...seam([[1.0, 3.6, -1.7], [1.75, 3.0, -1.3], [2.0, 2.4, -1.1]], 0.12, -0.13), ...seam([[1.55, 2.0, -1.6], [1.72, 1.5, -1.7], [1.7, 1.0, -1.7]], 0.07, -0.1)];
    sc([bd, [[0.5, 5.9, 0.1, 0.72], [0.95, 6.5, -0.5, 0.46], [1.5, 7.2, -1.0, 0.3]], [[0.7, 5.8, 0.8, 0.62]], lL], 1, { k: 11, th: 11, bumps: [...rib, ...nk, ...mus], ol: 3.8, over: (x, f) => { const L = R.l(around(bd, -42, VN)), keep = maskOf((y) => { y.lineCap = 'round'; for (const q of curve(lL, 8)) { const p = R.p(...q); y.beginPath(); y.arc(p[0], p[1], p[2] * 1.04, 0, 7); y.fill(); } }); if (L.length) { const c = canvas(), y = c.getContext('2d'); plates(y, R, f, bd, VN, 42, 38, BL, { gain: 0.95, rim: RIM }); const im = y.getImageData(0, 0, 1000, 1000); for (let q = 0; q < keep.length; q++) if (keep[q]) im.data[q * 4 + 3] *= 1 - keep[q]; y.putImageData(im, 0, 0); x.save(); x.globalCompositeOperation = 'source-atop'; x.drawImage(c, 0, 0); x.restore(); } } }); sp.front(S); }
  foot(1, 0.98, lL[2], lL[3], [8, -36, 0], 0.66);
  // 手前の前足は、輪郭を付けて胴の手前へ出す（胴の形に混ぜると、腹から手が生えて見える）
  sc([aL], 0.94, { ol: 3, k: 7, bumps: [...seam([[1.3, 5.7, 1.05], [1.8, 5.2, 0.9], [1.95, 4.7, 0.55]], 0.1, -0.15), ...seam([[1.75, 5.4, 0.5], [1.9, 4.9, 0.3], [2.05, 4.3, 0.3]], 0.07, -0.12), ...seam([[2.1, 3.95, 0.4], [2.05, 4.05, 1.1], [1.9, 4.2, 1.8]], 0.05, -0.08)] }); palm(1, 1.0, aL[4], aL[5], [0, -30, 0], 0.54);
  // ---- 頭
  const H = R.sub([0, 9.62, 4.35], 6, -17, 5, 0.95);
  { const c = H.p(0, 0, 0.6); glow(S.x, c[0], c[1], 150, '#c050ff', 0.35); }
  // 口からこぼれる闇の炎と火の粉（炎は、翼に重なる所だけ手前に描き、外は仕上げの光で後ろに敷く。何もない所に濃く描くと、縁が付いて塊に見える）
  const c = H.p(0, -0.42, 1.25), u = H.u(0, 0, 1.4), fire = Array.from({ length: 24 }, (_, i) => { const a = (156 + (r() - 0.5) * 36) * D2R, k = u * (0.6 + r() * 2.6); return [c[0] + Math.cos(a) * k, c[1] + Math.sin(a) * k * 0.9, u * (0.62 - 0.12 * k / u) * (0.7 + r() * 0.6), i % 3 ? '#a02aff' : '#ff8aff', 0.5]; });
  { const x = S.x, t = canvas(), y = t.getContext('2d'); for (const f of fire) glow(y, ...f); y.globalCompositeOperation = 'destination-in'; y.drawImage(S.c, 0, 0); x.save(); x.globalCompositeOperation = 'lighter'; x.drawImage(t, 0, 0); x.restore(); for (let i = 0; i < 20; i++) { const a = (160 + (r() - 0.5) * 60) * D2R, k = u * (0.8 + r() * 2.6); x.beginPath(); x.arc(c[0] + Math.cos(a) * k, c[1] + Math.sin(a) * k * 0.9, u * (0.012 + r() * 0.03), 0, 7); x.fillStyle = 'rgba(255,190,255,.56)'; x.fill(); } }
  dragonHead(S, H, { cols: SC.map((c, i) => tone(SC, Math.min(1, i * 0.25 + (i ? 0.07 : 0)))), under: BL, horns: HN, eye: ['#fffbd0', '#ffc02a', '#b04400'], jaw: 32, rim: RIM });
  return S.finish({ edge: '#d8b0ff', edgeA: 0.7, glow: [[540, 430, 490, '#5a1ad0', 0.4], ...fire] });
}
