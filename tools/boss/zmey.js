// ズメイ：三つ首の竜。四つ足の獣の体で座り（ビリービンの 1912 年の絵。民衆版画の決まりは「矢じりの長い尾と、かぎ爪の足」）、氷（左）・炎（中）・雷（右）の首が扇のように広がる。
// コマ 0 首 3 本、1 氷の首が落ちた、2 炎の首だけ。落ちる首は zmeyhead（0 氷・1 雷）
import { D2R, W, Scene, paint, path, horn, glow, css, tone, clamp, lerp, rng, curve, scales } from './kit.js';
import { Rig, V, form, seam } from './rig.js';
import { scaly, spikes } from './parts.js';
import { dragonHead, dragonWing, drakeFoot, plates } from './dragon.js';

const SC = ['#010605', '#04201c', '#0c4a3c', '#2c8c68', '#a4ecc0'], BL = ['#160e06', '#5a4220', '#b0925a', '#ecd9a0', '#fffdf0'], WG = ['#020807', '#06261f', '#125044', '#2c9470', '#b4f4d0'], RIM = '#8affd0';
// 首ごと：骨（付け根 → 頭の後ろ）、頭の向き、角・目・口の奥の色、切れる所（骨の上の位置）
const NECK = [
  { id: 'ice', b: [[-0.7, 6.0, 0.9, 1.05], [-2.0, 6.7, 1.1, 0.8], [-3.3, 7.7, 1.0, 0.64], [-4.1, 8.9, 1.1, 0.55], [-4.5, 9.7, 1.7, 0.5], [-4.75, 9.5, 2.4, 0.46]], at: [-4.8, 9.35, 2.5], rot: [-46, -16, -6], cols: ['#02060a', '#08283a', '#145a78', '#4aa8c8', '#d8f8ff'], horns: ['#0c2030', '#3a7898', '#a8e4f8', '#ffffff'], eye: ['#ffffff', '#8aecff', '#1a7ad0'], breath: ['#ffffff', '#8fe8ff', '#1f6ab8', '#04101c'], hot: '#6fdcff', jaw: 30 },
  { id: 'bolt', b: [[0.7, 6.0, 0.9, 1.05], [2.1, 6.5, 1.1, 0.8], [3.5, 7.3, 1.0, 0.64], [4.4, 8.4, 1.0, 0.55], [4.75, 9.15, 1.6, 0.5], [4.8, 8.95, 2.3, 0.46]], at: [4.85, 8.8, 2.4], rot: [62, -14, 6], cols: ['#070503', '#2c2408', '#665614', '#b8a03a', '#fff6c0'], horns: ['#1c1404', '#8a6a18', '#ffd84a', '#ffffff'], eye: ['#ffffff', '#fff06a', '#b88a00'], breath: ['#ffffff', '#fff07a', '#8a62e8', '#120820'], hot: '#ffe95a', jaw: 32 },
  { id: 'fire', b: [[0.05, 6.4, 0.85, 1.36], [0.5, 7.7, 1.0, 0.92], [0.95, 9.1, 0.8, 0.72], [0.8, 10.6, 0.7, 0.6], [0.3, 11.6, 1.3, 0.54], [0.0, 11.5, 2.1, 0.5]], at: [-0.05, 11.35, 2.2], rot: [-20, -16, 0], cols: ['#080202', '#34100a', '#7c2a14', '#cc6030', '#ffd0a0'], horns: ['#120806', '#5a2c18', '#e89a40', '#fff2c0'], eye: ['#fffff0', '#ffd040', '#ff5a00'], breath: ['#fffbd8', '#ffb030', '#c83404', '#2a0602'], hot: '#ff8a2a', jaw: 34 },
];
const CUT = 0.36;
const rig = () => new Rig({ yaw: -16, pitch: 9, k: 55, c: [500, 640], at: [0, 4.6, 0], eye: 22 });

