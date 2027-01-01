// アクセサリー（指輪・首飾り・耳飾り）の画面：3 つの枠と真ん中の泉（入口）、一覧（着替え・泉に投げる）、祈願（ガチャ）、鑑定。中身の計算は gear-core.js
import { GEAR_SLOTS, GEAR_SLOT_NAME, GEAR_FX, GEAR_MAX, RESONANCE, gearLevel, gearOdds, gearTotal, wornOf, trimGear, fiveDone, wellGain, gearVal, gearSorter, gearMatch, filterCount, viewDefault, SET_MAX, setIds, sameOn, WISH, wishOdds, wishRoll, sixGot } from './gear-core.js';
import { GEMS } from './data.js';
import { save, persist } from './save.js';
import { gateOpen, stageTag } from './stages.js';
import { fmt, setHTML, imgUrl, kmb } from './util.js';
import { gemIcon } from './render.js';
import { audio } from './audio.js';
import { getApp, show, el, $, topbar, coinPill, openSheet, haptic, wait, showTitle } from './ui.js';
import { pageTip } from './tips.js';
import { PICKS, pickPlace, pickAll, tryOut } from './gear-pick.js';

// セーブ：n 次の番号（手に入れた数）、top 手に入れた最高のレア度、tossed 泉に投げた・落ちた数、list 持ち物、on 着けているもの（部位 → 番号）、well 泉の恵み、auto 自動で泉へ落とすレア度の上限、five 部位ごとの★5 の入手数、sets マイセット、seen 部位ごとに見た最後の番号（NEW の印）、v 一覧の並べ替えと絞り込み
export function gearState() {
  const g = save.gear && typeof save.gear === 'object' ? save.gear : (save.gear = {});
  if (!Array.isArray(g.list)) g.list = [];
  for (const k of ['n', 'well', 'auto', 'top', 'tossed']) if (typeof g[k] !== 'number') g[k] = 0;
  for (const k of ['on', 'five', 'seen']) if (!g[k] || typeof g[k] !== 'object') g[k] = {};
  g.sets = Array.isArray(g.sets) ? g.sets.filter((x) => x && typeof x === 'object' && x.on && typeof x.on === 'object') : [];
  return g;
}
export const gearOpen = () => !!(save.gear && save.gear.n > 0);
// レア度を選ぶ部品（自動で泉へ・まとめて選ぶ・絞り込み）に並べるもの：手に入れたことのあるレア度まで ◆。max はその部品で選べる上限
const ranksTo = (max) => [1, 2, 3, 4, 5, 6, 7].filter((r) => r <= Math.min(max, gearState().top));
const byId = (id) => gearState().list.find((x) => x.i === id);
export const wornGear = () => wornOf(gearState());
const wornTotal = (gem = save.selected) => gearTotal(wornGear(), gem);
export const sixReady = () => fiveDone(gearState());
// 上位工房に★6 の行が現れて、まだ押していない
export const sixNew = () => gearOpen() && !save.gear.six && !save.seen.gear6 && sixReady();

// 手に入れる：番号を振って持ち物へ。auto 以下のものと、いっぱいで入りきらない分（レア度の低い順）は泉へ落ちる
export function addGear(items) {
  const g = gearState(), sunk = [];
  for (const it of items) {
    it.i = ++g.n;
    g.top = Math.max(g.top, it.r);
    if (it.r === 5) g.five[it.s] = (g.five[it.s] || 0) + 1;
    if (it.r === 6) g.n6 = sixGot(g) + 1;
    (it.r <= g.auto ? sunk : g.list).push(it);
  }
  sunk.push(...trimGear(g));
  g.well += wellGain(sunk);
  g.tossed += sunk.length;
  persist();
  return { sunk, gain: wellGain(sunk) };
}
// まだ見ていない★4 以上があるか（枠と下のメニューの印。その部位の一覧を開いたら消える）
export const gearFresh = (s) => gearState().list.some((x) => (!s || x.s === s) && x.r >= 4 && x.i > (gearState().seen[x.s] || 0));
// 着けた・投げたときに取れる実績
const metaAch = () => { const a = getApp(); if (a && a.checkMetaAchievements) a.checkMetaAchievements(); };
const canSink = (it, kept = setIds(gearState())) => !it.k && gearState().on[it.s] !== it.i && !kept.has(it.i);
function sink(items) {
  const g = gearState(), gone = new Set(items.map((x) => x.i));
  g.list = g.list.filter((x) => !gone.has(x.i));
  g.well += wellGain(items);
  g.tossed += items.length;
  persist();
  metaAch();
}

// ---------------------------------------------------------------- 見せ方
export const gearImg = (it) => imgUrl(`img/gear/${it.s}_${it.g}_${it.m}.webp`);
// 長い名前は「の」のあとで折り返す
const gearName = (it) => `<span class="nw">${GEMS[it.g].jp}の</span><wbr><span class="nw">${GEAR_SLOT_NAME[it.s]}</span>`;
const pct = (v) => `${v < 0 ? '−' : '+'}${(Math.abs(v) * 100).toFixed(1)}%`;
const sign = (v) => (v < 0 ? 'dn' : 'up');
const stars = (r) => `<span class="gs r${r}">${r > 6 ? '極上' : '★'.repeat(r)}</span>`;
const pic = (it) => `<img src="${gearImg(it)}" alt="" decoding="async">`;
const FX = Object.keys(GEAR_FX);
// 並べ替えと絞り込みに出す効果：もう出ないものは、持っているときだけ
const fxShown = () => FX.filter((k) => !GEAR_FX[k].off || gearState().list.some((x) => gearVal(x, k)));
// 泉の恵みの見せ方：★5 が何倍出やすくなっているか
const blessing = () => gearOdds(gearLevel(1000, 1, gearState().well))[4] / gearOdds(gearLevel(1000))[4];
// 3 つの合計のシート
const sumSheet = () => {
  const L = Object.entries(wornTotal()).sort((a, b) => FX.indexOf(a[0]) - FX.indexOf(b[0]));
  openSheet(`<div class="sht-head"><div class="sht-name">アクセサリーのボーナス</div></div>
    <div class="sht-body sht-grid">${L.map(([k, v]) => `<div class="sht-kv"><span>${GEAR_FX[k].t}</span><b>${pct(v)}</b></div>`).join('') || '<div class="sht-note">まだボーナスはありません</div>'}</div>
    <div class="sht-acts"><button class="btn" data-close>閉じる</button></div>`);
};

