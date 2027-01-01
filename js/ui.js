// 画面：タイトルからリザルトまで・ラン中の計器・知らせ・シート
import {
  ACH_GROUPS, PHILOS, charUnlockText, GEMS, WEAPONS, WEAPON_IDS, WEAPON_MAX, PASSIVES, PASSIVE_IDS, MAX_WEAPONS, MAX_CHARMS, CHARACTERS, CHAR_IDS, ENEMIES, SHOP, UPPER_SHOP, upperBefore, shopCost,
  ACHIEVEMENTS, GACHA_COST, GACHA10_COST, GACHA_BULK, gachaPull, gachaBulk, EXCHANGE, LIMIT_BREAK, charmLbText, charmLbMax,
} from './data.js';
import { gemIcon, chestIcon, coinIcon, roughIcon, artifactIcon, enemyImg, setEnemyImg, fillEnemyIcons, shopIcon, pickaxeIcon, warmIcons } from './render.js';
import { whelpPic, whelpColor } from './whelp-art.js';
import { whelpAt, eggReady } from './whelp.js';
import { CALLS, canCall } from './call.js';
import { showCall } from './call-ui.js';
import { homeWhelp, showLearned } from './whelp-ui.js';
import { mountLiveGem, liveId, GEM_LOOK } from './gem-gl.js';
import { diagCrashes, diagLaunches, diagNotes, clearDiag, diagNote, diagNow } from './diag.js';
import { ARTIFACTS, ARTIFACT_BY_ID, artifactUnlocked, unlockedArtifacts, artifactByAch, artNew, artSeen } from './artifacts.js';
import { STAGES, STAGE_BY_ID, TUT_STAGE, HEAT_MAX, HEAT_FULL, heatTop, heatMods, runPower, CHAPTERS, enemyChapter, FINALE_STAGES, stageTag, rushStep, gateOpen, gateText, beastIds, philosOpen, chaosOpen as chaosDone } from './stages.js';
import { playUnlocks, hasUnlocks, unlocking } from './unlock.js';
import { fmt, fmtTime, pick, todayStr, setHTML, imgUrl, kmb } from './util.js';
import { ELEMENTS, elemOf, elementMul } from './elements.js';
import { rankClass, rankNeed, rankCoinMul, rankState } from './rank.js';
import { lootList, lootOf, lootImg } from './loot.js';
import { RARITY_ORDER, HOWTO_LOOP, HELP_GROUPS, helpIds, helpTopicHTML, helpIndexHTML, flowMapHTML } from './howto.js';
import { audio } from './audio.js';
import { save, persist, resetSave, exportSave, parseBackup, importSave } from './save.js';
import { ROUGH, ROUGH_IDS, GRADES, COLLECTION_IDS, pickKey, pickRoughs } from './atelier.js';
import { syncNav, refreshNav, showHub, NAV } from './menu.js';
import { gearState, gearOpen, gearImg, wornGear, sixReady, gearStrip, revealGear } from './gear.js';
import { cardTip, pageTip, tipsAgain } from './tips.js';
import { GEAR6_COST } from './gear-core.js';
import { combatPower } from './gear-pick.js';
import { CURSE } from './fafnir.js';
import { vatsFor, friendsFor } from './hazards5.js';
import { stageScene, stageSceneCached } from './scene-art.js';
import { showcaseBack, showcaseFront } from './case-art.js';
import { openSpec } from './gem-spec.js';
import { BREAK_TIME, trainDummyHp, CHAOS } from './game.js';
import { formHp } from './ouroboros.js';
import { INTENDED_REVIVES } from './intended.js';

const $ = (s, r = document) => r.querySelector(s);
function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
const screens = () => $('#screens');
// 画面を切り替える。data-nav（カテゴリ）のある画面では下のメニューを出す（menu.js）
// 画面ごとのスクロールの位置（詳細などを開いて「‹」で戻ったとき、元の位置に戻す）
const scrollMem = new Map();
const bareClass = (n) => n.className.replace(/\b(has-nav|redraw)\b/g, '').replace(/\s+/g, ' ').trim();
const screenKey = (n) => bareClass(n) + '|' + ((n.querySelector('.topbar h2, .hub-head h1') || {}).textContent || '');
function show(node) {
  const s = screens();
  // 同じ画面を描き直す（タブの切り替え・操作のあと）ときは、出てくる動きをかけない（毎回透明から出るとチラつく）
  const prev = s.querySelector(':scope > .screen:not(.dim)');
  const redraw = prev && prev.dataset.nav === node.dataset.nav && bareClass(prev) === bareClass(node) && !!prev.querySelector('.topbar') === !!node.querySelector('.topbar');
  if (redraw) node.classList.add('redraw');
  // たどってきた画面の順（新しい順）を覚え、前に通った画面へ戻るときは、その画面を離れたときの位置に戻す
  // （間にミニゲームなどの画面を挟んでも戻せるように、来た元を 1 つではなく順に持つ）
  const key = screenKey(node);
  node.dataset.key = key;
  if (prev && prev.dataset.key) scrollMem.set(prev.dataset.key, prev.scrollTop);
  const SEP = '\u0001';
  const trail = prev && prev.dataset.key ? [prev.dataset.key, ...(prev.dataset.trail ? prev.dataset.trail.split(SEP) : [])] : [];
  const back = redraw ? -1 : trail.indexOf(key);
  node.dataset.trail = (redraw ? (prev.dataset.trail || '').split(SEP).filter(Boolean) : back > 0 ? trail.slice(back + 1) : trail.slice(0, 8)).join(SEP);
  const backY = back > 0 ? scrollMem.get(key) || 0 : 0;
  s.innerHTML = '';
  if (node.dataset.nav) node.classList.add('has-nav');
  // 差し色は画面に 1 色：決めていない画面は、メニューのカテゴリの色にする
  const nav = node.dataset.nav && NAV.find((n) => n.id === node.dataset.nav);
  if (nav && !node.style.getPropertyValue('--acc')) node.style.setProperty('--acc', nav.c);
  s.appendChild(node);
  syncNav(node.dataset.nav, node);
  fitTitles(node);
  if (backY) {
    node.scrollTop = backY;
    // 中身を後から足す画面は、描き終わってからもう一度合わせる
    requestAnimationFrame(() => { if (node.isConnected && Math.abs(node.scrollTop - backY) > 1) node.scrollTop = backY; });
  }
  return node;
}
// 見出しが枠に入りきらないときは、切らずに文字を小さくする（上の帯の日本語・ハブの見出し）
function fitTitles(root) {
  for (const t of root.querySelectorAll('.topbar h2 .jp, .hub-head h1')) {
    t.style.fontSize = '';
    if (!t.clientWidth) continue;
    let fs = parseFloat(getComputedStyle(t).fontSize);
    while (fs > 10 && t.scrollWidth > t.clientWidth + 0.5) {
      fs -= 0.5;
      t.style.fontSize = fs + 'px';
    }
  }
}
addEventListener('resize', () => { const s = document.getElementById('screens'); if (s) fitTitles(s); });
// 押したときの手ごたえ：決定のボタンとハブの項目に光を走らせる（CSS の glint-go）
document.addEventListener('pointerdown', (e) => {
  const t = e.target.closest && e.target.closest('.btn.primary, .hub-card');
  if (!t || t.disabled) return;
  t.classList.remove('glint-go');
  void t.offsetWidth;
  t.classList.add('glint-go');
}, true);
function clearScreens() { screens().innerHTML = ''; syncNav(null); }
function guard(node, ms = 450) {
  node.style.pointerEvents = 'none';
  setTimeout(() => { node.style.pointerEvents = ''; }, ms);
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// クリップボードへ。コピーできたら true（使えない環境では、文字を選んでコピーできる窓を出す）
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    window.prompt('コピーしてください', text);
    return false;
  }
}

// 下から上がるシート（一覧の行を押すと、くわしい中身と操作をここに出す）。
// 重ねて開いた画面の左上の印。ページの ‹（topbar）とまったく同じ位置に置く（1 つ前に戻る・閉じるは、どの画面でも左上）。
// ✕ は重ねて開いたものを閉じる、‹ は前の画面に戻る。go は閉じ方：関数か、押したのと同じにする下のボタン。
// ms は開いた直後に受けない時間（画面全体に guard が付いていれば要らない）
export function cornerBtn(ov, go, mark = '✕', ms = 0) {
  const b = el(`<button class="iconbtn ov-x" aria-label="${mark === '✕' ? '閉じる' : '戻る'}">${mark}</button>`);
  b.onclick = (e) => { e.stopPropagation(); if (typeof go === 'function') go(); else go.click(); };
  ov.prepend(b);
  if (ms) guard(b, ms);
  return b;
}
// html はシートの中身。閉じる関数を返す。bind(sheet, close) で中のボタンをつなぐ
const SHEET_GUARD = 400;
export function openSheet(html, bind) {
  const t0 = performance.now();
  const ov = el(`<div class="screen dim sht-over"><button class="iconbtn ov-x" data-close aria-label="閉じる">✕</button><div class="bsheet">${html}</div></div>`);
  screens().appendChild(ov);
  const sh = $('.bsheet', ov);
  requestAnimationFrame(() => ov.classList.add('on'));
  let shut = false;
  const close = () => { shut = true; ov.classList.remove('on'); setTimeout(() => ov.remove(), 220); };
  // 開いた直後の操作は受けない（行を素早く 2 回押したとき、2 回目でシートの購入ボタンを押したり、閉じたりしないように）。
  // 閉じる動きの間も受けない（ボタンを素早く 2 回押したとき、「着ける」のあとに「外す」まで押してしまわないように）
  ov.addEventListener('click', (e) => { if (shut || performance.now() - t0 < SHEET_GUARD) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-close]')) { audio.tap(); close(); } });
  if (bind) bind(sh, close);
  return close;
}
// 狭い枠の名前（.fit の中の span）：「・」と空白でだけ折り返し（2 行まで）、入りきらなければ文字を少しずつ小さくする
export function fitText(root) {
  for (const box of root.querySelectorAll('.fit')) {
    const t = box.firstElementChild;
    // まだ画面に置かれていない（幅 0）ときは測れないので、文字を縮めない
    if (!t || !box.clientWidth) continue;
    t.style.fontSize = '';
    let fs = parseFloat(getComputedStyle(t).fontSize);
    const lines = +(box.dataset.lines || 2), lh = fs * 1.25;
    while (fs > 8 && (t.scrollWidth > box.clientWidth + 0.5 || t.offsetHeight > lh * lines + 1)) {
      fs -= 0.5;
      t.style.fontSize = fs + 'px';
    }
  }
}
// 1 行で収まらない文字だけ minPx まで自動で文字サイズを縮めて … の途切れを防ぐ（WeakMap で再計測を省く）
const fitLineCache = new WeakMap();
export function fitLine(root, sel, minPx = 10) {
  for (const e of root.querySelectorAll(sel)) {
    const cw = e.clientWidth;
    if (!cw) continue;
    const key = `${e.textContent}|${cw}`;
    const prev = fitLineCache.get(e);
    if (prev && prev.key === key) {
      if (prev.fs) e.style.fontSize = prev.fs;
      continue;
    }
    e.style.fontSize = '';
    if (e.scrollWidth <= cw + 1) {
      fitLineCache.set(e, { key, fs: '' });
      continue;
    }
    let fs = parseFloat(getComputedStyle(e).fontSize);
    fs = Math.max(minPx, Math.floor(fs * (cw / e.scrollWidth) * 2) / 2);
    e.style.fontSize = fs + 'px';
    while (fs > minPx && e.scrollWidth > cw + 1) {
      fs -= 0.5;
      e.style.fontSize = fs + 'px';
    }
    fitLineCache.set(e, { key, fs: e.style.fontSize });
  }
}

let app = null;
export function initUI(a) {
  app = a;
  // 低負荷モード（設定）は html.lite で CSS と宝石の描き方を軽くする
  document.documentElement.classList.toggle('lite', !!save.settings.lite);
  document.documentElement.classList.toggle('ultra', !!(save.settings.lite && save.settings.ultra));
  setupHaptic();
  setupWordBreaks();
  // スイッチの行は、行のどこを押しても切り替わる
  screens().addEventListener('click', (e) => {
    if (e.target.closest('button, input, a')) return;
    const row = e.target.closest('.setting, .toggle-row'), sw = row ? row.querySelectorAll('.switch, #tipagain') : [];
    if (sw.length === 1) sw[0].click();
  });
  // ヘルプの ?：先に受けて、下の画面の押し方（バニッシュの選択など）には渡さない
  // 左上の ✕ のすぐ下には、もとの画面の ‹ がある。素早く 2 回押しても 1 つしか戻らないようにする
  let backAt = -1e9;
  screens().addEventListener('click', (e) => {
    if (!e.isTrusted || !e.target.closest('.ov-x, #back')) return;
    // 画面が重いときも正しく測れるように、押した時刻（timeStamp）で比べる
    const t = e.timeStamp;
    if (t - backAt < 300) { e.stopPropagation(); e.preventDefault(); return; }
    backAt = t;
  }, true);
  screens().addEventListener('click', (e) => {
    const b = e.target.closest('[data-help]');
    if (!b) return;
    e.stopPropagation();
    audio.tap();
    openHelp(b.dataset.help);
  }, true);
}

// ------------------------------------------------------------------ 折り返し
// 「・」の直後に改行位置（<wbr>）を入れる。名前の欄は CSS の keep-all で単語の途中では改行せず、
// 「ゴールデン・／ジャックポット」のように「・」で分かれる
function addWbr(root) {
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const hits = [];
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const i = n.data.indexOf('・');
    if (i >= 0 && i < n.data.length - 1) hits.push(n);
  }
  for (let n of hits) {
    let i;
    while ((i = n.data.indexOf('・')) >= 0 && i < n.data.length - 1) {
      const rest = n.splitText(i + 1);
      n.parentNode.insertBefore(document.createElement('wbr'), rest);
      n = rest;
    }
  }
}
// 説明文の文節の切れ目（ひらがなの並びのあと、漢字・カタカナが始まる手前）に改行位置を入れる。
// CSS の keep-all と組み合わせ、「落｜雷」のように熟語の途中で折れないようにする
const phrase = (t) => String(t).replace(/([ぁ-ゖ]+)(?=[^ぁ-ゖー、。，．」』）)\s・…—])/g, '$1<wbr>');
function setupWordBreaks() {
  const mo = new MutationObserver((list) => {
    for (const m of list) for (const n of m.addedNodes) {
      if (n.nodeType === 1) addWbr(n);
      else if (n.nodeType === 3 && n.parentNode) addWbr(n.parentNode);
    }
  });
  for (const id of ['screens', 'banners', 'toasts', 'notice']) {
    const box = document.getElementById(id);
    if (box) mo.observe(box, { childList: true, subtree: true });
  }
}

// ------------------------------------------------------------------ 振動
let hapLabel = null, hapLast = 0;
function setupHaptic() {
  // iOS 18 以降の Safari は <input switch> のトグルで触覚フィードバックが出る
  const id = 'hapsw';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.id = id;
  input.setAttribute('switch', '');
  input.style.display = 'none';
  const label = document.createElement('label');
  label.htmlFor = id;
  label.style.display = 'none';
  document.body.append(input, label);
  hapLabel = label;
}
export function haptic() {
  if (!save.settings.haptic) return;
  const now = performance.now();
  if (now - hapLast < 90) return;
  hapLast = now;
  try {
    if (navigator.vibrate) navigator.vibrate(12);
    else if (hapLabel) hapLabel.click();
  } catch (e) { /* ignore */ }
}

// ------------------------------------------------------------------ 共通パーツ
function gemColor(id) { const G = GEMS[id]; if (!G) { const L = GEM_LOOK[id]; return (L && L.meta && L.meta.color) || '#ffffff'; } return G.rainbow ? '#e6d4ff' : G.glow || G.color; }
function wordTag(gemId) {
  const c = gemColor(gemId);
  return `<span class="word-tag" style="color:${c};border-color:${c}66;background:${c}14">${GEMS[gemId].word}</span>${elemTag(gemId)}`;
}
// 属性の小さな札
export function elemTag(gemId) {
  const k = elemOf(gemId);
  return k ? `<span class="etag" style="--ec:${ELEMENTS[k].color}">${ELEMENTS[k].jp}</span>` : '';
}
const coinIco = '<i class="coin-ico"></i>';
// 桁が多いときは数字を小さくして、画面からはみ出さないようにする
const coinLen = () => (save.coins >= 1e6 ? 'l2' : save.coins >= 1e5 ? 'l1' : '');
export function coinPill() { return `<div class="coinpill ${coinLen()}" id="coinpill">${coinIco}<span>${fmt(save.coins)}</span></div>`; }
function refreshCoinPill() {
  const p = $('#coinpill span');
  if (!p) return;
  p.textContent = fmt(save.coins);
  const pill = $('#coinpill');
  pill.classList.remove('l1', 'l2');
  if (coinLen()) pill.classList.add(coinLen());
  pill.classList.remove('bump');
  void pill.offsetWidth;
  pill.classList.add('bump');
}
// 画面の上の帯：戻る・（ヘルプ）・見出し・右（省くとコイン、null なら左と同じ幅の空き）
// help はヘルプの項目（'topic' か 'topic#part'、'@group' で見出しごとの一覧）
function topbar(en, jp, right = coinPill(), help = '') {
  if (right === null) right = `<div style="width:${help ? 88 : 44}px;flex:none"></div>`;
  return `<div class="topbar ${help ? 'has-help' : ''}"><button class="iconbtn" id="back" aria-label="戻る">‹</button>${help ? helpBtn(help) : ''}<h2><span class="en ${en.length > 10 ? 'long' : ''}">${en}</span><span class="jp ${jp.length > 9 ? 'xlong' : jp.length > 6 ? 'long' : ''}">${jp}</span></h2>${right}</div>`;
}
// 四角に ? のボタン。押すと data-help の項目を開く（initUI でまとめて受ける）
export const helpBtn = (help, cls = '') => `<button class="iconbtn help-btn ${cls}" data-help="${help}" aria-label="ヘルプ">?</button>`;
function countUp(elm, target, dur, fmtFn, tick = true) {
  const t0 = performance.now();
  return new Promise((resolve) => {
    const step = () => {
      const t = Math.min(1, (performance.now() - t0) / dur);
      elm.textContent = fmtFn(target * (1 - Math.pow(1 - t, 3)));
      if (tick) audio.countTick();
      if (t < 1) requestAnimationFrame(step); else resolve();
    };
    step();
  });
}

// ================================================================== タイトル
// ------------------------------------------------------------------ ユーザーランク
// ランクの素材ごとの見た目（rk-acrylic ／ rk-glass ／ rk-crystal）
export const rankStyle = (lv) => `rk-${rankClass(lv).en.toLowerCase()}`;
export const rankColor = (lv) => { const c = rankClass(lv).color; return c === 'prism' ? '#e6c8ff' : c; };
function rankChip() {
  const r = rankState();
  return `<button class="rank-chip rk-mat ${rankStyle(r.lv)}" id="t-rank" style="--rk:${rankColor(r.lv)}"><small>RANK</small><b>${r.lv}</b><i style="width:${(r.xp / rankNeed(r.lv)) * 100}%"></i></button>`;
}
// from：開いた所（'home' ホームの札・'archive' 記録のハブ）。戻ると同じ所へ
export function showRank(from = 'home') {
  const r = rankState();
  const need = rankNeed(r.lv), style = rankStyle(r.lv), loot = lootList();
  const node = el(`<div class="screen rank-screen" data-nav="${from}">
    ${topbar('RANK', 'ユーザーランク', null)}
    <div class="rank-plate rk-mat ${style}" style="--rk:${rankColor(r.lv)}">
      ${style === 'rk-crystal' ? `<div class="rkp-bevel">${'<i></i>'.repeat(8)}</div>` : ''}
      <div class="rkp-ring" style="--p:${((r.xp / need) * 100).toFixed(1)}"><b class="rkp-num ${r.lv > 99 ? `d${Math.min(6, String(r.lv).length)}` : ''}">${r.lv}</b></div>
      <div class="rk-next">次のランクまで <b>${fmt(need - r.xp)}</b> EXP</div>
      <div class="rrow2"><span>戦闘力</span><b>${fmt(combatPower())}</b></div>
      <div class="rrow2"><span>獲得コイン</span><b>+${((rankCoinMul(r.lv) - 1) * 100).toFixed(1)}%</b></div>
      <div class="rkp-loot">${loot.map((l) => `<button class="loot-slot ${l.got ? '' : 'off'}" data-id="${l.id}"><img src="${imgUrl(lootImg(l.id))}" alt=""></button>`).join('')}</div>
    </div></div>`);
  show(node);
  $('#back', node).onclick = () => { audio.tap(); if (from === 'home') showTitle(); else showHub(from); };
  for (const b of node.querySelectorAll('.loot-slot')) b.onclick = () => { audio.tap(); lootCard(loot.find((l) => l.id === b.dataset.id)); };
}
// 戦利品のカード（まだ取っていないものは、影と取り方だけ）
function lootCard(l) {
  const boss = l.stage.finalBoss;
  const ov = el(`<div class="screen dim at-over loot-over">
    <div class="loot-card ${l.got ? '' : 'off'}" style="--acc:${l.color}">
      <img class="lc-art" src="${imgUrl(lootImg(l.id))}" alt="">
      <div class="lc-ch">第${l.ch}章</div>
      <div class="lc-name">${l.got ? l.name : '???'}</div>
      <div class="lc-text">${l.got ? l.text.replace('。', '。<br>') : `STAGE ${l.stage.no} の最終ボスを倒す`}</div>
      ${l.got ? `<div class="sht-kv"><span>${ENEMIES[boss].name}</span><b>撃破 ${fmt(save.kills[boss] || 0)}</b></div>` : ''}
      <button class="btn">閉じる</button>
    </div></div>`);
  $('#screens').appendChild(ov);
  const close = () => { audio.tap(); ov.remove(); };
  $('.btn', ov).onclick = close;
  cornerBtn(ov, close);
  ov.onclick = (e) => { if (e.target === ov) close(); };
}

// ------------------------------------------------------------------ 遊び方
// 一覧（ひとまわりの流れ ＋ 見出しごとの項目のカード）。カードを押すとその項目を同じ画面で開く
// HOW TO PLAY の最初に出す項目と、「くわしく」を開いているか（アプリを開いている間だけ覚える）
const HOWTO_FIRST = ['basics', 'levelup', 'gear', 'items', 'flow', 'workshop'];
let howtoMore = false;
function showHowTo() {
  const node = el(`
    <div class="screen howto-screen" data-nav="home">
      ${topbar('HOW TO PLAY', '遊び方', null)}
      <div class="howto-list" id="hlist"></div>
    </div>`);
  show(node);
  const box = $('#hlist', node);
  let topic = null, y = 0;
  const render = () => {
    if (topic) {
      setHTML(box, `<div class="panel">${helpTopicHTML(topic)}</div>`);
      node.scrollTop = 0;
    } else {
      // 最初は流れと「まず読む」項目だけ。残りは「くわしく」を開くと見出しごとに出す
      const all = HELP_GROUPS.reduce((n, g) => n + helpIds(g).length, 0);
      setHTML(box, `<div class="panel hp-loop">${HOWTO_LOOP.map((s, i) => `<div class="hl-step"><i>${i + 1}</i><div><b>${s.t}</b><p>${s.b}</p></div></div>`).join('')}</div>
        ${helpIndexHTML([{ en: 'FIRST', jp: 'まず読む', ids: HOWTO_FIRST }])}
        <button class="btn hp-more" id="hmore">${howtoMore ? 'くわしくを閉じる' : `くわしく<span class="sub">全 ${all} 項目</span>`}</button>
        ${howtoMore ? flowMapHTML() + helpIndexHTML() : ''}`);
      node.scrollTop = y;
    }
  };
  box.addEventListener('click', (e) => {
    if (e.target.closest('#hmore')) { audio.tap(); howtoMore = !howtoMore; y = node.scrollTop; render(); return; }
    const t = e.target.closest('[data-topic]');
    if (!t) return;
    audio.select();
    y = node.scrollTop;
    topic = t.dataset.topic;
    render();
  });
  $('#back', node).onclick = () => {
    audio.tap();
    if (topic) { topic = null; render(); } else showTitle();
  };
  render();
}

// ヘルプ（各画面の ?）：今の画面の上に重ねて項目を開く。下の「ほかの項目」で一覧へ。
// 左上は、開いた最初の項目では ✕、その先では ‹（1 つ前へ）と、その隣の ✕
// spec：'topic'・'topic#part'（その見出しへ移って光らせる）・'@group'（その見出しの項目の一覧。'@' だけなら全部）
export function openHelp(spec) {
  const ov = el(`<div class="screen dim help-over">
    <button class="iconbtn ov-x" id="hback" aria-label="戻る">‹</button><button class="iconbtn ov-x" id="hx" aria-label="閉じる">✕</button>
    <div class="help-box">
      <div class="help-bar"><span>HELP</span></div>
      <div class="help-body" id="hbody"></div>
    </div>
  </div>`);
  screens().appendChild(ov);
  const body = $('#hbody', ov);
  const stack = [];
  const go = (v) => {
    stack.push(v);
    ov.classList.toggle('deep', stack.length > 1);
    if (v[0] === '@') {
      const g = v.slice(1);
      const groups = g ? HELP_GROUPS.filter((x) => x.id === g) : HELP_GROUPS;
      setHTML(body, helpIndexHTML(groups) + (g ? '<button class="btn hp-more" data-all="1">ほかの項目</button>' : ''));
      body.scrollTop = 0;
      return;
    }
    const [id, part] = v.split('#');
    setHTML(body, helpTopicHTML(id) + '<button class="btn hp-more" data-all="1">ほかの項目</button>');
    body.scrollTop = 0;
    const sec = part && $(`[data-part="${part}"]`, body);
    if (sec) {
      body.scrollTop = sec.offsetTop - 8;
      sec.classList.add('focus');
    }
  };
  body.addEventListener('click', (e) => {
    const t = e.target.closest('[data-topic]');
    if (t) { audio.select(); go(t.dataset.topic); return; }
    if (e.target.closest('[data-all]')) { audio.tap(); go('@'); }
  });
  $('#hback', ov).onclick = () => { if (stack.length < 2) return; audio.tap(); stack.pop(); go(stack.pop()); };
  const close = () => { audio.tap(); ov.remove(); };
  $('#hx', ov).onclick = close;
  ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
  go(spec);
}

