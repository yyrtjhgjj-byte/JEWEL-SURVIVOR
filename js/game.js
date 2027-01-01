// ゲーム本体：出現・当たり判定・ダメージ・ボスの戦い・フィーバー・経験値・アイテム・BOSS モード・トレーニング・描画・途中保存（snapshot / restore）
import {
  GEMS, WEAPONS, WEAPON_IDS, WEAPON_MAX, PHILOS, AREA_CAP, CRIT_MUL, SHOT_VMAX, shotFull, cdFull, areaEff, PASSIVES, PASSIVE_IDS, MAX_WEAPONS, MAX_CHARMS, BASE_STATS, CHARACTERS, ENEMIES, SHOP, UPPER_SHOP, LIMIT_BREAK,
  charmLbMax, charmLbPer,
} from './data.js';
import { TAU, rand, randi, pick, chance, weightedPick, mix, ease } from './util.js';
import { STAGES, STAGE_BY_ID, HEAT_FULL, heatMods, runPower, TIME_SCALE, rushStep, rushJump, RUSH_DMG, CLEAR_WAIT } from './stages.js';
import { stepTips } from './tips.js';
import { AI, onEnemyKilled, thiefTick, spillEaten, spawnWall, tickWalls, moveInWall } from './enemies.js';
import { FORM2, harmless, drawOuroboros, drawDevour } from './ouroboros.js';
import { SERPENT_WARM, warmSerpent } from './serpent.js';
import { Hazards } from './hazards.js';
import { collectionStats, eliteDrop, bossDrop, upgradeTier, ROUGH } from './atelier.js';
import { beastStats, hitCap } from './beasts.js';
import { LEGEND_DMG, legendsDone } from './legends-data.js';
import { rollGear, bestGear, gearLevel, gearCap, gearCaps, gearTotal, gearApply, wornOf } from './gear-core.js';
import { ARTIFACT_BY_ID, ARTIFACT_MAX, unlockedArtifacts } from './artifacts.js';
import { FX } from './fx.js';
import { newWhelp, stepWhelp, drawWhelp } from './whelp.js';
import { rankCoinMul } from './rank.js';
import { bossStart, intendedPlan, intendedRun, paced, ripeGear, INTENDED_CAP, INTENDED_REVIVES, STG_FOE, STG_HP } from './intended.js';
const CAM_SCALE = +new URLSearchParams(location.search).get('cam') || 1; // 試し用：?cam=0.8
import { ELEMENTS, recalcElements, procElement, elementVs, tickElements, elementMove, blindDt, touchMul, onElementHit, onElementKill, updateElements, earthGuard, earthBreak } from './elements.js';
import { LOGIC, weaponStats, stoneMul, drawArea, bodyOf, oneLimb } from './weapons.js';
import { stoneInit, stoneBag, stoneUpdate } from './philos.js';
import { K, setRed } from './red.js';
import { drawShot, shotHit, drawFlamePetal, gemBlast } from './shot-art.js';
import { BOSS_ART, BOSS_MATES } from './boss-art.js';
import { spriteOf, putEnemy, bakedArt, drawPlayer, xpSprite, itemSprite, roughSprite, backgroundTile, starSprite, dotSprite, softSprite } from './render.js';
import { audio, FEVER_TEMPO } from './audio.js';
import { drawCircleWarn, warnLine } from './gimmick-kit.js';
import './zmey.js';
import { drawNeedles } from './peluda.js';
import { drawBaugar } from './fafnir.js';
import './ladon.js';
import './orochi.js';
import { drawNid } from './nidhogg.js';
import { drawStg } from './draco-stg.js';
import './draco.js';
import { beginDuel, enterArena, resumeDuel, stepScene, stepArena, drawDuelFloor, drawDuelWall, drawScene, duelWon, dragonAir, dragonWarn, duelAvoid } from './duel.js';
import { veil, thinOf } from './veil.js';
import { diagNote, diagQuality } from './diag.js';
import { watchCuts } from './strip.js';
import { bossSize, meSize } from './size.js';
import { save } from './save.js';

// ------------------------------------------------------------------ 空間グリッド
class Grid {
  constructor(cell = 64) {
    this.cell = cell;
    this.map = new Map();
    this.used = [];
    // 体の大きい敵（ボスなど）は中心のセルだけでは縁の当たりを取りこぼすので別に持つ
    this.big = [];
  }
  clear() {
    for (const a of this.used) a.length = 0;
    this.used.length = 0;
    // 通ったセルの配列が溜まり続けないよう、ときどき作り直す
    if (this.map.size > 3000) this.map.clear();
    this.big.length = 0;
  }
  key(cx, cy) { return (cx + 32768) * 65536 + (cy + 32768); }
  insert(e) {
    if (e.r > 24) { this.big.push(e); return; }
    const k = this.key(Math.floor(e.x / this.cell), Math.floor(e.y / this.cell));
    let a = this.map.get(k);
    if (!a) { a = []; this.map.set(k, a); }
    if (a.length === 0) this.used.push(a);
    a.push(e);
  }
  query(x, y, r, out) {
    out.length = 0;
    const c = this.cell;
    const x0 = Math.floor((x - r) / c), x1 = Math.floor((x + r) / c);
    const y0 = Math.floor((y - r) / c), y1 = Math.floor((y + r) / c);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cy = y0; cy <= y1; cy++) {
        const a = this.map.get(this.key(cx, cy));
        if (a) for (let i = 0; i < a.length; i++) out.push(a[i]);
      }
    }
    for (const e of this.big) {
      const rr = r + e.r;
      if ((e.x - x) ** 2 + (e.y - y) ** 2 < rr * rr) out.push(e);
    }
    return out;
  }
}

// ステージの色に 敵を染める
const BASE_COL = { slime: '#7a64a8', bat: '#5a4a80', ghost: '#9c90c8', toge: '#6a3a70', golem: '#7a6a60', knight: '#3c3456',
  spawn: '#5a5a70', byakhee: '#4a4a62', eyes: '#4e4c66', thorn: '#5a3a5a', crawler: '#7a5a5a', cultist: '#2a2438',
  moryo: '#5a2a32', kochou: '#5a4a38', chimi: '#4a6a5a', kyubi: '#b8783a', kui: '#3a5a7a', keiten: '#6a5040',
  sulphur: '#b8902a', quicksilver: '#8a90a0', salt: '#a8b0c0', misbirth: '#a07a6a', ashman: '#6a6460', leadknight: '#4a4e5a' };
const tintCache = {};
function TINT(type, tint) {
  const k = type + tint;
  if (tintCache[k]) return tintCache[k];
  const m = mix(BASE_COL[type] || '#6b5a8e', tint, 0.55).match(/\d+/g).map(Number);
  return (tintCache[k] = '#' + m.map((v) => v.toString(16).padStart(2, '0')).join(''));
}

// 今のコマで update を回す回数（dt は前のコマからの秒数、acc は貯まった秒数）。コマの時刻は揺れて届くので（iPhone の Safari は 1 ミリ秒単位）、
// 貯まった分を割るだけだと、1 度も進まないコマと 2 回進むコマが混じって、軽くても動きがガタつく。
// 間隔が k 回分に近ければちょうど k 回とし、端数は持ち越す。端数が 1 回分になったら足し引きするので、時間はずれない
const stepsFor = (dt, acc) => {
  const k = Math.round(dt * 60);
  return k > 0 && Math.abs(dt * 60 - k) < 0.4 && Math.abs(acc * 60 - k) < 1 ? k : Math.floor(acc * 60 + 1e-4);
};

// BOSS モード（ステージのボスの連戦）：ボスを倒してから次のボスが出るまでの秒数
export const RUSH_GAP = 5;

// 羽ばたく敵（絵のコマを交互に切り替える）
const FLAP = new Set(['bat', 'byakhee', 'kochou', 'washiko', 'aquila']);

// トレーニングの的の HP の倍率（data.js のボスの hp に掛ける）
const BOSS_HP = 2.7;
// BOSS モードのボスの HP：装備が Lv1 から宝箱で育つまでの割引（倒した数ごと。このあとは 1）
// 飛ばした分の宝箱で育つ量：火力の目安（estPower）の伸びの何乗か（装備 5 通りの実測で 0.5〜0.89 乗。大きく見積もると、倒せない周まで飛んでしまう）
const RUSH_GROW = 0.7;
// 見積もりで飛ぶときは、秒数をこの倍にみて余裕を取る（倒した実績のある周の終わりの 1 回目だけは、そのまま）
const RUSH_SURE = 2;
// ボスが、いまの火力で何秒ぶんの相手だったか。余ったダメージも数えるので、瞬殺でもどれだけ余裕があったかがわかる。
// 当たるまでの間があるウェポンもあるので、PACE_MIN 秒より早く終わった戦いは、その秒数でそれだけのダメージが出たとみなす
const PACE_MIN = 1;
function paceOf(e) {
  const t = Math.max(e.openT || 0, PACE_MIN);
  return e.raw > e.maxHp ? t * e.maxHp / e.raw : t;
}
const RUSH_WARM = [0.2, 0.35, 0.45, 0.45, 0.55, 0.9];
// CHAOS：全ウェポン・全チャームを持って始め、レベルアップ 1 回の強化・宝箱の中身・敵の HP と攻撃力をこの倍にする（ユーザーの指定）
export const CHAOS = 5;
// CHAOS のボスの HP に、さらに掛ける倍率（全ウェポンの火力が 1 体に集まるぶん）
const CHAOS_BOSS = 2;
// ボスが生きている間の雑魚の同時出現数と出現ペースの倍率（中ボス・ステージの最終ボス。ボス戦に集中できるように）
const BOSS_TRASH = 0.5, FINAL_TRASH = 0.2;
// ボスの体に触れたときの痛さ（攻撃力に掛ける。竜は、竜ごとに決める）。1 倍だと、弾の 2 倍ほどになり、育ちかけでは 1 回で倒れる
const BOSS_TOUCH = 0.6;
// ボスの攻撃力の倍率（省くと 1.5）。第3・4章は、時間の伸びが第5章より大きく掛かるぶん、ふつうの育ちで弾 1 つが最大 HP の 3 割を超えないように下げる
const BOSS_DMG = { 3: 1.2, 4: 1.2 };
// エリートの HP（同じ時刻の雑魚の何倍か）
const ELITE_HP = 1.5;
// 胴（ワーム・ウロボロスの節）に当てたダメージが頭に届く割合
const SEG_PASS = 0.6;
// 画面の外の敵へのダメージの倍率（damage）
const OFFSCREEN_DMG = 0.5;
// 強さ連動（雑魚とボスで共通。adapt。BOSS モード・トレーニングは除く）。その時刻にふつうに育てた強さ（estPower）：[ランの秒数, 強さ]
const POWER_REF = [[0, 600], [60, 1000], [120, 2500], [180, 7000], [240, 18000], [300, 35000], [360, 60000], [420, 90000], [480, 120000]];
// ふつうより弱いときは敵をしっかり柔らかく、強いときは少しだけ硬くする（育てた分は無双できる）：弱いときの指数・強いときの指数・下限
const POWER_DOWN = 0.6, POWER_UP = 0.2, POWER_MIN = 0.25;
function refPower(t) {
  const R = POWER_REF;
  let i = 1;
  while (i < R.length - 1 && t > R[i][0]) i++;
  const [t0, a] = R[i - 1], [t1, b] = R[i];
  return a * (b / a) ** Math.min(1, (t - t0) / (t1 - t0));
}
// 賢者の石の完成の演出：背景がもとに戻るまでの秒数（ENDLESS で続くとき）
const STONE_BG = 14;
const BREAK_NEED = 0.42;
const BREAK_GROW = 1.5;
// ブレイクゲージのたまりやすさ（どの距離でも同じ倍率。ブレイクしやすすぎたため 0.85 倍に。ユーザーの指定）
const BREAK_EASE = 0.85;
// ブレイクでダウンしている秒数
export const BREAK_TIME = 3;
// ジュエルシーフが逃げるまでの秒数
export const THIEF_LIFE = 15;
// ダウンが明けてから、ゲージがたまり始めるまでの秒数（早く倒せるほどブレイクの回数が減る。ずっとダウンしているように見えないように）
const BREAK_LOCK = 10;
// 相手がいなくても決まった間隔で弾を出すウェポン（weaponWatch で見張る）
const STEADY = new Set(['ruby', 'diamond']);
// トレーニングの的が魅了されたときに歩く速さ（雑魚の平均くらい）と、元の場所へ戻る速さ（px/秒）
const TRAIN_WALK = 60, TRAIN_BACK = 200;
// 当てるたびの回復（ガーネット）の 1 秒あたりの上限：固定の分と、最大 HP に掛ける分
const HIT_HEAL = 8, HIT_HEAL_HP = 0.01;
// 当たった敵の光：光って消えるまでの秒数、次に光るまでの間（1 秒に 3 回まで）、ボスの光の強さ（体が大きいので雑魚より弱く）
const GLOW_T = 0.14, GLOW_GAP = 0.34, GLOW_BOSS = 0.7;
// しずくを吸い寄せる範囲（回収範囲の何倍か）
const DEW_PULL = 1.6;
// トレーニングの DPS（直近）を何秒分で割るか
const TRAIN_WIN = 10;
// トレーニングの木人の HP：STAGE n の最終ボスと同じ（ヒート 0）
export function trainDummyHp(n) {
  const st = STAGES[Math.max(0, Math.min(STAGES.length - 1, n - 1))];
  const ev = st.events.find((e) => e.type === 'boss' && e.enemy === st.finalBoss);
  return ENEMIES[st.finalBoss].hp * BOSS_HP * ((ev && ev.mul) || 1) * st.hp;
}

// 雑魚の重さ：押し返し（ノックバック）の効きやすさ。体の大きい敵ほど押し返しにくい
// （半径 13 以下は 1、16 で 0.72、20 で 0.5、24 で 0.37）。エリートはさらに 0.3 倍、ボスは 0.05
const kbWeight = (d, elite) => (d.duel ? 0 : d.boss ? 0.05 : Math.min(1, Math.pow(13 / d.r, 1.6)) * (elite || d.ai === 'thief' ? 0.3 : 1));

// フィーバーが始まったときの、四辺から差し込む光が引くまでの秒数
const FEVER_GLOW = 1.1;
const KILL_MILESTONES = [100, 250, 500, 1000, 1500, 2000, 3000, 4000, 5000, 7500, 10000];

// 必要経験値。Lv15（2:00 ごろ）までの序盤はそのままに、そのあとの伸びを大きくしてある（1 レベルごとの増分が Lv15・30・60 を境に増える）
// 始めたばかりの人の経験値の上乗せ（rookieXp）
const ROOKIE_XP = 1.5, ROOKIE_T = 120;
const xpFor = (l) => Math.round(1.25 * 1.75 * 1.8 * (3 + (l - 1) * 4 + Math.max(0, l - 15) * 8 + Math.max(0, l - 30) * 10 + Math.max(0, l - 60) * 10));

// 正八面体の賢者の石（drawStoneBack）。S：中心から頂点までの長さ、rot：縦の軸まわりの回転。面ごとに光の向きで塗り、稜線を光らせる
const OCTA_V = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const OCTA_F = [];
for (const y of [2, 3]) for (const [a, b] of [[0, 4], [4, 1], [1, 5], [5, 0]]) OCTA_F.push(y === 2 ? [y, a, b] : [y, b, a]);
function drawOctahedron(ctx, S, rot, alpha) {
  const tilt = 0.32, cr = Math.cos(rot), sr = Math.sin(rot), ct = Math.cos(tilt), st = Math.sin(tilt);
  // y は上向き、z は手前向き。縦の軸まわりに回し、手前へ少し倒す
  const P = OCTA_V.map(([x, y, z]) => { const x1 = x * cr + z * sr, z1 = -x * sr + z * cr; return [x1, y * ct - z1 * st, y * st + z1 * ct]; });
  const L = [-0.45, 0.6, 0.66];
  const faces = [];
  for (const f of OCTA_F) {
    const [A, B, C] = f.map((i) => P[i]);
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n); n = n.map((c) => c / l);
    // 外向きにそろえる（重心と同じ向き）
    const cx = A[0] + B[0] + C[0], cy = A[1] + B[1] + C[1], cz = A[2] + B[2] + C[2];
    if (n[0] * cx + n[1] * cy + n[2] * cz < 0) n = n.map((c) => -c);
    faces.push({ pts: [A, B, C], n, z: cz });
  }
  faces.sort((a, b) => a.z - b.z);
  ctx.globalAlpha = alpha;
  for (const F of faces) {
    if (F.n[2] <= 0) continue;
    const d = Math.max(0, F.n[0] * L[0] + F.n[1] * L[1] + F.n[2] * L[2]);
    const lum = 0.45 + 0.6 * d;
    const [A, B, C] = F.pts.map((q) => [q[0] * S, -q[1] * S]);
    const gr = ctx.createLinearGradient(A[0], A[1], (B[0] + C[0]) / 2, (B[1] + C[1]) / 2);
    gr.addColorStop(0, `rgb(${Math.round(255 * Math.min(1, lum * 1.25))},${Math.round(70 * lum)},${Math.round(80 * lum)})`);
    gr.addColorStop(1, `rgb(${Math.round(150 * lum)},${Math.round(8 * lum)},${Math.round(24 * lum)})`);
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(C[0], C[1]); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,226,170,0.95)';
    ctx.lineWidth = Math.max(2, S * 0.018);
    ctx.stroke();
  }
}

export class Game {
  constructor(canvas, hooks, opts = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.hooks = hooks;
    this.charId = opts.charId || 'ruby';
    this.endless = !!opts.endless;
    this.hyper = !!opts.hyper; // 自機・敵の移動 ×1.65、敵弾 ×1.2、コイン ×1.5
    this.hurry = !!opts.hurry; // ステージの時計が 2 倍速で進む
    this.chaos = !!opts.chaos && !opts.rush && !opts.train; // CHAOS（全ステージクリアで解放）
    this.intended = !!opts.intended; // INTENDED（intended.js）：自機の強さを固定し、ブレイクなし
    this.bossOnly = this.intended && !!opts.bossOnly; // INTENDED の「ボスから開始」：育った装備で、最終ボスとだけ戦う
    this.stgMode = this.bossOnly && !!opts.stgMode; // さらに「STG 風モード」：ウェポンとチャームの代わりに、針と四角弾を撃つ（draco-stg.js の stepShots）
    this.foeHp = this.stgMode ? STG_FOE : 1;
    this.banished = new Set(); // バニッシュした武器・チャーム（このランでは候補に出ない）
    this.spent = new Set(); // 身代わりに砕けたマラカイト（このランでは候補に出ない）
    // 秘宝
    this.arts = [];
    this.artSet = new Set();
    this.revBuff = 0; // 護石のペンダント：復活した回数
    this.healedTotal = 0;
    this.moved = 0;
    this.goldFeverT = 0;
    this.goldFeverCd = 0;
    this.prismT = 0;
    this.stage = STAGE_BY_ID[opts.stageId] || STAGE_BY_ID.wastes;
    this.heat = opts.heat || 0;
    this.heatM = heatMods(this.heat);
    this.stageTime = this.stage.time;
    // 時間で進むラン（BOSS モード・トレーニングではない）の敵の強さ（stages.js の RUN）。
    // CHAOS は全ステージのクリア後なので、前のステージも最後のステージの強さに近づけておく（最大のヒートのときと同じ割合）
    this.run = opts.rush || opts.train ? null : runPower(this.stage, this.chaos ? HEAT_FULL : this.heat);
    if (this.intended) this.run = intendedRun(this.stage, this.run);
    this.plan = this.intended ? intendedPlan(this.stage.no, save) : null; // セーブの代わりに使う強化
    this.stageDmg = (this.run || this.stage).dmg * this.heatM.dmg;
    this.lasers = [];
    this.warns = [];
    this.walls = []; // 敵の壁（enemies.js の spawnWall）
    // BOSS モード：雑魚は出さず、ステージのボス（中ボス・最終ボス）を順に出し続ける。1 周するたびに 2 倍。ギミックはなし
    this.rush = opts.rush || null;
    // トレーニング：選んだ装備で的（木人・群れ）を相手に火力などを測る。経験値・ドロップ・報酬・記録なし
    this.train = opts.train || null;
    this.trainSpeed = 1;
    this.trainHold = false; // 左のパネルの一時停止（画面を開かずに、動きと数字を止める）
    this.rushKills = 0;
    // 最高記録の続きから始めたときの開始位置（それまでに倒した数。rushWarp）
    this.rushFrom = 0;
    // 実際に倒した所（記録になる。飛び級した先は、そこのボスを倒すまで数えない）・飛ばした周・この周でいちばんかかったボスの秒数
    this.rushDone = this.rushSkip = this.rushSlow = 0;
    // 最終ボスを倒すまでの秒数（攻撃が通る間だけ。HEAT の飛び級に使う）
    this.finalT = this.finalPace = null;
    this.rushNextT = 3;
    this.rushOrder = this.stage.events.filter((e) => e.type === 'boss').map((e) => ({ enemy: e.enemy, mul: e.mul || 1, t: e.t, home: e.home }));
    // 最終ボス連戦：いま戦っているボスのもとのステージ（ボスが呼ぶ雑魚の強さにも使う）
    this.rushHome = null;
    this.hazards = new Hazards(this, this.rush || this.train ? { ...this.stage, hazard: null } : this.stage);
    this.bot = !!opts.bot;
    this.god = !!opts.god;
    this.noRender = !!opts.noRender;
    this.fx = new FX();
    // 低負荷モード（設定）：最初から画質をいちばん下の段にして固定する（解像度 0.5 倍・演出を軽く）
    this.liteMode = !!save.settings.lite;
    if (this.liteMode) { this.quality = 2; this.resScale = 0.5; this.fx.lite = true; }
    // 超低負荷モード（設定）：低負荷に加えて、パーティクル・数字・輪・稲妻・揺れ・アイテムの光を大きく減らす（fx.ultra）
    this.ultraMode = this.liteMode && !!save.settings.ultra;
    this.fx.ultra = this.ultraMode;
    this.grid = new Grid(64);
    this.enemies = [];
    this.projs = [];
    this.projAt = {}; // ウェポンごとの、最後に弾を出した時刻（weaponWatch）
    this.areas = [];
    this.pickups = [];
    this.ebullets = [];
    this.weapons = [];
    this.passives = [];
    this.input = { x: 0, y: 0 };
    this.t0 = this.bossOnly ? bossStart(this.stage) : 0; // 始まりの時刻（遊んだ時間は、ここから数える）
    this.time = opts.startTime || this.t0;
    this.clock = this.time; // 実際に進んだ秒数の時計。time は画面の時計で、HURRY では 2 倍で進む。当たりの間隔・攻撃の見張り・蛇行・見た目の動きはこちらで数える
    this.hurt = 0; // 受けたダメージの合計（アーマーなどで減らした後。実績「かすり傷」）
    this.state = 'play';
    this.modalQueue = [];
    this.roughGot = { shard: 0, rough: 0, large: 0, mystic: 0 }; // 拾った原石
    this.eid = 0;
    this.level = 1;
    this.xp = 0;
    this.xpNext = xpFor(1);
    this.pendingLevels = 0;
    this.kills = 0;
    this.coins = 0;
    this.totalDmg = 0;
    this.dmgBy = {};
    this.combo = 0;
    this.comboT = 0;
    this.maxCombo = 0;
    this.feverGauge = 0;
    this.feverNeed = 120;
    this.feverT = 0;
    this.fevers = 0;
    this.evolvedCount = 0;
    this.bosses = 0;
    this.gearGot = []; // 手に入れたアクセサリー（リザルトで鑑定する）
    this.gearWin = 0; // そのうち、竜を倒してもらった数（いつも終わりの gearWin 個）
    this.miracles = 0;
    this.killsByType = {};
    this.timeScale = 1;
    this.slowT = 0;
    this.timeStopT = 0;
    this.spawnAcc = 0;
    this.eventIdx = 0;
    while (this.eventIdx < this.stage.events.length && this.stage.events[this.eventIdx].t < this.time) this.eventIdx++;
    this.propT = 5;
    this.boss = null;
    this.milestoneIdx = 0;
    this.healCap = 0;
    this.healShow = 0; // 表示待ちの回復量
    this.healShowT = 0;
    this.acc = 0;
    this.hudT = 0;
    this.achT = 0;
    this.cleared = false;
    this.clearCoins = 0; // 最終ボスの宝箱の代わりに、リザルトで足すコイン
    this.nextEndlessBoss = Math.max(this.stageTime, this.time) + 180;
    this.nextEndlessEvent = Math.max(this.stageTime, this.time) + 45;
    this.rerolls = 0;
    this.player = { x: 0, y: 0, r: 12, hp: 100, maxHp: 100, face: 1, dirX: 1, dirY: 0, moving: false, hurtT: 0, iT: 0, slowT: 0, slowMul: 1 };
    this.call = opts.call || null; // 呼び出した竜との戦い（call.js）：{ id, n 強さ }。経験値もふだんの戦利品も出ない
    this.whelp = opts.whelp ? newWhelp(this, opts.whelp) : null; // 連れている子竜（whelp.js）
    this.computeStats();
    this.player.hp = this.stats.maxHp;
    this.rerolls = this.stats.reroll;
    // オートコレクト（上位工房）。ランごとに OFF から始め、ポーズとレベルアップの画面で切り替える
    this.autoPick = false;
    this.skips = this.stats.skip;
    this.banishes = this.stats.banish;
    this.revives = this.intended ? INTENDED_REVIVES : this.stats.revive;
    this.startWeapon = CHARACTERS[this.charId].weapon;
    // 賢者の石：ウェポンは石 1 つだけ（どのモードでも）。攻撃の絵は赤で描く
    const only = this.startWeapon === PHILOS.id;
    setRed(only);
    if (this.rush) {
      // BOSS モード：自由に選んだ武器（4 つまで）とチャーム（6 つまで）を Lv1 で持つ
      for (const id of (only ? [] : this.rush.w || []).slice(0, MAX_WEAPONS)) if (WEAPONS[id] && !this.getWeapon(id)) this.addWeapon(id);
      if (!this.weapons.length) this.addWeapon(this.startWeapon);
      for (const id of (this.rush.p || []).slice(0, MAX_CHARMS)) if (PASSIVES[id] && !this.getPassive(id)) this.addPassive(id);
      this.player.hp = this.stats.maxHp;
    } else if (this.train) this.trainSetup();
    else if (this.bossOnly) {
      const R = ripeGear(this.stage, this.startWeapon);
      if (!this.stgMode) this.equip(R);
      this.level = R.level;
    }
    else if (this.chaos) {
      // CHAOS：ジュエルのウェポンを先頭に、全ウェポン・全チャームを Lv1 で持つ
      this.addWeapon(this.startWeapon);
      if (!only) for (const id of WEAPON_IDS) if (!this.getWeapon(id)) this.addWeapon(id);
      for (const id of PASSIVE_IDS) this.addPassive(id);
      this.player.hp = this.stats.maxHp;
    } else this.addWeapon(CHARACTERS[this.charId].weapon);
    this.lodestoneNext = (Math.floor(this.time / 120) + 1) * 120;
    this.hopeNext = this.time + 60;
    if (opts.artifact && ARTIFACT_BY_ID[opts.artifact]) this.addArtifact(opts.artifact, true);
    // 上位工房「秘宝の持ち込み」：2 つ目の秘宝と、1 ランで持てる数 +1
    // INTENDED は持ち込めず、中ボスが落とす 1 つだけ
    this.artMax = this.intended ? 1 : ARTIFACT_MAX + (this.stats.art2 ? 1 : 0);
    if (this.stats.art2 && opts.artifact2 && ARTIFACT_BY_ID[opts.artifact2]) this.addArtifact(opts.artifact2, true);
    // 上位工房「初期強化」：開始時のレベルアップ
    // （BOSS モードでは石を宝箱でしか強化しないので、なし）
    if (!this.rush && !this.train && !this.bossOnly && !this.call) for (let i = 0; i < this.stats.startLv; i++) { this.level++; this.pendingLevels++; this.modalQueue.push({ type: 'level' }); }
    this.xpNext = xpFor(this.level);
    if (opts.build) this.debugBuild(opts.build);
    this.resize();
  }

