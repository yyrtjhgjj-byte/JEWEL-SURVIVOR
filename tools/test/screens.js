// 画面の見た目：全部の画面・シート・ラン中の画面を開き、文字の切れ・はみ出し・重なり・1〜2 文字だけの行・単語の途中の折れ・横に動く画面を拾う
//@ on: css/style.css index.html js/ui.js js/*-ui.js js/menu.js js/gear.js js/howto.js js/gem-spec.js js/slot.js js/legends.js js/rebirth.js js/jukebox.js js/tips.js
//@ sec: 60
// 使い方：node tools/test/screens.js [画面の名前,…（省くと全部）]   SIZES=375x647+20,375x600,390x844+47,430x932+59・OUT=フォルダ で画像も残す
// 大きさは 幅x高さ+ステータスバー。既定の 375x647+20 は、ホームボタンのある iPhone で、ホーム画面に追加したアプリを開いたとき（高さ 667 のうち使えるのは 647、上の 20 にステータスバーが重なる）
const fs = require('fs'), path = require('path');
const { launch, open, pool, tally } = require('../lib.js');

const js = (m, f, ...a) => `(async()=>{(await import('/js/${m}.js')).${f}(${a.map((x) => JSON.stringify(x)).join(',')});})()`;
const hub = (h, id) => `(async()=>{(await import('/js/menu.js')).showHub('${h}');document.querySelector('#h-${id}').click();})()`;
const then = (first, sel) => `(async()=>{await ${first};await new Promise((r)=>setTimeout(r,400));document.querySelector('${sel}').click();})()`;
const home = (id) => `(async()=>{window.__save.homeBag=['${id}'];(await import('/js/ui.js')).showTitle();})()`;
const BIZ = `(async()=>{(await import('/js/ui.js')).showTitle();document.querySelector('#mnav [data-c="biz"]').click();await new Promise((r)=>setTimeout(r,400));document.querySelector('.sht-over [data-close]')?.click();await new Promise((r)=>setTimeout(r,300));})()`;
const MINE = `(async()=>{Object.assign(window.__save.upgrades2,{mine100:5,mine10m:4});(await import('/js/ui.js')).showGacha();})()`;
const BACK = `document.querySelector('.screen:not(.hub-screen) #back')?.click()`;