// ホームの宝石：全種（武器・チャーム）を袋に入れて、ホームを開くたびに 1 つずつ取り出す（全部出たら混ぜ直す）。
// 袋はセーブに残すので、アプリを開き直しても偏らない。下のメニューのホームのアイコンも同じ宝石
export let homeGem = 'ruby';
let titleIntro = true;
// 全種を混ぜた袋。最初に出るのが、直前と同じ宝石にならないようにする
function homeDeck(last) {
  const bag = Object.keys(GEMS);
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
  if (bag[bag.length - 1] === last) bag.unshift(bag.pop());
  return bag;
}
function nextHomeGem() {
  // 賢者の石を選んでいる間は、ホームもずっと賢者の石
  if (save.selected === PHILOS.id && save.unlocked[PHILOS.id]) { homeGem = PHILOS.id; return; }
  let bag = (save.homeBag || []).filter((id) => GEMS[id]);
  if (!bag.length) bag = homeDeck(homeGem);
  homeGem = bag.pop();
  // 空になったら、直前の宝石がわかるうちに混ぜ直す（アプリを開き直すと忘れてしまう）
  save.homeBag = bag.length ? bag : homeDeck(homeGem);
  persist();
}
// ホームの「今すぐ更新」。途中の様子はボタンの文字で出す（ホームを開き直しても続きが出る）
const UPD_LABEL = '今すぐ更新';
const UPD_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.4"/><path d="M20 4.4v5h-5"/></svg>';
let updText = '';
function setUpd(t) {
  updText = t;
  const b = $('#t-upd');
  if (!b) return;
  b.disabled = !!t;
  $('span', b).textContent = t || UPD_LABEL;
}
async function runUpdate() {
  if (updText) return;
  setUpd('確認中…');
  const r = await app.updateNow(() => setUpd('更新中…'));
  // 新しい版が入ったら、main.js がこのあと読み込み直す
  if (r === 'done') return;
  setUpd(r === 'latest' ? '最新版です' : '更新できません');
  setTimeout(() => setUpd(''), 2400);
}
export function showTitle() {
  audio.playBgm('title');
  nextHomeGem();
  const cid = homeGem;
  const g = GEMS[cid];
  // ロゴの文字が落ちてくるのは起動して最初の 1 回だけ
  const chars = (s) => (titleIntro ? [...s].map((c, i) => `<span style="--i:${i}">${c}</span>`).join('') : s);
  const node = el(`
    <div class="screen title-screen ${titleIntro ? 'intro' : ''}" data-nav="home" style="--acc:${gemColor(cid)}">
      <div class="title-top">${rankChip()}<button class="t-upd" id="t-upd" ${updText ? 'disabled' : ''}>${UPD_ICON}<span>${updText || UPD_LABEL}</span></button>${coinPill()}</div>
      <div class="logo" aria-label="JEWEL SURVIVOR"><div class="l1">${chars('JEWEL')}</div><div class="l2">${chars('SURVIVOR')}</div></div>
      <div class="title-hero">
        <div class="th-gem"><img src="${gemIcon(liveId(cid), 160)}" alt=""></div>
        <div class="word"><b>${g.jp}</b><small><span>${g.en}</span><i>${g.word}</i></small></div>
      </div>
      <div class="title-menu">
        <button class="btn big primary" id="t-play">START</button>
        <button class="btn howto-btn" id="t-howto">遊び方</button>
      </div>
    </div>`);
  titleIntro = false;
  // 宝石の横に、子竜（始めは卵）◆
  { const w = homeWhelp(cid); if (w) $('.title-hero', node).append(w); }
  show(node);
  fitLine(node, '.title-hero .word b', 16);
  const tap = (id, fn) => $(id, node).addEventListener('click', () => { audio.unlock(); audio.tap(); fn(); });
  tap('#t-play', showCharSelect);
  tap('#t-rank', () => showRank());
  tap('#t-howto', showHowTo);
  tap('#t-upd', runUpdate);
  if (!unlocking() && !loginBonus()) pendingUnlocks();
  // 宝石をその場で描く（最初の 1 回はシェーダーの準備に少しかかるので、画面を出してから）
  $('.th-gem', node).style.setProperty('--dir', Math.random() < 0.5 ? 1 : -1);
  setTimeout(() => mountLiveGem($('.title-hero img', node), liveId(cid)), 80);
  // 次に開くジュエル選択の額
  warmIcons([showcaseFront, () => showcaseBack(gemColor(firstJewel()))]);
}

// まだ見せていない解放の演出があれば、ホームから見せる（リザルトで見る前にアプリを閉じたとき・中断したクリアを精算したとき）。
// 少し待って、ホームの上に何も開いていなければ始める
export function pendingUnlocks() {
  if (hasUnlocks()) setTimeout(() => { if (screens().lastElementChild.classList.contains('title-screen') && !save.pendingRun) playUnlocks(showTitle); }, 600);
}

// ------------------------------------------------------------------ ログインボーナス
// ログインボーナス（受け取った日数の累計で 7 日周期。連続でなくてよい）：研磨の原石
const LOGIN_REWARDS = [
  { tier: 'shard', n: 2 }, { tier: 'rough', n: 1 }, { tier: 'shard', n: 3 }, { tier: 'rough', n: 2 },
  { tier: 'large', n: 1 }, { tier: 'rough', n: 3 }, { tier: 'mystic', n: 1 },
];
// 出したら true
function loginBonus() {
  const today = todayStr();
  const L = save.login;
  if (L.last === today) return false;
  L.days = (L.days || 0) + 1;
  L.last = today;
  const day = ((L.days - 1) % 7) + 1;
  const reward = LOGIN_REWARDS[day - 1];
  save.rough[reward.tier] = (save.rough[reward.tier] || 0) + reward.n;
  persist();
  const R = ROUGH[reward.tier];
  const node = el(`
    <div class="screen dim" style="justify-content:center;gap:14px;text-align:center">
      <div class="rays"></div>
      <div class="big-title prism-text">DAILY BONUS</div>
      <div class="sub-title">累計ログイン <b>${L.days}</b> 日目</div>
      <div class="login-days">${LOGIN_REWARDS.map((r, i) => `<div class="lday ${i + 1 < day ? 'got' : ''} ${i + 1 === day ? 'today' : ''}"><span>DAY</span><b>${i + 1}</b><img src="${roughIcon(r.tier, ROUGH[r.tier].color, 48)}" alt=""><span>×${r.n}</span></div>`).join('')}</div>
      <div class="login-reward"><img src="${roughIcon(reward.tier, R.color, 96)}" alt=""><span>${R.name} ×${reward.n}</span></div>
      <button class="btn big primary" id="lok">CLAIM</button>
    </div>`);
  screens().appendChild(node);
  guard(node, 700);
  setTimeout(() => audio.bigWin(), 300);
  $('#lok', node).onclick = () => {
    audio.unlock(); audio.chestOpen(); haptic(); node.remove();
    // 下のメニューの「宝石」の印（未研磨の原石数）を更新
    refreshNav();
    pendingUnlocks();
  };
  return true;
}

// 新しく使えるようになった印（一度押すまで付ける）
const NEW = '<b class="mn-badge">NEW</b>';

// ================================================================== キャラ選択
// ジュエル選択を開いたときに選んでいるジュエル
const firstJewel = () => (save.unlocked[save.selected] ? save.selected : 'ruby');
export function showCharSelect() {
  let sel = firstJewel();
  const node = el(`
    <div class="screen">
      ${topbar('SELECT', 'ジュエル選択', undefined, 'jewels')}
      <div class="char-top"><div class="panel" id="detail"></div></div>
      <div class="char-grid" id="grid"></div>
      <div class="dock">
        <button class="btn big primary" id="go">NEXT</button>
      </div>
    </div>`);
  show(node);
  $('#back', node).onclick = () => { audio.tap(); showTitle(); };
  // 上のカードは、一覧を下へ送っても画面の上に残す。残っている間だけ、うしろを隠す地を敷く
  const top = $('.char-top', node);
  node.addEventListener('scroll', () => top.classList.toggle('stuck', node.scrollTop > top.previousElementSibling.offsetHeight), { passive: true });
  const grid = $('#grid', node);
  const renderDetail = () => {
    const c = CHARACTERS[sel];
    const g = GEMS[sel];
    const w = WEAPONS[c.weapon];
    const unlocked = !!save.unlocked[sel];
    // 変わったところだけ書き換える（額縁の手前の枠は共通なので作り直さない。宝石はその場で描くキャンバスが隣に入るので、包みの中に置く）
    setHTML($('#detail', node), `
      <div class="char-detail">
        <div class="showcase ${unlocked ? '' : 'locked'}">
          <img class="sc-back" src="${showcaseBack(gemColor(sel), !unlocked)}" alt="">
          <span class="sc-gw"><img class="sc-gem" src="${gemIcon(liveId(sel), 200)}" alt=""></span>
          <img class="sc-front" src="${showcaseFront()}" alt="">
          <i class="sc-spark" style="left:39px;top:49px"></i><i class="sc-spark" style="left:72px;top:80px;animation-delay:.9s"></i><i class="sc-spark" style="left:80px;top:36px;animation-delay:1.7s"></i>
        </div>
        <div>
          <div class="name">${unlocked ? g.jp : '???'}</div>
          <div class="sub"><span class="en ${g.en.length > 14 ? 'long' : ''}">${unlocked ? g.en : '???'}</span>${unlocked ? wordTag(sel) : ''}</div>
          <div class="cd-spec">
            <small>ウェポン</small><b>${w.name.replace('・', '・<wbr>')}</b>
            <small>特性</small>${c.perk.split(' / ').map((s) => `<b>${s}</b>`).join('')}${(c.ban ? c.ban.split(' / ') : []).map((s) => `<b class="ban">${s}</b>`).join('')}
          </div>
        </div>
      </div>
      <div class="lore">${unlocked ? g.lore : '🔒 解放条件：' + charUnlockText(sel)}</div>`);
    fitLine(node, '.char-detail .name', 14);
    $('#go', node).disabled = !unlocked;
    if (unlocked) mountLiveGem($('.sc-gem', node), liveId(sel));
  };
  // 賢者の石は、精製したら罫線の下に 1 つだけ置く（精製するまでは何も出さない）
  const extra = save.unlocked[PHILOS.id] ? [PHILOS.id] : [];
  [...CHAR_IDS, ...extra].forEach((id, i) => {
    if (id === PHILOS.id) grid.appendChild(el('<i class="char-sep"></i>'));
    const cell = el(`<button class="char-cell ${id === PHILOS.id ? 'solo' : ''} ${save.unlocked[id] ? '' : 'locked'} ${id === sel ? 'sel' : ''}" style="--c:${gemColor(id)}">
      <img src="${gemIcon(id, 96)}">
      ${save.unlocked[id] && !save.seen.chars[id] && !CHARACTERS[id].start ? NEW : ''}</button>`);
    cell.onclick = () => {
      // 新しく使えるようになった印は、一度押したら消す
      const nb = $('.mn-badge', cell);
      if (nb) { nb.remove(); save.seen.chars[id] = true; persist(); }
      audio.cardFlip(i % 5);
      sel = id;
      grid.querySelectorAll('.char-cell').forEach((x) => x.classList.remove('sel'));
      cell.classList.add('sel');
      renderDetail();
    };
    grid.appendChild(cell);
  });
  renderDetail();
  $('#go', node).onclick = () => {
    if (!save.unlocked[sel]) return;
    audio.select();
    save.selected = sel;
    persist();
    showStageSelect();
  };
}

// 上位工房の強化のレベル（無効にしているものは 0）
export const upperLv = (id) => ((save.upgrades2Off || {})[id] ? 0 : (save.upgrades2 || {})[id] || 0);

