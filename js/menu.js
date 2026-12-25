// =====================================================================
//  画面下のメニュー（ホーム・強化・宝石・経営・記録・その他）と、カテゴリごとの入口（ハブ）。経営はハブを使わず地図の画面を開く
//  画面の data-nav にカテゴリを書くと、show() のときにメニューが出てそのカテゴリが光る。
//  data-nav の無い画面（ジュエル選択・研磨の本番・リザルトなど）ではメニューを隠す
//  新しい要素はハブのカード（HUBS）に足す
// =====================================================================
import { SHOP, UPPER_SHOP, ENEMIES, shopCost, GACHA10_COST } from './data.js';
import { gemIcon, roughIcon, shopIcon, pickaxeIcon, gavelIcon, enemyIcon, warmIcons } from './render.js';
import { fmt, imgUrl, reuseImgs } from './util.js';
import { audio } from './audio.js';
import { save } from './save.js';
import { ROUGH, totalRough, collectionCount, COLLECTION_IDS } from './atelier.js';
import { beastSteps, beastLevel, beastIcon } from './beasts.js';
import { currentSession, startPrice } from './auction.js';
import { rankState } from './rank.js';
import { lootList } from './loot.js';
import { diagCrashes } from './diag.js';
import { achList,
  show, el, $, showTitle, showShop, showGacha, showZukan, showSettings, showRank, showExchange,
  coinPill, toast, rankStyle, rankColor, checkUpperShop, lastBackupText, homeGem, helpBtn, upperLv,
} from './ui.js';
import { showAtelier } from './atelier-ui.js';
import { showJukebox, trackList } from './jukebox.js';
import { showBiz, bizBadge } from './biz-ui.js';
import { showRebirth, rebirthCardText } from './rebirth.js';
import { showSlot, slotState } from './slot.js';
import { showGear, gearOpen, gearFresh, sixNew } from './gear.js';
import { showLegends, legendCardText } from './legends.js';
import { gateOpen, gateText, beastIds, philosOpen } from './stages.js';
import { playUnlocks } from './unlock.js';

export const NAV = [
  { id: 'home', jp: 'ホーム', en: 'HOME', c: '#f6f4fb' },
  { id: 'power', jp: '強化', en: 'POWER', c: '#ffc53d' },
  { id: 'jewel', jp: '宝石', en: 'JEWEL', c: '#c07bff' },
  { id: 'gear', jp: 'アクセ', en: 'ACCESSORY', c: '#ff9ab8' },
  { id: 'biz', jp: '経営', en: 'BUSINESS', c: '#4ade9a' },
  { id: 'archive', jp: '記録', en: 'ARCHIVE', c: '#6fc8ff' },
  { id: 'more', jp: 'その他', en: 'MORE', c: '#b3acc8' },
];

let navEl = null;
let navCat = null;

function navIcon(id) {
  if (id === 'home') return `<img src="${gemIcon(homeGem, 64)}" alt="">`;
  if (id === 'power') return `<img src="${shopIcon('might', 64)}" alt="">`;
  if (id === 'jewel') return `<img src="${roughIcon('large', ROUGH.large.color, 64)}" alt="">`;
  if (id === 'gear') return `<img src="${imgUrl('img/gear/ring_diamond_gold.webp')}" alt="">`;
  if (id === 'archive') return `<img src="${enemyIcon('slime', 13)}" alt="">`;
  // 経営：地球と航路
  if (id === 'biz') return '<svg class="mn-svg" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 2.6 3 14.4 0 17M12 3.5c-3 2.6-3 14.4 0 17"/><path d="M4 6.5C9 3 17 5 21 10" class="mn-arc"/></svg>';
  return '<span class="mn-glyph">⚙</span>';
}

function buildNav() {
  navEl = el(`<nav id="mnav" class="hidden">${NAV.map((n) => `<button id="nav-${n.id}" data-c="${n.id}" style="--c:${n.c}"><span class="mn-ic"></span><span class="mn-jp">${n.jp}</span><span class="mn-en">${n.en}</span></button>`).join('')}</nav>`);
  document.getElementById('screens').before(navEl);
  navEl.querySelectorAll('button').forEach((b) => (b.onclick = () => {
    audio.unlock();
    audio.tap();
    if (b.dataset.c === 'home') showTitle();
    else if (b.dataset.c === 'gear') showGear();
    else if (b.dataset.c === 'biz') { if (gateOpen(save, 'biz')) showBiz(); else toast('経営', gateText('biz'), 'LOCKED'); }
    else showHub(b.dataset.c);
  }));
}

