// 竜の呼び出し：HEAT の上限で倒した竜を、それより強い姿で呼び出し、道中なしで戦う ◆。決まり（強さ・報酬・清算）と、始め方。画面は call-ui.js
import { rollGear } from './gear-core.js';
import { WEAPON_MAX } from './data.js';
import { HEAT_MAX } from './stages.js';

// 竜（ステージの id）：名前・原語の名前・絵（z 大きさ・y 足元の高さの補正。画面の輪に立たせる）・光の色・始めの報酬の技（whelp-shots.js）
export const CALLS = {
  otoshi: { name: 'ゲヘナ・ドラゴン', en: 'GEHENNA DRAGON', pic: 'gehenna', c: '#ff7a35', trick: 'flame' },
  puchai: { name: 'ズメイ', en: 'ЗМЕЙ', pic: 'zmey_0', c: '#35e29a', trick: 'three' },
  huisne: { name: 'ペルーダ', en: 'LA PELUDA', pic: 'peluda_0', z: 1.16, y: 8, c: '#a9d84a', trick: 'ring' },
  gnita: { name: 'ファフニール', en: 'FÁFNIR', pic: 'fafnir_0', z: 1.1, c: '#ffc23a', trick: 'big' },
  hesperis: { name: 'ラードーン', en: 'ΛΑΔΩΝ', pic: 'ladon_0', c: '#e8b45a', trick: 'homing' },
  izumo: { name: 'ヤマタノオロチ', en: '八俣遠呂智', pic: 'orochi_0', y: 2, c: '#ff5a4a', trick: 'slash' },
  hvergelmir: { name: 'ニーズヘッグ', en: 'NÍÐHÖGGR', pic: 'nidhogg', c: '#58a6ff', trick: 'laser' },
  patmos: { name: '赤い竜', en: 'ΔΡΑΚΩΝ ΠΥΡΡΟΣ', pic: 'draco', y: 5, c: '#ff2f48', trick: 'star' },
};
// 始めの Lv ◆
export const CALL_LV = 200;
// 呼び出せるか：その竜のステージを、HEAT の上限でクリアした ◆
export const canCall = (s, id) => !!CALLS[id] && (((s.stages || {})[id] || {}).heat || 0) >= HEAT_MAX;
// 強さ n 段目の HEAT：5 段ごとに 10 倍（竜の HP は HEAT に比例する）
export const callHeat = (n) => [5, 8, 12.5, 20, 32][(n - 1) % 5] * 10 ** (5 + Math.floor((n - 1) / 5));
// 選べるいちばん上の段（勝つたびに 1 つ開く）。W：save.whelp
export const callTop = (W, id) => (((W || {}).won || {})[id] || 0) + 1;
// 報酬：その強さに初めて勝ったときだけ ◆（ふだんの戦利品は出ない。道中がなく短いので、出すとステージを遊ぶ意味がなくなる）。1 段目は子竜の技、2 段目からは極上のアクセサリー fine 個。もうもらったなら null
export const callPrize = (W, id, n) => (n < callTop(W, id) ? null : n === 1 ? { trick: CALLS[id].trick } : { fine: 1 + Math.floor(n / 4) });

// 戦いのあとの清算。勝つと次の段が開く（up）。返すものは、リザルトで見せる
export function settleCall(W, { id, n }, won, gems) {
  const P = won && callPrize(W, id, n);
  if (!P) return { up: false };
  (W.won ||= {})[id] = n;
  if (!P.trick) return { up: true, fine: Array.from({ length: P.fine }, () => rollGear(gems, 0, 7, { rank: 7 })) };
  if (!W.got.includes(P.trick)) W.got.push(P.trick);
  return { up: true, trick: P.trick };
}

// 道中の代わりに、Lv を上げて選ぶのも（オートコレクトと同じ選び方）、宝箱も、進化も、始める前に済ませて、竜の来る時刻にする
export function beginCall(g) {
  while (g.level < CALL_LV) { g.addLevel(); const cs = g.rollChoices(); if (cs.length) g.applyChoice(g.autoChoice(cs)); }
  for (let i = 0; i < 10; i++) g.rollChest(false, 0, 6);
  for (const w of g.weapons.filter((x) => !x.evolved)) { w.level = WEAPON_MAX; g.applyChoice({ type: 'evo', id: w.id }); }
  g.computeStats();
  g.coins = g.modalQueue.length = g.pendingLevels = g.fx.texts.length = 0;
  g.hazards.s.tut = 99; g.player.hp = g.player.maxHp;
  // 道中は無い：最初のコマから、竜の現れる場面へ（雑魚も出来事も出さない。game.js の director）
  g.time = g.stageTime;
  g.hazards.gm.arrive(g.hazards);
}
