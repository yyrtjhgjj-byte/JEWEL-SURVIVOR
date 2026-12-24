// 更新の点検：アプリを開いたまま新しい版を配り、自動の読み込み直しのあとに新しい版の JS・CSS・HTML が動くか。悪ければ終了コード 1
//   node tools/test/update.js [前の版のフォルダ]      （省くと今の版どうし。1 通り 30 秒ほど、3 通りを同時に回す）
// iPhone と同じ WebKit で見る（Chromium では、メモリに残った古い JS を使い回す不具合が出ない）。
// 要るもの：apt-get install -y webkit2gtk-driver（WebKitGTK と WebKitWebDriver）、xvfb、openssl
// 見るもの：アプリに戻ったときの自動の更新（auto）、ホームの「今すぐ更新」（button）、初めて入れて一度も開き直していないとき（first）
const https = require('https'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { spawn, execFileSync } = require('child_process');
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
process.removeAllListeners('warning');
const ROOT = path.resolve(__dirname, '../..'), PREV = path.resolve(process.argv[2] || ROOT);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'jsupd-'));
const MB = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser';
const kids = [], sleep = (t) => new Promise((r) => setTimeout(r, t));
const finish = (code) => {
  for (const p of kids) try { process.kill(-p.pid); } catch { /* もう終わっている */ }
  fs.rmSync(TMP, { recursive: true, force: true });
  process.exit(code);
};
if (!fs.existsSync(MB)) { console.log('WebKit が無い：apt-get install -y webkit2gtk-driver'); finish(1); }

// 版の写しを作り、どの版の JS・CSS・HTML が動いているか見えるように印を付ける
const MARK = { 'js/main.js': 'main', 'js/game.js': 'game', 'js/audio.js': 'audio' };
function copy(src, name, bump) {
  const d = path.join(TMP, name), at = (f) => path.join(d, f);
  const edit = (f, fn) => fs.writeFileSync(at(f), fn(fs.readFileSync(at(f), 'utf8')));
  for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'css', 'js', 'icons', 'img']) fs.cpSync(path.join(src, f), at(f), { recursive: true });
  for (const f in MARK) edit(f, (s) => `${s}\n(window.__ver = window.__ver || {}).${MARK[f]} = '${name}';\n`);
  edit('css/style.css', (s) => `${s}\n:root { --ver: ${name}; }\n`);
  edit('index.html', (s) => s.replace('<title>', `<meta name="ver" content="${name}"><title>`));
  if (!bump) return d;
  edit('sw.js', (s) => s.replace(/jewel-survivor-v\d+/, 'jewel-survivor-v99999'));
  fs.cpSync(path.join(ROOT, 'tools/test/files.js'), at('tools/test/files.js'), { recursive: true });
  execFileSync('node', [at('tools/test/files.js')], { env: { ...process.env, PRELOAD: '1' } });
  return d;
}

// GitHub Pages と同じ見出し（10 分の保存・ETag）で配る。dir を入れ替えると新しい版が配られる
const TYPE = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png' };
function serve(dir) {
  const s = { dir };
  s.srv = https.createServer({ key: fs.readFileSync(`${TMP}/k.pem`), cert: fs.readFileSync(`${TMP}/c.pem`) }, (q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'https://x').pathname), f = path.join(s.dir, u.endsWith('/') ? `${u}index.html` : u);
    if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    const b = fs.readFileSync(f), etag = `"${crypto.createHash('md5').update(b).digest('hex')}"`;
    const h = { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream', 'cache-control': 'max-age=600', etag };
    const same = q.headers['if-none-match'] === etag;
    r.writeHead(same ? 304 : 200, h);
    r.end(same ? undefined : b);
  });
  return new Promise((ok) => s.srv.listen(0, () => { s.url = `https://localhost:${s.srv.address().port}/`; ok(s); }));
}

async function check(how, port, A, B) {
  const s = await serve(A);
  const env = { ...process.env, WEBKIT_DISABLE_COMPOSITING_MODE: '1', LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', https_proxy: '', http_proxy: '', HTTPS_PROXY: '', HTTP_PROXY: '' };
  kids.push(spawn('xvfb-run', ['-a', '-s', '-screen 0 400x800x24', 'WebKitWebDriver', `--port=${port}`], { stdio: 'ignore', detached: true, env }));
  await sleep(2500);
  const wd = async (m, p, b) => {
    const { value } = await (await fetch(`http://127.0.0.1:${port}${p}`, { method: m, body: b && JSON.stringify(b) })).json();
    if (value && value.error) throw Error(`${value.error} ${value.message}`);
    return value;
  };
  const P = `/session/${(await wd('POST', '/session', { capabilities: { alwaysMatch: { acceptInsecureCerts: true, 'webkitgtk:browserOptions': { binary: MB, args: ['--automation'] } } } })).sessionId}`;
  const run = (script) => wd('POST', `${P}/execute/sync`, { script, args: [] });
  const until = async (script, sec) => {
    for (let i = 0; i < sec * 4; i++) {
      try { if (await run(script)) return true; } catch { /* 読み込み直している間 */ }
      await sleep(250);
    }
    return false;
  };
  await wd('POST', `${P}/url`, { url: s.url });
  await until('return !!window.__ver && !!navigator.serviceWorker.controller', 25);
  if (how !== 'first') {
    await wd('POST', `${P}/refresh`, {});
    await until('return !!window.__ver', 15);
  }
  await sleep(1500);
  await run("const b = document.getElementById('lok'); if (b) b.click()");
  await sleep(1200);
  const t0 = await run('return performance.timeOrigin');
  s.dir = B;
  await run(how === 'button' ? "document.getElementById('t-upd').click()" : "document.dispatchEvent(new Event('visibilitychange'))");
  const moved = await until(`return performance.timeOrigin !== ${t0} && !!window.__ver`, 20);
  await sleep(500);
  const v = await run("return { html: document.querySelector('meta[name=ver]').content, css: getComputedStyle(document.documentElement).getPropertyValue('--ver').trim(), ...window.__ver }");
  s.srv.close();
  return [moved && Object.values(v).every((x) => x === 'new'), how, moved ? '' : '読み込み直しが起きない', JSON.stringify(v)];
}

(async () => {
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', `${TMP}/k.pem`, '-out', `${TMP}/c.pem`, '-days', '2', '-subj', '/CN=localhost'], { stdio: 'ignore' });
  const A = copy(PREV, 'old', false), B = copy(ROOT, 'new', true), base = 20000 + (process.pid % 20000);
  const rows = await Promise.all(['auto', 'button', 'first'].map((how, i) => check(how, base + i, A, B).catch((e) => [false, how, e.message])));
  for (const [ok, ...r] of rows) console.log(ok ? 'ok' : 'NG', ...r);
  finish(rows.every((r) => r[0]) ? 0 : 1);
})();
