// =====================================================================
//  アクセサリー（指輪・首飾り・耳飾り）の画面：3 つの枠と真ん中の泉、持ち物、鑑定。中身の計算は gear-core.js
// =====================================================================
import { GEAR_SLOTS, GEAR_SLOT_NAME, GEAR_FX, GEAR_RANKS, GEAR_MAX, RESONANCE, gearLevel, gearOdds, gearTotal, wellGain, gearSort } from './gear-core.js';
import { GEMS } from './data.js';
import { save, persist } from './save.js';
import { fmt, setHTML, imgUrl } from './util.js';
import { audio } from './audio.js';
import { show, el, $, topbar, openSheet, cornerBtn, haptic, wait, showTitle } from './ui.js';
import { refreshNav } from './menu.js';

// セーブ：n 次の番号、list 持ち物、on 着けているもの（部位 → 番号）、well 泉の恵み、auto 自動で泉へ落とすレア度の上限、five 部位ごとの★5 の入手数
export function gearState() {
  const g = save.gear && typeof save.gear === 'object' ? save.gear : (save.gear = {});
  if (!Array.isArray(g.list)) g.list = [];
  for (const k of ['n', 'well', 'auto']) if (typeof g[k] !== 'number') g[k] = 0;
  for (const k of ['on', 'five']) if (!g[k] || typeof g[k] !== 'object') g[k] = {};
  return g;
}
export const gearOpen = () => !!(save.gear && save.gear.n > 0);
const byId = (id) => gearState().list.find((x) => x.i === id);
export const wornGear = () => GEAR_SLOTS.map((s) => byId(gearState().on[s])).filter(Boolean);
export const wornTotal = (gem = save.selected) => gearTotal(wornGear(), gem);
// ★6 の存在がわかる条件：どの部位も★5 を FIVE_NEED 個以上手に入れた
export const FIVE_NEED = 10;
export const sixReady = () => GEAR_SLOTS.every((s) => (gearState().five[s] || 0) >= FIVE_NEED);
export const sixOn = () => !!(save.gear && save.gear.six);

// 手に入れる：番号を振って持ち物へ。auto 以下のものと、いっぱいで入りきらない分（レア度の低い順）は泉へ落ちる
export function addGear(items) {
  const g = gearState(), sunk = [];
  for (const it of items) {
    it.i = ++g.n;
    if (it.r === 5) g.five[it.s] = (g.five[it.s] || 0) + 1;
    if (it.r <= g.auto) sunk.push(it); else { it.w = 1; g.list.push(it); }
  }
  if (g.list.length > GEAR_MAX) {
    const free = g.list.filter((x) => !x.k && g.on[x.s] !== x.i).sort((a, b) => a.r - b.r || a.i - b.i).slice(0, g.list.length - GEAR_MAX), gone = new Set(free.map((x) => x.i));
    g.list = g.list.filter((x) => !gone.has(x.i));
    sunk.push(...free);
  }
  g.well += wellGain(sunk);
  persist();
  return { sunk, gain: wellGain(sunk) };
}
const canSink = (it) => !it.k && gearState().on[it.s] !== it.i;
function sink(items) {
  const g = gearState(), gone = new Set(items.map((x) => x.i));
  g.list = g.list.filter((x) => !gone.has(x.i));
  g.well += wellGain(items);
  persist();
}

// ---------------------------------------------------------------- 見せ方
export const gearImg = (it) => imgUrl(`img/gear/${it.s}_${it.g}_${it.m}.webp`);
export const gearName = (it) => `${GEMS[it.g].jp}の${GEAR_SLOT_NAME[it.s]}`;
const pct = (v) => `${v < 0 ? '−' : '+'}${(Math.abs(v) * 100).toFixed(1)}%`;
const sign = (v) => (v < 0 ? 'dn' : 'up');
const stars = (r) => `<span class="gs r${r}">${'★'.repeat(r)}</span>`;
const pic = (it) => `<img src="${gearImg(it)}" alt="" decoding="async">`;
// 泉の恵みの見せ方：★5 が何倍出やすくなっているか
const blessing = () => gearOdds(gearLevel(1000, 1, gearState().well))[4] / gearOdds(gearLevel(1000))[4];
const totalHTML = (t) => { const L = Object.entries(t).filter(([, v]) => Math.abs(v) >= 0.0005).sort((a, b) => Object.keys(GEAR_FX).indexOf(a[0]) - Object.keys(GEAR_FX).indexOf(b[0])); return L.length ? L.map(([k, v]) => `<span>${GEAR_FX[k].t}<b class="${sign(v)}">${pct(v)}</b></span>`).join('') : '<em>何も着けていません</em>'; };

