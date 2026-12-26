// 赤い竜の曲の下書き（試聴用）。ホ短調・168 BPM。歌詞は黙示録 12 章のラテン語訳（3・12・4 節）
//  1〜8   「ecce draco magnus rufus, habens capita septem」合唱だけの聖歌。鐘と、低いオルガン
//  9〜16  「draco magnus, draco rufus, habens capita septem, et cornua decem」低い声の刻み。だんだん全員に
//  17〜32 「væ terræ et mari, quia descendit diabolus ad vos, habens iram magnam, sciens quod modicum tempus habet」
//         「et cauda ejus trahebat tertiam partem stellarum cæli, et misit eas in terram」道中の曲「竜狩り」のサビを、合唱が歌う
//  33〜36 結び
import { blocks, bass, chug, arp } from '../../js/songs.js';
const rep = (s, n) => Array(n).fill(s).join(' ');
const R = (n) => rep('r1 |', n);
const PRE = 'Em C Am B Em F F B';
const MID = 'Em Em B C,D C D Em B';
const CH = 'C D G Em C D Em Em C D G Em Am B Em Em';
const END = 'C,D Em Em Em';
// 合唱の歌詞
const W1 = 'et ce | dra ko | ma Nus | ru fus | ha bens | ka pi ta | sep | tem';
const WM = 'dra ko ma Nus dra ko ru fus | ha bens ka pi ta sep tem et | kor nu a de cem';
const WC = `ve ter re et | ma ri kwi a | de Sen dit | di a bo lus ad | vos ha bens i | ram ma Nam Si | ens kwod mo di | kum tem pus ha bet |
  et kau da e | jus tra he bat | ter zi am par | tem stel la rum | ce li et mi | sit e as in | ter | ram`;
const WE = 'dra ko | ve';
// 「竜狩り」のサビ（主旋律と下のハモリ）
const L = `o5 c4. < b8 > c4 e4 | d4. < a8 f+4 a4 | b4. > c8 d2 | r8 < b8 > d8 e8 e4 < b4 |
  > e4. d8 c4 e4 | f+4. e8 d4 < a4 | > e2^8 < b8 > d8 e8 | e4 r8 < g8 a8 b8 & > c8 d8 |
  e4. d8 c4 < g4 | a4 > d4 f+4. e8 | d4. c8 < b4 > d4 | g4 f+8 e8 < b2 |
  > c4 e4 a4. g8 | f+4. e8 d+4 < b4 | > e2^8 & < b8 & > e8 & f+8 & | g4 & f+4 e2 |`;
const H = `o4 g4. g8 g4 > c4 | < a4. f+8 d4 f+4 | g4. a8 b2 | r8 g8 b8 > c8 c4 < g4 |
  > c4. < b8 g4 > c4 | d4. c8 < a4 f+4 | b2^8 g8 b8 > c8 | < b4 r8 e8 f+8 g8 & a8 b8 |
  > c4. < b8 g4 e4 | f+4 a4 > d4. c8 | < b4. a8 g4 b4 | > e4 d8 c8 < g2 |
  a4 > c4 e4. e8 | d+4. < b8 b4 f+4 | b2^8 & g8 & b8 & > d8 & | e4 & d4 < b2 |`;
const BS = `o3 c4. c8 c4 c4 | d4. d8 d4 d4 | < g4. g8 g2 | r8 > e8 e8 e8 e4 e4 |
  c4. c8 e4 g4 | d4. d8 f+4 d4 | e2^8 e8 e8 e8 | e4 r8 e8 f+8 g8 & a8 b8 |
  c4. c8 e4 g4 | f+4 d4 d4. d8 | g4. g8 d4 < g4 | > e4 e8 e8 e2 |
  < a4 a4 > c4. c8 | < b4. b8 b4 b4 | > e1 & | e2 e2 |`;
const down = (x, n = 1) => x.replace(/o(\d)/g, (_, k) => `o${k - n}`);
const lines = (x, a, b) => `${x.split('|').slice(a, b).join('|')}|`;
const inst = (x) => x.replace(/ &/g, '');
const V = (id, voice, pan, gain, o, mml, words) => ({ id, type: 'vox', voice, pan, rev: 0.42, gain, n: 4, ...o, mml, words });

