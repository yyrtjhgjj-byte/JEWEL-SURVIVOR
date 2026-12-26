// BOSS モードの飛び級（LAP SKIP）の着地：手応え（15 秒以上かかるボス）が出るまでの周・ランの秒数・飛び級の回数。飛び級の式（stages.js の rushJump、game.js の rushLeap）や、宝箱での育ちを変えたとき
// 使い方：NODE_PATH=... node tools/test/leap.js [ステージの id,…] [育ち（stage-growth.mjs の段階。2 で育ちきり）]。1 分ほど
// 見かた：手応えが出たボスが 20〜60 秒なら、ちょうどよい。短いボスが何周も並んだら弱すぎ、100 秒を大きく超えたら飛びすぎ
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123';
const ids = (process.argv[2] || 'wastes,coagulatio,otoshi,finale4,finale5').split(','), grow = +(process.argv[3] || 2);
// 先頭がキャラ。賢者の石は、ほかのウェポンを持たない
const SETS = [['philos'], ['ruby', 'emerald', 'sapphire', 'garnet'], ['obsidian', 'kyanite', 'amethyst', 'labradorite']], CHARMS = ['topaz', 'malachite', 'nephrite', 'iolite', 'redberyl', 'coral'];
const jobs = ids.flatMap((id) => SETS.map((w) => [id, w]));
(async () => {
  const b = await chromium.launch({ args: ['--disable-gpu'] });
  const run = async (job) => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    p.on('pageerror', (e) => console.log('ERR', job[0], e.stack.slice(0, 400)));
    await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await p.goto(BASE + '/?auto=ruby&bot&god&stage=wastes');
    await p.waitForFunction(() => window.__game);
    console.log(await p.evaluate(async ([id, w, charms, grow]) => {
      let sd = 777;
      Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
      const U = await import('/js/ui.js'), G = await import('/tools/test/stage-growth.mjs');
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
    }, [...job, CHARMS, grow]));
    await p.close();
  };
  const next = async () => { while (jobs.length) await run(jobs.shift()); };
  await Promise.all([next(), next(), next()]);
  await b.close();
})();
