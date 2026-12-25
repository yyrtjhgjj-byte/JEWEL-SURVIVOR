// =====================================================================
//  照らす説明：ゲームを止めて、いま話しているものだけを照らし、上か下の板で短く説明する。1 つにつき 1 回だけ（save.seen.tips）。
//  枠と板は spot（第5章のチュートリアル nest-tut.js も使う）。ランの中の説明は RUN の一覧に、条件・照らす所・文をまとめて書く
// =====================================================================
import { audio } from './audio.js';
import { save, persist } from './save.js';
import { WEAPONS, WEAPON_MAX, MAX_WEAPONS, MAX_CHARMS } from './data.js';
import { STAGES } from './stages.js';
import { BREAK_TIME } from './game.js';

// 自動のテストでは出さない（URL に tips を付けると出る。docs/test.md）
const AUTO = navigator.webdriver && !new URLSearchParams(location.search).has('tips');
const Q = (s) => document.querySelector(s);
const seen = () => save.seen.tips || (save.seen.tips = {});

// 世界の座標 → 画面の座標
export function toScreen(g, x, y, r) {
  const c = g.cam || g.player, z = g.zoom * (g.camK || 1);
  const sx = (x - c.x) * z + g.W / 2, sy = (y - c.y) * z + g.H / 2;
  return { x: sx - r * z, y: sy - r * z, w: r * 2 * z, h: r * 2 * z };
}
export const boxOf = (n, px = 0, py = px) => { const b = n.getBoundingClientRect(); return { x: b.left - px, y: b.top - py, w: b.width + px * 2, h: b.height + py * 2 }; };

