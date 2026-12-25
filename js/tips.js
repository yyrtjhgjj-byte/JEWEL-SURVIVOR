// =====================================================================
//  照らす説明：ゲームを止めて、いま話しているものだけを照らし、上か下の板で短く説明する。1 つにつき 1 回だけ（save.seen.tips）。
//  枠と板は spot（第5章のチュートリアル nest-tut.js も使う）。ランの中の説明は RUN の一覧に、条件・照らす所・文をまとめて書く
// =====================================================================
import { audio } from './audio.js';
import { save, persist } from './save.js';
import { WEAPONS, WEAPON_MAX, MAX_WEAPONS, MAX_CHARMS } from './data.js';
import { BREAK_TIME } from './game.js';

const Q = (s) => document.querySelector(s);
const seen = () => save.seen.tips || (save.seen.tips = {});

// 世界の座標 → 画面の座標
export function toScreen(g, x, y, r) {
  const c = g.cam || g.player, z = g.zoom * (g.camK || 1);
  const sx = (x - c.x) * z + g.W / 2, sy = (y - c.y) * z + g.H / 2;
  return { x: sx - r * z, y: sy - r * z, w: r * 2 * z, h: r * 2 * z };
}
export const boxOf = (n, px = 0, py = px) => { const b = n.getBoundingClientRect(); return { x: b.left - px, y: b.top - py, w: b.width + px * 2, h: b.height + py * 2 }; };

// 文は文節で折り返す（ひらがなの続きのあとと、句読点のあと。板の p は keep-all）
const fold = (h) => h.replace(/([ぁ-ゖ]+)(?=(?:<\/?b[^>]*>)*[^ぁ-ゖー、。，．」』）)\s・…—<])/g, '$1<wbr>');
// rect（画面の座標）を照らして説明の板を出し、押したら閉じて then を呼ぶ
export function spot(rect, title, body, btn, then) {
  const H = innerHeight;
  const node = document.createElement('div');
  node.className = 'nt screen';
  node.innerHTML = `<div class="nt-hole" style="left:${rect.x}px;top:${rect.y}px;width:${rect.w}px;height:${rect.h}px"></div>
    <div class="nt-card"><h2>${title}</h2>${fold(body)}<button class="btn primary">${btn}</button></div>`;
  Q('#screens').appendChild(node);
  // 板は、照らした所の上か下の空いている方へ置く。どちらにも足りなければ広い方へ寄せ、画面の外へは出さない（少し重なる）
  const card = node.querySelector('.nt-card'), pb = Q('#pausebtn'), lo = 8 + (pb ? Math.max(0, pb.getBoundingClientRect().top - 24) : 0), hi = H - 16;
  card.style.maxHeight = `${hi - lo}px`;
  const ch = card.offsetHeight, up = rect.y - 22 - lo, dn = hi - (rect.y + rect.h + 22), want = rect.y + rect.h / 2 < H * 0.5;
  const below = (want ? dn : up) >= ch ? want : (want ? up : dn) >= ch ? !want : dn > up;
  card.style.top = `${Math.max(lo, Math.min(hi - ch, below ? rect.y + rect.h + 22 : rect.y - 22 - ch))}px`;
  const b = node.querySelector('button');
  b.style.pointerEvents = 'none';
  setTimeout(() => { b.style.pointerEvents = ''; }, 450);
  audio.select();
  b.onclick = () => { audio.tap(); node.remove(); then(); };
}

// ---------------------------------------------------------------- ランの中の説明
// 説明どうしの間（秒）。続けて止まると、遊びが切れる
const GAP = 20;
// 画面の中（計器に隠れない所）に全部入っているか
const inside = (g, r) => r.x > 6 && r.x + r.w < g.W - 6 && r.y > 108 && r.y + r.h < g.H - 20;
const seat = (g, e, r, top = 0) => { const q = toScreen(g, e.x, e.y, r), t = top * g.zoom; q.y -= t; q.h += t; return inside(g, q) ? q : null; };
const mouse = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

