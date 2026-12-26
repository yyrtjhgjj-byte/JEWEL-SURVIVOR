// =====================================================================
//  BGM の音源：楽譜（MML）の読み込みと合成。8bit 風のチップ音源（パルス波・三角波・のこぎり波・ノイズのドラム）と、
//  楽器の音源（笛・弦・金管・合唱・はじく弦・打楽器と残響。第2・3章）
//  AudioWorklet（'chip'）でも、メインスレッド（AudioWorklet が使えないとき）でも、Node（tools/test/chip-render.js）でも同じ音が出る。
//  DOM もセーブも読まない
// =====================================================================

// 4 分音符の長さ（tick）
export const TPQ = 48;
const WHOLE = TPQ * 4;
// 音色のマクロ（音量・デューティ比・アルペジオ・音程）が 1 つ進む速さ（1 秒あたり）
const FPS = 60;
// ノイズの周期（ファミコンと同じ番号。小さいほど高い音）
const CPU = 1789773;
const NOISE_PERIOD = [4, 8, 16, 32, 64, 96, 128, 160, 202, 254, 380, 508, 762, 1016, 2034, 4068];
// 音量 15 のときの大きさ
const GAIN = { pulse: 0.1, tri: 0.12, saw: 0.085, drum: 1 };
const DRUM_NOISE = 0.075;
const DRUM_TONE = 0.12;

// ドラム（1 つの値が 1/60 秒。最後の値を保つ）
//  nv：ノイズの音量  np：ノイズの周期の番号  ns：短い周期（金属的な音）
//  tv：三角波の音量  tf：三角波の周波数（Hz）
const DRUMS = {
  // バスドラム
  k: { tv: [15, 15, 14, 12, 9, 6, 3, 0], tf: [120, 86, 66, 55, 49, 45, 42, 40], nv: [8, 3, 0], np: [9, 11] },
  // 太鼓（長く低い）
  j: { tv: [15, 15, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], tf: [96, 70, 56, 48, 44, 41, 39, 38, 37], nv: [10, 6, 3, 1, 0], np: [10, 12, 13] },
  // スネア
  s: { tv: [12, 9, 5, 0], tf: [240, 200, 180], nv: [15, 13, 11, 9, 8, 7, 6, 5, 4, 3, 2, 2, 1, 1, 0], np: [6, 7, 7, 8] },
  // クラップ
  x: { nv: [13, 3, 12, 4, 11, 8, 6, 4, 3, 2, 1, 0], np: [5] },
  // クローズド・ハイハット
  h: { nv: [8, 5, 2, 0], np: [1] },
  // オープン・ハイハット
  o: { nv: [9, 8, 7, 6, 5, 5, 4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 0], np: [1] },
  // シェイカー（金属的）
  z: { nv: [4, 6, 3, 1, 0], np: [0], ns: 1 },
  // シンバル
  c: { nv: [14, 13, 12, 11, 11, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 6, 5, 5, 5, 5, 4, 4, 4, 4, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 0], np: [3, 3, 4] },
  // タム（高・中・低）
  t: { tv: [15, 14, 12, 10, 8, 6, 4, 2, 0], tf: [270, 225, 195, 180, 170, 165], nv: [6, 2, 0], np: [8] },
  m: { tv: [15, 14, 12, 10, 8, 6, 4, 2, 0], tf: [200, 168, 146, 134, 127, 123], nv: [6, 2, 0], np: [9] },
  f: { tv: [15, 15, 13, 11, 9, 7, 5, 3, 1, 0], tf: [148, 120, 104, 96, 91, 88], nv: [6, 2, 0], np: [10] },
  // 銅鑼
  g: {
    tv: [15, 15, 14, 14, 13, 13, 12, 12, 11, 11, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0],
    tf: [74, 70, 68, 67, 66, 65],
    nv: [12, 11, 10, 10, 9, 9, 9, 8, 8, 8, 7, 7, 7, 7, 6, 6, 6, 6, 5, 5, 5, 5, 4, 4, 4, 4, 4, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 0],
    np: [10, 11, 12, 12, 13],
  },
};

const mac = (a, f, loop) => {
  if (f < a.length) return a[f];
  if (loop >= 0 && loop < a.length) return a[loop + ((f - loop) % (a.length - loop))];
  return a[a.length - 1];
};

// ---------------------------------------------------------------- 楽譜（MML）
//  音  c d e f g a b（+ か # で半音上、- で半音下）。長さ 1 2 4 8 16 32、3 6 12 24 は 3 連符。. で付点、^ で長さを足す
//  r 休符  o4 オクターブ（o4 c が中央の ド）  > < オクターブを上下  l8 長さの省略時  v12 音量（0〜15）
//  q7 音を出す長さ（8 分の q）  & 次の音へなめらかにつなぐ（同じ高さならタイ）  k-2 移調（半音）
//  @name 音色  D10 音程をずらす（セント）  P4 前の音から滑る（フレーム）  ~20,5.5,12 ビブラート（セント, Hz, 遅れ）
//  A0,4,7 アルペジオ（/2 で 1 段を 2 フレームに。A0 で解除）
//  [ ... : ... ]3 くり返し（: の後ろは最後の回だけ飛ばす）  $name 曲の pat の中身  L ループの戻り先  | 小節線（長さを確かめる）
//  {c e g}4 和音（楽器のチャンネルだけ。中の > < はかっこの中だけ効く）
//  ドラムのチャンネルは k j s x h o z c t m f g（大文字は強く）と r。打楽器（perc）のチャンネルはさらに y u n b e d w i
const NOTE = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

function expandPatterns(src, pat, depth, where) {
  if (depth > 8) throw new Error(`${where}: パターンの入れ子が深すぎる`);
  return src.replace(/\$([A-Za-z0-9_]+)/g, (m, k) => {
    if (!pat || !(k in pat)) throw new Error(`${where}: パターン $${k} がない`);
    return ` ${expandPatterns(pat[k], pat, depth + 1, where)} `;
  });
}

function expandLoops(s) {
  const re = /\[([^[\]]*)\](\d*)/;
  for (let m = re.exec(s); m; m = re.exec(s)) {
    const n = m[2] ? +m[2] : 2;
    const k = m[1].indexOf(':');
    const a = k < 0 ? m[1] : m[1].slice(0, k);
    const b = k < 0 ? '' : m[1].slice(k + 1);
    let out = '';
    for (let i = 0; i < n; i++) out += ` ${a} ${i < n - 1 ? b : ''} `;
    s = s.slice(0, m.index) + out + s.slice(m.index + m[0].length);
  }
  if (/[[\]]/.test(s)) throw new Error('くり返しの [ ] が対になっていない');
  return s;
}

function parseChannel(src, opt) {
  const { bar, drum, kit, poly, insts, where, warn } = opt;
  const ev = [];
  const st = { t: 0, oct: 4, len: 24, vol: drum ? 12 : 15, q: 7, k: 0, inst: 0, det: 0, port: 0, vib: null, arp: null, as: 1, slur: false, loop: -1, barNo: 1 };
  let i = 0;
  const s = src;
  const peek = () => s[i];
  const digits = () => {
    const j = i;
    while (i < s.length && s[i] >= '0' && s[i] <= '9') i++;
    return s.slice(j, i);
  };
  const num = () => {
    const m = /^-?\d+(\.\d+)?/.exec(s.slice(i));
    if (!m) throw new Error(`${where}: 数がない（${s.slice(i, i + 12)}）`);
    i += m[0].length;
    return +m[0];
  };
  const oneLen = () => {
    const d = digits();
    let t = d === '' ? st.len : WHOLE / +d;
    let add = t;
    while (peek() === '.') { i++; add /= 2; t += add; }
    return t;
  };
  const len = () => {
    let t = oneLen();
    while (peek() === '^') { i++; t += oneLen(); }
    if (Math.abs(t - Math.round(t)) > 1e-6) warn(`${where}: 小節 ${st.barNo} の長さが tick の整数にならない`);
    return Math.round(t);
  };
  let last = null;
  while (i < s.length) {
    const c = s[i++];
    if (c === ' ' || c === '\n' || c === '\t' || c === '\r') continue;
    if (c === '|') {
      if (st.t % bar) warn(`${where}: 小節 ${st.barNo} の長さが合わない（${(st.t % bar) / TPQ} 拍ずれ）`);
      st.barNo = Math.round(st.t / bar) + 1;
      continue;
    }
    if (c === 'L') { st.loop = st.t; continue; }
    if (drum && kit[c.toLowerCase()]) {
      const d = c.toLowerCase();
      const t = len();
      ev.push({ t: st.t, d, v: c === d ? st.vol : Math.min(15, st.vol + 3) });
      st.t += t;
      continue;
    }
    if (c === 'o') { st.oct = num(); continue; }
    if (c === '>') { st.oct++; continue; }
    if (c === '<') { st.oct--; continue; }
    if (c === 'l') { st.len = oneLen(); continue; }
    if (c === 'v') { st.vol = num(); continue; }
    if (c === 'q') { st.q = num(); continue; }
    if (c === 'k') { st.k = num(); continue; }
    if (c === 'D') { st.det = num(); continue; }
    if (c === 'P') { st.port = num(); continue; }
    if (c === '@') {
      const m = /^[A-Za-z0-9_]+/.exec(s.slice(i));
      if (!m || !(m[0] in insts)) throw new Error(`${where}: 音色 @${m ? m[0] : ''} がない`);
      i += m[0].length;
      st.inst = insts[m[0]];
      continue;
    }
    if (c === '~') {
      const a = [num()];
      while (peek() === ',') { i++; a.push(num()); }
      st.vib = a[0] ? [a[0], a[1] || 5.5, a[2] || 0] : null;
      continue;
    }
    if (c === 'A') {
      const a = [num()];
      while (peek() === ',') { i++; a.push(num()); }
      st.as = 1;
      if (peek() === '/') { i++; st.as = num(); }
      st.arp = a.length === 1 && a[0] === 0 ? null : a;
      continue;
    }
    if (c === 'r') {
      st.t += len();
      st.slur = false;
      last = null;
      continue;
    }
    if (drum) throw new Error(`${where}: ドラム ${c} がない`);
    if (c === '{') {
      if (!poly) throw new Error(`${where}: 和音は楽器のチャンネルだけ（小節 ${st.barNo}）`);
      const ns = [];
      let o = st.oct;
      while (i < s.length && s[i] !== '}') {
        const d = s[i++];
        if (d === ' ') continue;
        if (d === '>') { o++; continue; }
        if (d === '<') { o--; continue; }
        if (d === 'o') { o = num(); continue; }
        if (!(d in NOTE)) throw new Error(`${where}: 和音の中の ${d} が読めない（小節 ${st.barNo}）`);
        let n = (o + 1) * 12 + NOTE[d] + st.k;
        while (peek() === '+' || peek() === '#' || peek() === '-') n += s[i++] === '-' ? -1 : 1;
        ns.push(n);
      }
      i++;
      const t = len();
      for (const n of ns) ev.push({ t: st.t, g: st.t + Math.max(1, Math.round((t * st.q) / 8)), n, i: st.inst, v: st.vol, sl: 0, pt: 0, d: st.det, vib: st.vib, arp: null, as: 1 });
      st.t += t;
      st.slur = false;
      last = null;
      continue;
    }
    if (!(c in NOTE)) throw new Error(`${where}: 読めない文字 ${c}（小節 ${st.barNo}）`);
    let n = (st.oct + 1) * 12 + NOTE[c] + st.k;
    while (peek() === '+' || peek() === '#' || peek() === '-') n += s[i++] === '-' ? -1 : 1;
    const t = len();
    let slurOut = false;
    while (peek() === ' ') i++;
    if (peek() === '&') { i++; slurOut = true; }
    if (st.slur && last && last.n === n) {
      // タイ：前の音を伸ばす
      last.g = st.t + (slurOut ? t : Math.max(1, Math.round((t * st.q) / 8)));
    } else {
      last = { t: st.t, g: st.t + (slurOut ? t : Math.max(1, Math.round((t * st.q) / 8))), n, i: st.inst, v: st.vol, sl: st.slur ? 1 : 0, pt: st.port, d: st.det, vib: st.vib, arp: st.arp, as: st.as };
      ev.push(last);
    }
    st.t += t;
    st.slur = slurOut;
  }
  return { ev, ticks: st.t, loop: st.loop };
}

