// 遊び方とヘルプの本文・一覧・つながりの図（仕様を変えたらここも直す）
// 項目（topic）は見出しごとの小さな塊（part）でできていて、part には文・手順・一覧などを書く
// 画面の ? は openHelp(項目の id, part の id) で開く（ui.js）
import { MAX_WEAPONS, MAX_CHARMS, WEAPON_MAX, GACHA_COST, GACHA10_COST, GACHA_BULK, CHARM_LB_MAX, GEMS } from './data.js';
import { ARTIFACT_MAX, ARTIFACTS } from './artifacts.js';
import { ELEMENTS, GEM_ELEMENT } from './elements.js';
import { gemIcon, roughIcon, shopIcon, pickaxeIcon, gavelIcon, enemyIcon, artifactIcon, itemSprite, xpSprite, coinIcon } from './render.js';
import { hasRaw } from './gem-gl.js';
import { ROUGH } from './atelier.js';
import { beastIcon, BEAST_BULK, BEAST_COST, BEAST_STAGE } from './beasts.js';
import { BREAK_TIME, RUSH_GAP, THIEF_LIFE } from './game.js';
import { GATES, GATE_NAME, HEAT_MAX, HEAT_JUMP, RUSH_JUMP, hidden, gateOpen } from './stages.js';
import { save } from './save.js';
import { SLOT_RIG, jpOdds } from './slot-core.js';
import { GEAR_MAX, GEAR_GATE, WIN_GEAR, WISH, winGear } from './gear-core.js';
import { imgUrl, kmb } from './util.js';
import { CALLS, CALL_LV, canCall } from './call.js';
import { SLOT2 } from './whelp.js';
import { whelpPic } from './whelp-art.js';

// レア度・品質の色の並び（良い順）。遊び方とレベルアップ画面で使う
export const RARITY_ORDER = `<span class="rar-order"><b class="prism-text">虹</b> › <b style="color:#f0c252">金</b> › <b style="color:#c792ff">紫</b> › <b style="color:#7fd0ff">青</b> › <b style="color:#5be0a4">緑</b> › <b style="color:#e8e6f2">白</b></span>`;

// 解放の順（stages.js の GATES）：同じステージで開くものは 1 行にまとめる。ステージのクリアでないものは文にする
const gateRows = () => [...new Set(Object.values(GATES))].filter((g) => !g.t).map((no) => [null, `STAGE ${no}`, Object.keys(GATES).filter((id) => GATES[id] === no).map((id) => GATE_NAME[id]).join('・')]);
const gateOthers = () => Object.keys(GATES).filter((id) => GATES[id].t && !hidden(save, id)).map((id) => `${GATE_NAME[id]}は、${GATES[id].t}と開きます。`).join('');

// 属性ごとの効果と、その属性の宝石
function elementList() {
  return `<div class="howto-elems">${Object.entries(ELEMENTS).map(([k, E]) => {
    const gems = Object.keys(GEM_ELEMENT).filter((g) => GEM_ELEMENT[g] === k).map((g) => GEMS[g].jp).join('・');
    return `<div class="he" style="--ec:${E.color}"><div class="he-h"><b>${E.jp}</b>${E.st}</div><p>${E.d}</p>${E.vs ? `<p class="he-vs">${E.vs}</p>` : ''}<p class="he-g">${gems}</p></div>`;
  }).join('')}</div>`;
}

// ゲーム中の絵（キャンバス）を画像の URL にする（一度だけ）
const urlCache = new Map();
function canvasUrl(key, make) {
  let u = urlCache.get(key);
  if (!u) { u = make().toDataURL(); urlCache.set(key, u); }
  return u;
}
const item = (k) => canvasUrl('item:' + k, () => itemSprite(k));
const xp = (v) => canvasUrl('xp:' + v, () => xpSprite(v));
const rough = (t) => roughIcon(t, ROUGH[t].color, 48);
// 経営：地球と航路（下のメニューのアイコンと同じ形）
const GLOBE = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#4ade9a" stroke-width="1.4" stroke-linecap="round"><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c3 2.6 3 14.4 0 17M12 3.5c-3 2.6-3 14.4 0 17"/><path d="M4 6.5C9 3 17 5 21 10" stroke="#ffd24a"/></svg>')}`;

// 遊び方の最初に出す、ひとまわりの流れ
export const HOWTO_LOOP = [
  { t: '生き残る', b: 'ドラッグで移動し敵を回避。攻撃は自動。' },
  { t: '強くなる', b: '経験値でレベルアップし、装備を取得・強化。' },
  { t: 'ボスを倒す', b: '終盤に出現する最終ボスを撃破してクリア。' },
  { t: '持ち帰る', b: 'コインと原石で工房強化・宝石研磨を進める。' },
];

// 項目の並び（遊び方の一覧の見出しごと）
export const HELP_GROUPS = [
  { id: 'run', en: 'RUN', jp: 'ラン', ids: ['basics', 'levelup', 'gear', 'elements', 'items', 'flow', 'fever', 'artifacts'] },
  { id: 'stage', en: 'STAGE', jp: 'ステージ', ids: ['jewels', 'stages', 'bossrush', 'training'] },
  { id: 'power', en: 'POWER', jp: '強化', ids: ['workshop', 'accessory', 'whelp'] },
  { id: 'jewel', en: 'JEWEL', jp: '宝石', ids: ['polish', 'mining', 'collection', 'beasts', 'auction', 'legends', 'slot'] },
  { id: 'biz', en: 'BUSINESS', jp: '経営', ids: ['biz'] },
  { id: 'more', en: 'ARCHIVE', jp: '記録・その他', ids: ['records', 'save', 'rebirth'] },
];

// 初めて手に入れるまで、存在を見せない項目
const gotGear = () => !!save.gear && save.gear.n > 0;
const SHY = { accessory: gotGear, whelp: () => !!(save.whelp && save.whelp.lv) };
export const helpIds = (g) => g.ids.filter((id) => !SHY[id] || SHY[id]());

