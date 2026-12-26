// =====================================================================
//  ぶきの うごき
// =====================================================================
import { WEAPONS, WEAPON_IDS, MAX_WEAPONS, PHILOS, AREA_CAP, SHOT_VMAX, SHOT_V, CD_MIN, RUBY_EVO_CD, RUBY_EVO_MIN, areaEff } from './data.js';
import { TAU, rand, randi, chance, ease } from './util.js';
import { starSprite, dolphinSprite } from './render.js';
import { audio } from './audio.js';
import { K } from './red.js';
import { drawOrbs, shatter, drawAura, drawWave, drawSlash, drawRift, drawClovers, drawFire, drawBeams, drawFullMoonAt, drawAmeShot, drawQuartz } from './shot-art.js';

// 弾の絵は shot（kind：形、id：色、half：見た目の半径）で指定し、shot-art.js の drawShot が描く。half は範囲が育ちすぎても大きくしすぎない（当たり判定の r とは別）

// 賢者の石の威力の倍率（lv：石のレベル）。ふつうは 4 枠ぶんまで（PHILOS.dmg）、全ウェポンを持つ CHAOS では同じ割合で全ウェポンぶん
export const stoneMul = (g, lv) => PHILOS.dmg[Math.min(lv, PHILOS.dmg.length) - 1] * (g.chaos || (g.train && g.train.chaos) ? WEAPON_IDS.length / MAX_WEAPONS : 1);

// w.of：賢者の石が変化しているウェポン（philos.js の Form）。石の倍率を掛ける
export function weaponStats(g, w) {
  const def = WEAPONS[w.id];
  const s = { ...def.base };
  for (let i = 0; i < w.level - 1 && i < def.levels.length; i++) {
    const d = def.levels[i];
    for (const k in d) if (k !== 't') s[k] = (s[k] || 0) + d[k];
  }
  const P = g.stats;
  const lb = w.lb || {}; // リミットブレイク
  const st = w.of ? { dmg: stoneMul(g, w.level), area: PHILOS.area, dur: PHILOS.dur } : { dmg: 1, area: 1, dur: 1 };
  const out = {
    dmg: s.dmg * P.might * (def.dmgMul || 1) * (w.evolved ? def.evo.mul || 1 : 1 + (def.lowBoost || 0) * Math.max(0, 8 - w.level) / 7) * (1 + (lb.dmg || 0)) * st.dmg,
    cd: Math.max(CD_MIN, s.cd * P.cooldown * (1 - (lb.cd || 0))),
    // 進化して CD を使わなくなったウェポンでも、クールダウン短縮を手数に乗せるための倍率（短縮なしで 1）
    cdk: Math.max(0.1, P.cooldown * (1 - (lb.cd || 0))),
    // 工房・チャーム・リミットブレイクで増えた弾数（ウェポン自身のレベルの分は含まない）
    extra: 0,
    amount: (s.amount || 0) + P.amount + (lb.amount || 0) + (g.hasArt && g.hasArt('crown') && (w.of || w).id === g.startWeapon ? 3 : 0), // 秘宝「職人の王冠」
    speed: (s.speed || 1) * P.speed * (1 + (lb.speed || 0)),
    // 全体の攻撃範囲とリミットブレイクを掛けた値にも上限をかける（武器ごとのレベルアップの範囲は別）
    // 伸びの分には係数 AREA_K を掛ける（areaEff）。武器ごとの係数 areaMul は最後に掛ける。対戦だけの範囲（duel.reach。赤い竜）は、上限にも攻撃力への変換にも入らない別枠
    area: areaEff((s.area || 1) * Math.min(AREA_CAP, P.area * (1 + (lb.area || 0)) * st.area)) * (def.areaMul || 1) * ((g.duel && g.duel.reach) || 1),
    pierce: s.pierce || 0,
    duration: (s.duration || 0) * P.duration * (1 + (lb.dur || 0)) * st.dur,
    life: (s.life || 1) * P.duration * (1 + (lb.dur || 0)) * st.dur,
    knock: s.knock || 1,
    bounce: s.bounce || 0,
    charm: s.charm || 0,
  };
  out.extra = out.amount - (s.amount || 0);
  return out;
}

// 射撃を すこしずつ ずらして「ダダダッ」とうつ
function burst(w, n, gap, fn) {
  w.bq = (w.bq || []);
  for (let i = 0; i < n; i++) w.bq.push({ t: i * gap, i, fn });
}
export function runBurst(w, dt) {
  if (!w.bq || !w.bq.length) return;
  for (const b of w.bq) b.t -= dt;
  // 「0 以下」ではなく「0 より大きくない」で見る（数でない値が先頭に入ると、そこで詰まって後ろの弾がずっと出なくなる）
  while (w.bq.length && !(w.bq[0].t > 0)) {
    const b = w.bq.shift();
    b.fn(b.i);
  }
}

function aimAt(g, x, y, i) {
  const targets = g.nearestEnemies(x, y, 5, 700);
  if (targets.length) {
    const e = targets[i % targets.length];
    return Math.atan2(e.y - y, e.x - x);
  }
  return Math.atan2(g.player.dirY, g.player.dirX);
}

function segDist2(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((px - ax) * dx + (py - ay) * dy) / l2;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const cx = ax + dx * t - px, cy = ay + dy * t - py;
  return cx * cx + cy * cy;
}

const Q = []; // 使いまわしの クエリ配列

// 同じ敵に続けて当たる間隔を、石や光線 1 つごとに数えるときの名前（毎回つくると重いので先に並べておく）
const KEYS = {};
const hitKey = (id, k) => (KEYS[id] || (KEYS[id] = Array.from({ length: 64 }, (_, i) => id + i)))[k & 63];
// 「もう当てた敵か」を覚えるときの体：胴の長いボス（ワーム・ウロボロス）は、どの節に当てても頭 1 つとして数える。胸・腹・前足に的が分かれた竜（赤い竜。limb は胸）も 1 つ
export const bodyOf = (e) => (e.segment && e.parent) || e.limb || e;
// ひとかたまりの攻撃（爆発・波・畑）は、的が分かれた竜の、いちばん近い所 1 つにだけ当てる（広いほど何重にも当たるのを防ぐ）。Q は grid.query が返した敵
export function oneLimb(g, Q, x, y) {
  if (!g.boss || !g.boss.limb) return Q;
  let k = -1, bd = 0, n = 0;
  for (const e of Q) {
    if (!e.limb) { Q[n++] = e; continue; }
    const d = Math.hypot(e.x - x, e.y - y) - e.r;
    if (k < 0) { k = n; Q[n++] = e; bd = d; } else if (d < bd) { Q[k] = e; bd = d; }
  }
  Q.length = n;
  return Q;
}
// 当たってよければ次の時刻を入れて true。コマの端数は次に持ち越す（間隔が短いとき、コマの切り上げで手数が減らないように）
function hitReady(g, e, key, iv) {
  e = bodyOf(e);
  const t = e.hitT[key] || 0;
  if (t > g.clock) return false;
  e.hitT[key] = (g.clock - t < 1 / 30 ? t : g.clock) + iv;
  return true;
}

// 進化後の伸び：ダイヤモンドの列の数と 1 秒あたりの破片の数の上限、増えた弾数 1 つごとのエンジェライトの威力とペクトライトの着水の波
const DIA_ARMS = 5, DIA_RATE = 66, ANGEL_AMT = 0.25, WAVE_AMT = 0.1;

// トルマリンが当てた敵へ戻るときに使う跳ね返りの回数と、そのときのダメージの倍率
const TOUR_BACK = 4, TOUR_BACK_DMG = 0.4;

