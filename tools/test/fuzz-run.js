// でたらめなラン：ステージ × モードを自動プレイで回し、例外・数でない値・途中保存 → 再開の食い違いを拾う
//@ manual: 1 時間（ruby:wastes のように 1 つずつなら 20 秒）
// 使い方：PAR=4 node tools/test/fuzz-run.js ruby:wastes opal:void:chaos,heat20 garnet:finale1:rush …（省くと、全ステージとモードをひととおり）
//   指定は "ジュエル:ステージ:旗"。旗：intended・bossonly（intended と一緒に）・stgmode（bossonly と一緒に。patmos だけ）・chaos・hyper・hurry・endless・heatN・nogod（無敵なし）・notrip（再開しない）・
//   build（進化済みの武器 4 つ）・tN（開始時刻）・long／xlong（ENDLESS を長く）・rush（BOSS モード）・fromN（CHECKPOINT）
const { here, hear, launch, pool } = require('../lib.js');
const BASE = here();
const par = +(process.env.PAR || 4);
const specOf = (a) => { const [char, stage, flags = ''] = a.split(':'); return { char, stage, flags: flags.split(',').filter(Boolean), tag: a }; };
// 省いたとき：全ステージを、ジュエルとモードを順に変えながら
const whole = async () => {
  const { STAGES, FINALE_STAGES } = await import('../../js/stages.js'), { CHAR_IDS } = await import('../../js/data.js'), F = ['', 'chaos', 'hyper,heat20', 'hurry', 'endless,build', 'nogod', 'chaos,heat20,nogod', 'intended', 'intended,nogod', 'intended,bossonly', 'intended,bossonly,nogod'];
  return [...STAGES.map((s, i) => `${CHAR_IDS[i % CHAR_IDS.length]}:${s.id}:${F[i % F.length]}`), ...[...STAGES.filter((s) => s.no % 5 === 0), ...FINALE_STAGES].map((s, i) => `${CHAR_IDS[(i * 3) % CHAR_IDS.length]}:${s.id}:rush`)];
};