const rgb = (v) => [1, 3, 5].map((k) => parseInt(v.slice(k, k + 2), 16));
// 付け根は体の色、先へ行くほど首の色。l は骨の点（紙の上）、from・to は骨のどこからどこまでか
function tint(N, pts, from, to) {
  const T = Array.from({ length: 13 }, (_, i) => SC.map((v, j) => { const a = rgb(v), b = rgb(N.cols[j]); return a.map((c, k) => lerp(c, b[k], i / 12)); })), n = pts.length - 1;
  return (X, Y) => { let bd = 1e9, bt = 0; for (let i = 0; i <= n; i += 3) { const p = pts[i], d = (p[0] - X) ** 2 + (p[1] - Y) ** 2; if (d < bd) { bd = d; bt = i / n; } } return T[Math.round(clamp((lerp(from, to, bt) - 0.22) / 0.55) * 12)]; };
}
const nape = (R, l, N, from = 0, to = 1) => { const n = Math.round(14 * (to - from)); return spikes(R, l, Array.from({ length: n }, (_, i) => [0.05 + (i / n) * 0.9, 0, 0.7 - 0.22 * lerp(from, to, i / n), 0.135]), { cols: N.horns, ref: [0, 0.45, -0.9], ribs: 0, lum: 0.08, lean: 0.7 }); };
// 首と頭。from・to は骨のどこからどこまで描くか
function neck(S, R, N, from = 0, to = 1) {
  const c = curve(N.b, 10), n = c.length - 1, l = c.slice(Math.round(from * n), Math.round(to * n) + 1), pts = l.map((q) => R.p(...q)), sp = nape(R, l, N, from, to);
  sp.back(S);
  const side = [0.62, -0.62].flatMap((k) => seam(l.filter((_, i) => i % 8 === 0).map((q) => V.add(q.slice(0, 3), [k * q[3], 0, q[3] * 0.6])), 0.08, -0.14));
  scaly(S, form(R, [l], { k: 9, th: 9, bumps: side }), tint(N, pts, from, to), { rim: RIM, size: 8.5, ol: 3.8, over: (x, f) => plates(x, R, f, l, [N.id === 'ice' ? -0.2 : 0.2, -0.35, 0.92], 40, Math.round(26 * (to - from)), BL, { gain: 0.92, rim: RIM }) });
  sp.front(S);
  if (to === 1) return head(S, R, N);
}
function head(S, R, N) {
  const H = R.sub(N.at, ...N.rot, 0.92), g = H.p(0, 0, 0.6);
  glow(S.x, g[0], g[1], 130, N.hot, 0.3);
  const { J } = dragonHead(S, H, { cols: N.cols.map((_, i) => tone(N.cols, Math.min(1, i * 0.25 + (i ? 0.05 : 0)))), under: BL, horns: N.horns, eye: N.eye, jaw: N.jaw, rim: RIM, breath: N.breath, glow: 0.55, size: 6.4 });
  const m = H.p(0, -0.45, 1.7), u = H.u(0, 0, 1.4), r = rng(N.b[1][0] * 10 + 60);
  glow(S.x, m[0], m[1], u * 1.1, N.hot, 0.55); glow(S.x, m[0], m[1], u * 0.45, '#ffffff', 0.4);
  // 首ごとのしるし：あごの下のつらら・口からほとばしる稲妻
  if (N.id === 'ice') S.layer((x) => { for (const [z, k, w] of [[1.62, 40, 5.4], [1.32, 22, 4], [1.02, 34, 5], [0.72, 17, 3.6], [0.4, 27, 4.6]]) { const p = J.p(0.02, -0.2, z); horn(x, [[p[0], p[1] - 3], [p[0] + 1, p[1] + k * 0.5], [p[0] - 1, p[1] + k]], w, ['#1a5a80', '#7ad4f4', '#e0fbff', '#ffffff'], { lw: 1.6, lum: 0.2 }); } }, { ol: 1.4, sh: 0 });
  if (N.id === 'bolt') { const x = S.x; x.save(); x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { let q = [m[0] + (r() - 0.5) * 20, m[1] + (r() - 0.5) * 10]; const a = r() * 6.3; x.beginPath(); x.moveTo(...q); for (let j = 0; j < 5; j++) { q = [q[0] + Math.cos(a) * 15 + (r() - 0.5) * 22, q[1] + Math.sin(a) * 15 + (r() - 0.5) * 22]; x.lineTo(...q); } x.strokeStyle = 'rgba(255,230,90,.55)'; x.lineWidth = 6; x.stroke(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 2; x.stroke(); } x.restore(); }
  return m;
}
// 切り口：骨の芯と、首の色の光
function stump(S, R, N) {
  const c = curve(N.b, 10), i = Math.round(CUT * (c.length - 1)), q = c[i], ax = V.norm(V.sub(c[i + 1], c[i - 1])), p = R.p(...q), e = R.p(...V.add(q.slice(0, 3), ax, 0.5)), an = Math.atan2(e[1] - p[1], e[0] - p[0]), w = R.u(...q.slice(0, 3)) * q[3];
  glow(S.x, p[0], p[1], w * 3.2, N.hot, 0.5);
  S.layer((x) => { x.save(); x.translate(p[0], p[1]); x.rotate(an); const r = rng(9);
    x.beginPath(); for (let k = 0; k <= 22; k++) { const a = k / 22 * 6.283, d = 1 + (k % 2 ? 0.13 : -0.05) + r() * 0.06; x.lineTo(Math.cos(a) * w * 0.52 * d, Math.sin(a) * w * 1.02 * d); } x.closePath(); const g = x.createRadialGradient(0, 0, 0, 0, 0, w); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, N.hot); g.addColorStop(0.75, css(tone(N.cols, 0.35))); g.addColorStop(1, '#10060a'); x.fillStyle = g; x.fill();
    x.beginPath(); x.ellipse(0, 0, w * 0.17, w * 0.32, 0, 0, 7); x.fillStyle = '#f4ecd8'; x.fill(); x.lineWidth = 3; x.strokeStyle = '#2a1a14'; x.stroke(); x.restore(); }, { ol: 3, sh: 0 });
  glow(S.x, p[0], p[1], w * 1.4, N.hot, 0.6);
}

