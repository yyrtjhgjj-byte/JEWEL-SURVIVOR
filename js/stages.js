// ステージ：定義・出現表・敵の強さ（RUN）・ヒート・飛び級・解放の条件（GATES）・最終ボス連戦
// waves: [開始秒, 出現する敵, 同時出現上限, 1秒あたりの出現数]
import { canBeast, BEASTS, BEAST_IDS } from './beasts.js';
import { fiveDone, GEAR_GATE } from './gear-core.js';

// 最終ボスを倒してからリザルトが出るまでの秒数 ◆。赤い竜の偽の撃破（draco-feint.js）も、これに合わせてだます
export const CLEAR_WAIT = 5;

// ステージ1（従来）の出現表
const WAVES_WASTES = [
  [0, ['slime'], 26, 2.6],
  [30, ['slime', 'bat'], 36, 3.4],
  [60, ['slime', 'bat', 'slime'], 46, 4.2],
  [90, ['slime', 'bat', 'ghost'], 56, 4.8],
  [120, ['bat', 'ghost', 'slime', 'slime'], 66, 5.4],
  [150, ['ghost', 'slime', 'bat'], 76, 6],
  [180, ['slime', 'bat'], 50, 3.5],
  [210, ['ghost', 'bat', 'slime'], 90, 6.5],
  [240, ['toge', 'ghost', 'bat', 'ghost'], 100, 7],
  [300, ['toge', 'ghost', 'bat', 'slime'], 115, 8],
  [360, ['bat', 'ghost'], 70, 4],
  [390, ['golem', 'toge', 'bat', 'ghost', 'ghost'], 130, 9],
  [450, ['golem', 'ghost', 'toge', 'bat'], 145, 10],
  [510, ['knight', 'golem', 'toge', 'ghost', 'bat'], 165, 11],
  [570, ['knight', 'golem', 'ghost', 'toge', 'bat'], 180, 12],
  [600, ['bat', 'ghost'], 90, 5],
];

// 共通の時間割。数字は pools の添字、'b' はボス戦中の軽い出現
const TEMPLATE = [
  [0, 0, 35, 3], [30, 0, 50, 4], [60, 1, 65, 5], [90, 1, 80, 5.5], [120, 1, 95, 6.5], [150, 2, 110, 7],
  [180, 'b', 70, 4], [210, 2, 130, 8], [240, 2, 145, 8.5], [300, 3, 170, 10], [360, 'b', 100, 5],
  [390, 3, 190, 11], [450, 3, 210, 12], [510, 4, 240, 14], [570, 4, 260, 15], [600, 'b', 130, 6],
];
function makeWaves(pools, extra = []) {
  return [...TEMPLATE, ...extra].map(([t, k, max, rate]) => [t, k === 'b' ? pools.b : pools[k], max, rate]);
}

function makeEvents(o) {
  const ev = [
    { t: 40, type: 'elite', enemy: o.e[0] },
    { t: 75, type: 'swarm', enemy: o.sw, n: 24 },
    { t: 100, type: 'elite', enemy: o.e[1] },
    { t: 140, type: 'ring', enemy: o.r[0], n: 36 },
    { t: 172, type: 'warning' },
    { t: 180, type: 'boss', enemy: o.b[0], mul: (o.bm || [])[0] },
    { t: 230, type: 'swarm', enemy: o.sw, n: 40 },
    { t: 260, type: 'elite', enemy: o.e[2] },
    { t: 290, type: 'ring', enemy: o.r[1], n: 44 },
    { t: 320, type: 'elite', enemy: o.e[3] },
    { t: 352, type: 'warning' },
    { t: 360, type: 'boss', enemy: o.b[1], mul: (o.bm || [])[1] },
    { t: 420, type: 'swarm', enemy: o.sw, n: 60 },
    { t: 440, type: 'elite', enemy: o.e[4] },
    { t: 480, type: 'ring', enemy: o.r[2], n: 50 },
    { t: 500, type: 'elite', enemy: o.e[3] },
    { t: 540, type: 'swarm', enemy: o.sw, n: 70 },
    { t: 560, type: 'elite', enemy: o.e[4] },
    { t: 575, type: 'ring', enemy: o.r[1], n: 60 },
  ];
  // 7:00 以降：ジュエルシーフと敵の壁で、最終ボスまでの間にやることを作る。壁は、そのステージの体の大きい硬い敵で作る
  const wall = { type: 'wall', enemy: o.e[3] };
  ev.push(
    { t: 432, type: 'thief' }, { t: 462, ...wall }, { t: 492, type: 'thief' }, { t: 582, type: 'thief' },
  );
  if (o.b.length === 3) {
    ev.push({ t: 520, ...wall }, { t: 592, type: 'warning' }, { t: 600, type: 'boss', enemy: o.b[2] });
  } else {
    // 12分ステージ：9:00 に中ボス、12:00 に最終ボス
    ev.push(
      { t: 532, type: 'warning' }, { t: 540, type: 'boss', enemy: o.b[2] },
      { t: 605, type: 'thief' }, { t: 635, ...wall }, { t: 665, type: 'thief' },
      { t: 620, type: 'elite', enemy: o.e[4] }, { t: 650, type: 'ring', enemy: o.r[2], n: 70 },
      { t: 680, type: 'swarm', enemy: o.sw, n: 90 }, { t: 700, type: 'elite', enemy: o.e[4] },
      { t: 712, type: 'warning' }, { t: 720, type: 'boss', enemy: o.b[3] },
    );
    // 9:00 のボス戦用に 540 秒前後の出現を差し替え
  }
  return ev.sort((a, b) => a.t - b.t);
}

