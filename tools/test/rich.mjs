// 育ったセーブ：ほとんどの画面・印・一覧が中身つきで出るところまで遊んだ状態（点検が、ブラウザの中で読み込んで使う）
// 数は、10B 連を掘った人の大きさにしてある（桁があふれないかを見る）。poor は、コイン・原石・宝石が少ない
//   shop：工房（1 で全部最大、0 で未強化、-1 で最大の 1 つ手前）、upper：上位工房が全部最大
export async function rich(s, { shop = 1, upper = false, poor = false } = {}) {
  const [{ todayStr }, D, A, { STAGES }, C, B, L] = await Promise.all(['util', 'data', 'atelier', 'stages', 'gear-core', 'biz', 'artifacts'].map((f) => import(`/js/${f}.js`)));
  const all = (ids, v = true) => Object.fromEntries(ids.map((id) => [id, typeof v === 'function' ? v(id) : v]));
  const now = Date.now(), gems = Object.keys(D.GEMS);
  Object.assign(s, {
    login: { last: todayStr(), days: 12 }, coins: poor ? 30000 : 9876543210987, totalCoins: 3e13, dust: poor ? 250 : 98765432109,
    rough: poor ? { shard: 300, rough: 300, large: 200, mystic: 120 } : { shard: 11987654321, rough: 2687654321, large: 987654321, mystic: 787654321 },
    stages: all(STAGES.map((x) => x.id), () => ({ cleared: true, heat: 5, best: 420 })), chaosOpen: true, chaosRec: { wastes: { cleared: true, best: 420 } }, bossRush: { wastes: 7, finale1: 3 },
    unlocked: all(D.CHAR_IDS), upgrades: all(D.SHOP.map((x) => x.id)), upgrades2: {}, upperShop: shop === 1 || upper,
    jewels: all(A.COLLECTION_IDS, () => (poor ? { n: 40, best: 4, ct: 6.1, have: 90 } : { n: 9876543210, best: 4, ct: 14.72, have: 8987654321 })), beasts: { ruby: 2, sapphire: 1 },
    achievements: all(D.ACHIEVEMENTS.filter((_, i) => i % 2).map((a) => a.id)), kills: all(Object.keys(D.ENEMIES), 50),
    stats: poor ? { runs: 80, kills: 200000, clears: 60, gacha: 300, polished: 500, polishSS: 12, runCoins: 3200000 } : { runs: 880, kills: 9876543, clears: 660, gacha: 98765432109, polished: 187654321098, polishSS: 120, runCoins: 28765432109876 },
    best: { time: 900, kills: 17029, level: 393, damage: 326761897169387, coins: 987654321098 }, rank: { lv: poor ? 20 : 3341, xp: 100 },
  });
  for (const it of D.SHOP) s.upgrades[it.id] = shop === 1 ? it.max : shop ? Math.max(0, it.max - 1) : 0;
  if (upper) for (const it of D.UPPER_SHOP) s.upgrades2[it.id] = it.max;
  Object.assign(s.seen, { weapons: all(D.WEAPON_IDS), evos: all(D.WEAPON_IDS), passives: all(D.PASSIVE_IDS), enemies: all(Object.keys(D.ENEMIES)), polishTut: true, arts: all(L.ARTIFACTS.map((a) => a.id)), wish: true, six: true });
  // アクセサリー：60 個（★1〜6）を持ち、3 つ着けている。子竜はかえっていて、技を 3 つ覚えている
  s.whelp = { lv: 45, xp: 2, ate: 130, on: ['ball'], got: ['ball', 'three', 'flame'], won: { puchai: 2 } };
  s.gear = { n: 60, top: 6, n6: 40, list: Array.from({ length: 60 }, (_, i) => ({ ...C.rollGear([gems[(i * 7) % gems.length]], 0, 6, { slot: C.GEAR_SLOTS[i % 3], rank: 1 + (i * 5) % 6 }), i: i + 1 })), on: { ring: 58, neck: 59, ear: 60 }, five: { ring: 12, neck: 11, ear: 10 }, six: true, seen: {}, well: 123456, auto: 0 };
  s.opened = { ...s.opened, wish: true };
  // 経営：鉱山 12・直営店 3。名石（磨いた石と原石）・宝物庫・来客・留守中のまとめが出る
  const st = B.newBiz2(now - 6 * 3600e3);
  Object.assign(st, { rank: 4, stars: 12, starBest: 12, cash: 1e15, total: 2e14, run: 5e13 });
  for (const id of B.MINE_IDS.slice(0, 12)) { B.openMine(st, id, B.partners(st, id)[0].fac, now - 6 * 3600e3); B.levelUp(st, id, 60); }
  for (const id of B.SHOP_IDS.slice(0, 3)) B.buyShop(st, id);
  B.catchUp(st, now - 3600e3);
  st.vault.push({ id: 9001, gem: 'tourmaline', mine: 'batalha', ct: 3.21, g: 4, name: 'サン・ジョゼ・ダ・バターリャの夜明け', t: now }, { id: 9002, gem: 'alexandrite', mine: 'minas', ct: 2.4, g: 3, name: 'ミナスジェライスの瞳', t: now });
  st.finds.push({ id: 9003, gem: 'diamond', mine: 'jwaneng', ct: 4.2, g: 4, name: 'ジュワネングの王冠', t: now }, { id: 9004, gem: 'tourmaline', mine: 'batalha', raw: 18.4, name: 'サン・ジョゼ・ダ・バターリャの女王', t: now });
  st.vip = { id: 9005, shop: B.SHOP_IDS[1], kind: 'collector', gem: 'ruby', budget: 2.5, t: now, until: now + 8 * 3600e3, seen: false };
  st.news = [];
  st.away = B.awayMark(st, now - 5 * 3600e3);
  s.biz = st;
  return s;
}
