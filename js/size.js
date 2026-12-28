// 自機とボスの大きさの倍率 ◆（絵も当たりも。大きいと、弾のすき間を抜けられない）。me 自機、boss 第1〜4章のボス、dragon 第5章の竜。
// 赤い竜（stage.stg のステージ）は、戦いのほうで大きさを決めてあるので、自機も竜も 1 倍のまま
export const SIZE = { me: 0.7, boss: 0.65, dragon: 0.8 };
export const meSize = (g) => (g.stage.stg || (g.duel && g.duel.type === 'draco') ? 1 : SIZE.me);
// d：敵のデータ（data.js の ENEMIES）
export const bossSize = (st, d) => (st.stg || !(d.boss || d.segment) ? 1 : st.chapter === 5 || st.finale === 5 ? SIZE.dragon : SIZE.boss);