export const STAGES = [
  {
    id: 'wastes', no: 1, chapter: 1, name: '黒曜の荒野', en: 'OBSIDIAN WASTES', time: 600,
    desc: '',
    hazard: null, hazardText: 'ギミックなし',
    hp: 1.0, dmg: 1.0, reward: 1000, bgm: 'stage',
    pal: { bg: '#100c1c', grid: '160,140,255', mark: '200,180,255', dust: '210,200,255', glow: 'rgba(110,60,200,0.28)', accent: '#b45cff' },
    tint: null,
    waves: WAVES_WASTES,
    events: makeEvents({ e: ['slime', 'ghost', 'toge', 'golem', 'knight'], sw: 'bat', r: ['slime', 'ghost', 'toge'], b: ['boss1', 'boss2', 'boss3'] }),
    finalBoss: 'boss3',
  },
  {
    id: 'cavern', no: 2, chapter: 1, name: '水晶洞窟', en: 'CRYSTAL CAVERN', time: 600,
    desc: '巨大な水晶柱が乱立する地下洞窟。柱は通り抜けられない。狙撃してくる敵に注意。',
    hazard: 'pillars', hazardText: '水晶柱（通行不可）',
    hp: 1.0, dmg: 1.1, reward: 1500, bgm: 'cavern', unlockChar: 'tourmaline',
    pal: { bg: '#0a1622', grid: '90,200,255', mark: '140,230,255', dust: '180,240,255', glow: 'rgba(40,140,220,0.26)', accent: '#3fc8ff' },
    tint: '#3a8fb8',
    waves: makeWaves({
      0: ['slime', 'bat', 'spitter'], 1: ['bat', 'spitter', 'splitter', 'ghost'], 2: ['splitter', 'spitter', 'toge', 'ghost'],
      3: ['golem', 'splitter', 'spitter', 'toge'], 4: ['knight', 'golem', 'splitter', 'spitter', 'toge'], b: ['bat', 'spitter'],
    }),
    events: makeEvents({ e: ['spitter', 'splitter', 'toge', 'golem', 'knight'], sw: 'bat', r: ['splitter', 'spitter', 'toge'], b: ['boss1_cavern', 'boss2_cavern', 'prism'] }),
    finalBoss: 'prism',
  },
  {
    id: 'magma', no: 3, chapter: 1, name: '灼熱鉱脈', en: 'MAGMA VEIN', time: 600,
    desc: '溶岩が噴き出す鉱脈の底。溶岩だまりは踏むとダメージ、足元が光ったら噴火の合図。',
    hazard: 'lava', hazardText: '溶岩だまり・噴火',
    hp: 1.2, dmg: 1.2, reward: 2000, bgm: 'magma', unlockChar: 'alexandrite',
    pal: { bg: '#1c0c08', grid: '255,120,60', mark: '255,160,90', dust: '255,190,140', glow: 'rgba(220,70,20,0.26)', accent: '#ff6a3d' },
    tint: '#b8502a',
    waves: makeWaves({
      0: ['slime', 'bomber'], 1: ['bomber', 'bat', 'charger'], 2: ['charger', 'bomber', 'toge', 'ghost'],
      3: ['golem', 'charger', 'bomber', 'toge'], 4: ['knight', 'golem', 'charger', 'bomber'], b: ['bat', 'bomber'],
    }),
    events: makeEvents({ e: ['bomber', 'charger', 'toge', 'golem', 'knight'], sw: 'bomber', r: ['charger', 'bomber', 'golem'], b: ['boss1_magma', 'boss2_magma', 'worm'] }),
    finalBoss: 'worm',
  },
  {
    id: 'tundra', no: 4, chapter: 1, name: '凍晶氷原', en: 'FROST EXPANSE', time: 600,
    desc: '凍てついた白銀の平原。定期的に吹雪が吹き荒れ、視界と足が奪われる。',
    hazard: 'blizzard', hazardText: '吹雪（減速・視界不良）',
    hp: 1.0, dmg: 1.3, reward: 2500, bgm: 'tundra', unlockChar: 'moonstone',
    pal: { bg: '#101824', grid: '200,230,255', mark: '220,240,255', dust: '235,245,255', glow: 'rgba(150,200,255,0.22)', accent: '#bfe6ff' },
    tint: '#6f8fb8',
    waves: makeWaves({
      0: ['slime', 'wisp'], 1: ['wisp', 'bat', 'splitter'], 2: ['wisp', 'charger', 'splitter', 'ghost'],
      3: ['golem', 'wisp', 'charger', 'spitter'], 4: ['knight', 'golem', 'wisp', 'charger', 'splitter'], b: ['wisp', 'bat'],
    }),
    events: makeEvents({ e: ['wisp', 'charger', 'splitter', 'golem', 'knight'], sw: 'wisp', r: ['wisp', 'splitter', 'charger'], b: ['boss1_tundra', 'boss3_tundra', 'lich'] }),
    finalBoss: 'lich',
  },
  {
    id: 'void', no: 5, chapter: 1, name: '虚空聖堂', en: 'VOID SANCTUM', time: 720,
    desc: '光は届かず、見えるのは自分の周囲だけ。歴代の強敵が待ち受ける。',
    hazard: 'darkness', hazardText: '暗闇（視界縮小）・虚空の裂け目',
    hp: 1.0, dmg: 1.35, reward: 5000, bgm: 'void', unlockChar: 'obsidian',
    pal: { bg: '#040308', grid: '200,90,255', mark: '230,140,255', dust: '220,170,255', glow: 'rgba(150,40,220,0.3)', accent: '#e05cff' },
    tint: '#4a2a6a',
    waves: makeWaves({
      0: ['slime', 'phantom', 'bat'], 1: ['phantom', 'spitter', 'bomber', 'ghost'], 2: ['phantom', 'splitter', 'charger', 'wisp'],
      3: ['golem', 'phantom', 'charger', 'spitter', 'bomber'], 4: ['knight', 'golem', 'phantom', 'splitter', 'charger', 'spitter'], b: ['phantom', 'bat'],
    }, [[630, 4, 270, 16], [690, 4, 280, 17], [720, 'b', 140, 6]]),
    events: makeEvents({ e: ['phantom', 'charger', 'splitter', 'golem', 'knight'], sw: 'phantom', r: ['phantom', 'spitter', 'bomber'], b: ['boss1_void', 'boss2', 'boss3_void', 'emperor'], bm: [1, 0.59] }), // bm：ボスの HP の倍率（ほかのステージと共通のボス用）
    finalBoss: 'emperor',
  },
  // ---------------------------------------------------------------- 第2章
  {
    id: 'deep', no: 6, chapter: 2, name: 'ドキドキ！？深海探索ツアー！', en: 'HEART-POUNDING!? DEEP SEA TOUR!', time: 600,
    desc: '光の届かない海の底。ときどき大渦が巻き起こり、何もかもが中心へ引き込まれる。',
    hazard: 'bubbles', hazardText: '大渦・泡の噴出口（入ると加速）',
    hp: 1.4, dmg: 1.45, reward: 6000, bgm: 'deep', bossBgm: 'boss2', finalBgm: 'final2', unlockChar: 'pectolite',
    pal: { bg: '#02060c', grid: '60,140,220', mark: '90,190,255', dust: '160,220,255', glow: 'rgba(20,90,180,0.28)', accent: '#3fa8ff' },
    tint: null,
    waves: makeWaves({
      0: ['jelly', 'eel'], 1: ['jelly', 'eel', 'angler'], 2: ['angler', 'squid', 'crab', 'jelly'],
      3: ['crab', 'squid', 'angler', 'eel'], 4: ['deepone', 'crab', 'squid', 'angler', 'eel'], b: ['eel', 'jelly'],
    }),
    events: makeEvents({ e: ['angler', 'squid', 'crab', 'crab', 'deepone'], sw: 'eel', r: ['jelly', 'angler', 'crab'], b: ['boss1_deep', 'boss2_deep', 'dagon'] }),
    finalBoss: 'dagon',
  },
  {
    id: 'rlyeh', no: 7, chapter: 2, name: 'ワクワク！？ルルイエ探検ツアー！', en: "SO EXCITING!? R'LYEH EXPEDITION TOUR!", time: 600,
    desc: '海から浮かび上がった、角度の狂った石の都。石柱が突き上がり、歪んだ門が別の場所へつなぐ。',
    hazard: 'portals', hazardText: '突き上がる石柱・歪んだ門',
    hp: 1.6, dmg: 1.55, reward: 7000, bgm: 'rlyeh', bossBgm: 'boss2', finalBgm: 'final2',
    pal: { bg: '#08140f', grid: '80,220,150', mark: '120,255,180', dust: '160,255,200', glow: 'rgba(30,160,90,0.26)', accent: '#3fe08a' },
    tint: '#3a8a6a',
    waves: makeWaves({
      0: ['spawn', 'byakhee'], 1: ['spawn', 'byakhee', 'eyes'], 2: ['eyes', 'thorn', 'mindeye', 'byakhee'],
      3: ['crawler', 'thorn', 'mindeye', 'eyes'], 4: ['cultist', 'crawler', 'starspawn', 'thorn', 'byakhee'], b: ['byakhee', 'spawn'],
    }),
    events: makeEvents({ e: ['eyes', 'mindeye', 'thorn', 'crawler', 'starspawn'], sw: 'byakhee', r: ['spawn', 'eyes', 'thorn'], b: ['boss1_rlyeh', 'boss2_rlyeh', 'cthulhu'] }),
    finalBoss: 'cthulhu',
  },
  {
    id: 'lake', no: 8, chapter: 2, name: 'ハリ湖のほとりでお茶しましょ？', en: 'SHALL WE HAVE TEA BY LAKE HALI?', time: 600,
    desc: '霧の立ちこめる湖畔でお茶会を。湖からはグラーキの棘が突き出す。',
    hazard: 'teatime', hazardText: 'グラーキの棘・お茶会の席（座ると回復）',
    hp: 1.8, dmg: 1.65, reward: 8000, bgm: 'lake', bossBgm: 'boss2', finalBgm: 'final2',
    pal: { bg: '#0e1219', grid: '170,190,230', mark: '200,215,255', dust: '220,225,255', glow: 'rgba(120,140,200,0.22)', accent: '#a9b8ff' },
    tint: '#6a7aa8',
    waves: makeWaves({
      0: ['spawn', 'byakhee'], 1: ['spawn', 'eyes', 'teapot'], 2: ['eyes', 'thorn', 'teapot', 'byakhee'],
      3: ['crawler', 'servant', 'thorn', 'teapot'], 4: ['cultist', 'servant', 'crawler', 'thorn', 'byakhee'], b: ['byakhee', 'spawn'],
    }),
    events: makeEvents({ e: ['eyes', 'teapot', 'servant', 'crawler', 'cultist'], sw: 'byakhee', r: ['spawn', 'eyes', 'servant'], b: ['boss1_lake', 'boss2_lake', 'glaaki'] }),
    finalBoss: 'glaaki',
  },
  {
    id: 'carcosa', no: 9, chapter: 2, name: 'ぶらりカルコサ巡りの旅', en: 'NEXT STOP, CARCOSA', time: 600,
    desc: '双子の太陽が沈む黄昏の都。夜は暗く黒い星が降るが、経験値は 2 倍。',
    hazard: 'blackstars', hazardText: '昼と夜（夜は経験値 ×2）・黄の印',
    hp: 2.0, dmg: 1.75, reward: 9000, bgm: 'carcosa', bossBgm: 'boss2', finalBgm: 'final2',
    pal: { bg: '#16120a', grid: '230,200,110', mark: '255,220,130', dust: '255,230,170', glow: 'rgba(200,160,40,0.22)', accent: '#ffd24a' },
    tint: '#a08a3a',
    waves: makeWaves({
      0: ['spawn', 'byakhee'], 1: ['spawn', 'byakhee', 'yellowsign'], 2: ['eyes', 'thorn', 'yellowsign', 'masked'],
      3: ['crawler', 'masked', 'thorn', 'yellowsign'], 4: ['cultist', 'crawler', 'masked', 'thorn', 'byakhee'], b: ['byakhee', 'spawn'],
    }),
    events: makeEvents({ e: ['eyes', 'yellowsign', 'masked', 'crawler', 'cultist'], sw: 'byakhee', r: ['spawn', 'eyes', 'masked'], b: ['boss1_carcosa', 'boss2_carcosa', 'kingyellow'] }),
    finalBoss: 'kingyellow',
  },
  {
    id: 'space', no: 10, chapter: 2, name: '2026年宇宙の旅', en: '2026: A SPACE ODYSSEY', time: 600,
    desc: '黒い石板が待つ宇宙の果て。隕石雨が降り、モノリスに触れると強くなる。',
    hazard: 'meteor', hazardText: '隕石雨・モノリス・流れ星',
    hp: 2.2, dmg: 1.85, reward: 10000, bgm: 'space', bossBgm: 'boss2', finalBgm: 'final2',
    pal: { bg: '#05050c', grid: '150,170,255', mark: '190,205,255', dust: '230,235,255', glow: 'rgba(100,110,220,0.22)', accent: '#8fa8ff' },
    tint: '#7a9ab8',
    waves: makeWaves({
      0: ['spawn', 'byakhee'], 1: ['spawn', 'byakhee', 'hal'], 2: ['eyes', 'thorn', 'hal', 'migo'],
      3: ['crawler', 'migo', 'thorn', 'hal'], 4: ['cultist', 'crawler', 'migo', 'hal', 'byakhee'], b: ['byakhee', 'spawn'],
    }),
    events: makeEvents({ e: ['eyes', 'hal', 'migo', 'crawler', 'cultist'], sw: 'byakhee', r: ['spawn', 'eyes', 'migo'], b: ['boss1_space', 'boss2_space', 'monolith'] }),
    finalBoss: 'monolith',
  },
  {
    id: 'azathoth', no: 11, chapter: 2, name: '宇宙の中心で惰眠を貪るけもの', en: 'THE BEAST THAT SLUMBERED AT THE HEART OF THE UNIVERSE', time: 600,
    desc: '狂った笛の音が響く宇宙の中心。20 秒ごとに何かが起きる。',
    hazard: 'chaos', hazardText: '混沌のルーレット・混沌の泡',
    hp: 2.4, dmg: 1.95, reward: 15000, bgm: 'pipers', keepBgm: true, bossBgm: 'boss2', finalBgm: 'final2',
    pal: { bg: '#07040c', grid: '190,130,255', mark: '220,170,255', dust: '240,210,255', glow: 'rgba(160,80,240,0.24)', accent: '#c78bff' },
    tint: '#8a5ac8',
    waves: makeWaves({
      0: ['spawn', 'byakhee'], 1: ['spawn', 'byakhee', 'flutist'], 2: ['eyes', 'thorn', 'flutist', 'byakhee'],
      3: ['crawler', 'thorn', 'flutist', 'eyes'], 4: ['cultist', 'crawler', 'flutist', 'thorn', 'byakhee'], b: ['byakhee', 'spawn'],
    }),
    events: makeEvents({ e: ['eyes', 'flutist', 'thorn', 'crawler', 'cultist'], sw: 'byakhee', r: ['spawn', 'eyes', 'thorn'], b: ['boss1_azath', 'boss2_azath', 'azathoth'] }),
    finalBoss: 'azathoth',
    kin: ['piper'],
  },
  // ---------------------------------------------------------------- 第3章（四凶。ステージ名は漢文の書き下し、英語名の欄は白文）
  {
    id: 'yushu', no: 12, chapter: 3, name: '人ヲ食ラフコト首ヨリ始ム', en: '食人從首始', time: 600,
    desc: '北の果て、幽州。鎌鼬が画面を横切り、つむじ風が雑魚を巻き上げる。',
    hazard: 'whirl', hazardText: '鎌鼬・つむじ風（乗ると加速）',
    hp: 2.6, dmg: 2.05, reward: 16000, bgm: 'yushu', bossBgm: 'boss3', finalBgm: 'shikyou',
    pal: { bg: '#080b12', grid: '120,160,220', mark: '160,200,255', dust: '200,225,255', glow: 'rgba(60,110,200,0.24)', accent: '#7fb8ff' },
    tint: '#4a5a8a',
    waves: makeWaves({
      0: ['moryo', 'kochou'], 1: ['moryo', 'kochou', 'hippou'], 2: ['chimi', 'kyubi', 'hippou', 'kochou'],
      3: ['kui', 'yokko', 'kyubi', 'hippou'], 4: ['keiten', 'kui', 'yokko', 'kyubi', 'kochou'], b: ['kochou', 'moryo'],
    }),
    events: makeEvents({ e: ['chimi', 'hippou', 'yokko', 'kui', 'keiten'], sw: 'kochou', r: ['moryo', 'chimi', 'kyubi'], b: ['kyuei', 'taifu', 'kyuki'] }),
    finalBoss: 'kyuki',
  },
  {
    id: 'uzan', no: 13, chapter: 3, name: '浩浩トシテ天ニ滔ル', en: '浩浩滔天', time: 600,
    desc: '東の果て、羽山。濁流が大地を横切り、ときどき鉄砲水が押し寄せる。',
    hazard: 'flood', hazardText: '鉄砲水（大岩の陰は安全）・濁流',
    hp: 2.8, dmg: 2.15, reward: 18000, bgm: 'uzan', bossBgm: 'boss3', finalBgm: 'shikyou',
    pal: { bg: '#06100e', grid: '80,200,170', mark: '120,230,200', dust: '170,240,220', glow: 'rgba(30,150,120,0.24)', accent: '#3fd8b0' },
    tint: '#3a8a7a',
    waves: makeWaves({
      0: ['moryo', 'kochou'], 1: ['moryo', 'kochou', 'bunyo'], 2: ['chimi', 'kyubi', 'bunyo', 'kochou'],
      3: ['kui', 'tsuchi', 'kyubi', 'bunyo'], 4: ['keiten', 'kui', 'tsuchi', 'kyubi', 'kochou'], b: ['kochou', 'moryo'],
    }),
    events: makeEvents({ e: ['chimi', 'bunyo', 'tsuchi', 'kui', 'keiten'], sw: 'kochou', r: ['moryo', 'chimi', 'tsuchi'], b: ['fuki', 'shuda', 'tokotsu'] }),
    finalBoss: 'tokotsu',
  },
  {
    id: 'sanki', no: 14, chapter: 3, name: '首有リテ身無シ', en: '有首無身', time: 600,
    desc: '西の果て、三危山。地面に饕餮の大口が開き、何もかもを吸い込む。',
    hazard: 'cauldron', hazardText: '饕餮の大口・鼎',
    hp: 3.0, dmg: 2.25, reward: 20000, bgm: 'sanki', bossBgm: 'boss3', finalBgm: 'shikyou',
    pal: { bg: '#100d08', grid: '220,190,130', mark: '240,215,160', dust: '250,235,200', glow: 'rgba(190,150,70,0.22)', accent: '#e8c070' },
    tint: '#9a8a6a',
    waves: makeWaves({
      0: ['moryo', 'kochou'], 1: ['moryo', 'kochou', 'seicho'], 2: ['chimi', 'kyubi', 'seicho', 'kochou'],
      3: ['kui', 'houkyou', 'kyubi', 'seicho'], 4: ['keiten', 'kui', 'houkyou', 'kyubi', 'kochou'], b: ['kochou', 'moryo'],
    }),
    events: makeEvents({ e: ['chimi', 'seicho', 'houkyou', 'kui', 'keiten'], sw: 'kochou', r: ['moryo', 'chimi', 'seicho'], b: ['atsuyu', 'sakushi', 'totetsu'] }),
    finalBoss: 'totetsu',
  },
  {
    id: 'chuou', no: 15, chapter: 3, name: '七日ニシテ渾沌死ス', en: '七日而渾沌死', time: 600,
    desc: '天地の分かれる前の、中央の地。拍子に合わせて衝撃波が出る。1 分ごとに穴が開く。',
    hazard: 'dance', hazardText: '舞の拍子・七つの穴',
    hp: 3.2, dmg: 2.35, reward: 25000, bgm: 'chuou', bossBgm: 'boss3', finalBgm: 'shikyou',
    pal: { bg: '#120a05', grid: '255,160,80', mark: '255,190,110', dust: '255,215,160', glow: 'rgba(230,110,30,0.24)', accent: '#ffa040' },
    tint: '#c8803a',
    waves: makeWaves({
      0: ['moryo', 'kochou'], 1: ['moryo', 'kochou', 'maiko'], 2: ['chimi', 'kyubi', 'maiko', 'kochou'],
      3: ['kui', 'nomi', 'kyubi', 'maiko'], 4: ['keiten', 'kui', 'nomi', 'kyubi', 'kochou'], b: ['kochou', 'moryo'],
    }),
    events: makeEvents({ e: ['chimi', 'maiko', 'nomi', 'kui', 'keiten'], sw: 'kochou', r: ['moryo', 'chimi', 'maiko'], b: ['shuku', 'kotsu', 'konton'] }),
    finalBoss: 'konton',
  },
  // ---------------------------------------------------------------- 第4章（錬金術。錬金術の七つの工程を進み、賢者の石を完成させる。
  // ステージ名は『エメラルド板』の一節の書き下し、英語名の欄はそのラテン語の原文）
  ...[
    {
      id: 'calcinatio', name: '偽りなく確かにして最も真なり', en: 'Verum sine mendacio, certum et verissimum',
      desc: '第一の工程、焼成。炉に触れると火を噴き、まわりが炎の海になる。',
      hazard: 'athanor', hazardText: '炉（触れると噴火）・火柱',
      bgm: 'calcinatio',
      pal: { bg: '#100806', grid: '255,140,90', mark: '255,170,120', dust: '255,205,170', glow: 'rgba(220,90,40,0.24)', accent: '#ff7a45' },
      tint: '#8a4a3a', u: ['hinoko', 'fuigo'], b: ['saturnus', 'salamander', 'leoruber'],
    },
    {
      id: 'solutio', name: '下なるものは上なるものの如し', en: 'Quod est inferius est sicut quod est superius',
      desc: '第二の工程、溶解。ときどき満ち潮が来て、塩の島の外が溶媒に沈む。',
      hazard: 'solvent', hazardText: '溶媒の池・満ち潮',
      bgm: 'solutio',
      pal: { bg: '#060c12', grid: '90,190,230', mark: '130,215,245', dust: '180,235,255', glow: 'rgba(40,140,200,0.24)', accent: '#4fc8ff' },
      tint: '#3a6a8a', u: ['ousui', 'shishiko'], b: ['iuppiter', 'undine', 'leoviridis'],
    },
    {
      id: 'separatio', name: '汝、地を火より分かつべし', en: 'Separabis terram ab igne',
      desc: '第三の工程、分離。光の刃が通った跡に、雑魚の通れない壁が残る。',
      hazard: 'sieve', hazardText: '分離の環・光の刃',
      bgm: 'separatio',
      pal: { bg: '#0b0b10', grid: '190,190,225', mark: '215,215,240', dust: '232,232,252', glow: 'rgba(150,150,210,0.2)', accent: '#c8ccff' },
      tint: '#6a6a8a', u: ['washiko', 'hiki'], b: ['mars', 'sylph', 'bufo'], kin: ['aquila'],
    },
    {
      id: 'coniunctio', name: '其の父は太陽、其の母は月', en: 'Pater eius est Sol, mater eius Luna',
      desc: '第四の工程、結合。近づく太陽と月が結ばれると、画面の敵が焼き払われる。',
      hazard: 'sunmoon', hazardText: '近づく日と月',
      bgm: 'coniunctio',
      pal: { bg: '#0f0c08', grid: '230,200,140', mark: '245,222,165', dust: '250,240,212', glow: 'rgba(200,170,90,0.22)', accent: '#ffd27a' },
      tint: '#8a7a5a', u: ['kotaiyo', 'kotsuki'], b: ['venus', 'gnome', 'rebis'],
    },
    {
      id: 'fermentatio', name: '風は其れを胎に運べり', en: 'Portavit illud ventus in ventre suo',
      desc: '第五の工程、発酵。倒した雑魚の跡が腐って弾け、ときどき孔雀の尾が開く。',
      hazard: 'ferment', hazardText: '腐敗の沼・孔雀の尾',
      bgm: 'fermentatio',
      pal: { bg: '#07100a', grid: '120,220,150', mark: '160,240,182', dust: '200,250,216', glow: 'rgba(60,180,110,0.24)', accent: '#5fe0a0' },
      tint: '#3a7a5a', u: ['hane', 'taru'], b: ['mercurius', 'corvus', 'pavo'],
    },
    {
      id: 'distillatio', name: '地より天に昇り、再び地に降る', en: 'Ascendit a terra in coelum, iterumque descendit in terram',
      desc: '第六の工程、蒸留。蒸気口は熱く、ときどき雫の雨が降る。',
      hazard: 'vapor', hazardText: '蒸気口・雫の雨',
      bgm: 'distillatio',
      pal: { bg: '#0b0f12', grid: '200,230,242', mark: '222,240,250', dust: '236,248,255', glow: 'rgba(170,210,232,0.2)', accent: '#d0f0ff' },
      tint: '#7a8a9a', u: ['alembic', 'retort'], b: ['luna', 'pelican', 'homunculus'],
    },
    {
      id: 'coagulatio', name: '斯くて汝は全世界の栄光を得ん', en: 'Sic habebis gloriam totius mundi',
      desc: '最後の工程、凝固。黄金の波に触れた雑魚は金になって止まる。',
      hazard: 'gold', hazardText: '黄金の波',
      bgm: 'coagulatio',
      pal: { bg: '#130608', grid: '255,110,120', mark: '255,150,150', dust: '255,200,192', glow: 'rgba(220,40,60,0.26)', accent: '#ff4a5f' },
      tint: '#9a3a4a', u: ['kakera', 'kogane'], b: ['sol', 'phoenix', 'ouroboros'],
    },
  ].map((s, i) => {
    const [u1, u2] = s.u;
    const st = {
      ...s, no: 16 + i, chapter: 4, time: 600, bossBgm: 'boss4', finalBgm: 'opus',
      hp: 3.4 + i * 0.2, dmg: 2.45 + i * 0.1, reward: i === 6 ? 45000 : 26000 + i * 2000,
      waves: makeWaves({
        0: ['sulphur', 'quicksilver'], 1: ['sulphur', 'quicksilver', u1], 2: ['salt', 'misbirth', u1, 'quicksilver'],
        3: ['ashman', u2, 'misbirth', u1], 4: ['leadknight', 'ashman', u2, 'misbirth', 'quicksilver'], b: ['quicksilver', 'sulphur'],
      }),
      events: makeEvents({ e: ['salt', u1, u2, 'ashman', 'leadknight'], sw: 'quicksilver', r: ['sulphur', 'salt', u1], b: s.b }),
      finalBoss: s.b[2],
    };
    delete st.u;
    delete st.b;
    return st;
  }),
];

