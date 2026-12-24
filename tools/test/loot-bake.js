// 戦利品の絵（img/loot/*.webp）を tools/loot/ の光線追跡で書き出す。絵を変えたら実行して、できた画像もコミットする。
// 使い方：NODE_PATH=/opt/node22/lib/node_modules node tools/test/loot-bake.js [crown,gold …（省くと全部）]。全部で 7 分ほどかかる
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const BASE = process.env.BASE || 'http://localhost:8123', DIR = path.join(__dirname, '..', '..', 'img', 'loot');
(async () => {
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage();
  p.on('pageerror', (e) => errs.push(e.message));
  await p.goto(`${BASE}/tools/loot-bake.html`);
  await p.waitForFunction(() => window.ready);
  const ids = process.argv[2] ? process.argv[2].split(',') : await p.evaluate(() => window.ids);
  fs.mkdirSync(DIR, { recursive: true });
  for (const id of ids) {
    const t = Date.now(), n = await p.evaluate((i) => window.begin(i), id);
    for (let k = 0; k < n; k += 4) await p.evaluate(() => window.add(4));
    const buf = Buffer.from((await p.evaluate(() => window.finish())).split(',')[1], 'base64');
    fs.writeFileSync(path.join(DIR, `${id}.webp`), buf);
    console.log(id, (buf.length / 1024).toFixed(1) + 'KB', Math.round((Date.now() - t) / 1000) + '秒');
  }
  if (errs.length) console.log(errs.join('\n'));
  await b.close();
})();
