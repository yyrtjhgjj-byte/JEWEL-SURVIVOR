// 描画の計測のページ：重い場面の描画を実機で再生し、直す前と直した後の速さを比べる。
// 場面のデータ（*_old.json・*_new.json）は、本物のラン中の描画の命令を記録したもの。ゲーム本体もセーブも読まない
import { rate, power, wait } from './play.js';
const $ = (q) => document.querySelector(q), W = Math.round(innerWidth * Math.min(devicePixelRatio, 2)), H = Math.round(innerHeight * Math.min(devicePixelRatio, 2));
const SCENES = [['nidhogg2', 'ニーズヘッグ（空）'], ['draco2', '赤い竜（七つの頭）'], ['ouroboros', 'ウロボロス']], WAYS = [['old', '直す前'], ['new', '直した後']];
const canvas = (show = true) => { const c = document.createElement('canvas'); c.width = W; c.height = H; if (show) $('#stage').replaceChildren(c); return c; };
const say = (s) => { $('#now').textContent = s; };
const rest = (ms) => new Promise((r) => setTimeout(r, ms));
const f1 = (v) => (v >= 100 ? Math.round(v) : v.toFixed(1));

// 絵は、ゲームと同じ持ち方にする（読み込んだ画像はそのまま、描いて作った絵はキャンバスに）
async function load(name) {
  const R = await (await fetch(`${name}.json`)).json();
  R.im = await Promise.all(R.imgs.map(async ([u, el]) => {
    const i = new Image();
    i.src = u;
    await i.decode();
    if (el) return i;
    const c = document.createElement('canvas');
    c.width = i.width; c.height = i.height;
    c.getContext('2d').drawImage(i, 0, 0);
    return c;
  }));
  delete R.imgs;
  return R;
}
async function measure() {
  const log = [`${W}×${H} dpr ${devicePixelRatio}`, navigator.userAgent.replace(/^Mozilla\/5\.0 /, ''), matchMedia('(display-mode: standalone)').matches ? 'ホーム画面から' : 'ブラウザで'], html = [];
  const out = (title, head, rows) => { html.push(`<h2>${title}</h2><table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>`); log.push('', title, ...rows.map((r) => r.join('  '))); };
  say('画面の更新の回数');
  await rest(400);
  out('1 秒の更新の回数', ['', '回'], [['この端末', f1(await rate(canvas().getContext('2d')))]]);
  for (const [name, jp] of SCENES) {
    const rows = [];
    for (const [k, t] of WAYS) {
      say(`${jp}：${t}`);
      const R = await load(`${name}_${k}`);
      await rest(300);
      const v = await power(R, canvas().getContext('2d'), W / R.W), ms = await wait(R, canvas(false).getContext('2d'), W / R.W);
      rows.push([t, f1(v), f1(ms)]);
      for (const c of R.im) if (c.getContext) c.width = c.height = 1;
    }
    out(jp, ['', '枚 / 秒', 'ミリ秒 / 枚'], rows);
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