  // ---------------------------------------------------------------- ステータス
  // ラン外の強化（キャラ・工房・上位工房・練度・百獣・伝説の宝石）を足したステータス。from はセーブか、INTENDED の決まった強化
  outerStats(from) {
    const s = { ...BASE_STATS };
    const add = (per, lv = 1) => { for (const k in per) s[k] = (s[k] || 0) + per[k] * lv; };
    add(CHARACTERS[this.charId].stats);
    for (const it of SHOP) {
      const lv = from.upgrades[it.id] || 0;
      if (lv) add(it.per, lv);
    }
    for (const it of UPPER_SHOP) { // 上位工房
      const lv2 = (from.upgrades2 || {})[it.id] || 0;
      if (lv2 && !(from.upgrades2Off || {})[it.id]) add(it.per, lv2);
    }
    add(collectionStats(from)); // 研磨コレクションの練度ボーナス
    add(beastStats(from)); // 百獣
    // 伝説の宝石：完成した数だけ与ダメージが上がる
    add({ dmgUp: LEGEND_DMG * legendsDone(from) });
    return s;
  }
  computeStats() {
    const s = this.outerStats(this.plan || save);
    const add = (per, lv = 1) => { for (const k in per) s[k] = (s[k] || 0) + per[k] * lv; };
    // INTENDED でも、報酬の倍率（コイン・原石の質）は自分のもの
    if (this.plan) { const own = this.outerStats(save); for (const k of ['greed', 'coinDrop', 'roughUp']) s[k] = own[k]; }
    // 攻撃力はラン外（キャラ・工房・練度・百獣）とラン中（チャーム・秘宝・上限超過）を別枠で掛け合わせる
    const mightOut = s.might;
    s.might = 1;
    // チャームは秘宝の倍率（ペンダントの最大HP・プリズムの範囲）より先に足す（チャームの分にも倍率が掛かるように）
    for (const p of this.passives) {
      add(PASSIVES[p.id].per, p.level);
      // チャームのリミットブレイク（上限を超えて重ねた古い途中保存があっても、上限までしか数えない）
      if (p.lbN) add(charmLbPer(p.id), Math.min(p.lbN, charmLbMax(p.id)));
    }
    // 秘宝
    if (this.artSet && this.artSet.has('box')) {
      const empty = Math.max(0, MAX_WEAPONS - (this.weapons ? this.weapons.length : 1));
      s.might += 0.2 * empty;
      s.cooldown -= 0.08 * empty;
    }
    s.maxHp *= 1 + s.hpMul; // 百獣（ペルシャ）
    if (this.stgMode) s.maxHp *= STG_HP;
    if (this.revBuff) {
      const n = this.revBuff;
      s.maxHp *= 1 + 0.2 * n;
      s.armor += n;
      s.might += 0.1 * n;
      s.area += 0.07 * n;
      s.speed += 0.1 * n;
      s.duration += 0.1 * n;
    }
    // 賢者の石：最大 HP の半分を石に吸われる（ゲージの右半分が黒くつぶれる。render の HP バー）
    this.hpEaten = CHARACTERS[this.charId].weapon === PHILOS.id && !this.stgMode ? 1 - PHILOS.hp : 0;
    s.maxHp *= 1 - this.hpEaten;
    s.greed *= rankCoinMul(); // ユーザーランクによる獲得コインの倍率
    if (this.run && !this.chaos) s.greed *= this.run.coin;
    // ヒート・HYPER のコインの倍率もラン中に掛ける（HUD のコインとリザルトの獲得コインが一致するように）
    s.greed *= (1 + (0.3 + s.heatCoin) * this.heat) * (this.hyper ? 1.5 : 1); // ヒート 1 段階ごとに +30%（上位工房のヒートの報酬で上乗せ）
    // アクセサリー：3 つの分を足してから、全部を足し終えたステータスに掛ける（ユーザーの指定）。攻撃力は最後の値に掛かるように、ラン外の枠へ
    const worn = gearTotal(wornOf(save.gear), this.charId), gear = this.plan ? { greed: worn.greed } : worn;
    gearApply(s, gear);
    recalcElements(this);
    // 上限を超えた分は攻撃力（ラン中の枠）に変える。攻撃範囲の上限（AREA_CAP）は、範囲のインフレと、描画が重くなって古い iPhone で落ちるのを防ぐため
    // capIn・areaIn は、上限を通す前の値（おまかせ編成が、着けたときの値を計算し直すのに使う）
    s.capIn = { cooldown: s.cooldown, guard: s.guard, crit: s.crit };
    const over = gearCaps(s);
    s.areaIn = s.area;
    s.overIn = over;
    s.mightIn = s.might;
    s.mightOut = mightOut * (1 + (gear.might || 0));
    this.applyArea(s);
    const oldMax = this.stats ? this.stats.maxHp : s.maxHp;
    this.stats = s;
    const p = this.player;
    if (p) {
      p.maxHp = s.maxHp;
      if (s.maxHp > oldMax) p.hp += s.maxHp - oldMax;
      p.hp = Math.min(p.hp, p.maxHp);
    }
    this.weaponStat();
    this.est = this.estPower();
    // BOSS モードでボスが呼ぶ雑魚の硬さ：自機の強さの平方根に連動させる
    this.trashMul = Math.min(10, Math.max(1, Math.sqrt(this.est / 3500)));
  }

  weaponStat() {
    for (const w of this.weapons) {
      w.s = weaponStats(this, w);
      if (w.live) for (const f of w.live) f.s = weaponStats(this, f);
    }
  }
  // 賢者の石（石で遊ぶランだけ。ウェポンはこれ 1 つ）
  get stone() { const w = this.weapons[0]; return w && w.live ? w : null; }
  // いま攻撃しているウェポン。石なら変化先
  get acting() { const w = this.stone; return w ? (w.cur ? [w.cur] : []) : this.weapons; }
  // 描くウェポン。石なら変化先と、その前の変化の残り
  // 自機の体の大きさ（赤い竜と戦っている間だけ小さくなる。draco.js の g.duel.mini）
  get bodyScale() { return this.duel && this.duel.mini ? 1 - 0.5 * this.duel.mini : meSize(this); }
  // 武器を止めている間（竜の変身など）は、止まった玉などが浮いて残らないように描かない
  get drawn() { if (this.duel && this.duel.hush) return []; const w = this.stone; return w ? w.live : this.weapons; }
  // ウェポン id の状態。石なら、その id に変化したときのもの
  formOf(id) { const w = this.stone; return w ? w.forms[id] : this.getWeapon(id); }

  // 強さ連動：その時刻のふつうの強さ（POWER_REF）と比べた倍率。雑魚とボスで共通
  adapt() {
    const r = this.est / refPower(this.time);
    return r < 1 ? Math.max(POWER_MIN, r ** POWER_DOWN) : r ** POWER_UP;
  }
  // 雑魚の HP の、自機の育ちによる倍率：ふつうの強さの伸び（平方根）× 強さ連動
  trashPower() {
    return this.run ? Math.sqrt(Math.max(1, refPower(this.time) / 3500)) * this.adapt() : this.trashMul;
  }
  // ボスの HP（ヒート・CHAOS・BOSS モードの周の倍率を掛ける前）。st：強さの元のステージ、mul：ENDLESS などの補正
  bossHp(type, st, mul) {
    // 予定表にないボス（ボスが呼ぶ仲間）は、最終ボスとの HP の比で決める
    const of = (B) => (B[type] || ENEMIES[type].hp * B[st.finalBoss] / ENEMIES[st.finalBoss].hp) * mul;
    return this.run ? of(this.run.boss) * this.adapt() * (this.chaos ? CHAOS_BOSS : 1) * this.foeHp : of(st.run.rush) * (this.rush ? RUSH_WARM[this.rushKills * this.rushUnit] || 1 : 1);
  }

  // 自機の火力の目安（武器 1 つの群れへの DPS の目安：Lv1 約 300、Lv4 約 700、Lv8 約 6500、進化後 約 20000。tools/measure/weapons.js の計測とほぼ同じ桁）
  estPower() {
    const EST = [300, 420, 560, 700, 1100, 1800, 3200, 6500];
    let sum = 0;
    for (const w of this.weapons) {
      const lb = w.lb || {};
      const base = (w.evolved ? 20000 : EST[Math.min(8, w.level) - 1]) * (w.live ? stoneMul(this, w.level) : 1);
      sum += base * (1 + (lb.dmg || 0)) / (1 - (lb.cd || 0)) * (1 + (lb.amount || 0) * 0.25);
    }
    const st = this.stats;
    return sum * st.might / Math.max(0.35, st.cooldown) * (1 + (st.amount || 0) * 0.25);
  }

  // テスト用：ぶきを いっぱい もたせる  build = "ruby,sapphire,...:evo"
  debugBuild(spec) {
    const [list, flag] = spec.split(':');
    const ids = list === 'all' ? WEAPON_IDS.slice(0, 6) : list.split(',').filter((x) => WEAPONS[x]);
    for (const id of ids) {
      const w = this.getWeapon(id) || (this.weapons.length < MAX_WEAPONS ? this.addWeapon(id) : null);
      if (!w) continue;
      w.level = WEAPON_MAX;
      const partner = WEAPONS[id].evo.with;
      if (!this.getPassive(partner) && this.passives.length < MAX_CHARMS) this.addPassive(partner);
      if (flag === 'evo') w.evolved = true;
    }
    this.computeStats();
  }

  // ウェポンの見張り：相手がいなくても撃ち続けるはずのウェポン（STEADY）が撃たなくなったら、立て直して動作の記録に残す。
  // 「ルビーの弾が出なくなった」という報告があり、再現できていないので、起きたときの状態をつかむためのもの
  weaponWatch(dt) {
    this.watchT = (this.watchT || 0) - dt;
    if (this.watchT > 0) return;
    this.watchT = 1;
    for (const w of this.weapons) {
      if (!STEADY.has(w.id) || !w.s) continue;
      const last = this.projAt[w.id] ?? w.bornT ?? this.clock;
      if (this.clock - last < Math.max(6, w.s.cd * 5)) continue;
      if (!w.stallNoted) {
        w.stallNoted = true;
        diagNote({ kind: 'weapon', why: 'stall', id: w.id, lv: w.level, evo: !!w.evolved, wt: w.t, cd: w.s.cd, amount: w.s.amount, speed: w.s.speed, life: w.s.life, bq: (w.bq || []).slice(0, 4).map((b) => b.t), bqN: (w.bq || []).length, px: this.player.x, py: this.player.y });
      }
      w.bq = [];
      w.t = 0;
      this.projAt[w.id] = this.clock;
    }
  }

  // 竜の首や胴の細切れ（strip.js）の見張り：白紙になっていたら切り直し、まとまって消えていたら動作の記録に残す
  cutWatch(dt) {
    this.cutT = (this.cutT || 0) - dt;
    if (this.cutT > 0) return;
    this.cutT = 3;
    const [n, of] = watchCuts();
    if (n < 8 || n < of * 0.3 || this.cutNoted) return;
    this.cutNoted = true;
    diagNote({ kind: 'cut', why: 'blank', n, of });
  }

  addWeapon(id) {
    const w = { id, level: 1, t: 0, evolved: false, bornT: this.clock };
    this.weapons.push(w);
    if (id === PHILOS.id) stoneInit(w);
    w.s = weaponStats(this, w);
    if (!this.dmgBy[id]) this.dmgBy[id] = 0;
    if (!w.live) save.seen.weapons[id] = true;
    recalcElements(this);
    if (this.artSet.has('box')) this.computeStats(); // 空きの武器枠が変わるので再計算
    return w;
  }
  addPassive(id) {
    const p = { id, level: 1 };
    this.passives.push(p);
    // マラカイト：復活の残り回数を増やす
    if (PASSIVES[id].revive) this.revives += PASSIVES[id].revive;
    save.seen.passives[id] = true;
    this.computeStats();
    return p;
  }
  hasPassive(id) { return this.passives.some((p) => p.id === id); }
  getWeapon(id) { return this.weapons.find((w) => w.id === id); }
  getPassive(id) { return this.passives.find((p) => p.id === id); }

  resize() {
    // 描画が重いときは解像度を少し下げる（resScale。frame() で自動調整）
    const dpr = Math.min(window.devicePixelRatio || 1, 2) * (this.resScale || 1);
    const W = window.innerWidth, H = window.innerHeight;
    this.dpr = dpr;
    this.W = W;
    this.H = H;
    this.stillDrawn = false;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    // みじかい辺に 440 ぐらい 見えるように
    this.zoom = Math.min(W, H) / 370;
    if (Math.max(W, H) / this.zoom > 1100) this.zoom = Math.max(W, H) / 1100;
    this.zoom *= CAM_SCALE; // カメラを引く（小さいほど広く見える）
    // 一対一（duel.js）の間は、cam（位置。無ければ自機）を中心に camK 倍まで引く。絵は zoom の細かさで描いたものを縮めて貼る
    this.viewW = W / (this.zoom * (this.camK || 1));
    this.viewH = H / (this.zoom * (this.camK || 1));
    this.viewR = Math.hypot(this.viewW, this.viewH) / 2;
  }

  // アクセサリーを 1 つ手に入れる（n 回引いて、いちばん良いもの。中身はここで決まり、リザルトまで見せない）。成績を残さないランでは何も出ない
  gainGear(n = 1) {
    if (this.free) return null;
    const G = save.gear || {}, lv = gearLevel(this.heat, this.stats.luck, G.well || 0), cap = gearCap(this.heat, !!G.six), gems = Object.keys(GEMS), it = bestGear(n, () => rollGear(gems, lv, cap));
    this.gearGot.push(it);
    return it;
  }

  // 攻撃範囲（分光プリズムの波と上限）と、上限を超えた分を足した攻撃力。computeStats の最後と、分光プリズムを持っている間は毎コマ
  // カメラを k 倍まで引く（1 で元どおり。0.5 なら 2 倍広く見える）。一対一の竜と、ウロボロスの第二形態が使う
  setCam(k) {
    this.camK = k;
    this.viewW = this.W / (this.zoom * k);
    this.viewH = this.H / (this.zoom * k);
    this.viewR = Math.hypot(this.viewW, this.viewH) / 2;
    this.fx.textK = 1 + (1 / k - 1) * 0.75;
  }
  applyArea(s) {
    let area = s.areaIn, over = s.overIn;
    if (this.artSet && this.artSet.has('prism')) area *= 1.75 + 1.25 * Math.sin((this.clock / 10) * TAU);
    if (area > AREA_CAP) { over += (area - AREA_CAP) * 0.2; area = AREA_CAP; }
    s.area = area;
    s.overMight = over;
    s.might = s.mightOut * (s.mightIn + over);
  }

  // ---------------------------------------------------------------- メインループ
  frame(realDt) {
    const t0 = performance.now();
    if (this.trainHold) {
      this.acc = 0;
    } else if (this.state === 'play' || this.state === 'dying') {
      const step = 1 / 60, dt = Math.min(realDt, 0.1);
      this.acc += dt;
      const want = Math.min(5, stepsFor(dt, this.acc));
      let n = 0;
      // 途中でレベルアップの画面が開いたり倒れたりしたら、残りの分は進めない
      while (n < want && (this.state === 'play' || this.state === 'dying')) {
        this.update(step * this.timeScale);
        this.acc -= step;
        n++;
      }
      if (n === 5) this.acc = 0;
    } else {
      this.acc = 0;
      this.fx.update(realDt * 0.3); // モーダル中も すこし キラキラ
    }
    const t1 = performance.now();
    // ポーズ・レベルアップなどの画面の間は、止まった盤面を 1 回だけ描いて使い回す
    // （上に重なる画面のぼかしを毎フレーム計算し直さずに済み、古い iPhone の負荷が下がる）
    const live = !this.trainHold && (this.state === 'play' || this.state === 'dying');
    if (!this.noRender && (live || !this.stillDrawn)) this.render();
    this.stillDrawn = !live;
    const t2 = performance.now();
    this.perfU = (this.perfU || 0) * 0.95 + (t1 - t0) * 0.05;
    this.perfR = (this.perfR || 0) * 0.95 + (t2 - t1) * 0.05;
    if (live) this.autoRes(realDt);
    this.hudT -= realDt;
    if (this.hudT <= 0) {
      this.hudT = 0.05;
      this.hooks.hud(this);
    }
  }

  // 描画の負荷に応じて画質を段階的に下げる（iPhone SE2 などで、攻撃エフェクトが画面を埋めたときに落ちるのを防ぐ）。
  // 段階 0：通常、1：解像度 0.75 倍、2：解像度 0.6 倍＋演出を軽く（fx.lite）。
  // 1 フレームの実時間の平均が 30 fps を切る状態が 2 秒続いたら 1 段下げ、50 fps を超える状態が 8 秒続いたら 1 段戻す。
  // iPhone の低電力モードなどでは、軽くても画面の更新が 1 秒 30 回に抑えられる（cap30）。重いのと取り違えて画質を下げたままにしないよう、
  // 始めの 1.5 秒がずっと 30 回か、いちばん下げても 30 回のままなら抑えられているとみなし、24 fps を切ったときだけ下げる
  autoRes(realDt) {
    if (realDt > 0.2) return; // 裏から戻った直後などは数えない
    this.frameAvg = (this.frameAvg || 1 / 60) * 0.9 + realDt * 0.1;
    if (this.liteMode) return;
    const A = this.pace || (this.pace = { n: 0, slow: 0, fast: 0, back: 0 }), q = this.quality || 0;
    // fast：30 回より速く描けたコマの割合（抑えられている端末では、ほぼ 0）
    A.fast = A.fast * 0.97 + (realDt < 0.025 ? 0.03 : 0);
    if (A.n < 45) {
      A.n++;
      if (realDt > 0.028 && realDt < 0.038) A.slow++;
      if (A.n === 45 && A.slow >= 36) this.cap30 = true;
    }
    if (this.cap30 && A.fast > 0.15) this.cap30 = false;
    A.back = Math.max(0, A.back - realDt);
    const cap = this.cap30, steady = this.frameAvg > 0.031 && this.frameAvg < 0.036 && A.fast < 0.02;
    const up = q > 0 && this.frameAvg < (cap ? 1 / 28 : 1 / 50), down = q < 2 && this.frameAvg > (cap ? 1 / 24 : 1 / 33), stuck = q === 2 && !cap && !A.no && steady;
    this.resT = up || down || stuck ? (this.resT || 0) + realDt : 0;
    if (this.resT <= (up ? 8 : 2)) return;
    this.resT = 0;
    if (stuck) {
      this.cap30 = true;
      A.back = 12;
      this.setQuality(0, 'cap30');
      return;
    }
    // 戻してすぐにまた重くなったら、抑えられているのではなく本当に重い。このランではもう試さない
    if (down && A.back > 0) { this.cap30 = false; A.no = true; }
    this.setQuality(q + (up ? -1 : 1), up ? 'up' : 'down');
  }
  // why：自動で変えたときの理由（down 重い・up 軽くなった・cap30 更新が 30 回に抑えられているだけ）。動作の記録に残す。
  // ms は 1 コマの実時間、js はそのうちゲームの計算と描画の命令にかかった時間（どちらもミリ秒。ms だけ大きければ描画の側か端末の制限）
  setQuality(q, why) {
    this.quality = q;
    this.resScale = [1, 0.75, 0.6][q];
    this.fx.lite = q >= 2;
    this.resize();
    if (!why) return;
    this.qRec = diagQuality(this.qRec, {
      t: Math.round(this.time), q, why, ms: Math.round(this.frameAvg * 1000), js: Math.round((this.perfU || 0) + (this.perfR || 0)),
      enemies: this.enemies.length, projs: this.projs.length, parts: this.fx.parts.length,
    });
  }

  update(dt) {
    // 一対一のボスが来る場面の間は、ゲームを止めて場面だけ進める
    if (this.duel && this.duel.cine && this.state === 'play') { stepScene(this, dt); return; }
    // 戦いの途中の演出（nid-scene.js）も同じ
    if (this.duel && this.duel.show && this.state === 'play') { this.duel.show.step(dt); return; }
    // 赤い竜の偽の撃破（draco-feint.js）：実時間で進める
    if (this.feint) { this.feint.step(dt / (this.slowT > 0 ? Math.max(0.05, this.timeScale) : 1)); if (this.duel.show) return; }
    // 最終ボスを倒したら画面の時計を止める（倒した時刻が生存時間になる）
    if (!this.won()) this.time += dt * (this.hurry ? 2 : 1) + this.hazards.skip(dt);
    this.clock += dt;
    const p = this.player;
    p.r = 12 * meSize(this);
    // スローモーション
    if (this.slowT > 0) {
      this.slowT -= dt / Math.max(0.05, this.timeScale);
      if (this.slowT <= 0) this.timeScale = 1;
    }
    if (this.state === 'dying') {
      this.fx.update(dt);
      return;
    }
    this.healCap = Math.max(0, this.healCap - dt * this.hitHealCap());
    updateElements(this, dt);
    // 回復量をまとめて緑の数字で表示
    this.healShowT -= dt;
    if (this.healShowT <= 0) {
      this.healShowT = 0.6;
      if (this.healShow >= 1) {
        const v = Math.floor(this.healShow);
        this.healShow -= v;
        this.fx.text(this.player.x + rand(-8, 8), this.player.y - 26, '+' + v, { size: 15, color: '#5dff9a', life: 0.7, pri: true });
        if (this.artSet.has('grail')) {
          // 回復量に応じた衝撃波
          const R = (90 + Math.min(60, v * 2)) * areaEff(this.stats.area);
          this.aoe(this.player.x, this.player.y, R, v * 60 * this.stats.might, null, { kb: 140 });
          this.fx.ring(this.player.x, this.player.y, 10, R, 0.35, '#5dff9a', 5);
        }
      }
    }

    // ---- 入力
    if (this.bot) this.botInput();
    let ix = this.input.x, iy = this.input.y;
    const il = Math.hypot(ix, iy);
    if (il > 1) { ix /= il; iy /= il; }
    p.moving = il > 0.08;
    p.slowT = Math.max(0, p.slowT - dt);
    if (p.moving) {
      const spd = 150 * this.stats.moveSpeed * this.hazards.speedMul() * (p.slowT > 0 ? p.slowMul : 1) * (this.hyper ? 1.65 : 1);
      p.x += ix * spd * dt;
      p.y += iy * spd * dt;
      this.moved += spd * dt * il;
      const n = Math.hypot(ix, iy) || 1;
      p.dirX = ix / n;
      p.dirY = iy / n;
      if (Math.abs(ix) > 0.1) p.face = ix > 0 ? 1 : -1;
    }
    p.iT = Math.max(0, p.iT - dt);
    p.reviveT = Math.max(0, (p.reviveT || 0) - dt);
    p.hurtT = Math.max(0, p.hurtT - dt);
    if (this.stats.regen > 0) this.heal(this.stats.regen * dt, true);

    // ---- グリッド
    this.grid.clear();
    for (const e of this.enemies) if (e.alive) this.grid.insert(e);

    if (this.train) this.trainDirector(dt);
    else if (this.rush) this.rushDirector(dt);
    else if (!this.won()) this.director(dt);
    this.hazards.update(dt);
    if (this.duel) {
      if (this.duel.cine) return;
      stepArena(this, dt);
    }

    // ---- ぶき
    // 秘宝「研磨ホイール」・ギミックの攻撃速度アップ（モノリスの進化など）
    const wdt = (this.artSet.has('wheel') && p.moving ? dt * 1.5 : dt) * this.hazards.fireMul();
    if (this.duel && this.duel.hush); else if (this.stone) stoneUpdate(this, this.stone, dt, wdt);
    else for (const w of this.weapons) LOGIC[w.id].update(this, w, w.s, wdt);
    this.weaponWatch(dt);
    this.cutWatch(dt);
    this.updateArtifacts(dt);

    this.updateProjs(dt);
    this.updateAreas(dt);
    this.updateEnemies(dt);
    this.updateBullets(dt);
    this.updateLasers(dt);
    if (this.whelp) stepWhelp(this, dt);
    this.updatePickups(dt);
    this.fx.update(dt);

    // ---- コンボ / フィーバー
    if (this.comboT > 0) {
      this.comboT -= dt;
      if (this.comboT <= 0) this.combo = 0;
    }
    if (this.feverT > 0) {
      this.feverT -= dt;
      if (this.feverT <= 0) {
        audio.tempoMul = 1;
        this.hooks.fever(false);
      }
    }
    this.timeStopT = Math.max(0, this.timeStopT - dt);

    // ---- きろく（テスト用）
    if (this.bot) {
      this.tlT = (this.tlT || 0) - dt;
      if (this.tlT <= 0) {
        this.tlT = 30;
        (this.timeline = this.timeline || []).push(`${Math.round(this.time)}s:Lv${this.level}/k${this.kills}/hp${Math.round(this.player.hp)}/e${this.enemies.length}/pr${this.projs.length}/pt${this.fx.parts.length}/tx${this.fx.texts.length}`);
      }
    }

    // ---- トロフィー チェック
    this.achT -= dt;
    if (this.achT <= 0) {
      this.achT = 1;
      this.hooks.checkAchievements(this.results(), true);
    }

    // 初めて出会ったものを照らして説明する（止まったら、ここで終わり）
    if (stepTips(this, dt)) return;
    if (this.modalQueue.length && this.state === 'play' && !(this.rush && this.slowT > 0)) this.openModal();
    else if (this.pendingClear && this.state === 'play') this.finishClear();
  }