// 画面：名前・開き方・その中で 1 つずつ押すもの [セレクター, 押したあとに閉じる]。taps.js も使う
const SCREENS = [
  ['home', home('ruby')],
  ['hub-power', js('menu', 'showHub', 'power')], ['hub-jewel', js('menu', 'showHub', 'jewel')], ['hub-archive', js('menu', 'showHub', 'archive')], ['hub-more', js('menu', 'showHub', 'more')],
  ['shop', js('ui', 'showShop', false)], ['upper', js('ui', 'showShop', true)], ['exchange', hub('jewel', 'exchange')], ['polish', js('atelier-ui', 'showAtelier', 'polish')], ['mining', hub('jewel', 'mining')], ['mining-all', then(MINE, '#gmore')], ['mining-pick', then(MINE, '#gpick')],
  ['auction', js('atelier-ui', 'showAtelier', 'auction'), ['.tabs.sub button']],
  ['collection', js('atelier-ui', 'showAtelier', 'collection'), ['.coll-cell:not(.none)', `document.querySelector('.at-over')?.remove()`]],
  ['beasts', js('atelier-ui', 'showAtelier', 'beasts')], ['slot', hub('jewel', 'slot')], ['legends', hub('jewel', 'legends')],
  ['library', hub('archive', 'library'), ['.tabs button']], ['records', js('ui', 'showZukan', 'trophy')], ['rank', hub('archive', 'rank')], ['jukebox', hub('archive', 'jukebox')], ['settings', hub('more', 'settings')], ['rebirth', hub('more', 'rebirth')],
  ['gear', js('gear', 'showGear')], ['gear-list', js('gear', 'showGearList', 'ring')], ['gear-well', js('gear', 'showGearList', '')], ['biz', BIZ, ['.bx-tabs [data-tab]']],
  ['select', js('ui', 'showCharSelect'), ['.char-cell']], ['stage', js('ui', 'showStageSelect')],
  ['howto', `(async()=>{(await import('/js/ui.js')).showTitle();document.querySelector('#t-howto').click();})()`, ['[data-topic]', BACK]], ['help', js('ui', 'openHelp', '@jewel')],
];
// 上の画面から開くもの・上の画面の違う様子
const MORE = [
  ['home-alexandrite', home('alexandrite')], ['home-rhodochrosite', home('rhodochrosite')],
  ['home-philos', `(async()=>{const s=window.__save;s.unlocked.philos=true;s.selected='philos';(await import('/js/ui.js')).showTitle();s.selected='ruby';})()`],
  ['whelp', then(home('ruby'), '.th-whelp')], ['whelp-food', then(then(home('ruby'), '.th-whelp'), '#whfeed')], ['whelp-trick', then(then(home('ruby'), '.th-whelp'), '[data-slot]')],
  ['call', `(async()=>{window.__save.stages.puchai.heat=99999;(await import('/js/call-ui.js')).showCall('puchai');})()`],
  ['shop-sheet', then(js('ui', 'showShop', false), '.lrow')], ['ach-sheet', then(js('ui', 'showZukan', 'trophy'), '.arow')], ['gear-sheet', then(js('gear', 'showGear'), '#gwsum')], ['gear-wish', then(js('gear', 'showGear'), '#gwwish')], ['gear-sets', then(js('gear', 'showGear'), '#gwsets')], ['gear-auto', then(then(js('gear', 'showGear'), '#gwsets'), '[data-auto]')], ['gear-help', js('ui', 'openHelp', 'accessory')],
  ['auction-after', `(async()=>{(await import('/js/atelier-ui.js')).showAtelier('auction');for(let i=0;i<2;i++){await new Promise((r)=>setTimeout(r,300));document.querySelector('#auc-pass')?.click();}})()`],
  ['biz-find', then(BIZ, '.bx-pin:not(.vip)')], ['biz-vip', then(BIZ, '.bx-pin.vip')], ['biz-partner', then(then(BIZ, '.bx-tabs [data-tab="mines"]'), '.bx-fac')],
  ['stage-options', then(js('ui', 'showStageSelect'), '#stg-opt-btn')], ['stage-stg', then(`(async()=>{const s=window.__save;s.intended=s.intendedBoss=s.intendedStg=true;s.stages.patmos={cleared:true};s.selectedStage='patmos';s.intendedRec={patmos:{cleared:true,fast:420,boss:true,stg:true}};(await import('/js/ui.js')).showStageSelect();setTimeout(()=>{s.intended=s.intendedStg=false;},1500);})()`, '#stg-opt-btn')], ['stage-intended', then(`(async()=>{window.__save.intended=window.__save.intendedBoss=true;window.__save.intendedRec={wastes:{cleared:true,best:420,boss:true}};(await import('/js/ui.js')).showStageSelect();setTimeout(()=>{window.__save.intended=false;},1500);})()`, '#stg-opt-btn')],
  ['artifact-pick', then(then(js('ui', 'showStageSelect'), '#stg-opt-btn'), '#artsel')],
];
// はじめて遊ぶ人の画面
const FRESH = [['login', '0'], ['title', `document.querySelector('#lok')?.click()`], ['select', js('ui', 'showCharSelect')], ['stage', js('ui', 'showStageSelect')], ['hub-power', js('menu', 'showHub', 'power')], ['hub-jewel', js('menu', 'showHub', 'jewel')], ['hub-archive', js('menu', 'showHub', 'archive')]];

