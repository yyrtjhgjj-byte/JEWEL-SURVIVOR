// 読み込むファイルの点検（ブラウザ不要。1 秒かからない）。悪いところがあれば終了コード 1
//   node tools/test/files.js
//   PRELOAD=1 node tools/test/files.js   index.html の JS の一覧を、今の版の番号と import に合わせて書き直す（版を上げるたび）
// 見るもの：
//  1. index.html の JS の一覧（import の対応表・先読み・main.js）に、sw.js と同じ版の番号が付いているか。
//     先読みに、main.js から import をたどって起動に要る JS が全部あるか（抜けると、その 1 本だけサーバーとの往復を待つ）
//  2. js/・css/ の全ファイルが sw.js の ASSETS にあるか（抜けるとオフラインで動かない）。無いファイルを書いていないか
//  3. 端末に保存したまま取り直さない絵（img/bosses・img/gear）を描き直したとき、sw.js の REDRAWN に足したか（origin/main と比べる）
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const need = ['js/main.js'];
for (const f of need) {
  for (const m of read(f).matchAll(/^\s*(?:import|export)\b[^;'"]*?\bfrom\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm)) {
    const g = path.posix.join(path.posix.dirname(f), m[1] || m[2]);
    if (!need.includes(g)) need.push(g);
  }
}
// index.html の JS の一覧。URL に sw.js と同じ版の番号を付ける。WebKit（iPhone）は先読みした JS を、ページを読み込み直しても
// メモリから使い回すので、版が変わったら URL も変える（同じ URL のままだと、アプリを終了するまで古い版が動く）
const html = read('index.html');
const V = (read('sw.js').match(/const CACHE = 'jewel-survivor-v(\d+)'/) || [])[1];
const all = fs.readdirSync(path.join(ROOT, 'js')).filter((f) => f.endsWith('.js')).sort().map((f) => `js/${f}`);
const map = JSON.stringify({ imports: Object.fromEntries(all.map((f) => [`./${f}`, `./${f}?v=${V}`])) });
const block = `<!-- JS:START -->\n  <script type="importmap">${map}</script>\n  ${need.map((f) => `<link rel="modulepreload" href="${f}?v=${V}">`).join('')}\n  <!-- JS:END -->`;
const start = `<script type="module" src="js/main.js?v=${V}"></script>`;
const want = html.replace(/<!-- JS:START -->[^]*?<!-- JS:END -->/, () => block).replace(/<script type="module" src="js\/main\.js[^"]*"><\/script>/, () => start);
if (process.env.PRELOAD) {
  fs.writeFileSync(path.join(ROOT, 'index.html'), want);
  console.log(`index.html の JS の一覧を書き直した（v${V}、先読み ${need.length} 本）`);
  process.exit(0);
}
const bad = [];
if (!V) bad.push('sw.js の CACHE から版の番号を読めない');
if (!html.includes(block) || !html.includes(start)) bad.push('index.html の JS の一覧が、今の版の番号・import と合っていない（PRELOAD=1 node tools/test/files.js で書き直す）');

const saved = [...read('sw.js').matchAll(/'\.\/((?:js|css|icons)\/[^']+)'/g)].map((m) => m[1]);
for (const d of ['js', 'css']) for (const f of fs.readdirSync(path.join(ROOT, d))) if (/\.(js|css)$/.test(f) && !saved.includes(`${d}/${f}`)) bad.push(`sw.js の ASSETS に ${d}/${f} が無い`);
for (const f of saved) if (!fs.existsSync(path.join(ROOT, f))) bad.push(`sw.js の ASSETS にある ${f} が無い`);

// 描き直した絵：REDRAWN に無く、PICS の番号も同じなら、前の絵を見たことのある端末では古い絵のままになる
const git = (...a) => { try { return execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
const picsNo = (s) => (s.match(/jewel-survivor-bosses-(\d+)/) || [])[1];
const old = git('show', 'origin/main:sw.js');
if (old && picsNo(old) === picsNo(read('sw.js'))) {
  const redrawn = (read('sw.js').match(/const REDRAWN = \[([^\]]*)\]/) || ['', ''])[1];
  for (const p of git('diff', '--name-only', '--diff-filter=M', 'origin/main', '--', 'img/bosses', 'img/gear').split('\n').filter(Boolean)) {
    if (!redrawn.includes(`'./${p}'`)) bad.push(`${p} を描き直したのに、sw.js の REDRAWN に無い（前の絵を見た端末で古い絵のままになる）`);
  }
}

bad.forEach((x) => console.log('✗ ' + x));
console.log(bad.length ? `${bad.length} 件` : `ok（v${V}、起動に要る JS ${need.length} 本）`);
process.exit(bad.length ? 1 : 0);
