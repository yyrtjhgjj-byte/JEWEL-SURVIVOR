// =====================================================================
//  お通しの竜（第5章の最初のステージ）のチュートリアル：ゲームを止めて、いま話しているものだけを照らして説明する。
//  最後まで見たら、次からは出ない（save.seen.nestTut）。第5章のチュートリアルのステージ（stage.tut）では毎回出て、見たことにはしない
//  残り時間 → 瓦礫 →（掘る）→ 金の宝箱 →（開ける）→ 残り時間の使い方
// =====================================================================
import { TAU } from './util.js';
import { audio } from './audio.js';
import { save } from './save.js';

const Q = (s) => document.querySelector(s);
// tut：0 残り時間と瓦礫 → 1 掘る → 2 開ける → 99 終わり
export function tutStart(h) {
  // 川の竜（箱が 3 つずつ）では、箱のそろえ方だけを初回に話す
  if (h.g.stage.trio) { h.s.tut = 99; h.s.trioTip = !save.seen.trioTip; return; }
  if (h.g.stage.pair) { h.s.tut = 99; h.s.pairTip = !save.seen.pairTip; return; }
  h.s.tut = save.seen.nestTut && !h.g.stage.tut ? 99 : 0;
}
// 世界の座標 → 画面の座標
function toScreen(g, x, y, r) {
  const c = g.cam || g.player, z = g.zoom * (g.camK || 1);
  const sx = (x - c.x) * z + g.W / 2, sy = (y - c.y) * z + g.H / 2;
  return { x: sx - r * z, y: sy - r * z, w: r * 2 * z, h: r * 2 * z };
}
const timerRect = () => { const b = Q('#timer').getBoundingClientRect(); return { x: b.left - 14, y: b.top - 6, w: b.width + 28, h: b.height + 12 }; };

function tip(g, rect, title, body, btn, next, after) {
  g.state = 'modal';
  guide('');
  g.input.x = g.input.y = 0;
  g.stillDrawn = false;
  const H = innerHeight;
  const node = document.createElement('div');
  node.className = 'nt screen';
  node.innerHTML = `<div class="nt-hole" style="left:${rect.x}px;top:${rect.y}px;width:${rect.w}px;height:${rect.h}px"></div>
    <div class="nt-card"><h2>${title}</h2>${body}<button class="btn primary">${btn}</button></div>`;
  Q('#screens').appendChild(node);
  // 説明は、照らした所の上か下の空いている方へ置く。どちらにも足りなければ広い方へ寄せ、画面の外へは出さない（少し重なる）
  const card = node.querySelector('.nt-card'), pb = Q('#pausebtn'), lo = 8 + (pb ? Math.max(0, pb.getBoundingClientRect().top - 24) : 0), hi = H - 16;
  card.style.maxHeight = `${hi - lo}px`;
  const ch = card.offsetHeight, up = rect.y - 22 - lo, dn = hi - (rect.y + rect.h + 22), want = rect.y + rect.h / 2 < H * 0.5;
  const below = (want ? dn : up) >= ch ? want : (want ? up : dn) >= ch ? !want : dn > up;
  card.style.top = `${Math.max(lo, Math.min(hi - ch, below ? rect.y + rect.h + 22 : rect.y - 22 - ch))}px`;
  const b = node.querySelector('button');
  b.style.pointerEvents = 'none';
  setTimeout(() => { b.style.pointerEvents = ''; }, 450);
  audio.select();
  b.onclick = () => {
    audio.tap();
    node.remove();
    if (g.state === 'over') return;
    if (next) { next(); return; }
    if (after) guide(after);
    g.state = 'play';
    g.player.iT = Math.max(g.player.iT, 1);
  };
}
function guide(text) {
  let n = Q('#ntguide');
  if (!text) { if (n) n.remove(); return; }
  if (!n) { n = document.createElement('div'); n.id = 'ntguide'; Q('#app').appendChild(n); }
  n.textContent = text;
}