const S = `q8 v11 o4 b2 b2 | > c2 c2 | v12 e2 e2 | d+2 f+2 | v13 g2 g2 | a4. a8 f2 | v14 a1 | v15 f+1 |
  ${R(2)} v13 r2 q6 o5 f+8 f+8 g8 f+8 | v14 q7 g4. a4. r4 |
  v14 q6 e8 e8 g8 f+8 e8 e8 f+8 e8 | f+8 f+8 a8 g16 f+16 a8 f+8 r8 f+8 | g8 g16 g16 a8 g8 b8 b8 a8 g8 | v15 q8 f+4. b4. r4 |
  v15 ${L}
  g4. a4. r4 | b1 & | b1 & | b2 r2 |`;
const SW = `${W1} | sep tem de cem | dra ko | dra ko ma Nus dra ko ru fus | ha bens ka pi ta sep tem et | kor nu a de cem sep tem de cem | dra ko | ${WC} ${WE}`;
const A = `q8 v11 o4 g2 g2 | g2 g2 | v12 > c2 c2 | < b2 b2 | v13 b2 b2 | > c4. c8 c2 | v14 c1 | v15 d+1 |
  ${R(2)} v13 r2 q6 o5 d+8 d+8 e8 d+8 | v14 q7 e4. f+4. r4 |
  v14 q6 c8 c8 e8 d8 c8 c8 d8 c8 | d8 d8 f+8 e16 d16 f+8 d8 r8 d8 | e8 e16 e16 f+8 e8 g8 g8 f+8 e8 | v15 q8 d+4. d+4. r4 |
  v14 ${H}
  e4. f+4. r4 | g1 & | g1 & | g2 r2 |`;
const T = `q8 v11 o4 e2 e2 | e2 e2 | v12 e2 e2 | f+2 d+2 | v13 e2 e2 | f4. f8 a2 | v14 f1 | v15 b1 |
  v13 q5 o4 e8 e8 g8 f+8 e8 e8 f8 e8 | o3 b8 b8 > c8 < b16 a16 b8 g8 r8 f+8 | g8 f+16 e16 f+8 d+8 r2 | v14 q7 o4 g4. a4. r4 |
  v14 q6 g8 g8 g8 g8 g8 g8 g8 g8 | a8 a8 a8 a16 a16 a8 a8 r8 a8 | b8 b16 b16 b8 b8 b8 b8 b8 b8 | v15 q8 f+4. b4. r4 |
  v15 ${down(L)}
  g4. a4. r4 | b1 & | b1 & | b2 r2 |`;
const B = `q8 v11 o3 e2 e2 | c2 c2 | v12 < a2 a2 | b2 b2 | v13 > e2 d2 | f4. f8 f2 | v14 f1 | v15 < b1 |
  v13 q5 o3 e8 e8 g8 f+8 e8 e8 f8 e8 | o2 b8 b8 > c8 < b16 a16 b8 g8 r8 f+8 | o3 g8 f+16 e16 f+8 d+8 r2 | v14 q7 c4. d4. r4 |
  v14 q6 c8 c8 c8 c8 c8 c8 c8 c8 | d8 d8 d8 d16 d16 d8 d8 r8 d8 | e8 e16 e16 e8 e8 e8 e8 e8 e8 | v15 q8 < b4. b4. r4 |
  v14 ${BS}
  c4. d4. r4 | e1 & | e1 & | e2 r2 |`;
const MW = `${W1} | ${WM} | dra ko | dra ko ma Nus dra ko ru fus | ha bens ka pi ta sep tem et | kor nu a de cem sep tem de cem | dra ko | ${WC} ${WE}`;
// 刻みのところだけ、もう 1 オクターブ低い声を重ねる
const Q = `${R(8)} v14 q5 o2 e8 e8 g8 f+8 e8 e8 f8 e8 | e8 e8 f8 e16 e16 e8 e8 r8 f+8 | g8 f+16 e16 f+8 f+8 r2 | ${R(25)}`;
// 高い声の「あー」：後ろの 8 小節と結び
const D = `${R(24)} q8 v11 o5 g1 & | a1 & | b1 & | b1 | v12 > c1 & | < b1 & | b1 & | b1 | r1 | v13 o5 e1 & | e1 & | e2 r2 |`;