  // ---------------------------------------------------------------- しゅつげん
  wave() {
    const W = (this.rushHome || this.stage).waves;
    let w = W[0];
    for (const x of W) if (this.time >= x[0]) w = x;
    return w;
  }
  // 難易度の曲線に使う経過時間（1 戦の長さを縮めたぶん速く進む。7 分で、もとの 10 分と同じ）
  progress() { return this.rush || this.train ? 0 : this.time / TIME_SCALE; }
  hpScale() {
    const pt = this.progress();
    const m = Math.min(pt, 600) / 60;
    let s = 1 + 0.35 * m + 0.06 * m * m; // もとの 10 分で 10.5 倍
    if (pt > 600) s *= 1 + (pt - 600) / 60 * 0.1; // もとの 10 分以降（虚空聖堂）
    if (this.time > this.stageTime && !this.rush) s *= 1 + (this.time - this.stageTime) / 60 * 0.15; // エンドレス
    return s * (this.run || this.rushHome || this.stage).hp * this.heatM.hp;
  }

  director(dt) {
    // 一対一の間と、呼び出した竜との戦いでは、雑魚も出来事も出さない
    if (this.duel || this.call) return;
    const t = this.time;
    // イベント
    const EV = this.stage.events;
    while (this.eventIdx < EV.length && EV[this.eventIdx].t <= t) {
      const ev = EV[this.eventIdx++];
      if (!this.bossOnly || ev.enemy === this.stage.finalBoss) this.runEvent(ev);
    }
    if (this.bossOnly) { this.crystals(dt); return; }
    // エンドレス
    if (this.endless && t > this.stageTime + 5) {
      const late = this.stage.waves[this.stage.waves.length - 2][1];
      if (t >= this.nextEndlessEvent) {
        this.nextEndlessEvent += 40;
        this.runEvent(pick([
          { type: 'swarm', enemy: pick(late), n: 80 }, { type: 'ring', enemy: pick(late), n: 50 },
          { type: 'elite', enemy: pick(late) }, { type: 'elite', enemy: 'knight' }, { type: 'ring', enemy: pick(late), n: 60 },
          { type: 'wall', enemy: this.stage.events.find((x) => x.type === 'wall').enemy }, { type: 'thief' },
        ]));
      }
      if (t >= this.nextEndlessBoss) {
        this.nextEndlessBoss += 180;
        this.runEvent({ type: 'warning' });
        // ステージ別の HP 補正（stages.js の bm。ほかのステージと共通のボス用）も、予定表のボスと同じく掛ける
        const ev = pick(this.stage.events.filter((e) => e.type === 'boss'));
        this.endlessBoss = { at: t + 8, enemy: ev.enemy, mul: (ev.mul || 1) * (1 + (t - this.stageTime) / 120) };
      }
      if (this.endlessBoss && t >= this.endlessBoss.at) {
        const b = this.endlessBoss;
        this.endlessBoss = null;
        this.runEvent({ type: 'boss', enemy: b.enemy, mul: b.mul });
      }
    }
    // ふつうの しゅつげん
    const [, types, max0, rate0] = this.wave();
    let max = max0, rate = rate0 * this.heatM.spawn;
    if (this.endless && t > this.stageTime) {
      const k = 1 + (t - this.stageTime) / 300;
      max = Math.min(300, 220 * k);
      rate = 12 * k * this.heatM.spawn;
    }
    // ボス戦の間は雑魚の同時出現数と出現ペースを絞る（ボスに集中できるように）
    if (this.boss && this.boss.alive) { const k = this.boss.type === this.stage.finalBoss ? FINAL_TRASH : BOSS_TRASH; max = Math.round(max * k); rate *= k; }
    // ギミックで雑魚が増える間（カルコサの夜など）
    const sm = this.hazards.spawnMul();
    max = Math.round(max * sm);
    rate *= sm;
    let alive = 0;
    for (const e of this.enemies) if (e.alive && !e.prop) alive++;
    this.spawnAcc += rate * dt;
    while (this.spawnAcc >= 1) {
      this.spawnAcc -= 1;
      if (alive >= max) { this.spawnAcc = 0; break; }
      const [x, y] = this.ringPos();
      this.spawnEnemy(pick(types), x, y);
      alive++;
    }
    this.crystals(dt);
  }
  // クリスタル：ときどき 1 つ出す（3 つまで）
  crystals(dt) {
    this.propT -= dt;
    if (this.propT > 0) return;
    this.propT = 14;
    if (this.enemies.filter((e) => e.alive && e.prop).length >= 3) return;
    const a = rand(TAU), d = rand(this.viewR * 0.5, this.viewR * 0.95);
    const cx = this.player.x + Math.cos(a) * d, cy = this.player.y + Math.sin(a) * d;
    if (!this.hazards.blocks(cx, cy)) this.spawnEnemy('crystal', cx, cy);
  }

  // BOSS モード：ボスがいなくなってから RUSH_GAP 秒後に、次のボスを出す
  rushDirector(dt) {
    if (this.stage.finale && !this.duel && ENEMIES[this.rushOrder[0].enemy].duel) { enterArena(this, this.rushOrder[this.rushKills % this.rushOrder.length].enemy); this.hooks.rushArt(this.rushKills); }
    // 宝箱などの画面が控えている間は、次のボスまでの時間を進めない
    if (this.modalQueue.length || this.enemies.some((e) => e.alive && e.boss)) return;
    this.rushNextT -= dt;
    // 次のボスまでの 3・2・1 を画面の中央に出す
    const cnt = Math.ceil(this.rushNextT);
    if (cnt >= 1 && cnt <= 3 && cnt !== this.rushCountN) {
      this.rushCountN = cnt;
      if (this.hooks.rushCount) this.hooks.rushCount(cnt);
    }
    if (this.rushNextT > 0) return;
    this.rushCountN = 0;
    this.rushNextT = RUSH_GAP;
    const n = this.rushOrder.length;
    const lap = Math.floor(this.rushKills / n);
    const ev = this.rushOrder[this.rushKills % n];
    // HUD の「何周目・何体目」は、いま出ているボス（次のボスが出るまでは倒したボス）を数える
    this.rushCur = this.rushKills;
    const p = this.player, a = -Math.PI / 2 + rand(-0.5, 0.5);
    // 1 周目はステージで出るときと同じ強さ（攻撃力は、そのボスが出る時刻の時間の伸びを掛ける。HP の時間の伸びはボスにはない）
    // 最終ボス連戦は、ボスごとにもとのステージの強さと曲を使う
    this.rushHome = ev.home ? STAGE_BY_ID[ev.home] : null;
    const hs = this.rushHome || this.stage;
    const duel = !!ENEMIES[ev.enemy].duel;
    const e = duel ? this.startDuel(ev.enemy, { mul: ev.mul }) : this.spawnEnemy(ev.enemy, p.x + Math.cos(a) * (this.viewR * 0.8), p.y + Math.sin(a) * (this.viewR * 0.8), { mul: ev.mul });
    e.dmg *= 1 + Math.min(ev.t / TIME_SCALE, 900) / 600;
    e.atkT = 2;
    e.atk2 = 5;
    this.boss = e;
    // 一対一のボスの初回は、来る場面（duel.js）が名前・曲・HP バーを出す
    if (duel && this.duel.cine) return;
    if (duel && this.stage.finale) this.hooks.rushArt(this.rushKills);
    this.hooks.bossBar(e);
    this.hooks.banner(ENEMIES[ev.enemy].name, 'boss', `${lap + 1} 周目${n > 1 ? ` ・ ${(this.rushKills % n) + 1} / ${n}` : ''}`);
    // keepBgm のステージ（アザトース）は、目覚めの曲のまま次の周に入らないよう、ボスが出るたびにステージの曲へ戻す
    audio.playBgm(hs.keepBgm ? hs.bgm : this.bossBgm(ev.enemy, hs));
    this.fx.shake(12);
    save.seen.enemies[ev.enemy] = true;
  }
  // BOSS モードを最高記録の続きから始める：倒した数を from にして、その数だけ BOSS TREASURE をまとめて開ける
  // （中のコインはなし）。開けた結果は、まとめの画面（rushWarp）で 1 回だけ見せる
  // ---------------------------------------------------------------- トレーニング
  trainSetup() {
    this.equip(this.train);
    this.god = true;
    this.trainReset();
  }
  // c の武器・チャームを、決めたレベル・進化・リミットブレイクで持つ（トレーニングと、INTENDED の「ボスから開始」）。
  // 武器のリミットブレイクの中身はふつうと同じ抽選。トレーニングでは、同じ設定なら毎回同じになるよう、決まった乱数で選ぶ
  equip(c) {
    // CHAOS は枠の上限なし
    const mw = c.chaos ? Infinity : MAX_WEAPONS, mp = c.chaos ? Infinity : MAX_CHARMS;
    for (const it of (c.p || []).slice(0, mp)) {
      if (!PASSIVES[it.id] || this.getPassive(it.id)) continue;
      const p = this.addPassive(it.id);
      p.level = Math.max(1, Math.min(PASSIVES[it.id].max, it.lv || 1));
      if (p.level >= PASSIVES[it.id].max && it.lb) p.lbN = Math.min(it.lb, charmLbMax(it.id));
    }
    for (const it of (c.w || []).slice(0, mw)) {
      if ((it.id === PHILOS.id) !== (this.startWeapon === PHILOS.id)) continue;
      if (!WEAPONS[it.id] || this.getWeapon(it.id)) continue;
      const w = this.addWeapon(it.id);
      w.level = Math.max(1, Math.min(WEAPON_MAX, it.lv || 1));
      if (w.level >= WEAPON_MAX && it.evo) w.evolved = true;
    }
    if (!this.weapons.length) this.addWeapon(this.startWeapon);
    this.computeStats();
    const R0 = Math.random;
    let sd = 20261011;
    if (this.train) Math.random = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    try {
      for (const it of c.w || []) {
        const w = this.getWeapon(it.id);
        for (let i = 0; w && i < (it.lb || 0); i++) {
          const ch = this.limitBreakChoice(w, true);
          if (!ch) break;
          this.applyChoice(ch);
        }
      }
    } finally {
      Math.random = R0;
    }
    this.computeStats();
    this.player.hp = this.stats.maxHp;
  }
  // 数値をリセットし、的も最初から（木人は HP 満タン・ブレイクも最初から）
  trainReset() {
    this.trainHold = false;
    this.totalDmg = 0;
    for (const k in this.dmgBy) this.dmgBy[k] = 0;
    this.trainStat = { t0: this.time, hits: 0, crits: 0, heal: 0, coins: 0, items: 0, kills: 0, lastKill: null, lastBreak: null, hist: [], histT: 0 };
    for (const e of this.enemies) if (e.trainDummy) e.alive = false;
    if (this.boss) { this.boss = null; this.hooks.bossBar(null); }
    this.trainNextT = 0;
  }
  // CHAOS は的の HP も CHAOS 倍（CHAOS のランの敵と同じ）
  get trainHpMul() { return this.train && this.train.chaos ? CHAOS : 1; }
  trainDummyHp() { return trainDummyHp(this.train.stage || 1) * this.trainHpMul; }
  trainSpawn(type, x, y, hp) {
    const e = this.spawnEnemy(type, x, y);
    e.hp = e.maxHp = hp;
    e.dmg = 0;
    e.speed = 0;
    e.trainDummy = true;
    e.px = x;
    e.py = y;
    e.trainT0 = this.time;
    return e;
  }
  trainDirector(dt) {
    const p = this.player, st = this.trainStat;
    if (this.train.target === 'crowd') {
      // 群れ：動かない雑魚 40 体。倒すと自機のまわりに湧き直す
      let n = 0;
      for (const e of this.enemies) if (e.alive && e.trainDummy) n++;
      for (; n < 40; n++) {
        const a = rand(TAU), d = rand(60, 260);
        const e = this.trainSpawn('dummy_s', p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, (this.train.crowdHp || 1500) * this.trainHpMul);
        // 群れの HP 無限：倒れず、与えたダメージは全部数える
        if (e) e.infHp = !!this.train.crowdInf;
      }
    } else if (!this.enemies.some((e) => e.alive && e.trainDummy)) {
      // 木人：倒すと少しおいて同じ場所に立ち直る
      this.trainNextT -= dt;
      if (this.trainNextT <= 0) {
        const e = this.trainSpawn('dummy', 0, -150, this.trainDummyHp());
        e.infHp = !!this.train.inf;
        e.noBreak = !!this.train.noBreak;
        this.boss = e;
        this.hooks.bossBar(e);
      }
    }
    // HP を 25% に固定（アンジェライトのピンチなどを試す用）
    if (this.train.low) p.hp = Math.min(p.hp, p.maxHp * 0.25);
    // 直近 TRAIN_WIN 秒の DPS 用に、0.25 秒ごとに累計を記録
    st.histT -= dt;
    if (st.histT <= 0) {
      st.histT = 0.25;
      st.hist.push({ t: this.time, total: this.totalDmg, by: { ...this.dmgBy } });
      while (st.hist.length > 2 && this.time - st.hist[1].t >= TRAIN_WIN) st.hist.shift();
    }
  }
  trainKill(e, wid) {
    e.alive = false;
    this.kills++;
    this.fx.purify(e.x, e.y, '#fff3b0', e.boss);
    audio.kill();
    this.trainStat.kills++;
    this.dropKillCoin(e, wid);
    if (e.boss) {
      this.trainStat.lastKill = this.time - e.trainT0;
      this.trainNextT = 1;
      this.boss = null;
      this.hooks.bossBar(null);
      this.fx.shake(10);
      this.fx.burst(e.x, e.y, 'rainbow', 40, 400, 1, 16);
      this.hooks.banner('DOWN', 'victory', `${this.trainStat.lastKill.toFixed(1)} 秒`);
    }
  }
  // 数値パネルに出す値
  trainNumbers() {
    const st = this.trainStat;
    const el = Math.max(0.001, this.time - st.t0);
    const h0 = st.hist[0];
    const win = h0 ? Math.max(0.001, this.time - h0.t) : el;
    const by = this.weapons.map((w) => ({
      id: w.id, evolved: w.evolved, level: w.level, lbN: w.lbN || 0,
      dps: ((this.dmgBy[w.id] || 0) - (h0 ? h0.by[w.id] || 0 : 0)) / win,
      total: this.dmgBy[w.id] || 0,
    }));
    return {
      elapsed: el, win: TRAIN_WIN, dpsNow: (this.totalDmg - (h0 ? h0.total : 0)) / win, dps: this.totalDmg / el, by, total: this.totalDmg,
      crit: st.hits ? st.crits / st.hits : 0, heal: st.heal / el, coins: st.coins / (el / 60), items: st.items / (el / 60),
      kills: st.kills, lastKill: st.lastKill, lastBreak: st.lastBreak,
    };
  }

  // BOSS モードの開始：最初のボスの前に BOSS TREASURE を 1 つ（CHECKPOINT ならまとめて開ける）
  rushBegin(from) {
    if (!this.rush) return;
    if (from > 0) this.rushWarp(from);
    else this.modalQueue.push({ type: 'chest', big: true, plus: 0 });
  }
  rushWarp(from) {
    if (!this.rush || !(from > 0)) return;
    // 開始時の 1 つと、倒した from 体ぶん（k 体目は +k-1）
    const got = this.rushTreasure(0, from);
    this.rushKills = this.rushFrom = this.rushDone = from;
    this.player.hp = this.stats.maxHp;
    this.modalQueue.push({ type: 'rushWarp', n: from + 1, from, ...got });
  }
  // 飛び級：楽に倒せたら、その場で何周か飛ばして、続きのボスから戦う。飛ばしたボスの BOSS TREASURE はまとめて開ける（コインと原石はなし）。
  // 周の途中では、いま倒したボスから、その周でいちばん重いボスの秒数を、HP の比で見積もる。周の終わりでは、その周でいちばんかかったボスで決める。
  // 飛ばした分の宝箱でも育つので、開けたあとの火力（est）で見積もり直して、まだ楽なら続けて飛ぶ（1 回の画面にまとめる）
  rushLeap(e) {
    const O = this.rushOrder, k = this.rushKills - 1, hp = (o) => (STAGE_BY_ID[o.home] || this.stage).run.rush[o.enemy] * o.mul, t1 = paceOf(e) / (RUSH_WARM[k * this.rushUnit] || 1);
    this.rushSlow = Math.max(this.rushSlow, t1);
    // on：次のボスは、もう次の周
    let on = this.rushKills % O.length ? 0 : 1, t = on ? this.rushSlow : Math.max(this.rushSlow, t1 * Math.max(...O.map(hp)) / hp(O[k % O.length])) * RUSH_SURE, lap = 0;
    const got = { evo: 0, up: 0, lb: 0 };
    if (on) this.rushSlow = 0;
    for (let i = 0; i < 20; i++) {
      const m = rushJump(t, this.stage) - on, est = this.est;
      if (m <= 0) break;
      const c = this.rushTreasure(this.rushKills + 1, this.rushKills + m * O.length);
      for (const q in got) got[q] += c[q];
      this.rushKills += m * O.length;
      lap += m;
      t *= rushStep(this.stage) ** (m + on) * (est / this.est) ** RUSH_GROW * (on ? RUSH_SURE : 1);
      on = 0;
    }
    if (!lap) return;
    this.rushSlow = 0;
    this.rushSkip += lap;
    this.modalQueue.push({ type: 'rushWarp', n: lap * O.length, from: this.rushKills, lap, ...got });
  }
  // a〜b 体目の BOSS TREASURE をまとめて開けて、中身の数を返す（0 は開始時の 1 つ。中のコインはなし）
  rushTreasure(a, b) {
    const coins = this.coins;
    const got = { evo: 0, up: 0, lb: 0 };
    for (let i = a; i <= b; i++) {
      for (const c of this.rollChest(true, i ? this.rushChestPlus(i) : 0).items) {
        if (c.type === 'evo') got.evo++;
        else if (c.type === 'lb' || c.type === 'plb') got.lb++;
        else if (c.type === 'wup' || c.type === 'pup') got.up++;
      }
    }
    this.coins = coins;
    return got;
  }
  // 1 体が何体ぶんか：1 体で 1 周の章（第5章〜）も、ほかのステージの 1 周（3 体）と同じだけ宝箱で育ち、始めの割引（RUSH_WARM）も同じ周で終わるように
  get rushUnit() { return this.rushOrder.length > 1 ? 1 : 3; }
  // BOSS モードの k 体目の宝箱の追加の枠（2 倍の周では k-1）。1 周の強化が 2 倍より大きい最終ボス連戦は、
  // 強さの伸びに合わせて「2 倍の周なら何体目ぶんか」（r = log2(倍率) 倍）の宝箱をまとめて 1 つにする
  rushChestPlus(k) {
    const r = Math.log2(rushStep(this.stage)) * this.rushUnit;
    const a = Math.floor(r * (k - 1) + 1e-9) + 1, b = Math.max(a, Math.floor(r * k + 1e-9));
    let plus = 0;
    for (let j = a; j <= b; j++) plus += j - 1;
    return plus + (b - a) * this.chestCount(true);
  }
  // BOSS モードの原石：盤面には落とさず、リザルトでまとめて渡す（roughGot に足す）。
  // 1 体ごとにステージと同じ抽選、1 周するたびにおまけで大原石か秘石。周が進むほど上の段階になりやすい
  rushRough(e, lapBonus) {
    const lap = Math.floor((this.rushKills - 1) / this.rushOrder.length);
    const h = Math.min(10, lap * 3);
    // 最終ボス連戦は、倒したボスのもとのステージの最終ボスかで決める（次のボスが出るまで rushHome は倒したボスのまま）
    const t = lapBonus ? bossDrop(true, h) : bossDrop(e.type === (this.rushHome || this.stage).finalBoss, h);
    this.roughGot[upgradeTier(t, this.stage.no, h, this.stats.roughUp)]++;
  }
  // BOSS モードの強さの倍率（1 周するたびに 2 倍。HP に掛ける。攻撃力は RUSH_DMG 乗）
  rushMul() {
    return this.rush ? rushStep(this.stage) ** Math.floor(this.rushKills / this.rushOrder.length) : 1;
  }

  ringPos(extra = 40) {
    const p = this.player;
    // うごいている ほうこうに すこし よせる
    let a = rand(TAU);
    if (p.moving && chance(0.4)) a = Math.atan2(p.dirY, p.dirX) + rand(-0.9, 0.9);
    const d = this.viewR + extra + rand(0, 40);
    return [p.x + Math.cos(a) * d, p.y + Math.sin(a) * d];
  }

  runEvent(ev) {
    const p = this.player;
    if (ev.type === 'elite') {
      const [x, y] = this.ringPos();
      this.spawnEnemy(ev.enemy, x, y, { elite: true });
    } else if (ev.type === 'swarm') {
      const a = rand(TAU);
      const cx = p.x + Math.cos(a) * (this.viewR + 60), cy = p.y + Math.sin(a) * (this.viewR + 60);
      for (let i = 0; i < ev.n; i++) {
        const e = this.spawnEnemy(ev.enemy, cx + rand(-80, 80), cy + rand(-80, 80), { soft: true });
        e.swarm = { vx: -Math.cos(a), vy: -Math.sin(a), t: 7 };
      }
      this.sideBanner('SWARM', 'swarm', '大群接近');
      audio.whoosh();
    } else if (ev.type === 'ring') {
      const R = this.viewR * 0.95;
      for (let i = 0; i < ev.n; i++) {
        const a = (i / ev.n) * TAU;
        this.spawnEnemy(ev.enemy, p.x + Math.cos(a) * R, p.y + Math.sin(a) * R);
      }
      this.sideBanner('SURROUNDED', 'swarm', '包囲された');
    } else if (ev.type === 'wall') {
      spawnWall(this, ev.enemy);
      this.sideBanner('WALL', 'swarm', '敵の壁が迫る');
      audio.whoosh();
    } else if (ev.type === 'thief') {
      const a = rand(TAU), d = this.viewR * 0.55;
      const e = this.spawnEnemy('thief', p.x + Math.cos(a) * d, p.y + Math.sin(a) * d);
      e.life = THIEF_LIFE;
      e.restT = -1;
      audio.thief();
    } else if (ev.type === 'warning') {
      this.hooks.banner('WARNING', 'warning', '強大な反応が接近中');
      audio.warning();
      this.fx.shake(6);
    } else if (ev.type === 'timeup') this.hazards.gm.arrive(this.hazards);
    else if (ev.type === 'boss' && ENEMIES[ev.enemy].duel) {
      // 一対一のボス：ギミックが待つものを待ってから来る（hazards5.js の arrive）
      const gm = this.hazards.gm;
      if (gm && gm.arrive) gm.arrive(this.hazards);
      else this.startDuel(ev.enemy);
    } else if (ev.type === 'boss') {
      const a = -Math.PI / 2 + rand(-0.5, 0.5);
      const e = this.spawnEnemy(ev.enemy, p.x + Math.cos(a) * (this.viewR * 0.8), p.y + Math.sin(a) * (this.viewR * 0.8), { mul: ev.mul || 1 });
      // 2 体目以降の中ボス（4:00 以降。予定表の 5:00 を TIME_SCALE で縮めた時刻より後）は秘宝の宝箱を落とす
      e.artChest = ev.t !== undefined && ev.t >= 300 * TIME_SCALE && ev.enemy !== this.stage.finalBoss;
      this.boss = e;
      e.atkT = 2;
      e.atk2 = 5;
      this.hooks.bossBar(e);
      this.hooks.banner(ENEMIES[ev.enemy].name, 'boss', ev.enemy === this.stage.finalBoss ? 'FINAL BOSS' : 'BOSS');
      if (!this.stage.keepBgm) audio.playBgm(this.bossBgm(ev.enemy)); // keepBgm：ボス戦でも曲を変えない（第2章の最後のステージ）
      this.fx.shake(12);
      save.seen.enemies[ev.enemy] = true;
    }
  }

  // 成績を残さないラン（トレーニングと、第5章のチュートリアル）：実績・コイン・途中保存・リザルトなし
  get free() { return !!this.train || !!this.stage.tut; }
  // 残り時間が 0 になって終わる（第5章のチュートリアル）
  timeUp() {
    this.hooks.banner('TIME UP', 'victory');
    audio.bigWin();
    this.player.iT = 9;
    setTimeout(() => { if (this.state !== 'over') { this.state = 'over'; this.hooks.freeEnd(); } }, 1700);
  }
  // 一対一のボスを出す（duel.js）。はじめの場面の間はゲームが止まる
  startDuel(type = this.stage.finalBoss, o = {}) {
    return (this.boss = beginDuel(this, (x, y) => this.spawnEnemy(type, x, y, o)));
  }

  // ボス戦の曲（ステージの bossBgm・finalBgm。第1章は boss・final）
  bossBgm(type, st = this.stage) {
    return type === st.finalBoss ? st.finalBgm || 'final' : st.bossBgm || 'boss';
  }

  spawnEnemy(type, x, y, o = {}) {
    const d = ENEMIES[type];
    const elite = !!o.elite;
    // ボスの HP は bossHp × ヒート。
    // 雑魚は時間の伸び（hpScale）× 自機の育ち（trashPower。大群イベント・シーフは連動させない）。エリートは雑魚より硬い
    // 最終ボス連戦では、いま戦っているボスのもとのステージの倍率を使う（ボスが呼ぶ雑魚も同じ）
    const st = this.rushHome || this.stage;
    // CHAOS は HP と攻撃力を CHAOS 倍（地形の小物は除く）
    const cm = this.chaos && !d.prop ? CHAOS : 1;
    const hp = cm * (d.boss ? this.bossHp(type, st, o.mul || 1) * this.heatM.hp
      : d.hp * (d.prop ? 1 : this.hpScale() * (elite ? ELITE_HP * this.trashPower() : o.soft || d.ai === 'thief' ? 1 : this.trashPower())));
    // 敵の攻撃力（dmg）：雑魚・エリート 2 倍、ボス BOSS_DMG 倍（弾・レーザーもこれをもとにする）
    const e = {
      id: ++this.eid, type, x, y, r: d.r * (elite ? 1.5 : 1) * bossSize(this.stage, d), hp, maxHp: hp,
      speed: d.speed * rand(0.9, 1.1) * (elite ? 0.9 : 1) * this.heatM.speed * (this.hyper ? 1.65 : 1), dmg: d.dmg * (1 + Math.min(this.progress(), 900) / 600) * (this.rushHome ? this.rushHome.dmg * this.heatM.dmg : this.stageDmg) * (d.boss ? BOSS_DMG[st.chapter] || 1.5 : 2) * cm, xp: d.xp,
      vx: 0, vy: 0, flash: 0, flashAt: -1, hitT: {}, alive: true, elite, boss: !!d.boss, prop: !!d.prop, segment: !!d.segment,
      frozenT: 0, slowT: 0, slowMul: 1, anim: rand(10), phase: rand(TAU),
      ai: d.ai || type, spr: d.sprite || type, weave: d.weave, kbk: kbWeight(d, elite),
      noBreak: this.intended,
      tint: d.tint || (st.tint && !d.boss && !d.prop && !d.segment && !d.ai ? TINT(type, st.tint) : null),
    };
    if (this.rush) {
      const k = this.rushMul();
      e.hp *= k;
      e.maxHp *= k;
      e.dmg *= k ** RUSH_DMG;
    }
    this.enemies.push(e);
    // veil：別の姿で現れるボス（赤い竜）は、正体を見せたときに印を付ける（draco-scene.js の rise）
    if (!d.prop && !d.dummy && !d.veil) save.seen.enemies[type] = true;
    return e;
  }

