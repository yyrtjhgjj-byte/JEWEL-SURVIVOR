// =====================================================================
//  経営：放置で育つ宝石の会社の計算。鉱山・節目・提携工場と名ルート・直営店・再上場（★）と自動化・
//  名石と宝物庫・来客・ランの後押し・配当と出資・伝説の宝石への支払い・古い経営からの引き継ぎ
//  DOM と save.js は読まない（Node の tools/test/biz-sim.js からも動かす）。状態は save.biz
//  時刻はミリ秒（Date.now() と同じ）。乱数は状態の種 rng から取る（開き直しで結果を変えないため）
// =====================================================================
import { PLACES, MINES, FACTORIES, SHOPS, ROUTES, RANKS, FIND, FIND_WORDS, VIP, VIP_KINDS, BIZ_GEMS } from './biz-data.js';

const HOUR = 3600e3, MIN = 60e3;
const r4 = (v) => Math.round(v * 1e4) / 1e4;

// 調整値（tools/test/biz-sim.js で時間割を確かめる。値を変えたら回し直す）
export const B2 = {
  // 最初の資金（鉱山 1 つ目はタップで少し足して買う）
  start: 15,
  // 鉱山 i を開く値段：最初の 3 つは early、その先は 1 つ進むごとに costK 倍
  early: [20, 250, 2500], costK: 5,
  // 最後の鉱山（lateFrom 番目から。ジュワネング・ワーワー山地）は、さらに 1 つごとに lateK 倍（そろうのを最上位のランクの前後にする）
  lateFrom: 27, lateK: 30,
  // レベルごとの値段の伸び
  g: 1.13,
  // 鉱山 i の Lv1 で元が取れる秒数（倍率なし）＝ p0 × payG^i
  p0: 32, payG: 1.56,
  // 節目：[Lv, 倍率]
  ms: [[10, 2], [25, 2], [50, 2], [100, 3], [150, 2], [200, 3], [300, 4]],
  // 提携工場：名ルート・その石が得意な工場の倍率。選び直しの手数料（その鉱山の稼ぎの何分ぶんか）
  routeMul: 3, specMul: 1.5, refacMin: 15,
  // 直営店（SHOPS の順）：開く会社のランク・全体の倍率。値段は 1 つ目だけ firstShop、ほかは開いた時点の鉱山の値段 × shopCostMul
  shopR: [1, 3, 3, 4, 4, 5, 5, 6], shopMul: [1.5, 1.5, 1.5, 1.6, 1.6, 1.7, 1.7, 1.8], firstShop: 4000, shopCostMul: 25,
  // 会社のランク 1〜7 に要る累計の稼ぎ（$。再上場しても減らない）
  rankNeed: [0, 150e6, 27e9, 1e14, 2e17, 2.5e19, 7.2e24],
  // ★：今回の稼ぎから。★ = starA × log10(今回の稼ぎ ÷ starS)² の、これまでの最高を超えた分。1 つにつき全体 +starK
  starS: 1e10, starA: 1, starK: 0.05,
  // 自動化が開く ★ の数（lv 鉱山のレベル上げ・shop 直営店・mine 新しい鉱山・off 留守の上限 +offPlus 時間）
  auto: { lv: 1, shop: 10, mine: 30, off: 80 }, offPlus: 4,
  // タップ：今の稼ぎ 1 秒分の tapFrac（最低 tapMin）
  tapFrac: 0.008, tapMin: 1,
  // 配当：1 日の上限まで受け取るのに要る資金が、今の稼ぎの divH 時間分
  divH: 6,
  // 来客：言い値の倍率 × vipMin 分の稼ぎ。ランを終えると runMin 分のあいだ稼ぎ runMul 倍
  vipMin: 15, runMin: 10, runMul: 2,
  // 名石：節目 1 つごとに見つかりやすさ +findMs。オークションの値打ち（今の稼ぎの何時間分か。品質 C〜SS）
  findMs: 0.25, findH: [0.1, 0.25, 0.5, 1.3, 3.5],
  // 古い経営から移るときの最初の資金（そのランクに要る累計の稼ぎに対する割合）
  oldCash: 0.02,
};