// 音色を内部の形にそろえる（model のある音色は楽器の音源用で、そのまま使う）
function normInst(I) {
  if (I.model) return I;
  return {
    env: I.env || [15],
    el: I.el === undefined ? -1 : I.el,
    rel: I.rel === undefined ? 2 : I.rel,
    duty: I.duty === undefined ? 0.5 : I.duty,
    dl: I.dl === undefined ? -1 : I.dl,
    arp: I.arp || null,
    as: I.as || 1,
    pit: I.pit || null,
    vib: I.vib || null,
    det: I.det || 0,
  };
}

// 曲を、チャンネルごとの音の並びにする。warnings に小節の長さのずれなどを入れる
export function compileSong(song, lib = {}) {
  const warnings = [];
  const warn = (m) => warnings.push(m);
  const names = { ...lib, ...(song.inst || {}) };
  const insts = {};
  const instList = [normInst({})];
  for (const k of Object.keys(names)) { insts[k] = instList.length; instList.push(normInst(names[k])); }
  const bar = (song.meter || 4) * TPQ;
  const chans = [];
  let T = 0;
  let loop = -1;
  for (const [ci, ch] of song.ch.entries()) {
    const where = `${song.name || ''}#${ch.id || ci}`;
    const drum = ch.type === 'drum' || ch.type === 'perc';
    const src = expandLoops(expandPatterns(ch.mml, song.pat, 0, where));
    const r = parseChannel(src, { bar, drum, kit: ch.type === 'perc' ? PERC : DRUMS, poly: ch.type === 'inst' || ch.type === 'vox', insts, where, warn });
    if (r.ticks % bar) warn(`${where}: 全体の長さが小節で割り切れない`);
    if (ci === 0) { T = r.ticks; loop = r.loop; }
    else {
      if (r.ticks !== T) warn(`${where}: 長さ ${r.ticks / bar} 小節（最初のチャンネルは ${T / bar} 小節）`);
      if (r.loop !== loop) warn(`${where}: ループの位置 ${r.loop / bar} 小節目（最初のチャンネルは ${loop / bar}）`);
    }
    chans.push({ ch, ev: r.ev, ticks: r.ticks });
  }
  if (loop < 0) loop = 0;
  const out = [];
  for (const { ch, ev } of chans) {
    for (const e of ev) if (e.g > T) e.g = T;
    const base = { type: ch.type, layer: ch.layer, hit: ch.hit, pan: ch.pan || 0, gain: ch.gain === undefined ? 1 : ch.gain, rev: ch.rev || 0, poly: ch.poly || 8, ...(ch.drive ? { drive: ch.drive } : {}), ...(ch.bite ? { bite: ch.bite } : {}) };
    if (ch.type === 'vox') { out.push({ ...base, voice: ch.voice, vib: ch.vib, det: ch.det, n: ch.n, ev: sing(ev, ch.words, ch.voice, song.bpm, loop, T, (m) => warn(`${ch.id || ''}: ${m}`)) }); continue; }
    out.push({ ...base, ev });
    // やまびこ：同じ音を遅らせて小さく鳴らす（ループの終わりをはみ出す分は、ループの頭へ回す）
    if (ch.echo) {
      const [delay, mul, pan] = ch.echo;
      const ec = [];
      for (const e of ev) {
        const v = Math.round(e.v * mul);
        if (v < 1) continue;
        let t = e.t + delay;
        let g = e.g + delay;
        if (t >= T) { t -= T - loop; g -= T - loop; }
        ec.push({ ...e, t, g: Math.min(g, T), v });
      }
      ec.sort((a, b) => a.t - b.t);
      out.push({ ...base, pan: pan === undefined ? -base.pan : pan, ev: ec });
    }
  }
  return { song: { bpm: song.bpm, bar, T, loop, ch: out, inst: instList, reverb: song.reverb || null, gain: song.gain || 1, layer: song.layer || 0 }, warnings };
}

// ---------------------------------------------------------------- 合成
const blep = (t, dt) => {
  if (t < dt) { t /= dt; return t + t - t * t - 1; }
  if (t > 1 - dt) { t = (t - 1) / dt; return t * t + t + t + 1; }
  return 0;
};

// 三角波の 32 段
const TRI = new Float64Array(32);
for (let i = 0; i < 32; i++) TRI[i] = (i < 16 ? 15 - i : i - 16) / 7.5 - 1;
// 鳴っていないチャンネルの音量を n 標本ぶん 0 へ近づける。十分小さくなったら 0 にして計算をやめる
// （次の音の音量に足しても 64 bit の小数の桁に入らない大きさなので、出る音は変わらない）
const fadeOut = (a, sm, n) => {
  while (n-- > 0 && a > 1e-25) a += (0 - a) * sm;
  return a > 1e-25 ? a : 0;
};

// ここから下の合成は、1 秒に 5 万回まわる。1 標本ごとにメンバー（this.…）を読み書きすると何倍も遅いので、
// まとまった標本ぶんをローカル変数で回し、終わりに書き戻す。Float32Array に置いていた値は、Math.fround で同じ桁に丸める
class Voice {
  constructor(ch, inst, sr) {
    this.type = ch.type;
    this.ev = ch.ev;
    this.inst = inst;
    this.sr = sr;
    const a = ((Math.max(-1, Math.min(1, ch.pan)) + 1) * Math.PI) / 4;
    this.gl = Math.cos(a) * Math.SQRT2;
    this.gr = Math.sin(a) * Math.SQRT2;
    this.gain = (GAIN[ch.type] || 0.1) * ch.gain;
    this.loopIdx = this.ev.findIndex((e) => e.t >= 0);
    this.idx = 0;
    this.cur = null;
    this.on = false;
    this.rel = false;
    this.phase = 0;
    this.dt = 0;
    this.duty = 0.5;
    this.amp = 0;
    this.target = 0;
    this.frame = 0;
    this.fAcc = 0;
    this.lastN = null;
    // ドラム
    this.lfsr = 1;
    this.nAcc = 0;
    this.nRate = 0;
    this.nShort = 0;
    this.nAmp = 0;
    this.nTarget = 0;
    this.nBit = 1;
    this.tPhase = 0;
    this.tDt = 0;
  }
  setLoop(loopTick) {
    let k = this.ev.findIndex((e) => e.t >= loopTick);
    if (k < 0) k = this.ev.length;
    this.loopIdx = k;
  }
  nextTick() {
    const e = this.ev[this.idx];
    let t = e ? e.t : Infinity;
    if (this.on && !this.rel && this.cur && this.cur.g !== undefined && this.cur.g < t) t = this.cur.g;
    return t;
  }
  events(tick) {
    if (this.on && !this.rel && this.cur && this.cur.g !== undefined && tick >= this.cur.g) {
      this.rel = true;
      this.relF = this.frame;
      this.relLv = this.envLv;
      this.params();
    }
    while (this.idx < this.ev.length && this.ev[this.idx].t <= tick) this.trigger(this.ev[this.idx++]);
  }
  trigger(e) {
    if (this.type === 'drum') {
      this.cur = e;
      this.dk = DRUMS[e.d];
      this.on = true;
      this.frame = 0;
      this.fAcc = 0;
      this.params();
      return;
    }
    const legato = e.sl && this.on && !this.rel && this.cur;
    const from = this.lastN;
    this.cur = e;
    this.I = this.inst[e.i] || this.inst[0];
    if (!legato) { this.frame = 0; this.fAcc = 0; this.nf = 0; } else this.nf = this.frame;
    this.on = true;
    this.rel = false;
    this.pf = e.pt > 0 && from !== null ? e.pt : 0;
    this.pFrom = from;
    this.lastN = e.n;
    this.params();
  }
  // 1/60 秒ごとに音量・音程・デューティ比を決める
  params() {
    const f = this.frame;
    if (this.type === 'drum') {
      const d = this.dk;
      const k = this.cur.v / 15;
      const nl = d.nv ? Math.round(mac(d.nv, f, -1) * k) : 0;
      this.nTarget = (nl / 15) * DRUM_NOISE;
      if (d.np) this.nRate = CPU / NOISE_PERIOD[mac(d.np, f, -1)] / this.sr;
      this.nShort = d.ns || 0;
      const tl = d.tv ? Math.round(mac(d.tv, f, -1) * k) : 0;
      this.target = (tl / 15) * DRUM_TONE;
      if (d.tf) this.tDt = mac(d.tf, f, -1) / this.sr;
      return;
    }
    const e = this.cur;
    const I = this.I;
    let lv;
    if (!this.rel) lv = mac(I.env, f, I.el);
    else lv = I.rel > 0 ? this.relLv * Math.max(0, 1 - (f - this.relF + 1) / (I.rel + 1)) : 0;
    this.envLv = lv;
    let L = Math.round((lv * e.v) / 15);
    if (L < 1 && lv > 0 && e.v > 0) L = 1;
    this.target = (L / 15) * this.gain;
    let n = e.n + (I.det + e.d) / 100;
    const arp = e.arp || I.arp;
    if (arp) n += arp[Math.floor(f / (e.arp ? e.as : I.as)) % arp.length];
    if (I.pit) n += mac(I.pit, f, -1);
    const vib = e.vib || I.vib;
    if (vib && f > vib[2]) {
      const g = f - vib[2];
      n += (vib[0] / 100) * Math.min(1, g / 10) * Math.sin((2 * Math.PI * vib[1] * g) / FPS);
    }
    if (this.pf > 0 && this.pFrom !== null) {
      const g = f - this.nf;
      if (g < this.pf) n += (this.pFrom - e.n) * (1 - g / this.pf);
    }
    this.dt = (440 * Math.pow(2, (n - 69) / 12)) / this.sr;
    if (typeof I.duty === 'number') this.duty = I.duty;
    else this.duty = mac(I.duty, f, I.dl);
  }
  // 音が変わる所（楽譜の進み・1/60 秒ごとのマクロ）で区切り、区切りの間は rTone・rDrum がまとめて鳴らす
  render(L, R, off, m, tick0, tps, frameLen, sm) {
    let next = this.nextTick();
    for (let s = off, end = off + m; s < end;) {
      const tick = tick0 + (s - off) * tps;
      if (tick >= next) { this.events(tick); next = this.nextTick(); }
      let e = end;
      if (next !== Infinity) {
        // 楽譜が次に進む標本（割り算の誤差で前後にずれた分は、実際の tick で合わせる）
        let j = Math.max(s + 1, off + Math.ceil((next - tick0) / tps));
        while (j > s + 1 && tick0 + (j - 1 - off) * tps >= next) j--;
        while (j < end && tick0 + (j - off) * tps < next) j++;
        e = Math.min(e, j);
      }
      if (this.on) {
        this.fAcc += 1;
        if (this.fAcc >= frameLen) { this.fAcc -= frameLen; this.frame++; this.params(); }
        e = Math.min(e, s + Math.max(1, Math.ceil(frameLen - this.fAcc)));
        this.fAcc += e - s - 1;
      }
      if (this.type === 'drum') this.rDrum(L, R, s, e, sm);
      else this.rTone(L, R, s, e, sm);
      s = e;
    }
  }
  rTone(L, R, s, e, sm) {
    const T = this.target, dt = this.dt, gl = this.gl, gr = this.gr, type = this.type, d = this.duty, dc = 2 * d - 1;
    let a = this.amp, p = this.phase;
    for (; s < e; s++) {
      a += (T - a) * sm;
      // 鳴り終わったら、区切りの終わりまで鳴らない（位相も止める）
      if (a < 1e-5 && T === 0) { s++; break; }
      p += dt;
      if (p >= 1) p -= 1;
      let v;
      if (type === 'pulse') {
        v = p < d ? 1 : -1;
        v += blep(p, dt);
        v -= blep(p >= d ? p - d : p - d + 1, dt);
        v -= dc;
      } else if (type === 'tri') v = TRI[(p * 32) | 0];
      else v = 2 * p - 1 - blep(p, dt);
      v *= a;
      L[s] += v * gl;
      R[s] += v * gr;
    }
    this.phase = p;
    this.amp = T === 0 ? fadeOut(a, sm, e - s) : a;
  }
  rDrum(L, R, s, e, sm) {
    const nT = this.nTarget, T = this.target, gl = this.gl, gr = this.gr, nRate = this.nRate, tDt = this.tDt, sh = this.nShort ? 6 : 1;
    let na = this.nAmp, a = this.amp;
    if (nT === 0 && T === 0 && na <= 1e-5 && a <= 1e-5) {
      this.nAmp = fadeOut(na, sm, e - s);
      this.amp = fadeOut(a, sm, e - s);
      return;
    }
    let nAcc = this.nAcc, r = this.lfsr, bit = this.nBit, p = this.tPhase;
    for (; s < e; s++) {
      let v = 0;
      na += (nT - na) * sm;
      a += (T - a) * sm;
      if (na > 1e-5) {
        nAcc += nRate;
        const c = Math.floor(nAcc);
        if (c > 0) {
          nAcc -= c;
          let sum = 0;
          for (let j = 0; j < c; j++) {
            r = (r >> 1) | (((r ^ (r >> sh)) & 1) << 14);
            sum += r & 1 ? -1 : 1;
          }
          bit = sum / c;
        }
        v += bit * na;
      }
      if (a > 1e-5) {
        p += tDt;
        if (p >= 1) p -= 1;
        v += TRI[(p * 32) | 0] * a;
      }
      L[s] += v * gl;
      R[s] += v * gr;
    }
    this.nAmp = na;
    this.amp = a;
    this.nAcc = nAcc;
    this.lfsr = r;
    this.nBit = bit;
    this.tPhase = p;
  }
  wrap() {
    this.idx = this.loopIdx;
  }
  seek(tick) {
    const k = this.ev.findIndex((e) => e.t >= tick);
    this.idx = k < 0 ? this.ev.length : k;
  }
}

