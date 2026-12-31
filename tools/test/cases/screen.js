// 操作の点検：スティック・素早い 2 度押し・操作の結果の知らせ
module.exports = ({ page, say }) => {
  const stick = async () => {
    const p = await page('?auto=ruby&god');
    await p.waitForFunction(() => window.__game.state === 'play');
    await p.waitForTimeout(500);
    const r = await p.evaluate(async () => {
      const c = document.elementFromPoint(100, 600), g = window.__game;
      const T = (id, x, y) => new Touch({ identifier: id, target: c, clientX: x, clientY: y });
      const ev = (type, t, all) => c.dispatchEvent(new TouchEvent(type, { bubbles: true, cancelable: true, changedTouches: [t], touches: all, targetTouches: all }));
      const raf = () => new Promise((f) => requestAnimationFrame(f));
      const wait = async () => { for (let i = 0; i < 4; i++) await raf(); };
      const v = () => [Math.round(g.input.x), Math.round(g.input.y)].join();
      const out = [];
      ev('touchstart', T(1, 100, 600), [T(1, 100, 600)]); ev('touchmove', T(1, 160, 600), [T(1, 160, 600)]); await wait(); out.push(v());
      // 1 本目の touchend は届かない
      ev('touchstart', T(2, 200, 600), [T(2, 200, 600)]); ev('touchmove', T(2, 200, 540), [T(2, 200, 540)]); await wait(); out.push(v());
      ev('touchend', T(2, 200, 540), []); await wait(); out.push(v());
      return out;
    });
    say(r.join(' ') === '1,0 0,-1 0,0', 'スティック（右 → 離した合図なしで上 → 離す）', r);
    await p.context().close();
  };

  const doubleTap = async () => {
    const p = await page('');
    await p.evaluate(async () => { const { todayStr } = await import('/js/util.js'); const { persist } = await import('/js/save.js'); window.__save.login = { last: todayStr(), days: 1 }; window.__save.coins = 1e7; persist(); });
    await p.reload();
    await p.waitForFunction(() => window.__save);
    const NG = [];
    for (const gap of [80, 180, 280]) {
      await p.evaluate(async () => { (await import('/js/ui.js')).showShop(); });
      await p.waitForTimeout(400);
      const n = await p.evaluate(() => document.querySelectorAll('#list > *').length);
      for (let i = 0; i < n; i++) {
        const xy = await p.evaluate((i) => { const r = document.querySelectorAll('#list > *')[i].getBoundingClientRect(); const x = r.left + r.width * 0.4, y = r.top + r.height / 2; return document.querySelectorAll('#list > *')[i].contains(document.elementFromPoint(x, y)) ? [x, y] : null; }, i);
        if (!xy) continue;
        const a = await p.evaluate(() => window.__save.coins);
        await p.mouse.click(...xy); await p.waitForTimeout(gap); await p.mouse.click(...xy); await p.waitForTimeout(60);
        const z = await p.evaluate(() => { const o = document.querySelector('.sht-over'); const n = !!o; document.querySelectorAll('.sht-over').forEach((x) => x.remove()); return [window.__save.coins, n]; });
        if (z[0] !== a) NG.push(`${i + 1} 行目を ${gap}ms で 2 回：購入された`);
        else if (!z[1]) NG.push(`${i + 1} 行目を ${gap}ms で 2 回：シートが閉じた`);
      }
    }
    // 伝説の宝石：一覧のカードを 2 回押すと、2 回目が次の画面の支払いのボタンに重なる
    const legend = await p.evaluate(async () => {
      const { showLegends } = await import('/js/legends.js');
      window.__save.coins = 1e9;
      const out = [];
      showLegends(() => {});
      for (let i = 0; i < document.querySelectorAll('.lg-card').length; i++) {
        document.querySelectorAll('.lg-card')[i].click();
        await new Promise((f) => setTimeout(f, 200));
        const pay = document.querySelector('.lg-pays button');
        pay.scrollIntoView({ block: 'center' });
        const q = pay.getBoundingClientRect(), hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        if (hit && pay.contains(hit)) out.push(i + 1);
        showLegends(() => {});
      }
      return out;
    });
    if (legend.length) NG.push(`伝説の宝石 ${legend.join()} 枚目：開いた直後に支払いが押せる`);
    say(!NG.length, '行の連打', NG);
    await p.context().close();
  };

  const sheetTwice = async () => {
    const p = await page('');
    await p.evaluate(async () => {
      const s = window.__save, GC = await import('/js/gear-core.js'), G = await import('/js/gear.js');
      s.login = { last: (await import('/js/util.js')).todayStr(), days: 1 };
      const [it] = [GC.rollGear(['ruby'], 3, 4, { rank: 3, slot: 'ring' })];
      G.addGear([it]);
      document.querySelector('#screens').innerHTML = '';
      G.gearSheet(it);
    });
    await p.waitForTimeout(700);
    // 続けて 2 回押す（2 回目は、閉じる動きの間に、まだ画面に残っているボタンへ届く）
    const on = await p.evaluate(() => { for (let i = 0; i < 2; i++) { const q = document.querySelector('.bsheet [data-wear]'); if (q) q.click(); } return window.__save.gear.on.ring > 0; });
    say(on, 'シートのボタンを素早く 2 回押しても、1 回だけ効く', { 着けている: on });
    await p.context().close();
  };

  // メニューの操作の結果（リセットした・統合した など）が、開いている画面やシートの裏に隠れないか。
  // 知らせの真ん中に見えているものが、知らせ自身かどうかで見る（SHOT=フォルダ で画像も残す）
  const notices = async () => {
    const p = await page('');
    await p.setViewportSize({ width: 375, height: 667 });
    p.on('dialog', (d) => d.accept());
    const top = async (name, want) => {
      await p.waitForSelector('#notice .notice', { timeout: 5000 }).catch(() => {});
      await p.waitForTimeout(260);
      const r = await p.evaluate(() => {
        const n = document.querySelector('#notice .notice'), box = document.querySelector('#notice');
        if (!n) return { 文: null };
        const q = n.getBoundingClientRect();
        box.style.pointerEvents = 'auto';
        n.style.pointerEvents = 'auto';
        const hit = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2);
        box.style.pointerEvents = n.style.pointerEvents = '';
        return { 文: n.querySelector('b').textContent, 手前: n.contains(hit), はみ出し: q.left < 0 || q.right > innerWidth, 裏の文字: document.querySelectorAll('#banners .banner').length };
      });
      if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}/${name}.png` });
      say(r.文 === want && r.手前 && !r.はみ出し && !r.裏の文字, `メニューの知らせ：${name}`, r.文 === want && r.手前 ? want : r);
      await p.evaluate(() => document.querySelector('#notice').replaceChildren());
    };
    await p.evaluate(() => {
      localStorage.setItem('jewel-survivor-diag', JSON.stringify({ launches: 3, crashes: [{ ts: Date.now(), up: 600, screen: 'title' }], notes: [] }));
      Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} } });
    });
    const ui = (fn, ...a) => p.evaluate(async ([f, x]) => { const U = await import('/js/ui.js'); U[f](...x.map((v) => (v === 'back' ? () => U.showTitle() : v))); }, [fn, a]);
    const tap = (q) => p.evaluate((sel) => document.querySelector(sel).click(), q);
    await ui('showSettings', 'back', false, 'sec-diag');
    await tap('#dgcopy');
    await top('記録のコピー', '記録をコピーしました');
    await p.evaluate(() => { const b = document.querySelector('#dgclear'); b.disabled = false; b.click(); b.click(); });
    await top('記録のリセット', '記録を消しました');
    const life = (id) => p.evaluate(async (q) => { const U = await import('/js/ui.js'); (await import('/js/rebirth.js')).showRebirth(() => U.showTitle()); document.querySelector(q).click(); const y = document.querySelector('#rb-yes'); y.click(); y.click(); }, id);
    await life('#rb-go');
    await top('転生', '前世へ退避しました');
    await life('#rb-again');
    await top('再転生', '統合して再転生しました');
    await life('#rb-merge');
    await top('統合', '前世と統合しました');
    // バックアップの読み込み
    await ui('showSettings', 'back', false, 'sec-backup');
    const file = await p.evaluate(async () => (await import('/js/save.js')).exportSave());
    const input = await p.$('input[type=file]');
    await input.setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(file) });
    await top('バックアップの読み込み', 'バックアップを読み込みました');
    // シートや、シートの上に重ねる画面が開いていても手前か
    await p.evaluate(async () => { const U = await import('/js/ui.js'); U.openSheet('<div style="height:420px">.</div>'); const s = document.createElement('div'); s.className = 'screen dim art-screen'; s.style.background = '#123'; document.querySelector('#screens').appendChild(s); U.notice('TEST', 'シートの上'); });
    await top('シートの上', 'シートの上');
    await p.context().close();
  };

  // 採掘：3 行だけを出して、ほかは畳む。出す行は、選ぶまではコインに合わせて決まり、選んだら残る。いちばん大きい回数まで掘れる
  const mining = async () => {
    const p = await page(''), out = [];
    const rows = () => p.evaluate(() => [...document.querySelectorAll('.gacha-screen .mrow')].filter((x) => x.offsetHeight).map((x) => x.querySelector('b').textContent).join(''));
    const open = async (o) => { await p.evaluate(async (o) => { Object.assign(window.__save, o); window.__save.seen.tips = { mining: true }; document.querySelectorAll('#screens > *').forEach((x) => x.remove()); (await import('/js/ui.js')).showGacha(); }, o); return rows(); };
    const tap = async (q) => { await p.click(q); await p.waitForTimeout(420); };
    out.push(await open({ coins: 1000, upgrades2: {} }), await open({ coins: 30000, upgrades2: { mine100: 3 } }), await open({ coins: 2e12, upgrades2: { mine100: 5, mine10m: 4 } }));
    await tap('#gmore'); out.push(await rows()); await tap('#gmore');
    // 4 つ目は選べない。1 つ外してから選ぶ
    await tap('#gpick'); await tap('.mine-pick [data-n="1"]'); out.push(await p.evaluate(() => document.querySelector('.mine-cnt').textContent + document.querySelectorAll('.mine-pick .on').length));
    await tap('.mine-pick [data-n="1000000000"]'); await tap('.mine-pick [data-n="1000000"]'); await tap('[data-ok]'); out.push(await rows());
    await p.reload(); await p.waitForFunction(() => window.__save); out.push(await open({}));
    say(out.join(' ') === '×1×10 ×10×100×1K ×100M×1B×10B ×100M×1B×10B×1×10×100×1K×10K×100K×1M×10M 3 / 33 ×1M×100M×10B ×1M×100M×10B', '採掘の行（畳む・選ぶ・残る）', out);
    const r = await p.evaluate(async () => { const s = window.__save, a = [s.coins, s.stats.gacha]; Object.assign(s, { rough: {}, dust: 0 }); document.querySelector('#g10000000000').click(); const R = s.rough; return { コイン: a[0] - s.coins, 回数: s.stats.gacha - a[1], 秘石: R.mystic / 1e10, 大原石: R.large / 1e10, 原石: R.rough / 1e10, 欠片: R.shard / 1e10, 整数: Object.values(R).every(Number.isSafeInteger) }; });
    const near = (v, w) => Math.abs(v / w - 1) < 0.001;
    say(r.コイン === 1.35e12 && r.回数 === 1e10 && r.整数 && near(r.秘石, 0.05 + 0.95 * 0.03) && near(r.大原石, 0.095) && near(r.原石, 0.95 * 0.27) && near(r.欠片, 0.95 * 0.6 * 2), '10B 連の中身', r);
    await p.context().close();
  };

  return [
    stick, doubleTap, sheetTwice, notices, mining,
  ];
};
