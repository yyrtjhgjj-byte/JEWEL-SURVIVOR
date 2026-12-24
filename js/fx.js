// =====================================================================
//  エフェクト：パーティクル / ダメージすうじ / リング / カミナリ
// =====================================================================
import { TAU, rand, pick, RAINBOW, fmtShort } from './util.js';
import { starSprite, dotSprite, softSprite } from './render.js';
import { drawPiece, isPiece } from './shot-art.js';
import { save } from './save.js';

const MAX_PARTS = 500;
const MAX_TEXTS = 40;

export class FX {
  constructor() {
    this.parts = [];
    this.texts = [];
    this.rings = [];
    this.bolts = [];
    this.shocks = [];
    this.shakeMag = 0;
    this.shakeX = 0;
    this.shakeY = 0;
    this.flash = 0;
    this.flashColor = '#fff';
  }

  // ----- パーティクル
  // kind: 'star' | 'dot' | 'conf' | 'smoke' | 破片・羽根など（shot-art.js の PIECE。color には色の名前を渡す）
  add(x, y, vx, vy, life, size, color, kind = 'dot', extra) {
    // 超低負荷モード（設定。game.js が ultra を立てる）は 60 個まで
    if (this.ultra && this.parts.length >= 60) return;
    if (this.lite && this.parts.length >= 200) return; // 軽量モード（game.js の autoRes）では数を絞り、新しいものを捨てる
    if (this.parts.length >= MAX_PARTS) {
      // ふるいのを うわがき
      this.parts.shift();
    }
    const p = { x, y, vx, vy, life, max: life, size, color, kind, rot: rand(TAU), vr: rand(-8, 8), g: 0, drag: 0.92 };
    if (extra) Object.assign(p, extra);
    this.parts.push(p);
    return p;
  }

