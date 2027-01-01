// 竜を呼び出す画面：闇の中にいる竜と、名前・強さ・撃破報酬・ボタンだけ（ホームと同じ組み立て）◆。決まりは call.js。ステージ選択の、HEAT の上限で倒した竜のカードから開く
import { el, $, haptic, getApp, upperLv } from './ui.js';
import { save, persist } from './save.js';
import { audio } from './audio.js';
import { kmb, imgUrl, setHTML } from './util.js';
import { CALLS, canCall, callHeat, callTop, callPrize } from './call.js';
import { TRICKS, trickIcon } from './whelp-shots.js';

const bossImg = (id) => imgUrl(`img/bosses/${CALLS[id].pic}.webp`);

export function showCall(id) {
  const W = save.whelp, IDS = Object.keys(CALLS).filter((k) => canCall(save, k));
  let n = callTop(W, id), busy = false, go = null;
  const node = el(`<div class="screen cl">
    <div class="cl-scene" id="clscene"><i class="cl-aim"></i><i class="cl-ring"></i><div class="cl-pic" id="clpic"><img alt=""><i></i></div>
      ${IDS.length > 1 ? '<button class="cl-nav" data-d="-1" aria-label="前の竜"></button><button class="cl-nav r" data-d="1" aria-label="次の竜"></button>' : ''}
      <div class="cl-word"><b id="clname"></b><small id="clen"></small></div></div>
    <button class="iconbtn cl-x" data-x aria-label="閉じる">✕</button>
    <div class="cl-lv"><div class="cl-now">強さ<b id="clstep"></b><span id="clheat"></span></div><div class="cl-line" id="clline"></div></div>
    <div class="cl-get"><span>撃破報酬</span><div id="clgain"></div></div>
    <button class="btn big primary" data-go>呼び出す</button></div>`);
  const scene = $('#clscene', node), pic = $('#clpic', node);
  const draw = (from = 0) => {
    const C = CALLS[id], top = callTop(W, id), a = Math.max(1, Math.min(n - 2, top - 4)), im = pic.firstElementChild, src = bossImg(id), P = callPrize(W, id, n);
    node.style.setProperty('--dc', C.c); node.style.setProperty('--acc', C.c); pic.style.setProperty('--z', C.z || 1); pic.style.setProperty('--y', `${C.y || 0}%`); pic.style.setProperty('--m', `url('${new URL(src, document.baseURI).href}')`);
    if (im.getAttribute('src') !== src) { im.src = src; if (from) pic.animate([{ opacity: 0, translate: `${from * 46}px 0` }, { opacity: 1, translate: '0 0' }], { duration: 300, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
    $('#clname', node).textContent = C.name; $('#clen', node).textContent = C.en; $('#clstep', node).textContent = n; $('#clheat', node).textContent = `HEAT ${kmb(callHeat(n))}`;
    // 段：倒した段・まだ倒していない段（選べるいちばん上）・その先
    setHTML($('#clline', node), Array.from({ length: Math.max(5, top + 2 - a) }, (_, i) => a + i).slice(0, 7).map((k) => `<button data-n="${k}" class="${k < top ? 'won' : k > top ? 'far' : ''} ${k === n ? 'on' : ''}" ${k > top ? 'disabled' : ''} aria-label="強さ ${k}"></button>`).join(''));
    setHTML($('#clgain', node), !P ? '<b class="got">獲得済み</b>' : P.trick ? `<img src="${trickIcon(P.trick, save.selected)}" alt=""><b>子竜の技「${TRICKS[P.trick].name}」</b>` : `<span class="gs r7">極上</span><b>アクセサリー${P.fine > 1 ? ` ×${P.fine}` : ''}</b>`);
  };
  const turn = (d) => { if (IDS.length < 2) return; audio.tap(); id = IDS[(IDS.indexOf(id) + d + IDS.length) % IDS.length]; n = callTop(W, id); draw(d); };

  // ---- 呼び出し：足元の輪から波が 2 つ広がり、鼓動のたびに闇の中の姿が照らされて、目を覚ます。途中で押すと飛ばす
  const rite = () => {
    busy = true; node.classList.add('rite'); haptic(); audio.stopBgm(); audio.deep();
    const t0 = performance.now(), BEAT = [[0.35, 0.34], [0.95, 0.6]], WAKE = 1.5, wave = () => { const w = el('<i class="cl-wave"></i>'); scene.append(w); setTimeout(() => w.remove(), 1000); };
    let raf = 0, k = 0, woke = false;
    go = () => { go = null; cancelAnimationFrame(raf); if (node.isConnected) getApp().startGame(save.selected, { call: { id, n }, artifact: save.artSel || null, artifact2: upperLv('art2') ? save.artSel2 : null }); };
    const step = () => {
      const t = (performance.now() - t0) / 1000;
      if (k < 2 && t >= BEAT[k][0]) { k++; wave(); audio.taiko(0.7 + k * 0.15); haptic(); }
      if (t >= WAKE && !woke) { woke = true; wave(); audio.roar(1); haptic(); node.classList.add('woke'); }
      // 鼓動ごとに明るくなって、少し戻る
      const lit = BEAT.reduce((a, [b, v]) => (t < b ? a : Math.max(a, v * (0.45 + 0.55 * Math.exp(-(t - b) * 4)) * Math.min(1, (t - b) * 14))), 0);
      pic.style.setProperty('--lit', t < WAKE ? lit : Math.min(1, 0.5 + (t - WAKE) * 5));
      if (t > WAKE + 1.15) { if (go) go(); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  node.addEventListener('click', (e) => {
    if (busy) { if (go) go(); return; }
    const b = e.target.closest('button'); if (!b || node.classList.contains('out')) return;
    const D = b.dataset;
    if (D.d) turn(+D.d);
    else if (D.n) { audio.tap(); n = +D.n; draw(); }
    else if (D.go !== undefined) { persist(); rite(); }
    else if (D.x !== undefined) { audio.tap(); node.classList.add('out'); setTimeout(() => node.remove(), 200); }
  });
  // 横に払うと、ほかの竜へ
  let x0 = null; scene.addEventListener('pointerdown', (e) => { x0 = e.clientX; }); scene.addEventListener('pointerup', (e) => { const d = x0 === null ? 0 : e.clientX - x0; x0 = null; if (!busy && Math.abs(d) > 44) turn(d < 0 ? 1 : -1); });
  $('#screens').append(node);
  draw();
  // 替えたときに、絵が遅れて出ないように
  for (const k of IDS) new Image().src = bossImg(k);
  return node;
}