async function runOne(browser, spec) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  hear(page, (m) => errs.push(m));
  await page.goto(BASE + '/');
  await page.waitForFunction(() => window.__save);
  await page.evaluate(async () => { await (await import('/tools/test/rich.mjs')).rich(window.__save, { upper: true }); (await import('/js/save.js')).persist(); });
  const f = spec.flags;
  const heat = (f.find((x) => x.startsWith('heat')) || 'heat0').slice(4);
  const t0p = f.find((x) => /^t\d+$/.test(x));
  let q = `auto=${spec.char}&bot&norender&stage=${spec.stage}&heat=${heat}`;
  if (!f.includes('nogod')) q += '&god';
  for (const k of ['chaos', 'hyper', 'hurry', 'endless', 'intended', 'bossonly', 'stgmode']) if (f.includes(k)) q += '&' + k;
  if (f.includes('rush')) q += `&rush=${spec.char},opal,diamond,garnet/topaz,jasper,nephrite,coral,iolite,citrine/${(f.find((x) => /^from\d+$/.test(x)) || 'from0').slice(4)}`;
  if (t0p) q += '&t=' + t0p.slice(1);
  if (f.includes('build')) q += `&build=${spec.char},opal,diamond,garnet:evo`;
  await page.goto(`${BASE}/?${q}`);
  await page.waitForFunction(() => window.__game);
  const limit = f.includes('xlong') ? 3300 : f.includes('long') ? 480 : f.includes('endless') ? 240 : 0;
  const T0 = t0p ? +t0p.slice(1) : 0;
  const trips = (f.includes('notrip') ? [] : [35 + Math.random() * 60, 125 + Math.random() * 100, 250 + Math.random() * 150, 425 + Math.random() * 40, 500 + Math.random() * 80, 640 + Math.random() * 100, 780 + Math.random() * 100]).filter((t) => t > T0 + 5);
  await page.evaluate(([limit, trips, rush, xl]) => {
    const F = (window.__F = { errs: [], nan: [], trips: trips.slice(), tripLog: [], limit, rush, laps: xl ? 9 : 2, rushT: xl ? 5000 : 900, n: 0, maxEn: 0, maxPr: 0, maxPk: 0, prevLv: 0 });
    window.__hook = () => { window.__game.frame = () => {}; };
    window.__hook();
    F.scan = (g) => {
      const bad = [];
      const chk = (name, v) => { if (typeof v === 'number' && !Number.isFinite(v)) bad.push(name + '=' + v); };
      const p = g.player;
      for (const k of ['x', 'y', 'hp', 'maxHp', 'iT']) chk('player.' + k, p[k]);
      for (const k in g.stats) chk('stats.' + k, g.stats[k]);
      for (const k of ['time', 'xp', 'xpNext', 'coins', 'totalDmg', 'kills', 'level', 'feverGauge', 'trashMul', 'combo', 'healShow']) chk(k, g[k]);
      for (const w of g.weapons) if (w.s) for (const k in w.s) chk(`w.${w.id}.${k}`, w.s[k]);
      for (const e of g.enemies) if (e.alive) for (const k of ['x', 'y', 'hp', 'maxHp', 'dmg', 'speed', 'r']) chk(`e.${e.type}.${k}`, e[k]);
      for (const a of g.projs || []) { chk('proj.x', a.x); chk('proj.y', a.y); }
      for (const a of g.pickups || []) { chk('pk.x', a.x); chk('pk.y', a.y); chk('pk.v', a.v); }
      for (const a of g.ebullets || []) { chk('eb.x', a.x); chk('eb.y', a.y); }
      if (p.hp > p.maxHp + 0.01) bad.push(`hp>max ${p.hp}/${p.maxHp}`);
      if (g.coins < 0) bad.push('coins<0');
      return bad;
    };
  }, [limit, trips, f.includes('rush'), f.includes('xlong')]);
  let guard = 0;
  for (;;) {
    const st = await page.evaluate(async () => {
      const F = window.__F;
      let g = window.__game;
      const end = (g.stageTime || 420) + 0.5 + F.limit;
      for (let i = 0; i < 1200; i++) {
        g = window.__game;
        if (!g || g.state === 'over' || window.__lastResult) break;
        if (!F.rush && g.time > end + 150) break;
        if (F.rush && (g.rushKills >= g.rushOrder.length * F.laps + 1 || g.time > F.rushT)) break;
        try { g.update(1 / 60); } catch (e) { const s = String(e && e.stack || e).split('\n').slice(0, 4).join(' | '); if (F.errs.length < 8 && !F.errs.includes(s)) F.errs.push(`t=${g.time.toFixed(1)} ${s}`); if (F.errs.length >= 8) break; }
        F.n++;
        if (F.n % 30 === 0) {
          const bad = F.scan(g);
          for (const b of bad) { const k = b.replace(/=.*/, ''); if (F.nan.length < 12 && !F.nan.some((x) => x.includes(k))) F.nan.push(`t=${g.time.toFixed(1)} ${b}`); }
          F.maxEn = Math.max(F.maxEn, g.enemies.length); F.maxPr = Math.max(F.maxPr, (g.projs || []).length); F.maxPk = Math.max(F.maxPk, (g.pickups || []).length);
        }
        if (F.trips.length && g.time >= F.trips[0] && (g.state === 'play' || g.state === 'modal')) {
          F.trips.shift();
          try {
            const r = g.results();
            if ((!g.cleared || g.endless) && g.state !== 'dying') r.resume = g.snapshot();
            const res = JSON.parse(JSON.stringify(r));
            if (!res.resume) { F.tripLog.push(`t=${g.time.toFixed(0)} no-resume`); continue; }
            const sig = (x) => JSON.stringify({ lv: x.level, w: x.weapons.map((w) => [w.id, w.level, !!w.evolved, w.lbN || 0]), p: x.passives.map((p) => [p.id, p.level, p.lbN || 0]), coins: x.coins, kills: x.kills, rev: x.revives, arts: [...x.arts], boss: x.boss && x.boss.alive ? (x.boss.type === 'piper' ? 'azathoth' : x.boss.type) : null, rk: x.rushKills, auto: x.autoPick });
            const before = sig(g), est0 = g.estPower(), mh0 = g.player.maxHp;
            const { getApp } = await import('/js/ui.js');
            getApp().startGame(res.charId, { stageId: res.stageId, heat: res.heat || 0, endless: !!res.endless, hyper: !!res.hyper, hurry: !!res.hurry, chaos: !!res.chaos, intended: !!res.intended, bossOnly: !!res.bossOnly, stgMode: !!res.stgMode, rush: res.rush ? { w: res.rush.w, p: res.rush.p } : null, resume: res.resume });
            const g2 = window.__game;
            window.__hook();
            const after = sig(g2);
            const d = [];
            if (before !== after) d.push(`sig ${before} -> ${after}`);
            if (Math.abs(g2.time - res.resume.time) > 0.01) d.push(`time ${res.resume.time} -> ${g2.time}`);
            if (Math.abs(g2.estPower() - est0) / Math.max(1, est0) > 0.02) d.push(`estPower ${est0.toFixed(0)} -> ${g2.estPower().toFixed(0)}`);
            if (Math.abs(g2.player.maxHp - mh0) > 0.5) d.push(`maxHp ${mh0} -> ${g2.player.maxHp}`);
            for (const k of ['hyper', 'hurry', 'chaos', 'endless', 'heat', 'intended', 'bossOnly', 'stgMode']) if (g2[k] !== g[k]) d.push(`${k} ${g[k]} -> ${g2[k]}`);
            F.tripLog.push(`t=${g.time.toFixed(0)} ${d.length ? 'DIFF ' + d.join(' ; ') : 'ok'}`);
          } catch (e) { F.tripLog.push(`t=${g.time.toFixed(0)} THROW ` + String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
        }
      }
      g = window.__game;
      const done = !g || g.state === 'over' || !!window.__lastResult || F.errs.length >= 8 || (F.rush ? g.rushKills >= g.rushOrder.length * F.laps + 1 || g.time > F.rushT : g.time > end + 150);
      return { done, t: g ? g.time : -1, state: g && g.state };
    });
    if (st.done || ++guard > 4000) break;
  }
  const res = await page.evaluate(() => {
    const F = window.__F, g = window.__game, r = window.__lastResult;
    return { errs: F.errs, nan: F.nan, trips: F.tripLog, maxEn: F.maxEn, maxPr: F.maxPr, maxPk: F.maxPk, t: g ? Math.round(g.time) : -1, lv: g ? g.level : -1, state: g ? g.state : '', cleared: r ? !!r.cleared : g ? !!g.cleared : null, rk: g ? g.rushKills : 0, lbs: g ? g.weapons.reduce((a, w) => a + (w.lbN || 0), 0) : 0 };
  });
  await ctx.close();
  return { ...res, page: errs };
}

(async () => {
  const browser = await launch('fast'), specs = (process.argv.length > 2 ? process.argv.slice(2) : await whole()).map(specOf);
  let bad = 0;
  await pool(specs, par, async (s) => {
    let r;
    try { r = await runOne(browser, s); } catch (e) { r = { fatal: String(e.message).slice(0, 300) }; }
    const tripBad = (r.trips || []).filter((x) => !/ ok$| no-resume$/.test(x));
    const problem = r.fatal || (r.errs && r.errs.length) || (r.nan && r.nan.length) || tripBad.length || (r.page && r.page.length);
    if (problem) bad++;
    console.log(`${problem ? 'NG' : 'ok'} ${s.tag} ${r.t} 秒 Lv${r.lv} ${r.state} クリア ${r.cleared} BOSS ${r.rk} 体 敵 ${r.maxEn} 弾 ${r.maxPr} アイテム ${r.maxPk} 再開 ${(r.trips || []).length} 回`);
    for (const e of [r.fatal, ...(r.errs || []), ...(r.nan || []), ...tripBad, ...[...new Set(r.page || [])].slice(0, 5)].filter(Boolean)) console.log('   ' + e);
  });
  await browser.close();
  console.log(bad ? `NG ${bad} 件（${specs.length} 件中）` : `ok ${specs.length} 件`);
  process.exit(bad ? 1 : 0);
})();