// ================================================================== ステージ選択
function stageRec(id) { return save.stages[id] || {}; }
const chaosOpen = () => chaosDone(save);
// 出撃設定のモード（クリア済みのステージで選べる。開く順は stages.js の GATES）：セーブの名前・ボタンの id・説明
const MODES = [['hurry', 'hu', 'ステージの時間が 2 倍速で進む'], ['hyper', 'hy', '自機・敵の移動速度 ×1.65、敵弾 ×1.2、獲得コイン ×1.5'], ['endless', 'en', '最終ボス撃破後も続行（敵が際限なく強化）']];
const modeOn = (k) => gateOpen(save, k) && !!save[k];
// ENDLESS は、残り時間を数えるステージ（count）では選べない（0 で一対一になり、続きがない）
// HEAT をまとめて動かすボタン（±HEAT_MAX は 最大 と 0）。1000 からは 2 段（上が下げる・下が上げる）、10000 からは ±10000 も
const heatSteps = (max) => {
  if (max < 100) return [-10, 10, HEAT_MAX];
  if (max < 1000) return [-100, -10, 10, 100, HEAT_MAX];
  const st = [...(max >= 10000 ? [10000] : []), 1000, 100, 10];
  return [...st.map((v) => -v), -HEAT_MAX, ...st, HEAT_MAX];
};
const modeFor = (st, k) => !(k === 'endless' && st.count);
// ステージの記録：最長（残り時間を数えるステージは、クリアの最速）
const bestText = (r) => (r.fast ? `最速 ${fmtTime(r.fast)}` : r.best ? `最長 ${fmtTime(r.best)}` : '');
// CHAOS・INTENDED の記録（ふつうの記録とは別。k：save.chaosRec か save.intendedRec）
function sideNote(k, id) {
  const c = (save[k] || {})[id];
  return c && bestText(c) ? `<br>記録：${c.cleared ? 'クリア ・ ' : ''}${bestText(c)}` : '';
}
const intendedTag = (r) => (r.intended ? `　INTENDED${r.stgMode ? '　STG風' : r.bossOnly ? '　ボスから開始' : ''}` : '');
export function stageUnlocked(st) {
  return st.no === 1 || !!stageRec(STAGES[st.no - 2].id).cleared;
}
// ステージのカードに風景を貼る。描き済みの風景はすぐ貼り、描いていない風景は 1 枚ずつ間をあけて描く（画面を開くのが遅くならないように）
function paintScenes(cards) {
  const todo = [];
  for (const [card, st] of cards) {
    card.classList.add('has-scene');
    const u = stageSceneCached(st.id);
    if (u) card.style.setProperty('--scene', `url(${u})`);
    else todo.push([card, st]);
  }
  const step = () => {
    const it = todo.shift();
    if (!it) return;
    const [card, st] = it;
    if (card.isConnected) {
      const u = stageScene(st.id, st.no);
      if (u) card.style.setProperty('--scene', `url(${u})`);
    }
    if (todo.length) setTimeout(step, 16);
  };
  step();
}
export function showStageSelect() {
  let sel = STAGE_BY_ID[save.selectedStage] && stageUnlocked(STAGE_BY_ID[save.selectedStage]) ? save.selectedStage : 'wastes';
  const node = el(`
    <div class="screen">
      ${topbar('STAGE', 'ステージ選択', undefined, 'stages')}
      <div class="tabs" id="chtabs" style="align-self:stretch"></div>
      <div class="stage-list" id="list"></div>
      <div class="panel" id="opts"></div>
      <div class="dock stg-dock">
        <button class="stg-bar" id="stg-opt-btn" type="button" style="display:none"></button>
        <button class="btn big primary" id="go">DEPLOY</button>
      </div>
    </div>`);
  show(node);
  $('#back', node).onclick = () => { audio.tap(); showCharSelect(); };
  const list = $('#list', node);
  // 表示している章（'boss' は BOSS モード、'train' はトレーニング）
  let ch = (save.stageTab === 'boss' || save.stageTab === 'train') && gateOpen(save, save.stageTab) ? save.stageTab : STAGE_BY_ID[sel].chapter;
  const kind = (c) => (c === 'boss' || c === 'train' ? c : 'stage');
  // BOSS モード：クリア済みのステージのボスたちと連戦する。武器とチャームは自由に選ぶ（save.rushLoadout）
  const cleared = (id) => !!stageRec(id).cleared;
  // 最終ボス連戦は、その章のステージをすべてクリアすると開く
  const rushOk = (id) => {
    const st = STAGE_BY_ID[id];
    if (!st) return false;
    return st.finale ? STAGES.filter((x) => x.chapter === st.finale).every((x) => cleared(x.id)) : cleared(id);
  };
  let rsel = rushOk(save.rushStage) ? save.rushStage : (STAGES.find((st) => cleared(st.id)) || {}).id || null;
  // 賢者の石で入ったときは、BOSS モードもトレーニングもウェポンは石 1 つだけ（選んであるウェポンは残しておく）
  const stone = save.selected === PHILOS.id;
  const firstW = !stone && CHARACTERS[save.selected] ? CHARACTERS[save.selected].weapon : 'ruby';
  const lo = save.rushLoadout || (save.rushLoadout = { w: [firstW], p: [] });
  // 欠けた・今は無い石が入ったセーブでも開けるように整える
  lo.w = (Array.isArray(lo.w) ? lo.w : []).filter((id) => WEAPON_IDS.includes(id));
  lo.p = (Array.isArray(lo.p) ? lo.p : []).filter((id) => PASSIVES[id]);
  // 秘宝の持ち込み（通常のステージと BOSS モードで共通）
  const artHTML = () => {
    const arts = unlockedArtifacts();
    if (save.artSel && !arts.includes(save.artSel)) save.artSel = null;
    const artA = save.artSel ? ARTIFACT_BY_ID[save.artSel] : null;
    const two = upperLv('art2') > 0;
    if (save.artSel2 && (!arts.includes(save.artSel2) || save.artSel2 === save.artSel)) save.artSel2 = null;
    const artB = two && save.artSel2 ? ARTIFACT_BY_ID[save.artSel2] : null;
    return `<div class="toggle-row art-row" style="margin-bottom:10px"><span>ARTIFACT${arts.some(artNew) ? NEW : ''}<small>${arts.length ? (artA ? `${artA.no}　${artA.name}` : '持ち込まない') : '実績を達成すると解放'}</small></span>
        <button class="btn small" id="artsel" ${arts.length ? '' : 'disabled'}>${artA ? '変更' : '選ぶ'}</button></div>
      ${two ? `<div class="toggle-row art-row" style="margin-bottom:10px"><span>ARTIFACT 2<small>${artB ? `${artB.no}　${artB.name}` : '持ち込まない'}</small></span>
        <button class="btn small" id="artsel2" ${arts.length > 1 ? '' : 'disabled'}>${artB ? '変更' : '選ぶ'}</button></div>` : ''}`;
  };
  const artWire = (again, root = node) => {
    const arts = unlockedArtifacts();
    const a1 = $('#artsel', root);
    if (a1) a1.onclick = () => { audio.tap(); pickArtifact(arts.filter((x) => x !== save.artSel2), (id) => { save.artSel = id; persist(); again(); }, true); };
    const a2 = $('#artsel2', root);
    if (a2) a2.onclick = () => { audio.tap(); pickArtifact(arts.filter((x) => x !== save.artSel), (id) => { save.artSel2 = id; persist(); again(); }, true); };
  };
  // 子竜を連れて行くか（通常のステージ・BOSS モード・竜の呼び出しで共通。かえってから出す）◆
  const petHTML = (css) => (save.whelp && save.whelp.lv ? `<div class="toggle-row" style="${css}"><span>子竜を連れて行く</span><button class="switch ${save.whelp.off ? '' : 'on'}" id="pet"></button></div>` : '');
  const petWire = (again, root = node) => { const b = $('#pet', root); if (b) b.onclick = () => { save.whelp.off = !save.whelp.off; audio.tap(); persist(); again(); }; };
  // BOSS モードの最高記録と、1 周のボスの数
  const rushBest = (id) => (id && (save.bossRush || {})[id]) || 0;
  const rushPer = (id) => STAGE_BY_ID[id].events.filter((e) => e.type === 'boss').length;
  // 武器・チャームを自由に選ぶ並び（BOSS モードとトレーニングで共通）。
  // pairs：選んだ武器の進化の相方のチャーム → その武器の宝石（枠を光らせ、右上に武器の印を出す）
  const pickHTML = (ids, list, max, k, pairs = {}) => ids.map((id) => {
    const g = k === 'w' ? WEAPONS[id].gem : PASSIVES[id].gem;
    const on = list.includes(id);
    const pw = pairs[id];
    return `<button class="rp ${on ? 'on' : ''} ${!on && list.length >= max ? 'full' : ''} ${pw ? 'pair' : ''}" data-k="${k}" data-id="${id}" ${pw ? `style="--pc:${gemColor(pw)}"` : ''}><img src="${gemIcon(g, 72)}"><span class="fit" data-lines="1"><b>${GEMS[g].jp}</b></span>${pw ? `<img class="rp-w" src="${gemIcon(pw, 32)}" alt="">` : ''}</button>`;
  }).join('');
  const pairsOf = (ws) => Object.fromEntries(ws.filter((w) => WEAPONS[w] && WEAPONS[w].evo).map((w) => [WEAPONS[w].evo.with, WEAPONS[w].gem]));
  const renderRush = () => {
    app.prepStage(rsel, true);
    const best = rushBest(rsel);
    const lap = best ? Math.floor(best / rushPer(rsel)) : 0;
    setHTML($('#opts', node), `${artHTML()}${petHTML('margin-bottom:10px')}
      ${best ? `<div class="toggle-row" style="margin-bottom:10px"><span>CHECKPOINT<small>最高記録の ${best + 1} 体目（${lap + 1} 周目${lap ? ` ×${rushStep(STAGE_BY_ID[rsel]) ** lap}` : ''}）から。BOSS TREASURE ×${best + 1} を開けた状態で始める</small></span><button class="switch ${save.rushFromBest ? 'on' : ''}" id="rfrom"></button></div>` : ''}
      <div class="rp-head"><span>WEAPON</span><b>${stone ? '1 / 1' : `${lo.w.length} / ${MAX_WEAPONS}`}</b></div>
      <div class="rush-pick">${stone ? pickHTML([PHILOS.id], [PHILOS.id], 1, 'w') : pickHTML(WEAPON_IDS, lo.w, MAX_WEAPONS, 'w')}</div>
      <div class="rp-head"><span>CHARM</span><b>${lo.p.length} / ${MAX_CHARMS}</b></div>
      <div class="rush-pick">${pickHTML(PASSIVE_IDS, lo.p, MAX_CHARMS, 'p', stone ? {} : pairsOf(lo.w))}</div>`);
    fitText($('#opts', node));
    node.querySelectorAll('.rp').forEach((b) => (b.onclick = () => {
      if (b.dataset.id === PHILOS.id) return;
      const arr = b.dataset.k === 'w' ? lo.w : lo.p, max = b.dataset.k === 'w' ? MAX_WEAPONS : MAX_CHARMS;
      const i = arr.indexOf(b.dataset.id);
      if (i >= 0) arr.splice(i, 1);
      else if (arr.length < max) arr.push(b.dataset.id);
      else return;
      audio.tap();
      persist();
      renderRush();
    }));
    artWire(renderRush); petWire(renderRush);
    const rf = $('#rfrom', node);
    if (rf) rf.onclick = () => { save.rushFromBest = !save.rushFromBest; rf.classList.toggle('on', save.rushFromBest); audio.tap(); persist(); };
    $('#go', node).disabled = !rsel || !(stone || lo.w.length);
    pageTip(node, 'rush');
  };
  // トレーニング：的と、武器・チャームのレベル・進化・リミットブレイク（save.trainCfg）
  const tc = save.trainCfg || (save.trainCfg = { target: 'dummy', stage: 1, crowdHp: 1500, low: false, w: [{ id: firstW, lv: WEAPON_MAX, evo: false, lb: 0 }], p: [] });
  if (!(tc.stage >= 1)) tc.stage = 1;
  if (!(tc.crowdHp > 0)) tc.crowdHp = 1500;
  if (tc.target !== 'crowd') tc.target = 'dummy';
  for (const k of ['w', 'p', 'cw', 'cp']) if (tc[k] !== undefined || k === 'w' || k === 'p') tc[k] = (Array.isArray(tc[k]) ? tc[k] : []).filter((it) => it && (k === 'w' || k === 'cw' ? WEAPON_IDS.includes(it.id) : PASSIVES[it.id]));
  // 賢者の石のレベル・進化・リミットブレイク
  if (stone && !(tc.stone && tc.stone.lv >= 1)) tc.stone = { id: PHILOS.id, lv: WEAPON_MAX, evo: false, lb: 0 };
  const trMax = (it, k) => (k === 'w' ? WEAPON_MAX : PASSIVES[it.id].max);
  const trLbMax = (it, k) => (k === 'w' ? 10 : charmLbMax(it.id));
  // まとめて：LV と LB を最小・最大に、ウェポンは進化も（LB と進化は最大レベルでだけ効くので、最大レベルにもする）
  const trBulk = (arr, k) => {
    // 空でも同じ場所に要素を置く（無くなると後ろの並びがずれて、描き直しで絵を作り直してしまう）
    if (!arr.length) return `<div class="tr-bulk" data-k="${k}" style="display:none"></div>`;
    const all = (f) => arr.every(f);
    const lvMin = all((it) => it.lv <= 1), lvMax = all((it) => it.lv >= trMax(it, k));
    const lbMin = all((it) => !it.lb), lbFull = all((it) => it.lv >= trMax(it, k) && (it.lb || 0) >= trLbMax(it, k));
    const evoAll = all((it) => it.evo && it.lv >= trMax(it, k));
    return `<div class="tr-bulk" data-k="${k}"><i>まとめて</i>
      <span>LV</span><button data-b="lv0" ${lvMin ? 'disabled' : ''}>MIN</button><button data-b="lv1" ${lvMax ? 'disabled' : ''}>MAX</button>
      <span>LB</span><button data-b="lb0" ${lbMin ? 'disabled' : ''}>0</button><button data-b="lb1" ${lbFull ? 'disabled' : ''}>MAX</button>
      ${k === 'w' ? `<button class="tr-evo ${evoAll ? 'on' : ''}" data-b="evo">EVO</button>` : ''}</div>`;
  };
  const trRow = (it, k) => {
    const isW = k === 'w';
    const max = isW ? WEAPON_MAX : PASSIVES[it.id].max;
    const lbMax = isW ? 10 : charmLbMax(it.id);
    const gem = isW ? WEAPONS[it.id].gem : PASSIVES[it.id].gem;
    const top = it.lv >= max;
    return `<div class="tr-row" data-k="${k}" data-id="${it.id}">
      <img src="${gemIcon(gem, 64)}">
      <div class="tr-main">
        <div class="tr-top"><span class="tr-name">${GEMS[gem].jp}</span>${isW ? `<button class="tr-evo ${it.evo && top ? 'on' : ''}" data-a="evo" ${top ? '' : 'disabled'}>EVO</button>` : ''}</div>
        <div class="tr-ctls">
          <span>LV</span><button class="iconbtn" data-a="lv" data-d="-1" ${it.lv <= 1 ? 'disabled' : ''}>−</button><button class="tr-num" data-a="lvx">${it.lv}</button><button class="iconbtn" data-a="lv" data-d="1" ${top ? 'disabled' : ''}>＋</button>
          <span>LB</span><button class="iconbtn" data-a="lb" data-d="-1" ${!top || !it.lb ? 'disabled' : ''}>−</button><button class="tr-num" data-a="lbx" ${top ? '' : 'disabled'}>${top ? it.lb || 0 : '-'}</button><button class="iconbtn" data-a="lb" data-d="1" ${!top || (it.lb || 0) >= lbMax ? 'disabled' : ''}>＋</button>
        </div>
      </div>
    </div>`;
  };
  // CHAOS（解放済みなら）：枠の上限なしで全部を持てる。装備は別に覚える（切り替えてもふつうの選択が消えないように）。最初は全部を最大レベル・進化済みで
  const trChaos = () => chaosOpen() && !!tc.chaos;
  const trLists = () => {
    const L = trSets();
    return stone ? { ...L, w: [tc.stone], mw: 1 } : L;
  };
  const trSets = () => {
    if (!trChaos()) return { w: tc.w, p: tc.p, mw: MAX_WEAPONS, mp: MAX_CHARMS };
    if (!Array.isArray(tc.cw)) tc.cw = WEAPON_IDS.map((id) => ({ id, lv: WEAPON_MAX, evo: true, lb: 0 }));
    if (!Array.isArray(tc.cp)) tc.cp = PASSIVE_IDS.map((id) => ({ id, lv: PASSIVES[id].max, evo: false, lb: 0 }));
    return { w: tc.cw, p: tc.cp, mw: WEAPON_IDS.length, mp: PASSIVE_IDS.length };
  };
  const newItem = (k, id) => ({ id, lv: k === 'w' ? WEAPON_MAX : PASSIVES[id].max, evo: k === 'w' && trChaos(), lb: 0 });
  const renderTrain = () => {
    const ids = (arr) => arr.map((x) => x.id);
    const L = trLists(), ch = trChaos();
    const allBtn = (k, n, max) => (ch ? `<button class="rp-all" data-all="${k}">${n >= max ? 'すべて外す' : 'すべて選ぶ'}</button>` : '');
    setHTML($('#opts', node), `${artHTML()}
      <div class="toggle-row" style="margin-bottom:10px"><span>HP 25%<small>自機の HP を 25% に固定する</small></span><button class="switch ${tc.low ? 'on' : ''}" id="tlow"></button></div>
      ${chaosOpen() ? `<div class="toggle-row" style="margin-bottom:10px"><span>CHAOS<small>ウェポン・チャームを全部持てる<br>的の HP ×${CHAOS}</small></span><button class="switch ${ch ? 'on' : ''}" id="tchaos"></button></div>` : ''}
      <div class="rp-head"><span>WEAPON</span>${stone ? '' : allBtn('w', L.w.length, L.mw)}<b>${L.w.length} / ${L.mw}</b></div>
      <div class="rush-pick">${pickHTML(stone ? [PHILOS.id] : WEAPON_IDS, ids(L.w), L.mw, 'w')}</div>
      ${trBulk(L.w, 'w')}
      <div class="tr-list">${L.w.map((it) => trRow(it, 'w')).join('')}</div>
      <div class="rp-head"><span>CHARM</span>${allBtn('p', L.p.length, L.mp)}<b>${L.p.length} / ${L.mp}</b></div>
      <div class="rush-pick">${pickHTML(PASSIVE_IDS, ids(L.p), L.mp, 'p', stone ? {} : pairsOf(ids(L.w)))}</div>
      ${trBulk(L.p, 'p')}
      <div class="tr-list">${L.p.map((it) => trRow(it, 'p')).join('')}</div>`);
    fitText($('#opts', node));
    node.querySelectorAll('.rp').forEach((b) => (b.onclick = () => {
      if (b.dataset.id === PHILOS.id) return;
      const k = b.dataset.k, arr = k === 'w' ? L.w : L.p, max = k === 'w' ? L.mw : L.mp;
      const i = arr.findIndex((x) => x.id === b.dataset.id);
      if (i >= 0) arr.splice(i, 1);
      else if (arr.length < max) arr.push(newItem(k, b.dataset.id));
      else return;
      audio.tap();
      persist();
      renderTrain();
    }));
    node.querySelectorAll('.rp-all').forEach((b) => (b.onclick = () => {
      const k = b.dataset.all, arr = k === 'w' ? L.w : L.p, all = k === 'w' ? WEAPON_IDS : PASSIVE_IDS;
      if (arr.length >= all.length) arr.length = 0;
      else for (const id of all) if (!arr.some((x) => x.id === id)) arr.push(newItem(k, id));
      audio.tap();
      persist();
      renderTrain();
    }));
    node.querySelectorAll('.tr-row button').forEach((b) => (b.onclick = () => {
      const row = b.closest('.tr-row');
      const isW = row.dataset.k === 'w';
      const it = (isW ? L.w : L.p).find((x) => x.id === row.dataset.id);
      const max = isW ? WEAPON_MAX : PASSIVES[it.id].max;
      const d = +b.dataset.d || 0;
      const lbMax = trLbMax(it, row.dataset.k);
      if (b.dataset.a === 'lv') it.lv = Math.max(1, Math.min(max, it.lv + d));
      else if (b.dataset.a === 'lb') it.lb = Math.max(0, Math.min(lbMax, (it.lb || 0) + d));
      // 数字を押すと最小と最大を行き来する
      else if (b.dataset.a === 'lvx') it.lv = it.lv >= max ? 1 : max;
      else if (b.dataset.a === 'lbx') it.lb = (it.lb || 0) >= lbMax ? 0 : lbMax;
      else if (b.dataset.a === 'evo') it.evo = !it.evo;
      audio.tap();
      persist();
      renderTrain();
    }));
    node.querySelectorAll('.tr-bulk button').forEach((b) => (b.onclick = () => {
      const k = b.closest('.tr-bulk').dataset.k, arr = k === 'w' ? L.w : L.p, a = b.dataset.b;
      const evoAll = arr.every((it) => it.evo && it.lv >= trMax(it, k));
      for (const it of arr) {
        const max = trMax(it, k);
        if (a === 'lv0') it.lv = 1;
        else if (a === 'lv1') it.lv = max;
        else if (a === 'lb0') it.lb = 0;
        else if (a === 'lb1') { it.lv = max; it.lb = trLbMax(it, k); }
        else if (a === 'evo') { if (evoAll) it.evo = false; else { it.lv = max; it.evo = true; } }
      }
      audio.tap();
      persist();
      renderTrain();
    }));
    const tl = $('#tlow', node);
    tl.onclick = () => { tc.low = !tc.low; tl.classList.toggle('on', tc.low); audio.tap(); persist(); };
    const tch = $('#tchaos', node);
    // 的の HP の表示も変わるので、カードも描き直す
    if (tch) tch.onclick = () => { tc.chaos = !tc.chaos; audio.tap(); persist(); render(); renderTrain(); };
    artWire(renderTrain);
    $('#go', node).disabled = !L.w.length;
  };
  // ラン開始時に渡す設定：CHAOS なら CHAOS 側の装備を w・p に入れる
  const trainStartCfg = () => {
    const L = trLists();
    const c = JSON.parse(JSON.stringify({ ...tc, w: L.w, p: L.p }));
    c.chaos = trChaos();
    delete c.cw;
    delete c.cp;
    delete c.stone;
    return c;
  };
  const renderOpts = () => {
    const optsBox = $('#opts', node);
    const bar = $('#stg-opt-btn', node);
    if (ch === 'train') { optsBox.style.display = ''; bar.style.display = 'none'; renderTrain(); return; }
    if (ch === 'boss') { optsBox.style.display = ''; bar.style.display = 'none'; renderRush(); return; }
    app.prepStage(sel);
    optsBox.style.display = 'none';
    optsBox.innerHTML = '';
    $('#go', node).disabled = false;
    const rec = stageRec(sel);
    const arts = unlockedArtifacts();
    if ((!rec.cleared && !arts.length) || STAGE_BY_ID[sel].tut) { bar.style.display = 'none'; return; }
    bar.style.display = '';
    const maxHeat = heatTop(rec);
    // HEAT はステージごとに覚える（上限の低いステージを見ただけで、別のステージの選択が下がらないように）
    const hs = save.heatSels || (save.heatSels = {});
    const h = Math.min(maxHeat, hs[sel] ?? 0);
    if (save.artSel && !arts.includes(save.artSel)) save.artSel = null;
    if (save.artSel2 && (!arts.includes(save.artSel2) || save.artSel2 === save.artSel)) save.artSel2 = null;
    const artNames = [save.artSel, upperLv('art2') > 0 ? save.artSel2 : null].filter(Boolean).map((id) => ARTIFACT_BY_ID[id]?.name).filter(Boolean);
    const chips = [];
    // INTENDED の間は、秘宝・HEAT・ほかのモードは使わない（選んだ内容は残る）
    if (rec.cleared && save.intended) chips.push('<span class="sb-c on">INTENDED</span>', ...(save.intendedBoss ? [`<span class="sb-c on">${save.intendedStg && STAGE_BY_ID[sel].stg ? 'STG風' : 'ボスから開始'}</span>`] : []));
    else if (artNames.length) chips.push(`<span class="sb-c art">${artNames.join('・')}</span>`);
    else if (arts.length) chips.push('<span class="sb-c muted">秘宝 なし</span>');
    if (rec.cleared && !save.intended) {
      chips.push(`<span class="sb-c ${h > 0 ? 'heat' : 'muted'}">HEAT ${h}</span>`);
      for (const k of ['endless', 'hyper', 'hurry']) if (modeOn(k) && modeFor(STAGE_BY_ID[sel], k)) chips.push(`<span class="sb-c on">${k.toUpperCase()}</span>`);
      if (chaosOpen() && save.chaos) chips.push('<span class="sb-c chaos">CHAOS</span>');
    } else if (!chips.length) {
      chips.push('<span class="sb-c muted">出撃設定なし</span>');
    }
    if (save.whelp && save.whelp.lv && save.whelp.off && !(rec.cleared && save.intended)) chips.push('<span class="sb-c muted">子竜 なし</span>');
    setHTML(bar, `<span class="sb-chips">${chips.join('')}</span><span class="sb-go">設定 ›</span>`);
    bar.onclick = () => {
      audio.tap();
      openStageOptsSheet();
    };
  };
  // 通常ステージの出撃設定シート（秘宝・HEAT・各モード）
  const openStageOptsSheet = () => {
    const st = STAGE_BY_ID[sel];
    openSheet(`<div class="sht-head"><div class="sht-t"><b>出撃設定</b><div class="sht-sub">${stageTag(st)}　${st.name}</div></div></div>
      <div class="sht-body" id="stg-sht-body"></div>
      <div class="sht-acts"><button class="btn" data-close>閉じる</button></div>`, (sh) => {
      const draw = () => {
        const rec = stageRec(sel);
        const maxHeat = heatTop(rec);
        const hs = save.heatSels || (save.heatSels = {});
        const h = Math.min(maxHeat, hs[sel] ?? 0);
        const m = heatMods(h), base = STAGE_BY_ID[sel].run, rp = save.chaos ? base : runPower(STAGE_BY_ID[sel], h);
        const coinMul = (1 + (0.3 + 0.06 * upperLv('heatCoin')) * h) * (save.chaos ? 1 : STAGE_BY_ID[sel].run.coin);
        const body = $('#stg-sht-body', sh);
        setHTML(body, `<div class="${rec.cleared && save.intended ? 'opts-off' : ''}">${artHTML()}
          <div class="toggle-row"><span>HEAT<small>${rec.cleared ? [['敵HP', m.hp * rp.hp / base.hp], ['敵攻撃', m.dmg * rp.dmg / base.dmg], ['獲得コイン', coinMul]].map(([t, v]) => `<span class="nw">${t} ×${v >= 100 ? fmt(Math.round(v)) : v.toFixed(2)}</span>`).join(' ／ ') : 'このステージをクリアすると解放'}</small></span>
            <div class="heat-ctl"><button class="iconbtn" id="hm" ${h <= 0 ? 'disabled' : ''}>−</button><b class="heat-val h${Math.min(h, HEAT_FULL)}">${h}</b><button class="iconbtn" id="hp" ${h >= maxHeat ? 'disabled' : ''}>＋</button></div></div>
          ${maxHeat >= 10 ? `<div class="heat-q ${maxHeat >= 1000 ? 'wide' : ''} ${maxHeat >= 10000 ? 'w5' : ''}">${heatSteps(maxHeat).map((v) => `<button class="btn small" data-hq="${v}" ${(v < 0 ? h <= 0 : h >= maxHeat) ? 'disabled' : ''}>${v === HEAT_MAX ? `最大 ${maxHeat}` : v === -HEAT_MAX ? '0' : `${v < 0 ? '−' : '＋'}${Math.abs(v)}`}</button>`).join('')}</div>` : ''}
          ${MODES.filter(([k]) => rec.cleared && gateOpen(save, k) && modeFor(st, k)).map(([k, id, t]) => `<div class="toggle-row" style="margin-top:10px"><span>${k.toUpperCase()}<small>${t}</small></span><button class="switch ${save[k] ? 'on' : ''}" id="${id}"></button></div>`).join('')}
          ${rec.cleared && chaosOpen() ? `<div class="toggle-row" style="margin-top:10px"><span>CHAOS<small>全装備で開始<br>強化・宝箱・敵の強さ ×${CHAOS}${sideNote('chaosRec', sel)}</small></span><button class="switch ${save.chaos ? 'on' : ''}" id="ch"></button></div>` : ''}${petHTML('margin-top:10px')}</div>
          ${rec.cleared ? `<div class="toggle-row" style="margin-top:10px"><span>INTENDED<small>ステージごとに決まった強さで遊ぶ<br>上の設定は使えない${sideNote('intendedRec', sel)}</small></span><button class="switch ${save.intended ? 'on' : ''}" id="in"></button></div>` : ''}
          ${rec.cleared && save.intended ? `<div class="toggle-row" style="margin-top:10px"><span>ボスから開始<small>ランダムな装備で、最終ボスとだけ戦う${((save.intendedRec || {})[sel] || {}).boss ? '<br>記録：クリア' : ''}</small></span><button class="switch ${save.intendedBoss ? 'on' : ''}" id="ib"></button></div>` : ''}
          ${rec.cleared && save.intended && save.intendedBoss && st.stg ? `<div class="toggle-row" style="margin-top:10px"><span>STG風モード<small>ウェポンとチャームの代わりに、<br>針と四角弾を撃つ${((save.intendedRec || {})[sel] || {}).stg ? '<br>記録：クリア' : ''}</small></span><button class="switch ${save.intendedStg ? 'on' : ''}" id="is"></button></div>` : ''}`);
        const sync = () => { persist(); draw(); renderOpts(); };
        $('#hm', body).onclick = () => { hs[sel] = Math.max(0, h - 1); audio.tap(); sync(); };
        $('#hp', body).onclick = () => { hs[sel] = Math.min(maxHeat, h + 1); audio.tap(); sync(); };
        body.querySelectorAll('[data-hq]').forEach((b) => (b.onclick = () => { hs[sel] = Math.max(0, Math.min(maxHeat, h + +b.dataset.hq)); audio.tap(); sync(); }));
        artWire(sync, body); petWire(sync, body);
        const en = $('#en', body);
        if (en) en.onclick = () => { save.endless = !save.endless; audio.tap(); sync(); };
        for (const [id, k] of [['#hy', 'hyper'], ['#hu', 'hurry'], ['#ch', 'chaos'], ['#in', 'intended'], ['#ib', 'intendedBoss'], ['#is', 'intendedStg']]) {
          const b = $(id, body);
          if (b) b.onclick = () => { save[k] = !save[k]; audio.tap(); sync(); };
        }
      };
      draw();
    });
  };
  // カードを選ぶ：作り直さずに選択の枠だけ付け替える（作り直すと風景の背景がちらつく）
  const markSel = (card) => list.querySelectorAll('.stage-card').forEach((c) => c.classList.toggle('sel', c === card));
  const render = () => {
    $('.help-btn', node).dataset.help = ch === 'boss' ? 'bossrush' : ch === 'train' ? 'training' : 'stages';
    // 章のタブは、開いた章と次の章（🔒）まで。BOSS・TRAINING は開いてから（stages.js の GATES）
    const chOpen = (c) => STAGES.some((st) => st.chapter === c.no && stageUnlocked(st));
    const shown = CHAPTERS.filter((c, i) => i === 0 || chOpen(c) || chOpen(CHAPTERS[i - 1]) || c.no === ch);
    // 章が増えても 1 段に収まるように、章は「第」と「章」の間に数字だけを並べる
    $('#chtabs', node).innerHTML = `<span class="ch-set"><i>第</i>${shown.map((c) => `<button class="tab ch-n ${c.no === ch ? 'on' : ''} ${chOpen(c) ? '' : 'lk'}" data-c="${c.no}" aria-label="${c.name}${chOpen(c) ? '' : '（未解放）'}">${c.no}</button>`).join('')}<i>章</i></span>` +
      [['boss', 'BOSS'], ['train', 'TRAINING']].filter(([id]) => gateOpen(save, id)).map(([id, t]) => `<button class="tab ${ch === id ? 'on' : ''}" data-c="${id}">${t}</button>`).join('');
    $('#chtabs', node).querySelectorAll('.tab').forEach((b) => (b.onclick = () => {
      audio.tap();
      const was = ch;
      ch = b.dataset.c === 'boss' || b.dataset.c === 'train' ? b.dataset.c : +b.dataset.c;
      save.stageTab = kind(ch) === 'stage' ? null : ch;
      render();
      if (kind(was) !== kind(ch)) renderOpts();
    }));
    list.innerHTML = '';
    if (ch === 'train') {
      // 的：木人（STAGE n の最終ボスと同じ HP）か、群れ（1 体の HP を選ぶ）
      const T_HP = [300, 1500, 6000, 25000];
      for (const [id, name, desc] of [['dummy', '木人', '動かない・攻撃しない的 1 体。倒すと立ち直る'], ['crowd', '群れ', '動かない雑魚 40 体。倒すと湧き直す']]) {
        const on = tc.target === id;
        // HP 無限でブレイクもなしなら、STAGE を選ぶ意味がないので −／＋ を出さない
        // 群れも HP 無限なら 1 体の HP を選ぶ意味がない
        const fixed = id === 'dummy' ? tc.inf && tc.noBreak : !!tc.crowdInf;
        const cm = trChaos() ? CHAOS : 1, cx = cm > 1 ? ` ×${CHAOS}` : '';
        const hp = id === 'dummy' ? (tc.inf ? (tc.noBreak ? 'HP ∞' : `HP ∞ <small class="nw">（STAGE ${tc.stage}${cx} 基準）</small>`) : `HP ${fmt(Math.round(trainDummyHp(tc.stage) * cm))} <small class="nw">（STAGE ${tc.stage} 最終ボス${cx}）</small>`) : tc.crowdInf ? 'HP ∞' : `HP ${fmt(tc.crowdHp * cm)}（1 体）`;
        const card = el(`<div class="stage-card train-card ${on ? 'sel' : ''}" style="--sc:#e8c89a;--sg:rgba(232,200,154,0.35)">
          <div class="st-head"><span class="st-no">TARGET</span></div>
          <div class="st-name">${name}</div>
          <div class="st-desc">${desc}</div>
          ${on ? `<div class="tr-hp"><span>${hp}</span>${fixed ? '' : '<div class="heat-ctl"><button class="iconbtn" data-h="-1">−</button><button class="iconbtn" data-h="1">＋</button></div>'}</div>` : ''}
          ${on && id === 'dummy' ? `<div class="tr-hp"><span>HP 無限</span><button class="switch ${tc.inf ? 'on' : ''}" data-inf="1"></button></div>
          <div class="tr-hp"><span>ブレイクなし</span><button class="switch ${tc.noBreak ? 'on' : ''}" data-nobreak="1"></button></div>` : ''}
          ${on && id === 'crowd' ? `<div class="tr-hp"><span>HP 無限</span><button class="switch ${tc.crowdInf ? 'on' : ''}" data-cinf="1"></button></div>` : ''}
        </div>`);
        card.onclick = (ev) => {
          const hb = ev.target.closest('[data-h]');
          if (ev.target.closest('[data-inf]')) tc.inf = !tc.inf;
          else if (ev.target.closest('[data-cinf]')) tc.crowdInf = !tc.crowdInf;
          else if (ev.target.closest('[data-nobreak]')) tc.noBreak = !tc.noBreak;
          else if (hb) {
            const d = +hb.dataset.h;
            if (id === 'dummy') tc.stage = Math.max(1, Math.min(STAGES.length, tc.stage + d));
            else tc.crowdHp = T_HP[Math.max(0, Math.min(T_HP.length - 1, T_HP.indexOf(tc.crowdHp) + d))] || 1500;
          } else tc.target = id;
          audio.tap();
          persist();
          render();
        };
        list.appendChild(card);
      }
      return;
    }
    const scenes = [];
    if (ch === 'boss') {
      // BOSS モード：ステージごとに、そのステージのボスたちを並べる。章ごとに畳める（開いている章は save.tabs.rushOpen。最初は選んでいるステージの章だけ）
      const selSt = STAGE_BY_ID[rsel];
      const selCh = selSt ? selSt.finale || selSt.chapter : 1;
      const openCh = save.tabs.rushOpen || (save.tabs.rushOpen = [selCh]);
      // 選んでいるステージのある章の見出しに「選択中」
      const markCh = (no) => list.querySelectorAll('.rush-ch').forEach((h) => { h.querySelector('small')?.remove(); if (+h.dataset.c === no) h.insertAdjacentHTML('beforeend', '<small>選択中</small>'); });
      for (const c of CHAPTERS) {
        const isOpen = openCh.includes(c.no);
        const head = el(`<button class="rush-ch ${isOpen ? 'open' : ''}" data-c="${c.no}"><span>${c.name}</span>${c.no === selCh ? '<small>選択中</small>' : ''}</button>`);
        const grp = el(`<div class="rush-group ${isOpen ? '' : 'fold'}"></div>`);
        head.onclick = () => {
          audio.tap();
          const on = !head.classList.contains('open');
          head.classList.toggle('open', on);
          grp.classList.toggle('fold', !on);
          save.tabs.rushOpen = on ? [...new Set([...save.tabs.rushOpen, c.no])] : save.tabs.rushOpen.filter((n) => n !== c.no);
          persist();
        };
        list.append(head, grp);
        for (const st of STAGES.filter((x) => x.chapter === c.no)) {
          const ok = cleared(st.id);
          const best = (save.bossRush || {})[st.id] || 0;
          const bosses = st.events.filter((e) => e.type === 'boss').map((e) => e.enemy);
          const card = el(`<button class="stage-card rush-card ${ok ? '' : 'locked'} ${st.id === rsel ? 'sel' : ''}" style="--sc:${st.pal.accent};--sg:${st.pal.glow}">
            <div class="st-head"><span class="st-no">STAGE ${st.no}</span>${best ? `<span class="st-clear">最高 ${best} 体</span>` : ''}</div>
            <div class="st-name">${stageUnlocked(st) ? st.name : '？？？'}</div>
            ${ok ? `<div class="rush-boss">${bosses.map((id) => enemyImg(ENEMIES[id].sprite || id, ENEMIES[id].r, ENEMIES[id].tint)).join('')}</div>` : `<div class="st-desc">🔒 STAGE ${st.no} をクリアで解放</div>`}
          </button>`);
          if (ok) card.onclick = () => { rsel = st.id; save.rushStage = st.id; audio.cardFlip(st.no); markSel(card); markCh(c.no); renderRush(); };
          if (ok) scenes.push([card, st]);
          grp.appendChild(card);
        }
        // 章の最後に、その章の最終ボスだけと連戦する「最終ボス連戦」
        const fin = FINALE_STAGES.find((x) => x.finale === c.no);
        if (!fin) continue;
        const fok = rushOk(fin.id);
        const fbest = (save.bossRush || {})[fin.id] || 0;
        const fcard = el(`<button class="stage-card rush-card finale ${fok ? '' : 'locked'} ${fin.id === rsel ? 'sel' : ''}">
          <div class="st-head"><span class="st-no">FINALE</span>${fbest ? `<span class="st-clear">最高 ${fbest} 体</span>` : ''}</div>
          <div class="st-name">${fok ? fin.name : '？？？'}</div>
          ${fok ? `<div class="rush-boss">${fin.events.map((e) => e.enemy).map((id) => enemyImg(ENEMIES[id].sprite || id, ENEMIES[id].r, ENEMIES[id].tint)).join('')}</div>` : `<div class="st-desc">🔒 ${c.name}のステージをすべてクリアで解放</div>`}
        </button>`);
        if (fok) fcard.onclick = () => { rsel = fin.id; save.rushStage = fin.id; audio.cardFlip(fin.no); markSel(fcard); markCh(c.no); renderRush(); };
        grp.appendChild(fcard);
      }
      paintScenes(scenes);
      fillEnemyIcons(list);
      return;
    }
    // 第5章は、いちばん上にチュートリアル（章を開いてから）
    for (const st of [...(ch === TUT_STAGE.chapter && stageUnlocked(TUT_STAGE) ? [TUT_STAGE] : []), ...STAGES.filter((x) => x.chapter === ch)]) {
      const open = stageUnlocked(st);
      const rec = stageRec(st.id);
      const card = el(`<button class="stage-card st-fold ${open ? '' : 'locked'} ${st.id === sel ? 'sel' : ''}" style="--sc:${st.pal.accent};--sg:${st.pal.glow}">
        <div class="st-head"><span class="st-no">${st.tut ? st.en : `STAGE ${st.no}`}</span>${rec.cleared ? `<span class="st-clear">CLEAR${rec.heat ? ` ・ HEAT ${rec.heat}` : ''}</span>` : ''}</div>
        <div class="st-name">${open ? st.name : '？？？'}${open && !st.tut ? `<span class="en"${st.lang ? ` lang="${st.lang}"` : ''}>${st.en}</span>` : ''}</div>
        ${open && !st.desc ? '' : `<div class="st-desc">${open ? st.desc : '🔒 前のステージをクリアで解放'}</div>`}
        ${open ? `<div class="st-meta"><span>${st.hazardText}</span><span>${fmtTime(st.time)}</span>${bestText(rec) ? `<span>${bestText(rec)}</span>` : ''}</div>` : ''}
        ${canCall(save, st.id) ? '<div class="st-call"><i data-call>竜を呼び出す ›</i></div>' : ''}
      </button>`);
      if (open) card.onclick = (e) => { if (e.target.closest('[data-call]')) { audio.tap(); showCall(st.id); return; } sel = st.id; audio.cardFlip(st.no); markSel(card); renderOpts(); if (canCall(save, st.id)) pageTip(node, 'call'); };
      if (open) scenes.push([card, st]);
      list.appendChild(card);
    }
    paintScenes(scenes);
  };
  render();
  renderOpts();
  if ($('.stage-card.sel [data-call]', node)) pageTip(node, 'call');
  // 選んでいるステージのカードが、下のボタンの裏に隠れたまま開かないように
  { const lit = $('.stage-card.sel', list), over = lit ? lit.getBoundingClientRect().bottom - $('.stg-dock', node).getBoundingClientRect().top + 12 : 0; if (over > 0) node.scrollTop += over; }
  $('#go', node).onclick = () => {
    if (ch === 'train') {
      if (!trLists().w.length) return;
      audio.select();
      persist();
      app.startGame(save.selected, { stageId: 'wastes', train: trainStartCfg(), artifact: save.artSel || null, artifact2: upperLv('art2') ? save.artSel2 : null });
      return;
    }
    if (ch === 'boss') {
      if (!rsel || !(stone || lo.w.length)) return;
      audio.select();
      save.rushStage = rsel;
      persist();
      app.startGame(save.selected, { stageId: rsel, rush: { w: stone ? [PHILOS.id] : [...lo.w], p: [...lo.p], from: save.rushFromBest ? rushBest(rsel) : 0 }, artifact: save.artSel || null, artifact2: upperLv('art2') ? save.artSel2 : null });
      return;
    }
    audio.select();
    save.selectedStage = STAGE_BY_ID[sel].tut || sel;
    persist();
    const rec = stageRec(sel);
    app.startGame(save.selected, { stageId: sel, heat: Math.min((save.heatSels || {})[sel] ?? 0, heatTop(rec)), endless: !!rec.cleared && modeOn('endless') && modeFor(STAGE_BY_ID[sel], 'endless'), hyper: !!rec.cleared && modeOn('hyper'), hurry: !!rec.cleared && modeOn('hurry'), chaos: !!rec.cleared && chaosOpen() && !!save.chaos, intended: !!rec.cleared && !!save.intended, bossOnly: !!save.intendedBoss, stgMode: !!save.intendedStg, artifact: save.artSel || null, artifact2: upperLv('art2') ? save.artSel2 : null });
  };
}

