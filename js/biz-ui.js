// =====================================================================
//  経営の画面：上の計器（資金・稼ぎ・ランク）、2 段の航路の世界地図（鉱山 → 工場 → 直営店）、
//  下のデッキ（鉱山／市場・航路／財務・名石／上場）。くわしい操作は下から上がるシート（ui.js の openSheet）
//  仕組みは biz.js、データは biz-data.js、大陸の形は biz-map.js
// =====================================================================
import { save, persist, avgRunCoins } from './save.js';
import { audio } from './audio.js';
import { fmt, todayStr, setHTML } from './util.js';
import { show, el, $, coinPill, refreshCoinPill, haptic, getApp, toast, gemColor, openSheet, helpBtn, fitLine, showTitle } from './ui.js';
import { gemIcon, coinIcon, roughIcon } from './render.js';
import { mountLiveGem } from './gem-gl.js';
import { GEMS } from './data.js';
import { gateOpen } from './stages.js';
import { LEGENDS, legendTotal, legendsDone } from './legends-data.js';
import { gradeBadge, polishMini } from './atelier-ui.js';
import { refreshNav } from './menu.js';
import * as B from './biz.js';
import { PLACES, MINES, FACTORIES, SHOPS, RANKS, FIND, VIP, VIP_KINDS } from './biz-data.js';
import { LAND, LAKES, projX, projY, MAP_W, MAP_H } from './biz-map.js';

const avgRun = avgRunCoins;
const metaAch = () => { const a = getApp(); if (a && a.checkMetaAchievements) a.checkMetaAchievements(); };

// ---------------------------------------------------------------- 時計（テスト用の早送り）
// URL に bizwarp を付けると、上に早送りのボタンが出る（bizwarp=60 なら時間が 60 倍で進む）。進めた分は localStorage に残す
const Q = new URLSearchParams(location.search);
const WARP = Q.has('bizwarp');
const WARP_SPEED = Math.max(1, +(Q.get('bizwarp') || 1));
const WARP_KEY = 'jewel-survivor-bizwarp';
let warp = WARP ? +(localStorage.getItem(WARP_KEY) || 0) : 0;
const clock = () => Date.now() + warp;
function addWarp(ms) { warp += ms; try { localStorage.setItem(WARP_KEY, String(warp)); } catch (e) { /* 保存できなくても続ける */ } }

// ---------------------------------------------------------------- 表記
const SUF = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid', 'Sxd', 'Spd', 'Ocd', 'Nod', 'Vg'];
export function big(n) {
  if (!Number.isFinite(n)) return '∞';
  const a = Math.abs(n), s = n < 0 ? '-' : '';
  if (a < 1000) return s + (a < 10 && a % 1 ? a.toFixed(1) : Math.floor(a).toString());
  const e = Math.floor(Math.log10(a) / 3);
  if (e >= SUF.length) return s + a.toExponential(2).replace('+', '');
  const v = a / Math.pow(1000, e);
  return s + (v >= 100 ? v.toFixed(0) : v >= 10 ? v.toFixed(1) : v.toFixed(2)) + SUF[e];
}
export const usd = (n) => '$' + big(n);
const mulf = (m) => (m >= 100 ? big(m) : m >= 10 ? m.toFixed(1) : m.toFixed(2).replace(/0$/, ''));
const minf = (m) => { m = Math.max(0, Math.ceil(m)); return m < 60 ? `${m} 分` : `${Math.floor(m / 60)} 時間${m % 60 ? ` ${m % 60} 分` : ''}`; };
const mmss = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const gemName = (g) => (GEMS[g] ? GEMS[g].jp : g);
const facName = (f) => PLACES[f].name;
const shopName = (id) => (SHOPS[id].name ? `${PLACES[id].name}・${SHOPS[id].name}` : PLACES[id].name);
// 地図の市場の小さな英字の名前と表示位置の微調整（欧州の重なり防止）
const SHOP_EN = { tokyo: 'TOKYO', hongkong: 'HONG KONG', singapore: 'SINGAPORE', shanghai: 'SHANGHAI', dubai: 'DUBAI', newyork: 'NEW YORK', london: 'LONDON', paris: 'PARIS' };
const SHOP_OFF = { london: [-14, -7], paris: [-10, 13], hongkong: [12, 12], shanghai: [14, -7], singapore: [0, 13] };
const legendsOpen = () => gateOpen(save, 'legends');
const AUTO_TXT = { lv: '鉱山の自動強化', shop: '直営店の自動出店', mine: '新鉱山の自動開鉱（前回工場を継承）', off: `放置上限 +${B.B2.offPlus} 時間` };
const BUY_MODES = ['1', 'next', 'max'];
const BUY_LABEL = { 1: '×1', next: 'NEXT', max: 'MAX' };
const BIZ_FLOW = [
  ['鉱山を開く', '地図タップや収益で資金を貯め、鉱山を開鉱・強化。Lv 10・25・50…の節目で稼ぎが大きく伸びます。'],
  ['提携工場を選ぶ', '原石を磨く工場を指定。企業ランクの上昇で工場が増え、名ルートが一致すると稼ぎ ×3。'],
  ['直営店を広げる', '「市場・航路」で各都市へ出店すると、1 店ごとに会社全体の稼ぎが乗算で伸びます。'],
  ['財務と再上場', '「財務・名石」で配当受取や名石研磨、「上場」で ★ 獲得と自動化解放を行えます。'],
];

// ---------------------------------------------------------------- 画面
let ui = null;
// 地図のキャンバス（画面を開くたびに作り直さず、同じものを使い回す）
let mapCv = null, cacheCv = null;

export function showBiz() {
  const now = clock();
  let first = false;
  if (!save.biz || !B.isBiz2(save.biz)) { save.biz = save.biz ? B.fromOld(save.biz, now) : B.newBiz2(now); first = true; persist(); }
  const st = save.biz;
  const mark = st.away;
  B.catchUp(st, now);
  const tabs = save.tabs || (save.tabs = {});
  const node = el(`<div class="screen biz-screen" data-nav="biz">
    <div class="bx-top">
      <div class="bx-r1">
        <button class="iconbtn" id="back" aria-label="ホームへ戻る">‹</button>
        <span class="bx-rank" id="bxrank"></span><span class="bx-star" id="bxstar"></span>
        <span class="bx-sp"></span>${helpBtn('biz', 'bx-help')}${coinPill()}
      </div>
      <div class="bx-r2">
        <div class="bx-cash" id="bxcashbox"><small>$</small><b id="bxcash"></b></div>
        <div class="bx-rate"><b id="bxrate"></b><small>全体 <b id="bxmul"></b></small></div>
      </div>
      <div class="bx-rbar"><i id="bxrbar"></i></div>
      ${WARP ? `<div class="bx-warp"><button data-warp="3600000">+1 時間</button><button data-warp="28800000">+8 時間</button><button data-warp="run">ラン完了</button><span>×${WARP_SPEED}</span></div>` : ''}
    </div>
    <div class="bx-boost" id="bxboost" hidden><span>RUN BOOST</span><b>稼ぎ ×${B.B2.runMul}</b><em id="bxboostt"></em></div>
    <div class="bx-map" id="bxmap">
      <div class="bx-pins" id="bxpins"></div>
      <div class="bx-hud-r"><span>鉱山 <b id="bxmc"></b></span><span>直営店 <b id="bxsc"></b></span></div>
      <div class="bx-hud-l">TAP <b id="bxtap"></b></div>
    </div>
    <div class="bx-guide" id="bxguide" hidden></div>
    <div class="bx-ctrl">
      <div class="bx-tabs">
        <button data-tab="mines">鉱山</button>
        <button data-tab="net">市場・航路<i class="bx-dot" id="bxdnet"></i></button>
        <button data-tab="fin">財務・名石<i class="bx-dot" id="bxdfin"></i></button>
        <button data-tab="ipo">上場<i class="bx-dot" id="bxdipo"></i></button>
      </div>
      <button class="bx-mode" id="bxmode"></button>
    </div>
    <div class="bx-deck" id="bxdeck"></div>
  </div>`);
  show(node);
  $('#back', node).onclick = () => { audio.tap(); showTitle(); };
  if (!mapCv) { mapCv = document.createElement('canvas'); cacheCv = document.createElement('canvas'); }
  mapCv.className = 'bx-cv';
  $('#bxmap', node).prepend(mapCv);
  ui = {
    node, st, tab: tabs.biz || 'mines', buy: tabs.bizBuy || '1', coins: save.coins, lastSave: now, lastTick: performance.now(),
    parts: [], rings: [], pops: [], popAt: {}, acc: {}, cacheKey: '', W: 0, H: 0, dpr: 1, frame: 0,
    down: null, ipoArm: 0, tier: st.cash >= 1000 ? Math.floor(Math.log10(st.cash) / 3) : 0, rank: st.rank, sheetOpen: false,
  };
  if (!['mines', 'net', 'fin', 'ipo'].includes(ui.tab)) ui.tab = 'mines';
  if (!BUY_MODES.includes(ui.buy)) ui.buy = '1';
  syncTabs();
  renderTop();
  renderGuide();
  renderDeck();
  bindInput();
  const seenHints = save.seen.hints || (save.seen.hints = {});
  if (!seenHints.biz && !Object.keys(st.mines).length) {
    seenHints.biz = true;
    persist();
    introSheet();
  }
  // 留守中のまとめ（15 分以上空けて、何か起きていたとき）
  if (mark && !first) {
    const a = B.awaySince(st, mark, now);
    if (a.gone >= 15 * 60e3 && (a.earned > 0 || a.finds || a.rank)) awaySheet(a);
  }
  st.away = B.awayMark(st, now);
  newsCheck();
  requestAnimationFrame(frame);
  setTimeout(tick, 1000);
}

