// ラードーン：黄金の林檎の木に巻きつく、百の頭の大蛇。手足も翼もない（像の記録は「林檎の木にとぐろを巻く竜」）。
// 背は炎の色、背すじは暗く（『アルゴナウティカ』）、ギリシアの壺絵の大蛇にならって、とさかとあごひげを付ける。
// コマ 0 番人、1 百の首が目を覚ます、2 夜空の色になり、体に星が灯る（りゅう座）。
// 伸びて噛みつく首（真上から）は ladonneck（首の帯。横は端がつながる）と ladonhead（頭）。0 ふだん・1 星の色
import { D2R, W, Scene, paint, horn, glow, css, tone, lerp, clamp, rng, curve, fbm } from './kit.js';
import { Rig, V, form, seam } from './rig.js';
import { scaly, spikes } from './parts.js';
import { dragonHead, plates } from './dragon.js';
import { above, wrap } from './fafnir.js';

const SC = ['#0a0203', '#3c0a08', '#982812', '#e0642a', '#ffd2a2'], BL = ['#1a0e06', '#74501e', '#d0a04c', '#f6e0a0', '#fffdf0'], CR = ['#02100f', '#0a4644', '#1c8f88', '#66dcc8', '#e4fff4'], RIM = '#ffb070';
const NS = ['#02030c', '#0a1138', '#1d2e7e', '#4c6cd4', '#ccdeff'], NB = ['#04071a', '#1c2f66', '#5a80c8', '#b4d4ff', '#ffffff'], NC = ['#0a0620', '#38208a', '#7a5ae0', '#c0a8ff', '#fbf4ff'], NR = '#9ac0ff';
const BARK = ['#060403', '#1e1510', '#40301f', '#6e573a', '#b09a70'], LEAF = ['#03100a', '#0f3c28', '#1f7044', '#46a45a', '#b0ec86'], NLEAF = ['#03060f', '#0e2044', '#1f3f78', '#3e6cb4', '#a4ccff'];
const APPLE = ['#3a1c02', '#a86408', '#f2b42a', '#ffe88a', '#fffff0'];
const rig = () => new Rig({ yaw: 0, pitch: 8, k: 50, c: [500, 640], at: [0, 5, 0], eye: 26 });