const GAL = 'X8 x16 x16 x8 x16 x16 X8 x16 x16 X8 X8', OPEN = 'X4. x8 X4 x16 x16 X8', CHUG = 'x8 x16 x16 x8 x16 x16 x8 x16 x16 X8 X8';
const K8 = 'v12 k8 k16 k16 k8 k16 k16 k8 k16 k16 k8 k8 |', KR = `v12 ${rep('k16 k16 k16 k16', 4)} |`;
const S24 = 'r4 v13 s4 r4 s4 |', SF = 'r4 v13 s4 v11 s16 s16 s16 s16 v13 t16 m16 f16 f16 |', SFF = 'v11 s8 s16 s16 v12 s8 s16 s16 v13 t16 t16 t16 t16 m8 f8 |';
const HOC = 'v12 c4 v8 o4 o4 o4 |', HO = 'v8 o4 o4 o4 o4 |';
const TI = (a, b) => { const B = b[0] === '-' ? `< ${b[1]}8 >` : `${b}8`; return `v13 o2 ${a}4 r8 ${a}16 ${a}16 ${a}8 ${B} ${a}8 ${B} |`; };
export const RED = {
  bpm: 168, reverb: { size: 0.86, damp: 0.3 }, gain: 0.62,
  chords: `${PRE} ${MID} ${CH} ${END}`,
  ch: [
    V('S', 's', 0.18, 2.9, {}, S, SW), V('A', 'a', -0.18, 2.9, {}, A, SW), V('T', 't', 0.12, 3.3, {}, T, MW), V('B', 'b', -0.12, 3.8, {}, B, MW),
    V('Q', 'b', 0, 2.8, { n: 3 }, Q, WM),
    V('D', 's', 0, 2.4, { n: 3, vib: 38, rev: 0.6 }, D, 'a a ve'),
    { id: 'org', type: 'inst', pan: 0, rev: 0.45, poly: 8, gain: 0.8, mml: `
      @organ q8 v9 o2 {e > e}1 | {c > c}1 | o1 {a > a}1 | {b > b}1 | v11 ${blocks('Em F F B', { lo: 47, n: 4 })}
      v10 o2 {e > e}1 | o1 {b > b}1 | {b > b}1 | o2 {c g > c}4. {d a > d}4. r4 | v12 ${blocks('C D Em B', { lo: 47, n: 4, rh: ['4.', '4.', '4'] })}
      v11 ${blocks(CH, { lo: 52, n: 4 })}
      o3 {c e g > c}4. {d f+ a > d}4. r4 | {e g b > e}1 | {e g b > e}1 | {e g b > e}2 r2 |` },
    { id: 'orb', type: 'inst', pan: 0, rev: 0.3, poly: 4, gain: 0.8, mml: `
      @organ q8 ${R(4)} v12 o2 e1 | f1 | f1 | o1 b1 | ${R(8)}
      v11 ${bass(CH, 'R1', { lo: 28, hi: 40 })}
      o2 c4. d4. r4 | {o1e o2e}1 | {o1e o2e}1 | {o1e o2e}2 r2 |` },
    { id: 'bell', type: 'inst', pan: -0.25, rev: 0.6, poly: 6, gain: 1.4, mml: `
      @tubell v13 {o3e o4e}1 | r1 | {o3a o4e}1 | r1 | {o3e o4b}1 | r1 | {o3f o4c}1 | {o3b o4f+}1 | v11 {o3e o4e}1 | r1 | {o3b o4b}1 | r1 | ${R(4)}
      v13 {o4c g}1 | r1 | {o4g o5d}1 | r1 | {o4c g}1 | r1 | {o4e b}1 | r1 | {o4c g}1 | r1 | {o4g o5d}1 | r1 | {o4a o5e}1 | {o4b o5f+}1 | {o4e b}1 | r1 |
      {o4c g}4. {o4d a}4. r4 | v14 {o3e o4e b}1 | r1 | r1 |` },
    { id: 'tim', type: 'inst', pan: 0.1, rev: 0.4, poly: 6, gain: 1.7, mml: `
      @timp ${R(6)} v6 l16 o2 ${'f '.repeat(8)} v8 ${'f '.repeat(8)} | v10 ${'b '.repeat(8)} v13 ${'b '.repeat(8)} |
      ${TI('e', '-b')} ${TI('e', '-b')} ${TI('b', 'b')} v14 c4. d4. o1 b16 b16 b16 b16 | o2 ${TI('c', 'c')} ${TI('d', 'd')} ${TI('e', '-b')} v14 o1 b4. b4. b16 b16 b16 b16 |
      ${CH.split(' ').map((c) => { const n = { C: 'o2 c', D: 'o2 d', G: 'o2 g', Em: 'o2 e', Am: 'o2 a', B: 'o1 b' }[c]; const [o, k] = n.split(' '); return `${o} v14 ${k}4 r4 ${k}4 ${k}8 ${k}8 |`; }).join(' ')}
      o2 c4. d4. o1 b16 b16 b16 b16 | v15 o2 e2 v8 l16 ${'e '.repeat(8)} | v10 ${'e '.repeat(8)} v13 ${'e '.repeat(8)} | v15 e2 r2 |` },
    { id: 'str', type: 'inst', pan: -0.4, rev: 0.25, poly: 6, gain: 0.95, mml: `
      @lostr q6 ${R(8)} v12 l8 o2 e e o3 e o2 e o3 f o2 e o3 e o2 e | b b o3 b o2 b o4 c o2 b o3 b o2 b | b b o3 b o2 b o4 c o2 b o3 b o2 b | o3 {c g}4. {d a}4. r4 |
      v13 l8 o3 c c o4 c o3 c o4 e o3 c o4 c o3 c | o3 d d o4 d o3 d o4 f+ o3 d o4 d o3 d | o3 e e o4 e o3 e o4 g o3 e o4 e o3 e | o3 {b o4 f+}4. {b o4 f+}4. r4 |
      @strst q6 v11 ${arp(CH, { lo: 55, pat: [0, 1, 2, 3, 2, 1, 0, 1, 2, 3, 4, 3, 2, 3, 2, 1] })}
      o4 {c g}4. {d a}4. r4 | q8 @strings v13 {o3e b o4g}1 | {o3e b o4g}1 | {o3e b o4g}2 r2 |` },
    { id: 'vn', type: 'inst', pan: 0.34, rev: 0.36, poly: 3, gain: 0.85, mml: `
      @violin q8 ${R(16)} v12 ${inst(L.replace(/o5/, 'o6'))} o6 g4. a4. r4 | b1 | r1 | r1 |` },
    { id: 'hn', type: 'inst', pan: -0.3, rev: 0.4, poly: 4, gain: 1.15, mml: `
      @horn q8 ${R(6)} v9 o3 {f o4 c}1 | v12 {b o4 f+}1 | @brs q6 v13 {o3e b}8 r8 r2. | r1 | r1 | {o4c g}4. {o4d a}4. r4 |
      ${blocks('C D Em', { lo: 55, n: 3, rh: ['4', 'r8', '8', '8', 'r8', '8', 'r8'] })} q8 {o3b o4d+ f+}4. {o4f+ b}4. r4 |
      @horn v13 ${inst(H)} @brs {o4c e g}4. {o4d f+ a}4. r4 | v14 {o4e g b}1 | {o4e g b}1 | {o4e g b}2 r2 |` },
    { id: 'ld', type: 'inst', pan: 0.06, rev: 0.2, poly: 2, gain: 1.5, drive: 5, mml: `
      @glead q8 ${R(15)} r2 r4 v13 o4 b16 > c+16 d+16 f+16 | v12 ${inst(L)} o5 g4. a4. r4 | b1 | r1 | r1 |` },
    { id: 'g1', type: 'inst', pan: -0.7, rev: 0.06, poly: 3, gain: 1.5, drive: 7, mml: `
      ${R(8)} v13 @gtr q8 {o2e b o3e}2 r2 | r1 | r1 | {o2c g o3c}4. {o2d a o3d}4. r4 | ${chug('C D Em', CHUG, { lo: 36 })} @gtr q8 {o1b o2f+ b}4. {o1b o2f+ b}4. r4 |
      ${chug(CH, OPEN, { lo: 36 })} @gtr q8 {o2c g o3c}4. {o2d a o3d}4. r4 | {o2e b o3e}1 | {o2e b o3e}1 | {o2e b o3e}2 r2 |` },
    { id: 'g2', type: 'inst', pan: 0.7, rev: 0.06, poly: 3, gain: 1.5, drive: 6, mml: `
      ${R(8)} v13 D7 @gtr q8 {o2e b o3e}2 r2 | r1 | r1 | {o2c g o3c}4. {o2d a o3d}4. r4 | ${chug('C D Em', CHUG, { lo: 36 })} @gtr q8 {o1b o2f+ b}4. {o1b o2f+ b}4. r4 |
      ${chug(CH, OPEN, { lo: 36 })} @gtr q8 {o2c g o3c}4. {o2d a o3d}4. r4 | {o2e b o3e}1 | {o2e b o3e}1 | {o2e b o3e}2 r2 |` },
    { id: 'bs', type: 'inst', pan: 0, rev: 0, poly: 2, gain: 0.9, mml: `
      @ebass q7 ${R(8)} v13 o1 e2 r2 | r1 | r1 | o2 c4. d4. r4 | q6 ${bass('C D Em', 'R8 R16 R16 R8 R16 R16 R8 R16 R16 R8 R8', { lo: 26, hi: 38 })} q7 o1 b4. b4. r4 |
      q6 ${bass(CH, 'R8 R8 R8 O8 R8 R8 F8 O8', { lo: 26, hi: 38 })} q8 o2 c4. d4. r4 | o1 e1 | e1 | e2 r2 |` },
    { id: 'kk', type: 'perc', pan: 0, rev: 0.06, gain: 1.15, mml: `
      ${R(8)} v13 k4 r2. | r1 | r1 | k4. k4. k16 k16 k16 k16 | ${rep(K8, 3)} v14 k4. k4. k16 k16 k16 k16 |
      ${rep(KR, 7)} ${K8} ${rep(KR, 7)} ${K8} v14 k4. k4. k16 k16 k16 k16 | k4 r2. | r1 | k4 r2. |` },
    { id: 'sn', type: 'perc', pan: 0, rev: 0.22, gain: 1.75, mml: `
      ${R(8)} ${R(3)} v13 s4. s4. s16 s16 s16 s16 | ${rep('v12 r4 s4 r4 s4 |', 3)} v14 s4. s4. v12 t16 t16 m16 f16 |
      ${rep(S24, 7)} ${SF} ${rep(S24, 7)} ${SFF} v14 s4. s4. v12 t16 t16 m16 f16 | v15 s4 r2. | r1 | v15 s4 r2. |` },
    { id: 'tb', type: 'perc', pan: -0.12, rev: 0.4, gain: 1.7, mml: `
      ${R(8)} v14 d2 j4 r4 | v12 j4 r4 j4 j8 j8 | j4 r4 j4 j8 j8 | v14 d4. d4. r4 | ${rep('v13 j4 v10 f8 m8 v13 j8 v10 f8 m16 m16 f8 |', 3)} v14 d4. d4. r4 |
      ${rep('v14 j4 v10 f8 m8 v13 j8 v10 f8 m16 m16 f8 |', 16)} v14 d4. d4. r4 | v15 d1 | r1 | d2 r2 |` },
    { id: 'hh', type: 'perc', pan: 0.12, rev: 0.2, gain: 2, mml: `
      ${R(8)} v12 g1 | r1 | r1 | c4. c4. r4 | v12 c4 v8 h8 h8 h8 h8 h8 h8 | ${rep('v8 h8 h8 h8 h8 h8 h8 h8 h8 |', 2)} v12 c4. c4. r4 |
      ${rep(`${HOC} ${rep(HO, 3)}`, 4)} v13 c4. c4. r4 | v14 {}`.replace('{}', 'c1 | r1 | c2 r2 |') },
  ],
};
