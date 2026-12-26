// 照らす説明（tips.js・nest-tut.js）の点検。第5章：画面に収まるか・照らした所（箱など）に重ならないかを、画面の大きさ × 掘ったあとに歩く向きで見る。
// ランの基本：1 つずつ出る場面を作り、収まるか・閉じて続くか・2 度目は出ないか・見たことにする印と再表示。ステージの仕掛け：歩いて 2 分以内に出るか。ラン以外の画面：順に出て、2 度目は出ないか
// 使い方：NODE_PATH=/opt/node22/lib/node_modules node tools/test/tips.js [画像を残すフォルダ]（1 分ほど。PART=nest・run・stage・page でそこだけ）
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123', OUT = process.argv[2];
const SIZES = [[320, 568], [375, 667], [375, 600], [390, 844], [430, 932]], WALK = [[0, 0], [0, 1], [0, -1], [1, 0], [-1, 0]];
(async () => {
  const b = await chromium.launch();
  let bad = 0, seen = 0;
  const PART = process.env.PART, part = (k, list) => (!PART || PART === k ? list : []);
  const jobs = part('nest', SIZES).flatMap(([w, h]) => ['puchai', 'otoshi', 'huisne', 'gnita', 'hesperis', 'izumo', 'hvergelmir', 'patmos'].map((st) => [w, h, st]));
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
          s.seen.nestTut = s.seen.trioTip = window.__save.seen.pairTip = window.__save.seen.curseTip = window.__save.seen.stealTip = window.__save.seen.sakeTip = window.__save.seen.rataTip = window.__save.seen.crownTip = false;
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
              if (/宝箱|林檎|番人|酒樽|ラタトスク|冠/.test(tip.querySelector('h2').textContent)) return out;
              tip.querySelector('.btn').onclick();
              continue;
            }
            g.enemies.length = 0;
            g.modalQueue.length = 0;
            g.state = 'play';
            if (!on) { on = h.s.tutRub || (st !== 'otoshi' && h.around(g.player.x, g.player.y, []).find((o) => o.kind === 'rub' && !o.done)) || null; if (on && st !== 'otoshi') { g.player.x = on.x; g.player.y = on.y; } }
            if (on && !dug && st === 'otoshi' && h.s.tut === 1) { g.player.x = on.x; g.player.y = on.y + 10; }
            if (on && on.done) dug = true;
            // 番人の竜：1 個目の林檎は取る（取ったあとの、番人の首の予告で説明が出る）
            { const b = (g.stage.steal || (g.stage.lands && !h.s.crowns.length)) && h.s.boxes.find((q) => !q.tier && (q.land || q.rat)); if (b) { g.player.x = b.x; g.player.y = b.y; if (g.stage.lands) h.s.boxes.length = 1; } }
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
  // ランの基本（tips.js の RUN と CARD）
  const RUN_IDS = ['move', 'level', 'elite', 'evolve', 'break', 'fever', 'thief', 'warn', 'limit'], left = part('run', [[320, 568], [375, 667], [390, 844]]).flatMap((z) => RUN_IDS.map((id) => [z, id]));
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let j; (j = left.shift());) {
      const [[w, h], id] = j, p = await (await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' })).newPage();
      p.on('pageerror', (e) => { bad++; console.log('ERR', id, e.message); });
      await p.goto(`${BASE}/?auto=ruby&tips&god&stage=${id === 'warn' ? 'magma' : 'wastes'}`);
      await p.waitForFunction(() => window.__game);
      const r = await p.evaluate(async (id) => {
        const s = window.__save, g = window.__game, T = await import('/js/tips.js'), { WEAPONS } = await import('/js/data.js'), q = (x) => document.querySelector(x), wait = (ms) => new Promise((r) => setTimeout(r, ms));
        T.tipsKnown(s);
        s.settings.bgm = s.settings.sfx = 0;
        // 印を付ける前に、始まりの説明が出ていたら閉じる
        if (q('.nt')) { q('.nt').remove(); g.state = 'play'; }
        const clear = () => { if (g.state === 'modal' && !q('.nt')) { q('#screens').innerHTML = ''; g.state = 'play'; } g.modalQueue.length = g.pendingLevels = 0; };
        // その場面を作る
        const scene = async (max) => {
          clear();
          g.clock = Math.max(g.clock, (g.tipAt || 0) + 30);
          if (id === 'level' || id === 'limit') {
            const w0 = g.weapons[0], roll = g.rollChoices;
            if (id === 'limit') g.rollChoices = () => [{ type: 'lb', id: w0.id, stat: 0 }, { type: 'heal25' }];
            g.modalQueue.push({ type: 'level' }); g.update(1 / 60);
            g.rollChoices = roll;
            await wait(700);
            return;
          }
          const c = g.player;
          if (id === 'elite') g.spawnEnemy('slime', c.x + 90, c.y - 90, { elite: true });
          if (id === 'thief') g.spawnEnemy('thief', c.x - 80, c.y + 90).life = 12;
          if (id === 'evolve') { if (!g.passives.length) g.addPassive(WEAPONS[g.weapons[0].id].evo.with); await wait(600); }
          if (id === 'break') g.time = Math.max(g.time, 119.5);
          if (id === 'fever') g.feverGauge = g.feverNeed * 0.5;
          if (id === 'warn') g.time = Math.max(g.time, 60);
          for (let k = 0; k < max && !q('.nt'); k++) { clear(); q('#banners').innerHTML = q('#toasts').innerHTML = ''; g.update(1 / 60); }
          await wait(60);
        };
        await scene(150);
        if (q('.nt')) return { err: '見たことにした説明が出た' };
        s.seen.tips[id] = false;
        await scene(3000);
        if (!q('.nt')) return { err: `出ない（${g.time.toFixed(0)} 秒・ボス ${g.fighting()}・シーフ ${g.enemies.filter((e) => e.ai === 'thief').map((e) => [e.x - g.player.x, e.y - g.player.y].map(Math.round)).join(' ')}）` };
        const a = q('.nt-hole').getBoundingClientRect(), c = q('.nt-card').getBoundingClientRect(), o = { top: Math.round(c.top), bottom: Math.round(innerHeight - c.bottom), over: Math.max(0, Math.round(Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top))), name: q('.nt h2').textContent };
        await wait(480);
        q('.nt .btn').click();
        if (q('.nt')) return { err: '閉じない' };
        const lv = id === 'level' || id === 'limit';
        if (g.state !== (lv ? 'modal' : 'play')) return { err: `閉じたあとの状態が ${g.state}` };
        if (!s.seen.tips[id]) return { err: '見た印が付かない' };
        T.tipsAgain();
        if (s.seen.tips[id]) return { err: '再表示を有効にしても戻らない' };
        return o;
      }, id);
      seen++;
      if (OUT) await p.screenshot({ path: `${OUT}/run_${id}_${w}.png` });
      if (r.err || r.top < 0 || r.bottom < 0 || r.over > 12) { bad++; console.log(`✗ ${id} ${w}x${h}`, JSON.stringify(r)); }
      await p.context().close();
    }
  }));
  // ステージの仕掛け：自動で歩かせて、2 分以内に出て、収まるか（地形しだいなので、出なければもう 1 度だけ試す）
  const kinds = (await import('../../js/stages.js')).STAGES.filter((s) => s.no >= 6 && s.no <= 22), todo = part('stage', [[320, 568], [390, 844]]).flatMap((z) => kinds.map((s) => [z, s, 1]));
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let j; (j = todo.shift());) {
      const [[w, h], st, again] = j, p = await (await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' })).newPage();
      p.on('pageerror', (e) => { bad++; console.log('ERR', st.id, e.message); });
      await p.goto(`${BASE}/?auto=ruby&tips&god&stage=${st.id}`);
      await p.waitForFunction(() => window.__game);
      const r = await p.evaluate(async (id) => {
        const s = window.__save, g = window.__game, T = await import('/js/tips.js'), q = (x) => document.querySelector(x);
        if (q('.nt')) { q('.nt').remove(); g.state = 'play'; }
        T.tipsKnown(s);
        s.settings.bgm = s.settings.sfx = 0;
        for (let k = 0; k < 6900 && !q('.nt'); k++) {
          if (g.state === 'modal') { q('#screens').innerHTML = ''; g.state = 'play'; }
          g.modalQueue.length = g.pendingLevels = 0;
          if (k % 150 < 10) q('#banners').innerHTML = q('#toasts').innerHTML = '';
          g.botInput(); g.update(1 / 60);
        }
        if (!q('.nt')) return { none: true };
        const a = q('.nt-hole').getBoundingClientRect(), c = q('.nt-card').getBoundingClientRect();
        return { top: Math.round(c.top), bottom: Math.round(innerHeight - c.bottom), over: Math.max(0, Math.round(Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top))), mark: !!s.seen.tips[id] };
      }, st.hazard);
      await p.context().close();
      if (r.none && again) { todo.push([[w, h], st, 0]); continue; }
      seen++;
      if (r.none || !r.mark || r.top < 0 || r.bottom < 0 || r.over > 12) { bad++; console.log(`✗ STAGE ${st.no} ${w}x${h}`, JSON.stringify(r)); }
    }
  }));
  // ラン以外の画面：初めて開くと順に出て、収まり、2 度目は出ないか。競りの時計は説明の間だけ止まるか
  const OPEN = {
    workshop: [1, 'U.showShop()'], masterworks: [1, 'U.showShop(true)'], mining: [1, 'U.showGacha()'], exchange: [1, 'U.showExchange()'], beasts: [1, "A.showAtelier('beasts')"],
    rush: [1, "s.stageTab = 'boss'; U.showStageSelect()"], auction: [2, "A.showAtelier('auction')"], bid: [1, "A.showAtelier('auction'); q('#auc-go').click()"],
    gear: [2, 'G.showGear()'], biz: [3, 'B.showBiz()'], bizfin: [1, "B.showBiz(); q('[data-tab=fin]').click()"], bizipo: [1, "B.showBiz(); q('[data-tab=ipo]').click()"],
    polish: [1, "A.showAtelier('polish')"], cut: [2, "A.showAtelier('polish'); q('.rough-row:not(.off) [data-a=play]').click()"],
  }, pages = part('page', [[320, 568], [375, 667], [390, 844]]).flatMap((z) => Object.keys(OPEN).map((k) => [z, k]));
  await Promise.all([0, 1, 2, 3].map(async () => {
    for (let j; (j = pages.shift());) {
      const [[w, h], k] = j, p = await (await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' })).newPage();
      p.on('pageerror', (e) => { bad++; console.log('ERR', k, e.message); });
      await p.goto(`${BASE}/?tips`);
      await p.waitForFunction(() => window.__save);
      const r = await p.evaluate(async ([k, n, js]) => {
        const s = window.__save, q = (x) => document.querySelector(x), wait = (ms) => new Promise((r) => setTimeout(r, ms)), out = [];
        const { STAGES, noteOpened } = await import('/js/stages.js'), U = await import('/js/ui.js'), A = await import('/js/atelier-ui.js'), G = await import('/js/gear.js'), B = await import('/js/biz-ui.js');
        s.login = { last: (await import('/js/util.js')).todayStr(), days: 1 };
        s.settings.bgm = s.settings.sfx = 0;
        s.coins = 9e6; s.dust = 40; s.rough.rough = 3; s.rough.shard = 2;
        s.jewels.ruby = { n: 14, best: 2, ct: 3, have: 12 };
        s.gear = { list: [], n: 3, on: {}, well: 0 };
        for (const st of STAGES.slice(0, 16)) s.stages[st.id] = { cleared: true, best: 430, heat: 0 };
        noteOpened(s);
        s.unlockQ = [];
        // ほかの画面の説明は見たことにする
        s.seen.tips = Object.fromEntries(['auction', 'polish', 'mining', 'biz'].filter((x) => x !== k).map((x) => [x, true]));
        const open = () => new Function('U', 'A', 'G', 'B', 's', 'q', js)(U, A, G, B, s, q);
        open();
        for (let i = 0; i < n; i++) {
          for (let t = 0; t < 40 && !q('.nt'); t++) await wait(100);
          if (!q('.nt')) return { err: `${i + 1} つ目が出ない` };
          const held = k === 'bid' && q('#ah').style.transform;
          await wait(480);
          const a = q('.nt-hole').getBoundingClientRect(), c = q('.nt-card').getBoundingClientRect();
          out.push([Math.round(c.top), Math.round(innerHeight - c.bottom), Math.max(0, Math.round(Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)))]);
          if (k === 'bid' && q('#ah').style.transform !== held) return { err: '説明の間に競りの時計が進む' };
          q('.nt .btn').click();
        }
        await wait(700);
        if (q('.nt')) return { err: '多く出る' };
        if (k === 'bid' && !q('#ah').style.transform) return { err: '閉じても競りの時計が動かない' };
        q('#screens').innerHTML = '';
        if (k !== 'bid') { open(); await wait(900); if (q('.nt')) return { err: '2 度目も出る' }; }
        return { out };
      }, [k, ...OPEN[k]]);
      seen += OPEN[k][0];
      if (r.err || r.out.some(([t, d, o]) => t < 0 || d < 0 || o > 12)) { bad++; console.log(`✗ ${k} ${w}x${h}`, JSON.stringify(r)); }
      await p.context().close();
    }
  }));
  console.log(bad ? `NG ${bad}（説明 ${seen} 回）` : `ok 説明 ${seen} 回、全部画面に収まり、照らした所に重ならない`);
  await b.close();
  process.exit(bad ? 1 : 0);
})();
