// 宝石の光線追跡（WebGL2）
// カットを平面の集合（凸多面体）で作り、屈折・内部反射（全反射）・フレネル・
// 波長ごとの屈折率（分散）・色の吸収を計算する。不透明な石はカボション・カット面・
// 丸く磨いた石の描き方を持つ。
// ホーム・ジュエル選択・コレクションのカード・オークションの宝石はその場で描き（mountLiveGem）、ほかのアイコンは
// 同じ計算で書き出した画像（img/gems/*.webp。tools/bake.js）を使う

import { mughalMap, MAP_W, MAP_H } from './mughal-art.js';
import { imgUrl, near30 } from './util.js';
import { diagNote } from './diag.js';
import { save, persist } from './save.js';

// 描けなかった理由を動作の記録に残す（同じ理由は 1 分に 1 回まで）
const glSeen = new Map();
// 記録に添える様子：開き方（navigate 新しく開いた ／ reload）、表か裏か・切り替わってからの秒数、
// 描いていた宝石と大きさ（W×H・1 画素の点の数 ss・解像度の倍率 scale）、直前のフレームの間隔 dt
const NAV = (() => { try { const e = performance.getEntriesByType('navigation')[0]; return e ? e.type : '?'; } catch (_) { return '?'; } })();
let visAt = performance.now();
document.addEventListener('visibilitychange', () => { visAt = performance.now(); });
let drew = null;
const ctxInfo = () => {
  const d = drew ? ` id=${drew.id} W=${drew.W}x${drew.H} ss=${drew.ss} scale=${drew.scale} dt=${drew.dt}` : '';
  return `nav=${NAV} vis=${document.visibilityState}/${Math.round((performance.now() - visAt) / 1000)}s${d}`;
};
function glNote(what, msg = '') {
  const key = what + msg;
  const now = Date.now();
  if (now - (glSeen.get(key) || 0) < 60000) return;
  glSeen.set(key, now);
  try { diagNote({ kind: 'gl', what, msg: String(msg).slice(0, 300) }); } catch (_) { /* 記録できなくても続ける */ }
}
// シェーダーが通らない端末（何度作っても同じなので、その場で描くのをやめる）。石の描き方ごとのものは badParts に番号を残す
let shaderBad = false;
const badParts = new Set();

// 見た目の数値。mode：trace（透明）・cab（カボション）・facet（石炭のかたまり）・jet（黒玉のカット）・tumble（御影石。kind 0 が丸石、1 がカット）・milk（乳白の、平らな面で囲まれた石）
// t：長さ 1 進んだときに残る光の割合（RGB）、d：濃さ、pleo：横向きに進むときの色（多色性）、bi：バイカラーのもう一方の色、shift：変色する石の [切り替わりの途中, 電球の光] の色（t・pleo は昼の光）
// kind：シェーダーの石の番号、ri：屈折率（不透明な石）
// env：その石だけの照明（ENVS の名前）。exp・fire：その石だけの明るさ・ファイア（省くと 1.2・1.6）、spin0：置く向き（度。旧アイコンの向きに合わせる）、fill：照明のあいだの暗い空の明るさの倍率（中が黒く沈む石の地の色を見せる）、sheen：表の面の映り込みの強さ（省くと 1。大きな平らな面が白く光りすぎないように）
const T = (cut, ior, disp, t, d, ex) => ({ mode: 'trace', cut, ior, disp, t, d, ...ex });
const C = (cut, kind, ri) => ({ mode: 'cab', cut, kind, ri });
// 名前の終わりが _raw のものは、カットした姿と原石の姿を切り替えられる宝石の、原石の方（isRaw）
export const GEM_LOOK = {
  diamond: T('brilliant', 2.42, 0.044, [0.98, 0.985, 1.0], 1, { exp: 0.6, fire: 0.7, env: 'diamond' }),
  topaz: T('brilliantDeep', 1.62, 0.014, [1.0, 0.66, 0.16], 1.0, { pleo: [0.98, 0.3, 0.14] }),
  ruby: T('oval', 1.77, 0.018, [0.95, 0.07, 0.2], 1.2),
  sapphire: T('oval', 1.77, 0.018, [0.12, 0.25, 0.95], 1.2),
  amethyst: T('oval', 1.544, 0.013, [0.45, 0.2, 0.9], 1.3),
  garnet: T('cushion', 1.76, 0.027, [0.58, 0.02, 0.06], 1.35),
  alexandrite: T('cushion', 1.75, 0.015, [0.08, 0.85, 0.4], 1.25, { pleo: [0.85, 0.2, 0.5], env: 'alex', shift: [{ t: [0.2, 0.33, 0.44], pleo: [0.6, 0.17, 0.42] }, { t: [0.56, 0.08, 0.3], pleo: [0.5, 0.1, 0.26] }] }),
  redberyl: T('cushion', 1.57, 0.014, [0.95, 0.12, 0.24], 1.05),
  emerald: T('step', 1.58, 0.014, [0.1, 0.8, 0.38], 1.1),
  aquamarine: T('step', 1.58, 0.014, [0.55, 0.86, 0.99], 1.35, { exp: 0.5, fire: 1 }),
  citrine: T('stepDeep', 1.55, 0.013, [1.0, 0.62, 0.1], 0.9),
  peridot: T('step', 1.67, 0.02, [0.6, 0.92, 0.12], 1.0),
  iolite: T('pear', 1.54, 0.017, [0.26, 0.24, 0.93], 1.8, { pleo: [0.56, 0.52, 0.76], spin0: 180 }),
  kyanite: T('baguette', 1.72, 0.02, [0.12, 0.32, 0.95], 1.1),
  tourmaline: T('baguette', 1.63, 0.017, [1.0, 0.36, 0.58], 1.35, { bi: [0.3, 0.87, 0.5], exp: 0.78, fill: 3 }),
  titanite: T('trillion', 1.95, 0.051, [0.86, 0.88, 0.32], 0.8, { spin0: 180, fire: 6, env: 'titan' }),
  milkyquartz: { mode: 'milk', cut: 'asscher', kind: 1, ri: 1.544, env: 'diamond' },
  milkyquartz_raw: { mode: 'milk', cut: 'point', kind: 0, ri: 1.544, spin0: -18, tilt0: 8 },
  opal: C('cabOval', 0, 1.45),
  moonstone: C('cabOval', 1, 1.52),
  labradorite: C('cabOval', 2, 1.56),
  turquoise: C('cabOval', 3, 1.61),
  amber: C('cabOval', 4, 1.54),
  rhodochrosite: C('cab', 5, 1.6),
  jasper: C('cabOval', 6, 1.54),
  coral: C('cab', 7, 1.49),
  nephrite: C('cab', 8, 1.61),
  prase: C('cab', 9, 1.54),
  angelite: C('cab', 10, 1.57),
  pectolite: C('cabOval', 11, 1.6),
  malachite: C('sphere', 12, 1.75),
  // 伝説の宝石（legends-data.js。id は lg_ ＋名石の id）：本物のカットの寸法、スターは中の針の結晶の光（kind 14・15）、
  // ムガル・エメラルドは彫りのある板（slab。彫りは mughal-art.js）。abc はカボションの楕円体の半径（高さが 0.79 以上なら裏も丸い）
  lg_starindia: { ...C('cabOval', 15, 1.77), abc: [1.0, 0.84, 0.8] },
  lg_delong: { ...C('cabOval', 14, 1.77), abc: [1.0, 0.82, 0.6] },
  lg_kohinoor: T('lgKoh', 2.42, 0.044, [0.98, 0.985, 1.0], 1, { exp: 0.74, fire: 0.7, env: 'diamond', fill: 5 }),
  lg_regent: T('lgRegent', 2.42, 0.044, [0.955, 0.975, 1.0], 1, { exp: 0.6, fire: 0.7, env: 'diamond' }),
  lg_hope: T('lgHope', 2.42, 0.044, [0.26, 0.42, 0.74], 1.25, { exp: 0.85, fire: 0.5, env: 'diamond' }),
  lg_cullinan: T('lgCullinan', 2.42, 0.044, [0.99, 0.992, 1.0], 1, { exp: 0.6, fire: 0.7, env: 'diamond', spin0: 180 }),
  lg_mughal: { mode: 'slab', ri: 1.58, tilt0: 10, exp: 0.86 },
  lg_sunrise: T('lgSunrise', 1.77, 0.018, [0.96, 0.04, 0.12], 1.3, { fill: 4 }),
  lg_pinkstar: T('lgPink', 2.42, 0.044, [1.0, 0.5, 0.69], 0.95, { exp: 0.66, fire: 0.6, env: 'diamond', fill: 4 }),
  // 賢者の石：正八面体を立てて置く（tilt0：手前へ傾ける角度。stand：揺れるとき、立ったまま縦の軸まわりに向きを変える。face：もとの向き［横・縦の度］。真正面だと証明写真のように見える）
  // 屈折率を低め・分散を強めにして、正面から見ても中の面が見え、縁に虹色が出るようにする（ユーザーが試作で選んだ見た目）
  philos: T('octa', 1.55, 0.05, [0.96, 0.1, 0.15], 1.0075, { exp: 0.715, fire: 2.4, env: 'philos', sheen: 0.25, tilt0: 0, stand: true, face: [-16, 10] }),
  obsidian: C('cabOval', 16, 1.49),
  coal: { mode: 'jet', cut: 'checker', kind: 0, ri: 1.66, spin0: 90, tilt0: 14 },
  coal_raw: { mode: 'facet', cut: 'lump', kind: 0, ri: 1.9 },
  granite: { mode: 'tumble', cut: 'tablet', kind: 1, ri: 1.55, spin0: 90, tilt0: 14 },
  granite_raw: { mode: 'tumble', cut: 'tumble', kind: 0, ri: 1.55 },
};
// その場で描いて揺らすときの賢者の石（正面から始める。liveId）
GEM_LOOK.philos_front = { ...GEM_LOOK.philos, face: null };
// 画面の端から端までの広さ（宝石の半径が 1）。アイコンと、その場で描く宝石で同じにする
const SPAN = 1.36;
const GLINT = 0.6;
// 透明な石の光線を出す波長の数（多いほどファイアの色がなめらかにつながる）
const NW = 6;
// 透明な石を見る近さ（目までの距離の逆数。宝石の半径が 1）
const PERSP = 0.12;

// 書き出した画像の場所（起動のあとは読み込み済みの blob の URL。util.js の imgUrl）
export const gemImage = (id) => imgUrl(`img/gems/${faceId(id)}.webp`);

// カットした姿と原石の姿がある宝石（GEM_LOOK に「id_raw」がある）。ふだんはカットの方を出し、原石にしたものは save.settings.raw に入れる
export const hasRaw = (id) => !!GEM_LOOK[`${id}_raw`];
export const isRaw = (id) => hasRaw(id) && !!save.settings.raw[id];
const faceId = (id) => (isRaw(id) ? `${id}_raw` : id);
export const gemLook = (id) => GEM_LOOK[faceId(id)];
// 揺らす宝石の id：正面から始めるもの（GEM_LOOK に「id_front」がある）はそれを返す。その場で描かない端末では、画像のまま見せるので元の id
export const liveId = (id) => (GEM_LOOK[`${id}_front`] && liveGemOk(id) && !document.documentElement.classList.contains('lite') ? `${id}_front` : id);
export function setRaw(id, on) {
  if (!hasRaw(id) || isRaw(id) === on) return;
  const was = gemImage(id);
  if (on) save.settings.raw[id] = true;
  else delete save.settings.raw[id];
  persist();
  // 下に開いている画面のアイコンも入れ替える
  const now = gemImage(id);
  for (const im of document.querySelectorAll('img')) if (im.getAttribute('src') === was) im.src = now;
}

// ---------------------------------------------------------------- カットの形（平面の集合）
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const OUT = {
  round: () => (t) => ({ x: Math.cos(t), y: Math.sin(t), mx: Math.cos(t), my: Math.sin(t) }),
  cushion: (a, b, p) => (t) => {
    const c = Math.cos(t), s = Math.sin(t);
    const x = a * Math.sign(c) * Math.pow(Math.abs(c), 2 / p), y = b * Math.sign(s) * Math.pow(Math.abs(s), 2 / p);
    let mx = Math.sign(x) * Math.pow(Math.abs(x / a), p - 1) / a, my = Math.sign(y) * Math.pow(Math.abs(y / b), p - 1) / b;
    const l = Math.hypot(mx, my) || 1; return { x, y, mx: mx / l, my: my / l };
  },
  // 半円の頭（半径 w）と、なめらかにつながって先（真下へ L）で合う 2 本の弧。oy は縦のずれ
  drop: (w, L, oy) => {
    const R = (L * L + w * w) / (2 * w);
    return numeric((t) => {
      const c = Math.cos(t), s = Math.sin(t);
      let r = w;
      if (s < 0) { const m = (w - R) * Math.sign(c || 1), b = c * m; r = b + Math.sqrt(b * b - m * m + R * R); }
      return [r * c, r * s + oy];
    });
  },
  // ふくらんだ三角形（角は真下と左右の上）。3 辺への近さを p 乗で足す（p が大きいほど角が鋭い）。d は中心から辺まで
  trillion: (d, p, oy) => numeric((t) => {
    let q = 0;
    for (let i = 0; i < 3; i++) q += Math.pow(Math.max(0, Math.cos(t - Math.PI / 2 - (i * TAU) / 3)), p);
    const r = d / Math.pow(q, 1 / p);
    return [r * Math.cos(t), r * Math.sin(t) + oy];
  }),
};
// 数値微分で法線を求める輪郭。角度は 0〜2π に収めてから渡す（しずく形は負の角度で計算できないため）
function numeric(f0) {
  const f = (t) => f0(((t % TAU) + TAU) % TAU);
  return (t) => {
    const [x, y] = f(t), e = 1e-4, [x1, y1] = f(t + e), [x0, y0] = f(t - e);
    let mx = y1 - y0, my = -(x1 - x0); const l = Math.hypot(mx, my) || 1; mx /= l; my /= l;
    if (mx * x + my * y < 0) { mx = -mx; my = -my; }
    return { x, y, mx, my };
  };
}
const plane = (nx, ny, nz, px, py, pz) => { const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l; return [nx, ny, nz, nx * px + ny * py + nz * pz]; };
// 3 点を通る平面（石の外を向ける）
const through = (a, b, c) => {
  const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
  const p = plane(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0], ...a);
  return p[3] < 0 ? p.map((v) => -v) : p;
};
// ブリリアント系のカット（面の角どうしが 1 点で合う、本物の割り方）。at は輪郭、mains はメインの面の向き（度）。
// メインの面は縁の点とテーブルの角（底は先の点）を通る平面にし、その交わりにスターと上下の細い面の角を合わせる。
//   ta テーブルの広さ（数を並べるとメインの番号ごとに順に使う）、ch・pd 上と底の深さ、low 底の細い面の長さ、cu 底の先の平らな所の広さ、
//   star 底の先のまわりにもスターを付ける、halves となりのメインとの継ぎ目（度。省くと真ん中）、oy 中心の縦のずれ
//   top 表を段（ステップ）にするとき：外から順に [広さ, 高さ, 面の数]、bottom 裏の面をほかで組んで渡すとき（stepBack）
// 底の深さは屈折率に合わせる（浅いと光が底から抜けて、真ん中が暗くなる）
function meetCut(at, o) {
  const N = o.mains.length, g = 0.05, oy = o.oy || 0, cu = o.cu || 0, zc = -g - o.pd;
  // 2 枚の平面が高さ z で交わる点
  const cross = (p, q, z) => { const D = p[0] * q[1] - p[1] * q[0], a = p[3] - p[2] * z, b = q[3] - q[2] * z; return [(a * q[1] - b * p[1]) / D, (p[0] * b - q[0] * a) / D, z]; };
  // 輪郭の点を中心へ r 倍に縮めて高さ z に置いた点と、その点を通って縁に沿う点
  const inner = (q, r, z) => [q.x * r, oy + (q.y - oy) * r, z], along = (q, a) => [a[0] - q.my, a[1] + q.mx, a[2]];
  const next = (a, k) => (k + 1 < N ? a[k + 1] : a[0] + 360);
  const half = o.mains.map((v, k) => (o.halves ? o.halves[k] : (v + next(o.mains, k)) / 2));
  const P = [[0, 0, 1, o.ch]];
  if (cu) P.push([0, 0, -1, -zc]);
  // 縁は細かく分けてなめらかに
  o.mains.forEach((v, k) => { for (const a of [v, (v + half[k]) / 2, half[k], (half[k] + next(o.mains, k)) / 2]) { const e = at(a * D2R); P.push(plane(e.mx, e.my, 0, e.x, e.y, 0)); } });
  // z0 が縁、z1 が平らな面（広さ r）の高さ。len は細い面の角の位置（縁から平らな面までの割合）
  const side = (r, z0, z1, len, star) => {
    const M = o.mains.map((v, k) => {
      const q = at(v * D2R), h = at(half[k] * D2R), a = [q.x, q.y, z0], T = inner(q, [].concat(r)[k % [].concat(r).length], z1);
      return { a, h: [h.x, h.y, z0], T, p: through(a, along(q, a), T) };
    });
    M.forEach((a, k) => {
      const b = M[(k + 1) % N], S = cross(a.p, b.p, z0 + (z1 - z0) * len);
      P.push(a.p, through(a.a, a.h, S), through(b.a, a.h, S));
      if (star) P.push(through(a.T, b.T, S));
    });
  };
  const steps = (rows) => {
    let r0 = 1, z = 0;
    for (const [r, z1, n] of rows) {
      for (let k = 0; k < n; k++) { const q = at((k / n) * TAU), a = inner(q, r0, z); P.push(through(a, along(q, a), inner(q, r, z1))); }
      r0 = r;
      z = z1;
    }
  };
  if (o.top) steps(o.top); else side(o.ta, 0, o.ch, 0.5, true);
  if (o.bottom) P.push(...o.bottom); else side(cu, -g, zc, o.low || 0.75, o.star);
  return P;
}
// 丸い輪郭の石の裏を、8 方向の段で組む（サンライズ・ルビー）。rows：外から、段の内側の境目までの [長さ, 幅, 角, 高さ]。最後の境目が、底の小さな平らな面になる。
// どの面も上下の境目の線を通るので、角が 1 点で合う。縁の段だけは、となりの面との間に三角の面を入れて丸い縁に沿わせる
function stepBack(at, rows) {
  const T = [0, 22, 38, 59, 90, 121, 142, 158, 180, 202, 218, 239, 270, 301, 322, 338].map((a) => at(a * D2R)), M = T.filter((_, i) => i % 2 === 0), P = [];
  let H = M.map((q) => q.x * q.mx + q.y * q.my), z = -0.05;
  rows.forEach(([len, wid, cor, z1], j) => {
    const h = [len, cor, wid, cor, len, cor, wid, cor];
    M.forEach((q, k) => P.push(plane(q.mx * (z - z1), q.my * (z - z1), h[k] - H[k], q.mx * H[k], q.my * H[k], z)));
    if (!j) M.forEach((q, k) => {
      const n = (k + 1) % 8, r = M[n], D = q.mx * r.my - q.my * r.mx, e = T[2 * k + 1];
      P.push(through([e.x, e.y, z], [e.x - e.my, e.y + e.mx, z], [(h[k] * r.my - h[n] * q.my) / D, (h[n] * q.mx - h[k] * r.mx) / D, z1]));
    });
    H = h; z = z1;
  });
  P.push([0, 0, -1, -z]);
  return P;
}
// 円を 8 等分したメインの向きと、ラウンド（pav は底の角度）
const EIGHT = [0, 45, 90, 135, 180, 225, 270, 315];
const round = (pav) => meetCut(OUT.round(), { mains: EIGHT, ta: 0.56, ch: 0.44 * Math.tan(34.5 * D2R), pd: Math.tan(pav * D2R), low: 0.77 });
// 段のカット（エメラルドカットとバゲット）。a・b 長さと幅の半分、corner 角を落とす深さ、crownT 表の段の角度、
// pavT・pavIn 裏の段の角度と、段の始まり（縁から。幅の半分を 1 とした割合）。
// 本物の図面と同じに、角の面は 3 段目の終わり（meet）でちょうど 1 点に消し、底は長い辺と短い辺の 4 枚だけにする（途中で消すと、底に切れ端の面が残る）。
// 底の角度は、光が跳ね返る角度（sin が 1 ÷ 屈折率 になる角度）より立てる。浅いと光が底から抜けて、揺れたときに真ん中が真っ暗になる
function stepCut(o) {
  const { a, b, corner: c } = o, g = 0.025, meet = c > 0 ? c / (Math.SQRT2 - 1) / b : 0.66;
  const edges = [[1, 0, a], [-1, 0, a], [0, 1, b], [0, -1, b]];
  if (c > 0) { const s = Math.SQRT1_2, h = (a + b - c * Math.SQRT2) * s; edges.push([s, s, h], [-s, s, h], [s, -s, h], [-s, -s, h]); }
  const cT = o.crownT || [52, 40, 28], cIn = [0, 0.1, 0.2, 0.3], pT = o.pavT || [54, 49, 44, 40], pIn = o.pavIn || [0, 0.36 * meet, 0.69 * meet, meet];
  const zs = [0]; let z = 0;
  for (let j = 0; j < cT.length; j++) { z += (cIn[j + 1] - cIn[j]) * b * Math.tan(cT[j] * D2R); zs.push(z); }
  const P = [[0, 0, 1, zs[cT.length]]];
  for (const [mx, my, h] of edges) {
    for (let j = 0; j < cT.length; j++) { const th = cT[j] * D2R, s = h - cIn[j] * b; P.push(plane(Math.sin(th) * mx, Math.sin(th) * my, Math.cos(th), s * mx, s * my, zs[j])); }
    let zp = -g;
    for (let j = 0; j < pT.length; j++) {
      // 角の面がなくなった段（同じ点を通るだけの平面を足すと、計算の誤差で髪の毛ほどの面が出る）
      if (mx && my && pIn[j] >= meet) break;
      const be = pT[j] * D2R, s = h - pIn[j] * b;
      P.push(plane(Math.sin(be) * mx, Math.sin(be) * my, -Math.cos(be), s * mx, s * my, zp));
      if (j + 1 < pIn.length) zp -= (pIn[j + 1] - pIn[j]) * b * Math.tan(be);
    }
    P.push([mx, my, 0, h]);
  }
  return P;
}
// 水晶のポイント：六角の柱と、大きい面と小さい面が 1 つおきに並ぶ先（先の面の傾きは本物の水晶の角度）。軸は y
function point() {
  const P = [], ya = 1.06, cy = 0.618, cr = 0.786;
  for (let k = 0; k < 6; k++) {
    const th = Math.PI / 2 + Math.PI / 6 + (k * Math.PI) / 3, c = Math.cos(th), s = Math.sin(th);
    P.push([c, 0, s, 0.5 * (1 + 0.09 * Math.sin(k * 2.3 + 0.4))]);
    P.push([c * cr, cy, s * cr, cy * (ya + [0, 0.12, 0.02, 0.17, -0.01, 0.09][k])]);
  }
  P.push(plane(0.2, -1, 0.14, 0, -0.9, 0));
  return P;
}
// 割れた塊：楕円体のまわりに、向きと深さを少しずつ乱した面を並べる
function lump() {
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const P = [], ax = [1, 0.84, 0.66], N = 22;
  for (let i = 0; i < N; i++) {
    const z = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - z * z), ph = i * 2.399963 + rnd() * 0.6;
    let n = [r * Math.cos(ph) + (rnd() - 0.5) * 0.5, r * Math.sin(ph) + (rnd() - 0.5) * 0.5, z + (rnd() - 0.5) * 0.5];
    const l = Math.hypot(...n); n = n.map((v) => v / l);
    P.push([...n, Math.hypot(ax[0] * n[0], ax[1] * n[1], ax[2] * n[2]) * (0.8 + 0.2 * rnd())]);
  }
  return P;
}
// 正八面体：頂点が真上・真下・左右・手前・奥を向く（賢者の石）
function octa() {
  const k = 1 / Math.sqrt(3), P = [];
  for (const x of [k, -k]) for (const y of [k, -k]) for (const z of [k, -k]) P.push([x, y, z, k]);
  return P;
}
// 裏が平らなドームの面を、ひし形の格子に割る（チェッカーカット）。at：輪郭、k：縦横の比、H：ドームの高さ、s：格子の間隔（輪郭の半径が 1）
function checkerCut(at, k, H, s) {
  const A = at(0).x, B = A * k, P = [[0, 0, -1, 0.1]], c = Math.SQRT1_2;
  for (let i = -6; i <= 6; i++) {
    for (let j = -6; j <= 6; j++) {
      const x = (i - j) * s * c, y = (i + j) * s * c, r = x * x + y * y;
      // 放物面に接する平面なので、上から見るとそろった格子になる
      if (r <= 1.12) P.push(plane((2 * H * x) / A, (2 * H * y) / B, 1, x * A, y * B, H * (1 - r) + 0.1));
    }
  }
  const n = 112 - P.length;
  for (let q = 0; q < n; q++) { const e = at((q / n) * TAU); P.push(plane(e.mx, e.my, 0, e.x, e.y, 0)); }
  return P;
}
// 裏が平らで、縁を斜めに落とした長方形の板。c：角を落とす大きさ、rows：外側から [面の傾き, 幅]
function bevelCut(a, b, c, rows) {
  const s = Math.SQRT1_2, edges = [[1, 0, a], [-1, 0, a], [0, 1, b], [0, -1, b], ...[[s, s], [-s, s], [s, -s], [-s, -s]].map(([x, y]) => [x, y, (a + b - c * Math.SQRT2) * s])];
  const P = [[0, 0, -1, 0.12]];
  let z = 0.06, d = 0;
  for (const [th, w] of rows) {
    const t = th * D2R;
    for (const [mx, my, h] of edges) P.push(plane(Math.sin(t) * mx, Math.sin(t) * my, Math.cos(t), (h - d) * mx, (h - d) * my, z));
    d += w; z += w * Math.tan(t);
  }
  P.push([0, 0, 1, z], ...edges.map(([mx, my, h]) => [mx, my, 0, h]));
  return P;
}
export const CUTS = {
  point, lump, octa,
  // ミルキークオーツの形。乳白色で、底から抜ける光は見えないので、選んだ見た目のまま
  asscher: () => stepCut({ a: 0.9, b: 0.88, corner: 0.3, pavT: [58, 50, 42, 36], pavIn: [0, 0.16, 0.32, 0.5] }),
  checker: () => checkerCut(OUT.cushion(1, 0.78, 2), 0.78, 0.62, 0.3),
  tablet: () => bevelCut(0.98, 0.76, 0.27, [[56, 0.2], [30, 0.17]]),
  brilliant: () => round(41.4), brilliantDeep: () => round(43.8),
  oval: () => meetCut(OUT.cushion(1, 0.75, 2.15), { mains: EIGHT, ta: 0.56, ch: 0.27, pd: 0.84, low: 0.78 }),
  cushion: () => meetCut(OUT.cushion(0.95, 0.86, 2.7), { mains: EIGHT, ta: 0.56, ch: 0.28, pd: 0.91, low: 0.77 }),
  pear: () => meetCut(OUT.drop(0.64, 1.18, 0.24), { oy: 0.24, mains: [-90, -40, 0, 45, 90, 135, 180, 220], halves: [-74, -19, 22.5, 67.5, 112.5, 157.5, 199, 254], ta: 0.56, ch: 0.17, pd: 0.7 }),
  trillion: () => meetCut(OUT.trillion(0.6, 3.6, 0.12), { oy: 0.12, mains: [-90, -30, 30, 90, 150, 210], halves: [-83, 23, 37, 143, 157, 263], ta: [0.6, 0.68], ch: 0.22, pd: 0.62, cu: 0.05, low: 0.82 }),
  step: () => stepCut({ a: 1, b: 0.74, corner: 0.2 }), stepDeep: () => stepCut({ a: 1, b: 0.74, corner: 0.2, pavT: [56, 51, 46, 41.5] }),
  baguette: () => stepCut({ a: 1, b: 0.52, corner: 0, crownT: [46, 34, 22] }),
  // 伝説の宝石：実物の縦横の比（Wikipedia の寸法）に合わせる
  // コ・イ・ヌール 36.0×31.9×13.04mm（66 面。底の先のまわりにもスターが 8 枚）、リージェント 30.5×28.9×20.3mm、
  // ホープ 25.6×21.78×12.0mm（60 面。底に 2 枚多い）、カリナン I 58.9×45.4×27.7mm（74 面。先は小さく切ってある）、
  // サンライズ 17.66×15.07×10.47mm（上はブリリアント、底は段。図面が無いので、テーブルの縦横と裏の段の境目は、正面の写真から読み取った）、
  // ピンク・スター 26.93×20.64×13.68mm（上は段、底はブリリアント）
  lgKoh: () => meetCut(OUT.cushion(1, 0.886, 2.15), { mains: EIGHT, ta: 0.61, ch: 0.135, pd: 0.539, cu: 0.09, low: 0.8, star: true }),
  lgRegent: () => meetCut(OUT.cushion(1, 0.948, 3), { mains: EIGHT, ta: 0.52, ch: 0.4, pd: 0.881, cu: 0.1, low: 0.72 }),
  lgHope: () => {
    const at = OUT.cushion(1, 0.851, 2.6), t = 58 * D2R;
    const more = [67.5, 112.5].map((a) => { const q = at(a * D2R); return plane(Math.sin(t) * q.mx, Math.sin(t) * q.my, -Math.cos(t), q.x * 0.95, q.y * 0.95, -0.05); });
    return [...meetCut(at, { mains: EIGHT, ta: 0.6, ch: 0.21, pd: 0.677, cu: 0.1, low: 0.75 }), ...more];
  },
  lgCullinan: () => {
    const f = OUT.drop(0.721, 1.179, 0.229);
    const at = (t) => { const q = f(t); return { ...q, x: q.x + q.mx * 0.05, y: q.y + q.my * 0.05 }; };
    return meetCut(at, { oy: 0.12, mains: [-90, -46, -8, 30, 70, 110, 150, 188, 226], ta: 0.54, ch: 0.23, pd: 0.66, cu: 0.12, star: true });
  },
  lgSunrise: () => {
    const at = OUT.cushion(1, 0.853, 2.6);
    return meetCut(at, { mains: EIGHT, ta: [0.6, 0.57, 0.54, 0.57], ch: 0.29, bottom: stepBack(at, [[0.82, 0.68, 0.811, -0.3], [0.54, 0.42, 0.525, -0.566], [0.31, 0.185, 0.29, -0.768], [0.083, 0.035, 0.0855, -0.896]]) });
  },
  lgPink: () => meetCut(OUT.cushion(1, 0.766, 2.1), { mains: EIGHT, ch: 0.27, pd: 0.696, low: 0.8, top: [[0.87, 0.13, 16], [0.7, 0.235, 16], [0.6, 0.27, 8]] }),
};
export const PORTRAIT = ['oval', 'step', 'stepDeep', 'baguette', 'cabOval'];
const sigmaOf = (rgb, d) => rgb.map((c) => -Math.log(Math.max(1e-4, c)) * d);
// 変色する石（shift）の、描き始めて sec 秒の色（[uSig, uPleo]）。SHIFT_PER 秒で昼の光 → 電球の光 → 昼の光と 1 周し、SHIFT_SW 秒かけて移る。
// 石全体の色を変え、間は光の吸われ方でつなぐ（2 つの絵を重ねて混ぜると茶色く濁る）
const SHIFT_PER = 16, SHIFT_SW = 3;
function shiftAt(g, sec) {
  const half = SHIFT_PER / 2, x = sec % SHIFT_PER, u = Math.max(0, ((x % half) - (half - SHIFT_SW)) / SHIFT_SW), e = u * u * (3 - 2 * u);
  const w = (x < half ? e : 1 - e) * 2, K = [g, ...g.shift], i = w < 1 ? 0 : 1;
  return ['t', 'pleo'].map((k) => {
    const a = sigmaOf(K[i][k], g.d), b = sigmaOf(K[i + 1][k], g.d);
    return a.map((v, c) => v + (b[c] - v) * (w - i));
  });
}