// 文は文節で折り返す（ひらがなの続きのあとと、句読点のあと。板の p は keep-all）。数字と単位の間では折らない
const fold = (h) => h.replace(/(\d|LV) (?=\S)/g, '$1\u00a0').replace(/([ぁ-ゖ]+)(?=(?:<\/?b[^>]*>)*[^ぁ-ゖー、。，．」』）)\s・…—<])/g, '$1<wbr>');
// rect（画面の座標）を照らして説明の板を出し、押したら閉じて then を呼ぶ
export function spot(rect, title, body, btn, then, color = '') {
  const H = innerHeight;
  const node = document.createElement('div');
  node.className = 'nt screen';
  if (color) { node.style.setProperty('--nt', color); node.style.setProperty('--acc', color); }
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
// list の中で、いちばん近くて画面に全部入っているもの。r は照らす半径（省くと、そのものの半径）、top は上に足す分
const near = (g, list, r = 0, top = 0) => {
  const p = g.player, L = list.filter(Boolean).sort((a, b) => (a.x - p.x) ** 2 + (a.y - p.y) ** 2 - (b.x - p.x) ** 2 - (b.y - p.y) ** 2);
  for (const o of L) { const q = seat(g, o, r || o.r + 8, top); if (q) return q; }
  return null;
};
// いくつかの点をまとめて囲む四角
const group = (g, list, r) => {
  const Q4 = list.map((o) => toScreen(g, o.x, o.y, r)), x = Math.min(...Q4.map((q) => q.x)), y = Math.min(...Q4.map((q) => q.y));
  const q = { x, y, w: Math.max(...Q4.map((a) => a.x + a.w)) - x, h: Math.max(...Q4.map((a) => a.y + a.h)) - y };
  // 大きすぎると板に重なるので、画面の 4 割まで
  return inside(g, q) && q.h < g.H * 0.4 ? q : null;
};
// 地形（いつもある仕掛け）のうち、画面のあたりにあるもの
const land = (g) => g.hazards.inView(g.player.x, g.player.y, []);
const mouse = () => matchMedia('(hover: hover) and (pointer: fine)').matches;

// when：照らす所（画面の四角）を返したら出す。null なら待つ ／ boss：ボスと戦っている間にも出す ／ now：前の説明からの間を空けない
// kind：そのギミックのステージだけ ／ quick：すぐ消える場面なので、大きな文字が出ていても（消して）出す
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
  // ---- ステージの仕掛け（1 つのステージに 1 つ。使うと得するもの）
  bubbles: {
    kind: 'bubbles', t: '泡の噴出口',
    when: (g) => near(g, land(g), 0, 30),
    b: () => '<p>乗ると、少しの間<b>速く泳げる</b>。その間は渦にも引き込まれない。</p>',
  },
  portals: {
    kind: 'portals', t: '歪んだ門',
    when: (g) => near(g, land(g), 44),
    b: () => '<p>入ると、矢印の先の<b>離れた所へ出る</b>。出た所の雑魚は弾き飛ばす。</p>',
  },
  teatime: {
    kind: 'teatime', t: 'お茶会の席',
    when: (g) => near(g, land(g).filter((o) => o.cd <= 0)),
    b: () => '<p>中に <b>3 秒</b>いると、10 秒間、回復しながら攻撃力が上がる。</p>',
  },
  blackstars: {
    kind: 'blackstars', t: '黄の印',
    when: (g) => near(g, g.hazards.s.signs, 44),
    b: () => '<p>踏むと、まわりの雑魚がしばらく<b>逃げ惑う</b>。夜の間だけ現れる。</p><p>夜は敵が増えるが、経験値は 2 倍。</p>',
  },
  meteor: {
    kind: 'meteor', t: 'モノリス',
    when: (g) => near(g, [g.hazards.s.mono], 34, 24),
    b: () => '<p>触れると 15 秒間、<b>攻撃力・攻撃速度・移動速度</b>が上がる。</p><p>画面の外にあるときは、端に矢印が出る。</p>',
  },
  chaos: {
    kind: 'chaos', t: '混沌の泡',
    when: (g) => near(g, land(g).filter((o) => !o.popped), 32),
    b: () => '<p>触れると弾けて、<b>アイテム</b>が 1 つ出る。</p>',
  },
  whirl: {
    kind: 'whirl', t: 'つむじ風',
    when: (g) => near(g, g.hazards.s.whirls.filter((w) => w.t > 0.8 && w.t < w.T - 4), 64, 24),
    b: () => '<p>乗ると、少しの間<b>速く走れる</b>。</p><p>雑魚を巻き上げ、経験値も集めてくれる。</p>',
  },
  flood: {
    kind: 'flood', quick: true, t: '鉄砲水',
    when: (g) => { const w = g.hazards.s.wave; return w && w.t < 0.8 ? near(g, land(g), 0, 6) : null; },
    b: () => '<p>光っている側から大波が来る。<b>大岩の反対側</b>に隠れると流されない。</p>',
  },
  cauldron: {
    kind: 'cauldron', t: '鼎',
    when: (g) => near(g, land(g).filter((o) => o.store > 0 && o.cd <= 0), 34, 10),
    b: () => '<p>近くの経験値を吸い込んでためる。触れると、<b>1.5 倍</b>にして吐き出す。</p>',
  },
  dance: {
    kind: 'dance', t: '舞の輪',
    when: (g) => near(g, g.hazards.s.rings, 88),
    b: () => '<p>中にいると、曲の<b>小節の頭</b>で衝撃波が出る。続けるほど強くなる。</p>',
  },
  athanor: {
    kind: 'athanor', t: '炉',
    when: (g) => near(g, land(g).filter((o) => o.cd <= 0), 34, 14),
    b: () => '<p>触れると火を噴いて、まわりの雑魚が<b>燃え尽きる</b>。</p><p>炎の中にいると自分も削られるので、すぐ離れる。</p>',
  },
  solvent: {
    kind: 'solvent', quick: true, t: '満ち潮',
    when: (g) => { const t = g.hazards.s.tide; return t && t.t < t.warn + t.T - 3 ? near(g, land(g).filter((o) => o.island)) : null; },
    b: () => '<p>潮が満ちている間は、自分の動きも遅くなる。<b>塩の島</b>の上なら遅くならない。</p>',
  },
  sieve: {
    kind: 'sieve', t: '分離の環',
    when: (g) => near(g, land(g).filter((o) => o.cd <= 0)),
    b: () => '<p>中に <b>1 秒</b>いると、雑魚を押し返し、経験値を引き寄せる。</p>',
  },
  sunmoon: {
    kind: 'sunmoon', t: '太陽と月',
    when: (g) => { const P = g.hazards.s.pair; return P ? group(g, [P.sun, P.moon], 40) || near(g, [P.sun, P.moon], 44) : null; },
    b: () => '<p>太陽のそばは攻撃力が上がり、月のそばは回復する。</p><p>体で押して <b>2 つを結ぶ</b>と、画面の敵を焼き払う。</p>',
  },
  ferment: {
    kind: 'ferment', t: '孔雀の尾',
    when: (g) => { const Z = g.hazards.s.zones; return Z.length ? group(g, Z, 52) || near(g, Z, 54) : null; },
    b: () => '<p>入ると、その色の力が 10 秒続く。<b>いくつも重ねられる</b>。</p>',
  },
  vapor: {
    kind: 'vapor', quick: true, t: '雫の雨',
    when: (g) => near(g, g.hazards.s.drops.filter((o) => o.t < 0.5)),
    b: () => '<p>円の所に雫が落ちる。浴びた雑魚は<b>凍って固まる</b>。</p><p>自分が浴びると痛いので、外へ出る。</p>',
  },
  gold: {
    kind: 'gold', t: '金の像',
    when: (g) => near(g, g.enemies.filter((e) => e.alive && e.gold), 26),
    b: () => '<p>黄金の波に触れた雑魚は、金の像になって止まる。</p><p><b>体当たりで砕く</b>と、コインと経験値が出る。</p>',
  },
};
// レベルアップの画面の説明（カードを照らす）
const CARD = {
  level: { t: 'レベルアップ', when: () => 0, b: () => `<p>この中から <b>1 枚</b>選ぶ。ウェポンは ${MAX_WEAPONS} つ、チャームは ${MAX_CHARMS} つまで持てる。</p><p>持っているものを選ぶと、レベルが上がる。</p>` },
  limit: { t: 'リミットブレイク', when: (cs) => cs.findIndex((c) => c.type === 'lb' || c.type === 'plb'), b: () => '<p>最大レベルの装備を、さらに強くするカード。選ぶたびに<b>重ねて</b>伸びる。</p>' },
};

