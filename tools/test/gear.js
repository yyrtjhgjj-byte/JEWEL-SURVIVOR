// アクセサリー：箱を開けた数だけ手に入るか・途中保存と再開・鑑定・討伐の成否での増減・解放の演出・ステータスへの掛かり方・転生の合流・マイセット・おまかせ編成・祈願・戦闘力
//@ on: js/gear.js js/gear-core.js js/gear-pick.js js/hazards5.js js/main.js
//@ sec: 45
// 使い方：node tools/test/gear.js [画像を残すフォルダ]
const fs = require('fs'), path = require('path');
const { ROOT, here, hear, launch, tally } = require('../lib.js');
const BASE = here(), DIR = process.argv[2], T = tally(), ok = (name, v, note) => T.ok(name, v, note);
(async () => {
  const b = await launch('fast');
  const open = async (size = { width: 375, height: 667 }) => {
    const p = await (await b.newContext({ viewport: size, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
    hear(p, (m) => ok('エラー', false, m));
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
    // ★5 を 4 つ混ぜて、リタイア（倒せずに終わるので、6 個のうち 3 個を失う。残りに必ず★5 がある）
    await p.evaluate(async () => { const C = await import('/js/gear-core.js'); const g = window.__game; for (const i of [2, 3, 4, 5]) g.gearGot[i] = C.rollGear(['ruby'], 0, 6, { slot: 'ring', rank: 5, gem: 'ruby' }); g.modalQueue.length = 0; g.curModal = null; g.state = 'play'; document.querySelectorAll('#screens > *').forEach((x) => x.remove()); });
    await p.click('#pausebtn');
    await p.waitForTimeout(300);
    // 1 回目の押しで確認、2 回目で終わる
    await p.click('#quit');
    await p.waitForTimeout(500);
    ok('リタイアの前に、失う数を知らせる', /6 個のうち、3 個/.test(await p.evaluate(() => (document.querySelector('.gear-risk') || {}).textContent || '')));
    await shot(p, 'retire');
    if (await p.$('#quit')) await p.click('#quit');
    await p.waitForSelector('.gw-rev', { timeout: 8000 });
    await p.waitForTimeout(1200);
    await shot(p, 'result1');
    const c = await st(p);
    ok('倒せずに終わると、半分だけ持ち物に入る', c.gear && c.gear.list.length === 3 && !c.pend && c.gear.n === 3);
    ok('解放の演出が控えている', c.q.includes('gear'));
    // 鑑定を終えるまで、リザルトのボタンは押せない
    ok('鑑定が先に開き、飛ばして進めない', await p.evaluate(() => { const r = document.querySelector('#again').getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e.closest('.gw-rev'); }));
    await p.waitForSelector('#gwgo:not([disabled])', { timeout: 8000 });
    await shot(p, 'lose');
    ok('失った数', await p.evaluate(() => document.querySelectorAll('.gw-card.gone').length === 3 && /^3 個/.test(document.querySelector('.gw-sunk').textContent)));
    await p.click('#gwgo');
    await p.waitForTimeout(900);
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
    ok('鑑定のあとにリザルト', await p.evaluate(() => !document.querySelector('.gw-rev') && document.querySelectorAll('.gw-sc img').length === 3 && document.querySelectorAll('.rrow.show').length > 4));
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
    // 箱から 3 個、竜から 3 個（赤い竜の偽の撃破でもらって、そのあと倒れたとき）
    await openBoxes(p, 3);
    const orig = await p.evaluate(() => { const g = window.__game; g.hazards.gm.spoils(g.hazards, { x: g.player.x, y: g.player.y - 90 }); window.dispatchEvent(new Event('pagehide')); return g.gearGot; });
    await p.goto(BASE + '/');
    await p.waitForSelector('#rs-end', { timeout: 40000 });
    await p.click('#rs-end');
    await p.waitForTimeout(900);
    ok('精算だけのときも鑑定が開く', !!await p.$('.gw-rev'));
    const a = await st(p);
    ok('精算だけでも 1 回だけ入る（6 個のうち 3 個を失う）', a.gear && a.gear.list.length === 3 && !a.pend);
    // 竜からもらった分は、失ったあとも飾り金具のケース。倒せていないので、討伐ボーナスとは書かない
    const same = (x, y) => JSON.stringify([x.s, x.g, x.m, x.r, x.fx]) === JSON.stringify([y.s, y.g, y.m, y.r, y.fx]), kept = a.gear.list.filter((x) => orig.slice(3).some((y) => same(x, y))).length, fine = () => p.evaluate(() => [...document.querySelectorAll('.gw-card .c0')].filter((x) => /\/fine_/.test(x.src)).length);
    const all = await fine();
    await p.waitForSelector('#gwgo:not([disabled])', { timeout: 8000 }); await p.click('#gwgo'); await p.waitForTimeout(300);
    ok('倒せなかったとき：竜からもらった分のケース', all === 3 && await fine() === kept && !await p.$('.gw-rt em'), `${all} ${await fine()} ${kept}`);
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
  // 鑑定：レア度の高い順に並び、低いほうから開く。大きく見せるのは、いちばん高いレア度のものだけ（★5 から、3 個まで）
  const reveal = async () => {
    const p = await open(), out = [];
    for (const ranks of [[5, 3, 6, 4, 5, 2], [5, 4, 5, 5, 3, 5, 5], [4, 1, 3]]) {
      await p.evaluate(async (ranks) => {
        const { revealGear } = await import('/js/gear.js'), { rollGear } = await import('/js/gear-core.js'), S = document.querySelector('#screens');
        const rank = (n) => n.className.match(/\br(\d)/)[1], R = window.__rev = { big: '', opened: '' };
        revealGear({ items: ranks.map((r, i) => ({ ...rollGear(['ruby'], 0, 6, { rank: r }), i: 900 + i })) });
        R.order = [...S.querySelectorAll('.gw-card')].map(rank).join('');
        if (window.__obs) window.__obs.disconnect();
        window.__obs = new MutationObserver((L) => { for (const m of L) { for (const n of m.addedNodes) if (n.classList && n.classList.contains('gw-show')) R.big += rank(n); if (m.type === 'attributes' && m.target.matches('.gw-card.open') && !m.target.__o) { m.target.__o = 1; R.opened += rank(m.target); } } });
        window.__obs.observe(S, { childList: true, subtree: true, attributeFilter: ['class'] });
      }, ranks);
      await p.click('#gwall');
      await p.waitForFunction(() => { const s = document.querySelector('.gw-show:not(.out)'); if (s) s.click(); return document.querySelector('#gwall').dataset.end; }, null, { timeout: 20000, polling: 100 });
      out.push(await p.evaluate(() => { const R = window.__rev; document.querySelector('#gwall').click(); return `${R.order}・${R.opened}・${R.big}`; }));
    }
    ok('鑑定の並び・開く順・大きく見せるもの', out.join(' ') === '655432・234556・6 5555543・3455555・555 431・134・', out.join(' '));
    // どの宝石にも、4 種類の絵が金と銀でそろっている（首飾りは、寄りの neck と、胸像に掛けた worn）
    const { GEMS } = await p.evaluate(async () => ({ GEMS: Object.keys((await import('/js/data.js')).GEMS) })), none = GEMS.flatMap((g) => ['ring', 'neck', 'worn', 'ear'].flatMap((s) => ['gold', 'silver'].map((m) => `${s}_${g}_${m}`))).filter((f) => !fs.existsSync(path.join(ROOT, 'img/gear', `${f}.webp`)));
    ok('アクセサリーの絵がそろっている', GEMS.length > 30 && !none.length, none.join());
    await p.close();
  };
  // 竜を倒すと、HEAT の桁の分だけ多く追加（HEAT 1000 で 6 個）。マイセットの保存・着替え・編集・削除と、泉に落ちないこと・合流
  const win = async () => {
    const p = await open();
    const nest = await p.evaluate(async () => (await import('/js/stages.js')).STAGES[26].id);
    await p.goto(`${BASE}/?auto=ruby&god&stage=${nest}&heat=1000`);
    await p.waitForFunction(() => window.__game && window.__game.state === 'play');
    ok('討伐ボーナスの個数', await p.evaluate(async () => { const { winGear } = await import('/js/gear-core.js'); return [0, 9, 10, 99, 100, 999, 1000, 9999, 10000, 99999].map(winGear).join('') === '3344556677'; }));
    await openBoxes(p, 4);
    // たまたまレベルアップの画面が開いていると、竜の場面が進まない（ふつうのランでは、画面が開いている間は竜が来ない）。閉じてから呼ぶ
    await p.evaluate(() => { const g = window.__game; g.gainXp = () => {}; g.modalQueue.length = 0; g.curModal = null; g.state = 'play'; document.querySelectorAll('#screens > *').forEach((x) => x.remove()); g.autoPick = true; g.startDuel(); });
    await p.waitForFunction(() => { const g = window.__game; g.modalQueue.length = 0; return g.duel && !g.duel.cine && g.state === 'play'; }, null, { timeout: 20000 });
    await p.evaluate(() => window.__game.damage(window.__game.boss, 1e15, { fixed: true }));
    await p.waitForTimeout(1100);
    await shot(p, 'spoils');
    ok('倒した竜からケースが 6 つ飛び出す', await p.evaluate(() => window.__game.gearGot.length === 10 && window.__game.hazards.s.cases.length > 0));
    await p.waitForSelector('.gw-rev', { timeout: 15000 });
    await p.waitForTimeout(900);
    await shot(p, 'winrev');
    ok('討伐ボーナスの表示と、全部手に入ること', await p.evaluate(() => /\+6/.test(document.querySelector('.gw-rt em').textContent) && window.__save.gear.list.length === 10));
    ok('ボーナスの分だけ、飾り金具のケース', await p.evaluate(() => {
      const L = window.__save.gear.list, top = L.slice().sort((a, b) => b.r - a.r), bonus = L.slice(-6), C = [...document.querySelectorAll('.gw-card')];
      return C.length === 10 && C.every((c, i) => { const name = bonus.includes(top[i]) ? 'fine' : 'case', m = [...c.querySelectorAll('.cs')]; return m.every((x, n) => x.src.includes(`/${name}_${n}.webp`) && x.complete && x.naturalWidth === 400); });
    }));
    // タブの解放の演出は run() で見るので、ここでは出さない
    await p.evaluate(async () => { window.__save.unlockQ = []; (await import('/js/save.js')).persist(); });
    await p.goto(BASE + '/');
    await p.waitForFunction(() => window.__save);
    await p.evaluate(async () => {
      const G = await import('/js/gear.js'), C = await import('/js/gear-core.js'), g = G.gearState(), U = await import('/js/ui.js');
      window.__save.unlockQ = []; window.__save.seen.tips = new Proxy({}, { get: () => true });
      g.list.length = 0; g.n = 0; g.on = {};
      G.addGear([0, 1, 2, 3, 4, 5].map((i) => C.rollGear(['ruby'], 0, 5, { slot: C.GEAR_SLOTS[i % 3], rank: 1 + i % 2 })));
      g.on = { ring: 1, neck: 2, ear: 3 };
      U.clearScreens(); G.showGear();
    });
    await p.waitForTimeout(600);
    const tap = async (q, ms = 650) => { await p.click(q); await p.waitForTimeout(ms); };
    const sets = () => p.evaluate(() => JSON.stringify([window.__save.gear.on, window.__save.gear.sets]));
    await tap('#gwsets'); await tap('[data-add]');
    await p.click('.gs-in'); await p.keyboard.type('<b>周回'); await p.keyboard.press('Enter'); await p.waitForTimeout(650);
    ok('マイセット：名前を付けて保存', await sets() === '[{"ring":1,"neck":2,"ear":3},[{"t":"<b>周回","on":{"ring":1,"neck":2,"ear":3}}]]' && await p.evaluate(() => document.querySelector('.gs-go b').firstChild.data === '<b>周回'), await sets());
    await p.evaluate(() => { window.__save.gear.on = { ring: 4, neck: 5 }; });
    await tap('.sht-over .ov-x'); await tap('#gwsets'); await tap('[data-add]'); await tap('[data-ok]'); await tap('[data-go="0"]');
    ok('マイセット：まとめて着替える', (await sets()).startsWith('[{"ring":1,"neck":2,"ear":3},[') && await p.evaluate(() => window.__save.gear.sets[1].t === 'セット 2' && document.querySelectorAll('.gw-slot img').length === 3));
    ok('胸像の首飾りは、首に掛けた姿の絵', await p.evaluate(() => /\/worn_/.test(document.querySelector('.gw-slot.neck img').src) && ![...document.querySelectorAll('.gw-slot:not(.neck) img')].some((x) => /\/worn_/.test(x.src))));
    await tap('#gwsets'); await tap('[data-go="1"]');
    ok('マイセット：空けた部位は外れる', (await sets()).startsWith('[{"ring":4,"neck":5},['));
    ok('マイセットに入っているものは泉に落ちない', await p.evaluate(async () => {
      const C = await import('/js/gear-core.js'), G = await import('/js/gear.js'), g = window.__save.gear;
      G.showGearList(''); const shown = [...document.querySelectorAll('.gw-cell')].map((x) => +x.dataset.i).join();
      const big = { ...g, list: [...g.list, ...Array.from({ length: C.GEAR_MAX + 5 }, (_, i) => ({ i: 100 + i, s: 'ring', r: 5, fx: [] }))] }, cut = C.trimGear(big).map((x) => x.i);
      return shown === '6' && cut.length && cut[0] === 6 && ![1, 2, 3, 4, 5].some((i) => cut.includes(i));
    }));
    ok('マイセット：転生の合流で番号が付け直る', await p.evaluate(async () => {
      const C = await import('/js/gear-core.js'), A = (i) => ({ i, s: 'ring', g: 'ruby', m: 'gold', r: 1, fx: [] });
      const M = C.mergeGear({ n: 3, list: [A(2)], on: {}, sets: [{ t: 'a', on: { ring: 2 } }] }, { n: 2, list: [A(1)], on: { ring: 1 }, sets: [{ t: 'b', on: { ring: 1 } }] }).gear;
      return JSON.stringify(M.sets) === '[{"t":"b","on":{"ring":4}},{"t":"a","on":{"ring":2}}]';
    }));
    await p.evaluate(async () => { (await import('/js/gear.js')).showGear(); });
    await p.waitForTimeout(400);
    await tap('#gwsets'); await tap('[data-ed="0"]'); await tap('[data-swap]', 150); await tap('[data-ok]'); await tap('[data-ed="1"]'); await tap('[data-del]', 150); await tap('[data-del]');
    ok('マイセット：入れ替えと削除', await sets() === '[{"ring":4,"neck":5},[{"t":"<b>周回","on":{"ring":4,"neck":5}}]]', await sets());
    // 自動で泉へ：★4 まで
    // レア度を選ぶ部品には、手に入れたことのあるレア度までを並べる。自動で泉へ落とせるのは★5 まで
    const ranks = (top) => p.evaluate(async (top) => { const G = await import('/js/gear.js'), C = await import('/js/gear-core.js'), g = window.__save.gear; g.top = 0; g.auto = 0; G.addGear([C.rollGear(['ruby'], 9, 6, { rank: top })]); G.showGearList(''); const L = (q) => [...document.querySelectorAll(q)].map((x) => x.textContent).join(); const out = [L('[data-q]'), L('[data-auto]')]; document.querySelector('#glf').click(); out.push([...document.querySelectorAll('.gl-sheet [data-r]')].map((x) => x.dataset.r).join('')); document.querySelector('[data-ok]').click(); return out.join(' / '); }, top);
    const R3 = await ranks(3), R5 = await ranks(5), R6 = await ranks(6);
    ok('レア度の選択肢は、手に入れたことのあるものまで', R3 === '★1 まで,★2 まで,★3 まで / なし,★1 まで,★2 まで,★3 まで / 123' && R5.endsWith('★5 まで / 12345') && R6 === R5.replace('12345', '123456'), `${R3}　|　${R5}　|　${R6}`); await p.waitForTimeout(400); await shot(p, 'ranks');
    ok('自動で泉へ：★5 まで選べて、★6 は残る', await p.evaluate(async () => { const G = await import('/js/gear.js'), C = await import('/js/gear-core.js'), g = window.__save.gear; document.querySelector('[data-auto="5"]').click(); const n = g.list.length, five = JSON.stringify(g.five), r = G.addGear([4, 5, 5, 6].map((k) => ({ ...C.rollGear(['ruby'], 9, 6, { rank: k }), s: 'ring' }))); const good = g.auto === 5 && r.sunk.length === 3 && g.list.length === n + 1 && g.list.at(-1).r === 6 && JSON.stringify(g.five) !== five; g.auto = 0; g.list.pop(); return good; }));
    await p.close();
  };
  // おまかせ編成：答えの決まっている持ち物で、4 つの組み方が正解を選ぶか。裏でゲームを動かしたあとに、何も変わっていないか。押すと着替わるか
  const auto = async () => {
    const p = await open();
    const R = await p.evaluate(async () => {
      const P = await import('/js/gear-pick.js'), C = await import('/js/gear-core.js'), { audio } = await import('/js/audio.js'), { isRed, setRed } = await import('/js/red.js'), s = window.__save, rnd = Math.random, ready = audio.ready;
      // 部位ごとに、順番に：役に立たないもの・生存・獲得コインだけ・幸運だけ・コインと幸運（稼ぎはこれがいちばん）・攻撃・クリティカルを上限の先まで
      const FX = [[['growth', 0.3]], [['maxHp', 0.5], ['taken', 0.15]], [['greed', 0.5]], [['luck', 0.45]], [['greed', 0.4], ['luck', 0.4]], [['critDmg', 0.5], ['might', 0.2]], [['crit', 0.3]]];
      const set = (n) => ({ ring: n, neck: 10 + n, ear: 20 + n }), on = (r) => JSON.stringify(r.on);
      s.gear = { n: 27, list: C.GEAR_SLOTS.flatMap((k, j) => FX.map((fx, i) => ({ i: j * 10 + i + 1, s: k, g: 'opal', m: 'gold', r: 5, fx }))), on: {}, sets: [], five: {}, seen: {}, well: 0, auto: 0 };
      s.unlockQ = []; s.seen.weapons = {}; s.seen.tips = new Proxy({}, { get: () => true }); s.selected = 'ruby'; s.selectedStage = 'wastes'; s.upgrades = { crit: 5 };
      setRed(true);
      // 比べるのは、間を空けずに動かした分だけ（起動してすぐは、実績の判定などがセーブに書く）
      const was = JSON.stringify(s), all = P.pickAll(s.gear.list, []), [one, two] = [0, 1].map(() => P.trial(set(6))), clean = [JSON.stringify(s) === was, Math.random === rnd, audio.ready === ready, !Object.hasOwn(audio, 'throttle'), isRed()].join();
      setRed(false);
      const atk = await P.tryOut(all.atk, () => true), stop = await P.tryOut(all.atk, (a) => a < 2);
      const out = { atk: on(atk), life: on(all.life), coin: on(all.coin), luck: on(all.luck), faster: atk.z, last: all.life.z > all.life.a, same: one === two, stop: stop === null, clean };
      // 着けているものがいちばん良ければ、いまのまま。空いている部位があれば、効き目がなくても埋める
      const L = s.gear.list, best = [6, 16, 26].map((i) => L.find((x) => x.i === i)), junk = L.filter((x) => x.i % 10 === 1);
      out.keep = (await P.tryOut(P.pickAll(L, best).atk, () => true)).z; out.fill = on(await P.tryOut(P.pickAll(junk, []).atk, () => true)) + on(P.pickAll(junk, []).luck);
      // どの 1 発も百獣の上限に当たる HEAT では、耐久を上げても変わらないので、生存も火力で選ぶ
      Object.assign(s, { selectedStage: 'azathoth', heatSels: { azathoth: 99999 } }); s.stages.azathoth.heat = 99999; s.beasts = { ...s.beasts, rhodochrosite: 100 };
      out.cap = on(P.pickAll(L, []).life);
      // 賢者の石でも同じ組
      s.unlocked.philos = true; s.selected = 'philos'; s.selectedStage = 'wastes'; out.stone = on(await P.tryOut(P.pickAll(L, []).atk, () => true)); s.selected = 'ruby';
      window.__want = [6, 2, 5, 4].map(set);
      return { ...out, want: window.__want.map((x) => JSON.stringify(x)), junk: JSON.stringify(set(1)).repeat(2) };
    });
    ok('おまかせ編成：4 つの組み方', [R.atk, R.life, R.coin, R.luck].join() === R.want.join() && R.faster > 1.2 && R.last, `${R.atk} ${R.life} ${R.coin} ${R.luck} ×${R.faster}`);
    ok('おまかせ編成：賢者の石・上限に当たる HEAT', R.stone === R.want[0] && R.cap === R.want[0], `${R.stone} ${R.cap}`);
    ok('おまかせ編成：毎回同じ結果で、途中でやめられる', R.same && R.stop);
    ok('おまかせ編成：セーブ・乱数・音・攻撃の色は元のまま', R.clean === 'true,true,true,true,true', R.clean);
    ok('おまかせ編成：いまの組がいちばんならそのまま、空いた部位は埋める', R.keep === 1 && R.fill === R.junk, `${R.keep} ${R.fill}`);
    await p.evaluate(async () => { const U = await import('/js/ui.js'); window.__save.gear.on = {}; U.clearScreens(); (await import('/js/gear.js')).showGear(); });
    const go = async () => { for (const q of ['#gwsets', '[data-auto]']) { await p.click(q); await p.waitForTimeout(650); } await p.waitForSelector('.gp-row[data-k="atk"]:not(:disabled)', { timeout: 20000 }); await p.waitForTimeout(200); };
    await go(); await shot(p, 'auto');
    ok('おまかせ編成：4 つ並ぶ', await p.evaluate(() => [...document.querySelectorAll('.gp-row')].map((x) => `${x.querySelector('b').firstChild.data}${x.querySelectorAll('img').length}`).join() === '攻撃重視3,生存重視3,コイン重視3,幸運重視3'));
    await p.click('.gp-row[data-k="coin"]'); await p.waitForTimeout(650);
    ok('おまかせ編成：押すと着替える', await p.evaluate(() => !document.querySelector('.sht-over') && JSON.stringify(window.__save.gear.on) === JSON.stringify(window.__want[2]) && document.querySelectorAll('.gw-slot img').length === 3) && JSON.stringify((await st(p)).gear.on) === R.want[2]);
    await go();
    ok('おまかせ編成：着けている組に印', await p.evaluate(() => [...document.querySelectorAll('.gp-row.on')].map((x) => x.dataset.k + x.querySelector('em').textContent).join() === 'coin着用中'));
    await p.close();
  };
  // 祈願：HEAT 1000 までは名前もボタンも出ない → 起動したときに演出 → 払った分だけ減り、★3 以上が数だけ入り、確定の分が付く → 鑑定のあと続けて引ける
  const wish = async () => {
    const p = await open();
    const set = (heat, coins, six) => p.evaluate(async ([heat, coins, six]) => {
      const C = await import('/js/gear-core.js'), s = window.__save;
      s.gear = { n: 3, list: [1, 2, 3].map((i) => ({ ...C.rollGear(['ruby'], 0, 2, { slot: C.GEAR_SLOTS[i % 3], rank: 2 }), i })), on: {}, five: {}, seen: {}, well: 0, auto: 0, top: 2, tossed: 0, ...(six ? { six: true } : {}) };
      s.stages.wastes.heat = heat; s.coins = coins; s.seen.tips = { gear: true };
      (await import('/js/save.js')).persist();
    }, [heat, coins, six]);
    const words = () => p.evaluate(async () => { const H = await import('/js/howto.js'); return [H.helpTopicHTML('accessory'), H.helpTopicHTML('stages')].map((t) => /祈願/.test(t)).join() + /★6/.test(H.helpTopicHTML('accessory')); });
    await set(999, 95e8);
    await p.goto(BASE + '/'); await p.waitForFunction(() => window.__save); await p.waitForTimeout(700);
    await p.evaluate(async () => (await import('/js/gear.js')).showGear());
    ok('祈願：HEAT 1000 をクリアするまで出ない', !await p.$('#gwwish') && await words() === 'false,falsefalse' && !(await st(p)).q.includes('wish'), await words());
    await set(1000, 95e8);
    await p.goto(BASE + '/'); await p.waitForFunction(() => window.__save);
    await p.waitForSelector('.ul-txt.r', { timeout: 12000 });
    await shot(p, 'wish-unlock');
    ok('祈願：起動したときに解放の演出', await p.evaluate(() => document.querySelector('.ul-name').textContent === '祈願'));
    await p.click('.ul [data-r="go"]');
    await p.waitForSelector('.sht-over.on .mrow'); await p.waitForTimeout(600);
    await shot(p, 'wish');
    ok('祈願：ヘルプに載る（★6 はまだ出さない）', await words() === 'true,truefalse' && !await p.evaluate(() => /★6/.test(document.querySelector('.bsheet').textContent)), await words());
    ok('祈願：足りない回数は押せない', await p.evaluate(() => [...document.querySelectorAll('.mrow')].map((b) => +b.disabled).join() === '0,0,1,1'));
    await p.click('.mrow[data-n="1"]');
    const a = await st(p), L = a.gear.list.slice(3);
    ok('祈願：払った分が減り、★3 以上が 10 個（うち 1 個は★5）入る', a.coins === 5e8 && L.length === 10 && L.every((x) => x.r >= 3 && x.r <= 5) && L.some((x) => x.r === 5), `${a.coins}　${L.map((x) => x.r).join('')}`);
    await p.waitForTimeout(500);
    ok('祈願：見せている間は、ほかの画面へ移れない', await p.evaluate(() => { const r = document.querySelector('#nav-home, #mnav button').getBoundingClientRect(); return !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('.gw-offer'); }));
    await p.waitForSelector('.gw-rev', { timeout: 9000 });
    for (let i = 0; i < 60 && !await p.evaluate(() => document.querySelector('#gwall').dataset.end); i++) { await p.evaluate(() => { const s = document.querySelector('.gw-show:not(.out)'); if (s) s.click(); else if (!document.querySelector('.gw-card.open')) document.querySelector('#gwall').click(); }); await p.waitForTimeout(250); }
    await p.click('#gwall'); await p.waitForTimeout(700);
    ok('祈願：鑑定のあと、続けて引ける', await p.evaluate(() => !document.querySelector('.gw-rev, .gw-offer') && document.querySelector('#coinpill span').textContent === '500,000,000' && [...document.querySelectorAll('.mrow')].every((b) => b.disabled) && document.querySelector('#gwn').textContent === '13 / 300'));
    // 抽選：★3 より下は出ない。10 回は★5 以上、100 回は★6 を 1 個、1000 回は★6 を 10 個必ず含む（★6 を解放するまでは出ない）
    ok('祈願：抽選の中身', await p.evaluate(async () => { const { WISH, wishRoll } = await import('/js/gear-core.js'); for (const cap of [5, 6]) for (const b of WISH.pulls) for (let i = 0; i < 300 / Math.max(1, b.n / 100); i++) { const L = wishRoll(['ruby'], b, 1e4, cap); if (L.length !== b.n || L.some((x) => x.r < 3 || x.r > cap) || (b.sure && L.filter((x) => x.r >= Math.min(cap, b.sure)).length < (b.k || 1))) return false; } return true; }));
    await p.close();
  };
  // 戦闘力（ランクの画面に出す数）：はじめてのデータは 1 万。育ち・持っているアクセサリー・子竜で増え、着替えでは変わらない。裏でゲームを動かしても、セーブと乱数は元のまま
  const might = async () => {
    const p = await open(), r = await p.evaluate(async () => {
      const S = await import('/js/save.js'), U = await import('/js/ui.js'), { combatPower } = await import('/js/gear-pick.js'), rnd = Math.random;
      S.replaceSave(S.defaults()); const first = combatPower(); await (await import('/tools/test/rich.mjs')).rich(window.__save, { upper: true }); const s = window.__save, was = JSON.stringify(s), all = combatPower(), same = JSON.stringify(s) === was && Math.random === rnd;
      // 着替え：賢者の石・アクセサリーなし・秘宝・子竜を置いていく
      const { on, list } = s.gear; Object.assign(s, { selected: 'philos', artSel: 'box' }); s.unlocked.philos = true; s.gear.on = {}; s.whelp.off = true; const dress = combatPower(); s.gear.on = on; s.whelp.off = false; s.gear.list = []; const bare = combatPower(); s.gear.list = list; U.showRank(); const row = [...document.querySelectorAll('.rank-plate .rrow2')].map((x) => x.textContent);
      return { first, all, dress, bare, same, row: row[0] === `戦闘力${all.toLocaleString('en-US')}`, loot: document.querySelectorAll('.rkp-loot > .loot-slot').length };
    });
    ok('戦闘力：はじめてのデータは 1 万で、育つほど増え、着替えでは変わらない', r.first === 10000 && r.all > 1e6 && r.dress === r.all && r.bare < r.all && r.same && r.row && r.loot === 5, JSON.stringify(r));
    await p.close();
  };
  await Promise.all([run(), calc(), win(), wish(), reveal(), auto(), might()]);
  await b.close();
  T.end();
})();
