// ありがちな不具合の点検：ゲームでよくある壊れ方を、1 つずつ条件を作って確かめる。
//   node tools/test/pitfalls.js      （接続先は BASE。悪いところがあれば終了コード 1。30 秒ほど）
//  1. HURRY：時計が 2 倍で進んでも、当たりの間隔は変わらないか（火力まで上がっていないか）
//  2. 重なり：敵・弾が自機とぴったり同じ点に来ても、座標や HP が数のままか
//  3. リミットブレイク：間隔が下限に届いたウェポンに、効かないクールダウンが出ないか
//  4. 経験値：落ちているものが多いとき、拾った石にまとめて消えないか
//  5. スティック：指を離した合図が届かなくても、次の指で動かせるか
//  6. 連打：行を素早く 2 回押しても、開いたシートの購入ボタンまで押されないか
//  7. セーブ：壊れたとき・数でない値・書けないとき
//  8. トレーニング：HP 無限の群れが、CHAOS の全装備でも倒れず、画面から消えず、瞬間移動しないか。左のパネルの一時停止とコピー
//  9. 経営：端末の時計を戻したあとの後押しと来客、再上場の直後に伝説の宝石へ払える額
// 10. 画面の解放：新規・転生中・古いセーブで開いているもの（stages.js の GATES）。古いセーブで開いていたものが閉じないか、転生と合流のあと
// 11. 胴の長いボス：1 発が何節にも重ねて当たらないか、連鎖が周りの敵へ広がるか、数字が当たった節に出るか、ブレイクの近さを当たった節で見るか
// 12. 音：BGM の音源が例外で止まっても、作り直して鳴り続け、動作の記録に残るか
// 13. コマ送り：画面の更新の時刻が丸められたり揺れたりして届いても、どのコマも同じだけ進み、時間もずれないか
// 14. 凍結と時間停止：ボスとその胴には効かず、雑魚には効くか
// 15. 敵の壁：横へ動いても端が見えず、空いた穴の位置が動かず、通り過ぎたら消えるか。逃げ続けたら崩れるか。時間停止で止まるか
// 16. 最終ボスの撃破：残りの敵・弾・予告がその場で消え、新しく出ず、宝箱は出ずに中のコインだけ増えるか。
//     時計が止まり、レベルアップの画面もフィーバーも出ないか。ENDLESS では変わらないか
// 17. 返金：上位工房を全部上げたセーブを何度起動しても、コインが増えないか。値下げの前に買ったセーブには 1 度だけ差額が返るか
// 18. 竜の場面：開けていない箱・飛んでいるケース・横切る影が、場面を最後まで見ても、飛ばしても、途中で保存して再開しても、戦いの床に残らないか
// 19. シート：ボタンを素早く 2 回押したとき、閉じる動きの間の 2 回目が効かないか（「着ける」のあとに外れないか）
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123';
const KEY = 'jewel-survivor-save-v1', PAST = 'jewel-survivor-past-v1';
let bad = 0;
const say = (ok, name, info) => { if (!ok) bad++; console.log(ok ? 'ok' : 'NG', name, info === undefined ? '' : JSON.stringify(info)); };

// 乱数を固定し、描画のループを止める（update は自分で回す）
const freeze = () => {
  let s = 777;
  Math.random = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  window.requestAnimationFrame = () => 0;
};

