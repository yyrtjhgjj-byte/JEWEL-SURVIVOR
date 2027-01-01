// 入口：起動・メインループ・ランの始めと終わり・精算・中断と再開・旧セーブの移行・デバッグ用パラメータ・更新の受け取り
import { Game } from './game.js';
import { refreshLot } from './auction.js';
import { Input } from './input.js';
import { audio } from './audio.js';
import { save, persist, loadIssue, onSaveFail, pastLife } from './save.js';
import { openArts } from './artifacts.js';
import { isBiz2, fromOld, runBoost } from './biz.js';
import { checkPast } from './rebirth.js';
import { ACHIEVEMENTS, CHAR_IDS, GEMS, ENEMIES, SHOP, UPPER_SHOP, shopCost, refundCut, splitMine } from './data.js';
import { openByGem } from './atelier.js';
import { addGear, revealGear } from './gear.js';
import { loseHalf } from './gear-core.js';
import { tipsKnown, stageTipsKnown, pagesKnown } from './tips.js';
import { refreshNav } from './menu.js';
import { whelpOf, whelpState } from './whelp.js';
import { showCall } from './call-ui.js';
import { callHeat, beginCall, settleCall } from './call.js';
import { STAGES, STAGE_BY_ID, stageTag, GATES, GATE_NAME, gateOpen, allCleared, noteOpened, openedBefore, showable, HEAT_MAX, heatTop, heatJump } from './stages.js';
import { starSprite, clearEnemySprites, warmEnemySprites, readyBossArt, playerArt } from './render.js';
import { dropBossArt } from './boss-art.js';
import { near30, preloadImages } from './util.js';
import { paintMedals } from './medal-art.js';
import * as UI from './ui.js';
import { queueUnlocks, unlocking } from './unlock.js';
import { addRankExp, runExp, settleRank } from './rank.js';
import { diagHitch, HITCH, initDiag } from './diag.js';
import { cutCount } from './strip.js';
import { SIZE } from './size.js';
import { gemImage, hasRaw } from './gem-gl.js';
import { LEGENDS } from './legends-data.js';
import { BEASTS, BEAST_IDS, beastIcon, recountBeasts } from './beasts.js';
import { lootList, lootImg } from './loot.js';

const canvas = document.getElementById('game');
// 毎フレーム全面を塗るので不透明として扱う（後ろのページとの重ね合わせを省ける。見た目は変わらない）
const ctx = canvas.getContext('2d', { alpha: false });
const input = new Input(canvas, document.getElementById('joy'), document.getElementById('joyknob'));
const params = new URLSearchParams(location.search);
const DEBUG = {
  bot: params.has('bot'),
  speed: +(params.get('speed') || 1),
  start: +(params.get('t') || 0),
  god: params.has('god'),
  autostart: params.get('auto'),
  build: params.get('build'),
  stage: params.get('stage'),
  heat: +(params.get('heat') || 0),
  norender: params.has('norender'),
  // BOSS モード：rush=武器,武器/チャーム,チャーム/開始位置（武器が空なら、そのジュエルの武器だけ。開始位置は倒した数）
  rush: params.has('rush') ? params.get('rush') : null,
};

let game = null;
let reloadPending = false; // 新しい版の反映待ち
let swReg = null; // サービスワーカーの登録（https のときだけ）

// iOS: ダブルタップ ズーム / ピンチ ぼうし
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
// さいしょの タッチで 音を ONにする
const unlock = () => audio.unlock();
window.addEventListener('touchend', unlock, { passive: true });
window.addEventListener('click', unlock);
window.addEventListener('keydown', unlock);

// ------------------------------------------------------------------ タイトル背景
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(innerWidth * dpr);
  canvas.height = Math.round(innerHeight * dpr);
  if (game) game.resize();
}
window.addEventListener('resize', resizeCanvas);
window.addEventListener('orientationchange', () => setTimeout(resizeCanvas, 200));
resizeCanvas();

// ラン中の数字・研磨の文字の書体（キャンバスだけで使うので、先に読み込んでおかないと初めのうち端末の書体で出る）
if (document.fonts && document.fonts.load) document.fonts.load('700 20px Rajdhani', '0123456789').catch(() => {});

let titleT = 0, titleAt = 0, titleGrad = null;
function renderTitle(dt) {
  titleT += dt;
  // ゆっくり瞬くだけの背景なので、1 秒に約 30 回描けば足りる（メニューを開いている間の電池と発熱を抑える）
  const now = performance.now();
  if (now - titleAt < near30(dt * 1000)) return;
  titleAt = now;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = innerWidth, H = innerHeight;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#07080c';
  ctx.fillRect(0, 0, W, H);
  // 画面奥のわずかな光学グラデーション（UIと宝石を邪魔しない静かな地）
  if (!titleGrad || titleGrad.W !== W || titleGrad.H !== H) {
    const cg = ctx.createRadialGradient(W / 2, H * 0.36, 0, W / 2, H * 0.36, Math.max(W, H) * 0.58);
    cg.addColorStop(0, 'rgba(72, 86, 130, 0.14)');
    cg.addColorStop(0.55, 'rgba(18, 22, 36, 0.06)');
    cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
    titleGrad = { cg, W, H };
  }
  ctx.fillStyle = titleGrad.cg;
  ctx.fillRect(0, 0, W, H);
  // 極微細な光の粒子（背景ノイズにならない控えめな瞬き）
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const x = (Math.sin(i * 12.3 + titleT * 0.08) * 0.5 + 0.5) * W;
    const y = (Math.cos(i * 7.1 + titleT * 0.05) * 0.5 + 0.5) * H;
    const pulse = 0.25 + (Math.sin(titleT * 1.4 + i * 1.9) * 0.5 + 0.5) * 0.55;
    const s = 1.6 + pulse * 2.2;
    ctx.globalAlpha = 0.22 * pulse;
    ctx.drawImage(starSprite(i % 4 ? '#dfe8ff' : '#9fb8ff'), x - s, y - s, s * 2, s * 2);
  }
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
}

