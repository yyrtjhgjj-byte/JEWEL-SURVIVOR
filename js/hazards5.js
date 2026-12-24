// =====================================================================
//  第5章のギミック。
//  nest（お通しの竜）：3 分のカウントダウン。瓦礫の上にとどまると金の宝箱が出て、開けると中身は運しだい、代わりに残り時間が飛ぶ。
//  0 になると竜が来て、一対一になる（duel.js）
// =====================================================================
import { TAU, rand, randi, pick, chance, weightedPick } from './util.js';
import { bakedArt, softSprite, starSprite } from './render.js';
import { audio } from './audio.js';
import { hashRng } from './gimmick-kit.js';
import { heap, drawShadow, wing } from './duel.js';
import { tutStart, tutStep, tutDraw } from './nest-tut.js';

const NEST_BOT = 4;
const NEST_SET = {
  dig: 2.2,        // 掘り終わるまでの秒数
  cost: [10, 5],   // 箱を開けると飛ぶ秒数：1 個目、そのあと 1 個ごとに増える分
  roll: 0.9,       // 数字が飛ぶのにかける秒数
  reel: 1.15,      // 中身が決まるまでの秒数
  xp: 4,           // 経験値の倍率
};
const nestCost = (n) => NEST_SET.cost[0] + NEST_SET.cost[1] * n;

// 金の宝箱の中身。w は出やすさ
const LOOTS = [
  { id: 'coin', w: 18, t: 'コイン', c: '#ffd24a', k: 0 },
  { id: 'up3', w: 30, t: '強化 ×3', c: '#8fd0ff', k: 0 },
  { id: 'lv3', w: 18, t: 'レベル +3', c: '#7dffb0', k: 1 },
  { id: 'up6', w: 15, t: '強化 ×6', c: '#c99bff', k: 1 },
  { id: 'fever', w: 8, t: 'FEVER', c: '#ff8ad8', k: 2 },
  { id: 'evo', w: 8, t: '進化', c: '#ffb33a', k: 2 },
  { id: 'jack', w: 3, t: 'JACKPOT', c: '#ffffff', k: 3 },
];
const ID = Object.fromEntries(LOOTS.map((l) => [l.id, l]));
const rubKey = (o) => `${Math.round(o.x)},${Math.round(o.y)}`;
// 中身 id で止まるリール
function spin(id) {
  const list = [];
  for (let i = 0; i < 16; i++) { let q; do q = pick(LOOTS).id; while (q === list[list.length - 1]); list.push(q); }
  if (list[list.length - 1] === id) list.pop();
  list.push(id);
  return { t: 0, pos: 0, list, id, done: false };
}
const canEvo = (g) => g.weapons.some((w) => !w.evolved);

// 中身を渡す。返すのは、宝箱と同じ形の一覧（頭の上に出す）
function give(g, id) {
  const p = g.player, items = [];
  const ups = (n) => {
    const coins = g.coins, r = g.rollChest(false, 0, n);
    g.coins = coins;
    items.push(...r.items.filter((c) => c.type !== 'coins'));
  };
  const evo = (w) => {
    w.level = 8;
    const c = { type: 'evo', id: w.id };
    g.applyChoice(c);
    items.unshift(c);
  };
  if (id === 'coin' || id === 'jack') for (let i = 0; i < (id === 'jack' ? 60 : 34); i++) g.dropPickup('coin', p.x + rand(-30, 30), p.y + rand(-30, 30), randi(4, 9));
  if (id === 'up3') ups(3);
  if (id === 'up6') ups(6);
  if (id === 'lv3') for (let i = 0; i < 3; i++) g.addLevel();
  if (id === 'fever') g.startFever();
  if (id === 'evo') evo(pick(g.weapons.filter((w) => !w.evolved)));
  if (id === 'jack') { for (const w of g.weapons) if (!w.evolved) evo(w); ups(6); }
  return items;
}