// 初回ガイド：5 段階の軽い目標バー（終わったら自動で消える）
function guideStep(st) {
  if (st.guided) return null;
  const mines = Object.values(st.mines);
  const maxLv = mines.reduce((m, x) => Math.max(m, x.lv), 0);
  if (!mines.length) return { n: 1, txt: '地図タップで $20 貯め、最初の鉱山を開鉱' };
  if (maxLv < 10) return { n: 2, txt: '鉱山を Lv 10 へ強化（節目 ×2）' };
  if (mines.length < 2) return { n: 3, txt: '2 つ目の鉱山を開鉱' };
  if (!Object.keys(st.shops).length) return { n: 4, txt: '「市場・航路」で最初の直営店を出店' };
  if (!st.divTotal && !st.ipos) return { n: 5, txt: '「財務・名石」で配当・名石を確認' };
  st.guided = true;
  return null;
}
function renderGuide() {
  const g = guideStep(ui.st), box = $('#bxguide', ui.node);
  if (!box) return;
  box.hidden = !g;
  if (!g) return;
  setHTML(box, `<span class="bx-gstep">STEP ${g.n}/5</span><span class="bx-gtxt">${g.txt}</span><button class="bx-gbtn" data-g="intro">流れ</button><button class="bx-gx" data-g="skip" aria-label="閉じる">✕</button>`);
}
function introSheet() {
  sheet(`<div class="bx-bt">BUSINESS GUIDE</div><h3 class="bx-ititle">経営の進め方</h3>
    <div class="bx-intro">${BIZ_FLOW.map(([h, p], i) => `<div class="bx-istep"><i>${i + 1}</i><div><b>${h}</b><p>${p}</p></div></div>`).join('')}</div>
    <div class="sht-acts"><button class="btn primary" data-close>はじめる</button></div>`);
}

// 1 秒ごと：時間を進め、デッキと地図のピンを描き直す
function tick() {
  if (!ui || !ui.node.isConnected) { ui = null; return; }
  const st = ui.st;
  if (WARP && WARP_SPEED > 1) addWarp(1000 * (WARP_SPEED - 1));
  const now = clock();
  B.catchUp(st, now);
  st.away = B.awayMark(st, now);
  afterChange(false);
  if (now - ui.lastSave > 15000) { ui.lastSave = now; persist(); }
  setTimeout(tick, 1000);
}

// 状態が変わったあと（acted：自分で操作した）
function afterChange(acted) {
  const st = ui.st;
  if (st.rank > ui.rank) {
    ui.rank = st.rank;
    toast(RANKS[st.rank - 1].name, '企業ランク上昇', 'RANK UP');
    audio.levelUp();
    metaAch();
  }
  renderTop();
  renderGuide();
  renderDeck();
  renderPins();
  // メニューの赤い印は、時間だけで変わるとき（来客が来た・帰った など）も合わせる
  const alert = B.bizAlerts(st, avgRun(), todayStr()).any;
  if (acted || alert !== ui.alert) refreshNav();
  ui.alert = alert;
  if (acted) { persist(); metaAch(); }
  if (save.coins !== ui.coins) { ui.coins = save.coins; refreshCoinPill(); }
  newsCheck();
}