export function zmey(f = 0) {
  const S = new Scene(), R = rig(), [ICE, BOLT, FIRE] = NECK, VN = [0, -0.35, 0.94], HN = ['#0a0c08', '#4a4630', '#b8a878', '#fff8dc'];
  const skin = (x, m, g = 1) => { paint(x, m, SC, { gain: g * 0.7, rim: RIM }); scales(x, m, { size: 6, gap: 5.6, cols: () => SC, dir: m.dir, rim: RIM, gain: g }); };
  glow(S.x, 500, 470, 480, '#1fae84', 0.34);
  // ---- 翼：首の後ろへ、左右に高く
  dragonWing(S, [440, 520], [318, 392], [262, 240], [[[250, 100], [196, 26]], [[140, 130], [52, 104]], [[90, 240], [16, 262]], [[110, 350], [34, 430]], [[190, 440], [104, 580]]], [410, 610], WG, SC, { lum: 0.36, d: 1, rim: RIM, claw: HN, seed: 11 });
  dragonWing(S, [566, 520], [690, 400], [742, 246], [[[756, 104], [812, 30]], [[868, 136], [950, 112]], [[914, 246], [984, 270]], [[894, 356], [968, 440]], [[812, 446], [898, 588]]], [596, 610], WG, SC, { lum: 0.42, d: -1, rim: RIM, claw: HN, seed: 4 });
  // ---- 尾：腰の後ろから右の外へ回って立ち、先は矢じり
  const T = [[0.4, 1.9, -2.6, 1.3], [2.2, 1.2, -3.3, 1.08], [4.2, 0.75, -2.7, 0.86], [5.5, 0.6, -1.2, 0.68], [6.1, 1.0, 0.2, 0.52], [6.35, 2.1, 0.7, 0.38], [6.05, 3.4, 0.5, 0.26], [5.75, 4.3, 0.3, 0.17]];
  { const l = R.l([[5.72, 4.0, 0.3], [6.62, 4.05, 0.3, 1], [5.95, 4.75, 0.25], [5.35, 6.0, 0.2, 1], [5.2, 4.7, 0.25], [4.72, 3.85, 0.3, 1], [5.72, 4.0, 0.3]].map((q) => q)), sp = spikes(R, T, Array.from({ length: 19 }, (_, i) => [0.06 + i * 0.045, 0, 0.6 - i * 0.018, 0.14 - i * 0.003]), { cols: HN, ref: [0.2, 1, 0], ribs: 0, lum: 0.04, lean: 0.6 });
    S.layer((x) => { path(x, l); const a = R.p(4.8, 4, 0.3), b = R.p(6.5, 5, 0.3), g = x.createLinearGradient(a[0], a[1], b[0], b[1]); [HN[3], HN[2], HN[1], HN[0]].forEach((c, i) => g.addColorStop([0, 0.35, 0.75, 1][i], c)); x.fillStyle = g; x.fill(); const m = R.l([[5.72, 4.0, 0.3], [5.6, 5.0, 0.25], [5.35, 6.0, 0.2]]); x.beginPath(); m.forEach((q) => x.lineTo(q[0], q[1])); x.lineWidth = 5; x.strokeStyle = HN[0]; x.stroke(); x.lineWidth = 1.8; x.strokeStyle = HN[3]; x.stroke(); }, { ol: 3.2 });
    sp.back(S); scaly(S, form(R, [T], { k: 9, th: 10 }), SC, { rim: RIM, size: 9, gain: 0.8, ol: 4 }); sp.front(S); }
  if (f < 1) neck(S, R, ICE); else { neck(S, R, ICE, 0, CUT); stump(S, R, ICE); }
  if (f < 2) neck(S, R, BOLT); else { neck(S, R, BOLT, 0, CUT); stump(S, R, BOLT); }
  // ---- 体：真ん中の首は、胴とひと続き（下から上へ）。蛇腹はのどから腹の真ん中だけで、肩との間に鱗の帯を残す
  const up = curve(FIRE.b, 10), trunk = [[0, 1.6, -1.9, 1.7], [0, 2.6, -1.1, 1.9], [0, 3.9, -0.2, 1.88], [0, 5.2, 0.55, 1.78], ...FIRE.b];
  const foot = (at, yaw, k, g) => drakeFoot(S, R, at, yaw, k, skin, { cols: HN, gain: g });
  // 後ろ足：座って左右へ張り出した太もも
  const hind = (s) => { const A = [[1.5 * s, 2.2, -1.5, 1.42], [2.75 * s, 2.2, -0.3, 1.24], [3.15 * s, 1.1, 0.4, 0.84], [2.95 * s, 0.7, 0.3, 0.6]], g = s > 0 ? 0.92 : 0.84;
    scaly(S, form(R, [A], { k: 10, th: 10, bumps: [...seam([[2.0 * s, 3.5, -0.6], [3.1 * s, 3.1, 0.3], [3.7 * s, 2.0, 0.7]], 0.17, -0.22), ...seam([[1.9 * s, 3.0, 0.1], [2.8 * s, 2.5, 0.9], [3.2 * s, 1.6, 1.3]], 0.14, -0.18)] }), SC, { rim: RIM, size: 9.4, gain: g, ol: 4 }); foot([3.15 * s, 0.5, 0.7], 26 * s, 1.0, g); };
  hind(-1); hind(1);
  { const nk = nape(R, up, FIRE); nk.back(S);
    // 胸の筋・あばら
    const rib = [4.6, 3.7, 2.8].flatMap((y) => [-1, 1].flatMap((s) => seam([[1.75 * s, y + 0.5, 0.3], [1.65 * s, y, 1.1], [1.15 * s, y - 0.4, 1.6]], 0.14, -0.2)));
    scaly(S, form(R, [trunk], { k: 11, th: 13, bumps: [...rib, ...[0.62, -0.62].flatMap((k) => seam(up.filter((_, i) => i > 6 && i % 8 === 0).map((q) => V.add(q.slice(0, 3), [k * q[3], 0, q[3] * 0.6])), 0.08, -0.14))] }), tint(FIRE, up.map((q) => R.p(...q)), 0, 1), { rim: RIM, size: 9.6, ol: 4, over: (x, m) => plates(x, R, m, trunk, [0.1, -0.35, 0.94], 27, 42, BL, { gain: 0.98, rim: RIM }) });
    nk.front(S); }
  // 前足：脇腹の肩から、まっすぐ下りて踏ん張る太い柱
  const fore = (s) => { const X = s < 0 ? -2.62 : 2.15, A = [[X, 5.2, 0.15, 0.92], [X + 0.3 * s, 4.2, 0.2, 0.86], [X + 0.2 * s, 3.0, 0.65, 0.62], [X, 1.9, 1.3, 0.5], [X, 1.2, 1.5, 0.52]], g = s > 0 ? 1 : 0.92;
    scaly(S, form(R, [A], { k: 9, th: 10, bumps: [...seam([[X - 0.2 * s, 6.0, 0.8], [X + 0.5 * s, 5.2, 1.0], [X + 0.75 * s, 4.1, 0.9]], 0.15, -0.22), ...seam([[X - 0.3 * s, 5.2, 1.1], [X + 0.15 * s, 4.4, 1.2], [X + 0.3 * s, 3.5, 1.2]], 0.13, -0.18), ...seam([[X + 0.45 * s, 3.2, 1.1], [X + 0.3 * s, 2.5, 1.6], [X + 0.2 * s, 1.8, 1.85]], 0.1, -0.14)] }), SC, { rim: RIM, size: 8.8, gain: g, ol: 4 });
    foot([X, 0.72, 1.8], 8 * s, 1.2, g); };
  fore(-1); fore(1);
  // ---- 真ん中の頭
  const m = head(S, R, FIRE);
  return S.finish({ fit: false, edge: '#b8ffe0', edgeA: 0.75, glow: [[500, 470, 480, '#0c8a66', 0.34], [m[0], m[1], 170, '#ff7a20', 0.45]] });
}
// 落ちる首：切れた所から先
export function zmeyhead(f = 0) {
  const S = new Scene(), N = NECK[f], R = rig(), m = neck(S, R, N, CUT, 1);
  return S.finish({ edge: '#b8ffe0', edgeA: 0.75, glow: [[500, 500, 330, N.hot, 0.3]] });
}
// 口の位置（画像の幅を 1 とした位置）。duel.js の MOUTHS に写す
export const zmeyMouths = () => { const R = rig(); return NECK.map((N) => { const p = R.sub(N.at, ...N.rot, 0.92).p(0, -0.45, 1.9); return [N.id, +(p[0] / W).toFixed(3), +(p[1] / W).toFixed(3)]; }); };