// when：照らす所（画面の四角）を返したら出す。null なら待つ ／ boss：ボスと戦っている間にも出す ／ now：前の説明からの間を空けない
const RUN = {
  move: {
    now: true, t: '移動と攻撃',
    when: (g) => (g.clock > 1 ? toScreen(g, g.player.x, g.player.y, 34) : null),
    b: () => `<p>画面のどこでも、<b>ドラッグした方へ動く</b>${mouse() ? '（WASD・矢印キーでも動く）' : ''}。</p><p>攻撃は自動。敵に触れると HP が減る。</p>`,
  },
  elite: {
    t: 'エリート',
    when: (g) => { const e = g.enemies.find((q) => q.alive && q.elite && !q.boss && seat(g, q, q.r + 10, 8)); return e ? seat(g, e, e.r + 10, 8) : null; },
    b: () => '<p>金色に光る、硬い敵。倒すと<b>宝箱</b>を落とす。</p><p>宝箱を拾うと、持っている装備がまとめて強くなる。</p>',
  },
  thief: {
    t: 'ジュエルシーフ',
    when: (g) => { const e = g.enemies.find((q) => q.alive && q.ai === 'thief' && seat(g, q, q.r + 14, 30)); return e ? seat(g, e, e.r + 14, 30) : null; },
    b: () => '<p>頭の上の<b>白い線</b>がなくなると逃げる。</p><p>その前に倒すと、原石や宝箱を落とす。</p>',
  },
  // 進化の相方のチャームがそろって、左上の枠が金色になったとき
  evolve: {
    t: '進化',
    when: (g) => { const i = g.stone ? -1 : g.weapons.findIndex((w) => !w.evolved && WEAPONS[w.id].evo.with && g.evoReady(w)), n = i < 0 ? null : document.querySelectorAll('#slots .slotico')[i]; return n && n.classList.contains('evok') ? boxOf(n, 6) : null; },
    b: () => `<p>金色の枠は、進化に必要なチャームを持っている印。</p><p><b>LV ${WEAPON_MAX}</b> まで上げると、レベルアップのカードか宝箱で<b>進化</b>する。</p>`,
  },
  // 最初のボスが出て、名前の字が消えたころ
  break: {
    boss: true, now: true, t: 'ブレイク',
    when: (g) => {
      const e = g.boss;
      if (!e || !e.alive || g.duel || e.noBreak || e.breakT > 0 || Q('#bossbar').classList.contains('hidden')) return null;
      const a = boxOf(Q('#bossbar .btrack')), z = boxOf(Q('#bossbar .bbreak'));
      return { x: a.x - 8, y: a.y - 6, w: a.w + 16, h: z.y + z.h - a.y + 12 };
    },
    b: () => `<p>HP の下の細いゲージは、攻撃を当てるとたまる。<b>近くで戦うほど速い</b>。</p><p>満タンで <b>BREAK</b>。${BREAK_TIME} 秒間動けなくなり、ダメージが <b>2 倍</b>になる。</p>`,
  },
  fever: {
    t: 'フィーバー',
    when: (g) => (!g.rush && g.feverT <= 0 && g.feverGauge > g.feverNeed * 0.4 ? boxOf(Q('#feverwrap'), 8, 8) : null),
    b: (g) => `<p>敵を倒すとたまるゲージ。</p><p>満タンになると ${10 + g.stats.feverUp} 秒間、<b>ダメージ 1.5 倍・経験値 2 倍</b>になる。</p>`,
  },
  // ステージの仕掛けの予告（ボスの技は、持ち主がいるので数えない）
  warn: {
    t: '予告',
    when: (g) => { const w = g.warns.find((q) => !q.owner && q.t < q.T * 0.4 && inside(g, toScreen(g, q.x, q.y, q.r + 6))); return w ? toScreen(g, w.x, w.y, w.r + 6) : null; },
    b: () => '<p>光った所に攻撃が来る。円の中が埋まる前に、<b>外へ出る</b>。</p>',
  },
};
// レベルアップの画面の説明（カードを照らす）
const CARD = {
  level: { t: 'レベルアップ', when: () => 0, b: () => `<p>この中から <b>1 枚</b>選ぶ。ウェポンは ${MAX_WEAPONS} つ、チャームは ${MAX_CHARMS} つまで持てる。</p><p>持っているものを選ぶと、レベルが上がる。</p>` },
  limit: { t: 'リミットブレイク', when: (cs) => cs.findIndex((c) => c.type === 'lb' || c.type === 'plb'), b: () => '<p>最大レベルの装備を、さらに強くするカード。選ぶたびに<b>重ねて</b>伸びる。</p>' },
};

