// データ：宝石・ウェポン・チャーム・ジュエル・敵・工房・上位工房・実績・採掘と交換所・リミットブレイクの定義
// 経営の実績は、放置型に作り直したあとの会社（biz.js の v100 以降）だけで判定する
const bizOf = (s) => (s.biz && s.biz.v >= 100 ? s.biz : null);
const bizStat = (s, k) => { const b = bizOf(s); return (b && b.stat && b.stat[k]) || 0; };
import { STAGE_BY_ID } from './stages.js';
import { LEGENDS, legendsDone } from './legends-data.js';
import { drawCounts } from './util.js';
import { FIVE_NEED, fiveDone, wornOf } from './gear-core.js';

export const GEMS = {
  // ---------- 武器になるジュエル ----------
  ruby: {
    jp: 'ルビー', en: 'RUBY', word: '勇気', kana: 'ゆうき',
    color: '#ff2d55', light: '#ffb3c4', dark: '#8c0022', cut: 'round',
    lore: '燃え上がる勇気の紅玉。恐怖を焼き払い、前へ進む力を与える。',
  },
  sapphire: {
    jp: 'サファイア', en: 'SAPPHIRE', word: '友情', kana: 'ゆうじょう',
    color: '#2f6bff', light: '#b8ceff', dark: '#0a2380', cut: 'oval',
    lore: '友情の蒼玉。絆で結ばれた石が主を囲み、共に戦う。',
  },
  garnet: {
    jp: 'ガーネット', en: 'GARNET', word: '愛', kana: 'あい',
    color: '#d6145f', light: '#ff9cc6', dark: '#5a0026', cut: 'heart',
    lore: '愛の柘榴石。放たれた想いは敵を貫き、その命を少しだけ主へ還す。',
  },
  labradorite: {
    jp: 'ラブラドライト', en: 'LABRADORITE', word: '秘めた力', kana: 'ひめたちから',
    color: '#3fb6c9', light: '#d4fbff', dark: '#1b3f5c', cut: 'round', shimmer: true,
    lore: '秘めた力を宿す曹灰長石。気まぐれな雷がどこかへ落ちる。',
  },
  opal: {
    jp: 'オパール', en: 'OPAL', word: '奇跡', kana: 'きせき',
    color: '#f4e9ff', light: '#ffffff', dark: '#b9a4d6', cut: 'oval', rainbow: true,
    lore: '眠れる才能を目覚めさせる遊色の石。時に「奇跡」を起こす。',
  },
  amber: {
    jp: 'コハク', en: 'AMBER', word: '金運', kana: 'きんうん',
    color: '#ffab1a', light: '#ffe49a', dark: '#8f4a00', cut: 'drop',
    lore: '導く者の琥珀。金運を呼び、黄金の雨を降らせる。',
  },
  angelite: {
    jp: 'エンジェライト', en: 'ANGELITE', word: '癒し', kana: 'いやし',
    color: '#8cc8ff', light: '#eaf6ff', dark: '#3a70a8', cut: 'round',
    lore: '天使の光をまとう石。周囲の闇を静かに祓い、傷を癒す。',
  },
  diamond: {
    jp: 'ダイヤモンド', en: 'DIAMOND', word: 'カリスマ', kana: 'カリスマ',
    color: '#e6fbff', light: '#ffffff', dark: '#7fa9c2', cut: 'round',
    lore: '誰もが焦がれる金剛石。放たれる輝きは全方位を切り裂く。',
  },
  emerald: {
    jp: 'エメラルド', en: 'EMERALD', word: '幸福と調和', kana: 'しあわせ',
    color: '#12c46e', light: '#a6ffd0', dark: '#005a2c', cut: 'emerald',
    lore: '幸福と調和の翠玉。足元に咲く光の野が闇を蝕む。',
  },
  rhodochrosite: {
    jp: 'インカローズ', en: 'INCA ROSE', word: '情熱', kana: 'じょうねつ',
    color: '#ff5f8a', light: '#ffc6d6', dark: '#9c1f45', cut: 'round',
    lore: '情熱のインカローズ。進む先のすべてを焼き尽くす。',
  },
  kyanite: {
    jp: 'カイヤナイト', en: 'KYANITE', word: '決断', kana: 'けつだん',
    color: '#2250e0', light: '#9fb8ff', dark: '#0a1a66', cut: 'long',
    lore: '決断の藍晶石。迷わず最強の敵を穿つ一条の槍。',
  },
  aquamarine: {
    jp: 'アクアマリン', en: 'AQUAMARINE', word: '安らぎ', kana: 'やすらぎ',
    color: '#3fe0da', light: '#cffffd', dark: '#0f6f76', cut: 'emerald',
    lore: '安らぎの藍玉。静かな波紋が敵を押し返す。',
  },

  alexandrite: {
    jp: 'アレキサンドライト', en: 'ALEXANDRITE', word: '夢の実現', kana: 'ゆめ',
    color: '#1fb58a', light: '#ff9ab8', dark: '#5a1640', cut: 'oval',
    lore: '光によって色を変える希少石。放たれた光弾は敵を追い続け、翠と紅の二つの顔を持つ。',
  },
  tourmaline: {
    jp: 'トルマリン', en: 'TOURMALINE', word: '絆と冒険', kana: 'きずな',
    color: '#ff5f9a', light: '#c8ffd8', dark: '#1d7a45', cut: 'long',
    lore: '桃と翠が同居する電気石。放たれた雷光は敵から敵へ跳ね渡り、冒険を続ける。',
  },
  moonstone: {
    jp: 'ムーンストーン', en: 'MOONSTONE', word: '魅力', kana: 'みりょく',
    color: '#c9d8ff', light: '#ffffff', dark: '#5b6fb0', cut: 'oval',
    lore: '青い月光を宿す石。三日月の刃は往復し、触れた敵を魅了して同士討ちさせる。',
  },

  // ---------- チャーム（パッシブ）になるジュエル ----------
  topaz: { jp: 'トパーズ', en: 'TOPAZ', word: '自信', kana: 'じしん', color: '#ffc21a', light: '#fff0a8', dark: '#9a6200', cut: 'oval',
    lore: '自信の黄玉。揺るがぬ確信が、放つ一撃すべてを重くする。' },
  jasper: { jp: 'ジャスパー', en: 'JASPER', word: '強い意志', kana: 'つよいいし', color: '#d4552a', light: '#ffb592', dark: '#6e210a', cut: 'round',
    lore: '強い意志の碧玉。折れない心が、身体をも頑丈にする。' },
  nephrite: { jp: 'ネフライト', en: 'NEPHRITE', word: 'チームワーク', kana: 'チームワーク', color: '#52b35a', light: '#c4f5c0', dark: '#1d5a22', cut: 'drop',
    lore: 'チームワークの軟玉。仲間の数だけ、放たれる光も増えていく。' },
  milkyquartz: { jp: 'ミルキークオーツ', en: 'MILKY QUARTZ', word: '思いやり', kana: 'おもいやり', color: '#f4f1ff', light: '#ffffff', dark: '#bdb4dc', cut: 'heart',
    lore: '思いやりの乳白石。やわらかな光が、手の届く範囲を広げる。' },
  coral: { jp: 'サンゴ', en: 'CORAL', word: '守護と幸運', kana: 'まもりとこううん', color: '#ff7a66', light: '#ffd0c7', dark: '#a3301f', cut: 'drop',
    lore: '海が育んだ守護と幸運の石。思わぬ幸運と会心の一撃を呼び込む。' },
  iolite: { jp: 'アイオライト', en: 'IOLITE', word: 'リフレッシュ', kana: 'リフレッシュ', color: '#6c5ce7', light: '#cfc8ff', dark: '#2a1f82', cut: 'oval',
    lore: 'リフレッシュの菫青石。澄んだ心が、次の一手を早くする。' },
  prase: { jp: 'クリソプレーズ', en: 'CHRYSOPRASE', word: '勉強', kana: 'べんきょう', color: '#7cb35a', light: '#d6f5bf', dark: '#355a1f', cut: 'emerald',
    lore: '学びの石。倒した敵の一体一体から、より多くを学び取る。' },
  granite: { jp: 'グラナイト', en: 'GRANITE', word: '安心', kana: 'あんしん', color: '#b7aca3', light: '#f3ede8', dark: '#5c534c', cut: 'emerald',
    lore: '安心の花崗岩。大地のように揺るがず、主を攻撃から守る。' },
  coal: { jp: 'コール', en: 'COAL', word: '忍耐', kana: 'にんたい', color: '#4a4a58', light: '#a9a9c2', dark: '#15151c', cut: 'round',
    lore: '忍耐の石炭。燃え尽きることなく、静かに傷を癒し続ける。' },
  titanite: { jp: 'チタナイト', en: 'TITANITE', word: '仕事運', kana: 'しごとうん', color: '#c9d63a', light: '#f6ffb0', dark: '#5f6a00', cut: 'long',
    lore: '仕事運の榍石。働きに見合った報酬を約束する。' },
  redberyl: { jp: 'レッドベリル', en: 'RED BERYL', word: '心身の浄化', kana: 'じょうか', color: '#e0245e', light: '#ffa3c0', dark: '#6b0626', cut: 'emerald',
    lore: '心身を浄化する赤い緑柱石。散らばった輝きを主のもとへ呼び寄せる。' },
  turquoise: { jp: 'ターコイズ', en: 'TURQUOISE', word: '勇気', kana: 'ゆうき', color: '#2fc9b8', light: '#b8fff4', dark: '#0f6b66', cut: 'round',
    lore: '旅人を守る勇気のトルコ石。受ける痛みを和らげる。' },
  peridot: { jp: 'ペリドット', en: 'PERIDOT', word: 'ポジティブ', kana: 'まえむき', color: '#9be22e', light: '#e4ffb2', dark: '#3f6a00', cut: 'oval',
    lore: '前向きな橄欖石。踏み出す足も、放つ光も軽くする。' },
  citrine: { jp: 'シトリン', en: 'CITRINE', word: '商売繁盛', kana: 'しょうばいはんじょう', color: '#f2a41e', light: '#ffe6a0', dark: '#8a4a00', cut: 'emerald',
    lore: '商売繁盛の黄水晶。倒した敵から、次々と富がこぼれ落ちる。' },

  // 敵のスプライトにも使う（color は暗いので、自機の光や画面の縁取りは glow を使う）
  obsidian: { jp: 'オブシディアン', en: 'OBSIDIAN', word: '不屈', kana: 'ふくつ', color: '#3a2350', light: '#9b6fd0', dark: '#0d0414', glow: '#a77be0', cut: 'round',
    lore: '溶岩が一瞬で凍りついた黒曜の刃。深い闇の中でも、決して折れない。' },
  pectolite: { jp: 'ラリマー', en: 'LARIMAR', word: '平和', kana: 'へいわ', color: '#4cc3e8', light: '#d6f6ff', dark: '#13698f', cut: 'cabOval',
    lore: '平和の曹灰針石。カリブの海の色をした石からイルカが跳ね、癒しのしずくを散らす。' },
  amethyst: { jp: 'アメジスト', en: 'AMETHYST', word: '誠実', kana: 'せいじつ', color: '#9b5de5', light: '#e4ccff', dark: '#3f1470', cut: 'oval',
    lore: '誠実の紫水晶。一度狙った敵に結晶を撃ち込み続け、育ちきったところで砕く。' },
  malachite: { jp: 'マラカイト', en: 'MALACHITE', word: '身代わり', kana: 'みがわり', color: '#14a35c', light: '#8ff0bd', dark: '#04402a', cut: 'sphere',
    lore: '身代わりの孔雀石。主が倒れたとき、一度だけ代わりに砕けて命をつなぐ。' },
};