// ---------------------------------------------------------------- 上の計器
function shownCash(now) {
  const st = ui.st;
  const dt = Math.max(0, now - st.last) / 1000;
  return st.cash + B.rate(st) * dt * (B.boosted(st, now) ? B.B2.runMul : 1);
}
function renderTop() {
  const st = ui.st, n = ui.node, now = clock();
  $('#bxrank', n).textContent = RANKS[st.rank - 1].name;
  $('#bxstar', n).textContent = `★${fmt(st.stars)}`;
  $('#bxstar', n).classList.toggle('on', st.stars > 0);
  const cash = shownCash(now);
  $('#bxcash', n).textContent = big(cash);
  // 新しい桁（K → M → B …）に届いたら、数字を一度だけ光らせる
  if (cash >= 1000) {
    const tier = Math.floor(Math.log10(cash) / 3);
    if (tier > ui.tier) { ui.tier = tier; const b = $('#bxcashbox', n); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  }
  const boost = B.boosted(st, now);
  $('#bxrate', n).textContent = `+${usd(B.rate(st) * (boost ? B.B2.runMul : 1))} / 秒`;
  $('#bxmul', n).textContent = `×${mulf(B.gmul(st) * (boost ? B.B2.runMul : 1))}`;
  const r = st.rank, need = B.B2.rankNeed;
  $('#bxrbar', n).style.width = r < RANKS.length ? `${Math.max(0, Math.min(100, (Math.log10(Math.max(1, st.total)) - Math.log10(Math.max(1, need[r - 1]))) / (Math.log10(need[r]) - Math.log10(Math.max(1, need[r - 1]))) * 100)).toFixed(1)}%` : '100%';
  const bb = $('#bxboost', n);
  bb.hidden = !boost;
  if (boost) $('#bxboostt', n).textContent = mmss(st.boost - now);
  n.classList.toggle('boost', boost);
  $('#bxmc', n).textContent = `${Object.keys(st.mines).length}/${B.MINE_IDS.length}`;
  $('#bxsc', n).textContent = `${Object.keys(st.shops).length}/${B.SHOP_IDS.length}`;
  $('#bxtap', n).textContent = `+${usd(Math.max(B.B2.tapMin, B.rate(st) * B.B2.tapFrac))}`;
  const al = B.bizAlerts(st, avgRun(), todayStr());
  $('#bxdnet', n).classList.toggle('on', canBuyNet());
  $('#bxdfin', n).classList.toggle('on', al.div || al.finds > 0);
  $('#bxdipo', n).classList.toggle('on', al.ipo);
}
const canBuyNet = () => B.SHOP_IDS.some((id) => !ui.st.shops[id] && B.shopOpen(ui.st, id) && ui.st.cash >= B.shopCost(id));

// ---------------------------------------------------------------- タブとデッキ
function syncTabs() {
  for (const b of ui.node.querySelectorAll('.bx-tabs button')) b.classList.toggle('on', b.dataset.tab === ui.tab);
  const m = $('#bxmode', ui.node);
  m.textContent = BUY_LABEL[ui.buy];
  m.hidden = ui.tab !== 'mines';
}
function renderDeck() {
  const d = $('#bxdeck', ui.node);
  setHTML(d, ui.tab === 'mines' ? minesHTML() : ui.tab === 'net' ? netHTML() : ui.tab === 'fin' ? finHTML() : ipoHTML());
  fitLine(d, '.bx-nm, .bx-pl, .bx-fac span, .bx-finfo b', 9.5);
}

// 鉱山の一覧：開いた鉱山と、次に開ける 1〜2 か所
function shownMines() {
  const st = ui.st, ids = B.MINE_IDS;
  const owned = ids.filter((id) => st.mines[id]);
  const k = ids.findIndex((id) => !st.mines[id]);
  return { owned, next: k < 0 ? [] : ids.slice(k, k + 2) };
}
function buyN(id) {
  const st = ui.st, m = st.mines[id];
  if (!m) return 1;
  if (ui.buy === 'next') return B.nextMs(m.lv) - m.lv;
  if (ui.buy === 'max') return Math.max(1, B.lvAfford(st, id));
  return 1;
}
function minesHTML() {
  const st = ui.st, { owned, next } = shownMines();
  const tot = B.rate(st), g = B.gmul(st), cash = shownCash(clock());
  let top = null, topR = 0;
  for (const id of owned) { const r = B.mineRate(st, id); if (r > topR) { topR = r; top = id; } }
  const rows = owned.map((id) => {
    const m = st.mines[id], gem = B.mainGem(id), r = B.mineRate(st, id) * g;
    const n = buyN(id), cost = B.lvCost(st, id, n), ok = cash >= cost;
    const nm = B.nextMs(m.lv), prev = [0, ...B.B2.ms.map(([l]) => l)].filter((l) => l <= m.lv).pop();
    const p = Math.min(100, ((m.lv - prev) / (nm - prev)) * 100);
    const msx = (B.B2.ms.find(([l]) => l === nm) || [0, 0])[1];
    const share = tot > 0 ? Math.round((r / tot) * 100) : 0;
    const fm = B.facMulOf(id, m.fac);
    const label = ui.buy === 'max' ? `MAX +${n}` : ui.buy === 'next' ? `→Lv ${nm}` : '+1';
    return `<div class="bx-card bx-mine${ok ? ' can' : ''}${p >= 75 ? ' near' : ''}${id === top && owned.length > 1 ? ' top' : ''}" style="--mc:${gemColor(gem)}">
      <img class="bx-ic" src="${gemIcon(gem)}" alt="">
      <div class="bx-body">
        <div class="bx-h"><b class="bx-nm">${gemName(gem)}</b><i class="bx-topm">TOP</i><span class="bx-lv">Lv ${m.lv}</span></div>
        <div class="bx-s"><span class="bx-pl">${PLACES[id].name}</span><b>+${usd(r)}/秒<small>${share < 1 && r > 0 ? '<1' : share}%</small></b></div>
        <div class="bx-f"><button class="bx-fac${fm >= B.B2.routeMul ? ' route' : ''}" data-act="fac" data-id="${id}"><span>→ ${facName(m.fac)}</span><em>×${fm}</em></button></div>
        <div class="bx-ms"><span>次の節目 Lv ${nm}</span><b>${msx ? `稼ぎ ×${msx}` : ''}</b></div>
        <div class="bx-bar"><i style="width:${p.toFixed(1)}%"></i></div>
      </div>
      <button class="bx-buy${ok ? ' ok' : ''}" data-buy="${id}"><small>${label}</small><b>${usd(cost)}</b></button>
    </div>`;
  });
  next.forEach((id, i) => {
    const gem = B.mainGem(id), cost = B.lvCost(st, id, 1), open = B.mineOpen(st, id), ok = open && cash >= cost;
    const lock = MINES[id].r > st.rank ? `🔒 ランク ${MINES[id].r}「${RANKS[MINES[id].r - 1].name}」` : i > 0 ? '🔒 前の鉱山を開く' : '';
    rows.push(`<div class="bx-card bx-mine new${ok ? ' can' : ''}${lock ? ' locked' : ''}" style="--mc:${gemColor(gem)}">
      <img class="bx-ic" src="${gemIcon(gem)}" alt="">
      <div class="bx-body">
        <div class="bx-h"><b class="bx-nm">${gemName(gem)}</b></div>
        <div class="bx-s"><span class="bx-pl">${PLACES[id].name}</span></div>
        <div class="bx-s"><span class="bx-lock">${lock || '提携工場を選んで開鉱'}</span></div>
      </div>
      ${lock ? `<span class="bx-buy"><small>開く</small><b>${usd(cost)}</b></span>` : `<button class="bx-buy${ok ? ' ok' : ''}" data-act="fac" data-id="${id}"><small>開く</small><b>${usd(cost)}</b></button>`}
    </div>`);
  });
  return rows.join('');
}

// 市場（直営店）と名ルート
function netHTML() {
  const st = ui.st, cash = shownCash(clock());
  const shops = [];
  let lockShown = false;
  B.SHOP_IDS.forEach((id, k) => {
    const own = !!st.shops[id], open = B.shopOpen(st, id), cost = B.shopCost(id), ok = !own && open && cash >= cost;
    if (!own && !open) { if (lockShown) return; lockShown = true; }
    const mul = B.B2.shopMul[k];
    shops.push(`<div class="bx-card bx-shop${own ? ' own' : ''}${ok ? ' can' : ''}${!open ? ' locked' : ''}">
      <span class="bx-sico">${SHOP_SVG}</span>
      <div class="bx-body"><div class="bx-h"><b class="bx-nm">${shopName(id)}</b></div><div class="bx-s"><span>全体の稼ぎ <em>×${mul}</em></span></div></div>
      ${own ? '<span class="bx-buy on"><small>出店済み</small><b>ACTIVE</b></span>' : !open ? `<span class="bx-buy"><small>🔒 ランク ${B.B2.shopR[k]}</small><b>${usd(cost)}</b></span>` : `<button class="bx-buy${ok ? ' ok' : ''}" data-act="shop" data-id="${id}"><small>出店</small><b>${usd(cost)}</b></button>`}
    </div>`);
  });
  const vis = new Set([...Object.keys(st.mines), ...shownMines().next]);
  const found = B.ROUTES2.filter((r) => st.routes[r.id]);
  const hint = B.ROUTES2.filter((r) => !st.routes[r.id] && vis.has(r.mine));
  const rest = B.ROUTES2.length - found.length - hint.length;
  const routes = found.map((r) => `<div class="bx-card bx-route found" style="--mc:${gemColor(B.mainGem(r.mine))}">
      <div class="bx-body"><div class="bx-h"><b class="bx-nm">${r.name}</b><em class="bx-x">×${B.B2.routeMul}</em></div>
      <div class="bx-way">${PLACES[r.mine].name}<i></i>${facName(r.fac)}</div><p class="bx-d">${r.d}</p></div>
    </div>`).concat(hint.map((r) => `<div class="bx-card bx-route" style="--mc:${gemColor(B.mainGem(r.mine))}">
      <div class="bx-body"><div class="bx-h"><b class="bx-nm">？？？</b><span class="bx-pl">${PLACES[r.mine].name}・${gemName(B.mainGem(r.mine))}</span></div><p class="bx-d">${r.hint}</p></div>
      ${ui.st.mines[r.mine] ? `<button class="bx-buy" data-act="fac" data-id="${r.mine}"><small>工場変更</small><b>→</b></button>` : ''}
    </div>`));
  return `<div class="bx-sec"><span>MARKETS</span><b>直営店</b><em>${Object.keys(st.shops).length} / ${B.SHOP_IDS.length}</em></div>${shops.join('')}
    <div class="bx-sec"><span>GOLDEN ROUTES</span><b>名ルート</b><em>${found.length} / ${B.ROUTES2.length}</em></div>${routes.join('')}
    ${rest > 0 ? `<div class="bx-note">未開放の名ルート：残り ${rest} 件</div>` : ''}`;
}
const SHOP_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 8.5h13l-1 11.5h-11z"/><path d="M9 8.5V7a3 3 0 0 1 6 0v1.5"/></svg>';

// 財務・名石（配当・増資・伝説の宝石充当・名石と宝物庫）
function finHTML() {
  const st = ui.st, now = clock(), avg = avgRun(), today = todayStr();
  const cap = B.divCap(st, avg), left = B.divLeft(st, avg, today), pay = B.divPayable(st, avg, today), rate = B.divRate(st, avg);
  const boost = B.boosted(st, now);
  const legend = legendsOpen() ? (() => {
    const can = B.legendAvail(st, avg);
    let next = null;
    for (const L of LEGENDS) {
      const gs = (save.legends || {})[L.id] || { step: 0 };
      if (gs.done) continue;
      const c = L.steps[gs.step || 0].cost;
      if (!next || c < next.c) next = { L, c };
    }
    return `<div class="bx-subsec">LEGEND FUNDING</div>
      <div class="bx-kv"><span>伝説の宝石</span><b>完成 ${legendsDone(save)} / ${LEGENDS.length}</b></div>
      <div class="bx-kv"><span>充当可能額</span><b>${fmt(can)} コイン分</b></div>
      ${next ? `<div class="bx-kv"><span>最短工程（${next.L.name}）</span><b>${fmt(next.c)} コイン</b></div>` : ''}
      <button class="btn small bx-wide" data-act="legends">伝説の宝石へ</button>`;
  })() : '';
  const finds = st.finds.map((f) => `<button class="bx-find" data-act="find" data-id="${f.id}" style="--mc:${gemColor(f.gem)}"><img src="${f.raw ? roughIcon('mystic', gemColor(f.gem), 72) : gemIcon(f.gem)}" alt=""><span class="bx-finfo"><b>${f.name}</b><small>${f.raw ? `原石・${f.raw.toFixed(2)} ct` : `${gemName(f.gem)}・${f.ct.toFixed(2)} ct`}</small></span>${f.raw ? '<em>磨く</em>' : gradeBadge(f.g)}</button>`).join('');
  const vault = st.vault.map((f) => `<button class="bx-vitem" data-act="vault" data-id="${f.id}" style="--mc:${gemColor(f.gem)}"><img src="${gemIcon(f.gem)}" alt=""><span>${f.name}</span>${gradeBadge(f.g)}</button>`).join('');
  return `<div class="bx-box">
      <div class="bx-bt">DIVIDEND</div><h3>配当</h3>
      <div class="bx-kv"><span>本日枠</span><b>${fmt(cap - left)} / ${fmt(cap)} コイン</b></div>
      ${pay > 0 ? `<button class="btn primary bx-wide" data-act="div">配当を受取<span class="sub">＋${fmt(pay)} コイン</span></button>` : `<button class="btn bx-wide" disabled>${left ? `受取まで あと ${usd(Math.max(0, rate - st.cash))}` : '本日分 受取済'}</button>`}
      <div class="bx-kv bx-divline"><span>ランブースト</span><b>${boost ? `稼働中 ×${B.B2.runMul}・残り ${mmss(st.boost - now)}` : `ラン完了で ${B.B2.runMin} 分間 ×${B.B2.runMul}`}</b></div>
    </div>
    <div class="bx-box">
      <div class="bx-bt">CAPITAL</div><h3>増資</h3>
      <div class="bx-kv"><span>換算レート</span><b>1 コイン = ${usd(B.investRate(st, avg))}</b></div>
      <button class="btn bx-wide" data-act="invest" ${save.coins >= INVEST_MIN ? '' : 'disabled'}>増資する<span class="sub">所持 ${fmt(save.coins)} コイン</span></button>
      ${legend}
    </div>
    <div class="bx-box gold">
      <div class="bx-bt">TREASURY</div><h3>名石・宝物庫</h3>
      ${finds ? `<div class="bx-finds">${finds}</div>` : ''}
      <div class="bx-kv"><span>宝物庫</span><b>${st.vault.length} / ${FIND.vaultCap}・配当上限 +${Math.round(B.vaultBonus(st) * 100)}%</b></div>
      ${vault ? `<div class="bx-vault">${vault}</div>` : ''}
    </div>`;
}

// 上場（★）・事業記録
function ipoHTML() {
  const st = ui.st;
  const gain = B.starGain(st);
  const nextRun = B.B2.starS * Math.pow(10, Math.sqrt((st.starBest + 1) / B.B2.starA));
  const perks = Object.entries(B.B2.auto).map(([k, need]) => {
    const on = st.stars >= need, tog = k !== 'off' && on;
    return `<div class="bx-perk${on ? ' on' : ''}"><b>★${need}</b><span>${AUTO_TXT[k]}</span>${tog ? `<button class="bx-tog${st.auto[k] !== false ? ' on' : ''}" data-act="auto" data-k="${k}">${st.auto[k] !== false ? 'ON' : 'OFF'}</button>` : `<i>${on ? '解放済' : ''}</i>`}</div>`;
  }).join('');
  const armed = ui.ipoArm > performance.now();
  const ipoBtn = gain >= 1
    ? `<button class="btn primary bx-wide" data-act="ipo">${armed ? '再タップで確定（鉱山・直営店を初期化）' : `再上場を実行<span class="sub">★+${fmt(gain)}</span>`}</button>`
    : `<button class="btn bx-wide" disabled>次 ★+1：今回稼ぎ ${usd(nextRun)}</button>`;
  return `<div class="bx-box gold">
      <div class="bx-bt">RE-IPO</div><h3>再上場</h3>
      <div class="bx-kv"><span>保有 ★</span><b>${fmt(st.stars)}（全体 ×${mulf(B.starMul(st))}）</b></div>
      <div class="bx-kv"><span>今回稼ぎ</span><b>${usd(st.run)}</b></div>
      <div class="bx-perks">${perks}</div>
      ${ipoBtn}
    </div>
    <div class="bx-box">
      <div class="bx-bt">LEDGER</div><h3>事業記録</h3>
      <div class="bx-kv"><span>累計稼ぎ</span><b>${usd(st.total)}</b></div>
      <div class="bx-kv"><span>放置上限</span><b>${B.offCap(st) / 3600e3} 時間</b></div>
      <div class="bx-kv"><span>再上場</span><b>${st.ipos} 回</b></div>
      <div class="bx-kv"><span>商談成立</span><b>${st.stat.vip} 回</b></div>
      <div class="bx-kv"><span>累計配当</span><b>${fmt(st.divTotal)} コイン</b></div>
    </div>`;
}

// ---------------------------------------------------------------- 地図の通知ドック（名石・来客：左上の空き海域に配置しアジアの鉱山を隠さない）
function renderPins() {
  const st = ui.st, box = $('#bxpins', ui.node);
  if (!box) return;
  const pins = [];
  // call：メニューの赤い印の元になっているもの（未決定の名石・まだ開いていない来客）は、脈打って知らせる
  const pin = (call, html) => pins.push(`<span class="bx-pw${call ? ' call' : ''}">${html}</span>`);
  if (st.finds.length) { const f = st.finds[0]; pin(true, `<button class="bx-pin" data-act="find" data-id="${f.id}">◆ 名石${st.finds.length > 1 ? ` ×${st.finds.length}` : ''}</button>`); }
  if (st.vip) pin(!st.vip.seen, `<button class="bx-pin vip" data-act="vip">♛ ${B.vipKind(st.vip).name}</button>`);
  setHTML(box, pins.join(''));
}

// ---------------------------------------------------------------- 押す操作
// デッキの購入は、指を離したときに買う（スクロールの途中で誤って買わないように。動いたら取り消す）
function bindInput() {
  const n = ui.node, deck = $('#bxdeck', n);
  for (const b of n.querySelectorAll('.bx-tabs button')) b.onclick = () => {
    audio.tap(); ui.tab = b.dataset.tab; save.tabs.biz = ui.tab; ui.ipoArm = 0;
    if ((ui.tab === 'fin' || ui.tab === 'ipo') && !ui.st.guided && Object.keys(ui.st.shops).length) { ui.st.guided = true; renderGuide(); persist(); }
    syncTabs(); renderDeck(); deck.scrollTop = 0;
  };
  $('#bxguide', n).addEventListener('click', (e) => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    audio.tap();
    if (b.dataset.g === 'intro') introSheet();
    else { ui.st.guided = true; renderGuide(); persist(); }
  });
  $('#bxmode', n).onclick = () => {
    audio.tap(); ui.buy = BUY_MODES[(BUY_MODES.indexOf(ui.buy) + 1) % BUY_MODES.length]; save.tabs.bizBuy = ui.buy; syncTabs(); renderDeck();
  };
  deck.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('[data-buy],[data-act]');
    ui.down = b ? { b, x: e.clientX, y: e.clientY } : null;
  });
  deck.addEventListener('pointermove', (e) => {
    if (ui.down && Math.hypot(e.clientX - ui.down.x, e.clientY - ui.down.y) > 10) ui.down = null;
  });
  deck.addEventListener('pointercancel', () => { ui.down = null; });
  deck.addEventListener('pointerup', (e) => {
    const d = ui.down;
    ui.down = null;
    if (!d || !d.b.isConnected || d.b.disabled || !d.b.contains(e.target.closest('[data-buy],[data-act]') || e.target)) return;
    act(d.b);
  });
  $('#bxpins', n).addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) act(b); });
  const map = $('#bxmap', n);
  map.addEventListener('pointerdown', (e) => { if (!e.target.closest('.bx-pin')) mapTap(e); });
  for (const b of n.querySelectorAll('[data-warp]')) b.onclick = () => {
    const st = ui.st;
    if (b.dataset.warp === 'run') B.runBoost(st, clock());
    else { addWarp(+b.dataset.warp); B.catchUp(st, clock()); }
    audio.tap();
    afterChange(true);
  };
}

