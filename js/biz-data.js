// =====================================================================
//  経営（宝石の会社）のデータ：宝石・地名・会社のランク・鉱山・工場・直営店・名石・名ルート・来客
//  計算は biz.js（数値は B2）、画面は biz-ui.js、大陸の形は biz-map.js
// =====================================================================

// 宝石：base 品質 A・1 ct の磨いた石の $/ct、y 原石 → 磨いた石の歩留まり、size 磨いた石 1 個の大きさの目安（ct）、
// treat 処理できる石（処理すると品質が上がりやすいが値が下がる。処理していなければ「非処理」で少し高い）
export const BIZ_GEMS = {
  diamond: { base: 4000, y: 0.42, size: 0.8 },
  ruby: { base: 3000, y: 0.3, size: 1, treat: 'heat' },
  sapphire: { base: 1500, y: 0.32, size: 1.2, treat: 'heat' },
  emerald: { base: 2500, y: 0.28, size: 1.2, treat: 'oil' },
  alexandrite: { base: 6000, y: 0.3, size: 0.6 },
  redberyl: { base: 8000, y: 0.25, size: 0.3 },
  tourmaline: { base: 400, y: 0.35, size: 2 },
  aquamarine: { base: 350, y: 0.4, size: 3, treat: 'heat' },
  topaz: { base: 120, y: 0.4, size: 4, treat: 'heat' },
  garnet: { base: 150, y: 0.38, size: 2 },
  peridot: { base: 120, y: 0.38, size: 2.5 },
  citrine: { base: 40, y: 0.45, size: 5, treat: 'heat' },
  iolite: { base: 60, y: 0.38, size: 2 },
  kyanite: { base: 80, y: 0.3, size: 2 },
  titanite: { base: 250, y: 0.3, size: 1.5 },
  opal: { base: 300, y: 0.45, size: 3 },
  moonstone: { base: 60, y: 0.5, size: 4 },
  labradorite: { base: 15, y: 0.55, size: 15 },
  turquoise: { base: 20, y: 0.55, size: 10, treat: 'oil' },
  amber: { base: 25, y: 0.6, size: 8, treat: 'heat' },
  rhodochrosite: { base: 120, y: 0.45, size: 5 },
  jasper: { base: 4, y: 0.6, size: 20 },
  coral: { base: 150, y: 0.55, size: 5 },
  nephrite: { base: 30, y: 0.6, size: 20 },
  prase: { base: 50, y: 0.55, size: 6 },
  angelite: { base: 4, y: 0.6, size: 20 },
  obsidian: { base: 3, y: 0.65, size: 20 },
  milkyquartz: { base: 2, y: 0.65, size: 20 },
};

// 会社のランク：総資産 need で上がる（下がらない）。k 配当の上限の係数、off 放置の上限（時間）、
// std そのランクの標準的な手取り（$/時。tools/test/biz-sim.js で測った値。配当と出資の換算に使う）
export const RANKS = [
  { name: '露店', need: 0, k: 0.3, off: 8, std: 5000 },
  { name: '宝石店', need: 50e3, k: 0.5, off: 10, std: 60e3 },
  { name: '宝石商', need: 500e3, k: 0.75, off: 12, std: 300e3 },
  { name: '卸問屋', need: 5e6, k: 1, off: 14, std: 1e6 },
  { name: '宝石商社', need: 50e6, k: 1.3, off: 16, std: 3e6 },
  { name: '国際商社', need: 1.2e9, k: 1.6, off: 20, std: 10e6 },
  { name: '宝石財閥', need: 24e9, k: 2, off: 24, std: 30e6 },
];