// ------------------------------------------------------------------ ループ
// busy：前のコマの計算と描画の命令にかかった時間。live：前のコマでランが動いていたか（画面を開いた・裏から戻ったときの間は、止まったと数えない）
let last = performance.now(), seen = last, busy = 0, live = false;
function loop(now) {
  // 1 フレームの例外でループが止まり、ゲームが固まらないよう、次のフレームは先に予約しておく
  requestAnimationFrame(loop);
  const gap = now - seen;
  seen = now;
  if (live && gap > HITCH && game && game.state === 'play') {
    const n = game.boss && game.boss.nd;
    diagHitch({ t: Math.round(game.time), ms: Math.round(gap), js: Math.round(busy), cuts: cutCount(), boss: game.boss ? `${game.boss.type}${n ? `:${n.lv}:${(n.c && n.c.k) || ''}` : ''}` : '' });
  }
  // 低負荷モード：1 秒に約 30 回だけ動かして描く（間の分は次の dt にまとめる）
  if (save.settings.lite && now - last < near30(gap)) return;
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  const t = performance.now();
  try {
    step(dt);
  } catch (e) {
    console.error(e);
  }
  busy = performance.now() - t;
  live = !!game && game.state === 'play';
}
function step(dt) {
  if (game) {
    if (game.state === 'play') {
      // トレーニングの一時停止の間は、スティックも出さず、案内の文字の明滅も止める
      if (game.train && input.enabled === game.trainHold) {
        input.enabled = !game.trainHold;
        input.reset();
        if (moveHint) moveHint.style.animationPlayState = game.trainHold ? 'paused' : '';
      }
      const v = input.read();
      game.input.x = v.x;
      game.input.y = v.y;
      if (moveHint && (v.x || v.y)) { moveHint.classList.add('gone'); moveHint = null; }
    }
    // トレーニングの早送り（×2・×4）
    const n = DEBUG.speed * (game.trainSpeed || 1);
    for (let i = 0; i < n; i++) game.frame(dt);
  } else {
    renderTitle(dt);
  }
}
requestAnimationFrame(loop);

// ------------------------------------------------------------------ トロフィー
function checkAchievements(r, live) {
  const got = [];
  for (const a of ACHIEVEMENTS) {
    if (save.achievements[a.id]) continue;
    if (!r && !a.meta) continue; // r が無いとき（研磨工房など）は meta の実績だけ判定
    if (!a.check(r || {}, save)) continue;
    save.achievements[a.id] = true;
    save.coins += a.coins || 0;
    // 宝石を手に入れて先に開いていたジュエルは「解放」と出さない
    const open = a.unlock && !save.unlocked[a.unlock] ? a.unlock : null;
    if (open) save.unlocked[open] = true;
    got.push({ ...a, unlock: open });
    // もらえる物が無い実績は、何をして取れたかを出す
    if (live) UI.toast(a.name, UI.achGain(got[got.length - 1]).join(' ／ ') || a.t);
  }
  if (got.length) persist();
  return got;
}

// ランの外（研磨・落札）で開いた画面を知らせる。百獣は、次にハブかホームを開いたときに演出で見せる
function toastOpened() {
  const got = noteOpened(save);
  const pets = got.filter((id) => id === 'beasts' || id === 'beasts2');
  // 一緒に開いたときは、百獣の演出 1 回だけ
  if (pets.length) queueUnlocks(pets.includes('beasts') ? ['beasts'] : pets);
  for (const id of got) if (!pets.includes(id)) UI.toast(GATE_NAME[id], '解放', 'UNLOCKED');
  if (got.length) persist();
}

// ------------------------------------------------------------------ ゲーム
const hooks = {
  hud: (g) => UI.hud(g),
  banner: (t, k, s, sec) => UI.banner(t, k, s, sec),
  bossBar: (e) => UI.bossBar(e),
  duel: (k) => UI.duelHud(k),
  lootLines: (g, items, up) => UI.lootLines(g, items, up),
  skipPop: (n) => UI.skipPop(n),
  fever: (on, quiet) => UI.feverUI(on, quiet),
  coinPop: () => UI.coinPop(),
  haptic: () => UI.haptic(),
  levelUp: (g, done) => UI.levelUp(g, done),
  chest: (g, big, done, plus) => UI.chest(g, big, done, plus),
  artifact: (g, done) => UI.artifactChoice(g, done),
  rushWarp: (g, m, done) => UI.rushWarp(g, m, done),
  rushCount: (n) => UI.rushCount(n),
  // 竜の最終ボス連戦：いまの竜と次の竜の絵だけを持つ（8 体ぶんを一度に持つと、古い iPhone には重い）
  rushArt: (k) => { const list = Game.warmList(game.stage, k), types = bossTypes(list); dropBossArt(types); readyBossArt(types).then(() => { if (game && game.stage.finale) warmEnemySprites(list); }); },
  checkAchievements: (r, live) => checkAchievements(r, live),
  gameOver: (res, cleared) => (game.free ? leaveFree() : finishRun(res, cleared)),
  freeEnd: () => leaveFree(),
};

let achDuringRun = [];

