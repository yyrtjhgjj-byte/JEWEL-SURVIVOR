// アクセサリーの点検：箱を開けた数だけ手に入るか・途中保存と再開・リザルトの鑑定・解放の演出・ステータスへの掛かり方・転生の合流。1 分ほど
// 使い方：node tools/test/gear.js [画像を残すフォルダ]   （gear*.js・第5章の箱・精算・途中保存を変えたとき）
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123', DIR = process.argv[2];
let bad = 0;
const ok = (name, v, note = '') => { if (!v) bad++; console.log(`${v ? 'ok ' : 'NG '} ${name}${note !== '' ? `　${note}` : ''}`); };
(async () => {
  const b = await chromium.launch();
  const open = async (size = { width: 375, height: 667 }) => {
    const p = await (await b.newContext({ viewport: size, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
    p.on('pageerror', (e) => ok('例外', false, e.stack.slice(0, 300)));
    p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) ok('エラー', false, m.text().slice(0, 300)); });
    await p.goto(BASE + '/');
    await p.waitForFunction(() => window.__save);
    // 第5章まで進んだセーブ
    await p.evaluate(async () => {
      const { todayStr } = await import('/js/util.js'), { persist } = await import('/js/save.js'), { STAGES, noteOpened } = await import('/js/stages.js'), { ACHIEVEMENTS } = await import('/js/data.js');
      const s = window.__save;
      s.login = { last: todayStr(), days: 1 };
      for (const st of STAGES.slice(0, 23)) s.stages[st.id] = { cleared: true, heat: 0, best: 600, fast: 90 };
      s.stats.runs = 30; s.stats.clears = 23; Object.assign(s.seen, { nestTut: true, trioTip: true, howto: true });
      for (const a of ACHIEVEMENTS) if (!a.need) s.achievements[a.id] = true;
      s.unlockQ = []; noteOpened(s); persist();
    });
    return p;
  };
  const shot = async (p, n) => { if (DIR) await p.screenshot({ path: `${DIR}/${n}.png` }); };
  const st = (p) => p.evaluate(() => { const g = JSON.parse(localStorage.getItem('jewel-survivor-save-v1')); return { gear: g.gear || null, coins: g.coins, pend: g.pendingRun ? { gear: (g.pendingRun.gear || []).length, res: ((g.pendingRun.resume || {}).gearGot || []).length } : null, q: g.unlockQ || [] }; });
  // 箱を n 個、自機の足元で開ける
  const openBoxes = (p, n) => p.evaluate((k) => { const g = window.__game, h = g.hazards; for (let i = 0; i < k; i++) h.gm.open(h, { x: g.player.x + 60, y: g.player.y - 40 }); }, n);

  const run = async () => {
    const p = await open();
    ok('手に入れるまでタブは無い', await p.evaluate(() => { const n = document.querySelector('#nav-gear'); return !n || n.classList.contains('gone') || !n.offsetWidth; }));
    ok('手に入れるまでヘルプに無い', await p.evaluate(async () => { const H = await import('/js/howto.js'); return !H.helpIndexHTML().includes('data-topic="accessory"') && H.helpTopics().gear.jp !== 'アクセサリー'; }));
    const names = () => p.evaluate(async () => (await import('/js/ui.js')).achList().filter((a) => a.need).map((a) => a.id).join());
    ok('手に入れるまで実績に無い', await names() === '');
    // チュートリアルでは何も出ない
    const nest = await p.evaluate(async () => (await import('/js/stages.js')).STAGES[22].id), tut = await p.evaluate(async () => (await import('/js/stages.js')).TUT_STAGE.id);
    await p.goto(`${BASE}/?auto=ruby&god&stage=${tut}`);
    await p.waitForFunction(() => window.__game && window.__game.state === 'play');
    await openBoxes(p, 2);
    ok('チュートリアルでは落ちない', await p.evaluate(() => window.__game.gearGot.length === 0 && window.__game.hazards.s.cases.length === 0));
    await p.goto(`${BASE}/?auto=ruby&god&stage=${nest}&heat=1000`);
    await p.waitForFunction(() => window.__game && window.__game.state === 'play');
    await p.waitForTimeout(500);
    await openBoxes(p, 1);
    await p.waitForTimeout(400);
    await shot(p, 'run1');
    await p.waitForTimeout(700);
    await shot(p, 'run2');
    await openBoxes(p, 5);
    await p.waitForTimeout(300);
    const got = await p.evaluate(() => window.__game.gearGot);
    ok('箱 1 つにつき 1 個', got.length === 6, got.map((x) => `★${x.r}`).join(' '));
    // 途中保存 → 読み込み直し → 再開
    await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    const a = await st(p);
    ok('途中保存に残る', a.pend && a.pend.gear === 6 && a.pend.res === 6 && !a.gear, JSON.stringify(a.pend));
    await p.goto(BASE + '/');
    await p.waitForSelector('#rs-go', { timeout: 40000 });
    await p.click('#rs-go');
    await p.waitForFunction(() => window.__game && ['play', 'modal'].includes(window.__game.state));
    ok('再開しても同じ中身', JSON.stringify(await p.evaluate(() => window.__game.gearGot)) === JSON.stringify(got));
    // ★5 を 1 つ混ぜて、リタイア
    await p.evaluate(async () => { const C = await import('/js/gear-core.js'); const g = window.__game; g.gearGot[5] = C.rollGear(['ruby'], 0, 6, { slot: 'ring', rank: 5, gem: 'ruby' }); g.modalQueue.length = 0; g.curModal = null; g.state = 'play'; document.querySelectorAll('#screens > *').forEach((x) => x.remove()); });
    await p.click('#pausebtn');
    await p.waitForTimeout(300);
    // 1 回目の押しで確認、2 回目で終わる
    await p.click('#quit');
    await p.waitForTimeout(500);
    if (await p.$('#quit')) await p.click('#quit');
    await p.waitForSelector('.gw-rev', { timeout: 8000 });
    await p.waitForTimeout(1200);
    await shot(p, 'result1');
    const c = await st(p);
    ok('精算で持ち物に入る', c.gear && c.gear.list.length === 6 && !c.pend && c.gear.n === 6);
    ok('解放の演出が控えている', c.q.includes('gear'));
    // 鑑定を終えるまで、リザルトのボタンは押せない
    ok('鑑定が先に開き、飛ばして進めない', await p.evaluate(() => { const r = document.querySelector('#again').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e.closest('.gw-rev'); }));
    await p.click('#gwall');
    await p.waitForSelector('.gw-show', { timeout: 15000 });
    await p.waitForTimeout(500);
    await p.click('.gw-show');
    await p.waitForTimeout(700);
    await shot(p, 'result3');
    // ★5 が続けて出ることもある
    for (let i = 0; i < 40 && !await p.evaluate(() => document.querySelector('#gwall').dataset.end); i++) { await p.evaluate(() => { const s = document.querySelector('.gw-show:not(.out)'); if (s) s.click(); }); await p.waitForTimeout(300); }
    await p.click('#gwall');
    await p.waitForTimeout(3200);
    await shot(p, 'result4');
    ok('鑑定のあとにリザルト', await p.evaluate(() => !document.querySelector('.gw-rev') && document.querySelectorAll('.gw-sc img').length === 6 && document.querySelectorAll('.rrow.show').length > 4));
    // ホームへ：タブの解放
    await p.click('#home');
    await p.waitForSelector('.ul', { timeout: 8000 });
    await p.waitForTimeout(3200);
    await shot(p, 'unlock');
    ok('解放の演出', await p.evaluate(() => document.querySelector('.ul-name').textContent === 'アクセサリー' && document.querySelector('#nav-gear').offsetWidth > 0));
    await p.click('.ul [data-r="go"]');
    await p.waitForSelector('.gear-screen', { timeout: 8000 });
    await p.waitForTimeout(500);
    await shot(p, 'gear');
    ok('実績に並ぶ（★6 はまだ出さない）', await names() === 'gear1,gearSet,gearReso,well1,gear100,gear4,gearParure,gearGreed,well200,gear5,gearCrown,gear500,gearFive', await p.evaluate(() => Object.keys(window.__save.achievements).filter((k) => /^(gear|well)/.test(k)).join()));
    // 着ける・投げる・★6 で、実績がその場で取れるか
    const have = (id) => p.evaluate((k) => !!window.__save.achievements[k], id);
    await p.evaluate(async () => {
      const G = await import('/js/gear.js'), C = await import('/js/gear-core.js'), s = window.__save;
      s.selected = 'ruby';
      const L = ['ring', 'neck', 'ear'].map((q) => C.rollGear(['ruby'], 0, 6, { slot: q, rank: 5, gem: 'ruby' }));
      G.addGear(L);
      s.gear.on = { neck: L[1].i, ear: L[2].i };
      window.__ring = L[0].i;
      G.showGearList('ring');
    });
    await p.waitForTimeout(500);
    await p.click(`.gw-cell[data-i="${await p.evaluate(() => window.__ring)}"]`);
    await p.waitForTimeout(200);
    if (await p.evaluate(() => /^着/.test(document.querySelector('[data-wear]').textContent))) await p.click('[data-wear]');
    await p.waitForTimeout(300);
    ok('着けたときの実績', (await Promise.all(['gearSet', 'gearReso', 'gearParure', 'gearCrown', 'gear5'].map(have))).every(Boolean));
    await shot(p, 'list');
    await p.evaluate(async () => {
      const G = await import('/js/gear.js'), C = await import('/js/gear-core.js'), s = window.__save;
      const { showable } = await import('/js/stages.js'), seen = async () => [(await import('/js/ui.js')).achList().some((a) => a.id === 'gear6'), showable(s).includes('gear6'), G.sixReady()].join();
      for (const st of (await import('/js/stages.js')).STAGES) (s.stages[st.id] ||= {}).cleared = true;
      s.gear.five = { ring: 39 };
      const near = await seen();
      s.gear.five = { ring: 38, ear: 2 };
      window.__before = near === 'false,false,false' && await seen() === 'true,true,true';
      G.addGear([C.rollGear(['ruby'], 0, 6, { rank: 6 })]);
      (await import('/js/ui.js')).getApp().checkMetaAchievements();
    });
    ok('★6 の実績と条件（★5 を合わせて 40 個）', await have('gear6') && await have('gearFive') && await p.evaluate(() => window.__before));
    await p.waitForTimeout(200);
    await p.evaluate(async () => (await import('/js/ui.js')).showZukan('trophy'));
    await p.waitForTimeout(700);
    await p.evaluate(() => document.querySelector('.arow[data-id="gear6"]').scrollIntoView({ block: 'end' }));
    await p.waitForTimeout(400);
    await shot(p, 'ach');
    ok('ヘルプに載る', await p.evaluate(async () => { const H = await import('/js/howto.js'); return H.helpIndexHTML().includes('data-topic="accessory"') && H.helpTopicHTML('accessory').includes('アクセサリー'); }));
    await p.close();
  };
  // 再開せずに精算したとき・ステータス・合流
  const calc = async () => {
    const p = await open({ width: 390, height: 844 });
    const nest = await p.evaluate(async () => (await import('/js/stages.js')).STAGES[23].id);
    await p.goto(`${BASE}/?auto=ruby&god&stage=${nest}`);
    await p.waitForFunction(() => window.__game && window.__game.state === 'play');
    await openBoxes(p, 3);
    await p.evaluate(() => window.dispatchEvent(new Event('pagehide')));
    await p.goto(BASE + '/');
    await p.waitForSelector('#rs-end', { timeout: 40000 });
    await p.click('#rs-end');
    await p.waitForTimeout(900);
    ok('精算だけのときも鑑定が開く', !!await p.$('.gw-rev'));
    const a = await st(p);
    ok('精算だけでも 1 回だけ入る', a.gear && a.gear.list.length === 3 && !a.pend);
    await p.goto(BASE + '/');
    await p.waitForTimeout(900);
    ok('読み込み直しても増えない', (await st(p)).gear.list.length === 3);
    // ステータス：着ける前と後の比
    const R = await p.evaluate(async () => {
      const C = await import('/js/gear-core.js'), { Game } = await import('/js/game.js'), { STAGES } = await import('/js/stages.js');
      const s = window.__save, ids = Object.keys(C.GEAR_FX), out = [];
      s.upgrades = { might: 5, crit: 1 };
      const mk = () => new Game(document.createElement('canvas'), new Proxy({}, { get: () => () => {} }), { charId: 'sapphire', heat: 0, stageId: STAGES[0].id });
      const wear = (fx) => { s.gear = { n: 3, list: [{ i: 1, s: 'ring', g: 'ruby', m: 'gold', r: 5, fx }], on: { ring: 1 }, five: {}, seen: {}, well: 0, auto: 0 }; };
      const key = { might: 'might', taken: 'guard' };
      s.gear = undefined;
      const S0 = { ...mk().stats };
      for (const k of ids) {
        const v = 0.2;
        wear([[k, v]]);
        const S = mk().stats, n = key[k] || k;
        const one = ['critDmg', 'breakUp', 'healUp'].includes(k), r = k === 'taken' ? (1 - S.guard) / (1 - (S0.guard || 0)) : one ? (1 + S[n]) / (1 + (S0[n] || 0)) : S[n] / S0[n];
        const want = k === 'cooldown' || k === 'taken' ? 1 - v : 1 + v;
        out.push([k, r, want, Object.keys(S0).filter((q) => typeof S0[q] === 'number' && Math.abs(S[q] - S0[q]) > 1e-9 && ![n, 'areaIn', 'mightOut', 'overIn', 'mightIn'].includes(q))]);
      }
      // もう出ない効果が、抽選に入っていないか
      const drop = new Set(); for (let i = 0; i < 4000; i++) for (const [k] of C.rollGear(['ruby'], 0, 6, { rank: 6 }).fx) drop.add(k);
      out.push(['抽選に移動速度が無い', drop.has('moveSpeed') ? 0 : drop.size, ids.length - 1, []]);
      // 共鳴：同じ宝石なら 1.1 倍
      s.gear = { n: 1, list: [{ i: 1, s: 'ring', g: 'sapphire', m: 'gold', r: 5, fx: [['might', 0.2]] }], on: { ring: 1 }, five: {}, seen: {}, well: 0, auto: 0 };
      out.push(['共鳴', mk().stats.might / S0.might, 1.22, []]);
      // 上限を超えた分は攻撃力へ
      s.gear = { n: 3, list: ['ring', 'neck', 'ear'].map((q, i) => ({ i: i + 1, s: q, g: 'ruby', m: 'gold', r: 6, fx: [['cooldown', 0.27]] })), on: { ring: 1, neck: 2, ear: 3 }, five: {}, seen: {}, well: 0, auto: 0 };
      const S = mk().stats;
      out.push(['上限を超えたクールダウン', S.cooldown, 0.35, []], ['　その分の攻撃力', S.might > S0.might ? 1 : 0, 1, []]);
      // 合流
      const P = { n: 4, list: [{ i: 1, s: 'ring', g: 'ruby', m: 'gold', r: 3, fx: [] }, { i: 4, s: 'ear', g: 'opal', m: 'gold', r: 2, fx: [] }], on: { ring: 1, ear: 4 }, five: { ring: 2 }, seen: { ring: 4 }, well: 10, auto: 0, six: true };
      const N = { n: 2, list: [{ i: 2, s: 'ring', g: 'topaz', m: 'silver', r: 5, fx: [] }], on: { ring: 2 }, five: { ring: 1, neck: 1 }, seen: { ring: 2 }, well: 5, auto: 1, six: true };
      const M = C.mergeGear(P, N), g = M.gear, on = C.wornOf(g).map((x) => x.g).join();
      s.gear = undefined;
      return { out, merge: { on, n: g.n, ids: g.list.map((x) => x.i).join(), five: JSON.stringify(g.five), well: g.well, six: g.six, back: M.back, only: C.mergeGear(undefined, N).gear.n, none: C.mergeGear(undefined, undefined).gear } };
    });
    for (const [k, r, w, other] of R.out) ok(`効果 ${k}`, Math.abs(r - w) < 0.002 && !other.length, `×${r.toFixed(3)}${other.length ? ` ほかも動いた：${other}` : ''}`);
    const m = R.merge;
    ok('転生の合流', m.on === 'topaz,opal' && m.n === 6 && m.ids === '1,4,6' && m.five === '{"ring":3,"neck":1}' && m.well === 15 && m.six && m.back === 500000000 && m.only === 2 && !m.none, JSON.stringify(m));
    await p.close();
  };
  await Promise.all([run(), calc()]);
  await b.close();
  console.log(bad ? `NG ${bad} 件` : '全部 ok');
  process.exit(bad ? 1 : 0);
})();