// 入口の台への載せ方：[倍率, 上下のずれ（枠の高さの %）, 宝石]。絵は宝石ごとに広さが違うので、耳飾りの金具・指輪の輪の
// 大きさと場所がそろうように直す（値は tools/bake.js seat が出す）。先頭の行が、載っていない宝石の分。
// 首飾りは、首に掛けた姿の絵（worn_…）を別に持ち、どの宝石でも同じ枠に描いてある
const SEAT = {
  ring: [[1, -14.4, 'labradorite opal amber angelite rhodochrosite moonstone jasper nephrite coral prase turquoise obsidian pectolite'], [1, -16.4, 'emerald kyanite aquamarine tourmaline peridot citrine'], [0.98, -15.4, 'garnet diamond alexandrite topaz redberyl'], [0.96, -14.4, 'ruby sapphire amethyst'], [1.04, -16.4, 'milkyquartz coal'], [0.94, -13.5, 'iolite titanite'], [1.06, -17.3, 'granite'], [1.26, -27, 'malachite']],
  ear: [[1, -3.6, 'labradorite opal amber moonstone jasper turquoise obsidian pectolite'], [1.04, -8, 'angelite rhodochrosite nephrite coral prase malachite'], [0.94, -4.5, 'emerald aquamarine peridot citrine'], [0.94, -5.4, 'ruby sapphire amethyst'], [0.98, -11.9, 'garnet alexandrite redberyl'], [0.98, -10, 'diamond topaz'], [0.9, -3.6, 'kyanite tourmaline'], [1.02, -3.7, 'granite coal'], [1.04, -8.3, 'milkyquartz'], [0.98, -5.7, 'iolite'], [1.02, -12, 'titanite']],
};
const seated = (it) => {
  if (it.s === 'neck') return `<span class="gw-set"><i><img src="${gearImg({ ...it, s: 'worn' })}" alt=""></i></span>`;
  const [k, y] = SEAT[it.s].find((x) => x[2].split(' ').includes(it.g)) || SEAT[it.s][0];
  return `<span class="gw-set"><i><img src="${gearImg(it)}" alt="" style="transform:translateY(${y}%) scale(${k})"></i></span>`;
};

// ---------------------------------------------------------------- マイセット
const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const setPics = (on) => `<span class="gs-pics">${GEAR_SLOTS.map((s) => { const it = byId(on[s]); return `<i class="${it ? `r${it.r}` : 'no'}">${it ? pic(it) : ''}</i>`; }).join('')}</span>`;
// いま着けているもの（もう無いものの番号は落とす）
const nowOn = () => Object.fromEntries(wornGear().map((x) => [x.s, x.i]));
// 一覧：行を押すと、3 つまとめて着替える。空けてある部位は外す
function setSheet(done) {
  const g = gearState();
  openSheet('', (sh, close) => {
    const draw = () => {
      const now = nowOn(), full = g.sets.length >= SET_MAX, none = !Object.keys(now).length;
      setHTML(sh, `<div class="sht-head"><div class="sht-name">マイセット</div></div>
        <div class="sht-body gs-list">${g.sets.map((x, i) => `<div class="gs-row ${sameOn(x.on, now) ? 'on' : ''}"><button class="gs-go" data-go="${i}"><b>${esc(x.t)}${sameOn(x.on, now) ? '<em>着用中</em>' : ''}</b>${setPics(x.on)}</button><button class="chip" data-ed="${i}">編集</button></div>`).join('') || '<div class="gw-none">まだありません</div>'}</div>
        <div class="sht-acts"><button class="btn" data-auto ${g.list.length ? '' : 'disabled'}>おまかせ編成</button><button class="btn big primary gs-add" data-add ${full || none ? 'disabled' : ''}>${full ? `保存できるのは ${SET_MAX} 個まで` : none ? 'アクセサリーを着けていません' : '今のアクセサリーを保存'}</button></div>`);
    };
    draw();
    sh.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const D = b.dataset;
      if (D.go !== undefined) {
        const x = g.sets[+D.go];
        g.on = Object.fromEntries(Object.entries(x.on).filter(([, i]) => byId(i)));
        audio.select(); haptic(); persist(); metaAch(); close(); done();
      } else if (D.ed !== undefined) { audio.tap(); nameSheet(+D.ed, draw); } else if (D.add !== undefined) { audio.tap(); nameSheet(-1, draw); } else if (D.auto !== undefined) { audio.tap(); close(); pickSheet(done); }
    });
  });
}
// おまかせ編成（中身は gear-pick.js）：重視するものごとの 3 つを並べ、押すと着替える。数字は、いまの装備と比べたもの（着けている組は、その値だけ）。
// 攻撃は、試し斬りが終わるまで進み具合を出しておく
const PICK_NAME = { atk: '攻撃重視', life: '生存重視', coin: 'コイン重視', luck: '幸運重視' };
function pickSheet(done) {
  const g = gearState(), now = wornGear(), { stage, heat } = pickPlace(), R = {};
  const times = (r) => { const k = r.z / r.a; return `<strong class="${k >= 1.005 ? '' : 'eq'}">×${k < 10 ? k.toFixed(1) : fmt(Math.round(k))}</strong>`; };
  const VAL = {
    atk: (r) => `ボスを倒す速さ${times(r)}`, coin: (r) => `コイン${times(r)}`,
    life: (r, same) => `倒れるまで<strong class="${r.z > r.a && r.a < 100 ? '' : 'eq'}">${same || r.a >= 100 ? '' : `<u>${r.a} → </u>`}${r.z < 100 ? r.z : 100} 発${r.z < 100 ? '' : '以上'}</strong>`,
    luck: (r, same) => `幸運<strong class="${r.z > r.a ? '' : 'eq'}">${same ? '' : `<u>+${Math.round(r.a * 100)} → </u>`}+${Math.round(r.z * 100)}%</strong>`,
  };
  openSheet(`<div class="sht-head"><div><div class="sht-name">おまかせ編成</div><div class="sht-sub gp-at"><span>${GEMS[save.selected].jp}</span><span>${stageTag(stage)}</span>${heat ? `<span>HEAT ${heat}</span>` : ''}</div></div></div>
    <div class="sht-body gs-list" id="gplist"></div><div class="sht-acts"><button class="btn" data-close>閉じる</button></div>`, (sh, close) => {
    const wait = (a, n) => `<i class="gp-bar" style="--p:${n ? a / n : 0}"></i>`;
    const draw = (a = 0, n = 0) => setHTML($('#gplist', sh), PICKS.map((k) => {
      const r = R[k], same = r && sameOn(r.on, nowOn());
      return `<button class="gs-row gp-row ${same ? 'on' : ''}" data-k="${k}" ${r ? '' : 'disabled'}><b>${PICK_NAME[k]}${same ? '<em>着用中</em>' : ''}</b>${setPics(r ? r.on : {})}<span class="gp-v">${r ? VAL[k](r, same) : k === 'atk' ? `試し斬り中${wait(a, n)}` : ''}</span></button>`;
    }).join(''));
    draw();
    // シートが上がりきってから計算を始め、閉じ始めたらすぐにやめる（どちらの動きも止めないように）
    const alive = () => sh.parentNode.classList.contains('on');
    setTimeout(async () => {
      if (!alive()) return;
      const all = pickAll(g.list, now);
      Object.assign(R, { life: all.life, coin: all.coin, luck: all.luck });
      const r = await tryOut(all.atk, (a, n) => { if (!alive()) return false; draw(a, n); return true; });
      if (!r || !alive()) return;
      R.atk = r;
      draw(); audio.select();
    }, 260);
    sh.addEventListener('click', (e) => {
      const b = e.target.closest('[data-k]'), r = b && R[b.dataset.k];
      if (!r) return;
      g.on = { ...r.on };
      audio.select(); haptic(); persist(); metaAch(); close(); done();
    });
  });
}
// 名前を付けて保存・編集。キーボードに隠れないよう、画面の上に出す。at：何番目か（-1 は新しく保存する）
function nameSheet(at, done) {
  const g = gearState(), old = g.sets[at];
  let n = g.sets.length + 1, on = old ? { ...old.on } : nowOn(), sure = false;
  while (g.sets.some((x) => x.t === `セット ${n}`)) n++;
  openSheet(`<div class="sht-head"><div class="sht-name">${old ? 'マイセットを編集' : 'マイセットに保存'}</div></div>
    <div class="sht-body"><input class="gs-in" type="text" maxlength="12" aria-label="名前" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" value="${esc(old ? old.t : `セット ${n}`)}"><div id="gspics"></div></div>
    <div class="sht-acts">${old ? '<div class="gw-two gs-ed"><button class="btn" data-swap>今のアクセサリーに変更</button><button class="btn" data-del>削除</button></div>' : ''}
      <div class="gw-two rev"><button class="btn" data-close>キャンセル</button><button class="btn primary" data-ok>保存</button></div></div>`, (sh, close) => {
    const ov = sh.parentElement, inp = $('.gs-in', sh), swap = $('[data-swap]', sh);
    ov.classList.add('up');
    const draw = () => { setHTML($('#gspics', sh), setPics(on)); if (swap) swap.disabled = sameOn(on, nowOn()) || !wornGear().length; };
    draw();
    const ok = () => {
      const t = inp.value.trim() || (old ? old.t : `セット ${n}`);
      if (old) Object.assign(old, { t, on }); else g.sets.push({ t, on });
      audio.select(); persist(); inp.blur(); close(); done();
    };
    // キーの操作をゲームに渡さない。変換を決める Enter では保存しない
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) ok(); });
    inp.addEventListener('focus', () => inp.select());
    // iPhone は、キーボードを閉じたあとに画面がずれたまま残ることがある
    inp.addEventListener('blur', () => window.scrollTo(0, 0));
    // 名前を打っている間に外側を押したときは、キーボードを閉じるだけにする
    let typing = false;
    ov.addEventListener('pointerdown', () => { typing = document.activeElement === inp; }, true);
    ov.addEventListener('click', (e) => { if (typing && e.target === ov) { e.stopImmediatePropagation(); inp.blur(); } }, true);
    sh.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.ok !== undefined) ok();
      else if (b.dataset.swap !== undefined) { audio.tap(); on = nowOn(); draw(); } else if (b.dataset.del !== undefined) {
        audio.tap();
        if (!sure) { sure = true; b.textContent = '再タップで削除'; return; }
        g.sets.splice(g.sets.indexOf(old), 1); persist(); close(); done();
      }
    });
  });
}

