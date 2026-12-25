// ファフニール：黄金の上に寝そべるうちに竜になった男。翼も腕もない大蛇（『ファーヴニルの歌』は飛ばず這う蛇 ormr、「荒野の蛇」lyngormr と書く）。
// 鱗に金貨と腕輪が食い込んでいる。コマ 0 ふだん、1 恐怖の兜（ægishjálmr）をかぶる、2 黄金と鱗の間が燠のように赤く燃える（glóðrauða fé「燠の如く赤き財」）。
// 這うときの絵（真上から）は fafnircrawl：0〜2 頭、3・4 まっすぐな胴（端から端まで。走る道に沿って細切りで貼る）
import { D2R, W, Scene, canvas, paint, path, poly, horn, glow, css, mix, tone, lerp, clamp, rng, ink, curve, scales, gem, shade, maskOf } from './kit.js';
import { Rig, V, form, seam } from './rig.js';
import { scaly, spikes } from './parts.js';
import { dragonHead, plates } from './dragon.js';

const SC = ['#020203', '#121019', '#312c3c', '#6d6578', '#d8cce0'], HOT = ['#020203', '#100c14', '#2a2230', '#5c4c58', '#ffc8a0'];
const BL = ['#120a04', '#4a3012', '#96702c', '#dcb45c', '#fff0c0'], HN = ['#08070a', '#3a3540', '#8f8794', '#f4ecf0'];
const GOLD = ['#2a1202', '#7a4406', '#d08a14', '#ffd24a', '#fffbd8'], EMB = ['#3a0602', '#a82404', '#ff5a10', '#ffb83a', '#fffbe0'], IRON = ['#07080c', '#262a34', '#5c6474', '#aab4c4', '#ffffff'];
const RIM = '#ffce7a', LINE = '#050306';
const rig = () => new Rig({ yaw: -26, pitch: 15, k: 51, c: [545, 590], at: [0, 4.4, 0], eye: 21 });
const ring = (a, r, y, w, k = 0.9) => [Math.sin(a * D2R) * r, y, Math.cos(a * D2R) * r * k, w];

// 鱗の層。hot は、黒い鱗に燠のひびが走る
const hide = (S, m, C, o = {}) => { scaly(S, m, C, o); if (o.hot) embers(S, m, o.veins ?? 30, o.size || 10, o.seed || 3); };
function embers(S, m, n, sz, sd) {
  const r = rng(sd), L = [];
  for (let k = 0; k < 4000 && L.length < n; k++) {
    let x = r() * W, y = r() * W; const q = (y | 0) * W + (x | 0); if (!(m.M[q] > 0.5) || L.some((l) => Math.hypot(l[0][0] - x, l[0][1] - y) < sz * 3.4)) continue;
    const l = [[x, y]]; let a = m.dir(x, y)[0] * D2R + (r() < 0.5 ? 0 : Math.PI) + (r() - 0.5) * 0.9;
    for (let i = 0; i < 5 + r() * 4; i++) { a += (r() - 0.5) * 1.5; x += Math.cos(a) * sz * 1.5; y += Math.sin(a) * sz * 1.5; if (x < 2 || y < 2 || x > W - 3 || y > W - 3 || !(m.M[(y | 0) * W + (x | 0)] > 0.5)) break; l.push([x, y]); }
    if (l.length > 2) L.push(l);
  }
  const x = S.x; x.save(); x.lineCap = x.lineJoin = 'round';
  for (const [w, c, mode] of [[sz * 1.5, 'rgba(255,70,10,0.3)', 'lighter'], [sz * 0.52, '#ff5a10', 'source-over'], [sz * 0.2, '#fff0a0', 'source-over']]) { x.globalCompositeOperation = mode; x.strokeStyle = c; for (const l of L) { x.lineWidth = w; x.beginPath(); l.forEach((p) => x.lineTo(p[0], p[1])); x.stroke(); } }
  x.restore();
}

