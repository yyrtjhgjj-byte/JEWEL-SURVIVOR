// 白鷲：翼を振り上げ、爪を先に立てて急降下してくる
import { Scene } from './kit.js';
import { Rig } from './rig.js';
import { eagle } from './bird.js';

export function aquila(f = 0) {
  const S = new Scene(), R = new Rig({ yaw: -30, pitch: 8, k: 90, c: [430, 590], at: [0, 0, 0], eye: 12 });
  eagle(S, R.sub([0, 0, 0], 0, f ? 12 : 4, 10), { up: f ? 1 : 0.35, open: 44, head: [-4, f ? 0 : 4, -12], reach: 1, tips: '#8aa4ff' });
  return S.finish({ fit: false, edge: '#d8e6ff', edgeA: 0.75, glow: [[500, 480, 480, '#6a8aff', 0.32]] });
}
