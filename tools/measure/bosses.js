// ボス戦の秒数：決まった装備のボットで、ボスを実際に倒す。装備は 6 通りで、18 種のウェポンが全部入る
//   node tools/measure/bosses.js run [ステージ,…|all] [回数（既定 6。装備 6 通りを順に使い、7 からは運を変えてくり返す。体力を決めるときは 24 ほど）]
//     通常のラン。時刻ごとに「ふつうに育てた」レベルで持たせ、ボスの出る 1 秒前から始める。stages.js の RUN のボスの HP を合わせるとき（NOGIM=1 で、ギミックがボスに与えるダメージを抜く）
//     目標：中ボス 2:00 は 19〜26 秒、4:00 は 24〜34 秒、最終は STAGE 2 の 55 秒から STAGE 22 の 105 秒へ。STAGE 1 は 14・20・45 秒
//   node tools/measure/bosses.js rush [ステージ,…|all|finale] [回数（既定 3）] [周（既定 1）]
//     BOSS モードを、宝箱で育ちながら連戦。RUN の「BOSS モードのボスの HP」を合わせるとき
//     目標：1 周目は中ボス 13〜22・21〜31 秒、最終 90〜140 秒
//   node tools/measure/bosses.js leap [ステージ,…]
//     BOSS モードの飛び級の着地：手応え（15 秒以上かかるボス）が出るまでの周と秒数。飛び級の式・宝箱での育ちを変えたとき
//     目標：手応えの出たボスが 20〜60 秒。短いボスが何周も並んだら弱すぎ、100 秒を大きく超えたら飛びすぎ
//   GROW=0〜2 で育ちを固定（growth.mjs。省くとステージに合わせたふつうの育ち、leap は育ちきり）。JSON=ファイル で結果を残す
const fs = require('fs');
const { launch, open, still, pool } = require('../lib.js');
const SETS = [
  ['ruby', 'obsidian', 'emerald', 'sapphire'], ['diamond', 'amethyst', 'kyanite', 'moonstone'], ['labradorite', 'amber', 'garnet', 'tourmaline'],
  ['opal', 'rhodochrosite', 'alexandrite', 'aquamarine'], ['kyanite', 'angelite', 'ruby', 'pectolite'], ['sapphire', 'garnet', 'amber', 'opal'],
];
// 飛び級を見る装備。先頭がキャラ（賢者の石は、ほかのウェポンを持たない）
const LEAP_SETS = [['philos'], ['ruby', 'emerald', 'sapphire', 'garnet'], ['obsidian', 'kyanite', 'amethyst', 'labradorite']], CHARMS = ['topaz', 'malachite', 'nephrite', 'iolite', 'redberyl', 'coral'];

