// INTENDED：自機をステージごとの「ふつうの育ち」に固定し、ボスの技をひと通り見られる速さで戦うモード（育ちの表・ステージごとの攻撃力・ボスの体力の減り方）
import { SHOP, WEAPON_IDS, WEAPON_MAX, PASSIVES, PASSIVE_IDS, MAX_WEAPONS, MAX_CHARMS, PHILOS } from './data.js';
import { MASTERY_BONUS } from './atelier.js';
import { BEAST_FIRST } from './beasts.js';
import { FORM2 } from './ouroboros.js';
import { EDGE as OROCHI } from './orochi.js';
import { EDGE as NIDHOGG } from './nidhogg.js';
import { EDGE as DRACO } from './draco.js';

// ステージごとの「ふつうの育ち」：STAGE 1 は工房ゼロ、STAGE 11 で工房が全部、そのあとは上位工房・研磨の練度・百獣（はじめの 7 体。あとの 4 体は全ステージのクリア後）が STAGE 22 までに半分育つ。
// 敵の強さ（stages.js の RUN）は、この育ちに合わせて決めてある（測る道具も、ここを使う。tools/measure/growth.mjs）
export const growthAt = (no) => (no === 1 ? 0 : no <= 11 ? Math.min(1, 0.2 + (no - 2) * 0.09) : 1 + (no - 11) / 22);
// 育ち v のときのセーブの強化の部分。0〜1：工房の割合、1〜2：全部＋研磨と百獣の割合
export function grown(v) {
  const more = Math.max(0, v - 1), jewels = {};
  Object.keys(MASTERY_BONUS).forEach((id, i, l) => { if (i < l.length * more) jewels[id] = { n: 40, best: 4, ct: 3, have: 0 }; });
  return {
    upgrades: Object.fromEntries(SHOP.map((x) => [x.id, Math.round(x.max * Math.min(1, v))])),
    upgrades2: more ? { startLv: 2, chestPlus: 1, lbUp: 1 } : {},
    jewels,
    beasts: Object.fromEntries(BEAST_FIRST.map((id) => [id, Math.round(10 * more)])),
  };
}
// INTENDED のランで、セーブの代わりに使う強化。上位工房の便利機能（オートコレクト・宝箱の自動回収）だけは、自分のものを使う
export function intendedPlan(no, save) {
  const P = grown(growthAt(no));
  for (const id of ['autoPick', 'chestAuto']) if ((save.upgrades2 || {})[id] && !(save.upgrades2Off || {})[id]) P.upgrades2[id] = save.upgrades2[id];
  return P;
}
export const INTENDED_REVIVES = 1;

// ---- ボスから開始（bossOnly）：最終ボスが出る少し前から、そこまで育った装備で始める。雑魚・経験値・フィーバーはなし（地形と仕掛け・クリスタルはそのまま）
export const bossStart = (st) => st.events.find((e) => e.type === 'boss' && e.enemy === st.finalBoss).t - (st.count ? 1.5 : 4);
// 「STG 風モード」の最大 HP の倍率：ウェポンの回復もチャームも無い分。弾が激しいので、自動プレイで倒れる回数が 1 回より少し少なくなるように合わせる（INTENDED=1 BOSS=1 STG=1 node tools/measure/stages.js 30 16）
export const STG_HP = 4.2;
// 「STG 風モード」の竜の体力の倍率 ◆。針と四角弾は最大 HP の割合で削るので、削る量と、段ごとの長さ（PACE）も合わせて伸ばす（倒すのにかかる時間が、そのまま 2 倍になる）
export const STG_FOE = 2;
// 育ち：章ごとの [レベル, チャームのレベル, ウェポン 1 つのリミットブレイクの数]。INTENDED のランで最終ボスが出たときと、同じくらいの強さにする
const RIPE = { 1: [36, 3, 0], 2: [36, 4, 0], 3: [39, 4, 1], 4: [39, 5, 3], 5: [63, 5, 9] };
// 持つものは、始めるたびに全部くじで決める。賢者の石は石 1 つだけ。経験値の入らないボス戦で何も起きないチャーム（成長）は入れない
export function ripeGear(st, main) {
  const [level, plv, lb] = RIPE[st.chapter], draw = (L, n) => { const l = [...L]; return Array.from({ length: n }, () => l.splice(Math.floor(Math.random() * l.length), 1)[0]); };
  const w = main === PHILOS.id ? [main] : draw(WEAPON_IDS, MAX_WEAPONS), p = draw(PASSIVE_IDS.filter((id) => !PASSIVES[id].per.growth), MAX_CHARMS);
  return { level, w: w.map((id) => ({ id, lv: WEAPON_MAX, evo: true, lb })), p: p.map((id) => ({ id, lv: plv })) };
}

