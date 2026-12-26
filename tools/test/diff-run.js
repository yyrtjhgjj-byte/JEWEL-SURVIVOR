// 前の版との比べ（動き）：公開中の版と今の版を同じ乱数・同じ時計で動かし、ランの中身（敵・弾・予告・アイテム・粒・数字・乱数を引いた回数・効果音の順番）と画面の画素が、完全に同じか。遊びを変えない書き直しをしたとき
//@ manual: 1/4 ずつ 4 つ並べて 3 分
// 使い方：node tools/test/diff-run.js 0/4                                            （一式を 4 つに分けたうちの 1 つめ）
//         node tools/test/diff-run.js "名前=stage=void&t=500&chaos&build=all:evo|…"   （場面を選んで）
//   SET=stage,end,weapon,mode で一式の種類（ステージの始め・終わり・ウェポン・モード）、N で進めるコマの数、IMG で何コマおきに画素を比べるか、
//   SKIP=名前,名前 で比べない項目（今の版で足した項目など）、PREV=<フォルダか版> で比べる相手
const { here, serve, prevDir, launch } = require('../lib.js');

const OLD = serve(prevDir()), NEW = here();
const part = process.argv.slice(2).find((a) => /^\d+\/\d+$/.test(a)) || '0/1';
const given = process.argv.slice(2).find((a) => a.includes('='));
const [K, OF] = part.split('/').map(Number);
const N = +(process.env.N || 900), IMG = +(process.env.IMG || 60);

