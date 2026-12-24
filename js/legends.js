// =====================================================================
//  伝説の宝石の画面：名石の一覧 → 来歴の工程（1 つずつ払って進める。割る・磨く・彫るはミニゲーム）→ 完成のお披露目
//  中身（名石と工程と値段）は legends-data.js
// =====================================================================
import { LEGENDS, LEGEND_BY_ID, LEGEND_GAMES, LEGEND_PASS, LEGEND_DMG, legendTotal, legendsDone, dmgShowPct } from './legends-data.js';
import { save, persist, avgRunCoins } from './save.js';
import * as B from './biz.js';
import { coinIcon } from './render.js';
import { gemImage, mountLiveGem, liveGemOk } from './gem-gl.js';
import { openGemView, LOUPE } from './gem-view.js';
import { fmt } from './util.js';
import { audio } from './audio.js';
import { show, el, $, topbar, cornerBtn, coinPill, refreshCoinPill, haptic, getApp, guard, firstHint } from './ui.js';
import { polishMini } from './atelier-ui.js';

export function legendState(id) {
  if (!save.legends || typeof save.legends !== 'object') save.legends = {};
  const st = save.legends[id] || (save.legends[id] = { step: 0, paid: 0, done: false });
  return st;
}
// 会社の資金（経営）：伝説の宝石に使える額（コイン換算）。経営を始めていなければ null
function company() {
  const st = save.biz;
  if (!st || !B.isBiz2(st)) return null;
  B.catchUp(st, Date.now());
  return { st, avail: B.legendAvail(st, avgRunCoins()) };
}
// 工程を払う。src は 'coin' か 'biz'。払えたら払った記録（ミニゲームをやめたときの払い戻しに使う）を返す
function payStep(L, cost, src) {
  const st = legendState(L.id);
  if (src === 'biz') {
    const C = company();
    const usd = C ? B.payLegend(C.st, avgRunCoins(), cost) : 0;
    if (!usd && cost) return null;
    st.paid += cost;
    st.paidBiz = (st.paidBiz || 0) + cost;
    st.usd = (st.usd || 0) + usd;
    return { src, cost, usd };
  }
  if (save.coins < cost) return null;
  save.coins -= cost;
  st.paid += cost;
  return { src, cost, usd: 0 };
}
function refundStep(L, rec) {
  const st = legendState(L.id);
  st.paid -= rec.cost;
  if (rec.src === 'biz') {
    if (save.biz && B.isBiz2(save.biz)) B.refundLegend(save.biz, rec.cost, avgRunCoins());
    st.paidBiz = Math.max(0, (st.paidBiz || 0) - rec.cost);
    st.usd = Math.max(0, (st.usd || 0) - rec.usd);
  } else save.coins += rec.cost;
}
// 財布の欄：所持コインと、会社の資金（伝説の宝石に使える額）
const walletHTML = () => {
  const C = company();
  return `<div class="lg-wallet"><div><span>所持コイン</span>${coinTag(save.coins)}</div>${C ? `<div><span>会社資金</span>${coinTag(C.avail)}<small>分</small></div>` : ''}</div>`;
};
export const legendCardText = () => `完成 ${legendsDone(save)} / ${LEGENDS.length}`;
const coinTag = (n) => `<span class="lg-coin"><img src="${coinIcon(40)}" alt="">${fmt(n)}</span>`;
// 名石の絵：本物のカットで書き出した画像（gem-gl.js の GEM_LOOK の lg_〜）。詳細とお披露目はその場で描く
const lookId = (L) => `lg_${L.id}`;
// 名前は「・」のあとで折り返す
const wbr = (t) => String(t).replace(/・/g, '・<wbr>');
const icon = (L, cls = 'lg-ic') => `<span class="${cls}"><img src="${gemImage(lookId(L))}" alt=""></span>`;
// 詳細の差し色（名石の色。無色のダイヤモンドは青みの鋼色）
const LG_ACC = { delong: '#ff2d55', starindia: '#4f7dff', kohinoor: '#8fb4cc', mughal: '#12c46e', regent: '#8fb4cc', hope: '#3d6fe0', cullinan: '#8fb4cc', sunrise: '#ff2d55', pinkstar: '#ff6fb5' };
// 高い支払いは 2 回押す
const BIG_PAY = 1000000;

