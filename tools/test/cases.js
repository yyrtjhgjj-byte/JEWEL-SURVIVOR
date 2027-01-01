// ありがちな壊れ方を 1 つずつ条件を作って確かめる（中身は cases/ のフォルダ。不具合を直したら、合うファイルに 1 つ足す）
//@ on: js/game.js>battle,growth,system js/intended.js>battle,dragon js/weapons.js>battle,growth js/philos.js>battle,growth js/enemies.js>battle js/ouroboros.js>battle js/hazards.js>battle js/hazards2.js>battle js/hazards3.js>battle js/hazards4.js>battle js/data.js>battle,growth,save js/main.js>save,system js/save.js>save js/rebirth.js>save js/stages.js>save,battle js/beasts.js>save js/atelier.js>save js/slot*.js>save js/biz*.js>save js/artifacts.js>save js/ui.js>screen js/input.js>screen js/legends.js>screen js/gear.js>screen js/audio.js>system js/chip.js>system js/diag.js>system js/gem-gl.js>system js/duel.js>dragon js/hazards5.js>dragon js/strip.js>dragon js/neck.js>dragon js/fafnir.js>dragon js/ladon.js>dragon js/orochi.js>dragon js/nidhogg.js>dragon js/draco.js>dragon js/draco-body.js>dragon js/serpent.js>dragon js/size.js>battle,dragon,growth
//@ parts: battle growth dragon save screen system
//@ sec: 45
// 使い方：node tools/test/cases.js [battle,growth,dragon,save,screen,system（省くと全部）]
const fs = require('fs'), path = require('path');
const { launch, open, pool, tally } = require('../lib.js');

(async () => {
  const DIR = path.join(__dirname, 'cases'), T = tally(), want = process.argv[2] && process.argv[2].split(',');
  // WebGL なしで動かす（タイトルの宝石を CPU で描くと数秒止まり、待ち時間に間に合わないことがある）
  const b = await launch('fast', 'sound');
  const page = (q, init = []) => open(b, q, { init, context: { hasTouch: true }, onErr: (m) => T.ok('例外', false, m) });
  const say = (good, name, v) => T.ok(name, good, v);
  const jobs = fs.readdirSync(DIR).map((f) => f.slice(0, -3)).filter((g) => !want || want.includes(g)).flatMap((g) => require(path.join(DIR, g))({ page, say }));
  await pool(jobs, 4, async (j) => { try { await j(); } catch (e) { say(false, '点検が止まった', e.message.slice(0, 300)); } });
  await b.close();
  T.end();
})();
