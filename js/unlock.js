// =====================================================================
//  解放の演出：初めて開いた画面・モードを、置き場所まで連れて行って見せる
//  本物の画面を開き、目当ての所だけを照らして、上に掛かった錠前を割る。見せるものは stages.js の UNLOCK_SHOW。
//  見せていないものは save.unlockQ に残し、割れたところで消す（途中でアプリを閉じても、次にホームかハブを開くと出る）
// =====================================================================
import { audio } from './audio.js';
import { save, persist } from './save.js';
import { STAGES, GATE_NAME, UNLOCK_SHOW, showable } from './stages.js';
import { CHAOS } from './game.js';
import { el, $, haptic, showTitle, showShop, showStageSelect } from './ui.js';
import { showHub, NAV } from './menu.js';

// cat：差し色にするカテゴリ（menu.js の NAV）／ at：その場所を開く ／ f：できること（ハブのカードは、カードの文を使う）／ stay：開く先がない（その画面で切り替えるだけ）
// el：その場所を開いたあとの、目当ての要素 ／ with：同じ画面で隣り合っていて、一緒に見せるものの印
const card = (id) => $(`#h-${id}`);
const hub = (cat, o) => ({ cat, el: card, at: () => showHub(cat), ...o });
// 各モードと HEAT の切り替えは、ステージ選択の「設定」のシートの中にある（クリア済みのステージでだけ出る）
const option = (sel, o) => ({
  cat: 'power', stay: true, ...o,
  el: () => $(`#stg-sht-body ${sel}`).closest('.toggle-row'),
  at: () => {
    const ok = (id) => (save.stages[id] || {}).cleared;
    if (!ok(save.selectedStage)) save.selectedStage = [...STAGES].reverse().find((s) => ok(s.id)).id;
    save.stageTab = null;
    showStageSelect();
    $('#stg-opt-btn').onclick();
  },
});
const MODE = { with: 'mode', f: 'クリア済みのステージで選べる' };
const PLACES = {
  heat: option('#hp', { name: 'HEAT', f: '敵が強くなり、獲得コインが増える' }),
  hurry: option('#hu', MODE),
  hyper: option('#hy', MODE),
  endless: option('#en', MODE),
  chaos: option('#ch', { name: 'CHAOS', f: `全装備で開始 ／ 強化・宝箱・敵の強さ ×${CHAOS}` }),
  mining: hub('jewel', { with: 'mine' }),
  exchange: hub('jewel', { with: 'mine' }),
  auction: hub('jewel'),
  slot: hub('jewel'),
  legends: hub('jewel'),
  beasts: hub('jewel'),
  beasts2: hub('jewel', { el: () => card('beasts'), f: '召喚できる百獣が増える' }),
  masterworks: hub('power'),
  philos: { cat: 'power', name: '賢者の石の精製', f: '上位工房に追加', el: (id) => $(`.lrow[data-id="${id}"]`), at: () => showShop(true) },
  gear6: { cat: 'gear', name: '★6 アクセサリー', f: '上位工房に追加', el: (id) => $(`.lrow[data-id="${id}"]`), at: () => showShop(true) },
  biz: { cat: 'biz', f: '鉱山と店を広げて、留守の間も稼ぐ', el: () => $('#nav-biz'), at: () => showTitle() },
  gear: { cat: 'gear', name: 'アクセサリー', f: '指輪・首飾り・耳飾りを着けて強くなる', el: () => $('#nav-gear'), at: () => showTitle() },
};
const nameOf = (id) => PLACES[id].name || GATE_NAME[id];

