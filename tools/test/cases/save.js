// セーブの点検：壊れたセーブ・経営の時計・画面の解放と転生の合流・百獣やスロットの値段・返金
const KEY = 'jewel-survivor-save-v1', PAST = 'jewel-survivor-past-v1';

module.exports = ({ page, say }) => {
  const saves = async () => {
    const p = await page('');
    const put = async (raw) => { await p.evaluate(([k, v]) => { window.__save = null; localStorage.setItem(k, v); }, [KEY, raw]); await p.reload(); await p.waitForFunction(() => window.__save); };
    const good = JSON.stringify({ coins: 123456, stats: { runs: 9 } });
    await put(good);
    await put(good.slice(0, 20));
    const r = await p.evaluate(() => ({ coins: window.__save.coins, 残っている: Object.values(localStorage).some((v) => v === '{"coins":123456,"sta') }));
    await p.waitForSelector('#toasts .toast', { timeout: 8000 }).catch(() => {});
    r.知らせ = await p.evaluate(() => [...document.querySelectorAll('#toasts .label')].filter((x) => x.textContent === 'SAVE ERROR').length);
    say(r.coins === 123456 && r.残っている && r.知らせ === 1, '途中で切れたセーブ', r);
    await put(JSON.stringify({ coins: null, stats: { runs: null, kills: 'x' }, rank: { lv: null, xp: 3 }, rough: { shard: null } }));
    const n = await p.evaluate(() => { const s = window.__save; return [s.coins, s.stats.runs, s.stats.kills, s.rank.lv, s.rough.shard]; });
    say(n.every(Number.isFinite), '数でない値', n);
    const f = await p.evaluate(async () => {
      const { persist } = await import('/js/save.js');
      document.querySelector('#toasts').innerHTML = '';
      Storage.prototype.setItem = () => { throw new DOMException('full', 'QuotaExceededError'); };
      const r = [persist(), persist(), persist()];
      await new Promise((f) => setTimeout(f, 600));
      return { r, 知らせ: [...document.querySelectorAll('#toasts .label')].filter((x) => x.textContent === 'SAVE ERROR').length };
    });
    say(f.r.every((x) => x === false) && f.知らせ === 1, 'セーブが書けない', f);
    await p.context().close();
  };

  const biz = async () => {
    const B = await import('../../../js/biz.js');
    const { VIP } = await import('../../../js/biz-data.js');
    const H = 3600e3, t0 = 1.8e12, st = B.newBiz2(t0);
    st.rank = 5; st.cash = 1e12; st.total = 1e15;
    B.openMine(st, B.MINE_IDS[0], B.partners(st, B.MINE_IDS[0])[0].fac, t0);
    B.buyShop(st, B.SHOP_IDS[0]);
    // 時計が 1 年進んだ状態でランを終え、正しい時刻に戻る
    B.runBoost(st, t0 + 365 * 24 * H);
    const now = t0 + H;
    B.catchUp(st, now);
    const until = st.vip ? st.vip.until : st.vipNext;
    const r = { 後押しの残り分: Math.round((st.boost - now) / 60e3), 来客まで: Math.round((until - now) / H) };
    say(r.後押しの残り分 <= B.B2.runMin && r.来客まで <= Math.max(VIP.keep, VIP.every[1]), '時計を戻したあとの経営', r);
    for (const stars of [1, 700]) {
      const c = B.newBiz2(t0);
      c.rank = 7; c.total = c.run = 1e30; c.stars = stars;
      B.ipo(c, t0);
      c.auto = { lv: false, shop: false, mine: false };
      const a = B.legendAvail(c, 30000);
      B.openMine(c, B.MINE_IDS[0], B.partners(c, B.MINE_IDS[0])[0].fac, t0);
      B.catchUp(c, t0 + 60e3);
      const day = B.divCap(c, 30000);
      B.catchUp(c, t0 + 24 * H);
      const z = B.legendAvail(c, 30000);
      say(a === 0 && z > 0 && z <= day * 24, `再上場の直後に伝説の宝石へ払える額 ★${stars}`, { 直後: a, '1 日後': z, 配当の上限: day });
    }
  };

  // 画面の解放：セーブ（と前世）を置いて開き直し、開いているものを見る
  const gates = async () => {
    const p = await page('');
    const base = await p.evaluate(async () => (await import('/js/save.js')).defaults());
    const ids = await p.evaluate(async () => Object.fromEntries((await import('/js/stages.js')).STAGES.map((s) => [s.no, s.id])));
    const done = (n) => Object.fromEntries(Array.from({ length: n }, (_, i) => [ids[i + 1], { cleared: true, best: 430 }]));
    // old：save.opened が無いころの形
    const old = (o) => { const { opened, ...d } = base; return { ...d, ...o }; };
    const biz = await p.evaluate(async () => (await import('/js/biz.js')).newBiz2(Date.now()));
    const open = () => p.evaluate(async () => { const S = await import('/js/stages.js'); return Object.keys(S.GATES).filter((id) => S.gateOpen(window.__save, id)).join(' '); });
    const see = async (sv, past) => {
      await p.evaluate(([k, v, pk, pv]) => { window.__save = null; localStorage.setItem(k, v); if (pv) localStorage.setItem(pk, pv); else localStorage.removeItem(pk); }, [KEY, JSON.stringify(sv), PAST, past ? JSON.stringify(past) : '']);
      await p.reload();
      await p.waitForFunction(() => window.__save);
      return open();
    };
    const all = await p.evaluate(async () => Object.keys((await import('/js/stages.js')).GATES).filter((id) => !['beasts2', 'wish'].includes(id)).join(' '));
    const vet = old({ stats: { ...base.stats, runs: 300 }, stages: done(22), upperShop: true, biz, coins: 5e6, slot: { pool: 765432100, spins: 90, jp: 2, free: 5, freeBet: 10000 } });
    const slot = () => p.evaluate(async () => { const s = (await import('/js/slot.js')).slotState(); return [s.pool, s.spins, s.jp, s.free].join(' '); });
    const is = (name, got, want) => say(got === want, `画面の解放：${name}`, got === want ? got || 'なし' : { 今: got, 正: want });
    is('新しく始めた', await see(base), '');
    is('古いセーブ（全クリア）', await see(vet), all);
    is('古いセーブ（1 だけクリア。全部開いていたころの人）', await see(old({ stats: { ...base.stats, runs: 9 }, stages: done(1), gates: false })), 'mining exchange train boss auction biz beasts hurry hyper endless');
    is('古いセーブ（順に開くようになってから 3 まで）', await see(old({ stats: { ...base.stats, runs: 9 }, stages: done(3), gates: true })), 'mining exchange train boss auction beasts hurry hyper endless');
    is('転生したばかり（全部開いていたころ）', await see(old({ gates: false, biz, life: { id: 'n', n: 1 } }), { ...vet, biz: null, gates: false, folded: ['a'], next: 'n' }), 'biz');
    await see(vet);
    await p.evaluate(async () => { const R = await import('/js/rebirth.js'); if (!R.rebirth()) throw new Error('転生できない'); });
    is('転生した直後', await open(), 'biz');
    const s0 = await slot();
    say(s0 === '765432100 0 0 0', '転生した直後のスロット（積立・回数・JP・FEVER）', s0);
    await p.evaluate(() => { window.__save.slot.pool = 120000000; });
    // 転生のあと STAGE 2 までクリア → 開き直しても同じ → 前世と合流
    const born = await p.evaluate(() => JSON.parse(JSON.stringify(window.__save)));
    const pastRaw = await p.evaluate((k) => JSON.parse(localStorage.getItem(k)), PAST);
    is('転生のあと 2 までクリア', await see({ ...born, stages: done(2) }, pastRaw), 'mining exchange train boss biz');
    await p.evaluate(async () => { const R = await import('/js/rebirth.js'); if (!R.mergePast()) throw new Error('合流できない'); });
    is('前世と合流', await open(), all);
    const s1 = await slot();
    say(s1 === '120000000 90 2 5', '合流したあとのスロット（積立は今の額）', s1);
    // 百獣：ステージのクリアではなく、どれか 1 体を召喚できるだけの宝石で開く。召喚して使ったあとも開いたまま
    const now6 = { ...base, migrated: { ...base.migrated, opened: true }, stages: done(6), jewels: { ruby: { n: 9, best: 1, ct: 1, have: 9 } } };
    const beasts = async (o) => String((await see({ ...now6, ...o })).split(' ').includes('beasts'));
    is('百獣（6 までクリア・ルビー 9 個）', await beasts({}), 'false');
    is('百獣（ルビー 10 個）', await beasts({ stages: {}, jewels: { ruby: { n: 10, best: 1, ct: 1, have: 10 } } }), 'true');
    is('百獣（動物のいない宝石が 10 個）', await beasts({ stages: {}, jewels: { coal: { n: 10, best: 1, ct: 1, have: 10 } } }), 'false');
    is('百獣（召喚して宝石を使った）', await beasts({ stages: {}, beasts: { ruby: 1 }, jewels: { ruby: { n: 10, best: 1, ct: 1, have: 0 } } }), 'true');
    // あとから足した百獣：全ステージのクリアで現れる。それまでは宝石があっても数にも入らない。召喚してあった人は開いたまま
    const last = await p.evaluate(async () => (await import('/js/stages.js')).STAGES.length);
    const late = async (o) => { const g = (await see({ ...now6, ...o })).split(' ').includes('beasts2'); return p.evaluate(async (g) => `${g} ${(await import('/js/stages.js')).beastIds(window.__save).length}`, g); };
    is('あとの百獣（最後のステージの手前まで・サンゴ 10 個）', await late({ stages: done(last - 1), jewels: { coral: { n: 10, best: 1, ct: 1, have: 10 } } }), 'false 7');
    is('あとの百獣（全ステージ）', await late({ stages: done(last), jewels: { coral: { n: 10, best: 1, ct: 1, have: 10 } } }), 'true 11');
    is('あとの百獣（クリア前に召喚してあった）', await late({ stages: done(6), beasts: { coral: 2 } }), 'true 11');
    // スロットの不正モード：料金は 1 度だけ、賭け金は固定、JP で終わる。フィーバーの残りがある間は始められない
    is('スロットの不正モード', await p.evaluate(async () => {
      const U = await import('/js/slot.js'), C = await import('/js/slot-core.js'), s = window.__save, q = (x) => document.querySelector(x), wait = (t) => new Promise((r) => setTimeout(r, t)), out = [];
      s.coins = 1e9;
      s.slot = { pool: 2e8, bet: 1, free: 2, freeBet: 1e6 };
      U.showSlot(() => {});
      out.push(q('#slrig').disabled);
      s.slot.free = 0;
      U.showSlot(() => {});
      q('#slrig').click();
      await wait(500);
      const b = q('[data-sact]');
      b.click(); b.click();
      out.push(1e9 - s.coins === C.rigFee(2e8, 1e5), s.slot.rig, [...document.querySelectorAll('.sl-bet')].every((x) => x.disabled));
      const r = Math.random;
      Math.random = () => 0.9999;
      q('#slgo').click();
      Math.random = r;
      out.push(s.slot.jp, s.slot.rig, s.coins < 1e9);
      return out.join(' ');
    }), 'true true 100000 true 1 0 true');
    // まとめて掘る・まとめて磨く：回数・確定の秘石・原石と宝石の数が合うか
    is('まとめて掘る・磨く', await p.evaluate(async () => {
      const D = await import('/js/data.js'), A = await import('/js/atelier.js'), s = window.__save, bad = [];
      for (const b of D.GACHA_BULK) {
        const g = D.gachaBulk(b), n = g.reduce((a, x) => a + x.count, 0), ur = (g.find((x) => x.rank === 'UR') || {}).count;
        if (n !== b.n || !(ur >= b.ur)) bad.push(`×${b.n} 回数 ${n} 秘石 ${ur}`);
      }
      for (const n of [1, 2, 7, 5000, 1140000, 114000000]) {
        s.jewels = {};
        s.rough.shard = n + 3;
        const was = s.stats.polished || 0, r = A.polishMany('shard', n), J = Object.values(s.jewels), sum = (k) => J.reduce((a, x) => a + x[k], 0);
        const got = [r.reduce((a, x) => a + x.count, 0), sum('n'), sum('have'), s.stats.polished - was, s.rough.shard - 3];
        if (got.join() !== [n, n, n, n, 0].join() || J.some((x) => !(x.best >= 0 && x.best <= 1 && x.ct >= A.ROUGH.shard.ct[0] && x.ct <= A.ROUGH.shard.ct[1]))) bad.push(`${n} 個 ${got}`);
      }
      return bad.join(' ／ ');
    }), '');
    // 百獣の値段：50 レベルごとに 2 倍。1 つずつでもまとめてでも、減る宝石の数は同じ。使った数は転生の合流で戻る
    await see({ ...now6, beasts: {}, jewels: { ruby: { n: 1, best: 1, ct: 1, have: 545 } } });
    is('百獣の値段（宝石 545 個）', await p.evaluate(async () => {
      const B = await import('/js/beasts.js'), R = await import('/js/rebirth.js'), s = window.__save, up = [];
      while (B.raiseBeast('ruby')) up.push(s.beasts.ruby);
      const back = R.mergeLives({ migrated: { beastCost: true }, beasts: { ruby: 3 }, jewels: {} }, s);
      return `Lv${s.beasts.ruby} 残り ${s.jewels.ruby.have} 押した回数 ${up.length} 合流 Lv${back.beasts.ruby} ${back.jewels.ruby.have}`;
    }), 'Lv52 残り 5 押した回数 32 合流 Lv3 545');
    // どのレベルも 10 個だったころの百獣は、使った宝石の数から 1 回だけ数え直す
    const { beastCost, ...oldMig } = now6.migrated;
    const recount = () => p.evaluate(() => { const s = window.__save; return ['ruby', 'garnet', 'coral'].map((id) => `Lv${s.beasts[id]}+${s.jewels[id].have}`).join(' '); });
    await see({ ...now6, migrated: oldMig, beasts: { ruby: 395, garnet: 50, coral: 1 }, jewels: Object.fromEntries(['ruby', 'garnet', 'coral'].map((id) => [id, { n: 1, best: 1, ct: 1, have: 7 }])) });
    is('百獣の数え直し', await recount(), 'Lv155+57 Lv50+7 Lv1+7');
    await p.reload(); await p.waitForFunction(() => window.__save);
    is('百獣の数え直し（開き直しても同じ）', await recount(), 'Lv155+57 Lv50+7 Lv1+7');
    // ジュエルの解放：宝石を持っていれば使える。覚醒に使ったジェムダストは 1 度だけ戻る。NEW は新しく使えるようになったものだけ
    const news = () => p.evaluate(async () => {
      (await import('/js/ui.js')).showCharSelect();
      const D = await import('/js/data.js');
      return [...document.querySelectorAll('.char-cell')].map((c, i) => (c.querySelector('.mn-badge') ? D.CHAR_IDS[i] : '')).filter(Boolean).join(' ');
    });
    const { chars, ...seen0 } = base.seen;
    const was = { ...base, seen: seen0, stats: { ...base.stats, runs: 9 }, dust: 7, awaken: { ruby: 3, amber: 5 }, unlocked: { ...base.unlocked, amber: true }, achievements: { awaken3: true }, jewels: { opal: { n: 1, best: 0, ct: 1, have: 0 }, coal: { n: 3, best: 0, ct: 1, have: 3 } } };
    const state = () => p.evaluate(async () => { const s = window.__save; return [s.dust, 'awaken' in s, Object.keys(s.unlocked).filter((k) => s.unlocked[k]).join('+'), (await import('/js/artifacts.js')).unlockedArtifacts().join('+')].join(' '); });
    await see(was);
    is('覚醒の返還と、持っている宝石のジュエル', await state(), '247 false ruby+sapphire+garnet+amber+opal crown');
    is('NEW（印ができる前から使えたものには付かない）', await news(), 'opal');
    await p.locator('.char-cell .mn-badge').click();
    is('NEW（押したあと）', await news(), '');
    await p.reload();
    await p.waitForFunction(() => window.__save);
    is('開き直したあとの返還', await state(), '247 false ruby+sapphire+garnet+amber+opal crown');
    is('NEW（開き直したあと）', await news(), '');
    const got = await p.evaluate(async () => {
      const A = await import('/js/atelier.js'), s = window.__save;
      s.rough.shard = 5;
      return [A.applyPolish('shard', 'emerald', 1, 1).opened, A.applyPolish('shard', 'emerald', 1, 1).opened, A.applyPolish('shard', 'coal', 1, 1).opened, !!s.unlocked.emerald, !!s.unlocked.coal].join(' ');
    });
    is('研磨で開くジュエル', got, 'true false false true false');
    is('NEW（研磨で開いたもの）', await news(), 'emerald');
    // 前世（印ができる前）と合わせたとき、前世で使えたものに NEW を付けない
    await see({ ...base, migrated: { opened: true, charSeen: true }, unlocked: { ...base.unlocked, kyanite: true }, life: { id: 'n', n: 1 } }, { ...was, folded: ['a'], next: 'n' });
    await p.evaluate(async () => { const R = await import('/js/rebirth.js'); if (!R.mergePast()) throw new Error('合流できない'); });
    await p.reload();
    await p.waitForFunction(() => window.__save);
    is('合流したあとの返還とジュエル', await state(), '247 false ruby+sapphire+garnet+amber+kyanite+opal crown');
    is('NEW（合流したあと）', await news(), 'opal kyanite');
    // 秘宝の NEW：印ができる前から開いていたものと、前世で開いていたものには付けない。押すと消える
    const arts = () => p.evaluate(async () => { const A = await import('/js/artifacts.js'); return A.ARTIFACTS.filter((a) => A.artNew(a.id)).map((a) => a.id).join(' '); });
    const { arts: _a, ...seen1 } = base.seen;
    const before = { ...base, seen: seen1, migrated: { ...base.migrated }, achievements: { clear2: true } };
    await see(before);
    is('秘宝の NEW（印ができる前から開いていた）', await arts(), '');
    await p.evaluate(async () => { window.__save.achievements.clear3 = true; window.__save.achievements.heal300 = true; (await import('/js/artifacts.js')).artSeen('grail'); });
    is('秘宝の NEW（新しく開いたもの。1 つ押した）', await arts(), 'hope');
    await see({ ...base, migrated: { ...base.migrated, artSeen: true, opened: true }, achievements: { clear4: true }, life: { id: 'n', n: 1 } }, { ...before, folded: ['a'], next: 'n' });
    await p.evaluate(async () => { const R = await import('/js/rebirth.js'); if (!R.mergePast()) throw new Error('合流できない'); });
    is('秘宝の NEW（合流したあと）', await arts(), 'loupe');
    // 上位工房の値下げ：前の値段で払っていたら差額を 1 度だけ返す。前世の側で払っていたら合流のときに返す
    const purse = () => p.evaluate(() => { const s = window.__save; return [s.coins, s.shopPaid.upper, s.philosPaid || 0].join(' '); });
    const again = async () => { await p.reload(); await p.waitForFunction(() => window.__save); return purse(); };
    const { philosPaid, ...plain } = base;
    const dear = { ...plain, coins: 10, upgrades2: { chestAuto: 1, charmLb: 1 }, shopPaid: { front: 0, upper: 5060000 }, unlocked: { ...base.unlocked, philos: true } };
    const cheap = { ...plain, coins: 10, upgrades2: { chestAuto: 1 }, shopPaid: { front: 0, upper: 300000 }, unlocked: { ...base.unlocked, philos: true }, philosPaid: 1000000 };
    await see(dear);
    is('値下げの返金（前の値段で買った）', await purse(), '13700010 360000 1000000');
    is('値下げの返金（開き直したあと）', await again(), '13700010 360000 1000000');
    await see(cheap);
    is('値下げの返金（今の値段で買った）', await purse(), '10 300000 1000000');
    await see({ ...plain, coins: 5 });
    is('値下げの返金（買っていない）', await purse(), '5 0 0');
    const join = async (now, past) => {
      await see({ ...now, life: { id: 'n', n: 1 } }, { ...past, folded: ['a'], next: 'n' });
      await p.evaluate(async () => { const R = await import('/js/rebirth.js'); if (!R.mergePast()) throw new Error('合流できない'); });
      return again();
    };
    is('値下げの返金（前世で買った）', await join({ ...plain, coins: 5 }, dear), '13700015 360000 1000000');
    is('値下げの返金（どちらでも買った。今の分は全部戻る）', await join(cheap, dear), '15000020 360000 1000000');
    is('値下げの返金（今の人生だけで買った）', await join(cheap, { ...plain, coins: 5 }), '300015 0 1000000');
    // 採掘の極意を 2 つに分けた：6 段階目からは採掘の奥義になり、払った額は変わらず、返金も起きない。前世の側にあるものも同じ
    const mine = () => p.evaluate(() => { const s = window.__save, u = s.upgrades2; return [u.mine100, u.mine10m, s.coins, s.shopPaid.upper].join(' '); });
    const dig = { ...plain, coins: 5, upgrades2: { chestAuto: 1, mine100: 7 }, shopPaid: { front: 0, upper: 33333630000 } };
    await see(dig);
    is('採掘の極意の引き継ぎ', await mine(), '5 2 5 33333630000');
    await again();
    is('採掘の極意の引き継ぎ（開き直したあと）', await mine(), '5 2 5 33333630000');
    await join({ ...plain, coins: 5, minePick: [1, 10] }, dig);
    is('採掘の極意の引き継ぎ（前世で買った）', await mine(), '5 2 10 33333630000');
    await p.context().close();
  };

  // 起動のたびに返金されないか（払った額が大きいだけのセーブ）
  const refund = async () => {
    const p = await page('');
    const put = (over) => p.evaluate(async (over) => {
      const { UPPER_SHOP, ACHIEVEMENTS } = await import('/js/data.js'), s = window.__save;
      s.coins = 1000;
      // 全部上げたときの実績の報酬が、測っている間に入らないように
      for (const a of ACHIEVEMENTS) s.achievements[a.id] = true;
      for (const it of UPPER_SHOP) s.upgrades2[it.id] = over && it.id === 'mine100' ? 1 : it.max;
      s.shopPaid = { front: 0, upper: UPPER_SHOP.reduce((a, it) => a + it.cost.slice(0, s.upgrades2[it.id]).reduce((x, y) => x + y, 0), 0) + over };
      (await import('/js/save.js')).persist();
    }, over);
    const boot = async () => { await p.reload(); await p.waitForFunction(() => window.__save); return p.evaluate(() => window.__save.coins); };
    await put(0);
    const now = [await boot(), await boot(), await boot()];
    await put(4700000);
    const old = [await boot(), await boot()];
    say(now.every((v) => v === 1000), '起動のたびに返金されない（上位工房を全部上げたセーブ）', now);
    say(old.every((v) => v === 4701000), '値下げの前に買ったセーブには 1 度だけ返る', old);
    await p.context().close();
  };

  return [
    saves, biz, gates, refund,
  ];
};