function act(b) {
  const st = ui.st, d = b.dataset, now = clock();
  B.catchUp(st, now);
  if (d.buy) {
    const id = d.buy, m = st.mines[id];
    const before = m.lv, n = ui.buy === 'max' ? B.lvAfford(st, id) : buyN(id);
    if (!(n >= 1) || !B.levelUp(st, id, n)) { audio.tap(); return; }
    const mul = B.msMul(m.lv) / B.msMul(before);
    if (mul > 1) { audio.levelUp(); haptic(); spark(PLACES[id], gemColor(B.mainGem(id)), `×${mulf(mul)}`, 26); }
    else { audio.select(); spark(PLACES[id], gemColor(B.mainGem(id)), `+${m.lv - before}`, 14); }
    afterChange(true);
    return;
  }
  switch (d.act) {
    case 'fac': audio.tap(); partnerSheet(d.id); return;
    case 'shop':
      if (B.buyShop(st, d.id)) { audio.bigWin(); haptic(); spark(PLACES[d.id], '#f0c252', SHOP_EN[d.id], 28); afterChange(true); } else audio.tap();
      return;
    case 'auto': audio.tap(); st.auto[d.k] = st.auto[d.k] === false; afterChange(true); return;
    case 'ipo': {
      if (ui.ipoArm < performance.now()) { audio.select(); ui.ipoArm = performance.now() + 4000; renderDeck(); setTimeout(() => { if (ui && ui.tab === 'ipo') renderDeck(); }, 4100); return; }
      ui.ipoArm = 0;
      const before = st.stars;
      B.payDividend(st, avgRun(), todayStr());
      const g = B.ipo(st, now);
      if (!g) return;
      audio.bigWin(); haptic();
      ui.parts.length = 0;
      ipoSheet(g, before);
      afterChange(true);
      return;
    }
    case 'div': {
      const n = B.payDividend(st, avgRun(), todayStr());
      if (n > 0) { save.coins += n; save.totalCoins += n; audio.bigWin(); haptic(); afterChange(true); } else audio.tap();
      return;
    }
    case 'invest': audio.tap(); investSheet(); return;
    case 'legends': audio.tap(); persist(); import('./legends.js').then((m) => m.showLegends(() => showBiz())); return;
    case 'find': audio.tap(); findSheet(+d.id, 'find'); return;
    case 'vault': audio.tap(); findSheet(+d.id, 'vault'); return;
    case 'vip': audio.tap(); vipSheet(); return;
    default:
  }
}

