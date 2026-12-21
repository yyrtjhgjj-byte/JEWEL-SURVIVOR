// =====================================================================
//  敵の絵の土台。同じ部品（輪郭と、内側の頂点の高さ）を 2 通りの絵柄で描く
//   A（結晶カット）：体を平らな面に切り分け、面の向きで明暗を付ける。雑魚
//   B（細密画）    ：黒い体に、光の当たる所ほど太い線を刻む。ボス
//  座標は敵の半径を 1 とした値（右が +x、下が +y）。ENEMY_ART に絵を足す
// =====================================================================
const TAU = Math.PI * 2;
const hex = (h) => (h[0] === '#' ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : h.match(/[\d.]+/g).slice(0, 3).map(Number));
const toHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const css = (c, a = 1) => `rgba(${c.map(Math.round).join(',')},${a})`;
export const mixc = (a, b, t) => { const p = hex(a), q = hex(b); return toHex(p.map((v, i) => v + (q[i] - v) * t)); };
const ramp = (cols, t) => {
  t = Math.max(0, Math.min(0.999, t)) * (cols.length - 1);
  const i = t | 0, f = t - i, a = cols[i], b = cols[i + 1];
  return a.map((v, k) => v + (b[k] - v) * f);
};
const LIGHT = (() => { const v = [-0.5, -0.68, 0.54], n = Math.hypot(...v); return v.map((a) => a / n); })();
const rnd = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// 色の段（影 → 光）。1 色から作る
const palCache = new Map();
export function pal(base, o = {}) {
  const key = base + JSON.stringify(o);
  let p = palCache.get(key);
  if (p) return p;
  if (palCache.size > 600) palCache.clear();
  const sh = o.shade || '#0a0522', b = toHex(hex(base));
  const cols = [mixc(b, '#04020c', 0.86), mixc(b, sh, 0.6), mixc(b, sh, 0.24), mixc(b, '#ffffff', 0.14), mixc(b, '#ffffff', o.hi ?? 0.64)];
  palCache.set(key, (p = { r: cols.map(hex) }));
  return p;
}
export const BONE = { r: ['#2c2440', '#6a5f86', '#a69cc0', '#d8d0e8', '#ffffff'].map(hex) };
export const GOLD = { r: ['#241204', '#6a3c0c', '#b87a1c', '#ecb840', '#fff2b8'].map(hex) };
export const STEEL = { r: ['#1c2036', '#4a5276', '#8a94bc', '#c8d0ee', '#ffffff'].map(hex) };
export const DARK = { r: ['#030208', '#07050f', '#0d0a1a', '#181230', '#4a3f78'].map(hex) };