// 敵の絵を先に描いておく。1 枚に数十ミリ秒かかるものもあり、ランの始めにまとめて描くと、その数秒が細かく止まる。
// ステージを選ぶ画面を開いている間に、選んでいるステージの分を描き始め（prepStage）、間に合わなかった分はランの始めに描く
let warmJob = null;
function warmStage(stage, menu) {
  const list = Game.warmList(stage), job = warmJob = { stage }, g = game;
  // 自機の被弾の絵（画面の細かさが決まるのはランの始めなので、メニューでは描かない）
  if (g) list.unshift(() => playerArt(g.charId, true, g.zoom * g.dpr));
  readyBossArt(bossTypes(list)).then(() => { if (warmJob === job) warmEnemySprites(list, menu); });
}
const bossTypes = (list) => list.map((it) => it[0]).filter(Boolean);
// keep：いま読み込んであるボスの画像を残す（BOSS タブの一覧のアイコンを描いている途中かもしれないとき）
function prepStage(id, keep) {
  const stage = STAGE_BY_ID[id];
  if (game || !stage || (warmJob && warmJob.stage === stage)) return;
  const list = Game.warmList(stage);
  clearEnemySprites(list);
  if (!keep) dropBossArt(bossTypes(list));
  warmStage(stage, true);
}
let moveHint = null;
function startGame(charId, opt = {}) {
  if (typeof opt === 'boolean') opt = { endless: opt };
  // 呼び出した竜：ステージと HEAT は、竜と強さで決まる。ほかのモードは重ねない
  if (opt.call) opt = { stageId: opt.call.id, heat: callHeat(opt.call.n), call: opt.call, resume: opt.resume, artifact: opt.artifact, artifact2: opt.artifact2 };
  // 最終ボス連戦のステージは BOSS モードでだけ遊べる（ほかは黒曜の荒野にする）
  const s0 = STAGE_BY_ID[opt.stageId];
  const stage = s0 && (!s0.finale || opt.rush) ? s0 : STAGE_BY_ID.wastes;
  // INTENDED は、HEAT・秘宝の持ち込み・ほかのモードと一緒に使えない
  if (opt.intended) opt = { stageId: opt.stageId, resume: opt.resume, intended: !stage.tut, bossOnly: !stage.tut && !!opt.bossOnly, stgMode: !!stage.stg && !!opt.stgMode };
  UI.clearScreens();
  audio.unlock();
  input.reset();
  input.enabled = true;
  const botHooks = DEBUG.bot ? {
    // テスト用：自動で えらぶ
    levelUp: (g, done) => {
      const cs = g.rollChoices();
      const pri = { evo: 0, wnew: g.weapons.length < 4 ? 1 : 5, wup: 2, pnew: 3, pup: 4 };
      cs.sort((a, b) => (pri[a.type] ?? 9) - (pri[b.type] ?? 9));
      g.applyChoice(cs[0]);
      done();
    },
    chest: (g, big, done, plus) => { g.rollChest(big, plus); done(); },
    rushWarp: (g, m, done) => done(),
    artifact: (g, done) => { const c = g.artifactChoices(); if (c.length) g.addArtifact(c[0]); done(); },
  } : {};
  const warm = opt.train ? [] : Game.warmList(stage);
  clearEnemySprites(warm);
  dropBossArt(bossTypes(warm));
  warmJob = null;
  game = new Game(canvas, {
    ...hooks,
    ...botHooks,
    // 成績を残さないラン（トレーニング・チュートリアル）と、育った装備で始める「ボスから開始」は、実績も判定しない
    checkAchievements: (r, live) => { if (!opt.train && !stage.tut && !opt.bossOnly && !opt.call) achDuringRun.push(...checkAchievements(r, live)); },
  },{ charId, artifact: opt.artifact || null, artifact2: opt.artifact2 || null, endless: !opt.rush && !opt.train && !stage.count && !!opt.endless, hyper: !opt.train && !!opt.hyper, hurry: !opt.rush && !opt.train && !!opt.hurry, chaos: !opt.rush && !opt.train && !!opt.chaos, intended: !!opt.intended, bossOnly: !!opt.bossOnly, stgMode: !!opt.stgMode, whelp: opt.intended || opt.train || stage.tut ? null : whelpOf(save), call: opt.call || null, stageId: stage.id, heat: opt.rush || opt.train ? 0 : opt.heat || 0, rush: opt.rush || null, train: opt.train || null, bot: DEBUG.bot, god: DEBUG.god, startTime: opt.resume ? opt.resume.time : DEBUG.start, build: DEBUG.build, noRender: DEBUG.norender });
  achDuringRun = [];
  if (opt.call && !opt.resume) beginCall(game);
  // 食べさせた分の取り消しは、戦いに出るまで
  if (save.whelp) delete save.whelp.last;
  window.__game = game; // デバッグ用
  UI.hudShow(true);
  // BOSS モードと「ボスから開始」は経験値もフィーバーもないので、レベル・経験値バー・フィーバーのゲージを出さない
  document.getElementById('hud').classList.toggle('rush', !!game.rush || !!game.train || game.bossOnly || !!game.call);
  document.getElementById('hud').classList.toggle('train', !!game.train);
  document.getElementById('hud').classList.toggle('stg', game.stgMode);
  // CHAOS は装備が多いので、左上の装備の絵を小さく並べる
  document.getElementById('hud').classList.toggle('chaos', !!game.chaos || !!(game.train && game.train.chaos));
  if (opt.resume) game.restore(opt.resume); // 中断したランの続き（HUD の準備のあとに）
  else if (opt.rush) game.rushBegin(opt.rush.from || 0); // BOSS モードの開始時の宝箱（CHECKPOINT ならまとめて）
  if (!opt.train) warmStage(stage);
  moveHint = document.getElementById('movehint');
  moveHint.style.animationPlayState = '';
  moveHint.classList.remove('hidden', 'gone');
  audio.tempoMul = 1;
  // 呼び出した竜はすぐに来るので、ステージの曲も始まりの知らせも出さない
  if (opt.call && !opt.resume) audio.stopBgm(); else if (!(opt.resume && game.boss)) audio.playBgm(stage.bgm);
  const m = Math.floor(stage.time / 60);
  if (opt.resume) UI.banner('RESUME', 'start', opt.rush ? `BOSS ・ ${stageTag(stage)}` : stage.name);
  else if (opt.train) {
    UI.banner('TRAINING', 'start', opt.train.target === 'crowd' ? '群れ' : '木人');
  } else if (opt.call);
  else if (stage.tut) {
    UI.banner(stage.en, 'start', `${m}:00`);
  } else if (opt.rush) {
    // 最高記録の続きから始めるときは、まとめの画面（rushWarp）が開くのでバナーは出さない
    if (!game.rushFrom) UI.banner('BOSS RUSH', 'start', `${stage.finale ? `第${stage.finale}章の最終ボス` : `STAGE ${stage.no} のボス`} ${game.rushOrder.length} 体`);
    save.stats.runs++;
  } else {
    UI.banner(stage.en, 'start', `${game.chaos ? 'CHAOS ・ ' : game.intended ? 'INTENDED ・ ' : ''}${game.bossOnly ? '' : `${m}:00 — `}${ENEMIES[(!save.seen.enemies[stage.finalBoss] && ENEMIES[stage.finalBoss].veil) || stage.finalBoss].name}を撃破せよ`);
    save.stats.runs++;
  }
  persist();
}

