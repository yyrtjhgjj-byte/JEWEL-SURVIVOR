// =====================================================================
//  赤い竜の第 1 形態を倒したときの、偽の撃破。初めて見る人には、本物の撃破とまったく同じ流れを見せる：
//  閃光・スロー・紙吹雪・コインと経験値・アクセサリーのケース・「BOSS DEFEATED」（game.js の bossDefeated と同じ関数）→ 道中の曲に戻る
//  → 本物と同じ 2.8 秒後に「STAGE CLEAR」のリザルト（ui.js の results。精算はしない）→ コインを数える途中で曲が切れ、画面にひびが入り、画面ごと砕ける → 変身（draco-scene.js）。
//  2 回目から（save.seen.dracoFeint）・BOSS モード・ENDLESS・自動プレイは、「BOSS DEFEATED」が出たところで砕ける短い版。
//  偽物の間は g.feint があり、won() が真になる（時計が止まり、被弾せず、敵も出ない）。出した経験値・原石・ケースは飾りで、手に入らない（コインだけ本物）
// =====================================================================
import { TAU, rand, pick } from './util.js';
import { audio } from './audio.js';
import { save } from './save.js';
import { bossDrop, upgradeTier } from './atelier.js';
import { dropMoves } from './draco-moves.js';

// リザルトを出すまで（本物の撃破と同じ）・短い版で文字が砕け始めるまで
const CLEAR = 2.8, SHORT = 1.3;
// リザルトを出してからの時刻：曲が切れる・1 つ目のひび・ひびが広がる・砕ける
const K = { hush: 1.9, c1: 2.35, c2: 2.85, go: 3.25 };
const AWAY = 5000;

// next(full, sign)：砕けた瞬間に呼ぶ。full はリザルトまで見せたか、sign は出ていた文字の場所と大きさ（画面に対する割合）
export function feint(g, e, next) {
  const n = e.nd, x = e.x, y = e.y, d = g.duel, full = !g.rush && !g.endless && !g.bot && !save.seen.dracoFeint;
  n.c = null; dropMoves(e); d.shots = null;
  // 竜は消える（狙われないよう、遠くへ置いておく）
  Object.assign(n, { mode: 'feint', lift: 1 });
  Object.assign(e, { asleep: true, invulnT: 99, breakT: 0, hitOn: e.hitOn });
  const F = g.feint = { t: 0, step: live };
  g.hooks.bossBar(null);
  g.fx.purify(x, y, '#ffffff', true); audio.kill();
  g.bossBlast(e);
  g.hooks.banner('BOSS DEFEATED', 'victory');
  const tier = upgradeTier(bossDrop(true, g.heat), g.stage.no, g.heat, g.stats.roughUp), had = g.pickups.length;
  if (!g.rush) g.dropPickup('rough', x, y, tier);
  for (const k of g.pickups.slice(had)) k.fake = true;
  g.bossShower(e);
  if (g.hazards.s && g.hazards.s.cases && !g.rush) for (let i = 0; i < 3; i++) { const a = Math.PI / 2 + (i - 1) * 0.9; g.hazards.s.cases.push({ x0: x, y0: y, x1: x + Math.cos(a) * 120, y1: y + Math.sin(a) * 96, x, y, t: -0.12 * i, r: pick([1, 2, 2, 3]) }); }
  if (full) audio.playBgm(g.stage.bgm, true);
  g.dropShots();
  e.y = y - AWAY;

  // 飾りを片づけて、変身へ
  const end = () => {
    for (const k of g.pickups) if (k.kind === 'coin') g.coins += g.coinValue(k.value);
    g.pickups = g.pickups.filter((k) => k.kind !== 'xp' && k.kind !== 'coin' && !k.fake);
    if (g.hazards.s && g.hazards.s.cases) g.hazards.s.cases.length = 0;
    g.feint = null; g.slowT = 0; g.timeScale = 1; d.mini = 0; d.show = null;
    Object.assign(n, { mode: 'roam', lift: 0 }); e.x = x; e.y = y;
    // 短い版：出ている「BOSS DEFEATED」と同じ場所・大きさの文字が砕ける
    const box = document.getElementById('banners'), b = box && box.lastElementChild, q = !full && b && b.getBoundingClientRect(), sign = q ? { y: (q.top + q.height / 2) / innerHeight, s: parseFloat(getComputedStyle(b).fontSize) / innerWidth } : null;
    if (box) box.replaceChildren();
    if (full) { save.seen.dracoFeint = true; g.hooks.feintBack(); }
    next(full, sign);
  };
  // 撃破のあと：ゲームは動き続ける。縮んでいた自機も元に戻る
  function live(dt) {
    F.t += dt;
    d.mini = Math.max(0, (d.mini || 0) - dt * 1.6);
    if (F.t < (full ? CLEAR : SHORT)) return;
    if (full) showClear(); else end();
  }
  // リザルトを出す：本物と同じ画面を出し、後ろのゲームは止まる
  function showClear() {
    const res = g.results();
    Object.assign(res, { cleared: true, kills: res.kills + 1, finalT: e.openT || 0, coins: res.coins + g.chestCoins(true, g.chestCount(true)) });
    res.roughGot[tier] = (res.roughGot[tier] || 0) + 1;
    audio.stopBgm();
    const node = g.hooks.feintClear(res), S = { t: 0, G: null };
    // 画面のどこを押しても、すぐに異変が始まる（ボタンは働かない）
    const lid = node.appendChild(document.createElement('div'));
    lid.style.cssText = 'position:fixed;inset:0;z-index:9';
    lid.addEventListener('pointerdown', () => { if (S.t > 0.5 && S.t < K.hush) S.t = K.hush; });
    const did = new Set(), once = (k, fn) => { if (S.t >= K[k] && !did.has(k)) { did.add(k); fn(); } };
    d.show = {
      step(dt) {
        S.t += dt;
        const on = node.isConnected;
        once('hush', () => { audio.stopBgm(); freeze(node); audio.gnaw(); });
        once('c1', () => { audio.clink(1); audio.gnaw(); g.hooks.haptic(); if (on) { S.G = glass(); drawCracks(node, S.G, 1); } });
        once('c2', () => { audio.clink(0.7); audio.gnaw(); audio.taiko(1); g.hooks.haptic(); if (on && S.G) drawCracks(node, S.G, 2); });
        // ふるえ：ひびが広がるほど大きく
        const q = S.t < K.hush ? 0 : S.t < K.c1 ? 0.8 : S.t < K.c1 + 0.16 ? 7 : S.t < K.c2 ? 1.4 : S.t < K.c2 + 0.18 ? 11 : 3.5;
        if (on) node.style.transform = q ? `translate(${rand(-q, q)}px, ${rand(-q, q)}px)` : '';
        if (S.t < K.go) return;
        audio.bossBreak();
        if (on && S.G) shatter(node, S.G);
        node.remove();
        end();
      },
      // 後ろには、止まったままのゲームを描く
      draw() { const me = d.show; d.show = null; try { g.render(); } finally { d.show = me; } },
    };
  }
}
// 数え上がっているコインと、このあと鳴る音を止める
function freeze(node) {
  node.dataset.stop = 1;
  for (const o of node.querySelectorAll('.rays')) o.style.animationPlayState = 'paused';
}

