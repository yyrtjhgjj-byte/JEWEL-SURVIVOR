// 百獣：同じ宝石で動物の彫刻を召喚し、同じ宝石で強化する
import { save } from './save.js';
import { imgUrl } from './util.js';

// 1 レベル上げるのに要る宝石の数：召喚は BEAST_COST、BEAST_STAGE レベルごとに 2 倍（ユーザーの指定）。強くなるほどコインも
// 宝石も増えるので、足し算の値上げでは追い抜かれて止まらない
export const BEAST_COST = 10, BEAST_STAGE = 50;
export const beastCost = (lv) => BEAST_COST * 2 ** Math.floor(lv / BEAST_STAGE);

// base：召喚したときの効果（クリティカル率 +10% と同じくらいの価値）、step：強化 1 回ごとに伸びる量（base の 1/10）
// 絵（img/beasts/id.webp）は、tools/beast-shapes.js の輪郭に切り出した石を tools/beast-art.js で書き出したもの
// late：全ステージをクリアしてから現れる（stages.js の beastIds。ユーザーの指定）。はじめの 7 体は、STAGE 12 から先の強さを決めたときにいた百獣
export const BEASTS = {
  ruby: { name: 'ニホンウサギ', stat: 'might', base: 0.15, step: 0.015 },
  sapphire: { name: 'キャバリア', stat: 'growth', base: 0.2, step: 0.02 },
  garnet: { name: 'ペルシャ', stat: 'hpMul', base: 0.25, step: 0.025 },
  labradorite: { name: 'ポーラベア', stat: 'critDmg', base: 0.4, step: 0.04 },
  angelite: { name: 'アルパカ', stat: 'healUp', base: 0.3, step: 0.03 },
  // 速すぎると操作できなくなるので、伸びは半分。set：使う値を自由に下げられる（save.beastSet。ユーザーの指定）
  peridot: { name: 'パピヨン', stat: 'moveSpeed', base: 0.1, step: 0.005, set: true },
  diamond: { name: 'マンチカン', stat: 'crit', base: 0.1, step: 0.01 },
  // 守り：火力は百獣でどこまでも伸びるので、守りも上限なしで伸びるようにする。受けるダメージを 1 + ward で割る（いくら育っても 0 にはならない）
  pectolite: { name: 'ホッキョクギツネ', stat: 'ward', base: 0.25, step: 0.025, late: true },
  // 即死だけを防ぐ：1 発で受けるダメージの上限（下の hitCap）。伸びは小さめ（ユーザーの指定）
  rhodochrosite: { name: 'エゾヒグマ', stat: 'hitCap', base: 1, step: 0.02, late: true },
  // コインが増えるほど宝石も増えて、ほかの百獣まで一緒に伸びるので、伸びは半分
  coral: { name: 'レッドタビー', stat: 'greed', base: 0.2, step: 0.01, late: true },
  // ブレイクは、ダウンのあとに必ず間が空く（game.js の BREAK_LOCK）ので、上限なしで伸ばしても壊れない
  obsidian: { name: 'メイクーン', stat: 'breakUp', base: 0.2, step: 0.02, late: true },
};
export const BEAST_IDS = Object.keys(BEASTS);
export const BEAST_FIRST = BEAST_IDS.filter((id) => !BEASTS[id].late);
// 1 発で受けるダメージの上限（最大 HP の割合）。Lv1 で 80%、育つほど 40% に近づく。0（召喚していない）なら上限なし
export const hitCap = (v) => (v ? 0.4 + 0.4 / v : Infinity);

