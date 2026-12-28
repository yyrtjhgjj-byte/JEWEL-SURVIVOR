// ステージの仕掛け：第1章（水晶柱・溶岩・吹雪・暗闇）はここに、第2〜5章は hazards2〜5.js の部品に任せる
import { TAU, rand } from './util.js';
import { bakedArt, pillarSprite, softSprite, starSprite } from './render.js';
import { audio } from './audio.js';
import { warn } from './enemies.js';
import { CHUNK, hashRng } from './gimmick-kit.js';
import { G2 } from './hazards2.js';
import { G3 } from './hazards3.js';
import { G4 } from './hazards4.js';
import { G5 } from './hazards5.js';

// 章ごとのギミック（kind ごとに init・terrain・update・描画などを持つ）
const GIMMICKS = { ...G2, ...G3, ...G4, ...G5 };
// 最終ボスと戦っている間（「ボスから開始」は、始めから終わりまで。倒してからリザルトまでも）
const lastFight = (g) => g.bossOnly || g.won() || g.enemies.some((e) => e.alive && e.type === g.stage.finalBoss);
export class Hazards {
  constructor(g, stage) {
    this.g = g;
    this.kind = stage.hazard;
    this.chunks = new Map();
    this.near = [];
    this.t = 0;
    this.eruptT = 6;
    this.storm = false;
    this.stormT = 45; // 最初の吹雪まで
    this.snow = [];
    this.riftT = 30;
    this.rifts = [];
    this.lavaT = 0;
    // off ◆：最終ボス戦の間は、ボスにも自機にも効かない仕掛け（雑魚・経験値・コインにだけ効くもの）を出さない。show：その濃さ（1 → 0 と消える）
    this.off = !!g.bossOnly;
    this.show = this.off ? 0 : 1;
    this.gm = GIMMICKS[this.kind] || null;
    if (this.gm && this.gm.init) this.gm.init(this);
  }

  // ---------------------------------------------------------- 地形（チャンク単位）
  chunk(cx, cy) {
    const k = cx * 100003 + cy;
    let c = this.chunks.get(k);
    if (c) return c;
    c = [];
    const r = hashRng(cx, cy, this.kind === 'lava' ? 7 : 3);
    const ox = cx * CHUNK, oy = cy * CHUNK;
    if (this.gm) {
      if (this.gm.terrain) this.gm.terrain(this, r, ox, oy, c);
    } else if (this.kind === 'pillars') {
      const n = r() < 0.25 ? 0 : r() < 0.6 ? 1 : 2;
      for (let i = 0; i < n; i++) c.push({ x: ox + 40 + r() * (CHUNK - 80), y: oy + 40 + r() * (CHUNK - 80), r: 22 + r() * 22, seed: r() });
    } else if (this.kind === 'lava') {
      if (r() < 0.6) c.push({ x: ox + 70 + r() * (CHUNK - 140), y: oy + 70 + r() * (CHUNK - 140), r: 42 + r() * 36, seed: r() * TAU });
    }
    // 開始地点の近くには置かない
    for (let i = c.length - 1; i >= 0; i--) if (Math.hypot(c[i].x, c[i].y) < 130) c.splice(i, 1);
    this.chunks.set(k, c);
    return c;
  }

