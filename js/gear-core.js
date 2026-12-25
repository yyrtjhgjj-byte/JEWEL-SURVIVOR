// =====================================================================
//  アクセサリー（指輪・首飾り・耳飾り）の中身：レア度の抽選・効果・合計・泉。画面は gear.js。
//  Node の tools/test/gear-sim.js からも動かす（ここでは何も import しない）
// =====================================================================
export const GEAR_SLOTS = ['ring', 'neck', 'ear'];
export const GEAR_SLOT_NAME = { ring: '指輪', neck: '首飾り', ear: '耳飾り' };
// 金属の色。見た目だけの違い（ユーザーの指定）
export const GEAR_METALS = ['gold', 'silver'];
// 持てる数。超えた分は、レア度の低いものから泉へ落ちる
export const GEAR_MAX = 300;

// 効果：v は★5 に付く 1 つの最大。3 つの装備の分を足してから、ステータス ×（1 + 合計）にする（ユーザーの指定）
export const GEAR_FX = {
  might: { t: '攻撃力', v: 0.3 },
  critDmg: { t: 'クリティカル威力', v: 0.45 },
  crit: { t: 'クリティカル率', v: 0.3 },
  cooldown: { t: 'クールダウン短縮', v: 0.12 },
  area: { t: '攻撃範囲', v: 0.18 },
  duration: { t: '持続', v: 0.3 },
  breakUp: { t: 'ブレイク蓄積', v: 0.4 },
  maxHp: { t: '最大HP', v: 0.45 },
  taken: { t: '被ダメージ軽減', v: 0.14 },
  healUp: { t: '回復量', v: 0.45 },
  moveSpeed: { t: '移動速度', v: 0.07 },
  growth: { t: '経験値', v: 0.3 },
  greed: { t: '獲得コイン', v: 0.45 },
  luck: { t: '幸運', v: 0.4 },
};
const FX_IDS = Object.keys(GEAR_FX);
// レア度 1〜6：w 出やすさ、n 効果の数、k 値の大きさ、lo 値の下限（上限を 1 として）、drop 泉に投げたときに増える恵み
export const GEAR_RANKS = [
  { w: 40, n: 1, k: 0.2, lo: 0.55, drop: 1 },
  { w: 30, n: 2, k: 0.34, lo: 0.55, drop: 3 },
  { w: 19, n: 3, k: 0.5, lo: 0.55, drop: 10 },
  { w: 9, n: 4, k: 0.72, lo: 0.55, drop: 40 },
  { w: 2, n: 4, k: 1, lo: 0.8, drop: 200 },
  { w: 0.05, n: 5, k: 1.25, lo: 0.8, drop: 3000 },
];
// 出やすさの段：HEAT は桁ごと。幸運（ステータスの値。1 が +0%）は 2 倍ごと、泉は桁ごとに、少しだけ効く。STEP^(レア度 × 段) を重みに掛ける
const STEP = 1.2, LUCK_K = 0.2, WELL_K = 0.16;
export const gearLevel = (heat, luck = 1, well = 0) => Math.log10(1 + heat) + LUCK_K * Math.log2(Math.max(1, luck)) + WELL_K * Math.log10(1 + well / 10);
// HEAT ごとの、出るレア度の上限：[この HEAT から, ★いくつまで]。攻略の段階（低い HEAT）では、弱く、運のブレも小さくする。
// やり込むほど上が開くので、最大の強さは削らない（ユーザーの希望）
export const GEAR_GATE = [[0, 2], [10, 3], [100, 4], [1000, 5]];
export const gearCap = (heat, six = false) => { const r = GEAR_GATE.filter(([h]) => heat >= h).pop()[1]; return r === 5 && six ? 6 : r; };
// レア度ごとの確率。cap：出るレア度の上限
export function gearOdds(level, cap = 5) {
  const w = GEAR_RANKS.map((r, i) => (i >= cap ? 0 : r.w * STEP ** (i * level))), sum = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / sum);
}
// 1 個を作る。o：{ slot, metal, rank } で決め打ち（省くと抽選）
export function rollGear(gems, level, cap = 5, o = {}, rng = Math.random) {
  const pick = (a) => a[Math.min(a.length - 1, Math.floor(rng() * a.length))];
  let r = o.rank ? o.rank - 1 : 0;
  if (!o.rank) { const p = gearOdds(level, cap); let x = rng(); while (r < 5 && (x -= p[r]) >= 0) r++; while (r > 0 && !p[r]) r--; }
  const R = GEAR_RANKS[r], ids = FX_IDS.slice(), fx = [];
  for (let i = 0; i < R.n; i++) {
    const id = ids.splice(Math.floor(rng() * ids.length), 1)[0];
    fx.push([id, Math.round(GEAR_FX[id].v * R.k * (R.lo + (1 - R.lo) * rng()) * 1000) / 1000]);
  }
  return { s: o.slot || pick(GEAR_SLOTS), g: o.gem || pick(gems), m: o.metal || pick(GEAR_METALS), r: r + 1, fx };
}
// ★6 が出るようになる値段（上位工房。条件を満たすまで行そのものを出さない。ユーザーの指定）
export const GEAR6_COST = 500000000;
// 着けている分の合計。gem：使っているジュエル。同じ宝石のものは、効果が少しだけ増える（共鳴）
export const RESONANCE = 1.1;
export function gearTotal(items, gem) {
  const t = {};
  for (const it of items) if (it) for (const [k, v] of it.fx) t[k] = (t[k] || 0) + (it.g === gem ? v * RESONANCE : v);
  return t;
}
// 泉に投げる値打ちの合計
export const wellGain = (items) => items.reduce((a, it) => a + GEAR_RANKS[it.r - 1].drop, 0);
// ---------------------------------------------------------------- 並べ替えと絞り込み
// 並べ替え：by は rank（レア度）・new（新しさ）・fx（効果）。fx は選んだ順の効果で、選んだ効果を多く持つものを先に、次に 1 つ目・2 つ目…の値の順で並べる
export const viewDefault = () => ({ by: 'rank', fx: [], up: 0, f: { r: [], g: [], fx: [], need: 1, lock: 0, worn: 0 } });
export const gearVal = (it, k) => { const f = it.fx.find((x) => x[0] === k); return f ? f[1] : 0; };
export function gearSorter(v) {
  const has = (it) => v.fx.filter((k) => gearVal(it, k)).length, m = v.up ? -1 : 1;
  const late = (a, b) => b.r - a.r || b.i - a.i;
  if (v.by === 'new') return (a, b) => m * (b.i - a.i);
  if (v.by === 'fx' && v.fx.length) return (a, b) => { const h = has(b) - has(a); if (h) return h; for (const k of v.fx) { const d = gearVal(b, k) - gearVal(a, k); if (d) return m * d; } return late(a, b); };
  return (a, b) => m * (b.r - a.r) || b.i - a.i;
}
// 絞り込み：r レア度・g 宝石（どれか）、fx 効果（選んだうち need 個以上）、lock・worn は 1 が「あり」、2 が「なし」。on は着けているか
export const gearMatch = (it, f, on) => (!f.r.length || f.r.includes(it.r)) && (!f.g.length || f.g.includes(it.g)) && (!f.fx.length || f.fx.filter((k) => gearVal(it, k)).length >= Math.min(f.need, f.fx.length)) && (!f.lock || (f.lock === 1) === !!it.k) && (!f.worn || (f.worn === 1) === on);
export const filterCount = (f) => f.r.length + f.g.length + f.fx.length + (f.lock ? 1 : 0) + (f.worn ? 1 : 0);
