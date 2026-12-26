// ラスボスの絵（img/bosses/*.webp）を tools/boss/ の計算で書き出す。絵を変えたら実行して、できた画像もコミットする。
// 使い方：NODE_PATH=/opt/node22/lib/node_modules node tools/test/boss-bake.js [kyuki,cthulhu …（省くと全部）]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
// 画面いっぱいに映る絵は、細かく書き出す
const BIG = { orochi_1: 900, orochi_2: 900, dracobody: 900 };
const BASE = process.env.BASE || 'http://localhost:8123', SIZE = 640, DIR = path.join(__dirname, '..', '..', 'img', 'bosses');
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async () => { const p = await b.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(`${BASE}/tools/boss-bake.html`); await p.waitForFunction(() => window.ready); return p; };
  const p0 = await open(), all = await p0.evaluate(() => window.bosses);
  const want = process.argv[2] ? process.argv[2].split(',') : null, ids = want ? all.filter((id) => want.some((w) => id === w || id.startsWith(w + '_'))) : all;
  fs.mkdirSync(DIR, { recursive: true });
  await Promise.all([p0, null, null].map(async (p) => {
    p = p || await open();
    while (ids.length) {
      const id = ids.shift(), r = await p.evaluate(([i, s]) => window.bake(i, s, 'image/webp', 0.84), [id, BIG[id] || SIZE]), buf = Buffer.from(r.url.split(',')[1], 'base64');
      fs.writeFileSync(path.join(DIR, `${id}.webp`), buf);
      console.log(id, (buf.length / 1024).toFixed(1) + 'KB', r.ms + 'ms', r.head ? `頭/胴 ${r.head.toFixed(2)}${r.head > 0.8 ? ' ← 頭が大きい（0.8 まで）' : ''}` : '');
    }
  }));
  if (errs.length) console.log(errs.join('\n'));
  await b.close();
})();