// show() から呼ぶ。cat が無ければ隠す。メニューのある画面ではタイトルの曲に戻す（ジュークボックスは除く。経営は経営の曲）。
// ジュークボックスの FEVER で速くした曲も、ほかの画面に移ったらふつうの速さに戻す
export function syncNav(cat, node) {
  if (!navEl) buildNav();
  navCat = cat || null;
  navEl.classList.toggle('hidden', !navCat);
  if (!navCat) return;
  refreshNav();
  if (node && node.classList.contains('jukebox-screen')) return;
  audio.tempoMul = 1;
  audio.playBgm(node && node.classList.contains('biz-screen') ? 'business' : node && node.classList.contains('slot-screen') ? 'casino' : 'title');
}

// 光るカテゴリ・アイコン・印（宝石：磨いていない原石の数、経営：配当・満杯の倉庫・止まった工場）を、変わったところだけ描き直す
export function refreshNav() {
  if (!navEl || !navCat) return;
  for (const b of navEl.querySelectorAll('button')) {
    const id = b.dataset.c;
    b.classList.toggle('on', id === navCat);
    // アクセのタブは、初めて手に入れてから現れる
    if (id === 'gear') b.classList.toggle('gone', !gearOpen());
    const shut = !gateOpen(save, id);
    b.classList.toggle('shut', shut);
    // アイコンと印は、中身が変わったときだけ書き換える（画像を作り直すと読み込み直しで一瞬消えるため）
    const ic = $('.mn-ic', b), icon = navIcon(id);
    if (ic.dataset.h !== icon) { ic.dataset.h = icon; ic.innerHTML = icon; }
    // 宝石は磨いていない原石の数。ほかは、そのハブのカードに印があれば点（経営は bizBadge）
    const n = id === 'jewel' ? totalRough() : 0;
    const dot = shut ? false : id === 'biz' ? bizBadge() : id === 'gear' ? gearOpen() && gearFresh() : !n && HUB_BADGES[id] && Object.values(HUB_BADGES[id]()).some(Boolean);
    const badge = (n ? `<b class="mn-badge">${n > 99 ? '99+' : n}</b>` : '') + (dot ? '<b class="mn-badge dot"></b>' : '');
    if (b.dataset.badge !== badge) {
      b.dataset.badge = badge;
      for (const old of b.querySelectorAll('.mn-badge')) old.remove();
      if (badge) b.insertAdjacentHTML('beforeend', badge);
    }
  }
}

// ---------------------------------------------------------------- ハブのカード
const img = (src) => `<img class="hc-ic" src="${src}" alt="">`;
const glyph = (g) => `<span class="hc-ic hc-glyph">${g}</span>`;
const maxed = (items, lv) => items.filter((it) => (lv[it.id] || 0) >= it.max).length;

// ハブのカードの印。数（磨いていない原石・召喚／強化できる百獣）・NEW（まだ開いていないオークションの回）・点（買える強化がある）・FEVER。
// 下のメニューの点もここから決める（refreshNav）
const DOT = '•';
const canBuy = (items, lv, cost) => items.some((it) => (lv[it.id] || 0) < it.max && save.coins >= cost(it, lv[it.id] || 0));
// まだ開いていないオークションの回。今の品に参加できるコインがあるときだけ（手の届かない品で NEW を出さない）
const reach = (lot) => lot && save.coins >= Math.ceil(startPrice(lot) * 1.05);
const unseenAuction = () => {
  if (!gateOpen(save, 'auction')) return false;
  const sess = currentSession(false);
  if (reach(sess.lots[sess.cur]) && !sess.seen) return true;
  const b = save.auction2;
  return !!(upperLv('blackAuction') && b && b.lots && reach(b.lots[b.cur]) && !b.seen);
};
const HUB_BADGES = {
  power: () => ({
    workshop: canBuy(SHOP, save.upgrades, shopCost) ? DOT : '',
    // 賢者の石の精製・★6 のアクセサリーが現れてから、行を一度押すまで NEW
    masterworks: (philosOpen(save) && !save.seen.philos) || (save.upperShop && sixNew()) ? 'NEW' : save.upperShop && canBuy(UPPER_SHOP.filter((it) => gateOpen(save, it.id)), save.upgrades2 || {}, (it, lv) => it.cost[lv]) ? DOT : '',
  }),
  jewel: () => {
    const rough = totalRough();
    const beasts = gateOpen(save, 'beasts') ? beastIds(save).filter((id) => beastSteps(id) > 0).length : 0;
    return {
      polish: rough ? String(rough > 99 ? '99+' : rough) : '',
      auction: unseenAuction() ? 'NEW' : '',
      beasts: beasts ? String(beasts) : '',
      slot: gateOpen(save, 'slot') && slotState().free ? 'FEVER' : '',
    };
  },
};