// 地名（経度・緯度）。1 つの地名に施設が複数あってよい
export const PLACES = {
  tokyo: { name: '東京', country: '日本', lon: 139.77, lat: 35.71 },
  ratnapura: { name: 'ラトナプラ', country: 'スリランカ', lon: 80.4, lat: 6.68 },
  minas: { name: 'ミナスジェライス', country: 'ブラジル', lon: -44, lat: -18.5 },
  odisha: { name: 'オディシャ', country: 'インド', lon: 84, lat: 20.3 },
  jalisco: { name: 'マグダレナ', country: 'メキシコ（ハリスコ）', lon: -103.98, lat: 20.91 },
  lima: { name: 'カサパルカ', country: 'ペルー（リマ県）', lon: -76.23, lat: -11.65 },
  ilakaka: { name: 'イラカカ', country: 'マダガスカル', lon: 45.2, lat: -22.65 },
  mogok: { name: 'モゴック', country: 'ミャンマー', lon: 96.51, lat: 22.92 },
  sancarlos: { name: 'サンカルロス', country: 'アメリカ（アリゾナ）', lon: -110.45, lat: 33.35 },
  gdansk: { name: 'グダニスク', country: 'ポーランド', lon: 18.65, lat: 54.35 },
  dominica: { name: 'サンティアゴ', country: 'ドミニカ共和国', lon: -70.7, lat: 19.45 },
  dease: { name: 'ダース湖', country: 'カナダ', lon: -130, lat: 58.4 },
  marlborough: { name: 'マールボロ', country: 'オーストラリア', lon: 149.9, lat: -22.8 },
  coober: { name: 'クーバーペディ', country: 'オーストラリア', lon: 134.75, lat: -29.01 },
  welo: { name: 'ウェロ', country: 'エチオピア', lon: 39.22, lat: 11.58 },
  nain: { name: 'ナイン', country: 'カナダ', lon: -61.7, lat: 56.5 },
  capillitas: { name: 'カピジタス', country: 'アルゼンチン', lon: -66.4, lat: -27.3 },
  tosa: { name: '土佐沖', country: '日本', lon: 133.5, lat: 32.6 },
  montepuez: { name: 'モンテプエス', country: 'モザンビーク', lon: 39, lat: -13.1 },
  muzo: { name: 'ムソー', country: 'コロンビア', lon: -74.11, lat: 5.53 },
  kafubu: { name: 'カフブ', country: 'ザンビア', lon: 28.14, lat: -13.09 },
  ylamaa: { name: 'イレマー', country: 'フィンランド', lon: 27.1, lat: 60.6 },
  lightning: { name: 'ライトニングリッジ', country: 'オーストラリア', lon: 147.98, lat: -29.43 },
  batalha: { name: 'サン・ジョゼ・ダ・バターリャ', country: 'ブラジル（パライバ）', lon: -36.82, lat: -7.07 },
  diavik: { name: 'ディアヴィク', country: 'カナダ', lon: -110.28, lat: 64.5 },
  jwaneng: { name: 'ジュワネング', country: 'ボツワナ', lon: 24.73, lat: -24.56 },
  wahwah: { name: 'ワーワー山地', country: 'アメリカ（ユタ）', lon: -113.4, lat: 38.5 },
  meetiyagoda: { name: 'ミーティヤゴダ', country: 'スリランカ', lon: 80.1, lat: 6.2 },
  marovato: { name: 'マロヴァト', country: 'マダガスカル', lon: 47.7, lat: -14.4 },
  nishapur: { name: 'ニーシャープール', country: 'イラン', lon: 58.33, lat: 36.47 },
  jaipur: { name: 'ジャイプル', country: 'インド', lon: 75.79, lat: 26.91 },
  kofu: { name: '甲府', country: '日本', lon: 138.57, lat: 35.66 },
  bangkok: { name: 'バンコク', country: 'タイ', lon: 100.52, lat: 13.75 },
  chanthaburi: { name: 'チャンタブリー', country: 'タイ', lon: 102.1, lat: 12.61 },
  surat: { name: 'スーラト', country: 'インド', lon: 72.83, lat: 21.17 },
  torre: { name: 'トッレ・デル・グレコ', country: 'イタリア', lon: 14.37, lat: 40.79 },
  idar: { name: 'イーダー・オーバーシュタイン', country: 'ドイツ', lon: 7.31, lat: 49.71 },
  antwerp: { name: 'アントワープ', country: 'ベルギー', lon: 4.4, lat: 51.22 },
  hongkong: { name: '香港', country: '中国', lon: 114.17, lat: 22.3 },
  dubai: { name: 'ドバイ', country: 'アラブ首長国連邦', lon: 55.27, lat: 25.2 },
  newyork: { name: 'ニューヨーク', country: 'アメリカ', lon: -73.98, lat: 40.76 },
  tucson: { name: 'ツーソン', country: 'アメリカ（アリゾナ）', lon: -110.97, lat: 32.22 },
  carlsbad: { name: 'カールスバッド', country: 'アメリカ', lon: -117.35, lat: 33.16 },
  lucerne: { name: 'ルツェルン', country: 'スイス', lon: 8.31, lat: 47.05 },
  paris: { name: 'パリ', country: 'フランス', lon: 2.33, lat: 48.87 },
  london: { name: 'ロンドン', country: 'イギリス', lon: -0.145, lat: 51.51 },
  shanghai: { name: '上海', country: '中国', lon: 121.47, lat: 31.23 },
  singapore: { name: 'シンガポール', country: 'シンガポール', lon: 103.85, lat: 1.29 },
  geneva: { name: 'ジュネーブ', country: 'スイス', lon: 6.14, lat: 46.2 },
  gaborone: { name: 'ハボローネ', country: 'ボツワナ', lon: 25.91, lat: -24.65 },
};

