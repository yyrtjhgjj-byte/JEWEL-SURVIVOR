// 最終ボス：途中で 3 回中断 → 再開しながら倒し、描画でも例外が出ず、リザルトまで行けるか（ENDLESS も）。竜は、BOSS モードの火力でも、体力を削りきったのに倒れずに残らないか
//@ on: js/enemies.js>void,azathoth,chuou,separatio,distillatio js/ouroboros.js>coagulatio js/serpent.js>coagulatio js/duel.js>dragons js/hazards5.js>dragons js/zmey.js>puchai,finale5 js/peluda.js>huisne,finale5 js/fafnir.js>gnita,finale5 js/ladon.js>hesperis,finale5 js/orochi.js>izumo,finale5 js/neck.js>hesperis,izumo js/nidhogg.js>hvergelmir,finale5 js/nid-scene.js>hvergelmir js/draco*.js>patmos,finale5 js/size.js>dragons,void,azathoth,separatio,coagulatio js/stages.js>void,coagulatio
//@ sec: 60
// 使い方：node tools/test/bosses.js [ステージの id,… か dragons（第5章の全部と最終ボス連戦）]   （省くと全部。3 分ほど）
const { launch, open, still, pool, tally } = require('../lib.js');

// 途中で中断しながら倒す
const play = async ([boss, endless, dragon]) => {
  const log = [], errs = [];
  let g = window.__game;
  const err = (e) => { const m = String(e.stack).split('\n').slice(0, 3).join(' | '); if (!errs.includes(m)) errs.push(m); };
  const step = (n) => { for (let i = 0; i < n; i++) { g = window.__game; if (!g || g.state === 'over' || window.__lastResult) return; try { g.update(1 / 60); } catch (e) { err(e); } } };
  const head = () => g.enemies.find((e) => e.alive && e.type === boss);
  for (let i = 0; i < 60 * 40 && !head(); i += 30) step(30);
  if (!head()) return { log: ['ボスが出ない'], errs, bad: true };
  const { getApp } = await import('/js/ui.js'), cuts = [0.72 - Math.random() * 0.1, 0.45 - Math.random() * 0.1, 0.16 - Math.random() * 0.1], look = (e) => `${((e.hp / e.maxHp) * 100).toFixed(0)}% 形 ${e.form ?? e.holes ?? e.flask ?? '-'} 絵 ${e.sprFrame ?? '-'}`;
  let frames = 0, bad = false, zero = 0, me = head(), left = 1;
  const trip = () => {
    const was = look(head()), res = JSON.parse(JSON.stringify({ ...g.results(), resume: g.snapshot() }));
    getApp().startGame(res.charId, { stageId: res.stageId, heat: 0, endless: !!res.endless, resume: res.resume });
    g = window.__game;
    // 再開した直後にいるかを見る。残りがわずかなら、そのあとの 1.5 秒でふつうに倒れることがある（クリアの扱いになっていれば正しい）
    const at0 = head();
    step(90);
    me = head() || at0; left = me ? me.hp / me.maxHp : 1;
    const b1 = head(), won = !b1 && at0 && (g.cleared || (window.__lastResult && window.__lastResult.cleared));
    if (!b1 && !won) bad = true;
    log.push(`${was} → ${b1 ? look(b1) : won ? '再開後に撃破' : 'ボスがいない'}`);
  };
  // 1 コマで大きく減るのはおかしい（仕掛けの割合ダメージが、桁違いの値で入ったときなど）。竜は、剣や穴で大きく削る
  const drop = () => { const was = left; left = Math.max(0, me.hp) / me.maxHp; if (!dragon && was - left > 0.25) { bad = true; log.push(`1 コマで ${Math.round((was - left) * 100)}% 減る`); } };
  while (!window.__lastResult && g.state !== 'over' && !g.cleared) {
    const b = head();
    drop();
    if (b) {
      if (cuts.length && b.hp / b.maxHp <= cuts[0]) { cuts.shift(); trip(); continue; }
      // 1 秒に最大 HP の 6% ずつ削る（武器の分に上乗せ）。境目で止まるボスは damage が止める
      if (frames % 6 === 0) try { g.damage(b, b.maxHp * 0.006, {}); } catch (e) { err(e); }
      if (dragon && b.hitOn && b.hp <= Math.max(1, Math.min(b.floor || 0, b.maxHp * 0.001)) && !b.decided && !(g.duel && (g.duel.cine || g.duel.show)) && !g.feint) zero += 1 / 60;
    }
    step(1);
    if (frames % 30 === 0) try { g.render(); } catch (e) { err(e); }
    if (++frames > 60 * 240) { bad = true; log.push(`倒れない（${b ? look(b) : 'ボスがいない'}・${g.state}）`); break; }
  }
  drop();
  // ENDLESS 以外はリザルトまで（倒してから CLEAR_WAIT 秒。余裕を 3 秒みる）
  const { CLEAR_WAIT } = await import('/js/stages.js'), t9 = performance.now() + (CLEAR_WAIT + 3) * 1000;
  if (!endless) while (performance.now() < t9 && !window.__lastResult) { await new Promise((r) => setTimeout(r, 300)); step(30); }
  if (zero > 1) { bad = true; log.push(`体力が尽きてから ${zero.toFixed(1)} 秒残る`); }
  if (cuts.length) { bad = true; log.push(`中断が ${3 - cuts.length} 回だけ`); }
  if (endless ? !g.cleared : !(window.__lastResult && window.__lastResult.cleared)) { bad = true; log.push('クリアにならない'); }
  return { log, errs, bad };
};