(async () => {
  // タイトルの宝石（WebGL）を CPU で描くと数秒止まり、待ち時間に間に合わないことがあるので、WebGL なしで動かす
  const b = await chromium.launch({ args: ['--disable-gpu', '--disable-software-rasterizer', '--autoplay-policy=no-user-gesture-required'] });
  const page = async (q, init) => {
    const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, hasTouch: true });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => say(false, '例外', e.message));
    if (init) await p.addInitScript(init);
    await p.goto(`${BASE}/${q}`);
    await p.waitForFunction((g) => (g ? window.__game : window.__save), !!q);
    return p;
  };

  // 動かない的を 1 体置いて 12 秒、当たった回数を数える
  const hits = (id) => {
    const g = window.__game, w = g.getWeapon(id);
    g.weapons = [w];
    g.director = () => {};
    g.enemies.length = 0;
    g.player.x = g.player.y = 0;
    const e = g.spawnEnemy('golem', id === 'opal' ? 90 : 70, 0, {});
    e.r = 60; e.infHp = true; e.hp = e.maxHp = 1e9;
    let n = 0;
    const dmg = g.damage;
    g.damage = function (t, v, o = {}) { if (t === e && o.wid === id) n++; return dmg.call(this, t, v, o); };
    for (let i = 0; i < 720; i++) { g.modalQueue.length = 0; g.state = 'play'; e.x = id === 'opal' ? 90 : 70; e.y = 0; g.update(1 / 60); }
    g.damage = dmg;
    return n;
  };
  const hurry = async (id) => {
    const r = [];
    for (const h of ['', '&hurry']) {
      const p = await page(`?auto=ruby&god&norender&stage=wastes&build=${id}:evo${h}`, freeze);
      r.push(await p.evaluate(hits, id));
      await p.context().close();
    }
    say(r[0] > 5 && r[1] <= r[0] * 1.15 && r[1] >= r[0] * 0.85, `HURRY の当たりの回数 ${id}`, { ふだん: r[0], HURRY: r[1] });
  };

  // hz：画面の更新の回数、whole：時刻を 1 ミリ秒単位に切り捨てるか、jit：時刻の揺れ（ミリ秒）、want：コマごとに進んだ回数の並び、lite：低負荷モード
  const pace = async (name, hz, whole, jit, want, lite = false) => {
    const p = await page('?auto=ruby&god&norender&stage=wastes', () => { window.requestAnimationFrame = (f) => { window.__f = f; return 1; }; });
    const r = await p.evaluate(([hz, whole, jit, lite]) => {
      window.__save.settings.lite = lite;
      const g = window.__game, up = g.update, t0 = Math.ceil(performance.now()) + 1000, seq = [];
      let n = 0, s = 7;
      const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      g.update = function (dt) { n++; return up.call(this, dt); };
      // 敵を出さない（途中でレベルアップの画面が開くと、そのコマの残りは進まない）
      g.director = () => {};
      g.enemies.length = 0;
      for (let i = 0; i < 1200; i++) {
        const t = t0 + (i * 1000) / hz + (rnd() * 2 - 1) * jit;
        n = 0;
        window.__f(whole ? Math.floor(t) : t);
        if (i > 3) seq.push(n);
      }
      return seq.join('');
    }, [hz, whole, jit, lite]);
    // 進んだ時間が、画面の更新の時間とずれていないか（1196 コマ分）
    const off = [...r].reduce((a, c) => a + +c, 0) - (r.length * 60) / hz;
    say(want.test(r) && Math.abs(off) <= 2, `コマ送り ${name}`, { 並び: r.slice(0, 24), ずれ: off });
    await p.context().close();
  };

  const overlap = async (stage, build) => {
    const p = await page(`?auto=ruby&god&norender&stage=${stage}&build=${build}&t=100`, freeze);
    const r = await p.evaluate(() => {
      const g = window.__game, out = new Set(), ok = Number.isFinite;
      const boss = g.stage.events.filter((e) => e.type === 'boss').map((e) => e.enemy);
      const chk = (n, o, ks) => { for (const k of ks) if (o[k] !== undefined && !ok(o[k])) out.add(`${n}.${k}`); };
      for (let i = 0; i < 1500; i++) {
        g.modalQueue.length = 0; g.state = 'play'; g.pendingClear = false; g.timeScale = 1; g.slowT = 0;
        const p = g.player;
        if (i % 500 === 0) g.spawnEnemy(boss[(i / 500) % boss.length], p.x, p.y, {});
        if (i % 3 !== 2) for (const a of [g.enemies.filter((e) => !e.segment), g.projs, g.ebullets, g.pickups]) for (const o of a) { o.x = p.x; o.y = p.y; }
        g.input.x = i % 400 < 200 ? 0 : 1;
        g.update(1 / 60);
        chk('自機', p, ['x', 'y', 'hp']);
        for (const e of g.enemies) chk(e.type, e, ['x', 'y', 'hp']);
        for (const o of g.projs) chk(`弾 ${o.wid}`, o, ['x', 'y', 'vx', 'vy']);
        for (const o of g.ebullets) chk('敵の弾', o, ['x', 'y', 'vx', 'vy']);
      }
      return [...out];
    });
    say(!r.length, `自機と同じ点に重なる ${stage}`, r);
    await p.context().close();
  };

  // 間隔を限界まで短くして、出てくるクールダウンの候補が本当に効くか（撃った直後の残り時間 w.t で見る。出たり消えたりするものは、消えている時間）
  const limitBreak = async () => {
    const p = await page('?auto=ruby&god&norender&stage=wastes&build=ruby:evo', freeze);
    const r = await p.evaluate(async () => {
      const g = window.__game, { WEAPONS, LIMIT_BREAK, WEAPON_MAX } = await import('/js/data.js'), { weaponStats } = await import('/js/weapons.js');
      const NG = [], cs = g.computeStats;
      g.director = () => {};
      g.computeStats = function () { cs.call(this); this.stats.cooldown = 0.35; for (const w of this.weapons) w.s = weaponStats(this, w); };
      const e = g.spawnEnemy('golem', 80, 0, {});
      e.infHp = true; e.hp = e.maxHp = 1e9;
      const gap = (w) => {
        g.computeStats();
        w.t = 0; w.bq = []; w.on = true;
        let last = 0, best = 0;
        for (let i = 0; i < 400 && !best; i++) { g.modalQueue.length = 0; g.state = 'play'; last = w.t; g.update(1 / 60); if (w.t > last + 0.01) best = w.t; }
        return best;
      };
      // 撃つ間隔だけでは分からない進化（ダイヤモンドは連射が上限に届くと威力に回る）は、体に重ねた敵へ 6 秒に当てた威力の合計で見る
      const BY_DMG = new Set(['diamond']);
      const dealt = (w) => {
        g.computeStats();
        const od = g.damage, luck = g.stats.luck;
        let sum = 0;
        w.t = 0; g.projs.length = 0; e.hitT = {};
        g.damage = function (t, a, o) { if (t === e) sum += a; return od.call(this, t, a, o); };
        for (let i = 0; i < 360; i++) { g.modalQueue.length = 0; g.state = 'play'; g.stats.luck = 0; e.x = g.player.x + 5; e.y = g.player.y; g.update(1 / 60); }
        g.damage = od; g.stats.luck = luck; e.x = g.player.x + 80;
        return sum;
      };
      for (const id of Object.keys(WEAPONS)) for (const evolved of [false, true]) {
        g.weapons = []; g.passives = [];
        const w = g.addWeapon(id);
        w.level = WEAPON_MAX; w.evolved = evolved; w.lb = {};
        for (const cd of [0, 0.24, 0.45]) {
          w.lb = { cd }; gap(w);
          let seen = false;
          for (let k = 0; k < 150 && !seen; k++) { const c = g.limitBreakChoice(w, true); seen = !!c && LIMIT_BREAK[c.stat].k === 'cd'; }
          if (!seen) continue;
          const byDmg = evolved && BY_DMG.has(id), see = byDmg ? (x) => -dealt(x) : gap;
          const a = see(w); w.lb = { cd: cd + 0.03 }; const z = see(w);
          if (!(z < a)) NG.push(`${id}${evolved ? '★' : ''} ${a}→${z}`);
        }
      }
      return NG;
    });
    say(!r.length, '効かないクールダウンの候補', r);

    const xp = await p.evaluate(() => {
      const g = window.__game, pl = g.player;
      g.enemies.length = g.pickups.length = 0;
      g.rush = g.train = null;
      g.stats.growth = 1; g.feverT = 0;
      let got = 0;
      g.gainXp = (v) => { got += v; };
      // 足元に落ちたばかりの経験値 → 続けて拾うもの（拾った瞬間に敵が経験値を落とす）→ 遠くの石 400 個
      g.dropXp(pl.x, pl.y, 1);
      g.pickups[0].x = pl.x; g.pickups[0].y = pl.y;
      g.pickups.push({ kind: 'bomb', x: pl.x, y: pl.y, value: 0, vx: 0, vy: 0, vac: false, t: 0 });
      for (let i = 0; i < 400; i++) g.pickups.push({ kind: 'coin', x: pl.x + 300, y: pl.y + 300, value: 1, vx: 0, vy: 0, vac: false, t: 0 });
      g.jewelFlash = () => g.dropXp(pl.x, pl.y, 1000);
      g.updatePickups(1 / 60);
      const left = g.pickups.filter((x) => x.kind === 'xp').reduce((n, x) => n + x.value, 0);
      return { 落ちた: 1001, 拾った: got / (g.hazards.xpMul() * g.rookieXp()), 残り: left };
    });
    say(Math.abs(xp.拾った + xp.残り - xp.落ちた) < 0.01, '拾った石にまとめて消える経験値', xp);
    await p.context().close();
  };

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

  const saves = async () => {
    const p = await page('');
    const put = async (raw) => { await p.evaluate(([k, v]) => { window.__save = null; localStorage.setItem(k, v); }, [KEY, raw]); await p.reload(); await p.waitForFunction(() => window.__save); };
    const good = JSON.stringify({ coins: 123456, stats: { runs: 9 } });
    await put(good);
    await put(good.slice(0, 20));
    const r = await p.evaluate(() => ({ coins: window.__save.coins, 残っている: Object.values(localStorage).some((v) => v === '{"coins":123456,"sta') }));
    await p.waitForSelector('#toasts .toast', { timeout: 8000 }).catch(() => {});
    r.知らせ = await p.evaluate(() => [...document.querySelectorAll('#toasts .label')].filter((x) => x.textContent === 'SAVE ERROR').length);
    say(r.coins === 123456 && r.残っている && r.知らせ === 1, '途中で切れたセーブ', r);
    await put(JSON.stringify({ coins: null, stats: { runs: null, kills: 'x' }, rank: { lv: null, xp: 3 }, rough: { shard: null } }));
    const n = await p.evaluate(() => { const s = window.__save; return [s.coins, s.stats.runs, s.stats.kills, s.rank.lv, s.rough.shard]; });
    say(n.every(Number.isFinite), '数でない値', n);
    const f = await p.evaluate(async () => {
      const { persist } = await import('/js/save.js');
      document.querySelector('#toasts').innerHTML = '';
      Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
      const r = [persist(), persist(), persist()];
      await new Promise((f) => setTimeout(f, 600));
      return { r, 知らせ: [...document.querySelectorAll('#toasts .label')].filter((x) => x.textContent === 'SAVE ERROR').length };
    });
    say(f.r.every((x) => x === false) && f.知らせ === 1, 'セーブが書けない', f);
    await p.context().close();
  };

  const training = async () => {
    const p = await page('', freeze);
    const r = await p.evaluate(async () => {
      const U = await import('/js/ui.js'), D = await import('/js/data.js');
      U.getApp().startGame('ruby', { stageId: 'wastes', train: { target: 'crowd', stage: 1, crowdHp: 1500, crowdInf: true, chaos: true,
        w: D.WEAPON_IDS.map((id) => ({ id, lv: D.WEAPON_MAX, evo: true, lb: 0 })), p: D.PASSIVE_IDS.map((id) => ({ id, lv: D.PASSIVES[id].max, lb: 0 })) } });
      const g = window.__game, last = new Map();
      g.noRender = true;
      let home = 0, now = 0, jump = 0;
      for (let i = 0; i < 720; i++) {
        g.modalQueue.length = 0; g.state = 'play'; g.update(1 / 60);
        for (const e of g.enemies) if (e.trainDummy) {
          const l = last.get(e.id);
          if (l && Math.hypot(e.x - l[0], e.y - l[1]) > 20) jump++;
          last.set(e.id, [e.x, e.y]);
          if (g.inView({ x: e.px, y: e.py }, 0)) home++;
          if (g.inView(e, 0)) now++;
        }
      }
      return { 倒れた: g.trainStat.kills, 見えている割合: +(now / home).toFixed(2), 瞬間移動: jump };
    });
    say(!r.倒れた && r.見えている割合 > 0.9 && !r.瞬間移動, 'トレーニングの群れ（HP 無限・CHAOS）', r);
    const h = await p.evaluate(async () => {
      const U = await import('/js/ui.js'), { WEAPON_IDS } = await import('/js/data.js'), g = window.__game;
      const wait = (ms) => new Promise((f) => setTimeout(f, ms));
      const run = async () => { for (let k = 0; k < 3; k++) { for (let i = 0; i < 20; i++) g.frame(1 / 60); await wait(280); } };
      const look = () => JSON.stringify([document.querySelector('.tp-body').innerText, g.time, g.enemies.map((e) => [e.x, e.y]), g.projs.length, g.fx.parts.length]);
      await run();
      const b = document.querySelector('#tphold');
      b.click();
      const a = look(), t = U.trainText(g).split('\n');
      await run();
      const still = look() === a;
      b.click();
      await run();
      const st = g.trainStat, c0 = st.coins, i0 = st.items;
      g.dropPickup('coin', 0, 0, 7);
      g.dropPickup('heart', 0, 0);
      const split = st.coins - c0 === g.coinValue(7) && st.items - i0 === 1;
      // 1 秒ぶんの上限を超えて当てるたびの回復を呼んでも、表の回復は上限の分しか増えない
      const h0 = st.heal, k = (1 + g.stats.healUp) * (g.artSet.has('grail') ? 2 : 1);
      for (let i = 0; i < 500; i++) g.heal(0.5);
      const capped = st.heal - h0 <= (g.hitHealCap() + 0.5) * k + 0.01;
      return { 止まった: still, 動き出した: look() !== a, コピーの行: t.length, 数字が同じ: t[1].endsWith('\t' + JSON.parse(a)[0].match(/[\d,]+/)[0]), 全ウェポン: t.length === 3 + WEAPON_IDS.length + 5, コインとアイテムが別: split, 回復は上限まで: capped };
    });
    say(h.止まった && h.動き出した && h.数字が同じ && h.全ウェポン && h.コインとアイテムが別 && h.回復は上限まで, 'トレーニングの一時停止とコピー', h);
    await p.context().close();
  };

  const biz = async () => {
    const B = await import('../../js/biz.js');
    const { VIP } = await import('../../js/biz-data.js');
    const H = 3600e3, t0 = 1.8e12, st = B.newBiz2(t0);
    st.rank = 5; st.cash = 1e12; st.total = 1e15;
    B.openMine(st, B.MINE_IDS[0], B.partners(st, B.MINE_IDS[0])[0].fac, t0);
    B.buyShop(st, B.SHOP_IDS[0]);
    // 時計が 1 年進んだ状態でランを終え、正しい時刻に戻る
    B.runBoost(st, t0 + 365 * 24 * H);
    const now = t0 + H;
    B.catchUp(st, now);
    const until = st.vip ? st.vip.until : st.vipNext;
    const r = { 後押しの残り分: Math.round((st.boost - now) / 60e3), 来客まで: Math.round((until - now) / H) };
    say(r.後押しの残り分 <= B.B2.runMin && r.来客まで <= Math.max(VIP.keep, VIP.every[1]), '時計を戻したあとの経営', r);
    for (const stars of [1, 700]) {
      const c = B.newBiz2(t0);
      c.rank = 7; c.total = c.run = 1e30; c.stars = stars;
      B.ipo(c, t0);
      c.auto = { lv: false, shop: false, mine: false };
      const a = B.legendAvail(c, 30000);
      B.openMine(c, B.MINE_IDS[0], B.partners(c, B.MINE_IDS[0])[0].fac, t0);
      B.catchUp(c, t0 + 60e3);
      const day = B.divCap(c, 30000);
      B.catchUp(c, t0 + 24 * H);
      const z = B.legendAvail(c, 30000);
      say(a === 0 && z > 0 && z <= day * 24, `再上場の直後に伝説の宝石へ払える額 ★${stars}`, { 直後: a, '1 日後': z, 配当の上限: day });
    }
  };

  // 画面の解放：セーブ（と前世）を置いて開き直し、開いているものを見る
  const gates = async () => {
    const p = await page('');
    const base = await p.evaluate(async () => (await import('/js/save.js')).defaults());
    const ids = await p.evaluate(async () => Object.fromEntries((await import('/js/stages.js')).STAGES.map((s) => [s.no, s.id])));
    const done = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [ids[i + 1], { cleared: true, best: 430 }]));
    // old：save.opened が無いころの形
    const old = (o) => { const { opened, ...d } = base; return { ...d, ...o }; };
    const biz = await p.evaluate(async () => (await import('/js/biz.js')).newBiz2(Date.now()));
    const open = () => p.evaluate(async () => { const S = await import('/js/stages.js'); return Object.keys(S.GATES).filter((id) => S.gateOpen(window.__save, id)).join(' '); });
    const see = async (sv, past) => {
      await p.evaluate(([k, v, pk, pv]) => { window.__save = null; localStorage.setItem(k, v); if (pv) localStorage.setItem(pk, pv); else localStorage.removeItem(pk); }, [KEY, JSON.stringify(sv), PAST, past ? JSON.stringify(past) : '']);
      await p.reload();
      await p.waitForFunction(() => window.__save);
      return open();
    };
    const all = await p.evaluate(async () => Object.keys((await import('/js/stages.js')).GATES).filter((id) => id !== 'beasts2').join(' '));
    const vet = old({ stats: { ...base.stats, runs: 300 }, stages: done(22), upperShop: true, biz, coins: 5e6, slot: { pool: 765432100, spins: 90, jp: 2, free: 5, freeBet: 10000 } });
    const slot = () => p.evaluate(async () => { const s = (await import('/js/slot.js')).slotState(); return [s.pool, s.spins, s.jp, s.free].join(' '); });
    const is = (name, got, want) => say(got === want, `画面の解放：${name}`, got === want ? got || 'なし' : { 今: got, 正: want });
    is('新しく始めた', await see(base), '');
    is('古いセーブ（全クリア）', await see(vet), all);
    is('古いセーブ（1 だけクリア。全部開いていたころの人）', await see(old({ stats: { ...base.stats, runs: 9 }, stages: done(1), gates: false })), 'mining exchange train boss auction biz beasts hurry hyper endless');
    is('古いセーブ（順に開くようになってから 3 まで）', await see(old({ stats: { ...base.stats, runs: 9 }, stages: done(3), gates: true })), 'mining exchange train boss auction beasts hurry hyper endless');
    is('転生したばかり（全部開いていたころ）', await see(old({ gates: false, biz, life: { id: 'n', n: 1 } }), { ...vet, biz: null, gates: false, folded: ['a'], next: 'n' }), 'biz');
    await see(vet);
    await p.evaluate(async () => { const R = await import('/js/rebirth.js'); if (!R.rebirth()) throw new Error('転生できない'); });
    is('転生した直後', await open(), 'biz');
    const s0 = await slot();
    say(s0 === '765432100 0 0 0', '転生した直後のスロット（積立・回数・JP・FEVER）', s0);
    await p.evaluate(() => { window.__save.slot.pool = 120000000; });
    // 転生のあと STAGE 2 までクリア → 開き直しても同じ → 前世と合流
    const born = await p.evaluate(() => JSON.parse(JSON.stringify(window.__save)));
    const pastRaw = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), PAST);
    is('転生のあと 2 までクリア', await see({ ...born, stages: done(2) }, pastRaw), 'mining exchange train boss biz');
    await p.evaluate(async () => { const R = await import('/js/rebirth.js'); if (!R.mergePast()) throw new Error('合流できない'); });
    is('前世と合流', await open(), all);
    const s1 = await slot();
    say(s1 === '120000000 90 2 5', '合流したあとのスロット（積立は今の額）', s1);
    // 百獣：ステージのクリアではなく、どれか 1 体を召喚できるだけの宝石で開く。召喚して使ったあとも開いたまま
    const now6 = { ...base, migrated: { ...base.migrated, opened: true }, stages: done(6), jewels: { ruby: { n: 9, best: 1, ct: 1, have: 9 } } };
    const beasts = async (o) => String((await see({ ...now6, ...o })).split(' ').includes('beasts'));
    is('百獣（6 までクリア・ルビー 9 個）', await beasts({}), 'false');
    is('百獣（ルビー 10 個）', await beasts({ stages: {}, jewels: { ruby: { n: 10, best: 1, ct: 1, have: 10 } } }), 'true');
    is('百獣（動物のいない宝石が 10 個）', await beasts({ stages: {}, jewels: { coal: { n: 10, best: 1, ct: 1, have: 10 } } }), 'false');
    is('百獣（召喚して宝石を使った）', await beasts({ stages: {}, beasts: { ruby: 1 }, jewels: { ruby: { n: 10, best: 1, ct: 1, have: 0 } } }), 'true');
    // あとから足した百獣：全ステージのクリアで現れる。それまでは宝石があっても数にも入らない。召喚してあった人は開いたまま
    const last = await p.evaluate(async () => (await import('/js/stages.js')).STAGES.length);
    const late = async (o) => { const g = (await see({ ...now6, ...o })).split(' ').includes('beasts2'); return p.evaluate(async (g) => `${g} ${(await import('/js/stages.js')).beastIds(window.__save).length}`, g); };
    is('あとの百獣（最後のステージの手前まで・サンゴ 10 個）', await late({ stages: done(last - 1), jewels: { coral: { n: 10, best: 1, ct: 1, have: 10 } } }), 'false 7');
    is('あとの百獣（全ステージ）', await late({ stages: done(last), jewels: { coral: { n: 10, best: 1, ct: 1, have: 10 } } }), 'true 11');
    is('あとの百獣（クリア前に召喚してあった）', await late({ stages: done(6), beasts: { coral: 2 } }), 'true 11');
    // スロットの不正モード：料金は 1 度だけ、賭け金は固定、JP で終わる。フィーバーの残りがある間は始められない
    is('スロットの不正モード', await p.evaluate(async () => {
      const U = await import('/js/slot.js'), C = await import('/js/slot-core.js'), s = window.__save, q = (x) => document.querySelector(x), wait = (t) => new Promise((r) => setTimeout(r, t)), out = [];
      s.coins = 1e9;
      s.slot = { pool: 2e8, bet: 1, free: 2, freeBet: 1e6 };
      U.showSlot(() => {});
      out.push(q('#slrig').disabled);
      s.slot.free = 0;
      U.showSlot(() => {});
      q('#slrig').click();
      await wait(500);
      const b = q('[data-sact]');
      b.click(); b.click();
      out.push(1e9 - s.coins === C.rigFee(2e8, 1e5), s.slot.rig, [...document.querySelectorAll('.sl-bet')].every((x) => x.disabled));
      const r = Math.random;
      Math.random = () => 0.9999;
      q('#slgo').click();
      Math.random = r;
      out.push(s.slot.jp, s.slot.rig, s.coins < 1e9);
      return out.join(' ');
    }), 'true true 100000 true 1 0 true');
    // まとめて掘る・まとめて磨く：回数・確定の秘石・原石と宝石の数が合うか
    is('まとめて掘る・磨く', await p.evaluate(async () => {
      const D = await import('/js/data.js'), A = await import('/js/atelier.js'), s = window.__save, bad = [];
      for (const b of D.GACHA_BULK) {
        const g = D.gachaBulk(b), n = g.reduce((a, x) => a + x.count, 0), ur = (g.find((x) => x.rank === 'UR') || {}).count;
        if (n !== b.n || !(ur >= b.ur)) bad.push(`×${b.n} 回数 ${n} 秘石 ${ur}`);
      }
      for (const n of [1, 2, 7, 5000, 1140000, 114000000]) {
        s.jewels = {};
        s.rough.shard = n + 3;
        const was = s.stats.polished || 0, r = A.polishMany('shard', n), J = Object.values(s.jewels), sum = (k) => J.reduce((a, x) => a + x[k], 0);
        const got = [r.reduce((a, x) => a + x.count, 0), sum('n'), sum('have'), s.stats.polished - was, s.rough.shard - 3];
        if (got.join() !== [n, n, n, n, 0].join() || J.some((x) => !(x.best >= 0 && x.best <= 1 && x.ct >= A.ROUGH.shard.ct[0] && x.ct <= A.ROUGH.shard.ct[1]))) bad.push(`${n} 個 ${got}`);
      }
      return bad.join(' ／ ');
    }), '');
    // 百獣の値段：50 レベルごとに 2 倍。1 つずつでもまとめてでも、減る宝石の数は同じ。使った数は転生の合流で戻る
    await see({ ...now6, beasts: {}, jewels: { ruby: { n: 1, best: 1, ct: 1, have: 545 } } });
    is('百獣の値段（宝石 545 個）', await p.evaluate(async () => {
      const B = await import('/js/beasts.js'), R = await import('/js/rebirth.js'), s = window.__save, up = [];
      while (B.raiseBeast('ruby')) up.push(s.beasts.ruby);
      const back = R.mergeLives({ migrated: { beastCost: true }, beasts: { ruby: 3 }, jewels: {} }, s);
      return `Lv${s.beasts.ruby} 残り ${s.jewels.ruby.have} 押した回数 ${up.length} 合流 Lv${back.beasts.ruby} ${back.jewels.ruby.have}`;
    }), 'Lv52 残り 5 押した回数 32 合流 Lv3 545');
    // どのレベルも 10 個だったころの百獣は、使った宝石の数から 1 回だけ数え直す
    const { beastCost, ...oldMig } = now6.migrated;
    const recount = () => p.evaluate(() => { const s = window.__save; return ['ruby', 'garnet', 'coral'].map((id) => `Lv${s.beasts[id]}+${s.jewels[id].have}`).join(' '); });
    await see({ ...now6, migrated: oldMig, beasts: { ruby: 395, garnet: 50, coral: 1 }, jewels: Object.fromEntries(['ruby', 'garnet', 'coral'].map((id) => [id, { n: 1, best: 1, ct: 1, have: 7 }])) });
    is('百獣の数え直し', await recount(), 'Lv155+57 Lv50+7 Lv1+7');
    await p.reload(); await p.waitForFunction(() => window.__save);
    is('百獣の数え直し（開き直しても同じ）', await recount(), 'Lv155+57 Lv50+7 Lv1+7');
    // ジュエルの解放：宝石を持っていれば使える。覚醒に使ったジェムダストは 1 度だけ戻る。NEW は新しく使えるようになったものだけ
    const news = () => p.evaluate(async () => {
      (await import('/js/ui.js')).showCharSelect();
      const D = await import('/js/data.js');
      return [...document.querySelectorAll('.char-cell')].map((c, i) => (c.querySelector('.mn-badge') ? D.CHAR_IDS[i] : '')).filter(Boolean).join(' ');
    });
    const { chars, ...seen0 } = base.seen;
    const was = { ...base, seen: seen0, stats: { ...base.stats, runs: 9 }, dust: 7, awaken: { ruby: 3, amber: 5 }, unlocked: { ...base.unlocked, amber: true }, achievements: { awaken3: true }, jewels: { opal: { n: 1, best: 0, ct: 1, have: 0 }, coal: { n: 3, best: 0, ct: 1, have: 3 } } };
    const state = () => p.evaluate(async () => { const s = window.__save; return [s.dust, 'awaken' in s, Object.keys(s.unlocked).filter((k) => s.unlocked[k]).join('+'), (await import('/js/artifacts.js')).unlockedArtifacts().join('+')].join(' '); });
    await see(was);
    is('覚醒の返還と、持っている宝石のジュエル', await state(), '247 false ruby+sapphire+garnet+amber+opal crown');
    is('NEW（印ができる前から使えたものには付かない）', await news(), 'opal');
    await p.locator('.char-cell .mn-badge').click();
    is('NEW（押したあと）', await news(), '');
    await p.reload();
    await p.waitForFunction(() => window.__save);
    is('開き直したあとの返還', await state(), '247 false ruby+sapphire+garnet+amber+opal crown');
    is('NEW（開き直したあと）', await news(), '');
    const got = await p.evaluate(async () => {
      const A = await import('/js/atelier.js'), s = window.__save;
      s.rough.shard = 5;
      return [A.applyPolish('shard', 'emerald', 1, 1).opened, A.applyPolish('shard', 'emerald', 1, 1).opened, A.applyPolish('shard', 'coal', 1, 1).opened, !!s.unlocked.emerald, !!s.unlocked.coal].join(' ');
    });
    is('研磨で開くジュエル', got, 'true false false true false');
    is('NEW（研磨で開いたもの）', await news(), 'emerald');
    // 前世（印ができる前）と合わせたとき、前世で使えたものに NEW を付けない
    await see({ ...base, migrated: { opened: true, charSeen: true }, unlocked: { ...base.unlocked, kyanite: true }, life: { id: 'n', n: 1 } }, { ...was, folded: ['a'], next: 'n' });
    await p.evaluate(async () => { const R = await import('/js/rebirth.js'); if (!R.mergePast()) throw new Error('合流できない'); });
    await p.reload();
    await p.waitForFunction(() => window.__save);
    is('合流したあとの返還とジュエル', await state(), '247 false ruby+sapphire+garnet+amber+kyanite+opal crown');
    is('NEW（合流したあと）', await news(), 'opal kyanite');
    // 秘宝の NEW：印ができる前から開いていたものと、前世で開いていたものには付けない。押すと消える
    const arts = () => p.evaluate(async () => { const A = await import('/js/artifacts.js'); return A.ARTIFACTS.filter((a) => A.artNew(a.id)).map((a) => a.id).join(' '); });
    const { arts: _a, ...seen1 } = base.seen;
    const before = { ...base, seen: seen1, migrated: { ...base.migrated }, achievements: { clear2: true } };
    await see(before);
    is('秘宝の NEW（印ができる前から開いていた）', await arts(), '');
    await p.evaluate(async () => { window.__save.achievements.clear3 = true; window.__save.achievements.heal300 = true; (await import('/js/artifacts.js')).artSeen('grail'); });
    is('秘宝の NEW（新しく開いたもの。1 つ押した）', await arts(), 'hope');
    await see({ ...base, migrated: { ...base.migrated, artSeen: true, opened: true }, achievements: { clear4: true }, life: { id: 'n', n: 1 } }, { ...before, folded: ['a'], next: 'n' });
    await p.evaluate(async () => { const R = await import('/js/rebirth.js'); if (!R.mergePast()) throw new Error('合流できない'); });
    is('秘宝の NEW（合流したあと）', await arts(), 'loupe');
    // 上位工房の値下げ：前の値段で払っていたら差額を 1 度だけ返す。前世の側で払っていたら合流のときに返す
    const purse = () => p.evaluate(() => { const s = window.__save; return [s.coins, s.shopPaid.upper, s.philosPaid || 0].join(' '); });
    const again = async () => { await p.reload(); await p.waitForFunction(() => window.__save); return purse(); };
    const { philosPaid, ...plain } = base;
    const dear = { ...plain, coins: 10, upgrades2: { chestAuto: 1, charmLb: 1 }, shopPaid: { front: 0, upper: 5060000 }, unlocked: { ...base.unlocked, philos: true } };
    const cheap = { ...plain, coins: 10, upgrades2: { chestAuto: 1 }, shopPaid: { front: 0, upper: 300000 }, unlocked: { ...base.unlocked, philos: true }, philosPaid: 1000000 };
    await see(dear);
    is('値下げの返金（前の値段で買った）', await purse(), '13700010 360000 1000000');
    is('値下げの返金（開き直したあと）', await again(), '13700010 360000 1000000');
    await see(cheap);
    is('値下げの返金（今の値段で買った）', await purse(), '10 300000 1000000');
    await see({ ...plain, coins: 5 });
    is('値下げの返金（買っていない）', await purse(), '5 0 0');
    const join = async (now, past) => {
      await see({ ...now, life: { id: 'n', n: 1 } }, { ...past, folded: ['a'], next: 'n' });
      await p.evaluate(async () => { const R = await import('/js/rebirth.js'); if (!R.mergePast()) throw new Error('合流できない'); });
      return again();
    };
    is('値下げの返金（前世で買った）', await join({ ...plain, coins: 5 }, dear), '13700015 360000 1000000');
    is('値下げの返金（どちらでも買った。今の分は全部戻る）', await join(cheap, dear), '15000020 360000 1000000');
    is('値下げの返金（今の人生だけで買った）', await join(cheap, { ...plain, coins: 5 }), '300015 0 1000000');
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
    const file = await p.evaluate(() => JSON.stringify(window.__save));
    const input = await p.$('input[type=file]');
    await input.setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(file) });
    await top('バックアップの読み込み', 'バックアップを読み込みました');
    // シートや、シートの上に重ねる画面が開いていても手前か
    await p.evaluate(async () => { const U = await import('/js/ui.js'); U.openSheet('<div style="height:420px">.</div>'); const s = document.createElement('div'); s.className = 'screen dim art-screen'; s.style.background = '#123'; document.querySelector('#screens').appendChild(s); U.notice('TEST', 'シートの上'); });
    await top('シートの上', 'シートの上');
    await p.context().close();
  };

  // 胴の長いボス：頭と胴を横 1 列に並べて止め、ウェポンごとの「もう当てた敵」が体ごとに数えられているか見る
  const longBody = async (stage, boss) => {
    const p = await page(`?auto=ruby&god&norender&stage=${stage}&build=labradorite,moonstone,kyanite,amethyst:evo`, freeze);
    const r = await p.evaluate(async (id) => {
      const { LOGIC } = await import('/js/weapons.js');
      const g = window.__game, pl = g.player;
      g.director = () => {};
      g.enemies.length = 0;
      const b = g.boss = g.spawnEnemy(id, 0, 0, {});
      const tick = () => { g.modalQueue.length = 0; g.state = 'play'; g.update(1 / 60); };
      const ws = g.weapons;
      g.weapons = [];
      for (let i = 0; i < 60; i++) tick();
      const seg = g.enemies.filter((e) => e.segment && e.parent === b);
      const lay = () => { pl.x = pl.y = 0; b.x = -700; b.y = 60; seg.forEach((s, i) => { s.x = -120 + i * 24; s.y = 60; }); };
      const log = [], dmg = g.damage;
      g.damage = function (t, v, o = {}) { const d = dmg.call(this, t, v, o); if (d > 0) log.push({ body: t === b || t.parent === b, o, at: g.clock }); return d; };
      const regrid = () => { g.grid.clear(); for (const e of g.enemies) if (e.alive) g.grid.insert(e); };
      const out = {};
      b.hp = b.maxHp = 1e12;
      b.invulnT = 0;
      lay();
      // ルビーなどの爆発：直撃した節の体には、爆発が重ねて入らない
      regrid();
      g.aoe(seg[4].x, seg[4].y, 70, 100, 'ruby', { exclude: seg[4] });
      out.爆発の重なり = log.length;
      // ラブラドライトの連鎖：同じ体には 1 度だけ。胴の横に並べた雑魚へ広がる
      const w = ws.find((x) => x.id === 'labradorite');
      for (let i = 0; i < 6; i++) { const m = g.spawnEnemy('golem', seg[4].x + 120 + i * 110, 160, {}); m.hp = m.maxHp = 1e9; }
      regrid();
      log.length = 0;
      LOGIC.labradorite.strike(g, w.s, seg[4], true);
      const chain = log.filter((x) => x.o.kb === undefined && x.o.wid === 'labradorite');
      out.連鎖 = { 同じ体: chain.filter((x) => x.body).length, 雑魚: chain.filter((x) => !x.body).length };
      // 数字は当たった節に、ブレイクの近さも当たった節で見る（頭は画面の外）
      g.fx.texts.length = 0;
      b.dmgShowT = -9;
      b.breakG = b.breakLock = 0;
      g.damage(seg[4], 50, { wid: 'ruby', kb: 0 });
      const tx = g.fx.texts[g.fx.texts.length - 1];
      out.数字のずれ = tx ? Math.round(Math.abs(tx.x - seg[4].x)) : -1;
      out.近さ = b.breakNear;
      // 満月：どの節に触れても 0.4 秒に 1 回
      for (const e of g.enemies) if (!e.boss && !e.segment) e.alive = false;
      g.weapons = [ws.find((x) => x.id === 'moonstone')];
      g.weapons[0].t = 1e9;
      log.length = 0;
      for (let i = 0; i < 600; i++) { lay(); g.projs.length = 0; b.invulnT = 0; g.weapons[0].s.dmg = 10; regrid(); LOGIC.moonstone.update(g, g.weapons[0], g.weapons[0].s, 1 / 60); g.clock += 1 / 60; }
      const at = log.filter((x) => x.body).map((x) => x.at);
      out.満月 = { 回数: at.length, 最短の間隔: +Math.min(...at.slice(1).map((v, i) => v - at[i])).toFixed(2) };
      return out;
    }, boss);
    say(r.爆発の重なり === 0 && r.連鎖.同じ体 === 0 && r.連鎖.雑魚 >= 4 && r.数字のずれ >= 0 && r.数字のずれ < 40 && r.近さ >= 1.5 && r.満月.回数 > 3 && r.満月.最短の間隔 >= 0.36, `胴の長いボス ${boss}`, r);
    await p.context().close();
  };

  // 音源を本当に止める：足し算できない値（BigInt）の効果音を混ぜると、AudioWorklet の process が例外で終わり、そのままでは二度と呼ばれない

  // 敵の壁（WALL）。装備を外して、縦長と横長の画面で確かめる
  const wall = async (w, h) => {
    const p = await page('?auto=ruby&god&stage=wastes', freeze);
    const r = await p.evaluate(([w, h]) => {
      const g = window.__game, P = g.player, out = {}, tall = h > w, side = tall ? 'x' : 'y', long = tall ? 'y' : 'x';
      g.viewW = w; g.viewH = h; g.viewR = Math.hypot(w, h) / 2;
      g.director = () => {};
      const step = (n, dx, dy, each) => { for (let i = 0; i < n; i++) { g.weapons = []; g.modalQueue.length = 0; g.state = 'play'; g.input.x = dx; g.input.y = dy; g.update(1 / 60); if (each) each(); } };
      const go = () => { g.enemies.length = 0; g.walls.length = 0; P.x = P.y = 0; P.moving = false; g.runEvent({ type: 'wall', enemy: 'golem' }); return g.walls[0]; };
      // 横へ全力で動きながら、画面に入っている 1 列目のすき間を見る。2 体倒した穴は動かない
      let W = go(), gap = 0;
      const short = Math.min(w, h), hole = W.list.filter((e) => e.wallOff === 0).sort((a, b) => Math.abs(a[side]) - Math.abs(b[side]))[0], hx = hole[side];
      const len = W.L, all = [...W.list], at0 = all.map((e) => e[side]);
      step(300, tall ? 1 : 0, tall ? 0 : 1, () => {
        const xs = all.filter((e) => e.alive && e.wallOff === 0 && Math.abs(e[side] - P[side]) < short / 2 + 24).map((e) => e[side]).sort((a, b) => a - b);
        for (let i = 1; i < xs.length; i++) gap = Math.max(gap, xs[i] - xs[i - 1]);
        gap = Math.max(gap, xs[0] - (P[side] - short / 2), P[side] + short / 2 - xs[xs.length - 1]);
      });
      out.すき間 = Math.round(gap);
      out.場所のずれ = +Math.max(...all.map((e, i) => { const d = Math.abs(e[side] - at0[i]) % len; return Math.min(d, len - d); })).toFixed(2);
      out.横の動き = Math.round(P[side]);
      // 時間停止で止まる
      const s0 = W.s; g.timeStopT = 1; step(50, 0, 0); out.時間停止の動き = +(W.s - s0).toFixed(1);
      // 止まっていれば横切って消える
      W = go(); let n = 0; while (g.walls.length && n < 3000) { step(1, 0, 0); n++; }
      out.消えるまで = +(n / 60).toFixed(1); out.残り = g.enemies.filter((e) => e.alive && !e.prop).length;
      // 逃げ続けると崩れて、ふつうの敵に戻る
      W = go(); const d = W.dir, dmg = W.list[0].dmg, list = [...W.list]; n = 0;
      while (g.walls.length && n < 3000) { step(1, tall ? 0 : d, tall ? d : 0); n++; }
      out.逃げ続けて = +(n / 60).toFixed(1); out.崩れた = list.filter((e) => e.alive && !e.wall && Math.abs(e.dmg / dmg - 2) < 0.01).length + '/' + list.length;
      return out;
    }, [w, h]);
    const [a, b2] = r.崩れた.split('/');
    say(r.すき間 <= 48 && r.場所のずれ < 1 && r.横の動き > 500 && Math.abs(r.時間停止の動き) < 0.1 && r.消えるまで < 20 && r.残り === 0 && r.逃げ続けて > 15 && r.逃げ続けて < 30 && a === b2, `敵の壁（${w}x${h}）`, r);
    await p.context().close();
  };

  const finalKill = async (endless) => {
    const p = await page('?auto=ruby&god&stage=wastes' + (endless ? '&endless' : ''), freeze);
    const r = await p.evaluate(() => {
      const g = window.__game, P = g.player, live = () => g.enemies.filter((e) => e.alive && !e.prop).length;
      let modals = 0;
      const step = (n) => { let m = 0; for (let i = 0; i < n; i++) { modals += g.modalQueue.length + (g.state === 'modal' ? 1 : 0); g.modalQueue.length = 0; g.state = 'play'; g.update(1 / 60); m = Math.max(m, live()); } return m; };
      g.time = g.clock = g.stageTime; g.eventIdx = g.stage.events.length;
      g.runEvent({ type: 'boss', enemy: 'boss2' });
      g.runEvent({ type: 'boss', enemy: g.stage.finalBoss });
      const b = g.enemies.find((e) => e.type === g.stage.finalBoss);
      g.runEvent({ type: 'wall', enemy: 'golem' });
      for (let i = 0; i < 40; i++) g.spawnEnemy('slime', i * 9, 90);
      g.ebullets.push({ x: 50, y: 50, vx: 0, vy: 0, r: 8, dmg: 1, life: 9 });
      g.warns.push({ x: 0, y: 0, r: 30, t: 0, T: 9, color: '#fff', fn() {}, owner: null });
      const bars = [], bar = g.hooks.bossBar; g.hooks.bossBar = (e) => { bars.push(e ? e.type : null); bar(e); };
      g.modalQueue.push({ type: 'level' });
      g.feverT = 0; g.feverGauge = g.feverNeed - 1;
      const before = live(), fv = g.fevers, lv = g.level, t0 = g.time;
      g.damage(b, 1e12, { fixed: true });
      const out = { 前: before, 直後: live(), 弾: g.ebullets.length, 予告: g.warns.length, 宝箱: g.pickups.filter((x) => x.kind === 'bigchest').length, ボスの表示: bars.at(-1) };
      // 落ちた経験値を全部拾う。エリートの宝箱も 1 つ置く
      g.dropPickup('chest', P.x, P.y);
      for (const k of g.pickups) { k.x = P.x; k.y = P.y; k.vx = k.vy = 0; }
      out.しばらく後 = step(150);
      out.画面 = modals; out.フィーバー = g.fevers - fv; out.上がったレベル = g.level - lv; out.時計の進み = +(g.time - t0).toFixed(1);
      out.リザルトだけのコイン = g.results().coins - g.coins;
      return out;
    });
    const ok = endless ? r.直後 > 40 && r.宝箱 === 1 && r.画面 > 0 && r.フィーバー === 1 && r.時計の進み > 2 && r.ボスの表示 === 'boss2' && r.リザルトだけのコイン === 0 : r.直後 === 0 && r.しばらく後 === 0 && r.画面 === 0 && r.フィーバー === 0 && r.上がったレベル > 0 && r.時計の進み === 0 && r.予告 === 0 && r.宝箱 === 0 && r.ボスの表示 === null && r.リザルトだけのコイン >= 450;
    say(ok && r.前 > 60 && r.弾 === 0, '最終ボスの撃破' + (endless ? '（ENDLESS）' : ''), r);
    await p.context().close();
  };

  // 音源を本当に止める：足し算できない値（BigInt）の効果音を混ぜると、AudioWorklet の process が例外で終わり、そのままでは二度と呼ばれない
  // 凍結と時間停止は、ボスとその胴には効かない（胴は凍結の残り時間が減らないので、1 度凍ると戻らなかった）。雑魚には効く
  const immune = async (stage, boss) => {
    const p = await page(`?auto=aquamarine&god&stage=${stage}&build=aquamarine,sapphire:evo`, freeze);
    const r = await p.evaluate((boss) => {
      const g = window.__game;
      g.director = () => {};
      g.enemies.length = 0;
      g.runEvent({ type: 'boss', enemy: boss || g.stage.finalBoss, mul: 1 });
      const o = g.boss, mob = [];
      let ice = 0, froze = 0, bullets = 0;
      const step = (n) => { for (let i = 0; i < n; i++) {
        g.modalQueue.length = 0; g.state = 'play'; o.hp = o.maxHp = 1e12; g.player.hp = g.player.maxHp; g.update(1 / 60);
        ice += g.enemies.filter((e) => (e.boss || e.segment) && (e.frozenT > 0 || e.chillT > 0)).length;
        if (mob.some((e) => e.frozenT > 0)) froze = 1;
      } };
      for (let i = 0; i < 6; i++) { const e = g.spawnEnemy('golem', g.player.x + 60 + i * 8, g.player.y); e.hp = e.maxHp = 1e12; mob.push(e); }
      step(900);
      // ここから時間停止。武器を外して、自分で動いた距離を見る。止まった雑魚もボスの頭が通れば押しのけられる（押し合い）ので、
      // 雑魚は離して置き、ボスの頭やほかの雑魚に触れているコマは数えない
      g.weapons = [];
      g.timeStopT = 5;
      g.projs.length = g.areas.length = g.ebullets.length = 0;
      mob.forEach((e, i) => { const a = (i / mob.length) * Math.PI * 2; e.x = g.player.x + Math.cos(a) * 130; e.y = g.player.y + Math.sin(a) * 130; e.vx = e.vy = e.frozenT = 0; });
      const at = (e) => [e.x, e.y], far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), walk = mob.map(() => 0);
      let prev = at(o), was = mob.map(at), run = 0;
      for (let i = 0; i < 270; i++) {
        step(1);
        const q = at(o), now = mob.map(at);
        mob.forEach((e, j) => { const boss = Math.min(far(was[j], prev), far(was[j], q)), next = Math.min(...was.map((m, k) => (k === j ? 1e9 : far(m, was[j])))); if (boss > (e.r + o.r) * 0.85 + 6 && next > e.r * 1.7 + 3) walk[j] += far(now[j], was[j]); });
        run += far(q, prev); prev = q; was = now;
        bullets = Math.max(bullets, g.ebullets.length + g.lasers.length + g.warns.length);
      }
      return { ice, froze, run: Math.round(run), atk: bullets, mob: Math.round(Math.max(...walk)) };
    }, boss);
    say(!r.ice && r.froze && r.run > 50 && r.mob < 5, `ボスに凍結と時間停止が効かない（${boss || stage}）`, r);
    await p.context().close();
  };

  const soundStop = async () => {
    const p = await page('');
    const r = await p.evaluate(async () => {
      const { audio } = await import('/js/audio.js'), D = await import('/js/diag.js');
      const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
      const loud = async () => { let m = 0; for (let i = 0; i < 30; i++) { await wait(0.05); const f = new Float32Array(audio.probeOut.fftSize); audio.probeOut.getFloatTimeDomainData(f); for (const v of f) m = Math.max(m, Math.abs(v)); } return +m.toFixed(3); };
      audio.unlock();
      audio.playBgm('cavern');
      for (let i = 0; i < 40 && !audio.chip; i++) await wait(0.1);
      await wait(1);
      const before = await loud();
      audio.chip.port.postMessage({ sfxBuf: 'x', data: [1n, 1n] });
      audio.chip.port.postMessage({ sfxPlay: 'x' });
      await wait(2.5);
      return { 前: before, 後: await loud(), 記録: D.diagNotes().filter((x) => x.kind === 'audio').map((x) => x.why) };
    });
    say(r.前 > 0.005 && r.後 > 0.005 && r.記録.includes('chip'), '音源が止まったあとの BGM', r);
    await p.context().close();
  };

  // 起動のたびに返金されないか（払った額が大きいだけのセーブ）
  const refund = async () => {
    const p = await page('');
    const put = (over) => p.evaluate(async (over) => {
      const { UPPER_SHOP, ACHIEVEMENTS } = await import('/js/data.js'), s = window.__save;
      s.coins = 1000;
      // 全部上げたときの実績の報酬が、測っている間に入らないように
      for (const a of ACHIEVEMENTS) s.achievements[a.id] = true;
      for (const it of UPPER_SHOP) s.upgrades2[it.id] = over && it.id === 'mine100' ? 1 : it.max;
      s.shopPaid = { front: 0, upper: UPPER_SHOP.reduce((a, it) => a + it.cost.slice(0, s.upgrades2[it.id]).reduce((x, y) => x + y, 0), 0) + over };
      (await import('/js/save.js')).persist();
    }, over);
    const boot = async () => { await p.reload(); await p.waitForFunction(() => window.__save); return p.evaluate(() => window.__save.coins); };
    await put(0);
    const now = [await boot(), await boot(), await boot()];
    await put(4700000);
    const old = [await boot(), await boot()];
    say(now.every((v) => v === 1000), '起動のたびに返金されない（上位工房を全部上げたセーブ）', now);
    say(old.every((v) => v === 4701000), '値下げの前に買ったセーブには 1 度だけ返る', old);
    await p.context().close();
  };

  // how：end 最後まで見る・skip 途中で飛ばす・save 途中で保存して再開する
  const dragon = async (stage, how) => {
    const p = await page(`?auto=ruby&god&norender&stage=${stage}`, freeze);
    const r = await p.evaluate(async (how) => {
      let g = window.__game, h = g.hazards, s = h.s;
      const P = g.player, step = (n) => { for (let i = 0; i < n; i++) g.update(1 / 60); };
      s.tut = 99; s.trioTip = s.pairTip = s.curseTip = s.stealTip = s.sakeTip = s.rataTip = s.starTip = false;
      const box = (x, y) => s.boxes.push({ x: P.x + x, y: P.y + y, x0: P.x + x, y0: P.y + y, x1: P.x + x, y1: P.y + y, t: 2, land: true, set: 0 });
      box(120, -60); box(-120, 40); box(0, 0);
      step(20);
      const before = [s.boxes.length, s.cases.length, !!s.fly];
      s.reel = null; s.reels.length = 0; s.skip = 0; g.modalQueue.length = g.pendingLevels = 0;
      g.time = g.stageTime;
      g.startDuel();
      if (how === 'save') {
        step(60);
        const res = JSON.parse(JSON.stringify({ ...g.results(), resume: g.snapshot() }));
        (await import('/js/ui.js')).getApp().startGame(res.charId, { stageId: res.stageId, heat: 0, resume: res.resume });
        g = window.__game; h = g.hazards; s = h.s;
      } else if (how === 'skip') { step(50); g.duel.cine.tap = true; step(1); } else for (let i = 0; i < 400 && g.duel.cine; i++) step(1);
      step(60);
      return { before, fight: !!g.duel && !g.duel.cine, 箱: s.boxes.length, ケース: s.cases.length, 影: !!s.fly, 首: s.guards.length + s.pools.length };
    }, how);
    // 番人の竜・八岐の大蛇・ニーズヘッグは、飛んでこないので影が横切らない
    say(r.before.join() === (['hesperis', 'izumo', 'hvergelmir'].includes(stage) ? '2,1,false' : '2,1,true') && r.fight && !r.箱 && !r.ケース && !r.影 && !r.首, `竜の場面のあとに残らない（${stage}・${how}）`, r);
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

  const jobs = [
    ...['end', 'skip', 'save'].map((how) => () => dragon('puchai', how)), () => dragon('huisne', 'end'), ...['end', 'save'].map((how) => () => dragon('gnita', how)), ...['end', 'save'].map((how) => () => dragon('hesperis', how)), ...['end', 'save'].map((how) => () => dragon('hvergelmir', how)), ...['end', 'save'].map((how) => () => dragon('izumo', how)), ...['end', 'save'].map((how) => () => dragon('patmos', how)), sheetTwice,
    ...['sapphire', 'opal', 'moonstone'].map((id) => () => hurry(id)),
    () => overlap('wastes', 'ruby,sapphire,garnet,opal'), () => overlap('rlyeh', 'diamond,kyanite,aquamarine,amethyst:evo'), () => overlap('coagulatio', 'emerald,alexandrite,tourmaline,pectolite:evo'),
    refund, limitBreak, stick, doubleTap, saves, training, biz, gates, notices, () => longBody('magma', 'worm'), () => longBody('coagulatio', 'ouroboros'), () => immune('magma', 'worm'), () => immune('coagulatio', 'ouroboros'), () => immune('void'), () => wall(370, 801), () => wall(801, 500), () => finalKill(false), () => finalKill(true), soundStop,
    () => pace('60 回', 60, false, 0, /^1+$/), () => pace('60 回・丸めと揺れ', 60, true, 2, /^1+$/), () => pace('30 回・丸めと揺れ', 30, true, 2, /^2+$/), () => pace('120 回', 120, false, 0, /^0?(10)+1?$/),
    () => pace('低負荷・60 回・丸めと揺れ', 60, true, 2, /^0?(20)+2?$/, true), () => pace('低負荷・30 回・丸めと揺れ', 30, true, 2, /^2+$/, true),
  ];
  await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { const j = jobs.shift(); try { await j(); } catch (e) { say(false, '点検が止まった', e.message.slice(0, 300)); } } }));
  await b.close();
  console.log(bad ? `NG ${bad} 件` : '問題 0');
  process.exit(bad ? 1 : 0);
})();
