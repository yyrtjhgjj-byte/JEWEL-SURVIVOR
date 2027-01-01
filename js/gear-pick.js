// おまかせ編成：手持ちのアクセサリーから、重視するもの（攻撃・生存・コイン・幸運）ごとに 3 つを選ぶ。画面は gear.js の pickSheet
// 組み合わせを式で点数にする（best）。攻撃は、上位を試し斬り（trial：見えないトレーニングで木人を殴る）でも比べ、両方の点を掛けて決める
// （式は、ウェポンごとの効き方の違いを知らない。試し斬りは、僅差だと 3% ほどぶれる）。
// 選んでいるジュエル・秘宝・ステージ・HEAT で見る。式と試し斬りが実戦の順番に合うかは、tools/measure/pick.js で確かめる
import { save } from './save.js';
import { audio } from './audio.js';
import { isRed, setRed } from './red.js';
import { Game } from './game.js';
import { CHARACTERS, CHAR_IDS, PHILOS, WEAPON_IDS, WEAPON_MAX, MAX_WEAPONS, AREA_CAP, areaEff, CRIT_MUL } from './data.js';
import { STAGES, STAGE_BY_ID, heatTop } from './stages.js';
import { GEAR_SLOTS, gearTotal, gearApply, gearCaps } from './gear-core.js';
import { whelpAt } from './whelp.js';

// 描かないゲームに渡すもの：キャンバスの代わりと、何もしない画面の窓口
const NO_CANVAS = { width: 0, height: 0, getContext: () => null }, NO_HOOKS = new Proxy({}, { get: () => () => {} });
// 裏でゲームを動かす間だけ、着けているものを on にする。音は鳴らさず、乱数は毎回同じ並び（音の間引きは実時間を見るので、通すと並びがずれる）。
// 見た記録・攻撃の色も、終わったら必ず元に戻す
function hidden(on, fn) {
  const G = save.gear || {}, was = G.on, ready = audio.ready, red = isRed(), rnd = Math.random;
  const seen = ['weapons', 'passives', 'evos', 'enemies'].map((k) => [k, { ...save.seen[k] }]);
  let sd = 20270101;
  try {
    G.on = on; audio.ready = false; audio.throttle = () => false; Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
    return fn();
  } finally {
    G.on = was; audio.ready = ready; delete audio.throttle; Math.random = rnd;
    for (const [k, v] of seen) save.seen[k] = v;
    setRed(red);
  }
}
const arts = () => ({ artifact: save.artSel || null, artifact2: save.artSel2 || null });
// 試し斬りの条件は、竜との実戦といちばん順番が合ったもの（tools/measure/pick.js）：育ちきったウェポンで、輪を描いて動きながら木人と戦う。
// ウェポンは、選んだジュエルのものと定番の 3 本（1 本だけだと、そのウェポンのくせに引きずられる）。賢者の石は石 1 つで、全ウェポンにひととおり変わるまで。
// チャームは火力の 4 つを半分のレベルで（最大で持つと、クールダウンが上限に届いて、短縮の付いたアクセサリーが弱く見える。実戦では持たない回もある）
const CHARMS = { topaz: 2, iolite: 2, nephrite: 1, milkyquartz: 2 }, OTHERS = ['sapphire', 'diamond', 'kyanite', 'labradorite'];
function dojo() {
  const own = CHARACTERS[save.selected].weapon, stone = own === PHILOS.id;
  const w = (stone ? [own] : [own, ...OTHERS.filter((id) => id !== own)].slice(0, MAX_WEAPONS)).map((id) => ({ id, lv: WEAPON_MAX, evo: true, lb: stone ? 30 : 10 }));
  const g = new Game(NO_CANVAS, NO_HOOKS, { charId: save.selected, stageId: STAGES[0].id, noRender: true, ...arts(), train: { target: 'dummy', stage: 1, inf: true, noBreak: true, w, p: Object.entries(CHARMS).map(([id, lv]) => ({ id, lv })) } });
  g.state = 'play';
  return { g, sec: stone ? PHILOS.span * WEAPON_IDS.length : 24 };
}
// on を着けて与えたダメージの合計。ボスの HP は自機の強さに少し連動するので（game.js の adapt）、その分を割り引く
export const trial = (on) => hidden(on, () => {
  const { g, sec } = dojo();
  for (let i = 0; i < sec * 60; i++) { g.input.x = Math.cos(i / 55); g.input.y = Math.sin(i / 55); g.update(1 / 60); }
  return g.totalDmg / g.adapt();
});

