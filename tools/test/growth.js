// 育ちきったときの点検：普通のランでは届かない強さで壊れるところを拾う。
//   node tools/test/growth.js [ruby,kyanite …]      （接続先は BASE。悪いところがあれば終了コード 1。10 秒ほど）
//  1. 弾速：リミットブレイクで 20 倍になっても、1 倍のときの半分以上の火力が出るか（速すぎる弾が敵を飛び越える・画面の外で終わる）
//  2. 分光プリズム：攻撃範囲が 1 コマで 3% を超えて跳ねないか（回る石や光の輪の大きさがガクガク変わって見える）
// 的は動かない敵（大きい 1 体・小さい 30 体）。乱数と時計を固定して、更新だけを回す
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123';
const IDS = (process.argv[2] || 'ruby,sapphire,garnet,diamond,kyanite,alexandrite,tourmaline,moonstone,amethyst,rhodochrosite').split(',');
const FAST = 20, MIN = 0.5, JUMP = 0.03;

const init = () => {
  let s = 777;
  Math.random = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  window.requestAnimationFrame = () => 0;
};

function speedRun([id, FAST]) {
  const g = window.__game, w = g.getWeapon(id), out = [];
  g.weapons = [w];
  g.director = () => {};
  for (const big of [true, false]) {
    const r = [];
    for (const sp of [1, FAST]) {
      w.lb = { speed: sp - 1 };
      for (const a of [g.projs, g.areas, g.enemies, g.modalQueue, w.shots || []]) a.length = 0;
      g.player.x = g.player.y = 0;
      g.player.dirX = 1;
      g.player.dirY = 0;
      g.computeStats();
      const T = [];
      for (let i = 0; i < (big ? 1 : 30); i++) {
        const a = big ? 0.3 : i * 2.4, d = big ? 200 : 90 + i * 7;
        const e = g.spawnEnemy('golem', Math.cos(a) * d, Math.sin(a) * d, {});
        e.r = big ? 66 : 12;
        e.infHp = true;
        e.hp = e.maxHp = 1e9;
        T.push([e, e.x, e.y]);
      }
      const d0 = g.dmgBy[id] || 0;
      for (let i = 0; i < 60 * 24; i++) {
        g.modalQueue.length = 0;
        g.pickups.length = 0;
        g.state = 'play';
        g.time = 30 + i / 60;
        g.enemies = T.map((t) => t[0]);
        g.player.x = g.player.y = 0;
        for (const [e, x, y] of T) Object.assign(e, { x, y, vx: 0, vy: 0, frozenT: 9, alive: true });
        g.update(1 / 60);
      }
      r.push((g.dmgBy[id] || 0) - d0);
    }
    out.push(r[0] > 0 ? r[1] / r[0] : 0);
  }
  return out;
}

function prismRun() {
  const g = window.__game, w = g.getWeapon('sapphire');
  let prev = null, base = null, max = 0;
  for (let i = 0; i < 1500; i++) {
    g.modalQueue.length = 0;
    g.state = 'play';
    g.update(1 / 60);
    // チャームやレベルで元の範囲が変わったコマは数えない
    const a = w.s.area, b = JSON.stringify([g.passives, w.level, w.lb, g.revBuff]);
    if (i > 60 && b === base) max = Math.max(max, Math.abs(a - prev) / prev);
    prev = a;
    base = b;
  }
  return max;
}

(async () => {
  const b = await chromium.launch();
  const jobs = [...IDS.flatMap((id) => [[id, false], [id, true]]), ['prism']], rows = [];
  await Promise.all([...Array(+process.env.PAR || 4)].map(async () => {
    const p = await (await b.newContext({ viewport: { width: 375, height: 667 }, serviceWorkers: 'block' })).newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(init);
    while (jobs.length) {
      const [id, evo] = jobs.shift();
      if (id === 'prism') {
        await p.goto(`${BASE}/?auto=sapphire&god&bot&stage=wastes&art=prism&build=sapphire:evo`);
        await p.waitForFunction(() => window.__game);
        const m = await p.evaluate(prismRun);
        rows.push([m > 0 && m <= JUMP, `分光プリズム：1 コマの最大の変化 ${(m * 100).toFixed(1)}%`]);
      } else {
        await p.goto(`${BASE}/?auto=ruby&god&stage=wastes&build=${id}${evo ? ':evo' : ''}`);
        await p.waitForFunction(() => window.__game);
        const r = await p.evaluate(speedRun, [id, FAST]);
        rows.push([r.every((v) => v >= MIN), `${id}${evo ? '（進化後）' : ''}：弾速 ${FAST} 倍の火力 大きい敵 ${Math.round(r[0] * 100)}%・小さい敵 ${Math.round(r[1] * 100)}%`]);
      }
      for (const e of errs.splice(0)) rows.push([false, `${id} エラー ${e}`]);
    }
  }));
  await b.close();
  const bad = rows.filter((r) => !r[0]).length;
  rows.sort((x, y) => (x[1] < y[1] ? -1 : 1)).forEach(([ok, t]) => console.log(ok ? 'ok' : 'NG', t));
  console.log(bad ? `NG ${bad} 件` : 'ok 育ちきっても壊れない');
  process.exit(bad ? 1 : 0);
})();
