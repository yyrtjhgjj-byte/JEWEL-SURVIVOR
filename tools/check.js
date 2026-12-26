// 点検の入口：変えたファイル（公開中の main と比べて）から、要る点検を選んで並べて回す
//   node tools/check.js                      変えたファイルに合わせて選ぶ（全部通ると、release.js ship がこの中身を公開できる）
//   node tools/check.js screens bosses:void  名前で選ぶ（: のあとは、その点検に渡す値）
//   node tools/check.js all                  手で回すもの（manual）を除いて全部
//   node tools/check.js list                 点検の一覧（何を見るか・いつ回るか・秒数）
// 点検は tools/test/ に置き、先頭に書く：1 行目 何を見るか、「//@ on:」変えたら回すファイル（js/a.js>x,y なら x,y を渡す。always はいつも）、
// 「//@ parts:」分けて並べられる値、「//@ sec:」秒数、「//@ manual:」手で回すもの
const fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');
const { ROOT, git, serve } = require('./lib.js'), { servedHash, CHECKED } = require('./release.js');

const DIR = path.join(ROOT, 'tools/test');
const TESTS = fs.readdirSync(DIR).filter((f) => f.endsWith('.js')).map((f) => {
  const head = fs.readFileSync(path.join(DIR, f), 'utf8').split('\n').filter((l) => l.startsWith('//')), tag = (k) => (head.find((l) => l.startsWith(`//@ ${k}:`)) || '').slice(k.length + 5).trim();
  return { name: f.slice(0, -3), about: head[0].slice(3), on: tag('on').split(/\s+/).filter(Boolean).map((x) => x.split('>')), parts: tag('parts').split(/\s+/).filter(Boolean), sec: +tag('sec') || 60, manual: tag('manual') };
});
const re = (p) => new RegExp(`^${p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`);

// 変えたファイル。中身が一覧の書き直しだけの sw.js・index.html は数えない
function changed() {
  const bare = (s) => s.replace(/\/\/ LIST:START[^]*?\/\/ LIST:END/, '').replace(/<!-- JS:START -->[^]*?<!-- JS:END -->/, '').replace(/main\.js\?v=\d+/, '');
  const list = [...new Set([...git('diff', '--name-only', 'origin/main').split('\n'), ...git('ls-files', '-o', '--exclude-standard').split('\n')])].filter(Boolean);
  return list.filter((f) => !['sw.js', 'index.html'].includes(f) || bare(git('show', `origin/main:${f}`)).trim() !== bare(fs.readFileSync(path.join(ROOT, f), 'utf8')).trim());
}
// 点検 t を、変えたファイルに合わせて回すか：回さないなら null、全部なら []、一部なら渡す値
function need(t, files) {
  if (t.manual) return null;
  const own = files.some((f) => f === `tools/test/${t.name}.js` || f.startsWith(`tools/test/${t.name}/`)), args = new Set();
  let whole = own || t.on.some(([p]) => p === 'always');
  for (const [p, a] of t.on) if (files.some((f) => re(p).test(f))) { if (a) a.split(',').forEach((x) => args.add(x)); else whole = true; }
  return whole ? [] : args.size ? [...args] : null;
}

(async () => {
  const argv = process.argv.slice(2);
  if (argv[0] === 'list') {
    for (const t of TESTS) console.log(`${t.name.padEnd(11)}${t.manual ? `手で回す・${t.manual}` : `${t.sec} 秒`}\n    ${t.about}${t.on.length ? `\n    回るとき：${t.on.map(([p, a]) => (p === 'always' ? 'いつも' : p + (a ? `（${a}）` : ''))).join('  ')}` : ''}`);
    return;
  }
  const auto = !argv.length || argv[0] === 'all', files = changed(), jobs = [];
  const add = (t, args) => { const parts = args.length ? (t.parts.length ? args : [args.join()]) : t.parts.length ? t.parts : ['']; for (const p of parts) jobs.push({ t, arg: p, sec: t.sec / parts.length }); };
  if (auto) for (const t of TESTS) { const a = argv[0] === 'all' && !t.manual ? [] : need(t, files); if (a) add(t, a); } else {
    for (const x of argv) { const [n, a] = x.split(':'), t = TESTS.find((y) => y.name === n); if (!t) { console.error(`${n} という点検は無い（node tools/check.js list）`); process.exit(1); } add(t, a ? a.split(',') : []); }
  }
  // 1 つの点検が 4 画面ほどを同時に開くので、並べるのは CPU の半分まで。長いものから
  jobs.sort((a, b) => (b.t.name === 'static') - (a.t.name === 'static') || b.sec - a.sec);
  const LOG = fs.mkdtempSync(path.join(os.tmpdir(), 'check-')), PAR = Math.max(1, Math.floor(os.cpus().length / 2)), env = { ...process.env, BASE: process.env.BASE || serve() }, bad = [], t0 = Date.now();
  if (auto) console.log(`変えたファイル ${files.length}、点検 ${jobs.length}：${jobs.map((j) => j.t.name + (j.arg ? `:${j.arg}` : '')).join(' ')}`);
  const run = (j) => new Promise((done) => {
    const name = j.t.name + (j.arg ? `:${j.arg}` : ''), log = path.join(LOG, `${name.replace(/[^\w-]/g, '_').slice(0, 60)}.txt`), s = Date.now(), out = fs.openSync(log, 'w');
    spawn('node', [path.join(DIR, `${j.t.name}.js`), ...(j.arg ? [j.arg] : [])], { cwd: ROOT, env, stdio: ['ignore', out, out] }).on('exit', (code) => {
      const text = fs.readFileSync(log, 'utf8').trim().split('\n');
      console.log(`${code ? 'NG' : 'ok'}  ${name}  ${Math.round((Date.now() - s) / 1000)} 秒${code ? '' : `  ${text.at(-1).replace(/^ok\s*/, '').slice(0, 80)}`}`);
      if (code) { bad.push(name); const L = text.filter((l) => /NG|Error|✗/.test(l)); console.log((L.length ? L : text).slice(0, 15).map((l) => `      ${l.slice(0, 400)}`).join('\n') + `\n      全部は ${log}`); }
      done();
    });
  });
  if (jobs[0] && jobs[0].t.name === 'static') await run(jobs.shift());
  await Promise.all(Array.from({ length: PAR }, async () => { while (jobs.length && !(auto && bad.includes('static'))) await run(jobs.shift()); }));
  if (auto && !bad.length) fs.writeFileSync(CHECKED(), servedHash());
  console.log(bad.length ? `NG ${bad.join(' ')}（${Math.round((Date.now() - t0) / 1000)} 秒）` : `ok 全部通った（${Math.round((Date.now() - t0) / 1000)} 秒）`);
  process.exit(bad.length ? 1 : 0);
})();