// 時計と乱数を固定し、requestAnimationFrame を止める。__on の間だけ決まった乱数を返し、引いた回数を数える
const freeze = () => {
  let s = 4242, t = 1000, idle = 99;
  window.__on = true;
  window.__rn = 0;
  Math.random = () => {
    // 止めている間に裏で描く絵（瓦礫など）も、両方で同じ模様になるように
    if (!window.__on) return (idle = (idle * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    window.__rn++;
    return (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  };
  window.__reseed = () => { s = 4242; window.__rn = 0; };
  performance.now = () => t;
  Date.now = () => 1790000000000 + t;
  window.__tick = (d) => { t += d; };
  window.requestAnimationFrame = () => 0;
};

// 音は実時間で間引くので鳴らさず、呼ばれた順番だけを覚える
const prepare = async () => {
  const g = window.__game, { audio } = await import('/js/audio.js'), proto = Object.getPrototypeOf(audio);
  window.__snd = 0;
  for (const k of Object.getOwnPropertyNames(proto)) {
    if (k === 'constructor' || typeof Object.getOwnPropertyDescriptor(proto, k).value !== 'function') continue;
    audio[k] = () => { if (window.__on) for (let i = 0; i < k.length; i++) window.__snd = Math.imul(window.__snd ^ k.charCodeAt(i), 0x01000193); };
  }
  g.autoRes = () => {};
  g.frame = () => {};
  window.__reseed();
  window.__on = false;
};

// from コマ目から n コマ進め、15 コマおきにランの中身、IMG コマおきに画素を、それぞれ 1 つの数にまとめて返す。crowd なら周りに敵を集める
const drive = ([from, n, IMG, crowd, skip]) => {
  const g = window.__game, FNV = 0x01000193, out = [], bits = new DataView(new ArrayBuffer(8));
  class Sum {
    h = 0x811c9dc5;
    num(v) { bits.setFloat64(0, v); this.h = Math.imul(this.h ^ bits.getInt32(0), FNV); this.h = Math.imul(this.h ^ bits.getInt32(4), FNV); }
    str(v) { for (let i = 0; i < v.length; i++) this.h = Math.imul(this.h ^ v.charCodeAt(i), FNV); }
    // 深さ depth まで中の物も見る。_ で始まる名前は、描くための覚え書きなので比べない
    any(v, depth) {
      if (typeof v === 'number') this.num(v);
      else if (typeof v === 'string') this.str(v);
      else if (typeof v === 'boolean') this.num(v ? 1 : 0);
      else if (v && depth > 0 && typeof v === 'object' && !(v instanceof Set) && !(v instanceof Map) && !v.nodeType) this.obj(v, depth - 1);
    }
    obj(o, depth) {
      if (Array.isArray(o)) { this.num(o.length); for (const v of o) this.any(v, depth); return; }
      for (const k of Object.keys(o).filter((x) => x[0] !== '_' && !skip.includes(x)).sort()) if (o[k] !== undefined && typeof o[k] !== 'function') { this.str(k); this.any(o[k], depth); }
    }
  }
  const sum = (f) => { const S = new Sum(); f(S); return S.h >>> 0; };
  const state = () => {
    const r = {};
    const lists = {
      敵: [g.enemies, 0], 弾: [g.projs, 1], 範囲: [g.areas, 1], 敵弾: [g.ebullets, 0], 予告: [g.warns, 0], アイテム: [g.pickups, 0],
      粒: [g.fx.parts, 0], 数字: [g.fx.texts, 0], 輪: [g.fx.rings, 0], 稲妻: [g.fx.bolts, 2], 自機: [[g.player], 0], ギミック: [[g.hazards], 1],
    };
    for (const k in lists) r[k] = sum((S) => S.obj(lists[k][0], lists[k][1] + 1));
    r.ラン = sum((S) => { for (const k of Object.keys(g).sort()) if (k[0] !== '_' && !skip.includes(k) && ['number', 'string', 'boolean'].includes(typeof g[k])) { S.str(k); S.any(g[k], 0); } });
    r.乱数の回数 = window.__rn;
    r.音 = window.__snd;
    r.数 = `敵 ${g.enemies.length} 弾 ${g.projs.length} 粒 ${g.fx.parts.length}`;
    return r;
  };
  for (let i = from; i < from + n; i++) {
    window.__on = true;
    if (crowd && i % 12 === 0 && g.state === 'play' && !g.rush) {
      const types = [...new Set(g.wave()[1])];
      let k = 0;
      for (const e of g.enemies) if (e.alive && g.inView(e, 0)) k++;
      for (; k < 110; k++) {
        const a = Math.random() * Math.PI * 2, d = 90 + Math.random() * 260, e = g.spawnEnemy(types[k % types.length], g.player.x + Math.cos(a) * d, g.player.y + Math.sin(a) * d);
        if (e) e.hp = e.maxHp = e.maxHp * 6;
      }
    }
    if (g.state === 'play' || g.state === 'dying') g.update(1 / 60);
    window.__tick(1000 / 60);
    if (i % IMG === IMG - 1) {
      g.render();
      const d = new Uint32Array(g.ctx.getImageData(0, 0, g.canvas.width, g.canvas.height).data.buffer);
      let h = 0x811c9dc5;
      for (let j = 0; j < d.length; j++) h = Math.imul(h ^ d[j], FNV);
      out.push([i, { 画素: h >>> 0 }]);
    }
    window.__on = false;
    if (i % 15 === 14) out.push([i, state()]);
    if (g.state === 'over') break;
  }
  return { out, last: `${g.time.toFixed(0)} 秒 Lv${g.level} 撃破 ${g.kills} ${g.state}` };
};

// 一式の場面
const allScenes = async (b) => {
  const p = await b.newPage();
  await p.goto(`${OLD}/`);
  const D = await p.evaluate(async () => {
    const S = await import('/js/stages.js'), { WEAPON_IDS } = await import('/js/data.js');
    return { stages: S.STAGES.map((s) => [s.id, s.time, s.no]), finales: S.FINALE_STAGES.map((s) => s.id), weapons: WEAPON_IDS };
  });
  await p.close();
  const set = (process.env.SET || 'stage,end,weapon,mode').split(','), list = [];
  if (set.includes('stage')) for (const [id, , no] of D.stages) list.push([`STAGE ${no} の始め`, `stage=${id}&auto=ruby`]);
  if (set.includes('end')) for (const [id, time, no] of D.stages) list.push([`STAGE ${no} の終わり`, `stage=${id}&auto=ruby&god&t=${Math.max(0, time - 4)}&build=all:evo${no % 2 ? '&chaos' : ''}`]);
  if (set.includes('weapon')) for (const w of D.weapons) list.push([w, `stage=wastes&auto=ruby&god&t=300&build=${w}`], [`${w}（進化）`, `stage=void&auto=ruby&god&t=300&build=${w}:evo`]);
  if (set.includes('mode')) {
    for (const id of D.finales) list.push([id, `stage=${id}&auto=ruby&god&rush=ruby,opal,garnet/topaz/2`]);
    for (const m of ['hyper', 'hurry', 'endless']) list.push([m, `stage=void&auto=ruby&god&t=200&${m}`]);
    list.push(['賢者の石', 'stage=wastes&auto=philos&god&t=300'], ['秘宝', 'stage=ice&auto=ruby&t=300&god&art=grail&build=ruby,sapphire,jade:evo']);
  }
  return list;
};

(async () => {
  const b = await launch(), T0 = Date.now();
  const list = (given ? given.split('|').map((x) => x.split(/=(.*)/s)) : await allScenes(b)).filter((_, i) => i % OF === K);
  let bad = 0;
  for (const [name, q] of list) {
    const errs = [];
    const pages = await Promise.all([OLD, NEW].map(async (base) => {
      const p = await (await b.newContext({ viewport: { width: 390, height: 664 }, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage();
      p.on('pageerror', (e) => errs.push(e.message));
      await p.addInitScript(freeze);
      await p.goto(`${base}/?auto=ruby&bot&${q}`.replace(/auto=ruby&(?=.*auto=)/, ''));
      await p.waitForFunction(() => window.__game, null, { timeout: 20000 }).catch(() => { throw new Error(`${name}：始まらない ${errs.join()}`); });
      await p.evaluate(prepare);
      return p;
    }));
    let diff = '', last = '';
    for (let i = 0; i < N && !diff; i += 300) {
      // 途中で読み込みを始めた絵が、両方とも届いてから続ける（届くのが片方だけ遅れると、画素が違って見える）
      await pages[0].waitForTimeout(350);
      const [A, B] = await Promise.all(pages.map((p) => p.evaluate(drive, [i, Math.min(300, N - i), IMG, /(^|&)t=/.test(q), (process.env.SKIP || '').split(',')])));
      last = B.last;
      if (A.out.length !== B.out.length) diff = '終わるコマが違う';
      for (let j = 0; j < A.out.length && !diff; j++) {
        const [at, a] = A.out[j], n = B.out[j][1], ks = Object.keys(a).filter((k) => a[k] !== n[k]);
        if (ks.length) diff = `${at} コマ目 ${ks.map((k) => (k === '数' || k === '乱数の回数' ? `${k}（${a[k]} → ${n[k]}）` : k)).join('・')}`;
      }
    }
    if (diff || errs.length) { bad++; console.log(`NG ${name}：${diff} ${[...new Set(errs)].join(' / ')}`); } else if (given) console.log(`ok ${name}（${last}）`);
    for (const p of pages) await p.context().close();
  }
  console.log(`${bad ? 'NG' : 'ok'} ${list.length} 通り、違い ${bad}（${((Date.now() - T0) / 1000).toFixed(0)} 秒）`);
  await b.close();
  process.exit(bad ? 1 : 0);
})();