// 第5章：竜。count：残り時間を数えるステージ（中ボスなし。0 になると一対一のボスが来る。時刻は秒そのもので、下の 0.7 倍はかけない）。
// 曲（ユーザーの指定）：道中は dragon を共通で使い、竜の曲は 1 体ずつ作る。お通しの竜だけは、第4章の曲（boss4・ouroboros）のまま
STAGES.push({
  id: 'otoshi', no: 23, chapter: 5, name: 'お通しの竜', en: 'COMPULSORY APPETIZER', count: true, time: 180,
  desc: '竜討伐の勝手を知ろう。',
  hazard: 'nest', rubble: 'stone', hazardText: '瓦礫・金の宝箱', hp: 4.8, dmg: 3, reward: 46000, bgm: 'boss4', bossBgm: 'boss4', finalBgm: 'ouroboros',
  pal: { bg: '#1c1209', grid: '255,190,90', mark: '255,214,130', dust: '255,226,170', glow: 'rgba(230,140,30,0.24)', accent: '#ffb33a' },
  tint: '#8a5626',
  waves: [
    [0, ['bat', 'slime'], 70, 9], [20, ['bat', 'slime', 'ghost'], 105, 13], [45, ['ghost', 'toge', 'bat', 'slime'], 140, 16],
    [80, ['golem', 'toge', 'ghost', 'bat', 'kogane'], 175, 19], [125, ['knight', 'golem', 'toge', 'bat', 'kogane'], 210, 22],
  ],
  events: [
    { t: 18, type: 'elite', enemy: 'ghost' }, { t: 40, type: 'swarm', enemy: 'bat', n: 40 }, { t: 60, type: 'elite', enemy: 'toge' }, { t: 85, type: 'ring', enemy: 'ghost', n: 44 },
    { t: 105, type: 'elite', enemy: 'golem' }, { t: 130, type: 'swarm', enemy: 'bat', n: 70 }, { t: 150, type: 'elite', enemy: 'knight' }, { t: 180, type: 'boss', enemy: 'gehenna' },
  ],
  finalBoss: 'gehenna',
}, {
  // 名前は、ドブルィニャと竜の英雄叙事詩（ブィリーナ）で、竜のいるプチャイ川を母が戒める一節。英語名の欄はその原文（第4章と同じ形）。
  // rubble：瓦礫の絵（rubble.js）、trio：箱が 3 つずつ出て、中身がそろうと当たり（hazards5.js）
  id: 'puchai', no: 24, chapter: 5, name: '中つ瀬は火の如く斬る', en: 'А середняя\u2011то струйка как огонь сечет', count: true, time: 180,
  desc: '三つの流れが荒れるプチャイ川。宝箱は 3 つずつ出て、中身がそろうと当たり。',
  hazard: 'nest', rubble: 'river', trio: true, hazardText: '瓦礫・3 つの宝箱', hp: 5, dmg: 3.1, reward: 48000, bgm: 'dragon', finalBgm: 'zmey',
  pal: { bg: '#0b0d1e', grid: '130,140,255', mark: '170,180,255', dust: '205,215,255', glow: 'rgba(80,90,230,0.22)', accent: '#8f9bff' },
  tint: '#4a4f9a',
  waves: [
    [0, ['bat', 'quicksilver'], 70, 9], [20, ['bat', 'quicksilver', 'ghost'], 105, 13], [45, ['ghost', 'misbirth', 'bat', 'quicksilver'], 140, 16],
    [80, ['golem', 'misbirth', 'ghost', 'bat', 'fuigo'], 175, 19], [125, ['leadknight', 'golem', 'misbirth', 'bat', 'fuigo'], 210, 22],
  ],
  events: [
    { t: 18, type: 'elite', enemy: 'hinoko' }, { t: 40, type: 'swarm', enemy: 'bat', n: 40 }, { t: 60, type: 'elite', enemy: 'ghost' }, { t: 85, type: 'ring', enemy: 'quicksilver', n: 44 },
    { t: 105, type: 'elite', enemy: 'golem' }, { t: 130, type: 'swarm', enemy: 'bat', n: 70 }, { t: 150, type: 'elite', enemy: 'leadknight' }, { t: 180, type: 'boss', enemy: 'zmey' },
  ],
  finalBoss: 'zmey',
}, {
  // 名前は、ペルーダ（la Velue）のいちばん古い記録『La Velue, Légende sarthoise』（1889 年、ル・マン）の一節。英語名の欄はその原文。
  // pair：箱が 2 つ出て、開けられるのは片方だけ（hazards5.js）
  id: 'huisne', no: 25, chapter: 5, name: '其の一刺し、死に至る', en: 'dont la piqûre était mortelle', count: true, time: 180,
  desc: '毒針の獣が棲む川。2 つの宝箱は片方だけ開く。',
  hazard: 'nest', rubble: 'ark', pair: true, hazardText: '瓦礫・2 つの宝箱', hp: 5.2, dmg: 3.2, reward: 50000, bgm: 'dragon', finalBgm: 'peluda',
  pal: { bg: '#0a140c', grid: '130,210,110', mark: '180,240,140', dust: '215,250,190', glow: 'rgba(90,190,60,0.2)', accent: '#a8e05a' },
  tint: '#4a7a34',
  waves: [
    [0, ['bat', 'slime'], 70, 9], [20, ['bat', 'slime', 'ghost'], 105, 13], [45, ['ghost', 'toge', 'bat', 'slime'], 140, 16],
    [80, ['golem', 'toge', 'ghost', 'bat', 'hiki'], 175, 19], [125, ['knight', 'golem', 'toge', 'bat', 'hiki'], 210, 22],
  ],
  events: [
    { t: 18, type: 'elite', enemy: 'toge' }, { t: 40, type: 'swarm', enemy: 'bat', n: 40 }, { t: 60, type: 'elite', enemy: 'hiki' }, { t: 85, type: 'ring', enemy: 'toge', n: 40 },
    { t: 105, type: 'elite', enemy: 'golem' }, { t: 130, type: 'swarm', enemy: 'bat', n: 70 }, { t: 150, type: 'elite', enemy: 'knight' }, { t: 180, type: 'boss', enemy: 'peluda' },
  ],
  finalBoss: 'peluda',
}, {
  // 名前は、エッダの『ファーヴニルの歌』（Fáfnismál）9・20 節。刺された竜がシグルズに言い残す言葉。英語名の欄はその原文（heimskringla.no の Guðni Jónsson 版）。
  // curse：箱の中身が 2 倍になる代わりに、開けた数だけ竜が強くなる（hazards5.js、js/fafnir.js の CURSE）
  id: 'gnita', no: 26, chapter: 5, name: '鳴り響く黄金は汝を殺す', en: 'þér verða þeir baugar at bana', count: true, time: 180,
  desc: '竜が黄金を抱いて眠る荒野。宝箱の中身は 2 倍、開けるほど竜が強くなる。',
  hazard: 'nest', rubble: 'heath', curse: true, hazardText: '瓦礫・呪いの宝箱', hp: 5.4, dmg: 3.3, reward: 52000, bgm: 'dragon', finalBgm: 'fafnir',
  pal: { bg: '#160c1a', grid: '220,130,220', mark: '240,170,240', dust: '250,215,250', glow: 'rgba(190,80,190,0.2)', accent: '#e08ae0' },
  tint: '#7a4a86',
  waves: [
    [0, ['bat', 'slime'], 70, 9], [20, ['bat', 'slime', 'ghost'], 105, 13], [45, ['ghost', 'toge', 'bat', 'slime'], 140, 16],
    [80, ['golem', 'toge', 'ghost', 'bat', 'kogane'], 175, 19], [125, ['knight', 'golem', 'kogane', 'bat', 'toge'], 210, 22],
  ],
  events: [
    { t: 18, type: 'elite', enemy: 'kogane' }, { t: 40, type: 'swarm', enemy: 'bat', n: 40 }, { t: 60, type: 'elite', enemy: 'ghost' }, { t: 85, type: 'ring', enemy: 'kogane', n: 40 },
    { t: 105, type: 'elite', enemy: 'golem' }, { t: 130, type: 'swarm', enemy: 'bat', n: 70 }, { t: 150, type: 'elite', enemy: 'knight' }, { t: 180, type: 'boss', enemy: 'fafnir' },
  ],
  finalBoss: 'fafnir',
}, {
  // 名前は、アポロドーロス『ビブリオテーケー』2 巻 5 章 11 節（「百の頭を持ち、ありとあらゆる、とりどりの声を使った」）。英語名の欄はその原文（Perseus の Frazer 版）。
  // steal：箱の代わりに黄金の林檎。取ると番人が噛みついてきて、避けると同じ木に次の実がなる。後の実ほど中身が良い（hazards5.js の GUARD）
  id: 'hesperis', no: 27, chapter: 5, name: '百の首は百の声で啼く', en: 'φωναῖς παντοίαις καὶ ποικίλαις', lang: 'el', count: true, time: 180,
  desc: '世界の西の果て、女神の果樹園。番人の首を避けて林檎を取り続けるほど、良い実がなる。',
  hazard: 'nest', rubble: 'garden', steal: true, hazardText: '瓦礫・黄金の林檎', hp: 5.6, dmg: 3.4, reward: 54000, bgm: 'dragon', finalBgm: 'ladon',
  pal: { bg: '#07171c', grid: '90,220,210', mark: '150,240,220', dust: '200,255,240', glow: 'rgba(40,170,170,0.2)', accent: '#4fd8c8' },
  tint: '#2a7a80',
  waves: [
    [0, ['bat', 'slime'], 70, 9], [20, ['bat', 'slime', 'ghost'], 105, 13], [45, ['ghost', 'toge', 'bat', 'slime'], 140, 16],
    [80, ['golem', 'toge', 'ghost', 'bat', 'kogane'], 175, 19], [125, ['knight', 'golem', 'kogane', 'bat', 'toge'], 210, 22],
  ],
  events: [
    { t: 18, type: 'elite', enemy: 'kogane' }, { t: 40, type: 'swarm', enemy: 'bat', n: 40 }, { t: 60, type: 'elite', enemy: 'ghost' }, { t: 85, type: 'ring', enemy: 'kogane', n: 40 },
    { t: 105, type: 'elite', enemy: 'golem' }, { t: 130, type: 'swarm', enemy: 'bat', n: 70 }, { t: 150, type: 'elite', enemy: 'knight' }, { t: 180, type: 'boss', enemy: 'ladon' },
  ],
  finalBoss: 'ladon',
}, {
  // 名前は、『古事記』上巻「其の虵を切り散らししかば、肥河血に変りて流れき」（國學院大學の校訂本文・訓読文）。英語名の欄はその原文「切散其虵者、肥河變血而流」。
  // brew：箱の代わりに酒樽。こぼれた酒に雑魚が集まって酔いつぶれ、まとめて斬られる。開けた数だけ、竜との戦いで首を斬るダメージが増える（hazards5.js の BREW）
  id: 'izumo', no: 28, chapter: 5, name: '肥の河は血に変りて流る', en: '肥河變血而流', count: true, time: 180,
  desc: '年ごとに大蛇の来る里。酒樽を開けると、雑魚が集まって酔いつぶれる。開けた分だけ、大蛇も深く酔う。',
  hazard: 'nest', rubble: 'izumo', brew: true, hazardText: '瓦礫・酒樽', hp: 5.8, dmg: 3.5, reward: 56000, bgm: 'dragon', finalBgm: 'orochi',
  pal: { bg: '#170b08', grid: '255,140,100', mark: '255,176,140', dust: '255,222,204', glow: 'rgba(226,80,40,0.2)', accent: '#ff7f5a' },
  tint: '#8a4a3c',
  waves: [
    [0, ['bat', 'moryo'], 70, 9], [20, ['bat', 'moryo', 'ghost'], 105, 13], [45, ['ghost', 'toge', 'bat', 'moryo'], 140, 16],
    [80, ['golem', 'toge', 'ghost', 'bat', 'chimi'], 175, 19], [125, ['knight', 'golem', 'chimi', 'bat', 'toge'], 210, 22],
  ],
  events: [
    { t: 18, type: 'elite', enemy: 'chimi' }, { t: 40, type: 'swarm', enemy: 'bat', n: 40 }, { t: 60, type: 'elite', enemy: 'ghost' }, { t: 85, type: 'ring', enemy: 'moryo', n: 40 },
    { t: 105, type: 'elite', enemy: 'golem' }, { t: 130, type: 'swarm', enemy: 'bat', n: 70 }, { t: 150, type: 'elite', enemy: 'knight' }, { t: 180, type: 'boss', enemy: 'orochi' },
  ],
  finalBoss: 'orochi',
}, {
  // 名前は、『巫女の予言』の最後の一行「Nú mun hon sökkvask」（66 節。暗い竜ニーズヘッグが、羽に死者を乗せて飛んでくる節の結び）。
  // rata：箱を、世界樹を走るリスのラタトスクがくわえて逃げる。捕まえた数だけ、竜との戦いで大鷲が加勢する（hazards5.js の RATA）
  id: 'hvergelmir', no: 29, chapter: 5, name: 'いまや沈まねばならぬ', en: 'Nú mun hon sökkvask', count: true, time: 180,
  desc: '世界樹の根の底。リスが宝箱をくわえて走り回る。捕まえるほど、大鷲が味方する。',
  hazard: 'nest', rubble: 'hvergelmir', rata: true, hazardText: '瓦礫・ラタトスク', hp: 6, dmg: 3.6, reward: 58000, bgm: 'dragon', finalBgm: 'nidhogg',
  pal: { bg: '#060d14', grid: '120,190,230', mark: '170,226,250', dust: '214,240,255', glow: 'rgba(50,130,180,0.2)', accent: '#8fdcff' },
  tint: '#34587a',
  waves: [
    [0, ['bat', 'moryo'], 70, 9], [20, ['bat', 'moryo', 'ghost'], 105, 13], [45, ['ghost', 'toge', 'bat', 'moryo'], 140, 16],
    [80, ['golem', 'toge', 'ghost', 'bat', 'chimi'], 175, 19], [125, ['knight', 'golem', 'chimi', 'bat', 'ghost'], 210, 22],
  ],
  events: [
    { t: 18, type: 'elite', enemy: 'ghost' }, { t: 40, type: 'swarm', enemy: 'bat', n: 40 }, { t: 60, type: 'elite', enemy: 'chimi' }, { t: 85, type: 'ring', enemy: 'ghost', n: 40 },
    { t: 105, type: 'elite', enemy: 'golem' }, { t: 130, type: 'swarm', enemy: 'bat', n: 70 }, { t: 150, type: 'elite', enemy: 'knight' }, { t: 180, type: 'boss', enemy: 'nidhogg' },
  ],
  finalBoss: 'nidhogg',
}, {
  // 名前は、ヨハネの黙示録 12 章 12 節（文語訳「惡魔おのが時の暫時なるを知り」）。英語名の欄はその原文（The New Testament in the Original Greek, 1894）。
  // lands：瓦礫が、これまでに倒した 7 体の竜の地のもの（hazards5.js の LANDS）。箱を開けると、星が 7 つ落ちてくる（同じ節の 4 節「龍の尾は天の星の三分の一を引きて之を地に落せり」。STAR）
  id: 'patmos', no: 30, chapter: 5, name: 'おのが時の短きを知りて', en: 'εἰδὼς ὅτι ὀλίγον καιρὸν ἔχει', lang: 'el', count: true, time: 180,
  desc: '七つの地の瓦礫が積もる、終わりの島。宝箱を開けると、天から星が落ちてくる。',
  hazard: 'nest', rubble: 'stone', lands: true, stg: true, hazardText: '瓦礫・七つの星', hp: 6.4, dmg: 3.7, reward: 64000, bgm: 'dragon', bossBgm: 'ouroboros', finalBgm: 'ouroboros',
  pal: { bg: '#140709', grid: '255,110,90', mark: '255,150,120', dust: '255,214,190', glow: 'rgba(230,40,30,0.2)', accent: '#ff5a46' },
  tint: '#8a2a24',
  waves: [
    [0, ['bat', 'hinoko'], 70, 9], [20, ['bat', 'hinoko', 'ghost'], 105, 13], [45, ['ghost', 'toge', 'bat', 'hinoko'], 140, 16],
    [80, ['golem', 'toge', 'ghost', 'bat', 'kogane'], 175, 19], [125, ['knight', 'golem', 'kogane', 'bat', 'toge'], 210, 22],
  ],
  events: [
    { t: 18, type: 'elite', enemy: 'hinoko' }, { t: 40, type: 'swarm', enemy: 'bat', n: 40 }, { t: 60, type: 'elite', enemy: 'ghost' }, { t: 85, type: 'ring', enemy: 'hinoko', n: 40 },
    { t: 105, type: 'elite', enemy: 'golem' }, { t: 130, type: 'swarm', enemy: 'bat', n: 70 }, { t: 150, type: 'elite', enemy: 'knight' }, { t: 180, type: 'boss', enemy: 'draco' },
  ],
  finalBoss: 'draco',
});