// ================================================================== 工房
// 工房：現在の効果量と次のレベルの効果量
// 強化の効果の文：1 レベル分の説明の数をレベル倍にする（最大 Lv1 の強化は説明のまま）。lv が 0 なら —
function shopEffect(it, lv) {
  if (it.tl) return it.tl.slice(0, lv).join('<br>') || '—';
  if (it.max === 1) return lv ? it.t : '—';
  if (!lv) return '—';
  const m = it.t.match(/^(.*?)([+-]?)(\d+(?:\.\d+)?)(.*)$/);
  if (!m) return it.t;
  const [, label, sign, num, suf] = m;
  return label + sign + +(parseFloat(num) * lv).toFixed(2) + suf;
}
// 行に出す効果：今の値と、次のレベルの値（「攻撃範囲 +3.5% → +7%」）。最大なら今の値だけ、Lv0 なら次の値だけ
function shopEffectNext(it, lv) {
  if (it.tl) return lv && lv < it.max ? `<span class="lr-next">→ ${it.tl[lv]}</span>` : it.tl[Math.max(0, lv - 1)];
  if (it.max === 1) return it.t;
  if (lv >= it.max) return shopEffect(it, lv);
  const m = it.t.match(/^(.*?)([+-]?)(\d+(?:\.\d+)?)(.*)$/);
  if (!m) return it.t;
  const [, label, sign, num, suf] = m;
  const v = (n) => (n ? sign : '') + +(parseFloat(num) * n).toFixed(2) + suf;
  return lv ? `${label}${v(lv)}<span class="lr-next"> → ${v(lv + 1)}</span>` : `${label}<span class="lr-next">→ ${v(1)}</span>`;
}
const lvPips = (lv, max) => `<span class="pips ${lv >= max ? 'max' : ''}">${Array.from({ length: max }, (_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>`;

// upper = true で上位工房
// 上位工房（開く条件は stages.js の GATES）。開いていれば印を付ける（実績が見る）
export function checkUpperShop() {
  if (!save.upperShop && gateOpen(save, 'masterworks')) {
    save.upperShop = true;
    persist();
  }
}
// 上位工房で大きなものを手に入れた瞬間の全画面（賢者の石の精製・★6 の解放）。art は真ん中の絵
function grandScene({ art, from, name, desc }) {
  audio.evolve();
  haptic();
  const node = el(`
    <div class="screen dark evo-screen">
      ${art}
      <div class="evo-from">${from}</div>
      <div class="evo-name">${name}</div>
      <div class="evo-desc">${desc}</div>
      <div class="tap-hint" id="tap">TAP TO CONTINUE</div>
      <div class="flash"></div>
    </div>`);
  screens().appendChild(node);
  setTimeout(() => audio.bigWin(), 700);
  guard(node, 1300);
  setTimeout(() => { const t = $('#tap', node); if (t) t.style.opacity = 1; }, 1300);
  node.onclick = () => { audio.tap(); node.remove(); };
}
const stoneScene = () => grandScene({ art: `<img class="evo-gem" src="${gemIcon(PHILOS.id, 200)}" alt="" style="filter:drop-shadow(0 0 40px ${gemColor(PHILOS.id)})">`, from: GEMS[PHILOS.id].en, name: GEMS[PHILOS.id].jp, desc: '初期ウェポン石に追加' });
// 並ぶ 3 つは、着けているもの（空いている部位は代わりの絵）
function sixScene() {
  const w = wornGear(), spare = { ring: 'ruby', neck: 'sapphire', ear: 'diamond' };
  const pic = (k) => { const it = w.find((x) => x.s === k); return `<img class="evo-gem ${k}" src="${it ? gearImg(it) : imgUrl(`img/gear/${k}_${spare[k]}_gold.webp`)}" alt="">`; };
  grandScene({ art: `<div class="six-trio">${['ring', 'neck', 'ear'].map(pic).join('')}</div><div class="six-stars">★★★★★★</div>`, from: 'ACCESSORY', name: '★6 解放', desc: '宝箱から★6 が出るようになる' });
}
export function showShop(upper = false) {
  const up = upper ? save.upgrades2 : save.upgrades;
  const upOff = save.upgrades2Off; // ON／OFF は上位工房だけ
  const ITEMS = upper ? UPPER_SHOP : SHOP; // 上位工房は専用の強化（data.js の UPPER_SHOP）
  const costOf = (it, lv) => (upper ? it.cost[lv] : shopCost(it, lv));
  // 上位工房の一部は、先のステージをクリアしてから（stages.js の GATES）、または前の強化を最大まで上げてから（data.js の after）買える
  const shut = (it) => upper && !up[it.id] && (!gateOpen(save, it.id) || !!upperBefore(save, it));
  const shutText = (it) => (gateOpen(save, it.id) ? `${upperBefore(save, it).name}を最大にすると解放` : gateText(it.id));
  checkUpperShop();
  const node = el(`
    <div class="screen" data-nav="power">
      ${upper ? topbar('MASTERWORKS', '上位工房', undefined, 'workshop#upper') : topbar('WORKSHOP', '工房', undefined, 'workshop')}
      <div class="lrows" id="list"></div>
      <div class="refund-row"><button class="btn small" id="refund"></button></div>
    </div>`);
  show(node);
  pageTip(node, upper ? 'masterworks' : 'workshop');
  $('#back', node).onclick = () => { audio.tap(); showHub('power'); };
  const list = $('#list', node);
  // 実際に払ったコイン（値段を変えても、払った分だけ返す。main.js で旧セーブから引き継ぐ）
  const paid = save.shopPaid || (save.shopPaid = { front: 0, upper: 0 });
  const pk = upper ? 'upper' : 'front';
  const spent = () => paid[pk] || 0;
  // 全額返金：強化をすべて Lv0 に戻し、使ったコインを返す（工房と上位工房は別々）
  $('#refund', node).onclick = () => {
    const v = spent();
    if (!v) return;
    audio.tap();
    if (!confirm(`${upper ? '上位工房' : '工房'}の強化をすべて Lv0 に戻し、${fmt(v)} コインを返金します。よろしいですか？`)) return;
    save.coins += v;
    paid[pk] = 0;
    for (const k of Object.keys(up)) delete up[k];
    if (upper) for (const k of Object.keys(upOff)) delete upOff[k];
    persist();
    audio.coin();
    render();
    refreshCoinPill();
  };
  // 強化する（最大なら ON／OFF を切り替える）。できたら true
  const act = (it) => {
    const lv = up[it.id] || 0;
    if (shut(it)) return false;
    if (lv >= it.max && !upper) return false;
    if (lv >= it.max) {
      if (upOff[it.id]) delete upOff[it.id];
      else upOff[it.id] = true;
      persist();
      audio.tap();
      return true;
    }
    const cost = costOf(it, lv);
    if (save.coins < cost) return false;
    save.coins -= cost;
    paid[pk] = (paid[pk] || 0) + cost;
    up[it.id] = lv + 1;
    persist();
    audio.levelUp();
    haptic();
    getApp().checkMetaAchievements && getApp().checkMetaAchievements();
    refreshCoinPill();
    return true;
  };
  // 上位工房の値段はどれもきりがよいので、短く書く
  const price = (n) => (upper ? kmb(n) : fmt(n));
  // 行の右のボタン（買う・MAX ON／OFF）
  const btnHTML = (it, lv) => {
    const max = lv >= it.max;
    if (max && !upper) return '<span class="lbtn max">MAX</span>';
    if (max) return `<button class="lbtn max ${upOff[it.id] ? 'off' : ''}" data-act>${upOff[it.id] ? 'OFF' : 'MAX ON'}</button>`;
    if (shut(it)) return '<button class="lbtn gold" disabled>🔒</button>';
    const cost = costOf(it, lv);
    return `<button class="lbtn gold" data-act ${save.coins < cost ? 'disabled' : ''}>${coinIco}${price(cost)}</button>`;
  };
  // 行を押すと、くわしい中身をシートで出す
  const detail = (it) => {
    const body = () => {
      const lv = up[it.id] || 0, max = lv >= it.max, cost = max ? 0 : costOf(it, lv);
      return `<div class="sht-head"><img class="sht-ico" src="${shopIcon(it.id, 96)}" alt=""><div><div class="sht-name">${it.name}</div><div class="sht-sub">LV ${lv} / ${it.max}</div>${lvPips(lv, it.max)}</div></div>
        <div class="sht-body"><div class="sht-kv"><span>現在の効果</span><b>${shopEffect(it, lv)}</b></div>
          ${max ? '' : `<div class="sht-kv"><span>次のレベル</span><b class="up">${it.tl ? it.tl[lv] : shopEffect(it, lv + 1)}</b></div>`}
          ${it.max > 1 && !it.tl ? `<div class="sht-note">1 レベルごとに ${it.t}</div>` : ''}</div>
        <div class="sht-acts">${max && !upper ? '' : shut(it) ? `<button class="btn big primary" disabled>${shutText(it)}</button>` : max ? `<button class="btn big primary" data-sact>${upOff[it.id] ? 'ON にする' : 'OFF にする'}</button>`
          : `<button class="btn big primary" data-sact ${save.coins < cost ? 'disabled' : ''}>強化<span class="sht-cost">${coinIco}${price(cost)}</span></button>`}
          <button class="btn" data-close>閉じる</button></div>`;
    };
    openSheet(body(), (sh) => {
      sh.addEventListener('click', (e) => {
        const b = e.target.closest('[data-sact]');
        if (!b || b.disabled) return;
        if (act(it)) { setHTML(sh, body()); render(); }
      });
    });
  };
  // 上位工房のいちばん下：賢者の石の精製（1 回きり。返金・実績・最大の数には入らない）。第4章をクリアするまで行そのものを出さない
  const stoneGot = () => !!save.unlocked[PHILOS.id];
  const stoneRow = () => {
    if (!upper || !philosOpen(save)) return '';
    return `<div class="lrow stone-row" data-id="${PHILOS.id}" role="button" tabindex="0">
        <img class="lr-ico" src="${gemIcon(PHILOS.id, 72)}" alt="">
        <div class="lr-mid"><div class="lr-line"><b class="lr-name">賢者の石の精製</b>${save.seen.philos ? '' : NEW}</div>
          <div class="lr-line"><span class="lr-val">${stoneGot() ? GEMS[PHILOS.id].jp : '初期ウェポン石を精製'}</span></div></div>
        ${stoneGot() ? '<span class="lbtn max">精製済</span>' : `<button class="lbtn gold" ${save.coins < PHILOS.cost ? 'disabled' : ''}>${coinIco}${price(PHILOS.cost)}</button>`}</div>`;
  };
  // ★6 のアクセサリー：★5 を一定の数手に入れるまで行そのものを出さない（1 回きり。返金・実績・最大の数には入らない）
  const six = gearState();
  const sixRow = () => (!upper || !(six.six || sixReady()) ? '' : `<div class="lrow stone-row six-row" data-id="gear6" role="button" tabindex="0">
        <img class="lr-ico" src="${imgUrl('img/gear/ring_ruby_gold.webp')}" alt="">
        <div class="lr-mid"><div class="lr-line"><b class="lr-name">★6 アクセサリー</b>${six.six || save.seen.gear6 ? '' : NEW}</div>
          <div class="lr-line"><span class="lr-val">宝箱から★6 が出るようになる</span></div></div>
        ${six.six ? '<span class="lbtn max">解放済</span>' : `<button class="lbtn gold" ${save.coins < GEAR6_COST ? 'disabled' : ''}>${coinIco}${price(GEAR6_COST)}</button>`}</div>`);
  const sixSheet = () => {
    if (!save.seen.gear6) { save.seen.gear6 = true; persist(); render(); refreshNav(); }
    openSheet(`<div class="sht-head"><img class="sht-ico" src="${imgUrl('img/gear/ring_ruby_gold.webp')}" alt=""><div><div class="sht-name">★6 アクセサリー</div><div class="sht-sub">宝箱から★6 が出るようになる</div></div></div>
      <div class="sht-body"><div class="sht-kv"><span>効果の数</span><b>5 つ</b></div><div class="sht-note">全額返金の対象外</div></div>
      <div class="sht-acts">${six.six ? '' : `<button class="btn big primary" data-sact ${save.coins < GEAR6_COST ? 'disabled' : ''}>解放<span class="sht-cost">${coinIco}${price(GEAR6_COST)}</span></button>`}
        <button class="btn" data-close>閉じる</button></div>`, (sh, close) => {
      sh.addEventListener('click', (e) => {
        const b = e.target.closest('[data-sact]');
        if (!b || b.disabled || six.six || save.coins < GEAR6_COST) return;
        save.coins -= GEAR6_COST;
        six.six = true;
        persist();
        refreshCoinPill();
        render();
        close();
        sixScene();
      });
    });
  };
  // 高いうえに返金できないので、行の値段を押しても買わず、シートで買う
  const stoneSheet = () => {
    if (!save.seen.philos) { save.seen.philos = true; persist(); render(); refreshNav(); }
    const G = GEMS[PHILOS.id], got = stoneGot();
    openSheet(`<div class="sht-head"><img class="sht-ico" src="${gemIcon(PHILOS.id, 96)}" alt=""><div><div class="sht-name">賢者の石の精製</div><div class="sht-sub">${G.en}</div></div></div>
      <div class="sht-body"><div class="sht-kv"><span>初期ウェポン石</span><b>${G.jp}</b></div>
        <div class="sht-note">全額返金の対象外</div></div>
      <div class="sht-acts">${got ? '' : `<button class="btn big primary" data-sact ${save.coins < PHILOS.cost ? 'disabled' : ''}>精製<span class="sht-cost">${coinIco}${price(PHILOS.cost)}</span></button>`}
        <button class="btn" data-close>閉じる</button></div>`, (sh, close) => {
      sh.addEventListener('click', (e) => {
        const b = e.target.closest('[data-sact]');
        if (!b || b.disabled || stoneGot() || save.coins < PHILOS.cost) return;
        save.coins -= PHILOS.cost;
        save.unlocked[PHILOS.id] = true;
        save.philosPaid = PHILOS.cost;
        persist();
        refreshCoinPill();
        render();
        close();
        stoneScene();
      });
    });
  };
  const render = () => {
    const v = spent();
    $('#refund', node).innerHTML = `全額返金 ${coinIco}${fmt(v)}`;
    $('#refund', node).disabled = !v;
    setHTML(list, ITEMS.map((it) => {
      const lv = up[it.id] || 0;
      return `<div class="lrow ${upper && lv >= it.max && upOff[it.id] ? 'off' : ''}" data-id="${it.id}" role="button" tabindex="0">
        <img class="lr-ico" src="${shopIcon(it.id, 72)}" alt="">
        <div class="lr-mid"><div class="lr-line"><b class="lr-name">${it.name}</b>${lvPips(lv, it.max)}</div>
          <div class="lr-line"><span class="lr-val">${shut(it) ? shutText(it) : shopEffectNext(it, lv)}</span></div></div>
        ${btnHTML(it, lv)}</div>`;
    }).join('') + stoneRow() + sixRow());
    fitLine(list, '.lr-name', 10.5);
    fitLine(list, '.lr-val', 9.5);
  };
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.lrow');
    if (!row) return;
    if (row.dataset.id === PHILOS.id) { audio.tap(); stoneSheet(); return; }
    if (row.dataset.id === 'gear6') { audio.tap(); sixSheet(); return; }
    const it = ITEMS.find((x) => x.id === row.dataset.id);
    const b = e.target.closest('[data-act]');
    if (b) {
      if (b.disabled) return;
      if (act(it)) { render(); const nr = list.querySelector(`[data-id="${it.id}"]`); if (nr) nr.classList.add('bought'); }
      return;
    }
    audio.tap();
    detail(it);
  });
  render();
}

// ================================================================== ガチャ
const RANK_COLOR = { R: '#7fd0ff', SR: '#c78bff', SSR: '#ffd24a', UR: '#ffffff' };

// 採掘が弾ける演出：at の要素から、菱形の枠と細い光の線が広がる（何度も続けて掘るので、画面全体は光らせない。ユーザーの指定）
function burst(node, color, at) {
  const R = node.getBoundingClientRect(), r = at.getBoundingClientRect(), n = 16;
  const x = r.left + r.width / 2 - R.left, y = r.top + r.height / 2 - R.top + node.scrollTop;
  const b = el(`<div class="fxb" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--fc:${color}"><i></i><i></i><i></i>${Array.from({ length: n }, (_, i) => `<b style="--a:${((i + 0.5) * 360) / n}deg;--l:${i % 2 ? 0.62 : 1}"></b>`).join('')}</div>`);
  node.appendChild(b);
  setTimeout(() => b.remove(), 900);
}
// 掘る回数の行は MINE_ROWS 個だけを出し、ほかは畳む（ユーザーの指定）。出すものは編集のシートで選ぶ（save.minePick）。
// まだ選んでいなければ、開いたときのコインで掘れるいちばん大きい回数と、その 1 つ先まで
const MINE_ROWS = 3;
function minePicks(pulls) {
  const own = pulls.filter((b) => Array.isArray(save.minePick) && save.minePick.includes(b.n)).slice(0, MINE_ROWS);
  if (own.length) return own;
  const top = pulls.reduce((a, b, i) => (save.coins >= b.cost ? i : a), 0), end = Math.max(MINE_ROWS, Math.min(pulls.length, top + 2));
  return pulls.slice(Math.max(0, end - MINE_ROWS), end);
}
// 出す回数を選ぶシート
function minePickSheet(pulls, done) {
  let on = minePicks(pulls).map((b) => b.n);
  openSheet('', (sh, close) => {
    const draw = () => setHTML(sh, `<div class="sht-head"><div class="sht-name">表示する回数</div><b class="mine-cnt">${on.length} / ${MINE_ROWS}</b></div>
      <div class="sht-body mine-pick">${pulls.map((b) => `<button class="chip ${on.includes(b.n) ? 'on' : ''}" data-n="${b.n}">×${kmb(b.n)}</button>`).join('')}</div>
      <div class="sht-acts"><div class="gw-two rev"><button class="btn" data-close>キャンセル</button><button class="btn primary" data-ok ${on.length ? '' : 'disabled'}>保存</button></div></div>`);
    draw();
    sh.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.n) {
        const n = +b.dataset.n;
        audio.tap();
        if (on.includes(n)) on = on.filter((x) => x !== n);
        else if (on.length < MINE_ROWS) on = [...on, n];
        else { notice('採掘', `選べるのは ${MINE_ROWS} つまでです`); return; }
        draw();
      } else if (b.dataset.ok !== undefined) { save.minePick = pulls.map((x) => x.n).filter((n) => on.includes(n)); audio.select(); persist(); close(); done(); }
    });
  });
}
// 「ほかの回数」を開いているか（交換所などから戻ったときも、そのままにする）
let mineOpen = false;
export function showGacha() {
  // 掘る回数：下の行ほど深く掘る
  const pulls = [{ n: 1, cost: GACHA_COST, t: '' }, { n: 10, cost: GACHA10_COST, t: '大原石以上 1 枠確定' }, ...GACHA_BULK.filter((b) => upperLv(b.up) >= b.lv).map((b) => ({ ...b, t: `秘石 ${kmb(b.ur)} 個以上確定` }))];
  const row = (b) => `<button class="mrow" id="g${b.n}" data-n="${b.n}"><b>×${kmb(b.n)}</b><span>${b.t}</span><em><div>${coinIco}${kmb(b.cost)}</div>${b.n > 1 ? `<small>${Math.round((1 - b.cost / (GACHA_COST * b.n)) * 100)}% OFF</small>` : ''}</em></button>`;
  // 選んだ回数の下に、ほかの回数を畳んでおく（開いても、上の行の場所は動かない）
  const rowsHTML = () => {
    const on = pulls.length > MINE_ROWS ? minePicks(pulls) : pulls, rest = pulls.filter((b) => !on.includes(b));
    return on.map(row).join('') + (rest.length ? `<div class="mine-fold"><button id="gmore" aria-expanded="${mineOpen}">ほかの回数</button><button id="gpick">編集</button></div><div class="mine-rest" ${mineOpen ? '' : 'hidden'}>${rest.map(row).join('')}</div>` : '');
  };
  const node = el(`
    <div class="screen gacha-screen" data-nav="jewel">
      ${topbar('MINING', '採掘', undefined, 'mining')}
      <div class="mine-stage"><div class="altar" id="altar"><div class="ring"></div><div class="ring r2"></div><img class="core" src="${pickaxeIcon(160)}"></div>
        <div id="gres" class="center-col"></div></div>
      <div class="mine-rows" id="gbtns">${rowsHTML()}</div>
      <button class="btn dust-btn" id="gex" ${gateOpen(save, 'exchange') ? '' : 'disabled'}>EXCHANGE<span class="sub">${gateOpen(save, 'exchange') ? '交換所' : gateText('exchange')} ／ ジェムダスト <b id="dustn">${fmt(save.dust || 0)}</b></span></button>
      <div class="odds"><span class="nw">UR 3%：秘石</span> ／ <span class="nw">SSR 10%：大原石</span> ／ <span class="nw">SR 27%：原石</span> ／ <span class="nw">R 60%：原石の欠片 ×2</span></div>
    </div>`);
  show(node);
  pageTip(node, 'mining');
  $('#back', node).onclick = () => { audio.tap(); showHub('jewel'); };
  const btns = $('#gbtns', node);
  const altar = $('#altar', node);
  const upd = () => {
    for (const b of pulls) $(`#g${b.n}`, node).disabled = save.coins < b.cost;
    $('#dustn', node).textContent = fmt(save.dust || 0);
  };
  $('#gex', node).onclick = () => { audio.tap(); showExchange(showGacha); };
  const run = async (n) => {
    const cost = pulls.find((b) => b.n === n).cost;
    if (save.coins < cost) return;
    save.coins -= cost;
    save.stats.gacha += n;
    // 100 連からは、レア度ごとにまとめた結果
    const bulk = GACHA_BULK.find((b) => b.n === n), results = bulk ? gachaBulk(bulk) : gachaPull(n);
    for (const r of results) save.rough[r.tier] = (save.rough[r.tier] || 0) + r.n;
    save.dust = (save.dust || 0) + results.reduce((a, r) => a + r.dust, 0);
    persist();
    refreshCoinPill();
    btns.style.visibility = 'hidden';
    node.scrollTo({ top: 0, behavior: 'smooth' });
    const res = $('#gres', node);
    res.innerHTML = '';
    altar.classList.remove('hidden', 'burst');
    const best = results.reduce((a, b) => (rankNum(b.rank) > rankNum(a.rank) ? b : a));
    // 溜め → 最高レアの色へ変化 → 炸裂
    altar.style.setProperty('--cc', '#ffffff');
    altar.classList.add('charge');
    audio.drumroll(1.2);
    await wait(700);
    altar.style.setProperty('--cc', RANK_COLOR[best.rank]);
    // UR は虹色に変わり続ける
    let hue = 0;
    const rainbow = best.rank === 'UR' ? setInterval(() => altar.style.setProperty('--cc', `hsl(${(hue += 24) % 360},100%,65%)`), 40) : 0;
    await wait(rankNum(best.rank) >= 3 ? 900 : 500);
    clearInterval(rainbow);
    altar.classList.remove('charge');
    altar.classList.add('burst');
    burst(node, best.rank === 'UR' ? '#ffd24a' : RANK_COLOR[best.rank], altar);
    audio.capsule(rankNum(best.rank));
    haptic();
    await wait(300);
    altar.classList.add('hidden');
    if (n === 1) {
      res.appendChild(el(gachaCardHTML(results[0], true)));
    } else if (bulk) {
      await gachaStacks(res, results, n);
    } else {
      const wrap = el('<div class="gacha-result"></div>');
      res.appendChild(wrap);
      const L = results.slice().sort((a, b) => rankNum(b.rank) - rankNum(a.rank));
      for (let i = 0; i < L.length; i++) {
        const c = el(gachaCardHTML(L[i], false));
        c.style.animationDelay = i * 0.1 + 's';
        wrap.appendChild(c);
        setTimeout(() => audio.cardFlip(i % 6), i * 100);
      }
      await wait(results.length * 100);
      if (rankNum(best.rank) >= 3) audio.bigWin();
    }
    btns.style.visibility = '';
    upd();
    getApp().checkMetaAchievements && getApp().checkMetaAchievements();
    refreshCoinPill();
  };
  btns.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.n) run(+b.dataset.n);
    else if (b.id === 'gmore') { audio.tap(); mineOpen = !mineOpen; b.setAttribute('aria-expanded', mineOpen); $('.mine-rest', btns).hidden = !mineOpen; } else { audio.tap(); minePickSheet(pulls, () => { setHTML(btns, rowsHTML()); upd(); }); }
  });
  upd();
}