function finishRun(res, cleared) {
  cleared = cleared || !!res.cleared; // 最終ボス撃破後、クリア画面の前に倒れた・リタイアした場合もクリア扱い
  input.enabled = false;
  input.reset();
  UI.hudShow(false);
  document.getElementById('movehint').classList.add('hidden');
  audio.tempoMul = 1;
  const extra = settleRun(res, cleared);
  extra.newAch = [...achDuringRun, ...extra.newAch];
  if (DEBUG.bot) window.__lastResult = { ...res, cleared };
  UI.results(res, cleared, extra);
}

// ステージの記録：ふつうは最長（best）。残り時間を数えるステージ（count）は、クリアの最速（fast）。更新したら true
function noteBest(rec, stage, res, cleared) {
  if (stage.count) {
    if (!cleared || (rec.fast && rec.fast <= res.time)) return false;
    rec.fast = res.time;
    return true;
  }
  const up = res.time > (rec.best || 0);
  rec.best = Math.max(rec.best || 0, res.time);
  return up;
}
// 連敗を数え、リザルトに「攻略のヒント」を出すかを返す（全ステージをクリアしたあとは出さない）。
// どのステージでも LOSS_HINT 回続けて負けたとき、または同じステージで LOSS_HINT 回負けたとき（間に別のステージをクリアしていてもよい。そのステージをクリアすると 0 に戻る）
const LOSS_HINT = 3;
function noteLoss(id, cleared) {
  const L = save.lose, st = L.st || (L.st = {});
  if (cleared) { L.all = 0; delete st[id]; return false; }
  L.all = (L.all || 0) + 1;
  st[id] = (st[id] || 0) + 1;
  return (L.all >= LOSS_HINT || st[id] >= LOSS_HINT) && !allCleared(save);
}
// ランの成績をセーブに反映する（コイン・原石・記録・ステージのクリアなど）
function settleRun(res, cleared) {
  delete save.pendingRun;
  const stage = STAGE_BY_ID[res.stageId] || STAGE_BY_ID.wastes, call = res.call ? settleCall(whelpState(save), res.call, cleared, Object.keys(GEMS)) : null;
  // BOSS モード：ステージのクリアや最長記録には数えず、倒したボスの数の最高記録だけを残す
  let rushBest = false;
  if (res.rush) {
    cleared = false;
    const br = save.bossRush || (save.bossRush = {});
    rushBest = res.rush.kills > (br[stage.id] || 0);
    if (rushBest) br[stage.id] = res.rush.kills;
  }
  // CHAOS・INTENDED：ふつうのクリア・ヒート・最長の記録とは別に、ステージごとのクリアと最長だけを残す（初クリアの報酬もなし）
  const side = res.rush ? null : res.chaos ? 'chaosRec' : res.intended ? 'intendedRec' : null;
  let sideBest = false;
  if (side) {
    const cr = save[side] || (save[side] = {});
    const c = cr[stage.id] || (cr[stage.id] = {});
    // 「ボスから開始」は、倒したかどうかだけを別に残す
    if (!res.bossOnly) sideBest = noteBest(c, stage, res, cleared) && (res.chaos ? 'CHAOS' : 'INTENDED');
    if (cleared) c[res.stgMode ? 'stg' : res.bossOnly ? 'boss' : 'cleared'] = true;
  }
  const hint = !res.rush && !res.intended && !res.call && noteLoss(stage.id, cleared);
  // 呼び出した竜との戦いは、ステージの記録・初クリア・全体の最高記録に入れない。コイン・原石・経験値・会社の 2 倍もなし（報酬は call.js）
  const rec = res.rush || side || res.call ? { cleared: true } : save.stages[stage.id] || (save.stages[stage.id] = {});
  const firstClear = cleared && !rec.cleared;
  let unlocked = null, nextStage = null, heatOpen = 0;
  const shut = Object.keys(GATES).filter((id) => !gateOpen(save, id));
  const had = showable(save);
  if (cleared) {
    if (!rec.cleared) {
      rec.cleared = true;
      if (stage.unlockChar && !save.unlocked[stage.unlockChar]) { save.unlocked[stage.unlockChar] = true; unlocked = stage.unlockChar; }
      const nx = STAGES[stage.no];
      if (nx) nextStage = nx.name;
    }
    rec.heat = Math.max(rec.heat ?? 0, res.heat || 0);
    // 飛び級：最終ボスを早く倒すほど、選べる HEAT の上限が先まで開く
    const top = heatTop(rec), to = Math.min(HEAT_MAX, (res.heat || 0) + heatJump(res.finalPace, res.heat || 0, stage));
    if (!side && !res.call && to > top) { rec.heatOpen = to; heatOpen = to; }
  }
  const hadFast = !!rec.fast, fastBest = noteBest(rec, stage, res, cleared) && hadFast;
  // ヒート・HYPER の倍率はラン中のコインに掛け済み（game.js の computeStats）
  const coinsEarned = call ? 0 : Math.round(res.coins + (firstClear ? stage.reward : cleared ? 500 : 0));
  save.coins += coinsEarned;
  save.totalCoins += coinsEarned;
  save.stats.runCoins = (save.stats.runCoins || 0) + coinsEarned;
  // 経営：ランを終えると、しばらく会社の稼ぎが 2 倍（アプリを閉じていても続く）
  if (save.biz && isBiz2(save.biz) && !call) runBoost(save.biz, Date.now());
  save.stats.kills += res.kills;
  if (cleared && !call) save.stats.clears++;
  for (const [k, v] of Object.entries(res.killsByType)) save.kills[k] = (save.kills[k] || 0) + v;
  if (!call) for (const [t, n] of Object.entries(res.roughGot || {})) save.rough[t] = (save.rough[t] || 0) + n;
  // アクセサリー：ここで持ち物に入れて、鑑定はリザルトで見せる。竜を倒せなかったときは、手に入れた分の半分を失う
  const got = res.gear || [], { kept, lost } = cleared ? { kept: got, lost: [] } : loseHalf(got);
  // won：そのうち、竜を倒してもらった分（赤い竜の第 2 形態で倒れると、偽の撃破でもらった分も失う）
  const fine = (call && call.fine) || [], all = [...kept, ...fine];
  const gear = all.length ? { items: all, lost, won: new Set([...got.slice(got.length - (res.gearWin || 0)), ...fine]), cleared, ...addGear(all) } : null;
  refreshLot();
  const newBest = {};
  // 全体の最高記録（記録の画面）は、CHAOS と INTENDED では更新しない（装備も敵の強さも別物なので）
  for (const k of side || res.call ? [] : ['time', 'kills', 'level', 'damage']) {
    const v = res[k];
    newBest[k] = v > (save.best[k] || 0) && save.stats.runs > 1;
    if (v > (save.best[k] || 0)) save.best[k] = v;
  }
  if (stage.count) newBest.time = fastBest;
  // このクリアで開いた画面の名前（リザルトに出す）
  noteOpened(save);
  const opened = shut.filter((id) => gateOpen(save, id)).map((id) => GATE_NAME[id]).join('・');
  if (!DEBUG.bot) { queueUnlocks(showable(save).filter((id) => !had.includes(id))); noteLate(); }
  const rankUp = DEBUG.bot || call ? null : addRankExp(runExp(res, cleared)); // ユーザーランクの経験値
  const newAch = checkAchievements(res.bossOnly || res.call ? null : res, false);
  persist();
  return { call, hint, coinsEarned, gear, newBest, newAch, firstClear, unlocked, opened, nextStage, rankUp, rushBest, sideBest, heatOpen };
}