// 地図を押す：今の稼ぎの少し（最初の数分は鉱山を開く資金になる）。近くの鉱山からは光が飛ぶ
function mapTap(e) {
  const st = ui.st, r = $('#bxmap', ui.node).getBoundingClientRect();
  const x = e.clientX - r.left, y = e.clientY - r.top;
  const v = B.tap(st);
  audio.tap();
  let col = '#5be0a4';
  for (const id in st.mines) {
    const P = PLACES[id];
    if (Math.hypot(sx(P.lon) - x, sy(P.lat) - y) < 24) {
      col = gemColor(B.mainGem(id));
      if (!ui.lite) for (let k = 0; k < 3; k++) launch(id, k * 0.06);
      break;
    }
  }
  ui.rings.push({ x, y, c: col, r: 2, max: 18, a: 0.9 });
  if (ui.pops.length < 12) ui.pops.push({ x, y: y - 4, c: col, t: '+' + usd(v), a: 1, vy: -22 });
  renderTop();
}

// ---------------------------------------------------------------- シート
function sheet(html, bind) {
  const owner = ui;
  owner.sheetOpen = true;
  return openSheet(`<div class="bx-sheet">${html}</div>`, (sh, cl) => {
    const ov = sh.closest('.sht-over'), wrap = $('.bx-sheet', sh);
    // シートが閉じたら、知らせ（名ルートなど）をまた出せるようにする
    new MutationObserver((_, o) => { if (!ov.isConnected) { o.disconnect(); owner.sheetOpen = false; if (ui === owner && ui.node.isConnected) newsCheck(); } }).observe(ov.parentNode, { childList: true });
    sh.addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b && !b.disabled && bind) bind(b.dataset.s, b, wrap, cl); });
    if (bind) bind('init', null, wrap, cl);
  });
}

// 提携工場を選ぶ（鉱山を開くとき・選び直すとき）
function partnerSheet(id) {
  const st = ui.st, gem = B.mainGem(id), m = st.mines[id];
  const route = B.ROUTES2.find((r) => r.mine === id);
  const render = () => {
    const L = B.partners(st, id).sort((a, b) => (b.mul == null ? 9 : b.mul) - (a.mul == null ? 9 : a.mul));
    const locked = Object.keys(FACTORIES)
      .filter((f) => FACTORIES[f].r > st.rank && B.canCut(f, gem))
      .sort((a, b) => FACTORIES[a].r - FACTORIES[b].r);
    const cost = m ? B.refacCost(st, id) : B.lvCost(st, id, 1);
    const routeR = route ? FACTORIES[route.fac].r : 0;
    const hintHead = routeR > st.rank ? `名ルート手がかり（ランク ${routeR}「${RANKS[routeR - 1].name}」で解放）` : '名ルート手がかり（一致で稼ぎ ×3）';
    return `<div class="sht-head"><img class="sht-ico" src="${gemIcon(gem)}" alt=""><div><div class="sht-name">${gemName(gem)}</div><div class="sht-sub">${PLACES[id].name}（${PLACES[id].country}）</div></div></div>
      <div class="bx-phead"><b>提携工場の選択</b><small>原石を磨く工場を指定。企業ランクの上昇で工場が増えます。</small></div>
      ${route && !st.routes[route.id] ? `<div class="bx-hint"><b>${hintHead}</b>${route.hint}</div>` : ''}
      <div class="bx-plist">${L.map((p) => {
        const cur = m && m.fac === p.fac;
        const tag = p.mul == null ? '?' : `×${p.mul}`;
        const why = p.route ? '名ルート' : p.mul == null ? '' : p.mul > 1 ? '得意分野' : '';
        return `<button class="bx-prow${cur ? ' cur' : ''}${p.route ? ' route' : ''}" data-s="pick" data-f="${p.fac}" ${cur ? 'disabled' : ''}><span><b>${facName(p.fac)}</b><small>${PLACES[p.fac].country}${why ? `・${why}` : ''}${cur ? '・提携中' : ''}</small></span><em>${tag}</em></button>`;
      }).join('')}</div>
      ${locked.length ? `<div class="bx-psec">今後のランクで解放</div><div class="bx-plist">${locked.map((f) => {
        const r = FACTORIES[f].r;
        return `<div class="bx-prow locked"><span><b>${facName(f)}</b><small>${PLACES[f].country}</small></span><em>🔒 R${r} ${RANKS[r - 1].name}</em></div>`;
      }).join('')}</div>` : ''}
      <div class="sht-note">${m ? `変更手数料 ${usd(cost)}（稼ぎ ${B.B2.refacMin} 分ぶん）` : `開鉱コスト ${usd(cost)}`}</div>`;
  };
  sheet(render(), (k, b, wrap, close) => {
    if (k !== 'pick') return;
    const now = clock();
    B.catchUp(st, now);
    const routesBefore = Object.keys(st.routes).length;
    const ok = m ? B.setPartner(st, id, b.dataset.f, now) : B.openMine(st, id, b.dataset.f, now);
    if (!ok) { audio.tap(); b.classList.add('ng'); setTimeout(() => b.classList.remove('ng'), 400); return; }
    if (m) audio.select(); else { audio.bigWin(); haptic(); spark(PLACES[id], gemColor(gem), 'OPEN', 26); }
    close();
    afterChange(true);
    if (Object.keys(st.routes).length > routesBefore) newsCheck();
  });
}