const run = async (c) => {
  let sd = c.seed * 7919 + 3;
  Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
  const D = await import('/js/data.js'), S = await import('/js/stages.js'), U = await import('/js/ui.js'), G = await import('/tools/measure/growth.mjs');
  const sv = window.__save, no = S.STAGE_BY_ID[c.stage].no;
  await G.setGrowth(sv, c.grow ?? G.growthAt(no));
  U.getApp().startGame('ruby', { stageId: c.stage });
  const g = window.__game, ev = S.STAGE_BY_ID[c.stage].events.filter((e) => e.type === 'boss')[c.k];
  g.noRender = true;
  g.god = true;
  g.weapons = [];
  g.passives = [];
  // 時刻ごとのふつうの育ち：[ウェポン 4 つのレベル（9 は進化後）], 相方の数, 攻撃力・クールダウンのチャーム
  const [lv, pn, ch] = ev.t <= 130 ? [[7, 3, 2], 1, [1, 0]] : ev.t <= 250 ? [[9, 7, 4, 2], 2, [2, 0]] : ev.t <= 370 ? [[9, 9, 7, 4], 3, [3, 1]] : [[9, 9, 9, 6], 4, [4, 2]];
  lv.forEach((l, i) => { const w = g.addWeapon(c.set[i]); w.level = Math.min(8, l); w.evolved = l === 9; });
  const add = (id, n) => { if (n && g.passives.length < 6 && !g.getPassive(id)) g.addPassive(id).level = Math.min(D.PASSIVES[id].max, n); };
  c.set.slice(0, pn).forEach((w) => add(D.WEAPONS[w].evo.with, 2));
  add('topaz', ch[0]);
  add('iolite', ch[1]);
  g.computeStats();
  g.level = Math.round(ev.t / 10);
  g.gainXp = () => {};
  g.time = ev.t - 1;
  while (g.stage.events[g.eventIdx] && g.stage.events[g.eventIdx].t < g.time) g.eventIdx++;
  // NOGIM=1：ギミックがボスに与えるダメージを数えない（使うかどうかが人によって大きく違うステージ用）
  if (c.nogim) { const od = g.damage; g.damage = function (e, a, o = {}) { return e.boss && !o.wid ? 0 : od.call(this, e, a, o); }; }
  let b = null, t0 = 0;
  const cap = 240;
  for (let i = 0; i < 60 * cap; i++) {
    g.modalQueue.length = 0;
    if (g.state !== 'play') g.state = 'play';
    g.update(1 / 60);
    if (!b && g.boss) { b = g.boss; t0 = g.clock; }
    if (b && !b.alive) return { t: +(g.clock - t0).toFixed(1), hp: Math.round(b.maxHp), est: Math.round(g.est) };
  }
  return { t: cap, hp: b ? Math.round(b.maxHp) : 0, est: Math.round(g.est), left: b ? +(b.hp / b.maxHp).toFixed(2) : 1 };
};

const rush = async (c) => {
  let sd = c.seed * 7919 + 3;
  Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
  const D = await import('/js/data.js'), S = await import('/js/stages.js'), U = await import('/js/ui.js'), G = await import('/tools/measure/growth.mjs');
  await G.setGrowth(window.__save, c.grow ?? G.growthAt(S.STAGE_BY_ID[c.stage].no));
  const ch = [...new Set([...c.set.map((w) => D.WEAPONS[w].evo.with), 'topaz', 'iolite'])].slice(0, 6);
  U.getApp().startGame('ruby', { stageId: c.stage, rush: { w: c.set, p: ch } });
  const g = window.__game, n = g.rushOrder.length, out = [];
  g.noRender = true;
  g.god = true;
  let b = null, t0 = 0, given = false;
  const cap = 240;
  for (let i = 0; i < 60 * cap * n * c.laps && g.rushKills < n * c.laps; i++) {
    // 宝箱は画面を出さずに開ける（中身は rollChest がその場で効かせる）
    for (const m of g.modalQueue.splice(0)) if (m.type === 'chest') g.rollChest(m.big, m.plus);
    g.state = 'play';
    const k = g.rushKills;
    g.update(1 / 60);
    if (g.boss && g.boss.alive && g.boss !== b && !(b && b.alive)) { b = g.boss; t0 = g.clock; given = false; }
    if (g.rushKills > k) { if (!given) out.push({ t: +(g.clock - t0).toFixed(1), est: Math.round(g.est) }); b = null; }
    // 上限の秒数で倒せなければ、減った割合から見積もって次へ進める
    else if (b && !given && g.clock - t0 > cap) { out.push({ t: +(cap / Math.max(0.02, 1 - b.hp / b.maxHp)).toFixed(1), est: Math.round(g.est) }); given = true; b.hp = 1; }
  }
  return out.slice(0, n * c.laps);
};

