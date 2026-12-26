// =====================================================================
//  合唱の音源（試作。本編にはまだつないでいない。tools/vox/listen.mjs で書き出して聴く）：歌詞を歌う。声帯の音（歌い手の人数ぶんののこぎり波）を、口の中の響き（5 つの帯域）に通す。
//  響きの形を、子音 → 母音 → 子音と動かして言葉にする。同じ言葉を歌う人たちは響きを 1 つにまとめるので、人数を増やしても軽い
//  チャンネル：{ type: 'vox', voice: 's'|'a'|'t'|'b', mml（音符）, words（音節を空白で区切る。& でつないだ音は、前の母音のまま伸ばす）}
//  音節の字：c チ・z ツ・S シ・N ニャ・j ヤ行・w ワ行。ほかは読みのまま（'dra ko ma Nus' = draco magnus）
//  本物の聖歌の録音と比べて合わせた所：5〜8 kHz は最大の帯域より 30 dB ほど下（大きいとシャリシャリする）、
//  子音の雑音は母音より 16 dB ほど下、濁音のうなりと鼻音は 7〜17 dB 下（大きいと言葉がこもる）、音ごとの大きさは level() でそろえる
// =====================================================================
export const TPQ = 48;

// 母音の響き [周波数 Hz][大きさ dB][幅 Hz]（Csound のマニュアルの付録 D「Formant Values」の表）
const F = (f, a, b) => ({ f, a, b });
// 表はオペラの独唱の値なので、合唱の録音に合わせて上の響きを直す（dB）。ラテン語の e・o は口の開いた音なので、下の 2 つを上げる（Hz）
const BRIGHT = { s: [0, 2, 1, 0, 2], a: [0, 4, 3, 5, 8], t: [0, 1, -7, -8, -4], b: [0, 1, -6, -7, -4] };
const OPEN = { e: { s: [170, -60], a: [160, 130], t: [125, 20], b: [95, 30] }, o: { s: [80, 60], a: [70, 60], t: [90, 60], b: [80, 80] } };
export const VOWEL = {
  s: {
    a: F([800, 1150, 2900, 3900, 4950], [0, -6, -32, -20, -50], [80, 90, 120, 130, 140]),
    e: F([350, 2000, 2800, 3600, 4950], [0, -20, -15, -40, -56], [60, 100, 120, 150, 200]),
    i: F([270, 2140, 2950, 3900, 4950], [0, -12, -26, -26, -44], [60, 90, 100, 120, 120]),
    o: F([450, 800, 2830, 3800, 4950], [0, -11, -22, -22, -50], [40, 80, 100, 120, 120]),
    u: F([325, 700, 2700, 3800, 4950], [0, -16, -35, -40, -60], [50, 60, 170, 180, 200]),
  },
  a: {
    a: F([800, 1150, 2800, 3500, 4950], [0, -4, -20, -36, -60], [80, 90, 120, 130, 140]),
    e: F([400, 1600, 2700, 3300, 4950], [0, -24, -30, -35, -60], [60, 80, 120, 150, 200]),
    i: F([350, 1700, 2700, 3700, 4950], [0, -20, -30, -36, -60], [50, 100, 120, 150, 200]),
    o: F([450, 800, 2830, 3500, 4950], [0, -9, -16, -28, -55], [70, 80, 100, 130, 135]),
    u: F([325, 700, 2530, 3500, 4950], [0, -12, -30, -40, -64], [50, 60, 170, 180, 200]),
  },
  t: {
    a: F([650, 1080, 2650, 2900, 3250], [0, -6, -7, -8, -22], [80, 90, 120, 130, 140]),
    e: F([400, 1700, 2600, 3200, 3580], [0, -14, -12, -14, -20], [70, 80, 100, 120, 120]),
    i: F([290, 1870, 2800, 3250, 3540], [0, -15, -18, -20, -30], [40, 90, 100, 120, 120]),
    o: F([400, 800, 2600, 2800, 3000], [0, -10, -12, -12, -26], [70, 80, 100, 130, 135]),
    u: F([350, 600, 2700, 2900, 3300], [0, -20, -17, -14, -26], [40, 60, 100, 120, 120]),
  },
  b: {
    a: F([600, 1040, 2250, 2450, 2750], [0, -7, -9, -9, -20], [60, 70, 110, 120, 130]),
    e: F([400, 1620, 2400, 2800, 3100], [0, -12, -9, -12, -18], [40, 80, 100, 120, 120]),
    i: F([250, 1750, 2600, 3050, 3340], [0, -30, -16, -22, -28], [60, 90, 100, 120, 120]),
    o: F([400, 750, 2400, 2600, 2900], [0, -11, -21, -20, -40], [40, 80, 100, 120, 120]),
    u: F([350, 600, 2400, 2675, 2950], [0, -20, -32, -28, -36], [40, 80, 100, 120, 120]),
  },
};
for (const v of Object.keys(VOWEL)) for (const c of Object.keys(VOWEL[v])) {
  const q = VOWEL[v][c];
  q.a = q.a.map((x, i) => x + BRIGHT[v][i]);
  if (OPEN[c]) q.f = q.f.map((x, i) => x + (OPEN[c][v][i] || 0));
}
// 声の高さによる、子音の響きの倍率（体の大きさの差）
const BODY = { b: 1, t: 1.05, a: 1.14, s: 1.18 };
const NB = [90, 160, 220, 260, 300];