// ---------------------------------------------------------------- 楽器の音源（第2・3章）
//  チャンネルの type が 'inst'（和音も鳴らせる楽器）と 'perc'（打楽器）。音色の model：
//  add  正弦波の倍音を足す（笛・鐘・ビブラフォン・オルガン）  fm  周波数変調（エレピ・チェレスタ・木琴）
//  sub  のこぎり波などをフィルターで削る（弦・金管・合唱・二胡・アコーディオン）  ks  弦をはじく（ハープ・琴・琵琶・ピチカート）
//  時間はすべて秒。env は [立ち上がり, 減衰, 持続の大きさ, 離したあと]（減衰と離したあとは 1/1000 になるまでの時間）
const TBL = 2048;
const SINT = new Float32Array(TBL + 1);
for (let i = 0; i <= TBL; i++) SINT[i] = Math.sin((2 * Math.PI * i) / TBL);
// 隣との差
const SIND = new Float64Array(TBL);
for (let i = 0; i < TBL; i++) SIND[i] = SINT[i + 1] - SINT[i];
// p は 0〜1 の位相
const sin1 = (p) => { const x = p * TBL; const i = x | 0; return SINT[i] + SIND[i] * (x - i); };
const sinw = (p) => sin1(p - Math.floor(p));
let seed = 0x2545f491;
const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 2147483648 - 1; };
// 音程・フィルターを決め直す間隔（サンプル）
const CR = 32;
const T60 = (t, sr) => Math.exp(-6.9 / (Math.max(t, 0.001) * sr));
const INST_GAIN = 0.12;
const PERC_GAIN = 0.15;
// シンバルの金属音（6 つの矩形波の比）
const METAL = [1, 1.4471, 1.617, 1.9265, 2.5028, 2.6637];

// 状態変数フィルター。run の type：0 低域 1 帯域（中心で 1 倍） 2 高域
class SVF {
  constructor() { this.s1 = 0; this.s2 = 0; this.a1 = 1; this.a2 = 0; this.a3 = 0; this.k = 1; }
  set(f, q, sr) {
    const g = Math.tan((Math.PI * Math.min(Math.max(f, 20), sr * 0.45)) / sr);
    this.k = 1 / q;
    this.a1 = 1 / (1 + g * (g + this.k));
    this.a2 = g * this.a1;
    this.a3 = g * this.a2;
  }
  reset() { this.s1 = 0; this.s2 = 0; }
  // x の n 標本を通して y に入れる（x と y は同じ配列でもよい）
  run(x, y, n, type) {
    const a1 = this.a1, a2 = this.a2, a3 = this.a3, k = this.k;
    let s1 = this.s1, s2 = this.s2;
    if (type === 0) {
      for (let i = 0; i < n; i++) {
        const v3 = x[i] - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
        s1 = 2 * v1 - s1;
        s2 = 2 * v2 - s2;
        y[i] = v2;
      }
    } else {
      for (let i = 0; i < n; i++) {
        const u = x[i], v3 = u - s2, v1 = a1 * s1 + a2 * v3, v2 = s2 + a2 * s1 + a3 * v3;
        s1 = 2 * v1 - s1;
        s2 = 2 * v2 - s2;
        y[i] = type === 1 ? k * v1 : u - k * v1 - v2;
      }
    }
    this.s1 = s1;
    this.s2 = s2;
  }
}
// まとめて計算するときの作業用（標本 BLK 個ぶんまで）：合計・入力・フィルターの出力・音量・残りの音量
const BLK = 128;
const YS = new Float64Array(BLK), XS = new Float64Array(BLK), FS = new Float64Array(BLK), EN = new Float64Array(BLK), AL = new Float64Array(BLK);
// ノイズ（rnd と同じ並び）を x に n 標本ぶん入れる
const noise = (x, n) => {
  let z = seed;
  for (let i = 0; i < n; i++) { z ^= z << 13; z ^= z >>> 17; z ^= z << 5; x[i] = (z >>> 0) / 2147483648 - 1; }
  seed = z;
};

// 打楽器（perc のチャンネル）。t 音程が下がる正弦波 [始め Hz, 終わり Hz, 下がる時間, 長さ, 大きさ]
//  n ノイズ [0 低域・1 帯域・2 高域, Hz, Q, 長さ, 大きさ, 何回打つか, 打つ間隔]  m 金属音 [基音 Hz, 高域フィルター Hz, 長さ, 大きさ]
//  p 倍音（銅鑼） [[比, 大きさ, 長さ]...] と基音 pf、立ち上がり sw
export const PERC = {
  k: { t: [[150, 46, 0.045, 0.42, 1]], n: [[0, 1500, 0.7, 0.025, 0.35]] },
  // w：ばちの当たる音が立つバスドラム（小さいスピーカーでも拍が聞こえる）
  w: { t: [[170, 50, 0.035, 0.3, 1], [420, 160, 0.012, 0.05, 0.5]], n: [[1, 3000, 0.7, 0.03, 0.95]] },
  // i：逆再生のシンバル。1.2 秒かけて膨らみ、次の小節の頭で消える
  i: { n: [[2, 4600, 0.7, 0.16, 0.8, 1, 0, 1.2]] },
  s: { t: [[230, 180, 0.02, 0.12, 0.5], [350, 320, 0.02, 0.07, 0.25]], n: [[1, 4200, 0.6, 0.2, 0.85]] },
  x: { n: [[1, 1300, 1.4, 0.16, 0.9, 3, 0.011]] },
  h: { m: [430, 7500, 0.05, 0.55], n: [[2, 9000, 0.7, 0.035, 0.25]] },
  o: { m: [430, 6500, 0.4, 0.5], n: [[2, 8000, 0.7, 0.3, 0.2]] },
  y: { m: [380, 5200, 1.4, 0.35], n: [[2, 7000, 0.7, 0.9, 0.12]] },
  c: { m: [330, 3800, 2.2, 0.55], n: [[2, 5500, 0.6, 1.8, 0.45]] },
  t: { t: [[210, 160, 0.05, 0.4, 0.9]], n: [[1, 900, 1, 0.05, 0.25]] },
  m: { t: [[150, 112, 0.05, 0.45, 0.9]], n: [[1, 700, 1, 0.05, 0.25]] },
  f: { t: [[108, 80, 0.06, 0.55, 0.95]], n: [[1, 500, 1, 0.06, 0.25]] },
  j: { t: [[88, 52, 0.09, 1.1, 1.1], [176, 120, 0.05, 0.18, 0.25]], n: [[0, 700, 0.8, 0.08, 0.45]] },
  d: { t: [[64, 32, 0.25, 2.2, 1.1]], n: [[0, 260, 0.7, 0.7, 0.35]] },
  g: { p: [[1, 1, 4.5], [1.47, 0.55, 3.6], [2.09, 0.38, 3], [2.56, 0.3, 2.6], [3.1, 0.2, 2], [4.3, 0.12, 1.4], [5.3, 0.07, 1]], pf: 96, sw: 0.06, n: [[0, 450, 0.7, 0.5, 0.18]] },
  z: { n: [[1, 6500, 1.1, 0.07, 0.55, 1, 0, 0.012]] },
  u: { m: [880, 6500, 0.24, 0.45], n: [[2, 8000, 0.8, 0.12, 0.2]] },
  n: { n: [[1, 2600, 2.2, 0.035, 0.85, 2, 0.022]], t: [[2100, 1900, 0.01, 0.02, 0.2]] },
  b: { t: [[1250, 1180, 0.01, 0.07, 0.75]], n: [[1, 1250, 4, 0.025, 0.3]] },
  e: { p: [[1, 1, 1.6], [2.76, 0.4, 0.9], [5.4, 0.2, 0.5]], pf: 2900, sw: 0 },
};

