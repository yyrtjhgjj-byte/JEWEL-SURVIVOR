// 描画の計測の裏方：ページから受け取ったキャンバスに、画面とは別の流れで描く
import { prepare, rate, power, wait } from './play.js';
const HAS = typeof requestAnimationFrame === 'function', C = {}, S = {};
globalThis.onmessage = async ({ data: q }) => {
  let v = null;
  try {
    if (q.cv) for (const n in q.cv) C[n] = q.cv[n].getContext('2d');
    if (q.scene) S[q.name] = await prepare(q.scene, q.bitmaps);
    if (q.do === 'rate') v = [HAS ? await rate(C.a, true) : 0, await rate(C.a, false)];
    if (q.do === 'run') v = [await power(S[q.name], C.a, q.k, '', HAS), await wait(S[q.name], C.a, q.k, '', false)];
  } catch (e) { v = { err: String(e.message || e) }; }
  globalThis.postMessage({ id: q.id, v });
};