// ---------------------------------------------------------------- 照明（宝石の撮影：黒い背景にソフトボックスと小さな強い光）
function lightsOf(list, soft) {
  return list.map((l) => ({ dir: [Math.cos(l.el * D2R) * Math.cos(l.az * D2R), Math.cos(l.el * D2R) * Math.sin(l.az * D2R), Math.sin(l.el * D2R)], c0: Math.cos(l.r * D2R), c1: Math.cos(l.r * soft * D2R), I: l.I }));
}
const ring = (n, el, r, I, off = 0) => Array.from({ length: n }, (_, i) => ({ az: off + (i * 360) / n, el, r, I }));
// flag：表の面で跳ね返る光だけに掛ける黒い板の広さ（度）。揺れて傾いた広い平らな面（エメラルドカットのテーブルなど）が照明の箱を丸ごと映して白く抜けないように
const ENV_FACET = { L: lightsOf([...ring(6, 42, 13, 5, 15), ...ring(12, 68, 2.6, 30, 7), ...ring(4, 18, 9, 3, 40)], 1.3), sky0: 0.016, sky1: 0.04, floor: 0.035, head: 16, flag: 50 };
// ダイヤモンド：小さな強い光をもっと小さく鋭くして（光が波長ごとに分かれて、ファイアが虹色に見える）、大きな箱を高さ交互に置く（6 つを同じ高さに並べると、テーブルの真ん中に箱が丸く白く写り込むため）
const ENV_DIAMOND = { ...ENV_FACET, L: lightsOf([...ring(3, 50, 13, 5, 15), ...ring(3, 36, 13, 5, 75), ...ring(12, 68, 0.6, 565, 7), ...ring(4, 18, 9, 3, 40)], 1.3) };
// アレキサンドライト：見る向きの真正面に小さな光を置き、頭の影を消す（テーブルの奥で反射して戻る光が青緑に明るく出る。
// 正面寄りでも大きな光にすると、表の面で跳ね返って白くなる）
const ENV_ALEX = { ...ENV_FACET, head: 0.1, L: lightsOf([...ring(6, 42, 13, 5, 15), ...ring(12, 68, 2.6, 30, 7), ...ring(1, 89.9, 10, 3, 0)], 1.3) };
// チタナイト：大きな箱を弱めて小さな強い光を残す（箱が明るいと、分かれた虹色が白に埋もれる）
const ENV_TITAN = { ...ENV_FACET, L: lightsOf([...ring(6, 42, 12, 2.4, 15), ...ring(12, 68, 0.9, 420, 7), ...ring(4, 18, 9, 3, 40)], 1.25) };
// 賢者の石：八面体は面が大きく傾いていて、ふだんの照明だけでは中が暗く沈むので、石の後ろから柔らかい光を 2 つ足す
const ENV_PHILOS = { L: lightsOf([...ring(6, 42, 13, 5, 15), ...ring(12, 68, 0.8, 300, 7), ...ring(4, 18, 9, 3, 40), { az: 120, el: -70, r: 10, I: 1.4 }, { az: 300, el: -60, r: 8, I: 0.84 }], 1.8), sky0: 0.02, sky1: 0.045, floor: 0.05, head: 16, flag: 50 };
const ENVS = { diamond: ENV_DIAMOND, alex: ENV_ALEX, titan: ENV_TITAN, philos: ENV_PHILOS };
const ENV_CAB = { L: lightsOf([{ az: 135, el: 50, r: 15, I: 5.5 }, { az: 35, el: 36, r: 9, I: 3 }, { az: 250, el: 28, r: 8, I: 2.4 }, { az: 200, el: 18, r: 10, I: 1.2 }], 1.7), sky0: 0.03, sky1: 0.08, floor: 0.015, head: 8 };

// ---------------------------------------------------------------- シェーダー
const VS = `#version 300 es
in vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
// 石の描き方の番号：0 透明石、1 スター（伝説のルビーとサファイア）、2 コハク、3 ジャスパー、4 ネフライトとクリソプレーズ、5 石炭、6 オブシディアン、7 御影石、
// 8 オパール、9 ムーンストーン、10 ラブラドライト、11 サンゴとエンジェライト、12 ターコイズ、13 ラリマー、14 インカローズ、15 マラカイト、16 ムガル・エメラルド。
// 番号ごとに別のプログラムにして、出ている石の分だけ準備する（1 本にまとめると、最初の 1 枚が出るまでが長くなる）
export const partOf = (g) => (g.mode === 'trace' ? 0 : g.mode === 'facet' ? 5 : g.mode === 'tumble' ? 7 : g.mode === 'slab' ? 16 : g.mode === 'milk' ? 17 : g.mode === 'jet' ? 18 : { 0: 8, 1: 9, 2: 10, 3: 12, 4: 2, 5: 14, 6: 3, 7: 11, 8: 4, 9: 4, 10: 11, 11: 13, 12: 15, 16: 6 }[g.kind] || 1);
export const fsStone = (part) => `#version 300 es
#define PART ${part}
precision highp float; precision highp int;
out vec4 o;
uniform vec2 uRes; uniform float uSpan, uExp; uniform mat3 uR; uniform int uKind, uSS;
uniform vec4 uP[112]; uniform int uN;
uniform vec3 uIor, uSig, uSig2, uPleo; uniform float uPleoOn, uBiOn, uBiAt;
uniform vec2 uCau; uniform int uNW; uniform float uPersp;
uniform vec3 uAbc; uniform float uSheen;
uniform vec4 uL[24]; uniform vec2 uLc[24]; uniform int uNL; uniform vec4 uEnv; uniform vec2 uHead; uniform vec2 uFlag;

// 表の面で跳ね返る光だけに掛ける黒い板（撮影でカメラのまわりを黒く囲うのと同じ。広い平らな面が照明を丸ごと映して白く抜けないように）
float flagF(vec3 d){ if (uFlag.x > 1.) return 1.; return d.z > uFlag.x ? .1 : d.z > uFlag.y ? .1 + .9 * (uFlag.x - d.z) / (uFlag.x - uFlag.y) : 1.; }
float env(vec3 d){
  float v = d.z > 0. ? uEnv.x + uEnv.y * d.z * d.z : uEnv.z * (1. + d.z * .5);
  for (int i = 0; i < 24; i++) { if (i >= uNL) break; float c = dot(d, uL[i].xyz); if (c > uLc[i].y) v += uL[i].w * (c >= uLc[i].x ? 1. : (c - uLc[i].y) / (uLc[i].x - uLc[i].y)); }
  if (d.z > uHead.y) v *= d.z > uHead.x ? .08 : .08 + .92 * (uHead.x - d.z) / (uHead.x - uHead.y);
  return v;
}
float fres(float ci, float eta){ float s2 = (1. - ci * ci) / (eta * eta); if (s2 >= 1.) return 1.; float ct = sqrt(1. - s2); float rs = (ci - eta * ct) / (ci + eta * ct), rp = (eta * ci - ct) / (eta * ci + ct); return .5 * (rs * rs + rp * rp); }

// ---- ノイズ（不透明な石の模様・乳白のむら）
float hash(vec2 p, float s){ uvec2 q = uvec2(ivec2(floor(p)) + ivec2(int(s) * 7919, int(s) * 104729)); uint h = q.x * 374761393u + q.y * 668265263u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return float(h) / 4294967295.; }
float vnoise(vec2 x, float s){ vec2 i = floor(x), f = fract(x), u = f * f * (3. - 2. * f); float a = hash(i, s), b = hash(i + vec2(1, 0), s), c = hash(i + vec2(0, 1), s), d = hash(i + vec2(1, 1), s); return a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y; }
float fbm(vec2 x, int oct, float s){ float v = 0., a = .5, f = 1.; for (int i = 0; i < 6; i++) { if (i >= oct) break; v += a * vnoise(x * f, s + float(i) * 17.); f *= 2.03; a *= .5; } return v; }
vec3 vor(vec2 x, float s){ vec2 i = floor(x); float d1 = 9., d2 = 9., id = 0.; for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) { vec2 c = i + vec2(k, j); vec2 p = c + vec2(hash(c, s), hash(c, s + 7.)); float d = length(p - x); if (d < d1) { d2 = d1; d1 = d; id = hash(c, s + 3.); } else if (d < d2) d2 = d; } return vec3(d1, d2, id); }
float hash3(vec3 p){ uvec3 q = uvec3(ivec3(floor(p)) + 4096); uint h = q.x * 374761393u + q.y * 668265263u + q.z * 2246822519u; h = (h ^ (h >> 13)) * 1274126177u; h ^= h >> 16; return float(h) / 4294967295.; }
float vnoise3(vec3 x){ vec3 i = floor(x), f = fract(x), u = f * f * (3. - 2. * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), u.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), u.x), u.y),
             mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), u.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + vec3(1, 1, 1)), u.x), u.y), u.z); }
vec3 vnoise33(vec3 x){ return vec3(vnoise3(x), vnoise3(x + 17.3), vnoise3(x + 41.7)) - .5; }
// 3 次元のボロノイ：近い 2 点までの距離と、いちばん近い粒の番号
vec3 vor3(vec3 x){ vec3 i = floor(x); float d1 = 9., d2 = 9., id = 0.;
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) {
    vec3 cc = i + vec3(a, b, c), pp = cc + vec3(hash3(cc), hash3(cc + 31.), hash3(cc + 71.)); float d = length(pp - x);
    if (d < d1) { d2 = d1; d1 = d; id = hash3(cc + 113.); } else if (d < d2) d2 = d; }
  return vec3(d1, d2, id); }
// 1 つの波長の光線：外から入り、中で反射を繰り返して、出た光を足す（色の吸収は RGB でまとめて計算する）
vec3 trace(vec3 ro, vec3 rd, vec3 rr, float ior, out bool hit){
  float tin = -1e9, tout = 1e9; int ni = -1;
  for (int i = 0; i < 112; i++) { if (i >= uN) break; vec4 p = uP[i]; float dn = dot(p.xyz, rd), dist = p.w - dot(p.xyz, ro);
    if (abs(dn) < 1e-9) { if (dist < 0.) { hit = false; return vec3(0); } continue; }
    float t = dist / dn; if (dn < 0.) { if (t > tin) { tin = t; ni = i; } } else tout = min(tout, t); }
  if (tin > tout || ni < 0) { hit = false; return vec3(0); }
  hit = true;
  vec3 p = ro + rd * tin, n = uP[ni].xyz;
  float ci = -dot(n, rd), F = fres(ci, ior);
  vec3 rw = uR * (rr + 2. * dot(-n, rr) * n);
  vec3 outv = vec3(F * env(rw) * flagF(rw)) * uSheen;
  float k = 1. / ior, ct = sqrt(max(0., 1. - k * k * (1. - ci * ci)));
  vec3 v = k * rd + (k * ci - ct) * n; vec3 T = vec3(1. - F);
  // 2 色の石：上の色（緑）の所から入った光は、下を通っても上の色のままにする（緑の側にピンクが映り込まないように）
  float bx = p.x;
  for (int b = 0; b < 8; b++) {
    if (max(T.x, max(T.y, T.z)) < .004) break;
    float tm = 1e9; int ei = -1;
    for (int i = 0; i < 112; i++) { if (i >= uN) break; vec4 q = uP[i]; float dn = dot(q.xyz, v); if (dn <= 1e-9) continue; float t = (q.w - dot(q.xyz, p)) / dn; if (t < tm) { tm = t; ei = i; } }
    if (ei < 0) break;
    vec3 s = uSig;
    if (uPleoOn > 0.) { float w = abs(v.z); s = uSig * w + uPleo * (1. - w); }
    if (uBiOn > 0.) { vec3 m = p + v * tm * .5; s = mix(uSig, uSig2, clamp((max(m.x, bx) - uBiAt) / .18 + .5, 0., 1.)); }
    T *= exp(-s * tm); p += v * tm; n = uP[ei].xyz; ci = dot(n, v); F = fres(ci, 1. / ior);
    if (F < 1.) { k = ior; ct = sqrt(max(0., 1. - k * k * (1. - ci * ci))); outv += T * (1. - F) * env(uR * (k * v + (ct - k * ci) * n)); T *= F; }
    v -= 2. * ci * n; p -= n * 1e-5;
  }
  return outv + T * .02;
}
// 波長（0＝赤の端 700nm 〜 1＝紫の端 400nm）の色の重み（RGB）。足した重みで割って、全部の波長で白になるようにする
vec3 wlRGB(float s){
  float l = 700. - 300. * s;
  return vec3(exp(-pow((l - 600.) / 42., 2.)) + .3 * exp(-pow((l - 425.) / 22., 2.)), exp(-pow((l - 545.) / 45., 2.)), exp(-pow((l - 452.) / 30., 2.)));
}