// 子音。on：母音の前（長さ ms は拍の前に出る）。1 つの部分は { d 長さ, tr 移り変わり, f 響き, a 大きさ dB, av 声, ah 息, af 摩擦, ff 摩擦の高さ, fq, hp }
const nasal = (f, d, a = [0, -20, -24, -30, -38]) => [{ d, tr: 14, f, a, av: 0.46 }];
const HUSH = (d) => ({ d, tr: 7, av: 0, ah: 0, af: 0 });
const BAR = (d) => ({ d, tr: 8, f: [220, 900, 2200, 2900, 3500], a: [0, -34, -44, -50, -56], av: 0.15 });
const CONS = {
  p: { loc: [320, 820, 2200], seg: [HUSH(46), { d: 9, tr: 1, av: 0, af: 0.8, ff: 1100, fq: 0.7 }, { d: 14, tr: 4, av: 0, ah: 0.5, af: 0 }] },
  b: { loc: [280, 860, 2200], seg: [BAR(48), { d: 6, tr: 1, av: 0.4, af: 0.25, ff: 1000, fq: 0.7 }] },
  t: { loc: [320, 1750, 2700], seg: [HUSH(46), { d: 12, tr: 1, av: 0, af: 1.1, ff: 4300, fq: 1 }, { d: 14, tr: 4, av: 0, ah: 0.45, af: 0.1, ff: 4300, fq: 1 }] },
  d: { loc: [280, 1750, 2700], seg: [BAR(44), { d: 10, tr: 1, av: 0.4, af: 0.85, ff: 4000, fq: 0.9 }] },
  k: { loc: [320, 1500, 2100], seg: [HUSH(46), { d: 22, tr: 1, av: 0, af: 1.7, ff: 1600, fq: 2 }, { d: 14, tr: 4, av: 0, ah: 0.6, af: 0.1, ff: 1600, fq: 2 }], back: { a: 1600, o: 1250, u: 1150, e: 2600, i: 2900 } },
  g: { loc: [280, 1500, 2100], seg: [BAR(46), { d: 14, tr: 1, av: 0.35, af: 0.6, ff: 1600, fq: 2 }], back: { a: 1600, o: 1250, u: 1150, e: 2500, i: 2800 } },
  // c：チ（ecce・decem・caeli の c）  z：ツ（tertiam の ti）
  c: { loc: [300, 1900, 2600], seg: [HUSH(40), { d: 62, tr: 3, av: 0, af: 0.85, ff: 3300, fq: 0.9 }] },
  z: { loc: [300, 1750, 2700], seg: [HUSH(38), { d: 62, tr: 3, av: 0, af: 0.8, ff: 6200, fq: 0.8 }] },
  s: { loc: [300, 1700, 2650], seg: [{ d: 88, tr: 16, av: 0, af: 0.8, ff: 6400, fq: 0.9 }] },
  f: { loc: [300, 900, 2250], seg: [{ d: 72, tr: 14, av: 0, af: 0.26, ff: 2400, fq: 0.3 }] },
  // S：シ（descendit・sciens の sc）
  S: { loc: [300, 1800, 2550], seg: [{ d: 90, tr: 16, av: 0, af: 0.85, ff: 3100, fq: 1 }] },
  v: { loc: [300, 900, 2250], seg: [{ d: 56, tr: 12, f: [280, 1000, 2300, 2900, 3400], a: [0, -18, -24, -30, -36], av: 0.35, af: 0.14, ff: 3400, fq: 0.4 }] },
  h: { loc: null, seg: [{ d: 60, tr: 18, av: 0, ah: 0.8 }] },
  m: { loc: [320, 900, 2200], seg: nasal([260, 1050, 2150, 2850, 3400], 66) },
  n: { loc: [320, 1700, 2650], seg: nasal([260, 1550, 2500, 3050, 3500], 60, [0, -25, -28, -34, -42]) },
  // N：ニャ（magnus の gn）
  N: { loc: [300, 2050, 2800], seg: [...nasal([260, 2050, 2700, 3200, 3600], 70), { d: 26, tr: 24, f: [290, 2050, 2800, 3300, 3700], a: [0, -10, -16, -22, -30], av: 0.65 }] },
  l: { loc: [380, 1200, 2700], seg: [{ d: 56, tr: 20, f: [340, 1200, 2650, 3100, 3500], a: [0, -10, -16, -22, -30], av: 0.5 }] },
  // 巻き舌：舌先が 2 回ふさぐ
  r: { loc: [430, 1400, 2000], seg: [
    { d: 17, tr: 5, f: [380, 1500, 2150, 2800, 3300], a: [0, -8, -12, -20, -30], av: 0.75 }, { d: 13, tr: 5, av: 0.14 }, { d: 20, tr: 6, f: [420, 1400, 1950, 2700, 3300], a: [0, -8, -12, -20, -30], av: 0.8 },
    { d: 13, tr: 5, av: 0.16 }, { d: 9, tr: 5, av: 0.85 }] },
  j: { loc: null, seg: [{ d: 58, tr: 24, vow: 'i', av: 0.7 }], glide: 70 },
  w: { loc: null, seg: [{ d: 58, tr: 24, vow: 'u', av: 0.7 }], glide: 70 },
};
// 音節の終わりの子音（音の長さの中に入る）
const CODA = {
  s: [{ d: 92, tr: 14, av: 0, af: 0.7, ff: 6400, fq: 0.9 }],
  m: nasal([260, 1050, 2150, 2850, 3400], 92),
  n: nasal([260, 1550, 2500, 3050, 3500], 84, [0, -25, -28, -34, -42]),
  t: [{ d: 40, tr: 6, av: 0 }, { d: 12, tr: 1, af: 0.45, ff: 4300, fq: 1 }],
  p: [{ d: 40, tr: 6, av: 0 }, { d: 9, tr: 1, af: 0.2, ff: 1100, fq: 0.7 }],
  k: [{ d: 40, tr: 6, av: 0 }, { d: 12, tr: 1, af: 0.35, ff: 1700, fq: 2 }],
  r: [{ d: 20, tr: 12, f: [420, 1300, 1900, 2700, 3300], a: [0, -8, -12, -20, -30], av: 0.75 }, { d: 14, tr: 5, av: 0.18 }, { d: 18, tr: 6, av: 0.7 }],
  d: [{ d: 34, tr: 8, av: 0.2 }, { d: 10, tr: 1, av: 0.1, af: 0.3, ff: 4000, fq: 1 }],
  l: [{ d: 50, tr: 22, f: [340, 1100, 2600, 3100, 3500], a: [0, -10, -16, -22, -30], av: 0.7 }],
};
// その高さ・その母音で鳴らしたときの大きさ（倍音を足して見積もる）。響きの真ん中に倍音が当たった音だけ飛び出すのを、歌い手のように自分でそろえる
function level(n, V) {
  const f0 = 440 * Math.pow(2, (n - 69) / 12), B = V.f.map((f, k) => {
    let g = f;
    if (k === 0) g = Math.max(f, f0 * 1.02);
    if (k === 1 && f < f0 * 1.9 && f < V.f[0] * 2.4) g = Math.max(f, Math.min(f0 * 1.9, V.f[0] * 2.4));
    return [g, Math.max(V.b[k] * 1.55, k < 2 ? f0 * 0.3 : f0 * 0.2), Math.pow(10, V.a[k] / 20) * (V.f[k] / V.f[0]) * (k & 1 ? -1 : 1)];
  });
  let p = 0;
  for (let h = 1; h * f0 < 5500; h++) {
    let re = 0, im = 0;
    for (const [f, b, a] of B) { const x = (h * f0) / f, y = (x * b) / f, d = 1 - x * x, m = d * d + y * y; re += (a * y * y) / m; im += (a * y * d) / m; }
    // 耳は低い音に鈍いので、低い倍音は軽く数える
    const w = (h * f0) ** 2 / ((h * f0) ** 2 + 180 ** 2);
    p += ((re * re + im * im) / (h * h)) * w;
  }
  return Math.sqrt(p);
}
const LV = new Map();
const amp = (V, ns) => Math.sqrt(ns.reduce((a, n) => a + level(n, V) ** 2, 0) / ns.length);
const even = (voice, c, ns) => {
  let q = 0;
  for (const n of ns) { const k = `${voice}${c}${n}`; if (!LV.has(k)) LV.set(k, level(n, VOWEL[voice][c])); q += LV.get(k) ** 2; }
  return Math.pow(0.3 / Math.sqrt(q / ns.length), 0.85);
};
const dur = (l) => l.reduce((a, s) => a + s.d, 0);

