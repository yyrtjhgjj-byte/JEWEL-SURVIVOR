// 帯の絵の切り分け：曲がる体（首・胴）に沿って貼る細切れを、小さなキャンバスに切り出しておいて使い回す。
// 大きな絵の一部だけを毎コマ切り出して貼る（drawImage の引数が 9 つの形）と、iPhone では 1 枚ごとに 0.1 ミリ秒ほどかかり、長い体では 1 コマに間に合わなくなる
const cuts = new Map();
// 縮めて貼るときの細かさ：k は、絵の 1 画素が画面の何画素になるか。1・1/2・1/4・1/8 から選ぶ（元の大きさのまま強く縮めると、模様がざらつく）
const fine = (k) => (k > 0.62 ? 1 : k > 0.31 ? 0.5 : k > 0.155 ? 0.25 : 0.125);
// 絵 im の (x, y) から w × h（整数の画素）を、細かさ r で切る。per を渡すと、横は 0〜per のくり返しの模様として切る。
// 切るときも、絵の全体をずらして貼り、はみ出しを落とす（一部を切り出す貼り方だと、首が現れた 1 コマに何百回も集まって、iPhone のメモリを使い切る）
export function cut(im, x, y, w, h, r = 1, per = 0) {
  let m = cuts.get(im);
  if (!m) cuts.set(im, (m = new Map()));
  const key = `${x},${y},${w},${h},${r}`;
  let c = m.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.paint = () => {
    c.width = Math.ceil(w * r); c.height = Math.ceil(h * r);
    const q = c.getContext('2d');
    if (!q) return;
    q.imageSmoothingQuality = 'high';
    q.setTransform(c.width / w, 0, 0, c.height / h, 0, 0);
    if (!per) { q.drawImage(im, -x, -y); return; }
    for (const o of [-per, 0, per]) {
      if (o - x >= w || o - x + per <= 0) continue;
      q.save(); q.beginPath(); q.rect(o - x, 0, per, h); q.clip();
      q.drawImage(im, o - x, -y); q.restore();
    }
  };
  c.paint();
  m.set(key, c);
  return c;
}
// 見張り：iPhone では、キャンバスの中身が消えたり、白紙で切れたりすることがある。使い回す絵なので、そのままだとずっと見えない。
// 全部を 1 画素ずつに縮めて一度に読み、白紙のものは切り直す（もとから透明な所もあるので、2 回まで）。切り直した数と、調べた数を返す
let probe = null;
export function watchCuts() {
  const all = [];
  for (const m of cuts.values()) for (const c of m.values()) if (!(c.redo > 1) && all.length < 512) all.push(c);
  if (!all.length) return [0, 0];
  if (!probe) { probe = document.createElement('canvas'); probe.width = 512; probe.height = 1; }
  const q = probe.getContext('2d');
  if (!q) return [0, all.length];
  q.clearRect(0, 0, 512, 1);
  all.forEach((c, i) => q.drawImage(c, i, 0, 1, 1));
  const d = q.getImageData(0, 0, all.length, 1).data;
  let n = 0;
  all.forEach((c, i) => { if (!d[i * 4 + 3]) { c.redo = (c.redo || 0) + 1; c.paint(); n++; } });
  return [n, all.length];
}
export const cutCount = () => { let n = 0; for (const m of cuts.values()) n += m.size; return n; };
// 絵の分を捨てる（keep(im) が真のものは残す）
export function dropCuts(keep = () => false) {
  for (const [im, m] of cuts) if (!keep(im)) { for (const c of m.values()) c.width = c.height = 1; cuts.delete(im); }
}
// 模様（周期 per 画素、縦は y から h）を、長さ from〜to（画面の長さ）に並べる。模様は長さ 0 から off 画素ずらした所で始まる。
// まんなかが from〜to に入る絵だけを貼る。size(s)：長さ s の所での、1 画素の大きさ。step：1 枚の長さの目安。細い所では、続く 2 枚・4 枚を 1 枚にして貼る（枚数が増えないように）。
// res：画面の長さ 1 が何画素か。put(c, s, len)：小さな絵 c を、まんなかが s・長さ len になるように貼る（両どなりと少しずつ重なる）
const LAP = 0.09;
export function lay(im, { per, y, h, from, to, off = 0, size, step, thick, res }, put) {
  const n = 4 * Math.max(1, Math.min(8, Math.round((per * thick) / step / 4))), w = per / n, p0 = ((off % per) + per) % per;
  let j = Math.floor(p0 / w), s = -(p0 - j * w) * size(0);
  // 先頭から遠い所だけを貼るときも、同じ並びになるように順に進む
  for (let guard = 0; s < to && guard < 2000; guard++) {
    const k = size(Math.max(0, s));
    let g = 1;
    while (g < 4 && j % (g * 2) === 0 && w * g * 2 * k <= step * 1.3) g *= 2;
    const len = Math.max(w * g * k, step * 0.5), mid = s + len / 2;
    if (mid >= from && mid <= to) {
      const x = Math.round((j % n) * w - w * g * LAP), W = Math.ceil(w * g * (1 + 2 * LAP));
      put(cut(im, x, y, W, h, fine(k * res), per), mid, len * (W / (w * g)));
    }
    s += len;
    j += g;
  }
}
