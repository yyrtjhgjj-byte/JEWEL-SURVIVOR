// ステージの難しさの並び：腕前を変えたボットで通常のランを通しで動かし、倒れた回数・ボス戦の秒数・レベル・コインを出す
// 使い方：node tools/measure/stages.js [番号 1-11 か 1,5,22] [回数（既定 3）] [腕前 nov|mid|pro（既定 mid）] [ヒート] [育ち（省くとステージに合わせたふつうの育ち。growth.mjs）]
//   REAL=1 で、倒れたらそこで終わり（クリア率を見る。省くとその場で復活して回数を数える。運のブレが小さい）。BASE で前の版と比べられる
//   CHAOS=1 で CHAOS のラン（育ちは 2 を渡す）。INTENDED=1 で INTENDED のラン（育ちは決まっている。倒れた回数が 1 前後になるように、js/intended.js の HIT を合わせる）、さらに BOSS=1 で「ボスから開始」、STG=1 も付けると「STG 風モード」（STAGE 30）。HIT='{"void":0.8}' で、敵の攻撃力にさらに掛けて試せる。V=1 で、1 分ごとのレベル・自機の強さ（est）・画面にいる雑魚の数も出す
//   nov：反応が 0.3 秒遅く、ときどき逆に動き、カードは適当。mid：ふつう。pro：避けるのがうまく、1 つずつ進化させる
// 目安：mid で倒れた回数が、STAGE 1 はほぼ 0、先のステージほど少しずつ増える（どこかだけ飛び出さない）
const { launch, open, still, pool } = require('../lib.js');

async function run(page, c) {
  return page.evaluate(async (c) => {
    let sd = c.seed * 7919 + 3;
    Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
    const D = await import('/js/data.js'), U = await import('/js/ui.js'), G = await import('/tools/measure/growth.mjs');
    await G.setGrowth(window.__save, c.grow ?? G.growthAt(c.no));
    U.getApp().startGame('ruby', { stageId: c.stage, heat: c.heat, chaos: c.chaos, intended: c.intended, bossOnly: c.boss, stgMode: c.stg });
    const g = window.__game;
    g.noRender = true;
    if (c.hit) g.stageDmg *= c.hit;
    // 腕前：何コマごとに動きを決め直すか、でたらめに動く割合、経験値を拾いに行く範囲
    const K = { nov: { re: 18, err: 0.18, look: 0 }, mid: { re: 10, err: 0.07, look: 0.45 }, pro: { re: 4, err: 0, look: 0.8 } }[c.skill];
    const good = ['topaz', 'iolite', 'nephrite', 'milkyquartz'];
    const partner = (id) => g.weapons.some((w) => !w.evolved && D.WEAPONS[w.id].evo.with === id);
    const score = (x) => {
      const main = g.weapons.filter((w) => !w.evolved).sort((a, b) => b.level - a.level)[0];
      if (x.type === 'evo') return 100;
      if (x.type === 'wup') return main && x.id === main.id ? 90 : 60 + g.getWeapon(x.id).level;
      if (x.type === 'wnew') return g.weapons.length < 4 ? (g.level < 8 ? 70 : 85) : 0;
      if (x.type === 'pnew') return partner(x.id) ? 88 : good.includes(x.id) ? 65 : 20;
      if (x.type === 'pup') return good.includes(x.id) ? 58 : 27;
      if (x.type === 'heal25') return g.player.hp < g.player.maxHp * 0.35 ? 80 : 1;
      return 52;
    };
    g.hooks.levelUp = (_, done) => {
      const cs = g.rollChoices();
      if (c.skill === 'nov') g.applyChoice(cs.find((x) => x.type === 'evo') || cs[Math.floor(Math.random() * Math.max(1, cs.length - 1))]);
      else g.applyChoice(cs.sort((a, b) => score(b) - score(a))[0]);
      done();
    };
    const steer = g.botInput;
    let n = 0, hold = [0, 0];
    g.botInput = function () {
      if (n++ % K.re === 0) {
        steer.call(this);
        hold = [this.input.x, this.input.y];
        if (Math.random() < K.err) { const a = Math.random() * 6.283; hold = [Math.cos(a), Math.sin(a)]; }
      }
      [this.input.x, this.input.y] = hold;
    };
    const deaths = [], boss = [];
    let over = false;
    if (!c.real) g.revives = 0;
    g.die = function () {
      const p = this.player;
      if (this.revives > 0) { this.revives--; p.hp = p.maxHp; p.iT = 2.5; return; }
      deaths.push(Math.round(this.time));
      if (c.real) { over = true; return; }
      p.hp = p.maxHp;
      p.iT = 2;
    };
    const dmg = g.damage, kill = g.kill;
    g.damage = function (e, a, o) { if (e.boss && e.t0 === undefined) e.t0 = this.clock; return dmg.call(this, e, a, o); };
    g.kill = function (e, w) { if (e.boss) boss.push([e.type, Math.round(this.clock - (e.t0 ?? this.clock))]); return kill.call(this, e, w); };
    const est = [], crowd = [], lv = [];
    const h0 = performance.now();
    for (let i = 0; i < 60 * 60 * 12 && !over && !g.cleared && g.state !== 'over' && performance.now() - h0 < (c.chaos ? 50000 : 25000); i++) {
      g.update(1 / 60);
      if (g.time >= est.length * 60 + 60) { est.push(Math.round(g.est / 1000)); lv.push(g.level); crowd.push(g.enemies.filter((e) => e.alive && !e.prop && !e.boss).length); }
      if (K.look && i % 30 === 0) for (const k of g.pickups) if (k.kind === 'xp' && Math.hypot(k.x - g.player.x, k.y - g.player.y) < g.viewR * K.look) k.vac = true;
    }
    return { est, crowd, lv, deaths, boss, cleared: !!g.cleared, level: g.level, coins: Math.round(g.coins) };
  }, c);
}