// ---- 黄金の山
const hill = (x, z) => 3.5 * Math.exp(-(x * x + z * z * 1.15) / 17);
function coin(x, px, py, r, t, a, lum, G) {
  x.save(); x.translate(px, py); x.rotate(a); x.scale(1, t);
  x.beginPath(); x.arc(0, r * 0.2 / t, r * 1.08, 0, 7); x.fillStyle = css(tone(G, lum * 0.25)); x.fill();
  const g = x.createLinearGradient(-r, -r, r, r); g.addColorStop(0, css(tone(G, clamp(lum + 0.3)))); g.addColorStop(0.55, css(tone(G, lum))); g.addColorStop(1, css(tone(G, lum * 0.55)));
  x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = g; x.fill();
  x.lineWidth = r * 0.14; x.strokeStyle = css(tone(G, clamp(lum + 0.35)), 0.85); x.beginPath(); x.arc(0, 0, r * 0.74, 2.6, 5.4); x.stroke();
  x.strokeStyle = css(tone(G, lum * 0.3), 0.7); x.beginPath(); x.arc(0, 0, r * 0.74, -0.5, 2.2); x.stroke();
  x.restore();
}
// 腕輪（baugr）：太い金の環。切れ目がある
function torc(x, px, py, r, t, a, lum, G) {
  x.save(); x.translate(px, py); x.rotate(a); x.scale(1, t); x.lineCap = 'round';
  for (const [w, l] of [[0.62, 0.02], [0.44, lum * 0.55], [0.28, lum], [0.1, clamp(lum + 0.45)]]) { x.lineWidth = r * w; x.strokeStyle = css(tone(G, l)); x.beginPath(); x.arc(0, w < 0.2 ? -r * 0.09 : 0, r, 0.35, 5.95); x.stroke(); }
  for (const q of [0.35, 5.95]) { x.beginPath(); x.arc(Math.cos(q) * r, Math.sin(q) * r, r * 0.3, 0, 7); x.fillStyle = css(tone(G, clamp(lum + 0.12))); x.fill(); x.lineWidth = r * 0.08; x.strokeStyle = css(tone(G, 0.05)); x.stroke(); }
  x.restore();
}
function cup(x, px, py, s, a, lum, G) {
  x.save(); x.translate(px, py); x.rotate(a); x.scale(s, s);
  const g = x.createLinearGradient(-14, 0, 14, 0); [0.9, 0.55, 0.3, 0.12, 0.35].forEach((k, i) => g.addColorStop(i / 4, css(tone(G, clamp(k * (0.6 + lum))))));
  path(x, [[-15, -20, 1], [-14, -4], [-5, 7], [-3, 17], [-11, 23, 1], [11, 23, 1], [3, 17], [5, 7], [14, -4], [15, -20, 1]]); x.fillStyle = g; x.fill(); x.lineWidth = 2.6; x.strokeStyle = css(tone(G, 0.02)); x.stroke();
  x.beginPath(); x.ellipse(0, -20, 15, 4.6, 0, 0, 7); x.fillStyle = css(tone(G, 0.12)); x.fill(); x.lineWidth = 2; x.strokeStyle = css(tone(G, 0.95)); x.stroke();
  x.restore();
}
// where(x, z) が真の所だけに敷く。n 枚
function hoard(S, R, G, n, where, o = {}) {
  const r = rng(o.seed || 3), P = [];
  for (let i = 0; i < n; i++) { const q = Math.sqrt((i + 0.5) / n) * 6.1, a = i * 2.39996, x = Math.cos(a) * q * 1.04 + (r() - 0.5) * 0.3, z = Math.sin(a) * q * 0.94 + (r() - 0.5) * 0.3; if (!where(x, z, q)) continue; const y = hill(x, z) * (o.h ?? 1) + (o.y || 0) + r() * 0.12; P.push({ x, y, z, d: R.p(x, y, z)[3], k: r(), a: (r() - 0.5) * 1.1, t: 0.4 + r() * 0.42, l: r(), i }); }
  P.sort((a, b) => a.d - b.d);
  for (let j = 0; j < P.length; j += 170) S.layer((c) => { for (const p of P.slice(j, j + 170)) {
    const [px, py] = R.p(p.x, p.y, p.z), u = R.u(p.x, p.y, p.z), lum = clamp(0.34 + 0.07 * p.y - 0.035 * p.x + (p.l - 0.5) * 0.34 + (o.lum || 0));
    if (p.k > 0.985) cup(c, px, py - u * 0.22, u / 44, p.a * 1.6, lum, G);
    else if (p.k > 0.93) torc(c, px, py, u * 0.36, 0.55 + p.t * 0.4, p.a, clamp(lum + 0.08), G);
    else if (p.k > 0.915) gem(c, px, py, u * 0.13, u * 0.17, ['#ff2a4a', '#3a8aff', '#2ae08a', '#c05aff'][p.i % 4], { a: p.a });
    else coin(c, px, py, u * (0.2 + 0.05 * p.l), p.t, p.a, lum, G);
  } }, { ol: j ? 0 : 3.4, sh: j ? 0.25 : 0.7, shB: 6, line: LINE });
}

