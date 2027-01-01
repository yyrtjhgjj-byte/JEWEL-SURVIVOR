// 子竜の画面：卵をかえす、★6 のアクセサリーを食べさせて育てる、技を付け替える。ホームの宝石の横にいる子竜（始めは卵）から開く ◆。
// 食べさせるものを選ぶ画面は whelp-food.js、育ちの決まりと戦いの動きは whelp.js、技は whelp-shots.js、絵は whelp-art.js
import { el, show, $, haptic, openSheet, topbar, showTitle, getApp } from './ui.js';
import { save, persist } from './save.js';
import { audio } from './audio.js';
import { GEMS } from './data.js';
import { gearImg } from './gear.js';
import { fmt, setHTML } from './util.js';
import { STAGE_BY_ID } from './stages.js';
import { pageTip } from './tips.js';
import { CALLS } from './call.js';
import { whelpAt, needOf, grown, whelpState, eggReady, SLOT2 } from './whelp.js';
import { foodOf, showFood } from './whelp-food.js';
import { TRICKS, trickIcon } from './whelp-shots.js';
import { whelpPic, whelpColor, drawEgg, drawPet, MOUTH } from './whelp-art.js';

const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), metaAch = () => getApp().checkMetaAchievements();
// 鳴き声・からの割れる音（k 何回目か）・吐き出す音
const chirp = (k = 1) => audio.sample(`chirp${k}`, 0.36, () => { audio.tone(560 * k, 0.1, { type: 'triangle', vol: 0.13, slide: 960 * k, attack: 0.01 }); audio.tone(980 * k, 0.17, { type: 'triangle', vol: 0.12, slide: 700 * k, when: 0.09, attack: 0.01 }); });
const crack = (k) => audio.sample(`crack${k}`, 0.3, () => { audio.noise(0.05, { vol: 0.3, freq: 2600 + k * 500, q: 1.4 }); audio.noise(0.09, { vol: 0.16, freq: 1300, slide: 500, q: 2, when: 0.045 }); audio.tone(1500 + k * 260, 0.2, { type: 'triangle', vol: 0.05, slide: 1300 + k * 260 }); });
const ptoo = () => audio.sample('ptoo', 0.16, () => { audio.noise(0.05, { vol: 0.16, freq: 1900, slide: 700, q: 1.2 }); audio.tone(420, 0.1, { type: 'triangle', vol: 0.1, slide: 210 }); });
// 口の場所（絵の中の割合）
const MX = 0.5 + MOUTH[0], MY = 0.5 + MOUTH[1];

// 技を i 番目に付ける（もう片方に付けているものなら、入れ替える）
function wear(W, i, id) { const j = W.on.indexOf(id); if (j >= 0 && j !== i) W.on[j] = W.on[i]; W.on[i] = id; W.on = W.on.filter(Boolean); persist(); audio.select(); }
// 覚えた技を見せる（呼び出した竜に初めて勝ったリザルトで）。まだ卵なら、付けるボタンは出さない
export function showLearned(id, done) {
  const W = whelpState(save);
  audio.levelUp(); haptic();
  const close = openSheet(`<div class="wh-new"><img src="${trickIcon(id, save.selected)}" alt=""><b>${TRICKS[id].name}</b><span>子竜が技を覚えました</span></div><div class="sht-acts"><div class="gw-two rev"><button class="btn ${W.lv ? '' : 'primary'}" data-close>閉じる</button>${W.lv ? '<button class="btn primary" data-on>付ける</button>' : ''}</div></div>`, (sh, shut) => {
    const on = sh.querySelector('[data-on]');
    if (on) on.onclick = () => { wear(W, W.on.length < whelpAt(W.lv).slots ? W.on.length : 0, id); shut(); done(); };
    sh.parentElement.addEventListener('click', (e) => { if (e.target === sh.parentElement || e.target.closest('[data-close]')) done(); });
  });
  return close;
}

// ホームに置く姿：卵か、子竜。まだ条件を満たしていなければ null。gem はホームの宝石。
// 宝石はホームを開くたびに替わるので、1 枚を使い回す（宝石ごとにためると、数だけメモリが増える）。表示に近い大きさで描く（大きい絵を縮めると、ふちがぎざぎざになる）
let homePic = null;
export function homeWhelp(gem) {
  if (!eggReady(save)) return null;
  const lv = (save.whelp || {}).lv, c = homePic ||= document.createElement('canvas'), b = el(`<button class="th-whelp ${lv ? '' : 'egg'}" aria-label="${lv ? '子竜' : '竜の卵'}"></button>`);
  if (lv) drawPet(c, 360, 0, gem, whelpAt(lv).look); else { c.width = c.height = 360; drawEgg(c, gem, 0); }
  b.append(c);
  b.onclick = () => { audio.unlock(); audio.tap(); showWhelp(); };
  return b;
}