const PAGE = 40;
const view = { slot: '', pick: null, page: 1 };
export function showGear() {
  const g = gearState();
  view.pick = null;
  view.page = 1;
  const node = el(`<div class="screen gear-screen" data-nav="gear">
    ${topbar('ACCESSORY', 'アクセサリー', '<div class="gw-count" id="gwn"></div>', 'gear')}
    <div class="gw-stage" id="gwstage">
      <img class="gw-well" id="gwwell" src="${imgUrl('img/gear/well.webp')}" alt="">
      <div class="gw-fx" id="gwfx"></div>
      ${GEAR_SLOTS.map((s) => `<button class="gw-slot ${s}" data-slot="${s}"></button>`).join('')}
    </div>
    <div class="gw-bless" id="gwbless"></div>
    <div class="gw-total" id="gwtotal"></div>
    <div class="gw-bar"><div class="gw-tabs" id="gwtabs"></div><button class="chip" id="gwpick">まとめて</button></div>
    <div class="gw-grid" id="gwgrid"></div>
    <div class="gw-foot" id="gwfoot"></div>
  </div>`);
  show(node);
  $('#back', node).onclick = () => { audio.tap(); showTitle(); };
  const list = () => g.list.filter((x) => !view.slot || x.s === view.slot).sort(gearSort);
  const cell = (it) => {
    const worn = g.on[it.s] === it.i, picked = view.pick && view.pick.has(it.i);
    return `<button class="gw-cell r${it.r} ${worn ? 'worn' : ''} ${picked ? 'picked' : ''} ${view.pick && !canSink(it) ? 'no' : ''}" data-i="${it.i}">${pic(it)}${stars(it.r)}${worn ? '<i class="gw-w">着用</i>' : it.w ? '<b class="mn-badge">NEW</b>' : ''}${it.k ? '<i class="gw-k"></i>' : ''}</button>`;
  };
  const draw = () => {
    $('#gwn', node).innerHTML = `<b>${g.list.length}</b> / ${GEAR_MAX}`;
    for (const s of GEAR_SLOTS) { const it = byId(g.on[s]), b = $(`.gw-slot.${s}`, node); b.className = `gw-slot ${s} ${it ? `r${it.r}` : 'none'}`; setHTML(b, it ? `${pic(it)}${stars(it.r)}` : `<span>${GEAR_SLOT_NAME[s]}</span>`); }
    setHTML($('#gwbless', node), g.well ? `泉の恵み<b>★5 の出やすさ ×${blessing().toFixed(3)}</b>` : '要らないものを泉に投げると、良いものが出やすくなる');
    setHTML($('#gwtotal', node), totalHTML(wornTotal()));
    setHTML($('#gwtabs', node), [['', 'すべて'], ...GEAR_SLOTS.map((s) => [s, GEAR_SLOT_NAME[s]])].map(([s, t]) => `<button class="chip ${view.slot === s ? 'on' : ''}" data-s="${s}">${t}</button>`).join(''));
    const L = list(), n = view.page * PAGE;
    setHTML($('#gwgrid', node), L.length ? L.slice(0, n).map(cell).join('') + (L.length > n ? `<button class="btn small gw-more" data-more>あと ${L.length - n} 個</button>` : '') : '<div class="gw-none">まだありません</div>');
    $('#gwpick', node).classList.toggle('on', !!view.pick);
    const foot = $('#gwfoot', node);
    foot.classList.toggle('on', !!view.pick);
    if (view.pick) {
      const P = g.list.filter((x) => view.pick.has(x.i));
      setHTML(foot, `<div class="gw-q">${[1, 2, 3, 4].map((r) => `<button class="chip" data-q="${r}">★${r} まで</button>`).join('')}</div>
        <button class="btn primary" data-sink ${P.length ? '' : 'disabled'}>${P.length ? `${P.length} 個を泉に投げる` : '投げるものを選ぶ'}</button>
        <div class="gw-auto"><span>手に入れたとき、自動で泉へ</span><div>${[0, 1, 2, 3].map((r) => `<button class="chip ${g.auto === r ? 'on' : ''}" data-auto="${r}">${r ? `★${r} まで` : 'なし'}</button>`).join('')}</div></div>`);
    } else setHTML(foot, '');
  };
  draw();

  // 泉へ投げる：弧を描いて飛び、水に落ちると輪が広がる
  const throwIn = async (items, from) => {
    const W = $('#gwwell', node).getBoundingClientRect(), S = $('#gwstage', node).getBoundingClientRect(), fx = $('#gwfx', node), some = items.slice(0, 16);
    sink(items);
    view.pick = null;
    draw();
    node.scrollTo({ top: 0, behavior: 'smooth' });
    await Promise.all(some.map(async (it, k) => {
      await wait(k * 55);
      if (!node.isConnected) return;
      const side = from ? 0 : k % 2 ? 1 : -1, a = Math.random() * 6.28, d = 0.12 + 0.2 * Math.random();
      const tx = W.left - S.left + W.width * (0.5 + d * Math.cos(a)), ty = W.top - S.top + W.height * (0.6 + 0.1 * Math.sin(a));
      const x0 = from ? from.x - S.left : S.width * (0.5 + side * 0.42), y0 = from ? Math.min(S.height * 1.25, from.y - S.top) : S.height * 1.15;
      const im = el(`<img class="gw-fly" src="${gearImg(it)}" alt="">`);
      fx.appendChild(im);
      const N = 14, up = 70 + 40 * Math.random(), K = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return { transform: `translate(${(x0 + (tx - x0) * t).toFixed(1)}px, ${(y0 + (ty - y0) * t - up * 4 * t * (1 - t)).toFixed(1)}px) translate(-50%, -50%) rotate(${(t * 300 * (side || 1)).toFixed(0)}deg) scale(${(1 - 0.45 * t).toFixed(2)})`, opacity: 1 }; });
      const last = K[N].transform;
      await im.animate([...K, { transform: `${last} scale(0.6)`, opacity: 0 }], { duration: 620, easing: 'linear' }).finished.catch(() => {});
      im.remove();
      if (k < 6) audio.splash();
      ripple(fx, tx, ty, it.r);
    }));
    haptic();
    const b = $('#gwbless', node);
    b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
  };

  node.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t || !node.contains(t)) return;
    if (t.id === 'gwpick') { audio.tap(); view.pick = view.pick ? null : new Set(); draw(); return; }
    if (t.dataset.s !== undefined) { audio.tap(); view.slot = t.dataset.s; view.page = 1; draw(); return; }
    if (t.dataset.more !== undefined) { audio.tap(); view.page++; draw(); return; }
    if (t.dataset.q) { audio.tap(); const r = +t.dataset.q; view.pick = new Set(list().filter((x) => x.r <= r && canSink(x)).map((x) => x.i)); draw(); return; }
    if (t.dataset.auto) { audio.tap(); g.auto = +t.dataset.auto; persist(); draw(); return; }
    if (t.dataset.sink !== undefined) { const P = g.list.filter((x) => view.pick.has(x.i) && canSink(x)); if (P.length) throwIn(P.sort((a, b) => b.r - a.r)); return; }
    if (t.dataset.slot) { const it = byId(g.on[t.dataset.slot]); audio.tap(); if (it) detail(it); else { view.slot = t.dataset.slot; view.page = 1; draw(); } return; }
    if (t.dataset.i) {
      const it = byId(+t.dataset.i);
      if (!it) return;
      if (view.pick) { if (!canSink(it)) return; audio.tap(); if (view.pick.has(it.i)) view.pick.delete(it.i); else view.pick.add(it.i); draw(); return; }
      audio.tap();
      const r = t.getBoundingClientRect();
      detail(it, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    }
  });
  const detail = (it, from) => { delete it.w; gearSheet(it, { change: () => { draw(); refreshNav(); }, toss: () => throwIn([it], from || { x: innerWidth / 2, y: innerHeight * 0.8 }) }); };
  node.redraw = draw;
  return node;
}
// 水の輪と、はねる粒
function ripple(fx, x, y, r) {
  const d = el(`<div class="gw-rip r${r}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px"><i></i><i></i><i></i>${Array.from({ length: 7 }, (_, i) => `<b style="--x:${((i - 3) * 7 + Math.random() * 6 - 3).toFixed(0)}px;--y:${(-16 - Math.random() * 22).toFixed(0)}px"></b>`).join('')}</div>`);
  fx.appendChild(d);
  setTimeout(() => d.remove(), 1200);
}

