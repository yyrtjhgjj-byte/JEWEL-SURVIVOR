// 人の形に共通の部品：顔・髪・冠
import { W, D2R, TAU, solid, addBumps, shade, paint, maskOf, path, horn, glow, gem, ink, css, tone, mix, lerp, rng, noise, fbm, hair, curve, tubes, BONE, clamp, sstep, GOLD, lock } from './kit.js';
import { V, form, seam } from './rig.js';

export const PALE = ['#0c0a16', '#54566a', '#b0b4b4', '#eeeedc', '#ffffff'];
// 顔。c 中心・k 大きさ・a 傾き・fx 1 で左向き（-1 で右向き）・eyes 'glow' | 'open' | 'shut' | 'none'・col 目の色 [芯, 中, 外]・lip 唇の色
export function face(S, o = {}) {
  const A = o.a ?? 0.1, k = o.k || 1, fx = o.fx || 1, C = o.c || [462, 258], q = (x, y) => [C[0] + (x * fx * Math.cos(A) - y * Math.sin(A)) * k, C[1] + (x * fx * Math.sin(A) + y * Math.cos(A)) * k], p = (l) => l.map((a) => [...q(a[0], a[1]), a[2]]);
  const O = [[-62, -70], [-30, -112], [16, -118], [58, -92], [74, -36], [66, 30], [40, 84], [8, 124], [-14, 128], [-38, 96], [-60, 44], [-70, -16]];
  const f = solid(maskOf((c) => { path(c, p(O)); c.fill(); }), 46 * k), B = (x1, y1, x2, y2, r, h) => [...q(x1, y1), ...q(x2, y2), r * k, h * k];
  // 眉・鼻筋・頬骨は出し、目のくぼみ・頬・口の横は沈める
  addBumps(f.H, [B(-52, -32, -26, -40, 11, 12), B(10, -42, 54, -34, 12, 12), B(-14, -34, -20, 28, 9, 17), B(-20, 26, -18, 30, 11, 8), B(-42, -10, -36, -12, 15, -22), B(22, -14, 36, -12, 17, -24), B(-46, 26, -36, 34, 13, 9), B(40, 24, 50, 14, 15, 9), B(-36, 58, -32, 74, 12, -11), B(28, 54, 22, 76, 15, -12), B(-22, 66, 6, 68, 8, 5), B(-20, 88, 2, 90, 9, 6), B(-12, 108, 0, 110, 13, 8)]);
  if (o.bumps) addBumps(f.H, o.bumps.map((v) => B(...v)));
  shade(f, { ao: 22 * k, soft: 2.2 });
  S.layer((x) => {
    paint(x, f, o.cols || PALE, { gain: o.gain || 1, rim: o.rim || '#ffd880', tex: (X, Y) => (noise(X * 0.06, Y * 0.06) - 0.5) * 0.1 });
    if (o.over) o.over(x, q, p, f);
    const eyes = o.eyes || 'glow', col = o.col || ['#fffbe0', '#ffc83a', '#b44600'];
    // 目
    for (const [l, c, w] of [[[[-60, -8], [-46, -24], [-26, -18], [-24, -4], [-38, 6], [-54, 4]], [-40, -8], 1], [[[8, -6], [22, -26], [46, -26], [58, -10], [44, 6], [20, 8]], [33, -10], 1.25]]) {
      if (eyes === 'none') continue;
      if (eyes === 'glow') { path(x, p(l)); x.fillStyle = '#030106'; x.fill(); const e = q(...c), R = 15 * k, g = x.createRadialGradient(...e, 0, ...e, R); g.addColorStop(0, col[0]); g.addColorStop(0.3, col[1]); g.addColorStop(1, css(col[2], 0)); x.fillStyle = g; x.beginPath(); x.arc(...e, R, 0, TAU); x.fill(); continue; }
      const [cx, cy] = c, u = 21 * w, ink2 = '#08040e';
      if (eyes === 'shut') { ink(x, p([[cx - u, cy - 2], [cx - 2, cy + 8], [cx + u, cy - 1]]), 6.5 * k, ink2, 0.5, 0.4); for (let i = 0; i < 6; i++) { const t = i / 5, a = [cx - u * 0.9 + t * u * 1.8, cy + 2 + Math.sin(t * 3.14) * 5]; ink(x, p([a, [a[0] + (t - 0.5) * 8, a[1] + 9]]), 2.6 * k, ink2, 1, 0.2); } }
      else {
        // 切れ長の目：白目 → 虹彩 → 上のまつげ
        const lid = [[cx - u, cy + 5, 1], [cx - u * 0.3, cy - 9], [cx + u * 0.5, cy - 11], [cx + u * 1.05, cy - 7, 1], [cx + u * 0.5, cy + 5], [cx - u * 0.3, cy + 8]];
        path(x, p(lid)); x.fillStyle = css(mix(col[0], '#ffffff', 0.5)); x.fill(); x.save(); x.clip();
        const e = q(cx - 3 * w, cy - 2), R = 12 * k, g = x.createRadialGradient(...e, 0, ...e, R); g.addColorStop(0, col[0]); g.addColorStop(0.45, col[1]); g.addColorStop(1, css(col[2])); x.fillStyle = g; x.beginPath(); x.arc(...e, R, 0, TAU); x.fill(); x.fillStyle = '#05020a'; x.beginPath(); x.ellipse(...e, 3 * k, 8 * k, A, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(e[0] - 4 * k, e[1] - 4 * k, 2.4 * k, 0, TAU); x.fill(); x.restore();
        ink(x, p([[cx - u * 1.1, cy + 7], [cx - u * 0.3, cy - 10], [cx + u * 0.5, cy - 12], [cx + u * 1.45, cy - 14]]), 7.5 * k, ink2, 0.4, 0.1); ink(x, p([[cx - u * 0.5, cy + 9], [cx + u * 0.4, cy + 7], [cx + u, cy - 4]]), 2.4 * k, ink2, 0.3, 0.3);
      }
      // 眉
      ink(x, p([[cx - u * 0.9, cy - 15], [cx, cy - 25], [cx + u * 1.3, cy - (o.angry ? 36 : 27)]]), (o.brow || 5) * k, o.browCol || ink2, 0.5, 0.05);
    }
    // 鼻の穴と、かたく結んだ口
    ink(x, p([[-28, 34], [-24, 38], [-18, 38]]), 4 * k, '#0c0814'); ink(x, p([[-10, 38], [-6, 37], [-4, 33]]), 4 * k, '#0c0814');
    if (o.lip) { path(x, p([[-32, 72, 1], [-20, 64], [-9, 67], [2, 63], [20, 70, 1], [4, 82], [-9, 84], [-22, 81]])); x.fillStyle = o.lip; x.fill(); ink(x, p([[-20, 79], [-8, 80], [2, 78]]), 3 * k, 'rgba(255,255,255,.5)', 0.2, 0); }
    if (o.mouth !== false) ink(x, p([[-34, 72], [-20, 76], [-8, 73], [6, 77], [22, 70]]), 5.4 * k, '#120a18', 0.3, 0.1); ink(x, p([[-20, 90], [-8, 92], [4, 89]]), 2.6, 'rgba(20,14,30,.6)');
    // 黒い涙
    if (o.tears) for (const [a, w] of [[[[-42, 2], [-45, 34], [-40, 60], [-42, 92]], 7], [[[34, 4], [38, 40], [30, 66], [32, 104]], 8], [[[22, 6], [22, 28], [19, 44]], 4], [[[-52, 2], [-55, 18], [-53, 32]], 4]]) ink(x, p(a), w * k, '#0a0510', 1, 0.1);
    // ひび
    if (o.crack) for (const c of [[[54, -86], [34, -66], [38, -50], [22, -36]], [[34, -66], [16, -70], [8, -84]], [[-66, 20], [-52, 26], [-48, 38]], [[60, 40], [46, 48], [44, 62], [36, 68]], [[46, 48], [34, 42]]]) ink(x, p(c), 3 * k, '#1a1220', 1, 0.1);
  }, { ol: 4, sh: 0.8 });
  if (o.eyes !== 'shut' && o.eyes !== 'none') for (const e of [[-40, -8], [33, -10]]) glow(S.x, ...q(...e), 44 * k, o.col ? o.col[1] : '#ffb420', o.glow ?? 0.6);
  return { q, p, f };
}
// 冠：帯の曲線に沿って、棘と石を並べる。spikes [t, 長さ, 太さ, 傾き（度）]
export function crown(S, line, w0, spikes, cols, jewel, o = {}) {
  const z = o.k || 1, w = w0 * z, c = curve(line, 16), at = (t) => c[Math.round(t * (c.length - 1))];
  S.layer((x) => { for (const [t, l0, sw, d] of spikes) { const [a, b] = at(t), l = l0 * z, s = Math.sin(d * D2R), k = Math.cos(d * D2R); horn(x, [[a, b + 4], [a + s * l * 0.5, b - k * l * 0.55], [a + s * l, b - k * l]], sw * z, cols, { lum: 0.2, pow: o.pow }); } }, { ol: 3.4, sh: 0.6 });
  const f = shade(tubes([line.map((p, i) => [p[0], p[1], i === 0 || i === line.length - 1 ? w * 0.7 : w])]), { soft: 1.6 });
  S.layer((x) => { paint(x, f, cols, { rimA: 0.3 }); for (let i = 1; i < 14; i++) { const [a, b] = at(i / 14); x.beginPath(); x.arc(a, b + w * 0.66, w * 0.16, 0, TAU); x.fillStyle = css(cols[i % 2 ? 3 : 1]); x.fill(); } for (const [t, s, col] of jewel) gem(x, ...at(t), w * 0.7 * s, w * 1.05 * s, col, { set: cols[4] }); }, { ol: 3.4 });
}

// 立体の人の顔。R は頭の座標系（z が顔の正面。幅の半分がおよそ 0.8）。
// slim あごの細さ（0〜1）・jaw 口の開き（度）・eyes 'open' | 'shut' | 'none'・angry 眉の寄せ・old しわ・fair 若く整った顔（0〜1。くぼみと頬の溝を浅く、頬骨とあごを細く、目を大きく）・muscle(x, q) 肌の上への描き足し。返すのは口の座標系と点の写し方
export function head3(S, R, o = {}) {
  const jaw = o.jaw || 0, J = R.sub([0, -0.3, 0.0], 0, -jaw), u = R.u(0, 0, 0.6), px = (v) => v * u / 80, mir = (l, s) => l.map((q) => [q[0] * s, ...q.slice(1)]), both = (f) => [-1, 1].flatMap(f), C = o.cols, SH = '#0a0410', an = o.angry || 0, fr = o.fair || 0, ev = (l) => l.map(([a, b, ...q]) => [0.315 + (a - 0.315) * (1 + 0.12 * fr), 0.055 + (b - 0.055) * (1 + 0.6 * fr), ...q]);
  const skin = (x, f, g = 1) => paint(x, f, C, { gain: g * (o.gain || 1), rim: o.rim, rimA: o.rimA ?? 0.5, tex: o.tex || ((X, Y) => (fbm(X * 0.09, Y * 0.09) - 0.5) * (o.rough ?? 0.1)) });
  // ---- あご（開くときは別の部品）
  const chin = (Q, y) => [...both((s) => [[[(0.5 - 0.09 * fr) * s, y + 0.02 + 0.08 * fr, 0.02, 0.25 - 0.05 * fr], [(0.37 - 0.12 * fr) * s, y - 0.28 + 0.08 * fr, 0.24, 0.2 - 0.05 * fr], [(0.14 - 0.06 * fr) * s, y - 0.52 + 0.12 * fr, 0.52, 0.17 - 0.03 * fr], [0, y - 0.54 + 0.12 * fr, 0.56, 0.17 - 0.03 * fr]]]), [[0, y - 0.2 + 0.05 * fr, 0.3, 0.3 - 0.06 * fr], [0, y - 0.46 + 0.12 * fr, 0.5, 0.2 - 0.05 * fr]]];
  if (jaw > 6) { const f = form(J, chin(J, -0.02), { k: 10, th: 9, bumps: [[[-0.12, -0.56, 0.74], [0.12, -0.56, 0.74], 0.1, 0.05]] }); S.layer((x) => skin(x, f, 0.92), { ol: 3.4 }); }
  // ---- 顔
  const f = form(R, [[[0, 0.45, -0.25, 0.78], [0, 0.42, 0.08, 0.7]], [[0, 0.02, 0.28, 0.56], [0, -0.32, 0.42, 0.42 - (o.slim || 0) * 0.09]], ...(jaw > 6 ? [] : [[[0, -0.7 + 0.14 * fr, 0.44 - 0.06 * fr, 0.24 - 0.07 * fr]], ...chin(R, -0.32)]),
    ...both((s) => [[[0.44 * s, -0.04, 0.32, 0.25 - 0.02 * fr], [0.3 * s, -0.2, 0.58, 0.18]], [[0.12 * s, 0.24, 0.72 - 0.05 * fr, 0.13], [0.42 * s, 0.27, 0.54 - 0.04 * fr, 0.14], [0.6 * s, 0.18, 0.3, 0.14]]]),
    [[0, 0.2, 0.78, 0.08], [0, -0.02, 0.9, 0.095], [0, -0.18, 0.99, 0.11 * (o.nose || 1)]], ...both((s) => [[[0.1 * s, -0.2, 0.9, 0.075 * (o.nose || 1)]]])],
    { k: 13, th: 11, shade: { ao: 18 * u / 80 + 6, soft: 1.7 }, bumps: [
      ...both((s) => [[[0.22 * s, 0.07, 0.84], [0.44 * s, 0.07, 0.66], 0.125, -0.17 + 0.09 * fr], ...seam([[0.16 * s, -0.2, 0.9], [0.3 * s, -0.34, 0.74], [0.32 * s, -0.5, 0.66]], 0.05, (-0.1 - (o.old ? 0.07 : 0)) * (1 - fr)), [[0.5 * s, -0.36, 0.5], [0.44 * s, -0.46, 0.5], 0.16, (-0.06 - (o.gaunt || 0)) * (1 - fr)]]),
      ...(jaw > 6 ? [] : [[[-0.13, -0.42, 0.86], [0.13, -0.42, 0.86], 0.05, 0.05], [[-0.1, -0.54, 0.85], [0.1, -0.54, 0.85], 0.055, 0.06], [[-0.1, -0.64, 0.8], [0.1, -0.64, 0.8], 0.05, -0.05]]),
      ...(an ? both((s) => [[[0.05 * s, 0.34, 0.8], [0.03 * s, 0.16, 0.88], 0.03, -0.09]]) : []),
      ...(o.old ? both((s) => [...seam([[0.02 * s, 0.52, 0.76], [0.2 * s, 0.56, 0.72], [0.44 * s, 0.5, 0.56]], 0.034, -0.1), ...seam([[0.02 * s, 0.66, 0.7], [0.2 * s, 0.7, 0.66], [0.42 * s, 0.64, 0.5]], 0.034, -0.09), ...seam([[0.24 * s, -0.06, 0.82], [0.38 * s, -0.08, 0.72], [0.5 * s, 0.0, 0.58]], 0.03, -0.085), ...seam([[0.56 * s, 0.1, 0.5], [0.66 * s, 0.14, 0.36]], 0.026, -0.075)]) : []), ...(o.bumps || [])] });
  // 頭の高さ（あごの先から頭のてっぺん）。書き出しのときに胴の長さと比べる
  S.head = R.u(0, 0.1, 0.2) * 2.2;
  S.layer((x) => { skin(x, f); if (o.muscle) o.muscle(x, R, mir, px); }, { ol: 3.6 });
  // ---- 口
  const U = [[-0.27, -0.45, 0.66], [-0.14, -0.4, 0.84], [-0.04, -0.375, 0.9], [0, -0.39, 0.9], [0.04, -0.375, 0.9], [0.14, -0.4, 0.84], [0.27, -0.45, 0.66]], Lw = [[0.27, -0.14, 0.62], [0.14, -0.2, 0.8], [0, -0.22, 0.86], [-0.14, -0.2, 0.8], [-0.27, -0.14, 0.62]];
  if (jaw > 6) {
    const w = o.wide || 1, ws = (l) => l.map((q) => [q[0] * w, ...q.slice(1)]);
    S.layer((x) => {
      const hole = [...R.l(ws(U)), ...J.l(ws(Lw))]; path(x, hole); const a = R.p(0, -0.4, 0.8), b = J.p(0, -0.2, 0.8), g = x.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, '#0a0108'); g.addColorStop(0.6, '#4a0a1c'); g.addColorStop(1, '#8a2034'); x.fillStyle = g; x.fill();
      x.save(); x.clip(); const t = J.p(0, -0.16, 0.6); x.beginPath(); x.ellipse(t[0], t[1], u * 0.17 * w, u * 0.12, 0, 0, 7); x.fillStyle = '#b83a54'; x.fill(); x.restore();
      if (o.teeth !== false) { const T = (Q, x0, y, z, h, wd) => horn(x, Q.l([[x0, y, z], [x0, y + h * 0.6, z + 0.01], [x0 * 0.98, y + h, z]]), wd * u, BONE, { lw: 1.8, pow: o.fang ? 0.9 : 0.35, lum: 0.1 }); for (let i = -3; i <= 3; i++) { const v = i * 0.062 * w, z = 0.87 - Math.abs(i) * 0.03; T(R, v, -0.4 - Math.abs(i) * 0.012, z, -(o.fang ? 0.13 + (Math.abs(i) === 2 ? 0.06 : 0) : 0.085), 0.034 * w); T(J, v, -0.22 + Math.abs(i) * 0.014, z - 0.03, o.fang ? 0.11 : 0.075, 0.032 * w); } }
      const lip = (l, wd) => { ink(x, l, wd, css(o.lip || tone(C, 0.28)), 0.4, 0.4); ink(x, l.map((p) => [p[0] - 1, p[1] - wd * 0.2]), wd * 0.35, css(mix(o.lip || tone(C, 0.5), '#ffffff', 0.35), 0.7), 0.3, 0.2); };
      lip(R.l(ws(U)), px(9)); lip(J.l(ws(Lw)), px(11));
    }, { ol: 0, sh: 0 });
  } else S.layer((x) => {
    const m = o.mouth || 0, mid = [[-0.24, -0.475 + m * 0.03, 0.72], [-0.11, -0.48, 0.86], [0, -0.475, 0.9], [0.11, -0.48, 0.86], [0.24, -0.475 + m * 0.03, 0.72]];
    if (o.lip) { path(x, R.l([[-0.23, -0.475, 0.72, 1], [-0.1, -0.405, 0.88], [-0.03, -0.385, 0.92], [0, -0.4, 0.92], [0.03, -0.385, 0.92], [0.1, -0.405, 0.88], [0.23, -0.475, 0.72, 1], [0.12, -0.565, 0.86], [0, -0.59, 0.89], [-0.12, -0.565, 0.86]])); const a = R.p(0, -0.39, 0.9), b = R.p(0, -0.59, 0.9), g = x.createLinearGradient(a[0], a[1], b[0], b[1]); g.addColorStop(0, css(mix(o.lip, SH, 0.45))); g.addColorStop(0.42, css(o.lip)); g.addColorStop(0.72, css(mix(o.lip, '#ffffff', 0.4))); g.addColorStop(1, css(mix(o.lip, SH, 0.35))); x.fillStyle = g; x.fill(); }
    ink(x, R.l(mid), px(5.5), SH, 0.4, 0.3);
  }, { ol: 0, sh: 0 });
  // ---- 目・眉・鼻の穴
  const E = o.eye || ['#fff', '#7ab0ff', '#1a2a6a'], ec = (s) => R.p(0.31 * s, 0.06, 0.82);
  S.layer((x) => {
    for (const s of [-1, 1]) {
      const P = (l) => R.l(mir(l, s)), far = Math.abs(R.p(0.2 * s, 0.06, 0.85)[0] - R.p(0.44 * s, 0.06, 0.7)[0]) / (0.24 * u), c = ec(s), Rr = u * (o.iris || 0.075), dy = -an * 0.035;
      ink(x, P([[0.06, -0.225, 1.0], [0.09, -0.245, 0.99], [0.13, -0.235, 0.94]]), px(6 - 2.5 * fr), SH, 0.8, 0.3);
      if (o.shadow) { path(x, P(ev([[0.12, 0.06, 0.86], [0.22, 0.17, 0.84], [0.42, 0.17, 0.72], [0.54, 0.08, 0.56], [0.42, -0.05, 0.72], [0.24, -0.05, 0.84]]))); x.fillStyle = css(o.shadow, 0.75); x.fill(); }
      if (o.eyes === 'none') continue;
      if (o.eyes === 'shut') { ink(x, P([[0.17, 0.04, 0.86], [0.28, 0.0, 0.83], [0.4, 0.01, 0.74], [0.48, 0.05, 0.64]]), px(7), SH, 0.5, 0.3); for (let i = 0; i < 6; i++) { const t = i / 5, a = P([[lerp(0.24, 0.47, t), 0.02 + t * t * 0.03, lerp(0.85, 0.66, t)], [lerp(0.24, 0.53, t), -0.06 + t * 0.05, lerp(0.86, 0.62, t)]]); ink(x, a, px(3), SH, 1, 0.2); } }
      else {
        const lid = P(ev([[0.17, 0.035 + dy, 0.86, 1], [0.25, 0.1 + dy * 0.6, 0.85], [0.36, 0.115, 0.79], [0.47, 0.065, 0.66, 1], [0.38, 0.01, 0.75], [0.27, 0.0, 0.83]]));
        x.save(); path(x, lid); x.fillStyle = css(mix(E[0], '#d8d0e0', 0.35)); x.fill(); x.clip();
        const g = x.createRadialGradient(c[0], c[1], 0, c[0], c[1], Rr); g.addColorStop(0, css(E[0])); g.addColorStop(0.5, css(E[1])); g.addColorStop(1, css(E[2])); x.fillStyle = g; x.beginPath(); x.ellipse(c[0], c[1], Rr * clamp(far * 1.15, 0.5, 1), Rr, 0, 0, 7); x.fill(); x.fillStyle = '#040208'; x.beginPath(); x.ellipse(c[0], c[1], o.slit ? Rr * 0.16 : Rr * 0.36, o.slit ? Rr * 0.8 : Rr * 0.36, 0, 0, 7); x.fill();
        const sh = x.createLinearGradient(0, c[1] - Rr * 1.1, 0, c[1] + Rr * 0.2); sh.addColorStop(0, 'rgba(4,0,10,.8)'); sh.addColorStop(1, 'rgba(4,0,10,0)'); x.fillStyle = sh; x.fillRect(c[0] - 60, c[1] - 60, 120, 120); x.fillStyle = '#fff'; x.beginPath(); x.arc(c[0] - Rr * 0.4, c[1] - Rr * 0.35, Rr * 0.22, 0, 7); x.fill(); x.restore();
        ink(x, P(ev([[0.15, 0.02 + dy, 0.87], [0.25, 0.105 + dy * 0.6, 0.86], [0.37, 0.12, 0.79], [0.54, 0.1 + (o.lash || 0) * 0.08, 0.58]])), px(7.5), SH, 0.4, 0.1); ink(x, P(ev([[0.25, -0.005, 0.84], [0.37, 0.005, 0.76], [0.48, 0.06, 0.65]])), px(2.6), SH, 0.2, 0.3);
      }
      // 眉
      const bw = o.brow ?? 7, bc = o.browCol || SH; if (bw) ink(x, P([[0.1, 0.24 - an * 0.09 + 0.03 * fr, 0.88], [0.26, 0.3 - an * 0.02 + 0.04 * fr, 0.82], [0.44, 0.31 + an * 0.05 + 0.03 * fr, 0.68], [0.58, 0.23 + an * 0.08, 0.48]]), px(bw), bc, 0.7, 0.05);
      if (o.bushy) { const r = rng(5 + s); for (let i = 0; i < 26; i++) { const t = i / 25, d = R.d([lerp(0.1, 0.56, t) * s, 0.24 - an * 0.08 * (1 - t) + 0.05 * Math.sin(t * 3), lerp(0.88, 0.5, t)], [s, 0.5 - t * 0.7, -0.3]); hair(x, d[0], d[1], (d[2] + (r() - 0.5) * 30) * D2R, px(14 + r() * 12), 3, 3, css(tone(o.bushy, 0.3 + r() * 0.6))); } }
    }
  }, { ol: 0, sh: 0 });
  if (o.eyes !== 'shut' && o.eyes !== 'none' && o.glow !== 0) for (const s of [-1, 1]) { const c = ec(s); glow(S.x, c[0], c[1], u * 0.36, E[1], o.glow ?? 0.35); }
  return { J, u, px, mir };
}

