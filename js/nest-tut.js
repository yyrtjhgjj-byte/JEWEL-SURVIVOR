// =====================================================================
//  お通しの竜（第5章の最初のステージ）のチュートリアル：ゲームを止めて、いま話しているものだけを照らして説明する。
//  最後まで見たら、次からは出ない（save.seen.nestTut）。第5章のチュートリアルのステージ（stage.tut）では毎回出て、見たことにはしない
//  残り時間 → 瓦礫 →（掘る）→ 金の宝箱 →（開ける）→ 残り時間の使い方
// =====================================================================
import { save } from './save.js';
import { spot, toScreen, AUTO } from './tips.js';
import { ratStops } from './hazards5.js';

const Q = (s) => document.querySelector(s);
// tut：0 残り時間と瓦礫 → 1 掘る → 2 開ける → 99 終わり
export function tutStart(h) {
  // 川の竜（箱が 3 つずつ）では、箱のそろえ方だけを初回に話す
  if (h.g.stage.trio) { h.s.tut = 99; h.s.trioTip = !save.seen.trioTip; return; }
  if (h.g.stage.pair) { h.s.tut = 99; h.s.pairTip = !save.seen.pairTip; return; }
  if (h.g.stage.curse) { h.s.tut = 99; h.s.curseTip = !save.seen.curseTip; return; }
  if (h.g.stage.steal) { h.s.tut = 99; h.s.stealTip = !save.seen.stealTip; return; }
  if (h.g.stage.rata) { h.s.tut = 99; h.s.rataTip = !save.seen.rataTip; return; }
  if (h.g.stage.brew) { h.s.tut = 99; h.s.sakeTip = !save.seen.sakeTip; return; }
  // 七つの地：箱の仕掛けは、それぞれのステージで話してある。ここでは冠のことだけ
  if (h.g.stage.lands) { h.s.tut = 99; h.s.crownTip = !save.seen.crownTip; return; }
  h.s.tut = save.seen.nestTut && !h.g.stage.tut ? 99 : 0;
}
const timerRect = () => { const b = Q('#timer').getBoundingClientRect(); return { x: b.left - 14, y: b.top - 6, w: b.width + 28, h: b.height + 12 }; };