// 入口：3 つの枠と真ん中の泉だけ（ユーザーの指定）。左上に祈願、右上にマイセット。枠を押すと着けるものの一覧へ、泉を押すと捨てるものの一覧へ移る。
// toss は、一覧で選んだ、これから泉に落ちるもの
export function showGear(toss = null) {
  const g = gearState();
  const node = el(`<div class="screen gear-screen" data-nav="gear">
    ${topbar('ACCESSORY', 'アクセサリー', '<div class="gw-count" id="gwn"></div>', 'accessory')}
    <div class="gw-stage" id="gwstage">
      <div class="gw-room"><i class="gw-hall" style="background-image:url('${imgUrl('img/gear/hall.webp')}')"></i>
        <button class="gw-pool" id="gwpool" aria-label="泉に投げる"></button>
        ${GEAR_SLOTS.map((s) => `<button class="gw-slot ${s}" data-slot="${s}"></button>`).join('')}
        <div class="gw-mid"><span class="gw-bless" id="gwbless"></span><button class="chip" id="gwsum">ボーナス ›</button></div>
      </div>
      ${gateOpen(save, 'wish') ? '<button class="chip gw-wish" id="gwwish">祈願 ›</button>' : ''}<button class="chip gw-sets" id="gwsets">マイセット ›</button>
      <div class="gw-fx" id="gwfx"></div>
    </div>
  </div>`);
  show(node);
  $('#back', node).onclick = () => { audio.tap(); showTitle(); };
  // swap：マイセットで着替えたとき、品物が台に載る動きを付ける
  const seatAll = (swap) => { for (const s of GEAR_SLOTS) {
    const it = byId(g.on[s]), b = $(`.gw-slot.${s}`, node);
    b.className = `gw-slot ${s} ${it ? `r${it.r}` : 'none'} ${swap ? 'swap' : ''}`;
    b.innerHTML = `${it ? `<i class="ray"></i>${seated(it)}` : ''}<span class="pl">${it ? stars(it.r) : GEAR_SLOT_NAME[s]}</span>${gearFresh(s) ? '<b class="mn-badge">NEW</b>' : ''}`;
  } };
  const fill = () => { $('#gwn', node).innerHTML = `<b>${g.list.length}</b> / ${GEAR_MAX}`; $('#gwbless', node).innerHTML = `泉の恵み<b>×${blessing().toFixed(3)}</b>`; seatAll(); };
  fill();
  const throwIn = async (items) => {
    await new Promise((r) => requestAnimationFrame(() => r()));
    const one = items.length === 1;
    await Promise.all(items.slice(0, 16).map(async (it, k) => {
      await wait((one ? 120 : 200) + k * 55);
      if (node.isConnected) await fling(node, el(`<img class="gw-fly" src="${gearImg(it)}" alt="">`), one ? 0 : k % 2 ? 1 : -1, it.r, k < 6);
    }));
    haptic();
    const b = $('#gwbless', node);
    b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit');
  };
  node.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.slot) { audio.tap(); showGearList(t.dataset.slot); }
    else if (t.id === 'gwpool') { audio.tap(); showGearList(''); }
    else if (t.id === 'gwsum') { audio.tap(); sumSheet(); } else if (t.id === 'gwsets') { audio.tap(); setSheet(() => seatAll(true)); }
    else if (t.id === 'gwwish') { audio.tap(); wishSheet(node, fill); }
  });
  if (toss && toss.length) throwIn(toss);
  pageTip(node, 'gear');
  return node;
}