// 12分ステージの 540秒前後はボス戦なので軽めに
{
  const v = STAGES[4].waves;
  const i = v.findIndex((w) => w[0] === 510);
  v.splice(i + 1, 0, [540, ['phantom', 'bat'], 120, 5], [555, v[i][1], 250, 14]);
  v.sort((a, b) => a[0] - b[0]);
}

// 1 戦の長さの調整：もとは 10 分（虚空聖堂は 12 分）で作った予定表を、まとめて 0.7 倍に縮める（10 分 → 7 分、12 分 → 8 分。ボスの時刻とステージの長さは分単位に切り捨て）。
// 敵の硬さなどの曲線も game.js で同じ倍率で縮める（progress）。ボスの前の予告（warning）は、ボスの 8 秒前のまま
export const TIME_SCALE = 0.7;
for (const st of STAGES) {
  if (st.count) continue;
  st.time = Math.floor((st.time * TIME_SCALE) / 60) * 60; // ステージの長さは分単位（秒は切り捨て）
  // 虚空聖堂は、ボス戦中の軽い出現の始まりも、切り捨てたボスの時刻に合わせる（合わせないと最終ボスで 24 秒遅れる）。後ろに残った手前の出現は外す
  const light = new Set(st.id === 'void' ? st.events.filter((e) => e.type === 'boss').map((e) => e.t) : []);
  st.waves = st.waves.map(([t, ...rest]) => [light.has(t) ? Math.floor((t * TIME_SCALE) / 60) * 60 : Math.round(t * TIME_SCALE), ...rest])
    .filter((w, i, a) => i === a.length - 1 || w[0] < a[i + 1][0]);
  st.events = st.events.map((e) => ({ ...e, t: Math.round(e.t * TIME_SCALE) }));
  for (const e of st.events) if (e.type === 'boss') e.t = Math.floor(e.t / 60) * 60; // ボスの時刻は分単位（秒は切り捨て）
  // 最終ボスを分単位に早めたぶん、その予告より後ろに来た出来事は外す（もとはすべて最終ボスより前の出来事）
  st.events = st.events.filter((e) => e.type === 'boss' || e.t < st.time - 8);
  // ボスの予告は付け直す（各ボスの 8 秒前）
  st.events = st.events.filter((e) => e.type !== 'warning');
  for (const e of st.events.filter((x) => x.type === 'boss')) st.events.push({ t: e.t - 8, type: 'warning' });
  st.events.sort((a, b) => a.t - b.t);
}