// ---------------------------------------------------------------- 一覧
export function showLegends(back) {
  const n = legendsDone(save);
  const node = el(`
    <div class="screen legends-screen" data-nav="jewel">
      ${topbar('LEGENDS', '伝説の宝石', coinPill(), 'legends')}
      <div class="lgd-purse lg-top"><div class="lg-sum">完成 <b>${n}</b> / ${LEGENDS.length}<span>与ダメージ <b>+${dmgShowPct(n * LEGEND_DMG)}%</b></span></div>
      ${walletHTML()}</div>
      <div class="lg-list">${LEGENDS.map((L) => {
        const st = legendState(L.id), total = legendTotal(L), left = L.steps.slice(st.step).reduce((a, s) => a + s.cost, 0);
        return `<button class="lg-card ${st.done ? 'done' : ''}" data-id="${L.id}">
          ${icon(L)}
          <div class="lg-ct"><div class="lg-en">${L.en}</div><div class="lg-name">${L.name}</div>
            <div class="lg-spec"><b>${wbr(L.stone)}</b>・<wbr>${wbr(L.cut)}・<wbr>${L.ct}&nbsp;ct</div>
            <div class="lg-bar"><i style="width:${(st.step / L.steps.length) * 100}%"></i></div>
            <div class="lg-left">${st.done ? '<b class="lg-ok">完成</b>' : `工程 ${st.step} / ${L.steps.length}・残り ${coinTag(left)}`}</div>
          </div>
          ${st.done ? '' : `<small class="lg-total">合計 ${fmt(total)}</small>`}
        </button>`;
      }).join('')}</div>
    </div>`);
  show(node);
  firstHint(node, 'legends');
  $('#back', node).onclick = () => { audio.tap(); back(); };
  node.querySelectorAll('.lg-card').forEach((b) => (b.onclick = () => { audio.select(); openLegend(b.dataset.id, back); }));
}