// im を、下から弧を描いて泉へ飛ばす。水に落ちると、レア度 r の色の輪が広がる。side は左右どちらから（0 は真ん中）、coin はコインの回り方
async function fling(node, im, side, r, loud, coin = false) {
  const W = $('#gwpool', node).getBoundingClientRect(), S = $('#gwstage', node).getBoundingClientRect(), fx = $('#gwfx', node);
  const a = Math.random() * 6.28, d = 0.12 + 0.2 * Math.random(), x0 = S.width * (0.5 + side * 0.42), y0 = S.height * 1.1;
  const tx = W.left - S.left + W.width * (0.5 + d * Math.cos(a)), ty = W.top - S.top + W.height * (0.55 + 0.18 * Math.sin(a));
  const N = 14, up = 70 + 40 * Math.random(), turn = (t) => (coin ? `rotate(${(side * 24).toFixed(0)}deg) rotateY(${(t * 900).toFixed(0)}deg)` : `rotate(${(t * 300 * (side || -1)).toFixed(0)}deg)`);
  const K = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return { transform: `translate(${(x0 + (tx - x0) * t).toFixed(1)}px, ${(y0 + (ty - y0) * t - up * 4 * t * (1 - t)).toFixed(1)}px) translate(-50%, -50%) ${turn(t)} scale(${(1 - 0.45 * t).toFixed(2)})`, opacity: 1 }; });
  fx.appendChild(im);
  await im.animate([...K, { transform: `${K[N].transform} scale(0.6)`, opacity: 0 }], { duration: 620, easing: 'linear' }).finished.catch(() => {});
  im.remove();
  if (!node.isConnected) return;
  if (loud) audio.splash();
  ripple(fx, tx, ty, r);
}

// ---------------------------------------------------------------- 祈願
// 泉にコインを投げると、アクセサリーが浮かんでくるガチャ（ユーザーの希望：コインの使い道）。開くまでは、ボタンも名前も出さない（stages.js の GATES の wish）。
// 払ったところで中身を決めて持ち物に入れ、絵はあとから見せる（途中で落ちても、払っただけにならない）。done は、入口の数と台座の書き直し
function wishSheet(node, done) {
  const g = gearState(), cap = g.six ? 6 : 5;
  openSheet(`<div class="sht-head gw-wh"><div class="sht-name">祈願</div>${coinPill()}</div>
    <div class="sht-body"><div class="mine-rows">${WISH.pulls.map((b, i) => `<button class="mrow" data-n="${i}" ${save.coins < b.cost ? 'disabled' : ''}><b>×${kmb(b.n)}</b><span>${b.sure && b.sure <= cap ? `★${b.sure}${b.sure < cap ? ' 以上' : ''}が ${b.k || 1} 個確定` : ''}</span><em><div><i class="coin-ico"></i>${kmb(b.cost)}</div>${b.n > 1 ? `<small>${Math.round((1 - b.cost / (WISH.pulls[0].cost * b.n)) * 100)}% OFF</small>` : ''}</em></button>`).join('')}</div>
      <div class="gw-odds">${wishOdds(g.well, cap).map((p, i) => (p ? `<span class="r${i + 1}">★${i + 1}<b>${(p * 100).toFixed(1)}%</b></span>` : '')).reverse().join('')}</div></div>
    <div class="sht-acts"><button class="btn" data-close>閉じる</button></div>`, (sh, close) => {
    sh.addEventListener('click', async (e) => {
      const t = e.target.closest('[data-n]'), b = t && WISH.pulls[+t.dataset.n];
      if (!b || save.coins < b.cost) return;
      save.coins -= b.cost;
      const items = wishRoll(Object.keys(GEMS), b, g.well, cap), got = addGear(items);
      audio.select(); haptic(); close();
      await offer(node, b.n, Math.max(...items.map((x) => x.r)));
      revealGear({ items, ...got }, () => { metaAch(); done(); wishSheet(node, done); });
    });
  });
}
// コインが次々に泉へ落ちると、水が、いちばん高いレア度 r の色に光って、光の柱が立つ。押すと飛ばす
async function offer(node, n, r) {
  const fx = $('#gwfx', node), W = $('#gwpool', node).getBoundingClientRect(), S = $('#gwstage', node).getBoundingClientRect(), many = Math.min(n, 30), gap = many > 10 ? 26 : 60;
  // 終わるまで、下の画面を押せないようにする
  const cover = el('<div class="screen gw-offer"></div>'), light = el(`<div class="gw-light r${r}" style="left:${(W.left - S.left + W.width / 2).toFixed(1)}px;top:${(W.top - S.top + W.height * 0.55).toFixed(1)}px;--w:${W.width.toFixed(0)}px;--h:${(W.top - S.top + W.height * 0.55).toFixed(0)}px"><i class="wt"></i><i class="pl"></i></div>`);
  let skip = false;
  const T = async (ms) => { const t0 = performance.now(); while (!skip && performance.now() - t0 < ms) await wait(16); };
  $('#screens').appendChild(cover);
  cover.addEventListener('click', () => { skip = true; });
  await T(160);
  for (let k = 0; k < many && !skip; k++) { fling(node, el('<i class="gw-coin"></i>'), n === 1 ? 0 : (k % 2 ? 1 : -1) * (0.25 + 0.75 * Math.random()), 5, k % 3 === 0 && k < 18, true); await T(gap); }
  await T(520);
  if (!skip) { fx.appendChild(light); audio.capsule(r - 2); haptic(); await T(r >= 5 ? 1300 : 900); }
  cover.remove(); light.remove();
}