// 途中保存：ラン中の成績と状態を数秒ごとにセーブへ書いておく。アプリが落ちたり終了させられたりしても、
// 次の起動時に「再開」か「精算」（リタイア扱い。最終ボス撃破後ならクリア扱い）を選べる
function saveRunSnapshot() {
  if (!game || DEBUG.bot || game.free || game.state === 'over') return;
  const res = game.results();
  // 最終ボス撃破後は、ENDLESS で続けているときだけ再開できる（それ以外はクリア画面の直前なので精算する）
  if ((!game.cleared || game.endless) && game.state !== 'dying') res.resume = game.snapshot();
  save.pendingRun = res;
  persist();
}
setInterval(saveRunSnapshot, 5000);
window.addEventListener('pagehide', saveRunSnapshot);
function recoverPendingRun() {
  const res = save.pendingRun;
  if (!res || typeof res !== 'object' || !res.stageId) { delete save.pendingRun; return; }
  const settle = () => {
    const r = settleRun(res, !!res.cleared);
    const after = () => {
      if (r.coinsEarned > 0) setTimeout(() => UI.toast('中断したプレイの報酬を反映', `+${r.coinsEarned} コイン`, 'RECOVERED'), 600);
      UI.pendingUnlocks();
    };
    // 手に入れていたアクセサリーは、ここで鑑定する
    if (r.gear) revealGear(r.gear, () => { refreshNav(); after(); }); else after();
  };
  if (res.resume && (!res.cleared || res.endless) && STAGE_BY_ID[res.stageId]) {
    UI.resumePrompt(res, () => {
      // 中断の記録はここでは消さない（再開した直後に落ちたり再読み込みされたりしても、もう一度再開できるように）。
      // 再開したランの途中保存で上書きされ、ランが終われば settleRun で消える
      startGame(res.charId, { stageId: res.stageId, heat: res.heat || 0, endless: !!res.endless, hyper: !!res.hyper, hurry: !!res.hurry, chaos: !!res.chaos, intended: !!res.intended, bossOnly: !!res.bossOnly, stgMode: !!res.stgMode, rush: res.rush ? { w: res.rush.w, p: res.rush.p } : null, call: res.call, resume: res.resume });
    }, () => { settle(); UI.refreshCoinPill(); });
  } else settle();
}

function toTitle() {
  if (reloadPending) { location.reload(); return; }
  endRun();
  UI.showTitle();
}
// 竜を呼び出す画面へ（呼び出した竜との戦いのリザルトから。下はステージ選択）
function toCall(id) { toStageSelect({ stageId: id }); showCall(id); }
// 終わったランを片づける（リザルトから、ほかの画面へ移る前）
function endRun() {
  game = null;
  window.__game = null;
  input.enabled = false;
  UI.hudShow(false);
}
// リザルトからステージ選択へ（直前に遊んだステージの章、または BOSS タブを開く）
function toStageSelect(res) {
  if (reloadPending) { location.reload(); return; }
  save.stageTab = res.rush ? 'boss' : null;
  if (!res.rush) save.selectedStage = res.stageId;
  endRun();
  audio.playBgm('title');
  UI.showStageSelect();
}

// 成績を残さないラン（トレーニング・第5章のチュートリアル）を終える：精算もリザルトもなく、ステージ選択（トレーニングは TRAINING タブ）へ戻る
function leaveFree() {
  const g = game;
  g.state = 'over';
  audio.tempoMul = 1;
  audio.playBgm('title');
  document.getElementById('movehint').classList.add('hidden');
  save.stageTab = g.train ? 'train' : null;
  if (!g.train) save.selectedStage = g.stage.tut;
  endRun();
  UI.showStageSelect();
}
// ポーズ
// リタイア（最終ボス撃破後、クリア画面の前なら盤面のアイテムも回収する）
function quitRun() {
  if (game.free) { leaveFree(); return; }
  if (game.cleared && !game.endless) game.sweepPickups();
  game.state = 'over';
  audio.stopBgm();
  finishRun(game.results(), false);
}
document.getElementById('pausebtn').addEventListener('click', () => {
  if (!game || !game.pause()) return;
  audio.tap();
  UI.pauseMenu(game, () => game && game.resume(), quitRun);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    saveRunSnapshot();
    audio.suspend();
    input.reset(); // 指を離したことが伝わらずスティックが効かなくなるのを防ぐ
    if (game && game.pause()) UI.pauseMenu(game, () => game && game.resume(), quitRun);
  } else audio.resume();
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' || e.code === 'KeyP') document.getElementById('pausebtn').click();
});