function inside(p, x, y) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i], [d, e] = p[j];
    if ((b > y) !== (e > y) && x < ((d - a) * (y - b)) / (e - b) + a) c = !c;
  }
  return c;
}
function delaunay(P) {
  const n = P.length, Q = P.concat([[-50, -50], [50, -50], [0, 80]]);
  let T = [];
  const add = (a, b, c) => {
    const A = Q[a], B = Q[b], C = Q[c];
    const d = 2 * (A[0] * (B[1] - C[1]) + B[0] * (C[1] - A[1]) + C[0] * (A[1] - B[1])) || 1e-9;
    const s = (p) => p[0] * p[0] + p[1] * p[1];
    const x = (s(A) * (B[1] - C[1]) + s(B) * (C[1] - A[1]) + s(C) * (A[1] - B[1])) / d;
    const y = (s(A) * (C[0] - B[0]) + s(B) * (A[0] - C[0]) + s(C) * (B[0] - A[0])) / d;
    T.push({ v: [a, b, c], x, y, q: (A[0] - x) ** 2 + (A[1] - y) ** 2 });
  };
  add(n, n + 1, n + 2);
  for (let i = 0; i < n; i++) {
    const E = [];
    T = T.filter((t) => {
      if ((P[i][0] - t.x) ** 2 + (P[i][1] - t.y) ** 2 >= t.q - 1e-9) return true;
      const [a, b, c] = t.v;
      E.push([a, b], [b, c], [c, a]);
      return false;
    });
    for (const e of E) if (!E.some((f) => f !== e && f[0] === e[1] && f[1] === e[0])) add(e[0], e[1], i);
  }
  return T.map((t) => t.v).filter((t) => t.every((i) => i < n));
}
// 折れ線を、角の丸い細かい折れ線にする
function subdiv(pts, k) {
  if (k <= 1 || pts.length < 3) return pts;
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], d = pts[Math.min(pts.length - 1, i + 2)];
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export class Pen {
  constructor(ctx, r, mode) {
    this.c = ctx; this.r = r; this.mode = mode; this.s = 1; this.seed = 0;
    this.halo = []; this.ox = 0; this.oy = 0; this.k = 1; this.rot = 0;
    // 小さく描くとき（雑魚はラン中 10〜25）は細かい部品を省く
    this.tiny = r < 30;
  }
  // 決まった色を混ぜる。ステージの色違いのときは、その色が勝つように弱く混ぜる
  mix(col, c, t) { return mixc(col, c, this.tinted ? t * 0.25 : t); }
  // 左右の鏡写し → 位置・大きさ・傾き
  m(p) {
    const ca = Math.cos(this.rot), sa = Math.sin(this.rot), k = this.k;
    return p.map((q) => { const x = q[0] * this.s * k, y = q[1] * k; return [x * ca - y * sa + this.ox, x * sa + y * ca + this.oy, (q[2] || 0) * k]; });
  }
  at(x, y, k, rot, f) {
    const o = [this.ox, this.oy, this.k, this.rot, this.s], q = this.m([[x, y]])[0];
    this.ox = q[0]; this.oy = q[1]; this.k = o[2] * k; this.rot = o[3] + rot * this.s;
    f();
    [this.ox, this.oy, this.k, this.rot, this.s] = o;
  }
  both(f) { for (const s of [-1, 1]) { this.s = s; f(s); } this.s = 1; }
  path(p, sm) {
    const c = this.c, r = this.r;
    c.beginPath();
    if (sm && this.mode === 'B') {
      const n = p.length;
      for (let i = 0; i < n; i++) {
        const a = p[(i + n - 1) % n], b = p[i], d = p[(i + 1) % n], e = p[(i + 2) % n], k = sm / 6;
        if (!i) c.moveTo(b[0] * r, b[1] * r);
        c.bezierCurveTo((b[0] + (d[0] - a[0]) * k) * r, (b[1] + (d[1] - a[1]) * k) * r, (d[0] - (e[0] - b[0]) * k) * r, (d[1] - (e[1] - b[1]) * k) * r, d[0] * r, d[1] * r);
      }
    } else p.forEach((q, i) => (i ? c.lineTo(q[0] * r, q[1] * r) : c.moveTo(q[0] * r, q[1] * r)));
    c.closePath();
  }
  // 部品 1 つ。pts：輪郭、inr：内側の頂点 [x, y, 高さ]
  // o：t 明るさ、edge 縁の濃さ、sm 丸み（B）、ang・bow・gap 線の向き・反り・間隔（B）、c 光の中心（B）、scale 鱗の大きさ（B）
  part(pts, pl, inr = [], o = {}) {
    this.seed++;
    if (this.mode === 'A') this.facet(this.m(pts), pl, this.m(inr), o);
    else this.engrave(this.m(pts), pl, o);
  }
  facet(pts, pl, inr, o) {
    const c = this.c, r = this.r, t = o.t || 0;
    c.save();
    this.path(pts);
    c.fillStyle = css(ramp(pl.r, 0.3 + t));
    c.fill();
    c.clip();
    c.lineJoin = 'round';
    const V = pts.concat(inr), lines = [];
    let k = 0;
    for (const f of delaunay(V)) {
      const a = V[f[0]], b = V[f[1]], d = V[f[2]];
      if (!inside(pts, (a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3)) continue;
      let n = [(b[1] - a[1]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[1] - a[1]), (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]), (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])];
      const q = Math.hypot(...n) * (n[2] < 0 ? -1 : 1) || 1;
      n = n.map((v) => v / q);
      const li = n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2];
      const T = 0.12 + Math.max(0, li) ** 1.5 * 0.72 + Math.max(0, n[0] * 0.8 - n[2] * 0.1 + n[1] * 0.1) * 0.16 + t + (rnd(this.seed * 13 + k++) - 0.5) * 0.05;
      const g = c.createLinearGradient(a[0] * r, a[1] * r, d[0] * r, d[1] * r);
      g.addColorStop(0, css(ramp(pl.r, T + 0.05)));
      g.addColorStop(1, css(ramp(pl.r, T - 0.05)));
      c.beginPath();
      for (const v of [a, b, d]) c.lineTo(v[0] * r, v[1] * r);
      c.closePath();
      c.fillStyle = g; c.fill();
      c.strokeStyle = g; c.lineWidth = r * 0.012; c.stroke();
      lines.push([a, b, d]);
    }
    if (!this.tiny) {
      c.strokeStyle = css(ramp(pl.r, 1), 0.2);
      c.lineWidth = r * 0.011;
      for (const f of lines) { c.beginPath(); for (const v of f) c.lineTo(v[0] * r, v[1] * r); c.closePath(); c.stroke(); }
    }
    c.restore();
    this.path(pts);
    c.lineJoin = 'miter'; c.miterLimit = 3;
    c.strokeStyle = 'rgba(4,2,12,.95)'; c.lineWidth = r * 0.055; c.stroke();
    c.strokeStyle = css(ramp(pl.r, 1), o.edge ?? 0.62); c.lineWidth = Math.max(0.32, r * 0.016); c.stroke();
  }
  engrave(pts, pl, o) {
    const c = this.c, r = this.r, t = o.t || 0, ink = ramp(pl.r, 1), sm = o.sm ?? 1, dim = o.dim ?? 1;
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    c.save();
    c.lineJoin = 'round';
    this.path(pts, sm);
    const g = c.createLinearGradient(x0 * r, y0 * r, x1 * r, y1 * r);
    g.addColorStop(0, css(ramp(pl.r, 0.24 + t * 0.5)));
    g.addColorStop(1, css(ramp(pl.r, 0.02)));
    c.fillStyle = g; c.fill(); c.clip();
    const ce = o.c ? this.m([o.c])[0] : [(x0 + x1) / 2, (y0 + y1) / 2];
    const W = ((x1 - x0) / 2) * 1.08, H = ((y1 - y0) / 2) * 1.08, R = Math.hypot(x1 - x0, y1 - y0) / 2;
    const an = (o.ang ?? 0) * this.s + this.rot, ca = Math.cos(an), sa = Math.sin(an), gap = (o.gap ?? 0.042) * Math.sqrt(this.k), bow = o.bow ?? 0.35;
    const lit = (x, y) => {
      const nx = (x - ce[0]) / W, ny = (y - ce[1]) / H, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const d = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2] * 0.8;
      return Math.max(0, d - 0.12) * 1.15 + Math.max(0, nx * 0.75 + ny * 0.2 - 0.62) * 1.2 + t * 0.6;
    };
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, N = Math.max(8, Math.round((R * 2) / 0.05));
    // 太さを 6 段にまとめ、段ごとに 1 回で描く（線の数が多いので）
    const lv = [[], [], [], [], [], []];
    let i = 0;
    if (!o.plain) for (let v = -R - Math.abs(bow) * R; v < R + Math.abs(bow) * R; v += gap, i++) {
      let px = 0, py = 0;
      for (let j = 0; j <= N; j++) {
        const u = -R + (2 * R * j) / N, vv = v + bow * R * (1 - (u / R) ** 2) + Math.sin(u * 9 + i * 1.7) * 0.004;
        const x = mx + u * ca - vv * sa, y = my + u * sa + vv * ca;
        if (j) {
          const w = Math.min(0.82, lit(x, y) * (o.k ?? 1)) * (0.85 + 0.3 * rnd(i * 7 + (j >> 2) + this.seed));
          if (w > 0.07) lv[Math.min(5, (w * 7) | 0)].push(px, py, x, y);
        }
        px = x; py = y;
      }
    }
    c.lineCap = 'round';
    c.strokeStyle = css(ink, 0.92 * dim);
    lv.forEach((a, q) => {
      if (!a.length) return;
      c.lineWidth = ((q + 0.5) / 7) * gap * r;
      c.beginPath();
      for (let j = 0; j < a.length; j += 4) { c.moveTo(a[j] * r, a[j + 1] * r); c.lineTo(a[j + 2] * r, a[j + 3] * r); }
      c.stroke();
    });
    if (o.scale) {
      const s = o.scale * Math.sqrt(this.k), dark = css(ramp(pl.r, 0), 0.9), arcs = (a, q, w, col) => {
        if (!a.length) return;
        c.strokeStyle = col; c.lineWidth = w; c.beginPath();
        for (let i = 0; i < a.length; i += 2) { c.moveTo((a[i] + Math.cos(0.1) * q) * r, (a[i + 1] + Math.sin(0.1) * q) * r); c.arc(a[i] * r, a[i + 1] * r, q * r, 0.1, Math.PI - 0.1); }
        c.stroke();
      };
      c.lineCap = 'butt';
      for (let y = y0 - s, k = 0; y < y1 + s; y += s * 0.62, k++) {
        const all = [], by = [[], [], []];
        for (let x = x0 - s + (k & 1 ? s / 2 : 0); x < x1 + s; x += s) {
          const l = lit(x, y);
          if (l < 0.1) continue;
          all.push(x, y); by[l > 0.6 ? 2 : l > 0.3 ? 1 : 0].push(x, y);
        }
        arcs(all, s * 0.52, s * 0.34 * r, dark);
        by.forEach((a, i) => arcs(a, s * 0.5, s * 0.11 * r, css(ink, [0.32, 0.68, 1][i])));
      }
    }
    c.restore();
    this.path(pts, sm);
    c.lineJoin = 'miter'; c.miterLimit = 3;
    c.strokeStyle = 'rgba(3,2,10,1)'; c.lineWidth = r * 0.055; c.stroke();
    c.strokeStyle = css(ink, (o.edge ?? 0.95)); c.lineWidth = r * 0.02; c.stroke();
  }
  // ---- 塗りと線と光
  flat(pts, col, a = 1, sm = 0) { this.path(this.m(pts), sm); this.c.fillStyle = css(hex(col), a); this.c.fill(); }
  line(pts, col, w, a = 1, cap = 'butt') {
    const c = this.c, r = this.r;
    c.beginPath();
    this.m(pts).forEach((q, i) => (i ? c.lineTo(q[0] * r, q[1] * r) : c.moveTo(q[0] * r, q[1] * r)));
    c.strokeStyle = css(hex(col), a); c.lineWidth = w * this.k * r; c.lineCap = cap; c.lineJoin = 'miter'; c.stroke();
  }
  // 光のにじみ。over：形の外にも広げる（縁取りのあとで後ろに敷く。先に描くと、光まで縁取られて白い円盤になる）
  glow(x, y, R, col, a, over = false) {
    const c = this.c, r = this.r, q = this.m([[x, y]])[0], X = q[0] * r, Y = q[1] * r, Q = R * this.k * r;
    if (over) this.halo.push([X, Y, Q, css(hex(col), a), css(hex(col), 0)]);
    c.save();
    c.globalCompositeOperation = 'source-atop';
    const g = c.createRadialGradient(X, Y, 0, X, Y, Q);
    g.addColorStop(0, css(hex(col), a)); g.addColorStop(1, css(hex(col), 0));
    c.fillStyle = g; c.fillRect(X - Q, Y - Q, Q * 2, Q * 2);
    c.restore();
  }
  // ---- 形の部品
  // 中心と半径の塊。n 角、j ゆがみ、h 高さ
  blob(x, y, rx, ry, pl, o = {}) {
    const n = o.n || (this.mode === 'B' ? 12 : this.tiny ? 9 : 11), j = o.j ?? 0.05, h = (o.h ?? 0.85) * Math.min(rx, ry), a0 = o.a0 ?? 0.3, sd = o.seed || 1;
    const P = [], I = [];
    for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU, q = 1 + (rnd(sd * 31 + i) - 0.5) * 2 * j; P.push([x + Math.cos(a) * rx * q, y + Math.sin(a) * ry * q]); }
    const m = Math.max(4, Math.round(n * 0.6));
    for (let i = 0; i < m; i++) { const a = a0 + 0.35 + (i / m) * TAU; I.push([x + Math.cos(a) * rx * 0.55, y + Math.sin(a) * ry * 0.55, h * 0.84]); }
    I.push([x - rx * 0.06, y - ry * 0.08, h]);
    this.part(P, pl, I, o);
  }
  // 太さの変わる棒（腕・尾・触手・角）。ws は点ごとの半幅、最後が 0 なら尖る
  limb(pts, ws, pl, o = {}) {
    const k = o.n ?? (this.mode === 'B' ? 3 : 2), P = subdiv(pts.map((p, i) => [p[0], p[1], Array.isArray(ws) ? ws[i] : ws]), k), L = [], R = [], I = [];
    P.forEach((p, i) => {
      const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, w = Math.max(0, p[2]);
      if (w < 0.004) { L.push([p[0], p[1]]); return; }
      L.push([p[0] - (dy / l) * w, p[1] + (dx / l) * w]); R.push([p[0] + (dy / l) * w, p[1] - (dx / l) * w]);
      I.push([p[0], p[1], w * 0.9]);
    });
    const a = P[0], b = P[P.length - 1];
    this.part(L.concat(R.reverse()), pl, I, { ang: Math.atan2(b[1] - a[1], b[0] - a[0]) + 1.57, bow: 0.12, gap: 0.034, ...o });
  }
  spike(x, y, w, h, ang, pl, o = {}) {
    const c = Math.cos(ang), s = Math.sin(ang), q = (u, v) => [x + u * c - v * s, y + u * s + v * c];
    this.part([q(-w, 0), q(-w * 0.55, -h * 0.4), q(0, -h), q(w * 0.55, -h * 0.4), q(w, 0), q(0, w * 0.4)], pl, [[...q(0, -h * 0.25), w * 0.8]], { sm: 0, gap: 0.03, ang: ang + 1.57, bow: 0, ...o });
  }
  // 結晶の柱（根元 x,y から ang の向きへ）
  shard(x, y, w, h, ang, pl, o = {}) {
    const c = Math.cos(ang), s = Math.sin(ang), q = (u, v, z) => [x + u * c - v * s, y + u * s + v * c, z || 0];
    const md = this.mode; this.mode = o.b ? 'B' : 'A';
    this.part([q(-w * 0.7, 0), q(-w, -h * 0.62), q(-w * 0.15, -h), q(w, -h * 0.7), q(w * 0.75, 0), q(0, w * 0.35)], pl, [q(-w * 0.3, -h * 0.6, w * 0.8), q(-w * 0.2, -0.05 * h, w * 0.8), q(w * 0.35, -h * 0.62, w * 0.7), q(w * 0.3, -0.02 * h, w * 0.7)], { edge: 0.85, t: 0.06, sm: 0, ...o });
    this.mode = md;
  }
  // 折れ線に沿った歯。h が負なら上向き
  teeth(a, b, n, h, o = {}) {
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n, sag = (o.sag || 0) * 4 * u * (1 - u), x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u + sag;
      const w = (Math.hypot(b[0] - a[0], b[1] - a[1]) / n) * 0.44, q = h * (o.big && (i === 0 || i === n - 1 || o.big === 2 && i % 2) ? 1.5 : 1);
      this.tri([x - w, y], [x + w, y], [x, y + q], o.pl || BONE);
    }
  }
  tri(a, b, d, pl, o = {}) { this.part([a, b, d], pl, [[(a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3, Math.hypot(a[0] - b[0], a[1] - b[1]) * 0.35]], { t: 0.14, sm: 0, gap: 0.03, ...o }); }
  // 切れ長の光る目（内側 x,y・長さ w・高さ h・つり上がり ang）
  eye(x, y, w, h, ang, col, o = {}) {
    const c = Math.cos(ang), s = Math.sin(ang), q = (u, v) => [x + u * c + v * s, y - u * s + v * c];
    const S = [q(0, 0), q(w * 0.95, -h * 0.55), q(w * 1.08, 0), q(w * 0.68, h * 0.5), q(w * 0.25, h * 0.45)];
    const ce = [x + (w / 2) * c, y - (w / 2) * s], z = (k, kk = k) => S.map((p) => [ce[0] + (p[0] - ce[0]) * k, ce[1] + (p[1] - ce[1]) * kk]);
    this.glow(ce[0], ce[1], w * 0.8, col, o.g ?? 0.5);
    this.flat(z(1.22, 1.35), '#05020c');
    this.flat(S, col);
    if (o.slit) this.flat([[ce[0], ce[1] - h * 0.5], [ce[0] + w * 0.07, ce[1]], [ce[0], ce[1] + h * 0.5], [ce[0] - w * 0.07, ce[1]]], '#12030c');
    else this.flat(z(0.5, 0.42), mixc(col, '#ffffff', 0.82));
  }
  // 丸い目玉
  ball(x, y, q, col, o = {}) {
    const c = this.c, r = this.r, p = this.m([[x, y]])[0], X = p[0] * r, Y = p[1] * r, R = q * this.k * r;
    const disc = (rr, f, dx = 0, dy = 0) => { c.beginPath(); c.arc(X + dx * R, Y + dy * R, rr * R, 0, TAU); c.fillStyle = f; c.fill(); };
    disc(1.16, '#04020c');
    const g = c.createRadialGradient(X - R * 0.3, Y - R * 0.4, 0, X, Y, R);
    const w = o.white || '#ece6f6';
    g.addColorStop(0, w); g.addColorStop(0.55, mixc(w, '#6a5a9a', 0.35)); g.addColorStop(1, mixc(w, '#1a1038', 0.8));
    disc(1, g);
    const dx = o.dx || 0, dy = o.dy || 0;
    disc(0.66, mixc(col, '#06020e', 0.65), dx, dy);
    disc(0.56, col, dx, dy);
    if (R > 6) {
      c.strokeStyle = css(hex(mixc(col, '#ffffff', 0.6)), 0.7); c.lineWidth = R * 0.035;
      c.beginPath();
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; c.moveTo(X + dx * R + Math.cos(a) * R * 0.3, Y + dy * R + Math.sin(a) * R * 0.3); c.lineTo(X + dx * R + Math.cos(a) * R * 0.5, Y + dy * R + Math.sin(a) * R * 0.5); }
      c.stroke();
    }
    c.fillStyle = '#05020c'; c.beginPath(); c.ellipse(X + dx * R, Y + dy * R, R * (o.round ? 0.28 : 0.14), R * (o.round ? 0.28 : 0.46), 0, 0, TAU); c.fill();
    disc(0.13, '#ffffff', dx - 0.26, dy - 0.3);
    if (o.glow) this.glow(x, y, q * 2.2, col, o.glow);
  }
  gem(x, y, s, col, o = {}) {
    this.glow(x, y, s * 3, col, 0.5);
    const P = [[0, -1.25], [0.8, -0.5], [0.8, 0.5], [0, 1.25], [-0.8, 0.5], [-0.8, -0.5]].map((p) => [x + p[0] * s * (o.w || 1), y + p[1] * s]);
    const md = this.mode; this.mode = 'A';
    this.part(P, { r: [mixc(col, '#0a0210', 0.8), mixc(col, '#0a0210', 0.2), col, mixc(col, '#ffffff', 0.6), '#ffffff'].map(hex) }, [[-0.3, -0.5], [0.3, -0.5], [0.3, 0.5], [-0.3, 0.5]].map((p) => [x + p[0] * s, y + p[1] * s, 0.8 * s]), { t: 0.12, edge: 1 });
    this.mode = md;
  }
  // 渦の文様（雲雷文）
  spiral(x, y, R, turns, dir, col, w, a = 1) {
    const P = [];
    for (let i = 0, n = Math.round(12 * turns); i <= n; i++) { const t = i / n, q = dir * t * turns * TAU, k = R * (1 - t * 0.86); P.push([x + Math.cos(q) * k, y + Math.sin(q) * k]); }
    this.line(P, col, w, a, 'round');
  }
  // 光るひび
  crack(pts, col, w) { this.line(pts, mixc(col, '#1a0204', 0.45), w * 2.2, 0.75); this.line(pts, col, w); if (!this.tiny) this.line(pts, mixc(col, '#ffffff', 0.7), w * 0.35); }
  // こうもりの翼（右側）。W 手首、T 指先（上から下）、root 付け根
  batWing(root, W, T, bone, memb, o = {}) {
    for (let i = 0; i < T.length - 1; i++) {
      const a = T[i], b = T[i + 1], q = o.dip ?? 0.24, m = [((a[0] + b[0]) / 2) * (1 - q) + W[0] * q, ((a[1] + b[1]) / 2) * (1 - q) + W[1] * q];
      this.part([W, a, m, b], memb, [[(W[0] + m[0]) / 2, (W[1] + m[1]) / 2, 0.18]], { t: -0.02 + 0.03 * i, edge: 0.35, sm: 0, ang: 1.1 + 0.35 * i, bow: 0.15, gap: 0.045, k: 0.9 });
    }
    const e = T[T.length - 1];
    this.part([W, e, [root[0], root[1] + 0.12], root], memb, [[(W[0] + root[0]) / 2, (W[1] + e[1]) / 2, 0.1]], { t: -0.08, edge: 0.3, sm: 0, ang: 1.2, k: 0.7 });
    const w = o.w ?? 0.05;
    for (const t of T.slice(0, -1)) this.limb([W, [(W[0] + t[0]) / 2 + 0.03, (W[1] + t[1]) / 2 - 0.02], t], [w, w * 0.7, 0], bone, { t: 0.1, n: 1 });
    this.limb([root, [(root[0] + W[0]) / 2, (root[1] + W[1]) / 2 - 0.04], W], [w * 2, w * 1.7, w * 1.2], bone, { t: 0.1, n: 1 });
    if (o.claw !== 0) this.spike(W[0], W[1] + 0.02, w * 1.2, o.claw || 0.3, 0.15, BONE);
  }
  // 羽根の翼（右側）。付け根 root から先 tip へ、下へ垂れる羽根を n 枚
  featherWing(root, wrist, tip, n, len, pl, o = {}) {
    const L = (u) => { const q = u < 0.5 ? [root, wrist, u * 2] : [wrist, tip, u * 2 - 1]; return [q[0][0] + (q[1][0] - q[0][0]) * q[2], q[0][1] + (q[1][1] - q[0][1]) * q[2]]; };
    const row = (m, l, w, t, pp) => {
      for (let i = m - 1; i >= 0; i--) {
        const u = (i + 0.4) / m, p = L(u), a = (o.a0 ?? 0.15) + (o.a1 ?? 1.05) * u, q = l * (o.taper ? 1 - 0.4 * Math.abs(u - 0.75) : 0.6 + 0.4 * u), e = [p[0] + Math.sin(a) * q, p[1] + Math.cos(a) * q];
        this.limb([p, [(p[0] + e[0]) / 2 + 0.03, (p[1] + e[1]) / 2 - 0.02], [e[0], e[1]]], [w * 0.7, w, 0.012], pp, { t: t + (i % 2) * 0.05, n: 1, edge: 0.5 });
      }
    };
    row(n, len, o.w ?? (len * 0.17), -0.02, o.tip || pl);
    if (!this.tiny || o.two) row(Math.max(3, n - 2), len * 0.52, (o.w ?? len * 0.17) * 0.95, 0.08, pl);
    this.limb([root, wrist, tip], [o.arm ?? 0.11, (o.arm ?? 0.11) * 0.85, 0.02], pl, { t: 0.12 });
  }
  // 王冠（中心 x、下端 y、幅 w、高さ h、山 n）
  crown(x, y, w, h, n, pl = GOLD, gem) {
    const P = [[x - w, y], [x - w * 1.12, y - h * 0.55]];
    for (let i = 0; i < n; i++) { const u = n > 1 ? (i / (n - 1)) * 2 - 1 : 0, q = x + u * w * 1.12, hh = h * (1 - 0.18 * Math.abs(u)); P.push([q + (u < 0 ? -0.02 : u > 0 ? 0.02 : 0), y - hh]); if (i < n - 1) P.push([x + (((i + 0.5) / (n - 1)) * 2 - 1) * w * 1.02, y - h * 0.42]); }
    P.push([x + w * 1.12, y - h * 0.55], [x + w, y], [x, y + h * 0.12]);
    this.part(P, pl, [[x - w * 0.5, y - h * 0.2, w * 0.3], [x, y - h * 0.18, w * 0.42], [x + w * 0.5, y - h * 0.2, w * 0.3]], { sm: 0, gap: 0.032, ang: 1.57, bow: 0, t: 0.06 });
    this.line([[x - w, y - h * 0.14], [x, y - h * 0.03], [x + w, y - h * 0.14]], '#2a1404', h * 0.05, 0.8);
    if (gem) { this.gem(x, y - h * 0.34, h * 0.17, gem); this.gem(x - w * 0.62, y - h * 0.3, h * 0.1, gem); this.gem(x + w * 0.62, y - h * 0.3, h * 0.1, gem); }
  }
}
export const ENEMY_ART = {};
export const art = (mode, map) => { for (const [k, f] of Object.entries(map)) ENEMY_ART[k] = { mode, f }; };
// 色違いの色は、暗いと基本の色と見分けにくいので鮮やかさを保って明るくする
const vivid = (h) => { const c = hex(h), m = Math.max(...c, 1), lo = Math.min(...c), k = Math.max(1, 190 / m); return toHex(c.map((v) => Math.max(0, v - lo * 0.35) * k)); };
// 絵柄 'AB' は、同じ絵を雑魚の大きさなら A、ボスの大きさなら B で描く。
// 絵を描く（ctx は敵の中心が原点）。戻り値は、縁取りのあとで後ろに敷く光
// big はボスの大きさか（図鑑のアイコンは雑魚も大きく描くので、r とは別に渡す）
export function drawEnemyArt(ctx, type, r, col, frame, tinted, big = r >= 30) {
  const a = ENEMY_ART[type], p = new Pen(ctx, r, a.mode === 'AB' ? (big ? 'B' : 'A') : a.mode);
  p.tinted = !!tinted;
  ctx.save();
  a.f(p, tinted && big ? vivid(col) : col, frame);
  ctx.restore();
  return p.halo;
}
export function drawHalo(ctx, halo) {
  ctx.save();
  ctx.globalCompositeOperation = 'destination-over';
  for (const [x, y, q, c0, c1] of halo) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, q);
    g.addColorStop(0, c0); g.addColorStop(0.55, c0.replace(/[\d.]+\)$/, (v) => parseFloat(v) * 0.3 + ')')); g.addColorStop(1, c1);
    ctx.fillStyle = g; ctx.fillRect(x - q, y - q, q * 2, q * 2);
  }
  ctx.restore();
}