// ---- 体：黄金の山に巻きつく。首が前へ持ち上がり、尾の先は右手前で跳ねる
const NECK = [[2.0, 2.8, -2.0, 1.2], [1.2, 3.5, -1.7, 1.28], [0.55, 4.8, -1.0, 1.3], [0.7, 6.3, -0.55, 1.18], [1.0, 7.8, -0.6, 1.02], [0.8, 9.2, -0.65, 0.9], [-0.15, 10.2, -0.2, 0.8], [-1.35, 10.3, 0.75, 0.7], [-2.2, 9.85, 1.65, 0.62]];
const COIL = [ring(128, 2.9, 2.75, 1.2), ring(170, 3.2, 2.55, 1.16), ring(215, 3.5, 2.3, 1.14), ring(262, 3.75, 2.05, 1.12), ring(308, 3.85, 1.85, 1.1), ring(352, 3.8, 1.75, 1.1), ring(396, 3.9, 1.6, 1.08), ring(440, 4.25, 1.4, 1.03), ring(484, 4.6, 1.2, 0.98), ring(528, 4.8, 1.05, 0.92)];
const TAIL = [ring(528, 4.8, 1.05, 0.92), ring(572, 4.95, 0.95, 0.88), ring(616, 5.15, 0.85, 0.84), ring(660, 5.3, 0.72, 0.8), ring(702, 5.35, 0.62, 0.76), ring(740, 5.5, 0.6, 0.7), ring(772, 5.9, 0.75, 0.6), [6.9, 1.6, 0.6, 0.46], [7.1, 2.8, 0.7, 0.34], [6.6, 3.9, 0.8, 0.23], [6.0, 4.6, 0.8, 0.12]];
const HEADP = [-2.45, 9.7, 1.95], HROT = [-38, -13, -6], HK = 1.24;