class PercVoice {
  constructor(sr) {
    this.sr = sr;
    this.done = true;
    this.tp = new Float64Array(4);
    this.tf = new Float32Array(4);
    this.tdf = new Float32Array(4);
    this.tm = new Float32Array(4);
    this.ta = new Float32Array(4);
    this.td = new Float32Array(4);
    this.nf = [new SVF(), new SVF()];
    this.nt = new Int8Array(2);
    this.na = new Float32Array(2);
    this.n0 = new Float32Array(2);
    this.nd = new Float32Array(2);
    this.nb = new Int32Array(2);
    this.ng = new Int32Array(2);
    this.nat = new Float32Array(2);
    this.mp = new Float64Array(6);
    this.mf = new SVF();
    this.pp = new Float64Array(8);
    this.pa = new Float32Array(8);
    this.pd = new Float32Array(8);
    this.pr = new Float32Array(8);
  }
  start(d, vel) {
    const sr = this.sr;
    this.done = false;
    this.t = 0;
    this.vel = vel;
    const T = d.t || [];
    this.ntone = T.length;
    for (let k = 0; k < T.length; k++) {
      const [f0, f1, sw, len, a] = T[k];
      this.tp[k] = 0;
      this.tf[k] = f1;
      this.tdf[k] = f0 - f1;
      this.tm[k] = Math.exp(-1 / (Math.max(sw, 0.001) * sr));
      this.ta[k] = a;
      this.td[k] = T60(len, sr);
    }
    const N = d.n || [];
    this.nnoise = N.length;
    for (let k = 0; k < N.length; k++) {
      const [type, f, q, len, a, bursts = 1, gap = 0, att = 0] = N[k];
      this.nt[k] = type;
      this.nf[k].reset();
      this.nf[k].set(f, q, sr);
      this.n0[k] = a;
      this.na[k] = att > 0 ? 0 : a;
      this.nd[k] = T60(len, sr);
      this.nb[k] = bursts;
      this.ng[k] = Math.round(gap * sr);
      this.nat[k] = att > 0 ? a / (att * sr) : 0;
    }
    this.metal = !!d.m;
    if (d.m) {
      const [f, hp, len, a] = d.m;
      this.mbase = f / sr;
      for (let k = 0; k < 6; k++) this.mp[k] = rnd() * 0.5 + 0.5;
      this.mf.reset();
      this.mf.set(hp, 0.7, sr);
      this.ma = a;
      this.md = T60(len, sr);
    }
    const P = d.p || [];
    this.npart = Math.min(8, P.length);
    for (let k = 0; k < this.npart; k++) {
      this.pp[k] = 0;
      this.pa[k] = P[k][1];
      this.pd[k] = T60(P[k][2], sr);
      this.pr[k] = (P[k][0] * (d.pf || 100)) / sr;
    }
    this.sw = d.sw ? 1 / (d.sw * sr) : 0;
    this.swv = d.sw ? 0 : 1;
  }
  render(buf, s, e) {
    while (s < e && !this.done) s += this.block(buf, s, Math.min(BLK, e - s));
  }
  // n 標本ぶん鳴らし、鳴らした数を返す。成分ごとに YS（音）と AL（残りの音量）へ足していき、AL が尽きた標本で止める
  block(buf, s, n) {
    const sr = this.sr, seed0 = seed;
    YS.fill(0, 0, n);
    AL.fill(0, 0, n);
    for (let k = 0; k < this.ntone; k++) {
      const f1 = this.tf[k], tm = this.tm[k], td = this.td[k];
      let df = this.tdf[k], p = this.tp[k], a = this.ta[k];
      for (let i = 0; i < n; i++) {
        const f = f1 + df;
        df = Math.fround(df * tm);
        p += f / sr;
        if (p >= 1) p -= 1;
        YS[i] += sin1(p) * a;
        a = Math.fround(a * td);
        AL[i] += a;
      }
      this.tdf[k] = df;
      this.tp[k] = p;
      this.ta[k] = a;
    }
    // ノイズは 1 音に 1 種類まで（PERC）。乱数を標本の順に使うので、2 種類にするときは作り方を変える
    for (let k = 0; k < this.nnoise; k++) {
      const n0 = this.n0[k], nd = this.nd[k], ng = this.ng[k];
      let a = this.na[k], up = this.nat[k], nb = this.nb[k];
      noise(XS, n);
      this.nf[k].run(XS, FS, n, this.nt[k]);
      for (let i = 0; i < n; i++) {
        if (up > 0) {
          a = Math.fround(a + up);
          if (a >= n0) { a = n0; up = 0; }
        } else a = Math.fround(a * nd);
        if (nb > 1 && ng > 0 && this.t + i > 0 && (this.t + i) % ng === 0) { nb--; a = n0; }
        YS[i] += FS[i] * a;
        AL[i] += up > 0 ? n0 : a;
      }
      this.na[k] = a;
      this.nat[k] = up;
      this.nb[k] = nb;
    }
    if (this.metal) {
      const md = this.md;
      const mp = this.mp, b = this.mbase;
      const d0 = b * METAL[0], d1 = b * METAL[1], d2 = b * METAL[2], d3 = b * METAL[3], d4 = b * METAL[4], d5 = b * METAL[5];
      let p0 = mp[0], p1 = mp[1], p2 = mp[2], p3 = mp[3], p4 = mp[4], p5 = mp[5];
      for (let i = 0; i < n; i++) {
        p0 += d0; if (p0 >= 1) p0 -= 1;
        p1 += d1; if (p1 >= 1) p1 -= 1;
        p2 += d2; if (p2 >= 1) p2 -= 1;
        p3 += d3; if (p3 >= 1) p3 -= 1;
        p4 += d4; if (p4 >= 1) p4 -= 1;
        p5 += d5; if (p5 >= 1) p5 -= 1;
        XS[i] = ((p0 < 0.5 ? 1 : -1) + (p1 < 0.5 ? 1 : -1) + (p2 < 0.5 ? 1 : -1) + (p3 < 0.5 ? 1 : -1) + (p4 < 0.5 ? 1 : -1) + (p5 < 0.5 ? 1 : -1)) / 6;
      }
      mp[0] = p0; mp[1] = p1; mp[2] = p2; mp[3] = p3; mp[4] = p4; mp[5] = p5;
      this.mf.run(XS, FS, n, 2);
      let a = this.ma;
      for (let i = 0; i < n; i++) {
        YS[i] += FS[i] * a;
        a *= md;
        AL[i] += a;
      }
      this.ma = a;
    }
    if (this.npart) {
      XS.fill(0, 0, n);
      for (let k = 0; k < this.npart; k++) {
        const dt = this.pr[k], pd = this.pd[k];
        let p = this.pp[k], a = this.pa[k];
        for (let i = 0; i < n; i++) {
          p += dt;
          if (p >= 1) p -= 1;
          XS[i] += sin1(p) * a;
          a = Math.fround(a * pd);
          AL[i] += a;
        }
        this.pp[k] = p;
        this.pa[k] = a;
      }
      let w = this.swv;
      for (let i = 0; i < n; i++) {
        if (w < 1) { w += this.sw; if (w > 1) w = 1; }
        YS[i] += XS[i] * w;
      }
      this.swv = w;
    }
    const vel = this.vel;
    for (let i = 0; i < n; i++) {
      const t = ++this.t;
      buf[s + i] += YS[i] * vel * (t < 40 ? t / 40 : 1);
      if (AL[i] < 1e-4) {
        // ここで鳴り終わり。作りすぎたノイズの分だけ、乱数を戻す（ほかの音のノイズが変わらないように）
        this.done = true;
        if (this.nnoise) { seed = seed0; for (let j = 0; j <= i; j++) rnd(); }
        return i + 1;
      }
    }
    return n;
  }
}