// ---------------------------------------------------------------------
//  武器
//  base: Lv1 の性能 / levels: Lv2〜8 で加算 / evo: 進化
//  dmgMul: 火力の係数（tools/measure/weapons.js で、群れと単体の総合点をそろえる） / lowBoost: 低いレベルの補正
// ---------------------------------------------------------------------
export const WEAPONS = {
  ruby: {
    gem: 'ruby', name: 'ブレイブ・バレット',
    dmgMul: 1.65,
    lowBoost: 0.81, // 低レベル時の補正（Lv1 で ×1.81、Lv8 で ×1）
    desc: '最も近い敵へ紅玉の弾丸を撃ち込む',
    base: { dmg: 95, cd: 1.1, amount: 1, speed: 1, pierce: 0, area: 1, life: 1.4 },
    levels: [
      { dmg: 35, t: 'ダメージ +35' },
      { amount: 1, t: '弾数 +1' },
      { pierce: 1, cd: -0.1, t: '貫通 +1 / 連射速度アップ' },
      { dmg: 55, t: 'ダメージ +55' },
      { amount: 1, t: '弾数 +1' },
      { cd: -0.15, t: '連射速度アップ' },
      { dmg: 90, pierce: 1, t: 'ダメージ +90 / 貫通 +1' },
    ],
    evo: {
      mul: 0.54, with: 'jasper', name: 'ブレイブハート・バースト',
      desc: '着弾時に爆発。HP50%未満でダメージ2倍',
    },
  },
  sapphire: {
    gem: 'sapphire', name: 'ボンド・オービット',
    dmgMul: 2.89,
    lowBoost: -0.1, // 低レベル時の補正（Lv1 で ×0.9、Lv8 で ×1）
    desc: '周囲を旋回する蒼玉。近くの敵へ援護射撃も行う',
    base: { dmg: 85, cd: 1.8, amount: 2, speed: 1, area: 1, duration: 4 },
    levels: [
      { dmg: 25, speed: 0.3, t: 'ダメージ +25 / 回転速度アップ' },
      { duration: 0.5, area: 0.15, t: '持続・範囲アップ' },
      { amount: 1, t: 'オーブ +1' },
      { dmg: 35, t: 'ダメージ +35' },
      { duration: 0.5, area: 0.15, t: '持続・範囲アップ' },
      { dmg: 40, t: 'ダメージ +40' },
      { amount: 1, dmg: 30, t: 'オーブ +1 / ダメージ +30' },
    ],
    evo: { mul: 0.65, with: 'nephrite', lbSkip: ['cd', 'dur'], name: 'エターナル・ボンド', desc: '二重の軌道が途切れることなく回り続け、蒼玉がそれぞれ攻撃する' },
  },
  garnet: {
    gem: 'garnet', name: 'アムール・ハート',
    dmgMul: 2.19,
    lowBoost: -0.11, // 低レベル時の補正（Lv1 で ×0.89、Lv8 で ×1）
    desc: '放物線を描くハートを投擲。命中するとHPを吸収',
    base: { dmg: 150, cd: 1.5, amount: 1, speed: 1, area: 1, pierce: 4 },
    levels: [
      { dmg: 45, t: 'ダメージ +45' },
      { area: 0.2, pierce: 2, t: 'サイズアップ / 貫通 +2' },
      { amount: 1, t: '投擲数 +1' },
      { dmg: 55, cd: -0.15, t: 'ダメージ +55 / 投擲速度アップ' },
      { pierce: 3, t: '貫通 +3' },
      { dmg: 70, t: 'ダメージ +70' },
      { amount: 1, t: '投擲数 +1' },
    ],
    evo: { mul: 1.07, with: 'milkyquartz', lbSkip: ['cd', 'speed'], name: 'アムール・テンペスト', desc: '周囲にハートが降り注ぐ。吸収量アップ' },
  },
  labradorite: {
    gem: 'labradorite', name: 'ヒドゥン・ボルト',
    dmgMul: 1.3,
    lowBoost: -0.3, // 低レベル時の補正（Lv1 で ×0.7、Lv8 で ×1）
    desc: '画面内のランダムな敵へ落雷',
    base: { dmg: 190, cd: 2.2, amount: 2, area: 1 },
    levels: [
      { dmg: 60, t: 'ダメージ +60' },
      { area: 0.25, t: '爆発範囲アップ' },
      { amount: 1, cd: -0.2, t: '落雷数 +1 / クールダウン短縮' },
      { dmg: 70, t: 'ダメージ +70' },
      { area: 0.25, t: '爆発範囲アップ' },
      { dmg: 90, cd: -0.2, t: 'ダメージ +90 / クールダウン短縮' },
      { amount: 1, t: '落雷数 +1' },
    ],
    evo: { mul: 1.54, with: 'iolite', name: 'ヒドゥン・ストーム', desc: '落雷が次々と敵を連鎖する' },
  },
  opal: {
    gem: 'opal', name: 'ミラクル・プリズム',
    dmgMul: 2.33,
    lowBoost: 0.2, // 低レベル時の補正（Lv1 で ×1.2、Lv8 で ×1）
    desc: '回転する虹色の光線。確率で10倍ダメージの「奇跡」',
    base: { dmg: 45, cd: 3.5, amount: 1, area: 1, speed: 1, duration: 2 },
    levels: [
      { dmg: 15, t: 'ダメージ +15' },
      { duration: 0.5, t: '照射時間アップ' },
      { area: 0.2, t: '射程アップ' },
      { amount: 1, t: 'ビーム +1' },
      { dmg: 20, cd: -0.3, t: 'ダメージ +20 / クールダウン短縮' },
      { duration: 0.5, area: 0.2, t: '照射時間・射程アップ' },
      { dmg: 40, t: 'ダメージ +40' },
    ],
    evo: { mul: 0.52, with: 'coral', lbSkip: ['cd', 'dur'], name: 'ミラクル・スペクトラム', desc: '常時照射。奇跡の発生率が大幅アップ' },
  },
  amber: {
    gem: 'amber', name: 'ゴールド・レイン',
    dmgMul: 1.66,
    lowBoost: -0.25, // 低レベル時の補正（Lv1 で ×0.75、Lv8 で ×1）
    desc: '敵の頭上に金貨を落とす。このウェポンで倒すとコインをドロップ',
    base: { dmg: 120, cd: 1.7, amount: 2, area: 1 },
    levels: [
      { dmg: 40, t: 'ダメージ +40' },
      { area: 0.2, t: '範囲アップ' },
      { amount: 1, cd: -0.2, t: '金貨 +1 / クールダウン短縮' },
      { dmg: 50, t: 'ダメージ +50' },
      { area: 0.2, t: '範囲アップ' },
      { dmg: 70, t: 'ダメージ +70' },
      { amount: 1, t: '金貨 +1' },
    ],
    evo: { mul: 1.53, with: 'titanite', name: 'ゴールデン・ジャックポット', desc: '金貨の豪雨。確率で777ジャックポットが発生' },
  },
  angelite: {
    gem: 'angelite', name: 'セラフ・オーラ',
    dmgMul: 2.68,
    lowBoost: 0.55, // 低レベル時の補正（Lv1 で ×1.55、Lv8 で ×1）
    desc: '周囲に光のオーラを展開。接近した敵にダメージ、自身はHPを回復し続ける。HP30%未満でオーラが広がり回復3倍',
    base: { dmg: 25, cd: 0.5, area: 1, knock: 0.4 },
    levels: [
      { area: 0.15, t: '範囲アップ' },
      { dmg: 10, t: 'ダメージ +10' },
      { cd: -0.05, t: 'ヒット間隔短縮' },
      { area: 0.15, t: '範囲アップ' },
      { dmg: 12, t: 'ダメージ +12' },
      { area: 0.15, t: '範囲アップ' },
      { dmg: 15, cd: -0.05, t: 'ダメージ +15 / ヒット間隔短縮' },
    ],
    evo: { mul: 1.86, with: 'redberyl', name: 'サンクチュアリ', desc: '聖域化。敵を減速させ、弱った敵を即座に浄化する。回復量アップ' },
  },
  diamond: {
    gem: 'diamond', name: 'ブリリアント・カット',
    dmgMul: 3.83,
    lowBoost: -0.48, // 低レベル時の補正（Lv1 で ×0.52、Lv8 で ×1）
    desc: '金剛石の破片を全方位へ炸裂させる',
    base: { dmg: 90, cd: 1.4, amount: 5, speed: 1, pierce: 1, life: 0.5 },
    levels: [
      { dmg: 30, t: 'ダメージ +30' },
      { pierce: 1, t: '貫通 +1' },
      { amount: 1, t: '破片 +1' },
      { dmg: 35, cd: -0.15, t: 'ダメージ +35 / クールダウン短縮' },
      { life: 0.2, t: '射程アップ' },
      { dmg: 45, t: 'ダメージ +45' },
      { amount: 2, t: '破片 +2' },
    ],
    evo: { mul: 0.27, with: 'topaz', name: 'スターダスト・カリスマ', desc: '螺旋状に破片を連射。全弾クリティカル' },
  },
  emerald: {
    gem: 'emerald', name: 'ハーモニー・フィールド',
    dmgMul: 1.59,
    lowBoost: -0.25, // 低レベル時の補正（Lv1 で ×0.75、Lv8 で ×1）
    desc: '地面に光のクローバー畑を展開し、上の敵に継続ダメージ。畑で倒した敵がまれにアイテムを落とす',
    base: { dmg: 40, cd: 2.6, amount: 1, area: 1, duration: 2.5 },
    levels: [
      { dmg: 6, t: 'ダメージ +6' },
      { area: 0.2, t: '範囲アップ' },
      { amount: 1, duration: 0.5, t: 'フィールド +1 / 持続アップ' },
      { dmg: 8, cd: -0.3, t: 'ダメージ +8 / クールダウン短縮' },
      { area: 0.2, t: '範囲アップ' },
      { dmg: 8, t: 'ダメージ +8' },
      { amount: 1, t: 'フィールド +1' },
    ],
    evo: { mul: 1.4, with: 'granite', name: 'エデン・ガーデン', desc: '範囲拡大＋敵を減速。アイテムが出やすくなる' },
  },
  rhodochrosite: {
    gem: 'rhodochrosite', name: 'パッション・フレイム',
    dmgMul: 2.66,
    lowBoost: 0.49, // 低レベル時の補正（Lv1 で ×1.49、Lv8 で ×1）
    desc: '進行方向へ炎を放射する',
    base: { dmg: 22, cd: 2.2, amount: 1, area: 1, duration: 1.2 },
    levels: [
      { dmg: 6, t: 'ダメージ +6' },
      { duration: 0.4, t: '放射時間アップ' },
      { area: 0.2, t: '射程アップ' },
      { amount: 1, t: '炎の幅アップ' },
      { dmg: 8, cd: -0.3, t: 'ダメージ +8 / クールダウン短縮' },
      { duration: 0.4, t: '放射時間アップ' },
      { dmg: 10, area: 0.2, t: 'ダメージ +10 / 射程アップ' },
    ],
    evo: { mul: 0.73, with: 'peridot', lbSkip: ['cd', 'dur'], name: 'パッション・インフェルノ', desc: '前方へ絶え間なく噴き出す業火。射程が伸び、炎の先は燃え続ける' },
  },
  kyanite: {
    gem: 'kyanite', name: 'ディサイシブ・ランス',
    dmgMul: 1.54,
    lowBoost: -0.36, // 低レベル時の補正（Lv1 で ×0.64、Lv8 で ×1）
    desc: '最もHPの高い敵へ槍を投擲。無限貫通',
    base: { dmg: 300, cd: 2.2, amount: 1, speed: 1, area: 1 },
    levels: [
      { dmg: 60, t: 'ダメージ +60' },
      { cd: -0.2, t: 'クールダウン短縮' },
      { amount: 1, t: '槍 +1' },
      { dmg: 80, area: 0.2, t: 'ダメージ +80 / サイズアップ' },
      { cd: -0.2, t: 'クールダウン短縮' },
      { amount: 1, t: '槍 +1' },
      { dmg: 120, t: 'ダメージ +120' },
    ],
    evo: { mul: 1.64, with: 'prase', name: 'ディサイシブ・ブレード', desc: '命中時に4本へ分裂する' },
  },
  aquamarine: {
    gem: 'aquamarine', name: 'タイダル・ウェーブ',
    dmgMul: 1.61,
    lowBoost: 0.85, // 低レベル時の補正（Lv1 で ×1.85、Lv8 で ×1）
    areaMul: 0.8, // 範囲の係数（AREA_K とは別に掛ける）
    desc: '周囲に波動を放ち、敵を押し返す',
    base: { dmg: 70, cd: 2.4, amount: 1, area: 1, knock: 2 },
    levels: [
      { dmg: 25, t: 'ダメージ +25' },
      { area: 0.15, t: '範囲アップ' },
      { cd: -0.3, t: 'クールダウン短縮' },
      { amount: 1, t: '波動 +1' },
      { dmg: 30, t: 'ダメージ +30' },
      { area: 0.2, t: '範囲アップ' },
      { dmg: 40, cd: -0.3, t: 'ダメージ +40 / クールダウン短縮' },
    ],
    evo: { mul: 1.61, with: 'coal', name: 'アビサル・タイド', desc: '深海の圧力。命中した敵を泡で拘束する' },
  },
  alexandrite: {
    gem: 'alexandrite', name: 'ドリーム・シフト',
    dmgMul: 1.87,
    lowBoost: -0.28, // 低レベル時の補正（Lv1 で ×0.72、Lv8 で ×1）
    desc: '敵を追尾する光弾を放つ。翠の弾は貫通、紅の弾は爆発と交互に変化',
    base: { dmg: 110, cd: 1.5, amount: 2, speed: 1, pierce: 1, area: 1, life: 2.2 },
    levels: [
      { dmg: 30, t: 'ダメージ +30' },
      { amount: 1, t: '光弾 +1' },
      { area: 0.2, t: '爆発範囲アップ' },
      { dmg: 40, cd: -0.15, t: 'ダメージ +40 / クールダウン短縮' },
      { pierce: 1, t: '貫通 +1' },
      { dmg: 50, t: 'ダメージ +50' },
      { amount: 1, t: '光弾 +1' },
    ],
    evo: { mul: 1.14, with: 'turquoise', name: 'ポッシビリティ', desc: '翠と紅が同時に宿る。全弾が貫通しつつ爆発し、追尾性能も上昇' },
  },
  tourmaline: {
    gem: 'tourmaline', name: 'ボンド・リコシェ',
    dmgMul: 1.3,
    lowBoost: 0.31, // 低レベル時の補正（Lv1 で ×1.31、Lv8 で ×1）
    desc: '命中するたびに近くの敵へ跳ね移る雷光を放つ',
    base: { dmg: 100, cd: 1.3, amount: 1, speed: 1, bounce: 3, area: 1 },
    levels: [
      { bounce: 1, t: '跳弾 +1' },
      { dmg: 30, t: 'ダメージ +30' },
      { amount: 1, t: '雷光 +1' },
      { bounce: 2, t: '跳弾 +2' },
      { dmg: 40, cd: -0.15, t: 'ダメージ +40 / クールダウン短縮' },
      { bounce: 2, t: '跳弾 +2' },
      { dmg: 50, amount: 1, t: 'ダメージ +50 / 雷光 +1' },
    ],
    evo: { mul: 1.25, with: 'citrine', name: 'グランド・アドベンチャー', desc: '跳弾が大幅に増え、跳ねるたびに分岐する' },
  },
  moonstone: {
    gem: 'moonstone', name: 'ルナ・ハロ',
    dmgMul: 1.49,
    lowBoost: -0.12, // 低レベル時の補正（Lv1 で ×0.88、Lv8 で ×1）
    desc: '往復する三日月の刃。命中した敵を確率で魅了し、他の敵を襲わせる',
    base: { dmg: 90, cd: 1.8, amount: 1, speed: 1, area: 1, charm: 0.12 },
    levels: [
      { dmg: 25, t: 'ダメージ +25' },
      { area: 0.2, t: 'サイズアップ' },
      { amount: 1, t: '刃 +1' },
      { charm: 0.06, t: '魅了率アップ' },
      { dmg: 35, cd: -0.2, t: 'ダメージ +35 / クールダウン短縮' },
      { area: 0.2, charm: 0.06, t: 'サイズ・魅了率アップ' },
      { amount: 1, dmg: 40, t: '刃 +1 / ダメージ +40' },
    ],
    evo: { mul: 2.18, with: 'milkyquartz', name: 'フルムーン・グレイス', desc: '満月が周囲を巡り、魅了された敵は解除時に爆ぜる' },
  },
  obsidian: {
    gem: 'obsidian', name: 'ヴォルカニック・エッジ',
    dmgMul: 2.86,
    lowBoost: 0.1, // 低レベル時の補正（Lv1 で ×1.1、Lv8 で ×1）
    desc: '黒曜の刃で間近の敵を薙ぎ払う。一撃は重いが、会心は出にくい',
    base: { dmg: 160, cd: 1.6, amount: 1, area: 1 },
    levels: [
      { dmg: 50, t: 'ダメージ +50' },
      { area: 0.15, t: '範囲アップ' },
      { amount: 1, t: '斬撃 +1' },
      { dmg: 60, cd: -0.2, t: 'ダメージ +60 / クールダウン短縮' },
      { area: 0.15, t: '範囲アップ' },
      { dmg: 80, t: 'ダメージ +80' },
      { amount: 1, t: '斬撃 +1' },
    ],
    evo: { mul: 1.4, with: 'granite', name: 'アンブレイカブル・エッジ', desc: '全周を薙ぎ払い、斬った跡に闇の裂け目を残す' },
  },
  pectolite: {
    gem: 'pectolite', name: 'ピースフル・ドルフィン',
    dmgMul: 1.7,
    lowBoost: 0.5, // 低レベル時の補正（Lv1 で ×1.5、Lv8 で ×1）
    desc: 'イルカが近くの敵へ跳びかかる。当たった敵から癒しのしずくが飛び散り、拾うとHP回復',
    base: { dmg: 70, cd: 1.6, amount: 1, speed: 1, area: 1 },
    levels: [
      { dmg: 25, t: 'ダメージ +25' },
      { amount: 1, t: 'イルカ +1' },
      { area: 0.15, cd: -0.15, t: '範囲アップ / ジャンプの間隔短縮' },
      { dmg: 35, t: 'ダメージ +35' },
      { amount: 1, t: 'イルカ +1' },
      { dmg: 45, cd: -0.15, t: 'ダメージ +45 / ジャンプの間隔短縮' },
      { dmg: 50, area: 0.15, t: 'ダメージ +50 / 範囲アップ' },
    ],
    evo: { mul: 0.65, with: 'redberyl', name: 'パシフィック・ポッド', desc: 'イルカの群れが次々と跳ね、着水の波で周りの敵を巻き込む。しずくが出やすく、回復量もアップ' },
  },
  amethyst: {
    gem: 'amethyst', name: 'フェイスフル・ジオード',
    dmgMul: 1.6,
    lowBoost: 0.4, // 低レベル時の補正（Lv1 で ×1.4、Lv8 で ×1）
    desc: 'ボスやHPの高い敵を狙い続け、紫水晶の結晶を撃ち込む。結晶が5つ育つと砕けて大ダメージ',
    base: { dmg: 60, cd: 1.0, amount: 1, speed: 1, area: 1 },
    levels: [
      { dmg: 20, t: 'ダメージ +20' },
      { amount: 1, t: '結晶 +1' },
      { cd: -0.15, t: '連射速度アップ' },
      { dmg: 30, t: 'ダメージ +30' },
      { area: 0.2, t: '砕けたときの範囲アップ' },
      { dmg: 40, cd: -0.15, t: 'ダメージ +40 / 連射速度アップ' },
      { amount: 1, t: '結晶 +1' },
    ],
    evo: { mul: 1.05, with: 'jasper', name: 'ヴァイオレット・オース', desc: '結晶が4つで砕け、砕けた欠片が周りの敵へ飛び散る' },
  },
};
export const WEAPON_IDS = Object.keys(WEAPONS);
// 賢者の石（ラピス・フィロソフォルム）：span 秒ごとにほかのウェポンに変化する（動きは philos.js）。
// GEMS・WEAPONS・CHARACTERS には数え上げられない形で足す（Object.keys に出ないので、図鑑・コレクション・実績・候補・選択の一覧には載らず、id で引いたときだけ見つかる）。
// 変化したウェポンに掛ける倍率：dmg 威力（Lv1〜Lv4 以上。始めから 4 枠ぶんだと強すぎるので、4 枠が埋まっていくのに合わせて増やす。CHAOS は weapons.js の stoneMul）・area 攻撃範囲（上限 AREA_CAP の中で掛かる）・dur 持続
export const PHILOS = { id: 'philos', span: 3, hp: 0.5, dmg: [1.1, 2.2, 3.3, 4.5], area: 1.5, dur: 1.5, cost: 1000000 };
const hide = (o, v) => Object.defineProperty(o, PHILOS.id, { value: v, enumerable: false });
hide(GEMS, { jp: 'ラピス・フィロソフォルム', en: 'LAPIS PHILOSOPHORUM', word: '完全', kana: 'かんぜん', color: '#c80a1e', light: '#ff9a8c', dark: '#3a0006', glow: '#ff2436', cut: 'round',
  lore: '完全なる賢者の石。黒・白・黄を経て至った赤の極致は、あらゆる宝石の姿を写しとる。' });
