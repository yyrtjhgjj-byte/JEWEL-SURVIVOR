// ============================================================
//  ボスの絵。tools/boss/ の計算で書き出した画像（img/bosses/*.webp）を読み込んで、敵の絵の代わりに貼る。
//  読み込めるまで（または読み込めないとき）は null を返し、呼ぶ側が enemy-art の絵で描く
// ============================================================
import { imgUrl } from './util.js';

// 絵の名前 → n コマの数（1 枚なら 1。2 枚以上は「名前_コマ.webp」）、
// c 当たり判定の円の中心に置く点（体のまんなか。画像の幅を 1 とした位置）、k 大きさの倍率（翼や尾で体が小さく見える絵は大きく）、
// raw 画像のまま貼る（敵の絵として先に描いておかない）
export const BOSS_ART = {
  boss1: { n: 1, c: [0.5, 0.55], k: 1.08 },
  boss2: { n: 1, c: [0.56, 0.55], k: 1.16 },
  boss3: { n: 1, c: [0.5, 0.5], k: 1.05 },
  prism: { n: 1, c: [0.52, 0.5], k: 0.96 },
  worm: { n: 1, c: [0.5, 0.5], k: 1.1 },
  wormseg: { n: 1, c: [0.5, 0.5], k: 0.9 },
  lich: { n: 1, c: [0.55, 0.5], k: 1.1 },
  emperor: { n: 3, c: [0.48, 0.52], k: 1.02 },
  dagon: { n: 1, c: [0.55, 0.5], k: 1.05 },
  cthulhu: { n: 1, c: [0.47, 0.5], k: 1 },
  glaaki: { n: 1, c: [0.48, 0.58], k: 1 },
  kingyellow: { n: 1, c: [0.48, 0.5], k: 1 },
  monolith: { n: 1, c: [0.5, 0.45], k: 1.05 },
  azathoth: { n: 2, c: [0.5, 0.5], k: 1.05 },
  piper: { n: 2, c: [0.55, 0.5], k: 1.1 },
  motherjelly: { n: 1, c: [0.42, 0.42], k: 1.14 },
  serpent: { n: 1, c: [0.5, 0.54], k: 1.08 },
  shoggoth: { n: 1, c: [0.52, 0.5], k: 1.06 },
  nightgaunt: { n: 1, c: [0.52, 0.5], k: 1.16 },
  lady: { n: 1, c: [0.5, 0.5], k: 1.12 },
  cassilda: { n: 1, c: [0.5, 0.5], k: 1.12 },
  outershoggoth: { n: 1, c: [0.52, 0.5], k: 1.06 },
  kelpie: { n: 1, c: [0.46, 0.5], k: 1.08 },
  byakheelord: { n: 1, c: [0.46, 0.54], k: 1.12 },
  halcore: { n: 1, c: [0.46, 0.46], k: 1.02 },
  migoqueen: { n: 1, c: [0.52, 0.5], k: 1.14 },
  yog: { n: 1, c: [0.5, 0.5], k: 1.06 },
  kyuei: { n: 1, c: [0.53, 0.53], k: 1.14 },
  taifu: { n: 1, c: [0.44, 0.5], k: 1.12 },
  fuki: { n: 1, c: [0.52, 0.5], k: 1.12 },
  shuda: { n: 1, c: [0.52, 0.52], k: 1.02 },
  atsuyu: { n: 1, c: [0.44, 0.5], k: 1.14 },
  sakushi: { n: 1, c: [0.48, 0.55], k: 1.12 },
  shuku: { n: 1, c: [0.52, 0.55], k: 1.12 },
  kotsu: { n: 1, c: [0.55, 0.52], k: 1.06 },
  kyuki: { n: 2, c: [0.46, 0.63], k: 1 },
  saturnus: { n: 1, c: [0.5, 0.52], k: 1.14 },
  iuppiter: { n: 1, c: [0.55, 0.52], k: 1.14 },
  mars: { n: 1, c: [0.47, 0.55], k: 1.12 },
  venus: { n: 1, c: [0.5, 0.5], k: 1.08 },
  mercurius: { n: 1, c: [0.6, 0.53], k: 1.2 },
  luna: { n: 1, c: [0.53, 0.5], k: 1.14 },
  sol: { n: 1, c: [0.5, 0.52], k: 1.12 },
  salamander: { n: 1, c: [0.5, 0.56], k: 1.16 },
  undine: { n: 1, c: [0.48, 0.52], k: 1.16 },
  sylph: { n: 1, c: [0.5, 0.48], k: 1.14 },
  gnome: { n: 1, c: [0.5, 0.62], k: 1.12 },
  corvus: { n: 1, c: [0.48, 0.44], k: 1.18 },
  pelican: { n: 1, c: [0.45, 0.52], k: 1.12 },
  phoenix: { n: 1, c: [0.5, 0.46], k: 1.16 },
  tokotsu: { n: 2, c: [0.42, 0.6], k: 1 },
  totetsu: { n: 2, c: [0.5, 0.45], k: 0.95 },
  konton: { n: 7, c: [0.44, 0.55], k: 0.98 },
  leoruber: { n: 1, c: [0.46, 0.52], k: 1 },
  leoviridis: { n: 2, c: [0.5, 0.5], k: 1 },
  bufo: { n: 4, c: [0.48, 0.7], k: 1.12 },
  aquila: { n: 2, c: [0.42, 0.55], k: 1.1 },
  rebis: { n: 3, c: [0.5, 0.5], k: 1.16 },
  pavo: { n: 2, c: [0.42, 0.58], k: 1.1 },
  homunculus: { n: 3, c: [0.53, 0.56], k: 1.05 },
  gehenna: { n: 1, c: [0.55, 0.6], k: 1.24 },
  zmey: { n: 3, c: [0.5, 0.6], k: 1.3 },
  zmeyhead: { n: 2, c: [0.5, 0.5], k: 0.96 },
  peluda: { n: 2, c: [0.51, 0.55], k: 1.42 },
  peludaball: { n: 1, c: [0.5, 0.5], k: 0.84 },
  peludatail: { n: 1, c: [0.5, 0.5], k: 0.8 },
  fafnir: { n: 3, c: [0.54, 0.6], k: 1.4 },
  fafnircrawl: { n: 5, c: [0.5, 0.5], k: 1 },
  ladon: { n: 3, c: [0.5, 0.62], k: 1.38 },
  ladonneck: { n: 2, c: [0.5, 0.5], k: 1 },
  ladonhead: { n: 2, c: [0.5, 0.5], k: 1 },
  // 0 は全身（図鑑・影）、1 奥の胴・2 手前の胴（ラン中。首は js/orochi.js が 1 本ずつ描く）
  orochi: { n: 3, c: [0.5, 0.58], k: 1.345, raw: true },
  orochineck: { n: 2, c: [0.5, 0.5], k: 1, raw: true },
  orochihead: { n: 2, c: [0.5, 0.5], k: 1, raw: true },
  orochiface: { n: 2, c: [0.5, 0.5], k: 1, raw: true },
  // ニーズヘッグ：全身（図鑑・影）と、js/nidhogg.js が組み立てる部品
  nidhogg: { n: 1, c: [0.5, 0.44], k: 1.3, raw: true },
  nidbody: { n: 1, c: [0.5, 0.5], k: 1, raw: true },
  nidhead: { n: 1, c: [0.5, 0.5], k: 1, raw: true },
  nidface: { n: 2, c: [0.5, 0.5], k: 1, raw: true },
  nidwing: { n: 2, c: [0.5, 0.5], k: 1, raw: true },
  nideagle: { n: 2, c: [0.5, 0.5], k: 1, raw: true },
  nidroot: { n: 3, c: [0.5, 0.5], k: 1, raw: true },
  // 赤い竜：全身（図鑑・影）と、js/draco-body.js が組み立てる部品
  draco: { n: 1, c: [0.49, 0.6], k: 1.5, raw: true },
  dracobody: { n: 1, c: [0.5, 0.5], k: 1, raw: true },
  dracowing: { n: 1, c: [0.5, 0.5], k: 1, raw: true },
  draconeck: { n: 2, c: [0.5, 0.5], k: 1, raw: true },
  dracohead: { n: 4, c: [0.5, 0.5], k: 1, raw: true },
  dracoface: { n: 2, c: [0.5, 0.5], k: 1, raw: true },
  dracocrown: { n: 3, c: [0.5, 0.5], k: 1, raw: true },
};
// ボスが途中で出す仲間のうち、描き込んだ絵を持つもの。ボスと一緒にランの始めに読み込む（書き忘れると、出てきたとき enemy-art の絵のままになる）
export const BOSS_MATES = { bufo: ['aquila'], worm: ['wormseg'], azathoth: ['piper'], zmey: ['zmeyhead'], peluda: ['peludaball', 'peludatail'], fafnir: ['fafnircrawl'], ladon: ['ladonneck', 'ladonhead'], orochi: ['orochineck', 'orochihead', 'orochiface'], nidhogg: ['nidbody', 'nidhead', 'nidface', 'nidwing', 'nideagle', 'nidroot'], draco: ['gehenna', 'dracobody', 'dracowing', 'draconeck', 'dracohead', 'dracoface', 'dracocrown'] };
const file = (type, f) => `img/bosses/${type}${BOSS_ART[type].n > 1 ? '_' + f : ''}.webp`;
export const bossFrames = (type) => (BOSS_ART[type] ? BOSS_ART[type].n : 0);
export const bossFrame = (type, frame) => Math.max(0, Math.min(frame, BOSS_ART[type].n - 1));