// 説明を出すランか。自動のテストと、成績を残さないラン（トレーニング・第5章のチュートリアル）では出さない
const on = (g) => !g.bot && !g.noRender && !g.noTips && !g.free;
// 毎コマ呼ぶ（中身は 0.2 秒ごと）。出したら true
export function stepTips(g, dt) {
  g.tipT = (g.tipT || 0) - dt;
  if (g.tipT > 0 || !on(g) || g.state !== 'play' || g.modalQueue.length || g.duel || g.won() || g.pendingClear) return false;
  g.tipT = 0.2;
  // 第5章の箱の説明の途中
  if (g.stage.count && g.hazards.s.tut < 99) return false;
  // 大きな文字や実績の知らせが出ている間は待つ（照らした所や板に重なる）
  const busy = Q('#banners').children.length + Q('#toasts').children.length > 0;
  const S = seen(), fight = g.fighting(), rest = g.clock - (g.tipAt ?? -GAP) >= GAP;
  for (const id in RUN) {
    const o = RUN[id];
    if (S[id] || (fight && !o.boss) || (!rest && !o.now) || (busy && id !== 'move')) continue;
    const r = o.when(g);
    if (!r) continue;
    S[id] = true;
    persist();
    g.state = 'modal';
    g.input.x = g.input.y = 0;
    g.stillDrawn = false;
    if (id === 'move') Q('#movehint').classList.add('hidden');
    spot(r, o.t, o.b(g), 'OK', () => {
      if (g.state === 'over') return;
      g.tipAt = g.clock;
      g.state = 'play';
      g.player.iT = Math.max(g.player.iT, 1);
    });
    return true;
  }
  return false;
}
// レベルアップの画面を開いたとき。カードが出そろってから照らす
export function cardTip(g, node, cards) {
  const S = seen(), id = on(g) ? Object.keys(CARD).find((k) => !S[k] && CARD[k].when(cards) >= 0) : null;
  if (!id) return;
  setTimeout(() => {
    const c = node.querySelectorAll('#cards .card')[CARD[id].when(cards)];
    if (!node.isConnected || !c || S[id]) return;
    // 滑り込む動きの途中なら終わらせてから、場所を測る
    node.querySelectorAll('.card').forEach((q) => q.getAnimations().forEach((a) => a.finish()));
    S[id] = true;
    persist();
    spot(boxOf(c, 5), CARD[id].t, CARD[id].b(g), 'OK', () => { g.tipAt = g.clock; });
  }, 440);
}

// ---------------------------------------------------------------- 見た印
// 前から遊んでいたセーブ：もう知っている説明は見たことにする（ランの途中で続けて止まらないように）
export function tipsKnown(s) { s.seen.tips = { ...(s.seen.tips || {}), ...Object.fromEntries([...Object.keys(RUN), ...Object.keys(CARD)].map((k) => [k, true])) }; }
// 設定の「もう一度見る」：第5章の説明も含めて、次に出会ったときからまた出す
export function tipsAgain() {
  save.seen.tips = {};
  save.seen.nestTut = save.seen.trioTip = save.seen.pairTip = false;
  persist();
}
