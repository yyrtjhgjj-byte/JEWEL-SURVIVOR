// オフラインでも遊べるように、ファイルを端末に持っておく
// LIST:START 版と、端末に持っておくファイルの一覧（tools/release.js が書く。手で直さない）
const CACHE = 'jewel-survivor-v468';
const ASSETS = [
  './', './index.html', './manifest.webmanifest', './css/style.css',
  './js/artifact-art.js', './js/artifacts.js', './js/atelier-ui.js', './js/atelier.js', './js/auction.js', './js/audio.js', './js/beasts.js', './js/bgm-old.js', './js/biz-data.js', './js/biz-map.js', './js/biz-ui.js', './js/biz.js', './js/boss-art.js', './js/call-ui.js', './js/call.js', './js/case-art.js', './js/chip.js', './js/data.js', './js/diag.js', './js/draco-body.js', './js/draco-end.js', './js/draco-feint.js', './js/draco-moves.js', './js/draco-scene.js', './js/draco-stg.js', './js/draco.js', './js/duel.js', './js/elements.js', './js/enemies.js', './js/enemy-art.js', './js/enemy-art1.js', './js/enemy-art2.js', './js/enemy-art3.js', './js/enemy-art4.js', './js/enemy-old.js', './js/fafnir.js', './js/fx.js', './js/game.js', './js/gear-core.js', './js/gear-pick.js', './js/gear.js', './js/gem-art.js', './js/gem-facts.js', './js/gem-gl.js', './js/gem-spec.js', './js/gem-view.js', './js/gimmick-kit.js', './js/hazards.js', './js/hazards2.js', './js/hazards3.js', './js/hazards4.js', './js/hazards5.js', './js/howto.js', './js/input.js', './js/intended.js', './js/jukebox.js', './js/ladon.js', './js/legends-data.js', './js/legends.js', './js/loot.js', './js/main.js', './js/medal-art.js', './js/menu.js', './js/mughal-art.js', './js/neck.js', './js/nest-tut.js', './js/nid-scene.js', './js/nidhogg.js', './js/orochi.js', './js/ouroboros.js', './js/peluda.js', './js/philos.js', './js/rank.js', './js/rebirth.js', './js/red.js', './js/render.js', './js/rubble.js', './js/save.js', './js/scene-art.js', './js/serpent.js', './js/shop-art.js', './js/shot-art.js', './js/size.js', './js/slot-core.js', './js/slot.js', './js/songs.js', './js/stages.js', './js/strip.js', './js/tips.js', './js/ui.js', './js/unlock.js', './js/util.js', './js/veil.js', './js/weapons.js', './js/whelp-art.js', './js/whelp-food.js', './js/whelp-shots.js', './js/whelp-ui.js', './js/whelp.js', './js/zmey.js',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  './img/gems/alexandrite.webp', './img/gems/amber.webp', './img/gems/amethyst.webp', './img/gems/angelite.webp', './img/gems/aquamarine.webp', './img/gems/citrine.webp', './img/gems/coal.webp', './img/gems/coal_raw.webp', './img/gems/coral.webp', './img/gems/diamond.webp', './img/gems/emerald.webp', './img/gems/garnet.webp', './img/gems/granite.webp', './img/gems/granite_raw.webp', './img/gems/iolite.webp', './img/gems/jasper.webp', './img/gems/kyanite.webp', './img/gems/labradorite.webp', './img/gems/lg_cullinan.webp', './img/gems/lg_delong.webp', './img/gems/lg_hope.webp', './img/gems/lg_kohinoor.webp', './img/gems/lg_mughal.webp', './img/gems/lg_pinkstar.webp', './img/gems/lg_regent.webp', './img/gems/lg_starindia.webp', './img/gems/lg_sunrise.webp', './img/gems/malachite.webp', './img/gems/milkyquartz.webp', './img/gems/milkyquartz_raw.webp', './img/gems/moonstone.webp', './img/gems/nephrite.webp', './img/gems/obsidian.webp', './img/gems/opal.webp', './img/gems/pectolite.webp', './img/gems/peridot.webp', './img/gems/philos.webp', './img/gems/philos_front.webp', './img/gems/prase.webp', './img/gems/redberyl.webp', './img/gems/rhodochrosite.webp', './img/gems/ruby.webp', './img/gems/sapphire.webp', './img/gems/titanite.webp', './img/gems/topaz.webp', './img/gems/tourmaline.webp', './img/gems/turquoise.webp',
  './img/beasts/angelite.webp', './img/beasts/coral.webp', './img/beasts/diamond.webp', './img/beasts/garnet.webp', './img/beasts/labradorite.webp', './img/beasts/obsidian.webp', './img/beasts/pectolite.webp', './img/beasts/peridot.webp', './img/beasts/rhodochrosite.webp', './img/beasts/ruby.webp', './img/beasts/sapphire.webp',
  './img/loot/bubble.webp', './img/loot/crown.webp', './img/loot/gold.webp', './img/loot/sack.webp', './img/loot/scale.webp',
];
const PICS = {
  bosses: {'aquila_0':'711b0a','aquila_1':'8aeb28','atsuyu':'dd5b14','azathoth_0':'95fd1c','azathoth_1':'96ff68','boss1':'97d44c','boss2':'4a09bc','boss3':'f65615','bufo_0':'52ebf0','bufo_1':'4fd4a7','bufo_2':'842c13','bufo_3':'f04663','byakheelord':'a0c519','cassilda':'157f01','corvus':'485a90','cthulhu':'173290','dagon':'847741','draco':'a49a4f','dracobody':'01a7f2','dracocrown_0':'48ebe0','dracocrown_1':'f34708','dracocrown_2':'f163d5','dracoface_0':'647454','dracoface_1':'ab5f9b','dracohead_0':'f94b38','dracohead_1':'f6131d','dracohead_2':'2ae417','dracohead_3':'58f496','draconeck_0':'69a0ee','draconeck_1':'75df48','dracowing':'7caa4a','emperor_0':'7ca331','emperor_1':'bca4f2','emperor_2':'9ff1c9','fafnir_0':'d0c455','fafnir_1':'511c74','fafnir_2':'76657d','fafnircrawl_0':'c7f641','fafnircrawl_1':'83a25f','fafnircrawl_2':'f8fc5b','fafnircrawl_3':'20bf3e','fafnircrawl_4':'e25f89','fuki':'3ce7e2','gehenna':'b3d44f','glaaki':'116f4e','gnome':'6ed9af','halcore':'f8d35c','homunculus_0':'fef393','homunculus_1':'a0b0dd','homunculus_2':'eae99a','iuppiter':'d5eeae','kelpie':'0d0f9e','kingyellow':'b2daa7','konton_0':'bc75d1','konton_1':'443aab','konton_2':'0ffa77','konton_3':'0f3c78','konton_4':'ca2e73','konton_5':'c4b778','konton_6':'7656fa','kotsu':'31265a','kyuei':'c4c7c0','kyuki_0':'d47254','kyuki_1':'0a1f82','ladon_0':'d24871','ladon_1':'43ca38','ladon_2':'88c166','ladonhead_0':'f57198','ladonhead_1':'6b57d3','ladonneck_0':'3c1b9d','ladonneck_1':'5211df','lady':'fcf60e','leoruber':'edfc70','leoviridis_0':'2130ed','leoviridis_1':'046684','lich':'9910eb','luna':'4e5112','mars':'3b7c98','mercurius':'23c843','migoqueen':'62d78c','monolith':'5c48a1','motherjelly':'0857d7','nidbody':'f76744','nideagle_0':'881333','nideagle_1':'2bba9b','nidface_0':'f38a78','nidface_1':'775fbd','nidhead':'4ada68','nidhogg':'876921','nidroot_0':'acc513','nidroot_1':'748396','nidroot_2':'07c871','nidwing_0':'26b013','nidwing_1':'ea0b33','nightgaunt':'75c7ed','orochi_0':'8108a0','orochi_1':'5503a5','orochi_2':'b6fb54','orochiface_0':'c0f807','orochiface_1':'08fdb4','orochihead_0':'438493','orochihead_1':'106fc4','orochineck_0':'fe6ab0','orochineck_1':'3a8d25','outershoggoth':'8cd050','pavo_0':'c032a4','pavo_1':'501af4','pelican':'09cde3','peluda_0':'c76052','peluda_1':'cbf735','peludaball':'c50b99','peludatail':'4ac2c0','phoenix':'247c4a','piper_0':'e9c30e','piper_1':'c198f4','prism':'7320bd','rebis_0':'be718b','rebis_1':'4fbfe2','rebis_2':'28ee6b','sakushi':'603469','salamander':'a736b7','saturnus':'3a1065','serpent':'696121','shoggoth':'99cfdf','shuda':'5d7b83','shuku':'12ca37','sol':'bce9b6','sylph':'8325ac','taifu':'42f418','tokotsu_0':'31df92','tokotsu_1':'4475e2','totetsu_0':'75dd17','totetsu_1':'8c9fbb','undine':'f0e767','venus':'996897','worm':'e42282','wormseg':'04a0fe','yog':'c6e798','zmey_0':'4b4c4f','zmey_1':'4713ed','zmey_2':'babde1','zmeyhead_0':'57ae86','zmeyhead_1':'f0522d'},
  gear: {'case_0':'07a859','case_1':'b32348','ear_alexandrite_gold':'fc95d3','ear_alexandrite_silver':'bd42d3','ear_amber_gold':'067725','ear_amber_silver':'629d23','ear_amethyst_gold':'4c95ca','ear_amethyst_silver':'bf55a3','ear_angelite_gold':'60266f','ear_angelite_silver':'388b46','ear_aquamarine_gold':'e48974','ear_aquamarine_silver':'bc9ede','ear_citrine_gold':'51ea10','ear_citrine_silver':'ebbae1','ear_coal_gold':'a58145','ear_coal_silver':'806b65','ear_coral_gold':'be1922','ear_coral_silver':'a4de7a','ear_diamond_gold':'e77fd8','ear_diamond_silver':'ec4fd7','ear_emerald_gold':'c44c22','ear_emerald_silver':'4b9390','ear_garnet_gold':'9f965f','ear_garnet_silver':'0e1ad7','ear_granite_gold':'c86b37','ear_granite_silver':'4e20e8','ear_iolite_gold':'a09f6b','ear_iolite_silver':'6df0db','ear_jasper_gold':'0ceb1d','ear_jasper_silver':'f42842','ear_kyanite_gold':'dc1757','ear_kyanite_silver':'750fe9','ear_labradorite_gold':'a0e193','ear_labradorite_silver':'25acfe','ear_malachite_gold':'78a770','ear_malachite_silver':'c74088','ear_milkyquartz_gold':'b4b586','ear_milkyquartz_silver':'131a02','ear_moonstone_gold':'73065f','ear_moonstone_silver':'06a37f','ear_nephrite_gold':'0e55a0','ear_nephrite_silver':'98268c','ear_obsidian_gold':'2ae07a','ear_obsidian_silver':'e2c6c0','ear_opal_gold':'55ffef','ear_opal_silver':'6a7ee0','ear_pectolite_gold':'47afcb','ear_pectolite_silver':'e75f62','ear_peridot_gold':'3d735d','ear_peridot_silver':'60ef71','ear_prase_gold':'7ec5fc','ear_prase_silver':'abb060','ear_redberyl_gold':'8fd37e','ear_redberyl_silver':'21044b','ear_rhodochrosite_gold':'e4b8dc','ear_rhodochrosite_silver':'41af14','ear_ruby_gold':'d93f85','ear_ruby_silver':'a1b43c','ear_sapphire_gold':'16f546','ear_sapphire_silver':'7148a2','ear_titanite_gold':'574f17','ear_titanite_silver':'5b9a61','ear_topaz_gold':'8f6258','ear_topaz_silver':'b843dd','ear_tourmaline_gold':'7ae8da','ear_tourmaline_silver':'97fcef','ear_turquoise_gold':'d4137c','ear_turquoise_silver':'ac0b15','fine_0':'ed7207','fine_1':'863fa0','hall':'5a9fae','neck_alexandrite_gold':'2b4b57','neck_alexandrite_silver':'f4825b','neck_amber_gold':'11dfaf','neck_amber_silver':'c9a32f','neck_amethyst_gold':'b971e0','neck_amethyst_silver':'9b306a','neck_angelite_gold':'268e9e','neck_angelite_silver':'bc1f52','neck_aquamarine_gold':'3e5676','neck_aquamarine_silver':'91ac30','neck_citrine_gold':'51504a','neck_citrine_silver':'166b4a','neck_coal_gold':'c4b472','neck_coal_silver':'be7c4f','neck_coral_gold':'ec3da9','neck_coral_silver':'944520','neck_diamond_gold':'34660b','neck_diamond_silver':'8517cf','neck_emerald_gold':'71d761','neck_emerald_silver':'33a7e3','neck_garnet_gold':'26c3ea','neck_garnet_silver':'4621bf','neck_granite_gold':'ff8518','neck_granite_silver':'b62ff4','neck_iolite_gold':'547da1','neck_iolite_silver':'940976','neck_jasper_gold':'1bcd93','neck_jasper_silver':'2f5e99','neck_kyanite_gold':'16498c','neck_kyanite_silver':'01a3e9','neck_labradorite_gold':'f72f86','neck_labradorite_silver':'57a37e','neck_malachite_gold':'eef23e','neck_malachite_silver':'00906d','neck_milkyquartz_gold':'e4900b','neck_milkyquartz_silver':'0b70bd','neck_moonstone_gold':'a91f7c','neck_moonstone_silver':'08fb8e','neck_nephrite_gold':'ad212b','neck_nephrite_silver':'3ddf1d','neck_obsidian_gold':'d2085c','neck_obsidian_silver':'d51fd1','neck_opal_gold':'187781','neck_opal_silver':'14710e','neck_pectolite_gold':'361b11','neck_pectolite_silver':'1d4a74','neck_peridot_gold':'b15919','neck_peridot_silver':'9f0c33','neck_prase_gold':'0a91dd','neck_prase_silver':'d8a0f6','neck_redberyl_gold':'2aa645','neck_redberyl_silver':'0ca8e9','neck_rhodochrosite_gold':'343223','neck_rhodochrosite_silver':'3c05b1','neck_ruby_gold':'764904','neck_ruby_silver':'6cbe79','neck_sapphire_gold':'197346','neck_sapphire_silver':'981c37','neck_titanite_gold':'65d26b','neck_titanite_silver':'7a017c','neck_topaz_gold':'04b52e','neck_topaz_silver':'8dc98f','neck_tourmaline_gold':'780da7','neck_tourmaline_silver':'dc4cdb','neck_turquoise_gold':'9d967a','neck_turquoise_silver':'e2622c','ring_alexandrite_gold':'668a23','ring_alexandrite_silver':'2082e2','ring_amber_gold':'e850a6','ring_amber_silver':'7ebcc4','ring_amethyst_gold':'f2963f','ring_amethyst_silver':'123e28','ring_angelite_gold':'ec0fc4','ring_angelite_silver':'9ab110','ring_aquamarine_gold':'011aa3','ring_aquamarine_silver':'fd400a','ring_citrine_gold':'1e3281','ring_citrine_silver':'f4dabb','ring_coal_gold':'965899','ring_coal_silver':'6b6e59','ring_coral_gold':'b93cc6','ring_coral_silver':'74a706','ring_diamond_gold':'d8433a','ring_diamond_silver':'324d55','ring_emerald_gold':'9e70aa','ring_emerald_silver':'0fae17','ring_garnet_gold':'c5ff21','ring_garnet_silver':'67f31f','ring_granite_gold':'bb181b','ring_granite_silver':'d421a1','ring_iolite_gold':'436099','ring_iolite_silver':'4e76b2','ring_jasper_gold':'19d3f4','ring_jasper_silver':'f4e69d','ring_kyanite_gold':'efb320','ring_kyanite_silver':'4d2c5a','ring_labradorite_gold':'999861','ring_labradorite_silver':'0500a2','ring_malachite_gold':'8b8f36','ring_malachite_silver':'180457','ring_milkyquartz_gold':'2de0ce','ring_milkyquartz_silver':'f0ab66','ring_moonstone_gold':'3d8d2b','ring_moonstone_silver':'fe1d1f','ring_nephrite_gold':'a384d4','ring_nephrite_silver':'8f0e5c','ring_obsidian_gold':'0aba3d','ring_obsidian_silver':'a5f9d6','ring_opal_gold':'c61cea','ring_opal_silver':'d31c56','ring_pectolite_gold':'6fa3c7','ring_pectolite_silver':'63a785','ring_peridot_gold':'3c0d20','ring_peridot_silver':'524714','ring_prase_gold':'1d0dbe','ring_prase_silver':'6dd1bb','ring_redberyl_gold':'278551','ring_redberyl_silver':'514182','ring_rhodochrosite_gold':'a25bce','ring_rhodochrosite_silver':'fa43bd','ring_ruby_gold':'d17d1f','ring_ruby_silver':'614213','ring_sapphire_gold':'f2f702','ring_sapphire_silver':'fef964','ring_titanite_gold':'500bf0','ring_titanite_silver':'543174','ring_topaz_gold':'a50d92','ring_topaz_silver':'5f1de7','ring_tourmaline_gold':'151ed7','ring_tourmaline_silver':'a24997','ring_turquoise_gold':'d6dd90','ring_turquoise_silver':'0b667c','worn_alexandrite_gold':'868553','worn_alexandrite_silver':'4331b5','worn_amber_gold':'9a5e2d','worn_amber_silver':'ef78ea','worn_amethyst_gold':'335091','worn_amethyst_silver':'15d4c8','worn_angelite_gold':'193ab2','worn_angelite_silver':'b01dad','worn_aquamarine_gold':'850209','worn_aquamarine_silver':'fb8158','worn_citrine_gold':'c9c2c4','worn_citrine_silver':'476f0e','worn_coal_gold':'924f6b','worn_coal_silver':'366e2b','worn_coral_gold':'45351a','worn_coral_silver':'ee0e60','worn_diamond_gold':'ed7ae3','worn_diamond_silver':'0854db','worn_emerald_gold':'0f59df','worn_emerald_silver':'91b66f','worn_garnet_gold':'0836c1','worn_garnet_silver':'9fcc85','worn_granite_gold':'60446d','worn_granite_silver':'a5d1a7','worn_iolite_gold':'5ec732','worn_iolite_silver':'c4791f','worn_jasper_gold':'a69a33','worn_jasper_silver':'bfb694','worn_kyanite_gold':'655c5b','worn_kyanite_silver':'663bef','worn_labradorite_gold':'5719c1','worn_labradorite_silver':'376683','worn_malachite_gold':'b8b645','worn_malachite_silver':'a759a6','worn_milkyquartz_gold':'134062','worn_milkyquartz_silver':'d010be','worn_moonstone_gold':'d1ae5b','worn_moonstone_silver':'79d84f','worn_nephrite_gold':'0ee415','worn_nephrite_silver':'ce288c','worn_obsidian_gold':'7898fb','worn_obsidian_silver':'a2f27b','worn_opal_gold':'9166c4','worn_opal_silver':'72932f','worn_pectolite_gold':'03f8e2','worn_pectolite_silver':'f5c0d0','worn_peridot_gold':'71ca23','worn_peridot_silver':'27876e','worn_prase_gold':'a9def0','worn_prase_silver':'8545d5','worn_redberyl_gold':'16039c','worn_redberyl_silver':'165fb7','worn_rhodochrosite_gold':'2c43f7','worn_rhodochrosite_silver':'a2ee66','worn_ruby_gold':'824d6f','worn_ruby_silver':'c0f5c1','worn_sapphire_gold':'255b94','worn_sapphire_silver':'ad3c4d','worn_titanite_gold':'d151df','worn_titanite_silver':'2ceab4','worn_topaz_gold':'f98c05','worn_topaz_silver':'e6826e','worn_tourmaline_gold':'2b167b','worn_tourmaline_silver':'02ade8','worn_turquoise_gold':'dcf4a0','worn_turquoise_silver':'bb921f'},
};
// LIST:END