// ---------------------------------------------------------------- 音
const mtof = (n) => 440 * 2 ** ((n - 69) / 12);
const SND = {
  // 錠前が落ちてくる：重い鉄
  drop: () => audio.sample('ulDrop', 0.5, () => {
    audio.noise(0.12, { vol: 0.34, freq: 1100, slide: 180, q: 0.6, type: 'lowpass' });
    audio.tone(98, 0.26, { type: 'sine', vol: 0.36, slide: 46 });
    [1180, 1790, 2630].forEach((f, i) => audio.tone(f, 0.3 - i * 0.07, { type: 'triangle', vol: 0.05 - i * 0.01 }));
  }),
  // ひび
  crack: (k) => audio.sample(`ulCrack${k}`, 0.3, () => {
    audio.noise(0.04, { vol: 0.34, freq: 4600 - k * 700, q: 0.8 });
    audio.noise(0.09, { vol: 0.16, freq: 2600, slide: 700, q: 1.2, when: 0.03 });
    audio.tone(150 - k * 20, 0.12, { type: 'sine', vol: 0.26, slide: 60 });
    [3300, 4100, 3700].forEach((f, i) => audio.noise(0.02, { vol: 0.12, freq: f, q: 6, when: 0.05 + i * 0.045 }));
  }),
  // ド（割れる）・ドン（解放の字）と、上に抜ける和音
  burst: () => audio.sample('ulBurst', 2, () => {
    audio.noise(0.35, { vol: 0.36, freq: 3200, slide: 140, q: 0.5, type: 'lowpass' });
    audio.tone(128, 0.3, { type: 'sine', vol: 0.4, slide: 44 });
    [5200, 4300, 6100, 3900, 5600, 4700].forEach((f, i) => audio.noise(0.03, { vol: 0.1, freq: f, q: 7, when: 0.04 + i * 0.04 }));
    audio.noise(0.7, { vol: 0.32, freq: 1700, slide: 60, q: 0.5, type: 'lowpass', when: 0.17 });
    audio.tone(84, 0.95, { type: 'sine', vol: 0.44, slide: 30, when: 0.17 });
    [50, 62, 69, 74, 78].forEach((n) => audio.tone(mtof(n), 1.1, { type: 'sawtooth', vol: 0.026, when: 0.17 }));
    [86, 90, 93, 98, 102].forEach((n, i) => { audio.tone(mtof(n), 0.6, { type: 'sine', vol: 0.06, when: 0.36 + i * 0.065 }); audio.tone(mtof(n) * 2.76, 0.14, { type: 'sine', vol: 0.016, when: 0.36 + i * 0.065 }); });
  }),
};

// ---------------------------------------------------------------- 錠前の絵（幅 1 の升目。三角の面に分けておき、割れるときはその面がそのまま飛ぶ）
const PT = [[-0.5, -0.36], [-0.14, -0.36], [0.2, -0.36], [0.5, -0.36], [0.5, -0.02], [0.5, 0.24], [0.32, 0.42], [-0.02, 0.42], [-0.5, 0.42], [-0.5, 0.04], [-0.22, -0.08], [0.17, -0.06], [0.0, 0.17], [-0.27, 0.2], [0.29, 0.21]];
const TRI = [[0, 1, 10], [0, 10, 9], [1, 2, 11], [1, 11, 10], [2, 3, 11], [3, 4, 11], [4, 5, 14], [4, 14, 11], [5, 6, 14], [6, 7, 14], [7, 12, 14], [11, 14, 12], [10, 11, 12], [10, 12, 13], [9, 10, 13], [9, 13, 8], [8, 13, 7], [7, 13, 12]];
const OUT = [0, 3, 5, 6, 8];
const CRACK = [[1, 10, 12, 7], [4, 11, 12, 13, 8], [2, 11, 14, 6], [0, 10, 13]];
// 面の向きで明るさを変える（左上から光）
const tone = TRI.map((t, i) => { const x = (PT[t[0]][0] + PT[t[1]][0] + PT[t[2]][0]) / 3, y = (PT[t[0]][1] + PT[t[1]][1] + PT[t[2]][1]) / 3; return Math.max(0, Math.min(1, 0.52 - x * 0.45 - y * 0.55 + ((i * 7) % 5 - 2) * 0.07)); });
const metal = (k) => `rgb(${Math.round(46 + 190 * k)},${Math.round(52 + 190 * k)},${Math.round(68 + 184 * k)})`;
function shackle(x, s) {
  x.beginPath();
  x.moveTo(-0.3 * s, -0.34 * s); x.lineTo(-0.3 * s, -0.6 * s);
  x.arc(0, -0.6 * s, 0.3 * s, Math.PI, 0);
  x.lineTo(0.3 * s, -0.34 * s);
  x.lineWidth = 0.17 * s; x.strokeStyle = '#0a0c12'; x.stroke();
  x.lineWidth = 0.12 * s; x.strokeStyle = '#7f889c'; x.stroke();
  x.lineWidth = 0.035 * s; x.strokeStyle = '#e9edf6'; x.stroke();
}
function face(x, t, s, k) {
  x.beginPath();
  t.forEach((p, i) => (i ? x.lineTo(PT[p][0] * s, PT[p][1] * s) : x.moveTo(PT[p][0] * s, PT[p][1] * s)));
  x.closePath();
  x.fillStyle = metal(k); x.fill();
  x.lineWidth = Math.max(0.6, 0.008 * s); x.strokeStyle = metal(Math.min(1, k + 0.12)); x.stroke();
}
function lock(x, s, crack, acc) {
  shackle(x, s);
  x.beginPath();
  OUT.forEach((p, i) => (i ? x.lineTo(PT[p][0] * s, PT[p][1] * s) : x.moveTo(PT[p][0] * s, PT[p][1] * s)));
  x.closePath();
  x.lineWidth = 0.05 * s; x.strokeStyle = '#0a0c12'; x.stroke();
  TRI.forEach((t, i) => face(x, t, s, tone[i]));
  // 鍵穴
  x.beginPath(); x.moveTo(0, -0.14 * s); x.lineTo(0.09 * s, 0.03 * s); x.lineTo(0, 0.2 * s); x.lineTo(-0.09 * s, 0.03 * s); x.closePath();
  x.fillStyle = '#07080c'; x.fill(); x.lineWidth = 0.02 * s; x.strokeStyle = acc; x.stroke();
  // ひび：段ごとに 2 本ずつ、端から走る
  CRACK.forEach((c, i) => {
    const k = Math.max(0, Math.min(1, (crack - Math.floor(i / 2)) * 5));
    if (!k) return;
    const n = (c.length - 1) * k;
    x.beginPath(); x.moveTo(PT[c[0]][0] * s, PT[c[0]][1] * s);
    for (let j = 1; j <= Math.ceil(n); j++) { const f = Math.min(1, n - j + 1), a = PT[c[j - 1]], b = PT[c[j]]; x.lineTo((a[0] + (b[0] - a[0]) * f) * s, (a[1] + (b[1] - a[1]) * f) * s); }
    x.lineJoin = 'miter';
    x.lineWidth = 0.05 * s; x.strokeStyle = acc; x.globalAlpha = 0.75; x.stroke(); x.globalAlpha = 1;
    x.lineWidth = 0.02 * s; x.strokeStyle = '#fff'; x.stroke();
  });
}