// 説明を出すランか。自動のテストと、成績を残さないラン（トレーニング・第5章のチュートリアル）では出さない
const on = (g) => !AUTO && !g.bot && !g.noRender && !g.free;
// 毎コマ呼ぶ（中身は 0.2 秒ごと）。出したら true
export function stepTips(g, dt) {
  g.tipT = (g.tipT || 0) - dt;
  if (g.tipT > 0 || !on(g) || g.state !== 'play' || g.modalQueue.length || g.duel || g.won() || g.pendingClear) return false;
  g.tipT = 0.2;
  // 第5章の箱の説明の途中
  if (g.stage.count && g.hazards.s.tut < 99) return false;
  // 大きな文字や実績の知らせが出ている間は待つ（照らした所や板に重なる）
  const busy = Q('#banners').children.length + Q('#toasts').children.length > 0;
  const S = seen(), kind = g.stage.hazard, fight = g.fighting(), rest = g.clock - (g.tipAt ?? -GAP) >= GAP;
  for (const id in RUN) {
    const o = RUN[id];
    // ステージの仕掛けは、始まりの数秒を待つ
    if (S[id] || (o.kind && (o.kind !== kind || g.rush || g.clock < 5)) || (fight && !o.boss) || (!rest && !o.now) || (busy && !o.quick && id !== 'move')) continue;
    const r = o.when(g);
    if (!r) continue;
    S[id] = true;
    persist();
    g.state = 'modal';
    g.input.x = g.input.y = 0;
    g.stillDrawn = false;
    if (id === 'move') Q('#movehint').classList.add('hidden');
    if (o.quick) Q('#banners').innerHTML = '';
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

// ---------------------------------------------------------------- ラン以外の画面の説明
// 初めて開いた画面で、el（その画面の中の要素か、画面の四角）を順に照らす。q は pageTip に渡したもの
const PAGE = {
  workshop: [{ el: '#list .lrow', t: '工房', b: '<p>コインで強くする。<b>すべてのラン</b>に効く。</p><p>使ったコインは、いつでも全額戻せる。</p>' }],
  masterworks: [{ el: '#list .lrow', t: '上位工房', b: '<p>始めのレベルアップや選択肢の追加など、<b>ランの遊び方が変わる</b>強化。</p><p>最大まで上げると、<span class="nw">ON／OFF</span> を切り替えられる。</p>' }],
  mining: [{ el: '#gbtns', t: '採掘', b: '<p>コインで<b>原石</b>を掘る。まとめて掘るほど安くなる。</p><p>原石は「研磨」で宝石になる。</p>' }],
  exchange: [{ el: '#xl .exch-row', t: '交換所', b: '<p>採掘でたまる<b>ジェムダスト</b>を、原石と交換する。</p><p>指定原石は、欲しい宝石を選べる。</p>' }],
  beasts: [{ el: (n) => n.querySelector('.beast-cell.ready') || n.querySelector('.beast-cell'), t: '百獣', b: '<p>同じ宝石を使って<b>召喚・強化</b>する。ボーナスはすべてのランに効く。</p><p>宝石を使っても、練度は下がらない。</p>' }],
  // 見出しと、上の 2 段（全部だと板を置く場所がない）
  rush: [{ el: (n) => [n.querySelector('#opts .rp-head'), ...[...n.querySelectorAll('#opts .rush-pick .rp')].slice(0, 8)], t: 'BOSS モード', b: `<p>ウェポン ${MAX_WEAPONS} つとチャーム ${MAX_CHARMS} つを選んで、<b>ボスだけ</b>と続けて戦う。</p><p>LV 1 から始まり、倒すたびに宝箱で育つ。</p>` }],
  train: [{ el: '#opts .tr-row', t: 'トレーニング', b: '<p>装備・LV・進化を自由に決めて、<b>威力を試せる</b>。</p><p>自機は倒れない。報酬や記録は付かない。</p>' }],
  auction: [
    { el: '.cat-lot.cur', t: '今の品', b: '<p>1 回の開催で 3 品が順に出る。<b>予想</b>は、落札される値段の目安。</p>' },
    { el: '.seats', t: 'ライバル', b: '<p>予算は開催ごとに決まっていて、落札するたびに減る。先の品で使わせると、<b>あとの品が安くなる</b>。</p><p>見送った品は、ライバルのものになる。</p>' },
  ],
  bid: [{ el: '#ab', t: '競り', b: '<p>入札すると、ハンマーの時間が戻る。<b>時間が切れたときの最高額</b>で落札。</p><p>大きく競り上げると、ライバルが降りることがある。</p>' }],
  gear: [
    { el: '.gw-slot.ring', t: '台座', b: '<p>押すと、着けるものを選べる。3 つの効果を<b>足し合わせて</b>、すべてのランに効く。</p>' },
    { el: '#gwpool', t: '泉', b: '<p>押すと、要らないものを投げ込める。投げるほど<b>泉の恵み</b>が増えて、レアなものが出やすくなる。</p>' },
  ],
  biz: [
    { el: '#bxmap', t: '地図', b: '<p><b>タップ</b>すると、会社の資金が少し入る。まずは鉱山を開く分をためる。</p>' },
    { el: '#bxdeck .bx-card', t: '鉱山', b: '<p>資金で開いて、強くする。アプリを<b>閉じている間も稼ぐ</b>。</p><p>開くときに、磨いてもらう工場を選ぶ。</p>' },
    { el: '.bx-tabs [data-tab="net"]', t: '市場・航路', b: '<p>都市に直営店を出すと、1 店ごとに<b>会社全体の稼ぎが掛け算で</b>増える。</p>' },
  ],
  bizfin: [{ el: '#bxdeck > *', t: '財務・名石', b: '<p>会社の資金を、<b>配当でコイン</b>に換える。</p><p>掘り当てた名石も、ここで磨く。</p>' }],
  bizipo: [{ el: '#bxdeck > *', t: '上場', b: '<p>会社を最初からやり直す代わりに、稼ぎに応じて <b>★</b> をもらう。</p><p>★ 1 つにつき、全体の稼ぎが 5% 増える。</p>' }],
  polish: [{ el: (n) => n.querySelector('.rough-row:not(.off)') || n.querySelector('.rough-row'), t: '研磨', b: '<p><b>研磨</b>は自分の手で磨く。うまいほど品質が上がる。</p><p><b>自動</b>はまとめて磨く。品質は C か B になる。</p>' }],
  // 研磨のミニゲーム（始める前）。q.band は光っている面の四角、q.grade は品質が付くとき
  cut: [
    { el: (n, q) => q.band(), t: '磨く面', b: '<p>針が<b>光っている面</b>に重なった瞬間にタップする。</p><p>真ん中の白い帯ほど、高い評価になる。</p>' },
    { el: (n, q) => (q.grade ? n.querySelector('.facets') : null), t: '面の数', b: '<p>この数だけくり返すと完成。平均の出来で<b>品質</b>が決まる。</p>' },
  ],
  // 研磨の練習の 2 面目
  cut2: [{ el: (n, q) => q.band(), t: '次の面', b: '<p>次からは針が<b>止まらない</b>。重なった瞬間にタップする。</p>' }],
};
// 画面 node を初めて開いたときに呼ぶ。出し終わったら（出すものがなければすぐ）done。force：見たあとでも出す
export function pageTip(node, id, { q = {}, done: after = null, force = false } = {}) {
  const done = after || (() => {}), wantDone = !!after;
  if (AUTO || (seen()[id] && !force) || node.dataset.tip === id) { done(); return; }
  node.dataset.tip = id;
  const t0 = performance.now(), color = getComputedStyle(node).getPropertyValue('--acc').trim();
  // 要素の並び（1 つでも並びにする）か、画面の四角
  const find = (o) => { const e = typeof o.el === 'string' ? node.querySelector(o.el) : o.el(node, q), L = e instanceof Element ? [e] : e; return Array.isArray(L) ? (L[0] && L[0].offsetParent ? L : null) : L; };
  const around = (L) => { const R = L.map((x) => boxOf(x, 5)), x = Math.min(...R.map((k) => k.x)), y = Math.min(...R.map((k) => k.y)); return { x, y, w: Math.max(...R.map((k) => k.x + k.w)) - x, h: Math.max(...R.map((k) => k.y + k.h)) - y }; };
  const next = (list) => {
    if (!node.isConnected) return;
    const [o, ...rest] = list, e = o && find(o);
    if (!o) { done(); return; }
    if (!e) { next(rest); return; }
    let r = e;
    if (Array.isArray(e)) {
      r = around(e);
      // 画面の外か、板を置く場所が残らないなら、真ん中へ送ってから測る
      if (r.y < 70 || r.y + r.h > innerHeight - 90) { e[0].scrollIntoView({ block: 'center' }); r = around(e); }
      // 中で送る箱に隠れている分と、画面の外は照らさない
      let lo = 6, hi = innerHeight - 6;
      for (let k = e[0].parentElement; k && k !== document.body; k = k.parentElement) if (/auto|scroll/.test(getComputedStyle(k).overflowY)) { const c = k.getBoundingClientRect(); lo = Math.max(lo, c.top); hi = Math.min(hi, c.bottom - (k === node && node.classList.contains('has-nav') ? 60 : 0)); }
      const y = Math.max(r.y, lo), b = Math.min(r.y + r.h, hi), x = Math.max(r.x, 3), a = Math.min(r.x + r.w, innerWidth - 3);
      r = { x, y, w: a - x, h: b - y };
    }
    spot(r, o.t, o.b, rest.some(find) ? '次へ' : 'OK', () => next(rest), color);
  };
  // 画面が出そろい、解放の演出や重なったシートが無くなるまで待つ
  const wait = () => {
    if (!node.isConnected) return;
    const top = [...Q('#screens').children].filter((x) => !(x.matches('.sht-over') && !x.classList.contains('on'))).pop();
    const w = performance.now() - t0;
    // 待たせているもの（競りの時計など）があるのに重なりが消えないときは、出さずに先へ進める
    if (wantDone && w > 4000) { delete node.dataset.tip; done(); return; }
    if (w < 420 || Q('.ul') || top !== node) { setTimeout(wait, 150); return; }
    seen()[id] = true;
    persist();
    next(PAGE[id]);
  };
  setTimeout(wait, 420);
}

// ---------------------------------------------------------------- 見た印
// 前から遊んでいたセーブ：もう知っている説明は見たことにする（ランの途中で続けて止まらないように）
const know = (s, ids) => { s.seen.tips = { ...(s.seen.tips || {}), ...Object.fromEntries(ids.map((k) => [k, true])) }; };
export const tipsKnown = (s) => know(s, [...Object.keys(RUN).filter((k) => !RUN[k].kind), ...Object.keys(CARD)]);
// ステージの仕掛けは、クリアしたステージの分だけ
export const stageTipsKnown = (s) => know(s, STAGES.filter((st) => RUN[st.hazard] && RUN[st.hazard].kind && (s.stages[st.id] || {}).cleared).map((st) => st.hazard));
// ラン以外の画面：前からのセーブで、もう使っていた画面の分
export function pagesKnown(s) {
  const h = s.seen.hints || {}, ids = ['workshop', 'masterworks', 'mining', 'exchange', 'polish', 'beasts', 'auction'].filter((k) => h[k]);
  if (h.auction) ids.push('bid');
  if (s.seen.polishTut || (s.stats.polished || 0) > 0) ids.push('cut');
  if (s.biz) ids.push('biz', 'bizfin', 'bizipo');
  if (s.gear && s.gear.n > 0) ids.push('gear');
  if (Object.keys(s.bossRush || {}).length) ids.push('rush');
  if (Object.values(s.stages || {}).filter((x) => x && x.cleared).length >= 5) ids.push('train');
  know(s, ids);
}
// 設定の「もう一度見る」：第5章の説明も含めて、次に出会ったときからまた出す
export function tipsAgain() {
  save.seen.tips = {};
  save.seen.hints = {};
  save.seen.nestTut = save.seen.trioTip = save.seen.pairTip = false;
  persist();
}