hide(WEAPONS, {
  gem: 'philos', name: 'トランスミューテーション',
  desc: '3秒ごとに、ほかのウェポンのどれかに変化する',
  // 威力・間隔などは変化したウェポンのもの。ここの項目は、リミットブレイクの候補を選ぶのに使う（LIMIT_BREAK の need）
  base: { dmg: 100, cd: 1, amount: 1, speed: 1, area: 1, duration: 1 },
  levels: [2, 3, 4, 5, 6, 7, 8].map((n) => ({ t: `Lv${n} のウェポンに変化する${PHILOS.dmg[n - 1] ? ` / 威力 ×${PHILOS.dmg[n - 1]}` : ''}` })),
  evo: { mul: 1, name: 'マグヌム・オプス', desc: '3秒ごとに、進化したウェポンのどれかに変化する' },
});
export const WEAPON_MAX = 8;
// クリティカルのダメージの倍率（critDmg はこれに掛かる）
export const CRIT_MUL = 2.5;
// 攻撃範囲の上限（キャラ・工房・チャーム・秘宝などの合計と、武器ごとのリミットブレイクを掛けた値）。超えた分は攻撃力に変える（game.js の computeStats）
export const AREA_CAP = 2;
// 弾が飛ぶ速さの上限（px/秒）。弾速はリミットブレイクでいくらでも重なるので、これが無いと 1〜2 コマで画面の外へ出て見えなくなる
export const SHOT_VMAX = 2400;
// 弾速 1 倍のときの、弾の速さ（px/秒）。弾速を掛けて SHOT_VMAX に届いたウェポンには、リミットブレイクの弾速を出さない（shotFull）。
// 弾が直接飛ばないもの（ガーネットの投げ上げ・オパールの回転・ペクトライトの跳躍）は、弾速を上げても火力が伸びなくなる所に合わせた値
export const SHOT_V = {
  ruby: 480, sapphire: 420, garnet: 600, opal: 480, diamond: 420, kyanite: 650, alexandrite: 260, tourmaline: 520, moonstone: 360, pectolite: 600, amethyst: 760, philos: 260,
};
export const shotFull = (id, speed) => SHOT_V[id] * speed >= SHOT_VMAX;
// 撃つ間隔の下限（秒）。進化したルビーは、クールダウンに RUBY_EVO_CD を掛けた間隔で撃ち、下限も長い。
// 下限に届いたウェポンには、リミットブレイクのクールダウンを出さない（cdFull）
export const CD_MIN = 0.08, RUBY_EVO_CD = 0.55, RUBY_EVO_MIN = 0.2;
export const cdFull = (id, evo, cd) => (id === 'ruby' && evo ? cd * RUBY_EVO_CD <= RUBY_EVO_MIN : cd <= CD_MIN);
// 攻撃範囲の伸びの係数：表示の数値（+3.5% など）はそのままで、実際の伸びはこの係数を掛けた分だけにする（範囲のインフレを抑える）
// 狭める側（分光プリズムの谷など）はそのまま
export const AREA_K = 0.8;
export const areaEff = (a) => (a > 1 ? 1 + (a - 1) * AREA_K : a);
// リミットブレイク：Lv8（進化済みを含む）の武器を、レベルアップのたびに少しずつ強化する
// need：その武器が持っている性能だけを候補にする。max：1 つの武器で強化できる回数の上限。cap：1 つの武器で重ねられる量の上限
// 進化後に使わなくなる性能は、WEAPONS の evo.lbSkip で候補から外す
export const LIMIT_BREAK = [
  { k: 'dmg', v: 0.06, t: 'ダメージ +6%', w: 5 },
  { k: 'cd', v: 0.03, t: 'クールダウン短縮 3%', w: 3, cap: 0.5 },
  { k: 'area', v: 0.035, t: '攻撃範囲 +3.5%', w: 3, need: 'area' },
  { k: 'speed', v: 0.06, t: '弾速 +6%', w: 2, need: 'speed' },
  { k: 'dur', v: 0.06, t: '持続 +6%', w: 2, need: ['duration', 'life'] },
  { k: 'amount', v: 1, t: '弾数 +1', w: 1, need: 'amount', max: 2 },
];

// ---------------------------------------------------------------------
//  チャーム（パッシブ）
// ---------------------------------------------------------------------
export const PASSIVES = {
  topaz: { gem: 'topaz', name: 'トパーズ', max: 5, per: { might: 0.1 }, t: '攻撃力 +10%' },
  jasper: { gem: 'jasper', name: 'ジャスパー', max: 5, per: { maxHp: 20 }, t: '最大HP +20' },
  nephrite: { gem: 'nephrite', name: 'ネフライト', max: 1, per: { amount: 1 }, t: '弾数 +1' },
  milkyquartz: { gem: 'milkyquartz', name: 'ミルキークオーツ', max: 5, per: { area: 0.07 }, t: '攻撃範囲 +7%' },
  coral: { gem: 'coral', name: 'サンゴ', max: 5, per: { luck: 0.12, crit: 0.01 }, t: '幸運 +12% / クリティカル率 +1%' },
  iolite: { gem: 'iolite', name: 'アイオライト', max: 5, per: { cooldown: -0.08 }, t: 'クールダウン短縮 8%' },
  prase: { gem: 'prase', name: 'クリソプレーズ', max: 5, per: { growth: 0.1 }, t: '経験値 +10%' },
  granite: { gem: 'granite', name: 'グラナイト', max: 5, per: { armor: 1.5 }, t: 'アーマー +1.5' },
  coal: { gem: 'coal', name: 'コール', max: 5, per: { regen: 0.6 }, t: 'HP自然回復 +0.6/秒' },
  titanite: { gem: 'titanite', name: 'チタナイト', max: 5, per: { greed: 0.2 }, t: '獲得コイン +20%' },
  redberyl: { gem: 'redberyl', name: 'レッドベリル', max: 5, per: { magnet: 0.3 }, t: '回収範囲 +30%' },
  turquoise: { gem: 'turquoise', name: 'ターコイズ', max: 5, per: { guard: 0.08 }, t: '被ダメージ -8%' },
  citrine: { gem: 'citrine', name: 'シトリン', max: 5, per: { coinDrop: 0.02 }, t: 'コインのドロップ率 +2%' },
  peridot: { gem: 'peridot', name: 'ペリドット', max: 5, per: { moveSpeed: 0.08, speed: 0.08, duration: 0.08 }, t: '移動速度・弾速・持続 +8%' },
  // 復活はラン中の残り回数（game.js の revives）に、手に入れたときに足す（computeStats では数えない）。リミットブレイクと進化の相方はなし
  // 復活はマラカイトから先に使い、使うと砕けて枠から消える（game.js の die。そのランではもう候補に出ない）
  malachite: { gem: 'malachite', name: 'マラカイト', max: 1, per: {}, revive: 1, noLb: true, t: '復活 +1（復活すると砕けて枠が空く）' },
};
export const PASSIVE_IDS = Object.keys(PASSIVES);
// チャームのリミットブレイク（上位工房）：最大レベルのチャームに、1 レベル分の半分の効果を重ねる（1 つのチャームに CHARM_LB_MAX 回まで）。
// ネフライト（弾数 +1）は半分にできないので、1 回ごとに弾数 +1 をそのまま重ね、その代わり 3 回まで
// （素のレベル上限がほかのチャームの 5 に対して 1 なのと同じ考え。ユーザーの指定）
export const CHARM_LB_MAX = 5;
export const charmLbMax = (id) => (id === 'nephrite' ? 3 : PASSIVES[id] && PASSIVES[id].noLb ? 0 : CHARM_LB_MAX);
export function charmLbPer(id) {
  if (id === 'nephrite') return { amount: 1 };
  return Object.fromEntries(Object.entries(PASSIVES[id].per).map(([k, v]) => [k, v / 2]));
}
export function charmLbText(id) {
  if (id === 'nephrite') return '弾数 +1';
  return PASSIVES[id].t.replace(/\d+(?:\.\d+)?/g, (n) => String(+(parseFloat(n) / 2).toFixed(2)));
}

// ゲーム中に装備できる数
export const MAX_WEAPONS = 4;
export const MAX_CHARMS = 6;

export const BASE_STATS = {
  maxHp: 100, might: 1, armor: 0, regen: 0, cooldown: 1, area: 1, speed: 1, duration: 1,
  amount: 0, moveSpeed: 1, magnet: 1, luck: 1, growth: 1, greed: 1, coinDrop: 0, crit: 0.05, critDmg: 0, revive: 0, startLv: 0, choice: 0, art2: 0, charmLb: 0, chestPlus: 0, bossChest: 0, heatCoin: 0, roughUp: 0, feverUp: 0, breakUp: 0, hitCap: 0, lbUp: 0, hpMul: 0, ward: 0, healUp: 0, dmgUp: 0, reroll: 2, skip: 1, banish: 1, guard: 0, autoPick: 0, chestAuto: 0,
};

// ---------------------------------------------------------------------
//  キャラ（初期ジュエル）
// ---------------------------------------------------------------------
export const CHARACTERS = {
  ruby: { weapon: 'ruby', perk: 'クリティカル率 +5% / クリティカル威力 +50%', stats: { crit: 0.05, critDmg: 0.5 }, start: true },
  sapphire: { weapon: 'sapphire', perk: '回収範囲 +20% / クールダウン短縮 5%', stats: { magnet: 0.2, cooldown: -0.05 }, start: true },
  garnet: { weapon: 'garnet', perk: '最大HP +20 / 自然回復 +0.2', stats: { maxHp: 20, regen: 0.2 }, start: true },
  labradorite: { weapon: 'labradorite', perk: 'クリティカル率 +5%', stats: { crit: 0.05 }, unlock: '1回のプレイで1000体撃破' },
  amber: { weapon: 'amber', perk: 'コイン +30%', stats: { greed: 0.3 }, unlock: '1回のプレイでコイン500枚獲得' },
  angelite: { weapon: 'angelite', perk: 'HP自然回復 +0.4', stats: { regen: 0.4 }, unlock: '5分間生存' },
  diamond: { weapon: 'diamond', perk: '攻撃範囲 +7% / クリティカル率 +3%', stats: { area: 0.07, crit: 0.03 }, unlock: 'ステージクリア' },
  opal: { weapon: 'opal', perk: '幸運 +20%', stats: { luck: 0.2 }, unlock: '宝石を14種類コレクション（研磨工房）' },
  emerald: { weapon: 'emerald', perk: '経験値 +10% / 幸運 +8%', stats: { growth: 0.1, luck: 0.08 }, unlock: 'レベル30到達' },
  rhodochrosite: { weapon: 'rhodochrosite', perk: '攻撃力 +15% / 最大HP -10', stats: { might: 0.15, maxHp: -10 }, unlock: '1回のプレイで5回フィーバー' },
  kyanite: { weapon: 'kyanite', perk: '弾速 +20%', stats: { speed: 0.2 }, unlock: '1回のプレイでボスを2体撃破' },
  aquamarine: { weapon: 'aquamarine', perk: '持続 +15% / アーマー +1', stats: { duration: 0.15, armor: 1 }, unlock: 'HEAT 1以上でクリア' },
  tourmaline: { weapon: 'tourmaline', perk: '移動速度 +8% / 幸運 +8%', stats: { moveSpeed: 0.08, luck: 0.08 }, unlock: 'STAGE 2 の最終ボスを倒す' },
  alexandrite: { weapon: 'alexandrite', perk: '経験値 +15%', stats: { growth: 0.15 }, unlock: 'STAGE 3 の最終ボスを倒す' },
  moonstone: { weapon: 'moonstone', perk: '攻撃範囲 +7% / 回収範囲 +20%', stats: { area: 0.07, magnet: 0.2 }, unlock: 'STAGE 4 の最終ボスを倒す' },
  obsidian: { weapon: 'obsidian', perk: '攻撃力 +12% / アーマー +1', stats: { might: 0.12, armor: 1 }, unlock: 'STAGE 5 の最終ボスを倒す' },
  pectolite: { weapon: 'pectolite', perk: '回収範囲 +25% / 最大HP +10', stats: { magnet: 0.25, maxHp: 10 }, unlock: 'STAGE 6 の最終ボスを倒す' },
  amethyst: { weapon: 'amethyst', perk: '攻撃力 +10% / クリティカル威力 +25%', stats: { might: 0.1, critDmg: 0.25 }, unlock: '経営で鉱山を2つ持つ' },
};
export const CHAR_IDS = Object.keys(CHARACTERS);
hide(CHARACTERS, { weapon: 'philos', perk: '3秒ごとに変化', ban: 'ほかのウェポンは持てない / 命を半分吸われる', stats: {}, unlock: '' });
// 解放の条件の文（HTML）。どのジュエルも、その宝石を磨いて手に入れれば条件を満たしていなくても使える（atelier.js の openByGem）
export const charUnlockText = (id) => (CHARACTERS[id].unlock ? `${CHARACTERS[id].unlock}、<span class="nw">または研磨で入手</span>` : '最初から使える');

