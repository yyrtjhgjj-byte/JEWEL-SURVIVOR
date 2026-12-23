// 猫の仲間（虎・獅子）の体と頭。骨格は立体（rig.js）で、1 単位は頭の幅の半分
import { W, D2R, Scene, tubes, addBumps, shade, paint, path, flow, fur, bands, overlay, feather, horn, BONE, glow, ink, css, tone, mix, lerp, clamp, sstep, hair, rng, curve, lock } from './kit.js';
import { V, crease } from './rig.js';

// F 体、WH 腹や口元の白い毛、ST 縞、WG 羽、EY 目（芯・中・縁）、NS 鼻
let F, WH, ST, WG, EY, NS;
export const use = (p) => { ({ F, WH, ST, WG, EY, NS } = p); };
const AT = (m, x, y) => m[(clamp(y, 0, W - 1) | 0) * W + (clamp(x, 0, W - 1) | 0)];
const LINE = '#02040f';

// 毛の生えた部品 1 つ。bones 骨の並び・stripes 縞の線・white(x, y) 白い毛の濃さ・guides 流れの追加
export function furry(S, R, bones, o = {}) {
  const T = bones.map((b) => R.t(b)), f = tubes(T, o.k || 12);
  if (o.bumps) addBumps(f.H, o.bumps.map(([a, b, r, h]) => { const p = R.p(...a), q = R.p(...b), u = R.u(...a); return [p[0], p[1], q[0], q[1], r * u, h * u]; }));
  crease(shade(f, { ao: 28, soft: 2.2, ...o.shade }), o.th || 16);
  const st = bands((o.stripes || []).filter((b) => b[0]), 1), wh = o.white || (() => 0), r = rng(o.seed || 3), dir = flow([...(o.guides || []), ...(o.auto === false ? [] : bones.flatMap((b) => R.g(b, o.lean)))]);
  const pick = (X, Y) => (AT(st, X, Y) > 0.5 ? ST : wh(X, Y) + (r() - 0.5) * 0.5 > 0.5 ? WH : F), g = o.gain || 1, u = R.u(...bones[0][0].slice(0, 3)) / 80;
  S.layer((x) => {
    paint(x, f, (X, Y) => (AT(st, X, Y) > 0.5 ? ST : wh(X, Y) > 0.5 ? WH : F), { gain: 0.62 * g, rimA: 0 });
    fur(x, f, { dir, len: (o.len || 17) * u, w: (o.w || 3.3) * Math.sqrt(u), gap: o.gap || 5, jit: 0.11, gain: g, cols: pick, seed: o.seed || 3, rimA: o.rimA ?? 0.5, mess: o.mess });
    if (o.stripes) overlay(x, st, LINE, o.stA ?? 0.6);
    if (o.over) o.over(x, f);
  }, { ol: o.ol ?? 3.6, sh: o.sh });
  return f;
}
// 足先：指 4 本と爪。at 足の甲の位置、yaw 向き、split 指の間の溝を深く入れる（正面から見える足に）
export function paw(S, R, at, yaw = 0, k = 1, o = {}) {
  const P = R.sub(at, yaw, o.pitch || 0, o.roll || 0, k), T = [-1.5, -0.5, 0.5, 1.5].map((i) => { const m = Math.abs(i) < 1; return [[i * 0.2, 0.06, 0.05, 0.2], [i * 0.235, 0.05, m ? 0.4 : 0.3, 0.17], [i * 0.24, -0.05, m ? 0.56 : 0.45, 0.13]]; });
  furry(S, P, [[[0, 0.1, -0.25, 0.3], [0, 0.08, 0.1, 0.3]], ...T], { bumps: o.split ? [-1, 0, 1].map((i) => [[i * 0.2, 0.3, 0.16], [i * 0.24, 0.1, 0.6], 0.055, -0.26]) : null, k: 5, th: 5, gain: o.gain, len: 11, gap: 4.4, w: 2.8, white: o.white ?? (() => 0.62), sh: o.sh, seed: 5 });
  S.layer((x) => { for (const t of T) { const [a, b, c] = t[2]; horn(x, P.l([[a, b + 0.02, c + 0.05], [a, b + 0.02, c + 0.24], [a, b - 0.16, c + 0.36]]), P.u(a, b, c) * 0.062, BONE, { lw: 2.6, lum: o.gain ? 0.02 : 0.16 }); } }, { ol: 0, sh: 0 });
}
// 脚 1 本。pts は骨、rings は縞の [位置, 太さ]
export function leg(S, R, pts, pw, o = {}) {
  const up = o.ref || [0, 0, 1];
  furry(S, R, [pts], { stripes: (o.rings || []).map(([t, w, s = 0.1]) => [R.hoop(pts, t, { ref: up, slant: s, freq: 1.5 }), w * R.u(...pts[1].slice(0, 3)) / 80, 0.25, 0.25]), len: 16, lean: [0, -0.1, -0.1], ...o });
  paw(S, R, pw[0], pw[1], pw[2] || 1, { gain: o.gain, sh: 0.5, ...o.paw });
}
// 翼。s 肩・e ひじ・w 手首・t 先、d は 1 で左の翼（正面から見て右）。羽は骨から放射状に 3 列
export function wing(S, R, [s, e, w, t], d, o = {}) {
  const lum = o.lum ?? 0.5, L = o.len || 3, N = (l, k) => { const c = curve(l, 10); return c[clamp(Math.round(k * (c.length - 1)), 0, c.length - 1)]; };
  // 羽 1 枚：根元 a から向き v へ長さ l
  const put = (x, a, v, l, wd, q, bend, n) => { const b = V.add(a, V.norm(v), l), A = R.p(...a), B = R.p(...b), an = Math.atan2(B[1] - A[1], B[0] - A[0]), len = Math.hypot(B[0] - A[0], B[1] - A[1]); if (len > 8) feather(x, A[0], A[1], an, len, wd * R.u(...a), WG, { bend: bend * d * (R.o.flip || 1), lum: q + ((n * 7) % 5 - 2) * 0.018, ...o.feather }); };
  const dir = (k) => { const a = lerp(o.a0 ?? 62, o.a1 ?? -88, k) * D2R; return [d * Math.cos(a), Math.sin(a), lerp(-0.25, -0.5, k)]; };
  // 風切羽：内側（体の側）から外へ重ねる
  S.layer((x) => {
    for (let i = 0; i < 9; i++) { const k = i / 8; put(x, N([s, e, w], lerp(0.22, 0.9, k)), dir(lerp(1.12, 0.72, k)), L * lerp(0.5, 0.86, k), 0.42, lum * lerp(0.66, 0.86, k), 0.16, i); }
    for (let i = 0; i < 10; i++) { const k = i / 9; put(x, N([w, t], k), dir(lerp(0.66, 0, k)), L * (0.92 + 0.16 * Math.sin(k * 2.7)), lerp(0.42, 0.34, k), lum * lerp(0.9, 1.05, k), 0.24, i + 3); }
  }, { ol: 3, sh: 0.6 });
  furry(S, R, [[[...s, 0.4], [...N([s, e], 0.5), 0.27], [...e, 0.2], [...N([e, w], 0.5), 0.16], [...w, 0.14], [...N([w, t], 0.5), 0.09], [...t, 0.03]]], { gain: lum * 1.9, len: 15, seed: 4, lean: [0, -0.35, -0.2] });
  for (const [k, q, n, wd] of [[0.55, 0.92, 18, 0.36], [0.38, 1.06, 20, 0.29], [0.26, 1.2, 22, 0.22]]) S.layer((x) => {
    for (let i = 0; i < n; i++) { const m = i / (n - 1), a = m < 0.62 ? N([s, e, w], lerp(0.1, 1, m / 0.62)) : N([w, t], (m - 0.62) / 0.38 * 0.9); put(x, a, dir(m < 0.62 ? lerp(1.08, 0.7, m / 0.62) : lerp(0.66, 0.06, (m - 0.62) / 0.38)), L * k * lerp(0.72, 1, m), wd, lum * q, 0.14, i); }
  }, { ol: 2, sh: 0.5, shB: 6 });
}
// 尾
export function tail(S, R, pts, o = {}) {
  furry(S, R, [pts], { stripes: (o.rings || []).map(([t, w]) => [R.hoop(pts, t, { slant: 0.03 }), w * R.u(...pts[0].slice(0, 3)) / 80, 0.6, 0.6]), lean: [0, 0, 0], len: 17, ...o });
}