// 敵の強さ。ここの 1 枚だけで決める：[雑魚の HP の倍率, 敵の攻撃力の倍率, [ボスの HP], [BOSS モードのボスの HP]]（ボスの HP は千単位、出る順）。
// ボスの HP は「その時刻にふつうに育てた自機（game.js の POWER_REF）が、目標の秒数で倒せる値」を tools/measure/bosses.js run で測って決める。
// BOSS モードの HP は、宝箱で育ちながら連戦したときに目標の秒数で倒せる値を tools/measure/bosses.js rush で測って決める。
// CHAOS は通常のランの値を使う（game.js の CHAOS）。ステージの hp・dmg は BOSS モードの攻撃力と、トレーニングの的の HP で使う
const RUN = {
  wastes: [0.48, 0.4, [11, 55, 185], [70, 70, 190]],
  cavern: [0.5, 0.58, [21, 80, 425], [100, 110, 275]],
  magma: [0.45, 0.65, [23, 85, 1080], [100, 105, 425]],
  tundra: [0.5, 0.7, [20, 85, 700], [105, 90, 485]],
  void: [0.55, 0.78, [19, 85, 140, 445], [110, 110, 140, 375]],
  deep: [0.7, 0.9, [40, 130, 660], [205, 235, 575]],
  rlyeh: [0.8, 1, [45, 155, 1145], [215, 230, 775]],
  lake: [0.85, 1.08, [45, 160, 750], [215, 285, 490]],
  carcosa: [0.85, 1.12, [45, 170, 760], [230, 265, 530]],
  space: [1.05, 1.3, [60, 240, 2470], [255, 340, 1035]],
  azathoth: [1.15, 1.3, [55, 195, 2905], [245, 325, 990]],
  yushu: [1.4, 1.45, [65, 195, 1125], [305, 375, 765]],
  uzan: [1.6, 1.5, [110, 330, 1775], [470, 600, 1330]],
  sanki: [1.9, 1.6, [100, 380, 2010], [545, 590, 1555]],
  chuou: [2.2, 1.4, [180, 660, 4455], [570, 670, 1575]],
  calcinatio: [2.8, 1.9, [120, 425, 1970], [465, 665, 1560]],
  solutio: [3.2, 2.05, [110, 415, 3170], [535, 650, 2230]],
  separatio: [3.5, 2.15, [125, 475, 6160], [655, 625, 1805]],
  coniunctio: [3.9, 2.2, [145, 435, 2135], [545, 785, 2180]],
  fermentatio: [4.3, 2.3, [105, 490, 3435], [590, 775, 2550]],
  distillatio: [4.7, 2.35, [120, 525, 3220], [650, 745, 1850]],
  coagulatio: [5.2, 2.5, [110, 425, 7535], [570, 855, 4550]],
  otoshi: [4, 2.4, [2000], [2000]],
  puchai: [4.4, 2.5, [3000], [3000]],
  huisne: [4.8, 2.6, [5000], [4200]],
  gnita: [5.2, 2.7, [4600], [5600]],
  hesperis: [5.4, 2.8, [6500], [6700]],
  izumo: [5.6, 2.9, [15400], [5400]],
  hvergelmir: [5.8, 3, [11025], [6300]],
  patmos: [6.1, 3, [32000], [13500]],
};
for (const st of STAGES) {
  const [hp, dmg, boss, rush] = RUN[st.id];
  const evs = st.events.filter((e) => e.type === 'boss');
  // coin：ラン中のコインの倍率。先のステージほど多い。予定表の bm（mul）は出現のときに掛かるので、ここで割っておく（表の値がそのまま HP になる）
  const table = (list) => Object.fromEntries(evs.map((e, i) => [e.enemy, list[i] * 1000 / (e.mul || 1)]));
  st.run = { hp, dmg, coin: 1 + 0.03 * (st.no - 1), boss: table(boss), rush: table(rush) };
}