// 恐怖の兜：黒鉄の鉢に、金の峰と打ち出しの帯、鼻まで下りる眼鏡形の面頬（ヴェンデルの兜の形）。うなじには金の鎖のしころ（宝の中にあった金の鎧 gullbrynja から）
function mail(S, R, bone, G) {
  const c = curve(bone, 16), vw = R.view();
  S.layer((x) => { for (let i = 0; i < c.length - 1; i += 2) { const q = c[i], ax = V.norm(V.sub(c[i + 1], c[Math.max(0, i - 1)])), e = V.norm(V.add([0.2, 0.7, -0.6], ax, -V.dot([0.2, 0.7, -0.6], ax))), v = V.cross(ax, e);
    for (let k = -15; k <= 15; k++) { const a = ((k + (i % 4 ? 0.5 : 0)) / 15) * 1.75, n = V.add(V.add([0, 0, 0], e, Math.cos(a)), v, Math.sin(a)); if (V.dot(n, vw) < -0.1) continue; const p = R.p(...V.add(q.slice(0, 3), n, q[3] * 1.1)), u = R.u(...q.slice(0, 3)) * 0.08, l = clamp(0.3 + 0.34 * n[1] - 0.18 * n[0]);
      x.lineWidth = u * 0.62; x.strokeStyle = css(tone(G, 0.04)); x.beginPath(); x.arc(p[0], p[1], u, 0, 7); x.stroke(); x.lineWidth = u * 0.36; x.strokeStyle = css(tone(G, l)); x.beginPath(); x.arc(p[0], p[1], u, 0, 7); x.stroke(); x.lineWidth = u * 0.14; x.strokeStyle = css(tone(G, clamp(l + 0.45))); x.beginPath(); x.arc(p[0], p[1], u, 3.3, 5.2); x.stroke(); } } }, { ol: 2.6, sh: 0.6, shB: 6 });
}
function helm(S, H, G, near) {
  const u = H.u(0, 0, 0.6), both = (a) => [near, -near].map((s) => a.map((q) => [q[0] * s, ...q.slice(1)]));
  const f = form(H, [[[0, 0.18, -0.62, 0.46], [0, 0.28, -0.1, 0.46], [0, 0.22, 0.42, 0.39], [0, 0.1, 0.95, 0.25], [0, 0.0, 1.42, 0.13]], ...both([[0.36, 0.0, -0.45, 0.25], [0.42, 0.02, 0.1, 0.21], [0.36, -0.12, 0.5, 0.14]])], { k: 7, th: 9 });
  const line = (x, pts, w, l) => { const q = H.l(pts); ink(x, q, u * w * 1.8, css(tone(G, 0.02)), 0.9, 0.9); ink(x, q, u * w, css(tone(G, l)), 0.9, 0.9); ink(x, q.map((p) => [p[0] - u * w * 0.18, p[1] - u * w * 0.22]), u * w * 0.3, css(tone(G, 1), 0.95), 0.5, 0.5); };
  const e = [0.33 * near, 0.22, 0.68], c = H.p(...e), an = H.d(e, [0.02 * near, 0.12, -1])[2] * D2R;
  // 目の穴：後ろへ切れ上がった形
  const slit = (k) => [[-0.27, 0.06, 1], [-0.12, -0.09], [0.12, -0.15], [0.38, -0.2, 1], [0.2, 0.05], [0.0, 0.13]].map(([a, b, t]) => { const X = a * u * k, Y = -b * u * k * -1, C = Math.cos(an), Z = Math.sin(an); return [c[0] + X * C - Y * Z, c[1] + X * Z + Y * C, t]; });
  S.layer((x) => {
    paint(x, f, IRON, { gain: 0.6, rim: RIM, rimA: 0.8, tex: (X, Y) => (((X * 7 + Y * 13) | 0) % 11) * 0.004 - 0.02 });
    // 縦の帯 → 横の帯 → 峰
    line(x, [[0.5 * near, 0.3, -0.66], [0.55 * near, 0.38, -0.1], [0.44 * near, 0.44, 0.42], [0.2 * near, 0.34, 0.9]], 0.06, 0.52);
    for (const z of [-0.42, -0.02, 0.36]) line(x, [[0.06 * near, 0.72 - Math.abs(z) * 0.1, z], [0.34 * near, 0.6 - Math.abs(z) * 0.1, z], [0.52 * near, 0.38, z + 0.02]], 0.045, 0.5);
    line(x, [[0.48 * near, -0.16, -0.62], [0.58 * near, -0.14, -0.1], [0.52 * near, -0.22, 0.4], [0.34 * near, -0.2, 0.66]], 0.055, 0.5);
    line(x, [[0, 0.62, -0.96], [0, 0.78, -0.4], [0, 0.72, 0.2], [0, 0.48, 0.82], [0, 0.18, 1.5]], 0.14, 0.62);
    x.save(); x.globalCompositeOperation = 'destination-out'; path(x, slit(1)); x.fill(); x.restore();
  }, { ol: 3.2, sh: 0.8, shB: 7 });
  S.layer((x) => { x.lineJoin = 'round'; for (const [w, l] of [[0.15, 0.02], [0.09, 0.6], [0.03, 1]]) { x.lineWidth = u * w; x.strokeStyle = css(tone(G, l)); path(x, slit(1.06)); x.stroke(); } }, { ol: 0, sh: 0 });
  // 峰の上に立つ、刃のような飾り
  S.layer((x) => { for (let i = 0; i < 6; i++) { const z = 0.62 - i * 0.27, y = 0.62 + 0.14 * Math.sin((i / 5) * 3.1), l = 0.34 + 0.2 * Math.sin((i / 5) * 3.1); horn(x, H.l([[0, y, z], [0, y + l * 0.6, z - l * 0.35], [0, y + l, z - l * 1.0]]), u * 0.085, G, { lw: 2.4, lum: 0.2 }); } }, { ol: 2.2, sh: 0.5, shB: 5 });
  glow(S.x, c[0], c[1], u * 1.1, '#ff9a20', 0.55); glow(S.x, c[0], c[1], u * 0.42, '#fffbd0', 0.85);
}
// 鱗の間に食い込んだ金貨と腕輪
const stud = (S, f, G, n, sd) => { const r = rng(sd), L = []; for (let i = 0; i < 6000 && L.length < n; i++) { const x = 40 + r() * 920, y = 40 + r() * 920, q = (y | 0) * W + (x | 0); if (f.M[q] > 0.5 && f.L[q] > 0.3 && f.M[q - 14] > 0.5 && f.M[q + 14] > 0.5 && !L.some((p) => Math.hypot(p[0] - x, p[1] - y) < 24)) L.push([x, y, r()]); } S.layer((x) => { for (const [a, b, k] of L) coin(x, a, b, 8 + k * 4, 0.5 + k * 0.4, k * 3, 0.5 + 0.25 * k, G); }, { ol: 1.6, sh: 0.5, shB: 4 }); };