// 頭。R は首の先の座標系（原点は頭の中心、z が鼻先）。jaw は口の開き（度）
export function head(S, R, o = {}) {
  const J = R.sub([0, -0.22, 0.02], 0, -(o.jaw ?? 30)), u = R.u(0, 0, 0.6) / 80, px = (v) => v * u, plain = o.plain, both = (f) => { const s = R.p(-0.5, 0, 0)[3] < R.p(0.5, 0, 0)[3]; f(s ? -1 : 1); f(s ? 1 : -1); };
  const mir = (l, s) => l.map((q) => [q[0] * s, ...q.slice(1)]);
  const gd = (list) => list.flatMap(([a, v]) => [R.d(a, v), R.d(mir([a], -1)[0], mir([v], -1)[0])]);
  // ---- 下あご
  const lipL = [[0.44, -0.12, 0.2], [0.39, -0.04, 0.5], [0.24, -0.04, 0.8], [0, -0.05, 0.92], [-0.24, -0.04, 0.8], [-0.39, -0.04, 0.5], [-0.44, -0.12, 0.2]], lipU = [[-0.46, -0.44, 0.2], [-0.45, -0.4, 0.5], [-0.34, -0.4, 0.84], [-0.13, -0.38, 1.07], [0, -0.32, 1.09], [0.13, -0.38, 1.07], [0.34, -0.4, 0.84], [0.45, -0.4, 0.5], [0.46, -0.44, 0.2]];
  furry(S, J, [[[-0.42, -0.14, 0, 0.26], [-0.31, -0.22, 0.46, 0.21], [0, -0.26, 0.74, 0.23]], [[0.42, -0.14, 0, 0.26], [0.31, -0.22, 0.46, 0.21], [0, -0.26, 0.74, 0.23]], [[0, -0.2, 0.2, 0.24], [0, -0.22, 0.7, 0.2]]], { k: 10, white: () => 0.9, len: 13, gap: 4.2, w: 2.7, auto: false, seed: 9, sh: 0.8,
    guides: [J.d([0, -0.3, 0.86], [0, -1, -0.3]), J.d([0.3, -0.2, 0.5], [0.6, -0.8, -0.6]), J.d([-0.3, -0.2, 0.5], [-0.6, -0.8, -0.6]), J.d([0.5, -0.1, 0], [0.7, -0.7, -0.4]), J.d([-0.5, -0.1, 0], [-0.7, -0.7, -0.4])] });
  // ---- 耳：丸い耳介。奥の耳は頭の丸みの向こうなので顔より先に、手前の耳は顔の後に描く
  const far = R.p(-0.5, 0, 0)[3] < R.p(0.5, 0, 0)[3] ? -1 : 1, ear = (s, up = 0, front = 0) => {
    const Q = R.sub([0, up, 0], 0, 0, 0, 1);
    // 手前の耳は、付け根を頭の毛へ溶け込ませる（輪郭の線を付けたあと、下へいくほど毛の束ごとに薄く消す）
    const line = (x) => { const c = x.canvas, t = document.createElement('canvas'); t.width = c.width; t.height = c.height; const y = t.getContext('2d'); y.drawImage(c, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = '#03040c'; y.fillRect(0, 0, t.width, t.height); x.save(); x.globalCompositeOperation = 'destination-over'; for (let i = 0; i < 16; i++) x.drawImage(t, Math.cos(i / 16 * 6.283) * 3.6, Math.sin(i / 16 * 6.283) * 3.6); x.restore(); };
    const melt = (x) => { const a = Q.p(0.62 * s, 0.42, 0.06), b = Q.p(0.6 * s, 0.8, 0.0), q = rng(31), n = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / n, dy = (b[1] - a[1]) / n; x.save(); x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(a[0], a[1], a[0] + dx * n * 0.62, a[1] + dy * n * 0.62); g.addColorStop(0, '#000'); g.addColorStop(0.45, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 1000, 1000); for (let k = 0; k < 70; k++) { const t = (k / 69 - 0.5) * n * 2.6, h = n * (0.3 + q() * 0.42), X = a[0] - dy * t, Y = a[1] + dx * t; hair(x, X, Y, Math.atan2(dy, dx) + (q() - 0.5) * 0.5, h, px(4.5), 0, '#000'); } x.restore(); };
    const E = mir([[0.3, 0.62, -0.02], [0.32, 0.98, -0.1], [0.5, 1.2, -0.16], [0.74, 1.16, -0.2], [0.88, 0.9, -0.2], [0.84, 0.56, -0.16]], s), I = mir([[0.4, 0.66, 0.06], [0.42, 0.94, 0.02], [0.54, 1.08, -0.04], [0.7, 1.05, -0.08], [0.78, 0.86, -0.08], [0.74, 0.62, -0.04]], s);
    furry(S, Q, [mir([[0.46, 0.66, -0.12, 0.2], [0.54, 0.92, -0.16, 0.23]], s), mir([[0.7, 0.64, -0.18, 0.2], [0.66, 0.92, -0.18, 0.21]], s)], { auto: false, guides: [Q.d(E[0], [0, 1, 0]), Q.d(E[2], [s * 0.3, 1, 0]), Q.d(E[4], [s * 0.8, 0.8, 0])], len: 10, gap: 4, w: 2.6, k: 8, white: () => 0, stripes: plain ? null : [[Q.l([mir([[0.36, 1.1, -0.02]], s)[0], mir([[0.6, 1.2, 0]], s)[0], mir([[0.86, 0.98, 0]], s)[0]]), px(17), 0.8, 0.8]], seed: 7, ol: front ? 0 : 3.6, over: front ? (x) => { line(x); melt(x); } : null });
    S.layer((x) => {
      path(x, Q.l(I)); x.fillStyle = css(mix(tone(F, 0.05), '#05040a', 0.45)); x.fill();
      const r = rng(8), b = Q.l(I); for (let i = 0; i < 26; i++) { const t = r(), e = r() < 0.65, a = e ? [lerp(b[0][0], b[1][0], t), lerp(b[0][1], b[1][1], t)] : [lerp(b[0][0], b[5][0], t), lerp(b[0][1], b[5][1], t)], v = Q.d(I[0], e ? [s * 0.8, 0.45, 0] : [s * 0.1, 1, 0])[2] * D2R; hair(x, a[0], a[1], v + (r() - 0.5) * 0.7, px(9 + r() * 10), 1.9, (r() - 0.5) * 4, css(tone(WH, 0.3 + r() * 0.45))); }
      if (front) melt(x);
    }, { ol: 0, sh: 0 });
  };
  ear(far, 0.06);
  // ---- 顔の上半分
  const bones = [
    [[0, 0.24, -0.35, 0.76], [0, 0.26, 0.05, 0.66]], [[0, 0.4, 0.28, 0.36], [0, 0.18, 0.62, 0.24], [0, 0.0, 0.94, 0.19]],
    ...[-1, 1].flatMap((s) => [[[0.44 * s, 0.02, 0.0, 0.44], [0.36 * s, -0.12, 0.3, 0.34]], [[0.2 * s, -0.19, 0.74, 0.27], [0.165 * s, -0.17, 0.9, 0.225]], [[0.2 * s, 0.34, 0.48, 0.17], [0.46 * s, 0.36, 0.3, 0.17]], [[0.56 * s, -0.16, -0.12, 0.36], [0.6 * s, -0.36, -0.1, 0.2]]]),
  ];
  const wspot = [[0.17, -0.2, 0.95, 0.27], [0.3, 0.33, 0.62, 0.12], [0.44, -0.16, 0.56, 0.17], [0.62, -0.3, 0.2, 0.26]].flatMap(([a, b, c, r]) => [-1, 1].map((s) => { const p = R.p(a * s, b, c, r); return p; }));
  const ln = (l) => [1, -1].map((s) => R.l(mir(l, s))), stripes = plain ? [] : [
    // 額：中央の「王」と、左右へ流れる縞
    ...ln([[0.03, 0.98, 0.2], [0.1, 0.88, 0.42], [0.06, 0.76, 0.56]]).map((l) => [l, px(5.6), 0.4, 0.2]), ...ln([[0.0, 0.7, 0.6], [0.12, 0.72, 0.56], [0.2, 0.64, 0.58]]).map((l) => [l, px(4.3), 0.8, 0.2]), ...ln([[0.0, 0.84, 0.46], [0.16, 0.88, 0.38], [0.3, 0.8, 0.4]]).map((l) => [l, px(5.0), 0.8, 0.2]),
    ...ln([[0.26, 0.94, 0.1], [0.36, 0.8, 0.32], [0.4, 0.66, 0.42]]).map((l) => [l, px(6.2), 0.3, 0.2]), ...ln([[0.08, 0.56, 0.6], [0.1, 0.46, 0.66], [0.07, 0.36, 0.72]]).map((l) => [l, px(3.1), 0.6, 0.1]),
    // こめかみ〜頬：後ろへ流れる
    ...ln([[0.56, 0.3, 0.42], [0.72, 0.36, 0.2], [0.84, 0.36, -0.1]]).map((l) => [l, px(5.6), 0.2, 0.7]), ...ln([[0.58, 0.12, 0.42], [0.74, 0.1, 0.2], [0.86, 0.06, -0.08]]).map((l) => [l, px(6.8), 0.2, 0.7]), ...ln([[0.56, -0.02, 0.44], [0.74, -0.14, 0.2], [0.84, -0.26, -0.06]]).map((l) => [l, px(6.8), 0.2, 0.8]), ...ln([[0.5, -0.16, 0.42], [0.64, -0.34, 0.16], [0.7, -0.52, -0.04]]).map((l) => [l, px(6.2), 0.2, 0.8]),
    ...ln([[0.24, -0.02, 0.8], [0.32, -0.06, 0.68], [0.4, -0.06, 0.58]]).map((l) => [l, px(2.7), 0.4, 0.2]),
  ];
  furry(S, R, bones, {
    k: 14, th: 12, len: o.len || 11, gap: 3.9, w: 2.6, auto: false, seed: 61, stripes, stA: 0.72, ol: 4, mess: 0.2, sh: 0.8, shade: { ao: 20 * u + 6, soft: 1.8 },
    white: (X, Y) => (o.white === false ? 0 : wspot.reduce((m, p) => Math.max(m, 1.15 - Math.hypot(X - p[0], (Y - p[1]) * 1.15) / p[2] * 0.62), 0)),
    // 目のくぼみ・鼻筋・ひげ袋の溝
    bumps: [-1, 1].flatMap((s) => [[[0.33 * s, 0.13, 0.6], [0.4 * s, 0.15, 0.55], 0.15, -0.16], [[0.13 * s, 0.1, 0.78], [0.12 * s, -0.04, 0.92], 0.05, -0.07], [[0.3 * s, 0.0, 0.72], [0.38 * s, -0.12, 0.6], 0.07, -0.06]]).concat([[[0, -0.1, 1.13], [0, -0.32, 1.09], 0.035, -0.12], [[0, 0.62, 0.6], [0, 0.4, 0.68], 0.05, -0.04]]),
    guides: gd([[[0.02, -0.04, 1.02], [0.1, 1, -0.4]], [[0.05, 0.22, 0.8], [0.1, 1, -0.5]], [[0.08, 0.5, 0.62], [0.15, 1, -0.5]], [[0.12, 0.85, 0.3], [0.2, 0.6, -1]], [[0.4, 0.8, 0.2], [0.7, 0.6, -0.8]], [[0.3, 0.4, 0.6], [0.7, 0.7, -0.4]], [[0.2, -0.12, 0.98], [1, 0.1, -0.7]], [[0.26, -0.3, 0.92], [1, -0.5, -0.8]], [[0.42, -0.06, 0.6], [1, -0.1, -0.9]], [[0.66, 0.2, 0.3], [0.9, 0.15, -1]], [[0.7, -0.2, 0.2], [0.9, -0.6, -0.7]], [[0.62, -0.5, 0], [0.5, -1, -0.3]], [[0.1, -0.38, 1.0], [0.2, -1, 0]]]),
    over: (x) => {
      // 唇・鼻の下の溝・ひげの根元
      ink(x, R.l([[0, -0.1, 1.14], [0, -0.22, 1.14], [0, -0.34, 1.09]]), px(5.5), '#0a0614', 0.9, 0.9);
      for (const s of [-1, 1]) for (const [a, b, c] of [[0.2, -0.13, 1.1], [0.29, -0.13, 1.04], [0.37, -0.13, 0.95], [0.2, -0.21, 1.11], [0.3, -0.21, 1.04], [0.39, -0.21, 0.93], [0.23, -0.29, 1.09], [0.33, -0.29, 0.99]]) { const p = R.p(a * s, b, c); x.beginPath(); x.ellipse(p[0], p[1], px(1.9), px(1.5), 0, 0, 7); x.fillStyle = '#0c0a1c'; x.fill(); }
      // 鼻筋のしわ
      if (o.snarl !== false) for (const s of [-1, 1]) for (const l of [[[0.05, 0.02, 1.0], [0.14, 0.05, 0.92], [0.2, 0.0, 0.86]], [[0.05, 0.1, 0.94], [0.14, 0.14, 0.86], [0.22, 0.08, 0.8]], [[0.05, 0.2, 0.87], [0.12, 0.24, 0.8]]]) ink(x, R.l(mir(l, s)), px(4), css(mix(tone(F, 0), '#02030a', 0.4), 0.8), 0.2, 0.2);
    },
  });
  // ---- 口の中 → 舌 → 下の歯 → 唇
  S.layer((x) => {
    const LU = R.l(lipU), LL = J.l(lipL); path(x, [...LU, ...LL.map((a) => a)]);
    const a = R.p(0, -0.3, 0.5), b = J.p(0, 0, 0.6), g = x.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, '#0a0108'); g.addColorStop(0.45, '#4a0a20'); g.addColorStop(1, '#a82844'); x.fillStyle = g; x.fill();
    if ((o.jaw ?? 30) > 40) { x.save(); x.clip(); for (let i = 0; i < 5; i++) ink(x, R.l([[-0.34, -0.42 - i * 0.02, 0.8 - i * 0.13], [0, -0.3 - i * 0.02, 0.92 - i * 0.14], [0.34, -0.42 - i * 0.02, 0.8 - i * 0.13]]), px(6), css('#d8607a', 0.5 - i * 0.09), 0.5, 0.5); x.restore(); }
  }, { ol: 0, sh: 0 });
  if ((o.jaw ?? 30) > 14) S.layer((x) => {
    const f = shade(tubes([J.t([[0, 0.02, 0.05, 0.2], [0, 0.08, 0.4, 0.21], [0, 0.06, 0.68, 0.17], [0, -0.02, 0.8, 0.1]])]), { soft: 1.6 });
    path(x, [...R.l(lipU), ...J.l(lipL)]); x.clip();
    paint(x, f, ['#2a0416', '#a01c46', '#f0607c', '#ffc4c8'], { rimA: 0 }); ink(x, J.l([[0, 0.27, 0.2], [0, 0.29, 0.45], [0, 0.2, 0.74]]), px(5), 'rgba(80,0,30,.8)');
  }, { ol: 0, sh: 0 });
  S.layer((x) => {
    const th = (Q, a, v, l, w, lum = 0.12) => horn(x, Q.l([a, V.add(a, v, l * 0.55), V.add(V.add(a, v, l), [0, 0, l * -0.12])]), w * Q.u(...a), BONE, { lw: 2.2, lum, pow: 0.9 });
    for (const s of [-1, 1]) { for (const [a, z, h] of [[0.33, 0.4, 0.13], [0.35, 0.26, 0.15]]) th(J, [a * s, -0.04, z], [0, 1, 0], h, 0.06, 0); th(J, [0.22 * s, -0.06, 0.79], [s * 0.12, 1, 0.06], 0.32, 0.066); for (const a of [0.05, 0.12]) th(J, [a * s, -0.05, 0.89], [0, 1, 0], 0.075, 0.032); }
    ink(x, J.l(lipL), px(8), '#0c0614', 0.7, 0.7); ink(x, J.l(lipL.map((q) => [q[0] * 0.98, q[1] - 0.02, q[2] + 0.01])), px(2.4), '#6a5a86', 0.4, 0.4);
  }, { ol: 0, sh: 0 });
  // ---- 上の歯
  S.layer((x) => {
    const th = (a, l, w, lum) => horn(x, R.l([a, [a[0] * 1.03, a[1] - l * 0.55, a[2] + 0.03], [a[0] * 0.98, a[1] - l, a[2] - l * 0.12]]), w * R.u(...a), BONE, { lw: 2.4, lum, pow: 0.9 });
    for (const s of [-1, 1]) { for (const [a, z, h] of [[0.37, 0.42, 0.18], [0.38, 0.26, 0.2]]) th([a * s, -0.33, z], h, 0.075, 0.02); for (const a of [0.045, 0.125]) th([a * s, -0.32, 1.0], 0.12, 0.038, 0.14); th([0.265 * s, -0.34, 0.88], o.fang || 0.52, 0.094, 0.2); }
  }, { ol: 0, sh: 0.6, shB: 4, shX: 2, shY: 4 });
  S.layer((x) => {
    ink(x, R.l(lipU), px(9), '#0a0614', 0.6, 0.6);
    const c = curve(lipU, 10), q = rng(17);
    for (const p of c) for (let j = 0; j < 2; j++) { const s = Math.sign(p[0]) || 1, d = R.d([p[0], p[1] + 0.05, p[2]], [s * 0.5, -1, -0.2]); hair(x, d[0] + (q() - 0.5) * 5, d[1], (d[2] + (q() - 0.5) * 30) * D2R, px(6 + q() * 4), 2.4, 1, css(tone(o.white === false ? F : WH, 0.35 + q() * 0.45))); }
  }, { ol: 0, sh: 0 });
  if (o.bite) o.bite(R, J);
  ear(-far, 0, 1);
  // ---- 鼻・目
  S.layer((x) => {
    const f = shade(tubes([R.t([[-0.12, 0.05, 1.05, 0.06], [0, 0.05, 1.11, 0.08], [0.12, 0.05, 1.05, 0.06]]), R.t([[0, 0.04, 1.12, 0.085], [0, -0.07, 1.13, 0.05]])], 5), { soft: 1.4 });
    paint(x, f, NS, { rimA: 0 }); for (const s of [-1, 1]) ink(x, R.l(mir([[0.04, -0.03, 1.17], [0.08, 0.0, 1.15], [0.14, 0.0, 1.09]], s)), px(5), '#050208', 0.9, 0.2);
  }, { ol: 1.8, sh: 0.5, shB: 3, shX: 1, shY: 3 });
  S.layer((x) => {
    for (const s of [-1, 1]) {
      const P = (l) => R.l(mir(l, s)), c = R.p(0.335 * s, 0.13, 0.7), far = Math.abs(R.p(0.25 * s, 0.1, 0.7)[0] - R.p(0.43 * s, 0.16, 0.64)[0]);
      // 目頭から鼻へ流れる黒い隈
      path(x, P([[0.12, -0.06, 0.84, 1], [0.2, 0.12, 0.8], [0.33, 0.26, 0.72], [0.5, 0.3, 0.6], [0.62, 0.31, 0.46, 1], [0.52, 0.17, 0.56], [0.38, 0.03, 0.68], [0.25, 0.01, 0.76]])); x.fillStyle = '#04040c'; x.fill();
      const lid = P([[0.2, 0.055, 0.8, 1], [0.27, 0.16, 0.76], [0.37, 0.205, 0.7], [0.48, 0.21, 0.62, 1], [0.42, 0.1, 0.66], [0.31, 0.06, 0.73]]);
      path(x, lid); x.save(); x.clip(); const Rr = R.u(0.33, 0.13, 0.7) * 0.115, g = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], Rr * 1.5); g.addColorStop(0, '#fff'); g.addColorStop(0.25, EY[0]); g.addColorStop(0.62, EY[1]); g.addColorStop(1, EY[2]); x.fillStyle = g; x.fillRect(c[0] - 60, c[1] - 60, 120, 120);
      x.fillStyle = '#020208'; x.beginPath(); x.ellipse(c[0], c[1] + Rr * 0.08, clamp(far * 0.1, 1.4, Rr * 0.3), Rr * 0.62, 0, 0, 7); x.fill();
      const sh = x.createLinearGradient(0, c[1] - Rr * 1.1, 0, c[1] + Rr * 0.3); sh.addColorStop(0, 'rgba(0,0,8,.9)'); sh.addColorStop(1, 'rgba(0,0,8,0)'); x.fillStyle = sh; x.fillRect(c[0] - 60, c[1] - 60, 120, 120); x.restore();
      x.fillStyle = '#fff'; x.beginPath(); x.arc(c[0] - Rr * 0.34, c[1] - Rr * 0.2, Rr * 0.16, 0, 7); x.fill();
      // 眉の毛が目にかぶさる
      const r = rng(9 + s); for (let i = 0; i < 30; i++) { const t = i / 29, a = [lerp(0.14, 0.58, t) * s, lerp(0.16, 0.32, t) + Math.sin(t * 3.1) * 0.06, lerp(0.84, 0.52, t)], v = R.d(a, [s * 0.9, 0.5 - t * 0.5, -0.4]); hair(x, v[0], v[1], (v[2] + (r() - 0.5) * 26) * D2R, px(8 + r() * 6), 2.8, 2, css(tone(!plain && r() < 0.28 ? ST : r() < 0.4 ? WH : F, 0.35 + r() * 0.4))); }
    }
  }, { ol: 0, sh: 0 });
  for (const s of [-1, 1]) { const c = R.p(0.335 * s, 0.13, 0.7); glow(S.x, c[0], c[1], px(34), EY[1], 0.42); }
  // ---- ひげ
  S.layer((x) => { for (const s of [-1, 1]) for (const [a, m, b] of [[[0.33, -0.13, 0.9], [0.75, 0.0, 0.85], [1.2, -0.12, 0.6]], [[0.34, -0.21, 0.89], [0.78, -0.22, 0.85], [1.2, -0.46, 0.6]], [[0.29, -0.28, 0.95], [0.66, -0.42, 0.9], [1.0, -0.76, 0.7]], [[0.25, -0.13, 0.98], [0.66, 0.12, 0.9], [1.1, 0.14, 0.66]]]) ink(x, R.l(mir([a, m, b], s)), 2.1, css(tone(WH, 0.95)), 0.8, 0); }, { ol: 0.8, sh: 0 });
}

