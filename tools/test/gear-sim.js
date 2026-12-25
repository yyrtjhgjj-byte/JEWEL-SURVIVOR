// アクセサリーの出やすさと、集めたときの強さを数える（ブラウザ不要）
// 使い方：node tools/test/gear-sim.js [1 ランの箱の数（既定 7）]
const fs = require('fs'), path = require('path');
(async () => {
  const G = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(__dirname, '../../js/gear-core.js'), 'utf8')));
  const PER = +(process.argv[2] || 7), gems = Array.from({ length: 33 }, (_, i) => 'g' + i), pc = (x) => (x * 100).toFixed(x < 0.01 ? 2 : 1).padStart(5) + '%';
  console.log('レア度の出やすさ（★6 は解放したあと）');
  for (const h of [0, 10, 100, 1000, 3000, 10000, 99999]) { const p = G.gearOdds(G.gearLevel(h), true); console.log(`HEAT ${String(h).padStart(5)}　` + p.map((x, i) => `★${i + 1} ${pc(x)}`).join('　') + `　★5 まで ${(1 / p[4] / PER).toFixed(1)} ラン・★6 まで ${Math.round(1 / p[5] / PER)} ラン`); }
  const up = (l) => G.gearOdds(l)[4] / G.gearOdds(G.gearLevel(3000))[4];
  console.log('HEAT 3000 での★5 の出やすさ　幸運：' + [2, 4, 8].map((l) => `${l} 倍で ×${up(G.gearLevel(3000, l)).toFixed(2)}`).join('・') + '　泉：' + [1e2, 1e3, 1e4, 1e5, 1e6].map((w) => `${w.toLocaleString()} で ×${up(G.gearLevel(3000, 1, w)).toFixed(2)}`).join('・'));
  // 集めた中から、火力がいちばん高くなる 3 つを選ぶ
  const fire = (t) => { const v = (k) => 1 + (t[k] || 0); return (v('might') * v('critDmg') * v('crit') * v('area') ** 0.5 * v('duration') ** 0.3) / Math.max(0.3, 1 - (t.cooldown || 0)); };
  for (const h of [100, 3000]) {
    const T = 120, marks = [1, 5, 20, 100, 500], sum = marks.map(() => 0), hp = marks.map(() => 0), well = marks.map(() => 0);
    let six = 0;
    for (let t = 0; t < T; t++) {
      const best = { ring: [], neck: [], ear: [] }, got = { ring: 0, neck: 0, ear: 0 }; let w = 0, done = 0, run = 0;
      marks.forEach((m, i) => {
        for (; run < m; run++) for (let k = 0; k < PER; k++) {
          const it = G.rollGear(gems, G.gearLevel(h, 1, w)); w += G.wellGain([it]);
          if (it.r === 5) { got[it.s]++; if (!done && Math.min(got.ring, got.neck, got.ear) >= 10) done = run + 1; }
          const b = best[it.s]; b.push(it); b.sort((x, y) => fire(G.gearTotal([y])) - fire(G.gearTotal([x]))); b.length = Math.min(b.length, 6);
        }
        let top = 0; for (const a of best.ring) for (const b of best.neck) for (const c of best.ear) top = Math.max(top, fire(G.gearTotal([a, b, c])));
        sum[i] += top; well[i] += w;
      });
      six += done || marks[marks.length - 1];
    }
    console.log(`HEAT ${h}：` + marks.map((m, i) => `${m} ランで火力 ×${(sum[i] / T).toFixed(2)}`).join('　') + `　★5 を 3 部位 10 個ずつ：平均 ${Math.round(six / T)} ラン${h < 1000 ? '以上' : ''}`);
  }
  let n = 0, c1 = 0, c2 = 0; for (let i = 0; i < 40000; i++) { const it = G.rollGear(gems, 3.5), b = it.fx.filter((f) => f[1] < 0).length; if (it.r > 1) { n++; if (b === 1) c1++; if (b === 2) c2++; } }
  console.log(`マイナス付き（★2 以上のうち）：1 つ ${pc(c1 / n)}・2 つ ${pc(c2 / n)}`);
  for (const r of [3, 5, 5, 6]) console.log(`例 ★${r}　` + G.rollGear(gems, 0, true, { rank: r }).fx.map(([k, v]) => `${G.GEAR_FX[k].t} ${v > 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(1)}%`).join(' ／ '));
})();