export function fafnir(f = 0) {
  const S = new Scene(), R = rig(), r = rng(7), hot = f === 2, G = hot ? EMB : GOLD, C = hot ? HOT : SC, rim = hot ? '#ff7a30' : RIM;
  const skin = (x, m, g = 1) => { paint(x, m, C, { gain: g * 0.7, rim }); scales(x, m, { size: 6.4, gap: 6, cols: () => C, dir: m.dir, rim, gain: g }); };
  glow(S.x, 520, 560, 470, hot ? '#ff5a1a' : '#c8881c', hot ? 0.5 : 0.36);
  // ---- 山の奥と上
  hoard(S, R, G, 1500, (x, z) => z < 3.2, { seed: 3, lum: hot ? 0.1 : 0 });
  const whole = [NECK[0], ...COIL];
  const spk = (bone, n, w0, h0) => spikes(R, bone, Array.from({ length: n }, (_, i) => [0.03 + (i / n) * 0.94, 0, h0 * (0.8 + 0.4 * ((i * 7) % 3) / 2), w0]), { cols: HN, ref: [0, 1, 0], ribs: 0, lum: 0.05, lean: 0.55 });
  const tube = (bone, g, o = {}) => { const m = form(R, [bone], { k: 11, th: 13, bumps: o.bumps }); hide(S, m, C, { rim, size: 10.5, gain: g, ol: 4, hot, ...o }); return m; };
  // ---- 体の奥の半周 → 首から前足 → 手前の半周
  // 尾ととぐろの輪は、それぞれ 1 本で描き（分けると、切れ目の丸い端が腕や塊に見える）、手前の分だけを、山と首のあとから重ね直す
  const again = (list, pad = 5) => { const c = canvas(), y = c.getContext('2d'); for (const q of list) { const p = R.p(...q); y.beginPath(); y.arc(p[0], p[1], p[2] * 1.02 + pad, 0, 7); y.fill(); } y.globalCompositeOperation = 'source-in'; y.drawImage(S.c, 0, 0); return c; };
  const tail = curve(TAIL, 8), kt = tail.findIndex((q, i) => i > 12 && q[2] > -0.6), loop = curve(whole, 6);
  { const s = spk(tail.slice(0, kt + 2), 14, 0.12, 0.42); s.back(S); const m = tube(tail, 0.92); s.front(S); stud(S, m, G, 14, 8); }
  const tailFront = again(curve(tail.slice(kt), 2));
  for (const b of [loop.slice(0, 31), loop.slice(49)]) spk(b, b.length > 20 ? 16 : 6, 0.17, 0.6).back(S);
  { const m = tube(loop, 0.96); stud(S, m, G, 24, 5); }
  spk(loop.slice(0, 31), 16, 0.17, 0.6).front(S);
  const coilFront = again(curve(loop.slice(29, 50), 2));
  hoard(S, R, G, 900, (x, z, q) => q < 3.0 && z > -1.4, { seed: 9, lum: hot ? 0.1 : 0.02, y: 0.25 });
  // 首：腹の蛇腹と、背のとげ
  { const s = spikes(R, NECK, Array.from({ length: 15 }, (_, i) => [0.08 + i * 0.062, 0, 0.95 - i * 0.03, 0.17]), { cols: HN, ref: [0.3, 0.55, -0.85], ribs: 0, lum: 0.05, lean: 0.7 }); s.back(S);
    const side = [0.62, -0.62].flatMap((k) => seam(NECK.slice(2).map((q) => V.add(q.slice(0, 3), [k * q[3], 0, q[3] * 0.6])), 0.08, -0.14));
    const m = tube(NECK, 1, { over: (x, q) => plates(x, R, q, NECK.slice(1), [-0.42, -0.3, 0.9], 42, 34, hot ? EMB : BL, { gain: hot ? 1.1 : 0.94, rim }), bumps: side, veins: 13 }); s.front(S); stud(S, m, G, 7, 11); }
  { const s = spk(loop.slice(29, 50), 13, 0.17, 0.6); s.back(S); S.x.drawImage(coilFront, 0, 0); s.front(S); }
  // ---- 尾：とぐろの外を後ろから回って、手前で黄金に半分うもれ、右で跳ね上がる
  { const s = spk(tail.slice(kt), 17, 0.12, 0.42); s.back(S); S.x.drawImage(tailFront, 0, 0); s.front(S); const p = R.p(...TAIL[TAIL.length - 1].slice(0, 3)); S.layer((x) => { for (const [a, l, w] of [[-104, 74, 15], [-150, 46, 11], [-62, 46, 11]]) { const d = a * D2R; horn(x, [[p[0], p[1] + 8], [p[0] + Math.cos(d) * l * 0.6, p[1] + Math.sin(d) * l * 0.6], [p[0] + Math.cos(d + 0.2) * l, p[1] + Math.sin(d + 0.2) * l]], w, HN, { lw: 2.6, lum: 0.06 }); } }, { ol: 2.6, sh: 0 }); }
  // ---- 手前に崩れた黄金：体の裾を埋める
  hoard(S, R, G, 1900, (x, z, q) => q > 5.0 && z > -0.4, { seed: 21, lum: hot ? 0.14 : 0.05, h: 0.5, y: 0.02 });
  // ---- 頭
  const H = R.sub(HEADP, ...HROT, HK), g = H.p(0, 0, 0.6), near = V.dot([1, 0, 0], H.view()) > 0 ? 1 : -1;
  glow(S.x, g[0], g[1], 170, hot ? '#ff6a20' : '#ffc040', 0.32);
  // しころ：首の上の方を、頭より先に覆う
  if (f) mail(S, R, NECK.slice(5), G);
  const breath = hot ? ['#fffbd8', '#ffb030', '#c83404', '#2a0602'] : ['#f4ffd0', '#b4e83a', '#4a6a08', '#0c1002'];
  dragonHead(S, H, { cols: C.map((_, i) => tone(C, Math.min(1, i * 0.25 + (i ? 0.05 : 0)))), under: hot ? EMB : BL, horns: HN, eye: hot ? ['#ffffff', '#ffd040', '#ff3a00'] : ['#fffff0', '#ffd23a', '#b86a00'], jaw: f ? 38 : 26, rim, breath, glow: f ? 0.6 : 0.42, size: 7.4 });
  if (f) { helm(S, H, G, near); }
  { const m = H.p(0, -0.45, 1.7), u = H.u(0, 0, 1.4); glow(S.x, m[0], m[1], u * 1.0, breath[1], 0.45); glow(S.x, m[0], m[1], u * 0.4, '#ffffff', 0.35); }
  return S.finish({ fit: false, edge: hot ? '#ffc08a' : '#ffe6a8', edgeA: 0.75, glow: [[520, 560, 470, hot ? '#d8400c' : '#8a5a10', 0.36], [g[0], g[1], 180, hot ? '#ff5a1a' : '#c89020', 0.34]] });
}
// ---------------------------------------------------------------- 這う姿（真上から。右が前）
// 0 頭・1 兜の頭・2 燠の頭・3 胴・4 燠の胴
export const above = (k, c) => new Rig({ yaw: 90, pitch: 86, k, c, at: [0, 0, 0], eye: 40 });
export function fafnircrawl(n = 0) {
  const S = new Scene(), hot = n === 2 || n === 4, C = hot ? HOT : SC, G = hot ? EMB : GOLD, rim = hot ? '#ff7a30' : RIM;
  if (n < 3) {
    const R = above(148, [545, 500]), H = R.sub([0, 0, 0], 0, 0, 0, 1);
    // 首の付け根（胴とつながる所）
    { const b = [[0, -0.5, -3.6, 0.9], [0, -0.4, -2.2, 0.78], [0, -0.2, -0.9, 0.6], [0, -0.1, -0.2, 0.42]], m = form(R, [b], { k: 9, th: 10 }); const s = spikes(R, b, Array.from({ length: 6 }, (_, i) => [0.05 + i * 0.13, 0, 0.55, 0.16]), { cols: HN, ref: [0, 1, 0], ribs: 0, lum: 0.05, lean: 0.95 }); hide(S, m, C, { rim, size: 17, hot }); s.front(S); s.back(S); }
    dragonHead(S, H, { cols: C.map((_, i) => tone(C, Math.min(1, i * 0.25 + (i ? 0.05 : 0)))), under: hot ? EMB : BL, horns: HN, eye: hot ? ['#ffffff', '#ffd040', '#ff3a00'] : ['#fffff0', '#ffd23a', '#b86a00'], jaw: 8, rim, breath: ['#f4ffd0', '#b4e83a', '#4a6a08', '#0c1002'], glow: 0.2, size: 15 });
    if (n) crown(S, H, G);
    for (const s of [-1, 1]) { const e = H.p(0.36 * s, 0.24, 0.66); glow(S.x, e[0], e[1], 70, hot ? '#ff6a20' : n ? '#ff9a20' : '#ffd23a', 0.8); glow(S.x, e[0], e[1], 26, '#ffffff', 0.7); }
  } else {
    // 胴：端から端まで。左右の端がつながるように、はみ出した分を重ねてぼかす（周期 PERIOD）
    const R = above(100, [500, 500]), b = [[0, 0, -9, 1.62], [0, 0, 0, 1.62], [0, 0, 9, 1.62]], m = form(R, [b], { k: 9, th: 10 });
    hide(S, m, C, { rim, size: 21, hot, veins: 34 });
    // 両脇の腹の板が少しだけのぞく・背の金の鎖・食い込んだ金貨
    const r = rng(6); S.layer((x) => { for (let i = 0; i < 12; i++) { const px = (i * 83 + 40) % 1000, py = 500 + (i % 2 ? 1 : -1) * (46 + r() * 66); (i % 4 === 3 ? torc : coin)(x, px, py, 17 + r() * 7, 0.72 + r() * 0.2, r() * 3, 0.6 + r() * 0.2, G); } }, { ol: 2, sh: 0.5, shB: 5 });
    S.layer((x) => { for (let i = -1; i < 11; i++) { const px = i * 100 + 60; horn(x, [[px + 34, 500], [px, 497], [px - 52, 500]], 21, HN, { lw: 3, lum: 0.14, ribs: 3 }); } }, { ol: 2.6, sh: 0.7, shB: 7 });
  }
  const c = S.finish({ fit: false, edge: hot ? '#ffc08a' : '#ffe6a8', edgeA: 0.6, glow: [] });
  if (n < 3) { const x = c.getContext('2d'), g = x.createLinearGradient(10, 0, 190, 0); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, 0, 190, W); x.globalCompositeOperation = 'source-over'; }
  return n === 3 || n === 4 ? wrap(c) : c;
}
// 真上から見た兜：金の峰と、左右の帯
function crown(S, H, G) {
  const u = H.u(0, 0, 0.6), f = form(H, [[[0, 0.18, -0.62, 0.5], [0, 0.28, -0.1, 0.5], [0, 0.22, 0.42, 0.42], [0, 0.1, 0.95, 0.27], [0, 0.0, 1.5, 0.14]]], { k: 7, th: 9 }), line = (x, pts, w, l) => { const q = H.l(pts); ink(x, q, u * w * 1.8, css(tone(G, 0.02)), 0.9, 0.9); ink(x, q, u * w, css(tone(G, l)), 0.9, 0.9); };
  S.layer((x) => { paint(x, f, IRON, { gain: 0.6, rim: RIM }); for (const s of [-1, 1]) { line(x, [[0.44 * s, 0.4, -0.8], [0.5 * s, 0.4, -0.1], [0.38 * s, 0.4, 0.42], [0.18 * s, 0.3, 0.95]], 0.07, 0.52); for (const z of [-0.5, -0.1, 0.3]) line(x, [[0.05 * s, 0.7, z], [0.46 * s, 0.4, z + 0.03]], 0.05, 0.5); } line(x, [[0, 0.7, -1.05], [0, 0.78, 0.2], [0, 0.2, 1.55]], 0.15, 0.62);
    x.save(); x.globalCompositeOperation = 'destination-out'; for (const s of [-1, 1]) { const e = H.p(0.35 * s, 0.24, 0.66); x.beginPath(); x.ellipse(e[0], e[1], u * 0.17, u * 0.09, s * -0.35, 0, 7); x.fill(); } x.restore(); }, { ol: 3.2, sh: 0.8, shB: 7 });
}
// 左右の端がつながる胴の絵：右へはみ出した WRAP の分を、左の端に重ねて溶かす。使うのは 0〜PERIOD
const WRAP = 200;
export function wrap(c) {
  const t = canvas(), x = t.getContext('2d'), k = canvas(), y = k.getContext('2d');
  x.drawImage(c, 0, 0);
  y.drawImage(c, WRAP - W, 0); y.globalCompositeOperation = 'destination-in'; const g = y.createLinearGradient(0, 0, WRAP, 0); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); y.fillStyle = g; y.fillRect(0, 0, W, W);
  x.drawImage(k, 0, 0); x.clearRect(W - WRAP, 0, WRAP, W);
  return t;
}
// 書き出した絵の上の位置（幅を 1 とした値）：口・目・胸・山の頂。js/fafnir.js に写す
export const fafnirSpots = () => { const R = rig(), H = R.sub(HEADP, ...HROT, HK), at = (p) => [+(p[0] / W).toFixed(3), +(p[1] / W).toFixed(3)]; return { mouth: at(H.p(0, -0.45, 1.9)), eye: at(H.p(0.3, 0.22, 0.68)), chest: at(R.p(0.4, 4.9, 0.2)), body: at(R.p(0, 3, 0)) }; };
