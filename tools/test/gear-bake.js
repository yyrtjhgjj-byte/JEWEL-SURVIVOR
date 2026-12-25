// 装備品の絵（img/gear/部位_宝石_金属.webp）を tools/gear/ の光線追跡で書き出す。絵を変えたら実行して、できた画像もコミットする。
// 使い方：NODE_PATH=/opt/node22/lib/node_modules node tools/test/gear-bake.js [ring,neck,ear（省くと全部）] [ruby,opal …（省くと全部）] [出力フォルダ]
//   gear-bake.js hall・gear-bake.js case で、入口の画面の広間・鑑定のケースだけ（hall は 4 つに分けて描く。台座と品物の、画面での位置も出す）
//   SPP（重ねる枚数。既定 40）・SIZE（既定 320）・PAR（同時に描く数。既定 2）
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8123', DIR = process.argv[4] || path.join(__dirname, '..', '..', 'img', 'gear');
const SPP = +(process.env.SPP || 40), SIZE = +(process.env.SIZE || 320), PAR = +(process.env.PAR || 2);
(async () => {
  const launch = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const b = await launch(), errs = [];
  const open = async (br = b) => {
    const p = await (await br.newContext()).newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(`${BASE}/tools/gear-bake.html`);
    await p.waitForFunction(() => window.ready);
    return p;
  };
  // 石のない絵（広間・ケース）：gear-bake.js hall|case
  const PROPS = { case: [['case_0', 400, 0.94], ['case_1', 400, 0.94]], hall: [['hall', 960, 1 / 0.66]] }[process.argv[2]];
  if (PROPS) {
    fs.mkdirSync(DIR, { recursive: true });
    const p = await open();
    if (process.argv[2] === 'hall') console.log(JSON.stringify(await p.evaluate(() => window.spots())));
    for (const [id, w, k0] of PROPS) {
      const W = +(process.env.SIZE || w), spp = await p.evaluate((a) => window.prop(...a), [id, W, Math.round(W * k0)]), n = +(process.env.SPP || spp);
      // 1 つのブラウザーは CPU を 1 つしか使わないので、広間は 4 つに分けて描いて足す
      const K = process.argv[2] === 'hall' ? 4 : 1, each = Math.ceil(n / K / 4) * 4;
      const part = async (page, k) => { for (let i = 0; i < each; i += 4) await page.evaluate((s) => window.add(4, s), k * 100000); };
      await Promise.all([part(p, 0), ...Array.from({ length: K - 1 }, async (_, k) => {
        const c = await launch(), q = await open(c);
        await q.evaluate((a) => window.prop(...a), [id, W, Math.round(W * k0)]);
        await part(q, k + 1);
        const raw = await q.evaluate(() => window.raw());
        await c.close();
        await p.evaluate((a) => window.mix(a), raw);
      })]);
      fs.writeFileSync(path.join(DIR, `${id}.webp`), Buffer.from((await p.evaluate(() => window.wellDone())).split(',')[1], 'base64'));
    }
    if (errs.length) console.log(errs.slice(0, 3).join('\n').slice(0, 3000));
    await b.close();
    return;
  }
  const first = await open(), all = await first.evaluate(() => window.gems), pick = (a, l) => (!a || a === 'all' ? l : a.split(','));
  const jobs = pick(process.argv[3], all).flatMap((g) => pick(process.argv[2], ['ring', 'neck', 'ear']).map((k) => [k, g]));
  fs.mkdirSync(DIR, { recursive: true });
  await Promise.all(Array.from({ length: Math.min(PAR, jobs.length) }, async (_, i) => {
    const p = i ? await open() : first;
    for (let j; (j = jobs.shift());) {
      const [k, g] = j, t = Date.now();
      await p.evaluate(([k, g, s]) => window.begin(k, g, s), [k, g, SIZE]);
      for (let n = 0; n < SPP; n += 4) await p.evaluate(() => window.add(4));
      const out = await p.evaluate((s) => window.finish(s), SIZE);
      for (const m in out) fs.writeFileSync(path.join(DIR, `${k}_${g}_${m}.webp`), Buffer.from(out[m].split(',')[1], 'base64'));
      console.log(k, g, Math.round((Date.now() - t) / 1000) + '秒', (out.gold.length * 0.75 / 1024).toFixed(1) + 'KB');
    }
  }));
  if (errs.length) console.log([...new Set(errs)].slice(0, 5).join('\n').slice(0, 3000));
  await b.close();
})();
