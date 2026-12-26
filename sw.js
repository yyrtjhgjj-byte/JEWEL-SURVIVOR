// オフラインでも あそべるように キャッシュする
const CACHE = 'jewel-survivor-v436';
const ASSETS = [
  './', './index.html', './css/style.css', './manifest.webmanifest',
  './js/main.js', './js/game.js', './js/weapons.js', './js/philos.js', './js/red.js', './js/data.js', './js/render.js', './js/enemy-art.js', './js/enemy-art1.js', './js/enemy-art2.js', './js/enemy-art3.js', './js/enemy-art4.js', './js/enemy-old.js', './js/boss-art.js', './js/fx.js', './js/veil.js', './js/shot-art.js',
  './js/audio.js', './js/chip.js', './js/songs.js', './js/bgm-old.js', './js/input.js', './js/ui.js', './js/unlock.js', './js/save.js', './js/util.js',
  './js/stages.js', './js/enemies.js', './js/ouroboros.js', './js/serpent.js', './js/hazards.js', './js/hazards2.js', './js/hazards3.js', './js/hazards4.js', './js/hazards5.js', './js/gear-core.js', './js/gear.js', './js/duel.js', './js/zmey.js', './js/peluda.js', './js/fafnir.js', './js/ladon.js', './js/orochi.js', './js/nidhogg.js', './js/nid-scene.js', './js/draco.js', './js/draco-body.js', './js/draco-stg.js', './js/draco-moves.js', './js/draco-scene.js', './js/draco-end.js', './js/draco-feint.js', './js/neck.js', './js/tips.js', './js/rubble.js', './js/nest-tut.js', './js/gimmick-kit.js', './js/rebirth.js', './js/loot.js', './js/slot.js', './js/slot-core.js', './js/legends.js', './js/legends-data.js', './js/atelier.js', './js/atelier-ui.js', './js/auction.js', './js/beasts.js', './js/artifacts.js', './js/artifact-art.js', './js/shop-art.js', './js/gem-facts.js', './js/elements.js', './js/rank.js', './js/howto.js', './js/gem-art.js', './js/jukebox.js', './js/diag.js', './js/scene-art.js', './js/case-art.js', './js/medal-art.js', './js/menu.js', './js/gem-gl.js', './js/mughal-art.js', './js/gem-view.js', './js/gem-spec.js', './js/biz-data.js', './js/biz.js', './js/biz-map.js', './js/biz-ui.js',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png',
  // 宝石のアイコン（js/gem-gl.js で書き出した画像）。宝石を足したらここにも足す
  ...['philos', 'philos_front', 'diamond', 'topaz', 'ruby', 'sapphire', 'garnet', 'alexandrite', 'redberyl', 'emerald', 'aquamarine', 'citrine', 'peridot', 'iolite', 'kyanite', 'tourmaline', 'titanite', 'milkyquartz', 'milkyquartz_raw', 'opal', 'moonstone', 'labradorite', 'turquoise', 'amber', 'rhodochrosite', 'jasper', 'coral', 'nephrite', 'prase', 'angelite', 'obsidian', 'coal', 'coal_raw', 'granite', 'granite_raw', 'pectolite', 'amethyst', 'malachite', 'lg_starindia', 'lg_delong', 'lg_kohinoor', 'lg_regent', 'lg_hope', 'lg_cullinan', 'lg_mughal', 'lg_sunrise', 'lg_pinkstar'].map((id) => `./img/gems/${id}.webp`),
  // 百獣の絵（tools/beast-art.js で書き出した画像）
  ...['ruby', 'sapphire', 'garnet', 'labradorite', 'angelite', 'peridot', 'diamond', 'pectolite', 'rhodochrosite', 'coral', 'obsidian'].map((id) => `./img/beasts/${id}.webp`),
  // 戦利品の絵（tools/loot/ で書き出した画像）
  ...['crown', 'bubble', 'sack', 'gold', 'scale'].map((id) => `./img/loot/${id}.webp`),
];