// 中の層（向き m、物体の座標）が照明を返す強さ。光の向きと見る向きの中間が m に近いほど強い。
// 画面の座標で比べるので、石が傾くと光る場所と色が変わる。層は表と裏のどちらからも光を返す（裏から見たとき）。al は向きの合い具合（重み付きの平均）
float layerFlash(vec3 m, float k, out float al){
  vec3 mw = normalize(uR * m); float s = 0., ws = 0., as = 0.;
  for (int i = 0; i < 24; i++) {
    if (i >= uNL) break;
    float c = abs(dot(normalize(uL[i].xyz + vec3(0, 0, 1)), mw)), w = uL[i].w * (1. - uLc[i].x);
    s += w * pow(c, k); ws += w; as += w * c;
  }
  al = as / max(ws, 1e-4);
  return s;
}

// 照明を法線のまわりで受ける量（大まかに）
float irr(vec3 n){ float e = .5 * (uEnv.x + uEnv.y * .5) * (.5 + .5 * n.z); for (int i = 0; i < 24; i++) { if (i >= uNL) break; float s = 1. - .5 * (uLc[i].x + uLc[i].y); e += uL[i].w * s * max(0., dot(n, uL[i].xyz)); } return e; }

// ---- コハク：光がドームから入って中を通り、樹脂の流れ・小さなゴミ・気泡・割れ目（サンスパングル）に当たって戻る
float am3(vec3 x){ return vnoise3(x) * .55 + vnoise3(x * 2.1 + 7.) * .29 + vnoise3(x * 4.3 + 19.) * .16; }
vec3 rnd3(float i){ return vec3(fract(sin(i * 127.1 + 3.7) * 43758.5453), fract(sin(i * 311.7 + 1.3) * 24634.6345), fract(sin(i * 74.7 + 9.2) * 35214.127)); }
// 四角い照明の映り込み（真ん中が明るく、端がなだらか）
float softbox(vec3 d, vec3 c, vec3 up, vec2 s){
  float z = dot(d, c); if (z <= .05) return 0.;
  vec3 x = normalize(cross(up, c)), y = cross(c, x); vec2 q = vec2(dot(d, x), dot(d, y)) / z;
  vec2 a = 1. - smoothstep(s * .72, s, abs(q));
  return a.x * a.y * (.55 + .45 * clamp(q.y / s.y * .5 + .5, 0., 1.));
}
// 撮影の照明の映り込み：窓のような四角い箱・横の細長い箱・手前の弱い箱（k で縁をぼかす）
float studio(vec3 rw, float k){
  return softbox(rw, normalize(vec3(-.5, .52, .7)), vec3(.35, 1., 0.), vec2(.2, .34) * k) * 15. / (k * k) + softbox(rw, normalize(vec3(.8, .1, .5)), vec3(0, 1, 0), vec2(.07 * k, .5)) * 5. / k + softbox(rw, normalize(vec3(-.2, -.8, .45)), vec3(1, 0, 0), vec2(.09, .4) * k) * 2.2 / k;
}
// 楕円の面までの長さ（石の中の点 m から向き d へ）
float exitLen(vec3 m, vec3 d, vec3 a2){ float a = dot(d * d, 1. / a2), b = dot(m * d, 1. / a2), c = dot(m * m, 1. / a2) - 1.; return (-b + sqrt(max(0., b * b - a * c))) / a; }
vec3 amber(vec3 h, vec3 n, vec3 rd){
  mat3 Rt = transpose(uR); vec3 sg = vec3(.18853, 1.7839, 5.52856), a2 = uAbc * uAbc;
  float cv = max(0., -dot(n, rd)), F = .045 + .955 * pow(1. - cv, 5.);
  vec3 v = refract(rd, n, 1. / 1.54), lo = Rt * uL[0].xyz, li = normalize(lo * .65 + vec3(0, 0, .4));
  // 平らな底に着くか、横の丸い面から抜けるか
  float qa = dot(v * v, 1. / a2), qb = 2. * dot(h * v, 1. / a2);
  float t1 = max(0., -qb / qa); if (v.z < -.001) t1 = min(t1, -h.z / v.z);
  // 底から見るときは、底の点からドームの面まで
  if (h.z < 1e-4 && v.z > 0.) t1 = exitLen(h, v, a2);
  // 光はドームで集まり、当たった側と反対の縁に寄って明るくなる
  vec2 k = -normalize(lo.xy + 1e-4);
  vec3 T = vec3(1), col = vec3(0); const int N = 18; float ds = t1 / float(N);
  for (int i = 0; i < N; i++) {
    vec3 m = h + v * ds * (float(i) + .5), w = m * 2.4;
    // 流れの跡：ゆがめた雑音の山のところに、薄い膜のように濃いもやができる
    vec3 q = w + (vec3(vnoise3(w * .9 + 3.), vnoise3(w * .9 + 31.), vnoise3(w * .9 + 57.)) - .5) * 1.4;
    float r = am3(q * vec3(.7, 1.5, 1.2)), sheet = pow(1. - abs(2. * r - 1.), 9.), cl = smoothstep(.4, .7, vnoise3(q * .8 + 11.));
    float den = .45 * (.35 + 1.3 * cl) + 1.2 * sheet * (.4 + cl);
    vec3 fc = vec3(1., .36, .04) * (1. + 1.2 * sheet);
    // その場所まで光が届くまでの長さ
    float la = dot(li * li, 1. / a2), lb = dot(m * li, 1. / a2), lc = dot(m * m, 1. / a2) - 1.;
    float dl = (-lb + sqrt(max(0., lb * lb - la * lc))) / la;
    vec2 e = m.xy / uAbc.xy; float foc = pow(clamp(dot(e, k) * .5 + .5, 0., 1.), 3.) * (.4 + 1.6 * smoothstep(.2, .9, length(e)));
    vec3 lit = exp(-(sg * .55 + den * .12) * dl) * (.3 + 1.15 * foc) + .04;
    float tr = exp(-den * ds);
    col += T * (1. - tr) * fc * lit; T *= tr * exp(-sg * ds);
  }
  vec3 pe = h + v * t1; vec2 e = pe.xy / uAbc.xy; float el = length(e), sd = dot(e, k);
  // 底から戻る光：反対側の縁に三日月形に溜まる
  float cres = exp(-pow((el - .72) / .2, 2.)) * pow(clamp(sd / max(el, .01) * .5 + .5, 0., 1.), 4.);
  float pool = exp(-dot(e - k * .42, e - k * .42) / .16);
  float dim = 1. - .88 * smoothstep(.62, 1.02, el) * (1. - .6 * smoothstep(.2, .9, sd));
  col += T * exp(-sg * (.42 + .5 * smoothstep(.55, 1., el))) * 1.4 * (.2 + 1.25 * pool + 1.1 * cres) * (.7 + .6 * am3(pe * 3. + 5.)) * dim;
  // サンスパングル：円い割れ目。面のひだごとに照明を返し、揺れるとひらめく（当たった深さのぶんだけ色が付く）
  for (int i = 0; i < 16; i++) {
    float fi = float(i);
    vec3 a = rnd3(fi), b = rnd3(fi + 50.);
    float an = a.x * 6.283, rr = sqrt(a.y) * .74; vec3 c = vec3(cos(an) * rr * uAbc.x, sin(an) * rr * uAbc.y, (.08 + .5 * a.z) * uAbc.z * (1. - rr * rr));
    vec3 dn = normalize(vec3((b.xy - .5) * 1.3 + vec2(0, .1), 1.)); float dd = dot(v, dn), t = dot(c - h, dn) / dd; if (t < 0. || t > t1) continue;
    vec3 x = normalize(cross(dn, vec3(.3, 1., .1))), y = cross(dn, x), d = h + v * t - c; vec2 u = vec2(dot(d, x), dot(d, y));
    float R = .06 + .24 * b.z * b.z, ang = atan(u.y, u.x), ru = length(u) / R;
    vec2 ua = u / max(length(u), 1e-5); float edge = 1. - .34 * vnoise(ua * 1.3 + fi * 9., 5.) - .1 * vnoise(ua * 4. + fi, 9.) - .05 * vnoise(ua * 14. + fi, 3.);
    if (ru > edge) continue;
    // 放射状のひだで、面の向きが少しずつ変わる
    float rib = vnoise(u / R * 2.6 + ua * 1.5 + fi * 3., 13.) - .5, rb2 = vnoise(ua * 11. + u / R * 4. + fi, 17.) - .5;
    vec3 nn = normalize(dn + (x * cos(ang) + y * sin(ang)) * (.25 * (ru - .5) + .35 * rib) + (y * cos(ang) - x * sin(ang)) * (.5 * rib + .4 * rb2));
    float al, fs = layerFlash(nn, 14., al) + .35 * layerFlash(normalize(nn + (x * rb2 + y * rib) * .5), 60., al);
    float rim = smoothstep(edge - .16, edge - .02, ru);
    vec3 at = exp(-sg * t * .75);
    float in0 = smoothstep(0., .12, edge - ru), g = clamp(.5 + 1.5 * rib + rb2, 0., 1.4);
    col = col * (1. - .3 * in0 * (1. - g * .6)) + at * vec3(1., .66, .16) * 1.15 * in0 * (fs * 6.5 * g * g + .05 * g + .07 * rim);
  }
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    vec3 a = rnd3(fi + 200.), b = rnd3(fi + 260.); float an = a.x * 6.283, rr = sqrt(a.y) * .85;
    vec3 c = vec3(cos(an) * rr * uAbc.x, sin(an) * rr * uAbc.y, (.05 + .6 * a.z) * uAbc.z * (1. - rr * rr));
    float t = (c.z - h.z) / v.z; if (t < 0. || t > t1) continue; vec2 u = (h + v * t).xy - c.xy; float s = sin(b.x * 6.3), kk = cos(b.x * 6.3); u = vec2(kk * u.x + s * u.y, -s * u.x + kk * u.y);
    u.y += .012 * sin(u.x * 60. + fi); float L = .012 + .05 * b.y * b.y * b.y, g = length(u / vec2(L, .007 + .007 * b.z));
    col *= 1. - .85 * (1. - smoothstep(.6, 1.15, g));
  }
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec3 a = rnd3(fi + 400.), b = rnd3(fi + 470.); float an = a.x * 6.283, rr = sqrt(a.y) * .8, R = .012 + .034 * b.x * b.x * b.x;
    vec3 c = vec3(cos(an) * rr * uAbc.x, sin(an) * rr * uAbc.y, (.12 + .6 * a.z) * uAbc.z * (1. - rr * rr)), oc = h - c;
    float bb = dot(oc, v), disc = bb * bb - dot(oc, oc) + R * R; if (disc < 0. || -bb < 0.) continue;
    vec3 bn = normalize(oc + v * (-bb - sqrt(disc))); float f = 1. + dot(bn, v); vec3 at = exp(sg * bb * .7);
    col = mix(col, col * .3, smoothstep(.35, .75, f) * (1. - smoothstep(.93, 1., f))) + at * vec3(1., .85, .55) * (pow(max(0., dot(bn, li)), 40.) * 1.6 + .5 * pow(max(0., dot(bn, -li)), 6.));
  }
  // 表の艶：窓のような四角い照明と、横の細長い照明
  vec3 rw = uR * (rd + 2. * cv * n);
  float sp = studio(rw, 1.);
  return col * (1. - F) + F * (sp * vec3(1., .985, .95) + .03 + .05 * smoothstep(-.2, 1., rw.y));
}
// ぼかした箱：蝋のような艶
float waxy(vec3 rw){ float s = 0.; s += pow(max(0., dot(rw, normalize(vec3(-.5, .52, .7)))), 60.) * 5.; s += pow(max(0., dot(rw, normalize(vec3(.8, .1, .5)))), 40.) * 1.2; return s; }
// 2 次元のボロノイ：境目までの本当の距離と、粒の番号
vec2 vorE(vec2 x, float s){
  vec2 i = floor(x), f = x - i, mg = vec2(0), mr = vec2(0); float md = 9.;
  for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) { vec2 g = vec2(k, j), c = i + g, r = g + vec2(hash(c, s), hash(c, s + 7.)) - f; float d = dot(r, r); if (d < md) { md = d; mr = r; mg = g; } }
  float id = hash(i + mg, s + 3.); md = 9.;
  for (int j = -2; j <= 2; j++) for (int k = -2; k <= 2; k++) { vec2 g = mg + vec2(k, j), c = i + g, r = g + vec2(hash(c, s), hash(c, s + 7.)) - f; if (dot(mr - r, mr - r) > 1e-5) md = min(md, dot(.5 * (mr + r), normalize(r - mr))); }
  return vec2(md, id);
}

// ---- 軟玉・クリソプレーズ：細かな粒で光が散りながら染みる石。中を進んで、散った光を足す
vec3 jade(vec3 h, vec3 n, vec3 rd){
  mat3 Rt = transpose(uR); vec3 a2 = uAbc * uAbc; bool ne = uKind == 8;
  float cv = max(0., -dot(n, rd)), F = .05 + .95 * pow(1. - cv, 5.);
  vec3 v = refract(rd, n, 1. / 1.58), lo = Rt * uL[0].xyz, li = normalize(lo * .7 + vec3(0, 0, .35));
  float t1 = max(0., -2. * dot(h * v, 1. / a2) / dot(v * v, 1. / a2)); if (v.z < -.001) t1 = min(t1, -h.z / v.z);
  // 裏から見たとき：平らな底から入って、丸い面まで進む
  else { t1 = exitLen(h, v, a2); li = normalize(lo * .7 - vec3(0, 0, .35)); }
  vec2 k = -normalize(lo.xy + 1e-4);
  // 色の抜け方（1 進むごと）と、散る濃さ
  vec3 sg = ne ? vec3(2.9, 1.75, 3.7) : vec3(2.5, .42, 1.75);
  float dens = ne ? 2.4 : 2.6;
  vec3 T = vec3(1), col = vec3(0); const int N = 12;
  for (int i = 0; i < N; i++) {
    // 表に近いほど細かく刻む
    float u0 = float(i) / float(N), u1 = float(i + 1) / float(N), ta = t1 * u0 * u0, tb = t1 * u1 * u1, ds = tb - ta;
    vec3 m = h + v * (ta + tb) * .5;
    vec3 q = m + (vec3(vnoise3(m * 2.1 + 3.), vnoise3(m * 2.1 + 31.), vnoise3(m * 2.1 + 57.)) - .5) * .55;
    float cl, mk;
    if (ne) {
      // 絡み合った繊維：向きの違う細長いむらを重ねる
      float f1 = vnoise3(vec3(q.x * 5. + q.y * 3., q.y * 17. - q.x * 9., q.z * 9.)), f2 = vnoise3(vec3(q.x * 19. + q.y * 8., q.y * 6. - q.x * 3., q.z * 9. + 9.));
      cl = am3(q * vec3(1.5, 2.6, 2.)); mk = cl * .7 + (f1 * f2) * .55;
    } else { cl = am3(q * 2.2 + 5.); float r = am3(q * vec3(1.6, 3., 2.) + 9.); mk = .42 + .3 * smoothstep(.2, .8, vnoise3(q * 1.6 + 5.)) + .07 * (cl + r - 1.); }
    vec3 fc = ne ? mix(vec3(.028, .072, .032), vec3(.15, .27, .11), mk * mk * 1.5) : mix(vec3(.1, .4, .17), vec3(.5, .8, .52), mk * mk);
    float den = dens * (.55 + .9 * mk);
    float dl = li.z < 0. ? min(exitLen(m, li, a2), -m.z / li.z) : exitLen(m, li, a2), dz = exitLen(m, vec3(0, 0, 1), a2);
    vec2 e = m.xy / uAbc.xy; float foc = pow(clamp(dot(e, k) * .5 + .5, 0., 1.), 2.5) * smoothstep(.1, .95, length(e));
    vec3 lit = exp(-(sg * .5 + den * .3) * dl) * (ne ? 1.15 : .5) + exp(-(sg * .5 + den * .4) * dz) * .13 + foc * (ne ? 1.5 : 1.7) * exp(-sg * .3);
    float tr = exp(-den * ds);
    col += T * (1. - tr) * fc * lit; T *= tr * exp(-sg * ds);
  }
  // 薄い縁は、裏から来た光が透けて明るい
  vec3 pe = h + v * t1; vec2 e = pe.xy / uAbc.xy;
  col += T * (ne ? vec3(.85, 1., .4) * 1.1 : vec3(.75, 1., .7) * .9) * (.12 + .88 * smoothstep(-.3, .9, dot(e, k)));
  if (ne) {
    // 黒い粒：浅いところの 3 つの層に、縁のぎざついた斑が群れて散る。奥のものほど石の色に沈む
    for (int L = 2; L >= 0; L--) {
      float t = L == 0 ? 0. : L == 1 ? .07 : .17; if (t > t1) continue; vec3 m = h + v * t, w = m + .05 * vnoise33(m * 9. + float(L) * 7.);
      float gp = smoothstep(.5, .72, vnoise3(m * 2.6 + 40.) * .65 + vnoise3(m * 6. + 11.) * .35);
      float s1 = vnoise3(w * 21. + float(L) * 19.) * .62 + vnoise3(w * 52.) * .38;
      float s = smoothstep(.0, .05 + .05 * float(L), s1 - mix(.9, .6, gp));
      col = mix(col, vec3(.004, .008, .006), s * pow(exp(-(sg.g * .8 + dens * .5) * t), .7) * .94);
    }
  } else {
    // 雲のような白い筋と、細い割れ目が少し入る
    vec3 m = h + v * .06; vec3 w = m + .16 * vnoise33(m * 2.4 + 3.); float r = am3(w * vec3(2., 4.2, 3.) + 21.), l = pow(1. - abs(2. * r - 1.), 26.);
    col = mix(col, vec3(.6, .9, .65) * irr(uR * n) * .8, l * .07);
  }
  vec3 rw = uR * (rd + 2. * cv * n);
  // 軟玉は蝋のようなやわらかい艶、クリソプレーズはガラスのような艶
  float sp = ne ? studio(rw, 1.) * .5 + waxy(rw) * 1.6 : studio(rw, 1.);
  return col * (1. - F) + F * (sp * vec3(1., .99, .96) + .03 + .06 * smoothstep(-.2, 1., rw.y));
}

