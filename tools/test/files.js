// 読み込むファイルの点検（ブラウザ不要。1 秒かからない）。悪いところがあれば終了コード 1
//   node tools/test/files.js
//   PRELOAD=1 node tools/test/files.js   index.html の先読みの一覧を、今の import に合わせて書き直す
// 見るもの：
//  1. main.js から import をたどって起動に要る JS が、全部 index.html の先読み（modulepreload）にあるか
//     （抜けると、その 1 本だけサーバーとの往復を待って起動が遅れる）。要らなくなったものが残っていないか
//  2. js/・css/ の全ファイルが sw.js の ASSETS にあるか（抜けるとオフラインで動かない）。無いファイルを書いていないか
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const need = ['js/main.js'];
for (const f of need) {
  for (const m of read(f).matchAll(/^\s*(?:import|export)\b[^;'"]*?\bfrom\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm)) {
    const g = path.posix.join(path.posix.dirname(f), m[1] || m[2]);
    if (!need.includes(g)) need.push(g);
  }
}
const html = read('index.html');
const link = (f) => `  <link rel="modulepreload" href="${f}">`;
if (process.env.PRELOAD) {
  const lines = html.split('\n'), at = lines.findIndex((l) => l.includes('rel="modulepreload"'));
  const rest = lines.filter((l) => !l.includes('rel="modulepreload"'));
  rest.splice(at, 0, ...need.map(link));
  fs.writeFileSync(path.join(ROOT, 'index.html'), rest.join('\n'));
  console.log(`先読みの一覧を書き直した（${need.length} 本）`);
  process.exit(0);
}
const bad = [];
const pre = [...html.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]);
for (const f of need) if (!pre.includes(f)) bad.push(`index.html の先読みに ${f} が無い（PRELOAD=1 node tools/test/files.js で書き直す）`);
for (const f of pre) if (!need.includes(f)) bad.push(`index.html の先読みに、起動で使わない ${f} がある`);

const saved = [...read('sw.js').matchAll(/'\.\/((?:js|css|icons)\/[^']+)'/g)].map((m) => m[1]);
for (const d of ['js', 'css']) for (const f of fs.readdirSync(path.join(ROOT, d))) if (/\.(js|css)$/.test(f) && !saved.includes(`${d}/${f}`)) bad.push(`sw.js の ASSETS に ${d}/${f} が無い`);
for (const f of saved) if (!fs.existsSync(path.join(ROOT, f))) bad.push(`sw.js の ASSETS にある ${f} が無い`);

bad.forEach((x) => console.log('✗ ' + x));
console.log(bad.length ? `${bad.length} 件` : `ok（起動に要る JS ${need.length} 本）`);
process.exit(bad.length ? 1 : 0);
