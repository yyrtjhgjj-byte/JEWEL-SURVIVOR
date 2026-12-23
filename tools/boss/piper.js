// 外なる奏者：頭巾の奥で目だけが光る、足のない笛吹き。口に帯で留めた二本の骨の笛を、四本の長い腕で押さえる。長衣の裾は裂けて宙に溶ける
import { D2R, TAU, Scene, canvas, tubes, addBumps, shade, paint, path, glow, ink, curve, css, tone, lerp, rng, noise, fbm, cloth, solid, maskOf } from './kit.js';
import { grip } from './parts.js';
import { rag } from './kingyellow.js';

const DR = ['#04020c', '#1a1040', '#40298a', '#846ad4', '#e0d2ff'], IN = ['#020106', '#0e0722', '#231548', '#51409a', '#b0a0ec'], ST = ['#080612', '#2a2150', '#665698', '#b4a4dc', '#f4ecff'], SK = ['#08070f', '#322f4a', '#77759a', '#c4c8da', '#ffffff'];
const BN = ['#160c12', '#66503e', '#ccb488', '#f8edcc', '#ffffff'], BZ = ['#140a04', '#5c3c16', '#b0863a', '#f0d48c', '#fffae0'], LE = ['#0c0406', '#34101c', '#6e2836', '#c06860', '#ffd0b8'], NL = ['#04161a', '#1a5a5c', '#6ac8b8', '#e8fff8'], TL = '#7dffd8', RIM = '#8affe0';
// f = 1 は吹き鳴らす瞬間：笛を持ち上げ、穴と笛の先から光と音の輪が出る
export function piper(f = 0) {
  const S = new Scene(), r = rng(33), M = [470, 291], up = f ? 9 * D2R : 0;
  const weave = (X, Y) => ((X + Y * 2) % 5 < 1.4 ? -0.03 : 0.012) + (noise(X * 0.4, Y * 0.06) - 0.5) * 0.08 + (fbm(X * 0.02, Y * 0.02) - 0.5) * 0.14;
  const skin = (x, m, n = 1) => paint(x, m, SK, { gain: n, rim: RIM, rimA: 0.4, tex: (X, Y) => (fbm(X * 0.09, Y * 0.09) - 0.5) * 0.34 });
  // 骨 l の途中 t で、直角に渡る線（輪・布の巻き目）
  const across = (l, t, q = 1, sl = 0, bow = 0.35) => { const c = curve(l, 16), i = Math.max(1, Math.min(c.length - 2, Math.round(t * (c.length - 1)))), [a, b, p] = [c[i - 1], c[i + 1], c[i]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d, w = p[2] * q; return [-1, -0.6, 0, 0.6, 1].map((v) => [p[0] - uy * w * v + ux * w * (bow * (1 - v * v) + sl * v), p[1] + ux * w * v + uy * w * (bow * (1 - v * v) + sl * v)]); };
  const ring = (x, l, t, w, bow = 0.35) => { const q = across(l, t, 1.1, 0, bow); ink(x, q, w * 1.4, css(BZ[0]), 1, 1); ink(x, q, w, css(BZ[2]), 1, 1); ink(x, q.map((p) => [p[0] - 1, p[1] - w * 0.18]), w * 0.34, css(BZ[4]), 0.6, 0.6); };
  const robe = (pts, folds, cols, g, o = {}) => cloth(S, pts, folds.flatMap(([l, w, h], i) => [[l, w, h], [l.map((p, j) => [p[0] + w * (0.8 + j * 0.16), p[1] + j * 7]), w * 0.3, -h * 0.34], [l.slice(1).map((p, j) => [p[0] - w * (0.5 + j * 0.3), p[1] + 6]), w * 0.4, h * 0.4]]), cols, { gain: g, rim: RIM, rimA: 0.2, tex: weave, T: 22, ...o });
  // 裂け目に沿った細い金の縁
  const trim = (l, w = 5) => (x) => { x.save(); x.globalCompositeOperation = 'source-atop'; for (const [m, c] of [[1.9, BZ[0]], [1.2, BZ[2]], [0.4, BZ[4]]]) { x.beginPath(); l.forEach((p) => x.lineTo(p[0], p[1])); x.lineWidth = w * m; x.strokeStyle = css(c); x.stroke(); } x.restore(); };
  const stars = (n, box, sd) => (x) => { const q = rng(sd); x.save(); x.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 4; i++) { const X = lerp(box[0], box[2], q()), Y = lerp(box[1], box[3], q()), m = 70 + q() * 70, g = x.createRadialGradient(X, Y, 0, X, Y, m); g.addColorStop(0, css(i % 2 ? '#1a8a8a' : '#6a3ad8', 0.42)); g.addColorStop(1, css('#1a8a8a', 0)); x.fillStyle = g; x.fillRect(X - m, Y - m, m * 2, m * 2); } for (let i = 0; i < n; i++) { x.beginPath(); x.arc(lerp(box[0], box[2], q()), lerp(box[1], box[3], q()), 0.8 + q() ** 4 * 4, 0, TAU); x.fillStyle = css(q() < 0.7 ? '#e8f4ff' : TL, 0.9); x.fill(); } x.restore(); };

  glow(S.x, 500, 470, 440, '#4a2ab0', 0.36);
  // ---- 笛：口からの向きと長さ。近い方は先が開き、遠い方は先が角のように反り返る
  const pipe = (deg, len, bend) => { const a = deg * D2R + up, d = [Math.cos(a), Math.sin(a)], n = [-d[1], d[0]]; return { a, at: (t) => { const b = bend * Math.sin(Math.min(1, Math.max(0, t)) * Math.PI); return [M[0] + d[0] * len * t + n[0] * b, M[1] + d[1] * len * t + n[1] * b]; } }; };
  const N = pipe(125, 486, 14), F = pipe(163, 312, -8), f1 = F.at(0.42), f2 = F.at(0.8), n1 = N.at(0.34), n2 = N.at(0.64);

  // ---- 後ろへ流れる外套の裏：星空
  robe([[600, 330], [690, 350], [780, 410], [860, 440], [944, 418, 1], [900, 486], [966, 552, 1], [884, 560], [930, 650, 1], [846, 632], [858, 740, 1], [786, 690], [770, 790, 1], [706, 720], [640, 560]], [[[[650, 390], [770, 450], [910, 440]], 16, 26], [[[650, 410], [780, 510], [930, 545]], 17, 28], [[[650, 440], [770, 560], [900, 630]], 17, 28], [[[640, 470], [730, 600], [830, 710]], 16, 26], [[[630, 500], [690, 630], [750, 750]], 15, 24]], IN, 1, { deco: stars(70, [640, 360, 960, 790], 7) });
  // ---- 裾の裏（奥）
  robe([[560, 640], [700, 640], [790, 730], [880, 800], [960, 806, 1], [880, 850], [900, 910, 1], [820, 880], [780, 950, 1], [740, 890], [640, 960, 1], [650, 880], [560, 930, 1], [590, 840], [500, 860, 1], [556, 760]], [[[[640, 680], [740, 770], [900, 820]], 14, 22], [[[630, 700], [710, 800], [840, 890]], 14, 22], [[[610, 700], [660, 810], [740, 920]], 14, 22], [[[590, 700], [620, 800], [620, 920]], 13, 20]], IN, 0.86, { deco: stars(46, [540, 660, 940, 940], 12) });

  // ---- 腕。骨の並び・肌の明るさ・布を巻く範囲
  let armId = 0;
  const arm = (l, g, o = {}) => {
    const c = curve(l, 14), m = tubes([c.map((p) => [p[0], p[1], p[2]])], 6), at = (t, v) => { const i = Math.max(1, Math.min(c.length - 2, Math.round(t * (c.length - 1)))), a = c[i - 1], b = c[i + 1], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [c[i][0] - (b[1] - a[1]) / d * c[i][2] * v, c[i][1] + (b[0] - a[0]) / d * c[i][2] * v, c[i][2]]; }, B = [];
    // 腱と骨の筋
    [[-0.42, 0.6, 0.99, 4.5], [0, 0.6, 0.99, -6], [0.45, 0.6, 0.97, 4], [-0.2, 0.06, 0.5, 5], [0.35, 0.06, 0.48, -6]].forEach(([v, t0, t1, h], j) => { for (let i = 0; i < 24; i++) { const p = at(lerp(t0, t1, i / 24), v), q = at(lerp(t0, t1, (i + 1) / 24), v); B.push([p[0], p[1], q[0], q[1], Math.max(2.6, p[2] * 0.26), h * Math.min(1, p[2] / 13), 9000 + ++armId * 10 + j, Math.min(1, 0.2 + Math.min(i, 23 - i) * 0.3)]); armId--; } }); armId++;
    addBumps(m.H, B); shade(m, { ao: 12, soft: 1.4 });
    S.layer((x) => { skin(x, m, g); for (const [t0, t1] of o.wrap || []) for (let t = t0; t <= t1; t += 0.03) { const q = across(c, t, 1.08, t * 40 % 2 < 1 ? 0.5 : 0.3, 0.3); ink(x, q, 9, css(tone(ST, 0.1)), 1, 1); ink(x, q, 6.6, css(tone(ST, 0.4 + g * 0.12)), 1, 1); ink(x, q.slice(0, 3).map((p) => [p[0], p[1] - 1.4]), 2, css(tone(ST, 0.9), 0.8), 0.6, 0.2); } }, { ol: 3.6 });
  };
  // 奥の腕 2 本：ひじを高く上げ、上から遠い笛を押さえる。袖が幕のように垂れて顔の後ろの闇になる
  const wf1 = [f1[0] + 14, f1[1] - 56, 9.5], wf2 = [f2[0] + 8, f2[1] - 58, 9.5];
  robe([[560, 330], [470, 196], [392, 118], [350, 108], [262, 96], [216, 126, 1], [240, 186], [222, 250, 1], [270, 212], [286, 300, 1], [326, 236], [350, 330, 1], [384, 262], [420, 370, 1], [450, 330], [500, 420]], [[[[470, 230], [360, 150], [250, 130]], 13, 22], [[[480, 260], [370, 190], [270, 200]], 13, 22], [[[490, 290], [400, 230], [320, 250]], 12, 20]], IN, 1.05, { deco: stars(26, [230, 110, 500, 380], 21) });
  arm([[540, 320, 20], [410, 196, 19], [290, 120, 13], [236, 92, 13], [222, 98, 13.5], [214, 124, 14], [212, 180, 14], [wf2[0] - 3, wf2[1] - 40, 9.5], [wf2[0], wf2[1] - 18, 8.6], wf2], 0.8, { wrap: [[0.62, 0.74]] });
  arm([[540, 330, 20], [450, 205, 19], [392, 128, 13], [362, 98, 13], [348, 102, 13.5], [338, 126, 14], [332, 180, 14], [wf1[0] - 3, wf1[1] - 40, 9.5], [wf1[0], wf1[1] - 18, 8.6], wf1], 0.88, { wrap: [[0.62, 0.74]] });

  // ---- 長衣：猫背の胴から、腰で細り、裾は右下へ裂けて流れる
  const q0 = rng(41), torn = []; { const E = [[500, 780], [516, 836], [576, 872], [656, 886], [734, 874], [800, 842], [846, 800]], n = 15, c = curve(E, 10); for (let i = 0; i < n; i++) { const p = c[Math.round((i + 0.5) / n * (c.length - 1))], g = c[Math.round((i + 1) / n * (c.length - 1))], l = 34 + q0() * 104 * (i % 3 === 1 ? 1.15 : 0.6), dr = lerp(0.1, 1.15, i / n); torn.push([p[0] + dr * l + (q0() - 0.5) * 10, p[1] + l * (1 - i / n * 0.35), 1], [g[0] - 5 + dr * 4, g[1] - 8 - q0() * 40, 1]); } }
  robe([[470, 390], [560, 350], [660, 370], [706, 440], [700, 530], [668, 610], [704, 690], [776, 750], [846, 790], ...torn.reverse(), [500, 700], [526, 600], [486, 500]], [[[[500, 440], [540, 600], [518, 740], [506, 880]], 14, 24], [[[540, 440], [566, 600], [556, 760], [552, 930]], 14, 24], [[[580, 440], [594, 600], [604, 760], [630, 940]], 14, 24], [[[620, 440], [622, 600], [660, 760], [714, 910]], 14, 24], [[[660, 450], [646, 600], [706, 740], [796, 860]], 14, 24], [[[690, 450], [660, 600], [728, 710], [846, 800]], 12, 20]], DR, 0.86, { deco: (x) => { x.save(); x.globalCompositeOperation = 'source-atop'; const g = x.createLinearGradient(600, 660, 660, 930); g.addColorStop(0, 'rgba(6,10,40,0)'); g.addColorStop(1, 'rgba(6,14,48,.86)'); x.fillStyle = g; x.fillRect(0, 0, 1000, 1000); x.restore(); stars(90, [470, 740, 900, 980], 17)(x); } });
  // 前に垂れる布：笛の譜
  const stole = [[556, 604, 1], [600, 610, 1], [606, 700], [622, 790, 1], [600, 776, 1], [590, 822, 1], [574, 778, 1], [552, 800, 1], [560, 700]];
  robe(stole, [[[[572, 616], [576, 700], [570, 780]], 8, 12]], ST, 1.02, { T: 10, ol: 3.4, deco: (x) => { trim([[557, 604], [561, 700], [553, 796]], 3.4)(x); trim([[599, 610], [605, 700], [620, 786]], 3.4)(x); for (let i = 0; i < 5; i++) { const Y = 640 + i * 30, X = 581 + i * 1.6; x.strokeStyle = css(i % 2 ? '#2a8a78' : '#1a6a5c'); x.lineWidth = 3.4; x.lineCap = 'round'; x.beginPath(); if (i % 2) { x.arc(X, Y, 7, 0.4, 5.2); x.moveTo(X + 3, Y); x.arc(X, Y, 2.4, 0, TAU); } else { x.moveTo(X - 7, Y + 7); x.lineTo(X, Y - 8); x.lineTo(X + 7, Y + 7); x.moveTo(X, Y - 8); x.lineTo(X, Y + 9); } x.stroke(); } } });

  // ---- 手前の腕 2 本
  const wn1 = [n1[0] + 50, n1[1] + 16, 11], wn2 = [n2[0] + 52, n2[1] + 18, 11];
  arm([[640, 420, 30], [676, 530, 24], [664, 650, 17], [634, 672, 18], [540, 636, 18], [wn2[0] + 60, wn2[1] + 26, 12.5], wn2], 0.94, { wrap: [[0.6, 0.74]] });
  robe([[610, 400], [690, 410], [728, 500], [740, 590], [752, 650], ...rag([752, 660], [622, 690], 7, 86, 51, 0.15), [640, 620], [610, 520]], [[[[660, 440], [700, 560], [724, 690]], 12, 20], [[[650, 460], [676, 590], [690, 740]], 12, 20], [[[640, 480], [652, 600], [640, 730]], 11, 18]], DR, 0.96);
  arm([[600, 410, 30], [622, 490, 23], [606, 570, 16], [580, 582, 17], [520, 536, 17], [wn1[0] + 48, wn1[1] + 26, 12.5], wn1], 1, { wrap: [[0.6, 0.74]] });
  robe([[560, 390], [640, 390], [676, 460], [684, 540], [688, 580], ...rag([688, 590], [560, 612], 7, 70, 23, 0.1), [584, 540], [560, 470]], [[[[610, 430], [644, 510], [656, 610]], 12, 20], [[[596, 440], [616, 530], [614, 660]], 12, 20], [[[584, 450], [592, 540], [566, 640]], 11, 18]], DR, 1.02);

  // ---- 肩掛け：裂けた二枚重ね
  const cp = [[438, 462, 1], [462, 440, 1], [478, 478, 1], [500, 452, 1], [512, 516, 1], [540, 462, 1], [560, 492, 1], [574, 470, 1], [592, 536, 1], [622, 462, 1], [640, 486, 1], [654, 456, 1], [684, 506, 1], [700, 446, 1], [736, 470, 1]];
  robe([[452, 372], [520, 330], [610, 306], [680, 340], [716, 400], ...cp.slice().reverse()], [[[[600, 350], [670, 390], [712, 450]], 13, 22], [[[590, 360], [630, 420], [648, 490]], 13, 22], [[[570, 370], [576, 430], [572, 500]], 13, 22], [[[540, 370], [518, 430], [502, 490]], 12, 20], [[[510, 370], [470, 410], [446, 456]], 11, 18]], DR, 1.06, { deco: trim(curve([[440, 398], [490, 424], [560, 440], [640, 430], [724, 388]], 10), 6) });

  // ---- 頭巾：小さな頭に深くかぶり、先は後ろへ垂れて裂ける
  robe([[437, 220], [452, 184], [486, 156], [526, 140], [566, 142], [618, 176], [658, 226], [676, 300, 1], [648, 272], [650, 322, 1], [622, 288], [606, 312], [592, 352], [544, 382], [478, 384], [440, 366], [428, 300]], [[[[496, 170], [560, 172], [634, 240]], 9, 16], [[[506, 192], [560, 206], [614, 266]], 9, 16], [[[518, 212], [552, 256], [566, 330]], 9, 16], [[[512, 226], [530, 296], [528, 366]], 9, 15], [[[484, 364], [528, 368], [578, 340]], 8, 13]], DR, 1.08, { T: 20 });
  // 頭巾の口：奥は闇
  const oc = [470, 270], O = (k, n = 30) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, X = Math.cos(a) * 36 * k, Y = Math.sin(a) * 74 * k, t = -0.13; return [oc[0] + X * Math.cos(t) - Y * Math.sin(t), oc[1] + X * Math.sin(t) + Y * Math.cos(t)]; });
  S.layer((x) => { path(x, O(1)); const g = x.createRadialGradient(oc[0] - 4, oc[1] - 8, 2, oc[0], oc[1], 68); g.addColorStop(0, '#1c1446'); g.addColorStop(0.5, '#0a0620'); g.addColorStop(1, '#020108'); x.fillStyle = g; x.fill(); }, { ol: 2, sh: 0 });
  // 目：細くつり上がった二つの光
  S.layer((x) => { for (const l of [[[441, 250, 1], [450, 252], [461, 262, 1], [450, 262]], [[470, 263, 1], [481, 252], [500, 245, 1], [487, 262]]]) { path(x, l); x.fillStyle = f ? '#ffffff' : '#c8fff0'; x.fill(); } }, { ol: 2, sh: 0, line: '#0e7a68' });
  glow(S.x, 451, 256, 36 + f * 6, TL, 0.75); glow(S.x, 485, 255, 44 + f * 6, TL, 0.85);
  // 口の帯：革に鋲を打ち、二本の笛を通す
  { const U = [[434, 283], [448, 280], [466, 277], [486, 278], [508, 272]], D = [[510, 300], [488, 310], [468, 314], [450, 311], [437, 303]], e = (l) => l.map((p, i) => (i % 4 ? p : [...p, 1])), m = shade(solid(maskOf((x) => { path(x, [...e(U), ...e(D)]); x.fill(); }), 12), { ao: 8, soft: 1.4 });
    S.layer((x) => { paint(x, m, LE, { gain: 1.05, rim: RIM, rimA: 0.3 }); for (const [X, Y] of [[443, 294], [494, 293], [503, 288]]) { x.beginPath(); x.arc(X, Y, 3.2, 0, TAU); x.fillStyle = css(BZ[3]); x.fill(); } }, { ol: 2.2, sh: 0.6, shB: 4 }); }
  // 口のふち：折り返した布
  { const o = O(1.03, 26), m = shade(tubes([[...o, o[0], o[1]].map((p, i) => [p[0], p[1], 8.5 + 3 * Math.cos((i / 26) * TAU)])]), { ao: 7, soft: 1.4 }), l = O(1.17, 26); S.layer((x) => { paint(x, m, DR, { gain: 1.16, rim: RIM, tex: weave }); for (const [w, c] of [[4.6, BZ[1]], [2.4, BZ[3]]]) { x.beginPath(); [...l, l[0]].forEach((p, i) => { const q = o[i % 26]; x.lineTo(lerp(q[0], p[0], 0.45), lerp(q[1], p[1], 0.45)); }); x.lineWidth = w; x.strokeStyle = css(c); x.stroke(); } }, { ol: 2.6, sh: 0.5, shB: 5 }); }

  // ---- 笛を描く。w 太さ・holes 穴の位置・hook は先が反り返る形
  const bells = [], flute = (P, w, holes, hook) => () => {
    const body = []; for (let i = 0; i <= 12; i++) { const t = i / 12, p = P.at(t); body.push([p[0], p[1], w * (0.7 + 0.36 * t)]); }
    if (hook) { const e = P.at(1); let q = P.a, X = e[0], Y = e[1]; for (let i = 1; i <= 7; i++) { q += 0.23; X += Math.cos(q) * 17; Y += Math.sin(q) * 17; body.push([X, Y, w * (1.06 + i ** 1.6 * 0.055)]); } } else body.push([...P.at(1.05), w * 1.4], [...P.at(1.1), w * 2.1], [...P.at(1.125), w * 2.5]);
    const m = shade(tubes([body], 5), { ao: 8, soft: 1.3 }), e = body[body.length - 1], v = body[body.length - 3], ea = Math.atan2(e[1] - v[1], e[0] - v[0]), c = curve(body, 10), n = c.length - 1, tt = (t) => t * 12 / (body.length - 1);
    S.layer((x) => { paint(x, m, BN, { gain: 1.04, rim: RIM, tex: (X, Y) => (noise(X * 0.09, Y * 0.09) - 0.5) * 0.24 + (noise(X * 0.5, Y * 0.5) - 0.5) * 0.1 });
      for (const t of [0.1, 0.52, 0.93]) { ring(x, body, tt(t), 8, 0.3); ring(x, body, tt(t) + 0.024, 5, 0.3); }
      for (const [t, l] of [[0.2, 40], [0.45, 50], [0.7, 44], [0.84, 30]]) { const i = Math.round(t * n), g = c.slice(i, i + Math.round(l / 5)).map((p, k) => [p[0] + Math.sin(k * 1.3 + t * 9) * 2 + 2, p[1] + Math.cos(k + t) * 2]); if (g.length > 2) ink(x, g, 1.8, 'rgba(60,34,20,.75)', 0.5, 0.1); }
      for (const t of holes) { const p = P.at(t); x.beginPath(); x.ellipse(p[0] - 1, p[1] - 1, w * 0.56, w * 0.42, P.a, 0, TAU); x.fillStyle = '#04241e'; x.fill(); x.beginPath(); x.ellipse(p[0] - 1, p[1] - 1, w * 0.4, w * 0.27, P.a, 0, TAU); x.fillStyle = f ? '#ffffff' : '#9affe4'; x.fill(); }
      const E = (k, a, b, col, lw) => { x.beginPath(); x.ellipse(e[0] + Math.cos(ea) * e[2] * k, e[1] + Math.sin(ea) * e[2] * k, e[2] * a, e[2] * b, ea, 0, TAU); if (lw) { x.lineWidth = lw; x.strokeStyle = col; x.stroke(); } else { x.fillStyle = col; x.fill(); } };
      E(0.66, 0.36, 0.86, '#04141a'); E(0.66, 0.36, 0.86, css(BZ[3]), 3); E(0.7, 0.22, 0.6, f ? '#eafff8' : '#4adcb8');
    }, { ol: 3.4 });
    for (const t of holes) glow(S.x, ...P.at(t), 20 + f * 16, TL, 0.55 + f * 0.3);
    bells.push([e[0] + Math.cos(ea) * e[2], e[1] + Math.sin(ea) * e[2]]);
    // 音の輪：笛の先から広がる弧
    S.layer((x) => { for (const [k, w0] of f ? [[24, 7], [44, 5.5], [64, 4]] : []) ink(x, Array.from({ length: 9 }, (_, i) => { const a = ea - 0.75 + i / 8 * 1.5; return [e[0] + Math.cos(a) * (k + e[2] * 0.6), e[1] + Math.sin(a) * (k + e[2] * 0.6)]; }), w0, f ? '#d8fff2' : '#8affe0', 0.1, 0.1); }, { ol: 2, sh: 0, line: '#0a5a50' });
  };
  // 手首の継ぎ目は、布と金の腕輪を巻いて隠す
  const band = (w, c, g) => { const d = Math.hypot(c[0] - w[0], c[1] - w[1]), u = [(c[0] - w[0]) / d, (c[1] - w[1]) / d], l = [-34, 0, 34].map((v) => [w[0] + u[0] * v, w[1] + u[1] * v, w[2] * 1.12]); S.layer((x) => { for (const t of [0.24, 0.35, 0.65, 0.76]) { const q = across(l, t, 1.12, 0.2, 0.3); ink(x, q, 11, css(tone(ST, 0.12)), 1, 1); ink(x, q, 8.4, css(tone(ST, 0.4 * g)), 1, 1); ink(x, q.slice(0, 3), 2.4, css(tone(ST, 0.86 * g), 0.85), 0.6, 0.2); } ring(x, l, 0.5, 9, 0.3); }, { ol: 2.8, sh: 0.5, shB: 4 }); };
  const hold = (p, a, w, u, g, shaft) => { grip(S, p, a, u, w, (x, m, n) => skin(x, m, n * g), shaft, { thin: 0.72, ol: 2.8, claw: NL }); band(w, p, g); };
  hold(f1, F.a, wf1, 38, 0.92, () => hold(f2, F.a, wf2, 38, 0.92, flute(F, 11, [0.18, 0.27, 0.62, 0.7], true)));
  hold(n1, N.a, wn1, 42, 1.04, () => hold(n2, N.a, wn2, 42, 1.04, flute(N, 13, [0.17, 0.23, 0.44, 0.75, 0.82], false)));
  // 2 コマとも同じ倍率で少し縮め、音の輪と光が端で切れないようにする
  { const t = canvas(), y = t.getContext('2d'), k = 0.93; y.imageSmoothingQuality = 'high'; y.setTransform(k, 0, 0, k, 500 - 482 * k, 500 - 520 * k); y.drawImage(S.c, 0, 0); y.setTransform(1, 0, 0, 1, 0, 0); S.c = t; S.x = y; for (const [X, Y] of bells) glow(y, 500 + (X - 482) * k, 500 + (Y - 520) * k, 78 + f * 34, TL, 0.6 + f * 0.35); }
  return S.finish({ edge: '#a8ffe8', edgeA: 0.7, fit: false, glow: [[500, 480, 480, '#3a2090', 0.34]] });
}
