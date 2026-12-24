// 百獣：同じ宝石を 10 個使って動物の彫刻を召喚し、以降は 10 個ごとに強化する
import { save } from './save.js';
import { imgUrl } from './util.js';

export const BEAST_COST = 10;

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
  coral: { name: 'レッドタビー', stat: 'greed', base: 0.2, step: 0.02, late: true },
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
export function beastLevel(id) {
  return (save.beasts && save.beasts[id]) || 0;
}
export function beastValue(id, lv = beastLevel(id)) {
  const b = BEASTS[id];
  return lv ? b.base + b.step * (lv - 1) : 0;
}
// 実際に使う値：調節できる動物（set）は、選んだ値まで下げる（選んでいなければ最大）
export function beastUse(id) {
  const v = beastValue(id), s = (save.beastSet || {})[id];
  return BEASTS[id].set && s !== undefined ? Math.min(v, s) : v;
}
// どれか 1 体でも召喚できるか（召喚したものがあれば、宝石を使ったあとでもそのまま）。百獣の画面が開く条件（stages.js の GATES）
export const canBeast = (s, late) => BEAST_IDS.some((id) => ((s.beasts || {})[id] || 0) > 0 || ((late || !BEASTS[id].late) && (((s.jewels || {})[id] || {}).have || 0) >= BEAST_COST));
// 一度に上げるレベルの数：BEAST_BULK を超えたら、持っている宝石の分だけまとめて（ユーザーの指定）。足りなければ 0
export const BEAST_BULK = 30;
export function beastSteps(id) {
  const n = Math.floor(jewelStock(id) / BEAST_COST);
  return beastLevel(id) > BEAST_BULK ? n : Math.min(1, n);
}
// 召喚（Lv0→1）と強化。宝石が足りなければ false
export function raiseBeast(id) {
  const k = beastSteps(id);
  if (!k) return false;
  save.jewels[id].have -= BEAST_COST * k;
  save.beasts = save.beasts || {};
  save.beasts[id] = beastLevel(id) + k;
  return true;
}
// 全体のボーナス（game.js の computeStats から使う）
export function beastStats() {
  const s = {};
  let n = 0;
  for (const id of BEAST_IDS) {
    if (!beastLevel(id)) continue;
    const v = beastUse(id);
    s[BEASTS[id].stat] = (s[BEASTS[id].stat] || 0) + v;
    n++;
  }
  // 召喚した種類の数だけ与ダメージ +1%
  if (n) s.dmgUp = (s.dmgUp || 0) + 0.01 * n;
  return s;
}

// 彫刻の絵
export const beastIcon = (id) => imgUrl(`img/beasts/${id}.webp`);