// ---- 碧玉：割れて、黒い鉄鉱と白い石英で固まり直した赤い石
vec3 jasper(vec3 h, vec3 n, vec3 rd){
  vec2 q = h.xy; vec3 alb; float gl = 1.;
  vec2 w = q + (vec2(fbm(q * 2.2, 3, 3.), fbm(q * 2.2, 3, 9.)) - .45) * .34 + (vec2(vnoise(q * 13., 5.), vnoise(q * 13., 6.)) - .5) * .022;
  vec2 a = vorE(w * vec2(2.1, 2.5) + 4., 11.), b = vorE(w * vec2(5.2, 4.4) + 9., 23.), c = vorE(w * mat2(.8, .6, -.6, .8) * vec2(17., 6.) + 2., 31.);
  // 破片ごとに赤の濃さが違い、細かな粉のむらが入る
  float m = fbm(q * 5. + a.y * 9., 5, 41.), gr = vnoise(q * 90., 43.);
  alb = mix(vec3(.27, .014, .01), vec3(.55, .045, .022), clamp(m * 1.1 + (a.y - .5) * .55 + (b.y - .5) * .22, 0., 1.));
  alb = mix(alb, vec3(.78, .16, .035), smoothstep(.62, .9, b.y) * smoothstep(.35, .7, m) * .8);
  alb *= .9 + .18 * gr;
  // 細かく砕けた帯：黒い鉄鉱に、橙の細い破片が挟まる
  float zone = smoothstep(.555, .61, fbm(q * vec2(1.5, 2.1) + 7., 4, 51.));
  vec3 sh = mix(vec3(.02, .012, .014), mix(vec3(.26, .02, .012), vec3(.62, .1, .03), c.y), smoothstep(.03, .07, c.x) * step(.2, c.y));
  alb = mix(alb, sh, zone * .85);
  // 割れ目を埋めた黒い線：太いものと細いもの。ところどころ途切れる
  float wa = .004 + .022 * pow(fbm(q * 4., 3, 61.), 2.), l1 = 1. - smoothstep(wa, wa + .016, a.x);
  float l2 = (1. - smoothstep(.004, .022, b.x)) * smoothstep(.42, .56, fbm(q * 3.1 + 3., 3, 71.));
  float ln = max(l1, l2 * .9); alb = mix(alb, vec3(.018, .012, .014), ln); gl = 1. + ln * .8;
  // あとから入った白い石英の筋
  vec2 u = w * mat2(.86, .5, -.5, .86); float vy = u.y + .16 * sin(u.x * 3.1 + 1.) + .05 * (fbm(u * 6., 3, 81.) - .5) - .23;
  float wq = .012 * smoothstep(-.2, .3, u.x) + .012 * vnoise(u * 7., 83.), qz = 1. - smoothstep(wq * .5, wq + .008, abs(vy));
  qz *= smoothstep(-.25, .0, u.x);
  alb = mix(alb, mix(vec3(.62, .42, .36), vec3(.9, .82, .76), vnoise(q * 40., 85.)), qz * .9);
  float cv = max(0., -dot(n, rd)), F = .045 + .955 * pow(1. - cv, 5.); vec3 rw = uR * (rd + 2. * cv * n);
  return alb * (irr(uR * n) * 1.15 + .05) * (1. - F) + F * (studio(rw, 1.) * gl * vec3(1., .99, .97) + .03 + .07 * smoothstep(-.2, 1., rw.y));
}
#if PART == 6 || PART >= 8 && PART <= 10
// カボション（縦長）を正面に置いたとき、いちばん強い照明を真ん中で目へ返す面の向き（物体の座標）
const vec3 M0 = vec3(.35, .165, 1.);
// 石の中へ入った視線が、底か横の面に着くまでの長さ
float innerLen(vec3 h, vec3 v, vec3 a2){ float t = exitLen(h, v, a2); return v.z < -.001 ? min(t, max(0., -h.z / v.z)) : t; }
// 中の点から、照明の向きに外へ出るまでの長さ（裏から照らすときは平らな底まで）
float lightLen(vec3 m, vec3 d, vec3 a2){ float t = exitLen(m, d, a2); return d.z < -.001 ? min(t, max(0., -m.z / d.z)) : t; }
// 中の平らな層（向き m）で跳ね返った光が、ドームから外へ出ていく向き
vec3 outDir(vec3 p, vec3 v, vec3 m, vec3 a2, float ior){
  vec3 r = reflect(v, m); float t = exitLen(p, r, a2); vec3 q = normalize((p + r * t) / a2), g = r - q * dot(r, q);
  // 中で全部跳ね返る角度なら、面をかすめる向きにする（境目に段差を出さない）
  float s = dot(g, g) * ior * ior; return s >= .98 ? normalize(g + q * .02) : g * ior + q * sqrt(1. - s);
}
// その向き（物体の座標）に見える照明の強さ。k が小さいほど広くぼける
float glowL(vec3 d, float k){ vec3 w = uR * d; float s = 0.; for (int i = 0; i < 24; i++) { if (i >= uNL) break; s += uL[i].w * (1. - uLc[i].x) * pow(max(0., dot(w, uL[i].xyz)), k); } return s; }
// 波長（nm）の色
vec3 waveRGB(float l){ return vec3(exp(-pow((l - 618.) / 40., 2.)) + .28 * exp(-pow((l - 432.) / 20., 2.)), exp(-pow((l - 540.) / 34., 2.)), exp(-pow((l - 464.) / 27., 2.))); }
#endif
#if PART == 8
// ---- オパール：中の粒の並びがそろった斑ごとに、照明と見る向きで決まる 1 色を返す（傾けると色と光る斑が変わる）
vec3 fire(vec3 p, vec3 v, vec3 n, vec3 sc, float sd, float k, vec2 wl, out float cov){
  vec3 w = p + (vec3(vnoise3(p * 1.9 + sd), vnoise3(p * 1.9 + sd + 31.), .5) - .5) * .5 + (vec3(vnoise3(p * 9. + sd), vnoise3(p * 9. + sd + 11.), .5) - .5) * .05;
  vec3 c = vor3(w * sc + sd), r = rnd3(floor(c.z * 9973.) * .137 + sd);
  float an = r.x * 6.283, s = dot(w.xy, vec2(cos(an), sin(an))), e = dot(w.xy, vec2(-sin(an), cos(an)));
  // 斑の中の細い筋（粒の並びのずれ）
  float s1 = vnoise(vec2(s * 85., e * 5. + r.y * 90.), 3.) - .5, s2 = vnoise(vec2(s * 22., e * 2.5 + r.z * 90.), 5.) - .5;
  vec3 g = normalize(vec3(cos(an), sin(an), 0.) * (.04 + .45 * r.y + .75 * smoothstep(.55, 1., r.y)) + vec3(M0.xy * .8, 0.) + vec3(cos(an), sin(an), 0.) * (s1 * .16 + s2 * .3) + vec3(0, 0, 1));
  mat3 Rt = transpose(uR); vec3 col = vec3(0); cov = 0.;
  float l0 = mix(wl.x, wl.y, r.z);
  for (int i = 0; i < 24; i++) {
    if (i >= uNL) break;
    vec3 Lo = Rt * uL[i].xyz; float cl = dot(Lo, n); if (cl < .02) continue;
    vec3 H = -refract(-Lo, n, 1. / 1.45) - v; float hl = length(H) * .5; H /= 2. * hl;
    float I = uL[i].w * (1. - uLc[i].x) * smoothstep(.02, .3, cl) * pow(max(0., dot(H, g)), k);
    col += waveRGB(l0 * hl + s2 * 26.) * I; cov += I;
  }
  float ed = smoothstep(.0, .16, c.y - c.x) * (.45 + 1.1 * smoothstep(-.35, .4, s1 + s2 * .6));
  ed *= smoothstep(.34, .72, fract(c.z * 57.3));
  cov *= ed;
  return (col + waveRGB(l0 * .96 + s2 * 30.) * .004) * ed;
}
vec3 opal(vec3 h, vec3 n, vec3 rd){
  mat3 Rt = transpose(uR); vec3 a2 = uAbc * uAbc;
  float cv = max(0., -dot(n, rd)), F = .034 + .966 * pow(1. - cv, 5.);
  vec3 v = refract(rd, n, 1. / 1.45), lo = Rt * uL[0].xyz, li = normalize(lo * .7 + vec3(0, 0, v.z < 0. ? .35 : -.35));
  float t1 = innerLen(h, v, a2); vec2 k = -normalize(lo.xy + 1e-4);
  vec3 T = vec3(1), col = vec3(0);
  // 青い光ほど散りやすい乳白：手前は青白く、抜けた光は橙に寄る
  vec3 ss = vec3(.75, 1.15, 1.75), sa = vec3(.12, .1, .1);
  const int N = 5; float ts = 0.;
  for (int i = 0; i < N; i++) {
    float u = float(i + 1) / float(N), te = t1 * u * u, ds = te - ts; vec3 m = h + v * (ts + te) * .5;
    float cl = .6 + .8 * vnoise3(m * 2.4 + 8.), dl = lightLen(m, li, a2);
    vec3 st = ss * cl, lit = exp(-(st * .45 + sa) * dl) * .85 + .16;
    // 色の斑：深さごとに 1 枚ずつ。奥のものほど大きく、乳白に沈む
    float cov; vec3 sc = vec3(4.4, 6.2, 3.4) * (1. + .25 * float(i % 2) - .1 * float(i));
    if (i < 4) {
      vec3 q = h + v * (ts + .02);
      vec3 f = fire(q, v, n, sc, 7. + float(i) * 13., 34., vec2(480., 690.), cov);
      col += T * f * 7.5; T *= 1. - min(.7, cov * 3.5);
    }
    vec3 tr = exp(-st * ds);
    col += T * (1. - tr) * lit * vec3(.36, .55, .86); T *= tr * exp(-sa * ds); ts = te;
  }
  vec3 pe = h + v * t1; vec2 e = pe.xy / uAbc.xy; float sd = dot(e, k);
  col += T * vec3(1., .7, .36) * (v.z < 0. ? 1. : .25) * (.02 + .34 * smoothstep(.1, 1., sd) + .26 * exp(-dot(e - k * .55, e - k * .55) / .07));
  vec3 rw = uR * (rd + 2. * cv * n);
  return col * (1. - F) + F * (studio(rw, 1.) + .03 + .06 * smoothstep(-.2, 1., rw.y));
}
#endif

#if PART == 9
// ---- ムーンストーン：中の平行な薄い層が、照明を青白く散らして返す。ドームで曲がった光が真ん中に浮いて見え、傾けるとすべる
// 中の割れ目（「ムカデ」と呼ばれる、ムーンストーンならではの傷）：細い平行線を、はしごのように短い割れ目がつなぎ、
// 外へ出た所で斜めに折れて、どれも同じ向きに伸びる。真ん中ほど長く、両端で消える
const int CN = 2;
const vec2 CD = vec2(.956, .292);
const vec4 CP[2] = vec4[2](vec4(-.42, -.21, .15, .028), vec4(-.5, -.05, .075, .017));
const float CZ[2] = float[2](.3, .19);
float hair(float d, float w, float b){ float e = w + b; return exp(-d * d / (e * e)) * w / e; }
// q は割れ目の中での位置（x が長い向き）、L は長さの半分、H は足の長さ、px は 1 画素の幅、b はぼけ
float centi(vec2 q, float L, float H, float sd, float px, float b, float tw){
  float u = q.x / L, y = abs(q.y), g = H * .3; if (abs(u) >= 1. || y > H * 1.5) return 0.;
  float en = sqrt(1. - u * u), side = q.y > 0. ? 1. : 2., bl = max(b, px * .7), ou = max(0., y - g), sl = ou > 0. ? .62 : 0.;
  // 平行線：途中でとぎれ、ごくわずかに揺れる
  float yy = q.y + g * .3 * (vnoise(vec2(q.x * 26., sd), 3.) - .5), r = 0.;
  for (int k = 0; k < 4; k++) { float fk = float(k), at = (fk / 1.5 - 1.) * g; r += hair(abs(yy - at), .0007, bl) * smoothstep(.25, .6, vnoise(vec2(q.x * 22. + fk * 9., sd), 11.)) * (k == 0 || k == 3 ? .75 : .45); }
  r *= smoothstep(1., .82, abs(u));
  // 短い割れ目：斜めに折れた分をまっすぐに戻してから、近くの 3 本を見る
  float x = q.x + (q.y > 0. ? 1. : -1.) * ou * .62, D = .0112, c0 = floor(x / D);
  for (int j = -1; j <= 1; j++) {
    vec2 id = vec2(c0 + float(j), sd); float a = hash(id, 21.), e = hash(id, 22. + side), xc = (id.x + .5 + .55 * (a - .5)) * D, uc = clamp(xc / L, -1., 1.);
    float Hi = H * (1. - uc * uc) * (.35 + .65 * e) * step(.12, e), tp = clamp(ou / max(Hi, 1e-4), 0., 1.);
    float w = ou > 0. ? .00125 * (.6 + 1.1 * tp) * sqrt(1. - tp) : .0007 * step(.3, hash(id, 31.));
    if (w <= 0.) continue;
    r += hair(abs(x - xc) / sqrt(1. + sl * sl), w, bl) * (.4 + 1.1 * pow(.5 + .5 * sin(6.283 * hash(id, 41. + side) + tw), 2.)) * (ou > 0. ? 1. : .6) * en;
  }
  // 割れ目のまわりの、かすかな白いにじみ
  return r + .07 * en * en * exp(-q.y * q.y / (H * H * .5));
}
vec3 moon(vec3 h, vec3 n, vec3 rd){
  mat3 Rt = transpose(uR); vec3 a2 = uAbc * uAbc;
  float cv = max(0., -dot(n, rd)), F = .04 + .96 * pow(1. - cv, 5.);
  vec3 v = refract(rd, n, 1. / 1.52), lo = Rt * uL[0].xyz, li = normalize(lo * .7 + vec3(0, 0, v.z < 0. ? .35 : -.35));
  float t1 = innerLen(h, v, a2); vec2 k = -normalize(lo.xy + 1e-4);
  vec3 T = vec3(1), col = vec3(0), ss = vec3(.12, .16, .25);
  const int N = 7;
  for (int i = 0; i < N; i++) {
    float u0 = float(i) / float(N), u1 = float(i + 1) / float(N), ta = t1 * u0 * u0, tb = t1 * u1 * u1, ds = tb - ta;
    vec3 m = h + v * (ta + tb) * .5;
    // 層の筋：横へ伸びる、ごく薄いむら
    float ly = vnoise3(m * vec3(2.2, 5., 14.) + 3.), wv = vnoise3(m * vec3(1.6, 2.4, 2.) + 20.);
    float den = .55 + .5 * ly + .5 * wv, dl = lightLen(m, li, a2);
    vec3 lit = exp(-ss * den * .6 * dl) * .5 + .05;
    // 光る層：向きが少しずつ波打つ
    vec3 mm = normalize(M0 * vec3(.9, .8, 1.) + vec3(wv - .5, vnoise3(m * 2. + 40.) - .5, 0.) * .16);
    vec3 d = outDir(m, v, mm, a2, 1.52);
    vec3 sh = vec3(.05, .2, 1.) * glowL(d, 9.) * 4.6 + vec3(.3, .58, 1.) * glowL(d, 34.) * 5.5;
    vec3 tr = exp(-ss * den * ds);
    col += T * ((1. - tr) * lit * vec3(.8, .87, 1.) + sh / float(N) * (.6 + .8 * ly)); T *= tr;
  }
  // 底と縁：裏から回った光が、反対側の縁に三日月に溜まる
  vec3 pe = h + v * t1; vec2 e = pe.xy / uAbc.xy; float el = length(e), sd = dot(e, k);
  float cres = exp(-pow((el - .8) / .16, 2.)) * pow(clamp(sd / max(el, .01) * .5 + .5, 0., 1.), 4.);
  col += T * vec3(.9, .94, 1.) * (.02 + .26 * cres + .08 * smoothstep(.75, 1., el));
  // 中の小さな割れ目：高さの違う水平な面に、同じ向きにそろえて置く。奥のものほどぼけて、石の乳白に沈む
  float cg = .1 + 1.5 * glowL(outDir(h, v, normalize(M0), a2, 1.52), 8.), px = uSpan / (min(uRes.x, uRes.y) * float(uSS)), tw = 9. * uR[2].x + 7. * uR[2].y;
  for (int i = 0; i < CN; i++) {
    vec4 c = CP[i]; float tc = (CZ[i] - h.z) / v.z; if (tc < 0. || tc > t1) continue;
    vec2 q = (h + v * tc).xy - c.xy; q = vec2(dot(q, CD), dot(q, vec2(-CD.y, CD.x)));
    float ci = centi(q, c.z, c.w, float(i) * 7. + 3., px, .0005 + .012 * tc * tc, tw); if (ci <= 0.) continue;
    col += vec3(.78, .9, 1.) * exp(-ss * 1.6 * tc) * ci * cg;
  }
  vec3 rw = uR * (rd + 2. * cv * n);
  return col * (1. - F) + F * (studio(rw, 1.) + .03 + .06 * smoothstep(-.2, 1., rw.y));
}
#endif

#if PART == 10
// ---- ラブラドライト：煙った石の中の、薄い層の重なりが 1 色を返す。双晶の細い平行な筋と、まっすぐな割れ目が入る
vec3 labCol(float t){
  vec3 c = mix(vec3(.1, .1, .85), vec3(.03, .22, 1.), smoothstep(0., .3, t)); c = mix(c, vec3(.05, .5, .95), smoothstep(.38, .62, t)); c = mix(c, vec3(.2, .75, .5), smoothstep(.66, .8, t)); return mix(c, vec3(.9, .7, .16), smoothstep(.84, .96, t));
}
vec3 labra(vec3 h, vec3 n, vec3 rd){
  mat3 Rt = transpose(uR); vec3 a2 = uAbc * uAbc;
  float cv = max(0., -dot(n, rd)), F = .046 + .954 * pow(1. - cv, 5.);
  vec3 v = refract(rd, n, 1. / 1.56); float t1 = innerLen(h, v, a2);
  vec3 p = h + v * min(t1, .045); vec2 q = p.xy, qs = h.xy;
  // 双晶の筋の向き
  vec2 dr = normalize(vec2(.8, .6)), pr = vec2(-dr.y, dr.x); vec2 u = vec2(dot(q, dr), dot(q, pr)); u.y += .025 * (vnoise(u * vec2(2., 3.), 3.) - .5);
  float b1 = vnoise(vec2(u.x * .9, u.y * 34.), 11.), b2 = vnoise(vec2(u.x * 1.7, u.y * 95.), 13.), b3 = vnoise(vec2(u.x * .5, u.y * 11.), 17.);
  // 大きな区画：層の向きと厚みが違う
  vec2 wq = q + (vec2(fbm(q * 2.1, 4, 23.), fbm(q * 2.1, 4, 29.)) - .47) * .55 + (vec2(fbm(q * 9., 3, 33.), fbm(q * 9., 3, 37.)) - .44) * .12;
  vec2 z = vorE(wq * vec2(1.5, 1.8) + 3., 43.);
  vec2 rz = vec2(fract(z.y * 13.7), fract(z.y * 41.3)) - .5;
  float cl = fbm(q * 3. + z.y * 7., 4, 47.);
  vec3 m = normalize(M0 + vec3(rz, 0.) * .12 + vec3(pr * ((b1 - .5) * .1 + (b2 - .5) * .1 + (b3 - .5) * .09), 0.) + vec3(cl - .47, 0, 0) * .12);
  vec3 d = outDir(p, v, m, a2, 1.56);
  float I = glowL(d, 5.) * 2.1 + glowL(d, 26.) * 3.2;
  float el = length(h.xy / uAbc.xy);
  // 色：傾きで少しずれる
  float ob = 1. - max(0., dot(uR * d, normalize(uL[0].xyz)));
  float t = .14 + .26 * fract(z.y * 7.7) + (cl - .47) * .9 + .42 * smoothstep(.74, .8, fract(z.y * 29.)) - ob * .2;
  vec3 c = labCol(clamp(t, 0., 1.));
  // 光らない所：区画の縁のぎざついた島と、筋の間
  float isl = fbm(q * vec2(3.4, 2.6) + 9., 5, 53.), dead = smoothstep(.63, .69, isl);
  dead = max(dead, 1. - smoothstep(.0, .022, z.x + (fbm(q * 13., 3, 57.) - .5) * .05));
  float str = (.3 + 1.05 * smoothstep(.15, .75, b1)) * (.6 + .7 * b2) * (.75 + .5 * b3), tw = smoothstep(.0, .2, abs(b1 - .5)) * .3 + .7;
  // 地：煙った灰色。粉のような細かなむら
  float gr = fbm(qs * 7., 5, 61.); vec3 alb = mix(vec3(.035, .036, .038), vec3(.15, .145, .125), gr * gr * 1.7) * (.8 + .4 * b2);
  // 割れ目：長くまっすぐなものと、枝分かれした細いもの
  vec2 cu = vec2(dot(qs, normalize(vec2(-.35, 1.))), dot(qs, normalize(vec2(1., .35)))); cu.y += .05 * (fbm(qs * 4., 3, 67.) - .45) + .012 * vnoise(qs * 30., 69.);
  float lj = cu.y * 3.3, id = floor(lj), fr = abs(fract(lj) - .3 - .4 * hash(vec2(id, 5.), 71.)) / 3.3;
  float c1 = (1. - smoothstep(.002, .008, fr)) * smoothstep(.35, .5, vnoise(vec2(cu.x * 1.6 + id * 7., id), 73.));
  vec2 ce = vorE((qs + .06 * vec2(vnoise(qs * 8., 75.), vnoise(qs * 8., 76.))) * mat2(.9, .43, -.43, .9) * vec2(3.2, 5.4) + 2., 79.);
  float c2 = (1. - smoothstep(.006, .03, ce.x)) * smoothstep(.44, .58, fbm(qs * 2.4 + 5., 3, 83.));
  float ck = max(c1, c2 * .8);
  vec3 col = alb * (irr(uR * n) * 1.1 + .04);
  float vis = (1. - dead) * str * tw * (1. - .85 * ck) * smoothstep(1.03, .8, el);
  col = col * (1. - .5 * min(1., I * vis)) + c * I * vis * 1.6;
  // 光らない島の中にも、青い粒がちらつく
  float sp = smoothstep(.6, .9, vnoise(q * 74., 87.) * .7 + fbm(q * 20., 3, 88.) * .5) * dead; col += labCol(fract(z.y * 5. + vnoise(q * 9., 89.)) * .5) * sp * I * .275;
  col *= 1. - .75 * ck;
  col += vec3(.2, .13, .05) * smoothstep(.55, .75, fbm(qs * 3. + 21., 4, 91.)) * c2 * irr(uR * n) * .7;
  vec3 rw = uR * (rd + 2. * cv * n);
  return col * (1. - F) + F * (studio(rw, 1.) * (1. - .5 * ck) + .03 + .06 * smoothstep(-.2, 1., rw.y));
}
#endif