// 楽器の 1 音
class InstVoice {
  constructor(sr) {
    this.sr = sr;
    this.done = true;
    this.ph = new Float64Array(8);
    this.am = new Float32Array(8);
    this.dc = new Float32Array(8);
    this.rt = new Float32Array(8);
    this.f1 = new SVF();
    this.f2 = new SVF();
    this.f3 = new SVF();
    this.is = new Float32Array(3);
    this.buf = null;
  }
  start(P, e, vel) {
    const sr = this.sr;
    this.P = P;
    this.model = P.model;
    this.done = false;
    this.st = 0;
    this.t = 0;
    this.cr = 0;
    this.vel = vel * (P.gain || 1);
    this.n = e.n + (e.d || 0) / 100;
    this.from = null;
    this.gl = 0;
    this.vib = e.vib ? [e.vib[0], e.vib[1], e.vib[2] / 60] : P.vib || null;
    const env = P.env || [0.01, 0.3, 0.8, 0.2];
    this.e = 0;
    this.ea = env[0] > 0 ? 1 / (env[0] * sr) : 1;
    this.es = env[2];
    this.edc = T60(env[1], sr);
    this.erc = T60(env[3], sr);
    const f0 = 440 * Math.pow(2, (this.n - 69) / 12);
    if (this.model === 'add') {
      const parts = P.parts || [[1, 1]];
      this.np = Math.min(8, parts.length);
      for (let k = 0; k < this.np; k++) {
        const [r, a, d] = parts[k];
        this.rt[k] = r;
        this.am[k] = r * f0 < sr * 0.45 ? a : 0;
        this.dc[k] = d ? T60(d, sr) : 1;
        this.ph[k] = 0;
      }
      for (let k = this.np; k < 8; k++) { this.rt[k] = 0; this.am[k] = 0; this.dc[k] = 1; this.ph[k] = 0; }
      this.nz = P.noise || 0;
      this.chiff = P.chiff || 0;
      this.chd = T60(0.08, sr);
      this.f1.reset();
    } else if (this.model === 'fm') {
      const pr = P.pairs;
      this.np = Math.min(3, pr.length);
      for (let k = 0; k < this.np; k++) {
        const [c, m, i0, is, it, amp, adec] = pr[k];
        this.ph[2 * k] = 0;
        this.ph[2 * k + 1] = 0;
        this.rt[2 * k] = c;
        this.rt[2 * k + 1] = m;
        this.am[2 * k] = i0 / (2 * Math.PI);
        this.am[2 * k + 1] = amp;
        this.dc[2 * k] = T60(it, sr);
        this.dc[2 * k + 1] = adec ? T60(adec, sr) : 1;
      }
      for (let k = 0; k < this.np; k++) this.is[k] = pr[k][3] / (2 * Math.PI);
    } else if (this.model === 'sub') {
      this.np = P.n || 1;
      for (let k = 0; k < this.np; k++) {
        this.ph[k] = (rnd() + 1) / 2;
        const sp = this.np > 1 ? (k / (this.np - 1)) * 2 - 1 : 0;
        this.rt[k] = Math.pow(2, ((P.det || 0) * sp) / 1200);
      }
      this.f1.reset();
      this.f2.reset();
      this.f3.reset();
      if (P.form) {
        const F = P.form;
        this.f1.set(F[0][0], F[0][1], sr);
        if (F[1]) this.f2.set(F[1][0], F[1][1], sr);
        if (F[2]) this.f3.set(F[2][0], F[2][1], sr);
      }
    } else if (this.model === 'ks') {
      if (!this.buf) this.buf = new Float32Array(4096);
      const S = P.damp === undefined ? 0.3 : P.damp;
      const D = sr / f0;
      const N = Math.max(2, Math.min(4000, Math.floor(D - S - 0.1)));
      const dl = D - S - N;
      this.kn = N;
      this.kC = (1 - dl) / (1 + dl);
      this.kS = S;
      this.kg = Math.pow(10, -3 / (f0 * (P.t60 || 2) * Math.pow(261.6 / f0, P.tk === undefined ? 0.5 : P.tk)));
      const b = P.bright === undefined ? 0.6 : P.bright;
      const lp = 0.04 + b * b * 0.96;
      let y = 0;
      let mean = 0;
      for (let k = 0; k < N; k++) { y += (rnd() - y) * lp; this.buf[k] = y; mean += y; }
      mean /= N;
      const pk = Math.floor((P.pick || 0) * N);
      let mx = 1e-6;
      for (let k = N - 1; k >= 0; k--) {
        let v = this.buf[k] - mean;
        if (pk > 0 && k >= pk) v -= this.buf[k - pk] - mean;
        this.buf[k] = v;
        mx = Math.max(mx, Math.abs(v));
      }
      for (let k = 0; k < N; k++) this.buf[k] /= mx;
      this.kp = 0;
      this.kprev = 0;
      this.kx1 = 0;
      this.ky1 = 0;
      this.klv = 1;
      this.f1.reset();
      this.f1.set(P.cut || 7000, 0.7, sr);
      this.e = 1;
      this.st = 2;
    }
  }
  // 同じ音を離さずに次の高さへ（& でつないだ音）
  glide(e) {
    this.from = this.cur;
    this.n = e.n + (e.d || 0) / 100;
    this.gl = e.pt > 0 ? e.pt / 60 : this.P.glide || 0;
    this.gt = this.t;
    if (this.st === 3) { this.st = 1; }
  }
  release() {
    if (this.st !== 3) this.st = 3;
    if (this.model === 'ks') this.kg = Math.min(this.kg, Math.pow(10, -3 / ((440 * Math.pow(2, (this.n - 69) / 12)) * (this.P.rel || 0.12))));
  }
  control() {
    const P = this.P;
    const sr = this.sr;
    const t = this.t / sr;
    let n = this.n;
    if (this.from !== null) {
      const k = this.gl > 0 ? Math.min(1, (this.t - this.gt) / (this.gl * sr)) : 1;
      n = this.from + (this.n - this.from) * k;
      if (k >= 1) this.from = null;
    }
    if (P.scoop) n += P.scoop[0] * Math.max(0, 1 - t / P.scoop[1]);
    const v = this.vib;
    if (v && t > v[2]) {
      const g = t - v[2];
      n += (v[0] / 100) * Math.min(1, g / 0.35) * Math.sin(2 * Math.PI * v[1] * g);
    }
    this.cur = n;
    const f = 440 * Math.pow(2, (n - 69) / 12);
    this.inc = f / sr;
    if (P.trem) this.tg = 1 - P.trem[0] * (0.5 + 0.5 * Math.sin(2 * Math.PI * P.trem[1] * t));
    else this.tg = 1;
    if (this.model === 'add') {
      if (this.nz || this.chiff) this.f1.set(f * (P.nf || 1.5), P.nq || 1.5, sr);
    } else if (this.model === 'sub' && !P.form) {
      let c = (P.cut || 2000) * Math.pow(f / 261.6, P.kt === undefined ? 0.4 : P.kt);
      if (P.fenv) {
        const [amt, a, d] = P.fenv;
        c += amt * (t < a ? t / a : Math.exp(-(t - a) * (6.9 / d)));
      }
      this.f1.set(c, P.q || 0.7, sr);
    }
  }
  // 音程とフィルターは CR 標本ごとに決め直す。その区切りまでの標本の数（多くても n）を返す
  span(n) {
    if (--this.cr <= 0) { this.cr = CR; this.control(); }
    const m = Math.min(n, this.cr);
    this.cr -= m - 1;
    return m;
  }
  // 音量の形を n 標本ぶん EN に作る。途中で鳴り終わったら、そこまでの数を返す
  env(n) {
    let e = this.e, i = 0;
    if (this.st === 0) {
      const ea = this.ea;
      while (i < n && this.st === 0) {
        e += ea;
        if (e >= 1) { e = 1; this.st = 1; }
        EN[i++] = e;
      }
    }
    if (this.st === 1) {
      const es = this.es, dc = this.edc;
      while (i < n) {
        e = es + (e - es) * dc;
        EN[i++] = e;
        if (es === 0 && e < 1e-4) { this.done = true; break; }
      }
    } else if (this.st === 3) {
      const rc = this.erc;
      while (i < n) {
        e *= rc;
        EN[i++] = e;
        if (e < 1e-4) { this.done = true; break; }
      }
    } else while (i < n) EN[i++] = e;
    this.e = e;
    return i;
  }
  render(buf, s, e) {
    const m = this.model;
    while (s < e && !this.done) s += m === 'ks' ? this.rKs(buf, s, Math.min(BLK, e - s)) : this.block(buf, s, this.env(this.span(e - s)), m);
  }
  // n 標本ぶんの音を YS に作り、音量を掛けて足す
  block(buf, s, n, m) {
    YS.fill(0, 0, n);
    if (m === 'add') this.rAdd(n);
    else if (m === 'fm') this.rFm(n);
    else this.rSub(n);
    const vel = this.vel, tg = this.tg;
    for (let i = 0; i < n; i++) buf[s + i] += YS[i] * EN[i] * vel * tg;
    this.t += n;
    return n;
  }
  rAdd(n) {
    // 倍音は 4 つずつ同時に回す（1 つずつだと、前の標本の計算が終わるのを待つ時間が長い）。余りは大きさ 0 の倍音（start）
    const inc = this.inc, ph = this.ph, am = this.am, rt = this.rt, dc = this.dc;
    for (let k = 0; k < this.np; k += 4) {
      const s0 = inc * rt[k], s1 = inc * rt[k + 1], s2 = inc * rt[k + 2], s3 = inc * rt[k + 3];
      const c0 = dc[k], c1 = dc[k + 1], c2 = dc[k + 2], c3 = dc[k + 3];
      let p0 = ph[k], p1 = ph[k + 1], p2 = ph[k + 2], p3 = ph[k + 3];
      let a0 = am[k], a1 = am[k + 1], a2 = am[k + 2], a3 = am[k + 3];
      for (let i = 0; i < n; i++) {
        p0 += s0; if (p0 >= 1) p0 -= Math.floor(p0);
        p1 += s1; if (p1 >= 1) p1 -= Math.floor(p1);
        p2 += s2; if (p2 >= 1) p2 -= Math.floor(p2);
        p3 += s3; if (p3 >= 1) p3 -= Math.floor(p3);
        YS[i] = YS[i] + sin1(p0) * a0 + sin1(p1) * a1 + sin1(p2) * a2 + sin1(p3) * a3;
        a0 = Math.fround(a0 * c0);
        a1 = Math.fround(a1 * c1);
        a2 = Math.fround(a2 * c2);
        a3 = Math.fround(a3 * c3);
      }
      ph[k] = p0; ph[k + 1] = p1; ph[k + 2] = p2; ph[k + 3] = p3;
      am[k] = a0; am[k + 1] = a1; am[k + 2] = a2; am[k + 3] = a3;
    }
    if (this.nz || this.chiff) {
      const nz = this.nz, chd = this.chd;
      let ch = this.chiff;
      noise(XS, n);
      this.f1.run(XS, FS, n, 1);
      for (let i = 0; i < n; i++) { YS[i] += FS[i] * (nz + ch); ch *= chd; }
      this.chiff = ch;
    }
  }
  rFm(n) {
    const inc = this.inc;
    for (let k = 0; k < this.np; k++) {
      const c = 2 * k, dc = inc * this.rt[c], dm = inc * this.rt[c + 1], is = this.is[k], id = this.dc[c], ad = this.dc[c + 1];
      let pc = this.ph[c], pm = this.ph[c + 1], I = this.am[c], a = this.am[c + 1];
      for (let i = 0; i < n; i++) {
        pc += dc;
        if (pc >= 1) pc -= Math.floor(pc);
        pm += dm;
        if (pm >= 1) pm -= Math.floor(pm);
        YS[i] += sinw(pc + I * sin1(pm)) * a;
        I = Math.fround(is + (I - is) * id);
        a = Math.fround(a * ad);
      }
      this.ph[c] = pc;
      this.ph[c + 1] = pm;
      this.am[c] = I;
      this.am[c + 1] = a;
    }
  }
  rSub(n) {
    const P = this.P, np = this.np, form = P.form;
    const pulse = P.osc === 'pulse', duty = P.duty || 0.5;
    XS.fill(0, 0, n);
    for (let k = 0; k < np; k++) {
      const dt = this.inc * this.rt[k];
      let p = this.ph[k];
      for (let i = 0; i < n; i++) {
        p += dt;
        if (p >= 1) p -= 1;
        if (pulse) {
          let v = p < duty ? 1 : -1;
          v += blep(p, dt);
          v -= blep(p >= duty ? p - duty : p - duty + 1, dt);
          XS[i] += v;
        } else XS[i] += 2 * p - 1 - blep(p, dt);
      }
      this.ph[k] = p;
    }
    if (np > 1) for (let i = 0; i < n; i++) XS[i] /= np;
    if (P.noise) {
      const nz = P.noise;
      noise(FS, n);
      for (let i = 0; i < n; i++) XS[i] += FS[i] * nz;
    }
    if (!form) { this.f1.run(XS, YS, n, 0); return; }
    // 母音などの響き：3 つまでの帯域を足す
    for (let k = 0; k < 3 && form[k]; k++) {
      const g = form[k][2];
      (k === 0 ? this.f1 : k === 1 ? this.f2 : this.f3).run(XS, FS, n, 1);
      for (let i = 0; i < n; i++) YS[i] += FS[i] * g;
    }
  }
  rKs(buf, s, n) {
    n = this.env(n);
    const b = this.buf, N = this.kn, C = this.kC, S = this.kS, S1 = 1 - S, kg = this.kg, vel = this.vel;
    let kp = this.kp, prev = this.kprev, x1 = this.kx1, y1 = this.ky1, lv = this.klv, t = this.t;
    for (let i = 0; i < n; i++) {
      const y = b[kp];
      const lp = S1 * y + S * prev;
      prev = y;
      const ap = C * lp + x1 - C * y1;
      x1 = lp;
      y1 = ap;
      b[kp] = ap * kg;
      if (++kp >= N) kp = 0;
      XS[i] = y;
    }
    this.f1.run(XS, FS, n, 0);
    let i = 0;
    for (; i < n; i++) {
      const o = FS[i];
      lv = lv * 0.999 + Math.abs(o) * 0.001;
      t++;
      buf[s + i] += o * EN[i] * vel;
      if (t > 2000 && lv < 2e-4) { this.done = true; i++; break; }
    }
    this.kp = kp;
    this.kprev = prev;
    this.kx1 = x1;
    this.ky1 = y1;
    this.klv = lv;
    this.t = t;
    return i;
  }
}

// 楽器・打楽器のチャンネル：音を重ねて鳴らし、残響へも送る
class PolyChannel {
  constructor(ch, inst, sr) {
    this.ev = ch.ev;
    this.inst = inst;
    this.sr = sr;
    this.perc = ch.type === 'perc';
    const a = ((Math.max(-1, Math.min(1, ch.pan)) + 1) * Math.PI) / 4;
    this.gl = Math.cos(a) * Math.SQRT2;
    this.gr = Math.sin(a) * Math.SQRT2;
    this.gain = (this.perc ? PERC_GAIN : INST_GAIN) * ch.gain;
    this.rev = ch.rev;
    this.max = ch.poly;
    this.pool = [];
    this.voices = [];
    this.last = null;
    this.idx = 0;
    this.loopIdx = 0;
    this.tmp = new Float32Array(4096);
    // ギターのアンプ（drive：歪みの強さ）。重ねた音をまとめて歪ませるので、5 度の和音が太くなる
    this.drive = ch.drive || 0;
    if (this.drive) {
      this.amp = new Float32Array(4);
      // 音が無いときの歪みの出口の値（ここから始めないと、最初の音で「ボッ」と鳴る）
      this.amp[3] = 0.1106;
      const pole = (hz) => 1 - Math.exp((-2 * Math.PI * hz) / sr);
      this.ampA = [pole(140), pole(3800), pole(4800)];
      // bite：歪みのギラつき。1.5 kHz から上を持ち上げて、100 Hz から下を削る（合唱や太鼓の中でもギターが前に出る）
      this.bite = ch.bite || 0;
      if (this.bite) { this.edge = new Float32Array(2); this.edgeA = [pole(1500), pole(100)]; }
    }
  }
  // 低音を少し削ってから歪ませ（濁らないように）、箱の鳴りで高音を落とす
  overdrive(x, m) {
    const f = this.amp, [hp, l1, l2] = this.ampA, d = this.drive;
    let a = f[0], b = f[1], c = f[2], e = f[3];
    for (let i = 0; i < m; i++) {
      a += (x[i] - a) * hp;
      const y = (x[i] - a * 0.7) * d + 0.12, u = y < 0 ? -y : y, w = (y * (1 + 0.3 * u)) / (1 + u + 0.3 * u * u);
      // 歪みで付いた直流を抜く
      e += (w - e) * 0.002;
      b += (w - e - b) * l1;
      c += (b - c) * l2;
      x[i] = c * 0.42;
    }
    f[0] = a; f[1] = b; f[2] = c; f[3] = e;
    if (!this.bite) return;
    const [k1, k2] = this.edgeA, g = this.bite;
    let p = this.edge[0], q = this.edge[1];
    for (let i = 0; i < m; i++) {
      const v = x[i];
      p += (v - p) * k1;
      const y = v + (v - p) * g;
      q += (y - q) * k2;
      x[i] = y - q * 0.7;
    }
    this.edge[0] = p; this.edge[1] = q;
  }
  setLoop(loopTick) {
    let k = this.ev.findIndex((e) => e.t >= loopTick);
    if (k < 0) k = this.ev.length;
    this.loopIdx = k;
  }
  wrap() { this.idx = this.loopIdx; }
  // 楽譜をやめて、伸びている音を離す（段が替わって抜けるとき）
  quit() { this.idx = this.loopIdx = this.ev.length; for (const v of this.voices) if (!v.done && v.st !== 3) v.release(); }
  seek(tick) {
    const k = this.ev.findIndex((e) => e.t >= tick);
    this.idx = k < 0 ? this.ev.length : k;
  }
  nextTick() {
    const e = this.ev[this.idx];
    let t = e ? e.t : Infinity;
    for (const v of this.voices) if (!v.done && v.st !== 3 && v.g < t) t = v.g;
    return t;
  }
  events(tick) {
    for (const v of this.voices) if (!v.done && v.st !== 3 && v.g <= tick) v.release();
    while (this.idx < this.ev.length && this.ev[this.idx].t <= tick) this.trigger(this.ev[this.idx++]);
  }
  // 鳴らす音を用意する。重ねられる数（poly）を超えたら、いちばん古い音を止めて使う
  voice() {
    let v;
    if (this.voices.length >= this.max) v = this.voices.shift();
    else v = this.pool.pop() || (this.perc ? new PercVoice(this.sr) : new InstVoice(this.sr));
    this.voices.push(v);
    return v;
  }
  trigger(e) {
    const vel = Math.pow(e.v / 15, 1.5);
    if (this.perc) {
      const v = this.voice();
      v.g = Infinity;
      v.st = 3;
      v.start(PERC[e.d], vel);
      return;
    }
    const P = this.inst[e.i];
    if (!P || !P.model) return;
    const L = this.last;
    if (e.sl && L && !L.done && L.st !== 3 && L.P === P) {
      L.glide(e);
      L.g = e.g;
      return;
    }
    const v = this.voice();
    v.start(P, e, vel);
    v.g = e.g;
    this.last = v;
  }
  render(L, R, RV, off, m, tick0, tps) {
    const tmp = this.tmp;
    // 鳴る音が 1 つも無い区切りは、楽譜を見るだけで終える
    if (!this.voices.length && tick0 + (m - 1) * tps < this.nextTick()) return;
    tmp.fill(0, 0, m);
    let s = 0;
    while (s < m) {
      this.events(tick0 + s * tps);
      const nt = this.nextTick();
      let e = m;
      if (nt !== Infinity) {
        const k = Math.ceil((nt - tick0) / tps - 1e-9);
        if (k < e) e = Math.max(k, s + 1);
      }
      for (const v of this.voices) if (!v.done) v.render(tmp, s, e);
      s = e;
    }
    if (this.drive) this.overdrive(tmp, m);
    const g = this.gain;
    const gl = g * this.gl;
    const gr = g * this.gr;
    const rv = g * this.rev;
    for (let i = 0; i < m; i++) {
      const x = tmp[i];
      L[off + i] += x * gl;
      R[off + i] += x * gr;
      RV[off + i] += x * rv;
    }
    // 鳴り終わった音を並びから外して使い回しに戻す（配列を作らずに詰める）
    const vs = this.voices;
    let w = 0;
    for (let k = 0; k < vs.length; k++) {
      if (vs[k].done) this.pool.push(vs[k]);
      else vs[w++] = vs[k];
    }
    vs.length = w;
  }
}

