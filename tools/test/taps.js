// 押したときの動き：全部の画面で押せるものを続けて押し、画面やカードが一度消えて出直すところ・同じ絵の読み直し（iPhone では一瞬消えて見える）を拾う（かっこ書きは、中身が変わって読み直しただけのこともある）。‹ で戻ったときに、離れた位置へ戻るかも見る
//@ on: js/ui.js js/*-ui.js js/menu.js js/gear.js js/slot.js js/legends.js js/rebirth.js js/jukebox.js js/util.js js/gem-view.js
//@ sec: 80
// 使い方：node tools/test/taps.js [画面の名前,…（screens.js の SCREENS。省くと全部）]
const { launch, open, pool, tally } = require('../lib.js');
const { SCREENS } = require('./screens.js');
// 押さないもの：データを消す・外へ出る・ランを始めるもの
const SKIP = /^(今すぐ更新|RESET|リセット|転生する|書き出す|読み込む|コピー|再表示を有効化|START|DEPLOY|NEXT|バックアップ.*|全部止める)$/;
const CLICKABLE = 'button, .chip, .tab, .lrow, .arow, [data-tab], .coll-cell, .beast-cell, .stage-card, .zitem.tap, .zrow, .zstage, .mon, .jb-row, .lg-card, .hub-card, label.chk';

