// 子竜と竜の呼び出し：卵の現れる条件・孵化・選別と順位・食べさせた数と取り消し・技・連れて行くかの切り替え・戦い（弾を食べる・群れで弱まる・途中保存）・呼び出しの条件と報酬・転生の合流
//@ on: js/whelp*.js js/call*.js js/gear-pick.js js/gear-core.js js/main.js js/rebirth.js
//@ sec: 40
// 使い方：node tools/test/whelp.js [画像を残すフォルダ]
const { here, hear, launch, film, tally } = require('../lib.js');
const BASE = here(), DIR = process.argv[2], T = tally(), ok = (name, v, note) => T.ok(name, v, note);
(async () => {
  const b = await launch('fast');
  // n6 個の★6 を持ち、第5章までクリアしたセーブ。heat は STAGE 24 をクリアした HEAT
  const open = async ({ n6 = 60, heat = 99999, whelp = null, size = { width: 375, height: 667 } } = {}) => {
    const p = await (await b.newContext({ viewport: size, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
    hear(p, (m) => ok('エラー', false, m));
    await p.goto(BASE + '/');
    await p.waitForFunction(() => window.__save);
    await p.evaluate(async ({ n6, heat, whelp }) => {
      const { todayStr } = await import('/js/util.js'), { persist } = await import('/js/save.js'), { STAGES, noteOpened } = await import('/js/stages.js'), { ACHIEVEMENTS, GEMS } = await import('/js/data.js'), C = await import('/js/gear-core.js'), U = await import('/js/ui.js');
      const s = window.__save; let sd = 7; const rng = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
      s.login = { last: todayStr(), days: 1 };
      for (const st of STAGES) s.stages[st.id] = { cleared: true, heat: st.id === 'puchai' ? heat : 0, best: 600, fast: 90 };
      s.stats.runs = 30; s.stats.clears = 23; s.coins = 1000; Object.assign(s.seen, { nestTut: true, trioTip: true, howto: true, six: true, wish: true, gear6: true });
      for (const a of ACHIEVEMENTS) if (!a.need) s.achievements[a.id] = true;
      s.gear = { n: n6, six: true, top: 6, on: {}, list: Array.from({ length: n6 }, (_, i) => ({ ...C.rollGear(Object.keys(GEMS), 9, 6, { rank: 6 }, rng), i: i + 1 })) };
      if (whelp) s.whelp = whelp;
      noteOpened(s); s.unlockQ = []; persist(); U.getApp().toTitle();
    }, { n6, heat, whelp });
    await p.waitForTimeout(500);
    return p;
  };
  const shot = async (p, n) => { if (DIR) await p.screenshot({ path: `${DIR}/${n}.png` }); };
  const st = (p) => p.evaluate(() => { const s = window.__save, W = s.whelp || {}; return { six: s.gear.list.filter((x) => x.r === 6).length, fine: s.gear.list.filter((x) => x.r === 7).length, lv: W.lv, ate: W.ate, got: (W.got || []).join(), won: JSON.stringify(W.won), last: (W.last || []).length, coins: s.coins, heat: s.stages.puchai.heat, fast: s.stages.puchai.fast, rough: JSON.stringify(s.rough), runs: s.stats.clears }; });
  const born = { lv: 20, xp: 0, ate: 30, on: ['ball'], got: ['ball'], won: {} };

  // ---- 画面：卵 → 孵化 → 選別 → 食べさせる → 取り消す
  const screen = async () => {
    const q = await open({ n6: 29 });
    ok('★6 が 29 個では、まだ何も無い', await q.evaluate(async () => !document.querySelector('.th-whelp') && !(await import('/js/howto.js')).helpIndexHTML().includes('data-topic="whelp"') && !(await import('/js/ui.js')).achList().some((a) => a.need === 'whelp')));
    await q.evaluate(async () => { const G = await import('/js/gear.js'), C = await import('/js/gear-core.js'), U = await import('/js/ui.js'); G.addGear([C.rollGear(['ruby'], 9, 6, { rank: 6 })]); U.getApp().toTitle(); });
    await q.waitForTimeout(300);
    ok('30 個目で、ホームに卵が現れる', await q.evaluate(() => !!document.querySelector('.th-whelp.egg') && window.__save.gear.n6 === 30));
    await q.context().close();
    const p = await open();
    // 動く場面：飛び散るかけらが小さい粒か（画面の部品の幅が効くと、横長の棒になる）。画像を残すときは、途中のコマも撮る
    const move = async (n, name, act) => { const c = p.waitForFunction(() => { const L = [...document.querySelectorAll('.wh-crumb')]; return L.length > 0 && Math.max(...L.flatMap((x) => [x.offsetWidth, x.offsetHeight])); }, null, { polling: 16 }); await (DIR ? film(p, `${DIR}/${n}`, 4200, 14, act) : act()); const w = await (await c).jsonValue(); ok(`${name}のかけらは、小さい粒`, w < 12, `${w}px`); };
    await p.click('.th-whelp'); await p.waitForTimeout(500); await shot(p, 'egg');
    await move('hatch', '卵', () => p.click('#whhatch')); await p.waitForSelector('.wh.born', { timeout: 9000 });
    ok('孵化すると Lv1', (await st(p)).lv === 1);
    await p.click('#whfeed'); await p.waitForSelector('.wf-c'); await shot(p, 'food');
    const count = () => p.evaluate(() => [...document.querySelectorAll('.wf-c')].map((c) => +c.classList.contains('eat')).join('')), base = await count();
    ok('良いものが先に並び、あとの分だけが選ばれている', /^0+1+$/.test(base), base);
    await p.click('.wf-c:nth-child(1)'); ok('押すと入れ替わる', (await count())[0] === '1');
    await p.click('[data-lock]'); ok('鍵をかけると残る', (await count())[0] === '0');
    await p.click('.wf-c:nth-child(1)'); ok('鍵をかけたものは選べない', (await count())[0] === '0');
    // 指で横になぞる → 通った分だけ変わる。縦に動かしたときは選ばない
    const cdp = await p.context().newCDPSession(p), at = (k) => p.evaluate((k) => { const r = document.querySelectorAll('.wf-c')[k].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, k), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 1 }] });
    const drag = async ([x0, y0], [x1, y1]) => { await touch('touchStart', x0, y0); for (let i = 1; i <= 10; i++) { await touch('touchMove', x0 + ((x1 - x0) * i) / 10, y0 + ((y1 - y0) * i) / 10); await p.waitForTimeout(12); } await touch('touchEnd'); await p.waitForTimeout(150); };
    await drag(await at(1), await at(4)); ok('横になぞると、まとめて選べる', (await count()).slice(0, 6) === '011110', (await count()).slice(0, 6));
    const was = await count(), A = await at(12); await drag(A, [A[0] + 3, A[1] - 120]); ok('縦に動かすと、選ばずに送る', (await count()) === was && await p.evaluate(() => document.querySelector('#wfscroll').scrollTop > 40));
    await p.click('[data-keep="0"]'); ok('「全部」で、何も選ばれていない', !(await count()).includes('1') && await p.evaluate(() => document.querySelector('.wf [data-go]').disabled));
    await p.click('[data-keep="3"]'); const n = (await count()).split('1').length - 1; await move('eat', '食べたとき', () => p.click('.wf [data-go]'));
    await p.waitForFunction((n) => window.__save.whelp.ate === n && !document.querySelector('#whundo').classList.contains('hidden'), n, { timeout: 9000 });
    const s1 = await st(p); ok('食べた数だけ減って、育つ', s1.six === 60 - n && s1.lv > 5 && s1.last === n, JSON.stringify(s1)); await shot(p, 'fed');
    await p.click('#whundo'); await p.waitForTimeout(2400); const s2 = await st(p); ok('取り消すと、元のとおり', s2.six === 60 && s2.lv === 1 && s2.ate === 0 && s2.last === 0, JSON.stringify(s2));
    await p.context().close();
  };
  // ---- 順位：どの目的でも、いちばん強い組の 3 つは 1 位（食べさせる側に入らない）。両立も見る
  const ranks = async () => {
    const p = await open({ n6: 90 });
    const r = await p.evaluate(async () => {
      const P = await import('/js/gear-pick.js'), C = await import('/js/gear-core.js'), s = window.__save, R = P.rankAll(s.gear.list), all = P.pickAll(s.gear.list, [], 3), bad = [];
      for (const k of ['life', 'coin', 'luck']) for (const i of Object.values(all[k].on)) if (R.get(i).n[k] > 1) bad.push(`${k} ${R.get(i).n[k]}位`);
      for (const i of Object.values(all.atk[1].on)) if (R.get(i).n.atk > 1) bad.push(`atk ${R.get(i).n.atk}位`);
      const t = (on) => { const q = C.gearTotal(s.gear.list.filter((x) => Object.values(on).includes(x.i)), s.selected); return q; };
      return { bad, pairs: Object.keys(P.PAIRS).every((k) => [...R.values()].some((o) => o.n[k] === 1)), n: [...R.values()].filter((o) => o.top <= 3).length, t: !!t(all.coin.on) };
    });
    ok('最強の組の品は、どの目的でも 1 位', !r.bad.length && r.pairs, r.bad.join('・')); ok('3 位まで残すと、半分より少ない', r.n > 9 && r.n < 45, String(r.n));
    await p.context().close();
  };
  // ---- 呼び出し：条件・始まり・報酬は初回だけ・ふだんの戦利品と記録には影響しない
  const calls = async () => {
    const q = await open({ heat: 99998, whelp: born });
    ok('HEAT 99998 では呼び出せない', await q.evaluate(async () => { const U = await import('/js/ui.js'); window.__save.selectedStage = 'puchai'; U.showStageSelect(); return !document.querySelector('[data-call]'); }));
    await q.context().close();
    const p = await open({ whelp: born });
    // 実績のごほうびのコインが途中で入ると、比べる値がずれるので、先に全部取っておく
    await p.evaluate(async () => { for (const a of (await import('/js/data.js')).ACHIEVEMENTS) window.__save.achievements[a.id] = true; });
    const win = async (n, won = true) => {
      await p.evaluate(({ n, won }) => { document.querySelectorAll('#screens > *').forEach((x) => x.remove()); return import('/js/ui.js').then((U) => { U.getApp().startGame('ruby', { call: { id: 'puchai', n } }); const g = window.__game; window.__at = [g.level, g.heat, !!g.whelp, g.coins]; window.__mess = new Set(); const K = setInterval(() => { const e = g.boss; if (!g.duel) window.__mess.add('道中'); if (g.modalQueue.length || g.state === 'modal') window.__mess.add('画面待ち'); if (g.pickups.some((x) => /chest/.test(x.kind))) window.__mess.add('宝箱'); if (g.duel && g.duel.cine) g.duel.cine.tap = true; if (!won) { if (g.clock > 3) { clearInterval(K); g.state = 'over'; g.hooks.gameOver(g.results(), false); } return; } g.player.hp = g.player.maxHp; if (e && !(e.invulnT > 0)) g.damage(e, e.maxHp * 0.3, { fixed: true }); if (g.cleared) clearInterval(K); }, 60); }); }, { n, won });
      await p.waitForSelector('.result-screen', { timeout: 30000 }); await p.waitForTimeout(600); return p.evaluate(() => ({ at: window.__at, mess: [...window.__mess].join(), gear: document.querySelectorAll('.gw-rev .gw-card').length, learned: (document.querySelector('.wh-new b') || {}).textContent, up: document.querySelector('.result-head').textContent.includes('解放') }));
    };
    await p.evaluate(async () => { const U = await import('/js/ui.js'); window.__save.selectedStage = 'puchai'; U.showStageSelect(); }); await p.click('.stage-card.sel [data-call]'); await p.waitForSelector('.cl'); await p.waitForTimeout(300); await shot(p, 'call');
    ok('HEAT 99999 で倒した竜だけ呼び出せる', await p.evaluate(() => document.querySelector('#clname').textContent === 'ズメイ' && !document.querySelector('.cl-nav')));
    const s0 = await st(p), r0 = await win(1, false); ok('Lv 200・HEAT 500K で始まり、子竜も来る', r0.at.join() === '200,500000,true,0', r0.at.join()); ok('すぐ竜の場面から始まり、雑魚の時間も宝箱の画面も無い', r0.mess === '', r0.mess); ok('負けると、何も変わらない', JSON.stringify(await st(p)) === JSON.stringify(s0) && !r0.learned && !r0.gear);
    const r1 = await win(1), s1 = await st(p); ok('強さ 1 に勝つと、技を覚える', !r1.mess && r1.learned === '3方向' && r1.up && s1.got === 'ball,three' && s1.won === '{"puchai":1}' && !r1.gear, JSON.stringify([r1, s1]));
    const r2 = await win(2), s2 = await st(p); ok('強さ 2 に勝つと、極上が 1 個', r2.gear === 1 && s2.fine === 1 && s2.won === '{"puchai":2}', JSON.stringify([r2, s2]));
    const r3 = await win(2), s3 = await st(p); ok('同じ強さにもう一度勝っても、報酬は無い', !r3.gear && !r3.learned && !r3.up && s3.fine === 1);
    ok('コイン・原石・ステージの記録は変わらない', ['coins', 'heat', 'fast', 'rough', 'runs', 'six'].every((k) => s3[k] === s0[k]), JSON.stringify([s0, s3]));
    ok('極上の値は、どれも最大', await p.evaluate(async () => { const C = await import('/js/gear-core.js'), x = window.__save.gear.list.find((q) => q.r === 7); return x.fx.length === 5 && x.fx.every(([k, v]) => Math.abs(v - C.GEAR_FX[k].v * 1.25) < 0.001); }));
    await p.context().close();
  };
  // ---- 出撃設定の「子竜を連れて行く」：かえってから出る。切ると、ステージ・BOSS モード・呼び出しのどれにも付いてこない
  const toggle = async () => {
    const egg = await open({ n6: 60 }), sheet = (q) => q.evaluate(async () => { const U = await import('/js/ui.js'); window.__save.selectedStage = 'puchai'; window.__save.stageTab = null; U.showStageSelect(); document.querySelector('#stg-opt-btn').click(); });
    await sheet(egg); await egg.waitForSelector('#stg-sht-body .toggle-row'); ok('卵のうちは、切り替えを出さない', await egg.evaluate(() => !document.querySelector('#pet'))); await egg.context().close();
    const p = await open({ whelp: born }), joins = () => p.evaluate(async () => { const U = await import('/js/ui.js'), out = []; for (const o of [{ stageId: 'wastes', heat: 0 }, { stageId: 'wastes', rush: { w: ['ruby'], p: [] } }, { call: { id: 'puchai', n: 1 } }]) { document.querySelectorAll('#screens > *').forEach((x) => x.remove()); U.getApp().startGame('ruby', o); out.push(+!!window.__game.whelp); window.__game.state = 'over'; } return out.join(''); });
    ok('始めは、連れて行く', await joins() === '111');
    await sheet(p); await p.waitForSelector('#pet.on'); await p.waitForTimeout(400); await shot(p, 'toggle'); await p.click('#pet');
    ok('切ると、設定の帯に出る', await p.evaluate(() => window.__save.whelp.off && !document.querySelector('#pet.on') && document.querySelector('#stg-opt-btn').textContent.includes('子竜 なし'))); ok('切ると、どこにも付いてこない', await joins() === '000');
    await p.evaluate(async () => { const U = await import('/js/ui.js'); document.querySelectorAll('#screens > *').forEach((x) => x.remove()); window.__save.stageTab = 'boss'; window.__save.rushStage = 'puchai'; U.showStageSelect(); }); await p.click('#opts #pet'); ok('BOSS モードの設定からも入れられる', await p.evaluate(() => !window.__save.whelp.off && !!document.querySelector('#opts #pet.on')) && await joins() === '111');
    await p.context().close();
  };
  // ---- ふだんの戦い：付いてくる・弾を食べる・群れで弱まる・途中保存。INTENDED には付いてこない。転生の合流
  const fights = async () => {
    const p = await open({ whelp: { ...born, on: ['slash'], got: ['ball', 'slash'] } });
    const r = await p.evaluate(async () => {
      const U = await import('/js/ui.js'), R = await import('/js/rebirth.js'), W = await import('/js/whelp.js'); window.requestAnimationFrame = () => 0;
      const go = (o) => { document.querySelectorAll('#screens > *').forEach((x) => x.remove()); U.getApp().startGame('ruby', o); return window.__game; }, out = {};
      out.intended = !go({ stageId: 'wastes', intended: true }).whelp;
      const g = go({ stageId: 'wastes', heat: 0 }), w = g.whelp, step = (n) => { for (let i = 0; i < n; i++) { g.modalQueue.length = g.pendingLevels = 0; if (g.state === 'modal') g.state = 'play'; g.player.hp = g.player.maxHp; g.player.iT = 1; g.update(1 / 60); } };
      step(90);
      // 自機へ向かう弾を 1 つ：食べて消える
      w.biteT = 0; const p0 = g.player, b0 = { x: p0.x + 150, y: p0.y, vx: -260, vy: 0, r: 8, dmg: 1, life: 6 }; g.ebullets.push(b0); step(40); out.ate = w.ate === 1 && b0.life <= 0;
      // 斬撃が 1 列に並んだ 4 体を貫く：2 体目から弱まる（先に飛んでいた分は、数えないように片づけてから）
      g.enemies.length = w.shots.length = w.acts.length = 0; const hits = [], f = g.damage; for (let i = 0; i < 4; i++) { const e = g.spawnEnemy(g.stage.waves[0][1][0], p0.x - 90 - i * 46, p0.y + 9); e.hp = e.maxHp = 1e12; e.speed = 0; } g.damage = function (e, v, o) { if (o && o.silent) hits.push(Math.round(v)); return f.call(this, e, v, o); }; w.ate = 0; for (let i = 0; i < 300 && hits.length < 4; i++) { w.dps = 1e4; w.biteT = 9; step(1); } g.damage = f; out.hits = hits.join(); out.fade = hits.length >= 3 && hits[1] < hits[0] * 0.6 && hits[2] < hits[1];
      w.dmg = 12345; const snap = JSON.parse(JSON.stringify(g.snapshot())); out.res = g.results().whelp.dmg === 12345; const g2 = go({ stageId: 'wastes', heat: 0, resume: snap }); out.resume = g2.whelp.dmg === 12345;
      const m = W.mergeWhelp({ lv: 10, xp: 0, ate: 12, on: ['flame'], got: ['ball', 'flame'], won: { puchai: 3, otoshi: 1 } }, { lv: 0, xp: 0, ate: 0, on: ['ball'], got: ['ball'], won: { puchai: 1 } }); out.merge = m.ate === 12 && m.off === false && m.lv === W.grown({ lv: 1, xp: 0 }, 12).lv && m.on.join() === 'flame' && m.won.puchai === 3 && m.won.otoshi === 1;
      const L = R.mergeLives({ ...JSON.parse(JSON.stringify(window.__save)), whelp: { lv: 5, xp: 0, ate: 4, on: ['ball'], got: ['ball'], won: {} } }, { ...JSON.parse(JSON.stringify(window.__save)), whelp: { lv: 3, xp: 0, ate: 2, on: ['ball'], got: ['ball'], won: { otoshi: 2 } } }); out.lives = L.whelp.ate === 6 && L.whelp.won.otoshi === 2;
      return out;
    });
    ok('INTENDED には付いてこない', r.intended); ok('自機に向かう弾を食べる', r.ate); ok('貫通する技は、2 体目から弱まる', r.fade, r.hits); ok('リザルトに与えた分が入る', r.res); ok('途中から再開しても、与えた分が続く', r.resume); ok('転生の合流：食べた数は足し、勝った強さは良いほう', r.merge && r.lives);
    await p.context().close();
  };
  await Promise.all([screen(), ranks(), calls(), fights().then(toggle)]);
  await b.close();
  T.end();
})();