// ---------------------------------------------------------------- 画面が割れる
const RAYS = 8;
// ひびの形：題字のあたりから放射に走る線と、それを横につなぐ 2 重の輪。P[j][i] は j 番目の輪の上の点
function glass() {
  const W = innerWidth, H = innerHeight, x = W * rand(0.42, 0.58), y = H * rand(0.2, 0.26), A = Array.from({ length: RAYS }, (_, i) => ((i + rand(-0.26, 0.26)) / RAYS) * TAU), at = (a, r) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
  const P = [[0.13, 0.2], [0.38, 0.52], [2.2, 2.2]].map(([a, b], j) => A.map((q) => at(q + (j === 2 ? 0 : rand(-0.1, 0.1)), rand(a, b) * H)));
  // 2 点の間の折れ曲がり（ひびと破片で同じ形を使うので覚えておく。q→p は逆順）
  const memo = new Map(), id = (q) => q.map((v) => v.toFixed(2)).join();
  const bend = (p, q) => {
    const k = `${id(p)}|${id(q)}`;
    if (!memo.has(k)) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, n = l > H ? 5 : 2, ux = (q[0] - p[0]) / l, uy = (q[1] - p[1]) / l, L = Array.from({ length: n }, (_, i) => { const u = ((i + 1 + rand(-0.3, 0.3)) / (n + 1)) * Math.min(1, (H * 1.1) / l), o = rand(-1, 1) * Math.min(26, l * 0.11); return [p[0] + (q[0] - p[0]) * u - uy * o, p[1] + (q[1] - p[1]) * u + ux * o]; });
      memo.set(k, L); memo.set(`${id(q)}|${id(p)}`, [...L].reverse());
    }
    return memo.get(k);
  };
  // 点の列を、折れ曲がりを挟んだ列にする。close：輪にする
  const path = (L, close) => L.flatMap((q, i) => (i < L.length - 1 ? [q, ...bend(q, L[i + 1])] : close ? [q, ...bend(q, L[0])] : [q]));
  return { W, H, c: [x, y], P, path };
}
function drawCracks(node, G, step) {
  const { W, H, c, P } = G, line = (L) => `M${G.path(L).map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}`, D = [];
  for (let i = 0; i < RAYS; i++) {
    const j = (i + 1) % RAYS;
    if (step === 1) { if (i % 3 === 0) D.push(line([c, P[0][i], P[1][i]])); else D.push(line([c, P[0][i]])); continue; }
    D.push(line([c, P[0][i], P[1][i], P[2][i]]), line([P[0][i], P[0][j]]), line([P[1][i], P[1][j]]));
  }
  const old = node.querySelector('.feint-crack');
  if (old) old.remove();
  const box = node.appendChild(document.createElement('div'));
  box.className = 'feint-crack';
  box.style.cssText = 'position:fixed;inset:0;z-index:8;pointer-events:none';
  // ひびの向こうから、竜の火の色がもれる
  box.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" fill="none" stroke-linejoin="round"><path d="${D.join('')}" stroke="#ff4a1a" stroke-opacity="0.35" stroke-width="${step * 5}"/><path d="${D.join('')}" stroke="#ff9a4a" stroke-opacity="0.85" stroke-width="${step * 1.6}"/><path d="${D.join('')}" stroke="#fff4e0" stroke-width="${0.5 + step * 0.35}"/></svg>`;
}
// 画面の写しを、ひびの形に切り分けて落とす。1 枚ごとの大きさだけの箱に入れる（全画面の写しを重ねると、端末の記憶を使いすぎる）
function shatter(node, G) {
  const { W, H, c, P } = G, L = [];
  node.style.transform = '';
  for (let i = 0; i < RAYS; i++) { const j = (i + 1) % RAYS; L.push([c, P[0][i], P[0][j]], [P[0][i], P[1][i], P[1][j], P[0][j]], [P[1][i], P[2][i], P[2][j], P[1][j]]); }
  const box = document.createElement('div');
  // 写しの中の動きは、終わった形で止める（書き直すと、行がもう一度出てくる動きをしてしまう。css の .feint-shards）
  box.className = 'feint-shards';
  box.style.cssText = 'position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:30';
  const src = node.cloneNode(true);
  for (const q of src.querySelectorAll('.feint-crack, .rays')) q.remove();
  let long = 0;
  for (const Q0 of L) {
    const Q = G.path(Q0, true);
    const x0 = Math.max(0, Math.min(...Q.map((q) => q[0]))), x1 = Math.min(W, Math.max(...Q.map((q) => q[0]))), y0 = Math.max(0, Math.min(...Q.map((q) => q[1]))), y1 = Math.min(H, Math.max(...Q.map((q) => q[1])));
    if (x1 - x0 < 2 || y1 - y0 < 2) continue;
    const s = box.appendChild(document.createElement('div')), k = s.appendChild(src.cloneNode(true)), mx = (x0 + x1) / 2 - c[0], my = (y0 + y1) / 2 - c[1], far = Math.hypot(mx, my) / H;
    const cut = `polygon(${Q.map((q) => `${(q[0] - x0).toFixed(1)}px ${(q[1] - y0).toFixed(1)}px`).join(',')})`;
    s.style.cssText = `position:absolute;left:${x0}px;top:${y0}px;width:${x1 - x0}px;height:${y1 - y0}px;overflow:hidden;clip-path:${cut};-webkit-clip-path:${cut};will-change:transform`;
    k.style.cssText = `position:absolute;left:${-x0}px;top:${-y0}px;right:auto;bottom:auto;width:${W}px;height:${H}px;animation:none;transform:none;overflow:hidden`;
    const T = rand(850, 1250), wait = far * 160 + rand(0, 90), w = rand(-70, 70);
    long = Math.max(long, T + wait);
    s.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${mx * 0.1}px, ${my * 0.06 + 14}px) rotate(${w * 0.08}deg) scale(1.02)`, opacity: 1, offset: 0.22, easing: 'cubic-bezier(.5,0,.9,.55)' }, { transform: `translate(${mx * 0.5 + rand(-40, 40)}px, ${H * rand(0.75, 1.1)}px) rotate(${w}deg) scale(0.86)`, opacity: 0.9 }], { duration: T, delay: wait, fill: 'both' });
  }
  node.parentNode.appendChild(box);
  setTimeout(() => box.remove(), long + 60);
}