// ページの中で動く道具
const TOOLS = ([CLICKABLE, SKIPS]) => {
  const skip = new RegExp(SKIPS);
  const kids = () => [...document.querySelectorAll('#screens > *')];
  const name = (e) => e.className.replace(/\b(has-nav|redraw|on)\b/g, '').replace(/\s+/g, ' ').trim() + '|' + ((e.querySelector('.topbar h2, .hub-head h1, .gd-name, .zname, .sht-name, .exch-head, .sht-t b') || {}).textContent || '').trim();
  const state = () => { const k = kids().filter((e) => !(e.matches('.sht-over') && !e.classList.contains('on'))); return { base: k.find((e) => !e.matches('.dim')), over: k.filter((e) => e.matches('.dim')) }; };
  // 出てくる動き：透明・ずれた所から始まる、1 回だけの動き（採掘の結果のカードは順に出す演出、#notice は操作の結果の知らせなので見ない）
  const ENTER = /In$|Fade$|^titleIn|^rvPop|^warpIn/;
  let anims = [];
  document.addEventListener('animationstart', (e) => { if (ENTER.test(e.animationName) && !e.target.closest('#toasts, #notice, #mnav, .gcard, .gstack')) anims.push([e.animationName, e.target]); }, true);
  const list = (top) => [...top.querySelectorAll(CLICKABLE)].filter((e) => e.offsetParent && !e.disabled && !e.closest('#mnav'));
  const label = (e) => (e.id ? '#' + e.id + ' ' : '') + (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  const isClose = (e) => e.matches('#back, #ok, #xok, #hback, [data-close], .ov-x, .iconbtn') || /^(閉じる|‹|✕|×|やめる)$/.test((e.textContent || '').trim());
  const page = () => [...document.querySelectorAll('#screens > .screen:not(.dim)')].pop();
  window.__rp = {
    // 押すものの番号。同じ種類の行・マスは 3 つまで
    picks: (max) => { const s = state(), top = s.over.at(-1) || s.base, n = {}; if (!top) return []; return list(top).map((e, i) => [e, i]).filter(([e]) => { const k = e.tagName + e.className.replace(/\b(on|ready|none|sel|cur)\b/g, '').trim() + (e.id ? '#' : ''); return e.id || (n[k] = (n[k] || 0) + 1) <= 3; }).map((x) => x[1]).slice(0, max); },
    depth: () => state().over.length,
    // i 番目を押す。close なら閉じるボタンを押す
    press: async (i, close) => {
      const s = state(), top = s.over.at(-1) || s.base, L = list(top);
      const e = close ? L.find(isClose) : L[i];
      if (!e) return null;
      const t = label(e);
      if (!close && (isClose(e) || skip.test((e.textContent || '').trim()) || e.matches('.help-btn'))) return { skip: t };
      // 前の操作の演出（採掘のカードが順に出るなど）が終わるまで待つ
      for (let q = 0; q < 20 && document.getAnimations().some((a) => ENTER.test(a.animationName || '') && a.playState === 'running'); q++) await new Promise((r) => setTimeout(r, 100));
      const b0 = s.base && name(s.base), o0 = s.over.map(name);
      const had = new Set(document.querySelectorAll('#screens > *')), busy = new Set(document.getAnimations().map((a) => a.effect && a.effect.target));
      const imgs = [...document.querySelectorAll('#screens img')].map((im) => [im, im.src, im.closest('#screens > *')]);
      anims = [];
      e.click();
      await new Promise((r) => setTimeout(r, 150));
      const n = state(), out = [];
      const sameBase = n.base && s.base && name(n.base) === b0;
      if (sameBase && n.base !== s.base && !n.base.classList.contains('redraw')) out.push('画面が出直す');
      // 同じ画面の中で、同じ絵（img）を作り直した数（画面を丸ごと作り直したときも、前の img を引き継いでいれば数えない）
      const now = n.base && sameBase ? [...document.querySelectorAll('#screens img')].filter((x) => !imgs.some((y) => y[0] === x) && !x.dataset.enemy && (x.closest('#screens > *') === n.base || had.has(x.closest('#screens > *')))) : [];
      const lost = {};
      for (const [im, src] of imgs) if (!im.isConnected && !im.dataset.enemy) lost[src] = (lost[src] || 0) + 1;
      const gone = now.filter((x) => lost[x.src]-- > 0).length;
      if (gone) out.push(`（絵を ${gone} 枚作り直す）`);
      const lo = n.over.at(-1), swapped = lo && n.over.length === s.over.length && lo !== s.over.at(-1) && name(lo) === o0.at(-1);
      if (swapped) out.push('重ねた画面が出直す');
      // 新しく開いた画面の中の動きと、押す前から続いている動きは除く。残っている画面（作り直したものも含む）の中で始まった、出てくる動き
      const opened = [...document.querySelectorAll('#screens > *')].filter((x) => !had.has(x) && x !== n.base && x !== (swapped && lo));
      if (sameBase) for (const [a, el] of anims) if (el.isConnected && !busy.has(el) && !opened.some((x) => x.contains(el)) && el !== n.base && el !== lo) out.push(`${a}：.${String(el.className.baseVal ?? el.className).split(' ').slice(0, 2).join('.')}`);
      return { t, out: [...new Set(out)], moved: !sameBase, opened: n.over.length > s.over.length, closed: n.over.length < s.over.length };
    },
    // 別の画面へ行きそうなもの（タブ・絞り込み・上の印のほか）。同じ種類は 2 つまで
    links: () => { const s = state(), n = {}; return list(s.over.at(-1) || s.base).map((e, i) => [e, i]).filter(([e]) => !isClose(e) && !e.closest('.tab, .chip, .tabs, [data-tab], .help-btn') && (n[e.className] = (n[e.className] || 0) + 1) <= 2).map((x) => x[1]); },
    // 途中までスクロールする。動かせる長さが無ければ null
    scroll: () => { const t = page(); if (!t || t.scrollHeight - t.clientHeight < 120) return null; t.scrollTop = Math.round((t.scrollHeight - t.clientHeight) / 2); return { y: t.scrollTop, key: t.dataset.key }; },
    at: () => { const t = page(); return { y: t.scrollTop, key: t.dataset.key, back: !!t.querySelector('#back') }; },
    back: () => page().querySelector('#back').click(),
  };
};

(async () => {
  const T = tally(), b = await launch('fast'), only = process.argv[2] && process.argv[2].split(',');
  const jobs = SCREENS.filter(([n]) => !only || only.includes(n));
  let presses = 0, returns = 0;
  const pages = [];
  await pool(jobs, 4, async ([name, js], w) => {
    const t0 = Date.now();
    let p = pages[w];
    if (!p) {
      p = pages[w] = await open(b, '', { onErr: (m) => T.ok(`${name} でエラー`, false, m) });
      await p.evaluate(async () => { await (await import('/tools/test/rich.mjs')).rich(window.__save, { shop: 0, upper: true }); (await import('/js/save.js')).persist(); });
      await p.reload();
      await p.waitForFunction(() => window.__save);
      await p.waitForTimeout(1500);
      await p.addStyleTag({ content: '#toasts { display: none !important }' });
      await p.evaluate(TOOLS, [CLICKABLE, SKIP.source]);
    }
    const show = async () => { await p.evaluate(() => document.querySelectorAll('#screens > .dim').forEach((x) => x.remove())); await p.evaluate(js); await p.waitForTimeout(500); };
    const depth = () => p.evaluate(() => window.__rp.depth()), picks = (n) => p.evaluate((n) => window.__rp.picks(n), n);
    try { await show(); } catch (e) { T.ok(`${name} が開けない`, false, e.message.split('\n')[0]); return; }
    const seen = new Set();
    const press = async (where, i, close) => {
      const r = await p.evaluate(([i, c]) => window.__rp.press(i, c), [i, close]);
      if (r && r.out) { presses++; for (const o of r.out) { const k = `${where} | ${r.t.replace(/[\d,.]+/g, '#')} | ${o}`; if (!seen.has(k)) { seen.add(k); if (o[0] === '（') console.log(`    ${name} ${where}で「${r.t}」を押す${o}`); else T.ok(`${name} ${where}で「${r.t}」を押す：${o}`, false); } } }
      return r;
    };
    // 途中までスクロール → 別の画面へ移る項目を押す → ‹ で戻る（3 つまで）
    let tried = 0;
    for (const i of await p.evaluate(() => window.__rp.links().slice(0, 12))) {
      if (tried === 3) break;
      await show();
      const st = await p.evaluate(() => window.__rp.scroll());
      if (!st) break;
      const r = await press('画面', i), at = await p.evaluate(() => window.__rp.at());
      if (!r || r.skip !== undefined || at.key === st.key || !at.back) continue;
      tried++; returns++;
      await p.waitForTimeout(400);
      await p.evaluate(() => window.__rp.back());
      await p.waitForTimeout(600);
      const z = await p.evaluate(() => window.__rp.at());
      if (z.key !== st.key || Math.abs(z.y - st.y) > 4) T.ok(`${name} から「${r.t}」へ行って戻ると、位置が変わる`, false, `${st.y} → ${z.key === st.key ? z.y : z.key}`);
    }
    await show();
    // 続けて押す（開き直さない）。最後にもう一度はじめから 6 つ
    const list = await picks(24);
    for (const i of [...list, ...list.slice(0, 6)]) {
      const r = await press('画面', i);
      if (!r || r.skip !== undefined) continue;
      if (r.moved) { await show(); continue; }
      if (!r.opened) continue;
      // 重ねて開いた画面の中：同じボタンも続けて 2 回押す。シートは開いた直後の操作を受けないので待つ
      await p.waitForTimeout(300);
      const d = await depth();
      for (const k of await picks(6)) for (let q = 0; q < 2; q++) {
        if ((await depth()) !== d) break;
        const s = await press(`「${r.t}」の中`, k);
        if (!s || s.skip !== undefined || s.moved) break;
        if (s.opened) { await p.waitForTimeout(300); await press(`「${r.t}」の中の「${s.t}」を閉じるとき`, 0, true); await p.waitForTimeout(250); }
      }
      for (let q = 0; q < 3 && (await depth()) > 0; q++) { if (!(await press(`「${r.t}」を閉じるとき`, 0, true))) break; await p.waitForTimeout(250); }
      if ((await depth()) > 0 || !(await picks(1)).length) await show();
    }
    if (process.env.V) console.log(`    ${name}：押した ${list.length}・戻った ${tried}・${((Date.now() - t0) / 1000).toFixed(1)} 秒`);
  });
  await b.close();
  T.ok(`${presses} 回押し、${returns} 回戻った`, presses > 0);
  T.end();
})();
