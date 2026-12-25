// 小さな便利関数たち
export const TAU = Math.PI * 2;
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
export const randi = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const lerp = (a, b, t) => a + (b - a) * t;
export const chance = (p) => Math.random() < p;

export function weightedPick(items, weightFn) {
  let total = 0;
  for (const it of items) total += weightFn(it);
  let r = Math.random() * total;
  for (const it of items) {
    r -= weightFn(it);
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

export function fmt(n) {
  n = Math.floor(n);
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

// 採掘の回数など、きりのよい大きな数：1000・1万・100万・1億。u：続ける言葉（数字で終わるときだけ、間を空ける）
export const manOku = (n, u = '') => (n >= 1e8 ? `${n / 1e8}億${u}` : n >= 1e4 ? `${n / 1e4}万${u}` : `${n}${u && ` ${u}`}`);
// ダメージ数字は「ドパ」っぽく K / M / B / T 表記もする
export function fmtShort(n) {
  n = Math.floor(n);
  if (n >= 1e12) return (n / 1e12).toFixed(1) + 'T';
  if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
  if (n >= 1e7) return (n / 1e6).toFixed(1) + 'M';
  if (n >= 1e5) return Math.floor(n / 1e3) + 'K';
  return String(n);
}

// 確率 p の抽選を n 回して、当たった回数。回数が多いときは 1 回ずつ引かず、正規分布で近似する（100 万回でもすぐ返る）
export function binom(n, p) {
  if (n <= 0 || p <= 0) return 0;
  if (p >= 1) return n;
  const v = n * p * (1 - p);
  if (v < 400) {
    let k = 0;
    for (let i = 0; i < n; i++) if (Math.random() < p) k++;
    return k;
  }
  const g = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
  return Math.max(0, Math.min(n, Math.round(n * p + Math.sqrt(v) * g)));
}
// 重み ws で n 回引いて、それぞれ何回出たか
export function drawCounts(n, ws) {
  let left = n, W = ws.reduce((a, w) => a + w, 0);
  return ws.map((w, i) => {
    const k = i === ws.length - 1 ? left : binom(left, w / W);
    left -= k;
    W -= w;
    return k;
  });
}

// その日の日付の文字列（ログインボーナス・経営の配当の 1 日の区切り）
export function todayStr(d = new Date()) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

export function fmtTime(sec) {
  sec = Math.max(0, Math.floor(sec));
  const m = Math.floor(sec / 60), s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

export const ease = {
  outBack: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
  outCubic: (t) => 1 - Math.pow(1 - t, 3),
  outElastic: (t) => {
    if (t === 0 || t === 1) return t;
    return Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
  },
};

// 色ユーティリティ
const _rgbCache = new Map();
export function hexToRgb(hex) {
  let c = _rgbCache.get(hex);
  if (c) return c;
  const h = hex.replace('#', '');
  const v = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  c = [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  _rgbCache.set(hex, c);
  return c;
}
export function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  const r = Math.round(lerp(A[0], B[0], t)), g = Math.round(lerp(A[1], B[1], t)), bl = Math.round(lerp(A[2], B[2], t));
  return `rgb(${r},${g},${bl})`;
}
export function rgba(hex, a) {
  const c = hexToRgb(hex);
  return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
}

export const RAINBOW = ['#ff4d6d', '#ff9f1c', '#ffe14d', '#4ade80', '#38bdf8', '#818cf8', '#e879f9'];
export const hsl = (h, s = 100, l = 60) => `hsl(${h},${s}%,${l}%)`;

// 1 秒に約 30 回に間引くときの境目（ミリ秒）：前に動かしてからの時間がこれより短いコマは飛ばす。gap は前のコマからの時間。
// 30 回ちょうど（33.3 ミリ秒）の、コマの間隔の半分だけ手前に置く。近すぎると、コマの時刻が少し揺れただけで余計に 1 コマ飛んで動きが引っかかる
export const near30 = (gap) => 33.3 - Math.min(8, gap / 2);

// 画像を 1 度だけ読み込んで、blob の URL に差し替える（宝石・百獣の絵）。サービスワーカーが入っていると、
// <img> を作るたびに読み込み済みの画像でもサービスワーカーを通って 0.1 秒ほど待ち、出るのが遅れたり、
// 描き直しでちらついたりする。blob の URL はサービスワーカーを通らないので、すぐ出る。
// 読み込みが終わるまでは元の URL のまま
const blobUrls = {};
export const imgUrl = (path) => blobUrls[path] || path;
export function preloadImages(paths) {
  return Promise.all(paths.map((p) => fetch(p)
    .then((r) => (r.ok ? r.blob() : null))
    .then((b) => { if (b) blobUrls[p] = URL.createObjectURL(b); })
    .catch(() => {})));
}

// 属性を n と同じにする
function patchAttrs(o, n) {
  for (const at of [...o.attributes]) if (!n.hasAttribute(at.name)) o.removeAttribute(at.name);
  for (const at of [...n.attributes]) if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
}
// 描き直し：作り直さず、変わったところだけ書き換える（img を作り直すと iPhone で一瞬消えてチラつく）
export function patch(dst, src) {
  const a = dst.childNodes, b = src.childNodes;
  let i = 0;
  for (; i < b.length; i++) {
    const n = b[i], o = a[i];
    if (!o) { dst.appendChild(n.cloneNode(true)); continue; }
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) { dst.replaceChild(n.cloneNode(true), o); continue; }
    if (n.nodeType === 3) { if (o.data !== n.data) o.data = n.data; continue; }
    if (n.nodeType !== 1) continue;
    // 絵が替わる img は書き換えずに入れ替える（前の img は、同じ絵が要る所で reuse が使い回す）
    if (n.nodeName === 'IMG' && o.getAttribute('src') !== n.getAttribute('src')) { dst.replaceChild(n.cloneNode(true), o); continue; }
    patchAttrs(o, n);
    if (n.nodeName === 'BUTTON') o.disabled = n.hasAttribute('disabled');
    patch(o, n);
  }
  while (a.length > b.length) dst.removeChild(a[a.length - 1]);
}
// 作り直した中身（to）の絵のうち、前の中身（old：[img, src] の並び）と同じものは、前の img をそのまま使う（読み込み直さないので、消えて見えない）
function reuse(old, to) {
  const by = new Map();
  for (const [im, src] of old) if (!to.contains(im)) (by.get(src) || by.set(src, []).get(src)).push(im);
  if (!by.size) return;
  const was = new Set(old.map((x) => x[0]));
  for (const n of [...to.querySelectorAll('img')]) {
    const im = !was.has(n) && (by.get(n.getAttribute('src')) || []).shift();
    if (!im) continue;
    patchAttrs(im, n);
    n.replaceWith(im);
  }
}
const imgsOf = (root) => [...root.querySelectorAll('img')].map((im) => [im, im.getAttribute('src')]);
// 画面を丸ごと作り直したとき、前の画面（from。もう外してあってよい）と同じ絵を引き継ぐ。絵を手がかりに動くもの（mountLiveGem など）を付ける前に呼ぶ
export const reuseImgs = (from, to) => { if (from && from !== to) reuse(imgsOf(from), to); };
// 文字列の中身を、変わったところだけ書き換えて入れる
export function setHTML(dst, html) {
  const t = document.createElement('template'), old = imgsOf(dst);
  t.innerHTML = html;
  patch(dst, t.content);
  reuse(old, dst);
}
