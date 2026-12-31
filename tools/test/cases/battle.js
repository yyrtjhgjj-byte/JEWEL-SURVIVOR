// 戦いの点検：当たりの間隔・重なり・リミットブレイク・胴の長いボス・敵の壁・最終ボスの撃破・トレーニング
const { still, seeded } = require('../../lib.js');
const FREEZE = [seeded, still];

module.exports = ({ page, say }) => {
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
      const p = await page(`?auto=ruby&god&norender&stage=wastes&build=${id}:evo${h}`, FREEZE);
      r.push(await p.evaluate(hits, id));
      await p.context().close();
    }
    say(r[0] > 5 && r[1] <= r[0] * 1.15 && r[1] >= r[0] * 0.85, `HURRY の当たりの回数 ${id}`, { ふだん: r[0], HURRY: r[1] });
  };

  const overlap = async (stage, build) => {
    const p = await page(`?auto=ruby&god&norender&stage=${stage}&build=${build}&t=100`, FREEZE);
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
    const p = await page('?auto=ruby&god&norender&stage=wastes&build=ruby:evo', FREEZE);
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
        let best = 0;
        for (let i = 0; i < 400 && !best; i++) { g.modalQueue.length = 0; g.state = 'play'; const last = w.t; g.update(1 / 60); if (w.t > last + 0.01) best = w.t; }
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

  // 胴の長いボス：頭と胴を横 1 列に並べて止め、ウェポンごとの「もう当てた敵」が体ごとに数えられているか見る
  const longBody = async (stage, boss) => {
    const p = await page(`?auto=ruby&god&norender&stage=${stage}&build=labradorite,moonstone,kyanite,amethyst:evo`, FREEZE);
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

  // 凍結と時間停止は、ボスとその胴には効かない（胴は凍結の残り時間が減らないので、1 度凍ると戻らなかった）。雑魚には効く
  const immune = async (stage, boss) => {
    const p = await page(`?auto=aquamarine&god&stage=${stage}&build=aquamarine,sapphire:evo`, FREEZE);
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

  // 体力を分け合う敵（白鷲・奏者）に、仕掛けの割合ダメージ（最大 HP の 2%）が当たっても、持ち主が一気に減らない（桁違いの仮の HP を持たせると、一瞬で倒れる）
  const shared = async (stage) => {
    const p = await page(`?auto=ruby&god&norender&stage=${stage}`, FREEZE);
    const r = await p.evaluate(() => {
      const g = window.__game, mates = () => g.enemies.filter((e) => e.alive && e.shareTo);
      g.director = () => {};
      g.weapons = []; g.enemies.length = 0;
      g.runEvent({ type: 'boss', enemy: g.stage.finalBoss, mul: 1 });
      for (let i = 0; i < 300 && !mates().length; i++) {
        g.modalQueue.length = 0; g.state = 'play'; g.update(1 / 60);
        // 大蟇は、体力が 8 割を切ると白鷲が分かれる
        if (!(g.boss.invulnT > 0)) g.boss.hp = Math.min(g.boss.hp, g.boss.maxHp * 0.75);
      }
      return mates().map((e) => { const o = e.shareTo, was = o.hp; g.damage(e, e.maxHp * 0.02, { fixed: true }); return +((was - o.hp) / o.maxHp).toFixed(3); });
    });
    say(r.length && r.every((x) => x > 0 && x < 0.05), `体力を分け合う敵への割合ダメージ（${stage}）`, r);
    await p.context().close();
  };

  // INTENDED：育ったセーブでも自機の強さが変わらない・どれだけ強く当てても、ボスは技をひと通り見せてから倒れ、体力は止まって見えない・ブレイクしない・再開しても続く・記録は別
  const intended = async () => {
    const stats = [];
    for (const v of [0, 1]) {
      const p = await page('', FREEZE);
      const r = await p.evaluate(async (v) => {
        const s = window.__save, { getApp } = await import('/js/ui.js'), { STAGES } = await import('/js/stages.js');
        s.stages.uzan = { cleared: true };
        if (v) { (await import('/tools/test/rich.mjs')).rich(s); s.upgrades2.autoPick = 1; s.upgrades2Off = {}; s.beasts = { coral: 90, diamond: 90, obsidian: 90 }; }
        const go = (o = {}) => { getApp().startGame('ruby', { stageId: 'uzan', intended: true, heat: 9, chaos: true, artifact: 'grail', ...o }); const g = window.__game; g.noRender = true; g.god = true; return g; };
        let g = go();
        const K = ['might', 'mightOut', 'maxHp', 'cooldown', 'area', 'crit', 'critDmg', 'armor', 'guard', 'luck', 'dmgUp', 'growth', 'reroll', 'choice', 'startLv'];
        const out = { 強さ: JSON.stringify(K.map((k) => g.stats[k])), ほか: [g.heat, g.chaos, g.arts.length, g.revives].join() };
        if (!v) return out;
        out.コイン = g.stats.greed > g.run.coin * 2; out.便利 = !!g.stats.autoPick;
        // 本来なら 10 秒で倒せる火力で当て続ける。途中で 1 回、中断して再開する
        g.director = () => {}; g.modalQueue.length = 0; g.state = 'play';
        g.runEvent({ type: 'boss', enemy: g.stage.finalBoss, mul: 1 });
        let e = g.boss, t0 = null, broke = false, last = 1, still = 0, hold = 0, trip = false, i = 0;
        for (; i < 60 * 200 && e.alive; i++) {
          g.weapons = []; g.modalQueue.length = 0; g.state = 'play'; g.player.x = e.x + 60; g.player.y = e.y; g.update(1 / 60);
          if (e.hitOn && t0 === null) t0 = i;
          g.damage(e, e.maxHp / 600, { dot: true });
          broke ||= e.breakT > 0 || e.breakG > 0;
          const x = e.hp / e.maxHp; still = x < last ? 0 : still + 1 / 60; hold = Math.max(hold, still); last = x;
          if (!trip && x < 0.6) { trip = true; const res = JSON.parse(JSON.stringify({ ...g.results(), resume: g.snapshot() })); g = go({ resume: res.resume, intended: res.intended }); g.director = () => {}; e = g.boss; out.再開 = g.intended && Math.abs(e.hp / e.maxHp - x) < 0.01; still = 0; }
        }
        out.秒 = Math.round((i - t0) / 60); out.止まった秒 = +hold.toFixed(1); out.ブレイク = broke;
        for (let k = 0; k < 20 && !window.__save.intendedRec.uzan; k++) { await new Promise((f) => setTimeout(f, 300)); for (let q = 0; q < 30; q++) g.update(1 / 60); }
        const R = window.__save;
        out.記録 = [!!(R.intendedRec.uzan || {}).cleared, R.stages.uzan.heatOpen || 0, STAGES.length > 0].join();
        return out;
      }, v);
      stats.push(r);
      await p.context().close();
    }
    const [a, b] = stats;
    say(a.強さ === b.強さ && a.ほか === '0,false,0,1' && b.ほか === a.ほか && b.コイン && b.便利 && b.秒 >= 45 && b.秒 <= 80 && b.止まった秒 < 1.5 && !b.ブレイク && b.再開 && b.記録.startsWith('true,0'), 'INTENDED', b);
  };

  // INTENDED の「ボスから開始」：育った装備で始まる（中身は毎回ちがう。賢者の石は石 1 つだけ）・すぐ最終ボスが出る・雑魚と経験値が出ない・再開しても続く・倒した印だけが残る・実績は付かない
  const bossOnly = async (id, jewel) => {
    const p = await page('', FREEZE);
    const r = await p.evaluate(async ([id, jewel]) => {
      const s = window.__save, { getApp } = await import('/js/ui.js'), rest = (ms) => new Promise((f) => setTimeout(f, ms));
      s.stages[id] = { cleared: true };
      const kit = (g) => JSON.stringify([g.level, g.weapons.map((w) => [w.id, w.level, w.evolved, w.lb]), g.passives.map((x) => [x.id, x.level])]);
      const go = (o = {}) => { getApp().startGame(jewel, { stageId: id, intended: true, bossOnly: true, ...o }); const g = window.__game; g.noRender = true; g.god = true; return g; };
      const old = kit(go());
      let g = go(), a = kit(g), when = 0, mobs = 0, trip = false;
      const out = { 毎回ちがう: a !== old, 数: [g.weapons.length, new Set(g.weapons.map((w) => w.id)).size, new Set(g.passives.map((x) => x.id)).size].join(), 進化: g.weapons.every((w) => w.evolved && w.level === 8), 復活: g.revives - (g.hasPassive('malachite') ? 1 : 0), 画面待ち: g.modalQueue.length }, lv = g.level;
      for (let i = 1; i < 60 * 400 && !g.cleared; i++) {
        g.update(1 / 60);
        if (g.duel && g.duel.cine) g.duel.cine.tap = true;
        if (i % 600 === 0) await rest(1);
        const e = g.boss;
        if (!e) { mobs = Math.max(mobs, g.enemies.filter((x) => x.alive && !x.prop).length); continue; }
        when ||= i / 60;
        if (i % 4 === 0 && !(e.invulnT > 0)) g.damage(e, e.maxHp / 300, { dot: true });
        if (!trip && e.hp < e.maxHp * 0.7) { trip = true; const res = JSON.parse(JSON.stringify({ ...g.results(), resume: g.snapshot() })); g = go({ resume: res.resume, bossOnly: res.bossOnly }); out.再開 = g.bossOnly && kit(g) === a && !!g.boss && Math.abs(g.results().time - res.time) < 0.1; }
      }
      for (let k = 0; k < 40 && !s.intendedRec[id]; k++) { await rest(200); for (let q = 0; q < 30; q++) g.update(1 / 60); }
      return { ...out, 出るまで: +when.toFixed(1), 雑魚: mobs, レベル: g.level - lv, 秒: Math.round(g.results().time), 記録: JSON.stringify(s.intendedRec[id]), 実績: ['lv30', 'clear', 'evo4', 'full'].filter((k) => s.achievements[k]).length };
    }, [id, jewel]);
    say(r.毎回ちがう && r.数 === (jewel === 'philos' ? '1,1,6' : '4,4,6') && r.進化 && r.復活 === 1 && !r.画面待ち && r.再開 && r.出るまで > 0 && r.出るまで < 8 && !r.雑魚 && !r.レベル && r.秒 > 30 && r.秒 < 300 && r.記録 === '{"boss":true}' && !r.実績, `INTENDED のボスから開始（${id}・${jewel}）`, r);
    await p.context().close();
  };

  // 大きさの倍率（size.js）：自機もボスも、絵と当たりがいっしょに変わる。赤い竜のステージだけは変わらない
  const sizes = async () => {
    const p = await page('', FREEZE);
    const r = await p.evaluate(async () => {
      const { getApp } = await import('/js/ui.js'), s = window.__save, S = window.__size, keep = { ...S }, out = {};
      Object.assign(S, { me: 0.5, boss: 0.5, dragon: 0.5 });
      for (const id of ['carcosa', 'puchai', 'patmos']) {
        s.stages[id] = { cleared: true };
        getApp().startGame('ruby', { stageId: id });
        const g = window.__game; g.noRender = true; g.update(1 / 60);
        out[id] = [g.player.r, g.bodyScale, g.spawnEnemy(g.stage.finalBoss, 900, 0).r].join();
      }
      Object.assign(S, keep);
      return out;
    });
    say(r.carcosa === '6,0.5,33' && r.puchai === '6,0.5,24' && r.patmos === '12,1,48', '自機とボスの大きさの倍率', r);
    await p.context().close();
  };

  // INTENDED の 1 発は、どれだけ重い攻撃でも最大 HP の 3 割まで。ボスに触れても、チャームなしで 1 回では倒れない
  const oneHit = async () => {
    const p = await page('', FREEZE);
    const r = await p.evaluate(async () => {
      const { getApp } = await import('/js/ui.js'), s = window.__save;
      s.stages.sanki = s.stages.fermentatio = { cleared: true };
      getApp().startGame('ruby', { stageId: 'sanki', intended: true, bossOnly: true });
      let g = window.__game; g.noRender = true;
      const lose = (d) => { const P = g.player; P.iT = 0; P.hp = P.maxHp; g.hurtPlayer(d, { src: 'test' }); return Math.round(((P.maxHp - P.hp) / P.maxHp) * 100); };
      const out = { 上限: lose(1e6) };
      await (await import('/tools/measure/growth.mjs')).setGrowth(s, 1.4);
      getApp().startGame('ruby', { stageId: 'fermentatio' });
      g = window.__game; g.noRender = true; g.time = 419;
      const e = g.spawnEnemy('pavo', 900, 0);
      let worst = 0; const hurt = g.hurtPlayer; g.hurtPlayer = function (d, o) { worst = Math.max(worst, d); return hurt.call(this, d, o); };
      for (let i = 0; i < 40 && !worst; i++) { g.modalQueue.length = 0; g.state = 'play'; g.weapons = []; g.player.iT = 0; e.x = g.player.x + 20; e.y = g.player.y; e.windup = e.dash = 0; g.update(1 / 60); }
      out.接触 = lose(worst);
      // 百獣（エゾヒグマ）の 1 発の上限：賢者の石では、命を半分吸われる前の最大 HP で数えるので、割合が 2 倍になる
      s.beasts = { rhodochrosite: 1000 }; s.unlocked.philos = true;
      out.百獣 = ['ruby', 'philos'].map((id) => { getApp().startGame(id, { stageId: 'fermentatio' }); g = window.__game; g.noRender = true; return lose(1e9); });
      return out;
    });
    say(r.上限 === 30 && r.接触 > 5 && r.接触 < 100 && r.百獣[0] === 42 && Math.abs(r.百獣[1] - 84) <= 2, '1 発の上限（INTENDED・百獣・賢者の石）と、ボスに触れたときの痛さ', r);
    await p.context().close();
  };

  // 「STG 風モード」：装備なしで針と四角弾だけを撃つ・竜の真下にいなくても四角弾で倒せる・再開しても続く・記録は別・ほかのステージでは効かない
  const stgMode = async () => {
    const p = await page('', FREEZE);
    const r = await p.evaluate(async () => {
      const s = window.__save, { getApp } = await import('/js/ui.js'), rest = (ms) => new Promise((f) => setTimeout(f, ms));
      s.stages.patmos = s.stages.wastes = { cleared: true };
      const go = (o = {}) => { getApp().startGame('philos', { stageId: 'patmos', intended: true, bossOnly: true, stgMode: true, ...o }); const g = window.__game; g.noRender = true; g.god = true; return g; };
      const w = go({ stageId: 'wastes' }), out = { ほかのステージ: `${w.stgMode},${w.weapons.length}` };
      let g = go(), needle = 0, seek = 0, trip = false;
      out.装備 = [g.weapons.length, g.passives.length, g.hpEaten].join();
      for (let i = 1; i < 60 * 1300 && !g.cleared; i++) {
        g.modalQueue.length = 0; g.state = 'play';
        const e = g.boss, D = g.duel;
        // ずっと左の端にいる（針は当たらない）
        if (D && D.arena) { g.player.x = D.arena.x0 + 20; g.player.y = D.arena.y1 - 120; }
        g.update(1 / 60);
        if (D && D.cine) D.cine.tap = true;
        if (i % 600 === 0) await rest(1);
        if (!e || !D) continue;
        needle = Math.max(needle, (D.shots || []).length); seek = Math.max(seek, (D.seeks || []).length);
        if (!trip && e.hp < e.maxHp * 0.6) { trip = true; const res = JSON.parse(JSON.stringify({ ...g.results(), resume: g.snapshot() })); g = go({ resume: res.resume, bossOnly: res.bossOnly, stgMode: res.stgMode }); out.再開 = g.stgMode && !g.weapons.length && !!g.boss; }
      }
      for (let k = 0; k < 60 && !s.intendedRec.patmos; k++) { await rest(200); for (let q = 0; q < 30; q++) g.update(1 / 60); }
      return { ...out, 針: needle, 四角: seek, 倒した: g.cleared, 秒: Math.round(g.results().time), 記録: JSON.stringify(s.intendedRec.patmos) };
    });
    say(r.ほかのステージ === 'false,1' && r.装備 === '0,0,0' && r.針 > 8 && r.四角 > 6 && r.再開 && r.倒した && r.秒 > 400 && r.秒 < 1100 && r.記録 === '{"stg":true}', 'STG 風モード', r);
    await p.context().close();
  };

  // 敵の壁（WALL）。装備を外して、縦長と横長の画面で確かめる
  const wall = async (w, h) => {
    const p = await page('?auto=ruby&god&stage=wastes', FREEZE);
    const r = await p.evaluate(([w, h]) => {
      const g = window.__game, P = g.player, out = {}, tall = h > w, side = tall ? 'x' : 'y';
      g.viewW = w; g.viewH = h; g.viewR = Math.hypot(w, h) / 2;
      g.director = () => {};
      const step = (n, dx, dy, each) => { for (let i = 0; i < n; i++) { g.weapons = []; g.modalQueue.length = 0; g.state = 'play'; g.input.x = dx; g.input.y = dy; g.update(1 / 60); if (each) each(); } };
      const go = () => { g.enemies.length = 0; g.walls.length = 0; P.x = P.y = 0; P.moving = false; g.runEvent({ type: 'wall', enemy: 'golem' }); return g.walls[0]; };
      // 横へ全力で動きながら、画面に入っている 1 列目のすき間を見る
      let W = go(), gap = 0;
      const short = Math.min(w, h), len = W.L, all = [...W.list], at0 = all.map((e) => e[side]);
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
      go(); let n = 0; while (g.walls.length && n < 3000) { step(1, 0, 0); n++; }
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

  // 雑魚・経験値にだけ効く仕掛けは、道中では出て、最終ボス戦では出ない。ボスや自機に効く仕掛け（hit）は、最終ボス戦でも出る
  const quiet = async (id) => {
    const p = await page(`?auto=ruby&god&norender&stage=${id}`, FREEZE);
    const r = await p.evaluate((id) => {
      const g = window.__game, h = g.hazards, s = h.s, P = g.player, S = g.stage, seen = {};
      const LOOK = {
        coagulatio: () => ({ no: s.waves.length }), carcosa: () => ({ no: s.signs.length, hit: s.stars.length }), space: () => ({ no: s.meteors.length, hit: s.rocks.length + (s.mono ? 1 : 0) }),
        azathoth: () => ({ no: s.ev && s.ev.trash, hit: s.ev && !s.ev.trash }), fermentatio: () => ({ no: s.zones.some((z) => z.i === 2 || z.i === 5), hit: s.zones.some((z) => z.i === 0) }),
        sanki: () => { const o = h.around(P.x, P.y, []).find((q) => q.r === 24); if (o && !(o.cd > 0)) o.store = 9; if (o) { const q = [P.x, P.y]; P.x = o.x; P.y = o.y; h.gm.update(h, 1 / 60); [P.x, P.y] = q; } return { no: o && o.cd > 5.9, hit: s.maw }; },
        solutio: () => { const o = h.inView(P.x, P.y, []).find((q) => q.pool), e = g.enemies.find((q) => q.alive && !q.boss && !q.prop); if (!o || !e || s.tide) return { hit: s.tide }; e.x = o.x; e.y = o.y; s.solvT = 0; h.gm.update(h, 0); return { no: e.solv }; },
        separatio: () => { const o = h.around(P.x, P.y, []).find((q) => !(q.cd > 0)); if (o) { o.hold = 2; const q = [P.x, P.y]; P.x = o.x; P.y = o.y; h.gm.update(h, 1 / 60); [P.x, P.y] = q; } return { no: o && o.cd > 8.9, hit: s.blades.length }; },
      }[id];
      const run = (key, sec) => { const c = seen[key] = { no: 0, hit: 0 }; for (let i = 0; i < sec * 60; i++) { g.modalQueue.length = 0; g.pendingLevels = 0; g.state = 'play'; g.time = Math.min(g.time, 60); g.weapons = []; P.x += Math.cos(i / 90) * 2; P.y += Math.sin(i / 200) * 2; g.update(1 / 60); if (i % 15 === 0 && (key === '道中' || i > 60 * 12)) { const L = LOOK(); if (L.no) c.no++; if (L.hit) c.hit++; } } };
      g.eventIdx = S.events.length;
      run('道中', id === 'azathoth' ? 130 : 70);
      const show0 = h.show;
      g.runEvent({ type: 'boss', enemy: S.finalBoss });
      run('ボス戦', id === 'azathoth' ? 130 : 70);
      return { ...seen, 濃さ: [show0, h.show], ok: seen.道中.no > 0 && seen.ボス戦.no === 0 && (id === 'coagulatio' || seen.ボス戦.hit > 0) && show0 === 1 && h.show === 0 };
    }, id);
    say(r.ok, `最終ボス戦では効かない仕掛けを出さない ${id}`, r);
    await p.context().close();
  };
  // ボスのあとの曲：中ボスと ENDLESS はステージ曲へ戻し、最終ボスならリザルトまでボスの曲のまま
  const bossSong = async (id, endless) => {
    const p = await page(`?auto=ruby&god&stage=${id}${endless ? '&endless' : ''}`, FREEZE);
    const r = await p.evaluate(async (endless) => {
      const g = window.__game, { audio } = await import('/js/audio.js'), log = [], play = audio.playBgm;
      audio.playBgm = function (n, ...a) { log.push(n); return play.call(this, n, ...a); };
      const step = (n) => { for (let i = 0; i < n; i++) { if (g.state === 'over') return; g.modalQueue.length = 0; g.state = 'play'; g.update(1 / 60); } };
      const kill = (type) => { const at = log.length; g.runEvent({ type: 'boss', enemy: type }); step(5); g.damage(g.enemies.find((e) => e.type === type && e.alive), 1e12, { fixed: true }); return log.slice(at); };
      const S = g.stage, mid = g.bossBgm('boss1', S), fin = g.bossBgm(S.finalBoss, S);
      g.time = g.clock = g.stageTime; g.eventIdx = S.events.length;
      const a = kill('boss1'), at = log.length;
      kill(S.finalBoss);
      // リザルトが出るまで（実時間で数える）
      if (!endless) for (let t = 0; t < 90 && !document.querySelector('.result-screen'); t++) { step(6); g.frame(1 / 60); await new Promise((f) => setTimeout(f, 100)); }
      return { 中ボス: a.join() === [mid, S.bgm].join(), 最終ボス: log.slice(at).join() === (endless ? [fin, S.bgm] : [fin, 'result']).join(), 曲: log };
    }, endless);
    say(r.中ボス && r.最終ボス, `ボスのあとの曲 ${id}${endless ? '（ENDLESS）' : ''}`, r);
    await p.context().close();
  };
  const finalKill = async (endless) => {
    const p = await page('?auto=ruby&god&stage=wastes' + (endless ? '&endless' : ''), FREEZE);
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

  const training = async () => {
    const p = await page('', FREEZE);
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

  return [
    ...['sapphire', 'opal', 'moonstone'].map((id) => () => hurry(id)),
    () => overlap('wastes', 'ruby,sapphire,garnet,opal'), () => overlap('rlyeh', 'diamond,kyanite,aquamarine,amethyst:evo'), () => overlap('coagulatio', 'emerald,alexandrite,tourmaline,pectolite:evo'),
    limitBreak, () => longBody('magma', 'worm'), () => longBody('coagulatio', 'ouroboros'), () => immune('magma', 'worm'), () => immune('coagulatio', 'ouroboros'), () => immune('void'),
    () => shared('separatio'), () => shared('azathoth'), intended, () => bossOnly('wastes', 'ruby'), () => bossOnly('uzan', 'philos'), () => bossOnly('puchai', 'amber'), stgMode, oneHit, sizes,
    () => wall(370, 801), () => wall(801, 500), () => finalKill(false), () => finalKill(true), () => bossSong('wastes', false), () => bossSong('wastes', true), ...['coagulatio', 'carcosa', 'space', 'azathoth', 'sanki', 'solutio', 'separatio', 'fermentatio'].map((id) => () => quiet(id)), training,
  ];
};