export const STAGE_BY_ID = Object.fromEntries(STAGES.map((s) => [s.id, s]));

// 第5章のチュートリアル（ステージ選択の第5章のいちばん上。STAGES には入れず、STAGE_BY_ID にだけ足す）。tut：もとのステージ。
// もとと同じ場所で、雑魚も竜も出ず、残り時間が 0 になったら終わる。クリアも成績もなく、何も持ち帰らない（game.js の free）
export const TUT_STAGE = {
  ...STAGE_BY_ID.otoshi, id: 'otoshi_tut', tut: 'otoshi', name: 'チュートリアル', en: 'TUTORIAL',
  desc: '雑魚も竜も出ない 3 分間。瓦礫と宝箱を試せる。', waves: [[0, [], 0, 0]], events: [{ t: 180, type: 'timeup' }], finalBoss: null, unlockChar: null, reward: 0,
};
STAGE_BY_ID[TUT_STAGE.id] = TUT_STAGE;

// ヒートを入れた通常のランの敵の強さ（heatMods を掛ける前）。ヒートが高いほど、ほかのステージもいちばん強いステージの強さに近づける
// （育ちきっていても、ヒートを上げればどのステージでも歯ごたえが出るように）。HEAT_PULL：HEAT_FULL で近づく割合（それより上のヒートでは増えない）
const HEAT_PULL = 0.5;
// いちばん敵の硬いステージ（最後のステージとは限らない）
const TOP_RUN = STAGES.reduce((a, s) => (s.run.hp > a.run.hp ? s : a)).run;
export function runPower(st, heat) {
  const L = TOP_RUN, k = HEAT_PULL * Math.min(1, heat / HEAT_FULL);
  const up = (L.hp / st.run.hp) ** k;
  return { ...st.run, hp: st.run.hp * up, dmg: st.run.dmg * (L.dmg / st.run.dmg) ** k, boss: Object.fromEntries(Object.entries(st.run.boss).map(([id, v]) => [id, v * up])) };
}