const pics = new Map();
export function bossPic(type, frame = 0) {
  if (!BOSS_ART[type]) return null;
  const im = pics.get(file(type, bossFrame(type, frame)));
  return im && im.complete && im.naturalWidth ? im : null;
}
// 敵の絵の枠（1 辺 S）に対して、体のまんなかを中心に貼るのに要る枠の倍率
export const bossRoom = (type) => { const { c, k } = BOSS_ART[type]; return 2 * k * Math.max(c[0], 1 - c[0], c[1], 1 - c[1]); };
// 原点に体のまんなかが来るように貼る。S はふつうの敵の絵の枠
export function drawBossPic(ctx, im, type, S) {
  const { c, k } = BOSS_ART[type];
  ctx.drawImage(im, -S * k * c[0], -S * k * c[1], S * k, S * k);
}
// 読み込んだ画像を手放す（ランの始め。ステージごとに要る絵が違うので溜めない）。types はこのランで使う絵の名前（残す）
export function dropBossArt(types = []) {
  const keep = new Set(types.filter((t) => BOSS_ART[t]).flatMap((t) => Array.from({ length: BOSS_ART[t].n }, (_, f) => file(t, f))));
  for (const k of pics.keys()) if (!keep.has(k)) pics.delete(k);
}
// types の絵を読み込む（first なら最初のコマだけ）。全部そろうか、失敗するかで終わる
export function loadBossArt(types, first) {
  return Promise.all(types.filter((t) => BOSS_ART[t]).flatMap((t) => Array.from({ length: first ? 1 : BOSS_ART[t].n }, (_, f) => {
    const p = file(t, f), had = pics.get(p);
    if (had) return had.ready;
    const im = new Image();
    pics.set(p, im);
    im.src = imgUrl(p);
    im.ready = im.decode().catch(() => { if (pics.get(p) === im) pics.delete(p); });
    return im.ready;
  })));
}