  // ---------------------------------------------------------------- てき
  updateEnemies(dt) {
    const p = this.player;
    const halt = this.timeStopT > 0;
    const Q = this._q || (this._q = []);
    const farR = this.viewR + 220;
    const mv = this._mv || (this._mv = { mx: 0, my: 0, spd: 0 });
    let removed = 0;
    tickWalls(this, dt);
    for (const e of this.enemies) {
      if (!e.alive) { removed++; continue; }
      // 時間停止はボス（胴体も）には効かない
      const stop = halt && !e.boss && !e.segment;
      e.flash -= dt;
      // ボスを倒すまでの秒数：最初に当たってから、攻撃が通る間だけ数える（段の区切りで体力が止まっている間と、勝負がついたあとの仕掛け decided の間は数えない）
      if (e.hitOn && !(e.invulnT > 0) && !(e.floor > 0 && e.hp <= e.floor) && !e.decided) e.openT += dt;
      if (e.breakLock > 0 && !stop && !(e.breakT > 0)) e.breakLock -= dt;
      if (stop && e.invulnT > 0) e.invulnT -= dt; // 時間停止中も無敵時間は進める
      if (e.prop) {
        if (Math.hypot(e.x - p.x, e.y - p.y) > this.viewR * 2.5) { e.alive = false; }
        continue;
      }
      // ワームの胴体は頭の通った道をなぞる（ウロボロスの胴体の位置は ouroboros.js が決める）
      if (e.segment) {
        const h = e.parent;
        if (!h || !h.alive) { e.alive = false; continue; }
        if (h.ob) {
          if (!stop && !(h.breakT > 0) && !harmless(h) && Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r - 2) this.hurtPlayer(e.dmg * touchMul(this, h), { src: 'touch:ouroboros' });
          continue;
        }
        const tr = h.trail;
        const want = (e.idx + 1) * 24 * bossSize(this.stage, ENEMIES[e.type]);
        let acc = 0, px = h.x, py = h.y;
        for (let i = tr.length - 1; i >= 0; i--) {
          const q = tr[i];
          const d = Math.hypot(q.x - px, q.y - py);
          if (acc + d >= want) {
            const k = (want - acc) / (d || 1);
            e.x = px + (q.x - px) * k;
            e.y = py + (q.y - py) * k;
            break;
          }
          acc += d; px = q.x; py = q.y;
          e.x = px; e.y = py;
        }
        if (!stop && !(h.breakT > 0) && Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r - 2) this.hurtPlayer(e.dmg * touchMul(this, h), { src: 'touch:worm' });
        continue;
      }
      // ノックバック（トレーニングの的は押されない。魅了の間に画面の外まで押し出され、倒れたように見えないように）
      if (e.trainDummy) e.vx = e.vy = 0;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      const damp = Math.pow(0.82, dt * 60);
      e.vx *= damp;
      e.vy *= damp;
      if (e.frozenT > 0) e.frozenT -= dt;
      if (e.slowT > 0) e.slowT -= dt;
      if (!stop) {
        tickElements(this, e, dt);
        if (!e.alive) continue;
        if (e.ai === 'thief' && thiefTick(this, e, dt)) continue; // 逃走までの時間（目くらましなどの影響を受けない）
      }
      const dx = p.x - e.x, dy = p.y - e.y;
      const dist = Math.hypot(dx, dy) || 1;
      // 魅了：ほかの敵を襲う
      if (e.charmT > 0) {
        if (!stop) e.charmT -= dt; // 時間停止中は魅了の残り時間も止める
        if (e.charmT <= 0) {
          e.charmT = 0;
          if (e.charmBoom) {
            this.aoe(e.x, e.y, 55, this.charmDmg() * 1.0, 'moonstone', { kb: 120, exclude: e });
            this.fx.ring(e.x, e.y, 8, 55, 0.3, '#ffb3e6', 5);
          }
        } else {
          const tgt = e.charmTgt && e.charmTgt.alive && !e.charmTgt.charmT ? e.charmTgt : (e.charmTgt = this.nearestEnemies(e.x, e.y, 2, 260).find((o) => o !== e && !o.charmT));
          if (tgt && !stop) {
            const tx = tgt.x - e.x, ty = tgt.y - e.y, td = Math.hypot(tx, ty) || 1, sp = e.trainDummy ? TRAIN_WALK : e.speed;
            e.x += (tx / td) * sp * 1.3 * dt;
            e.y += (ty / td) * sp * 1.3 * dt;
            if (td < e.r + tgt.r && (e.hitT.charm || 0) < this.clock) {
              e.hitT.charm = this.clock + 0.4;
              this.damage(tgt, this.charmDmg(), { wid: 'moonstone', kb: 80, kx: tx / td, ky: ty / td });
            }
          }
          continue;
        }
      }
      // トレーニングの的は動かず、攻撃もしない（魅了されたときだけ雑魚と同じ速さで近くの的へ歩き、解けると元の場所へ歩いて戻る）。
      // ブレイクの時間だけはここで進める（HP 無限の木人は倒れないので、進めないとダウンしたままになる）
      if (e.trainDummy) {
        const hx = e.px - e.x, hy = e.py - e.y, hd = Math.hypot(hx, hy), k = hd > TRAIN_BACK * dt ? (TRAIN_BACK * dt) / hd : 1;
        e.x += hx * k; e.y += hy * k;
        if (e.breakT > 0 && !stop) e.breakT -= dt;
        continue;
      }
      if (e.wall) {
        if (!stop && e.frozenT <= 0) moveInWall(this, e, dt);
      } else if (!stop && e.frozenT <= 0) {
        mv.spd = e.speed * (e.slowT > 0 ? e.slowMul : 1);
        mv.mx = dx / dist; mv.my = dy / dist;
        if (e.swarm && e.swarm.t > 0) {
          e.swarm.t -= dt;
          mv.mx = e.swarm.vx; mv.my = e.swarm.vy;
          mv.spd *= 1.6;
        } else if (e.type === 'bat') {
          const w = Math.sin(this.clock * 5 + e.phase) * 0.6;
          const mx = mv.mx; mv.mx += -mv.my * w; mv.my += mx * w;
        } else if (e.type === 'ghost') {
          const w = Math.sin(this.clock * 2.5 + e.phase) * 0.9;
          const mx = mv.mx; mv.mx += -mv.my * w; mv.my += mx * w;
        } else if (e.weave) {
          // ふらつきながら寄ってくる（data.js の weave：[速さ, 振れ幅]）
          const w = Math.sin(this.clock * e.weave[0] + e.phase) * e.weave[1];
          const mx = mv.mx; mv.mx += -mv.my * w; mv.my += mx * w;
        }
        if (e.boss && e.breakT > 0) { e.breakT -= dt; mv.spd = 0; } // ブレイク中は動かず攻撃もしない
        else if (e.boss) this.bossAI(e, blindDt(e, dt), dist, mv);
        else if (AI[e.ai]) AI[e.ai](this, e, blindDt(e, dt), dist, mv);
        if (!e.alive) continue;
        elementMove(e, mv, dx, dy);
        if (e.dash > 0) { mv.spd = e.speed * 4.5; mv.mx = e.dvx; mv.my = e.dvy; e.dash -= dt; }
        if (e.windup > 0) { mv.spd = 0; e.windup -= dt; if (e.windup <= 0) { e.dash = 0.55; } }
        const ml = Math.hypot(mv.mx, mv.my) || 1;
        e.x += (mv.mx / ml) * mv.spd * dt;
        e.y += (mv.my / ml) * mv.spd * dt;
      }
      if (e.ai === 'worm') {
        const tr = e.trail || (e.trail = []);
        const last = tr[tr.length - 1];
        if (!last || Math.hypot(last.x - e.x, last.y - e.y) > 6) tr.push({ x: e.x, y: e.y });
        if (tr.length > 120) tr.shift();
      }
      // おしあい（かるく）
      if (((e.id + this.eid) % 2 === 0 || e.boss) && e.ai !== 'worm' && !e.wall) {
        this.grid.query(e.x, e.y, e.r * 2, Q);
        for (const o of Q) {
          if (o === e || !o.alive || o.prop || o.segment) continue;
          const ox = e.x - o.x, oy = e.y - o.y;
          const rr = (e.r + o.r) * 0.85;
          const d2 = ox * ox + oy * oy;
          if (d2 < rr * rr && d2 > 0.01) {
            const d = Math.sqrt(d2);
            const push = ((rr - d) / d) * (e.boss ? 0.05 : 0.35);
            e.x += ox * push;
            e.y += oy * push;
          }
        }
      }
      // プレイヤーに あたる
      if (!stop && dist < e.r + p.r - 2 && !(e.fade > 0) && e.dmg > 0 && !(e.breakT > 0) && !e.asleep && !harmless(e)) {
        this.hurtPlayer(e.dmg * touchMul(this, e) * (e.boss && !e.nd ? BOSS_TOUCH : 1), { src: 'touch:' + e.type });
        if (e.ai === 'wisp') { p.slowT = 1.6; p.slowMul = 0.6; }
      }
      // とおすぎたら まえに もってくる
      if (dist > farR && !e.boss && e.ai !== 'thief' && !e.wall) {
        const a = p.moving ? Math.atan2(p.dirY, p.dirX) + rand(-1, 1) : rand(TAU);
        const d = this.viewR + 30;
        e.x = p.x + Math.cos(a) * d;
        e.y = p.y + Math.sin(a) * d;
        e.swarm = null;
      }
    }
    if (removed > 60) this.enemies = this.enemies.filter((e) => e.alive);
  }

  charmDmg() {
    const w = this.formOf('moonstone');
    return w ? w.s.dmg * 0.6 : 50;
  }

  bossAI(e, dt, dist, mv) {
    const p = this.player;
    // 奏者はアザトースの周りを回るだけ、竜の頭（的）は本体が置く。一対一の竜は囲いの中で決まった動きをするので、追いかけてのワープはしない（囲いの奥に構える竜は、離れているのがふつう）
    if (e.ai === 'piper' || e.ai === 'ladonhead' || e.ai === 'orochihead' || e.ai === 'nidpart' || e.ai === 'dracopart' || e.nd) { AI[e.ai](this, e, dt, dist, mv); return; }
    // にげても ワープで おいかけてくる
    if (dist > this.viewR * 0.95 && !(e.dash > 0)) {
      e.warpT = (e.warpT || 0) + dt;
      if (e.warpT > 1.5) {
        e.warpT = 0;
        if (e.trail) e.trail.length = 0;
        this.fx.burst(e.x, e.y, '#c43dff', 20, 200, 0.6, 14);
        const a = rand(TAU);
        e.x = p.x + Math.cos(a) * this.viewR * 0.55;
        e.y = p.y + Math.sin(a) * this.viewR * 0.55;
        this.fx.ring(e.x, e.y, 10, e.r * 2.5, 0.5, '#ff3ddc', 8);
        this.fx.text(e.x, e.y - e.r - 10, 'WARP', { size: 16, color: '#ffb3f0', stroke: 'rgba(40,0,40,0.8)', life: 0.8 });
        audio.whoosh();
      }
    } else e.warpT = 0;
    if (AI[e.ai]) AI[e.ai](this, e, dt, dist, mv);
    else this.bossAttack(e, dt, dist, mv);
    if (e.ai !== 'worm') this.bossMove(e, dt, dist, mv);
  }

  // ボスは常に追ってこない。一定距離を保って周回し、離れすぎたときだけ急いで寄ってくる
  bossMove(e, dt, dist, mv) {
    const k = mv.spd; // AI 側の減速（停止・鈍足）を尊重する
    if (k <= 0) return;
    const far = 170 + e.r, near = 60 + e.r, mid = (far + near) / 2;
    if (dist > far) {
      e.rushing = true;
    } else if (dist < mid) e.rushing = false;
    if (e.rushing) { mv.spd = k * 1.9; return; }
    if (!e.orbDir) e.orbDir = chance(0.5) ? 1 : -1;
    e.orbFlipT = (e.orbFlipT || rand(4, 8)) - dt;
    if (e.orbFlipT <= 0) { e.orbDir *= -1; e.orbFlipT = rand(4, 8); }
    // 接線方向＋半径方向の補正
    const rad = Math.max(-1, Math.min(1, (dist - mid) / (far - mid)));
    const tx = -mv.my * e.orbDir, ty = mv.mx * e.orbDir;
    mv.mx = tx + mv.mx * rad * 1.2;
    mv.my = ty + mv.my * rad * 1.2;
    mv.spd = k * 0.6;
  }