// 100 連からの結果：レア度ごとに 1 つの山に重ねて、手に入った原石の数を数え上げる（低いレア度から順に）
async function gachaStacks(box, groups, pulls) {
  const wrap = el('<div class="gacha-stacks"></div>');
  box.appendChild(wrap);
  const nodes = groups.map((g) => {
    const R = ROUGH[g.tier];
    const s = el(`<div class="gstack r-${g.rank}">
      <div class="gs-pile"><i class="ghost"></i><i class="ghost"></i>
        <div class="gcard r-${g.rank}"><span class="rarbadge r-${g.rank}">${g.rank}</span><img src="${roughIcon(g.tier, R.color, 72)}"></div></div>
      <div class="gs-side"><span class="gs-name">${R.name}</span><b class="gs-n ${g.n >= 1e9 ? 'vast' : g.n >= 1e6 ? 'huge' : g.n >= 1e4 ? 'wide' : ''}">×0</b><small class="gs-total">ダスト<wbr> +${fmt(g.dust)}</small></div>
    </div>`);
    s.style.visibility = 'hidden';
    wrap.appendChild(s);
    return s;
  });
  const dust = groups.reduce((a, g) => a + g.dust, 0);
  box.appendChild(el(`<div class="gs-sum">${kmb(pulls)} 連 ／ ジェムダスト +${fmt(dust)}</div>`));
  for (let i = groups.length - 1; i >= 0; i--) {
    const s = nodes[i], g = groups[i];
    s.style.visibility = '';
    s.classList.add('in');
    audio.cardFlip(groups.length - 1 - i);
    await countUp($('.gs-n', s), g.n, 380 + Math.min(100, g.count) * 6, (v) => '×' + fmt(Math.round(v)));
    haptic();
    await wait(120);
  }
  audio.bigWin();
}
const rankNum = (r) => ({ R: 1, SR: 2, SSR: 3, UR: 4 })[r] || 0;
function gachaCardHTML(r, big) {
  const R = ROUGH[r.tier];
  const icon = roughIcon(r.tier, R.color, big ? 120 : 72);
  const name = `${big ? R.name : R.short}${r.n > 1 ? ` ×${r.n}` : ''}`;
  if (big) {
    return `<div class="gacha-big"><span class="rarbadge r-${r.rank}" style="font-size:16px;line-height:22px;padding:0 10px">${r.rank}</span><img src="${icon}"><div class="gname">${name}</div>
      <div class="hint">ジェムダスト +${r.dust}</div></div>`;
  }
  return `<div class="gcard r-${r.rank}"><span class="rarbadge r-${r.rank}">${r.rank}</span><img src="${icon}"><div class="gn">${name}</div></div>`;
}

// ------------------------------------------------------------------ 交換所
// 個数を選ぶ行：[−] n [＋] と、＋10・＋100・最大（最大まで上げたら最小に戻す）。max は選べる上限。変わるたびに on(n) を呼ぶ
function qtyRow(max, on) {
  let n = 1;
  const box = el(`<div class="qty"><div class="qty-n"><button class="iconbtn" data-d="-1" aria-label="1 減らす">−</button><b></b><button class="iconbtn" data-d="1" aria-label="1 増やす">＋</button></div>
    <div class="qty-q">${[10, 100].filter((v) => max >= v).map((v) => `<button class="btn small" data-d="${v}">＋${v}</button>`).join('')}<button class="btn small" data-m></button></div></div>`);
  const set = (v) => {
    n = Math.max(1, Math.min(max, v));
    $('b', box).textContent = fmt(n);
    $('[data-d="-1"]', box).disabled = n <= 1;
    box.querySelectorAll('[data-d]').forEach((b) => { if (+b.dataset.d > 0) b.disabled = n >= max; });
    $('[data-m]', box).textContent = n >= max && max > 1 ? '最小' : '最大';
    $('[data-m]', box).disabled = max <= 1;
    on(n);
  };
  box.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    audio.tap();
    // 1 個のときの ＋10・＋100 は、ちょうど 10・100 にする
    if (b.dataset.m !== undefined) set(n >= max ? 1 : max);
    else { const d = +b.dataset.d; set(d > 1 && n === 1 ? d : n + d); }
  });
  return { box, init: () => set(1), get n() { return n; } };
}
// 交換の個数を選ぶシート
function exchangeSheet(t, done) {
  const cost = EXCHANGE[t], max = Math.floor((save.dust || 0) / cost);
  if (max < 1) return;
  openSheet(`<div class="sht-head"><img class="sht-ico" src="${roughIcon(t, ROUGH[t].color, 96)}" alt=""><div><div class="sht-name">${ROUGH[t].name}</div><div class="sht-sub">所持 ${fmt(save.rough[t] || 0)}</div></div></div>
    <div class="sht-body"><div id="xq"></div>
      <div class="sht-kv"><span>使うジェムダスト</span><b id="xu"></b></div>
      <div class="sht-kv"><span>残り</span><b id="xr"></b></div></div>
    <div class="sht-acts"><button class="btn big primary" data-sact>交換</button><button class="btn" data-close>閉じる</button></div>`, (sh, close) => {
    const q = qtyRow(max, (n) => { $('#xu', sh).textContent = fmt(cost * n); $('#xr', sh).textContent = fmt((save.dust || 0) - cost * n); });
    $('#xq', sh).appendChild(q.box);
    q.init();
    let used = false;
    $('[data-sact]', sh).onclick = () => {
      if (used || (save.dust || 0) < cost * q.n) return;
      used = true;
      save.dust -= cost * q.n;
      save.rough[t] = (save.rough[t] || 0) + q.n;
      persist();
      audio.levelUp();
      haptic();
      done();
      close();
    };
  });
}
// back：戻る先（宝石のハブか採掘）
export function showExchange(back = () => showHub('jewel')) {
  const node = el(`<div class="screen exch-screen" data-nav="jewel">
    ${topbar('EXCHANGE', '交換所', '<span class="dustv">ジェムダスト <b id="xd"></b></span>', 'mining#exchange')}
    <div id="xl"></div>
  </div>`);
  // 交換できるもの（行を押すと、個数か宝石を選ぶ画面を開く）。行は変わったところだけ書き換える
  const acts = {};
  const render = () => {
    const dust = save.dust || 0;
    $('#xd', node).textContent = fmt(dust);
    const row = (key, icon, name, have, cost) => `<button class="lrow exch-row ${dust >= cost ? '' : 'off'}" data-x="${key}" ${dust >= cost ? '' : 'disabled'}><img class="lr-ico" src="${icon}" alt="">
      <span class="lr-mid"><span class="lr-line"><b class="lr-name">${name}</b><small class="lr-lv">×${fmt(have)}</small></span></span><span class="lbtn gold">${cost}</span></button>`;
    const free = ['mystic', 'large'].map((t) => { acts[t] = { rough: t }; return row(t, roughIcon(t, ROUGH[t].color, 72), ROUGH[t].name, save.rough[t] || 0, EXCHANGE[t]); });
    // 選べる原石：押すと宝石を選ぶ画面を開き、選んでから交換する
    const picks = ROUGH_IDS.slice().reverse().map((t) => { acts['p' + t] = { pick: t }; return row('p' + t, roughIcon(t, ROUGH[t].color, 72), `指定${ROUGH[t].name}`, pickRoughs().filter((x) => x.tier === t).reduce((a, x) => a + x.n, 0), EXCHANGE.pick[t]); });
    setHTML($('#xl', node), `<div class="lrows">${free.join('')}</div><div class="label pick-label">指定原石</div><div class="lrows">${picks.join('')}</div>`);
  };
  $('#xl', node).addEventListener('click', (e) => {
    const b = e.target.closest('[data-x]');
    if (!b || b.disabled) return;
    const a = acts[b.dataset.x];
    audio.tap();
    if (a.pick) pickRoughDialog(a.pick, render);
    else exchangeSheet(a.rough, render);
  });
  render();
  show(node);
  $('#back', node).onclick = () => { audio.tap(); back(); };
  pageTip(node, 'exchange');
}

// 選べる原石の宝石を選ぶ画面（その宝石の最高品質も出す）。交換したら done で交換所を描き直す
function pickRoughDialog(tier, done) {
  const R = ROUGH[tier], cost = EXCHANGE.pick[tier], max = Math.floor((save.dust || 0) / cost);
  if (max < 1) return;
  let sel = null;
  const ov = el(`<div class="screen dim at-over">
    <div class="panel exch pick-rough">
      <div class="exch-head"><span>${R.name} <small>宝石を選ぶ</small></span><span class="dustv">ジェムダスト <b>${fmt(save.dust || 0)}</b></span></div>
      <div class="rush-pick">${COLLECTION_IDS.map((id) => {
        const j = save.jewels[id];
        const g = j && j.n ? GRADES[j.best] : null;
        return `<button class="rp" data-id="${id}"><img src="${gemIcon(id, 72)}"><span>${GEMS[id].jp}</span>${g ? `<i class="pk-g ${g.id === 'SS' ? 'prism-text' : ''}" style="${g.id === 'SS' ? '' : `color:${g.color}`}">${g.id}</i>` : ''}</button>`;
      }).join('')}</div>
      <div class="pk-foot"><div id="pq"></div><div class="pk-btns"><button class="btn" id="pc">やめる</button><button class="btn gold" id="pg" disabled></button></div></div>
    </div></div>`);
  const q = qtyRow(max, (n) => { $('#pg', ov).textContent = `交換 ${fmt(cost * n)}`; });
  $('#pq', ov).appendChild(q.box);
  q.init();
  ov.querySelectorAll('.rp').forEach((b) => (b.onclick = () => {
    audio.tap();
    sel = b.dataset.id;
    ov.querySelectorAll('.rp').forEach((x) => x.classList.toggle('on', x === b));
    $('#pg', ov).disabled = false;
  }));
  $('#pc', ov).onclick = () => { audio.tap(); ov.remove(); };
  cornerBtn(ov, $('#pc', ov));
  $('#pg', ov).onclick = () => {
    const n = q.n;
    if (!sel || (save.dust || 0) < cost * n) return;
    save.dust -= cost * n;
    const k = pickKey(sel, tier);
    save.pickRough = save.pickRough || {};
    save.pickRough[k] = (save.pickRough[k] || 0) + n;
    persist();
    audio.levelUp();
    haptic();
    toast(`${GEMS[sel].jp}の${R.name}${n > 1 ? ` ×${n}` : ''}`, '「研磨」タブで磨けます', 'EXCHANGE');
    ov.remove();
    done();
  };
  screens().appendChild(ov);
}

// ================================================================== 図鑑
// 図鑑（tab が 'trophy' なら実績の画面。タブは出さない）
export function showZukan(tab = save.tabs.zukan, ch = save.tabs.zukanCh) {
  if (tab !== 'trophy') save.tabs.zukan = tab;
  if (tab === 'enemies') save.tabs.zukanCh = ch;
  persist();
  const node = el(`
    <div class="screen" data-nav="archive">
      ${tab === 'trophy' ? topbar('RECORDS', '実績', null, 'records#ach') : `${topbar('LIBRARY', '図鑑', null, 'records#library')}
      <div class="tabs">
        <button class="tab ${tab === 'gems' ? 'on' : ''}" data-t="gems">ウェポン</button>
        <button class="tab ${tab === 'charms' ? 'on' : ''}" data-t="charms">チャーム</button>
        <button class="tab ${tab === 'enemies' ? 'on' : ''}" data-t="enemies">敵</button>
        <button class="tab ${tab === 'arts' ? 'on' : ''}" data-t="arts">秘宝</button>
        <button class="tab ${tab === 'stages' ? 'on' : ''}" data-t="stages">ステージ</button>
      </div>`}
      <div class="zlist ${tab === 'arts' || tab === 'stages' ? 'ztight' : ''}" id="zl"></div>
    </div>`);
  show(node);
  $('#back', node).onclick = () => { audio.tap(); showHub('archive'); };
  // 今のタブを押しても作り直さない
  node.querySelectorAll('.tab').forEach((b) => (b.onclick = () => { audio.tap(); if (b.dataset.t !== tab) showZukan(b.dataset.t); }));
  const zl = $('#zl', node);
  if (tab === 'gems') {
    for (const id of WEAPON_IDS) {
      const w = WEAPONS[id];
      const g = GEMS[w.gem];
      const seen = save.seen.weapons[id] || save.unlocked[id];
      const evoSeen = save.seen.evos[id];
      const card = el(`<div class="zitem gemcard ${seen ? 'tap' : 'unk'}" style="--ec:${elemColor(w.gem)}">
        <div class="gem-ped"><img src="${gemIcon(w.gem, 96)}"></div>
        <div><div class="zname">${g.jp}<span class="en">${g.en}</span></div>${wordTag(w.gem)}
          <div class="ztext"><b>${seen ? w.name : '???'}</b> — ${seen ? phrase(w.desc) : '未発見'}</div>
          <div class="ztext">${seen ? phrase(g.lore) : ''}</div>
          <div class="zevo">EVOLUTION：${evoSeen ? w.evo.name : '???'}<span class="nw">（Lv${WEAPON_MAX} ＋ ${GEMS[w.evo.with].jp}）</span></div>
        </div></div>`);
      // 見たことのある武器は、押すとくわしいページを開く
      if (seen) card.onclick = () => { audio.tap(); openSpec('weapon', id); };
      zl.appendChild(card);
    }
  } else if (tab === 'charms') {
    for (const id of PASSIVE_IDS) {
      const p = PASSIVES[id];
      const g = GEMS[p.gem];
      const seen = save.seen.passives[id];
      const evoFor = WEAPON_IDS.filter((w) => WEAPONS[w].evo.with === id).map((w) => (save.seen.weapons[w] || save.unlocked[w] ? WEAPONS[w].name : '???'));
      const card = el(`<div class="zitem gemcard ${seen ? 'tap' : 'unk'}" style="--ec:${elemColor(p.gem)}">
        <div class="gem-ped"><img src="${gemIcon(p.gem, 96)}"></div>
        <div><div class="zname">${g.jp}<span class="en">${g.en}</span></div>${wordTag(p.gem)}
          <div class="ztext">${seen ? `${phrase(p.t)}（最大Lv${p.max}）` : '未発見'}</div>
          <div class="ztext">${seen ? phrase(g.lore || '') : ''}</div>
          ${evoFor.length ? `<div class="zevo">進化素材：${evoFor.map((n) => `<span class="nw">${n}</span>`).join(' ／ ')}</div>` : ''}
        </div></div>`);
      if (seen) card.onclick = () => { audio.tap(); openSpec('charm', id); };
      zl.appendChild(card);
    }
  } else if (tab === 'enemies') {
    // 章ごとのタブ
    const sub = el(`<div class="tabs">${CHAPTERS.map((c) => `<button class="tab ${c.no === ch ? 'on' : ''}" data-c="${c.no}">${c.name}</button>`).join('')}</div>`);
    sub.querySelectorAll('.tab').forEach((b) => (b.onclick = () => { audio.tap(); if (+b.dataset.c !== ch) showZukan('enemies', +b.dataset.c); }));
    zl.appendChild(sub);
    // 新グラと旧グラ（描き直す前の絵）の切り替え。save.tabs.monOld に覚える
    const mode = el(`<div class="tabs sub mon-mode">${[[0, '新グラ'], [1, '旧グラ']].map(([k, n]) => `<button class="tab ${!!k === !!save.tabs.monOld ? 'on' : ''}" data-m="${k}">${n}</button>`).join('')}</div>`);
    zl.appendChild(mode);
    const grid = el('<div class="mon-grid"></div>');
    mode.querySelectorAll('.tab').forEach((b) => (b.onclick = () => {
      const old = b.dataset.m === '1';
      if (old === !!save.tabs.monOld) return;
      audio.tap();
      save.tabs.monOld = old;
      persist();
      mode.querySelectorAll('.tab').forEach((x) => x.classList.toggle('on', x === b));
      grid.querySelectorAll('.mon').forEach((m) => { const e = ENEMIES[m.dataset.id]; setEnemyImg(m.querySelector('.mon-art img'), e.sprite || m.dataset.id, e.r, e.tint, old); });
      fillEnemyIcons(grid);
    }));
    zl.appendChild(grid);
    for (const id of Object.keys(ENEMIES)) {
      const e = ENEMIES[id];
      if (e.prop || e.segment || e.dummy || enemyChapter(id) !== ch) continue;
      const seen = save.seen.enemies[id];
      const card = el(`<button class="mon ${seen ? '' : 'unk'} ${e.boss ? 'boss' : ''}" data-id="${id}" style="--mc:${e.tint || e.color || '#7a64a8'}">
        ${e.boss ? '<i class="mon-rib">BOSS</i>' : ''}
        <div class="mon-art">${enemyImg(e.sprite || id, e.r, e.tint, save.tabs.monOld)}</div>
        <div class="mon-name">${seen ? e.name : '???'}</div>
        <div class="mon-kill">${seen ? `撃破 ${fmt(save.kills[id] || 0)}` : '未遭遇'}</div>
      </button>`);
      if (seen) card.onclick = () => { audio.tap(); monsterDetail(id); };
      grid.appendChild(card);
    }
    fillEnemyIcons(grid);
  } else if (tab === 'arts') {
    for (const a of ARTIFACTS) {
      const ok = artifactUnlocked(a.id);
      const ach = ACHIEVEMENTS.find((x) => x.id === a.ach);
      const row = el(`<div class="lrow zrow tap ${ok ? '' : 'unk'}">
        <span class="zr-art"><img src="${artifactIcon(a.id, 72)}" alt="" style="${ok ? '' : 'filter:grayscale(1) brightness(.4)'}"></span>
        <div class="lr-mid"><div class="lr-line"><b class="lr-name">${ok ? a.name : '???'}</b><small class="lr-lv">${a.no}</small>${artNew(a.id) ? NEW : ''}</div>
          <div class="lr-line"><span class="lr-sub">${ok ? a.desc : `解放：${ach ? ach.t : '???'}`}</span></div></div>
        <span class="zr-go">›</span></div>`);
      row.onclick = () => {
        audio.tap();
        const nb = $('.mn-badge', row);
        if (nb) { nb.remove(); artSeen(a.id); }
        openSheet(`<div class="sht-head"><img class="sht-ico" src="${artifactIcon(a.id, 96)}" alt="" style="${ok ? '' : 'filter:grayscale(1) brightness(.4)'}"><div><div class="sht-name">${ok ? a.name : '???'}</div><div class="sht-sub">${a.no} ・ ${a.en}</div></div></div>
          <div class="sht-body">${ok ? `<div class="sht-note sht-text">${a.desc}</div>` : `<div class="sht-kv"><span>解放</span><b>${ach ? ach.t : '???'}</b></div>`}</div>
          <div class="sht-acts"><button class="btn" data-close>閉じる</button></div>`);
      };
      zl.appendChild(row);
    }
  } else if (tab === 'stages') {
    const scenes = [];
    for (const st of STAGES) {
      const rec = stageRec(st.id);
      const open = stageUnlocked(st);
      const bosses = st.events.filter((e) => e.type === 'boss').map((e) => (save.seen.enemies[e.enemy] ? ENEMIES[e.enemy].name : '???'));
      const item = el(`<div class="zitem zstage ${open ? 'tap' : 'unk'}">
        <div><div class="zname">STAGE ${st.no}　${open ? st.name : '???'}</div>
          <div class="zevo">${rec.cleared ? `クリア ・ HEAT ${rec.heat || 0}${bestText(rec) ? ` ・ ${bestText(rec)}` : ''}` : bestText(rec) ? bestText(rec) : open ? '未挑戦' : '未解放'}</div>
        </div></div>`);
      if (open) item.onclick = () => {
        audio.tap();
        openSheet(`<div class="sht-head"><div><div class="sht-name">${st.name}</div><div class="sht-sub">STAGE ${st.no} ・ ${st.en}</div></div></div>
          <div class="sht-body">${st.desc ? `<div class="sht-note sht-text">${st.desc}</div>` : ''}
            <div class="sht-kv"><span>ギミック</span><b>${st.hazardText}</b></div>
            <div class="sht-kv"><span>ボス</span><b>${bosses.join(' → ')}</b></div>
            <div class="sht-kv"><span>記録</span><b>${rec.cleared ? `クリア ・ HEAT ${rec.heat || 0}${bestText(rec) ? ` ・ ${bestText(rec)}` : ''}` : bestText(rec) ? bestText(rec) : '未挑戦'}</b></div></div>
          <div class="sht-acts"><button class="btn" data-close>閉じる</button></div>`);
      };
      if (open) scenes.push([item, st]);
      zl.appendChild(item);
    }
    paintScenes(scenes);
  } else {
    // 実績はメダル（data.js の m で ブロンズ・カッパー・シルバー・ゴールド）。上に達成率の輪とメダルごとの数（押すとそのメダルだけに絞る）、
    // その下に取得の状態の絞り込みと並び替え（save.tabs.ach に覚える）
    const ALL = achList(), done = ALL.filter((a) => save.achievements[a.id]).length;
    const cnt = MEDALS.map(() => [0, 0]);
    for (const a of ALL) { cnt[a.m][1]++; if (save.achievements[a.id]) cnt[a.m][0]++; }
    const f = save.tabs.ach || (save.tabs.ach = { st: 'all', m: -1, sort: 'def' });
    if (f.sort !== 'medal') f.sort = 'def';
    const head = el(`<div class="panel ach-head">
      <div class="ach-ring" style="--p:${((done / ALL.length) * 100).toFixed(1)}"><b>${done}</b><small>/ ${ALL.length}</small></div>
      <div class="ach-tiers">${MEDALS.map(([k, n], i) => `<button data-m="${i}"><span class="medal sm m-${k}"></span><b>${n}</b><i>${cnt[i][0]}/${cnt[i][1]}</i></button>`).join('')}</div>
    </div>`);
    // 絞り込みと並び替え：1 列のチップ。スクロールしても上に残る
    const tools = el(`<div class="lchips">${[['all', 'すべて'], ['todo', '未取得'], ['done', '取得済み']].map(([k, n]) => `<button class="chip" data-st="${k}">${n}</button>`).join('')}<i class="lc-sep"></i>${[['def', '標準'], ['medal', 'メダル順']].map(([k, n]) => `<button class="chip" data-sort="${k}">${n}</button>`).join('')}</div>`);
    const items = el('<div class="ach-list"></div>');
    zl.append(head, tools, items);
    // 見出し（標準の並びのときだけ）：ACH_GROUPS の最初の実績から次の見出しの手前まで
    const groupOf = {};
    { let g = ''; for (const a of ACHIEVEMENTS) { const h = ACH_GROUPS.find((x) => x[1] === a.id); if (h) g = h[0]; groupOf[a.id] = g; } }
    const gCount = {};
    for (const a of ALL) { const c = gCount[groupOf[a.id]] || (gCount[groupOf[a.id]] = [0, 0]); c[1]++; if (save.achievements[a.id]) c[0]++; }
    // もらえる物：まだ取っていない実績の秘宝は、図鑑と同じく名前を出さない
    const gainText = (a, ok) => (ok ? achGain(a) : [...achGain(a, false), ...(artifactByAch(a.id) ? ['秘宝 解放'] : [])]).join(' ／ ');
    const row = (a) => {
      const ok = save.achievements[a.id], k = MEDALS[a.m][0];
      return `<button class="arow t-${k} ${ok ? 'done' : 'todo'}" data-id="${a.id}"><span class="medal m-${k} ${ok ? '' : 'off'}"></span>
        <span class="ar-mid"><b class="ar-name">${a.name}</b><span class="ar-t">${a.t}</span></span>${a.coins ? `<span class="ar-rw">${coinIco}${fmt(a.coins)}</span>` : ''}</button>`;
    };
    const detail = (a) => {
      const ok = save.achievements[a.id], k = MEDALS[a.m][0], gain = gainText(a, ok);
      openSheet(`<div class="sht-head"><span class="sht-ico medal m-${k} ${ok ? '' : 'off'}"></span><div><div class="sht-name">${a.name}</div><div class="sht-sub">${MEDALS[a.m][1]} ・ ${groupOf[a.id]}</div></div></div>
        <div class="sht-body"><div class="sht-kv"><span>条件</span><b>${a.t}</b></div>
          ${gain ? `<div class="sht-kv"><span>報酬</span><b>${gain}</b></div>` : ''}
          <div class="sht-kv"><span>状態</span><b class="${ok ? 'up' : ''}">${ok ? '取得済み' : '未取得'}</b></div></div>
        <div class="sht-acts"><button class="btn" data-close>閉じる</button></div>`);
    };
    const draw = () => {
      head.querySelectorAll('[data-m]').forEach((b) => { b.classList.toggle('on', +b.dataset.m === f.m); b.classList.toggle('dim', f.m >= 0 && +b.dataset.m !== f.m); });
      tools.querySelectorAll('[data-st]').forEach((b) => b.classList.toggle('on', b.dataset.st === f.st));
      tools.querySelectorAll('[data-sort]').forEach((b) => b.classList.toggle('on', b.dataset.sort === f.sort));
      let list = ALL.filter((a) => (f.m < 0 || a.m === f.m) && (f.st === 'all' || !!save.achievements[a.id] === (f.st === 'done')));
      if (f.sort === 'medal') list = list.map((a, i) => [a, i]).sort((x, y) => y[0].m - x[0].m || x[1] - y[1]).map((x) => x[0]);
      if (!list.length) { items.innerHTML = '<div class="ach-none">該当する実績はありません</div>'; return; }
      if (f.sort !== 'def') { items.innerHTML = `<div class="lrows">${list.map(row).join('')}</div>`; fitLine(items, '.ar-name', 10.5); fitLine(items, '.ar-t', 9.5); return; }
      let html = '', g = null;
      for (const a of list) {
        if (groupOf[a.id] !== g) {
          if (g !== null) html += '</div>';
          g = groupOf[a.id];
          html += `<div class="lhead">${g}<small>${gCount[g][0]} / ${gCount[g][1]}</small></div><div class="lrows">`;
        }
        html += row(a);
      }
      items.innerHTML = html + '</div>';
      fitLine(items, '.ar-name', 10.5);
      fitLine(items, '.ar-t', 9.5);
    };
    items.addEventListener('click', (e) => {
      const b = e.target.closest('.arow');
      if (!b) return;
      audio.tap();
      detail(ACHIEVEMENTS.find((a) => a.id === b.dataset.id));
    });
    const pick = (k, v) => { audio.tap(); f[k] = v; persist(); draw(); };
    head.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => pick('m', f.m === +b.dataset.m ? -1 : +b.dataset.m)));
    tools.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => pick('st', b.dataset.st)));
    tools.querySelectorAll('[data-sort]').forEach((b) => (b.onclick = () => pick('sort', b.dataset.sort)));
    draw();
  }
}

