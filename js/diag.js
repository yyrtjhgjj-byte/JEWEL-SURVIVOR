// 動作の記録：落ちたら次の起動で直前の様子を残す。音の立て直しと画質の自動調整も
// iPhone でしか起きない「落ちる」問題の原因を探るためのもの。設定画面の「動作の記録」で見られる。
// セーブとは別のキー（バックアップには入れない）
const KEY = 'jewel-survivor-diag';
const MAX = 10; // 残す記録の数
const QUALITY_MAX = 3; // そのうち、画質の自動調整の記録の数（重いランが続いても、ほかの記録を押し出さないように）
const STEP_MAX = 12; // 画質の自動調整の記録 1 件に残す、上げ下げの数
const BEAT = 3000; // 様子を書き残す間隔（ミリ秒）
export const HITCH = 120; // 1 コマがこれより長くかかったら、一瞬止まったとみなす（ミリ秒）
const HITCH_MAX = 10; // そのうち残す数（新しいものから）

const t0 = performance.now();
const counters = { canvases: 0, canvasMB: 0 };
let data = load();
let getInfo = () => ({});
let fresh = null; // 今回の起動で見つかった異常終了

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.crashes)) return d;
  } catch (e) { /* 壊れていたら作り直す */ }
  return { crashes: [], launches: 0 };
}
function write() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* 書けなくてもゲームは続ける */ }
}

// render.js がキャンバスを作るたびに呼ぶ
export function diagCanvas(bytes) {
  counters.canvases++;
  counters.canvasMB += bytes / 1048576;
}

// 一瞬止まったこと。落ちたときの記録に、直前の分が入る。落ちる前触れかもしれないので、すぐに書く（続けて重いときは 0.5 秒に 1 回）
const hitches = { n: 0, last: [] };
let hitchAt = 0;
export function diagHitch(h) {
  hitches.n++;
  hitches.last.unshift({ up: Math.round((performance.now() - t0) / 1000), ...h });
  hitches.last.length = Math.min(hitches.last.length, HITCH_MAX);
  if (!data.live || performance.now() - hitchAt < 500) return;
  hitchAt = performance.now();
  data.live.hitch = hitches;
  write();
}

function beat() {
  if (document.visibilityState !== 'visible') return;
  let info = {};
  try { info = getInfo() || {}; } catch (e) { /* 記録のための情報が取れなくても続ける */ }
  data.live = {
    ts: Date.now(), clean: false, up: Math.round((performance.now() - t0) / 1000),
    canvases: counters.canvases, canvasMB: Math.round(counters.canvasMB),
    ...info, ...(hitches.n ? { hitch: hitches } : {}),
  };
  write();
}
function markClean() {
  if (!data.live) return;
  data.live.clean = true;
  write();
}

// 起動時に呼ぶ。info は今の様子を返す関数（main.js）。前回の異常終了があれば、その記録を返す
export function initDiag(info) {
  getInfo = info;
  data.launches = (data.launches || 0) + 1;
  if (data.live && !data.live.clean) {
    fresh = { ...data.live };
    delete fresh.clean;
    data.crashes.unshift(fresh);
    data.crashes.length = Math.min(data.crashes.length, MAX);
  }
  data.live = null;
  write();
  beat();
  setInterval(beat, BEAT);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') beat(); else markClean(); });
  window.addEventListener('pagehide', markClean);
  return fresh;
}

// 落ちたのではない出来事（音の立て直しなど）。そのときの様子といっしょに残す
export function diagNote(rec) {
  let info = {};
  try { info = getInfo() || {}; } catch (e) { /* 様子が取れなくても残す */ }
  const notes = data.notes || (data.notes = []);
  notes.unshift({ ts: Date.now(), up: Math.round((performance.now() - t0) / 1000), ...rec, ...info });
  notes.length = Math.min(notes.length, MAX);
  write();
  return notes[0];
}
// 画質の自動調整（game.js の autoRes）の記録。1 つのランを 1 件にまとめ、上げ下げのたびに書き足す。
// rec は前に返した記録（初めてなら空）。step は上げ下げ 1 回の様子
export function diagQuality(rec, step) {
  if (!rec || !diagNotes().includes(rec)) {
    let n = 0;
    data.notes = diagNotes().filter((x) => x.kind !== 'quality' || ++n < QUALITY_MAX);
    rec = diagNote({ kind: 'quality', log: [] });
  }
  rec.log.push(step);
  // 多すぎるときは真ん中を捨てて、始まりと最近を残す
  if (rec.log.length > STEP_MAX) {
    rec.log.splice(STEP_MAX / 2, 1);
    rec.cut = (rec.cut || 0) + 1;
  }
  write();
  return rec;
}
// 今の様子（記録をコピーするときに添える。設定や画質がわかる）
export function diagNow() {
  try { return getInfo() || {}; } catch (e) { return {}; }
}
export function diagNotes() { return data.notes || []; }
export function diagCrashes() { return data.crashes; }
export function diagLaunches() { return data.launches || 0; }
// リセット：記録と起動の回数を消す（今の起動を 1 回目として数え直す）
export function clearDiag() {
  data.crashes = [];
  data.notes = [];
  data.launches = 1;
  write();
}