// 画面・モード・上位工房の一部を少しずつ開く：何番のステージをクリアすると開くか（表の順に、遊び方とリザルトにも出る）。
// ステージのクリアでないものは { t: 条件の文, ok: 開いているか }
// hide：開くまで、画面のどこにも名前や置き場所を出さない（hidden で見る）。beasts2（あとから足した百獣）は全ステージをクリアしたあとのお楽しみ（ユーザーの指定）
// wish（アクセサリーのガチャ）は、アクセサリーの★5 が出始める HEAT から
export const allCleared = (s) => STAGES.every((st) => clearedNo(s, st.no));
const WISH_HEAT = GEAR_GATE.find(([, r]) => r === 5)[0];
export const GATES = { mining: 1, exchange: 1, train: 1, boss: 2, auction: 3, biz: 4, masterworks: 5, beasts: { t: '研磨を沢山行う', ok: (s) => canBeast(s, allCleared(s)) }, beasts2: { t: '全ステージをクリアする', ok: (s) => allCleared(s) && canBeast(s, true), hide: true }, slot: 8, blackAuction: 10, hurry: 11, hyper: 11, endless: 11, legends: 12, mine100: 14, wish: { t: `HEAT ${WISH_HEAT} でステージをクリアする`, ok: (s) => ((s.gear || {}).n || 0) > 0 && Object.values(s.stages || {}).some((r) => (r.heat || 0) >= WISH_HEAT), hide: true } };
export const GATE_NAME = {
  mining: '採掘', exchange: '交換所', train: 'トレーニング', boss: 'BOSS モード', auction: 'オークション', hurry: 'HURRY', biz: '経営', masterworks: '上位工房', beasts: '百獣', beasts2: '新しい百獣',
  hyper: 'HYPER', slot: 'ジュエル・スロット', endless: 'ENDLESS', blackAuction: '裏オークション', legends: '伝説の宝石', mine100: '採掘 100 連', wish: 'アクセサリーの祈願',
};
export const gateText = (id) => GATES[id].t || `STAGE ${GATES[id]} をクリアで解放`;
const clearedNo = (s, no) => !!((s.stages || {})[STAGES[no - 1].id] || {}).cleared;
// 開いているか。一度開いたものは save.opened に書いてあり、GATES の番号をあとから変えても閉じない
export const gateOpen = (save, id) => !GATES[id] || !!(save.opened || {})[id] || (GATES[id].ok ? GATES[id].ok(save) : clearedNo(save, GATES[id]));
export const hidden = (save, id) => !!(GATES[id] && GATES[id].hide) && !gateOpen(save, id);
// 画面に並べる百獣。あとから足したものは、全ステージをクリアするまで数にも入れない（もう召喚してあるものは出す）
export const beastIds = (save) => BEAST_IDS.filter((id) => !BEASTS[id].late || gateOpen(save, 'beasts2') || ((save.beasts || {})[id] || 0) > 0);
// 開いているものを save.opened に書く。新しく書いたものを返す
export function noteOpened(save) {
  const o = save.opened || (save.opened = {});
  const add = Object.keys(GATES).filter((id) => !o[id] && gateOpen(save, id));
  for (const id of add) o[id] = true;
  return add;
}
// save.opened が無いころのセーブで、もう開いていたもの（main.js の migrateSave と、前世との合流で使う）。
// reborn：転生したあとの人生（そのころは全部開いていたが、経営のほかはクリアしたステージのぶんだけにする）
export function openedBefore(s, reborn) {
  const has = (a, b = a) => { for (let n = a; n <= b; n++) if (!clearedNo(s, n)) return false; return true; };
  const all = !reborn && (s.gates === undefined ? ((s.stats || {}).runs || 0) > 0 : !s.gates);
  const any = STAGES.some((st) => clearedNo(s, st.no)), upper = !!s.upperShop || has(1, 5);
  const now = {
    mining: all || has(1), exchange: all || has(1), auction: all || has(2), beasts: all || has(3), biz: all || has(4) || !!s.biz,
    train: has(1), boss: has(1), hurry: any, hyper: any, endless: any, masterworks: upper, blackAuction: upper, mine100: upper, slot: has(6, 11), legends: has(12, 15),
  };
  return Object.fromEntries(Object.keys(now).filter((id) => now[id]).map((id) => [id, true]));
}

