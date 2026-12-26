// 動かさずにわかること：版とファイルの一覧・書き間違いと使い残し（ESLint）・使われていない export と CSS・手引きやコードに書いた名前が実在するか
//@ on: always
//@ sec: 9
const fs = require('fs'), path = require('path');
const { execFileSync, spawnSync } = require('child_process');
const { ROOT, tally } = require('../lib.js'), R = require('../release.js');

const walk = (d) => fs.readdirSync(path.join(ROOT, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.posix.join(d, e.name)) : [path.posix.join(d, e.name)]));
const files = ['js', 'css', 'tools', 'docs', 'img', 'icons', '.github', '.claude'].flatMap(walk).concat(fs.readdirSync(ROOT).filter((f) => /\.\w+$/.test(f))), text = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const code = files.filter((f) => /\.(js|mjs|css|html|yml|webmanifest)$/.test(f) && !f.startsWith('.claude/')), src = Object.fromEntries(code.map((f) => [f, text(f)]));
const T = tally(), esc = (s) => s.replace(/[$.*+?^()[\]{}|\\]/g, '\\$&'), word = (w) => new RegExp(`(?<![\\w$-])${esc(w)}(?![\\w$-])`);

(async () => {
  // 版と一覧
  const v = R.target(), want = R.written(v), old = ['sw.js', 'index.html'].filter((f) => want[f] !== src[f]);
  T.ok('版とファイルの一覧', !old.length, old.length ? `${old.join('・')} が今のファイルと合わない（node tools/release.js stamp）` : `v${v}`);

  // 書き間違い・使い残し
  let ESLint = null;
  try { ({ ESLint } = require('eslint')); } catch { /* 入っていない環境 */ }
  if (ESLint) {
    const res = await new ESLint({ cwd: ROOT, overrideConfigFile: 'tools/eslint.config.mjs' }).lintFiles(['js', 'tools', 'sw.js']), L = res.flatMap((r) => r.messages.map((m) => `${path.relative(ROOT, r.filePath)}:${m.line} ${m.message}`));
    for (const m of L) T.ok('ESLint', false, m);
    T.ok(`ESLint（${res.length} ファイル）`, !L.length);
  } else for (const f of code.filter((x) => /\.m?js$/.test(x))) try { execFileSync('node', ['--check', path.join(ROOT, f)], { stdio: 'pipe' }); } catch (e) { T.ok(`文法 ${f}`, false, String(e.stderr).slice(0, 300)); }

  // import している名前が、相手のファイルで export されているか（動かさずに、つなぐところまでやってみる）
  const LINK = `const vm = require('vm'), fs = require('fs'), path = require('path'), M = new Map(), load = (f) => { if (!M.has(f)) M.set(f, new vm.SourceTextModule(fs.readFileSync(f, 'utf8'), { identifier: f })); return M.get(f); };
    (async () => { for (const f of process.argv.slice(1)) { const m = load(f); if (m.status === 'unlinked') await m.link((s, ref) => load(path.resolve(path.dirname(ref.identifier), s))).catch((e) => { console.log(String(e.stack).split('\\n').slice(0, 1).concat(e.message).join(' ')); process.exit(1); }); } })();`;
  const cut = spawnSync('node', ['--experimental-vm-modules', '--no-warnings', '-e', LINK, ...['js/main.js', 'js/enemy-old.js', 'js/bgm-old.js', 'js/draco-moves.js', 'tools/boss/index.js', 'tools/gear/bake.js', 'tools/gear/hall.js', 'tools/gear/case.js', 'tools/loot/bake.js', 'tools/beast-art.js'].map((f) => path.join(ROOT, f))], { encoding: 'utf8' });
  T.ok('import と export がかみ合う', !cut.status, cut.stdout + cut.stderr);

  // ほかのファイルが使っていない export（中だけで使うなら export は要らない。どこでも使っていなければ消す）
  const idle = [];
  for (const f of code.filter((x) => /^(js|tools)\/.*\.m?js$/.test(x))) {
    const names = [...src[f].matchAll(/^export (?:async )?(?:const|let|function\*?|class) +([\w$]+)/gm)].map((m) => m[1]).concat([...src[f].matchAll(/^export \{([^}]*)\}/gm)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s+as\s+/).pop()).filter(Boolean)));
    for (const n of names) if (!code.some((g) => g !== f && word(n).test(src[g]))) idle.push(`${f} ${n}`);
  }
  T.ok('使われていない export', !idle.length, idle);

  // どこにも出てこない CSS のクラス・id・変数・動き（`t-${…}` のように組み立てる名前は、前半が合えば使っているとみなす）
  const css = src['css/style.css'].replace(/\/\*[^]*?\*\//g, ''), page = code.filter((f) => f.startsWith('js/') || f === 'index.html').map((f) => src[f]).join('\n');
  const stems = [...new Set([...page.matchAll(/([A-Za-z][\w-]*)\$\{/g)].map((m) => m[1]))], used = (n) => word(n).test(page) || stems.some((s) => n.startsWith(s));
  const sel = [...css.matchAll(/([^{}]+)\{/g)].map((m) => m[1]).filter((s) => !s.trim().startsWith('@')).join('\n');
  const dead = [...new Set([...sel.matchAll(/[.#]([A-Za-z_][\w-]*)/g)].map((m) => m[0]))].filter((n) => !used(n.slice(1)));
  dead.push(...[...new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))].filter((n) => !css.includes(`var(${n}`) && !page.includes(n)));
  dead.push(...[...new Set([...css.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]))].filter((n) => (css.match(new RegExp(`(?<![\\w-])${n}(?![\\w-])`, 'g')) || []).length < 2 && !word(n).test(page)));
  T.ok('使われていない CSS', !dead.length, dead);

  // 各ファイルの 1 行目は、中身の説明（`head -qn1 js/*.js` で一覧になる）
  const bare = code.filter((f) => /^(js|tools)\/.*\.m?js$/.test(f) && !/^\/\/ .*[^\x00-\x7f]/.test(src[f]));
  T.ok('1 行目の説明', !bare.length, bare);

  // コードの中（説明も）に書いたファイルが、実在するか
  const base = new Set(files.map((f) => path.basename(f)));
  const gone = code.flatMap((f) => src[f].split('\n').flatMap((l, i) => [...l.matchAll(/(?<![\w.*〜-])(?!this\.)[A-Za-z][\w-]{2,}\.(?:m?js|md|html)\b/g)].filter((m) => !base.has(m[0])).map((m) => `${f}:${i + 1} ${m[0]}`)));
  T.ok('コードに書いたファイルがある', !gone.length, gone);

  // 手引きの `…` の中の名前とファイルが、コードに実在するか（命令の行は、使う道具のファイルだけを見る。* の入った書き方は見ない）
  const whole = code.map((f) => src[f]).join('\n'), lost = [];
  const isFile = /^[\w./-]+\.(m?js|md|html|css|yml|webp|png)$/, isCommand = /^(node|git|gh|npx|head|curl|\.claude|https?:|claude\/)/;
  const tools = (s) => s.match(/tools\/[\w/.-]+\.m?js/g) || [];
  const names = (s) => (s.replace(/\S*\*\S*/g, '').match(/-*[A-Za-z_$][\w$-]{2,}/g) || []).map((x) => x.replace(/-+$/, ''));
  const real = (s) => (isFile.test(s) ? files.some((f) => f === s || f.endsWith(`/${s}`)) : word(s).test(whole) || files.some((f) => f.includes(`/${s}.`)));
  for (const d of files.filter((f) => /^(docs\/.*|CLAUDE|AGENTS|README)\.md$/.test(f))) {
    let fence = false;
    text(d).split('\n').forEach((line, i) => {
      if (line.startsWith('```')) fence = !fence;
      const said = fence ? tools(line) : [...line.matchAll(/`([^`]+)`/g)].flatMap(([, s]) => [...tools(s), ...(isFile.test(s) ? [s] : isCommand.test(s) ? [] : names(s))]);
      for (const s of new Set(said)) if (!real(s)) lost.push(`${d}:${i + 1} ${s}`);
    });
  }
  T.ok('手引きに書いた名前がコードにある', !lost.length, lost);
  T.end();
})();