// 名ルートを見つけたとき・再上場したとき・留守のまとめ
function newsCheck() {
  const st = ui.st;
  if (ui.sheetOpen) return;
  while (st.news.length) {
    const n = st.news.shift();
    if (n.k !== 'route') continue;
    const r = B.ROUTES2.find((x) => x.id === n.id);
    if (!r) continue;
    audio.bigWin();
    sheet(`<div class="bx-big"><div class="bx-bt">GOLDEN ROUTE</div><img class="bx-bimg" src="${gemIcon(B.mainGem(r.mine))}" alt=""><b class="bx-bname">${r.name}</b>
      <div class="bx-way">${PLACES[r.mine].name}<i></i>${facName(r.fac)}</div><p class="bx-d">${r.d}</p>
      <div class="bx-res">この鉱山の稼ぎ <b>×${B.B2.routeMul}</b></div></div>
      <div class="sht-acts"><button class="btn primary" data-close>OK</button></div>`);
    return;
  }
}
function ipoSheet(g, before) {
  const st = ui.st;
  const opened = Object.entries(B.B2.auto).filter(([, need]) => before < need && st.stars >= need).map(([k]) => AUTO_TXT[k]);
  sheet(`<div class="bx-big"><div class="bx-bt">RE-IPO</div><b class="bx-bname">★+${fmt(g)}</b>
    <div class="bx-res">★${fmt(st.stars)}・全体 <b>×${mulf(B.starMul(st))}</b></div>
    ${opened.length ? `<div class="bx-opened">${opened.map((t) => `<div>◆ ${t}</div>`).join('')}</div>` : ''}
    <div class="bx-res">最初の資金 <b>${usd(st.cash)}</b></div></div>
    <div class="sht-acts"><button class="btn primary" data-close>OK</button></div>`);
}
function awaySheet(a) {
  const st = ui.st;
  sheet(`<div class="bx-big"><div class="bx-bt">WELCOME BACK</div><b class="bx-bname">${minf(a.gone / 60e3)}</b>
    <div class="bx-bigv">+${usd(a.earned)}</div>
    ${a.capped ? `<div class="sht-note">放置上限 ${B.offCap(st) / 3600e3} 時間分まで計上</div>` : ''}
    <div class="sht-body">${a.finds ? `<div class="sht-kv"><span>発掘名石</span><b>${a.finds} 点</b></div>` : ''}${a.vip ? '<div class="sht-kv"><span>来客</span><b>来店中</b></div>' : ''}${a.rank ? `<div class="sht-kv"><span>企業ランク</span><b>${RANKS[a.rank - 1].name}</b></div>` : ''}</div></div>
    <div class="sht-acts"><button class="btn primary" data-close>OK</button></div>`);
}

// 名石：磨く・宝物庫に飾る・オークションに出す
function findSheet(id, from) {
  const st = ui.st;
  const get = () => (from === 'vault' ? st.vault : st.finds).find((x) => x.id === id);
  const f0 = get();
  if (!f0) return;
  let res = null;
  const render = () => {
    const f = res ? res.f : get();
    const P = PLACES[f.mine];
    const head = `<div class="bx-big"><div class="bx-bt">${from === 'vault' ? 'TREASURY' : 'FAMOUS FIND'}</div>
      <img class="bx-bimg${f.raw ? ' rough' : ''}" src="${f.raw ? roughIcon('mystic', gemColor(f.gem), 120) : gemIcon(f.gem)}" alt="">
      <b class="bx-bname">${f.name}</b><div class="sht-sub">${P.name}（${P.country}）の${gemName(f.gem)}</div>
      ${f.raw ? `<div class="bx-res">原石 <b>${f.raw.toFixed(2)} ct</b></div>` : `<div class="bx-res">${gradeBadge(f.g)} <b>${f.ct.toFixed(2)} ct</b>${f.score != null ? `・精度 ${Math.round(f.score * 100)}%` : ''}</div>`}</div>`;
    let acts;
    if (res) acts = `<div class="bx-res">落札額 <b>${usd(res.v)}</b></div><div class="sht-acts"><button class="btn primary" data-close>OK</button></div>`;
    else if (f.raw) acts = `<div class="sht-acts"><button class="btn primary" data-s="polish">磨く<span class="sub">精度で品質・カラット決定</span></button><button class="btn" data-close>あとで</button></div>`;
    else {
      const v = B.findValue(st, f);
      acts = `<div class="sht-acts">
        ${from === 'find' ? `<button class="btn primary" data-s="keep" ${B.vaultFull(st) ? 'disabled' : ''}>宝物庫へ収蔵<span class="sub">${B.vaultFull(st) ? '上限到達' : `配当上限 +${Math.round(FIND.vaultBonus * 100)}%`}</span></button>` : ''}
        <button class="btn" data-s="sell">オークション出品<span class="sub">想定 ${usd(v * FIND.sell[0])}〜${usd(v * FIND.sell[1])}</span></button>
        <button class="btn" data-close>${from === 'find' ? 'あとで' : '閉じる'}</button></div>`;
    }
    return head + acts;
  };
  sheet(render(), (k, b, wrap, close) => {
    const mount = () => { const img = $('.bx-bimg:not(.rough)', wrap); if (img) mountLiveGem(img, (res ? res.f : get()).gem); };
    if (k === 'init') { mount(); return; }
    const now = clock();
    B.catchUp(st, now);
    if (k === 'polish') {
      const f = get();
      audio.select();
      close();
      polishMini({
        tier: 'mystic', gemId: f.gem, en: 'MASTERPIECE', jp: f.name,
        quit: () => showBiz(),
        done: (score, grade) => {
          B.polishFind(save.biz, f.id, score, grade);
          persist();
          if (grade >= 4) { audio.bigWin(); haptic(); } else if (grade >= 3) audio.levelUp(); else audio.chestOpen();
          showBiz();
          findSheet(f.id, 'find');
        },
      });
      return;
    }
    if (k === 'keep') {
      if (B.keepFind(st, id)) { audio.levelUp(); haptic(); close(); afterChange(true); }
      return;
    }
    if (k === 'sell') {
      const r = B.sellFind(st, id);
      if (!r) return;
      res = r;
      audio.bigWin(); haptic();
      setHTML(wrap, render());
      mount();
      afterChange(true);
    }
  });
}