function tip(g, rect, title, body, btn, next, after) {
  g.state = 'modal';
  guide('');
  g.input.x = g.input.y = 0;
  g.stillDrawn = false;
  spot(rect, title, body, btn, () => {
    if (g.state === 'over') return;
    if (next) { next(); return; }
    if (after) guide(after);
    g.state = 'play';
    g.player.iT = Math.max(g.player.iT, 1);
  });
}
// 八岐の大蛇：段の終わりに落ちてくる酒樽。初めの 1 回だけ
export function vatTip(g, v) {
  if (save.seen.vatTip || g.bot || g.noRender || AUTO) return;
  save.seen.vatTip = true;
  const q = toScreen(g, v.x, v.y - 4, 78);
  tip(g, q, '酒樽', '<p><b>酒樽の近く</b>にいると、大蛇の首が樽に食いつく。</p><p>飲んだ首は眠って弱点になり、最後に剣が落ちて<b>首が落ちる</b>。</p>', '飲ませる');
}
// 赤い竜：第 1 形態の、小さい当たり判定。初めの 1 回だけ
export function stgTip(g) {
  if (save.seen.stgTip || g.bot || g.noRender || AUTO) return;
  save.seen.stgTip = true;
  tip(g, toScreen(g, g.player.x, g.player.y, 46), '弾の当たり判定', '<p>この戦いの弾は、<b>宝石のまん中の白い点</b>に触れたときだけ当たる。</p><p>弾と弾の間を、細かく動いて抜けられる。</p>', '始める');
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
    tip(g, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, '3 つの宝箱', '<p>開けるかどうかは 1 つずつ選べる。</p><p>同じ 3 つの中身が <b>2 つそろう</b>と、その中身を<b>もう 1 回</b>もらえる。<b>3 つそろう</b>と <b>JACKPOT</b>。</p>', '開ける');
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
    tip(g, { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }, '2 つの宝箱', '<p>開けられるのは<b>片方だけ</b>。開けるともう片方は川に流される。</p><p>開けずに次の瓦礫を掘ってもいい。</p>', '始める');
    return;
  }
  if (s.curseTip) {
    s.tutHold = s.boxes.length > 0;
    if (g.bot || g.noRender) { s.curseTip = s.tutHold = false; return; }
    const b = s.boxes[0];
    if (!b || b.t < 0.6) return;
    s.curseTip = s.tutHold = false;
    save.seen.curseTip = true;
    // 箱と、上の 2 行がちょうど入る枠
    const q = toScreen(g, b.x, b.y, 0), z = g.zoom;
    tip(g, { x: q.x - 52 * z, y: q.y - 74 * z, w: 104 * z, h: 108 * z }, '呪いの宝箱', '<p>中身は、同じものを <b>2 倍</b>もらえる。</p><p>代わりに、開けるたびに<b>竜が強くなる</b>（HP +10%、攻撃力 +3%）。</p>', '開ける');
    return;
  }
  if (s.rataTip) {
    if (g.bot || g.noRender) { s.rataTip = false; return; }
    const b = s.boxes.find(ratStops);
    if (!b) return;
    s.rataTip = false;
    save.seen.rataTip = true;
    const q = toScreen(g, b.rat.x, b.rat.y - 14, 0), z = g.zoom;
    tip(g, { x: q.x - 82 * z, y: q.y - 48 * z, w: 164 * z, h: 106 * z }, 'ラタトスク', '<p>宝箱をくわえて走り回るリス。<b>追いかけて触れる</b>と捕まえられて、箱が開く。</p><p>捕まえた数だけ、竜との戦いで<b>大鷲</b>が加勢する。</p>', '追いかける');
    return;
  }
  if (s.sakeTip) {
    s.tutHold = s.boxes.length > 0;
    if (g.bot || g.noRender) { s.sakeTip = s.tutHold = false; return; }
    const b = s.boxes[0];
    if (!b || b.t < 0.6) return;
    s.sakeTip = s.tutHold = false;
    save.seen.sakeTip = true;
    const q = toScreen(g, b.x, b.y, 0), z = g.zoom;
    tip(g, { x: q.x - 58 * z, y: q.y - 74 * z, w: 116 * z, h: 108 * z }, '酒樽', '<p>中身のほかに、酒がこぼれる。雑魚が集まって<b>酔いつぶれ</b>、剣でまとめて斬られる。</p><p>開けた数だけ、大蛇の首を斬ったときの<b>ダメージが増える</b>。</p>', '開ける');
    return;
  }
  // 赤い竜：初めての冠が時計の下に収まったところで
  if (s.crownTip) {
    if (g.bot || g.noRender) { s.crownTip = false; return; }
    if (!s.crowns.length || s.cr) return;
    s.crownTip = false;
    save.seen.crownTip = true;
    const b = Q('#rushlap').getBoundingClientRect();
    tip(g, { x: b.left - 14, y: b.top - 10, w: b.width + 28, h: b.height + 20 }, '竜の冠', '<p>冠の印がある瓦礫から出た箱を開けると、<b>1 つ手に入る</b>。冠は 7 つあり、瓦礫の色ごとに 1 つずつ。</p><p>奪った数だけ、<b>竜が弱くなる</b>。</p>', '閉じる');
    return;
  }
  // 番人の竜：1 つ目の林檎を取って、番人の首の予告が出たところで話す（話したあと、予告は初めからやり直す）
  if (s.stealTip) {
    if (g.bot || g.noRender) { s.stealTip = false; return; }
    const G = s.guards[0], z = g.zoom;
    if (!G || G.N[0].t < 0.3) return;
    s.stealTip = false;
    save.seen.stealTip = true;
    for (const q of G.N) q.t = 0;
    const c = toScreen(g, (G.x + p.x) / 2, (G.y + p.y) / 2, 0), w = (Math.abs(G.x - p.x) + 96) * z, l = (Math.abs(G.y - p.y) + 96) * z;
    tip(g, { x: c.x - w / 2, y: c.y - l / 2, w, h: l }, '番人の首', '<p>林檎を取ると、番人が噛みついてくる。</p><p><b>避ける</b>と、同じ木に<b>もっと良い実</b>がなる。噛まれると、その木は終わり。</p>', '閉じる');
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
    tip(g, timerRect(), '残り時間', '<p>3 分から減っていく。</p><p>0 になると<b>竜</b>が襲来する。</p>', '次へ', () => {
      tip(g, toScreen(g, o.x, o.y, 66), '瓦礫', '<p>上に<b>約 2 秒</b>留まり続けると崩れて、<b>金の宝箱</b>が飛び出す。</p>', '掘ってみる', null, '瓦礫の上に留まる');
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
    tip(g, toScreen(g, b.x, b.y - 8, 58), '金の宝箱', '<p>触れると開き、中身は<b>運次第</b>。</p><p>代わりに、箱の上の秒数だけ<b>残り時間が減る</b>。減る秒数は、開けるたびに増える。</p>', '次へ', null, '金の宝箱に触れる');
    return;
  }
  if (s.tut === 2) {
    const b = s.boxes[0];
    s.aim = b ? { x: b.x, y: b.y - 58 } : null;
    if (s.opens > 0) { guide(''); s.aim = null; }
    if (!s.opens || s.reel || s.reels.length || s.skip > 0) return;
    s.tut = 99;
    if (!g.stage.tut) save.seen.nestTut = true;
    tip(g, timerRect(), '開けるか開けないか', '<p>瓦礫はあちこちにある。たくさん開けて早く竜を呼んでも、開けずに時間いっぱい育ててもいい。</p>' + (g.stage.tut ? '<p>ここでは雑魚も竜も出ない。残り時間が 0 になると終わる。</p>' : '')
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
