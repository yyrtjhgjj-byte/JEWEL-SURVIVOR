// セーブデータ（localStorage）：初期値・読み書き・控え・バックアップ。使えない環境でもゲームは動く
const KEY = 'jewel-survivor-save-v1';
// 転生でしまった前世（rebirth.js）。ラン中の保存を重くしないよう、ふだんのセーブとは別にしまう
const PAST_KEY = 'jewel-survivor-past-v1';
// 前回の起動で読めたセーブの控えと、読めなかったセーブの中身（セーブが壊れていたときに使う）
const PREV_KEY = 'jewel-survivor-prev-v1';
const BROKEN_KEY = 'jewel-survivor-broken-v1';

export function defaults() {
  return {
    coins: 0,
    totalCoins: 0,
    upgrades: {},
    unlocked: { ruby: true, sapphire: true, garnet: true },
    selected: 'ruby',
    best: { time: 0, kills: 0, level: 0, damage: 0, coins: 0 },
    stats: { runs: 0, kills: 0, clears: 0, gacha: 0, polished: 0, polishSS: 0, runCoins: 0 }, // runCoins：ランで得たコインの累計（経営の配当の上限に使う）
    achievements: {},
    seen: { weapons: {}, passives: {}, enemies: {}, evos: {}, chars: {}, arts: {} }, // chars・arts：一度押したジュエルと秘宝（解放してから押すまで NEW を付ける）
    kills: {},
    settings: { bgm: 0.8, sfx: 0.8, haptic: true, dmgNum: true, shake: true, clear: false, lite: false, ultra: false, raw: {} }, // clear：視認性アップモード（veil.js）、raw：原石の姿で出す宝石（gem-gl.js の setRaw）、lite：低負荷モード、ultra：超低負荷モード（lite と両方 true）（main.js・game.js・gem-gl.js・CSS の html.lite）
    endless: false,
    hyper: false, // ハイパーモード（ステージ選択の切り替え）
    hurry: false, // ハリーモード
    chaos: false, // CHAOS（ステージ選択の切り替え）
    chaosOpen: false, // CHAOS を開いたか（一度開いたら、章を足しても閉じない）
    chaosRec: {}, // CHAOS の記録（ステージごとの { cleared, best }。ふつうの記録とは別）
    intended: false, // INTENDED（ステージ選択の切り替え）
    intendedBoss: false, // INTENDED の「ボスから開始」
    intendedStg: false, // さらに「STG 風モード」（最後のステージだけ）
    intendedRec: {}, // INTENDED の記録（chaosRec と同じ形。boss は「ボスから開始」、stg は「STG 風モード」で倒した印）
    artSel: null, // 持ち込む秘宝
    artSel2: null, // 2 つ目の持ち込む秘宝（上位工房「秘宝の持ち込み」）
    upgrades2: {}, // 上位工房の強化レベル
    upgrades2Off: {}, // 上位工房：最大まで上げた強化のうち、無効にしているもの
    minePick: [], // 採掘：畳まずに出しておく回数（空なら、持っているコインに合わせて決める）
    rank: { lv: 1, xp: 0 }, // ユーザーランク（js/rank.js）
    upperShop: false, // 上位工房を解放済みか（一度解放したら、工房を返金しても閉じない）
    login: { last: '', days: 0 }, // ログインボーナス：最後に受け取った日と、受け取った日数の累計
    stages: {},
    lose: { all: 0, st: {} }, // 連敗：続けてクリアできなかったランの数（all）と、ステージごとの数（st。ほかのステージをクリアしても残る）。リザルトの「攻略のヒント」に使う
    selectedStage: 'wastes',
    heatSels: {}, // ステージごとに選んでいる HEAT
    lastBackup: 0, // 最後にバックアップを書き出した時刻（ms）
    rough: { shard: 0, rough: 0, large: 0, mystic: 0 }, // 手持ちの原石
    dust: 0, // ジェムダスト（ガチャで貯まり、交換所で使う）
    auction: null, // オークションの出品（auction.js）
    nextGem: {}, // 次に磨く原石の中身（等級ごと。atelier.js の nextGem）
    pickRough: {}, // 交換所の選べる原石（「宝石|等級」ごとの数。atelier.js の pickRoughs）
    jewels: {}, // コレクション { gemId: { n: 研磨数, best: 最高品質, ct: 最大カラット, have: 所持数 } }
    beastSet: {}, // 百獣のうち、使う値を選べるものの値 { gemId: 値 }（選んでいなければ最大）
    beasts: {}, // 百獣 { gemId: レベル }（beasts.js）
    beastPaid: {}, // 百獣に使った宝石の数 { gemId: 個 }（beasts.js の beastPaid）
    migrated: {}, // 一度だけ行う移行処理の済み印（main.js の migrateSave）
    tabs: { zukan: 'gems', zukanCh: 1 }, // 図鑑で最後に開いていたタブと敵の章
    biz: null, // 経営（biz.js の newBiz。最初に開いたときに作る）
    opened: {}, // 開いた画面・モード（stages.js の GATES の id）。一度開いたら、条件をあとから変えても閉じない
    unlockQ: [], // 開いたが、まだ演出で見せていないもの（unlock.js。stages.js の UNLOCK_SHOW の id）
    life: null, // 転生（rebirth.js）：{ id: この人生の印, n: 転生した回数 }
  };
}

