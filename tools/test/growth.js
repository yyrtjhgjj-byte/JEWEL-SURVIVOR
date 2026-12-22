// 育ちきったときの点検：普通のランでは届かない強さで壊れるところを拾う。
//   node tools/test/growth.js [ruby,kyanite …]      （接続先は BASE。悪いところがあれば終了コード 1。10 秒ほど）
//  1. 弾速：リミットブレイクで 20 倍になっても、1 倍のときの半分以上の火力が出るか（速すぎる弾が敵を飛び越える・画面の外で終わる）
//  2. 分光プリズム：攻撃範囲が 1 コマで 3% を超えて跳ねないか（回る石や光の輪の大きさがガクガク変わって見える）
//  3. リミットブレイクの弾速：弾の速さが上限に届いたら候補に出なくなるか（弾速を使うウェポンが SHOT_V に入っているか）
//  4. JEWEL FLASH（ボムと復活）：どのボスも最大 HP の 5% を超えて削らないか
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

// 弾速だけが上限を超えて付かないか。候補を 400 回引く
async function poolRun() {
  const { WEAPONS, SHOT_V = {}, LIMIT_BREAK } = await import('/js/data.js');
  const g = window.__game, bad = [];
  for (const id in WEAPONS) {
    if (WEAPONS[id].base.speed === undefined) continue;
    if (!SHOT_V[id]) { bad.push(`${id} が SHOT_V に無い`); continue; }
    g.weapons = [];
    const w = g.addWeapon(id);
    w.level = 8;
    w.evolved = true;
    for (const sp of [0, 30]) {
      w.lb = { speed: sp };
      g.computeStats();
      let n = 0;
      for (let i = 0; i < 400; i++) { const c = g.limitBreakChoice(w, true); if (c && LIMIT_BREAK[c.stat].k === 'speed') n++; }
      if (sp && n) bad.push(`${id} は上限を超えても弾速が出る`);
      if (!sp && !n && !(WEAPONS[id].evo.lbSkip || []).includes('speed')) bad.push(`${id} に弾速が出ない`);
    }
  }
  return bad;
}

async function flashRun() {
  const { ENEMIES } = await import('/js/data.js');
  const g = window.__game, bad = [];
  g.director = () => {};
  for (const id in ENEMIES) {
    if (!ENEMIES[id].boss || id === 'dummy') continue;
    for (const down of [0, 2]) {
      g.enemies.length = g.projs.length = g.modalQueue.length = 0;
      g.player.x = g.player.y = 0;
      g.state = 'play';
      const e = g.boss = g.spawnEnemy(id, 120, 0, {});
      const ws = g.weapons;
      g.weapons = [];
      for (let i = 0; i < 4; i++) g.update(1 / 60);
      g.weapons = ws;
      g.stats.crit = 1;
      e.breakT = down;
      const h = e.hp;
      g.jewelFlash(true);
      const r = ((h - e.hp) / e.maxHp) * 100;
      if (r > 5.1) bad.push(`${id}${down ? '（ダウン中）' : ''} ${r.toFixed(1)}%`);
    }
  }
  return bad;
}

(async () => {
  const b = await chromium.launch();
  const jobs = [...IDS.flatMap((id) => [[id, false], [id, true]]), ['prism'], ['pool'], ['flash']], rows = [];
  await Promise.all([...Array(+process.env.PAR || 4)].map(async () => {
    const p = await (await b.newContext({ viewport: { width: 375, height: 667 }, serviceWorkers: 'block' })).newPage();
    const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.addInitScript(init);
    while (jobs.length) {
      const [id, evo] = jobs.shift();
      if (id === 'pool' || id === 'flash') {
        // JEWEL FLASH は最後のステージで測る（前のステージに出すとボスの HP が小さく、胴に入る端数が割合に出る）
        await p.goto(`${BASE}/?auto=ruby&god&stage=${id === 'flash' ? 'coagulatio' : 'wastes'}`);
        await p.waitForFunction(() => window.__game);
        const r = await p.evaluate(id === 'pool' ? poolRun : flashRun);
        rows.push([!r.length, `${id === 'pool' ? 'リミットブレイクの弾速' : 'JEWEL FLASH のボスへのダメージ'}：${r.join('、') || '正しい'}`]);
      } else if (id === 'prism') {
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
