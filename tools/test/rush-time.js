// BOSS モードのボスを、開始時の宝箱から通しで連戦して倒す秒数を測る（stages.js の RUN の「BOSS モードのボスの HP」を合わせるときに使う）
// 使い方：NODE_PATH=... node tools/test/rush-time.js [ステージの id,… か all（22 ステージ）か finale（最終ボス連戦 4 つ）] [装備の番号 0〜5 をいくつ使うか（既定 4）] [周（既定 1）]
//   JSON=ファイル で結果を残す。GROW=0〜2 で育ちを固定（stage-growth.mjs。既定はステージに合わせたふつうの育ち）
// 装備はウェポン 4 つ（boss-time.js と同じ 6 通り）と、その相方のチャーム・攻撃力・クールダウンを Lv1 から。宝箱は開けた中身をそのまま受け取る。自機は無敵
const { chromium } = require('playwright');
const fs = require('fs');
const BASE = process.env.BASE || 'http://localhost:8123';
const SETS = [
  ['ruby', 'obsidian', 'emerald', 'sapphire'], ['diamond', 'amethyst', 'kyanite', 'moonstone'], ['labradorite', 'amber', 'garnet', 'tourmaline'],
  ['opal', 'rhodochrosite', 'alexandrite', 'aquamarine'], ['kyanite', 'angelite', 'ruby', 'pectolite'], ['sapphire', 'garnet', 'amber', 'opal'],
];
const PAR = +(process.env.PAR || 4);

async function measure(page, c) {
  return page.evaluate(async (c) => {
    let sd = c.seed * 7919 + 3;
    Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
    const D = await import('/js/data.js'), S = await import('/js/stages.js'), U = await import('/js/ui.js'), G = await import('/tools/test/stage-growth.mjs');
    await G.setGrowth(window.__save, c.grow ?? G.growthAt(S.STAGE_BY_ID[c.stage].no));
    const ch = [...new Set([...c.set.map((w) => D.WEAPONS[w].evo.with), 'topaz', 'iolite'])].slice(0, 6);
    U.getApp().startGame('ruby', { stageId: c.stage, rush: { w: c.set, p: ch } });
    const g = window.__game, n = g.rushOrder.length, out = [];
    g.noRender = true;
    g.god = true;
    let b = null, t0 = 0, given = false;
    const cap = 240;
    for (let i = 0; i < 60 * cap * n * c.laps && g.rushKills < n * c.laps; i++) {
      // 宝箱は画面を出さずに開ける（中身は rollChest がその場で効かせる）
      for (const m of g.modalQueue.splice(0)) if (m.type === 'chest') g.rollChest(m.big, m.plus);
      g.state = 'play';
      const k = g.rushKills;
      g.update(1 / 60);
      if (g.boss && g.boss.alive && g.boss !== b && !(b && b.alive)) { b = g.boss; t0 = g.clock; given = false; }
      if (g.rushKills > k) { if (!given) out.push({ t: +(g.clock - t0).toFixed(1), est: Math.round(g.est) }); b = null; }
      // 上限の秒数で倒せなければ、減った割合から見積もって次へ進める
      else if (b && !given && g.clock - t0 > cap) { out.push({ t: +(cap / Math.max(0.02, 1 - b.hp / b.maxHp)).toFixed(1), est: Math.round(g.est) }); given = true; b.hp = 1; }
    }
    return out.slice(0, n * c.laps);
  }, c);
}

(async () => {
  const S = await import('../../js/stages.js');
  const a = process.argv[2] || 'all';
  const ids = a === 'all' ? S.STAGES.map((s) => s.id) : a === 'finale' ? S.FINALE_STAGES.map((s) => s.id) : a.split(',');
  const n = +(process.argv[3] || 4), laps = +(process.argv[4] || 1), grow = process.env.GROW === undefined ? null : +process.env.GROW;
  const jobs = ids.flatMap((id) => SETS.slice(0, n).map((set, i) => ({ stage: id, set, seed: i + 1, grow, laps }))), res = {};
  const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-software-rasterizer'] });
  await Promise.all(Array.from({ length: PAR }, async () => {
    const page = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } })).newPage();
    page.on('pageerror', (e) => console.log('ERR', e.message));
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await page.goto(`${BASE}/?auto=ruby&bot&norender&stage=wastes`);
    await page.waitForFunction(() => window.__game);
    while (jobs.length) {
      const j = jobs.shift(), r = await measure(page, j);
      (res[j.stage] ||= []).push(r);
      if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(res));
    }
  }));
  await browser.close();
  const gm = (l) => Math.exp(l.reduce((x, y) => x + Math.log(Math.max(0.5, y)), 0) / l.length);
  for (const id of ids) {
    const ev = S.STAGE_BY_ID[id].events.filter((e) => e.type === 'boss');
    for (let l = 0; l < laps; l++) {
      const t = ev.map((_, k) => res[id].map((r) => r[l * ev.length + k]).filter(Boolean).map((x) => x.t));
      console.log(`${id.padEnd(12)}${laps > 1 ? `${l + 1} 周目 ` : ''} ${ev.map((e, k) => `${e.enemy} ${Math.round(gm(t[k]))}秒（${Math.round(Math.min(...t[k]))}〜${Math.round(Math.max(...t[k]))}）`).join('  ')}  合計 ${Math.round(t.reduce((x, y) => x + gm(y), 0))}秒`);
    }
  }
})();