export const LOGIC = {
  // ------------------------------------------------------------- ルビー
  ruby: {
    update(g, w, s, dt) {
      runBurst(w, dt);
      w.t -= dt;
      if (w.t > 0) return;
      const evo = w.evolved;
      w.t = evo ? Math.max(RUBY_EVO_MIN, s.cd * RUBY_EVO_CD) : s.cd;
      const n = s.amount + (evo ? 1 : 0);
      const p = g.player;
      burst(w, n, evo ? 0.03 : 0.07, (i) => {
        let a = aimAt(g, p.x, p.y, i);
        if (evo) a += (i - (n - 1) / 2) * 0.12;
        const spd = SHOT_V.ruby * s.speed * (evo ? 1.15 : 1);
        const pinch = evo && p.hp < p.maxHp * 0.5 ? 2 : 1;
        g.addProj({
          x: p.x, y: p.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
          r: 7 * s.area * (evo ? 1.3 : 1), dmg: s.dmg * pinch * (evo ? 1.5 : 1), pierce: s.pierce + (evo ? 2 : 0),
          life: s.life, wid: 'ruby', explode: evo ? 48 * s.area : 0, knock: 90,
          shot: { kind: 'bolt', id: 'ruby', half: 13 * Math.min(2, s.area) * (evo ? 1.2 : 1), fire: evo },
        });
        audio.shoot();
      });
    },
  },

  // ------------------------------------------------------------- サファイア
  sapphire: {
    update(g, w, s, dt) {
      const evo = w.evolved;
      w.ang = (w.ang || 0) + dt * 3.2 * s.speed;
      if (evo) {
        w.on = true;
        w.scale = Math.min(1, (w.scale || 0) + dt * 3);
      } else {
        w.t -= dt;
        if (w.t <= 0) {
          w.on = !w.on;
          w.t = w.on ? Math.max(1, s.duration) : s.cd;
          if (w.on) { audio.whoosh(); w.scale = 0; }
        }
        w.scale = w.on ? Math.min(1, (w.scale || 0) + dt * 5) : Math.max(0, (w.scale || 0) - dt * 5);
      }
      if (!w.on && !(w.scale > 0)) return;
      const p = g.player;
      const orbs = this.orbs(w, s, p);
      // ともだちも たまを うって てつだう
      w.st = (w.st || 0) - dt;
      if (w.on && w.st <= 0) {
        // 進化後は、内側の蒼玉が全部撃つ
        w.st = 1.6 * g.stats.cooldown;
        for (let k = 0; k < (evo ? s.amount : Math.min(orbs.length, 3)); k++) {
          const o = orbs[k];
          const e = g.nearestEnemies(o.x, o.y, 1, 320)[0];
          if (!e) break;
          const a = Math.atan2(e.y - o.y, e.x - o.x);
          const spd = SHOT_V.sapphire * s.speed;
          g.addProj({
            x: o.x, y: o.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 6 * s.area, dmg: s.dmg * (evo ? 1 : 0.7), pierce: 0,
            life: 0.9, wid: 'sapphire', knock: 40,
            shot: { kind: 'bolt', id: 'sapphire', half: 9 * Math.min(2, s.area) },
          });
        }
        audio.shoot();
      }
      const hitR = 13 * s.area * (evo ? 1.3 : 1);
      const dmg = s.dmg * (evo ? 1.5 : 1);
      for (let k = 0; k < orbs.length; k++) {
        const o = orbs[k];
        g.grid.query(o.x, o.y, hitR + 30, Q);
        for (const e of Q) {
          if (!e.alive) continue;
          const rr = hitR + e.r;
          const dx = e.x - o.x, dy = e.y - o.y;
          if (dx * dx + dy * dy > rr * rr) continue;
          // 進化前は全部の蒼玉あわせて、進化後は蒼玉 1 つごとに 0.45 秒に 1 回（弾数がそのまま手数になる）
          if (!hitReady(g, e, evo ? hitKey('sapphire', k) : 'sapphire', 0.45)) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y) || 1;
          g.damage(e, dmg, { wid: 'sapphire', kx: (e.x - p.x) / d, ky: (e.y - p.y) / d, kb: 120 });
          shatter(g.fx, 'sapphire', e.x - dx * 0.5, e.y - dy * 0.5, o.a + o.d * Math.PI / 2, 2, 190, 4.5);
        }
      }
    },
    orbs(w, s, p) {
      const out = [];
      const sc = ease.outBack(Math.min(1, w.scale || 0));
      // こきゅうするように ひろがったり ちぢんだり
      const breathe = 1 + 0.55 * Math.sin((w.ang || 0) * 0.55);
      const R = 62 * s.area * sc * breathe;
      const n = s.amount;
      for (let k = 0; k < n; k++) {
        const a = w.ang + (k / n) * TAU;
        out.push({ x: p.x + Math.cos(a) * R, y: p.y + Math.sin(a) * R, a, R, d: 1 });
      }
      if (w.evolved) {
        const R2 = 62 * s.area * sc * 1.9;
        for (let k = 0; k < n; k++) {
          const a = -w.ang * 0.8 + (k / n) * TAU;
          out.push({ x: p.x + Math.cos(a) * R2, y: p.y + Math.sin(a) * R2, a, R: R2, d: -1 });
        }
      }
      return out;
    },
    draw(g, w, s, ctx) {
      if (!(w.scale > 0)) return;
      const p = g.player;
      const orbs = this.orbs(w, s, p);
      // 見た目の大きさは範囲 2 倍ぶんまで（当たり判定はそのまま）。範囲が大きいとオーブ 1 つずつが巨大な絵になり、
      // 数が多いと描画が重くなって古い iPhone で落ちる原因になっていた
      const size = 22 * Math.min(2, s.area) * (w.evolved ? 1.25 : 1);
      drawOrbs(ctx, p, orbs, s.amount, size / 2 * 1.08, g.clock, Math.min(1, w.scale), g.fx.ultra);
    },
  },

  // ------------------------------------------------------------- ガーネット
  garnet: {
    update(g, w, s, dt) {
      runBurst(w, dt);
      const p = g.player;
      if (w.evolved) {
        w.t -= dt;
        while (w.t <= 0) {
          w.t += Math.max(0.12, 0.42 / (1 + s.amount * 0.25)) * g.stats.cooldown;
          const a = rand(TAU), d = rand(30, 250);
          const tx = p.x + Math.cos(a) * d, ty = p.y + Math.sin(a) * d;
          g.addProj({
            x: tx, y: ty - 340, tx, ty, fall: 0.38, ft: 0, r: 0, dmg: 0, life: 1, wid: 'garnet',
            shot: { kind: 'heart', id: 'garnet', half: 14 * Math.min(1.7, s.area) },
            land: (g2, pr) => {
              g2.aoe(pr.tx, pr.ty, 56 * s.area, s.dmg * 1.9, 'garnet', { heal: 0.5, kb: 80 });
              shatter(g2.fx, 'garnet', pr.tx, pr.ty, -Math.PI / 2, 7, 230, 6, Math.PI, 3);
              g2.fx.ring(pr.tx, pr.ty, 8, 52 * s.area, 0.3, K('#ff9cc6'), 4);
            },
          });
        }
        return;
      }
      w.t -= dt;
      if (w.t > 0) return;
      w.t = s.cd;
      burst(w, s.amount, 0.09, () => {
        const vx = rand(-170, 170) + p.face * 40;
        g.addProj({
          x: p.x, y: p.y, vx, vy: -rand(430, 530) * Math.min(2, Math.sqrt(s.speed)), gravity: 900,
          r: 12 * s.area, dmg: s.dmg, pierce: s.pierce, life: 2.4, wid: 'garnet',
          heal: 0.4, knock: 60,
          shot: { kind: 'heart', id: 'garnet', half: 12.5 * Math.min(2.2, s.area), y0: p.y },
        });
        audio.whoosh();
      });
    },
  },

  // ------------------------------------------------------------- ラブラドライト
  labradorite: {
    update(g, w, s, dt) {
      runBurst(w, dt);
      w.t -= dt;
      if (w.t > 0) return;
      w.t = s.cd;
      const evo = w.evolved;
      const n = s.amount + (evo ? 1 : 0);
      burst(w, n, 0.1, () => {
        const e = g.randomEnemyInView();
        if (!e) return;
        this.strike(g, s, e, evo);
      });
    },
    strike(g, s, e, evo) {
      const R = 38 * s.area;
      g.fx.bolt(e.x + rand(-40, 40), e.y - 420, e.x, e.y, K('#7fe8ff'), 0.25, 5);
      g.fx.ring(e.x, e.y, 6, R * 1.3, 0.3, K('#bff6ff'), 5);
      g.fx.burst(e.x, e.y, K('#9ff0ff'), 8, 200, 0.4, 10);
      g.fx.shake(2);
      audio.thunder();
      const x = e.x, y = e.y;
      g.aoe(x, y, R, s.dmg, 'labradorite', { kb: 40 });
      if (evo) {
        // れんさ カミナリ
        let cx = x, cy = y;
        const hit = new Set([bodyOf(e)]);
        let dmg = s.dmg;
        for (let k = 0; k < 6; k++) {
          const nx = g.nearestEnemies(cx, cy, 1, 190, hit)[0];
          if (!nx) break;
          hit.add(bodyOf(nx));
          dmg *= 0.88;
          g.fx.bolt(cx, cy, nx.x, nx.y, K('#c9a4ff'), 0.25, 3.5);
          g.fx.burst(nx.x, nx.y, K('#d8c4ff'), 5, 150, 0.35, 8);
          g.damage(nx, dmg, { wid: 'labradorite' });
          cx = nx.x; cy = nx.y;
        }
      }
    },
  },

  // ------------------------------------------------------------- オパール
  opal: {
    update(g, w, s, dt) {
      const evo = w.evolved;
      w.ang = (w.ang || 0) + dt * 2.4 * s.speed;
      if (evo) {
        w.on = true;
        w.scale = Math.min(1, (w.scale || 0) + dt * 3);
      } else {
        w.t -= dt;
        if (w.t <= 0) {
          w.on = !w.on;
          w.t = w.on ? Math.max(0.8, s.duration) : s.cd;
          if (w.on) { audio.miracle(); w.scale = 0; }
        }
        w.scale = w.on ? Math.min(1, (w.scale || 0) + dt * 4) : Math.max(0, (w.scale || 0) - dt * 4);
      }
      if (!(w.scale > 0.1)) return;
      const p = g.player;
      const L = 175 * s.area * w.scale;
      const W = 12 * s.area;
      const n = s.amount + (evo ? 1 : 0);
      const mir = (evo ? 0.18 : 0.05) * g.stats.luck;
      // 進化後は、クールダウン短縮の半分だけ当たる間隔が縮む（光線の数も手数になるので、全部乗せると伸びすぎる）
      const iv = evo ? 0.1 + 0.1 * s.cdk : 0.2;
      g.grid.query(p.x, p.y, L + 30, Q);
      for (let k = 0; k < n; k++) {
        const a = w.ang + (k / n) * TAU;
        const bx = p.x + Math.cos(a) * L, by = p.y + Math.sin(a) * L;
        for (const e of Q) {
          if (!e.alive) continue;
          const rr = W + e.r;
          if (segDist2(e.x, e.y, p.x, p.y, bx, by) > rr * rr) continue;
          // 進化前は光線が何本でも共通、進化後は光線 1 本ごとに数える（弾数がそのまま手数になる）
          if (!hitReady(g, e, evo ? hitKey('opal', k) : 'opal', iv)) continue;
          const miracle = chance(mir);
          g.damage(e, s.dmg * (miracle ? 10 : 1), { wid: 'opal', miracle, kb: 20, kx: Math.cos(a + 1.57), ky: Math.sin(a + 1.57) });
        }
      }
    },
    draw(g, w, s, ctx) {
      if (!(w.scale > 0.05)) return;
      const p = g.player;
      const L = 175 * s.area * w.scale;
      const W = 12 * s.area * (0.93 + 0.07 * Math.sin(g.clock * 30));
      const n = s.amount + (w.evolved ? 1 : 0);
      drawBeams(ctx, p, w.ang, n, L, W, g.clock, g.fx.lite || g.fx.ultra);
      if (Math.random() < 0.15 * n) {
        const a = w.ang + (randi(0, n - 1) / n) * TAU;
        g.fx.add(p.x + Math.cos(a) * L, p.y + Math.sin(a) * L, rand(-40, 40), rand(-40, 40), 0.35, 6, K('rainbow'), 'star');
      }
    },
  },

  // ------------------------------------------------------------- コハク
  amber: {
    update(g, w, s, dt) {
      runBurst(w, dt);
      w.t -= dt;
      if (w.t > 0) return;
      const evo = w.evolved;
      w.t = evo ? s.cd * 0.75 : s.cd;
      const n = s.amount + (evo ? 2 : 0);
      const p = g.player;
      burst(w, n, 0.06, () => {
        const e = g.randomEnemyNear(p.x, p.y, 380);
        let tx, ty;
        if (e) { tx = e.x + rand(-10, 10); ty = e.y + rand(-10, 10); }
        else { const a = rand(TAU), d = rand(60, 250); tx = p.x + Math.cos(a) * d; ty = p.y + Math.sin(a) * d; }
        g.addProj({
          x: tx, y: ty - 360, tx, ty, fall: 0.4, ft: 0, r: 0, dmg: 0, life: 1, wid: 'amber',
          shot: { kind: 'coin', half: 17 * Math.sqrt(s.area) },
          land: (g2, pr) => {
            const R = 44 * s.area;
            const hit = g2.aoe(pr.tx, pr.ty, R, s.dmg, 'amber', { kb: 60 });
            g2.fx.burst(pr.tx, pr.ty, K('#ffd24a'), 4, 180, 0.4, 9);
            shatter(g2.fx, 'amber', pr.tx, pr.ty, -Math.PI / 2, 5, 230, 5, 2.4);
            g2.fx.ring(pr.tx, pr.ty, 6, R, 0.28, K('#ffe07a'), 5);
            audio.coinDrop();
            if (evo && hit && chance(0.025 * g2.stats.luck)) g2.jackpot(pr.tx, pr.ty);
          },
        });
      });
    },
  },

  // ------------------------------------------------------------- エンジェライト
  angelite: {
    update(g, w, s, dt) {
      const evo = w.evolved;
      const p = g.player;
      // ピンチ（HP 30% 未満）の保険：オーラが 1.5 倍に広がり、回復が 3 倍になる（ユーザーの指定）
      const pinch = p.hp < p.maxHp * 0.3;
      if (pinch && !w.pinch) {
        g.fx.ring(p.x, p.y, 20, 62 * s.area * 2.2, 0.5, K('#ffb3d1'), 6);
        g.fx.text(p.x, p.y - 34, 'SANCTUARY', { color: K('#ffd6e6'), size: 14, stroke: 'rgba(0,0,0,0.7)', life: 1 });
      }
      w.pinch = pinch;
      const R = 62 * s.area * (evo ? 1.5 : 1) * (pinch ? 1.5 : 1);
      w.R = R;
      // 毎秒の回復量：Lv1 1 〜 Lv8 2.75、進化後は 5 で、増えた弾数 1 つごとに +1（ピンチのときは 3 倍）
      g.heal((evo ? 5 + s.extra : 0.75 + w.level * 0.25) * (pinch ? 3 : 1) * dt, true);
      w.t -= dt;
      if (w.t > 0) {
        if (evo) {
          g.grid.query(p.x, p.y, R + 30, Q);
          for (const e of Q) if (e.alive && !e.boss && Math.hypot(e.x - p.x, e.y - p.y) < R + e.r) { e.slowT = 0.2; e.slowMul = 0.55; }
        }
        return;
      }
      w.t = s.cd;
      w.pulse = 1;
      // 進化後は、増えた弾数 1 つごとに威力が上がる
      const dmg = s.dmg * (evo ? 1 + ANGEL_AMT * s.extra : 1);
      g.grid.query(p.x, p.y, R + 30, Q);
      for (const e of oneLimb(g, Q, p.x, p.y)) {
        if (!e.alive) continue;
        const d = Math.hypot(e.x - p.x, e.y - p.y);
        if (d > R + e.r) continue;
        if (evo && !e.boss && !e.prop && e.hp < e.maxHp * 0.18) {
          g.fx.text(e.x, e.y - 14, 'PURIFY', { color: K('#fff6c9'), size: 12, stroke: 'rgba(0,0,0,0.7)', life: 0.6 });
          g.damage(e, e.hp + 1, { wid: 'angelite', silent: true });
          continue;
        }
        g.damage(e, dmg, { wid: 'angelite', kx: (e.x - p.x) / (d || 1), ky: (e.y - p.y) / (d || 1), kb: 50 * s.knock });
      }
    },
    draw(g, w, s, ctx) {
      const p = g.player;
      const R = w.R || 60;
      w.pulse = Math.max(0, (w.pulse || 0) - 0.06);
      const rr = R * (1 + (w.pulse || 0) * 0.06);
      // ピンチのときは薔薇色、進化後は金色の羽根
      const col = w.pinch ? 'angeliteP' : w.evolved ? 'angeliteE' : 'angelite';
      drawAura(ctx, p, rr, col, g.clock);
      if (Math.random() < 0.12 && !g.fx.ultra) {
        const a = rand(TAU), d = rr * Math.sqrt(rand(0.05, 0.9));
        g.fx.add(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, rand(-14, 14), -46, rand(0.9, 1.4), rand(5, 7.5), col, 'feather', { drag: 0.985, vr: rand(-1.6, 1.6) });
      }
    },
  },

  // ------------------------------------------------------------- ダイヤ
  diamond: {
    update(g, w, s, dt) {
      const p = g.player;
      if (w.evolved) {
        w.t -= dt;
        w.ang = (w.ang || 0) + dt * 5;
        // 増えた弾数の分だけ列が増える。画面の破片が増えすぎないよう、列と 1 秒あたりの数に上限があり、超えた分は威力に回す
        const n = 2 + s.extra, arms = Math.min(n, DIA_ARMS), want = 0.13 * s.cdk, iv = Math.max(want, arms / DIA_RATE);
        const mul = (n / arms) * (iv / want);
        while (w.t <= 0) {
          w.t += iv;
          for (let k = 0; k < arms; k++) this.shard(g, s, p, w.ang + (k / arms) * TAU, true, mul);
          audio.shoot();
        }
        return;
      }
      w.t -= dt;
      if (w.t > 0) return;
      w.t = s.cd;
      const n = s.amount;
      const off = rand(TAU);
      for (let k = 0; k < n; k++) this.shard(g, s, p, off + (k / n) * TAU, false);
      g.fx.ring(p.x, p.y, 5, 40, 0.25, K('#e6fbff'), 3);
      audio.crit();
    },
    shard(g, s, p, a, evo, mul = 1) {
      const spd = SHOT_V.diamond * s.speed;
      g.addProj({
        x: p.x, y: p.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 7 * s.area, dmg: s.dmg * (evo ? 1.7 : 1) * mul,
        pierce: s.pierce + (evo ? 1 : 0), life: s.life * (evo ? 1.4 : 1), wid: 'diamond',
        shot: { kind: 'dart', id: 'diamond', half: 11 * Math.min(2, s.area) }, forceCrit: evo, knock: 50,
      });
    },
  },

  // ------------------------------------------------------------- エメラルド
  emerald: {
    update(g, w, s, dt) {
      runBurst(w, dt);
      w.t -= dt;
      if (w.t > 0) return;
      w.t = s.cd;
      const evo = w.evolved;
      const p = g.player;
      burst(w, s.amount, 0.12, () => {
        const e = g.randomEnemyNear(p.x, p.y, 260);
        let x, y;
        if (e) { x = e.x; y = e.y; } else { const a = rand(TAU), d = rand(40, 160); x = p.x + Math.cos(a) * d; y = p.y + Math.sin(a) * d; }
        const R = 48 * s.area * (evo ? 1.5 : 1);
        g.addArea({
          x, y, r: R, life: s.duration * (evo ? 1.3 : 1), tick: 0.35, dmg: s.dmg * (evo ? 1.3 : 1), wid: 'emerald',
          slow: evo ? 0.65 : 0, clover: evo, kind: 'clover', seed: rand(TAU),
        });
        g.fx.burst(x, y, K('#5dffb0'), 8, 120, 0.5, 10);
      });
    },
  },

  // ------------------------------------------------------------- ロードクロサイト
  rhodochrosite: {
    update(g, w, s, dt) {
      const evo = w.evolved;
      const p = g.player;
      if (evo) w.on = true;
      else {
        w.t -= dt;
        if (w.t <= 0) {
          w.on = !w.on;
          w.t = w.on ? Math.max(0.5, s.duration) : s.cd;
        }
      }
      if (!w.on) return;
      w.ft = (w.ft || 0) - dt;
      // 炎はすべて前方（進行方向）へ。弾数が増えると扇が広がり、進化すると途切れず噴き出して射程が伸びる
      const base = Math.atan2(p.dirY, p.dirX);
      const n = Math.max(1, s.amount) + (evo ? 1 : 0);
      // 低レベル時は射程を補正（Lv1 で +60%、Lv8 で補正なし）。進化後は射程 1.5 倍
      const reach = evo ? 1.5 : 1 + 0.6 * Math.max(0, 8 - w.level) / 7;
      if (evo) {
        // 炎の先に燃え続ける火だまりを残す
        w.trail = (w.trail || 0) - dt;
        if (w.trail <= 0) {
          w.trail = 0.22;
          const d = 270 * s.speed * 0.4 * s.area * reach * 0.8;
          g.addArea({ x: p.x + Math.cos(base) * d, y: p.y + Math.sin(base) * d, r: 30 * s.area, life: 1.6, tick: 0.3, dmg: s.dmg * 0.8, wid: 'rhodochrosite', kind: 'fire' });
        }
      }
      while (w.ft <= 0) {
        w.ft += 0.085;
        const dirs = [];
        for (let k = 0; k < n; k++) dirs.push(base + (k - (n - 1) / 2) * 0.24);
        for (const a0 of dirs) {
          const a = a0 + rand(-0.28, 0.28);
          const spd = 270 * s.speed * rand(0.85, 1.15);
          g.addProj({
            x: p.x + Math.cos(a) * 10, y: p.y + Math.sin(a) * 10, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
            r: 12 * s.area, dmg: s.dmg * 1.6 * (evo ? 1.2 : 1), pierce: 99, life: 0.4 * s.area * reach, wid: 'rhodochrosite', flame: true, knock: 20,
            petal: chance(0.22) ? rand(TAU) : 0,
            fa: n > 1 ? 1.25 / n + 0.2 : 1, // 炎が重なって白飛びしないよう、本数が多いほど 1 本ずつを薄く
            grow: 1.8,
          });
        }
      }
    },
  },

  // ------------------------------------------------------------- カイヤナイト
  kyanite: {
    update(g, w, s, dt) {
      runBurst(w, dt);
      w.t -= dt;
      if (w.t > 0) return;
      w.t = s.cd;
      const p = g.player;
      // HP の高い順に別々の敵を狙う。ただし先頭の 1/4 に届かない弱い敵には分けない（槍が多いとボスの取り巻きへ散らばるため）。
      // 眠っていて攻撃が効かない敵は狙わない。胴の長いボスは頭を狙い、頭が遠くて胴だけが届くときは胴を狙う
      const near = g.strongestEnemies(p.x, p.y, s.amount + 8, 480).filter((e) => !e.asleep), heads = near.filter((e) => !e.segment);
      const cand = heads.length ? heads : near.slice(0, 1);
      const targets = cand.filter((e) => e.hp >= cand[0].hp * 0.25).slice(0, s.amount);
      burst(w, s.amount, 0.12, (i) => {
        let a;
        const e = targets[i % Math.max(1, targets.length)];
        if (e && e.alive) a = Math.atan2(e.y - p.y, e.x - p.x);
        else a = Math.atan2(p.dirY, p.dirX) + rand(-0.3, 0.3);
        this.lance(g, s, p.x, p.y, a, 1, w.evolved);
        audio.whoosh();
      });
    },
    lance(g, s, x, y, a, mul, split, hit) {
      const spd = SHOT_V.kyanite * s.speed;
      g.addProj({
        hit: hit ? new Set(hit) : undefined, // 分裂した槍が元の敵に当たり直さないように
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 12 * s.area * (mul < 1 ? 0.7 : 1), dmg: s.dmg * mul, pierce: 999,
        life: 1.3, wid: 'kyanite',
        shot: { kind: 'blade', id: 'kyanite', half: 27 * Math.min(1.8, s.area) * (mul < 1 ? 0.62 : 1) }, knock: 220,
        onHit: split ? (g2, pr, e) => {
          if (pr.split) return;
          pr.split = true;
          for (let k = 0; k < 4; k++) this.lance(g2, s, e.x, e.y, a + (k / 4) * TAU + 0.4, 0.75, false, [bodyOf(e)]);
          g2.fx.ring(e.x, e.y, 5, 60, 0.3, K('#9fb8ff'), 5);
        } : null,
      });
    },
  },

  // ------------------------------------------------------------- アクアマリン
  aquamarine: {
    update(g, w, s, dt) {
      runBurst(w, dt);
      w.waves = w.waves || [];
      const evo = w.evolved;
      const p = g.player;
      w.t -= dt;
      if (w.t <= 0) {
        w.t = s.cd;
        const n = s.amount + (evo ? 1 : 0);
        burst(w, n, 0.25, () => {
          w.waves.push({ t: 0, T: 0.6, R: 135 * s.area * (evo ? 1.4 : 1), hit: new Set() });
          audio.splash();
        });
      }
      for (const wv of w.waves) {
        wv.t += dt;
        const r = wv.R * ease.outCubic(Math.min(1, wv.t / wv.T));
        wv.r = r;
        g.grid.query(p.x, p.y, r + 40, Q);
        for (const e of Q) {
          if (!e.alive || wv.hit.has(bodyOf(e))) continue;
          const d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d > r + e.r) continue;
          wv.hit.add(bodyOf(e));
          g.damage(e, s.dmg, { wid: 'aquamarine', kx: (e.x - p.x) / (d || 1), ky: (e.y - p.y) / (d || 1), kb: 160 * s.knock });
          if (evo && !bodyOf(e).boss && e.ai !== 'thief') e.frozenT = 1.2;
        }
        if (Math.random() < 0.6) {
          const a = rand(TAU);
          g.fx.add(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 0, -30, 0.5, 6, K('#b8fffb'), 'dot');
        }
      }
      w.waves = w.waves.filter((wv) => wv.t < wv.T + 0.15);
    },
    draw(g, w, s, ctx) {
      if (!w.waves) return;
      const p = g.player;
      for (const wv of w.waves) {
        const t = Math.min(1, wv.t / (wv.T + 0.15));
        drawWave(ctx, p, wv.r || 1, Math.min(1, (1 - t) * 1.25), w.evolved, wv.R * 7 + wv.t * 0.7);
      }
      ctx.globalAlpha = 1;
    },
  },

  // ------------------------------------------------------------- アレキサンドライト
  alexandrite: {
    update(g, w, s, dt) {
      runBurst(w, dt);
      w.t -= dt;
      if (w.t > 0) return;
      w.t = s.cd;
      const evo = w.evolved;
      w.red = !w.red;
      const red = w.red;
      const p = g.player;
      const n = s.amount + (evo ? 2 : 0);
      burst(w, n, 0.08, (i) => {
        const a = aimAt(g, p.x, p.y, i) + rand(-0.9, 0.9);
        const spd = SHOT_V.alexandrite * s.speed;
        const green = evo || !red, boom = evo || red;
        g.addProj({
          x: p.x, y: p.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 8 * s.area,
          dmg: s.dmg, pierce: green ? s.pierce + 1 : 0, life: s.life, wid: 'alexandrite',
          shot: { kind: 'gem', id: evo ? 'alexB' : red ? 'alexR' : 'alexG', half: 9.5 * Math.min(2, s.area) }, explode: boom ? 42 * s.area : 0, knock: 60,
          homing: evo ? 7 : 4.5, spd,
        });
        audio.shoot();
      });
    },
  },

  // ------------------------------------------------------------- トルマリン
  tourmaline: {
    update(g, w, s, dt) {
      runBurst(w, dt);
      w.t -= dt;
      if (w.t > 0) return;
      w.t = s.cd;
      const evo = w.evolved;
      const p = g.player;
      burst(w, s.amount, 0.12, (i) => {
        const a = aimAt(g, p.x, p.y, i);
        this.bolt(g, s, p.x, p.y, a, s.bounce + (evo ? 8 : 0), evo, s.dmg);
        audio.shoot();
      });
    },
    bolt(g, s, x, y, a, bounces, evo, dmg, hit) {
      const spd = Math.min(SHOT_VMAX, SHOT_V.tourmaline * s.speed);
      g.addProj({
        hit: hit ? new Set(hit) : undefined,
        x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 7 * s.area, dmg, pierce: 999, life: 1.2,
        wid: 'tourmaline', shot: { kind: 'stick', id: 'tourP', half: 13 * Math.min(2, s.area) },
        knock: 40, bounces,
        onHit: (g2, pr, e) => {
          if (pr.bounces <= 0) { pr.life = 0; return; }
          const nx = g2.nearestEnemies(e.x, e.y, 1, 230, pr.hit)[0];
          if (!nx) { this.back(g2, pr, e, spd, dmg); return; }
          pr.bounces--;
          pr.dmg = dmg;
          g2.fx.bolt(e.x, e.y, nx.x, nx.y, pr.bounces % 2 ? K('#ff8fbf') : K('#8fffc0'), 0.18, 2.5);
          const d = Math.hypot(nx.x - e.x, nx.y - e.y) || 1;
          pr.x = e.x; pr.y = e.y;
          pr.vx = ((nx.x - e.x) / d) * spd;
          pr.vy = ((nx.y - e.y) / d) * spd;
          pr.life = Math.max(pr.life, 0.6);
          if (evo && pr.bounces > 2 && chance(0.3)) {
            const a2 = Math.atan2(pr.vy, pr.vx) + rand(-1.2, 1.2);
            this.bolt(g2, s, e.x, e.y, a2, pr.bounces - 3, false, pr.dmg * 0.8, pr.hit);
          }
        },
      });
    },
    // まだ当てていない敵が近くにいないとき：残りの回数を使って、もう当てた敵へ戻る（近くにほかの敵がいればそちら、1 体だけなら同じ敵）
    back(g, pr, e, spd, dmg) {
      pr.hit.clear();
      pr.hit.add(bodyOf(e));
      const o = g.nearestEnemies(e.x, e.y, 1, 230, pr.hit)[0], t = o || (e.alive ? e : null);
      if (!t || pr.bounces < TOUR_BACK) { pr.life = 0; return; }
      pr.bounces -= TOUR_BACK;
      pr.dmg = dmg * TOUR_BACK_DMG;
      // 同じ敵へ戻るときは、いったん外へ弾けてから折り返す
      const a = rand(TAU), far = e.r + 62;
      const x = o ? e.x : e.x + Math.cos(a) * far, y = o ? e.y : e.y + Math.sin(a) * far;
      if (!o) pr.hit.clear();
      g.fx.bolt(e.x, e.y, o ? o.x : x, o ? o.y : y, pr.bounces % 2 ? K('#ff8fbf') : K('#8fffc0'), 0.18, 2.5);
      const d = Math.hypot(t.x - x, t.y - y) || 1;
      pr.x = x; pr.y = y;
      pr.vx = ((t.x - x) / d) * spd;
      pr.vy = ((t.y - y) / d) * spd;
      pr.life = Math.max(pr.life, 0.6);
    },
  },

  // ------------------------------------------------------------- ムーンストーン
  moonstone: {
    update(g, w, s, dt) {
      runBurst(w, dt);
      const p = g.player;
      const evo = w.evolved;
      if (evo) {
        // 周回する満月（1 つ。威力と魅了の確率は以前の 2 つ分）
        w.ang = (w.ang || 0) + dt * 2.2;
        const R = 105 * s.area;
        const Q2 = this._q || (this._q = []);
        const x = p.x + Math.cos(w.ang) * R, y = p.y + Math.sin(w.ang) * R;
        const hitR = 22 * s.area;
        // 検索の半径は当たり判定（満月の半径＋敵の半径）に合わせる（範囲が広いと、固定の半径では端の敵を取りこぼしていた）
        g.grid.query(x, y, hitR + 30, Q2);
        for (const e of Q2) {
          if (!e.alive || (e.x - x) ** 2 + (e.y - y) ** 2 > (hitR + e.r) ** 2) continue;
          if (!hitReady(g, e, 'moon', 0.4)) continue;
          g.damage(e, s.dmg, { wid: 'moonstone', kb: 60 });
          if (e.alive && !e.boss && !e.segment && e.ai !== 'thief' && !e.charmT && chance(s.charm * 2.4)) this.charm(g, e, 4, true);
        }
      }
      w.t -= dt;
      if (w.t > 0) return;
      w.t = s.cd;
      burst(w, s.amount, 0.15, (i) => {
        const a = aimAt(g, p.x, p.y, i) + (i ? rand(-0.5, 0.5) : 0);
        g.addProj({
          x: p.x, y: p.y, vx: Math.cos(a) * SHOT_V.moonstone * s.speed, vy: Math.sin(a) * SHOT_V.moonstone * s.speed, r: 14 * s.area, dmg: s.dmg,
          pierce: 999, life: 3, wid: 'moonstone', shot: { kind: 'moon', id: 'moonstone', half: 15 * Math.min(2.2, s.area) }, spin: 12,
          boomerang: { out: true, range: 210 * s.area, dist: 0 }, knock: 70,
          onHit: (g2, pr, e) => {
            if (e.alive && !e.boss && !e.segment && e.ai !== 'thief' && !e.charmT && chance(s.charm * (evo ? 1.3 : 1))) this.charm(g2, e, evo ? 4 : 3, evo);
          },
        });
        audio.whoosh();
      });
    },
    charm(g, e, T, boom) {
      e.charmT = T;
      e.charmBoom = boom;
      g.charmed = (g.charmed || 0) + 1;
      g.fx.text(e.x, e.y - e.r - 8, 'CHARM', { size: 12, color: K('#ffb3e6'), life: 0.6 });
      g.fx.burst(e.x, e.y, K('#ffb3e6'), 6, 100, 0.4, 9);
    },
    draw(g, w, s, ctx) {
      if (!w.evolved || w.out) return;
      const R = 105 * s.area;
      drawFullMoonAt(ctx, g.player, R, w.ang || 0, 19 * Math.min(2.4, s.area), g.fx.lite || g.fx.ultra);
    },
  },
};