// つながりの図（HOW TO PLAY の「くわしく」の先頭）：ランで得たものが、どこで何に変わり、どう強くなるか
export function flowMapHTML() {
  const n = (src, t, cls = '') => `<span class="fm-n ${cls}">${src ? `<img src="${src}" alt="">` : ''}${t}</span>`;
  const a = '<i class="fm-a">→</i>';
  const coin = coinIcon(40), rough = roughIcon('rough', ROUGH.rough.color, 40), strong = n('', '強くなる', 'up');
  const rows = [
    [n(gemIcon('ruby'), 'ラン'), a, n(coin, 'コイン'), n(rough, '原石')],
    [n(coin, 'コイン'), a, n(shopIcon('might', 40), '工房・上位工房'), a, strong],
    [n(rough, '原石'), a, n(roughIcon('mystic', ROUGH.mystic.color, 40), '研磨'), a, n(gemIcon('sapphire'), '宝石'), a, n('', '練度・百獣'), a, strong],
    [n(coin, 'コイン'), a, n(pickaxeIcon(40), '採掘'), a, n(rough, '原石'), n('', 'ジェムダスト')],
    [n('', 'ジェムダスト'), a, n('', '交換所'), a, n(rough, '原石')],
    [n(coin, 'コイン'), a, n(gavelIcon(40), 'オークション'), a, n(gemIcon('emerald'), '宝石・原石')],
    [n(coin, 'コイン'), a, n(gemIcon('emerald'), '伝説の宝石'), a, strong],
    ...(gotGear() ? [[n('', '金の宝箱'), a, n(imgUrl('img/gear/ring_diamond_gold.webp'), 'アクセサリー'), a, strong]] : []),
    [n(coin, 'コイン'), '<i class="fm-a">⇄</i>', n('', '経営（会社資金）')],
  ];
  return `<div class="panel fm-map"><div class="fm-h">強化の流れ</div>${rows.map((r) => `<div class="fm-row">${r.join('')}</div>`).join('')}</div>`;
}

