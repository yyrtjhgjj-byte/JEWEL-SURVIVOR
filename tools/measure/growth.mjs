// ステージごとの「ふつうの育ち」：STAGE 1 は工房ゼロ、STAGE 11 で工房が全部、そのあとは上位工房・研磨の練度・百獣（はじめの 7 体。あとの 4 体は全ステージのクリア後）が STAGE 22 までに半分育つ
// measure の bosses.js・stages.js・dragons.js などが、ブラウザの中で読み込んで使う。0〜1：工房の割合、1〜2：全部＋研磨と百獣の割合
export const growthAt = (no) => (no === 1 ? 0 : no <= 11 ? Math.min(1, 0.2 + (no - 2) * 0.09) : 1 + (no - 11) / 22);
export async function setGrowth(save, v) {
  const D = await import('/js/data.js'), B = await import('/js/beasts.js'), A = await import('/js/atelier.js');
  const more = Math.max(0, v - 1);
  save.upgrades = Object.fromEntries(D.SHOP.map((x) => [x.id, Math.round(x.max * Math.min(1, v))]));
  save.upgrades2 = more ? { startLv: 2, chestPlus: 1, lbUp: 1 } : {};
  save.jewels = {};
  Object.keys(A.MASTERY_BONUS).forEach((id, i, l) => { if (i < l.length * more) save.jewels[id] = { n: 40, best: 4, ct: 3, have: 0 }; });
  save.beasts = Object.fromEntries(B.BEAST_FIRST.map((id) => [id, Math.round(10 * more)]));
  save.settings.sfx = save.settings.bgm = 0;
}
