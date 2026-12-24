// 百獣：同じ宝石を 10 個使って動物の彫刻を召喚し、以降は 10 個ごとに強化する
import { save } from './save.js';
import { imgUrl } from './util.js';

export const BEAST_COST = 10;

// base：召喚したときの効果（クリティカル率 +10% と同じくらいの価値）、step：強化 1 回ごとに伸びる量（base の 1/10）
// shape：100×100 の座標で、台座（y 86〜）の上に立つ横向きの形。['e', 中心x, 中心y, 半径x, 半径y, 傾き°] ／ ['p', x1, y1, x2, y2, …]
// 絵はこの形を厚みのある立体にして書き出す（tools/beast-art.js）。形を変えたら書き出し直す。shape がまだ無い動物は、宝石の絵を代わりに出す
export const BEASTS = {
  ruby: {
    name: 'ニホンウサギ', stat: 'might', base: 0.15, step: 0.015,
    shape: [
      ['e', 44, 68, 23, 17, 0],
      ['e', 36, 74, 17, 12, 0],
      ['e', 22, 64, 6, 6, 0],
      ['e', 66, 46, 13, 11, -15],
      ['e', 76, 50, 6, 5, 0],
      ['p', 58, 38, 55, 16, 57, 7, 62, 8, 66, 36],
      ['p', 64, 37, 67, 16, 71, 9, 76, 12, 72, 38],
      ['e', 64, 82, 8, 4, 0],
      ['e', 38, 84, 17, 3, 0],
    ],
  },
  sapphire: {
    name: 'キャバリア', stat: 'growth', base: 0.2, step: 0.02,
    shape: [
      ['p', 34, 86, 32, 66, 40, 52, 56, 50, 62, 62, 64, 86],
      ['e', 38, 76, 12, 11, 0],
      ['e', 60, 38, 12, 11, 0],
      ['e', 71, 44, 8, 5, 0],
      ['p', 50, 32, 56, 31, 59, 56, 50, 59, 45, 48],
      ['p', 56, 64, 62, 64, 63, 86, 56, 86],
      ['p', 31, 74, 20, 70, 21, 65, 33, 69],
      ['e', 60, 85, 7, 2.5, 0],
    ],
  },
  garnet: {
    name: 'ペルシャ', stat: 'hpMul', base: 0.25, step: 0.025,
    shape: [
      ['e', 46, 70, 20, 16, 0],
      ['e', 58, 64, 11, 14, 0],
      ['e', 60, 44, 14, 12, 0],
      ['e', 60, 51, 15, 6, 0],
      ['p', 49, 37, 49, 27, 57, 33],
      ['p', 63, 33, 71, 27, 71, 38],
      ['e', 25, 79, 13, 6, -15],
      ['e', 57, 84, 9, 3, 0],
    ],
  },
  labradorite: {
    name: 'ポーラベア', stat: 'critDmg', base: 0.4, step: 0.04,
    shape: [
      ['e', 46, 58, 26, 15, 0],
      ['e', 26, 57, 10, 12, 0],
      ['p', 60, 48, 70, 45, 74, 60, 62, 66],
      ['p', 66, 50, 70, 44, 80, 44, 90, 52, 88, 58, 74, 60],
      ['e', 71, 43, 3, 3, 0],
      ['p', 24, 62, 33, 62, 32, 86, 23, 86],
      ['p', 38, 66, 45, 66, 45, 86, 38, 86],
      ['p', 54, 64, 61, 64, 62, 86, 55, 86],
      ['p', 64, 60, 71, 60, 72, 86, 65, 86],
    ],
  },
  angelite: {
    name: 'アルパカ', stat: 'healUp', base: 0.3, step: 0.03,
    shape: [
      ['e', 42, 54, 20, 12, 0],
      ['p', 55, 54, 57, 24, 68, 22, 67, 54],
      ['e', 66, 20, 7, 6, 0],
      ['e', 72, 23, 5, 4, 0],
      ['e', 62, 14, 5, 4, 0],
      ['p', 61, 16, 60, 6, 65, 13],
      ['p', 66, 14, 68, 5, 70, 14],
      ['p', 28, 58, 33, 58, 33, 86, 28, 86],
      ['p', 36, 60, 41, 60, 41, 86, 36, 86],
      ['p', 46, 60, 51, 60, 51, 86, 46, 86],
      ['p', 54, 58, 59, 58, 59, 86, 54, 86],
      ['e', 22, 50, 4, 6, 0],
    ],
  },
  peridot: {
    name: 'パピヨン', stat: 'moveSpeed', base: 0.1, step: 0.01,
    shape: [
      ['e', 50, 70, 14, 16, 0],
      ['e', 50, 45, 10, 9, 0],
      ['e', 50, 53, 5, 4, 0],
      ['p', 46, 41, 24, 20, 28, 40, 42, 49],
      ['p', 54, 41, 76, 20, 72, 40, 58, 49],
      ['p', 42, 72, 47, 72, 47, 86, 42, 86],
      ['p', 53, 72, 58, 72, 58, 86, 53, 86],
      ['e', 66, 64, 6, 11, 30],
      ['e', 50, 85, 14, 2.5, 0],
    ],
  },
  diamond: {
    name: 'マンチカン', stat: 'crit', base: 0.1, step: 0.01,
    shape: [
      ['e', 48, 74, 25, 9, 0],
      ['e', 76, 64, 10, 9, 0],
      ['p', 69, 58, 70, 47, 77, 55],
      ['p', 78, 55, 85, 47, 85, 60],
      ['p', 28, 78, 34, 78, 34, 86, 28, 86],
      ['p', 37, 79, 42, 79, 42, 86, 37, 86],
      ['p', 57, 79, 62, 79, 62, 86, 57, 86],
      ['p', 65, 77, 71, 77, 71, 86, 65, 86],
      ['p', 25, 71, 14, 58, 12, 48, 16, 47, 19, 57, 29, 68],
    ],
  },
  // 守り：火力は百獣でどこまでも伸びるので、守りも上限なしで伸びるようにする。
  // ward：受けるダメージを 1 + ward で割る（いくら育っても 0 にはならない）。endure：倒れるはずの 1 発を HP 1 で耐える（ENDURE_CD ÷ endure 秒に 1 回）
  pectolite: { name: 'ホッキョクギツネ', stat: 'ward', base: 0.25, step: 0.025 },
  rhodochrosite: { name: 'エゾヒグマ', stat: 'endure', base: 1, step: 0.03 },
  coral: { name: 'レッドタビー', stat: 'greed', base: 0.2, step: 0.02 },
};
export const BEAST_IDS = Object.keys(BEASTS);
// 彫刻の絵がある動物
export const BEAST_ART = BEAST_IDS.filter((id) => BEASTS[id].shape);
const ENDURE_CD = 90;
export const endureCd = (v) => ENDURE_CD / v;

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
// どれか 1 体でも召喚できるか（召喚したものがあれば、宝石を使ったあとでもそのまま）。百獣の画面が開く条件（stages.js の GATES）
export const canBeast = (s) => BEAST_IDS.some((id) => ((s.beasts || {})[id] || 0) > 0 || (((s.jewels || {})[id] || {}).have || 0) >= BEAST_COST);
// 召喚（Lv0→1）と強化（Lv+1）。宝石が足りなければ false
export function raiseBeast(id) {
  const r = save.jewels[id];
  if (!r || (r.have || 0) < BEAST_COST) return false;
  r.have -= BEAST_COST;
  save.beasts = save.beasts || {};
  save.beasts[id] = beastLevel(id) + 1;
  return true;
}
// 全体のボーナス（game.js の computeStats から使う）
export function beastStats() {
  const s = {};
  let n = 0;
  for (const id of BEAST_IDS) {
    const v = beastValue(id);
    if (!v) continue;
    s[BEASTS[id].stat] = (s[BEASTS[id].stat] || 0) + v;
    n++;
  }
  // 召喚した種類の数だけ与ダメージ +1%
  if (n) s.dmgUp = (s.dmgUp || 0) + 0.01 * n;
  return s;
}

// ---------------------------------------------------------------- 彫刻の絵
// 型（shape）を立体にふくらませた宝石の置物を、光線追跡で書き出した画像（tools/beast-art.js・tools/test/gem-bake.js）
export function beastIcon(id) {
  return imgUrl(BEASTS[id].shape ? `img/beasts/${id}.webp` : `img/gems/${id}.webp`);
}