// くわしいシート：効果と、いま着けているものとの差。o.change 着け外しのあと、o.toss 泉へ投げる
export function gearSheet(it, o = {}) {
  const g = gearState();
  openSheet('', (sh, close) => {
    const draw = () => {
      const worn = g.on[it.s] === it.i, cur = byId(g.on[it.s]), same = save.selected === it.g, mine = gearTotal([it], save.selected), old = worn || !cur ? {} : gearTotal([cur], save.selected);
      const keys = [...it.fx.map((f) => f[0]), ...Object.keys(old).filter((k) => !(k in mine))];
      setHTML(sh, `<div class="sht-head gw-head r${it.r}">${pic(it)}<div>${stars(it.r)}<div class="sht-name">${gearName(it)}</div>${same ? `<div class="sht-sub">共鳴　プラスの効果 ×${RESONANCE}</div>` : ''}</div>
          <button class="gw-lock ${it.k ? 'on' : ''}" data-lock aria-label="鍵"></button></div>
        <div class="sht-body gw-fxs">${cur && !worn ? `<div class="gw-cmp"><span></span><i>この${GEAR_SLOT_NAME[it.s]}</i><i>着替えると</i></div>` : ''}${keys.map((k) => { const v = mine[k] || 0, d = v - (old[k] || 0); return `<div class="sht-kv ${k in mine ? '' : 'lost'}"><span>${GEAR_FX[k].t}</span><b class="${v ? sign(v) : ''}">${v ? pct(v) : '—'}</b>${cur && !worn ? `<em class="${sign(d)}">${pct(d)}</em>` : ''}</div>`; }).join('')}</div>
        <div class="sht-acts"><div class="gw-two"><button class="btn big primary" data-wear>${worn ? '外す' : '着ける'}</button>
          <button class="btn" data-toss ${worn || it.k || !o.toss ? 'disabled' : ''}>泉に投げる</button></div><button class="btn" data-close>閉じる</button></div>`);
    };
    draw();
    sh.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      // 描き直しで同じ部品が別のボタンに使い回されるので、必ず 1 つだけ実行する
      if (b.dataset.lock !== undefined) { it.k = it.k ? 0 : 1; audio.tap(); persist(); draw(); if (o.change) o.change(); }
      else if (b.dataset.wear !== undefined) { if (g.on[it.s] === it.i) delete g.on[it.s]; else g.on[it.s] = it.i; audio.select(); haptic(); persist(); if (o.change) o.change(); close(); }
      else if (b.dataset.toss !== undefined && canSink(it)) { close(); o.toss(); }
    });
  });
}

