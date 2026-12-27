// 描画の計測のページ：重い場面の描画を実機で再生し、部品を抜いたとき・画質を下げたとき・裏方に描かせたときの速さを比べる。
// 場面のデータ（*.json）は、本物のラン中の描画の命令を記録したもの。ゲーム本体もセーブも読まない
import { prepare, rate, power, wait } from './play.js';
const $ = (q) => document.querySelector(q), W = Math.round(innerWidth * Math.min(devicePixelRatio, 2)), H = Math.round(innerHeight * Math.min(devicePixelRatio, 2));
const SCENES = [['fafnir', 'ファフニール'], ['nidhogg2', 'ニーズヘッグ（空）'], ['draco2', '赤い竜（七つの頭）']];
const WAYS = [['今のまま', 1, ''], ['床・囲いなし', 1, '1'], ['空・雲なし', 1, '2'], ['竜の体なし', 1, '3'], ['画質 0.6 倍', 0.6, '']];
const canvas = (k = 1, show = true) => { const c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); if (show) $('#stage').replaceChildren(c); return c; };
const say = (s) => { $('#now').textContent = s; };
const rest = (ms) => new Promise((r) => setTimeout(r, ms));
const f1 = (v) => (v >= 100 ? Math.round(v) : v.toFixed(1));

async function load(name) {
  const R = await (await fetch(`${name}.json`)).json(), shots = await Promise.all(R.imgs.map(async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; }));
  delete R.imgs;
  return [R, shots];
}
// 裏方。使えない端末では null
function crew() {
  try {
    const w = new window.Worker('worker.js', { type: 'module' }), wait = new Map();
    let id = 0;
    w.onmessage = ({ data }) => { wait.get(data.id)(data.v); wait.delete(data.id); };
    w.onerror = (e) => { for (const f of wait.values()) f({ err: e.message || 'worker' }); wait.clear(); };
    return { ask: (q, move = []) => new Promise((r) => { wait.set(++id, r); w.postMessage({ ...q, id }, move); setTimeout(() => r({ err: '返事がない' }), 20000); }), end: () => w.terminate() };
  } catch { return null; }
}
async function measure() {
  const log = [`${W}×${H} dpr ${devicePixelRatio}`, navigator.userAgent.replace(/^Mozilla\/5\.0 /, ''), matchMedia('(display-mode: standalone)').matches ? 'ホーム画面から' : 'ブラウザで'], html = [];
  const out = (title, head, rows) => { html.push(`<h2>${title}</h2><table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`); log.push('', title, ...rows.map((r) => r.join('  '))); };
  say('画面の更新の回数');
  await rest(400);
  const main = await rate(canvas().getContext('2d'), true), can = !!window.HTMLCanvasElement.prototype.transferControlToOffscreen;
  // 裏方は、場面ごとに作り直す（渡したキャンバスは、後から大きさを変えられない）
  const hire = async () => { const w = can && crew(); if (!w) return null; const a = canvas().transferControlToOffscreen(); await w.ask({ cv: { a } }, [a]); return w; };
  let w = await hire(), r = w ? await w.ask({ do: 'rate' }) : { err: 'OffscreenCanvas がない' };
  out('1 秒の更新の回数', ['', '回'], [['ふつうの描き方', f1(main)], ...(r.err ? [['裏方', r.err]] : [['裏方（合図に合わせる）', f1(r[0])], ['裏方（自分で回す）', f1(r[1])]])]);
  if (w) w.end();
  for (const [name, jp] of SCENES) {
    say(`${jp}：準備`);
    const [R, shots] = await load(name), rows = [];
    await prepare(R, shots);
    const k = W / R.W;
    const one = async ([t, q, skip]) => { say(`${jp}：${t}`); await rest(250); const v = await power(R, canvas(q).getContext('2d'), k * q, skip, true), ms = await wait(R, canvas(q, false).getContext('2d'), k * q, skip, true); rows.push([t, f1(v), f1(ms)]); };
    for (const way of WAYS) await one(way);
    w = await hire();
    if (w) {
      say(`${jp}：裏方に描かせる`);
      const { im, ...scene } = R, bitmaps = await Promise.all(im.map((c) => window.createImageBitmap(c)));
      await w.ask({ scene, name, bitmaps }, bitmaps);
      const v = await w.ask({ do: 'run', name, k });
      rows.push(v.err ? ['裏方', v.err, ''] : ['裏方に描かせる', f1(v[0]), f1(v[1])]);
      w.end();
    }
    // 端末が熱くなって遅くなっていないか、最初の条件でもう 1 回
    await one(['今のまま（再）', 1, '']);
    out(jp, ['', '枚 / 秒', 'ミリ秒 / 枚'], rows);
    for (const c of R.im) c.width = c.height = 1;
  }
  return [html.join(''), log.join('\n')];
}
$('#go').onclick = async () => {
  document.body.classList.add('run');
  let html, log;
  try { [html, log] = await measure(); } catch (e) { html = `<p>途中で止まりました：${String(e.message || e)}</p>`; log = `ERR ${e.stack || e}`; }
  $('#stage').replaceChildren();
  document.body.classList.remove('run');
  $('#out').innerHTML = `${html}<p></p><button id="copy">結果をコピー</button>`;
  $('#lead').textContent = '終わりました。結果をコピーして送ってください。';
  $('#go').textContent = 'もう一度';
  $('#copy').onclick = async () => { try { await navigator.clipboard.writeText(log); $('#copy').textContent = 'コピーしました'; } catch { $('#copy').textContent = 'コピーできませんでした'; } };
  window.__log = log;
};