  bossAttack(e, dt, dist, mv) {
    const p = this.player;
    const enraged = e.hp < e.maxHp * 0.5;
    e.atkT -= dt * (enraged ? 1.4 : 1);
    e.atk2 -= dt;
    const shoot = (a, spd = 150, r = 8) => this.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r, dmg: e.dmg * 0.7, life: 6 });
    const kind = e.ai;
    // 呼ぶ雑魚はボスのもとのステージの序盤の敵（最終ボス連戦のステージには雑魚の予定表がない）
    const hs = this.rushHome || this.stage;
    const minion = hs.id === 'wastes' ? 'slime' : hs.waves[1][1][0];
    if (kind === 'boss1') {
      if (e.atkT <= 0) {
        e.atkT = 2.8;
        const n = 14, off = rand(TAU);
        for (let i = 0; i < n; i++) shoot(off + (i / n) * TAU, 140);
        this.fx.ring(e.x, e.y, e.r, e.r * 2, 0.3, '#b48cff', 5);
      }
      if (e.atk2 <= 0) {
        e.atk2 = 7;
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU;
          this.spawnEnemy(minion, e.x + Math.cos(a) * 70, e.y + Math.sin(a) * 70);
        }
      }
    } else if (kind === 'boss2') {
      if (e.atkT <= 0) {
        e.atkT = 2.2;
        e.spiral = (e.spiral || 0) + 0.4;
        for (let w = 0; w < 3; w++) {
          for (let i = 0; i < 8; i++) {
            const a = e.spiral + (i / 8) * TAU + w * 0.2;
            this.ebullets.push({ x: e.x, y: e.y, vx: Math.cos(a) * (120 + w * 30), vy: Math.sin(a) * (120 + w * 30), r: 8, dmg: e.dmg * 0.6, life: 6 });
          }
        }
      }
      if (e.atk2 <= 0 && !(e.dash > 0) && !(e.windup > 0)) {
        e.atk2 = 5;
        e.windup = 0.7;
        const d = Math.hypot(p.x - e.x, p.y - e.y) || 1;
        e.dvx = (p.x - e.x) / d;
        e.dvy = (p.y - e.y) / d;
      }
    } else if (kind === 'boss3') {
      if (e.atkT <= 0) {
        e.atkT = 1.9;
        const a0 = Math.atan2(p.y - e.y, p.x - e.x);
        const n = enraged ? 7 : 5;
        for (let i = 0; i < n; i++) shoot(a0 + (i - (n - 1) / 2) * 0.22, 190, 9);
      }
      if (e.atk2 <= 0) {
        e.atk2 = enraged ? 4 : 5.5;
        e.pat = ((e.pat || 0) + 1) % 3;
        if (e.pat === 0) {
          const n = 28, off = rand(TAU);
          for (let i = 0; i < n; i++) shoot(off + (i / n) * TAU, 120, 9);
        } else if (e.pat === 1) {
          const R = this.viewR * 0.9;
          for (let i = 0; i < 20; i++) {
            const a = (i / 20) * TAU;
            this.spawnEnemy('bat', p.x + Math.cos(a) * R, p.y + Math.sin(a) * R);
          }
        } else {
          e.windup = 0.8;
          const d = Math.hypot(p.x - e.x, p.y - e.y) || 1;
          e.dvx = (p.x - e.x) / d;
          e.dvy = (p.y - e.y) / d;
        }
        this.fx.ring(e.x, e.y, e.r, e.r * 2.5, 0.4, '#ff3ddc', 6);
      }
    }
  }

  updateBullets(dt) {
    const p = this.player;
    for (const b of this.ebullets) {
      if (b.mob && this.timeStopT > 0) continue;
      // その場で待ってから、自機へ飛ぶ弾（wait：待つ秒数、go：飛ぶ速さ）
      // 置く弾（stop：置くまでの秒数）：置く所へ飛んで止まる。飛んでいる間は当たらない（描くときも、薄い粒と置く所の印だけ）
      if (b.stop > 0 && (b.stop -= dt) <= 0) { b.vx = b.vy = 0; this.fx.ring(b.x, b.y, b.r * 0.6, b.r * 2.4, 0.22, b.color, 3); }
      if (b.wait > 0 && (b.wait -= dt) <= 0) { const a = Math.atan2(p.y - b.y, p.x - b.x); b.vx = Math.cos(a) * b.go; b.vy = Math.sin(a) * b.go; }
      const bm = this.hyper ? 1.2 : 1;
      b.x += b.vx * dt * bm;
      b.y += b.vy * dt * bm;
      b.life -= dt;
      if (b.stop > 0) continue;
      const rr = b.r + p.r - 3;
      if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 < rr * rr) {
        this.hurtPlayer(b.dmg, { src: 'bullet' });
        if (b.freeze) { p.slowT = 1.8; p.slowMul = 0.55; }
        b.life = 0;
      }
    }
    this.ebullets = this.ebullets.filter((b) => b.life > 0);
  }

  // ボスのレーザーと 予告円
  updateLasers(dt) {
    const p = this.player;
    // 時間停止中は、ボス以外の予告攻撃（溶岩の噴火など）を止める
    const halt = this.timeStopT > 0;
    for (const L of this.lasers) {
      const o = L.owner;
      if (!o || !o.alive) { L.dur = 0; L.tele = 0; continue; }
      // 水晶柱はレーザーも遮る（予告の線も柱で止める）
      if (L.tele > 0) { L.tele -= dt; L.cut = this.hazards.rayCut(o.x, o.y, L.a, L.len); continue; }
      L.dur -= dt;
      L.a += L.va * dt;
      L.cut = this.hazards.rayCut(o.x, o.y, L.a, L.len);
      const bx = o.x + Math.cos(L.a) * L.cut, by = o.y + Math.sin(L.a) * L.cut;
      if (L.cut < L.len && Math.random() < 0.35) this.fx.add(bx, by, rand(-80, 80), rand(-80, 80), 0.3, 7, L.color, 'star');
      const dx = bx - o.x, dy = by - o.y;
      let t = ((p.x - o.x) * dx + (p.y - o.y) * dy) / (dx * dx + dy * dy);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = o.x + dx * t - p.x, cy = o.y + dy * t - p.y;
      if (cx * cx + cy * cy < (L.w / 2 + p.r - 3) ** 2) this.hurtPlayer(L.dmg, { src: 'laser' });
    }
    this.lasers = this.lasers.filter((L) => L.tele > 0 || L.dur > 0);
    for (const w of this.warns) {
      if (w.owner && !w.owner.alive) { w.done = true; continue; } // 撃破したボスの予告攻撃は消す
      if (halt && !w.owner) continue;
      w.t += dt;
      if (w.t >= w.T && !w.done) { w.done = true; w.fn(this); }
    }
    this.warns = this.warns.filter((w) => !w.done);
  }

  // ---------------------------------------------------------------- たま
  addProj(pr) {
    if (pr.wid) this.projAt[pr.wid] = this.clock;
    pr.hit = pr.hit || new Set();
    const v = Math.hypot(pr.vx || 0, pr.vy || 0);
    if (v > SHOT_VMAX) {
      const k = SHOT_VMAX / v;
      pr.vx *= k;
      pr.vy *= k;
      if (pr.spd) pr.spd *= k;
    }
    pr.max = pr.life;
    pr.rot = pr.rot || 0;
    pr.age = 0;
    this.projs.push(pr);
    return pr;
  }
  addArea(a) {
    a.max = a.life;
    a.tt = 0;
    this.areas.push(a);
    return a;
  }

  updateProjs(dt) {
    const Q = this._pq || (this._pq = []);
    for (const pr of this.projs) {
      pr.life -= dt;
      pr.age += dt;
      if (pr.fall) {
        pr.ft += dt;
        const t = Math.min(1, pr.ft / pr.fall);
        pr.x = pr.tx;
        pr.y = pr.ty - 360 * (1 - t * t);
        if (pr.spin) pr.rot += pr.spin * dt;
        if (t >= 1) {
          pr.land(this, pr);
          pr.life = 0;
        }
        continue;
      }
      if (pr.gravity) pr.vy += pr.gravity * dt;
      if (pr.homing) {
        pr.ht = (pr.ht || 0) - dt;
        if (!pr.tgt || !pr.tgt.alive || pr.ht <= 0) { pr.tgt = this.nearestEnemies(pr.x, pr.y, 1, 380, pr.hit)[0]; pr.ht = 0.25; }
        if (pr.tgt) {
          const cur = Math.atan2(pr.vy, pr.vx);
          let da = Math.atan2(pr.tgt.y - pr.y, pr.tgt.x - pr.x) - cur;
          while (da > Math.PI) da -= TAU;
          while (da < -Math.PI) da += TAU;
          // 速い弾ほど大回りになって外れるので、速さに合わせて曲がりやすくする
          const turn = pr.homing * dt * Math.max(1, pr.spd / 800);
          const na = cur + Math.max(-turn, Math.min(turn, da));
          pr.vx = Math.cos(na) * pr.spd;
          pr.vy = Math.sin(na) * pr.spd;
        }
      }
      if (pr.boomerang) {
        const b = pr.boomerang;
        if (b.out) {
          b.dist += Math.hypot(pr.vx, pr.vy) * dt;
          if (b.dist >= b.range) { b.out = false; pr.hit.clear(); }
        } else {
          const p = this.player;
          const dx = p.x - pr.x, dy = p.y - pr.y, d = Math.hypot(dx, dy) || 1;
          b.back = Math.min(760, (b.back || 150) + 1100 * dt);
          pr.vx = (dx / d) * b.back;
          pr.vy = (dy / d) * b.back;
          if (d < 18) pr.life = 0;
        }
      }
      const x0 = pr.x, y0 = pr.y;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;
      if (pr.spin) pr.rot += pr.spin * dt;
      if (pr.grow) pr.r += pr.grow * dt * 10;
      // 速い弾は 1 コマで敵を飛び越えるので、通った道の全部で当たりを見る（手前の敵から順に当てる）
      const x1 = pr.x, y1 = pr.y, step = Math.hypot(x1 - x0, y1 - y0), fast = step > pr.r + 8;
      if (fast) this.sweep(x0, y0, x1, y1, step, pr, Q);
      else this.grid.query(pr.x, pr.y, pr.r + 40, Q);
      for (const e of Q) {
        if (!e.alive || pr.hit.has(bodyOf(e))) continue;
        if (fast) {
          // 前の敵に当たって向きを変えた弾（トルマリンの跳ね返り）は、そこから次のコマに進む
          if (pr.x !== x1 || pr.y !== y1) break;
          pr.x = x0 + (x1 - x0) * e.swT;
          pr.y = y0 + (y1 - y0) * e.swT;
        }
        const rr = pr.r + e.r;
        const dx = e.x - pr.x, dy = e.y - pr.y;
        if (dx * dx + dy * dy > rr * rr) continue;
        pr.hit.add(bodyOf(e));
        const cx = pr.x, cy = pr.y;
        const sp = Math.hypot(pr.vx, pr.vy) || 1;
        this.damage(e, pr.dmg, { wid: pr.wid, kx: pr.vx / sp, ky: pr.vy / sp, kb: pr.knock || 40, heal: pr.heal, forceCrit: pr.forceCrit });
        if (pr.explode) {
          this.aoe(pr.x, pr.y, pr.explode, pr.dmg * 0.6, pr.wid, { kb: 60, exclude: e });
          this.fx.ring(pr.x, pr.y, 5, pr.explode, 0.25, K('#ff7a95'), 5);
          this.fx.burst(pr.x, pr.y, K('#ff5f7a'), 6, 160, 0.35, 10);
        }
        if (pr.shot) shotHit(this.fx, pr);
        if (pr.onHit) pr.onHit(this, pr, e);
        pr.pierce--;
        if (pr.pierce < 0) { pr.life = 0; break; }
        // 当たった所から、このコマの行き先へ戻す
        if (fast && pr.x === cx && pr.y === cy) { pr.x = x1; pr.y = y1; }
      }
    }
    this.projs = this.projs.filter((pr) => pr.life > 0);
  }
  // 弾が 1 コマで通った線に触れる敵を、当たる順に out へ入れる。swT は線の上のいちばん近い所（0〜1）
  sweep(x0, y0, x1, y1, step, pr, out) {
    this.grid.query((x0 + x1) / 2, (y0 + y1) / 2, step / 2 + pr.r + 40, out);
    const dx = (x1 - x0) / step, dy = (y1 - y0) / step;
    let n = 0;
    for (const e of out) {
      const u = Math.max(0, Math.min(step, (e.x - x0) * dx + (e.y - y0) * dy)), rr = pr.r + e.r;
      if ((x0 + dx * u - e.x) ** 2 + (y0 + dy * u - e.y) ** 2 > rr * rr) continue;
      e.swT = u / step;
      out[n++] = e;
    }
    out.length = n;
    if (n > 1) out.sort((a, b) => a.swT - b.swT);
  }

  updateAreas(dt) {
    const Q = this._aq || (this._aq = []);
    for (const a of this.areas) {
      a.life -= dt;
      a.tt -= dt;
      if (a.slow) {
        this.grid.query(a.x, a.y, a.r + 30, Q);
        for (const e of Q) if (e.alive && !e.boss && (e.x - a.x) ** 2 + (e.y - a.y) ** 2 < (a.r + e.r) ** 2) { e.slowT = 0.2; e.slowMul = a.slow; }
      }
      if (a.tt <= 0) {
        a.tt += a.tick;
        this.grid.query(a.x, a.y, a.r + 30, Q);
        for (const e of oneLimb(this, Q, a.x, a.y)) {
          if (!e.alive) continue;
          if ((e.x - a.x) ** 2 + (e.y - a.y) ** 2 > (a.r + e.r) ** 2) continue;
          const wasAlive = e.alive;
          this.damage(e, a.dmg, { wid: a.wid, kb: 0 });
          // エメラルドのクローバー畑で倒すと、ときどきアイテム（進化前 3%・進化後 5%。間隔は 3 秒以上あける）。
          // 中身はコインと回復が多く、爆弾と磁石はまれ。畑は 1 分に 150〜300 体ほど倒すので、回復が多すぎないようにしてある
          if (a.kind === 'clover' && wasAlive && !e.alive && this.clock - (this.cloverItemAt ?? -9) >= 3 && chance((a.clover ? 0.05 : 0.03) * this.stats.luck)) {
            this.cloverItemAt = this.clock;
            const r = Math.random();
            if (r < 0.5) this.dropPickup('coin', e.x, e.y, 5);
            else if (r < 0.85) this.dropPickup('heart', e.x, e.y);
            else if (r < 0.95) this.dropPickup('bomb', e.x, e.y);
            else this.dropPickup('magnet', e.x, e.y);
          }
        }
      }
    }
    this.areas = this.areas.filter((a) => a.life > 0);
  }

  // 当たった敵の数を返す（宝石の結晶などの置物は数えない）
  aoe(x, y, R, dmg, wid, o = {}) {
    const Q = this._oq || (this._oq = []);
    this.grid.query(x, y, R + 40, Q);
    const ex = o.exclude ? bodyOf(o.exclude) : null;
    let hit = 0;
    for (const e of oneLimb(this, Q, x, y)) {
      if (!e.alive || bodyOf(e) === ex) continue;
      const dx = e.x - x, dy = e.y - y;
      if (dx * dx + dy * dy > (R + e.r) ** 2) continue;
      const d = Math.hypot(dx, dy) || 1;
      if (!e.prop) hit++;
      this.damage(e, dmg, { wid, kx: dx / d, ky: dy / d, kb: o.kb || 0, heal: o.heal });
    }
    return hit;
  }

  // ---------------------------------------------------------------- ダメージ
  // 当たった敵を光らせる。当たり続けても光りっぱなしにならないよう、次に光るまで間を空ける
  hitGlow(e) {
    if (this.clock - e.flashAt < GLOW_GAP) return;
    e.flashAt = this.clock;
    e.flash = GLOW_T;
  }
  damage(e, amount, o = {}) {
    if (!e.alive) return 0;
    const p = this.player;
    // 画面の外の敵へのダメージは半分（育ちきると画面の外で倒れてしまい、倒すところが見えないため）。当たった体の位置で見る
    if (!o.fixed && !this.inView(e, e.r || 0)) amount *= OFFSCREEN_DMG;
    // 実際に当たった体。胴・HP を共有する敵へのダメージは頭・代表へ渡すが、数字を出す所とブレイクの近さはこちらで見る（頭は画面の外にいることがある）
    const at = e;
    if (e.shareTo) {
      // HP を共有する敵（アザトースの奏者）：ダメージは代表の 1 体へ
      this.hitGlow(e);
      if (!e.shareTo.alive) return 0;
      // 白鷲：当てた分は弱めて大蟇へ渡す（範囲攻撃が両方に当たって倍の速さで削れないように）
      if (e.shareMul) amount *= e.shareMul;
      e = e.shareTo;
    } else if (e.thick) amount *= e.thick; // 硬い体（ペルーダ。弱点の尾は shareTo の的）
    if (e.segment) {
      // 胴体へのダメージは頭へ
      this.hitGlow(e);
      if (!e.parent || !e.parent.alive) return 0;
      e = e.parent;
      // 1 つのウェポンが同じコマに何節にも当たったときは、2 節目から急に弱める（範囲攻撃でも合計で 1 発ぶんほど。
      // そのまま足すと、装備が育つほど節の数だけ速く溶ける）
      const hits = e.segHits || (e.segHits = {}), h = hits[o.wid] || (hits[o.wid] = { t: -1, n: 0 });
      if (h.t !== this.clock) { h.t = this.clock; h.n = 0; }
      amount *= SEG_PASS / ++h.n ** 2;
      o = { ...o, kb: 0 };
    }
    if (e.invulnT > 0) return 0;
    if (e.prop) {
      e.hp = 0;
      this.killProp(e);
      return 0;
    }
    let dmg = amount;
    if (this.feverT > 0) dmg *= 1.5;
    dmg *= 1 + this.stats.dmgUp; // 百獣の種類数
    if (e.breakT > 0) dmg *= 2; // ブレイク中のボスは被ダメージ 2 倍
    dmg *= this.hazards.dmgMul(); // 舞の輪（渾沌のステージ）
    if (e.solv) dmg *= 1.5; // 溶媒の池の中の雑魚（溶解のステージ）
    const ev = elementVs(this, e);
    dmg *= ev.mul;
    // fixed：倍率・クリティカル・ばらつきを掛けず、渡された値のまま当てる（JEWEL FLASH のボスへの割合ダメージ）
    const fixed = !!o.fixed;
    if (fixed) dmg = amount;
    // オブシディアンの攻撃はクリティカル率 -10%（一撃が重い代わり）
    const crit = !fixed && (o.forceCrit || (!o.dot && chance(this.stats.crit + ev.crit - (o.wid === 'obsidian' ? 0.1 : 0))));
    if (crit) dmg *= CRIT_MUL * (1 + (this.stats.critDmg || 0));
    if (this.trainStat && !o.dot) { this.trainStat.hits++; if (crit) this.trainStat.crits++; }
    if (!fixed) dmg *= rand(0.92, 1.08);
    dmg = Math.max(1, Math.round(dmg));
    const hp0 = e.hp;
    // INTENDED のボスは、早く削るほど体力の減り方がゆるやかになる（決まった量を削る仕掛けの分は、そのまま。pace なら、その分も）
    const take = this.intended && e.boss && (!fixed || o.pace) ? paced(e, dmg, e.type === this.stage.finalBoss, this.foeHp) : dmg;
    let dealt = Math.min(take, hp0);
    if (e.boss && !e.hitOn) { e.hitOn = true; e.openT = e.openT || 0; }
    // 飛び級の計算（paceOf）のために、余った分も入れて数える
    if (e.boss && !fixed && !(e.floor > 0 && hp0 <= e.floor)) e.raw = (e.raw || 0) + dmg;
    e.hp -= take;
    // トレーニングの HP 無限の木人：HP は減らさず、与えたダメージは全部数える（ブレイクは最大 HP の割合でたまる）
    if (e.infHp) { dealt = dmg; e.hp = e.maxHp; }
    if (o.wid && !o.dot && !e.boss && !e.segment && e.ai !== 'thief' && this.artSet.has('loupe') && chance(0.08)) e.frozenT = Math.max(e.frozenT, 1.5); // 秘宝「氷晶のルーペ」
    // 形態のあるボスは、形態変化の処理（AI 側）を飛ばして次の形態へ進んだり倒れたりしないようにする
    if (e.ai === 'emperor' && e.phaseNow && e.phaseNow < 3) {
      const floor = e.maxHp * (e.phaseNow === 1 ? 0.66 : 0.33) - 1;
      if (e.hp < floor) {
        // 止めた分は与えたダメージに数えない（ブレイクゲージや記録に入らないように）
        dealt = Math.max(0, hp0 - floor);
        e.hp = floor;
        if (e.breakT > 0) e.breakT = 0; // ダウン中に境目まで削ったら、すぐ起き上がって形態変化する（被ダメージ 2 倍を無駄にしない）
      }
    }
    // 渾沌の穴も AI で開くので、ブレイク中（AI が止まっている間）に削り切って穴を飛ばさないよう、次の穴の境目で止める。
    // AI がまだ動いていない（再開した直後）なら、穴の数は HP から決める
    if (e.ai === 'konton') {
      const h = e.holes ?? Math.max(0, Math.min(6, Math.floor((1 - hp0 / e.maxHp) * 7)));
      const floor = Math.min(hp0, (e.maxHp * (6 - h)) / 7 - 1);
      if (h < 6 && e.hp < floor) {
        dealt = Math.max(0, hp0 - floor);
        e.hp = floor;
        if (e.breakT > 0) e.breakT = 0;
      }
    }
    // ウロボロスの第一形態も、輪を閉じる前に第二形態の HP まで削らない（ob は AI が動くと作る。再開した直後はまだない）
    if (e.ai === 'ouroboros' && !(e.ob && e.ob.form2)) {
      const floor = Math.min(hp0, e.maxHp * FORM2);
      if (e.hp < floor) {
        dealt = Math.max(0, hp0 - floor);
        e.hp = floor;
        if (e.breakT > 0) e.breakT = 0;
      }
    }
    // 段の区切りで体力が止まるボス（ヤマタノオロチ）：止まっている間の分はためておき、首を斬ったときにまとめて入れる
    if (e.floor > 0 && e.hp < e.floor) {
      const f = Math.min(hp0, e.floor);
      e.over = (e.over || 0) + (f - e.hp);
      dealt = Math.max(0, hp0 - f);
      e.hp = f;
      if (e.breakT > 0) e.breakT = 0;
    }
    this.hitGlow(e);
    if (o.kb) {
      let kx = o.kx, ky = o.ky;
      if (kx === undefined) {
        const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
        kx = (e.x - p.x) / d; ky = (e.y - p.y) / d;
      }
      const k = e.kbk ?? 1; // 重さ（spawnEnemy の kbWeight）
      e.vx += kx * o.kb * k;
      e.vy += ky * o.kb * k;
    }
    if (e.boss && !(e.breakT > 0) && e.hp > 0 && !e.noBreak) this.addBreak(e, dealt, at);
    // 賢者の石は、どのウェポンに変化したときの分も石 1 つにまとめる
    if (o.wid) { const k = this.stone && WEAPONS[o.wid] ? PHILOS.id : o.wid; this.dmgBy[k] = (this.dmgBy[k] || 0) + dealt; }
    this.totalDmg += dealt;
    if (!o.silent) {
      // 数字の出る高さ：ボスは顔に重ならないよう、頭の上（data.js の num。体の半径の何倍か）
      const top = at.y - at.r * (ENEMIES[at.type].num || 1);
      if (o.miracle) {
        this.miracles++;
        this.fx.text(at.x, top - 18, 'MIRACLE', { size: 18, rainbow: true, life: 0.9, vy: -80 });
        this.fx.text(at.x, top, dmg, { size: 30, rainbow: true, life: 0.9, crit: true });
        this.fx.burst(at.x, at.y, 'rainbow', 14, 260, 0.6, 14);
        audio.miracle();
        this.fx.shake(3);
      } else if (crit) {
        this.fx.text(at.x, top, dmg, { size: 22, color: '#ffd23d', stroke: 'rgba(70,20,0,0.85)', life: 0.7, crit: true });
        audio.crit();
      } else if (!this.stgMode) {
        // 通常ヒットは敵ごとにまとめて表示（数字の洪水を防ぐ）。STG 風モードでは出さない（◆）
        e.dmgAcc = (e.dmgAcc || 0) + dmg;
        if (this.clock - (e.dmgShowT || -1) > 0.3 || e.hp <= 0) {
          this.fx.text(at.x, top, e.dmgAcc, at.weak ? { size: 20, color: '#ffd24a', life: 0.6 } : { size: 15, color: e.thick < 0.8 ? '#9a9cb0' : '#ece8ff', life: 0.55 });
          e.dmgAcc = 0;
          e.dmgShowT = this.clock;
        }
      }
      audio.hit();
    }
    if (o.heal) this.heal(o.heal);
    onElementHit(this, e, dealt);
    if (o.wid && !o.dot && e.hp > 0) procElement(this, e, o.wid, dealt);
    if (e.hp <= 0) this.kill(e, o.wid);
    return dealt;
  }

  // ブレイクゲージ：ボスに与えたダメージでたまる。近くで戦うほど早くたまる
  // （当たった体の縁からの距離が 70 以内で 2 倍、320 以上で 0.4 倍。at は胴の長いボスなら当たった節）。満タンで BREAK_TIME 秒ダウンし、被ダメージ 2 倍
  addBreak(e, dealt, at = e) {
    const p = this.player;
    const d = Math.max(0, Math.hypot(at.x - p.x, at.y - p.y) - at.r);
    const f = d <= 70 ? 2 : d >= 320 ? 0.4 : 2 - ((d - 70) / 250) * 1.6;
    e.breakNear = f;
    if (e.breakLock > 0) return;
    e.breakG = (e.breakG || 0) + (dealt / (e.maxHp * BREAK_NEED * (e.breakNeed || 1))) * f * BREAK_EASE * earthBreak(this) * (1 + this.stats.breakUp);
    if (e.breakG >= 1) this.bossBreak(e);
  }
  bossBreak(e) {
    if (e.trainDummy && this.trainStat) {
      this.trainStat.lastBreak = this.time - (e.trainBreakFrom ?? e.trainT0);
      e.trainBreakFrom = this.time + BREAK_TIME + BREAK_LOCK; // 待ち時間を除いて、ゲージがたまるまでの秒数を出す
    }
    e.breakG = 0;
    e.breakNeed = (e.breakNeed || 1) * BREAK_GROW; // 次のブレイクは少し遠くなる
    e.breakT = BREAK_TIME;
    e.breakLock = BREAK_LOCK;
    e.dash = 0;
    e.windup = 0;
    e.charging = false;
    e.pullT = 0; // 引き寄せ（皇帝・アザトース）
    e.gustT = 0; // 翼の突風（クトゥルフ）
    e.northT = 0; // 北風（窮奇）
    e.breathT = 0; // 吸って吐く息（渾沌）
    if (e.devourT > 0) { e.devourT = 0; e.charging = false; } // 吸い込み（饕餮）
    spillEaten(this, e); // 饕餮は食べたものを吐き出す
    this.lasers = this.lasers.filter((L) => L.owner !== e);
    this.warns = this.warns.filter((w) => w.owner !== e);
    this.fx.ring(e.x, e.y, e.r, e.r * 3, 0.5, '#ffe39a', 10);
    this.fx.burst(e.x, e.y, '#ffe39a', 30, 320, 0.7, 14);
    this.fx.shake(10);
    this.hooks.banner('BREAK', 'break');
    audio.bossBreak();
  }

  // 倒した敵が落とすコイン（ランとトレーニングで共通）。コハクで倒すと落としやすい
  dropKillCoin(e, wid) {
    const coinP = (0.05 + (this.stats.coinDrop || 0) + (wid === 'amber' ? 0.25 : 0) + (wid === 'amber' && this.formOf('amber')?.evolved ? 0.75 : 0)) * this.stats.luck;
    if (chance(coinP)) this.dropPickup('coin', e.x, e.y, randi(1, 3));
  }
  kill(e, wid) {
    if (e.trainDummy) { this.trainKill(e, wid); return; }
    e.alive = false;
    onEnemyKilled(this, e);
    this.hazards.onKill(e);
    if (e.segs) for (const sg of e.segs) if (sg.alive) { sg.alive = false; this.fx.purify(sg.x, sg.y, '#ffb84a', true); }
    this.kills++;
    this.killsByType[e.type] = (this.killsByType[e.type] || 0) + 1;
    const col = pick(['#ffffff', '#ffd6f5', '#d6f0ff', '#fff3b0', GEMS[this.charId].color]);
    this.fx.purify(e.x, e.y, col, e.elite || e.boss);
    audio.kill();
    const xpMul = onElementKill(this, e);
    // けいけんち
    if (e.boss) {
      this.bossDefeated(e);
    } else {
      this.dropXp(e.x, e.y, e.xp * (e.elite ? 8 : 1) * xpMul);
      if (e.ai === 'thief') {
        // ジュエルシーフ：原石（原石以上）とコインと宝箱
        this.dropPickup('rough', e.x, e.y, upgradeTier(chance(0.3) ? 'large' : 'rough', this.stage.no, this.heat, this.stats.roughUp));
        for (let i = 0; i < 12; i++) this.dropPickup('coin', e.x, e.y, randi(3, 7));
        this.dropPickup('chest', e.x, e.y);
        this.fx.confetti(e.x, e.y, 40);
        this.fx.shake(6);
      }
      if (e.elite) {
        const t = eliteDrop(this.stats.roughUp);
        if (t) this.dropPickup('rough', e.x, e.y, upgradeTier(t, this.stage.no, this.heat, this.stats.roughUp));
        this.dropPickup('chest', e.x, e.y);
        this.fx.confetti(e.x, e.y, 30);
        this.fx.shake(6);
      }
    }
    // ゴールドフィーバー中は倒した敵がコインを落とす
    if (this.goldFeverT > 0 && chance(0.35)) this.dropPickup('coin', e.x, e.y, randi(1, 3));
    // 黄金の波で金になった雑魚（凝固のステージ）
    if (e.gold) this.dropPickup('coin', e.x, e.y, randi(1, 3));
    // コイン
    this.dropKillCoin(e, wid);
    if (chance(0.003 * this.stats.luck)) this.dropPickup('heart', e.x, e.y);
    // コンボ / フィーバー
    this.combo++;
    this.comboT = 1.5;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    // BOSS モードにフィーバーはない
    if (this.feverT <= 0 && !this.rush && !this.train && !this.bossOnly && !this.call && !this.won()) {
      this.feverGauge += e.boss ? 60 : e.elite ? 15 : 1;
      if (this.feverGauge >= this.feverNeed) this.startFever();
    }
    if (this.milestoneIdx < KILL_MILESTONES.length && this.kills >= KILL_MILESTONES[this.milestoneIdx]) {
      this.coins += Math.round(KILL_MILESTONES[this.milestoneIdx++] / 10 * this.stats.greed);
    }
  }

  killProp(e) {
    e.alive = false;
    this.fx.burst(e.x, e.y, 'rainbow', 16, 220, 0.6, 12);
    this.fx.ring(e.x, e.y, 5, 40, 0.3, '#ffffff', 4);
    audio.crit();
    const r = weightedPick([
      ['heart', 30], ['coinbag', 25], ['magnet', 16], ['bomb', 10], ['clock', 9], ['bigxp', 10],
    ], (x) => x[1])[0];
    if (r === 'coinbag') for (let i = 0; i < 6; i++) this.dropPickup('coin', e.x, e.y, randi(2, 5));
    else if (r === 'bigxp') this.dropXp(e.x, e.y, 25 + Math.floor(this.progress() / 20));
    else this.dropPickup(r, e.x, e.y);
  }

  // ボスを倒した瞬間の見た目と音・こぼれる経験値とコイン・敵弾を消すところ（赤い竜の偽の撃破 draco-feint.js も使う）
  bossBlast(e) {
    this.fx.shake(20);
    this.fx.screenFlash(0.9);
    this.fx.confetti(e.x, e.y, 80, 500);
    this.fx.burst(e.x, e.y, 'rainbow', 60, 500, 1.2, 20);
    this.timeScale = 0.25;
    this.slowT = 1.2;
    audio.bossDie();
    setTimeout(() => audio.bigWin(), 400);
  }
  bossShower(e) {
    for (let i = 0; i < 30; i++) this.dropXp(e.x + rand(-60, 60), e.y + rand(-60, 60), Math.ceil(e.xp / 30));
    for (let i = 0; i < 25; i++) this.dropPickup('coin', e.x, e.y, randi(3, 8));
  }
  dropShots() {
    for (let i = 0; i < this.ebullets.length; i++) {
      const b = this.ebullets[i];
      if (i < 120) this.fx.burst(b.x, b.y, '#ffd6f5', 3, 90, 0.35, 6);
    }
    this.ebullets.length = 0;
  }
  bossDefeated(e) {
    this.bosses++;
    // 最終ボス：ここでクリアが決まる（ENDLESS でもクリアは記録する。ランはそのまま続く）
    const last = e.type === this.stage.finalBoss && !this.cleared && !this.rush;
    if (last) { this.cleared = true; this.wonAt = this.clock; this.finalT = e.openT || 0; this.finalPace = paceOf(e); const G = this.hazards.gm; if (G && G.spoils) G.spoils(this.hazards, e); }
    (this.bossLog = this.bossLog || []).push(e.type + '@' + Math.round(this.time));
    // 別のボスがまだ生きていれば、そちらを表示対象にする
    // （最終ボスを倒したときは、ENDLESS でなければ残りの敵も消えるので、表示対象もない）
    const other = this.won() ? null : this.enemies.find((o) => o.alive && o.boss && o !== e && !o.segment && !o.shareTo) || null;
    if (this.boss === e || !this.boss || !this.boss.alive) {
      this.boss = other;
      this.hooks.bossBar(other);
    }
    if (this.duel) duelWon(this, e);
    this.bossBlast(e);
    // ウロボロス：蛇の輪が中心へ縮んで、賢者の石が結晶する（描画は render の stoneFx。時間は実時間）
    if (e.ai === 'ouroboros') {
      if (!this.won()) this.setCam(1);
      const r = e.ring;
      this.stoneFx = { x: r ? r.cx : e.x, y: r ? r.cy : e.y, R: r ? r.R : 220, a: e.ang || 0, dir: r ? r.dir : 1, L: e.ob ? e.ob.L : 1200, t0: performance.now() };
      audio.evolve();
    }
    // 渾沌は七つ目の穴（口）が開いて死ぬ。ランが終わるときは、文字をリザルトまで出しておく（偽の撃破の文字も出たままなので、見分けがつかない）
    this.hooks.banner(e.ai === 'konton' ? '七日ニシテ渾沌死ス' : e.ai === 'ouroboros' ? '賢者の石、成れり' : 'BOSS DEFEATED', 'victory', '', this.won() ? CLEAR_WAIT + 0.4 : 0);
    // BOSS モードは宝箱を拾わず、撃破の演出のあとそのまま BOSS TREASURE の画面を開く
    // 中身はそれまでに倒した数だけ多い（1 体目 +0、2 体目 +1 …。ユーザーの指定）
    if (this.rush) {
      this.modalQueue.push({ type: 'chest', big: true, plus: this.rushChestPlus(this.rushKills + 1) });
      audio.chestOpen();
    } else if (this.won()) {
      // ランが終わるので宝箱は出さず、中のコインだけリザルトで足す。順番を待っていた画面も、宝箱のコインだけ入れて閉じる
      this.clearCoins = this.chestCoins(true, this.chestCount(true));
      for (const m of this.modalQueue) if (m.type === 'chest') this.clearCoins += this.chestCoins(m.big, this.chestCount(m.big));
      if (this.call) this.clearCoins = 0;
      this.modalQueue.length = this.pendingLevels = 0;
    } else this.dropPickup('bigchest', e.x, e.y);
    if (e.artChest && this.arts.length < this.artMax && this.artifactChoices().length) this.modalQueue.push({ type: 'artifact' });
    if (!this.rush && !this.call) this.dropPickup('rough', e.x, e.y, upgradeTier(bossDrop(e.type === this.stage.finalBoss, this.heat), this.stage.no, this.heat, this.stats.roughUp));
    if (!this.call) this.bossShower(e);
    // ランが終わるときは、ボスの曲をリザルトまで流し続ける。hymn：決着の演出の曲を、終わりの和音まで鳴らす（赤い竜）
    if (this.state !== 'over' && !other && !this.rush && !this.won() && !(this.duel && this.duel.hymn)) audio.playBgm(this.stage.bgm, true);
    // BOSS モード：撃破数を数えて、RUSH_GAP 秒後に次のボス（クリアにはしない）
    if (this.rush && !other) {
      this.rushDone = ++this.rushKills;
      this.rushNextT = RUSH_GAP;
      this.rushRough(e, false);
      if (this.rushKills % this.rushOrder.length === 0) {
        this.rushRough(e, true);
        // 1 体で 1 周の章（第5章〜）は、倒すたびに出てしまうので出さない
        if (this.rushOrder.length > 1) this.hooks.banner(`${this.rushKills / this.rushOrder.length} 周 達成`, 'victory');
      }
      this.rushLeap(e);
    }
    this.lasers.length = 0;
    this.dropShots();
    if (last) {
      if (this.endless) {
        this.hooks.banner('ENDLESS 突入', 'victory');
        return;
      }
      // 残っている敵と予告も、その場で消す（倒した数・経験値・コインには入れない）
      this.warns.length = 0;
      for (const o of this.enemies) {
        if (!o.alive || o.prop || o === e) continue;
        o.alive = false;
        if (this.inView(o, o.r)) this.fx.purify(o.x, o.y, '#ffd6f5');
      }
      setTimeout(() => {
        if (this.state === 'over') return;
        this.pendingClear = true;
      }, CLEAR_WAIT * 1000);
    }
  }

  // 賢者の石の完成（ウロボロスの撃破）。時間は実時間（f.t0 から）
  // 前（drawStoneFx）：蛇の金の輪が、倒した場所で中心へ縮む
  drawStoneFx(ctx) {
    const f = this.stoneFx;
    const t = (performance.now() - f.t0) / 1000;
    const k = Math.min(1, t / 0.9);
    if (k >= 1) return;
    const R = f.R * (1 - ease.outCubic(k));
    // 蛇は自分を呑み込みながら縮む
    drawDevour(ctx, f, R, f.a + f.dir * t * 5);
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = '#ffd24a';
    ctx.lineWidth = 10 * (1 - k) + 2;
    ctx.beginPath(); ctx.arc(0, 0, Math.max(1, R), 0, TAU); ctx.stroke();
    const dot = softSprite('#ffe9a0');
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * TAU + t * 2.4, rr = R * (0.6 + 0.4 * ((i * 7) % 5) / 5);
      ctx.drawImage(dot, Math.cos(a) * rr - 10, Math.sin(a) * rr - 10, 20, 20);
    }
    ctx.restore();
  }

  // 後ろ（drawStoneBack。地面より奥）：背景がほんのり赤く染まり、画面の真ん中に大きな正八面体の賢者の石が現れて回る。
  // ENDLESS で続くので、STONE_BG 秒でもとの背景に戻る
  drawStoneBack(ctx) {
    const f = this.stoneFx;
    const t = (performance.now() - f.t0) / 1000;
    if (t > STONE_BG) { this.stoneFx = null; return; }
    const p = this.player;
    const fade = Math.min(1, t / 0.8) * Math.min(1, (STONE_BG - t) / 3);
    const W = this.viewW, H = this.viewH;
    ctx.save();
    // 赤く染まる背景（真ん中ほど明るい）
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, Math.max(W, H) * 0.75);
    g.addColorStop(0, `rgba(255,40,50,${0.42 * fade})`);
    g.addColorStop(0.5, `rgba(170,10,30,${0.32 * fade})`);
    g.addColorStop(1, `rgba(60,0,10,${0.25 * fade})`);
    ctx.fillStyle = g;
    ctx.fillRect(p.x - W, p.y - H, W * 2, H * 2);
    // 石：輪が閉じるころにドーンと現れる
    const a = Math.max(0, t - 0.75);
    if (a > 0) {
      if (!f.boom) {
        f.boom = true;
        this.fx.shake(28);
        this.fx.screenFlash(0.8, '#ffd0c8');
        for (let i = 0; i < 4; i++) this.fx.ring(p.x, p.y, 20, Math.max(W, H) * (0.5 + i * 0.25), 0.7 + i * 0.25, i % 2 ? '#ffd24a' : '#ff4a5a', 10 - i * 2);
        this.fx.burst(p.x, p.y, '#ff4a5a', 50, 700, 1.4, 22);
        this.fx.burst(p.x, p.y, '#ffd24a', 40, 500, 1.2, 16);
        audio.bomb(true);
      }
      const S = Math.min(W, H) * 0.36 * (a < 0.5 ? ease.outBack(a / 0.5) : 1 + 0.03 * Math.sin(t * 3));
      ctx.translate(p.x, p.y - S * 0.1);
      ctx.globalAlpha = fade;
      // 後ろの回る光の筋
      ctx.globalCompositeOperation = 'lighter';
      ctx.rotate(t * 0.35);
      for (let i = 0; i < 16; i++) {
        const len = S * (2.6 + 0.6 * Math.sin(t * 2.5 + i * 1.7));
        const w = 0.06 + 0.03 * (i % 2);
        ctx.fillStyle = i % 2 ? 'rgba(255,210,90,0.22)' : 'rgba(255,70,70,0.28)';
        ctx.beginPath(); ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(i / 16 * TAU - w) * len, Math.sin(i / 16 * TAU - w) * len);
        ctx.lineTo(Math.cos(i / 16 * TAU + w) * len, Math.sin(i / 16 * TAU + w) * len);
        ctx.closePath(); ctx.fill();
      }
      ctx.rotate(-t * 0.35);
      const hs = S * 2.2;
      ctx.drawImage(softSprite('#ff3040'), -hs, -hs, hs * 2, hs * 2);
      ctx.globalCompositeOperation = 'source-over';
      drawOctahedron(ctx, S, t * 0.7, fade);
      // 頂点のきらめき
      ctx.globalCompositeOperation = 'lighter';
      const st = starSprite('#ffe9e0');
      const tw = S * (0.35 + 0.15 * Math.sin(t * 7));
      ctx.drawImage(st, -tw, -S * 1.18 - tw, tw * 2, tw * 2);
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------- 秘宝
  hasArt(id) { return this.artSet.has(id); }
  artifactChoices() {
    return unlockedArtifacts().filter((id) => !this.artSet.has(id));
  }
  addArtifact(id, silent) {
    if (this.artSet.has(id)) return;
    this.arts.push(id);
    this.artSet.add(id);
    if (id === 'pendant' || id === 'box') this.revives += 1;
    this.computeStats();
    if (!silent) {
      const a = ARTIFACT_BY_ID[id];
      this.sideBanner(a.name, 'item', '秘宝を獲得');
    }
  }
  updateArtifacts(dt) {
    const p = this.player;
    // ロードストーン：偶数分ごとに全部引き寄せる
    if (this.artSet.has('lodestone') && this.time >= this.lodestoneNext) {
      this.lodestoneNext += 120;
      for (const pk of this.pickups) {
        if (pk.kind === 'chest' || pk.kind === 'bigchest') { pk.x = p.x + rand(-50, 50); pk.y = p.y + rand(-50, 50); }
        else pk.vac = true;
      }
      audio.magnet();
    }
    // 呪われた宝石：1 分ごとにエリート
    if (this.artSet.has('hope') && this.time >= this.hopeNext) {
      this.hopeNext += 60;
      const types = this.wave()[1];
      const [x, y] = this.ringPos();
      this.spawnEnemy(pick(types), x, y, { elite: true });
    }
    // 分光プリズム：攻撃範囲の変動を反映。範囲だけは毎コマ（とびとびに計算すると、回る石や光の輪の大きさがガクガク変わって見える）
    if (this.artSet.has('prism')) {
      this.prismT -= dt;
      if (this.prismT <= 0) { this.prismT = 0.25; this.computeStats(); }
      else {
        this.applyArea(this.stats);
        this.weaponStat();
      }
    }
    // 黄金の天秤
    if (this.goldFeverT > 0) {
      this.goldFeverT -= dt;
      if (this.goldFeverT <= 0) this.sideBanner('GOLD FEVER END', 'item');
    }
    this.goldFeverCd = Math.max(0, this.goldFeverCd - dt);
  }
  goldScale() {
    if (this.goldFeverT > 0) { this.heal(1.5, true); return; }
    if (this.goldFeverCd <= 0 && chance(0.06)) {
      this.goldFeverT = 8;
      this.goldFeverCd = 30;
      this.sideBanner('GOLD FEVER', 'fever', 'コインで回復');
      audio.bigWin();
    }
  }
  starfall() {
    const p = this.player;
    const kind = weightedPick([['heart', 30], ['magnet', 20], ['clock', 12], ['bomb', 15], ['coin', 23]], (x) => x[1])[0];
    const a = rand(TAU), d = rand(60, 150);
    const x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
    if (kind === 'coin') for (let i = 0; i < 5; i++) this.dropPickup('coin', x, y, randi(2, 5));
    else this.dropPickup(kind, x, y);
    this.fx.burst(x, y, '#fff6c9', 12, 200, 0.5, 10);
    this.fx.ring(x, y, 4, 40, 0.35, '#ffe39a', 4);
  }

  // 最終ボスを倒して、ランが終わるところか（ENDLESS は続くので当てはまらない）
  // feint：赤い竜の偽の撃破の間も、倒したことにする
  won() { return (this.cleared && !this.endless) || !!this.feint; }
  // ボスと戦っている間か
  fighting() {
    return this.enemies.some((e) => e.alive && e.boss);
  }
  // ボスに関わらない知らせ（ギミック・大群・アイテム・秘宝）。ボスと戦っている間は字を出さない（絵と音は出る）
  sideBanner(text, kind, sub) {
    // カウントダウンのステージも出さない（真ん中には箱の中身が出る）
    if (!this.fighting() && !this.won() && !this.stage.count) this.hooks.banner(text, kind, sub);
  }
  startFever() {
    this.feverDur = 10 + this.stats.feverUp; // 上位工房「フィーバー延長」
    this.feverT = this.feverDur;
    this.fevers++;
    this.feverGauge = 0;
    this.feverNeed = Math.round(this.feverNeed * 1.35);
    audio.fever();
    audio.tempoMul = FEVER_TEMPO;
    this.hooks.fever(true, this.fighting() || !!this.stage.count);
    this.fx.confetti(this.player.x, this.player.y, 50, 420);
  }

  // ---------------------------------------------------------------- プレイヤー
  // 当てるたびの回復の上限（1 秒あたり）。最大 HP が伸びても回復が置いていかれないように、最大 HP の分も足す
  hitHealCap() { return HIT_HEAL + HIT_HEAL_HP * this.stats.maxHp; }
  heal(v, silent) {
    const p = this.player;
    // トレーニングは HP が満タンでも、回復できたはずの量を数える
    const full = p.hp >= p.maxHp;
    if (full && !this.trainStat) return;
    if (!silent) {
      // 当てるたびの回復（ガーネット）には、1 秒あたりの上限がある
      if (this.healCap > this.hitHealCap()) return;
      this.healCap += v;
    }
    if (this.artSet.has('grail')) v *= 2; // 秘宝「癒しの聖杯」
    v *= 1 + this.stats.healUp; // 百獣（アルパカ）
    if (this.trainStat) this.trainStat.heal += v;
    if (full) return;
    const before = p.hp;
    p.hp = Math.min(p.maxHp, p.hp + v);
    this.healShow += p.hp - before;
    this.healedTotal += p.hp - before;
  }

  // 攻撃 dmg を受けたときに減る HP（軽減と、1 発の上限を通したあと）。floor：溶岩などの床
  cut(dmg, floor) {
    const p = this.player, s = this.stats;
    dmg = Math.max(1, Math.round((dmg - s.armor) * (1 - Math.min(0.6, s.guard || 0)) / (1 + s.ward) * earthGuard(this)));
    // 百獣のエゾヒグマ：1 発の上限。床は 1 秒に 2 回ほど続くので、上限も 1/4。
    // 賢者の石では、命を半分吸われる前の最大 HP で数える（吸われたあとの HP で数えると、倒れるまでの回数がほかの石と同じになり、半分にした意味がない）
    // INTENDED では、どの 1 発も INTENDED_CAP まで
    const cap = this.intended ? p.maxHp * INTENDED_CAP : (p.maxHp / (1 - this.hpEaten)) * hitCap(s.hitCap);
    return Math.min(dmg, Math.max(1, Math.floor(cap * (floor ? 0.25 : 1))));
  }
  hurtPlayer(dmg, o = {}) {
    const p = this.player;
    if ((p.iT > 0 && !o.ignoreIT) || p.reviveT > 0 || this.god || this.state !== 'play') return;
    if (this.won()) return; // 最終ボス撃破後、クリア画面までは被弾しない
    if (this.bot) { const k = o.src || 'other'; (this.dmgTaken = this.dmgTaken || {})[k] = (this.dmgTaken[k] || 0) + dmg; }
    dmg = this.cut(dmg, o.ignoreIT);
    p.hp -= dmg;
    this.hurt += dmg;
    if (!o.ignoreIT) p.iT = 0.45;
    p.hurtT = 0.3;
    this.fx.text(p.x, p.y - 22, '-' + dmg, { size: o.silent ? 13 : 17, color: '#ff4d6d', life: 0.6, pri: true });
    if (!o.silent) {
      this.fx.shake(5);
      audio.hurt();
      this.hooks.haptic();
    }
    if (p.hp <= 0) this.die();
  }

  die() {
    const p = this.player;
    if (this.revives > 0) {
      this.revives--;
      // 復活はマラカイトから先に使う。使ったマラカイトは身代わりに砕けて、チャームの枠が 1 つ空く
      const mal = this.passives.find((x) => PASSIVES[x.id].revive);
      if (mal) {
        this.passives.splice(this.passives.indexOf(mal), 1);
        this.spent.add(mal.id);
        this.computeStats();
        this.fx.burst(p.x, p.y, GEMS[mal.id].color, 26, 280, 0.8, 12);
        this.fx.burst(p.x, p.y, GEMS[mal.id].light, 12, 180, 0.6, 8);
      }
      if (this.artSet.has('pendant')) { this.revBuff++; this.computeStats(); } // 秘宝「護石のペンダント」
      p.hp = p.maxHp;
      p.iT = 2.5;
      p.reviveT = 2.5; // 溶岩など、無敵時間を無視するダメージも受けない
      this.reviveFlash();
      this.hooks.banner('REVIVE', 'victory', mal ? 'マラカイトが砕けた' : '復活');
      audio.heal();
      return;
    }
    p.hp = 0;
    this.state = 'dying';
    this.timeScale = 0.3;
    this.fx.burst(p.x, p.y, '#ffffff', 40, 300, 1, 14);
    audio.gameOver();
    audio.stopBgm();
    setTimeout(() => {
      this.state = 'over';
      this.hooks.gameOver(this.results(), false);
    }, 1600);
  }

  // ---------------------------------------------------------------- アイテム
  dropXp(x, y, v) {
    if (this.rush || this.train || this.bossOnly || this.call) return; // BOSS モード・トレーニング・ボスから開始・呼び出した竜は経験値なし（石は宝箱でだけ強化する）
    // おおすぎたら まとめる
    if (this.pickups.length > 380) {
      let best = null, bd = Infinity;
      for (const pk of this.pickups) {
        if (pk.kind !== 'xp' || pk.vac) continue;
        const d = (pk.x - x) ** 2 + (pk.y - y) ** 2;
        if (d < bd) { bd = d; best = pk; }
      }
      if (best) { best.value += v; return; }
    }
    this.pickups.push({ kind: 'xp', x: x + rand(-4, 4), y: y + rand(-4, 4), value: v, vx: 0, vy: 0, vac: false, t: 0 });
  }

  // コイン 1 つを拾ったときに入る枚数
  coinValue(v) { return Math.max(1, Math.round(v * this.stats.greed)); }
  dropPickup(kind, x, y, value = 1) {
    // トレーニングはアイテムを盤面に出さず、数だけ数える（エメラルドの畑など）。コインは拾ったときに入る枚数で数える
    // ペクトライトのしずくは武器の一部なので、トレーニングでも盤面に出す
    if (this.train && kind !== 'dew') {
      const st = this.trainStat;
      if (st && kind === 'coin') st.coins += this.coinValue(value);
      else if (st) st.items++;
      return;
    }
    const a = rand(TAU), s = rand(40, 140);
    this.pickups.push({ kind, x, y, value, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vac: false, t: 0 });
  }

  updatePickups(dt) {
    const p = this.player;
    // フィーバー中は回収範囲が 10 秒かけて外側へ広がる（近い石から順に少しずつ集まる）
    const mR = 62 * this.stats.magnet * (this.feverT > 0 ? 2 : 1) + (this.feverT > 0 ? (1 - this.feverT / (this.feverDur || 10)) * 1500 : 0);
    // しずく（ペクトライト）は回復のために拾うものなので、ほかより遠くから吸い寄せる
    const mR2 = mR * mR, dewR2 = mR2 * DEW_PULL * DEW_PULL;
    const autoChest = this.stats.chestAuto > 0;
    const farItem2 = (this.viewR * 3) ** 2;
    let keep = 0;
    const list = this.pickups;
    for (let i = 0; i < list.length; i++) {
      const pk = list[i];
      pk.t += dt;
      pk.x += pk.vx * dt;
      pk.y += pk.vy * dt;
      pk.vx *= Math.pow(0.88, dt * 60);
      pk.vy *= Math.pow(0.88, dt * 60);
      const dx = p.x - pk.x, dy = p.y - pk.y;
      const d2 = dx * dx + dy * dy;
      const isChest = pk.kind === 'chest' || pk.kind === 'bigchest';
      // BOSS モードのコインは、散らばるのが見えるように少し置いてから、どこにあっても飛んでくる（宝箱はその場で開くので、コインもそろえる）
      const rushPull = this.rush && pk.kind === 'coin';
      // 宝箱と原石が水晶柱の中に埋まって取れなくならないよう押し出す
      if (isChest || pk.kind === 'rough') this.hazards.collide(pk, 12);
      // 遠くに取り残したコイン・回復などは消す（エンドレスで溜まり続けないように）
      if (!isChest && !rushPull && pk.kind !== 'rough' && pk.kind !== 'xp' && d2 > farItem2) continue;
      // ペクトライトのしずくは、出たところが見えるように少し長く地面に残してから吸い寄せる
      // 上位工房「宝箱の自動回収」：落ちたところが見えるように少し置いてから、どこにあっても飛んでくる
      if (isChest ? autoChest && pk.t > 0.8 : rushPull ? pk.t > 0.6 : pk.t > (pk.kind === 'dew' ? 0.7 : 0.25) && (d2 < (pk.kind === 'dew' ? dewR2 : mR2) || pk.vac)) {
        pk.vac = true;
        const d = Math.sqrt(d2) || 1;
        pk.sp = (pk.sp || 120) + 900 * dt;
        pk.x += (dx / d) * pk.sp * dt;
        pk.y += (dy / d) * pk.sp * dt;
      }
      if (d2 < (p.r + (isChest ? 16 : 10)) ** 2) {
        // 拾った印（同じコマで落ちた経験値を、もう拾った石にまとめて消さないように。dropXp）
        pk.vac = true;
        this.collect(pk);
        continue;
      }
      list[keep++] = pk;
    }
    list.length = keep;
  }

  collect(pk) {
    const p = this.player;
    switch (pk.kind) {
      case 'xp': {
        const v = pk.value * this.stats.growth * (this.feverT > 0 ? 2 : 1) * this.hazards.xpMul() * this.rookieXp();
        this.gainXp(v);
        audio.pickup();
        if (pk.value >= 20) this.fx.burst(p.x, p.y, '#ff9ec7', 6, 120, 0.4, 8);
        break;
      }
      case 'coin': {
        if (this.artSet.has('scale')) this.goldScale(); // 秘宝「黄金の天秤」
        const v = this.coinValue(pk.value);
        this.coins += v;
        audio.coin();
        this.hooks.coinPop();
        break;
      }
      case 'heart':
        this.heal(30, true); // 回復量は heal() が緑の数字で表示する（聖杯の 2 倍も効く）
        audio.heal();
        this.fx.burst(p.x, p.y, '#ff7ab8', 12, 150, 0.6, 12);
        break;
      case 'dew':
        this.heal(pk.value, true);
        audio.pickup();
        this.fx.burst(p.x, p.y, '#9fe6ff', 5, 90, 0.35, 7);
        break;
      case 'magnet':
        for (const q of this.pickups) if (q.kind === 'xp' || q.kind === 'coin') q.vac = true;
        this.sideBanner('MAGNET', 'item');
        audio.magnet();
        break;
      case 'rough': {
        const R = ROUGH[pk.value];
        this.roughGot[pk.value]++;
        audio.chestOpen();
        this.fx.burst(p.x, p.y, R.color, 14, 160, 0.6, 10);
        this.fx.text(p.x, p.y - 30, R.name + ' 入手', { size: 15, color: R.color, stroke: 'rgba(0,0,0,0.7)', life: 1.1 });
        break;
      }
      case 'bomb':
        this.jewelFlash();
        break;
      case 'clock':
        this.timeStopT = 6;
        this.sideBanner('TIME STOP', 'item');
        audio.timeStop();
        break;
      case 'chest':
      case 'bigchest':
        if (this.won() && !this.feint) { const big = pk.kind === 'bigchest'; this.clearCoins += this.chestCoins(big, this.chestCount(big)); break; }
        this.modalQueue.push({ type: 'chest', big: pk.kind === 'bigchest' });
        audio.chestOpen();
        break;
    }
  }

  // 始めたばかりの人（工房の強化がまだ 1 つもない）は、最初の 2 分だけ経験値を多めに（苦戦はしつつ、最初のレベルアップを早く）
  rookieXp() {
    if (this._rookie === undefined) this._rookie = !this.train && !this.rush && !this.chaos && SHOP.every((it) => !((this.plan || save).upgrades[it.id] || 0));
    return this._rookie && this.time < ROOKIE_T ? ROOKIE_XP : 1;
  }
  gainXp(v) {
    if (this.feint) return;
    this.xp += v;
    while (this.xp >= this.xpNext) {
      this.xp -= this.xpNext;
      this.addLevel();
    }
  }
  addLevel() {
    this.level++;
    this.xpNext = xpFor(this.level);
    if (this.won()) return; // ランが終わるので、レベルの数字だけ上げて選ぶ画面は出さない
    this.pendingLevels++;
    // CHAOS はレベルアップ 1 回で CHAOS 回選ぶ（pick 回目。演出は 1 回目だけ）
    if (this.chaos) for (let k = 1; k <= CHAOS; k++) this.modalQueue.push({ type: 'level', pick: k });
    else this.modalQueue.push({ type: 'level' });
    if (this.artSet.has('musicbox')) this.starfall(); // 秘宝「流星のオルゴール」
  }

  // 復活：画面が白く光り、画面内の敵を一掃する（白い光は撃破と復活だけ。アイテムには使わない）
  reviveFlash() {
    const p = this.player;
    this.fx.screenFlash(1);
    this.fx.shake(16);
    this.fx.ring(p.x, p.y, 10, this.viewR, 0.6, 'rainbow', 16);
    this.fx.confetti(p.x, p.y, 60, 500);
    audio.bomb(true);
    this.clearView();
  }
  // アイテムのボム：宝石が弾けて、かけらが飛び散る
  jewelFlash() {
    const p = this.player;
    this.clearView();
    gemBlast(this.fx, p.x, p.y, this.viewR);
    this.fx.shake(8);
    audio.gemBomb();
    this.sideBanner('JEWEL FLASH', 'item');
  }
  // 画面内の敵を一掃し、敵弾を消す
  clearView() {
    const p = this.player;
    for (const e of this.enemies) {
      if (!e.alive || e.prop) continue;
      // HP を共有する敵（奏者・白鷲・竜の頭など）は、持ち主の 1 体だけに当てる（当たった数だけ、割合ダメージが持ち主に重なってしまう）
      if (e.shareTo) continue;
      if (Math.abs(e.x - p.x) > this.viewW / 2 + 40 || Math.abs(e.y - p.y) > this.viewH / 2 + 40) continue;
      // fixed：ばらつきや画面外の半減を掛けない（掛けると、雑魚が HP 数 % で残る）
      if (e.boss) this.damage(e, e.maxHp * 0.05, { wid: null, fixed: true, pace: true });
      else this.damage(e, e.hp + 1, { wid: null, silent: true, fixed: true });
    }
    this.ebullets.length = 0;
    this.lasers.length = 0;
  }

  jackpot(x, y) {
    this.fx.text(x, y - 30, 'JACKPOT 777', { size: 26, rainbow: true, life: 1.2, crit: true });
    this.fx.confetti(x, y, 30, 300);
    for (let i = 0; i < 7; i++) this.dropPickup('coin', x, y, 7);
    audio.jackpot();
    this.fx.shake(5);
  }

  // ---------------------------------------------------------------- えらぶ
  // 進化に必要なチャームを持っているか（相方のないウェポンはいつでも）
  evoReady(w) { const c = WEAPONS[w.id].evo.with; return !c || this.hasPassive(c); }
  rollChoices() {
    const n = (this.stats.luck >= 1.3 ? 4 : 3) + this.stats.choice;
    const pool = [];
    const evos = [];
    for (const w of this.weapons) {
      if (!w.evolved && w.level >= WEAPON_MAX && this.evoReady(w)) evos.push({ type: 'evo', id: w.id });
      else if (!w.evolved && w.level < WEAPON_MAX && !this.banished.has(w.id)) pool.push({ type: 'wup', id: w.id, weight: 10 });
    }
    for (const p of this.passives) if (p.level < PASSIVES[p.id].max && !this.banished.has(p.id)) pool.push({ type: 'pup', id: p.id, weight: 7 });
    for (const w of this.weapons) {
      const c = this.limitBreakChoice(w);
      if (c) pool.push({ ...c, weight: 6 });
    }
    for (const p of this.passives) if (this.charmLbOk(p)) pool.push({ type: 'plb', id: p.id, weight: 6 });
    if (!this.stone && this.weapons.length < MAX_WEAPONS) for (const id of WEAPON_IDS) if (!this.getWeapon(id) && !this.banished.has(id)) pool.push({ type: 'wnew', id, weight: 5 });
    if (this.passives.length < MAX_CHARMS) for (const id of PASSIVE_IDS) if (!this.getPassive(id) && !this.banished.has(id) && !this.spent.has(id)) {
      // しんかに ひつようなら でやすく
      const need = this.weapons.some((w) => WEAPONS[w.id].evo.with === id && !w.evolved);
      pool.push({ type: 'pnew', id, weight: need ? 9 : 4 });
    }
    const out = evos.slice(0, n);
    const avail = pool.slice();
    while (out.length < n && avail.length) {
      const c = weightedPick(avail, (x) => x.weight);
      avail.splice(avail.indexOf(c), 1);
      out.push(c);
    }
    // ラッキー ×2
    for (const c of out) {
      if (c.type === 'wup') {
        const w = this.getWeapon(c.id);
        if (w.level + 2 <= WEAPON_MAX && chance(0.12 * this.stats.luck)) c.double = true;
      } else if (c.type === 'pup') {
        const p = this.getPassive(c.id);
        if (p.level + 2 <= PASSIVES[c.id].max && chance(0.12 * this.stats.luck)) c.double = true;
      }
    }
    if (!out.length) {
      out.push({ type: 'coins', value: 50 }, { type: 'heal' });
    } else {
      out.push({ type: 'heal25' }); // 常に選べる「HP 25% 回復」
    }
    return out;
  }

  // 候補のレア度（カードの色）。ui.js のカードとオートコレクトで共通
  choiceRar(c) {
    if (c.type === 'evo') return 'UR';
    if (c.type === 'wnew') return this.hasPassive(WEAPONS[c.id].evo.with) ? 'SR' : 'R';
    if (c.type === 'wup') return c.double ? 'SSR' : this.getWeapon(c.id).level + 1 >= WEAPON_MAX ? 'SR' : 'N';
    if (c.type === 'pnew') return this.weapons.some((w) => !w.evolved && WEAPONS[w.id].evo.with === c.id) ? 'UR' : 'R';
    if (c.type === 'pup') return c.double ? 'SSR' : 'N';
    if (c.type === 'lb' || c.type === 'plb') return 'R';
    return 'N';
  }
  // オートコレクトが使えて ON か（トレーニングは対象外）
  get autoOn() { return this.autoPick && this.stats.autoPick > 0 && !this.train; }
  // オートコレクトの選び方：レア度のいちばん高い候補。同じ色なら無作為。HP 25% 回復は選ばない
  autoChoice(cs) {
    const RANK = { UR: 5, SSR: 4, SR: 3, R: 2, N: 1 };
    const ok = cs.filter((c) => c.type !== 'heal25');
    if (!ok.length) return cs[0];
    const top = Math.max(...ok.map((c) => RANK[this.choiceRar(c)]));
    const best = ok.filter((c) => RANK[this.choiceRar(c)] === top);
    return best[Math.floor(Math.random() * best.length)];
  }

  // リミットブレイク：Lv8 の武器の小さな強化を 1 つ選ぶ。
  // 未進化の武器には、もう進化できないとき（進化用のチャームがなく、チャーム枠が埋まっているか、そのチャームを外した）だけ出す
  // free：トレーニング用（進化できるかどうかを見ずに選ぶ）
  limitBreakChoice(w, free) {
    const def = WEAPONS[w.id];
    if (w.level < WEAPON_MAX || this.banished.has(w.id)) return null;
    if (!w.evolved && !free) {
      const partner = def.evo.with;
      // 進化できる
      if (this.evoReady(w)) return null;
      // まだ進化用のチャームを取れる（BOSS モードは新しいチャームが出ないので、空き枠があっても取れない）
      if (!this.rush && this.passives.length < MAX_CHARMS && !this.banished.has(partner)) return null;
    }
    const lb = w.lb || {};
    const has = (n) => [].concat(n).some((k) => def.base[k] !== undefined);
    const skip = w.evolved ? [...(def.evo.lbSkip || [])] : [];
    if (this.stats.area * (1 + (lb.area || 0)) >= AREA_CAP) skip.push('area'); // 攻撃範囲が上限に届いていれば出さない
    if (w.s && shotFull(w.id, w.s.speed)) skip.push('speed'); // 弾の速さが上限に届いていれば出さない
    if (w.s && cdFull(w.id, w.evolved, w.s.cd)) skip.push('cd'); // 撃つ間隔が下限に届いていれば出さない
    const opts = LIMIT_BREAK.filter((o) => (!o.need || has(o.need)) && (!o.max || (lb[o.k] || 0) < o.max) && (!o.cap || (lb[o.k] || 0) < o.cap) && !skip.includes(o.k));
    if (!opts.length) return null;
    const o = weightedPick(opts, (x) => x.w);
    return { type: 'lb', id: w.id, stat: LIMIT_BREAK.indexOf(o) };
  }

  // チャームのリミットブレイク（上位工房）：最大レベルのチャームに、charmLbMax 回まで（ネフライトは 3、ほかは 5）
  charmLbOk(p) {
    return this.stats.charmLb > 0 && p.level >= PASSIVES[p.id].max && (p.lbN || 0) < charmLbMax(p.id) && !this.banished.has(p.id);
  }

  applyChoice(c) {
    let evolved = null;
    if (this.curModal) this.curModal.applied = true; // 途中保存で、反映済みのレベルアップ・宝箱をもう一度開かないように
    if (c.type === 'wnew') this.addWeapon(c.id);
    else if (c.type === 'wup') {
      const w = this.getWeapon(c.id);
      w.level = Math.min(WEAPON_MAX, w.level + (c.double ? 2 : 1));
    } else if (c.type === 'pnew') this.addPassive(c.id);
    else if (c.type === 'pup') {
      const p = this.getPassive(c.id);
      p.level = Math.min(PASSIVES[c.id].max, p.level + (c.double ? 2 : 1));
    } else if (c.type === 'evo') {
      const w = this.getWeapon(c.id);
      w.evolved = true;
      w.t = 0;
      if (w.cur) w.cur.t = 0;
      this.evolvedCount++;
      if (!w.live) save.seen.evos[c.id] = true;
      evolved = w;
    } else if (c.type === 'lb') {
      const w = this.getWeapon(c.id);
      const o = LIMIT_BREAK[c.stat];
      w.lb = w.lb || {};
      // 上位工房「リミットブレイク強化」で強化量が増える（弾数は整数のまま）。クールダウン短縮は cap まで（1 を超えると火力の見積もりが壊れる）
      w.lb[o.k] = Math.min(o.cap ?? Infinity, (w.lb[o.k] || 0) + (o.k === 'amount' ? o.v : o.v * (1 + this.stats.lbUp)));
      w.lbN = (w.lbN || 0) + 1;
    } else if (c.type === 'plb') {
      const p = this.getPassive(c.id);
      p.lbN = (p.lbN || 0) + 1;
    } else if (c.type === 'coins') {
      this.coins += Math.round(c.value * this.stats.greed);
    } else if (c.type === 'heal') {
      this.heal(this.player.maxHp, true);
    } else if (c.type === 'heal25') {
      this.heal(this.player.maxHp * 0.25, true);
    }
    this.computeStats();
    return evolved;
  }

  // たからばこの なかみ
  // 宝箱から出る強化の数（幸運で増える。上位工房「ボスの宝箱」「宝箱の中身」）と、中のコイン
  chestCount(big) {
    const r = Math.random() / this.stats.luck;
    return (big ? (r < 0.3 || this.stats.bossChest ? 5 : 3) : r < 0.05 ? 5 : r < 0.3 ? 3 : 1) + this.stats.chestPlus;
  }
  chestCoins(big, n) {
    return Math.round((big ? rand(150, 400) : rand(30, 120)) * n * this.stats.greed);
  }
  // plus：追加の枠（BOSS モード）。中のコインは追加の枠には付けない
  // exact：中身の数を決めて開ける（お通しの竜の金の宝箱）
  rollChest(big, plus = 0, exact = 0) {
    const base = exact || this.chestCount(big);
    // CHAOS は中身の数を CHAOS 倍（コインは増やさない）
    const n = (base + plus) * (this.chaos ? CHAOS : 1);
    const items = [];
    for (let i = 0; i < n; i++) {
      // しんか ゆうせん
      const evo = this.weapons.find((w) => !w.evolved && w.level >= WEAPON_MAX && this.evoReady(w));
      let c;
      if (evo) c = { type: 'evo', id: evo.id };
      else {
        const pool = [];
        for (const w of this.weapons) if (!w.evolved && w.level < WEAPON_MAX && !this.banished.has(w.id)) pool.push({ type: 'wup', id: w.id });
        for (const p of this.passives) if (p.level < PASSIVES[p.id].max && !this.banished.has(p.id)) pool.push({ type: 'pup', id: p.id });
        if (!pool.length) {
          for (const w of this.weapons) { const lb = this.limitBreakChoice(w); if (lb) pool.push(lb); }
          for (const p of this.passives) if (this.charmLbOk(p)) pool.push({ type: 'plb', id: p.id });
        }
        c = pool.length ? pick(pool) : { type: 'coins', value: 100 };
      }
      items.push(c);
      this.applyChoice(c);
    }
    const coins = this.chestCoins(big, base);
    this.coins += coins;
    return { items, coins, n };
  }

  // ---------------------------------------------------------------- モーダル
  openModal() {
    const m = this.modalQueue.shift();
    if (!m) return;
    this.state = 'modal';
    this.curModal = m;
    this.input.x = this.input.y = 0;
    // quiet：画面を出さずに済ませた（オートコレクト）ので、閉じたあとの無敵時間を付けない
    const done = (quiet) => {
      if (this.state === 'over') return;
      this.state = 'play';
      this.curModal = null;
      if (!quiet) this.player.iT = Math.max(this.player.iT, 0.6);
      if (this.pendingClear) this.finishClear();
    };
    if (m.type === 'level') {
      const first = !(m.pick > 1);
      if (first) this.pendingLevels = Math.max(0, this.pendingLevels - 1);
      const p = this.player;
      // もう えらぶものが ないときは じゃましない
      const cs = this.rollChoices();
      if (cs.every((c) => c.type === 'coins' || c.type === 'heal')) {
        if (!first) { this.state = 'play'; this.curModal = null; return; }
        const v = Math.round(30 * this.stats.greed);
        this.coins += v;
        this.heal(20, true);
        this.fx.ring(p.x, p.y, 10, 90, 0.4, 'rainbow', 6);
        this.fx.text(p.x, p.y - 34, `LEVEL UP +${v} COIN`, { size: 15, rainbow: true, stroke: 'rgba(0,0,0,0.7)', life: 0.9 });
        audio.coin();
        this.state = 'play';
        return;
      }
      if (first) {
        this.fx.ring(p.x, p.y, 10, 120, 0.5, 'rainbow', 8);
        this.fx.confetti(p.x, p.y, 20, 250);
        audio.levelUp();
      }
      this.hooks.levelUp(this, done);
    } else if (m.type === 'artifact') {
      audio.chestOpen();
      this.hooks.artifact(this, done);
    } else if (m.type === 'chest') {
      this.hooks.chest(this, m.big, done, m.plus || 0);
    } else if (m.type === 'rushWarp') {
      if (this.hooks.rushWarp) this.hooks.rushWarp(this, m, done);
      else done();
    }
  }

  // クリア時（最終ボス撃破後。ENDLESS 以外）：拾い損ねたアイテムをすべて回収する。
  // 原石・コイン・経験値はそのまま入れ、宝箱は中のコインだけ足す（ランが終わるので強化は使わない）。
  // 経験値はレベルだけ上げる（レベルアップの画面は出さない）
  sweepPickups() {
    for (const pk of this.pickups) {
      if (pk.kind === 'rough') this.roughGot[pk.value]++;
      else if (pk.kind === 'coin') this.coins += this.coinValue(pk.value);
      else if (pk.kind === 'chest' || pk.kind === 'bigchest') { const big = pk.kind === 'bigchest'; this.coins += this.chestCoins(big, this.chestCount(big)); }
      else if (pk.kind === 'xp') {
        this.xp += pk.value * this.stats.growth * (this.feverT > 0 ? 2 : 1) * this.hazards.xpMul();
        while (this.xp >= this.xpNext) { this.xp -= this.xpNext; this.level++; this.xpNext = xpFor(this.level); }
      }
    }
    this.pickups.length = 0;
  }

  finishClear() {
    if (this.state === 'over') return;
    this.pendingClear = false;
    this.sweepPickups();
    this.state = 'over';
    audio.stopBgm();
    this.hooks.gameOver(this.results(), true);
  }

  // ---------------------------------------------------------------- 中断からの再開
  // アプリが落ちても続きから遊べるように、ランの状態を保存する（main.js の途中保存でセーブに書く）。
  // 雑魚・弾・アイテムは保存せず、装備・レベル・時間・生きているボスなどだけを戻す
  snapshot() {
    const p = this.player;
    // 開いている画面は、中身をまだ反映していないときだけ残す（宝箱の結果画面や進化演出の途中で落ちても二重にもらえないように）
    // （BOSS モードの開始時のまとめの画面は、中身を反映し終えているので残さない）
    const modals = [...(this.state === 'modal' && this.curModal && !this.curModal.applied ? [this.curModal] : []), ...this.modalQueue].filter((m) => m.type !== 'rushWarp');
    return {
      v: 1, time: this.time, clock: this.clock, ...(this.hazards.gm && this.hazards.gm.save ? { gm: this.hazards.gm.save(this.hazards) } : {}), level: this.level, xp: this.xp, kills: this.kills, coins: this.coins, totalDmg: this.totalDmg,
      dmgBy: { ...this.dmgBy }, killsByType: { ...this.killsByType }, maxCombo: this.maxCombo, combo: this.comboT > 0 ? this.combo : 0,
      feverGauge: this.feverGauge, feverNeed: this.feverNeed, fevers: this.fevers, evolvedCount: this.evolvedCount, bosses: this.bosses, miracles: this.miracles,
      weapons: this.weapons.map((w) => ({ id: w.id, level: w.level, evolved: w.evolved, lb: w.lb, lbN: w.lbN, ...(w.live ? { bag: stoneBag(w) } : {}) })),
      passives: this.passives.map((x) => ({ id: x.id, level: x.level, lbN: x.lbN })),
      arts: [...this.arts], revives: this.revives, revBuff: this.revBuff, rerolls: this.rerolls, skips: this.skips, banishes: this.banishes, banished: [...this.banished], spent: [...this.spent], autoPick: this.autoPick,
      roughGot: { ...this.roughGot }, gearGot: this.gearGot.map((x) => ({ ...x })), gearWin: this.gearWin, ...(this.whelp ? { whelpDmg: this.whelp.dmg } : {}), healedTotal: this.healedTotal, moved: this.moved, charmed: this.charmed || 0, milestoneIdx: this.milestoneIdx,
      hp: p.hp, modals: modals.map((m) => ({ type: m.type, big: !!m.big, ...(m.plus ? { plus: m.plus } : {}), ...(m.pick ? { pick: m.pick } : {}) })),
      nextEndlessBoss: this.nextEndlessBoss, nextEndlessEvent: this.nextEndlessEvent, lodestoneNext: this.lodestoneNext, hopeNext: this.hopeNext,
      endlessBoss: this.endlessBoss || null, cleared: this.cleared, hurt: this.hurt, rushKills: this.rushKills, rushNextT: this.rushNextT, rushFrom: this.rushFrom, rushDone: this.rushDone, rushSkip: this.rushSkip, rushSlow: this.rushSlow, finalT: this.finalT, finalPace: this.finalPace,
      bossList: this.enemies.filter((e) => e.alive && e.boss && e.ai !== 'piper' && !e.shareTo).map((e) => ({ type: e.type, hp: e.hp, maxHp: e.maxHp, artChest: !!e.artChest, breakNeed: e.breakNeed || 1, breakLock: e.breakLock || 0, woke: !!e.azWoke, ...(e.hitOn ? { open: e.openT, raw: e.raw || 0 } : {}) })),
    };
  }
  restore(s) {
    const S = ['level', 'xp', 'kills', 'coins', 'totalDmg', 'maxCombo', 'feverGauge', 'feverNeed', 'fevers', 'evolvedCount', 'bosses', 'miracles', 'revBuff', 'rerolls', 'skips', 'banishes',
      'healedTotal', 'moved', 'charmed', 'milestoneIdx', 'nextEndlessBoss', 'nextEndlessEvent', 'lodestoneNext', 'hopeNext', 'endlessBoss', 'hurt', 'rushKills', 'rushNextT', 'rushFrom', 'rushDone', 'rushSkip', 'rushSlow', 'finalT', 'finalPace', 'autoPick', 'gearWin'];
    this.weapons = [];
    for (const x of s.weapons) {
      const w = this.addWeapon(x.id);
      w.level = x.level; w.evolved = x.evolved; if (x.lb) w.lb = x.lb; if (x.lbN) w.lbN = x.lbN;
      if (w.live) stoneInit(w, x.bag);
    }
    this.passives = s.passives.map((x) => ({ id: x.id, level: x.level, ...(x.lbN ? { lbN: x.lbN } : {}) }));
    for (const id of s.arts) this.addArtifact(id, true);
    for (const k of S) if (s[k] !== undefined) this[k] = s[k];
    if (s.rushDone === undefined) this.rushDone = this.rushKills;
    if (this.whelp && s.whelpDmg) this.whelp.dmg = s.whelpDmg;
    // カウントダウンのステージは、画面の時計と実際の秒数がずれている（生存時間は実際の秒数）
    if (this.stage.count && s.clock > 0) this.clock = s.clock;
    if (s.gm && this.hazards.gm && this.hazards.gm.load) this.hazards.gm.load(this.hazards, s.gm);
    this.revives = s.revives;
    this.cleared = !!s.cleared; // ENDLESS で最終ボスを倒した後の再開
    this.xpNext = xpFor(this.level);
    this.dmgBy = { ...this.dmgBy, ...s.dmgBy };
    this.killsByType = { ...s.killsByType };
    this.roughGot = { ...this.roughGot, ...s.roughGot };
    this.gearGot = (s.gearGot || []).map((x) => ({ ...x }));
    this.banished = new Set(s.banished);
    this.spent = new Set(s.spent || []);
    // コンボ：再開した直後は雑魚がいないので、つなぎの猶予を長めにとる
    if (s.combo > 0) { this.combo = s.combo; this.comboT = 6; }
    this.computeStats();
    this.player.hp = Math.max(1, Math.min(this.player.maxHp, s.hp));
    this.player.iT = 2;
    const p = this.player;
    // 最終ボス連戦：いま戦っているボスのもとのステージ
    if (this.rush) { const cur = this.rushOrder[this.rushKills % this.rushOrder.length]; this.rushHome = cur && cur.home ? STAGE_BY_ID[cur.home] : null; }
    for (const b of s.bossList || []) {
      const a = -Math.PI / 2 + rand(-0.5, 0.5);
      const e = this.spawnEnemy(b.type, p.x + Math.cos(a) * this.viewR * 0.8, p.y + Math.sin(a) * this.viewR * 0.8);
      e.maxHp = b.maxHp; e.hp = b.hp; e.artChest = b.artChest; e.breakNeed = b.breakNeed; e.breakLock = b.breakLock || 0; if (b.open >= 0) { e.hitOn = true; e.openT = b.open; e.raw = b.raw || 0; } e.atkT = 2; e.atk2 = 5;
      // BOSS モード：攻撃力の時間の伸び（rushDirector と同じ）。周回の倍率は spawnEnemy で掛かる
      const rev = this.rush && this.rushOrder.find((o) => o.enemy === b.type);
      if (rev) e.dmg *= 1 + Math.min(rev.t / TIME_SCALE, 900) / 600;
      // アザトースは目覚めた後から（奏者は眠りの間だけ、作り直す）。攻撃のタイマーも目覚めたときと同じ値にする
      if (b.woke) { e.azWoke = true; e.azInit = true; e.charging = true; e.azT = 2; e.az2 = 3.5; e.azPat = 0; }
      this.boss = e;
      if (ENEMIES[b.type].duel) { resumeDuel(this, e); if (this.rush && this.stage.finale) this.hooks.rushArt(this.rushKills); }
    }
    if (this.boss) {
      this.hooks.bossBar(this.boss);
      const bs = this.rushHome || this.stage;
      if (bs.keepBgm) audio.playBgm(this.boss.azWoke ? 'azathoth' : bs.bgm);
      else audio.playBgm(this.bossBgm(this.boss.type, bs));
    }
    this.modalQueue = []; // 開始時の初期強化の分は、保存したモーダルに含まれている
    for (const m of s.modals || []) this.modalQueue.push(m);
    // レベルアップ画面の「LV n」の表示用（CHAOS は 1 回のレベルアップで何度も選ぶので、1 回目の画面だけ数える）
    this.pendingLevels = this.modalQueue.filter((m) => m.type === 'level' && !(m.pick > 1)).length;
  }

  pause() {
    if (this.state !== 'play') return false;
    this.state = 'paused';
    this.input.x = this.input.y = 0;
    return true;
  }
  resume() {
    if (this.state === 'paused') this.state = 'play';
  }

  results() {
    return {
      // カウントダウンのステージの時間は、実際にかかった秒数（倒したらその時刻）
      time: (this.stage.count ? this.wonAt || this.clock : this.time) - this.t0, ...(this.stage.count && !this.rush ? { boxes: this.hazards.s.opens } : {}), kills: this.kills, level: this.level, coins: this.coins + this.clearCoins, damage: this.totalDmg,
      roughGot: { ...this.roughGot }, gear: this.gearGot.map((x) => ({ ...x })), gearWin: this.gearWin, hyper: this.hyper, hurry: this.hurry, chaos: this.chaos, intended: this.intended, bossOnly: this.bossOnly, stgMode: this.stgMode, arts: [...this.arts], healed: this.healedTotal, moved: this.moved, maxCombo: this.maxCombo, fevers: this.fevers, evolved: this.evolvedCount, bosses: this.bosses,
      miracles: this.miracles, weaponCount: this.weapons.length, cleared: this.cleared, dmgBy: { ...this.dmgBy }, ...(this.whelp ? { whelp: { lv: this.whelp.lv, dmg: this.whelp.dmg } } : {}), ...(this.call ? { call: this.call } : {}),
      weapons: this.weapons.map((w) => ({ id: w.id, level: w.level, evolved: w.evolved })),
      passives: this.passives.map((p) => ({ id: p.id, level: p.level })),
      timeline: this.timeline, bossLog: this.bossLog,
      charId: this.charId, killsByType: { ...this.killsByType }, endless: this.endless,
      stageId: this.stage.id, heat: this.heat, charmed: this.charmed || 0, dmgTaken: this.dmgTaken, hurt: Math.round(this.hurt),
      // BOSS モード：倒したボスの数と周回数、選んだ武器とチャーム（RETRY と再開に使う）
      finalT: this.finalT, finalPace: this.finalPace,
      rush: this.rush ? { kills: this.rushDone, from: this.rushFrom, skip: this.rushSkip, laps: Math.floor(this.rushDone / this.rushOrder.length), per: this.rushOrder.length, w: this.rush.w || [], p: this.rush.p || [] } : null,
    };
  }

  // ---------------------------------------------------------------- てきさがし
  nearestEnemies(x, y, n, maxD, exclude) {
    const m2 = maxD * maxD;
    // いちばん近い 1 体（追いかける弾などが 1 コマに何度も呼ぶ）
    if (n === 1) {
      let best = null, bd = 0;
      for (const e of this.enemies) {
        if (!e.alive || e.prop || (exclude && exclude.has(bodyOf(e)))) continue;
        const d = (e.x - x) ** 2 + (e.y - y) ** 2;
        if (!(d > m2) && (!best || d < bd)) { best = e; bd = d; }
      }
      return best ? [best] : [];
    }
    const out = [];
    const ds = [];
    for (const e of this.enemies) {
      if (!e.alive || e.prop || (exclude && exclude.has(bodyOf(e)))) continue;
      const d = (e.x - x) ** 2 + (e.y - y) ** 2;
      if (d > m2) continue;
      if (out.length < n) {
        out.push(e); ds.push(d);
      } else {
        let wi = 0;
        for (let i = 1; i < ds.length; i++) if (ds[i] > ds[wi]) wi = i;
        if (d < ds[wi]) { out[wi] = e; ds[wi] = d; }
      }
    }
    // ちかい じゅん
    const idx = out.map((_, i) => i).sort((a, b) => ds[a] - ds[b]);
    return idx.map((i) => out[i]);
  }
  strongestEnemies(x, y, n, maxD) {
    const m2 = maxD * maxD;
    const c = this.enemies.filter((e) => e.alive && !e.prop && (e.x - x) ** 2 + (e.y - y) ** 2 < m2);
    c.sort((a, b) => b.hp - a.hp);
    return c.slice(0, n);
  }
  // ステージ st のランで使う敵の絵（render.js の warmEnemySprites で先に描く。出てくる順に、雑魚 → ライトクリスタル → ボスと連れ（ズメイの落ちる首のように、敵ではない絵だけの連れもある） → 大きいエリート）
  // 竜の最終ボス連戦は、絵が 1 体ごとに大きいので、k 体目（0 から）とその次の分だけ（hooks.rushArt で入れ替えていく）
  static warmList(st, k = 0) {
    const mobs = [...new Set((st.waves || []).flatMap((w) => w[1]))].filter((id) => ENEMIES[id]);
    const mob = (id, k) => { const d = ENEMIES[id], spr = d.sprite || id; return [spr, Math.round(d.r * k), d.tint || (st.tint && !d.ai && !d.prop ? TINT(id, st.tint) : null), 2]; };
    const all = [...new Set(st.events.filter((e) => e.type === 'boss').map((e) => e.enemy))], bosses = st.finale && ENEMIES[all[0]].duel ? [all[k % all.length], all[(k + 1) % all.length]] : all;
    const elites = [...new Set(st.events.filter((e) => e.type === 'elite').map((e) => e.enemy))].filter((id) => ENEMIES[id]);
    return [...mobs.map((id) => mob(id, 1)), mob('crystal', 1), ...bosses.flatMap((id) => (id === 'ouroboros' ? Array.from({ length: SERPENT_WARM }, (_, i) => () => warmSerpent(i)) : [id, ...(BOSS_MATES[id] || [])].map((m) => { const d = ENEMIES[m] || { r: ENEMIES[id].r }; return [d.sprite || m, d.r, d.tint || null]; }))), ...elites.map((id) => mob(id, 1.5))];
  }
  // 敵を描く順。節のつながったワームは、尾から頭へ描く（出てきた順だと、節が頭の口に重なる）
  drawOrder() {
    if (!this.enemies.some((e) => e.segs && !e.ob)) return this.enemies;
    const heads = this.enemies.filter((e) => e.segs && !e.ob);
    return [...this.enemies.filter((e) => !heads.includes(e) && !(e.segment && heads.includes(e.parent))), ...heads.flatMap((h) => [...h.segs.filter((s) => s.alive).reverse(), h])];
  }
  inView(e, pad = 0) {
    const p = this.cam || this.player;
    return Math.abs(e.x - p.x) < this.viewW / 2 + pad && Math.abs(e.y - p.y) < this.viewH / 2 + pad;
  }
  randomEnemyInView() {
    const es = this.enemies;
    if (!es.length) return null;
    for (let k = 0; k < 16; k++) {
      const e = es[Math.floor(Math.random() * es.length)];
      if (e.alive && !e.prop && this.inView(e, -10)) return e;
    }
    return this.nearestEnemies(this.player.x, this.player.y, 1, this.viewR)[0] || null;
  }
  randomEnemyNear(x, y, R) {
    const es = this.enemies;
    if (!es.length) return null;
    const R2 = R * R;
    for (let k = 0; k < 16; k++) {
      const e = es[Math.floor(Math.random() * es.length)];
      if (e.alive && !e.prop && (e.x - x) ** 2 + (e.y - y) ** 2 < R2) return e;
    }
    return this.nearestEnemies(x, y, 1, R)[0] || null;
  }

  // ---------------------------------------------------------------- テスト用 ボット
  botInput() {
    const p = this.player;
    let fx = 0, fy = 0;
    for (const e of this.enemies) {
      if (!e.alive || e.prop) continue;
      const dx = p.x - e.x, dy = p.y - e.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 200 * 200) continue;
      const w = (e.boss ? 2 : 1) / (d2 + 50);
      fx += dx * w; fy += dy * w;
    }
    for (const b of this.ebullets) {
      const dx = p.x - b.x, dy = p.y - b.y;
      const d2 = dx * dx + dy * dy;
      if (d2 > 120 * 120) continue;
      fx += dx * 3 / (d2 + 30); fy += dy * 3 / (d2 + 30);
    }
    // 予告円・レーザー・溶岩を避ける
    for (const w of this.warns) {
      const dx = p.x - w.x, dy = p.y - w.y, d = Math.hypot(dx, dy) || 1;
      if (d < w.r + 40) { fx += (dx / d) * 0.2; fy += (dy / d) * 0.2; }
    }
    for (const L of this.lasers) {
      const o = L.owner;
      if (!o) continue;
      const ax = Math.cos(L.a), ay = Math.sin(L.a);
      const t = (p.x - o.x) * ax + (p.y - o.y) * ay;
      if (t < 0 || t > (L.cut ?? L.len)) continue;
      const nx = p.x - (o.x + ax * t), ny = p.y - (o.y + ay * t), d = Math.hypot(nx, ny) || 1;
      if (d < 70) { fx += (nx / d) * 0.25 + ay * Math.sign(L.va || 1) * 0.1; fy += (ny / d) * 0.25 - ax * Math.sign(L.va || 1) * 0.1; }
    }
    const hv = this.duel ? duelAvoid(this, p) : this.hazards.botAvoid(p);
    if (hv) { fx += hv[0]; fy += hv[1]; }
    if (this.hazards.kind === 'lava') {
      for (const o of this.hazards.around(p.x, p.y, this._bl || (this._bl = []))) {
        const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1;
        if (d < o.r + 30) { fx += (dx / d) * 0.15; fy += (dy / d) * 0.15; }
      }
    }
    // ボスとはブレイクがたまる距離（体の縁から 90 ほど）を保って戦う（ダウン中は近づく）
    const bs = this.boss && this.boss.alive ? this.boss : null;
    if (bs) {
      const dx = bs.x - p.x, dy = bs.y - p.y, d = Math.hypot(dx, dy) || 1;
      const k = ((d - (bs.r + (bs.breakT > 0 ? 40 : 90))) / 200) * 0.03;
      fx += (dx / d) * k; fy += (dy / d) * k;
    }
    // アイテムに ちかづく（安全なときは遠くまで拾いに行く）
    const danger0 = Math.hypot(fx, fy);
    let best = null, bd = (danger0 < 0.012 ? 420 : 250) ** 2;
    for (const pk of this.pickups) {
      const d = (pk.x - p.x) ** 2 + (pk.y - p.y) ** 2;
      if (d < bd) { bd = d; best = pk; }
    }
    const danger = danger0;
    if (best) {
      const d = Math.sqrt(bd) || 1;
      const k = danger < 0.01 ? 1 : danger < 0.03 ? 0.4 : 0.1;
      const dn = danger || 1;
      fx = (fx / dn) * (1 - k) + ((best.x - p.x) / d) * k;
      fy = (fy / dn) * (1 - k) + ((best.y - p.y) / d) * k;
    }
    // ぐるぐる まわる
    this.botAng = (this.botAng || 0) + 0.01;
    fx += Math.cos(this.botAng) * 0.004;
    fy += Math.sin(this.botAng) * 0.004;
    const l = Math.hypot(fx, fy) || 1;
    this.input.x = fx / l;
    this.input.y = fy / l;
  }

  // ---------------------------------------------------------------- えがく
  render() {
    const ctx = this.ctx;
    if (this.duel && this.duel.show) { this.duel.show.draw(ctx); return; }
    const p = this.player;
    const z = this.zoom * this.dpr * (this.camK || 1), cam = this.cam || p;
    const camX = cam.x + this.fx.shakeX, camY = cam.y + this.fx.shakeY;
    ctx.setTransform(z, 0, 0, z, this.canvas.width / 2 - camX * z, this.canvas.height / 2 - camY * z);
    const L = camX - this.viewW / 2, T = camY - this.viewH / 2;
    this.fx.view = { x: camX, y: camY, w: this.viewW / 2, h: this.viewH / 2, z, ex: this.canvas.width / 2 - camX * z, ey: this.canvas.height / 2 - camY * z };

    // はいけい
    if (!this.bgPattern) this.bgPattern = ctx.createPattern(backgroundTile(this.stage.pal), 'repeat');
    ctx.fillStyle = this.bgPattern;
    ctx.fillRect(L - 2, T - 2, this.viewW + 4, this.viewH + 4);
    if (this.feverT > 0) {
      ctx.fillStyle = `hsla(${(this.clock * 120) % 360},100%,60%,0.06)`;
      ctx.fillRect(L - 2, T - 2, this.viewW + 4, this.viewH + 4);
    }

    if (this.stoneFx) this.drawStoneBack(ctx);

    // じめん
    this.hazards.drawGround(ctx);
    if (this.duel) drawDuelFloor(this, ctx);
    const TH = thinOf(this), thin = TH < 1;
    if (thin) veil(ctx, TH);
    for (const a of this.areas) if (this.inView(a, a.r)) drawArea(ctx, a, this.clock, this.fx.lite || this.fx.ultra);
    for (const w of this.drawn) if (w.id === 'angelite') LOGIC.angelite.draw(this, w, w.s, ctx);
    if (thin) veil(ctx);

    // アイテム（宝箱だけは自機の攻撃に埋もれないよう、あとで敵弾の下に描く）
    // ペクトライトのしずく：イルカの光（星形）と見分けやすいよう、丸い光で脈打たせる。
    // 数百個になるので、光だけを先にまとめて描く（合成の切り替えを 1 回で済ませる）
    let dews = false;
    for (const pk of this.pickups) {
      if (pk.kind !== 'dew' || !this.inView(pk, 30)) continue;
      if (!dews) { dews = true; ctx.globalCompositeOperation = 'lighter'; }
      ctx.globalAlpha = 0.55 + 0.25 * Math.sin(this.clock * 7 + pk.x * 0.05);
      ctx.drawImage(softSprite(K('#6fe0ff')), pk.x - 20, pk.y - 20 + Math.sin(this.clock * 5 + pk.x * 0.1) * 2, 40, 40);
    }
    if (dews) { ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    const drawPickup = (pk) => {
      const bob = Math.sin(this.clock * 5 + pk.x * 0.1) * 2;
      let spr;
      if (pk.kind === 'xp') spr = xpSprite(pk.value);
      else if (pk.kind === 'rough') spr = roughSprite(pk.value, ROUGH[pk.value].color, 13);
      else spr = itemSprite(pk.kind === 'coin' ? 'coin' : pk.kind);
      const L2 = spr.logical;
      if (pk.kind !== 'dew' && pk.kind !== 'xp' && pk.kind !== 'coin' && !this.ultraMode) {
        ctx.globalCompositeOperation = 'lighter';
        const st = starSprite(pk.kind === 'heart' ? '#ff7ab8' : pk.kind === 'rough' ? ROUGH[pk.value].color : '#ffe9a0');
        const s = 26 + Math.sin(this.clock * 6) * 4;
        ctx.drawImage(st, pk.x - s, pk.y - s + bob, s * 2, s * 2);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.drawImage(spr, pk.x - L2 / 2, pk.y - L2 / 2 + bob, L2, L2);
    };
    // 竜の登場の場面と、幕間の間は、落ちている物を描かない（経験値とコインは、場面の始めに自機へ集まる間だけ見せる）
    const scene = this.duel && (this.duel.cine || this.duel.cut);
    if (!scene || (this.duel.cine && this.duel.cine.t < 2.2)) for (const pk of this.pickups) if (pk.kind !== 'chest' && pk.kind !== 'bigchest' && this.inView(pk, 30)) drawPickup(pk);

    this.fx.drawBelow(ctx);
    this.hazards.drawObjects(ctx);

    // ぶき（うしろ）
    if (thin) veil(ctx, TH);
    for (const w of this.drawn) if (w.id === 'aquamarine') LOGIC.aquamarine.draw(this, w, w.s, ctx);

    for (const w of this.drawn) {
      if (w.id === 'sapphire') LOGIC.sapphire.draw(this, w, w.s, ctx);
      else if (w.id === 'opal') LOGIC.opal.draw(this, w, w.s, ctx);
      else if (w.id === 'moonstone') LOGIC.moonstone.draw(this, w, w.s, ctx);
      else if (w.id === 'obsidian') LOGIC.obsidian.draw(this, w, w.s, ctx);
      else if (w.id === 'pectolite') LOGIC.pectolite.draw(this, w, w.s, ctx);
      else if (w.id === 'amethyst') LOGIC.amethyst.draw(this, w, w.s, ctx);
    }

    // たま（炎は続けて何十個も並ぶので、合成の切り替えと変換をまとめる）
    const V = this.fx.view;
    let fire = false;
    const calm = () => { if (!fire) return; fire = false; ctx.setTransform(z, 0, 0, z, V.ex, V.ey); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };
    for (const pr of this.projs) {
      if (!this.inView(pr, 60)) continue;
      if (!pr.flame) calm();
      if (pr.fall) {
        // かげ
        const t = Math.min(1, pr.ft / pr.fall);
        ctx.fillStyle = `rgba(80,30,90,${0.15 + t * 0.2})`;
        ctx.beginPath();
        ctx.ellipse(pr.tx, pr.ty, 8 + t * 10, 4 + t * 4, 0, 0, TAU);
        ctx.fill();
      }
      if (pr.flame) {
        const t = pr.life / pr.max;
        if (!fire) { fire = true; ctx.globalCompositeOperation = 'lighter'; }
        const spr = softSprite(K(t > 0.6 ? '#ffb84a' : t > 0.3 ? '#ff6a3d' : '#d62d6a'));
        const s = pr.r * 0.9;
        ctx.globalAlpha = Math.min(1, t * 2.2) * (pr.fa || 1);
        // 進行方向に引き伸ばして、玉が途切れず炎の帯に見えるように
        const L = s + Math.hypot(pr.vx, pr.vy) * 0.09;
        const q = Math.atan2(pr.vy, pr.vx), cs = Math.cos(q) * z, sn = Math.sin(q) * z;
        ctx.setTransform(cs, sn, -sn, cs, pr.x * z + V.ex, pr.y * z + V.ey);
        ctx.drawImage(spr, -L, -s, L * 2, s * 2);
        if (t > 0.25) {
          // 芯（白飛びしない程度の明るいオレンジ）
          const c = pr.r * 0.5;
          ctx.globalAlpha = Math.min(0.85, (t - 0.25) * 2) * (pr.fa || 1);
          ctx.drawImage(softSprite(K('#ffcf6a')), -c, -c, c * 2, c * 2);
        }
        if (pr.petal && !this.ultraMode) { calm(); drawFlamePetal(ctx, pr, t); }
        continue;
      }
      if (pr.shot) drawShot(ctx, pr, this.clock, this.fx.lite || this.fx.ultra);
    }
    calm();
    if (thin) veil(ctx);

    this.fx.draw(ctx, this.clock);

    // 予告（ボスの円・ギミックの線と円）：自機の攻撃に埋もれないよう、攻撃の上・敵の下に描く
    for (const w of this.warns) {
      drawCircleWarn(ctx, w.x, w.y, w.r, Math.min(1, w.t / w.T), w.color);
    }
    this.hazards.drawWarns(ctx);
    if (this.duel && this.boss && this.boss.nd) dragonWarn(ctx, this.boss, this);

    // 敵と自機は攻撃エフェクトより上に描く（エフェクトが重なっても見失わないように）
    // てき
    for (const e of this.drawOrder()) {
      // air：空にいるボス（duel.js が、自機より上に描く）
      if (!e.alive || e.air || (!this.inView(e, e.r * 2) && !e.ob)) continue;
      // 1 本につながった蛇（体は頭の番でまとめて描く。節は状態の輪だけ）
      const snake = !!(e.ob || (e.segment && e.parent.ob));
      if (e.ob) drawOuroboros(ctx, this, e, GLOW_T, GLOW_BOSS);
      // 絵のコマ：羽ばたく敵は交互、渾沌は開いた穴の数（sprFrame）、ほかは攻撃の構えで 1
      const fr = e.sprFrame !== undefined ? e.sprFrame : FLAP.has(e.type) ? Math.floor(this.clock * 9 + e.anim) % 2 : (e.charging || e.fuse !== undefined) ? 1 : 0;
      const spr = snake ? null : spriteOf(e, fr);
      if (e.fade > 0) ctx.globalAlpha = Math.abs(e.fade - 0.25) * 3.5;
      // 構えている竜（nd）は、ゆっくり大きく息をする
      const sq = e.nd ? Math.sin(this.clock * 2.2) * 0.022 : Math.sin(this.clock * 9 + e.anim) * 0.06;
      if (!snake && (e.elite || e.boss || e.ai === 'thief')) {
        ctx.globalCompositeOperation = 'lighter';
        const g = starSprite(e.boss ? e.glow || '#ff3ddc' : '#ffd24a');
        const s = e.r * 2.4;
        ctx.drawImage(g, e.x - s, e.y - s, s * 2, s * 2);
        ctx.globalCompositeOperation = 'source-over';
      }
      if (e.windup > 0) {
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x + e.dvx * (e.boss ? 420 : 170), e.y + e.dvy * (e.boss ? 420 : 170));
        warnLine(ctx, '#ff3c64', 1, e.boss ? 1 : 0.6);
        ctx.globalAlpha = 1;
      }
      const kx = e.segment ? 1 : 1 + sq, ky = e.segment ? 1 : 1 - sq;
      // 斜めを向いたボスの絵（どれも左向き）は自機の方へ向ける（向きが変わるときは、紙を返すように素早く裏返す）
      const side = !!BOSS_ART[e.spr] && !e.segment;
      if (side) {
        const dx = this.player.x - e.x;
        if (Math.abs(dx) > e.r * 0.3 && !e.holdFace) e.faceTo = dx > 0 ? -1 : 1;
        e.face = (e.face ?? e.faceTo ?? 1) + ((e.faceTo ?? 1) - (e.face ?? 1)) * 0.3;
        ctx.save();
        ctx.translate(e.x, 0);
        ctx.scale(Math.abs(e.face) < 0.12 ? 0.12 : e.face, 1);
        ctx.translate(-e.x, 0);
      }
      if (!snake) putEnemy(ctx, spr, e.x, e.y, kx, ky);
      if (!snake && e.flash > 0) {
        // 当たった瞬間：同じ絵を光として重ね、明るくしてすぐ消す（絵柄は見えたまま）
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha *= Math.min(1, e.flash / GLOW_T) * (e.boss || e.segment ? GLOW_BOSS : 1);
        putEnemy(ctx, spr, e.x, e.y, kx, ky);
        ctx.globalCompositeOperation = 'source-over';
      }
      if (side) ctx.restore();
      ctx.globalAlpha = 1;
      if (e.breakT > 0) {
        // ブレイク中：頭の上を星が回る
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          const a = this.clock * 4 + (i / 3) * TAU;
          const sx = e.x + Math.cos(a) * e.r * 0.7, sy = e.y - e.r * 1.05 + Math.sin(a) * e.r * 0.22;
          ctx.drawImage(starSprite('#ffe39a'), sx - 12, sy - 12, 24, 24);
        }
        ctx.globalCompositeOperation = 'source-over';
      }
      if (e.charmT > 0) {
        ctx.strokeStyle = 'rgba(255,150,220,0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r * 1.2, 0, TAU);
        ctx.stroke();
      }
      if (e.fuse !== undefined) {
        ctx.beginPath();
        ctx.arc(e.x, e.y, 70 * (1 - e.fuse / 0.85), 0, TAU);
        warnLine(ctx, '#ff783c', 1, 0.6);
        ctx.globalAlpha = 1;
      }
      // 属性の状態異常：色の細い輪を 1 つだけ（画面がうるさくならないように）
      const st = e.burnT > 0 ? 'fire' : e.shockT > 0 ? 'thunder' : e.fearT > 0 ? 'dark' : e.wetT > 0 ? 'water' : e.parT > 0 ? 'grass' : e.blindT > 0 ? 'light' : e.chillT > 0 ? 'ice' : null;
      if (st && !(e.frozenT > 0)) {
        // 輪は描いておいた絵を貼る（属性の攻撃が広がると、画面じゅうの敵に付くため）
        let q = e._ring;
        const bz = this.zoom * this.dpr;
        if (!q || q.st !== st || q.r !== e.r || q.c.z !== bz) {
          const R = e.r * 1.12 + 2;
          q = e._ring = { st, r: e.r, c: bakedArt(`status:${st}:${e.r}`, R + 2, bz, (x) => { x.strokeStyle = ELEMENTS[st].color; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, R, 0, TAU); x.stroke(); }) };
        }
        const c = q.c;
        ctx.globalAlpha = 0.5 + 0.25 * Math.sin(this.clock * 10 + e.phase);
        ctx.drawImage(c, e.x - c.half, e.y - c.half, c.half * 2, c.half * 2);
        ctx.globalAlpha = 1;
      }
      // 凍った敵（黄金の波で金になって止まった敵は、氷を描かない）
      if (!e.boss && !e.segment && ((e.frozenT > 0 && !e.gold) || this.timeStopT > 0)) {
        ctx.fillStyle = 'rgba(150,230,255,0.35)';
        ctx.strokeStyle = 'rgba(220,250,255,0.9)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(e.x, e.y, e.r * 1.15, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
      if ((e.elite || e.ai === 'thief') && !e.boss) {
        // HPバー
        const w = e.r * 2;
        ctx.fillStyle = 'rgba(255,255,255,0.15)';
        ctx.fillRect(e.x - w / 2, e.y - e.r - 12, w, 4);
        ctx.fillStyle = '#ffd24a';
        ctx.fillRect(e.x - w / 2, e.y - e.r - 12, w * Math.max(0, e.hp / e.maxHp), 4);
      }
    }
    // アメジストが敵に育てた結晶（敵の絵に隠れないよう、敵の上に描く）
    { const w = this.formOf('amethyst'); if (w) { if (thin) veil(ctx, TH); LOGIC.amethyst.drawMarks(this, w, w.s, ctx); if (thin) veil(ctx); } }

    if (this.whelp) drawWhelp(ctx, this);
    // プレイヤー（いちばん うえ）
    if (this.state !== 'dying' && this.state !== 'over') {
      if (p.iT > 0 && Math.floor(this.clock * 20) % 2 === 0) ctx.globalAlpha = 0.5;
      drawPlayer(ctx, p, this.clock, this.charId, this.zoom * this.dpr, this.bodyScale);
      if (this.earthT > 0) {
        // 土の加護：足元に回る土色の輪
        ctx.strokeStyle = ELEMENTS.earth.color;
        ctx.globalAlpha = Math.min(1, this.earthT) * 0.7;
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.lineDashOffset = -this.clock * 20;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r + 10, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
      }
      ctx.globalAlpha = 1;
    }

    if (this.duel) {
      drawDuelWall(this, ctx);
      if (this.boss && this.boss.alive && this.boss.air) dragonAir(ctx, this.boss);
    }
    this.hazards.drawOverlay(ctx);

    // レーザー
    for (const L of this.lasers) {
      const o = L.owner;
      if (!o) continue;
      const len = L.cut ?? L.len;
      const bx = o.x + Math.cos(L.a) * len, by = o.y + Math.sin(L.a) * len;
      ctx.lineCap = 'round';
      if (L.tele > 0) {
        // 光線が通る太さを薄く敷いて、真ん中に線を引く。始まる直前だけ点滅させる
        ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(bx, by);
        ctx.lineCap = 'butt';
        ctx.globalAlpha = 0.4;
        ctx.strokeStyle = L.color;
        ctx.lineWidth = L.w * 1.4;
        ctx.stroke();
        warnLine(ctx, L.color, L.tele < 0.35 ? 0.75 + 0.25 * Math.sin(this.clock * 40) : 1, 0.8);
        ctx.globalAlpha = 1;
      } else {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.55;
        ctx.strokeStyle = L.color;
        ctx.lineWidth = L.w * 1.4;
        ctx.beginPath(); ctx.moveTo(o.x, o.y); ctx.lineTo(bx, by); ctx.stroke();
        ctx.globalAlpha = 0.95;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = L.w * 0.35;
        ctx.stroke();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    // 宝箱（自機の攻撃・レーザーより上、敵弾より下）
    if (!scene) for (const pk of this.pickups) if ((pk.kind === 'chest' || pk.kind === 'bigchest') && this.inView(pk, 30)) drawPickup(pk);

    // てきの たま
    ctx.globalCompositeOperation = 'lighter';
    let needles = 0, baugar = 0, nids = 0, stgs = 0;
    for (const b of this.ebullets) {
      if (b.needle !== undefined) { needles++; continue; }
      if (b.baug) { baugar++; continue; }
      if (b.nid !== undefined) { nids++; continue; }
      if (b.stg) { stgs++; continue; }
      if (!this.inView(b, 20)) continue;
      if (b.stop > 0) { const q = b.r * 0.9; ctx.globalAlpha = 0.5; ctx.drawImage(dotSprite(b.color), b.x - q, b.y - q, q * 2, q * 2); ctx.globalAlpha = 1; continue; }
      const s = b.r * 2.2;
      ctx.drawImage(dotSprite(b.color || '#ff3ddc'), b.x - s, b.y - s, s * 2, s * 2);
    }
    ctx.globalCompositeOperation = 'source-over';
    // 敵弾は 黒の外縁 → 白の縁 → 色の芯 の順に重ねる（どんな背景・エフェクトの上でも見えるように）
    const vis = this._eb || (this._eb = []);
    vis.length = 0;
    for (const b of this.ebullets) if (b.needle === undefined && !b.baug && b.nid === undefined && !b.stg && this.inView(b, 20) && !(b.stop > 0)) vis.push(b);
    for (const b of this.ebullets) {
      // 置く所の印（破線の輪）と、飛び出す直前に縮む輪
      const near = b.stop > 0 ? 0 : b.wait > 0 && b.wait < 0.4 ? b.wait / 0.4 : -1;
      if (near < 0) continue;
      ctx.strokeStyle = near ? '#ffffff' : b.color;
      ctx.lineWidth = near ? 2.5 : 2;
      if (!near) ctx.setLineDash([5, 5]);
      ctx.beginPath(); ctx.arc(b.x + (b.stop > 0 ? b.vx * b.stop : 0), b.y + (b.stop > 0 ? b.vy * b.stop : 0), near ? b.r * (0.8 + 1.8 * near) : b.r, 0, TAU); ctx.stroke();
      if (!near) ctx.setLineDash([]);
    }
    if (needles) drawNeedles(ctx, this);
    if (baugar) drawBaugar(ctx, this);
    if (nids) drawNid(ctx, this);
    if (stgs) drawStg(ctx, this);
    const disc = (grow, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const b of vis) {
        const r = b.r * 0.55 + grow;
        ctx.moveTo(b.x + r, b.y);
        ctx.arc(b.x, b.y, r, 0, TAU);
      }
      ctx.fill();
    };
    disc(2.6, '#000000');
    disc(1.3, '#ffffff');
    // 芯は同じ色をまとめて塗る（弾幕では 1 色が数十〜数百発になる）
    for (let i = 0; i < vis.length;) {
      const col = vis[i].color || '#ff3ddc';
      ctx.fillStyle = col;
      ctx.beginPath();
      for (; i < vis.length && (vis[i].color || '#ff3ddc') === col; i++) {
        const b = vis[i], r = b.r * 0.55;
        ctx.moveTo(b.x + r, b.y);
        ctx.arc(b.x, b.y, r, 0, TAU);
      }
      ctx.fill();
    }

    this.fx.drawTexts(ctx, this.clock);
    if (this.hazards.gm && this.hazards.gm.top) this.hazards.gm.top(this.hazards, ctx);
    if (this.stoneFx) this.drawStoneFx(ctx);

    // HP バー（ニーズヘッグの幕間で、海に沈んでいる間は出さない）
    if (this.state !== 'dying' && !(this.duel && this.duel.hush)) {
      const small = (1 - this.bodyScale) * 2, w = 34 - 10 * small, hy = p.y + 21 - 9 * small;
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(p.x - w / 2 - 1, hy, w + 2, 6);
      const r = Math.max(0, p.hp / p.maxHp), eat = w * this.hpEaten;
      if (eat) {
        // 石に吸われた分：赤黒くつぶれて、回復しない
        ctx.fillStyle = '#2b0409';
        ctx.fillRect(p.x + w / 2 - eat, hy, eat + 1, 6);
        ctx.fillStyle = '#7c0d1c';
        ctx.fillRect(p.x + w / 2 - eat, hy, 1, 6);
        ctx.fillRect(p.x + w / 2 - eat, hy + 5, eat + 1, 1);
      }
      ctx.fillStyle = r > 0.5 ? '#4ade80' : r > 0.25 ? '#ffc21a' : '#ff3d6e';
      ctx.fillRect(p.x - w / 2, hy + 1, (w - eat) * r, 4);
    }

    // がめんの はしの やじるし（ボス / たからばこ）
    this.drawIndicators(ctx, camX, camY);

    // スクリーン エフェクト
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const CW = this.canvas.width, CH = this.canvas.height;
    if (this.fx.flash > 0) {
      ctx.globalAlpha = Math.min(1, this.fx.flash);
      ctx.fillStyle = this.fx.flashColor;
      ctx.fillRect(0, 0, CW, CH);
      ctx.globalAlpha = 1;
    }
    this.hazards.drawScreen(ctx, CW, CH, this.dpr);
    if (this.duel && this.duel.cine) drawScene(this, ctx, CW, CH, this.dpr);
    if (this.timeStopT > 0) {
      ctx.fillStyle = 'rgba(120,200,255,0.12)';
      ctx.fillRect(0, 0, CW, CH);
    }
    const hpR = p.hp / p.maxHp;
    if (hpR < 0.3 && this.state === 'play') {
      const a = (0.3 - hpR) * 1.6 * (0.7 + Math.sin(this.clock * 8) * 0.3);
      const g = ctx.createRadialGradient(CW / 2, CH / 2, Math.min(CW, CH) * 0.3, CW / 2, CH / 2, Math.max(CW, CH) * 0.7);
      g.addColorStop(0, 'rgba(255,0,60,0)');
      g.addColorStop(1, `rgba(255,0,60,${a})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CW, CH);
    }
    if (this.feverT > 0) {
      const bw = 3 * this.dpr;
      ctx.lineWidth = bw;
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = `hsl(${(this.clock * 360) % 360},100%,65%)`;
      ctx.strokeRect(bw / 2, bw / 2, CW - bw, CH - bw);
      ctx.globalAlpha = 1;
      // 始まった瞬間：四辺から虹色の光が差し込んで引いていく（画面の中は白くしない。白い全画面の光は撃破と復活のもの）
      const k = 1 - ((this.feverDur || 10) - this.feverT) / FEVER_GLOW;
      if (k > 0) this.drawEdgeGlow(ctx, CW, CH, Math.min(1, k));
    }
  }

  drawEdgeGlow(ctx, CW, CH, k) {
    const d = Math.min(CW, CH) * (0.1 + 0.24 * k), hue = this.clock * 360;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.85 * k;
    const side = (i, x0, y0, x1, y1, x, y, w, h) => {
      const g = ctx.createLinearGradient(x0, y0, x1, y1), h0 = (hue + i * 90) % 360;
      g.addColorStop(0, `hsl(${h0},100%,60%)`);
      g.addColorStop(0.35, `hsla(${h0},100%,55%,0.35)`);
      g.addColorStop(1, `hsla(${h0},100%,50%,0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x, y, w, h);
    };
    side(0, 0, 0, 0, d, 0, 0, CW, d);
    side(1, CW, 0, CW - d, 0, CW - d, 0, d, CH);
    side(2, 0, CH, 0, CH - d, 0, CH - d, CW, d);
    side(3, 0, 0, d, 0, 0, 0, d, CH);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  drawIndicators(ctx, camX, camY) {
    if (this.duel && (this.duel.cine || this.duel.cut)) return;
    const items = [];
    if (this.boss && this.boss.alive && !(this.boss.nd && this.boss.nd.lift > 0)) items.push({ x: this.boss.x, y: this.boss.y, color: '#ff3ddc', label: 'BOSS' });
    for (const pk of this.pickups) if (pk.kind === 'chest' || pk.kind === 'bigchest') items.push({ x: pk.x, y: pk.y, color: '#ffc21a', label: 'CHEST' });
    for (const e of this.enemies) if (e.alive && e.ai === 'thief') items.push({ x: e.x, y: e.y, color: '#ffd24a', label: 'THIEF', left: e.life / THIEF_LIFE, top: e.r + 26 });
    // 箱をくわえて逃げているリス（hazards5.js。BOSS モードには道中が無い）
    if (this.stage.rata && !this.duel && this.hazards.s) for (const b of this.hazards.s.boxes) if (b.rat) items.push({ x: b.rat.x, y: b.rat.y, color: '#ffb070', label: 'RATATOSK' });
    const hw = this.viewW / 2 - 18, hh = this.viewH / 2 - 60;
    for (const it of items) {
      const dx = it.x - camX, dy = it.y - camY;
      if (Math.abs(dx) < hw + 10 && Math.abs(dy) < hh + 50) {
        // 画面の中にいるジュエルシーフは、頭の上に名前と、逃げるまでの残り時間の線を出す
        if (it.left !== undefined) this.drawTag(ctx, it, it.x, it.y - it.top);
        continue;
      }
      const s = Math.min(hw / Math.abs(dx || 1e-3), hh / Math.abs(dy || 1e-3));
      const x = camX + dx * s, y = camY + dy * s;
      const a = Math.atan2(dy, dx);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.fillStyle = it.color;
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(12, 0); ctx.lineTo(-6, -9); ctx.lineTo(-6, 9);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      this.drawTag(ctx, it, x - Math.cos(a) * 18, y - Math.sin(a) * 18);
    }
  }
  // 矢印と頭の上の名前。left（残り時間の割合）があれば、下に細い線で出す（残り 1/3 で赤）
  drawTag(ctx, it, x, y) {
    ctx.font = '700 11px "Rajdhani", sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(0,0,0,0.8)';
    ctx.strokeText(it.label, x, y);
    ctx.fillStyle = it.color;
    ctx.fillText(it.label, x, y);
    if (it.left === undefined) return;
    const w = 34, k = Math.max(0, it.left);
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(x - w / 2 - 1, y + 5, w + 2, 4);
    ctx.fillStyle = k < 1 / 3 ? '#ff5a6e' : '#ffffff';
    ctx.fillRect(x - w / 2, y + 6, w * k, 2);
  }
}
