// =====================================================================
//  ラスボスの絵を描く道具（書き出し用。アプリからは読まない）
//  1. 骨格（太さを持った曲線）や輪郭から、厚みの地図（H）と形（M）を作る：tubes・solid
//  2. 厚みから面の向きを出し、左上の光で明るさの地図（Lum）を作る：shade
//  3. 明るさに沿って、毛・羽・鱗・布の筋を 1 本ずつ描く：fur・feather・scales・cloth
//  4. 部品ごとに 1 枚の層にし、下の層へ影を落とし、黒い輪郭を付けて重ねる：Scene.layer
//  座標は 0〜1000（500, 500 が敵の中心。敵の半径は 244）
// =====================================================================
export const W = 1000, TAU = Math.PI * 2, D2R = Math.PI / 180;
export const canvas = (w = W, h = W) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hexC = new Map();
export const hex = (h) => { if (Array.isArray(h)) return h; let v = hexC.get(h); if (!v) hexC.set(h, v = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))); return v; };
export const mix = (a, b, t) => { a = hex(a); b = hex(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
export const css = (c, a = 1) => { c = hex(c); return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`; };
// 暗い → 明るいの色の段（何色でも）から t（0〜1）の色
export const tone = (cols, t) => { const n = cols.length - 1, x = clamp(t) * n, i = Math.min(n - 1, x | 0); return mix(cols[i], cols[i + 1], x - i); };
export function rng(s) { let a = s | 0 || 1; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const h2 = (x, y) => { let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export function noise(x, y) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(h2(i, j), h2(i + 1, j), u), lerp(h2(i, j + 1), h2(i + 1, j + 1), u), v); }
// ひび割れた板の模様：[いちばん近い板との境までの近さ（0 が境）, 板ごとの乱数]
export function cells(x, y) {
  const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) { const p = i + u, q = j + v, h = h2(p, q), k = h2(p + 57, q + 131), d = Math.hypot(p + 0.15 + h * 0.7 - x, q + 0.15 + k * 0.7 - y); if (d < a) { b = a; a = d; id = h2(p + 9, q + 23); } else if (d < b) b = d; }
  return [b - a, id];
}
export const fbm = (x, y) => noise(x, y) * 0.55 + noise(x * 2.1 + 7, y * 2.1) * 0.28 + noise(x * 4.3, y * 4.3 + 3) * 0.17;

// なめらかな曲線の点（Catmull-Rom）。点は [x, y, …] 何個の数でもよい
export function curve(pts, n = 12, close = false) {
  const out = [], N = pts.length, at = (i) => (close ? pts[(i + N) % N] : pts[clamp(i, 0, N - 1)]);
  for (let i = 0; i < (close ? N : N - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; out.push(b.map((_, k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3))); }
  }
  if (!close) out.push(pts[N - 1].slice());
  return out;
}
// 輪郭のパス。点の 3 つめが 1 なら角（なめらかにしない）
export function path(x, pts, close = true) {
  const n = pts.length;
  x.beginPath();
  for (let i = 0; i < (close ? n : n - 1); i++) {
    const g = (k) => (close ? pts[(k + n) % n] : pts[clamp(k, 0, n - 1)]), b = g(i), c = g(i + 1), a = b[2] ? b : g(i - 1), d = c[2] ? c : g(i + 2);
    if (!i) x.moveTo(b[0], b[1]);
    const k1 = b[2] ? 3 : 6, k2 = c[2] ? 3 : 6;
    x.bezierCurveTo(b[0] + (c[0] - a[0]) / k1, b[1] + (c[1] - a[1]) / k1, c[0] - (d[0] - b[0]) / k2, c[1] - (d[1] - b[1]) / k2, c[0], c[1]);
  }
  if (close) x.closePath();
}
export const poly = (x, pts) => { x.beginPath(); for (const q of pts) x.lineTo(q[0], q[1]); x.closePath(); };
// 位置・大きさ・向き・左右の反転をまとめて変える
export const place = (pts, x, y, k = 1, a = 0, fx = 1) => { const c = Math.cos(a) * k, s = Math.sin(a) * k; return pts.map((q) => { const u = q[0] * fx, v = q[1], r = q.slice(); r[0] = x + u * c - v * s; r[1] = y + u * s + v * c; return r; }); };
export const alphaOf = (c) => { const d = c.getContext('2d').getImageData(0, 0, W, W).data, m = new Float32Array(W * W); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] / 255; return m; };
export const maskOf = (draw) => { const c = canvas(), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; draw(x); return alphaOf(c); };
export function blur(a, r) {
  // 箱ぼかしを 3 回（ガウスに近い）
  let s = a; r = Math.max(1, Math.round(r * 0.6));
  for (let p = 0; p < 3; p++) for (const ver of [0, 1]) {
    const o = new Float32Array(W * W), st = ver ? W : 1, ln = ver ? 1 : W, n = 2 * r + 1;
    for (let j = 0; j < W; j++) { let t = 0; const b = j * ln; for (let i = -r; i <= r; i++) t += s[b + clamp(i, 0, W - 1) * st]; for (let i = 0; i < W; i++) { o[b + i * st] = t / n; t += s[b + Math.min(W - 1, i + r + 1) * st] - s[b + Math.max(0, i - r) * st]; } }
    s = o;
  }
  return s;
}

// ---------------------------------------------------------------- 形
// 骨格から。elems：[[x, y, 太さ, 厚みの底上げ?], …] の曲線の並び。k は、つなぎ目のなじませ方
export function tubes(elems, k = 16) {
  const S = new Float32Array(W * W).fill(1e4), H = new Float32Array(W * W);
  for (const el of elems) {
    const c = curve(el.map((q) => [q[0], q[1], q[2], q[3] || 0]), 10), sd = new Float32Array(W * W).fill(1e4), hh = new Float32Array(W * W);
    for (let i = 0; i < c.length - 1 || (c.length === 1 && i < 1); i++) {
      const a = c[i], b = c[Math.min(c.length - 1, i + 1)], R = Math.max(a[2], b[2]) + k + 2, dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1e-6;
      const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0]) - R)), x1 = Math.min(W - 1, Math.ceil(Math.max(a[0], b[0]) + R)), y0 = Math.max(0, Math.floor(Math.min(a[1], b[1]) - R)), y1 = Math.min(W - 1, Math.ceil(Math.max(a[1], b[1]) + R));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / l2), d = Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t), r = a[2] + (b[2] - a[2]) * t, z = a[3] + (b[3] - a[3]) * t, q = y * W + x;
        if (d - r < sd[q]) sd[q] = d - r;
        const h = d < r ? z + Math.sqrt(r * r - d * d) : 0;
        if (h > hh[q]) hh[q] = h;
      }
    }
    for (let q = 0; q < S.length; q++) {
      if (sd[q] > 900) continue;
      if (S[q] > 900) { S[q] = sd[q]; H[q] = hh[q]; continue; }
      // なめらかな合体
      const e = Math.max(k - Math.abs(S[q] - sd[q]), 0) / k;
      S[q] = Math.min(S[q], sd[q]) - e * e * k * 0.25;
      const m = Math.max(k * 1.6 - Math.abs(H[q] - hh[q]), 0) / (k * 1.6);
      H[q] = Math.max(H[q], hh[q]) + m * m * k * 0.4;
    }
  }
  const M = new Float32Array(W * W);
  for (let q = 0; q < M.length; q++) M[q] = clamp(0.5 - S[q]);
  return { M, H };
}
// 輪郭から。T は縁の丸みの幅、bumps は [x1, y1, x2, y2, 幅, 高さ]（高さが負ならくぼみ）
export function solid(M, T = 40, bumps = []) {
  // 距離変換（2 回の走査）
  const D = new Float32Array(W * W), A = 1, B = 1.4142;
  for (let i = 0; i < D.length; i++) D[i] = M[i] > 0.5 ? 1e4 : 0;
  for (let y = 1; y < W; y++) for (let x = 1; x < W - 1; x++) { const q = y * W + x; if (D[q]) D[q] = Math.min(D[q], D[q - 1] + A, D[q - W] + A, D[q - W - 1] + B, D[q - W + 1] + B); }
  for (let y = W - 2; y >= 0; y--) for (let x = W - 2; x > 0; x--) { const q = y * W + x; if (D[q]) D[q] = Math.min(D[q], D[q + 1] + A, D[q + W] + A, D[q + W + 1] + B, D[q + W - 1] + B); }
  let H = new Float32Array(W * W);
  for (let i = 0; i < H.length; i++) if (D[i]) { const t = 1 - Math.min(1, D[i] / T); H[i] = T * Math.sqrt(1 - t * t); }
  H = blur(H, Math.max(2, T * 0.12));
  addBumps(H, bumps);
  return { M, H };
}
export function addBumps(H, bumps) {
  const seg = (x1, y1, x2, y2, r, put) => {
    const dx = x2 - x1, dy = y2 - y1, l2 = dx * dx + dy * dy || 1e-6, R = r * 1.9;
    for (let y = Math.max(0, Math.floor(Math.min(y1, y2) - R)); y <= Math.min(W - 1, Math.max(y1, y2) + R); y++) for (let x = Math.max(0, Math.floor(Math.min(x1, x2) - R)); x <= Math.min(W - 1, Math.max(x1, x2) + R); x++) {
      const t = clamp(((x - x1) * dx + (y - y1) * dy) / l2), d = Math.hypot(x - x1 - dx * t, y - y1 - dy * t) / r;
      if (d < 1.9) put(y * W + x, d);
    }
  };
  // 7 番目に同じ印を持つ線分は 1 本の筋としてまとめる（継ぎ目がこぶにならない）
  const G = new Map();
  for (const q of bumps) { const [x1, y1, x2, y2, r, h, id] = q; if (id) { if (!G.has(id)) G.set(id, []); G.get(id).push(q); } else seg(x1, y1, x2, y2, r, (i, d) => { H[i] += h * Math.exp(-d * d * 1.6); }); }
  for (const l of G.values()) { const m = new Map(); l.forEach(([x1, y1, x2, y2, r, , , k = 1]) => seg(x1, y1, x2, y2, r, (i, d) => { const v = Math.exp(-d * d * 1.6) * k; if (!(m.get(i) >= v)) m.set(i, v); })); const h = l[0][5]; for (const [i, v] of m) H[i] += h * v; }
}
// 明るさの地図。左上からの光、くぼみの暗さ、右下からの縁の光
const LK = [-0.52, -0.62, 0.587];
export function shade(F, o = {}) {
  const { M, H } = F, k = o.k || 1, hs = blur(H, o.soft || 2.5), ao = blur(H, o.ao || 26), L = new Float32Array(W * W), R = new Float32Array(W * W);
  for (let y = 1; y < W - 1; y++) for (let x = 1; x < W - 1; x++) {
    const q = y * W + x;
    if (M[q] <= 0) continue;
    const gx = (hs[q + 1] - hs[q - 1]) * 0.5 * k, gy = (hs[q + W] - hs[q - W]) * 0.5 * k, l = 1 / Math.sqrt(gx * gx + gy * gy + 1), nx = -gx * l, ny = -gy * l;
    const d = nx * LK[0] + ny * LK[1] + l * LK[2], a = clamp((H[q] - ao[q]) * 0.012, -0.22, 0.12);
    L[q] = clamp((o.amb ?? 0.12) + Math.max(0, d * 0.62 + 0.24) ** 1.35 * (o.key ?? 1.0) + a);
    R[q] = clamp((nx * 0.72 + ny * 0.62) * 1.1 - 0.25) * (1 - l) ** 1.2;
  }
  F.L = L; F.R = R; F.sm = hs;
  return F;
}
// 明るさの地図をそのまま塗る。cols は色の段、または (x, y, 明るさ) => 色の段。tex(x, y) は明るさへの足し引き
export function paint(x, F, cols, o = {}) {
  const im = x.createImageData(W, W), d = im.data, { M, L, R } = F, rim = hex(o.rim || '#8fb8ff'), ra = o.rimA ?? 0.5, fn = typeof cols === 'function';
  const lut = fn ? null : Array.from({ length: 256 }, (_, i) => tone(cols, i / 255));
  for (let q = 0; q < M.length; q++) {
    if (M[q] <= 0) continue;
    const X = q % W, Y = (q / W) | 0, t = clamp(L[q] * (o.gain || 1) + (o.tex ? o.tex(X, Y, L[q]) : 0)), c = fn ? tone(cols(X, Y, t), t) : lut[(t * 255) | 0], r = R[q] * ra;
    d[q * 4] = c[0] + (rim[0] - c[0]) * r; d[q * 4 + 1] = c[1] + (rim[1] - c[1]) * r; d[q * 4 + 2] = c[2] + (rim[2] - c[2]) * r; d[q * 4 + 3] = M[q] * 255;
  }
  const c = canvas(); c.getContext('2d').putImageData(im, 0, 0);
  x.drawImage(c, 0, 0);
}

// ---------------------------------------------------------------- 毛
// 流れの向き：近くの目印 [x, y, 角度（度）, 長さの倍率?] をならす
export function flow(guides, p = 2.2) {
  const G = 50, S = W / G, ax = new Float32Array(G * G), ay = new Float32Array(G * G), al = new Float32Array(G * G);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { let sx = 0, sy = 0, sl = 0, sw = 0; for (const g of guides) { const w = 1 / (((g[0] - i * S) ** 2 + (g[1] - j * S) ** 2) ** (p / 2) + 1); sx += Math.cos(g[2] * D2R) * w; sy += Math.sin(g[2] * D2R) * w; sl += (g[3] || 1) * w; sw += w; } ax[j * G + i] = sx / sw; ay[j * G + i] = sy / sw; al[j * G + i] = sl / sw; }
  return (x, y) => { const u = clamp(x / S, 0, G - 1.01), v = clamp(y / S, 0, G - 1.01), i = u | 0, j = v | 0, f = u - i, g = v - j, q = j * G + i, b = (a) => (a[q] * (1 - f) + a[q + 1] * f) * (1 - g) + (a[q + G] * (1 - f) + a[q + G + 1] * f) * g; return [Math.atan2(b(ay), b(ax)), b(al)]; };
}
// 先の細い 1 本
export function hair(x, px, py, a, len, w, bend, col) {
  const cx = Math.cos(a), sy = Math.sin(a), nx = -sy, ny = cx, mx = px + cx * len * 0.55 + nx * bend * 0.5, my = py + sy * len * 0.55 + ny * bend * 0.5, ex = px + cx * len + nx * bend, ey = py + sy * len + ny * bend;
  x.beginPath(); x.moveTo(px + nx * w * 0.5, py + ny * w * 0.5); x.quadraticCurveTo(mx + nx * w * 0.6, my + ny * w * 0.6, ex, ey); x.quadraticCurveTo(mx - nx * w * 0.6, my - ny * w * 0.6, px - nx * w * 0.5, py - ny * w * 0.5); x.closePath();
  x.fillStyle = col; x.fill();
}
// 形の中いっぱいに毛を植える。cols(x, y) は色の段、dir は flow の戻り値
export function fur(x, F, o) {
  const { M, L, R } = F, r = rng(o.seed || 5), sp = o.gap || 7, P = [], dir = o.dir, jit = o.jit ?? 0.16, rim = hex(o.rim || '#9cc4ff'), ra = o.rimA ?? 0.6;
  for (let y = sp; y < W - sp; y += sp) for (let i = sp; i < W - sp; i += sp) { const px = i + (r() - 0.5) * sp * 1.5, py = y + (r() - 0.5) * sp * 1.5, q = (py | 0) * W + (px | 0); if (!(M[q] > 0.5) || (o.where && r() > o.where(px, py))) continue; const [a, l] = dir(px, py); P.push([px * Math.cos(a) + py * Math.sin(a) + r() * sp * 1.4, px, py, a, l, q]); }
  // 流れの先から先に描き、手前の毛が重なるようにする
  P.sort((a, b) => b[0] - a[0]);
  for (const [, px, py, a, l, q] of P) {
    const len = (o.len || 24) * l * (0.7 + r() * 0.6), w = (o.w || 4.2) * (0.7 + r() * 0.6), t = clamp(L[q] * (o.gain || 1) + (r() - 0.5) * 2 * jit + (o.add || 0)), cs = o.cols(px, py), c = mix(tone(cs, t), rim, R[q] * ra), aa = a + (r() - 0.5) * (o.mess ?? 0.35), bd = (r() - 0.5) * len * (o.curl ?? 0.35);
    if (o.under !== 0) hair(x, px + 0.9, py + 1.3, aa, len, w * 1.25, bd, css(mix(tone(cs, t * 0.35), '#02030a', 0.5), o.under ?? 0.55));
    hair(x, px, py, aa, len, w, bd, css(c));
  }
}
// 筋の模様（虎の縞など）：先の細い帯を並べた地図。[[点…], 太さ]
export function bands(list, wk = 1.35) {
  return maskOf((x) => { for (const [pts, w, w0 = 0.15, w1 = 0] of list) ribbon(x, pts, (t) => w * wk * (t < 0.35 ? lerp(w0, 1, sstep(0, 0.35, t)) : lerp(1, w1, sstep(0.35, 1, t)))); });
}
// 毛を植えたあとで、模様をもう一度うすく重ねてはっきりさせる
export function overlay(x, m, col, a = 0.5) { const im = x.createImageData(W, W), c = hex(col); for (let q = 0; q < m.length; q++) if (m[q]) { im.data[q * 4] = c[0]; im.data[q * 4 + 1] = c[1]; im.data[q * 4 + 2] = c[2]; im.data[q * 4 + 3] = m[q] * 255 * a; } const t = canvas(); t.getContext('2d').putImageData(im, 0, 0); x.save(); x.globalCompositeOperation = 'source-atop'; x.filter = 'blur(1.6px)'; x.drawImage(t, 0, 0); x.restore(); }
export function ribbonPts(pts, wf, n = 10) {
  const c = curve(pts, n), A = [], B = [];
  c.forEach((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, w = wf(i / (c.length - 1)); A.push([p[0] - (dy / d) * w, p[1] + (dx / d) * w]); B.push([p[0] + (dy / d) * w, p[1] - (dx / d) * w]); });
  return [...A, ...B.reverse()];
}
export function ribbon(x, pts, wf, n) { poly(x, ribbonPts(pts, wf, n)); x.fill(); }
// 線：両端が細い
export function ink(x, pts, w, col = '#04050c', w0 = 0.2, w1 = 0) { x.fillStyle = col; ribbon(x, pts, (t) => w * 0.5 * (t < 0.3 ? lerp(w0, 1, t / 0.3) : lerp(1, w1, ((t - 0.3) / 0.7) ** 1.4))); }

// ---------------------------------------------------------------- 羽
// 根元 (px, py) から角度 a（ラジアン）へ伸びる 1 枚。o.bend は先の曲がり、o.lum は明るさ
export function feather(x, px, py, a, len, wid, cols, o = {}) {
  const N = 16, b = o.bend || 0, lum = o.lum ?? 0.5, C = [], ca = (t) => a + b * t, r = rng(o.seed || (px * 13 + py * 7) | 0);
  let X = px, Y = py;
  for (let i = 0; i <= N; i++) { C.push([X, Y, ca(i / N)]); X += Math.cos(ca(i / N)) * len / N; Y += Math.sin(ca(i / N)) * len / N; }
  const w = (t, s) => wid * (s > 0 ? 0.62 : 0.42) * (Math.min(1, t / 0.18) ** 0.6 * 0.55 + 0.45) * (t > 0.72 ? Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.28) ** (o.round ? 2.2 : 1.6))) : 1);
  const side = (s, k = 1) => C.map((c, i) => [c[0] - Math.sin(c[2]) * w(i / N, s) * s * k, c[1] + Math.cos(c[2]) * w(i / N, s) * s * k]);
  const out = [...side(1), ...side(-1).reverse()];
  poly(x, out); x.lineJoin = 'round'; x.strokeStyle = o.line || '#03040c'; x.lineWidth = o.lw || 3; x.stroke();
  const g = x.createLinearGradient(C[0][0], C[0][1], C[N][0], C[N][1]);
  g.addColorStop(0, css(tone(cols, lum * 0.25))); g.addColorStop(0.45, css(tone(cols, lum * 0.8))); g.addColorStop(0.85, css(tone(cols, lum * 1.15))); g.addColorStop(1, css(tone(cols, lum * 1.35)));
  x.fillStyle = g; x.fill();
  x.save(); poly(x, out); x.clip();
  // 羽枝：軸から斜め先へ。1 本ずつ明るさを変え、ところどころ割れ目を入れる
  for (const s of [1, -1]) for (let i = 1; i < len / 3.2; i++) {
    const t = i / (len / 3.2), c = C[Math.min(N, Math.round(t * N))], n = s > 0 ? 0.62 : 0.42, an = c[2] + s * (0.62 - t * 0.2), q = wid * n * 1.5, gap = r() < 0.07;
    x.strokeStyle = gap ? 'rgba(2,3,10,.8)' : css(tone(cols, clamp(lum * (0.55 + t * 0.7) + (r() - 0.5) * 0.3 + (s < 0 ? 0.12 : -0.06))), 0.75); x.lineWidth = gap ? 1.8 : 1.1;
    x.beginPath(); x.moveTo(c[0], c[1]); x.lineTo(c[0] + Math.cos(an) * q, c[1] + Math.sin(an) * q); x.stroke();
  }
  if (o.tip) { const t = x.createLinearGradient(C[Math.round(N * 0.66)][0], C[Math.round(N * 0.66)][1], C[N][0], C[N][1]); t.addColorStop(0, css(o.tip, 0)); t.addColorStop(1, css(o.tip, o.tipA ?? 0.85)); x.fillStyle = t; poly(x, out); x.fill(); }
  x.restore();
  // 縁の光と軸
  x.strokeStyle = css(tone(cols, clamp(lum + 0.4)), 0.7); x.lineWidth = 1.1; x.beginPath(); side(-1, 0.93).forEach((q) => x.lineTo(q[0], q[1])); x.stroke();
  x.fillStyle = css(tone(cols, clamp(lum + 0.45))); poly(x, [...C.map((c, i) => [c[0] - Math.sin(c[2]) * lerp(1.7, 0.3, i / N), c[1] + Math.cos(c[2]) * lerp(1.7, 0.3, i / N)]), ...C.map((c, i) => [c[0] + Math.sin(c[2]) * lerp(1.7, 0.3, i / N), c[1] - Math.cos(c[2]) * lerp(1.7, 0.3, i / N)]).reverse()]); x.fill();
}
// 並んだ羽 1 列。line は根元の並ぶ曲線、a・len・wid は [始め, 終わり]（度・長さ・幅）
export function row(x, line, n, a, len, wid, cols, o = {}) {
  const c = curve(line, 20), r = rng(o.seed || 3), idx = Array.from({ length: n }, (_, i) => i);
  if (o.rev) idx.reverse();
  for (const i of idx) { const t = n > 1 ? i / (n - 1) : 0, p = c[Math.round(t * (c.length - 1))], e = o.ease ? o.ease(t) : t; feather(x, p[0], p[1], (lerp(a[0], a[1], e) + (r() - 0.5) * (o.mess ?? 4)) * D2R, (Array.isArray(len) ? lerp(len[0], len[1], t) : len(t)) * (0.94 + r() * 0.12), lerp(wid[0], wid[1], t), cols, { ...o, seed: i * 31 + 7, lum: (o.lum ?? 0.5) * (0.9 + r() * 0.2) * (o.lumT ? o.lumT(t) : 1), bend: (o.bend || 0) * (Array.isArray(o.bendT) ? lerp(o.bendT[0], o.bendT[1], t) : 1) }); }
}

// 毛の束・炎の舌：根元 (px, py) から S 字にうねって細くなる。筋を中に通す
export function lock(x, px, py, a, len, w, bend, cols, o = {}) {
  const N = 14, r = rng(o.seed || (px * 7 + py * 3) | 0), C = [], lum = o.lum ?? 0.5, s = o.wave ?? 0.5;
  let X = px, Y = py;
  for (let i = 0; i <= N; i++) { const t = i / N; C.push([X, Y]); const b = a + bend * t + Math.sin(t * 5.2 + r() * 0.2) * s * 0.5; X += Math.cos(b) * len / N; Y += Math.sin(b) * len / N; }
  const wf = (t) => w * 0.5 * (0.5 + 0.5 * Math.sin(Math.min(1, t * 2.4 + 0.1) * Math.PI * 0.5)) * (1 - t) ** 1.05 * (o.root ? Math.min(1, 0.08 + t * 5) : 1), out = ribbonPts(C, wf, 2);
  poly(x, out); x.strokeStyle = o.line || '#0a0206'; x.lineWidth = o.lw ?? 3; x.lineJoin = 'round'; x.stroke();
  const g = x.createLinearGradient(px, py, X, Y); g.addColorStop(0, css(tone(cols, lum * 0.3))); g.addColorStop(0.4, css(tone(cols, lum * 0.8))); g.addColorStop(1, css(tone(cols, lum * 1.5))); x.fillStyle = g; x.fill();
  x.save(); poly(x, out); x.clip();
  const n = Math.max(3, Math.round(w / 4.5));
  for (let j = 0; j < n; j++) {
    const v = ((j + 0.5) / n) * 2 - 1, d = (r() - 0.5) * 0.4, l = clamp(lum * (1 - v * 0.55 * (o.side || 1)) + (r() - 0.5) * 0.22);
    x.lineWidth = 1 + r() * 1.6; x.beginPath();
    for (let i = 0; i <= N; i++) { const A = C[Math.max(0, i - 1)], B = C[Math.min(N, i + 1)], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, q = wf(i / N) * (v + d * (i / N)); x.lineTo(C[i][0] - (dy / L) * q, C[i][1] + (dx / L) * q); }
    x.strokeStyle = css(j % 3 === 0 ? mix(tone(cols, l * 0.35), '#02030a', 0.4) : tone(cols, clamp(l * 1.35 + 0.08)), 0.8); x.stroke();
  }
  x.restore();
}

// しずく：(px, py) から下へ垂れ、先がふくらむ。l 長さ・w 太さ
export function drip(x, px, py, l, w, cols, o = {}) {
  const P = [[px - w * 0.3, py, 1], [px - w * 0.2, py + l * 0.3], [px - w * 0.22, py + l * 0.66], [px - w * 0.52, py + l * 0.86], [px, py + l + w * 0.2], [px + w * 0.52, py + l * 0.86], [px + w * 0.22, py + l * 0.66], [px + w * 0.2, py + l * 0.3], [px + w * 0.3, py, 1]];
  path(x, P); x.strokeStyle = o.line || '#0a0206'; x.lineWidth = o.lw || 3; x.lineJoin = 'round'; x.stroke(); const g = x.createLinearGradient(px - w * 0.5, 0, px + w * 0.5, 0); [0.62, 0.8, 0.45, 0.2].forEach((t, i) => g.addColorStop([0, 0.3, 0.65, 1][i], css(tone(cols, t)))); x.fillStyle = g; x.fill();
  x.fillStyle = css(tone(cols, 1), 0.9); x.beginPath(); x.ellipse(px - w * 0.16, py + l * 0.88, w * 0.09, w * 0.17, 0.2, 0, TAU); x.fill();
}
// ---------------------------------------------------------------- かたい部品
// 角・牙・爪：根元から先へ細くなる曲がった錐。ribs は輪の筋の数
export function horn(x, pts, w, cols, o = {}) {
  const c = curve(pts, 14), n = c.length - 1, wf = (t) => w * (1 - t) ** (o.pow || 0.8) * (o.base ? Math.min(1, 0.6 + t * 3) : 1), out = ribbonPts(pts, wf, 14);
  poly(x, out); x.lineJoin = 'round'; x.strokeStyle = o.line || '#03040c'; x.lineWidth = o.lw || 4; x.stroke();
  x.save(); poly(x, out); x.clip();
  // 断面の丸み：幅の方向に明暗の帯を重ねる
  const B = 9;
  for (let j = 0; j < B; j++) {
    const v = (j + 0.5) / B * 2 - 1;
    for (let i = 0; i < n; i++) {
      const a = c[i], b = c[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, W0 = wf(i / n), W1 = wf((i + 1) / n), nz = Math.sqrt(1 - v * v), l = (nx * v * LK[0] + ny * v * LK[1]) + nz * LK[2];
      const rib = o.ribs ? Math.sin((i / n) ** 0.8 * o.ribs * TAU) * 0.13 : 0, t = clamp((o.lum ?? 0.12) + Math.max(0, l) * 0.85 + rib + (i / n) * (o.tipLum ?? 0.12));
      x.fillStyle = css(tone(cols, t));
      const v0 = (j / B) * 2 - 1.02, v1 = ((j + 1) / B) * 2 - 0.98;
      x.beginPath(); x.moveTo(a[0] + nx * W0 * v0, a[1] + ny * W0 * v0); x.lineTo(b[0] + nx * W1 * v0 + dx * 0.1, b[1] + ny * W1 * v0 + dy * 0.1); x.lineTo(b[0] + nx * W1 * v1 + dx * 0.1, b[1] + ny * W1 * v1 + dy * 0.1); x.lineTo(a[0] + nx * W0 * v1, a[1] + ny * W0 * v1); x.closePath(); x.fill();
    }
  }
  x.restore();
  x.strokeStyle = css(tone(cols, 1), 0.55); x.lineWidth = 1; x.beginPath(); c.forEach((p, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, s = (-dy * LK[0] + dx * LK[1]) > 0 ? 1 : -1; x.lineTo(p[0] - (dy / d) * wf(i / n) * 0.55 * s, p[1] + (dx / d) * wf(i / n) * 0.55 * s); }); x.stroke();
}
export const BONE = ['#1c1426', '#8a7f92', '#e6dfd8', '#ffffff'];
// 光る目。a は傾き、slit は瞳の細さ（0 で丸い瞳なし）
export function eye(x, px, py, w, h, a, col, o = {}) {
  x.save(); x.translate(px, py); x.rotate(a);
  const lid = (k) => { x.beginPath(); x.moveTo(-w * k, h * 0.1); x.quadraticCurveTo(-w * 0.2 * k, -h * 1.15 * k, w * k, -h * 0.25); x.quadraticCurveTo(w * 0.25 * k, h * 1.05 * k, -w * k, h * 0.1); x.closePath(); };
  lid(1.34); x.fillStyle = '#04040a'; x.fill();
  lid(1); const g = x.createRadialGradient(-w * 0.05, -h * 0.05, 1, 0, 0, w * 0.95); g.addColorStop(0, '#ffffff'); g.addColorStop(0.2, css(col[0])); g.addColorStop(0.62, css(col[1])); g.addColorStop(1, css(col[2])); x.fillStyle = g; x.fill();
  x.save(); lid(1); x.clip();
  for (let i = 0; i < 30; i++) { const t = (i / 30) * TAU; x.strokeStyle = css(i % 2 ? col[0] : col[2], 0.5); x.lineWidth = 0.9; x.beginPath(); x.moveTo(Math.cos(t) * h * 0.25, Math.sin(t) * h * 0.25); x.lineTo(Math.cos(t) * h * 0.9, Math.sin(t) * h * 0.9); x.stroke(); }
  x.beginPath(); x.ellipse(0, -h * 0.05, o.slit ?? h * 0.2, h * 0.72, o.sa || 0, 0, TAU); x.fillStyle = '#030308'; x.fill();
  // まぶたの影と映り込み
  const s = x.createLinearGradient(0, -h * 0.8, 0, h * 0.3); s.addColorStop(0, 'rgba(0,0,8,.85)'); s.addColorStop(1, 'rgba(0,0,8,0)'); x.fillStyle = s; x.fillRect(-w * 1.2, -h * 1.2, w * 2.4, h * 2);
  x.restore();
  x.beginPath(); x.ellipse(-w * 0.26, -h * 0.22, h * 0.17, h * 0.12, -0.5, 0, TAU); x.fillStyle = '#fff'; x.fill();
  x.restore();
}
export function glow(x, px, py, r, col, a = 0.6) { x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, css(col, a)); g.addColorStop(0.35, css(col, a * 0.35)); g.addColorStop(1, css(col, 0)); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); x.restore(); }
// カットした石（縦長の八角形）。面ごとに明暗
export function gem(x, px, py, w, h, col, o = {}) {
  const c = hex(col), O = [[-0.45, -1], [0.45, -1], [1, -0.5], [1, 0.5], [0.45, 1], [-0.45, 1], [-1, 0.5], [-1, -0.5]], sh = [0.85, 0.6, 0.3, 0.12, 0.18, 0.34, 0.62, 1.05], a = o.a || 0, T = (q, k) => { const u = q[0] * w * k, v = q[1] * h * k; return [px + u * Math.cos(a) - v * Math.sin(a), py + u * Math.sin(a) + v * Math.cos(a)]; };
  poly(x, O.map((q) => T(q, 1.24))); x.fillStyle = '#04040c'; x.fill();
  if (o.set) { poly(x, O.map((q) => T(q, 1.2))); x.fillStyle = css(o.set); x.fill(); poly(x, O.map((q) => T(q, 1.06))); x.fillStyle = '#04040c'; x.fill(); }
  const f = (t) => css(t > 0.55 ? mix(c, '#ffffff', (t - 0.55) * 1.6) : mix('#0a0414', c, 0.25 + t * 1.36));
  O.forEach((q, i) => { const n = O[(i + 1) % 8]; poly(x, [T(q, 1), T(n, 1), T(n, 0.55), T(q, 0.55)]); x.fillStyle = f(sh[i]); x.fill(); });
  poly(x, O.map((q) => T(q, 0.55))); x.fillStyle = f(0.62); x.fill(); poly(x, [T(O[7], 0.55), T(O[0], 0.55), T(O[1], 0.55), T([0.1, 0.1], 0.55)]); x.fillStyle = f(0.95); x.fill();
}
// 鱗：形の中に、流れに沿って重ねて並べる。size は大きさ（px）または (x, y) => 大きさ
export function scales(x, F, o) {
  const { M, L, R } = F, s0 = typeof o.size === 'function' ? null : o.size, r = rng(o.seed || 9), P = [], rim = hex(o.rim || '#9cc4ff'), g = o.gap || s0 || 12, [ox, oy] = o.org || [0, 0];
  let k = 0;
  for (let y = 0; y < W; y += g * 0.62, k++) for (let i = (k & 1) * g * 0.5; i < W; i += g) { const q = (y | 0) * W + (i | 0); if (!(M[q] > 0.5) || (o.where && !o.where(i, y))) continue; const [a] = o.dir(i, y); P.push([(i - ox) * Math.cos(a) + (y - oy) * Math.sin(a), i, y, a, q]); }
  P.sort((a, b) => b[0] - a[0]);
  for (const [, px, py, a, q] of P) {
    const s = s0 || o.size(px, py), t = clamp(L[q] * (o.gain || 1) + (r() - 0.5) * (o.jit ?? 0.14)), cs = o.cols(px, py), c = mix(tone(cs, t), rim, R[q] * (o.rimA ?? 0.6));
    x.save(); x.translate(px, py); x.rotate(a); if (o.long) x.scale(o.long, 1);
    const sh = (k) => { x.beginPath(); x.moveTo(-s * 0.5, -s * 0.5 * k); x.quadraticCurveTo(s * 0.5 * k, -s * 0.56 * k, s * 0.78 * k, 0); x.quadraticCurveTo(s * 0.5 * k, s * 0.56 * k, -s * 0.5, s * 0.5 * k); x.closePath(); };
    sh(1.14); x.fillStyle = css(mix(tone(cs, t * 0.2), '#02030a', 0.6)); x.fill();
    const gr = x.createLinearGradient(-s * 0.5, 0, s * 0.75, 0); gr.addColorStop(0, css(mix(c, '#02030a', 0.55))); gr.addColorStop(0.55, css(c)); gr.addColorStop(1, css(tone(cs, clamp(t + 0.16))));
    sh(0.94); x.fillStyle = gr; x.fill();
    if (s > 7) { x.strokeStyle = css(tone(cs, clamp(t + 0.35)), 0.6); x.lineWidth = Math.min(1.2, s * 0.07); x.beginPath(); x.moveTo(s * 0.1, -s * 0.44); x.quadraticCurveTo(s * 0.52, -s * 0.36, s * 0.68, 0); x.stroke(); if (o.ridge) { x.beginPath(); x.moveTo(-s * 0.3, 0); x.lineTo(s * 0.6, 0); x.stroke(); } }
    x.restore();
  }
}

// ---------------------------------------------------------------- 重ねる
export class Scene {
  constructor() { this.c = canvas(); this.x = this.c.getContext('2d'); this.back = []; this.front = []; }
  // 1 つの部品。draw(x) に描いた絵へ、影（sh）と黒い輪郭（ol）を付けて重ねる
  layer(draw, o = {}) {
    const c = canvas(), x = c.getContext('2d'), X = this.x;
    draw(x);
    const tint = (col) => { const t = canvas(), y = t.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, W, W); return t; };
    if (o.sh !== 0) { const b = tint('#01020a'); X.save(); X.globalCompositeOperation = 'source-atop'; X.filter = `blur(${o.shB ?? 11}px)`; X.globalAlpha = o.sh ?? 0.75; X.drawImage(b, o.shX ?? 9, o.shY ?? 12); X.restore(); }
    const ol = o.ol ?? 4;
    if (ol) { const b = tint(o.line || '#03040c'); for (let i = 0; i < 16; i++) X.drawImage(b, Math.cos((i / 16) * TAU) * ol, Math.sin((i / 16) * TAU) * ol); }
    X.drawImage(c, 0, 0);
    return c;
  }
  // 仕上げ：外側に黒い縁と、細い光の縁。glow は後ろへ敷く光
  // 絵の外枠を測って、キャンバスの中央に収まる大きさへそろえる（fit: false でそのまま）
  finish(o = {}) {
    // 淡い光がキャンバスの端で四角く切れないよう、端から 70 画素で消す（濃い所はそのまま）
    const fade = (cv) => { const y = cv.getContext('2d'), im = y.getImageData(0, 0, W, W), d = im.data; for (let q = 0; q < W * W; q++) { const X = q % W, Y = (q / W) | 0, e = Math.min(X, Y, W - 1 - X, W - 1 - Y); if (e < 70 && d[q * 4 + 3] < 170) d[q * 4 + 3] *= sstep(0, 1, e / 70); } y.putImageData(im, 0, 0); };
    fade(this.c);
    if (o.fit !== false) {
      const d = this.x.getImageData(0, 0, W, W).data; let x0 = W, x1 = 0, y0 = W, y1 = 0;
      for (let q = 3, i = 0; q < d.length; q += 4, i++) if (d[q] > 60) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const k = (o.fit || 968) / Math.max(x1 - x0, y1 - y0), t = canvas(), y = t.getContext('2d'), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
      if (k < 1 || Math.abs(cx - 500) > 6 || Math.abs(cy - 500) > 6 || k > 1.03) { const m = Math.min(k, 1.35); y.imageSmoothingQuality = 'high'; y.setTransform(m, 0, 0, m, 500 - cx * m, 500 - cy * m); y.drawImage(this.c, 0, 0); this.c = t; this.x = y; y.setTransform(1, 0, 0, 1, 0, 0); }
    }
    // 縁は、淡い光を除いた濃い所だけに付ける
    const hard = canvas(), hx = hard.getContext('2d'), im = this.x.getImageData(0, 0, W, W); for (let q = 3; q < im.data.length; q += 4) im.data[q] = clamp((im.data[q] - 150) * 2.6, 0, 255); hx.putImageData(im, 0, 0);
    const c = canvas(), x = c.getContext('2d'), tint = (col) => { const t = canvas(), y = t.getContext('2d'); y.drawImage(hard, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, W, W); return t; };
    for (const [px, py, r, col, a] of o.glow || []) glow(x, px, py, r, col, a);
    const a = tint(css(o.edge || '#9fc0ff')), b = tint('#02030a'), R1 = 7.5, R0 = 5.5;
    x.globalAlpha = o.edgeA ?? 0.75;
    const t = canvas(), y = t.getContext('2d');
    for (let i = 0; i < 24; i++) y.drawImage(a, Math.cos((i / 24) * TAU) * R1, Math.sin((i / 24) * TAU) * R1);
    x.drawImage(t, 0, 0); x.globalAlpha = 1;
    for (let i = 0; i < 24; i++) x.drawImage(b, Math.cos((i / 24) * TAU) * R0, Math.sin((i / 24) * TAU) * R0);
    x.drawImage(this.c, 0, 0);
    fade(c);
    c.headRatio = this.head && this.torso ? this.head / this.torso : 0;
    return c;
  }
}

// ---------------------------------------------------------------- 肌・布・触手・皮膜
// いぼ・粒：形の中に小さな丸いふくらみを散らす。size(x, y) は半径（0 で置かない）
export function warts(x, F, o) {
  const { M, L } = F, r = rng(o.seed || 4), P = [];
  for (let i = 0; i < (o.n || 900); i++) { const px = r() * W, py = r() * W, q = (py | 0) * W + (px | 0); if (!(M[q] > 0.5)) continue; const s = o.size(px, py) * (0.55 + r() * 0.9); if (s < 1.2 || P.some((p) => Math.hypot(p[0] - px, p[1] - py) < (p[2] + s) * 0.92)) continue; P.push([px, py, s, q]); }
  for (const [px, py, s, q] of P) {
    const t = clamp(L[q]), cs = o.cols(px, py);
    x.beginPath(); x.ellipse(px + s * 0.22, py + s * 0.28, s * 1.18, s * 1.1, 0, 0, TAU); x.fillStyle = css(mix(tone(cs, t * 0.45), '#02030a', 0.25), 0.7); x.fill();
    const g = x.createRadialGradient(px - s * 0.38, py - s * 0.42, s * 0.05, px, py, s); g.addColorStop(0, css(tone(cs, clamp(t + 0.24)))); g.addColorStop(0.5, css(tone(cs, clamp(t + 0.05)))); g.addColorStop(1, css(tone(cs, t * 0.78)));
    x.beginPath(); x.ellipse(px, py, s, s * 0.94, 0, 0, TAU); x.fillStyle = g; x.fill();
    if (o.wet && s > 3) { x.beginPath(); x.ellipse(px - s * 0.38, py - s * 0.44, s * 0.2, s * 0.13, -0.6, 0, TAU); x.fillStyle = `rgba(255,255,255,${clamp(t * 1.1, 0.12, 0.9)})`; x.fill(); }
  }
}
// ぬれたつや：明るい所に、流れに沿った細い光を置く
export function wet(x, F, o = {}) {
  const { M, L } = F, r = rng(o.seed || 12), dir = o.dir;
  for (let i = 0; i < (o.n || 260); i++) { const px = r() * W, py = r() * W, q = (py | 0) * W + (px | 0); if (!(M[q] > 0.9) || L[q] < (o.min || 0.62)) continue; const a = dir(px, py)[0], l = (o.len || 16) * (0.5 + r()); hair(x, px, py, a, l, (o.w || 2.6) * (0.5 + r()), 0, css(o.col || '#ffffff', (L[q] - 0.4) * (o.a || 0.9))); }
}
// 触手。pts は [x, y, 太さ]。suck は吸盤の並ぶ側（1 / -1、0 でなし）
export function tentacle(S, pts, cols, o = {}) {
  const f = shade(tubes([pts]), { soft: 1.8, key: o.key }), c = curve(pts, 12), s = o.suck ?? 1, under = o.under || cols;
  return S.layer((x) => {
    paint(x, f, cols, { gain: o.gain || 1, rim: o.rim, rimA: o.rimA ?? 0.5, tex: (X, Y) => (fbm(X * 0.045, Y * 0.045) - 0.5) * 0.36 });
    // 横じわ
    let acc = 0; for (let i = 1; i < c.length - 1; i++) { const a = c[i - 1], b = c[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, w = c[i][2]; acc += d / 2; if (acc > w * 0.34 + 2) { acc = 0; ink(x, [[c[i][0] + nx * w * 0.95 * s, c[i][1] + ny * w * 0.95 * s], [c[i][0] + (b[0] - a[0]) / d * w * 0.16, c[i][1] + (b[1] - a[1]) / d * w * 0.16], [c[i][0] - nx * w * 0.7 * s, c[i][1] - ny * w * 0.7 * s]], Math.max(0.9, w * 0.09), 'rgba(2,5,12,.5)', 0.8, 0.1); } }
    if (s) { acc = 0; for (let i = 1; i < c.length - 1; i++) { const a = c[i - 1], b = c[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, w = c[i][2]; acc += d / 2; if (w < 5 || acc < w * 0.62) continue; acc = 0; const R = w * 0.3, px = c[i][0] + nx * w * 0.6 * s, py = c[i][1] + ny * w * 0.6 * s, t = f.L[(clamp(py, 0, W - 1) | 0) * W + (clamp(px, 0, W - 1) | 0)], an = Math.atan2(ny, nx);
      x.beginPath(); x.ellipse(px, py, R * 0.8, R * 1.12, an, 0, TAU); x.fillStyle = css(mix(tone(under, t * 0.3), '#02030a', 0.6)); x.fill(); x.beginPath(); x.ellipse(px, py, R * 0.62, R * 0.92, an, 0, TAU); x.fillStyle = css(tone(under, clamp(t * 0.8 + 0.3))); x.fill(); x.beginPath(); x.ellipse(px + 0.4, py + 0.6, R * 0.3, R * 0.5, an, 0, TAU); x.fillStyle = css(tone(under, t * 0.35)); x.fill(); } }
  }, { ol: o.ol ?? 4, sh: o.sh });
}
// 手。(x, y) は手首の先、a は指の向き（度）、k は大きさ、fx は親指の側（1 / -1）。spread は指の開き
export function handBones(x, y, a, k, fx = 1, o = {}) {
  const T = [], sp = o.spread || 17, cl = o.curl ?? 26, F = [];
  for (let i = 0; i < 4; i++) { const b = (a + (i - 1.5) * sp * fx) * D2R, L = [44, 52, 50, 40][i] * k * (o.len || 1), s = [x + Math.cos((a + (i - 1.5) * 38 * fx) * D2R) * 20 * k, y + Math.sin((a + (i - 1.5) * 38 * fx) * D2R) * 20 * k], c = cl * D2R * (o.dir || 1), m = [s[0] + Math.cos(b) * L * 0.52, s[1] + Math.sin(b) * L * 0.52], e = [m[0] + Math.cos(b + c) * L * 0.5, m[1] + Math.sin(b + c) * L * 0.5]; T.push([[...s, 12 * k, 6], [...m, 10.5 * k, 8], [...e, 8 * k, 6]]); F.push([e, b + c]); }
  { const b = (a - 66 * fx) * D2R, s = [x + Math.cos(b) * 12 * k, y + Math.sin(b) * 12 * k], m = [s[0] + Math.cos(b) * 26 * k, s[1] + Math.sin(b) * 26 * k], c = b + 0.7 * fx, e = [m[0] + Math.cos(c) * 22 * k, m[1] + Math.sin(c) * 22 * k]; T.push([[...s, 13 * k, 4], [...m, 11 * k, 6], [...e, 8 * k, 4]]); F.push([e, c]); }
  return { T, F };
}
export const claws = (S, F, k, cols = BONE, l = 30, bend = 0.5) => S.layer((x) => { for (const [e, b] of F) horn(x, [[e[0] + Math.cos(b) * 2 * k, e[1] + Math.sin(b) * 2 * k], [e[0] + Math.cos(b + bend * 0.3) * l * 0.6 * k, e[1] + Math.sin(b + bend * 0.3) * l * 0.6 * k], [e[0] + Math.cos(b + bend) * l * k, e[1] + Math.sin(b + bend) * l * k]], 7.4 * k, cols, { lw: 3.2 }); }, { ol: 0, sh: 0 });
// 皮膜の翼。s 肩・w 手首・tips 指先の並び・end 皮膜の下の付け根
export function batWing(S, s, w, tips, end, cols, bone, o = {}) {
  const lum = o.lum ?? 0.5, edge = [...tips, end];
  S.layer((x) => {
    for (let i = edge.length - 2; i >= 0; i--) {
      const a = edge[i], b = edge[i + 1], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c = [lerp(m[0], w[0], 0.24), lerp(m[1], w[1], 0.24)], base = i === edge.length - 2 ? s : w, r = rng(i + 3);
      const shp = () => { x.beginPath(); x.moveTo(...w); x.lineTo(...a); x.quadraticCurveTo(...c, ...b); x.lineTo(...base); x.closePath(); };
      shp(); x.fillStyle = '#02040a'; x.fill(); x.save(); shp(); x.clip();
      // 指の骨の間で、張った所と、たるんだ影
      const M = maskOf((y) => { y.beginPath(); y.moveTo(...w); y.lineTo(...a); y.quadraticCurveTo(...c, ...b); y.lineTo(...base); y.closePath(); y.fill(); }), f = solid(M, 26, [[w[0], w[1], m[0], m[1], Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.3 + 8, -20]]);
      for (let j = 0; j < 5; j++) { const t = 0.15 + j * 0.18 + r() * 0.05, p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)], q = [lerp(w[0], p[0], 0.25), lerp(w[1], p[1], 0.25)], e = [lerp(p[0], w[0], 0.1), lerp(p[1], w[1], 0.1)]; addBumps(f.H, [[...q, ...e, 5, j % 2 ? 5 : -5]]); }
      shade(f, { ao: 24 }); paint(x, f, cols, { gain: lum * 1.7, rimA: 0.2, tex: (X, Y) => (fbm(X * 0.03, Y * 0.03) - 0.5) * 0.24 });
      // 血管
      for (let j = 0; j < 4; j++) { const t = r(), p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; let q = [lerp(w[0], p[0], 0.2), lerp(w[1], p[1], 0.2)]; const pts = [q]; for (let k = 1; k < 5; k++) pts.push([lerp(q[0], p[0], k / 5) + (r() - 0.5) * 22, lerp(q[1], p[1], k / 5) + (r() - 0.5) * 22]); ink(x, pts, 2.4, css(tone(cols, 0.1), 0.7), 1, 0); }
      x.strokeStyle = css(tone(cols, clamp(lum + 0.35)), 0.8); x.lineWidth = 2; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(...c, ...b); x.stroke();
      x.restore();
    }
  }, { ol: 4, sh: o.sh ?? 0.5 });
  const limb = (p) => { const f = shade(tubes([p]), { soft: 1.6 }); S.layer((x) => paint(x, f, bone, { gain: lum * 1.9, tex: (X, Y) => (fbm(X * 0.07, Y * 0.07) - 0.5) * 0.3 }), { ol: 3.4, sh: 0.6, shB: 7 }); };
  tips.forEach((t) => limb([[...w, 11], [lerp(w[0], t[0], 0.5) + (o.bow || 0) * (t[1] - w[1]) * 0.06, lerp(w[1], t[1], 0.5) - 10, 7.5], [...t, 2]]));
  limb([[...s, 27], [lerp(s[0], w[0], 0.5) + (o.elbow?.[0] || 0), lerp(s[1], w[1], 0.5) + (o.elbow?.[1] || 0), 20], [...w, 15]]);
  S.layer((x) => horn(x, [[w[0], w[1]], [w[0] + (o.d || 1) * 6, w[1] - 26], [w[0] + (o.d || 1) * 22, w[1] - 48]], 11, BONE), { ol: 0, sh: 0 });
}
// ひだ 1 本：線からの距離で盛り上げる（両端は細く消える）。片側は急、反対側はなだらか
export function fold(H, l, w, h, side = 1) {
  const c = curve(l, 10), n = c.length - 1, R = w * 2.4, xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
  for (let y = Math.max(0, Math.floor(Math.min(...ys) - R)); y <= Math.min(W - 1, Math.max(...ys) + R); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs) - R)); x <= Math.min(W - 1, Math.max(...xs) + R); x++) {
    let d = 1e9, T = 0, sg = 1;
    for (let i = 0; i < n; i++) { const a = c[i], dx = c[i + 1][0] - a[0], dy = c[i + 1][1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1e-6)), u = x - a[0] - dx * t, v = y - a[1] - dy * t, e = u * u + v * v; if (e < d) { d = e; T = (i + t) / n; sg = dx * v - dy * u > 0 ? 1 : -1; } }
    d = Math.sqrt(d); const ww = w * (sg === side ? 0.55 : 1.25) * (0.55 + 0.6 * T); if (d > ww * 2.4) continue;
    H[y * W + x] += h * Math.exp(-((d / ww) ** 2) * 1.5) * sstep(0, 0.22, T) * sstep(1.04, 0.82, T);
  }
}
// 布。pts は輪郭、folds はひだの線（[[点…], 幅, 高さ]。高さが負なら谷）
export function cloth(S, pts, folds, cols, o = {}) {
  const f = solid(maskOf((c) => { path(c, pts); c.fill(); }), o.T || 26);
  folds.forEach(([l, w, h, side], i) => fold(f.H, l, w, h, side ?? (i % 2 ? 1 : -1)));
  shade(f, { ao: o.ao || 24, soft: 2.2 });
  S.layer((x) => { paint(x, f, cols, { gain: o.gain || 1, rim: o.rim, rimA: o.rimA ?? 0.5, tex: o.tex || ((X, Y) => ((X + Y * 2) % 5 < 1.4 ? -0.025 : 0.01) + (noise(X * 0.4, Y * 0.06) - 0.5) * 0.07) }); if (o.deco) o.deco(x, f); }, { ol: o.ol ?? 4.5, sh: o.sh });
  return f;
}
// 鎖：曲線に沿って輪をつなぐ
export function chain(S, pts, w, cols) {
  const c = curve(pts, 40); let acc = 0, k = 0;
  S.layer((x) => { for (let i = 1; i < c.length; i++) { acc += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); if (acc < w * 1.25) continue; acc = 0; const a = Math.atan2(c[i][1] - c[i - 1][1], c[i][0] - c[i - 1][0]), flat = k++ % 2;
    x.save(); x.translate(c[i][0], c[i][1]); x.rotate(a); x.beginPath(); x.ellipse(0, 0, w, flat ? w * 0.26 : w * 0.62, 0, 0, TAU); x.lineWidth = w * 0.62; x.strokeStyle = '#05030a'; x.stroke(); const g = x.createLinearGradient(0, -w * 0.8, 0, w * 0.8); g.addColorStop(0, css(tone(cols, 0.95))); g.addColorStop(0.5, css(tone(cols, 0.5))); g.addColorStop(1, css(tone(cols, 0.15))); x.lineWidth = w * 0.36; x.strokeStyle = g; x.stroke(); x.restore(); } }, { ol: 0, sh: 0.6, shB: 5 });
}
export const GOLD = ['#1c0c02', '#7a4408', '#d89a2c', '#ffe08a', '#fffbe0'];
