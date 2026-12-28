// 公開の道具：版とファイルの一覧を書く・公開する
//   node tools/release.js stamp                    版を上げ、sw.js と index.html の一覧を、実際のファイルから書き直す
//   node tools/release.js ship 文面.txt [PR.txt]   stamp → 点検 → コミット → PR → マージ → デプロイ → 公開版の確認 → 手元をそろえる
//     文面.txt はコミットの文面（1 行目が題）。PR.txt は PR の本文（省くと、文面の 2 行目から）
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { execFileSync, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const run = (c, a, o = {}) => execFileSync(c, a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28, ...o }).trim();
const git = (...a) => run('git', a);
const list = (d, re = /./) => fs.readdirSync(path.join(ROOT, d)).filter((f) => re.test(f)).sort();
const SERVED = ['js', 'css', 'img', 'icons', 'manifest.webmanifest', 'index.html', 'sw.js'];
const versionOf = (sw) => +(sw.match(/jewel-survivor-v(\d+)/) || [])[1] || 0;

// ---- 版と一覧
const LIST = /\/\/ LIST:START[^]*?\/\/ LIST:END/, HEAD = /<!-- JS:START -->[^]*?<!-- JS:END -->/, MAIN = /<script type="module" src="js\/main\.js[^"]*"><\/script>/;

// main.js から import をたどって、起動に要る JS を読む順に並べる
function needed() {
  const need = ['js/main.js'];
  for (const f of need) {
    for (const m of read(f).matchAll(/^\s*(?:import|export)\b[^;'"]*?\bfrom\s*['"]([^'"]+)['"]|^\s*import\s*['"]([^'"]+)['"]/gm)) {
      const g = path.posix.join(path.posix.dirname(f), m[1] || m[2]);
      if (!need.includes(g)) need.push(g);
    }
  }
  return need;
}

// 版 v のときの sw.js と index.html の中身
function written(v) {
  const q = (d, re) => list(d, re).map((f) => `'./${d}/${f}'`).join(', ');
  const mark = (d) => list(d, /\.webp$/).map((f) => `'${f.slice(0, -5)}':'${crypto.createHash('sha1').update(fs.readFileSync(path.join(ROOT, d, f))).digest('hex').slice(0, 6)}'`).join(',');
  const sw = `// LIST:START 版と、端末に持っておくファイルの一覧（tools/release.js が書く。手で直さない）
const CACHE = 'jewel-survivor-v${v}';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', ${q('css', /\.css$/)},
  ${q('js', /\.js$/)},
  ${q('icons', /\.png$/)},
  ${q('img/gems', /\.webp$/)},
  ${q('img/beasts', /\.webp$/)},
  ${q('img/loot', /\.webp$/)},
];
const PICS = {
  bosses: {${mark('img/bosses')}},
  gear: {${mark('img/gear')}},
};
// LIST:END`;
  const map = JSON.stringify({ imports: Object.fromEntries(list('js', /\.js$/).map((f) => [`./js/${f}`, `./js/${f}?v=${v}`])) });
  const html = `<!-- JS:START -->\n  <script type="importmap">${map}</script>\n  ${needed().map((f) => `<link rel="modulepreload" href="${f}?v=${v}">`).join('')}\n  <!-- JS:END -->`;
  return {
    'sw.js': read('sw.js').replace(LIST, () => sw),
    'index.html': read('index.html').replace(HEAD, () => html).replace(MAIN, () => `<script type="module" src="js/main.js?v=${v}"></script>`),
  };
}

// 公開中の版と、配るファイルが変わったか（一覧の部分は見比べない）
function published() {
  const bare = (s) => s.replace(LIST, '').replace(HEAD, '').replace(MAIN, ''), old = (f) => { try { return git('show', `origin/main:${f}`); } catch { return ''; } };
  const files = git('status', '--porcelain', '--', ...SERVED.slice(0, 5)) || git('diff', '--name-only', 'origin/main', '--', ...SERVED.slice(0, 5));
  return { v: versionOf(old('sw.js')), moved: !!files || ['sw.js', 'index.html'].some((f) => bare(old(f)).trim() !== bare(read(f)).trim()) };
}
const target = () => { const p = published(); return p.moved ? Math.max(p.v + 1, versionOf(read('sw.js'))) : p.v; };