// ---------------------------------------------------------------- 合唱（歌詞を歌う。チャンネルの type が vox）
//  声帯の音（歌い手の人数ぶんののこぎり波）を、口の中の響き（5 つの帯域）に通す。響きの形を、子音 → 母音 → 子音と動かして言葉にする。
//  同じ言葉を歌う人たちは響きを 1 つにまとめるので、人数を増やしても軽い（1 つのチャンネルは、少しずらした 2 組）
//  { type: 'vox', voice: 's'|'a'|'t'|'b'（女声の高・低、男声の高・低）, mml（音符。和音も書ける）, words（音節を空白で区切る。& でつないだ音は、前の母音のまま伸ばす）, vib, det }
//  音節の字：c チ・G ヂ・z ツ・S シ・N ニャ・j ヤ行・w ワ行。ほかは読みのまま（'dra ko ma Nus' = draco magnus）
//  本物の聖歌の録音と比べて合わせた所：5〜8 kHz は最大の帯域より 30 dB ほど下（大きいとシャリシャリする）、子音の雑音は母音より 16 dB ほど下、
//  濁音のうなりと鼻音は 7〜17 dB 下（大きいと言葉がこもる）、音ごとの大きさは level() でそろえる
// 母音の響き [周波数 Hz][大きさ dB][幅 Hz]（Csound のマニュアルの付録 D「Formant Values」の表）
const FM = (f, a, b) => ({ f, a, b });
// 表はオペラの独唱の値なので、合唱の録音に合わせて上の響きを直す（dB）。ラテン語の e・o は口の開いた音なので、下の 2 つを上げる（Hz）
const BRIGHT = { s: [0, 3, 5, 3, 3], a: [0, 4, 3, 5, 8], t: [0, 1, -7, -8, -4], b: [0, 1, -6, -7, -4] };
const OPEN = { e: { s: [170, -60], a: [160, 130], t: [125, 20], b: [95, 30] }, o: { s: [80, 60], a: [70, 60], t: [90, 60], b: [80, 80] } };
const VOWEL = {
  s: {
    a: FM([800, 1150, 2900, 3900, 4950], [0, -6, -32, -20, -50], [80, 90, 120, 130, 140]),
    e: FM([350, 2000, 2800, 3600, 4950], [0, -20, -15, -40, -56], [60, 100, 120, 150, 200]),
    i: FM([270, 2140, 2950, 3900, 4950], [0, -12, -26, -26, -44], [60, 90, 100, 120, 120]),
    o: FM([450, 800, 2830, 3800, 4950], [0, -11, -22, -22, -50], [40, 80, 100, 120, 120]),
    u: FM([325, 700, 2700, 3800, 4950], [0, -16, -35, -40, -60], [50, 60, 170, 180, 200]),
  },
  a: {
    a: FM([800, 1150, 2800, 3500, 4950], [0, -4, -20, -36, -60], [80, 90, 120, 130, 140]),
    e: FM([400, 1600, 2700, 3300, 4950], [0, -24, -30, -35, -60], [60, 80, 120, 150, 200]),
    i: FM([350, 1700, 2700, 3700, 4950], [0, -20, -30, -36, -60], [50, 100, 120, 150, 200]),
    o: FM([450, 800, 2830, 3500, 4950], [0, -9, -16, -28, -55], [70, 80, 100, 130, 135]),
    u: FM([325, 700, 2530, 3500, 4950], [0, -12, -30, -40, -64], [50, 60, 170, 180, 200]),
  },
  t: {
    a: FM([650, 1080, 2650, 2900, 3250], [0, -6, -7, -8, -22], [80, 90, 120, 130, 140]),
    e: FM([400, 1700, 2600, 3200, 3580], [0, -14, -12, -14, -20], [70, 80, 100, 120, 120]),
    i: FM([290, 1870, 2800, 3250, 3540], [0, -15, -18, -20, -30], [40, 90, 100, 120, 120]),
    o: FM([400, 800, 2600, 2800, 3000], [0, -10, -12, -12, -26], [70, 80, 100, 130, 135]),
    u: FM([350, 600, 2700, 2900, 3300], [0, -20, -17, -14, -26], [40, 60, 100, 120, 120]),
  },
  b: {
    a: FM([600, 1040, 2250, 2450, 2750], [0, -7, -9, -9, -20], [60, 70, 110, 120, 130]),
    e: FM([400, 1620, 2400, 2800, 3100], [0, -12, -9, -12, -18], [40, 80, 100, 120, 120]),
    i: FM([250, 1750, 2600, 3050, 3340], [0, -30, -16, -22, -28], [60, 90, 100, 120, 120]),
    o: FM([400, 750, 2400, 2600, 2900], [0, -11, -21, -20, -40], [40, 80, 100, 120, 120]),
    u: FM([350, 600, 2400, 2675, 2950], [0, -20, -32, -28, -36], [40, 80, 100, 120, 120]),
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
  // G：ヂ（angeli の g）
  G: { loc: [300, 1900, 2600], seg: [BAR(38), { d: 42, tr: 3, av: 0.22, af: 0.55, ff: 3000, fq: 0.9 }] },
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
// 同じ響き（id）と高さの値は覚えておく（曲を組み立てる時間のほとんどがこの計算）
const LV = new Map();
const amp = (id, V, ns) => {
  let q = 0;
  for (const n of ns) { const k = `${id} ${n}`; let x = LV.get(k); if (x === undefined) LV.set(k, x = level(n, V)); q += x ** 2; }
  return Math.sqrt(q / ns.length);
};
const even = (voice, c, ns) => Math.pow(0.3 / amp(voice + c, VOWEL[voice][c], ns), 0.85);
const dur = (l) => l.reduce((a, s) => a + s.d, 0);

// 音節 'dra' 'Nus' 'kau' → { on, v, co }
function syllable(w) {
  const m = /^([^aeiou]*)([aeiou]+)([^aeiou]*)$/.exec(w);
  if (!m) throw new Error(`音節 ${w} が読めない`);
  for (const c of m[1]) if (!CONS[c]) throw new Error(`子音 ${c}（${w}）がない`);
  for (const c of m[3]) if (!CODA[c]) throw new Error(`終わりの子音 ${c}（${w}）がない`);
  return { w, on: [...m[1]], v: [...m[2]], co: [...m[3]] };
}

// 音符（同じ時刻の音は 1 つの和音）と歌詞から、響きの動き（key）と声の高さ（pit）の並びを作る。時刻は tick
function sing(ev, words, voice, bpm, loop, end, warn) {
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
    const y = Y[i], s = S[i], pv = Y[i - 1], nx = i + 1 < n ? Y[i + 1] : null, v0 = vow(s.v[0]);
    // 子音が縮む割合：前の音節（自分の子音のぶんだけ短くなる）と自分の長さに合わせる
    const room = (a, b, co, on) => { const slot = (b - a) / tk(1); return Math.min(1, (0.5 * slot) / Math.max(1, co + on)); };
    const kOn = pv ? room(pv.t, y.t, coLen(S[i - 1]), onLen(s)) : 1;
    const kCo = nx ? room(y.t, nx.t, coLen(s), onLen(S[i + 1])) : 1;
    // 前の子音
    let t = y.t - tk(onLen(s) * kOn);
    const first = y.t === loop;
    // 声の高さは、子音の始めに次の高さへ移る
    out.push({ t, first, p: 1, ns: y.notes[0].ns, lv: even(voice, s.v[0], y.notes[0].ns), v: y.notes[0].v, gl: pv && t - pv.end < tk(30) ? 0.035 : 0 });
    let fac = 1; const base = amp(voice + s.v[0], v0, y.notes[0].ns), as = (id, V, ns, b) => b / amp(voice + id, V, ns);
    s.on.forEach((c, j) => {
      const C = CONS[c], bk = C.back && C.back[j === s.on.length - 1 ? s.v[0] : 'a'];
      for (const [q, g] of C.seg.entries()) {
        const V = g.vow && T[g.vow];
        if (V) fac = as(g.vow, V, y.notes[0].ns, base); else if (g.f) fac = as(`${c}<${q}`, { f: scale(g.f), a: g.a, b: NB }, y.notes[0].ns, base);
        key(t, { first, tr: g.tr * Math.max(0.5, kOn), f: V ? V.f : g.f && scale(g.f), a: V ? V.a : g.a, b: V ? V.b : g.f && NB, av: (g.av ?? 0) * fac, ah: g.ah ?? 0, af: g.af ?? 0, ff: bk || g.ff, fq: g.fq });
        t += tk(g.d * kOn);
      }
    });
    // 母音へ：子音の口の形（loc）から始めて、母音の形へ寄せる
    const lc = s.on.length ? CONS[s.on[s.on.length - 1]] : null;
    const loc = lc && lc.loc;
    if (loc) key(y.t, { tr: 2, f: [loc[0] * body, loc[1] * body * 0.6 + v0.f[1] * 0.4, loc[2] * body * 0.6 + v0.f[2] * 0.4, v0.f[3], v0.f[4]], a: v0.a, b: v0.b, av: 0.9, ah: 0.05, af: 0, acc: 1 });
    key(y.t + tk(loc ? 3 : 0), { tr: lc && lc.glide ? lc.glide : loc ? 48 : s.on.length ? 24 : 30, f: v0.f, a: v0.a, b: v0.b, av: 1, ah: 0, af: 0, acc: loc ? 0 : 1 });
    // & でつないだ音：母音のまま高さだけ動かす
    for (const g of y.notes.slice(1)) out.push({ t: g.t, p: 1, ns: g.ns, lv: even(voice, s.v[0], g.ns), v: g.v, gl: 0.075 });
    const nextOn = nx ? nx.t - tk(onLen(S[i + 1]) * kCo) : Infinity;
    let end = Math.min(y.g, nextOn);
    const cs = tk(coLen(s) * kCo);
    let ve = Math.max(y.t + tk(30), end - cs);
    // 二重母音（au）：後ろの 4 割で次の母音へ
    if (s.v[1]) { const w = vow(s.v[1]); key(y.t + (ve - y.t) * 0.58, { tr: 80, f: w.f, a: w.a, b: w.b, av: 0.95, ah: 0, af: 0 }); }
    let tt = ve; fac = 1;
    const lastN = y.notes[y.notes.length - 1].ns, bc = amp(voice + s.v[s.v.length - 1], vow(s.v[s.v.length - 1]), lastN);
    for (const c of s.co) for (const [q, g] of CODA[c].entries()) {
      if (g.f) fac = as(`${c}>${q}`, { f: scale(g.f), a: g.a, b: NB }, lastN, bc);
      key(tt, { tr: g.tr * Math.max(0.5, kCo), f: g.f && scale(g.f), a: g.a, b: g.f && NB, av: (g.av ?? 0) * fac, ah: 0, af: g.af ?? 0, ff: g.ff, fq: g.fq });
      tt += tk(g.d * kCo);
    }
    end = Math.max(tt, end);
    // 次の音節の子音まで間があれば、声を閉じる
    if (nextOn - end > tk(6)) key(end, { tr: s.co.length ? 26 : 60, av: 0, ah: 0, af: 0 });
    y.end = end;
  }
  // ループの頭の言葉の子音は拍の前に出るので、曲の終わりにも同じものを置く
  for (const e of out.filter((o) => o.t < loop && o.first)) out.push({ ...e, t: end - (loop - e.t) });
  out.sort((a, b) => a.t - b.t);
  return out;
}

// ---------------------------------------------------------------- 合成
// 子音の雑音の大きさ（母音は level() で 0.3 にそろえてある）
const HISS = 0.085;
// 合唱だけの乱数（ほかの楽器のノイズの並びを変えないように、別に持つ）
let vseed = 0x2f6e2b1;
const vrnd = () => { vseed ^= vseed << 13; vseed ^= vseed >>> 17; vseed ^= vseed << 5; return (vseed >>> 0) / 2147483648 - 1; };
const gauss = () => (vrnd() + vrnd() + vrnd()) * 0.9;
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
// 口の形と声の高さを決め直す間隔（標本）
const VR = 64;
const VX = new Float64Array(VR), VN = new Float64Array(VR), VY = new Float64Array(VR);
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
      this.ph[i] = (vrnd() + 1) / 2; this.det[i] = gauss() * (ch.det ?? 11); this.vr[i] = 5.5 + vrnd() * 0.75; this.vp[i] = (vrnd() + 1) / 2; this.vd[i] = 0.8 + vrnd() * 0.35; this.am[i] = 0.85 + 0.15 * vrnd();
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
        this.from[i] = e.gl ? this.cur[i] || nn : nn - 0.35 - 0.3 * Math.abs(vrnd());
        this.to[i] = nn; this.gt[i] = 0; this.gs[i] = 1 / ((e.gl || 0.06) * (1 + 0.35 * vrnd()) * this.sr);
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
    const n = Math.max(1, Math.round((e.tr / 1000) * this.sr / VR));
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
    VX.fill(0, 0, n);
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
      // のこぎり波：角の前後の標本だけ、なめらかに直す
      const top = 1 - d, A2 = 2 * A;
      for (let j = 0; j < n; j++) {
        p += d;
        if (p >= 1) p -= 1;
        VX[j] += A2 * p - A;
        if (p < d) { const q = p / d; VX[j] -= (q + q - q * q - 1) * A; } else if (p > top) { const q = (p - 1) / d; VX[j] -= (q * q + q + q + 1) * A; }
      }
      this.ph[i] = p;
    }
    const inv = 1 / Math.sqrt(this.n);
    // 息：声の音に混ぜて、口の響きを通す
    const v0 = this.pav, v1 = c[15] * this.vel * this.lg * (1 + 0.28 * this.acc), h0 = this.pah, h1 = c[16] * this.vel * this.lg * 0.5, f0 = this.paf, f1 = c[17] * this.vel * HISS, air = h0 > 1e-4 || h1 > 1e-4;
    if (air || f0 > 1e-5 || f1 > 1e-5) { let z = vseed; for (let j = 0; j < n; j++) { z ^= z << 13; z ^= z >>> 17; z ^= z << 5; VN[j] = (z >>> 0) / 2147483648 - 1; } vseed = z; }
    const dv = ((v1 - v0) * inv) / n;
    let q = v0 * inv;
    for (let j = 0; j < n; j++) { q += dv; VX[j] *= q; }
    if (air) { const dh = (h1 - h0) / n; q = h0; for (let j = 0; j < n; j++) { q += dh; VX[j] += VN[j] * q; } }
    this.pav = v1; this.pah = h1;
    this.wa = (this.wa || 0) + (gauss() * 0.02 - (this.wa || 0)) * Math.min(1, dt * 5); this.wb = (this.wb || 0) + (gauss() * 0.03 - (this.wb || 0)) * Math.min(1, dt * 5);
    // 口の響き。声が高いときは、一番下の響きを声の高さまで上げる（歌い手がしていること）。となりどうしは向きを逆にして、間が抜けないようにする
    for (let k = 0; k < 4; k++) {
      // ほとんど聞こえない響きは計算しない
      const a = c[5 + k] * (k & 1 ? -1 : 1);
      if (a < 0.004 && a > -0.004 && this.ga[k] < 0.004 && this.ga[k] > -0.004) { this.ga[k] = a; continue; }
      let f = c[k] * (1 + (k === 0 ? this.wa : k === 1 ? this.wb : 0) * 4);
      if (k === 0 && f < hi * 1.02) f = hi * 1.02;
      if (k === 1 && f < hi * 1.9 && f < c[0] * 2.4) f = Math.max(f, Math.min(hi * 1.9, c[0] * 2.4));
      const bw = Math.max(c[10 + k] * 1.55, k < 2 ? hi * 0.3 : hi * 0.2);
      this.f[k].set(f, f / bw, sr);
      this.f[k].add(VX, out, n, this.ga[k], a);
      this.ga[k] = a;
    }
    // 摩擦（s・f・破裂）
    if (f0 > 1e-5 || f1 > 1e-5) { this.ff.set(c[18], c[19], sr); this.ff.add(VN, out, n, f0, f1); }
    this.paf = f1;
  }
}
class VoxChannel {
  constructor(ch, inst, sr) {
    this.sr = sr;
    const U = ch.units || [{ pan: -0.52, late: 0.004, shift: 0.965 }, { pan: 0.52, late: 0.019, shift: 1.04 }];
    this.ch = ch;
    this.u = U.map((o) => new Choir(ch, sr, { n: ch.n || 4, ...o }));
    this.gain = 0.2 * ch.gain / Math.sqrt(U.length);
    this.rev = ch.rev;
    this.pans = U.map((o) => { const a = ((Math.max(-1, Math.min(1, ch.pan + o.pan)) + 1) * Math.PI) / 4; return [Math.cos(a) * Math.SQRT2, Math.sin(a) * Math.SQRT2]; });
  }
  setLoop(l) { for (const u of this.u) u.setLoop(l); }
  wrap() { for (const u of this.u) u.wrap(); }
  quit() { for (const u of this.u) { u.idx = u.loopIdx = u.ev.length; u.take({ tr: 90, av: 0, ah: 0, af: 0 }); } }
  seek(t) { for (const u of this.u) u.seek(t); }
  render(L, R, RV, off, m, tick0, tps) {
    for (let k = 0; k < this.u.length; k++) {
      const u = this.u[k], [pl, pr] = this.pans[k], late = u.late * this.sr * tps, g = this.gain, gl = g * pl, gr = g * pr, rv = g * this.rev;
      let s = 0;
      while (s < m) {
        const n = Math.min(VR, m - s), t = tick0 + s * tps - late;
        while (u.idx < u.ev.length && u.ev[u.idx].t <= t) u.take(u.ev[u.idx++]);
        VY.fill(0, 0, n);
        u.step(VY, n);
        for (let i = 0; i < n; i++) { const x = VY[i]; L[off + s + i] += x * gl; R[off + s + i] += x * gr; RV[off + s + i] += x * rv; }
        s += n;
      }
    }
  }
}