// 鉱山：r 開ける会社のランク、mix 出る宝石の割合（いちばん多い石がカードの宝石）。並びは biz.js の MINE_IDS（値段の順）とは別
export const MINES = {
  ratnapura: { r: 1, q: 0.1, mix: { sapphire: 60, garnet: 30, alexandrite: 7 }, bonus: { sapphire: 1.3 } },
  minas: { r: 1, q: 0.1, e: 0.95, mix: { aquamarine: 25, topaz: 20, tourmaline: 15, citrine: 12, milkyquartz: 10, alexandrite: 5, titanite: 5, kyanite: 3 }, bonus: { topaz: 2.5, alexandrite: 1.6 } },
  odisha: { r: 1, q: 0.05, e: 0.85, mix: { iolite: 60, garnet: 40 } },
  jalisco: { r: 1, q: 0, e: 0.7, mix: { obsidian: 70, opal: 30 } },
  lima: { r: 1, q: 0, e: 0.7, mix: { angelite: 100 } },
  ilakaka: { r: 2, q: 0.1, mix: { sapphire: 55, garnet: 20, tourmaline: 10, topaz: 7, ruby: 5, alexandrite: 3 } },
  meetiyagoda: { r: 2, q: 0.15, e: 0.85, mix: { moonstone: 100 } },
  marovato: { r: 2, q: 0.1, e: 0.8, mix: { jasper: 100 } },
  mogok: { r: 2, q: 0.3, e: 1.15, mix: { ruby: 45, sapphire: 25, peridot: 15, moonstone: 15 }, bonus: { ruby: 1.8 } },
  sancarlos: { r: 2, q: 0.1, e: 0.9, mix: { peridot: 100 } },
  gdansk: { r: 2, q: 0.1, e: 0.85, mix: { amber: 100 } },
  dominica: { r: 2, q: 0.15, e: 0.9, mix: { amber: 100 }, bonus: { amber: 1.5 } },
  dease: { r: 2, q: 0.1, e: 0.85, mix: { nephrite: 100 } },
  marlborough: { r: 2, q: 0.1, e: 0.85, mix: { prase: 100 } },
  coober: { r: 3, q: 0.15, mix: { opal: 100 } },
  welo: { r: 3, q: 0.1, e: 0.9, mix: { opal: 100 } },
  nain: { r: 3, q: 0.1, e: 0.85, mix: { labradorite: 100 } },
  capillitas: { r: 3, q: 0.2, e: 0.95, mix: { rhodochrosite: 100 }, bonus: { rhodochrosite: 1.2 } },
  nishapur: { r: 3, q: 0.2, e: 0.95, mix: { turquoise: 100 }, bonus: { turquoise: 2 } },
  tosa: { r: 3, q: 0.2, e: 1.05, mix: { coral: 100 }, bonus: { coral: 2 }, harvest: true },
  montepuez: { r: 4, q: 0.2, mix: { ruby: 85, sapphire: 15 } },
  muzo: { r: 4, q: 0.3, e: 1.15, mix: { emerald: 100 }, bonus: { emerald: 1.6 } },
  kafubu: { r: 4, q: 0.15, mix: { emerald: 100 } },
  ylamaa: { r: 4, q: 0.25, e: 0.85, mix: { labradorite: 100 }, bonus: { labradorite: 2.5 } },
  lightning: { r: 5, q: 0.25, mix: { opal: 100 }, bonus: { opal: 5 } },
  batalha: { r: 5, q: 0.2, e: 0.9, mix: { tourmaline: 100 }, bonus: { tourmaline: 10 } },
  diavik: { r: 5, q: 0.2, e: 1.1, mix: { diamond: 100 } },
  jwaneng: { r: 6, q: 0.3, e: 1.15, mix: { diamond: 100 } },
  wahwah: { r: 6, q: 0.2, e: 0.95, mix: { redberyl: 100 } },
};

