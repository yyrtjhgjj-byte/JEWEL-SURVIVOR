// 子竜に食べさせる★6 を選ぶ画面。残すほうを決める：1 つずつに、攻撃・生存・コイン・幸運と、その両立の順位（gear-pick.js の rankAll）を付け、上位だけを残した形で始める。
// 押すと入れ替わり、横になぞるとまとめて選べる。鍵をかけたものは、いつも残る
import { el, $, haptic } from './ui.js';
import { save, persist } from './save.js';
import { audio } from './audio.js';
import { GEMS } from './data.js';
import { gearImg } from './gear.js';
import { GEAR_FX, GEAR_SLOT_NAME, setIds } from './gear-core.js';
import { PICKS, PAIRS, rankAll } from './gear-pick.js';
import { fmt, setHTML } from './util.js';
import { grown, whelpAt } from './whelp.js';

// 食べさせてよいもの：★6 のうち、着けているもの・マイセットに入っているものを除く（鍵をかけたものは、並べるだけで選べない）
export const foodOf = (G) => { const keep = new Set([...setIds(G), ...Object.values(G.on || {})]); return G.list.filter((x) => x.r === 6 && !keep.has(x.i)); };
// 良いものから順に並べる（残るものが先、境目のものがその次）。順位は tops(x) で見る
let R = new Map();
const tops = (x) => R.get(x.i);
function rankedFood() {
  R = rankAll(save.gear.list);
  return foodOf(save.gear).sort((a, b) => tops(a).top - tops(b).top || AIMS.indexOf(tops(a).by) - AIMS.indexOf(tops(b).by) || a.i - b.i);
}
const GOAL = { atk: '攻撃', life: '生存', coin: 'コイン', luck: '幸運', atkCoin: '攻×コ', atkLuck: '攻×幸', coinLuck: 'コ×幸' }, AIMS = Object.keys(GOAL);
// 何位まで残すか（0 は全部）
const KEEP = [[1, '1位まで'], [3, '3位まで'], [5, '5位まで'], [0, '全部']];

