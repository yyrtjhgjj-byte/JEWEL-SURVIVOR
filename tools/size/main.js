// 自機とボスの大きさを、本物のボス戦で触って決めるページ
const $ = (q) => document.querySelector(q), F = $('#f');
const STAGES = ['wastes', 'cavern', 'magma', 'tundra', 'void', 'deep', 'rlyeh', 'lake', 'carcosa', 'space', 'azathoth', 'yushu', 'uzan', 'sanki', 'chuou', 'calcinatio', 'solutio', 'separatio', 'coniunctio', 'fermentatio', 'distillatio', 'coagulatio', 'otoshi', 'puchai', 'huisne', 'gnita', 'hesperis', 'izumo', 'hvergelmir'];
const KEYS = ['me', 'boss', 'dragon'], REC = { me: 0.7, boss: 0.65, dragon: 0.8 };
const V = { me: 1, boss: 1, dragon: 1 };
let no = Math.max(1, Math.min(29, +new URLSearchParams(location.search).get('n') || 9)), god = true, over = 0;

const game = () => F.contentWindow && F.contentWindow.__game;
// 出ているボスの大きさも、その場で変える
function apply() {
  const W = F.contentWindow, S = W && W.__size, g = game();
  if (!S) return;
  const k = V.boss / S.boss, d = V.dragon / S.dragon;
  if (g) for (const e of g.enemies) if (e.boss || e.segment) e.r *= no > 22 ? d : k;
  Object.assign(S, V);
  if (g) g.god = god;
}
function show() {
  $('#st').textContent = `STAGE ${no}`;
  for (const k of KEYS) { const i = $('#' + k); i.value = V[k]; i.nextElementSibling.textContent = `×${V[k].toFixed(2)}`; }
  $('#rb').classList.toggle('off', no > 22); $('#rd').classList.toggle('off', no < 23);
  $('#god').classList.toggle('on', god);
}
function load() {
  over = 0;
  F.src = `../../index.html?auto=ruby&stage=${STAGES[no - 1]}&intended&bossonly&nosave${god ? '&god' : ''}`;
  show();
}
const go = (d) => { no = ((no - 1 + d + 29) % 29) + 1; load(); };
$('#pv').onclick = () => go(-1);
$('#nx').onclick = () => go(1);
$('#mn').onclick = () => { const m = document.body.classList.toggle('min'); $('#mn').textContent = m ? '出す' : '隠す'; };
for (const k of KEYS) $('#' + k).oninput = (e) => { V[k] = +e.target.value; apply(); show(); };
const set = (o) => { Object.assign(V, o); apply(); show(); };
$('#now').onclick = () => set({ me: 1, boss: 1, dragon: 1 });
$('#rec').onclick = () => set(REC);
$('#god').onclick = () => { god = !god; apply(); show(); };
$('#cp').onclick = async () => { const b = $('#cp'); try { await navigator.clipboard.writeText(`自機 ${V.me.toFixed(2)}／ボス ${V.boss.toFixed(2)}／竜 ${V.dragon.toFixed(2)}`); b.textContent = '済み'; } catch { b.textContent = '失敗'; } setTimeout(() => { b.textContent = 'コピー'; }, 1500); };
// 読み込みが済んだら倍率を入れ、倒したら同じボスをもう一度
setInterval(() => {
  const g = game(), S = F.contentWindow && F.contentWindow.__size;
  if (!g || !S) return;
  if (KEYS.some((k) => S[k] !== V[k]) || g.god !== god) apply();
  over = g.cleared || g.state === 'over' ? over + 1 : 0;
  if (over > 12) load();
}, 300);
load();