function stamp() {
  const v = target(), w = written(v);
  for (const f in w) if (w[f] !== read(f)) fs.writeFileSync(path.join(ROOT, f), w[f]);
  console.log(`v${v}（一覧は今のファイルのとおり）`);
  return v;
}

// 配るファイルの中身をまとめた印。点検した中身と、公開する中身が同じかを見る
function servedHash() {
  const files = git('ls-files', '-co', '--exclude-standard', '--', ...SERVED).split('\n').filter((f) => f && fs.existsSync(path.join(ROOT, f))).sort();
  const h = crypto.createHash('sha1');
  for (const f of files) h.update(f).update(fs.readFileSync(path.join(ROOT, f)));
  return h.digest('hex');
}
const CHECKED = () => path.resolve(ROOT, git('rev-parse', '--git-path', 'checked'));

// ---- 公開
const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));
const say = (s) => console.log(`● ${s}`);
const stop = (s) => { console.error(`止めた：${s}`); process.exit(1); };
const gh = (p, body, method = body ? 'POST' : 'GET') => JSON.parse(run('gh', ['api', '-X', method, p, ...(body ? ['--input', '-'] : [])], body ? { input: JSON.stringify(body) } : {}) || 'null');

async function push(branch) {
  for (let i = 0; ; i++) {
    const r = spawnSync('git', ['push', '-q', '--force-with-lease', '-u', 'origin', branch], { cwd: ROOT, encoding: 'utf8' });
    if (!r.status) return;
    if (i === 4) stop(`push できない\n${r.stderr}`);
    await sleep(2 ** (i + 1));
  }
}

