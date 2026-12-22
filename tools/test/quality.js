// 画質の自動調整（game.js の autoRes）の点検：端末の条件をまねて、下がるべきときに下がり、下がるべきでないときに下がらず、軽くなったら戻るか。
//   node tools/test/quality.js      （接続先は BASE。悪いところがあれば終了コード 1。10 秒ほど）
// 1 コマの時間を計算で作って autoRes に渡すので、この機械の速さには左右されない。
// hz は画面の更新の回数（低電力モードは 30）、load は 1 コマの処理にかかる時間（ミリ秒。t はランの秒数、q は今の画質 0〜2）
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123';
const SEC = 90;
// low：画質が下がっていた秒数、max：いちばん下がった段階、end：終わりの段階、n：上げ下げの回数
const CASES = [
  { name: '普通・軽い', hz: 't=>60', load: '()=>8', want: 'n===0' },
  { name: '普通・ときどき引っかかる', hz: 't=>60', load: '()=>rnd()<0.05?40:8', want: 'n===0' },
  { name: '低電力・軽い', hz: 't=>30', load: '()=>8', want: 'n===0' },
  { name: '低電力・始めだけ引っかかる', hz: 't=>30', load: 't=>t<1&&rnd()<0.2?60:8', want: 'n===0' },
  { name: '途中で低電力になる', hz: 't=>t<30?60:30', load: '()=>8', want: 'end===0&&low<8' },
  { name: '途中で低電力を切る', hz: 't=>t<30?30:60', load: '()=>8', want: 'n===0' },
  { name: '普通・途中だけ重い', hz: 't=>60', load: '(t,q)=>t>20&&t<50?[45,28,14][q]:8', want: 'max===2&&end===0' },
  { name: '普通・ずっと重い', hz: 't=>60', load: '(t,q)=>t>10?[55,40,30][q]:8', want: 'end===2&&low>65&&n<=6' },
  { name: '低電力・途中だけ重い', hz: 't=>30', load: '(t,q)=>t>20&&t<50?[60,40,25][q]:8', want: 'max===2&&end===0' },
  { name: '低負荷の設定（変えない）', hz: 't=>30', load: '()=>8', lite: true, want: 'n===0&&end===2' },
];

(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 664 }, serviceWorkers: 'block' })).newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.addInitScript(() => { window.requestAnimationFrame = () => 0; });
  await p.goto(`${BASE}/?auto=sapphire`);
  await p.waitForFunction(() => window.__game);
  let bad = 0;
  for (const c of CASES) {
    const r = await p.evaluate(([c, SEC]) => {
      let s = 12345;
      // eslint-disable-next-line no-unused-vars
      const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      const g = window.__game, hz = eval(c.hz), load = eval(c.load), q0 = c.lite ? 2 : 0;
      Object.assign(g, { liteMode: !!c.lite, quality: q0, resScale: 1, resT: 0, frameAvg: 0, pace: null, cap30: false, qRec: null });
      g.fx.lite = !!c.lite;
      const log = [];
      let t = 0, last = q0, low = 0, max = q0;
      while (t < SEC) {
        // 処理が次の更新に間に合わなければ、その次の更新まで待つ
        const T = 1000 / hz(t), d = Math.max(1, Math.ceil(load(t, g.quality || 0) / T - 1e-6)) * T / 1000;
        t += d;
        g.time = t;
        g.autoRes(d);
        const q = g.quality || 0;
        if (q) low += d;
        if (q !== last) { last = q; max = Math.max(max, q); log.push(`${t.toFixed(0)}秒→${q}`); }
      }
      const rec = g.qRec ? g.qRec.log : null;
      return { low, max, end: last, n: log.length, log, rec: rec && rec.length + (g.qRec.cut || 0), why: rec && rec.map((x) => x.why).join() };
    }, [c, SEC]);
    const { low, max, end, n } = r;
    // eslint-disable-next-line no-eval
    let ok = eval(c.want), note = '';
    // 上げ下げは全部、動作の記録に残る
    if ((r.rec || 0) !== n) { ok = false; note = `（動作の記録 ${r.rec || 0} 件）`; }
    if (!ok) bad++;
    console.log(ok ? 'ok' : 'NG', c.name, '：', r.log.join(' ') || '変わらない', `下がっていた時間 ${low.toFixed(0)} 秒`, note);
  }
  // 動作の記録：ラン 1 つに 1 件、直近の 3 ラン分だけ。ほかの記録は押し出さない
  const d = await p.evaluate(async () => {
    const D = await import('/js/diag.js');
    if (!D.diagQuality) return null;
    D.clearDiag();
    for (let i = 0; i < 6; i++) D.diagNote({ kind: 'audio', why: 'test' });
    for (let r = 0; r < 8; r++) { let rec = null; for (let i = 0; i < 20; i++) rec = D.diagQuality(rec, { t: i, q: i % 3 }); }
    const N = D.diagNotes(), Q = N.filter((x) => x.kind === 'quality');
    const o = [N.length - Q.length, Q.length, Q[0].log.length, Q[0].log[0].t, Q[0].log[11].t, JSON.parse(localStorage.getItem('jewel-survivor-diag')).notes.length].join();
    D.clearDiag();
    return o;
  });
  if (d !== '6,3,12,0,19,9') { bad++; console.log('NG 動作の記録の残り方：', d); } else console.log('ok 動作の記録の残り方');
  errs.forEach((e) => { bad++; console.log('NG エラー', e); });
  await b.close();
  console.log(bad ? `NG ${bad} 件` : 'ok 画質の自動調整は正しく動いている');
  process.exit(bad ? 1 : 0);
})();