// ---------------------------------------------------------------- 一覧（着替えと、泉に投げるもの選び）
// 並べ替えと絞り込みは部位ごとに覚える（save.gear.v）。絞り込みの組み方は、原神の聖遺物を参考にしている（ユーザーの指定）：
// 効果は選んだ順に番号が付いて、その優先順で並ぶ。絞り込みは、レア度・効果（うち n 個以上）・宝石（個数つき）・状態を重ねる
const PAGE = 48;
const EN = { ring: 'RING', neck: 'NECKLACE', ear: 'EARRINGS', '': 'FOUNTAIN' };
const SORT_NAME = { rank: 'レア度', new: '新しい順' };
export function showGearList(slot) {
  const g = gearState(), toss = !slot, V = g.v || (g.v = {}), key = slot || 'well';
  const v = V[key] = { ...viewDefault(), ...V[key] };
  v.f = { ...viewDefault().f, ...v.f };
  // 開いたときより新しいものに NEW を付け、部位の印は消す
  const since = g.seen[slot] || 0;
  if (!toss && since !== g.n) { g.seen[slot] = g.n; persist(); }
  let part = '', page = 1, cur = toss ? null : byId(g.on[slot]) || null;
  const picked = new Set();
  const node = el(`<div class="screen gear-list ${toss ? 'toss' : ''}" data-nav="gear">
    ${topbar(EN[slot], toss ? '泉に投げる' : GEAR_SLOT_NAME[slot], '<div class="gw-count" id="gln"></div>', 'gear')}
    ${toss ? '<div class="gl-parts" id="glparts"></div>' : '<div class="gl-info" id="glinfo"></div>'}
    <div class="gl-bar"><button class="chip" id="glf"></button><button class="chip" id="gls"></button><button class="chip" id="gld" aria-label="昇順と降順"></button></div>
    <div class="gl-scroll" id="glscroll"><div class="gw-grid" id="glgrid"></div></div>
    ${toss ? '<div class="gl-foot" id="glfoot"></div>' : ''}
  </div>`);
  show(node);
  $('#back', node).onclick = () => { audio.tap(); showGear(); };
  const kept = setIds(g), pool = () => g.list.filter((x) => (toss ? canSink(x, kept) && (!part || x.s === part) : x.s === slot));
  const match = (f) => pool().filter((x) => gearMatch(x, f, g.on[x.s] === x.i));
  const list = () => match(v.f).sort(gearSorter(v));
  if (!toss && !cur) cur = list()[0] || null;
  const cell = (it) => {
    // 効果で並べているときは、★の代わりに、選んだ効果の値を優先順に出す
    const ks = v.by === 'fx' ? v.fx : [];
    return `<button class="gw-cell r${it.r} ${g.on[it.s] === it.i ? 'worn' : ''} ${(toss ? picked.has(it.i) : cur && cur.i === it.i) ? 'picked' : ''}" data-i="${it.i}">${pic(it)}${ks.length ? `<em class="n${ks.length}">${ks.map((k) => { const x = gearVal(it, k); return `<u>${x ? pct(x) : '—'}</u>`; }).join('')}</em>` : stars(it.r)}${g.on[it.s] === it.i ? '<i class="gw-w">着用</i>' : !toss && it.i > since ? '<b class="mn-badge">NEW</b>' : ''}${it.k ? '<i class="gw-k"></i>' : ''}${kept.has(it.i) ? '<i class="gw-s"></i>' : ''}</button>`;
  };
  const info = () => {
    const box = $('#glinfo', node);
    if (!cur) { setHTML(box, '<div class="gw-none">まだありません</div>'); return; }
    const worn = byId(g.on[slot]), same = worn && worn.i === cur.i, mine = gearTotal([cur], save.selected), old = worn && !same ? gearTotal([worn], save.selected) : null;
    const lost = old ? Object.keys(old).filter((k) => !(k in mine)) : [];
    setHTML(box, `<div class="gl-h r${cur.r}">${pic(cur)}<div>${stars(cur.r)}<b>${gearName(cur)}</b>${save.selected === cur.g ? `<small>共鳴　効果 ×${RESONANCE}</small>` : ''}</div><button class="gw-lock ${cur.k ? 'on' : ''}" data-lock aria-label="鍵"></button></div>
      <div class="gl-fx">${cur.fx.map(([k]) => `<div class="${v.fx.includes(k) && v.by === 'fx' ? 'hit' : ''}"><span>${GEAR_FX[k].t}</span><b>${pct(mine[k])}</b>${old ? (() => { const d = mine[k] - (old[k] || 0); return `<em class="${sign(d)}">${pct(d)}</em>`; })() : ''}</div>`).join('')}
        ${lost.length ? `<p><i>なくなる</i>${lost.map((k) => `<span>${GEAR_FX[k].t}<em class="dn">${pct(-old[k])}</em></span>`).join('')}</p>` : ''}</div>
      <button class="btn ${same ? '' : 'primary'}" data-wear>${same ? '外す' : worn ? '着替える' : '着ける'}</button>`);
  };
  const draw = (top) => {
    const L = list(), n = page * PAGE, on = filterCount(v.f);
    $('#gln', node).innerHTML = `<b>${L.length}</b> / ${pool().length}`;
    const f = $('#glf', node), so = $('#gls', node), d = $('#gld', node);
    setHTML(f, `絞り込み${on ? `<b>${on}</b>` : ''}`);
    f.classList.toggle('on', !!on);
    setHTML(so, `<span>並べ替え</span>${v.by === 'fx' && v.fx.length ? v.fx.map((k) => GEAR_FX[k].t).join(' → ') : SORT_NAME[v.by] || SORT_NAME.rank}`);
    d.className = `chip gl-dir ${v.up ? 'asc' : ''}`;
    setHTML($('#glgrid', node), L.length ? L.slice(0, n).map(cell).join('') + (L.length > n ? `<button class="btn small gw-more" data-more>あと ${fmt(L.length - n)} 個</button>` : '') : `<div class="gw-none">${on ? '条件に合うものがありません' : 'まだありません'}</div>`);
    if (toss) {
      setHTML($('#glparts', node), [['', 'すべて'], ...GEAR_SLOTS.map((s) => [s, GEAR_SLOT_NAME[s]])].map(([s, t]) => `<button class="chip ${part === s ? 'on' : ''}" data-part="${s}">${t}</button>`).join(''));
      const all = L.length && L.every((x) => picked.has(x.i));
      setHTML($('#glfoot', node), `<div class="gl-q"><button class="chip ${all ? 'on' : ''}" data-all ${L.length ? '' : 'disabled'}>全部</button>${ranksTo(5).map((r) => `<button class="chip" data-q="${r}">★${r} まで</button>`).join('')}</div>
        <button class="btn primary" data-sink ${picked.size ? '' : 'disabled'}>${picked.size ? `${fmt(picked.size)} 個を泉に投げる` : '投げるものを選ぶ'}</button>
        <div class="gw-auto"><span>手に入れたとき、自動で泉へ</span><div>${[0, ...ranksTo(5)].map((r) => `<button class="chip ${g.auto === r ? 'on' : ''}" data-auto="${r}">${r ? `★${r} まで` : 'なし'}</button>`).join('')}</div></div>`);
    } else info();
    if (top) $('#glscroll', node).scrollTop = 0;
  };
  // 条件を変えたら、いちばん上のものを見せる（選んでいたものが残っていればそのまま）
  const redo = () => { page = 1; persist(); if (!toss) { const L = list(); if (!L.some((x) => cur && x.i === cur.i)) cur = L[0] || cur; } draw(true); };
  draw();

  node.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    const D = t.dataset;
    // 描き直しで同じ部品が別のボタンに使い回されるので、必ず 1 つだけ実行する
    if (t.id === 'glf') { audio.tap(); filterSheet(v, match, pool, redo); }
    else if (t.id === 'gls') { audio.tap(); sortSheet(v, redo); }
    else if (t.id === 'gld') { audio.tap(); v.up = v.up ? 0 : 1; redo(); }
    else if (D.more !== undefined) { audio.tap(); page++; draw(); }
    else if (D.part !== undefined) { audio.tap(); part = D.part; redo(); }
    else if (D.all !== undefined) { audio.tap(); const L = list(), all = L.every((x) => picked.has(x.i)); for (const x of L) if (all) picked.delete(x.i); else picked.add(x.i); draw(); }
    else if (D.q) { audio.tap(); picked.clear(); for (const x of list()) if (x.r <= +D.q) picked.add(x.i); draw(); }
    else if (D.auto) { audio.tap(); g.auto = +D.auto; persist(); draw(); }
    else if (D.sink !== undefined) { const P = g.list.filter((x) => picked.has(x.i) && canSink(x)).sort((a, b) => b.r - a.r); if (P.length) { sink(P); showGear(P); } }
    else if (D.lock !== undefined && cur) { audio.tap(); cur.k = cur.k ? 0 : 1; persist(); draw(); }
    else if (D.wear !== undefined && cur) { audio.select(); haptic(); if (g.on[slot] === cur.i) delete g.on[slot]; else g.on[slot] = cur.i; persist(); metaAch(); draw(); }
    else if (D.i) {
      const it = byId(+D.i);
      if (!it) return;
      audio.tap();
      if (toss) { if (picked.has(it.i)) picked.delete(it.i); else picked.add(it.i); } else cur = it;
      draw();
    }
  });
  return node;
}

