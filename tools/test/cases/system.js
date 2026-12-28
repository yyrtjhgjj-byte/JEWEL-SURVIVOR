// 仕組みの点検：コマ送り・画質の自動調整・音源が止まったとき
const { still } = require('../../lib.js');
// hz は画面の更新の回数（低電力モードは 30）、load は 1 コマの処理にかかる時間（ミリ秒。t はランの秒数、q は今の画質 0〜2）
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
const SEC = 90;

module.exports = ({ page, say }) => {
  // hz：画面の更新の回数、whole：時刻を 1 ミリ秒単位に切り捨てるか、jit：時刻の揺れ（ミリ秒）、want：コマごとに進んだ回数の並び、lite：低負荷モード
  const pace = async (name, hz, whole, jit, want, lite = false) => {
    const p = await page('?auto=ruby&god&norender&stage=wastes', () => { window.requestAnimationFrame = (f) => { window.__f = f; return 1; }; });
    const r = await p.evaluate(([hz, whole, jit, lite]) => {
      window.__save.settings.lite = lite;
      const g = window.__game, up = g.update, t0 = Math.ceil(performance.now()) + 1000, seq = [];
      let n = 0, s = 7;
      const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
      g.update = function (dt) { n++; return up.call(this, dt); };
      // 敵を出さない（途中でレベルアップの画面が開くと、そのコマの残りは進まない）
      g.director = () => {};
      g.enemies.length = 0;
      for (let i = 0; i < 1200; i++) {
        const t = t0 + (i * 1000) / hz + (rnd() * 2 - 1) * jit;
        n = 0;
        window.__f(whole ? Math.floor(t) : t);
        if (i > 3) seq.push(n);
      }
      return seq.join('');
    }, [hz, whole, jit, lite]);
    // 進んだ時間が、画面の更新の時間とずれていないか（1196 コマ分）
    const off = [...r].reduce((a, c) => a + +c, 0) - (r.length * 60) / hz;
    say(want.test(r) && Math.abs(off) <= 2, `コマ送り ${name}`, { 並び: r.slice(0, 24), ずれ: off });
    await p.context().close();
  };

  const soundStop = async () => {
    const p = await page('');
    const r = await p.evaluate(async () => {
      const { audio } = await import('/js/audio.js'), D = await import('/js/diag.js');
      const wait = (s) => new Promise((r) => setTimeout(r, s * 1000));
      const loud = async () => { let m = 0; for (let i = 0; i < 30; i++) { await wait(0.05); const f = new Float32Array(audio.probeOut.fftSize); audio.probeOut.getFloatTimeDomainData(f); for (const v of f) m = Math.max(m, Math.abs(v)); } return +m.toFixed(3); };
      audio.unlock();
      audio.playBgm('cavern');
      for (let i = 0; i < 40 && !audio.chip; i++) await wait(0.1);
      await wait(1);
      const before = await loud();
      audio.chip.port.postMessage({ sfxBuf: 'x', data: [1n, 1n] });
      audio.chip.port.postMessage({ sfxPlay: 'x' });
      await wait(2.5);
      return { 前: before, 後: await loud(), 記録: D.diagNotes().filter((x) => x.kind === 'audio').map((x) => x.why) };
    });
    say(r.前 > 0.005 && r.後 > 0.005 && r.記録.includes('chip'), '音源が止まったあとの BGM', r);
    await p.context().close();
  };

  // 端末の条件をまねて、下がるべきときに下がり、軽くなったら戻るか。1 コマの時間を計算で作って autoRes に渡すので、この機械の速さには左右されない
  const quality = async () => {
    const p = await page('?auto=sapphire', still);
    for (const c of CASES) {
      const r = await p.evaluate(([c, SEC]) => {
        let s = 12345;
        const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
        const g = window.__game, fn = (src) => new Function('rnd', `return ${src}`)(rnd), hz = fn(c.hz), load = fn(c.load), q0 = c.lite ? 2 : 0;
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
      let ok = new Function('low', 'max', 'end', 'n', `return ${c.want}`)(low, max, end, n), note = '';
      // 上げ下げは全部、動作の記録に残る
      if ((r.rec || 0) !== n) { ok = false; note = `（動作の記録 ${r.rec || 0} 件）`; }
      say(ok, `画質の自動調整 ${c.name}`, `${r.log.join(' ') || '変わらない'}、下がっていた時間 ${low.toFixed(0)} 秒${note}`);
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
    say(d === '6,3,12,0,19,9', '画質の動作の記録の残り方', d);
    await p.context().close();
  };

  // 一瞬止まったことが、すぐに動作の記録へ残る（落ちる前触れかもしれないので）。画面を開いている間は数えない
  const hitch = async () => {
    const p = await page('?auto=ruby&god&norender&stage=wastes');
    const r = await p.evaluate(async () => {
      const g = window.__game, rest = (ms) => new Promise((f) => setTimeout(f, ms)), block = (ms) => { const t = performance.now(); while (performance.now() - t < ms); }, read = () => (JSON.parse(localStorage.getItem('jewel-survivor-diag')).live || {}).hitch || { n: 0, last: [] };
      const long = () => read().last.filter((x) => x.ms >= 380).length;
      // 記録の保存は 0.5 秒に 1 回まで。並べて回していると本当に止まることもあるので、数えない間に 0.6 秒空け、なめらかに 3 枚進んだ直後に止める
      const frame = () => new Promise(requestAnimationFrame), smooth = async () => { for (let i = 0; i < 3; i++) { const t = performance.now(); await frame(); if (performance.now() - t > 100) return false; } return true; };
      for (let i = 0; i < 20; i++) { g.state = 'paused'; await rest(600); g.state = 'play'; g.modalQueue.length = 0; if (await smooth()) break; }
      block(400); await rest(150);
      const a = long(), h = read().last.find((x) => x.ms >= 380) || {};
      g.state = 'paused'; await rest(600); block(400); await rest(150);
      return { 止まった: a, 長さ: h.ms, 計算: h.js, 画面の間: long() - a };
    });
    // 点検を並べて回していると、この環境が本当に止まることもあるので、1 回以上
    say(r.止まった >= 1 && r.計算 < 100 && !r.画面の間, '一瞬止まったことの記録', r);
    await p.context().close();
  };

  return [
    hitch, () => pace('60 回', 60, false, 0, /^1+$/), () => pace('60 回・丸めと揺れ', 60, true, 2, /^1+$/), () => pace('30 回・丸めと揺れ', 30, true, 2, /^2+$/), () => pace('120 回', 120, false, 0, /^0?(10)+1?$/),
    () => pace('低負荷・60 回・丸めと揺れ', 60, true, 2, /^0?(20)+2?$/, true), () => pace('低負荷・30 回・丸めと揺れ', 30, true, 2, /^2+$/, true), soundStop, quality,
  ];
};
