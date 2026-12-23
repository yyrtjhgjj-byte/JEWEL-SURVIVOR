// 土の精ノーム：地面を割って這い出る、たくましい老坑夫。片手をつき、つるはしを地面へ打ち込んで体を引き上げる。割れ目から宝石が噴き出す
import { D2R, Scene, paint, path, glow, ink, css, tone, rng, lerp, lock, gem, fbm, horn, shade, solid, maskOf, curve } from './kit.js';
import { Rig, V, form, seam, cuff } from './rig.js';
import { crystal, cluster } from './crystal.js';
import { grip } from './parts.js';
import { head3, scalp } from './human.js';
import { suit, from, both, M, gloss } from './planet.js';

const RK = ['#080504', '#251a14', '#4c3a2e', '#80694e', '#c4a87c'], RD = ['#1c0406', '#701418', '#c02c26', '#f07048', '#ffd8b0'], HR = ['#2a2834', '#7c7888', '#c4c0c8', '#f4f0ec', '#ffffff', '#ffffff'], ST = ['#06080e', '#343c4a', '#7c8896', '#d0dce4', '#ffffff'], WD = ['#0c0604', '#3e2210', '#80502a', '#c4905a', '#ffe4b4'], GD = ['#1c0c02', '#7a4408', '#d89a2c', '#ffe08a', '#fffbe0'], RIM = '#ffd890';
const G = { v: ['#12042c', '#5a1ab0', '#a45af4', '#dcb0ff', '#ffffff'], g: ['#02200e', '#0c7a3c', '#34d07a', '#a8ffc8', '#ffffff'], r: ['#28020c', '#a00c30', '#f03a5a', '#ffa0a8', '#ffffff'], y: ['#281402', '#a85a06', '#f8b02a', '#ffe894', '#ffffff'], b: ['#020c30', '#1444b8', '#3a94fa', '#a8e0ff', '#ffffff'] };
export function gnome() {
  const C = { robe: ['#060a08', '#183022', '#2e5a3c', '#5c8c58', '#c0dc9c'], dark: ['#0c0604', '#3a2212', '#70482a', '#b0845a', '#f0d8b0'], trim: GD, skin: ['#260c06', '#8a4a2c', '#d08c60', '#f8cca0', '#fff4e0'], rim: RIM, tex: (X, Y) => (fbm(X * 0.09, Y * 0.09) - 0.5) * 0.14 };
  const S = new Scene(), r = rng(83), R = new Rig({ yaw: -34, pitch: 15, k: 94, c: [530, 610], at: [0, 1.3, 0], eye: 18 }), { robe, skin, flesh, palm } = suit(S, R, C);
  glow(S.x, 500, 470, 450, '#ffb84a', 0.3);
  // 放射に並ぶ岩の板と結晶。a 向き（度。0 が前、90 が体の左）・k 中心からの距離・l 長さ・up 立ち上がり
  const shard = (a, k, l, w, up, col, o) => { const s = Math.sin(a * D2R), c = Math.cos(a * D2R); return [[s * k, -0.35, c * k], [s * (k + l * (1 - up)), -0.35 + l * up, c * (k + l * (1 - up))], w, col, o]; };
  // ---- 飛び散る石くれと宝石（体より先に）
  S.layer((x) => { for (let i = 0; i < 26; i++) { const a = (-165 + r() * 150) * D2R, k = 330 + r() * 130, px = 500 + Math.cos(a) * k, py = 560 + Math.sin(a) * k * 0.98, q = 4 + r() ** 2 * 13, n = 5, ph = r() * 6; const P = Array.from({ length: n }, (_, j) => { const b = ph + j / n * 6.283, m = q * (0.7 + r() * 0.5); return [px + Math.cos(b) * m, py + Math.sin(b) * m]; }), col = i % 4 === 0 ? G['vgryb'[i % 5]] : RK; x.beginPath(); P.forEach((p) => x.lineTo(...p)); x.closePath(); const g = x.createLinearGradient(px - q, py - q, px + q, py + q); g.addColorStop(0, css(col[3])); g.addColorStop(0.5, css(col[2])); g.addColorStop(1, css(col[1])); x.fillStyle = g; x.fill(); } }, { ol: 2.6, sh: 0 });
  // ---- 奥の割れ目：大きな結晶と岩
  cluster(S, R, [shard(165, 1.3, 3.9, 0.42, 0.86, G.v), shard(140, 1.5, 3.4, 0.4, 0.8, G.b), shard(-170, 1.4, 3.1, 0.36, 0.8, G.v), shard(115, 1.7, 3.0, 0.38, 0.72, G.g), shard(-140, 1.6, 2.9, 0.36, 0.76, G.r), shard(92, 2.0, 2.3, 0.34, 0.62, G.y), shard(-112, 1.8, 2.5, 0.34, 0.66, G.y), shard(152, 2.2, 2.3, 0.3, 0.6, G.g), shard(-155, 2.2, 2.0, 0.28, 0.6, G.b)], { lum: 0.0 });
  { const p = R.p(0, 0.4, -0.6); glow(S.x, p[0], p[1], 260, '#c88aff', 0.35); }
  const rocks = (list, g) => S.layer((x) => { for (const e of list.sort((p, q) => R.p(...p[0])[3] - R.p(...q[0])[3])) crystal(x, R, e[0], e[1], e[2], RK, { rock: 1, blunt: 0.9, t0: 0.12, t1: 0.86, n: 5, lum: g, ...e[4] }); }, { ol: 3.4 });
  rocks([178, 150, 122, 96, -150, -122, -98].map((a, i) => shard(a, 1.9, 1.5 + (i % 3) * 0.3, 0.56, 0.42 + (i % 2) * 0.14)), -0.1);
  // ---- 胴：毛織りの上着と革の胴着
  const T = R.sub([0.05, 0.15, 0.0], 0, -14, 4, 1.06), W = from(R, T), LT = C.dark;
  S.torso = T.u(0, 0.8, 0.2) * 1.62;
  const s1 = W([-1.05, 1.62, 0.05]), s2 = W([1.05, 1.62, 0.05]), H = R.sub(W([-0.03, 2.28, 0.5]), 2, 12, -4, 0.58);
  // つるはし：刃の中心 E、柄の向き dv
  const E = [-2.5, 0.72, 2.3], dv = V.norm([0.1, 1, -0.42]), nw = V.norm(V.cross(dv, R.view())), at = (d, w = 0) => V.add(V.add(E, dv, d), nw, w), h1 = at(1.72), e1 = [-2.15, 1.3, 0.75], w1 = V.add(h1, V.norm(V.sub(e1, h1)), 0.36);
  // ---- 奥の腕（体の右）：柄を握って体を引き上げる
  flesh([[...e1, 0.29], [...V.add(e1, V.sub(w1, e1), 0.4), 0.29], [...w1, 0.175]], 0.9, seam([[-2.5, 1.6, 1.1], [-2.6, 1.95, 1.4]], 0.05, -0.08));
  { const m = form(R, [[[...s1, 0.46], [...V.add(s1, V.sub(e1, s1), 0.55), 0.4], [...e1, 0.36]]], { k: 8, bumps: [0.3, 0.55, 0.8].flatMap((t) => { const p = V.add(s1, V.sub(e1, s1), t); return seam([V.add(p, [-0.3, 0.3, 0.2]), V.add(p, [-0.05, 0.05, 0.42]), V.add(p, [0.1, -0.35, 0.3])], 0.06, -0.12); }) }); S.layer((x) => paint(x, m, C.robe, { gain: 0.84, rim: RIM, tex: (X, Y) => ((X + Y * 2) % 6 < 2 ? -0.04 : 0.02) })); const b = [[...V.add(s1, V.sub(e1, s1), 0.7), 0.38], [...e1, 0.37], [...V.add(e1, V.sub(w1, e1), 0.25), 0.33]]; cuff(S, R, b, 0.4, 0.8, LT, { gain: 0.9, w: 1.06 }); }
  const pick = () => {
    { const m = form(R, [[[...at(-0.25), 0.125], [...at(1.2, 0.03), 0.115], [...at(2.75), 0.13], [...at(2.86), 0.12]]], { k: 4 }); S.layer((x) => paint(x, m, WD, { gain: 1.05, rim: RIM, tex: (X, Y) => (fbm(X * 0.16 + Y * 0.03, Y * 0.03) - 0.5) * 0.5 }), { ol: 3.8 }); }
    // 刃：柄に直角の弓なり。片方の先は地面に食い込む
    const P = (w, d, q) => [...at(d, w), q], m = form(R, [[P(-1.5, -0.5, 0.03), P(-1.05, -0.16, 0.1), P(-0.45, 0.06, 0.17), P(0, 0.1, 0.21), P(0.45, 0.06, 0.17), P(1.05, -0.18, 0.11), P(1.5, -0.54, 0.04)]], { k: 5, bumps: seam([V.add(at(-0.08, -1.3), [0, 0, 0.1]), V.add(at(0.14, 0), [0, 0, 0.2]), V.add(at(-0.08, 1.3), [0, 0, 0.1])], 0.05, 0.08) }); S.layer((x) => paint(x, m, ST, { gain: 1.08, rim: RIM, tex: (X, Y, L) => gloss(0.07)(X, Y, L) + (fbm(X * 0.03, Y * 0.1) - 0.5) * 0.3 }), { ol: 4.2 });
    { const q = form(R, [[[...at(-0.1), 0.23], [...at(0.32), 0.21]]], { k: 4 }); S.layer((x) => { paint(x, q, GD, { gain: 0.95, tex: gloss(0.08) }); }, { ol: 3.2 }); }
  };
  { const c = R.p(...h1), t = R.p(...at(2.7)); grip(S, c, Math.atan2(t[1] - c[1], t[0] - c[0]), R.u(...h1) * 0.66, R.p(...w1, 0.18), (x, m, n) => skin(x, m, n * 0.95), pick, { nail: '#f0d0b0' }); }
  { const m = form(T, [[[0, -0.5, 0, 0.8], [0, 0.4, 0.08, 0.86], [0, 1.1, 0.08, 0.86], [0, 1.6, 0.0, 0.7]], ...both((s) => [M([[0.45, 1.6, 0.05, 0.5], [0.98, 1.62, 0.05, 0.46]], s)]), [[0, 1.75, 0.15, 0.48], [0, 2.1, 0.35, 0.42]]], { k: 13, th: 12, bumps: both((s) => [...seam(M([[0.85, 1.7, 0.4], [0.72, 1.0, 0.66], [0.7, 0.1, 0.6]], s), 0.06, -0.14), ...seam(M([[1.0, 1.3, 0.35], [0.9, 0.7, 0.4], [0.86, 0.0, 0.3]], s), 0.06, 0.12)]) }); S.layer((x) => paint(x, m, C.robe, { gain: 0.98, rim: RIM, tex: (X, Y) => ((X + Y * 2) % 6 < 2 ? -0.04 : 0.02) }));
    // 革の胴着：前が開き、金の鋲と紐
    const vest = (s, g) => robe([[0.16, 1.72, 0.7, 1], [0.6, 1.95, 0.4], [0.98, 1.95, 0.1, 1], [1.08, 1.35, 0.35], [1.0, 0.6, 0.45], [0.98, -0.4, 0.4, 1], [0.12, -0.4, 0.95, 1], [0.1, 0.7, 1.02]].map((q) => { const v = W([q[0] * s, q[1], q[2]]); return q[3] ? [...v, 1] : v; }), [[[W([0.62 * s, 1.7, 0.6]), W([0.56 * s, 0.9, 0.86]), W([0.6 * s, -0.2, 0.8])], 14, 18]], g, { cols: LT, tex: 1 }); vest(-1, 0.86); vest(1, 1.02); }
  // ---- 後ろの髪と耳
  scalp(S, H, HR, [[106, 16, 1.8, 0.5, 0.36], [92, 14, 1.5, 0.42, 0.5]], { arc: [-50, 230], wind: [0.5, -0.8], up: 0.1, out: 0.6, back: 0.2, curl: 0.4, wave: 1.3, seed: 6, line: '#3a3644', lw: 1.7 });
  const ear = (s, g) => { const m = form(H, [[[0.78 * s, 0.0, 0.0, 0.17], [1.04 * s, 0.1, -0.12, 0.2], [1.36 * s, 0.34, -0.3, 0.07]]], { k: 4, bumps: seam([[0.86 * s, 0.02, 0.16], [1.08 * s, 0.14, 0.06], [1.26 * s, 0.28, -0.14]], 0.06, -0.14) }); S.layer((x) => paint(x, m, C.skin, { gain: g, rim: RIM }), { ol: 3.2 }); };
  ear(-1, 0.84);
  // ---- 頭
  const h = head3(S, H, { cols: C.skin, eyes: 'open', eye: ['#ffffff', '#ffd23a', '#a85a04'], brow: 5, bushy: HR, angry: 1.0, old: true, nose: 1.75, shadow: '#7a3420', glow: 0.8, rim: C.rim, tex: C.tex });
  // 鼻と頬の赤み
  S.layer((x) => { for (const [a, b, c, q, al] of [[0, -0.16, 1.06, 0.2, 0.42], [-0.42, -0.14, 0.66, 0.24, 0.3], [0.42, -0.14, 0.66, 0.24, 0.3]]) { const p = H.p(a, b, c), g = x.createRadialGradient(p[0], p[1], 0, p[0], p[1], h.u * q); g.addColorStop(0, `rgba(224,60,40,${al})`); g.addColorStop(1, 'rgba(224,60,40,0)'); x.fillStyle = g; x.fillRect(p[0] - h.u, p[1] - h.u, h.u * 2, h.u * 2); } }, { ol: 0, sh: 0 });
  const beard = (n, l, w, lum, dy, vx) => S.layer((x) => { for (const i of Array.from({ length: n }, (_, k) => k).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2))) { const t = i / (n - 1) * 2 - 1, a = [t * 0.66, -0.4 - (1 - t * t) * 0.28 + dy, 0.2 + (1 - t * t) * 0.58], d = H.d(a, [t * 0.55 + vx, -1, 0.05]), u = H.u(...a); lock(x, d[0], d[1], d[2] * D2R, u * (l * 0.6 + (1 - t * t) * l * 0.5), u * w, -0.35 - t * 0.35, HR, { root: 1, lum: lum + (i % 3) * 0.05, seed: i + 30, wave: 1.7, lw: 1.8, line: '#4a4654' }); } }, { ol: 2.4, sh: 0.6, shB: 5 });
  beard(15, 2.2, 0.44, 0.4, 0, 0.04); beard(11, 1.5, 0.36, 0.56, 0.1, 0.02);
  S.layer((x) => { for (const s of [-1, 1]) for (const [k, l] of [[0, 1], [0.12, 0.76]]) { const P = H.l([[0.04 * s, -0.34 - k * 0.3, 1.04], [0.34 * s, -0.36 - k, 0.94], [0.68 * s * l, -0.62 - k, 0.72], [0.92 * s * l, -0.5 - k, 0.5]]), u = h.u; ink(x, P, u * 0.22, css(HR[1]), 0.7, 0); ink(x, P, u * 0.17, css(HR[3]), 0.7, 0); for (const o of [-0.04, 0.03]) ink(x, P.map((p) => [p[0], p[1] + u * o]), u * 0.022, css(HR[1]), 0.4, 0); } }, { ol: 1.8, sh: 0.5, shB: 4 });
  ear(1, 1.04);
  // ---- 赤いとんがり帽：先が後ろへ折れて垂れる
  { const m = form(H, [[[0, 1.16, -0.1, 0.78], [0, 1.4, -0.18, 0.72], [0.06, 1.86, -0.36, 0.56], [0.3, 2.36, -0.68, 0.4], [0.86, 2.62, -1.0, 0.27], [1.46, 2.36, -1.24, 0.17], [1.74, 1.92, -1.3, 0.07]]], { k: 9, th: 11, bumps: [...seam([[-0.6, 1.36, 0.36], [0, 1.5, 0.56], [0.62, 1.46, 0.2]], 0.07, -0.14), ...seam([[-0.42, 1.9, 0.1], [0.1, 1.98, 0.22], [0.58, 1.84, -0.2]], 0.07, -0.15), ...seam([[0.0, 2.42, -0.3], [0.36, 2.24, -0.36], [0.6, 2.12, -0.6]], 0.06, -0.14), ...seam([[0.62, 2.82, -0.7], [0.82, 2.54, -0.7], [0.8, 2.34, -0.9]], 0.06, -0.12)] }); S.layer((x) => paint(x, m, RD, { gain: 1.02, rim: RIM, tex: (X, Y) => ((X * 2 + Y) % 6 < 2 ? -0.045 : 0.02) + (fbm(X * 0.05, Y * 0.05) - 0.5) * 0.14 }), { ol: 4 });
    const l = H.l([[-0.86, 0.66, 0.0], [-0.56, 0.68, 0.52], [0, 0.7, 0.76], [0.56, 0.68, 0.52], [0.9, 0.66, -0.04]]), u = h.u, g = H.p(0, 0.72, 0.84); S.layer((x) => { ink(x, l, u * 0.36, css(LT[0]), 1, 1); ink(x, l, u * 0.31, css(LT[2]), 1, 1); ink(x, l.map((p) => [p[0], p[1] - u * 0.09]), u * 0.06, css(LT[3]), 1, 1); const c = curve(l, 10); for (let i = 1; i < 10; i++) { if (i === 5) continue; const p = c[Math.round(i / 10 * (c.length - 1))]; x.beginPath(); x.arc(p[0], p[1], u * 0.05, 0, 7); x.fillStyle = css(GD[3]); x.fill(); } gem(x, g[0], g[1], u * 0.16, u * 0.2, '#2ae07a', { set: GD[3] }); }, { ol: 3 }); }
  // ---- 手前の割れ目：岩の板が体のまわりでめくれる
  { const p = R.p(0, 0.0, 1.3); glow(S.x, p[0], p[1], 210, '#ffd070', 0.55); }
  rocks([72, 48, 24, 0, -24, -48, -74].map((a, i) => shard(a, 1.25, 1.35 + (i % 3) * 0.3, 0.58, 0.26 + (i % 2) * 0.14)), 0.02);
  cluster(S, R, [shard(60, 1.7, 1.5, 0.24, 0.62, G.r), shard(36, 1.75, 1.2, 0.2, 0.6, G.y), shard(12, 1.8, 1.5, 0.25, 0.6, G.v), shard(-12, 1.8, 1.0, 0.18, 0.56, G.g), shard(-34, 1.7, 1.2, 0.2, 0.62, G.b), shard(78, 2.0, 1.1, 0.2, 0.5, G.b)], { lum: 0.04 });
  rocks([84, 60, 34, 8, -18, -44, -66].map((a, i) => shard(a, 2.35, 1.0 + (i % 2) * 0.4, 0.5, 0.12 + (i % 3) * 0.05)), 0.05);
  // ---- 手前の腕：地面に手をつく
  { const e2 = [2.25, 1.2, 0.85], w2 = [2.0, 0.62, 1.75], m = form(R, [[[...s2, 0.5], [...V.add(s2, V.sub(e2, s2), 0.55), 0.42], [...e2, 0.38]]], { k: 8, bumps: [0.25, 0.5, 0.75].flatMap((t) => { const p = V.add(s2, V.sub(e2, s2), t); return seam([V.add(p, [-0.2, 0.36, 0.2]), V.add(p, [0.12, 0.1, 0.44]), V.add(p, [0.1, -0.35, 0.36])], 0.06, -0.12); }) });
    palm([1.98, 0.4, 1.95], [-8, -10, 0], 0.72, { spread: 15, curl: 22, side: 1, len: 0.92, thin: 1.12 }, 1.02); flesh([[...e2, 0.3], [...V.add(e2, V.sub(w2, e2), 0.4), 0.31], [...w2, 0.2]], 1.04, seam([[2.5, 1.1, 1.2], [2.25, 0.8, 1.6]], 0.05, -0.08)); S.layer((x) => paint(x, m, C.robe, { gain: 1.04, rim: RIM, tex: (X, Y) => ((X + Y * 2) % 6 < 2 ? -0.04 : 0.02) })); cuff(S, R, [[...V.add(s2, V.sub(e2, s2), 0.7), 0.4], [...e2, 0.39], [...V.add(e2, V.sub(w2, e2), 0.25), 0.34]], 0.4, 0.8, LT, { gain: 1.05, w: 1.06 }); }
  return S.finish({ edge: '#ffe0a8', edgeA: 0.68, glow: [[500, 500, 480, '#8a5a1a', 0.4]] });
}