// たてがみ：頭の座標系 R で、顔のまわりの輪から毛の束を生やす。rows は [輪の半径, 奥行き, 本数, 長さ, 太さ, 明るさ]
export function mane(S, R, cols, rows, o = {}) {
  const r = rng(o.seed || 5);
  for (const [rad, z, n, len, w, lum] of rows) S.layer((x) => {
    const L = Array.from({ length: n }, (_, i) => i).sort((p, q) => ((p * 7) % 5) - ((q * 7) % 5));
    for (const i of L) {
      const a = (lerp(o.a0 ?? -248, o.a1 ?? 68, i / (n - 1)) + (r() - 0.5) * 8) * D2R, c = Math.cos(a), s = Math.sin(a), low = Math.max(0, -s), l = len * (0.75 + r() * 0.5) * (1 + 0.5 * low);
      const at = [c * rad, s * rad * 1.06 + 0.08, z], v = [c * (1 - low * 0.55), s + (o.wind?.[1] ?? 0.1) - low * 0.3, (o.back ?? -0.7) + low * 0.35 + (r() - 0.5) * 0.3], d = R.d(at, V.add(v, [o.wind?.[0] ?? 0, 0, 0])), u = R.u(...at);
      lock(x, d[0], d[1], d[2] * D2R, l * u * Math.max(0.55, d[3]), w * u * (0.75 + r() * 0.5), (c > 0 ? 1 : -1) * (o.curl ?? 0.45) * (s > 0 ? 1 : -0.6) + (r() - 0.5) * 0.5, cols, { lum: lum * (0.82 + 0.4 * Math.max(0, s * 0.7 - c * 0.5)) + (r() - 0.5) * 0.1, seed: i * 7 + n, side: c > 0 ? 1 : -1, wave: 1 + r() * 0.8, lw: 2.2 });
    }
  }, { ol: 2.8, sh: 0.6, shB: 8 });
}