export function tutStep(h, dt) {
  const s = h.s, g = h.g, p = g.player;
  if (s.trioTip) {
    s.tutHold = s.boxes.length > 0;
    if (g.bot || g.noRender) { s.trioTip = s.tutHold = false; return; }
    if (s.boxes.length < 3 || s.boxes.some((b) => b.t < 0.6)) return;
    s.trioTip = s.tutHold = false;
    save.seen.trioTip = true;
    // 3 つの箱と、上の秒数がちょうど入る枠
    const at = s.boxes.slice(-3).map((b) => toScreen(g, b.x, b.y, 0)), z = g.zoom, x0 = Math.min(...at.map((q) => q.x)) - 38 * z, x1 = Math.max(...at.map((q) => q.x)) + 38 * z, y0 = Math.min(...at.map((q) => q.y)) - 54 * z, y1 = Math.max(...at.map((q) => q.y)) + 34 * z;
    tip(g, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, '3 つの宝箱', '<p>開けるかどうかは、1 つずつ選べる。開けるたびに残り時間が飛ぶ。</p><p>同じ 3 つの中身が <b>2 つそろう</b>と、その中身を<b>もう 1 回</b>もらえる。<b>3 つそろう</b>と <b>JACKPOT</b>。</p>', '開ける');
    return;
  }
  if (s.pairTip) {
    s.tutHold = s.boxes.length > 0;
    if (g.bot || g.noRender) { s.pairTip = s.tutHold = false; return; }
    if (s.boxes.length < 2 || s.boxes.some((b) => !b.pick || !b.pick.done)) return;
    s.pairTip = s.tutHold = false;
    save.seen.pairTip = true;
    // 2 つの箱と、上の中身・秒数がちょうど入る枠
    const at = s.boxes.slice(-2).map((b) => toScreen(g, b.x, b.y, 0)), z = g.zoom, x0 = Math.min(...at.map((q) => q.x)) - 58 * z, x1 = Math.max(...at.map((q) => q.x)) + 58 * z, y0 = Math.min(...at.map((q) => q.y)) - 86 * z, y1 = Math.max(...at.map((q) => q.y)) + 34 * z;
    tip(g, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, '2 つの宝箱', '<p>開けられるのは<b>片方だけ</b>。開けると、もう片方は川に流される。</p><p>開けずに、次の瓦礫を掘ってもいい。</p>', '始める');
    return;
  }
  if (s.tut > 3) return;
  // 自動のテスト
  if (g.bot || g.noRender) { s.tut = 99; return; }
  if (s.tut === 0) {
    if (!s.tutRub) {
      // すぐ近くに瓦礫を 1 つ置く（重なるものはどける）
      const x = p.x, y = p.y - Math.min(170, g.viewH * 0.22);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const c = h.chunk(Math.floor(x / 360) + i, Math.floor(y / 360) + j); for (let k = c.length - 1; k >= 0; k--) if (Math.hypot(c[k].x - x, c[k].y - y) < 150) c.splice(k, 1); }
      s.tutRub = { kind: 'rub', x, y, r: 56, v: 0, dig: 0, done: false };
      h.chunk(Math.floor(x / 360), Math.floor(y / 360)).push(s.tutRub);
    }
    if (g.clock < 1.6) return;
    const o = s.tutRub;
    const hint = Q('#movehint');
    if (hint) hint.classList.add('hidden');
    s.tut = 1;
    tip(g, timerRect(), '残り時間', '<p>3 分から減っていく。</p><p>0 になると<b>竜</b>が来て、囲いの中で一対一の戦いになる。それまでに強くなっておく。</p>', '次へ', () => {
      tip(g, toScreen(g, o.x, o.y, 66), '瓦礫', '<p>上に<b>約 2 秒</b>とどまると崩れて、<b>金の宝箱</b>が飛び出す。</p><p>途中で離れると、掘った分は少しずつ戻る。</p>', '掘ってみる', null, '瓦礫の上にとどまる');
    });
    return;
  }
  if (s.tut === 1) {
    s.aim = s.tutRub.done ? null : { x: s.tutRub.x, y: s.tutRub.y - 50 };
    const b = s.boxes[0];
    s.tutHold = !!b;
    if (!b || b.t < 0.6) return;
    s.tut = 2;
    s.tutHold = false;
    tip(g, toScreen(g, b.x, b.y - 8, 58), '金の宝箱', '<p>触れると開く。中身は<b>運しだい</b>で、全部のウェポンが進化することもある。</p><p>代わりに、箱の上の秒数だけ<b>残り時間が飛ぶ</b>。飛ぶ秒数は、開けるたびに増える。</p>', '次へ', null, '金の宝箱に触れる');
    return;
  }
  if (s.tut === 2) {
    const b = s.boxes[0];
    s.aim = b ? { x: b.x, y: b.y - 58 } : null;
    if (s.opens > 0) { guide(''); s.aim = null; }
    if (!s.opens || s.reel || s.reels.length || s.skip > 0) return;
    s.tut = 99;
    if (!g.stage.tut) save.seen.nestTut = true;
    tip(g, timerRect(), '開けるか、開けないか', '<p>瓦礫はあちこちにある。たくさん開けて早く竜を呼んでも、開けずに時間いっぱい育ててもいい。</p>' + (g.stage.tut ? '<p>ここでは雑魚も竜も出ない。残り時間が 0 になると終わる。</p>' : '')
      // オートコレクトを持っていれば入れ方を、まだなら買える場所を添える
      + (g.stats.autoPick > 0 ? '<p>強化が次々に来るので、<b class="nw">オートコレクト推奨</b>。レベルアップの画面の AUTO で ON になる。</p>' : '<p>強化が次々に来るので、<b class="nw">オートコレクト推奨</b>（上位工房で解放）。</p>'), '始める');
  }
}
// 次に向かう所の上で弾む矢印。画面の外なら縁に出す
export function tutDraw(h, ctx) {
  const s = h.s, g = h.g;
  if (!s.aim) { if (g.duel) guide(''); return; }
  const p = g.player, hw = g.viewW / 2 - 26, hh = g.viewH / 2 - 120, dx = s.aim.x - p.x, dy = s.aim.y - p.y;
  const k = Math.min(1, hw / Math.max(1, Math.abs(dx)), hh / Math.max(1, Math.abs(dy))), y = Math.sin(h.t * 7) * 5;
  ctx.save();
  ctx.translate(p.x + dx * k, p.y + dy * k);
  if (k < 1) ctx.rotate(Math.atan2(dy, dx) - Math.PI / 2);
  ctx.translate(0, y - 14);
  ctx.beginPath(); ctx.moveTo(0, 13); ctx.lineTo(-13, -6); ctx.lineTo(0, -1); ctx.lineTo(13, -6); ctx.closePath();
  ctx.lineJoin = 'round'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,0.8)'; ctx.stroke();
  ctx.fillStyle = '#ffd24a'; ctx.fill();
  ctx.restore();
}