// 並べ替えのシート：効果は選んだ順に番号が付く（3 つまで）
const SORT_FX = 3;
function sortSheet(v, done) {
  openSheet('', (sh, close) => {
    const draw = () => setHTML(sh, `<div class="sht-head"><div class="sht-name">並べ替え</div></div>
      <div class="sht-body gl-sheet"><div class="gl-two">${['rank', 'new'].map((k) => `<button class="chip ${v.by === k ? 'on' : ''}" data-by="${k}">${SORT_NAME[k]}</button>`).join('')}</div>
        <h4>効果で並べる<small>選んだ順に優先（${SORT_FX} つまで）</small></h4>
        <div class="gl-two">${fxShown().map((k) => { const n = v.by === 'fx' ? v.fx.indexOf(k) : -1; return `<button class="chip ${n >= 0 ? 'on' : ''}" data-fx="${k}">${n >= 0 ? `<b>${n + 1}</b>` : ''}${GEAR_FX[k].t}</button>`; }).join('')}</div></div>
      <div class="sht-acts"><button class="btn big primary" data-ok>決定</button></div>`);
    draw();
    sh.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.by) { audio.tap(); v.by = b.dataset.by; v.fx = []; draw(); }
      else if (b.dataset.fx) {
        const k = b.dataset.fx;
        if (v.by !== 'fx') v.fx = [];
        if (!v.fx.includes(k) && v.fx.length >= SORT_FX) return;
        audio.tap();
        v.fx = v.fx.includes(k) ? v.fx.filter((x) => x !== k) : [...v.fx, k];
        v.by = v.fx.length ? 'fx' : 'rank';
        draw();
      } else if (b.dataset.ok !== undefined) { audio.tap(); close(); done(); }
    });
    sh.parentElement.addEventListener('click', (e) => { if (e.target === sh.parentElement || e.target.closest('.ov-x')) done(); });
  });
}
// 絞り込みのシート：選ぶたびに、残る数をボタンに出す
function filterSheet(v, match, pool, done) {
  const f = v.f, tog = (a, x) => (a.includes(x) ? a.filter((y) => y !== x) : [...a, x]);
  openSheet('', (sh, close) => {
    const draw = () => {
      const P = pool(), gems = Object.keys(GEMS).map((id) => [id, P.filter((x) => x.g === id).length]).filter(([, n]) => n), top = sh.querySelector('.gl-sheet') ? sh.querySelector('.gl-sheet').scrollTop : 0;
      setHTML(sh, `<div class="sht-head"><div class="sht-name">絞り込み</div></div>
        <div class="sht-body gl-sheet"><h4>レア度</h4><div class="gl-row">${ranksTo(7).map((r) => `<button class="chip r${r} ${f.r.includes(r) ? 'on' : ''}" data-r="${r}">${r > 6 ? '極上' : `★${r}`}</button>`).join('')}</div>
          <h4>効果</h4><div class="gl-two">${fxShown().map((k) => `<button class="chip ${f.fx.includes(k) ? 'on' : ''}" data-fx="${k}">${GEAR_FX[k].t}</button>`).join('')}</div>
          ${f.fx.length > 1 ? `<div class="gl-need"><span>選んだ効果のうち</span>${f.fx.slice(0, 5).map((_, i) => `<button class="chip ${Math.min(f.need, f.fx.length) === i + 1 ? 'on' : ''}" data-need="${i + 1}">${i + 1 === f.fx.length ? 'すべて' : `${i + 1} つ以上`}</button>`).join('')}</div>` : ''}
          <h4>状態</h4><div class="gl-two">${[['lock', 1, '鍵をかけた'], ['lock', 2, '鍵なし'], ['worn', 1, '着用中'], ['worn', 2, '着用していない']].map(([k, n, t]) => `<button class="chip ${f[k] === n ? 'on' : ''}" data-st="${k}" data-n="${n}">${t}</button>`).join('')}</div>
          <h4>宝石</h4><div class="gl-gems">${gems.map(([id, n]) => `<button class="${f.g.includes(id) ? 'on' : ''}" data-g="${id}"><img src="${gemIcon(id, 64)}" alt="${GEMS[id].jp}"><small>${n}</small></button>`).join('')}</div></div>
        <div class="sht-acts"><div class="gw-two rev"><button class="btn" data-reset ${filterCount(f) ? '' : 'disabled'}>リセット</button><button class="btn big primary" data-ok>${fmt(match(f).length)} 個を表示</button></div></div>`);
      sh.querySelector('.gl-sheet').scrollTop = top;
    };
    draw();
    sh.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const D = b.dataset;
      if (D.ok !== undefined) { audio.tap(); close(); done(); return; }
      if (D.reset !== undefined) v.f = Object.assign(f, viewDefault().f);
      else if (D.r) f.r = tog(f.r, +D.r);
      else if (D.fx) { f.fx = tog(f.fx, D.fx); f.need = Math.max(1, Math.min(f.need, f.fx.length)); }
      else if (D.need) f.need = +D.need;
      else if (D.st) f[D.st] = f[D.st] === +D.n ? 0 : +D.n;
      else if (D.g) f.g = tog(f.g, D.g);
      else return;
      audio.tap();
      draw();
    });
    sh.parentElement.addEventListener('click', (e) => { if (e.target === sh.parentElement || e.target.closest('.ov-x')) done(); });
  });
}
// 水の輪と、はねる粒
function ripple(fx, x, y, r) {
  const d = el(`<div class="gw-rip r${r}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px"><i></i><i></i><i></i>${Array.from({ length: 7 }, (_, i) => `<b style="--x:${((i - 3) * 7 + Math.random() * 6 - 3).toFixed(0)}px;--y:${(-16 - Math.random() * 22).toFixed(0)}px"></b>`).join('')}</div>`);
  fx.appendChild(d);
  setTimeout(() => d.remove(), 1200);
}