// 頭の髪。生え際から後ろへ流す。hull は束の外側の線の色。rows は奥の段から [正面からの角度（50 で額の生え際・90 で耳の後ろ）, 本数, 長さ, 太さ, 明るさ]
export function scalp(S, H, cols, rows, o = {}) {
  const r = rng(o.seed || 9), [a0, a1] = o.arc || [-35, 215];
  for (const [cone, n, len, w, lum] of rows) S.layer((x) => {
    for (const i of Array.from({ length: n }, (_, k) => k).sort((p, q) => (p * 5) % 7 - (q * 5) % 7)) {
      const a = (lerp(a0, a1, n > 1 ? i / (n - 1) : 0.5) + (r() - 0.5) * 7) * D2R, b = (cone + (r() - 0.5) * 6) * D2R, c = Math.cos(a), s = Math.sin(a), at = [c * Math.sin(b) * 0.76, 0.42 + s * Math.sin(b) * 0.8, 0.06 + Math.cos(b) * 0.76];
      const v = [c * (o.out ?? 0.8) + (o.wind?.[0] || 0), s * (o.up ?? 0.7) + (o.wind?.[1] || 0), -(o.back ?? 0.7)], d = H.d(at, v), u = H.u(...at);
      lock(x, d[0], d[1], d[2] * D2R + (r() - 0.5) * 0.3, len * u * Math.max(0.55, d[3]) * (0.75 + r() * 0.5), w * u, (c > 0 ? 1 : -1) * (o.curl ?? 0.5) * (s > -0.2 ? 1 : -0.6), cols, { root: 1, lum: lum + (r() - 0.5) * 0.12, seed: i * 3 + n + (o.seed || 0), wave: o.wave ?? 1, lw: o.lw ?? 2.2, line: o.line });
    }
  }, { ol: 2.4, sh: 0.6, shB: 6, line: o.hull });
}