export const MINE_IDS = Object.keys(MINES);
export const SHOP_IDS = Object.keys(SHOPS);
const MINE_I = Object.fromEntries(MINE_IDS.map((id, i) => [id, i]));
// 名ルートのうち、鉱山があるもの（ハボローネのサイトは鉱山ではない）
export const ROUTES2 = ROUTES.filter((r) => MINES[r.mine]);

// 乱数（biz.js と同じ作り）
function rand(st) {
  let t = (st.rng = (st.rng + 0x6d2b79f5) >>> 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const pick = (st, arr) => arr[Math.floor(rand(st) * arr.length)];
function pickW(st, mix) {
  let r = rand(st) * Object.values(mix).reduce((a, b) => a + b, 0);
  for (const k in mix) { r -= mix[k]; if (r <= 0) return k; }
  return Object.keys(mix)[0];
}
const span = (st, [a, b]) => a + rand(st) * (b - a);

// ---------------------------------------------------------------- 状態
export const BIZ2_VER = 100;
export const isBiz2 = (st) => !!st && st.v >= 100;
export function newBiz2(now) {
  return {
    v: BIZ2_VER, last: now, rng: (now ^ 0x9e3779b9) >>> 0, rank: 1,
    cash: B2.start, seed: B2.start, run: 0, total: 0, runStart: now,
    stars: 0, starBest: 0, ipos: 0,
    mines: {}, shops: {}, pref: {}, routes: {}, auto: { lv: true, shop: true, mine: true }, boost: 0,
    finds: [], vault: [], vip: null, vipNext: now + 2 * HOUR, news: [],
    div: { day: '', paid: 0 }, divTotal: 0, invested: 0, legendPaid: 0, goals: {}, lost: 0, n: 0,
    stat: { finds: 0, mh: 0, vip: 0, auction: 0, taps: 0, tapEarn: 0, refac: 0, maxMines: 0, maxShops: 0 },
  };
}
// 形を変えたら BIZ2_VER を上げてここに足す
export function migrateBiz2(st) {
  if (st.v >= BIZ2_VER) return;
  st.v = BIZ2_VER;
}

// ---------------------------------------------------------------- 鉱山
const msCount = (lv) => B2.ms.filter(([l]) => lv >= l).length;
export const msMul = (lv) => B2.ms.reduce((m, [l, x]) => (lv >= l ? m * x : m), 1);
// 次の節目の Lv（最後の節目より先は 25 ずつ）
export function nextMs(lv) {
  const m = B2.ms.find(([l]) => l > lv);
  return m ? m[0] : Math.floor(lv / 25) * 25 + 25;
}
export const cost0 = (i) => (i < B2.early.length ? B2.early[i] : B2.early[B2.early.length - 1] * Math.pow(B2.costK, i - B2.early.length + 1)) * Math.pow(B2.lateK, Math.max(0, i - B2.lateFrom + 1));
export const baseRate = (i) => cost0(i) / (B2.p0 * Math.pow(B2.payG, i));
export const mainGem = (id) => Object.entries(MINES[id].mix).sort((a, b) => b[1] - a[1])[0][0];
const lvOf = (st, id) => (st.mines[id] ? st.mines[id].lv : 0);
// 鉱山 id の今の Lv から n 上げる値段
export function lvCost(st, id, n = 1) {
  const c = cost0(MINE_I[id]) * Math.pow(B2.g, lvOf(st, id));
  return n === 1 ? c : (c * (Math.pow(B2.g, n) - 1)) / (B2.g - 1);
}
// 今の資金で上げられる Lv の数
export function lvAfford(st, id) {
  const c = lvCost(st, id);
  return st.cash < c ? 0 : Math.floor(Math.log(1 + (st.cash * (B2.g - 1)) / c) / Math.log(B2.g) + 1e-9);
}
// 開ける：会社のランクが足りて、1 つ前の鉱山を持っている
export const mineOpen = (st, id) => MINES[id].r <= st.rank && (MINE_I[id] === 0 || !!st.mines[MINE_IDS[MINE_I[id] - 1]]);

// ---------------------------------------------------------------- 提携工場と名ルート
// その工場でその宝石を磨けるか（ダイヤは専用の工場だけ）
export const canCut = (fid, gem) => (FACTORIES[fid].only ? FACTORIES[fid].only.includes(gem) : gem !== 'diamond');
export const routeOf = (mine, fac) => ROUTES2.find((r) => r.mine === mine && r.fac === fac) || null;
export const facMulOf = (mine, fac) => (!fac ? 1 : routeOf(mine, fac) ? B2.routeMul : FACTORIES[fac].spec.includes(mainGem(mine)) ? B2.specMul : 1);
// 鉱山 id と組める工場（会社のランクで開いていて、その石を磨ける）。mul は見つけていない名ルートなら null（画面では ? にする）
export function partners(st, id) {
  const gem = mainGem(id);
  return Object.keys(FACTORIES).filter((f) => FACTORIES[f].r <= st.rank && canCut(f, gem)).map((f) => {
    const r = routeOf(id, f);
    return { fac: f, route: r && st.routes[r.id] ? r.id : null, mul: r && !st.routes[r.id] ? null : facMulOf(id, f) };
  });
}
// 自動で開くときの工場：前に選んだ工場 → 見つけた名ルート → 得意な工場 → 最初の工場
function autoFac(st, id) {
  const P = partners(st, id);
  if (st.pref[id] && P.some((p) => p.fac === st.pref[id])) return st.pref[id];
  const best = P.filter((p) => p.mul != null).sort((a, b) => b.mul - a.mul)[0];
  return best ? best.fac : P.length ? P[0].fac : null;
}
function setFac(st, id, fac, now) {
  st.mines[id].fac = fac;
  st.pref[id] = fac;
  const r = routeOf(id, fac);
  if (r && !st.routes[r.id]) { st.routes[r.id] = now; st.news.push({ k: 'route', id: r.id }); }
}
// 選び直しの手数料（その鉱山の今の稼ぎの refacMin 分）
export const refacCost = (st, id) => mineRate(st, id) * gmul(st) * B2.refacMin * 60;
export function setPartner(st, id, fac, now) {
  const m = st.mines[id];
  if (!m || m.fac === fac || !partners(st, id).some((p) => p.fac === fac)) return false;
  const c = refacCost(st, id);
  if (st.cash < c) return false;
  st.cash -= c;
  st.stat.refac++;
  setFac(st, id, fac, now);
  return true;
}

// ---------------------------------------------------------------- 稼ぎ
export const mineRate = (st, id) => { const m = st.mines[id]; return m ? baseRate(MINE_I[id]) * m.lv * msMul(m.lv) * facMulOf(id, m.fac) : 0; };
export const shopsMul = (st) => SHOP_IDS.reduce((m, id, k) => (st.shops[id] ? m * B2.shopMul[k] : m), 1);
export const starMul = (st) => 1 + st.stars * B2.starK;
export const gmul = (st) => starMul(st) * shopsMul(st);
// 1 秒あたりの稼ぎ（後押しを入れない）
export function rate(st) {
  let r = 0;
  for (const id in st.mines) r += mineRate(st, id);
  return r * gmul(st);
}
export const boosted = (st, t) => st.boost > t;
function earn(st, v) {
  st.cash += v; st.run += v; st.total += v;
  while (st.rank < RANKS.length && st.total >= B2.rankNeed[st.rank]) st.rank++;
}
// タップ（入った額を返す）
export function tap(st) {
  const v = Math.max(B2.tapMin, rate(st) * B2.tapFrac);
  earn(st, v);
  st.stat.taps++;
  st.stat.tapEarn += v;
  return v;
}

// ---------------------------------------------------------------- 買う
// n：1・'next'（次の節目まで）・'max'（買えるだけ）。上げた Lv の数を返す
export function levelUp(st, id, n = 1) {
  const m = st.mines[id];
  if (!m) return 0;
  if (n === 'next') n = nextMs(m.lv) - m.lv;
  if (n === 'max') n = lvAfford(st, id);
  if (!(n >= 1)) return 0;
  const c = lvCost(st, id, n);
  if (st.cash < c) return 0;
  st.cash -= c;
  m.lv += n;
  return n;
}
export function openMine(st, id, fac, now) {
  if (st.mines[id] || !mineOpen(st, id)) return false;
  if (!partners(st, id).some((p) => p.fac === fac)) return false;
  const c = lvCost(st, id);
  if (st.cash < c) return false;
  st.cash -= c;
  st.mines[id] = { lv: 1, fac: null };
  setFac(st, id, fac, now);
  st.stat.maxMines = Math.max(st.stat.maxMines, Object.keys(st.mines).length);
  return true;
}
export const shopOpen = (st, id) => B2.shopR[SHOP_IDS.indexOf(id)] <= st.rank;
// 直営店の値段：1 つ目は決まった額、ほかはその店が開くランクで最後に開く鉱山の 2 つ前の値段 × shopCostMul
export function shopCost(id) {
  const k = SHOP_IDS.indexOf(id);
  if (k === 0) return B2.firstShop;
  let top = 0;
  MINE_IDS.forEach((m, i) => { if (MINES[m].r <= B2.shopR[k]) top = i; });
  return B2.shopCostMul * cost0(Math.max(0, top - 2));
}
export function buyShop(st, id) {
  if (st.shops[id] || !shopOpen(st, id)) return false;
  const c = shopCost(id);
  if (st.cash < c) return false;
  st.cash -= c;
  st.shops[id] = 1;
  st.stat.maxShops = Math.max(st.stat.maxShops || 0, Object.keys(st.shops).length);
  return true;
}

// いちばん得な買い物を続ける（自動化と、シミュレーションの上手な遊び方で使う）。
// o：lv 鉱山のレベル・shop 直営店・mine 新しい鉱山（fac：工場の選び方）・keep 次の鉱山と直営店のぶんを残す
export function autoBuy(st, now, o) {
  for (let k = 0; k < 400; k++) {
    // 新しい鉱山は先に開く
    if (o.mine) {
      const id = MINE_IDS.find((x) => !st.mines[x] && mineOpen(st, x));
      if (id && st.cash >= lvCost(st, id)) {
        const fac = o.fac ? o.fac(st, id) : autoFac(st, id);
        if (fac && openMine(st, id, fac, now)) continue;
      }
    }
    const g = gmul(st), r0 = rate(st);
    let keep = 0;
    if (o.keep) {
      // 1 時間で貯まる額までなら、次の鉱山と直営店のぶんは使わずに残す
      const nm = MINE_IDS.find((x) => !st.mines[x] && mineOpen(st, x));
      if (nm && !o.mine) keep = Math.max(keep, lvCost(st, nm));
      const ns = SHOP_IDS.filter((x) => !st.shops[x] && shopOpen(st, x)).map(shopCost).sort((a, b) => a - b)[0];
      if (ns && !o.shop) keep = Math.max(keep, ns);
      if (keep > r0 * 3600) keep = 0;
    }
    const cash = st.cash - keep;
    let best = null, bv = Infinity;
    if (o.lv) for (const id in st.mines) {
      const c = lvCost(st, id);
      if (c > cash) continue;
      const lv = st.mines[id].lv;
      const dr = baseRate(MINE_I[id]) * facMulOf(id, st.mines[id].fac) * ((lv + 1) * msMul(lv + 1) - lv * msMul(lv)) * g;
      const v = c / Math.max(dr, 1e-12);
      if (v < bv) {
        bv = v;
        // 次の節目を越えない範囲で、今の Lv の 1 割まではまとめて買う（1 Lv ずつだと、育った会社の留守の計算が重い）
        best = () => {
          let n = Math.max(1, Math.min(nextMs(lv) - lv, Math.ceil(lv / 10)));
          while (n > 1 && lvCost(st, id, n) > cash) n = Math.max(1, Math.floor(n / 2));
          levelUp(st, id, n);
        };
      }
    }
    if (o.shop) SHOP_IDS.forEach((id, i) => {
      if (st.shops[id] || !shopOpen(st, id)) return;
      const c = shopCost(id);
      if (c > cash) return;
      const v = c / Math.max(r0 * (B2.shopMul[i] - 1), 1e-12);
      if (v < bv) { bv = v; best = () => buyShop(st, id); }
    });
    if (!best) return;
    best();
  }
}
export const autoOn = (st, kind) => st.stars >= B2.auto[kind] && (kind === 'off' || st.auto[kind] !== false);
function autoTick(st, now) {
  const lv = autoOn(st, 'lv'), shop = autoOn(st, 'shop'), mine = autoOn(st, 'mine');
  if (lv || shop || mine) autoBuy(st, now, { lv, shop, mine, keep: true });
}

// ---------------------------------------------------------------- 再上場（★）
export const starsFor = (run) => (run > B2.starS ? Math.floor(B2.starA * Math.log10(run / B2.starS) ** 2) : 0);
export const starGain = (st) => Math.max(0, starsFor(st.run) - st.starBest);
// 再上場したあとの最初の資金（★ が多いほど先の鉱山まで一気に開ける）
export const startCash = (stars) => (stars >= 1 ? cost0(Math.min(8, Math.floor(Math.log2(1 + stars)))) : B2.start);
export function ipo(st, now) {
  const g = starGain(st);
  if (g < 1) return 0;
  st.stars += g;
  st.starBest += g;
  st.ipos++;
  st.cash = st.seed = startCash(st.stars);
  st.run = 0;
  st.runStart = now;
  st.mines = {};
  st.shops = {};
  return g;
}

// ---------------------------------------------------------------- 時間を進める
// 時刻 now まで進める。刻みは 60 秒から、長い留守ではおよそ STEPS 回に収まるまで粗くする（iPhone で開いたときに待たせないため）。
// 留守の上限（ランク・★）を超えた分は捨てる
const STEPS = 240;
export const offCap = (st) => (RANKS[st.rank - 1].off + (autoOn(st, 'off') ? B2.offPlus : 0)) * HOUR;
export function catchUp(st, now) {
  migrateBiz2(st);
  // 端末の時計が先に進んでいた間に決めた予定（後押し・来客）が、時計を戻したあとも残り続けないように、ふつうの長さまでに縮める
  st.boost = Math.min(st.boost || 0, now + B2.runMin * MIN);
  if (st.vip) st.vip.until = Math.min(st.vip.until, now + VIP.keep * HOUR);
  else st.vipNext = Math.min(st.vipNext, now + VIP.every[1] * HOUR);
  if (!(now > st.last)) { st.last = Math.min(st.last, now); return; }
  const cap = offCap(st);
  if (now - st.last > cap) st.lost = (st.lost || 0) + (now - st.last - cap);
  let t = Math.max(st.last, now - cap);
  const dtMax = Math.max(MIN, (now - t) / STEPS);
  while (t < now) {
    const dt = Math.min(dtMax, now - t);
    step(st, t, t + dt);
    t += dt;
  }
  st.last = now;
}
function step(st, t0, t1) {
  // 再上場でもらった開始資金の残り（使った分だけ減る。legendAvail）
  st.seed = Math.min(st.seed || 0, st.cash);
  const sec = (t1 - t0) / 1000;
  // ランの後押しは、かかっている時間の割合だけ効かせる
  const on = Math.max(0, Math.min(st.boost, t1) - t0) / (t1 - t0);
  earn(st, rate(st) * sec * (1 + on * (B2.runMul - 1)));
  // 名石：持っている鉱山からときどき見つかる（節目が多いほど見つかりやすい）
  // 最初の 1 つは見つかりやすく、鉱山 4 つ × 1 時間分掘れば必ず出る
  const n = Object.keys(st.mines).length;
  st.stat.mh += (n * sec) / 3600;
  for (const id in st.mines) {
    if (st.finds.length >= FIND.max) break;
    const p = FIND.rate * (1 + B2.findMs * msCount(st.mines[id].lv)) * (st.stat.finds ? 1 : FIND.first) * (sec / 3600);
    if (rand(st) < p || (!st.stat.finds && st.stat.mh >= 4)) newFind(st, id, t1);
  }
  // 来客：待ってくれる時間が過ぎたら帰り（何も起きない）、間をおいて次が来る
  if (st.vip && t1 > st.vip.until) { st.vip = null; st.vipNext = t1 + span(st, VIP.every) * HOUR; }
  if (!st.vip && t1 >= st.vipNext) newVip(st, t1);
  autoTick(st, t1);
}
// 本編のランを終えたとき：runMin 分のあいだ稼ぎ runMul 倍（画面を閉じていても効く。重ねても延びない）。
// 後押しの始まりは記録しないので、先に今まで進めておく（前の留守の分まで 2 倍にしないように）
export function runBoost(st, now) {
  catchUp(st, now);
  st.boost = Math.max(st.boost || 0, now + B2.runMin * MIN);
}

// ---------------------------------------------------------------- 名石と宝物庫
function newFind(st, mine, t) {
  const gem = pickW(st, MINES[mine].mix), G = BIZ_GEMS[gem];
  const raw = Math.round(((G.size * span(st, FIND.size)) / G.y) * 100) / 100;
  st.finds.push({ id: ++st.n, gem, mine, raw, name: `${PLACES[mine].name}の${pick(st, FIND_WORDS)}`, t });
  st.stat.finds++;
}
// 磨いた結果（score 精度 0〜1、grade 品質 0〜4）。磨いた石は待ちの先頭へ
export function polishFind(st, id, score, grade) {
  const i = st.finds.findIndex((f) => f.id === id), f = st.finds[i];
  if (!f || !f.raw) return null;
  f.ct = Math.round(f.raw * BIZ_GEMS[f.gem].y * (0.8 + 0.4 * score) * 100) / 100;
  f.g = grade;
  f.score = r4(score);
  delete f.raw;
  st.finds.splice(i, 1);
  st.finds.unshift(f);
  return f;
}
// オークションでの値打ちの目安（今の稼ぎの何時間分か。品質で決まる）
export const findValue = (st, f) => (f.raw ? 0 : rate(st) * 3600 * B2.findH[f.g] * (f.ct / Math.max(0.01, BIZ_GEMS[f.gem].size)) ** 0.3);
export const vaultFull = (st) => st.vault.length >= FIND.vaultCap;
export function keepFind(st, id) {
  const i = st.finds.findIndex((f) => f.id === id);
  if (i < 0 || vaultFull(st) || st.finds[i].raw) return false;
  st.vault.push(st.finds.splice(i, 1)[0]);
  return true;
}
export function sellFind(st, id) {
  let list = st.finds, i = list.findIndex((f) => f.id === id);
  if (i < 0) { list = st.vault; i = list.findIndex((f) => f.id === id); }
  if (i < 0 || list[i].raw) return null;
  const f = list.splice(i, 1)[0];
  const m = Math.round((FIND.sell[0] + (FIND.sell[1] - FIND.sell[0]) * Math.pow(rand(st), 1.3)) * 100) / 100;
  const v = findValue(st, f) * m;
  earn(st, v);
  st.stat.auction++;
  return { f, v, m };
}

// ---------------------------------------------------------------- 来客
// 直営店に、持っている鉱山の石をほしがる客が来る。言い値（倍率）が本当の予算以内なら即決、
// VIP_OVER 倍までなら予算の額を言い返し、それより高いと帰る。売れると、言い値 × vipMin 分の稼ぎ
export const VIP_OVER = 1.3;
export const vipKind = (v) => VIP_KINDS.find((x) => x.id === v.kind);
function newVip(st, t) {
  st.vipNext = t + span(st, VIP.every) * HOUR;
  const shops = Object.keys(st.shops), mines = Object.keys(st.mines);
  if (!shops.length || !mines.length) return;
  const shop = pick(st, shops), K = pick(st, VIP_KINDS);
  const have = [...new Set(mines.map(mainGem))];
  const pref = (list) => have.filter((x) => list && list.includes(x));
  const pool = pref(K.gems).length ? pref(K.gems) : pref(SHOPS[shop].likes).length ? pref(SHOPS[shop].likes) : have;
  st.vip = { id: ++st.n, shop, kind: K.id, gem: pick(st, pool), budget: r4(K.budget[0] + rand(st) * (K.budget[1] - K.budget[0])), t, until: t + VIP.keep * HOUR, seen: false };
}
export const vipValue = (st, m) => rate(st) * B2.vipMin * 60 * m;
function vipSell(st, m, now) {
  const v = vipValue(st, m);
  earn(st, v);
  st.stat.vip++;
  st.vip = null;
  st.vipNext = now + span(st, VIP.every) * HOUR;
  return v;
}
// 言い値を出す（ask は倍率。VIP.asks から選ぶ）。結果：sold ／ counter（予算を言い返してきた）／ left
export function vipAsk(st, ask, now) {
  const v = st.vip;
  if (!v || v.counter) return null;
  if (ask <= v.budget) return { r: 'sold', v: vipSell(st, ask, now), m: ask };
  if (ask <= v.budget * VIP_OVER) { v.counter = { m: v.budget }; return { r: 'counter', m: v.budget }; }
  st.vip = null;
  st.vipNext = now + span(st, VIP.every) * HOUR;
  return { r: 'left' };
}
export function vipAnswer(st, yes, now) {
  const v = st.vip;
  if (!v || !v.counter) return null;
  if (yes) { const m = v.counter.m; return { r: 'sold', v: vipSell(st, m, now), m }; }
  st.vip = null;
  st.vipNext = now + span(st, VIP.every) * HOUR;
  return { r: 'left' };
}

// ---------------------------------------------------------------- 配当と出資・伝説の宝石
// 1 日の上限は今の経営と同じ式。1 コインあたりの $ は「今の稼ぎの divH 時間分で上限に届く」ように決める
// （会社の中の $ の桁がいくら大きくなっても、コインは上限より多く出ない）
export const vaultBonus = (st) => Math.min(st.vault.filter((f) => !(f.lent > st.last)).length, FIND.vaultCap) * FIND.vaultBonus;
export const divCap = (st, avgRun) => Math.round(Math.max(300, avgRun || 0) * RANKS[st.rank - 1].k * (1 + vaultBonus(st)));
export const divRate = (st, avgRun) => (Math.max(rate(st), 1) * B2.divH * 3600) / divCap(st, avgRun);
export const investRate = (st, avgRun) => divRate(st, avgRun) / 3;
function divDay(st, today) { if (st.div.day !== today) st.div = { day: today, paid: 0 }; }
export function divLeft(st, avgRun, today) { divDay(st, today); return Math.max(0, divCap(st, avgRun) - st.div.paid); }
export const divPayable = (st, avgRun, today) => (st.total > 0 ? Math.max(0, Math.min(divLeft(st, avgRun, today), Math.floor(st.cash / divRate(st, avgRun)))) : 0);
export function payDividend(st, avgRun, today) {
  const n = divPayable(st, avgRun, today);
  if (n <= 0) return 0;
  st.cash -= n * divRate(st, avgRun);
  st.div.paid += n;
  st.divTotal += n;
  return n;
}
export function invest(st, coins, avgRun) {
  const usd = coins * investRate(st, avgRun);
  st.cash += usd;
  st.invested += coins;
  return usd;
}
// 伝説の宝石：配当と同じ率で、1 日の上限なし（1 日に稼ぐ $ が自然に天井になる）。
// 開始資金の残り（seed）は使えない：再上場の直後は稼ぎがほぼ 0 で、率のうえでは開始資金が何千万コイン分にもなるため
export const legendAvail = (st, avgRun) => (st.total > 0 ? Math.max(0, Math.floor((st.cash - Math.min(st.seed || 0, st.cash)) / divRate(st, avgRun))) : 0);
export function payLegend(st, avgRun, coins) {
  if (!(coins > 0) || legendAvail(st, avgRun) < coins) return 0;
  const usd = coins * divRate(st, avgRun);
  st.cash -= usd;
  st.legendPaid += coins;
  return usd;
}
// 払い戻しは、今の率でコインの分を戻す（再上場で $ の桁が変わっても、損も得もしないように）
export function refundLegend(st, coins, avgRun) {
  st.cash += coins * divRate(st, avgRun);
  st.legendPaid = Math.max(0, st.legendPaid - coins);
}

// ---------------------------------------------------------------- 知らせ・留守中のまとめ
export function bizAlerts(st, avgRun, today) {
  const claimed = st.div.day === today && st.div.paid > 0;
  const pay = divPayable(st, avgRun, today), left = divLeft(st, avgRun, today);
  const div = !claimed && pay > 0 && pay >= Math.min(left, Math.ceil(divCap(st, avgRun) * 0.2));
  const finds = st.finds.length, vip = !!(st.vip && !st.vip.seen);
  const g = starGain(st), ipoReady = g >= Math.max(1, Math.ceil(st.stars * 0.5));
  return { div, finds, vip, ipo: ipoReady, any: !!(div || finds || vip || ipoReady) };
}
export const awayMark = (st, now) => ({ t: now, total: st.total, finds: st.stat.finds, vip: st.vip ? st.vip.id : 0, lost: st.lost || 0, rank: st.rank });
export function awaySince(st, m, now) {
  return { gone: now - m.t, capped: (st.lost || 0) - m.lost > MIN, earned: st.total - m.total, finds: st.stat.finds - m.finds, vip: !!(st.vip && st.vip.id !== m.vip), rank: st.rank > m.rank ? st.rank : 0 };
}

// ---------------------------------------------------------------- 古い経営からの引き継ぎ
// 引き継ぐ：会社のランク・名石と宝物庫・見つけた名ルート・配当と伝説の宝石の記録・来客の数。
// 施設と在庫は、そのランクに見合う最初の資金に変える
export function fromOld(old, now) {
  const st = newBiz2(now);
  if (!old) return st;
  st.rank = Math.min(RANKS.length, Math.max(1, old.rank || 1));
  st.total = B2.rankNeed[st.rank - 1];
  st.cash = Math.max(B2.start, B2.rankNeed[st.rank - 1] * B2.oldCash);
  if (old.rng != null) st.rng = old.rng >>> 0;
  st.finds = (old.finds || []).filter((f) => f && BIZ_GEMS[f.gem] && MINES[f.mine]);
  st.vault = (old.vault || []).filter((f) => f && BIZ_GEMS[f.gem] && MINES[f.mine]).map((f) => { const c = { ...f }; delete c.lent; return c; });
  st.n = Math.max(old.n || 0, ...st.finds.concat(st.vault).map((f) => f.id || 0));
  for (const r of ROUTES2) if (old.routes && old.routes[r.id]) { st.routes[r.id] = old.routes[r.id]; st.pref[r.mine] = r.fac; }
  if (old.div) st.div = { day: old.div.day || '', paid: old.div.paid || 0 };
  st.divTotal = old.divTotal || 0;
  st.invested = old.invested || 0;
  st.legendPaid = old.legendPaid || 0;
  st.goals = {};
  const os = old.stat || {};
  Object.assign(st.stat, { finds: os.finds || 0, vip: os.vip || 0, auction: os.auction || 0, mh: os.finds ? 4 : 0 });
  st.old = { mines: Object.keys(old.mines || {}).length, shops: Object.keys(old.shops || {}).length };
  return st;
}