// 黄金の林檎
export function apple(x, px, py, r, lit = 0) {
  x.save(); x.translate(px, py);
  x.beginPath(); x.moveTo(0, -r * 0.72); x.bezierCurveTo(r * 0.5, -r * 1.16, r * 1.16, -r * 0.7, r * 1.02, r * 0.1); x.bezierCurveTo(r * 0.92, r * 0.86, r * 0.36, r * 1.08, 0, r * 0.88); x.bezierCurveTo(-r * 0.36, r * 1.08, -r * 0.92, r * 0.86, -r * 1.02, r * 0.1); x.bezierCurveTo(-r * 1.16, -r * 0.7, -r * 0.5, -r * 1.16, 0, -r * 0.72); x.closePath();
  const g = x.createRadialGradient(-r * 0.36, -r * 0.34, r * 0.06, 0, 0, r * 1.25); g.addColorStop(0, APPLE[4]); g.addColorStop(0.28, APPLE[3]); g.addColorStop(0.62, APPLE[2]); g.addColorStop(1, APPLE[1]);
  x.fillStyle = g; x.fill(); x.lineWidth = Math.max(1.4, r * 0.13); x.strokeStyle = APPLE[0]; x.stroke();
  x.beginPath(); x.moveTo(0, -r * 0.7); x.quadraticCurveTo(r * 0.06, -r * 1.05, r * 0.26, -r * 1.28); x.lineWidth = Math.max(1.6, r * 0.17); x.strokeStyle = '#3a2412'; x.stroke();
  x.restore();
  if (lit) glow(x, px, py, r * 3, '#ffc84a', lit);
}
// 葉むら：外へ向いた葉を、奥から手前へ重ねる
function foliage(S, blobs, C, sd, dim = 0) {
  const r = rng(sd), L = [];
  for (const [cx, cy, rx, ry, l = 0] of blobs) for (let i = 0, n = (rx * ry) / 26; i < n; i++) {
    const a = r() * 6.283, d = Math.sqrt(r()), px = cx + Math.cos(a) * rx * d, py = cy + Math.sin(a) * ry * d, up = -Math.sin(a) * d;
    // 葉は、だいたい下と外へ垂れる。向きはばらす
    L.push([px, py, Math.atan2(0.55 + Math.sin(a) * 0.5, Math.cos(a) * 0.9) + (r() - 0.5) * 1.9, 15 + r() * 11, 5 + r() * 2.6, clamp(0.33 + l - dim + 0.26 * up - 0.1 * Math.cos(a) * d + (r() - 0.5) * 0.26, 0.06, 0.95), py + (r() - 0.5) * 40]);
  }
  L.sort((a, b) => a[6] - b[6]);
  S.layer((x) => { for (const [cx, cy, rx, ry] of blobs) { x.beginPath(); x.ellipse(cx, cy, rx * 0.92, ry * 0.9, 0, 0, 7); x.fillStyle = css(tone(C, 0.07)); x.fill(); } for (const [px, py, o, len, w, lum] of L) {
    x.save(); x.translate(px, py); x.rotate(o); x.beginPath(); x.moveTo(-len * 0.3, 0); x.quadraticCurveTo(len * 0.25, -w, len, 0); x.quadraticCurveTo(len * 0.25, w, -len * 0.3, 0); x.closePath(); x.fillStyle = css(tone(C, lum)); x.fill(); x.lineWidth = 1.4; x.strokeStyle = css(tone(C, 0.03), 0.8); x.stroke(); x.beginPath(); x.moveTo(-len * 0.1, 0); x.lineTo(len * 0.85, 0); x.lineWidth = 1; x.strokeStyle = css(tone(C, clamp(lum + 0.26)), 0.75); x.stroke(); x.restore();
  } }, { ol: 3.2, sh: 0.7, shB: 10 });
}
// 頭 1 つ（横顔。左向き）。遠くの首には、これを小さくして並べる（数で「百」に見せる）。J は首とつながる所
const J = [640, 500];
function profile(C, B, K, rim, eye, jaw) {
  const S = new Scene(), H = new Rig({ yaw: -72, pitch: 4, k: 175, c: J, at: [0, 0, -0.4], eye: 30 }), u = H.u(0, 0, 1);
  S.layer((x) => { for (const [z, l] of [[-0.5, 1.2], [-0.1, 0.95], [0.3, 0.66]]) horn(x, H.l([[0, 0.4, z], [0, 0.6 + l * 0.6, z - 0.3], [0, 0.62 + l, z - 0.9]]), 0.17 * u, K, { lw: 5, lum: 0.16, pow: 0.7 }); }, { ol: 6, sh: 0 });
  dragonHead(S, H, { cols: C.map((_, i) => tone(C, Math.min(1, i * 0.25 + (i ? 0.1 : 0)))), under: B, horns: K, eye: ['#ffffff', eye, eye], jaw, rim, size: 20, finned: true, breath: ['#fff0c0', '#ff9a3a', '#8a2008', '#1a0602'], glow: 0.2 });
  const e = H.p(-0.3, 0.24, 0.66); glow(S.x, e[0], e[1], 120, eye, 0.9); glow(S.x, e[0], e[1], 50, '#ffffff', 0.7);
  return S.c;
}
// 遠くの首。P は [x, y] の並び（紙の上）、w 太さ、k 明るさ、sp 頭の絵
function mini(S, P, w, C, B, k, sp) {
  S.layer((x) => {
    const c = curve(P.map((q) => [...q, 0]), 12), n = c.length - 1, th = (i) => w * (1 - 0.34 * (i / n));
    x.lineCap = 'round'; x.lineJoin = 'round';
    const strip = (off, m, col) => { for (let i = 0; i < n; i++) { const a = Math.atan2(c[i + 1][1] - c[i][1], c[i + 1][0] - c[i][0]), t = th(i), ox = -Math.sin(a) * t * off, oy = Math.cos(a) * t * off, s = Math.cos(a) < 0 ? -1 : 1; x.beginPath(); x.moveTo(c[i][0] + ox * s, c[i][1] + oy * s); x.lineTo(c[i + 1][0] + ox * s, c[i + 1][1] + oy * s); x.lineWidth = t * m; x.strokeStyle = col; x.stroke(); } };
    strip(0, 1, css(tone(C, 0.34 * k))); strip(-0.12, 0.62, css(tone(C, 0.54 * k))); strip(-0.24, 0.2, css(tone(C, 0.76 * k))); strip(0.34, 0.22, css(tone(B, 0.5 * k)));
    const e = c[n], f = c[n - 4], a = Math.atan2(e[1] - f[1], e[0] - f[0]), z = (w * 2.9) / 520;
    x.save(); x.translate(e[0], e[1]); if (Math.cos(a) < 0) x.rotate(a - Math.PI); else { x.rotate(a); x.scale(-1, 1); }
    x.scale(z, z); x.filter = `brightness(${(0.62 + 0.46 * k).toFixed(2)})`; x.imageSmoothingQuality = 'high'; x.drawImage(sp, -J[0], -J[1]); x.restore();
  }, { ol: 2.8, sh: 0.6, shB: 7 });
}
// 手前の太い首：付け根 → 頭の後ろ、頭の場所・向き・大きさ・口の開き
const NECK = [
  { b: [[-1.2, 7.0, 0.8, 0.62], [-3.0, 7.4, 1.3, 0.55], [-4.9, 6.6, 1.7, 0.47], [-6.0, 5.4, 2.0, 0.4]], at: [-6.25, 5.05, 2.15], rot: [-62, -34, -4], k: 0.66, jaw: 26 },
  { b: [[1.2, 6.8, 0.8, 0.62], [3.0, 7.1, 1.3, 0.55], [4.9, 6.2, 1.7, 0.47], [5.9, 5.0, 2.0, 0.4]], at: [6.15, 4.65, 2.15], rot: [62, -36, 4], k: 0.66, jaw: 30 },
  { b: [[-1.0, 8.0, 0.7, 0.62], [-2.6, 9.6, 1.0, 0.54], [-4.6, 10.2, 1.4, 0.46], [-6.2, 9.7, 1.9, 0.4]], at: [-6.5, 9.45, 2.1], rot: [-60, -18, -6], k: 0.68, jaw: 34 },
  { b: [[1.0, 8.0, 0.7, 0.62], [2.7, 9.4, 1.0, 0.54], [4.8, 10.0, 1.4, 0.46], [6.3, 9.3, 1.9, 0.4]], at: [6.6, 9.05, 2.1], rot: [60, -20, 6], k: 0.68, jaw: 24 },
  { b: [[-0.6, 8.6, 0.8, 0.62], [-1.9, 11.0, 0.9, 0.54], [-3.4, 12.4, 1.3, 0.47], [-4.3, 12.5, 2.1, 0.41]], at: [-4.5, 12.3, 2.35], rot: [-42, -14, -8], k: 0.7, jaw: 28 },
  { b: [[0.7, 8.6, 0.8, 0.62], [2.1, 10.9, 0.9, 0.54], [3.5, 12.0, 1.3, 0.47], [4.2, 12.0, 2.1, 0.41]], at: [4.4, 11.8, 2.35], rot: [44, -16, 8], k: 0.7, jaw: 36 },
  { b: [[0, 7.4, 1.2, 0.78], [0.5, 9.0, 1.5, 0.66], [0.1, 10.5, 1.7, 0.56], [-0.3, 11.0, 2.6, 0.5]], at: [-0.4, 10.75, 2.9], rot: [-24, -16, -3], k: 0.92, jaw: 34 },
];
// とぐろ：根もとから木を 3 まわり登る
const TURN = 3.05, helix = (t) => { const a = (-60 + t * TURN * 360) * D2R, q = lerp(2.75, 1.55, t ** 0.8); return [Math.sin(a) * q, lerp(0.75, 7.6, t), Math.cos(a) * q * 0.9, lerp(0.98, 0.74, t)]; };
const COIL = Array.from({ length: 38 }, (_, i) => helix(i / 37));
const TAIL = [[6.4, 2.3, 0.4, 0.07], [6.1, 1.5, 0.5, 0.17], [5.6, 0.7, 0.4, 0.3], [4.6, 0.36, 0.2, 0.44], [3.2, 0.42, -0.9, 0.62], [1.2, 0.55, -2.0, 0.8], [-0.9, 0.65, -2.2, 0.92]];