// 項目の中身。part は { id, h, p（文）, steps（手順）, rows（[絵, 名前, 説明]）, list（短い箇条）, html } を上から順に出す
// 絵や数値を使うので、初めて開いたときに作る。開くまで見せないもの（祈願・★6・竜の呼び出し）の様子が変わったら作り直す
let topics = null, made = '';
export function helpTopics() {
  // twice：赤い竜を倒したか（偽の撃破の分ももらえることは、倒すまで書かない）
  const wish = gateOpen(save, 'wish'), six = !!(save.gear || {}).six, twice = !!(save.stages.patmos || {}).cleared, call = Object.keys(CALLS).some((id) => canCall(save, id)), key = `${wish}${six}${twice}${call}`;
  if (topics && made === key) return topics;
  made = key;
  topics = {
    basics: {
      en: 'BASICS', jp: '基本', icon: () => gemIcon('ruby'),
      lead: 'ジュエルを操作して敵の群れを生き延びます。攻撃は自動です。',
      parts: [
        { h: '操作', p: '画面のどこでもドラッグした方向へ移動（PC は WASD ／ 矢印キー）。' },
        { h: 'クリアと復活', p: '7 分（STAGE 5 は 8 分）に出現する最終ボス撃破でクリア。HP 0 でもリバイブ（工房・秘宝・マラカイト）の回数ぶん復活できます。マラカイトは優先消費され、砕けると枠が空きます（再出現なし）。' },
      ],
    },
    levelup: {
      en: 'LEVEL UP', jp: 'レベルアップ', icon: () => xp(100),
      lead: '強化カードを 1 枚選択します（「HP 25% 回復」は常時選択可）。',
      parts: [
        { h: '操作ボタン', rows: [
          [null, 'REROLL', '選択肢を再抽選。'],
          [null, 'SKIP', '何も取らずに閉じる。'],
          [null, 'BANISH', '指定した装備をそのランから除外（宝箱でも出現しない）。'],
          [null, 'AUTO', 'オートコレクトを ON にして自動選択（上位工房で解放）。'],
        ], note: '使用回数は工房で増加。' },
        { h: 'オートコレクト', p: 'ON の間、レベルアップ・宝箱・進化・BOSS TREASURE を画面を開かず即座に自動取得します（希少度優先・回復は選択しない）。ポーズ画面からいつでも ON／OFF 可能（開始時は OFF）。' },
        { h: 'カードの印', rows: [
          [null, 'N〜UR', `強化の希少度：${RARITY_ORDER}。`],
          [null, 'LUCKY ×2', '一度に +2 レベル上昇。'],
          [null, '進化素材', '所持ウェポンの進化に必要なチャーム。'],
          [null, '図鑑未登録', '初取得の装備。'],
        ] },
      ],
    },
    gear: {
      en: 'WEAPONS & CHARMS', jp: 'ウェポンとチャーム', icon: () => gemIcon('alexandrite'),
      lead: `ウェポン ${MAX_WEAPONS} 枠（攻撃）・チャーム ${MAX_CHARMS} 枠（能力強化）。`,
      parts: [
        { h: '進化', steps: [`ウェポンを Lv${WEAPON_MAX} にする`, '対応チャームを所持する（組み合わせは図鑑で確認）', 'レベルアップか宝箱で「進化」を取得'],
          note: '進化条件を満たせるウェポンは左上枠が金色になり、進化後は ★ が付きます。' },
        { h: 'リミットブレイク', p: `進化済みまたは進化先のない Lv${WEAPON_MAX} ウェポンに、ダメージ・クールダウン・範囲などの小強化を重ねられます。` },
        { h: 'チャーム・リミットブレイク', p: `上位工房で解放。最大レベルのチャームに、1 レベル分の半分の効果を ${CHARM_LB_MAX} 回まで重ねられます（ネフライトは弾数 +1 を 3 回まで。マラカイト除外）。` },
        { h: '宝箱', p: 'エリート（金色に光り、頭の上に HP が出る強敵）やボスがドロップし、所持装備をまとめて強化します。演出中のタップで結果へスキップ可能。' },
        { h: 'ノックバック', p: '敵を押し返す効果は、大型の敵ほど軽減されます。' },
      ],
    },
    elements: {
      en: 'ELEMENTS', jp: '属性', icon: () => gemIcon('opal'),
      lead: '各宝石は属性を持ち、命中時に一定確率で状態異常を与えます。',
      parts: [
        { h: '属性セット', p: '同属性の装備数に応じて効果倍率が上昇：2 つ ×1.15 ／ 3 つ ×1.3 ／ 4 つ以上 ×1.5（一時停止画面で確認）。' },
        { h: '土属性', p: 'チャーム専用。所持中は一定時間ごとに自身へ加護を付与。' },
        { h: '属性一覧', html: elementList() },
      ],
    },
    items: {
      en: 'ITEMS', jp: 'アイテム', icon: () => item('magnet'),
      lead: '敵撃破やフィールドの結晶破壊でドロップ。触れると回収します。',
      parts: [
        { h: 'ドロップ一覧', rows: [
          [xp(0), '経験値', '青 → 緑 → 赤 → 虹の順に増加。'],
          [item('coin'), 'コイン', '終了後に持ち帰り。'],
          [item('heart'), 'ハート', 'HP を回復。'],
          [item('magnet'), 'マグネット', '画面内の経験値とコインを一括回収。'],
          [item('bomb'), 'ボム', '画面内の敵を一掃し敵弾を消去（ボスには最大 HP の 5% ダメージ）。'],
          [item('clock'), '時計', '6 秒間、ボス以外の敵を停止（接触ダメージ無効）。'],
          [item('chest'), '宝箱', '所持装備をまとめて強化。'],
          [rough('rough'), '原石', '持ち帰って研磨すると宝石に変化。'],
        ] },
      ],
    },
    flow: {
      en: 'BOSS', jp: 'ランの流れとボス', icon: () => enemyIcon('boss2', 24),
      lead: '時間経過で敵が強化されます。ボスは出現 8 秒前に予告されます。',
      parts: [
        { h: 'タイムライン', rows: [
          [null, '0:00〜', '経験値を集めて初期装備を強化。'],
          [null, '1:00〜', '大群が押し寄せ、包囲されることも。'],
          [null, '2:00・4:00', '中ボス出現（STAGE 5 は 6:00 にも）。'],
          [null, '5:00〜', 'ジュエルシーフ（原石・コイン・宝箱ドロップ）と敵の壁が出現。'],
          [null, '7:00', '最終ボス出現（STAGE 5 は 8:00）。撃破でクリア。'],
        ] },
        { h: 'ブレイク', p: `ボスへ攻撃を当てて HP 下のゲージを満タンにすると ${BREAK_TIME} 秒間ダウンし、行動停止＋被ダメージ ×2。近距離ほど蓄積が速くなります。` },
        { h: 'ジュエルシーフ', p: `頭の上の白い線が逃げるまでの残り時間（${THIEF_LIFE} 秒）。なくなる前に倒すと、原石・コイン・宝箱を落とします。画面の外にいるときは矢印が出ます。` },
        { h: '敵の壁', p: '画面の端から端まで並んだ硬い敵が迫ってきます。1 か所に攻撃を集めて穴を開け、通り抜けてください。' },
        { h: '動的補正', p: '雑魚とボスの HP は、その時刻のふつうの育ち方より弱いと下がり、強いと少しだけ上がります（BOSS モードを除く）。' },
        { h: '撃破・クリア報酬', p: 'ボス撃破で敵弾消去＋宝箱ドロップ（2 体目以降の中ボスは秘宝もドロップ）。最終ボスを倒すと、宝箱は出ずに残りの敵もすべて消え、盤面のコイン・原石・経験値を自動回収してクリアです（ENDLESS は続行）。' },
      ],
    },
    fever: {
      en: 'FEVER', jp: 'フィーバーとコンボ', icon: () => item('bomb'),
      lead: '連続撃破でゲージを溜めて発動します。',
      parts: [
        { h: 'フィーバー', p: '満タンで 10 秒間、与ダメージ ×1.5・経験値 ×2。回収範囲が広がり、終了時に盤面の経験値を全回収します。', note: '発動ごとに次回必要量が増加。' },
        { h: 'コンボ', p: '途切れず撃破を続けるとコンボが伸びます。最大コンボはリザルトに残ります。' },
        { h: '撃破数のボーナス', p: '撃破数が 100・250・500・1000 体…と節目に届くごとに、ボーナスコインを獲得。' },
      ],
    },
    artifacts: {
      en: 'ARTIFACTS', jp: '秘宝', icon: () => artifactIcon(ARTIFACTS[0].id, 72),
      lead: 'ラン中ずっと効く特殊遺物。実績達成で解放されます。',
      parts: [
        { h: '持ち込み', p: 'ステージ選択の ARTIFACT で 1 つ装備（上位工房で 2 枠に拡張）。' },
        { h: 'ラン中入手', p: `2 体目以降の中ボス撃破で秘宝の宝箱がドロップ（3 択）。1 ラン最大 ${ARTIFACT_MAX} つ所持。` },
      ],
    },
    jewels: {
      en: 'JEWELS', jp: 'ジュエル', icon: () => gemIcon('sapphire'),
      lead: '操作ジュエルごとに初期ウェポンと固有特性が異なります。',
      parts: [
        { h: '解放', p: '初期はルビー・サファイア・ガーネットの 3 種。残りは実績・ステージ初クリアのほか、その宝石を研磨で入手しても解放（未解放ジュエルをタップで条件確認）。' },
      ],
    },
    stages: {
      en: 'STAGES', jp: 'ステージとモード', icon: () => enemyIcon('prism', 24),
      lead: 'クリアごとに次のステージが解放されます。',
      parts: [
        { h: '章構成', p: '第1章（1〜5）・第2章（6〜11）・第3章（12〜15）・第4章（16〜22）・第5章（23〜）。STAGE 2〜6 の初クリアで新規ジュエルを解放。' },
        { h: '画面とモードの解放', p: `下のステージをクリアすると開きます。${gateOthers()}`, rows: gateRows() },
        { h: 'ギミック', p: '常設地形と予告付きの大型イベントで構成されます。危険ギミックは円・線で予告され、敵味方双方に影響します。' },
        { id: 'count', h: '第5章：カウントダウン', p: '時計が残り時間になります。瓦礫の上に約 2 秒とどまると金の宝箱が出現。開けると強化・進化などをランダムで獲得し、代わりに残り時間が減ります（開けるたびに増加）。箱が 3 つ並んで出るステージでは、開けた数だけスロットがまわります。3 つの枠のうち 2 つそろうともう 1 回、3 つそろうと JACKPOT。枠の右の数字は、残りの回数です。中身の見えた箱が 2 つ出るステージでは、開けられるのは片方だけです。呪いの宝箱が出るステージでは、中身が 2 倍になる代わりに、開けるたびにボスが強くなります。黄金の林檎が出るステージでは、取ると番人が噛みついてきます。避けると、同じ木にもっと良い実がなります。酒樽が出るステージでは、こぼれた酒に雑魚が集まって酔いつぶれ、剣でまとめて斬られます。リスが箱をくわえて逃げるステージでは、追いかけて触れると箱が開き、捕まえた数だけボス戦で大鷲が加勢します。箱を開けると星が 7 つ落ちてくるステージでは、消える前に拾った数だけ強化され、7 つ全部拾うと JACKPOT。0 になると残った宝箱は消えて、ボスとの一対一（雑魚なし・画面内の囲いの中）。ボスを倒すとアクセサリーを追加で獲得（HEAT が高いほど多い）。倒せずに終わると（リタイアも含む）、そのランで手に入れたアクセサリーの半分をランダムに失います。ENDLESS は選べません。' },
        { h: 'モード', rows: [
          [null, 'HEAT', `難易度 0〜${HEAT_MAX}（ステージ別保存）。上げるほど敵強化＋コイン増加。クリアすると次の HEAT を選べます。`],
          [null, 'ENDLESS', 'クリア済みステージで選択可。最終ボス撃破後も継続（撃破時点でクリア記録）。'],
          [null, 'HYPER', 'クリア済みステージで選択可。全体高速化＋コイン増加。'],
          [null, 'HURRY', 'クリア済みステージで選択可。経過時間 2 倍速の短時間モード。'],
          [null, 'CHAOS', '第4章のクリアで永続解放。全装備 Lv1 開始・レベルアップ 5 連選択・宝箱 5 倍・敵 HP/攻撃 5 倍、ボスの HP は 10 倍（別枠記録）。'],
          [null, 'INTENDED', 'クリア済みステージで選択可。強さがステージごとに決まり、工房・百獣・アクセサリーなどの強化は使われません（オートコレクトと宝箱の自動回収は使えます）。復活は 1 回、秘宝は中ボスが落とす 1 つだけ。ボスはブレイクせず、早く削るほど HP が減りにくくなります。1 回の被弾で減るのは、最大 HP の 30% まで。報酬は通常どおり（別枠記録）。'],
          [null, 'ボスから開始', 'INTENDED を ON にすると選択可。最終ボスが出るところから始まり、雑魚は出ません（ボスが呼ぶ仲間とギミックは出ます）。装備は毎回ランダムで、レベルは上がりません。実績は対象外。'],
          [null, 'STG風モード', '第5章の最後のステージで、ボスから開始を ON にすると選択可。ウェポンとチャームの代わりに、正面への針と、ボスへ飛んでいく四角い弾を撃ち続けます。針はボスの真下で当たり、四角い弾はどこにいても当たります。'],
        ] },
        { id: 'jump', h: 'HEAT の飛び級', p: '最終ボスを早く倒すほど、選べる HEAT が先まで開きます（攻撃が通らない間は数えません）。下の数は最低でも開く分で、余裕があるほどさらに先まで開きます。HEAT 100 より上では、数字がそのままクリアした HEAT の % になります（HEAT 300 を 5 秒以内なら ＋150 以上）。', rows: HEAT_JUMP.map(([t, h]) => [null, `${t} 秒以内`, `クリアした HEAT ＋${h} 以上`]) },
      ],
    },
    bossrush: {
      en: 'BOSS', jp: 'BOSS モード', icon: () => enemyIcon('emperor', 24),
      lead: 'クリア済みステージのボス（中ボス・最終ボス）との連戦モード。',
      parts: [
        { h: '編成', p: `ウェポン ${MAX_WEAPONS}・チャーム ${MAX_CHARMS} を自由に組んで Lv1 から開始（雑魚・経験値・フィーバーなし）。`,
          note: '進化相方のチャームは枠色がウェポン色になり、右上に印が付きます。' },
        { h: '強化', p: '開始時と撃破ごとに BOSS TREASURE を獲得。撃破数に応じて宝箱枠が増加し、オートコレクト ON ならその場で開封されます。' },
        { h: '周回と最終ボス連戦', p: `撃破 ${RUSH_GAP} 秒後に次ボス出現。装備が育つまでの数体は HP が控えめ。1 周ごとに HP ×2・攻撃力 ×1.2（章クリア解放の最終ボス連戦は HP ×3・攻撃力 ×1.3、後のボスほど HP が多い）。` },
        { id: 'skip', h: '飛び級', p: 'ボスを楽に倒すと、周の途中でも先の周へ飛び、続きのボスから戦います。早く倒すほど遠くへ飛び、一撃で倒せるときは、余ったダメージの分だけさらに先へ飛びます。飛ばしたボスの BOSS TREASURE はまとめて開きます（コインと原石はなし）。最終ボス連戦は飛ぶ周が少なめです。', rows: RUSH_JUMP.map(([t, l]) => [null, `${t} 秒以内`, `${l} 周ほど`]) },
        { h: '報酬・CHECKPOINT', p: 'リザルトで原石を一括獲得。CHECKPOINT ON で最高記録の次ボスから開始（そこまでの宝箱は一括適用、飛ばした分の報酬なし）。' },
      ],
    },
    training: {
      en: 'TRAINING', jp: 'トレーニング', icon: () => enemyIcon('dummy', 24),
      lead: '任意の装備・強化状態で DPS と挙動を計測できる練習場です。',
      parts: [
        { h: '編成と CHAOS', p: '装備・LV・EVO・LB を自由に設定（「まとめて」で一括変更）。CHAOS 解放後は全装備＋敵 HP 5 倍でも検証可能。' },
        { h: '標的', rows: [
          [null, '木人', '選択ステージの最終ボスと同 HP。「HP 無限」「ブレイクなし」切替可。'],
          [null, '群れ', '雑魚 40 体（単体 HP 設定可・「HP 無限」切替可）。撃破で再湧き。'],
        ], note: '標的は非攻撃・自機は無敵（HP 25% 固定も可）。報酬・記録は反映されません。' },
        { h: '計測と操作', p: '左パネルに直近 10 秒/平均 DPS・会心率・撃破/ブレイク秒数・回復量・コイン（獲得量の倍率込み）・アイテムを表示。表の上のボタンで ×2／×4 早送り、下のボタンで全ウェポンの表のコピーと一時停止（動きと数字を止める）。リセット・編成変更は右上のポーズから。' },
      ],
    },
    workshop: {
      en: 'WORKSHOP', jp: '工房', icon: () => shopIcon('might', 72),
      lead: 'コインで全ランに適用される永続強化を購入します。',
      parts: [
        { h: '強化と返金', p: '攻撃力・HP・クールダウン・リロール・リバイブなどを強化。「全額返金」で消費コインを全回収できます（工房と上位工房は別管理）。上位工房は最大強化後に ON／OFF 切替可。' },
        { id: 'upper', h: '上位工房（MASTERWORKS）', p: `STAGE ${GATES.masterworks} をクリアすると解放。開始時レベルアップ・選択肢 +1・秘宝枠 +1・チャーム LB・オートコレクト・宝箱自動回収・採掘 100 連〜10B 連（STAGE ${GATES.mine100}）・裏オークション（STAGE ${GATES.blackAuction}）などを解放します。` },
        { h: 'ダメージと上限超過', p: 'ラン外強化（キャラ・工房・コレクション・百獣）とラン内強化（チャーム・秘宝）は乗算。クールダウン（下限 0.35 倍）・範囲（上限 2 倍、実効 8 割）・軽減（60%）・会心率（100%）の超過分は攻撃力へ変換（範囲は超過分の 1/5）。画面外の敵へのダメージは半減。' },
      ],
    },
    mining: {
      en: 'MINING', jp: '採掘と交換所', icon: () => pickaxeIcon(72),
      lead: 'コインで原石を採掘し、たまったジェムダストは交換所で原石と交換します。',
      parts: [
        { h: '採掘', rows: [
          [null, '1 回', `${GACHA_COST} コイン。`],
          [null, '10 回', `${kmb(GACHA10_COST)} コイン。大原石以上 1 点確定。`],
          ...GACHA_BULK.map((b) => [null, `${kmb(b.n)} 回`, `${kmb(b.cost)} コイン。秘石 ${kmb(b.ur)} 点確定、残りの回は通常の確率（上位工房で解放）。`]),
        ] },
        { h: '表示する回数', p: '「編集」で選んだ 3 つまでを、いつも表示します。選ばなかった回数は「ほかの回数」を押すと開きます。' },
        { id: 'exchange', h: '交換所', p: 'ジェムダストを秘石・大原石・指定原石へ、個数を選んでまとめて交換できます。指定原石は宝石を指定して交換でき、研磨画面の「指定原石」から手動研磨します。' },
      ],
    },
    polish: {
      en: 'POLISH', jp: '研磨', icon: () => roughIcon('mystic', ROUGH.mystic.color, 72),
      lead: '原石をコインで研磨して宝石にし、コレクションへ登録します。',
      parts: [
        { h: '原石の等級', rows: ['shard', 'rough', 'large', 'mystic'].map((t, i) => [rough(t), ROUGH[t].name, ['最小サイズ。', '標準サイズ。', '大型・希少石が出やすい。', '最大・希少石が高確率。'][i]]) },
        { h: '手動研磨', steps: ['回転する針が光る面に重なる瞬間にタップ', '全面を磨くと完成', '精度に応じて品質（C〜SS）が決定'],
          note: '最上部の TUTORIAL で原石消費なしの練習が可能。開始前の「やめる」は消費なし。' },
        { h: '自動研磨と入手先', p: '自動研磨は一括処理（品質 C〜B、指定原石は対象外）。原石はエリート・ボス・シーフ・採掘・ログイン・オークション・BOSS モードで入手。' },
      ],
    },
    collection: {
      en: 'COLLECTION', jp: 'コレクション', icon: () => gemIcon('emerald'),
      lead: `研磨した全 ${Object.keys(GEMS).length} 種の宝石を記録します。`,
      parts: [
        { h: '練度と鉱物データ', p: '最高品質と研磨数で練度が上がり、宝石ごとの永続ボーナスが増加（最大カラットでも強化）。宝石をタップするとモース硬度・産地・由来を確認できます。' },
        { id: 'view', h: '鑑賞モード', p: '所持宝石や伝説の宝石の詳細で虫眼鏡をタップすると 3D 鑑賞を開きます。',
          rows: [
            [null, 'ドラッグ', '回転（弾くと慣性回転）'],
            [null, '2 本指', '拡大・縮小'],
            [null, '明るさ ／ ファイア ／ きらめき', '照明・虹色分散・光条の調整'],
            [null, 'ゆらす ／ リセット', '自動揺動の切替・初期位置へ復帰'],
          ],
          note: 'スライダー調整は閉じるとリセットされます。' },
        { h: 'カットと原石', p: `${Object.keys(GEMS).filter(hasRaw).map((id) => GEMS[id].jp).join('・')}は、宝石の詳細か鑑賞モードの「見た目」で、カットした姿と原石の姿を切り替えられます。選んだ姿は、ほかの画面のアイコンにも使われます。` },
      ],
    },
    beasts: {
      en: 'BEASTS', jp: '百獣', icon: () => beastIcon('sapphire'),
      lead: '同じ宝石を使って、対応する宝石彫刻を召喚・強化します。',
      parts: [
        { h: '召喚・強化とボーナス', p: `召喚と強化で固有の永続ボーナスが上がります（上限なし）。必要な宝石は ${BEAST_COST} 個からで、${BEAST_STAGE} レベルごとに 2 倍になります。Lv ${BEAST_BULK} を超えると、持っている宝石の分をまとめて強化します。さらに召喚済み 1 種につき与ダメージ +5%。使用してもコレクション練度は下がりません。` },
        { h: '移動速度の調節', p: 'パピヨンは、詳細のつまみで使う値を下げられます。' },
      ],
    },
    auction: {
      en: 'AUCTION', jp: 'オークション', icon: () => gavelIcon(72),
      lead: 'ラン完了ごとに開催が更新され、3 品が順に競りにかけられます。',
      parts: [
        { h: '出品と競り', steps: ['品質 S 以上・7 ct 以上の宝石 2 点と原石詰め合わせ 1 点が出品', '+5%・+10%・+25% で入札（入札ごとにハンマー時間リセット）', '最高額を維持して落札'],
          note: '落札品はコレクションまたは原石所持数へ直接加算されます。' },
        { h: 'ライバル', p: '3 人がそれぞれ開催ごとの予算を持ち、落札するたびに減ります。関心度（本命・狙い・様子見）も表示。先の品で予算を使わせるとあとの品が安くなり、大きく競り上げると予算の近いライバルが降りることがあります。' },
        { h: '裏オークション', p: '上位工房の「裏オークション」で解放。品質 S 以上・10 ct 以上（SS 高確率）と秘石中心の詰め合わせが出品され、予想価格は通常の 2.5 倍です。' },
      ],
    },
    biz: {
      en: 'BUSINESS', jp: '経営', icon: () => GLOBE,
      lead: '鉱山と直営店で会社資金（$）を稼ぎ、配当でコインに換えます。アプリを閉じている間も進行。',
      parts: [
        { id: 'mine', h: '鉱山', p: '順に開鉱し、Lv 10・25・50・100… の節目ごとに稼ぎが 2〜4 倍になります。',
          rows: [
            [null, '×1 ／ NEXT ／ MAX', '買い方の切替。NEXT は次の節目まで一括強化。'],
            [null, 'TOP', '最も稼いでいる鉱山。右の % は全体比。'],
          ] },
        { id: 'factory', h: '提携工場と名ルート', p: '開鉱時に研磨工場を選択（企業ランク上昇で解放）。得意分野なら稼ぎ ×1.5、実在流通に沿った名ルート一致で ×3。変更手数料は稼ぎ 15 分ぶん。未発見ルートの手がかりは「市場・航路」に表示。' },
        { id: 'shop', h: '直営店・地図', p: '直営店は 1 店ごとに全体稼ぎ 1.5〜1.8 倍（乗算）。地図タップで現稼ぎの一部を獲得でき、左上の印から発掘名石（◆）や来客（♛）を開けます。' },
        { id: 'ipo', h: '再上場と ★', p: '「上場」タブから再上場すると今回稼ぎに応じて ★ を獲得（★ 1 つにつき全体の稼ぎ +5%、過去最高超過分のみ）。鉱山と直営店は初期化され、★ に応じて初期資金が増加。',
          rows: [
            [null, '★1', '鉱山の自動強化。'],
            [null, '★10', '直営店の自動出店。'],
            [null, '★30', '新鉱山の自動開鉱（前回工場を継承）。'],
            [null, '★80', '放置上限 +4 時間。'],
          ], note: '各自動化は ON ／ OFF 切替可。' },
        { id: 'boost', h: 'ランブースト', p: 'ランを 1 回完了するたびに 10 分間、会社の稼ぎ ×2（閉じていても有効）。' },
        { id: 'vip', h: '来客', p: '直営店に来店した客へ提示倍率を選び、倍率 × 稼ぎ 15 分ぶんで商談します。',
          rows: [
            [null, '予算以内', '提示額で即決成約。'],
            [null, '少し超過', '予算額の逆提示に対し売却か辞退を選択。'],
            [null, '大幅超過', '商談不成立。'],
          ], note: '保留してもペナルティなし。' },
        { id: 'finds', h: '名石と宝物庫', p: '発掘した名石を研磨し、「財務・名石」の宝物庫へ収蔵すると 1 点につき配当上限 +1%（最大 50 点）、オークション出品で即座に資金化できます。' },
        { id: 'hq', h: '配当・増資・企業ランク', p: `「財務・名石」で資金をコインに配当（1 日上限は企業ランクと平均ランコインで決定）または増資。累計稼ぎで企業ランクが上がると鉱山・工場・直営店と放置上限が拡大。STAGE ${GATES.legends} のクリア後は会社資金を伝説の宝石にも充当可（日上限なし）。` },
        { id: 'alert', h: '赤い印', p: '下のメニュー「経営」に赤い印が付く条件：', rows: [
          [null, '配当', '受取可能な配当あり（「財務・名石」）。'],
          [null, '名石・来客', '未対応の名石か、まだ開いていない来客あり（地図左上で脈打つ印）。'],
          [null, '再上場', 'まとまった ★ を獲得可能（「上場」）。'],
        ] },
      ],
    },
    records: {
      en: 'ARCHIVE', jp: '記録', icon: () => enemyIcon('slime', 13),
      lead: '図鑑・実績・ユーザーランク・ジュークボックスを閲覧できます。',
      parts: [
        { id: 'library', h: '図鑑', p: 'ウェポン・チャーム・敵・秘宝・ステージを収録。取得済み装備をタップするとレベル別数値・挙動・進化先・LB 候補の詳細を開きます（強化前の素数値）。敵は「新グラ／旧グラ」で絵を切り替えられます。' },
        { id: 'ach', h: '実績', p: '達成するとメダルがもらえ、一部はジュエルや秘宝も解放。メダルは ブロンズ・カッパー・シルバー・ゴールド の 4 段階で、ゴールドはコインももらえます。メダル絞込・状態絞込・並び替えに対応。' },
        { id: 'rank', h: 'ユーザーランク', p: 'ラン結果（生存・撃破・クリア・ヒート）で経験値を獲得。1 ランクにつき獲得コイン +0.5%。ランク 20・50 で画面の見た目が変わります。各章の最後の STAGE で最終ボスを倒すと「戦利品」が 1 つ手に入り、ランクの画面に並びます。タップするとくわしく見られます。' },
        { id: 'login', h: 'ログインボーナス', p: '1 日 1 回原石を獲得。累計日数で 7 日周期（連続不要・7 日目は秘石）。' },
        { id: 'jukebox', h: 'ジュークボックス', p: '解放済みステージ曲・遭遇済みボス曲を再生。「新曲／旧曲」切替や FEVER テンポ再生に対応。' },
      ],
    },
    save: {
      en: 'SAVE', jp: 'セーブとバックアップ', icon: () => shopIcon('revive', 72),
      lead: '進行データは自動保存されます。',
      parts: [
        { h: '中断と再開', p: 'ラン途中で終了した場合、次回起動時に「再開」（装備・時間・ボス維持）か「精算」（報酬受取）を選択できます。' },
        { id: 'backup', h: 'バックアップ', p: 'アプリ削除でデータも消去されます。「その他」の BACKUP からファイルを書き出して保管できます。' },
        { id: 'log', h: '動作の記録', p: '異常終了・自動復旧・画質の自動低下のログを記録します。不具合報告時は「その他」の LOG からコピーできます。' },
        { id: 'tips', h: 'チュートリアル', p: '新しい要素や画面には、初回だけチュートリアルが表示されます。設定の「再表示を有効化」を押すと、もう一度表示されるようになります。' },
        { id: 'clear', h: '視認性アップモード', p: '設定でオンにすると、自分の攻撃が半透明になり、敵と敵の弾が見やすくなります（ラン中でも切り替えられます）。' },
        { id: 'lite', h: '軽量化', p: '設定から描画負荷を切り替えられます（ラン中変更は次回ランから反映）。', rows: [
          [null, '低負荷', '解像度・演出を軽減（約 30fps）、メニュー宝石を静止画化、ぼかし無効。'],
          [null, '超低負荷', 'さらにパーティクル・稲妻を大幅削減、ダメージ数字と揺れを無効化。'],
        ] },
      ],
    },
    legends: {
      en: 'LEGENDS', jp: '伝説の宝石', icon: () => gemIcon('emerald'),
      lead: `実在の名石を史実の工程どおりに再現します（1 コイン = 1 ドル換算）。STAGE ${GATES.legends} のクリアで解放。`,
      parts: [
        { h: '工程の進行', steps: ['名石を選択', '「コイン」または「会社資金」で工程を進行', '最終工程完了で完成（1 点につき与ダメージ +5%）'],
          note: '記録のない工程は推定額。1M コイン以上は誤操作防止のため 2 回タップ。' },
        { h: '会社資金の充当', p: '経営解放後は会社資金を配当と同レートで充当可能（1 日上限なし・運転資金は自動保持）。' },
        { h: '加工ミニゲーム', p: '「磨く」「割る」「彫る」は精度 60% 以上で成功。失敗時は再支払いが必要（開始前の離脱は返金）。' },
      ],
    },
    accessory: {
      en: 'ACCESSORY', jp: 'アクセサリー', icon: () => imgUrl('img/gear/ring_diamond_gold.webp'),
      lead: '金の宝箱から手に入る指輪・首飾り・耳飾りを、1 つずつ着けて強くなります。',
      parts: [
        { h: '手に入れ方', p: `第5章の金の宝箱を開けるたびに 1 個手に入ります。竜を倒すと、HEAT に応じて ${WIN_GEAR}〜${winGear(HEAT_MAX)} 個追加（HEAT の桁が 1 つ増えるごとに 1 個多い）。${twice ? 'STAGE 30 では、これを 2 回分もらえます。' : ''}追加の分は、宝箱より良いものが出やすくなっています。倒せずに終わると（リタイアも含む）、そのランで手に入れた分の半分をランダムに失います。` },
        { h: '効果', p: '同じ効果は 3 つの分を足して、ステータスに掛けます。使っているジュエルと同じ宝石なら、効果が少し増えます。金と銀は見た目だけの違いです。' },
        { h: 'レア度', p: `★が多いほど効果の数と値が大きくなります。HEAT が高いほど良いものが出やすくなります。出るレア度は HEAT で決まり、${GEAR_GATE.map(([h, r]) => `HEAT ${h}${h ? ' から' : ' '}は★${r}`).join('、')} までです。幸運のステータスと泉の恵みでも、良いものが出やすくなります。` },
        ...(wish ? [{ h: '祈願', p: `コインを泉に投げて、★${WISH.low} 以上のアクセサリーを手に入れます。まとめると安くなり、${WISH.pulls.filter((b) => b.sure && b.sure <= (six ? 6 : 5)).map((b) => `${kmb(b.n)} 回なら★${b.sure}${six && b.sure < 6 ? ' 以上' : ''}が ${b.k || 1} 個`).join('、')}確定します。出やすさは HEAT や幸運では変わらず、泉の恵みが多いほど、良いものが出やすくなります。` }] : []),
        { h: 'マイセット', p: '着けている 3 つを、名前を付けて保存できます。一覧からセットを選ぶと、まとめて着替えます。' },
        { h: 'おまかせ編成', p: 'マイセットの画面から開きます。手持ちのアクセサリーから、攻撃・生存・コイン・幸運のそれぞれに向いた 3 つを組み、押すと着替えます。選んでいるジュエル・秘宝・ステージ・HEAT に合わせて組みます。' },
        { h: '泉', p: `要らないアクセサリーを投げると、良いものが少しずつ出やすくなります。レア度の高いものほど効きます。着けているもの・鍵をかけたもの・マイセットに入っているものは投げられません。${GEAR_MAX} 個を超えた分は、レア度の低いものから泉に落ちます。` },
      ],
    },
    whelp: {
      en: 'WHELP', jp: '子竜', icon: () => whelpPic(0, 'ruby', 1, 200).toDataURL(),
      lead: '★6 のアクセサリーを食べさせて育てる仲間です。ホームの宝石の横にいて、押すと画面が開きます。',
      parts: [
        { h: '食べさせる', p: '食べさせた数だけ Lv が上がり、火力と、弾を食べる速さが伸びます。', steps: ['「食べさせる」を押すと、取っておくほうがよいものを残して、ほかが選ばれています', '何位まで残すかを選びます。順位は、攻撃・生存・コイン・幸運と、その両立で付きます', '1 つずつ変えるときは、押すと入れ替わります。横になぞると、まとめて選べます'],
          note: '鍵をかけたものは必ず残り、着けているものとマイセットに入っているものは出てきません。直前に食べさせた 1 回分は、次に食べさせるか戦いに出るまで取り消せます。' },
        { h: '戦い', p: '自機のそばを飛んで弾を吐き、自機に向かってくる敵の弾を食べます。与えるダメージは、自機の火力に合わせて上がります。INTENDED・トレーニング・チュートリアルには付いてきません。' },
        { h: '技', p: `吐く弾の形を、画面の「技」で選びます。Lv ${SLOT2} からは 2 つ付けられます。${call ? '技は、呼び出した竜を倒すと増えます。' : ''}` },
        ...(call ? [{ h: '竜の呼び出し', steps: [`第5章のステージを HEAT ${HEAT_MAX} でクリアすると、ステージ選択にその竜の「竜を呼び出す」が出ます`, `道中はなく、LV ${CALL_LV} から竜と戦います。ステージより強い姿です`, '勝つと、次の強さが開きます'],
          note: '報酬は、その強さに初めて勝ったときだけです。強さ 1 は子竜の技、強さ 2 からは「極上」のアクセサリー（効果の値が必ず最大）です。コインや経験値は手に入りません。' }] : []),
      ],
    },
    slot: {
      en: 'JEWEL SLOT', jp: 'ジュエル・スロット', icon: () => gemIcon('diamond'),
      lead: `コインを賭けてコイン・ジェムダスト・秘石を狙うスロット。STAGE ${GATES.slot} のクリアで解放。`,
      parts: [
        { h: '基本ルール', steps: ['賭け金（10K・100K・1M）を選択', 'SPIN（1 回）または 10 回で回転', '横 3・斜め 2 ラインに 3 つ揃いで配当'],
          note: '10 回連続時は終了後に総収支と獲得アイテムをまとめて表示します。' },
        { h: 'フィーバーと JP', rows: [
          [null, 'FEVER', '★ が盤面に 3 つで無料 8 回転・配当 ×2（中断時は残り回数を保持）。'],
          [null, 'JACKPOT', 'JP が 1 列揃いで積立払出＋秘石（最高額賭けで全額）。'],
          [null, '不正モード', `料金を払うと、JP が出るまで JP の確率が 1/${jpOdds(SLOT_RIG.w)} に上がります。料金は JP の払い戻しの ${SLOT_RIG.fee} 倍です。期間中は賭け金を変えられません。`],
        ], note: 'JP 積立は転生後も引き継がれます。FEVER 残回数は初期化され、前世と統合すると戻ります。' },
      ],
    },
    rebirth: {
      en: 'REBIRTH', jp: '転生', icon: () => gemIcon('opal'),
      lead: '現在のデータを「前世」に退避し、初期状態から再開できます。前世とはいつでも統合可能です。',
      parts: [
        { h: '転生の実行', steps: ['「その他」から REBIRTH を開く', '「転生する」を 2 回タップ', 'コイン・工房・ステージ・宝石などを初期化して開始'],
          note: '画面とモードの解放も最初から（経営だけは開いたまま）。経営・ログイン・設定・スロットの JP 積立は維持。経営の配当枠には前世のラン実績も含まれます。' },
        { h: '前世との統合', p: '現在の周回を終了し、前世データへ合算します。',
          rows: [
            [null, '合算', 'コイン・原石・ダスト・宝石所持/研磨数・撃破数・プレイ回数・ランク経験値'],
            [null, '返還して合算', '工房/上位工房の消費コイン・百獣消費宝石'],
            [null, '最高値採用', 'ステージクリア/最長・HEAT・BOSS モード・CHAOS・各種最高記録'],
            [null, '解放維持', 'ジュエル・実績・図鑑・ジュークボックス・画面とモード・CHAOS'],
          ] },
        { h: '再転生とバックアップ', p: '転生中に「統合して再転生」を選ぶと、現周回を前世へ合算してから再び初期状態で開始します。バックアップには前世データも含まれます。' },
      ],
    },
  };
  return topics;
}