// 宝石の所持数（研磨・落札で +1、召喚・強化で使う）
export function jewelStock(id) {
  const r = save.jewels[id];
  return r ? r.have || 0 : 0;
}
export function beastLevel(id, from = save) {
  return (from.beasts && from.beasts[id]) || 0;
}
export function beastValue(id, lv = beastLevel(id)) {
  const b = BEASTS[id];
  return lv ? b.base + b.step * (lv - 1) : 0;
}
// 実際に使う値：調節できる動物（set）は、選んだ値まで下げる（選んでいなければ最大）
export function beastUse(id, from = save) {
  const v = beastValue(id, beastLevel(id, from)), s = (from.beastSet || {})[id];
  return BEASTS[id].set && s !== undefined ? Math.min(v, s) : v;
}
// どれか 1 体でも召喚できるか（召喚したものがあれば、宝石を使ったあとでもそのまま）。百獣の画面が開く条件（stages.js の GATES）
export const canBeast = (s, late) => BEAST_IDS.some((id) => ((s.beasts || {})[id] || 0) > 0 || ((late || !BEASTS[id].late) && (((s.jewels || {})[id] || {}).have || 0) >= BEAST_COST));
// 一度に上げるレベルの数：BEAST_BULK を超えたら、持っている宝石の分だけまとめて（ユーザーの指定）。足りなければ 0
export const BEAST_BULK = 30;
export function beastSteps(id) {
  const lv = beastLevel(id), max = lv > BEAST_BULK ? Infinity : 1;
  let n = jewelStock(id), k = 0;
  // 同じ値段の間（BEAST_STAGE レベルぶん）をまとめて数える
  while (k < max) {
    const c = beastCost(lv + k), room = Math.min(max - k, BEAST_STAGE - ((lv + k) % BEAST_STAGE)), m = Math.min(room, Math.floor(n / c));
    k += m;
    n -= m * c;
    if (m < room) break;
  }
  return k;
}
// 今のレベルから k 上げるのに要る宝石の数
export function beastPrice(id, k) {
  let c = 0;
  for (let i = 0; i < k; i++) c += beastCost(beastLevel(id) + i);
  return c;
}
// これまでに使った宝石の数（転生の合流で戻す分）。記録（save.beastPaid）が無いのは、どのレベルも 10 個だったころの百獣
export const beastPaid = (s, id) => {
  const p = (s.beastPaid || {})[id];
  return typeof p === 'number' ? p : ((s.beasts || {})[id] || 0) * BEAST_COST;
};
// どのレベルも 10 個だったころに育てた百獣を、使った宝石の数から今の値段で数え直す。余りは所持数に戻す（ユーザーの希望。
// 1 つのセーブに 1 回だけ。main.js の migrateSave と rebirth.js の mergeLives から）
export function recountBeasts(s) {
  for (const id of Object.keys(s.beasts || {})) {
    let left = beastPaid(s, id), lv = 0;
    const paid = left;
    while (left >= beastCost(lv)) left -= beastCost(lv++);
    if (!lv) continue;
    s.beasts[id] = lv;
    (s.beastPaid || (s.beastPaid = {}))[id] = paid - left;
    const J = s.jewels || (s.jewels = {}), r = J[id] || (J[id] = { n: 0, best: -1, ct: 0, have: 0 });
    r.have = (r.have || 0) + left;
  }
}
// 召喚（Lv0→1）と強化。宝石が足りなければ false
export function raiseBeast(id) {
  const k = beastSteps(id);
  if (!k) return false;
  const c = beastPrice(id, k);
  (save.beastPaid || (save.beastPaid = {}))[id] = beastPaid(save, id) + c;
  save.jewels[id].have -= c;
  save.beasts = save.beasts || {};
  save.beasts[id] = beastLevel(id) + k;
  return true;
}
// 全体のボーナス（game.js の computeStats から使う）
export function beastStats(from = save) {
  const s = {};
  let n = 0;
  for (const id of BEAST_IDS) {
    if (!beastLevel(id, from)) continue;
    const v = beastUse(id, from);
    s[BEASTS[id].stat] = (s[BEASTS[id].stat] || 0) + v;
    n++;
  }
  // 召喚した種類の数だけ与ダメージ +1%
  if (n) s.dmgUp = (s.dmgUp || 0) + 0.01 * n;
  return s;
}

// 彫刻の絵
export const beastIcon = (id) => imgUrl(`img/beasts/${id}.webp`);
