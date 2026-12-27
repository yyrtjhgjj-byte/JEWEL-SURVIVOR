// 育ちきったときの点検：弾速 20 倍でも火力が出るか・分光プリズムがなめらかか・上限に届いた弾速が候補に出ないか・ボムがボスを削りすぎないか
const { still, seeded } = require('../../lib.js');
const IDS = ['ruby', 'sapphire', 'garnet', 'diamond', 'kyanite', 'alexandrite', 'tourmaline', 'moonstone', 'amethyst', 'rhodochrosite'], FAST = 20;

// 1 体だけの相手には、当たり外れが大きい（garnet は 1 回ごとに 0.5〜2 倍）。12 回ぶんを足す。乱数と時計を決めてあるので、毎回同じ答えになる
function speedRun([id, FAST]) {
  const g = window.__game, { level, evolved } = g.getWeapon(id), R0 = Math.random, N0 = performance.now;
  let now = 0;
  performance.now = () => now;
  g.director = () => {};
  const once = (big, sp, seed) => {
    let sd = seed * 7919 + 11;
    now = 1000;
    Math.random = () => (sd = (sd * 48271) % 2147483647) / 2147483647;
    // 持ち替えて、時計も戻す（前の回の角度や撃つ順番を持ち越さない）
    g.weapons = [];
    g.projAt = {};
    g.clock = 30;
    g.eid = 1000;
    Object.assign(g.addWeapon(id), { level, evolved, lb: { speed: sp - 1 } });
    for (const a of [g.projs, g.areas, g.enemies, g.ebullets, g.modalQueue]) a.length = 0;
    g.player.x = g.player.y = 0;
    g.player.dirX = 1;
    g.player.dirY = 0;
    g.computeStats();
    const T = [];
    for (let i = 0; i < (big ? 1 : 30); i++) {
      const a = big ? 0.3 + seed : i * 2.4, d = big ? 200 : 90 + i * 7;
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
      now += 1000 / 60;
      g.update(1 / 60);
    }
    return (g.dmgBy[id] || 0) - d0;
  };
  const out = [true, false].map((big) => { const [a, b] = [1, FAST].map((sp) => Array.from({ length: big ? 12 : 1 }, (_, i) => i).reduce((t, seed) => t + once(big, sp, seed), 0)); return a > 0 ? b / a : 0; });
  Math.random = R0;
  performance.now = N0;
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

module.exports = ({ page, say }) => {
  const on = async (q, fn, arg) => { const p = await page(q, [seeded, still]), r = await p.evaluate(fn, arg); await p.context().close(); return r; };
  return [
    // 速すぎる弾が、敵を飛び越えたり画面の外で終わったりしないか（1 倍のときの半分以上の火力）
    ...IDS.flatMap((id) => ['', ':evo'].map((evo) => async () => {
      const r = (await on(`?auto=ruby&god&stage=wastes&build=${id}${evo}`, speedRun, [id, FAST])).map((v) => Math.round(v * 100));
      say(r.every((v) => v >= 50), `弾速 ${FAST} 倍の火力 ${id}${evo}`, `大きい敵 ${r[0]}%・小さい敵 ${r[1]}%`);
    })),
    async () => { const m = await on('?auto=sapphire&god&bot&stage=wastes&art=prism&build=sapphire:evo', prismRun); say(m > 0 && m <= 0.03, '分光プリズムの範囲がなめらか', `1 コマの最大の変化 ${(m * 100).toFixed(1)}%`); },
    async () => { const r = await on('?auto=ruby&god&stage=wastes', poolRun); say(!r.length, 'リミットブレイクの弾速の候補', r); },
    // 最後のステージで測る（前のステージに出すとボスの HP が小さく、胴に入る端数が割合に出る）
    async () => { const r = await on('?auto=ruby&god&stage=coagulatio', flashRun); say(!r.length, 'ボムと復活の光は、どのボスも最大 HP の 5% まで', r); },
  ];
};
