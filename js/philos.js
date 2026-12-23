// =====================================================================
//  賢者の石（ラピス・フィロソフォルム）：PHILOS.span 秒ごとに、ほかのウェポンのどれかに変化するウェポン
//  変化先は袋に全ウェポンを 1 つずつ入れて順に引き、空になったら入れ直す（1 周するまで同じものは出ない）
//  石（game.js の g.weapons に入る 1 つ）が、変化先ごとの状態 Form を持ち、LOGIC を Form で動かす
// =====================================================================
import { WEAPON_IDS, PHILOS } from './data.js';
import { LOGIC, runBurst, weaponStats } from './weapons.js';
import { recalcElements } from './elements.js';
import { randi } from './util.js';

// 変化先 1 つ分の状態。レベル・進化・リミットブレイクは石のもの（weaponStats は of を見て石の倍率を掛ける）
class Form {
  constructor(id, of) { this.id = id; this.of = of; this.t = 0; }
  get level() { return this.of.level; }
  get evolved() { return this.of.evolved; }
  get lb() { return this.of.lb; }
}

// forms：変化したことのある Form（id ごと）、live：動かす Form（今のものと、変化したあとの残り）、cur：今の Form
export function stoneInit(w, bag = []) {
  w.bag = bag.filter((id) => WEAPON_IDS.includes(id));
  w.left = 0;
  w.cur = null;
  w.forms = {};
  w.live = [];
}
// 途中保存に残す袋の中身（今の変化先は戻しておき、再開したらそこから始める）
export const stoneBag = (w) => [...w.bag, ...(w.cur ? [w.cur.id] : [])];

function draw(w) {
  if (!w.bag.length) {
    w.bag = [...WEAPON_IDS];
    for (let i = w.bag.length - 1; i > 0; i--) { const j = randi(0, i); [w.bag[i], w.bag[j]] = [w.bag[j], w.bag[i]]; }
    // 袋の変わり目で同じものが続かないように
    const n = w.bag.length - 1;
    if (w.cur && w.bag[n] === w.cur.id) [w.bag[n], w.bag[0]] = [w.bag[0], w.bag[n]];
  }
  return w.bag.pop();
}

function change(g, w) {
  const old = w.cur;
  if (old) {
    old.out = g.clock;
    old.t = Infinity;
    if (old.id === 'pectolite') old.bq = [];
  }
  const id = draw(w), f = w.forms[id] || (w.forms[id] = new Form(id, w));
  // 変化した瞬間に 1 回攻撃する。前に変化したときの続き（光線の出かけ・撃ち残し・イルカ）は持ち越さない
  Object.assign(f, { t: 0, out: 0, on: false, scale: 0, bq: [], waves: [], dol: null, ft: 0, st: 0, pinch: false });
  w.cur = f;
  w.live = [...w.live.filter((x) => x !== f), f];
  f.s = weaponStats(g, f);
  recalcElements(g);
  g.fx.ring(g.player.x, g.player.y, 8, 34, 0.32, '#e8142a', 3);
}

// 変化したあとの残り：撃ちかけの弾は撃ち切り、飛んでいるもの・波・刃は最後まで動かす。体に付くもの（石・光線・光の輪・炎・満月）は消す。
// 残りが無くなったら false
function settle(g, f, dt) {
  // 念のため：いつまでも残らないように
  if (g.clock - f.out > 3) return false;
  switch (f.id) {
    case 'sapphire': case 'opal':
      f.ang += dt * (f.id === 'opal' ? 2.4 : 3.2) * f.s.speed;
      f.scale -= dt * 5;
      return f.scale > 0;
    case 'angelite': case 'rhodochrosite':
      return false;
    case 'pectolite':
      // 跳んでいる途中のイルカだけ、着水まで動かす
      f.dol = (f.dol || []).filter((d) => d.leap);
      if (f.dol.length) LOGIC.pectolite.update(g, f, f.s, dt);
      return f.dol.length > 0;
    case 'aquamarine': case 'amethyst': case 'obsidian':
      LOGIC[f.id].update(g, f, f.s, dt);
      return !!((f.bq || []).length || (f.waves || []).length || (f.shots || []).length || (f.slashes || []).length);
    default:
      runBurst(f, dt);
      return (f.bq || []).length > 0;
  }
}

// dt：実際の秒数（変化の間隔）、wdt：攻撃の秒数（秘宝・ギミックで速くなる）
export function stoneUpdate(g, w, dt, wdt) {
  w.left -= dt;
  if (!w.cur || w.left <= 0) {
    change(g, w);
    w.left = PHILOS.span;
  }
  let gone = false;
  for (const f of w.live) {
    if (f === w.cur) LOGIC[f.id].update(g, f, f.s, wdt);
    else if (!settle(g, f, wdt)) gone = f.done = true;
  }
  if (gone) w.live = w.live.filter((f) => { const k = f === w.cur || !f.done; f.done = false; return k; });
}