#if PART >= 11
// 光が少しもぐって広がる石の明るさ：赤い光ほど深く回り込む（s は色ごとの回り込み）
vec3 softIrr(vec3 n, vec3 s){ vec3 l = uL[0].xyz, w = uR * n; return vec3(irr(normalize(w + l * s.x)), irr(normalize(w + l * s.y)), irr(normalize(w + l * s.z))); }
#endif
#if PART == 11
// ---- サンゴ：桃色の地に白が混じり、つやの下で潤んで見える。成長の跡の細い筋がかすかに並ぶ
vec3 coral(vec3 h, vec3 n, vec3 rd){
  vec3 q = h; float cv = max(0., -dot(n, rd)), F = .04 + .96 * pow(1. - cv, 5.);
  float w1 = vnoise3(q * 2.1 + 4.);
  // 成長の筋：ほぼ平行で、ゆるく波打つ
  float s = q.y * .92 + q.x * .38 + .07 * (vnoise3(q * 1.6 + 2.) - .5) + .012 * vnoise3(q * 9.);
  float ln = vnoise(vec2(s * 62., q.x * 1.6), 5.) * .6 + vnoise(vec2(s * 140., q.x * 2.6), 7.) * .4;
  // 桃色：白い所と濃い所が、ゆるい渦になって混じる
  vec3 w = q + .3 * vnoise33(q * 1.7 + 3.) + .07 * vnoise33(q * 6.);
  float sw = smoothstep(.36, .66, am3(w * vec3(1.6, 3.4, 2.) + 5.)), wh = smoothstep(.45, .85, am3(w * vec3(2.2, 3.4, 2.) + 31.));
  vec3 alb = mix(vec3(.82, .26, .2), vec3(.87, .42, .35), sw); alb = mix(alb, vec3(.93, .68, .62), wh * .7);
  // 年輪のような薄い縞
  float rg = .5 + .5 * sin((length(w.xy - vec2(.5, -.9)) + .05 * w1) * 46.); alb = mix(alb, vec3(.95, .74, .68), smoothstep(.4, 1., rg) * .08);
  alb *= .97 + .06 * ln;
  // 針の先ほどの小さなくぼみ
  vec2 pt = vec2(9.); { vec2 g = q.xy * 7. + .3, i = floor(g); for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 cc = i + vec2(a, b); float hh = hash(cc, 21.); if (hh > .84) { float d = length(cc + .5 + .9 * (vec2(hash(cc, 22.), hash(cc, 23.)) - .5) - g) / (.02 + .09 * pow((hh - .84) / .16, 3.)); if (d < pt.x) pt = vec2(d, hh); } } }
  float pit = 1. - smoothstep(.55, 1.1, pt.x); alb *= 1. - .55 * pit;
  vec3 E = softIrr(n, vec3(.55, .3, .25));
  // 縁の薄い所は光が透ける
  vec3 lo = transpose(uR) * uL[0].xyz; float rim = pow(1. - cv, 2.2), far = smoothstep(-.2, .9, dot(normalize(h.xy + 1e-4), -normalize(lo.xy + 1e-4)));
  vec3 col = alb * (E * 1.05 + .05) + vec3(1., .42, .3) * rim * (.1 + .4 * far);
  vec3 rw = uR * (rd + 2. * cv * n);
  return col * (1. - F) + F * (studio(rw, 1.) * (1. - .6 * pit) + .03 + .07 * smoothstep(-.2, 1., rw.y));
}
// ---- エンジェライト：曇った青灰の、きめの細かい石。蝋のようなやわらかい艶
vec3 angel(vec3 h, vec3 n, vec3 rd){
  vec3 q = h; float cv = max(0., -dot(n, rd)), F = .04 + .96 * pow(1. - cv, 5.);
  vec3 w = q + .22 * vnoise33(q * 1.8 + 3.) + .05 * vnoise33(q * 7.);
  float a = am3(w * 2. + 3.), b = am3(w * vec3(4., 7., 5.) + 17.), g = vnoise3(q * 60.);
  vec3 alb = mix(vec3(.135, .22, .4), vec3(.23, .34, .54), smoothstep(.2, .8, a * .75 + b * .3));
  alb = mix(alb, vec3(.38, .5, .7), smoothstep(.5, .95, b) * .35); alb *= .95 + .1 * g;
  // 白い粉のような細かな点
  { vec3 c = vor3(w * 15.); alb = mix(alb, vec3(.6, .72, .88), (1. - smoothstep(.06, .2, c.x)) * step(.62, c.z) * .5); }
  vec3 E = softIrr(n, vec3(.12, .22, .4));
  float rim = pow(1. - cv, 2.4);
  vec3 col = alb * (E * 1.12 + .05) + vec3(.2, .36, .66) * rim * .16;
  vec3 rw = uR * (rd + 2. * cv * n);
  return col * (1. - F) + F * (studio(rw, 1.25) * .55 + waxy(rw) * 1.3 + .03 + .06 * smoothstep(-.2, 1., rw.y));
}
#endif
#if PART == 12
// ---- ターコイズ：きめの細かい空色の石。割れ目と隙間を埋めた黒褐色の母岩が、網目と斑になって残る（少しくぼんで艶が弱い）
float turqM(vec2 q, out float br){
  vec2 w = q + (vec2(fbm(q * 2.4, 3, 11.), fbm(q * 2.4, 3, 17.)) - .45) * .42 + (vec2(vnoise(q * 14., 21.), vnoise(q * 14., 23.)) - .5) * .035 + (vec2(vnoise(q * 38., 25.), vnoise(q * 38., 27.)) - .5) * .012;
  vec2 a = vorE(w * vec2(2.3, 2.7) + 3.4, 31.), b = vorE(w * vec2(5.6, 6.2) + 1.7, 37.);
  float th = fbm(q * 1.9 + 4., 4, 41.), on = smoothstep(.3, .52, vnoise(q * 3.1 + 2., 43.));
  float wa = .018 + .2 * pow(smoothstep(.3, .74, th), 1.6) * (.45 + 1.1 * vnoise(q * 7.5, 45.)), l1 = (1. - smoothstep(wa * .5, wa + .025, a.x)) * mix(.7, 1., on);
  float l2 = (1. - smoothstep(.006, .034, b.x)) * smoothstep(.46, .6, vnoise(q * 2.3 + 9., 47.) * .6 + th * .5);
  // 網の太い所に、母岩の塊が溜まる
  float bl = smoothstep(.55, .6, th + .2 * vnoise(q * 11., 51.) - .6 * a.x - .05);
  br = smoothstep(.4, .7, fbm(q * 5.2 + 8., 4, 53.) + .25 * bl);
  return max(max(l1, l2 * .85), bl);
}
vec3 turq(vec3 h, vec3 n, vec3 rd){
  vec3 q = h, w = q + .2 * vnoise33(q * 1.9 + 3.);
  float a = am3(w * 1.7 + 3.), b = am3(w * vec3(5., 6., 5.) + 17.), g = vnoise3(q * 70.);
  vec3 alb = mix(vec3(.04, .43, .59), vec3(.12, .6, .68), smoothstep(.2, .75, a * .7 + b * .35));
  alb = mix(alb, vec3(.34, .75, .8), smoothstep(.52, .9, b) * .3); alb *= .95 + .1 * g;
  float br, bx, by, e = .012, mk = turqM(q.xy, br), mx = turqM(q.xy + vec2(e, 0), bx), my = turqM(q.xy + vec2(0, e), by);
  // 母岩のまわりは少し緑がかって濃い
  vec3 mc = mix(vec3(.016, .013, .011), mix(vec3(.09, .042, .014), vec3(.3, .16, .05), vnoise(q.xy * 26., 57.)), br * (.55 + .45 * vnoise(q.xy * 60., 59.)));
  alb = mix(alb, mc, mk * .96); n = normalize(n + vec3(mk - mx, mk - my, 0.) * -.07);
  float cv = max(0., -dot(n, rd)), F = .045 + .955 * pow(1. - cv, 5.); vec3 E = softIrr(n, vec3(.1, .25, .3));
  vec3 col = alb * (E * 1.2 + .05) + vec3(.1, .5, .56) * pow(1. - cv, 2.4) * .12 * (1. - mk);
  vec3 rw = uR * (rd + 2. * cv * n);
  return col * (1. - F) + F * ((studio(rw, 1.08) * .8 + waxy(rw) * .7) * (1. - .55 * mk) + .03 + .06 * smoothstep(-.2, 1., rw.y));
}
#endif

#if PART == 13
// ---- ラリマー：青く透ける石の中に、白い境目の網が奥まで壁のように続く。澄んだ芯は奥が見え、白い所は手前で光を散らす
// なめらかなボロノイ：x いちばん近い粒の占める割合（境目で 0.5、角で 0.33）、y 粒の番号、z 真ん中からの距離。dc は真ん中からの向き
vec3 cel(vec2 x, float s, float k, out vec2 dc){
  vec2 i = floor(x); float sm = 0., mx = 0., id = 0., d1 = 9.; dc = vec2(0);
  for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) { vec2 c = i + vec2(a, b), p = x - c - .5 - .82 * (vec2(hash(c, s), hash(c, s + 7.)) - .5); float d = length(p), w = exp(-k * d); sm += w; if (w > mx) { mx = w; id = hash(c, s + 3.); dc = p; d1 = d; } }
  return vec3(mx / sm, id, d1);
}
vec2 wob(vec2 q, float f, float s){ return vec2(vnoise(q * f, s), vnoise(q * f, s + 2.)) - .5; }
// 青の濃さ b（0 で白、1 で青緑、2 で深い青）から色を出す。g は緑みの強さ
vec3 seaCol(float b, float g){ return vec3(.93, 1., 1.02) * exp(-mix(vec3(2.7, .68, .3), vec3(3., .5, .52), g) * b); }
// 繊維の照り：繊維 t と直角な向きに光る
float silkHi(vec3 t, vec3 hv, float k){ float c = dot(normalize(t), hv); return exp(-c * c * k); }
vec3 larim(vec3 h, vec3 n, vec3 rd){
  float cv = max(0., -dot(n, rd)), F = .053 + .947 * pow(1. - cv, 5.); mat3 Rt = transpose(uR);
  vec3 v = refract(rd, n, 1. / 1.6), lo = Rt * uL[0].xyz, hv = normalize(refract(-lo, n, 1. / 1.6) + v), T = vec3(1), col = vec3(0); vec2 q0 = h.xy / uAbc.xy, dc, dd;
  float gz = smoothstep(.35, .7, vnoise(h.xy * 1.6 + 7., 91.)), glow = .82 + .3 * dot(h.xy, -normalize(lo.xy + 1e-4));
  // 大きな網の中の所々に、小さな網（pt）が群れる。cd は白い雲。手前の 4 層は薄く重ねて線をにじませ、奥の 2 層はぼやけた濃淡だけにして離して置く（傾けると前後にずれる）
  vec2 wa = wob(h.xy, 1.7, 11.) * .2 + wob(h.xy, 5., 15.) * .06 + wob(h.xy, 17., 19.) * .014;
  float pt = smoothstep(.42, .62, vnoise(h.xy * 2.3 + 3., 23.) * .7 + vnoise(h.xy * 5.1, 25.) * .3), cd = .55 * smoothstep(.52, .8, fbm(h.xy * vec2(1.5, 1.9) + wa * 2. + 5., 4, 27.));
  for (int i = 0; i < 6; i++) {
    float fi = float(i), far = step(4., fi), z = i < 4 ? .006 + .0075 * fi : .17 + .15 * (fi - 4.); vec3 m = h + v * z; vec2 q = (m.xy + wa) * (1. + .1 * dot(q0, q0));
    vec3 a = cel(q * 2.9 + 4.3, 31., mix(11., 4.6, far), dc), b = cel(q * 6.8 + 1.9, 37., mix(9., 4., far), dd);
    float l1 = 1. - smoothstep(.5, .9, a.x), l2 = (1. - smoothstep(.48, .92, b.x)) * pt;
    float core = pow(smoothstep(.45, 1., a.x), 1.3) * (.6 + .95 * a.y) * (1.15 - .5 * a.z) * mix(1., .35 + .95 * smoothstep(.4, 1., b.x), pt), th = .2 + 1.35 * smoothstep(.2, .8, vnoise(q * 1.7 + 9., 45.)), wh = clamp(pow(l1, 3.6 - 1.7 * th) * (.38 + .75 * th) + pow(l2, 2.) * .42 + cd, 0., 1.) * mix(1., .45, far), tip = smoothstep(.47, .36, a.x);
    float an = atan(dc.y, dc.x), fr = vnoise(vec2(an * 7., a.z * 2. + a.y * 40.), 41.) * .6 + vnoise(vec2(an * 19., a.z * 3. + a.y * 40.), 43.) * .4, sh = silkHi(vec3(dc / max(a.z, .05), .5), hv, 7.) * fr * (1. - wh) * (1. - far);
    float op = i == 5 ? 1. : mix(mix(.07, .3, wh), mix(.3, .6, wh), far);
    col += T * op * (seaCol(mix(core * (1.15 + .6 * far) + .1, mix(.2, 0., max(tip, cd)), wh * (1. - .3 * far)), gz * .35) * (1. - .12 * far) + vec3(.35, .8, .95) * sh * .5); T *= 1. - op;
  }
  vec3 E = softIrr(n, vec3(.2, .42, .5)); col *= glow * (1. + .95 * smoothstep(.3, .9, col.r));
  col = col * (E * 1.3 + .08) + col * vec3(.25, .75, .85) * pow(1. - cv, 2.) * .35;
  vec3 rw = uR * (rd + 2. * cv * n);
  return col * (1. - F) + F * (studio(rw, 1.) + .03 + .06 * smoothstep(-.2, 1., rw.y));
}
#endif

#if PART == 14
// ---- インカローズ：薔薇色の層が何重にも重なる。層の境目は小さな丸い山が並んで波打ち、白い層が細く挟まる
vec3 rhodo(vec3 h, vec3 n, vec3 rd){
  float cv = max(0., -dot(n, rd)), F = .053 + .947 * pow(1. - cv, 5.);
  vec3 v = refract(rd, n, 1. / 1.65); vec2 q = (h + v * .02).xy;
  // 層は少し傾いて、ゆるくうねる
  vec2 u = mat2(.97, .24, -.24, .97) * q; float x = u.x, s = u.y + .2 * (fbm(u * vec2(1.1, .6) + 3., 3, 9.) - .45) + .06 * sin(u.x * 2.3 + 1.);
  // 小さな山の並び（層をまたいで少しずつ形が変わる）
  float c1 = vor(vec2(x * 8., s * 2.2) + 5., 11.).x, c2 = vor(vec2(x * 21., s * 4.) + 9., 13.).x;
  s += .075 * c1 + .034 * c2 + .008 * vnoise(vec2(x * 70., s * 9.), 15.);
  // 層の並び：太い層・細い層・糸のような層
  float b1 = vnoise(vec2(s * 7.5, .5), 21.), b2 = vnoise(vec2(s * 19., 2.5), 23.), b3 = vnoise(vec2(s * 47., 4.5), 25.);
  float fb = vnoise(vec2(x * 62., s * 13.), 27.) * .5 + vnoise(vec2(x * 130., s * 30.), 29.) * .5;
  vec3 deep = vec3(.46, .02, .066), rose = vec3(.76, .115, .205), pink = vec3(.88, .37, .43), wht = vec3(.93, .8, .75);
  float t = b1 * .5 + b2 * .34 + b3 * .16 + (fb - .5) * .05;
  vec3 alb = mix(deep, rose, smoothstep(.22, .48, t)); alb = mix(alb, pink, smoothstep(.48, .72, t));
  float l1 = smoothstep(.62, .74, b2) * smoothstep(.36, .56, b1 + (b3 - .5) * .3), l2 = smoothstep(.8, .88, b3) * smoothstep(.4, .6, b1);
  alb = mix(alb, wht, clamp(l1 * .92 + l2 * .5, 0., 1.) * (.82 + .3 * fb));
  // 白くにごった雲と、細かな割れ
  alb = mix(alb, pink, smoothstep(.6, .85, fbm(q * 3.4 + 31., 4, 33.)) * .35);
  vec2 ck = vorE(q * vec2(3.4, 2.6) + .1 * vec2(vnoise(q * 9., 35.), vnoise(q * 9., 36.)), 37.); alb *= 1. - .3 * (1. - smoothstep(.003, .016, ck.x)) * smoothstep(.55, .7, vnoise(q * 2.2 + 5., 39.));
  vec3 gz = vor(q * vec2(17., 15.) + .5 * vec2(vnoise(q * 14., 41.), vnoise(q * 14., 43.)), 45.); float gr = vnoise(q * 5. + 3., 47.);
  alb *= .8 + .22 * gz.z + .2 * gr; alb = mix(alb, pink, smoothstep(.72, .95, gz.z) * .16);
  alb *= .96 + .08 * fb;
  vec3 E = softIrr(n, vec3(.5, .2, .22)), lo = transpose(uR) * uL[0].xyz; float far = smoothstep(-.2, .9, dot(normalize(h.xy + 1e-4), -normalize(lo.xy + 1e-4)));
  vec3 col = alb * (E * 1.12 + .05) + vec3(1., .22, .25) * pow(1. - cv, 2.2) * (.06 + .26 * far);
  vec3 rw = uR * (rd + 2. * cv * n);
  return col * (1. - F) + F * (studio(rw, 1.) + .03 + .06 * smoothstep(-.2, 1., rw.y));
}
#endif