// BOSS モードで、火力 K 倍で倒す。体力を削りきった（1 か、段の下限 floor で止まっている）のに生きている秒数。決着の場面と、わずかに残ったまま画面の外を飛んでいて当たらないだけの間は数えない
const rush = async ([id, K]) => {
  let sd = 777;
  Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
  const U = await import('/js/ui.js'), G = await import('/tools/measure/growth.mjs');
  await G.setGrowth(window.__save, 1.7);
  U.getApp().startGame('ruby', { stageId: id, rush: { w: ['ruby', 'emerald', 'sapphire', 'garnet'], p: ['topaz', 'iolite', 'redberyl', 'jasper'] } });
  const g = window.__game, hit = g.damage.bind(g), n = id.startsWith('finale') ? g.rushOrder.length : 2, R = [];
  g.god = true;
  g.rushLeap = () => {};
  g.damage = (e, v, o) => hit(e, e.boss && !(o && o.fixed) ? v * K : v, o);
  let cur = null, r = null, k = 0;
  for (let i = 0; i < 60 * 1500 && k < n; i++) {
    for (const m of g.modalQueue.splice(0)) if (m.type === 'chest') g.rollChest(m.big, m.plus);
    if (g.state !== 'play') g.state = 'play';
    g.update(1 / 60);
    const e = g.boss;
    if (e && e.alive && e !== cur) { cur = e; r = { type: e.type, zero: 0, all: 0 }; R.push(r); }
    if (cur && !cur.alive && !cur.counted) { cur.counted = true; k++; }
    if (!e || !e.alive || !e.hitOn) continue;
    r.all += 1 / 60;
    if (e.hp <= Math.max(1, Math.min(e.floor || 0, e.maxHp * 0.001)) && !e.decided && !(g.duel && (g.duel.cine || g.duel.show)) && !g.feint) r.zero += 1 / 60;
  }
  return { ok: k >= n && R.every((x) => x.zero <= 1), text: R.map((x) => `${x.type} ${x.all.toFixed(0)} 秒${x.zero > 0.5 ? `（尽きてから ${x.zero.toFixed(1)} 秒残る）` : ''}`).join('・') + (k < n ? ' 倒しきれない' : '') };
};

(async () => {
  const T = tally(), { STAGES } = await import('../../js/stages.js'), nest = STAGES.filter((s) => s.chapter === 5).map((s) => s.id);
  const want = (process.argv[2] || [...STAGES.map((s) => s.id), 'finale5'].join()).split(',').flatMap((x) => (x === 'dragons' ? [...nest, 'finale5'] : [x]));
  const jobs = [...new Set(want)].flatMap((id) => (id === 'finale5' ? [['rush', id, 1], ['rush', id, 4], ['rush', id, 30]] : nest.includes(id) ? [['rush', id, 3], ['run', id]] : [['run', id], ['endless', id]]));
  const b = await launch();
  await pool(jobs, 4, async ([how, id, K]) => {
    const name = `${id}${how === 'endless' ? '（ENDLESS）' : how === 'rush' ? `（BOSS モード・火力 ×${K}）` : ''}`, st = STAGES.find((s) => s.id === id), onErr = T.err(name);
    if (how === 'rush') {
      const p = await open(b, '?auto=ruby&bot&god&stage=wastes', { init: still, onErr }), r = await p.evaluate(rush, [id, K]);
      T.ok(name, r.ok, r.text);
      return p.context().close();
    }
    const p = await open(b, '', { onErr });
    await p.evaluate(async () => { const { todayStr } = await import('/js/util.js'), { persist } = await import('/js/save.js'); window.__save.login = { last: todayStr(), days: 1 }; persist(); });
    await p.addInitScript(still);
    const { BASE } = { BASE: p.url().replace(/\/$/, '') };
    await p.goto(`${BASE}/?auto=ruby&bot&god&stage=${id}&t=${st.time - 12}&build=ruby,opal,diamond,garnet:evo${how === 'endless' ? '&endless' : ''}`);
    await p.waitForFunction(() => window.__game);
    const r = await p.evaluate(play, [st.finalBoss, how === 'endless', nest.includes(id)]);
    T.ok(name, !r.bad && !r.errs.length, r.log.join('、'));
    for (const e of r.errs) T.ok(`${name} で例外`, false, e.slice(0, 400));
    await p.context().close();
  });
  await b.close();
  T.end();
})();