// 音節 'dra' 'Nus' 'kau' → { on, v, co }
export function syllable(w) {
  const m = /^([^aeiou]*)([aeiou]+)([^aeiou]*)$/.exec(w);
  if (!m) throw new Error(`音節 ${w} が読めない`);
  for (const c of m[1]) if (!CONS[c]) throw new Error(`子音 ${c}（${w}）がない`);
  for (const c of m[3]) if (!CODA[c]) throw new Error(`終わりの子音 ${c}（${w}）がない`);
  return { w, on: [...m[1]], v: [...m[2]], co: [...m[3]] };
}

// 音符（同じ時刻の音は 1 つの和音）と歌詞から、響きの動き（key）と声の高さ（pit）の並びを作る。時刻は tick
export function sing(ev, words, voice, bpm, warn = () => {}) {
  const T = VOWEL[voice], body = BODY[voice], tk = (ms) => (ms / 60000) * bpm * TPQ;
  const G = [];
  for (const e of ev) {
    const L = G[G.length - 1];
    if (L && L.t === e.t) { L.ns.push(e.n); continue; }
    G.push({ t: e.t, g: e.g, ns: [e.n], v: e.v, sl: e.sl });
  }
  const S = words.trim().split(/\s+/).filter((w) => w !== '|').map(syllable);
  // 1 つの音節が受け持つ音のまとまり（& でつないだ音は前の音節に入る）
  const Y = [];
  for (const g of G) { if (g.sl && Y.length) { const y = Y[Y.length - 1]; y.notes.push(g); y.g = g.g; } else Y.push({ t: g.t, g: g.g, notes: [g] }); }
  if (Y.length !== S.length) warn(`歌詞 ${S.length} 音節、音 ${Y.length} 個`);
  const out = [], scale = (f) => f.map((x) => x * body);
  const vow = (c) => T[c];
  const key = (t, k) => out.push({ t, k: 1, ...k });
  const n = Math.min(Y.length, S.length);
  const onLen = (s) => s.on.reduce((a, c) => a + dur(CONS[c].seg), 0), coLen = (s) => s.co.reduce((a, c) => a + dur(CODA[c]), 0);
  for (let i = 0; i < n; i++) {
    const y = Y[i], s = S[i], pv = Y[i - 1], nx = Y[i + 1], v0 = vow(s.v[0]);
    // 子音が縮む割合：前の音節（自分の子音のぶんだけ短くなる）と自分の長さに合わせる
    const room = (a, b, co, on) => { const slot = (b - a) / tk(1); return Math.min(1, (0.5 * slot) / Math.max(1, co + on)); };
    const kOn = pv ? room(pv.t, y.t, coLen(S[i - 1]), onLen(s)) : 1;
    const kCo = nx ? room(y.t, nx.t, coLen(s), onLen(S[i + 1])) : 1;
    // 前の子音
    let t = y.t - tk(onLen(s) * kOn);
    // 声の高さは、子音の始めに次の高さへ移る
    out.push({ t, p: 1, ns: y.notes[0].ns, lv: even(voice, s.v[0], y.notes[0].ns), v: y.notes[0].v, gl: pv && t - pv.end < tk(30) ? 0.035 : 0 });
    let fac = 1; const base = amp(v0, y.notes[0].ns), as = (V, ns, b) => b / amp(V, ns);
    s.on.forEach((c, j) => {
      const C = CONS[c], bk = C.back && C.back[j === s.on.length - 1 ? s.v[0] : 'a'];
      for (const g of C.seg) {
        const V = g.vow && T[g.vow];
        if (V) fac = as(V, y.notes[0].ns, base); else if (g.f) fac = as({ f: scale(g.f), a: g.a, b: NB }, y.notes[0].ns, base);
        key(t, { tr: g.tr * Math.max(0.5, kOn), f: V ? V.f : g.f && scale(g.f), a: V ? V.a : g.a, b: V ? V.b : g.f && NB, av: (g.av ?? 0) * fac, ah: g.ah ?? 0, af: g.af ?? 0, ff: bk || g.ff, fq: g.fq });
        t += tk(g.d * kOn);
      }
    });
    // 母音へ：子音の口の形（loc）から始めて、母音の形へ寄せる
    const lc = s.on.length ? CONS[s.on[s.on.length - 1]] : null;
    const loc = lc && lc.loc;
    if (loc) key(y.t, { tr: 2, f: [loc[0] * body, loc[1] * body * 0.6 + v0.f[1] * 0.4, loc[2] * body * 0.6 + v0.f[2] * 0.4, v0.f[3], v0.f[4]], a: v0.a, b: v0.b, av: 0.9, ah: 0.05, af: 0, acc: 1 });
    key(y.t + tk(loc ? 3 : 0), { tr: lc && lc.glide ? lc.glide : loc ? 48 : s.on.length ? 24 : 30, f: v0.f, a: v0.a, b: v0.b, av: 1, ah: 0.03, af: 0, acc: loc ? 0 : 1 });
    // & でつないだ音：母音のまま高さだけ動かす
    for (const g of y.notes.slice(1)) out.push({ t: g.t, p: 1, ns: g.ns, lv: even(voice, s.v[0], g.ns), v: g.v, gl: 0.075 });
    const nextOn = nx ? nx.t - tk(onLen(S[i + 1]) * kCo) : Infinity;
    let end = Math.min(y.g, nextOn);
    const cs = tk(coLen(s) * kCo);
    let ve = Math.max(y.t + tk(30), end - cs);
    // 二重母音（au）：後ろの 4 割で次の母音へ
    if (s.v[1]) { const w = vow(s.v[1]); key(y.t + (ve - y.t) * 0.58, { tr: 80, f: w.f, a: w.a, b: w.b, av: 0.95, ah: 0.03, af: 0 }); }
    let tt = ve; fac = 1;
    const lastN = y.notes[y.notes.length - 1].ns, bc = amp(vow(s.v[s.v.length - 1]), lastN);
    for (const c of s.co) for (const g of CODA[c]) {
      if (g.f) fac = as({ f: scale(g.f), a: g.a, b: NB }, lastN, bc);
      key(tt, { tr: g.tr * Math.max(0.5, kCo), f: g.f && scale(g.f), a: g.a, b: g.f && NB, av: (g.av ?? 0) * fac, ah: 0, af: g.af ?? 0, ff: g.ff, fq: g.fq });
      tt += tk(g.d * kCo);
    }
    end = Math.max(tt, end);
    // 次の音節の子音まで間があれば、声を閉じる
    if (nextOn - end > tk(6)) key(end, { tr: s.co.length ? 26 : 60, av: 0, ah: 0, af: 0 });
    y.end = end;
  }
  out.sort((a, b) => a.t - b.t);
  return out;
}

