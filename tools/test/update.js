// 更新：アプリを開いたまま新しい版を配ると、自動の読み込み直しのあとに新しい JS・CSS・HTML が動き、描き直した絵だけが取り直されるか。iPhone と同じ WebKit で見る（Chromium では、メモリに残った古い JS を使い回す不具合が出ない）
//@ on: sw.js index.html js/main.js tools/release.js
//@ sec: 45
// 使い方：node tools/test/update.js   （前の版も今の中身で作る。PREV=origin/main で、公開中の版から上げる。要るもの：apt-get install -y webkit2gtk-driver xvfb）
// 見るもの：アプリに戻ったときの自動の更新（auto）、ホームの「今すぐ更新」（button）、初めて入れて一度も開き直していないとき（first）
const https = require('https'), fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { spawn, execFileSync } = require('child_process');
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
process.removeAllListeners('warning');
const { ROOT, prevDir } = require('../lib.js'), FROM = process.env.PREV ? prevDir() : ROOT;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'jsupd-'));
const MB = '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser';
const kids = [], sleep = (t) => new Promise((r) => setTimeout(r, t));
const finish = (code) => {
  for (const p of kids) try { process.kill(-p.pid); } catch { /* もう終わっている */ }
  fs.rmSync(TMP, { recursive: true, force: true });
  process.exit(code);
};
if (!fs.existsSync(MB)) { console.log('ok 見送り：WebKit が無い（apt-get install -y webkit2gtk-driver xvfb）'); finish(0); }

// 版の写しを作り、どの版の JS・CSS・HTML が動いているか見えるように印を付ける
const REDRAW = ['img/bosses/boss1.webp', 'img/bosses/boss2.webp', 'img/bosses/boss3.webp'];
const MARK = { 'js/main.js': 'main', 'js/game.js': 'game', 'js/audio.js': 'audio' };
function copy(src, name, bump) {
  const d = path.join(TMP, name), at = (f) => path.join(d, f);
  const edit = (f, fn) => fs.writeFileSync(at(f), fn(fs.readFileSync(at(f), 'utf8')));
  for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'css', 'js', 'icons', 'img']) fs.cpSync(path.join(src, f), at(f), { recursive: true });
  for (const f in MARK) edit(f, (s) => `${s}\n(window.__ver = window.__ver || {}).${MARK[f]} = '${name}';\n`);
  edit('css/style.css', (s) => `${s}\n:root { --ver: ${name}; }\n`);
  edit('index.html', (s) => s.replace('<title>', `<meta name="ver" content="${name}"><title>`));
  if (!bump) return d;
  // ボスの絵を 1 枚、別の絵に描き直したことにして、版を上げる
  fs.copyFileSync(at(REDRAW[1]), at(REDRAW[0]));
  fs.cpSync(path.join(ROOT, 'tools/release.js'), at('tools/release.js'));
  const w = require(at('tools/release.js')).written(99999);
  for (const f in w) fs.writeFileSync(at(f), w[f]);
  return d;
}

// GitHub Pages と同じ見出し（10 分の保存・ETag）で配る。dir を入れ替えると新しい版が配られる
const TYPE = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png' };
function serve(dir) {
  const s = { dir, asked: [] };
  s.srv = https.createServer({ key: fs.readFileSync(`${TMP}/k.pem`), cert: fs.readFileSync(`${TMP}/c.pem`) }, (q, r) => {
    const u = decodeURIComponent(new URL(q.url, 'https://x').pathname), f = path.join(s.dir, u.endsWith('/') ? `${u}index.html` : u);
    if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
    s.asked.push(u.slice(1));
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
  // 描画の部品の作り置きは使わない（別の CPU で作ったものが残っていると、ブラウザごと落ちる）
  const env = { ...process.env, MESA_SHADER_CACHE_DISABLE: 'true', WEBKIT_DISABLE_COMPOSITING_MODE: '1', LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', https_proxy: '', http_proxy: '', HTTPS_PROXY: '', HTTP_PROXY: '' };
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
  s.asked.length = 0;
  await run(how === 'button' ? "document.getElementById('t-upd').click()" : "document.dispatchEvent(new Event('visibilitychange'))");
  const moved = await until(`return performance.timeOrigin !== ${t0} && !!window.__ver`, 20);
  await sleep(500);
  const v = await run("return { html: document.querySelector('meta[name=ver]').content, css: getComputedStyle(document.documentElement).getPropertyValue('--ver').trim(), ...window.__ver }");
  // 描き直した絵は新しいものが、描き直していない絵は端末にある分がそのまま出るか
  const pic = await run(`return fetch('${REDRAW[0]}').then((r) => r.arrayBuffer()).then((b) => crypto.subtle.digest('SHA-1', b)).then((d) => [...new Uint8Array(d)].map((x) => x.toString(16).padStart(2, '0')).join(''))`);
  const fresh = pic === crypto.createHash('sha1').update(fs.readFileSync(path.join(B, REDRAW[0]))).digest('hex'), again = s.asked.filter((f) => f.startsWith('img/bosses/') && f !== REDRAW[0]).length;
  s.srv.close();
  return [moved && Object.values(v).every((x) => x === 'new') && fresh && !again, how, moved ? '' : '読み込み直しが起きない', JSON.stringify(v), fresh ? '' : '描き直した絵が古いまま', again ? `ほかの絵を ${again} 枚取り直した` : ''];
}

(async () => {
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', `${TMP}/k.pem`, '-out', `${TMP}/c.pem`, '-days', '2', '-subj', '/CN=localhost'], { stdio: 'ignore' });
  const A = copy(FROM, 'old', false), B = copy(ROOT, 'new', true), base = 20000 + (process.pid % 20000);
  const rows = await Promise.all(['auto', 'button', 'first'].map((how, i) => check(how, base + i, A, B).catch((e) => [false, how, e.message])));
  for (const [ok, ...r] of rows) console.log(ok ? 'ok' : 'NG', ...r);
  finish(rows.every((r) => r[0]) ? 0 : 1);
})();