// ★6 の解放と祈願の演出は、条件を満たしたあとに 1 回だけ（満たしているのにまだ見せていないセーブには、起動のときに見せる）
function noteLate() {
  const has = showable(save), six = !save.seen.six && has.includes('gear6'), wish = !save.seen.wish && has.includes('wish');
  if (six) { save.seen.six = true; if (!save.seen.gear6 && !save.gear.six) queueUnlocks(['gear6']); }
  if (wish) { save.seen.wish = true; queueUnlocks(['wish']); }
  return six || wish;
}
// 旧バージョンのセーブの移行。起動時と、バックアップの読み込み時に行う。工房の返金額（上位工房の入れ替えの分）を返す
function migrateSave() {
  // 経営を放置型に作り直した：古い会社は、ランク・名石と宝物庫・名ルート・配当と伝説の宝石の記録を引き継ぎ、
  // 施設と在庫はランクに見合う最初の資金に変える
  if (save.biz && !isBiz2(save.biz)) { save.biz = fromOld(save.biz, Date.now()); persist(); }
  // ジュエル・アトリエ（自分で作る宝石）を外したので、作った宝石の記録を消す
  if ('myGems' in save || 'myHome' in save) { delete save.myGems; delete save.myHome; persist(); }
  // 音量の出口を作り直した（audio.js の BUS）：前の初期値のままなら、新しい初期値にする
  if (!save.migrated.mix) {
    save.migrated.mix = true;
    if (save.settings.bgm === 0.55 && save.settings.sfx === 0.8) save.settings.bgm = 0.8;
    persist();
  }
  // 経営の配当の上限に使う「ランで得たコインの累計」：記録を始める前のセーブは、累計のコインで代える
  if (!save.migrated.runCoins) {
    save.migrated.runCoins = true;
    if (!save.stats.runCoins) save.stats.runCoins = save.totalCoins || 0;
    persist();
  }
  // 旧バージョンのセーブ：ステージ1クリア済みなら引き継ぐ
  if (save.stats.clears > 0 && !(save.stages.wastes && save.stages.wastes.cleared)) {
    save.stages.wastes = { cleared: true, heat: 0, best: save.best.time || 600 };
    persist();
  }
  // 旧セーブ：全ステージ共通だった HEAT の選択を、最後に選んでいたステージの分として引き継ぐ
  if ('heatSel' in save) {
    if (save.heatSel && save.heatSels[save.selectedStage] === undefined) save.heatSels[save.selectedStage] = save.heatSel;
    delete save.heatSel;
    persist();
  }
  if (settleRank()) persist(); // ランクの必要経験値を下げた分を反映
  // ログインボーナスを連続日数から累計日数に変えた：それまでの連続日数を累計として引き継ぐ
  if (save.login && 'streak' in save.login) {
    save.login.days = Math.max(save.login.days || 0, save.login.streak || 0);
    delete save.login.streak;
    persist();
  }
  // 虚空聖堂・深海をクリア済みなら、あとから追加したオブシディアン・ペクトライトを解放する
  if (save.stages.void && save.stages.void.cleared && !save.unlocked.obsidian) { save.unlocked.obsidian = true; persist(); }
  if (save.stages.deep && save.stages.deep.cleared && !save.unlocked.pectolite) { save.unlocked.pectolite = true; persist(); }
  // 宝石の所持数を数える前のセーブは、研磨数をそのまま所持数にする
  if (Object.values(save.jewels).some((r) => r.have === undefined)) {
    for (const r of Object.values(save.jewels)) if (r.have === undefined) r.have = r.n || 0;
    persist();
  }
  // 「裏工房」を「上位工房」に改名した：セーブの名前も移す
  if ('backShop' in save) {
    if (save.backShop) save.upperShop = true;
    delete save.backShop;
    persist();
  }
  if (save.shopPaid && 'back' in save.shopPaid) {
    save.shopPaid.upper = (save.shopPaid.upper || 0) + (save.shopPaid.back || 0);
    delete save.shopPaid.back;
    persist();
  }
  // 工房の返金額：払ったコインを記録する前のセーブは、当時の値段（工房は今の半分、上位工房は今と同じ）で数えて引き継ぐ
  if (!save.shopPaid) {
    const sum = (up, cost) => SHOP.reduce((a, it) => { for (let i = 0; i < ((up || {})[it.id] || 0); i++) a += cost(it, i); return a; }, 0);
    const oldBack = (it) => (['reroll', 'skip', 'banish', 'revive', 'amount'].includes(it.id) ? 12 : 6); // 旧上位工房の値段（工房の 6 倍、回数系などは 12 倍）
    save.shopPaid = { front: sum(save.upgrades, (it, i) => shopCost(it, i) / 2), upper: sum(save.upgrades2, (it, i) => shopCost(it, i) * oldBack(it)) };
    persist();
  }
  // 上位工房の中身を専用の強化に入れ替えた：旧上位工房（工房の半分の効果）で強化していた分は、払ったコインを全額返す
  const refunds = [];
  if (Object.keys(save.upgrades2 || {}).some((k) => !UPPER_SHOP.some((it) => it.id === k))) {
    const back = save.shopPaid.upper || 0;
    save.coins += back;
    if (back) refunds.push(['上位工房の入れ替えに伴い返金', `+${back.toLocaleString()} コイン`, 'MASTERWORKS']);
    save.upgrades2 = {};
    save.upgrades2Off = {};
    save.shopPaid.upper = 0;
    persist();
  }
  // OFF にできるのは最大まで上げた強化だけ。あとから最大 Lv を増やした強化（採掘の極意）が OFF のままだと戻せないので、ON にする
  for (const it of UPPER_SHOP) if ((save.upgrades2Off || {})[it.id] && ((save.upgrades2 || {})[it.id] || 0) < it.max) delete save.upgrades2Off[it.id];
  if (splitMine(save)) persist();
  const cut = refundCut(save);
  if (cut) {
    refunds.push(['上位工房の値下げに伴い返金', `+${cut.toLocaleString()} コイン`, 'MASTERWORKS']);
    persist();
  }
  // 流星のオルゴールの解放を Lv.50 から Lv.15 の実績に移した：Lv.30 以上の実績があれば Lv.15 も達成済みにする
  if (!save.achievements.lv15 && (save.achievements.lv30 || save.achievements.lv50)) {
    save.achievements.lv15 = true;
    persist();
  }
  // 生存時間の実績を HURRY の倍速を含まない時間で判定していたため、HURRY で 10 分（20 分）を超えても取れていなかった。
  // クリア済みステージの最長記録（画面の時計）から付ける（最終ボスの 3 分以上あとまで続く記録は、実際にはエンドレスでしか出ない）
  const mig = save.migrated || (save.migrated = {});
  if (!mig.endlessTime) {
    mig.endlessTime = true;
    const longest = Math.max(0, ...STAGES.filter((st) => (save.stages[st.id] || {}).cleared).map((st) => save.stages[st.id].best || 0));
    for (const [id, sec] of [['endless20', 600], ['endless40', 1200]]) {
      if (save.achievements[id] || longest < sec) continue;
      save.achievements[id] = true;
      save.coins += ACHIEVEMENTS.find((a) => a.id === id).coins || 0;
    }
    persist();
  }
  // 画面・モードの解放を save.opened に書くようにした：条件が変わる前に開いていたものは、開いたままにする
  if (!mig.opened) {
    mig.opened = true;
    save.opened = openedBefore(save, !!pastLife());
    delete save.gates;
    persist();
  }
  // あとから足した百獣を、全ステージのクリアで現れるようにした：もう召喚していた人・全部クリアしていた人は、演出なしで開いたままにする
  if (!mig.beasts2) {
    mig.beasts2 = true;
    if (gateOpen(save, 'beasts2') || BEAST_IDS.some((id) => BEASTS[id].late && (save.beasts || {})[id] > 0)) save.opened.beasts2 = true;
    persist();
  }
  // 初めてのものを照らす説明（tips.js）を足した：もう遊んでいたセーブでは、ランの基本は見たことにする
  if (!mig.tips) {
    mig.tips = true;
    if (save.stats.runs > 0) tipsKnown(save);
    persist();
  }
  // ステージの仕掛けの説明も足した：クリアしたステージの分は見たことにする
  if (!mig.tips2) {
    mig.tips2 = true;
    stageTipsKnown(save);
    persist();
  }
  // ラン以外の画面の説明も足した：もう使っていた画面の分は見たことにする（設定で再表示を有効にした直後のセーブはそのまま）
  if (!mig.tips3) {
    mig.tips3 = true;
    if ((save.seen.tips || {}).move) pagesKnown(save);
    persist();
  }
  // 百獣の強化に要る宝石が、レベルが上がるほど増えるようにした：使った宝石の数から数え直す
  if (!mig.beastCost) {
    mig.beastCost = true;
    recountBeasts(save);
    persist();
  }
  // CHAOS は全ステージのクリアで開き、一度開いたら閉じない（save.chaosOpen）。第4章を足す前に第3章までをすべて
  // クリアしていたセーブは、第4章が増えても開いたままにする
  if (!mig.chaos4) {
    mig.chaos4 = true;
    if (STAGES.filter((st) => st.chapter <= 3).every((st) => (save.stages[st.id] || {}).cleared)) save.chaosOpen = true;
    persist();
  }
  // 第5章を足す前に第4章までをすべてクリアしていたセーブも、CHAOS は開いたままにする
  if (!mig.chaos5) {
    mig.chaos5 = true;
    if (STAGES.filter((st) => st.chapter <= 4).every((st) => (save.stages[st.id] || {}).cleared)) save.chaosOpen = true;
    persist();
  }
  // 解放条件を実績に移したキャラ：すでにその実績を持っていれば解放しておく
  for (const a of ACHIEVEMENTS) {
    if (a.unlock && save.achievements[a.id] && !save.unlocked[a.unlock]) {
      save.unlocked[a.unlock] = true;
      persist();
    }
  }
  // 覚醒を無くした：使ったジェムダスト（1 段階 30）を返す
  if (save.awaken) {
    const back = Object.values(save.awaken).reduce((a, v) => a + (Number.isFinite(v) ? v : 0), 0) * 30;
    delete save.awaken;
    save.dust = (save.dust || 0) + back;
    if (back) refunds.push(['覚醒の廃止に伴い返還', `+${back.toLocaleString()} ジェムダスト`, 'EXCHANGE']);
    persist();
  }
  // ジュエル選択と秘宝の NEW：印ができる前から使えたものには付けない
  if (!mig.charSeen) {
    mig.charSeen = true;
    save.seen.chars = { ...save.unlocked };
    persist();
  }
  if (!mig.artSeen) {
    mig.artSeen = true;
    save.seen.arts = openArts(save);
    persist();
  }
  // 宝石を持っているジュエルは使えるようにする（研磨で解放できるようになる前に手に入れた分）
  if (CHAR_IDS.filter((id) => save.jewels[id] && save.jewels[id].n && openByGem(id)).length) persist();
  if (noteOpened(save).length) persist();
  if (!DEBUG.autostart && noteLate()) persist();
  return refunds;
}
checkPast(); // 転生・合流の途中で落ちていたら続きをする
const refunds = migrateSave();

