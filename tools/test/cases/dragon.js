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

  // 体や首を、大きな絵の一部を切り出しながら貼っていないか（iPhone では 1 枚ごとに重く、画質が下がる）。戦いを最後の段まで進めながら、1 コマの枚数を数える
  const strips = async (stage) => {
    const p = await page(`?auto=ruby&god&norender&stage=${stage}`, FREEZE);
    const r = await p.evaluate(async (stage) => {
      const g = window.__game, P = CanvasRenderingContext2D.prototype, draw = P.drawImage, rest = (ms) => new Promise((f) => setTimeout(f, ms));
      let n = 0, max = 0, at = '', seen = 0;
      P.drawImage = function (im, ...a) { if (this === g.ctx && a.length === 8 && (im.naturalWidth || im.width) * (im.naturalHeight || im.height) > 4e4) n++; return draw.call(this, im, ...a); };
      g.weapons = []; g.gainXp = () => {}; g.autoRes = () => {};
      g.time = stage === 'coagulatio' ? 419 : g.stageTime - 1;
      while (g.stage.events[g.eventIdx] && g.stage.events[g.eventIdx].t < g.time) g.eventIdx++;
      for (let i = 0; i < 60 * 110; i++) {
        g.modalQueue.length = g.pendingLevels = 0; g.weapons = [];
        if (g.state === 'over' || g.state === 'dying') break;
        g.state = 'play'; g.update(1 / 60);
        const e = g.boss;
        if (!e || (g.duel && (g.duel.cine || g.duel.cut))) { if (i % 60 === 0) await rest(1); continue; }
        if (i % 4 === 0 && e.hp > e.maxHp * 0.03 && !(e.invulnT > 0)) g.damage(e, e.maxHp * 0.0012, { fixed: true });
        if (i % 50 === 0) { n = 0; g.render(); await rest(8); seen++; if (n > max) { max = n; at = `${e.nd ? `段${e.nd.lv} ${e.nd.c && e.nd.c.k}` : e.type}`; } }
      }
      P.drawImage = draw;
      return { max, at, seen, 段: g.boss && g.boss.nd && g.boss.nd.lv };
    }, stage);
    say(r.seen > 20 && r.max <= 12, `大きな絵を切り出して貼る回数が、1 コマ 12 回まで（${stage}）`, r);
    await p.context().close();
  };

  return [
    ...['coagulatio', 'gnita', 'hesperis', 'izumo', 'hvergelmir', 'patmos'].map((id) => () => strips(id)),
    ...['end', 'skip', 'save'].map((how) => () => dragon('puchai', how)), () => dragon('huisne', 'end'),
    ...['gnita', 'hesperis', 'izumo', 'hvergelmir', 'patmos'].flatMap((id) => ['end', 'save'].map((how) => () => dragon(id, how))),
  ];
};