// ---------------------------------------------------------------- 名石の工程
export function openLegend(id, back, afterShow) {
  const L = LEGEND_BY_ID[id];
  const st = legendState(id);
  const total = L.steps.length;
  const node = el(`
    <div class="screen legend-screen" data-nav="jewel" style="--acc:${LG_ACC[L.id] || '#c07bff'}">
      ${topbar('LEGEND', '伝説の宝石', coinPill(), 'legends')}
      <div class="lgd-hero">
        ${icon(L, 'lg-big')}
        ${liveGemOk(lookId(L)) ? `<button class="gd-loupe" aria-label="鑑賞モード">${LOUPE}</button>` : ''}
        <div class="lgd-name"><b>${wbr(L.name)}</b><small>${L.en}</small></div>
      </div>
      <div class="lgd-spec">
        <div class="lgd-ct"><span>カラット</span><b>${L.ct}<small>ct</small></b></div>
        <div><span>宝石</span><b>${wbr(L.stone)}</b></div>
        <div class="w"><span>カット</span><b>${wbr(L.cut)}</b></div>
        <div class="w"><span>色</span><b>${wbr(L.color)}</b></div>
        <div class="w"><span>所蔵</span><b>${L.home}</b></div>
        ${L.value ? `<div class="w"><span>評価額</span><b>${L.value}</b></div>` : ''}
      </div>
      <div class="lgd-purse"><div class="lgd-prog" id="lgp"></div><div id="lgw"></div><div class="lg-note">価格は当時の取引額を現在の米ドルに換算</div></div>
      <div class="lg-steps" id="lgs"></div>
    </div>`);
  show(node);
  guard(node); // 一覧のカードを素早く 2 回押したとき、2 回目で工程の支払いまで押さないように
  $('#back', node).onclick = () => { audio.tap(); showLegends(back); };
  // 高い支払いは同じボタンを 2 回押す（armed は「工程の番号:払い方」）
  let armed = '';
  const render = () => {
    $('#lgw', node).innerHTML = walletHTML();
    const left = L.steps.slice(st.step).reduce((x, y) => x + y.cost, 0);
    $('#lgp', node).innerHTML = `<div class="lgd-pt"><span>工程</span><b>${st.done ? total : st.step}</b>/ ${total}</div><div class="lgd-seg">${L.steps.map((_, i) => `<i class="${st.done || i < st.step ? 'on' : i === st.step ? 'now' : ''}"></i>`).join('')}</div><div class="lgd-left">${st.done ? '<b>完成</b>' : `残り ${coinTag(left)}`}</div>`;
    const C = company();
    const box = $('#lgs', node);
    box.innerHTML = L.steps.map((s, i) => {
      const cls = st.done || i < st.step ? 'done' : i === st.step ? 'now' : 'next';
      const G = s.game && LEGEND_GAMES[s.game];
      const canC = save.coins >= s.cost, canB = !!C && C.avail >= s.cost;
      const label = G ? `払って${G.jp}` : '払う';
      const bt = (src, ok, name) => `<button class="btn small ${src === 'coin' ? 'primary' : ''} lg-pay" data-i="${i}" data-src="${src}" ${ok ? '' : 'disabled'}>${armed === `${i}:${src}` ? '再タップで支払う' : `${name}で${label}`}</button>`;
      const btns = !s.cost ? `<button class="btn small primary lg-pay" data-i="${i}" data-src="coin">進める</button>`
        : `<div class="lg-pays">${bt('coin', canC, 'コイン')}${C ? bt('biz', canB, '会社資金') : ''}</div>`;
      return `<div class="lg-step ${cls}">
        <div class="lg-y">${s.y || '—'}</div>
        <div class="lg-sb">
          <div class="lg-st"><b>${s.t}</b>${G ? `<span class="lg-gm">${G.jp}</span>` : ''}</div>
          <p>${s.d}</p>
          <div class="lg-cost">${coinTag(s.cost)}${s.est ? '<small>推定</small>' : ''}${cls === 'done' ? '<i class="lg-chk">✓</i>' : ''}</div>
          ${cls === 'now' ? btns : ''}
        </div>
      </div>`;
    }).join('') + (st.done ? `<div class="lg-fin">完成<span>与ダメージ +${dmgShowPct(LEGEND_DMG)}%</span></div>` : '');
    box.querySelectorAll('.lg-pay').forEach((pay) => (pay.onclick = () => {
      const i = +pay.dataset.i, s = L.steps[i], src = pay.dataset.src, key = `${i}:${src}`;
      if (st.done || i !== st.step || pay.disabled) return;
      if (s.cost >= BIG_PAY && armed !== key) { armed = key; audio.tap(); render(); return; }
      armed = '';
      const rec = payStep(L, s.cost, src);
      if (!rec) return;
      persist();
      refreshCoinPill();
      if (s.cost) audio.coin(); else audio.select();
      if (s.game) { playStep(L, i, back, rec); return; }
      advance(L, back, render);
    }));
  };
  render();
  const big = $('.lg-big img', node), loupe = $('.gd-loupe', node);
  mountLiveGem(big, lookId(L));
  // 宝石か虫眼鏡を押すと鑑賞モード（完成する前から見られる）
  if (loupe) {
    const view = () => { audio.select(); openGemView(lookId(L), () => mountLiveGem(big, lookId(L)), { en: L.en, jp: L.name, color: LG_ACC[L.id] }); };
    loupe.onclick = view;
    $('.lg-big', node).onclick = view;
    $('.lgd-hero', node).classList.add('can-view');
  }
  if (afterShow) afterShow();
}