// ---------------------------------------------------------------- 1 つを見せる
const T = { frame: 0.32, drop: 0.7, hit: 0.84, c1: 1.2, c2: 1.5, burst: 1.86, stamp: 2.03, ready: 2.5 };
// 1 つ（一緒に見せるものは、まとめて）を見せる。返すのは、「開く」なら押す要素、「次へ・あとで・OK」なら null
function reveal(ids, last) {
  return new Promise((ok) => {
    const id = ids[0], P = PLACES[id], app = document.getElementById('app'), acc = NAV.find((n) => n.id === P.cat).c;
    const btn = (r, name, main) => `<button class="btn ${main ? 'big primary' : ''}" data-r="${r}">${name}</button>`;
    const btns = !last ? btn('next', '次へ', 1) : P.stay ? btn('next', 'OK', 1) : btn('go', ids.length > 1 ? `${nameOf(id)}を開く` : '開く', 1) + btn('next', 'あとで');
    const ov = el(`<div class="ul" style="--acc:${acc}">
      <div class="ul-hole"><i></i></div><canvas></canvas>
      <div class="ul-txt" role="status"><b class="ul-name"><span>${ids.map(nameOf).join('・')}</span></b><i class="ul-stamp">解放</i><p class="ul-f"></p>
        <div class="ul-btns">${btns}</div></div>
    </div>`);
    app.appendChild(ov);
    const cv = $('canvas', ov), x = cv.getContext('2d'), hole = $('.ul-hole', ov), txt = $('.ul-txt', ov);
    const W = ov.clientWidth, H = ov.clientHeight, D = Math.min(2, window.devicePixelRatio || 1);
    cv.width = W * D; cv.height = H * D;
    // 置き場所を開く
    P.at();
    const tgs = ids.map((x) => PLACES[x].el(x)), tg = tgs[0];
    toView(tg);
    $('.ul-f', ov).innerHTML = P.f || tgs.map((e) => $('.hc-f', e).textContent).join('<br>');
    const nm = $('.ul-name span', ov);
    let fs = parseFloat(getComputedStyle(nm).fontSize);
    while (fs > 20 && nm.offsetWidth > W - 44) { fs -= 1; nm.style.fontSize = fs + 'px'; }
    let t = 0, prev = performance.now(), raf = 0, step = 0, dead = false, shake = 0, R = null;
    const bits = [], rays = [], rings = [];
    const box = () => { const a = ov.getBoundingClientRect(), b = tg.getBoundingClientRect(), e = tgs[tgs.length - 1].getBoundingClientRect(); return { x: b.left - a.left, y: b.top - a.top, w: b.width, h: e.bottom - b.top }; };
    const place = () => {
      R = box();
      const k = ease((t - T.frame) / 0.34), pad = 5;
      const q = { x: R.x - pad, y: R.y - pad, w: R.w + pad * 2, h: R.h + pad * 2 };
      hole.style.transform = `translate(${q.x * k}px, ${q.y * k}px)`;
      hole.style.width = `${W + (q.w - W) * k}px`; hole.style.height = `${H + (q.h - H) * k}px`;
      ov.style.setProperty('--dim', 0.86 * k);
    };
    // 錠前の真ん中と大きさ
    const S = 104;
    const at = () => ({ x: Math.max(70, Math.min(W - 70, R.x + R.w / 2)), y: Math.max(92, Math.min(H - 62, R.y + R.h / 2 + 8)) });
    const quake = (n) => { if (save.settings.shake !== false) shake = Math.max(shake, n); };
    const put = () => {
      // 字は、目当ての所の上か下の広い方へ
      const up = R.y, dn = H - R.y - R.h, room = Math.max(up, dn);
      if (txt.offsetHeight + 34 > room) txt.classList.add('tight');
      const h = txt.offsetHeight, gap = Math.max(4, Math.min(26, room - h - 8));
      txt.style.top = `${Math.max(4, Math.min(H - h - 4, dn >= up ? R.y + R.h + gap : R.y - h - gap))}px`;
    };
    const ring = (r, sp) => rings.push({ r, t: 0, sp });
    const burst = () => {
      const c = at();
      TRI.forEach((tr, i) => {
        const mx = (PT[tr[0]][0] + PT[tr[1]][0] + PT[tr[2]][0]) / 3, my = (PT[tr[0]][1] + PT[tr[1]][1] + PT[tr[2]][1]) / 3, v = 430 * (0.6 + Math.random() * 0.8), a = Math.atan2(my - 0.03, mx) + (Math.random() - 0.5) * 0.5;
        bits.push({ k: 'face', i, mx: mx * S, my: my * S, x: c.x + mx * S, y: c.y + my * S, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 170, r: 0, vr: (Math.random() - 0.5) * 16, life: 1.1, t: 0 });
      });
      bits.push({ k: 'sh', x: c.x, y: c.y - S * 0.5, vx: 90, vy: -620, r: 0, vr: 7, life: 1.1, t: 0 });
      const n = save.settings.lite ? 24 : 64;
      for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = 120 + Math.random() * 560; bits.push({ k: 'dia', x: c.x, y: c.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, r: a, vr: 0, s: 1.5 + Math.random() * 4, w: Math.random() < 0.45, life: 0.6 + Math.random() * 0.8, t: 0 }); }
      for (let i = 0; i < 18; i++) rays.push({ a: (i / 18) * 6.283 + (Math.random() - 0.5) * 0.22, w: 0.02 + Math.random() * 0.055, l: 0.65 + Math.random() * 0.6 });
      ring(R, 190);
      ring(R, 100);
      ov.classList.add('open');
      for (const e of tgs) if (e.animate) e.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.07)', offset: 0.18 }, { transform: 'scale(0.985)', offset: 0.5 }, { transform: 'scale(1)' }], { duration: 460, easing: 'ease-out' });
      // ここまで見たら、もう出さない
      save.unlockQ = queue().filter((x) => !ids.includes(x));
      persist();
      SND.burst(); haptic(); quake(13);
      put();
      txt.classList.add('n');
    };
    const EV = [
      [T.hit, () => { SND.drop(); quake(7); haptic(); ring({ x: at().x - 40, y: at().y - 34, w: 80, h: 68 }, 120); }],
      [T.c1, () => { SND.crack(0); quake(4); }],
      [T.c2, () => { SND.crack(1); quake(7); }],
      [T.burst, burst],
      [T.stamp, () => { txt.classList.add('s'); quake(10); haptic(); }],
      [T.ready, () => { txt.classList.add('r'); ov.classList.add('ready'); }],
    ];
    const finish = (r) => {
      if (dead) return;
      dead = true;
      cancelAnimationFrame(raf);
      cv.width = cv.height = 1;
      app.style.transform = '';
      ov.remove();
      ok(r === 'go' ? tg : null);
    };
    ov.addEventListener('click', (e) => {
      const b = e.target.closest('[data-r]');
      if (b) { if (t < T.ready) return; audio.select(); finish(b.dataset.r); return; }
      // 途中で押したら、割れるところまで飛ばす
      if (t > 0.45 && t < T.burst - 0.02) { t = T.burst - 0.001; step = 3; }
    });
    const draw = (dt) => {
      x.setTransform(D, 0, 0, D, 0, 0);
      x.clearRect(0, 0, W, H);
      const c = at();
      if (t >= T.drop && t < T.burst) {
        const k = Math.min(1, (t - T.drop) / (T.hit - T.drop)), big = 1 + (1 - k * k) * 2.4, sq = t > T.hit ? Math.max(0, 1 - (t - T.hit) / 0.16) : 0;
        const crack = t < T.c1 ? 0 : t < T.c2 ? Math.min(0.999, (t - T.c1) * 3.2) : 1 + Math.min(1, (t - T.c2) * 3.2);
        const wob = t > T.c1 ? Math.sin(t * 92) * (t > T.c2 ? 0.05 : 0.022) : 0;
        // ひびから漏れる光
        if (t > T.c2) { const g = (t - T.c2) / (T.burst - T.c2); fan(c, 13, S * (1.1 + g * 1.5), 0.35 + g * 0.5, 7); }
        x.save(); x.translate(c.x, c.y); x.rotate(wob); x.scale(big * (1 + sq * 0.1), big * (1 - sq * 0.13)); x.globalAlpha = Math.min(1, k * 2);
        lock(x, S, crack, acc); x.restore();
      }
      const u = t - T.burst;
      if (u >= 0 && u < 0.75) {
        // 放射の光と、割れた所だけの短い光
        const g = Math.min(1, u / 0.16), a = u < 0.16 ? 1 : 1 - (u - 0.16) / 0.59, L = Math.max(W, H) * 0.72 * (1 - (1 - g) ** 2);
        x.save(); x.globalCompositeOperation = 'lighter';
        for (const r of rays) { const G = x.createLinearGradient(c.x, c.y, c.x + Math.cos(r.a) * L * r.l, c.y + Math.sin(r.a) * L * r.l); G.addColorStop(0, acc); G.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a * 0.5; x.fillStyle = G; x.beginPath(); x.moveTo(c.x, c.y); x.lineTo(c.x + Math.cos(r.a - r.w) * L * r.l, c.y + Math.sin(r.a - r.w) * L * r.l); x.lineTo(c.x + Math.cos(r.a + r.w) * L * r.l, c.y + Math.sin(r.a + r.w) * L * r.l); x.fill(); }
        if (u < 0.22) { const rr = S * 1.7, G = x.createRadialGradient(c.x, c.y, 0, c.x, c.y, rr); G.addColorStop(0, '#fff'); G.addColorStop(0.35, acc); G.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = 1 - u / 0.22; x.fillStyle = G; x.fillRect(c.x - rr, c.y - rr, rr * 2, rr * 2); }
        x.restore();
      }
      for (const r of rings) {
        r.t += dt; const k = r.t / 0.6; if (k >= 1) continue;
        const o = r.sp * (1 - (1 - k) ** 3);
        x.globalAlpha = (1 - k) * 0.9; x.lineWidth = 1 + 2.4 * (1 - k); x.strokeStyle = acc;
        cut(r.r.x - o, r.r.y - o, r.r.w + o * 2, r.r.h + o * 2, 9 + o * 0.12); x.stroke();
      }
      x.globalAlpha = 1;
      for (const b of bits) {
        b.t += dt; if (b.t >= b.life) continue;
        b.vy += (b.k === 'dia' ? 420 : 1350) * dt; b.vx *= 1 - 1.1 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt;
        const a = Math.min(1, (b.life - b.t) * 3);
        x.save(); x.globalAlpha = a; x.translate(b.x, b.y);
        if (b.k === 'dia') { const s = b.s * (0.5 + 0.5 * Math.abs(Math.sin(b.t * 13 + b.r))); x.fillStyle = b.w ? '#fff' : acc; x.beginPath(); x.moveTo(0, -s * 1.7); x.lineTo(s, 0); x.lineTo(0, s * 1.7); x.lineTo(-s, 0); x.fill(); } else if (b.k === 'sh') { x.rotate(b.r); x.translate(0, S * 0.5); shackle(x, S); } else { x.rotate(b.r); x.translate(-b.mx, -b.my); face(x, TRI[b.i], S, Math.min(1, tone[b.i] + 0.2 * Math.abs(Math.sin(b.r)))); }
        x.restore();
      }
    };
    const fan = (c, n, L, a, seed) => {
      x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a;
      const G = x.createRadialGradient(c.x, c.y, L * 0.2, c.x, c.y, L * 1.05); G.addColorStop(0, '#fff'); G.addColorStop(0.3, acc); G.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = G;
      for (let i = 0; i < n; i++) { const q = i * 2.399 + seed, w = 0.03 + ((i * 13) % 7) * 0.011, l = L * (0.6 + ((i * 5) % 9) / 16); x.beginPath(); x.moveTo(c.x, c.y); x.lineTo(c.x + Math.cos(q - w) * l, c.y + Math.sin(q - w) * l); x.lineTo(c.x + Math.cos(q + w) * l, c.y + Math.sin(q + w) * l); x.fill(); }
      x.restore();
    };
    const cut = (a, b, w, h, c) => { x.beginPath(); x.moveTo(a, b); x.lineTo(a + w, b); x.lineTo(a + w, b + h - c); x.lineTo(a + w - c, b + h); x.lineTo(a, b + h); x.closePath(); };
    const loop = (now) => {
      if (dead) return;
      const dt = Math.min(0.04, Math.max(0, (now - prev) / 1000)); prev = now; t += dt;
      place();
      while (step < EV.length && t >= EV[step][0]) EV[step++][1]();
      draw(dt);
      shake *= Math.exp(-dt * 11);
      app.style.transform = shake > 0.4 ? `translate(${(Math.random() - 0.5) * shake}px, ${(Math.random() - 0.5) * shake}px)` : '';
      raf = requestAnimationFrame(loop);
    };
    place();
    raf = requestAnimationFrame(loop);
  });
}
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return 1 - (1 - k) ** 4; };
// 目当ての所を、入れ物（画面・シート）の上の方へ送る（下に字とボタンを置く場所を空ける）
function toView(e) {
  for (let p = e.parentElement; p && p.id !== 'screens'; p = p.parentElement) {
    const a = p.getBoundingClientRect(), b = e.getBoundingClientRect();
    if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) p.scrollTop += b.top - (a.top + 104);
  }
}

