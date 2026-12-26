// =====================================================================
//  BGM の楽譜（js/chip.js で鳴らす）
//  旋律は MML で手で書き、伴奏（アルペジオ・ベース・持続音）は和音の名前から作る
// =====================================================================

// ---------------------------------------------------------------- 音色
export const INST = {
  // 主旋律（25%・12.5%・50% のパルス）
  lead: { duty: 0.25, env: [14, 15, 14, 13, 12, 12, 11, 11, 10], rel: 4, vib: [16, 5.6, 18] },
  lead12: { duty: 0.125, env: [15, 14, 13, 12, 11, 10, 10, 9], rel: 4, vib: [14, 5.8, 16] },
  lead50: { duty: 0.5, env: [12, 13, 12, 11, 10, 10, 9], rel: 5, vib: [18, 5.2, 20] },
  // 鋭く入って太くなる（金管風）
  brass: { duty: [0.125, 0.125, 0.25, 0.25, 0.5], env: [9, 12, 14, 15, 14, 13, 13, 12], rel: 4, pit: [-0.6, -0.35, -0.15, -0.05, 0], vib: [14, 5.5, 22] },
  // はじく音
  pluck: { duty: 0.25, env: [15, 12, 10, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 0], rel: 2 },
  pluck12: { duty: 0.125, env: [15, 12, 10, 8, 7, 6, 5, 4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 0], rel: 2 },
  // 鐘（長く残る。12.5% と 25% を行き来してきらめく）
  bell: { duty: [0.125, 0.25], dl: 0, env: [15, 13, 11, 10, 9, 8, 8, 7, 7, 6, 6, 6, 5, 5, 5, 4, 4, 4, 4, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 0], rel: 8 },
  // 和音の分散
  arp: { duty: 0.25, env: [10, 9, 8, 8, 7, 7, 6], rel: 3 },
  arp12: { duty: 0.125, env: [11, 10, 9, 8, 8, 7], rel: 3 },
  // やわらかい持続音
  pad: { duty: 0.5, env: [2, 4, 5, 6, 7, 8, 8, 8, 9, 9, 9, 9, 8, 8, 8, 8, 8, 7], rel: 10, vib: [10, 4.6, 30] },
  pad25: { duty: 0.25, env: [2, 4, 6, 7, 8, 8, 8, 7], rel: 10, vib: [10, 4.6, 30] },
  // 短く切る和音・刻み
  stab: { duty: 0.5, env: [14, 11, 8, 6, 4, 3, 2, 1, 0], rel: 1 },
  chug: { duty: 0.5, env: [12, 9, 7, 6, 5, 5, 4], rel: 1 },
  // 笛（息で入る）
  flute: { duty: 0.5, env: [5, 8, 10, 11, 12, 12, 11, 11], rel: 5, pit: [-0.5, -0.3, -0.15, -0.05, 0], vib: [22, 5.2, 14] },
  // 竹の笛：下からしゃくり上げる
  bamboo: { duty: [0.5, 0.5, 0.25], dl: 2, env: [6, 9, 11, 12, 12, 11, 11, 10], rel: 6, pit: [-1.2, -0.8, -0.45, -0.2, -0.08, 0], vib: [26, 5, 18] },
  // 琴・琵琶：はじいて少し下がる
  koto: { duty: [0.125, 0.25], dl: 1, env: [15, 13, 11, 9, 8, 7, 6, 5, 5, 4, 4, 3, 3, 3, 2, 2, 2, 1, 1, 1, 0], rel: 3, pit: [0.25, 0.12, 0.04, 0] },
  // 三角波
  bass: { env: [15], rel: 1 },
  bassP: { env: [15, 15, 15, 15, 15, 13, 11, 9, 7, 5, 3, 0], rel: 1 },
  tflute: { env: [15], rel: 3, vib: [20, 5, 16] },
  // のこぎり波
  saw: { env: [13, 12, 11, 11, 10], rel: 3 },
  sawlead: { env: [12, 13, 12, 11, 10, 10, 9], rel: 4, vib: [14, 5.5, 18] },

  // ---- 楽器（第2・3章。チャンネルの type が inst。js/chip.js の楽器の音源の説明を参照）
  // 笛
  fl: { model: 'add', parts: [[1, 1], [2, 0.18], [3, 0.08], [4, 0.03], [5, 0.01]], noise: 0.035, chiff: 0.3, nf: 1, nq: 2.5, env: [0.06, 0.5, 0.88, 0.16], vib: [14, 5.1, 0.3], scoop: [-0.2, 0.05], glide: 0.05, gain: 0.9 },
  // 澄んだ笛（外なる奏者）：倍音をおさえた正弦波に近い音。息の音は吹き始めだけ
  flc: { model: 'add', parts: [[1, 1], [2, 0.14], [3, 0.04], [4, 0.01]], chiff: 0.32, nf: 1.6, nq: 2.5, env: [0.06, 0.5, 0.92, 0.14], vib: [20, 5.2, 0.3], scoop: [-0.15, 0.04], glide: 0.04, gain: 1 },
  afl: { model: 'add', parts: [[1, 1], [2, 0.12], [3, 0.05]], noise: 0.06, chiff: 0.35, nf: 1, nq: 2, env: [0.09, 0.5, 0.85, 0.2], vib: [12, 4.8, 0.35], glide: 0.06, gain: 1 },
  dizi: { model: 'add', parts: [[1, 1], [2, 0.35], [3, 0.28], [4, 0.14], [5, 0.09], [6, 0.05], [7, 0.03]], noise: 0.05, chiff: 0.4, nf: 1.5, nq: 3, env: [0.04, 0.4, 0.88, 0.12], vib: [22, 5.6, 0.2], scoop: [-0.9, 0.09], glide: 0.05, gain: 0.75 },
  xiao: { model: 'add', parts: [[1, 1], [2, 0.1], [3, 0.06]], noise: 0.12, chiff: 0.5, nf: 1, nq: 1.5, env: [0.12, 0.6, 0.85, 0.25], vib: [16, 4.6, 0.35], scoop: [-1.2, 0.14], glide: 0.08, gain: 0.95 },
  theremin: { model: 'add', parts: [[1, 1], [2, 0.08], [3, 0.03]], env: [0.15, 0.5, 0.95, 0.3], vib: [30, 6.2, 0.15], glide: 0.12, gain: 0.9 },
  // 弦
  strings: { model: 'sub', n: 3, det: 14, cut: 2600, kt: 0.35, q: 0.6, env: [0.22, 0.5, 0.9, 0.45], vib: [8, 5.2, 0.3], gain: 1.5 },
  strst: { model: 'sub', n: 3, det: 12, cut: 3000, kt: 0.35, q: 0.6, env: [0.008, 0.22, 0, 0.08], gain: 1.8 },
  violin: { model: 'sub', n: 1, cut: 3500, kt: 0.2, q: 0.8, noise: 0.03, env: [0.06, 0.4, 0.9, 0.18], vib: [24, 5.8, 0.18], scoop: [-0.3, 0.05], glide: 0.06, gain: 1.1 },
  cello: { model: 'sub', n: 1, cut: 1600, kt: 0.3, q: 0.8, noise: 0.02, env: [0.08, 0.4, 0.9, 0.25], vib: [20, 5.2, 0.2], glide: 0.06, gain: 1 },
  erhu: { model: 'sub', n: 1, form: [[750, 2.5, 1], [1600, 3, 0.7], [3200, 4, 0.35]], noise: 0.04, env: [0.05, 0.4, 0.9, 0.15], vib: [30, 6, 0.12], scoop: [-0.6, 0.1], glide: 0.08, gain: 2 },
  // 金管・リード
  horn: { model: 'sub', n: 2, det: 6, cut: 500, kt: 0.5, fenv: [1400, 0.06, 0.35], q: 0.8, env: [0.05, 0.4, 0.85, 0.2], scoop: [-0.4, 0.05], vib: [8, 5, 0.4], gain: 1.4 },
  tpt: { model: 'sub', n: 1, cut: 900, kt: 0.5, fenv: [3200, 0.04, 0.3], q: 0.9, env: [0.025, 0.3, 0.85, 0.12], scoop: [-0.5, 0.04], vib: [14, 5.5, 0.3], gain: 1.1 },
  trb: { model: 'sub', n: 2, det: 5, cut: 450, kt: 0.6, fenv: [1500, 0.05, 0.3], q: 0.8, env: [0.04, 0.4, 0.85, 0.2], gain: 1.4 },
  brs: { model: 'sub', n: 3, det: 10, cut: 700, kt: 0.4, fenv: [2500, 0.04, 0.25], q: 0.7, env: [0.03, 0.3, 0.75, 0.15], gain: 1.6 },
  suona: { model: 'sub', osc: 'pulse', duty: 0.3, n: 1, form: [[1100, 2, 1], [2500, 3, 0.6], [4000, 4, 0.3]], env: [0.03, 0.3, 0.9, 0.1], vib: [26, 6, 0.15], scoop: [-0.8, 0.08], glide: 0.05, gain: 1.4 },
  bando: { model: 'sub', osc: 'pulse', duty: 0.35, n: 2, det: 7, cut: 2400, kt: 0.3, q: 0.7, env: [0.05, 0.3, 0.9, 0.12], trem: [0.12, 6], gain: 0.9 },
  organ: { model: 'add', parts: [[0.5, 0.5], [1, 1], [2, 0.6], [3, 0.35], [4, 0.3], [6, 0.15], [8, 0.1]], env: [0.012, 0.1, 1, 0.08], gain: 0.45 },
  // 合唱（あー・うー）
  cha: { model: 'sub', n: 3, det: 16, form: [[730, 5, 1], [1090, 6, 0.55], [2440, 8, 0.25]], noise: 0.02, env: [0.35, 0.5, 0.9, 0.6], vib: [10, 4.8, 0.4], gain: 3.6 },
  cho: { model: 'sub', n: 3, det: 16, form: [[320, 5, 1], [800, 6, 0.35], [2240, 8, 0.12]], noise: 0.02, env: [0.4, 0.5, 0.9, 0.7], vib: [10, 4.8, 0.4], gain: 3.2 },
  synpad: { model: 'sub', n: 2, det: 10, cut: 900, kt: 0.3, q: 0.6, env: [0.6, 1, 0.85, 1.2], vib: [6, 4, 0.5], gain: 1.5 },
  // はじく弦
  harp: { model: 'ks', bright: 0.55, t60: 3.2, damp: 0.25, pick: 0.12, cut: 6000, rel: 2.5, gain: 1.6 },
  zheng: { model: 'ks', bright: 0.75, t60: 3, damp: 0.18, pick: 0.08, cut: 8000, rel: 1.5, gain: 1.7 },
  pipa: { model: 'ks', bright: 0.9, t60: 1.2, damp: 0.15, pick: 0.1, cut: 9000, rel: 0.4, gain: 1.9 },
  yangqin: { model: 'ks', bright: 0.85, t60: 1.8, damp: 0.2, pick: 0.3, cut: 9000, rel: 1, gain: 2 },
  pizz: { model: 'ks', bright: 0.4, t60: 0.5, damp: 0.4, pick: 0.2, cut: 3500, rel: 0.15, gain: 1.9 },
  cbass: { model: 'ks', bright: 0.15, t60: 1, damp: 0.5, tk: 0.3, cut: 650, rel: 0.2, gain: 1.9 },
  // 第2章の低音は曲ごとに楽器を変える（どの曲も同じコントラバスだと「またこの音」になるため）
  synbass: { model: 'sub', n: 1, cut: 260, kt: 0.5, fenv: [420, 0.05, 0.3], q: 1.1, env: [0.015, 0.5, 0.8, 0.15], glide: 0.04, gain: 1.15 },
  tuba: { model: 'sub', n: 1, cut: 520, kt: 0.5, fenv: [600, 0.05, 0.25], q: 0.8, noise: 0.01, env: [0.035, 0.4, 0.85, 0.12], scoop: [-0.3, 0.04], gain: 1.55 },
  bassoon: { model: 'sub', n: 1, form: [[220, 1.2, 1], [500, 3, 0.8], [1150, 4, 0.35]], noise: 0.015, env: [0.03, 0.3, 0.8, 0.08], vib: [10, 5, 0.3], gain: 1.3 },
  arcobass: { model: 'sub', n: 1, cut: 950, kt: 0.4, fenv: [500, 0.02, 0.15], q: 0.8, noise: 0.03, env: [0.04, 0.35, 0.8, 0.12], scoop: [-0.4, 0.06], gain: 1.3 },
  lostr: { model: 'sub', n: 2, det: 8, cut: 800, kt: 0.4, fenv: [900, 0.01, 0.08], q: 0.7, noise: 0.025, env: [0.006, 0.15, 0.45, 0.06], gain: 2.3 },
  harpsi: { model: 'ks', bright: 0.95, t60: 1.6, damp: 0.08, pick: 0.15, cut: 9000, rel: 0.15, gain: 1.6 },
  guitar: { model: 'ks', bright: 0.5, t60: 2.4, damp: 0.3, pick: 0.18, cut: 5000, rel: 0.3, gain: 1.8 },
  // 鍵盤・打つ音程楽器
  epiano: { model: 'fm', pairs: [[1, 1, 1.6, 0.25, 1.2, 1, 0], [1, 14, 1.1, 0, 0.18, 0.18, 0.5]], env: [0.002, 3.5, 0, 0.35], gain: 0.9 },
  celesta: { model: 'fm', pairs: [[1, 4, 1.3, 0, 0.25, 1, 0]], env: [0.001, 1.6, 0, 0.4], gain: 0.9 },
  glock: { model: 'add', parts: [[1, 1, 1.8], [2.76, 0.35, 0.6], [5.4, 0.15, 0.3], [8.93, 0.05, 0.12]], env: [0.001, 2.2, 0, 0.6], gain: 0.7 },
  vibes: { model: 'add', parts: [[1, 1, 2.5], [4, 0.18, 0.5], [10, 0.03, 0.12]], env: [0.001, 3, 0, 0.7], trem: [0.35, 5.5], gain: 0.9 },
  marimba: { model: 'add', parts: [[1, 1, 0.6], [4, 0.3, 0.12], [10, 0.06, 0.03]], env: [0.001, 0.8, 0, 0.25], gain: 1.1 },
  bianzhong: { model: 'add', parts: [[1, 1, 2.6], [1.19, 0.35, 1.8], [2, 0.5, 1.4], [2.76, 0.3, 0.8], [4.1, 0.15, 0.5], [5.4, 0.08, 0.3]], chiff: 0.15, nf: 4, nq: 1, env: [0.001, 3, 0, 1.2], gain: 0.7 },
  // ガラスの鐘（外なる奏者の分散和音）：やわらかい出だしの正弦波。わずかにずらした 2 本でゆらめかせる（はじく音にしない）
  glass: { model: 'add', parts: [[0.998, 0.6, 2.4], [1.002, 0.6, 2.2], [2, 0.18, 1.1], [3, 0.05, 0.6], [4.2, 0.03, 0.3]], env: [0.018, 2.4, 0, 0.9], gain: 0.65 },
  tubell: { model: 'add', parts: [[1, 1, 3], [2.76, 0.5, 2], [5.4, 0.25, 1.2], [8.93, 0.12, 0.6]], env: [0.001, 3.5, 0, 1.5], gain: 0.65 },
  timp: { model: 'add', parts: [[1, 1, 1.6], [1.5, 0.5, 1.1], [1.98, 0.35, 0.9], [2.44, 0.22, 0.7], [2.97, 0.1, 0.5]], noise: 0, chiff: 0.3, nf: 3, nq: 0.7, env: [0.002, 2, 0, 0.6], gain: 1.1 },
  subbass: { model: 'add', parts: [[1, 1], [2, 0.15]], env: [0.01, 0.3, 0.9, 0.12], gain: 1.2 },

  // ---- 第4章の楽器（東方 Project 風）
  // トランペット：明るく、速く深いビブラート
  zpet: { model: 'sub', n: 2, det: 6, cut: 1800, kt: 0.5, fenv: [3000, 0.03, 0.25], q: 1.3, env: [0.018, 0.3, 0.88, 0.1], scoop: [-0.35, 0.045], vib: [26, 6.3, 0.09], glide: 0.03, gain: 1.0 },
  // シンセの主旋律（矩形波）
  zlead: { model: 'sub', osc: 'pulse', duty: 0.25, n: 2, det: 8, cut: 2600, kt: 0.4, fenv: [2000, 0.02, 0.2], q: 0.9, env: [0.01, 0.3, 0.85, 0.1], vib: [22, 6, 0.12], glide: 0.03, gain: 0.8 },
  // ピアノ：倍音ごとに減衰の速さを変え、わずかにずらした基音でうなりを出す。打鍵の音は短いノイズ
  piano: { model: 'add', parts: [[1, 1, 4], [1.0012, 0.4, 5], [2.003, 0.85, 3], [3.007, 0.6, 2], [4.013, 0.42, 1.4], [5.021, 0.3, 1], [6.032, 0.2, 0.8], [7.045, 0.13, 0.6]], chiff: 0.15, nf: 3.5, nq: 0.9, env: [0.002, 8, 0, 0.3], gain: 0.6 },
  // 低音：ピックで弾く明るい音・指で弾く丸い音・矩形波の硬い音
  ebass: { model: 'sub', n: 1, cut: 380, kt: 0.4, fenv: [1400, 0.005, 0.12], q: 1, env: [0.004, 0.35, 0.55, 0.05], gain: 1.4 },
  fbass: { model: 'sub', n: 1, cut: 300, kt: 0.4, fenv: [600, 0.01, 0.15], q: 0.8, env: [0.008, 0.5, 0.5, 0.08], glide: 0.05, gain: 1.4 },
  sqbass: { model: 'sub', osc: 'pulse', duty: 0.5, n: 1, cut: 500, kt: 0.4, fenv: [1800, 0.004, 0.1], q: 1.2, env: [0.003, 0.25, 0.6, 0.04], gain: 1.1 },

  // ---- 第5章の楽器（パワーメタル。チャンネルに drive を付けて、アンプで歪ませる）
  // ギター：開放で鳴らす和音・手のひらで消した刻み・主旋律
  gtr: { model: 'sub', n: 2, det: 7, cut: 2400, kt: 0.4, fenv: [2600, 0.003, 0.3], q: 0.8, env: [0.003, 1.4, 0.7, 0.05], gain: 0.9 },
  gpm: { model: 'sub', n: 1, cut: 700, kt: 0.4, fenv: [2200, 0.002, 0.05], q: 1, env: [0.002, 0.13, 0.12, 0.03], gain: 1.1 },
  glead: { model: 'sub', n: 2, det: 5, cut: 2600, kt: 0.5, fenv: [2600, 0.004, 0.4], q: 1, env: [0.006, 0.8, 0.85, 0.08], scoop: [-0.6, 0.05], vib: [30, 5.8, 0.16], glide: 0.03, gain: 0.8 },

  // 篠笛：下からすくい上げて、息のまじる明るい音。三味線：撥で弾いて、すぐ止まる硬い音
  shino: { model: 'add', parts: [[1, 1], [2, 0.42], [3, 0.2], [4, 0.1], [5, 0.05]], noise: 0.07, chiff: 0.55, nf: 1.6, nq: 2.2, env: [0.03, 0.4, 0.9, 0.1], vib: [24, 5.9, 0.16], scoop: [-1.1, 0.07], glide: 0.045, gain: 0.8 },
  shami: { model: 'ks', bright: 0.96, t60: 0.62, damp: 0.1, pick: 0.06, cut: 9000, rel: 0.12, gain: 2.1 },

  // ---- カジノ（ジュエル・スロット）
  // ミュートを付けたトランペット：鼻にかかった細い音（強い共鳴）、ビブラートは浅く
  mute: { model: 'sub', n: 1, cut: 1500, kt: 0.4, fenv: [2600, 0.03, 0.25], q: 2.4, noise: 0.02, env: [0.02, 0.3, 0.8, 0.1], scoop: [-0.4, 0.05], vib: [10, 5.2, 0.25], gain: 1.3 },
};

// ---------------------------------------------------------------- 和音から伴奏を作る
const NN = ['c', 'c+', 'd', 'd+', 'e', 'f', 'f+', 'g', 'g+', 'a', 'a+', 'b'];
// 高さ（MIDI の番号）→ MML の音（オクターブ付き）
const nm = (m) => `o${Math.floor(m / 12) - 1}${NN[((m % 12) + 12) % 12]}`;
const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const QUAL = {
  '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], mM7: [0, 3, 7, 11],
  m7b5: [0, 3, 6, 10], dim: [0, 3, 6], dim7: [0, 3, 6, 9], aug: [0, 4, 8], sus4: [0, 5, 7], sus2: [0, 2, 7],
  '7sus4': [0, 5, 7, 10], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], add9: [0, 4, 7, 14], madd9: [0, 3, 7, 14],
  M9: [0, 4, 7, 11, 14], m9: [0, 3, 7, 10, 14], 9: [0, 4, 7, 10, 14], '7b9': [0, 4, 7, 10, 13], 5: [0, 7],
  'M7#11': [0, 4, 7, 11, 18], 69: [0, 4, 7, 9, 14], m11: [0, 3, 7, 10, 17], '7#9': [0, 4, 7, 10, 15], aug7: [0, 4, 8, 10],
  // 旋律の確かめ用：フリギアの短 2 度・エオリアの短 6 度を含む短三和音
  mb9: [0, 3, 7, 13], mb6: [0, 3, 7, 8],
};
const pcOf = (s) => (PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12) % 12;
export function parseChord(name) {
  const [main, slash] = name.split('/');
  const m = /^([A-G][#b]?)(.*)$/.exec(main);
  if (!m || !(m[2] in QUAL)) throw new Error(`和音 ${name} が読めない`);
  const root = pcOf(m[1]);
  return { root, iv: QUAL[m[2]], bass: slash ? pcOf(slash) : root };
}
// lo 以上の和音の音を下から n 個
function tones(c, lo, n = 10) {
  const pcs = new Set(c.iv.map((x) => (c.root + x) % 12));
  const out = [];
  for (let m = lo; out.length < n; m++) if (pcs.has(m % 12)) out.push(m);
  return out;
}
// 'FM7 Em7 G7sus4,G7' → 小節ごとの和音（, で 1 小節を等分）
const barsOf = (s) => s.trim().split(/\s+/).map((b) => b.split(',').map(parseChord));
export const chordNames = (s) => s.trim().split(/\s+/).map((b) => b.split(','));

// 分散和音。pat は 1 小節ぶんの「下から何番目の音か」（r は休み）。1 小節に 2 つの和音なら pat の前半・後半をそれぞれに使う
export function arp(chords, { lo = 60, pat, len = 16 }) {
  const per = pat.length;
  return barsOf(chords).map((cs) => {
    const k = per / cs.length;
    return pat.map((x, j) => {
      if (x === 'r') return `r${len}`;
      const t = tones(cs[Math.floor(j / k)], lo);
      return `${nm(t[x])}${len}`;
    }).join(' ');
  }).join(' | ') + ' |';
}

// ベース。tpl は 1 小節の型：R 根音  O 1 オクターブ上  F 5 度  T 3 度  S 7 度  L 次の小節の根音へ半音下から  r 休み（後ろに長さ）
// near：前の小節の根音にいちばん近い高さを選ぶ（lo〜hi の中で）
export function bass(chords, tpl, { lo = 33, hi = 52, near = true } = {}) {
  const bs = barsOf(chords);
  const toks = tpl.trim().split(/\s+/).map((t) => {
    const m = /^([RFOTSLr])(\d+\.?)$/.exec(t);
    if (!m) throw new Error(`ベースの型 ${t} が読めない`);
    return { k: m[1], len: m[2] };
  });
  const lenTick = (l) => (192 / parseInt(l, 10)) * (l.endsWith('.') ? 1.5 : 1);
  const total = toks.reduce((a, t) => a + lenTick(t.len), 0);
  let prev = null;
  const place = (pc) => {
    const cand = [];
    for (let m = lo; m <= hi; m++) if (m % 12 === pc) cand.push(m);
    if (!cand.length) return lo + (((pc - lo) % 12) + 12) % 12;
    if (!near || prev === null) return cand[0];
    return cand.reduce((a, b) => (Math.abs(b - prev) < Math.abs(a - prev) ? b : a));
  };
  const roots = bs.map((cs) => cs.map((c) => { const r = place(c.bass); prev = r; return r; }));
  return bs.map((cs, b) => {
    let t = 0;
    return toks.map((tk) => {
      const h = Math.min(cs.length - 1, Math.floor((t / total) * cs.length));
      t += lenTick(tk.len);
      const c = cs[h];
      const R = roots[b][h];
      if (tk.k === 'r') return `r${tk.len}`;
      const up = (x) => R + ((((c.root + x) % 12) - R) % 12 + 12) % 12;
      const fifth = c.iv.includes(7) ? 7 : c.iv.includes(6) ? 6 : c.iv.includes(8) ? 8 : 7;
      const third = c.iv.includes(4) ? 4 : c.iv.includes(3) ? 3 : 5;
      const sev = c.iv.includes(10) ? 10 : c.iv.includes(11) ? 11 : c.iv.includes(9) ? 9 : 12;
      let n = R;
      if (tk.k === 'O') n = R + 12;
      if (tk.k === 'F') n = up(fifth);
      if (tk.k === 'T') n = up(third);
      if (tk.k === 'S') n = up(sev);
      if (tk.k === 'L') {
        const nx = roots[(b + 1) % roots.length][0];
        n = nx - 1;
      }
      return `${nm(n)}${tk.len}`;
    }).join(' ');
  }).join(' | ') + ' |';
}

// 持続音：和音の 3 度か 7 度のうち、前の音にいちばん近いものを lo〜lo+11 から選ぶ（なめらかな内声）
// len は 1 小節の長さ（4 拍子なら '1'、3 拍子なら '2.'）。1 小節に 2 つの和音なら半分ずつ
export function pads(chords, { lo = 64, len = '1', start = null } = {}) {
  let prev = start === null ? lo + 6 : start;
  const half = { 1: '2', '2.': '4.' };
  return barsOf(chords).map((cs) => cs.map((c) => {
    const cand = [];
    for (const x of c.iv) if (x !== 0 && x !== 7) for (let m = lo; m < lo + 12; m++) if (m % 12 === (c.root + x) % 12) cand.push(m);
    if (!cand.length) cand.push(lo + ((c.root - lo) % 12 + 12) % 12);
    cand.sort((a, b) => Math.abs(a - prev) - Math.abs(b - prev));
    prev = cand[0];
    return `${nm(prev)}${cs.length === 1 ? len : half[len]}`;
  }).join(' ')).join(' | ') + ' |';
}

// 和音の塊（楽器のチャンネル）。n 声で、lo から上の形のうち前の和音からいちばん動かないものを選ぶ。
// rh は 1 小節の中の長さの並び（r で始まると休み）、1 小節に 2 つの和音なら rh2 をそれぞれに使う
export function blocks(chords, { lo = 55, n = 3, rh = ['1'], rh2 = ['2'] } = {}) {
  let prev = null;
  const voicing = (c) => {
    let pcs = [...new Set(c.iv.map((x) => (c.root + x) % 12))];
    if (pcs.length > n && pcs.length > 3) pcs = pcs.filter((pc) => pc !== (c.root + 7) % 12);
    const cands = [];
    for (let k = 0; k < pcs.length; k++) {
      let m = lo;
      while (m % 12 !== pcs[k]) m++;
      const v = [m];
      let j = k;
      while (v.length < n) {
        j = (j + 1) % pcs.length;
        let x = v[v.length - 1] + 1;
        while (x % 12 !== pcs[j]) x++;
        v.push(x);
      }
      cands.push(v);
    }
    const cost = (v) => v.reduce((a, x, i) => a + Math.abs(x - prev[Math.min(i, prev.length - 1)]), 0);
    const best = prev ? cands.reduce((a, b) => (cost(b) < cost(a) ? b : a)) : cands[0];
    prev = best;
    return `{${best.map(nm).join(' ')}}`;
  };
  return barsOf(chords).map((cs) => cs.map((c) => {
    const v = voicing(c);
    return (cs.length === 1 ? rh : rh2).map((d) => (d[0] === 'r' ? d : v + d)).join(' ');
  }).join(' ')).join(' | ') + ' |';
}

// ギターの刻み（第5章）。tpl は 1 小節の型：X 開放の和音（根音・5 度・オクターブ）  x 手のひらで消した刻み  r 休み（後ろに長さ）
export function chug(chords, tpl, { lo = 37 } = {}) {
  const toks = tpl.trim().split(/\s+/).map((t) => ({ k: t[0], len: t.slice(1), t: (192 / parseInt(t.slice(1), 10)) * (t.endsWith('.') ? 1.5 : 1) }));
  const total = toks.reduce((a, t) => a + t.t, 0);
  let on = '';
  return barsOf(chords).map((cs) => {
    let t = 0;
    return toks.map((k) => {
      const c = cs[Math.min(cs.length - 1, Math.floor((t / total) * cs.length))], R = lo + ((((c.root - lo) % 12) + 12) % 12);
      t += k.t;
      if (k.k === 'r') return `r${k.len}`;
      const inst = k.k === 'X' ? '@gtr q8 ' : '@gpm q6 ', sw = inst === on ? '' : inst;
      on = inst;
      return `${sw}{${(k.k === 'X' ? [R, R + 7, R + 12] : [R, R + 7]).map(nm).join(' ')}}${k.len}`;
    }).join(' ');
  }).join(' | ') + ' |';
}
// 和音の並びを k 半音ずらす
const SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const shift = (s, k) => s.replace(/(^|[\s,/])([A-G][#b]?)/g, (_, a, r) => a + SHARP[(pcOf(r) + k + 12) % 12]);

// よく使う分散の型（1 小節の 16 分音符）
const WAVE = [2, 3, 4, 5, 6, 5, 4, 3, 2, 3, 4, 5, 6, 7, 6, 5];
const RISE = [0, 1, 2, 3, 1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 6];

// ---------------------------------------------------------------- 曲
// chords は小節ごとの和音（旋律の確かめ用。tools/test/chip-check.js）。melody は旋律のチャンネルの id
// 曲は初めて使うとき（SONGS.名前 を読んだとき）に組み立てる。起動のときに全曲を組み立てると、その分だけ起動が遅れる
export const SONGS = {};
function song(name, make) {
  const put = (d) => Object.defineProperty(SONGS, name, { enumerable: true, configurable: true, ...d });
  put({ get() { put({ writable: true, value: null }); make(); return SONGS[name]; } });
}
// 曲の後半を継ぎ足す：chords は後半の和音、ch は { チャンネルの id: 後半の mml }（書かなければ休み）、
// add は後半から（head を書けば前半にも）加わるチャンネル。intro は前奏の小節数
function more(name, { chords, ch = {}, add = [], intro = 4 }) {
  const s = SONGS[name];
  const rest = (n) => (s.meter === 3 ? 'r2. | ' : s.meter === 3.5 ? 'r2. r8 | ' : 'r1 | ').repeat(n);
  const n = barsOf(chords).length;
  const half = barsOf(s.chords).length - intro;
  s.chords += ` ${chords}`;
  for (const c of s.ch) c.mml += ` ${ch[c.id] || rest(n)}`;
  for (const { head, mml, ...c } of add) s.ch.push({ ...c, mml: `${rest(intro)} L ${head || rest(half)} ${mml}` });
}

// タイトル：宝石の主題。F から半音ずつ下がっていくベースの上に、遠い記憶のような旋律
song('title', () => {
  const intro = 'FM7 FM7 Em7 Em7';
  const A = 'FM7 Em7 Dm7 CM7 BbM7 Am7 AbM7 G7sus4,G7';
  const A2 = 'FM7 Em7 Dm7 CM7 BbM7 Am7 Dm7,G7 C';
  const B = 'Dm7 G7 CM7 FM7 Bm7b5 E7 Am7 A7';
  const C = 'Dm9 Em7 FM7 G7 Em7 Am7 Dm7 G7sus4,G7';
  SONGS.title = {
    bpm: 92,
    melody: 'p1',
    chords: `${intro} ${A} ${A2} ${B} ${C}`,
    ch: [
      { id: 'p1', type: 'pulse', pan: -0.2, echo: [36, 0.35, 0.45], mml: `
        r1 | r1 | r1 | r1 | L
        @lead12 v13
        o5 r8 e8 a8 b8 >c4. <b8 | g4 e4 d8 e4. | r8 d8 a8 b8 >c4. d8 | e4. d8 <b2 |
        >d4. c8 <a+8 a8 f4 | g4. e8 c8 d8 e4 | g2 f8 e-8 c8 e-8 | d4. c8 <b2 |
        o5 r8 e8 a8 b8 >c8 e8 d8 c8 | <b4 g4 e8 d8 e4 | r8 d8 a8 b8 >c8 d8 f8 g8 | e2^8 g8 f8 e8 |
        d4. c8 d8 f8 a8 f8 | e4. d8 c4 <a4 | >c4. d8 <b8 a8 g8 f8 | e2. r4 |
        @lead v12
        o5 r8 d8 f8 a8 >c4 <b8 a8 | b4. a8 g8 f8 d4 | r8 c8 e8 g8 b4 a8 g8 | a4. g8 e8 f8 c4 |
        r8 <b8 >d8 f8 a4 g+8 a8 | b4. a8 g+8 f8 e4 | r8 e8 a8 >c8 e4 d8 c8 | c+2 <a4 g4 |
        @lead v14
        o5 r8 a8 >d8 e8 f4. e8 | d4. e8 d8 c8 <b4 | a4. g8 a8 >c8 e4 | g2 f8 e8 d8 e8 |
        d4. <b8 g4 b4 | >c4. d8 e4 g4 | a2 g4 f4 | f4. e8 d2 |` },
      { id: 'p2', type: 'pulse', pan: 0.25, mml: `
        @arp12 v7 ${arp(intro, { lo: 67, pat: WAVE })} L
        v7 ${arp(A, { lo: 60, pat: WAVE })}
        v7 ${arp(A2, { lo: 67, pat: WAVE })}
        @pluck v9 ${arp(B, { lo: 57, pat: [0, 2, 1, 3, 2, 4, 3, 5], len: 8 })}
        @pad v9 ${pads(C, { lo: 64 })}` },
      { id: 'tri', type: 'tri', mml: `
        @bass ${bass(intro, 'R1', { lo: 40 })} L
        ${bass(A, 'R2. O8 F8', { lo: 31, hi: 50 })}
        ${bass(A2, 'R2. O8 F8', { lo: 31, hi: 50 })}
        ${bass(B, 'R4 O8 R8 F4 O8 F8', { lo: 33, hi: 50 })}
        ${bass(C, 'R8 O8 R8 O8 R8 O8 F8 O8', { lo: 33, hi: 50 })}` },
      { id: 'dr', type: 'drum', mml: `
        r1 | r1 | v5 [z8 z8 z8 z8 z8 z8 z8 z8 |]2 L
        [v11 k8 v6 h8 h8 h8 v9 s8 v6 h8 v11 k8 v6 h8 |]7 v11 k8 v6 h8 h8 h8 v9 s8 s16 s16 v10 t8 m8 |
        [v11 k8 v6 h8 h8 h8 v9 s8 v6 h8 v11 k8 v6 h8 |]7 v11 k8 v6 h8 h8 h8 v10 s8 s8 s8 s16 s16 |
        [v12 k8 v6 h8 v12 k8 v6 h8 v10 s8 v6 h8 v12 k8 v6 o8 |]7 v12 k8 v6 h8 v10 s8 s16 s16 t8 t8 m8 f8 |
        v12 c8 v6 h8 v12 k8 v6 h8 v11 s8 v6 h8 v12 k8 v6 o8 |
        [v12 k8 v6 h8 v12 k8 v6 h8 v11 s8 v6 h8 v12 k8 v6 o8 |]6 v12 k8 v11 s8 s8 s16 s16 v12 s8 t8 m8 f8 |` },
    ],
  };
});

// 黒曜の荒野：乾いた荒野を駆ける。アンダルシア進行に、ギャロップのベース
song('stage', () => {
  const intro = 'Am Am Am E';
  const A = 'Am G F E Am G F E7';
  const A2 = 'Am G F E Dm7 E7 F,G A';
  const B = 'C G/B Am Em/G F Fm Em7,A7 Dm7,G7';
  const C = 'F E F E Dm E F E7';
  // 後半：夜の荒野（半分の速さに聞こえる間奏）→ 主題の頭を上へ積む → 短 3 度上（ハ短調）の主題 → 長調の山 → 頭へ
  const D = 'Am7 FM7 Dm7 Em7 Am7 FM7 Bb E7';
  const E = 'F G Em Am Dm G Ab G7';
  const F = 'Cm Bb Ab G Cm Bb Ab,Bb G7';
  const G = 'C G/B Am Em/G F Fm E7sus4 E7';
  const gallop = 'R8 R16 R16 O8 R16 R16 R8 R16 R16 F8 R16 R16';
  SONGS.stage = {
    bpm: 130,
    melody: 'p1',
    chords: `${intro} ${A} ${A2} ${B} ${C} ${D} ${E} ${F} ${G}`,
    ch: [
      { id: 'p1', type: 'pulse', pan: -0.15, echo: [36, 0.3, 0.4], mml: `
        r1 | r1 | r1 | r1 | L
        @lead v13
        o5 a4. e8 a8 b8 >c4 | <b4. g8 d4 g4 | a4. f8 c8 d8 f4 | e2 g+4 b4 |
        >c4. d8 e4 c4 | d4. <b8 g4 b4 | >c4. <a8 f4 a8 g8 | g+4. a8 b4 >d4 |
        <a4. e8 a8 b8 >c8 d8 | e4 d4 <b4 g4 | a4. f8 c8 d8 f4 | e4. f8 g+4 b4 |
        a4. g8 f8 e8 d4 | g+4. a8 b8 >c8 d4 | c4 <a4 b4 >d4 | c+2. r4 |
        e4. d8 c4 <g4 | >d4. c8 <b4 g4 | a4. b8 >c8 d8 e4 | d4. c8 <b2 |
        a2. g8 a8 | g+2. g8 f8 | e4. g8 >c+4 <a4 | >d4. c8 <b4 g4 |
        a4. g+8 a8 b8 >c4 | <b4. a8 g+8 f8 e4 | a4. g+8 a8 b8 >c8 d8 | e4. d8 c8 <b8 g+4 |
        f4. e8 d8 e8 f8 a8 | g+4. f8 e8 f8 g+8 b8 | >c4. <b8 a8 b8 >c8 d8 | e2. r4 |
        @flute v11
        o5 a2. e4 | a4. b8 >c2 | d4. c8 <a4 f4 | g4. a8 b2 |
        >c2^8 <b8 a4 | >e4. d8 c4 <a4 | >d4. c8 <b-4 f4 | e2. r4 |
        @lead v12
        o5 f4. c8 f8 g8 a4 | g4. d8 g8 a8 b4 | b4. g8 b8 >c8 d4 | c4. <b8 a2 |
        v13 a4. f8 a8 b8 >c4 | d4. <b8 >d8 e8 f4 | e-4. c8 <a-4 >c4 | d4. e-8 f8 e-8 d8 <b8 |
        @lead v14
        o6 c4. <g8 >c8 d8 e-4 | d4. <b-8 f4 b-4 | >c4. <a-8 e-8 f8 a-4 | g4. a-8 b4 >d4 |
        e-4. d8 e-8 f8 e-4 | d4. <b-8 f4 >d4 | c4 <a-4 >d4 <b-4 | b4. >c8 d8 c8 <b8 g8 |
        o6 e4. d8 c4 <g4 | >d4. c8 <b4 >d4 | c4. <b8 >c8 d8 e4 | g4. e8 d4 <b4 |
        >c4. d8 c8 <b8 a4 | >c4. <b8 a-4 >c4 | <b2 a4 b4 | g+4 b4 >d8 c8 <b8 g+8 |` },
      // 裏の旋律：主旋律が伸びているところで動く
      { id: 'p3', type: 'pulse', pan: 0.05, mml: `
        [r1 |]4 L
        @pad25 v9
        [r1 |]3 r2 o4 e8 g+8 b8 >d8 | [r1 |]3 r2 o5 d8 <b8 g+8 e8 |
        o4 r4 e2 a4 | g2 >d4 <b4 | a2 >c4. <a8 | b2. g+4 |
        a2 >c4 <a8 f8 | e4. f8 g+4 b4 | a4 >c4 d4 <b4 | @pluck v10 o4 a8 >c+8 e8 a8 g8 e8 c+8 <a8 |
        @pluck v8 ${arp(B, { lo: 55, pat: [0, 2, 1, 3, 2, 4, 3, 2], len: 8 })}
        @pad25 v9 o4 a1 | g+1 | a2 >c2 | <b1 | a2 f2 | e2 g+2 | a2 >c2 | <b8 g+8 e8 g+8 b8 >d8 <b8 g+8 |
        @pad v6 ${pads(D, { lo: 60 })}
        @pad25 v9 o4 a2 >c4 <a4 | b2 >d4 <b4 | g2 b2 | e4. g8 a4 >c4 | <f2 a4 f4 | g2 b4 >d4 | c2 <a-4 e-4 | f4 g4 b4 >d4 |
        @lead12 v11
        o5 e-4. c8 e-8 f8 g4 | f4. d8 <b-4 >d4 | e-4. c8 <a-4 >c4 | <b4. >c8 d4 g4 |
        g4. f8 g8 a-8 g4 | f4. d8 <b-4 >f4 | e-4 c4 f4 d4 | d4. e-8 f8 e-8 d8 <b8 |
        o5 g4. f8 e4 c4 | g2 d4 g4 | e4. d8 e8 f8 a4 | b4. g8 g4 e4 |
        a4. b8 a8 g8 f4 | a-2 f4 a-4 | e2 d4 e4 | d4 e4 r2 |` },
      { id: 'p2', type: 'pulse', pan: 0.25, mml: `
        @arp v8 ${arp(intro, { lo: 57, pat: [0, 2, 1, 3, 2, 4, 3, 5, 0, 2, 1, 3, 2, 4, 3, 5] })} L
        @pluck v9 ${arp(A, { lo: 57, pat: [0, 1, 2, 3, 2, 1, 2, 3], len: 8 })}
        ${arp(A2, { lo: 57, pat: [0, 1, 2, 3, 2, 1, 2, 3], len: 8 })}
        @pad25 v9 ${pads(B, { lo: 62 })}
        @arp12 v8 ${arp(C, { lo: 57, pat: RISE })}
        @bell v6 ${arp(D, { lo: 64, pat: [0, 'r', 2, 1, 'r', 3, 2, 'r'], len: 8 })}
        @arp v7 ${arp('F G Em Am', { lo: 57, pat: [0, 1, 2, 3, 2, 1, 2, 3], len: 8 })}
        v8 ${arp('Dm G Ab G7', { lo: 57, pat: RISE })}
        @arp12 v8 ${arp(F, { lo: 60, pat: [0, 2, 1, 3, 2, 4, 3, 5, 4, 3, 2, 3, 1, 2, 0, 2] })}
        ${arp(G, { lo: 60, pat: WAVE })}` },
      { id: 'tri', type: 'tri', mml: `
        @bass ${bass(intro, gallop, { lo: 33, hi: 50 })} L
        ${bass(A, gallop, { lo: 33, hi: 50 })}
        ${bass(A2, gallop, { lo: 33, hi: 50 })}
        ${bass(B, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 33, hi: 50 })}
        ${bass(C, 'R8 R8 R8 R8 R8 R8 R8 L8', { lo: 36, hi: 50 })}
        @bassP ${bass(D, 'R4 r2 F8 O8', { lo: 33, hi: 50 })} @bass
        ${bass('F G Em Am', 'R4. R8 F4 O4', { lo: 33, hi: 50 })}
        ${bass('Dm G Ab G7', 'R8 R8 O8 R8 R8 R8 O8 L8', { lo: 33, hi: 50 })}
        ${bass(F, gallop, { lo: 33, hi: 50 })}
        ${bass(G, 'R8 O8 R8 O8 F8 O8 R8 L8', { lo: 33, hi: 50 })}` },
      { id: 'dr', type: 'drum', mml: `
        [k8 h8 h8 h8 k8 h8 h8 h8 |]3 s16 s16 s16 s16 t8 t8 m8 m8 f8 f8 | L
        [[k8 h8 S8 h8 k8 k8 S8 h8 |]7 k8 h8 S8 h8 s16 s16 s16 s16 t8 m8 |]2
        C8 h8 S8 h8 k8 k8 S8 o8 | [k8 h8 S8 h8 k8 k8 S8 o8 |]6 k8 h8 S8 S8 s16 s16 s16 s16 S4 |
        C4 h8 h8 S4 h8 k8 | [K4 h8 h8 S4 h8 k8 |]6 k8 k8 S8 k8 s16 s16 s16 s16 S8 S8 |
        v9 c2 v4 z4 z4 | [v7 k4 v4 z8 z8 v5 s4 v4 z8 z8 |]3
        [v7 k4 v4 z8 z8 v5 s4 v4 z8 z8 |]3 v8 k4 v7 t8 t8 m8 m8 f8 f8 |
        [v11 k8 v7 h8 h8 h8 v10 s8 v7 h8 v11 k8 v7 h8 |]3 v11 k8 v7 h8 v10 s8 h8 k8 k8 s8 s8 |
        [v12 k8 v7 h8 v11 s8 v7 h8 v12 k8 v7 h8 v11 s8 v7 o8 |]2 v11 k8 s8 k8 s8 k8 s8 k8 s8 | v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 S8 t8 m8 f8 |
        v12 C8 h8 S8 h8 k8 k8 S8 o8 | [k8 h8 S8 h8 k8 k8 S8 o8 |]2 k8 h8 S8 h8 k8 S8 S8 t8 | C8 h8 S8 h8 k8 k8 S8 o8 | [k8 h8 S8 h8 k8 k8 S8 o8 |]2 k8 S8 k8 S8 s16 s16 s16 s16 t8 f8 |
        C8 h8 S8 k8 k8 h8 S8 o8 | [K8 h8 S8 k8 k8 h8 S8 o8 |]2 K8 h8 S8 k8 s16 s16 S8 t8 f8 | C8 h8 S8 k8 k8 h8 S8 o8 | K8 h8 S8 k8 k8 h8 S8 o8 | K8 h8 S8 h8 k8 h8 S8 S8 | k8 S8 k8 S8 s16 s16 s16 s16 t8 m8 |` },
    ],
  };
});

// 水晶洞窟：水晶の光。5 度で上がるきらめきと、リディアの #11
song('cavern', () => {
  const intro = 'Em9 Em9 CM7#11 CM7#11';
  const A = 'Em9 CM7#11 Am9 B7sus4,B7 Em9 CM7#11 D6 B7';
  const A2 = 'Em9 CM7#11 Am9 B7sus4,B7 CM7 D6 Bm7 Em9';
  const B = 'CM7 D/C Bm7 Em9 CM7 D/C B7sus4 B7';
  const C = 'Am9 Bm7 CM7 D6 Am9 Bm7 CM7#11 B7';
  SONGS.cavern = {
    gain: 1.15,
    bpm: 120,
    melody: 'p1',
    chords: `${intro} ${A} ${A2} ${B} ${C}`,
    ch: [
      { id: 'p1', type: 'pulse', pan: -0.2, echo: [36, 0.38, 0.5], mml: `
        r1 | r1 | r1 | r1 | L
        @lead12 v13
        o5 e8 b8 >f+4 e8 d8 <b4 | >c4. <b8 g4 f+4 | e8 a8 >e4 d8 c8 <b4 | >e2 d+2 |
        <e8 b8 >f+4 g8 f+8 e4 | e4. f+8 g4 b4 | a2 f+4 d4 | d+2. r4 |
        <e8 b8 >f+4 e8 d8 <b4 | >c4. <b8 >e4 d4 | c4. <b8 a4 e4 | e4 f+4 d+2 |
        e4. g8 b4 >e4 | f+4. e8 d4 <a4 | b4. a8 f+4 d4 | e2. r4 |
        @lead50 v12
        g4 b4 >e4. d8 | f+2 e4 d4 | d4. c+8 <b4 a4 | b2 g4 f+4 |
        e4 g4 b4 >e4 | f+4. g8 a4 f+4 | e2 f+4 e4 | d+2 <b4 a4 |
        @bell v13
        o6 b2 e2 | a2 f+2 | g2 e2 | f+2 d2 | e2 c2 | d2 <b2 | >f+2 e2 | d+1 |` },
      { id: 'p2', type: 'pulse', pan: 0.3, mml: `
        @arp12 v7 ${arp(intro, { lo: 64, pat: WAVE })} L
        @arp v7 ${arp(A, { lo: 59, pat: [0, 2, 4, 1, 3, 5, 2, 4, 0, 2, 4, 1, 3, 5, 2, 4] })}
        ${arp(A2, { lo: 59, pat: [0, 2, 4, 1, 3, 5, 2, 4, 0, 2, 4, 1, 3, 5, 2, 4] })}
        @pluck12 v9 ${arp(B, { lo: 55, pat: [0, 1, 2, 3, 4, 3, 2, 1], len: 8 })}
        @arp12 v8 ${arp(C, { lo: 64, pat: RISE })}` },
      { id: 'tri', type: 'tri', mml: `
        @bass ${bass(intro, 'R1', { lo: 40 })} L
        ${bass(A, 'R4. O8 r8 F8 R4', { lo: 35, hi: 52 })}
        ${bass(A2, 'R4. O8 r8 F8 R4', { lo: 35, hi: 52 })}
        ${bass(B, 'R8 R8 O8 R8 F8 R8 O8 F8', { lo: 35, hi: 52 })}
        ${bass(C, 'R2. F4', { lo: 35, hi: 52 })}` },
      { id: 'dr', type: 'drum', mml: `
        r1 | r1 | v6 [z8 z8 z8 z8 z8 z8 z8 z8 |]2 L
        [[v11 k8 v6 z8 h8 z8 v9 s8 v6 z8 h8 z8 |]7 v11 k8 v6 z8 h8 z8 v9 s8 s16 s16 v8 t8 m8 |]2
        [v11 k8 v6 h8 v11 k8 v6 h8 v10 s8 v6 h8 v11 k8 v6 o8 |]7 v11 k8 v10 s8 s8 s16 s16 v11 s8 t8 m8 f8 |
        v12 c4 v6 z4 v10 k4 v6 z4 | [v10 k4 v6 z4 v8 s4 v6 z4 |]6 v10 k4 v8 s8 s8 s8 s8 t8 f8 |` },
    ],
  };
  // 後半：短 3 度上（ト短調）の暗い淵で主題を低く → 5 度ずつ昇る光 → ホ短調に戻って主題を二声で
  const D = 'Gm9 EbM7 Cm9 D7sus4,D7 Gm9 EbM7 F6 D7';
  const E = 'CM7 D/C Bm7 Em9 Am9 D7 GM7 B7';
  const F = 'Em9 CM7#11 Am9 B7sus4,B7 CM7 D6 B7sus4 B7';
  more('cavern', {
    chords: `${D} ${E} ${F}`,
    ch: {
      p1: `
        @flute v12
        o4 g8 >d8 a4 g8 f8 d4 | e-4. d8 <b-4 a4 | g8 >c8 g4 f8 e-8 d4 | g2 f+2 |
        o4 g8 >d8 a4 b-8 a8 g4 | g4. a8 b-4 >d4 | c2 <a4 f4 | f+2. r4 |
        @lead50 v13
        o5 r8 g8 b8 >e8 d4. <b8 | r8 a8 >d8 f+8 e4. d8 | r8 <f+8 b8 >d8 f+4. e8 | g2 f+4 e4 |
        e4. c8 <b4 a4 | >d4. c8 <a4 f+4 | b4. a8 b8 >d8 f+4 | d+2 <b8 a8 f+8 d+8 |
        @lead12 v15
        o5 e8 b8 >f+4 e8 d8 <b4 | >c4. <b8 g4 f+4 | e8 a8 >e4 d8 c8 <b4 | >e2 d+2 |
        e4. g8 f+8 e8 <b4 | >d4. f+8 e8 d8 <a4 | b4 >e4 f+4 e4 | d+2. r4 |`,
      p2: `
        @pluck12 v7 ${arp(D, { lo: 60, pat: [0, 'r', 2, 'r', 1, 3, 'r', 2], len: 8 })}
        @pluck12 v9 ${arp('CM7 D/C Bm7 Em9', { lo: 55, pat: [0, 1, 2, 3, 4, 3, 2, 1], len: 8 })}
        @arp12 v8 ${arp('Am9 D7 GM7 B7', { lo: 57, pat: RISE })}
        @arp v8 ${arp(F, { lo: 59, pat: [0, 2, 4, 1, 3, 5, 2, 4, 0, 2, 4, 1, 3, 5, 2, 4] })}`,
      tri: `
        @bassP ${bass(D, 'R2 F4 O4', { lo: 35, hi: 52 })}
        @bass ${bass('CM7 D/C Bm7 Em9', 'R4. O8 r8 F8 R4', { lo: 35, hi: 52 })}
        ${bass('Am9 D7 GM7 B7', 'R8 R8 O8 R8 F8 R8 O8 L8', { lo: 35, hi: 52 })}
        ${bass(F, 'R8 R8 O8 R8 F8 R8 O8 F8', { lo: 35, hi: 52 })}`,
      dr: `
        v9 c2 v4 z4 z4 | [v4 z8 z8 z4 v5 z8 z8 z4 |]6 v4 z8 z8 z4 v7 t8 m8 f4 |
        [v10 k8 v6 z8 h8 z8 v8 s8 v6 z8 h8 z8 |]3 v10 k8 v6 z8 h8 z8 v8 s8 s8 t8 m8 |
        [v11 k8 v6 h8 v11 k8 v6 h8 v10 s8 v6 h8 v11 k8 v6 o8 |]3 v11 k8 v10 s8 k8 s8 s16 s16 s16 s16 t8 f8 |
        v12 c8 v6 h8 v11 k8 v6 h8 v10 s8 v6 h8 v11 k8 v6 o8 | [v11 k8 v6 h8 v11 k8 v6 h8 v10 s8 v6 h8 v11 k8 v6 o8 |]2 v11 k8 v6 h8 v11 k8 v6 h8 v10 s8 s16 s16 v11 k8 v6 o8 |
        [v11 k8 v6 h8 v11 k8 v6 h8 v10 s8 v6 h8 v11 k8 v6 o8 |]3 v11 k8 v10 s8 v6 h8 v10 s8 s8 s8 t8 m8 |`,
    },
    // 裏の旋律
    add: [{ id: 'p3', type: 'pulse', pan: 0.05, head: `
        [r1 |]8 @pad25 v8 o4 b1 | g2 b2 | a2 >c2 | <b2 a2 | g2 b2 | a2 >d2 | f+2 d2 | e2. r4 |
        @pad v7 ${pads(B, { lo: 60 })} [r1 |]8`, mml: `
        @pad v6 ${pads(D, { lo: 60 })}
        @pad25 v8 ${pads(E, { lo: 60 })}
        @lead50 v10
        o5 g2 b4 g4 | e2 g4 e4 | c2 e4 g4 | a2 f+2 |
        g2 b4 g4 | f+2 a4 f+4 | e2 b4 a4 | f+4 a4 b4 r4 |` }],
  });
});

// 灼熱鉱脈：煮えたぎる 16 分のベース。最後はナポリの和音（E♭）で熱を上げる
song('magma', () => {
  const intro = 'Dm Dm Bb A';
  const A = 'Dm Dm Bb A Dm Dm Gm A7';
  const A2 = 'Dm C Bb A Gm A7 Dm Dm';
  const B = 'Bb C Am Dm Bb C Eb A7';
  const C = 'Dm Eb Dm Eb Gm Eb A A7';
  const drive = 'R16 R16 O16 R16 R16 R16 O16 R16 R16 R16 O16 R16 F16 F16 O16 F16';
  SONGS.magma = {
    bpm: 146,
    melody: 'p1',
    chords: `${intro} ${A} ${A2} ${B} ${C}`,
    ch: [
      { id: 'p1', type: 'pulse', pan: -0.15, echo: [24, 0.28, 0.4], mml: `
        r1 | r1 | r1 | r1 | L
        @brass v14
        o5 d8 e8 f4. e8 d4 | a2. g8 e8 | f8 g8 b-4. a8 g4 | a2. r4 |
        d8 e8 f4. e8 d4 | a4 >d4^8 c8 <a4 | b-4. a8 g8 f8 e4 | c+4. d8 e4 r4 |
        d8 e8 f4. e8 d4 | e8 f8 g4. f8 e4 | f8 g8 b-4. a8 b-4 | >c+2. <a8 b-8 |
        >d4. c8 <b-8 a8 g8 f8 | e4. f8 e8 d8 c+4 | d2. r4 | r4 d8 e8 f8 g8 a8 >c8 |
        d2. c8 d8 | e2 d4 c4 | <a2 b4 >c4 | d2. r4 |
        f2. e8 f8 | g2 f8 e8 d4 | g2. f8 e-8 | f4 e4 c+4 r4 |
        @chug v11
        o4 [d16 d16 a16 d16]4 | [e-16 e-16 b-16 e-16]4 | [d16 d16 a16 d16]4 | [e-16 e-16 b-16 e-16]4 |
        [g16 g16 >d16 <g16]4 | [e-16 e-16 b-16 e-16]4 | [a16 a16 >e16 <a16]4 | a16 a16 >e16 <a16 >g16 e16 c+16 <a16 >c+8 e8 g8 b-8 |` },
      { id: 'p2', type: 'pulse', pan: 0.25, mml: `
        @chug v10 ${bass(intro, drive, { lo: 50, hi: 62 })} L
        @stab v9 ${arp(A, { lo: 62, pat: ['r', 0, 'r', 1, 'r', 2, 'r', 1], len: 8 })}
        ${arp(A2, { lo: 62, pat: ['r', 0, 'r', 1, 'r', 2, 'r', 1], len: 8 })}
        @pad25 v9 ${pads(B, { lo: 62 })}
        @pad v10 ${pads(C, { lo: 67 })}` },
      { id: 'tri', type: 'tri', mml: `
        @bass ${bass(intro, drive, { lo: 38, hi: 50 })} L
        ${bass(A, drive, { lo: 38, hi: 50 })}
        ${bass(A2, drive, { lo: 38, hi: 50 })}
        ${bass(B, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 38, hi: 50 })}
        ${bass(C, 'R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16', { lo: 38, hi: 50 })}` },
      { id: 'dr', type: 'drum', mml: `
        [k8 h8 s8 h8 k8 k8 s8 h8 |]3 s16 s16 s16 s16 s16 s16 s16 s16 t16 t16 m16 m16 f16 f16 f16 f16 | L
        [C8 h8 S8 h8 k8 k8 S8 h8 | [k8 h8 S8 h8 k8 k8 S8 h8 |]6 k8 h8 S8 h8 s16 s16 s16 s16 S8 S8 |]2
        [C8 h8 S8 h8 k16 k16 h8 S8 o8 | [k8 h8 S8 h8 k16 k16 h8 S8 o8 |]2 k8 h8 S8 h8 k16 k16 h8 s16 s16 s16 s16 |]2
        [K8 k8 k8 k8 S8 k8 k8 k8 |]7 s16 s16 s16 s16 s16 s16 s16 s16 S8 S8 C4 |` },
    ],
  };
  // 後半：とろ火の低い掛け合い → ヘ長調の新しい旋律 → 半音で煮え立つ → 短 3 度上（ヘ短調）の主題 → 山
  const D = 'Dm Dm Eb Dm Dm Dm Bb A';
  const E = 'F C Dm Bb F C Gm A';
  const G = 'Dm Eb Dm Eb Gm Ab Bb C7';
  const H = 'Fm Fm Db C Fm Eb Bbm C7';
  const I = 'F C Dm Bb Gm Eb A7sus4 A7';
  more('magma', {
    chords: `${D} ${E} ${G} ${H} ${I}`,
    ch: {
      p1: `
        @lead12 v12
        o4 d4. f8 e8 d8 r4 | r2 r8 d8 f8 a8 | b-4. g8 f8 e-8 r4 | d2. r4 |
        a4. >c8 <b-8 a8 r4 | r2 r8 d8 f8 a8 | b-4. a8 g8 f8 e8 d8 | c+2. r4 |
        @lead v13
        o5 a4. g8 f4 c4 | e4. f8 g2 | f4. e8 d4 <a4 | >d4. e8 f2 |
        a4. b-8 >c4 <a4 | g4. e8 c4 e4 | d4. g8 b-4 a4 | a2 g8 f8 e8 c+8 |
        @brass v13
        o5 d8 e8 f4 d8 f8 a4 | e-8 f8 g4 e-8 g8 b-4 | f8 g8 a4 f8 a8 >d4 | <g8 a8 b-4 g8 b-8 >e-4 |
        v14 d4. <b-8 g8 b-8 >d4 | e-4. c8 <a-8 >c8 e-4 | f4. d8 <b-8 >d8 f4 | e4 g4 c8 <b-8 g8 e8 |
        o5 f8 g8 a-4. g8 f4 | >c2. <b-8 g8 | a-8 b-8 >d-4. c8 <b-4 | >c2. r4 |
        f4. e-8 c8 <a-8 >c4 | e-4. d-8 <b-8 g8 b-4 | >d-4. c8 <b-8 a-8 f4 | g4. b-8 >c4 r4 |
        @lead v15
        o6 f2. e8 f8 | e2 g4 e4 | f4. e8 d4 <a4 | b-4 >d4 f4 d4 |
        <b-4. >d8 f4 d8 <b-8 | >e-4. d8 <b-4 g4 | a4 >d4 e4 d4 | c+4. e8 c+8 <a8 g8 e8 |`,
      p2: `
        @chug v7 ${bass(D, 'R8 r8 R16 R16 r8 R8 r8 F8 O8', { lo: 50, hi: 62 })}
        @arp v8 ${arp(E, { lo: 57, pat: [0, 1, 2, 3, 2, 1, 2, 3], len: 8 })}
        @arp v8 ${arp(G, { lo: 57, pat: RISE })}
        @stab v9 ${arp(H, { lo: 60, pat: ['r', 0, 'r', 1, 'r', 2, 'r', 1], len: 8 })}
        @arp12 v9 ${arp(I, { lo: 60, pat: WAVE })}`,
      tri: `
        @bassP ${bass(D, 'R4 r8 R8 R4 O4', { lo: 38, hi: 50 })}
        @bass ${bass(E, 'R8 O8 R8 O8 F8 O8 R8 O8', { lo: 38, hi: 50 })}
        ${bass(G, 'R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16', { lo: 38, hi: 50 })}
        ${bass(H, drive, { lo: 38, hi: 50 })}
        ${bass(I, 'R8 R16 R16 O8 R16 R16 F8 R16 R16 O8 L8', { lo: 38, hi: 50 })}`,
      dr: `
        v10 c4 v5 z8 z8 r2 | [v9 k8 v5 z8 z8 z8 v9 k8 k8 v5 z8 z8 |]6 v9 k8 k8 v7 t8 t8 m8 m8 f8 f8 |
        [v11 k8 v7 h8 v10 s8 v7 h8 v11 k8 v7 h8 v10 s8 v7 o8 |]7 v11 k8 v7 h8 v10 s8 k8 k8 s8 s8 s8 |
        [v12 k8 h8 k8 h8 k8 h8 k8 h8 |]4 [v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v10 s8 |]3 v11 s16 s16 s16 s16 s16 s16 s16 s16 t16 t16 m16 m16 f8 f8 |
        v12 C8 h8 S8 h8 k16 k16 h8 S8 o8 | [k8 h8 S8 h8 k16 k16 h8 S8 o8 |]3 [k8 h8 S8 h8 k16 k16 h8 S8 o8 |]3 k8 S8 k8 S8 s16 s16 s16 s16 S8 S8 |
        C8 h8 S8 k8 k8 h8 S8 o8 | [K8 h8 S8 k8 k8 h8 S8 o8 |]3 [K8 h8 S8 k8 k8 h8 S8 o8 |]3 s16 s16 s16 s16 t16 t16 t16 t16 m8 m8 f8 f8 |`,
    },
    add: [{ id: 'p3', type: 'pulse', pan: 0.05, head: `
        [r1 |]8 @pad25 v8 o4 a2 f2 | g2 e2 | d2 f4 d4 | e2 a2 | b-2 g2 | a4 g4 e2 | f4 a4 >d4 <a4 | f2. r4 |
        [r1 |]16`, mml: `
        @bell v8 r1 | o5 a4 r4 r2 | r1 | r4 o5 d4 a2 | r1 | o5 >c4 <a4 r2 | r1 | r4 o5 e4 a4 r4 |
        @pad25 v8 ${pads(E, { lo: 60 })}
        @pad25 v9 o4 a1 | b-1 | >d1 | e-1 | <b-2 >d2 | c2 e-2 | d2 f2 | g2 e2 |
        @lead12 v11
        o5 c4. e-8 c4 <a-4 | >a-2. g8 e-8 | f4. a-8 f4 d-4 | e2 g4 e4 |
        a-4. g8 a-4 f4 | g4. f8 d-4 e-4 | f4. e-8 d-4 <b-4 | >e4. g8 e4 r4 |
        @lead v11
        o5 a2 >c4 <a4 | g2 >c4 <g4 | a2 f4 d4 | f4 b-4 >d4 <b-4 |
        g4. b-8 >d4 <b-8 g8 | b-4. b-8 g4 e-4 | d4 a4 >c+4 <a4 | e4. a8 e4 r4 |` }],
  });
});

// 凍晶氷原：雪のワルツ（3 拍子）。終わりの手前でナポリの和音（B♭）へ寄り道する
song('tundra', () => {
  const intro = 'Am Am FM7 E';
  const A = 'Am Am/G FM7 E Dm Am/C B7 E7 Am Am/G FM7 Dm7 BbM7 E7 Am Am';
  const B = 'F G Em Am Dm G CM7 E7 F G Em7 A7 Dm E7 Am Am';
  SONGS.tundra = {
    gain: 1.18,
    bpm: 126,
    meter: 3,
    melody: 'p1',
    chords: `${intro} ${A} ${B}`,
    ch: [
      { id: 'p1', type: 'pulse', pan: -0.2, echo: [48, 0.35, 0.5], mml: `
        r2. | r2. | r2. | r2. | L
        @lead12 v13
        o5 e2 a4 | b2 >c4 | <b2 a4 | g+2. | f2 a4 | e2 a4 | d+2 f+4 | e2. |
        e2 a4 | b2 >c4 | e2 d4 | c2 <a4 | b-2 a4 | g+2 a8 b8 | a2. | r2. |
        @lead50 v12
        a2 >c4 | d2 <b4 | >e2. | e4 d4 c4 | d2 f4 | f4 e4 d4 | e2. | d2 <b4 |
        >c2 <a4 | b2 >d4 | g2 e4 | c+2 e4 | f2 d4 | <b2 g+4 | a2. | r2. |` },
      { id: 'p2', type: 'pulse', pan: 0.3, mml: `
        @arp12 v7 ${arp(intro, { lo: 64, pat: [0, 1, 2, 3, 4, 3], len: 8 })} L
        @pluck12 v8 ${arp(A, { lo: 60, pat: ['r', 1, 2], len: 4 })}
        @arp v7 ${arp(B, { lo: 62, pat: [0, 1, 2, 3, 2, 1], len: 8 })}` },
      { id: 'tri', type: 'tri', mml: `
        @bass ${bass(intro, 'R2.', { lo: 40 })} L
        ${bass(A, 'R2 F4', { lo: 33, hi: 50 })}
        ${bass(B, 'R4 F4 O4', { lo: 33, hi: 50 })}` },
      { id: 'dr', type: 'drum', mml: `
        [v5 z4 z8 z8 z4 |]4 L
        [v10 k4 v5 h4 h4 |]15 v10 k4 v8 s8 s8 s4 |
        [v10 k4 v6 h4 v8 s4 |]15 v10 k4 s8 s8 t8 f8 |` },
    ],
  };
  // 後半：雪がやんだ静けさ（鐘だけ） → 吹雪（短 3 度上のハ短調） → 主題を二声で
  const C = 'FM7 FM7 Em7 Em7 Dm7 G7 CM7 CM7 FM7 FM7 Em7 A7 Dm7 Fm6 C E7';
  const D = 'Cm Cm/Bb AbM7 G Fm Cm/Eb D7 G7 Ab Bb Gm Cm Fm Dm7b5 G7 E7';
  const E = 'Am Am/G FM7 E Dm Am/C B7 E7 FM7 G Em7 Am Dm7 E7 Am E7';
  more('tundra', {
    chords: `${C} ${D} ${E}`,
    ch: {
      p1: `
        @bell v15
        o5 a2 >c4 | e2. | d2 <b4 | g2. | f4 a4 >c4 | <b4 a4 g4 | b2 a4 | g2. |
        a2 >c4 | f2 e4 | d2 <b4 | >c+2 e4 | d2 <a4 | a-2 >d4 | c2 <g4 | g+2. |
        @lead12 v13
        o5 g2 >c4 | d2 e-4 | d2 c4 | <b2. | a-2 >c4 | <g2 >c4 | <f+2 a4 | g2. |
        >c2 e-4 | d2 f4 | d2 <b-4 | >c2 e-4 | f2 e-8 d8 | c2 d4 | <b2 >d4 | e2 <b4 |
        @lead50 v14
        o5 e2 a4 | b4 >c4 d4 | c2 <a4 | g+2 b4 | >d2 <a4 | >c2 <a4 | b2 a4 | g+2 b4 |
        >c4 e4 f4 | g4 f4 d4 | e2 d4 | c2 <a4 | >f4 e4 d4 | <b2 >d4 | c2 <a4 | g+2 e4 |`,
      p2: `
        @pluck12 v10 ${arp(C, { lo: 60, pat: ['r', 2, 'r', 1, 'r', 3], len: 8 })}
        @arp12 v8 ${arp(D, { lo: 63, pat: [0, 1, 2, 3, 2, 1, 2, 3, 4, 3, 2, 1] })}
        @arp v7 ${arp(E, { lo: 60, pat: [0, 2, 1, 3, 2, 4], len: 8 })}`,
      tri: `
        @bass ${bass(C, 'R4 r2', { lo: 33, hi: 50 })}
        @bass ${bass(D, 'R4 O8 R8 F8 O8', { lo: 33, hi: 50 })}
        ${bass(E, 'R4 F8 O8 F4', { lo: 33, hi: 50 })}`,
      dr: `
        [v4 z4 r2 |]15 v4 z4 v6 s8 s8 s4 |
        v11 c4 v5 h8 h8 v7 s8 v5 h8 | [v11 k4 v5 h8 h8 v7 s8 v5 h8 |]6 v11 k4 v8 s8 s8 s8 s8 |
        [v11 k4 v6 h8 h8 v9 s4 |]7 v10 s8 s8 s8 s8 t8 f8 |
        v11 c4 v6 h4 v8 s4 | [v11 k4 v6 h4 v8 s8 v6 h8 |]6 v11 k4 v6 h4 v8 s8 s8 |
        [v11 k4 v6 h4 v8 s8 v6 h8 |]7 v11 k4 v8 s8 s8 t8 f8 |`,
    },
    add: [{ id: 'p3', type: 'pulse', pan: 0.05, head: `
        [r2. |]16 @pad25 v7 ${pads(B, { lo: 60, len: '2.' })}`, mml: `
        @pad v9 ${pads(C, { lo: 60, len: '2.' })}
        @pad25 v8 ${pads(D, { lo: 60, len: '2.' })}
        @lead12 v10
        o5 c2 e4 | e2. | a4 g4 f4 | e2. | f2. | e2. | d+2 f+4 | e2 d4 |
        a2. | b2 g4 | g2. | e2. | a2 f4 | g+2 b4 | a2 e4 | e2 r4 |` }],
  });
});

// 虚空聖堂：オルガンのトッカータ（16 分の分散）と、下がっていくベースの上のコラール
song('void', () => {
  const intro = 'Cm Cm Ab G';
  const A = 'Cm G/B Cm/Bb F/A Fm/Ab Cm/G Dm7b5 G7';
  const B = 'Ab Bb Gm Cm Fm7 Bb7 EbM7 G7';
  const C = 'Cm Db Cm Db Bbm Cm Ab G7';
  const toc = [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 1];
  SONGS.void = {
    bpm: 138,
    melody: 'p1',
    chords: `${intro} ${A} ${A} ${B} ${C}`,
    ch: [
      { id: 'p1', type: 'pulse', pan: -0.15, echo: [48, 0.3, 0.45], mml: `
        r1 | r1 | r1 | r1 | L
        @lead50 v13
        o5 g4 >c2. | <b4 >d2. | e-2 d4 c4 | f2. e-8 d8 | c2. <a-4 | g2 >c4 e-4 | f2 d4 c4 | <b2. r4 |
        g8 a-8 g8 b8 >c2 | <b8 >c8 <b8 g8 >d2 | e-4. f8 e-8 d8 c4 | f4. g8 f8 e-8 d4 |
        c4 <a-8 b-8 >c8 d8 e-4 | g2 f8 e-8 d4 | f4. e-8 d8 c8 <a-4 | b2. r4 |
        @brass v14
        o6 c4 c8 d8 e-2 | d4 d8 e-8 f2 | g2 f8 e-8 d8 e-8 | c2. r4 |
        <a-4 a-8 b-8 >c2 | <b-4 b-8 >c8 d2 | e-4 e-8 f8 g2 | a-2 g4 f4 |
        @lead50 v13
        o4 g4. a-8 g2 | a-4. b-8 a-2 | g4. a-8 b-4 >c4 | d-2. r4 |
        f4. g-8 f2 | e-4. f8 e-2 | a-4. g8 f8 e-8 c4 | d2 <b2 |` },
      { id: 'p2', type: 'pulse', pan: 0.25, mml: `
        @arp v8 ${arp(intro, { lo: 55, pat: toc })} L
        ${arp(A, { lo: 55, pat: toc })}
        ${arp(A, { lo: 60, pat: toc })}
        ${arp(B, { lo: 60, pat: toc })}
        v9 ${arp(C, { lo: 55, pat: RISE })}` },
      { id: 'tri', type: 'tri', mml: `
        @bass ${bass(intro, 'R2 R2', { lo: 36, hi: 50 })} L
        ${bass(A, 'R2 R2', { lo: 31, hi: 48 })}
        ${bass(A, 'R4 O4 R4 O4', { lo: 31, hi: 48 })}
        ${bass(B, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 32, hi: 48 })}
        ${bass(C, 'R4. R8 R4 L4', { lo: 34, hi: 48 })}` },
      { id: 'dr', type: 'drum', mml: `
        r1 | r1 | r1 | r1 | L
        v12 c4 v6 h4 v11 k4 v6 h4 | [v11 k4 v6 h4 v11 k4 v6 h4 |]6 v11 k4 v6 h4 v10 s8 s8 s8 s8 |
        v12 [k8 h8 S8 h8 k8 k8 S8 h8 |]7 k8 h8 S8 h8 s16 s16 s16 s16 t8 f8 |
        C8 h8 S8 h8 k8 k8 S8 o8 | [k8 h8 S8 h8 k8 k8 S8 o8 |]6 k8 h8 S8 S8 S16 S16 S16 S16 S8 S8 |
        [J4 h8 h8 S4 t8 m8 |]7 J8 J8 S8 S8 t8 m8 f8 f8 |` },
    ],
  };
  // 後半：オルガンだけのコラール → 主題を追いかけ合うフーガ → 金管の主題 → 長調の光
  const D = 'Ab Eb/G Fm Cm Db Ab/C Dm7b5 G7';
  const E = 'Cm Fm G Cm Gm Cm D7 G7';
  const F = 'Cm G/B Cm/Bb F/A Ab Bb Eb G7';
  const G = 'Ab Bb C C Ab Bb G7sus4 G7';
  more('void', {
    chords: `${D} ${E} ${F} ${G}`,
    ch: {
      p1: `
        @flute v12
        o5 c2. <b-8 a-8 | b-2 g2 | a-4. b-8 >c2 | <g1 |
        f4. a-8 >d-2 | c2 <a-2 | a-4. g8 f4 d4 | g2. r4 |
        [r1 |]4
        @lead50 v13 o5 g8 a8 b-8 >c8 d4 <b-4 | >c8 d8 e-8 f8 g4 e-4 | d8 e-8 d8 c8 <a4 f+4 | g4. a8 b8 >c8 d8 f8 |
        @brass v14
        o5 g4 >c2. | <b4 >d2. | e-4. f8 e-8 d8 c4 | f2. e-8 d8 |
        e-4. c8 <a-4 >c4 | f4. d8 <b-4 >d4 | g2. f8 e-8 | d4. e-8 d8 c8 <b4 |
        @lead50 v14
        o6 c4. <b-8 a-4 >c4 | d4. c8 <b-4 >d4 | e2. d8 e8 | g2. r4 |
        e-4. d8 c4 e-4 | f4. e-8 d4 f4 | f2 d4 c4 | <b2. r4 |`,
      p2: `
        @pad v8 ${pads(D, { lo: 60 })}
        @pluck v10 ${arp(E, { lo: 55, pat: ['r', 0, 'r', 1, 'r', 2, 'r', 1], len: 8 })}
        @arp v9 ${arp(F, { lo: 60, pat: toc })}
        ${arp(G, { lo: 60, pat: WAVE })}`,
      tri: `
        @bass ${bass(D, 'R1', { lo: 32, hi: 48 })}
        ${bass('Cm Fm G Cm', 'R2. r4', { lo: 31, hi: 48 })} ${bass('Gm Cm D7 G7', 'R4 O4 F4 L4', { lo: 31, hi: 48 })}
        ${bass(F, 'R8 O8 R8 O8 R8 O8 F8 O8', { lo: 31, hi: 48 })}
        ${bass(G, 'R8 R8 O8 R8 F8 R8 O8 F8', { lo: 32, hi: 48 })}`,
      dr: `
        [r1 |]7 r2 v7 t8 t8 m8 f8 |
        [v6 h4 h4 h4 h4 |]3 v6 h4 h4 v8 s8 s8 s4 |
        [v11 k4 v6 h8 h8 v9 s4 v6 h8 h8 |]3 v11 k8 v10 s8 k8 s8 s16 s16 s16 s16 t8 f8 |
        v12 C8 h8 S8 h8 k8 k8 S8 o8 | [k8 h8 S8 h8 k8 k8 S8 o8 |]2 k8 h8 S8 h8 k8 S8 S8 t8 | [k8 h8 S8 h8 k8 k8 S8 o8 |]3 k8 S8 k8 S8 S16 S16 S16 S16 t8 f8 |
        C8 h8 S8 k8 k8 h8 S8 o8 | [k8 h8 S8 k8 k8 h8 S8 o8 |]3 [k8 h8 S8 k8 k8 h8 S8 o8 |]2 J4 h8 h8 S4 t8 m8 | J8 J8 S8 S8 t8 m8 f8 f8 |`,
    },
    // 裏の旋律。フーガはこちらから始まる
    add: [{ id: 'p3', type: 'pulse', pan: 0.05, head: `
        [r1 |]8 @pad25 v8 o4 e-2 g2 | d2 g2 | g2 e-2 | f2 a2 | a-2 f2 | e-2 g4 >c4 | <a-2 f2 | d2. r4 |
        @pad25 v9 ${pads(B, { lo: 62 })} [r1 |]8`, mml: `
        @flute v8 o4 e-1 | e-1 | f1 | e-1 | d-1 | e-1 | f2 d2 | d2. r4 |
        @lead12 v15 o4 c8 d8 e-8 f8 g4 a-8 g8 | f8 g8 a-8 b-8 >c4 <a-4 | g8 a-8 g8 f8 d4 <b4 | >c4. d8 e-2 |
        v10 d4 <b-4 >g4 b-4 | g4. f8 e-4 g4 | f+4 a4 d4 a4 | b2 g4 r4 |
        @brass v10
        o5 e-4 g2. | d4 g2. | g4. a-8 g8 f8 e-4 | a2. g8 f8 |
        a-4. e-8 c4 e-4 | b-4. f8 d4 f4 | b-2. a-8 g8 | g4. g8 f4 d4 |
        @lead50 v11
        o5 e-4. d8 c4 e-4 | f4. e-8 d4 f4 | g2. f8 g8 | >c2. r4 |
        <a-4. b-8 a-4 >c4 | <b-4. >c8 <b-4 >d4 | c2 <g4 f4 | d2. r4 |` }],
  });
});

// 深海：ゆらゆら揺れる探検ツアー。ドリアの 6 度（B）。旋律はビブラフォン → 笛 → チェロ → 笛とビブラフォンの 2 オクターブ。泡はチェレスタ
song('deep', () => {
  const intro = 'Dm7 Em7 Dm7 Em7';
  const A = 'Dm7 Em7 Dm7 Em7 BbM7 Am7 Gm7 A7';
  const A2 = 'Dm7 Em7 Dm7 Em7 BbM7 C7 FM7 A7';
  const B = 'Gm7 C9 FM7 BbM7 Em7b5 A7 Dm7 A7';
  const bubbles = [0, 4, 2, 5, 1, 3, 6, 2, 0, 5, 3, 1, 4, 6, 2, 4];
  const groove = 'R8. R16 r8 O8 F8. F16 r8 O8';
  SONGS.deep = {
    gain: 1.18,
    bpm: 100,
    melody: 'lead',
    chords: `${intro} ${A} ${A2} ${B} ${A}`,
    reverb: { size: 0.85, damp: 0.3 },
    pat: {
      MA: 'o5 f4. e8 f8 a8^4 | g4. f+8 g8 b8^4 | a4. g8 f8 e8 f8 g8 | e2. r4 | f4. e8 f8 a8^4 | >c4. <b8 >c8 e8^4 | d4 c8 <b-8^4 a8 g8 | a2. r4 |',
    },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.15, rev: 0.35, mml: `
        r1 | r1 | r1 | r1 | L
        @vibes v13 $MA
        @fl v12 o5 f4. e8 f8 a8^4 | g4. f+8 g8 b8^4 | >c4. <b8 a8 g8 f8 a8 | g2. r4 | f4 d8 f8^8 a8 g8 f8 | e4. f8 g8 b-8^4 | a4. g8 f8 e8 c4 | c+2. r4 |
        @cello v13 o4 f2. g8 a8 | b-2. a8 g8 | a4 g8 f8^2 | r4 c8 d8 e8 f8 g8 a8 | b-2. a8 g8 | a4 g8 f8^4 e4 | d2. f4 | e4 d8 c+8^2 |
        @fl v12 k12 $MA k0` },
      { id: 'lead2', type: 'inst', pan: 0.25, rev: 0.35, poly: 6, mml: `
        r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @vibes v8 ${blocks(A2, { lo: 60, rh: ['r4', '4', 'r4', '4'], rh2: ['r4', '4'] })}
        @cho v7 ${blocks(B, { lo: 57 })}
        @vibes v10 $MA` },
      { id: 'bub', type: 'inst', pan: 0.4, rev: 0.45, poly: 10, mml: `
        @celesta v8 ${arp(intro, { lo: 74, pat: bubbles })} L
        v6 ${arp(A, { lo: 74, pat: bubbles })}
        ${arp(A2, { lo: 74, pat: bubbles })}
        @harp v9 ${arp(B, { lo: 50, pat: [0, 2, 1, 3, 2, 4, 3, 1], len: 8 })}
        @celesta v6 ${arp(A, { lo: 74, pat: bubbles })}` },
      { id: 'pad', type: 'inst', pan: 0, rev: 0.5, poly: 6, mml: `
        @strings v6 ${blocks(intro, { lo: 53 })} L
        ${blocks(A, { lo: 53 })}
        ${blocks(A2, { lo: 53 })}
        v7 ${blocks(B, { lo: 53 })}
        v7 ${blocks(A, { lo: 55 })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.1, mml: `
        @synbass v12 ${bass(intro, groove, { lo: 38, hi: 52 })} L
        ${bass(A, groove, { lo: 38, hi: 52 })}
        ${bass(A2, groove, { lo: 38, hi: 52 })}
        ${bass(B, 'R4 F8 O8 R4 F8 L8', { lo: 38, hi: 52 })}
        ${bass(A, groove, { lo: 38, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.2, mml: `
        v6 [z8 z8 z8 z8 z8 z8 z8 z8 |]3 v9 k8. k16 s8 s16 s16 t8 m8 f8 f8 | L
        [[v10 k8. k16 v5 h8 h8 v8 s8 v5 h8 v10 k8 v5 z8 |]7 v10 k8. k16 v8 s8 s16 s16 s8 s8 t8 f8 |]2
        [v10 k4 v5 z8 z8 v7 x4 v5 z8 z8 |]7 v10 k8 v8 s8 s8 s8 s16 s16 s16 s16 s8 s8 |
        [v10 k8. k16 v5 h8 h8 v8 s8 v5 h8 v10 k8 v5 o8 |]7 v10 k8. k16 v8 s8 s16 s16 s8 s8 t8 f8 |` },
    ],
  };
  // 後半：もっと深い暗がり（短 3 度上のヘ短調ドリア。旋律はチェロと合唱） → 水面へ昇って主題
  const D = 'Fm7 Gm7 Fm7 Gm7 DbM7 Cm7 Bbm7 C7';
  const E = 'BbM7 C7 Am7 Dm7 Gm7 C7 Em7b5 A7';
  more('deep', {
    chords: `${D} ${E}`,
    ch: {
      lead: `
        @cello v14
        o4 a-4. g8 a-8 >c8^4 | <b-4. a8 b-8 >d8^4 | c2 <b-8 a-8 g8 f8 | g2. r4 |
        a-4. b-8 >c8 f8^4 | e-4. d8 e-8 g8^4 | f4 d-8 <b-8^4 a-8 f8 | g2 e4 r4 |
        @fl v13
        o5 d4. f8 a4 b-4 | g4. e8 c4 e4 | e4. g8 >c4 <b8 a8 | f2 a4 >d4 |
        d4. c8 <b-8 a8 g4 | b-4. a8 g8 e8 c4 | g4. f8 g8 b-8 >d4 | c+2 <a4 r4 |`,
      lead2: `
        @cho v8 ${blocks(D, { lo: 56 })}
        @vibes v9 o5 r2 r8 f8 a8 b-8 | r2 r8 e8 g8 b-8 | r2 r8 g8 a8 >c8 | <r2 r8 a8 >c8 f8 |
        <b-2 g2 | e2 g2 | b-2 g4 b-4 | a2 e4 r4 |`,
      bub: `
        @celesta v7 ${arp(D, { lo: 72, pat: [0, 'r', 'r', 3, 'r', 1, 'r', 'r'], len: 8 })}
        @harp v9 ${arp(E, { lo: 50, pat: RISE })}`,
      pad: `
        @strings v6 ${blocks(D, { lo: 48 })}
        v8 ${blocks(E, { lo: 53 })}`,
      bass: `
        @synbass v12 ${bass(D, 'R2 r8 F8 O4', { lo: 34, hi: 50 })}
        ${bass(E, 'R8. R16 r8 O8 F8 O8 R8 L8', { lo: 34, hi: 50 })}`,
      dr: `
        [v9 k2 v5 z4 z4 |]7 v9 k4 r4 v7 t8 m8 f4 |
        [v10 k8. k16 v5 h8 h8 v8 s8 v5 h8 v10 k8 v5 o8 |]7 v10 k8. k16 v8 s8 s16 s16 s8 s8 t8 f8 |`,
    },
  });
});

// ルルイエ：ゆがんだ遺跡の探検。三全音離れた和音。ホルンの旋律、弦の刻み、ティンパニ、終わりは合唱の詠唱
song('rlyeh', () => {
  const intro = 'Em Bb Em Bb';
  const A = 'Em Bb Em Bb CM7 F#7 Am7 B7';
  const A2 = 'Em Bb Gm Db CM7 F#7 Am7 B7';
  const B = 'G Db G Db Eb A Cm B7';
  const C = 'Em Bb Em Bb C F#7 B7sus4 B7';
  const ost = [0, 0, 2, 0, 1, 0, 2, 1];
  SONGS.rlyeh = {
    gain: 1.14,
    bpm: 112,
    melody: ['lead', 'cnt'],
    chords: `${intro} ${A} ${A2} ${B} ${C}`,
    reverb: { size: 0.8, damp: 0.35 },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.15, rev: 0.3, mml: `
        r1 | r1 | r1 | r1 | L
        @horn v13
        o5 r8 e8 g8 a8 b2 | b-4. a8 f2 | r8 e8 g8 a8 b4 >e4 | d4. c8 <b-4 r4 |
        g4 a8 b8 >c4. e8 | e2 d8 c+8 <a+4 | r8 a8 >c8 e8 d4. c8 | <b2. r4 |
        @tpt v12
        r8 e8 g8 a8 b2 | b-4. a8 f4 d4 | r8 d8 g8 a8 b-4. a8 | a-2 f4 r4 |
        r8 e8 g8 b8 >c4. d8 | e4. f+8 e8 d8 c+4 | c4. <b8 a4 g4 | f+2. r4 |
        @strings v13
        o5 b2. a8 g8 | a-2 f4. e-8 | d2. g8 a8 | b-4 a-4 f2 | g2 b-4. >c8 | c+2 <a4 b4 | >c2 <b-4. a-8 | g4 f+2 r4 |
        @cha v12
        o4 b2 g2 | b-2 f2 | b2 >e2 | d2 <b-2 | >c2 e2 | c+2 <a+2 | b1 | b1 |` },
      { id: 'cnt', type: 'inst', pan: 0.25, rev: 0.3, mml: `
        r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @horn v9 o4 e1 | d1 | d1 | d-1 | e1 | f+1 | e1 | d+1 |
        @cha v8 ${pads(B, { lo: 62 })}
        @horn v11 o4 e1 | d1 | e1 | f1 | g1 | f+1 | e1 | d+1 |` },
      { id: 'ost', type: 'inst', pan: 0.35, rev: 0.25, poly: 8, mml: `
        @strst v10 ${arp(intro, { lo: 52, pat: ost, len: 8 })} L
        ${arp(A, { lo: 52, pat: ost, len: 8 })}
        ${arp(A2, { lo: 52, pat: ost, len: 8 })}
        @harp v10 ${arp(B, { lo: 55, pat: RISE })}
        @strst v11 ${arp(C, { lo: 52, pat: ost, len: 8 })}` },
      { id: 'pad', type: 'inst', pan: -0.3, rev: 0.45, poly: 6, mml: `
        @cho v6 ${blocks(intro, { lo: 52 })} L
        ${blocks(A, { lo: 52 })}
        ${blocks(A2, { lo: 52 })}
        @strings v6 ${blocks(B, { lo: 55 })}
        @strings v8 ${blocks(C, { lo: 55 })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.15, mml: `
        @trb v11 ${bass(intro, 'R2. O4', { lo: 34, hi: 50 })} L
        @tuba v12 ${bass(A, 'R8 R8 O8 R8 F8 R8 O8 F8', { lo: 34, hi: 50 })}
        ${bass(A2, 'R8 R8 O8 R8 F8 R8 O8 F8', { lo: 34, hi: 50 })}
        @cello v11 ${bass(B, 'R4. R8 O4 F4', { lo: 34, hi: 50 })}
        @trb v12 ${bass(C, 'R2. O4', { lo: 34, hi: 50 })}` },
      { id: 'timp', type: 'inst', pan: 0.1, rev: 0.3, mml: `
        @timp v12 ${bass(intro, 'R4 R8 R8 R4 r4', { lo: 40, hi: 52 })} L
        ${bass(A, 'R4 r4 R4 r4', { lo: 40, hi: 52 })}
        ${bass(A2, 'R4 r4 R4 r4', { lo: 40, hi: 52 })}
        ${bass(B, 'R4 r2.', { lo: 40, hi: 52 })}
        v13 ${bass(C, 'R8 R8 R4 R4 R4', { lo: 40, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.2, mml: `
        v10 [s16 s16 s8 s8 s8 s16 s16 s8 s8 s8 |]3 v12 s16 s16 s16 s16 S8 S8 j8 j8 C4 | L
        [[v11 j8 v6 s16 s16 v9 s8 v6 s16 s16 v11 j8 j8 v9 s8 v6 s16 s16 |]7 v11 j8 s16 s16 s8 s8 s16 s16 s16 s16 S8 S8 |]2
        v11 C4 v6 h8 h8 v9 s4 v6 h8 h8 | [v11 j4 v6 h8 h8 v9 s4 v6 h8 h8 |]6 v11 j8 j8 v9 s8 s8 s16 s16 s16 s16 S8 S8 |
        [v12 J4 v8 s8 s8 v12 J4 v8 s16 s16 s8 |]7 v12 j16 j16 j16 j16 s16 s16 s16 s16 S8 S8 C4 |` },
      { id: 'gong', type: 'perc', pan: 0, rev: 0.45, mml: `r1 | r1 | r1 | r1 | L r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | v10 g1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | v12 g1 | r1 | r1 | r1 | v10 g1 | r1 | r1 | r1 |` },
    ],
  };
  // 後半：石の門の奥（ホルンと竪琴だけ） → 刻みが戻って迫る 4 小節 → 合唱と金管の主題
  const D = 'Cm F#m Cm F#m Ab D7 Fm7 G7';
  const E = 'Em F Gm Ab';
  const F = 'Em Bb Em Bb CM7 F#7 B7sus4 B7';
  more('rlyeh', {
    chords: `${D} ${E} ${F}`,
    ch: {
      lead: `
        @horn v13
        o4 r8 g8 >c8 d8 e-2 | c+4. <b8 a2 | r8 g8 >c8 d8 e-4 g4 | f+4. e8 c+4 r4 |
        e-4 c8 <a-8 >c4. e-8 | d4. e8 f+4 a4 | a-4. g8 f8 e-8 c4 | d2 <b4 r4 |
        @tpt v12
        o4 b8 >e8 g4. f+8 e4 | c8 f8 a4. g8 f4 | d8 g8 b-4. a8 g4 | e-8 a-8 >c4. <b8 a-8 f+8 |
        @tpt v14
        o5 r8 e8 g8 a8 b2 | b-4. a8 f2 | r8 e8 g8 a8 b4 >e4 | d4. c8 <b-4 f4 |
        g4 a8 b8 >c4. e8 | e2 d8 c+8 <a+4 | b4. a8 f+4 e4 | d+2. r4 |`,
      cnt: `
        @cello v9 o3 g1 | a1 | g1 | a1 | a-1 | a1 | a-1 | g1 |
        @horn v10 o4 g2 e2 | a2 f2 | b-2 g2 | >c2 <a-2 |
        @cha v11
        o4 b2 g2 | b-2 f2 | b2 >e2 | d2 <b-2 | >c2 e2 | c+2 <a+2 | b1 | b1 |`,
      ost: `
        @harp v10 ${arp(D, { lo: 51, pat: [0, 1, 2, 3, 4, 3, 2, 1], len: 8 })}
        @strst v11 ${arp(E, { lo: 52, pat: [0, 0, 1, 0, 2, 0, 1, 0, 3, 0, 2, 0, 1, 0, 2, 0] })}
        v12 ${arp(F, { lo: 52, pat: ost, len: 8 })}`,
      pad: `
        @cho v7 ${blocks(D, { lo: 51 })}
        @strings v8 ${blocks(E, { lo: 52 })}
        v9 ${blocks(F, { lo: 55 })}`,
      bass: `
        @cello v10 ${bass(D, 'R2. F4', { lo: 34, hi: 50 })}
        @tuba v12 ${bass(E, 'R8 R8 R8 R8 R8 R8 R8 R8', { lo: 34, hi: 50 })}
        @trb v12 ${bass(F, 'R4. R8 O4 F4', { lo: 34, hi: 50 })}`,
      timp: `
        ${bass(D, 'R4 r2.', { lo: 40, hi: 52 })}
        v11 ${bass('Em F', 'R4 R4 R4 R4', { lo: 40, hi: 52 })} v13 ${bass('Gm Ab', 'R8 R8 R8 R8 R8 R8 R8 R8', { lo: 40, hi: 52 })}
        v13 ${bass(F, 'R8 R8 R4 R4 R4', { lo: 40, hi: 52 })}`,
      dr: `
        [v9 j4 r4 v5 h4 h4 |]7 v9 j4 r4 v7 j8 j8 j8 j8 |
        [v11 j8 v6 s16 s16 v9 s8 v6 s16 s16 v11 j8 j8 v9 s8 v6 s16 s16 |]3 v10 s16 s16 s16 s16 s16 s16 s16 s16 v12 S8 S8 t8 f8 |
        v12 C4 v8 s8 s8 v12 J4 v8 s16 s16 s8 | [v12 J4 v8 s8 s8 v12 J4 v8 s16 s16 s8 |]6 v12 j8 j8 v10 s8 s8 s16 s16 s16 s16 t8 f8 |`,
      gong: `v10 g1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | v12 g1 | r1 | r1 | r1 | v10 g1 | r1 | r1 | r1 |`,
    },
  });
});

// ハリ湖のお茶会：スウィングする優雅なお茶の時間。チェンバロの刻み、ピチカート、歩くベース、ブラシ。
// 笛が旋律、中間部はバイオリン、終わりはバイオリンと笛のオクターブ。ときどき影が差す（短調の iv・減 7 の和音）
song('lake', () => {
  const intro = 'FM7 Dm7 Gm7 C7';
  const A = 'FM7 D7 Gm7 C7 Am7 D7 Gm7 C7';
  const A2 = 'FM7 F7 BbM7 Bbm6 Am7 Abdim7 Gm7 C7';
  const B = 'Dm7 G7 CM7 Am7 Dm7 G7 Gm7 C7';
  const swing = ['r6', '12', 'r6', '12', 'r6', '12', 'r6', '12'];
  SONGS.lake = {
    gain: 1.4,
    bpm: 96,
    melody: 'lead',
    chords: `${intro} ${A} ${A2} ${B} ${A}`,
    reverb: { size: 0.6, damp: 0.45 },
    pat: {
      MA: 'o5 c6 d12 e6 f12 a2 | a6 g12 f+6 g12 a4 r4 | d6 e12 f6 g12 b-2 | b-6 a12 g6 a12 b-4 r4 | >c2 <b6 a12 g6 e12 | f+6 g12 a6 >c12^4 <a4 | b-4 a6 g12 f4 d4 | e2 r2 |',
      MA2: 'o5 c6 d12 e6 f12 a2 | >c4 <a6 g12 e-2 | d6 e-12 f6 g12 a2 | f2 e-6 d-12^4 | c6 d12 e6 g12^4 e4 | f6 e12 d6 <b12^2 | >d6 e12 f6 g12 b-4 a4 | g2 r2 |',
    },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.15, rev: 0.25, mml: `
        r1 | r1 | r1 | r1 | L
        @fl v12 $MA
        $MA2
        @violin v13 o5 a2. g6 a12 | b2. a6 b12 | >c2 <b6 a12 g4 | e2 r2 | f6 g12 a6 >c12^2 | <b2 a6 g12 f4 | b-2 a6 g12 f6 d12 | e2 r2 |
        @violin v13 $MA` },
      { id: 'lead2', type: 'inst', pan: 0.3, rev: 0.3, mml: `
        r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @celesta v8 k12 $MA2 k0
        @cello v9 ${pads(B, { lo: 50 })}
        @fl v10 k12 $MA k0` },
      { id: 'harpsi', type: 'inst', pan: 0.35, rev: 0.2, poly: 8, mml: `
        @harpsi v9 ${blocks(intro, { lo: 57, rh: swing, rh2: ['r6', '12', 'r6', '12'] })} L
        ${blocks(A, { lo: 57, rh: swing, rh2: ['r6', '12', 'r6', '12'] })}
        ${blocks(A2, { lo: 57, rh: swing, rh2: ['r6', '12', 'r6', '12'] })}
        @pizz v10 ${arp(B, { lo: 55, pat: [0, 'r', 'r', 2, 'r', 'r', 1, 'r', 'r', 3, 'r', 'r'], len: 12 })}
        @harpsi v9 ${blocks(A, { lo: 57, rh: swing, rh2: ['r6', '12', 'r6', '12'] })}` },
      { id: 'pad', type: 'inst', pan: -0.3, rev: 0.4, poly: 6, mml: `
        @strings v5 ${blocks(intro, { lo: 55 })} L
        ${blocks(A, { lo: 55 })}
        v6 ${blocks(A2, { lo: 55 })}
        v6 ${blocks(B, { lo: 57 })}
        v6 ${blocks(A, { lo: 55 })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.1, mml: `
        @bassoon v12 ${bass(intro, 'R4 T4 F4 L4', { lo: 36, hi: 52 })} L
        ${bass(A, 'R4 T4 F4 L4', { lo: 36, hi: 52 })}
        ${bass(A2, 'R4 T4 F4 L4', { lo: 36, hi: 52 })}
        ${bass(B, 'R4 T4 F4 L4', { lo: 36, hi: 52 })}
        ${bass(A, 'R4 T4 F4 L4', { lo: 36, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.2, mml: `
        [v8 k4 v5 y6 y12 v7 s4 v5 y6 y12 |]4 L
        [[v8 k4 v5 y6 y12 v7 s4 v5 y6 y12 |]7 v8 k4 v5 y6 y12 v7 s6 s12 s6 s12 |]4` },
    ],
  };
  // 後半：日が落ちた湖（イ短調のワルツのような影。チェロとチェレスタ） → 楽しいお茶会へ戻る 4 小節
  const D = 'Am7 Dm7 E7 Am7 FM7 Bm7b5 E7 A7';
  const E = 'Dm7 G7 Gm7 C7sus4,C7';
  more('lake', {
    chords: `${D} ${E}`,
    ch: {
      lead: `
        @cello v14
        o4 e2. a6 b12 | >c2 <a4 f4 | g+2 b6 a12 g+4 | a2. r4 |
        >c2 <b6 a12 g4 | f2 a6 b12 >d4 | d6 c12 <b4 g+4 e4 | g2 >c+4 r4 |
        @fl v13
        o5 f6 g12 a6 >c12^4 <a4 | b6 a12 g4 f4 d4 | b-6 a12 g6 a12 b-4 >d4 | c2 <b-6 a12 g6 e12 |`,
      lead2: `
        @celesta v9 o6 r2 r6 c12 <b6 a12 | r2 r6 >d12 c6 <a12 | r2 r6 b12 >d6 <b12 | r2 r6 >e12 c6 <a12 |
        r2 r6 >c12 <a6 e12 | r2 r6 >d12 <b6 a12 | r2 r6 b12 g+6 e12 | >c+4 <a4 g4 r4 |
        @violin v10 o5 a2 f2 | f2 b2 | d2 g2 | f2 e2 |`,
      harpsi: `
        @pizz v9 ${arp(D, { lo: 55, pat: [0, 'r', 'r', 2, 'r', 1, 'r', 'r'], len: 8 })}
        @harpsi v9 ${blocks(E, { lo: 57, rh: swing, rh2: ['r6', '12', 'r6', '12'] })}`,
      pad: `
        v7 ${blocks(D, { lo: 52 })}
        v7 ${blocks(E, { lo: 55 })}`,
      bass: `
        ${bass(D, 'R2 F4 L4', { lo: 36, hi: 52 })}
        ${bass(E, 'R4 T4 F4 L4', { lo: 36, hi: 52 })}`,
      dr: `
        [v7 k4 v4 y4 y4 y4 |]7 v7 k4 v4 y4 v6 s6 s12 s6 s12 |
        [v8 k4 v5 y6 y12 v7 s4 v5 y6 y12 |]3 v8 k4 v7 s6 s12 s6 s12 t6 f12 |`,
    },
  });
});

// カルコサ：黄衣の王の劇場で踊るタンゴ。半音ずつ下がるベース。バンドネオンの旋律、ピアノのハバネラ、バイオリン
song('carcosa', () => {
  const intro = 'Am E7 Am E7';
  const A = 'Am Am/G F#m7b5 F7 E7 E7 Am E7';
  const A2 = 'Am Am/G F#m7b5 F7 E7 Bb7 Am Am';
  const B = 'Dm G7 CM7 FM7 Bm7b5 E7 Am A7';
  const C = 'Dm Dm/C Bm7b5 Bb7 Am/E E7 Am E7';
  const hab = 'R8. F16 T8 F8 R8. F16 T8 F8';
  const habR = ['8.', '16', '8', '8', '8.', '16', '8', '8'];
  const habR2 = ['8.', '16', '8', '8'];
  SONGS.carcosa = {
    gain: 1.03,
    bpm: 104,
    melody: ['lead', 'cnt'],
    chords: `${intro} ${A} ${A2} ${B} ${C}`,
    reverb: { size: 0.7, damp: 0.4 },
    pat: {
      MC: 'o5 a6 a6 a6 >d2 | c6 <b-6 a6 f2 | a4 b8 >c8 d2 | d6 c6 <b-6 a-2 | a2 >c4. <b8 | b4 a8 g+8^2 | a4. b8 >c8 d8 e4 | d4 c8 <b8^2 |',
    },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.2, rev: 0.25, mml: `
        r1 | r1 | r1 | r1 | L
        @bando v13
        o5 e2. d+8 e8 | >c4. <b8 a8 g+8 a8 b8 | >c2 <a4. e8 | e-2. r4 | g+8. a16 b8 >c8 d4 <b4 | >d4. c8 <b8 a8 g+8 f8 | e2 a4. g+8 | b2. r4 |
        e2. d+8 e8 | >c4. <b8 a8 g+8 a8 b8 | >c2 e4. d8 | e-2. r4 | d8. e16 d8 c8 <b4 g+4 | a-2 f4. d8 | e4 c8 <b8 a2 | r2 r8 >e8 f8 g8 |
        @violin v13
        o5 a4. g8 f2 | g4 f8 e8 f2 | e2. d8 e8 | a2 r4 a8 b8 | >d4. c8 <a2 | g+4 a8 b8 >d4 <b4 | >c2 <a4. e8 | c+2. r4 |
        @violin v14 $MC` },
      { id: 'cnt', type: 'inst', pan: 0.3, rev: 0.3, mml: `
        r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @violin v10 o5 c1 | <b1 | a1 | a1 | b1 | a-1 | >c1 | e1 |
        @bando v9 ${pads(B, { lo: 60 })}
        @bando v11 k-12 $MC k0` },
      { id: 'piano', type: 'inst', pan: 0.2, rev: 0.2, poly: 8, mml: `
        @epiano v10 ${blocks(intro, { lo: 55, rh: habR, rh2: habR2 })} L
        ${blocks(A, { lo: 55, rh: habR, rh2: habR2 })}
        ${blocks(A2, { lo: 55, rh: habR, rh2: habR2 })}
        v9 ${blocks(B, { lo: 57, rh: ['2', '2'], rh2: ['2'] })}
        v11 ${blocks(C, { lo: 55, rh: ['4', '4', '4', '4'], rh2: ['4', '4'] })}` },
      { id: 'pad', type: 'inst', pan: -0.3, rev: 0.4, poly: 6, mml: `
        r1 | r1 | r1 | r1 | L
        @strings v5 ${blocks(A, { lo: 55 })}
        v6 ${blocks(A2, { lo: 55 })}
        v7 ${blocks(B, { lo: 55 })}
        v8 ${blocks(C, { lo: 57 })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.1, mml: `
        @arcobass v13 ${bass(intro, hab, { lo: 33, hi: 50 })} L
        ${bass(A, hab, { lo: 33, hi: 50 })}
        ${bass(A2, hab, { lo: 33, hi: 50 })}
        ${bass(B, hab, { lo: 33, hi: 50 })}
        ${bass(C, 'R8 R8 R8 R8 R8 R8 R8 L8', { lo: 33, hi: 50 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.15, mml: `
        [v9 k8. v6 b16 v7 b8 v5 b8 v9 k8. k16 v7 b8 v5 b8 |]4 L
        [[v9 k8. v6 b16 v7 b8 v5 b8 v9 k8. k16 v7 b8 v5 b8 |]7 v9 k8. k16 v8 s8 s8 s16 s16 s16 s16 v9 x8 x8 |]4` },
    ],
  };
  // 後半：幕間の独白（二胡のように泣くバイオリン。拍子を止める） → 仮面の群舞（短 3 度上のハ短調）
  const D = 'Fm7 Am7 Dm7 F7 E7sus4 E7 Am G7';
  const E = 'Cm Cm/Bb Am7b5 Ab7 Dm7b5 G7 Bm7b5 E7';
  more('carcosa', {
    chords: `${D} ${E}`,
    ch: {
      lead: `
        @violin v14
        o5 c2^8 <b-8 a-4 | >e2. d8 c8 | d4. f8 a4 g8 f8 | e-2 c4 <a4 |
        b2 >d4 c8 <b8 | g+2 b8 >d8 e4 | c4. <b8 a2 | b4 >d4 f4 g4 |
        @bando v15
        o5 g2. f+8 g8 | >e-4. d8 c8 <b8 >c8 d8 | e-2 c4. <g8 | g-2 r8 e-8 g-8 a-8 |
        a-4. g8 f8 d8 f4 | b4. a8 g8 f8 d4 | f4. e8 d4 a4 | g+4 b4 >d8 c8 <b8 g+8 |`,
      cnt: `
        @cello v10 o4 a-1 | g1 | f1 | a1 | e1 | g+1 | e1 | f2 d2 |
        @violin v11 o5 e-1 | e-1 | c2 e-2 | c1 | d2 <a-4 >d4 | d2 <b4 >g4 | d2 f2 | e2 d2 |`,
      piano: `
        v9 ${blocks(D, { lo: 57, rh: ['2.', '4'], rh2: ['2'] })}
        v11 ${blocks(E, { lo: 55, rh: habR, rh2: habR2 })}`,
      pad: `
        v7 ${blocks(D, { lo: 53 })}
        v8 ${blocks(E, { lo: 57 })}`,
      bass: `
        v10 ${bass(D, 'R1', { lo: 33, hi: 50 })}
        v13 ${bass(E, hab, { lo: 33, hi: 50 })}`,
      dr: `
        v9 y1 | [r1 |]6 r2 v8 s8 s8 s16 s16 s16 s16 |
        v10 c8. v6 b16 v8 b8 v6 b8 v10 k8. k16 v8 b8 v6 b8 | [v10 k8. v6 b16 v8 x8 v6 b8 v10 k8. k16 v8 b8 v6 b8 |]6 v10 k8. k16 v9 s8 s8 s16 s16 s16 s16 x8 x8 |`,
    },
  });
});

// 宇宙：リディアの和音（C → D/C）が短 3 度ずつ上へ平行移動していく。テルミンの旋律、星のようなチェレスタ、
// 中間部は鉄琴、終わりはホルンと弦で同じ主題を雄大に
song('space', () => {
  const intro = 'Cadd9 D/C Cadd9 D/C';
  const A = 'CM7 D/C EbM7 F/Eb AbM7 Bb/Ab Gsus4 G';
  const A2 = 'CM7 D/C Em7 Am7 FM7 G/F Em7,A7 Dm7,G7';
  const B = 'Am7 Em7 FM7 CM7 Dm7 Em7 FM7 Gsus4,G';
  const star = [0, 1, 2, 3, 4, 3, 2, 1];
  SONGS.space = {
    bpm: 88,
    melody: ['lead', 'lead2'],
    chords: `${intro} ${A} ${A2} ${B} ${A}`,
    reverb: { size: 0.95, damp: 0.25 },
    pat: { MA: 'o5 c2 g2 | f+1 | e-2 b-2 | a1 | a-2 >e-2 | d1 | c2 d2 | <b1 |' },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.15, rev: 0.45, mml: `
        r1 | r1 | r1 | r1 | L
        @theremin v12 $MA
        @fl v12 o5 e4. d8 e4 g4 | a4. f+8 d2 | b4. a8 g4 e4 | >c2 <a2 | a4. g8 a4 >c4 | d2 <b2 | g2 >c+2 | d2 <b2 |
        @glock v12 o6 c4 e4 g4 e4 | d4 <b4 g4 b4 | a4 >c4 e4 c4 | <b4 g4 e4 g4 | a4 >c4 f4 c4 | <b4 >d4 g4 d4 | e2 c2 | d2 <b2 |
        @horn v13 k-12 $MA k0` },
      { id: 'lead2', type: 'inst', pan: 0.25, rev: 0.45, mml: `
        r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @cho v8 ${pads(B, { lo: 60 })}
        @strings v11 $MA` },
      { id: 'arp', type: 'inst', pan: 0.4, rev: 0.5, poly: 10, mml: `
        @celesta v8 ${arp(intro, { lo: 67, pat: star, len: 8 })} L
        v7 ${arp(A, { lo: 67, pat: star, len: 8 })}
        @harp v9 ${arp(A2, { lo: 55, pat: RISE })}
        @celesta v7 ${arp(B, { lo: 67, pat: RISE })}
        @harp v10 ${arp(A, { lo: 55, pat: RISE })}` },
      { id: 'pad', type: 'inst', pan: -0.3, rev: 0.6, poly: 6, mml: `
        @cho v7 ${blocks(intro, { lo: 55 })} L
        ${blocks(A, { lo: 55 })}
        @strings v6 ${blocks(A2, { lo: 55 })}
        ${blocks(B, { lo: 55 })}
        @cha v9 ${blocks(A, { lo: 57 })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.2, mml: `
        @subbass v11 ${bass(intro, 'R1', { lo: 36, hi: 50 })} L
        ${bass(A, 'R1', { lo: 32, hi: 48 })}
        @cello v11 ${bass(A2, 'R2 F2', { lo: 33, hi: 50 })}
        @subbass v12 ${bass(B, 'R4. F8 O4 F4', { lo: 33, hi: 50 })}
        @trb v12 ${bass(A, 'R1', { lo: 32, hi: 48 })}` },
      { id: 'timp', type: 'inst', pan: 0.1, rev: 0.4, mml: `
        r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @timp v12 ${bass(A, 'R4 r4 R8 R8 R4', { lo: 40, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.45, mml: `
        v9 d1 | r1 | v5 [z4 z4 z4 z4 |]2 L
        [v9 d1 | v5 z4 z4 z4 z4 |]4
        [v7 k2 v5 y4 y4 |]8
        [v9 k4 v5 y4 v8 s4 v5 y4 |]7 v9 k4 v8 s8 s8 s8 s16 s16 s4 |
        v11 c4 v6 y4 v9 s4 v6 y4 | [v10 k4 v6 y4 v9 s4 v6 y4 |]6 v10 k4 v9 s8 s8 t8 m8 f4 |` },
      { id: 'gong', type: 'perc', pan: 0, rev: 0.5, mml: `r1 | r1 | r1 | r1 | L v9 g1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 | v8 e1 | r1 | r1 | r1 | v8 e1 | r1 | r1 | r1 | v12 g1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |` },
    ],
  };
  // 後半：船が遠ざかる 4 小節（合唱と鉄琴） → 主題の鏡写しを弦で昇って閉じる
  const D = 'FM7 Fm6 Em7 A7 Dm7 AbM7 G7sus4 G7';
  more('space', {
    chords: D,
    ch: {
      lead: `
        @theremin v12
        o5 a2 >c2 | d2. c4 | <b2 g2 | a2 >c+2 |
        @strings v13
        o5 f4. e8 f4 a4 | g4. f8 e-4 >c4 | d2 c2 | <b2 g4 r4 |`,
      lead2: `
        @glock v10 o6 r4 c4 e4 r4 | r4 c4 d4 r4 | r4 <b4 >d4 r4 | r4 c+4 e4 r4 |
        @horn v11 o4 f2 a2 | e-2 a-2 | g2 f2 | f2 d2 |`,
      arp: `
        @celesta v7 ${arp('FM7 Fm6 Em7 A7', { lo: 67, pat: star, len: 8 })}
        @harp v10 ${arp('Dm7 AbM7 G7sus4 G7', { lo: 55, pat: RISE })}`,
      pad: `
        @cho v8 ${blocks('FM7 Fm6 Em7 A7', { lo: 53 })}
        @strings v8 ${blocks('Dm7 AbM7 G7sus4 G7', { lo: 55 })}`,
      bass: `
        @subbass v11 ${bass('FM7 Fm6 Em7 A7', 'R1', { lo: 32, hi: 48 })}
        @trb v11 ${bass('Dm7 AbM7 G7sus4 G7', 'R2 F2', { lo: 32, hi: 48 })}`,
      timp: `[r1 |]6 v10 ${bass('G7sus4 G7', 'R4 R4 R8 R8 R4', { lo: 40, hi: 52 })}`,
      dr: `
        v9 d1 | [v5 z4 z4 z4 z4 |]3
        [v9 k4 v5 y4 v8 s4 v5 y4 |]3 v9 k4 v8 s8 s8 t8 m8 f4 |`,
    },
  });
});

// 外なる奏者：呪われた笛の単調な調べ（フリギア）。主題は前の曲の笛の旋律。
// 旧曲のように、澄んだ笛と心拍のような太鼓が主役（ユーザーの希望）。笛は残響を少なくして前に出し、伴奏は笛の下に
// （伴奏を小さくしすぎたので、チャンネルの gain で 3〜4 dB 戻してある。ユーザーの指摘）。
// 1 回目は笛と心拍と低い持続音だけ、2 回目はアルトフルートが 4 度下を平行に吹き、ガラスの鐘の分散和音が加わる
// （竪琴ははじく音がアコースティックギターのようで、雰囲気に合わなかった。ユーザーの指摘）
song('pipers', () => {
  const A = 'Dm Dm Bb A Dm Dm Bb A';
  const B = 'Gm A7 Gm A7 Bb A7 Eb A7';
  const C = 'Dm Eb Dm Eb Dm Eb Bbm A';
  const chk = 'Dmb9,Dmb6 Dmb9 Bbsus4,Bb Asus4,A Dmb6 Dmb6 Bbsus4,Bb A';
  // 心拍（ドクン・ドクン）：1 小節に 2 回
  const beat = 'v13 j8. v9 j16 r4 v13 j8. v9 j16 r4 |';
  SONGS.pipers = {
    gain: 1.12,
    bpm: 80,
    melody: 'fl',
    chords: `Dm Dm ${chk} ${chk} ${B} Dmb6 Eb Dm Eb Dm Eb Bbm A`,
    reverb: { size: 0.8, damp: 0.35 },
    pat: {
      T: 'o5 d4 e-4 d4 <b-4 | >d4 e-4 f4 e-8 d8 | <b-4 a4 b-4 >d4 | c+4 d4 e4 c+4 | a4 b-4 a4 f4 | a4 b-4 >c4 <b-8 a8 | f4 e-4 d4 <b-4 | >c+2 <a2 |',
    },
    ch: [
      { id: 'fl', type: 'inst', pan: 0, rev: 0.12, mml: `
        r1 | r1 | L
        @flc v14 $T $T
        @flc v13 o6 r2 d4. e-8 | c+2 e2 | d2 <b-2 | >c+1 | d2 f2 | e2 c+2 | <b-2 >e-4 d4 | c+2 e4 c+4 |
        @flc v14 o5 [a16 b-16]4 a2 | [b-16 >c16 <]4 b-2 | [a16 b-16]4 >d2 | e-4. d8 c4 <b-4 | a4. g8 f4 d4 | e-4. f8 g4 b-4 | >d-4. c8 <b-4 a-4 | a2. r4 |` },
      { id: 'afl', type: 'inst', pan: 0.3, rev: 0.35, gain: 1.4, mml: `
        r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @afl v8 k-5 $T k0
        @afl v8 o4 g4. a8 b-4 a4 | g4 f4 e4 c+4 | d4. e-8 f4 g4 | a2 e2 | f4. g8 a4 b-4 | >c+4. <b-8 a4 g4 | g4. f8 e-4 b-4 | a2 >c+2 |
        @afl v7 o4 f1 | g1 | a1 | b-1 | a2 f2 | g2 b-2 | b-2 a-2 | a1 |` },
      { id: 'cho', type: 'inst', pan: 0, rev: 0.55, poly: 6, gain: 1.6, mml: `
        r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @cho v4 ${blocks(A, { lo: 50 })}
        v5 ${blocks(B, { lo: 50 })}
        @cha v5 ${blocks(C, { lo: 52 })}` },
      { id: 'low', type: 'inst', pan: 0.05, rev: 0.25, gain: 1.6, mml: `
        @cello v6 ${bass('Dm Dm', 'R1', { lo: 38, hi: 50 })} L
        ${bass(A, 'R1', { lo: 38, hi: 50 })}
        ${bass(A, 'R2 R2', { lo: 38, hi: 50 })}
        v7 ${bass(B, 'R2 F2', { lo: 38, hi: 50 })}
        @cbass v8 ${bass(C, 'R4 R4 R4 R4', { lo: 38, hi: 50 })}` },
      { id: 'glass', type: 'inst', pan: 0.35, rev: 0.5, gain: 1.2, mml: `
        r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @glass v7 ${arp(A, { lo: 50, pat: [0, 1, 2, 3, 4, 3, 2, 1], len: 8 })}
        ${arp(B, { lo: 50, pat: [0, 2, 1, 3, 2, 4, 3, 5], len: 8 })}
        v8 ${arp(C, { lo: 55, pat: RISE })}` },
      // 心拍の太鼓は大きめに（ユーザーの希望）
      { id: 'dr', type: 'perc', pan: 0, rev: 0.2, gain: 1.45, mml: `
        ${beat} ${beat} L
        [${beat}]8
        [${beat}]7 v13 j8. v9 j16 r4 v13 j8. v6 t16 t16 m16 m16 f16 |
        [${beat}]7 v13 j8. v9 j16 r4 v13 j8. v6 t16 t16 m16 m16 f16 |
        [v14 j8. v10 j16 v5 t8 m8 v14 j8. v10 j16 v5 m8 f8 |]7 v14 j16 j16 j16 j16 v8 t16 t16 m16 m16 v12 f8 f8 j8 C8 |` },
      { id: 'gong', type: 'perc', pan: 0, rev: 0.45, gain: 1.4, mml: `v8 g1 | r1 | L [v8 g1 | r1 | r1 | r1 | v6 e1 | r1 | r1 | r1 |]4` },
    ],
  };
  // 後半：笛がやんで心拍だけになり、合唱の底から同じ調べが 5 度下で戻ってくる
  const D = 'Dm Bbm Dm Bbm Eb Dm Bb A';
  more('pipers', {
    intro: 2,
    chords: 'Dmb6 Bbm Dmb6 Bbm Eb Dm Bb A',
    ch: {
      fl: `
        @flc v12
        o4 a2 r8 a8 b-8 a8 | b-2 r2 | >d2 r8 d8 e-8 d8 | d-2 r2 |
        @flc v14 o5 g4 f4 g4 e-4 | f4 g4 a4 >d4 | d4 c4 <b-4 f4 | a4 g4 e4 c+4 |`,
      afl: `
        [r1 |]4
        @afl v8 o4 b-4 b-4 b-4 g4 | a4 a4 >d4 f4 | f2 d2 | c+2 <a2 |`,
      cho: `@cha v4 ${blocks('Dm Bbm Dm Bbm', { lo: 48 })} v5 ${blocks('Eb Dm Bb A', { lo: 50 })}`,
      low: `@cello v7 ${bass(D, 'R1', { lo: 34, hi: 50 })}`,
      glass: `
        [r1 |]4 @glass v8 ${arp('Eb Dm Bb A', { lo: 55, pat: [0, 1, 2, 3, 4, 3, 2, 1], len: 8 })}`,
      dr: `[${beat}]7 v13 j8. v9 j16 v6 t8 m8 v13 j8. v6 t16 t16 m16 m16 f16 |`,
      gong: `v8 g1 | r1 | r1 | r1 | v6 e1 | r1 | r1 | r1 |`,
    },
  });
});

// 目覚めたアザトース：渦を巻く混沌。三全音と半音ずつ上がる和音。弦と金管の総奏、最後は奏者の笛の主題が狂ったように戻ってくる
song('azathoth', () => {
  const intro = 'Dm Eb Dm Eb';
  const A = 'Dm Eb Dm Ab Dm Eb Bb A7';
  const A2 = 'Dm Eb Dm Ab Gm A7 Dm C#dim7';
  const B = 'Bb C Db Eb Bb C Db A7';
  const C = 'Dm Dm Bb A Dm Dm Bb A';
  const chk = 'Dmb9,Dmb6 Dmb9 Bbsus4,Bb Asus4,A Dmb6 Dmb6 Bbsus4,Bb A';
  const chaos = [0, 3, 1, 4, 2, 5, 3, 6, 0, 3, 1, 4, 2, 5, 3, 6];
  SONGS.azathoth = {
    bpm: 168,
    melody: 'lead',
    chords: `${intro} ${A} ${A2} ${B} ${chk}`,
    reverb: { size: 0.8, damp: 0.4 },
    pat: {
      MA: 'o5 d4 a4 g8 f8 e8 f8 | g2 b-2 | a4 >d4 c8 <b-8 a8 g8 | a-2. r4 | d4 a4 g8 f8 e8 f8 | g4 b-4 >e-2 | d4. c8 <b-8 a8 g8 f8 | e4 f4 e2 |',
      MA2: 'o5 d4 a4 g8 f8 e8 f8 | g2 b-2 | a4 >d4 c8 <b-8 a8 g8 | a-2. r4 | g2 b-4 >d4 | c+2. <a4 | >d2. c+8 d8 | e2. r4 |',
      MB: 'o5 f2. e-8 d8 | g4. f8 e2 | a-2 g-8 f8 e-8 f8 | b-1 | >d2 c4 <b-4 | g2. a8 b-8 | a-2 >d-2 | c+1 |',
      T: 'o5 d4 e-4 d4 <b-4 | >d4 e-4 f4 e-8 d8 | <b-4 a4 b-4 >d4 | c+4 d4 e4 c+4 | a4 b-4 a4 f4 | a4 b-4 >c4 <b-8 a8 | f4 e-4 d4 <b-4 | >c+2 <a2 |',
    },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.15, rev: 0.3, mml: `
        r1 | r1 | r1 | r1 | L
        @strings v13 $MA
        @strings v13 $MA2
        @horn v13 k-12 $MB k0
        @fl v13 k12 $T k0` },
      { id: 'lead2', type: 'inst', pan: 0.25, rev: 0.3, mml: `
        r1 | r1 | r1 | r1 | L
        @tpt v11 k-12 $MA k0
        @tpt v12 k-12 $MA2 k0
        @strings v12 $MB
        @afl v12 $T` },
      { id: 'ost', type: 'inst', pan: 0.35, rev: 0.2, poly: 8, mml: `
        @strst v10 ${arp(intro, { lo: 50, pat: chaos })} L
        ${arp(A, { lo: 50, pat: chaos })}
        ${arp(A2, { lo: 50, pat: chaos })}
        @brs v10 ${blocks(B, { lo: 55, rh: ['r8', '8', 'r8', '8', 'r8', '8', 'r8', '8'] })}
        @strst v11 ${arp(C, { lo: 50, pat: chaos })}` },
      { id: 'pad', type: 'inst', pan: -0.3, rev: 0.45, poly: 6, mml: `
        @cha v8 ${blocks(intro, { lo: 52 })} L
        ${blocks(A, { lo: 52 })}
        ${blocks(A2, { lo: 52 })}
        @strings v7 ${blocks(B, { lo: 55 })}
        @cha v10 ${blocks(C, { lo: 52 })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.1, mml: `
        @trb v12 ${bass(intro, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 38, hi: 52 })} L
        ${bass(A, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 38, hi: 52 })}
        ${bass(A2, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 38, hi: 52 })}
        @cbass v13 ${bass(B, 'R8 R8 O8 R8 R8 O8 R8 L8', { lo: 38, hi: 52 })}
        @trb v13 ${bass(C, 'R8 R8 O8 R8 R8 O8 F8 O8', { lo: 38, hi: 52 })}` },
      { id: 'timp', type: 'inst', pan: 0.1, rev: 0.3, mml: `
        @timp v12 ${bass(intro, 'R8 R8 R8 R8 R4 R4', { lo: 40, hi: 52 })} L
        ${bass(A, 'R4 r4 R4 R4', { lo: 40, hi: 52 })}
        ${bass(A2, 'R4 r4 R4 R4', { lo: 40, hi: 52 })}
        ${bass(B, 'R4 r2.', { lo: 40, hi: 52 })}
        v13 ${bass(C, 'R8 R8 R4 R8 R8 R4', { lo: 40, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.2, mml: `
        [v12 J8 j8 S8 j8 j8 j8 S8 j8 |]3 v12 s16 s16 s16 s16 s16 s16 s16 s16 t16 t16 m16 m16 f16 f16 f16 f16 | L
        [v12 C8 h8 S8 h8 J8 j8 S8 h8 | [v12 J8 h8 S8 h8 j8 j8 S8 h8 |]6 v12 j8 h8 S8 h8 s16 s16 s16 s16 S8 S8 |]2
        v12 C8 h8 S8 h8 j8 j8 S8 o8 | [v12 J8 h8 S8 h8 j8 j8 S8 o8 |]6 v12 j8 j8 S8 S8 s16 s16 s16 s16 S8 S8 |
        [v12 J8 j8 S8 j8 J8 j8 S8 j8 |]7 v12 s16 s16 s16 s16 s16 s16 s16 s16 C4 S8 S8 |` },
      { id: 'gong', type: 'perc', pan: 0, rev: 0.45, mml: `v11 g1 | r1 | r1 | r1 | L [v12 g1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |]4` },
    ],
  };
  // 後半：底で何かが寝返りを打つ → 短 3 度上で主題 → 子守唄（笛の主題）を金管が叫ぶ
  const D = 'Dm Db Dm Db Gm Gb A7 A7';
  const E = 'Fm Gb Fm B Fm Gb Db C7';
  more('azathoth', {
    chords: `${D} ${E} ${chk}`,
    ch: {
      lead: `
        @trb v14
        o4 d2 f2 | a-2. f4 | d2 f2 | a-2 >d-2 | <g2 b-2 | >d-2 <b-4 g-4 | a4 >c+4 e4 g4 | f4 e4 c+2 |
        @strings v13 k3 $MA k0
        @tpt v13 $T`,
      lead2: `
        @fl v11
        r1 | r1 | o6 d4 e-4 d4 <b-4 | >d-2 r2 | r1 | r1 | o6 a4 g4 e4 c+4 | e2 r2 |
        @tpt v12 k-9 $MA k0
        @fl v13 k12 $T k0`,
      ost: `
        @strst v9 ${arp(D, { lo: 45, pat: [0, 'r', 1, 'r', 0, 'r', 2, 'r'], len: 8 })}
        v11 ${arp(E, { lo: 53, pat: chaos })}
        v12 ${arp(C, { lo: 50, pat: chaos })}`,
      pad: `
        @cha v9 ${blocks(D, { lo: 48 })}
        ${blocks(E, { lo: 53 })}
        v11 ${blocks(C, { lo: 55 })}`,
      bass: `
        @cbass v13 ${bass(D, 'R4. R8 r4 O8 R8', { lo: 38, hi: 52 })}
        @trb v13 ${bass(E, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 38, hi: 52 })}
        ${bass(C, 'R8 R8 O8 R8 R8 O8 F8 O8', { lo: 38, hi: 52 })}`,
      timp: `
        v12 ${bass(D, 'R4 R8 R8 r2', { lo: 40, hi: 52 })}
        ${bass(E, 'R4 r4 R4 R4', { lo: 40, hi: 52 })}
        v13 ${bass(C, 'R8 R8 R4 R8 R8 R4', { lo: 40, hi: 52 })}`,
      dr: `
        v12 C4 r2. | [v11 J4 j8 j8 r2 |]6 v12 s16 s16 s16 s16 s16 s16 s16 s16 t16 t16 m16 m16 f16 f16 f16 f16 |
        v12 C8 h8 S8 h8 J8 j8 S8 h8 | [v12 J8 h8 S8 h8 j8 j8 S8 h8 |]6 v12 j8 h8 S8 h8 s16 s16 s16 s16 S8 S8 |
        v12 C8 j8 S8 j8 J8 j8 S8 j8 | [v12 J8 j8 S8 j8 J8 j8 S8 o8 |]6 v12 s16 s16 s16 s16 s16 s16 s16 s16 C4 S8 S8 |`,
      gong: `[v12 g1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |]3`,
    },
  });
});

// 第2章の中ボス：低い弦の刻みと金管。Em に、ナポリの F（♭II）
song('boss2', () => {
  const intro = 'Em Em';
  const A = 'Em Em C B7 Em Em F B7';
  const B = 'Am Em F C Am Em F B7';
  const C = 'Em F Em F Em F G B7';
  const ost = [0, 1, 0, 2, 0, 1, 0, 3, 0, 1, 0, 2, 0, 1, 0, 3];
  const lowBow = `${bass(intro, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 33, hi: 50 })} L
        ${bass(A, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 33, hi: 50 })}
        ${bass(A, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 33, hi: 50 })}
        ${bass(B, 'R4 O4 R4 O4', { lo: 33, hi: 50 })}
        ${bass(C, 'R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16', { lo: 33, hi: 50 })}`;
  SONGS.boss2 = {
    gain: 1.12,
    bpm: 148,
    melody: 'lead',
    chords: `${intro} ${A} ${A} ${B} ${C}`,
    reverb: { size: 0.7, damp: 0.4 },
    pat: {
      MA: 'o5 e4 g8 a8 b4. a8 | g4 f+8 e8^2 | e4 g8 a8 b4. >c8 | <b2. r4 | e4 g8 a8 b4. >d8 | e2 d8 <b8 g4 | a2. g8 f8 | f+4 e8 d+8^2 |',
      RE: '[e16 f16 e16 g16 e16 f16 e16 b16]2 |',
      RF: '[f16 g16 f16 a16 f16 g16 f16 >c16 <]2 |',
      RG: '[g16 a16 g16 b16 g16 a16 g16 >d16 <]2 |',
      RB: '[b16 >c16 <b16 >d+16 <b16 >c16 <b16 f+16]2 |',
    },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.15, rev: 0.3, mml: `
        r1 | r1 | L
        @tpt v13 $MA
        @strings v13 $MA
        @strings v13 o5 a2 >c4. <b8 | b4 a8 g8^2 | a2 >c4. d8 | e2. r4 | e4. d8 c8 <b8 a4 | g4. a8 b2 | >c2 <a4 f4 | f+2 d+2 |
        @trb v13 o3 e1 | f1 | e1 | f1 | e2 g2 | f2 a2 | g2 b2 | b1 |` },
      { id: 'lead2', type: 'inst', pan: 0.25, rev: 0.3, mml: `
        r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @horn v12 k-12 $MA k0
        @cha v9 ${pads(B, { lo: 62 })}
        @horn v11 o4 e1 | f1 | g1 | a1 | b1 | a1 | b1 | b1 |` },
      { id: 'ost', type: 'inst', pan: 0.35, rev: 0.2, poly: 8, mml: `
        @strst v11 ${arp(intro, { lo: 40, pat: ost })} L
        ${arp(A, { lo: 40, pat: ost })}
        ${arp(A, { lo: 40, pat: ost })}
        @harp v10 ${arp(B, { lo: 52, pat: RISE })}
        @strst v12 o4 $RE $RF $RE $RF $RE $RF $RG $RB` },
      { id: 'pad', type: 'inst', pan: -0.3, rev: 0.4, poly: 6, mml: `
        @brs v9 ${blocks(intro, { lo: 52, rh: ['4', 'r4', 'r4', '4'] })} L
        ${blocks(A, { lo: 52, rh: ['4', 'r4', 'r4', '4'] })}
        @strings v7 ${blocks(A, { lo: 55 })}
        ${blocks(B, { lo: 55 })}
        @brs v10 ${blocks(C, { lo: 52, rh: ['8', 'r8', 'r4', '8', 'r8', 'r4'] })}` },
      // 低い弦を弓で刻む（コントラバスと、1 オクターブ上のチェロ）
      { id: 'bass', type: 'inst', pan: -0.1, rev: 0.1, mml: `@lostr v13 ${lowBow}` },
      { id: 'vc', type: 'inst', pan: 0.15, rev: 0.12, mml: `@lostr v9 k12 ${lowBow}` },
      { id: 'timp', type: 'inst', pan: 0.1, rev: 0.3, mml: `
        @timp v12 ${bass(intro, 'R8 R8 R4 R8 R8 R4', { lo: 40, hi: 52 })} L
        ${bass(A, 'R4 r2.', { lo: 40, hi: 52 })}
        ${bass(A, 'R4 r4 R4 r4', { lo: 40, hi: 52 })}
        ${bass(B, 'R4 r2.', { lo: 40, hi: 52 })}
        v13 ${bass(C, 'R8 R8 R4 R8 R8 R4', { lo: 40, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.2, mml: `
        [v12 J8 j8 S8 j8 j16 j16 j8 S8 j8 |]2 L
        [v12 C8 h8 S8 h8 j8 j8 S8 h8 | [v12 J8 h8 S8 h8 j8 j8 S8 h8 |]6 v12 j8 h8 S8 h8 s16 s16 s16 s16 S8 S8 |]2
        v12 C4 h8 h8 S4 h8 j8 | [v12 J4 h8 h8 S4 h8 j8 |]6 v12 j8 j8 S8 j8 s16 s16 s16 s16 S8 S8 |
        [v12 j16 j16 h8 S8 h8 j16 j16 h8 S8 h8 |]7 v12 s16 s16 s16 s16 s16 s16 s16 s16 S8 S8 C4 |` },
    ],
  };
  // 後半：低い金管が這い上がる → 短 3 度上（ト短調）で主題
  const D = 'Am Am F F C C B7 B7';
  const E = 'Gm Gm Eb D7 Gm Gm Ab D7';
  const low2 = `
        ${bass(D, 'R4 R4 R4 R8 L8', { lo: 33, hi: 50 })}
        ${bass(E, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 33, hi: 50 })}`;
  more('boss2', {
    intro: 2,
    chords: `${D} ${E}`,
    ch: {
      lead: `
        @trb v14
        o4 a4. b8 >c4 e4 | d4 c8 <b8 a2 | a4. b8 >c4 f4 | e4 d8 c8 <a2 | g4. a8 >c4 e4 | g4. f+8 e4 c4 | d+4 f+4 b4. a8 | f+2 d+4 r4 |
        @tpt v14 k3 $MA k0`,
      lead2: `
        @strings v11 o5 c1 | e1 | c1 | a1 | e1 | c1 | d+1 | b2 a2 |
        @horn v12 k-9 $MA k0`,
      ost: `
        @strst v10 ${arp(D, { lo: 45, pat: [0, 1, 2, 1, 3, 2, 1, 2], len: 8 })}
        v12 ${arp(E, { lo: 43, pat: ost })}`,
      pad: `
        @brs v8 ${blocks(D, { lo: 52, rh: ['r2', '8', '8', 'r4'] })}
        @strings v9 ${blocks(E, { lo: 55 })}`,
      bass: low2,
      vc: low2,
      timp: `
        v12 ${bass(D, 'R4 r4 r4 R8 R8', { lo: 40, hi: 52 })}
        v13 ${bass(E, 'R4 r4 R4 R4', { lo: 40, hi: 52 })}`,
      dr: `
        v11 C4 r2 j8 j8 | [v11 J4 h8 h8 h8 h8 j8 j8 |]5 v11 J4 h8 h8 S4 j8 j8 | v12 s16 s16 s16 s16 S8 S8 s16 s16 s16 s16 S8 S8 |
        v12 C8 h8 S8 h8 j16 j16 h8 S8 h8 | [v12 J8 h8 S8 h8 j16 j16 h8 S8 h8 |]6 v12 j8 h8 S8 h8 s16 s16 s16 s16 S8 S8 |`,
    },
  });
});

// 旧支配者との戦い（第2章の最終ボス）：オルガンと合唱の詠唱。終わりはハンガリー短音階（増 4 度の F#）の主題
song('final2', () => {
  const intro = 'Cm Ab F#dim7 G7';
  const A = 'Cm Cm Ab G Cm Cm Db G7';
  const A2 = 'Fm Cm Ab G Fm Cm Db G7';
  const B = 'Eb Bb Cm Ab Eb Bb Ab G7sus4,G7';
  const C = 'Cm F#dim7 Cm F#dim7 Ab G Db G7';
  SONGS.final2 = {
    gain: 0.76,
    bpm: 158,
    melody: 'lead',
    chords: `${intro} ${A} ${A2} ${B} ${C}`,
    reverb: { size: 0.9, damp: 0.35 },
    pat: {
      MA: 'o5 g2. a-8 g8 | f4 e-4 d4 e-4 | c2 e-2 | d1 | g2 a-8 g8 a-8 b-8 | >c2. d4 | d-2. c4 | <b1 |',
      MC: 'o5 c4. d8 e-4. f+8 | a4 f+8 e-8^2 | c4. d8 e-4. f+8 | a4 >c8 e-8^2 | c4. <b-8 a-2 | g4 f+8 g8 b2 | a-2. g8 f8 | g4 a-4 b2 |',
      MB: 'o5 e-4. f8 g2 | f4 d8 f8 b-2 | g2 >c4. <b-8 | a-2. r4 | g4. a-8 b-2 | >d4 c8 <b-8 f2 | a-8 b-8 >c8 e-8^2 | d2 <b2 |',
    },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.15, rev: 0.4, mml: `
        r1 | r1 | r1 | r1 | L
        @cha v14 $MA
        @strings v13 o5 a-4. g8 f8 g8 a-8 b-8 | >c2 <g2 | e-4. f8 g8 a-8 b-8 >c8 | d2. r4 | f4. e-8 d-8 c8 <b-8 a-8 | g2 >c2 | d-4. c8 <b-8 a-8 f4 | g4 a-8 g8 f4 d4 |
        @tpt v13 $MB
        @tpt v14 $MC` },
      { id: 'lead2', type: 'inst', pan: 0.25, rev: 0.4, mml: `
        r1 | r1 | r1 | r1 | L
        @horn v12 k-12 $MA k0
        @cha v9 ${pads(A2, { lo: 62 })}
        @strings v11 k12 $MB k0
        @cha v12 $MC` },
      { id: 'organ', type: 'inst', pan: 0, rev: 0.5, poly: 8, mml: `
        @organ v10 ${blocks(intro, { lo: 52, n: 4 })} L
        ${blocks(A, { lo: 52, n: 4 })}
        v8 ${blocks(A2, { lo: 52, n: 4 })}
        @brs v9 ${blocks(B, { lo: 55, rh: ['4.', '8', 'r4', '4'], rh2: ['4', '4'] })}
        @organ v11 ${blocks(C, { lo: 52, n: 4 })}` },
      { id: 'ost', type: 'inst', pan: 0.35, rev: 0.2, poly: 8, mml: `
        r1 | r1 | r1 | r1 | L
        @strst v10 ${arp(A, { lo: 48, pat: RISE })}
        ${arp(A2, { lo: 48, pat: RISE })}
        @harp v10 ${arp(B, { lo: 55, pat: RISE })}
        @strst v11 ${arp(C, { lo: 48, pat: RISE })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.1, mml: `
        @trb v12 ${bass(intro, 'R1', { lo: 31, hi: 48 })} L
        @cbass v13 ${bass(A, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 31, hi: 48 })}
        ${bass(A2, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 31, hi: 48 })}
        ${bass(B, 'R4 O4 R4 O4', { lo: 31, hi: 48 })}
        @trb v13 ${bass(C, 'R8 R8 R8 R8 R8 R8 R8 L8', { lo: 31, hi: 48 })}` },
      { id: 'timp', type: 'inst', pan: 0.1, rev: 0.35, mml: `
        @timp v12 ${bass(intro, 'R4 R8 R8 R4 R4', { lo: 40, hi: 52 })} L
        ${bass(A, 'R4 r4 R4 r4', { lo: 40, hi: 52 })}
        ${bass(A2, 'R4 r4 R4 r4', { lo: 40, hi: 52 })}
        ${bass(B, 'R4 r2.', { lo: 40, hi: 52 })}
        v13 ${bass(C, 'R8 R8 R4 R8 R8 R4', { lo: 40, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.25, mml: `
        [v12 J4 r4 J4 r4 |]3 v12 s16 s16 s16 s16 s16 s16 s16 s16 t8 m8 f8 f8 | L
        [v12 C8 h8 S8 h8 j8 j8 S8 h8 | [v12 J8 h8 S8 h8 j8 j8 S8 h8 |]6 v12 j8 h8 S8 h8 s16 s16 s16 s16 S8 S8 |]2
        v12 C8 h8 S8 h8 j16 j16 h8 S8 o8 | [v12 J8 h8 S8 h8 j16 j16 h8 S8 o8 |]6 v12 j8 j8 S8 S8 s16 s16 s16 s16 S8 S8 |
        v12 C8 h8 S8 h8 j8 j8 S8 o8 | [v12 J8 h8 S8 h8 j8 j8 S8 o8 |]6 v12 j8 h8 S8 S8 s16 s16 s16 s16 t8 f8 |` },
      { id: 'gong', type: 'perc', pan: 0, rev: 0.5, mml: `v11 g1 | r1 | r1 | r1 | L [v12 g1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |]4` },
    ],
  };
  // 後半：弦の問いにホルンが追いかけて答える → 短 3 度上（変ホ短調）で合唱の主題
  const D = 'Fm G Cm Ab Fm G Ab G';
  const E = 'Ebm Ebm B Bb Ebm Ebm E Bb7';
  more('final2', {
    chords: `${D} ${E}`,
    ch: {
      lead: `
        @strings v14
        o5 c4. d-8 c4 <a-4 | b4. >c8 d2 | e-4. f8 e-4 c4 | <a-2 >c4 r4 | f4. g8 a-4 f4 | g4. f8 d4 <b4 | >c4. d8 e-4 a-4 | g2 d4 r4 |
        @tpt v14 k3 $MA k0`,
      lead2: `
        @horn v13
        r1 | r1 | o4 g4. a-8 g4 e-4 | c4. e-8 a-2 | c4 f4 a-4 >c4 | <b4. >c8 d2 | c2 e-4 c4 | <b2 g4 r4 |
        @cha v13 k-9 $MA k0`,
      organ: `
        v7 ${blocks(D, { lo: 48, n: 4 })}
        v11 ${blocks(E, { lo: 54, n: 4 })}`,
      ost: `
        @harp v10 ${arp(D, { lo: 48, pat: [0, 1, 2, 3, 4, 3, 2, 1], len: 8 })}
        @strst v11 ${arp(E, { lo: 51, pat: RISE })}`,
      bass: `
        @cbass v12 ${bass(D, 'R4. R8 O4 F4', { lo: 31, hi: 48 })}
        v13 ${bass(E, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 31, hi: 48 })}`,
      timp: `
        v11 ${bass(D, 'R4 r2.', { lo: 40, hi: 52 })}
        v13 ${bass(E, 'R4 r4 R8 R8 R4', { lo: 40, hi: 52 })}`,
      dr: `
        v11 C4 r2. | [v10 j4 h8 h8 v9 s4 v10 h8 j8 |]6 v12 s16 s16 s16 s16 s16 s16 s16 s16 t8 m8 f8 f8 |
        v12 C8 h8 S8 h8 j16 j16 h8 S8 o8 | [v12 J8 h8 S8 h8 j16 j16 h8 S8 o8 |]6 v12 j8 h8 S8 S8 s16 s16 s16 s16 t8 f8 |`,
      gong: `v12 g1 | [r1 |]7 v13 g1 | [r1 |]7`,
    },
  });
});

// 第3章の銅鑼（4 小節ごと。n は小節の数）
const gongs = (n, every = 4) => `[v13 g1 | ${'r1 | '.repeat(every - 1)}]${n / every}`;

// 窮奇：北の果ての北風。竹笛（笛子）・古筝・二胡・琵琶と、大太鼓・木魚・銅鑼
song('yushu', () => {
  const intro = 'Dm Dm C C';
  const A = 'Dm C Dm Am Dm C Bb A';
  const A2 = 'Dm C Dm Am F C Gm A';
  const B = 'F C Dm Am Bb F Gm A';
  const C = 'Dm C Dm C Bb C Dm A';
  const trem = [3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 1, 1, 1, 1, 1, 1, 1, 1];
  SONGS.yushu = {
    bpm: 132,
    melody: ['dizi', 'erhu'],
    chords: `${intro} ${A} ${A2} ${B} ${C}`,
    reverb: { size: 0.8, damp: 0.4 },
    ch: [
      { id: 'dizi', type: 'inst', pan: -0.2, rev: 0.3, mml: `
        r1 | r1 | r1 | r1 | L
        @dizi v13
        o5 a4. g8 a8 >c8 <a4 | g4 e8 g8^2 | d4. f8 g8 a8 f8 d8 | e2. r4 | a4. >c8 d8 f8 d4 | e4 d8 c8^2 | <b-2 a8 g8 f8 g8 | a2. r4 |
        a4. g8 a8 >c8 <a4 | g4 e8 g8^2 | a4 >c8 d8^8 c8 <a4 | >c4 <a8 g8 e2 | f4. g8 a8 >c8 <a4 | g4 e8 c8^2 | d4. f8 g8 b-8 a8 g8 | a2. r4 |
        r1 | r1 | r1 | r2 o6 c4 <a4 | r1 | r1 | r1 | r2 a4 >c+4 |
        o5 d16 f16 g16 a16 >c16 d16 c16 <a16 >d2 | e4 d8 c8^2 |
        <a16 >c16 d16 f16 g16 f16 d16 c16 <a2 | g4 e8 g8^2 |
        f4. g8 f8 d8 c8 d8 | e2 g4. a8 | a4 >c8 d8^8 f8 e8 d8 | c+2. r4 |` },
      { id: 'erhu', type: 'inst', pan: 0.25, rev: 0.3, mml: `
        r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @erhu v11 o4 a2 f2 | g2 e2 | f2 a2 | e1 | f2 a2 | g1 | g2 b-2 | a1 |
        v13 o5 a2. g8 f8 | g2 e4. d8 | d4 f8 g8 a2 | e2 r2 | f2. d8 f8 | a2 >c4. <a8 | g4 b-8 a8^4 g4 | e2 r2 |
        v11 o4 a1 | g1 | a1 | g1 | f1 | e1 | f1 | e1 |` },
      { id: 'zheng', type: 'inst', pan: 0.35, rev: 0.25, poly: 10, mml: `
        @zheng v10 ${arp(intro, { lo: 62, pat: WAVE })} L
        v9 ${arp(A, { lo: 57, pat: WAVE })}
        ${arp(A2, { lo: 57, pat: WAVE })}
        ${arp(B, { lo: 57, pat: [0, 2, 1, 3, 2, 4, 3, 1], len: 8 })}
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |` },
      { id: 'pipa', type: 'inst', pan: -0.35, rev: 0.2, poly: 6, mml: `
        r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @pipa v9 ${arp(B, { lo: 55, pat: ['r', 0, 'r', 1, 'r', 2, 'r', 1], len: 8 })}
        v10 ${arp(C, { lo: 62, pat: trem, len: 32 })}` },
      { id: 'str', type: 'inst', pan: 0, rev: 0.45, poly: 6, mml: `
        r1 | r1 | @strings v7 ${blocks('C C', { lo: 55 })} L
        ${blocks(A, { lo: 55 })}
        v8 ${blocks(A2, { lo: 55 })}
        v9 ${blocks(B, { lo: 55 })}
        v10 ${blocks(C, { lo: 57 })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.1, mml: `
        @cbass v12 ${bass(intro, 'R2 R2', { lo: 38, hi: 52 })} L
        ${bass(A, 'R4 O8 R8 F4 O8 R8', { lo: 38, hi: 52 })}
        ${bass(A2, 'R4 O8 R8 F4 O8 R8', { lo: 38, hi: 52 })}
        ${bass(B, 'R4 O8 R8 F4 O8 R8', { lo: 38, hi: 52 })}
        ${bass(C, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 38, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.2, mml: `
        v6 [z8 z8 z8 z8 z8 z8 z8 z8 |]3 v11 s16 s16 s16 s16 j8 j8 J4 C4 | L
        [[v12 J8 v7 b8 v10 s8 v7 b8 v12 j8 j8 v10 s8 v7 b8 |]7 v12 j8 b8 s8 s8 s16 s16 s16 s16 J8 C8 |]2
        [v12 J4 v8 b8 b8 v11 S4 v8 b8 j8 |]7 v12 j8 j8 S8 S8 s16 s16 s16 s16 J8 C8 |
        [v12 J8 j8 S8 j8 J8 j8 S8 v9 u8 |]7 v12 J8 J8 S8 S8 s16 s16 s16 s16 J8 C8 |` },
      { id: 'gong', type: 'perc', pan: 0, rev: 0.4, mml: `v12 g1 | r1 | r1 | r1 | L [v12 g1 | r1 | r1 | r1 |]8` },
    ],
  };
  // 後半：風がやんで二胡がひとり歌う → 吹き返す風（琵琶のトレモロ） → 全音上（ホ短調）の主題 → 半音落ちてニ短調の山
  const D = 'Bb C Am Dm Gm C F A';
  const E = 'Gm Dm Bb A Gm C Am B';
  const F = 'Em D Em Bm G D Am B';
  const G = 'Bb C Dm F Gm Bb A A';
  more('yushu', {
    chords: `${D} ${E} ${F} ${G}`,
    ch: {
      dizi: `
        r1 | r2 r8 o5 e8 g8 >c8 | r1 | r2 r8 o5 a8 >c8 d8 | r1 | r2 r8 o5 g8 >c8 e8 | r1 | r1 |
        @dizi v12
        o5 g16 a16 b-16 >d16 f16 d16 <b-16 a16 g2 | a4. g8 f8 g8 a4 | b-16 >c16 d16 f16 d16 c16 <b-16 a16 b-2 | a4. g8 e8 c+8 e4 |
        g8 b-8 >d4. c8 <b-8 g8 | >c8 d8 e4. d8 c8 <g8 | a8 >c8 e4. d8 c8 <a8 | b4. a8 f+4 d+4 |
        v13 k2 o5 a4. g8 a8 >c8 <a4 | g4 e8 g8^2 | a4 >c8 d8^8 c8 <a4 | >c4 <a8 g8 e2 |
        f4. g8 a8 >c8 <a4 | g4 e8 c8^2 | d4. f8 g8 b-8 a8 g8 | a2. r4 | k0
        v14 o6 d4. c8 <b-8 >c8 d4 | e4 c8 <g8^2 | >f4. e8 d4 <a4 | >c4. <a8 f2 |
        b-8 >d8 g4. f8 d4 | d4. c8 <b-4 f4 | a4. >c+8 e4 d8 c+8 | c+2 <a4 r4 |`,
      erhu: `
        @erhu v14
        o5 d4. f8 b-4 a8 g8 | g4. e8 c2 | e4. g8 a4 >c4 | <a2 f4 r4 |
        g4. b-8 a8 g8 d4 | e4 g4 >c4 <b-8 g8 | a2. g8 f8 | e2 c+4 r4 |
        v11 o4 b-2 g2 | f2 a2 | >d2 <b-2 | >c+2 <a2 | >d2 <b-2 | >e2 c2 | e2 c2 | d+2 f+2 |
        v11 o5 e2 b4 g4 | f+4. e8 d2 | e4 g8 a8 b2 | f+2 d2 | g4. a8 b4 g4 | f+2 a4 f+4 | a2 >c4 <a4 | b2 f+4 r4 |
        v12 o5 b-2 f4 b-4 | >c2 <g4 e4 | a2 f4 d4 | a2 >c4 <a4 | g2 b-4 >d4 | <b-2 f4 d4 | e2 a4 g4 | e2 c+4 r4 |`,
      zheng: `
        v9 ${arp(D, { lo: 57, pat: [0, 2, 'r', 3, 1, 'r', 2, 'r'], len: 8 })}
        ${arp(E, { lo: 57, pat: [0, 1, 2, 3, 2, 1, 2, 3], len: 8 })}
        ${arp(F, { lo: 59, pat: WAVE })}
        v10 ${arp(G, { lo: 57, pat: RISE })}`,
      pipa: `
        [r1 |]8
        v9 ${arp(E, { lo: 62, pat: trem, len: 32 })}
        ${arp(F, { lo: 55, pat: ['r', 0, 'r', 1, 'r', 2, 'r', 1], len: 8 })}
        v10 ${arp(G, { lo: 62, pat: trem, len: 32 })}`,
      str: `
        v7 ${blocks(D, { lo: 52 })}
        v9 ${blocks(E, { lo: 53 })}
        v8 ${blocks(F, { lo: 55 })}
        v10 ${blocks(G, { lo: 57 })}`,
      bass: `
        v10 ${bass(D, 'R2. F4', { lo: 38, hi: 52 })}
        v12 ${bass(E, 'R4 R8 R8 R4 F8 L8', { lo: 38, hi: 52 })}
        ${bass(F, 'R4 O8 R8 F4 O8 R8', { lo: 38, hi: 52 })}
        ${bass(G, 'R8 O8 R8 O8 F8 O8 R8 L8', { lo: 38, hi: 52 })}`,
      dr: `
        v8 j2 v5 b8 b8 r4 | [v8 j4 r4 v5 b8 b8 r4 |]6 v8 j4 v7 t8 t8 m8 m8 f8 f8 |
        [v11 j4 v7 b8 b8 v11 j8 j8 v7 b8 b8 |]3 v11 j8 j8 j8 j8 v9 s8 s8 s8 s8 |
        [v12 J8 v7 b8 v10 s8 v7 b8 v12 j8 j8 v10 s8 v7 b8 |]3 v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 S8 S8 J8 C8 |
        [v12 J8 v7 b8 v10 s8 v7 b8 v12 j8 j8 v10 s8 v7 b8 |]3 v12 J8 v7 b8 v10 s8 s8 v12 j8 j8 S8 v9 u8 | [v12 J8 v7 b8 v10 s8 v7 b8 v12 j8 j8 v10 s8 v7 b8 |]3 v12 j8 b8 s8 s8 s16 s16 s16 s16 J8 C8 |
        [v12 J8 j8 S8 j8 J8 j8 S8 v9 u8 |]3 v12 J8 j8 S8 S8 J8 j8 S8 v9 u8 | [v12 J8 j8 S8 j8 J8 j8 S8 v9 u8 |]3 v12 J8 J8 S8 S8 s16 s16 s16 s16 J8 C8 |`,
      gong: `v9 g1 | [r1 |]7 [v12 g1 | r1 | r1 | r1 |]6`,
    },
  });
});

// 檮杌：天にあふれる洪水。重い太鼓。旋律は古筝 → 二胡 → 簫（低い縦笛）→ 二胡と簫の二重奏
song('uzan', () => {
  const intro = 'Em Em C D';
  const A = 'Em Em C D Em G Am B';
  const A2 = 'Em Em C D C D Em Em';
  const B = 'Am Em Am Em C D B7sus4 B7';
  const C = 'Em Em D D C C B7 B7';
  const tpl = 'R4. R8 r8 R8 O4';
  SONGS.uzan = {
    bpm: 118,
    melody: ['lead', 'lead2'],
    chords: `${intro} ${A} ${A2} ${B} ${C}`,
    reverb: { size: 0.8, damp: 0.4 },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.2, rev: 0.3, mml: `
        r1 | r1 | r1 | r1 | L
        @zheng v14
        o5 e8 g8 a8 b8^4 a8 g8 | e2 r8 d8 e8 g8 | a4. g8 e8 g8 a8 >c8 | <b4 a8 f+8^2 | e8 g8 a8 b8^4 >d8 e8 | d4. <b8 a8 g8 e8 d8 | e8 g8 a8 >c8^4 <b8 a8 | b2. r4 |
        @erhu v13
        o5 b2 a8 g8 e8 g8 | a4. b8 g2 | g4 e8 g8 >c2 | <b8 a8 f+2. | g2 >c4. d8 | e4 d8 <a8^2 | b4. a8 g8 a8 g8 d8 | e2. r4 |
        @xiao v13
        o4 a4. b8 >c2 | <b4 g8 a8 b2 | >c4. d8 e2 | d4 <b8 a8 g2 | g2. a8 b8 | >c4. <a8 f+2 | e2. f+8 e8 | d+2. r4 |
        @erhu v13
        o5 b1 | a2 g2 | f+1 | a2 f+2 | g1 | e2 c2 | d+1 | f+2 b2 |` },
      { id: 'lead2', type: 'inst', pan: 0.25, rev: 0.35, mml: `
        r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @xiao v11 o4 g1 | f+2 e2 | a1 | f+2 a2 | e1 | g2 e2 | f+1 | d+2 f+2 |` },
      { id: 'acc', type: 'inst', pan: 0.35, rev: 0.25, poly: 10, mml: `
        @zheng v10 ${arp(intro, { lo: 52, pat: WAVE })} L
        @pipa v9 ${arp(A, { lo: 52, pat: [0, 1, 2, 3, 2, 1, 2, 3], len: 8 })}
        @zheng v9 ${arp(A2, { lo: 52, pat: WAVE })}
        ${arp(B, { lo: 52, pat: [0, 1, 2, 3, 2, 1, 2, 3], len: 8 })}
        v10 ${arp(C, { lo: 57, pat: RISE })}` },
      { id: 'pad', type: 'inst', pan: -0.3, rev: 0.5, poly: 6, mml: `
        @strings v7 ${blocks(intro, { lo: 47 })} L
        v5 ${blocks(A, { lo: 52 })}
        v7 ${blocks(A2, { lo: 52 })}
        v8 ${blocks(B, { lo: 52 })}
        v9 ${blocks(C, { lo: 52 })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.15, mml: `
        @cbass v13 ${bass(intro, tpl, { lo: 35, hi: 50 })} L
        ${bass(A, tpl, { lo: 35, hi: 50 })}
        ${bass(A2, tpl, { lo: 35, hi: 50 })}
        @cello v11 ${bass(B, 'R2 F2', { lo: 35, hi: 50 })}
        @cbass v13 ${bass(C, tpl, { lo: 35, hi: 50 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.25, mml: `
        [v12 J4 r4 v9 t4 m4 |]3 v12 J8 J8 S8 S8 t8 m8 f8 f8 | L
        [[v12 J4 r8 j8 r8 j8 S4 |]7 v12 J8 j8 S8 S8 s16 s16 s16 s16 t8 f8 |]2
        [v12 J8 j8 j8 r8 S4 j8 j8 |]7 v12 J8 j8 S8 S8 s16 s16 s16 s16 S8 S8 |
        [v12 J8 J8 S8 j8 J8 j8 S8 S8 |]7 v12 J8 J8 S8 S8 J8 S8 S8 S8 |` },
      { id: 'gong', type: 'perc', pan: 0, rev: 0.45, mml: `r1 | r1 | r1 | r1 | L ${gongs(32)}` },
    ],
  };
  // 後半：雨上がりの谷（ト長調寄り。簫と古筝の掛け合い） → 半音上へ軋む行軍 → 二胡と古筝の主題で山
  const D = 'G D Em Bm C G Am B';
  const E = 'Em Em F F Em G F B';
  const F = 'Em Em C D C D B7sus4 B7';
  more('uzan', {
    chords: `${D} ${E} ${F}`,
    ch: {
      lead: `
        @xiao v14
        o5 d4. e8 g4 b4 | a2 f+4 d4 | e4. g8 b2 | f+2 d4 r4 |
        e4. g8 >c4 <b8 a8 | b2 g4 d4 | e4. g8 a4 >c4 | <b2 f+4 r4 |
        @erhu v13
        o4 e8 g8 a8 b8^4 a8 g8 | e2. r4 | f8 a8 >c8 d8^4 c8 <a8 | f2. r4 |
        o5 e8 g8 a8 b8^4 >d8 e8 | d4. <b8 g4 b4 | >c4. <a8 f4 a4 | b4. a8 f+4 d+4 |
        @erhu v14
        o5 b2 a8 g8 e8 g8 | a4. b8 g2 | g4 e8 g8 >c2 | <b8 a8 f+4 a4 >d4 |
        e4. d8 c4 <g4 | a4. >c8 d4 f+4 | e4. d8 <b4 a4 | b4. a8 f+4 d+4 |`,
      lead2: `
        @zheng v11
        r1 | r2 r8 o5 d8 f+8 a8 | r1 | r2 r8 o5 f+8 b8 >d8 | r1 | r2 r8 o5 d8 g8 b8 | r1 | r4 o5 d+8 f+8 b8 >d+8 f+4 |
        @xiao v9 o4 [r1 |]4 g1 | b1 | a1 | f+1 |
        @zheng v13
        o5 e8 g8 a8 b8^4 a8 g8 | e2 r8 d8 e8 g8 | e4. g8 e4 g4 | f+4 a8 f+8^2 |
        e2 g4 e4 | f+2 a4 f+4 | a4 b4 f+4 e4 | d+2 f+4 r4 |`,
      acc: `
        @zheng v8 ${arp(D, { lo: 50, pat: [0, 'r', 1, 2, 'r', 3, 2, 1], len: 8 })}
        @pipa v10 ${arp(E, { lo: 52, pat: [0, 0, 'r', 0, 1, 'r', 0, 2], len: 8 })}
        @zheng v10 ${arp(F, { lo: 57, pat: WAVE })}`,
      pad: `
        v7 ${blocks(D, { lo: 50 })}
        @strst v10 ${blocks(E, { lo: 52, rh: ['8', '8', 'r8', '8', '8', 'r8', '8', '8'] })}
        @strings v9 ${blocks(F, { lo: 55 })}`,
      bass: `
        @cello v10 ${bass(D, 'R2 F4 O4', { lo: 35, hi: 50 })}
        @cbass v13 ${bass(E, 'R8 R8 r8 R8 R8 r8 R8 L8', { lo: 35, hi: 50 })}
        ${bass(F, tpl, { lo: 35, hi: 50 })}`,
      dr: `
        [v8 j4 r2 v5 b8 b8 |]7 v8 j4 v7 t8 t8 m8 m8 f8 f8 |
        [v12 J8 j8 r8 v9 s8 v12 j8 r8 S4 |]7 v12 J8 j8 S8 S8 s16 s16 s16 s16 t8 f8 |
        [v12 J8 J8 S8 j8 J8 j8 S8 S8 |]3 v12 J8 J8 S8 S8 s16 s16 s16 s16 S8 S8 | [v12 J8 J8 S8 j8 J8 j8 S8 S8 |]3 v12 J8 J8 S8 S8 J8 t8 m8 f8 |`,
      gong: `v9 g1 | [r1 |]7 ${gongs(16)}`,
    },
  });
});

// 饕餮：青銅の祭器を打つ。旋律は編鐘（青銅の鐘）→ 簫 → 二胡 → 編鐘と簫。揚琴と古筝が分散和音
song('sanki', () => {
  const intro = 'Am Am F G';
  const A = 'Am Am F G Am Em F E';
  const A2 = 'Am Am F G C G F E';
  const B = 'F G Em Am Dm G C E7';
  const C = 'Am F Am F Dm E Am E';
  // 後半：古筝だけの静かな間奏 → 笛子と二胡が掛け合って行列が近づく → 二胡と編鐘と合唱の全員の主題 → いちばん高い山
  const D = 'Am F Dm E';
  const E = 'F G Bb E';
  const A3 = 'Am Am F G Am Em F E';
  const B2 = 'Dm F E7sus4 E';
  const tpl = 'R4 r8 R8 F4 O4';
  SONGS.sanki = {
    gain: 1.12,
    bpm: 108,
    melody: ['lead', 'lead2'],
    chords: `${intro} ${A} ${A2} ${B} ${C} ${D} ${E} ${A3} ${B2}`,
    reverb: { size: 0.85, damp: 0.35 },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.2, rev: 0.4, mml: `
        r1 | r1 | r1 | r1 | L
        @bianzhong v14
        o5 e4. d8 c8 d8 e4 | a2. g8 e8 | f4. e8 c8 d8 f4 | g2. r4 | a4. g8 e8 g8 a4 | b4. a8 g2 | a4 >c4 <a8 g8 f4 | e2. r4 |
        @xiao v13
        o5 c4 d8 e8^2 | a4. g8 e2 | c4 d8 f8^2 | g4. a8 b2 | >c2 <b8 a8 g4 | a4 g8 e8^4 d4 | c4. d8 c8 <a8 f4 | g+2. r4 |
        @erhu v13
        o5 a2. g8 f8 | g4. a8 b2 | >e4 d8 <b8^2 | a2. r4 | f2. e8 d8 | d4. e8 g2 | >c4 <b8 g8^2 | g+2. r4 |
        @bianzhong v14
        o5 a2. g8 e8 | f2. e8 c8 | e2 d4 c4 | <a1 | >d4 f4 a2 | g+4. a8 b2 | >c4. <b8 a2 | g+1 |
        @zheng v14
        o5 e2 r8 e8 d8 c8 | r8 c8 d8 e8 f4 c4 | r8 d8 f8 a8 g8 f8 d4 | e4 g+8 b8 >e2 |
        @dizi v12
        o5 a4. f8 g8 a8 >c4 | <b4. g8 a8 b8 >d4 | d4. c8 <b-4 f4 | e2 r8 e8 g+8 b8 |
        @erhu v14
        o5 e4. d8 c8 d8 e4 | a2 b8 a8 g8 e8 | f4. e8 f8 a8 >c4 | <b2. r4 |
        >c4. <b8 a8 b8 >c4 | <b4. a8 g4 e4 | a4 >c4 <a8 g8 f4 | g+2. e4 |
        o6 f4. e8 d4 <a4 | >c4. <a8 f4 a4 | b4. a8 e4 a4 | g+2. r4 |` },
      { id: 'lead2', type: 'inst', pan: 0.25, rev: 0.4, mml: `
        r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @xiao v11 o4 e1 | a1 | >c1 | c1 | d1 | <b1 | >c1 | <b1 |
        @xiao v12 r1 | r2 r8 o5 a8 g8 f8 | r1 | r1 |
        @erhu v11
        o5 f2 r8 c8 f4 | g2 r8 d8 g4 | f2 d4 <b-4 | g+2. r4 |
        @bianzhong v12
        o5 a4 e4 a4 >c4 | <a4 e4 >c4 <a4 | a4 f4 a4 >c4 | <b4 g4 b4 >d4 |
        c4 <a4 >c4 e4 | <b4 g4 e4 g4 | a4 f4 a4 >c4 | <b4 g+4 b4 >e4 |
        @dizi v11
        o5 a2 >d2 | c2 <a2 | e2 >d2 | <e4. g+8 b4 r4 |` },
      // 合唱：全員の主題から最後の山まで
      { id: 'choir', type: 'inst', pan: 0.1, rev: 0.55, poly: 6, mml: `
        [r1 |]4 L [r1 |]40
        @cha v5 ${blocks(A3, { lo: 55 })}
        v6 ${blocks(B2, { lo: 57 })}` },
      { id: 'acc', type: 'inst', pan: 0.35, rev: 0.3, poly: 10, mml: `
        @yangqin v9 ${arp(intro, { lo: 57, pat: [0, 1, 2, 3, 2, 1, 2, 3], len: 8 })} L
        ${arp(A, { lo: 57, pat: [0, 1, 2, 3, 2, 1, 2, 3], len: 8 })}
        ${arp(A2, { lo: 57, pat: [0, 1, 2, 3, 2, 1, 2, 3], len: 8 })}
        @zheng v9 ${arp(B, { lo: 57, pat: WAVE })}
        ${arp(C, { lo: 57, pat: RISE })}
        [r1 |]4
        @yangqin v9 ${arp(E, { lo: 57, pat: RISE })}
        @zheng v9 ${arp(A3, { lo: 57, pat: WAVE })}
        ${arp(B2, { lo: 57, pat: [0, 2, 1, 3, 2, 4, 3, 5, 4, 6, 5, 4, 3, 2, 1, 2] })}` },
      { id: 'pad', type: 'inst', pan: -0.3, rev: 0.5, poly: 6, mml: `
        @strings v6 ${blocks(intro, { lo: 52 })} L
        v5 ${blocks(A, { lo: 52 })}
        v6 ${blocks(A2, { lo: 52 })}
        v7 ${blocks(B, { lo: 52 })}
        v7 ${blocks(C, { lo: 52 })}
        v5 ${blocks(D, { lo: 50 })}
        @strst v8 ${blocks(E, { lo: 52, rh: ['r8', '8', '8', 'r8', 'r8', '8', '8', '8'] })}
        @strings v7 ${blocks(A3, { lo: 52 })}
        v8 ${blocks(B2, { lo: 55 })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.15, mml: `
        @cbass v12 ${bass(intro, tpl, { lo: 33, hi: 50 })} L
        ${bass(A, tpl, { lo: 33, hi: 50 })}
        ${bass(A2, tpl, { lo: 33, hi: 50 })}
        ${bass(B, tpl, { lo: 33, hi: 50 })}
        @cello v11 ${bass(C, 'R2 F4 O4', { lo: 33, hi: 50 })}
        v9 ${bass(D, 'R1', { lo: 33, hi: 50 })}
        @cbass v12 ${bass(E, 'R4 R8 R8 F4 R8 L8', { lo: 33, hi: 50 })}
        ${bass(A3, 'R4 r8 R8 O4 F8 R8', { lo: 33, hi: 50 })}
        ${bass(B2, 'R4 F8 O8 R4 F8 L8', { lo: 33, hi: 50 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.25, mml: `
        v6 [z4 z8 z8 z4 z8 z8 |]3 v11 b8 b8 b8 b8 t8 t8 f8 f8 | L
        [[v11 j4 v6 b8 b8 v9 u4 v6 b8 z8 |]7 v11 j4 v9 s8 s8 s16 s16 s16 s16 t8 f8 |]3
        [v11 j4 v6 z8 z8 v11 j4 v9 u4 |]7 v11 j4 v9 s8 s8 t8 m8 f8 f8 |
        v9 j1 | v5 r2 b8 b8 r4 | v9 j1 | v7 j4 j4 v8 j8 j8 j8 j8 |
        [v12 j4 v9 s8 v7 b8 v11 j8 j8 v9 s4 |]3 v10 s16 s16 s16 s16 v11 s8 s8 t8 m8 f8 f8 |
        v12 c4 v6 b8 b8 v10 s4 v11 j8 v6 b8 | [v12 j4 v6 b8 b8 v10 s4 v11 j8 v6 b8 |]2 v12 j4 v6 b8 b8 v10 s8 s8 t8 f8 |
        [v12 j4 v6 b8 b8 v10 s4 v11 j8 v6 b8 |]3 v12 j4 v10 s8 s8 s16 s16 s16 s16 t8 f8 |
        [v12 j4 v6 b8 j8 v10 s4 v11 j8 j8 |]3 v12 j4 v9 s8 s8 v8 t8 m8 f8 f8 |` },
      { id: 'gong', type: 'perc', pan: 0, rev: 0.45, mml: `r1 | r1 | r1 | r1 | L ${gongs(52)}` },
    ],
  };
});

// 渾沌：歌と舞の祭り。140 BPM（渾沌の輪の弾がこの拍で出る）。旋律はチャルメラ（嗩吶）→ 笛子 → 琵琶 → 笛子と嗩吶
song('chuou', () => {
  const intro = 'C C F G';
  const A = 'C Am F G C Am Dm G';
  const A2 = 'C Am F G Em Am Dm,G C';
  const B = 'F G Em Am Dm Em F G';
  const C = 'C C F G C Am F,G C';
  const tpl = 'R8 O8 F8 O8 R8 O8 F8 O8';
  SONGS.chuou = {
    gain: 1.18,
    bpm: 140,
    melody: 'lead',
    chords: `${intro} ${A} ${A2} ${B} ${C}`,
    reverb: { size: 0.7, damp: 0.4 },
    pat: {
      MC: 'o6 c8 d8 e8 g8^4 a8 g8 | e4 d8 c8^2 | <a8 >c8 d8 f8^4 d8 c8 | d4. <b8 g2 | >g4. a8 g8 e8 d8 e8 | a4 g8 e8^2 | f4 e8 d8^4 <b4 | >c2. r4 |',
    },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.2, rev: 0.25, mml: `
        r1 | r1 | r1 | r1 | L
        @suona v13
        o5 e8 g8 a8 g8^4 e4 | d8 e8 c8 <a8^2 | >c8 d8 f8 d8^4 c4 | d2 r4 g8 a8 | >c4. <a8 g8 e8 g4 | a4 >c8 d8^8 e8 d8 c8 | d2 c8 <a8 f4 | g2. r4 |
        @dizi v13
        o5 e8 g8 a8 g8^4 e4 | d8 e8 c8 <a8^2 | >c8 d8 f8 d8^4 c4 | d2 r4 g8 a8 | b4. a8 g8 e8 g4 | a4 >c8 e8^8 d8 c8 <a8 | >d4. c8 <b8 a8 g4 | >c2. r4 |
        @pipa v14 k-12
        o6 a8 a8 g8 a8^2 | b8 b8 a8 b8^2 | >e4. d8 <b8 a8 g4 | a2. r4 | f8 f8 e8 f8^2 | g8 g8 e8 g8^2 | a4 >c4 <a8 g8 f4 | g2. r4 | k0
        @dizi v13 $MC` },
      { id: 'lead2', type: 'inst', pan: 0.25, rev: 0.25, mml: `
        r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @erhu v10 ${pads(B, { lo: 62 })}
        @suona v11 k-12 $MC k0` },
      { id: 'acc', type: 'inst', pan: 0.35, rev: 0.25, poly: 10, mml: `
        @zheng v10 ${arp(intro, { lo: 60, pat: WAVE })} L
        v9 ${arp(A, { lo: 60, pat: [0, 2, 1, 3, 2, 4, 3, 5], len: 8 })}
        ${arp(A2, { lo: 60, pat: [0, 2, 1, 3, 2, 4, 3, 5], len: 8 })}
        @yangqin v9 ${arp(B, { lo: 60, pat: ['r', 0, 'r', 1, 'r', 2, 'r', 1], len: 8 })}
        @zheng v10 ${arp(C, { lo: 60, pat: RISE })}` },
      { id: 'pad', type: 'inst', pan: -0.3, rev: 0.4, poly: 6, mml: `
        r1 | r1 | @strings v6 ${blocks('F G', { lo: 55 })} L
        v5 ${blocks(A, { lo: 55 })}
        v6 ${blocks(A2, { lo: 55 })}
        v7 ${blocks(B, { lo: 55 })}
        v7 ${blocks(C, { lo: 55 })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.1, mml: `
        @cbass v12 ${bass(intro, tpl, { lo: 36, hi: 52 })} L
        ${bass(A, tpl, { lo: 36, hi: 52 })}
        ${bass(A2, tpl, { lo: 36, hi: 52 })}
        ${bass(B, tpl, { lo: 36, hi: 52 })}
        ${bass(C, tpl, { lo: 36, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.2, mml: `
        [v12 j8 v6 b8 v11 X8 v6 b8 v12 j8 j8 v11 X8 v7 u8 |]3 v11 s16 s16 s16 s16 t8 t8 m8 m8 f8 C8 | L
        [[v12 j8 v6 b8 v11 X8 v6 b8 v12 j8 j8 v11 X8 v7 u8 |]7 v12 j8 v6 b8 v11 X8 x8 s16 s16 s16 s16 t8 C8 |]4` },
      { id: 'gong', type: 'perc', pan: 0, rev: 0.45, mml: `r1 | r1 | r1 | r1 | L ${gongs(32, 8)}` },
    ],
  };
  // 後半：酔いが回った夢（二胡） → チャルメラと琵琶の一小節ずつの掛け合い → 全音上（ニ調）の大合奏 → 千鳥足で帰る。拍は 140 BPM のまま
  const D = 'Am Em F C Dm Am D7 G';
  const E = 'C Bb C Bb C Bb F G';
  const F = 'D D G A D Bm G,A D';
  const G = 'F G Em Am Dm G C G';
  more('chuou', {
    chords: `${D} ${E} ${F} ${G}`,
    ch: {
      lead: `
        @erhu v13
        o5 a4. g8 e8 g8 a4 | b4. a8 g2 | a4 >c8 d8^4 c8 <a8 | g2 e4 r4 |
        f4. a8 >d4 c8 <a8 | a4. g8 e2 | f+4. a8 >c4 <a4 | b2 g4 r4 |
        @suona v13
        o5 g8 g8 a8 g8^8 e4. | r1 | >c8 c8 d8 c8^8 <g4. | r1 |
        >e8 e8 g8 e8^8 c4. | r1 | f8 f8 g8 f8^8 c4. | d8 d8 e8 d8^8 <b8 a8 g8 |
        v14 k-10 $MC k0
        @dizi v13
        o5 a4. >c8 d8 c8 <a4 | b4. >d8 e8 d8 <b4 | g4 b8 >e8^2 | c4 <a8 e8^2 |
        f4 a8 >d8^4 c8 <a8 | b8 a8 g8 b8 >d4 f4 | e4 g8 e8^4 d8 c8 | d2 <g4 r4 |`,
      lead2: `
        @xiao v10 r1 | r2 r8 o5 e8 g8 b8 | r1 | r2 r8 o5 g8 >c8 e8 | r1 | r2 r8 o5 e8 a8 >c8 | r1 | r1 |
        @pipa v14
        r1 | o5 f8 f8 g8 f8^8 d4. | r1 | b-8 b-8 >c8 <b-8^8 f4. | r1 | >d8 d8 f8 d8^8 <b-4. | a8 a8 >c8 <a8^8 f4. | b8 b8 >d8 <b8^8 g4. |
        @dizi v10 k2 $MC k0
        @suona v10
        o5 f2 a4 f4 | g2 b4 g4 | e2 g4 e4 | e2 a4 e4 | d2 f4 d4 | d2 g4 b4 | >c2 <g4 e4 | g2 d4 r4 |`,
      acc: `
        @zheng v9 ${arp(D, { lo: 57, pat: [0, 1, 2, 3, 2, 1, 2, 3], len: 8 })}
        @yangqin v9 ${arp(E, { lo: 58, pat: ['r', 0, 1, 'r', 2, 1, 'r', 0], len: 8 })}
        @zheng v10 ${arp(F, { lo: 62, pat: RISE })}
        ${arp(G, { lo: 57, pat: WAVE })}`,
      pad: `
        v7 ${blocks(D, { lo: 53 })}
        [r1 |]6 v7 ${blocks('F G', { lo: 55 })}
        v8 ${blocks(F, { lo: 57 })}
        ${blocks(G, { lo: 55 })}`,
      bass: `
        ${bass(D, 'R4. F8 O4 F4', { lo: 36, hi: 52 })}
        ${bass(E, 'R8 R8 r8 R8 r8 O8 F8 R8', { lo: 36, hi: 52 })}
        ${bass(F, tpl, { lo: 36, hi: 52 })}
        ${bass(G, 'R8 O8 F8 O8 R8 O8 F8 L8', { lo: 36, hi: 52 })}`,
      dr: `
        [v9 j4 v7 x4 v9 j4 v7 x8 v5 b8 |]7 v9 j4 v8 x8 x8 t8 t8 m8 f8 |
        [v12 j8 j8 v11 X8 j8 v7 b8 v12 j8 v11 X8 v7 u8 |]7 v11 s16 s16 s16 s16 s16 s16 s16 s16 t8 m8 f8 C8 |
        [v12 j8 v6 b8 v11 X8 v7 u8 v12 j8 j8 v11 X8 v7 u8 |]7 v12 j8 v6 b8 v11 X8 x8 s16 s16 s16 s16 t8 C8 |
        [v12 j8 v6 b8 v11 X8 v6 b8 v12 j8 j8 v11 X8 v7 u8 |]3 v12 j8 v11 X8 X8 v12 j8 v11 X8 x8 t8 f8 | [v12 j8 v6 b8 v11 X8 v6 b8 v12 j8 j8 v11 X8 v7 u8 |]3 v12 j8 v6 b8 v11 X8 x8 s16 s16 s16 s16 t8 C8 |`,
      gong: `${gongs(32, 8)}`,
    },
  });
});

// 四凶との戦い（第3章の最終ボス）：二胡と笛子の斉奏 → 嗩吶 → 弦とホルン → 金管と合唱。古筝・琵琶・弦の刻み、大太鼓と銅鑼
song('shikyou', () => {
  const intro = 'Am Am F E';
  const A = 'Am F Dm E Am F G E';
  const A2 = 'Am F Dm E F G Am Am';
  const B = 'Dm Am G C F Dm E7sus4 E7';
  const C = 'F G Em Am F G E E7';
  const drive = 'R8 O8 R8 O8 R8 O8 R8 O8';
  const trem = [3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 1, 1, 1, 1, 1, 1, 1, 1];
  SONGS.shikyou = {
    gain: 0.88,
    bpm: 166,
    melody: 'lead',
    chords: `${intro} ${A} ${A2} ${B} ${C}`,
    reverb: { size: 0.8, damp: 0.4 },
    pat: {
      MA: 'o5 a4 e8 a8^8 b8 >c4 | <a2. r4 | d4 <a8 >d8^8 e8 f4 | e2. r4 | a4 e8 a8^8 b8 >c4 | d4. c8 <a8 g8 f4 | g4 a8 b8^4 >d4 | e2. r4 |',
      MA2: 'o5 a4 e8 a8^8 b8 >c4 | <a2. r4 | d4 <a8 >d8^8 e8 f4 | e2. r4 | >c4 <a8 >c8^8 d8 e4 | d2 <b4 g4 | a4. b8 >c8 d8 e4 | <a2. r4 |',
      MB: 'o5 f2. e8 d8 | e2 a4. g8 | g2. a8 b8 | >c2. r4 | <a4 g8 f8^2 | d4 f8 a8^4 >d4 | e2. d8 c8 | <b2 g+2 |',
      MC: 'o6 a2. g8 a8 | b2 >d4. c8 | <b4 g8 e8^2 | a2. r4 | >c2. <b8 a8 | b4 >d8 e8^4 d4 | e2. d8 <b8 | g+2. r4 |',
    },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.15, rev: 0.3, mml: `
        r1 | r1 | r1 | r1 | L
        @erhu v13 $MA
        @suona v13 $MA2
        @strings v13 $MB
        @tpt v14 k-12 $MC k0` },
      { id: 'lead2', type: 'inst', pan: 0.25, rev: 0.3, mml: `
        r1 | r1 | r1 | r1 | L
        @dizi v11 $MA
        @erhu v11 k-12 $MA2 k0
        @horn v12 k-12 $MB k0
        @cha v12 k-12 $MC k0` },
      { id: 'acc', type: 'inst', pan: 0.35, rev: 0.2, poly: 10, mml: `
        @zheng v10 ${arp(intro, { lo: 57, pat: RISE })} L
        v9 ${arp(A, { lo: 57, pat: WAVE })}
        ${arp(A2, { lo: 57, pat: WAVE })}
        @pipa v10 ${arp(B, { lo: 60, pat: trem, len: 32 })}
        @strst v11 ${arp(C, { lo: 52, pat: RISE })}` },
      { id: 'pad', type: 'inst', pan: -0.3, rev: 0.4, poly: 6, mml: `
        @strings v7 ${blocks(intro, { lo: 52 })} L
        v6 ${blocks(A, { lo: 52 })}
        v7 ${blocks(A2, { lo: 52 })}
        @brs v9 ${blocks(B, { lo: 55, rh: ['r8', '8', 'r8', '8', 'r8', '8', 'r8', '8'], rh2: ['r8', '8', 'r8', '8'] })}
        @strings v9 ${blocks(C, { lo: 55 })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.1, mml: `
        @cbass v13 ${bass(intro, drive, { lo: 33, hi: 50 })} L
        ${bass(A, drive, { lo: 33, hi: 50 })}
        ${bass(A2, drive, { lo: 33, hi: 50 })}
        ${bass(B, drive, { lo: 33, hi: 50 })}
        @trb v13 ${bass(C, drive, { lo: 33, hi: 50 })}` },
      { id: 'timp', type: 'inst', pan: 0.1, rev: 0.3, mml: `
        @timp v12 ${bass(intro, 'R8 R8 R4 R8 R8 R4', { lo: 40, hi: 52 })} L
        ${bass(A, 'R4 r2.', { lo: 40, hi: 52 })}
        ${bass(A2, 'R4 r4 R4 r4', { lo: 40, hi: 52 })}
        ${bass(B, 'R4 r2.', { lo: 40, hi: 52 })}
        v13 ${bass(C, 'R8 R8 R4 R8 R8 R4', { lo: 40, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.2, mml: `
        [v12 J4 J4 J8 J8 J4 |]3 v12 s16 s16 s16 s16 s16 s16 s16 s16 t8 m8 f8 f8 | L
        [[v12 J8 v6 h8 v11 S8 v6 h8 v12 j8 j8 v11 S8 v6 h8 |]7 v12 J8 h8 S8 h8 s16 s16 s16 s16 S8 C8 |]4` },
      { id: 'gong', type: 'perc', pan: 0, rev: 0.45, mml: `v11 g1 | r1 | r1 | r1 | L ${gongs(32)}` },
    ],
  };
  // 後半：二胡の哀歌 → 嗩吶とトランペットの斬り合い → 短 3 度上（ハ短調）で主題、最後にイ短調へ落ちる
  const D = 'Dm Em F G Dm Em F E';
  const E = 'Am Am Bb Bb Am Am F E';
  const F = 'Cm Ab Fm G Ab Bb G E';
  const M3 = 'o5 a4 e8 a8^8 b8 >c4 | <a2. r4 | d4 <a8 >d8^8 e8 f4 | e2. r4 | >c4 <a8 >c8^8 d8 e4 | d2 <b4 g4 |';
  more('shikyou', {
    chords: `${D} ${E} ${F}`,
    ch: {
      lead: `
        @erhu v14
        o5 d4. e8 f4 a4 | b4. a8 g4 e4 | a4. g8 f4 c4 | d2 <b4 r4 | o5 f4. g8 a4 >d4 | <b4. g8 e4 b4 | >c4. <b8 a4 f4 | g+2 e4 r4 |
        @suona v13
        o5 a8 a8 >c8 <a8^8 >e4. | r1 | o5 b-8 b-8 >d8 <b-8^8 >f4. | r1 | o5 a8 b8 >c8 e8^8 d8 c4 | r1 | o5 f8 g8 a8 >c8^8 <a8 f4 | g+4 b4 >d4 <b4 |
        v14 k3 ${M3} k0 o5 b4. >c8 d4 g4 | <b4 g+4 e4 r4 |`,
      lead2: `
        @xiao v11 o4 f1 | g1 | a1 | b1 | a1 | b1 | >c1 | <b1 |
        @tpt v13
        r1 | o5 e8 e8 a8 e8^8 c4. | r1 | o5 f8 f8 b-8 f8^8 d4. | r1 | o5 c8 d8 e8 a8^8 g8 e4 | o4 a2 >c2 | <b2 g+2 |
        @erhu v12 k-9 ${M3} k0 o4 b4. >c8 d4 g4 | <b4 g+4 e4 r4 |`,
      acc: `
        @zheng v9 ${arp(D, { lo: 52, pat: [0, 1, 2, 3, 4, 3, 2, 1], len: 8 })}
        @strst v11 ${arp(E, { lo: 52, pat: [0, 0, 2, 0, 1, 0, 2, 0, 0, 0, 2, 0, 3, 2, 1, 0] })}
        @zheng v11 ${arp(F, { lo: 60, pat: WAVE })}`,
      pad: `
        @strings v7 ${blocks(D, { lo: 50 })}
        @brs v8 ${blocks(E, { lo: 55, rh: ['r8', '8', 'r4', 'r8', '8', 'r4'] })}
        @strings v9 ${blocks(F, { lo: 57 })}`,
      bass: `
        @cbass v12 ${bass(D, 'R4. R8 O4 F4', { lo: 33, hi: 50 })}
        @trb v13 ${bass(E, 'R8 R8 r8 R8 r8 R8 O8 R8', { lo: 33, hi: 50 })}
        ${bass(F, drive, { lo: 33, hi: 50 })}`,
      timp: `
        v11 ${bass(D, 'R4 r2.', { lo: 40, hi: 52 })}
        v12 ${bass(E, 'R8 R8 r4 R8 R8 r4', { lo: 40, hi: 52 })}
        v13 ${bass(F, 'R8 R8 R4 R8 R8 R4', { lo: 40, hi: 52 })}`,
      dr: `
        v10 j2. r4 | [v10 j4 v6 h8 h8 v9 s4 v6 h8 h8 |]6 v10 j4 v9 s8 s8 t8 t8 m8 f8 |
        [v12 J8 J8 v7 b8 v12 J8 v7 b8 v12 J8 v11 S8 v7 b8 |]7 v12 s16 s16 s16 s16 S8 S8 s16 s16 s16 s16 S8 C8 |
        [v12 J8 v6 h8 v11 S8 v6 h8 v12 j16 j16 j8 v11 S8 v7 u8 |]7 v12 J8 h8 S8 h8 s16 s16 s16 s16 S8 C8 |`,
      gong: gongs(24),
    },
  });
});

// 第3章の中ボス：琵琶の刻みに二胡が切り込む。中間部は弦とホルン、終わりは笛子の速い走句
song('boss3', () => {
  const intro = 'Dm Dm';
  const A = 'Dm Dm Bb C Dm Dm Gm A';
  const B = 'Bb F Gm Dm Bb C A7sus4 A7';
  const C = 'Dm C Bb A Dm C Bb A';
  const ost = [0, 0, 2, 0, 1, 0, 2, 0, 0, 0, 2, 0, 3, 2, 1, 0];
  const trem = [3, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 1, 1, 1, 1, 1, 1, 1, 1];
  SONGS.boss3 = {
    bpm: 152,
    melody: 'lead',
    chords: `${intro} ${A} ${A} ${B} ${C}`,
    reverb: { size: 0.75, damp: 0.4 },
    pat: {
      MA: 'o5 d8 d8 r8 f8 a4 g8 f8 | g4 a2 r4 | f8 f8 r8 g8 b-4 a8 g8 | e4 g2 r4 | d8 d8 r8 f8 a4 >c8 d8 | f4. e8 d8 c8 <a4 | g8 b-8 a8 g8^4 d4 | c+4 d8 e8^4 r4 |',
      MB: 'd4. f8 b-2 | a4 g8 f8^2 | g2 b-4. >c8 | <a2. r4 | >d4. c8 <b-2 | >c4 <b-8 g8^2 | a2 >d2 | c+2 e4 r4 |',
      MC: 'o5 d16 f16 g16 a16 >c16 d16 c16 <a16 >d2 | e16 d16 c16 <a16 g16 a16 >c16 d16 e2 | f4. e8 d8 c8 <b-8 g8 | a2. r4 |',
      MC2: 'o5 a16 >c16 d16 f16 a16 f16 d16 c16 d2 | c16 d16 e16 g16 a16 g16 e16 d16 e2 | f4. g8 f8 d8 <b-4 | a2 >c+2 |',
    },
    ch: [
      { id: 'lead', type: 'inst', pan: -0.15, rev: 0.3, mml: `
        r1 | r1 | L
        @erhu v13 $MA
        @dizi v13 $MA
        @strings v13 o5 $MB
        @dizi v13 $MC $MC2` },
      { id: 'lead2', type: 'inst', pan: 0.25, rev: 0.3, mml: `
        r1 | r1 | L
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r1 |
        @erhu v11 o4 a1 | f1 | f1 | e1 | a1 | a1 | b-1 | a1 |
        @horn v12 o4 $MB
        @erhu v12 o4 a1 | g1 | f1 | e1 | a1 | g1 | f1 | e1 |` },
      { id: 'acc', type: 'inst', pan: 0.35, rev: 0.2, poly: 8, mml: `
        @pipa v11 ${arp(intro, { lo: 50, pat: ost })} L
        v10 ${arp(A, { lo: 50, pat: ost })}
        ${arp(A, { lo: 50, pat: ost })}
        @zheng v10 ${arp(B, { lo: 57, pat: RISE })}
        @pipa v11 ${arp(C, { lo: 60, pat: trem, len: 32 })}` },
      { id: 'pad', type: 'inst', pan: -0.3, rev: 0.4, poly: 6, mml: `
        r1 | r1 | L
        @strings v6 ${blocks(A, { lo: 52 })}
        v7 ${blocks(A, { lo: 52 })}
        v8 ${blocks(B, { lo: 52 })}
        @brs v9 ${blocks(C, { lo: 52, rh: ['8', 'r8', 'r4', '8', 'r8', 'r4'] })}` },
      { id: 'bass', type: 'inst', pan: 0, rev: 0.1, mml: `
        @cbass v13 ${bass(intro, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 38, hi: 52 })} L
        ${bass(A, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 38, hi: 52 })}
        ${bass(A, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 38, hi: 52 })}
        ${bass(B, 'R4 O4 R4 O4', { lo: 38, hi: 52 })}
        ${bass(C, 'R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16', { lo: 38, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.2, mml: `
        [v12 J8 j8 S8 j8 j16 j16 j8 S8 b8 |]2 L
        [v12 C8 b8 S8 b8 J8 j8 S8 b8 | [v12 J8 b8 S8 b8 j8 j8 S8 b8 |]6 v12 j8 b8 S8 b8 s16 s16 s16 s16 S8 S8 |]2
        v12 C4 b8 b8 S4 b8 j8 | [v12 J4 b8 b8 S4 b8 j8 |]6 v12 j8 j8 S8 j8 s16 s16 s16 s16 S8 S8 |
        [v12 J16 j16 b8 S8 b8 j16 j16 b8 S8 u8 |]7 v12 s16 s16 s16 s16 s16 s16 s16 s16 S8 S8 C4 |` },
      { id: 'gong', type: 'perc', pan: 0, rev: 0.45, mml: `v12 g1 | r1 | L ${gongs(32)}` },
    ],
  };
  // 後半：二胡の独奏に笛子が合いの手 → 短 3 度上（ヘ短調）で主題
  const D = 'Gm Gm Dm Dm Eb Eb A A';
  const E = 'Fm Fm Db Eb Fm Fm Bbm C';
  more('boss3', {
    intro: 2,
    chords: `${D} ${E}`,
    ch: {
      lead: `
        @erhu v14
        o5 d4. g8 b-4 a8 g8 | b-4. a8 g4 d4 | f4. g8 a4 >d4 | <a2 f4 r4 | g4. a-8 b-4 >e-4 | d4 <b-8 g8 e-2 | e4 a4 >c+4. <b8 | a2 e4 r4 |
        @dizi v13 k3 $MA k0`,
      lead2: `
        @dizi v11
        r1 | r2 r8 o5 g8 b-8 >d8 | r1 | r2 r8 o5 f8 a8 >d8 | r1 | r2 r8 o5 g8 b-8 >e-8 | r1 | r4 o5 c+8 e8 a8 >c+8 e4 |
        @erhu v13 k-9 $MA k0`,
      acc: `
        @pipa v9 ${arp(D, { lo: 55, pat: trem, len: 32 })}
        v11 ${arp(E, { lo: 53, pat: ost })}`,
      pad: `
        @strings v7 ${blocks(D, { lo: 50 })}
        @brs v9 ${blocks(E, { lo: 53, rh: ['4', 'r4', 'r4', '4'] })}`,
      bass: `
        v12 ${bass(D, 'R4. R8 r8 R8 F4', { lo: 38, hi: 52 })}
        v13 ${bass(E, 'R8 R8 O8 R8 R8 O8 F8 O8', { lo: 38, hi: 52 })}`,
      dr: `
        v11 J4 b8 b8 r4 b8 b8 | [v11 J4 v7 b8 b8 v11 j8 r8 v7 b8 b8 |]6 v12 s16 s16 s16 s16 t8 t8 s16 s16 s16 s16 S8 S8 |
        v12 C8 b8 S8 b8 J8 j8 S8 b8 | [v12 J8 b8 S8 b8 j16 j16 j8 S8 u8 |]6 v12 j8 b8 S8 b8 s16 s16 s16 s16 S8 S8 |`,
      gong: gongs(16),
    },
  });
});

// ---------------------------------------------------------------- 第4章（錬金術）：東方 Project 風（ユーザーの希望。ほかの章の曲はまねない）
// 旋律は自然短音階から第 6 音を抜いた音（＋ V の上の導音・終わりのピカルディの 3 度）。トランペット（zpet）・ピアノの刻み・8 分のベース・ドラムとシンバルは別のチャンネル
const rep = (s, n) => Array(n).fill(s).join(' ');

// 焼成（STAGE 16）：炉の炎のゆらぎを、上の声が隣の音を行き来するピアノの刻みに。トランペットがリフの上で歌い、サビは ♭VI→♭VII→i の上で主題を 3 回くり返して最高音へ登り、最後だけ長調で閉じる
song('calcinatio', () => {
  const PRE = 'Dm Dm Bb A';
  const RIFF = 'Dm C Bb A';
  const A = 'Dm C Bb A Dm C Bb,C Dm';
  const B = 'Gm Am Bb A';
  const CH1 = 'Bb C Dm Dm Bb C Dm A';
  const CH2 = 'Bb C Am Dm Gm A Bb,C D';
  // 後半：バイオリンの静かな 2 番 → シンセが跳ねる間奏 → 積み上げて全音上（ホ短調）のサビ → 頭へ戻す 4 小節
  const V = 'Dm Am Bb F Gm Dm Bb A';
  const S = 'Gm Dm Eb Bb Gm F A A7';
  const U = 'Gm Am Bb C Am C B B7';
  const CE1 = 'C D Em Em C D Em B';
  const CE2 = 'C D Bm Em Am B C,D E';
  const Z = 'Am C Bb A7';
  // 炎のゆらぎ：上の声が隣の音を行き来し、下は和音の 5 度を打ち続ける 16 分の刻み。1 小節に 2 つの和音なら前半・後半を使う
  const TOP = {
    Dm: ['d', 'e', 'f', 'e', 'd', 'c', 'd', 'f'],
    C: ['e', 'f', 'g', 'f', 'e', 'd', 'e', 'g'],
    Bb: ['d', 'e', 'f', 'e', 'd', 'c', 'd', 'f'],
    A: ['c+', 'd', 'e', 'd', 'c+', '<b-', 'c+', 'e'],
  };
  const PED = { Dm: 'a', C: 'g', Bb: 'f', A: 'e' };
  const riff = (chords, o, vt, vp) => chords.trim().split(/\s+/).map((bar) => {
    const cs = bar.split(',');
    const out = [];
    for (let j = 0; j < 8; j++) {
      const c = cs[Math.floor((j * cs.length) / 8)];
      const x = TOP[c][j];
      const top = x.startsWith('<') ? `o${o - 1} ${x.slice(1)}` : `o${o} ${x}`;
      out.push(`v${vt} ${top}16 v${vp} o${o - 1} ${PED[c]}16`);
    }
    return out.join(' ');
  }).join(' | ') + ' |';
  const oct8 = 'R8 O8 R8 O8 R8 O8 R8 O8';
  // ドラム（バスドラ・スネア・タム）とシンバル類は別のチャンネルで同時に鳴らす
  const KS = 'v12 k4 v11 s4 v12 k8 k8 v11 s4 |';
  const KS2 = 'v12 k4 v11 s8 v12 k8 k8 k8 v11 s4 |';
  const HH = 'v8 h8 h8 h8 h8 h8 h8 h8 h8 |';
  const HC = 'v11 c4 v8 h8 h8 h8 h8 h8 h8 |';
  const HO = 'v8 h8 h8 h8 o8 h8 h8 h8 o8 |';
  const HOC = 'v11 c4 v8 h8 o8 h8 h8 h8 o8 |';
  SONGS.calcinatio = {
    bpm: 156,
    melody: 'tp',
    chords: `${PRE} ${RIFF} ${A} ${B} ${CH1} ${CH2} ${V} ${S} ${U} ${CE1} ${CE2} ${Z}`,
    reverb: { size: 0.7, damp: 0.4 },
    gain: 1,
    ch: [
      { id: 'tp', type: 'inst', pan: 0.05, rev: 0.22, poly: 3, gain: 1.7, mml: `
        @zpet q7 r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 |
        v13 o4 a4. > d4. e8 f8 | g4. e8^2 | < a4. > d4. e8 f8 | g4. f8 e2 |
        < a8 > d8 f4 d8 f8 a4 | g4 e8 d8 e4 c4 | f4. d8 e4. c8 | d2. r4 |
        v13 d4. c8 d4 g4 | e4. d8 e4 a4 | f4. e8 f4 a4 | g8 f8 e8 d8 c+4. < a8 |
        v14 > d8 f8 a4. g8 f4 | e4. c8 d8 e8 g4 | a2 g12 a12 g12 f4 | e4. d8^2 |
        d8 f8 a4. g8 f4 | e4. g8 > c8 < a8 g4 | a8 g8 f8 e8 f4 d4 | e4. d8 c+4. e8 |
        f8 a8 > c4. < g8 a4 | g8 a8 g8 e8 d8 e8 g4 | a4. g8 a4 > c4 | < a4. g8 a8 > c4 d8& |
        d2. c8 < a8 | > c+4. < a8 e4 g4 | f4. d8 g4. e8 | f+2. r4 |
        @violin v12 o4 a4. > d8 f2 | e4. d8 c4 < a4 | > d4. f8 b-4 f4 | a2. g8 f8 |
        g4. a8 g8 f8 d4 | f4. e8 d4 < a4 | > d4. e8 f4 g4 | e2 c+4 r4 |
        @zlead v13 o5 r8 d8 g8 a8 b-4. a8 | a4 f8 d8^2 | r8 e-8 g8 b-8 > e-4. d8 | d4 < b-8 f8^2 |
        r8 g8 b-8 > d8^4 < b-8 g8 | > c4. d8 c8 < a8 f4 | e4. g8 a4 > c+4 | c+4 < a8 g8 e8 g8 e8 c+8 |
        @zpet v12 o5 d4. c8 d4 g4 | e4. d8 e4 a4 | v13 f4. e8 f4 b-4 | g4. f8 g4 > c4 |
        v14 < a4. g8 a4 > e4 | e4. d8 c4 < g4 | f+4. e8 f+4 b4 | b8 a8 f+8 d+8^4. r8 |
        v15 o5 e8 g8 b4. a8 g4 | f+4. d8 e8 f+8 a4 | b2 a12 b12 a12 g4 | f+4. e8^2 |
        e8 g8 b4. a8 g4 | f+4. a8 > d8 < b8 a4 | b8 a8 g8 f+8 g4 e4 | f+4. e8 d+4. f+8 |
        g8 b8 > d4. < a8 b4 | a8 b8 a8 f+8 e8 f+8 a4 | b4. a8 b4 > d4 | < b4. a8 b8 > d4 e8& |
        e2. d8 < b8 | > d+4. < b8 f+4 a4 | g4. e8 a4. f+8 | g+2. r4 |
        v13 o5 e4. c8 < a4 > c4 | g4. e8 c4 e4 | f4. d8 < b-4 > d4 | e2 c+4 r4 |` },
      { id: 'hm', type: 'inst', pan: -0.3, rev: 0.25, poly: 3, gain: 1.1, mml: `
        @zpet q7 r1 | r1 | r1 | r1 | L
        [r1 |]24
        v12 o5 d8 f8 a4. d8 f4 | e8 f8 e8 c8 < b-8 > c8 e4 | e4. e8 e4 a4 | f4. e8 f8 a4 a8 |
        b-2. a8 f8 | a4. e8 c+4 e4 | d4. < b-8 > e4. c8 | d2. r4 |
        @fl v11 r1 | r2 o5 e8 g8 a4 | r1 | r2 o5 c8 f8 a4 | r1 | r2 o5 a8 g8 f8 d8 | f2 d4 f4 | a4. g8 e4 r4 |
        [r1 |]4 @zlead v9 o5 d2 < b-4 > d4 | f2 c4 < a4 | > c+2 e4 a4 | c+2 r2 |
        @zpet v10 [r1 |]4 o5 e2 c4 a4 | g2 e4 c4 | d+2 f+4 d+4 | f+4 d+4 < b2 |
        v12 o4 g4 > c8 e8^4 c4 | d2 < a4 > d4 | e4. f+8 g4 e4 | < b4. > e8^2 |
        c4 e8 g8^4 e4 | d4. f+8 a4 f+4 | g4. e8 < b4 > c+4 | d+2 < b4 > d+4 |
        v13 o5 e8 g8 b4. e8 g4 | f+8 g8 f+8 d8 c8 d8 f+4 | f+4. f+8 f+4 b4 | g4. f+8 g8 b4 b8 |
        > c2. < b8 g8 | b4. f+8 d+4 f+4 | e4. c8 f+4. d8 | e2. r4 |
        [r1 |]4` },
      { id: 'pf', type: 'inst', pan: 0.25, rev: 0.18, poly: 10, gain: 0.75, mml: `
        @piano q8
        ${riff('Dm Dm Bb A', 5, 12, 8)} L
        ${riff(RIFF, 5, 13, 9)}
        ${riff('Dm C Bb A Dm C Bb,C Dm', 4, 10, 7)}
        v11 ${arp('Gm Am Bb', { lo: 57, pat: RISE })}
        o4 e16 a16 > c+16 e16 a16 > c+16 e16 a16 v12 g24 f24 e24 d24 c+24 < b-24 a24 g24 f24 e24 d24 c+24 |
        v11 ${arp(CH1, { lo: 50, pat: WAVE })}
        v12 ${arp('Bb C Am Dm Gm A Bb,C', { lo: 50, pat: WAVE })}
        ${arp('D', { lo: 50, pat: RISE })}
        v9 ${arp(V, { lo: 50, pat: [0, 2, 4, 3, 5, 4, 2, 3], len: 8 })}
        v10 ${arp(S, { lo: 53, pat: [0, 2, 4, 1, 3, 5, 2, 4, 3, 5, 4, 2, 3, 1, 2, 0] })}
        v11 ${arp('Gm Am Bb C Am C', { lo: 55, pat: RISE })}
        v12 ${arp('B', { lo: 54, pat: WAVE })} o5 f+24 e24 d+24 < b24 a24 f+24 d+24 f+24 a24 b24 > d+24 f+24 a24 f+24 d+24 < b24 a24 f+24 a24 b24 > d+24 f+24 a24 b24 |
        v11 ${arp(CE1, { lo: 52, pat: WAVE })}
        v12 ${arp('C D Bm Em Am B C,D', { lo: 52, pat: WAVE })}
        ${arp('E', { lo: 52, pat: RISE })}
        v11 ${arp(Z, { lo: 57, pat: [0, 2, 1, 3, 2, 4, 3, 5, 4, 3, 2, 3, 1, 2, 0, 1] })}` },
      { id: 'str', type: 'inst', pan: -0.25, rev: 0.4, poly: 8, gain: 0.6, mml: `
        @strings q8 r1 | r1 | v8 ${blocks('Bb A', { lo: 55 })} L
        v9 ${blocks(RIFF, { lo: 55 })}
        v7 ${blocks(A, { lo: 50 })}
        v9 ${blocks('Gm', { lo: 55 })} v10 ${blocks('Am', { lo: 55 })} v11 ${blocks('Bb', { lo: 55 })} v12 ${blocks('A', { lo: 55 })}
        v11 ${blocks(CH1, { lo: 57 })}
        v12 ${blocks(CH2, { lo: 60 })}
        v9 ${blocks(V, { lo: 52 })}
        v7 ${blocks(S, { lo: 53 })}
        v9 ${blocks('Gm Am Bb C', { lo: 53 })} v11 ${blocks('Am C B B7', { lo: 57 })}
        v12 ${blocks(CE1, { lo: 59 })}
        v13 ${blocks(CE2, { lo: 62 })}
        v10 ${blocks(Z, { lo: 57 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.9, mml: `
        @ebass q6 r1 | r1 | v13 ${bass('Bb A', oct8, { lo: 36, hi: 47 })} L
        ${bass(`${RIFF} ${A} ${B} ${CH1} ${CH2}`, oct8, { lo: 36, hi: 47 })}
        @fbass v12 ${bass(V, 'R4. F8 O4 F4', { lo: 34, hi: 47 })}
        @ebass v13 ${bass(S, 'R8. R16 r8 O8 R8 F8 O8 R8', { lo: 34, hi: 47 })}
        ${bass(U, 'R8 R8 R8 R8 R8 R8 R8 R8', { lo: 34, hi: 47 })}
        ${bass(CE1, oct8, { lo: 36, hi: 47 })}
        ${bass(CE2, 'R8 O8 R8 O8 F8 O8 R8 O8', { lo: 36, hi: 47 })}
        ${bass(Z, oct8, { lo: 34, hi: 47 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.12, mml: `
        r1 | r1 | ${KS} v12 k8 v10 s8 s8 s8 v11 s16 s16 s16 s16 v12 s8 s8 | L
        ${rep(KS, 3)} v12 k4 v11 s4 v12 k8 k8 v11 s8 s8 |
        ${rep(KS, 7)} v12 k4 v11 s4 v12 k8 k8 v11 s8 s8 |
        ${rep(KS2, 2)} v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v11 s8 v12 k8 v11 s8 | v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 s8 s8 v13 s8 s8 |
        ${rep(KS2, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(KS2, 7)} v12 k4 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |
        v10 k1 | ${rep('v10 k4 r4 v9 s4 r8 v9 k8 |', 6)} v10 k4 r4 v9 s8 s8 s16 s16 s16 s16 |
        ${rep('v12 k8. k16 r8 v11 s8 r8 v12 k8 v11 s4 |', 7)} v12 k8 v10 s8 r8 s8 v11 s8 s8 t8 f8 |
        ${rep('v12 k4 k4 k4 k4 |', 4)} ${rep('v12 k8 v9 s8 v12 k8 v9 s8 v12 k8 v9 s8 v12 k8 v9 s8 |', 2)} v10 s16 s16 s16 s16 s16 s16 s16 s16 v11 s16 s16 s16 s16 s16 s16 s16 s16 | v12 s8 s8 t8 t8 m8 f8 r4 |
        ${rep(KS2, 3)} v12 k4 v11 s8 k8 k8 k8 v11 s8 s8 | ${rep(KS2, 3)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(KS2, 3)} v12 k4 v11 s8 k8 k8 k8 v11 s8 s8 | ${rep(KS2, 3)} v12 k4 v11 s8 s8 t16 t16 m16 m16 f8 f8 |
        ${rep(KS, 3)} v12 k8 v11 s8 s8 s8 s16 s16 s16 s16 s8 s8 |` },
      { id: 'hh', type: 'perc', pan: 0.1, rev: 0.1, gain: 1.6, mml: `
        r1 | v6 h8 h8 h8 h8 h8 h8 h8 h8 | ${HH} v8 h8 h8 h8 h8 r2 | L
        ${HC} ${rep(HH, 3)}
        ${HC} ${rep(HH, 3)} ${HC} ${rep(HH, 3)}
        ${HC} ${HH} v8 h8 o8 h8 o8 h8 o8 h8 o8 | r1 |
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v11 c4 v8 h8 h8 r2 |
        v11 c1 | ${rep('v6 h4 h4 h4 h4 |', 6)} v7 h8 h8 h8 h8 h8 h8 o4 |
        ${HC} ${rep('v8 h8 h16 h16 h8 h8 h8 h16 h16 h8 o8 |', 7)}
        ${HC} ${rep(HH, 3)} ${HC} ${HH} v8 o8 o8 o8 o8 o8 o8 o8 o8 | r1 |
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v11 c4 v8 h8 h8 r2 |
        ${HC} ${rep(HH, 2)} v8 h8 h8 h8 h8 o4 r4 |` },
    ],
  };
});

// 溶解（STAGE 17）：水面に空が映る。A は笛が下から上へ、A2 はバイオリンが上から下へ映し返し、サビは付点 4 分の 3・3・2 で上って下る
song('solutio', () => {
  // さざ波：5 つ上がって 3 つ下がるのを 2 回
  const RIPPLE = [0, 1, 2, 3, 4, 3, 2, 1, 2, 3, 4, 5, 6, 5, 4, 3];
  const PRE = 'Bm Bm G A';
  const A = 'Bm G D A Bm G Em F#';
  const A2 = 'G A Bm Bm G A Em F#';
  const CH = 'G A Bm Bm G A D F# Em F#m G A Em F# G F#';
  const D_A = 'v11 k4. k4. v10 s4 |';
  const D_A2 = 'v11 k4. k4. v11 s4 |';
  const D_CH = 'v12 k4. v12 k4. v11 s4 |';
  const D_CH2 = 'v12 k8 k4 v11 s8 v12 k4 v11 s4 |';
  const H8 = 'v7 h8 h8 h8 h8 h8 h8 h8 h8 |';
  const H3 = 'v8 h8 h8 h8 o8 h8 h8 o8 h8 |';
  const H3C = 'v11 c4 v8 h8 o8 h8 h8 o8 h8 |';
  SONGS.solutio = {
    bpm: 144,
    melody: 'ld',
    chords: `${PRE} ${A} ${A2} ${CH}`,
    reverb: { size: 0.8, damp: 0.35 },
    gain: 0.9,
    pat: {
      CM: `v14 d4. e4. f+4 | e4. c+4. < a4 | b8 > c+8 d8 f+8 b4. a8 | f+2. e8 d8 |
        d4. e4. f+4 | a4. e4. c+4 | d8 e8 f+8 a8 > d4. c+8 | c+4. < b8 a+2 |
        b4. a8 f+4 e4 | > c+4. < b8 a4 f+4 | > d4. c+8 < b4 f+4 | > e2. d8 c+8 |
        < b2. a8 f+8 | a+4. > c+8 < a+4 f+4 | > d4. < b8 f+4 d4 | c+4. < b8 a+2 |`,
    },
    ch: [
      { id: 'ld', type: 'inst', pan: 0.05, rev: 0.3, poly: 3, gain: 1.3, mml: `
        r1 | r1 | r1 | r1 | L
        @fl q8 v13 o4 b4. > c+8 d4 f+4 | e4. d8 < b2 | a8 b8 > d4. e8 f+4 | e2 c+4 r4 |
        < b4. > c+8 d4 f+4 | b4. a8 f+2 | e4. f+8 e8 d8 c+8 < b8 | > c+2. r4 |
        @violin q7 v13 f+4. e8 d4 < b4 | > c+4. d8 e2 | f+4. e8 d4 c+4 | < b2 > d4 r4 |
        f+4. e8 d4 < b4 | a4. > c+8 e2 | < b4. a8 b8 > c+8 d8 e8 | f+2. r4 |
        $CM` },
      { id: 'fl2', type: 'inst', pan: -0.3, rev: 0.4, poly: 3, gain: 0.7, mml: `
        @fl q8 r1 | r1 | r1 | r1 | L
        [r1 |]8
        v10 o5 b1 | o6 c+1 | d1 | o5 b1 | b1 | o6 c+1 | o5 b1 | a+1 |
        [r1 |]8
        v11 o5 g4. f+8 d4 o4 b4 | o5 a4. f+8 f+4 c+4 | o5 b4. a8 g4 d4 | o6 c+2. o5 b8 a8 |
        o5 g2. f+8 d8 | o5 f+4. a+8 f+4 c+4 | o5 b4. g8 d4 o4 b4 | o4 a+4. g8 f+2 |` },
      { id: 'pf', type: 'inst', pan: 0.25, rev: 0.25, poly: 10, gain: 0.75, mml: `
        @piano q8 v10 ${arp(PRE, { lo: 50, pat: RIPPLE })} L
        v10 ${arp(A, { lo: 50, pat: RIPPLE })}
        v11 ${arp(A2, { lo: 52, pat: RIPPLE })}
        v12 ${arp(CH, { lo: 50, pat: RIPPLE })}` },
      { id: 'str', type: 'inst', pan: -0.2, rev: 0.45, poly: 8, gain: 0.6, mml: `
        @strings q8 r1 | r1 | v8 ${blocks('G A', { lo: 55 })} L
        v8 ${blocks(A, { lo: 52 })}
        v9 ${blocks(A2, { lo: 55 })}
        v11 ${blocks(CH, { lo: 57 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.8, mml: `
        @synbass q7 r1 | r1 | v13 ${bass('G A', 'R4. R4. O4', { lo: 35, hi: 46 })} L
        ${bass(`${A} ${A2}`, 'R4. R4. O4', { lo: 35, hi: 46 })}
        ${bass(CH, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 35, hi: 46 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.15, mml: `
        r1 | r1 | ${D_A} v11 k4. k8 v10 s16 s16 s16 s16 v11 s8 s8 | L
        ${rep(D_A, 8)}
        ${rep(D_A2, 7)} v11 k4. k8 v10 s16 s16 s16 s16 v12 s8 s8 |
        ${rep(D_CH, 7)} v12 k4. k8 v11 s8 s8 s16 s16 s8 |
        ${rep(D_CH2, 7)} v12 k4. k8 v11 t16 t16 m16 m16 f8 f8 |` },
      { id: 'hh', type: 'perc', pan: 0.1, rev: 0.12, gain: 1.6, mml: `
        r1 | r1 | ${H8} v7 h8 h8 h8 h8 r2 | L
        v10 c4 v7 h8 h8 h8 h8 h8 h8 | ${rep(H8, 7)}
        ${H3C} ${rep(H3, 7)}
        ${H3C} ${rep(H3, 7)}
        ${H3C} ${rep(H3, 6)} v11 c4 v8 h8 h8 r2 |` },
    ],
  };
  // 後半：深みへ沈む笛とピアノだけの一節 → 短 3 度上（ニ短調）へ浮かび上がるサビ → 引き潮
  const V = 'G D Em Bm G D Em F#';
  const U = 'G A Bb C';
  const C3 = 'Bb C Dm Dm Bb C F A Gm Am Bb C Gm A Bb A';
  const Z = 'G A Bm F#m G A Em F#';
  more('solutio', {
    chords: `${V} ${U} ${C3} ${Z}`,
    ch: {
      ld: `
        @fl q8 v13 o5 b4. a8 g4 d4 | f+4. g8 a2 | g4. f+8 e4 b4 | f+2 d4 r4 |
        b4. >c+8 d4 <b4 | a4. f+8 d2 | e4. f+8 g4 b4 | a+2 f+4 r4 |
        @violin q7 v13 o5 d4. e8 g4 b4 | e4. f+8 a4 >c+4 | <f4. g8 b-4 >d4 | <g4. a8 >c4 e4 |
        o5 k3 $CM k0
        v12 o5 b4. a8 g4 b4 | >c+4. <b8 a4 e4 | f+4. e8 d4 <b4 | >c+4. e8 a4 f+4 |
        g4. f+8 d4 g4 | a4. g8 e4 a4 | g4. f+8 e4 <b4 | >c+2 <a+4 r4 |`,
      fl2: `
        @fl q8 [r1 |]8 v9 o4 b1 | >c+1 | d1 | e1 |
        v11 k3 o5 b1 | o6 c+1 | d1 | o5 b1 | b1 | o6 c+1 | o5 a1 | a+1 |
        o5 g4. f+8 d4 o4 b4 | o5 a4. f+8 f+4 c+4 | o5 b4. a8 g4 d4 | o6 c+2. o5 b8 a8 |
        o5 g2. f+8 d8 | o5 f+4. a+8 f+4 c+4 | o5 b4. g8 d4 o4 b4 | o4 a+4. g8 f+2 | k0
        v10 o5 d1 | e1 | d1 | c+1 | d1 | e1 | r4 o5 b8 >e8 g4 e4 | <a+4 f+4 c+4 r4 |`,
      pf: `
        v10 ${arp(V, { lo: 50, pat: [0, 2, 4, 3, 5, 3, 4, 2], len: 8 })}
        v11 ${arp(U, { lo: 52, pat: RISE })}
        v12 ${arp(C3, { lo: 53, pat: RIPPLE })}
        v10 ${arp(Z, { lo: 50, pat: RIPPLE })}`,
      str: `
        v7 ${blocks(V, { lo: 50 })}
        v10 ${blocks(U, { lo: 55 })}
        v12 ${blocks(C3, { lo: 59 })}
        v8 ${blocks(Z, { lo: 54 })}`,
      bs: `
        v11 ${bass(V, 'R2. F4', { lo: 35, hi: 46 })}
        v13 ${bass(U, 'R8 R8 R8 R8 R8 R8 R8 R8', { lo: 35, hi: 46 })}
        ${bass(C3, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 35, hi: 46 })}
        ${bass(Z, 'R4. R4. O4', { lo: 35, hi: 46 })}`,
      dr: `
        v10 k1 | [r1 |]6 r2 v9 s8 s8 s16 s16 s16 s16 |
        [v12 k4 k4 k4 k4 |]2 v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v10 s8 | v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 s8 s8 t8 f8 |
        ${rep(D_CH2, 7)} v12 k4. k8 v11 s8 s8 s16 s16 s8 |
        ${rep(D_CH2, 7)} v12 k4. k8 v11 t16 t16 m16 m16 f8 f8 |
        ${rep(D_A, 7)} v11 k4. k8 v10 s8 s8 t8 f8 |`,
      hh: `
        v9 c1 | [v5 h4 h4 h4 h4 |]7
        ${rep(H8, 3)} v7 h8 h8 h8 h8 o8 o8 r4 |
        ${H3C} ${rep(H3, 7)}
        ${H3C} ${rep(H3, 6)} v11 c4 v8 h8 h8 r2 |
        v10 c4 v7 h8 h8 h8 h8 h8 h8 | ${rep(H8, 6)} v7 h8 h8 h8 h8 r2 |`,
    },
  });
});

// 分離（STAGE 18）：同じ動機を地（低いトロンボーン）と火（高いシンセ）に分けて呼び交わす。2 つのサビの間は全員が止まって 1 小節ずつ交互に鳴らす
song('separatio', () => {
  const PRE = 'Gm Gm Eb D';
  const RIFF = 'Gm Gm Eb F';
  const A = 'Gm Eb Cm D Gm Eb F D';
  const CH = 'Eb F Gm Gm Eb F D D';
  const BRK = 'Cm Cm D D';
  const CH2 = 'Eb F Gm Bb Cm D Eb,F D';
  const OFF = { rh: ['r8', '8', 'r8', '8', 'r8', '8', 'r8', '8'], rh2: ['r8', '8', 'r8', '8'] };
  const D_ST = 'v12 k8 k8 r8 v11 s8 r8 v12 k8 v11 s4 |';
  const D_CH = 'v12 k4 v11 s4 v12 k8 k8 v11 s4 |';
  const D_CH2 = 'v12 k8 k8 v11 s4 v12 k8 k8 v11 s4 |';
  const H8 = 'v8 h8 h8 h8 h8 h8 h8 h8 h8 |';
  const HC = 'v11 c4 v8 h8 h8 h8 h8 h8 h8 |';
  const HO = 'v8 h8 o8 h8 o8 h8 o8 h8 o8 |';
  const HOC = 'v11 c4 v8 h8 o8 h8 o8 h8 o8 |';
  SONGS.separatio = {
    bpm: 152,
    melody: 'ld',
    chords: `${PRE} ${RIFF} ${A} ${CH} ${BRK} ${CH2}`,
    reverb: { size: 0.65, damp: 0.45 },
    gain: 1.08,
    pat: {
      CM: `v14 g16 a16 b-8 > d4. c8 < b-4 | f16 g16 a8 > c4. < b-8 a4 | b-8 a8 g8 d8 g4. a8 | b-2. r4 |
        g16 a16 b-8 > d4. c8 < b-4 | f16 g16 a8 > c4. d8 c4 | < a4. f+8 a4 > c4 | < a2. r4 |`,
      CM2: `v14 b-16 > c16 d8 g4. f8 d4 | < a16 b-16 > c8 f4. d8 c4 | d8 c8 < b-8 g8 > d4. f8 | f2. d8 f8 |
        g2. f8 d8 | f+4. d8 < a4 > d4 | c4 < b-4 a4 > c4 | < a4 f+4 d2 |`,
    },
    ch: [
      { id: 'ld', type: 'inst', pan: 0.1, rev: 0.2, poly: 3, gain: 1.5, mml: `
        @zlead q7 r1 | r1 | r1 | r1 | L
        r1 | v12 o5 g8 g8 r8 b-8 r8 > c8 d4 | r1 | < f8 f8 r8 a8 r8 b-8 > c4 |
        v13 < g8 b-4 a8 g4 d4 | g8 b-4 > c8 < b-2 | > c8 d4 c8 < b-4 g4 | a4. f+8 d2 |
        g8 b-4 a8 g4 d4 | g8 b-4 > c8 d2 | c4. < b-8 a4 f4 | a4. > c8 < a4 f+4 |
        $CM
        r1 | v12 o5 c8 c8 r8 e-8 r8 f8 g4 | r1 | d8 d8 r8 f+8 r8 g8 a4 |
        $CM2` },
      { id: 'lo', type: 'inst', pan: -0.25, rev: 0.2, poly: 3, gain: 1.3, mml: `
        @trb q7 r1 | r1 | v13 o2 e-8 e-8 r8 g8 r8 b-8 > c4 | o2 d8 d8 r8 f+8 r8 a8 > d4 | L
        v13 o2 g8 g8 r8 b-8 r8 > c8 d4 | r1 | o2 e-8 e-8 r8 g8 r8 b-8 > c4 | r1 |
        r1 | r2 o3 e-8 d8 c8 < b-8 | r1 | r2 o3 d8 c8 < b-8 a8 |
        r1 | r2 o3 g8 f8 e-8 d8 | r1 | o2 d2 r2 |
        v9 o3 g1 | f1 | d1 | < b-1 | > e-1 | c1 | < a1 | f+1 |
        v13 o2 c8 c8 r8 e-8 r8 f8 g4 | r1 | o2 d8 d8 r8 f+8 r8 g8 a4 | r1 |
        v9 o3 g1 | a1 | b-1 | f1 | g1 | f+1 | g2 a2 | f+1 |` },
      { id: 'pf', type: 'inst', pan: 0.25, rev: 0.18, poly: 10, gain: 0.7, mml: `
        @piano q5 v11 ${blocks(PRE, { lo: 55, ...OFF })} L
        v11 ${blocks(`${RIFF} ${A}`, { lo: 55, ...OFF })}
        q8 v11 ${arp(CH, { lo: 50, pat: WAVE })}
        v12 ${blocks(BRK, { lo: 55, rh: ['4', 'r2.'] })}
        v12 ${arp(CH2, { lo: 50, pat: WAVE })}` },
      { id: 'str', type: 'inst', pan: -0.15, rev: 0.4, poly: 8, gain: 0.55, mml: `
        @strings q8 r1 | r1 | v8 ${blocks('Eb D', { lo: 55 })} L
        v8 ${blocks(`${RIFF} ${A}`, { lo: 55 })}
        v11 ${blocks(CH, { lo: 57 })}
        @strst v12 ${blocks(BRK, { lo: 55, rh: ['4', 'r2.'] })}
        @strings v12 ${blocks(CH2, { lo: 60 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.9, mml: `
        @fbass q6 r1 | r1 | v13 ${bass('Eb D', 'R8 R8 r8 R8 r8 R8 O8 R8', { lo: 38, hi: 49 })} L
        ${bass(`${RIFF} ${A}`, 'R8 R8 r8 R8 r8 R8 O8 R8', { lo: 38, hi: 49 })}
        ${bass(CH, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 38, hi: 49 })}
        ${bass(BRK, 'R4 r2.', { lo: 36, hi: 47 })}
        ${bass(CH2, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 38, hi: 49 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.12, mml: `
        r1 | r1 | ${D_ST} v12 k8 k8 r8 v11 s8 s16 s16 s16 s16 v12 s8 s8 | L
        ${rep(D_ST, 12)}
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        v13 k4 r2. | v13 k4 r2. | v13 k4 r2. | v13 k4 r4 v11 s16 s16 s16 s16 v12 s8 s8 |
        ${rep(D_CH2, 7)} v12 k4 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |` },
      { id: 'hh', type: 'perc', pan: 0.1, rev: 0.1, gain: 1.6, mml: `
        r1 | r1 | ${H8} v8 h8 h8 h8 h8 r2 | L
        ${HC} ${rep(H8, 3)}
        ${HC} ${rep(H8, 3)} ${HC} ${rep(H8, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}
        v11 c4 r2. | v11 c4 r2. | v11 c4 r2. | v11 c4 r2. |
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v11 c4 v8 h8 h8 r2 |` },
    ],
  };
  // 後半：分かれたものが宙に漂う（笛とピアノ） → 低音とシンセが半音で睨み合う → 全音上（イ短調）で 2 つのサビを続けて → 短調の余韻
  const V = 'Eb Bb F Gm Cm Gm Ab D';
  const S = 'Gm Ab Gm Ab Gm Eb Cm D';
  const U = 'Eb F Dm E';
  const C3 = 'F G Am Am F G E E';
  const C4 = 'F G Am C Dm E F,G E';
  const Z = 'C Cm Gm D';
  more('separatio', {
    chords: `${V} ${S} ${U} ${C3} ${C4} ${Z}`,
    ch: {
      ld: `
        @fl v14 o5 g4. a8 b-4 >e-4 | d4. c8 <b-2 | a4. b-8 >c4 <f4 | g2 d4 r4 |
        e-4. f8 g4 >c4 | <b-4. a8 g2 | a-4. b-8 >c4 e-4 | d4 c4 <a4 r4 |
        @zlead v13 r1 | o5 a-8 a-8 r8 >c8 r8 e-8 d8 c8 | r1 | o5 a-8 a-8 r8 >c8 r8 e-8 f8 e-8 |
        o5 g8 b-4 a8 g4 d4 | g8 b-4 >c8 <b-2 | >c8 e-4 d8 c4 <g4 | a8 f+8 d8 f+8 a8 >c8 d4 |
        o5 g4. f8 e-4 b-4 | a4. g8 f4 >c4 | <a4. g8 f4 >d4 | e4. d8 <b4 g+4 |
        o5 k2 $CM o5 $CM2 k0
        v13 o5 g4. e8 c4 e4 | g4. e-8 c4 e-4 | d4. g8 b-4 a8 g8 | f+2 d4 r4 |`,
      lo: `
        [r1 |]8
        v13 o2 g8 g8 r8 b-8 r8 >c8 d4 | r1 | o2 g8 g8 r8 b-8 r8 >d8 g4 | r1 |
        r1 | r2 o3 e-8 d8 c8 <b-8 | r1 | r2 o3 d8 c8 <b-8 a8 |
        v10 o3 g1 | a1 | a1 | g+1 |
        k2 o3 g1 | f1 | d1 | <b-1 | >e-1 | c1 | <a1 | f+1 |
        o3 g1 | a1 | b-1 | f1 | g1 | f+1 | g2 a2 | f+1 | k0
        o3 g1 | g1 | g1 | f+2 d4 r4 |`,
      pf: `
        q8 v10 ${arp(V, { lo: 52, pat: [0, 2, 4, 3, 5, 3, 4, 2], len: 8 })}
        q5 v11 ${blocks(S, { lo: 55, ...OFF })}
        q8 v11 ${arp(U, { lo: 52, pat: RISE })}
        v12 ${arp(`${C3} ${C4}`, { lo: 52, pat: WAVE })}
        v10 ${arp(Z, { lo: 52, pat: [0, 2, 1, 3, 2, 4, 3, 5], len: 8 })}`,
      str: `
        v9 ${blocks(V, { lo: 53 })}
        @strst v11 ${blocks(S, { lo: 55, ...OFF })}
        @strings v11 ${blocks(U, { lo: 55 })}
        v12 ${blocks(C3, { lo: 59 })}
        v13 ${blocks(C4, { lo: 62 })}
        v9 ${blocks(Z, { lo: 55 })}`,
      bs: `
        v11 ${bass(V, 'R4. F8 O4 F4', { lo: 34, hi: 47 })}
        v13 ${bass(S, 'R8 R8 r8 R8 r8 R8 O8 R8', { lo: 38, hi: 49 })}
        ${bass(U, 'R8 R8 R8 R8 R8 R8 R8 R8', { lo: 38, hi: 49 })}
        ${bass(`${C3} ${C4}`, 'R8 O8 R8 O8 R8 O8 F8 O8', { lo: 38, hi: 49 })}
        v12 ${bass(Z, 'R8 R8 r8 R8 r8 R8 O8 R8', { lo: 36, hi: 49 })}`,
      dr: `
        v10 k1 | ${rep('v9 k4 r4 v8 s4 r4 |', 6)} v9 k4 r4 v9 s8 s8 s16 s16 s16 s16 |
        ${rep(D_ST, 7)} v12 k8 k8 r8 v11 s8 s16 s16 s16 s16 v12 s8 s8 |
        [v12 k4 k4 k4 k4 |]2 v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v10 s8 | v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 s8 s8 t8 f8 |
        ${rep(D_CH2, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_CH2, 7)} v12 k4 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |
        ${rep(D_ST, 3)} v12 k8 k8 r8 v11 s8 s16 s16 s16 s16 v12 s8 s8 |`,
      hh: `
        v10 c1 | [v5 h4 h4 h4 h4 |]7
        ${HC} ${rep(H8, 3)} ${HC} ${rep(H8, 3)}
        ${rep(HO, 3)} v8 h8 o8 h8 o8 r2 |
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v11 c4 v8 h8 h8 r2 |
        ${HC} ${rep(H8, 2)} v8 h8 h8 h8 h8 r2 |`,
    },
  });
});

// 結合（STAGE 19）：化学の結婚のワルツ（3 拍子）。低音は 1 拍目に弾いて 3 拍目は休む（毎小節を弾きっぱなしでつなぐと、裏で 1 本の長い音が鳴り続けて聞こえる）。太陽のトランペットと月の笛が交互に歌い、サビで同じ旋律を重ねて 1 つになり、最後は 3 度でハモって長調で閉じる
song('coniunctio', () => {
  const PRE = 'F#m F#m D C#';
  const RIFF = 'F#m D E C# F#m D Bm C#';
  const A1 = 'A E F#m D A E D E';
  const A2 = 'F#m C#m D C# F#m Bm D C#';
  const B = 'Bm C#m D E Bm C# D C#';
  const CH = 'D E F#m F#m D E C# C# Bm E A F#m D E F# F#';
  const PAH = { rh: ['r4', '4', '4'] };
  const CEL = [2, 1, 0, 1, 2, 3];
  const R = 'r2. |';
  SONGS.coniunctio = {
    bpm: 176,
    meter: 3,
    melody: 'tp',
    chords: `${PRE} ${RIFF} ${A1} ${A2} ${B} ${CH}`,
    reverb: { size: 0.75, damp: 0.4 },
    gain: 1,
    pat: {
      CM: `v14 f+4. g+8 a4 | b2 g+4 | a4 > c+4 < b4 | a2. | f+4. g+8 a4 | b4. > c+8 e4 | c+2 < g+4 | g+2. |
        b4. a8 f+4 | g+4. a8 b4 | > c+2 e4 | c+4. < b8 a4 | f+4 a4 > c+4 | e2. | c+4. < a+8 f+4 | a+2. |`,
      CF: `v12 o5 f+4. g+8 a4 | b2 g+4 | a4 > c+4 < b4 | a2. | f+4. g+8 a4 | b4. > c+8 e4 | c+2 < g+4 | g+2. |
        o6 d4. c+8 o5 a4 | o5 b4. o6 c+8 d4 | o6 e2 a4 | o6 e4. d8 c+4 | o5 a4 o6 d4 f+4 | o6 g+2. | o6 c+4. o5 a+8 f+4 | o5 a+2. |`,
    },
    ch: [
      { id: 'tp', type: 'inst', pan: 0.15, rev: 0.25, poly: 3, gain: 1.5, mml: `
        @zpet q7 ${rep(R, 4)} L
        ${rep(R, 8)}
        v13 o5 c+4 e4 a4 | g+4. f+8 e4 | f+2 c+4 | f+4. e8 c+4 | e4 a4 > c+4 | < b4. a8 g+4 | a4 f+4 e4 | e2. |
        ${rep(R, 8)}
        o5 f+4 b4 a4 | g+2 e4 | r2. | r2. | b4 f+4 b4 | > c+2 < g+4 | a4 b4 > c+4 | c+4 < b4 g+4 |
        $CM` },
      { id: 'fl2', type: 'inst', pan: -0.25, rev: 0.35, poly: 3, gain: 1.0, mml: `
        @fl q8 ${rep(R, 4)} L
        ${rep(R, 16)}
        v13 o6 c+2 < a4 | g+4. a16 g+16 e4 | f+2 c+4 | f4. f+8 g+4 | a2 f+4 | f+4. g+8 a4 | a4. g+8 f+4 | f2. |
        r2. | r2. | o5 a4 f+4 a4 | b2 g+4 | r2. | r2. | o5 a4 b4 > c+4 | c+4 < b4 g+4 |
        $CF` },
      { id: 'cel', type: 'inst', pan: 0.35, rev: 0.45, poly: 8, gain: 0.8, mml: `
        @celesta q8 v9 ${arp(PRE, { lo: 66, pat: CEL, len: 8 })} L
        v10 ${arp(RIFF, { lo: 66, pat: CEL, len: 8 })}
        ${rep(R, 8)}
        v10 ${arp(A2, { lo: 66, pat: CEL, len: 8 })}
        ${rep(R, 8)}
        v9 ${arp(CH, { lo: 69, pat: CEL, len: 8 })}` },
      { id: 'pf', type: 'inst', pan: 0.2, rev: 0.2, poly: 10, gain: 0.7, mml: `
        @piano q6 r2. | r2. | v10 ${blocks('D C#', { lo: 57, ...PAH })} L
        v11 ${blocks(RIFF, { lo: 57, ...PAH })}
        v10 ${blocks(`${A1} ${A2}`, { lo: 57, ...PAH })}
        q8 v11 ${arp(B, { lo: 54, pat: [0, 1, 2, 3, 2, 1], len: 8 })}
        q6 v12 ${blocks(CH, { lo: 60, ...PAH })}` },
      { id: 'str', type: 'inst', pan: -0.2, rev: 0.45, poly: 8, gain: 0.55, mml: `
        @strings q8 r2. | r2. | v8 ${blocks('D C#', { lo: 55, rh: ['2', 'r4'] })} L
        v8 ${blocks(`${RIFF} ${A1}`, { lo: 55, rh: ['2', 'r4'] })}
        v9 ${blocks(A2, { lo: 57, rh: ['2', 'r4'] })}
        v10 ${blocks(B, { lo: 57, rh: ['2.'] })}
        v12 ${blocks(CH, { lo: 60, rh: ['2.'] })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0.05, poly: 2, gain: 0.7, mml: `
        @arcobass q7 r2. | r2. | v13 ${bass('D C#', 'R2 r4', { lo: 37, hi: 48 })} L
        ${bass(`${RIFF} ${A1} ${A2}`, 'R2 r4', { lo: 37, hi: 48 })}
        ${bass(`${B} ${CH}`, 'R4 F4 O4', { lo: 37, hi: 48 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.15, mml: `
        r2. | r2. | v10 k4 r2 | v10 k4 v9 s8 s8 s8 s8 | L
        ${rep('v11 k4 r2 |', 24)}
        ${rep('v11 k4 r4 v9 s4 |', 7)} v11 k4 s8 s8 v10 s8 s8 |
        ${rep('v12 k4 v9 s4 v10 s4 |', 7)} v12 k4 v10 s8 s8 v11 t8 f8 |
        ${rep('v12 k4 v9 s4 v10 s4 |', 7)} v12 k4 v10 s8 s8 v11 t8 f8 |` },
      { id: 'hh', type: 'perc', pan: 0.1, rev: 0.15, gain: 1.5, mml: `
        r2. | r2. | r4 v7 h4 h4 | r4 v7 h4 h4 | L
        v10 c4 v7 h4 h4 | ${rep('r4 v7 h4 h4 |', 15)}
        v9 c4 v6 y4 y4 | ${rep('v6 y4 y4 y4 |', 7)}
        v10 c4 v8 y4 y4 | ${rep('v8 y4 y4 y4 |', 7)}
        ${rep(`v11 c4 v8 h4 o4 | ${rep('v8 y4 h4 o4 |', 3)}`, 4)}` },
    ],
  };
  // 後半：月の笛がひとりで歌う → 影が差すトランペット → 2 人が 2 小節ずつ言葉を交わして近づく → 短 3 度上（イ短調）で重なるサビ、長調で閉じて頭へ
  const V = 'D A Bm F#m D A E E D A Bm C#m D E F#m F#m';
  const W = 'Bm F#m G D Em Bm C# C# Bm F#m G D Em G C# C#';
  const U = 'D E F#m F#m D E C#m F#m Bm C#m D E F G E E';
  const C3 = 'F G Am Am F G E E Dm G C Am F G A A';
  more('coniunctio', {
    chords: `${V} ${W} ${U} ${C3}`,
    ch: {
      tp: `
        ${rep(R, 16)}
        v12 o5 d4. c+8 d4 | c+2 <a4 | b4 >d4 g4 | f+2. | g4. f+8 e4 | d2 <b4 | >c+4 f4 g+4 | g+2. |
        b4. a8 f+4 | a4 f+4 c+4 | d4 g4 b4 | a2 f+4 | g4. a8 b4 | >d4 <b4 g4 | g+2 f4 | c+2. |
        v13 o5 f+4 a4 f+4 | g+4 b4 g+4 | r2. | r2. | f+4 a4 >d4 | e4 <b4 g+4 | r2. | r2. |
        b4. >c+8 d4 | c+4. d8 e4 | d4 e4 f+4 | e2 <b4 | v14 a4. >c8 f4 | d4 <b4 >d4 | e2. | <b2 g+4 |
        o5 k3 $CM k0`,
      fl2: `
        v14 o5 f+2 a4 | e2 c+4 | d4 f+4 b4 | a2. | f+2 a4 | >c+2 <a4 | b2 g+4 | e2. |
        f+2 a4 | a4 g+4 e4 | f+4 b4 >d4 | c+2 <g+4 | a4 f+4 a4 | b4 >c+4 e4 | c+2. | r2. |
        v10 o4 b2. | a2. | b2. | a2. | b2. | b2. | >c+2. | f2. | f+2. | f+2. | g2. | f+2. | g2. | b2. | f2. | f2. |
        v13 r2. | r2. | o5 a4 >c+4 f+4 | c+2 <a4 | r2. | r2. | o5 g+4 >c+4 e4 | c+2 <a4 |
        o5 f+4. g+8 b4 | g+2 >c+4 | <a4 b4 >d4 | <b2 g+4 | o5 f4 a4 >c4 | <g4 b4 >d4 | <g+4 b4 >e4 | e2 <b4 |
        k3 $CF k0`,
      cel: `
        v10 ${arp(V, { lo: 66, pat: ['r', 2, 'r', 1, 'r', 3], len: 8 })}
        ${rep(R, 16)}
        v10 ${arp(U, { lo: 66, pat: CEL, len: 8 })}
        v9 ${arp(C3, { lo: 72, pat: CEL, len: 8 })}`,
      pf: `
        q8 v9 ${arp(V, { lo: 54, pat: [0, 'r', 2, 'r', 3, 'r'], len: 8 })}
        q6 v11 ${blocks(W, { lo: 54, ...PAH })}
        q8 v11 ${arp(U, { lo: 54, pat: [0, 1, 2, 3, 2, 1], len: 8 })}
        q6 v12 ${blocks(C3, { lo: 62, ...PAH })}`,
      str: `
        v8 ${blocks(V, { lo: 54, rh: ['2.'] })}
        v10 ${blocks(W, { lo: 54, rh: ['2', 'r4'] })}
        v11 ${blocks(U, { lo: 57, rh: ['2.'] })}
        v12 ${blocks(C3, { lo: 62, rh: ['2.'] })}`,
      bs: `
        v11 ${bass(V, 'R2 r4', { lo: 37, hi: 48 })}
        v13 ${bass(W, 'R2 r4', { lo: 37, hi: 48 })}
        ${bass(`${U} ${C3}`, 'R4 F4 O4', { lo: 37, hi: 48 })}`,
      dr: `
        ${rep(R, 15)} r4 v9 s8 s8 s8 s8 |
        ${rep('v11 k4 r2 | v11 k4 r4 v8 s4 |', 8)}
        ${rep('v11 k4 r4 v9 s4 |', 7)} v11 k4 s8 s8 v10 s8 s8 |
        ${rep('v12 k4 v9 s4 s4 |', 6)} v10 s8 s8 s8 s8 s8 s8 | v11 s8 s8 t8 t8 m8 f8 |
        ${rep('v12 k4 v9 s4 v10 s4 |', 7)} v12 k4 v10 s8 s8 v11 t8 f8 |
        ${rep('v12 k4 v9 s4 v10 s4 |', 7)} v12 k4 v10 s8 s8 v11 t8 f8 |`,
      hh: `
        v8 y2. | ${rep('v5 y4 r2 |', 15)}
        v10 c4 v7 h4 h4 | ${rep('r4 v7 h4 h4 |', 15)}
        v10 c4 v8 y4 y4 | ${rep('v8 y4 y4 y4 |', 15)}
        ${rep(`v11 c4 v8 h4 o4 | ${rep('v8 y4 h4 o4 |', 3)}`, 4)}`,
    },
  });
});

// 発酵（STAGE 20）：泡が弾けるような裏拍の跳ね（笛子・グロッケンの泡）。サビの後半は孔雀の尾の色が変わるように短 3 度上へ移る
song('fermentatio', () => {
  const PRE = 'C#m C#m A G#';
  const RIFF = 'C#m A F#m G#';
  const A = 'C#m A F#m G# C#m E B C#m';
  const B = 'F#m G#m A G#';
  const CH = 'A B C#m C#m A B G# G#';
  const CH2 = 'C D Em Em C D Em G#';
  const OFF = { rh: ['r8', '8', 'r8', '8', 'r8', '8', 'r8', '8'], rh2: ['r8', '8', 'r8', '8'] };
  const BUB = [4, 'r', 'r', 2, 'r', 5, 'r', 'r', 3, 'r', 'r', 'r', 6, 'r', 1, 'r'];
  const FUNK = 'R8 r16 R16 O8 R8 r8 R8 O8 R8';
  const D_A = 'v12 k8. k16 v11 s8 v12 k8 r8 k8 v11 s4 |';
  const D_CH = 'v12 k8 k8 v11 s8 v12 k8 r8 k8 v11 s4 |';
  const H16 = 'v6 h16 h16 v8 h16 v6 h16 v6 h16 h16 v8 h16 v6 h16 v6 h16 h16 v8 h16 v6 h16 v6 h16 h16 v8 o16 v6 h16 |';
  const H16C = 'v11 c8 v6 h16 h16 v6 h16 h16 v8 h16 v6 h16 v6 h16 h16 v8 h16 v6 h16 v6 h16 h16 v8 o16 v6 h16 |';
  SONGS.fermentatio = {
    bpm: 140,
    melody: 'ld',
    chords: `${PRE} ${RIFF} ${A} ${B} ${CH} ${CH2}`,
    reverb: { size: 0.7, damp: 0.4 },
    gain: 1,
    pat: {
      CM: `v14 c+8. d+16 e8 g+8 b8 g+8 e4 | d+8. e16 f+8 b8 > d+8 < b8 f+4 | e8. f+16 g+8 > c+8 e8 c+8 < g+4 | f+8 e8 d+8 e8 c+2 |
        c+8. d+16 e8 g+8 b8 g+8 e4 | d+8. e16 f+8 b8 > d+8 f+8 d+4 | c4. < g+8 d+4 c4 | g+2. r4 |`,
    },
    ch: [
      { id: 'ld', type: 'inst', pan: 0.05, rev: 0.25, poly: 3, gain: 1.4, mml: `
        @dizi q7 r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 |
        v13 o4 r8 g+8 > c+8 e8 r8 d+8 e4 | r8 c+8 e8 g+8 r8 f+8 e4 | r8 f+8 g+8 b8 r8 g+8 f+4 | g+4. f+8 d+4 c4 |
        r8 < g+8 > c+8 e8 r8 d+8 e4 | r8 < b8 > e8 g+8 r8 f+8 g+4 | r8 d+8 f+8 b8 > c+8 < b8 f+4 | e4. d+8 c+2 |
        f+8 g+8 b8 > c+8 < b4 g+4 | g+8 b8 > c+8 d+8 c+4 < b4 | > c+8 d+8 e8 c+8 < b4 g+4 | b+4. g+8 d+4 r4 |
        $CM
        e8. f+16 g8 b8 > d8 < b8 g4 | f+8. g16 a8 > d8 f+8 d8 < a4 | g8. a16 b8 > e8 g8 e8 < b4 | a8 g8 f+8 g8 e2 |
        e8. f+16 g8 b8 > d8 < b8 g4 | f+8. g16 a8 > d8 c8 < b8 a4 | g4. f+8 e4 < b4 | b+4. g+8 d+4 r4 |` },
      { id: 'gl', type: 'inst', pan: 0.35, rev: 0.4, poly: 8, gain: 1.0, mml: `
        @glock q8 v8 ${arp(PRE, { lo: 76, pat: BUB })} L
        v8 ${arp(`${RIFF} ${A}`, { lo: 76, pat: BUB })}
        ${rep('r1 |', 4)}
        v9 ${arp(`${CH} ${CH2}`, { lo: 76, pat: BUB })}` },
      { id: 'pf', type: 'inst', pan: 0.2, rev: 0.18, poly: 10, gain: 0.7, mml: `
        @piano q5 v10 ${blocks(PRE, { lo: 56, ...OFF })} L
        v11 ${blocks(`${RIFF} ${A} ${B}`, { lo: 56, ...OFF })}
        q8 v11 ${arp(CH, { lo: 52, pat: WAVE })}
        v12 ${arp(CH2, { lo: 52, pat: WAVE })}` },
      { id: 'str', type: 'inst', pan: -0.2, rev: 0.45, poly: 8, gain: 0.55, mml: `
        @strings q8 r1 | r1 | v8 ${blocks('A G#', { lo: 55 })} L
        v8 ${blocks(`${RIFF} ${A}`, { lo: 55 })}
        v10 ${blocks(B, { lo: 57 })}
        v11 ${blocks(CH, { lo: 57 })}
        v12 ${blocks(CH2, { lo: 59 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.9, mml: `
        @fbass q6 r1 | r1 | v13 ${bass('A G#', FUNK, { lo: 37, hi: 48 })} L
        ${bass(`${RIFF} ${A} ${B} ${CH} ${CH2}`, FUNK, { lo: 37, hi: 48 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.12, mml: `
        r1 | r1 | ${D_A} v12 k8. k16 v11 s8 s8 v10 s16 s16 s16 s16 v12 s8 s8 | L
        ${rep(D_A, 15)} v12 k8. k16 v11 s8 s8 v10 s16 s16 s16 s16 v12 s8 s8 |
        ${rep(D_CH, 7)} v12 k8 k8 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_CH, 7)} v12 k8 k8 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |` },
      { id: 'hh', type: 'perc', pan: 0.1, rev: 0.1, gain: 1.6, mml: `
        r1 | r1 | ${H16} v6 h16 h16 v8 h16 v6 h16 v6 h16 h16 v8 h16 v6 h16 r2 | L
        ${H16C} ${rep(H16, 3)} ${H16C} ${rep(H16, 7)} ${H16C} ${rep(H16, 3)}
        ${H16C} ${rep(H16, 7)} ${H16C} ${rep(H16, 6)} v11 c4 v8 h8 h8 r2 |` },
    ],
  };
  // 後半：バイオリンの静かな 2 番 → 笛子と琵琶の泡の掛け合い → サビをもう一度（1 回目は短 3 度上のホ短調、2 回目は嬰ヘ短調でいちばん高く）
  const V = 'A E F#m C#m D A B G#';
  const S = 'C#m C#m F#m F#m A B C#m G#';
  const U = 'F#m G#m A B';
  const C3 = 'C D Em Em C D B B';
  const C4 = 'D E F#m F#m D E F#m G#';
  more('fermentatio', {
    chords: `${V} ${S} ${U} ${C3} ${C4}`,
    ch: {
      ld: `
        @violin q8 v14 o5 e4. d+8 c+4 e4 | b4. a8 g+2 | a4. g+8 f+4 c+4 | e2 c+4 r4 |
        f+4. e8 d4 a4 | a4. b8 >c+4 <e4 | f+4. g+8 b4 >d+4 | c2 <g+4 r4 |
        @dizi q7 v13 o5 r8 g+8 r8 >c+8 <b8 g+8 r4 | r1 | r8 o5 f+8 r8 a8 >c+8 <a8 r4 | r1 |
        a8 b8 >c+8 e8 r8 c+8 <a4 | b8 >c+8 d+8 f+8 r8 d+8 <b4 | >e4 c+8 <g+8^2 | >d+4 c4 <g+4 r4 |
        o5 f+8 g+8 a8 >c+8 <a4 f+4 | g+8 b8 >d+8 e8 d+4 <b4 | a8 >c+8 e8 g+8 e4 c+4 | d+8 e8 f+8 d+8 <b4 r4 |
        o5 k3 $CM k2
        v15 o5 e8. f+16 g8 b8 > d8 < b8 g4 | f+8. g16 a8 > d8 f+8 d8 < a4 | g8. a16 b8 > e8 g8 e8 < b4 | a8 g8 f+8 g8 e2 |
        e8. f+16 g8 b8 > d8 < b8 g4 | f+8. g16 a8 > d8 c8 < b8 a4 | g4. f+8 e4 < b4 | k0 >b+4. g+8 d+4 r4 |`,
      gl: `
        v7 ${arp(V, { lo: 76, pat: [4, 'r', 'r', 'r', 'r', 'r', 2, 'r', 'r', 'r', 'r', 'r', 5, 'r', 'r', 'r'] })}
        v8 ${arp(S, { lo: 76, pat: BUB })}
        ${rep('r1 |', 4)}
        v9 ${arp(`${C3} ${C4}`, { lo: 78, pat: BUB })}`,
      pf: `
        q8 v10 ${arp(V, { lo: 52, pat: [0, 2, 4, 3, 5, 3, 4, 2], len: 8 })}
        q5 v11 ${blocks(`${S} ${U}`, { lo: 56, ...OFF })}
        q8 v11 ${arp(C3, { lo: 52, pat: WAVE })}
        v12 ${arp(C4, { lo: 54, pat: WAVE })}`,
      str: `
        v8 ${blocks(V, { lo: 54 })}
        @strst v11 ${blocks(S, { lo: 56, ...OFF })}
        @strings v11 ${blocks(U, { lo: 57 })}
        v11 ${blocks(C3, { lo: 59 })}
        v13 ${blocks(C4, { lo: 61 })}`,
      bs: `
        v11 ${bass(V, 'R4. F8 O4 F4', { lo: 37, hi: 48 })}
        v13 ${bass(`${S} ${U} ${C3} ${C4}`, FUNK, { lo: 37, hi: 48 })}`,
      dr: `
        v10 k1 | ${rep('v9 k4 r4 v8 s4 r8 k8 |', 6)} v9 k4 r4 v9 s8 s8 s16 s16 s16 s16 |
        ${rep(D_A, 7)} v12 k8. k16 v11 s8 s8 v10 s16 s16 s16 s16 v12 s8 s8 |
        ${rep('v12 k4 k4 k4 k4 |', 2)} v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v10 s8 | v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 s8 s8 t8 f8 |
        ${rep(D_CH, 7)} v12 k8 k8 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_CH, 7)} v12 k8 k8 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |`,
      hh: `
        v10 c1 | ${rep('v5 h4 h4 h4 h4 |', 7)}
        ${H16C} ${rep(H16, 7)}
        ${rep('v8 h8 o8 h8 o8 h8 o8 h8 o8 |', 3)} v8 h8 o8 h8 o8 r2 |
        ${H16C} ${rep(H16, 7)}
        ${H16C} ${rep(H16, 6)} v11 c4 v8 h8 h8 r2 |`,
    },
    // 裏の旋律：間奏の掛け合いは琵琶、サビは笛
    add: [{ id: 'cn', type: 'inst', pan: -0.3, rev: 0.3, poly: 3, gain: 0.9, mml: `
        [r1 |]8
        @pipa v14 r1 | o5 r8 e8 r8 g+8 >c+8 <g+8 r4 | r1 | o5 r8 >c+8 r8 f+8 e8 c+8 r4 | o5 e2 c+4 e4 | f+2 d+4 f+4 | e4 g+4 e4 c+4 | d+4 g+4 d+4 r4 |
        [r1 |]4
        @fl v11 o5 g2 e4 g4 | a2 f+4 d4 | b2 g4 e4 | g2 b2 | g2 e4 g4 | a2 >d4 <a4 | f+2 b4 a4 | f+2 d+4 r4 |
        v12 o5 a2 f+4 a4 | b2 g+4 b4 | a2 >c+4 <a4 | a2 f+2 | a2 f+4 a4 | g+2 b4 e4 | f+2 c+4 f+4 | d+2 c4 r4 |` }],
  });
});

// 蒸留（STAGE 21）：昇っては滴り落ちる旋律をピアノがオクターブで弾き、チェンバロの 16 分が上り下りを繰り返す。B はバイオリン
song('distillatio', () => {
  const FALL = [6, 5, 4, 3, 5, 4, 3, 2, 4, 3, 2, 1, 3, 2, 1, 0];
  const PRE = 'Am Am F E';
  const A = 'Am C F G Am C Dm E';
  const B = 'F G Em Am Dm Em F E';
  const CH = 'F G Am Am F G Em Am F G C Am Dm E F,G E';
  const LA = `o5 e4. a8 g8 e8 d8 c8 | d8 e8 g8 > c8 < b4 g4 | a4. g8 e8 d8 c8 d8 | < b4 > d4 g2 |
          e4. a8 g8 e8 d8 c8 | d8 e8 g8 > c8 e4 d4 | c4. < a8 g8 e8 d8 e8 | b4. g+8 e2 |`;
  const LC1 = `o4 a16 b16 > c16 d16 e8 a8 g4. e8 | d4. e8 g4 b4 | > c2. < b8 a8 | g8 e8 d8 c8 d8 e8 < a4 |
          a16 b16 > c16 d16 e8 a8 g4. e8 | d4. e8 g4 > d4 | < b2. a8 g8 | e8 d8 c8 < b8 > c8 d8 e4 |`;
  const LC2 = `o5 c16 d16 e16 g16 a8 > c8 < b4. a8 | g4. a8 b4 > d4 | e2. d8 c8 | c8 < b8 a8 g8 a8 b8 > c4 |
          d4. c8 < a4 g4 | g+4. a8 b2 | > c4 < a4 b4 > d4 | < b2 g+4 e4 |`;
  const D_A = 'v12 k4 v11 s4 v12 k4 v11 s4 |';
  const D_B = 'v12 k4 v11 s4 v12 k8 k8 v11 s4 |';
  const D_CH = 'v12 k8 k8 v11 s4 v12 k8 k8 v11 s4 |';
  const H8 = 'v8 h8 h8 h8 h8 h8 h8 h8 h8 |';
  const HC = 'v11 c4 v8 h8 h8 h8 h8 h8 h8 |';
  const H16 = 'v7 h16 h16 v9 o8 v7 h16 h16 v9 h8 v7 h16 h16 v9 o8 v7 h16 h16 v9 h8 |';
  const H16C = 'v11 c4 v7 h16 h16 v9 h8 v7 h16 h16 v9 o8 v7 h16 h16 v9 h8 |';
  SONGS.distillatio = {
    bpm: 164,
    melody: ['pf', 'vn'],
    chords: `${PRE} ${A} ${B} ${CH}`,
    reverb: { size: 0.7, damp: 0.4 },
    gain: 0.9,
    ch: [
      { id: 'pf', type: 'inst', pan: 0.1, rev: 0.2, poly: 6, gain: 1.3, mml: `
        @piano q7 r1 | r1 | r1 | r1 | L
        v14 ${LA}
        ${rep('r1 |', 8)}
        v14 ${LC1}
        ${LC2}` },
      { id: 'pf2', type: 'inst', pan: 0.1, rev: 0.2, poly: 6, gain: 0.8, mml: `
        @piano q7 k-12 r1 | r1 | r1 | r1 | L
        v12 ${LA}
        ${rep('r1 |', 8)}
        v12 ${LC1}
        ${LC2}` },
      { id: 'vn', type: 'inst', pan: -0.15, rev: 0.3, poly: 3, gain: 1.2, mml: `
        @violin q8 r1 | r1 | r1 | r1 | L
        ${rep('r1 |', 8)}
        v13 o6 c4. < b8 a2 | b4. a8 g2 | g4. a8 b4 e4 | a2. r4 | > d4. c8 < a2 | > e4. d8 < b2 | > c4. < b8 a4 > c4 | < b2 g+4 e4 |
        ${rep('r1 |', 8)}
        v12 ${LC2}` },
      { id: 'hp', type: 'inst', pan: 0.3, rev: 0.25, poly: 10, gain: 1.3, mml: `
        @harpsi q8 v10 ${arp(PRE, { lo: 57, pat: RISE })} L
        v10 ${arp(A, { lo: 57, pat: RISE })}
        v11 ${arp(B, { lo: 55, pat: FALL })}
        v11 ${arp(CH, { lo: 52, pat: WAVE })}` },
      { id: 'str', type: 'inst', pan: -0.25, rev: 0.45, poly: 8, gain: 0.5, mml: `
        @strings q8 r1 | r1 | v8 ${blocks('F E', { lo: 55 })} L
        v8 ${blocks(A, { lo: 55 })}
        v10 ${blocks(B, { lo: 52 })}
        v11 ${blocks(CH, { lo: 57 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.85, mml: `
        @ebass q6 r1 | r1 | v13 ${bass('F E', 'R8 R8 R8 O8 R8 R8 R8 O8', { lo: 33, hi: 45 })} L
        ${bass(`${A} ${B} ${CH}`, 'R8 R8 R8 O8 R8 R8 R8 O8', { lo: 33, hi: 45 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.12, mml: `
        r1 | r1 | ${D_A} v12 k8 k8 v11 s8 s8 v10 s16 s16 s16 s16 v12 s8 s8 | L
        ${rep(D_A, 7)} v12 k4 v11 s4 v12 k8 k8 v11 s8 s8 |
        ${rep(D_B, 7)} v12 k8 k8 v11 s8 s8 v10 s16 s16 s16 s16 v12 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |` },
      { id: 'hh', type: 'perc', pan: 0.1, rev: 0.1, gain: 1.6, mml: `
        r1 | r1 | ${H8} v8 h8 h8 h8 h8 r2 | L
        ${HC} ${rep(H8, 7)}
        ${HC} ${rep(H8, 7)}
        ${H16C} ${rep(H16, 7)} ${H16C} ${rep(H16, 6)} v11 c4 v8 h8 h8 r2 |` },
    ],
  };
  // 後半：バイオリンの静かな 2 番 → 5 度ずつ巡る輪をピアノが、次にバイオリンが受け継ぐ → 積み上げて短 3 度上（ハ短調）のサビ → 滴り落ちてイ短調へ
  const V = 'F C Dm Am F C Dm E';
  const S = 'Am Dm G C F Bm7b5 E E';
  const U = 'Dm Em F G Ab Bb G G';
  const C3 = 'Ab Bb Cm Cm Ab Bb Gm Cm';
  const C4 = 'Ab Bb Eb Cm Fm G F,G E';
  const LS = `o5 e4. a8 g8 e8 d8 c8 | f4. e8 d2 | d8 g8 b4. a8 g4 | e2 g8 f8 e8 d8 |
          c8 f8 a4. g8 f4 | f4 d4 <b4 >d4 | e8 f8 e8 d8 <b4 g+4 | b2. r4 |`;
  const LC4 = `o5 c16 d16 e16 g16 a8 > c8 < b4. a8 | g4. a8 b4 > d4 | e2. d8 c8 | c8 < b8 a8 g8 a8 b8 > c4 |
          d4. c8 < a4 g4 | g+4. a8 b2 |`;
  const LE = 'o6 c4 <a4 b4 >d4 | <b2 g+4 e4 |';
  more('distillatio', {
    chords: `${V} ${S} ${S} ${U} ${C3} ${C4}`,
    ch: {
      pf: `
        [r1 |]8 v13 ${LS} [r1 |]16
        v14 k3 ${LC1} ${LC4} k0 ${LE}`,
      pf2: `
        k0 [r1 |]8 v10 k-12 ${LS} [r1 |]16
        v12 k-9 ${LC1} ${LC4} k-12 ${LE}`,
      vn: `
        v13 o5 a4. g8 f4 a4 | g4. e8 c2 | d4. e8 f4 a4 | a2 e4 r4 |
        f4. g8 a4 >c4 | <g4. a8 >c4 e4 | d4. c8 <a4 f4 | g+2 b4 r4 |
        v8 ${pads(S, { lo: 62 })}
        v14 o5 a2 >c4 <a4 | a4. >d8 f2 | d4. c8 <b4 g4 | >c2 e4 <g4 |
        a4. >c8 f4 c4 | d4. c8 <b4 f4 | g+4. b8 >e4 d4 | <b2 g+4 r4 |
        v13 o5 d4. e8 f4 a4 | e4. g8 b4 g4 | f4. g8 a4 >c4 | <g4. a8 b4 >d4 |
        c4. <b-8 a-4 >e-4 | d4. c8 <b-4 >f4 | d4 <b4 >d4 f4 | d2. r4 |
        v11 o5 c2 e-4 a-4 | b-2 f4 d4 | e-2 g4 >c4 | <g2 e-2 | a-2 e-4 a-4 | b-2 >d4 <b-4 | b-2 g4 d4 | e-2 c4 e-4 |
        v13 k3 ${LC4} k0 ${LE}`,
      hp: `
        v9 ${arp(V, { lo: 55, pat: [0, 1, 2, 3, 4, 3, 2, 1], len: 8 })}
        v10 ${arp(S, { lo: 57, pat: [0, 2, 1, 3, 2, 4, 3, 5], len: 8 })}
        v10 ${arp(S, { lo: 55, pat: FALL })}
        v11 ${arp(U, { lo: 55, pat: RISE })}
        ${arp(`${C3} ${C4}`, { lo: 55, pat: WAVE })}`,
      str: `
        v8 ${blocks(V, { lo: 53 })}
        v8 ${blocks(S, { lo: 53 })}
        v9 ${blocks(S, { lo: 57 })}
        v11 ${blocks(U, { lo: 57 })}
        v12 ${blocks(C3, { lo: 60 })}
        v13 ${blocks(C4, { lo: 62 })}`,
      bs: `
        v11 ${bass(V, 'R4. F8 O4 F4', { lo: 33, hi: 45 })}
        v12 ${bass(S, 'R4 r8 R8 O4 L4', { lo: 33, hi: 45 })}
        v13 ${bass(`${S} ${U} ${C3} ${C4}`, 'R8 R8 R8 O8 R8 R8 R8 O8', { lo: 33, hi: 45 })}`,
      dr: `
        v10 k1 | ${rep('v9 k4 r4 v8 s4 r4 |', 6)} v9 k4 r4 v9 s8 s8 s8 s8 |
        ${rep('v11 k4 v9 s4 v11 k4 v9 s4 |', 7)} v11 k4 v10 s4 v11 k8 k8 s8 s8 |
        ${rep(D_B, 7)} v12 k8 k8 v11 s8 s8 v10 s16 s16 s16 s16 v12 s8 s8 |
        ${rep('v12 k4 k4 k4 k4 |', 4)} ${rep('v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v10 s8 |', 2)} v10 s16 s16 s16 s16 s16 s16 s16 s16 v11 s16 s16 s16 s16 s16 s16 s16 s16 | v12 s8 s8 t8 t8 m8 f8 r4 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |`,
      hh: `
        v10 c1 | ${rep('v5 h4 h4 h4 h4 |', 7)}
        ${rep('v6 h8 h8 h8 h8 h8 h8 h8 h8 |', 8)}
        ${HC} ${rep(H8, 7)}
        ${HC} ${rep(H8, 5)} v8 o8 o8 o8 o8 o8 o8 o8 o8 | r1 |
        ${H16C} ${rep(H16, 7)} ${H16C} ${rep(H16, 6)} v11 c4 v8 h8 h8 r2 |`,
    },
  });
});

// 凝固（STAGE 22）：3 連のファンファーレが主題。サビの後半は同じ旋律を長調の響きで鳴らし、合唱とホルンを重ねて明るく閉じる
song('coagulatio', () => {
  const PRE = 'Em Em C B';
  const RIFF = 'Em G C B';
  const A = 'Em C D Bm Em C Am B';
  const B = 'Am Bm C D';
  const CH = 'Em C D Em C D B B';
  const CH2 = 'C D G Em C D G G';
  const FAN = { rh: ['12', '12', '12', '4.', '8', '4'] };
  const D_A = 'v12 k4 v11 s4 v12 k8 k8 v11 s4 |';
  const D_CH = 'v12 k8 k8 v11 s4 v12 k8 k8 v11 s4 |';
  const H8 = 'v8 h8 h8 h8 h8 h8 h8 h8 h8 |';
  const HC = 'v11 c4 v8 h8 h8 h8 h8 h8 h8 |';
  const HO = 'v8 h8 o8 h8 o8 h8 o8 h8 o8 |';
  const HOC = 'v12 c4 v8 h8 o8 h8 o8 h8 o8 |';
  SONGS.coagulatio = {
    bpm: 168,
    melody: 'tp',
    chords: `${PRE} ${RIFF} ${A} ${B} ${CH} ${CH2}`,
    reverb: { size: 0.8, damp: 0.35 },
    gain: 0.94,
    pat: {
      CM: `v14 < b12 b12 b12 > e4. d8 < b4 | g12 g12 g12 b4. a8 g4 | a12 a12 a12 > d4. < b8 a4 | g4. f+8 e2 |
        b12 b12 b12 > e4. d8 < b4 | a12 a12 a12 > d4. e8 d4 | d+2 < f+4 b4 | f+2. r4 |`,
      CM2: `b12 b12 b12 > e4. d8 < b4 | a12 a12 a12 > d4. < b8 a4 | b4. a8 b4 > d4 | e2. d8 < b8 |
        b12 b12 b12 > e4. d8 e4 | f+2. e8 d8 | d4. < b8 g4 b4 | g2. r4 |`,
      CH2H: `v11 o4 g12 g12 g12 > c4. < b8 g4 | f+12 f+12 f+12 b4. g8 f+4 | g4. f+8 g4 b4 | b2. a8 g8 |
        g12 g12 g12 > c4. < b8 > c4 | < a2. g8 f+8 | b4. g8 d4 g4 | b2. r4 |`,
    },
    ch: [
      { id: 'tp', type: 'inst', pan: 0.05, rev: 0.25, poly: 3, gain: 1.6, mml: `
        @zpet q7 r1 | r1 | r1 | r1 | L
        r1 | r1 | r1 | r1 |
        v13 o4 b4 > e4. f+8 g4 | g4. f+8 e2 | f+4 a4. g8 f+4 | d4. e8 f+2 |
        < b4 > e4. f+8 g4 | b4. a8 g2 | a4. g8 e4 a4 | f+4. e8 d+2 |
        e8 f+8 g8 a8 g4 e4 | f+8 g8 a8 b8 a4 f+4 | g8 a8 b8 > d8 < b4 g4 | f+4. a8 > d2 |
        $CM
        $CM2` },
      { id: 'hm', type: 'inst', pan: -0.3, rev: 0.3, poly: 3, gain: 1.0, mml: `
        @horn q8 r1 | r1 | r1 | r1 | L
        [r1 |]24
        $CH2H` },
      { id: 'cho', type: 'inst', pan: 0, rev: 0.5, poly: 8, gain: 0.6, mml: `
        @cha q8 r1 | r1 | r1 | r1 | L
        ${rep('r1 |', 12)}
        v9 ${blocks(B, { lo: 60 })}
        v11 ${blocks(CH, { lo: 60 })}
        v11 ${blocks(CH2, { lo: 62 })}` },
      { id: 'pf', type: 'inst', pan: 0.25, rev: 0.2, poly: 10, gain: 0.7, mml: `
        @piano q8 v10 ${arp(PRE, { lo: 52, pat: RISE })} L
        v12 ${arp(RIFF, { lo: 52, pat: RISE })}
        v10 ${arp(A, { lo: 50, pat: WAVE })}
        v11 ${arp(B, { lo: 52, pat: RISE })}
        v12 ${arp(`${CH} ${CH2}`, { lo: 52, pat: WAVE })}` },
      { id: 'str', type: 'inst', pan: -0.2, rev: 0.4, poly: 8, gain: 0.6, mml: `
        @strst q8 r1 | r1 | v11 ${blocks('C B', { lo: 55, ...FAN })} L
        v12 ${blocks(RIFF, { lo: 55, ...FAN })}
        @strings v8 ${blocks(A, { lo: 52 })}
        v10 ${blocks(B, { lo: 55 })}
        v11 ${blocks(CH, { lo: 55 })}
        v12 ${blocks(CH2, { lo: 59 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.85, mml: `
        @ebass q6 r1 | r1 | v13 ${bass('C B', 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 36, hi: 47 })} L
        ${bass(`${RIFF} ${A} ${B} ${CH} ${CH2}`, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 36, hi: 47 })}` },
      { id: 'tim', type: 'inst', pan: 0, rev: 0.3, poly: 3, gain: 0.9, mml: `
        @timp q8 r1 | r1 | v12 ${bass('C B', 'R4 r2.', { lo: 40, hi: 51 })} L
        v13 ${bass(RIFF, 'R12 R12 R12 R4. R8 R4', { lo: 40, hi: 51 })}
        v11 ${bass(`${A} ${B}`, 'R4 r2.', { lo: 40, hi: 51 })}
        v13 ${bass(`${CH} ${CH2}`, 'R4 r4 R4 r4', { lo: 40, hi: 51 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.12, mml: `
        r1 | r1 | ${D_A} v12 k8 k8 v11 s8 s8 v10 s16 s16 s16 s16 v12 s8 s8 | L
        ${rep(D_A, 3)} v12 k4 v11 s4 v12 k8 k8 v11 s8 s8 |
        ${rep(D_A, 7)} v12 k4 v11 s4 v12 k8 k8 v11 s8 s8 |
        ${rep(D_CH, 3)} v12 k8 k8 v11 s8 s8 v10 s16 s16 s16 s16 v12 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |` },
      { id: 'hh', type: 'perc', pan: 0.1, rev: 0.12, gain: 1.6, mml: `
        r1 | r1 | ${H8} v8 h8 h8 h8 h8 r2 | L
        ${HC} ${rep(H8, 3)}
        ${HC} ${rep(H8, 3)} ${HC} ${rep(H8, 3)}
        ${HC} ${rep(H8, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v12 c4 v8 h8 h8 r2 |` },
    ],
  };
  // 後半：ホルンの静かな歌 → 三連の号令とティンパニの応酬 → 積み上げて全音上（嬰ヘ短調）のサビ、長調の合唱 → 頭へ戻す道
  const V = 'C G Am Em C G A B';
  const S = 'Em F Em F Em F D B';
  const U = 'C D Em G Am Bm D C#';
  const C3 = 'F#m D E F#m D E C# C#';
  const C4 = 'D E A F#m D E A A';
  const Z = 'C D G Em Am C B7sus4 B';
  more('coagulatio', {
    chords: `${V} ${S} ${U} ${C3} ${C4} ${Z}`,
    ch: {
      tp: `
        [r1 |]8
        v13 o5 b12 b12 b12 >e4. <b8 >e4 | c4. <a8 f2 | b12 b12 b12 >e4. f+8 g4 | f4. c8 <a2 |
        >e12 e12 e12 g4. e8 <b4 | >c12 c12 c12 f4. c8 <a4 | >d4. <a8 f+4 a4 | b2. r4 |
        o5 e8 f+8 g8 a8 g4 e4 | f+8 g8 a8 b8 a4 f+4 | g8 a8 b8 >d8 <b4 g4 | b8 >c8 d8 g8 d4 <b4 |
        >c4. <b8 a4 >e4 | d4. c+8 <b4 >f+4 | f+4. e8 d4 <a4 | g+2 >c+4 r4 |
        o6 k2 $CM o5 v14 $CM2 k0
        v13 o5 e4. f+8 g4 e4 | f+4. g8 a4 >d4 | <b2 g4 d4 | e2. r4 |
        a4. b8 >c4 <a4 | >e4. d8 c4 <g4 | b4. a8 f+4 e4 | d+2 f+4 r4 |`,
      hm: `
        v14 o5 e4. d8 c4 <g4 | b4. >d8 g2 | e4. d8 c4 e4 | <b2. r4 |
        >e4. f+8 g4 e4 | d4. <b8 >d4 g4 | a4. g8 e4 c+4 | f+2 d+4 r4 |
        v11 [r1 |]6 o4 a2 f+2 | f+2 d+4 r4 |
        o4 g1 | a1 | b1 | b1 | >c1 | <b1 | a1 | >c+2 <g+4 r4 |
        k2 o4 g2 b2 | g2 >c2 | <f+2 a2 | g2 b2 | g2 >c2 | <f+2 a2 | f+2 d+2 | d+2. r4 | $CH2H k0
        o4 g1 | f+1 | g1 | g1 | e1 | g1 | f+2 e2 | d+2. r4 |`,
      cho: `
        v7 ${blocks(V, { lo: 55 })}
        [r1 |]8
        v10 ${blocks(U, { lo: 60 })}
        v11 ${blocks(C3, { lo: 61 })}
        v12 ${blocks(C4, { lo: 64 })}
        v8 ${blocks(Z, { lo: 59 })}`,
      pf: `
        v10 ${arp(V, { lo: 52, pat: [0, 2, 4, 3, 5, 3, 4, 2], len: 8 })}
        v11 ${arp(S, { lo: 52, pat: RISE })}
        v11 ${arp(U, { lo: 54, pat: RISE })}
        v12 ${arp(`${C3} ${C4}`, { lo: 54, pat: WAVE })}
        v10 ${arp(Z, { lo: 52, pat: WAVE })}`,
      str: `
        v8 ${blocks(V, { lo: 52 })}
        @strst v12 ${blocks(S, { lo: 55, ...FAN })}
        @strings v11 ${blocks(U, { lo: 55 })}
        v12 ${blocks(C3, { lo: 57 })}
        v13 ${blocks(C4, { lo: 61 })}
        v9 ${blocks(Z, { lo: 55 })}`,
      bs: `
        v11 ${bass(V, 'R4. F8 O4 F4', { lo: 36, hi: 47 })}
        v13 ${bass(`${S} ${U} ${C3} ${C4} ${Z}`, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 36, hi: 47 })}`,
      tim: `
        [r1 |]8
        v13 ${bass(S, 'R12 R12 R12 R4. R8 R4', { lo: 40, hi: 51 })}
        v11 ${bass(U, 'R4 r2.', { lo: 40, hi: 51 })}
        v13 ${bass(`${C3} ${C4}`, 'R4 r4 R4 r4', { lo: 40, hi: 51 })}
        v11 ${bass(Z, 'R4 r2.', { lo: 40, hi: 51 })}`,
      dr: `
        v10 k1 | ${rep('v9 k4 r4 v8 s4 r4 |', 6)} v9 k4 r4 v9 s8 s8 s16 s16 s16 s16 |
        ${rep(D_A, 7)} v12 k4 v11 s8 s8 v10 s16 s16 s16 s16 v12 s8 s8 |
        ${rep('v12 k4 k4 k4 k4 |', 4)} ${rep('v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v10 s8 v12 k8 v10 s8 |', 2)} v10 s16 s16 s16 s16 s16 s16 s16 s16 v11 s16 s16 s16 s16 s16 s16 s16 s16 | v12 s8 s8 t8 t8 m8 f8 r4 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |
        ${rep(D_A, 7)} v12 k4 v11 s8 s8 v10 s16 s16 s16 s16 v12 s8 s8 |`,
      hh: `
        v10 c1 | ${rep('v5 h4 h4 h4 h4 |', 7)}
        ${HC} ${rep(H8, 3)} ${HC} ${rep(H8, 3)}
        ${HC} ${rep(H8, 5)} v8 o8 o8 o8 o8 o8 o8 o8 o8 | r1 |
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v12 c4 v8 h8 h8 r2 |
        ${HC} ${rep(H8, 6)} v8 h8 h8 h8 h8 r2 |`,
    },
  });
});

// 第4章の中ボス：C の連打と跳ねるオクターブのリフ。サビは E♭→D→C と下りていく主題をシンセとトランペットで重ねる
song('boss4', () => {
  const JAG = [0, 4, 1, 5, 2, 6, 3, 7, 4, 7, 3, 6, 2, 5, 1, 4];
  const PRE = 'Cm G';
  const RIFF = 'Cm Ab Fm G';
  const A = 'Cm Ab Bb Cm Fm G Ab G';
  const B = 'Fm Gm Ab Bb';
  const CH = 'Ab Bb Cm Cm Ab Bb G G Fm G Eb Ab Fm G Ab,Bb G';
  const GAL = 'R16 R16 O8 R16 R16 O8 R16 R16 O8 R16 R16 O8';
  const LCH = `o6 e-4. d8 c4 e-4 | d4. c8 < b-4 > d4 | c4. < b-8 g4 > c4 | < g8 b-8 > c8 d8 e-2 |
          e-4. d8 c4 e-4 | d4. c8 < b-4 > d4 | < b4. > c8 d4 < b4 | > d2. r4 |
          < f8 g8 > c4 c8 d8 e-4 | d8 c8 < b4 b8 > c8 d4 | < b-4. > c8 d4 e-4 | c4. d8 e-2 |
          f2. e-8 c8 | d4. < b8 g4 b4 | > c4 e-4 d4 < b-4 | b2. r4 |`;
  const D_R = 'v12 k8 k8 v11 s4 v12 k8 k8 v11 s4 |';
  const D_A = 'v12 k4 v11 s4 v12 k8 k8 v11 s4 |';
  const D_CH = 'v12 k8 v11 s8 v12 k8 v11 s8 v12 k8 v11 s8 v12 k8 v11 s8 |';
  const H8 = 'v8 h8 h8 h8 h8 h8 h8 h8 h8 |';
  const HC = 'v11 c4 v8 h8 h8 h8 h8 h8 h8 |';
  const H16 = 'v7 h16 h16 v9 h8 v7 h16 h16 v9 o8 v7 h16 h16 v9 h8 v7 h16 h16 v9 o8 |';
  const H16C = 'v12 c4 v7 h16 h16 v9 o8 v7 h16 h16 v9 h8 v7 h16 h16 v9 o8 |';
  SONGS.boss4 = {
    bpm: 172,
    melody: ['ld', 'tp'],
    chords: `${PRE} ${RIFF} ${A} ${B} ${CH}`,
    reverb: { size: 0.6, damp: 0.45 },
    gain: 1.08,
    ch: [
      { id: 'ld', type: 'inst', pan: 0.1, rev: 0.18, poly: 3, gain: 1.3, mml: `
        @zlead q6 r1 | r1 | L
        v12 o5 c8 > c8 < c8 b-8 c8 g8 b-8 > c8 | < c8 > c8 < c8 b-8 c8 g8 e-8 g8 | c8 > c8 < c8 b-8 c8 f8 g8 f8 | < b8 > b8 < b8 > g8 d8 g8 b8 > d8 |
        q7 v13 < c8 e-8 g4. f8 e-4 | e-8 g8 > c4. < b-8 g4 | d8 f8 b-4. > c8 d4 | e-4. d8 c2 |
        < f8 g8 > c4. < b-8 g4 | g8 b8 > d4. c8 < b4 | > c8 d8 e-4. d8 c4 | < b2. r4 |
        r1 | r1 | r1 | r1 |
        v14 ${LCH}` },
      { id: 'tp', type: 'inst', pan: -0.15, rev: 0.22, poly: 3, gain: 1.2, mml: `
        @zpet q7 r1 | r1 | L
        [r1 |]12
        v12 o5 f1 | g1 | > c1 | d1 |
        v13 ${LCH}` },
      { id: 'pf', type: 'inst', pan: 0.25, rev: 0.15, poly: 10, gain: 0.7, mml: `
        @piano q8 v11 ${arp(PRE, { lo: 50, pat: JAG })} L
        v12 ${arp(RIFF, { lo: 50, pat: JAG })}
        v10 ${arp(A, { lo: 48, pat: WAVE })}
        v11 ${arp(B, { lo: 52, pat: RISE })}
        v12 ${arp(CH, { lo: 50, pat: JAG })}` },
      { id: 'str', type: 'inst', pan: -0.25, rev: 0.4, poly: 8, gain: 0.5, mml: `
        @strings q8 v9 ${blocks(PRE, { lo: 55 })} L
        v9 ${blocks(`${RIFF} ${A}`, { lo: 55 })}
        v10 ${blocks('Fm', { lo: 55 })} v11 ${blocks('Gm', { lo: 55 })} v12 ${blocks('Ab', { lo: 55 })} v13 ${blocks('Bb', { lo: 55 })}
        v12 ${blocks(CH, { lo: 57 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.55, mml: `
        @sqbass q6 v13 ${bass(PRE, GAL, { lo: 36, hi: 47 })} L
        ${bass(`${RIFF} ${A} ${B} ${CH}`, GAL, { lo: 36, hi: 47 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.1, mml: `
        v12 k8 k8 v11 s4 v12 k8 k8 v11 s4 | v12 k8 v10 s16 s16 v11 s8 s8 s16 s16 s16 s16 v12 s8 s8 | L
        ${rep(D_R, 3)} v12 k8 k8 v11 s4 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_A, 7)} v12 k4 v11 s4 v12 k8 k8 v11 s8 s8 |
        ${rep(D_R, 3)} v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 s8 s8 v13 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |` },
      { id: 'hh', type: 'perc', pan: 0.1, rev: 0.1, gain: 1.6, mml: `
        v11 c4 v8 h8 h8 h8 h8 h8 h8 | v8 h8 h8 h8 h8 r2 | L
        ${H16C} ${rep(H16, 3)}
        ${HC} ${rep(H8, 3)} ${HC} ${rep(H8, 3)}
        ${HC} ${H8} ${H8} r1 |
        ${H16C} ${rep(H16, 3)} ${H16C} ${rep(H16, 3)}
        ${H16C} ${rep(H16, 3)} ${H16C} ${rep(H16, 2)} v12 c4 v8 h8 h8 r2 |` },
    ],
  };
  // 後半：トランペットの独奏 → 4 小節で駆け上がる → 全音上（ニ短調）のサビ
  const V = 'Ab Bb Gm Cm Fm Bb G G';
  const U = 'Fm Gm Ab A';
  const C3 = 'Bb C Dm Dm Bb C A A Gm A F Bb Gm A Bb,C G';
  const L3 = `k2 ${LCH.replace(/b2\. r4 \|\s*$/, '')} k0 b2. r4 |`;
  more('boss4', {
    intro: 2,
    chords: `${V} ${U} ${C3}`,
    ch: {
      ld: `
        [r1 |]3 r2 o5 c8 e-8 g8 >c8 | [r1 |]3 o5 g8 b8 >d8 <b8 g8 d8 <b4 |
        v13 o5 f1 | g1 | a-1 | a1 |
        v14 ${L3}`,
      tp: `
        v14 o5 c4. <b-8 >c4 e-4 | d4. c8 <b-4 f4 | g4. b-8 >d4 g4 | e-2 c4 r4 | a-4. g8 f4 c4 | d4. f8 b-4 f4 | g4. f8 d4 <b4 | >d2 g4 r4 |
        v13 o5 c4 f4 a-4 >c4 | <d4 g4 b-4 >d4 | <e-4 a-4 >c4 e-4 | <e4 a4 >c+4 e4 |
        ${L3}`,
      pf: `
        v10 ${arp(V, { lo: 50, pat: [0, 2, 4, 3, 5, 3, 4, 2], len: 8 })}
        v11 ${arp(U, { lo: 53, pat: RISE })}
        v12 ${arp(C3, { lo: 52, pat: JAG })}`,
      str: `
        v9 ${blocks(V, { lo: 53 })}
        v12 ${blocks(U, { lo: 56 })}
        v13 ${blocks(C3, { lo: 59 })}`,
      bs: `
        v12 ${bass(V, 'R4. F8 O4 F4', { lo: 36, hi: 47 })}
        v13 ${bass(`${U} ${C3}`, GAL, { lo: 36, hi: 47 })}`,
      dr: `
        v11 k1 | ${rep('v10 k4 r4 v9 s4 k8 k8 |', 6)} v10 k4 r4 v9 s8 s8 s16 s16 s16 s16 |
        ${rep(D_R, 3)} v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 s8 s8 v13 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |`,
      hh: `
        v11 c1 | ${rep('v6 h4 h4 h4 h4 |', 7)}
        ${HC} ${H8} ${H8} r1 |
        ${H16C} ${rep(H16, 3)} ${H16C} ${rep(H16, 3)}
        ${H16C} ${rep(H16, 3)} ${H16C} ${rep(H16, 2)} v12 c4 v8 h8 h8 r2 |`,
    },
  });
});

// 大いなる業（第4章の最終ボス）：前半はバイオリンが流れるように歌い、後半で雰囲気を変えてトランペットとバイオリンが重なる激しいサビ。最後は長調の和音で光が差す
song('opus', () => {
  const JAG = [0, 4, 1, 5, 2, 6, 3, 7, 4, 7, 3, 6, 2, 5, 1, 4];
  const PRE = 'Fm Fm Db C';
  const A = 'Fm Db Eb Fm Bbm C Db C';
  const A2 = 'Fm Db Eb Cm Db Eb C C';
  const CH = 'Db Eb Fm Fm Db Eb C C Bbm C Fm Db Bbm C Db,Eb F';
  const LCH = `o5 f4 a-4 > c4. < b-8 | b-2 g4 > e-4 | c2. < b-8 a-8 | a-4. g8 f2 |
          f4 a-4 > c4. < b-8 | b-4. > c8 e-4 c4 | e2 c4 < g4 | g2. r4 |
          f8 b-8 > c4. < b-8 f4 | g8 > c8 e4. c8 < g4 | a-8 > c8 f2 e-8 c8 | c4. < b-8 a-2 |
          b-4. a-8 f4 b-4 | > e4. c8 < b-4 g4 | a-4 f4 g4 b-4 | a2. r4 |`;
  const D_H = 'v12 k4 r4 v11 s4 r4 |';
  const D_A = 'v12 k4 v11 s4 v12 k8 k8 v11 s4 |';
  const D_CH = 'v12 k8 k8 v11 s4 v12 k8 k8 v11 s4 |';
  const H8 = 'v8 h8 h8 h8 h8 h8 h8 h8 h8 |';
  const HC = 'v11 c4 v8 h8 h8 h8 h8 h8 h8 |';
  const HO = 'v8 h8 o8 h8 o8 h8 o8 h8 o8 |';
  const HOC = 'v12 c4 v8 h8 o8 h8 o8 h8 o8 |';
  SONGS.opus = {
    bpm: 176,
    melody: ['vn', 'tp'],
    chords: `${PRE} ${A} ${A2} ${CH}`,
    reverb: { size: 0.8, damp: 0.35 },
    gain: 0.88,
    ch: [
      { id: 'vn', type: 'inst', pan: -0.1, rev: 0.3, poly: 3, gain: 1.3, mml: `
        @violin q8 r1 | r1 | r1 | r1 | L
        v13 o5 c2 f4 g4 | a-4. g8 f2 | g2 b-4 g4 | f2. c4 | f4. g8 b-4 > c4 | c2 < b-4 g4 | a-4. b-8 > c2 | < g2. e4 |
        f2 a-4 > c4 | c4. < b-8 a-2 | b-2 > e-4 < b-4 | > c2. < g4 | a-4. b-8 > c4 e-4 | e-2 < b-4 g4 | > c4. < b-8 g4 e4 | g2. r4 |
        q7 v13 ${LCH}` },
      { id: 'tp', type: 'inst', pan: 0.15, rev: 0.25, poly: 3, gain: 1.3, mml: `
        @zpet q7 r1 | r1 | r1 | r1 | L
        [r1 |]16
        v14 ${LCH}` },
      { id: 'cho', type: 'inst', pan: 0, rev: 0.5, poly: 8, gain: 0.55, mml: `
        @cha q8 r1 | r1 | r1 | r1 | L
        [r1 |]16
        v11 ${blocks(CH, { lo: 60 })}` },
      { id: 'pf', type: 'inst', pan: 0.25, rev: 0.18, poly: 10, gain: 0.7, mml: `
        @piano q8 v11 ${arp(PRE, { lo: 50, pat: JAG })} L
        v10 ${arp(A, { lo: 50, pat: WAVE })}
        v11 ${arp(A2, { lo: 50, pat: JAG })}
        v12 ${arp(CH, { lo: 52, pat: RISE })}` },
      { id: 'str', type: 'inst', pan: -0.25, rev: 0.45, poly: 8, gain: 0.5, mml: `
        @strings q8 r1 | r1 | v9 ${blocks('Db C', { lo: 55 })} L
        v9 ${blocks(A, { lo: 53 })}
        v10 ${blocks(A2, { lo: 55 })}
        v12 ${blocks(CH, { lo: 57 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.8, mml: `
        @ebass q6 r1 | r1 | v13 ${bass('Db C', 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 36, hi: 47 })} L
        ${bass(A, 'R4 R8 O8 R4 R8 O8', { lo: 36, hi: 47 })}
        ${bass(`${A2} ${CH}`, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 36, hi: 47 })}` },
      { id: 'tim', type: 'inst', pan: 0, rev: 0.3, poly: 3, gain: 0.8, mml: `
        @timp q8 v11 ${bass(PRE, 'R4 r2.', { lo: 41, hi: 52 })} L
        [r1 |]16
        v12 ${bass(CH, 'R4 r2.', { lo: 41, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.12, mml: `
        r1 | r1 | ${D_A} v12 k8 k8 v11 s8 s8 v10 s16 s16 s16 s16 v12 s8 s8 | L
        ${rep(D_H, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s8 s8 s8 |
        ${rep(D_A, 7)} v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 s8 s8 v13 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |` },
      { id: 'hh', type: 'perc', pan: 0.1, rev: 0.12, gain: 1.6, mml: `
        r1 | r1 | ${H8} v8 h8 h8 h8 h8 r2 | L
        ${HC} ${rep(H8, 7)}
        ${HC} ${rep(H8, 6)} r1 |
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v12 c4 v8 h8 h8 r2 |` },
    ],
  };
  // 後半：バイオリンの静かな歌 → トランペットとバイオリンの一小節ずつの応酬 → 短 3 度上のサビ。長調で閉じて頭へ
  const V = 'Db Ab Eb Fm Bbm Fm Gb C';
  const W = 'Fm Gb Fm Gb Db Eb Gb Eb';
  const C3 = 'E Gb Abm Abm E Gb Eb Eb Dbm Eb Abm E Dbm Eb E,Gb Ab';
  more('opus', {
    chords: `${V} ${W} ${C3}`,
    ch: {
      vn: `
        q8 v14 o5 a-4. b-8 a-4 f4 | e-4. f8 a-4 >c4 | <b-4. a-8 g4 b-4 | a-2 f4 r4 | f4. g8 b-4 >d-4 | c4. <b-8 a-4 f4 | g-4. a-8 b-4 >d-4 | c2 <g4 r4 |
        q7 r1 | o5 d-8 g-8 b-8 >d-8 r8 d-8 <b-8 g-8 | r1 | o5 d-8 g-8 b-8 >d-8 r8 g-8 f8 d-8 | o5 d-2 f2 | e-2 g2 | g-2 b-2 | g2. r4 |
        v14 k3 ${LCH} k0`,
      tp: `
        [r1 |]8
        v13 o5 c8 f8 a-8 >c8 r8 c8 <a-8 f8 | r1 | o5 c8 f8 a-8 >c8 r8 f8 e-8 c8 | r1 | o5 a-4. g8 f4 d-4 | b-4. a-8 g4 e-4 | b-4 >d-4 g-4 d-4 | e-2. r4 |
        v14 k3 ${LCH} k0`,
      cho: `
        v8 ${blocks(V, { lo: 53 })}
        [r1 |]4 v11 ${blocks('Db Eb Gb Eb', { lo: 58 })}
        v12 ${blocks(C3, { lo: 62 })}`,
      pf: `
        v10 ${arp(V, { lo: 50, pat: [0, 2, 4, 3, 5, 3, 4, 2], len: 8 })}
        v11 ${arp(W, { lo: 50, pat: JAG })}
        v12 ${arp(C3, { lo: 54, pat: RISE })}`,
      str: `
        v8 ${blocks(V, { lo: 53 })}
        v10 ${blocks(W, { lo: 55 })}
        v13 ${blocks(C3, { lo: 59 })}`,
      bs: `
        v11 ${bass(V, 'R4. F8 O4 F4', { lo: 36, hi: 47 })}
        v13 ${bass(`${W} ${C3}`, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 36, hi: 47 })}`,
      tim: `
        [r1 |]8
        v12 ${bass(W, 'R4 r4 R8 R8 R4', { lo: 41, hi: 52 })}
        ${bass(C3, 'R4 r2.', { lo: 41, hi: 52 })}`,
      dr: `
        v10 k1 | ${rep('v9 k4 r4 v8 s4 r4 |', 6)} v9 k4 r4 v9 s8 s8 s16 s16 s16 s16 |
        ${rep(D_A, 7)} v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 s8 s8 v13 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_CH, 7)} v12 k4 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |`,
      hh: `
        v10 c1 | ${rep('v5 h4 h4 h4 h4 |', 7)}
        ${HC} ${rep(H8, 6)} r1 |
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v12 c4 v8 h8 h8 r2 |`,
    },
  });
});

// 円環（ウロボロスの第二形態）：輪の曲。サビの終わりの ♭VII が次の調の V になり、短 3 度ずつ上がって 4 回で元の調へ戻る（ト短調 → 変ロ短調 → 嬰ハ短調 → ホ短調 → 頭）。
// A はバイオリンの旋律を、トランペットが 2 小節あとから 1 オクターブ下で追いかけるカノン
song('ouroboros', () => {
  const PRE = 'Gm Gm Eb D';
  const R = 'Gm Gm Eb F';
  const A = 'Gm F Eb F Gm F Eb F';
  const B = 'Cm Cm Dm Dm Eb Eb F D';
  const C1 = 'Eb F Gm Gm Cm D Eb F';
  const C2 = 'Gb Ab Bbm Bbm Ebm F Gb Ab';
  const V = 'C#m A E B C#m A F#m G#';
  const C3 = 'A B C#m C#m F#m G# A B';
  const C4 = 'C D Em Em Am B C D';
  // サビの旋律と対旋律（ト短調で書いて k で移調する）
  const CH = `o5 g4. a8 b-4 > d4 | c4. < b-8 a4 > c4 | < b-4. a8 g4 d4 | g2. r8 d8 |
          g8 b-8 > c4. < b-8 g4 | a8 > c8 d4. c8 < a4 | b-8 > d8 g4. f8 d4 | f4. d8 c4 < a4 |`;
  const CT = `o5 b-2. > d4 | c2. < a4 | b-2 > d2 | d4 c4 < b-4 g4 | > c2 < g2 | f+2 a2 | g2 b-2 | a2 f2 |`;
  // カノンの旋律（2 小節ずつ 4 句）
  const K = (o) => `o${o} d4. g8 a4 b-4 | a4. g8 f2 | > d2 c4 < g4 | a4. b-8 > c4 < f4 | b-4. a8 g4 > g4 | f4. d8 c2 |`;
  // 輪のように上って下りるピアノの刻み
  const LOOP = [0, 3, 1, 4, 2, 5, 3, 6, 4, 6, 3, 5, 2, 4, 1, 3];
  const OCT = 'R8 O8 R8 O8 R8 O8 R8 O8';
  const D_A = 'v12 k4 v11 s8 v12 k8 k8 k8 v11 s4 |';
  const D_B = 'v12 k8 k8 v11 s4 v12 k8 k8 v11 s4 |';
  const D_C = 'v12 k8 k16 k16 v11 s8 v12 k8 k8 k16 k16 v11 s8 v12 k8 |';
  const FILL = 'v12 k8 v11 s16 s16 s8 s8 v11 t16 t16 m16 m16 f8 f8 |';
  const H8 = 'v8 h8 h8 h8 h8 h8 h8 h8 h8 |';
  const HC = 'v11 c4 v8 h8 h8 h8 h8 h8 h8 |';
  const HO = 'v8 h8 o8 h8 o8 h8 o8 h8 o8 |';
  const HOC = 'v12 c4 v8 h8 o8 h8 o8 h8 o8 |';
  const H16 = 'v7 h16 h16 v9 o8 v7 h16 h16 v9 o8 v7 h16 h16 v9 o8 v7 h16 h16 v9 o8 |';
  const H16C = 'v12 c4 v7 h16 h16 v9 o8 v7 h16 h16 v9 o8 v7 h16 h16 v9 o8 |';
  SONGS.ouroboros = {
    bpm: 172,
    melody: ['vn', 'tp'],
    chords: `${PRE} ${R} ${A} ${B} ${C1} ${C2} ${V} ${C3} ${C4}`,
    reverb: { size: 0.8, damp: 0.35 },
    gain: 0.86,
    ch: [
      { id: 'vn', type: 'inst', pan: -0.12, rev: 0.3, poly: 3, gain: 1.25, mml: `
        @violin q8 r1 | r1 | v11 o5 g2 > d2 | f+2. r4 | L
        v12 o5 [d8 g8 b-8 g8 > d8 < b-8 g8 d8 |]2 e-8 g8 b-8 g8 > d8 < b-8 g8 e-8 | f8 a8 > c8 < a8 > f8 c8 < a8 f8 |
        v13 ${K(5)} > d4. c8 < b-4 > d4 | c2 < a2 |
        o5 g4. f8 g4 b-4 | > c2 < g2 | a4. g8 a4 > c4 | d2 < a2 | b-4. a8 b-4 > d4 | g4. f8 d4 < b-4 | > c4. d8 f4 a4 | f+2. r4 |
        v12 ${CT}
        v13 k3 ${CH} k0
        v14 o5 g+2. e4 | e2 c+4 e4 | b2. g+4 | f+2. r4 | g+4. b8 > c+4 e4 | e4. d+8 c+4 < b4 | > c+4. < b8 a4 > c+4 | d+2 c2 |
        q8 v13 k6 o4 ${CT.replace('o5 ', '')} k0
        v14 k9 o4 ${CH.replace('o5 ', '')} k0` },
      { id: 'tp', type: 'inst', pan: 0.15, rev: 0.25, poly: 3, gain: 1.25, mml: `
        @zpet q7 r1 | r1 | r1 | r1 | L
        [r1 |]4
        r1 | r1 | v12 ${K(4)}
        v11 o5 c1 | e-1 | d1 | f1 | v12 e-1 | g1 | f1 | f+2. r4 |
        v14 ${CH}
        k3 ${CH} k0
        [r1 |]8
        v14 k-6 ${CH}
        k-3 ${CH} k0` },
      { id: 'cho', type: 'inst', pan: 0, rev: 0.5, poly: 8, gain: 0.55, mml: `
        @cha q8 v13 ${blocks(PRE, { lo: 58 })} L
        v9 ${blocks(R, { lo: 58 })}
        [r1 |]8
        v10 ${blocks(B, { lo: 58 })}
        v11 ${blocks(C1, { lo: 60 })}
        v12 ${blocks(C2, { lo: 61 })}
        v10 ${blocks(V, { lo: 56 })}
        v11 ${blocks(C3, { lo: 59 })}
        v12 ${blocks(C4, { lo: 60 })}` },
      { id: 'pf', type: 'inst', pan: 0.25, rev: 0.18, poly: 10, gain: 0.7, mml: `
        @piano q8 v11 ${arp(PRE, { lo: 50, pat: LOOP })} L
        v12 ${arp(R, { lo: 50, pat: LOOP })}
        v10 ${arp(A, { lo: 48, pat: LOOP })}
        v11 ${arp(B, { lo: 52, pat: RISE })}
        v12 ${arp(C1, { lo: 50, pat: LOOP })}
        ${arp(C2, { lo: 53, pat: LOOP })}
        v10 ${arp(V, { lo: 52, pat: [0, 2, 4, 3, 5, 3, 4, 2], len: 8 })}
        v12 ${arp(C3, { lo: 52, pat: RISE })}
        ${arp(C4, { lo: 55, pat: RISE })}` },
      { id: 'str', type: 'inst', pan: -0.25, rev: 0.45, poly: 8, gain: 0.5, mml: `
        @strings q8 v11 ${blocks(PRE, { lo: 55 })} L
        v10 ${blocks(R, { lo: 55 })}
        v9 ${blocks(A, { lo: 53 })}
        v11 ${blocks(B, { lo: 55 })}
        v12 ${blocks(C1, { lo: 57 })}
        ${blocks(C2, { lo: 58 })}
        v9 ${blocks(V, { lo: 54 })}
        v12 ${blocks(C3, { lo: 57 })}
        v13 ${blocks(C4, { lo: 58 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.8, mml: `
        @ebass q6 v13 ${bass(PRE, 'R4. R8 r4 R8 R8', { lo: 36, hi: 47 })} L
        ${bass(R, OCT, { lo: 36, hi: 47 })}
        ${bass(A, 'R4 R8 O8 R4 R8 O8', { lo: 36, hi: 47 })}
        ${bass(`${B} ${C1} ${C2}`, OCT, { lo: 36, hi: 47 })}
        v11 ${bass(V, 'R4. F8 O4 F4', { lo: 36, hi: 47 })}
        v13 ${bass(`${C3} ${C4}`, OCT, { lo: 36, hi: 47 })}` },
      { id: 'bel', type: 'inst', pan: 0.05, rev: 0.4, poly: 4, gain: 0.8, mml: `
        @tubell q8 v13 o4 g1 | r1 | e-1 | d1 | L
        v11 o4 g1 | r1 | r1 | r1 |
        [r1 |]16
        v11 e-1 | r1 | g1 | r1 | c1 | r1 | e-1 | r1 |
        g-1 | r1 | b-1 | r1 | e-1 | r1 | g-1 | r1 |
        v12 c+1 | r1 | e1 | r1 | c+1 | r1 | r1 | g+1 |
        v11 a1 | r1 | c+1 | r1 | f+1 | r1 | a1 | r1 |
        > c1 | r1 | < e1 | r1 | a1 | r1 | > c1 | d1 |` },
      { id: 'tim', type: 'inst', pan: 0, rev: 0.3, poly: 3, gain: 0.8, mml: `
        @timp q8 v13 ${bass(PRE, 'R4 r4 R8 R8 R4', { lo: 41, hi: 52 })} L
        v11 ${bass(R, 'R4 r2.', { lo: 41, hi: 52 })}
        [r1 |]8
        ${bass(B, 'R4 r2.', { lo: 41, hi: 52 })}
        v12 ${bass(`${C1} ${C2}`, 'R4 r2.', { lo: 41, hi: 52 })}
        [r1 |]6 v11 ${bass('F#m G#', 'R4 r4 R8 R8 R4', { lo: 41, hi: 52 })}
        v12 ${bass(`${C3} ${C4}`, 'R4 r2.', { lo: 41, hi: 52 })}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.12, mml: `
        v13 k4 r2 v11 k8 k8 | v12 k4 r2 k8 k8 | v12 k8 k8 v11 s4 v12 k8 k8 v11 s4 | v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 s8 s8 v13 s8 s8 | L
        ${rep(D_B, 3)} ${FILL}
        ${rep(D_A, 7)} v12 k4 v11 s8 s8 v12 k8 v11 s16 s16 s8 s8 |
        ${rep(D_B, 6)} ${D_C} v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 s8 s8 v13 s8 s8 |
        ${rep(D_C, 7)} ${FILL}
        ${rep(D_C, 7)} v12 k4 v11 s8 s8 v12 k4 r4 |
        v11 k1 | ${rep('v10 k4 r4 v8 s4 k8 k8 |', 5)} ${D_B} v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 s8 s8 v13 s8 s8 |
        ${rep(D_C, 7)} ${FILL}
        ${rep(D_C, 7)} v12 k4 v11 s8 s8 v11 t16 t16 m16 m16 f8 f8 |` },
      { id: 'hh', type: 'perc', pan: 0.1, rev: 0.12, gain: 1.6, mml: `
        v12 c1 | v8 h4 h4 h4 h4 | ${HC} v8 h8 h8 h8 h8 r2 | L
        ${HOC} ${rep(HO, 3)}
        ${HC} ${rep(H8, 7)}
        ${HC} ${rep(H8, 3)} ${HOC} ${rep(HO, 2)} r1 |
        ${H16C} ${rep(H16, 3)} ${H16C} ${rep(H16, 3)}
        ${H16C} ${rep(H16, 3)} ${H16C} ${rep(H16, 2)} v12 c4 v8 h8 h8 r2 |
        v11 c1 | ${rep('v6 h4 h4 h4 h4 |', 5)} ${H8} r1 |
        ${H16C} ${rep(H16, 3)} ${H16C} ${rep(H16, 3)}
        ${H16C} ${rep(H16, 3)} ${H16C} ${rep(H16, 2)} v12 c4 v8 h8 h8 r2 |` },
    ],
  };
});

// ボス戦（第1章の中ボス）：A と B♭ の半音でにじり寄る
song('boss', () => {
  const intro = 'Am Am';
  const A = 'Am Am F F Dm Dm E E';
  const A2 = 'Am Am F G Am F Bb E7';
  const B = 'Dm Am Bb Am Dm Am Bb E7';
  const C = 'Am Am F E Am Am F E';
  SONGS.boss = {
    bpm: 152,
    melody: 'p1',
    chords: `${intro} ${A} ${A2} ${B} ${C}`,
    pat: {
      TA: `o5 a4 a8 b8 >c4 <b8 a8 | e4. f8 e4 d+8 e8 | f4 f8 g8 a4 g8 f8 | c2 <a4 >c4 | d4 d8 e8 f4 e8 d8 | a4. g8 f4 d4 | e4 f8 g+8 b4 >d4 | e2 d4 <b4 |
        a4 a8 b8 >c4 <b8 a8 | >e4. f8 e4 d8 c8 | <a4. g8 f4 c4 | d4 g4 b4 >d4 | e4. d8 c4 <a4 | >c4. <a8 f4 a4 | b-4 >d4 f4 d4 | <b2 g+4 e4 |`,
      R1: '[a16 a16 >c16 <a16 >e16 <a16 >d+16 <a16]2',
      R2: '[f16 f16 a16 f16 >c16 <f16 b16 f16]2',
      R3: '[e16 e16 g+16 e16 b16 e16 >d16 <e16]2',
    },
    ch: [
      { id: 'p1', type: 'pulse', pan: -0.15, echo: [24, 0.28, 0.4], mml: `
        r1 | r1 | L
        @lead v14
        $TA
        @brass v14
        >f2 e4 d4 | e2 c4 <a4 | b-2 >d4 f4 | e2. r4 | f4. e8 d4 a4 | g4. e8 c4 e4 | f4. d8 <b-4 >d4 | e2 d4 <b4 |
        @chug v11
        o4 $R1 | $R1 | $R2 | $R3 | $R1 | $R1 | $R2 | $R3 |` },
      { id: 'p2', type: 'pulse', pan: 0.25, mml: `
        @chug v9 o5 $R1 | $R1 | L
        @stab v9 ${arp(A, { lo: 62, pat: ['r', 0, 'r', 1, 'r', 2, 'r', 1], len: 8 })}
        ${arp(A2, { lo: 62, pat: ['r', 0, 'r', 1, 'r', 2, 'r', 1], len: 8 })}
        @pad v10 ${pads(B, { lo: 64 })}
        @chug v8 o5 $R1 | $R1 | $R2 | $R3 | $R1 | $R1 | $R2 | $R3 |` },
      { id: 'tri', type: 'tri', mml: `
        @bass ${bass(intro, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 33, hi: 50 })} L
        ${bass(A, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 33, hi: 50 })}
        ${bass(A2, 'R8 R8 O8 R8 R8 O8 R8 O8', { lo: 33, hi: 50 })}
        ${bass(B, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 33, hi: 50 })}
        ${bass(C, 'R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16 R16', { lo: 33, hi: 50 })}` },
      { id: 'dr', type: 'drum', mml: `
        [k8 k8 S8 k8 k16 k16 k8 S8 k8 |]2 L
        [C8 h8 S8 h8 k8 k8 S8 h8 | [k8 h8 S8 h8 k8 k8 S8 h8 |]6 k8 h8 S8 h8 s16 s16 s16 s16 S8 S8 |]2
        C4 h8 h8 S4 h8 k8 | [K4 h8 h8 S4 h8 k8 |]6 k8 k8 S8 k8 s16 s16 s16 s16 S8 S8 |
        [k16 k16 h8 S8 h8 k16 k16 h8 S8 h8 |]7 s16 s16 s16 s16 s16 s16 s16 s16 S8 S8 C4 |` },
    ],
  };
  // 後半：金管と笛が 2 小節ずつ睨み合う → 短 3 度上（ハ短調）で主題
  const D = 'Dm Dm Am Am Bb Bb E E';
  const E = 'Cm Cm Ab Ab Fm Fm G G Cm Cm Ab Bb Cm Ab Db G7';
  more('boss', {
    intro: 2,
    chords: `${D} ${E}`,
    ch: {
      p1: `
        @brass v14
        o5 d4. e8 f4 a4 | g4. f8 e8 d8 <a4 | r1 | r1 | o5 d4. f8 b-4 >d4 | c4. <b-8 a8 g8 f4 | r1 | o5 g+8 b8 >d8 <b8 g+8 b8 >e4 |
        @lead v14 k3 $TA k0`,
      p2: `
        @brass v12
        r1 | r1 | o5 c4. d8 e4 a4 | g4. e8 c8 d8 e4 | r1 | r1 | o4 e4 g+4 b4 >d4 | r1 |
        @pad v11 ${pads(E, { lo: 63 })}`,
      tri: `
        ${bass(D, 'R8 R8 r8 R8 r8 R8 O8 r8', { lo: 33, hi: 50 })}
        ${bass(E, 'R8 O8 R8 O8 R8 O8 F8 O8', { lo: 33, hi: 50 })}`,
      dr: `
        C4 h8 k8 r8 k8 S8 h8 | [k8 k8 h8 k8 r8 k8 S8 h8 |]6 s16 s16 s16 s16 S8 S8 s16 s16 s16 s16 S8 S8 |
        [C8 h8 S8 h8 k16 k16 h8 S8 h8 | [k8 h8 S8 h8 k16 k16 h8 S8 h8 |]6 k8 h8 S8 h8 s16 s16 s16 s16 S8 S8 |]2`,
    },
  });
});

// 最終ボス戦（第1章）：タイトルの主題が、戦いの中で短調になって帰ってくる
song('final', () => {
  const intro = 'Am Am F E';
  const A = 'Am F Dm E Am F G E';
  const A2 = 'Am F Dm E F G E7 E7';
  const B = 'F G Em Am F G E E';
  const C = 'FM7 Em7 Dm7 CM7 BbM7 Am7 AbM7 G7sus4,G7';
  const drive = 'R8 O8 R8 O8 R8 O8 R8 O8';
  SONGS.final = {
    bpm: 164,
    melody: 'p1',
    chords: `${intro} ${A} ${A2} ${B} ${C}`,
    ch: [
      { id: 'p1', type: 'pulse', pan: -0.15, echo: [24, 0.28, 0.45], mml: `
        r1 | r1 | r1 | r1 | L
        @brass v14
        o5 r8 e8 a8 b8 >c4. <b8 | a4 f4 e8 f4. | r8 d8 a8 b8 >c4. d8 | e4. d8 <b2 |
        r8 e8 a8 b8 >c8 e8 d8 c8 | <a4 >c8 f8^4 e8 d8 | d8 e8 d8 <b8^4 g4 | g+2. r4 |
        r8 e8 a8 b8 >c4. <b8 | a4 f4 e8 f4. | r8 d8 a8 b8 >c4. d8 | e2^8 f8 e8 d8 |
        c4. d8 c8 <a8 f4 | g4. a8 b8 >c8 d4 | e4 d8 c8 <b4 >d4 | e2. r4 |
        c2. <a8 >c8 | d2 <b4 >d4 | e2 g4. f+8 | e2. r4 |
        f2. e8 f8 | g2 f4 d4 | e2^8 d8 c8 <b8 | g+2. r4 |
        @lead v14
        o5 r8 e8 a8 b8 >c4. <b8 | g4 e4 d8 e4. | r8 d8 a8 b8 >c4. d8 | e4. d8 <b2 | >d4. c8 <a+8 a8 f4 | g4. e8 c8 d8 e4 | g2 f8 e-8 c8 e-8 | d4. c8 <b2 |` },
      { id: 'p2', type: 'pulse', pan: 0.3, mml: `
        @arp v9 ${arp(intro, { lo: 57, pat: RISE })} L
        ${arp(A, { lo: 57, pat: WAVE })}
        ${arp(A2, { lo: 57, pat: WAVE })}
        @pad25 v10 ${pads(B, { lo: 62 })}
        @arp12 v9 ${arp(C, { lo: 60, pat: WAVE })}` },
      { id: 'tri', type: 'tri', mml: `
        @bass ${bass(intro, 'R8 R8 R8 R8 R8 R8 R8 R8', { lo: 33, hi: 50 })} L
        ${bass(A, drive, { lo: 33, hi: 50 })}
        ${bass(A2, drive, { lo: 33, hi: 50 })}
        ${bass(B, drive, { lo: 33, hi: 50 })}
        ${bass(C, 'R8 R8 O8 R8 R8 O8 F8 O8', { lo: 31, hi: 50 })}` },
      { id: 'dr', type: 'drum', mml: `
        [v12 J4 J4 J4 J4 |]3 s16 s16 s16 s16 s16 s16 s16 s16 t8 m8 f8 f8 | L
        [C8 h8 S8 h8 k8 k8 S8 h8 | [k8 h8 S8 h8 k8 k8 S8 h8 |]6 k8 h8 S8 h8 s16 s16 s16 s16 S8 S8 |]2
        C8 h8 S8 h8 k16 k16 h8 S8 o8 | [k8 h8 S8 h8 k16 k16 h8 S8 o8 |]6 k8 k8 S8 S8 s16 s16 s16 s16 S8 S8 |
        C8 h8 S8 h8 k8 k8 S8 o8 | [k8 h8 S8 h8 k8 k8 S8 o8 |]6 k8 h8 S8 S8 s16 s16 s16 s16 t8 f8 |` },
    ],
  };
  // 後半：笛の祈り → 金管の号令 → 短 3 度上（ハ短調）で主題
  const D = 'Dm Em F G Dm Em FM7 E';
  const E = 'Am G F E Am G Bb E';
  const F = 'Cm Ab Fm G Ab Bb G7 G7';
  more('final', {
    chords: `${D} ${E} ${F}`,
    ch: {
      p1: `
        @flute v14
        o5 d4 f4 a4. g8 | g4. f+8 e4 b4 | a4. g8 f4 >c4 | <b2 g4 r4 | o5 f4 a4 >d4. c8 | <b4. a8 g4 e4 | a4. b8 >c4 e4 | <b2 g+4 r4 |
        @brass v14
        o5 a8 a8 r8 >c8 r8 e8 d8 c8 | <b8 b8 r8 >d8 r8 <b8 a8 g8 | a8 a8 r8 >c8 r8 <a8 g8 f8 | g+4 b4 >e4 r4 |
        o5 a8 a8 r8 >c8 r8 e8 d8 c8 | o5 g8 b8 >d4. c8 <b8 g8 | f8 b-8 >d4. c8 <b-8 f8 | g+4 b4 >d4 <b4 |
        @lead v14 k3
        o5 r8 e8 a8 b8 >c4. <b8 | a4 f4 e8 f4. | r8 d8 a8 b8 >c4. d8 | e2^8 f8 e8 d8 | c4. d8 c8 <a8 f4 | g4. a8 b8 >c8 d4 | e4 d8 c8 <b4 >d4 | e2. r4 | k0`,
      p2: `
        @arp v9 ${arp(D, { lo: 57, pat: [0, 1, 2, 3, 2, 1, 2, 3], len: 8 })}
        @stab v9 ${arp(E, { lo: 60, pat: ['r', 0, 'r', 1, 'r', 2, 'r', 1], len: 8 })}
        @arp v10 ${arp(F, { lo: 60, pat: WAVE })}`,
      tri: `
        ${bass(D, 'R4. R8 O4 F4', { lo: 33, hi: 50 })}
        ${bass(E, 'R8 R8 O8 R8 R8 O8 F8 O8', { lo: 33, hi: 50 })}
        ${bass(F, drive, { lo: 33, hi: 50 })}`,
      dr: `
        C4 h4 h4 h4 | [k4 h4 S4 h4 |]6 k4 h4 s8 s8 s16 s16 s16 s16 |
        [J8 J8 h8 J8 h8 J8 S8 h8 |]7 s16 s16 s16 s16 S8 S8 s16 s16 s16 s16 S8 S8 |
        C8 h8 S8 h8 k16 k16 h8 S8 o8 | [k8 h8 S8 h8 k16 k16 h8 S8 o8 |]6 k8 h8 S8 S8 s16 s16 s16 s16 t8 f8 |`,
    },
  });
});

// リザルト：タイトルの主題を長調で。明るく、少しだけ名残惜しく
song('result', () => {
  const intro = 'FM7 G';
  const A = 'C G/B Am7 Em/G F C/E Dm7 G7sus4,G7';
  const A2 = 'FM7 G6 Em7 Am7 Dm7 G7 C C';
  const B = 'FM7 Em7 Dm7 CM7 FM7 Em7 Dm7,G7 C';
  SONGS.result = {
    bpm: 120,
    melody: 'p1',
    chords: `${intro} ${A} ${A2} ${B}`,
    ch: [
      { id: 'p1', type: 'pulse', pan: -0.15, echo: [36, 0.3, 0.45], mml: `
        @brass v13 o5 a8 a8 a8 >c8 r8 c4 <b8 | >d2. r4 | L
        @lead v13
        o5 r8 g8 >c8 d8 e4. d8 | <b4 g4 d8 e8 g4 | r8 e8 a8 b8 >c4. d8 | e4. d8 <b2 | >c4. <b8 a8 g8 f4 | g4. e8 c4 e4 | f4 a4 >c4 d4 | c4. d8 <b2 |
        r8 a8 >c8 d8 e4. d8 | <b4 g4 e8 d8 e4 | r8 b8 >d8 e8 g4. f+8 | e4. d8 c2 | d4. e8 f4 a4 | g4. f8 d4 <b4 | >c2. <g4 | >c2. r4 |
        @lead50 v12
        <a2 g4 e4 | g2 e4 d4 | f2 e4 c4 | e2. d4 | a4. b8 >c4 e4 | d4. c8 <b4 g4 | a4 f4 g4 b4 | >c2. r4 |` },
      { id: 'p2', type: 'pulse', pan: 0.3, mml: `
        @stab v9 ${arp(intro, { lo: 60, pat: [0, 'r', 1, 'r', 2, 'r', 3, 'r'], len: 8 })} L
        @arp12 v7 ${arp(A, { lo: 60, pat: WAVE })}
        @pluck v9 ${arp(A2, { lo: 57, pat: [0, 2, 1, 3, 2, 4, 3, 1], len: 8 })}
        @pad v9 ${pads(B, { lo: 62 })}` },
      { id: 'tri', type: 'tri', mml: `
        @bass ${bass(intro, 'R4 r4 R4 r4', { lo: 36, hi: 50 })} L
        ${bass(A, 'R4 O8 R8 F4 O4', { lo: 33, hi: 50 })}
        ${bass(A2, 'R8 O8 R8 O8 F8 O8 R8 O8', { lo: 33, hi: 50 })}
        ${bass(B, 'R2. F4', { lo: 33, hi: 50 })}` },
      { id: 'dr', type: 'drum', mml: `
        v12 C4 h8 h8 s8 s8 s8 s8 | s16 s16 s16 s16 t8 m8 f4 C4 | L
        [v12 k8 v6 h8 v11 s8 v6 h8 v12 k8 k8 v11 s8 v6 h8 |]7 v12 k8 h8 s8 h8 s16 s16 s16 s16 t8 f8 |
        v12 C8 v6 h8 v11 s8 v6 h8 v12 k8 k8 v11 s8 v6 o8 | [v12 k8 v6 h8 v11 s8 v6 h8 v12 k8 k8 v11 s8 v6 o8 |]6 v12 k8 v11 s8 s8 s8 s16 s16 s16 s16 s8 s8 |
        [v11 k4 v6 h8 h8 v10 s4 v6 h8 h8 |]7 v11 k4 v10 s8 s8 t8 m8 f4 |` },
    ],
  };
});

// 経営：明るい午後の事務所。はずむベースと裏拍の刻みの上に、跳ねる旋律（A・A・B・A）
song('business', () => {
  const intro = 'C Am F G';
  const A = 'C Em F G C Am Dm7 G7';
  const A2 = 'C Em F G Am F G7 C';
  const B = 'F G Em Am Dm7 Em7 F,G C';
  const off = ['r', 2, 'r', 1, 'r', 2, 'r', 1];
  const bounce = 'R4. O8 F4 O4';
  const beat = 'v10 k8 v5 h8 v8 s8 v5 h8 v10 k8 k8 v8 s8 v5 h8 |';
  SONGS.business = {
    gain: 1.12,
    bpm: 128,
    melody: 'p1',
    chords: `${intro} ${A} ${A2} ${B} ${A2}`,
    ch: [
      { id: 'p1', type: 'pulse', pan: -0.15, echo: [36, 0.3, 0.4], mml: `
        r1 | r1 | r1 | r1 | L
        @lead12 v13
        o5 e8 g4 a8 g4 e4 | d8 e4 g8^2 | a8 >c4 d8 c4 <a4 | g8 a4 b8^2 |
        e8 g4 a8 g4 >c4 | <b8 >c4 e8^2 | d8 c4 <a8 >c4 <a4 | g2. r4 |
        e8 g4 a8 g4 e4 | d8 e4 g8^2 | a8 >c4 d8 c4 <a4 | g8 a4 b8^2 |
        e8 a4 b8 >c4 <a4 | a8 >c4 d8^8 c8 <a4 | b4. a8 g8 a8 b8 >d8 | c2. r4 |
        <a4. g8 a8 >c8^4 | <b4. a8 b8 >d8^4 | e4 d8 e8^8 d8 <b4 | >c2. r4 |
        <a4. g8 a8 >d8^4 | <b4. a8 b8 >e8^4 | f4 e8 d8^4 <b4 | >c2. r4 |
        <e8 g4 a8 g4 e4 | d8 e4 g8^2 | a8 >c4 d8 c4 <a4 | g8 a4 b8^2 |
        e8 a4 b8 >c4 <a4 | a8 >c4 d8^8 c8 <a4 | b4. a8 g8 a8 b8 >d8 | c2. r4 |` },
      { id: 'p2', type: 'pulse', pan: 0.25, mml: `
        @arp12 v7 ${arp(intro, { lo: 64, pat: RISE })} L
        @stab v8 ${arp(A, { lo: 60, pat: off, len: 8 })}
        ${arp(A2, { lo: 60, pat: off, len: 8 })}
        @arp12 v7 ${arp(B, { lo: 64, pat: WAVE })}
        @stab v8 ${arp(A2, { lo: 60, pat: off, len: 8 })}` },
      { id: 'tri', type: 'tri', mml: `
        @bass ${bass(intro, bounce, { lo: 36, hi: 52 })} L
        ${bass(A, bounce, { lo: 36, hi: 52 })}
        ${bass(A2, bounce, { lo: 36, hi: 52 })}
        ${bass(B, 'R8 O8 R8 O8 R8 O8 R8 O8', { lo: 36, hi: 52 })}
        ${bass(A2, bounce, { lo: 36, hi: 52 })}` },
      { id: 'dr', type: 'drum', mml: `
        [v9 k8 v5 h8 v7 s8 v5 h8 v9 k8 v5 h8 v7 s8 v5 h8 |]3 v9 k8 v5 h8 v7 s8 v5 h8 v9 k8 v7 s8 s16 s16 s8 | L
        [${beat}]7 v10 k8 v5 h8 v8 s8 v5 h8 v10 k8 v8 s8 s8 v9 s8 |
        [${beat}]7 v10 k8 v5 h8 v8 s8 v5 h8 v10 k8 v8 s8 s16 s16 v9 s8 |
        [v10 k8 v6 o8 v8 s8 v6 o8 v10 k8 k8 v8 s8 v6 o8 |]7 v10 k8 v6 o8 v8 s8 s8 v10 k8 v8 s8 s16 s16 s8 |
        [${beat}]7 v10 k8 v5 h8 v8 s8 v5 h8 v10 k8 v8 s8 s8 v9 s8 |` },
    ],
  };
});

// ジュエル・スロット（カジノ）：スウィングのジャズ。ミュートのトランペットが歌い、ウォーキングベース・ピアノの合いの手・ヴィブラフォン・ライドシンバル。
// 形は前奏 4 小節 → A A' B A'（32 小節。和音はリズム・チェンジ風の I-vi-ii-V、B は III7-VI7-II7-V7）。8 分はすべて跳ねる（3 連の 6 と 12）
song('casino', () => {
  const INTRO = 'Gm7,C7 Gm7,C7 Gm7,C7 C7';
  const A1 = 'F6,D7 Gm7,C7 Am7,D7 Gm7,C7 F7 Bb6,Bdim7 F6,D7 Gm7,C7';
  const A2 = 'F6,D7 Gm7,C7 Am7,D7 Gm7,C7 F7 Bb6,Bdim7 Gm7,C7 F6';
  const B = 'A7 A7 D7 D7 G7 G7 C7 C7';
  const MA1 = `r6 o4 c12 f6 g12 a4 f+4 | g2 r6 e12 f6 g12 | a6 > c12 e6 d12 c4 < a4 | b-2 g4 e4 |
        f2 r4 r6 c12 | d6 f12 b-6 a12 g+4 f4 | a6 g12 f6 a12 > c4 < a4 | g2 r6 b-12 g6 e12 |`;
  const MA2 = `r6 o4 c12 f6 a12 > c4 < a4 | b-2 r6 a12 g6 e12 | a6 > c12 e6 d12 c4 < a4 | b-6 a12 g6 f12 e4 g4 |
        f2 a6 > c12 e-4 | d6 c12 < b-6 a12 g+4 b4 | b-6 g12 d6 f12 e4 c4 | f2. r4 |`;
  const MB = `r6 o4 e12 a6 > c+12 e4 g4 | f+6 e12 c+4 < a2 | r6 d12 f+6 a12 > c4 d4 | e6 d12 c4 < a2 |
        r6 g12 b6 > d12 f4 d4 | e6 d12 < b4 g2 | r6 c12 e6 g12 b-4 > c4 | < b-6 a12 g6 e12 c4 r4 |`;
  // ピアノの合いの手：1 拍目と、2 拍目の裏（跳ねた 8 分）
  const COMP = { rh: ['4', 'r6', '12', 'r2'], rh2: ['6', 'r12', 'r6', '12'] };
  // 管の打ち込み（前奏）と、B の後ろで鳴らす合いの手
  const HIT = { rh: ['4', 'r6', '12', '4', 'r4'], rh2: ['4', 'r6', '12'] };
  const SHOUT = { rh: ['r4', 'r6', '12', 'r4', '4'], rh2: ['r4', 'r6', '12'] };
  const WALK = 'R4 F4 R4 L4';
  const RIDE = 'v8 y4 y6 y12 y4 y6 y12 |';
  const KICK = 'v6 k4 r4 k4 r4 |';
  const COMPS = 'v6 k4 r6 v8 s12 r4 v6 k4 |';
  const FILL = 'v9 k4 s6 s12 s6 s12 v10 s4 |';
  const DR_A = `${KICK} ${KICK} ${KICK} ${COMPS} ${KICK} ${KICK} ${COMPS} ${FILL}`;
  SONGS.casino = {
    bpm: 150,
    melody: 'tp',
    chords: `${INTRO} ${A1} ${A2} ${B} ${A2}`,
    reverb: { size: 0.5, damp: 0.5 },
    gain: 0.92,
    ch: [
      { id: 'tp', type: 'inst', pan: 0.1, rev: 0.25, poly: 2, gain: 1.4, mml: `
        @mute q8 r1 | r1 | r1 | r1 | L
        v13 ${MA1}
        ${MA2}
        v14 ${MB}
        v13 ${MA2}` },
      { id: 'hn', type: 'inst', pan: -0.2, rev: 0.25, poly: 6, gain: 0.8, mml: `
        @brs q6 v12 ${blocks(INTRO, { lo: 58, n: 3, ...HIT })} L
        ${rep('r1 |', 8)}
        q8 v7 ${blocks(A2, { lo: 57, n: 3, rh: ['1'], rh2: ['2'] })}
        q6 v11 ${blocks(B, { lo: 60, n: 3, ...SHOUT })}
        q8 v7 ${blocks(A2, { lo: 57, n: 3, rh: ['1'], rh2: ['2'] })}` },
      { id: 'pf', type: 'inst', pan: 0.25, rev: 0.2, poly: 10, gain: 0.6, mml: `
        @piano q6 v10 ${blocks(INTRO, { lo: 55, n: 4, ...COMP })} L
        ${blocks(`${A1} ${A2} ${B} ${A2}`, { lo: 55, n: 4, ...COMP })}` },
      { id: 'vb', type: 'inst', pan: -0.35, rev: 0.4, poly: 8, gain: 0.55, mml: `
        @vibes q8 ${rep('r1 |', 4)} L
        ${rep('r1 |', 8)}
        v9 ${arp(A2, { lo: 65, pat: [0, 1, 2, 3, 2, 1], len: 6 })}
        v10 ${arp(B, { lo: 64, pat: [0, 1, 2, 3, 2, 1], len: 6 })}
        v9 ${arp(A2, { lo: 65, pat: [0, 1, 2, 3, 2, 1], len: 6 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0.05, poly: 2, gain: 0.9, mml: `
        @cbass q8 v14 ${bass(INTRO, WALK, { lo: 36, hi: 50 })} L
        ${bass(`${A1} ${A2}`, WALK, { lo: 36, hi: 50 })}
        ${bass(B, 'R4 T4 F4 L4', { lo: 36, hi: 50 })}
        ${bass(A2, WALK, { lo: 36, hi: 50 })}` },
      { id: 'rd', type: 'perc', pan: 0.2, rev: 0.2, gain: 1.3, mml: `
        ${rep(RIDE, 4)} L
        v11 c4 v8 y6 y12 y4 y6 y12 | ${rep(RIDE, 15)}
        v11 c4 v9 y6 y12 y4 y6 y12 | ${rep('v9 y4 y6 y12 y4 y6 y12 |', 7)}
        v11 c4 v8 y6 y12 y4 y6 y12 | ${rep(RIDE, 7)}` },
      { id: 'hh', type: 'perc', pan: -0.1, rev: 0.1, gain: 1.2, mml: `
        ${rep('r4 v8 h4 r4 h4 |', 4)} L
        ${rep('r4 v8 h4 r4 h4 |', 32)}` },
      { id: 'dr', type: 'perc', pan: 0, rev: 0.12, mml: `
        ${KICK} ${KICK} ${KICK} v10 s6 s12 s6 s12 t6 t12 f6 f12 | L
        ${DR_A}
        ${DR_A}
        v7 k4 r6 v9 s12 r4 v7 k4 | ${rep(COMPS, 6)} ${FILL}
        ${DR_A}` },
    ],
  };
});

// ================================================================ 第5章（竜めぐり。パワーメタル）
// 道中（全ステージ共通）：左右の刻みのギターとツーバスの上で、ギターとバイオリンが竜狩りの主題を弾く。サビは合唱と金管が重なる
song('dragon', () => {
  const K = -3;
  const c = (s, k = 0) => shift(s, K + k);
  const PRE = 'Em Em C D';
  const RIFF = 'Em C D Em Em C D B';
  const A = 'Em Em C D Em G A B Em Em C D C D Em B';
  const CH = 'C D G Em C D Em Em C D G Em Am B Em Em';
  const HOOK = `o5 e8 b8 > e4 d8 < b8 > d8 e8 | e4. d8 c8 < b8 g4 | a8 b8 > d4 < a8 f+8 a8 b8 | b2. r4 |
          o5 e8 b8 > e4 d8 < b8 > d8 e8 | g4. f+8 e8 c8 < g4 | a4 > d8 e8 f+4 d4 | d+2 r8 < b8 > c+8 d+8 |`;
  const A1 = `o5 r8 e8 g8 a8 b4. a8 | g8 a8 b2. | r8 e8 g8 a8 > c4. < b8 | a8 f+8 d2. |
          r8 e8 g8 a8 b4 > e4 | d4. < b8 g4 b4 | > c+4. < b8 a4 > c+4 | d+2. r4 |`;
  const A2 = `o5 r8 e8 g8 a8 b4. a8 | g8 a8 b4. > d8 e4 | r8 e8 e8 d8 c4 < g4 | a4. b8 > d2 |
          e4 d8 c8 e4 g4 | f+4. e8 d4 < a4 | b4 > d4 e2 | d+4. < b8 > d+8 e8 f+4 |`;
  // 下のハモリ（主旋律の 3 度・4 度下）
  const A2L = `o5 r8 < b8 > e8 f+8 g4. f+8 | e8 f+8 g4. b8 b4 | r8 > c8 c8 < b8 a4 e4 | f+4. g8 a2 |
          > c4 < b8 a8 > c4 e4 | d4. c8 < a4 f+4 | g4 a4 b2 | b4. f+8 b8 > c+8 d+4 |`;
  const LCH = `o6 c4. < b8 > c4 e4 | d4. < a8 f+4 a4 | b4. > c8 d2 | r8 < b8 > d8 e8 e4 < b4 |
          > e4. d8 c4 e4 | f+4. e8 d4 < a4 | > e2^8 < b8 > d8 e8 | e4 r8 < g8 a8 b8 > c8 d8 |
          e4. d8 c4 < g4 | a4 > d4 f+4. e8 | d4. c8 < b4 > d4 | g4 f+8 e8 < b2 |
          > c4 e4 a4. g8 | f+4. e8 d+4 < b4 | > e2^8 < b8 > e8 f+8 | g4 f+4 e2 |`;
  const LOW = `o5 g4. g8 g4 > c4 | < a4. f+8 d4 f+4 | g4. a8 b2 | r8 g8 b8 > c8 c4 < g4 |
          > c4. < b8 g4 > c4 | d4. c8 < a4 f+4 | b2^8 g8 b8 > c8 | < b4 r8 e8 f+8 g8 a8 b8 |
          > c4. < b8 g4 e4 | f+4 a4 > d4. c8 | < b4. a8 g4 b4 | > e4 d8 c8 < g2 |
          a4 > c4 e4. e8 | d+4. < b8 b4 f+4 | b2^8 g8 b8 > d8 | e4 d4 < b2 |`;
  const GAL = 'X8 x16 x16 x8 x16 x16 X8 x16 x16 x8 x16 x16';
  const SYN = 'X8. x16 x8 X8 x8 x16 x16 X8 x8';
  const OPEN = 'X4. X8 X4 x8 x8';
  const S24 = 'r4 v12 s4 r4 s4 |';
  const SF = 'r4 v12 s4 v11 s16 s16 s16 s16 v12 s16 s16 t16 m16 |';
  const SKANK = 'r8 v12 s8 r8 s8 r8 s8 r8 s8 |';
  const K16 = 'v11 k8 k16 k16 k8 k16 k16 k8 k16 k16 k8 k16 k16 |';
  const K32 = 'v11 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 |';
  const K8 = 'v12 k8 r8 k8 r8 k8 r8 k8 r8 |';
  const KS = 'v12 k4 r8 k8 k4 r8 k8 |';
  const H8 = 'v8 h8 h8 h8 h8 h8 h8 h8 h8 |';
  const HC = 'v11 c4 v8 h8 h8 h8 h8 h8 h8 |';
  const HO = 'v8 o4 o4 o4 o4 |';
  const HOC = 'v12 c4 v8 o4 o4 o4 |';
  const V = 'Em Em C C Am Am B B';
  const W = 'Em D C D Em D C B';
  const C3 = `${shift(CH.replace(/ Em$/, ''), 2)} B`;
  const cut = (s) => s.replace(/g4 f\+4 e2 \|\s*$|e4 d4 < b2 \|\s*$/, '');
  SONGS.dragon = {
    bpm: 168,
    melody: ['ld', 'vn'],
    chords: c(`${PRE} ${RIFF} ${A} ${CH}`),
    reverb: { size: 0.62, damp: 0.45 },
    gain: 0.87,
    ch: [
      { id: 'ld', type: 'inst', pan: 0.08, rev: 0.2, poly: 2, gain: 2.2, drive: 5, mml: `
        @glead q8 k${K} v13 r1 | r1 | r1 | o4 a16 b16 > c+16 d16 e16 f+16 g16 a16 b16 > c+16 d16 < b16 > d8 d+8 | L
        v14 ${HOOK}
        r1 | r1 | r1 | r1 | r1 | r1 | r1 | r2 r8 o5 b8 > c+8 d+8 |
        v13 ${A2}
        v14 ${LCH}` },
      { id: 'vn', type: 'inst', pan: -0.12, rev: 0.32, poly: 3, gain: 0.95, mml: `
        @violin q8 k${K} r1 | r1 | r1 | r1 | L
        v11 ${HOOK}
        v14 ${A1}
        v12 ${A2L}
        v12 ${LCH}` },
      { id: 'br', type: 'inst', pan: 0.2, rev: 0.28, poly: 4, gain: 1.15, mml: `
        @brs q6 k${K} v12 o4 {e b}8 r8 r8 {e b}8 r8 r8 {e b}8 r8 | {e b}8 r8 r8 {e b}8 r8 r8 {g > d}8 < {a > e}8 | o4 {c g}8 r8 r8 {c g}8 r4 {c g}4 | {d a}4. {d a}8 r2 | L
        [r1 |]3 v11 o4 r8 {e b}8 r8 {e b}8 {g > d}8 < {a > e}8 r4 | [r1 |]3 o4 {f+ b}2 r2 |
        [r1 |]16
        q8 v12 ${LOW}` },
      { id: 'cho', type: 'inst', pan: 0, rev: 0.5, poly: 6, gain: 0.42, mml: `
        @cha q8 v10 ${blocks(c(PRE), { lo: 55 })} L
        [r1 |]8
        [r1 |]8 v8 ${blocks(c(A).split(' ').slice(8).join(' '), { lo: 57 })}
        v12 ${blocks(c(CH), { lo: 60 })}` },
      { id: 'g1', type: 'inst', pan: -0.7, rev: 0.06, poly: 3, gain: 1.5, drive: 7, mml: `
        v13 ${chug(c('Em Em'), SYN)} ${chug(c('C D'), OPEN)} L
        ${chug(c(RIFF), SYN)}
        ${chug(c(A), GAL)}
        ${chug(c(CH), OPEN)}` },
      { id: 'g2', type: 'inst', pan: 0.7, rev: 0.06, poly: 3, gain: 1.5, drive: 6, mml: `
        v13 D7 ${chug(c('Em Em'), SYN)} ${chug(c('C D'), OPEN)} L
        ${chug(c(RIFF), SYN)}
        ${chug(c(A), GAL)}
        ${chug(c(CH), OPEN)}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.8, mml: `
        @ebass q6 v13 ${bass(c(PRE), 'R8 R8 R8 R8 R8 R8 R8 R8', { lo: 28, hi: 40 })} L
        ${bass(c(`${RIFF} ${A}`), 'R8 R16 R16 R8 R16 R16 R8 R16 R16 R8 R16 R16', { lo: 28, hi: 40 })}
        ${bass(c(CH), 'R8 R8 O8 R8 R8 R8 F8 O8', { lo: 28, hi: 40 })}` },
      { id: 'kk', type: 'perc', pan: 0, rev: 0.05, gain: 1.1, mml: `
        ${KS} ${KS} ${K8} ${K32} L
        ${rep(KS, 7)} ${K32}
        ${rep(K16, 7)} ${K32} ${rep(K16, 7)} ${K32}
        ${rep(K8, 7)} ${K32} ${rep(K8, 7)} ${K32}` },
      { id: 'sn', type: 'perc', pan: 0, rev: 0.14, gain: 1.7, mml: `
        ${S24} ${S24} r4 v12 s4 r4 s4 | v10 s8 s16 s16 s8 s16 s16 v12 s16 s16 s16 s16 t16 t16 f16 f16 | L
        ${rep(S24, 7)} ${SF}
        ${rep(S24, 7)} ${SF} ${rep(S24, 7)} ${SF}
        ${rep(SKANK, 7)} ${SF} ${rep(SKANK, 7)} ${SF}` },
      { id: 'hh', type: 'perc', pan: 0.12, rev: 0.12, gain: 2, mml: `
        ${HOC} ${HO} ${HOC} v10 c2 c2 | L
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}
        ${HC} ${rep(H8, 7)} ${HC} ${rep(H8, 7)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}` },
    ],
  };
  // 後半：半分の速さに落として低く構える → ギターとバイオリンが 1 小節ずつ掛け合う → 全音上のサビ
  more('dragon', {
    chords: c(`${V} ${W} ${C3}`),
    ch: {
      ld: `
        v13 r1 | r2 r8 o4 e8 g8 a8 | > c2. < g4 | e1 | r2 r8 a8 b8 > c8 | e2. c4 | < b2 > d+2 | f+2 d+4 r4 |
        v13 o5 e16 f+16 g16 e16 f+16 g16 a16 f+16 g16 a16 b16 g16 a8 b8 | r1 | o6 e16 d16 c16 < b16 > c16 < b16 a16 g16 a16 g16 f+16 e16 g8 e8 | r1 |
        o5 b16 > e16 g16 e16 < b16 > e16 g16 e16 < b16 > e16 g16 e16 d16 < b16 g16 b16 | r1 | o5 c16 d16 e16 f+16 g16 a16 b16 > c16 d16 e16 f+16 g16 a8 g8 | f+2. r4 |
        v14 k${K + 2} ${cut(LCH)} k${K} o5 b2. r4 |`,
      vn: `
        [r1 |]8
        v14 r1 | o6 d4 < a8 > d8 f+4 d4 | r1 | o5 a4. b8 > d4 e4 | r1 | f+8 e8 d4 < a2 | e16 f+16 g16 a16 b16 > c16 d16 e16 f+16 g16 a16 b16 > c8 < b8 | d+2. r4 |
        v13 k${K + 2} ${cut(LCH)} k${K} o5 b2. r4 |`,
      br: `
        v11 q8 o3 b1 | b1 | > c1 | c1 | e1 | e1 | d+1 | f+2 r2 |
        q6 [r1 |]6 v12 o4 {c g}4 {d a}4 {e b}4 {g > d}4 | o4 {f+ b}2. r4 |
        q8 v13 k${K + 2} ${cut(LOW)} k${K} o5 d+2. r4 |`,
      cho: `
        v11 ${blocks(c(V), { lo: 52 })}
        v8 ${blocks(c(W), { lo: 57 })}
        v13 ${blocks(c(C3), { lo: 62 })}`,
      g1: `
        ${chug(c(V), 'X2 r8 x8 x16 x16 X8')}
        ${chug(c(W), GAL)}
        ${chug(c(C3), OPEN)}`,
      g2: `
        ${chug(c(V), 'X2 r8 x8 x16 x16 X8')}
        ${chug(c(W), GAL)}
        ${chug(c(C3), OPEN)}`,
      bs: `
        ${bass(c(V), 'R4. R8 R8 R8 F8 O8', { lo: 28, hi: 40 })}
        ${bass(c(W), 'R8 R16 R16 R8 R16 R16 R8 R16 R16 R8 R16 R16', { lo: 28, hi: 40 })}
        ${bass(c(C3), 'R8 R8 O8 R8 R8 R8 F8 O8', { lo: 28, hi: 40 })}`,
      kk: `
        ${rep('v12 k4 r8 k8 r4 k16 k16 k8 |', 7)} ${K32}
        ${rep(K16, 7)} v12 k4 r2. |
        ${rep(K8, 7)} ${K32} ${rep(K8, 7)} v12 k4 k4 k8 k8 k16 k16 k16 k16 |`,
      sn: `
        ${rep('r2 v13 s4 r4 |', 3)} r2 v13 s4 v10 t8 t16 m16 | ${rep('r2 v13 s4 r4 |', 3)} v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 t16 t16 m16 m16 f8 f8 |
        ${rep(S24, 7)} v13 s4 r4 v11 s16 s16 t16 t16 m16 m16 f8 |
        ${rep(SKANK, 7)} ${SF} ${rep(SKANK, 7)} v12 s4 s4 s8 s8 t16 m16 f16 f16 |`,
      hh: `
        ${HOC} ${rep('v8 o4 o4 o4 o4 |', 3)} ${HOC} ${rep('v8 o4 o4 o4 o4 |', 3)}
        ${HC} ${rep(H8, 6)} v12 c4 r2. |
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v12 c4 c4 c2 |`,
    },
  });
});

// 三つ首（ズメイ）：スラヴの踊り（トレパーク）の足踏みに、アコーディオンと爪弾きの震え。間に、三つの首＝三つの楽器が
// 同じ旋律を 2 小節ずつ遅れて追う輪唱を挟み、最後のサビは全音上
song('zmey', () => {
  const K = -2;
  const c = (s, k = 0) => shift(s, K + k);
  const PRE = 'Dm Dm Gm A';
  const A = 'Dm Dm Gm Dm Gm Dm Eb A Dm Dm Gm Dm Bb C A Dm';
  const CH = 'Bb C Dm Dm Gm A Dm Dm Gm C F Bb Eb A Dm A';
  const TREP = `o5 d8 e8 f8 d8 a4 a4 | a8 b-8 a8 g8 f4 d4 | g8 a8 b-8 g8 > d4 d4 | d8 c8 < b-8 a8 f2 |
          b-4. a8 g4 b-4 | a4. g8 f4 d4 | e-8 f8 g8 e-8 b-4 g4 | a2^8 r8 e8 c+8 |`;
  const TREP2 = `o5 d8 e8 f8 d8 a4 a4 | a8 b-8 a8 g8 f4 a4 | g8 a8 b-8 > c8 d4. c8 | < b-8 a8 g8 f8 a2 |
          b-4 > d4 f4. d8 | e4. c8 < g4 > c4 | c+4 e8 d8 c+4 < a4 | > d2. r4 |`;
  // 3 度下
  const TREP2L = `o5 d8 d8 d8 < a8 > f4 f4 | f8 g8 f8 e8 d4 f4 | d8 f8 g8 a8 b-4. a8 | g8 f8 e8 d8 f2 |
          f4 b-4 > d4. < b-8 | > c4. < g8 e4 g4 | a4 > c+8 < b8 a4 e4 | a2. r4 |`;
  const LCH = `o5 d4. e8 f4 b-4 | a8 g8 e4 g2 | f4. g8 a4 > d4 | c8 < b-8 a2. |
          b-4 b-8 a8 g4 > d4 | c+4. < b8 a4 > e4 | f4. e8 d4 < a4 | > d2. < a8 > c8 |
          d4. < b-8 g4 > d4 | e4. d8 c4 < g4 | > c4. < a8 f4 a4 | b-4. > c8 d4 f4 |
          g2 f8 e-8 d4 | e4. c+8 < a4 > c+4 | d2^8 < a8 > d8 f8 | e2 c+4 r4 |`;
  const LOW = `o4 b-4. b-8 > d4 f4 | e8 e8 c4 e2 | d4. e8 f4 a4 | a8 g8 f2. |
          g4 g8 f8 d4 b-4 | a4. g8 e4 > c+4 | d4. c8 < a4 f4 | f2. f8 a8 |
          b-4. g8 d4 b-4 | > c4. < b-8 g4 e4 | a4. f8 c4 f4 | f4. a8 b-4 > d4 |
          e-2 d8 c8 < b-4 | > c+4. < a8 e4 a4 | a2^8 f8 a8 > d8 | c+2 < a4 r4 |`;
  // 輪唱：どの 2 小節も同じ和音（Dm・Gm と A）に乗るので、重ねてもぶつからない
  const P = ['o5 d8 e8 f8 d8 a4 a4 | b-8 a8 g8 b-8 a4 e4 |', 'o6 f4. e8 d4 < a4 | b-4 > d4 c+2 |', 'o5 a8 r8 a8 r8 f8 g8 a4 | g4 b-4 a4 e4 |', 'o6 d8 d8 < a8 a8 f8 a8 > d4 | d4 < g4 a4 > c+4 |'];
  const CAN = 'Dm Gm,A Dm Gm,A Dm Gm,A Dm Gm,A';
  const V = 'Dm Eb Dm Eb Gm Eb A A';
  const C3 = `${shift(CH.replace(/ A$/, ''), 2)} A`;
  const cut = (s) => s.replace(/e2 c\+4 r4 \|\s*$|c\+2 < a4 r4 \|\s*$/, '');
  // 足踏み：表で低音、裏で和音（ズンチャ）
  const UMPA = 'x8 X8 x8 X8 x8 X8 x8 X8';
  const OPEN = 'X4. X8 X4 X8 x16 x16';
  const GAL = 'X8 x16 x16 x8 x16 x16 X8 x16 x16 x8 x16 x16';
  const S24 = 'r4 v12 s4 r4 s4 |';
  const STOMP = 'r8 v12 s8 r8 s8 r8 s8 v13 s8 s8 |';
  const SK = 'r8 v12 s8 r8 s8 r8 s8 r8 s8 |';
  const SF = 'r4 v12 s4 v11 s16 s16 s16 s16 v12 s16 s16 t16 m16 |';
  const K8 = 'v12 k8 r8 k8 r8 k8 r8 k8 r8 |';
  const K16 = 'v11 k8 k16 k16 k8 k16 k16 k8 k16 k16 k8 k16 k16 |';
  const K32 = 'v11 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 k16 |';
  const H8 = 'v8 h8 o8 h8 o8 h8 o8 h8 o8 |';
  const HC = 'v11 c4 v8 h8 o8 h8 o8 h8 o8 |';
  const HO = 'v8 o4 o4 o4 o4 |';
  const HOC = 'v12 c4 v8 o4 o4 o4 |';
  const TR = [0, 0, 1, 1, 2, 2, 1, 1, 3, 3, 2, 2, 1, 1, 2, 2];
  SONGS.zmey = {
    bpm: 178,
    melody: ['ac', 'vn', 'ld'],
    chords: c(`${PRE} ${A} ${CH}`),
    reverb: { size: 0.66, damp: 0.42 },
    gain: 0.78,
    ch: [
      { id: 'ac', type: 'inst', pan: -0.18, rev: 0.2, poly: 4, gain: 1, mml: `
        @bando q7 k${K} v13 o5 d8 d8 r4 a8 a8 r4 | d8 e8 f8 g8 a8 b-8 a8 g8 | {d g b-}8 r8 {d g b-}8 r8 {d g b-}8 {d g b-}8 r4 | {c+ e a}8 r8 {c+ e a}8 r8 a16 b16 > c+16 < b16 a16 g16 f16 e16 | L
        v14 ${TREP} ${TREP2}
        k0 v9 ${blocks(c(CH), { lo: 58 })}` },
      { id: 'vn', type: 'inst', pan: 0.18, rev: 0.3, poly: 3, gain: 0.95, mml: `
        @violin q8 k${K} [r1 |]4 L
        [r1 |]8 v13 ${TREP2L}
        v13 ${LCH}` },
      { id: 'ld', type: 'inst', pan: 0.05, rev: 0.2, poly: 2, gain: 2.1, drive: 5, mml: `
        @glead q8 k${K} [r1 |]4 L
        [r1 |]7 r2 v13 o4 a8 b8 > c+8 e8 | v13 ${TREP2}
        v14 ${LCH}` },
      { id: 'pp', type: 'inst', pan: 0.45, rev: 0.16, poly: 6, gain: 0.85, mml: `
        @pipa q8 v11 ${arp(c(PRE), { lo: 60, pat: TR })} L
        v11 ${arp(c(A), { lo: 60, pat: TR })}
        v10 ${arp(c(CH), { lo: 62, pat: TR })}` },
      { id: 'cho', type: 'inst', pan: 0, rev: 0.5, poly: 8, gain: 0.5, mml: `
        @cho q6 k${K} v13 o3 {d a > d}4 r4 {< d a > d}4 r4 | o3 {d a > d}4 r4 {< d a > d}4 r4 | o3 {g > d g}4 r4 {< g > d g}4 r4 | o3 {a > e a}4 r4 {< a > e a}4 {< a > e a}4 | L
        k0 [r1 |]8 q8 v9 ${blocks(c(A).split(' ').slice(8).join(' '), { lo: 48 })}
        v12 @cha ${blocks(c(CH), { lo: 59 })}` },
      { id: 'br', type: 'inst', pan: -0.3, rev: 0.28, poly: 4, gain: 1.1, mml: `
        @brs q7 k${K} [r1 |]4 L
        [r1 |]3 r2 v12 o4 {d a}8 {d a}8 r4 | [r1 |]3 r4 o4 {c+ a}4 {e > c+}4 < {a > e}4 | [r1 |]8
        q8 v12 ${LOW}` },
      { id: 'g1', type: 'inst', pan: -0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 7, mml: `
        v13 ${chug(c('Dm Dm'), 'X8 X8 r4 X8 X8 r4')} ${chug(c('Gm A'), 'X8 r8 X8 r8 X8 X8 r4')} L
        ${chug(c(A), UMPA)}
        ${chug(c(CH), OPEN)}` },
      { id: 'g2', type: 'inst', pan: 0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 6, mml: `
        v13 D7 ${chug(c('Dm Dm'), 'X8 X8 r4 X8 X8 r4')} ${chug(c('Gm A'), 'X8 r8 X8 r8 X8 X8 r4')} L
        ${chug(c(A), UMPA)}
        ${chug(c(CH), OPEN)}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.8, mml: `
        @ebass q6 v13 ${bass(c(PRE), 'R8 R8 r4 R8 R8 r4', { lo: 28, hi: 40 })} L
        ${bass(c(A), 'R4 F4 R4 F4', { lo: 28, hi: 40 })}
        ${bass(c(CH), 'R8 R8 O8 R8 R8 R8 F8 O8', { lo: 28, hi: 40 })}` },
      { id: 'kk', type: 'perc', pan: 0, rev: 0.05, gain: 1.1, mml: `
        v13 k8 k8 r4 k8 k8 r4 | v13 k8 k8 r4 k8 k8 r4 | v12 k8 r8 k8 r8 k8 k8 r4 | ${K32} L
        ${rep(K8, 7)} ${K32} ${rep(K8, 7)} ${K32}
        ${rep(K16, 7)} ${K32} ${rep(K16, 7)} ${K32}` },
      { id: 'sn', type: 'perc', pan: 0, rev: 0.14, gain: 1.7, mml: `
        r4 v13 s4 r4 s4 | r4 v13 s4 r4 s4 | r4 v13 s4 r4 s4 | v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 t16 t16 m16 m16 f8 f8 | L
        ${rep(SK, 3)} ${STOMP} ${rep(SK, 3)} ${SF} ${rep(SK, 3)} ${STOMP} ${rep(SK, 3)} ${SF}
        ${rep(S24, 7)} ${SF} ${rep(S24, 7)} ${SF}` },
      { id: 'hh', type: 'perc', pan: 0.12, rev: 0.12, gain: 2, mml: `
        v12 c4 r4 c4 r4 | v12 c4 r4 c4 r4 | v12 c4 r2. | v10 c2 c2 | L
        ${HC} ${rep(H8, 7)} ${HC} ${rep(H8, 7)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}` },
    ],
  };
  // 後半：低い合唱がにじり寄る 8 小節 → 三つの楽器の輪唱 → 全音上のサビ
  more('zmey', {
    chords: c(`${V} ${CAN} ${C3}`),
    ch: {
      ac: `
        k${K} [r1 |]6 v11 o4 a8 > c+8 e8 c+8 < a8 > c+8 e8 g8 | a16 g16 f16 e16 g16 f16 e16 d16 e8 c+8 < a4 |
        v14 ${P[0]} ${P[1]} ${P[2]} ${P[3]}
        k0 v10 ${blocks(c(C3), { lo: 60 })}`,
      vn: `
        v12 o4 d1 | e-2. d4 | d2 f2 | e-1 | g2. f4 | e-2 g2 | a1& | a2 r2 |
        [r1 |]2 v14 ${P[0]} ${P[1]} ${P[2]}
        v14 k${K + 2} ${cut(LCH)} k${K} o6 e2 c+4 r4 |`,
      ld: `
        [r1 |]8
        [r1 |]4 v14 ${P[0]} ${P[1]}
        v14 k${K + 2} ${cut(LCH)} k${K} o6 e2 c+4 r4 |`,
      pp: `
        v9 ${arp(c(V), { lo: 57, pat: [0, 'r', 1, 'r', 2, 'r', 1, 'r'], len: 8 })}
        v11 ${arp(c(CAN), { lo: 60, pat: TR })}
        v11 ${arp(c(C3), { lo: 64, pat: TR })}`,
      cho: `
        @cho v13 ${blocks(c(V), { lo: 45 })}
        v9 ${blocks(c(CAN), { lo: 48 })}
        @cha v13 ${blocks(c(C3), { lo: 61 })}`,
      br: `
        [r1 |]6 v12 o4 {c+ e}1 | {e a}2 r2 |
        [r1 |]7 r2 v13 o4 {e a}4 {a > c+}4 |
        v13 k${K + 2} ${cut(LOW)} k${K} o5 c+2 < a4 r4 |`,
      g1: `
        ${chug(c(V), 'X4 x8 x8 r8 x8 x16 x16 x8')}
        ${chug(c(CAN), GAL)}
        ${chug(c(C3), OPEN)}`,
      g2: `
        ${chug(c(V), 'X4 x8 x8 r8 x8 x16 x16 x8')}
        ${chug(c(CAN), GAL)}
        ${chug(c(C3), OPEN)}`,
      bs: `
        ${bass(c(V), 'R4 R8 R8 r8 R8 R16 R16 R8', { lo: 28, hi: 40 })}
        ${bass(c(CAN), 'R8 R16 R16 R8 R16 R16 R8 R16 R16 R8 R16 R16', { lo: 28, hi: 40 })}
        ${bass(c(C3), 'R8 R8 O8 R8 R8 R8 F8 O8', { lo: 28, hi: 40 })}`,
      kk: `
        ${rep('v12 k4 k8 k8 r8 k8 k16 k16 k8 |', 7)} ${K32}
        ${rep(K16, 7)} ${K32}
        ${rep(K16, 7)} ${K32} ${rep(K16, 7)} v12 k4 k4 k16 k16 k16 k16 k8 r8 |`,
      sn: `
        ${rep('r2 v13 s4 r4 |', 6)} r2 v12 s8 s8 s8 s8 | v10 s16 s16 s16 s16 v11 s16 s16 s16 s16 v12 t16 t16 m16 m16 f8 f8 |
        ${rep(S24, 7)} ${SF}
        ${rep(SK, 7)} ${SF} ${rep(SK, 7)} v12 s4 s4 t16 t16 m16 m16 f8 r8 |`,
      hh: `
        ${HOC} ${rep('v7 h4 h4 h4 h4 |', 3)} ${HOC} ${rep('v7 h4 h4 h4 h4 |', 3)}
        ${HC} ${rep(H8, 3)} ${HC} ${rep(H8, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v12 c4 c4 c4 r4 |`,
    },
  });
});

// 針の獣（ペルーダ）：転がる 3 連のジーグ。退治のあと、町が笛と太鼓で踊って祝った言い伝えから、笛と、手回しの弦（ハーディガーディ）の
// 鳴りっぱなしの 5 度。後半は、水の底をはう低音 → 5 度ずつ落ちて転がり続ける掛け合い → 全音上のサビ
song('peluda', () => {
  const c = (s, k = 0) => shift(s, k);
  const PRE = 'Am Am G E';
  const A = 'Am D Am G Am D G,E Am C G D Am F G E E';
  const CH = 'F G Am D Dm G C E F G Am D F G E E';
  const T1 = `o5 a6 b12 o6 c12 o5 b12 a12 o6 e4 e6 d12 | f+6 e12 d12 e12 f+12 a4 r6 a12 | g6 e12 c12 d12 e12 d6 c12 o5 a4 | b6 o6 c12 d4 o5 g4 b12 a12 g12 |
          o5 a6 b12 o6 c12 o5 b12 a12 o6 e4 g6 e12 | f+12 e12 d12 f+12 g12 a12 b4 a6 f+12 | g6 f+12 e12 d12 o5 b12 g+6 b12 o6 e4 | o5 a2 r6 e12 g12 a12 b12 |`;
  const T2 = `o6 c4 e6 g12 g4 e6 c12 | d4 o5 b6 o6 d12 g4 d4 | f+6 g12 a4 f+12 e12 d12 a4 | e4^12 d12 c12 o5 b12 a12 b12 o6 c4 |
          o6 c6 o5 a12 f4 a12 o6 c12 f12 a4 | b6 a12 g12 a12 b12 d4 g4 | g+4^12 a12 b12 g+6 e12 o5 b4 | o6 e2 r6 e12 f+12 g+12 b12 |`;
  // 3 度・4 度下
  const T2L = `o5 g4 o6 c6 e12 e4 c6 o5 g12 | b4 g6 b12 o6 d4 o5 b4 | o6 d6 e12 f+4 d12 c12 o5 a12 o6 f+4 | c4^12 o5 b12 a12 g12 e12 g12 a4 |
          o5 a6 f12 c4 f12 a12 o6 c12 f4 | g6 f12 d12 f12 g12 o5 b4 o6 d4 | e4^12 f+12 g+12 e6 o5 b12 g+4 | b2 r2 |`;
  const LCH = `o6 c4^6 d12 f4 e6 d12 | d4^6 o5 b12 g4 b4 | o6 c4 e4 a2 | f+6 e12 f+4 d4 o5 a4 |
          o5 a4^6 o6 d12 f4 a6 g12 | g4 d4 b4^12 a12 g12 | g4^6 e12 c4 g4 | g+2 e4 b4 |
          o6 a4^6 g12 a4 f6 g12 | b4^6 a12 g4 d4 | e6 a12 a4^6 b12 o7 c4 | o6 a4 f+4 d6 e12 f+4 |
          o6 a4 f4 c4 f6 a12 | b4 g4 d4 g6 b12 | o7 e2^6 d12 o6 b4 | g+2 r4 e12 f+12 g+12 |`;
  const LOW = `o4 a4^6 g12 f4 a4 | b4^6 g12 d4 g4 | a4 o5 c4 e2 | d6 c12 d4 o4 a4 f+4 |
          o4 f4^6 a12 o5 d4 f6 e12 | d4 o4 b4 o5 g4^12 f12 e12 | e4^6 c12 o4 g4 o5 e4 | e2 o4 b4 o5 g+4 |
          o5 c4^6 o4 a12 o5 c4 o4 a6 b12 | o5 d4^6 c12 o4 b4 g4 | o5 c6 e12 e4^6 e12 a4 | f+4 d4 o4 a6 b12 o5 d4 |
          o5 f4 c4 o4 a4 o5 c6 f12 | g4 d4 o4 b4 o5 d6 g12 | g+2^6 e12 e4 | e2 r2 |`;
  const V = 'Am Bb Am Bb Dm Bb E E';
  const W = 'Am,Dm G,C F,Bb E Am,Dm G,C F,E E';
  const C3 = `${shift(CH.replace(/ E$/, ''), 2)} E`;
  const cut = (x) => x.replace(/g\+2 r4 e12 f\+12 g\+12 \|\s*$|e2 r2 \|\s*$/, '');
  // 転がる節：となりの音を行って戻る形を、5 度ずつ落とす
  const R1 = `o6 a12 g+12 a12 e12 d12 e12 f12 e12 f12 d12 c+12 d12 | g12 f+12 g12 d12 c12 d12 e12 d12 e12 c12 o5 b12 o6 c12 | f12 e12 f12 c12 o5 b12 o6 c12 d12 c12 d12 o5 b-12 a12 b-12 | b12 o6 d12 e12 g+12 a12 b12 g+4 e4 |`;
  const R2 = `o6 a12 g+12 a12 e12 d12 e12 f12 e12 f12 d12 c+12 d12 | g12 f+12 g12 d12 c12 d12 e12 d12 e12 c12 o5 b12 o6 c12 | f12 g12 a12 c12 d12 f12 e12 f+12 g+12 b12 a12 g+12 | o7 e4 o6 b4 g+12 f+12 e12 f+12 g+12 b12 |`;
  const down = (x) => x.replace(/o(\d)/g, (_, n) => `o${n - 1}`);
  const GAL = 'X6 x12 x12 x12 x12 X6 x12 x12 x12 x12';
  const OPEN = 'X4 x6 X12 X4 x12 x12 x12';
  const CREEP = 'X4 r6 x12 r6 x12 x12 x12 x12';
  const DRN = (a, b) => `{${a} ${b}}6 {${a} ${b}}12 {${a} ${b}}12 {${a} ${b}}12 {${a} ${b}}12 {${a} ${b}}6 {${a} ${b}}12 {${a} ${b}}4 |`;
  const JIG = [0, 1, 2, 3, 2, 1, 0, 1, 2, 4, 3, 2];
  const S24 = 'r4 v12 s4 r4 s4 |';
  const SH = 'r4 v12 s6 v8 s12 r4 v12 s6 v8 s12 |';
  const SF = 'r4 v12 s4 v11 s12 s12 s12 v12 t12 m12 f12 |';
  const SFF = 'v10 s12 s12 s12 v11 s12 s12 s12 v12 t12 t12 t12 m12 f12 f12 |';
  const K6 = 'v12 k6 k12 k4 k6 k12 k4 |';
  const KG = 'v11 k6 k12 k12 k12 k12 k6 k12 k12 k12 k12 |';
  const KR = 'v11 k12 k12 k12 k12 k12 k12 k12 k12 k12 k12 k12 k12 |';
  const H6 = 'v8 h6 h12 o6 h12 h6 h12 o6 h12 |';
  const HC = 'v11 c4 v8 o6 h12 h6 h12 o6 h12 |';
  const HO = 'v8 o4 o4 o4 o4 |';
  const HOC = 'v12 c4 v8 o4 o4 o4 |';
  // 祭りの長い太鼓
  const TB = 'v10 m6 m12 t12 m12 m12 m6 m12 t4 |';
  SONGS.peluda = {
    bpm: 174,
    melody: ['ff', 'vn', 'ld'],
    chords: c(`${PRE} ${A} ${CH}`),
    reverb: { size: 0.62, damp: 0.42 },
    gain: 0.78,
    ch: [
      { id: 'ff', type: 'inst', pan: -0.1, rev: 0.26, poly: 2, gain: 1.25, mml: `
        @dizi q7 v13 r1 | r2 r6 o5 e12 g12 a12 b12 | o6 d6 o5 b12 g12 b12 o6 d12 g4 f+6 d12 | e12 f+12 g+12 a12 g+12 f+12 e4 b4 | L
        v14 ${T1} ${T2}
        v9 ${arp(c(CH), { lo: 76, pat: JIG, len: 12 })}` },
      { id: 'vn', type: 'inst', pan: 0.22, rev: 0.28, poly: 3, gain: 0.95, mml: `
        @violin q8 [r1 |]4 L
        [r1 |]4 v12 ${down(T1).split('|').slice(4, 8).join('|')}| v13 ${T2L}
        v13 ${LCH}` },
      { id: 'ld', type: 'inst', pan: 0.05, rev: 0.2, poly: 2, gain: 2.1, drive: 5, mml: `
        @glead q8 [r1 |]4 L
        [r1 |]7 r2 r4 v13 o4 e12 g12 b12 | v13 ${down(T2)}
        v14 ${down(LCH)}` },
      { id: 'hg', type: 'inst', pan: -0.4, rev: 0.14, poly: 4, gain: 0.9, mml: `
        @bando q7 v12 ${rep(DRN('o3a', 'o4e'), 2)} ${DRN('o3g', 'o4d')} ${DRN('o3e', 'o3b')} L
        v11 ${blocks(c(A), { lo: 52, rh: ['6', '12', '12', '12', '12', '6', '12', '4'], rh2: ['6', '12', '12', '12', '12'] })}
        v9 ${blocks(c(CH), { lo: 57 })}` },
      { id: 'cho', type: 'inst', pan: 0, rev: 0.5, poly: 8, gain: 0.48, mml: `
        @cho q8 v11 ${blocks(c(PRE), { lo: 45 })} L
        [r1 |]8 v9 ${blocks(c(A).split(' ').slice(8).join(' '), { lo: 48 })}
        v12 @cha ${blocks(c(CH), { lo: 60 })}` },
      { id: 'br', type: 'inst', pan: -0.25, rev: 0.28, poly: 4, gain: 1.1, mml: `
        @brs q7 v12 o3 {a > e}6 {< a > e}12 r4 r2 | o3 {a > e}6 {< a > e}12 r4 r2 | o3 {g > d}4 r2. | o3 {e b}4 r4 {e b}4 {e b}4 | L
        [r1 |]7 r2 v12 o4 {c e}6 {c e}12 {d g}4 | [r1 |]6 q8 o4 {e g+}1 | {e b}2 r2 |
        v12 ${LOW}` },
      { id: 'g1', type: 'inst', pan: -0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 7, mml: `
        v13 ${chug(c('Am Am'), 'X6 X12 r4 X6 X12 r4')} ${chug(c('G E'), GAL)} L
        ${chug(c(A), GAL)}
        ${chug(c(CH), OPEN)}` },
      { id: 'g2', type: 'inst', pan: 0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 6, mml: `
        v13 D7 ${chug(c('Am Am'), 'X6 X12 r4 X6 X12 r4')} ${chug(c('G E'), GAL)} L
        ${chug(c(A), GAL)}
        ${chug(c(CH), OPEN)}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.8, mml: `
        @ebass q6 v13 ${bass(c('Am Am'), 'R6 R12 r4 R6 R12 r4', { lo: 28, hi: 40 })} ${bass(c('G E'), 'R6 R12 R6 R12 R6 R12 R6 R12', { lo: 28, hi: 40 })} L
        ${bass(c(A), 'R6 R12 F6 R12 R6 R12 F6 O12', { lo: 28, hi: 40 })}
        ${bass(c(CH), 'R6 R12 R6 O12 R6 R12 F6 O12', { lo: 28, hi: 40 })}` },
      { id: 'kk', type: 'perc', pan: 0, rev: 0.05, gain: 1.1, mml: `
        v13 k6 k12 r4 k6 k12 r4 | k6 k12 r4 k6 k12 r4 | ${K6} ${KR} L
        ${rep(KG, 7)} ${KR} ${rep(KG, 7)} ${KR}
        ${rep(KR, 3)} ${KG} ${rep(KR, 3)} ${KG} ${rep(KR, 3)} ${KG} ${rep(KR, 4)}` },
      { id: 'sn', type: 'perc', pan: 0, rev: 0.14, gain: 1.7, mml: `
        ${TB} ${TB} ${S24} ${SFF} L
        ${rep(SH, 7)} ${SF} ${rep(SH, 7)} ${SFF}
        ${rep(S24, 7)} ${SF} ${rep(S24, 7)} ${SFF}` },
      { id: 'tb', type: 'perc', pan: -0.2, rev: 0.2, gain: 1.3, mml: `
        r1 | r1 | ${TB} r1 | L
        ${rep(TB, 16)}
        [r1 |]16` },
      { id: 'hh', type: 'perc', pan: 0.12, rev: 0.12, gain: 2, mml: `
        v12 c4 r2. | r1 | ${HOC} v10 c2 c2 | L
        ${HC} ${rep(H6, 7)} ${HC} ${rep(H6, 7)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}` },
    ],
  };
  more('peluda', {
    chords: c(`${V} ${W} ${C3}`),
    ch: {
      ff: `
        [r1 |]4 v11 o5 d2 f4 e6 d12 | f2 d4 o4 b-4 | o5 e4^6 f12 e4 d4 | e2 r6 b12 o6 d12 e12 g+12 |
        v14 ${R1} v11 ${down(R2).split('|').slice(0, 3).join('|')}| r1 |
        v10 ${arp(c(C3), { lo: 78, pat: JIG, len: 12 })}`,
      vn: `
        v12 o4 a2 e4 g6 a12 | b-2 f4 d4 | e4^6 g12 a4 o5 c4 | o4 b-2. a6 g12 | a2 f4 d4 | f2 b-2 | b1& | b2 r2 |
        v10 ${down(R1)} v13 ${R2}
        v14 k2 ${cut(LCH)} k0 o6 g+2 r4 e12 f+12 g+12 |`,
      ld: `
        [r1 |]8
        [r1 |]4 v14 ${down(R2)}
        v14 k2 ${down(cut(LCH))} k0 o5 g+2 r4 e12 f+12 g+12 |`,
      hg: `
        v9 ${rep(DRN('o3a', 'o4e'), 1)} ${DRN('o3b-', 'o4f')} ${DRN('o3a', 'o4e')} ${DRN('o3b-', 'o4f')} ${DRN('o3d', 'o3a')} ${DRN('o3b-', 'o4f')} ${DRN('o3e', 'o3b')} ${DRN('o3e', 'o3b')}
        v11 ${blocks(c(W), { lo: 52, rh: ['6', '12', '12', '12', '12', '6', '12', '4'], rh2: ['6', '12', '12', '12', '12'] })}
        v10 ${blocks(c(C3), { lo: 59 })}`,
      cho: `
        @cho v13 ${blocks(c(V), { lo: 45 })}
        v9 ${blocks(c(W), { lo: 48 })}
        @cha v13 ${blocks(c(C3), { lo: 62 })}`,
      br: `
        [r1 |]6 v11 o3 {e b}1 | {e b}2 o4 {e g+}2 |
        [r1 |]3 v12 o4 {e g+}4 r4 {e b}4 r4 | [r1 |]3 v13 {e g+}4 {e b}4 {g+ > e}2 |
        v13 k2 ${cut(LOW)} k0 o4 e2 r2 |`,
      g1: `
        ${chug(c(V), CREEP)}
        ${chug(c(W), GAL)}
        ${chug(c(C3), OPEN)}`,
      g2: `
        ${chug(c(V), CREEP)}
        ${chug(c(W), GAL)}
        ${chug(c(C3), OPEN)}`,
      bs: `
        ${bass(c(V), 'R4 r6 R12 R6 R12 F6 O12', { lo: 28, hi: 40 })}
        ${bass(c(W), 'R6 R12 F6 R12 R6 R12 F6 R12', { lo: 28, hi: 40 })}
        ${bass(c(C3), 'R6 R12 R6 O12 R6 R12 F6 O12', { lo: 28, hi: 40 })}`,
      kk: `
        ${rep('v12 k4 r6 k12 r6 k12 k6 k12 |', 7)} ${KR}
        ${rep(KG, 3)} ${KR} ${rep(KG, 3)} ${KR}
        ${rep(KR, 3)} ${KG} ${rep(KR, 3)} ${KG} ${rep(KR, 3)} ${KG} ${rep(KR, 3)} v12 k4 k4 k12 k12 k12 k4 |`,
      sn: `
        ${rep('r2 v13 s4 r4 |', 6)} r2 v12 s4 s4 | ${SFF}
        ${rep(SH, 3)} ${SF} ${rep(SH, 3)} ${SFF}
        ${rep(S24, 7)} ${SF} ${rep(S24, 7)} v12 s4 s4 t12 t12 m12 f4 |`,
      tb: `
        [r1 |]4 ${rep('v9 f4 r6 m12 r4 f4 |', 4)}
        ${rep(TB, 8)}
        [r1 |]16`,
      hh: `
        ${HOC} ${rep('v7 h4 h4 h4 h4 |', 3)} ${HOC} ${rep('v7 h4 h4 h4 h4 |', 3)}
        ${HC} ${rep(H6, 3)} ${HC} ${rep(H6, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v12 c4 c4 c2 |`,
    },
  });
});

// 黄金の竜（ファフニール）：北欧の行進。開いた 5 度を鳴らし続ける弦（ハルダンゲル・フィドル風で、4 度を半音上げる節が混じる）と、男声、金床の音（鳴り響く黄金）。
// 後半は、低い所からの語り → 腕輪の節：前から弾いた節と、同じ節を後ろから弾いたものを同時に重ねる（和音の並びも前後対称なので合う） → 全音上のサビ
song('fafnir', () => {
  const c = (s, k = 0) => shift(s, k);
  const PRE = 'Em Em C D';
  const A = 'Em D Em C Em D C,D Em Em D G C Am Em B B';
  const CH = 'C D Em Em C D G B Am Em C D G,D Em C,Am B';
  const T1 = `o5 e4. f+8 g4 b4 | a8 g8 f+8 d8 a4. f+8 | g4. f+8 e4 o4 b4 | o5 c8 d8 e8 g8 e2 |
          o5 e4. f+8 g4 b4 | o6 d4 c8 o5 b8 a4 f+4 | g8. a16 g8 e8 f+4 a4 | e2^8 r8 b8 o6 d8 |`;
  const T2 = `o6 e4. d8 o5 b4 g4 | a8 b8 a8 f+8 d4 a4 | b4. o6 c8 d4 o5 b4 | o6 e8 d8 c8 o5 b8 o6 c4 o5 g4 |
          o5 a8. b16 o6 c8 o5 a8 o6 e4. c8 | o5 b4 g4 e4 o6 e4 | d+4. c+8 o5 b8 o6 c+8 d+8 e8 | f+2 r8 o5 b8 o6 c+8 d+8 |`;
  // 下のハモリ（3 度・4 度・6 度）
  const T2L = `o5 b4. b8 g4 e4 | f+8 g8 f+8 d8 o4 a4 o5 f+4 | g4. a8 b4 g4 | o6 c8 o5 b8 a8 g8 e4 e4 |
          o5 e8. g16 a8 e8 a4. a8 | g4 e4 o4 b4 o5 b4 | b4. a8 f+8 a8 b8 o6 c+8 | d+2 r2 |`;
  const LCH = `o5 g4. e8 g4 o6 c4 | o5 b8 a8 f+4 a2 | g4. a8 b4 o6 e4 | d8 o5 b8 b2. |
          o6 c4. o5 b8 g4 o6 e4 | d4. c8 o5 a4 o6 f+4 | g4. f+8 d4 o5 b4 | o6 d+2^8 o5 b8 o6 c+8 d+8 |
          o6 e4. c8 o5 a4 o6 e4 | g4. f+8 e4 o5 b4 | o6 e8. d16 c8 o5 b8 o6 c4 o5 g4 | a4. b8 o6 d4 f+4 |
          o6 g4. g8 a4 f+4 | g8 f+8 e4 b2 | g4 e8 g8 c4 e4 | d+2 r8 o5 b8 o6 c+8 d+8 |`;
  const LOW = `o4 e2 g4 e4 | f+2 d4 f+4 | b2 g4 b4 | g2 e2 | e4. g8 o5 c2 | o4 a2 o5 d4 o4 a4 | b2 g4 d4 | f+2. b4 |
          o5 c2 o4 a4 o5 c4 | o4 b2 g4 e4 | g2 e4 g4 | f+2 a4 o5 d4 | o4 b2 a2 | g2 b2 | g2 e2 | f+2 d+2 |`;
  const V = 'Em Em F# F# C D B B';
  const W = 'Em D C G G C D Em';
  const four = (x, a) => `${x.split('|').slice(a, a + 4).join('|')}|`;
  const HOOK = 'C D Em Em', TOP = 'G,D Em C,Am';
  const C3 = `${shift(`${HOOK} ${TOP}`, 2)} B`;
  const last = (x, end) => `k2 ${four(x, 0)} ${x.split('|').slice(12, 15).join('|')}| k0 ${end}`;
  // 腕輪の節：[高さ, 長さ]。前半の 4 小節は細かく、後半の 4 小節は長い音
  const RING = `o5e8 o5f+8 o5g8 o5b8 o6e4 o5b4 / o5a8 o5b8 o5a8 o5f+8 o5d4 o5a4 / o5g8 o5a8 o5g8 o5e8 o5c4 o5g4 / o5b8 o6c8 o6d8 o5b8 o5g2 /
          o5b2 o6d4 o5b4 / o6c2 o5g4 o6e4 / o6d2 o5a4 o5f+4 / o5g2 o5e2`.split('/').map((x) => x.trim().split(/\s+/));
  const mml = (r) => `${r.map((x) => x.join(' ')).join(' | ')} |`;
  const OUT = mml(RING), BACK = mml([...RING].reverse().map((x) => [...x].reverse()));
  const down = (x) => x.replace(/o(\d)/g, (_, n) => `o${n - 1}`);
  const GAL = 'X8 x16 x16 x8 x16 x16 X8 x16 x16 X8 X8';
  const OPEN = 'X4. x8 X4 x16 x16 X8';
  const CREEP = 'X2 r8 x8 x16 x16 x8';
  // 鳴り続ける開放弦
  const DR = (a, b) => `{${a} ${b}}8 {${a} ${b}}16 {${a} ${b}}16 {${a} ${b}}8 {${a} ${b}}8 {${a} ${b}}8 {${a} ${b}}16 {${a} ${b}}16 {${a} ${b}}4 |`;
  const EB = DR('o4e', 'o4b'), DA = DR('o4d', 'o4a'), CG = DR('o4c', 'o4g'), GD = DR('o3g', 'o4d'), AE = DR('o3a', 'o4e'), BF = DR('o3b', 'o4f+');
  const S24 = 'r4 v12 s4 r4 s4 |';
  const SG = 'r4 v12 s8. v7 s16 r4 v12 s8 v8 s16 s16 |';
  const SF = 'r4 v12 s4 v10 s16 s16 s16 s16 v12 t16 m16 f16 f16 |';
  const SFF = 'v10 s8 s16 s16 v11 s8 s16 s16 v12 t16 t16 t16 t16 m8 f8 |';
  const KG = 'v11 k8 k16 k16 k8 k16 k16 k8 k16 k16 k8 k8 |';
  const KR = `v11 ${rep('k16 k16 k16 k16', 4)} |`;
  const KM = 'v12 k4 r8 k16 k16 k4 r8 k8 |';
  const H8 = 'v8 h8 h8 o8 h8 h8 h8 o8 h8 |';
  const HC = 'v11 c4 v8 o8 h8 h8 h8 o8 h8 |';
  const HO = 'v8 o4 o4 o4 o4 |';
  const HOC = 'v12 c4 v8 o4 o4 o4 |';
  // 枠太鼓と、金床
  const TB = 'v11 f4 r8 m16 m16 f8 m8 t8 m8 |';
  const EA = 'v9 r4 e4 r4 e8 v6 e8 |';
  const EC = 'v10 e4 r8 e8 r4 e4 |';
  SONGS.fafnir = {
    bpm: 160,
    melody: ['fd', 'ld', 'br'],
    chords: c(`${PRE} ${A} ${CH}`),
    reverb: { size: 0.7, damp: 0.4 },
    gain: 0.73,
    ch: [
      { id: 'fd', type: 'inst', pan: 0.18, rev: 0.28, poly: 3, gain: 1.15, mml: `
        @violin q8 v13 r1 | r2 o5 e8 f+8 g8 a+8 | b4. a+8 g8 f+8 e4 | f+8 g8 a8 b8 a4 o4 b8 o5 d8 | L
        v14 ${T1} ${T2}
        v14 ${LCH}` },
      { id: 'dr', type: 'inst', pan: -0.35, rev: 0.16, poly: 4, gain: 0.72, mml: `
        @violin q7 v11 ${EB} ${EB} ${CG} ${DA} L
        v11 ${EB} ${DA} ${EB} ${CG} ${EB} ${DA} o4 {c g}8 {c g}16 {c g}16 {c g}8 {c g}8 {d a}8 {d a}16 {d a}16 {d a}4 | ${EB}
        ${EB} ${DA} ${GD} ${CG} ${AE} ${EB} ${BF} ${BF}
        v10 ${blocks(c(CH), { lo: 57 })}` },
      { id: 'ld', type: 'inst', pan: 0.05, rev: 0.2, poly: 2, gain: 2.1, drive: 5, mml: `
        @glead q8 [r1 |]4 L
        [r1 |]7 r2 r4 v13 o4 b8 o5 d8 | v13 ${T2L}
        v14 ${down(LCH)}` },
      { id: 'cho', type: 'inst', pan: 0, rev: 0.5, poly: 8, gain: 0.5, mml: `
        @cho q8 v13 ${blocks(c(PRE), { lo: 43 })} L
        q7 v13 ${blocks(c('Em D Em C Em D C,D Em'), { lo: 43, rh: ['4', '4', '2'], rh2: ['4', '4'] })}
        q8 v10 ${blocks(c('Em D G C Am Em B B'), { lo: 48 })}
        v13 @cha ${blocks(c(CH), { lo: 59 })}` },
      { id: 'br', type: 'inst', pan: -0.22, rev: 0.32, poly: 3, gain: 1.15, mml: `
        @horn q8 v14 o3 e2^8 b8 o4 e8 b8 | e2. r4 | o3 {g o4 c}2 {g o4 e}2 | o3 {a o4 d}2 {a o4 f+}2 | L
        @brs q7 [r1 |]3 v12 r2 o4 {c e}8 {c e}16 {c e}16 {c g}4 | [r1 |]3 r2 o3 {b o4 e}8 {b o4 e}16 {b o4 e}16 {b o4 e}4 |
        [r1 |]6 q8 v12 o4 {d+ f+}1 | {d+ f+}2 r2 |
        @horn v14 ${LOW}` },
      { id: 'g1', type: 'inst', pan: -0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 7, mml: `
        v13 ${chug(c('Em Em'), 'X4 r4 X4 r8 x16 x16')} ${chug(c('C D'), GAL)} L
        ${chug(c(A), GAL)}
        ${chug(c(CH), OPEN)}` },
      { id: 'g2', type: 'inst', pan: 0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 6, mml: `
        v13 D7 ${chug(c('Em Em'), 'X4 r4 X4 r8 x16 x16')} ${chug(c('C D'), GAL)} L
        ${chug(c(A), GAL)}
        ${chug(c(CH), OPEN)}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.8, mml: `
        @ebass q6 v13 ${bass(c('Em Em'), 'R4 r4 R4 r8 R8', { lo: 28, hi: 40 })} ${bass(c('C D'), 'R8 R16 R16 R8 R8 R8 R16 R16 R8 R8', { lo: 28, hi: 40 })} L
        ${bass(c(A), 'R8 R16 R16 F8 R8 R8 R16 R16 F8 O8', { lo: 28, hi: 40 })}
        ${bass(c(CH), 'R8 R8 R8 O8 R8 R8 F8 O8', { lo: 28, hi: 40 })}` },
      { id: 'kk', type: 'perc', pan: 0, rev: 0.05, gain: 1.1, mml: `
        v13 k4 r4 k4 r4 | k4 r4 k4 r8 k16 k16 | ${KG} ${KR} L
        ${rep(KG, 7)} ${KR} ${rep(KG, 7)} ${KR}
        ${rep(KM, 3)} ${KR} ${rep(KM, 3)} ${KR} ${rep(KR, 3)} ${KG} ${rep(KR, 4)}` },
      { id: 'sn', type: 'perc', pan: 0, rev: 0.16, gain: 1.7, mml: `
        r1 | r1 | ${S24} ${SFF} L
        ${rep(SG, 7)} ${SF} ${rep(SG, 7)} ${SFF}
        ${rep(S24, 7)} ${SF} ${rep(S24, 7)} ${SFF}` },
      { id: 'tb', type: 'perc', pan: -0.18, rev: 0.24, gain: 1.35, mml: `
        v13 j2 j2 | j2 j4 v11 f8 f8 | ${TB} ${TB} L
        ${rep(TB, 16)}
        ${rep('v12 j2 v10 f4 f8 m8 |', 16)}` },
      { id: 'an', type: 'perc', pan: 0.32, rev: 0.34, gain: 1.1, mml: `
        r1 | v9 r2 e4 e4 | ${EA} ${EA} L
        ${rep(EA, 16)}
        ${rep(EC, 16)}` },
      { id: 'hh', type: 'perc', pan: 0.12, rev: 0.12, gain: 2, mml: `
        v12 c4 r2. | r1 | ${HOC} v10 c2 c2 | L
        ${HC} ${rep(H8, 7)} ${HC} ${rep(H8, 7)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}` },
    ],
  };
  more('fafnir', {
    chords: c(`${V} ${W} ${C3}`),
    ch: {
      fd: `
        [r1 |]2 v12 o5 f+4. g8 a+8 b8 o6 c+4 | o5 a+8 g8 f+8 a+8 f+2 | [r1 |]2 v13 b4 o6 d+4 f+4. e8 | d+2 r2 |
        v14 ${OUT}
        v14 ${last(LCH, 'o6 d+2 r8 o5 b8 o6 c+8 d+8 |')}`,
      dr: `
        v10 ${EB} ${EB} ${rep(DR('o3f+', 'o4c+'), 2)} ${CG} ${DA} ${BF} ${BF}
        v10 ${EB} ${DA} ${CG} ${GD} ${GD} ${CG} ${DA} ${EB}
        v10 ${blocks(c(C3), { lo: 59 })}`,
      ld: `
        [r1 |]8
        v14 ${BACK}
        v14 ${last(down(LCH), 'o5 d+2 r8 o4 b8 o5 c+8 d+8 |')}`,
      cho: `
        @cho q7 v14 ${blocks(c(V), { lo: 42, rh: ['4.', '8', '2'], rh2: ['4', '4'] })}
        q8 v10 ${blocks(c(W), { lo: 48 })}
        @cha v14 ${blocks(c(C3), { lo: 61 })}`,
      br: `
        @horn q8 v15 o3 e4. f+8 g8 a+8 b4 | b8 a+8 g8 f+8 e2 | [r1 |]2 o4 g4. a8 g8 e8 c4 | a4. b8 a8 f+8 d4 | v12 o3 {b o4 f+}1 | {b o4 d+}2 r2 |
        [r1 |]3 @brs q7 v12 r2 o4 {d g}8 {d g}16 {d g}16 {d g}4 | o4 {d g}4 r2. | [r1 |]2 r2 o3 {b o4 e}8 {b o4 e}16 {b o4 e}16 {b o4 e}4 |
        @horn q8 v15 ${last(LOW, 'o4 f+2 d+2 |')}`,
      g1: `
        ${chug(c(V), CREEP)}
        ${chug(c(W), GAL)}
        ${chug(c(C3), OPEN)}`,
      g2: `
        ${chug(c(V), CREEP)}
        ${chug(c(W), GAL)}
        ${chug(c(C3), OPEN)}`,
      bs: `
        ${bass(c(V), 'R2 r8 R8 F8 O8', { lo: 28, hi: 40 })}
        ${bass(c(W), 'R8 R16 R16 F8 R8 R8 R16 R16 F8 O8', { lo: 28, hi: 40 })}
        ${bass(c(C3), 'R8 R8 R8 O8 R8 R8 F8 O8', { lo: 28, hi: 40 })}`,
      kk: `
        ${rep('v12 k4 r4 k8 k8 r8 k16 k16 |', 7)} ${KR}
        ${rep(KG, 3)} ${KR} ${rep(KG, 3)} ${KR}
        ${rep(KR, 7)} v12 k4 k4 k16 k16 k16 k16 k4 |`,
      sn: `
        ${rep('r2 v13 s4 r4 |', 6)} r2 v12 s4 s4 | ${SFF}
        ${rep(SG, 3)} ${SF} ${rep(SG, 3)} ${SFF}
        ${rep(S24, 7)} v12 s4 s4 t16 t16 m16 m16 f4 |`,
      tb: `
        ${rep('v13 j4 r8 f16 f16 j4 m8 m8 |', 8)}
        ${rep(TB, 8)}
        ${rep('v12 j2 v10 f4 f8 m8 |', 8)}`,
      an: `
        ${rep('v8 r2 r8 e8 r4 |', 8)}
        ${rep('v10 e8 r8 e8 r8 e8 r8 e8 r8 |', 8)}
        ${rep(EC, 8)}`,
      hh: `
        ${HOC} ${rep('v7 h4 h4 h4 h4 |', 3)} ${HOC} ${rep('v7 h4 h4 h4 h4 |', 3)}
        ${HC} ${rep(H8, 3)} ${HC} ${rep(H8, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v12 c4 c4 c2 |`,
    },
  });
});

// 番人の竜（ラードーン）：ギリシアの輪踊りカラマティアノスの拍子（7/8。3＋2＋2）。前半は D の上のヒジャーズ（D E♭ F# G）、サビで G 短調にひらく。
// 後半は「百の頭、ありとあらゆる声」：同じ節を 2 小節ごとに違う楽器が歌い、前の声は残ったまま重なっていく（竪琴 → 牛の角笛 → 笛 → 子犬の笛 → 弦 → ギター → 合唱 → 全員）。
// 最後のサビは全音上。終わりは F→E→E♭ と半音ずつ下がって、頭の D に戻る
song('ladon', () => {
  const PRE = 'D D Eb D';
  const A = 'D D Eb D Cm Eb D D D D Eb D Gm F Eb D';
  const CH = 'Eb F Gm Gm Eb F Bb D Eb F Gm Bb Cm Eb D D';
  const T1 = `o5 d8 d+8 f+8 g4 f+4 | a4. g8 f+8 g4 | a+8 a8 g8 a+4 g4 | f+4. d2 |
          o5 g4 a8 g4 d+4 | a+4 a8 g4 a+4 | a8. g16 f+8 g8 f+8 d+8 f+8 | d2^8 r8 a8 |`;
  const T2 = `o6 d4. c8 o5 a+8 a4 | a8 a+8 o6 c8 d4 o5 a4 | a+4 o6 c8 d+4 d4 | d2^8 r8 o5 a8 |
          o5 a+8. a16 g8 a+4 o6 d4 | c4. o5 a4 f4 | g8 a8 a+8 o6 c8 d8 d+4 | d4. o5 a8 a+8 o6 c8 d8 |`;
  const T2L = `o5 a4. a8 g8 f+4 | f+8 g8 a8 a4 f+4 | g4 a8 a+4 a+4 | a2^8 r4 |
          o5 g8. f16 d8 g4 a+4 | a4. f4 c4 | d+8 f8 g8 a8 a+8 a+4 | f+4. r2 |`;
  const LCH = `o6 d+4. d8 c8 o5 a+4 | o6 c4. o5 a4 o6 c4 | d8 c8 d8 o5 a+4 g4 | g2 r8 a8 a+8 |
          o6 c4 o5 a+8 o6 d+4 g4 | f4. d+8 d8 c4 | d8. d+16 f8 d4 o5 a+4 | o6 d2 r8 o5 a8 o6 c8 |
          o6 d+4. f8 g8 d+4 | f4. c4 f4 | g4 a8 g4 d4 | f8 d+8 d8 o5 a+4 o6 d4 |
          o6 d+8. d16 c8 g4 d+4 | d+8 d8 d+8 c4 o5 a+4 | a4. a+8 o6 c8 d4 | f+4. d8 c8 o5 a+8 a8 |`;
  const HCH = `o5 a+4. o6 d8 d+8 o5 a+4 | o6 c4. o5 a4 o6 c4 | d4 d8 d4 o5 a+4 | o6 d8 c8 o5 a+8 f4 a+4 |
          o6 c8. o5 a+16 g8 d+4 g4 | a+8 o6 c8 o5 a+8 g4 g4 | f+4. g8 a8 a4 | a4. r2 |`;
  const LOW = `o4 g4. a+2 | a4. f2 | a+4. g2 | d4. g4 a+4 | a+4. g2 | a4. o5 c2 | d4. o4 a+2 | a4. f+2 |
          o4 g4. a+2 | a4. o5 c2 | d4. o4 a+2 | o5 d4. f2 | d+4. c2 | o4 a+4. g2 | f+4. a2 | a4. f+2 |`;
  const REST = 'r2. r8 |';
  const cut = (x, a, n) => `${x.split('|').slice(a, a + n).join('|')}|`;
  const down = (x) => x.replace(/o(\d)/g, (_, n) => `o${n - 1}`);
  const V = 'D D Eb Eb Cm Cm D D Gm Gm F F Eb Eb E E';
  // 全音上のサビ。最後の 1 小節だけ E♭ にして、頭の D へ半音で落とす
  const C2 = `${shift(CH.split(' ').slice(0, 15).join(' '), 2)} Eb`;
  const last = (x, end) => `k2 ${cut(x, 0, 15)} k0 ${end}`;
  const PAT = [0, 1, 2, 3, 2, 1, 2, 3, 4, 3, 2, 3, 1, 2];
  const GAL = 'X8 x16 x16 x8 X8 x16 x16 X8 x16 x16';
  const OPEN = 'X4. X4 X8 x8';
  const CREEP = 'X4. r8 x8 x8 x16 x16';
  const HALF = { rh: ['4.', '2'] };
  const KG = 'v11 k8 k16 k16 k8 k8 k16 k16 k8 k16 k16 |';
  const KR = `v11 ${rep('k16 k16', 7)} |`;
  const KM = 'v12 k4. k4 k8 k16 k16 |';
  const S24 = 'r4. v12 s4 s4 |';
  const SG = 'r4. v12 s8 v7 s16 s16 v12 s8. v7 s16 |';
  const SF = 'r4. v12 s16 s16 t16 t16 m16 m16 f16 f16 |';
  const SFF = 'v10 s8 s16 s16 v11 s8 v12 t16 t16 t16 t16 m16 m16 f16 f16 |';
  // 枠太鼓：ドゥム・テケ・テケ
  const TB = 'v11 f4. m8 m16 m16 f8 m8 |';
  const TS = 'v12 j4. v10 f8 m8 f8 m8 |';
  const H7 = 'v8 h8 h8 h8 o8 h8 o8 h8 |';
  const HC = 'v11 c4 v8 h8 o8 h8 o8 h8 |';
  const HO = 'v8 o4. o4 o4 |';
  const HOC = 'v12 c4. v8 o4 o4 |';
  SONGS.ladon = {
    bpm: 160,
    meter: 3.5,
    melody: ['au', 'fd', 'ld', 'br', 'fl'],
    chords: `${PRE} ${A} ${CH}`,
    reverb: { size: 0.72, damp: 0.4 },
    gain: 0.7,
    ch: [
      { id: 'au', type: 'inst', pan: 0.2, rev: 0.28, poly: 2, gain: 1, mml: `
        @suona q8 ${REST} ${REST} v12 r4. o5 a+8 a8 g4 | f+4. r8 a8 a+8 o6 c8 | L
        v13 ${T1}
        v11 ${T2L}
        ${rep(REST, 8)}
        v11 ${HCH}` },
      { id: 'fd', type: 'inst', pan: 0.12, rev: 0.26, poly: 2, gain: 1.15, mml: `
        @violin q8 [${REST}]4 L
        ${rep(REST, 7)} r2. o5 a8 | v14 ${T2}
        v14 ${LCH}` },
      { id: 'fl', type: 'inst', pan: -0.28, rev: 0.34, poly: 2, gain: 1, mml: `
        @dizi q8 [${REST}]4 L
        ${rep(REST, 3)} r4. v11 o6 f+16 g16 a16 a+16 a8 f+8 | ${rep(REST, 3)} r4. v11 o6 d16 d+16 f+16 g16 a8 a+8 |
        ${rep(REST, 3)} r4. v11 o6 f+16 g16 a16 a+16 a8 f+8 | ${rep(REST, 4)}
        ${rep(REST, 3)} r4. v11 o6 g16 a16 a+16 o7 d16 o6 a+8 g8 | ${rep(REST, 3)} r4. v11 o6 f+16 g16 a16 a+16 a8 f+8 | ${rep(REST, 8)}` },
      { id: 'bz', type: 'inst', pan: -0.4, rev: 0.2, poly: 4, gain: 1.05, mml: `
        @harp q8 v13 ${arp(PRE, { lo: 50, pat: PAT })} L
        @pipa q7 v12 ${arp(A, { lo: 57, pat: PAT })}
        v11 ${arp(CH, { lo: 58, pat: PAT })}` },
      { id: 'ld', type: 'inst', pan: -0.06, rev: 0.2, poly: 2, gain: 2, drive: 5, mml: `
        @glead q8 [${REST}]4 L
        ${rep(REST, 3)} r4. v12 o4 a4 f+4 | ${rep(REST, 3)} r2 v13 o4 f+8 g8 a8 | v13 ${down(T2)}
        v14 ${down(LCH)}` },
      { id: 'cho', type: 'inst', pan: 0, rev: 0.5, poly: 8, gain: 0.5, mml: `
        @cho q8 v13 ${blocks(PRE, { lo: 43, ...HALF })} L
        v11 ${blocks('D D Eb D Cm Eb D D', { lo: 45, ...HALF })}
        v13 @cha q7 ${blocks('D D Eb D Gm F Eb D', { lo: 54, rh: ['4.', '4', '4'] })}
        q8 v14 ${blocks(CH, { lo: 58, ...HALF })}` },
      { id: 'br', type: 'inst', pan: -0.2, rev: 0.32, poly: 3, gain: 1.1, mml: `
        @horn q8 v14 o3 d4. a2 | d4. o4 d2 | o3 d+4. a+2 | a4. f+2 | L
        @brs q7 ${rep(REST, 3)} r4. v12 o4 {d f+}8 {d f+}16 {d f+}16 {d f+}4 | ${rep(REST, 3)} r4. o4 {d f+}4 {d f+}4 |
        ${rep(REST, 3)} r4. o4 {d f+}8 {d f+}16 {d f+}16 {d f+}4 | ${rep(REST, 3)} o3 {a o4 d}4. {a o4 d}4 {a o4 d}4 |
        @horn q8 v13 ${LOW}` },
      { id: 'g1', type: 'inst', pan: -0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 7, mml: `
        v13 ${chug('D D', 'X4. r4 r8 x16 x16')} ${chug('Eb D', GAL)} L
        ${chug(A, GAL)}
        ${chug(CH, OPEN)}` },
      { id: 'g2', type: 'inst', pan: 0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 6, mml: `
        v13 D7 ${chug('D D', 'X4. r4 r8 x16 x16')} ${chug('Eb D', GAL)} L
        ${chug(A, GAL)}
        ${chug(CH, OPEN)}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.8, mml: `
        @ebass q6 v13 ${bass('D D', 'R4. r4 R8 R8', { lo: 26, hi: 38 })} ${bass('Eb D', 'R8 R16 R16 F8 R8 R16 R16 F8 O8', { lo: 26, hi: 38 })} L
        ${bass(A, 'R8 R16 R16 F8 R8 R16 R16 F8 O8', { lo: 26, hi: 38 })}
        ${bass(CH, 'R8 R8 R8 O8 R8 F8 O8', { lo: 26, hi: 38 })}` },
      { id: 'kk', type: 'perc', pan: 0, rev: 0.05, gain: 1.1, mml: `
        v13 k4. r2 | k4. r4 k8 k16 k16 | ${KG} ${KR} L
        ${rep(KG, 7)} ${KR} ${rep(KG, 7)} ${KR}
        ${rep(KM, 3)} ${KR} ${rep(KM, 3)} ${KR} ${rep(KR, 3)} ${KG} ${rep(KR, 4)}` },
      { id: 'sn', type: 'perc', pan: 0, rev: 0.16, gain: 1.7, mml: `
        ${REST} ${REST} ${S24} ${SFF} L
        ${rep(SG, 7)} ${SF} ${rep(SG, 7)} ${SFF}
        ${rep(S24, 7)} ${SF} ${rep(S24, 7)} ${SFF}` },
      { id: 'tb', type: 'perc', pan: -0.18, rev: 0.24, gain: 1.35, mml: `
        v13 j4. v11 f8 m8 f8 m8 | v13 j4. v11 f8 m8 f8 m8 | ${TB} ${TB} L
        ${rep(TB, 16)}
        ${rep(TS, 16)}` },
      { id: 'hh', type: 'perc', pan: 0.12, rev: 0.12, gain: 2, mml: `
        v12 c4. r2 | v8 h4. h4 h4 | ${HOC} v10 c4. c2 | L
        ${HC} ${rep(H7, 7)} ${HC} ${rep(H7, 7)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}` },
    ],
  };
  more('ladon', {
    chords: `${V} ${C2}`,
    ch: {
      bz: `
        @harp q8 v15 {o4 d o5 d}8 {o4 d+ o5 d+}8 {o4 f+ o5 f+}8 {o4 a o5 a}4 {o4 g o5 g}4 | {o4 f+ o5 f+}4. {o4 d o5 d}4 r4 |
        v13 ${arp(V.split(' ').slice(2).join(' '), { lo: 50, pat: PAT })}
        @pipa q7 v11 ${arp(C2, { lo: 60, pat: PAT })}`,
      br: `
        ${rep(REST, 2)}
        @horn q8 v15 o3 d+8 f8 g8 a+4 g4 | d+4. g2 |
        v13 o3 c4. o2 g2 | o3 c4. o3 g2 | o3 d4. a2 | d4. o2 a2 | g4. o3 d2 | g4. d2 | o3 f4. c2 | f4. a2 |
        @brs q7 v13 o3 {a+ o4 d+}8 {a+ o4 d+}8 {a+ o4 d+}8 {a+ o4 d+}4 {a+ o4 d+}4 | {a+ o4 d+}4. {a+ o4 d+}4 {a+ o4 d+}4 | o3 {b o4 e}8 {b o4 e}8 {b o4 e}8 {b o4 e}4 {b o4 e}4 | {b o4 e}4. {b o4 e}4 {b o4 e}4 |
        @horn q8 v14 ${last(LOW, 'o4 g4. d+2 |')}`,
      au: `
        ${rep(REST, 4)}
        v13 o5 c8 d8 d+8 g4 d+4 | d4. c2 |
        v11 r4. o5 f+4 d4 | r4. a4 f+4 | r4. o5 d4 g4 | r4. a+4 g4 | r4. o5 f4 a4 | r4. o5 c4 f4 |
        v13 o5 d+8 f8 g8 a+4 g4 | a+4. g8 a+8 o6 d+4 | o5 e8 g+8 b8 o6 e4 d4 | o5 b8 o6 c8 d8 e8 d8 c8 o5 b8 |
        ${rep(REST, 8)}
        v12 k2 ${cut(HCH, 0, 7)} k0 o5 a+4. a+8 g8 r4 |`,
      fl: `
        ${rep(REST, 6)}
        q5 v13 o6 d8 d+8 f+8 a4 g4 | f+4. d2 |
        v11 r8 o6 d8 d8 r8 g8 r8 d8 | r8 d8 d8 r8 a+8 g8 d8 | r8 o6 c8 c8 r8 f8 r8 c8 | r8 c8 c8 r8 a8 f8 c8 |
        v12 o6 d+8 f8 g8 a+4 g4 | a+4. g8 a+8 g4 | o6 e8 e8 g+8 b4 g+4 | q8 r4. o6 g+16 a16 b16 o7 c16 d8 e8 |
        k2 ${rep(REST, 3)} r4. v12 o6 g16 a16 a+16 o7 d16 o6 a+8 g8 | ${rep(REST, 3)} r4. v12 o6 f+16 g16 a16 a+16 a8 f+8 | ${rep(REST, 8)} k0`,
      fd: `
        ${rep(REST, 8)}
        @violin q8 v14 o5 g8 a8 a+8 o6 d4 c4 | o5 a+4. g2 |
        @strst q6 v12 ${'o5 f16 f16 a16 a16 o6 c16 c16 c16 c16 o5 a16 a16 a16 a16 f16 f16 |'} ${'o5 a16 a16 o6 c16 c16 f16 f16 f16 f16 c16 c16 c16 c16 o5 a16 a16 |'}
        @violin q8 v14 o5 d+8 f8 g8 a+4 g4 | a+4. g8 a+8 o6 d+4 | o5 e8 g+8 b8 o6 e4 d4 | o5 b8 o6 c8 d8 e8 f8 g+8 e8 |
        v15 ${last(LCH, 'o6 d+4. c8 o5 a+8 g8 d+8 |')}`,
      ld: `
        ${rep(REST, 10)}
        v14 o4 f8 g8 a8 o5 c4 o4 a+4 | a4. f2 | o4 d+8 f8 g8 a+4 g4 | a+4. g8 a+8 o5 d+4 | o4 e8 g+8 b8 o5 e4 d4 | o4 b8 o5 c8 d8 e8 f8 g+8 e8 |
        v14 ${last(down(LCH), 'o5 d+4. c8 o4 a+8 g8 d+8 |')}`,
      cho: `
        ${rep(REST, 8)}
        @cho q8 v11 ${blocks('Gm Gm F F', { lo: 46, ...HALF })}
        @cha q7 v14 ${blocks('Eb Eb E E', { lo: 56, rh: ['4.', '4', '4'] })}
        q8 v15 ${blocks(C2, { lo: 60, ...HALF })}`,
      g1: `
        ${chug('D D Eb Eb Cm Cm D D', CREEP)}
        ${chug('Gm Gm F F Eb Eb E E', GAL)}
        ${chug(C2, OPEN)}`,
      g2: `
        ${chug('D D Eb Eb Cm Cm D D', CREEP)}
        ${chug('Gm Gm F F Eb Eb E E', GAL)}
        ${chug(C2, OPEN)}`,
      bs: `
        ${bass('D D Eb Eb Cm Cm D D', 'R4. r8 R8 F8 O8', { lo: 26, hi: 38 })}
        ${bass('Gm Gm F F Eb Eb E E', 'R8 R16 R16 F8 R8 R16 R16 F8 O8', { lo: 26, hi: 38 })}
        ${bass(C2, 'R8 R8 R8 O8 R8 F8 O8', { lo: 26, hi: 38 })}`,
      kk: `
        ${rep('v12 k4. r4 k8 k16 k16 |', 7)} ${KR}
        ${rep(KG, 6)} ${KR} ${KR}
        ${rep(KR, 14)} ${KG} v12 k8 k8 k8 k4 k4 |`,
      sn: `
        ${rep('r4. r4 v13 s4 |', 7)} ${SF}
        ${rep(SG, 6)} ${SF} ${SFF}
        ${rep(S24, 7)} ${SF} ${rep(S24, 7)} v12 s8 s8 s8 t16 t16 m16 m16 f4 |`,
      tb: `
        ${rep('v11 j4 v9 f16 f16 m8 m8 f8 m8 |', 8)}
        ${rep(TB, 8)}
        ${rep(TS, 16)}`,
      hh: `
        ${rep(`${HOC} v7 h4. h4 h4 |`, 4)}
        ${HC} ${rep(H7, 3)} ${HC} ${rep(H7, 3)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v12 c4. c4 c4 |`,
    },
  });
});

// 八岐の大蛇（ヤマタノオロチ）：石見神楽の速い囃子「八調子」（篠笛・締めた太鼓・手打鉦）に、三味線とギターの刻み。ロ短調。
// 曲のしかけは、討ち取るまでの筋：後半の始めは、八つの首が 1 小節に 1 音ずつ増えて持ち上がる（1 音 → 8 音。楽器も 1 つずつ加わる） →
// 酔って千鳥足（付点で 3 つずつずれていく節） → ぴたりと止まって、刃の音がひとつ → 全音上のサビ
song('orochi', () => {
  const PRE = 'Bm Bm G F#';
  const A = 'Bm Bm G A Bm D Em F# Bm G Em F# Bm G Em,F# F#';
  const CH = 'G A Bm Bm G A D D Em F#m G A G A Bm F#';
  const T1 = `o6 b4. a8 b8 o7 d8 o6 b8 a8 | f+4 a8 b8 f+2 | g8 a8 b8 o7 d8 o6 b4 a8 g8 | a2^8 r8 f+8 a8 |
          b4. a8 b8 o7 c+8 d8 c+8 | o6 a4 f+8 e8 d4 f+4 | g8 f+8 e8 g8 e8 d8 o5 b8 o6 d8 | c+2^8 r8 r4 |`;
  const T2 = `o6 d4. c+8 o5 b4 o6 f+4 | d8 e8 d8 c+8 o5 b2 | g8. a16 b8 o6 e8 d4 o5 b4 | a+4 f+8 a+8 o6 c+2 |
          o6 d8 d8 e8 f+8 b4 f+4 | g4. f+8 e8 d8 o5 b4 | o6 e8 f+8 g8 b8 a+4 f+4 | f+2 r8 o5 a+8 b8 o6 c+8 |`;
  const LCH = `o5 b8 g8 b8 o6 d4^8 c+8 o5 b8 | o6 c+4. o5 a8 e4 r8 a8 | b8. o6 c+16 d8 o5 b8 o6 f+4 e8 d8 | d2. r8 d8 |
          o6 d4 c+8 d8 g4 o5 b4 | o6 c+8 c+8 d8 e8 a4 e4 | f+4. d8 o5 a4 o6 e8 f+8 | f+2^8 f+8 g8 a8 |
          o6 b4 g8 e8^4 f+8 g8 | a4 f+8 c+8^4 e8 f+8 | g8. a16 b8 g8 d4 g4 | a2 r8 a8 g8 a8 |
          o6 b4. a8 g4 d8 g8 | o7 c+4. o6 b8 a4 e8 a8 | o7 d8 c+8 o6 b8 f+8^4 b8 a8 | a+2 r8 o5 a+8 b8 o6 c+8 |`;
  const HCH = `o5 g8 d8 g8 b4^8 a8 g8 | a4. e8 c+4 r8 e8 | f+8. a16 b8 f+8 o6 d4 c+8 o5 b8 | b2. r8 b8 |
          o5 b4 a8 b8 o6 d4 o5 g4 | a8 a8 b8 o6 c+8 e4 c+4 | d4. o5 a8 f+4 a8 o6 d8 | d2^8 d8 e8 f+8 |
          o6 g4 e8 o5 b8^4 o6 d8 e8 | f+4 c+8 o5 a8^4 o6 c+8 c+8 | d8. f+16 g8 d8 o5 b4 o6 d4 | e2 r8 e8 e8 e8 |
          o6 g4. f+8 d4 o5 b8 o6 d8 | a4. g8 e4 c+8 e8 | b8 a8 f+8 d8^4 f+8 f+8 | f+2 r2 |`;
  const LOW = `o4 d2 g4 b4 | a2 e4 a4 | b2 f+4 b4 | o5 d2 o4 b2 | b2 g4 d4 | a2 o5 c+4 o4 a4 | a2 f+4 a4 | o5 d2. r4 |
          o5 e2 o4 b4 g4 | f+2 a4 o5 c+4 | o4 b2 g4 b4 | o5 c+2 o4 a2 | g2 b4 g4 | a2 e4 a4 | b2 o5 d4 o4 b4 | a+2 f+2 |`;
  const cut = (x, a, n) => `${x.split('|').slice(a, a + n).join('|')}|`;
  const down = (x) => x.replace(/o(\d)/g, (_, n) => `o${n - 1}`);
  // 八つの首：n 小節目は、下から n 音。from は加わる小節（それまでは休み）、oct は始めの高さ、f は 1 音の書き方
  const NECK = [['b', 0], ['c+', 1], ['d', 1], ['e', 1], ['f+', 1], ['g', 1], ['a+', 1], ['b', 1]];
  const climb = (from, oct, f = (n) => `${n}8`) => Array.from({ length: 8 }, (_, i) => (i < from ? 'r1 |' : `${NECK.slice(0, i + 1).map(([n, k]) => `o${oct + k} ${f(n, k)}`).join(' ')} ${'r8 '.repeat(7 - i)}|`)).join(' ');
  const V = 'Bm Bm Bm Em Bm G F# Bm', W = 'G G D D Em Em F# F#';
  const C2 = `${shift(CH.split(' ').slice(0, 15).join(' '), 2)} F#`;
  const last = (x, end) => `k2 ${cut(x, 0, 15)} k0 ${end}`;
  // 千鳥足：付点 8 分が 4 つと 4 分。3 つずつずれていく
  const REEL = `o5 b8. b8. o6 d8. o5 b8. g4 | a8. b8. g8. e8. d4 | f+8. a8. b8. a8. o6 d4 | e8. d8. o5 b8. a8. f+4 |
          o5 g8. b8. o6 e8. d8. o5 b4 | o6 g8. f+8. e8. d8. o5 b4 | o6 c+8. c+8. d8. c+8. o5 a+4 |`;
  const DEN = [0, 0, 2, 0, 3, 0, 2, 0, 1, 0, 2, 0, 3, 2, 1, 0];
  const GAL = 'X8 x16 x16 x8 x16 x16 X8 x16 x16 x8 X8';
  const OPEN = 'X4. x8 X4 x16 x16 X8';
  const STAG = 'X8. X8. X8. X8. X4';
  const KG = 'v11 k8 k16 k16 k8 k16 k16 k8 k16 k16 k8 k8 |';
  const KR = `v11 ${rep('k16 k16 k16 k16', 4)} |`;
  const KM = 'v12 k4 r8 k16 k16 k4 r8 k8 |';
  const S24 = 'r4 v12 s4 r4 s4 |';
  const SG = 'r4 v12 s8. v7 s16 r4 v12 s8 v8 s16 s16 |';
  const SF = 'r4 v12 s4 v10 s16 s16 s16 s16 v12 t16 m16 f16 f16 |';
  const SFF = 'v10 s8 s16 s16 v11 s8 s16 s16 v12 t16 t16 t16 t16 m8 f8 |';
  // 神楽の太鼓（ドンドコドン、ドンドコカッ）と、手打鉦（チャンチキ）
  const TB = 'v13 j8 v10 f16 f16 m8 f8 v13 j8 v10 f16 f16 m8 v12 n8 |';
  const TC = 'v13 j4 v10 f8 m8 v13 j8 v10 f8 m16 m16 v12 n8 |';
  const KA = 'v13 u8 v9 u16 u16 v13 u8 v9 u8 v13 u8 v9 u16 u16 v13 u8 v9 u8 |';
  const KB = 'v13 u4 v9 u8 u8 v13 u4 v9 u8 u8 |';
  const H8 = 'v8 h8 h8 o8 h8 h8 h8 o8 h8 |';
  const HC = 'v11 c4 v8 o8 h8 h8 h8 o8 h8 |';
  const HO = 'v8 o4 o4 o4 o4 |';
  const HOC = 'v12 c4 v8 o4 o4 o4 |';
  SONGS.orochi = {
    bpm: 184,
    melody: ['sh', 'vn', 'ld', 'br'],
    chords: `${PRE} ${A} ${CH}`,
    reverb: { size: 0.72, damp: 0.38 },
    gain: 0.62,
    ch: [
      { id: 'sh', type: 'inst', pan: -0.14, rev: 0.32, poly: 2, gain: 1.4, mml: `
        @shino q8 r1 | r4 v12 o6 b4^8 a8 b16 o7 c+16 d8 | d2 o6 b4 g4 | f+2^8 r8 f+8 a+8 | L
        v14 ${T1}
        ${rep('r1 |', 3)} r4 v11 o6 f+16 g16 a+16 b16 o7 c+4 r4 | ${rep('r1 |', 3)} r2 v11 o6 f+16 g16 a+16 b16 o7 c+8 r8 |
        ${rep('r1 |', 3)} r8 v11 o6 f+8 b8 o7 c+16 d16 c+8 o6 b8 r4 | ${rep('r1 |', 3)} r2 v11 o6 a16 b16 o7 c+16 d16 r4 |
        ${rep('r1 |', 3)} r2 v11 o6 e16 f+16 g16 a16 r4 | ${rep('r1 |', 4)}` },
      { id: 'vn', type: 'inst', pan: 0.16, rev: 0.28, poly: 2, gain: 1.45, mml: `
        @violin q8 [r1 |]4 L
        ${rep('r1 |', 7)} r2 r8 v13 o5 f+8 b8 o6 c+8 | v14 ${T2}
        v14 ${LCH}` },
      { id: 'v2', type: 'inst', pan: 0.42, rev: 0.3, poly: 2, gain: 0.8, mml: `
        @violin q8 [r1 |]4 L
        [r1 |]16
        v12 ${HCH}` },
      { id: 'sm', type: 'inst', pan: -0.4, rev: 0.16, poly: 3, gain: 1.15, mml: `
        @shami q8 v13 r1 | r2 o4 b8 b16 b16 o5 d8 o4 b8 | ${arp('G F#', { lo: 55, pat: DEN })} L
        v12 ${arp(A, { lo: 58, pat: DEN })}
        v11 ${arp(CH, { lo: 58, pat: DEN })}` },
      { id: 'ld', type: 'inst', pan: -0.05, rev: 0.2, poly: 2, gain: 2.3, drive: 5, mml: `
        @glead q8 [r1 |]4 L
        ${rep('r1 |', 3)} r2 v12 o4 a8 e8 a8 b8 | ${rep('r1 |', 3)} r2 r8 v13 o4 f+8 b8 o5 c+8 | v13 ${down(T2)}
        v14 ${down(LCH)}` },
      { id: 'cho', type: 'inst', pan: 0, rev: 0.5, poly: 8, gain: 0.5, mml: `
        @cho q8 v13 ${blocks(PRE, { lo: 43 })} L
        q7 v13 ${blocks('Bm Bm G A Bm D Em F#', { lo: 47, rh: ['4', '8', '8', '2'] })}
        q8 v10 ${blocks('Bm G Em F# Bm G Em,F# F#', { lo: 50 })}
        v14 @cha ${blocks(CH, { lo: 58 })}` },
      { id: 'br', type: 'inst', pan: -0.22, rev: 0.32, poly: 3, gain: 1.1, mml: `
        @horn q8 v13 [r1 |]2 v14 o3 {b o4 d}2 {b o4 g}2 | {a+ o4 c+}2 {a+ o4 f+}2 | L
        @brs q7 ${rep('r1 |', 3)} r2 v12 o4 {c+ e}8 {c+ e}16 {c+ e}16 {e a}4 | ${rep('r1 |', 3)} r2 o3 {a+ o4 c+}8 {a+ o4 c+}16 {a+ o4 c+}16 {o4 c+ f+}4 |
        ${rep('r1 |', 7)} q8 v13 o4 {c+ f+}2 r2 |
        @horn v13 ${LOW}` },
      { id: 'g1', type: 'inst', pan: -0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 7, mml: `
        v13 r1 | r2 ${'@gpm q6 {o2b o3f+}8 {o2b o3f+}16 {o2b o3f+}16 {o2b o3f+}4 |'} ${chug('G F#', GAL, { lo: 35 })} L
        ${chug(A, GAL, { lo: 35 })}
        ${chug(CH, OPEN, { lo: 35 })}` },
      { id: 'g2', type: 'inst', pan: 0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 6, mml: `
        v13 D7 r1 | r2 ${'@gpm q6 {o2b o3f+}8 {o2b o3f+}16 {o2b o3f+}16 {o2b o3f+}4 |'} ${chug('G F#', GAL, { lo: 35 })} L
        ${chug(A, GAL, { lo: 35 })}
        ${chug(CH, OPEN, { lo: 35 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.8, mml: `
        @ebass q6 v13 r1 | r2 o1 b8 b16 b16 b4 | ${bass('G F#', 'R8 R16 R16 F8 R8 R8 R16 R16 F8 O8', { lo: 23, hi: 36 })} L
        ${bass(A, 'R8 R16 R16 F8 R8 R8 R16 R16 F8 O8', { lo: 23, hi: 36 })}
        ${bass(CH, 'R8 R8 R8 O8 R8 R8 F8 O8', { lo: 23, hi: 36 })}` },
      { id: 'kk', type: 'perc', pan: 0, rev: 0.05, gain: 1.1, mml: `
        r1 | r2 v13 k8 k16 k16 k4 | ${KG} ${KR} L
        ${rep(KG, 7)} ${KR} ${rep(KG, 7)} ${KR}
        ${rep(KM, 3)} ${KR} ${rep(KM, 3)} ${KR} ${rep(KR, 3)} ${KG} ${rep(KR, 4)}` },
      { id: 'sn', type: 'perc', pan: 0, rev: 0.16, gain: 1.7, mml: `
        r1 | r1 | ${S24} ${SFF} L
        ${rep(SG, 7)} ${SF} ${rep(SG, 7)} ${SFF}
        ${rep(S24, 7)} ${SF} ${rep(S24, 7)} ${SFF}` },
      { id: 'tb', type: 'perc', pan: -0.12, rev: 0.26, gain: 1.6, mml: `
        v14 j4 j4 v12 f8 f8 m8 m8 | v14 j8 v11 f16 f16 v13 j8 v11 f16 f16 v14 j8 j8 v12 t16 t16 m16 f16 | ${TB} ${TB} L
        ${rep(TB, 16)}
        ${rep(TC, 16)}` },
      { id: 'ka', type: 'perc', pan: 0.34, rev: 0.22, gain: 3.6, mml: `
        r1 | v12 u8 u8 u8 u8 u16 u16 u16 u16 u8 u8 | ${KA} ${KA} L
        ${rep(KA, 16)}
        ${rep(KB, 16)}` },
      { id: 'hh', type: 'perc', pan: 0.12, rev: 0.12, gain: 2, mml: `
        r1 | r2 v12 c2 | ${HOC} v10 c2 c2 | L
        ${HC} ${rep(H8, 7)} ${HC} ${rep(H8, 7)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}` },
    ],
  };
  const HIT = (ch, vol) => climb(0, 0, () => ch).replace(/o\d /g, '').split('|').slice(0, 8).map((x) => `${vol} ${x}|`).join(' ');
  more('orochi', {
    chords: `${V} ${W} ${C2}`,
    ch: {
      sm: `
        @shami q8 v15 ${climb(0, 4, (n, k) => `{${n} o${3 + k} ${n}}8`)}
        v11 ${arp('G G D D Em Em F#', { lo: 55, pat: [0, 'r', 'r', 2, 'r', 'r', 3, 'r', 'r', 1, 'r', 'r', 2, 0, 1, 2] })} v14 o4 {f+ o5 c+}4 r2. |
        v11 ${arp(C2, { lo: 60, pat: DEN })}`,
      br: `
        @horn q7 v14 ${climb(3, 3)}
        q8 v11 ${blocks('G G D D Em Em F#', { lo: 50, n: 2 })} v13 o3 {a+ o4 f+}4 r2. |
        v14 ${last(LOW, 'o4 a+2 f+2 |')}`,
      vn: `
        @strst q6 v13 ${climb(4, 5)}
        @violin q8 ${rep('r1 |', 7)} r2 r8 v14 o5 a+8 b8 o6 c+8 |
        v15 ${last(LCH, 'o6 a+4. f+8 c+4 r4 |')}`,
      v2: `
        @strst q6 v12 ${climb(5, 5)}
        @violin q8 v10 ${rep('r1 |', 8)}
        v13 ${last(HCH, 'o6 f+4. c+8 o5 a+4 r4 |')}`,
      sh: `
        @shino q7 v12 ${climb(6, 6)}
        @xiao q8 v15 ${REEL} o5 f+4 r2. |
        @shino v12 k2 ${rep('r1 |', 3)} r8 o6 f+8 b8 o7 c+16 d16 c+8 o6 b8 r4 | ${rep('r1 |', 3)} r2 o6 a16 b16 o7 c+16 d16 r4 | ${rep('r1 |', 7)} k0 r2 v13 o6 f+8 a+8 b8 o7 c+8 |`,
      ld: `
        ${rep('r1 |', 7)} v13 ${climb(7, 4).split('|')[7]}|
        v11 ${rep('r1 |', 5)} v12 o5 g8. f+8. e8. d8. o4 b4 | o5 c+8. c+8. d8. c+8. o4 a+4 | f+4 r2 v14 a+8 b8 |
        v14 ${last(down(LCH), 'o5 a+4. f+8 c+4 r4 |')}`,
      cho: `
        @cha q6 ${rep('r1 |', 6)} v13 ${climb(6, 4, (n) => `${n}8`).split('|').slice(6, 8).join('|')}|
        @cho q8 v12 ${blocks('G G D D Em Em F#', { lo: 46 })} v14 {o3 f+ o4 c+ f+}4 r2. |
        @cha q8 v15 ${blocks(C2, { lo: 60 })}`,
      g1: `
        @gpm q6 v14 ${climb(1, 2, (n, k) => `{${n} o${3 + k} ${n}}8`)}
        ${chug('G G D D Em Em F#', STAG, { lo: 35 })} @gtr q8 {o2 f+ o3 c+ f+}4 r2. |
        ${chug(C2, OPEN, { lo: 35 })}`,
      g2: `
        @gpm q6 v14 ${climb(1, 2, (n, k) => `{${n} o${3 + k} ${n}}8`)}
        ${chug('G G D D Em Em F#', STAG, { lo: 35 })} @gtr q8 {o2 f+ o3 c+ f+}4 r2. |
        ${chug(C2, OPEN, { lo: 35 })}`,
      bs: `
        @ebass q6 v14 ${climb(0, 1)}
        ${bass('G G D D Em Em F#', 'R8. R8. O8. F8. R4', { lo: 23, hi: 36 })} o1 f+4 r2. |
        ${bass(C2, 'R8 R8 R8 O8 R8 R8 F8 O8', { lo: 23, hi: 36 })}`,
      kk: `
        ${HIT('k8', 'v13')}
        ${rep('v12 k8. r8. k8. r8. k4 |', 6)} ${KR} v14 k4 r2. |
        ${rep(KR, 15)} v13 k4 k4 k8 k8 k16 k16 k16 k16 |`,
      sn: `
        ${rep('r1 |', 6)} r1 | v12 s8 s8 s8 s8 s8 s8 s8 s16 s16 |
        ${rep('r8. v12 s8. r8. s8. v8 s8 s8 |', 6)} v7 s16 s16 s16 s16 v9 s16 s16 s16 s16 v11 s16 s16 s16 s16 v13 s16 s16 s16 s16 | v14 s4 r2. |
        ${rep(S24, 7)} ${SF} ${rep(S24, 7)} ${SFF}`,
      tb: `
        ${HIT('j8', 'v14')}
        ${rep('v13 j8. v10 f8. v12 j8. v10 m8. v12 n8 v9 m8 |', 7)} v14 j4 r2. |
        ${rep(TC, 16)}`,
      ka: `
        ${rep('v10 u8 v7 u16 u16 v10 u8 v7 u8 v10 u8 v7 u16 u16 v10 u8 v7 u8 |', 8)}
        ${rep('v12 u8. v8 u8. v12 u8. v8 u8. v12 u4 |', 7)} r4 v11 e2. |
        ${rep(KB, 16)}`,
      hh: `
        ${rep('v7 h8 h8 h8 h8 h8 h8 h8 h8 |', 7)} v11 c4 v7 h8 h8 h8 h8 o8 o8 |
        ${HOC} ${rep('v7 o4 h4 o4 h4 |', 5)} v8 o4 o4 o4 o4 | v12 c4 r2. |
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 2)} v12 c4 c4 c2 |`,
    },
  });
});

// ニーズヘッグ：二幕の曲。同じ旋律を、一幕は暗い短調で、二幕は長調に開いて鳴らす（旋律は 5 音が跳ね上がって沈む。『巫女の予言』の最後の一行「Nú mun hon sök-kvask」の抑揚）。
// 一幕「根の底」：ニ短調。木をかじる歯の拍（重い 1 打と、細かい 3 つ）を太鼓とギターで刻み、低い男声と角笛が、根の底で唱える
const NID = {
  // サビの旋律・下のハモリ・角笛（16 小節）。長調で書き、一幕では短調に読み替える
  T: `o5 d4. a8 a2 | o6 c+4 o5 b8 a8 e4 a4 | o6 d4. c+8 o5 b4 f+4 | g4. a8 b2 | a4. o6 d8 d4 e8 f+8 | g4 f+8 e8 d4 o5 b4 | o6 e4. d8 o5 b4 g4 | a2^8 a8 b8 o6 c+8 |
      o6 d4. a8 a2 | a4 g8 f+8 e4 c+4 | f+4. e8 d4 o5 b4 | o6 d4. e8 g2 | g4 f+8 e8 b4 g4 | a4. g8 e4 a4 | f+4. e8 d4 o5 a4 | o6 d2^8 r8 o5 a8 b8 |`,
  H: `o4 a4. o5 f+8 f+2 | a4 g8 f+8 c+4 e4 | b4. a8 f+4 d4 | d4. f+8 g2 | f+4. a8 a4 b8 o6 d8 | d4 d8 c+8 o5 b4 g4 | b4. b8 g4 e4 | e2^8 e8 g8 a8 |
      o5 a4. o6 f+8 f+2 | e4 e8 d8 c+4 o5 a4 | o6 d4. c+8 o5 b4 f+4 | b4. o6 c+8 d2 | e4 d8 c+8 g4 e4 | e4. e8 c+4 e4 | d4. c+8 o5 a4 f+4 | a2^8 r8 f+8 g8 |`,
  L: `o4 d2 f+4 a4 | a2 e4 c+4 | b2 f+4 d4 | g2 b4 g4 | a2 f+4 d4 | g2 b4 d4 | e2 g4 b4 | a2 e4 a4 | a2 f+4 d4 | c+2 e4 a4 | b2 f+4 b4 | o5 d2 o4 b4 g4 | g2 b4 o5 e4 | e2 c+4 o4 a4 | a2 f+4 d4 | d2. r4 |`,
  CH: 'D A Bm G D G Em A D A Bm G Em A D D',
};
song('nidhogg', () => {
  const PRE = 'Dm Dm Bb A';
  const A = 'Dm Dm Bb C Dm Dm Gm A Dm C Bb C Gm Dm Gm A';
  const CH = 'Dm C Bb Gm Dm Gm Bb A Dm C Bb Gm Gm A Dm Dm';
  const bars = (x) => x.split('|').slice(0, 16).map((q) => q.trim());
  // 短調に読み替える。和音の変わる小節（7・8・14 小節目）は、書き換えた小節 fix で置き換える
  const dark = (x, fix) => `${bars(x).map((q, i) => fix[i] || q.replace(/f\+/g, 'f').replace(/c\+/g, 'c').replace(/b(?!-)/g, 'b-')).join(' | ')} |`;
  const MT = dark(NID.T, { 1: 'o6 c4 o5 b-8 a8 e4 g4', 6: 'o6 f4. d8 o5 b-4 o6 d4', 7: 'o6 c+2^8 o5 a8 b-8 o6 c+8', 9: 'o6 g4 f8 e8 c4 e4', 12: 'o6 g4 f8 d8 b-4 g4', 13: 'o6 a4. g8 e4 c+4' });
  const MH = dark(NID.H, { 1: 'o5 g4 g8 f8 c4 e4', 6: 'o6 d4. o5 b-8 f4 b-4', 7: 'o5 a2^8 e8 g8 a8', 9: 'o6 e4 d8 c8 o5 g4 o6 c4', 12: 'o6 d4 d8 o5 b-8 o6 g4 d4', 13: 'o6 e4. e8 c+4 o5 a4' });
  const ML = dark(NID.L, { 1: 'o4 g2 e4 c4', 6: 'o4 f2 b-4 o5 d4', 7: 'o4 a2 e4 a4', 9: 'o4 e2 g4 o5 c4', 12: 'o4 g2 b-4 o5 d4', 13: 'o5 e2 c+4 o4 a4' });
  // かじる節：同じ音を細かく 3 つ、じりじり上がっていく
  const T1 = `o5 d8 d16 d16 f8 d8 a4 f8 d8 | d8 d16 d16 f8 a8 g8 f8 e8 d8 | d8 d16 d16 f8 d8 b-4 a8 f8 | e8 e16 e16 g8 e8 o6 c4 o5 g4 |
          o5 a8 a16 a16 f8 a8 o6 d4 o5 a8 f8 | a8 g8 f8 e8 d4 a4 | b-8 b-16 b-16 g8 b-8 o6 d4 o5 b-8 g8 | a4 e8 g8 a2 |`;
  // 角笛と男声：半分の速さで、長く沈んでいく
  const T2 = `o5 a2 f4 d4 | g2 e4 c4 | f4 g8 f8 d2 | e4 f8 g8 c2 | d4 g4 b-4 a8 g8 | a4 f4 d2 | g4 a8 b-8 o6 d4 o5 b-4 | a2^8 a8 b-8 o6 c+8 |`;
  const down = (x) => x.replace(/o(\d)/g, (_, n) => `o${n - 1}`);
  const BITE = 'X4 r8 x16 x16 X8 x16 x16 x8 x8', GAL = 'X8 x16 x16 x8 x16 x16 X8 x16 x16 X8 X8', OPEN = 'X4. x8 X4 x16 x16 X8';
  // 歯の音（木を打つ n・b）と、根をゆする大太鼓
  const GN = 'v13 n8 r8 v9 n16 v11 n16 v13 n8 r8 v10 b16 b16 v13 n8 v9 b16 n16 |';
  const TB = 'v14 j4 r8 v11 f16 f16 v13 j8 v11 f16 f16 m8 f8 |', TC = 'v13 j4 v10 f8 m8 v13 j8 v10 f8 m16 m16 f8 |';
  const S24 = 'r4 v12 s4 r4 s4 |', SH = 'r2 v13 s2 |';
  const SF = 'r4 v12 s4 v10 s16 s16 s16 s16 v12 t16 m16 f16 f16 |', SFF = 'v10 s8 s16 s16 v11 s8 s16 s16 v12 t16 t16 t16 t16 m8 f8 |';
  const KB = 'v13 k4 r8 k16 k16 k8 k16 k16 k8 k8 |', KG = 'v11 k8 k16 k16 k8 k16 k16 k8 k16 k16 k8 k8 |', KR = `v11 ${rep('k16 k16 k16 k16', 4)} |`;
  const HA = 'v8 o4 h4 o4 h4 |', HO = 'v8 o4 o4 o4 o4 |', HOC = 'v12 c4 v8 o4 o4 o4 |';
  const DR = '{o3d o3a}8 {o3d o3a}16 {o3d o3a}16 {o3d o3a}8 {o3d o3a}8 {o3d o3a}8 {o3d o3a}16 {o3d o3a}16 {o3d o3a}4 |';
  SONGS.nidhogg = {
    bpm: 150,
    melody: ['fd', 'ld', 'br'],
    chords: `${PRE} ${A} ${CH}`,
    reverb: { size: 0.86, damp: 0.42 },
    gain: 0.68,
    ch: [
      { id: 'fd', type: 'inst', pan: 0.16, rev: 0.3, poly: 3, gain: 1.25, mml: `
        @violin q8 r1 | r1 | v12 o4 b-4. a8 f4 d4 | e4 g8 a8 b-8 a8 o5 c+8 e8 | L
        v14 ${T1} v11 ${rep('r1 |', 7)} r2 r8 o5 a8 b-8 o6 c+8 |
        v14 ${MT}` },
      { id: 'dr', type: 'inst', pan: -0.36, rev: 0.2, poly: 4, gain: 0.7, mml: `
        @cello q7 v12 ${DR} ${DR} o2 {b- o3 f}1 | {o2a o3e}1 | L
        v11 ${blocks(A, { lo: 45, rh: ['8', '16', '16', '8', '8', '8', '16', '16', '4'] })}
        v10 ${blocks(CH, { lo: 52 })}` },
      { id: 'ld', type: 'inst', pan: 0.05, rev: 0.22, poly: 2, gain: 2.1, drive: 5, mml: `
        @glead q8 [r1 |]4 L
        v12 ${rep('r1 |', 8)} v13 ${T2}
        v14 ${down(MT)}` },
      { id: 'v2', type: 'inst', pan: 0.42, rev: 0.3, poly: 2, gain: 0.8, mml: `
        @violin q8 [r1 |]4 L
        [r1 |]16
        v12 ${MH}` },
      { id: 'cho', type: 'inst', pan: 0, rev: 0.55, poly: 8, gain: 0.55, mml: `
        @cho q8 v14 ${blocks(PRE, { lo: 38 })} L
        q7 v13 ${blocks('Dm Dm Bb C Dm Dm Gm A', { lo: 38, rh: ['4', '4', '2'] })}
        q8 v13 ${blocks('Dm C Bb C Gm Dm Gm A', { lo: 43 })}
        v13 @cha ${blocks(CH, { lo: 57 })}` },
      { id: 'br', type: 'inst', pan: -0.2, rev: 0.36, poly: 3, gain: 1.2, mml: `
        @horn q8 v14 r2 o3 {d a}2 | {d a}4. o4 d8^2 | {o3 b- o4 f}1 | {o3 a o4 e}2 {o4 c+ o4 a}2 | L
        @trb v12 ${rep('r1 |', 3)} r2 o3 {g o4 c}8 {g o4 c}16 {g o4 c}16 {g o4 e}4 | ${rep('r1 |', 3)} r2 o3 {a o4 c+}8 {a o4 c+}16 {a o4 c+}16 {o4 c+ e}4 |
        @horn v13 ${down(T2)}
        v13 ${ML}` },
      { id: 'g1', type: 'inst', pan: -0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 7, mml: `
        v13 r1 | ${chug('Dm Bb A', BITE, { lo: 38 })} L
        ${chug('Dm Dm Bb C Dm Dm Gm A', BITE, { lo: 38 })} ${chug('Dm C Bb C Gm Dm Gm A', GAL, { lo: 38 })}
        ${chug(CH, OPEN, { lo: 38 })}` },
      { id: 'g2', type: 'inst', pan: 0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 6, mml: `
        v13 D7 r1 | ${chug('Dm Bb A', BITE, { lo: 38 })} L
        ${chug('Dm Dm Bb C Dm Dm Gm A', BITE, { lo: 38 })} ${chug('Dm C Bb C Gm Dm Gm A', GAL, { lo: 38 })}
        ${chug(CH, OPEN, { lo: 38 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.85, mml: `
        @ebass q6 v14 r1 | ${bass('Dm Bb A', 'R4 R8 R16 R16 R8 R16 R16 R8 F8', { lo: 26, hi: 38 })} L
        ${bass('Dm Dm Bb C Dm Dm Gm A', 'R4 R8 R16 R16 R8 R16 R16 R8 F8', { lo: 26, hi: 38 })} ${bass('Dm C Bb C Gm Dm Gm A', 'R8 R16 R16 F8 R8 R8 R16 R16 F8 O8', { lo: 26, hi: 38 })}
        ${bass(CH, 'R8 R8 R8 O8 R8 R8 F8 O8', { lo: 26, hi: 38 })}` },
      { id: 'kk', type: 'perc', pan: 0, rev: 0.05, gain: 1.15, mml: `
        r1 | ${KB} ${KB} ${KR} L
        ${rep(KB, 7)} ${KR} ${rep(KG, 7)} ${KR}
        ${rep(KR, 3)} ${KG} ${rep(KR, 3)} ${KG} ${rep(KR, 3)} ${KG} ${rep(KR, 4)}` },
      { id: 'sn', type: 'perc', pan: 0, rev: 0.2, gain: 1.75, mml: `
        r1 | ${SH} ${SH} ${SFF} L
        ${rep(SH, 7)} ${SF} ${rep(S24, 7)} ${SFF}
        ${rep(S24, 7)} ${SF} ${rep(S24, 7)} ${SFF}` },
      { id: 'tb', type: 'perc', pan: -0.12, rev: 0.32, gain: 1.6, mml: `
        v14 d2 j4 j8 j8 | ${rep(TB, 3)} L
        ${rep(TB, 16)}
        ${rep(TC, 16)}` },
      { id: 'gn', type: 'perc', pan: 0.32, rev: 0.26, gain: 1.7, mml: `
        ${rep(GN, 4)} L
        ${rep(GN, 16)}
        [r1 |]16` },
      { id: 'hh', type: 'perc', pan: 0.12, rev: 0.12, gain: 2, mml: `
        r1 | v12 c4 v8 h4 o4 h4 | ${HA} v10 c2 c2 | L
        v12 c4 v8 h4 o4 h4 | ${rep(HA, 7)} v12 c4 v8 h4 o4 h4 | ${rep(HA, 7)}
        ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)} ${HOC} ${rep(HO, 3)}` },
    ],
  };
});

// 二幕「朝の空」：ニ長調。2 小節の夜明けのあと、いきなりサビから始まる（幕間で竜が吠えるときに、ちょうど太鼓が入る）。
// あいだは大鷲の節（バイオリンと笛が駆け上がる）。最後のサビは全音上がる
song('nidhogg2', () => {
  const { T, H, L: LOW, CH } = NID;
  const PRE = 'G A';
  const A = 'Bm G D A Bm G Em A Bm G D A G A Bm A';
  const C2 = `${shift(CH.split(' ').slice(0, 15).join(' '), 2)} A`;
  const cut = (x, a, n) => `${x.split('|').slice(a, a + n).join('|')}|`;
  const last = (x, end) => `k2 ${cut(x, 0, 15)} k0 ${end}`;
  const down = (x) => x.replace(/o(\d)/g, (_, n) => `o${n - 1}`);
  const T3 = `o6 f+4. e8 d8 c+8 d8 f+8 | d4 o5 b8 o6 d8 g4 d4 | f+4. e8 d4 a4 | e2^8 c+8 d8 e8 | f+4. g8 f+8 e8 d8 c+8 | o5 b4 o6 d4 g4. f+8 | e4 g8 f+8 e4 o5 b4 | o6 c+2 e4 a4 |
          o6 b4. a8 f+8 e8 d8 f+8 | g4. f+8 d4 o5 b4 | o6 a4. g8 f+8 e8 d8 f+8 | e4 c+8 e8 a4 e4 | g4 b8 a8 g4 d4 | a4 o7 c+8 o6 b8 a4 e4 | f+4 b8 a8 b2 | a2^8 o5 a8 b8 o6 c+8 |`;
  // 笛：鷲が輪を描く、16 分の分散和音
  const WING = { lo: 74, pat: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 3, 2, 1] };
  const GAL = 'X8 x16 x16 x8 x16 x16 X8 x16 x16 X8 X8', OPEN = 'X4. x8 X4 x16 x16 X8';
  const S24 = 'r4 v12 s4 r4 s4 |', SG = 'r4 v12 s8. v7 s16 r4 v12 s8 v8 s16 s16 |';
  const SF = 'r4 v12 s4 v10 s16 s16 s16 s16 v12 t16 m16 f16 f16 |', SFF = 'v10 s8 s16 s16 v11 s8 s16 s16 v12 t16 t16 t16 t16 m8 f8 |';
  const KG = 'v11 k8 k16 k16 k8 k16 k16 k8 k16 k16 k8 k8 |', KR = `v11 ${rep('k16 k16 k16 k16', 4)} |`;
  const TC = 'v13 j4 v10 f8 m8 v13 j8 v10 f8 m16 m16 f8 |';
  const H8 = 'v8 h8 h8 o8 h8 h8 h8 o8 h8 |', HC = 'v11 c4 v8 o8 h8 h8 h8 o8 h8 |', HO = 'v8 o4 o4 o4 o4 |', HOC = 'v12 c4 v8 o4 o4 o4 |';
  const HO16 = rep(`${HOC} ${rep(HO, 3)}`, 4), SN16 = `${rep(S24, 7)} ${SF} ${rep(S24, 7)} ${SFF}`, KK16 = `${rep(KR, 7)} ${KG} ${rep(KR, 8)}`;
  SONGS.nidhogg2 = {
    bpm: 172,
    melody: ['vn', 'ld', 'br'],
    chords: `${PRE} ${CH} ${A} ${C2}`,
    reverb: { size: 0.8, damp: 0.32 },
    gain: 0.585,
    ch: [
      { id: 'vn', type: 'inst', pan: 0.14, rev: 0.3, poly: 2, gain: 1.45, mml: `
        @violin q8 r1 | r2 r8 v13 o5 a8 b8 o6 c+8 | L
        v14 ${T}
        v14 ${T3}
        v15 ${last(T, 'o6 c+4. o5 a8 e4 a8 b8 |')}` },
      { id: 'v2', type: 'inst', pan: 0.42, rev: 0.32, poly: 2, gain: 0.85, mml: `
        @violin q8 r1 | r1 | L
        v12 ${H}
        @strst q6 v10 ${blocks(A, { lo: 59, rh: ['8', '8', '8', '8', '8', '8', '8', '8'] })}
        @violin q8 v13 ${last(H, 'o5 a4. e8 c+4 e8 g8 |')}` },
      { id: 'fl', type: 'inst', pan: -0.4, rev: 0.34, poly: 3, gain: 1.05, mml: `
        @fl q8 v12 ${arp(PRE, WING)} L
        v9 ${arp(CH, WING)}
        v12 ${arp(A, WING)}
        v10 ${arp(C2, WING)}` },
      { id: 'ld', type: 'inst', pan: -0.05, rev: 0.22, poly: 2, gain: 2.25, drive: 5, mml: `
        @glead q8 r1 | r2 r8 v13 o4 a8 b8 o5 c+8 | L
        v14 ${down(T)}
        ${rep('r1 |', 8)} v12 ${down(cut(T3, 8, 7))} o5 a2^8 o4 a8 b8 o5 c+8 |
        v14 ${last(down(T), 'o5 c+4. o4 a8 e4 a8 b8 |')}` },
      { id: 'cho', type: 'inst', pan: 0, rev: 0.55, poly: 8, gain: 0.55, mml: `
        @cha q8 v14 ${blocks(PRE, { lo: 60 })} L
        v14 ${blocks(CH, { lo: 60 })}
        @cho v11 ${blocks(A, { lo: 50 })}
        @cha v15 ${blocks(C2, { lo: 62 })}` },
      { id: 'br', type: 'inst', pan: -0.22, rev: 0.34, poly: 3, gain: 1.15, mml: `
        @horn q8 v14 o4 {g b}2 {b o5 d}2 | {o4 a o5 c+}2 {o5 c+ e}2 | L
        v13 ${LOW}
        @brs q7 ${rep('r1 |', 3)} r2 v12 o4 {c+ e}8 {c+ e}16 {c+ e}16 {e a}4 | ${rep('r1 |', 3)} r2 o4 {c+ e}8 {c+ e}16 {c+ e}16 {e a}4 |
        @horn q8 v12 ${blocks('Bm G D A G A Bm A', { lo: 52, n: 2 })}
        v14 ${last(LOW, 'o4 a2 e4 a4 |')}` },
      { id: 'g1', type: 'inst', pan: -0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 7, mml: `
        v13 @gtr q8 {o2 g o3 d g}1 | {o2 a o3 e a}2 ${'@gpm q6 {o2a o3e}8 {o2a o3e}8 {o2a o3e}16 {o2a o3e}16 {o2a o3e}8 |'} L
        ${chug(CH, OPEN, { lo: 38 })}
        ${chug(A, GAL, { lo: 38 })}
        ${chug(C2, OPEN, { lo: 38 })}` },
      { id: 'g2', type: 'inst', pan: 0.7, rev: 0.06, poly: 3, gain: 1.45, drive: 6, mml: `
        v13 D7 @gtr q8 {o2 g o3 d g}1 | {o2 a o3 e a}2 ${'@gpm q6 {o2a o3e}8 {o2a o3e}8 {o2a o3e}16 {o2a o3e}16 {o2a o3e}8 |'} L
        ${chug(CH, OPEN, { lo: 38 })}
        ${chug(A, GAL, { lo: 38 })}
        ${chug(C2, OPEN, { lo: 38 })}` },
      { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.85, mml: `
        @ebass q7 v14 o1 g1 | a2 a8 a8 a16 a16 a8 | q6 L
        ${bass(CH, 'R8 R8 R8 O8 R8 R8 F8 O8', { lo: 26, hi: 38 })}
        ${bass(A, 'R8 R16 R16 F8 R8 R8 R16 R16 F8 O8', { lo: 26, hi: 38 })}
        ${bass(C2, 'R8 R8 R8 O8 R8 R8 F8 O8', { lo: 26, hi: 38 })}` },
      { id: 'kk', type: 'perc', pan: 0, rev: 0.05, gain: 1.15, mml: `
        r1 | r2 v13 k8 k8 k16 k16 k8 | L
        ${KK16}
        ${rep(KG, 7)} ${KR} ${rep(KG, 7)} ${KR}
        ${KK16}` },
      { id: 'sn', type: 'perc', pan: 0, rev: 0.18, gain: 1.75, mml: `
        r1 | r2 v11 s8 s8 v13 s16 s16 s16 s16 | L
        ${SN16}
        ${rep(SG, 7)} ${SF} ${rep(SG, 7)} ${SFF}
        ${SN16}` },
      { id: 'tb', type: 'perc', pan: -0.12, rev: 0.3, gain: 1.6, mml: `
        v13 d1 | v11 f8 f8 m8 m8 v13 j8 j8 j16 j16 j8 | L
        ${rep(TC, 48)}` },
      { id: 'hh', type: 'perc', pan: 0.12, rev: 0.12, gain: 2, mml: `
        v12 c1 | v10 c2 c4 c4 | L
        ${HO16}
        ${HC} ${rep(H8, 7)} ${HC} ${rep(H8, 7)}
        ${HO16}` },
    ],
  };
});

// 赤い竜（STAGE 30）：道中の曲「竜狩り」（dragon）の A メロとサビを聖歌に仕立て直した、第5章の締めくくり。ホ短調、前奏 8 小節＋56 小節。
// はじめは合唱と管弦楽だけで、体力が半分になった次の小節から、同じ曲の上にバンドが重なる（audio.js の layerBgm）。
// チャンネルの layer：0 はじめだけ鳴る（バンドと役が重なる低い弦・太鼓・オルガンの独奏）、1 バンド（ギター・ベース・ドラム）、なし 通して鳴る
// 前奏（合唱だけ。変身の場面に合わせる。js/draco-scene.js の R）→ 刻み（低い声から全員へ）→ A メロ → サビ（四声）→ 間奏（オルガンの独奏。バンドが入るとギターソロ）→ 全音上の大サビ
// 歌詞は黙示録 12 章のラテン語訳（ウルガタ）：
//   前奏と刻み：3 節「ecce draco magnus rufus, habens capita septem, et cornua decem」
//   A メロ（A2）：11〜12 節「et ipsi vicerunt eum propter sanguinem Agni, et propter verbum testimonii sui. propterea lætamini」
//   サビ（T）：12 節「væ terræ et mari, quia descendit diabolus ad vos, habens iram magnam, sciens quod modicum tempus habet（おのが時の短きを知りて）」と 4 節「et cauda ejus trahebat tertiam partem stellarum cæli, et misit eas in terram」
song('draco', () => {
  const R = (n) => rep('r1 |', n), up = (x, k = 2) => shift(x, k), oct = (x, d) => x.replace(/o(\d)/g, (_, n) => `o${+n + d}`), inst = (x) => x.replace(/ &/g, '');
  // 小節 a から b の手前まで（楽譜は | で区切る。始まりのオクターブは、書いた人が合わせる）
  const bars = (x, a, b) => `${x.split('|').slice(a, b).join('|')}|`;
  const cut = (c, a, b) => c.split(' ').slice(a, b).join(' ');
  const MID = 'Em Em B C,D C D Em B', CH = 'C D G Em C D Em Em C D G Em Am B Em Em', AC = 'Em Em C D C D Em B';
  // 全音上のサビ：最後の小節は、頭へ戻る和音で止める
  const C2 = `${cut(up(CH), 0, 15)} B`;
  // サビ：主旋律（S と、1 オクターブ下の T）・ハモリ（A）・四声のときの T・低音（B）
  const T = `o5 c4. < b8 > c4 e4 | d4. < a8 f+4 a4 | b4. > c8 d2 | r8 < b8 > d8 e8 e4 < b4 | > e4. d8 c4 e4 | f+4. e8 d4 < a4 | > e2^8 < b8 > d8 e8 | e4 r8 < g8 a8 b8 & > c8 d8 |
      e4. d8 c4 < g4 | a4 > d4 f+4. e8 | d4. c8 < b4 > d4 | g4 f+8 e8 < b2 | > c4 e4 a4. g8 | f+4. e8 d+4 < b4 | > e2^8 & < b8 & > e8 & f+8 & | g4 & f+4 e2 |`;
  const H = `o4 g4. g8 g4 > c4 | < a4. f+8 d4 f+4 | g4. a8 b2 | r8 g8 b8 > c8 < b4 g4 | > c4. < b8 g4 > c4 | d4. c8 < a4 f+4 | b2^8 g8 b8 > c8 | < b4 r8 e8 f+8 g8 & a8 b8 |
      > c4. < b8 g4 e4 | f+4 a4 > d4. c8 | < b4. a8 g4 b4 | > e4 d8 c8 < g2 | a4 > c4 e4. e8 | d+4. < b8 b4 f+4 | b2^8 & g8 & b8 & > d8 & | e4 & d4 < b2 |`;
  const T4 = `o4 e4. e8 e4 g4 | f+4. d8 < a4 > d4 | d4. e8 g2 | r8 e8 g8 g8 g4 e4 | g4. g8 e4 g4 | a4. a8 f+4 d4 | g2^8 e8 g8 g8 | g4 r8 < b8 > d8 e8 & e8 g8 |
      g4. g8 e4 c4 | d4 f+4 a4. a8 | g4. e8 d4 g4 | b4 a8 g8 e2 | e4 a4 > c4. < b8 | b4. b8 f+4 d+4 | g2^8 & e8 & g8 & a8 & | b4 & a4 g2 |`;
  const L = `o3 c4. c8 c4 c4 | d4. d8 d4 d4 | < g4. g8 g2 | r8 > e8 e8 e8 e4 e4 | c4. c8 e4 g4 | d4. d8 f+4 d4 | e2^8 e8 e8 e8 | e4 r8 e8 f+8 g8 & a8 b8 |
      c4. c8 e4 g4 | f+4 d4 d4. d8 | g4. g8 d4 < g4 | > e4 e8 e8 e2 | < a4 a4 > c4. c8 | < b4. b8 b4 b4 | > e1 & | e2 e2 |`;
  // A メロ
  const A2 = 'o4 r8 e8 g8 a8 b4. a8 | g8 a8 b4. > d8 e4 | r8 e8 e8 d8 c4 < g4 | a4. b8 > d2 | e4 d8 c8 e4 g4 | f+4. e8 d4 < a4 | b4 > d4 e2 | d+4. < b8 > d+8 e8 f+4 |';
  const B2 = 'o4 r8 < b8 > e8 f+8 g4. f+8 | e8 f+8 g4. b8 b4 | r8 > c8 c8 < b8 a4 e4 | f+4. g8 a2 | > c4 < b8 a8 > c4 e4 | d4. c8 < a4 f+4 | g4 a4 b2 | b4. f+8 b8 > c+8 d+4 |';
  const L2 = 'o3 r8 e8 e8 e8 e4. e8 | e8 e8 e4. g8 g4 | r8 c8 c8 d8 e4 c4 | d4. d8 d2 | c4 c8 c8 c4 c4 | d4. d8 f+4 d4 | e4 f+4 g2 | < b4. b8 b8 b8 b4 |';
  const W = {
    chant: 'ma Nus dra ko ru fus | ha bens ka pi ta sep tem et | kor nu a de cem', all: 'dra ko | dra ko ma Nus dra ko ru fus | ha bens ka pi ta sep tem et | kor nu a de cem sep tem de cem | dra ko',
    ch1: 've ter re et | ma ri kwi a | de Sen dit | di a bo lus ad | vos ha bens i | ram ma Nam Si | ens kwod mo di | kum tem pus ha bet', ch2: 'et kau da e | jus tra he bat | ter zi am par | tem stel la rum | ce li et mi | sit e as in | ter | ram',
    a2: 'et ip si vi ce | runt e um prop ter | san gwi nem a Ni | et prop ter | ver bum tes ti mo | ni i su i | prop te re | a le ta mi ni',
  };
  W.ch = `${W.ch1} | ${W.ch2}`;
  const vox = (id, voice, pan, gain, mml, words, o = {}) => ({ id, type: 'vox', voice, pan, rev: 0.26, gain, mml, words, ...o });
  // k 半音上げる。最後の小節だけ end に替える（end を省くと、そのまま）
  const lift = (x, k, end) => (end ? `k${k} ${x.split('|').slice(0, 14).join('|')}| ${x.split('|')[14].replace(/&\s*$/, '')}| k0 ${end} |` : `k${k} ${x} k0`);
  // ティンパニ：和音の根の音を踏む
  const tim = (chords, pat) => barsOf(chords).map((cs) => { const c = cs[0], n = 36 + ((((c.root - 40) % 12) + 12) % 12) + 4, k = nm(n > 47 ? n - 12 : n); return `${pat.replace(/X/g, k)} |`; }).join(' ');
  const PRE = 'Em C Am B Em F F B', SO = 'Em Am D G C F#m7b5 B A', W1 = 'et ce | dra ko | ma Nus | ru fus | ha bens | ka pi ta | sep | tem';
  // 刻みのティンパニ：a 主音、b もう 1 音
  const TI = (a, b, bo) => `v13 o2 ${a}4 r8 ${a}16 ${a}16 ${a}8 o${bo} ${b}8 o2 ${a}8 o${bo} ${b}8 |`;
  const TS = 'v14 X4 r4 X4 X8 X8', arpS = { lo: 55, pat: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 3, 2, 1] };
  const MS = (v) => `v${v + 2} s8 v${v} s16 s16 s8 s8 v${v + 2} s8 v${v} s16 s16 s8 s16 s16 |`, JT = 'v14 j4 v10 f8 m8 v13 j8 v10 f8 m16 m16 f8 |', RUN = 'R8 R8 O8 R8 R8 R8 F8 O8', LOW = { lo: 28, hi: 40 };
  const B8 = { lo: 28, hi: 40 }, G = { lo: 35 }, B5 = '{o1b o2f+ b}';
  // ギター：1 小節の型
  const SYN = 'X8. x16 x8 X8 x8 x16 x16 X8 x8', GAL = 'X8 x16 x16 x8 x16 x16 X8 x16 x16 x8 x16 x16', OPEN = 'X4. X8 X4 x8 x8', CHANG = 'x16 x16 X8 x16 x16 X8 x16 x16 X8 x16 x16 X8', RUSH = 'X8 x16 x16 X8 x16 x16 X8 x16 x16 X8 X8';
  const gtr = `${R(8)} L
        v15 q6 {o2e b}8 {o2e b}8 {o2g o3d}8 {o2f+ o3c+}8 {o2e b}8 {o2e b}8 {o2f o3c}8 {o2e b}8 | {o2b o3f+}8 {o2b o3f+}8 {o3c g}8 {o2b o3f+}16 {o2a o3e}16 {o2b o3f+}8 {o2g o3d}8 r8 {o2f+ o3c+}8 | {o2g o3d}8 {o2f+ o3c+}16 {o2e b}16 {o2f+ o3c+}8 {o2d+ a+}8 @gpm ${rep('{o1b o2f+}16', 8)} | @gtr q8 {o2c g o3c}4. {o2d a o3d}4. r4 | ${chug('C D Em', RUSH, G)} @gtr q8 ${B5}4. ${B5}4. r4 |
        ${chug(cut(AC, 0, 7), SYN, G)} ${chug('B', 'X4. X4. X4', G)}
        v15 ${chug(cut(CH, 0, 8), CHANG, G)} ${chug(cut(CH, 8, 16), OPEN, G)}
        v15 ${chug(SO, GAL, G)}
        v15 ${chug(cut(C2, 0, 8), RUSH, G)} ${chug(cut(C2, 8, 15), OPEN, G)} @gtr q8 ${B5}4. ${B5}4. r4 |`;
  // 冒頭のフレーズの頭。サビの Em の小節に差し込む
  const HEAD = 'o5 e8 b8 > e4 d8 < b8 > d8 e8 |';
  const F4 = 'v15 w4 w4 w4 w4 |', K16 = `${rep('v15 w8 v12 w16 w16 ', 4)}|`, K32 = `${rep('v15 w16 v11 w16 w16 w16 ', 4)}|`;
  const S24 = 'r4 v15 s4 r4 s4 |', SK = 'r8 v13 s8 r8 s8 r8 s8 r8 s8 |', SF = 'r4 v14 s4 v12 s16 s16 s16 s16 v13 t16 t16 m16 f16 |', SFF = 'v13 s8 s16 s16 s8 s16 s16 v14 t16 t16 t16 t16 m16 m16 f16 f16 |';
  const OB = 'v12 h8 o8 h8 o8 h8 o8 h8 o8 |', OBC = 'v14 c8 v12 o8 h8 o8 h8 o8 h8 o8 |', HD = 'v12 h16 h16 v14 o8 v12 h16 h16 v14 o8 v12 h16 h16 v14 o8 v12 h16 h16 v14 o8 |', HDC = 'v14 c8 o8 v12 h16 h16 v14 o8 v12 h16 h16 v14 o8 v12 h16 h16 v14 o8 |';
  const H8 = 'v13 o8 v11 h8 v13 o8 v11 h8 v13 o8 v11 h8 v13 o8 v11 h8 |', HCR = 'v14 c4 v13 o8 v11 h8 v13 o8 v11 h8 v13 o8 v11 h8 |', O4 = 'v14 o4 o4 o4 o4 |', O4C = 'v15 c4 v14 o4 o4 o4 |', CC = 'v14 c4 v13 o4 v14 c4 v13 o4 |';
  SONGS.draco = {
    bpm: 168,
    melody: ['vn', 'hn', 'tp', 'hc', 'mt', 'ld', 'l2'],
    // 全音上の大サビ（audio.js の bgmKey）
    keys: [[48, 2], [63, 0]],
    chords: `${PRE} ${MID} ${AC} ${CH} ${SO} ${C2}`,
    reverb: { size: 0.74, damp: 0.4 },
    gain: 0.34,
    ch: [
      vox('S', 's', 0.12, 3.8, `q8 v11 o4 b2 b2 | > c2 c2 | v12 e2 e2 | d+2 f+2 | v13 g2 g2 | a4. a8 f2 | v14 a1 | v15 f+1 | L
        ${R(2)} v13 r2 q6 o5 f+8 f+8 g8 f+8 | v14 q7 g4. a4. r4 | v14 q6 e8 e8 g8 f+8 e8 e8 f+8 e8 | f+8 f+8 a8 g16 f+16 a8 f+8 r8 f+8 | g8 g16 g16 a8 g8 b8 b8 a8 g8 | v15 q8 f+4. b4. r4 |
        q8 v14 o4 r8 e8 g8 a8 b4. a8 | g8 a8 b4. > d8 e4 | r8 e8 e8 d8 c4 < g4 | a4. b8 > d2 | v14 e4 d8 c8 e4 g4 | f+4. e8 d4 < a4 | v15 b4 > d4 e2 | d+4. < b8 > d+8 e8 f+4 |
        v15 ${T}
        ${R(4)} v12 o5 c1 & | c1 | v13 < b2 & > d+2 | v15 q4 r4 c+4 c+4 e4 |
        q8 v15 ${lift(T, 2, 'o5 f+2. r4')}`, `${W1} | sep tem de cem | ${W.all} | ${W.a2} | ${W.ch} | a a ve ve ve | ${W.ch}`, { rev: 0.18, det: 8 }),
      vox('A', 'a', -0.24, 2.5, `q8 v11 o4 g2 g2 | g2 g2 | v12 > c2 c2 | < b2 b2 | v13 b2 b2 | > c4. c8 c2 | v14 c1 | v15 d+1 | L
        ${R(2)} v13 r2 q6 o5 d+8 d+8 e8 d+8 | v14 q7 e4. f+4. r4 | v14 q6 c8 c8 e8 d8 c8 c8 d8 c8 | d8 d8 f+8 e16 d16 f+8 d8 r8 d8 | e8 e16 e16 f+8 e8 g8 g8 f+8 e8 | v15 q8 d+4. d+4. r4 |
        q8 v14 ${B2}
        v14 ${H}
        ${R(4)} v12 o4 g1 & | a1 | v13 f+2 & b2 | v15 q4 r4 a4 a4 > c+4 |
        q8 v14 ${lift(H, 2, 'o5 d+2. r4')}`, `${W1} | sep tem de cem | ${W.all} | ${W.a2} | ${W.ch} | a a ve ve ve | ${W.ch}`),
      vox('T', 't', 0.2, 2.9, `q8 v11 o4 e2 e2 | e2 e2 | v12 e2 e2 | f+2 d+2 | v13 e2 e2 | f4. f8 a2 | v14 f1 | v15 b1 | L
        v15 q5 o4 e8 e8 g8 f+8 e8 e8 f8 e8 | o3 b8 b8 > c8 < b16 a16 b8 g8 r8 f+8 | g8 f+16 e16 f+8 d+8 r2 | v14 q7 o4 g4. a4. r4 | v14 q6 g8 g8 g8 g8 g8 g8 g8 g8 | a8 a8 a8 a16 a16 a8 a8 r8 a8 | b8 b16 b16 b8 b8 b8 b8 b8 b8 | v15 q8 f+4. b4. r4 |
        q8 v14 ${oct(A2, -1)}
        v14 ${T4}
        v11 o4 e1 & | e1 | d1 & | d1 | v12 e1 & | e1 | v13 d+2 & f+2 | v15 q4 r4 e4 e4 a4 |
        q8 v15 ${lift(oct(T, -1), 2, 'o4 b2. r4')}`, `${W1} | dra ko ${W.chant} | ${W.all} | ${W.a2} | ${W.ch} | a a a a ve ve ve | ${W.ch}`),
      vox('B', 'b', -0.14, 3.2, `q8 v11 o3 e2 e2 | c2 c2 | v12 < a2 a2 | b2 b2 | v13 > e2 d2 | f4. f8 f2 | v14 f1 | v15 < b1 | L
        v15 q5 o3 e8 e8 g8 f+8 e8 e8 f8 e8 | o2 b8 b8 > c8 < b16 a16 b8 g8 r8 f+8 | o3 g8 f+16 e16 f+8 d+8 r2 | v14 q7 c4. d4. r4 | v14 q6 c8 c8 c8 c8 c8 c8 c8 c8 | d8 d8 d8 d16 d16 d8 d8 r8 d8 | e8 e16 e16 e8 e8 e8 e8 e8 e8 | v15 q8 < b4. b4. r4 |
        q8 v14 ${L2}
        v14 ${L}
        v11 o3 e1 & | < a1 | > d1 & | < g1 | v12 > c1 & | < f+1 | v13 b1 | v15 q4 r4 a4 a4 a4 |
        q8 v14 ${lift(L, 2, 'o2 b2. r4')}`, `${W1} | dra ko ${W.chant} | ${W.all} | ${W.a2} | ${W.ch} | a a a a ve ve ve | ${W.ch}`),
      // 大サビの後ろ半分だけ、上で伸ばす声（バンドが入ってから）
      vox('D', 's', 0, 3, `${R(8)} L ${R(48)} k2 q8 v12 o5 g1 & | a1 & | b1 & | b1 | > c1 & | < b1 & | b1 | k0 r1 |`, 'a a', { n: 3, vib: 38, rev: 0.6, layer: 1 }),
      { id: 'org', type: 'inst', pan: 0, rev: 0.45, poly: 8, gain: 0.8, mml: `
        @organ q8 v9 o2 {e > e}1 | {c > c}1 | o1 {a > a}1 | {b > b}1 | v11 ${blocks('Em F F B', { lo: 47, n: 4 })} L
        v13 o2 {e > e}1 | o1 {b > b}1 | {b > b}1 | o2 {c g > c}4. {d a > d}4. r4 | v12 ${blocks('C D Em B', { lo: 47, n: 4, rh: ['4.', '4.', '4'] })}
        v10 ${blocks(cut(AC, 0, 4), { lo: 52, n: 4 })} v10 ${blocks(cut(AC, 4, 7), { lo: 52, n: 4 })} v12 ${blocks('B', { lo: 52, n: 4 })}
        v11 ${blocks(CH, { lo: 52, n: 4 })}
        v8 ${blocks(SO, { lo: 50, n: 3 })}
        q8 v12 ${blocks(C2, { lo: 54, n: 4 })}` },
      { id: 'orb', type: 'inst', layer: 0, pan: 0, rev: 0.3, poly: 4, gain: 0.8, mml: `
        @organ q8 ${R(4)} v12 o2 e1 | f1 | f1 | o1 b1 | L ${R(8)}
        v11 ${bass(AC, 'R1', LOW)} ${bass(CH, 'R1', LOW)} ${bass(SO, 'R1', LOW)} ${bass(C2, 'R1', LOW)}` },
      // 間奏のオルガンの独奏。出だしは、バッハ「トッカータとフーガ」をもじった節
      { id: 'os', type: 'inst', layer: 0, pan: 0, rev: 0.45, poly: 6, gain: 1.7, mml: `
        @organ q8 ${R(8)} L ${R(32)}
        v14 {o4b o5b}32 {o4a o5a}32 {o4b o5b}4^8. {o4a o5a}16 {o4g o5g}16 {o4f+ o5f+}16 {o4e o5e}16 {o4d+ o5d+}8 {o4e o5e}8 |
        o5 e16 c16 e16 d16 e16 c16 e16 < b16 > e16 c16 e16 d16 e16 f+16 e16 g16 | f+16 d16 f+16 e16 f+16 d16 f+16 c16 f+16 d16 f+16 e16 f+16 g16 f+16 a16 | g16 d16 g16 f+16 g16 d16 g16 e16 g16 d16 g16 f+16 g16 a16 g16 b16 |
        > c16 < g16 e16 g16 > c16 < g16 e16 g16 > c16 < b16 a16 g16 > c16 < a16 g16 e16 | a16 f+16 e16 f+16 a16 > c16 < a16 f+16 > c16 < a16 f+16 a16 > c16 e16 c16 < a16 | v15 b16 a16 f+16 d+16 f+16 d+16 < b16 a16 b16 > d+16 f+16 a16 b16 > d+16 f+16 d+16 |
        {o4a o5c+ e a}8 r8 {o4a o5c+ e a}8 r8 o5 a16 b16 > c+16 d16 e16 f+16 g+16 a16 | ${R(16)}` },
      { id: 'bell', type: 'inst', pan: -0.25, rev: 0.6, poly: 6, gain: 1.7, mml: `
        @tubell v13 {o3e o4e}1 | r1 | {o3a o4e}1 | r1 | {o3e o4b}1 | r1 | {o3f o4c}1 | {o3b o4f+}1 | L v11 {o3e o4e}1 | r1 | {o3b o4b}1 | r1 | ${R(4)}
        v9 {o4e b}1 | r1 | {o4c g}1 | r1 | v11 {o4c g}1 | r1 | {o4e b}1 | v13 {o4b o5f+}1 |
        v13 {o4c g}1 | r1 | {o4g o5d}1 | r1 | {o4c g}1 | r1 | {o4e b}1 | r1 | {o4c g}1 | r1 | {o4g o5d}1 | r1 | {o4a o5e}1 | {o4b o5f+}1 | {o4e b}1 | r1 |
        v12 {o4e b}1 | r1 | {o4d a}1 | r1 | {o4c g}1 | r1 | {o4b o5f+}1 | {o4a o5e}1 |
        k2 {o4c g}1 | r1 | {o4g o5d}1 | r1 | {o4c g}1 | r1 | {o4e b}1 | r1 | {o4c g}1 | r1 | {o4g o5d}1 | r1 | {o4a o5e}1 | {o4b o5f+}1 | {o4e b}1 | k0 {o4b o5f+}1 |` },
      { id: 'tim', type: 'inst', layer: 0, pan: 0.1, rev: 0.4, poly: 4, gain: 1.7, mml: `
        @timp ${R(6)} v6 o2 ${rep('f16', 8)} v8 ${rep('f16', 8)} | v10 ${rep('b16', 8)} v13 ${rep('b16', 8)} | L
        ${TI('e', 'b', 1)} ${TI('e', 'b', 1)} ${TI('b', 'f+', 2)} v14 o2 c4. d4. o1 b16 b16 b16 b16 | ${TI('c', 'g', 2)} ${TI('d', 'a', 2)} ${TI('e', 'b', 1)} v14 o1 b4. b4. b16 b16 b16 b16 |
        v8 o2 e4 r2. | r1 | c4 r2. | r2 v9 d8 d8 d4 | v11 c4 r4 c4 c8 c8 | d4 r4 d4 d8 d8 | v12 e4 e4 e8 e8 e8 e8 | o1 v10 ${rep('b16', 8)} v14 ${rep('b16', 8)} |
        ${tim(CH, TS)}
        ${tim(cut(SO, 0, 7), 'v11 X4 r4 X4 X8 X8')} o1 v10 ${rep('a16', 8)} v13 ${rep('a16', 8)} |
        ${tim(cut(C2, 0, 15), TS)} v14 o1 b4. b4. b16 b16 b16 b16 |` },
      // 高い弦：刻みは低い弦、A メロとサビは分散和音
      { id: 'str', type: 'inst', layer: 0, pan: -0.4, rev: 0.25, poly: 6, gain: 2.1, mml: `
        @lostr q6 ${R(8)} L v9 o2 e8 e8 o3 e8 o2 e8 o3 f8 o2 e8 o3 e8 o2 e8 | b8 b8 o3 b8 o2 b8 o4 c8 o2 b8 o3 b8 o2 b8 | b8 b8 o3 b8 o2 b8 o4 c8 o2 b8 o3 b8 o2 b8 | o3 {c g}4. {d a}4. r4 |
        v10 o3 c8 c8 o4 c8 o3 c8 o4 e8 o3 c8 o4 c8 o3 c8 | d8 d8 o4 d8 o3 d8 o4 f+8 o3 d8 o4 d8 o3 d8 | e8 e8 o4 e8 o3 e8 o4 g8 o3 e8 o4 e8 o3 e8 | {b o4 f+}4. {o3 b o4 f+}4. r4 |
        @strst q6 v9 ${arp(cut(AC, 0, 4), arpS)} v11 ${arp(cut(AC, 4, 6), arpS)} v13 ${arp(cut(AC, 6, 8), arpS)}
        v11 ${arp(CH, arpS)}
        @strings q8 v8 ${blocks(SO, { lo: 52, n: 3 })}
        @strst q6 v11 ${arp(C2, arpS)}` },
      // 低い弦の 8 分
      { id: 'lo', type: 'inst', layer: 0, pan: -0.12, rev: 0.16, poly: 3, gain: 1.9, mml: `
        @lostr q6 ${R(8)} L ${R(8)}
        v10 ${bass(cut(AC, 0, 4), 'R4 R8 O8 R4 R8 O8', LOW)} v12 ${bass(cut(AC, 4, 8), RUN, LOW)}
        ${bass(CH, RUN, LOW)} v11 ${bass(SO, RUN, LOW)} v13 ${bass(C2, RUN, LOW)}` },
      // バイオリン：旋律の 1 オクターブ上
      { id: 'vn', type: 'inst', pan: 0.34, rev: 0.22, poly: 3, gain: 1.45, mml: `
        @violin q8 ${R(8)} L ${R(8)}
        v11 ${oct(A2, 1)}
        v13 ${inst(oct(T, 1))}
        ${R(6)} v11 o5 f+2 b2 | v13 > c+2 e2 |
        ${lift(inst(oct(T, 1)), 2, 'o6 f+2. r4')}` },
      { id: 'hn', type: 'inst', pan: -0.3, rev: 0.4, poly: 4, gain: 1.5, mml: `
        @horn q8 ${R(6)} v9 o3 {f o4 c}1 | v12 {o3 b o4 f+}1 | L @brs q6 v13 {o3e b}8 r8 r2. | r1 | r1 | {o4c g}4. {o4d a}4. r4 |
        ${blocks('C D Em', { lo: 55, n: 3, rh: ['4', 'r8', '8', '8', 'r8', '8', 'r8'] })} q8 {o3b o4d+ f+}4. {o4f+ b}4. r4 |
        @horn v11 o3 b1 | b2 > d2 | c1 | < a2 > d2 | v12 c2 e2 | d1 | v13 < b2 > e2 | @brs v14 {o3b o4d+}4. {o3f+ b}8 {o3b o4d+}8 {o4c+ e}8 {o4d+ f+}4 |
        @horn v13 ${inst(H)}
        v10 {o3b o4e g}1 | {o3a o4c e}1 | {o3a o4d f+}1 | {o3b o4d g}1 | v11 {o3g o4c e}1 | {o3a o4c e}1 | v12 {o3b o4d+ f+}1 | @brs q6 v14 r4 {o3a o4c+ e}4 {o3a o4c+ e}4 {o4c+ e a}4 |
        @horn q8 v14 ${lift(inst(H), 2, '@brs {o4d+ f+ b}2. r4')}` },
      // 旋律をなぞる楽器（合唱だけだと音の輪郭がぼやける）：チェンバロ。サビはトランペットも。バンドが入ったら 2 本目のギターに替わる
      { id: 'hc', type: 'inst', layer: 0, pan: -0.06, rev: 0.12, poly: 6, gain: 4.2, mml: `
        @harpsi q8 ${R(8)} L ${R(8)}
        v14 ${A2}
        v12 ${inst(T)}
        ${R(8)}
        v12 ${lift(inst(T), 2, 'o5 f+2. r4')}` },
      { id: 'mt', type: 'inst', layer: 0, pan: 0.06, rev: 0.14, poly: 2, gain: 2.3, mml: `
        @tpt q7 ${R(8)} L ${R(8)}
        ${R(8)}
        v13 ${inst(T)}
        ${R(8)}
        v14 ${lift(inst(T), 2, 'o5 f+2. r4')}` },
      // トランペット：サビの伸ばす音に入るファンファーレ
      { id: 'tp', type: 'inst', pan: 0.22, rev: 0.34, poly: 2, gain: 1.65, mml: `
        @tpt q7 ${R(8)} L ${R(8)}
        ${R(6)} v12 o4 b4 > d4 e2 | v14 d+4. < b8 > d+8 e8 f+4 |
        ${R(2)} v12 r2 {o4g o5d}8 {o4g o5d}16 {o4g o5d}16 {o4g o5d}8 {o4a o5e}8 | {o4b o5e}4 r2. | ${R(2)} r4 {o4e b}8 {o4e b}16 {o4e b}16 {o4e b}8 {o4g o5d}8 {o4b o5e}4 | r1 | ${R(4)} v12 r2 {o4a o5e}8 {o4a o5e}16 {o4a o5e}16 {o4a o5e}4 | {o4b o5f+}2 r2 | r4 {o4e b}8 {o4e b}16 {o4e b}16 {o4e b}8 {o4g o5d}8 {o4b o5e}4 | r1 |
        ${R(8)}
        k2 ${R(2)} v13 r2 {o4g o5d}8 {o4g o5d}16 {o4g o5d}16 {o4g o5d}8 {o4a o5e}8 | {o4b o5e}4 r2. | ${R(2)} r4 {o4e b}8 {o4e b}16 {o4e b}16 {o4e b}8 {o4g o5d}8 {o4b o5e}4 | r1 | ${R(4)} r2 {o4a o5e}8 {o4a o5e}16 {o4a o5e}16 {o4a o5e}4 | {o4b o5f+}2 r2 | r4 {o4e b}8 {o4e b}16 {o4e b}16 {o4e b}8 {o4g o5d}8 {o4b o5e}4 | k0 v14 {o4b o5f+}4. {o4b o5f+}4. r4 |` },
      { id: 'tb', type: 'perc', layer: 0, pan: -0.12, rev: 0.4, poly: 5, gain: 1.7, mml: `
        ${R(8)} L v14 d2 j4 r4 | v12 j4 r4 j4 j8 j8 | j4 r4 j4 j8 j8 | v14 d4. d4. r4 | ${rep(JT, 3)} v14 d4. d4. r4 |
        ${rep('v10 j4 r4 j4 r4 |', 5)} v11 j4 r4 j4 j8 j8 | v12 j4 j4 j8 j8 j8 j8 | v11 ${rep('j16', 8)} v13 ${rep('j16', 8)} |
        ${rep(JT, 16)}
        v14 d2 v11 j4 r4 | ${rep('v11 j4 r4 j4 j8 j8 |', 5)} v12 j4 j4 j4 j4 | v11 ${rep('j8', 4)} v13 ${rep('j8', 4)} |
        ${rep(JT, 15)} v14 d4. d4. r4 |` },
      // 行進の小太鼓
      { id: 'ms', type: 'perc', layer: 0, pan: 0.2, rev: 0.26, poly: 4, gain: 6, mml: `
        ${R(8)} L ${R(12)} ${rep(MS(4), 2)} v6 ${rep('s16', 16)} | v7 ${rep('s16', 8)} v9 ${rep('s16', 8)} |
        ${R(8)} ${rep(MS(5), 7)} v8 ${rep('s16', 16)} |
        ${rep(MS(5), 7)} v7 ${rep('s16', 8)} v9 ${rep('s16', 8)} |
        ${rep(MS(7), 15)} v10 s4. s4. ${rep('s16', 4)} |` },
      { id: 'cy', type: 'perc', pan: 0.12, rev: 0.3, poly: 6, gain: 3.8, mml: `
        ${R(8)} L v12 g1 | r1 | r1 | c4. c4. r4 | c1 | r1 | r1 | v13 c4. c4. r4 |
        v10 y1 | r1 | r1 | r1 | v12 c1 | r1 | v11 c2 c2 | c1 |
        ${rep('v13 c1 | r1 | r1 | r1 |', 3)} v13 c1 | v12 c1 | v13 c1 | r1 |
        v13 c1 | r1 | r1 | r1 | c1 | r1 | r1 | r8 i2.. |
        ${rep('v14 c1 | r1 | r1 | r1 |', 3)} v14 c1 | v13 c1 | v14 c1 | c4. c4. r4 |` },
      // ---- ここから下がバンド
      { id: 'g1', type: 'inst', layer: 1, pan: -0.7, rev: 0.05, poly: 3, gain: 3.3, drive: 8, bite: 1.8, mml: gtr },
      { id: 'g2', type: 'inst', layer: 1, pan: 0.7, rev: 0.05, poly: 3, gain: 3.3, drive: 7, bite: 1.8, mml: `D7 ${gtr}` },
      // ギター：A メロは 2 本でハモり、サビでは ld が合いの手・l2 が旋律、間奏でソロ
      { id: 'ld', type: 'inst', layer: 1, pan: 0.16, rev: 0.16, poly: 2, gain: 5.6, drive: 5, bite: 0.6, mml: `
        @glead q8 ${R(8)} L
        v12 o5 b2 & b8 a16 g16 f+16 e16 d16 e16 | < b4 r2. | r1 | r2 r4 o5 e16 f+16 g16 a16 | v11 g2 > c4 < b4 | a2 > d4 c4 | < b2 > e4 d4 | d+4. f+4. r4 |
        v11 ${oct(A2, 1)}
        ${R(2)} r2 v11 o5 d16 e16 g16 a16 b16 a16 g16 e16 | ${HEAD} r1 | r2 r4 o6 d16 c16 < a16 f+16 | ${HEAD} g4. f+8 e8 d8 < b8 > d8 |
        v11 o6 c4. < b8 g4 e4 | f+4 a4 > d4. c8 | < b4. a8 g4 b4 | > e4 d8 c8 < g2 | a4 > c4 e4. e8 | d+4. < b8 b4 f+4 | v11 ${HEAD} g4 f+16 e16 d16 < b16 a8 b8 > d8 f+8 |
        v15 o6 e4 & d16 & e16 d16 < b16 > d8 < b8 g16 a16 b16 > d16 | e4. & d8 c16 < b16 a16 b16 > c8 e8 | f+4 & e16 & f+16 e16 d16 e8 d8 < a16 b16 > c16 d16 | g4. & f+8 g16 f+16 d16 < b16 g8 b8 |
        > c16 < g16 e16 g16 > c16 e16 d16 c16 < b16 > c16 < b16 g16 a16 b16 > c16 e16 | f+16 e16 c16 < a16 > e16 c16 < a16 f+16 > c16 < a16 f+16 e16 f+16 a16 > c16 e16 | d+16 f+16 a16 f+16 d+16 < b16 a16 b16 > d+16 < b16 a16 f+16 a16 b16 > d+16 f+16 | e4 r4 < a16 b16 > c+16 d16 e16 f+16 g+16 a16 |
        k2 v11 ${inst(oct(bars(H, 0, 3), 1))} ${HEAD} o6 c4. < b8 g4 > c4 | d4. c8 < a4 f+4 | ${HEAD} g4. f+8 e8 d8 < b8 > d8 |
        o6 c4. < b8 g4 e4 | f+4 a4 > d4. c8 | < b4. a8 g4 b4 | ${HEAD} < a4 > c4 e4. e8 | d+4. < b8 b4 f+4 | ${HEAD} k0 v12 o6 f+2. r4 |` },
      { id: 'l2', type: 'inst', layer: 1, pan: -0.1, rev: 0.16, poly: 2, gain: 4.5, drive: 5, bite: 0.6, mml: `
        @glead q8 ${R(8)} L q6 v15 o4 e4 g8 f+8 e8 e8 f8 e8 | o4 b8 b8 > c8 < b16 a16 b8 g8 r8 f+8 | g8 f+16 e16 f+8 d+8 r8 b16 > d+16 f+16 a16 b16 > d+16 | q8 v13 o5 g4. a4. r4 | ${R(3)} v13 o5 d+4. f+4. r4 |
        v12 ${oct(B2, 1)}
        q7 v14 ${inst(T)} q8
        ${R(4)} v14 o5 g16 e16 c16 e16 g16 > c16 < b16 a16 g16 a16 g16 e16 f+16 g16 a16 > c16 | o6 c16 c16 < a16 f+16 > c16 < a16 f+16 c16 a16 f+16 c16 c16 c16 f+16 a16 > c16 | o5 b16 > d+16 f+16 d+16 < b16 f+16 f+16 f+16 b16 f+16 f+16 d+16 f+16 f+16 b16 > d+16 | v13 o6 c+4 r2. |
        q7 v14 ${lift(inst(T), 2, 'o5 f+2. r4')}` },
      { id: 'bs', type: 'inst', layer: 1, pan: 0, rev: 0, poly: 2, gain: 5.4, drive: 2.6, mml: `
        @ebass ${R(8)} L
        q6 v14 o1 e8 e8 g8 f+8 e8 e8 f8 e8 | b8 b8 > c8 < b16 a16 b8 g8 r8 f+8 | g8 f+16 e16 f+8 d+8 ${rep('b16', 8)} | q8 o2 c4. d4. r4 | q6 ${bass('C D Em', 'R8 R16 R16 R8 R16 R16 R8 R16 R16 R8 O8', B8)} q8 o1 b4. b4. r4 |
        ${bass(cut(AC, 0, 7), 'R8 R16 R16 R8 R16 R16 R8 R16 R16 R8 R16 R16', B8)} o1 b4. b4. b4 |
        ${bass(cut(CH, 0, 8), 'R8 O8 R8 O8 R8 O8 R8 O8', B8)} ${bass(cut(CH, 8, 16), 'R8 R8 O8 R8 R8 R8 F8 O8', B8)}
        ${bass(SO, 'R8 R16 R16 R8 R16 R16 R8 R16 R16 R8 R16 R16', B8)}
        ${bass(cut(C2, 0, 8), 'R8 R16 R16 R8 R16 R16 R8 R16 R16 R8 O8', B8)} ${bass(cut(C2, 8, 15), 'R8 R8 O8 R8 R8 R8 F8 O8', B8)} q8 o1 b4. b4. r4 |` },
      { id: 'kk', type: 'perc', layer: 1, pan: 0, rev: 0.04, poly: 4, gain: 3.4, mml: `
        ${R(8)} L ${F4} ${F4} v14 w4 w4 ${rep('w16', 8)} | w4. w4. ${rep('w16', 4)} | ${rep(F4, 3)} w4. w4. ${rep('w16', 4)} |
        ${rep(K16, 7)} ${K32}
        ${rep(F4, 7)} v14 w4 w4 w8 w8 ${rep('w16', 4)} | ${rep(F4, 7)} v13 ${rep('w8', 4)} ${rep('w16', 8)} |
        ${rep(K16, 7)} v14 w4 w4 w8 w8 w8 w8 |
        ${rep(K32, 8)} ${rep(K16, 7)} v14 w4. w4. ${rep('w16', 4)} |` },
      { id: 'sn', type: 'perc', layer: 1, pan: 0, rev: 0.16, poly: 5, gain: 4.5, mml: `
        ${R(8)} L ${S24} ${S24} r4 v14 s4 s8 s8 s8 s8 | s4. s4. v13 t16 t16 f16 f16 | ${rep(S24, 3)} s4. s4. v14 t16 t16 m16 f16 |
        ${rep(S24, 7)} ${SF}
        ${rep(S24, 7)} ${SF} ${rep(SK, 7)} ${SFF}
        ${rep(S24, 7)} ${SFF}
        ${rep(S24, 7)} ${SF} ${rep(SK, 7)} v14 s4. s4. t16 t16 f16 f16 |` },
      { id: 'cp', type: 'perc', layer: 1, pan: -0.1, rev: 0.2, poly: 3, gain: 9, mml: `
        ${R(8)} L ${rep('r4 v12 x4 r4 x4 |', 3)} r1 | ${rep('r4 x4 r4 x4 |', 3)} r1 |
        ${R(8)}
        ${rep('r4 v13 x4 r4 x4 |', 8)} ${R(8)}
        ${R(8)}
        ${rep('r4 v13 x4 r4 x4 |', 8)} ${R(8)}` },
      { id: 'hh', type: 'perc', layer: 1, pan: 0.14, rev: 0.14, poly: 6, hit: 'cd', gain: 4.4, mml: `
        ${R(8)} L ${OBC} ${OBC} ${OBC} v14 c4. c4. r4 | ${OBC} ${OBC} ${OBC} v14 c4. c4. r4 |
        ${HCR} ${rep(H8, 3)} ${HCR} ${rep(H8, 3)}
        ${HDC} ${rep(HD, 3)} ${HDC} ${rep(HD, 3)} ${O4C} ${rep(O4, 3)} ${O4C} ${rep(O4, 3)}
        ${HCR} ${rep(H8, 3)} ${HCR} ${rep(H8, 2)} r4 v14 c4 c4 c4 |
        ${rep(CC, 15)} v14 c4. c4. r4 |` },
    ],
  };
});
// はじめからバンドが入っている形（途中保存からの続きと、ジュークボックスで使う）
song('draco2', () => { SONGS.draco2 = { ...SONGS.draco, layer: 1 }; });

// 赤い竜の決着：演出（js/draco-end.js の K）の場面に合わせた、1 回だけの曲。150 BPM で 1 小節 1.6 秒。歌詞は黙示録 12 章 7・9・10 節と 20 章 2〜3 節のラテン語訳から
// 1 天が開く「Michael」・3 光が 1 拍ごとに頭を撃つ「et angeli ejus」・5 剣が貫いて、息が止まる → 投げ落とされる「projectus est」（和音ごと半音ずつ下がる）
// 7 地に落ちる → 鎖が 1 音ずつ縛る「ligavit eum」・9 淵へ「in abyssum」・10 封印「clausit」・11 夜明け（ホ長調）「nunc facta est salus」。15 小節目からは無音
song('dracoend', () => {
  const UP = 'mi ka el et an ge li e jus a pro jek tus est li ga vit e um', END = 'klau sit nunk fak ta est sa lus', LOW = 'in a bis sum', Z = '| r1 | L r1 |';
  const v = (id, voice, pan, gain, mml, low) => ({ id, type: 'vox', voice, pan, rev: 0.5, gain, mml: `q8 ${mml} ${Z}`, words: `${UP} ${low ? `${LOW} ` : ''}${END}` });
  SONGS.dracoend = {
    bpm: 150,
    chords: 'C D Em,C Am,B Em Dm Em,F Em,F Em E F#m,E A,B E E E E',
    reverb: { size: 0.9, damp: 0.3 },
    gain: 0.42,
    ch: [
      v('S', 's', 0.18, 2.9, `v13 o5 e2. g4 | v14 a1 | v14 q6 g4 g4 e4 g4 | a4 q8 v13 f+2. | v15 q5 e4 r4 q8 v13 < b4 a+4 | a2 g+2 | r2 q6 v14 > e4 f4 | e4 f4 q8 v12 < b2 | r1 |
        v15 o5 g+2 b2 | v11 o4 a2 b2 | v12 > c+2. d+4 | v13 e1 | e1`),
      v('A', 'a', -0.18, 2.9, `v13 o5 c2. c4 | v14 d1 | q6 < b4 b4 > c4 c4 | c4 q8 v13 < b2. | v15 q5 b4 r4 q8 v13 g4 f+4 | f2 e2 | r2 q6 v14 b4 > c4 | < b4 > c4 q8 v12 < f2 | r1 |
        v15 o4 b2 > e2 | v11 < f+2 e2 | v12 e2. f+4 | v13 a2 & g+2 | g+1`),
      v('T', 't', 0.12, 3.3, `v13 o4 g2. g4 | v14 f+1 | q6 g4 g4 g4 e4 | e4 q8 v13 d+2. | v15 q5 g4 r4 q8 v13 e4 d+4 | d2 c+2 | r2 q6 v14 g4 a4 | g4 a4 q8 v12 d2 | v9 o3 g4 f+4 f4 e4 |
        v15 o4 e2 g+2 | v11 c+2 < b2 | v12 > c+2. < b4 | v13 b1 | b1`, true),
      v('B', 'b', -0.12, 3.8, `v13 o3 c2. c4 | v14 d1 | q6 e4 e4 c4 c4 | < a4 q8 v13 b2. | v15 q5 > e4 r4 q8 v13 e4 d+4 | d2 c+2 | r2 q6 v14 e4 f4 | e4 f4 q8 v12 < b2 | v10 g4 f+4 f4 e4 |
        v15 o3 e2 e2 | v11 f+2 g+2 | v12 a2. < b4 | v13 > e1 | < e1`, true),
      { id: 'org', type: 'inst', pan: 0, rev: 0.45, poly: 8, gain: 0.85, mml: `
        @organ q8 v11 {o2c o3c o4c e g}1 | {o2d o3d o4d f+ a}1 | {o2e o3e g b}2 {o2c o3c e g}2 | {o1a o2a o3c e}4 {o1b o2b o3d+ f+}2. |
        v13 q6 {o1e o2e b o3e g b}4 r4 q8 v10 {o2e b o3e g}4 {o2d+ a+ o3d+ f+}4 | {o2d a o3d f}2 {o2c+ g+ o3c+ e}2 | v14 {o1e o2e b}2 q6 {o2e b o3e g}4 {o2f o3c f a}4 | {o2e b o3e g}4 {o2f o3c f a}4 q8 {o1b o2f b o3d}2 |
        v8 {o1e o2e b}1 | v14 {o1e o2e b o3e g+ b}1 | v9 {o2f+ o3c+ f+ a}2 {o2g+ o3e b}2 | {o2a o3e a o4c+}2. {o2b o3f+ b o4d+}4 | v11 {o1e o2e b o3e a}2 {o1e o2e b o3e g+}2 | {o1e o2e b o3e g+}1 ${Z}` },
      { id: 'brs', type: 'inst', pan: -0.28, rev: 0.36, poly: 6, gain: 1.15, mml: `
        @brs q8 v12 {o3c g o4e}2. {o3e o4c g}4 | v13 {o3f+ o4d a}1 | q5 v14 {o3g b o4g}4 {o3g b o4g}4 {o3g o4c g}4 {o3g o4c g}4 | {o3a o4c a}4 q8 v12 {o3b o4d+ b}2. |
        q4 v15 {o3e b o4g}4 r2. | r1 | v14 q8 {o2e b}2 q5 {o3e b}4 {o3f o4c}4 | {o3e b}4 {o3f o4c}4 q8 v12 {o2b o3f}2 |
        r1 | v15 {o3e b o4g+}1 | @horn v9 {o3a o4c+}2 {o3b o4e}2 | {o3a o4e}2. {o3b o4f+}4 | v11 {o3b o4e}1 | {o3b o4e}1 ${Z}` },
      { id: 'str', type: 'inst', pan: 0.32, rev: 0.32, poly: 6, gain: 0.95, mml: `
        @strst q6 v10 ${arp('C D Em,C', { lo: 60, pat: [0, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 4, 5, 4, 3] })} q8 v11 o5 a16 > c16 e16 a16 v9 {o5b o6d+}8 v10 {o5b o6d+}8 v11 {o5b o6f+}8 v12 {o5b o6f+}8 v13 {o5b o6a}8 v14 {o5b o6a}8 |
        q5 v14 {o5e b o6g}4 r4 q8 v13 o6 e16 d+16 d16 c+16 c16 < b16 a+16 a16 | g+16 g16 f+16 f16 e16 d+16 d16 c+16 c16 < b16 a+16 a16 g+16 g16 f+16 f16 | r1 | r2 v8 ${rep('{o4b o5f}16', 8)} |
        @strings v6 {o2e b}1 | v13 {o4e b o5e g+}1 | v9 {o4a o5c+ f+}2 {o4g+ b o5e}2 | v10 {o4a o5c+ e}2. {o4b o5d+ f+}4 | v11 {o4b o5e a}2 {o4b o5e g+}2 | {o4b o5e g+}1 ${Z}` },
      { id: 'bell', type: 'inst', pan: -0.2, rev: 0.6, poly: 6, gain: 1.4, mml: `
        @tubell v12 {o4c g}1 | {o4d a}1 | v13 o5 e4 e4 c4 c4 | o4 a4 b2. | v14 {o3e b}2 r2 | r1 | v14 {o3e o4e}2 o4 e4 f4 | e4 f4 < b2 | v7 o4 g4 f+4 f4 e4 | v15 {o3e b o4e}1 | v8 o4 a2 b2 | > c+2. d+4 | v12 {o4e b o5e}1 | r1 ${Z}` },
      { id: 'tim', type: 'inst', pan: 0.1, rev: 0.4, poly: 6, gain: 1.8, mml: `
        @timp v12 o2 c4 r4 r4 c8 c8 | d4 r4 r8 d8 d16 d16 d16 d16 | v14 e4 e4 c4 c4 | o1 a4 v7 b16 b16 b16 b16 v9 b16 b16 b16 b16 v12 b16 b16 b16 b16 | v15 o2 e4 r2. | r1 | v15 e2 e4 f4 | e4 f4 v8 o1 ${rep('b16', 8)} | v7 o2 e4 r2. |
        v15 o2 e4 r4 e8 e8 e4 | r1 | r1 | v11 e2 r2 | r1 ${Z}` },
      { id: 'hp', type: 'inst', pan: 0.3, rev: 0.4, poly: 10, gain: 1, mml: `
        ${rep('r1 |', 10)} @harp q8 v11 o3 f+16 a16 o4 c+16 f+16 a16 o5 c+16 f+16 a16 o3 g+16 b16 o4 e16 g+16 b16 o5 e16 g+16 b16 | o3 a16 o4 c+16 e16 a16 o5 c+16 e16 a16 o6 c+16 e16 c+16 o5 a16 e16 o3 b16 o4 d+16 f+16 b16 | v12 o2 e16 b16 o3 e16 g+16 b16 o4 e16 g+16 b16 o5 e16 g+16 b16 o6 e16 g+4 | r1 ${Z}` },
      { id: 'tb', type: 'perc', pan: -0.1, rev: 0.45, gain: 1.8, mml: `
        v13 d2 r2 | d2 v11 j8 j8 j8 j8 | v14 d4 d4 d4 d4 | d4 v8 j8 j8 v10 j8 j8 v13 j8 j8 | v15 d4 r2. | r1 | v15 d2 j4 j4 | j4 j4 r2 | r1 | v15 d2 r2 | r1 | r1 | v11 d2 r2 | r1 ${Z}` },
      { id: 'cy', type: 'perc', pan: 0.12, rev: 0.4, gain: 1.9, mml: `
        v12 c1 | c1 | v13 c4 c4 c4 c4 | c4 r2. | v14 c2 r2 | r1 | v14 g1 | r1 | r1 | v14 g2 c2 | r1 | r1 | v10 c1 | r1 ${Z}` },
    ],
  };
});
