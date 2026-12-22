// 通常のランのボスを、決まった装備のボットで実際に倒す秒数を測る（stages.js の RUN のボスの HP を、目標の秒数に合わせるときに使う）
// 使い方：NODE_PATH=... node tools/test/boss-time.js [ステージ,ステージ… か all] [装備の番号 0〜5 をいくつ使うか（既定 6）]
// 目標（RUN を合わせたときの値）：中ボス 2:00 は 19〜26 秒、4:00 は 24〜34 秒、最終は 55〜105 秒。STAGE 1 は 14・20・45 秒。NOGIM=1 で合わせる
//   NOGIM=1 でギミックがボスに与えるダメージを抜く（STAGE 15 の舞の輪など）。JSON=ファイル で結果を残す。GROW=0〜2 で育ちを固定（stage-growth.mjs。既定はステージに合わせたふつうの育ち）
// 装備は 6 通り（18 種のウェポンが全部入る）。時刻ごとに「ふつうに育てた」レベルで持たせ、ボスの出る 1 秒前から始める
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
    const sv = window.__save, no = S.STAGE_BY_ID[c.stage].no;
    await G.setGrowth(sv, c.grow ?? G.growthAt(no));
    U.getApp().startGame('ruby', { stageId: c.stage });
    const g = window.__game, ev = S.STAGE_BY_ID[c.stage].events.filter((e) => e.type === 'boss')[c.k];
    g.noRender = true;
    g.god = true;
    g.weapons = [];
    g.passives = [];
    // 時刻ごとのふつうの育ち：[ウェポン 4 つのレベル（9 は進化後）], 相方の数, 攻撃力・クールダウンのチャーム
    const [lv, pn, ch] = ev.t <= 130 ? [[7, 3, 2], 1, [1, 0]] : ev.t <= 250 ? [[9, 7, 4, 2], 2, [2, 0]] : ev.t <= 370 ? [[9, 9, 7, 4], 3, [3, 1]] : [[9, 9, 9, 6], 4, [4, 2]];
    lv.forEach((l, i) => { const w = g.addWeapon(c.set[i]); w.level = Math.min(8, l); w.evolved = l === 9; });
    const add = (id, n) => { if (n && g.passives.length < 6 && !g.getPassive(id)) g.addPassive(id).level = Math.min(D.PASSIVES[id].max, n); };
    c.set.slice(0, pn).forEach((w) => add(D.WEAPONS[w].evo.with, 2));
    add('topaz', ch[0]);
    add('iolite', ch[1]);
    g.computeStats();
    g.level = Math.round(ev.t / 10);
    g.gainXp = () => {};
    g.time = ev.t - 1;
    while (g.stage.events[g.eventIdx] && g.stage.events[g.eventIdx].t < g.time) g.eventIdx++;
    // NOGIM=1：ギミックがボスに与えるダメージを数えない（使うかどうかが人によって大きく違うステージ用）
    if (c.nogim) { const od = g.damage; g.damage = function (e, a, o = {}) { return e.boss && !o.wid ? 0 : od.call(this, e, a, o); }; }
    let b = null, t0 = 0;
    const cap = 240;
    for (let i = 0; i < 60 * cap; i++) {
      g.modalQueue.length = 0;
      if (g.state !== 'play') g.state = 'play';
      g.update(1 / 60);
      if (!b && g.boss) { b = g.boss; t0 = g.clock; }
      if (b && !b.alive) return { t: +(g.clock - t0).toFixed(1), hp: Math.round(b.maxHp), est: Math.round(g.est) };
    }
    return { t: cap, hp: b ? Math.round(b.maxHp) : 0, est: Math.round(g.est), left: b ? +(b.hp / b.maxHp).toFixed(2) : 1 };
  }, c);
}

(async () => {
  const S = await import('../../js/stages.js');
  const ids = !process.argv[2] || process.argv[2] === 'all' ? S.STAGES.map((s) => s.id) : process.argv[2].split(',');
  const n = +(process.argv[3] || 6), grow = process.env.GROW === undefined ? null : +process.env.GROW;
  const jobs = [], res = {};
  for (const id of ids) S.STAGE_BY_ID[id].events.filter((e) => e.type === 'boss').forEach((e, k) => { for (let i = 0; i < n; i++) jobs.push({ stage: id, k, enemy: e.enemy, at: e.t, set: SETS[i], seed: i + 1, grow, nogim: !!process.env.NOGIM }); });
  const browser = await chromium.launch({ args: ['--disable-gpu', '--disable-software-rasterizer'] });
  await Promise.all(Array.from({ length: PAR }, async () => {
    const page = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } })).newPage();
    page.on('pageerror', (e) => console.log('ERR', e.message));
    await page.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    // ページは 1 度だけ読み込んで使い回す
    await page.goto(`${BASE}/?auto=ruby&bot&norender&stage=wastes`);
    await page.waitForFunction(() => window.__game);
    while (jobs.length) {
      const j = jobs.shift(), r = await measure(page, j);
      ((res[j.stage] ||= [])[j.k] ||= { enemy: j.enemy, at: j.at, r: [] }).r.push(r);
      if (process.env.JSON) fs.writeFileSync(process.env.JSON, JSON.stringify(res));
    }
  }));
  await browser.close();
  // 倒せなかった分は、減らした割合から残りを見積もる
  const sec = (r) => (r.left === undefined ? r.t : r.t / Math.max(0.02, 1 - r.left));
  for (const id of ids) console.log(id.padEnd(12), res[id].map((b) => { const a = b.r.map(sec), g = Math.exp(a.reduce((x, y) => x + Math.log(y), 0) / a.length); return `${b.enemy}@${b.at} ${Math.round(g)}秒（${Math.round(Math.min(...a))}〜${Math.round(Math.max(...a))}）`; }).join('  '));
})();