function merge(base, over) {
  if (!over || typeof over !== 'object') return base;
  for (const k of Object.keys(base)) {
    if (!(k in over)) continue;
    const b = base[k], o = over[k];
    if (b && typeof b === 'object' && !Array.isArray(b)) base[k] = merge(b, o);
    // 数のはずの項目が数でなければ（数でない値は JSON では null になる）、初期値のままにする
    else if (typeof b === 'number' && !Number.isFinite(o)) continue;
    else base[k] = o;
  }
  // 未知のキー（ずかんの中身など）も残す
  for (const k of Object.keys(over)) if (!(k in base)) base[k] = over[k];
  return base;
}

const readKey = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
// ?nosave：何も書き残さない（値を試すページから開くとき）
const DRY = typeof location !== 'undefined' && new URLSearchParams(location.search).has('nosave');
const writeKey = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* 書けなくても続ける */ } };
function parse(raw) {
  try {
    const d = JSON.parse(raw);
    return d && typeof d === 'object' && !Array.isArray(d) ? merge(defaults(), d) : null;
  } catch (e) { return null; }
}
// セーブが読めなかったとき：'prev' 前回の起動の控えで始めた ／ 'lost' 控えもない。中身は BROKEN_KEY に残す
export let loadIssue = '';
function load() {
  const raw = readKey(KEY);
  if (!raw) return defaults();
  const d = parse(raw);
  if (d) { writeKey(PREV_KEY, raw); return d; }
  writeKey(BROKEN_KEY, raw);
  const prev = parse(readKey(PREV_KEY));
  loadIssue = prev ? 'prev' : 'lost';
  return prev || defaults();
}

export const save = load();

// 書けたかを返す（転生と合流は、書けたのを確かめてから次へ進む）。書けなくなったら、1 回だけ onSaveFail の関数を呼ぶ
let failCb = null, failed = false;
export function onSaveFail(fn) { failCb = fn; if (failed) fn(); }
export function persist() {
  try {
    if (!DRY) localStorage.setItem(KEY, JSON.stringify(save));
    failed = false;
    return true;
  } catch (e) {
    if (!failed && failCb) failCb();
    failed = true;
    return false;
  }
}

export function resetSave() {
  const d = defaults();
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, d);
  clearPast();
  try { localStorage.removeItem(PREV_KEY); localStorage.removeItem(BROKEN_KEY); } catch (e) { /* ignore */ }
  persist();
}

// セーブをまるごと置き換える（転生・合流・バックアップの読み込み）。書けたかを返す（書けなければ元に戻す）
function setAll(d) {
  for (const k of Object.keys(save)) delete save[k];
  Object.assign(save, d);
}
export function replaceSave(data) {
  const old = JSON.stringify(save);
  const d = merge(defaults(), JSON.parse(JSON.stringify(data)));
  delete d.pendingRun;
  setAll(d);
  if (persist()) return true;
  setAll(JSON.parse(old));
  return false;
}

// ---------------------------------------------------------------- 前世（転生）
let past = null;
try {
  const raw = localStorage.getItem(PAST_KEY);
  if (raw) past = JSON.parse(raw);
} catch (e) { past = null; }
export const pastLife = () => past;
// 1 ランの平均コイン（転生中は前世の分も入れる）。経営の配当の上限と、会社の資金のコイン換算に使う
export function avgRunCoins() {
  const ps = (past && past.stats) || {};
  const runs = (save.stats.runs || 0) + (ps.runs || 0);
  return runs ? ((save.stats.runCoins || 0) + (ps.runCoins || 0)) / runs : 0;
}
// 前世を書く。読み直して同じなら true
export function writePast(p) {
  try {
    const text = JSON.stringify(p);
    localStorage.setItem(PAST_KEY, text);
    if (localStorage.getItem(PAST_KEY) !== text) return false;
    past = JSON.parse(text);
    return true;
  } catch (e) { return false; }
}
export function clearPast() {
  try { localStorage.removeItem(PAST_KEY); } catch (e) { /* ignore */ }
  past = null;
}