// 残響（Freeverb）。size 0〜1 で広さ、damp 0〜1 で高音の吸われ方
class Reverb {
  constructor(sr, o = {}) {
    const k = sr / 44100;
    const mk = (n) => ({ b: new Float32Array(Math.max(8, Math.round(n * k))), p: 0, f: 0 });
    const C = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
    const A = [556, 441, 341, 225];
    this.cl = C.map(mk);
    this.cr = C.map((n) => mk(n + 23));
    this.al = A.map(mk);
    this.ar = A.map((n) => mk(n + 23));
    this.fb = 0.28 * (o.size === undefined ? 0.75 : o.size) + 0.7;
    this.damp = (o.damp === undefined ? 0.35 : o.damp) * 0.4;
    this.wet = (o.wet === undefined ? 1 : o.wet) * 3;
    this.ol = new Float32Array(4096);
    this.or = new Float32Array(4096);
  }
  side(cs, as, inp, out, n) {
    out.fill(0, 0, n);
    const fb = this.fb, d = this.damp, d1 = 1 - d;
    const R = Math.fround;
    // くし形フィルター 8 本を 4 本ずつ同時に回す（どれかの輪の終わりで区切る）
    for (let k = 0; k < 8; k += 4) {
      const A = cs[k], B = cs[k + 1], C = cs[k + 2], D = cs[k + 3];
      const a = A.b, b = B.b, c = C.b, e = D.b;
      const la = a.length, lb = b.length, lc = c.length, le = e.length;
      let p0 = A.p, p1 = B.p, p2 = C.p, p3 = D.p, f0 = A.f, f1 = B.f, f2 = C.f, f3 = D.f;
      for (let i = 0; i < n;) {
        const end = Math.min(n, i + la - p0, i + lb - p1, i + lc - p2, i + le - p3);
        for (; i < end; i++) {
          const x = inp[i] * 0.015, y0 = a[p0], y1 = b[p1], y2 = c[p2], y3 = e[p3];
          f0 = y0 * d1 + f0 * d;
          f1 = y1 * d1 + f1 * d;
          f2 = y2 * d1 + f2 * d;
          f3 = y3 * d1 + f3 * d;
          a[p0++] = x + f0 * fb;
          b[p1++] = x + f1 * fb;
          c[p2++] = x + f2 * fb;
          e[p3++] = x + f3 * fb;
          out[i] = R(R(R(out[i] + y0) + y1) + y2) + y3;
        }
        if (p0 >= la) p0 = 0;
        if (p1 >= lb) p1 = 0;
        if (p2 >= lc) p2 = 0;
        if (p3 >= le) p3 = 0;
      }
      A.p = p0; B.p = p1; C.p = p2; D.p = p3;
      A.f = f0; B.f = f1; C.f = f2; D.f = f3;
    }
    // オールパス 4 段（順に通す）
    const [A, B, C, D] = as, a = A.b, b = B.b, c = C.b, e = D.b;
    const la = a.length, lb = b.length, lc = c.length, le = e.length;
    let p0 = A.p, p1 = B.p, p2 = C.p, p3 = D.p;
    for (let i = 0; i < n;) {
      const end = Math.min(n, i + la - p0, i + lb - p1, i + lc - p2, i + le - p3);
      for (; i < end; i++) {
        let x = out[i], y = a[p0];
        a[p0++] = x + y * 0.5; x = R(y - x); y = b[p1];
        b[p1++] = x + y * 0.5; x = R(y - x); y = c[p2];
        c[p2++] = x + y * 0.5; x = R(y - x); y = e[p3];
        e[p3++] = x + y * 0.5;
        out[i] = y - x;
      }
      if (p0 >= la) p0 = 0;
      if (p1 >= lb) p1 = 0;
      if (p2 >= lc) p2 = 0;
      if (p3 >= le) p3 = 0;
    }
    A.p = p0; B.p = p1; C.p = p2; D.p = p3;
  }
  process(inp, L, R, n) {
    this.side(this.cl, this.al, inp, this.ol, n);
    this.side(this.cr, this.ar, inp, this.or, n);
    const w = this.wet;
    for (let i = 0; i < n; i++) { L[i] += this.ol[i] * w; R[i] += this.or[i] * w; }
  }
}