// 来客：言い値を選んで交渉する
function vipOdds(K, a) {
  const [lo, hi] = K.budget, at = (x) => Math.max(0, Math.min(1, (hi - Math.max(lo, x)) / (hi - lo)));
  const sold = at(a), reach = at(a / B.VIP_OVER);
  return { sold, counter: reach - sold, left: 1 - reach };
}
// 増資：入れる額をつまみで選ぶ（所持コインの桁に合わせて、少額から全額まで。割合のボタンも）
const INVEST_MIN = 100;
function investSheet() {
  const max = Math.floor(save.coins), lo = INVEST_MIN, st = ui.st;
  if (max < lo) return;
  // つまみの位置 0〜100 ⇔ 額（桁で均等。上 2 桁に丸める）。右端はちょうど全額
  const round = (v) => { const u = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.max(lo, Math.min(max, Math.round(v / u) * u)); };
  const amount = (p) => (p >= 100 || max === lo ? max : round(lo * (max / lo) ** (p / 100)));
  const pos = (v) => (max === lo ? 100 : (Math.log(v / lo) / Math.log(max / lo)) * 100);
  let n = lo;
  openSheet(`<div class="sht-head"><img class="sht-ico" src="${coinIcon(96)}" alt=""><div><div class="sht-name">増資</div><div class="sht-sub">1 コイン = ${usd(B.investRate(st, avgRun()))}</div></div></div>
    <div class="sht-body bx-inv"><div class="bi-n"><b id="bin"></b><span>コイン</span></div>
      <input type="range" id="bir" min="0" max="100" step="0.5" aria-label="増資する額">
      <div class="qty-q">${[[0.01, '1%'], [0.1, '10%'], [0.5, '50%'], [1, '全額']].map(([k, t]) => `<button class="btn small" data-k="${k}" ${max * k >= lo ? '' : 'disabled'}>${t}</button>`).join('')}</div>
      <div class="sht-kv"><span>増える資金</span><b class="up" id="biu"></b></div>
      <div class="sht-kv"><span>残るコイン</span><b id="bil"></b></div></div>
    <div class="sht-acts"><button class="btn big primary" data-sact>増資する</button><button class="btn" data-close>閉じる</button></div>`, (sh, close) => {
    const bar = $('#bir', sh);
    const set = (v, moved) => {
      n = v;
      if (!moved) bar.value = pos(v);
      $('#bin', sh).textContent = fmt(n);
      $('#biu', sh).textContent = `＋${usd(n * B.investRate(st, avgRun()))}`;
      $('#bil', sh).textContent = fmt(max - n);
      sh.querySelectorAll('[data-k]').forEach((b) => b.classList.toggle('on', n === Math.max(lo, Math.floor(max * +b.dataset.k))));
    };
    bar.oninput = () => set(amount(+bar.value), true);
    sh.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { audio.tap(); set(Math.max(lo, Math.floor(max * +b.dataset.k))); }));
    set(Math.max(lo, Math.floor(max * 0.1)));
    let used = false;
    $('[data-sact]', sh).onclick = () => {
      if (used || save.coins < n) return;
      used = true;
      save.coins -= n;
      B.catchUp(st, clock());
      B.invest(st, n, avgRun());
      audio.bigWin();
      haptic();
      afterChange(true);
      close();
    };
  });
}
function vipSheet() {
  const st = ui.st, v0 = st.vip;
  if (!v0) return;
  // 見たら印の動きと、メニューの赤い印をその場で止める
  if (!v0.seen) { v0.seen = true; afterChange(true); }
  const K = B.vipKind(v0);
  let res = null;
  const render = () => {
    const v = st.vip || v0;
    const head = `<div class="sht-head"><img class="sht-ico" src="${gemIcon(v.gem)}" alt=""><div><div class="sht-name">${K.name}</div><div class="sht-sub">${shopName(v.shop)} ／ ${gemName(v.gem)}を所望</div></div></div>
      <div class="sht-kv"><span>予算目安</span><b>×${K.budget[0]}〜${K.budget[1]}</b></div>`;
    if (res) {
      return `${head}<div class="bx-res">${res.r === 'sold' ? `×${res.m.toFixed(2)} で成約 <b>+${usd(res.v)}</b>` : res.no ? '辞退しました' : '商談不成立'}</div><div class="sht-acts"><button class="btn primary" data-close>OK</button></div>`;
    }
    if (v.counter) {
      return `${head}<div class="bx-say">提示「×${v.counter.m.toFixed(2)}」<b>+${usd(B.vipValue(st, v.counter.m))}</b></div>
        <div class="sht-acts"><button class="btn primary" data-s="yes">売却する</button><button class="btn" data-s="no">辞退</button></div>`;
    }
    return `${head}<div class="sht-note">提示倍率 × 稼ぎ ${B.B2.vipMin} 分ぶんで取引。予算超過幅が大きいと不成立。</div>
      <div class="bx-asks">${VIP.asks.map((a) => { const o = vipOdds(K, a); return `<button class="btn" data-s="ask" data-a="${a}"><b>×${a}</b><span class="sub">+${usd(B.vipValue(st, a))}</span><span class="sub">即決 ${Math.round(o.sold * 100)}%${o.left > 0.005 ? `・不成立 ${Math.round(o.left * 100)}%` : ''}</span></button>`; }).join('')}</div>
      <div class="sht-acts"><button class="btn" data-close>保留（残り ${minf((v.until - clock()) / 60e3)}）</button></div>`;
  };
  sheet(render(), (k, b, wrap) => {
    if (k === 'init') return;
    const now = clock();
    B.catchUp(st, now);
    let r = null;
    if (k === 'ask') r = B.vipAsk(st, +b.dataset.a, now);
    else if (k === 'yes' || k === 'no') { r = B.vipAnswer(st, k === 'yes', now); if (r) r.no = k === 'no'; }
    if (!r) { audio.tap(); return; }
    if (r.r !== 'counter') res = r;
    if (r.r === 'sold') { audio.bigWin(); haptic(); } else if (r.r === 'counter') audio.select(); else audio.tap();
    setHTML(wrap, render());
    afterChange(true);
  });
}

// ---------------------------------------------------------------- 世界地図（2 段の航路）
// 1 段目：鉱山 → 提携工場（宝石の色の小さな光）。2 段目：工場 → 直営店（白いひし形の光と宝石の色の尾）。
// 動かない部分（大陸・航路・印）は cacheCv に描いておき、毎回はその絵と光の粒だけを描く
const sx = (lon) => (projX(lon) / MAP_W) * ui.W;
const sy = (lat) => (projY(lat) / MAP_H) * ui.H;
const at = (pid) => ({ x: sx(PLACES[pid].lon), y: sy(PLACES[pid].lat) });
function arc(a, b, lift) {
  const p0 = at(a), p1 = at(b);
  const d = Math.hypot(p1.x - p0.x, p1.y - p0.y);
  return { p0, p1, cp: { x: (p0.x + p1.x) / 2, y: Math.min(p0.y, p1.y) - Math.min(44, Math.max(10, d * lift)) } };
}
const qp = (A, t) => { const u = 1 - t; return { x: u * u * A.p0.x + 2 * u * t * A.cp.x + t * t * A.p1.x, y: u * u * A.p0.y + 2 * u * t * A.cp.y + t * t * A.p1.y }; };
const marketsOf = (st) => { const s = Object.keys(st.shops); return s.length ? s : ['tokyo']; };