// ボスの絵（tools/boss/ の計算で書き出した画像）。数が多く重いので別の入れ物に置き、版を上げても取り直さない。
// アクセサリーの絵（img/gear/）も、出たときにここへ入る。
// 前に入れた絵を描き直したら REDRAWN に足す（版を上げるたびに、その絵だけ取り直す。忘れると、前の絵を見たことのある端末では
// ずっと古い絵が出る。tools/test/files.js が見張る）。全部を取り直すときは PICS の番号を上げて REDRAWN を空にする
const PICS = 'jewel-survivor-bosses-11';
const BOSS_PICS = [['gehenna', 1], ['zmey', 3], ['zmeyhead', 2], ['peluda', 2], ['peludaball', 1], ['peludatail', 1], ['fafnir', 3], ['fafnircrawl', 5], ['ladon', 3], ['ladonneck', 2], ['ladonhead', 2], ['orochi', 3], ['orochineck', 2], ['orochihead', 2], ['orochiface', 2], ['nidhogg', 1], ['nidbody', 1], ['nidhead', 1], ['nidface', 2], ['nidwing', 2], ['nideagle', 2], ['nidroot', 3], ['piper', 2], ['salamander', 1], ['undine', 1], ['sylph', 1], ['gnome', 1], ['corvus', 1], ['pelican', 1], ['phoenix', 1], ['saturnus', 1], ['iuppiter', 1], ['mars', 1], ['venus', 1], ['mercurius', 1], ['luna', 1], ['sol', 1], ['boss1', 1], ['boss2', 1], ['boss3', 1], ['prism', 1], ['worm', 1], ['wormseg', 1], ['lich', 1], ['emperor', 3], ['dagon', 1], ['cthulhu', 1], ['glaaki', 1], ['kingyellow', 1], ['monolith', 1], ['azathoth', 2], ['motherjelly', 1], ['serpent', 1], ['shoggoth', 1], ['nightgaunt', 1], ['lady', 1], ['kelpie', 1], ['cassilda', 1], ['outershoggoth', 1], ['byakheelord', 1], ['halcore', 1], ['migoqueen', 1], ['yog', 1], ['kyuei', 1], ['taifu', 1], ['fuki', 1], ['shuda', 1], ['atsuyu', 1], ['sakushi', 1], ['shuku', 1], ['kotsu', 1], ['kyuki', 2], ['tokotsu', 2], ['totetsu', 2], ['konton', 7], ['leoruber', 1], ['leoviridis', 2], ['bufo', 4], ['aquila', 2], ['rebis', 3], ['pavo', 2], ['homunculus', 3], ['draco', 1], ['dracobody', 1], ['dracowing', 1], ['draconeck', 2], ['dracohead', 4], ['dracoface', 2], ['dracocrown', 3]].flatMap(([id, n]) => (n > 1 ? Array.from({ length: n }, (_, f) => `./img/bosses/${id}_${f}.webp`) : [`./img/bosses/${id}.webp`]));
const REDRAWN = ['./img/gear/hall.webp', './img/bosses/gehenna.webp', './img/bosses/zmey_0.webp', './img/bosses/zmey_1.webp', './img/bosses/zmey_2.webp'];
const savePics = () => caches.open(PICS).then((c) => Promise.all(REDRAWN.map((u) => c.delete(u))).then(() => c)).then((c) => Promise.all(BOSS_PICS.map((u) => c.match(u).then((r) => r || c.add(new Request(u, { cache: 'no-cache' })).catch(() => {})))));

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
  e.waitUntil(Promise.all([caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'no-cache' })))), savePics()]).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && k !== PICS && k !== FONTS).map((k) => caches.delete(k)))).then(() => self.clients.claim()),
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
        caches.open(/\/img\/(bosses|gear)\//.test(url.pathname) ? PICS : CACHE).then((c) => c.put(keyOf(e.request), copy));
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