  // x,y の周囲 9 チャンクぶん
  around(x, y, out) {
    out.length = 0;
    const cx = Math.floor(x / CHUNK), cy = Math.floor(y / CHUNK);
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of this.chunk(cx + i, cy + j)) out.push(o);
    return out;
  }

  inView(x, y, out) {
    const g = this.g;
    out.length = 0;
    const x0 = Math.floor((x - g.viewW / 2 - 80) / CHUNK), x1 = Math.floor((x + g.viewW / 2 + 80) / CHUNK);
    const y0 = Math.floor((y - g.viewH / 2 - 80) / CHUNK), y1 = Math.floor((y + g.viewH / 2 + 80) / CHUNK);
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) for (const o of this.chunk(i, j)) out.push(o);
    return out;
  }

  // 柱から押し出す
  collide(obj, r) {
    if (this.gm) { if (this.gm.collide) this.gm.collide(this, obj, r); return; }
    if (this.kind !== 'pillars') return;
    const list = this.around(obj.x, obj.y, this._c || (this._c = []));
    for (const o of list) {
      const dx = obj.x - o.x, dy = obj.y - o.y;
      const rr = o.r + r;
      const d2 = dx * dx + dy * dy;
      if (d2 < rr * rr) {
        const d = Math.sqrt(d2) || 0.01;
        obj.x = o.x + (dx / d) * rr;
        obj.y = o.y + (dy / d) * rr;
      }
    }
  }

  blocks(x, y) {
    if (this.gm) return this.gm.blocks ? this.gm.blocks(this, x, y) : false;
    if (this.kind !== 'pillars') return false;
    const list = this.around(x, y, this._b || (this._b = []));
    for (const o of list) if ((x - o.x) ** 2 + (y - o.y) ** 2 < o.r * o.r) return true;
    return false;
  }

  // (x, y) から角度 a へ伸びる長さ len の線が、最初に柱に当たるまでの長さ（ボスのレーザーを柱で遮る）
  rayCut(x, y, a, len) {
    if (this.gm) return this.gm.rayCut ? this.gm.rayCut(this, x, y, a, len) : len;
    if (this.kind !== 'pillars') return len;
    const ax = Math.cos(a), ay = Math.sin(a);
    const ex = x + ax * len, ey = y + ay * len;
    const x0 = Math.floor((Math.min(x, ex) - 50) / CHUNK), x1 = Math.floor((Math.max(x, ex) + 50) / CHUNK);
    const y0 = Math.floor((Math.min(y, ey) - 50) / CHUNK), y1 = Math.floor((Math.max(y, ey) + 50) / CHUNK);
    let best = len;
    for (let i = x0; i <= x1; i++) for (let j = y0; j <= y1; j++) {
      for (const o of this.chunk(i, j)) {
        if ((o.x - x) ** 2 + (o.y - y) ** 2 < o.r * o.r) continue; // 柱の中から撃つ場合（ボスは柱をすり抜ける）は遮らない
        const t = (o.x - x) * ax + (o.y - y) * ay;
        if (t < 0 || t - o.r > best) continue;
        const cx = x + ax * t - o.x, cy = y + ay * t - o.y;
        const d2 = cx * cx + cy * cy;
        if (d2 >= o.r * o.r) continue;
        best = Math.min(best, Math.max(0, t - Math.sqrt(o.r * o.r - d2)));
      }
    }
    return best;
  }

  // 画面の時計に足す秒数（お通しの竜：箱を開けると残り時間が飛ぶ）
  skip(dt) {
    return this.gm && this.gm.skip ? this.gm.skip(this, dt) : 0;
  }

  // 経験値への補正
  xpMul() {
    if (this.gm) return this.gm.xpMul ? this.gm.xpMul(this) : 1;
    return 1;
  }

  // 与ダメージへの補正（舞の輪）
  dmgMul() {
    if (this.gm) return this.gm.dmgMul ? this.gm.dmgMul(this) : 1;
    return 1;
  }

  // 移動速度への補正
  speedMul() {
    if (this.gm) return this.gm.speedMul ? this.gm.speedMul(this) : 1;
    return this.kind === 'blizzard' && this.storm ? 0.72 : 1;
  }

  // 攻撃の速さへの補正（武器の時間の進み）
  fireMul() {
    return this.gm && this.gm.fireMul ? this.gm.fireMul(this) : 1;
  }

  // 雑魚の出現の数とペースへの補正
  spawnMul() {
    return this.gm && this.gm.spawnMul ? this.gm.spawnMul(this) : 1;
  }

  // 雑魚を倒したとき（発酵のステージの腐敗の沼など）
  onKill(e) {
    if (this.gm && this.gm.onKill) this.gm.onKill(this, e);
  }

  // 自動プレイ（テスト）がギミックを避ける向き [x, y]。なければ null
  botAvoid(p) {
    return this.gm && this.gm.avoid ? this.gm.avoid(this, p) : null;
  }

  // ---------------------------------------------------------- 更新
  update(dt) {
    const g = this.g, p = g.player;
    this.t += dt;
    this.off = lastFight(g);
    this.show = Math.max(0, Math.min(1, this.show + (this.off ? -dt : dt)));
    if (this.gm) { this.gm.update(this, dt); return; }
    if (this.kind === 'pillars') {
      this.collide(p, p.r);
      // 敵も柱を避ける（押し出し）
      for (const e of g.enemies) if (e.alive && !e.prop && !e.boss && !e.segment && g.inView(e, 120)) this.collide(e, e.r * 0.8);
      // 敵弾は柱で止まる
      for (const b of g.ebullets) if (this.blocks(b.x, b.y)) { b.life = 0; g.fx.burst(b.x, b.y, '#8ff0ff', 3, 80, 0.25, 6); }
    } else if (this.kind === 'lava') {
      // 時間停止中は、溶岩のダメージも噴火の予告も止める（止まっている間に予告がたまって、解除直後にまとめて噴火しないように）
      if (g.timeStopT > 0) return;
      this.lavaT -= dt;
      const list = this.around(p.x, p.y, this._c || (this._c = []));
      let inLava = false;
      for (const o of list) if ((p.x - o.x) ** 2 + (p.y - o.y) ** 2 < (o.r - 4) ** 2) inLava = true;
      if (inLava && this.lavaT <= 0) {
        this.lavaT = 0.4;
        g.hurtPlayer(12 * g.stageDmg, { ignoreIT: true, silent: true }); // 溶岩（敵の攻撃力と合わせて 2 倍）
        g.fx.burst(p.x, p.y, '#ff6a3d', 4, 120, 0.3, 8);
      }
      // 噴火
      this.eruptT -= dt;
      if (this.eruptT <= 0) {
        this.eruptT = g.progress() > 300 ? 3.8 : 5;
        const n = g.progress() > 300 ? 4 : 3;
        for (let i = 0; i < n; i++) {
          const x = p.x + (i ? rand(-150, 150) : p.dirX * (p.moving ? 60 : 0));
          const y = p.y + (i ? rand(-150, 150) : p.dirY * (p.moving ? 60 : 0));
          warn(g, x, y, 55, 1.3, '#ff6a3d', (g2) => {
            g2.fx.burst(x, y, '#ff8a3d', 16, 260, 0.6, 14);
            g2.fx.ring(x, y, 8, 60, 0.35, '#ffb84a', 6);
            g2.fx.shake(3);
            audio.bomb(false, 2); // 噴火の音は同時に 2 つまで
            if (Math.hypot(g2.player.x - x, g2.player.y - y) < 55 + g2.player.r) g2.hurtPlayer(32 * g2.stageDmg); // 噴火（2 倍）
            g2.aoe(x, y, 55, 300 * g2.hpScale(), null, { kb: 150 });
          });
        }
      }
    } else if (this.kind === 'blizzard') {
      this.stormT -= dt;
      if (this.stormT <= 0) {
        this.storm = !this.storm;
        this.stormT = this.storm ? 14 : 38;
        if (this.storm) {
          this.wind = rand(TAU);
          g.sideBanner('BLIZZARD', 'item', '吹雪');
          audio.whoosh();
        }
      }
      if (this.storm) {
        p.x += Math.cos(this.wind) * 28 * dt;
        p.y += Math.sin(this.wind) * 28 * dt;
        // 雪（画面に対する割合の座標。フレームレートによらず同じ速さで流れるよう、ここで動かす）
        while (this.snow.length < 90) this.snow.push({ x: Math.random(), y: Math.random(), s: rand(1, 3), v: rand(0.3, 0.8) });
        const wx = Math.cos(this.wind), wy = Math.sin(this.wind);
        for (const f of this.snow) {
          f.x += (wx * 0.6 + 0.05) * f.v * 3 * dt;
          f.y += (wy * 0.6 + 0.4) * f.v * 3 * dt;
          if (f.x > 1.05) f.x -= 1.1; if (f.x < -0.05) f.x += 1.1;
          if (f.y > 1.05) f.y -= 1.1; if (f.y < -0.05) f.y += 1.1;
        }
      }
    } else if (this.kind === 'darkness') {
      if (g.timeStopT > 0) return; // 時間停止中は裂け目も止まる（敵が湧かない）
      this.riftT -= dt;
      if (this.riftT <= 0) {
        this.riftT = g.progress() > 360 ? 18 : 25;
        const a = rand(TAU);
        this.rifts.push({ x: p.x + Math.cos(a) * 230, y: p.y + Math.sin(a) * 230, t: 0, T: 6, n: 0 });
        g.sideBanner('RIFT', 'swarm', '裂け目が開いた');
      }
      for (const r of this.rifts) {
        r.t += dt;
        if (r.n < Math.floor(r.t / 0.9) && r.t < r.T - 0.5 && !g.won()) {
          r.n++;
          for (let i = 0; i < 2; i++) g.spawnEnemy('phantom', r.x + rand(-20, 20), r.y + rand(-20, 20));
        }
      }
      this.rifts = this.rifts.filter((r) => r.t < r.T);
    }
  }

  // ---------------------------------------------------------- 描画（地面）
  drawGround(ctx) {
    const g = this.g, p = g.player;
    if (this.gm) { if (this.gm.ground) this.gm.ground(this, ctx); return; }
    if (this.kind === 'lava') {
      const list = this.inView(p.x, p.y, this._v || (this._v = []));
      for (const o of list) {
        // 暗い縁 → 橙の芯
        const grd = ctx.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r);
        grd.addColorStop(0, '#ffb84a');
        grd.addColorStop(0.45, '#ff5a1f');
        grd.addColorStop(0.85, '#8a1a08');
        grd.addColorStop(1, 'rgba(40,5,0,0.9)');
        ctx.fillStyle = grd;
        ctx.beginPath();
        for (let i = 0; i <= 16; i++) {
          const a = (i / 16) * TAU;
          const rr = o.r * (0.9 + 0.1 * Math.sin(a * 3 + o.seed + g.clock * 0.8));
          i ? ctx.lineTo(o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr) : ctx.moveTo(o.x + Math.cos(a) * rr, o.y + Math.sin(a) * rr);
        }
        ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.25 + 0.1 * Math.sin(g.clock * 3 + o.seed);
        const s = o.r * 1.6;
        ctx.drawImage(softSprite('#ff6a3d'), o.x - s, o.y - s, s * 2, s * 2);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        if (Math.random() < 0.05) g.fx.add(o.x + rand(-o.r, o.r) * 0.6, o.y + rand(-o.r, o.r) * 0.6, 0, -40, 0.8, 6, '#ffb84a', 'star');
      }
    }
    if (this.kind === 'darkness') {
      for (const r of this.rifts) {
        const k = Math.min(1, r.t / 0.5) * Math.min(1, (r.T - r.t) / 0.5);
        ctx.save();
        ctx.translate(r.x, r.y);
        ctx.rotate(g.clock * 2);
        ctx.globalAlpha = k;
        const z = g.zoom * g.dpr, c = bakedArt('rift', 36 + 26 / z, z, (x, blur) => {
          x.strokeStyle = '#e05cff';
          x.lineWidth = 2;
          x.shadowColor = '#e05cff';
          x.shadowBlur = 16 * blur;
          x.beginPath();
          x.ellipse(0, 0, 34, 12, 0, 0, TAU);
          x.stroke();
          x.fillStyle = '#000';
          x.fill();
        });
        ctx.drawImage(c, -c.half, -c.half, c.half * 2, c.half * 2);
        ctx.restore();
        ctx.globalAlpha = 1;
      }
    }
  }

  // 柱など（敵と同じ高さ）
  drawObjects(ctx) {
    if (this.gm) { if (this.gm.objects) this.gm.objects(this, ctx); return; }
    if (this.kind !== 'pillars') return;
    const p = this.g.player;
    const list = this.inView(p.x, p.y, this._v || (this._v = []));
    for (const o of list) {
      const spr = pillarSprite(Math.round(o.r / 4) * 4, Math.floor(o.seed * 4));
      const L = spr.logical;
      ctx.drawImage(spr, o.x - L / 2, o.y - L * 0.62, L, L);
    }
  }

  // ギミックの予告（自機の攻撃の上・敵の下）
  drawWarns(ctx) {
    if (this.gm && this.gm.warn) this.gm.warn(this, ctx);
  }

  // ---------------------------------------------------------- 画面全体（ワールド座標）
  drawOverlay(ctx) {
    const g = this.g, p = g.player;
    if (this.gm) { if (this.gm.overlay) this.gm.overlay(this, ctx); return; }
    if (this.kind === 'darkness') {
      const R = g.feverT > 0 ? 260 : 225;
      const grd = ctx.createRadialGradient(p.x, p.y, R * 0.45, p.x, p.y, R);
      grd.addColorStop(0, 'rgba(2,1,6,0)');
      grd.addColorStop(0.7, 'rgba(2,1,6,0.5)');
      grd.addColorStop(1, 'rgba(2,1,6,0.82)');
      ctx.fillStyle = grd;
      const L = p.x - g.viewW, T = p.y - g.viewH;
      ctx.fillRect(L, T, g.viewW * 2, g.viewH * 2);
      // 闇の中でも 敵の目だけは光る
      ctx.fillStyle = 'rgba(255,70,140,0.75)';
      for (const e of g.enemies) {
        if (!e.alive || e.prop || e.segment || !g.inView(e, 20)) continue;
        const s = Math.max(1.2, e.r * 0.09);
        ctx.fillRect(e.x - e.r * 0.3 - s, e.y - e.r * 0.1 - s / 2, s * 2, s);
        ctx.fillRect(e.x + e.r * 0.3 - s, e.y - e.r * 0.1 - s / 2, s * 2, s);
      }
      // 裂け目は暗闇越しにも見える
      ctx.globalCompositeOperation = 'lighter';
      for (const r of this.rifts) ctx.drawImage(starSprite('#e05cff'), r.x - 40, r.y - 40, 80, 80);
      // 強敵の気配
      for (const e of g.enemies) {
        if (!e.alive || !(e.boss || e.elite)) continue;
        ctx.globalAlpha = 0.5;
        ctx.drawImage(starSprite(e.boss ? '#ff3ddc' : '#ffd24a'), e.x - e.r * 1.5, e.y - e.r * 1.5, e.r * 3, e.r * 3);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  // 画面座標
  drawScreen(ctx, CW, CH, dpr) {
    if (this.gm) { if (this.gm.screen) this.gm.screen(this, ctx, CW, CH, dpr); return; }
    if (this.kind !== 'blizzard') return;
    const g = this.g;
    const k = this.storm ? Math.min(1, (14 - this.stormT) / 1.5, this.stormT / 1.5) : 0;
    if (k <= 0.01) return;
    // 霧
    const grd = ctx.createRadialGradient(CW / 2, CH / 2, Math.min(CW, CH) * 0.15, CW / 2, CH / 2, Math.max(CW, CH) * 0.6);
    grd.addColorStop(0, 'rgba(220,235,255,0)');
    grd.addColorStop(1, `rgba(220,235,255,${0.55 * k})`);
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, CW, CH);
    // 雪（動きは update で進める）
    const wx = Math.cos(this.wind), wy = Math.sin(this.wind);
    ctx.strokeStyle = `rgba(240,248,255,${0.8 * k})`;
    for (const f of this.snow) {
      ctx.lineWidth = f.s * dpr;
      ctx.beginPath();
      ctx.moveTo(f.x * CW, f.y * CH);
      ctx.lineTo(f.x * CW - wx * 10 * f.s * dpr, f.y * CH - (wy + 0.6) * 10 * f.s * dpr);
      ctx.stroke();
    }
    void g;
  }
}
