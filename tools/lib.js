// 点検・測定・書き出しの共通部分：サーバーを立てる・ページを開く・仕事を並べて回す・合否を数える
const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 28 }).trim();

// 配るだけのサーバー。使う側が終われば一緒に消えるので、止め忘れない。前の版を配るときも、道具（tools/）だけは今のものを渡す
const TYPE = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
let ports = 0;
function serve(dir = ROOT) {
  const port = 20000 + (process.pid % 20000) + ports++ * 20001;
  http.createServer((q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'http://x').pathname), f = path.join(u.startsWith('/tools/') ? ROOT : dir, u.endsWith('/') ? `${u}index.html` : u);
    fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(e ? undefined : b); });
  }).listen(port).unref();
  return `http://localhost:${port}`;
}

// 見る版：省くと今の作業フォルダ、BASE=prev で公開中の版（prevDir）、BASE=<URL> でそこ
let base = null;
const here = () => (base ||= process.env.BASE === 'prev' ? serve(prevDir()) : process.env.BASE || serve());

// 前の版（公開中の main）を取り出したフォルダ。PREV=<フォルダか版> で変えられる
function prevDir(ref = process.env.PREV || 'origin/main') {
  if (fs.existsSync(path.join(ref, 'index.html'))) return path.resolve(ref);
  const sha = git('rev-parse', '--short', ref), dir = path.join(os.tmpdir(), `jewel-prev-${sha}`);
  if (!fs.existsSync(path.join(dir, 'index.html'))) {
    // 別の名前で取り出してから名前を変える（並べて回した点検どうしが、書きかけのフォルダを見ないように）
    const tmp = fs.mkdtempSync(`${dir}-`);
    execFileSync('bash', ['-c', `git archive ${sha} index.html sw.js manifest.webmanifest css js img icons | tar -x -C '${tmp}'`], { cwd: ROOT });
    try { fs.renameSync(tmp, dir); } catch { fs.rmSync(tmp, { recursive: true, force: true }); }
  }
  return dir;
}

// ブラウザー。fast：描画のいらない計測、gl：宝石を描く（どの機械でも同じ絵になるように、ソフトウェアの WebGL）、sound：音を鳴らす
const ARGS = { fast: ['--disable-gpu', '--disable-software-rasterizer'], gl: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], sound: ['--autoplay-policy=no-user-gesture-required'] };
// ブラウザーを使わない点検は、Playwright の無い機械でも動く
function playwright() {
  try { return require('playwright'); } catch { console.error('NG この点検には Playwright が要る（npm i -g playwright と npx playwright install chromium）'); process.exit(1); }
}
async function launch(...kinds) {
  const b = await playwright().chromium.launch({ args: kinds.flatMap((k) => ARGS[k]) }), make = b.newContext.bind(b);
  // 調べもの用：INIT=ファイル で、どの点検のページにも先に読ませる
  if (process.env.INIT) {
    b.newContext = async (o) => { const c = await make(o); await c.addInitScript({ path: process.env.INIT }); return c; };
    b.newPage = async (o) => (await b.newContext(o)).newPage();
  }
  return b;
}

// ページの中で最初に動かすもの。still：画面の更新を止める（update は自分で回す）、seeded：乱数を決まった並びにする
const still = () => { window.requestAnimationFrame = () => 0; };
const seeded = () => { let s = 777; Math.random = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); };

// ページの中のエラーを onErr へ：例外・console.error（ラン中の例外は main.js の loop が受けて、ここへ出す）・届かなかったファイル（画像の場所の書き間違いなど）
function hear(p, onErr) {
  const at = (s) => String(s || '').replace(/https?:\/\/localhost:\d+/g, '');
  p.on('pageerror', (e) => onErr(`${e.message} @ ${at(e.stack).split('\n').slice(1, 3).map((l) => l.trim()).join(' | ')}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/WebGL|swiftshader|GPU stall|vibrate|ERR_|Failed to load resource/i.test(m.text())) onErr(at(m.text()).slice(0, 400)); });
  p.on('response', (r) => { const u = new URL(r.url()); if (r.status() === 404 && u.origin === new URL(p.url()).origin) onErr(`ファイルがない ${u.pathname}`); });
}

// ページを開き、起動するまで待つ。q は「?auto=ruby…」（ランを始める）か空（タイトル）。エラーは onErr（省くと画面に出す）へ
async function open(b, q = '', { size = [390, 844], init = [], context = {}, base: at = here(), wait = q.includes('auto=') ? '__game' : '__save', onErr = (m) => console.log('ERR', m) } = {}) {
  const p = await (await b.newContext({ viewport: { width: size[0], height: size[1] }, serviceWorkers: 'block', ...context })).newPage();
  hear(p, onErr);
  for (const f of [init].flat()) await p.addInitScript(f);
  await p.goto(`${at}/${q}`);
  await p.waitForFunction((k) => window[k], wait);
  return p;
}

// 動く場面を等間隔のコマに撮る：act() で始めて、ms の間を n 枚に分け、out_00.jpg… に残す（始まりと終わりの画像には、途中の崩れが写らない）
async function film(p, out, ms, n, act = () => {}) {
  const c = await p.context().newCDPSession(p), F = [];
  c.on('Page.screencastFrame', (f) => { F.push([Date.now(), f.data]); c.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  await c.send('Page.startScreencast', { format: 'jpeg', quality: 85 });
  await act();
  const t0 = Date.now();
  await p.waitForTimeout(ms);
  await c.send('Page.stopScreencast');
  for (let i = 0; i < n; i++) { const t = t0 + ((i + 0.5) * ms) / n, f = F.reduce((a, q) => (Math.abs(q[0] - t) < Math.abs(a[0] - t) ? q : a)); fs.writeFileSync(`${out}_${String(i).padStart(2, '0')}.jpg`, Buffer.from(f[1], 'base64')); }
}

// 仕事を n 個ずつ同時に回す
const pool = (list, n, fn) => { const q = [...list]; return Promise.all(Array.from({ length: Math.min(n, q.length) }, async (_, i) => { while (q.length) await fn(q.shift(), i); })); };

// 合否：ok(名前, 正しいか, 添える値) で 1 行ずつ出し、end() で数をまとめて終わる（悪いところがあれば終了コード 1）
function tally() {
  let bad = 0, all = 0;
  const text = (v) => (v === undefined || v === '' ? '' : `  ${typeof v === 'string' ? v : JSON.stringify(v)}`);
  return {
    ok(name, good, v) { all++; if (!good) bad++; console.log(`${good ? 'ok' : 'NG'}  ${name}${text(v)}`); return good; },
    err(name) { return (m) => this.ok(`${name} でエラー`, false, m); },
    get bad() { return bad; },
    end(note = '') { console.log(bad ? `NG ${bad} 件（${all} 件中）` : `ok ${all} 件${note && `　${note}`}`); process.exit(bad ? 1 : 0); },
  };
}

module.exports = { ROOT, git, serve, here, prevDir, launch, open, hear, film, still, seeded, pool, tally };
