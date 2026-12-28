// ボスの 1 発の重さ：INTENDED の「ボスから開始」を自動プレイ（mid）で動かし、技（攻撃の種類と、コードの場所）ごとの回数と、最大 HP の何割かを出す
// 使い方：node tools/measure/hits.js [番号 1,2,14（省くと全部）] [回数（既定 4）]   BASE=prev で前の版
const { launch, open, still, pool } = require('../lib.js');
const run = async (c) => {
  let sd = c.seed * 7919 + 3; Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
  const U = await import('/js/ui.js'), s = window.__save; s.stages[c.stage] = { cleared: true };
  U.getApp().startGame('ruby', { stageId: c.stage, intended: true, bossOnly: true }); const g = window.__game; g.noRender = true; g.revives = 0;
  const L = []; let last = -9; const hurt = g.hurtPlayer; g.die = function () { const p = this.player; p.hp = p.maxHp; p.iT = 2; };
  g.hurtPlayer = function (d, o = {}) { const p = this.player, h = p.hp; p.hp = 1e6; const st = new Error().stack.split('\n').slice(2, 5).map((l) => (l.match(/at (?:Object\.|Game\.|new )?([\w$.<>]+).*\/js\/([\w-]+)\.js[^:]*:(\d+)/) || []).slice(1)).filter((x) => x.length).map((x) => `${x[1]}:${x[2]}`); hurt.call(this, d, o); const got = 1e6 - p.hp; p.hp = h; if (got > 0) { L.push([o.src || 'other', st[0], got / p.maxHp, this.clock - last, o.ignoreIT ? 1 : 0]); if (!o.ignoreIT) last = this.clock; p.hp -= got; if (p.hp <= 0) this.die(); } };
  const steer = g.botInput; let n = 0, hold = [0, 0];
  g.bot = true; g.botInput = function () { if (n++ % 10 === 0) { steer.call(this); hold = [this.input.x, this.input.y]; if (Math.random() < 0.07) { const a = Math.random() * 6.283; hold = [Math.cos(a), Math.sin(a)]; } } [this.input.x, this.input.y] = hold; };
  const h0 = performance.now(); let t = 0;
  for (let i = 0; i < 60 * 400 && !g.cleared && performance.now() - h0 < 20000; i++) { g.modalQueue.length = 0; if (g.state === 'modal') g.state = 'play'; g.update(1 / 60); t = i / 60; }
  return { L, t, hp: g.stats.maxHp, dmg: g.stageDmg, armor: g.stats.armor };
};
(async () => { const { STAGES } = await import('/home/user/JEWEL-SURVIVOR/js/stages.js'); const nos = process.argv[2].split(',').map(Number), times = +(process.argv[3] || 4), R = {}, b = await launch('fast');
  await pool(nos.flatMap((no) => Array.from({ length: times }, (_, i) => ({ no, stage: STAGES[no - 1].id, seed: i + 1 }))), 4, async (c) => { const p = await open(b, '', { init: still }); (R[c.no] ||= []).push(await p.evaluate(run, c)); await p.context().close(); });
  await b.close();
  for (const no of nos) { const M = {}, r = R[no]; let all = 0; for (const x of r) for (const [s, w, k] of x.L) { const e = (M[`${s} ${w}`] ||= [0, 0, 0]); e[0]++; e[1] += k; e[2] = Math.max(e[2], k); all += k; } const T = r.reduce((a, x) => a + x.t, 0);
    console.log(`${no} ${STAGES[no - 1].id} HP${Math.round(r[0].hp)} 1分で受ける量 ${(all / T * 60 * 100).toFixed(0)}%  ` + Object.entries(M).sort((x, y) => y[1][1] - x[1][1]).slice(0, 7).map(([k, v]) => `${k} ×${(v[0] / r.length).toFixed(1)} 平均${(v[1] / v[0] * 100).toFixed(0)}%`).join(' / ')); }
})();
