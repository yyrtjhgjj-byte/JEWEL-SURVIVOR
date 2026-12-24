// BGM の音源（js/chip.js）を速くするなどで書き直したときに、前の版と出る音が 1 標本も違わないかと、合成にかかる時間を比べる。ブラウザ不要。
//   git worktree add <フォルダ> origin/main で前の版を取り出し、
//   node tools/test/chip-same.js <フォルダ> [title,boss（all で全部）] [秒（0 で前奏とループ 1 回の終わりまで）]
// 曲ごとの通しのあと、曲の切り替え・続きから・速さ・停止と、区切りの長さ・標本化の周波数を乱数で混ぜて比べる。
// 速さは iPhone と同じ系統の JS エンジン（Bun の JavaScriptCore）で動かすと実機に近い
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const old = process.argv[2];
if (!old) { console.log('使い方：node tools/test/chip-same.js <前の版のフォルダ> [曲] [秒]'); process.exit(1); }
const load = async (root) => {
  const at = (f) => import(pathToFileURL(path.resolve(root, 'js', f)).href);
  return { ...(await at('songs.js')), ...(await at('chip.js')) };
};
const A = await load(old), B = await load(new URL('../..', import.meta.url).pathname);
const names = Object.keys(B.SONGS).filter((n) => A.SONGS[n]);
const only = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : names;
const SEC = +(process.argv[4] || 20);
let bad = 0;

// 2 つの音源を n 標本ずつ進めて比べる。違ったら、その標本の番号を返す
const t = [0, 0];
const step = (a, b, n) => {
  const [x, y, u, v] = Array.from({ length: 4 }, () => new Float32Array(n));
  const t0 = performance.now();
  a.render(x, y, n);
  const t1 = performance.now();
  b.render(u, v, n);
  t[0] += t1 - t0;
  t[1] += performance.now() - t1;
  for (let i = 0; i < n; i++) if (!Object.is(x[i], u[i]) || !Object.is(y[i], v[i])) return i;
  return -1;
};

for (const name of only) {
  const SR = 48000, a = new A.ChipSynth(SR), b = new B.ChipSynth(SR);
  a.message({ song: A.SONGS[name], lib: A.INST });
  b.message({ song: B.SONGS[name], lib: B.INST });
  const c = B.compileSong(B.SONGS[name], B.INST).song;
  const sec = SEC || c.T / ((c.bpm / 60) * B.TPQ) + 5;
  t[0] = t[1] = 0;
  let at = -1;
  for (let s = 0; s < sec * SR && at < 0; s += 128) { const i = step(a, b, 128); if (i >= 0) at = (s + i) / SR; }
  if (at >= 0) bad++;
  console.log(at < 0 ? 'ok' : 'NG', name.padEnd(12), at < 0 ? `${sec.toFixed(0)} 秒 同じ` : `${at.toFixed(3)} 秒から違う`, `  1 秒の音に ${(t[0] / sec).toFixed(1)} → ${(t[1] / sec).toFixed(1)} ミリ秒`);
}

let seed = 1;
const rnd = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), pick = (a) => a[Math.floor(rnd() * a.length)];
for (const sr of [48000, 44100, 24000, 96000]) {
  const a = new A.ChipSynth(sr), b = new B.ChipSynth(sr);
  let s = 0, at = -1, n = 0;
  while (s < 30 * sr && at < 0) {
    if (!s || rnd() < 0.0012) {
      const name = pick(names), resume = rnd() < 0.5;
      a.message({ song: A.SONGS[name], lib: A.INST, name, resume });
      b.message({ song: B.SONGS[name], lib: B.INST, name, resume });
      n++;
    }
    const m = rnd() < 0.0008 ? { tempo: pick([1, 1.18, 0.9, 2]) } : rnd() < 0.0002 ? { stop: true } : null;
    if (m) { a.message(m); b.message(m); n++; }
    const len = rnd() < 0.97 ? 128 : pick([1, 7, 64, 256, 1000, 4096]);
    const i = step(a, b, len);
    if (i >= 0) at = (s + i) / sr;
    s += len;
  }
  if (at >= 0) bad++;
  console.log(at < 0 ? 'ok' : 'NG', `${sr} Hz・合図 ${n} 回`, at < 0 ? '同じ' : `${at.toFixed(3)} 秒から違う`);
}
console.log(bad ? `NG ${bad} 件` : 'ok 前の版と同じ音');
process.exit(bad ? 1 : 0);
