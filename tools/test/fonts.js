// 書体の点検：コードと CSS で名前を出している書体が、全部 index.html で読み込まれているか。
// 読み込みから外れてもエラーは出ず、端末の標準の書体で出てしまうだけなので、画面を見ても気づきにくい。
//   node tools/test/fonts.js        （接続先は BASE。悪いところがあれば終了コード 1）
// 見るもの：
//  1. 名前を出している書体が、読み込みの一覧（または端末にある書体）に入っているか
//  2. キャンバスで使う太さが読み込まれているか
//  3. 読み込みの一覧の書体が本当に届くか（名前の書き間違い・配信元の変更）
//  4. キャンバスで使う書体が、起動してすぐ使える状態になるか（画面の文字で使わない書体は、先に読み込まないと初めのうち端末の書体になる）
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8123';
// 端末にある書体と、種類だけの指定
const DEVICE = /^(sans-serif|serif|monospace|system-ui|ui-monospace|-apple-system|inherit|initial|Arial|Hiragino .*|Yu (Gothic|Mincho)|Apple Color Emoji|Noto Color Emoji)$/;

const names = (list) => list.split(',').map((s) => s.replace(/!important/, '').trim().replace(/^["'\\]+|["'\\]+$/g, '').trim()).filter((s) => s && !/^var\(/.test(s) && !/[${}]/.test(s));
// 「700 20px "名前", …」の書き方から、太さと書体の並びを取る
const shorthand = (s) => {
  const m = s.match(/^(.*?)(?:[\d.]+|\$\{[^}]*\})(?:px|em|rem|vw)(?:\/[\d.a-z]+)?\s+(.+)$/);
  return m ? { weight: (m[1].match(/\b([1-9]00)\b/) || [])[1] || (/bold/.test(m[1]) ? '700' : '400'), list: names(m[2]) } : null;
};

(async () => {
  const get = async (u) => (await fetch(`${BASE}/${u}`)).text();
  const [html, sw] = await Promise.all([get('index.html'), get('sw.js')]);
  // 読み込みの一覧：名前 → 太さ
  const loaded = {};
  for (const m of html.matchAll(/googleapis\.com\/css2\?([^"']+)/g)) {
    for (const f of m[1].replace(/&amp;/g, '&').split('&')) {
      const x = f.match(/^family=([^:]+)(?::.*?@(.+))?$/);
      if (x) loaded[decodeURIComponent(x[1].replace(/\+/g, ' '))] = (x[2] || '400').split(';');
    }
  }
  const files = [...new Set([...sw.matchAll(/'\.\/((?:js|css)\/[^']+\.(?:js|css))'/g)].map((m) => m[1]))];
  const texts = await Promise.all(files.map(get));
  const bad = [], used = {}, canvas = {};
  const use = (fam, where) => { (used[fam] = used[fam] || []).push(where); };
  const scan = (file, text) => text.split('\n').forEach((line, i) => {
    const where = `${file}:${i + 1}`;
    for (const m of line.matchAll(/\.font = (['"`])(.*?)\1;/g)) {
      const s = shorthand(m[2]);
      if (!s) { bad.push(`${where} キャンバスの書体の指定を読み取れない：${m[2]}`); continue; }
      s.list.forEach((f) => use(f, where));
      const f = s.list[0];
      if (f && !DEVICE.test(f)) (canvas[f] = canvas[f] || {})[s.weight] = where;
    }
    for (const m of line.matchAll(/(?:--font[\w-]*|font-family)\s*[:=]\s*(?:\\?")?([^;}<>]+)/g)) names(m[1]).forEach((f) => use(f, where));
    for (const m of line.matchAll(/[;{\s"]font:\s*([^;}]+)/g)) { const s = shorthand(m[1]); if (s) s.list.forEach((f) => use(f, where)); }
  });
  files.forEach((f, i) => scan(f, texts[i]));
  scan('index.html', html);

  for (const f in used) if (!DEVICE.test(f) && !loaded[f]) bad.push(`「${f}」を読み込んでいない：${[...new Set(used[f])].slice(0, 6).join(' ')}`);
  for (const f in canvas) for (const w in canvas[f]) if (loaded[f] && !loaded[f].includes(w)) bad.push(`「${f}」の太さ ${w} を読み込んでいない：${canvas[f][w]}`);
  for (const f in loaded) if (!used[f]) bad.push(`「${f}」を読み込んでいるが、どこでも使っていない`);

  const b = await chromium.launch();
  const p = await (await b.newContext({ serviceWorkers: 'block' })).newPage();
  await p.goto(BASE + '/');
  // 起動しただけの状態で、キャンバスの書体が届くのを待つ（届かなければ 6 秒であきらめる）
  const ready = await p.evaluate(async (want) => {
    const ok = (f) => [...document.fonts].some((x) => x.family.replace(/["']/g, '') === f && x.status === 'loaded');
    for (let i = 0; i < 60 && !want.every(ok); i++) await new Promise((r) => setTimeout(r, 100));
    return want.filter((f) => !ok(f));
  }, Object.keys(canvas).filter((f) => loaded[f]));
  for (const f of ready) bad.push(`キャンバスで使う「${f}」が、起動しただけでは読み込まれない（main.js の document.fonts.load に足す）`);
  const miss = await p.evaluate(async (L) => {
    const out = [];
    for (const f in L) for (const w of L[f]) {
      const n = await document.fonts.load(`${w} 20px "${f}"`, 'A0').then((r) => r.length, () => 0);
      if (!n) out.push(`${f} ${w}`);
    }
    return out;
  }, loaded);
  for (const m of miss) bad.push(`「${m}」が届かない（名前の書き間違いか、通信できない）`);
  await b.close();

  console.log(`読み込み：${Object.entries(loaded).map(([f, w]) => `${f}（${w.join('・')}）`).join('、')}`);
  console.log(`キャンバス：${Object.entries(canvas).map(([f, w]) => `${f}（${Object.keys(w).join('・')}）`).join('、')}`);
  bad.forEach((x) => console.log('NG', x));
  console.log(bad.length ? `NG ${bad.length} 件` : 'ok 書体は全部読み込まれている');
  process.exit(bad.length ? 1 : 0);
})();
