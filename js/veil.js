// =====================================================================
//  視認性アップモード（設定）：自機の攻撃を THIN 倍の濃さで描く（敵・敵弾・予告・ダメージの数字は変えない。値はユーザーが試して決めた）。
//  赤い竜の弾幕の間（自機が縮んでいる間）は、設定がオフでも同じ薄さにする。
//  攻撃の絵は、描くところがそれぞれ globalAlpha を入れ直すので、描く間だけ globalAlpha の入れ先を差し替えて、どの値にも倍率 K をかける。
//  オフのときは差し替えないので、重さは変わらない
// =====================================================================
import { save } from './save.js';

const GA = Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype, 'globalAlpha');
export const THIN = 0.5;
// いまの自機の攻撃の濃さ（1 でそのまま）。弾幕に入るとき・抜けるときは、自機の縮み（duel.mini 0〜1）に合わせてなめらかに変わる
export const thinOf = (g) => (save.settings.clear ? THIN : 1 - (1 - THIN) * ((g.duel && g.duel.mini) || 0));
let K = 1;
// ここから先に描くものを k 倍の濃さにする（1 で元に戻す）
export function veil(ctx, k = 1) {
  if (!Object.prototype.hasOwnProperty.call(ctx, 'globalAlpha')) {
    if (k === 1) return;
    Object.defineProperty(ctx, 'globalAlpha', { configurable: true, get() { return GA.get.call(this) / K; }, set(v) { GA.set.call(this, v * K); } });
  }
  const a = GA.get.call(ctx) / K;
  K = k;
  GA.set.call(ctx, a * K);
  if (k === 1) delete ctx.globalAlpha;
}
