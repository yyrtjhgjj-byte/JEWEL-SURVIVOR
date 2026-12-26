// 第5章の竜が、体力を削りきったのに倒れずに残らないか：HP がほぼ 0 のまま生きている秒数（決着の場面は除く）を、竜ごと・モードごとに測る。竜の段の区切り（gate・floor）・決着・BOSS モードの省略を変えたとき。20 秒ほど
// 使い方：NODE_PATH=... node tools/test/stall.js [finale5:4,izumo:3:run …]（ステージの id:火力の倍率。:run を付けると、BOSS モードでなくふつうのラン）
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123', LIMIT = 1;
const nest = ['otoshi', 'puchai', 'huisne', 'gnita', 'hesperis', 'izumo', 'hvergelmir', 'patmos'];
const jobs = (process.argv[2] ? process.argv[2].split(',') : ['finale5:1', 'finale5:4', 'finale5:30', ...nest.flatMap((id) => [`${id}:3`, `${id}:3:run`])]).map((s) => s.split(':'));
let bad = 0;
(async () => {
  const b = await chromium.launch({ args: ['--disable-gpu'] });
  const run = async ([id, K = 1, mode]) => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    p.on('pageerror', (e) => { bad++; console.log('ERR', id, e.stack.slice(0, 400)); });
    await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await p.goto(BASE + '/?auto=ruby&bot&god&stage=wastes');
    await p.waitForFunction(() => window.__game);
    const [ok, L] = await p.evaluate(async ([id, K, runs]) => {
      let sd = 777;
      Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
      const U = await import('/js/ui.js'), G = await import('/tools/test/stage-growth.mjs');
      await G.setGrowth(window.__save, 1.7);
      U.getApp().startGame('ruby', { stageId: id, ...(runs ? {} : { rush: { w: ['ruby', 'emerald', 'sapphire', 'garnet'], p: ['topaz', 'iolite', 'redberyl', 'jasper'] } }) });
      const g = window.__game, d0 = g.damage.bind(g), n = runs ? 1 : id.startsWith('finale') ? g.rushOrder.length : 2, R = [], T0 = performance.now();
      g.god = true;
      g.rushLeap = () => {};
      g.damage = (e, v, o) => d0(e, e.boss && !(o && o.fixed) ? v * K : v, o);
      let cur = null, r = null, k = 0;
      for (let i = 0; i < 60 * 1500 && k < n && performance.now() - T0 < 60000; i++) {
        for (const m of g.modalQueue.splice(0)) if (m.type === 'chest') g.rollChest(m.big, m.plus);
        if (g.state !== 'play') g.state = 'play';
        g.update(1 / 60);
        const e = g.boss;
        if (e && e.alive && e !== cur) { cur = e; r = { type: e.type, zero: 0, scene: 0, all: 0 }; R.push(r); }
        if (cur && !cur.alive && !cur.counted) { cur.counted = true; k++; }
        if (!e || !e.alive || !e.hitOn) continue;
        r.all += 1 / 60;
        if (e.hp > Math.max(1, e.maxHp * 0.001)) continue;
        if (e.decided || (g.duel && (g.duel.cine || g.duel.show || g.feint))) r.scene += 1 / 60; else r.zero += 1 / 60;
      }
      return [k >= n, R];
    }, [id, +K, mode === 'run']);
    const hit = !ok || L.some((r) => r.zero > LIMIT);
    if (hit) bad++;
    console.log(`${hit ? 'NG' : 'ok'} ${id} 火力 ×${K}${mode === 'run' ? ' ふつうのラン' : ''}${ok ? '' : '（倒しきれない）'}  ` + L.map((r) => `${r.type} ${r.zero.toFixed(1)}/${r.all.toFixed(0)}${r.scene > 0.05 ? `（決着の場面 ${r.scene.toFixed(1)}）` : ''}`).join('  '));
    await p.close();
  };
  const next = async () => { while (jobs.length) await run(jobs.shift()); };
  await Promise.all([next(), next(), next()]);
  await b.close();
  console.log(bad ? `NG ${bad} 件` : 'ok 削りきったのに残る竜はいない');
  process.exit(bad ? 1 : 0);
})();
