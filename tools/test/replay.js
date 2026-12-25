// 同じ画面のままの操作で、画面やカードが「一度消えて出直す」ところを拾う（出てくる動きが、開いたときでないのにもう一度かかるもの）。
// かっこ書きは、出直しはしないが作り直しているもの（iPhone では絵が一瞬消えて見える）。V=1 で画面ごとの押した数と秒数も出す。
// flicker.js は 1 つずつ開き直して押すので、続けて押したとき・重ねて開いた画面（詳細・シート）の中・閉じて戻ったときは、こちらで見る。
// node tools/test/replay.js [画面の名前,…]（audit.js の SCREENS。省くと全部。4 つずつ同時に開く）。見つかれば終了コード 1
const { chromium } = require('playwright');
const { openPage, SCREENS } = require('./audit.js');
const ONLY = process.argv[2] ? process.argv[2].split(',') : null;
const PAR = +(process.env.PAR || 4);
// 押さないもの：データを消す・外へ出る・ランを始めるもの
const SKIP = /^(今すぐ更新|RESET|リセット|転生する|書き出す|読み込む|コピー|再表示を有効化|START|DEPLOY|NEXT|バックアップ.*|全部止める)$/;
const CLICKABLE = 'button, .chip, .tab, .lrow, .arow, [data-tab], .coll-cell, .beast-cell, .stage-card, .zitem.tap, .zrow, .zstage, .mon, .jb-row, .lg-card, .hub-card, label.chk';

// ページの中で動く道具
const TOOLS = ([CLICKABLE, SKIPS]) => {
  const skip = new RegExp(SKIPS);
  const kids = () => [...document.querySelectorAll('#screens > *')];
  const name = (e) => e.className.replace(/\b(has-nav|redraw|on)\b/g, '').replace(/\s+/g, ' ').trim() + '|' + ((e.querySelector('.topbar h2, .hub-head h1, .gd-name, .zname, .sht-name, .exch-head, .sht-t b') || {}).textContent || '').trim();
  const state = () => { const k = kids().filter((e) => !(e.matches('.sht-over') && !e.classList.contains('on'))); return { base: k.find((e) => !e.matches('.dim')), over: k.filter((e) => e.matches('.dim')) }; };
  // 出てくる動き：透明・ずれた所から始まる、1 回だけの動き（採掘の結果のカードは、順に出す演出なので見ない）
  const ENTER = /In$|Fade$|^titleIn|^rvPop|^warpIn/;
  let anims = [];
  document.addEventListener('animationstart', (e) => { if (ENTER.test(e.animationName) && !e.target.closest('#toasts, #mnav, .gcard, .gstack')) anims.push([e.animationName, e.target]); }, true);
  const list = (top) => [...top.querySelectorAll(CLICKABLE)].filter((e) => e.offsetParent && !e.disabled && !e.closest('#mnav'));
  const label = (e) => (e.id ? '#' + e.id + ' ' : '') + (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24);
  const isClose = (e) => e.matches('#back, #ok, #xok, #hback, [data-close], .ov-x, .iconbtn') || /^(閉じる|‹|✕|×|やめる)$/.test((e.textContent || '').trim());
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
  };
};

(async () => {
  const b = await chromium.launch();
  const jobs = SCREENS.filter(([n]) => !ONLY || ONLY.includes(n)), found = [];
  await Promise.all(Array.from({ length: Math.min(PAR, jobs.length) }, async () => {
    const p = await openPage(b, 390, 844);
    // 押せるものを増やす：上位工房・裏オークション・何度も強化できる宝石
    await p.evaluate(async () => {
      const D = await import('/js/data.js'), s = window.__save;
      for (const it of D.UPPER_SHOP) (s.upgrades2 = s.upgrades2 || {})[it.id] = it.max;
      for (const id of ['blackAuction', 'art2']) if (id in s.upgrades2) s.upgrades2[id] = 1;
      for (const j of Object.values(s.jewels)) j.have = 90;
      for (const it of D.SHOP) s.upgrades[it.id] = 0;
      s.settings.lite = false;
    });
    await p.evaluate(TOOLS, [CLICKABLE, SKIP.source]);
    for (let job; (job = jobs.shift());) {
      const [name, js] = job;
      const open = async () => { await p.evaluate(() => document.querySelectorAll('#screens > .dim').forEach((x) => x.remove())); await p.evaluate(js); await p.waitForTimeout(500); };
      try { await open(); } catch (e) { found.push([name, 'open-error', e.message.split('\n')[0]]); continue; }
      const seen = new Set();
      const note = (where, r) => { for (const o of r.out) { const k = `${where} | ${r.t.replace(/[\d,.]+/g, '#')} | ${o}`; if (!seen.has(k)) { seen.add(k); found.push([name, where, r.t, o]); } } };
      const press = async (where, i, close) => { const r = await p.evaluate(([i, c]) => window.__rp.press(i, c), [i, close]); if (r && r.out) note(where, r); return r; };
      const T0 = Date.now(), list = await p.evaluate(() => window.__rp.picks(24));
      // 続けて押す（開き直さない）。最後にもう一度はじめから 6 つ
      for (const i of [...list, ...list.slice(0, 6)]) {
        const r = await press('画面', i);
        if (!r || r.skip !== undefined) continue;
        if (r.moved) { await open(); continue; }
        if (!r.opened) continue;
        // 重ねて開いた画面の中：同じボタンも続けて 2 回押す。シートは開いた直後の操作を受けないので待つ
        await p.waitForTimeout(300);
        const d = await p.evaluate(() => window.__rp.depth()), inner = await p.evaluate(() => window.__rp.picks(6));
        for (const k of inner) for (let q = 0; q < 2; q++) {
          if ((await p.evaluate(() => window.__rp.depth())) !== d) break;
          const s = await press(`「${r.t}」の中`, k);
          if (!s || s.skip !== undefined || s.moved) break;
          if (s.opened) { await p.waitForTimeout(300); await press(`「${r.t}」の中の「${s.t}」を閉じる`, 0, true); await p.waitForTimeout(250); }
        }
        for (let q = 0; q < 3 && (await p.evaluate(() => window.__rp.depth())) > 0; q++) { if (!(await press(`「${r.t}」を閉じる`, 0, true))) break; await p.waitForTimeout(250); }
        if ((await p.evaluate(() => window.__rp.depth())) > 0 || !(await p.evaluate(() => window.__rp.picks(1).length))) await open();
      }
      if (process.env.V) console.log(name, list.length, `${((Date.now() - T0) / 1000).toFixed(1)}s`);
    }
    for (const e of p.errs) found.push(['ERR', e]);
  }));
  for (const r of found.sort((a, c) => (a[0] < c[0] ? -1 : 1))) console.log(r.join(' | '));
  console.log('見つかった数', found.length);
  await b.close();
  process.exit(found.some((r) => !/^（/.test(r.at(-1))) ? 1 : 0);
})();
