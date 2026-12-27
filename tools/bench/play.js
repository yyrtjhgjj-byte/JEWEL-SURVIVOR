// 描画の計測：記録しておいた描画の命令を、キャンバスに再生して速さを測る
// f コマ目を描く。k：大きさ
function draw(R, x, f, k) {
  const F = R.frames[f % R.frames.length], N = R.names;
  const val = (v) => {
    if (v === null || typeof v !== 'object' || Array.isArray(v)) return v;
    if (v.g) { const G = v.g.t === 'L' ? x.createLinearGradient(...v.g.a) : x.createRadialGradient(...v.g.a); for (const [o, c] of v.g.s) G.addColorStop(o, c); return G; }
    return 'p' in v ? x.createPattern(R.im[v.p], 'repeat') : R.im[v.i];
  };
  for (const o of F) {
    const n = N[o[0]];
    if (n[0] === '=') x[n.slice(1)] = val(o[1]);
    else if (n === 'setTransform') x.setTransform(o[1] * k, o[2] * k, o[3] * k, o[4] * k, o[5] * k, o[6] * k);
    else x[n](...o.slice(1).map(val));
  }
}
const tick = () => new Promise((r) => requestAnimationFrame(r)), now = () => performance.now();
// 画面の更新が 1 秒に何回あるか（ほとんど何も描かない）
export async function rate(x) {
  let n = 0;
  await tick();
  const t = now();
  while (now() - t < 900) { x.fillStyle = n % 2 ? '#111' : '#222'; x.fillRect((n * 7) % 200, 0, 40, 40); await tick(); n++; }
  return (n / (now() - t)) * 1000;
}
// 1 秒に何コマ描けるか：更新 1 回に m コマずつ描き、間に合わなくなるまで m を増やす
export async function power(R, x, k) {
  let best = 0, f = 0;
  for (let i = 0; i < 4; i++) { draw(R, x, f++, k); await tick(); }
  for (let m = 1, last = 0; m <= 60;) {
    let n = 0;
    await tick();
    const t = now();
    while (now() - t < 600) { for (let j = 0; j < m; j++) draw(R, x, f++, k); n++; await tick(); }
    const v = ((n * m) / (now() - t)) * 1000;
    best = Math.max(best, v);
    if (v < last * 1.12) break;
    last = v;
    m = Math.max(m + 1, Math.round(m * 1.7));
  }
  return best;
}
// 1 コマを描き終わるまで待つ時間（ミリ秒）。画素を読んで、描き終わりを待たせる
export async function wait(R, x, k) {
  const l = [];
  for (let i = 0; i < 15; i++) { const t = now(); draw(R, x, i, k); x.getImageData(0, 0, 1, 1); l.push(now() - t); await tick(); }
  return l.slice(4).reduce((a, b) => a + b, 0) / (l.length - 4);
}