// ページの中で動く：いま見えている画面の悪いところ
const probe = () => {
  // 出てくる途中の動きは、終わったことにして見る
  for (const a of document.getAnimations()) if (a.effect && a.effect.getComputedTiming().iterations !== Infinity) try { a.finish(); } catch { /* 終わりのない動き */ }
  const out = [], vw = innerWidth, css = (e) => getComputedStyle(e), box = (e) => e.getBoundingClientRect();
  const vis = (e) => { const r = box(e), c = css(e); return r.width > 0 && r.height > 0 && c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > 0.05; };
  const name = (e) => `${e.id ? '#' + e.id : ''}.${[...e.classList].slice(0, 3).join('.') || e.tagName} 「${(e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24)}」`;
  const over = (a, b, m) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > m && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > m;
  // 1 行で … になってよいもの（押すと全部読める、一覧の行の名前と説明・宝物庫のマス）
  const ALLOW = '.lr-name,.lr-val,.ar-name,.ar-t,.hc-f,.sht-sub,.zrow *,.mn-jp,.chip,.lchips *,.bx-vitem span,.st-fold:not(.sel) .st-name,.st-fold:not(.sel) .st-name *';
  for (const e of document.querySelectorAll('#screens *, #mnav *')) {
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) || !vis(e)) continue;
    const c = css(e), r = box(e), cut = c.overflow !== 'visible' || c.overflowX !== 'visible' || c.textOverflow === 'ellipsis' || c.webkitLineClamp !== 'none';
    if (cut && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2) && !e.matches(ALLOW) && !/auto|scroll/.test(c.overflowY + c.overflowX)) out.push(`文字が切れる ${name(e)}`);
    let side = false;
    for (let a = e.parentElement; a && !side; a = a.parentElement) side = /auto|scroll/.test(css(a).overflowX);
    if (!side && (r.right > vw + 1 || r.left < -1) && r.width < vw * 1.5) out.push(`画面の外へ出る ${name(e)}`);
  }
  // 行ごとの字：塊（ブロック）ごとに、中の文字を高さで行に分ける
  const LONG = '.ztext, .zevo, .lore, .gd-lore, .gd-fr, .gd-trivia, .gd-desc, .hp-part p, .hp-row span, .hp-steps li, .hp-lead, .hl-step p, .howto-elems, .mon-rib, #hud';
  const kind = (c) => (/[゠-ヿㇰ-ㇿ]/.test(c) ? 'カ' : /[一-鿿々]/.test(c) ? '漢' : /[A-Za-z0-9,.%+]/.test(c) ? '英' : '');
  const rg = document.createRange(), blocks = new Map(), walk = document.createTreeWalker(document.getElementById('app'), NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.data.trim() || !n.parentElement || n.parentElement.closest('#toasts')) continue;
    let b = n.parentElement;
    while (b && /^(inline|contents)$/.test(css(b).display)) b = b.parentElement;
    if (!b || !b.offsetParent) continue;
    if (!blocks.has(b)) blocks.set(b, []);
    blocks.get(b).push(n);
  }
  for (const [el, nodes] of blocks) {
    const lines = [], long = el.closest(LONG);
    for (const n of nodes) {
      let top = null;
      const t = n.data, word = !long && t.trim().length > 1 && !/[。、]/.test(n.parentElement.textContent) && n.parentElement.textContent.length <= 26 && n.parentElement.closest('#screens');
      for (let i = 0; i < t.length; i++) {
        if (/\s/.test(t[i])) continue;
        rg.setStart(n, i); rg.setEnd(n, i + 1);
        const r = rg.getBoundingClientRect(), cy = r.top + r.height / 2;
        if (!r.width && !r.height) continue;
        // 短い文字（名前・見出し・値）が、単語の途中で折れている
        if (word && r.width && top !== null && r.top > top + 4 && kind(t[i - 1]) && kind(t[i - 1]) === kind(t[i])) out.push(`単語の途中で折れる ${name(n.parentElement)} ${t.slice(0, i)}｜${t.slice(i)}`);
        if (r.width) top = r.top;
        let l = lines.find((x) => Math.abs(x.cy - cy) < r.height * 0.45);
        if (!l) lines.push(l = { cy, s: '' });
        l.s += t[i];
      }
    }
    lines.sort((a, b) => a.cy - b.cy);
    if (!long && lines.length > 1 && lines.at(-1).s.length <= 2) out.push(`最後の行が ${lines.at(-1).s.length} 文字 ${name(el)} ${lines.map((l) => l.s).join('｜')}`);
  }
  // ボタンの枠から字が出ている
  for (const b of document.querySelectorAll('#app button, #app .btn')) {
    if (!b.offsetParent || b.closest('#hud') || b.matches('.gw-slot')) continue;
    const br = box(b);
    for (const w = document.createTreeWalker(b, NodeFilter.SHOW_TEXT); w.nextNode();) {
      // … で縮めてよい所は、縮めた先の字まで数えない
      if (!w.currentNode.data.trim() || w.currentNode.parentElement.matches(ALLOW)) continue;
      rg.selectNodeContents(w.currentNode);
      if ([...rg.getClientRects()].some((r) => r.width && (r.top < br.top - 2 || r.bottom > br.bottom + 2 || r.left < br.left - 1 || r.right > br.right + 1))) { out.push(`ボタンから字が出る ${name(b)}`); break; }
    }
  }
  // 上の帯の部品どうし、ホームの名前と宝石の重なり（宝石の箱は、周りが透明なので内側 8 割で見る）
  for (const tb of document.querySelectorAll('#screens .topbar, #screens .hub-top, #screens .title-top')) {
    const k = [...tb.children].filter(vis);
    k.forEach((a, i) => k.slice(i + 1).forEach((b) => { if (over(box(a), box(b), 2)) out.push(`重なる ${name(a)} と ${name(b)}`); }));
  }
  const w = document.querySelector('.title-hero .word b'), gem = document.querySelector('.th-gem');
  if (w && gem) { const g = box(gem), m = g.width * 0.1; if (over(box(w), { left: g.left + m, right: g.right - m, top: g.top + m, bottom: g.bottom - m }, 4)) out.push('重なる ホームの名前と宝石'); }
  // 子竜は、絵の中の体の範囲で見る
  const pet = document.querySelector('.th-whelp');
  if (w && pet) { const g = box(pet), q = (x, y) => [g.left + g.width * x, g.top + g.height * y], [l, t] = q(0.15, 0.22), [r, d] = q(0.81, 0.76); rg.selectNodeContents(w); if (over(rg.getBoundingClientRect(), { left: l, right: r, top: t, bottom: d }, 1)) out.push('重なる ホームの名前と子竜'); }
  // 横に動いてしまう画面
  for (const s of document.querySelectorAll('#screens > .screen')) if (s.scrollWidth > s.clientWidth + 1 && !/clip|hidden/.test(css(s).overflowX)) out.push(`横に動く ${name(s)}`);
  if (document.documentElement.scrollWidth > vw + 1) out.push('ページが横に動く');
  // 影やぼかし（filter）の箱からはみ出した絵：iPhone は、はみ出した分を切り落とす（Chromium では切れないので寸法で見る）
  for (const e of document.querySelectorAll('#screens *')) {
    if (!/drop-shadow|blur/.test(css(e).filter) || !vis(e)) continue;
    const r = box(e);
    for (const k of e.querySelectorAll('img, canvas, svg')) { if (!vis(k)) continue; const q = box(k); if (Math.max(r.left - q.left, q.right - r.right, r.top - q.top, q.bottom - r.bottom) > 3) { out.push(`影の箱から絵が出る ${name(e)}`); break; } }
  }
  return out;
};

