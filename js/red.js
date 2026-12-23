// =====================================================================
//  攻撃の絵の色を、まとめて赤に読み替える（賢者の石で遊ぶランだけ。ほかのランでは色をそのまま返す）
//  描いておく絵は reddenCtx（キャンバスに渡る色を途中で置き換える）、その場で描く色は K() を通す
// =====================================================================
// 明るさ → 赤（0 が黒、1 が白にあたる色）
const RAMP = [[0, 10, 0, 2], [0.2, 60, 0, 8], [0.45, 154, 6, 22], [0.68, 232, 20, 42], [0.85, 255, 74, 70], [0.94, 255, 128, 118], [1, 255, 214, 206]];
let on = false;
const memo = new Map();
const resets = [];

export const isRed = () => on;
// 切り替えたときに、描いておいた絵を捨てる関数を登録する
export const onRedChange = (fn) => resets.push(fn);
export function setRed(v) {
  if (on === !!v) return;
  on = !!v;
  for (const fn of resets) fn();
}
// [r, g, b]（0〜255）を赤にする
export function redRGB([r, g, b]) {
  const v = (0.5 * Math.max(r, g, b) + 0.15 * r + 0.295 * g + 0.055 * b) / 255;
  let i = 1;
  while (i < RAMP.length - 1 && v > RAMP[i][0]) i++;
  const A = RAMP[i - 1], B = RAMP[i], t = Math.max(0, Math.min(1, (v - A[0]) / (B[0] - A[0])));
  return [1, 2, 3].map((k) => Math.round(A[k] + (B[k] - A[k]) * t));
}
// 色の文字（#rrggbb・rgb()・rgba()・rainbow）を、赤のランなら赤に置き換えて返す
export function K(c) {
  if (!on || typeof c !== 'string') return c;
  let q = memo.get(c);
  if (q) return q;
  if (c === 'rainbow') q = '#ff5a54';
  else if (/^#[0-9a-f]{6}$/i.test(c)) q = '#' + redRGB([1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))).map((n) => n.toString(16).padStart(2, '0')).join('');
  else {
    const m = c.match(/^rgba?\(([^)]+)\)$/);
    if (!m) return c;
    const p = m[1].split(',').map(Number), a = redRGB(p);
    q = p.length > 3 ? `rgba(${a.join(',')},${p[3]})` : `rgb(${a.join(',')})`;
  }
  memo.set(c, q);
  // もう赤にした色は、もう一度通しても変えない
  memo.set(q, q);
  return q;
}
// 絵を描いておくキャンバス：塗り・線・グラデーションに渡る色を K() に通す
export function reddenCtx(x) {
  if (!on) return x;
  for (const k of ['fillStyle', 'strokeStyle']) {
    const d = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, k);
    Object.defineProperty(x, k, { configurable: true, get() { return d.get.call(x); }, set(v) { d.set.call(x, K(v)); } });
  }
  for (const f of ['createLinearGradient', 'createRadialGradient']) {
    const make = CanvasRenderingContext2D.prototype[f];
    x[f] = (...a) => {
      const g = make.apply(x, a), add = g.addColorStop.bind(g);
      g.addColorStop = (t, c) => add(t, K(c));
      return g;
    };
  }
  return x;
}
