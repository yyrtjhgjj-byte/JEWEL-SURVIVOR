// 装備品の絵（img/gear/部位_宝石_金属.webp）を tools/gear/ の光線追跡で書き出す。絵を変えたら実行して、できた画像もコミットする。
// 使い方：NODE_PATH=/opt/node22/lib/node_modules node tools/test/gear-bake.js [ring,neck,ear（省くと全部）] [ruby,opal …（省くと全部）] [出力フォルダ]
//   SPP（重ねる枚数。既定 40）・SIZE（既定 320）・PAR（同時に描く数。既定 2）
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8123', DIR = process.argv[4] || path.join(__dirname, '..', '..', 'img', 'gear');
const SPP = +(process.env.SPP || 40), SIZE = +(process.env.SIZE || 320), PAR = +(process.env.PAR || 2);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), errs = [];
  const open = async () => {
    const p = await (await b.newContext()).newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await p.goto(`${BASE}/tools/gear-bake.html`);
    await p.waitForFunction(() => window.ready);
    return p;
  };
  // 泉だけ：gear-bake.js well
  if (process.argv[2] === 'well') {
    const p = await open(), W = +(process.env.SIZE || 640), H = Math.round(W * 0.77), n = +(process.env.SPP || (await p.evaluate(([w, h]) => window.well(w, h), [W, H])));
    if (process.env.SPP) await p.evaluate(([w, h]) => window.well(w, h), [W, H]);
    for (let k = 0; k < n; k += 4) await p.evaluate(() => window.add(4));
    fs.mkdirSync(DIR, { recursive: true });
    fs.writeFileSync(path.join(DIR, 'well.webp'), Buffer.from((await p.evaluate(() => window.wellDone())).split(',')[1], 'base64'));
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