module.exports = { SCREENS };
if (require.main === module) (async () => {
  const T = tally(), OUT = process.env.OUT, only = process.argv[2] && process.argv[2].split(','), sizes = (process.env.SIZES || '375x647+20').split(',').map((s) => s.split(/[x+]/).map(Number));
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const b = await launch(), found = new Set(), pick = (l) => l.filter(([n]) => !only || only.includes(n));
  let seen = 0;
  const look = async (p, tag, name) => {
    seen++;
    for (const x of await p.evaluate(probe)) found.add(`${tag} ${name}：${x}`);
    if (OUT) await p.screenshot({ path: path.join(OUT, `${tag}-${name}.png`) });
  };
  const run = async ([size, mode, part]) => {
    const tag = `${size[0]}x${size[1]}${mode === 'fresh' ? '-new' : ''}`, p = await open(b, mode === 'run' ? '?auto=ruby&god&build=ruby,sapphire,garnet,amber' : '', { size, context: { isMobile: true, hasTouch: true }, onErr: (m) => found.add(`${tag} エラー ${m}`) });
    const wait = (ms) => p.waitForTimeout(ms), say = (n) => look(p, tag, n), bar = () => size[2] && p.addStyleTag({ content: `:root { --safe-t: ${size[2]}px !important }` });
    await bar();
    if (mode === 'run') {
      await wait(1200);
      await say('run-hud');
      const ids = await p.evaluate(async () => { const D = await import('/js/data.js'); return { w: D.WEAPON_IDS, p: D.PASSIVE_IDS }; });
      // レベルアップの全部のカード（新しく取る・進化・チャーム）
      const cards = [...ids.w.flatMap((id) => [{ type: 'wnew', id }, { type: 'evo', id }]), ...ids.p.map((id) => ({ type: 'pnew', id }))];
      for (let i = 0; i < cards.length; i += 4) {
        await p.evaluate((cs) => { const g = window.__game, org = g.rollChoices; g.rollChoices = () => { g.rollChoices = org; return [...cs, { type: 'heal25' }]; }; g.modalQueue.push({ type: 'level' }); }, cards.slice(i, i + 4));
        await wait(800);
        await say(`level-${i / 4 + 1}`);
        await p.evaluate(() => { document.querySelector('.lvl-screen')?.remove(); window.__game.state = 'play'; });
      }
      for (const id of ids.w) {
        await p.evaluate(async (id) => { window.__game.state = 'modal'; (await import('/js/ui.js')).evolveScene({ id }, () => {}); }, id);
        await wait(300);
        await say(`evolve-${id}`);
        await p.evaluate(() => document.querySelector('.evo-screen')?.remove());
      }
      await p.evaluate(() => { window.__game.state = 'play'; window.__game.modalQueue.push({ type: 'chest' }); });
      await wait(1200); await say('chest');
      await p.evaluate(() => document.querySelector('#chest')?.click()); await wait(2500);
      await p.evaluate(() => document.querySelector('.chest-screen')?.click()); await wait(600); await say('chest-open');
      await p.evaluate(() => { document.querySelector('.chest-screen')?.remove(); window.__game.state = 'play'; document.querySelector('#pausebtn').click(); });
      await wait(700); await say('pause');
      // リザルトのコインは、HEAT の上限で遊んだときの桁で見る
      await p.evaluate(() => { window.__game.coins = 1.4e12; });
      for (let i = 0; i < 2; i++) { await p.evaluate(() => [...document.querySelectorAll('button')].find((x) => /リタイア|もう一度で確定/.test(x.textContent) && x.offsetParent)?.click()); await wait(500); }
      await wait(3500); await say('result');
    } else {
      await p.evaluate(async (fresh) => { if (!fresh) { await (await import('/tools/test/rich.mjs')).rich(window.__save); window.__save.settings.lite = true; (await import('/js/save.js')).persist(); } }, mode === 'fresh');
      if (mode !== 'fresh') { await p.reload(); await p.waitForFunction(() => window.__save); await bar(); }
      await wait(1200);
      await p.addStyleTag({ content: '#toasts { display: none !important }' });
      for (const [name, js, each] of part) {
        await p.evaluate(() => document.querySelectorAll('.sht-over, #screens > .dim').forEach((x) => x.remove()));
        try { await p.evaluate(js); } catch (e) { found.add(`${tag} ${name}：開けない ${e.message.split('\n')[0]}`); continue; }
        await wait(700);
        await say(name);
        if (!each) continue;
        const n = await p.$$eval(each[0], (l) => l.length);
        for (let i = 0; i < n; i++) { await p.$$eval(each[0], (l, i) => l[i]?.click(), i); await wait(250); await say(`${name}-${i + 1}`); if (each[1]) { await p.evaluate(each[1]); await wait(120); } }
      }
    }
    await p.context().close();
  };
  const PARTS = 3, jobs = sizes.flatMap((s) => [...(only ? [] : [[s, 'run']]), ...Array.from({ length: PARTS }, (_, k) => [s, 'rich', pick([...SCREENS, ...MORE]).filter((_, i) => i % PARTS === k)]), ...(only ? [] : [[s, 'fresh', FRESH]])]).filter((j) => !j[2] || j[2].length);
  await pool(jobs, 4, run);
  await b.close();
  for (const x of [...found].sort()) T.ok(x, false);
  T.ok(`${seen} 画面を見た`, seen > 0);
  T.end();
})();
