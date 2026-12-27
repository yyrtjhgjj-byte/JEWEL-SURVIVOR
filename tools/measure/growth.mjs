// 「ふつうの育ち」のセーブを作る（表は js/intended.js）。measure の bosses.js・stages.js・dragons.js などが、ブラウザの中で読み込んで使う
import { growthAt, grown } from '/js/intended.js';
export { growthAt };
export async function setGrowth(save, v) {
  Object.assign(save, grown(v));
  save.settings.sfx = save.settings.bgm = 0;
}