const HUBS = {
  power: { en: 'POWER', jp: '強化', cards: () => {
    checkUpperShop();
    return [
      { id: 'workshop', f: 'コイン → 永続強化', en: 'WORKSHOP', jp: '工房', c: '#ffd24a', wide: true, icon: img(shopIcon('might', 120)), s: `最大 ${maxed(SHOP, save.upgrades)} / ${SHOP.length}`, go: () => showShop(false) },
      { id: 'masterworks', f: 'コイン → 上位強化・機能解放', en: 'MASTERWORKS', jp: '上位工房', c: '#b45cff', icon: img(shopIcon('crit', 96)),
        s: `最大 ${maxed(UPPER_SHOP, save.upgrades2 || {})} / ${UPPER_SHOP.length}`, go: () => showShop(true) },
    ];
  } },
  jewel: { en: 'JEWEL', jp: '宝石', cards: () => {
    const rough = totalRough();
    const sess = currentSession(false);
    const lot = sess.lots[sess.cur];
    const pack = beastIds(save), beasts = pack.filter((id) => beastLevel(id) > 0);
    return [
      { id: 'polish', f: '原石 → 宝石・練度', en: 'POLISH', jp: '研磨', c: '#e0b8ff', wide: true, icon: img(roughIcon('mystic', ROUGH.mystic.color, 120)), s: `原石 ${rough} 個`, go: () => showAtelier('polish') },
      { id: 'mining', f: 'コイン → 原石・ジェムダスト', en: 'MINING', jp: '採掘', c: '#c9a36a', icon: img(pickaxeIcon(96)), s: `10 回 ${fmt(GACHA10_COST)} コイン`, go: showGacha },
      { id: 'exchange', f: 'ジェムダスト → 原石', en: 'EXCHANGE', jp: '交換所', c: '#ff9f1c', icon: glyph('✦'), s: `ジェムダスト ${fmt(save.dust || 0)}`, go: () => showExchange(() => showHub('jewel')) },
      { id: 'auction', f: 'コイン → 宝石・原石', en: 'AUCTION', jp: 'オークション', c: '#ffd24a', icon: img(gavelIcon(96)), s: lot ? `開催中 LOT ${sess.cur + 1} / ${sess.lots.length}` : 'この回は終了', go: () => showAtelier('auction') },
      { id: 'collection', f: '練度 → 永続ボーナス', en: 'COLLECTION', jp: 'コレクション', c: '#ff4d6d', icon: img(gemIcon('ruby', 96)), s: `${collectionCount()} / ${COLLECTION_IDS.length} 種`, go: () => showAtelier('collection') },
      { id: 'beasts', f: '宝石 → 永続ボーナス', en: 'BEASTS', jp: '百獣', c: '#7fd0ff', icon: img(beastIcon(beasts[0] || 'sapphire', 96)), s: `召喚 ${beasts.length} / ${pack.length}`, go: () => showAtelier('beasts') },
      { id: 'slot', f: 'コイン → コイン・ダスト・原石', en: 'JEWEL SLOT', jp: 'ジュエル・スロット', c: '#ff7ac8', icon: img(gemIcon('diamond', 96)), s: gateOpen(save, 'slot') ? `JACKPOT ${fmt(slotState().pool)}` : '', go: () => showSlot(() => showHub('jewel')) },
      { id: 'legends', f: 'コイン → 与ダメージ +5%', en: 'LEGENDS', jp: '伝説の宝石', c: '#ffd24a', icon: img(gemIcon('emerald', 96)), s: legendCardText(), go: () => showLegends(() => showHub('jewel')) },
    ];
  } },
  archive: { en: 'ARCHIVE', jp: '記録', cards: () => {
    const enemies = Object.keys(ENEMIES).filter((id) => !ENEMIES[id].prop && !ENEMIES[id].segment && !ENEMIES[id].dummy);
    const seen = enemies.filter((id) => save.seen.enemies[id]).length;
    const list = achList(), ach = list.filter((a) => save.achievements[a.id]).length;
    const r = rankState(), loot = lootList();
    const tracks = trackList().filter((t) => !t.sec);
    return [
      { id: 'library', en: 'LIBRARY', jp: '図鑑', c: '#7fd0ff', icon: img(enemyIcon('slime', 13)), s: `敵 ${seen} / ${enemies.length}`, go: () => showZukan(save.tabs.zukan === 'trophy' ? 'gems' : save.tabs.zukan) },
      { id: 'records', en: 'RECORDS', jp: '実績', c: '#ffd24a', icon: '<span class="hc-ic medal m-gold"></span>', s: `${ach} / ${list.length}`, go: () => showZukan('trophy') },
      { id: 'rank', en: 'RANK', jp: 'ユーザーランク', c: rankColor(r.lv), icon: `<span class="hc-ic hc-rank rk-mat ${rankStyle(r.lv)}" style="--rk:${rankColor(r.lv)}"><b>${r.lv}</b></span>`, s: `戦利品 ${loot.filter((l) => l.got).length} / ${loot.length}`, go: showRank },
      { id: 'jukebox', en: 'JUKEBOX', jp: 'ジュークボックス', c: '#b45cff', icon: glyph('♪'), s: `${tracks.filter((t) => t.open).length} / ${tracks.length} 曲`, go: showJukebox },
    ];
  } },
  more: { en: 'MORE', jp: 'その他', cards: () => {
    const back = () => showHub('more');
    const crashes = diagCrashes().length;
    return [
      { id: 'settings', en: 'SETTINGS', jp: '設定', c: '#9a93b0', icon: glyph('⚙'), s: '音量・表示・データ削除', go: () => showSettings(back) },
      { id: 'backup', en: 'BACKUP', jp: 'バックアップ', c: '#7fd0ff', icon: glyph('⇅'), s: lastBackupText(), go: () => showSettings(back, false, 'sec-backup') },
      { id: 'log', en: 'LOG', jp: '動作の記録', c: '#ff9f1c', icon: glyph('≡'), s: crashes ? `記録 ${crashes} 件` : '記録なし', go: () => showSettings(back, false, 'sec-diag') },
      { id: 'rebirth', en: 'REBIRTH', jp: '転生', c: '#ff7ac8', icon: glyph('↻'), s: rebirthCardText(), go: () => showRebirth(back) },
    ];
  } },
};