function sizeMap() {
  const box = $('#bxmap', ui.node);
  const W = box.clientWidth, H = box.clientHeight;
  const lite = !!save.settings.lite, ultra = lite && !!save.settings.ultra;
  const dpr = lite ? 1 : Math.min(window.devicePixelRatio || 1, 2);
  ui.lite = lite; ui.ultra = ultra;
  if (W === ui.W && H === ui.H && dpr === ui.dpr) return W > 0;
  ui.W = W; ui.H = H; ui.dpr = dpr; ui.cacheKey = '';
  mapCv.width = cacheCv.width = Math.max(1, Math.round(W * dpr));
  mapCv.height = cacheCv.height = Math.max(1, Math.round(H * dpr));
  ui.parts.length = 0;
  renderPins();
  return W > 0;
}
function drawCache(boost) {
  const st = ui.st, c = cacheCv.getContext('2d'), W = ui.W, H = ui.H;
  c.setTransform(ui.dpr, 0, 0, ui.dpr, 0, 0);
  const bg = c.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, W * 0.7);
  bg.addColorStop(0, '#111728');
  bg.addColorStop(1, '#07080d');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(255,255,255,0.035)';
  c.lineWidth = 1;
  c.beginPath();
  for (let lon = -150; lon <= 150; lon += 30) { c.moveTo(sx(lon), 0); c.lineTo(sx(lon), H); }
  for (let lat = 60; lat >= -30; lat -= 30) { c.moveTo(0, sy(lat)); c.lineTo(W, sy(lat)); }
  c.stroke();
  const poly = (list) => { for (const p of list) { c.beginPath(); p.forEach(([lon, lat], i) => (i ? c.lineTo(sx(lon), sy(lat)) : c.moveTo(sx(lon), sy(lat)))); c.closePath(); c.fill(); c.stroke(); } };
  c.fillStyle = boost ? '#1a1a28' : '#131724';
  c.strokeStyle = boost ? 'rgba(240,194,82,0.26)' : 'rgba(130,152,204,0.18)';
  c.lineWidth = 0.75;
  poly(LAND);
  c.fillStyle = '#0b0d16';
  poly(LAKES);
  const markets = marketsOf(st), facs = new Set();
  for (const id in st.mines) facs.add(st.mines[id].fac);
  // 2 段目の航路（工場 → 直営店）は細く奥に
  c.strokeStyle = boost ? 'rgba(240,194,82,0.3)' : 'rgba(210,222,255,0.13)';
  c.lineWidth = 0.8;
  for (const f of facs) for (const mk of markets) { const A = arc(f, mk, 0.2); c.beginPath(); c.moveTo(A.p0.x, A.p0.y); c.quadraticCurveTo(A.cp.x, A.cp.y, A.p1.x, A.p1.y); c.stroke(); }
  // まだ開いていない次の鉱山
  c.fillStyle = 'rgba(255,255,255,0.2)';
  for (const id of shownMines().next) { const p = at(id); c.beginPath(); c.arc(p.x, p.y, 1.8, 0, Math.PI * 2); c.fill(); }
  // 1 段目の航路（鉱山 → 工場）は宝石の色。名ルートは太く
  for (const id in st.mines) {
    const m = st.mines[id], col = gemColor(B.mainGem(id)), A = arc(id, m.fac, 0.28), route = B.facMulOf(id, m.fac) >= B.B2.routeMul;
    c.strokeStyle = col + (boost ? '99' : route ? '80' : '48');
    c.lineWidth = boost ? 1.6 : route ? 1.5 : 1;
    c.beginPath(); c.moveTo(A.p0.x, A.p0.y); c.quadraticCurveTo(A.cp.x, A.cp.y, A.p1.x, A.p1.y); c.stroke();
    c.fillStyle = col;
    c.beginPath(); c.arc(A.p0.x, A.p0.y, 2.7, 0, Math.PI * 2); c.fill();
  }
  // 工場：ひし形
  for (const f of facs) {
    const p = at(f);
    c.save(); c.translate(p.x, p.y); c.rotate(Math.PI / 4);
    c.fillStyle = '#0e1017'; c.strokeStyle = '#7fd0ff'; c.lineWidth = 1.2;
    c.fillRect(-2.6, -2.6, 5.2, 5.2); c.strokeRect(-2.6, -2.6, 5.2, 5.2);
    c.restore();
  }
  // 直営店：金の四角と英字（重なり防止オフセット付き）
  c.font = '600 7.5px "JetBrains Mono", monospace';
  c.textAlign = 'center';
  for (const mk of markets) {
    const p = at(mk), off = SHOP_OFF[mk] || [0, 13];
    c.fillStyle = '#f0c252'; c.fillRect(p.x - 2.2, p.y - 2.2, 4.4, 4.4);
    c.strokeStyle = 'rgba(240,194,82,0.45)'; c.lineWidth = 0.8; c.strokeRect(p.x - 4.5, p.y - 4.5, 9, 9);
    c.fillStyle = 'rgba(242,244,248,0.72)'; c.fillText(SHOP_EN[mk] || '', p.x + off[0], p.y + off[1]);
  }
}
// 光の粒を 1 つ出す（鉱山 id から、提携工場へ）
function launch(id, t0 = 0) {
  const st = ui.st, m = st.mines[id];
  if (!m) return;
  const max = ui.ultra ? 0 : ui.lite ? 18 : 56;
  if (ui.parts.length >= max) return;
  const boost = B.boosted(st, clock());
  ui.parts.push({ A: arc(id, m.fac, 0.28), t: t0, sp: (0.55 + Math.random() * 0.22) * (boost ? 1.4 : 1), c: gemColor(B.mainGem(id)), stage: 1, fac: m.fac, val: B.mineRate(st, id) * B.gmul(st) });
}
function frame(t) {
  if (!ui || !ui.node.isConnected) return;
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const step = ui.ultra ? 4 : ui.lite ? 2 : 1;
  if (++ui.frame % step) return;
  const dt = Math.min(0.1, (t - ui.lastTick) / 1000) || 0;
  ui.lastTick = t;
  if (!sizeMap()) return;
  const st = ui.st, now = clock(), boost = B.boosted(st, now);
  const key = [ui.W, ui.H, ui.dpr, boost ? 1 : 0, Object.keys(st.shops).join(), Object.entries(st.mines).map(([k, m]) => k + m.fac).join(), shownMines().next.join()].join('|');
  if (key !== ui.cacheKey) { ui.cacheKey = key; drawCache(boost); }
  const c = mapCv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.drawImage(cacheCv, 0, 0);
  c.setTransform(ui.dpr, 0, 0, ui.dpr, 0, 0);
  // 光の粒を出す（鉱山が多いほど 1 つあたりは控えめに）
  const ids = Object.keys(st.mines);
  if (!ui.ultra) {
    const dens = Math.max(0.45, 1.15 - ids.length * 0.05) * (ui.lite ? 0.5 : 1);
    for (const id of ids) {
      const f = Math.min(3.2, (0.65 + Math.log2(st.mines[id].lv + 1) * 0.35) * dens * (boost ? 1.6 : 1));
      ui.acc[id] = (ui.acc[id] || 0) + dt * f;
      if (ui.acc[id] >= 1) { ui.acc[id] -= 1; launch(id); }
    }
  }
  const markets = marketsOf(st);
  for (let i = ui.parts.length - 1; i >= 0; i--) {
    const p = ui.parts[i];
    p.t += dt * p.sp;
    if (p.t >= 1) {
      if (p.stage === 1) {
        // 工場で一瞬光って、直営店へ渡す
        ui.rings.push({ x: p.A.p1.x, y: p.A.p1.y, c: p.c, r: 1.2, max: 7, a: 0.55 });
        const mk = markets[Math.floor(Math.random() * markets.length)];
        p.A = arc(p.fac, mk, 0.2);
        p.mk = mk;
        p.t = 0; p.stage = 2; p.sp *= 1.15;
        continue;
      }
      ui.rings.push({ x: p.A.p1.x, y: p.A.p1.y, c: p.c, r: 1.5, max: boost ? 16 : 12, a: 0.82 });
      if (boost) ui.rings.push({ x: p.A.p1.x, y: p.A.p1.y, c: '#f0c252', r: 4, max: 20, a: 0.5 });
      const mkKey = p.mk || 'tokyo';
      if (!ui.lite && ui.pops.length < 8 && t - (ui.popAt[mkKey] || 0) > 780) {
        ui.popAt[mkKey] = t;
        ui.pops.push({ x: p.A.p1.x + (Math.random() - 0.5) * 10, y: p.A.p1.y - 6, c: p.c, t: '+' + usd(p.val), a: 0.96, vy: -17 });
      }
      ui.parts.splice(i, 1);
      continue;
    }
    const pt = qp(p.A, p.t), tail = qp(p.A, Math.max(0, p.t - (p.stage === 2 ? (boost ? 0.16 : 0.11) : boost ? 0.1 : 0.07)));
    c.strokeStyle = p.c;
    c.globalAlpha = p.stage === 2 ? 0.96 : 0.65;
    c.lineWidth = p.stage === 2 ? (boost ? 3 : 2.4) : 1.5;
    c.beginPath(); c.moveTo(tail.x, tail.y); c.lineTo(pt.x, pt.y); c.stroke();
    c.globalAlpha = 1;
    if (p.stage === 2) {
      // ランの後押しの間も宝石の色のまま、まわりに金の輪だけを足す
      if (boost) { c.strokeStyle = 'rgba(240,194,82,0.75)'; c.lineWidth = 1; c.beginPath(); c.arc(pt.x, pt.y, 5.4, 0, Math.PI * 2); c.stroke(); }
      c.fillStyle = p.c + '58';
      c.beginPath(); c.arc(pt.x, pt.y, boost ? 4.8 : 4, 0, Math.PI * 2); c.fill();
      const s = boost ? 2.9 : 2.4;
      c.fillStyle = '#fff';
      c.beginPath(); c.moveTo(pt.x, pt.y - s); c.lineTo(pt.x + s, pt.y); c.lineTo(pt.x, pt.y + s); c.lineTo(pt.x - s, pt.y); c.closePath(); c.fill();
    } else {
      c.fillStyle = p.c;
      c.beginPath(); c.arc(pt.x, pt.y, 1.5, 0, Math.PI * 2); c.fill();
    }
  }
  for (let i = ui.rings.length - 1; i >= 0; i--) {
    const r = ui.rings[i];
    r.r += dt * 34 * step; r.a -= dt * 1.9 * step;
    if (r.a <= 0 || r.r > r.max * 2) { ui.rings.splice(i, 1); continue; }
    c.strokeStyle = r.c; c.globalAlpha = Math.max(0, r.a); c.lineWidth = 1.1;
    c.beginPath(); c.arc(r.x, r.y, r.r, 0, Math.PI * 2); c.stroke();
  }
  c.globalAlpha = 1;
  c.font = '700 9.5px "JetBrains Mono", monospace';
  c.textAlign = 'center';
  for (let i = ui.pops.length - 1; i >= 0; i--) {
    const o = ui.pops[i];
    o.y += o.vy * dt; o.a -= dt * 1.3;
    if (o.a <= 0) { ui.pops.splice(i, 1); continue; }
    c.globalAlpha = Math.max(0, o.a); c.fillStyle = o.c; c.fillText(o.t, o.x, o.y);
  }
  c.globalAlpha = 1;
  // 数字は 0.2 秒ごと
  if (t - (ui.topT || 0) > 200) { ui.topT = t; renderTop(); }
}
// 地図の上の小さな光と文字（買ったとき・節目）
function spark(P, col, text, max) {
  if (!ui || !ui.W) return;
  const x = sx(P.lon), y = sy(P.lat);
  ui.rings.push({ x, y, c: col, r: 2, max, a: 0.9 });
  if (text && ui.pops.length < 14) ui.pops.push({ x, y: y - 4, c: col, t: text, a: 1, vy: -22 });
}

// ---------------------------------------------------------------- メニューの印
export function bizBadge() {
  const st = save.biz;
  if (!st || !B.isBiz2(st)) return false;
  B.catchUp(st, clock());
  return B.bizAlerts(st, avgRun(), todayStr()).any;
}