// ---------------------------------------------------------------- バックアップ
const APP = 'jewel-survivor';

// バックアップのファイルは読めない文字列にして、点検の値を付ける（書き換えたファイルは読み込まない。ユーザーの希望）。
// 形は「JSB2.乱数.本体.点検の値」。本体は JSON を乱数から作った列と XOR して base64 にしたもの、点検の値は鍵・乱数・JSON から求める
const SEAL = 'JSB2';
const SEAL_KEY = 'jewel-survivor/backup/7f3a9c';
// 古い形（中身が見える JSON）のバックアップを読み込めるのはこの日まで（新しい形で書き出し直してもらうための猶予）
const OLD_BACKUP_UNTIL = Date.parse('2027-01-01T00:00:00+09:00');
const backupError = (m) => Object.assign(new Error(m), { user: true });
function hash53(str, seed = 0) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
// 乱数から作る列と XOR する（同じ乱数なら 2 回かけると元に戻る）
function xorBytes(bytes, nonce) {
  let x = parseInt(hash53(SEAL_KEY + nonce).slice(0, 8), 36) >>> 0 || 1;
  const out = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) { x ^= x << 13; x ^= x >>> 17; x ^= x << 5; x >>>= 0; out[i] = bytes[i] ^ (x & 255); }
  return out;
}
function toB64(bytes) { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s); }
function fromB64(b64) { const s = atob(b64); const out = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i); return out; }
function sealBackup(json) {
  const nonce = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  return [SEAL, nonce, toB64(xorBytes(new TextEncoder().encode(json), nonce)), hash53(SEAL_KEY + nonce + json, 7)].join('.');
}
function openBackup(text) {
  const [tag, nonce, body, check] = text.trim().split('.');
  if (tag !== SEAL || !nonce || !body || !check) throw backupError('JEWEL SURVIVOR のバックアップファイルではありません');
  let json;
  try { json = new TextDecoder('utf-8', { fatal: true }).decode(xorBytes(fromB64(body), nonce)); } catch (e) { throw backupError('書き換えられたバックアップは読み込めません'); }
  if (hash53(SEAL_KEY + nonce + json, 7) !== check) throw backupError('書き換えられたバックアップは読み込めません');
  return JSON.parse(json);
}

// 書き出し用の文字列
export function exportSave() {
  // 中断したランは入れない（読み込んだあとに、古いランを再開・精算できてしまわないように）。転生中なら前世も入れる
  const { pendingRun, ...data } = save;
  return sealBackup(JSON.stringify({ app: APP, version: 2, exportedAt: new Date().toISOString(), data, ...(past ? { past } : {}) }));
}

// 読み込んだ文字列を解析。正しくなければ例外（画面に出す理由は e.user の付いた例外の文）
export function parseBackup(text) {
  let obj;
  if (text.trim().startsWith(SEAL + '.')) obj = openBackup(text);
  else {
    // 古い形（中身が見える JSON）は猶予の日まで
    if (Date.now() >= OLD_BACKUP_UNTIL) throw backupError('古い形式のバックアップは読み込めません');
    try { obj = JSON.parse(text); } catch (e) { throw backupError('JEWEL SURVIVOR のバックアップファイルではありません'); }
  }
  const data = obj && obj.app === APP ? obj.data : obj;
  if (!data || typeof data !== 'object' || typeof data.coins !== 'number' || !data.unlocked) {
    throw backupError('JEWEL SURVIVOR のバックアップファイルではありません');
  }
  // 前世は importSave で受け取る（セーブの中身には混ぜない）
  Object.defineProperty(data, 'pastLife', { value: (obj && obj.app === APP && obj.past) || null, enumerable: false });
  return data;
}

// 現在のセーブを置き換える。前世もバックアップのものにする（入っていなければ消す）
export function importSave(data) {
  replaceSave(data);
  if (data.pastLife) writePast(data.pastLife);
  else clearPast();
}