// 宝石の属性の色（図鑑の縁取り）
function elemColor(gem) {
  const k = elemOf(gem);
  return k ? ELEMENTS[k].color : '#c8c0e8';
}
// 図鑑の敵の詳細
function monsterDetail(id) {
  const e = ENEMIES[id];
  const ov = el(`<div class="screen dim at-over">
    <div class="panel mon-detail ${e.boss ? 'boss' : ''}" style="--mc:${e.tint || e.color || '#7a64a8'}">
      <div class="mon-art big">${enemyImg(e.sprite || id, e.r, e.tint, save.tabs.monOld)}</div>
      <div class="zname">${e.name}${e.kana ? `<span class="en">${e.kana}</span>` : ''}${e.boss ? '<span class="rarbadge r-SSR">BOSS</span>' : ''}</div>
      <div class="ztext">${phrase(e.desc)}</div>
      <div class="ztext muted">撃破数 <b style="color:#fff">${fmt(save.kills[id] || 0)}</b></div>
      <button class="btn" id="ok">閉じる</button>
    </div></div>`);
  $('#screens').appendChild(ov);
  if (ov.querySelector('[data-enemy]')) fillEnemyIcons($('#screens'));
  $('#ok', ov).onclick = () => { audio.tap(); ov.remove(); };
  cornerBtn(ov, $('#ok', ov));
  ov.onclick = (ev) => { if (ev.target === ov) ov.remove(); };
}
// 実績でもらえる物の文（コインはゴールドだけ）。art を false にすると秘宝を入れない
export function achGain(a, art = true) {
  const r = art && artifactByAch(a.id);
  return [a.coins && `+${fmt(a.coins)} コイン`, a.unlock && `${GEMS[a.unlock].jp} 解放`, r && `秘宝「${r.name}」解放`].filter(Boolean);
}
// 実績の画面に並べるもの：まだ現れていない百獣（beast_宝石の id）・アクセサリー・★6（need）の実績は、数にも入れない（取ってあるものは出す）
export const achList = () => {
  const pack = beastIds(save), need = { gear: gearOpen(), six: gearOpen() && (sixReady() || !!save.gear.six), whelp: eggReady(save), call: Object.keys(CALLS).some((id) => canCall(save, id)) };
  return ACHIEVEMENTS.filter((a) => save.achievements[a.id] || (a.id.startsWith('beast_') ? pack.includes(a.id.slice(6)) : !a.need || need[a.need]));
};
// 実績のメダル（data.js の ACHIEVEMENTS の m の順）
const MEDALS = [['bronze', 'ブロンズ'], ['copper', 'カッパー'], ['silver', 'シルバー'], ['gold', 'ゴールド']];

// ================================================================== 設定
export function lastBackupText() {
  if (!save.lastBackup) return '最終：なし';
  const d = Math.floor((Date.now() - save.lastBackup) / 86400000);
  return '最終：' + (d <= 0 ? '今日' : `${d}日前`);
}

// バックアップのファイルを書き出す（iPhone は共有メニュー、ほかはダウンロード）。書き出せたら true
export async function exportBackup() {
  const done = () => {
    save.lastBackup = Date.now();
    persist();
    audio.coin();
    return true;
  };
  const prev = save.lastBackup;
  save.lastBackup = Date.now(); // 書き出すデータにも記録しておく
  const text = exportSave();
  save.lastBackup = prev;
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  // 名前の末尾に書き出した日時（ファイル名に / と : は使えないので -）。例：jewel-survivor_2026-11-10_14-30-05.json
  const name = `jewel-survivor_${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}.json`;
  // iPhone：共有メニューから「"ファイル"に保存」
  for (const type of ['application/json', 'text/plain']) {
    const f = new File([text], name, { type });
    if (navigator.canShare && navigator.canShare({ files: [f] })) {
      try {
        await navigator.share({ files: [f] });
        return done();
      } catch (e) { /* キャンセル */ }
      return false;
    }
  }
  // 共有できない環境：ダウンロード
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return done();
}
function setupBackup(node) {
  const out = $('#bkout', node), inp = $('#bkin', node), file = $('#bkfile', node);
  out.onclick = async () => {
    audio.tap();
    if (await exportBackup()) $('#bklast', node).textContent = lastBackupText();
  };
  inp.onclick = () => { audio.tap(); file.value = ''; file.click(); };
  file.onchange = async () => {
    const f = file.files && file.files[0];
    if (!f) return;
    let data;
    try {
      data = parseBackup(await f.text());
    } catch (e) {
      alert('読み込めませんでした。\n' + (e.user ? e.message : 'ファイルが壊れているか、形式が違います。'));
      return;
    }
    const clears = Object.values(data.stages || {}).filter((x) => x && x.cleared).length;
    const chars = Object.values(data.unlocked || {}).filter(Boolean).length;
    const when = data.lastBackup ? new Date(data.lastBackup).toLocaleString('ja-JP') : '不明';
    const msg = `このバックアップで現在のデータを上書きします。\n\n書き出し日時：${when}\nコイン：${fmt(data.coins)}\nクリア済みステージ：${clears}\n解放ジュエル：${chars}${data.pastLife ? '\n前世：あり（転生中）' : ''}\n\nよろしいですか？`;
    if (!confirm(msg)) return;
    // ログインボーナスの記録もバックアップのものを使う（累計の日数を引き継ぐ）。バックアップが今日より前のものなら、
    // タイトルに戻ったときに今日の分をもう一度受け取る（読み込む前に受け取った分は、上書きで消えているため）
    importSave(data);
    // 古い版のバックアップでも、起動時と同じ移行処理を通す（工房の支払い記録などが欠けたまま保存されないように）
    const refunds = app.migrateSave ? app.migrateSave() : [];
    persist();
    audio.applyVolume();
    audio.levelUp();
    showTitle();
    notice('LOADED', 'バックアップを読み込みました');
    if (refunds.length) setTimeout(() => refunds.forEach((x) => toast(...x)), 900);
  };
}