// ---------------------------------------------------------------- 鑑定（手に入れたものを伏せて並べ、めくる）。MANY を超えたら★4 以上だけを並べ、残りは数で見せる
const MANY = 15;
export function revealGear(items, sunk = [], done = () => {}) {
  const lost = new Set(sunk.map((x) => x.i)), many = items.length > MANY, top = (many ? items.filter((x) => x.r >= 4).sort((a, b) => b.r - a.r).slice(0, MANY) : items.slice().sort((a, b) => a.r - b.r));
  const count = [6, 5, 4, 3, 2, 1].map((r) => [r, items.filter((x) => x.r === r).length]).filter(([, n]) => n);
  const ov = el(`<div class="screen dim at-over gw-rev"><div class="gw-rt"><b>鑑定</b><span>${items.length} 個</span></div>
    ${many ? `<div class="gw-counts">${count.map(([r, n]) => `<div class="r${r}">${stars(r)}<b>×${fmt(n)}</b></div>`).join('')}</div>` : ''}
    <div class="gw-cards n${Math.min(9, top.length)}">${top.map((it, i) => `<button class="gw-card r${it.r}" data-c="${i}"><span class="bk"></span><span class="ft">${pic(it)}${stars(it.r)}<small>${GEMS[it.g].jp}</small></span></button>`).join('')}</div>
    <div class="gw-sunk"></div><button class="btn big primary" id="gwall">まとめて鑑定</button></div>`);
  $('#screens').appendChild(ov);
  const cards = [...ov.querySelectorAll('.gw-card')], go = $('#gwall', ov);
  let left = cards.length;
  const end = () => { go.textContent = 'OK'; go.dataset.end = 1; const n = sunk.length; if (n) $('.gw-sunk', ov).textContent = `${n} 個は泉に落ちました`; cards.forEach((c, i) => { if (lost.has(top[i].i)) c.classList.add('lost'); }); };
  const flip = async (c) => {
    if (c.classList.contains('open')) return;
    const it = top[+c.dataset.c];
    c.classList.add('open');
    left--;
    if (it.r >= 5) { audio.capsule(4); haptic(); c.classList.add('hot'); } else audio.cardFlip(it.r);
    if (!left) end();
  };
  if (!left) end();
  ov.addEventListener('click', async (e) => {
    const c = e.target.closest('.gw-card');
    if (c) { if (c.classList.contains('open')) { const it = byId(top[+c.dataset.c].i); if (it) { audio.tap(); gearSheet(it); } } else flip(c); return; }
    if (!e.target.closest('#gwall')) return;
    if (go.dataset.end) { audio.tap(); ov.remove(); done(); return; }
    go.disabled = true;
    // レア度の低い方から。★5 からは一拍ためる
    for (const x of cards.filter((k) => !k.classList.contains('open')).sort((a, b) => top[+a.dataset.c].r - top[+b.dataset.c].r)) { const r = top[+x.dataset.c].r; await wait(r >= 6 ? 900 : r >= 5 ? 480 : 90); if (!ov.isConnected) return; flip(x); if (r >= 6) { audio.jpFanfare(); } else if (r >= 5) audio.bigWin(); }
    await wait(300);
    go.disabled = false;
  });
  return ov;
}