// 工場：skill 腕前（0〜1）、fee 手間賃（研磨した石の値打ちに対する割合）、spec 得意な石、only その石しか磨けない、
// heat 加熱処理が得意、cap 処理量の補正
export const FACTORIES = {
  ratnapura: { r: 1, skill: 0.1, fee: 0.12, spec: ['sapphire', 'moonstone', 'garnet', 'alexandrite'] },
  jaipur: { r: 1, skill: 0.15, fee: 0.08, spec: ['emerald', 'garnet', 'iolite', 'moonstone', 'ruby', 'sapphire'] },
  kofu: { r: 2, skill: 0.35, fee: 0.14, spec: ['citrine', 'topaz', 'aquamarine', 'milkyquartz', 'tourmaline'] },
  chanthaburi: { r: 2, skill: 0.3, fee: 0.1, spec: ['ruby', 'sapphire'], heat: true },
  gdansk: { r: 2, skill: 0.3, fee: 0.1, spec: ['amber'] },
  torre: { r: 3, skill: 0.4, fee: 0.12, spec: ['coral'] },
  idar: { r: 4, skill: 0.7, fee: 0.2, spec: ['tourmaline', 'aquamarine', 'topaz', 'opal', 'rhodochrosite', 'labradorite', 'nephrite', 'prase', 'jasper'] },
  surat: { r: 4, skill: 0.3, fee: 0.07, spec: ['diamond'], only: ['diamond'], cap: 2 },
  antwerp: { r: 5, skill: 0.75, fee: 0.18, spec: ['diamond'], only: ['diamond'] },
};

// 直営店：mul 相場に対する売値、rate 1 時間に売れる数（Lv1）、likes 好まれる石、big 大きい石が好まれる、min 置く石の最低品質
export const SHOPS = {
  tokyo: { r: 2, name: '銀座', mul: 1.45, rate: 5, likes: ['sapphire', 'diamond', 'coral', 'moonstone'] },
  hongkong: { r: 3, mul: 1.5, rate: 7, likes: ['ruby', 'nephrite', 'coral', 'amber'] },
  singapore: { r: 3, mul: 1.45, rate: 6, likes: ['sapphire', 'ruby', 'emerald', 'opal'] },
  shanghai: { r: 4, mul: 1.5, rate: 8, likes: ['nephrite', 'ruby', 'diamond', 'amber'] },
  dubai: { r: 4, mul: 1.6, rate: 6, likes: ['emerald', 'ruby', 'diamond'], big: true },
  newyork: { r: 5, name: '5 番街', mul: 1.65, rate: 7, likes: ['diamond', 'sapphire', 'tourmaline'] },
  london: { r: 5, name: 'ボンド・ストリート', mul: 1.7, rate: 5, likes: ['sapphire', 'emerald', 'alexandrite'], min: 3 },
  paris: { r: 6, name: 'ヴァンドーム広場', mul: 1.8, rate: 5, likes: ['diamond', 'ruby', 'emerald', 'redberyl'], min: 3 },
};

// 名石：持っている鉱山ごとに 1 時間あたり rate の確率で見つかる（節目 1 つごとに biz.js の B2.findMs 増える。最初の 1 つは first 倍）。
// 大きさはその宝石の 1 個の目安 × size。同時に待てるのは max まで。宝物庫に飾ると 1 つにつき配当の上限 +vaultBonus（vaultCap 個まで）。
// オークションでは今の稼ぎの B2.findH[品質] 時間分 × sell の幅
export const FIND = { rate: 0.004, lvBoost: 0.25, first: 60, size: [2, 6], ss: 0.25, max: 5, vaultCap: 50, vaultBonus: 0.01, sell: [1.5, 2.5] };
export const FIND_WORDS = ['星', '雫', '炎', '月', '光', '心', '夜明け', '女王', '王冠', '瞳', '薔薇', '泉'];