// 重い絵（ボス・アクセサリー）は別の入れ物に置き、版を上げても、中身の印（PICS）が変わった絵だけを取り直す。
// ボスの絵は先に全部入れておく。アクセサリーの絵は、出たときに入る
const PIC_BOX = 'jewel-survivor-bosses-11', PIC_MARKS = './img/marks';
const markOf = async (res) => [...new Uint8Array(await crypto.subtle.digest('SHA-1', await res.arrayBuffer()))].slice(0, 3).map((x) => x.toString(16).padStart(2, '0')).join('');
async function savePics() {
  const c = await caches.open(PIC_BOX), kept = await c.match(PIC_MARKS), was = kept ? await kept.json() : {}, now = {};
  // 1 枚ずつ見る（まとめて読むとメモリを食う）。印の控えが無ければ、持っている絵の中身から出す
  for (const d in PICS) for (const n in PICS[d]) {
    const u = `./img/${d}/${n}.webp`, has = await c.match(u);
    now[u] = PICS[d][n];
    if (has && (was[u] || (await markOf(has))) !== now[u]) await c.delete(u);
  }
  await Promise.all(Object.keys(PICS.bosses).map((n) => `./img/bosses/${n}.webp`).map(async (u) => (await c.match(u)) || c.add(new Request(u, { cache: 'no-cache' })).catch(() => {})));
  await c.put(PIC_MARKS, new Response(JSON.stringify(now)));
}

