// 第5章の点検：竜が来る場面のあとに、箱・ケース・影が戦いの床に残らないか
const { still, seeded } = require('../../lib.js');
const FREEZE = [seeded, still];

module.exports = ({ page, say }) => {
  // how：end 最後まで見る・skip 途中で飛ばす・save 途中で保存して再開する
  const dragon = async (stage, how) => {
    const p = await page(`?auto=ruby&god&norender&stage=${stage}`, FREEZE);
    const r = await p.evaluate(async (how) => {
      let g = window.__game, h = g.hazards, s = h.s;
      const P = g.player, step = (n) => { for (let i = 0; i < n; i++) g.update(1 / 60); };
      s.tut = 99; s.trioTip = s.pairTip = s.curseTip = s.stealTip = s.sakeTip = s.rataTip = s.starTip = false;
      const box = (x, y) => s.boxes.push({ x: P.x + x, y: P.y + y, x0: P.x + x, y0: P.y + y, x1: P.x + x, y1: P.y + y, t: 2, land: true, set: 0 });
      box(120, -60); box(-120, 40); box(0, 0);
      step(20);
      const before = [s.boxes.length, s.cases.length, !!s.fly];
      s.reel = null; s.reels.length = 0; s.skip = 0; g.modalQueue.length = g.pendingLevels = 0;
      g.time = g.stageTime;
      g.startDuel();
      if (how === 'save') {
        step(60);
        const res = JSON.parse(JSON.stringify({ ...g.results(), resume: g.snapshot() }));
        (await import('/js/ui.js')).getApp().startGame(res.charId, { stageId: res.stageId, heat: 0, resume: res.resume });
        g = window.__game; h = g.hazards; s = h.s;
      } else if (how === 'skip') { step(50); g.duel.cine.tap = true; step(1); } else for (let i = 0; i < 400 && g.duel.cine; i++) step(1);
      step(60);
      return { before, fight: !!g.duel && !g.duel.cine, 箱: s.boxes.length, ケース: s.cases.length, 影: !!s.fly, 首: s.guards.length + s.pools.length };
    }, how);
    // 番人の竜・八岐の大蛇・ニーズヘッグは、飛んでこないので影が横切らない
    say(r.before.join() === (['hesperis', 'izumo', 'hvergelmir'].includes(stage) ? '2,1,false' : '2,1,true') && r.fight && !r.箱 && !r.ケース && !r.影 && !r.首, `竜の場面のあとに残らない（${stage}・${how}）`, r);
    await p.context().close();
  };

  return [
    ...['end', 'skip', 'save'].map((how) => () => dragon('puchai', how)), () => dragon('huisne', 'end'),
    ...['gnita', 'hesperis', 'izumo', 'hvergelmir', 'patmos'].flatMap((id) => ['end', 'save'].map((how) => () => dragon(id, how))),
  ];
};