// ---------------------------------------------------------------- 合成
const CR = 32;
// 子音の雑音の大きさ（母音は level() で 0.3 にそろえてある）
const HISS = 0.085;
let seed = 0x2f6e2b1;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 2147483648 - 1; };
const gauss = () => (rnd() + rnd() + rnd()) * 0.9;
const blep = (t, dt) => {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
};
class BP {
  constructor() { this.s1 = 0; this.s2 = 0; this.a1 = 0; this.a2 = 0; this.a3 = 0; this.k = 1; }
  set(f, q, sr) {
    const g = Math.tan((Math.PI * Math.min(Math.max(f, 40), sr * 0.45)) / sr);
    this.k = 1 / q; this.a1 = 1 / (1 + g * (g + this.k)); this.a2 = g * this.a1; this.a3 = g * this.a2;
  }
  // 帯域（中心で 1 倍）を、大きさ g0→g1 で out に足す
  add(x, out, n, g0, g1) {
    const { a1, a2, a3, k } = this, dg = (g1 - g0) / n;
    let { s1, s2 } = this, g = g0;
    for (let i = 0; i < n; i++) {
      const v3 = x[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
      s1 = 2 * v1 - s1; s2 = 2 * v2 - s2;
      g += dg;
      out[i] += k * v1 * g;
    }
    this.s1 = s1; this.s2 = s2;
  }
}
const X = new Float64Array(CR), NZ = new Float64Array(CR), Y = new Float64Array(CR);
// 並び：0-4 周波数、5-9 大きさ、10-14 幅、15 声、16 息、17 摩擦、18 摩擦の高さ、19 摩擦の Q
const NP = 20;
// 歌い手の組。人ごとに、音のずれ・ビブラート・ゆらぎが違う。口の形は組で 1 つ
class Choir {
  constructor(ch, sr, o) {
    this.sr = sr; this.ev = ch.ev; this.idx = 0; this.loopIdx = 0; this.late = o.late; this.shift = o.shift;
    this.n = o.n; this.pan = o.pan; this.vib = ch.vib ?? 30; this.gain = ch.gain;
    this.ph = new Float64Array(o.n); this.cur = new Float64Array(o.n); this.to = new Float64Array(o.n); this.from = new Float64Array(o.n);
    this.gt = new Float64Array(o.n).fill(1); this.gs = new Float64Array(o.n);
    this.det = new Float64Array(o.n); this.vr = new Float64Array(o.n); this.vp = new Float64Array(o.n); this.vd = new Float64Array(o.n); this.dr = new Float64Array(o.n); this.inc = new Float64Array(o.n); this.am = new Float64Array(o.n);
    for (let i = 0; i < o.n; i++) {
      this.ph[i] = (rnd() + 1) / 2; this.det[i] = gauss() * (ch.det ?? 11); this.vr[i] = 5.5 + rnd() * 0.75; this.vp[i] = (rnd() + 1) / 2; this.vd[i] = 0.8 + rnd() * 0.35; this.am[i] = 0.85 + 0.15 * rnd();
    }
    this.c = new Float64Array(NP); this.g = new Float64Array(NP); this.st = new Float64Array(NP); this.left = 0;
    this.c.set([600, 1000, 2500, 2900, 3300, 0, 0, 0, 0, 0, 90, 110, 140, 160, 180, 0, 0, 0, 4000, 1]); this.g.set(this.c);
    this.f = [0, 1, 2, 3, 4].map(() => new BP()); this.ff = new BP(); this.ga = new Float64Array(5);
    this.vel = 0; this.vto = 0; this.lg = 1; this.lt = 1; this.held = 0; this.acc = 0; this.on = false; this.tl = 0; this.quiet = 0; this.pav = 0; this.pah = 0; this.paf = 0;
    this.tilt = ch.tilt ?? 0.35; this.lp = 0;
  }
  setLoop(l) { let k = this.ev.findIndex((e) => e.t >= l); if (k < 0) k = this.ev.length; this.loopIdx = k; }
  wrap() { this.idx = this.loopIdx; }
  seek(t) { const k = this.ev.findIndex((e) => e.t >= t); this.idx = k < 0 ? this.ev.length : k; }
  take(e) {
    if (e.p) {
      const m = e.ns.length;
      for (let i = 0; i < this.n; i++) {
        const nn = e.ns[i % m];
        // 一人ずつ、滑る速さも少し違う。離れてから入る音は、少し下からすくい上げる
        this.from[i] = e.gl ? this.cur[i] || nn : nn - 0.35 - 0.3 * Math.abs(rnd());
        this.to[i] = nn; this.gt[i] = 0; this.gs[i] = 1 / ((e.gl || 0.06) * (1 + 0.35 * rnd()) * this.sr);
      }
      this.vto = Math.pow(e.v / 15, 1.5); this.lt = e.lv;
      if (!e.gl) { this.vel = this.vto; this.lg = e.lv; this.held = 0; } else if (e.gl < 0.05) this.held = 0;
      this.hot = true;
      return;
    }
    const g = this.g, c = this.c;
    if (e.f) for (let k = 0; k < 5; k++) { g[k] = e.f[k] * this.shift; g[5 + k] = Math.pow(10, e.a[k] / 20) * (e.f[k] / e.f[0]); g[10 + k] = e.b[k]; }
    g[15] = e.av; g[16] = e.ah; g[17] = e.af;
    if (e.ff) { g[18] = e.ff; g[19] = e.fq || 1; if (c[17] < 0.01) { c[18] = g[18]; c[19] = g[19]; } }
    // 前の音が消えているなら、口の形は動かさずに次の形から始める
    if (c[15] < 0.01 && c[16] < 0.01 && e.f) for (let k = 0; k < 15; k++) c[k] = g[k];
    const n = Math.max(1, Math.round((e.tr / 1000) * this.sr / CR));
    for (let k = 0; k < NP; k++) this.st[k] = (g[k] - c[k]) / n;
    this.left = n;
    if (e.acc) this.acc = 1;
  }
  // n（≤ CR）標本ぶん out に足す
  step(out, n) {
    const sr = this.sr, c = this.c, g = this.g, dt = n / sr;
    if (this.left > 0) { this.left--; if (this.left === 0) c.set(g); else for (let k = 0; k < NP; k++) c[k] += this.st[k]; }
    const busy = c[15] > 1e-4 || c[16] > 1e-4 || c[17] > 1e-4 || this.pav > 1e-4 || this.paf > 1e-4 || this.pah > 1e-4;
    if (!busy) { if (this.quiet > sr * 0.06) return; this.quiet += n; } else this.quiet = 0;
    this.held += dt; this.acc *= Math.exp(-dt / 0.13);
    this.vel += (this.vto - this.vel) * Math.min(1, dt * 14); this.lg += (this.lt - this.lg) * Math.min(1, dt * 30);
    // 声帯：歌い手ぶんののこぎり波
    X.fill(0, 0, n);
    const grow = Math.min(1, Math.max(0, (this.held - 0.16) / 0.45));
    let hi = 0;
    for (let i = 0; i < this.n; i++) {
      if (this.gt[i] < 1) { this.gt[i] = Math.min(1, this.gt[i] + this.gs[i] * n); }
      const q = this.gt[i], m = this.from[i] + (this.to[i] - this.from[i]) * (1 - (1 - q) * (1 - q));
      this.cur[i] = m;
      this.vp[i] += this.vr[i] * dt; if (this.vp[i] >= 1) this.vp[i] -= 1;
      this.dr[i] += -this.dr[i] * dt * 8 + gauss() * 42 * Math.sqrt(dt);
      const cents = this.det[i] + this.dr[i] + this.vib * this.vd[i] * (0.12 + 0.88 * grow) * Math.sin(2 * Math.PI * this.vp[i]);
      const f = 440 * Math.pow(2, (m - 69 + cents / 100) / 12), d = f / sr, A = this.am[i];
      if (f > hi) hi = f;
      let p = this.ph[i];
      for (let j = 0; j < n; j++) { p += d; if (p >= 1) p -= 1; X[j] += (2 * p - 1 - blep(p, d)) * A; }
      this.ph[i] = p;
    }
    const inv = 1 / Math.sqrt(this.n);
    // 息：声の音に混ぜて、口の響きを通す
    let z = seed;
    for (let j = 0; j < n; j++) { z ^= z << 13; z ^= z >>> 17; z ^= z << 5; NZ[j] = (z >>> 0) / 2147483648 - 1; }
    seed = z;
    const v0 = this.pav, v1 = c[15] * this.vel * this.lg * (1 + 0.28 * this.acc), h0 = this.pah, h1 = c[16] * this.vel * this.lg * 0.5;
    for (let j = 0; j < n; j++) { const q = (j + 1) / n; X[j] = X[j] * inv * (v0 + (v1 - v0) * q) + NZ[j] * (h0 + (h1 - h0) * q); }
    this.pav = v1; this.pah = h1;
    this.wa = (this.wa || 0) + (gauss() * 0.02 - (this.wa || 0)) * Math.min(1, dt * 5); this.wb = (this.wb || 0) + (gauss() * 0.03 - (this.wb || 0)) * Math.min(1, dt * 5);
    // 口の響き。声が高いときは、一番下の響きを声の高さまで上げる（歌い手がしていること）。となりどうしは向きを逆にして、間が抜けないようにする
    for (let k = 0; k < 5; k++) {
      let f = c[k] * (1 + (k === 0 ? this.wa : k === 1 ? this.wb : 0) * 4);
      if (k === 0 && f < hi * 1.02) f = hi * 1.02;
      if (k === 1 && f < hi * 1.9 && f < c[0] * 2.4) f = Math.max(f, Math.min(hi * 1.9, c[0] * 2.4));
      const bw = Math.max(c[10 + k] * 1.55, k < 2 ? hi * 0.3 : hi * 0.2);
      this.f[k].set(f, f / bw, sr);
      const a = c[5 + k] * (k & 1 ? -1 : 1);
      this.f[k].add(X, out, n, this.ga[k], a);
      this.ga[k] = a;
    }
    // 摩擦（s・f・破裂）
    const f0 = this.paf, f1 = c[17] * this.vel * HISS;
    if (f0 > 1e-5 || f1 > 1e-5) { this.ff.set(c[18], c[19], sr); this.ff.add(NZ, out, n, f0, f1); }
    this.paf = f1;
  }
}
export class VoxChannel {
  constructor(ch, inst, sr) {
    this.sr = sr;
    const U = ch.units || [{ pan: -0.62, late: 0.003, shift: 0.95 }, { pan: 0.05, late: 0.012, shift: 1 }, { pan: 0.62, late: 0.022, shift: 1.05 }];
    this.ch = ch;
    this.u = U.map((o) => new Choir(ch, sr, { n: ch.n || 4, ...o }));
    this.gain = 0.2 * ch.gain / Math.sqrt(U.length);
    this.rev = ch.rev;
    this.pans = U.map((o) => { const a = ((Math.max(-1, Math.min(1, ch.pan + o.pan)) + 1) * Math.PI) / 4; return [Math.cos(a) * Math.SQRT2, Math.sin(a) * Math.SQRT2]; });
  }
  setLoop(l) { for (const u of this.u) u.setLoop(l); }
  wrap() { for (const u of this.u) u.wrap(); }
  seek(t) { for (const u of this.u) u.seek(t); }
  render(L, R, RV, off, m, tick0, tps) {
    for (let k = 0; k < this.u.length; k++) {
      const u = this.u[k], [pl, pr] = this.pans[k], late = u.late * this.sr * tps, g = this.gain, gl = g * pl, gr = g * pr, rv = g * this.rev;
      let s = 0;
      while (s < m) {
        const n = Math.min(CR, m - s), t = tick0 + s * tps - late;
        while (u.idx < u.ev.length && u.ev[u.idx].t <= t) u.take(u.ev[u.idx++]);
        Y.fill(0, 0, n);
        u.step(Y, n);
        for (let i = 0; i < n; i++) { const x = Y[i]; L[off + s + i] += x * gl; R[off + s + i] += x * gr; RV[off + s + i] += x * rv; }
        s += n;
      }
    }
  }
}