// 瓦礫：折れた柱と石のかけら（3 種類）。k は掘れた割合の段（0〜2）で、進むほど崩れて金が見える
function rubble(z, v, k) {
  return bakedArt(`nestrub${v}:${k}`, 70, z, (x) => {
    const r = hashRng(v + 11, 7, 5);
    x.fillStyle = 'rgba(0,0,0,0.45)';
    x.beginPath(); x.ellipse(0, 12, 58, 26, 0, 0, TAU); x.fill();
    // 下からのぞく金
    const gold = (cx, cy, R) => { x.fillStyle = '#7a4a08'; x.beginPath(); x.ellipse(cx, cy + 1.5, R, R * 0.5, 0, 0, TAU); x.fill(); x.fillStyle = '#ffc94a'; x.beginPath(); x.ellipse(cx, cy, R, R * 0.5, 0, 0, TAU); x.fill(); x.fillStyle = '#fff0b0'; x.beginPath(); x.ellipse(cx - R * 0.2, cy - R * 0.1, R * 0.45, R * 0.18, 0, 0, TAU); x.fill(); };
    for (let i = 0; i < 9 + k * 10; i++) { const a = r() * TAU, d = Math.sqrt(r()) * 44; gold(Math.cos(a) * d, 10 + Math.sin(a) * d * 0.42, 4 + r() * 3); }
    // 石：上面・左・右の 3 面で塗る
    const block = (cx, cy, w, h, d, a) => {
      x.save(); x.translate(cx, cy); x.rotate(a);
      const pts = [[-w, -h], [w, -h], [w, h], [-w, h]];
      x.lineJoin = 'round';
      x.fillStyle = '#3a332f'; x.strokeStyle = '#14100e'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(-w, h); x.lineTo(w, h); x.lineTo(w, h + d); x.lineTo(-w, h + d); x.closePath(); x.fill(); x.stroke();
      const gr = x.createLinearGradient(-w, -h, w, h); gr.addColorStop(0, '#a4968a'); gr.addColorStop(1, '#655a52');
      x.fillStyle = gr; x.beginPath(); pts.forEach(([a1, b1], i) => (i ? x.lineTo(a1, b1) : x.moveTo(a1, b1))); x.closePath(); x.fill(); x.stroke();
      x.strokeStyle = 'rgba(255,240,220,0.35)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-w + 1.5, h - 1.5); x.lineTo(-w + 1.5, -h + 1.5); x.lineTo(w - 1.5, -h + 1.5); x.stroke();
      x.strokeStyle = 'rgba(20,14,12,0.55)'; x.beginPath(); x.moveTo(-w * 0.3, -h); x.lineTo(-w * 0.05, 0); x.lineTo(-w * 0.35, h); x.stroke();
      x.restore();
    };
    const n = [9, 6, 3][k];
    const list = [];
    for (let i = 0; i < 9; i++) { const a = r() * TAU, d = 12 + r() * 34; list.push([Math.cos(a) * d, Math.sin(a) * d * 0.55 - 2, 8 + r() * 9, 6 + r() * 6, 5 + r() * 6, (r() - 0.5) * 0.9]); }
    list.slice(0, n).sort((a, b) => a[1] - b[1]).forEach((b) => block(...b));
    // 折れた柱（掘り切る前まで立っている）
    if (k < 2) {
      const cx = v === 1 ? -14 : v === 2 ? 16 : 0, h = 34 - k * 14, w = 13;
      const gr = x.createLinearGradient(cx - w, 0, cx + w, 0); gr.addColorStop(0, '#5a5049'); gr.addColorStop(0.35, '#c2b3a4'); gr.addColorStop(1, '#4a413b');
      x.fillStyle = gr; x.strokeStyle = '#14100e'; x.lineWidth = 2;
      x.beginPath(); x.moveTo(cx - w, 4); x.lineTo(cx - w, -h + 6); x.lineTo(cx - w * 0.3, -h); x.lineTo(cx + w * 0.2, -h + 9); x.lineTo(cx + w, -h + 2); x.lineTo(cx + w, 4); x.ellipse(cx, 4, w, 5, 0, 0, Math.PI); x.closePath(); x.fill(); x.stroke();
      x.strokeStyle = 'rgba(30,22,18,0.5)'; x.lineWidth = 1.4;
      for (const q of [-0.5, 0, 0.5]) { x.beginPath(); x.moveTo(cx + w * q, 6); x.lineTo(cx + w * q, -h + 10); x.stroke(); }
    }
  });
}
// 金の宝箱と、うしろの光
function goldBox(z) {
  return bakedArt('nestbox', 32, z, (x) => {
    const line = (w, c) => { x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
    const body = () => { x.beginPath(); x.moveTo(-21, -1); x.lineTo(21, -1); x.lineTo(19, 17); x.lineTo(-19, 17); x.closePath(); };
    const lid = () => { x.beginPath(); x.moveTo(-22, 0); x.lineTo(-22, -7); x.lineTo(-15, -17); x.lineTo(15, -17); x.lineTo(22, -7); x.lineTo(22, 0); x.closePath(); };
    x.lineJoin = 'round';
    for (const f of [body, lid]) { f(); line(6, '#fff6d0'); }
    for (const f of [body, lid]) { f(); line(3.4, '#2a1602'); }
    const g1 = x.createLinearGradient(0, -1, 0, 17); g1.addColorStop(0, '#f6b52c'); g1.addColorStop(1, '#9c5c0c'); body(); x.fillStyle = g1; x.fill();
    const g2 = x.createLinearGradient(-22, -17, 22, 0); g2.addColorStop(0, '#fff3b4'); g2.addColorStop(0.35, '#ffd24a'); g2.addColorStop(1, '#c57a12'); lid(); x.fillStyle = g2; x.fill();
    x.fillStyle = 'rgba(255,255,255,0.4)'; x.beginPath(); x.moveTo(-15, -17); x.lineTo(15, -17); x.lineTo(17, -12); x.lineTo(-18, -12); x.closePath(); x.fill();
    x.fillStyle = 'rgba(90,46,4,0.55)'; x.fillRect(-21, -2, 42, 3);
    for (const q of [-15, 11]) { x.fillStyle = '#fff0a8'; x.fillRect(q, -16, 4, 32); x.fillStyle = 'rgba(110,58,6,0.6)'; x.fillRect(q + 4, -16, 1.2, 32); }
    x.beginPath(); x.moveTo(0, -9); x.lineTo(8, -1); x.lineTo(0, 8); x.lineTo(-8, -1); x.closePath(); x.fillStyle = '#ff3b56'; x.fill(); line(2, '#fff0b0');
    x.fillStyle = 'rgba(255,255,255,0.8)'; x.beginPath(); x.moveTo(0, -7); x.lineTo(-6, -1); x.lineTo(-1, -2); x.closePath(); x.fill();
  });
}
function rays(z) {
  return bakedArt('nestrays', 78, z / 2, (x) => {
    const g = x.createRadialGradient(0, 0, 10, 0, 0, 76); g.addColorStop(0, 'rgba(255,205,90,0.75)'); g.addColorStop(1, 'rgba(255,170,40,0)');
    x.fillStyle = g;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, w = i % 2 ? 0.05 : 0.11; x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, i % 2 ? 56 : 76, a - w, a + w); x.closePath(); x.fill(); }
  });
}
// 金の宝箱：飛び出す・触れると開く・竜が持っていく
function moveBoxes(h, dt) {
  const g = h.g, s = h.s, p = g.player;
  for (const b of s.boxes) {
    b.t += dt;
    if (b.take !== undefined) {
      b.take += dt;
      const e = g.boss, k = Math.min(1, b.take / 1.5);
      if (e && e.alive) { b.x += (e.x - b.x) * k * 0.16; b.y += (e.y - 60 - b.y) * k * 0.16; }
      if (k >= 1) b.gone = true;
      continue;
    }
    const k = Math.min(1, b.t / 0.5);
    b.x = b.x0 + (b.x1 - b.x0) * k;
    b.y = b.y0 + (b.y1 - b.y0) * k;
    b.z = Math.sin(k * Math.PI) * 62;
    if (k >= 1 && !b.land) { b.land = true; g.fx.ring(b.x, b.y + 10, 6, 46, 0.25, '#ffe9a0', 4); audio.coinDrop(); }
    if (b.t > 0.55 && !s.tutHold && (p.x - b.x) ** 2 + (p.y - b.y) ** 2 < (p.r + 22) ** 2) { b.gone = true; NEST.open(h, b); }
  }
  s.boxes = s.boxes.filter((b) => !b.gone);
}

