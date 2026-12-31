// 装備品（指輪・首飾り・耳飾り）の絵：石の輪郭と、台座・小さなダイヤの置き場所。shader.js（金属の形）と同じ寸法を使う
import { CUTS, GEM_LOOK } from '../../js/gem-gl.js';
const D2R = Math.PI / 180, TAU = Math.PI * 2;
const PORTRAIT = ['oval', 'step', 'baguette', 'cabOval'];
export const sub = (a, b) => a.map((v, i) => v - b[i]), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => { const l = Math.hypot(...a); return a.map((v) => v / l); };

// 石の寸法（石の半径が 1。アイコンと同じ向きに立てた座標：x 右・y 上・z 石の正面）
export function stoneOf(id) {
  const g = GEM_LOOK[id], cab = !CUTS[g.cut];
  const spin = (g.spin0 != null ? g.spin0 : PORTRAIT.includes(g.cut) ? 90 : 0) * D2R, c = Math.cos(spin), s = Math.sin(spin);
  const turn = ([x, y]) => [x * c - y * s, x * s + y * c];
  let V, z0, z1, planes = [], abc = null;
  if (cab) {
    abc = g.abc || (g.cut === 'cab' ? [0.92, 0.92, 0.62] : g.cut === 'sphere' ? [0.9, 0.9, 0.9] : [1.0, 0.76, 0.62]);
    V = Array.from({ length: 64 }, (_, i) => [abc[0] * Math.cos((i / 64) * TAU), abc[1] * Math.sin((i / 64) * TAU)]);
    z1 = abc[2]; z0 = abc[2] >= 0.79 ? -abc[2] : 0;
  } else {
    planes = CUTS[g.cut]().filter((p) => p.every(Number.isFinite)).slice(0, 112);
    // 縁の縦の面で四角を切っていくと、輪郭の多角形が残る
    V = [[-3, -3], [3, -3], [3, 3], [-3, 3]];
    for (const [a, b, n, d] of planes) {
      if (Math.abs(n) > 1e-6) continue;
      const out = [];
      V.forEach((p, i) => {
        const q = V[(i + 1) % V.length], dp = a * p[0] + b * p[1] - d, dq = a * q[0] + b * q[1] - d;
        if (dp <= 1e-9) out.push(p);
        if ((dp < -1e-9 && dq > 1e-9) || (dp > 1e-9 && dq < -1e-9)) { const k = dp / (dp - dq); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); }
      });
      V = out;
    }
    z1 = Math.min(...planes.filter((p) => p[2] > 0.999).map((p) => p[3]), 0.7);
    z0 = Math.max(...planes.filter((p) => p[2] < -1e-3).map((p) => p[3] / p[2]));
    if (!Number.isFinite(z1)) z1 = 0.6;
  }
  V = V.map(turn);
  let area = 0; V.forEach((p, i) => { const q = V[(i + 1) % V.length]; area += p[0] * q[1] - q[0] * p[1]; });
  if (area < 0) V.reverse();
  // 面を立てた座標へ
  planes = planes.map(([a, b, n, d]) => [...turn([a, b]), n, d]);
  // 縁を長さで等分した点（t は 0〜1）と外向き
  const L = [0]; V.forEach((p, i) => { const q = V[(i + 1) % V.length]; L.push(L[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
  const per = L[V.length];
  const at = (t) => {
    const x = (((t % 1) + 1) % 1) * per; let i = 0; while (i < V.length - 1 && L[i + 1] < x) i++;
    const p = V[i], q = V[(i + 1) % V.length], k = (x - L[i]) / (L[i + 1] - L[i]);
    return { p: [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k], n: norm([q[1] - p[1], p[0] - q[0], 0]).slice(0, 2) };
  };
  // 向き a（度）の先にある縁の点
  const ray = (a) => { const d = [Math.cos(a * D2R), Math.sin(a * D2R)]; let best = null; for (let k = 0; k < 720; k++) { const e = at(k / 720), l = Math.hypot(...e.p), m = (e.p[0] * d[0] + e.p[1] * d[1]) / l; if (!best || m > best.m) best = { m, ...e }; } return best; };
  const xs = V.map((p) => p[0]), ys = V.map((p) => p[1]);
  return { id, cab, abc, V, L, per, at, ray, planes, z0, z1, spin, rIn: Math.min(...V.map((p, i) => { const q = V[(i + 1) % V.length]; return Math.abs(p[0] * q[1] - q[0] * p[1]) / Math.max(1e-6, Math.hypot(q[0] - p[0], q[1] - p[1])); })), top: Math.max(...ys), bot: Math.min(...ys), w: Math.max(...xs) };
}
// 爪の向き（度）。角のある石は角に、しずく形・三角は先にも付ける
function clawAngles(id) {
  const c = GEM_LOOK[id].cut;
  if (c === 'step' || c === 'baguette' || c === 'asscher' || c === 'tablet') return 'corner';
  if (c === 'pear') return [90, 205, 335, 20, 160];
  if (c === 'trillion') return [90, 210, 330];
  if (c === 'cushion') return [45, 135, 225, 315];
  return c.startsWith('brilliant') ? [45, 135, 225, 315] : [52, 128, 232, 308];
}
export function claws(st) {
  const a = clawAngles(st.id);
  if (a !== 'corner') return a.map((d) => { const e = st.ray(d); const l = Math.hypot(...e.p); return [...e.p, e.p[0] / l, e.p[1] / l]; });
  // 四隅（切り落とした角の真ん中）
  const ext = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  return ext.map(([x, y]) => { let best = null; for (let k = 0; k < 720; k++) { const e = st.at(k / 720), v = e.p[0] * x + e.p[1] * y; if (!best || v > best.v) best = { v, p: [0, 0], s: 0 }; } const m = []; for (let k = 0; k < 720; k++) { const e = st.at(k / 720); if (e.p[0] * x + e.p[1] * y > best.v - 0.02) m.push(e.p); } const p = [m.reduce((s, q) => s + q[0], 0) / m.length, m.reduce((s, q) => s + q[1], 0) / m.length], l = Math.hypot(...p); return [...p, (x / Math.SQRT2 + p[0] / l) / 2, (y / Math.SQRT2 + p[1] / l) / 2]; });
}
// 首飾りの鎖の線：首に掛けて、下の先で石に引かれた形。先（0, 0）から向きを少しずつ起こし、残りは首のまわりの円。
// 寸法は石の台座と同じ単位で、石と鎖の比がそのまま縮尺になる（首の幅に対して、枠の幅が 3 割ほど）
export function drape() {
  const A = 34 * D2R, B = 62 * D2R, P = [[0, 0]], go = (t, d) => { const [x, y] = P[P.length - 1]; P.push([x + Math.cos(t) * d, y + Math.sin(t) * d]); };
  for (let i = 0; i < 8; i++) go((A * (i + 0.5)) / 8, (0.12 * A) / 8);
  for (let i = 0; i < 66; i++) go(A + ((B - A) * (i + 0.5)) / 66, 0.05);
  const R = P[P.length - 1][0] / Math.sin(B), S = (Math.PI - B) / 80;
  for (let i = 0; i < 80; i++) go(B + S * (i + 0.5), 2 * R * Math.sin(S / 2));
  const V = [...P, ...P.slice(1, -1).reverse().map(([x, y]) => [-x, y])], L = [0];
  V.forEach((p, i) => { const q = V[(i + 1) % V.length]; L.push(L[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); });
  return { V, L, per: L[V.length], ox: 3.5, oy: 3 };
}
// 首に掛けた絵（img/gear/worn_…）の枠：鎖の下の先から見た真ん中の高さ・半分の広さ。u は、この 1 が胸像（hall.js の BUST）でいくつか。
// 枠の上の端は、鎖が首の横へ回って見えなくなる所
export const WORN = { mid: 0.205, half: 2.62, u: 0.344 };
// 輪郭までの距離（外が正）と、縁に沿った位置を 1 枚の表にする（シェーダーが引く）。ox は表の半分の広さ、oy は真ん中の高さ
export const OX = 2.2;
export function outlineTex(st, N = 176, ox = OX, oy = 0) {
  const a = new Float32Array(N * N * 4), V = st.V, n = V.length;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const p = [((x + 0.5) / N * 2 - 1) * ox, ((y + 0.5) / N * 2 - 1) * ox + oy]; let d = 1e9, t = 0, inside = true;
    for (let i = 0; i < n; i++) {
      const q = V[i], r = V[(i + 1) % n], ex = r[0] - q[0], ey = r[1] - q[1], wx = p[0] - q[0], wy = p[1] - q[1], l2 = ex * ex + ey * ey, k = Math.max(0, Math.min(1, (wx * ex + wy * ey) / l2)), dd = Math.hypot(wx - ex * k, wy - ey * k);
      if (dd < d) { d = dd; t = (st.L[i] + k * Math.sqrt(l2)) / st.per; }
      if (ex * wy - ey * wx < 0) inside = false;
    }
    const o = (y * N + x) * 4; a[o] = inside ? -d : d; a[o + 1] = 0; a[o + 2] = Math.cos(t * TAU); a[o + 3] = Math.sin(t * TAU);
  }
  return { a, N };
}