  burst(x, y, color, n = 10, speed = 160, life = 0.5, size = 10, kind = 'star') {
    if (this.ultra) n = Math.ceil(n / 5);
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), s = rand(0.3, 1) * speed;
      this.add(x, y, Math.cos(a) * s, Math.sin(a) * s, life * rand(0.6, 1.2), size * rand(0.6, 1.2), color, kind);
    }
  }

  confetti(x, y, n = 30, speed = 300) {
    if (this.ultra) n = Math.ceil(n / 5);
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), s = rand(0.3, 1) * speed;
      this.add(x, y, Math.cos(a) * s, Math.sin(a) * s - 120, rand(0.9, 1.6), rand(4, 8), pick(RAINBOW), 'conf', { g: 420, drag: 0.96 });
    }
  }

  // くすみが キラキラに かわる（じょうか）演出
  purify(x, y, color, big = false) {
    // 超低負荷モードでは、雑魚の撃破の光は出さない（ボス・エリートだけ少し）
    if (this.ultra && !big) return;
    const n = big ? (this.ultra ? 5 : 22) : 4;
    for (let i = 0; i < n; i++) {
      const a = rand(TAU), s = rand(40, big ? 320 : 150);
      this.add(x, y, Math.cos(a) * s, Math.sin(a) * s - 30, rand(0.35, 0.7), rand(6, big ? 18 : 11), i % 3 === 0 ? '#ffffff' : color, 'star');
    }
    this.add(x, y, 0, -20, 0.35, big ? 60 : 22, '#b89ad8', 'smoke');
  }

  // ----- テキスト
  // pri：自機の被弾と回復の数字。数の上限に達していても必ず出し、ほかの数字に押し出されない
  text(x, y, str, { color = '#fff', size = 16, stroke = 'rgba(0,0,0,0.75)', life = 0.7, vy = -60, crit = false, rainbow = false, pop = 1, pri = false } = {}) {
    if (!save.settings.dmgNum && !crit && !rainbow && typeof str === 'number') return;
    // 超低負荷モードではダメージ・回復の数字を出さない（文字の知らせだけ）
    if (this.ultra && typeof str === 'number') return;
    if (this.texts.length >= (this.ultra ? 6 : this.lite ? 20 : MAX_TEXTS)) {
      // 古いふつうの数字から捨てる。自機の数字なら、クリティカルなどを捨ててでも出す
      let idx = this.texts.findIndex((t) => !t.pri && !t.crit && !t.rainbow);
      // （全部が自機の数字なら、いちばん古いものを捨てて数の上限は守る）
      if (idx < 0 && pri) idx = Math.max(0, this.texts.findIndex((t) => !t.pri));
      if (idx >= 0) this.texts.splice(idx, 1);
      else return;
    }
    this.texts.push({
      x: x + rand(-6, 6), y, str: typeof str === 'number' ? fmtShort(str) : str,
      color, size, stroke, life, max: life, vy, crit, rainbow, pop, pri,
    });
  }

  ring(x, y, r0, r1, life, color, width = 4, fill = false) {
    if (this.rings.length >= (this.ultra ? 20 : 150)) return; // 数の上限（大量に重なると描画が重くなる）
    this.rings.push({ x, y, r0, r1, life, max: life, color, width, fill });
  }

  bolt(x0, y0, x1, y1, color = '#bff6ff', life = 0.22, width = 4) {
    if (this.bolts.length >= (this.ultra ? 15 : 100)) return;
    // 長さに合わせて細かく折り、途中から短い枝を出す
    const len = Math.hypot(x1 - x0, y1 - y0) || 1, n = Math.max(4, Math.min(16, Math.round(len / 26)));
    const nx = -(y1 - y0) / len, ny = (x1 - x0) / len, pts = [], arms = [];
    let j = 0;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      j = i === 0 || i === n ? 0 : j * 0.45 + rand(-1, 1) * Math.min(15, len * 0.09);
      pts.push([x0 + (x1 - x0) * t + nx * j, y0 + (y1 - y0) * t + ny * j]);
    }
    if (!this.lite && len > 110) {
      for (let k = 0; k < 3; k++) {
        let [ax, ay] = pts[Math.floor(rand(1, n - 1))], a = Math.atan2(y1 - y0, x1 - x0) + (k % 2 ? 1 : -1) * rand(0.4, 0.9);
        const arm = [[ax, ay]];
        for (let i = 0; i < 3; i++) { a += rand(-0.5, 0.5); ax += Math.cos(a) * 15; ay += Math.sin(a) * 15; arm.push([ax, ay]); }
        arms.push(arm);
      }
    }
    this.bolts.push({ pts, arms, life, max: life, color, width });
  }

  shake(mag) {
    if (!save.settings.shake || this.ultra) return;
    this.shakeMag = Math.min(24, Math.max(this.shakeMag, mag));
  }

  // 大きな出来事（形態変化・竜の登場・合体など）：起きた場所から、放射状の光と衝撃波が R まで広がる。画面は塗らない
  shock(x, y, color, R = 300) {
    if (this.shocks.length >= 4) this.shocks.shift();
    const n = this.ultra ? 8 : this.lite ? 14 : 22, o = rand(TAU);
    this.shocks.push({ x, y, color, R, life: 0.75, max: 0.75, rays: Array.from({ length: n }, (_, i) => ({ a: o + ((i + rand(-0.3, 0.3)) / n) * TAU, w: rand(0.012, 0.034), l: rand(0.24, 0.5), d: rand(0.72, 1.05) })) });
  }

  // 画面全体の光は、ボスの撃破と復活だけ（ユーザーの指定）。ほかの大きな出来事は shock
  screenFlash(a = 0.6, color = '#fff') {
    if (this.ultra) a *= 0.35;
    this.flash = Math.max(this.flash, a);
    this.flashColor = color;
  }

  update(dt) {
    const ps = this.parts;
    let w = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      const drag = Math.pow(p.drag, dt * 60);
      p.vx *= drag;
      p.vy *= drag;
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      ps[w++] = p;
    }
    ps.length = w;

    const ts = this.texts;
    w = 0;
    for (let i = 0; i < ts.length; i++) {
      const t = ts[i];
      t.life -= dt;
      if (t.life <= 0) continue;
      t.y += t.vy * dt;
      t.vy *= Math.pow(0.9, dt * 60);
      ts[w++] = t;
    }
    ts.length = w;

    this.rings = this.rings.filter((r) => (r.life -= dt) > 0);
    this.bolts = this.bolts.filter((b) => (b.life -= dt) > 0);
    if (this.shocks.length) this.shocks = this.shocks.filter((s) => (s.life -= dt) > 0);

    if (this.shakeMag > 0.1) {
      this.shakeX = rand(-1, 1) * this.shakeMag;
      this.shakeY = rand(-1, 1) * this.shakeMag;
      this.shakeMag *= Math.pow(0.86, dt * 60);
    } else {
      this.shakeX = this.shakeY = this.shakeMag = 0;
    }
    this.flash = Math.max(0, this.flash - dt * 2.5);
  }

  // 画面に入っているか。view は game.js の render が毎回入れる（x・y：真ん中、w・h：半分の大きさ、z・ex・ey：画面への変換）
  sees(x, y, pad) {
    const v = this.view;
    return Math.abs(x - v.x) < v.w + pad && Math.abs(y - v.y) < v.h + pad;
  }

  drawBelow(ctx) {
    // けむり（ふつう合成）
    for (const p of this.parts) {
      if (p.kind !== 'smoke' || !this.sees(p.x, p.y, p.size * 1.4)) continue;
      const t = p.life / p.max;
      ctx.globalAlpha = t * 0.35;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1.4 - t * 0.6), 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  draw(ctx, time) {
    // 回して貼る粒は、save・translate・rotate・restore の代わりに変換を 1 回で入れる（粒は数百になるので、命令の数を減らす）
    const { z, ex, ey } = this.view;
    const spin = (x, y, a) => { const c = Math.cos(a) * z, s = Math.sin(a) * z; ctx.setTransform(c, s, -s, c, x * z + ex, y * z + ey); };
    const back = () => ctx.setTransform(z, 0, 0, z, ex, ey);
    if (this.shocks.length) this.drawShocks(ctx);
    // リング
    for (const r of this.rings) {
      const t = 1 - r.life / r.max;
      const rad = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - t, 3));
      if (!this.sees(r.x, r.y, rad + r.width)) continue;
      ctx.globalAlpha = Math.max(0, 1 - t);
      if (r.fill) {
        ctx.fillStyle = r.color;
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, TAU);
        ctx.fill();
      } else {
        ctx.strokeStyle = r.color === 'rainbow' ? `hsl(${(time * 400) % 360},100%,65%)` : r.color;
        ctx.lineWidth = r.width * (1 - t * 0.6);
        ctx.beginPath();
        ctx.arc(r.x, r.y, rad, 0, TAU);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // かさんごうせい
    ctx.globalCompositeOperation = 'lighter';
    const V = this.view, line = (q) => { for (let i = 0; i < q.length; i++) i ? ctx.lineTo(q[i][0], q[i][1]) : ctx.moveTo(q[i][0], q[i][1]); };
    for (const b of this.bolts) {
      // 両端が画面の同じ側の外なら描かない（折れ・枝・光の太さの分は余裕をみる）
      const [ax, ay] = b.pts[0], [bx, by] = b.pts[b.pts.length - 1], m = 70 + b.width * 3;
      if (Math.min(ax, bx) > V.x + V.w + m || Math.max(ax, bx) < V.x - V.w - m || Math.min(ay, by) > V.y + V.h + m || Math.max(ay, by) < V.y - V.h - m) continue;
      const t = b.life / b.max;
      ctx.globalAlpha = t;
      ctx.strokeStyle = b.color;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      line(b.pts);
      for (const [al, k] of this.lite ? [[0.2, 3]] : [[0.1, 5.2], [0.14, 3.6], [0.2, 2.3]]) {
        ctx.globalAlpha = t * al;
        ctx.lineWidth = b.width * k;
        ctx.stroke();
      }
      ctx.globalAlpha = t * 0.9;
      ctx.lineWidth = b.width * 1.3;
      ctx.stroke();
      ctx.beginPath();
      for (const q of b.arms) line(q);
      ctx.lineWidth = b.width * 0.5;
      ctx.stroke();
      ctx.beginPath();
      line(b.pts);
      ctx.globalAlpha = t;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = b.width * 0.5;
      ctx.stroke();
    }
    let turned = false;
    for (const p of this.parts) {
      if (p.kind === 'smoke' || p.kind === 'conf' || isPiece(p.kind) || !this.sees(p.x, p.y, p.size * 1.7)) continue;
      const t = p.life / p.max;
      ctx.globalAlpha = Math.min(1, t * 1.6);
      const s = p.size * (p.kind === 'star' ? 0.6 + t * 0.6 : t);
      const col = p.color === 'rainbow' ? RAINBOW[((Math.floor(time * 20 + p.rot * 3) % RAINBOW.length) + RAINBOW.length) % RAINBOW.length] : p.color;
      const spr = p.kind === 'star' ? starSprite(col) : dotSprite(col);
      if (p.kind === 'star' && !this.lite) {
        spin(p.x, p.y, p.rot * 0.3);
        turned = true;
        ctx.drawImage(spr, -s, -s, s * 2, s * 2);
      } else {
        if (turned) { back(); turned = false; }
        ctx.drawImage(spr, p.x - s, p.y - s, s * 2, s * 2);
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    for (const p of this.parts) if (isPiece(p.kind) && this.sees(p.x, p.y, p.size * 1.7)) { spin(p.x, p.y, p.kind === 'heart' ? Math.sin(p.rot) * 0.5 : p.rot); drawPiece(ctx, p, p.life / p.max); }
    // 光の破片
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.parts) {
      if (p.kind !== 'conf' || !this.sees(p.x, p.y, p.size * 2)) continue;
      const t = p.life / p.max;
      ctx.globalAlpha = Math.min(1, t * 2);
      spin(p.x, p.y, p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -0.8, p.size, 1.6 + Math.abs(Math.cos(p.rot * 2)));
    }
    back();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  drawShocks(ctx) {
    ctx.globalCompositeOperation = 'lighter';
    for (const s of this.shocks) {
      if (!this.sees(s.x, s.y, s.R)) continue;
      const t = 1 - s.life / s.max, e = 1 - (1 - t) ** 3, k = 1 - t, glow = s.R * (0.22 + 0.2 * e);
      ctx.globalAlpha = 0.8 * k * k;
      ctx.drawImage(softSprite(s.color), s.x - glow, s.y - glow, glow * 2, glow * 2);
      // 先の尖った光の筋。外へ走りながら短くなる
      for (const [col, wk, al] of [[s.color, 1, 0.75], ['#ffffff', 0.4, 0.9]]) {
        ctx.globalAlpha = al * Math.min(1, k * 1.6);
        ctx.fillStyle = col;
        ctx.beginPath();
        for (const r of s.rays) {
          const r1 = s.R * r.d * (0.16 + 0.84 * e), r0 = Math.max(s.R * 0.05, r1 - s.R * r.l * (0.35 + 0.65 * k)), m = r0 + (r1 - r0) * 0.3, w = r.w * wk * s.R * (0.35 + 0.65 * k), c = Math.cos(r.a), q = Math.sin(r.a);
          ctx.moveTo(s.x + c * r0, s.y + q * r0);
          ctx.lineTo(s.x + c * m - q * w, s.y + q * m + c * w);
          ctx.lineTo(s.x + c * r1, s.y + q * r1);
          ctx.lineTo(s.x + c * m + q * w, s.y + q * m - c * w);
          ctx.closePath();
        }
        ctx.fill();
      }
      // 衝撃波
      ctx.globalAlpha = k;
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 14 * k + 1;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.R * e, 0, TAU); ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 3 * k + 0.5;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  drawTexts(ctx, time) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    for (const t of this.texts) {
      if (!this.sees(t.x, t.y, typeof t.str === 'string' ? t.size * (t.str.length + 2) : 80)) continue;
      const age = t.max - t.life;
      const popT = Math.min(1, age / 0.12);
      let sc = t.pop * (popT < 1 ? 0.4 + popT * 1.0 : 1.4 - Math.min(0.4, (age - 0.12) * 2));
      const alpha = Math.min(1, t.life / 0.25);
      ctx.globalAlpha = alpha;
      // textK：カメラを引いている間も、字は読める大きさに（duel.js）
      const size = Math.round(t.size * sc * (this.textK || 1));
      if (size < 2) continue;
      ctx.font = `${t.crit || t.rainbow ? 'italic ' : ''}700 ${size}px "Rajdhani", "IBM Plex Sans JP", sans-serif`;
      ctx.lineWidth = Math.max(2, size * 0.18);
      ctx.strokeStyle = t.stroke;
      ctx.strokeText(t.str, t.x, t.y);
      if (t.rainbow) {
        ctx.fillStyle = `hsl(${(time * 500 + t.x) % 360},100%,62%)`;
      } else ctx.fillStyle = t.color;
      ctx.fillText(t.str, t.x, t.y);
    }
    ctx.globalAlpha = 1;
  }
}
