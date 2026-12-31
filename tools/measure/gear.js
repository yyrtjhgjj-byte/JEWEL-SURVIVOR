// アクセサリーの出やすさ（宝箱・祈願）と、集めたときの強さを数える（ブラウザ不要）
// 使い方：node tools/measure/gear.js [1 ランで開ける宝箱の数（既定 7。竜を倒した分は別に足す）]
const fs = require('fs'), path = require('path');
(async () => {
  const G = await import('data:text/javascript,' + encodeURIComponent(fs.readFileSync(path.join(__dirname, '../../js/gear-core.js'), 'utf8')));
  const PER = +(process.argv[2] || 7), gems = Array.from({ length: 33 }, (_, i) => 'g' + i), pc = (x) => (x * 100).toFixed(x < 0.01 ? 2 : 1).padStart(5) + '%';
  console.log('レア度の出やすさ（★6 は解放したあと）');
  for (const h of [0, 10, 100, 1000, 3000, 10000, 99999]) { const p = G.gearOdds(G.gearLevel(h), G.gearCap(h, true)); console.log(`HEAT ${String(h).padStart(5)}　` + p.map((x, i) => `★${i + 1} ${pc(x)}`).join('　') + (p[4] ? `　★5 まで ${(1 / p[4] / PER).toFixed(1)} ラン・★6 まで ${Math.round(1 / p[5] / PER)} ラン` : '')); }
  const up = (l) => G.gearOdds(l)[4] / G.gearOdds(G.gearLevel(3000))[4];
  console.log('HEAT 3000 での★5 の出やすさ　幸運：' + [1.5, 2, 3, 5].map((l) => `+${(l - 1) * 100}% で ×${up(G.gearLevel(3000, l)).toFixed(2)}`).join('・') + '　泉：' + [1e2, 1e3, 1e4, 1e5, 1e6].map((w) => `${w.toLocaleString()} で ×${up(G.gearLevel(3000, 1, w)).toFixed(2)}`).join('・'));
  for (const w of [1e3, 1e5]) console.log(`祈願（恵み ${w.toLocaleString()}）　` + G.wishOdds(w, 6).map((x, i) => (x ? `★${i + 1} ${pc(x)}` : '')).filter(Boolean).join('　') + '　★6 が 1 個出るまで：' + G.WISH.pulls.map((b) => { let n = 0; const T = Math.ceil(30000 / b.n); for (let t = 0; t < T; t++) n += G.wishRoll(gems, b, w, 6).filter((x) => x.r === 6).length; return `×${b.n} で ${Math.round((b.cost * T) / n / 1e8)} 億`; }).join('・'));
  // 集めた中から、火力がいちばん高くなる 3 つを選ぶ
  const fire = (t) => { const v = (k) => 1 + (t[k] || 0); return (v('might') * v('critDmg') * v('crit') * v('area') ** 0.5 * v('duration') ** 0.3) / Math.max(0.3, 1 - (t.cooldown || 0)); };
  for (const h of [0, 10, 100, 3000]) {
    const T = 60, marks = [1, 5, 20, 100, 500, 2000], sum = marks.map(() => 0), all = marks.map(() => []), well = marks.map(() => 0);
    let six = 0;
    for (let t = 0; t < T; t++) {
      const best = { ring: [], neck: [], ear: [] }, got = { ring: 0, neck: 0, ear: 0 }; let w = 0, done = 0, run = 0;
      marks.forEach((m, i) => {
        for (; run < m; run++) for (let k = 0; k < PER + G.winGear(h); k++) {
          const it = G.bestGear(k < PER ? 1 : G.WIN_ROLLS, () => G.rollGear(gems, G.gearLevel(h, 1, w), G.gearCap(h, !!done))); w += G.wellGain([it]);
          if (it.r === 5) { got[it.s]++; if (!done && Math.min(got.ring, got.neck, got.ear) >= 10) done = run + 1; }
          const b = best[it.s]; b.push(it); b.sort((x, y) => fire(G.gearTotal([y])) - fire(G.gearTotal([x]))); b.length = Math.min(b.length, 6);
        }
        let top = 0; for (const a of [null, ...best.ring]) for (const b of [null, ...best.neck]) for (const c of [null, ...best.ear]) top = Math.max(top, fire(G.gearTotal([a, b, c])));
        sum[i] += top; all[i].push(top); well[i] += w;
      });
      six += done || marks[marks.length - 1];
    }
    console.log(`HEAT ${h}：` + marks.map((m, i) => `${m} ランで火力 ×${(sum[i] / T).toFixed(1)}（${[0.1, 0.9].map((q) => all[i].sort((x, y) => x - y)[Math.floor(q * T)].toFixed(1)).join('〜')}）`).join('　') + (h >= 1000 ? `　★5 を 3 部位 10 個ずつ：平均 ${Math.round(six / T)} ラン` : ''));
  }
  for (const r of [3, 5, 5, 6]) console.log(`例 ★${r}　` + G.rollGear(gems, 0, 6, { rank: r }).fx.map(([k, v]) => `${G.GEAR_FX[k].t} ${v > 0 ? '+' : '−'}${Math.abs(v * 100).toFixed(1)}%`).join(' ／ '));
})();