UI.initUI({ startGame, prepStage, endRun, toTitle, toStageSelect, toCall, updateNow, migrateSave, checkMetaAchievements: () => { checkAchievements(null, true); toastOpened(); } });
// セーブから判定する実績は、起動したときにも見る（条件をあとから足した実績も、満たしていればここで取れる）
if (!DEBUG.autostart) setTimeout(() => { if (checkAchievements(null, true).length) UI.refreshCoinPill(); }, 1500);

// 動作の記録（diag.js）：画面に出ている間に落ちたら、次の起動でこの様子が記録に残る
// audioRate は直前の記録からの、1 秒あたりに作った音声ノードの数（audioNodes は起動してからの合計）。audioFix は音の見張りが立て直した回数、audioSfx は音源の中で鳴らした効果音の数（音声ノードを作らない分）、audioBake は効果音の録音の「終わった数/始めた数」（x は作れなかった数）
let lastAudio = { n: 0, t: performance.now() };
const crashed = initDiag(() => {
  const top = document.getElementById('screens').lastElementChild;
  const now = performance.now(), dt = (now - lastAudio.t) / 1000;
  const audioRate = dt > 0 ? Math.round((audio.nodeCount - lastAudio.n) / dt) : 0;
  lastAudio = { n: audio.nodeCount, t: now };
  const info = {
    v: +new URL(import.meta.url).searchParams.get('v') || 0, cuts: cutCount(),
    screen: top ? [...top.classList].filter((c) => c !== 'screen' && c !== 'dim').join(' ') || 'screen' : '',
    audioNodes: audio.nodeCount, audioRate, bgm: audio.bgmTrack ? audio.bgmTrack.name : '', audioState: audio.ctx ? audio.ctx.state : '', audioFix: audio.fixes, audioSfx: audio.sfxPlays, audioBake: audio.bakes ? `${audio.bakes.done}/${audio.bakes.made}${audio.bakes.fail ? ' x' + audio.bakes.fail : ''}` : '', w: innerWidth, h: innerHeight, dpr: window.devicePixelRatio || 1,
    os: (navigator.userAgent.match(/OS ([\d_]+)/) || [])[1] || '',
  };
  const g = game;
  if (g && g.state !== 'over') {
    info.run = {
      stage: g.stage.id, time: Math.round(g.time), heat: g.heat, endless: g.endless, hyper: g.hyper, chaos: g.chaos, state: g.state, level: g.level,
      enemies: g.enemies.length, projs: g.projs.length, bullets: g.ebullets.length, pickups: g.pickups.length, parts: g.fx.parts.length,
      areas: g.areas.length, quality: g.quality || 0, cap30: !!g.cap30, lite: save.settings.ultra && save.settings.lite ? 'ultra' : !!save.settings.lite, fps: Math.round(1 / (g.frameAvg || 1 / 60)),
      boss: g.boss && g.boss.alive ? g.boss.type : null, auto: g.autoOn,
      weapons: g.weapons.map((w) => w.id + (w.evolved ? '*' : w.level)).join(','),
    };
  }
  return info;
});
window.__save = save; // デバッグ用
window.__size = SIZE;