export function ladon(f = 0) {
  const S = new Scene(), R = rig(), r = rng(12), night = f === 2, C = night ? NS : SC, B = night ? NB : BL, K = night ? NC : CR, rim = night ? NR : RIM, eye = night ? '#f4faff' : f ? '#ff5a2a' : '#ffe24a', wake = f > 0;
  glow(S.x, 500, 420, 470, night ? '#3a5aff' : '#e88a2a', night ? 0.36 : 0.32);
  // ---- 幹と枝、奥の葉
  const trunk = [[-0.1, -0.1, 0, 1.3], [0.1, 2, 0, 1.0], [-0.25, 4.6, -0.1, 0.92], [0.2, 7.4, -0.3, 0.84], [0, 9.2, -0.5, 0.5], [0.1, 10.6, -0.6, 0.1]], br = [[[0, 8.6, -0.5, 0.5], [-2.6, 10.6, -0.9, 0.36], [-5.6, 11.6, -1.0, 0.2]], [[0.1, 8.2, -0.5, 0.5], [2.9, 10.2, -0.9, 0.36], [6.0, 11.0, -1.0, 0.2]], [[0, 10, -0.6, 0.4], [-1.8, 12.9, -1, 0.24], [-2.6, 14.4, -1, 0.14]], [[0.1, 10, -0.6, 0.4], [2.2, 12.9, -1, 0.24], [3.2, 14.2, -1, 0.14]]];
  const roots = [[[-0.4, 0.5, 0.4, 0.7], [-1.9, 0.0, 1.2, 0.42], [-3.4, -0.25, 1.6, 0.16]], [[0.5, 0.5, 0.4, 0.7], [1.9, -0.05, 1.4, 0.42], [3.3, -0.3, 2.0, 0.16]], [[0, 0.4, 0.8, 0.6], [0.2, -0.2, 2.2, 0.36], [0.5, -0.4, 3.2, 0.14]]];
  const LF = night ? NLEAF : LEAF, bl = (l, z = 0) => l.map(([x, y, a, b, q]) => { const p = R.p(x, y, z); return [p[0], p[1], a, b, q]; });
  foliage(S, bl([[0, 11.8, 220, 130, -0.2], [-6.1, 11.3, 112, 88, -0.08], [6.2, 11.0, 112, 88, -0.1], [-3.8, 13.4, 140, 92, 0], [4.0, 13.2, 140, 92, -0.02], [0, 14.3, 150, 88, 0.06]], -1.2), LF, 5, 0.06);
  const bark = (b, g) => { const m = form(R, b, { k: 9, th: 10, bumps: b.flatMap((l, i) => [0.35, -0.3].flatMap((k) => seam(l.map((q) => [q[0] + k * q[3], q[1], q[2] + q[3] * 0.8]), 0.13, -0.24))) }); return (x) => paint(x, m, night ? NS.map((c, i) => tone(NS, i * 0.18)) : BARK, { gain: g, rim, rimA: 0.3, tex: (X, Y) => (fbm(X * 0.09, Y * 0.018) - 0.5) * 0.7 }); };
  S.layer(bark(br, 0.7), { ol: 3.4 });
  const fruit = (L, lit) => S.layer((x) => { for (const [a, b, z, q] of L) { const p = R.p(a, b, z); apple(x, p[0], p[1], q, lit); } }, { ol: 2.2, sh: 0.5, shB: 6 });
  fruit([[-7.2, 10.2, -0.4, 17], [7.4, 9.9, -0.4, 17], [-4.4, 13.0, -0.4, 16], [4.8, 12.8, -0.4, 17], [-1.6, 13.4, -0.4, 16], [2.0, 13.2, -0.4, 17]], 0.22);
  // ---- 尾 → とぐろ全体（1 本で描く）→ 幹（手前の輪の所は抜く）
  const body = [...TAIL, ...COIL], bones = curve(body, 3), spk = (b, n, h) => spikes(R, b, Array.from({ length: n }, (_, i) => [0.03 + (i / n) * 0.94, 0, h * (0.75 + 0.5 * ((i * 5) % 3) / 2), 0.13]), { cols: K, ref: [0, 1, 0], ribs: 0, lum: 0.06, lean: 0.5 });
  const crest = spk(bones, 54, 0.44); crest.back(S);
  scaly(S, form(R, [bones], { k: 10, th: 12 }), C, { rim, size: 8.4, gain: 0.98, ol: 4 });
  { const tr = bark([trunk, ...roots], 0.9); S.layer((x) => { tr(x); x.globalCompositeOperation = 'destination-out'; for (const q of curve(COIL, 8)) if (q[2] > -0.1) { const p = R.p(...q); x.beginPath(); x.arc(p[0], p[1], p[2] * 1.05 + 4, 0, 7); x.fill(); } x.globalCompositeOperation = 'source-over'; }, { ol: 3.4 }); }
  crest.front(S);
  // ---- 遠くの首（葉の間から）
  const far = wake ? 32 : 24, sp = [8, 30, 44].map((q) => profile(C, B, K, rim, eye, q + (wake ? 6 : 0)));
  for (let i = 0; i < far; i++) {
    const t = (i * 0.618034 + 0.13) % 1, a = lerp(-116, 116, t) * D2R, q = 4.3 + 3.5 * ((i * 0.381966 + 0.2) % 1), k = i % 2 ? 1 : -1, bx = Math.sin(a) * 0.9, by = 8.0 + Math.cos(a) * 0.5, ex = Math.sin(a) * q * 1.08, ey = 8.6 + Math.cos(a) * q * 0.7, nx = Math.cos(a), ny = -Math.sin(a), w = 0.45 + 0.35 * r();
    const at = (u, o) => R.p(lerp(bx, ex, u) + nx * o * k, lerp(by, ey, u) + ny * o * k, 0.2).slice(0, 2);
    mini(S, [at(0, 0), at(0.35, w), at(0.7, -w * 0.3), at(0.95, w * 0.5)], 29 - q * 1.2, C, B, 0.8 + 0.3 * r(), sp[i % 3]);
  }
  foliage(S, bl([[-6.2, 13.0, 74, 42, 0.08], [6.3, 12.7, 74, 42, 0.06], [-1.6, 14.7, 96, 40, 0.14], [2.6, 14.6, 84, 38, 0.12], [-7.6, 10.6, 40, 32, 0.02], [7.7, 10.3, 40, 32, 0]], 0.6), LF, 8, 0);
  fruit([[-6.6, 12.4, 1, 19], [6.7, 12.0, 1, 19], [-2.8, 14.2, 1, 20], [3.4, 14.0, 1, 19], [0.4, 14.7, 1, 20], [-7.7, 10.2, 1, 17], [7.8, 9.9, 1, 17]], 0.34);
  // ---- 手前の首と頭
  for (const N of NECK) {
    const b = curve(N.b, 8), s = spikes(R, b, Array.from({ length: 12 }, (_, i) => [0.08 + i * 0.075, 0, 0.5 - i * 0.015, 0.11]), { cols: K, ref: [0, 1, -0.6], ribs: 0, lum: 0.1, lean: 0.7 }); s.back(S);
    scaly(S, form(R, [b], { k: 7, th: 8 }), C, { rim, size: 6.6, ol: 3.4, over: (x, m) => plates(x, R, m, b, [Math.sign(N.at[0]) * -0.1, -0.75, 0.66], 40, 30, B, { gain: 0.95, rim }) }); s.front(S);
    const H = R.sub(N.at, ...N.rot, N.k), g = H.p(0, 0, 0.6), u = H.u(0, 0, 1);
    glow(S.x, g[0], g[1], u * 2.2, eye, 0.24);
    // とさかとあごひげ
    const tuft = (pts, w, l) => S.layer((x) => horn(x, H.l(pts), w * u, K, { lw: 2, lum: l, pow: 0.7 }), { ol: 2, sh: 0.4 });
    for (const [z, l] of [[-0.5, 1.0], [-0.1, 0.8], [0.3, 0.56]]) tuft([[0, 0.45, z], [0, 0.6 + l * 0.6, z - 0.3], [0, 0.62 + l, z - 0.9]], 0.15, 0.16);
    dragonHead(S, H, { cols: C.map((_, i) => tone(C, Math.min(1, i * 0.25 + (i ? 0.06 : 0)))), under: B, horns: K, eye: ['#ffffff', eye, night ? '#5a8aff' : f ? '#c81800' : '#c87800'], jaw: N.jaw * (wake ? 1.3 : 1), rim, size: 5.4, finned: true, breath: night ? ['#ffffff', '#8ab4ff', '#2a3aa8', '#060a24'] : ['#fff0c0', '#ff9a3a', '#8a2008', '#1a0602'], glow: 0.35 });
    for (const [x0, l] of [[-0.12, 0.7], [0.12, 0.62]]) tuft([[x0, -0.42, 1.1], [x0 * 1.2, -0.62 - l * 0.5, 0.95], [x0, -0.6 - l, 0.6]], 0.08, 0.12);
  }
  // 星：とぐろと首に灯り、細い線でつながる
  if (night) { const L = [], x = S.x; for (let i = 6; i < COIL.length; i += 3) if (COIL[i][2] > 0) L.push(R.p(COIL[i][0], COIL[i][1] + 0.1, COIL[i][2] + COIL[i][3])); L.push(...NECK[6].b.slice(1).map((q) => R.p(q[0], q[1], q[2] + q[3]))); x.save(); x.globalCompositeOperation = 'lighter'; x.strokeStyle = 'rgba(200,224,255,0.6)'; x.lineWidth = 2; x.beginPath(); L.forEach((p) => x.lineTo(p[0], p[1])); x.stroke(); x.restore();
    const st = (p, s) => { glow(x, p[0], p[1], s * 3.4, '#8ab8ff', 0.7); x.beginPath(); for (let i = 0; i < 8; i++) { const a = i * 0.7854, d = i % 2 ? s * 0.3 : s * 1.5; x.lineTo(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d); } x.closePath(); x.fillStyle = '#ffffff'; x.fill(); };
    for (const p of L) st(p, 8); for (const N of NECK) for (const q of N.b.slice(1)) if (r() < 0.8) st(R.p(q[0] + (r() - 0.5) * 0.3, q[1], q[2] + q[3]), 4 + r() * 3); }
  return S.finish({ fit: false, edge: night ? '#b8d0ff' : '#ffd8a0', edgeA: 0.7, glow: [[500, 440, 470, night ? '#2a46d8' : '#b8641a', 0.32]] });
}
// 伸びる首（真上から。右が前）
export function ladonneck(n = 0) {
  const S = new Scene(), C = n ? NS : SC, K = n ? NC : CR, rim = n ? NR : RIM, R = above(100, [500, 500]), b = [[0, 0, -9, 1.5], [0, 0, 0, 1.5], [0, 0, 9, 1.5]];
  scaly(S, form(R, [b], { k: 9, th: 10 }), C, { rim, size: 24, gain: 1, ol: 4 });
  S.layer((x) => { for (let i = -1; i < 11; i++) { const px = i * 100 + 60; horn(x, [[px + 40, 500], [px, 494], [px - 66, 500]], 27, K, { lw: 3, lum: 0.16, ribs: 3 }); } }, { ol: 2.6, sh: 0.7, shB: 7 });
  if (n) { const r = rng(4); for (let i = 0; i < 9; i++) { const px = 40 + i * 91, py = 500 + (i % 2 ? 1 : -1) * (50 + r() * 50); glow(S.x, px, py, 30, '#8ab8ff', 0.8); S.x.fillStyle = '#fff'; S.x.beginPath(); S.x.arc(px, py, 6, 0, 7); S.x.fill(); } }
  return wrap(S.finish({ fit: false, edge: n ? '#b8d0ff' : '#ffd8a0', edgeA: 0.6, glow: [] }));
}
export function ladonhead(n = 0) {
  const S = new Scene(), C = n ? NS : SC, B = n ? NB : BL, K = n ? NC : CR, rim = n ? NR : RIM, R = above(170, [500, 500]), H = R.sub([0, 0, 0], 0, 0, 0, 1);
  { const b = [[0, -0.4, -3.4, 0.76], [0, -0.3, -2.0, 0.7], [0, -0.2, -0.8, 0.56], [0, -0.1, -0.2, 0.42]]; scaly(S, form(R, [b], { k: 9, th: 10 }), C, { rim, size: 17 }); }
  dragonHead(S, H, { cols: C.map((_, i) => tone(C, Math.min(1, i * 0.25 + (i ? 0.05 : 0)))), under: B, horns: K, eye: n ? ['#ffffff', '#f4faff', '#5a8aff'] : ['#fffff0', '#ff6a2a', '#c81800'], jaw: 10, rim, breath: ['#fff0c0', '#ff9a3a', '#8a2008', '#1a0602'], glow: 0.2, size: 15, finned: true });
  // とさか：頭の後ろから、首すじへ流れる
  S.layer((x) => { const u = H.u(0, 0, 0.5); for (const [z, l, w, X] of [[0.25, 1.7, 0.16, 0.34], [0.35, 2.1, 0.2, 0.0]]) for (const s of X ? [-1, 1] : [0]) horn(x, H.l([[X * 0.5 * s, 0.55, z], [X * 1.1 * s, 0.75, z - l * 0.4], [X * 1.9 * s, 0.7, z - l]]), w * u, K, { lw: 3, lum: 0.16, base: 1, pow: 0.6 }); }, { ol: 2.6, sh: 0.6, shB: 6 });
  for (const s of [-1, 1]) { const e = H.p(0.34 * s, 0.24, 0.66), c = n ? '#a8ccff' : '#ff7a2a'; glow(S.x, e[0], e[1], 70, c, 0.85); glow(S.x, e[0], e[1], 26, '#ffffff', 0.8); }
  const c = S.finish({ fit: false, edge: n ? '#b8d0ff' : '#ffd8a0', edgeA: 0.6, glow: [] }), x = c.getContext('2d'), g = x.createLinearGradient(20, 0, 160, 0);
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, 160, W); x.globalCompositeOperation = 'source-over';
  return c;
}
// 絵の上の位置（幅を 1 とした値）：真ん中の頭の口・木の根もと・とぐろの真ん中。js/ladon.js に写す
export const ladonSpots = () => { const R = rig(), N = NECK[6], at = (p) => [+(p[0] / W).toFixed(3), +(p[1] / W).toFixed(3)]; return { mouth: at(R.sub(N.at, ...N.rot, N.k).p(0, -0.45, 1.9)), root: at(R.p(0, 0.4, 0.6)), coil: at(R.p(0, 4, 0)) }; };
