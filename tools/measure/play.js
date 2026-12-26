// 自動プレイ：描画ありで実際に遊ばせ、8 秒ごとの様子と、途中・終わりの画像を残す。見た目と動きをひととおり見たいとき
// 使い方：node tools/measure/play.js <画像を残すフォルダ> ["auto=ruby&speed=6&stage=void"] [実時間の上限（秒。既定 240）]
const fs = require('fs'), path = require('path');
const { devices } = require('playwright');
const { launch, open } = require('../lib.js');
(async () => {
  const [OUT, q = 'auto=ruby&speed=6', max = 240] = process.argv.slice(2), errs = [];
  if (!OUT) { console.log('画像を残すフォルダを渡す'); process.exit(1); }
  fs.mkdirSync(OUT, { recursive: true });
  const b = await launch(), p = await open(b, `?bot&${q}`, { context: { ...devices['iPhone 13'] }, onErr: (m) => errs.push(m) });
  const shot = (n) => p.screenshot({ path: path.join(OUT, `${n}.png`) }), t0 = Date.now();
  let shots = 0, said = 0;
  while ((Date.now() - t0) / 1000 < +max) {
    await p.waitForTimeout(2000);
    const s = await p.evaluate(() => {
      const g = window.__game, r = window.__lastResult, R = Math.round;
      if (r) return { end: { 秒: R(r.time), 撃破: r.kills, Lv: r.level, クリア: r.cleared, 与えた: R(r.damage), 受けた: r.dmgTaken, 装備: r.weapons.map((w) => w.id + w.level + (w.evolved ? 'E' : '')).join(','), チャーム: r.passives.map((x) => x.id + x.level).join(',') } };
      return g ? { 秒: R(g.time), Lv: g.level, HP: `${R(g.player.hp)}/${g.player.maxHp}`, 敵: g.enemies.filter((e) => e.alive).length, 弾: g.projs.length, 粒: g.fx.parts.length, ボス: g.boss ? R(g.boss.hp) : null, 計算: g.perfU?.toFixed(2), 描画: g.perfR?.toFixed(2), 状態: g.state } : {};
    });
    if (s.end) { console.log('終わり', JSON.stringify(s.end)); break; }
    if (Date.now() - said > 8000) { console.log(JSON.stringify(s)); said = Date.now(); }
    if (s.秒 > (shots + 1) * 60) await shot(`${String(++shots).padStart(2, '0')}_${s.秒}`);
  }
  await shot('end');
  console.log(errs.slice(0, 10).join('\n') || 'エラーなし');
  await b.close();
})();