// ---------------------------------------------------------------- 描く
const iconHTML = (t, cls = 'hp-ic') => `<img class="${cls}" src="${t.icon()}" alt="">`;

function partHTML(pt) {
  let h = `<section class="hp-part" ${pt.id ? `data-part="${pt.id}"` : ''}><h3>${pt.h}</h3>`;
  if (pt.p) h += `<p>${pt.p}</p>`;
  if (pt.steps) h += `<ol class="hp-steps">${pt.steps.map((s) => `<li>${s}</li>`).join('')}</ol>`;
  if (pt.rows) h += `<div class="hp-rows">${pt.rows.map(([src, k, v]) => `<div class="hp-row ${src ? 'has-ic' : ''}">${src ? `<img src="${src}" alt="">` : ''}<b>${k}</b><span>${v}</span></div>`).join('')}</div>`;
  if (pt.list) h += `<ul class="hp-list">${pt.list.map((s) => `<li>${s}</li>`).join('')}</ul>`;
  if (pt.html) h += pt.html;
  if (pt.note) h += `<p class="hp-note">${pt.note}</p>`;
  return h + '</section>';
}

// 1 つの項目の中身（見出し・ひとこと・各 part）
export function helpTopicHTML(id) {
  const t = helpTopics()[id];
  return `<div class="hp-topic">
    <div class="hp-head">${iconHTML(t)}<div><b>${t.jp}</b><small>${t.en}</small></div></div>
    <p class="hp-lead">${t.lead}</p>
    ${t.parts.map(partHTML).join('')}
  </div>`;
}

// 項目のカードを見出しごとに並べる。groups を省くと全部
export function helpIndexHTML(groups = HELP_GROUPS) {
  const T = helpTopics();
  return groups.map((g) => `<div class="hp-group"><div class="hp-gh"><span>${g.en}</span>${g.jp}</div>
    <div class="hp-tiles">${helpIds(g).map((id) => `<button class="hp-tile" data-topic="${id}">${iconHTML(T[id], 'hp-tic')}<span>${T[id].jp.replace(/[との]/g, '$&<wbr>')}</span></button>`).join('')}</div></div>`).join('');
}