// 敵の攻撃力の倍率（ステージの id → 倍率。省くと 1）。1 発の重さをそろえる：弾 1 つで最大 HP の 2 割ほど、予告のある大技で 2〜3 割、どんな 1 発も INTENDED_CAP まで。
// 倒れる回数（自動プレイで 1 ランに 0〜1 回）だけに合わせると、自動プレイの避けやすい弾幕のボスほど、1 発が極端に重くなる（すき間が自機と同じ幅の扇や輪は、自動なら抜けられても、人は当たる）
export const INTENDED_CAP = 0.3;
const HIT = {
  cavern: 0.85, magma: 0.65, tundra: 0.85, void: 0.65, deep: 0.75, rlyeh: 0.7, lake: 0.8, carcosa: 0.62, space: 0.65, azathoth: 0.7,
  yushu: 0.68, uzan: 0.75, sanki: 0.68, chuou: 0.6, calcinatio: 0.55, solutio: 0.58, separatio: 0.55, coniunctio: 0.6, fermentatio: 0.62, distillatio: 0.5, coagulatio: 0.42,
  otoshi: 0.7, puchai: 0.9, huisne: 0.65, gnita: 0.55, hesperis: 0.7, izumo: 0.8, hvergelmir: 0.75, patmos: 0.65,
};
// 最終ボスの体力の倍率（ブレイクが無いぶん、長くなりすぎるステージだけ）
const LONG = { azathoth: 0.6 };
// 通常のランの敵の強さ（stages.js の runPower）を、INTENDED の強さに直す
export function intendedRun(st, run) {
  return { ...run, dmg: run.dmg * (HIT[st.id] || 1), boss: { ...run.boss, [st.finalBoss]: run.boss[st.finalBoss] * (LONG[st.id] || 1) } };
}

// ボスの体力の減り方：段ごとの [段の終わりの体力（割合）, 秒数]。秒数は、技の順番がひと回りし終わるまでを実際に測った長さの 1.2 倍ほど（いちばん火力の出る組み合わせでも、1 回りは見られる。技の種類が少ない段は 2 回り）。
// これより早く削ると、そのぶんだけ減り方がゆるやかになる（止まりはしない）。削るのが遅い人には何も掛からない
const even = (...s) => s.map((t, i) => [1 - (i + 1) / s.length, t]), cut = (E, s) => s.map((t, i) => [E[i], t]);
const PACE = {
  emperor: even(26, 26, 26), konton: even(10, 10, 10, 10, 10, 10, 10), homunculus: even(22, 22, 22), piper: [[0, 13]],
  leoruber: even(42, 34), leoviridis: even(42, 34), pavo: even(42, 34), ouroboros: [[FORM2, 34], [FORM2 / 2, 26], [0, 26]],
  gehenna: even(38, 32), zmey: even(20, 16, 20), peluda: even(26, 29, 33), fafnir: even(31, 39, 43), ladon: even(21, 33, 31),
  orochi: cut(OROCHI, [18, 18, 18, 22]), nidhogg: cut(NIDHOGG, [30, 27, 28, 28]), draco: cut(DRACO, [27, 28, 28, 30, 26, 41, 28, 34]),
};
// 上に無いもの：最終ボスは 3 種類の技を前半・後半で 2 回りずつ、中ボスは 2 回りほど
const LAST = even(34, 28), MID = [[0, 18]];
const SOFT = 14;
// 段の中で、予定より早く削った分（1 段の割合）を ahead とすると、その先は 1/e^(SOFT × ahead) の速さで減る。大きな 1 発でも同じになるように、積分した形で出す。
// slow：秒数を何倍にするか。段の始まりの時刻 e.paceT0 は、段が変わったときと、途中保存から戻ったときに、今の体力から決め直す
export function paced(e, dmg, last, slow = 1) {
  const P = PACE[e.ai] || (last ? LAST : MID), x = e.hp / e.maxHp;
  let k = 0;
  while (k < P.length - 1 && x <= P[k][0] + 1e-6) k++;
  const [end, s0] = P[k], sec = s0 * slow, top = k ? P[k - 1][0] : 1, span = (top - end) * e.maxHp, lost = (top - x) * e.maxHp, now = e.openT || 0;
  if (e.paceK !== k) { e.paceK = k; e.paceT0 = now - (lost / span) * sec; }
  const plan = Math.min(1, (now - e.paceT0) / sec) * span, free = Math.max(0, plan - lost);
  if (dmg <= free) return dmg;
  const s = span / SOFT, from = Math.max(0, lost - plan) / s;
  return Math.max(1, Math.round(free + s * (Math.log(Math.exp(from) + (dmg - free) / s) - from)));
}