// 書体（Google Fonts）も別の入れ物に置き、版を上げても取り直さない。書体のファイルは URL ごとに中身が変わらないので保存分を使う。
// 書体の一覧の CSS は、ページの表示がこれを待つので保存分をすぐ返し、裏で新しいものに入れ替える（次に開いたときから使う）
const FONTS = 'jewel-survivor-fonts';
const FONT_CSS = 'fonts.googleapis.com', FONT_FILE = 'fonts.gstatic.com';
async function fontFrom(e, url) {
  const c = await caches.open(FONTS);
  // 応答の Vary（Sec-Fetch-… など）は見ない。URL が同じなら同じもの
  const hit = await c.match(e.request, { ignoreVary: true });
  if (hit && url.host === FONT_FILE) return hit;
  // 届いたものが正しいか（ok）を見られるように、CORS で取る
  const load = fetch(url.href, { mode: 'cors', credentials: 'omit' });
  if (!hit) {
    const res = await load;
    if (res.ok) e.waitUntil(c.put(e.request, res.clone()));
    return res;
  }
  const old = hit.clone();
  e.waitUntil(load.then(async (res) => {
    if (!res.ok) return;
    const [now, was] = await Promise.all([res.clone().text(), old.text()]);
    if (now === was) return;
    await c.put(e.request, res);
    // 新しい一覧に無くなった書体のファイルを捨てる
    for (const k of await c.keys()) if (new URL(k.url).host === FONT_FILE && !now.includes(k.url)) await c.delete(k);
  }).catch(() => {}));
  return hit;
}