// 動作の記録（diag.js）：途中で終了したときと、音を立て直した・画質を自動で下げたとき（notes）の様子
function diagRow(c) {
  const d = new Date(c.ts);
  const pad = (n) => String(n).padStart(2, '0');
  const when = `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const r = c.run;
  const where = r ? `${STAGE_BY_ID[r.stage] ? stageTag(STAGE_BY_ID[r.stage]) : r.stage} ${fmtTime(r.time)}・敵 ${r.enemies}` : (c.screen || '-');
  const GL = { context: '宝石の描画を作れない', lost: '宝石の描画が失われた', 'lost-at-start': '宝石の描画が失われた', shader: '宝石の描画の失敗' };
  const what = c.kind === 'gl' ? `<i class="dg-kind">${GL[c.what] || '宝石の描画'}</i>` : c.kind === 'audio' ? '<i class="dg-kind">音の立て直し</i>' : c.kind === 'weapon' ? `<i class="dg-kind">${WEAPONS[c.id] ? GEMS[WEAPONS[c.id].gem].jp : c.id}が止まった</i>` : c.kind === 'quality' ? '<i class="dg-kind">画質を下げた</i>' : '';
  return `<div class="dg-row"><b>${when}</b><span>${what}${where}</span><small>起動から ${Math.round(c.up / 60)} 分</small></div>`;
}

function setupDiag(node) {
  const list = $('#dglist', node);
  const reset = $('#dgclear', node);
  let armed = 0;
  const draw = () => {
    const cs = diagCrashes(), ns = diagNotes();
    // 区切りの間でだけ折り返す
    const na = ns.filter((n) => n.kind === 'audio').length, nq = ns.filter((n) => n.kind === 'quality').length, nw = ns.length - na - nq;
    $('#dghead', node).innerHTML = `<span>途中で終了 ${cs.length} 回</span>${na ? `・<wbr><span>音の立て直し ${na} 回</span>` : ''}${nq ? `・<wbr><span>画質の低下 ${nq} 回</span>` : ''}${nw ? `・<wbr><span>ほか ${nw} 件</span>` : ''}<wbr><span>（起動 ${diagLaunches()} 回）</span>`;
    const all = [...cs, ...ns].sort((x, y) => y.ts - x.ts);
    list.innerHTML = all.length ? all.map(diagRow).join('') : '<div class="dg-none">記録はありません</div>';
    reset.disabled = !all.length;
    reset.textContent = 'リセット';
    reset.classList.remove('warn');
  };
  draw();
  $('#dgcopy', node).onclick = async () => {
    audio.tap();
    const text = JSON.stringify({ now: diagNow(), launches: diagLaunches(), crashes: diagCrashes(), notes: diagNotes() });
    if (await copyText(text)) notice('COPIED', '記録をコピーしました');
  };
  // 間違えて消さないように 2 回押す（3 秒たつと戻る）
  reset.onclick = () => {
    audio.tap();
    if (!armed) {
      reset.textContent = 'もう一度で消去';
      reset.classList.add('warn');
      armed = setTimeout(() => { armed = 0; draw(); }, 3000);
      return;
    }
    clearTimeout(armed);
    armed = 0;
    clearDiag();
    draw();
    notice('RESET', '記録を消しました');
  };
}

// 設定。focus にバックアップ（sec-backup）や動作の記録（sec-diag）の id を渡すと、そこまで送って開く
export function showSettings(back, asOverlay, focus) {
  const node = el(`
    <div class="screen ${asOverlay ? 'dim' : ''}" ${asOverlay ? '' : 'data-nav="more"'}>
      ${topbar('SETTINGS', '設定', null, 'save')}
      <div class="panel">
        <div class="setting"><span>BGM</span><input type="range" min="0" max="1" step="0.05" value="${save.settings.bgm}" id="bgm"></div>
        <div class="setting"><span>効果音</span><input type="range" min="0" max="1" step="0.05" value="${save.settings.sfx}" id="sfx"></div>
        <div class="setting"><span>ダメージ表示</span><button class="switch ${save.settings.dmgNum ? 'on' : ''}" data-k="dmgNum"></button></div>
        <div class="setting"><span>視認性アップモード</span><button class="switch ${save.settings.clear ? 'on' : ''}" data-k="clear"></button></div>
        <div class="setting"><span>画面の揺れ</span><button class="switch ${save.settings.shake ? 'on' : ''}" data-k="shake"></button></div>
        <div class="setting"><span>振動（iOS 18以降）</span><button class="switch ${save.settings.haptic ? 'on' : ''}" data-k="haptic"></button></div>
        <div class="setting"><span>チュートリアル</span><button class="btn small" id="tipagain">再表示を有効化</button></div>
        <div class="setting"><span>軽量化</span><div class="tabs sub qseg" id="qseg">${[['off', 'オフ'], ['lite', '低負荷'], ['ultra', '超低負荷']].map(([k, n]) => `<button class="tab" data-q="${k}">${n}</button>`).join('')}</div></div>
        ${asOverlay ? '' : '<div class="setting"><span>セーブデータ削除</span><button class="btn small" id="reset">RESET</button></div>'}
      </div>
      ${asOverlay ? '' : `<div class="panel backup" id="sec-backup">
        <div class="bk-head"><span>バックアップ</span><small id="bklast">${lastBackupText()}</small></div>
        <div class="bk-btns">
          <button class="btn small" id="bkout">書き出す</button>
          <button class="btn small" id="bkin">読み込む</button>
          <input type="file" id="bkfile" accept=".json,application/json,text/plain" hidden>
        </div>
        <div class="bk-note">共有メニューの「"ファイル"に保存」で保管できます。</div>
      </div>
      <div class="panel backup" id="sec-diag">
        <div class="bk-head"><span>動作の記録</span><small id="dghead"></small></div>
        <div class="dg-list" id="dglist"></div>
        <div class="bk-btns">
          <button class="btn small" id="dgcopy">コピー</button>
          <button class="btn small" id="dgclear">リセット</button>
        </div>
      </div>`}
    </div>`);
  if (asOverlay) screens().appendChild(node); else show(node);
  if (focus && $('#' + focus, node)) node.scrollTop = $('#' + focus, node).offsetTop - 70;
  $('#back', node).onclick = () => { audio.tap(); persist(); if (asOverlay) node.remove(); if (back) back(); };
  $('#bgm', node).oninput = (e) => { save.settings.bgm = +e.target.value; audio.applyVolume(); };
  $('#sfx', node).oninput = (e) => { save.settings.sfx = +e.target.value; audio.applyVolume(); audio.coin(); };
  // 指を離したときにも保存する（戻るを押す前にアプリが終了しても、音量が戻らないように）
  for (const id of ['#bgm', '#sfx']) $(id, node).onchange = () => persist();
  // 軽量化：オフ・低負荷（lite）・超低負荷（lite と ultra）
  const qseg = $('#qseg', node);
  const qNow = () => (save.settings.ultra && save.settings.lite ? 'ultra' : save.settings.lite ? 'lite' : 'off');
  const qMark = () => qseg.querySelectorAll('[data-q]').forEach((b) => b.classList.toggle('on', b.dataset.q === qNow()));
  qMark();
  qseg.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => {
    save.settings.lite = b.dataset.q !== 'off';
    save.settings.ultra = b.dataset.q === 'ultra';
    document.documentElement.classList.toggle('lite', save.settings.lite);
    document.documentElement.classList.toggle('ultra', save.settings.ultra);
    audio.tap();
    persist();
    qMark();
  }));
  node.querySelectorAll('.switch').forEach((sw) => (sw.onclick = () => {
    const k = sw.dataset.k;
    save.settings[k] = !save.settings[k];
    sw.classList.toggle('on', save.settings[k]);
    audio.tap();
    if (k === 'haptic') haptic();
    persist();
  }));
  $('#tipagain', node).onclick = (e) => { audio.tap(); tipsAgain(); e.currentTarget.disabled = true; notice('TUTORIAL', 'チュートリアルの再表示を有効にしました'); };
  if (!asOverlay) { setupBackup(node); setupDiag(node); }
  const reset = $('#reset', node);
  if (reset) {
    let n = 0;
    reset.onclick = () => {
      n++;
      if (n === 1) { reset.textContent = '確認'; return; }
      if (n === 2) { reset.textContent = '再タップで削除'; return; }
      resetSave();
      audio.gameOver();
      showTitle();
    };
  }
}

// ================================================================== HUD
const H = {};
let lastSlots = '', lastCoins = -1, lastKills = -1, lastCombo = 0, lastLv = -1;
export function hudShow(on) {
  $('#hud').classList.toggle('hidden', !on);
  for (const o of document.querySelectorAll('#ntguide, .skippop')) o.remove();
  if (on) {
    Object.assign(H, {
      xp: $('#xpfill'), lv: $('#lvtext'), timer: $('#timer'), rushlap: $('#rushlap'), kills: $('#kills'), coins: $('#coins'),
      coinstat: $('#coinstat'), slots: $('#slots'), fever: $('#feverfill'), combo: $('#combo'), comboB: $('#combo b'),
      boss: $('#bossbar'), bossFill: $('#bossbar .bfill'), bossBreak: $('#bossbar .bbfill'), bossName: $('#bossbar .bname'), hud: $('#hud'),
    });
    lastSlots = ''; lastCoins = -1; lastKills = -1; lastCombo = 0; lastLv = -1;
    H.boss.classList.add('hidden');
    H.hud.classList.remove('fever', 'cine', 'duel', 'curse', 'brew');
    H.timer.classList.remove('skip', 'hurry');
    H.combo.classList.add('hidden');
  }
}
// トレーニング：左側の数値パネル（0.25 秒ごとに更新。並びは装備が変わったときだけ作り直す）
let trainAt = 0;
let trainGame = null;
const TP_TOP = 6;
const TP_ICON = {
  copy: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5H5v16h14V5h-3"/><path d="M8 3h8v5H8z"/><path d="M8.5 12.5h7M8.5 16.5h5"/></svg>',
  ok: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11"/></svg>',
  hold: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M7 5h3.4v14H7zM13.6 5H17v14h-3.4z"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="f" d="M7.5 4.5v15l12-7.5z"/></svg>',
};
const trPct = (d, tot) => (tot > 0 ? Math.round((d / tot) * 100) + '%' : '-');
const trSum = (n) => n.by.reduce((a, b) => a + b.dps, 0);
// パネルとコピーで同じ値を使う（鍵は data-f）
function trainVals(n) {
  const sec = (v) => (v == null ? '-' : v.toFixed(1) + ' 秒');
  return {
    dpsNow: fmt(Math.round(n.dpsNow)), dps: fmt(Math.round(n.dps)), crit: Math.round(n.crit * 100) + '%',
    kpm: fmt(Math.round(n.kills / (n.elapsed / 60))), kill: sec(n.lastKill), brk: sec(n.lastBreak),
    heal: n.heal.toFixed(1), coins: fmt(Math.round(n.coins)), items: n.items.toFixed(1),
  };
}
// DPS の下（ウェポンごとの行のあと）に並べる行
const trainRows = (crowd) => [['会心率', 'crit'], ...(crowd ? [['撃破/分', 'kpm']] : [['撃破まで', 'kill'], ['ブレイクまで', 'brk']]), ['回復/秒', 'heal'], ['コイン/分', 'coins'], ['アイテム/分', 'items']];
// コピーする表：ウェポンは全部（DPS の高い順）。列はタブ区切り（表計算に貼っても列が分かれる）
export function trainText(g) {
  const t = g.train, crowd = t.target === 'crowd', n = g.trainNumbers(), v = trainVals(n), tot = trSum(n);
  const aim = crowd ? `群れ 40 体・HP ${t.crowdInf ? '∞' : fmt(Math.round((t.crowdHp || 1500) * g.trainHpMul))}` : `木人（STAGE ${t.stage || 1} 基準）・HP ${t.inf ? '∞' : fmt(Math.round(g.trainDummyHp()))}`;
  return [
    `トレーニング${t.chaos ? '（CHAOS）' : ''}　${aim}　計測 ${n.elapsed.toFixed(1)} 秒`,
    `DPS（直近 ${n.win} 秒）\t${v.dpsNow}`, `平均 DPS\t${v.dps}`,
    ...[...n.by].sort((a, b) => b.dps - a.dps).map((w) => `${GEMS[WEAPONS[w.id].gem].jp}\t${fmt(Math.round(w.dps))}\t${trPct(w.dps, tot)}`),
    ...trainRows(crowd).map(([label, f]) => `${label}\t${v[f]}`),
  ].join('\n');
}
function trainPanel(g) {
  const now = performance.now();
  if (now - trainAt < 250) return;
  trainAt = now;
  trainGame = g;
  let pn = $('#trainpanel');
  if (!pn) {
    pn = el(`<div id="trainpanel" class="train-panel"><button class="tp-speed" id="tpspeed"></button><div class="tp-body"></div>
      <div class="tp-acts"><button id="tpcopy" aria-label="表をコピー">${TP_ICON.copy}</button><button id="tphold"></button></div></div>`);
    $('#hud').appendChild(pn);
    // 押したらすぐ描き直す（止めたときの数字も、止めた瞬間の値にそろえる）
    const press = (id, fn) => {
      $(id, pn).onclick = () => {
        const gg = trainGame;
        if (!gg || gg.state !== 'play') return;
        audio.tap();
        fn(gg);
        trainAt = 0;
        trainPanel(gg);
      };
    };
    press('#tpspeed', (gg) => { gg.trainSpeed = gg.trainSpeed >= 4 ? 1 : gg.trainSpeed * 2; });
    press('#tphold', (gg) => { gg.trainHold = !gg.trainHold; });
    let okT = 0;
    press('#tpcopy', async (gg) => {
      if (!(await copyText(trainText(gg)))) return;
      const b = $('#tpcopy', pn);
      b.innerHTML = TP_ICON.ok;
      clearTimeout(okT);
      okT = setTimeout(() => { b.innerHTML = TP_ICON.copy; }, 1200);
    });
  }
  $('#tpspeed', pn).textContent = `SPEED ×${g.trainSpeed}`;
  const hb = $('#tphold', pn), hk = g.trainHold ? 'play' : 'hold';
  if (hb.dataset.k !== hk) {
    hb.dataset.k = hk;
    hb.innerHTML = TP_ICON[hk];
    hb.classList.toggle('on', g.trainHold);
    hb.setAttribute('aria-label', g.trainHold ? '動きを再開' : '動きと数字を止める');
  }
  const n = g.trainNumbers();
  const crowd = g.train.target === 'crowd';
  // ウェポンが多い（CHAOS）ときは、DPS の上位 TP_TOP 個と「ほか」の合計だけを出す
  const many = n.by.length > TP_TOP;
  const list = many ? [...n.by].sort((a, b) => b.dps - a.dps).slice(0, TP_TOP) : n.by;
  const key = (many ? 'm' + n.by.length : n.by.map((w) => w.id).join()) + (crowd ? 'c' : 'd');
  const body = $('.tp-body', pn);
  if (body.dataset.key !== key) {
    body.dataset.key = key;
    const row = (label, f) => `<div class="tp-row"><span>${label}</span><b data-f="${f}"></b></div>`;
    body.innerHTML = `<div class="tp-big"><span>DPS</span><b data-f="dpsNow"></b></div>
      ${row('平均', 'dps')}
      ${list.map((w, i) => `<div class="tp-w"><img data-g="${i}" src="${gemIcon(WEAPONS[w.id].gem, 40)}"><b data-f="w${i}"></b><i data-f="p${i}"></i></div>`).join('')}
      ${many ? `<div class="tp-w tp-rest"><span>ほか ${n.by.length - TP_TOP}</span><b data-f="wr"></b><i data-f="pr"></i></div>` : ''}
      ${trainRows(crowd).map(([label, f]) => row(label, f)).join('')}`;
  }
  const tot = trSum(n), v = trainVals(n);
  list.forEach((w, i) => { v['w' + i] = fmt(Math.round(w.dps)); v['p' + i] = trPct(w.dps, tot); });
  if (many) {
    const rest = tot - list.reduce((a, w) => a + w.dps, 0);
    v.wr = fmt(Math.round(rest));
    v.pr = trPct(rest, tot);
    body.querySelectorAll('img[data-g]').forEach((im) => { const src = gemIcon(WEAPONS[list[+im.dataset.g].id].gem, 40); if (im.getAttribute('src') !== src) im.setAttribute('src', src); });
  }
  body.querySelectorAll('[data-f]').forEach((x) => { const t = v[x.dataset.f]; if (t !== undefined && x.textContent !== t) x.textContent = t; });
  // DPS は桁が増えたら字を小さくして、見出しにくっつかないようにする
  const dl = v.dpsNow.length, big = $('.tp-big b', body), fs = dl >= 11 ? '13px' : dl >= 9 ? '15px' : '';
  if (big.style.fontSize !== fs) big.style.fontSize = fs;
}

// 賢者の石のランで使えないウェポンの枠に描く錠前
const SEAL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="sh" d="M7.5 11.5V8a4.5 4.5 0 0 1 9 0v3.5"/><path class="bd" d="M4.5 11h15v7L16.5 21h-12Z"/><path class="kh" d="M12 13.3l1.9 2.3L12 18.7l-1.9-3.1Z"/></svg>';
const LIFE_HEART = '<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 20.5C5.2 15.2 1.2 11.6 1.2 7A5.3 5.3 0 0 1 12 4.6 5.3 5.3 0 0 1 22.8 7c0 4.6-4 8.2-10.8 13.5Z"/></svg>';
export function hud(g) {
  if (g.train) trainPanel(g);
  H.xp.style.transform = `scaleX(${Math.min(1, g.xp / g.xpNext)})`;
  const lvKey = g.level + (g.autoOn ? 'a' : '');
  if (lvKey !== lastLv) { H.lv.innerHTML = `LV ${g.level}${g.autoOn ? '<span class="autotag">AUTO</span>' : ''}`; lastLv = lvKey; }
  if (g.stage.count && !g.rush) countHud(g);
  else { const t = fmtTime(g.time - g.t0); if (H.timer.textContent !== t) H.timer.textContent = t; }
  if (g.rush) {
    // 周と、いま出ているボス（次のボスが出るまでは倒したボス）が 1 周の何体目か
    const n = g.rushOrder.length, c = g.rushCur ?? g.rushKills;
    // BOSS モードは LV を出さないので、オートコレクトの印はここに付ける
    const lt = `${Math.floor(c / n) + 1} 周目${n > 1 ? ` ・ ${(c % n) + 1} / ${n}` : ''}${g.autoOn ? '<span class="autotag">AUTO</span>' : ''}`;
    if (H.rushlap.innerHTML !== lt) H.rushlap.innerHTML = lt;
  } else if (g.bossOnly && !g.stage.count && H.rushlap.textContent) H.rushlap.textContent = '';
  if (g.kills !== lastKills) { H.kills.textContent = fmt(g.kills); lastKills = g.kills; }
  if (g.coins !== lastCoins) {
    H.coins.textContent = fmt(g.coins);
    if (lastCoins >= 0) { H.coinstat.classList.remove('bump'); void H.coinstat.offsetWidth; H.coinstat.classList.add('bump'); }
    lastCoins = g.coins;
  }
  const lives = g.train ? 0 : g.revives;
  const key = g.weapons.map((w) => w.id + w.level + (w.evolved ? 'e' : '') + (w.lbN || 0)).join() + '|' + g.passives.map((p) => p.id + p.level + (p.lbN || 0)).join() + '|' + lives + '|' + g.arts.join();
  if (key !== lastSlots) {
    lastSlots = key;
    const empty = (n, max, seal) => (seal ? `<div class="slotico sealed">${SEAL}</div>` : '<div class="slotico empty"></div>').repeat(Math.max(0, max - n));
    // CHAOS は絵が小さいので、リミットブレイクしたものは回数だけ（+n）を出す
    const lv = (x, base) => ((g.chaos || (g.train && g.train.chaos)) && x.lbN ? `<b class="lbn">+${x.lbN}</b>` : `<b>${base}${x.lbN ? `<i>+${x.lbN}</i>` : ''}</b>`);
    H.slots.innerHTML = (g.stgMode ? '' : g.weapons.map((w) => `<div class="slotico ${evoMark(g, w)}"><img src="${gemIcon(WEAPONS[w.id].gem, 48)}">${lv(w, w.evolved ? '★' : w.level)}</div>`).join('') + empty(g.weapons.length, MAX_WEAPONS, g.stone) +
      '<i style="grid-column:1/-1;height:0"></i>' +
      g.passives.map((p) => `<div class="slotico"><img src="${gemIcon(PASSIVES[p.id].gem, 48)}">${lv(p, p.level)}</div>`).join('') + empty(g.passives.length, MAX_CHARMS)) +
      // 残りの復活の回数（チャームの下にハートで並べる）
      // STG 風モードでは、使った分も枠だけ残す
      (lives > 0 || g.stgMode ? `<div class="lives">${LIFE_HEART.repeat(lives)}${g.stgMode ? `<span class="off">${LIFE_HEART.repeat(Math.max(0, INTENDED_REVIVES - lives))}</span>` : ''}</div>` : '') +
      (g.arts.length ? '<i style="grid-column:1/-1;height:0"></i>' + g.arts.map((id) => `<div class="slotico art"><img src="${artifactIcon(id, 48)}"></div>`).join('') : '');
  }
  const f = g.feverT > 0 ? g.feverT / (g.feverDur || 10) : g.feverGauge / g.feverNeed;
  H.fever.style.transform = `scaleX(${Math.min(1, f)})`;
  if (g.combo >= 5) {
    H.combo.classList.remove('hidden');
    if (g.combo !== lastCombo) {
      H.comboB.textContent = g.combo;
      H.combo.classList.remove('pop'); void H.combo.offsetWidth; H.combo.classList.add('pop');
      H.combo.classList.toggle('hot', g.combo >= 100);
    }
  } else H.combo.classList.add('hidden');
  lastCombo = g.combo;
  if (g.boss && g.boss.alive) {
    H.bossFill.style.transform = `scaleX(${Math.max(0, g.boss.ai === 'ouroboros' ? formHp(g.boss) : g.boss.bar ? Math.min(1, ((g.boss.hp / g.boss.maxHp - g.boss.bar[0]) / (g.boss.bar[1] - g.boss.bar[0])) * (g.boss.barK ?? 1)) : g.boss.hp / g.boss.maxHp)})`;
    if (H.cuts !== g.boss.cuts) cutBar(H.cuts = g.boss.cuts);
    // ブレイクゲージ：ブレイク中は残り時間、それ以外はたまり具合。近くで戦っていると明るくなる
    const b = g.boss;
    H.bossBreak.style.transform = `scaleX(${b.breakT > 0 ? b.breakT / BREAK_TIME : Math.min(1, b.breakG || 0)})`;
    H.boss.classList.toggle('broken', b.breakT > 0);
    H.boss.classList.toggle('near', !(b.breakT > 0) && !(b.breakLock > 0) && (b.breakNear || 0) >= 1.5);
  }
}
// 段に分けて戦うボス（e.cuts：段の境目。バーの長さを 1 とした割合）：段が変わる所に切れ目を入れる
function cutBar(L) {
  const at = (x, d) => `calc(${(x * 100).toFixed(2)}% ${d} 1.5px)`;
  H.boss.querySelector('.btrack').style.setProperty('--cuts', L ? `linear-gradient(90deg, ${[...L].sort((a, b) => a - b).map((x) => `transparent 0 ${at(x, '-')}, #0a0506 0 ${at(x, '+')}`).join(', ')}, transparent 0)` : 'none');
}
export function bossBar(e) {
  if (!e) { H.boss.classList.add('hidden'); return; }
  H.boss.classList.remove('hidden');
  H.bossName.textContent = e.title || ENEMIES[e.type].name;
  H.bossBreak.parentElement.classList.toggle('hidden', !!e.noBreak);
}
// 一対一（duel.js）：場面の間（cine）は計器をしまい、戦いの間（fight）は要らない数字を出さない
export function duelHud(k) {
  H.hud.classList.toggle('cine', k === 'cine');
  H.hud.classList.add('duel');
  if (k !== 'cine') return;
  $('#banners').innerHTML = '';
  $('#movehint').classList.add('hidden');
}
// 残り時間を数えるステージの時計。箱を開けて時間が飛んでいる間（skip）は大きく金色に、最後の 10 秒（hurry）は赤く小数まで
function countHud(g) {
  const left = Math.max(0, g.stageTime - g.time), cls = H.timer.classList;
  const t = left <= 10 ? left.toFixed(1) : fmtTime(Math.ceil(left));
  if (H.timer.textContent !== t) H.timer.textContent = t;
  cls.toggle('skip', g.hazards.s.skip > 0);
  cls.toggle('hurry', left <= 10);
  if (!g.stage.curse && !g.stage.brew && !g.stage.rata) return;
  // 呪い：開けた分の竜の強さ。酒樽：竜との戦いに並ぶ数
  const n = g.stage.brew ? (g.duel ? 0 : g.hazards.s.opens) : g.stage.rata ? (g.duel ? 0 : g.hazards.s.tattle) : g.hazards.s.curse, c = !n ? '' : g.stage.rata ? `大鷲の加勢 ×${friendsFor(n)}` : g.stage.brew ? `大蛇の酒 ×${vatsFor(g.hazards.s.opens)}` : `竜 +${Math.round(CURSE.hp * 100 * n)}%`;
  H.hud.classList.toggle('curse', !!n);
  H.hud.classList.toggle('brew', !!n && !!(g.stage.brew || g.stage.rata));
  if (H.rushlap.textContent !== c) H.rushlap.textContent = c;
}
// quiet：知らせの字を出さない（ボスと戦っている間）
export function feverUI(on, quiet = false) {
  H.hud.classList.toggle('fever', on);
  if (on && !quiet) banner('FEVER', 'fever');
}
export function coinPop() { /* HUD の bump で表現 */ }

// ------------------------------------------------------------------ バナー / トースト
// ランの中の知らせ。sec：出しておく秒数（省くとふつう）。レベルアップなどの画面より後ろに出る。メニューの操作の結果は notice で出す
export function banner(text, kind = '', sub = '', sec = 0) {
  const box = $('#banners');
  while (box.children.length >= 2) box.firstChild.remove();
  const b = el(`<div class="banner ${kind}"></div>`);
  b.textContent = text;
  // 長い文字（第2章の英題など）は折り返して、少し小さくする
  if (text.length > 18) b.classList.add('long');
  if (sub) { const s = document.createElement('small'); s.textContent = sub; b.appendChild(s); }
  box.appendChild(b);
  // 読んでいる間は動きを掛けず、消える 0.4 秒前に消える動きを始める（動いている間は iPhone で文字がにじむことがあるため）
  const life = sec ? sec * 1000 : kind === 'warning' ? 2500 : 2300;
  setTimeout(() => b.classList.add('out'), life - 400);
  setTimeout(() => b.remove(), life);
}
// メニューの操作の結果（消した・読み込んだ・統合した など）。どの画面・シートよりも手前の真ん中に、1 枚だけ出す
export function notice(label, text, ms = 2000) {
  const n = el('<div class="notice"><span class="label"></span><b></b></div>');
  $('.label', n).textContent = label;
  $('b', n).textContent = text;
  $('#notice').replaceChildren(n);
  setTimeout(() => n.classList.add('out'), ms);
  setTimeout(() => n.remove(), ms + 300);
}
export function toast(title, sub, label = 'ACHIEVEMENT UNLOCKED') {
  const box = $('#toasts');
  const t = el('<div class="toast"><span class="label"></span><span class="tt"></span><small></small></div>');
  $('.label', t).textContent = label;
  $('.tt', t).textContent = title;
  $('small', t).textContent = sub;
  box.appendChild(t);
  while (box.children.length > 3) box.firstElementChild.remove(); // 同時に出すのは 3 件まで
  audio.milestone();
  setTimeout(() => t.remove(), 3300);
}

// ================================================================== レベルアップ
// カードの目印：図鑑未登録 / 進化との関係
const T_NEW = '<span class="ctag2 t-new">図鑑未登録</span>';
// 装備の枠の印：進化済み（evo）・進化できる（evok。相方のチャームを持っている、相方のないウェポンは最大レベル）
const evoMark = (g, w) => (w.evolved ? 'evo' : g.evoReady(w) && (WEAPONS[w.id].evo.with || w.level >= WEAPON_MAX) ? 'evok' : '');
function evoTagsForCharm(g, id, owned) {
  const ws = g.weapons.filter((w) => !w.evolved && WEAPONS[w.id].evo.with === id).map((w) => WEAPONS[w.id].name);
  if (!ws.length) return '';
  return ws.map((n) => `<span class="ctag2 ${owned ? 't-pair' : 't-evo'}">${owned ? '所持済・' : ''}進化素材：${n}</span>`).join('');
}
function evoTagForWeapon(g, def) {
  if (!def.evo.with) return `<span class="ctag2 t-plain">進化：Lv${WEAPON_MAX}</span>`;
  const has = g.hasPassive(def.evo.with);
  const cj = GEMS[def.evo.with].jp;
  return has
    ? `<span class="ctag2 t-evo">進化チャーム所持：${cj}</span>`
    : `<span class="ctag2 t-plain">進化：Lv${WEAPON_MAX} ＋ ${cj}</span>`;
}

function choiceInfo(g, c) {
  if (c.type === 'wnew' || c.type === 'wup' || c.type === 'evo' || c.type === 'lb') {
    const def = WEAPONS[c.id];
    const gem = GEMS[def.gem];
    // 名前は宝石名を大きく、技の名前を小さく（sub）
    const word = `ジュエルパワー「${gem.word}」`;
    const base = { icon: gemIcon(def.gem, 96), name: gem.jp, kind: 'w' };
    if (c.type === 'wnew') {
      const tags = (save.seen.weapons[c.id] ? '' : T_NEW) + evoTagForWeapon(g, def);
      return { ...base, sub: def.name, lv: 'NEW', desc: def.desc, word, rar: g.choiceRar(c), tags };
    }
    if (c.type === 'lb') {
      const w = g.getWeapon(c.id);
      return { ...base, sub: w.evolved ? def.evo.name : def.name, lv: `LIMIT BREAK ${(w.lbN || 0) + 1}`, desc: LIMIT_BREAK[c.stat].t, word, rar: g.choiceRar(c), tags: '' };
    }
    if (c.type === 'evo') {
      return { ...base, sub: def.evo.name, lv: 'EVOLUTION', desc: def.evo.desc, word: def.evo.with ? `${gem.jp} ＋ ${GEMS[def.evo.with].jp}` : word, rar: g.choiceRar(c), tags: save.seen.evos[c.id] || c.id === PHILOS.id ? '' : T_NEW };
    }
    const w = g.getWeapon(c.id);
    const next = Math.min(WEAPON_MAX, w.level + (c.double ? 2 : 1));
    // 表示するダメージ値はバランス倍率込みの実数に
    const real = (t) => t.replace(/ダメージ \+(\d+)/g, (_, n) => `ダメージ +${Math.round(n * (def.dmgMul || 1))}`);
    let desc = real(def.levels[w.level - 1].t);
    if (c.double && def.levels[w.level]) desc += ' ／ ' + real(def.levels[w.level].t);
    return { ...base, sub: w.evolved ? def.evo.name : def.name, lv: `LV ${w.level} → ${next}${next >= WEAPON_MAX ? ' MAX' : ''}`, desc, word, rar: g.choiceRar(c), tags: evoTagForWeapon(g, def) };
  }
  if (c.type === 'pnew' || c.type === 'pup' || c.type === 'plb') {
    const P = PASSIVES[c.id];
    const gem = GEMS[P.gem];
    const word = `ジュエルパワー「${gem.word}」`;
    if (c.type === 'plb') {
      const p = g.getPassive(c.id);
      return { icon: gemIcon(P.gem, 96), name: P.name, kind: 'p', lv: `LIMIT BREAK ${(p.lbN || 0) + 1}`, desc: charmLbText(c.id), word, rar: g.choiceRar(c), tags: '' };
    }
    if (c.type === 'pnew') {
      const evoTags = evoTagsForCharm(g, c.id, false);
      return { icon: gemIcon(P.gem, 96), name: P.name, kind: 'p', lv: 'NEW', desc: P.t, word, rar: g.choiceRar(c), tags: (save.seen.passives[c.id] ? '' : T_NEW) + evoTags };
    }
    const p = g.getPassive(c.id);
    const next = Math.min(P.max, p.level + (c.double ? 2 : 1));
    return { icon: gemIcon(P.gem, 96), name: P.name, kind: 'p', lv: `LV ${p.level} → ${next}`, desc: P.t + (c.double ? ' ×2' : ''), word, rar: g.choiceRar(c), tags: evoTagsForCharm(g, c.id, true) };
  }
  if (c.type === 'coins') return { icon: coinIcon(96), name: 'コイン', lv: '', desc: `${c.value} コイン獲得`, word: '', rar: 'N' };
  return { icon: gemIcon('garnet', 96), name: '全回復', lv: '', desc: 'HPを全回復', word: '', rar: 'N' };
}

// ------------------------------------------------------------------ 秘宝の選択
// ids から 1 つ選ぶ（「選ばない」も選べる）。cb(id | null)
function pickArtifact(ids, cb, isStart) {
  const ov = el(`<div class="screen dim art-screen">
    <div class="rays"></div>
    <div class="big-title prism-text">ARTIFACT</div>
    <div class="sub-title">${isStart ? '持ち込む秘宝を選択' : '秘宝を1つ選択'}</div>
    ${isStart ? '<button class="btn" id="anone">選ばない</button>' : ''}
    <div class="cards" id="acards"></div>
    ${isStart ? '' : '<button class="btn" id="anone">選ばない</button>'}
  </div>`);
  if (isStart) ov.classList.add('scroll');
  const box = $('#acards', ov);
  ids.forEach((id, i) => {
    const a = ARTIFACT_BY_ID[id];
    const card = el(`<button class="card r-SSR art-card">
      <img src="${artifactIcon(a.id, 96)}">
      <div class="cbody"><div class="clv">${a.no} ・ ${a.en}</div><div class="cname">${a.name}${isStart && artNew(id) ? NEW : ''}</div><div class="cdesc">${a.desc}</div></div>
    </button>`);
    card.style.animationDelay = i * 0.08 + 's';
    card.onclick = () => { audio.select(); haptic(); artSeen(id); ov.remove(); cb(id); };
    box.appendChild(card);
  });
  $('#anone', ov).onclick = () => { audio.tap(); ov.remove(); cb(null); };
  screens().appendChild(ov);
  guard(box, 450);
}
// 中ボス撃破時の秘宝の宝箱：未所持から 3 つ
export function artifactChoice(g, done) {
  const pool = g.artifactChoices();
  const ids = [];
  while (ids.length < 3 && pool.length) ids.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  audio.bigWin();
  pickArtifact(ids, (id) => { if (id) g.addArtifact(id); done(); }, false);
}

// オートコレクトで選んだことを自機の上に小さく出す
const RAR_TEXT = { UR: '#ffffff', SSR: '#ffd24a', SR: '#c78bff', R: '#7fd0ff', N: '#e8e6f2' };
function autoPicked(g, c) {
  const p = g.player;
  if (c.type === 'heal25') return;
  const info = choiceInfo(g, c);
  if (g.stage.count && !g.rush) {
    // お通しの竜は続けて上がるので、自機の下に 1 行ずつずらして出す（上には箱の中身が出る）
    const q = g.pickLine || (g.pickLine = { t: -9, i: 0 });
    q.i = g.clock - q.t < 0.9 ? (q.i + 1) % 4 : 0;
    q.t = g.clock;
    g.fx.text(p.x, p.y + 44 + q.i * 14, `${info.name} ${info.lv}`, { size: 12, color: RAR_TEXT[info.rar], rainbow: info.rar === 'UR', life: 0.95, vy: 6 });
    return;
  }
  // CHAOS は続けて選ぶので、何回目かで高さをずらす
  const k = (g.curModal && g.curModal.pick) || 1;
  g.fx.text(p.x, p.y - 40 - (k - 1) * 15, `${info.name} ${info.lv}`, { size: 13, color: RAR_TEXT[info.rar], rainbow: info.rar === 'UR', life: 1.2, vy: -40 });
}

// 選んだ強化を反映する。反映の途中で何か起きても画面は閉じられるようにして、動作の記録に残す
// （レベルアップの画面が、カードが消えたまま閉じなくなったという報告があった）
function safeApply(g, c) {
  try { return g.applyChoice(c); } catch (e) {
    console.error(e);
    try { diagNote({ kind: 'choice', why: String((e && e.message) || e).slice(0, 160), c: JSON.stringify(c).slice(0, 120) }); } catch (_) { /* 記録できなくても進める */ }
    return null;
  }
}
export function levelUp(g, done) {
  if (g.autoOn) {
    const c = g.autoChoice(g.rollChoices());
    autoPicked(g, c);
    audio.select();
    const evolved = safeApply(g, c);
    if (evolved) evolveQuiet(g, evolved);
    done(true);
    return;
  }
  haptic();
  const node = el(`
    <div class="screen dim lvl-screen">
      <div class="rays-clip"><div class="rays"></div></div>
      ${helpBtn('levelup', 'corner')}
      <div class="big-title">LEVEL UP</div>
      <div class="sub-title"><b>LV ${g.level - g.pendingLevels}</b><span>${g.chaos && g.curModal && g.curModal.pick ? `強化を選択（${g.curModal.pick} / ${CHAOS}）` : '強化を1つ選択'}</span></div>
      <div class="lvl-order"><span>希少度</span>${RARITY_ORDER}</div>
      <div class="cards" id="cards"></div>
      <div class="lvl-actions"><button class="btn small" id="reroll"></button><button class="btn small" id="skip"></button><button class="btn small" id="banish"></button>${g.stats.autoPick > 0 ? '<button class="btn small auto-btn" id="auto">AUTO</button>' : ''}</div>
      <div class="banish-hint">除外する候補をタップ（このランでは二度と出なくなります）</div>
    </div>`);
  screens().appendChild(node);
  const cardsEl = $('#cards', node);
  const rr = $('#reroll', node), sk = $('#skip', node), bn = $('#banish', node);
  let locked = false;
  let banishMode = false;
  let cur = [];
  // 今のカード（オートコレクトで押すため）
  let cardEls = [];
  // バニッシュ：その武器・チャームをこのランの候補から外し、カードを消す
  const banish = (c) => {
    if (c.type === 'evo' || g.banishes <= 0) return;
    g.banishes--;
    g.banished.add(c.id);
    audio.whoosh();
    haptic();
    banishMode = false;
    let next = cur.filter((x) => x !== c);
    if (!next.some((x) => x.type !== 'heal25')) next = g.rollChoices();
    render(next);
  };
  const render = (choices) => {
    cur = choices;
    cardEls = [];
    cardsEl.innerHTML = '';
    node.classList.toggle('banishing', banishMode);
    node.classList.toggle('many', choices.length >= 5); // 選択肢が多いときは詰めて表示
    choices.forEach((c, i) => {
      if (c.type === 'heal25') {
        const p = g.player;
        const v = Math.min(Math.round(p.maxHp * 0.25), Math.ceil(p.maxHp - p.hp));
        const card = el(`<button class="card slim"><span class="heal-ico">＋</span><span class="cname">HP 25% 回復</span><span class="hv">${v > 0 ? `+${v} HP` : 'HP 満タン'}</span></button>`);
        card.style.animationDelay = i * 0.07 + 's';
        card.onclick = () => {
          if (locked || banishMode) return;
          locked = true;
          audio.heal();
          haptic();
          cardsEl.querySelectorAll('.card').forEach((x) => x.classList.add(x === card ? 'chosen' : 'notchosen'));
          safeApply(g, c);
          setTimeout(() => { node.remove(); done(); }, 420);
        };
        cardEls.push(card);
        cardsEl.appendChild(card);
        return;
      }
      const info = choiceInfo(g, c);
      const card = el(`<button class="card r-${info.rar}">
        <img src="${info.icon}">
        <div class="cbody"><div class="clv">${info.kind ? `<span class="ckind ${info.kind}">${info.kind === 'w' ? 'ウェポン' : 'チャーム'}</span>` : ''}${info.lv}${elemTag((WEAPONS[c.id] || PASSIVES[c.id] || {}).gem)}</div><div class="cname ${info.name.length > 10 ? 'stack' : ''}">${info.name}${info.sub ? `<small class="csub">${info.sub}</small>` : ''}</div>
          ${info.tags ? `<div class="ctags">${info.tags}</div>` : ''}
          <div class="cdesc">${info.desc}</div><div class="cword">${info.word}</div></div>
        <span class="ctag rarbadge r-${info.rar}">${info.rar}</span>
        ${c.double ? '<span class="cdouble">LUCKY ×2</span>' : ''}
      </button>`);
      card.style.animationDelay = i * 0.07 + 's';
      setTimeout(() => audio.cardFlip(i), i * 70);
      card.onclick = () => {
        if (locked) return;
        if (banishMode) { banish(c); return; }
        locked = true;
        audio.select();
        haptic();
        cardsEl.querySelectorAll('.card').forEach((x) => x.classList.add(x === card ? 'chosen' : 'notchosen'));
        const evolved = safeApply(g, c);
        setTimeout(() => {
          node.remove();
          if (evolved) evolveScene(evolved, done);
          else done();
        }, 420);
      };
      cardEls.push(card);
      cardsEl.appendChild(card);
    });
    if (choices.some((c) => c.type === 'evo')) setTimeout(() => audio.bigWin(), 200);
    rr.textContent = `REROLL ×${g.rerolls}`;
    rr.disabled = g.rerolls <= 0 || banishMode;
    sk.textContent = `SKIP ×${g.skips}`;
    sk.disabled = g.skips <= 0 || banishMode;
    bn.textContent = banishMode ? 'CANCEL' : `BANISH ×${g.banishes}`;
    bn.disabled = !banishMode && g.banishes <= 0;
    guard(cardsEl, 480);
  };
  sk.onclick = () => {
    if (locked || g.skips <= 0) return;
    locked = true;
    g.skips--;
    audio.whoosh();
    node.remove();
    done();
  };
  bn.onclick = () => {
    if (locked) return;
    if (!banishMode && g.banishes <= 0) return;
    banishMode = !banishMode;
    audio.tap();
    node.classList.toggle('banishing', banishMode);
    render(cur);
  };
  rr.onclick = () => {
    if (locked || g.rerolls <= 0 || banishMode) return;
    g.rerolls--;
    audio.whoosh();
    render(g.rollChoices());
  };
  // AUTO：オートコレクトを ON にして、今のカードからも選ぶ（OFF にはポーズ画面で）
  const au = $('#auto', node);
  if (au) au.onclick = () => {
    if (locked || banishMode) return;
    g.autoPick = true;
    const c = g.autoChoice(cur);
    cardEls[cur.indexOf(c)].onclick();
  };
  render(g.rollChoices());
  cardTip(g, node, cur);
}

// ================================================================== 進化
// オートコレクト：進化の画面は出さず、自機の上に名前だけ出す（宝箱は中身の一覧に進化も載るので文字は出さない）
function evolveQuiet(g, w, text = true) {
  const def = WEAPONS[w.id];
  if (w.id !== PHILOS.id) save.seen.evos[w.id] = true;
  audio.evolve();
  if (text) g.fx.text(g.player.x, g.player.y - 58, `EVOLUTION ${def.evo.name}`, { size: 14, color: '#fff', rainbow: true, life: 1.6, vy: -40 });
}
export function evolveScene(w, done) {
  const def = WEAPONS[w.id];
  if (w.id !== PHILOS.id) save.seen.evos[w.id] = true;
  audio.evolve();
  haptic();
  const node = el(`
    <div class="screen dark evo-screen">
      <div class="rays"></div>
      <img class="evo-gem" src="${gemIcon(def.gem, 200)}" style="filter:drop-shadow(0 0 30px #fff) drop-shadow(0 0 60px ${gemColor(def.gem)})">
      <div class="big-title prism-text">EVOLUTION</div>
      <div class="evo-from">${def.name}${def.evo.with ? ` ＋ ${GEMS[def.evo.with].jp}「${GEMS[def.evo.with].word}」` : ''}</div>
      <div class="evo-name">${def.evo.name}</div>
      <div class="evo-desc">${def.evo.desc}</div>
      <div class="tap-hint" id="tap">TAP TO CONTINUE</div>
      <div class="flash"></div>
    </div>`);
  screens().appendChild(node);
  setTimeout(() => audio.bigWin(), 700);
  guard(node, 1300);
  setTimeout(() => { const t = $('#tap', node); if (t) t.style.opacity = 1; }, 1300);
  node.onclick = () => { audio.tap(); node.remove(); done(); };
}

// ================================================================== 宝箱
function itemIcon(c) {
  if (c.type === 'coins') return coinIcon(72);
  if (c.type === 'wup' || c.type === 'evo' || c.type === 'lb') return gemIcon(WEAPONS[c.id].gem, 72);
  return gemIcon(PASSIVES[c.id].gem, 72);
}
function itemLabel(g, c) {
  if (c.type === 'evo') return 'EVOLVE';
  if (c.type === 'lb') return `LIMIT +${g.getWeapon(c.id).lbN}`;
  if (c.type === 'plb') return `LIMIT +${g.getPassive(c.id).lbN}`;
  if (c.type === 'wup') return `LV ${g.getWeapon(c.id).level}`;
  if (c.type === 'pup') return `LV ${g.getPassive(c.id).level}`;
  return 'COIN';
}

// 宝箱の中身が多いとき（BOSS モードの後半）は、同じ石の強化を 1 枠にまとめる（右上に回数。表示は最後の状態）
function chestTiles(items, merge = items.length > 5) {
  if (!merge) return items.map((c) => ({ c, k: 1 }));
  const tiles = [], by = new Map();
  for (const c of items) {
    const key = c.type === 'evo' ? 'evo:' + c.id : c.type === 'coins' ? 'coins' : (c.type === 'wup' || c.type === 'lb' ? 'w:' : 'p:') + c.id;
    let t = by.get(key);
    if (!t) { t = { c, k: 0 }; by.set(key, t); tiles.push(t); }
    t.k++;
    if (c.type === 'lb' || c.type === 'plb') t.c = c;
  }
  return tiles;
}

// 金の宝箱（お通しの竜）の中身を、自機の上に小さく出す。up は自機からの高さ
export function lootLines(g, items, up = 116) {
  const p = g.player;
  const tiles = chestTiles(items, true);
  // 進化を先に。多いとき（CHAOS）は 5 行までにして、残りは数だけ出す
  tiles.sort((a, b) => (b.c.type === 'evo') - (a.c.type === 'evo'));
  const more = tiles.length > 6 ? tiles.splice(5).reduce((a, t) => a + t.k, 0) : 0;
  const lines = tiles.map(({ c }) => {
    const def = c.type === 'wup' || c.type === 'evo' || c.type === 'lb' ? WEAPONS[c.id] : PASSIVES[c.id];
    const name = GEMS[def.gem].jp;
    return { str: `${name} ${itemLabel(g, c)}`, color: c.type === 'evo' ? '#fff' : c.type === 'lb' || c.type === 'plb' ? RAR_TEXT.R : RAR_TEXT.N, rainbow: c.type === 'evo' };
  });
  if (more) lines.push({ str: `ほか ${more} 件の強化`, color: RAR_TEXT.N });
  lines.forEach((l, i) => g.fx.text(p.x, p.y - up - (lines.length - 1 - i) * 15, l.str, { size: 12, color: l.color, rainbow: l.rainbow, life: 1.7, vy: -30, pri: true }));
  for (const e of items.filter((c) => c.type === 'evo')) evolveQuiet(g, g.getWeapon(e.id), false);
}
// 残り時間が飛ぶとき：時計の横に、飛んだ秒数を出す
export function skipPop(n) {
  for (const o of document.querySelectorAll('.skippop')) o.remove();
  const b = el(`<div class="skippop">−${n}</div>`);
  $('#hudtop').appendChild(b);
  setTimeout(() => b.remove(), 1500);
}
// オートコレクト：宝箱の画面を出さずにその場で開け、中身（同じ石はまとめる）とコインを自機の上に小さく出す
function autoChest(g, big, done, plus) {
  const c0 = g.coins;
  const res = g.rollChest(big, plus);
  const p = g.player;
  const tiles = chestTiles(res.items.filter((c) => c.type !== 'coins'), true);
  // 進化を先に。多いとき（CHAOS）は 5 行までにして、残りは数だけ出す
  tiles.sort((a, b) => (b.c.type === 'evo') - (a.c.type === 'evo'));
  const more = tiles.length > 6 ? tiles.splice(5).reduce((a, t) => a + t.k, 0) : 0;
  const lines = tiles.map(({ c }) => {
    const def = c.type === 'wup' || c.type === 'evo' || c.type === 'lb' ? WEAPONS[c.id] : PASSIVES[c.id];
    const name = GEMS[def.gem].jp;
    return { str: `${name} ${itemLabel(g, c)}`, color: c.type === 'evo' ? '#fff' : c.type === 'lb' || c.type === 'plb' ? RAR_TEXT.R : RAR_TEXT.N, rainbow: c.type === 'evo' };
  });
  if (more) lines.push({ str: `ほか ${more} 件の強化`, color: RAR_TEXT.N });
  lines.push({ str: `+${fmt(g.coins - c0)} COIN`, color: '#ffd24a' });
  lines.forEach((l, i) => g.fx.text(p.x, p.y - 40 - (lines.length - 1 - i) * 15, l.str, { size: 12, color: l.color, rainbow: l.rainbow, life: 1.4, vy: -40 }));
  audio.coin();
  for (const e of res.items.filter((c) => c.type === 'evo')) evolveQuiet(g, g.getWeapon(e.id), false);
  done(true);
}

export function chest(g, big, done, plus = 0) {
  if (g.autoOn) { autoChest(g, big, done, plus); return; }
  haptic();
  const node = el(`
    <div class="screen dim chest-screen">
      <div class="rays-clip"><div class="chest-beam" id="beam"></div></div>
      <div class="chest-msg"><div class="big-title prism-text" style="font-size:min(10vw,44px)">${big ? 'BOSS TREASURE' : 'TREASURE'}</div><div class="chest-n" id="cn"></div></div>
      <div class="chest-stage">
        <div class="chest" id="chest"><img class="body" src="${chestIcon('body')}" alt=""><img class="lid" src="${chestIcon('lid')}" alt=""></div>
      </div>
      <div class="slots" id="cslots"></div>
      <div class="chest-coins" id="ccoins"></div>
      <button class="btn big primary hidden" id="ok">OK</button>
    </div>`);
  // 枠が多くなりそうなら、開ける前から小さめの見た目にしておく（開けたあとに実際の数で決め直す）
  node.classList.toggle('many', plus >= 3 || !!g.chaos);
  screens().appendChild(node);
  const chestEl = $('#chest', node);
  // BOSS モードは開ける回数が多いので演出を短くする（fast）。開けている途中で画面を押すと、残りを飛ばして結果を出す
  const fast = !!g.rush;
  let skip = false;
  const w = (ms) => (skip ? Promise.resolve() : wait(fast ? ms * 0.35 : ms));
  node.addEventListener('pointerdown', (ev) => { if (ev.target.id !== 'ok') skip = true; });
  const allIcons = [...WEAPON_IDS.map((id) => gemIcon(WEAPONS[id].gem, 72)), ...PASSIVE_IDS.map((id) => gemIcon(PASSIVES[id].gem, 72))];
  (async () => {
    await w(250);
    chestEl.classList.add('shake');
    if (!skip) audio.drumroll(fast ? 0.35 : 1.0);
    await w(1000);
    chestEl.classList.remove('shake');
    chestEl.classList.add('open');
    audio.chestOpen();
    haptic();
    const res = g.rollChest(big, plus);
    const hasEvo = res.items.some((c) => c.type === 'evo');
    // BOSS モードは倒すたびに枠が増えるので、枠の数を出す
    if (g.rush || g.chaos) $('#cn', node).textContent = `${res.n} 枠`;
    const tiles = chestTiles(res.items);
    node.classList.toggle('many', tiles.length > 5 || res.items.length > 5);
    const beam = $('#beam', node);
    beam.classList.add('on');
    if (hasEvo || res.n >= 5) beam.classList.add('prism');
    const slotsEl = $('#cslots', node);
    const slots = tiles.map((t) => {
      const s = el(`<div class="slot spin"><img src="${pick(allIcons)}"><div class="sl">???</div>${t.k > 1 ? `<i class="sk">${t.c.type === 'coins' ? '×' : '+'}${t.k}</i>` : ''}</div>`);
      slotsEl.appendChild(s);
      return s;
    });
    let tick = 0;
    const iv = setInterval(() => {
      slots.forEach((s) => { if (s.classList.contains('spin')) $('img', s).src = pick(allIcons); });
      audio.slotTick(tick++);
    }, 70);
    await w(500);
    // 枠が多いときは、全部で 2.4 秒ほどで止まるように速める
    const step = Math.min(330, Math.round(2400 / slots.length));
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i], c = tiles[i].c;
      s.classList.remove('spin');
      s.classList.add('stop');
      if (c.type === 'evo') s.classList.add('evo');
      $('img', s).src = itemIcon(c);
      $('.sl', s).textContent = itemLabel(g, c);
      if (!skip) { audio.cardFlip(i % 8); haptic(); }
      await w(c.type === 'evo' ? 600 : step);
    }
    clearInterval(iv);
    const cc = $('#ccoins', node);
    cc.innerHTML = `${coinIco}<span></span>`;
    await countUp($('span', cc), res.coins, skip ? 1 : fast ? 250 : 700, (v) => '+' + fmt(v));
    audio.bigWin();
    const ok = $('#ok', node);
    ok.classList.remove('hidden');
    guard(ok, fast ? 250 : 400);
    ok.onclick = async () => {
      audio.tap();
      node.remove();
      const evos = res.items.filter((c) => c.type === 'evo');
      for (const e of evos) await new Promise((r) => evolveScene(g.getWeapon(e.id), r));
      done();
    };
  })();
}

// BOSS モードを最高記録の続きから始めるときと、飛び級したとき（m.lap：飛ばした周）：まとめて開けた BOSS TREASURE の結果を 1 画面で見せる
export function rushWarp(g, m, done) {
  haptic();
  const sum = [m.evo ? `進化 ${m.evo}` : '', m.up ? `レベルアップ ${m.up}` : '', m.lb ? `リミットブレイク ${m.lb}` : ''].filter(Boolean).map((t) => `<span class="nw">${t}</span>`).join('　');
  const per = g.rushOrder.length;
  let i = 0;
  const node = el(`
    <div class="screen dim chest-screen warp-screen">
      <div class="chest-msg"><div class="big-title prism-text" style="font-size:min(10vw,44px)">${m.lap ? 'LAP SKIP' : 'BOSS TREASURE'}</div><div class="warp-n">${m.lap ? `+${m.lap} 周` : `×${m.n}`}</div></div>
      <div class="panel warp-panel">
        <div class="pause-build">
          ${g.weapons.map((w) => `<div class="slotico ${evoMark(g, w)}" style="--i:${i++}"><img src="${gemIcon(WEAPONS[w.id].gem, 64)}"><b>${w.evolved ? '★' : w.level}${w.lbN ? `<i>+${w.lbN}</i>` : ''}</b></div>`).join('')}
        </div>
        <div class="pause-build">
          ${g.passives.map((p) => `<div class="slotico" style="--i:${i++}"><img src="${gemIcon(PASSIVES[p.id].gem, 64)}"><b>${p.level}${p.lbN ? `<i>+${p.lbN}</i>` : ''}</b></div>`).join('')}
        </div>
        ${m.lap ? `<div class="hint">BOSS TREASURE ×${m.n}</div>` : ''}
        ${sum ? `<div class="hint">${sum}</div>` : ''}
      </div>
      <div class="sub-title">${m.lap ? `${Math.floor(m.from / per) + 1} 周目${m.from % per ? ` ${(m.from % per) + 1} 体目` : ''}から` : `${m.from + 1} 体目から`}</div>
      <button class="btn big primary" id="ok">OK</button>
    </div>`);
  screens().appendChild(node);
  audio.chestOpen();
  setTimeout(() => audio.bigWin(), 350);
  const ok = $('#ok', node);
  guard(ok, 600);
  ok.onclick = () => {
    audio.tap();
    node.remove();
    done();
  };
}

// BOSS モード：次のボスが出るまでの 3・2・1（画面の中央）
export function rushCount(n) {
  let c = $('#rushcount');
  if (!c) {
    c = el('<div id="rushcount" class="rush-count"></div>');
    $('#hud').appendChild(c);
  }
  c.textContent = n;
  c.classList.remove('go');
  void c.offsetWidth;
  c.classList.add('go');
  audio.countdown();
}

// ================================================================== ポーズ
// 揃えた属性の数と倍率
function elemSummary(g) {
  const ks = Object.keys(ELEMENTS).filter((k) => (g.elemCnt || {})[k]);
  if (!ks.length) return '';
  return `<div class="pause-elems">${ks.map((k) => `<span style="--ec:${ELEMENTS[k].color}"><b>${ELEMENTS[k].jp}</b>${g.elemCnt[k]}${g.elemCnt[k] >= 2 ? `<i>×${elementMul(g.elemCnt[k])}</i>` : ''}</span>`).join('')}</div>`;
}
// ポーズ画面の装備の行：宝石名・技の名前（チャームはジュエルパワー）・レベル。押すと効果の説明を開く
function loadRow(g, kind, it) {
  const def = kind === 'w' ? WEAPONS[it.id] : PASSIVES[it.id];
  const gem = GEMS[def.gem];
  const evo = kind === 'w' && it.evolved;
  const sub = kind === 'w' ? (evo ? def.evo.name : def.name) : `ジュエルパワー「${gem.word}」`;
  const desc = kind === 'w' ? (evo ? def.evo.desc : def.desc) : def.t;
  const max = kind === 'w' ? WEAPON_MAX : def.max;
  const lv = evo ? 'EVO' : it.level >= max ? 'MAX' : `LV ${it.level}`;
  // 進化前のウェポンは、進化の相方のチャーム（持っていれば明るく）
  const pair = kind === 'w' && !evo && def.evo && def.evo.with ? `<img class="pl-pair ${g.hasPassive(def.evo.with) ? 'on' : ''}" src="${gemIcon(def.evo.with, 32)}" alt="">` : '';
  return `<button class="pl-row ${kind} ${evo ? 'evo' : ''}"><img class="pl-ico" src="${gemIcon(def.gem, 64)}" alt="">
    <span class="pl-n"><b>${gem.jp}</b><small>${sub}</small></span>${pair}<span class="pl-lv">${lv}${it.lbN ? `<i>+${it.lbN}</i>` : ''}</span>
    <span class="pl-d">${desc}</span></button>`;
}
// 竜を倒さずに終えるときの注意（失うものがあるときだけ）
const lossNote = (stage, cleared, gear) => (stage.count && !cleared && (gear || []).length > 1 ? `<div class="hint gear-risk">手に入れたアクセサリー ${gear.length} 個のうち、${Math.floor(gear.length / 2)} 個を失います</div>` : '');
export function pauseMenu(g, onResume, onQuit) {
  const node = el(`
    <div class="screen dim pause-screen">
      ${helpBtn('@', 'corner')}
      <div class="big-title" style="animation:none;color:#fff">PAUSED</div>
      <div class="panel" style="text-align:center">
        <div class="label">LOADOUT</div>
        <div class="pl-list">
          ${g.weapons.map((w) => loadRow(g, 'w', w)).join('')}
          ${g.passives.map((p) => loadRow(g, 'p', p)).join('')}
        </div>
        ${elemSummary(g)}
        ${g.stats.overMight > 0.005 ? `<div class="hint">上限超過 → 攻撃力 +${Math.round(g.stats.overMight * 100)}%</div>` : ''}
        <div class="hint">${fmtTime(g.time - g.t0)} ／ ${fmt(g.kills)} KILLS${g.free ? '' : ` ／ ${fmt(g.coins)} COINS`}</div>
      </div>
      <button class="btn big primary" id="resume">RESUME</button>
      <div class="rbtns" style="margin:0">
        ${g.train ? '<button class="btn" id="treset">数値リセット</button>' : ''}
        ${g.stats.autoPick > 0 && !g.train ? `<button class="btn" id="autosel">オートコレクト ${g.autoPick ? 'ON' : 'OFF'}</button>` : ''}
        <button class="btn" id="set">設定</button>
        <button class="btn" id="quit">${g.train ? '装備を変える' : g.free ? 'やめる' : 'リタイア'}</button>
      </div>
    </div>`);
  screens().appendChild(node);
  node.querySelectorAll('.pl-row').forEach((r) => (r.onclick = () => { audio.tap(); r.classList.toggle('open'); }));
  $('#resume', node).onclick = () => { audio.tap(); node.remove(); onResume(); };
  cornerBtn(node, $('#resume', node));
  $('#set', node).onclick = () => { audio.tap(); showSettings(null, true); };
  const as = $('#autosel', node);
  if (as) as.onclick = () => { audio.tap(); g.autoPick = !g.autoPick; as.textContent = `オートコレクト ${g.autoPick ? 'ON' : 'OFF'}`; as.classList.toggle('on', g.autoPick); };
  if (as) as.classList.toggle('on', g.autoPick);
  // トレーニング：数値と的を最初からにして再開
  const tr = $('#treset', node);
  if (tr) tr.onclick = () => { audio.tap(); g.trainReset(); node.remove(); onResume(); };
  let q = 0;
  $('#quit', node).onclick = (e) => {
    q++;
    // 成績を残さないラン（トレーニングなど）は失うものがないので、確認しない
    if (q === 1 && !g.free) {
      e.target.textContent = 'もう一度で確定';
      const risk = lossNote(g.stage, g.cleared, g.gearGot);
      if (risk) $('.rbtns', node).before(el(risk));
      return;
    }
    node.remove();
    onQuit();
  };
}

// ================================================================== 中断したランの再開
export function resumePrompt(res, onResume, onSettle) {
  const st = STAGE_BY_ID[res.stageId];
  const r = res.resume;
  const node = el(`
    <div class="screen dim" style="justify-content:center;gap:14px;text-align:center">
      <div class="big-title prism-text">RESUME</div>
      <div class="sub-title">中断したランがあります</div>
      <div class="panel" style="min-width:260px">
        ${res.call ? `<div class="rrow"><span>呼び出し</span><b>${CALLS[res.call.id].name}　強さ ${res.call.n}</b></div>` : `<div class="rrow"><span>ステージ</span><b>${res.rush ? `BOSS ・ ${stageTag(st)}` : st.name}${res.heat ? `　HEAT ${res.heat}` : ''}${res.chaos ? '　CHAOS' : ''}${intendedTag(res)}</b></div>`}
        <div class="rrow"><span>ジュエル</span><b>${GEMS[res.charId].jp}</b></div>
        <div class="rrow"><span>経過時間</span><b>${fmtTime(res.bossOnly || res.call ? res.time : r.time)}</b></div>
        ${res.bossOnly || res.call ? '' : res.rush ? `<div class="rrow"><span>倒したボス</span><b>${res.rush.kills} 体</b></div>` : `<div class="rrow"><span>レベル</span><b>LV ${r.level}</b></div>`}
      </div>
      ${lossNote(st, res.cleared, res.gear).replace('手に入れた', '精算すると、手に入れた')}
      <div class="rbtns">
        <button class="btn big primary" id="rs-go">再開</button>
        <button class="btn" id="rs-end">精算して終了</button>
      </div>
    </div>`);
  screens().appendChild(node);
  node.querySelectorAll('.rrow').forEach((x) => x.classList.add('show'));
  guard(node, 500);
  $('#rs-go', node).onclick = () => { audio.unlock(); audio.select(); node.remove(); onResume(); };
  $('#rs-end', node).onclick = () => { audio.unlock(); audio.tap(); node.remove(); onSettle(); };
}

// ================================================================== リザルト
// ユーザーランクの経験値バーを伸ばす（ランクが上がったら数字と色を切り替える）
const RANK_STEPS = 8;
async function rankAnim(box, ru) {
  const bar = $('.rk-bar i', box), num = $('#rkl', box);
  await wait(200);
  // 1 回のランで何十も上がるときは、まとめて進める（1 つずつ見せると、いつまでも終わらない）
  const up = ru.to.lv - ru.from.lv, steps = Math.min(up, RANK_STEPS), ms = up > 3 ? 220 : 450;
  for (let i = 1; i <= steps; i++) {
    bar.style.width = '100%';
    await wait(ms);
    const lv = ru.from.lv + Math.round((up * i) / steps);
    num.textContent = lv;
    box.style.setProperty('--rk', rankColor(lv));
    box.classList.remove('up');
    void box.offsetWidth;
    box.classList.add('up');
    audio.levelUp();
    bar.style.transition = 'none';
    bar.style.width = '0%';
    void bar.offsetWidth;
    bar.style.transition = '';
  }
  bar.style.width = (ru.to.xp / rankNeed(ru.to.lv)) * 100 + '%';
  if (ru.to.lv > ru.from.lv) {
    $('.rk-e', box).textContent = 'RANK UP';
  }
  await wait(400);
}
function roughResultHTML(got) {
  const items = ROUGH_IDS.filter((t) => got && got[t]);
  if (!items.length) return '';
  return `<div class="rrough">${items.map((t) => `<span><img src="${roughIcon(t, ROUGH[t].color, 48)}">${ROUGH[t].short} ×${got[t]}</span>`).join('')}</div>`;
}

// 初クリアで手に入ったもの（項目の途中で折り返さないように、1 つずつの配列で返す）
function firstGains(stageId, extra) {
  const l = lootOf(stageId);
  return [`初クリア報酬 ${fmt(STAGE_BY_ID[stageId].reward)} コイン`, l && `戦利品「${l.name}」`, extra.opened && `${extra.opened} 解放`, extra.unlocked && `${GEMS[extra.unlocked].jp} 解放`, extra.nextStage && `${extra.nextStage} 解放`].filter(Boolean);
}
// 攻略のヒント：負けが続いたときに、リザルトの表の上に出す（出す条件は main.js の noteLoss）。まだ開いていないものは書かない
const HINTS = [
  [() => true, '『工房』で強化をする'],
  [() => gateOpen(save, 'mining'), '原石を『採掘』して『研磨』する'],
  [() => gateOpen(save, 'beasts'), '『百獣』を召喚・強化する'],
  [gearOpen, '強い『アクセサリー』を第5章で入手して装備する'],
  // 秘宝は、解放してあるのに持ち込む枠が空いているときだけ
  [() => { const n = unlockedArtifacts().length; return n > 0 && (!save.artSel || (upperLv('art2') > 0 && n > 1 && !save.artSel2)); }, '出撃前に『秘宝』を選んで持ち込む'],
];
const hintCard = () => el(`<div class="panel hint-card"><div class="hint-h">攻略のヒント</div><ul>${HINTS.filter(([on]) => on()).map(([, t]) => `<li>${t.replace(/『[^』]+』/g, '<b>$&</b>')}</li>`).join('')}</ul></div>`);
export function results(res, cleared, extra) {
  audio.playBgm('result');
  // 呼び出した竜との戦い（call.js）：ステージの代わりに、竜と強さを出す。コインは出ない
  const call = res.call;
  const node = el(`
    <div class="screen dim result-screen">
      <div class="rays"></div>
      <div class="result-head">
        ${res.rush ? '<div class="big-title prism-text">BOSS RUSH</div>' : cleared ? `<div class="big-title prism-text">${call ? 'VICTORY' : 'STAGE CLEAR'}</div>` : '<div class="big-title lose">GAME OVER</div>'}
        <div class="sub-title" style="margin-top:6px">${res.rush ? 'BOSS ・ ' : ''}${call ? `${CALLS[call.id].name}　強さ ${call.n}` : `${stageTag(STAGE_BY_ID[res.stageId])}　${STAGE_BY_ID[res.stageId].name}`}${res.heat ? `　HEAT ${call ? kmb(res.heat) : res.heat}` : ''}${res.endless ? '　ENDLESS' : ''}${res.hyper ? '　HYPER' : ''}${res.hurry ? '　HURRY' : ''}${res.chaos ? '　CHAOS' : ''}${intendedTag(res)}</div>
        ${extra.sideBest ? `<div class="hint" style="margin-top:6px;color:#ffe39a">${extra.sideBest} の${STAGE_BY_ID[res.stageId].count ? '最速' : '最長'}記録を更新</div>` : ''}
        ${extra.call && extra.call.up ? `<div class="hint" style="margin-top:6px;color:#ffe39a">強さ ${call.n + 1} を解放</div>` : ''}
        ${extra.heatOpen ? `<div class="hint" style="margin-top:6px;color:#ffe39a">HEAT ${extra.heatOpen} まで解放（最終ボス ${res.finalT.toFixed(1)} 秒）</div>` : ''}
        ${extra.firstClear ? `<div class="hint" style="margin-top:6px;color:#ffe39a">${firstGains(res.stageId, extra).map((t, i, a) => `<span class="nw">${t}${i < a.length - 1 ? ' ／' : ''}</span>`).join(' ')}</div>` : ''}
      </div>
      <div class="panel" id="rows"></div>
      <div class="rcoins ${call ? 'hidden' : ''}" style="--n:${fmt(extra.coinsEarned || 0).length + 1}">${coinIco}<span id="rc">+0</span></div>
      ${extra.rankUp ? `<div class="rrank" id="rrank" style="--rk:${rankColor(extra.rankUp.from.lv)}"><span class="rk-l">RANK <b id="rkl">${extra.rankUp.from.lv}</b></span><div class="rk-bar"><i style="width:${(extra.rankUp.from.xp / rankNeed(extra.rankUp.from.lv)) * 100}%"></i></div><span class="rk-e">+${fmt(extra.rankUp.exp)} EXP</span></div>` : ''}
      ${roughResultHTML(res.roughGot)}
      <div class="panel newach hidden" id="ach"></div>
      <div class="panel" id="dmg"><div class="label" style="margin-bottom:4px">DAMAGE BY WEAPON</div></div>
      <div class="rbtns res-btns">
        <button class="btn big primary" id="again">${call ? '竜を呼び出す' : 'RETRY'}</button>
        <button class="btn" id="stage">STAGE</button>
        <button class="btn" id="home">TITLE</button>
      </div>
    </div>`);
  if (extra.hint) $('#rows', node).before(hintCard());
  if (extra.gear) $('#rows', node).before(gearStrip(extra.gear.items));
  show(node);
  // 鑑定は必ず先に見せる（ユーザーの指定）：リザルトの上に開き、終わるまで先へ進めない
  const seen = (extra.gear && new Promise((ok) => revealGear(extra.gear, ok))) || (extra.call && extra.call.trick && new Promise((ok) => showLearned(extra.call.trick, ok)));
  guard($('.rbtns', node), 1500);
  // 初めて開いた画面・モードがあれば、押した先へ行く前に見せる
  const leave = (go) => {
    if (!hasUnlocks()) { go(); return; }
    app.endRun();
    if (!res.rush) save.selectedStage = res.stageId;
    playUnlocks(go);
  };
  $('#again', node).onclick = () => { audio.select(); leave(() => app.startGame(res.charId, { stageId: res.stageId, heat: res.heat, endless: res.endless, hyper: res.hyper, hurry: res.hurry, chaos: res.chaos, intended: res.intended, bossOnly: res.bossOnly, stgMode: res.stgMode, rush: res.rush ? { w: res.rush.w, p: res.rush.p, from: save.rushFromBest ? (save.bossRush || {})[res.stageId] || 0 : 0 } : null, artifact: save.artSel || null, artifact2: upperLv('art2') ? save.artSel2 : null })); };
  $('#stage', node).onclick = () => { audio.tap(); leave(() => app.toStageSelect(res)); };
  if (call) { $('#again', node).onclick = () => { audio.select(); leave(() => app.toCall(call.id)); }; }
  $('#home', node).onclick = () => { audio.tap(); leave(() => app.toTitle()); };
  const rowsEl = $('#rows', node);
  const rows = [
    // BOSS モードは倒したボスの数（周回数）を先頭に。レベルは上がらないので出さない
    ...(res.rush ? [['倒したボス', `${res.rush.kills} 体（${res.rush.laps} 周）`, extra.rushBest]] : []),
    ...(res.rush && res.rush.from ? [['開始', `${res.rush.from + 1} 体目から`]] : []),
    ...(res.rush && res.rush.skip ? [['飛び級', `${res.rush.skip} 周`]] : []),
    [(STAGE_BY_ID[res.stageId].count || res.bossOnly) && cleared ? 'クリアタイム' : '生存時間', fmtTime(res.time), extra.newBest.time],
    ...(res.boxes !== undefined && !res.bossOnly && !call ? [['金の宝箱', `${res.boxes} 個`, false]] : []),
    ...(call ? [] : [['撃破数', fmt(res.kills), extra.newBest.kills]]),
    ...(res.rush || res.bossOnly || call ? [] : [['レベル', 'LV ' + res.level, extra.newBest.level]]),
    ['総ダメージ', fmt(res.damage), extra.newBest.damage],
    ['最大コンボ', fmt(res.maxCombo), false],
    ...(res.rush || res.bossOnly || call ? [] : [['フィーバー', String(res.fevers), false]]),
  ];
  rows.forEach(([k, v, nb]) => rowsEl.appendChild(el(`<div class="rrow ${v.length > 10 ? 'long' : ''}" style="--n:${v.length};--w:${nb ? 228 : 148}px"><span>${k}</span><b>${v}${nb ? '<span class="new">NEW RECORD</span>' : ''}</b></div>`)));
  const dmgEl = $('#dmg', node);
  // 連れている子竜の分も、ウェポンと並べる
  const wh = res.whelp && res.whelp.dmg > 0 ? { img: whelpPic(0, res.charId, whelpAt(res.whelp.lv).look, 120).toDataURL(), name: '子竜', c: whelpColor(res.charId).glow } : null;
  const sorted = [...Object.entries(res.dmgBy).filter(([id]) => WEAPONS[id]), ...(wh ? [['whelp', res.whelp.dmg]] : [])].sort((a, b) => b[1] - a[1]), total = Math.max(1, ...sorted.map((x) => x[1]));
  dmgEl.classList.toggle('hidden', !sorted.length);
  for (const [id, v] of sorted) {
    const own = id === 'whelp', gem = own ? null : WEAPONS[id].gem, c = own ? wh.c : gemColor(gem);
    const r = el(`<div class="dmgrow"><img src="${own ? wh.img : gemIcon(gem, 48)}"><div class="dn">${own ? wh.name : GEMS[gem].jp}</div><div class="num">${fmt(v)}</div><div class="bar"><i style="background:${c};box-shadow:0 0 8px ${c}"></i></div></div>`);
    dmgEl.appendChild(r);
    setTimeout(() => ($('.bar i', r).style.width = (v / total) * 100 + '%'), 300);
  }
  (async () => {
    if (seen) { await seen; guard($('.rbtns', node), 900); }
    for (const r of rowsEl.querySelectorAll('.rrow')) {
      await wait(160);
      r.classList.add('show');
      audio.cardFlip(2);
    }
    await wait(250);
    if (!call) await countUp($('#rc', node), extra.coinsEarned, Math.min(2000, 500 + extra.coinsEarned * 2), (v) => '+' + fmt(v));
    audio.bigWin();
    haptic();
    if (extra.rankUp) await rankAnim($('#rrank', node), extra.rankUp);
    if (extra.newAch.length) {
      const ach = $('#ach', node);
      ach.classList.remove('hidden');
      ach.innerHTML = '<div class="label">ACHIEVEMENTS UNLOCKED</div>' +
        extra.newAch.map((a) => `<div>◆ ${a.name} <span class="muted">${achGain(a).map((x) => `<span class="nw">${x}</span>`).join(' ／ ')}</span></div>`).join('');
    }
  })();
}

export { clearScreens, show, el, $, topbar, gemColor, wordTag, phrase, refreshCoinPill, guard, wait, countUp };
export const getApp = () => app;
