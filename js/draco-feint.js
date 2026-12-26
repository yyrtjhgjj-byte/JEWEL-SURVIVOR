// =====================================================================
//  赤い竜の第 1 形態を倒したときの、偽の撃破。本物の撃破とまったく同じ流れで始まる：
//  閃光・スロー・紙吹雪・コインと経験値・アクセサリーのケース・「BOSS DEFEATED」（game.js の bossDefeated と同じ関数）→ 道中の曲に戻る
//  → 本物ならリザルトが出る 2.8 秒で曲だけが止まり、文字が出たまま、何も起きない → 倒した所に火の粉が立ちはじめる → 文字が砕けて変身（draco-scene.js）。
//  2 回目から（save.seen.dracoFeint）・BOSS モード・ENDLESS・自動プレイは、待たせずにすぐ砕ける。
//  偽物の間は g.feint があり、won() が真になる（時計が止まり、被弾せず、敵も出ない）。出した経験値・原石・ケースは飾りで、手に入らない（コインだけ本物）
// =====================================================================
import { TAU, rand, pick } from './util.js';
import { audio } from './audio.js';
import { save } from './save.js';
import { bossDrop, upgradeTier } from './atelier.js';
import { dropMoves } from './draco-moves.js';

// 本物ならリザルトが出る時刻（曲が止まる）・火の粉が立ちはじめる時刻・文字が砕けはじめるまでの秒数（初めて・2 回目から）
const CLEAR = 2.8, EMBER = 4, WAIT = [5.4, 1.3];
// 赤い竜の曲を音源に組み立てさせはじめる時刻（音の少ない所で）
const PREP = [3, 0.9];
const AWAY = 5000;

// next(sign)：文字が砕けはじめるときに呼ぶ。sign は出ていた文字の場所と大きさ（画面に対する割合）
export function feint(g, e, next) {
  const n = e.nd, x = e.x, y = e.y, d = g.duel, first = !g.rush && !g.endless && !g.bot && !save.seen.dracoFeint;
  n.c = null; dropMoves(e); d.shots = null;
  // 竜は消える（狙われないよう、遠くへ置いておく）
  Object.assign(n, { mode: 'feint', lift: 1 });
  Object.assign(e, { asleep: true, invulnT: 99, breakT: 0 });
  const F = g.feint = { t: 0, step: live };
  g.hooks.bossBar(null);
  g.fx.purify(x, y, '#ffffff', true); audio.kill();
  g.bossBlast(e);
  g.hooks.banner('BOSS DEFEATED', 'victory');
  // 文字は時間で消えるので、消えない写しに替える
  const box = document.getElementById('banners'), word = box && box.lastElementChild ? box.lastElementChild.cloneNode(true) : null;
  if (word) box.lastElementChild.replaceWith(word);
  const tier = upgradeTier(bossDrop(true, g.heat), g.stage.no, g.heat, g.stats.roughUp), had = g.pickups.length;
  if (!g.rush) g.dropPickup('rough', x, y, tier);
  for (const k of g.pickups.slice(had)) k.fake = true;
  g.bossShower(e);
  if (g.hazards.s && g.hazards.s.cases && !g.rush) for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + (i - 1) * 0.9; g.hazards.s.cases.push({ x0: x, y0: y, x1: x + Math.cos(a) * 120, y1: y + Math.sin(a) * 96, x, y, t: -0.12 * i, r: pick([1, 2, 2, 3]) }); }
  if (first) audio.playBgm(g.stage.bgm, true); else audio.stopBgm();
  g.dropShots();
  e.y = y - AWAY;

  // 飾りを片づけて、変身へ
  const end = () => {
    for (const k of g.pickups) if (k.kind === 'coin') g.coins += g.coinValue(k.value);
    g.pickups = g.pickups.filter((k) => k.kind !== 'xp' && k.kind !== 'coin' && !k.fake);
    if (g.hazards.s && g.hazards.s.cases) g.hazards.s.cases.length = 0;
    g.feint = null; g.slowT = 0; g.timeScale = 1; d.mini = 0; d.show = null;
    Object.assign(n, { mode: 'roam', lift: 0 }); e.x = x; e.y = y;
    const q = word && word.isConnected && word.getBoundingClientRect(), sign = q && q.height ? { y: (q.top + q.height / 2) / innerHeight, s: parseFloat(getComputedStyle(word).fontSize) / innerWidth } : null;
    if (word) word.remove();
    if (first) save.seen.dracoFeint = true;
    next(sign);
  };
  // 撃破のあと：ゲームは動き続ける。縮んでいた自機も元に戻る
  function live(dt) {
    F.t += dt;
    d.mini = Math.max(0, (d.mini || 0) - dt * 1.6);
    if (F.t > PREP[first ? 0 : 1] && !F.prep) { F.prep = true; audio.prepBgm('draco'); }
    if (first && F.t > CLEAR && !F.still) { F.still = true; audio.stopBgm(); }
    // 倒した所に、火の粉が 1 つ、また 1 つと立つ
    if (first && F.t > EMBER && Math.random() < dt * (3 + 16 * (F.t - EMBER))) g.fx.add(x + rand(-46, 46), y + rand(10, 40), rand(-14, 14), rand(-70, -30), rand(0.6, 1.1), rand(4, 9), pick(['#ff8a3d', '#ffd27a', '#ff5a24']), 'dot');
    if (F.t > WAIT[first ? 0 : 1]) end();
  }
}