// ------------------------------------------------------------- オブシディアン
// 間近の敵を扇状に薙ぎ払う（進化後は全周＋斬った跡に闇の裂け目）
const OBS_ARC = 1.25; // 扇の半分の角度
// 進化後の 1 振りで残る裂け目の数の上限。裂け目は周りの敵にも当たるので、斬った敵の数だけ残すと群れで火力が敵の数の 2 乗に伸びる
const RIFT_MAX = 2;
LOGIC.obsidian = {
  update(g, w, s, dt) {
    runBurst(w, dt);
    if (w.slashes) { for (const sl of w.slashes) sl.t += dt; w.slashes = w.slashes.filter((sl) => sl.t < 0.22); }
    w.t -= dt;
    if (w.t > 0) return;
    w.t = s.cd;
    const evo = w.evolved;
    const p = g.player;
    const R = 92 * s.area * (evo ? 1.25 : 1);
    burst(w, s.amount, 0.13, (i) => {
      // 近い敵から順に狙う（敵が 1 体なら同じ敵を何度も斬る）。振る向きは交互
      const a = aimAt(g, p.x, p.y, i);
      (w.slashes || (w.slashes = [])).push({ a, t: 0, R, full: evo, dir: i % 2 ? -1 : 1 });
      const rifts = [];
      g.grid.query(p.x, p.y, R + 40, Q);
      for (const e of oneLimb(g, Q, p.x, p.y)) {
        if (!e.alive) continue;
        const dx = e.x - p.x, dy = e.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d > R + e.r) continue;
        if (!evo) {
          let da = Math.atan2(dy, dx) - a;
          da = Math.atan2(Math.sin(da), Math.cos(da));
          if (Math.abs(da) > OBS_ARC + e.r / d) continue;
        }
        g.damage(e, s.dmg, { wid: 'obsidian', kx: dx / d, ky: dy / d, kb: 30 * s.knock });
        shatter(g.fx, 'obsidian', e.x, e.y, Math.atan2(dy, dx), 2, 240, 5);
        // 裂け目を残す候補（ボスを優先、ほかは偏らないように無作為）
        if (evo && !e.prop && chance(0.35)) rifts.push({ x: e.x, y: e.y, k: e.boss ? 2 : Math.random() });
      }
      if (rifts.length > RIFT_MAX) rifts.sort((m, n) => n.k - m.k).length = RIFT_MAX;
      for (const c of rifts) g.addArea({ x: c.x, y: c.y, r: 26 * s.area, life: 1.2, tick: 0.3, dmg: s.dmg * 0.126, wid: 'obsidian', kind: 'rift', seed: rand(TAU) });
      audio.whoosh();
    });
  },
  draw(g, w, s, ctx) {
    if (!w.slashes) return;
    for (const sl of w.slashes) drawSlash(ctx, g.player, sl, sl.full ? Math.PI : OBS_ARC, sl.t / 0.22);
  },
};