// いま選んでいるステージと HEAT
export function pickPlace() {
  const st = STAGE_BY_ID[save.selectedStage], stage = st && st.finalBoss ? st : STAGES[0];
  return { stage, heat: Math.min((save.heatSels || {})[stage.id] ?? 0, heatTop((save.stages || {})[stage.id])) };
}
// 何も着けていないときのステータス（s）と、そのステージの最終ボスの 1 発を受けたときに減る HP（bite）
function bare() {
  const { stage, heat } = pickPlace();
  return hidden({}, () => {
    const s = { ...dojo().g.stats }, g = new Game(NO_CANVAS, NO_HOOKS, { charId: save.selected, stageId: stage.id, heat, noRender: true, ...arts() });
    g.time = (stage.events.find((e) => e.enemy === stage.finalBoss) || { t: stage.time }).t;
    const dmg = g.spawnEnemy(stage.finalBoss, 900, 0).dmg;
    return { s, bite: (t) => { g.stats = t; g.player.maxHp = t.maxHp; return g.cut(dmg); } };
  });
}
// 3 つの合計 t を着けたときのステータス。上限を超えた分は攻撃力に変わる（game.js の computeStats と同じ）
function wear(b, t) {
  const s = { ...b, ...b.capIn, area: b.areaIn };
  gearApply(s, t);
  let over = gearCaps(s);
  if (s.area > AREA_CAP) { over += (s.area - AREA_CAP) * 0.2; s.area = AREA_CAP; }
  s.might = b.mightOut * (1 + (t.might || 0)) * (b.mightIn + over);
  return s;
}
// 点の付け方。火力の重みは、竜との実戦に合わせたもの（tools/measure/pick.js。範囲と持続は、効き方がウェポンで違うので控えめに数える）。
// コインは、幸運で落ちやすくなる分も数える（獲得コインだけを伸ばすより稼げる）。
// 生存は、倒れるまでの発数。同じ発数なら火力の高いほう（HEAT が高く、どの 1 発も上限に当たるときは、早く倒すのがいちばん安全）。
// どれも、ほぼ同じ点なら、ほかの値打ちが高いほうを取る
const power = (s) => (s.might * (1 + s.crit * (CRIT_MUL * (1 + (s.critDmg || 0)) - 1)) * areaEff(s.area) ** 0.3 * s.duration ** 0.05) / s.cooldown ** 0.6;
const fireOf = (s) => power(s) * (1 + (s.dmgUp || 0)) * (1 + 0.25 * (s.amount || 0)), bodyOf = (s) => (s.maxHp * (1 + (s.ward || 0))) / (1 - (s.guard || 0));
const earn = (s, b) => s.greed * (0.6 + (0.4 * s.luck) / b.s.luck);
const hitsOf = (s, b) => Math.ceil(s.maxHp / b.bite(s));
const SCORE = {
  atk: (s, b) => power(s) * earn(s, b) ** 0.002,
  life: (s, b) => { const p = power(s); return hitsOf(s, b) + (0.99 * p) / (p + power(b.s)); },
  coin: (s, b) => earn(s, b) * power(s) ** 0.005,
  luck: (s, b) => s.luck * earn(s, b) ** 0.03,
};
// 部位ごとに、1 つだけ着けたときの点が高い KEEP 個（生存は、火力の高いものも残す）の全部の組み合わせ。点の高い順に n 組
const KEEP = 16;
function best(k, b, list, n) {
  const f = (items, key = k) => SCORE[key](wear(b.s, gearTotal(items, save.selected)), b);
  const top = (L, key, m) => L.map((x) => [f([x], key), x]).sort((p, q) => q[0] - p[0]).slice(0, m).map((x) => x[1]);
  const [R, N, E] = GEAR_SLOTS.map((s) => { const L = list.filter((x) => x.s === s), T = new Set([...top(L, k, KEEP), ...(k === 'life' ? top(L, 'atk', KEEP / 2) : [])]); return T.size ? [...T] : [null]; });
  const out = [];
  for (const r of R) for (const c of N) for (const e of E) { const L = [r, c, e].filter(Boolean); out.push([f(L), L]); }
  return out.sort((p, q) => q[0] - p[0]).slice(0, n).map(([, L]) => L);
}
// 部位 → 番号
const onOf = (L) => Object.fromEntries(L.map((x) => [x.s, x.i]));
// 試し斬りで比べる組の数
const TRY = 8;
export const PICKS = ['atk', 'life', 'coin', 'luck'];
// 4 つの組み方。now：いま着けているもの。それぞれ { on 部位 → 番号, a いまの値, z 着けたときの値 }（値は、倒す速さ・倒れるまでの発数・コイン・幸運の合計）。
// いまの装備と差がなければ、いまのまま（空いている部位があるときは、埋まる組を選ぶ）。
// 攻撃は、試し斬りにかける組（atk：{ on, f 式の点 } の並び。先頭は now）だけを返す。tryOut が決める
export function pickAll(list, now, tries = TRY) {
  const b = bare(), S = (L) => wear(b.s, gearTotal(L, save.selected)), luck = (L) => gearTotal(L, save.selected).luck || 0;
  const val = { life: (L) => hitsOf(S(L), b), coin: (L) => earn(S(L), b), luck };
  const out = { atk: [now, ...best('atk', b, list, tries)].map((L) => ({ on: onOf(L), f: power(S(L)) })) };
  for (const k of PICKS.slice(1)) {
    const top = best(k, b, list, 1)[0], keep = now.length >= top.length && SCORE[k](S(now), b) >= SCORE[k](S(top), b) * 0.9999;
    out[k] = { on: onOf(keep ? now : top), a: val[k](now), z: val[k](keep ? now : top) };
  }
  return out;
}
// 1 つずつが、目的ごとに、同じ部位の中で何位か（★6 の選別。whelp-food.js）。その品を入れて組める、いちばん強い組の点で比べる
// （いまの最強の組に差し替えるだけで比べると、別の相方となら生きる品や、両立する品を見落とす）。
// 目的は PICKS の 4 つと、両立の 3 つ（2 つの点を掛ける。攻撃×コインは、時間あたりの稼ぎ）。番号 → { n: 目的ごとの順位, top いちばん良い順位, by それがどれか }
export const PAIRS = { atkCoin: ['atk', 'coin'], atkLuck: ['atk', 'luck'], coinLuck: ['coin', 'luck'] };
const MATE = 4;
// 10 万組ほど計算するので、点に使う項目だけを写しておく（全部のステータスを毎回写すと、画面を開くときに固まる）
const USED = ['maxHp', 'area', 'duration', 'moveSpeed', 'growth', 'greed', 'luck', 'crit', 'critDmg', 'breakUp', 'healUp', 'cooldown', 'guard', 'might', 'capIn', 'areaIn', 'mightIn', 'mightOut'];
export function rankAll(list) {
  const b = bare(), lite = { s: Object.fromEntries(USED.map((k) => [k, b.s[k]])) }, aims = ['atk', 'coin', 'luck', ...Object.keys(PAIRS)], L = GEAR_SLOTS.map((s) => list.filter((x) => x.s === s)), V = new Map(list.map((x) => [x.i, {}])), own = new Map(list.map((x) => [x, gearTotal([x], save.selected)]));
  // x に、相方 2 つの合計 t を足した点
  const val = (x, t = {}) => { const q = { ...t }, o = own.get(x), v = {}; for (const k in o) q[k] = (q[k] || 0) + o[k]; const s = wear(lite.s, q); for (const k of aims) v[k] = PAIRS[k] ? v[PAIRS[k][0]] * v[PAIRS[k][1]] : SCORE[k](s, lite); return v; };
  // 相方の候補：1 つだけ着けたとき、どれかの目的で上位のもの
  const mates = L.map((l) => { const P = l.map((x) => [x, val(x)]); return P.length ? [...new Set(aims.flatMap((k) => P.sort((p, q) => q[1][k] - p[1][k]).slice(0, MATE).map((p) => p[0])))] : [null]; });
  L.forEach((l, i) => { const [A, B] = mates.filter((_, j) => j !== i); for (const y of A) for (const z of B) { const yz = gearTotal([y, z], save.selected); for (const x of l) { const v = val(x, yz), o = V.get(x.i); for (const k of aims) if (!(o[k] >= v[k])) o[k] = v[k]; } } });
  // 生存は 1 発ごとの計算が重いので、生存の最強の組に差し替えて比べる
  const safe = best('life', b, list, 1)[0] || [];
  for (const x of list) V.get(x.i).life = SCORE.life(wear(b.s, gearTotal([...safe.filter((y) => y.s !== x.s), x], save.selected)), b);
  const out = new Map(list.map((x) => [x.i, { n: {}, top: Infinity, by: '' }]));
  for (const k of [...PICKS, ...Object.keys(PAIRS)]) for (const l of L) l.slice().sort((p, q) => V.get(q.i)[k] - V.get(p.i)[k]).forEach((x, i) => { const o = out.get(x.i); o.n[k] = i + 1; if (i + 1 < o.top) { o.top = i + 1; o.by = k; } });
  return out;
}
// 試し斬りをして、攻撃の 1 組を決める。1 組ごとに画面へ手を返し、step(済んだ数, 全部の数) で進み具合を知らせる。step が false を返したらやめる
export async function tryOut(all, step) {
  const p = [], next = () => step(p.length, all.length) !== false;
  for (const { on, f } of all) {
    // 待つ間に、進み具合が画面に出る。待つ間に閉じられたら、動かさない
    if (!next()) return null;
    await new Promise((r) => setTimeout(r, 16));
    if (!next()) return null;
    p.push(trial(on) * f);
  }
  const size = all.map((x) => Object.keys(x.on).length), q = p.map((v, j) => (size[j] < Math.max(...size) ? 0 : v));
  let i = q.indexOf(Math.max(...q));
  if (q[0] >= q[i] * 0.99) i = 0;
  // 倒す速さ：式と試し斬りの間（掛けて、平方根）。実戦では攻撃の通らない間がある分、差が縮む
  return { on: all[i].on, a: 1, z: (p[i] / p[0]) ** (0.5 * 0.85) };
}

