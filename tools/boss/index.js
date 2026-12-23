// 書き出すラスボスの絵の一覧。名前 → 1000×1000 のキャンバス（コマがあるものは「名前_コマ」）
import { kyuki } from './kyuki.js';
import { leoruber, leoviridis } from './leo.js';
import { aquila } from './aquila.js';
import { bufo } from './bufo.js';
import { rebis } from './rebis.js';
import { pavo } from './pavo.js';
import { homunculus } from './homunculus.js';
import { cthulhu } from './cthulhu.js';
import { kingyellow } from './kingyellow.js';
import { tokotsu } from './tokotsu.js';
import { totetsu } from './totetsu.js';
import { konton } from './konton.js';
import { dagon } from './dagon.js';
import { glaaki } from './glaaki.js';
import { monolith } from './monolith.js';
import { azathoth } from './azathoth.js';
const frames = (name, fn, n) => Object.fromEntries(Array.from({ length: n }, (_, f) => [`${name}_${f}`, () => fn(f)]));
export const BOSSES = { dagon, glaaki, monolith, leoruber, cthulhu, kingyellow, ...frames('kyuki', kyuki, 2), ...frames('tokotsu', tokotsu, 2), ...frames('totetsu', totetsu, 2), ...frames('konton', konton, 7), ...frames('azathoth', azathoth, 2), ...frames('leoviridis', leoviridis, 2), ...frames('aquila', aquila, 2), ...frames('bufo', bufo, 4), ...frames('rebis', rebis, 3), ...frames('pavo', pavo, 2), ...frames('homunculus', homunculus, 3) };