#if PART == 15
// ---- マラカイト：丸い塊がいくつも育って重なった層。深い緑の細い縞が、目玉と流れる帯になる
float malF(vec3 w){
  float d = 9.;
  for (int i = 0; i < 9; i++) {
    vec3 a = rnd3(float(i) + 5.), c = normalize(a - .5) * (.72 + .2 * fract(a.x * 7.)); float s = .8 + .7 * fract(a.y * 9.);
    // 正面に大小 2 つ、下に 1 つ。残りは裏と縁に寄せる
    if (i == 0) { c = vec3(-.24, .02, .86); s = .92; } else if (i == 1) { c = vec3(.55, .56, .44); s = 1.25; } else if (i == 2) { c = vec3(.1, -.88, .1); s = 1.05; }
    else { c.z = -abs(c.z) - .1; c = normalize(c) * .8; s = min(s, 1.15); }
    d = min(d, length(w - c) * s + .1 * fract(a.z * 5.));
  }
  return d;
}
vec3 mala(vec3 h, vec3 n, vec3 rd){
  vec3 q = h; float cv = max(0., -dot(n, rd)), F = .07 + .93 * pow(1. - cv, 5.);
  vec3 w = q + .3 * vnoise33(q * 1.5 + 7.) + .09 * vnoise33(q * 4.1 + 3.) + .016 * vnoise33(q * 13.);
  float z = malF(w) * 1.35 + .4;
  // 縞の並び：太い帯の中に、細い帯と糸のような線が入る
  float b1 = vnoise(vec2(z * 6.5, 1.5), 11.), b2 = vnoise(vec2(z * 17., 3.5), 13.), b3 = vnoise(vec2(z * 43., 5.5), 15.), b4 = vnoise(vec2(z * 96., 7.5), 17.);
  float t = b1 * .36 + b2 * .32 + b3 * .22 + b4 * .1; t = .5 + (t - .5) * 1.3;
  // 繊維のむら：縞に直角に走る、ごく細い筋
  float fb = vnoise3(q * 60.) * .5 + vnoise3(q * 26. + 9.) * .5;
  vec3 c0 = vec3(.002, .03, .02), c1 = vec3(.006, .12, .065), c2 = vec3(.022, .3, .16), c3 = vec3(.16, .56, .36);
  vec3 alb = mix(c0, c1, smoothstep(.26, .4, t)); alb = mix(alb, c2, smoothstep(.42, .56, t)); alb = mix(alb, c3, smoothstep(.6, .74, t));
  // 明るい糸のような線と、暗い細い線
  alb = mix(alb, c3 * 1.1, smoothstep(.76, .86, b3) * .5); alb = mix(alb, c0, smoothstep(.8, .9, b4) * .35 + (1. - smoothstep(.1, .2, b2)) * .5);
  alb *= .88 + .24 * fb;
  // 絹のような照り：縞ごとに繊維の向きが違い、明るさが少しずつ変わる
  vec3 rw = uR * (rd + 2. * cv * n); float sk = pow(max(0., dot(normalize(uR * n + .35 * (vec3(b2, b3, b1) - .5)), normalize(uL[0].xyz + vec3(0, 0, 1.)))), 9.);
  vec3 col = alb * (softIrr(n, vec3(.05, .18, .1)) * 1.15 + .05) + alb * sk * .55;
  return col * (1. - F) + F * (studio(rw, 1.) + .025 + .05 * smoothstep(-.2, 1., rw.y));
}
#endif
#if PART == 1
// ---- スター（ルビー・サファイア）：針のような細い結晶が 3 方向にそろって並び、中へ入った光を細い帯にして返す。帯が 3 本重なって 6 本の筋になる。
// 筋が見えるのは、入った光の向きと見る向きの中間が、針と直角になる所。だから星は照明に付いて動き、回すと石の上をすべる
// 針の並ぶ面（正面に置いたとき、こちらを向く）
const vec3 STAR_X = vec3(.9356, -.0196, -.3525), STAR_Y = vec3(0., .9985, -.0556);
const float STAR_A = .04;
const vec3 STAR_L = normalize(vec3(-.05, .24, 1.));
// 中の絹のような濁り：六角形に並ぶ成長の帯と、3 方向の細い筋
float silkD(vec3 p, out float zone){
  vec2 q = vec2(dot(p, STAR_X), dot(p, STAR_Y)) + vec2(.12, -.09) + .05 * vec2(vnoise3(p * 3.), vnoise3(p * 3. + 9.)); float hd = 0., st = 0.;
  for (int k = 0; k < 3; k++) { float a = float(k) * 1.0472 + STAR_A; vec2 d = vec2(cos(a), sin(a)), e = vec2(-d.y, d.x); hd = max(hd, abs(dot(q, e) + .1 * d.x)); st += vnoise(vec2(dot(q, e) * 85., dot(q, d) * 5. + p.z * 9.), 3. + float(k)); }
  zone = smoothstep(.42, .62, vnoise(vec2(hd * 13., 1.5), 11.) * .65 + vnoise(vec2(hd * 34., 3.5), 13.) * .35) * smoothstep(.3, .6, vnoise3(p * 1.5 + 5.));
  zone *= .55 + .45 * am3(p * 4. + 9.);
  return (.55 + .5 * am3(p * 2.3 + 3.)) * (.55 + 1.5 * zone) * (.4 + .4 * st);
}
vec3 star(vec3 h, vec3 n, vec3 rd){
  bool rb = uKind == 14; mat3 Rt = transpose(uR); vec3 a2 = uAbc * uAbc, L = Rt * STAR_L, lo = Rt * uL[0].xyz;
  float cv = max(0., -dot(n, rd)), F = .077 + .923 * pow(1. - cv, 5.); vec3 v = refract(rd, n, 1. / 1.77);
  bool flt = uAbc.z < .79, bot = flt && h.z < 1e-4;
  float t1 = exitLen(h, v, a2); if (flt && v.z < -.001) t1 = min(t1, max(0., -h.z / v.z));
  // 地の色：吸う強さ sg・濁りの色 fc・濁りの濃さ hz
  vec3 sg = rb ? vec3(.12, 2.1, 1.25) : vec3(1.5, 1., .6), fc = rb ? vec3(.95, .16, .36) : vec3(.3, .4, .58); const float hz = 1.05;
  vec3 li = normalize(lo * .6 + L * .4), T = vec3(1), col = vec3(0); if (bot) li.z = abs(li.z); const int N = 12; float ds = t1 / float(N), zn;
  for (int i = 0; i < N; i++) {
    vec3 m = h + v * ds * (float(i) + .5); float den = hz * silkD(m, zn), dl = exitLen(m, li, a2), tr = exp(-den * ds);
    vec3 lit = exp(-(sg * .55 + den * .15) * dl) * (.16 + 1.1 * pow(smoothstep(-.75, 1., dot(m / uAbc, -li)), 1.6)) + .02;
    col += T * (1. - tr) * fc * lit * 1.5; T *= tr * exp(-sg * ds);
  }
  float z0, k0 = silkD(h + v * .03, z0); col *= .74 + .3 * k0; col += fc * z0 * k0 * .05;
  // 奥の面から戻る光
  vec2 pe = (h + v * t1).xy / uAbc.xy; col += T * exp(-sg * .5) * (.05 + .5 * exp(-dot(pe + li.xy * .5, pe + li.xy * .5) / .3)) * (1. - .7 * smoothstep(.6, 1., length(pe)));
  // 星：浅い所から少し奥まで、4 つの深さで足す
  float st = 0., co = 0.;
  for (int j = 0; j < 4; j++) {
    vec3 p = h + v * (.02 + .045 * float(j)), n2 = bot ? n : normalize(p / a2); float cl = dot(n2, L); if (cl <= 0.) continue;
    vec3 s3 = refract(-L, n2, 1. / 1.77) + v; vec2 s = vec2(dot(s3, STAR_X), dot(s3, STAR_Y)), ps = vec2(dot(p, STAR_X), dot(p, STAR_Y)); float z2, sk = silkD(p, z2), g = (1. - fres(cl, 1.77)) * sqrt(cl) * (.45 + .6 * sk);
    s += .022 * (vec2(vnoise3(p * 5. + 3.), vnoise3(p * 5. + 13.)) - .5);
    for (int k = 0; k < 3; k++) {
      float a = float(k) * 1.0472 + STAR_A + 1.5708; vec2 d = vec2(cos(a), sin(a)), e = vec2(-d.y, d.x); float f = dot(s, d), w = .008 + .006 * exp(-dot(s, s) * 7.);
      float nd = .55 + .9 * vnoise(vec2(dot(ps, e) * 9., dot(ps, d) * 95.) + float(j) * 5., 31. + float(k));
      st += (exp(-f * f / (w * w)) + .13 * exp(-abs(f) / (w * 4.))) * g * nd * (.35 + .65 * exp(-dot(s, s) * 1.6));
    }
    co += exp(-dot(s, s) / .0035) * g + .12 * exp(-dot(s, s) / .02) * g + .075 * exp(-dot(s, s) / .16) * g * sk;
  }
  if (bot) { st *= .15; co *= .15; }
  col += (rb ? vec3(1., .86, .9) : vec3(.9, .95, 1.)) * (st * .58 + co * .26);
  // 縁に回り込む光
  col += fc * pow(1. - cv, 2.5) * (rb ? .3 : .16);
  vec3 rw = uR * (rd + 2. * cv * n);
  float sp = exp((dot(rw, STAR_L) - 1.) / .0004) * 12.;
  return col * (1. - F) + F * (studio(rw, .8) * .75 + sp + .03 + .06 * smoothstep(-.2, 1., rw.y));
}
#endif
#if PART == 6
// ---- オブシディアン（虹黒曜石）：光をほとんど通さない黒いガラスの中に、薄い流れの層が重なる。層の膜で跳ね返った光が虹の輪になる
const vec3 OB_M = vec3(.15, .08, 1.);
// 流れた跡の層の高さ：ほぼ平らで、ゆるく波打つ。ドームで切ると輪の模様になる
float obLay(vec3 p){ return dot(p, OB_M) + .19 * (vnoise3(p * vec3(1.5, 1.9, 1.) + 5.) - .5) + .05 * (vnoise3(p * vec3(4., 5., 2.) + 31.) - .5); }
// 層で跳ね返って外へ出る光（k1 広い艶・k2 鋭い艶）。中で全部跳ね返る角度に近づくほど、なめらかに消す
float obGlow(vec3 p, vec3 v, vec3 m, vec3 a2, vec2 k, vec2 w){
  vec3 r = reflect(v, m); float t = exitLen(p, r, a2); vec3 q = normalize((p + r * t) / a2), g = r - q * dot(r, q);
  float s = dot(g, g) * 1.49 * 1.49, f = 1. - smoothstep(.35, .97, s); if (f <= 0.) return 0.;
  vec3 od = g * 1.49 + q * sqrt(max(0., 1. - s)); return f * (glowL(od, k.x) * w.x + glowL(od, k.y) * w.y);
}
// 薄い膜の色：厚さ t（nm）の層で跳ね返る光が、波長ごとに強めあう・弱めあう
vec3 obFilm(float t){ vec3 a = 6.2832 * 1.5 * t / vec3(625., 535., 452.); vec3 s = .5 - .5 * cos(2. * a); return s * s; }
// 1 枚の層の帯の色と明るさ（s は層の高さ）。広い帯の色がゆっくり移り、その中に細い筋が何本も入る
vec4 obBand(float s, float cv){
  float b = vnoise(vec2(s * 11., 3.5), 5.), f = vnoise(vec2(s * 46., 1.5), 9.), g = vnoise(vec2(s * 150., 2.5), 13.), k = vnoise(vec2(s * 21., 8.5), 27.);
  float t = 268. + 128. * sin(s * 21. + 2.2 * b - 1.15) + 30. * (f - .5);
  vec3 c = obFilm(t * (.8 + .2 * cv)); c = mix(c, vec3(dot(c, vec3(.33))), .16) * vec3(1., .95, 1.08);
  return vec4(c, (.22 + .78 * smoothstep(.25, .68, f)) * (.6 + .4 * g) * (.04 + .96 * smoothstep(.34, .56, k)));
}
vec3 obRainbow(vec3 h, vec3 v, vec3 a2, float cv){
  vec3 T = vec3(1), col = vec3(0); const int N = 6;
  for (int i = 0; i < N; i++) {
    float d = .003 + .02 * float(i); vec3 p = h + v * d; vec4 c = obBand(obLay(p), cv);
    vec3 m = normalize(M0 + vec3(vnoise3(p * 2.1 + 60.) - .5, vnoise3(p * 2.1 + 80.) - .5, 0.) * .42 + vec3(p.xy * .34, 0.));
    // 絹のような細かな光の粒
    float vel = .8 + .4 * vnoise(p.xy * vec2(70., 150.) + float(i) * 9.1, 3.);
    col += T * c.rgb * c.a * vel * (obGlow(p, v, m, a2, vec2(3.2, 11.), vec2(.24, .72)) + .012);
    T *= exp(-vec3(5., 6., 7.) * .02) * (1. - .22 * c.a);
  }
  return col * 1.1;
}
vec3 obsi(vec3 h, vec3 n, vec3 rd){
  mat3 Rt = transpose(uR); vec3 a2 = uAbc * uAbc; float cv = max(0., -dot(n, rd)), F = .039 + .961 * pow(1. - cv, 5.);
  vec3 v = refract(rd, n, 1. / 1.49), lo = Rt * uL[0].xyz; float t1 = innerLen(h, v, a2);
  // 黒いガラス：薄い縁だけ、裏へ回った光が煙った茶色に透ける
  vec2 e = h.xy / uAbc.xy; float el = length(e), opp = clamp(dot(e, -normalize(lo.xy + 1e-4)) / max(el, .01) * .5 + .5, 0., 1.);
  vec3 col = vec3(.0035, .003, .004) * irr(uR * n) + exp(-vec3(5.5, 8.5, 12.) * (t1 + .1)) * vec3(.55, .34, .2) * (.06 + .5 * pow(opp, 3.)) * smoothstep(.55, 1., el);
  col += obRainbow(h, v, a2, cv);
  vec3 rw = uR * (rd + 2. * cv * n);
  return col * (1. - F) + F * (studio(rw, 1.) + .03 + .07 * smoothstep(-.2, 1., rw.y));
}
#endif
vec4 cab(vec3 ro, vec3 rd){
  vec3 a2 = uAbc * uAbc;
  float qa = dot(rd * rd, 1. / a2), qb = 2. * dot(ro * rd, 1. / a2), qc = dot(ro * ro, 1. / a2) - 1.;
  float disc = qb * qb - 4. * qa * qc; if (disc < 0.) return vec4(0);
  float t = (-qb - sqrt(disc)) / (2. * qa); vec3 h = ro + rd * t, n;
  // 球と、厚い石（両面に星が出るスター・オブ・インディア）は裏まで丸い
  if (h.z < 0. && uAbc.z < .79) {
    // 裏から見たとき：平らに磨いた底の面
    if (rd.z <= 0.) return vec4(0);
    h = ro + rd * (-ro.z / rd.z);
    if (dot(h.xy * h.xy, 1. / a2.xy) > 1.) return vec4(0);
    n = vec3(0, 0, -1);
  } else n = normalize(h / a2);
#if PART == 2
  return vec4(amber(h, n, rd), 1.);
#elif PART == 3
  return vec4(jasper(h, n, rd), 1.);
#elif PART == 4
  return vec4(jade(h, n, rd), 1.);
#elif PART == 8
  return vec4(opal(h, n, rd), 1.);
#elif PART == 9
  return vec4(moon(h, n, rd), 1.);
#elif PART == 10
  return vec4(labra(h, n, rd), 1.);
#elif PART == 11
  return vec4(uKind == 7 ? coral(h, n, rd) : angel(h, n, rd), 1.);
#elif PART == 12
  return vec4(turq(h, n, rd), 1.);
#elif PART == 13
  return vec4(larim(h, n, rd), 1.);
#elif PART == 14
  return vec4(rhodo(h, n, rd), 1.);
#elif PART == 6
  return vec4(obsi(h, n, rd), 1.);
#elif PART == 15
  return vec4(mala(h, n, rd), 1.);
#elif PART == 1
  return vec4(star(h, n, rd), 1.);
#endif
}

// ---- 石炭：かたまりの面を、地層に沿った段々に欠けさせる
const mat3 BED = mat3(.93, .28, .24, -.33, .92, .2, -.165, -.265, .95);
// 割れた大きな面に、不揃いなかけらの段と、地層の細い筋を彫る。id はかけらの番号、ed は縁までの近さ、rec は欠けた深さ
float coalD(vec3 p, out float id, out float ed, out float rec){
  float se = 0.; for (int i = 0; i < 24; i++) { if (i >= uN) break; se += exp(45. * (dot(uP[i].xyz, p) - uP[i].w)); } float d = log(se) / 45.;
  vec3 b = BED * p, w = b + .07 * vnoise33(p * 3.) + .02 * vnoise33(p * 11.);
  vec3 f = vec3(3.7, 8., 3.7), x = w * f, ic = floor(x), pc = vec3(0); float d1 = 9., d2 = 9.; id = 0.;
  for (int a = -1; a <= 1; a++) for (int e = -1; e <= 1; e++) for (int c = -1; c <= 1; c++) { vec3 cc = ic + vec3(a, e, c), pp = cc + vec3(hash3(cc), hash3(cc + 31.), hash3(cc + 71.)); float dd = length(pp - x); if (dd < d1) { d2 = d1; d1 = dd; pc = cc; } else if (dd < d2) d2 = dd; }
  id = hash3(pc + 113.); ed = (d2 - d1) / f.x;
  vec3 tl = vec3(hash3(pc + 5.), hash3(pc + 15.), hash3(pc + 25.)) - .5;
  // つるりと割れた所と、細かく崩れた所がある
  float am = mix(.22, 1., smoothstep(.36, .6, vnoise3(p * 1.7 + 6.)));
  rec = am * (.1 * id * id + dot(x - pc - .5, tl) * .062 + .025);
  float y = b.y * 17. + 2. * vnoise3(p * 3. + 8.), ly = hash(vec2(floor(y), 3.), 7.);
  rec += .012 * am * ly * smoothstep(.0, .25, fract(y));
  rec = max(rec, 0.) + .006 * vnoise3(p * 24.);
  return d + rec;
}
vec4 coalRock(vec3 ro, vec3 rd, float t, float tout){
  float id, ed, rec, d = 0., tp = t; bool got = false;
  for (int i = 0; i < 48; i++) { d = coalD(ro + rd * t, id, ed, rec); if (d < 1e-3) { got = true; break; } tp = t; t += clamp(d * .6, .004, .035); if (t > tout) break; }
  if (!got) return vec4(0);
  for (int i = 0; i < 5; i++) { float tm = .5 * (tp + t); if (coalD(ro + rd * tm, id, ed, rec) < 1e-3) t = tm; else tp = tm; }
  vec3 p = ro + rd * t; vec2 e = vec2(2.5e-3, -2.5e-3); float i2, e2, r2;
  vec3 n = normalize(e.xyy * coalD(p + e.xyy, i2, e2, r2) + e.yyx * coalD(p + e.yyx, i2, e2, r2) + e.yxy * coalD(p + e.yxy, i2, e2, r2) + e.xxx * coalD(p + e.xxx, i2, e2, r2));
  coalD(p, id, ed, rec); if (dot(n, rd) > -.05) n = normalize(n - rd * (dot(n, rd) + .08));
  float lh = vnoise(vec2((BED * p).y * 5., 1.), 13.);
  // 層によって、つやのある炭と、くすんだ炭がある
  float bright = smoothstep(.4, .5, lh + .35 * (vnoise3(p * 4.) - .5));
  // つやのある面は貝殻のように割れて、ゆるく波打つ。くすんだ面はざらつく
  vec3 oc = p - (vec3(fract(id * 13.1), fract(id * 71.7), fract(id * 29.3)) - .5) * .9; float rp = length(oc);
  vec3 nn = n + .26 * vnoise33(p * 5. + id * 9.) + .09 * oc / rp * sin(rp * 55.) * smoothstep(.35, .7, vnoise3(p * 3. + 30.)) + (1. - bright) * (.4 * vnoise33(p * 19.) + .25 * vnoise33(p * 50.)) + .05 * vnoise33(p * 30.);
  nn = normalize(nn); float ci = max(-dot(nn, rd), .02), F = fres(ci, 1.85);
  vec3 rw = uR * (rd + 2. * ci * nn);
  // 奥に引っ込んだ面ほど暗い
  float ao = exp(-rec * 13.) * (.72 + .28 * smoothstep(0., .02, ed));
  float sp = mix(waxy(rw) * .5, studio(rw, 1.7) * 2.6 + waxy(rw) * .7, bright) + .12 + 1.1 * smoothstep(-.1, 1., rw.y) + .9 * smoothstep(.3, 1., rw.x) + .5 * smoothstep(.3, 1., -rw.x);
  vec3 tint = vec3(.9, .95, 1.06);
  vec3 col = tint * F * sp * mix(.3, 1.15, bright) * ao + vec3(.011, .0115, .0135) * irr(uR * nn) * ao;
  // 欠けた縁と、砂のような粒の細かなきらめき
  vec3 gc = floor(p * 60.); float gh = hash3(gc) * smoothstep(.5, .2, length(fract(p * 60.) - .5)); if (gh > mix(.9, .78, exp(-ed / .012))) { vec3 fn = normalize(n + (vec3(hash3(gc + 7.), hash3(gc + 13.), hash3(gc + 19.)) - .5) * 1.4); col += tint * studio(uR * reflect(rd, fn), 1.5) * .09 * ao; }
  return vec4(col, 1.);
}

#if PART == 17
// 乳白の雲：もやの濃淡と、細い筋（治った割れ目に並んだ、液体の小さな粒）
float mkCloud(vec3 m){ vec3 w = m + .22 * vnoise33(m * 1.9 + 4.); return am3(w * vec3(3.4, 2.3, 3.4) + 9.); }
float mkVeil(vec3 m, float s){ float a = vnoise3(m * vec3(2.6, 1.7, 2.6) + s), k = 1. - abs(2. * a - 1.); return pow(k, 22.) * smoothstep(.3, .75, vnoise3(m * 17. + s)); }
// ---- ミルキークオーツ（結晶・カット石）：平らな面で囲まれた石の中を、雲で散りながら進む。kind 0 水晶ポイント、1 カット石
float mkDepth(vec3 m){ float d = 9.; for (int i = 0; i < 112; i++) { if (i >= uN) break; d = min(d, uP[i].w - dot(uP[i].xyz, m)); } return d; }
float mkExit(vec3 m, vec3 d, out int ni){ float t = 9.; ni = 0; for (int i = 0; i < 112; i++) { if (i >= uN) break; float dn = dot(uP[i].xyz, d); if (dn <= 1e-6) continue; float s = (uP[i].w - dot(uP[i].xyz, m)) / dn; if (s < t) { t = s; ni = i; } } return max(t, 0.); }
float mkDen(vec3 m){
  float c = mkCloud(m);
  if (uKind == 1) return .3 + .75 * smoothstep(.35, .8, c) + 2. * mkVeil(m, 13.);
  // 根元ほど濃く、先は透明。成長の跡（ファントム）が、先の形のまま中に残る
  float y = m.y + .55 * (c - .5), dp = mkDepth(m), base = smoothstep(.42, -.72, y); base *= base;
  float tip = 9.; for (int i = 1; i < 12; i += 2) tip = min(tip, uP[i].w - dot(uP[i].xyz, m));
  float ph = exp(-pow((tip - .2) / .016, 2.)) * .8 + exp(-pow((tip - .37) / .03, 2.)) * 1.3;
  return .03 + base * (.6 + 7. * smoothstep(.36, .74, c) * (.45 + 1.1 * vnoise3(m * vec3(7., 3.2, 7.) + 40.))) * smoothstep(-.02, .2, dp) + ph * 1.5 * smoothstep(.3, .62, vnoise3(m * 6. + 3.)) * smoothstep(.0, .06, dp) + (1.1 + 3. * base) * mkVeil(m * .7, 7.);
}
vec4 milk(vec3 ro, vec3 rd){
  float tin = -1e9, tout = 1e9; int ni = -1;
  for (int i = 0; i < 112; i++) { if (i >= uN) break; vec4 q = uP[i]; float dn = dot(q.xyz, rd), s = q.w - dot(q.xyz, ro);
    if (abs(dn) < 1e-9) { if (s < 0.) return vec4(0); continue; }
    float t = s / dn; if (dn < 0.) { if (t > tin) { tin = t; ni = i; } } else tout = min(tout, t); }
  if (tin > tout || ni < 0) return vec4(0);
  vec3 h = ro + rd * tin, n = uP[ni].xyz, n0 = n; bool cutS = uKind == 1; float rough = 0.;
  // 稜の近さ（いちばん近い、となりの面までの距離）
  float eg = 9.; for (int i = 0; i < 112; i++) { if (i >= uN) break; if (i != ni) eg = min(eg, (uP[i].w - dot(uP[i].xyz, h)) / max(.25, length(cross(uP[i].xyz, n)))); }
  if (!cutS) {
    // 柱の面の横すじ（条線）と、折れた根元のざらつき
    if (abs(n.y) < .15) n = normalize(n + vec3(0, .2 * (vnoise(vec2(h.y * 40., float(ni) + .5), 3.) - .5) + .12 * (vnoise(vec2(h.y * 105., float(ni) + .5), 5.) - .5), 0));
    else if (n.y < -.5) { n = normalize(n + .9 * vnoise33(h * 9.) + .5 * vnoise33(h * 23.)); rough = 1.; }
    else n = normalize(n + .035 * vnoise33(h * 7. + 2.));
    if (dot(n, rd) > -.02) n = n0;
  }
  mat3 Rt = transpose(uR); float cv = max(1e-3, -dot(n, rd)), F = fres(cv, 1.544); vec3 lo = Rt * uL[0].xyz, lb = Rt * normalize(vec3(.35, -.5, -.6));
  vec3 d = refract(rd, n, 1. / 1.544), p = h - n0 * 1e-4, T = vec3(1), col = vec3(0);
  // 細かな粒は青い光をよく散らす：正面は青白く、抜けてきた光は淡いオレンジになる
  vec3 ex = cutS ? vec3(.7, 1., 1.5) : vec3(.92, 1., 1.1), sc = cutS ? vec3(.74, .88, 1.14) : vec3(.97, .985, 1.03);
  for (int b = 0; b < 7; b++) {
    int k; float t = mkExit(p, d, k); int K = b < 2 ? 6 : 2; float ds = t / float(K);
    for (int i = 0; i < 6; i++) {
      if (i >= K) break; vec3 m = p + d * ds * (float(i) + .5); float den = mkDen(m); int j; float l1 = mkExit(m, lo, j), l2 = mkExit(m, lb, j);
      vec3 lit = 1.12 * exp(-ex * den * .42 * l1) + vec3(.5, .47, .43) * exp(-ex * den * .34 * l2) + .1;
      vec3 tr = exp(-ex * den * ds); col += T * (1. - tr) * sc * lit * (cutS ? .43 : .7); T *= tr;
    }
    vec3 q = p + d * t, m2 = uP[k].xyz; if (!cutS && m2.y < -.5) { col += T * vec3(.5, .5, .52) * .55 * irr(uR * -m2 * .3 + vec3(0, 0, .7)) * .3; break; }
    float ci = dot(m2, d), F2 = fres(ci, 1. / 1.544);
    if (F2 < 1.) { vec3 od = refract(d, -m2, 1.544); col += T * (1. - F2) * env(uR * od) * (cutS ? .62 : .72); }
    T *= F2; if (max(T.r, T.b) < .015) break;
    d = reflect(d, m2); p = q - m2 * 1e-4;
  }
  if (!cutS) { float fl = irr(uR * n); col *= .5 + .72 * clamp(fl, 0., 1.4); }
  // 稜は少し丸く、白く光る
  float ed = 1. - smoothstep(.0, cutS ? .006 : .013, eg); col = mix(col, vec3(.8, .82, .86) * (.12 + .3 * irr(uR * normalize(n0 + vec3(0, 0, .001)))), ed * (cutS ? .25 : .55));
  if (rough > 0.) return vec4(col * .8 + vec3(.2) * irr(uR * n) * .3, 1.);
  vec3 rw = uR * (rd + 2. * cv * n);
  return vec4(col * (1. - F) + F * ((cutS ? env(rw) * flagF(rw) : studio(rw, 1.1)) + .04 + .1 * smoothstep(-.2, 1., rw.y)), 1.);
}
#endif
#if PART == 7 || PART == 18
// 平らな面で囲まれた石に当てる。n0 は面の向き、ni は面の番号
bool hitCut(vec3 ro, vec3 rd, out vec3 h, out vec3 n0, out int ni){
  float tin = -1e9, tout = 1e9; ni = -1;
  for (int i = 0; i < 112; i++) { if (i >= uN) break; vec4 q = uP[i]; float dn = dot(q.xyz, rd), s = q.w - dot(q.xyz, ro);
    if (abs(dn) < 1e-9) { if (s < 0.) return false; continue; }
    float t = s / dn; if (dn < 0.) { if (t > tin) { tin = t; ni = i; } } else tout = min(tout, t); }
  if (tin > tout || ni < 0) return false;
  h = ro + rd * tin; n0 = uP[ni].xyz; return true;
}
// 部屋の映り込み：大きな窓が石の手前の左上にある。窓の中も場所で明るさが違うので、面ごとに白さが分かれる
float roomL(vec3 rw){
  vec2 q = vec2(rw.x + .42 * rw.y, rw.y - .3 * rw.x);
  float win = smoothstep(.3, .4, rw.y) * smoothstep(-1.02, -.9, q.x + .1) * smoothstep(.4, .26, q.x) * smoothstep(.985, .93, rw.y);
  return smoothstep(-.12, .2, rw.z) * win * max(.5, 6.8 - 7.2 * abs(q.y - .62) - 3.6 * abs(q.x + .22));
}
#endif
#if PART == 18
// ---- 黒玉（ジェット）：木が炭になった真っ黒な石。やわらかく、鏡のように磨ける
vec4 jet(vec3 ro, vec3 rd){
  vec3 h, n0; int ni; if (!hitCut(ro, rd, h, n0, ni)) return vec4(0);
  // 手で磨いた面は、ほんの少しふくらんで波打つ。面の中で映り込みがなめらかに移る
  float id = hash(vec2(float(ni), 3.), 7.); vec3 n = n0;
  if (n0.z > .02) n = normalize(n0 + .16 * normalize(vec3(h.xy, h.z + .35)));
  n = normalize(n + .014 * vnoise33(h * 2.6 + id * 30.));
  float cv = max(.02, -dot(n, rd)), F = fres(cv, 1.66); vec3 rw = uR * (rd + 2. * cv * n);
  vec3 col = vec3(.0022, .002, .0021) * irr(uR * n);
  // 暗い側にも、かすかな映り込みで面の向きの違いが残る。外を向いた縁の面ほど強くして、黒い背景でも輪郭が消えないようにする
  float dim = .24 * (.15 + 1.1 * smoothstep(.1, .95, rw.y) * smoothstep(-.6, .4, rw.z) + .9 * smoothstep(.55, .95, rw.x) + .5 * smoothstep(.6, 1., -rw.x));
  dim += 1.9 * pow(1. - cv, 1.6) * smoothstep(.1, -.75, rw.y - .25 * rw.x) * smoothstep(-.75, .35, rw.z);
  col += F * (studio(rw, 1.5) * 1.15 + roomL(rw) * 1.1 + dim) * vec3(.985, 1., 1.03);
  return vec4(col, 1.);
}
#endif
vec4 facet(vec3 ro, vec3 rd){
  float tin = -1e9, tout = 1e9; int ni = -1;
  for (int i = 0; i < 112; i++) { if (i >= uN) break; vec4 q = uP[i]; float dn = dot(q.xyz, rd), dist = q.w - dot(q.xyz, ro);
    if (abs(dn) < 1e-9) { if (dist < 0.) return vec4(0); continue; }
    float t = dist / dn; if (dn < 0.) { if (t > tin) { tin = t; ni = i; } } else tout = min(tout, t); }
  if (tin > tout || ni < 0) return vec4(0);
  return coalRock(ro, rd, tin, tout);
}