async function ship(msgFile, prFile) {
  const msg = fs.readFileSync(msgFile, 'utf8').trim(), [title, ...rest] = msg.split('\n');
  const body = prFile ? fs.readFileSync(prFile, 'utf8').trim() : rest.filter((l) => !/^(Co-Authored-By|Claude-Session):/i.test(l)).join('\n').trim();
  const branch = git('rev-parse', '--abbrev-ref', 'HEAD'), [owner, name] = git('remote', 'get-url', 'origin').replace(/\.git$/, '').split('/').slice(-2), repo = `repos/${owner}/${name}`;
  if (branch === 'main') stop('作業ブランチに移ってから');
  git('fetch', '-q', 'origin', 'main');
  // GitHub の枝に、手元に無いコミットがあれば、上書きせずに止まる
  let lack = '';
  try { git('fetch', '-q', 'origin', branch); lack = git('log', '--format=%h %s', `origin/${branch}`, '--not', 'HEAD', 'origin/main'); } catch { /* まだ GitHub に無い枝 */ }
  if (lack) stop(`GitHub の ${branch} に、手元に無いコミットがある（git merge origin/${branch} で取り込んでから）\n${lack}`);
  // 手元が古ければ進める（直したファイルと重なるときは git が断る）
  if (git('merge-base', 'HEAD', 'origin/main') !== git('rev-parse', 'origin/main')) try { git('merge', '-q', '--ff-only', 'origin/main'); } catch (e) { stop(`main に、ほかの変更が入っている（いったんコミットして、git merge origin/main で取り込んでから）\n${e.stderr}`); }

  const v = stamp();
  if (!fs.existsSync(CHECKED()) || fs.readFileSync(CHECKED(), 'utf8') !== servedHash()) {
    say('点検');
    if (spawnSync('node', ['tools/check.js'], { cwd: ROOT, stdio: 'inherit' }).status) stop('点検で落ちた');
  } else if (spawnSync('node', ['tools/check.js', 'static'], { cwd: ROOT, stdio: 'inherit' }).status) stop('点検で落ちた');

  // 決まった場所の外にある新しいファイルは、間違えて置いたものかもしれないので止める
  const odd = git('ls-files', '-o', '--exclude-standard').split('\n').filter((f) => f && !/^(js|css|img|icons|docs|tools|\.github|\.claude)\//.test(f));
  if (odd.length) stop(`新しいファイルの置き場所が変：${odd.join(' ')}`);
  git('add', '-A');
  if (!git('diff', '--cached', '--name-only', 'origin/main')) stop('変わったところが無い');
  // main の上に 1 つのコミットを作る。作業中のファイルには触らないので、途中で止まっても直したものは消えない
  const commit = run('git', ['commit-tree', git('write-tree'), '-p', 'origin/main', '-F', '-'], { input: `${msg}\n` });
  git('update-ref', `refs/heads/${branch}`, commit);
  console.log(git('show', '--stat=100', '--format=%s', commit).split('\n').slice(-12).join('\n'));
  await push(branch);

  const open = gh(`${repo}/pulls?state=open&head=${owner}:${branch}`);
  const pr = open[0] || gh(`${repo}/pulls`, { title, head: branch, base: 'main', body });
  say(`PR #${pr.number}`);
  let merged = null;
  for (let i = 0; !merged; i++) {
    try { merged = gh(`${repo}/pulls/${pr.number}/merge`, { merge_method: 'squash', commit_title: `${title} (#${pr.number})`, commit_message: rest.join('\n').trim() }, 'PUT'); } catch (e) { if (i === 5) stop(`マージできない\n${e.message}`); await sleep(4); }
  }
  say(`マージ ${merged.sha.slice(0, 7)}`);

  // デプロイ。GitHub 側の遅れで落ちることがあるので、間を空けて 4 度まで新しく起動し直す（失敗した実行のやり直しは、ファイルが 2 つになって必ず落ちる）
  let done = null, failed = 0, tries = 0;
  for (let i = 0; !done && i < 200; i++) {
    await sleep(5);
    const r = gh(`${repo}/actions/runs?branch=main&head_sha=${merged.sha}&per_page=5`).workflow_runs[0];
    if (!r || r.status !== 'completed' || r.id === failed) continue;
    if (r.conclusion === 'success') done = r;
    else if (++tries > 4) stop(`デプロイが落ちた ${r.html_url}`);
    else { failed = r.id; await sleep(tries * 15); run('gh', ['api', '-X', 'POST', `${repo}/actions/workflows/pages.yml/dispatches`, '-f', 'ref=main']); }
  }
  if (!done) stop('デプロイが終わらない');
  const url = `https://${owner}.github.io/${name}/sw.js`;
  let live = 0;
  for (let i = 0; live !== v && i < 24; i++) { if (i) await sleep(5); live = versionOf(run('curl', ['-s', `${url}?${Date.now()}`])); }
  if (live !== v) stop(`公開版が v${live} のまま（v${v} のはず）`);

  // 手元をそろえる：マージされた中身が手元と同じだと確かめてから、枝の位置だけを main に合わせる
  git('fetch', '-q', 'origin', 'main');
  if (git('diff', '--name-only', commit, 'origin/main')) stop('公開はできたが、main の中身が手元と違う（ほかの変更が入った）。git merge で取り込む');
  git('reset', '-q', '--soft', 'origin/main');
  await push(branch);
  say(`公開版に反映済み（v${v}、PR #${pr.number}）`);
}

module.exports = { written, target, versionOf, servedHash, CHECKED, SERVED };
if (require.main === module) {
  const [cmd, ...a] = process.argv.slice(2);
  if (cmd === 'stamp') stamp();
  else if (cmd === 'ship' && a[0]) ship(...a);
  else { console.log(read('tools/release.js').split('\n').slice(0, 4).join('\n')); process.exit(1); }
}