const NEST = {
  init(h) {
    // dug：掘り終えた瓦礫（途中保存から戻っても、もう一度掘れないように）
    // skip：これから飛ぶ秒数、opens：開けた数、boxes：盤面の金の宝箱、reel：中身を決めているところ、wait：0 になり、中身が決まるのを待っている
    h.s = { skip: 0, rate: 0, opens: 0, boxes: [], reels: [], reel: null, dig: null, wait: false, fly: null, sec: 999, dug: new Set(), tut: 99, aim: null };
    tutStart(h);
  },
  terrain(h, r, ox, oy, c) {
    if (r() < 0.72) c.push({ kind: 'rub', x: ox + 80 + r() * 200, y: oy + 80 + r() * 200, r: 56, v: Math.floor(r() * 3), dig: 0, done: false });
    for (const o of c) o.done = h.s.dug.has(rubKey(o));
    const n = r() < 0.5 ? 2 : 1;
    for (let i = 0; i < n; i++) c.push({ kind: 'heap', x: ox + 24 + r() * 312, y: oy + 24 + r() * 312, r: 24, v: Math.floor(r() * 3), done: false });
  },
  // 0 になった：リールが回っている間は待ってから、竜の場面に入る
  arrive(h) { h.s.wait = true; },
  // 竜の場面の間：開けていない箱は竜が持っていく
  duelStep(h, dt, landed) {
    if (landed) for (const b of h.s.boxes) if (b.take === undefined) b.take = 0;
    moveBoxes(h, dt);
  },
  // 途中保存：開けた数・掘った瓦礫・まだ開けていない箱（戻ったら自機のそばに置く）・まだ決まっていない中身
  save(h) {
    const s = h.s;
    return { opens: s.opens, skip: s.skip, wait: s.wait, boxes: s.boxes.filter((b) => b.take === undefined).length, reels: [...(s.reel && !s.reel.done ? [s.reel.id] : []), ...s.reels.map((r) => r.id)], dug: [...s.dug] };
  },
  load(h, v) {
    const s = h.s, p = h.g.player;
    s.tut = 99;
    s.opens = v.opens || 0;
    s.skip = v.skip || 0;
    s.rate = Math.max(9, s.skip / NEST_SET.roll);
    s.wait = !!v.wait;
    s.dug = new Set(v.dug || []);
    h.chunks.clear();
    for (let i = 0; i < (v.boxes || 0); i++) { const a = -Math.PI / 2 + i * 0.9, x = p.x + Math.cos(a) * 92, y = p.y + Math.sin(a) * 92; s.boxes.push({ x, y, x0: x, y0: y, x1: x, y1: y, t: 0 }); }
    for (const id of v.reels || []) if (ID[id]) s.reels.push(spin(id));
  },
  // 画面の時計に足す分（箱を開けたとき）
  skip(h, dt) {
    const s = h.s;
    if (!(s.skip > 0)) return 0;
    const v = Math.min(s.skip, s.rate * dt);
    s.skip -= v;
    return v;
  },
  update(h, dt) {
    const g = h.g, p = g.player, s = h.s;
    if (g.duel) return;
    const left = Math.max(0, g.stageTime - g.time);
    // 数字が飛ぶ音と、最後の 10 秒の秒読み
    const sec = Math.ceil(left);
    if (sec < s.sec) {
      if (s.skip > 0) audio.countTick();
      else if (sec <= 10 && sec > 0) audio.countdown();
    }
    s.sec = sec;
    if (s.fly) { s.fly.t += dt; if (s.fly.t > s.fly.T) s.fly = null; }
    if (s.wait && !s.reel && !s.reels.length && !(s.skip > 0)) { s.wait = false; s.aim = null; g.startDuel(); return; }
    tutStep(h, dt);

    // 瓦礫と金貨の山
    let on = null;
    for (const o of h.around(p.x, p.y, h._c || (h._c = []))) {
      if (o.done) continue;
      const d2 = (p.x - o.x) ** 2 + (p.y - o.y) ** 2;
      if (o.kind === 'heap') {
        if (d2 < (o.r + p.r) ** 2) {
          o.done = true;
          for (let i = 0; i < 5; i++) g.dropPickup('coin', o.x, o.y, randi(1, 3));
          g.fx.burst(o.x, o.y, '#ffd24a', 10, 190, 0.45, 8);
          audio.coinDrop();
        }
      } else if (d2 < o.r * o.r) on = o;
      else if (o.dig > 0) o.dig = Math.max(0, o.dig - dt * 0.35);
    }
    s.dig = on;
    if (on) {
      const k0 = Math.floor(on.dig * 7);
      on.dig += dt / NEST_SET.dig;
      const k1 = Math.floor(on.dig * 7);
      if (Math.random() < dt * 26) g.fx.add(on.x + rand(-34, 34), on.y + rand(-14, 14), rand(-70, 70), rand(-190, -80), 0.6, rand(3, 6), pick(['#a4968a', '#655a52', '#ffd24a']), 'conf', { g: 520, drag: 0.97 });
      if (k1 > k0) { audio.clink(on.dig); g.fx.shake(1.6); }
      if (on.dig >= 1) {
        on.done = true;
        s.dug.add(rubKey(on));
        // 箱は、掘った人から離れる向きへ飛び出す（出た瞬間に開いてしまわないように。開けるかどうかは自分で決める）
        const a = p.moving ? Math.atan2(p.dirY, p.dirX) : Math.atan2(on.y - p.y, on.x - p.x) || rand(TAU), d = 92;
        s.boxes.push({ x: on.x, y: on.y, x0: on.x, y0: on.y, x1: p.x + Math.cos(a) * d, y1: p.y + Math.sin(a) * d, t: 0 });
        g.fx.burst(on.x, on.y, '#ffd24a', 26, 320, 0.7, 13);
        g.fx.ring(on.x, on.y, 10, 90, 0.4, '#ffc94a', 6);
        for (let i = 0; i < 14; i++) g.fx.add(on.x + rand(-20, 20), on.y, rand(-190, 190), rand(-300, -120), 0.8, rand(4, 9), pick(['#a4968a', '#655a52', '#3a332f']), 'conf', { g: 700, drag: 0.98 });
        g.fx.shake(6);
        audio.chestOpen();
      }
    }

    moveBoxes(h, dt);

    // 中身を決める
    if (!s.reel && s.reels.length) s.reel = s.reels.shift();
    const R = s.reel;
    if (R) {
      R.t += dt;
      if (!R.done) {
        const u = Math.min(1, R.t / NEST_SET.reel), pos = (R.list.length - 1) * (1 - (1 - u) ** 2.6);
        if (Math.floor(pos + 0.5) !== Math.floor(R.pos + 0.5)) audio.slotTick(Math.floor(pos) % 8);
        R.pos = pos;
        if (u >= 1) {
          R.done = true;
          R.t = 0;
          // 決まるまでの間に全部進化していたら、進化の代わりに強化 ×6
          if ((R.id === 'evo') && !canEvo(g)) R.id = 'up6';
          R.list[R.list.length - 1] = R.id;
          const L = ID[R.id], items = give(g, R.id);
          if (items.length) g.hooks.lootLines(g, items);
          g.fx.burst(p.x, p.y - 60, L.c, 14 + L.k * 14, 240 + L.k * 70, 0.7, 11);
          if (L.k >= 1) g.fx.ring(p.x, p.y, 12, 90 + L.k * 45, 0.45, L.c, 6);
          if (L.k === 0) audio.slotStop(2);
          else if (L.k === 1) audio.slotLine(1);
          else if (L.k === 2) audio.slotBig();
          else { audio.slotJackpot(); g.fx.confetti(p.x, p.y, 90, 520); g.fx.shake(12); }
        }
      } else if (R.t > (ID[R.id].k >= 2 ? 1.5 : 0.9)) s.reel = null;
    }
  },
  open(h, b) {
    const g = h.g, s = h.s, p = g.player;
    const left = Math.max(0, g.stageTime - g.time - s.skip), cost = Math.min(left, nestCost(s.opens));
    s.skip += cost;
    s.rate = Math.max(9, s.skip / NEST_SET.roll);
    s.opens++;
    const pool = LOOTS.filter((l) => l.id !== 'evo' || canEvo(g));
    s.reels.push(spin(weightedPick(pool, (l) => l.w).id));
    g.hooks.skipPop(Math.round(cost));
    g.fx.burst(b.x, b.y, '#ffe07a', 30, 360, 0.7, 13);
    for (let i = 0; i < 16; i++) g.fx.add(b.x, b.y - 8, rand(-160, 160), rand(-360, -160), 0.9, rand(5, 9), pick(['#ffd24a', '#fff0b0', '#f2a81e']), 'conf', { g: 640, drag: 0.98 });
    g.fx.shake(9);
    audio.chestOpen();
    audio.roar(Math.min(1, 0.45 + s.opens * 0.1));
    // 竜の影が横切る
    s.fly = { t: 0, T: 1.5, a: wing(), off: rand(-60, 60) };
    g.hooks.haptic();
  },
  xpMul: () => NEST_SET.xp,
  // 自動プレイ：NEST_BOT 個まで箱を開けに行く（計測では window.__nestBot で変える）
  avoid(h, p) {
    const s = h.s, g = h.g;
    if (g.duel || s.wait || s.opens + s.reels.length >= (window.__nestBot ?? NEST_BOT)) return null;
    let t = s.boxes[0], bd = Infinity;
    if (!t) for (const o of h.inView(p.x, p.y, h._bv || (h._bv = []))) { if (o.kind !== 'rub' || o.done) continue; const d = (o.x - p.x) ** 2 + (o.y - p.y) ** 2 - o.dig * 1e6; if (d < bd) { bd = d; t = o; } }
    if (!t) return null;
    const x = t.x1 !== undefined ? t.x1 : t.x, y = t.y1 !== undefined ? t.y1 : t.y, d = Math.hypot(x - p.x, y - p.y) || 1;
    if (t.kind && d < 30) return [0, 0];
    return [((x - p.x) / d) * 0.16, ((y - p.y) / d) * 0.16];
  },
  ground(h, ctx) {
    const g = h.g, p = g.player, s = h.s;
    if (s.fly) {
      const f = s.fly, k = f.t / f.T, L = g.viewW + 620, d = (k - 0.5) * L;
      drawShadow(ctx, g.stage.finalBoss, p.x + Math.cos(f.a) * d - Math.sin(f.a) * f.off, p.y + Math.sin(f.a) * d + Math.cos(f.a) * f.off, 430, f.a, 0.72);
    }
  },
  // 瓦礫と金貨の山は、自機の攻撃に埋もれないよう、攻撃の上・敵の下に描く
  warn(h, ctx) {
    const g = h.g, p = g.player, s = h.s, z = g.zoom * g.dpr;
    if (g.duel) return;
    for (const o of h.inView(p.x, p.y, h._v || (h._v = []))) {
      if (o.kind === 'heap') {
        if (o.done) continue;
        const c = heap(z, o.v);
        ctx.drawImage(c, o.x - c.half, o.y - c.half, c.half * 2, c.half * 2);
        const tw = (h.t * 0.7 + o.x * 0.013) % 1;
        if (tw < 0.22) { const q = Math.sin((tw / 0.22) * Math.PI) * 11; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(starSprite('#fff0b0'), o.x + 5 - q, o.y - 8 - q, q * 2, q * 2); ctx.globalCompositeOperation = 'source-over'; }
        continue;
      }
      const live = !o.done;
      if (live) {
        ctx.strokeStyle = s.dig === o ? 'rgba(255,214,110,0.85)' : 'rgba(255,214,110,0.5)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 8]);
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r, 0, TAU); ctx.stroke();
        ctx.setLineDash([]);
      }
      const st = o.done ? 2 : o.dig > 0.66 ? 2 : o.dig > 0.33 ? 1 : 0, c = rubble(z, o.v, st);
      const sh = s.dig === o ? Math.sin(h.t * 46) * 1.3 : 0;
      ctx.globalAlpha = live ? 1 : 0.5;
      ctx.drawImage(c, o.x - c.half + sh, o.y - c.half, c.half * 2, c.half * 2);
      ctx.globalAlpha = 1;
      if (live && o.dig > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.5 * o.dig;
        ctx.drawImage(softSprite('#ffb33a'), o.x - 74, o.y - 74, 148, 148);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.arc(o.x, o.y, o.r, -Math.PI / 2, -Math.PI / 2 + Math.min(1, o.dig) * TAU); ctx.stroke();
        ctx.strokeStyle = '#ffd24a'; ctx.lineWidth = 5; ctx.stroke();
      }
    }
  },
  overlay(h, ctx) {
    const g = h.g, s = h.s;
    // 金の宝箱（攻撃の光より上）
    for (const b of s.boxes) {
      const bob = b.land && b.take === undefined ? Math.sin(h.t * 5) * 2 : 0, y = b.y - (b.z || 0) + bob, spr = goldBox(g.zoom * g.dpr), ry = rays(g.zoom * g.dpr), L = spr.half * 2 * 1.15 * (b.take !== undefined ? 1 - 0.6 * Math.min(1, b.take / 1.5) : 1);
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 17, 24, 8, 0, 0, TAU); ctx.fill();
      ctx.save();
      ctx.translate(b.x, y);
      ctx.globalCompositeOperation = 'lighter';
      ctx.rotate(h.t * 0.6);
      ctx.drawImage(ry, -ry.half, -ry.half, ry.half * 2, ry.half * 2);
      ctx.restore();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.6;
      ctx.drawImage(softSprite('#ffb33a'), b.x - 58, y - 58, 116, 116);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(spr, b.x - L / 2, y - L / 2, L, L);
      if (b.take === undefined && b.land) label(ctx, `−${Math.round(Math.min(Math.max(0, g.stageTime - g.time - s.skip), nestCost(s.opens)))} 秒`, b.x, y - 38, 17, '#ff8a7a');
    }
  },
  // 中身のリール（自機の頭の上。数字に隠れないように、いちばん上に描く）
  top(h, ctx) {
    const p = h.g.player, R = h.s.reel;
    if (R) drawReel(ctx, R, p.x, p.y - 84, h.t);
    tutDraw(h, ctx);
  },
};
function label(ctx, str, x, y, size, color) {
  ctx.font = `700 ${size}px "Rajdhani", "IBM Plex Sans JP", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.textBaseline = 'alphabetic';
}
function drawReel(ctx, R, x, y, t) {
  const W = 138, H = 38, cut = 10, end = ID[R.id];
  const pop = R.done ? 1 + 0.22 * Math.max(0, 1 - R.t / 0.22) : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pop, pop);
  const box = () => { ctx.beginPath(); ctx.moveTo(-W / 2, -H / 2); ctx.lineTo(W / 2, -H / 2); ctx.lineTo(W / 2, H / 2 - cut); ctx.lineTo(W / 2 - cut, H / 2); ctx.lineTo(-W / 2, H / 2); ctx.closePath(); };
  box();
  ctx.fillStyle = 'rgba(8,8,12,0.9)';
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.font = '700 19px "Rajdhani", "IBM Plex Sans JP", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const pos = R.done ? R.list.length - 1 : R.pos, i0 = Math.floor(pos);
  if (R.done) { ctx.globalAlpha = 0.28; ctx.fillStyle = end.c; ctx.fillRect(-W / 2, -H / 2, W, H); ctx.globalAlpha = 1; }
  for (let i = i0 - 1; i <= i0 + 2; i++) {
    const L = ID[R.list[i]];
    if (!L) continue;
    ctx.fillStyle = L.id === 'jack' ? `hsl(${(t * 300) % 360},100%,72%)` : L.c;
    ctx.fillText(L.t, 0, (i - pos) * -30 + 1);
  }
  ctx.restore();
  box();
  ctx.lineWidth = R.done ? 2 : 1.2;
  ctx.strokeStyle = R.done ? (R.id === 'jack' ? `hsl(${(t * 300) % 360},100%,72%)` : end.c) : 'rgba(255,214,110,0.8)';
  ctx.stroke();
  ctx.restore();
  ctx.textBaseline = 'alphabetic';
}

export const G5 = { nest: NEST };
