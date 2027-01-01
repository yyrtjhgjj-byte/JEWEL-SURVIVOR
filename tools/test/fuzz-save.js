// 欠けたセーブ：育ったセーブから項目を 1 つずつ欠けさせて読み込み（移行も通す）、全画面を開いて短いランまで通す
//@ manual: 10 分（セーブに項目を足したとき。PART=1/4 のように分けて並べられる。ONLY=whelp,gear で、その名前のものだけ）
// 経営の中の項目は migrateBiz2 が見るので、欠けさせない
const { here, hear, launch } = require('../lib.js');
const BASE = here();
(async () => {
  const browser = await launch('fast');
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const perr = [];
  hear(page, (m) => perr.push(m));
  page.on('dialog', (d) => d.dismiss().catch(() => {}));
  await page.goto(BASE + '/');
  await page.waitForFunction(() => window.__save);
  // 育ったセーブを作る
  const base = await page.evaluate(async () => {
    const { persist } = await import('/js/save.js'), UI = await import('/js/ui.js'), s = window.__save;
    await (await import('/tools/test/rich.mjs')).rich(s, { upper: true });
    Object.assign(s, {
      shopPaid: { front: 100000, upper: 5000000 }, artSel: 'grail', endless: true, hyper: true, chaos: true, heatSels: { wastes: 3 }, rushLoadout: { w: ['ruby', 'opal'], p: ['topaz'] },
      trainCfg: { target: 'dummy', stage: 3, crowdHp: 1500, low: false, chaos: true, w: [{ id: 'ruby', lv: 8, evo: true, lb: 3 }], p: [{ id: 'topaz', lv: 5, lb: 1 }] },
    });
    s.whelp = { lv: 105, xp: 2, ate: 760, on: ['flame', 'slash'], got: ['ball', 'flame', 'slash'], won: { otoshi: 2 }, keep: 3 };
    if (s.stages.otoshi) s.stages.otoshi.heat = 99999;
    persist();
    // いくつかの画面を一度開いて、その画面が作るデータ（経営・オークション・スロット・伝説）を入れる
    (await import('/js/biz-ui.js')).showBiz();
    (await import('/js/slot.js')).showSlot(() => {});
    (await import('/js/legends.js')).openLegend('kohinoor', () => {});
    (await import('/js/atelier-ui.js')).showAtelier('auction');
    UI.showStageSelect(); UI.showZukan('enemies', 2); (await import('/js/jukebox.js')).showJukebox();
    UI.showTitle();
    persist();
    return JSON.parse(JSON.stringify(s));
  });
  // 欠けさせ方
  const muts = [['(そのまま)', (s) => s]];
  const homog = new Set(['jewels', 'stages', 'unlocked', 'kills', 'achievements', 'upgrades', 'upgrades2', 'heatSels', 'chaosRec', 'intendedRec', 'bossRush', 'beasts']);
  for (const k of Object.keys(base)) {
    muts.push([`-${k}`, (s) => { delete s[k]; return s; }]);
    const v = base[k];
    if (k === 'biz') continue;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const subs = homog.has(k) ? Object.keys(v).slice(0, 1) : Object.keys(v);
      for (const k2 of subs) {
        muts.push([`-${k}.${k2}`, (s) => { delete s[k][k2]; return s; }]);
        const v2 = v[k2];
        if (v2 && typeof v2 === 'object' && !Array.isArray(v2) && k !== 'biz') for (const k3 of Object.keys(v2).slice(0, 8)) muts.push([`-${k}.${k2}.${k3}`, (s) => { delete s[k][k2][k3]; return s; }]);
      }
      muts.push([`${k}={}`, (s) => { s[k] = {}; return s; }]);
    }
  }
  console.log(`base save ${JSON.stringify(base).length} bytes, ${muts.length} mutations`);
  const [part, parts] = (process.env.PART || '1/1').split('/').map(Number);
  const only = (process.env.ONLY || '').split(',').filter(Boolean), mine = muts.filter(([name]) => !only.length || only.some((k) => name.includes(k))).filter((_, i) => i % parts === part - 1);
  const found = new Map();
  let n = 0;
  for (const [name, fn] of mine) {
    const data = fn(JSON.parse(JSON.stringify(base)));
    perr.length = 0;
    let res;
    try {
      res = await page.evaluate(async (data) => {
        const errs = [];
        const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
        const S = await import('/js/save.js');
        const UI = await import('/js/ui.js');
        const M = await import('/js/menu.js');
        const AT = await import('/js/atelier-ui.js');
        const app = UI.getApp();
        const visit = async (label, f) => { try { await f(); await sleep(8); } catch (e) { errs.push(label + ': ' + String(e && e.stack || e).split('\n').slice(0, 3).join(' | ').replace(/http:\/\/localhost:\d+/g, '')); } };
        await visit('import', () => { S.replaceSave(data); app.migrateSave(); });
        const s = window.__save;
        await visit('title', () => UI.showTitle());
        await visit('char', () => UI.showCharSelect());
        for (const tab of [null, 'boss', 'train']) await visit('stage:' + tab, () => { s.stageTab = tab; UI.showStageSelect(); });
        await visit('shop', () => UI.showShop(false));
        await visit('shop2', () => UI.showShop(true));
        await visit('gacha', () => UI.showGacha());
        await visit('exchange', () => UI.showExchange(() => {}));
        for (const t of ['gems', 'charms', 'enemies', 'arts', 'stages', 'trophy']) await visit('zukan:' + t, () => UI.showZukan(t));
        await visit('rank', () => UI.showRank());
        await visit('settings', () => UI.showSettings(() => {}));
        for (const c of ['power', 'jewel', 'archive', 'more']) await visit('hub:' + c, () => M.showHub(c));
        for (const t of ['polish', 'auction', 'collection', 'beasts']) await visit('atelier:' + t, () => AT.showAtelier(t));
        for (const k of ['', 'ring', 'neck', 'ear']) await visit('gear:' + k, async () => { const G = await import('/js/gear.js'); G.showGear(); G.showGearList(k); });
        await visit('whelp', async () => { UI.showTitle(); const w = document.querySelector('.th-whelp'); if (w) { w.click(); document.querySelector('#whfeed').click(); await sleep(260); } });
        await visit('call', async () => (await import('/js/call-ui.js')).showCall('otoshi'));
        await visit('biz', async () => (await import('/js/biz-ui.js')).showBiz());
        await visit('rebirth', async () => (await import('/js/rebirth.js')).showRebirth(() => {}));
        await visit('slot', async () => (await import('/js/slot.js')).showSlot(() => {}));
        await visit('jukebox', async () => (await import('/js/jukebox.js')).showJukebox());
        await visit('legends', async () => (await import('/js/legends.js')).showLegends(() => {}));
        await visit('legend', async () => (await import('/js/legends.js')).openLegend('hope', () => {}));
        await visit('spec', async () => { const G = await import('/js/gem-spec.js'); G.openSpec('weapon', 'ruby'); G.openSpec('charm', 'topaz'); });
        await visit('help', () => UI.openHelp('stages'));
        await visit('run', async () => {
          app.startGame(s.selected || 'ruby', { stageId: s.selectedStage || 'wastes', heat: 2, chaos: true, artifact: s.artSel || null });
          const g = window.__game;
          g.frame = () => {};
          for (let i = 0; i < 240; i++) g.update(1 / 60);
          g.render && g.render();
          g.state = 'over';
          g.hooks.gameOver(g.results(), false);
          await sleep(60);
          app.toTitle();
        });
        await visit('train', async () => {
          app.startGame(s.selected || 'ruby', { stageId: 'wastes', train: { target: 'dummy', stage: 1, w: [{ id: 'ruby', lv: 8, evo: true, lb: 2 }], p: [{ id: 'topaz', lv: 5, lb: 1 }] } });
          const g = window.__game;
          g.frame = () => {};
          for (let i = 0; i < 120; i++) g.update(1 / 60);
          g.state = 'over';
          app.toTitle();
        });
        const bad = [];
        const scan = (v, p, d) => { if (typeof v === 'number') { if (!Number.isFinite(v)) bad.push(p + '=' + v); } else if (v && typeof v === 'object' && d < 6) for (const k in v) scan(v[k], p + '.' + k, d + 1); };
        scan(s, 'save', 0);
        return { errs, bad: bad.slice(0, 6) };
      }, data);
    } catch (e) { res = { errs: ['EVAL ' + String(e.message).split('\n')[0]], bad: [] }; }
    await page.waitForTimeout(80);
    const all = [...res.errs, ...res.bad.map((b) => 'NaN ' + b), ...perr.map((p) => 'async ' + p)];
    for (const e of all) { const key = e.replace(/\d{3,}/g, '#').slice(0, 300); if (!found.has(key)) found.set(key, []); found.get(key).push(name); }
    if (++n % 25 === 0) console.log(`  ${n}/${mine.length} … ${found.size} kinds so far`);
  }
  for (const [k, names] of found) console.log(`NG ×${names.length} ${k}\n     欠けた項目：${names.slice(0, 8).join('、')}`);
  await browser.close();
  console.log(found.size ? `NG ${found.size} 種類（${mine.length} 通り中）` : `ok ${mine.length} 通り`);
  process.exit(found.size ? 1 : 0);
})();