(async () => {
  const { STAGES } = await import('../../js/stages.js');
  const [a, b] = (process.argv[2] || '1-99').split('-').map(Number);
  const nos = (process.argv[2] || '').includes(',') ? process.argv[2].split(',').map(Number) : STAGES.map((s) => s.no).filter((x) => x >= a && x <= (b || a));
  const times = +(process.argv[3] || 3), skill = process.argv[4] || 'mid', heat = +(process.argv[5] || 0), grow = process.argv[6] === undefined ? null : +process.argv[6];
  const hit = JSON.parse(process.env.HIT || '{}');
  const jobs = nos.flatMap((no) => Array.from({ length: times }, (_, i) => ({ no, stage: STAGES[no - 1].id, skill, heat, grow, seed: i + 1, real: !!process.env.REAL, chaos: !!process.env.CHAOS, intended: !!process.env.INTENDED, boss: !!process.env.BOSS, stg: !!process.env.STG, hit: hit[STAGES[no - 1].id] }))), res = {};
  const browser = await launch('fast'), pages = [];
  await pool(jobs, 4, async (j, w) => { const p = (pages[w] ||= await open(browser, '?auto=ruby&bot&norender&stage=wastes', { init: still })); (res[j.no] ||= []).push(await run(p, j)); });
  await browser.close();
  const av = (l) => l.reduce((x, y) => x + y, 0) / l.length;
  for (const no of nos) {
    const g = res[no], B = {};
    for (const r of g) for (const [id, s] of r.boss) (B[id] ||= []).push(s);
    console.log(`${String(no).padStart(2)} ${STAGES[no - 1].id.padEnd(12)} 倒れた ${av(g.map((r) => r.deaths.length)).toFixed(1)} 回（${g.map((r) => (process.env.REAL ? r.deaths[0] ?? 'クリア' : r.deaths.length)).join(' ')}）  クリア ${g.filter((r) => r.cleared).length}/${g.length}  Lv${Math.round(av(g.map((r) => r.level)))}  コイン ${Math.round(av(g.map((r) => r.coins)))}  ボス ${Object.values(B).map((l) => Math.round(av(l))).join('・')} 秒`);
    if (process.env.V) { const md = (k) => g[0][k].map((_, i) => { const l = g.map((r) => r[k][i]).filter((x) => x !== undefined).sort((x, y) => x - y); return l[l.length >> 1]; }); console.log(`     Lv ${md('lv').join(' ')}   est（千） ${md('est').join(' ')}   雑魚 ${md('crowd').join(' ')}`); }
  }
})();