// 工程を 1 つ進める（最後なら完成）
function advance(L, back, render) {
  const st = legendState(L.id);
  st.step++;
  if (st.step >= L.steps.length) {
    st.done = true;
    st.at = Date.now();
    persist();
    const app = getApp();
    if (app && app.checkMetaAchievements) app.checkMetaAchievements();
    openLegend(L.id, back, () => complete(L));
    return;
  }
  persist();
  if (render) render();
}

// ミニゲームの工程：合格（精度 LEGEND_PASS 以上）なら進む。不合格は払ったまま、もう一度払ってやり直す。始める前のやめるは返金
function playStep(L, i, back, rec) {
  const s = L.steps[i], G = LEGEND_GAMES[s.game], st = legendState(L.id);
  audio.select();
  polishMini({
    tier: 'mystic', gemId: L.gem, en: G.en, jp: `${L.name}を${G.jp}`, R: G.R,
    quit: () => {
      refundStep(L, rec);
      persist();
      openLegend(L.id, back);
    },
    done: (score) => {
      const pass = score + 1e-9 >= LEGEND_PASS;
      if (pass) {
        haptic();
        audio.levelUp();
        const last = st.step + 1 >= L.steps.length;
        if (last) { advance(L, back); return; }
        st.step++;
        persist();
        openLegend(L.id, back, () => stepResult(true, score, G));
      } else {
        audio.gameOver();
        openLegend(L.id, back, () => stepResult(false, score, G));
      }
    },
  });
}
function stepResult(ok, score, G) {
  const ov = el(`<div class="screen dim lg-over"><div class="panel lg-res">
    <div class="lg-rt ${ok ? 'ok' : 'ng'}">${ok ? 'SUCCESS' : 'FAILED'}</div>
    <p>${G.jp}　精度 <b>${Math.round(score * 100)}%</b></p>
    <p class="muted">${ok ? '次の工程へ進みます。' : `精度 ${Math.round(LEGEND_PASS * 100)}% 以上で成功です。もう一度払うと、やり直せます。`}</p>
    <button class="btn primary" id="lgok">OK</button></div></div>`);
  $('#screens').appendChild(ov);
  guard(ov, 400);
  $('#lgok', ov).onclick = () => { audio.tap(); ov.remove(); };
  cornerBtn(ov, $('#lgok', ov));
}

// 完成のお披露目
function complete(L) {
  const ov = el(`<div class="screen dim lg-over lg-reveal">
    <div class="rays"></div>
    <div class="big-title prism-text">LEGEND</div>
    ${icon(L, 'lg-hero')}
    <div class="lg-rname">${L.name}<span>${L.en}</span></div>
    <div class="panel lg-rinfo">
      <div><span>宝石</span><b>${wbr(L.stone)}</b></div>
      <div><span>カット</span><b>${wbr(L.cut)}</b></div>
      <div><span>カラット</span><b>${L.ct} ct</b></div>
      ${L.value ? `<div><span>値打ち</span><b>${L.value}</b></div>` : ''}
      <div><span>完成した名石</span><b>${legendsDone(save)} / ${LEGENDS.length}・与ダメージ +${dmgShowPct(legendsDone(save) * LEGEND_DMG)}%</b></div>
    </div>
    <button class="btn big primary" id="lgok">OK</button>
  </div>`);
  $('#screens').appendChild(ov);
  mountLiveGem($('.lg-hero img', ov), lookId(L));
  guard(ov, 900);
  audio.bigWin();
  haptic();
  $('#lgok', ov).onclick = () => {
    audio.tap();
    ov.remove();
    const big = document.querySelector('.lg-big img');
    if (big) mountLiveGem(big, lookId(L));
  };
}