function showWhelp() {
  const W = whelpState(save), G = save.gear, gem = save.selected, C = whelpColor(gem);
  const top = () => topbar(W.lv ? 'WHELP' : 'EGG', W.lv ? '子竜' : '竜の卵', W.lv ? '<button class="chip wh-undo" id="whundo">取り消す</button><div class="gw-count" id="whn"></div>' : null, W.lv ? 'whelp' : '');
  const node = el(`<div class="screen wh" data-nav="home" style="--acc:${C.glow}">${top()}
    <div class="wh-stage"><div class="wh-pet"><i class="wh-floor"></i><button class="wh-body" id="whbody" data-f="0" aria-label="なでる"></button></div></div>
    <div class="wh-info"><div class="wh-line"><div class="wh-lv">Lv<b id="whlv"></b></div><div class="wh-st" id="whst"></div></div><div class="wh-bar"><i id="whbar"></i></div><div class="wh-on" id="whon"></div></div>
    <button class="btn primary wh-feed" id="whfeed">食べさせる</button><button class="btn primary wh-hatch" id="whhatch">孵化</button></div>`);
  const body = $('#whbody', node), face = (f) => { body.dataset.f = f; };
  let look = -1, busy = 0, rest = 0;
  const dress = () => { const l = whelpAt(W.lv).look; if (l === look) return; look = l; body.replaceChildren(...[0, 1, 2].map((f) => whelpPic(f, gem, l, 800))); };
  const nums = () => {
    if (!W.lv) return;
    const S = whelpAt(W.lv), slot = (i) => (i < S.slots ? `<button data-slot="${i}">${W.on[i] ? `<img src="${trickIcon(W.on[i], gem)}" alt=""><b>${TRICKS[W.on[i]].name}</b>` : '<b class="add">＋</b>'}</button>` : `<div class="lock">Lv ${SLOT2}</div>`);
    $('#whlv', node).textContent = W.lv; $('#whbar', node).style.transform = `scaleX(${W.xp / needOf(W.lv)})`;
    setHTML($('#whst', node), `<span>火力<b>${Math.round(S.share * 100)}%</b></span><span>弾を食べる<b>${S.bite.toFixed(1)}秒</b></span>`);
    setHTML($('#whon', node), slot(0) + slot(1));
    $('#whundo', node).classList.toggle('hidden', !W.last || !!busy);
    setHTML($('#whn', node), `★6<b>${fmt(foodOf(G).length)}</b>`);
  };
  // かけら：(x0, y0) は絵の中の割合
  const crumbs = (n, cols, k = 1, x0 = MX, y0 = MY) => {
    const r = body.getBoundingClientRect(), o = node.getBoundingClientRect(), x = r.left - o.left + r.width * x0, y = r.top - o.top + r.height * y0;
    for (let i = 0; i < n; i++) { const c = el(`<i class="wh-crumb" style="left:${x}px;top:${y}px;background:${cols[i % cols.length]}"></i>`), a = -Math.PI * (0.1 + 0.8 * Math.random()), v = (26 + 46 * Math.random()) * k; node.append(c); c.animate([{ transform: 'rotate(45deg) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * v}px, ${Math.sin(a) * v}px) rotate(160deg) scale(.9)`, opacity: 1, offset: 0.45 }, { transform: `translate(${Math.cos(a) * v * 1.5}px, ${Math.sin(a) * v + 74 * k}px) rotate(320deg) scale(.4)`, opacity: 0 }], { duration: 520 + Math.random() * 240, easing: 'cubic-bezier(.2,.6,.6,1)' }).onfinish = () => c.remove(); }
  };
  const hop = (a, duration = 190) => body.animate(a, { duration, easing: 'ease-out' });
  const fly = (it, x, y, w, frames, duration, easing) => { const im = el(`<img class="wh-fly" src="${gearImg(it)}" alt="" style="left:${x}px;top:${y}px;width:${w}px">`); document.body.append(im); return new Promise((ok) => { im.animate(frames, { duration, easing }).onfinish = () => { im.remove(); ok(); }; }); };
  // もぐもぐしてから、元の顔へ
  const munch = async () => { face(1); for (let i = 0; i < 3; i++) { hop([{ transform: 'none' }, { transform: 'scale(1.03,.965)' }, { transform: 'none' }]); await wait(200); } chirp(); };
  const tip = () => pageTip(node, 'whelp');

  // ---- 卵：3 回ひびが入り、上のからが飛んで、子竜が出てくる
  const shell = (k, part) => { const c = document.createElement('canvas'); c.width = c.height = 800; drawEgg(c, gem, k, part); return c; };
  const hatch = async () => {
    if (busy) return; busy = 1; $('#whhatch', node).disabled = true; haptic();
    const c = body.firstChild, shake = (d, n) => body.animate(Array.from({ length: n * 2 + 1 }, (_, i) => ({ transform: i % (n * 2) ? `rotate(${(i % 2 ? -d : d) * (1 - i / (n * 2 + 2))}deg)` : 'none' })), { duration: n * 125, easing: 'ease-in-out' });
    for (let k = 1; k <= 3; k++) { shake(4 + k * 2.4, 2 + k); await wait(210); drawEgg(c, gem, k); crack(k); crumbs(3 + k * 2, ['#ffffff', C.glow], 0.8, 0.5, 0.4); await wait(k < 3 ? 560 : 480); if (!node.isConnected) break; }
    // 体が白く光ってから、割れる
    if (node.isConnected) { body.classList.add('lit'); await wait(400); }
    W.lv = 1; persist(); if (!node.isConnected) return;
    dress(); face(1);
    const pet = $('.wh-pet', node), up = shell(3, 'top'), low = shell(3, 'bottom'); up.className = low.className = 'wh-shell'; pet.append(low, up);
    body.classList.remove('lit'); crumbs(26, ['#ffffff', C.glow, C.l], 2.6, 0.5, 0.46); audio.levelUp(); haptic();
    up.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(26%,-46%) rotate(64deg)', opacity: 1, offset: 0.55 }, { transform: 'translate(44%,-20%) rotate(130deg)', opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.15,.7,.5,1)', fill: 'forwards' });
    low.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(3%)', opacity: 1, offset: 0.6 }, { transform: 'translateY(9%) scale(1.04)', opacity: 0 }], { duration: 1300, easing: 'ease-in', fill: 'forwards' });
    body.animate([{ transform: 'translateY(6%) scale(.46)' }, { transform: 'translateY(-9%) scale(1.05)', offset: 0.45 }, { transform: 'scale(1.03,.95)', offset: 0.75 }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.2,.8,.4,1)' });
    await wait(620); chirp(1.15); await wait(520); face(0); chirp(1.05); hop([{ transform: 'none' }, { transform: 'translateY(-13px) scale(.98,1.03)' }, { transform: 'none' }], 320);
    up.remove(); setTimeout(() => low.remove(), 400);
    node.querySelector('.topbar').replaceWith(el(top())); busy = 0; nums(); node.classList.remove('egg'); node.classList.add('born'); metaAch(); tip();
  };

  // ---- 食べさせる：下から口へ、弧を描いて飛ばす
  const toss = (it) => {
    const o = node.getBoundingClientRect(), b = body.getBoundingClientRect(), w = 62, x = o.left + o.width / 2 - w / 2 + (Math.random() - 0.5) * 150, y = $('#whfeed', node).getBoundingClientRect().top - 30, dx = b.left + b.width * MX - x - w / 2, dy = b.top + b.height * MY - y - w / 2;
    return fly(it, x, y, w, [{ transform: 'translateY(40px) scale(.7)', opacity: 0 }, { transform: 'none', opacity: 1, offset: 0.22 }, { transform: `translate(${dx * 0.6 - 26}px, ${dy * 0.9 - 36}px) scale(1.08) rotate(-22deg)`, offset: 0.66 }, { transform: `translate(${dx}px, ${dy}px) scale(.28) rotate(-50deg)` }], 430, 'cubic-bezier(.35,.1,.65,1)');
  };
  const bite = (L) => {
    const was = W.lv; Object.assign(W, grown(W, L.length)); W.ate += L.length;
    if (!node.isConnected) return;
    face(1); hop([{ transform: 'none' }, { transform: 'scale(1.05,.94)' }, { transform: 'scale(.985,1.03)' }, { transform: 'none' }]); crumbs(5, [(GEMS[L[0].g] || {}).color || C.l, '#ffffff', C.glow]); audio.clink(0.16); audio.gulp(); nums();
    if (W.lv > was) { $('.wh-lv', node).animate([{ transform: 'scale(1.22)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); if (audio.throttle('wh-up', 260)) audio.select(); }
  };
  // 飾りが増える：白く光って、体に石が生える
  const grow = async () => {
    face(0); body.classList.add('lit'); audio.levelUp(); haptic(); await wait(420); dress(); crumbs(18, ['#ffffff', C.glow, C.l], 2.1); await wait(60); body.classList.remove('lit'); chirp(1.15); hop([{ transform: 'none' }, { transform: 'translateY(-18px) scale(.97,1.04)' }, { transform: 'none' }], 300); await wait(320);
  };
  // 食べたものは、先に持ち物から除いておく（途中で画面を閉じても、数がずれない）。多いときは、26 回に分けてまとめて飛ばす
  const feed = async (L) => {
    if (busy || !L.length) return; busy = 1; clearTimeout(rest);
    const gone = new Set(L.map((x) => x.i)), N = Math.min(26, L.length), gap = N > 10 ? 78 : 110;
    G.list = G.list.filter((x) => !gone.has(x.i)); W.last = L; nums();
    await Promise.all(Array.from({ length: N }, async (_, i) => { const P = L.filter((_x, j) => j % N === i); await wait(180 + i * gap); if (node.isConnected) { face(2); await toss(P[0]); } bite(P); if (i < N - 1) setTimeout(() => busy && face(2), 52); }));
    persist();
    if (!node.isConnected) return;
    if (whelpAt(W.lv).look !== look) await grow(); else await munch();
    face(0); busy = 0; nums(); metaAch();
  };
  // 直前に食べさせた 1 回分の取り消し（次に食べさせるか、戦いに出るまで）◆：口から吐き出して、食べた分だけ Lv が戻る。いつでも返せると、持てる数の上限の抜け道になる
  const undo = async () => {
    const L = W.last; if (busy || !L) return; busy = 1; clearTimeout(rest); delete W.last;
    G.list.push(...L); W.ate -= L.length; Object.assign(W, grown({ lv: 1, xp: 0 }, W.ate)); persist(); haptic();
    face(2); hop([{ transform: 'none' }, { transform: 'scale(1.06,.9)' }, { transform: 'scale(.97,1.05)' }, { transform: 'none' }], 300); await wait(160);
    for (const it of L.slice(0, 14)) {
      const b = body.getBoundingClientRect(), w = 56, x = b.left + b.width * MX - w / 2, y = b.top + b.height * MY - w / 2, dx = -(20 + Math.random() * 110);
      fly(it, x, y, w, [{ transform: 'scale(.25)', opacity: 1 }, { transform: `translate(${dx}px, -46px) scale(1) rotate(-120deg)`, opacity: 1, offset: 0.34 }, { transform: `translate(${dx * 1.5}px, ${innerHeight - y}px) rotate(-320deg)`, opacity: 0.9 }], 640, 'cubic-bezier(.3,.2,.7,1)');
      ptoo(); hop([{ transform: 'none' }, { transform: 'translateX(5px) scale(1.03,.97)' }, { transform: 'none' }], 90); await wait(70); if (!node.isConnected) return;
    }
    dress(); face(1); await wait(420); face(0); busy = 0; nums();
  };

  // ---- 技を選ぶ。もう片方に付けている技を選ぶと、入れ替わる。まだ覚えていない技は、教わる竜のステージを番号で出す
  const pick = (i) => openSheet(`<div class="sht-head"><div class="sht-name">技</div></div><div class="sht-body wh-tr">${Object.entries(TRICKS).map(([id, T]) => { const from = W.got.includes(id) ? null : Object.keys(CALLS).find((k) => CALLS[k].trick === id); return `<button data-t="${id}" aria-pressed="${W.on[i] === id}" ${from ? 'disabled' : ''}><img src="${trickIcon(id, gem)}" alt=""><b>${T.name}</b>${from ? `<i>STAGE ${STAGE_BY_ID[from].no}</i>` : ''}</button>`; }).join('')}</div>`, (sh, close) => {
    sh.style.setProperty('--acc', C.glow);
    sh.addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (!b) return; wear(W, i, b.dataset.t); nums(); close(); });
  });

  // ときどき、まばたき（卵は、ひとりでに揺れる）
  const blink = setInterval(() => {
    if (!node.isConnected) { clearInterval(blink); return; }
    if (busy) return;
    if (!W.lv) hop([{ transform: 'none' }, { transform: 'rotate(-4deg)' }, { transform: 'rotate(3.4deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'none' }], 520);
    else if (body.dataset.f === '0' && Math.random() < 0.6) { face(1); setTimeout(() => !busy && face(0), 120); }
  }, 1900);
  const pat = () => { clearTimeout(rest); face(1); chirp(0.9 + Math.floor(Math.random() * 4) * 0.08); haptic(); hop([{ transform: 'none' }, { transform: 'translateY(-13px) scale(.98,1.03)' }, { transform: 'scale(1.03,.97)' }, { transform: 'none' }], 360); rest = setTimeout(() => !busy && face(0), 700); };
  node.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'back') { audio.tap(); showTitle(); return; }
    if (busy || b.dataset.help) return;
    if (!W.lv) { if (b === body || b.id === 'whhatch') hatch(); return; }
    if (b === body) pat();
    else if (b.id === 'whfeed') { audio.tap(); showFood(feed); }
    else if (b.id === 'whundo') { audio.tap(); undo(); }
    else if (b.dataset.slot) { audio.tap(); pick(+b.dataset.slot); }
  });
  nums();
  if (W.lv) dress(); else { node.classList.add('egg'); body.replaceChildren(shell(0)); }
  show(node);
  if (W.lv) tip();
  return node;
}
