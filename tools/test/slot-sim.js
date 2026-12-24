// ジュエル・スロットの還元率を数える（ブラウザ不要）
// 使い方：node tools/test/slot-sim.js [回数] [賭け金の番号 0〜2]
// RIG=1 で不正モード：料金を払って始め、JP が出て残りの無料回転を回しきるまでを 1 回として、収支がプラスになる割合を数える（回数は不正の回数。POOL= で積立の額）
// 還元率はコインに直した値打ち（slot-core.js の DUST_VALUE・ROUGH_VALUE）で数える。フィーバーのただの回転とジャックポットも含める
const fs = require('fs');
const path = require('path');
(async () => {
  const src = fs.readFileSync(path.join(__dirname, '../../js/slot-core.js'), 'utf8');
  const S = await import('data:text/javascript,' + encodeURIComponent(src));
  const N = +(process.argv[2] || 2000000);
  const bet = S.SLOT_BETS[+(process.argv[3] || 0)];
  if (process.env.RIG) {
    const pool0 = +(process.env.POOL || S.SLOT_JP.seed), fee = S.rigFee(pool0, bet);
    let plus = 0, sum = 0, most = -Infinity, spins = 0;
    for (let n = 0; n < N; n++) {
      let pool = pool0, free = 0, rig = true, net = -fee;
      while (rig || free > 0) {
        const f = free > 0;
        if (f) free--;
        else { net -= bet; pool += bet * S.SLOT_JP.rate; }
        const r = S.judge(S.rollGrid(Math.random, rig ? S.SLOT_RIG.w : undefined), bet, pool, f ? S.SLOT_FEVER.mul : 1);
        net += r.value;
        if (r.fever) free += S.SLOT_FEVER.spins;
        if (r.jp) { pool = Math.max(S.SLOT_JP.seed, pool - r.jp); rig = false; }
        spins++;
      }
      if (net > 0) plus++;
      sum += net;
      most = Math.max(most, net);
    }
    console.log(`不正モード ${N.toLocaleString()} 回（賭け ${bet.toLocaleString()}・積立 ${pool0.toLocaleString()}・料金 ${fee.toLocaleString()}・JP 1/${S.jpOdds(S.SYM.jp.w)} → 1/${S.jpOdds(S.SLOT_RIG.w)}）`);
    console.log(`平均の収支 ${Math.round(sum / N).toLocaleString()}　いちばん良い回 ${Math.round(most).toLocaleString()}　プラスになった回 ${plus}（${(plus / N * 100).toFixed(4)}%）　平均 ${(spins / N).toFixed(1)} 回転`);
    return;
  }
  let pool = S.SLOT_JP.seed, paid = 0, back = 0, backCoin = 0, hits = 0, fevers = 0, jps = 0, big = 0, free = 0;
  const bySym = {};
  for (let n = 0; n < N; n++) {
    const isFree = free > 0;
    if (isFree) free--;
    else { paid += bet; pool += bet * S.SLOT_JP.rate; }
    const r = S.judge(S.rollGrid(), bet, pool, isFree ? S.SLOT_FEVER.mul : 1);
    if (r.jp) { pool = Math.max(S.SLOT_JP.seed, pool - r.jp); jps++; }
    if (r.fever) { free += S.SLOT_FEVER.spins; fevers++; }
    back += r.value;
    backCoin += r.coins + r.jp;
    if (r.value > 0) hits++;
    if (r.value >= bet * 10) big++;
    for (const l of r.lines) bySym[l.id] = (bySym[l.id] || 0) + 1;
  }
  console.log(`賭け ${bet.toLocaleString()} × ${N.toLocaleString()} 回`);
  console.log(`還元率 ${(back / paid * 100).toFixed(1)}%　当たり ${(hits / N * 100).toFixed(1)}%　10 倍以上 1/${Math.round(N / Math.max(1, big))}　フィーバー 1/${Math.round(N / Math.max(1, fevers))}　ジャックポット 1/${Math.round(N / Math.max(1, jps))}`);
  console.log(`コインだけの還元率 ${(backCoin / paid * 100).toFixed(1)}%`);
  console.log('列の当たり（回数）', bySym);
})();