// ---------------------------------------------------------------- 見せる順番
let busy = false;
const queue = () => (Array.isArray(save.unlockQ) ? save.unlockQ : []);
export const unlocking = () => busy;
// 開いたものを、まだ見せていない列に足す（保存は呼ぶ側）
export function queueUnlocks(ids) { save.unlockQ = [...new Set([...queue(), ...ids])]; }
export const hasUnlocks = () => !busy && showable(save).some((id) => queue().includes(id));
// 見せていないものを順に見せて、最後に done（押した行き先）へ。見せるものが無ければ何もせず false
export function playUnlocks(done) {
  if (!hasUnlocks()) return false;
  busy = true;
  audio.playBgm('title');
  run(showable(save).filter((id) => queue().includes(id))).then((go) => { busy = false; if (go) go.click(); else done(); });
  return true;
}
async function run(list) {
  const sets = [];
  for (const id of UNLOCK_SHOW) {
    if (!list.includes(id) || sets.some((x) => x.includes(id))) continue;
    const k = PLACES[id].with;
    sets.push(k ? list.filter((x) => PLACES[x].with === k) : [id]);
  }
  let go = null;
  for (let i = 0; i < sets.length; i++) {
    try { go = await reveal(sets[i], i === sets.length - 1); } catch (e) {
      // 置き場所が見つからないときは、見せずに先へ進む（画面を止めない）
      console.error(e);
      for (const o of document.querySelectorAll('.ul')) o.remove();
      save.unlockQ = queue().filter((x) => !sets[i].includes(x));
    }
  }
  return go;
}
