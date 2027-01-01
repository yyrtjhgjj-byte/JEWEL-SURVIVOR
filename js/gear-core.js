// アクセサリー（指輪・首飾り・耳飾り）の中身：レア度の抽選・効果・合計・泉。画面は gear.js。
// Node の tools/measure/gear.js からも動かす（ここでは何も import しない）
export const GEAR_SLOTS = ['ring', 'neck', 'ear'];
export const GEAR_SLOT_NAME = { ring: '指輪', neck: '首飾り', ear: '耳飾り' };
// 金属の色。見た目だけの違い（ユーザーの指定）
const GEAR_METALS = ['gold', 'silver'];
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
  // off：もう出ない（ユーザーの指定）。前に手に入れた分の効果はそのまま
  moveSpeed: { t: '移動速度', v: 0.07, off: true },
  growth: { t: '経験値', v: 0.3 },
  greed: { t: '獲得コイン', v: 0.45 },
  luck: { t: '幸運', v: 0.4 },
};
const FX_IDS = Object.keys(GEAR_FX).filter((k) => !GEAR_FX[k].off);
// レア度 1〜6 と、極上（7。抽選では出ない。呼んだ竜のごほうびだけで、値は必ず最大）：w 出やすさ、n 効果の数、k 値の大きさ、lo 値の下限（上限を 1 として）、drop 泉に投げたときに増える恵み
const GEAR_RANKS = [
  { w: 40, n: 1, k: 0.2, lo: 0.55, drop: 1 },
  { w: 30, n: 2, k: 0.34, lo: 0.55, drop: 3 },
  { w: 19, n: 3, k: 0.5, lo: 0.55, drop: 10 },
  { w: 9, n: 4, k: 0.72, lo: 0.55, drop: 40 },
  { w: 2, n: 4, k: 1, lo: 0.8, drop: 200 },
  { w: 0.05, n: 5, k: 1.25, lo: 0.8, drop: 3000 },
  { w: 0, n: 5, k: 1.25, lo: 1, drop: 3000 },
];
// 出やすさの段：HEAT は桁ごと。幸運（ステータスの値。1 が +0%）は 2 倍ごと、泉は桁ごと。幸運 +140% と泉の恵み 1 万の両方で、★6 が 3 倍ほど出やすくなる強さ（ユーザーが選んだ値）。STEP^(レア度 × 段) を重みに掛ける
const STEP = 1.2, LUCK_K = 0.8, WELL_K = 0.5;
export const gearLevel = (heat, luck = 1, well = 0) => Math.log10(1 + heat) + LUCK_K * Math.log2(Math.max(1, luck)) + WELL_K * Math.log10(1 + well / 10);
// HEAT ごとの、出るレア度の上限：[この HEAT から, ★いくつまで]。攻略の段階（低い HEAT）では、弱く、運のブレも小さくする。
// やり込むほど上が開くので、最大の強さは削らない（ユーザーの希望）
export const GEAR_GATE = [[0, 2], [10, 3], [100, 4], [1000, 5]];
export const gearCap = (heat, six = false) => { const r = GEAR_GATE.filter(([h]) => heat >= h).pop()[1]; return r === 5 && six ? 6 : r; };
// レア度ごとの確率。cap・low：出るレア度の上限と下限
export function gearOdds(level, cap = 5, low = 1) {
  const w = GEAR_RANKS.map((r, i) => (i >= cap || i + 1 < low ? 0 : r.w * STEP ** (i * level))), sum = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / sum);
}
// 1 個を作る。o：{ slot, metal, rank } で決め打ち（省くと抽選）、low は出るレア度の下限
export function rollGear(gems, level, cap = 5, o = {}, rng = Math.random) {
  const pick = (a) => a[Math.min(a.length - 1, Math.floor(rng() * a.length))];
  let r = o.rank ? o.rank - 1 : 0;
  if (!o.rank) { const p = gearOdds(level, cap, o.low); let x = rng(); while (r < 5 && (x -= p[r]) >= 0) r++; while (r > 0 && !p[r]) r--; }
  const R = GEAR_RANKS[r], ids = FX_IDS.slice(), fx = [];
  for (let i = 0; i < R.n; i++) {
    const id = ids.splice(Math.floor(rng() * ids.length), 1)[0];
    fx.push([id, Math.round(GEAR_FX[id].v * R.k * (R.lo + (1 - R.lo) * rng()) * 1000) / 1000]);
  }
  return { s: o.slot || pick(GEAR_SLOTS), g: o.gem || pick(gems), m: o.metal || pick(GEAR_METALS), r: r + 1, fx };
}
// ★6 が出るようになる値段（上位工房。条件を満たすまで行そのものを出さない。ユーザーの指定）
export const GEAR6_COST = 500000000;
// 祈願（泉にコインを投げるガチャ。画面は gear.js）：★low 以上だけが出る。出やすさは、いちばん高い HEAT の宝箱と同じ（泉の恵みも効く）。
// n 回数、cost 値段（まとめるほど安い）、sure そのうち k 個（省くと 1 個）はこのレア度以上に確定（残りはふつうに引く）。
// 値段は、育ちきった人が HEAT の上限で遊んだとき、1 ランのコインで、そのランで手に入る数と同じくらい引ける額
export const WISH = { heat: 99999, low: 3, pulls: [{ n: 1, cost: 1e9 }, { n: 10, cost: 9e9, sure: 5 }, { n: 100, cost: 85e9, sure: 6 }, { n: 1000, cost: 800e9, sure: 6, k: 10 }] };
export const wishOdds = (well, cap) => gearOdds(gearLevel(WISH.heat, 1, well), cap, WISH.low);
export const wishRoll = (gems, b, well, cap, rng) => Array.from({ length: b.n }, (_, i) => rollGear(gems, gearLevel(WISH.heat, 1, well), cap, { low: b.sure && i < (b.k || 1) ? Math.min(b.sure, cap) : WISH.low }, rng));
// 着けている分の合計。gem：使っているジュエル。同じ宝石のものは、効果が少しだけ増える（共鳴）
export const RESONANCE = 1.1;
export function gearTotal(items, gem) {
  const t = {};
  for (const it of items) if (it) for (const [k, v] of it.fx) t[k] = (t[k] || 0) + (it.g === gem ? v * RESONANCE : v);
  return t;
}
// ★6 の存在がわかる条件：★5 を、部位を問わず合わせて FIVE_NEED 個手に入れた（部位ごとの数にすると、偏ったときにいつまでも開かない。ユーザーの指定）
export const FIVE_NEED = 40;
export const fiveDone = (G) => GEAR_SLOTS.reduce((a, s) => a + (((G || {}).five || {})[s] || 0), 0) >= FIVE_NEED;
// これまでに手に入れた★6 の数（子竜の卵の条件）。数え始める前のセーブは、いま持っている分から
export const sixGot = (G) => Math.max((G || {}).n6 || 0, ((G || {}).list || []).filter((x) => x.r === 6).length);
// 着けているもの。G：save.gear（まだ無ければ undefined）
export const wornOf = (G) => (G && Array.isArray(G.list) ? GEAR_SLOTS.map((s) => G.list.find((x) => x.i === (G.on || {})[s])).filter(Boolean) : []);
// 第5章の竜の討伐（ユーザーの指定）：倒すと winGear(HEAT) 個もらえる（HEAT 0〜9 で WIN_GEAR 個、桁が 1 つ増えるごとに 1 個多い）。この分は、1 個につき WIN_ROLLS 回引いて良いほうになる。
// 倒せずに終わると（死亡・リタイア・中断の精算）、そのランで手に入れた分の半分（端数は残す）を失う
export const WIN_GEAR = 3, WIN_ROLLS = 2;
export const winGear = (heat) => WIN_GEAR + String(Math.floor(heat)).length - 1;
export const bestGear = (n, roll) => Array.from({ length: n }, roll).reduce((a, b) => (b.r > a.r ? b : a));
export function loseHalf(items, rng = Math.random) {
  const pool = items.slice(), lost = [];
  while (lost.length < Math.floor(items.length / 2)) lost.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return { kept: pool, lost };
}
// マイセット：{ t 名前, on 部位 → 番号 } の並び（G.sets）。入っているものは、鍵をかけたものと同じく泉に落ちない
export const SET_MAX = 20;
export const setIds = (G) => new Set((G.sets || []).flatMap((x) => Object.values(x.on)));
export const sameOn = (a, b) => GEAR_SLOTS.every((s) => (a[s] || 0) === (b[s] || 0));
// 合計 t を、ラン中のステータス s に掛ける（ステータス ×（1 + 合計））。上限で頭打ちにする前に呼ぶ（超えた分が攻撃力に変わるように）
export function gearApply(s, t) {
  // 1 を基準にした倍率のステータス
  for (const k of ['maxHp', 'area', 'duration', 'moveSpeed', 'growth', 'greed', 'luck', 'crit']) if (t[k]) s[k] *= 1 + t[k];
  // 0 を基準に「+X%」で持っているもの：倍率に直してから掛ける
  for (const k of ['critDmg', 'breakUp', 'healUp']) if (t[k]) s[k] = (1 + (s[k] || 0)) * (1 + t[k]) - 1;
  // 減らす側：クールダウンの長さと、受けるダメージ
  if (t.cooldown) s.cooldown *= 1 - t.cooldown;
  if (t.taken) s.guard = 1 - (1 - (s.guard || 0)) * (1 - t.taken);
}
// ステータスの上限。超えた分を合わせて返す（攻撃力に変わる）。攻撃範囲の上限は、秘宝で波打つので game.js の applyArea が見る
export function gearCaps(s) {
  let over = 0;
  if (s.cooldown < 0.35) { over += 0.35 - s.cooldown; s.cooldown = 0.35; }
  if (s.guard > 0.6) { over += s.guard - 0.6; s.guard = 0.6; }
  if (s.crit > 1) { over += s.crit - 1; s.crit = 1; }
  return over;
}
// レア度の色（style.css の .r1〜.r7 と同じ）
export const GEAR_COLORS = ['#8d93a8', '#6fdca0', '#6fb8ff', '#c38bff', '#f0c252', '#ff5d68', '#eaf2ff'];
// 2 つの人生のアクセサリーを合わせる（転生の合流）。N の番号は P の続きに振り直す。着けているものと画面の設定は N を優先。
// 返す back は、★6 の解放を両方で買っていたときに戻すコイン
export function mergeGear(P, N) {
  const has = (g) => g && Array.isArray(g.list) && g.n > 0;
  if (!has(P) || !has(N)) { const g = has(N) ? N : has(P) ? P : null; return { gear: g && JSON.parse(JSON.stringify(g)), back: 0 }; }
  const a = JSON.parse(JSON.stringify(P)), b = JSON.parse(JSON.stringify(N)), d = a.n, num = (v) => (typeof v === 'number' ? v : 0);
  const map = (o, f) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, f(v)]));
  for (const x of b.list) x.i += d;
  const g = { ...b, n: d + b.n, list: [...a.list, ...b.list], on: { ...a.on, ...map(b.on, (v) => v + d) }, seen: { ...a.seen, ...map(b.seen, (v) => v + d) }, well: num(a.well) + num(b.well), five: { ...a.five } };
  g.sets = [...(b.sets || []).map((x) => ({ ...x, on: map(x.on, (v) => v + d) })), ...(a.sets || [])];
  for (const k in b.five || {}) g.five[k] = num(g.five[k]) + num(b.five[k]);
  if (a.six) g.six = true;
  g.top = Math.max(num(a.top), num(b.top));
  g.n6 = sixGot(a) + sixGot(b);
  const cut = trimGear(g);
  g.tossed = num(a.tossed) + num(b.tossed) + cut.length;
  g.well += wellGain(cut);
  return { gear: g, back: a.six && b.six ? GEAR6_COST : 0 };
}
// 持てる数を超えた分を、レア度の低いものから外して返す（着けているもの・鍵をかけたもの・マイセットに入っているものは残す）
export function trimGear(g) {
  if (g.list.length <= GEAR_MAX) return [];
  const kept = setIds(g), out = g.list.filter((x) => !x.k && g.on[x.s] !== x.i && !kept.has(x.i)).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, g.list.length - GEAR_MAX), gone = new Set(out.map((x) => x.i));
  g.list = g.list.filter((x) => !gone.has(x.i));
  return out;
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