// done(食べさせるものの並び)
export function showFood(done) {
  const W = save.whelp, eat = new Set();
  let L = [], n = W.keep ?? 3, cur = null;
  const node = el(`<div class="screen wf">
    <div class="wf-top"><button class="iconbtn" data-x aria-label="閉じる">✕</button><b>食べさせる</b><div class="gw-count" id="wfn"></div></div>
    <div class="wf-info" id="wfinfo"></div>
    <div class="wf-keep"><span>残す</span><div id="wfkeep"></div></div>
    <div class="wf-scroll" id="wfscroll"><div class="gw-grid" id="wfgrid"></div></div>
    <div class="wf-go"><div class="wf-up" id="wfup"></div><button class="btn primary" data-go></button></div></div>`);
  const grid = $('#wfgrid', node), box = $('#wfscroll', node), cellOf = (i) => grid.querySelector(`[data-i="${i}"]`);
  const pick = () => { eat.clear(); for (const x of L) if (n && !x.k && R.get(x.i).top > n) eat.add(x.i); };
  const paint = (x) => { const c = cellOf(x.i); if (c) c.className = `gw-cell r6 wf-c ${eat.has(x.i) ? 'eat' : ''} ${cur === x ? 'cur' : ''} ${x.k ? 'lock' : ''}`; };
  const foot = () => {
    const k = eat.size, to = grown(W, k).lv, pw = (lv) => `${Math.round(whelpAt(lv).share * 100)}%`;
    setHTML($('#wfn', node), `残す<b>${fmt(L.length - k)}</b> / ${fmt(L.length)}`);
    setHTML($('#wfkeep', node), KEEP.map(([v, t]) => `<button data-keep="${v}" aria-pressed="${v === n}">${t}</button>`).join(''));
    const b = $('[data-go]', node); b.disabled = !k; b.textContent = k ? `${fmt(k)} 個を食べさせる` : '食べさせるものを選ぶ';
    // 失うものより、増えるものを大きく見せる ◆
    setHTML($('#wfup', node), [['Lv', W.lv, to], ['火力', pw(W.lv), pw(to)]].map(([t, a, z]) => `<span>${t}<i>${a}</i>${k ? `<b>${z}</b>` : ''}</span>`).join(''));
  };
  const info = () => {
    if (!cur) { setHTML($('#wfinfo', node), ''); return; }
    // 順位：4 つの目的と、両立のうちいちばん良いもの
    const o = tops(cur), pair = Object.keys(PAIRS).reduce((a, k) => (o.n[k] < o.n[a] ? k : a));
    setHTML($('#wfinfo', node), `<img src="${gearImg(cur)}" alt=""><div><b>${GEMS[cur.g].jp}の${GEAR_SLOT_NAME[cur.s]}</b><div class="wf-two"><div class="wf-fx">${cur.fx.map(([k, v]) => `<span>${GEAR_FX[k].t}<i>+${(v * 100).toFixed(1)}%</i></span>`).join('')}</div><div class="wf-rk">${[...PICKS, pair].map((k) => `<span class="${o.n[k] <= (n || 3) ? 'hi' : ''}">${GOAL[k]}<i>${o.n[k]}位</i></span>`).join('')}</div></div></div><button class="gw-lock ${cur.k ? 'on' : ''}" data-lock aria-label="鍵"></button>`);
  };
  const draw = () => {
    setHTML(grid, L.length ? L.map((x) => { const o = tops(x); return `<button data-i="${x.i}"><img src="${gearImg(x)}" alt="" decoding="async" loading="lazy"><em>${GOAL[o.by]}${o.top}位</em><s class="gw-k"></s></button>`; }).join('') : '<div class="gw-none">★6 のアクセサリーがありません</div>');
    L.forEach(paint); info(); foot();
  };
  const set = (x, on) => { if (!x || x.k || eat.has(x.i) === on) return false; if (on) eat.add(x.i); else eat.delete(x.i); paint(x); return true; };
  const look = (x) => { const was = cur; cur = x; if (was) paint(was); paint(x); info(); };

  // ---- なぞって選ぶ：横に動き始めたら、通ったものを全部、始めの 1 つと同じ向きに変える（縦に動き始めたら、ふつうのスクロール）
  let d = null, skip = false, raf = 0;
  const at = (x, y) => { const c = (document.elementFromPoint(x, y) || box).closest('.wf-c'); return c && L.find((q) => q.i === +c.dataset.i); };
  const sweep = (x, y) => { const k = Math.max(1, Math.ceil(Math.hypot(x - d.x, y - d.y) / 18)); let hit = false; for (let i = 1; i <= k; i++) { const q = at(d.x + ((x - d.x) * i) / k, d.y + ((y - d.y) * i) / k); if (q && set(q, d.on)) { hit = true; d.last = q; } } d.x = x; d.y = y; if (hit) { if (audio.throttle('wf', 45)) audio.tap(); look(d.last); foot(); } };
  // 上下の端まで指を持っていくと、ひとりでに送る
  const roll = () => { if (!d || !d.go) return; const r = box.getBoundingClientRect(), v = d.y < r.top + 44 ? -1 : d.y > r.bottom - 44 ? 1 : 0; if (v) { box.scrollTop += v * 7; sweep(d.x, d.y); } raf = requestAnimationFrame(roll); };
  grid.addEventListener('pointerdown', (e) => { const x = at(e.clientX, e.clientY); skip = false; d = x && !x.k ? { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, on: !eat.has(x.i), id: e.pointerId, go: false } : null; });
  grid.addEventListener('pointermove', (e) => {
    if (!d || e.pointerId !== d.id) return;
    const dx = Math.abs(e.clientX - d.x0), dy = Math.abs(e.clientY - d.y0);
    if (!d.go) { if (dx < 12 || dx < dy) return; d.go = skip = true; grid.setPointerCapture(d.id); haptic(); const q = at(d.x0, d.y0); if (set(q, d.on)) { look(q); foot(); } raf = requestAnimationFrame(roll); }
    sweep(e.clientX, e.clientY);
  });
  const end = () => { d = null; cancelAnimationFrame(raf); };
  grid.addEventListener('pointerup', end); grid.addEventListener('pointercancel', end);

  const close = () => { node.classList.add('out'); setTimeout(() => node.remove(), 200); };
  node.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || node.classList.contains('out')) return;
    const D = b.dataset;
    if (D.i) { if (skip) { skip = false; return; } const x = L.find((q) => q.i === +D.i); audio.tap(); set(x, !eat.has(x.i)); look(x); foot(); }
    else if (D.keep) { audio.tap(); n = W.keep = +D.keep; persist(); pick(); L.forEach(paint); info(); foot(); box.scrollTop = 0; }
    else if (D.lock !== undefined) { audio.tap(); cur.k = cur.k ? 0 : 1; if (cur.k) eat.delete(cur.i); persist(); paint(cur); info(); foot(); }
    else if (D.go !== undefined) { audio.select(); haptic(); const P = L.filter((x) => eat.has(x.i)); close(); done(P); }
    else if (D.x !== undefined) { audio.tap(); close(); }
  });
  $('#screens').append(node);
  // 順位は、画面が出てから付ける
  setTimeout(() => {
    if (!node.isConnected) return;
    L = rankedFood();
    cur = L[0] || null; pick(); draw();
  }, 40);
  return node;
}