if (DEBUG.autostart) {
  if (save.pendingRun) { delete save.pendingRun; persist(); }
  const rs = DEBUG.rush !== null ? DEBUG.rush.split('/') : null;
  const rush = rs ? { w: (rs[0] || '').split(',').filter(Boolean), p: (rs[1] || '').split(',').filter(Boolean), from: +(rs[2] || 0) } : null;
  startGame(DEBUG.autostart in GEMS ? DEBUG.autostart : 'ruby', { endless: params.has('endless'), hyper: params.has('hyper'), hurry: params.has('hurry'), chaos: params.has('chaos'), intended: params.has('intended'), bossOnly: params.has('bossonly'), stgMode: params.has('stgmode'), artifact: params.get('art'), stageId: DEBUG.stage, heat: DEBUG.heat, rush });
} else {
  UI.showTitle();
  // 中断したランがあれば再開の画面が出るので、落ちた知らせは出さない（再開の画面に重なって意味がわかりにくい）
  const hadRun = !!save.pendingRun;
  recoverPendingRun(); // 再開の確認はタイトル（ログインボーナス）の上に出す
  if (refunds.length) setTimeout(() => refunds.forEach((x) => UI.toast(...x)), 900);
  if (loadIssue) setTimeout(() => UI.toast('セーブを読み込めませんでした', loadIssue === 'prev' ? '前回の起動時の内容で始めます' : '設定のバックアップから読み込めます', 'SAVE ERROR'), 600);
  if (crashed && !hadRun) setTimeout(() => UI.toast('前回は途中で終了しました', '設定の「動作の記録」に残しました', 'DIAGNOSTIC'), 1500);
}

onSaveFail(() => setTimeout(() => UI.toast('セーブできません', '端末の空き容量を確認してください', 'SAVE ERROR'), 300));

// 宝石と百獣の絵を起動のあとに読み込んで blob の URL にし（util.js の preloadImages）、絵にしたものを持ち続ける
// （画面を開いたとき・描き直したときに、読み込みを待たずにすぐ出るように）
const keptIcons = [];
setTimeout(() => {
  paintMedals();
  preloadImages([...[...Object.keys(GEMS), ...Object.keys(GEMS).filter(hasRaw).map((id) => `${id}_raw`), 'philos', 'philos_front'].map((id) => `img/gems/${id}.webp`), ...LEGENDS.map((L) => `img/gems/lg_${L.id}.webp`), ...BEAST_IDS.map((id) => `img/beasts/${id}.webp`), ...lootList().map((l) => lootImg(l.id))]).then(() => {
    for (const u of [...Object.keys(GEMS).map((id) => gemImage(id)), ...BEAST_IDS.map((id) => beastIcon(id))]) {
      const im = new Image();
      im.src = u;
      if (im.decode) im.decode().catch(() => {});
      keptIcons.push(im);
    }
  });
}, 300);

// オフライン用 サービスワーカー
// 新しい版が入ったら自動で再読み込みする。ただし、何も開いていないタイトル画面にいるときだけ
// （再開の確認・研磨・オークションなどの途中で読み込み直すと、操作が失われる。特に再開の確認中は、
// 押した直後に読み込み直しが重なるとランが失われていた）
function safeToReload() {
  if (game || save.pendingRun || unlocking()) return false;
  const s = document.getElementById('screens');
  return s.children.length === 1 && s.firstElementChild.classList.contains('title-screen');
}
setInterval(() => { if (reloadPending && safeToReload()) location.reload(); }, 1500);
// ホームの「今すぐ更新」。新しい版があれば入れて読み込み直す（その間に別の画面へ移っていたら、ホームに戻ったとき）。
// found は新しい版が見つかったときに呼ぶ。返すのは 'latest'（最新だった）・'fail'（通信できないなど）・'done'（このあと読み込み直す）
async function updateNow(found) {
  if (!swReg) { location.reload(); return 'done'; }
  try {
    await Promise.race([swReg.update(), new Promise((ok, ng) => setTimeout(ng, 12000))]);
  } catch { return 'fail'; }
  const w = swReg.installing || swReg.waiting;
  if (!w) return reloadPending ? 'done' : 'latest';
  found();
  return new Promise((ok) => {
    const see = () => {
      if (w.state === 'activated') { reloadPending = true; ok('done'); } else if (w.state === 'redundant') ok('fail');
    };
    w.addEventListener('statechange', see);
    see();
  });
}
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  let hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    swReg = reg;
    // アプリに戻ってきたときにも更新を確認する（iOS のホーム画面アプリは再読み込みされないため）
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {});
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // 初めて入ったときは読み込み直さない（次からは新しい版）
    if (!hadController) { hadController = true; return; }
    if (safeToReload()) location.reload();
    else reloadPending = true;
  });
}
