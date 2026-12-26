// 第5章の竜の強さの傾斜を測る：どの竜とも、同じ育ち・同じ装備・同じ腕前のボットで、竜との戦いだけを通す。
// 出すのは、かかった秒数、受けたダメージ（自機の最大 HP の何本ぶんか）、当たった回数、いちばん重い 1 発。目安：受けたダメージが番号順に増える
// 使い方：NODE_PATH=... node tools/test/dragon-slope.js [番号,…（既定は第5章の全部）] [回数（既定 32。1 体 1 回あたり 0.1 秒ほど）] [育ち（既定 1.7。- でステージに合わせた育ち）] [腕前 mid|pro]
//   SET='{"zmey":{"dmg":28,"hp":3000}}' で、基礎の攻撃力（data.js）と体力（stages.js の RUN。千単位）を差し替えて試せる
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123', PAR = +(process.env.PAR || 4);
async function run(page, c) {
  return page.evaluate(async (c) => {
    let sd = c.seed * 7919 + 3;
    Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
    const D = await import('/js/data.js'), S = await import('/js/stages.js'), U = await import('/js/ui.js'), G = await import('/tools/test/stage-growth.mjs');
    const st = S.STAGE_BY_ID[c.stage], B = st.finalBoss;
    if (c.set && c.set[B]) { if (c.set[B].dmg) D.ENEMIES[B].dmg = c.set[B].dmg; if (c.set[B].hp) st.run.boss[B] = c.set[B].hp * 1000; }
    await G.setGrowth(window.__save, c.grow ?? G.growthAt(st.no));
    for (const k of ['nestTut', 'trioTip', 'pairTip', 'curseTip', 'stealTip', 'sakeTip', 'vatTip', 'rataTip', 'crownTip', 'stgTip']) window.__save.seen[k] = true;
    U.getApp().startGame(c.gem, { stageId: c.stage });
    const g = window.__game;
    g.noRender = true;
    // 3 分の道中を終えたのと同じくらい：Lv 62・宝箱の強化 60 回・進化 4 つまで（道中から通したときの est に合わせた）
    // どの竜でも同じ装備になるように、ここで乱数をそろえる
    sd = c.seed * 7919 + 3;
    const auto = g.autoPick; g.autoPick = true;
    while (g.level < 62) g.addLevel();
    for (let i = 0; i < 400 && g.modalQueue.length; i++) g.openModal();
    for (let i = 0; i < 10; i++) g.rollChest(false, 0, 6);
    for (const w of g.weapons.filter((x) => !x.evolved).slice(0, 4)) { w.level = 8; g.applyChoice({ type: 'evo', id: w.id }); }
    g.autoPick = auto; g.computeStats(); g.modalQueue.length = 0;
    const s = g.hazards.s;
    // 箱は 4 つ開けたことにする
    s.opens = 4; s.tattle = 3; s.curse = g.stage.curse ? 4 : 0;
    if (s.crowns) s.crowns = [1, 4, 5];
    g.player.hp = g.player.maxHp; g.time = 179; g.revives = 0;
    while (g.stage.events[g.eventIdx] && g.stage.events[g.eventIdx].t < g.time) g.eventIdx++;
    const K = { mid: { re: 10, err: 0.07 }, pro: { re: 4, err: 0 } }[c.skill], steer = g.botInput;
    let n = 0, hold = [0, 0];
    g.botInput = function () { if (n++ % K.re === 0) { steer.call(this); hold = [this.input.x, this.input.y]; if (Math.random() < K.err) { const a = Math.random() * 6.283; hold = [Math.cos(a), Math.sin(a)]; } } [this.input.x, this.input.y] = hold; };
    let taken = 0, hits = 0, deaths = 0, t0 = null, big = 0; const hp0 = g.hurtPlayer;
    g.hurtPlayer = function (d, o) { const b = this.player.hp, r = hp0.call(this, d, o), l = b - this.player.hp; if (l > 0 && this.duel) { taken += l / this.player.maxHp; hits++; big = Math.max(big, l / this.player.maxHp); } return r; };
    g.die = function () { deaths++; this.player.hp = this.player.maxHp; this.player.iT = 2; };
    g.gainXp = () => {};
    sd = c.seed * 104729 + 7;
    const h0 = performance.now(); let e = null;
    for (let i = 0; i < 60 * 600 && performance.now() - h0 < 30000; i++) {
      g.modalQueue.length = 0; if (g.state !== 'play') g.state = 'play';
      g.update(1 / 60);
      if (!e && g.duel && !g.duel.cine && g.boss) { e = g.boss; t0 = g.clock; }
      if (e && !e.alive) break;
    }
    return { t: e ? Math.round(g.clock - t0) : 0, done: !!(e && !e.alive), taken: +taken.toFixed(2), hits, deaths, big: +big.toFixed(2), hp: e && Math.round(e.maxHp / 1000), est: Math.round(g.est / 1000), max: Math.round(g.player.maxHp) };
  }, c);
}
(async () => {
  const { STAGES } = await import('../../js/stages.js');
  const nos = process.argv[2] ? process.argv[2].split(',').map(Number) : STAGES.filter((s) => s.chapter === 5).map((s) => s.no), times = +(process.argv[3] || 32), grow = process.argv[4] === '-' ? null : +(process.argv[4] || 1.7), skill = process.argv[5] || 'mid', set = process.env.SET ? JSON.parse(process.env.SET) : null;
  const GEM = ['ruby', 'diamond', 'labradorite', 'opal', 'sapphire', 'emerald', 'kyanite', 'garnet', 'amber', 'amethyst', 'moonstone', 'alexandrite'];
  const jobs = nos.flatMap((no) => Array.from({ length: times }, (_, i) => ({ no, stage: STAGES[no - 1].id, gem: GEM[i % GEM.length], seed: i + 1, grow, skill, set }))), res = {};
  const b = await chromium.launch({ args: ['--disable-gpu', '--disable-software-rasterizer'] });
  await Promise.all(Array.from({ length: PAR }, async () => {
    const p = await (await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } })).newPage();
    p.on('pageerror', (e) => console.log('ERR', e.message));
    await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await p.goto(`${BASE}/?auto=ruby&bot&norender&stage=wastes`);
    await p.waitForFunction(() => window.__game);
    while (jobs.length) { const j = jobs.shift(); (res[j.no] ||= []).push(await run(p, j)); }
  }));
  await b.close();
  const av = (l) => l.reduce((x, y) => x + y, 0) / l.length, med = (l) => [...l].sort((a, z) => a - z)[l.length >> 1];
  for (const no of nos) { const r = res[no]; console.log(`${no} ${STAGES[no - 1].finalBoss.padEnd(8)} ${Math.round(av(r.map((x) => x.t)))} 秒（中央 ${med(r.map((x) => x.t))}）  受けた ${av(r.map((x) => x.taken)).toFixed(2)} 本  当たり ${av(r.map((x) => x.hits)).toFixed(1)} 回  いちばん重い ${Math.round(100 * av(r.map((x) => x.big)))}%  倒れた ${av(r.map((x) => x.deaths)).toFixed(1)} 回  HP ${Math.round(av(r.map((x) => x.hp)))}K  est ${Math.round(av(r.map((x) => x.est)))}  最大HP ${Math.round(av(r.map((x) => x.max)))}${r.every((x) => x.done) ? '' : `  時間切れ ${r.filter((x) => !x.done).length}`}`); }
})();
