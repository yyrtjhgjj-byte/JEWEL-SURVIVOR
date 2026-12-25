// 第5章のチュートリアルの説明が、画面に収まるか・照らした所（箱など）に重ならないか。画面の大きさ × 掘ったあとに歩く向きで見る
// 使い方：NODE_PATH=/opt/node22/lib/node_modules node tools/test/tips.js [画像を残すフォルダ]
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123', OUT = process.argv[2];
const SIZES = [[320, 568], [375, 667], [375, 600], [390, 844], [430, 932]], WALK = [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]];
(async () => {
  const b = await chromium.launch();
  let bad = 0, seen = 0;
  const jobs = SIZES.flatMap(([w, h]) => ['puchai', 'otoshi', 'huisne'].map((st) => [w, h, st]));
  await Promise.all([0, 1, 2, 3].map(async () => {
    while (jobs.length) {
      const [w, h, st] = jobs.shift();
      const p = await (await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' })).newPage();
      p.on('pageerror', (e) => { bad++; console.log('ERR', e.message); });
      p.on('console', (m) => { if (m.type() === 'error' && !/vibrate/.test(m.text())) { bad++; console.log('C', m.text().slice(0, 200)); } });
      await p.goto(BASE + '/');
      await p.waitForFunction(() => window.__save);
      for (const [wi, walk] of WALK.entries()) {
        const r = await p.evaluate(async ([st, walk]) => {
          const s = window.__save, U = await import('/js/ui.js');
          s.login = { last: (await import('/js/util.js')).todayStr(), days: 3 };
          s.settings.bgm = s.settings.sfx = 0;
          s.seen.nestTut = s.seen.trioTip = window.__save.seen.pairTip = false;
          U.clearScreens();
          U.getApp().startGame('ruby', { stageId: st });
          const g = window.__game, h = g.hazards, out = [];
          g.god = true;
          g.weapons.length = 0;
          const look = (name) => {
            const c = document.querySelector('.nt-card').getBoundingClientRect(), q = document.querySelector('.nt-hole').getBoundingClientRect(), btn = document.querySelector('.nt-card .btn').getBoundingClientRect();
            const over = Math.max(0, Math.min(c.bottom, q.bottom) - Math.max(c.top, q.top));
            out.push({ name, top: Math.round(c.top), bottom: Math.round(innerHeight - c.bottom), btn: Math.round(innerHeight - btn.bottom), over: Math.round(over) });
          };
          // 掘る所まで：瓦礫の上に立ち続け、掘り終わったら walk の向きへ歩く
          let on = null, dug = false;
          for (let i = 0; i < 60 * 14; i++) {
            const tip = document.querySelector('.nt');
            if (tip) {
              look(tip.querySelector('h2').textContent);
              if (/宝箱/.test(tip.querySelector('h2').textContent)) return out;
              tip.querySelector('.btn').onclick();
              continue;
            }
            g.enemies.length = 0;
            g.modalQueue.length = 0;
            g.state = 'play';
            if (!on) { on = h.s.tutRub || (st !== 'otoshi' && h.around(g.player.x, g.player.y, []).find((o) => o.kind === 'rub' && !o.done)) || null; if (on && st !== 'otoshi') { g.player.x = on.x; g.player.y = on.y; } }
            if (on && !dug && st === 'otoshi' && h.s.tut === 1) { g.player.x = on.x; g.player.y = on.y + 10; }
            if (on && on.done) dug = true;
            g.input.x = dug ? walk[0] : 0;
            g.input.y = dug ? walk[1] : 0;
            g.update(1 / 60);
          }
          return out.concat({ name: '箱の説明が出ない', top: -1, bottom: 0, btn: 0, over: 0 });
        }, [st, walk]);
        for (const q of r) {
          seen++;
          const ng = q.top < 0 || q.bottom < 0 || q.btn < 0 || q.over > 12;
          if (ng) { bad++; console.log(`✗ ${st} ${w}x${h} 歩く向き ${walk} 「${q.name}」 上 ${q.top}・下 ${q.bottom}・重なり ${q.over}`); }
        }
        if (OUT && wi < 2) { await p.waitForTimeout(250); await p.screenshot({ path: `${OUT}/tip_${st}_${w}_${wi}.png` }); }
      }
      await p.close();
    }
  }));
  console.log(bad ? `NG ${bad}（説明 ${seen} 回）` : `ok 説明 ${seen} 回、全部画面に収まり、照らした所に重ならない`);
  await b.close();
  process.exit(bad ? 1 : 0);
})();
