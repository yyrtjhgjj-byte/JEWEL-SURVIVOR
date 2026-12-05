// 新しい経営（js/biz2.js）の時間割を、決まった遊び方で回して確かめる（ブラウザ不要。1 つの遊び方で数秒）
// 使い方：node tools/test/biz2-sim.js [日数=50] [1 ランの平均コイン=1500] [遊び方=active,casual,daily,tapper]
//   OFF=route,shop,star,auto,vip,boost  その仕組みを外して比べる
//   SET='{"costK":4.8}'                 js/biz2.js の B2 の値を上書きして試す
//   CSV=<ファイル>                       1 時間ごとの稼ぎ・ランク・★・鉱山の数を書き出す
//   QUIET=1                             時間割の表を省いて、合否だけ出す
(async () => {
  const Z = await import('../../js/biz2.js');
  const D = await import('../../js/biz-data.js');
  const fs = require('fs');
  const DAYS = +(process.argv[2] || 50), AVG = +(process.argv[3] || 1500);
  const WANT = (process.argv[4] || 'active,casual,daily,tapper').split(',');
  const OFF = (process.env.OFF || '').split(',');
  if (process.env.SET) Object.assign(Z.B2, JSON.parse(process.env.SET));
  if (OFF.includes('route')) Z.B2.routeMul = Z.B2.specMul;
  if (OFF.includes('shop')) Z.B2.shopMul = Z.B2.shopMul.map(() => 1);
  if (OFF.includes('auto')) Z.B2.auto = { lv: 1e9, shop: 1e9, mine: 1e9, off: 1e9 };
  const S = 1000, M = 60e3, H = 3600e3, DAY = 24 * H;
  const T0 = Date.UTC(2026, 0, 1, 0);

  // 遊び方：開く時刻（起動からの ms）・開いている長さ（ms）・1 秒に押す回数（taps。tapAll なら開いている間ずっと、なければ最初の 2 分だけ）・
  // run その前に本編のランを終えたか。guess は提携工場の選び方（right 名ルートを当てる／learn 最初は得意な工場、2 日目から名ルートへ選び直す／spec 得意な工場だけ）
  const PROFILES = {
    active: { name: 'よく開く人', guess: 'right', s: () => { const L = [[0, 15 * M, 3]]; for (let h = 2; h < 14; h += 2) L.push([h * H, 5 * M]); for (let d = 1; d < DAYS; d++) for (const h of [8, 12, 18, 22]) L.push([d * DAY + h * H, 5 * M, 0, h === 18]); return L; } },
    casual: { name: 'ゆっくりの人', guess: 'learn', s: () => { const L = [[0, 10 * M, 3]]; for (let d = 0; d < DAYS; d++) for (const h of [9, 21]) if (d || h > 0) L.push([d * DAY + h * H, 3 * M, 0, h === 21]); return L; } },
    daily: { name: '1 日 1 回の人', guess: 'spec', s: () => { const L = [[0, 10 * M, 3]]; for (let d = 0; d < DAYS; d++) L.push([d * DAY + 21 * H, 3 * M, 0, true]); return L; } },
    tapper: { name: 'ずっと連打する人', guess: 'right', tapAll: true, s: () => { const L = [[0, 15 * M, 6]]; for (let h = 2; h < 14; h += 2) L.push([h * H, 5 * M, 6]); for (let d = 1; d < DAYS; d++) for (const h of [8, 12, 18, 22]) L.push([d * DAY + h * H, 5 * M, 6]); return L; } },
  };

  const fmtT = (ms) => (ms < H ? `${(ms / M).toFixed(1)} 分` : ms < 2 * DAY ? `${(ms / H).toFixed(1)} 時間` : `${(ms / DAY).toFixed(1)} 日`);
  const today = (t) => new Date(t).toISOString().slice(0, 10);
  const csv = [];

  function play(key) {
    const P = PROFILES[key];
    const st = Z.newBiz2(T0);
    const ev = {};
    const at = (t) => t - T0;
    const mark = (k, t) => { if (!(k in ev)) ev[k] = at(t); };
    // 提携工場の選び方
    const facFor = (s, id) => {
      const L = Z.partners(s, id);
      const route = L.find((p) => Z.routeOf(id, p.fac));
      if (route && P.guess === 'right') return route.fac;
      const known = L.filter((p) => p.mul != null).sort((a, b) => b.mul - a.mul)[0];
      return known ? known.fac : L.length ? L[0].fac : null;
    };
    // 起動から 10 分より後に、開いている間の稼ぎ（放置の分）とタップの分
    let tapIn = 0, idleIn = 0, divMax = 0, legMax = 0, lastHist = 0;
    const check = (t) => {
      const n = Object.keys(st.mines).length;
      if (n >= 1) mark('鉱山 1 つ', t);
      if (n >= 2) mark('鉱山 2 つ', t);
      if (n >= 3) mark('鉱山 3 つ', t);
      if (Object.values(st.mines).some((m) => m.lv >= 10)) mark('最初の節目（Lv10）', t);
      if (Object.keys(st.shops).length) mark('最初の市場（直営店）', t);
      for (let r = 2; r <= st.rank; r++) mark(`ランク ${r}「${D.RANKS[r - 1].name}」`, t);
      if (st.ipos >= 1) mark('最初の再上場', t);
      if (st.ipos >= 3) mark('再上場 3 回目', t);
      for (const [k, v] of Object.entries(Z.B2.auto)) if (st.stars >= v) mark(`★${v} 自動化（${{ lv: 'レベル上げ', shop: '直営店', mine: '新しい鉱山', off: '留守 +4 時間' }[k]}）`, t);
      if (st.stat.maxMines >= 29) mark('鉱山 29 すべて', t);
      if (st.vault.length >= 10) mark('宝物庫 10', t);
      if (st.stat.finds >= 1) mark('最初の名石', t);
      while (at(t) - lastHist >= H) { lastHist += H; csv.push([key, (lastHist / DAY).toFixed(3), Z.rate(st).toExponential(3), st.rank, st.stars, Object.keys(st.mines).length, st.total.toExponential(3)].join(',')); }
    };
    // 留守：上限で捨てる分を先に飛ばしてから 10 分ずつ進める（出来事の時刻を細かく取るため）
    const away = (t) => {
      const cap = Z.offCap(st);
      if (t - st.last > cap) { st.lost += t - st.last - cap; st.last = t - cap; }
      const startDay = st.last;
      let x = st.last;
      while (x < t) { x = Math.min(t, x + 10 * M); Z.catchUp(st, x); check(x); }
      return startDay;
    };
    // その日に稼いだ $ を、稼いだ時点の率でコインに直した額（配当の上限の何倍か）
    let dayEarn = { d: '', x: 0 };
    for (const [t, len, taps, run] of P.s()) {
      const now = T0 + t;
      const before = st.total;
      away(now);
      const d0 = today(now);
      if (dayEarn.d !== d0) dayEarn = { d: d0, x: 0 };
      dayEarn.x += (st.total - before) / (Math.max(Z.rate(st), 1) * Z.B2.divH * 3600);
      legMax = Math.max(legMax, dayEarn.x);
      if (run && !OFF.includes('boost')) Z.runBoost(st, now);
      for (let x = 0; x < len; x += 5 * S) {
        const tt = now + x;
        const b0 = st.total;
        Z.catchUp(st, tt);
        const b1 = st.total;
        if (taps && (P.tapAll || x < 120 * S)) for (let k = 0; k < taps * 5; k++) Z.tap(st);
        if (at(tt) >= 10 * M) { idleIn += b1 - b0; tapIn += st.total - b1; }
        // 選び直し（learn は 2 日目から、名ルートを当てに行く）
        if (P.guess === 'learn' && t >= DAY) for (const id in st.mines) {
          const r = Z.partners(st, id).find((p) => Z.routeOf(id, p.fac));
          if (r && st.mines[id].fac !== r.fac && st.cash >= Z.refacCost(st, id) * 4) Z.setPartner(st, id, r.fac, tt);
        }
        Z.autoBuy(st, tt, { lv: true, shop: true, mine: true, fac: facFor });
        if (st.vip && !OFF.includes('vip')) {
          const r = Z.vipAsk(st, D.VIP.asks[1], tt);
          if (r && r.r === 'counter') Z.vipAnswer(st, true, tt);
        }
        for (const f of st.finds.slice()) {
          if (f.raw) { const sc = 0.5 + 0.45 * ((f.id * 7919) % 100) / 100; Z.polishFind(st, f.id, sc, sc > 0.9 ? 4 : sc > 0.8 ? 3 : sc > 0.65 ? 2 : 1); }
        }
        for (const f of st.finds.slice()) if (f.g >= 2 && !Z.vaultFull(st)) Z.keepFind(st, f.id); else Z.sellFind(st, f.id);
        // 再上場：★ が今の 1.6 倍以上になり、今回が 20 時間を超えたら
        const g = Z.starGain(st);
        if (!OFF.includes('star') && g >= 1 && st.stars + g >= Math.max(1.6 * st.stars, 1) && tt - st.runStart > 20 * H) {
          // 再上場の前に配当を受け取る（資金が消えるため）
          Z.payDividend(st, AVG, today(tt));
          const run = st.run, gain = Z.ipo(st, tt);
          mark(`再上場 ${st.ipos} 回目（今回の稼ぎ ${run.toExponential(1)} → ★+${gain}、計 ★${st.stars}）`, tt);
        }
        check(tt);
      }
      // 配当（1 日の上限）。伝説の宝石に回せる額が 1 日の稼ぎで上限の何倍か
      const d = today(now + len);
      Z.payDividend(st, AVG, d);
      divMax = Math.max(divMax, st.div.paid / Z.divCap(st, AVG));
    }
    const tapShare = idleIn > 0 ? tapIn / idleIn : 0;
    return { st, ev, tapShare, divMax, legMax };
  }

  const R = {};
  for (const k of WANT) {
    const t0 = Date.now();
    R[k] = play(k);
    const { st, ev } = R[k];
    if (!process.env.QUIET) {
      console.log(`== ${PROFILES[k].name}（${k}）  計算 ${((Date.now() - t0) / 1000).toFixed(1)} 秒`);
      for (const [name, t] of Object.entries(ev).sort((a, b) => a[1] - b[1])) console.log(`  ${fmtT(t).padStart(10)}  ${name}`);
      console.log(`  ${DAYS} 日後：ランク ${st.rank} ★${st.stars} 再上場 ${st.ipos} 回 鉱山 ${Object.keys(st.mines).length}（最多 ${st.stat.maxMines}） 名ルート ${Object.keys(st.routes).length}/${Z.ROUTES2.length} 名石 ${st.stat.finds}（宝物庫 ${st.vault.length}） 来客 ${st.stat.vip} 選び直し ${st.stat.refac} 配当 ${st.divTotal.toLocaleString()} コイン`);
    }
  }

  // 合否
  const out = [];
  const ok = (cond, text) => out.push(`${cond ? 'OK  ' : 'NG  '}${text}`);
  const ev = (k, n) => (R[k] ? R[k].ev[n] : undefined);
  const day = (k, n) => (ev(k, n) == null ? Infinity : ev(k, n) / DAY);
  for (const k of ['active', 'casual'].filter((x) => R[x])) {
    const nm = PROFILES[k].name;
    const f = ['鉱山 3 つ', '最初の節目（Lv10）', '最初の市場（直営店）'].map((n) => ev(k, n));
    ok(f.every((x) => x != null && x <= 5 * M), `${nm}：5 分で鉱山 3 つ・最初の節目・最初の市場（${f.map((x) => (x == null ? '-' : fmtT(x))).join('・')}）`);
    const r7 = day(k, `ランク 7「${D.RANKS[6].name}」`);
    ok(r7 >= 21 && r7 <= 35, `${nm}：いちばん上のランクが 21〜35 日（${r7.toFixed(1)} 日）`);
    const all = day(k, '鉱山 29 すべて');
    ok(Math.abs(all - r7) <= 7, `${nm}：鉱山 29 すべてがランク 7 の前後 7 日以内（${all.toFixed(1)} 日）`);
    const i1 = day(k, '最初の再上場');
    ok(i1 >= 0.75 && i1 <= 2.5, `${nm}：最初の再上場が 1〜2 日目（${i1.toFixed(2)} 日）`);
  }
  if (R.tapper) ok(R.tapper.tapShare <= 0.05, `開いている間ずっと連打しても、10 分以降はタップの稼ぎが放置の 5% 以下（${(R.tapper.tapShare * 100).toFixed(1)}%）`);
  for (const k of Object.keys(R)) {
    ok(R[k].divMax <= 1 + 1e-9, `${PROFILES[k].name}：1 日の配当が上限以内（最大で上限の ${(R[k].divMax * 100).toFixed(0)}%）`);
    ok(R[k].legMax <= 6, `${PROFILES[k].name}：1 日に稼ぐ $ をコインに直すと、配当の上限の 6 倍以内（伝説の宝石の支払いの天井。最大 ${R[k].legMax.toFixed(1)} 倍）`);
  }
  console.log('\n' + out.join('\n'));
  if (process.env.CSV) fs.writeFileSync(process.env.CSV, 'profile,day,rate,rank,stars,mines,total\n' + csv.join('\n') + '\n');
  process.exitCode = out.some((l) => l.startsWith('NG')) ? 1 : 0;
})();