// ---- 御影石：結晶がすき間なく噛み合った石
vec3 granite(vec3 p, vec3 n, vec3 rd){
  // s の倍率で結晶の細かさが決まる
  vec3 s = p * 2.4, w = s + .045 * vnoise33(s * 7.) + .03 * vnoise33(s * 19. + 5.);
  // 大きな長石 → あいだを埋める石英と斜長石 → 縁に群れる黒雲母、の順に重ねる
  vec3 g = vor3(w * 4.4 + 11.); float id = g.z, ed = g.y - g.x; int k = id < .52 ? 1 : id < .72 ? 0 : 2;
  vec3 g2 = vor3(w * 8.6 + 37.); if (g2.z < .34) { id = fract(g2.z * 17.3); ed = g2.y - g2.x; k = g2.z < .22 ? 2 : 1; }
  float cl = smoothstep(.36, .6, vnoise3(s * 2.7 + 50.) * .6 + vnoise3(s * 6. + 60.) * .4);
  vec3 g3 = vor3(w * 12.5 + .8 * vnoise33(s * 15.) + 73.); if (g3.z < mix(.03, .26, cl)) { id = fract(g3.z * 31.7); ed = g3.y - g3.x; k = 3; }
  vec3 g4 = vor3(w * 27. + 91.); if (g4.z < .035 && k != 3) { id = fract(g4.z * 71.); ed = g4.y - g4.x; k = 3; }
  vec3 cr = normalize(vec3(fract(id * 13.1), fract(id * 71.7), fract(id * 29.3)) - .5), alb, col; float cv = max(0., -dot(n, rd));
  float bd = smoothstep(0., .09, ed), gr = vnoise3(p * 60.);
  vec3 v = refract(rd, n, 1. / 1.55); float E = irr(uR * n), sheen = 0.;
  if (k < 2) {
    // 長石：劈開の細い筋と、向きが合うと面で光る結晶
    float la = .5 + .5 * sin(dot(p, cr) * 130. + vnoise3(p * 9.) * 3.), cd = vnoise3(p * 16. + id * 40.);
    vec3 a = k == 0 ? vec3(.6, .56, .5) : vec3(.84, .83, .8);
    alb = a * (.78 + .3 * id + .16 * (cd - .5) + .07 * la * smoothstep(.4, .7, cd)) * (.93 + .14 * gr); alb = mix(alb, vec3(.86, .74, .66), k == 0 ? smoothstep(.62, .85, cd) * .4 : 0.);
    sheen = .10;
  } else if (k == 2) {
    // 石英：透ける灰色。少し奥の割れ目が見える
    vec3 d = p + v * .07; float cr2 = pow(1. - abs(2. * am3(d * 9. + id * 20.) - 1.), 12.), dp = vnoise3(d * 5. + id * 9.);
    alb = vec3(.36, .37, .39) * (.55 + .75 * dp) + vec3(.35) * cr2 * .5; bd = mix(1., bd, .6); sheen = .03;
  } else {
    // 黒雲母：重なった薄片
    float la = .5 + .5 * sin(dot(p, cr) * 190.); alb = mix(vec3(.012, .011, .012), vec3(.05, .04, .034), la * gr); sheen = .16;
  }
  alb *= mix(k == 3 ? 1. : .8, 1., bd);
  float F = .045 + .955 * pow(1. - cv, 5.); vec3 rw = uR * (rd + 2. * cv * n);
  col = alb * (E * 1.1 + .05) * (1. - F);
  // 結晶の面で返る光
  vec3 fn = normalize(n + cr * (k == 3 ? 1.1 : .7)); if (dot(fn, n) > 0.) col += (k == 3 ? vec3(.95, .9, .8) : alb + .2) * studio(uR * reflect(rd, fn), 1.5) * sheen * (.5 + gr);
  return col + F * (studio(rw, 1.) * vec3(1., .99, .97) + .03 + .07 * smoothstep(-.2, 1., rw.y));
}

// ---- 丸く磨いた石（タンブル）：でこぼこの楕円体を少しずつ進んで探す
float sdTumble(vec3 p){
  vec3 r = vec3(1., .8, .56);
  float k0 = length(p / r), k1 = length(p / (r * r));
  return k0 * (k0 - 1.) / k1 + (vnoise3(p * 1.5 + 3.) - .5) * .17 + (vnoise3(p * 3.3 + 9.) - .5) * .05;
}
#if PART == 7
// ---- 御影石のカット：平らな面に磨いた石。模様は丸石と同じ
vec4 granCut(vec3 ro, vec3 rd){
  vec3 h, n0; int ni; if (!hitCut(ro, rd, h, n0, ni)) return vec4(0);
  float id = hash(vec2(float(ni), 3.), 7.); vec3 n = normalize(n0 + .012 * vnoise33(h * 3. + id * 30.));
  vec3 rw = uR * reflect(rd, n), nw = uR * n; float F = fres(max(.02, -dot(n, rd)), 1.55);
  // 平らな面は、向きごとに光の当たり方がはっきり分かれる
  vec3 c = granite(h, n, rd) * (.3 + .9 * pow(max(0., dot(nw, normalize(vec3(-.5, .5, .7)))), 1.5) + .26 * max(0., dot(nw, normalize(vec3(.85, .2, .4)))));
  c += F * roomL(rw) * .42;
  return vec4(c, 1.);
}
#endif
vec4 tumble(vec3 ro, vec3 rd){
  float b = dot(ro, rd), c = dot(ro, ro) - 1.44, disc = b * b - c; if (disc < 0.) return vec4(0);
  float t = -b - sqrt(disc), tend = -b + sqrt(disc); bool got = false;
  for (int i = 0; i < 90; i++) { float d = sdTumble(ro + rd * t); if (d < 3e-4) { got = true; break; } t += d * .75; if (t > tend) break; }
  if (!got) return vec4(0);
  vec3 p = ro + rd * t; vec2 e = vec2(1e-3, -1e-3);
  vec3 n = normalize(e.xyy * sdTumble(p + e.xyy) + e.yyx * sdTumble(p + e.yyx) + e.yxy * sdTumble(p + e.yxy) + e.xxx * sdTumble(p + e.xxx));
  return vec4(granite(p, n, rd), 1.);
}

#if PART == 16
// ---- ムガル・エメラルド：彫りのある厚い板。彫りの深さは地図（mughal-art.js。R 表・G 表のぼかし・B 裏・A 裏のぼかし）から読む
uniform highp sampler2D uMap;
// 縮めて描くときの粗さは自分で決める（分かれ道の中では、端末が自動で決める値が乱れるため）
vec4 carveAt(vec2 u){ return textureLod(uMap, u, max(0., log2(665. * uSpan / (min(uRes.x, uRes.y) * float(uSS))))); }
float smax(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }
// 上から見た輪郭：角を落とした長方形。縁はゆるく波打ち、四辺の真ん中に留め具の出っ張りがある
float sdOut(vec2 p){
  vec2 q = abs(p); q.x += .009 * cos(p.y * 9.4 + .6); q.y += .009 * cos(p.x * 9.4 + .4);
  vec2 e = q - vec2(.695, .925); float b = min(max(e.x, e.y), 0.) + length(max(e, 0.)) - .045;
  return smax(b, dot(q, vec2(.7071)) - 1.06, .05);
}
float sdSlab(vec3 p){
  float o = sdOut(p.xy), z = p.z, dome = .07 * dot(p.xy, p.xy);
  float d = smax(o, max(.6 * o + .8 * (z - .2) + .066, .66 * o + .75 * (-z - .2 + dome) + .07), .02);
  d = smax(d, max(z - .2, -z - .2 + dome), .012);
  vec2 q = abs(p.xy);
  float lug = min(max(q.x - .768, q.y - .062), max(q.x - .062, q.y - .995));
  return min(d, max(lug, abs(z + .01) - .085));
}
vec3 slabN(vec3 p){ vec2 e = vec2(2e-3, -2e-3); return normalize(e.xyy * sdSlab(p + e.xyy) + e.yyx * sdSlab(p + e.yyx) + e.yxy * sdSlab(p + e.yxy) + e.xxx * sdSlab(p + e.xxx)); }
// 彫りをのせた面の向き。g は溝の深さ（0〜1）、sh は溝のまわりの陰
vec3 carved(vec3 p, vec3 n, out float g, out float sh){
  if (abs(n.z) > .86) {
    vec2 u = p.xy / vec2(1.54, 2.) + .5, e = vec2(1.4 / 512., 1.4 / 665.); bool f = n.z > 0.;
    vec4 c = carveAt(u), x1 = carveAt(u + vec2(e.x, 0)), x0 = carveAt(u - vec2(e.x, 0)), y1 = carveAt(u + vec2(0, e.y)), y0 = carveAt(u - vec2(0, e.y));
    g = f ? c.r : c.b; sh = f ? c.g : c.a;
    vec2 d = (f ? vec2(x1.r - x0.r, y1.r - y0.r) : vec2(x1.b - x0.b, y1.b - y0.b)) + .8 * (f ? vec2(x1.g - x0.g, y1.g - y0.g) : vec2(x1.a - x0.a, y1.a - y0.a));
    return normalize(n + vec3(d * (f ? .95 : .95), 0));
  }
  // 縁：斜めに交わる格子の彫り
  vec3 t = normalize(cross(vec3(0, 0, 1), n)), b = cross(n, t); float u = dot(p, t), v = dot(p, b), w = 9.5; vec2 s = vec2(u + v, u - v) * w * 6.2832, k = sin(s);
  vec2 c = smoothstep(.6, 1., cos(s)); g = max(c.x, c.y) * .8; sh = g * .7;
  return normalize(n - .42 * (k.x * (t + b) + k.y * (t - b)));
}
// 石の後ろから来る光（薄い所と裏の彫りが透けて見える）
float behind(vec3 w){ return .07 + 1.25 * pow(max(0., dot(w, normalize(vec3(-.38, .5, -.78)))), 5.) + .55 * pow(max(0., dot(w, normalize(vec3(.6, -.35, -.72)))), 6.) + .2 * smoothstep(-.2, 1., w.y); }
vec4 slab(vec3 ro, vec3 rd){
  float b = dot(ro, rd), c = dot(ro, ro) - 1.35, disc = b * b - c; if (disc < 0.) return vec4(0);
  float t = -b - sqrt(disc), tend = -b + sqrt(disc); bool got = false;
  for (int i = 0; i < 80; i++) { float d = sdSlab(ro + rd * t); if (d < 4e-4) { got = true; break; } t += d * .92; if (t > tend) break; }
  if (!got) return vec4(0);
  vec3 p = ro + rd * t, n0 = slabN(p); float g, sh; vec3 n = carved(p, n0, g, sh);
  float cv = max(-dot(n, rd), .03), F = fres(cv, 1.58);
  vec3 v = refract(rd, n, 1. / 1.58), q = p - n0 * .006; float T1 = 0.;
  for (int i = 0; i < 26; i++) { float d = -sdSlab(q + v * T1); if (d < 1e-3) break; T1 += d; }
  vec3 T = vec3(1), col = vec3(0), lo = normalize(transpose(uR) * vec3(-.5, .52, .7)); const int N = 9;
  for (int i = 0; i < N; i++) {
    float ds = T1 / float(N); vec3 m = q + v * ds * (float(i) + .5);
    // 中の傷と曇り（ジャルダン）：もやもやした雲と、細い筋
    vec3 w = m + .16 * vnoise33(m * 2.7 + 4.); float a = am3(w * vec3(4.2, 4.2, 5.) + 11.), ve = pow(1. - abs(2. * vnoise3(w * vec3(5., 7., 6.) + 31.) - 1.), 9.);
    float den = .5 + 3.9 * smoothstep(.42, .74, a) + 3.6 * ve;
    float dk = smoothstep(.5, .74, am3(w * vec3(5.5, 4., 4.5) + 47.)), st = smoothstep(.5, .8, vnoise3(w * 7. + 71.)) * exp(-14. * pow(min(length(abs(m.xy) - vec2(.77, 0)), length(abs(m.xy) - vec2(0, .99))), 1.6)) + .22 * smoothstep(.66, .85, vnoise3(w * 6. + 9.));
    // 色の濃い所・薄い所と、割れ目に染みた褐色
    vec3 sg = mix(vec3(4.5, 1.2, 3.1) * (.4 + 1.1 * (1. - a) + 2.6 * dk), vec3(3.4, 2.4, 8.), st * .8);
    float dl = max(0., -sdSlab(m)); dl = min(dl * 1.7 + .02, .5);
    vec3 fc = mix(mix(vec3(.02, .2, .1), vec3(.34, .58, .38), smoothstep(.42, .78, a)), vec3(.3, .33, .06), st * .6);
    vec3 lit = (.95 * exp(-sg * dl) + .16) * (.8 + .35 * dot(m, lo));
    float tr = exp(-den * ds); col += T * (1. - tr) * fc * lit; T *= tr * exp(-sg * ds);
  }
  // 出口の面：彫りの向きで、後ろの光が集まる所と陰る所ができる
  vec3 pe = q + v * T1, ne = slabN(pe); float g2, s2; vec3 n2 = carved(pe, ne, g2, s2); if (dot(n2, v) < .02) n2 = ne;
  float F2 = fres(max(dot(n2, v), .02), 1. / 1.58); vec3 vo = refract(v, -n2, 1.58);
  float bl = F2 < 1. ? (1. - F2) * behind(uR * vo) : 0.;
  col += T * vec3(.9, 1., .92) * (bl + F2 * .28 * irr(uR * reflect(v, -n2)) * .5 + g2 * .5);
  // 溝の中はつや消しで、白っぽく見える
  bool bk = n0.z < -.86;
  col = mix(col * (1. - (bk ? .72 : .5) * sh), (bk ? mix(vec3(.17, .42, .27), vec3(.42, .68, .5), smoothstep(.6, .95, g)) : vec3(.014, .1, .055)) * (.25 + .95 * irr(uR * n)), g * (bk ? .72 : .78));
  vec3 rw = uR * (rd + 2. * cv * n);
  float sp = studio(rw, 1.25) * mix(1., .35, g) + .05 + .22 * smoothstep(-.1, 1., rw.y);
  return vec4(col * (1. - F) + F * sp * vec3(.96, 1., .97), 1.);
}
#endif

vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec3 srgb(vec3 c){ return mix(12.92 * c, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }

void main(){
  vec3 acc = vec3(0); float cov = 0.;
  mat3 Rt = transpose(uR);
  for (int sy = 0; sy < 2; sy++) for (int sx = 0; sx < 2; sx++) {
    if (sx >= uSS || sy >= uSS) continue;
    vec2 px = gl_FragCoord.xy + (vec2(sx, sy) + .5) / float(uSS) - .5;
    vec2 uv = (px / uRes * 2. - 1.) * uSpan * uRes / min(uRes.x, uRes.y);
    vec3 ro = Rt * vec3(uv, 10.), rd = Rt * vec3(0, 0, -1);
    vec3 c; bool hit;
#if PART == 0
    // 透明な石は近くから見る（目の位置から広がる光線）。面ごとに見る向きが少しずつ変わり、ファイアの中で色が移ろう
    // 表の面で跳ね返る光だけは、遠くから見た向きで求める（テーブルに照明が大きく映り込まないように）
    vec3 rr = rd;
    if (uPersp > 0.) { ro = Rt * vec3(0, 0, 1. / uPersp); rd = Rt * normalize(vec3(uv * uPersp, -1.)); }
    // 波長ごとに屈折率が少し違う（コーシーの式）ので、出ていく向きがずれて虹色に分かれる（ファイア）。
    // 点ごとに波長を少しずらして、細かく描くほど色がなめらかにつながる
    c = vec3(0); vec3 ws = vec3(0); float j = (float(sy * uSS + sx) + .5) / float(uSS * uSS);
    for (int w = 0; w < 16; w++) {
      if (w >= uNW) break;
      float s = (float(w) + j) / float(uNW), lm = (700. - 300. * s) * .001;
      vec3 wc = wlRGB(s);
      c += trace(ro, rd, rr, uCau.x + uCau.y / (lm * lm), hit) * wc; ws += wc;
      if (!hit) break;
    }
    if (!hit) continue;
    c /= ws;
#else
#if PART == 5
    vec4 r = facet(ro, rd);
#elif PART == 7
    vec4 r = uKind == 0 ? tumble(ro, rd) : granCut(ro, rd);
#elif PART == 16
    vec4 r = slab(ro, rd);
#elif PART == 17
    vec4 r = milk(ro, rd);
#elif PART == 18
    vec4 r = jet(ro, rd);
#else
    vec4 r = cab(ro, rd);
#endif
    if (r.a < .5) continue;
    c = r.rgb;
#endif
    acc += srgb(aces(c * uExp)); cov += 1.;
  }
  float n = float(uSS * uSS);
  o = vec4(acc / n, cov / n);
}`;
// 仕上げ：明るいところのにじみと十字のきらめき（前の結果は α を掛けた色）
const FS_POST = `#version 300 es
precision highp float;
out vec4 o; uniform sampler2D uT; uniform vec2 uRes; uniform float uBloom, uStar;
float lum(vec3 c){ return dot(c, vec3(.2126, .7152, .0722)); }
vec3 br(vec2 uv, float th){ vec4 c = texture(uT, uv); return c.rgb * smoothstep(th, 1., lum(c.rgb)); }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes; vec4 c = texture(uT, uv);
  vec3 bl = vec3(0); float ws = 0.;
  for (int r = 1; r <= 4; r++) for (int a = 0; a < 8; a++) {
    float rad = float(r * r) * 1.6 * min(uRes.x, uRes.y) / 520., an = float(a) * .785398 + float(r) * .37;
    float w = 1. / float(r); bl += br(uv + vec2(cos(an), sin(an)) * rad / uRes, .86) * w; ws += w;
  }
  bl /= ws;
  vec3 st = vec3(0); float L = min(uRes.x, uRes.y) / 520.;
  for (int k = 1; k <= 16; k++) {
    float w = pow(1. - float(k) / 17., 2.); vec2 dx = vec2(float(k) * 2.2 * L, 0) / uRes, dy = vec2(0, float(k) * 2.2 * L) / uRes;
    st += (br(uv + dx, .975) + br(uv - dx, .975) + br(uv + dy, .975) + br(uv - dy, .975)) * w;
  }
  vec3 add = bl * uBloom * 1.1 + st * uStar * .1;
  vec3 col = c.rgb + add;
  float a = clamp(max(c.a + lum(add) * 1.2, max(col.r, max(col.g, col.b))), 0., 1.);
  o = vec4(min(col, vec3(a)), a);
}`;

// 宝石ごとの形・色・照明を、光線追跡のプログラムに送る（uni は uniform の場所。砂場も使う）
const envOf = (g) => ENVS[g.env] || (g.mode === 'cab' || g.mode === 'tumble' || g.mode === 'slab' || g.mode === 'milk' || g.mode === 'jet' ? ENV_CAB : ENV_FACET);
// 照明の向きと明るさ（[x, y, z, 明るさ] を 24 個）。R で向きを回す
function lightsOn(g, R) {
  const L = new Float32Array(24 * 4);
  envOf(g).L.forEach((l, i) => { const d = R ? [0, 1, 2].map((r) => R[r] * l.dir[0] + R[3 + r] * l.dir[1] + R[6 + r] * l.dir[2]) : l.dir; L.set([...d, l.I], i * 4); });
  return L;
}
export function applyLook(gl, uni, id) {
  const g = GEM_LOOK[id] || GEM_LOOK.ruby, E = envOf(g);
  const Lc = new Float32Array(24 * 2);
  E.L.forEach((l, i) => Lc.set([l.c0, l.c1], i * 2));
  gl.uniform4fv(uni.uL, lightsOn(g));
  gl.uniform2fv(uni.uLc, Lc);
  gl.uniform1i(uni.uNL, E.L.length);
  const fill = g.fill || 1;
  gl.uniform4f(uni.uEnv, E.sky0 * fill, E.sky1 * fill, E.floor * fill, 0);
  gl.uniform2f(uni.uHead, Math.cos(E.head * D2R), Math.cos(E.head * 1.4 * D2R));
  // 表の面の反射に掛ける黒い板の広さ（度。0 なら掛けない）
  const flag = typeof window !== 'undefined' && window.__gemFlag != null ? window.__gemFlag : g.flag != null ? g.flag : E.flag || 0;
  gl.uniform2f(uni.uFlag, flag ? Math.cos(flag * D2R) : 2, flag ? Math.cos(flag * 1.3 * D2R) : 2);
  gl.uniform1i(uni.uKind, g.kind || 0);
  if (CUTS[g.cut]) {
    const P = CUTS[g.cut]().filter((p) => p.every(Number.isFinite));
    const arr = new Float32Array(112 * 4);
    P.slice(0, 112).forEach((p, i) => arr.set(p, i * 4));
    gl.uniform4fv(uni.uP, arr);
    gl.uniform1i(uni.uN, Math.min(112, P.length));
  }
  gl.uniform1f(uni.uSheen, g.sheen == null ? 1 : g.sheen);
  if (g.mode === 'trace') {
    const s = sigmaOf(g.t, g.d);
    gl.uniform3fv(uni.uSig, s);
    gl.uniform3fv(uni.uSig2, g.bi ? sigmaOf(g.bi, g.d) : s);
    gl.uniform1f(uni.uBiOn, g.bi ? 1 : 0);
    gl.uniform1f(uni.uBiAt, 0.25);
    gl.uniform3fv(uni.uPleo, g.pleo ? sigmaOf(g.pleo, g.d) : s);
    gl.uniform1f(uni.uPleoOn, g.pleo ? 1 : 0);
    gl.uniform2fv(uni.uCau, cauchy(g, g.fire == null ? 1.6 : g.fire));
  } else {
    gl.uniform3fv(uni.uAbc, g.abc || (g.cut === 'cab' ? [0.92, 0.92, 0.62] : g.cut === 'sphere' ? [0.9, 0.9, 0.9] : [1.0, 0.76, 0.62]));
    gl.uniform3f(uni.uIor, g.ri, g.ri, g.ri);
  }
  return g;
}

// ---------------------------------------------------------------- 描く道具（キャンバス 1 枚に 1 つ）
const UNIFORMS = ['uFlag', 'uRes', 'uSpan', 'uExp', 'uR', 'uKind', 'uSS', 'uP', 'uN', 'uIor', 'uCau', 'uNW', 'uPersp', 'uSig', 'uSig2', 'uPleo', 'uPleoOn', 'uBiOn', 'uBiAt', 'uAbc', 'uL', 'uLc', 'uNL', 'uEnv', 'uHead', 'uSheen'];

// 彫りの地図を 2 番目のテクスチャに置く（1 番目は仕上げで使う）
function carveTex(gl, prog) {
  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, MAP_W, MAP_H, 0, gl.RGBA, gl.UNSIGNED_BYTE, mughalMap());
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.activeTexture(gl.TEXTURE0);
  gl.useProgram(prog);
  gl.uniform1i(gl.getUniformLocation(prog, 'uMap'), 1);
}

function createRenderer(canvas, id) {
  // 描けなかったときの手がかり（作れなかった理由・失った理由のメッセージ）
  let why = '';
  canvas.addEventListener('webglcontextcreationerror', (e) => { why = e.statusMessage || ''; });
  canvas.addEventListener('webglcontextlost', (e) => { why = why || e.statusMessage || 'lost'; });
  const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false, alpha: true, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) { glNote('context', `why=${why} ${ctxInfo()}`); return null; }
  const lost0 = gl.isContextLost();
  const compile = (s, type) => {
    const sh = gl.createShader(type);
    gl.shaderSource(sh, s);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(sh));
    return sh;
  };
  const link = (fs) => {
    const p = gl.createProgram();
    gl.attachShader(p, compile(VS, gl.VERTEX_SHADER));
    gl.attachShader(p, compile(fs, gl.FRAGMENT_SHADER));
    gl.bindAttribLocation(p, 0, 'a');
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };
  // 石の描き方ごとのプログラム（番号 → { prog, uni }）。はじめて出すときに作る
  const parts = {};
  const pick = (g) => {
    const k = partOf(g);
    if (parts[k]) return parts[k];
    const p = link(fsStone(k)), u = {};
    for (const n of UNIFORMS) u[n] = gl.getUniformLocation(p, n);
    if (k === 16) carveTex(gl, p);
    return (parts[k] = { prog: p, uni: u });
  };
  // 小さい方（にじみ）から作る。どこで失ったかを記録に残す
  let prog, uni, post, step = 'post';
  const t0 = performance.now();
  try {
    post = link(FS_POST);
    step = 'trace';
    ({ prog, uni } = pick(GEM_LOOK[id] || GEM_LOOK.ruby));
  } catch (e) {
    console.warn('gem-gl', e);
    if (gl.isContextLost()) {
      glNote('lost-at-start', `step=${step} ms=${Math.round(performance.now() - t0)} lost0=${lost0 ? 1 : 0} why=${why} fails=${fails} ${ctxInfo()}`);
      return null;
    }
    if (step === 'post') shaderBad = true; else badParts.add(partOf(GEM_LOOK[id] || GEM_LOOK.ruby));
    glNote('shader', `${id} ${e && e.message}`);
    return null;
  }
  const upost = {};
  for (const n of ['uT', 'uRes', 'uBloom', 'uStar']) upost[n] = gl.getUniformLocation(post, n);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = gl.createTexture(), fbo = gl.createFramebuffer();
  let texW = 0, texH = 0, look = null;

  // 宝石を切り替えたときに、形・色・照明を送る。描けない石なら false
  const load = (gem) => {
    const g = GEM_LOOK[gem] || GEM_LOOK.ruby;
    try { ({ prog, uni } = pick(g)); } catch (e) {
      console.warn('gem-gl', e);
      if (!gl.isContextLost()) { badParts.add(partOf(g)); glNote('shader', `${gem} ${e && e.message}`); }
      return false;
    }
    gl.useProgram(prog);
    look = applyLook(gl, uni, gem);
    return true;
  };

  // W×W（o.h があれば W×H）で描く。rockT・rockS は置いた向きからのずれ（度）
  // o（鑑賞画面）：yaw・pitch は画面の縦軸・横軸まわりの回転（度）、zoom は拡大の倍率、exp・fire・glint は明るさ・ファイア・きらめき、
  // h は縦の大きさ（宝石は短い辺に合わせて写る）。省くと石ごとの値（アイコンと同じ見た目）。sec は変色する石の色の時刻（秒。0 は昼の光）
  const draw = (W, rockT = 0, rockS = 0, ss = 1, o = null, sec = 0) => {
    const g = look;
    const H = o && o.h ? o.h : W;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    if (texW !== W || texH !== H) {
      texW = W;
      texH = H;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    }
    const clear = g.mode === 'trace';
    const tilt = (g.tilt0 != null ? g.tilt0 : clear || g.mode === 'facet' ? 12 : 18) + rockT;
    const spin = (g.spin0 != null ? g.spin0 : PORTRAIT.includes(g.cut) ? 90 : 0) + rockS;
    const exp = o && o.exp != null ? o.exp : g.exp || 1.2;
    const glint = o && o.glint != null ? o.glint : GLINT;
    gl.useProgram(prog);
    if (clear) {
      gl.uniform2fv(uni.uCau, cauchy(g, o && o.fire != null ? o.fire : g.fire == null ? 1.6 : g.fire));
      gl.uniform1i(uni.uNW, o && o.nw ? o.nw : NW);
      if (g.shift) { const [s, p] = shiftAt(g, sec); gl.uniform3fv(uni.uSig, s); gl.uniform3fv(uni.uPleo, p); }
      gl.uniform1f(uni.uPersp, o && o.persp != null ? o.persp : PERSP);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.viewport(0, 0, W, H);
    gl.uniform2f(uni.uRes, W, H);
    gl.uniform1f(uni.uSpan, o && o.zoom ? SPAN / o.zoom : SPAN);
    gl.uniform1f(uni.uExp, clear ? exp : exp / 1.2);
    const [fy, fp] = g.face || [0, 0];
    // o.mat：向きをそのまま渡す（装備品の台座に合わせて描くとき。tools/gear/bake.js）
    gl.uniformMatrix3fv(uni.uR, false, o && o.mat ? o.mat : o || g.face ? viewMat(fy + (o && o.yaw || 0), fp + (o && o.pitch || 0), rotMat(tilt, spin)) : rotMat(tilt, spin));
    gl.uniform1i(uni.uSS, ss);
    // o.light：照明の向きを回す（列優先の行列。見る角度で光る石を、台座で傾けても光らせるとき）
    if (o && o.light) gl.uniform4fv(uni.uL, lightsOn(g, o.light));
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // にじみと十字：カットした石は強め、丸い石は弱め
    const cutStone = clear || g.mode === 'facet';
    gl.useProgram(post);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(upost.uT, 0);
    gl.uniform2f(upost.uRes, W, H);
    gl.uniform1f(upost.uBloom, glint * (cutStone ? 1 : 0.5));
    gl.uniform1f(upost.uStar, cutStone ? glint : 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return { gl, load, draw };
}

// 屈折率の波長による違い（コーシーの式 n = A + B / λ²、λ は µm）。disp は B 線（686.7nm）と G 線（430.8nm）の差で、
// それに fire を掛けて強める。ior は黄の光（589nm）あたりの値
function cauchy(g, fire) {
  const d = g.disp * fire, B = d / (1 / 0.4308 ** 2 - 1 / 0.6867 ** 2);
  return [g.ior - B / 0.589 ** 2, B];
}

// 縦軸まわりに spin、そのあと手前へ tilt（物体 → 画面）。列優先で渡す
function rotMat(tiltDeg, spinDeg) {
  const t = tiltDeg * D2R, s = spinDeg * D2R, ct = Math.cos(t), st = Math.sin(t), cs = Math.cos(s), ss = Math.sin(s);
  return new Float32Array([cs, ss * ct, ss * st, -ss, cs * ct, cs * st, 0, -st, ct]);
}

// 置いた向き M のあと、画面の縦軸まわりに yaw（右へ）、横軸まわりに pitch（下へ）回す。列優先
function viewMat(yawDeg, pitchDeg, M) {
  const y = yawDeg * D2R, p = pitchDeg * D2R, cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p);
  // V = Rx(p)·Ry(y)（行優先で書く）
  const V = [cy, 0, sy, -sp * -sy, cp, -sp * cy, cp * -sy, sp, cp * cy];
  const out = new Float32Array(9);
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) out[c * 3 + r] = V[r * 3] * M[c * 3] + V[r * 3 + 1] * M[c * 3 + 1] + V[r * 3 + 2] * M[c * 3 + 2];
  return out;
}

// ---------------------------------------------------------------- その場で描く宝石
// 画像（img）の横にキャンバスを置き、最初の 1 枚が描けたら画像と入れ替える。キャンバスと WebGL は
// アプリ全体で 1 つを使い回す（iOS は作り捨てたものもしばらく数えるため）。画像が画面から外れたら止める。
// WebGL が使えない・失われたときは画像のまま
let live = null;
let broken = false;
// WebGL を作れなかったとき：少し待ってからもう一度試す（iPhone は一時的に作れないことがある）
let retryAt = 0, fails = 0;
// 作れないのが GIVE_UP 回続くか、この起動で LOSS_MAX 回失ったら、次に開くまで画像のままにする
// （iPhone は GPU が壊れた状態になると作り直しても失うだけで、試し続けると GPU に負担をかけ続けるため）
const GIVE_UP = 4, LOSS_MAX = 3;
let losses = 0, gaveUp = false;
const giveUp = (why) => { gaveUp = true; glNote('give-up', `${why} ${ctxInfo()}`); };

// 失われたら画像に戻し、少し待って作り直す
function lostLive() {
  glNote('lost', ctxInfo());
  // 裏に回っている間・戻った直後に失うのは iPhone ではふつうのことなので数えない
  const bg = document.hidden || performance.now() - visAt < 3000;
  if (!bg && ++losses >= LOSS_MAX) { dropLive(); giveUp(`losses=${losses}`); return; }
  const back = live && live.img;
  const backId = live && live.id;
  const backCtl = live && live.ctl;
  dropLive();
  if (back && back.isConnected) setTimeout(() => { if (back.isConnected) mountLiveGem(back, backId, backCtl); }, 500);
}

function dropLive() {
  if (!live) return;
  if (live.raf) cancelAnimationFrame(live.raf);
  if (live.img) live.img.hidden = false;
  live.canvas.remove();
  // 失った WebGL はもう使わない。キャンバスの画素を手放す（失ったあとに戻るかは記録で見る）
  live.canvas.width = live.canvas.height = 1;
  live = null;
}

function stopLive() {
  if (!live) return;
  if (live.raf) cancelAnimationFrame(live.raf);
  live.raf = 0;
  if (live.img) live.img.hidden = false;
  live.img = null;
  live.canvas.remove();
}

function tick(now) {
  const L = live;
  if (!L) return;
  L.raf = 0;
  if (!L.img || !L.img.isConnected) { stopLive(); return; }
  // 失われたのに知らせが来ないことがある（裏に回っている間など）。画像に戻して作り直す
  if (L.r.gl.isContextLost()) { lostLive(); return; }
  L.raf = requestAnimationFrame(tick);
  const gap = now - L.seen;
  L.seen = now;
  if (document.hidden || now - L.last < near30(gap)) return;
  // 鑑賞画面（ctl）：動いていないあいだは描かない。止まったら 1 度だけ細かく描く
  const f = L.ctl && L.shown ? L.ctl.frame(now) : null;
  if (L.ctl && L.shown && !f) { L.last = 0; return; }
  // 遅ければ解像度を下げ、速ければ 4 点で滑らかに
  if (L.last) {
    const dt = now - L.last;
    if (dt > 60) { L.slow++; L.fast = 0; } else if (dt < 40) { L.fast++; L.slow = 0; }
    // 動いている宝石は 1 画素 1 点のまま（4 点に上げると、iPhone の GPU に重い描画を続けて WebGL を失いやすい）。
    // フレームの間隔は CPU 側の時間で、GPU が詰まり始めても速く見えるので、画質を上げる判断には使わない
    if (L.slow > 5) { L.scale = Math.max(0.5, L.scale - 0.15); L.slow = 0; }
    if (L.fast > 60) { L.scale = Math.min(1, L.scale + 0.1); L.fast = 0; }
  }
  const dt = L.last ? Math.round(now - L.last) : 0;
  L.last = now;
  const box = L.shown ? L.canvas : L.img;
  const css = box.clientWidth;
  if (!css) return;
  const still = f && f.still;
  const k = Math.min(2, window.devicePixelRatio || 1) * (still ? 1 : L.scale);
  const W = Math.max(48, Math.round(css * k));
  if (L.ctl) {
    // 鑑賞画面は置き場所いっぱいの長方形に描く
    const v = f || L.ctl.frame(now, true);
    v.o.h = Math.max(48, Math.round((box.clientHeight || css) * k));
    // 止まったときだけ 4 点で細かく描く。ただし 1 回で描く点の数が STILL_MAX を超える大きさなら 1 点のまま
    // （鑑賞画面は大きく、1 回の描画が長すぎると GPU が止まったとみなされて WebGL を失う）
    const ss = still && L.scale >= 1 && W * v.o.h * 4 <= STILL_MAX ? 2 : 1;
    drew = { id: L.id, W, H: v.o.h, ss, scale: L.scale, dt };
    L.r.draw(W, v.rockT, v.rockS, ss, v.o, v.sec);
    if (still) L.last = 0;
  } else {
    // 出たときは画像と同じ真っ直ぐの向き（0）から揺れ始める（はじめの描画に時間がかかっても、進んだ向きから出ないように、描いた分だけ進める）。最初に揺れる向きは L.dir（mountLiveGem で決める）
    drew = { id: L.id, W, H: W, ss: 1, scale: L.scale, dt };
    const t = L.t = L.shown ? L.t + Math.min(0.1, dt / 1000) : 0;
    const rt = 10 * Math.sin(t * 0.9) * L.dir[0], rs = 14 * Math.sin(t * 0.6) * L.dir[1];
    if (GEM_LOOK[L.id].stand) L.r.draw(W, 0, 0, 1, { yaw: rs * 1.6, pitch: rt * 0.8 });
    else L.r.draw(W, rt, rs, 1, null, t);
  }
  if (!L.shown) {
    L.shown = true;
    L.canvas.hidden = false;
    L.img.hidden = true;
  }
}

// img（書き出した画像）の宝石を、その場で描く宝石に置き換える。
// ctl（鑑賞画面）：ctl.frame(now, force) が描く値 { rockT, rockS, o, sec, still } を返す（描かなくてよいときは null。force なら必ず返す）。
// 別の img に付け直すと外れる
// 鑑賞画面で止まったときに 4 点で描いてよい、1 回の点の数の上限（約 640×640 画素ぶん）
const STILL_MAX = 640 * 640 * 4;
export function mountLiveGem(img, gem, ctl = null) {
  const id = faceId(gem);
  if (broken || gaveUp || !img || !GEM_LOOK[id] || badParts.has(partOf(GEM_LOOK[id]))) return;
  if (!live && performance.now() < retryAt) {
    setTimeout(() => { if (img.isConnected && !live) mountLiveGem(img, gem, ctl); }, retryAt - performance.now() + 50);
    return;
  }
  // 低負荷モード（html.lite）では、鑑賞モード（ctl）以外はその場で描かず画像のまま
  if (!ctl && document.documentElement.classList.contains('lite')) return;
  if (!live) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    // 画面に置いてから WebGL を作る（隠したまま。描けたら tick で画像と入れ替える）
    canvas.hidden = true;
    img.after(canvas);
    const r = createRenderer(canvas, id);
    if (!r) {
      canvas.remove();
      canvas.width = canvas.height = 1;
      if (shaderBad) { broken = true; return; }
      if (badParts.has(partOf(GEM_LOOK[id]))) return;
      if (++fails >= GIVE_UP) { giveUp(`fails=${fails}`); return; }
      // 3 秒・6 秒・12 秒と間をあけて、画像が画面にある間は試し直す
      const wait = 3000 * 2 ** (fails - 1);
      retryAt = performance.now() + wait;
      setTimeout(() => { if (img.isConnected && !live) mountLiveGem(img, gem, ctl); }, wait + 50);
      return;
    }
    retryAt = 0;
    fails = 0;
    // iOS は裏に回したときなどに WebGL を失うことがある。そのときは画像に戻し、次に表示するときに作り直す
    // 失ったあとに iPhone が戻してくれることがあるかを記録で見る（戻っても、もう新しいキャンバスで描いている）
    let lostAt = 0;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      lostAt = performance.now();
      if (live && live.canvas === canvas) lostLive();
    });
    canvas.addEventListener('webglcontextrestored', () => { glNote('restored', `after=${Math.round(performance.now() - lostAt)}ms ${ctxInfo()}`); });
    live = { canvas, r, img: null, id: null, ctl: null, raf: 0, last: 0, seen: 0, t: 0, scale: 1, slow: 0, fast: 0, shown: false, dir: [1, 1] };
  }
  // 同じ画像に付け直すときも、描けるまでは画像を出しておく（両方隠すと大きさが 0 になり、描き始められない）
  if (live.img) live.img.hidden = false;
  if (live.raf) cancelAnimationFrame(live.raf);
  const c = live.canvas;
  c.className = img.className;
  c.style.cssText = img.style.cssText;
  c.setAttribute('aria-hidden', 'true');
  c.hidden = true;
  img.after(c);
  // 鑑賞画面に出入りするときは大きさが大きく変わるので、画質の調整をやり直す
  if (ctl || live.ctl) { live.scale = 1; live.slow = live.fast = 0; }
  live.img = img;
  live.id = id;
  live.ctl = ctl;
  live.shown = false;
  live.last = 0;
  live.dir = [Math.random() < 0.5 ? 1 : -1, Math.random() < 0.5 ? 1 : -1];
  // 描けなければ画像のまま（WebGL を失ったのなら、tick が気づいて作り直す）
  if (!live.r.load(id) && !live.r.gl.isContextLost()) { stopLive(); return; }
  live.raf = requestAnimationFrame(tick);
}

// その場で描く宝石が使えるか（WebGL2 が無い・作れなかった端末では false）
export const liveGemOk = (id) => !broken && !shaderBad && !gaveUp && !(gemLook(id) && badParts.has(partOf(gemLook(id))));

// ---------------------------------------------------------------- 画像の書き出し（tools/bake.html から使う）
let baker = null;
// o は draw と同じ（確かめるための比べる画像用。省くとアイコンと同じ）
// scale・ss は描く大きさの倍率と 1 画素あたりの点の数（省くと 2 倍・4 点）
export function bakeGem(id, size, rockT = 0, rockS = 0, o = null, scale = 2, ss = 2) {
  const from = bakeCanvas(id, Math.round(size * scale), rockT, rockS, o, ss);
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(from, 0, 0, size, size);
  const url = c.toDataURL('image/webp', 0.9);
  c.width = c.height = 1;
  return url;
}
// 描いたままのキャンバスを返す（使い回すので、次を描く前に写し取る）
export function bakeCanvas(id, W, rockT, rockS, o, ss) {
  // 失われていたら作り直す（失われたまま描くと空の絵になる）
  if (baker && baker.gl.isContextLost()) { baker.canvas.width = baker.canvas.height = 1; baker = null; }
  if (!baker) {
    const canvas = document.createElement('canvas');
    const r = createRenderer(canvas, id);
    if (!r) { canvas.width = canvas.height = 1; throw new Error('gem-gl: no renderer'); }
    r.canvas = canvas;
    baker = r;
  }
  if (!baker.load(id)) throw new Error('gem-gl: shader');
  baker.draw(W, rockT, rockS, ss, o);
  if (baker.gl.isContextLost()) throw new Error('gem-gl: context lost');
  return baker.canvas;
}