// 賢者の石の精製（上位工房のいちばん下）：第4章をクリアすると現れる。クリアするまでは画面のどこにも出さないので、GATES（遊び方・リザルトに名前と条件が並ぶ）には入れない
const CH4_END = Math.max(...STAGES.filter((s) => s.chapter === 4).map((s) => s.no));
export const philosOpen = (save) => !!(save.unlocked || {}).philos || clearedNo(save, CH4_END);
// CHAOS は第4章をクリアすると選べる（ユーザーの指定。一度開いたら閉じない。save.chaosOpen）
export const chaosOpen = (save) => save.chaosOpen || (save.chaosOpen = clearedNo(save, CH4_END));

// 開いたときに、置き場所まで連れて行って見せるもの（js/unlock.js。見せるかどうかはユーザーが 1 つずつ決めた）。並びは見せる順。
// GATES に無いもの：heat（最初のクリアの 1 回だけ）・chaos・philos・gear（アクセサリーを初めて手に入れたとき）・gear6（★6 の解放が上位工房に現れたとき）
export const UNLOCK_SHOW = ['heat', 'hurry', 'hyper', 'endless', 'chaos', 'mining', 'exchange', 'auction', 'slot', 'legends', 'beasts', 'beasts2', 'masterworks', 'philos', 'biz', 'gear', 'gear6', 'wish'];
const SHOW_OK = { gear6: (s) => fiveDone(s.gear) && gateOpen(s, 'masterworks'), gear: (s) => !!s.gear && s.gear.n > 0, heat: (s) => STAGES.some((st) => clearedNo(s, st.no)), chaos: chaosOpen, philos: philosOpen };
export const showable = (save) => UNLOCK_SHOW.filter((id) => (SHOW_OK[id] ? SHOW_OK[id](save) : gateOpen(save, id)));

// 章（ステージ選択と敵図鑑のタブ）。ステージの chapter で分ける
export const CHAPTERS = [...new Set(STAGES.map((s) => s.chapter))].map((no) => ({ no, name: `第${no}章`, en: `CHAPTER ${no}` }));
// BOSS モードの「最終ボス連戦」：章ごとに、その章の各ステージの最終ボスだけを順に出す（STAGES には入れず、STAGE_BY_ID にだけ足す）。
// ボスごとに、もとのステージ（home）の強さ・曲を使う（game.js の rushDirector）。背景・番号（原石の質）はその章の最後のステージ
// 名前は章の作りに合わせる（第1章：場所の名前、第2章：パロディ（『八十日間世界一周』）、第3章：漢文の書き下し。en は元の白文。出典『左伝』。
// 第4章：『エメラルド板』の一節の書き下しを漢字と平仮名で。en はラテン語の原文。第5章：詩篇 74 篇 13 節の文語訳「なんぢその力をもて海をわかち水のなかなる龍の首をくだき」。en はヘブライ語の原文）
const FINALE_NAMES = {
  1: ['黄昏の闘技場', 'TWILIGHT ARENA'],
  2: ['五分間邪神一周', 'AROUND THE OLD ONES IN FIVE MINUTES'],
  3: ['四凶族ヲ流ス', '流四凶族'],
  4: ['斯くて世界は創られたり', 'Sic mundus creatus est'],
  5: ['水のなかなる龍の首をくだき', 'שברת ראשי תנינים על המים'],
};
// 最終ボス連戦の 1 周の中で、最後のボスの HP を何倍にするか
const FINALE_RAMP = 3;
// ステージが 2 つに満たない章と、名前の決まっていない章には、まだ無い
export const FINALE_STAGES = CHAPTERS.filter((c) => FINALE_NAMES[c.no]).map((c) => {
  const sts = STAGES.filter((x) => x.chapter === c.no);
  const last = sts[sts.length - 1];
  return {
    ...last, id: `finale${c.no}`, finale: c.no, name: FINALE_NAMES[c.no][0], en: FINALE_NAMES[c.no][1], hazard: null, keepBgm: false, finalBgm: null, finalBoss: null, kin: null,
    // 1 周の中で後のボスほど HP を増やす（宝箱で育つ速さに合わせ、最後のボスがあっけなくならないように）
    events: sts.map((x, i) => { const b = x.events.filter((e) => e.type === 'boss'); return { ...b[b.length - 1], home: x.id, mul: 1 + (FINALE_RAMP - 1) * (i / (sts.length - 1)) ** 2 }; }),
  };
});
for (const st of FINALE_STAGES) STAGE_BY_ID[st.id] = st;
// 番号の札（最終ボス連戦は番号の代わりに FINALE）
export const stageTag = (st) => (st.finale ? 'FINALE' : `STAGE ${st.no}`);
// BOSS モードで 1 周ごとに強くなる倍率（最終ボス連戦は周を短くするため 3 倍、ほかは 2 倍）
export const rushStep = (st) => (st && st.finale ? 3 : 2);
// 攻撃力は HP よりゆるく伸ばす（同じ倍率だと、数周で必ず一撃になる）。HP が 2 倍の周で 1.2 倍、3 倍の周で約 1.3 倍
export const RUSH_DMG = Math.log2(1.2);
// 飛び級：ボスを楽に倒せるうちは先へ飛ぶ（育ちきっていると、ちょうどよい強さまで瞬殺が続くため）。
// t はどちらも、そのボスが何秒ぶんの相手だったか（game.js の paceOf。余ったダメージも数えるので、瞬殺なら 1 秒よりずっと短くなる）
// HEAT：[最終ボスの秒数, 選べる上限の伸び（最低でもこれだけ）]。敵の HP は HEAT 1 段階ごとに同じ量だけ増えるので、HEAT 100 より上では、今の HEAT に比例して伸ばす（表の数が、そのまま今の HEAT の何 % か）
export const HEAT_JUMP = [[1, 100], [2, 70], [5, 50], [10, 35], [20, 20], [30, 10], [45, 5]];
// 楽に倒せたときは、いまの火力で最終ボスに HEAT_GOAL 秒かかる HEAT まで開く。HEAT が高いと雑魚も硬くてレベルが上がりにくく、火力が落ちるので、HP の伸びは HEAT_EASE 乗にとどめる
const HEAT_GOAL = 40, HEAT_EASE = 0.7;
export function heatJump(t, heat, st) {
  if (typeof t !== 'number') return 1;
  const r = HEAT_JUMP.find((q) => t <= q[0]), hp = (h) => runPower(st, h).boss[st.finalBoss] * heatMods(h).hp;
  const top = hp(heat) * Math.max(1, HEAT_GOAL / Math.max(t, 1e-9)) ** HEAT_EASE;
  let a = heat, b = HEAT_MAX;
  while (a < b) { const m = Math.ceil((a + b) / 2); if (hp(m) <= top) a = m; else b = m - 1; }
  return Math.max(1, a - heat, r ? Math.round(r[1] * Math.max(1, heat / 100)) : 0);
}
// BOSS モード：いちばん重いボスが RUSH_GOAL 秒ぶんの相手になるのは、何周先か。2 倍の周で数え、1 周の強化がもっと大きい最終ボス連戦では、強さの伸びが同じくらいになる周の数にする
const RUSH_GOAL = 80;
const rushSteps = (t) => Math.floor(Math.log2(RUSH_GOAL / Math.max(t, 1e-9)));
export const rushJump = (t, st) => Math.max(0, Math.round(rushSteps(t) / Math.log2(rushStep(st))));
// ヘルプに出す表：[秒数, 飛ばす周]（次の周へは、飛ばなくても進む）
export const RUSH_JUMP = [2, 5, 10, 20].map((t) => [t, rushSteps(t) - 1]);
// 選べる HEAT の上限：クリアした HEAT の次まで。飛び級で開いた分があればそこまで（heatOpen）
export const heatTop = (rec) => (rec && rec.cleared ? Math.min(HEAT_MAX, Math.max((rec.heat ?? 0) + 1, rec.heatOpen || 0)) : 0);
// 敵が最初に登場する章（ステージの出現表・イベントから。ボスが呼ぶ眷属などはステージの kin。どこにも書いていない敵は第1章）
export function enemyChapter(id) {
  for (const st of STAGES) {
    if (st.waves.some((w) => w[1].includes(id)) || st.events.some((e) => e.enemy === id) || st.finalBoss === id || (st.kin && st.kin.includes(id))) return st.chapter;
  }
  return 1;
}

// ヒート（難易度上昇）。レベルごとの補正。
// HEAT_FULL より上は、HP・攻撃力・コインだけが伸びる（速さと湧く数まで伸ばすと、避けようがなくなり、重くもなる）
export const HEAT_MAX = 99999, HEAT_FULL = 20;
export function heatMods(h) {
  const m = Math.min(h, HEAT_FULL);
  return {
    hp: 1 + 0.25 * h,
    dmg: 1 + 0.12 * h,
    // 敵の速さは HEAT 10 を超えると伸びを緩める（速すぎると逃げ場がなくなる）
    speed: 1 + 0.05 * Math.min(m, 10) + 0.02 * Math.max(0, m - 10),
    spawn: 1 + 0.1 * m,
    coin: 1 + 0.3 * h,
  };
}
