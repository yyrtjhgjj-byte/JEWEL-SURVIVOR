// 全ステージの最終ボスを倒して、リザルトが出るところまで確かめる（ステージの id を渡すとそれだけ。分けて並べて回せる）
// 使い方：node tools/test/clear.js [wastes void …]   （RENDER=1 で戦闘も描画する。ボスの絵や演出を変えたとき。1 体に 20〜40 秒）
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'] });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message + ' ' + e.stack));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('C ' + m.text()); });
  // 最終ボスが出る直前から始める。開始の時刻は stages.js の予定表から取る
  const { STAGES } = await import('../../js/stages.js');
  const only = process.argv.slice(2);
  for (const { id: st, events, finalBoss } of STAGES.filter((x) => !only.length || only.includes(x.id))) {
    const t = events.find((e) => e.type === 'boss' && e.enemy === finalBoss).t - 2;
    await p.goto(`${BASE}/?auto=ruby&bot&${process.env.RENDER ? 'speed=8' : 'speed=24&norender'}&god&stage=${st}&t=${t}&build=ruby:evo,amber:evo,alexandrite:evo,kyanite:evo,emerald:evo,diamond:evo`);
    const t0 = Date.now(); let r = null;
    while (Date.now() - t0 < 60000) { await p.waitForTimeout(1500); r = await p.evaluate(() => {
      // 一対一のボス（第5章）は、この装備だと倒すのに長くかかるので、体力を 4 割まで減らす（1/3 で起きることは通る）
      const g = window.__game;
      // 段の境目で体力が止まる竜（floor）は、その段の終わりまで減らす
      const B = g && g.duel && !g.duel.cine && g.boss, to = B && (B.bar ? B.floor : B.maxHp * 0.4);
      if (B && B.hp > to) B.hp = to;
      return window.__lastResult && { c: window.__lastResult.cleared, t: window.__lastResult.time | 0 };
    }); if (r) break; }
    await p.waitForTimeout(2500);
    const vis = await p.evaluate(() => [...document.querySelectorAll('.screen, .modal, #results')].filter(e=>e.offsetParent).map(e=>e.id||e.className).join('|'));
    console.log(st, JSON.stringify(r), vis);
  }
  console.log('ERRORS', errs.length, errs.slice(0, 5).join('\n'));
  await b.close();
})();