const leap = async ([id, w, charms, grow]) => {
  let sd = 777;
  Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
  const U = await import('/js/ui.js'), G = await import('/tools/measure/growth.mjs');
  await G.setGrowth(window.__save, grow);
  window.__save.unlocked[w[0]] = true;
  U.getApp().startGame(w[0], { stageId: id, rush: { w, p: charms } });
  const g = window.__game, n = g.rushOrder.length, L = [], T0 = performance.now();
  g.god = true;
  let cur = null, k = 0, leaps = 0, end = '時間切れ';
  for (let i = 0; i < 60 * 1800 && performance.now() - T0 < 25000; i++) {
    for (const m of g.modalQueue.splice(0)) {
      if (m.type === 'chest') g.rollChest(m.big, m.plus);
      else if (m.lap) { leaps++; L.push(`[+${m.lap} 周]`); }
    }
    if (g.state !== 'play') g.state = 'play';
    const at = g.rushKills;
    g.update(1 / 60);
    const e = g.boss;
    if (e && e.alive && e !== cur) { cur = e; k = at; e.logged = false; }
    if (!cur || cur.alive || cur.logged) continue;
    cur.logged = true;
    L.push(`${Math.floor(k / n) + 1}-${(k % n) + 1}:${(cur.openT || 0).toFixed(1)}`);
    if (cur.openT > 15) { end = `${Math.floor(k / n) + 1} 周目で ${cur.openT.toFixed(0)} 秒（始めから ${Math.round(g.clock)} 秒・飛び級 ${leaps} 回）`; break; }
  }
  return `${id} ${g.weapons.map((q) => q.id).join('+')}：${end}\n    ${L.join(' ').slice(0, 600)}`;
};

(async () => {
  const S = await import('../../js/stages.js'), [how, a, n, laps = 1] = process.argv.slice(2), grow = process.env.GROW === undefined ? null : +process.env.GROW;
  if (!['run', 'rush', 'leap'].includes(how)) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(0, 12).join('\n')); process.exit(1); }
  const ids = !a && how === 'leap' ? ['wastes', 'coagulatio', 'otoshi', 'finale4', 'finale5'] : !a || a === 'all' ? S.STAGES.map((s) => s.id) : a === 'finale' ? S.FINALE_STAGES.map((s) => s.id) : a.split(',');
  const bosses = (id) => S.STAGE_BY_ID[id].events.filter((e) => e.type === 'boss'), res = {}, sets = Array.from({ length: +(n || (how === 'run' ? 6 : 3)) }, (_, i) => SETS[i % SETS.length]);
  const jobs = ids.flatMap((id) => (how === 'leap' ? LEAP_SETS.map((w) => [leap, [id, w, CHARMS, grow ?? 2]])
    : how === 'rush' ? sets.map((set, i) => [rush, { stage: id, set, seed: i + 1, grow, laps: +laps }])
      : bosses(id).flatMap((e, k) => sets.map((set, i) => [run, { stage: id, k, set, seed: i + 1, grow, nogim: !!process.env.NOGIM }]))));
  const b = await launch('fast'), pages = [];
  await pool(jobs, 4, async ([fn, c], w) => {
    const p = (pages[w] ||= await open(b, '?auto=ruby&bot&norender&stage=wastes', { init: still })), r = await p.evaluate(fn, c);
    if (how === 'leap') console.log(r);
    else (how === 'run' ? ((res[c.stage] ||= [])[c.k] ||= []) : (res[c.stage] ||= [])).push(r);
    if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(res));
  });
  await b.close();
  const mean = (l) => Math.exp(l.reduce((x, y) => x + Math.log(Math.max(0.5, y)), 0) / l.length), show = (e, l) => `${e.enemy} ${Math.round(mean(l))} 秒（${Math.round(Math.min(...l))}〜${Math.round(Math.max(...l))}）`;
  // 倒せなかった分は、減らした割合から残りを見積もる
  if (how === 'run') for (const id of ids) console.log(id.padEnd(12), bosses(id).map((e, k) => show(e, res[id][k].map((r) => (r.left === undefined ? r.t : r.t / Math.max(0.02, 1 - r.left))))).join('  '));
  if (how === 'rush') for (const id of ids) for (let l = 0; l < +laps; l++) {
    const ev = bosses(id), t = ev.map((_, k) => res[id].map((r) => r[l * ev.length + k]).filter(Boolean).map((x) => x.t));
    console.log(`${id.padEnd(12)}${+laps > 1 ? `${l + 1} 周目  ` : ''}${ev.map((e, k) => show(e, t[k])).join('  ')}  合計 ${Math.round(t.reduce((x, y) => x + mean(y), 0))} 秒`);
  }
})();
