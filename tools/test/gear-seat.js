// アクセサリーの入口の画面で、品物を台に載せる値を出す（js/gear.js の SEAT。[倍率, 上下のずれ %, 宝石]）。
// 絵は宝石ごとに広さが違うので、首飾りの鎖・耳飾りの金具・指輪の輪が、いつも同じ大きさと場所に来るように直す。
// 宝石を足したとき・アクセサリーの絵の形を変えたときに実行し、出た行を SEAT に写す（40 秒ほど）
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123';
// 基準の絵の広さ（tools/gear/hall.js の seat と同じ）
const REF = { ring: 1.024, neck: 1.434, ear: 1 }, WIDE = { ring: [0, 0.36, 0], neck: [0, 0.22, 0], ear: [0, 0.02, 0] };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const lines = await Promise.all(Object.keys(REF).map(async (kind) => {
    const p = await b.newPage();
    await p.goto(`${BASE}/tools/gear-bake.html`);
    await p.waitForFunction(() => window.ready);
    const rows = await p.evaluate(async ([kind, ref, tgt]) => {
      const { start } = await import('/tools/gear/bake.js?seat'), out = {}, D = Math.PI / 180, cv = document.createElement('canvas'), x = cv.getContext('2d', { willReadFrequently: true });
      cv.width = cv.height = 320;
      for (const g of window.gems) {
        const q = start(kind, g, 96, { tgt, half: 1.9 });
        q.add(2);
        const { tgt: t, half } = q.box();
        let up = 0;
        // 指輪：輪の真ん中を絵の真ん中へ（見下ろし 53 度・横 26 度）
        if (kind === 'ring') up = -Math.sin(53 * D) * Math.sin(26 * D) * t[0] + Math.cos(53 * D) * t[1] - Math.sin(53 * D) * Math.cos(26 * D) * t[2];
        // 首飾り：鎖の上の端をそろえる
        if (kind === 'neck') up = (ref - half) / 1.035;
        // 耳飾り：金具の上の端をそろえる
        if (kind === 'ear') {
          const im = new Image(); im.src = `/img/gear/ear_${g}_gold.webp`; await im.decode();
          x.clearRect(0, 0, 320, 320); x.drawImage(im, 0, 0, 320, 320);
          const d = x.getImageData(0, 0, 320, 320).data; let i = 3; while (d[i] <= 60) i += 4;
          up = 0.95 - half * (1 - 2 * Math.floor(i / 1280) / 320);
        }
        (out[`${+(half / ref).toFixed(2)}, ${+(-up / ref * 50).toFixed(1)}`] ||= []).push(g);
      }
      return Object.entries(out).sort((a, c) => c[1].length - a[1].length).map(([k, v]) => `[${k}, '${v.join(' ')}']`);
    }, [kind, REF[kind], WIDE[kind]]);
    return `  ${kind}: [${rows.join(', ')}],`;
  }));
  console.log(lines.join('\n'));
  await b.close();
})();
