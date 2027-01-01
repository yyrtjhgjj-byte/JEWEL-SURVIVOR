// 子竜の技の強さ：自動プレイの同じ戦いに 9 つの技を同時に連れて行き（ダメージは記録だけで、戦いには影響させない）、「決めた火力のうち、実際に当たった割合」を出す。1 なら全部当たった
//   node tools/measure/whelp.js [ステージの id,…] [秒]   省くと 8 体の竜。mobs と書くと、ふつうのステージの群れ
// 竜 1 体が相手のとき、どの技も 1 に近くなるように TRICKS の k を決める。群れ（mobs）では 1〜2.5 に収める（q・most。大きいと、子竜だけで片づいてしまう）
const { launch, open, still } = require('../lib.js'), DRAGONS = 'otoshi,puchai,huisne,gnita,hesperis,izumo,hvergelmir,patmos';
const want = (process.argv[2] || DRAGONS).split(','), LIM = +(process.argv[3] || 50);
(async () => {
  const b = await launch('fast'), all = {};
  let k = 0;
  const one = async (st) => {
    const p = await open(b, '?auto=ruby&god&stage=wastes', { init: still, size: [390, 844], onErr: (m) => console.log('エラー', st, m.slice(0, 300)) });
    all[st] = await p.evaluate(async ({ st, LIM }) => {
      const U = await import('/js/ui.js'), W = await import('/js/whelp.js'), { TRICKS } = await import('/js/whelp-shots.js'), { audio } = await import('/js/audio.js'), mob = st === 'mobs';
      document.querySelectorAll('#screens > *').forEach((x) => x.remove());
      U.getApp().startGame('sapphire', { stageId: mob ? 'wastes' : st, heat: mob ? 300 : 3000 });
      const g = window.__game;
      g.bot = true; g.die = function () { this.player.hp = this.player.maxHp; }; g.fx.lite = true;
      for (const m of ['whoosh', 'sample', 'gulp', 'clink']) audio[m] = () => {};
      if (!mob) { g.time = g.stageTime - 1; g.hazards.s.tut = 99; }
      while (g.level < (mob ? 40 : 90)) { g.addLevel(); const cs = g.rollChoices(); if (cs.length) g.applyChoice(g.autoChoice(cs)); }
      const step = () => { g.modalQueue.length = g.pendingLevels = 0; if (g.state === 'modal') g.state = 'play'; if (g.duel && g.duel.cine) g.duel.cine.tap = true; g.player.hp = g.player.maxHp; g.update(1 / 60); };
      // 竜が来るまで（群れは、増えるまで）進める
      for (let i = 0; i < 1800 && !mob && !(g.duel && g.duel.arena && !g.duel.cine && g.boss); i++) step();
      for (let i = 0; i < 2400 && mob; i++) step();
      const L = Object.keys(TRICKS).map((id) => ({ ...W.newWhelp(g, { lv: 60, on: [id] }), id, rec: 0 })), d0 = g.totalDmg, c0 = g.clock, real = g.damage, text = g.fx.text, h0 = performance.now();
      while (!g.cleared && g.clock - c0 < LIM && performance.now() - h0 < 24000) {
        step();
        if (g.duel && g.duel.cine) continue;
        g.fx.text = () => {};
        for (const w of L) { g.whelp = w; w.biteT = 9; g.damage = (e, v) => { w.rec += v; return 0; }; W.stepWhelp(g, 1 / 60); }
        g.damage = real; g.fx.text = text; g.whelp = null;
      }
      return Object.fromEntries(L.map((w) => [w.id, +(w.rec / ((g.totalDmg - d0) * w.S.share)).toFixed(2)]));
    }, { st, LIM });
    await p.context().close();
  };
  await Promise.all([0, 1, 2, 3].map(async () => { while (k < want.length) await one(want[k++]); }));
  console.log('技'.padEnd(9), want.map((s) => s.slice(0, 7).padStart(8)).join(''), '   平均');
  for (const id of Object.keys(all[want[0]])) { const v = want.map((s) => all[s][id]); console.log(id.padEnd(10), v.map((x) => String(x).padStart(8)).join(''), (v.reduce((a, c) => a + c, 0) / v.length).toFixed(2).padStart(8)); }
  await b.close();
})();