// くわしいシート（鑑定の画面から）：効果と、いま着けているものとの差
export function gearSheet(it) {
  const g = gearState();
  openSheet('', (sh, close) => {
    const draw = () => {
      const worn = g.on[it.s] === it.i, on = byId(g.on[it.s]), mine = gearTotal([it], save.selected), old = worn || !on ? null : gearTotal([on], save.selected);
      const keys = [...it.fx.map((f) => f[0]), ...Object.keys(old || {}).filter((k) => !(k in mine))];
      setHTML(sh, `<div class="sht-head gw-head r${it.r}">${pic(it)}<div>${stars(it.r)}<div class="sht-name">${gearName(it)}</div>${save.selected === it.g ? `<div class="sht-sub">共鳴　効果 ×${RESONANCE}</div>` : ''}</div>
          <button class="gw-lock ${it.k ? 'on' : ''}" data-lock aria-label="鍵"></button></div>
        <div class="sht-body gw-fxs">${old ? `<div class="gw-cmp"><span></span><i>この${GEAR_SLOT_NAME[it.s]}</i><i>着替えると</i></div>` : ''}${keys.map((k) => { const v = mine[k] || 0, d = v - ((old && old[k]) || 0); return `<div class="sht-kv ${k in mine ? '' : 'lost'}"><span>${GEAR_FX[k].t}</span><b>${v ? pct(v) : '—'}</b>${old ? `<em class="${sign(d)}">${pct(d)}</em>` : ''}</div>`; }).join('')}</div>
        <div class="sht-acts"><button class="btn big primary" data-wear>${worn ? '外す' : on ? '着替える' : '着ける'}</button><button class="btn" data-close>閉じる</button></div>`);
    };
    draw();
    sh.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.lock !== undefined) { it.k = it.k ? 0 : 1; audio.tap(); persist(); draw(); }
      else if (b.dataset.wear !== undefined) { if (g.on[it.s] === it.i) delete g.on[it.s]; else g.on[it.s] = it.i; audio.select(); haptic(); persist(); metaAch(); close(); }
    });
  });
}

