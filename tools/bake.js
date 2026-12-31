// 絵の書き出し：コードで描いた絵を画像（img/）にする。絵を変えたら書き出して、できた画像もコミットする
//   node tools/bake.js gem   [ruby,opal…（省くと全部）]       宝石のアイコン（js/gem-gl.js）
//   node tools/bake.js beast [ruby…]                         百獣（tools/beast-art.js・beast-shapes.js）
//   node tools/bake.js boss  [kyuki,zmey…]                   ボス（tools/boss/）
//   node tools/bake.js loot  [crown…]                        戦利品（tools/loot/。1 つ 1〜4 分）
//   node tools/bake.js gear  [ring,neck,worn,ear|hall|case|fine] [ruby…]   アクセサリー（tools/gear/。全部で 30 分。neck は寄り、worn は胸像に掛けた首飾り。hall は入口の画面、case は鑑定のケース、fine は竜の撃破ボーナスのケース。SPP で重ねる枚数）
//   node tools/bake.js seat                                  アクセサリーの入口の画面で、品物を台に載せる値（js/gear.js の SEAT に写す。宝石を足したとき）
//   node tools/bake.js spots                                 竜の絵の上の、口や尾の位置（js/zmey.js などの SPOT に写す。絵の姿勢を変えたとき）
//   node tools/bake.js sheet 出力.png enemy|artifact|shop|gem [slime,bat:1,boss1@#b8401f] [列数] [マスの大きさ]   一覧を 1 枚の画像に（敵は 名前:コマ@色）
//   OUT=フォルダ で、img/ の代わりにそこへ書く（前の絵と見比べるとき）
const fs = require('fs'), path = require('path');
const { ROOT, launch, open, pool } = require('./lib.js');

const [kind, a, c, ...rest] = process.argv.slice(2), errs = new Set();
const save = (dir, id, url) => {
  const d = process.env.OUT || path.join(ROOT, 'img', dir), buf = Buffer.from(url.split(',')[1], 'base64');
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, `${id}.webp`), buf);
  return `${(buf.length / 1024).toFixed(1)}KB`;
};
const page = (b, q, size) => open(b, `tools/bake.html?${q}`, { size, wait: 'ready', onErr: (m) => errs.add(m) });
const pick = (list, want) => (want && want !== 'all' ? list.filter((id) => want.split(',').some((w) => id === w || id.startsWith(`${w}_`))) : list);
const timed = async (label, fn) => { const t = Date.now(), v = await fn(); console.log(label, v, `${Math.round((Date.now() - t) / 1000)} 秒`); };

