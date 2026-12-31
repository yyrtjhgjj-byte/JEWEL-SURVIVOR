// おまかせ編成（js/gear-pick.js）の答え合わせ：式と試し斬りの順番が、竜との実戦でかかる秒数とどれくらい合うか。ウェポンやステータスの効き方を変えたら見る
// 出すのは、試し斬りの相関（1 で順番も差も同じ。上位の組どうしは差が小さいので低めに出る）と、選んだ組が、いちばん速い組より何 % 遅いか。
// 目安：全部の相関 0.95 より上、遅れは 15% まで（1 組 5 回ずつだと、数 % はぶれる）
// 使い方：node tools/measure/pick.js [ジュエル,…（既定 philos,opal,ruby,diamond）] [1 組の回数（既定 8）] [持ち物の種（既定 1）]   V=1 で 1 組ずつ
const { launch, open, still, pool } = require('../lib.js');
const [gems = 'philos,opal,ruby,diamond', times = 8, seed = 1] = process.argv.slice(2);
// 持ち物：★5・★6 を部位ごとに 30 個。育ちは HEAT の高い第5章まで進んだ人
const setup = async (seed) => {
  const s = window.__save, { rollGear } = await import('/js/gear-core.js'), { GEMS } = await import('/js/data.js'); let sd = seed * 7919 + 11;
  const rng = () => (sd = (sd * 48271) % 2147483647) / 2147483647, G = Object.keys(GEMS);
  await (await import('/tools/test/rich.mjs')).rich(s, { upper: true });
  for (const k of ['ruby', 'sapphire', 'garnet', 'peridot', 'angelite', 'labradorite', 'diamond', 'pectolite', 'rhodochrosite', 'obsidian']) s.beasts[k] = 500;
  for (const k of ['nestTut', 'trioTip', 'pairTip', 'curseTip', 'stealTip', 'sakeTip', 'vatTip', 'rataTip', 'starTip']) s.seen[k] = true;
  s.unlocked.philos = true; s.selectedStage = 'puchai'; s.stages.puchai = { cleared: true, heat: 99999 }; s.heatSels = { puchai: 20000 };
  s.gear.list = ['ring', 'neck', 'ear'].flatMap((k, j) => Array.from({ length: 30 }, (_, i) => ({ ...rollGear(G, 0, 6, { slot: k, rank: i % 3 ? 6 : 5 }, rng), i: j * 100 + i + 1 }))); s.gear.on = {};
  return s;
};
// 竜との一騎打ちだけを通して、倒すまでの秒数。育てる間の幸運はどの組も同じにする（変えると引くチャームが変わり、装備の差が埋もれる）
const duel = async ({ gem, on, seed }) => {
  let sd = seed * 7919 + 3; Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
  const s = window.__save; s.selected = gem; s.gear.on = on; document.querySelectorAll('#screens > *').forEach((x) => x.remove());
  (await import('/js/ui.js')).getApp().startGame(gem, { stageId: 'puchai', heat: gem === 'philos' ? 20000 : 5000 });
  const g = window.__game; g.noRender = true; sd = seed * 7919 + 3; g.autoPick = true;
  const stats = g.computeStats; g.computeStats = function () { stats.call(this); this.stats.luck = 1; }; g.computeStats();
  while (g.level < 200) g.addLevel();
  for (let i = 0; i < 900 && g.modalQueue.length; i++) g.openModal();
  for (const w of g.weapons.filter((x) => !x.evolved)) { w.level = 8; g.applyChoice({ type: 'evo', id: w.id }); }
  g.autoPick = false; delete g.computeStats; g.computeStats(); g.modalQueue.length = 0; g.hazards.s.opens = 4; g.hazards.s.tattle = 3; g.time = 179;
  while (g.stage.events[g.eventIdx] && g.stage.events[g.eventIdx].t < g.time) g.eventIdx++;
  g.die = function () { this.player.hp = this.player.maxHp; this.player.iT = 2; }; g.gainXp = () => {};
  let e = null, t0 = 0; const h0 = performance.now();
  for (let i = 0; i < 60 * 900 && performance.now() - h0 < 20000; i++) { g.modalQueue.length = 0; g.state = 'play'; g.update(1 / 60); if (!e && g.duel && !g.duel.cine && g.boss) { e = g.boss; t0 = g.clock; } if (e && !e.alive) return Math.max(0.05, g.clock - t0); }
  return 900;
};
(async () => {
  const b = await launch('fast'), pages = await Promise.all([0, 1, 2, 3].map(async () => { const p = await open(b, '?auto=ruby&bot&norender&stage=wastes', { init: still }); await p.evaluate(setup, +seed); return p; }));
  const mean = (a) => a.reduce((s, v) => s + v, 0) / a.length, cor = (x, y) => { const a = mean(x), c = mean(y); return x.reduce((s, v, i) => s + (v - a) * (y[i] - c), 0) / Math.sqrt(x.reduce((s, v) => s + (v - a) ** 2, 0) * y.reduce((s, v) => s + (v - c) ** 2, 0)); };
  for (const gem of gems.split(',')) {
    // 式の上位 10 組と、でたらめな 12 組
    const sets = await pages[0].evaluate(async (gem) => { const s = window.__save, P = await import('/js/gear-pick.js'); s.selected = gem; const L = s.gear.list, any = (k, i) => L.filter((x) => x.s === k)[(i * 7 + k.length * 5) % 30].i; return [...P.pickAll(L, [], 10).atk.slice(1).map((x) => x.on), ...Array.from({ length: 12 }, (_, i) => ({ ring: any('ring', i), neck: any('neck', i * 2 + 1), ear: any('ear', i * 3 + 2) }))]; }, gem);
    const T = await pages[0].evaluate(async (sets) => { const P = await import('/js/gear-pick.js'); return sets.map((on) => P.trial(on)); }, sets), K = sets.map(() => []);
    // 最初の 1 戦は、初めて竜に会うときの場面が入って長くなるので数えない
    await Promise.all(pages.map((p) => p.evaluate(duel, { gem, on: sets[0], seed: 99 })));
    await pool(sets.flatMap((on, i) => Array.from({ length: +times }, (_, n) => [on, i, n + 1])), 4, async ([on, i, n], w) => K[i].push(Math.log(await pages[w].evaluate(duel, { gem, on, seed: n }))));
    const k = K.map(mean), lt = T.map(Math.log), inv = k.map((x) => -x), top = [...Array(10).keys()], got = JSON.stringify(await pages[0].evaluate(async () => { const P = await import('/js/gear-pick.js'); return (await P.tryOut(P.pickAll(window.__save.gear.list, []).atk, () => true)).on; })), pick = sets.findIndex((x) => JSON.stringify(x) === got), best = Math.min(...top.map((i) => k[i]));
    if (process.env.V) sets.forEach((_, i) => console.log(`  ${i < 10 ? `式の ${i + 1} 位` : 'でたらめ'}　実戦 ${Math.exp(k[i]).toFixed(1)} 秒　試し斬り ×${(T[i] / T[0]).toFixed(2)}`));
    console.log(`${gem.padEnd(8)} 試し斬りの相関　上位 ${cor(top.map((i) => lt[i]), top.map((i) => inv[i])).toFixed(2)}・全部 ${cor(lt, inv).toFixed(2)}　選んだ組 ${Math.exp(k[pick]).toFixed(1)} 秒（いちばん速い組より +${((Math.exp(k[pick] - best) - 1) * 100).toFixed(0)}%。式の 1 位は +${((Math.exp(k[0] - best) - 1) * 100).toFixed(0)}%）　でたらめな組の平均 ${Math.exp(mean(k.slice(10))).toFixed(1)} 秒`);
  }
  await b.close();
})();