// ---------------------------------------------------------------- 鑑定
// 手に入れたものがケースに入って、レア度の高い順に並ぶ。開くのは低いほうから。MANY を超えたら★の高いものだけを並べ、残りは数で見せる。
// 大きく見せる（showcase）のは、その回でいちばん高いレア度のものだけ（★5 から。SHOW_MAX 個まで）
const MANY = 15, SHOW_MAX = 3;
// n：0 閉じた・1 開いた。fine：竜を倒してもらった分は、飾り金具の付いたケース（ユーザーが選んだ絵）
const caseImg = (n, fine) => `<img class="cs c${n}" src="${imgUrl(`img/gear/${fine ? 'fine' : 'case'}_${n}.webp`)}" alt="">`;
// got：{ items 手に入れたもの, sunk 泉に落ちたもの, lost 失ったもの, won 竜を倒してもらった分, cleared 倒せたか }（main.js の settleRun）
export function revealGear(got, done = () => {}) {
  const { items, sunk = [], won = new Set() } = got;
  if (got.lost && got.lost.length) return loseGear(got, done);
  const lost = new Set(sunk.map((x) => x.i)), many = items.length > MANY;
  const top = items.slice().sort((a, b) => b.r - a.r).slice(0, MANY), best = top.length ? top[0].r : 0;
  const count = [7, 6, 5, 4, 3, 2, 1].map((r) => [r, items.filter((x) => x.r === r).length]).filter(([, n]) => n);
  const big = new Set(best >= 5 ? top.filter((x) => x.r === best).slice(0, SHOW_MAX).map((x) => x.i) : []);
  const ov = el(`<div class="screen dim at-over gw-rev"><div class="gw-rt"><b>鑑定</b><span>${fmt(items.length)} 個</span>${got.cleared && won.size ? `<em>討伐ボーナス +${won.size}</em>` : ''}</div>
    ${many ? `<div class="gw-counts">${count.map(([r, n]) => `<div class="r${r}">${stars(r)}<b>×${fmt(n)}</b></div>`).join('')}</div>` : ''}
    <div class="gw-cards n${Math.min(9, top.length)}">${top.map((it, i) => `<button class="gw-card r${it.r}" data-c="${i}" style="--i:${i}">${caseImg(0, won.has(it))}<i class="seam"></i>${caseImg(1, won.has(it))}<i class="beam"></i><span class="ft">${pic(it)}${stars(it.r)}<small>${GEMS[it.g].jp}</small></span></button>`).join('')}</div>
    <div class="gw-sunk"></div><button class="btn big primary" id="gwall">まとめて鑑定</button></div>`);
  $('#screens').appendChild(ov);
  const cards = [...ov.querySelectorAll('.gw-card')], go = $('#gwall', ov), shut = (c) => !c.classList.contains('open');
  let busy = false, skip = false;
  const end = () => {
    if (cards.some(shut)) return;
    go.textContent = 'OK';
    go.dataset.end = 1;
    if (sunk.length) $('.gw-sunk', ov).textContent = `${fmt(sunk.length)} 個は泉に落ちました`;
    cards.forEach((c, i) => { if (lost.has(top[i].i)) c.classList.add('lost'); });
  };
  // 1 つ開ける。quiet は音も大きい見せ方もなし（スキップ）
  const open = async (c, quiet) => {
    if (!shut(c)) return;
    const it = top[+c.dataset.c];
    if (!quiet && big.has(it.i)) { c.classList.add('away'); await showcase(ov, it, won.has(it)); c.classList.remove('away'); if (!ov.isConnected) return; }
    c.classList.add('open');
    if (quiet) c.classList.add('still');
    else { audio.cardFlip(it.r); if (it.r === 4 || (it.r > 4 && !big.has(it.i))) { audio.select(); haptic(); } }
  };
  end();
  ov.addEventListener('click', async (e) => {
    const c = e.target.closest('.gw-card');
    if (c) {
      if (!shut(c)) { const it = byId(top[+c.dataset.c].i); if (it) { audio.tap(); gearSheet(it); } } else if (!busy) { busy = true; await open(c); busy = false; end(); }
      return;
    }
    if (!e.target.closest('#gwall')) return;
    if (go.dataset.end) { audio.tap(); ov.remove(); done(); return; }
    if (busy) { skip = true; return; }
    busy = true;
    go.textContent = 'スキップ';
    for (const x of cards.filter(shut).reverse()) { if (!skip) await wait(big.has(top[+x.dataset.c].i) ? 420 : 170); if (!ov.isConnected) return; await open(x, skip); }
    busy = false;
    if (!skip) await wait(350);
    end();
  });
  return ov;
}
// 竜を倒せなかったとき：並んだケースのうち、失う分が 1 つずつ崩れて落ちる。終わったら残りの鑑定へ
function loseGear(got, done) {
  const { items, lost, won } = got, n = items.length + lost.length, all = [...items.map((x) => [x, 0]), ...lost.map((x) => [x, 1])].sort(() => Math.random() - 0.5).slice(0, MANY);
  if (!all.some((x) => x[1])) all[0] = [lost[0], 1];
  all.sort((a, b) => b[0].r - a[0].r);
  const ov = el(`<div class="screen dim at-over gw-rev"><div class="gw-rt"><b>討伐失敗</b><span>${fmt(n)} 個</span></div>
    <div class="gw-cards n${Math.min(9, all.length)}">${all.map(([it, x], i) => `<div class="gw-card r${it.r} ${x ? 'drop' : ''}" style="--i:${i}">${caseImg(0, won.has(it))}<i class="seam"></i></div>`).join('')}</div>
    <div class="gw-sunk"></div><button class="btn big primary" id="gwgo" disabled>鑑定へ</button></div>`);
  $('#screens').appendChild(ov);
  const go = $('#gwgo', ov);
  go.onclick = () => { audio.tap(); ov.remove(); revealGear({ ...got, lost: null }, done); };
  (async () => {
    await wait(900);
    for (const c of ov.querySelectorAll('.drop')) { if (!ov.isConnected) return; c.classList.add('gone'); audio.clink(0.1); haptic(); await wait(170); }
    await wait(500);
    $('.gw-sunk', ov).textContent = `${fmt(lost.length)} 個を失いました`;
    go.disabled = false;
  })();
  return ov;
}
// リザルトの帯：鑑定した中身の絵が並ぶ（多いときは★の高い 8 個）
export const gearStrip = (items) => el(`<div class="gw-strip"><span class="gw-sl">アクセサリー<b>×${fmt(items.length)}</b></span><span class="gw-sc">${items.slice().sort((a, b) => b.r - a.r).slice(0, 8).map((it) => `<i class="r${it.r}">${pic(it)}</i>`).join('')}</span></div>`);
// 1 つを大きく見せる：ケースが震えて光が漏れ → 開いて光の筋と菱形の破片 → 石が浮かび、★が 1 つずつ刻まれ、効果を数え上げる。
// 途中で押すと最後まで飛ばし、見せ終わってから押すと閉じる
function showcase(ov, it, fine) {
  return new Promise((resolve) => {
    const six = it.r >= 6, mine = gearTotal([it], save.selected);
    const s = el(`<div class="gw-show r${it.r} ${six ? 'six' : ''}"><i class="ry"></i><i class="glow"></i>
      <div class="gw-big">${caseImg(0, fine)}<i class="seam"></i>${caseImg(1, fine)}<i class="beam"></i><i class="pop"></i><span class="it">${pic(it)}<i class="glint" style="--m:url('${new URL(gearImg(it), document.baseURI).href}')"></i></span></div>
      <div class="gw-st">${it.r > 6 ? '<b>極</b><b>上</b>' : '<b>★</b>'.repeat(it.r)}</div><div class="gw-nm">${gearName(it)}</div>
      <div class="gw-ls">${it.fx.map(([k]) => `<div><span>${GEAR_FX[k].t}</span><b data-k="${k}">+0.0%</b></div>`).join('')}</div><div class="gw-tap">画面を押すと次へ</div></div>`);
    ov.appendChild(s);
    let fast = false, over = false;
    const T = async (ms) => { const t0 = performance.now(); while (!fast && performance.now() - t0 < ms) await wait(16); };
    const has = (c) => s.classList.add(c);
    (async () => {
      const hold = six ? 1700 : 850;
      await T(380);
      has('charge');
      if (!fast) audio.drumroll(hold / 1000);
      await T(hold);
      has('open');
      if (six) audio.jpFanfare(); else audio.bigWin();
      haptic();
      shards($('.gw-big', s), it.r);
      await T(620);
      for (const b of s.querySelectorAll('.gw-st b')) { b.classList.add('on'); if (!fast) audio.cardFlip(4); await T(110); }
      has('named');
      await T(200);
      for (const d of s.querySelectorAll('.gw-ls div')) {
        d.classList.add('on');
        const b = d.querySelector('b'), v = mine[b.dataset.k], t0 = performance.now();
        const step = () => { const k = fast ? 1 : Math.min(1, (performance.now() - t0) / 420); b.textContent = pct(v * (1 - (1 - k) ** 3)); if (k < 1 && s.isConnected) requestAnimationFrame(step); };
        step();
        if (!fast) audio.tap();
        await T(130);
      }
      await T(250);
      over = true;
      has('over');
    })();
    s.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!over) { fast = true; has('fast'); return; }
      audio.tap();
      has('out');
      setTimeout(() => { s.remove(); resolve(); }, 200);
    });
  });
}
// 菱形の破片と細い光の線が、ケースの口から弾ける
function shards(box, r) {
  const n = r >= 6 ? 46 : 28, W = box.clientWidth;
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.5, d = W * (0.45 + Math.random() * 0.75), line = i % 4 === 0, sz = 4 + Math.random() * 7;
    const b = el(`<i class="shard ${line ? 'line' : ''}" style="width:${line ? 1.5 : sz}px;height:${line ? 26 : sz}px;background:${['#fff', '#ffe9b0', 'var(--rc)'][i % 3]}"></i>`);
    box.appendChild(b);
    const x = Math.cos(a) * d, y = Math.sin(a) * d, turn = line ? a + Math.PI / 2 : Math.PI / 4;
    b.animate([{ transform: `translate(0, 0) rotate(${turn}rad) scale(0.4)`, opacity: 1 }, { transform: `translate(${x * 0.8}px, ${y * 0.8}px) rotate(${turn + (line ? 0 : 2)}rad) scale(1)`, opacity: 1, offset: 0.55 }, { transform: `translate(${x}px, ${y + (line ? 0 : 34)}px) rotate(${turn + (line ? 0 : 3.4)}rad) scale(0.5)`, opacity: 0 }], { duration: 700 + Math.random() * 650, easing: 'cubic-bezier(.12,.7,.3,1)', fill: 'forwards' }).finished.then(() => b.remove(), () => b.remove());
  }
}
