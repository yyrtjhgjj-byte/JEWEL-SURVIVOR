// 文字の折り返しチェック：画面を一通り開き、「最後の行が 1〜2 文字だけ」になっている箇所と、
// ボタンの文字が上下（左右）に見切れている箇所を一覧にする
// 使い方：NODE_PATH=/opt/node22/lib/node_modules node tools/test/wrap.js
// 画面は iPhone SE（375×667）・13 mini（375×812）・13（390×844）・Pro Max（430×932）で確認する。
const { chromium, devices } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123';
const SIZES = (process.env.SIZES || '375x667,375x812,390x844,430x932').split(',').map((s) => s.split('x').map(Number));

// ページ内で実行：折り返しの悪い要素を探す
function findOrphans(label) {
  const out = [];
  const isBlock = (el) => {
    const d = getComputedStyle(el).display;
    return d !== 'inline' && d !== 'contents';
  };
  const blockOf = (node) => {
    let el = node.parentElement;
    while (el && !isBlock(el)) el = el.parentElement;
    return el;
  };
  // 見えている要素ごとに、配下の文字（ブロックの中にある分だけ）を集める
  const groups = new Map();
  const walker = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.data.trim()) continue;
    const b = blockOf(n);
    if (!b || !b.offsetParent || b.closest('#hud')) continue;
    if (b.closest('.ztext, .zevo, .lore, .gd-lore, .gd-fr, .gd-trivia, .gd-desc, .hp-part p, .hp-row span, .hp-steps li, .hp-lead, .hl-step p, .howto-elems')) continue; // 図鑑・ジュエル選択の長い説明文は、ふつうの折り返しでよい（ユーザーの判断）
    // 傾けた帯（図鑑のボスのリボン）は、文字の位置が斜めにずれて折り返しに見えるので数えない
    if (b.closest('.mon-rib')) continue;
    if (!groups.has(b)) groups.set(b, []);
    groups.get(b).push(n);
  }
  const r = document.createRange();
  for (const [el, nodes] of groups) {
    const lines = [];
    for (const n of nodes) {
      for (let i = 0; i < n.data.length; i++) {
        const ch = n.data[i];
        if (/\s/.test(ch)) continue;
        r.setStart(n, i); r.setEnd(n, i + 1);
        const rc = r.getBoundingClientRect();
        if (!rc.width && !rc.height) continue;
        const cy = rc.top + rc.height / 2;
        let line = lines.find((l) => Math.abs(l.cy - cy) < rc.height * 0.45);
        if (!line) { line = { cy, s: '' }; lines.push(line); }
        line.s += ch;
      }
    }
    if (lines.length < 2) continue;
    lines.sort((a, b) => a.cy - b.cy);
    const last = lines[lines.length - 1].s;
    if (last.length <= 2) {
      const text = lines.map((l) => l.s).join(' / ');
      out.push(`${label} | .${[...el.classList].join('.') || el.tagName} | ${text}`);
    }
  }
  return out;
}

// ページ内で実行：ボタンの中の文字がボタンの枠からはみ出して見切れていないか
function findClipped(label) {
  const out = [];
  const r = document.createRange();
  for (const b of document.querySelectorAll('#app button, #app .btn')) {
    // 経営の地図のピンは、名前と数の印をわざと外に出している
    if (!b.offsetParent || b.closest('#hud') || b.classList.contains('bzpin')) continue;
    const br = b.getBoundingClientRect();
    if (!br.width || !br.height) continue;
    const walker = document.createTreeWalker(b, NodeFilter.SHOW_TEXT);
    let bad = '';
    for (let n = walker.nextNode(); n && !bad; n = walker.nextNode()) {
      if (!n.data.trim()) continue;
      r.selectNodeContents(n);
      for (const rc of r.getClientRects()) {
        if (!rc.width) continue;
        // 文字の上下 2px 以上、左右 1px 以上が枠の外に出ていたら見切れ
        if (rc.top < br.top - 2 || rc.bottom > br.bottom + 2 || rc.left < br.left - 1 || rc.right > br.right + 1) { bad = n.data.trim(); break; }
      }
    }
    if (bad) out.push(`${label} | CLIP button.${[...b.classList].join('.')}${b.id ? '#' + b.id : ''} h=${Math.round(br.height)} | ${bad}`);
  }
  return out;
}