self.addEventListener('install', (e) => {
  e.waitUntil(Promise.all([caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'no-cache' })))), savePics().catch(() => {})]).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== PIC_BOX && k !== FONTS).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
  );
});

// ネットワーク優先（更新がすぐ反映される）→ だめなら キャッシュ。
// 電波が弱くて返事が来ないときは、ページ本体を NAV_TIMEOUT で保存分に切り替える（待ち続けて起動が遅くならないように）。
// 保存分でページを開いたら、続く JS・CSS なども少しの間は保存分を優先する（新旧の版のファイルが混ざると起動しないため）
const NAV_TIMEOUT = 3000;
const CACHE_FIRST_FOR = 15000;
let cacheFirstUntil = 0;

// まず URL のまま探し（速い）、なければ ? 以降を無視して探す（アイコンの ?v= など。全部をなめるので遅い）
const fromCache = (req) => caches.match(keyOf(req)).then((r) => r || caches.match(req, { ignoreSearch: true }));
// JS の URL には版の番号（?v=。index.html）が付く。保存分は番号を外した名前で持つ
function keyOf(req) {
  const u = new URL(req.url);
  return u.origin === location.origin && u.pathname.endsWith('.js') ? u.origin + u.pathname : req;
}

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  const sameOrigin = url.origin === location.origin;
  const isNav = e.request.mode === 'navigate';
  if (url.host === FONT_CSS || url.host === FONT_FILE) { e.respondWith(fontFrom(e, url)); return; }
  // 同じサイトのファイルはブラウザの HTTP キャッシュを通さず、必ずサーバーに更新を確認する
  // （GitHub Pages は 10 分キャッシュされるため、これがないと更新直後に古い版が出る）
  const fetchNet = () => {
    const req = sameOrigin
      ? fetch(e.request.url, { cache: 'no-cache', credentials: 'same-origin', redirect: isNav ? 'manual' : 'follow' })
      : fetch(e.request);
    return req.then((res) => {
      if (res.ok && sameOrigin) {
        const copy = res.clone();
        caches.open(/\/img\/(bosses|gear)\//.test(url.pathname) ? PIC_BOX : CACHE).then((c) => c.put(keyOf(e.request), copy));
      }
      return res;
    });
  };

  // 宝石・百獣の絵とアプリのアイコン（img/・icons/）は保存分を優先する。版を上げるとインストールで新しい絵を取り直すので、
  // 更新はそこで入る。ネットワーク優先だと、画面を開くたびに更新の確認を待って、絵が遅れて出る・描き直しでちらつく
  if (sameOrigin && /\/(img|icons)\//.test(url.pathname)) {
    e.respondWith(fromCache(e.request).then((r) => r || fetchNet()));
    return;
  }

  // 保存分でページを開いた直後：保存分を優先（無ければネットワーク）
  if (!isNav && Date.now() < cacheFirstUntil) {
    e.respondWith(fromCache(e.request).then((r) => r || fetchNet()));
    return;
  }

  if (!isNav) {
    e.respondWith(fetchNet().catch(() => fromCache(e.request)));
    return;
  }

  // ページ本体：ネットワークを待つのは NAV_TIMEOUT まで。間に合わなければ保存分で開く（ネットワークの取得は裏で続けて保存を更新する）
  const net = fetchNet();
  e.waitUntil(net.catch(() => {}));
  e.respondWith(new Promise((resolve) => {
    let done = false;
    const useCache = () => fromCache(e.request).then((r) => {
      if (done || !r) return false;
      done = true;
      cacheFirstUntil = Date.now() + CACHE_FIRST_FOR;
      resolve(r);
      return true;
    });
    const timer = setTimeout(useCache, NAV_TIMEOUT);
    net.then((res) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve(res);
    }).catch(() => {
      clearTimeout(timer);
      useCache().then((ok) => { if (!ok && !done) { done = true; resolve(Response.error()); } });
    });
  }));
});