// 続きから流す位置：フレーズ（4 小節）の途中から始めると唐突なので、その頭へ戻す
export function resumeTick(c, t) {
  if (!(t > c.loop && t < c.T)) return 0;
  const ph = c.bar * 4;
  return c.loop + Math.floor((t - c.loop) / ph) * ph;
}

// 大きすぎる音をなだらかに抑える
const soft = (x) => (x > 0.8 ? 0.8 + 0.2 * Math.tanh((x - 0.8) / 0.2) : x < -0.8 ? -0.8 - 0.2 * Math.tanh((-x - 0.8) / 0.2) : x);

export class ChipSynth {
  constructor(sr) {
    this.sr = sr;
    this.song = null;
    this.voices = [];
    this.tick = 0;
    this.mul = 1;
    this.fade = 1;
    this.fadeTo = 1;
    this.next = null;
    // いま鳴らしている段（チャンネルの layer）と、次の段へ移る位置（tick。0 なら予定なし）
    this.layer = 0;
    this.turn = 0;
    // 先に組み立てておいた曲と、組み立てている途中の曲（todo。wait は次の 1 チャンネルまでの標本の数）
    this.made = new Map();
    this.todo = [];
    this.wait = 0;
    // 曲ごとの、最後に鳴っていた位置（tick）
    this.pos = new Map();
    this.master = 0.7;
    this.frameLen = sr / FPS;
    this.sm = 1 - Math.exp(-1 / (0.0008 * sr));
    this.lpA = 1 - Math.exp((-2 * Math.PI * 12000) / sr);
    this.hpR = 1 - (2 * Math.PI * 30) / sr;
    this.f = [0, 0, 0, 0, 0, 0];
    this.rv = new Float32Array(4096);
    this.reverb = null;
  }
  // メッセージ：{ song, lib, name, resume, skip } 曲を流す（resume：同じ name の曲を前に止めたところから、skip：前奏を飛ばす）
  //  { layer } 次の小節の頭から、チャンネルの layer がその番号の楽器に替える（layer のないチャンネルは、そのまま鳴り続ける）
  //  { prep, lib, name } 曲を先に組み立てておく（流し始めで待たせないように）  { tempo } 速さの倍率  { stop } 止める
  message(m) {
    if (m.prep && !this.made.has(m.name) && !this.todo.some((q) => q.name === m.name)) this.todo.push({ s: m.prep, lib: m.lib, name: m.name, i: 0, c: null });
    if (m.song) {
      while (this.todo.some((q) => q.name === m.name)) this.build();
      const c = this.made.get(m.name) || compileSong(m.song, m.lib).song;
      // 流し終わった曲は手放す
      if (!this.made.has(m.name)) for (const [k, v] of this.made) if (v.used) this.made.delete(k);
      if (this.made.has(m.name)) this.made.get(m.name).used = true;
      c.name = m.name;
      c.resume = !!m.resume;
      c.skip = !!m.skip;
      if (this.song && this.fade > 0) { this.next = c; this.fadeTo = 0; }
      else this.start(c);
    }
    if (m.layer && this.song && m.layer !== this.layer) this.turn = (Math.floor(this.tick / this.song.bar) + 1) * this.song.bar;
    if (m.tempo) this.mul = m.tempo;
    if (m.stop) { this.next = null; this.fadeTo = 0; }
  }
  // 先に渡された曲を、1 チャンネルだけ組み立てる（まとめて組み立てると、その間の音が途切れる）
  build() {
    const q = this.todo[0], c = compileSong({ ...q.s, ch: [q.s.ch[q.i++]] }, q.lib).song;
    if (q.c) q.c.ch.push(...c.ch); else q.c = c;
    if (q.i >= q.s.ch.length) { this.todo.shift(); this.made.set(q.name, q.c); }
  }
  start(c) {
    this.leave();
    this.song = c;
    this.tick = c.skip ? c.loop : c.resume ? resumeTick(c, this.pos.get(c.name)) : 0;
    this.layer = c.layer;
    this.turn = 0;
    this.fade = 1;
    this.fadeTo = 1;
    this.voices = c.ch.map((ch) => {
      const v = ch.type === 'vox' ? new VoxChannel(ch, c.inst, this.sr) : ch.type === 'inst' || ch.type === 'perc' ? new PolyChannel(ch, c.inst, this.sr) : new Voice(ch, c.inst, this.sr);
      v.setLoop(c.loop);
      if (this.tick) v.seek(this.tick);
      v.layer = ch.layer;
      v.hit = ch.hit;
      v.off = ch.layer !== undefined && ch.layer !== c.layer;
      return v;
    });
    this.reverb = c.ch.some((ch) => ch.rev > 0) ? new Reverb(this.sr, c.reverb || {}) : null;
    if (this.onStart) this.onStart({ name: c.name, at: this.tick / c.bar, loop: c.loop / c.bar, end: c.T / c.bar });
  }
  // 次の段へ移る：入ってくる楽器はこの小節から鳴らし、抜ける楽器は伸びている音を離す。hit のあるチャンネルは、入った合図の一打を足す
  change() {
    this.layer++;
    for (const v of this.voices) {
      if (v.layer === undefined) continue;
      if (v.layer !== this.layer) { if (!v.off) v.quit(); continue; }
      v.off = false;
      v.seek(this.turn);
      for (const d of v.hit || '') v.trigger({ d, v: 15 });
    }
    this.turn = 0;
    if (this.onLayer) this.onLayer();
  }
  // 鳴っていた曲の位置を覚える
  leave() { if (this.song && this.song.name) this.pos.set(this.song.name, this.tick); }
  render(L, R, n) {
    L.fill(0);
    R.fill(0);
    if (this.todo.length && (this.wait -= n) <= 0) { this.build(); this.wait = this.sr * 0.05; }
    const song = this.song;
    if (!song) return;
    const RV = this.rv;
    RV.fill(0, 0, n);
    let i = 0;
    while (i < n) {
      if (this.turn && this.tick >= this.turn) this.change();
      if (this.tick >= song.T) {
        this.tick -= song.T - song.loop;
        for (const v of this.voices) v.wrap();
      }
      const tps = ((song.bpm / 60) * TPQ * this.mul) / this.sr;
      const m = Math.min(n - i, Math.max(1, Math.ceil(((this.turn || song.T) - this.tick) / tps)));
      for (const v of this.voices) {
        if (v.off) continue;
        if (v instanceof PolyChannel || v instanceof VoxChannel) v.render(L, R, RV, i, m, this.tick, tps);
        else v.render(L, R, i, m, this.tick, tps, this.frameLen, this.sm);
      }
      this.tick += m * tps;
      i += m;
    }
    if (this.reverb) this.reverb.process(RV, L, R, n);
    // 仕上げ：低音の偏りを除き、高音を少し丸め、大きすぎる音を抑える。曲の切り替えは短くフェード
    const f = this.f, lpA = this.lpA, hpR = this.hpR, to = this.fadeTo;
    const fs = 1 / (0.04 * this.sr);
    const g = this.master * song.gain;
    let fade = this.fade, xl = f[0], yl = f[1], xr = f[2], yr = f[3], l = f[4], r = f[5];
    let s = 0;
    for (; s < n; s++) {
      if (fade !== to) {
        fade += to > fade ? fs : -fs;
        if (fade <= 0) break;
        if (fade > 1) fade = 1;
      }
      const il = L[s] * g * fade;
      const ir = R[s] * g * fade;
      yl = il - xl + hpR * yl;
      xl = il;
      yr = ir - xr + hpR * yr;
      xr = ir;
      l += (yl - l) * lpA;
      r += (yr - r) * lpA;
      L[s] = soft(l);
      R[s] = soft(r);
    }
    f[0] = xl; f[1] = yl; f[2] = xr; f[3] = yr; f[4] = l; f[5] = r;
    this.fade = fade;
    if (s < n) {
      // 消えきったら次の曲へ（新しい曲は次のブロックから鳴る）
      this.fade = 0;
      if (this.next) { const c = this.next; this.next = null; this.start(c); }
      else { this.leave(); this.song = null; }
      L.fill(0, s);
      R.fill(0, s);
    }
  }
}

// 効果音を同時に鳴らす数の上限
const SFX_VOICES = 64;
// AudioWorklet として読み込まれたとき
if (typeof registerProcessor === 'function') {
  registerProcessor('chip', class extends AudioWorkletProcessor {
    constructor() {
      super();
      this.syn = this.make();
      // 最後に受け取った曲と速さ（音源を作り直したときに戻す）
      this.keep = {};
      // 効果音：録音した波形を受け取っておき、鳴らす合図が来たらここで混ぜる（2 つ目の出力）。
      // 効果音 1 回ごとに音声ノードを作ると、iPhone でランの終盤に落ちる疑いがあるため（1 ランで 2〜3 万個になる）
      this.sfxBufs = new Map();
      this.sfxVoices = [];
      this.port.onmessage = (e) => {
        const m = e.data || {};
        if (m.sfxBuf) { this.sfxBufs.set(m.sfxBuf, m.data); return; }
        if (m.sfxPlay) {
          const d = this.sfxBufs.get(m.sfxPlay);
          if (!d) return;
          // 同時に鳴らす数の上限（超えたら、いちばん古い音を止める）
          if (this.sfxVoices.length >= SFX_VOICES) this.sfxVoices.shift();
          this.sfxVoices.push({ d, i: 0 });
          return;
        }
        if (m.song) { this.keep.song = m; delete this.keep.layer; }
        if (m.layer) this.keep.layer = m;
        if (m.stop) delete this.keep.song;
        if (m.tempo) this.keep.tempo = m.tempo;
        try { this.syn.message(m); } catch (err) { this.port.postMessage({ error: String(err && err.message || err) }); }
      };
    }
    // 音源。曲が鳴りはじめたら、曲の名前・始まりの小節・ループの始まりと終わりの小節・時刻（知らせは画面が重いと遅れて届く）を、次の段へ移ったら、そのことを知らせる
    make() { const s = new ChipSynth(sampleRate); s.onStart = (m) => this.port.postMessage({ started: { ...m, t: currentTime } }); s.onLayer = () => this.port.postMessage({ layered: true }); return s; }
    process(inputs, outputs) {
      this.mixSfx(outputs[1] && outputs[1][0]);
      const o = outputs[0];
      const L = o[0];
      if (!L) return true;
      const R = o[1] || (this.tmp && this.tmp.length === L.length ? this.tmp : (this.tmp = new Float32Array(L.length)));
      try { this.syn.render(L, R, L.length); } catch (err) { L.fill(0); R.fill(0); this.reset(String(err && err.message || err)); return true; }
      // 数でない値（NaN など）が出たら、その分は無音にして音源を作り直す（そのまま流すと出口のコンプレッサーが壊れて、効果音まで鳴らなくなる）
      for (let s = 0; s < L.length; s++) {
        if (!Number.isFinite(L[s] + R[s])) { L.fill(0); R.fill(0); this.reset('nan'); return true; }
      }
      if (!o[1]) for (let s = 0; s < L.length; s++) L[s] = (L[s] + R[s]) * 0.5;
      return true;
    }
    mixSfx(out) {
      const vs = this.sfxVoices;
      if (!out || !vs.length) return;
      const n = out.length;
      for (let k = vs.length - 1; k >= 0; k--) {
        const v = vs[k], d = v.d;
        const m = Math.min(n, d.length - v.i);
        for (let s = 0; s < m; s++) out[s] += d[v.i + s];
        v.i += m;
        if (v.i >= d.length) vs.splice(k, 1);
      }
    }
    reset(why) {
      this.port.postMessage({ error: why });
      this.syn = this.make();
      try {
        if (this.keep.tempo) this.syn.message({ tempo: this.keep.tempo });
        if (this.keep.song) { this.syn.message(this.keep.song); if (this.keep.layer) this.syn.message(this.keep.layer); }
      } catch (err) { /* 戻せなければ無音のまま次の曲を待つ */ }
    }
  });
}
