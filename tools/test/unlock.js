// 解放の演出（js/unlock.js）の点検：ステージを初めてクリアしたリザルトから、見せるべきものが順に出て、
// 字とボタンが画面に収まり、目当ての所に重ならず、押した行き先へ着くか。途中でアプリを閉じたとき・百獣・画面を途中で押したときも見る
// 使い方：node tools/test/unlock.js [画像を残すフォルダ]   （1 分半ほど。ONLY=0,-1 で項目の番号を選ぶ）
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123', OUT = process.argv[2];
const KEY = 'jewel-survivor-save-v1';
let bad = 0;
const say = (ok, name, v = '') => { if (!ok) bad++; console.log(`${ok ? 'ok' : 'NG'}  ${name}${v ? `  ${typeof v === 'string' ? v : JSON.stringify(v)}` : ''}`); };
(async () => {
  // 最後のステージの番号（全ステージのクリアで開くものを見る）
  const LAST = (await import('../../js/stages.js')).STAGES.length;
  const b = await chromium.launch();
  // no 番を初めてクリアしたリザルト。no が 0 ならホーム。crash：リザルトの前に落ちて、次の起動で精算されたところ
  const open = async (no, size = [390, 844], crash, beasts) => {
    const c = await b.newContext({ viewport: { width: size[0], height: size[1] } }), p = await c.newPage();
    p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => say(false, 'エラー', e.message));
    await p.goto(BASE + '/');
    await p.waitForFunction(() => window.__save);
    const id = await p.evaluate(async ([no, KEY, beasts]) => {
      const { STAGES, noteOpened } = await import('/js/stages.js'), { defaults } = await import('/js/save.js'), { todayStr } = await import('/js/util.js');
      const s = { ...defaults(), login: { last: todayStr(), days: 1 }, migrated: JSON.parse(JSON.stringify(window.__save.migrated)), coins: 9000, ...(beasts ? { beasts } : {}) };
      for (const st of STAGES.slice(0, Math.max(0, no - 1))) s.stages[st.id] = { cleared: true, best: 430, heat: 0 };
      noteOpened(s);
      window.__save = null;
      localStorage.setItem(KEY, JSON.stringify(s));
      return no ? STAGES[no - 1].id : '';
    }, [no, KEY, beasts]);
    if (!no) { await p.goto(BASE + '/?'); await p.waitForFunction(() => window.__save); return p; }
    await p.goto(`${BASE}/?auto=ruby&god&stage=${id}`);
    await p.waitForFunction(() => window.__game && window.__game.state === 'play');
    if (crash) {
      await p.evaluate(() => { const g = window.__game; g.time = g.stage.time; g.cleared = true; window.dispatchEvent(new Event('pagehide')); });
      await p.goto(BASE + '/');
      await p.waitForFunction(() => window.__save);
      return p;
    }
    await p.evaluate(() => { const g = window.__game; g.time = g.stage.time; g.cleared = true; g.state = 'over'; g.hooks.gameOver(g.results(), true); });
    await p.waitForSelector('#again');
    await p.waitForTimeout(1600);
    return p;
  };
  // 出ている演出を読み、はみ出し・重なりを調べてから、ボタンを押す
  const step = async (p, r, shot) => {
    await p.waitForSelector('.ul-txt.r', { timeout: 12000 });
    await p.waitForTimeout(250);
    const s = await p.evaluate(() => {
      const R = (e) => e.getBoundingClientRect(), h = R(document.querySelector('.ul-hole')), t = [...document.querySelectorAll('.ul-name span, .ul-stamp, .ul-f, .ul-btns .btn')].map(R);
      const err = [];
      for (const a of t) { if (a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight) err.push('はみ出し'); if (a.top < h.bottom - 6 && a.bottom > h.top + 6) err.push('重なり'); }
      if (h.top < -8 || h.bottom > innerHeight + 8) err.push('目当てが画面の外');
      return { name: document.querySelector('.ul-name').textContent, btn: [...document.querySelectorAll('.ul-btns .btn')].map((b) => b.textContent).join('・'), err: [...new Set(err)].join('・') };
    });
    if (OUT && shot) await p.screenshot({ path: `${OUT}/${shot}.png` });
    if (s.err) say(false, `${s.name}（${p.viewportSize().width}x${p.viewportSize().height}）`, s.err);
    await p.click(`.ul-btns [data-r="${r}"]`);
    await p.waitForTimeout(120);
    return `${s.name}[${s.btn}]`;
  };
  const where = async (p) => { await p.waitForFunction(() => !document.querySelector('.ul')); await p.waitForTimeout(250); return p.evaluate(() => { if (window.__game) return 'ラン'; const s = document.querySelector('#screens > .screen'); return s.querySelector('.stage-list') ? 'ステージ選択' : s.classList.contains('title-screen') ? 'ホーム' : ((s.querySelector('h1, h2 .jp') || {}).textContent || s.className.split(' ')[1] || '?') + (document.querySelector('.sht-over .sht-name') ? 'のシート' : ''); }); };
  const left = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)).unlockQ.join(' '), KEY);
  const none = async (p) => { await p.waitForTimeout(500); return p.evaluate(() => !document.querySelector('.ul')); };
  const PAIR = '採掘・交換所[採掘を開く・あとで]';
  const flow = async (no, press, rs, want, at, size, beasts) => {
    const p = await open(no, size, false, beasts); const got = [];
    await p.click(press);
    for (const [i, r] of rs.entries()) got.push(await step(p, r, `u${no}_${i}_${size ? size.join('x') : ''}`));
    const w = await where(p), q = await left(p);
    say(got.join(' ') === want && w === at && !q, `STAGE ${no}${size ? `（${size.join('x')}）` : ''}`, `${got.join(' → ')} → ${w}${q ? ` 残り ${q}` : ''}`);
    await p.context().close();
  };
  const SE = [375, 667], LOW = [320, 568];
  const only = process.env.ONLY;
  let jobs = [
    () => flow(1, '#home', ['next', 'next'], `HEAT[次へ] ${PAIR}`, 'ホーム'),
    () => flow(1, '#stage', ['next', 'go'], `HEAT[次へ] ${PAIR}`, '採掘', SE),
    () => flow(1, '#again', ['next', 'next'], `HEAT[次へ] ${PAIR}`, 'ラン', LOW),
    () => flow(3, '#stage', ['next'], 'オークション[開く・あとで]', 'ステージ選択', SE),
    () => flow(4, '#home', ['go'], '経営[開く・あとで]', 'biz-screen', SE),
    () => flow(5, '#home', ['go'], '上位工房[開く・あとで]', '上位工房', LOW),
    () => flow(8, '#home', ['go'], 'ジュエル・スロット[開く・あとで]', 'ジュエル・スロット', LOW),
    () => flow(11, '#stage', ['next'], 'HURRY・HYPER・ENDLESS[OK]', 'ステージ選択', SE),
    () => flow(11, '#home', ['next'], 'HURRY・HYPER・ENDLESS[OK]', 'ホーム', LOW),
    () => flow(12, '#home', ['go'], '伝説の宝石[開く・あとで]', '伝説の宝石', LOW),
    // 第4章の最後：CHAOS と賢者の石の 2 つが続けて出る
    () => flow(22, '#home', ['next', 'go'], 'CHAOS[次へ] 賢者の石の精製[開く・あとで]', '上位工房のシート', SE),
    () => flow(22, '#stage', ['next', 'next'], 'CHAOS[次へ] 賢者の石の精製[開く・あとで]', 'ステージ選択', LOW),
    // 最後のステージ：あとから足した百獣が現れる
    () => flow(LAST, '#home', ['go'], '新しい百獣[開く・あとで]', '百獣', SE, { ruby: 1 }),
    // 見せないと決めたものだけのクリア
    ...[2, 7, 9, 10, 14, 23, 24].map((no) => async () => { const p = await open(no); await p.click('#home'); say(await none(p) && !(await left(p)), `STAGE ${no}：出ない`); await p.context().close(); }),
    // リザルトで閉じても、次に開いたホームで出る。割れたあとはもう出ない
    async () => {
      const p = await open(4);
      await p.goto(BASE + '/');
      const a = await step(p, 'next'), w = await where(p);
      await p.reload(); await p.waitForFunction(() => window.__save); await p.waitForTimeout(700);
      say(a === '経営[開く・あとで]' && w === 'ホーム' && await none(p), 'リザルトで閉じたとき', `${a} → ${w}`);
      await p.context().close();
    },
    async () => { const p = await open(5, SE, true), a = await step(p, 'next'), w = await where(p); say(a === '上位工房[開く・あとで]' && w === 'ホーム', 'クリア直後に落ちたとき（精算）', `${a} → ${w}`); await p.context().close(); },
    // 百獣：ホームから宝石のハブを開くと出て、同じハブに戻る。画面を途中で押すと、割れるところまで飛ぶ
    async () => {
      const p = await open(0, SE);
      await p.evaluate(async () => { window.__save.jewels.ruby = { n: 10, best: 1, ct: 1, have: 10 }; (await import('/js/ui.js')).getApp().checkMetaAchievements(); });
      const q = await left(p), toast = await p.evaluate(() => document.getElementById('toasts').textContent.includes('百獣'));
      await p.click('#nav-jewel');
      await p.waitForSelector('.ul'); await p.waitForTimeout(700);
      await p.mouse.click(40, 40); const t0 = Date.now();
      const a = await step(p, 'next', 'beasts'), ms = Date.now() - t0;
      const w = await where(p);
      say(q === 'beasts' && !toast && a === '百獣[開く・あとで]' && w === '宝石' && !(await left(p)), '百獣（ハブを開いたとき）', `${a} → ${w}（押してから ${ms} ms）`);
      await p.context().close();
    },
  ];
  if (only) jobs = only.split(',').map((i) => jobs.at(+i));
  // 3 つずつ並べて回す
  const next = async () => { for (let j; (j = jobs.shift());) await j().catch((e) => say(false, '途中で止まった', e.message.split('\n').slice(0, 3).join(' '))); };
  await Promise.all([next(), next(), next()]);
  await b.close();
  console.log('問題', bad);
  process.exit(bad ? 1 : 0);
})();