// ------------------------------------------------------------- ペクトライト
// イルカは自機のまわりを泳ぎ、間隔ごとに近くの敵へ跳びかかる（跳ぶ道筋の敵に当たる）。当たった敵からしずくが飛び散り、拾うと回復
// 進化後はイルカが 2 頭増え、跳ぶ間隔が縮み、着水の波で周りの敵にも当たる
const DEW_CAP = 30;
LOGIC.pectolite = {
  update(g, w, s, dt) {
    runBurst(w, dt);
    const evo = w.evolved;
    const p = g.player;
    const dol = w.dol || (w.dol = []);
    // 賢者の石がほかのウェポンに変わったあと（w.out）は、残りのイルカが着水するまで増やさない
    const n = w.out ? dol.length : s.amount + (evo ? 2 : 0);
    while (dol.length < n) dol.push({ x: p.x, y: p.y, vx: 0, vy: 0, h: 0, dir: 0, leap: null });
    if (dol.length > n) dol.length = n;
    w.ang = (w.ang || 0) + dt * 1.6;
    w.dewT = (w.dewT || 0) - dt;
    const R = 58 * s.area, hitR = 15 * s.area;
    for (let k = 0; k < n; k++) {
      const d = dol[k], L = d.leap;
      if (L) {
        L.u = Math.min(1, L.u + dt / L.T);
        const ox = d.x, oy = d.y;
        d.x = L.sx + (L.ex - L.sx) * L.u;
        d.y = L.sy + (L.ey - L.sy) * L.u;
        d.h = Math.sin(Math.PI * L.u) * L.H;
        // 跳ぶ道筋の敵に当たる（1 回のジャンプで同じ敵には 1 度だけ）
        g.grid.query(d.x, d.y, hitR + 40, Q);
        for (const e of Q) {
          if (!e.alive || L.hit.includes(bodyOf(e))) continue;
          if (segDist2(e.x, e.y, ox, oy, d.x, d.y) > (hitR + e.r) ** 2) continue;
          L.hit.push(bodyOf(e));
          // しずくはダメージが通ったときだけ（眠りや無敵の敵からは出ない）
          if (g.damage(e, s.dmg, { wid: 'pectolite', kx: L.dx, ky: L.dy, kb: 50 * s.knock }) > 0) this.dew(g, w, e.x, e.y);
        }
        if (L.u >= 1) {
          d.leap = null;
          d.h = 0;
          d.vx = L.dx * 120;
          d.vy = L.dy * 120;
          g.fx.ring(d.x, d.y, 6, 30 * s.area * (evo ? 1.6 : 1), 0.35, K('#9fe6ff'), 3);
          g.fx.burst(d.x, d.y, K('#bff1ff'), evo ? 8 : 5, 120, 0.4, 7);
          if (evo) g.aoe(d.x, d.y, 48 * s.area, s.dmg * (0.6 + WAVE_AMT * s.extra), 'pectolite', { kb: 60 });
          audio.splash();
        }
        continue;
      }
      // 泳ぐ：自機のまわりの持ち場へ、ばねのようになめらかに寄っていく
      const a = w.ang + (k / n) * TAU;
      const tx = p.x + Math.cos(a) * R, ty = p.y + Math.sin(a) * R * 0.8;
      d.vx += ((tx - d.x) * 9 - d.vx * 4.5) * dt;
      d.vy += ((ty - d.y) * 9 - d.vy * 4.5) * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.vx * d.vx + d.vy * d.vy > 25) d.dir = Math.atan2(d.vy, d.vx);
    }
    w.t -= dt;
    if (w.t > 0) return;
    w.t = s.cd * (evo ? 0.7 : 1);
    // 跳ぶ：泳いでいるイルカが、近い敵から順に 1 頭ずつ狙う（少しずつずらして跳ぶ）
    // 画面の中の敵だけを狙う（画面の外へ跳ぶと、イルカもしずくも見えなくなる）。眠っていて攻撃が効かない敵も外す。
    // 探す前に外す（近い順に取ってから外すと、横の画面の外の敵で枠が埋まり、画面の中の敵を狙えなくなる）
    const free = dol.filter((d) => !d.leap).length;
    const skip = { has: (e) => e.asleep || !g.inView(e, -16) };
    const near = (n) => g.nearestEnemies(p.x, p.y, n, 260, skip);
    if (!near(1)[0]) { w.t = 0.2; return; }
    // イルカが多いほど、続けて跳ぶ間を詰める（全部が跳び終わる前に次の番が来て、跳べないイルカが出ないように）
    burst(w, free, Math.min(0.1, w.t / Math.max(1, free)), (i) => {
      const d = w.dol.find((x) => !x.leap);
      const targets = near(free);
      if (!d || !targets.length) return;
      const e = targets[i % targets.length];
      let dx = e.x - d.x, dy = e.y - d.y;
      const D0 = Math.hypot(dx, dy) || 1;
      dx /= D0;
      dy /= D0;
      // 敵を通り越した先まで跳ぶ
      const ex = e.x + dx * 50 * s.area, ey = e.y + dy * 50 * s.area;
      const D = Math.hypot(ex - d.x, ey - d.y);
      d.leap = { sx: d.x, sy: d.y, ex, ey, dx, dy, u: 0, T: Math.min(0.7, Math.max(0.25, D / (600 * s.speed))), H: 18 + D * 0.12, hit: [] };
      audio.whoosh();
    });
  },
  // しずく：当たった敵からときどき飛び散る（出る間隔と盤面の数に上限）
  dew(g, w, x, y) {
    const evo = w.evolved;
    if (w.dewT > 0 || !chance(evo ? 0.6 : 0.5)) return;
    // 上限に届いていたら、いちばん古いしずく（置き去りにしたもの。吸い寄せ中のものは除く）を消して新しく出す
    let c = 0, old = null;
    for (const pk of g.pickups) if (pk.kind === 'dew') { c++; if (!pk.vac && !old) old = pk; }
    if (c >= DEW_CAP) {
      if (!old) return;
      g.pickups.splice(g.pickups.indexOf(old), 1);
    }
    w.dewT = evo ? 0.14 : 0.18;
    g.dropPickup('dew', x, y, evo ? 1.8 : 0.7 + w.level * 0.09);
  },
  draw(g, w, s, ctx) {
    if (!w.dol) return;
    const spr = dolphinSprite();
    const L0 = spr.logical * Math.min(1.5, Math.sqrt(s.area)) * (w.evolved ? 1.1 : 1);
    const glow = starSprite(K('#6fd6ff'));
    for (const d of w.dol) {
      const L = d.leap;
      // 跳んでいるときは影、泳いでいるときは波紋
      ctx.globalAlpha = L ? 0.3 : 0.4;
      ctx.beginPath();
      if (L) {
        ctx.fillStyle = K('#04141f');
        ctx.ellipse(d.x, d.y + 6, 14 * (1 - d.h / (L.H * 2.5)), 5, 0, 0, TAU);
        ctx.fill();
      } else {
        ctx.strokeStyle = K('#9fe6ff');
        ctx.lineWidth = 1.5;
        ctx.ellipse(d.x, d.y + 5, 16 + Math.sin(g.clock * 6 + d.x * 0.05) * 2, 5, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      let ang = d.dir;
      if (L) {
        // 画面の上での動きの向き（放物線に沿って頭を上げ下げする）
        const D = Math.hypot(L.ex - L.sx, L.ey - L.sy);
        ang = Math.atan2((L.ey - L.sy) - Math.PI * Math.cos(Math.PI * L.u) * L.H, L.ex - L.sx || D * 1e-3);
        ctx.globalCompositeOperation = 'lighter';
        ctx.drawImage(glow, d.x - L0 * 0.6, d.y - d.h - L0 * 0.6, L0 * 1.2, L0 * 1.2);
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.save();
      ctx.translate(d.x, d.y - d.h);
      ctx.rotate(ang);
      if (Math.cos(ang) < 0) ctx.scale(1, -1);
      ctx.drawImage(spr, -L0 / 2, -L0 / 2, L0, L0);
      ctx.restore();
      if (L && Math.random() < 0.3) g.fx.add(d.x, d.y - d.h, rand(-30, 30), rand(-10, 30), 0.4, 5, K('#bff1ff'), 'star');
    }
  },
};

// ------------------------------------------------------------- アメジスト
// ボス（いなければ HP の高い敵）を狙い続け、結晶を撃ち込む（途中の敵には当たらない）。
// 刺さった結晶が敵に育ち、一定の数で砕けて大ダメージ。進化後は少ない数で砕け、欠片が周りの敵へ飛び散る
const AME_NEED = 5, AME_NEED_EVO = 4;
const pickAme = (g, p) => g.strongestEnemies(p.x, p.y, 4, 480).find((e) => !e.asleep) || null;
LOGIC.amethyst = {
  update(g, w, s, dt) {
    runBurst(w, dt);
    const evo = w.evolved;
    const p = g.player;
    const shots = w.shots || (w.shots = []);
    let keep = 0;
    for (const sh of shots) {
      sh.life -= dt;
      if (!sh.tgt.alive) {
        // 狙った敵が先に倒れたら、今の狙い（それも倒れていれば選び直した狙い）へ向け直す
        if (!w.tgt || !w.tgt.alive) w.tgt = pickAme(g, p);
        if (!w.tgt) continue;
        sh.tgt = w.tgt;
      }
      const e = sh.tgt;
      const dx = e.x - sh.x, dy = e.y - sh.y, d = Math.hypot(dx, dy) || 1;
      const step = Math.min(SHOT_VMAX, SHOT_V.amethyst * s.speed) * dt;
      sh.a = Math.atan2(dy, dx);
      if (d <= step + e.r * 0.6) {
        this.strike(g, w, s, e, dx / d, dy / d);
        continue;
      }
      if (sh.life <= 0) continue;
      sh.x += (dx / d) * step;
      sh.y += (dy / d) * step;
      shots[keep++] = sh;
    }
    shots.length = keep;
    if (w.marked) w.marked = w.marked.filter((e) => e.alive && e.amCr > 0);
    w.t -= dt;
    if (w.t > 0) return;
    // 狙いは倒れるか遠く離れるまで変えない（眠っていて攻撃が効かない敵は外す。胴を狙うのは頭が遠い間だけなので、毎回選び直す）
    const far = (e) => (e.x - p.x) ** 2 + (e.y - p.y) ** 2 > 520 * 520;
    if (!w.tgt || !w.tgt.alive || far(w.tgt) || w.tgt.asleep || w.tgt.segment) w.tgt = pickAme(g, p);
    if (!w.tgt) { w.t = 0.2; return; }
    w.t = s.cd * (evo ? 0.85 : 1);
    burst(w, s.amount, 0.08, () => {
      if (!w.tgt || !w.tgt.alive) return;
      const a = Math.atan2(w.tgt.y - p.y, w.tgt.x - p.x) + rand(-0.5, 0.5);
      w.shots.push({ x: p.x + Math.cos(a) * 14, y: p.y + Math.sin(a) * 14, a, tgt: w.tgt, life: 1.6 });
      audio.shoot();
    });
  },
  // 結晶が刺さる：ダメージを与え、敵に結晶を 1 つ育てる。決まった数で砕ける
  strike(g, w, s, e, kx, ky) {
    const evo = w.evolved;
    // ダメージが通らない間（形態変化などの無敵）は結晶を育てない（砕けても大ダメージが入らないため）
    const dealt = g.damage(e, s.dmg, { wid: 'amethyst', kx, ky, kb: 15 });
    if (!e.alive || !(dealt > 0)) return;
    e.amCr = (e.amCr || 0) + 1;
    e.amT = g.clock;
    (w.marked || (w.marked = [])).includes(e) || w.marked.push(e);
    if (e.amCr < (evo ? AME_NEED_EVO : AME_NEED)) return;
    e.amCr = 0;
    g.fx.ring(e.x, e.y, e.r, e.r + 46 * s.area, 0.35, K('#c79bff'), 5);
    g.fx.burst(e.x, e.y, K('#b980ff'), 6, 220, 0.5, 10);
    shatter(g.fx, 'amethyst', e.x, e.y, 0, 14, 300, 8, Math.PI);
    g.fx.text(e.x, e.y - e.r - 12, 'SHATTER', { color: K('#e4ccff'), size: 13, stroke: 'rgba(0,0,0,0.7)', life: 0.7 });
    g.damage(e, s.dmg * (evo ? 10 : 9), { wid: 'amethyst', kx, ky, kb: 60 });
    g.aoe(e.x, e.y, e.r + 40 * s.area, s.dmg * 0.8, 'amethyst', { kb: 70, exclude: e });
    audio.crit();
    if (!evo) return;
    // 砕けた欠片が周りの敵へ飛び散る
    const n = 8, a0 = rand(TAU), spd = 520 * s.speed;
    for (let k = 0; k < n; k++) {
      const a = a0 + (k / n) * TAU;
      g.addProj({
        hit: new Set([bodyOf(e)]),
        x: e.x, y: e.y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: 8 * s.area, dmg: s.dmg * 0.8, pierce: 2,
        life: 0.55, wid: 'amethyst', shot: { kind: 'bolt', id: 'amethyst', half: 11 * Math.min(2, s.area) }, knock: 30,
      });
    }
  },
  // 敵に育った結晶（新しいものほど大きく出てくる）
  drawMarks(g, w, s, ctx) {
    if (w.marked) {
      const need = w.evolved ? AME_NEED_EVO : AME_NEED;
      for (const e of w.marked) {
        if (!e.alive || !(e.amCr > 0) || !g.inView(e, 40)) continue;
        for (let k = 0; k < e.amCr; k++) {
          const a = -Math.PI / 2 + (k - (need - 1) / 2) * 0.62;
          const pop = k === e.amCr - 1 ? ease.outBack(Math.min(1, (g.clock - e.amT) / 0.18)) : 1;
          const h = 13 * (0.7 + 0.12 * k) * pop * Math.min(1.6, 0.6 + e.r / 30);
          drawQuartz(ctx, e.x + Math.cos(a) * e.r * 0.82, e.y + Math.sin(a) * e.r * 0.82, a, h);
        }
      }
    }
  },
  draw(g, w, s, ctx) {
    if (!w.shots || !w.shots.length) return;
    for (const sh of w.shots) drawAmeShot(ctx, sh.x, sh.y, sh.a, 13);
  },
};

// 地面エリア（エメラルドのクローバー・炎の跡・闇の裂け目）の絵
export function drawArea(ctx, a, time, lite) {
  const t = a.life / a.max;
  const fadeIn = Math.min(1, (a.max - a.life) / 0.15);
  const alpha = Math.min(1, t * 3) * fadeIn;
  if (a.kind === 'clover') drawClovers(ctx, a, time, alpha, lite);
  else if (a.kind === 'rift') drawRift(ctx, a, alpha * 0.9, time);
  else if (a.kind === 'fire') drawFire(ctx, a, time, alpha);
  ctx.globalAlpha = 1;
}
