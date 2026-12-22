// 敵の絵の一覧を画像にする：node tools/test/enemy-sheet.js 出力.png slime,bat:1,boss1@#b8401f [列数] [1 マスの大きさ]
//   名前:コマ@色。色を省くと基本の色。右下に、ラン中の大きさでも描く
const { chromium } = require('playwright');
const [, , out, list, cols = '6', size = '250'] = process.argv;
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: +cols * +size, height: 600 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto((process.env.BASE || 'http://localhost:8123') + '/tools/icon.html');
  const log = await p.evaluate(async ([list, cols, size]) => {
    const R = await import('/js/render.js'), { ENEMIES } = await import('/js/data.js');
    document.body.innerHTML = '';
    document.body.style.cssText = `margin:0;background:#0e0c18;display:grid;grid-template-columns:repeat(${cols},${size}px);color:#889;font:10px sans-serif`;
    const names = list === 'all' ? [...new Set(Object.entries(ENEMIES).map(([k, e]) => e.sprite || k))] : list.split(','), log = [];
    for (const n of names) {
      const [a, tint] = n.split('@'), [t, f] = a.split(':'), d = document.createElement('div');
      d.style.cssText = `position:relative;height:${size}px`;
      const e = Object.entries(ENEMIES).find(([k, v]) => (v.sprite || k) === t)?.[1] || { r: 20 };
      const t0 = performance.now();
      const big = R.enemySprite(t, Math.round(size / 3.4), +f || 0, false, tint);
      const ms = performance.now() - t0, sm = R.enemySprite(t, e.r, +f || 0, false, tint);
      const c = document.createElement('canvas');
      c.width = c.height = size * 2; c.style.cssText = `width:${size}px;height:${size}px`;
      const x = c.getContext('2d');
      const put = (spr, r, w, cx, cy) => { const k = w / (r * 4.1); x.setTransform(k, 0, 0, k, cx, cy); R.putEnemy(x, spr, 0, 0); };
      put(big, Math.round(size / 3.4), size * 2, size, size);
      if (!e.boss) { const s = e.r * 4.1 * 2; put(sm, e.r, s, size * 2 - s / 2, size * 2 - s / 2); }
      d.append(c, Object.assign(document.createElement('span'), { textContent: n, style: 'position:absolute;left:4px;top:3px' }));
      document.body.append(d);
      if (ms > 60) log.push(`${n} ${Math.round(ms)}ms`);
    }
    return log.join('  ');
  }, [list, +cols, +size]);
  if (log) console.log('60ms を超えたもの:', log);
  await p.screenshot({ path: out, fullPage: true });
  await b.close();
})();
