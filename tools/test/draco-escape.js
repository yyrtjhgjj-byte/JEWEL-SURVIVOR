// 赤い竜の技（第 1 形態の弾幕と、第 2 形態の技）に、逃げ道があるかを確かめる：自機の行ける所（強化なしの速さ）を升目で広げ、当たる所を消していき、行ける所がなくなったら「逃げ道なし」。
// 狙いの付け方は自動プレイの位置で決まる。使い方：NODE_PATH=... node tools/test/draco-escape.js [技,…（既定は全部）] [回数（既定 6）] [速さ（既定 150）]。30 秒ほど
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123';
const LV = { rings: 0, spray: 0, cross: 1, flower: 1, snake: 2, stars: 2, works: 3, frenzy: 3, organ: 4, tail: 4, flood: 5, river: 5, horns: 6, crowns: 6, medley: 7, wrath: 7 };
(async () => {
  const list = (process.argv[2] || Object.keys(LV).join()).split(','), times = +(process.argv[3] || 6), V = +(process.argv[4] || 150);
  const jobs = list.flatMap((k) => Array.from({ length: times }, (_, i) => [k, i + 1])), res = {};
  const b = await chromium.launch({ args: ['--disable-gpu', '--disable-software-rasterizer'] });
  await Promise.all([0, 1, 2, 3].map(async () => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage();
    p.on('pageerror', (e) => console.log('ERR', e.stack.slice(0, 400)));
    await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
    await p.goto(`${BASE}/?auto=ruby&bot&god&norender&stage=patmos`);
    await p.waitForFunction(() => window.__game && window.__game.boss !== undefined);
    while (jobs.length) {
      const [k, seed] = jobs.shift();
      (res[k] ||= []).push(await p.evaluate(async ([k, lv, seed, V]) => {
        let sd = seed * 7919 + 3;
        Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
        const { DRAGON } = await import('/js/duel.js'), { frame } = await import('/js/draco.js'), { dangerAt } = await import('/js/draco-moves.js');
        const g = window.__game, step = () => { g.modalQueue.length = 0; if (g.state !== 'play') g.state = 'play'; g.update(1 / 60); };
        if (!g.duel) { for (let i = 0; i < 20; i++) step(); g.startDuel(); while (g.duel.cine) step(); }
        g.weapons.length = 0; g.duel.show = null;
        const e = g.boss; const HP = [0.95, 0.87, 0.78, 0.69, 0.55, 0.4, 0.25, 0.12][lv];
        e.hp = e.maxHp * HP;
        DRAGON.draco.begin(e, lv); step(); step(); e.nd.cd = 99; g.ebullets.length = 0; g.duel.shots = null;
        for (let i = 0; i < 40; i++) step();
        const F = frame(g), p = g.player, D = 10, W = Math.floor((F.x1 - F.x0 - 20) / D), H = Math.floor((F.y1 - F.y0 + 14) / D), X = (i) => F.x0 + 10 + (i + 0.5) * D, Y = (j) => F.y0 - 24 + (j + 0.5) * D;
        let R = new Uint8Array(W * H), min = 1e9, at = 0, dead = null, run = 0, odd = false;
        R[Math.max(0, Math.min(H - 1, Math.round((p.y - Y(0)) / D))) * W + Math.max(0, Math.min(W - 1, Math.round((p.x - X(0)) / D)))] = 1;
        e.nd.c = { k, t: 0, i: 0 };
        for (let f = 0; f < 60 * 22; f++) {
          e.hp = e.maxHp * HP; e.nd.clk = 0; e.nd.cd = 99;
          step();
          run += V / 60;
          // 1 升ぶん進むごとに、行ける所を広げる（4 方向と 8 方向を交互にして、ほぼ円にする）
          if (run >= D) { run -= D; odd = !odd; const N = R.slice(); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (R[j * W + i]) for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!odd && u && v) continue; const a = i + u, c = j + v; if (a >= 0 && c >= 0 && a < W && c < H) N[c * W + a] = 1; } R = N; }
          for (const o of g.ebullets) { const r = o.r + p.r - 3, i0 = Math.max(0, Math.floor((o.x - r - X(0)) / D)), i1 = Math.min(W - 1, Math.ceil((o.x + r - X(0)) / D)), j0 = Math.max(0, Math.floor((o.y - r - Y(0)) / D)), j1 = Math.min(H - 1, Math.ceil((o.y + r - Y(0)) / D)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if ((X(i) - o.x) ** 2 + (Y(j) - o.y) ** 2 < r * r) R[j * W + i] = 0; }
          let n = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const q = j * W + i; if (R[q]) { if (lv > 3 && dangerAt(g, e, X(i), Y(j))) R[q] = 0; else n++; } }
          if (n < min) { if (f > 60) { min = n; at = f / 60; } }
          if (!n) { dead = +(f / 60).toFixed(2); break; }
          if (!e.nd.c && !g.ebullets.length) break;
        }
        return { dead, min: min === 1e9 ? W * H : min, at: +at.toFixed(1), all: W * H };
      }, [k, LV[k], seed, V]));
    }
  }));
  await b.close();
  let bad = 0;
  for (const k of list) { const r = res[k], d = r.filter((x) => x.dead !== null); bad += d.length; console.log(`${d.length ? 'NG' : 'ok'} ${k.padEnd(7)} 逃げ道 ${r.length - d.length}/${r.length}${d.length ? `（なくなった時刻 ${d.map((x) => x.dead).join('・')} 秒）` : ''}  いちばん狭いとき 全体の ${Math.round((100 * Math.min(...r.map((x) => x.min))) / r[0].all)}%`); }
  process.exit(bad ? 1 : 0);
})();