async function fullSave(p) {
  await p.evaluate(async () => {
    const D = await import('/js/data.js');
    const A = await import('/js/artifacts.js');
    const S = await import('/js/stages.js');
    const all = (ids) => Object.fromEntries(ids.map((id) => [id, true]));
    const B = await import('/js/biz.js');
    const sv = JSON.parse(localStorage.getItem('jewel-survivor-save-v1') || '{}');
    sv.coins = 999999;
    // 経営：鉱山 12・直営店 3 の会社。名石（磨いた石と原石）・宝物庫・来客・留守中のまとめが出る状態
    const now = Date.now(), st = B.newBiz2(now - 6 * 3600e3);
    st.rank = 4; st.stars = 12; st.starBest = 12; st.cash = 1e15; st.total = 2e14; st.run = 5e13;
    for (const id of B.MINE_IDS.slice(0, 12)) { B.openMine(st, id, B.partners(st, id)[0].fac, now - 6 * 3600e3); B.levelUp(st, id, 60); }
    for (const id of B.SHOP_IDS.slice(0, 3)) B.buyShop(st, id);
    B.catchUp(st, now - 3600e3);
    st.vault.push({ id: 9001, gem: 'tourmaline', mine: 'batalha', ct: 3.21, g: 4, name: 'サン・ジョゼ・ダ・バターリャの夜明け', t: now }, { id: 9002, gem: 'alexandrite', mine: 'minas', ct: 2.4, g: 3, name: 'ミナスジェライスの瞳', t: now });
    st.finds.push({ id: 9003, gem: 'diamond', mine: 'jwaneng', ct: 4.2, g: 4, name: 'ジュワネングの王冠', t: now }, { id: 9004, gem: 'tourmaline', mine: 'batalha', raw: 18.4, name: 'サン・ジョゼ・ダ・バターリャの女王', t: now });
    st.vip = { id: 9005, shop: B.SHOP_IDS[1], kind: 'collector', gem: 'ruby', budget: 2.5, t: now, until: now + 8 * 3600e3, seen: false };
    st.away = B.awayMark(st, now - 5 * 3600e3);
    sv.biz = st;
    sv.unlocked = all(D.CHAR_IDS);
    sv.seen = { weapons: all(D.WEAPON_IDS), passives: all(D.PASSIVE_IDS), enemies: all(Object.keys(D.ENEMIES)), evos: all(D.WEAPON_IDS) };
    sv.achievements = Object.fromEntries(D.ACHIEVEMENTS.map((a) => [a.id, Date.now()]));
    sv.stages = Object.fromEntries(S.STAGES.map((s) => [s.id, { cleared: true, heat: 5, best: 600 }]));
    sv.rough = { shard: 9, rough: 9, large: 9, mystic: 9 };
    sv.dust = 999;
    sv.jewels = Object.fromEntries(Object.keys(D.GEMS).map((id) => [id, { n: 30, best: 4, ct: 5.2 }]));
    sv.login = { last: ((d) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`)(new Date()), days: 1 }; // ui.js の todayStr と同じ形式
    localStorage.setItem('jewel-survivor-save-v1', JSON.stringify(sv));
  });
}

(async () => {
  const b = await chromium.launch();
  const found = new Set();
  const errs = [];
  // 画面の大きさ × セーブ（新規・進んだもの）を、PAR 個ずつ同時に回す
  const jobs = SIZES.flatMap(([W, H]) => ['full', 'fresh'].map((mode) => [W, H, mode]));
  const run = async ([W, H, mode]) => {
    {
      const ctx = await b.newContext({ ...devices['iPhone 13'], viewport: { width: W, height: H } });
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errs.push(e.message));
      const check = async (label) => {
        await p.waitForTimeout(350);
        for (const s of await p.evaluate(findOrphans, `${W} ${mode} ${label}`)) found.add(s.replace(/^\d+ \w+ /, `[${W}x${H}] `));
        for (const s of await p.evaluate(findClipped, `${W} ${mode} ${label}`)) found.add(s.replace(/^\d+ \w+ /, `[${W}x${H}] `));
      };
      const clickAll = async (sel, label) => {
        const n = await p.$$eval(sel, (e) => e.length);
        for (let i = 0; i < n; i++) { await p.$$eval(sel, (e, i) => e[i].click(), i); await check(`${label}#${i}`); }
      };
      // 鍵のかかった項目を押したときはハブのまま。ハブの ‹ はホームへ行くので、そこでは押さない
      const back = async () => { await p.evaluate(() => document.querySelector('.screen:not(.hub-screen) #back')?.click()); await p.waitForTimeout(250); };
      await p.goto(BASE + '/');
      if (mode === 'full') { await fullSave(p); await p.goto(BASE + '/'); }
      await p.waitForTimeout(1200);
      await check('login');
      await p.evaluate(() => document.querySelector('#lok')?.click());
      await check('title');
      await p.click('#t-play'); await clickAll('.char-cell', 'select');
      await p.evaluate(() => document.querySelector('.char-cell:not(.locked)')?.click());
      await p.click('#go'); await check('stage');
      if (mode === 'full') { await p.evaluate(() => document.querySelector('#stg-opt-btn')?.click()); await p.waitForTimeout(300); await check('stage-opts'); await p.evaluate(() => document.querySelector('#artsel')?.click()); await check('art-pick'); await p.evaluate(() => document.querySelector('#anone')?.click()); await p.evaluate(() => document.querySelector('.sht-over [data-close]')?.click()); await p.waitForTimeout(300); }
      await back(); await back();
      // 下のメニューから各カテゴリのハブへ（menu.js）
      const nav = async (c) => { await p.click('#nav-' + c); await p.waitForTimeout(250); };
      await nav('power'); await check('hub-power');
      await p.click('#h-workshop'); await check('shop'); await back();
      if (await p.$('#h-masterworks:not(.locked)')) { await p.click('#h-masterworks'); await check('upper-shop'); await back(); }
      await nav('jewel'); await check('hub-jewel');
      await p.click('#h-polish'); await check('polish'); await back();
      await p.click('#h-auction'); await check('auction'); await clickAll('.tabs.sub button', 'auction-tab'); await back();
      await p.click('#h-beasts'); await check('beasts'); await back();
      await p.click('#h-collection'); await check('collection');
      // コレクションの詳細（閉じるボタンがパネルの中にある）
      const cells = await p.$$eval('.coll-cell', (e) => e.length);
      for (let i = 0; i < cells; i += mode === 'full' ? 1 : 7) {
        await p.$$eval('.coll-cell', (e, i) => e[i].click(), i);
        await check('gem-detail#' + i);
        await p.evaluate(() => document.querySelector('.at-over')?.remove());
      }
      await back();
      await p.click('#h-mining'); await check('gacha');
      if (await p.$('#gex')) { await p.click('#gex'); await check('exchange'); await p.evaluate(() => document.querySelector('#xok, #xd')?.click()); }
      await back();
      // 経営（留守中のまとめ → 3 つのタブ → 地図の印とシート）
      await nav('biz'); await check('biz-away');
      await p.evaluate(() => document.querySelector('.sht-over [data-close]')?.click()); await p.waitForTimeout(300);
      await check('biz');
      for (const t of ['net', 'ipo', 'mines']) { await p.evaluate((t) => document.querySelector(`.bx-tabs [data-tab="${t}"]`)?.click(), t); await check('biz-' + t); }
      for (const [k, sel] of [['find', '.bx-pin:not(.vip)'], ['vip', '.bx-pin.vip'], ['partner', '.bx-fac']]) {
        await p.evaluate((sel) => document.querySelector(sel)?.click(), sel);
        await p.waitForTimeout(300); await check('biz-sheet-' + k);
        await p.evaluate(() => document.querySelector('.sht-over [data-close]')?.click()); await p.waitForTimeout(300);
      }
      await nav('archive'); await check('hub-archive');
      await p.click('#h-library'); await clickAll('.tabs button', 'zukan'); await back();
      await p.click('#h-records'); await check('records'); await back();
      await p.click('#h-jukebox'); await check('jukebox'); await back();
      await nav('more'); await check('hub-more');
      await p.click('#h-settings'); await check('settings'); await back();
      await nav('home');
      // 遊び方：一覧と各項目
      await p.click('#t-howto'); await check('howto');
      for (const id of await p.$$eval('[data-topic]', (bs) => bs.map((b) => b.dataset.topic))) {
        await p.click(`[data-topic="${id}"]`); await check('howto-' + id); await p.click('#back');
      }
      await back();
      // ヘルプ（? の重ね画面）
      await nav('power'); await p.click('.help-btn'); await check('help-power'); await p.click('#hx');

      // ラン中の画面
      await p.goto(BASE + '/?auto=ruby&god&build=ruby,sapphire,garnet,amber');
      await p.waitForTimeout(1500);
      const r = await p.evaluate(async () => {
        const D = await import('/js/data.js');
        const UI = await import('/js/ui.js');
        const g = window.__game;
        return { w: D.WEAPON_IDS, p: D.PASSIVE_IDS, ach: D.ACHIEVEMENTS.map((a) => a.id), ui: !!UI };
      });
      // レベルアップの全カード（新規・強化・進化）
      const chunks = [];
      for (const id of r.w) chunks.push([{ type: 'wnew', id }], [{ type: 'evo', id }]);
      for (const id of r.p) chunks.push([{ type: 'pnew', id }]);
      for (let i = 0; i < chunks.length; i += 3) {
        const cs = chunks.slice(i, i + 3).flat();
        await p.evaluate((cs) => {
          const g = window.__game;
          const org = g.rollChoices.bind(g);
          g.rollChoices = () => { g.rollChoices = org; return [...cs, { type: 'heal25' }]; };
          g.modalQueue.push({ type: 'level' });
        }, cs);
        await p.waitForTimeout(700);
        await check('level');
        await p.evaluate(() => { document.querySelector('.lvl-screen')?.remove(); window.__game.state = 'play'; });
      }
      // 進化の演出
      for (const id of r.w) {
        await p.evaluate(async (id) => { const UI = await import('/js/ui.js'); window.__game.state = 'modal'; UI.evolveScene({ id }, () => {}); }, id);
        await check('evo ' + id);
        await p.evaluate(() => document.querySelector('.evo-screen')?.remove());
      }
      // 実績の通知・バナー
      await p.evaluate(async () => {
        const D = await import('/js/data.js'); const UI = await import('/js/ui.js');
        for (const a of D.ACHIEVEMENTS) UI.toast(a.name, UI.achGain(a).join(' ／ ') || a.t);
      });
      await check('toast');
      // ポーズとリザルト
      await p.evaluate(() => { window.__game.state = 'play'; document.querySelector('#pausebtn')?.click(); });
      await check('pause');
      await ctx.close();
    }
  };
  await Promise.all([...Array(+process.env.PAR || 4)].map(async () => { while (jobs.length) await run(jobs.shift()); }));
  console.log([...found].sort().join('\n') || 'no orphans');
  console.log('ERRORS', errs.length, errs.slice(0, 5).join('\n'));
  await b.close();
})();