// 戦闘力（ユーザーランクの画面に出す数。遊び心のもので、遊びには影響しない）◆：持っているものを全部使って出せる、最大の火力 × 最大の耐久 × 命の数 × 子竜。
// 選んでいるジュエル・着けているもの・秘宝・子竜を連れて行くかには左右されない（着替えただけで下がると、強さの目安にならない）。
// はじめてのデータが BORN（一般の成人男性を 5 としたときの、闇を祓う精霊の強さ）。FIRST は、そのときの最大の火力と耐久
const BORN = 10000, FIRST = { fire: 1.275, body: 120 };
export function combatPower() {
  const G = save.gear || {}, by = GEAR_SLOTS.map((s) => (G.list || []).filter((x) => x.s === s)), ids = CHAR_IDS.filter((id) => save.unlocked[id]), pet = (save.whelp || {}).lv;
  const B = hidden({}, () => ids.map((id) => { const g = new Game(NO_CANVAS, NO_HOOKS, { charId: id, stageId: STAGES[0].id, noRender: true }); return { id, lives: 1 + g.revives, s: { ...g.stats, maxHp: g.stats.maxHp / (1 - g.hpEaten) } }; }));
  // f の点が最大になる 3 つを、部位ごとに良いものへ替えながら探す。替える相手は、1 つだけ着けたときに良かった 12 個と、そのジュエルと共鳴するもの
  const most = (f) => {
    const of = (b, on) => f(wear(b.s, gearTotal(on.filter(Boolean), b.id))), keep = by.map((L) => new Set(L.map((x) => [of(B[0], [x]), x]).sort((p, q) => q[0] - p[0]).slice(0, 12).map((x) => x[1])));
    return Math.max(...B.map((b) => {
      const on = [null, null, null];
      let top = of(b, on);
      for (let r = 0; r < 2; r++) by.forEach((L, i) => { for (const x of L) { if (!keep[i].has(x) && x.g !== b.id) continue; const was = on[i]; on[i] = x; const v = of(b, on); if (v > top) top = v; else on[i] = was; } });
      return top;
    }));
  };
  return Math.round(BORN * (most(fireOf) / FIRST.fire) * (most(bodyOf) / FIRST.body) * Math.max(...B.map((b) => b.lives)) * (pet ? 1 + whelpAt(pet).share : 1));
}