const JOB = {
  async gem(b) {
    const first = await page(b, 'gem'), ids = pick(await first.evaluate((k) => window.ids[k], kind), a), pages = [first];
    await pool(ids, 4, async (id, w) => { const p = (pages[w] ||= await page(b, 'gem')); console.log(id, save(`${kind}s`, id, await p.evaluate(([k, id, s]) => window[k](id, s), [kind, id, kind === 'gem' ? 320 : 400]))); });
  },
  async boss(b) {
    // 画面いっぱいに映る絵は、細かく書き出す
    const BIG = { orochi_1: 900, orochi_2: 900, dracobody: 900 }, first = await page(b, 'boss'), pages = [first];
    await pool(pick(await first.evaluate(() => window.ids), a), 4, async (id, w) => {
      const p = (pages[w] ||= await page(b, 'boss')), r = await p.evaluate(([i, s]) => window.boss(i, s), [id, BIG[id] || 640]);
      console.log(id, save('bosses', id, r.url), r.head ? `頭/胴 ${r.head.toFixed(2)}${r.head > 0.8 ? ' ← 頭が大きい（0.8 まで）' : ''}` : '');
    });
  },
  async loot(b) {
    const first = await page(b, 'loot'), pages = [first];
    await pool(pick(await first.evaluate(() => window.ids), a), 2, (id, w) => timed(id, async () => {
      const p = (pages[w] ||= await page(b, 'loot')), n = await p.evaluate((i) => window.begin(i), id);
      for (let k = 0; k < n; k += 4) await p.evaluate(() => window.add(4));
      return save('loot', id, await p.evaluate(() => window.finish()));
    }));
  },
  async gear(b) {
    const first = await page(b, 'gear'), PROPS = { case: [['case_0', 400, 0.94], ['case_1', 400, 0.94]], fine: [['fine_0', 400, 0.94], ['fine_1', 400, 0.94]], hall: [['hall', 960, 1 / 0.66]] }[a];
    if (!PROPS) {
      const jobs = pick(await first.evaluate(() => window.ids), c).flatMap((g) => pick(['ring', 'neck', 'worn', 'ear'], a).map((k) => [k, g])), pages = [first];
      return pool(jobs, 2, ([k, g], w) => timed(`${k}_${g}`, async () => {
        const p = (pages[w] ||= await page(b, 'gear')), S = k === 'worn' ? 200 : 320;
        await p.evaluate((x) => window.begin(...x), [k, g, S]);
        for (let n = 0; n < +(process.env.SPP || 40); n += 4) await p.evaluate(() => window.add(4));
        const out = await p.evaluate((s) => window.finish(s), S);
        return Object.keys(out).map((m) => save('gear', `${k}_${g}_${m}`, out[m])).join('・');
      }));
    }
    // 広間は、台座と品物の画面での位置も出す（css/style.css に写す）
    if (a === 'hall') console.log(JSON.stringify(await first.evaluate(() => window.spots())));
    for (const [id, w, k0] of PROPS) await timed(id, async () => {
      const size = [id, w, Math.round(w * k0)], n = +(process.env.SPP || await first.evaluate((s) => window.prop(...s), size));
      if (process.env.SPP) await first.evaluate((s) => window.prop(...s), size);
      // 1 つのブラウザーは CPU を 1 つしか使わないので、広間は 4 つに分けて描いて足す
      const K = a === 'hall' ? 4 : 1, each = Math.ceil(n / K / 4) * 4, part = async (p, k) => { for (let i = 0; i < each; i += 4) await p.evaluate((s) => window.add(4, s), k * 100000); };
      await Promise.all([part(first, 0), ...Array.from({ length: K - 1 }, async (_, k) => {
        const b2 = await launch('gl'), p = await page(b2, 'gear');
        await p.evaluate((s) => window.prop(...s), size);
        await part(p, k + 1);
        const raw = await p.evaluate(() => window.raw());
        await b2.close();
        await first.evaluate((x) => window.mix(x), raw);
      })]);
      return save('gear', id, await first.evaluate(() => window.propDone()));
    });
  },
  async spots(b) { for (const [k, v] of Object.entries(await (await page(b, 'boss')).evaluate(() => window.spots()))) console.log(k, JSON.stringify(v)); },
  async seat(b) {
    const REF = { ring: [1.024, [0, 0.36, 0]], ear: [1, [0, 0.02, 0]] };
    console.log((await Promise.all(Object.entries(REF).map(async ([k, [ref, tgt]]) => (await page(b, 'gear')).evaluate((x) => window.seat(...x), [k, ref, tgt])))).join('\n'));
  },
  async sheet(b) {
    const [list, cols = 6, S = 250] = rest, p = await page(b, 'sheet', [+cols * +S, 600]);
    await p.evaluate((x) => window.sheet(...x), [c || 'enemy', list && list !== 'all' ? list : '', +cols, +S]);
    await p.screenshot({ path: a, fullPage: true });
  },
};
JOB.beast = JOB.gem;

(async () => {
  if (!JOB[kind]) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(0, 10).join('\n')); process.exit(1); }
  // どの機械でも同じ絵になるように、WebGL はソフトウェアで描く（ボスと一覧は、ふつうのキャンバス）
  const b = await launch(...(['boss', 'spots', 'sheet'].includes(kind) ? [] : ['gl']));
  await JOB[kind](b);
  await b.close();
  if (errs.size) console.log([...errs].slice(0, 5).join('\n').slice(0, 3000));
})();
