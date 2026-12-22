// 描画の軽量化の確かめ：前の版と今の版を、同じ乱数・同じ時計で動かし、同じ瞬間の画面を画素で比べて、描画命令の数・絵を貼る面積・時間も測る。
//   git worktree add --detach <前の版のフォルダ> origin/main して、そこで http-server -p 8125 を動かしておく
//   node tools/test/perf-diff.js "名前=stage=void&t=300&build=ruby,opal:evo|…" [画像を残すフォルダ]
const { chromium } = require('playwright');
const fs = require('fs');
const OLD = process.env.OLD || 'http://localhost:8125', NEW = process.env.BASE || 'http://localhost:8123';
const list = (process.argv[2] || 'A=stage=wastes&t=400&build=ruby,sapphire,aquamarine,garnet:evo|B=stage=void&t=500&chaos&build=all:evo').split('|'), out = process.argv[3];
if (out) fs.mkdirSync(out, { recursive: true });

// 時計と乱数を固定し、requestAnimationFrame を止める
const freeze = () => {
  let s = 4242, t = 1000;
  Math.random = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  window.__now = performance.now.bind(performance);
  performance.now = () => t;
  window.__tick = (d) => { t += d; };
  window.requestAnimationFrame = () => 0;
};
// 周りに敵を集めながら n コマ進める。命令の数え方も入れる
const prepare = () => {
  const g = window.__game, types = [...new Set(g.wave()[1])];
  g.autoRes = () => {};
  g.gainXp = () => {};
  window.__adv = (n) => {
    for (let i = 0; i < n; i++) {
      if (g.modalQueue) g.modalQueue.length = 0;
      g.state = 'play';
      if (i % 12 === 0) {
        let k = 0;
        for (const e of g.enemies) if (e.alive && g.inView(e, 0)) k++;
        for (; k < 110; k++) {
          const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 260, e = g.spawnEnemy(types[k % types.length], g.player.x + Math.cos(a) * d, g.player.y + Math.sin(a) * d);
          if (e) e.hp = e.maxHp = e.maxHp * 6;
        }
      }
      g.update(1 / 60);
      window.__tick(1000 / 60);
    }
  };
  window.__adv(420);
};
const shot = () => { const g = window.__game; window.__adv(60); g.render(); return [g.canvas.toDataURL(), [g.enemies.length, g.kills, g.fx.parts.length, Math.round(g.player.x * 100)].join()]; };
const time = () => { const g = window.__game, o = []; window.__adv(9); for (let i = 0; i < 6; i++) { const a = window.__now(); g.render(); g.ctx.getImageData(0, 0, 1, 1); o.push(window.__now() - a); } return o.slice(1); };
const count = () => {
  const g = window.__game, c = g.ctx, P = CanvasRenderingContext2D.prototype, keep = {}, gt = P.getTransform, F = 12;
  let ops = 0, px = 0;
  for (const k of Object.getOwnPropertyNames(P)) {
    const d = keep[k] = Object.getOwnPropertyDescriptor(P, k);
    if (typeof d.value === 'function') {
      P[k] = function (...a) {
        if (this === c) {
          ops++;
          if (k === 'drawImage') { const m = gt.call(c), w = a[7] ?? a[3] ?? a[0].width, h = a[8] ?? a[4] ?? a[0].height; px += Math.min(1, Math.abs(w * h * (m.a * m.d - m.b * m.c)) / (c.canvas.width * c.canvas.height)); }
        }
        return d.value.apply(this, a);
      };
    } else if (d.set) Object.defineProperty(P, k, { get: d.get, set(v) { if (this === c) ops++; d.set.call(this, v); }, configurable: true });
  }
  for (let i = 0; i < F; i++) { window.__adv(5); g.render(); }
  for (const k in keep) Object.defineProperty(P, k, keep[k]);
  return [Math.round(ops / F), +(px / F).toFixed(2)];
};
const compare = async ([a, b]) => {
  const load = async (u) => { const i = new Image(); i.src = u; await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const x = k.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, k.width, k.height).data; };
  const A = await load(a), B = await load(b);
  let sum = 0, big = 0;
  for (let i = 0; i < A.length; i += 4) { const e = Math.max(Math.abs(A[i] - B[i]), Math.abs(A[i + 1] - B[i + 1]), Math.abs(A[i + 2] - B[i + 2])); sum += e; if (e > 24) big++; }
  return [sum / (A.length / 4), (big / (A.length / 4)) * 100];
};

(async () => {
  const b = await chromium.launch();
  const mid = (A) => A.sort((x, y) => x - y)[A.length >> 1].toFixed(1);
  for (const it of list) {
    const at = it.indexOf('='), name = it.slice(0, at), P = await Promise.all([OLD, NEW].map(async (base) => {
      const p = await (await b.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
      p.on('pageerror', (e) => console.log('ERR', base, e.message));
      await p.addInitScript(freeze);
      await p.goto(`${base}/?auto=ruby&god&bot&${it.slice(at + 1)}`);
      await p.waitForFunction(() => window.__game);
      await p.evaluate(prepare);
      return p;
    }));
    let same = true, mean = 0, worst = 0;
    for (let i = 0; i < 4; i++) {
      const S = await Promise.all(P.map((p) => p.evaluate(shot))), d = await P[1].evaluate(compare, [S[0][0], S[1][0]]);
      same = same && S[0][1] === S[1][1];
      mean += d[0] / 4;
      worst = Math.max(worst, d[1]);
      if (out) S.forEach((s, k) => fs.writeFileSync(`${out}/${name}-${i}-${k ? 'new' : 'old'}.png`, Buffer.from(s[0].split(',')[1], 'base64')));
    }
    const C = await Promise.all(P.map((p) => p.evaluate(count))), T = [[], []];
    for (let k = 0; k < 12; k++) for (const j of k % 2 ? [0, 1] : [1, 0]) T[j].push(...await P[j].evaluate(time));
    console.log(`${name}: ${same ? '同じ場面' : '場面が違う（比べられない）'}  画素の差 平均 ${mean.toFixed(3)}/255・目立つ所 ${worst.toFixed(3)}%  命令 ${C[0][0]}→${C[1][0]}  絵の面積 ${C[0][1]}→${C[1][1]} 画面分  描画 ${mid(T[0])}→${mid(T[1])}ms`);
    for (const p of P) await p.close();
  }
  await b.close();
})();
