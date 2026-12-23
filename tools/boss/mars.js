// 火星の鉄：丸い盾を前に、剣を肩の上へ引いて、盾の縁ごしに切っ先を向ける戦の王
import { D2R, Scene, paint, path, glow, ink, css, tone, rng, lerp, lock, shade, solid, maskOf, fbm, horn, gem, curve } from './kit.js';
import { Rig, V, form, seam, cuff } from './rig.js';
import { grip } from './parts.js';
import { head3 } from './human.js';
import { suit, sigil, gloss, from, both, M } from './planet.js';

const FE = ['#07070c', '#30323e', '#767a88', '#ccd0d8', '#ffffff'], RD = ['#1a0204', '#6a0c0e', '#c42a1e', '#ff7a4a', '#ffe0b8'], GD = ['#1a0a04', '#6e3a14', '#c07a34', '#f4c470', '#fff4d0'];
export function mars() {
  const C = { robe: RD, dark: ['#0a0204', '#3a080c', '#74141a', '#c04030', '#ffb088'], trim: GD, skin: ['#140a0c', '#4c3838', '#94726a', '#dcb4a0', '#fff0e0'], rim: '#ffa070', tex: gloss(0.05) };
  const S = new Scene(), r = rng(5), R = new Rig({ yaw: -34, pitch: 7, k: 78, c: [520, 610], at: [0, 3.2, 0], eye: 20 }), { robe, skin, flesh, plate, chestM } = suit(S, R, C);
  const iron = (x, m, g = 1, cols = FE) => paint(x, m, cols, { gain: g, rim: C.rim, rimA: 0.7, tex: gloss(0.1, 12) }), steel = (b, g = 1, cols = FE, o = {}) => { const m = form(o.R || R, b, { k: 7, th: 9, ...o }); S.layer((x) => { iron(x, m, g, cols); if (o.deco) o.deco(x); }, { ol: o.ol ?? 3.8 }); return m; };
  const T = R.sub([0, 3.25, 0.3], 14, 10, 0, 1.02), W = from(R, T);
  glow(S.x, 480, 430, 450, '#ff4a2a', 0.3);
  // ---- 踏み込みで散る火花
  S.layer((x) => { for (let i = 0; i < 26; i++) { const X = 90 + r() * 820, Y = 560 + r() * 380, q = 5 + r() * 9; ink(x, [[X, Y], [X + q, Y - q * 0.7], [X + q * 2.4, Y - q * 2.2]], 3.4, css(tone(['#8a1c02', '#ff6a1a', '#ffd86a', '#fffce0'], 0.4 + r() * 0.6)), 0.2, 0.1); } }, { ol: 1.4, sh: 0 });
  // ---- マント：後ろへ大きくなびく
  robe([[-0.7, 5.3, -0.3, 1], [0.9, 5.3, -0.4, 1], [2.0, 5.2, -1.6], [3.4, 5.5, -3.2, 1], [3.1, 4.6, -2.9, 1], [4.2, 4.0, -3.8, 1], [3.1, 3.3, -2.9, 1], [3.9, 2.2, -3.5, 1], [2.7, 2.0, -2.5, 1], [2.9, 0.8, -2.6, 1], [1.8, 1.3, -1.7, 1], [0.6, 1.2, -0.9], [-0.4, 2.6, -0.5]], [[[[0.8, 5.1, -0.6], [2.0, 4.9, -1.8], [3.2, 5.1, -3.0]], 14, 22], [[[0.8, 4.9, -0.6], [2.2, 4.3, -2.0], [3.8, 3.9, -3.5]], 15, 26], [[[0.7, 4.6, -0.5], [2.0, 3.5, -1.8], [3.5, 2.4, -3.2]], 15, 26], [[[0.6, 4.3, -0.5], [1.6, 2.8, -1.5], [2.7, 1.2, -2.4]], 14, 24]], 1, { w: 28, hem: [[[3.4, 5.5, -3.2], [3.1, 4.6, -2.9], [4.2, 4.0, -3.8], [3.1, 3.3, -2.9], [3.9, 2.2, -3.5], [2.7, 2.0, -2.5], [2.9, 0.8, -2.6], [1.8, 1.3, -1.7]]] });
  // ---- 脚：すね当てとひざの守り
  const leg = (L, g, s, rot) => {
    const [hp, kn, md, an] = L; flesh([hp, V.add(hp, V.sub(kn, hp), 0.5).concat(0.42), [...kn.slice(0, 3), 0.33]].map((q) => q.length > 4 ? [...q.slice(0, 3), q[q.length - 1]] : q), g, [0.18, -0.16].flatMap((d) => seam([V.add(hp.slice(0, 3), [d, -0.35, 0.46]), V.add(V.add(hp.slice(0, 3), V.sub(kn.slice(0, 3), hp.slice(0, 3)), 0.55), [d * 1.3, 0, 0.4]), V.add(kn.slice(0, 3), [d * 0.8, 0.25, 0.3])], 0.055, -0.13)));
    // 足：鉄の靴
    const Q = R.sub(an.slice(0, 3), ...rot, 0.78); steel([[[0, 0.3, -0.08, 0.28], [0, -0.02, -0.16, 0.33]], [[0, 0.08, 0.1, 0.33], [0, -0.12, 0.6, 0.3], [0, -0.2, 1.05, 0.22], [0, -0.2, 1.3, 0.12]]], g * 0.92, FE, { R: Q, k: 5, bumps: [0.35, 0.62, 0.88].flatMap((z) => seam([[-0.34, -0.2, z], [0, 0.22, z - 0.08], [0.34, -0.2, z]], 0.05, -0.16)) });
    steel([[[...kn.slice(0, 3), 0.32], md, an]], g, FE, { bumps: seam([V.add(kn.slice(0, 3), [0, -0.1, 0.34]), V.add(md.slice(0, 3), [0, 0, 0.36]), V.add(an.slice(0, 3), [0, 0.1, 0.24])], 0.05, 0.16) }); cuff(S, R, [[...kn.slice(0, 3), 0.33], md, an], 0.82, 0.95, GD, { gain: g, ref: [0, 0, 1] });
    const k = V.add(kn.slice(0, 3), [0, 0.0, 0.14]), fr = (l) => R.l(l.map(([a, b, c]) => V.add(k, [a, b, c]))); steel([[[...V.add(k, [0, 0.2, -0.06]), 0.3], [...V.add(k, [0, -0.24, 0.02]), 0.25]]], g, FE, { k: 5, bumps: [...seam([V.add(k, [0, 0.4, 0.2]), V.add(k, [0, 0, 0.3]), V.add(k, [0, -0.4, 0.26])], 0.05, 0.14)], deco: (x) => { const u = R.u(...k); for (const l of [fr([[-0.32, 0.26, 0.1], [0, 0.42, 0.22], [0.32, 0.26, 0.1]]), fr([[-0.28, -0.24, 0.12], [0, -0.42, 0.24], [0.28, -0.24, 0.12]])]) { ink(x, l, u * 0.12, css(GD[1]), 0.8, 0.8); ink(x, l, u * 0.07, css(GD[3]), 0.8, 0.8); } } });
  };
  leg([[0.5, 3.2, 0.1, 0.52], [1.25, 1.95, 0.2, 0.34], [1.62, 1.1, -0.65, 0.33], [1.9, 0.25, -1.3, 0.19]], 0.82, 1, [26, 0, 0]);
  leg([[-0.45, 3.2, 0.45, 0.54], [-1.0, 2.3, 1.75, 0.36], [-1.12, 1.25, 1.75, 0.34], [-1.2, 0.2, 1.6, 0.2]], 0.98, -1, [-10, 0, 0]);
  // ---- 剣を引く腕（画面の右の、体の左腕）は胴の後。盾の腕は奥なので先
  // ---- 胴鎧：筋の形に打ち出した鉄
  { const m = chestM(T); S.layer((x) => { skin(x, m, 0.8); x.save(); path(x, T.l([[-1.5, 1.62, 0.2, 1], [-0.55, 1.95, 0.3, 1], [-0.3, 1.72, 0.55], [0, 1.6, 0.66], [0.3, 1.72, 0.55], [0.55, 1.95, 0.3, 1], [1.5, 1.62, 0.2, 1], [1.5, -0.7, 0, 1], [-1.5, -0.7, 0, 1]])); x.clip(); iron(x, m, 1.02); x.restore(); const l = T.l([[-0.55, 1.95, 0.3], [-0.3, 1.72, 0.55], [0, 1.6, 0.66], [0.3, 1.72, 0.55], [0.55, 1.95, 0.3]]), u = T.u(0, 1, 0.6); ink(x, l, u * 0.13, css(GD[1]), 1, 1); ink(x, l, u * 0.085, css(GD[3]), 1, 1); }, { ol: 4 });
    const u = T.u(0, 1, 0.8), p = T.p(0, 1.32, 0.88); S.layer((x) => { x.beginPath(); x.arc(p[0], p[1], u * 0.27, 0, 7); const g = x.createRadialGradient(p[0] - u * 0.1, p[1] - u * 0.1, 0, p[0], p[1], u * 0.3); g.addColorStop(0, '#ff6a3a'); g.addColorStop(1, '#6a0808'); x.fillStyle = g; x.fill(); x.lineWidth = u * 0.05; x.strokeStyle = css(GD[3]); x.stroke(); sigil(x, 'mars', p[0] - u * 0.02, p[1], u * 0.17, '#ffe8b0', u * 0.045); }, { ol: 2.8, sh: 0.5, shB: 5 }); }
  // 直垂れ（革の帯に鉄の鋲）
  { const F = []; for (const [y0, y1, n, z, g] of [[3.3, 2.1, 9, 0.0, 0.8], [3.4, 2.45, 8, 0.06, 1]]) for (let i = 0; i < n; i++) F.push([lerp(-100, 100, (i + (z ? 0.5 : 0)) / (n - (z ? 0 : 1))), y0, y1, z, g]);
    F.sort((a, b) => a[3] - b[3] || Math.abs(b[0] + 6) - Math.abs(a[0] + 6)); for (const [a, y0, y1, z, g] of F) { const q = (d, y, k) => { const b = (a + d) * D2R; return [Math.sin(b) * (0.62 + z) * k, y, 0.22 + Math.cos(b) * (0.6 + z) * k + (3.4 - y) * 0.16]; }, P = R.l([[...q(-11, y0, 1), 1], [...q(11, y0, 1), 1], [...q(10, y1 + 0.12, 1.42), 1], [...q(0, y1, 1.45), 1], [...q(-10, y1 + 0.12, 1.42), 1]]); plate(P, 9, C.dark, { gain: g, ol: 2.8, edge: GD[2], ew: 2.4, sh: 0.6, shB: 6 }); S.layer((x) => { for (const t of [0.35, 0.62, 0.86]) { const p = R.p(...q(0, lerp(y0, y1, t), lerp(1.02, 1.42, t))); x.beginPath(); x.arc(p[0], p[1], 5.2, 0, 7); x.fillStyle = css(GD[1]); x.fill(); x.beginPath(); x.arc(p[0] - 1, p[1] - 1, 3.2, 0, 7); x.fillStyle = css(GD[4]); x.fill(); } }, { ol: 0, sh: 0 }); } }
  { const l = R.l([[-0.68, 3.5, 0.2], [-0.4, 3.36, 0.78], [0, 3.32, 0.95], [0.42, 3.36, 0.74], [0.72, 3.5, 0.1]]), u = R.u(0, 3.4, 0.8), b = R.p(0, 3.32, 0.98); S.layer((x) => { ink(x, l, u * 0.36, css(GD[0]), 1, 1); ink(x, l, u * 0.3, css(GD[2]), 1, 1); ink(x, l, u * 0.15, css(C.dark[1]), 1, 1); ink(x, l.map((p) => [p[0], p[1] - u * 0.115]), u * 0.035, css(GD[4]), 1, 1); }, { ol: 3 }); S.layer((x) => gem(x, b[0], b[1], u * 0.17, u * 0.2, '#ff2a1a', { set: GD[4] }), { ol: 2.8 }); }
  // ---- 肩当て：重なる板
  const paul = (s, g) => { const c = W([1.02 * s, 1.7, 0.05]), arm = [[...c, 0.44], [...V.add(s2, V.sub(el, s2), 0.5), 0.42], [...el, 0.36]]; for (let i = 2; i >= 0; i--) cuff(S, R, arm, 0.14 + i * 0.13, 0.36 + i * 0.13, FE, { gain: g * (1 - i * 0.06), w: 1.34 - i * 0.05, trim: 7, deco: (x, a, b) => { for (const l of [a, b]) ink(x, l, 4, css(GD[3]), 0.6, 0.6); } }); steel([[[...V.add(c, [-0.3 * s, 0.22, -0.02]), 0.42], [...V.add(c, [0.08 * s, 0.1, 0.02]), 0.56]]], g, FE, { k: 8, bumps: [...seam([V.add(c, [-0.5 * s, 0.2, 0.42]), V.add(c, [0.05 * s, 0.3, 0.56]), V.add(c, [0.5 * s, 0.5, 0.2])], 0.05, 0.14)] }); const p = R.p(...V.add(c, [0.02 * s, 0.02, 0.62])), u = R.u(...c); S.layer((x) => { x.beginPath(); x.arc(p[0], p[1], u * 0.12, 0, 7); x.fillStyle = css(GD[2]); x.fill(); x.beginPath(); x.arc(p[0] - 2, p[1] - 2, u * 0.07, 0, 7); x.fillStyle = css(GD[4]); x.fill(); }, { ol: 2.4, sh: 0 }); };
  // ---- 頭：とさかの兜
  const H = R.sub(W([-0.02, 2.62, 0.48]), -12, -4, -4, 0.66);
  { // とさか：馬の毛を前から後ろへ
    const cr = (t) => { const a = lerp(52, 236, t) * D2R; return [0, 0.5 + Math.sin(a) * 1.08, -0.08 + Math.cos(a) * 1.1]; };
    S.layer((x) => { for (let j = 0; j < 3; j++) for (let i = 30; i >= 0; i--) { const t = i / 30, a = cr(t), v = V.norm(V.add(V.sub(a, [0, 0.45, 0]), [0.25 + (j - 1) * 0.2, 0.1, -0.55 - t * 0.4])), d = H.d([(j - 1) * 0.07, ...a.slice(1)], v), u = H.u(...a); lock(x, d[0], d[1], d[2] * D2R + (r() - 0.5) * 0.12, u * (0.95 + Math.sin(t * 2.6) * 0.35) * Math.max(0.6, d[3]), u * 0.24, 0.3, RD, { root: 0, lum: 0.36 + j * 0.13 + (i % 3) * 0.05, seed: i * 3 + j, wave: 0.6, lw: 1.8 }); } }, { ol: 3 });
    head3(S, H, { cols: ['#050406', '#1c1418', '#3a2a2c', '#5e4844', '#8a6a60'], eyes: 'open', eye: ['#fff4c0', '#ff4a1a', '#8a0800'], brow: 0, angry: 1.2, glow: 1.1, shadow: '#0a0204', rim: C.rim });
    const helm = form(H, [[[0, 0.62, -0.2, 0.92], [0, 0.42, -0.12, 0.92], [0, 0.0, -0.22, 0.82], [0, -0.5, -0.4, 0.66]], ...both((s) => [M([[0.62, 0.2, 0.36, 0.3], [0.58, -0.3, 0.5, 0.26], [0.4, -0.72, 0.66, 0.17]], s)]), [[0, 0.7, 0.42, 0.44], [0, 0.42, 0.72, 0.22]]], { k: 8, th: 9 });
    // 兜の開いた所（目と口）を残して塗る
    S.layer((x) => { x.save(); const o = document.createElement('canvas'); o.width = o.height = 1000; const y = o.getContext('2d'); iron(y, helm, 1.04); y.globalCompositeOperation = 'destination-out'; path(y, H.l([[-0.6, 0.2, 0.66, 1], [-0.34, 0.24, 0.84], [-0.1, 0.12, 0.96, 1], [-0.07, -0.26, 1.06, 1], [0.07, -0.26, 1.06, 1], [0.1, 0.12, 0.96, 1], [0.34, 0.24, 0.84], [0.6, 0.2, 0.66, 1], [0.52, -0.02, 0.76], [0.2, -0.1, 0.94, 1], [0.17, -0.95, 0.9, 1], [-0.17, -0.95, 0.9, 1], [-0.2, -0.1, 0.94, 1], [-0.52, -0.02, 0.76]])); y.fill(); x.drawImage(o, 0, 0); x.restore(); const u = H.u(0, 0, 0.6), E = H.l([[-0.64, 0.24, 0.62], [-0.34, 0.3, 0.86], [-0.08, 0.18, 1.0], [0, 0.16, 1.02], [0.08, 0.18, 1.0], [0.34, 0.3, 0.86], [0.64, 0.24, 0.62]]); ink(x, E, u * 0.11, css(GD[1]), 0.6, 0.6); ink(x, E, u * 0.07, css(GD[3]), 0.6, 0.6); for (const s of [-1, 1]) { const l = H.l(M([[0.2, -0.1, 0.94], [0.18, -0.5, 0.94], [0.16, -0.94, 0.9]], s)); ink(x, l, u * 0.06, css(GD[2]), 1, 1); } }, { ol: 3.4 });
    // 兜の奥で光る目
    for (const s of [-1, 1]) { const q = H.p(0.3 * s, 0.08, 0.84), u = H.u(0, 0, 0.6); glow(S.x, q[0], q[1], u * 0.5, '#ff5a1a', 0.9); S.layer((x) => { path(x, H.l(M([[0.14, 0.02, 0.92, 1], [0.28, 0.14, 0.88], [0.46, 0.17, 0.74, 1], [0.32, 0.03, 0.84]], s))); const g = x.createRadialGradient(q[0], q[1], 0, q[0], q[1], u * 0.2); g.addColorStop(0, '#ffffe0'); g.addColorStop(0.5, '#ffc030'); g.addColorStop(1, '#ff4a10'); x.fillStyle = g; x.fill(); }, { ol: 0, sh: 0 }); }
    const g = H.p(0, 0.62, 0.92), u = H.u(0, 0.6, 0.8); S.layer((x) => { const l = H.l([[0, 0.5, 0.96], [0, 1.1, 0.72], [0, 1.52, 0.1], [0, 1.4, -0.7]]); ink(x, l, u * 0.2, css(GD[1]), 1, 1); ink(x, l, u * 0.13, css(GD[3]), 1, 1); gem(x, g[0], g[1], u * 0.12, u * 0.16, '#ff2a1a', { set: GD[4] }); }, { ol: 2.6 }); }
  // ---- 剣を肩の上へ引く手前の腕
  const A = [2.05, 6.95, -0.35], dv = V.norm([-0.62, 0.55, 0.36]), nw = V.norm(V.cross(dv, R.view())), at = (d, w = 0) => V.add(V.add(A, dv, d), nw, w), sg = R.p(...at(1, 1))[1] < R.p(...at(1))[1] ? 1 : -1;
  const s2 = W([1.02, 1.7, 0.05]), el = [2.3, 5.72, -0.35], wr = [2.1, 6.66, -0.4];
  flesh([[...s2, 0.4], [...V.add(s2, V.sub(el, s2), 0.5), 0.36], [...el, 0.27]], 0.92, seam([V.add(V.add(s2, V.sub(el, s2), 0.35), [0, -0.06, 0.36]), V.add(V.add(s2, V.sub(el, s2), 0.7), [0, -0.06, 0.34]), V.add(el, [0, 0, 0.24])], 0.05, -0.15)); paul(1, 1);
  const sword = () => {
    const bl = (l) => l.map(([d, w, c]) => [...at(d, w * sg), c || 0]), P = R.l(bl([[0.55, 0.2, 1], [1.6, 0.17], [2.5, 0.25], [3.3, 0.2], [4.3, 0, 1], [3.3, -0.2], [2.5, -0.25], [1.6, -0.17], [0.55, -0.2, 1]])), u = R.u(...A);
    plate(P, 9, FE, { gain: 1.1, ol: 4, edge: '#ffffff', ew: 2.4, tex: (X, Y, L) => (fbm(X * 0.04, Y * 0.14) - 0.5) * 0.3, deco: (x) => { ink(x, R.l([at(0.5), at(2), at(3.9)]), u * 0.1, css(FE[1]), 1, 0.2); ink(x, R.l([at(0.5, 0.02), at(2, 0.02), at(3.9, 0)]), u * 0.035, css('#ff6a3a', 0.9), 1, 0.2); } });
    { const m = form(R, [[[...at(-0.62), 0.09], [...at(0.4), 0.1]]], { k: 4 }); S.layer((x) => { paint(x, m, RD, { gain: 0.8 }); }, { ol: 3 }); for (const [a, b, w] of [[-0.8, -0.72, 0.2]]) steel([[[...at(a), w], [...at(b), w]]], 1.05, GD, { k: 4, ol: 3 }); const gd = form(R, [[[...at(0.52, 0.52), 0.1], [...at(0.42, 0.25), 0.13], [...at(0.42, -0.25), 0.13], [...at(0.52, -0.52), 0.1]]], { k: 4 }); S.layer((x) => paint(x, gd, GD, { gain: 1.05, tex: gloss(0.08) }), { ol: 3 }); }
  };
  { const fa = [[...el, 0.27], [...V.add(el, V.sub(wr, el), 0.45), 0.27], [...wr, 0.17]]; flesh([fa], 1); cuff(S, R, fa, 0.36, 0.86, FE, { gain: 1.05, w: 1.2 });
    const c = R.p(...at(-0.05)), t = R.p(...at(1)); grip(S, c, Math.atan2(t[1] - c[1], t[0] - c[0]), R.u(...A) * 0.56, R.p(...wr, 0.18), (x, m, n) => skin(x, m, n), sword, { nail: '#ffe8d8', thin: 1 }); }
  // ---- 盾：前へ突き出す（いちばん手前）
  {
    const Q = R.sub([-1.65, 4.15, 2.3], 6, 4, 0, 1), rr = 1.36, dome = (k) => 0.42 * (1 - k * k), ring = (k, n = 40) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832; return [Math.cos(a) * rr * k, Math.sin(a) * rr * k, dome(k)]; }), u = Q.u(0, 0, 0.3);
    flesh([[...W([-1.02, 1.7, 0.05]), 0.38], [-1.55, 4.5, 1.0, 0.31], [-1.55, 4.25, 1.9, 0.24]], 0.82, seam([[-1.25, 4.7, 0.75], [-1.35, 4.4, 1.2], [-1.4, 4.2, 1.7]], 0.05, -0.15));
    const P = Q.l(ring(1)), I = Q.l(ring(0.8)), J = Q.l(ring(0.3)), m = shade(solid(maskOf((x) => { path(x, P); x.fill(); }), 15), { soft: 1.8 }), m2 = shade(solid(maskOf((x) => { path(x, I); x.fill(); }), 60), { soft: 2.4 }), m3 = form(Q, [[[0, 0, 0.24, 0.32], [0, 0, 0.32, 0.29]]], { k: 5 });
    S.layer((x) => {
      paint(x, m, FE, { gain: 1.02, rim: C.rim, tex: gloss(0.1) }); path(x, I); x.lineWidth = 8; x.strokeStyle = '#08060a'; x.stroke(); paint(x, m2, RD, { gain: 0.9, rim: C.rim, tex: (X, Y) => (fbm(X * 0.03, Y * 0.03) - 0.5) * 0.3 });
      for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, p = Q.p(Math.cos(a) * rr * 0.9, Math.sin(a) * rr * 0.9, dome(0.9)); x.beginPath(); x.arc(p[0], p[1], u * 0.062, 0, 7); x.fillStyle = css(GD[1]); x.fill(); x.beginPath(); x.arc(p[0] - 1.4, p[1] - 1.4, u * 0.042, 0, 7); x.fillStyle = css(GD[4]); x.fill(); }
      // 放射する刃の文様と、金の輪
      for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2, q = (b, k) => [Math.cos(a + b) * rr * k, Math.sin(a + b) * rr * k, dome(k)], L = Q.l([[...q(-0.16, 0.36), 1], [...q(0, 0.74), 1], [...q(0.16, 0.36), 1]]); path(x, L); x.fillStyle = css(GD[2]); x.fill(); path(x, Q.l([[...q(0, 0.36), 1], [...q(0, 0.74), 1], [...q(0.16, 0.36), 1]])); x.fillStyle = css(GD[1]); x.fill(); path(x, L); x.lineWidth = 2.6; x.strokeStyle = '#1a0606'; x.stroke(); }
      for (const [k, w, c] of [[0.8, 7, GD[3]], [0.34, 9, GD[1]], [0.34, 5, GD[3]]]) { path(x, Q.l(ring(k))); x.lineWidth = w; x.strokeStyle = css(c); x.stroke(); }
      // 傷
      for (const l of [[[-0.9, 0.7], [-0.45, 0.35]], [[0.35, -0.6], [0.8, -0.85]], [[0.55, 0.75], [0.8, 0.4]], [[-0.7, -0.5], [-0.5, -0.8]]]) { const z = Q.l(l.map(([a, b]) => [a, b, dome(Math.hypot(a, b) / rr) + 0.01])); ink(x, z, 5, '#1a0406', 0.2, 0.2); ink(x, z.map((p) => [p[0] + 2, p[1] + 2]), 1.8, 'rgba(255,220,190,.85)', 0.2, 0.2); }
    }, { ol: 4.6 });
    S.layer((x) => { paint(x, m3, FE, { gain: 1.08, rim: C.rim, tex: gloss(0.12) }); }, { ol: 3.2 }); const p = Q.p(0.06, 0.02, 0.56); S.layer((x) => sigil(x, 'mars', p[0], p[1], u * 0.17, '#3a0a0a', u * 0.055), { ol: 0, sh: 0 });
  }
  return S.finish({ edge: '#ffb890', edgeA: 0.68, glow: [[470, 470, 480, '#a81c10', 0.38]] });
}