// ハブの ? で開くヘルプ（見出しごとの項目の一覧）
const HUB_HELP = { power: '@power', jewel: '@jewel', archive: '@more', more: '@more' };
export function showHub(cat) {
  // ランの外（研磨・落札）で開いたものは、次にハブを開いたときに見せる
  if (playUnlocks(() => showHub(cat))) return;
  const H = HUBS[cat];
  const cards = H.cards();
  // 鍵の有無と条件の文は stages.js の GATES から（カードの id と同じ名前）
  for (const c of cards) if (!gateOpen(save, c.id)) { c.locked = true; c.s = gateText(c.id); }
  const bd = HUB_BADGES[cat] ? HUB_BADGES[cat]() : {};
  for (const c of cards) if (!c.locked && bd[c.id]) c.badge = bd[c.id];
  // 差し色はカテゴリの 1 色（下のメニューと同じ）。先頭のカードだけ白く大きく、残りは左右に互い違いの行
  const acc = NAV.find((n) => n.id === cat).c;
  const node = el(`<div class="screen hub-screen" data-nav="${cat}" style="--acc:${acc}">
    <div class="hub-top"><button class="iconbtn" id="back" aria-label="ホームへ戻る">‹</button>${helpBtn(HUB_HELP[cat])}${coinPill()}</div>
    <div class="hub-head"><h1>${H.jp}</h1><div class="hh-en">${H.en}</div></div>
    <div class="hub-list">${cards.map((c, i) => `<button class="hub-card ${i === 0 ? 'lead' : ''} ${c.locked ? 'locked' : ''}" id="h-${c.id}">
      ${c.icon}<span class="hc-t"><b class="hc-jp">${c.jp}</b>${c.f ? `<span class="hc-f">${c.f}</span>` : ''}<span class="hc-s">${c.s}</span></span>
      ${c.badge ? `<b class="mn-badge ${c.badge === DOT ? 'dot' : ''}">${c.badge === DOT ? '' : c.badge}</b>` : ''}
    </button>`).join('')}</div>
  </div>`);
  const prev = $('#screens > .hub-screen');
  show(node);
  reuseImgs(prev, node);
  $('#back', node).onclick = () => { audio.tap(); showTitle(); };
  // 工房の強化のアイコン
  if (cat === 'power') warmIcons([...SHOP, ...UPPER_SHOP].map((it) => () => shopIcon(it.id, 72)));
  for (const c of cards) {
    $(`#h-${c.id}`, node).onclick = () => {
      if (c.locked) return;
      audio.select();
      c.go();
    };
  }
}
