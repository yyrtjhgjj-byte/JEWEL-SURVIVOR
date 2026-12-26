// =====================================================================
//  戦利品：各章の最後のステージの最終ボスを倒すと手に入る（ランク画面に並べる。絵は tools/loot/ で書き出した img/loot/）
//  持っているかどうかは、そのステージをクリアしたかで決める（セーブには何も足さない）
// =====================================================================
import { save } from './save.js';
import { STAGES } from './stages.js';

const LOOT = {
  1: { id: 'crown', name: '空っぽの王冠', text: 'ヴォイド・エンペラーの冠。のぞいても底が見えない。', color: '#8f6bff' },
  2: { id: 'bubble', name: '潰れた泡宇宙', text: 'アザトースが見ていた夢のひとつ。起きたので潰れた。', color: '#c78bff' },
  3: { id: 'sack', name: '七つ穴の皮袋', text: '渾沌の抜け殻。七日で開いた穴。', color: '#e08a3a' },
  4: { id: 'gold', name: '金塊', text: 'ウロボロスから採れた純金。もとは鉛。', color: '#f0c252' },
  5: { id: 'scale', name: '逆鱗', text: '赤い竜の喉に一枚だけ、逆さに生えた鱗。もう触っても怒られない。', color: '#ff5a46' },
};
// 章ごとの戦利品。stage はその章の最後のステージ
export function lootList() {
  return Object.entries(LOOT).map(([ch, l]) => {
    const stage = STAGES.filter((s) => s.chapter === +ch).pop();
    return { ...l, ch: +ch, stage, got: !!(save.stages[stage.id] && save.stages[stage.id].cleared) };
  });
}
export const lootOf = (stageId) => lootList().find((l) => l.stage.id === stageId);
export const lootImg = (id) => `img/loot/${id}.webp`;