// 名ルート：実際の宝石の流れに沿った「鉱区（mine）→ 工場（fac）」。初めてその道で原石が届くと見つかり、
// それからはその道で磨く石の歩留まりが ROUTE.yield 倍、品質が 1 段上がる見込みが ROUTE.up 増える。
// hint はまだ見つけていないときの手がかり、d は見つけたときの説明（どちらも実際の話）
export const ROUTE = { yield: 1.12, up: 0.1 };
export const ROUTES = [
  { id: 'ratna', mine: 'ratnapura', fac: 'ratnapura', name: '宝石の町', hint: 'スリランカ産サファイアは採掘地内の工房で研磨される', d: 'ラトナプラはシンハラ語で「宝石の町」。採掘から研磨まで同じ町で完結する。' },
  { id: 'burma', mine: 'mogok', fac: 'chanthaburi', name: '紅玉の道', hint: 'ミャンマー産ルビーの主要な加熱・取引拠点（タイ）', d: 'モゴック産ルビーの多くは隣国タイのチャンタブリーへ運ばれ、加熱処理と研磨を経て流通する。' },
  { id: 'moza', mine: 'montepuez', fac: 'chanthaburi', name: 'インド洋の紅', hint: 'モザンビーク産ルビーを買い付け加熱処理するアジアの集積地', d: 'モンテプエス産ルビーはタイのバイヤーが現地で買い付け、チャンタブリーで仕上げる流通網が定着している。' },
  { id: 'mada', mine: 'ilakaka', fac: 'chanthaburi', name: 'サファイア・ラッシュ', hint: 'マダガスカル鉱山へ買い付けが集まった東南アジアの集積地', d: '1990年代末のイラカカ鉱山発見時、チャンタブリーを中心としたタイの業者が大挙して買い付けに入った。' },
  { id: 'zambia', mine: 'kafubu', fac: 'jaipur', name: '翠の都', hint: 'ザンビア産エメラルド原石が運ばれるインドの色石研磨都市', d: 'カフブ鉱山で採れるエメラルド原石は、色石研磨の一大拠点ジャイプルで多くがカットされる。' },
  { id: 'welo', mine: 'welo', fac: 'jaipur', name: '高原の遊色', hint: 'エチオピア産オパールの主要研磨拠点（インド）', d: 'ウェロ産オパールは原石のままインドへ輸出され、ジャイプルの工房で仕上げられる。' },
  { id: 'surat', mine: 'jwaneng', fac: 'surat', name: 'ダイヤモンドの川', hint: '世界のダイヤ原石の大半を研磨するインドの都市', d: '世界のダイヤモンドの約 9 割はインド西部のスーラトで研磨され、ボツワナ産の原石も多くがここへ運ばれる。' },
  { id: 'sight', mine: 'gaborone', fac: 'surat', name: 'サイトホルダー', hint: 'ボツワナの原石販売会から原石が送られる研磨都市', d: 'ハボローネのサイトで原石を購入する認定業者の多くは、スーラトに大規模な研磨工場を構えている。' },
  { id: 'arctic', mine: 'diavik', fac: 'antwerp', name: '北極の光', hint: 'カナダ極北産ダイヤ原石が集まるベルギーの取引都市', d: '北極圏ディアヴィク鉱山の高品質原石は、ダイヤモンド取引の首都アントワープへ送られ世界へ流通する。' },
  { id: 'coral', mine: 'tosa', fac: 'torre', name: '血赤の海路', hint: '土佐産赤サンゴを彫刻する南イタリアの港町', d: '土佐沖の血赤サンゴは、ナポリ近郊トッレ・デル・グレコの珊瑚彫刻師に最高級素材として珍重されてきた。' },
  { id: 'amber', mine: 'gdansk', fac: 'gdansk', name: '琥珀の都', hint: 'バルト海産琥珀の採掘・加工が集中するポーランドの港町', d: 'バルト海に面したグダニスクは古くから「琥珀の都」と呼ばれ、加工工房と取引所が軒を連ねる。' },
  { id: 'idar', mine: 'minas', fac: 'idar', name: '海を渡った研磨師', hint: 'ブラジル産色石の伝統的な輸入・研磨都市（ドイツ）', d: 'ドイツのイーダー・オーバーシュタインは、ブラジル移民が送り続けた色石原石によって世界屈指の研磨都市へ発展した。' },
  { id: 'kofu', mine: 'minas', fac: 'kofu', name: '水晶の都', hint: 'ブラジル産原石の輸入で発展した日本の宝飾研磨地', d: '山梨県甲府市は地元産水晶の枯渇後、ブラジル産原石の輸入加工によって国内随一の宝石研磨産地を築いた。' },
];

// 来客（直営店の VIP）：every 次の来客までの時間（時間）の幅、keep 待ってくれる時間（時間）、
// want ほしい量（その店が 1 時間に売る量の何時間分か）。
// 客の種類：budget 相場に対する予算の幅（画面に出す。本当の予算はこの中のどこか）、g 求める品質の下限、gems 好きな石（なければ店の好みから）
export const VIP = { every: [3, 6], keep: 8, want: [3, 6], asks: [1.6, 2.2, 2.8, 3.6] };
export const VIP_KINDS = [
  { id: 'royal', name: '王室の使者', budget: [2.4, 3.8], g: 3 },
  { id: 'star', name: '映画スター', budget: [2, 3], g: 2 },
  { id: 'couple', name: 'ブライダル客', budget: [1.6, 2.3], g: 2, gems: ['diamond', 'ruby', 'sapphire', 'emerald'] },
  { id: 'collector', name: '収集家', budget: [2, 3.2], g: 3 },
  { id: 'tycoon', name: '大富豪', budget: [2.6, 4], g: 1 },
  { id: 'founder', name: '実業家', budget: [1.7, 2.5], g: 1 },
];