// ---------------------------------------------------------------------
//  敵勢力「ダスク」— 宝石の輝きを喰らう闇
// ---------------------------------------------------------------------
export const ENEMIES = {
  slime: { name: 'シェイドスライム', hp: 70, speed: 48, dmg: 6, r: 13, xp: 1, color: '#6b5a8e', desc: '光を吸って膨らむ粘体。最も数が多い。' },
  bat: { name: 'ナイトバット', hp: 45, speed: 88, dmg: 5, r: 11, xp: 1, color: '#4a3a6a', desc: '蛇行しながら高速で迫る。群れで来ることも。' },
  ghost: { name: 'レイス', hp: 140, speed: 60, dmg: 8, r: 15, xp: 2, color: '#8a7fb0', desc: '揺らめきながら接近する亡霊。' },
  toge: { name: 'ソーンコア', hp: 300, speed: 62, dmg: 10, r: 16, xp: 3, color: '#5a3a5e', desc: '棘に覆われた核。硬く、接触ダメージが高い。' },
  golem: { name: 'ロックゴーレム', hp: 800, speed: 36, dmg: 14, r: 24, xp: 6, color: '#6e5f58', desc: '鈍重だが非常にタフな岩塊。' },
  knight: { name: 'ダスクナイト', hp: 1200, speed: 55, dmg: 16, r: 20, xp: 8, color: '#3c3456', desc: '闇の鎧を纏うダスクの精鋭。' },
  boss1: { name: 'ダスク・キング', hp: 18000, speed: 50, dmg: 20, r: 48, xp: 200, boss: true, num: 1.55, color: '#5b3f8a', desc: '粘体の王。2:00に出現。全方位弾と眷属召喚。' },
  boss2: { name: 'ヴォイド・ドラゴン', hp: 37000, speed: 62, dmg: 26, r: 52, xp: 500, boss: true, num: 1.5, color: '#2e1f4f', desc: '夜空を塗り潰す竜。4:00に出現。螺旋弾と突進。' },
  boss3: { name: 'エクリプス・クイーン', hp: 245000, speed: 55, dmg: 32, r: 58, xp: 2000, boss: true, num: 1.6, color: '#1a0d2a', desc: 'ダスクの女王。日を喰らう闇で世界の輝きを奪う。7:00に出現。' },
  // ---- 新種
  spitter: { name: 'クリスタル・スピッター', hp: 160, speed: 42, dmg: 7, r: 14, xp: 2, ai: 'spitter', desc: '距離を取って結晶弾を撃ってくる。近づいて倒せ。' },
  splitter: { name: 'スプリット・ジェル', hp: 240, speed: 46, dmg: 9, r: 17, xp: 2, ai: 'splitter', desc: '倒すと2体の小さな粘体に分裂する。' },
  mini: { name: 'ジェル・フラグメント', hp: 70, speed: 72, dmg: 5, r: 10, xp: 1, sprite: 'splitter', desc: 'スプリット・ジェルの破片。すばしこい。' },
  charger: { name: 'ホーン・ビースト', hp: 420, speed: 50, dmg: 14, r: 18, xp: 4, ai: 'charger', desc: '一瞬溜めてから一直線に突進してくる。赤い線から逃げろ。' },
  bomber: { name: 'マグマ・ボム', hp: 130, speed: 78, dmg: 6, r: 13, xp: 2, ai: 'bomber', desc: '近づくと点火して爆発する。点火したら即離脱。' },
  wisp: { name: 'フロスト・ウィスプ', hp: 170, speed: 66, dmg: 6, r: 13, xp: 2, ai: 'wisp', desc: '触れると体が凍えて足が鈍る。' },
  phantom: { name: 'ヴォイド・ファントム', hp: 280, speed: 52, dmg: 10, r: 15, xp: 3, ai: 'phantom', desc: '闇に溶け、背後へ瞬間移動してくる。' },
  // ---- 第2章：どのステージにも出る異形（ステージの tint で色が変わる）
  spawn: { name: 'ショゴス・スポーン', hp: 75, speed: 48, dmg: 6, r: 13, xp: 1, desc: '目がいくつも浮かぶ触手の粘体。最も数が多い。' },
  byakhee: { name: 'バイアクヘー', hp: 48, speed: 90, dmg: 5, r: 11, xp: 1, weave: [5, 0.6], desc: '星の間を飛ぶ羽の異形。蛇行しながら群れで迫る。' },
  eyes: { name: 'アイ・クラスター', hp: 150, speed: 60, dmg: 8, r: 15, xp: 2, weave: [2.5, 0.9], desc: 'いくつもの目玉が寄り集まった群体。ふらつきながら近づく。' },
  thorn: { name: 'ソーン・ポリプ', hp: 320, speed: 62, dmg: 10, r: 16, xp: 3, desc: '棘の生えた腕を何本も伸ばす球体。接触ダメージが高い。' },
  crawler: { name: 'ミート・クローラー', hp: 850, speed: 36, dmg: 14, r: 24, xp: 6, desc: '無数の脚で這いずる肉塊。鈍重だが非常にタフ。' },
  cultist: { name: 'ブラック・カルティスト', hp: 1250, speed: 55, dmg: 16, r: 20, xp: 8, desc: '異形を崇める黒衣の信徒。袖から触手がのぞく。' },
  // ---- 第2章：深海
  jelly: { name: 'ディープ・ジェリー', hp: 90, speed: 44, dmg: 6, r: 14, xp: 1, ai: 'drift', desc: 'ふわふわと漂いながら近づいてくるクラゲ。' },
  eel: { name: 'アビス・イール', hp: 55, speed: 92, dmg: 6, r: 12, xp: 1, ai: 'eel', desc: '体をくねらせて素早く泳ぐウナギ。群れで押し寄せる。' },
  angler: { name: 'ランタン・アングラー', hp: 180, speed: 42, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#fff27a', desc: '提灯の光を撃ってくる。近づいて倒せ。' },
  squid: { name: 'ダート・スクイッド', hp: 420, speed: 50, dmg: 14, r: 17, xp: 4, ai: 'charger', desc: '一瞬溜めてから一直線に突進してくる。赤い線から逃げろ。' },
  crab: { name: 'アイアン・クラブ', hp: 850, speed: 34, dmg: 14, r: 23, xp: 6, ai: 'crab', desc: '分厚い甲羅で守りを固めた大ガニ。とにかく硬い。' },
  teapot: { name: 'ティーポット・ミミック', hp: 200, speed: 42, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#ffb84a', desc: 'お茶会に紛れた人食いポット。熱いお茶を撃ってくる。' },
  servant: { name: 'グラーキの従者', hp: 950, speed: 38, dmg: 14, r: 18, xp: 6, ai: 'drift', desc: '湖の主の棘に貫かれた屍。よろめきながら迫る。' },
  yellowsign: { name: '黄の印', hp: 210, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#ffd24a', desc: '宙に浮かぶ忌まわしい印章。見た者を狂わせる光を撃ってくる。' },
  masked: { name: '仮面の貴族', hp: 520, speed: 54, dmg: 15, r: 18, xp: 4, ai: 'charger', desc: '青白い仮面をつけたカルコサの廷臣。溜めてから一直線に突進してくる。' },
  hal: { name: 'H.A.L.ドローン', hp: 220, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#ff3d3d', desc: '赤い単眼の自律機械。距離を取って光線弾を撃ってくる。' },
  migo: { name: 'ミ＝ゴ', hp: 560, speed: 56, dmg: 15, r: 18, xp: 4, ai: 'charger', desc: 'ユゴスから来た翼のある菌類。溜めてから一直線に突進してくる。' },
  flutist: { name: '下位の奏者', hp: 230, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#9fffe0', desc: '宇宙の中心で笛を吹き続ける影の群れの一人。音の弾を撃ってくる。' },
  starspawn: { name: 'スター・スポーン', hp: 1400, speed: 50, dmg: 16, r: 20, xp: 8, ai: 'deepone', desc: '大いなる者の落とし子。近づくと一気に距離を詰めてくる。' },
  mindeye: { name: 'マインド・アイ', hp: 190, speed: 42, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#c78bff', desc: '心を覗く目。距離を取って狂気の弾を撃ってくる。' },
  deepone: { name: 'ディープ・ワン', hp: 1300, speed: 56, dmg: 16, r: 20, xp: 8, ai: 'deepone', desc: '海の底から這い上がってきた魚人。深きものども。' },
  // ---- ステージ別の中ボス
  boss1_cavern: { name: 'クリスタル・キング', hp: 14000, speed: 50, dmg: 20, r: 48, xp: 200, boss: true, ai: 'boss1', sprite: 'boss1', tint: '#2f7fb0', desc: '水晶洞窟の粘体王。2:00に出現。' },
  boss2_cavern: { name: 'ジェム・ドラゴン', hp: 20000, speed: 62, dmg: 26, r: 52, xp: 500, boss: true, ai: 'boss2', sprite: 'boss2', tint: '#1f4f8a', desc: '宝石を喰らって育った竜。4:00に出現。' },
  boss1_magma: { name: 'ブレイズ・キング', hp: 21000, speed: 52, dmg: 22, r: 48, xp: 200, boss: true, ai: 'boss1', sprite: 'boss1', tint: '#b8401f', desc: '溶岩をまとう粘体王。2:00に出現。' },
  boss2_magma: { name: 'インフェルノ・ドラゴン', hp: 40000, speed: 64, dmg: 28, r: 52, xp: 500, boss: true, ai: 'boss2', sprite: 'boss2', tint: '#8a1f1f', desc: '灼熱の吐息を放つ竜。4:00に出現。' },
  boss1_tundra: { name: 'グレイシャー・キング', hp: 14000, speed: 48, dmg: 22, r: 48, xp: 200, boss: true, ai: 'boss1', sprite: 'boss1', tint: '#7fa8d0', desc: '氷河を背負う粘体王。2:00に出現。' },
  boss3_tundra: { name: 'スノウ・クイーン', hp: 28000, speed: 56, dmg: 28, r: 58, xp: 800, boss: true, ai: 'boss3', sprite: 'boss3', tint: '#3a5a8a', desc: '氷原を統べる女王。4:00に出現。' },
  boss1_void: { name: 'ヴォイド・キング', hp: 12500, speed: 52, dmg: 24, r: 48, xp: 200, boss: true, ai: 'boss1', sprite: 'boss1', tint: '#3a1a5a', desc: '虚空の粘体王。2:00に出現。' },
  boss1_deep: { name: 'マザー・ジェリー', hp: 18000, speed: 48, dmg: 22, r: 50, xp: 200, boss: true, ai: 'boss1', sprite: 'motherjelly', desc: '深海のクラゲの母。2:00に出現。全方位弾と子クラゲの召喚。' },
  boss2_deep: { name: 'シー・サーペント', hp: 37000, speed: 64, dmg: 28, r: 52, xp: 500, boss: true, ai: 'boss2', sprite: 'serpent', desc: '深海を巡る大海蛇。4:00に出現。螺旋弾と突進。' },
  boss1_rlyeh: { name: 'ショゴス', hp: 19000, speed: 46, dmg: 22, r: 52, xp: 200, boss: true, ai: 'boss1', sprite: 'shoggoth', desc: '無数の目を持つ黒い粘体。2:00に出現。全方位弾と子の召喚。' },
  boss2_rlyeh: { name: 'ナイトゴーント', hp: 38000, speed: 66, dmg: 28, r: 52, xp: 500, boss: true, ai: 'boss2', sprite: 'nightgaunt', desc: '顔のない夜の飛行者。4:00に出現。螺旋弾と突進。' },
  boss1_lake: { name: 'ハリの貴婦人', hp: 20000, speed: 46, dmg: 22, r: 50, xp: 200, boss: true, ai: 'boss1', sprite: 'lady', desc: '湖畔のお茶会を開くヴェールの亡霊。2:00に出現。全方位弾と子の召喚。' },
  boss2_lake: { name: 'ケルピー', hp: 40000, speed: 68, dmg: 28, r: 52, xp: 500, boss: true, ai: 'boss2', sprite: 'kelpie', desc: '人を湖に引きずり込む水馬。4:00に出現。螺旋弾と突進。' },
  boss1_carcosa: { name: 'カシルダ', hp: 21000, speed: 46, dmg: 24, r: 50, xp: 200, boss: true, ai: 'boss1', sprite: 'cassilda', color: '#c8a84a', desc: 'カルコサの王妃。滅びの歌を歌う。2:00に出現。全方位弾と子の召喚。' },
  boss2_carcosa: { name: 'バイアクヘー・ロード', hp: 42000, speed: 70, dmg: 30, r: 52, xp: 500, boss: true, ai: 'boss2', sprite: 'byakheelord', color: '#8a7a3a', desc: '黄衣の王に仕える巨大な羽の異形。4:00に出現。螺旋弾と突進。' },
  boss1_space: { name: 'H.A.L.コア', hp: 22000, speed: 44, dmg: 26, r: 50, xp: 200, boss: true, ai: 'boss1', sprite: 'halcore', desc: '船を乗っ取った思考機械の中枢。2:00に出現。全方位弾と子の召喚。' },
  boss2_space: { name: 'ミ＝ゴ・クイーン', hp: 44000, speed: 70, dmg: 32, r: 52, xp: 500, boss: true, ai: 'boss2', sprite: 'migoqueen', color: '#c85a9a', desc: 'ユゴスの群れを率いる女王。4:00に出現。螺旋弾と突進。' },
  boss1_azath: { name: 'アウター・ショゴス', hp: 23000, speed: 46, dmg: 28, r: 52, xp: 200, boss: true, ai: 'boss1', sprite: 'outershoggoth', color: '#a03a8a', desc: '宇宙の果てを這う原形質。2:00に出現。全方位弾と子の召喚。' },
  boss2_azath: { name: 'ヨグ＝ソトースの泡', hp: 38000, speed: 70, dmg: 34, r: 52, xp: 500, boss: true, ai: 'boss2', sprite: 'yog', color: '#b890ff', desc: '門にして鍵である者の、虹色の泡の欠片。4:00に出現。螺旋弾と突進。' },
  boss3_void: { name: 'クイーン・シャドウ', hp: 55000, speed: 58, dmg: 30, r: 58, xp: 800, boss: true, ai: 'boss3', sprite: 'boss3', tint: '#2a0a3a', desc: '女王の残影。虚空聖堂の6:00に出現。' },
  // ---- 最終ボス
  prism: { name: 'プリズム・コロッサス', hp: 210000, speed: 40, dmg: 30, r: 62, xp: 2000, boss: true, num: 1.5, ai: 'prism', desc: '水晶洞窟の主。回転するレーザーで空間を切り裂く。7:00に出現。' },
  worm: { name: 'マグマ・ワーム', hp: 520000, speed: 95, dmg: 30, r: 34, xp: 2000, boss: true, ai: 'worm', desc: '溶岩の中を泳ぐ大蛇。胴体も攻撃が通る。7:00に出現。' },
  wormseg: { name: 'マグマ・ワーム（胴）', hp: 1, speed: 0, dmg: 22, r: 26, xp: 0, segment: true, sprite: 'wormseg', desc: '' },
  lich: { name: 'フロスト・リッチ', hp: 270000, speed: 45, dmg: 30, r: 50, xp: 2000, boss: true, num: 1.5, ai: 'lich', desc: '氷原に眠っていた魔導士。氷柱と冷気で逃げ場を奪う。7:00に出現。' },
  emperor: { name: 'ヴォイド・エンペラー', hp: 170000, speed: 50, dmg: 34, r: 66, xp: 4000, boss: true, num: 1.75, ai: 'emperor', desc: 'ダスクを生み出した虚空の皇帝。3つの形態を持つ。8:00に出現。' },
  dagon: { name: 'ダゴン', hp: 210000, speed: 48, dmg: 34, r: 64, xp: 2000, boss: true, num: 2.0, ai: 'dagon', desc: '深きものどもが崇める海の父。津波の弾幕と水柱で逃げ場を奪う。7:00に出現。' },
  cthulhu: { name: 'クトゥルフ', hp: 230000, speed: 44, dmg: 36, r: 66, xp: 2000, boss: true, num: 1.85, ai: 'cthulhu', desc: '沈んだ都で夢見る大いなる者。触手の薙ぎ払いと狂気の波。7:00に出現。' },
  glaaki: { name: 'グラーキ', hp: 250000, speed: 40, dmg: 38, r: 64, xp: 2000, boss: true, num: 1.5, ai: 'glaaki', desc: '湖の底に棲む棘の主。棘の雨と従者で湖畔を覆う。7:00に出現。' },
  kingyellow: { name: '黄衣の王', hp: 260000, speed: 44, dmg: 40, r: 66, xp: 2000, boss: true, num: 2.1, ai: 'kingyellow', desc: 'ぼろぼろの黄衣と青白い仮面の王。黄の印と黒い星で都を狂気に染める。7:00に出現。' },
  monolith: { name: 'ニャルラトホテプ', hp: 330000, speed: 40, dmg: 42, r: 66, xp: 2000, boss: true, num: 1.6, ai: 'monolith', desc: '黒き石板の姿をとった這い寄る混沌。燃える三裂の目で宇宙を焼く。7:00に出現。' },
  piper: { name: '外なる奏者', hp: 60000, speed: 60, dmg: 30, r: 30, xp: 800, boss: true, num: 1.8, ai: 'piper', desc: '眠れる王を取り巻き、狂った笛を吹き続ける奏者たち。HP を共有する。' },
  azathoth: { name: 'アザトース', hp: 200000, speed: 42, dmg: 44, r: 70, xp: 3000, boss: true, num: 1.5, ai: 'azathoth', desc: '宇宙の中心で惰眠を貪る盲目白痴の王。奏者たちを倒すと目覚める。7:00に出現。' },
  // 第3章：四凶。共通の雑魚（ai なし。ステージの tint で色が変わる）
  moryo: { name: '魍魎', kana: 'もうりょう', hp: 85, speed: 48, dmg: 6, r: 13, xp: 1, desc: '三歳の子どものような姿をした、赤黒い水の精。最も数が多い。' },
  kochou: { name: '蠱雕', kana: 'こちょう', hp: 52, speed: 90, dmg: 5, r: 11, xp: 1, weave: [5, 0.6], desc: '角のある鷲。赤子のような声で鳴き、蛇行しながら群れで迫る。' },
  chimi: { name: '魑魅', kana: 'ちみ', hp: 165, speed: 60, dmg: 8, r: 15, xp: 2, weave: [2.5, 0.9], desc: '山に棲む、獣の顔をした精。ふらつきながら近づく。' },
  kyubi: { name: '九尾狐', kana: 'きゅうびこ', hp: 350, speed: 62, dmg: 10, r: 16, xp: 3, desc: '九本の尾を持つ狐。赤子のような声で人を誘って食う。接触ダメージが高い。' },
  kui: { name: '夔', kana: 'き', hp: 950, speed: 36, dmg: 14, r: 24, xp: 6, desc: '一本足の牛。角はなく、雷のような声で吠える。鈍重だが非常にタフ。' },
  keiten: { name: '刑天', kana: 'けいてん', hp: 1400, speed: 55, dmg: 16, r: 20, xp: 8, desc: '首を斬られても、乳を目に、臍を口にして、盾と斧を手に戦い続ける巨人。' },
  // 第3章：ステージ専用の雑魚
  hippou: { name: '畢方', kana: 'ひっぽう', hp: 240, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#ff7a3d', desc: '一本足の鶴。現れた所では火事が起こる。距離を取って火の玉を撃ってくる。' },
  yokko: { name: '翼虎', kana: 'よくこ', hp: 600, speed: 56, dmg: 15, r: 18, xp: 4, ai: 'charger', desc: '窮奇の子。溜めてから一直線に飛びかかってくる。' },
  bunyo: { name: '文鰩魚', kana: 'ぶんようぎょ', hp: 250, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#5fd8ff', desc: '鳥の翼を持つ魚。夜に海の上を飛び、水の弾を撃ってくる。' },
  tsuchi: { name: '息壌の土人形', kana: 'そくじょうのつちにんぎょう', hp: 1050, speed: 38, dmg: 14, r: 18, xp: 6, ai: 'drift', desc: 'ひとりでに増える土（息壌）から生まれた人形。よろめきながら迫る。' },
  seicho: { name: '三青鳥', kana: 'さんせいちょう', hp: 260, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#5fb8ff', desc: '三危山に棲む、赤い頭の三羽の青い鳥。距離を取って羽を撃ってくる。' },
  houkyou: { name: '狍鴞', kana: 'ほうきょう', hp: 640, speed: 58, dmg: 16, r: 18, xp: 4, ai: 'charger', desc: '羊の体に人の顔、目は腋の下にある。饕餮の正体ともいわれる。溜めてから一直線に突進してくる。' },
  maiko: { name: '無面の舞子', kana: 'むめんのまいこ', hp: 270, speed: 42, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#ffd27a', desc: '顔のない黄色い袋が踊る。渾沌の子。音の弾を撃ってくる。' },
  nomi: { name: '鑿', kana: 'のみ', hp: 620, speed: 60, dmg: 16, r: 16, xp: 4, ai: 'charger', desc: '渾沌に穴を開けた鑿。溜めてから一直線に突っ込んでくる。' },
  // 第3章：中ボス（羿が討った六つの害と、渾沌に穴を開けた二柱の帝）
  kyuei: { name: '九嬰', kana: 'きゅうえい', hp: 22000, speed: 46, dmg: 28, r: 52, xp: 200, boss: true, ai: 'boss1', desc: '水と火を吐く九つの首の怪物。羿に討たれた六つの害のひとつ。2:00に出現。全方位弾と子の召喚。' },
  taifu: { name: '大風', kana: 'たいふう', hp: 40000, speed: 70, dmg: 34, r: 52, xp: 500, boss: true, ai: 'boss2', desc: '家々を吹き壊す風を起こす巨大な鳥。羿に討たれた六つの害のひとつ。4:00に出現。螺旋弾と突進。' },
  fuki: { name: '封豨', kana: 'ほうき', hp: 23000, speed: 46, dmg: 30, r: 52, xp: 200, boss: true, ai: 'boss1', desc: '桑林を荒らした巨大な猪。羿に討たれた六つの害のひとつ。2:00に出現。全方位弾と子の召喚。' },
  shuda: { name: '修蛇', kana: 'しゅうだ', hp: 41000, speed: 72, dmg: 34, r: 52, xp: 500, boss: true, ai: 'boss2', desc: '洞庭の湖に棲み、象をも呑む大蛇。羿に討たれた六つの害のひとつ。4:00に出現。螺旋弾と突進。' },
  atsuyu: { name: '猰貐', kana: 'あつゆ', hp: 23000, speed: 46, dmg: 30, r: 52, xp: 200, boss: true, ai: 'boss1', desc: '竜の頭を持つ人食いの獣。羿に討たれた六つの害のひとつ。2:00に出現。全方位弾と子の召喚。' },
  sakushi: { name: '鑿齒', kana: 'さくし', hp: 42000, speed: 72, dmg: 36, r: 52, xp: 500, boss: true, ai: 'boss2', desc: '鑿のような長い歯を持つ巨人。羿に討たれた六つの害のひとつ。4:00に出現。螺旋弾と突進。' },
  shuku: { name: '儵', kana: 'しゅく', hp: 24000, speed: 50, dmg: 32, r: 50, xp: 200, boss: true, ai: 'boss1', desc: '南海の帝。忽とともに、渾沌に一日一つずつ穴を開けた。2:00に出現。全方位弾と子の召喚。' },
  kotsu: { name: '忽', kana: 'こつ', hp: 44000, speed: 74, dmg: 38, r: 50, xp: 500, boss: true, ai: 'boss2', desc: '北海の帝。儵とともに、渾沌に一日一つずつ穴を開けた。4:00に出現。螺旋弾と突進。' },
  // 第3章：最終ボス（四凶）
  kyuki: { name: '窮奇', kana: 'きゅうき', hp: 270000, speed: 50, dmg: 44, r: 64, xp: 3000, boss: true, num: 1.45, ai: 'kyuki', desc: '北風から生まれた、翼のある虎。針鼠のような毛に覆われ、人を頭から食らう。飛びかかりと北風で襲う。7:00に出現。' },
  tokotsu: { name: '檮杌', kana: 'とうこつ', hp: 280000, speed: 40, dmg: 46, r: 66, xp: 3000, boss: true, num: 1.85, ai: 'tokotsu', desc: '虎に似て毛が長く、猪の牙を持ち、尾は一丈八尺。またの名を傲狠・難訓。尾の薙ぎ払いと洪水で襲う。7:00に出現。' },
  totetsu: { name: '饕餮', kana: 'とうてつ', hp: 290000, speed: 42, dmg: 48, r: 70, xp: 3000, boss: true, num: 1.75, ai: 'totetsu', desc: '首があって体がない、貪欲の怪物。経験値もコインも吸い込むが、ダウンすると食べたものを吐き出す。7:00に出現。' },
  konton: { name: '渾沌', kana: 'こんとん', hp: 300000, speed: 46, dmg: 50, r: 66, xp: 4000, boss: true, num: 1.6, ai: 'konton', desc: '顔のない中央の帝。歌と舞を知っている。削るたびに七つの穴が一つずつ開き、目・耳・鼻を得るごとに攻撃が増える。7:00に出現。' },
  // 第4章：錬金術（共通の雑魚。ai なしで、ステージの tint で色が変わる。硫黄・水銀・塩は錬金術の三原質）
  sulphur: { name: '硫黄', kana: 'いおう', hp: 90, speed: 48, dmg: 6, r: 13, xp: 1, desc: '燃える黄色の塊。物を燃やす性質を持つ、錬金術の三原質のひとつ。最も数が多い。' },
  quicksilver: { name: '水銀', kana: 'すいぎん', hp: 55, speed: 92, dmg: 5, r: 11, xp: 1, weave: [5, 0.6], desc: '銀色に光る液体の粒。形を変えて流れる性質を持つ、三原質のひとつ。蛇行しながら群れで迫る。' },
  salt: { name: '塩', kana: 'しお', hp: 170, speed: 58, dmg: 8, r: 15, xp: 2, weave: [2.5, 0.9], desc: '透きとおった塩の結晶。物を固める性質を持つ、三原質のひとつ。ふらつきながら近づく。' },
  misbirth: { name: '出来損ない', kana: 'できそこない', hp: 360, speed: 62, dmg: 10, r: 16, xp: 3, desc: 'フラスコから這い出した、人になりそこねた小人。接触ダメージが高い。' },
  ashman: { name: '灰の人形', kana: 'はいのにんぎょう', hp: 980, speed: 35, dmg: 14, r: 24, xp: 6, desc: '焼き尽くされた灰から立ち上がった人形。鈍重だが非常にタフ。' },
  leadknight: { name: '鉛の騎士', kana: 'なまりのきし', hp: 1450, speed: 54, dmg: 16, r: 20, xp: 8, desc: '鉛の鎧をまとった騎士。いつか金に変わる日を夢見て戦い続ける。' },
  // 第4章：ステージ専用の雑魚
  hinoko: { name: '火の粉', kana: 'ひのこ', hp: 245, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#ff8a3d', desc: '炉から舞い上がった火の粉の精。距離を取って火の粉を撃ってくる。' },
  fuigo: { name: '鞴', kana: 'ふいご', hp: 620, speed: 56, dmg: 15, r: 18, xp: 4, ai: 'charger', desc: '炉に風を送る革の袋。息を吸い込んでから、一直線に吹き飛んでくる。' },
  ousui: { name: '王水の雫', kana: 'おうすいのしずく', hp: 255, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#a8ff5f', desc: '金をも溶かす酸の雫。距離を取って酸の弾を撃ってくる。' },
  shishiko: { name: '緑の獅子の仔', kana: 'みどりのししのこ', hp: 640, speed: 58, dmg: 15, r: 18, xp: 4, ai: 'charger', desc: '緑の獅子の子。溜めてから一直線に飛びかかってくる。' },
  washiko: { name: '白鷲の雛', kana: 'しろわしのひな', hp: 260, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#e8f0ff', desc: '揮発するもの（精妙なもの）のしるし、白い鷲の雛。距離を取って羽根を撃ってくる。' },
  hiki: { name: '蟇', kana: 'ひき', hp: 660, speed: 52, dmg: 16, r: 18, xp: 4, ai: 'charger', desc: '大地の重いもの（粗大なもの）のしるし、ひきがえる。溜めてから跳びかかってくる。' },
  kotaiyo: { name: '小さな太陽', kana: 'ちいさなたいよう', hp: 265, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#ffd23d', desc: '王の冠からこぼれた小さな太陽。距離を取って光の弾を撃ってくる。' },
  kotsuki: { name: '小さな月', kana: 'ちいさなつき', hp: 640, speed: 58, dmg: 15, r: 17, xp: 4, ai: 'charger', desc: '女王の冠からこぼれた三日月。溜めてから一直線に突っ込んでくる。' },
  hane: { name: '孔雀の羽根', kana: 'くじゃくのはね', hp: 270, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#5fffc8', desc: '孔雀の尾から抜け落ちた羽根。目玉模様から光の弾を撃ってくる。' },
  taru: { name: '葡萄酒の樽', kana: 'ぶどうしゅのたる', hp: 680, speed: 54, dmg: 16, r: 18, xp: 4, ai: 'charger', desc: '中で葡萄酒が発酵している樽。溜めてから転がって突っ込んでくる。' },
  alembic: { name: '蒸留器', kana: 'じょうりゅうき', hp: 275, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#d0f0ff', desc: '歩く蒸留器（アランビック）。距離を取って湯気の弾を撃ってくる。' },
  retort: { name: 'レトルト', hp: 680, speed: 58, dmg: 16, r: 17, xp: 4, ai: 'charger', desc: '首の曲がったガラスの蒸留瓶。溜めてから一直線に突っ込んでくる。' },
  kakera: { name: '石のかけら', kana: 'いしのかけら', hp: 280, speed: 40, dmg: 7, r: 15, xp: 2, ai: 'spitter', shotColor: '#ff4a5f', desc: '生まれかけの賢者の石のかけら。距離を取って赤い光の弾を撃ってくる。' },
  kogane: { name: '黄金虫', kana: 'こがねむし', hp: 700, speed: 58, dmg: 16, r: 18, xp: 4, ai: 'charger', desc: '太陽の玉を転がす黄金の甲虫。溜めてから一直線に突っ込んでくる。' },
  // 第4章：中ボス（2:00 は七つの惑星の金属の王、4:00 は四大精霊と錬金術の鳥）
  saturnus: { name: '鉛の王', kana: 'なまりのおう', hp: 25000, speed: 44, dmg: 32, r: 52, xp: 200, boss: true, ai: 'boss1', desc: '七つの惑星の金属のひとつ、土星の鉛。もっとも重く冷たい老王。2:00に出現。全方位弾と子の召喚。' },
  iuppiter: { name: '錫の王', kana: 'すずのおう', hp: 25500, speed: 46, dmg: 33, r: 52, xp: 200, boss: true, ai: 'boss1', desc: '七つの惑星の金属のひとつ、木星の錫。雷を携えた王。2:00に出現。全方位弾と子の召喚。' },
  mars: { name: '鉄の王', kana: 'てつのおう', hp: 26000, speed: 48, dmg: 34, r: 52, xp: 200, boss: true, ai: 'boss1', desc: '七つの惑星の金属のひとつ、火星の鉄。剣を手にした戦の王。2:00に出現。全方位弾と子の召喚。' },
  venus: { name: '銅の女王', kana: 'どうのじょおう', hp: 26500, speed: 48, dmg: 34, r: 52, xp: 200, boss: true, ai: 'boss1', desc: '七つの惑星の金属のひとつ、金星の銅。緑青をまとう美しい女王。2:00に出現。全方位弾と子の召喚。' },
  mercurius: { name: '水銀の使者', kana: 'すいぎんのししゃ', hp: 27000, speed: 52, dmg: 35, r: 52, xp: 200, boss: true, ai: 'boss1', desc: '七つの惑星の金属のひとつ、水星の水銀。翼のある足で天と地を行き来する使者。2:00に出現。全方位弾と子の召喚。' },
  luna: { name: '銀の女王', kana: 'ぎんのじょおう', hp: 27500, speed: 48, dmg: 35, r: 52, xp: 200, boss: true, ai: 'boss1', desc: '七つの惑星の金属のひとつ、月の銀。白く冷たい光の女王。2:00に出現。全方位弾と子の召喚。' },
  sol: { name: '金の王', kana: 'きんのおう', hp: 28000, speed: 48, dmg: 36, r: 52, xp: 200, boss: true, ai: 'boss1', desc: '七つの惑星の金属のひとつ、太陽の金。錆びることのない完全な王。2:00に出現。全方位弾と子の召喚。' },
  salamander: { name: 'サラマンダー', hp: 46000, speed: 74, dmg: 38, r: 52, xp: 500, boss: true, ai: 'boss2', desc: '炎の中に棲む火の精霊。四大精霊のひとつ。4:00に出現。螺旋弾と突進。' },
  undine: { name: 'ウンディーネ', hp: 47000, speed: 72, dmg: 38, r: 52, xp: 500, boss: true, ai: 'boss2', desc: '泉に棲む水の精霊。四大精霊のひとつ。4:00に出現。螺旋弾と突進。' },
  sylph: { name: 'シルフ', hp: 48000, speed: 78, dmg: 38, r: 50, xp: 500, boss: true, ai: 'boss2', desc: '風に棲む空気の精霊。四大精霊のひとつ。4:00に出現。螺旋弾と突進。' },
  gnome: { name: 'ノーム', hp: 49000, speed: 66, dmg: 40, r: 52, xp: 500, boss: true, ai: 'boss2', desc: '地の底に棲む土の精霊。四大精霊のひとつ。4:00に出現。螺旋弾と突進。' },
  corvus: { name: '黒い鴉', kana: 'くろいからす', hp: 50000, speed: 76, dmg: 40, r: 52, xp: 500, boss: true, ai: 'boss2', desc: '腐敗（黒化）の始まりを告げる鴉。その頭はすべての黒の中の黒。4:00に出現。螺旋弾と突進。' },
  pelican: { name: 'ペリカン', hp: 51000, speed: 74, dmg: 41, r: 52, xp: 500, boss: true, ai: 'boss2', desc: '自らの胸を裂き、その血で雛を養う鳥。循環させる蒸留器の名でもある。4:00に出現。螺旋弾と突進。' },
  phoenix: { name: '不死鳥', kana: 'ふしちょう', hp: 52000, speed: 80, dmg: 42, r: 52, xp: 500, boss: true, ai: 'boss2', desc: '炎の中から甦る赤い鳥。赤化（ルベド）のしるし。4:00に出現。螺旋弾と突進。' },
  // 第4章：最終ボス（錬金術の作業を象徴する獣たち）
  leoruber: { name: '赤の獅子', kana: 'あかのしし', hp: 300000, speed: 50, dmg: 52, r: 66, xp: 4000, boss: true, num: 1.85, ai: 'leoruber', desc: '燃える硫黄の獅子。燃え立つたてがみで、あらゆるものを灰になるまで焼き尽くす。炎の息と焼ける地面で襲う。7:00に出現。' },
  leoviridis: { name: '緑の獅子', kana: 'みどりのしし', hp: 305000, speed: 46, dmg: 54, r: 66, xp: 4000, boss: true, num: 1.85, ai: 'leoviridis', desc: '太陽を喰らう緑の獅子。金をも溶かす溶媒の化身。太陽を呑み込み、酸の雨と溶媒の渦で襲う。7:00に出現。' },
  bufo: { name: '大蟇', kana: 'おおひき', hp: 310000, speed: 40, dmg: 56, r: 66, xp: 4000, boss: true, num: 1.95, ai: 'bufo', desc: '背に白い鷲をのせた大きな蟇。大地の重いもの（蟇）と、天へ昇る揮発するもの（鷲）。HP が 8 割を切ると、鷲が飛び立って二手に分かれる。7:00に出現。' },
  aquila: { name: '白鷲', kana: 'しろわし', hp: 1, speed: 92, dmg: 44, r: 42, xp: 0, boss: true, num: 1.5, ai: 'aquila', desc: '大蟇の背から飛び立つ白い鷲。大蟇と HP を共有し、空から急降下して羽根を撃つ。' },
  rebis: { name: 'レビス', hp: 315000, speed: 46, dmg: 56, r: 66, xp: 4000, boss: true, num: 1.75, ai: 'rebis', desc: '太陽の王と月の女王が結ばれて生まれた、二つの頭を持つ者。日の頭と月の頭が交互に目覚め、HP が半分を切ると両方が目覚める。7:00に出現。' },
  pavo: { name: '孔雀', kana: 'くじゃく', hp: 320000, speed: 50, dmg: 58, r: 66, xp: 4000, boss: true, num: 1.9, ai: 'pavo', desc: '発酵の終わりに現れる、虹色の尾を持つ孔雀（孔雀の尾）。尾を広げ、目玉模様から光線を放つ。7:00に出現。' },
  homunculus: { name: 'ホムンクルス', hp: 325000, speed: 46, dmg: 58, r: 66, xp: 4000, boss: true, num: 2.05, ai: 'homunculus', desc: 'フラスコの中で生まれた小人。湯気となって昇り、雫となって降る。削るたびにフラスコにひびが入り、割れると外へ出てくる。7:00に出現。' },
  ouroboros: { name: 'ウロボロス', hp: 544000, form2: 0.625, speed: 0, dmg: 60, r: 44, xp: 5000, boss: true, ai: 'ouroboros', desc: '己の尾を噛む蛇。一にして全なるもの。画面を這い回りながら弾をばらまき、追い詰めると自機を囲んで尾をくわえ、金の輪になって締めつける。倒すと賢者の石が完成する。7:00に出現。' },
  ouroseg: { name: 'ウロボロス（胴）', hp: 1, speed: 0, dmg: 30, r: 22, xp: 0, segment: true, sprite: 'ouroseg', desc: '' },
  thief: { name: 'ジュエルシーフ', hp: 2600, speed: 128, dmg: 0, r: 15, xp: 6, ai: 'thief', sprite: 'thief', tint: '#d8a93a', desc: '原石を抱えて逃げ回る盗賊。5:00ごろから現れ、しばらくすると姿を消す。倒すと原石と宝箱を落とす。' },
  crystal: { name: 'ライトクリスタル', hp: 1, speed: 0, dmg: 0, r: 16, xp: 0, prop: true, color: '#ffffff', desc: '破壊するとアイテムを落とす。' },
  // トレーニングの的（動かない・攻撃しない。HP は game.js の trainSpawn で決める。図鑑には出さない）
  dummy: { name: '木人', hp: 1, speed: 0, dmg: 0, r: 30, xp: 0, boss: true, dummy: true, ai: 'none', desc: '' },
  dummy_s: { name: '木人', hp: 1, speed: 0, dmg: 0, r: 13, xp: 0, dummy: true, ai: 'none', sprite: 'dummy', desc: '' },
  // 一対一のボス（duel.js）。HP は stages.js の RUN
  gehenna: { name: 'ゲヘナ・ドラゴン', hp: 560000, speed: 0, dmg: 23, r: 48, xp: 5000, boss: true, duel: true, ai: 'gehenna', color: '#8a1f1f', desc: '財宝の山に居座る炎の竜。その場に構えて火を吐き、囲いの中で一対一を挑んでくる。' },
  zmey: { name: 'ズメイ', hp: 600000, speed: 0, dmg: 28, r: 48, xp: 5000, boss: true, duel: true, ai: 'zmey', color: '#1f7a5c', desc: '川に棲む三つ首の竜。とぐろを巻いたまま動かず、氷・雷・炎の首がそれぞれ違う弾を撃つ。首は体力が減るたびに落ち、残った首ほど激しくなる。' },
  peluda: { name: 'ペルーダ', hp: 640000, speed: 0, dmg: 33, r: 44, xp: 5000, boss: true, duel: true, ai: 'peluda', color: '#5a9a1e', desc: '大洪水を生き延びた毒針の獣。体は硬く、弱点は尾だけ。壁に刺さった針は、合図のあと一斉に戻ってくる。' },
  peludatail: { name: 'ペルーダ（尾）', hp: 1, speed: 0, dmg: 0, r: 25, xp: 0, boss: true, dummy: true, ai: 'peludatail', sprite: 'peludatail', desc: '' },
  fafnir: { name: 'ファフニール', hp: 640000, speed: 0, dmg: 33, r: 46, xp: 5000, boss: true, duel: true, ai: 'fafnir', color: '#c8901c', desc: '黄金を独り占めするうちに竜になった男。這って襲いかかる腹が弱く、穴に隠れて下から突ける。毒の息も、穴の中なら頭の上を通り過ぎる。' },
  ladon: { name: 'ラードーン', hp: 640000, speed: 0, dmg: 30, r: 46, xp: 5000, boss: true, duel: true, ai: 'ladon', color: '#c85a24', desc: '黄金の林檎を守る、眠らない番人。百の頭が、それぞれ違う声で鳴く。噛みついて伸びきった頭が弱点。' },
  ladonhead: { name: 'ラードーン（頭）', hp: 1, speed: 0, dmg: 0, r: 27, xp: 0, boss: true, dummy: true, ai: 'ladonhead', sprite: 'ladonhead', desc: '' },
  orochi: { name: 'ヤマタノオロチ', hp: 680000, speed: 0, dmg: 35, r: 78, xp: 5000, boss: true, duel: true, ai: 'orochi', color: '#b8bcc8', desc: '一つの体に、八つの頭と八つの尾。背には木が茂り、谷八つ・峰八つにわたる。酒を飲んだ首は、酔って眠りこむ。' },
  orochihead: { name: 'ヤマタノオロチ（頭）', hp: 1, speed: 0, dmg: 0, r: 34, xp: 0, boss: true, dummy: true, ai: 'orochihead', sprite: 'orochihead', desc: '' },
  nidhogg: { name: 'ニーズヘッグ', hp: 810000, speed: 0, dmg: 29, r: 46, xp: 5000, boss: true, duel: true, ai: 'nidhogg', color: '#3a5c9c', desc: '世界樹の根をかじる、暗い竜。世界の終わりのあとにも、羽に死者を乗せて飛んでくる。' },
  nidpart: { name: 'ニーズヘッグ（体）', hp: 1, speed: 0, dmg: 0, r: 26, xp: 0, boss: true, dummy: true, ai: 'nidpart', sprite: 'nidhead', desc: '' },
  // veil：正体を見るまでは、この敵の名前で出す
  draco: { name: '赤い竜', veil: 'gehenna', hp: 1500000, speed: 0, dmg: 33, r: 48, xp: 5000, boss: true, duel: true, ai: 'draco', color: '#c8281e', desc: '七つの頭と十の角、七つの冠を持つ、大いなる赤い竜。尾は天の星の三分の一を引き落とし、地に投げ落とした。' },
  dracopart: { name: '赤い竜（頭）', hp: 1, speed: 0, dmg: 0, r: 34, xp: 0, boss: true, dummy: true, ai: 'dracopart', sprite: 'dracohead', desc: '' },
};

// ---------------------------------------------------------------------
//  工房（永続強化）
// ---------------------------------------------------------------------
export const SHOP = [
  { id: 'might', name: '攻撃力', gem: 'topaz', max: 5, base: 120, per: { might: 0.05 }, t: '攻撃力 +5%' },
  { id: 'maxHp', name: '最大HP', gem: 'jasper', max: 5, base: 100, per: { maxHp: 10 }, t: '最大HP +10' },
  { id: 'armor', name: 'アーマー', gem: 'granite', max: 3, base: 250, per: { armor: 1 }, t: '被ダメージ -1' },
  { id: 'regen', name: '自然回復', gem: 'coal', max: 5, base: 150, per: { regen: 0.2 }, t: 'HP回復 +0.2/秒' },
  { id: 'cooldown', name: 'クールダウン', gem: 'iolite', max: 3, base: 400, per: { cooldown: -0.03 }, t: 'クールダウン短縮 3%' },
  { id: 'area', name: '攻撃範囲', gem: 'milkyquartz', max: 3, base: 300, per: { area: 0.05 }, t: '攻撃範囲 +5%' },
  { id: 'speed', name: '弾速', gem: 'kyanite', max: 3, base: 150, per: { speed: 0.08 }, t: '弾速 +8%' },
  { id: 'duration', name: '持続', gem: 'aquamarine', max: 3, base: 200, per: { duration: 0.1 }, t: '効果時間 +10%' },
  { id: 'moveSpeed', name: '移動速度', gem: 'peridot', max: 3, base: 200, per: { moveSpeed: 0.04 }, t: '移動速度 +4%' },
  { id: 'magnet', name: '回収範囲', gem: 'redberyl', max: 3, base: 150, per: { magnet: 0.15 }, t: '回収範囲 +15%' },
  { id: 'luck', name: '幸運', gem: 'coral', max: 3, base: 300, per: { luck: 0.06 }, t: '幸運 +6%' },
  { id: 'growth', name: '成長', gem: 'prase', max: 5, base: 250, per: { growth: 0.04 }, t: '経験値 +4%' },
  { id: 'greed', name: '強欲', gem: 'titanite', max: 5, base: 150, per: { greed: 0.1 }, t: '獲得コイン +10%' },
  { id: 'crit', name: 'クリティカル', gem: 'diamond', max: 5, base: 250, per: { crit: 0.02 }, t: 'クリティカル率 +2%' },
  { id: 'critDmg', name: 'クリティカル威力', gem: 'ruby', max: 5, base: 250, per: { critDmg: 0.1 }, t: 'クリティカル威力 +10%' },
  { id: 'reroll', name: 'リロール', gem: 'labradorite', max: 5, base: 120, per: { reroll: 1 }, t: 'リロール回数 +1' },
  { id: 'skip', name: 'スキップ', gem: 'peridot', max: 3, base: 150, per: { skip: 1 }, t: 'スキップ回数 +1' },
  { id: 'banish', name: 'バニッシュ', gem: 'obsidian', max: 3, base: 250, per: { banish: 1 }, t: 'バニッシュ回数 +1' },
  { id: 'revive', name: 'リバイブ', gem: 'angelite', max: 1, base: 3000, per: { revive: 1 }, t: '倒れても1度だけ復活' },
  { id: 'amount', name: '弾数', gem: 'nephrite', max: 1, base: 5000, per: { amount: 1 }, t: '全ウェポンの弾数 +1' },
];
export function shopCost(item, lv) {
  return Math.round(item.base * [1, 2.2, 3.8, 6, 9, 13][lv] / 10) * 20;
}
// 上位工房の値下げ：前の値段（宝箱の自動回収 500 万・賢者の石 1,000 万）で払っていたセーブに差額を返し、返した額を返す。
// 自動回収は、払った記録（shopPaid.upper）が今の値段で数えた額より差額ぶん多いときだけ返す（払った額の大きさで見ると、あとから足した
// 高い強化を買ったセーブに、起動のたびに返してしまう）。賢者の石は philosPaid で見分ける。前世にも合流のときに通す（rebirth.js）
// 採掘の極意（前は 100 連から 100M 連までの 7 段階）を 2 つに分けた：6 段階目からを、採掘の奥義へ移す。値段は同じなので、払った額は変わらない。
// 払った額と比べる refundCut より先に通す（前世にも）
export function splitMine(s) {
  const u = s.upgrades2 || {};
  if (!(u.mine100 > 5)) return false;
  u.mine10m = u.mine100 - 5;
  u.mine100 = 5;
  return true;
}
const upperNow = (s) => UPPER_SHOP.reduce((a, it) => a + it.cost.slice(0, (s.upgrades2 || {})[it.id] || 0).reduce((x, y) => x + y, 0), 0);
export function refundCut(s) {
  let back = 0;
  if ((s.upgrades2 || {}).chestAuto && (s.shopPaid || {}).upper - upperNow(s) >= 4000000) {
    s.shopPaid.upper -= 4700000;
    back += 4700000;
  }
  if ((s.unlocked || {})[PHILOS.id] && !s.philosPaid) {
    s.philosPaid = 1000000;
    back += 9000000;
  }
  if (back) s.coins = (s.coins || 0) + back;
  return back;
}
// 上位工房（開く条件は stages.js の GATES。採掘の極意・裏オークションはさらに先のステージで買えるようになる）。工房にはない、ランの遊び方を変える強化だけを置く。
// cost はレベルごとの値段（Lv0→1, 1→2, …）。効果は per の値 × レベル（BASE_STATS に初期値 0）
export const UPPER_SHOP = [
  { id: 'startLv', name: '初期強化', max: 3, cost: [15000, 30000, 60000], per: { startLv: 1 }, t: '開始時のレベルアップ +1' },
  { id: 'choice', name: '選択肢', max: 1, cost: [60000], per: { choice: 1 }, t: 'レベルアップ選択肢 +1' },
  { id: 'art2', name: '秘宝の持ち込み', max: 1, cost: [50000], per: { art2: 1 }, t: '秘宝の持込 2 枠（最大所持 +1）' },
  { id: 'chestPlus', name: '宝箱の中身', max: 2, cost: [20000, 40000], per: { chestPlus: 1 }, t: '宝箱から出る強化 +1' },
  { id: 'bossChest', name: 'ボスの宝箱', max: 1, cost: [30000], per: { bossChest: 1 }, t: 'ボスの宝箱から必ず 5 つ出る' },
  { id: 'heatCoin', name: 'ヒートの報酬', max: 5, cost: [8000, 12000, 16000, 20000, 24000], per: { heatCoin: 0.06 }, t: 'ヒートごとの獲得コイン +6%' },
  { id: 'roughUp', name: '原石の目利き', max: 5, cost: [6000, 9000, 12000, 15000, 18000], per: { roughUp: 0.2 }, t: '原石の出やすさ +20%' },
  { id: 'feverUp', name: 'フィーバー延長', max: 5, cost: [5000, 8000, 11000, 14000, 17000], per: { feverUp: 1 }, t: 'フィーバーの時間 +1秒' },
  { id: 'breakUp', name: 'ブレイク強化', max: 5, cost: [5000, 8000, 11000, 14000, 17000], per: { breakUp: 0.1 }, t: 'ブレイク蓄積 +10%' },
  { id: 'lbUp', name: 'リミットブレイク強化', max: 2, cost: [20000, 40000], per: { lbUp: 0.5 }, t: 'ウェポン LB 強化量 +50%' },
  { id: 'charmLb', name: 'チャーム・リミットブレイク', max: 1, cost: [60000], per: { charmLb: 1 }, t: '最大 Lv チャームの LB 解放' },
  { id: 'autoPick', name: 'オートコレクト', max: 1, cost: [20000], per: { autoPick: 1 }, t: 'LvUP・宝箱を自動取得（切替可）' },
  { id: 'chestAuto', name: '宝箱の自動回収', max: 1, cost: [300000], per: { chestAuto: 1 }, t: '盤面の宝箱を自動で引き寄せ' },
  // ここから下はラン外の強化（採掘・研磨工房）。効果は ui.js ／ atelier-ui.js で upperLv を見て切り替える
  // tl：レベルごとに中身が違う強化の、1 レベルずつの説明
  { id: 'mine100', name: '採掘の極意', max: 5, cost: [3e4, 3e5, 3e6, 3e7, 3e8], per: {}, t: '採掘 100 連解放（秘石 5 確定）', tl: ['採掘 100 連解放（秘石 5 確定）', '採掘 1K 連解放（秘石 50 確定）', '採掘 10K 連解放（秘石 500 確定）', '採掘 100K 連解放', '採掘 1M 連解放'] },
  // after：先に最大まで上げておく強化
  { id: 'mine10m', name: '採掘の奥義', max: 4, cost: [3e9, 3e10, 3e11, 3e12], per: {}, after: 'mine100', t: '採掘 10M 連解放', tl: ['採掘 10M 連解放', '採掘 100M 連解放', '採掘 1B 連解放', '採掘 10B 連解放'] },
  { id: 'blackAuction', name: '裏オークション', max: 1, cost: [50000], per: {}, t: '高品質の裏オークション解放' },
];
// 先に最大まで上げておく強化が、まだ終わっていないもの（終わっていれば undefined）
export const upperBefore = (s, it) => UPPER_SHOP.find((x) => x.id === it.after && ((s.upgrades2 || {})[x.id] || 0) < x.max);

// ---------------------------------------------------------------------
//  実績
// ---------------------------------------------------------------------
// BOSS モードの最高記録（倒したボスの数）を、何周ぶんかに直す
const gearOf = (s) => s.gear || {}, whelpIn = (s) => s.whelp || {};
const rushLaps = (s, id) => Math.floor(((s.bossRush || {})[id] || 0) / STAGE_BY_ID[id].events.filter((e) => e.type === 'boss').length);
export const ACHIEVEMENTS = [
  // 並び順がそのまま実績の画面の順。同じ系統をまとめて、易しい順に並べる
  // m：メダル（0 ブロンズ ／ 1 カッパー ／ 2 シルバー ／ 3 ゴールド）。難しさで決める（ゴールドはいちばんやり込んだ先だけ）
  // coins：もらえるコイン。ゴールドだけに付ける（ふつうに遊んで取れる実績に付けると、工房が STAGE 1 の 1 回で半分進む）
  // 撃破数
  { id: 'kill1', m: 0, name: 'ファーストブラッド', t: '敵を1体倒す', check: (r) => r.kills >= 1 },
  { id: 'kill100', m: 0, name: '100 KILLS', t: '1回のプレイで100体撃破', check: (r) => r.kills >= 100 },
  { id: 'kill500', m: 0, name: '500 KILLS', t: '1回のプレイで500体撃破', check: (r) => r.kills >= 500 },
  { id: 'kill1000', m: 1, name: '千人斬り', t: '1回のプレイで1000体撃破', unlock: 'labradorite', check: (r) => r.kills >= 1000 },
  { id: 'kill3000', m: 1, name: 'ダスクハンター', t: '1回のプレイで3000体撃破', check: (r) => r.kills >= 3000 },
  { id: 'kill5000', m: 2, name: 'カタストロフ', t: '1回のプレイで5000体撃破', check: (r) => r.kills >= 5000 },
  // レベル
  { id: 'lv10', m: 0, name: 'Lv.10', t: 'レベル10到達', check: (r) => r.level >= 10 },
  { id: 'lv15', m: 0, name: 'Lv.15', t: 'レベル15到達', check: (r) => r.level >= 15 },
  { id: 'lv30', m: 1, name: 'Lv.30', t: 'レベル30到達', unlock: 'emerald', check: (r) => r.level >= 30 },
  { id: 'lv50', m: 1, name: 'Lv.50', t: 'レベル50到達', check: (r) => r.level >= 50 },
  { id: 'lv70', m: 2, name: 'Lv.70', t: 'レベル70到達', check: (r) => r.level >= 70 },
  // 生存時間：画面の時計（リザルトの生存時間）で判定する。HURRY で時計が速く進んだ分も含む（エンドレスの id は旧仕様の分数のまま）
  { id: 'time3', m: 0, name: 'サバイバー I', t: '3分間生存', check: (r) => r.time >= 180 },
  { id: 'time5', m: 1, name: 'サバイバー II', t: '5分間生存', unlock: 'angelite', check: (r) => r.time >= 300 },
  { id: 'endless20', m: 2, name: 'エンドレス・ナイト', t: 'エンドレスで10分生存', check: (r) => r.endless && r.time >= 600 },
  { id: 'endless40', m: 3, name: 'エターナル', t: 'エンドレスで20分生存', coins: 5000, check: (r) => r.endless && r.time >= 1200 },
  // ステージクリア
  { id: 'clear', m: 1, name: 'ブリリアンス', t: '黒曜の荒野をクリア', unlock: 'diamond', check: (r) => r.cleared && r.stageId === 'wastes' },
  { id: 'clear2', m: 1, name: 'プリズム・ブレイカー', t: 'STAGE 2 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'cavern' },
  { id: 'clear3', m: 1, name: 'マグマ・ダイバー', t: 'STAGE 3 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'magma' },
  { id: 'clear4', m: 1, name: 'アブソリュート・ゼロ', t: 'STAGE 4 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'tundra' },
  { id: 'clear5', m: 2, name: 'ヴォイド・ウォーカー', t: 'STAGE 5 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'void' },
  { id: 'clear6', m: 1, name: 'アビサル・レクイエム', t: 'STAGE 6 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'deep' },
  { id: 'clear7', m: 1, name: 'ドリーム・ブレイカー', t: 'STAGE 7 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'rlyeh' },
  { id: 'clear8', m: 1, name: 'ティータイム・イズ・オーバー', t: 'STAGE 8 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'lake' },
  { id: 'clear9', m: 1, name: 'アンマスクド', t: 'STAGE 9 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'carcosa' },
  { id: 'clear10', m: 1, name: 'ビヨンド・ジ・インフィニット', t: 'STAGE 10 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'space' },
  { id: 'clear11', m: 2, name: 'ラスト・ララバイ', t: 'STAGE 11 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'azathoth' },
  { id: 'clear12', m: 1, name: 'ストーム・テイマー', t: 'STAGE 12 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'yushu' },
  { id: 'clear13', m: 1, name: 'アフター・ザ・デリュージ', t: 'STAGE 13 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'uzan' },
  { id: 'clear14', m: 1, name: 'ラスト・サパー', t: 'STAGE 14 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'sanki' },
  { id: 'clear15', m: 2, name: 'セブンス・デイ', t: 'STAGE 15 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'chuou' },
  { id: 'clear16', m: 1, name: 'アッシュ・トゥ・アッシュ', t: 'STAGE 16 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'calcinatio' },
  { id: 'clear17', m: 1, name: 'ユニバーサル・ソルベント', t: 'STAGE 17 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'solutio' },
  { id: 'clear18', m: 1, name: 'サトル・アンド・グロス', t: 'STAGE 18 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'separatio' },
  { id: 'clear19', m: 1, name: 'ケミカル・ウェディング', t: 'STAGE 19 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'coniunctio' },
  { id: 'clear20', m: 1, name: 'ピーコックス・テイル', t: 'STAGE 20 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'fermentatio' },
  { id: 'clear21', m: 1, name: 'ボーン・イン・ア・フラスク', t: 'STAGE 21 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'distillatio' },
  { id: 'clear22', m: 2, name: 'マグナム・オプス', t: 'STAGE 22 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'coagulatio' },
  { id: 'clear23', m: 1, name: 'アミューズ・ブーシュ', t: 'STAGE 23 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'otoshi' },
  { id: 'clear24', m: 1, name: 'ボガティーリ', t: 'STAGE 24 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'puchai' },
  { id: 'clear25', m: 1, name: 'ル・フィアンセ', t: 'STAGE 25 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'huisne' },
  { id: 'clear26', m: 1, name: 'シグルズ', t: 'STAGE 26 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'gnita' },
  { id: 'clear27', m: 1, name: 'アルケイデス', t: 'STAGE 27 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'hesperis' },
  { id: 'clear28', m: 1, name: 'スサノオ', t: 'STAGE 28 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'izumo' },
  { id: 'clear29', m: 1, name: 'リーヴスラシル', t: 'STAGE 29 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'hvergelmir' },
  { id: 'clear30', m: 2, name: 'ミカエル', t: 'STAGE 30 の最終ボスを倒す', check: (r) => r.cleared && r.stageId === 'patmos' },
  { id: 'chapter1', m: 2, meta: true, name: 'ダスク・イクリプス', t: '第1章のステージをすべてクリア', check: (r, s) => ['wastes', 'cavern', 'magma', 'tundra', 'void'].every((id) => s.stages[id] && s.stages[id].cleared) },
  { id: 'chapter2', m: 2, meta: true, name: 'ツアー・コンプリート', t: '第2章のステージをすべてクリア', check: (r, s) => ['deep', 'rlyeh', 'lake', 'carcosa', 'space', 'azathoth'].every((id) => s.stages[id] && s.stages[id].cleared) },
  { id: 'chapter3', m: 2, meta: true, name: 'マンデート・オブ・ヘヴン', t: '第3章のステージをすべてクリア', check: (r, s) => ['yushu', 'uzan', 'sanki', 'chuou'].every((id) => s.stages[id] && s.stages[id].cleared) },
  { id: 'chapter4', m: 2, meta: true, name: 'フィロソファーズ・ストーン', t: '第4章のステージをすべてクリア', check: (r, s) => ['calcinatio', 'solutio', 'separatio', 'coniunctio', 'fermentatio', 'distillatio', 'coagulatio'].every((id) => s.stages[id] && s.stages[id].cleared) },
  // ヒート・モード
  { id: 'heat1', m: 1, name: 'ヒートアップ', t: 'HEAT 1以上でクリア', unlock: 'aquamarine', check: (r) => r.cleared && r.heat >= 1 },
  { id: 'heat3', m: 1, name: 'オーバーヒート', t: 'HEAT 3以上でクリア', check: (r) => r.cleared && r.heat >= 3 },
  { id: 'heat5', m: 2, name: 'メルトダウン', t: 'HEAT 5でクリア', check: (r) => r.cleared && r.heat >= 5 },
  { id: 'heat10', m: 3, name: 'スーパーノヴァ', t: 'HEAT 10でクリア', coins: 15000, check: (r) => r.cleared && r.heat >= 10 },
  { id: 'heat15', m: 3, name: 'ハイパーノヴァ', t: 'HEAT 15でクリア', coins: 40000, check: (r) => r.cleared && r.heat >= 15 },
  { id: 'heat20', m: 3, name: 'ビッグバン', t: 'HEAT 20でクリア', coins: 100000, check: (r) => r.cleared && r.heat >= 20 },
  { id: 'heat5void', m: 2, name: '極光', t: 'STAGE 5 を HEAT 5 でクリア', check: (r) => r.cleared && r.heat >= 5 && r.stageId === 'void' },
  { id: 'heat5azath', m: 2, name: 'アウター・ゴッド', t: 'STAGE 11 を HEAT 5 でクリア', check: (r) => r.cleared && r.heat >= 5 && r.stageId === 'azathoth' },
  { id: 'heat5chuou', m: 3, name: 'プライモーディアル・カオス', t: 'STAGE 15 を HEAT 5 でクリア', coins: 45000, check: (r) => r.cleared && r.heat >= 5 && r.stageId === 'chuou' },
  { id: 'heat5coag', m: 3, name: 'ルベド', t: 'STAGE 22 を HEAT 5 でクリア', coins: 60000, check: (r) => r.cleared && r.heat >= 5 && r.stageId === 'coagulatio' },
  { id: 'hyperclear', m: 1, name: 'ハイパー・ドライブ', t: 'HYPER でステージをクリア', check: (r) => r.cleared && r.hyper },
  { id: 'hurryclear', m: 1, name: 'タイム・アタッカー', t: 'HURRY でステージをクリア', check: (r) => r.cleared && r.hurry },
  // 縛りクリア
  { id: 'solo', m: 1, name: 'ミニマリスト', t: 'ウェポン2つ以下でステージをクリア', check: (r) => r.cleared && r.weaponCount <= 2 },
  { id: 'onegem', m: 2, name: 'ワン・ジュエル', t: 'ウェポン1つだけでステージをクリア', check: (r) => r.cleared && r.weaponCount <= 1 },
  { id: 'scratch', m: 2, name: 'かすり傷', t: '受けたダメージ100以下でステージをクリア', check: (r) => r.cleared && (r.hurt || 0) <= 100 },
  // ボス
  { id: 'boss1', m: 0, name: 'レジサイド', t: 'ボスを倒す', check: (r) => r.bosses >= 1 },
  { id: 'boss2', m: 1, name: 'ドラゴンスレイヤー', t: '1回のプレイでボスを2体撃破', unlock: 'kyanite', check: (r) => r.bosses >= 2 },
  { id: 'boss3', m: 1, name: 'ボス・ラッシュ', t: '1回のプレイでボスを3体撃破', check: (r) => r.bosses >= 3 },
  // BOSS モードの最終ボス連戦（倒したボスの最高記録を周の数に直して判定する）
  { id: 'finale1_3', m: 2, meta: true, name: 'ダスク・ガントレット', t: '第1章 最終ボス連戦 3 周クリア', check: (r, s) => rushLaps(s, 'finale1') >= 3 },
  { id: 'finale1_6', m: 2, meta: true, name: 'ダスク・オンスロート', t: '第1章 最終ボス連戦 5 周クリア', check: (r, s) => rushLaps(s, 'finale1') >= 5 },
  { id: 'finale1_10', m: 3, meta: true, name: 'ダスク・アポセオシス', t: '第1章 最終ボス連戦 7 周クリア', coins: 40000, check: (r, s) => rushLaps(s, 'finale1') >= 7 },
  { id: 'finale2_3', m: 2, meta: true, name: 'コズミック・ガントレット', t: '第2章 最終ボス連戦 3 周クリア', check: (r, s) => rushLaps(s, 'finale2') >= 3 },
  { id: 'finale2_6', m: 2, meta: true, name: 'コズミック・オンスロート', t: '第2章 最終ボス連戦 5 周クリア', check: (r, s) => rushLaps(s, 'finale2') >= 5 },
  { id: 'finale2_10', m: 3, meta: true, name: 'コズミック・アポセオシス', t: '第2章 最終ボス連戦 7 周クリア', coins: 60000, check: (r, s) => rushLaps(s, 'finale2') >= 7 },
  { id: 'finale3_3', m: 2, meta: true, name: 'ヘヴンリー・ガントレット', t: '第3章 最終ボス連戦 3 周クリア', check: (r, s) => rushLaps(s, 'finale3') >= 3 },
  { id: 'finale3_6', m: 2, meta: true, name: 'ヘヴンリー・オンスロート', t: '第3章 最終ボス連戦 5 周クリア', check: (r, s) => rushLaps(s, 'finale3') >= 5 },
  { id: 'finale3_10', m: 3, meta: true, name: 'ヘヴンリー・アポセオシス', t: '第3章 最終ボス連戦 7 周クリア', coins: 80000, check: (r, s) => rushLaps(s, 'finale3') >= 7 },
  { id: 'finale4_3', m: 2, meta: true, name: 'アルケミカル・ガントレット', t: '第4章 最終ボス連戦 3 周クリア', check: (r, s) => rushLaps(s, 'finale4') >= 3 },
  { id: 'finale4_6', m: 2, meta: true, name: 'アルケミカル・オンスロート', t: '第4章 最終ボス連戦 5 周クリア', check: (r, s) => rushLaps(s, 'finale4') >= 5 },
  { id: 'finale4_10', m: 3, meta: true, name: 'アルケミカル・アポセオシス', t: '第4章 最終ボス連戦 7 周クリア', coins: 100000, check: (r, s) => rushLaps(s, 'finale4') >= 7 },
  { id: 'finale5_3', m: 2, meta: true, name: 'ドラコニック・ガントレット', t: '第5章 最終ボス連戦 3 周クリア', check: (r, s) => rushLaps(s, 'finale5') >= 3 },
  { id: 'finale5_6', m: 2, meta: true, name: 'ドラコニック・オンスロート', t: '第5章 最終ボス連戦 5 周クリア', check: (r, s) => rushLaps(s, 'finale5') >= 5 },
  { id: 'finale5_10', m: 3, meta: true, name: 'ドラコニック・アポセオシス', t: '第5章 最終ボス連戦 7 周クリア', coins: 120000, check: (r, s) => rushLaps(s, 'finale5') >= 7 },
  // 装備・進化
  { id: 'full', m: 0, name: 'フルセット', t: 'ウェポンを4種類そろえる', check: (r) => r.weaponCount >= 4 },
  { id: 'evo', m: 0, name: 'エヴォリューション', t: 'ウェポンを進化させる', check: (r) => r.evolved >= 1 },
  { id: 'evo3', m: 1, name: 'トリプル・エヴォ', t: '1回のプレイで3つ進化', check: (r) => r.evolved >= 3 },
  { id: 'evo4', m: 2, name: 'フル・エヴォリューション', t: '1回のプレイで4つ進化', check: (r) => r.evolved >= 4 },
  // フィーバー・コンボ
  { id: 'fever', m: 0, name: 'FEVER', t: 'フィーバーを発動', check: (r) => r.fevers >= 1 },
  { id: 'fever5', m: 1, name: 'フィーバー中毒', t: '1回のプレイで5回フィーバー', unlock: 'rhodochrosite', check: (r) => r.fevers >= 5 },
  { id: 'fever10', m: 1, name: 'フィーバー・ジャンキー', t: '1回のプレイで10回フィーバー', check: (r) => r.fevers >= 10 },
  { id: 'combo100', m: 0, name: 'コンボ・アーティスト', t: '100 COMBO を達成', check: (r) => r.maxCombo >= 100 },
  { id: 'combo300', m: 1, name: 'コンボ・マエストロ', t: '300 COMBO を達成', check: (r) => r.maxCombo >= 300 },
  // ダメージ
  { id: 'dmg1m', m: 0, name: 'ミリオン', t: '1回のプレイで1Mダメージ', check: (r) => r.damage >= 1e6 },
  { id: 'dmg10m', m: 1, name: 'テンミリオン', t: '1回のプレイで10Mダメージ', check: (r) => r.damage >= 1e7 },
  { id: 'dmg100m', m: 2, name: 'ハンドレッド・ミリオン', t: '1回のプレイで100Mダメージ', check: (r) => r.damage >= 1e8 },
  // 戦い方
  { id: 'miracle', m: 0, name: 'ミラクル', t: 'オパールの奇跡を発生させる', check: (r) => r.miracles >= 1 },
  { id: 'miracle10', m: 1, name: 'ミラクル・ワーカー', t: '1回のプレイで奇跡を10回', check: (r) => r.miracles >= 10 },
  { id: 'heal300', m: 0, name: 'リジェネレーター', t: '1回のプレイで HP を合計300回復', check: (r) => r.healed >= 300 },
  { id: 'heal1000', m: 1, name: 'ラザロ', t: '1回のプレイで HP を合計1000回復', check: (r) => r.healed >= 1000 },
  { id: 'charm100', m: 0, name: 'チャーマー', t: '1回のプレイで100体を魅了', check: (r) => r.charmed >= 100 },
  { id: 'charm500', m: 1, name: 'ハーメルン', t: '1回のプレイで500体を魅了', check: (r) => r.charmed >= 500 },
  { id: 'runner', m: 0, name: 'ワンダラー', t: '1回のプレイで長い距離を移動する', check: (r) => r.moved >= 30000 },
  { id: 'arts3', m: 1, name: 'トレジャー・ハンター', t: '1回のプレイで秘宝を3つ集める', check: (r) => (r.arts || []).length >= 3 },
  // コイン
  { id: 'coin500', m: 1, name: 'リッチ', t: '1回のプレイでコイン500枚', unlock: 'amber', check: (r) => r.coins >= 500 },
  { id: 'coin3000', m: 1, name: 'ゴールドラッシュ', t: '1回のプレイでコイン3000枚', check: (r) => r.coins >= 3000 },
  { id: 'rich1m', m: 2, meta: true, name: 'ミリオネア', t: '累計でコインを1M枚獲得', check: (r, s) => s.totalCoins >= 1e6 },
  // 研磨工房（meta: ラン以外のタイミングでも判定する）
  { id: 'polish1', m: 0, meta: true, name: 'ファースト・カット', t: '原石を研磨する', check: (r, s) => s.stats.polished >= 1 },
  { id: 'polish100', m: 1, meta: true, name: '研磨職人', t: '原石を100個研磨する', check: (r, s) => s.stats.polished >= 100 },
  { id: 'polish500', m: 2, meta: true, name: '研磨の巨匠', t: '原石を500個研磨する', check: (r, s) => s.stats.polished >= 500 },
  { id: 'polishSS', m: 1, meta: true, name: 'パーフェクト・カット', t: 'SS品質の宝石を研磨する', check: (r, s) => s.stats.polishSS >= 1 },
  { id: 'polishSS10', m: 1, meta: true, name: 'パーフェクショニスト', t: 'SS品質の宝石を10個研磨する', check: (r, s) => s.stats.polishSS >= 10 },
  { id: 'coll5', m: 0, meta: true, name: 'ジュエル・ビギナー', t: '宝石を5種類コレクションする', check: (r, s) => Object.values(s.jewels).filter((j) => j.n).length >= 5 },
  { id: 'coll14', m: 1, meta: true, name: 'コレクター', t: '宝石を14種類コレクションする', unlock: 'opal', check: (r, s) => Object.values(s.jewels).filter((j) => j.n).length >= 14 },
  { id: 'coll28', m: 2, meta: true, name: 'ジュエル・マスター', t: '宝石を全種類コレクションする', check: (r, s) => Object.values(s.jewels).filter((j) => j.n).length >= Object.keys(GEMS).length },
  { id: 'master', m: 2, meta: true, name: '極めし輝き', t: 'いずれかの宝石の練度を最大にする', check: (r, s) => Object.values(s.jewels).some((j) => j.best >= 4 && j.n >= 30) },
  // 採掘・伝説の宝石・スロット
  { id: 'gacha100', m: 1, meta: true, name: 'ディープ・マイナー', t: '採掘を100回する', check: (r, s) => s.stats.gacha >= 100 },
  { id: 'legend1', m: 1, meta: true, name: 'レジェンダリー', t: '伝説の宝石を 1 つ完成させる', check: (r, s) => legendsDone(s) >= 1 },
  { id: 'legendAll', m: 3, meta: true, name: 'ヒストリー・オブ・ジュエルズ', t: '伝説の宝石をすべて完成させる', coins: 100000, check: (r, s) => legendsDone(s) >= LEGENDS.length },
  { id: 'slotJackpot', m: 2, meta: true, name: 'ジャックポット', t: 'スロットでジャックポット達成', check: (r, s) => !!(s.slot && s.slot.jp > 0) },
  // 百獣
  { id: 'beast1', m: 1, meta: true, name: 'ビースト・テイマー', t: '百獣を召喚する', check: (r, s) => Object.keys(s.beasts || {}).length >= 1 },
  { id: 'beast_ruby', m: 1, meta: true, name: '『ルビー』', t: '百獣のニホンウサギを召喚する', check: (r, s) => ((s.beasts || {}).ruby || 0) >= 1 },
  { id: 'beast_sapphire', m: 1, meta: true, name: '『サフィー』', t: '百獣のキャバリアを召喚する', check: (r, s) => ((s.beasts || {}).sapphire || 0) >= 1 },
  { id: 'beast_garnet', m: 1, meta: true, name: '『ガーネット』', t: '百獣のペルシャを召喚する', check: (r, s) => ((s.beasts || {}).garnet || 0) >= 1 },
  { id: 'beast_labradorite', m: 1, meta: true, name: '『ラブラ』', t: '百獣のポーラベアを召喚する', check: (r, s) => ((s.beasts || {}).labradorite || 0) >= 1 },
  { id: 'beast_angelite', m: 1, meta: true, name: '『エンジェラ』', t: '百獣のアルパカを召喚する', check: (r, s) => ((s.beasts || {}).angelite || 0) >= 1 },
  { id: 'beast_peridot', m: 1, meta: true, name: '『ペリドット』', t: '百獣のパピヨンを召喚する', check: (r, s) => ((s.beasts || {}).peridot || 0) >= 1 },
  { id: 'beast_diamond', m: 1, meta: true, name: '『ダイアナ』', t: '百獣のマンチカンを召喚する', check: (r, s) => ((s.beasts || {}).diamond || 0) >= 1 },
  { id: 'beast_pectolite', m: 1, meta: true, name: '『ラリマー』', t: '百獣のホッキョクギツネを召喚する', check: (r, s) => ((s.beasts || {}).pectolite || 0) >= 1 },
  { id: 'beast_rhodochrosite', m: 1, meta: true, name: '『ローサ』', t: '百獣のエゾヒグマを召喚する', check: (r, s) => ((s.beasts || {}).rhodochrosite || 0) >= 1 },
  { id: 'beast_coral', m: 1, meta: true, name: '『サンゴ』', t: '百獣のレッドタビーを召喚する', check: (r, s) => ((s.beasts || {}).coral || 0) >= 1 },
  { id: 'beast_obsidian', m: 1, meta: true, name: '『ディアン』', t: '百獣のメイクーンを召喚する', check: (r, s) => ((s.beasts || {}).obsidian || 0) >= 1 },
  { id: 'beast7', m: 2, meta: true, name: 'アニマル・キングダム', t: '百獣を7種類召喚する', check: (r, s) => Object.keys(s.beasts || {}).length >= 7 },
  { id: 'beast10', m: 2, meta: true, name: 'ビースト・ロード', t: 'いずれかの百獣を Lv10 にする', check: (r, s) => Object.values(s.beasts || {}).some((v) => v >= 10) },
  // アクセサリー。need：それまで一覧にも数にも出さない（gear 初めて手に入れるまで ／ six 上位工房に★6 が現れるまで。ui.js の achList）
  { id: 'gear1', m: 0, meta: true, need: 'gear', name: 'アンボックス', t: 'アクセサリーを手に入れる', check: (r, s) => gearOf(s).n >= 1 },
  { id: 'gearSet', m: 0, meta: true, need: 'gear', name: 'フル・コーディネート', t: 'アクセサリーを3つとも着ける', check: (r, s) => wornOf(s.gear).length >= 3 },
  { id: 'gearReso', m: 0, meta: true, need: 'gear', name: 'レゾナンス', t: '使うジュエルと同じ宝石のアクセサリーを着ける', check: (r, s) => wornOf(s.gear).some((x) => x.g === s.selected) },
  { id: 'well1', m: 0, meta: true, need: 'gear', name: 'ウィッシング・ウェル', t: 'アクセサリーを泉に投げる', check: (r, s) => gearOf(s).tossed >= 1 },
  { id: 'gear100', m: 1, meta: true, need: 'gear', name: 'ジュエリー・ボックス', t: 'アクセサリーを100個手に入れる', check: (r, s) => gearOf(s).n >= 100 },
  { id: 'gear4', m: 1, meta: true, need: 'gear', name: 'ファイン・ジュエリー', t: '★4 のアクセサリーを手に入れる', check: (r, s) => gearOf(s).top >= 4 },
  { id: 'gearParure', m: 1, meta: true, need: 'gear', name: 'パリュール', t: '3つとも同じ宝石のアクセサリーを着ける', check: (r, s) => { const w = wornOf(s.gear); return w.length >= 3 && w.every((x) => x.g === w[0].g); } },
  { id: 'gearGreed', m: 1, need: 'gear', name: 'グリード', t: '1回のプレイで金の宝箱を7個開ける', check: (r) => r.boxes >= 7 },
  { id: 'well200', m: 1, meta: true, need: 'gear', name: 'トレヴィ', t: 'アクセサリーを泉に200個投げる', check: (r, s) => gearOf(s).tossed >= 200 },
  { id: 'gear5', m: 2, meta: true, need: 'gear', name: 'ハイ・ジュエリー', t: '★5 のアクセサリーを手に入れる', check: (r, s) => gearOf(s).top >= 5 },
  { id: 'gearCrown', m: 2, meta: true, need: 'gear', name: 'クラウン・ジュエルズ', t: '★5 のアクセサリーを3つとも着ける', check: (r, s) => { const w = wornOf(s.gear); return w.length >= 3 && w.every((x) => x.r >= 5); } },
  { id: 'gear500', m: 2, meta: true, need: 'gear', name: 'ドラゴンズ・ホード', t: 'アクセサリーを500個手に入れる', check: (r, s) => gearOf(s).n >= 500 },
  { id: 'gearFive', m: 2, meta: true, need: 'gear', name: 'プラス・ヴァンドーム', t: `★5 を${FIVE_NEED}個手に入れる`, check: (r, s) => fiveDone(gearOf(s)) },
  { id: 'gear6', m: 3, meta: true, need: 'six', name: 'アンドヴァラナウト', t: '★6 のアクセサリーを手に入れる', coins: 100000, check: (r, s) => gearOf(s).top >= 6 },
  // 子竜と、竜の呼び出し。need：whelp 卵が現れるまで ／ call 呼び出せる竜ができるまで
  { id: 'whelp1', m: 1, meta: true, need: 'whelp', name: 'ハッチング', t: '竜の卵を孵化させる', check: (r, s) => whelpIn(s).lv >= 1 },
  { id: 'whelp30', m: 2, meta: true, need: 'whelp', name: 'ジェム・イーター', t: '子竜をLv30にする', check: (r, s) => whelpIn(s).lv >= 30 },
  { id: 'whelp100', m: 3, meta: true, need: 'whelp', name: 'ドラゴン・ライダー', t: '子竜をLv100にする', check: (r, s) => whelpIn(s).lv >= 100 },
  { id: 'call1', m: 2, meta: true, need: 'call', name: 'サモナー', t: '呼び出した竜を倒す', check: (r, s) => Object.keys(whelpIn(s).won || {}).length >= 1 },
  { id: 'call8', m: 3, meta: true, need: 'call', name: 'ドラゴン・ロード', t: '8体の竜をすべて呼び出して倒す', check: (r, s) => Object.keys(whelpIn(s).won || {}).length >= 8 },
  { id: 'fineSet', m: 3, meta: true, need: 'call', name: 'レガリア', t: '極上のアクセサリーを3つとも着ける', check: (r, s) => { const w = wornOf(s.gear); return w.length >= 3 && w.every((x) => x.r >= 7); } },
  // オークション
  { id: 'auction1', m: 1, meta: true, name: 'ハンマー・プライス', t: 'オークションで落札する', check: (r, s) => (s.stats.auctionWins || 0) >= 1 },
  { id: 'auction10', m: 2, meta: true, name: 'コレクターズ・アイ', t: 'オークションで10回落札する', check: (r, s) => (s.stats.auctionWins || 0) >= 10 },
  // 工房
  { id: 'backroom', m: 2, meta: true, name: 'マスターワークス', t: '上位工房を解放する', check: (r, s) => s.upperShop },
  { id: 'backroomMax', m: 3, meta: true, name: 'マスターワークス・コンプリート', t: '上位工房の強化をすべて最大にする', coins: 10000, check: (r, s) => UPPER_SHOP.every((it) => ((s.upgrades2 || {})[it.id] || 0) >= it.max) },
  // 経営
  { id: 'biz1', m: 0, meta: true, name: 'ファースト・クレーム', t: '経営で鉱山を開く', check: (r, s) => bizStat(s, 'maxMines') >= 1 },
  { id: 'biz2mine', m: 1, meta: true, name: 'ツイン・クレーム', t: '経営で鉱山を2つ開く', unlock: 'amethyst', check: (r, s) => bizStat(s, 'maxMines') >= 2 },
  { id: 'bizFactory', m: 0, meta: true, name: 'カッティング・ハウス', t: '経営で提携工場を変更する', check: (r, s) => bizStat(s, 'refac') >= 1 },
  { id: 'bizShop', m: 1, meta: true, name: 'ブティック・オープン', t: '経営で直営店を出店する', check: (r, s) => bizStat(s, 'maxShops') >= 1 },
  { id: 'bizBoss', m: 1, meta: true, name: 'マネジメント', t: '経営で自動強化（★1）を解放する', check: (r, s) => !!bizOf(s) && bizOf(s).stars >= 1 },
  { id: 'bizCert', m: 1, meta: true, name: 'ペディグリー', t: '経営で名ルートを発見する', check: (r, s) => !!bizOf(s) && Object.keys(bizOf(s).routes || {}).length >= 1 },
  { id: 'bizOrder', m: 1, meta: true, name: 'オン・オーダー', t: '経営で来客との商談を成立させる', check: (r, s) => bizStat(s, 'vip') >= 1 },
  { id: 'bizOrder30', m: 2, meta: true, name: 'プリファード・サプライヤー', t: '経営で来客との商談を30回成立させる', check: (r, s) => bizStat(s, 'vip') >= 30 },
  { id: 'bizAuction', m: 1, meta: true, name: 'ゴーイング・ゴーン', t: '経営の名石オークションで落札される', check: (r, s) => bizStat(s, 'auction') >= 1 },
  { id: 'bizSight', m: 2, meta: true, name: 'サイトホルダー', t: '経営でジュワネング鉱山を開く', check: (r, s) => bizStat(s, 'maxMines') >= 28 },
  { id: 'bizAllMines', m: 2, meta: true, name: 'グローバル・クレーム', t: '経営ですべての鉱山を開く', check: (r, s) => bizStat(s, 'maxMines') >= 29 },
  { id: 'bizAllShops', m: 2, meta: true, name: 'ワールド・ブティック', t: '経営ですべての直営店を出店する', check: (r, s) => bizStat(s, 'maxShops') >= 8 },
  { id: 'bizFind', m: 1, meta: true, name: 'ネームド・ストーン', t: '経営で名石を発掘する', check: (r, s) => bizStat(s, 'finds') >= 1 },
  { id: 'bizVault10', m: 2, meta: true, name: 'トレジャリー', t: '経営の宝物庫に名石を10点収蔵する', check: (r, s) => !!bizOf(s) && (bizOf(s).vault || []).length >= 10 },
  { id: 'bizPolishSS', m: 2, meta: true, name: 'マスターピース', t: '経営の名石を SS 品質に研磨する', check: (r, s) => !!bizOf(s) && (bizOf(s).vault || []).concat(bizOf(s).finds || []).some((f) => !f.raw && f.score != null && f.g >= 4) },
  { id: 'bizDeal10', m: 1, meta: true, name: 'ディールメーカー', t: '経営で再上場を3回行う', check: (r, s) => !!bizOf(s) && bizOf(s).ipos >= 3 },
  { id: 'bizDiv', m: 0, meta: true, name: 'ディビデンド', t: '経営の配当を受け取る', check: (r, s) => !!bizOf(s) && bizOf(s).divTotal >= 1 },
  { id: 'bizRank3', m: 1, meta: true, name: 'ジュエル・マーチャント', t: '企業ランク「宝石商」到達', check: (r, s) => !!bizOf(s) && bizOf(s).rank >= 3 },
  { id: 'bizRank5', m: 2, meta: true, name: 'トレーディング・ハウス', t: '企業ランク「宝石商社」到達', check: (r, s) => !!bizOf(s) && bizOf(s).rank >= 5 },
  { id: 'bizRank7', m: 3, meta: true, name: 'ジュエル・ダイナスティ', t: '企業ランク「宝石財閥」到達', coins: 20000, check: (r, s) => !!bizOf(s) && bizOf(s).rank >= 7 },
  { id: 'bizDiv100k', m: 2, meta: true, name: 'シェアホルダー', t: '経営の配当で累計100Kコインを受取', check: (r, s) => !!bizOf(s) && bizOf(s).divTotal >= 1e5 },
  // やり込み
  { id: 'allchars', m: 2, meta: true, name: 'オールスター', t: 'すべてのジュエルを解放する', check: (r, s) => CHAR_IDS.every((id) => s.unlocked[id]) },
  { id: 'rank5', m: 0, meta: true, name: 'アクリル・ハート', t: 'ユーザーランク5到達', check: (r, s) => s.rank && s.rank.lv >= 5 },
  { id: 'rank20', m: 1, meta: true, name: 'グラス・ハート', t: 'ユーザーランク20到達', check: (r, s) => s.rank && s.rank.lv >= 20 },
  { id: 'rank50', m: 2, meta: true, name: 'クリスタル・ハート', t: 'ユーザーランク50到達', check: (r, s) => s.rank && s.rank.lv >= 50 },
  { id: 'runs100', m: 1, meta: true, name: 'ヘビー・プレイヤー', t: '100回プレイする', check: (r, s) => s.stats.runs >= 100 },
  { id: 'kills100k', m: 2, meta: true, name: '十万の骸', t: '累計で10万体撃破', check: (r, s) => s.stats.kills >= 1e5 },
];
// 実績の画面の見出し（[見出し, その見出しの最初の実績の id]）。ACHIEVEMENTS の並びで、次の見出しの手前までがその見出しの中
export const ACH_GROUPS = [['撃破数', 'kill1'], ['レベル', 'lv10'], ['生存時間', 'time3'], ['ステージクリア', 'clear'], ['ヒート・モード', 'heat1'], ['縛りクリア', 'solo'], ['ボス', 'boss1'], ['最終ボス連戦', 'finale1_3'], ['装備・進化', 'full'], ['フィーバー・コンボ', 'fever'], ['ダメージ', 'dmg1m'], ['戦い方', 'miracle'], ['コイン', 'coin500'], ['研磨工房', 'polish1'], ['採掘・伝説・スロット', 'gacha100'], ['百獣', 'beast1'], ['アクセサリー', 'gear1'], ['オークション', 'auction1'], ['工房', 'backroom'], ['経営', 'biz1'], ['やり込み', 'allchars']];

// ---------------------------------------------------------------------
//  ガチャ
// ---------------------------------------------------------------------
export const GACHA_COST = 300;
export const GACHA10_COST = 2700;
// まとめて掘る回数と値段。up・lv：要る上位工房の強化とレベル、ur：秘石（UR）の確定の数（残りの回はふつうに引く）。
// 値段は、まとめるほど無料になる分の割合が増える：10 連 10%・100 連 15% から、桁が 1 つ増えるごとに 5% ずつ（10B 連で 55%）
export const GACHA_BULK = [100, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10].map((n, i) => ({ n, cost: Math.round(GACHA_COST * n * (85 - 5 * i) / 100), up: i < 5 ? 'mine100' : 'mine10m', lv: i < 5 ? i + 1 : i - 4, ur: n / 20 }));
// ガチャの中身は原石。引くたびにジェムダストが貯まり、交換所で使える
const GACHA_TABLE = [
  { rank: 'UR', p: 0.03, tier: 'mystic', n: 1, dust: 10 },
  { rank: 'SSR', p: 0.10, tier: 'large', n: 1, dust: 5 },
  { rank: 'SR', p: 0.27, tier: 'rough', n: 1, dust: 2 },
  { rank: 'R', p: 0.60, tier: 'shard', n: 2, dust: 1 },
];
// 1 回・10 回を引く（GACHA_TABLE の行を返す）。10 連は、大原石（SSR）以上が 1 つも出ていなければ最後の 1 回で確定
export function gachaPull(n) {
  const at = (id) => GACHA_TABLE.findIndex((t) => t.rank === id);
  // GACHA_TABLE はレア度の高い順。from 行目までの中から引く
  const roll = (from = GACHA_TABLE.length - 1) => {
    const t = GACHA_TABLE.slice(0, from + 1);
    let r = Math.random() * t.reduce((a, x) => a + x.p, 0);
    for (const x of t) { r -= x.p; if (r <= 0) return x; }
    return t[t.length - 1];
  };
  const out = [];
  for (let i = 0; i < n; i++) out.push(roll(n === 10 && i === 9 && !out.some((x) => GACHA_TABLE.indexOf(x) <= at('SSR')) ? at('SSR') : undefined));
  return out;
}
// 100 連から：レア度ごとに、出た回数 count と、原石・ジェムダストの合計（n・dust）をまとめて返す（1 回ずつ並べると 100 万連で固まる）。
// 確定の秘石は別枠で先に渡す（ふつうに出た分も数に入れて足りない分だけ足すと、ほとんどの回が確定の数ちょうどになり、当たりが飲み込まれて見える）
export function gachaBulk(b) {
  const ks = drawCounts(b.n - b.ur, GACHA_TABLE.map((t) => t.p));
  return GACHA_TABLE.map((t, i) => {
    const count = ks[i] + (t.rank === 'UR' ? b.ur : 0);
    return { rank: t.rank, tier: t.tier, count, n: t.n * count, dust: t.dust * count };
  }).filter((g) => g.count);
}
export const EXCHANGE = {
  mystic: 40, // 秘石 1 個
  large: 15, // 大原石 1 個
  // 選べる原石（中身の宝石を選べる。狙った宝石が出るまで研磨し続けなくて済むための天井なので高め）
  pick: { shard: 200, rough: 300, large: 400, mystic: 500 },
};
