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

  // 体や首を、大きな絵の一部を切り出しながら貼っていないか（iPhone では 1 枚ごとに重く、画質が下がる。初めて現れた 1 コマに集まるのも、メモリの山になる）。戦いを最後の段まで進めながら、1 コマの枚数を数える
  const strips = async (stage) => {
    const p = await page(`?auto=ruby&god&norender&stage=${stage}`, FREEZE);
    const r = await p.evaluate(async (stage) => {
      const g = window.__game, P = CanvasRenderingContext2D.prototype, draw = P.drawImage, rest = (ms) => new Promise((f) => setTimeout(f, ms));
      let n = 0, max = 0, at = '', seen = 0;
      P.drawImage = function (im, ...a) { if (a.length === 8 && (im.naturalWidth || im.width) * (im.naturalHeight || im.height) > 4e4) n++; return draw.call(this, im, ...a); };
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

  // 貼っていた細切れが白紙になったら（iPhone ではキャンバスの中身が消えることがある）、数秒で切り直す
  const heal = async () => {
    const p = await page('?auto=ruby&god&norender&stage=patmos', FREEZE);
    const r = await p.evaluate(async () => {
      const g = window.__game, P = CanvasRenderingContext2D.prototype, draw = P.drawImage, used = new Set(), rest = (ms) => new Promise((f) => setTimeout(f, ms));
      const { cutCount } = await import(performance.getEntriesByType('resource').find((x) => /\/js\/strip\.js/.test(x.name)).name);
      const step = (n) => { for (let i = 0; i < n; i++) { g.modalQueue.length = g.pendingLevels = 0; g.weapons = []; g.state = 'play'; g.update(1 / 60); } };
      g.gainXp = () => {}; g.time = g.stageTime - 1;
      while (g.stage.events[g.eventIdx] && g.stage.events[g.eventIdx].t < g.time) g.eventIdx++;
      for (let i = 0; i < 4000 && !(g.boss && g.boss.nd && g.boss.nd.lv > 3 && !g.duel.cine && !g.duel.cut); i++) { step(1); const e = g.boss; if (e && e.nd && e.nd.lv < 4 && i % 4 === 0 && !(e.invulnT > 0) && !g.duel.cine) g.damage(e, e.maxHp * 0.004, { fixed: true }); if (i % 200 === 0) await rest(1); }
      step(120); await rest(200);
      P.drawImage = function (im, ...a) { if (im.paint) used.add(im); return draw.call(this, im, ...a); };
      g.render(); P.drawImage = draw;
      const ink = () => [...used].filter((c) => { const d = c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data; return d[3] > 0; }).length;
      const a = ink();
      for (const c of used) c.width = c.width + 0;
      const b = ink();
      step(60 * 4);
      return { 段: g.boss && g.boss.nd.lv, 枚: used.size, 前: a, 消した: b, 後: ink(), 数: cutCount(), 記録: (JSON.parse(localStorage.getItem('jewel-survivor-diag')).notes || []).filter((x) => x.kind === 'cut').length };
    });
    say(r.枚 > 40 && r.前 > r.枚 * 0.9 && !r.消した && r.後 === r.前 && r.記録 === 1, '首の細切れが白紙になっても、切り直す', r);
    await p.context().close();
  };
  // 竜は、どれだけ激しく当てられても押されない（場所を戻す動きが無い間に積もると、画面の上へ出ていく）
  const firm = async (stage) => {
    const path = [];
    for (const kb of [0, 400]) {
      const p = await page(`?auto=ruby&god&norender&stage=${stage}`, FREEZE);
      path.push(await p.evaluate((kb) => {
        const g = window.__game, L = [];
        let sd = 77, now = 1000; Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647; performance.now = () => now;
        g.gainXp = () => {}; g.time = g.clock = g.stageTime - 1; g.eid = 100; g.enemies.length = 0; g.player.x = g.player.y = 0;
        while (g.stage.events[g.eventIdx] && g.stage.events[g.eventIdx].t < g.time) g.eventIdx++;
        for (let i = 0; i < 60 * 40; i++) {
          now += 1000 / 60;
          g.modalQueue.length = g.pendingLevels = 0; g.weapons = []; g.state = 'play'; g.update(1 / 60);
          const e = g.boss;
          if (!e || g.duel.cine || g.duel.cut) continue;
          for (let k = 0; k < 4; k++) g.damage(e, 1, { kb, kx: 0, ky: -1, fixed: true });
          if (i % 10 === 0) L.push([e.x, e.y]);
        }
        return L;
      }, kb));
      await p.context().close();
    }
    const [a, b] = path, gap = Math.max(...a.map((q, i) => (b[i] ? Math.hypot(q[0] - b[i][0], q[1] - b[i][1]) : 999)));
    say(a.length > 60 && gap < 1, `竜が攻撃で押されない（${stage}）`, `ずれ ${gap.toFixed(1)}・${a.length} 点`);
  };
  // INTENDED の赤い竜：強く当て続けても、どの段でも、全部の技を最後まで 1 回は見てから次へ進む（need は段ごとの技の数。draco.js の PLAN）
  const cycle = async (q) => {
    const p = await page(`?auto=ruby&god&norender&stage=patmos&intended&bossonly${q}`, FREEZE);
    const r = await p.evaluate(async () => {
      const g = window.__game, seen = [], need = [2, 2, 2, 2, 2, 3, 2, 1];
      let lv = -1, cur = null, lit = -1;
      for (let i = 0; i < 60 * 1000 && !g.cleared; i++) {
        g.modalQueue.length = 0; g.state = 'play'; g.weapons = []; g.update(1 / 60);
        if (i % 600 === 0) await new Promise((f) => setTimeout(f, 1));
        const e = g.boss, n = e && e.nd;
        if (!n || !n.H || g.duel.cine || g.duel.cut || n.mode !== 'roam') continue;
        if (n.lv !== lv) { lv = n.lv; seen[lv] = new Set(); cur = null; }
        const k = n.c ? n.c.k : null;
        if (k !== cur) { if (cur) seen[lv].add(cur); cur = k; }
        // 1 秒に体力の 2% を削る火力（INTENDED で実際に出るのは、いちばん強い 10 秒間でも 1.5% ほど）
        g.damage(e, (e.maxHp * 0.02) / 60, { dot: true });
        // ボムと復活の光も、段ごとに 1 回
        if (g.duel && lv !== lit && e.openT > 0) { lit = lv; g.jewelFlash(true); }
      }
      return { 倒した: g.cleared, 見た技: seen.map((s) => s.size).join(), 足りない段: need.flatMap((c, i) => (seen[i] && seen[i].size >= c ? [] : [i])).join() };
    });
    say(r.倒した && !r.足りない段, `INTENDED の赤い竜は、どの段でも技をひと通り見せる${q}`, r);
    await p.context().close();
  };
  // ゲヘナ・ドラゴンの火の息：扇のまんなかにいても、予告に気づいて（0.3 秒）横へ動けば、工房なしの足の速さ（1 秒に 150）でも焼かれない。立ち止まっていれば焼かれる
  const breath = async () => {
    const p = await page('?auto=ruby&god&norender&stage=otoshi&intended&bossonly', FREEZE);
    const r = await p.evaluate(() => {
      const g = window.__game, P = g.player, step = () => { g.modalQueue.length = 0; g.state = 'play'; g.weapons = []; g.update(1 / 60); }, hurt = g.hurtPlayer, out = {};
      for (let i = 0; i < 2000 && !(g.boss && g.boss.nd && g.boss.nd.mode === 'roam' && !g.duel.cine); i++) { step(); if (g.duel && g.duel.cine) g.duel.cine.tap = true; }
      const e = g.boss, n = e.nd, A = g.duel.arena;
      let hits = 0;
      g.hurtPlayer = () => { hits++; };
      for (const late of [false, true]) for (const v of [150, 0]) for (const d of [150, 250, 330, 375]) {
        e.hp = e.maxHp * (late ? 0.4 : 0.9);
        g.ebullets.length = g.warns.length = 0; Object.assign(n, { mode: 'roam', fan: 99, cd: 0, i: 0 });
        e.x = n.hx = (A.x0 + A.x1) / 2; e.y = n.hy = A.y0 + 160;
        const x0 = e.x - 80;
        P.x = x0; P.y = e.y + d; hits = 0;
        let dx = 0;
        for (let i = 0; i < 400; i++) { step(); if (n.mode !== 'breath' && i > 5) break; if (n.mode === 'breath' && n.t > 0.3) dx += v / 60; P.x = x0 + dx; P.y = e.y + d; }
        (out[v ? '逃げた' : '立っていた'] ||= []).push(hits);
      }
      g.hurtPlayer = hurt;
      return out;
    });
    say(r.逃げた.every((x) => !x) && r.立っていた.every((x) => x > 0), '火の息は、気づいて動けば避けられる', r);
    await p.context().close();
  };
  // BOSS モードで、ボスを待っている間も描ける（道中の仕掛けが無いので、仕掛けの状態を読むと止まる）
  const wait = async (id) => {
    const p = await page(`?auto=ruby&god&norender&rush=ruby&stage=${id}`, FREEZE);
    const r = await p.evaluate(() => { const g = window.__game, out = []; for (let i = 0; i < 100; i++) { g.modalQueue.length = 0; g.state = 'play'; g.update(1 / 60); if (i % 30 === 0) { try { g.render(); } catch (e) { out.push(e.message); } } } return { ボス: !!g.boss, 例外: out }; });
    say(!r.ボス && !r.例外.length, `BOSS モードの待ち時間も描ける（${id}）`, r);
    await p.context().close();
  };

  // 赤い竜の偽の撃破：一度見たセーブでも、本物と同じだけ待たせる（曲も本物ならリザルトが出る時刻まで止めない）。BOSS モードはすぐ
  const feint = async (rush) => {
    const p = await page(`?auto=ruby&god&norender&stage=patmos${rush ? '&rush=ruby' : '&intended&bossonly'}`, FREEZE);
    const r = await p.evaluate(async (rush) => {
      const g = window.__game, { audio } = await import('/js/audio.js'), { CLEAR_WAIT } = await import('/js/stages.js'), stop = audio.stopBgm;
      window.__save.seen.dracoFeint = window.__save.seen.dracoScene = true;
      const step = () => { g.modalQueue.length = 0; g.state = 'play'; g.weapons = []; g.update(1 / 60); };
      for (let i = 0; i < 60 * 90 && !g.feint; i++) { step(); const e = g.boss; if (i % 10 === 0 && e && !(e.invulnT > 0)) g.damage(e, e.maxHp * 0.3, { fixed: true }); }
      const F = g.feint, at = [];
      if (!F) return { 偽の撃破: false };
      audio.stopBgm = function () { at.push(+F.t.toFixed(1)); return stop.call(this); };
      for (let i = 0; i < 60 * 40 && g.feint; i++) step();
      return { 待ち: +F.t.toFixed(1), 曲が止まる: at[0], ok: rush ? F.t < 2 : F.t > CLEAR_WAIT + 2 && Math.abs(at[0] - CLEAR_WAIT) < 0.15 };
    }, rush);
    say(r.ok, `赤い竜の偽の撃破${rush ? '（BOSS モード）' : ''}`, r);
    await p.context().close();
  };

  return [
    heal, breath, () => feint(false), () => feint(true), () => cycle(''), () => cycle('&stgmode'), ...['otoshi', 'gnita', 'hvergelmir', 'patmos'].map((id) => () => wait(id)),
    ...['otoshi', 'puchai', 'huisne', 'gnita', 'hesperis', 'izumo', 'hvergelmir', 'patmos'].map((id) => () => firm(id)),
    ...['coagulatio', 'gnita', 'hesperis', 'izumo', 'hvergelmir', 'patmos'].map((id) => () => strips(id)),
    ...['end', 'skip', 'save'].map((how) => () => dragon('puchai', how)), () => dragon('huisne', 'end'),
    ...['gnita', 'hesperis', 'izumo', 'hvergelmir', 'patmos'].flatMap((id) => ['end', 'save'].map((how) => () => dragon(id, how))),
  ];
};
