// =====================================================================
//  研磨工房の画面（研磨ミニゲーム・一括研磨・コレクション）
// =====================================================================
import { DMG_SHOW } from './legends-data.js';
import { GEMS, CHARACTERS, charUnlockText } from './data.js';
import { GEM_FACTS } from './gem-facts.js';
import { gemIcon, roughIcon, drawRough } from './render.js';
import { fmt, rand, setHTML, reuseImgs } from './util.js';
import { audio } from './audio.js';
import { save, persist } from './save.js';
import {
  ROUGH, ROUGH_IDS, GRADES, gradeFromScore, COLLECTION_IDS, MASTERY_MAX,
  mastery, nextMilestone, collectionStats, gemBonusText, statText, nextGem, rollCarat, applyPolish, polishMany,
  collectionCount, pickRoughs, pickKey,
} from './atelier.js';
import { show, el, $, topbar, cornerBtn, gemColor, wordTag, refreshCoinPill, guard, haptic, getApp, upperLv, toast, openSheet, firstHint, fitText } from './ui.js';
import { pageTip } from './tips.js';
import { showHub } from './menu.js';
import { mountLiveGem, liveGemOk, hasRaw } from './gem-gl.js';
import { openGemView, LOUPE, facePick, bindFace, syncFace } from './gem-view.js';
import { currentSession, awardLot, rivalsOf, rivalMax, startPrice, settleWithoutYou, wantLabel } from './auction.js';
import { beastIds } from './stages.js';
import { BEASTS, BEAST_BULK, beastSteps, beastPrice, jewelStock, beastLevel, beastValue, beastUse, beastStats, raiseBeast, beastIcon } from './beasts.js';

const TAU = Math.PI * 2;

export function gradeBadge(g, big) {
  const G = GRADES[g] || GRADES[0];
  return `<span class="grade ${G.color === 'rainbow' ? 'g-rainbow' : ''} ${big ? 'big' : ''}" style="${G.color === 'rainbow' ? '' : `color:${G.color};border-color:${G.color}`}">${G.id}</span>`;
}
function pips(m) {
  return `<span class="mpips">${Array.from({ length: MASTERY_MAX }, (_, i) => `<i class="${i < m ? 'on' : ''}"></i>`).join('')}</span>`;
}
// 手に入れた宝石で、ジュエル選択のジュエルが開いたとき
const T_OPENED = '<span class="ctag2 t-evo">初期ウェポン解放</span>';
const metaAch = () => { const a = getApp(); if (a && a.checkMetaAchievements) a.checkMetaAchievements(); };

// ================================================================== 画面
// 宝石のハブ（menu.js）から開く：研磨 ／ コレクション ／ 百獣 ／ オークション（表・裏）
const ATELIER_TITLE = { polish: ['POLISH', '研磨'], collection: ['COLLECTION', 'コレクション'], beasts: ['BEASTS', '百獣'], auction: ['AUCTION', 'オークション'], auction2: ['AUCTION', 'オークション'] };
export function showAtelier(tab = 'polish') {
  const [en, jp] = ATELIER_TITLE[tab];
  const node = el(`
    <div class="screen" data-nav="jewel">
      ${topbar(en, jp, undefined, tab === 'auction2' ? 'auction' : tab)}
      <div id="at"></div>
    </div>`);
  const prev = $('#screens > .screen:not(.dim)');
  show(node);
  if (tab === 'collection') firstHint(node, tab); else pageTip(node, tab === 'auction2' ? 'auction' : tab);
  $('#back', node).onclick = () => { audio.tap(); showHub('jewel'); };
  const box = $('#at', node);
  if (tab === 'polish') renderPolish(box);
  else if (tab === 'auction') renderAuction(box, false);
  else if (tab === 'auction2') renderAuction(box, true);
  else if (tab === 'beasts') renderBeasts(box);
  else renderCollection(box);
  reuseImgs(prev, node);
}
// 同じタブを描き直す（スクロールの位置はそのまま）
function reopen(tab) {
  const prev = $('#screens > .screen');
  const y = prev ? prev.scrollTop : 0;
  showAtelier(tab);
  const s = $('#screens > .screen');
  if (s) s.scrollTop = y;
}

// ---------------------------------------------------------------- 研磨タブ
function renderPolish(box) {
  const old = el('<div></div>');
  old.append(...box.childNodes);
  // 初回のみ金アクセントで強調（ボタン幅・高さは固定）
  const tut = el(`<button class="btn tut-btn ${save.seen.polishTut ? '' : 'fresh'}">TUTORIAL<span class="sub">${save.seen.polishTut ? '研磨の練習' : '研磨の練習（原石消費なし）'}</span></button>`);
  tut.onclick = () => {
    audio.select();
    save.seen.polishTut = true;
    persist();
    startPolish('shard', true);
  };
  box.appendChild(tut);
  const list = el('<div class="lrows"></div>');
  for (const t of ROUGH_IDS) {
    const R = ROUGH[t];
    const n = save.rough[t] || 0;
    const can = n > 0 && save.coins >= R.cost;
    const bulk = Math.min(n, Math.floor(save.coins / R.cost));
    const row = el(`<div class="lrow rough-row ${n ? '' : 'off'}">
      <img class="lr-ico" src="${roughIcon(t, R.color, 72)}" alt="">
      <div class="lr-mid"><div class="lr-line"><b class="lr-name">${R.name}</b><small class="lr-lv">×${fmt(n)}</small></div>
        <div class="lr-line"><span class="lr-sub">${R.ct[0]}〜${R.ct[1]}ct ・ ${R.facets} 面 ・ <i class="coin-ico"></i>${fmt(R.cost)}</span></div></div>
      <button class="lbtn gold" data-a="play" ${can ? '' : 'disabled'}>研磨</button>
      <button class="lbtn" data-a="auto" ${bulk > 0 ? '' : 'disabled'}>自動${bulk > 1 ? `<small>×${fmt(bulk)}</small>` : ''}</button>
    </div>`);
    $('[data-a=play]', row).onclick = () => { audio.select(); startPolish(t); };
    $('[data-a=auto]', row).onclick = () => { audio.tap(); autoPolish(t, bulk, box); };
    list.appendChild(row);
  }
  box.appendChild(list);
  // 交換所の選べる原石（中身が決まっている。手で研磨するだけ）
  const picks = pickRoughs();
  if (picks.length) {
    box.appendChild(el('<div class="label pick-label">指定原石</div>'));
    const pl = el('<div class="lrows"></div>');
    for (const { gem, tier, n } of picks) {
      const R = ROUGH[tier];
      const row = el(`<div class="lrow rough-row pick">
        <img class="lr-ico" src="${gemIcon(gem, 72)}" alt="">
        <div class="lr-mid"><div class="lr-line"><b class="lr-name">${GEMS[gem].jp}の${R.name}</b><small class="lr-lv">×${n}</small></div>
          <div class="lr-line"><span class="lr-sub">${R.ct[0]}〜${R.ct[1]}ct ・ ${R.facets} 面 ・ <i class="coin-ico"></i>${fmt(R.cost)}</span></div></div>
        <button class="lbtn gold" ${save.coins >= R.cost ? '' : 'disabled'}>研磨</button>
      </div>`);
      $('button', row).onclick = () => { audio.select(); startPolish(tier, false, gem); };
      pl.appendChild(row);
    }
    box.appendChild(pl);
  }
  reuseImgs(old, box);
}

// 一括の自動研磨
function autoPolish(tier, count, box) {
  const R = ROUGH[tier];
  if (count <= 0) return;
  save.coins -= R.cost * count;
  const res = polishMany(tier, count);
  persist();
  metaAch();
  refreshCoinPill(); // 実績のコインも反映してから表示
  audio.levelUp();
  haptic();
  const ov = el(`<div class="screen dim at-over">
    <div class="panel at-sum">
      <div class="label">自動研磨 — ${R.name} ×${fmt(count)}</div>
      <div class="sum-list"></div>
      <div class="pfoot"><button class="btn primary" id="ok">OK</button></div>
    </div></div>`);
  const sl = $('.sum-list', ov);
  for (const g of res) {
    // ジュエルが開いたときは、その札だけにする（NEW・練度UP まで並べると、長い名前が細かく折れる）
    const tags = g.opened ? T_OPENED : [g.isNew ? '<span class="ctag2 t-new">NEW</span>' : '', g.mUp ? '<span class="ctag2 t-evo">練度UP</span>' : ''].join('');
    sl.appendChild(el(`<div class="sum-row"><img src="${gemIcon(g.gemId, 48)}"><span>${GEMS[g.gemId].jp}${g.count > 1 ? ` ×${fmt(g.count)}` : ''}</span>${tags}${gradeBadge(g.best)}</div>`));
  }
  $('#screens').appendChild(ov);
  guard($('#ok', ov), 400);
  cornerBtn(ov, $('#ok', ov), '✕', 400);
  $('#ok', ov).onclick = () => { audio.tap(); ov.remove(); renderPolish(box); };
}

// ---------------------------------------------------------------- 研磨ミニゲーム
// tut = true でチュートリアル（原石もコインも使わない練習。1 面目は針が止まるのを待ってタップ、2 面目はゆっくり、3 面目は本番の速さ）
const TUT_SPEED = [0.4, 0.65, 1];
// pick：交換所の選べる原石（その宝石の原石を使う）
function startPolish(tier, tut = false, pick = null) {
  const R = ROUGH[tier];
  const have = pick ? (save.pickRough || {})[pickKey(pick, tier)] || 0 : save.rough[tier];
  if (!tut && (!have || save.coins < R.cost)) return;
  // コインは研磨が終わったとき（原石を消費するのと同時）に払う。途中でアプリが落ちてもコインだけ失わないように
  const gemId = tut ? 'diamond' : pick || nextGem(tier);
  if (!tut) persist();
  polishMini({
    tier, gemId, tut, en: tut ? 'TUTORIAL' : 'POLISHING', jp: tut ? '研磨のチュートリアル' : pick ? `${GEMS[pick].jp}の${R.name}` : R.name,
    quit: () => showAtelier('polish'),
    done: (score, grade) => {
      if (tut) { tutorialResult(score, grade); return; }
      const ct = rollCarat(tier);
      save.coins = Math.max(0, save.coins - R.cost);
      const res = applyPolish(tier, gemId, grade, ct, !!pick);
      persist();
      reveal(res, score);
    },
  });
}
// 研磨のミニゲーム（針がリングを回り、光る面に重なったらタップ）。研磨工房と経営の名石で使う。
// o：tier 原石の等級（面の数・速さ・幅）、gemId 光の色、tut 練習、en / jp 見出し、quit 始める前にやめたとき、done(精度, 品質)
// o.R で面の数・針の速さ・帯の広さを変えられる（伝説の宝石の「割る」「彫る」など）
export function polishMini(o) {
  const { tier, gemId, tut } = o;
  const R = { ...ROUGH[tier], ...(o.R || {}) };
  const hint = gemColor(gemId);

  const node = el(`<div class="screen polish-screen">
    <div class="pol-head"><div class="en">${o.en}</div><div class="jp">${o.jp}</div>
      <div class="facets">${Array.from({ length: R.facets }, () => '<i></i>').join('')}</div></div>
    <canvas id="pc"></canvas>
    <div class="pol-hint" id="ph">${tut ? 'タップで練習開始' : 'タップで研磨開始'}</div>
    ${tut ? '<button class="btn small" id="tq">やめる</button>' : '<button class="btn small" id="tq">やめる</button>'}
  </div>`);
  show(node);
  const cv = $('#pc', node);
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  const W = Math.min(360, window.innerWidth - 24);
  cv.style.width = cv.style.height = W + 'px';
  cv.width = cv.height = Math.round(W * dpr);
  const ctx = cv.getContext('2d');
  const C = W / 2, RING = W * 0.4;

  const st = {
    facet: 0, ang: -Math.PI / 2, target: 0, results: [], cuts: [], pops: [], lockT: 0, done: false, t: 0, flash: 0,
    ready: false, goT: 0, // 最初のタップで開始し、少し間を置いてから針が動く
  };
  const zone = { p: 0.2 * R.zone, g: 0.4 * R.zone, ok: 0.64 * R.zone };
  const speed = () => 2.2 * R.speed * (1 + 0.1 * st.facet) * (tut ? TUT_SPEED[Math.min(st.facet, TUT_SPEED.length - 1)] : 1);
  // やめる：チュートリアルはいつでも。本番は始める前だけ（原石とコインは研磨が終わったときに使うので、何も減らない）
  $('#tq', node).onclick = (e) => { e.stopPropagation(); audio.tap(); st.done = true; o.quit(); };
  const corner = cornerBtn(node, $('#tq', node), '‹');
  const place = () => { st.target = st.ang + rand(1.8, 4.3); };
  place();
  // 光っている面の、画面での四角
  const band = () => { const b = cv.getBoundingClientRect(), k = b.width / W, r = 34 * k; return { x: b.left + (C + Math.cos(st.target) * RING) * k - r, y: b.top + (C + Math.sin(st.target) * RING) * k - r, w: r * 2, h: r * 2 }; };
  pageTip(node, 'cut', { q: { band, grade: tut || o.en === 'POLISHING' }, force: tut });

  const judge = (diff) => {
    const a = Math.abs(diff);
    if (a <= zone.p) return [1, 'PERFECT', '#ffffff'];
    if (a <= zone.g) return [0.7, 'GREAT', '#ffd24a'];
    if (a <= zone.ok) return [0.4, 'GOOD', '#7fd0ff'];
    return [0, 'MISS', '#ff6b8a'];
  };
  const resolve = (diff) => {
    const [sc, label, col] = judge(diff);
    if (tut) {
      // 判定のわけを、いつもの案内の行に出す
      const why = sc >= 1 ? '真ん中の白い帯' : sc >= 0.7 ? '金色の帯' : sc > 0 ? '水色の帯' : diff < 0 ? '早すぎた' : '通り過ぎた';
      $('#ph', node).innerHTML = `<b style="color:${col}">${why}</b>`;
      st.hold = false;
    }
    st.results.push(sc);
    st.cuts.push({ a: st.target, sc });
    st.pops.push({ label, col, t: 0 });
    const dots = node.querySelectorAll('.facets i');
    if (dots[st.facet]) { dots[st.facet].classList.add('on'); dots[st.facet].style.background = col; dots[st.facet].style.boxShadow = `0 0 8px ${col}`; }
    if (sc >= 1) { audio.crit(); haptic(); st.flash = 1; } else if (sc > 0) audio.cardFlip(st.facet % 5); else audio.tap();
    st.facet++;
    st.lockT = 0.18;
    if (st.facet >= R.facets) { st.done = true; setTimeout(finish, 650); } else place();
    // 練習の 2 面目：針が止まらなくなることを伝えてから動かす
    if (tut && st.facet === 1) { st.wait = true; delete node.dataset.tip; setTimeout(() => pageTip(node, 'cut2', { q: { band }, force: true, done: () => { st.wait = false; } }), 350); }
  };
  node.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    e.preventDefault();
    if (!st.ready) {
      st.ready = true;
      st.goT = 0.8;
      // 始めたら本番はやめられない
      if (!tut) { $('#tq', node).remove(); corner.remove(); }
      audio.select();
      $('#ph', node).textContent = tut ? '' : '光る面に針が重なったらタップ';
      return;
    }
    if (st.done || st.wait || st.lockT > 0 || st.goT > 0) return;
    if (tut && st.facet === 0 && !st.hold) return; // 1 面目は、針が止まるまで待つ
    let diff = (st.ang - st.target) % TAU;
    if (diff > Math.PI) diff -= TAU;
    if (diff < -Math.PI) diff += TAU;
    resolve(diff);
  });

  let last = performance.now();
  let raf = 0;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    st.t += dt;
    st.lockT = Math.max(0, st.lockT - dt);
    st.flash = Math.max(0, st.flash - dt * 3);
    if (st.goT > 0) st.goT -= dt;
    else if (!st.done && st.ready && !st.hold && !st.wait) {
      st.ang += speed() * dt;
      // チュートリアルの 1 面目：光る面の真ん中で針を止めて、タップを待つ
      if (tut && st.facet === 0 && st.ang >= st.target) {
        st.ang = st.target;
        st.hold = true;
        $('#ph', node).textContent = '今！ タップ';
        audio.countTick();
      }
      // 通り過ぎたら MISS
      if (st.ang - st.target > zone.ok) resolve(st.ang - st.target);
    }
    for (const p of st.pops) p.t += dt;
    draw();
    if (node.isConnected && !st.revealed) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, W);
    const bg = ctx.createRadialGradient(C, C, 0, C, C, C);
    bg.addColorStop(0, 'rgba(120,80,200,0.18)');
    bg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, W);
    // リング
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(C, C, RING, 0, TAU); ctx.stroke();
    // 狙う面
    if (!st.done) {
      const arc = (w, col, lw) => { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(C, C, RING, st.target - w, st.target + w); ctx.stroke(); };
      arc(zone.ok, 'rgba(127,208,255,0.35)', 10);
      arc(zone.g, 'rgba(255,210,74,0.7)', 12);
      ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 12;
      arc(zone.p, '#ffffff', 14);
      ctx.shadowBlur = 0;
    }
    // 石
    ctx.save();
    ctx.translate(C, C);
    const prog = st.facet / R.facets;
    const r = W * 0.2 * (1 + 0.04 * Math.sin(st.t * 3));
    drawRough(ctx, r, tier, hint);
    // 研磨の筋
    for (const c of st.cuts) {
      ctx.strokeStyle = c.sc > 0 ? `rgba(255,255,255,${0.35 + c.sc * 0.5})` : 'rgba(255,90,120,0.5)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(c.a) * r * 1.05, Math.sin(c.a) * r * 1.05);
      ctx.lineTo(Math.cos(c.a + 2.2) * r * 0.5, Math.sin(c.a + 2.2) * r * 0.5);
      ctx.stroke();
    }
    // 中から漏れる光
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.15 + prog * 0.5 + st.flash * 0.3;
    const gl = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 1.6);
    gl.addColorStop(0, hint);
    gl.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gl;
    ctx.beginPath(); ctx.arc(0, 0, r * 1.6, 0, TAU); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
    // 針
    const nx = C + Math.cos(st.ang) * RING, ny = C + Math.sin(st.ang) * RING;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(C + Math.cos(st.ang) * (RING - 26), C + Math.sin(st.ang) * (RING - 26)); ctx.lineTo(nx, ny); ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = hint; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(nx, ny, 7, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    // チュートリアル：針が止まっている間は「TAP」を点滅
    if (st.hold) {
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.6 + 0.4 * Math.sin(st.t * 10);
      ctx.font = '700 26px Rajdhani, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TAP!', C, C - W * 0.3);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = `rgba(255,210,74,${0.55 + 0.45 * Math.sin(st.t * 10)})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(nx, ny, 13 + 3 * Math.sin(st.t * 10), 0, TAU); ctx.stroke();
    }
    // 開始前の表示
    if (!st.ready || st.goT > 0) {
      ctx.fillStyle = st.ready ? '#ffd24a' : '#ffffff';
      ctx.globalAlpha = st.ready ? 1 : 0.6 + 0.4 * Math.sin(st.t * 4);
      ctx.font = '700 24px Rajdhani, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(st.ready ? 'READY' : 'TAP TO START', C, C - W * 0.3);
      ctx.globalAlpha = 1;
    }
    // 判定表示
    for (const p of st.pops) {
      if (p.t > 0.8) continue;
      ctx.globalAlpha = 1 - p.t / 0.8;
      ctx.fillStyle = p.col;
      ctx.font = `700 ${22}px Rajdhani, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(p.label, C, C - W * 0.3 - p.t * 30);
      ctx.globalAlpha = 1;
    }
  }
  function finish() {
    const score = st.results.reduce((a, b) => a + b, 0) / st.results.length;
    const grade = gradeFromScore(score);
    if (!node.isConnected) return;
    st.revealed = true;
    cancelAnimationFrame(raf);
    o.done(score, grade);
  }
}

// チュートリアルの結果：精度と品質の関係をまとめる
function tutorialResult(score, grade) {
  const rows = GRADES.map((G, i) => `<div class="rrow2 ${i === grade ? 'tut-now' : ''}"><span>${gradeBadge(i)}</span><b>精度 ${i ? `${Math.round(G.min * 100)}% 以上` : `${Math.round(GRADES[1].min * 100)}% 未満`}</b></div>`).reverse().join('');
  const node = el(`<div class="screen dim reveal-screen">
    <div class="rays"></div>
    <div class="big-title prism-text">PRACTICE</div>
    <div class="rv-grade">${gradeBadge(grade, true)}</div>
    <div class="sub-title">精度 <b>${Math.round(score * 100)}%</b></div>
    <div class="panel rv-m">
      ${rows}
      <div class="at-note">本番では原石の面の数（欠片 3 〜 秘石 6）だけ繰り返し、その平均の精度で品質が決まります。上位の原石ほど針が速く、光る面が細くなります。</div>
    </div>
    <div class="rbtns">
      <button class="btn big primary" id="again">もう一度</button>
      <button class="btn" id="back2">戻る</button>
    </div>
  </div>`);
  show(node);
  guard($('.rbtns', node), 700);
  if (grade >= 3) audio.levelUp(); else audio.chestOpen();
  $('#again', node).onclick = () => { audio.select(); startPolish('shard', true); };
  $('#back2', node).onclick = () => { audio.tap(); showAtelier('polish'); };
  cornerBtn(node, $('#back2', node), '‹', 900);
}

// ---------------------------------------------------------------- 研磨結果
function reveal(res, score) {
  const g = GEMS[res.gemId];
  const col = gemColor(res.gemId);
  const R = ROUGH[res.tier];
  const tags = [
    res.isNew ? '<span class="ctag2 t-new">NEW</span>' : '',
    res.opened ? T_OPENED : '',
    res.bestUp ? '<span class="ctag2 t-evo">最高品質 更新</span>' : '',
    res.ctUp ? '<span class="ctag2 t-pair">最大カラット 更新</span>' : '',
  ].join('');
  const mUp = res.mAfter > res.mBefore;
  // もう一度：選べる原石なら同じ宝石の原石の残り
  const left = res.pick ? (save.pickRough || {})[pickKey(res.gemId, res.tier)] || 0 : save.rough[res.tier] || 0;
  const node = el(`<div class="screen dim reveal-screen">
    <div class="rays"></div>
    <div class="rv-gem"><img src="${gemIcon(res.gemId, 200)}" style="filter:drop-shadow(0 0 28px ${col})"></div>
    <div class="rv-grade">${gradeBadge(res.grade, true)}</div>
    <div class="rv-name">${g.jp}<small>${g.en}</small></div>
    <div class="rv-sub">${wordTag(res.gemId)}<span class="rv-ct">${res.ct.toFixed(2)} ct</span></div>
    <div class="rv-tags">${tags}</div>
    <div class="panel rv-m">
      <div class="rrow2"><span>練度</span><b>${res.mBefore} → ${res.mAfter}${mUp ? ' <span class="up">UP</span>' : ''}</b></div>
      <div class="rrow2"><span>ボーナス</span><b>${gemBonusText(res.gemId, res.mAfter)}</b></div>
      <div class="rrow2 muted"><span>精度</span><b>${Math.round(score * 100)}%</b></div>
    </div>
    <div class="rbtns">
      <button class="btn big primary" id="again" ${left > 0 && save.coins >= R.cost ? '' : 'disabled'}>もう一度<span class="sub">${res.pick ? `${g.jp}の` : ''}${R.short} ×${left}</span></button>
      <button class="btn" id="back2">戻る</button>
    </div>
  </div>`);
  show(node);
  guard($('.rbtns', node), 900);
  // 演出
  const big = res.grade >= 3;
  if (res.grade === 4) { audio.bigWin(); haptic(); } else if (big) { audio.levelUp(); haptic(); } else audio.chestOpen();
  node.classList.add(`rv-g${res.grade}`);
  metaAch();
  refreshCoinPill();
  $('#again', node).onclick = () => { audio.select(); startPolish(res.tier, false, res.pick ? res.gemId : null); };
  $('#back2', node).onclick = () => { audio.tap(); showAtelier('polish'); };
  cornerBtn(node, $('#back2', node), '‹', 900);
}

// ---------------------------------------------------------------- コレクションタブ

// ボーナスの一覧をシートで出す（名前と値の 2 列）
function bonusSheet(title, stats) {
  const rows = Object.entries(stats).map(([k, v]) => {
    const t = statText(k, v), m = t.match(/^(.*)\s(\S+)$/);
    return [m ? m[1] : t, m ? m[2] : ''];
  // 値が長いもの（エゾヒグマの「最大HPの〇%まで」）は、最後に横幅いっぱいで置く
  }).sort((a, b) => (a[1].length > 8) - (b[1].length > 8)).map(([a, b]) => `<div class="sht-kv ${b.length > 8 ? 'wide' : ''}"><span>${a}</span><b>${b}</b></div>`).join('');
  openSheet(`<div class="sht-head"><div><div class="sht-name">${title}</div></div></div>
    <div class="sht-body sht-grid">${rows || '<div class="sht-note">まだボーナスはありません</div>'}</div>
    <div class="sht-acts"><button class="btn" data-close>閉じる</button></div>`);
}
function renderCollection(box) {
  box.innerHTML = '';
  const sum = el(`<div class="panel coll-sum">
    <div class="coll-count"><b>${collectionCount()}</b> / ${COLLECTION_IDS.length}<small>研磨数 ${fmt(save.stats.polished || 0)}</small></div>
    <button class="chip" id="cbonus">練度のボーナス ›</button>
  </div>`);
  $('#cbonus', sum).onclick = () => { audio.tap(); bonusSheet('練度のボーナス', collectionStats()); };
  box.appendChild(sum);
  const grid = el('<div class="coll-grid"></div>');
  for (const id of COLLECTION_IDS) {
    const rec = save.jewels[id];
    const has = rec && rec.n;
    const m = mastery(rec);
    const name = GEMS[id].jp;
    const cell = el(`<button class="coll-cell ${has ? '' : 'none'}" style="--c:${gemColor(id)}">
      <img src="${gemIcon(id, 80)}">
      ${has ? `<span class="cq">${gradeBadge(rec.best)}<span class="cmv"><small>練</small>${m}</span></span>` : ''}
      ${rec && rec.have ? `<span class="chave"><small>所持</small>${rec.have >= 100 ? '99+' : rec.have}</span>` : ''}
      <span class="cm ${name.length >= 9 ? 'xlong' : name.length >= 7 ? 'long' : ''}">${name}</span>
    </button>`);
    cell.onclick = () => { audio.tap(); gemDetail(id); };
    grid.appendChild(cell);
  }
  box.appendChild(grid);
}

// 実在の宝石としての情報（研磨して入手するまでは伏せる）
function factsHtml(id, has) {
  const f = GEM_FACTS[id];
  if (!f) return '';
  const q = '？？？';
  const [lo, hi] = f.h;
  const hs = lo === hi ? `${lo}` : `${lo}〜${hi}`;
  let bar = '';
  for (let i = 1; i <= 10; i++) bar += `<i class="${has && i <= Math.ceil(hi) ? (i <= Math.floor(lo) ? 'on' : 'rng') : ''}"></i>`;
  return `<div class="gd-facts">
    <div class="gd-fh">GEM DATA</div>
    <div class="rrow2"><span>モース硬度</span><b class="gd-hard">${has ? hs : q}<span class="hbar">${bar}</span></b></div>
    <div class="gd-fr"><span>主な産地</span><p>${has ? f.o.split('・').map((s) => `<span class="nw">${s}</span>`).join('・<wbr>') : q}</p></div>
    <div class="gd-fr"><span>名前の由来</span><p>${has ? f.n : q}</p></div>
    <div class="gd-trivia">${has ? `${f.d ? `<p>${f.d}</p>` : ''}<p>${f.t}</p>` : q}</div>
  </div>`;
}

function gemDetail(id) {
  const g = GEMS[id];
  const rec = save.jewels[id];
  const has = rec && rec.n;
  const m = mastery(rec);
  const nm = nextMilestone(rec);
  const next = [];
  if (!has) next.push('研磨して入手すると練度 1');
  else {
    if (rec.best < GRADES.length - 1) next.push(`品質 ${GRADES[rec.best + 1].id} 以上で練度 +1`);
    if (nm) next.push(`研磨数 ${nm} で練度 +1（現在 ${rec.n}）`);
  }
  const ov = el(`<div class="screen dim at-over">
    <div class="panel gem-detail" style="--c:${gemColor(id)}">
      <div class="gd-top">
        <div class="gd-art"><img src="${gemIcon(id, 120)}" style="${has ? `filter:drop-shadow(0 0 16px ${gemColor(id)})` : 'filter:grayscale(1) brightness(.35)'}">${has ? `<button class="gd-loupe" aria-label="鑑賞モード">${LOUPE}</button>` : ''}</div>
        <div>
          <div class="gd-name">${g.jp}</div>
          <div class="gd-en">${g.en}</div>
          ${wordTag(id)}
        </div>
      </div>
      ${has && hasRaw(id) ? `<div class="rrow2"><span>見た目</span>${facePick(id)}</div>` : ''}
      <div class="rrow2"><span>最高品質</span><b>${has ? gradeBadge(rec.best) : '—'}</b></div>
      <div class="rrow2"><span>最大カラット</span><b>${has ? rec.ct.toFixed(2) + ' ct' : '—'}</b></div>
      <div class="rrow2"><span>所持数</span><b>${jewelStock(id)}</b></div>
      <div class="rrow2"><span>研磨数</span><b>${has ? rec.n : 0}</b></div>
      <div class="rrow2"><span>練度</span><b>${m} / ${MASTERY_MAX} ${pips(m)}</b></div>
      <div class="rrow2"><span>ボーナス</span><b>${m ? gemBonusText(id, m) : '—'}</b></div>
      <div class="gd-next">${next.length ? next.join('<br>') : '練度は最大です'}</div>
      ${CHARACTERS[id] && !save.unlocked[id] ? `<div class="gd-next gd-weapon">ウェポンの解放：${charUnlockText(id)}</div>` : ''}
      ${g.lore ? `<div class="gd-lore">${has ? g.lore : ''}</div>` : ''}
      ${factsHtml(id, has)}
      <div class="pfoot"><button class="btn" id="ok">閉じる</button></div>
    </div></div>`);
  $('#screens').appendChild(ov);
  $('#ok', ov).onclick = () => { audio.tap(); ov.remove(); };
  cornerBtn(ov, $('#ok', ov));
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  // 持っている宝石は、その場で描いて揺らす。虫眼鏡（と宝石）を押すと鑑賞モード
  if (!has) return;
  const img = $('.gd-top img', ov);
  mountLiveGem(img, id);
  bindFace(ov, id, () => mountLiveGem(img, id));
  const loupe = $('.gd-loupe', ov);
  if (!liveGemOk(id)) { loupe.remove(); return; }
  $('.gd-art', ov).classList.add('can-view');
  $('.gd-art', ov).onclick = () => { audio.select(); openGemView(id, () => { syncFace(ov, id); mountLiveGem(img, id); }); };
}


// ---------------------------------------------------------------- 百獣
function renderBeasts(box) {
  box.innerHTML = '';
  const bs = beastStats(), pack = beastIds(save);
  const sum = el(`<div class="panel coll-sum"><div class="coll-count"><b>${pack.filter((id) => beastLevel(id)).length}</b> / ${pack.length}<small>召喚</small></div>
    <button class="chip" id="bbonus">百獣のボーナス ›</button></div>`);
  // 与ダメージは画面にだけ 5 倍で出す（legends-data.js の DMG_SHOW）
  $('#bbonus', sum).onclick = () => { audio.tap(); bonusSheet('百獣のボーナス', bs.dmgUp ? { ...bs, dmgUp: bs.dmgUp * DMG_SHOW } : bs); };
  box.appendChild(sum);
  const grid = el('<div class="beast-grid"></div>');
  for (const id of pack) {
    const lv = beastLevel(id);
    const n = jewelStock(id), ready = beastSteps(id) > 0;
    const cell = el(`<button class="beast-cell ${lv ? '' : 'none'} ${ready ? 'ready' : ''}" style="--c:${gemColor(id)}">
      <img src="${beastIcon(id, 96)}">
      <span class="bn">${BEASTS[id].name}</span>
      <span class="bl">${lv ? `Lv ${lv}` : '未召喚'}</span>
      <span class="bh"><img src="${gemIcon(id, 32)}">${n}</span>
      ${ready ? `<b class="mn-badge">${lv ? '強化' : '召喚'}</b>` : ''}
    </button>`);
    cell.onclick = () => { audio.tap(); beastDetail(id); };
    grid.appendChild(cell);
  }
  box.appendChild(grid);
}

function beastDetail(id) {
  const B = BEASTS[id], g = GEMS[id];
  const ov = el(`<div class="screen dim at-over"><div class="panel gem-detail beast-detail" style="--c:${gemColor(id)}"></div></div>`);
  const box = $('.panel', ov);
  // 使う値の調節（beasts.js の set）：0.5% 刻み。右端は最大で、強化すると一緒に伸びる
  const units = () => Math.round(beastValue(id) * 200);
  // 強化しても画面は出し直さず、変わったところだけ書き換える
  const draw = () => {
    // k：1 回で上がるレベルの数（Lv が BEAST_BULK を超えたら、持っている分をまとめて）
    const lv = beastLevel(id), n = jewelStock(id), k = beastSteps(id), bulk = lv > BEAST_BULK;
    setHTML(box, `<div class="bd-art ${lv ? '' : 'none'}"><img src="${beastIcon(id, 200)}"></div>
      <div class="gd-name">${B.name}</div>
      <div class="rrow2"><span>レベル</span><b>${lv ? `Lv ${lv}` : '未召喚'}</b></div>
      <div class="rrow2"><span>効果</span><b>${lv ? `<span class="nw">${statText(B.stat, beastUse(id))}</span>` : '—'}</b></div>
      ${B.set && lv ? `<label class="bd-set"><span>調節</span><input type="range" min="0" max="${units()}" step="1" id="bset"><small>最大 ${statText(B.stat, beastValue(id)).split(' ').pop()}</small></label>` : ''}
      <div class="rrow2"><span>${lv ? '強化後' : '召喚後'}</span><b>${bulk && k ? `<small class="bd-to nw">Lv ${lv + k}</small> ` : ''}<span class="nw">${statText(B.stat, beastValue(id, lv + (k || 1)))}</span></b></div>
      <div class="rrow2"><span>${g.jp}の所持数</span><b>${fmt(n)}</b></div>
      <div class="pfoot"><button class="btn big primary" id="bup" ${k ? '' : 'disabled'}>${bulk ? '一括で強化' : lv ? '強化' : '召喚'}<span class="sub">${g.jp} ×${fmt(beastPrice(id, k || 1))}</span></button>
      <button class="btn" id="ok">閉じる</button></div>`);
    const r = $('#bset', box);
    if (r) r.value = Math.round(beastUse(id) * 200);
  };
  draw();
  $('#screens').appendChild(ov);
  // 何も変えていなければ、後ろの一覧はそのまま
  let changed = false;
  const close = () => { audio.tap(); ov.remove(); if (changed) reopen('beasts'); };
  cornerBtn(ov, close);
  box.addEventListener('input', (e) => {
    if (e.target.id !== 'bset') return;
    const u = +e.target.value, set = save.beastSet || (save.beastSet = {});
    if (u >= units()) delete set[id]; else set[id] = u / 200;
    changed = true;
    draw();
  });
  box.addEventListener('change', () => persist());
  ov.onclick = (e) => {
    if (e.target === ov || e.target.closest('#ok')) { close(); return; }
    const b = e.target.closest('#bup');
    if (!b || b.disabled) return;
    const first = !beastLevel(id);
    if (!raiseBeast(id)) return;
    changed = true;
    persist();
    metaAch();
    haptic();
    first ? audio.bigWin() : audio.levelUp();
    draw();
    // 召喚は影から現れる動き、強化は絵が軽く弾む動き
    const art = $('.bd-art', box);
    art.classList.remove('pop', 'bump');
    void art.offsetWidth;
    art.classList.add(first ? 'pop' : 'bump');
  };
}

// ---------------------------------------------------------------- オークション
const r100 = (v) => Math.round(v / 100) * 100;
const rnd = (a, b) => a + Math.random() * (b - a);
const ROUGH_ORDER = ['mystic', 'large', 'rough', 'shard'];

// 詰め合わせの絵に積む 3 つの原石：入っている種類を 1 つずつ（良い順）、残りは数の多い種類で埋める
function bundleStones(rough) {
  const ts = ROUGH_ORDER.filter((t) => rough[t]);
  const out = ts.slice(0, 3);
  const most = [...ts].sort((a, b) => rough[b] - rough[a])[0];
  while (out.length < 3) out.push(most);
  return out;
}
// 品の絵と名前（宝石：品質とカラット ／ 詰め合わせ：原石の山と中身）
function lotArt(lot, size) {
  if (lot.kind === 'bundle') {
    // 3 つの原石を三角に積む（奥の左右 2 つ → 手前の真ん中に一番良い石）
    const [front, ...back] = bundleStones(lot.rough);
    const img = (t, k) => `<img class="b${k}" src="${roughIcon(t, ROUGH[t].color, size)}" alt="">`;
    return `<div class="lot-art bundle" style="--c:${ROUGH[front].color}">${img(back[0], 1)}${img(back[1], 2)}${img(front, 0)}</div>`;
  }
  return `<div class="lot-art" style="--c:${gemColor(lot.gem)}"><img src="${gemIcon(lot.gem, size)}"></div>`;
}
// fit：カタログの狭い列では、名前を 1 行に収める（単語の途中で折れないよう、入らなければ字を小さくする）
function lotName(lot, fit = false) {
  const nm = (t) => (fit ? `<span class="fit" data-lines="1"><b>${t}</b></span>` : t);
  if (lot.kind === 'bundle') return `${nm('原石の詰め合わせ')}<small>${ROUGH_ORDER.filter((t) => lot.rough[t]).map((t) => `<span class="nw">${ROUGH[t].short} ×${lot.rough[t]}</span>`).join('')}</small>`;
  const g = GEMS[lot.gem];
  return `${nm(g.jp)}<small>${gradeBadge(lot.grade)} <span class="rv-ct">${lot.ct.toFixed(2)} ct</span></small>`;
}
// 研磨コレクションに対して新しいか（未所持・最高品質・最大カラットの更新）
function lotTags(lot) {
  if (lot.kind === 'bundle') return '';
  const rec = save.jewels[lot.gem];
  if (!rec || !rec.n) return '<span class="ctag2 t-new">未所持</span>';
  return [lot.grade > rec.best ? '<span class="ctag2 t-evo">最高品質 更新</span>' : '', lot.ct > rec.ct ? '<span class="ctag2 t-pair">最大カラット 更新</span>' : ''].join('');
}
// ライバルの席：印・名前・財布の残り・この品への欲しがり具合
function rivalSeat(sess, lot, r) {
  const s = sess.rivals[r.id];
  const want = lot ? lot.want[r.id] : 0;
  return `<div class="seat" data-r="${r.id}" style="--rc:${r.color}">
    <div class="seat-face"><b>${r.mark}</b></div>
    <div class="seat-name">${r.name}</div>
    <div class="seat-wallet"><i style="width:${Math.max(0, (s.left / s.budget) * 100)}%"></i></div>
    ${lot ? `<div class="seat-want w${want >= 1.15 ? 3 : want >= 0.95 ? 2 : 1}">${wantLabel(want)}</div>` : ''}
    <div class="seat-bub"></div>
  </div>`;
}

// 上位工房「裏オークション」を解放していれば、表と裏を切り替えるタブを出す
function auctionTabs(box, black) {
  if (!upperLv('blackAuction')) return;
  const t = el(`<div class="tabs sub">
    <button class="tab ${black ? '' : 'on'}" data-t="auction">オークション</button>
    <button class="tab ${black ? 'on' : ''}" data-t="auction2">裏オークション${!black && save.auction2 && save.auction2.lots && save.auction2.lots[save.auction2.cur] && !save.auction2.seen ? '<i class="tab-new">NEW</i>' : ''}</button>
  </div>`);
  t.querySelectorAll('.tab').forEach((b) => (b.onclick = () => { audio.tap(); if (!b.classList.contains('on')) showAtelier(b.dataset.t); }));
  box.appendChild(t);
}

// 競りに入るのに要るコイン（始めの値の、いちばん小さい上乗せ）。足りなければ参加のボタンを押せなくする
const joinNeed = (lot) => Math.ceil(startPrice(lot) * 1.05);
const canJoin = (lot) => save.coins >= joinNeed(lot);
// カタログ：この回の 3 点と、ライバル。今の品は「競りに参加」か「見送る」
function renderAuction(box, black) {
  if (black && !upperLv('blackAuction')) black = false;
  const sess = currentSession(black);
  // 開いた回は NEW の印を消す（ハブのカードと下のメニュー）
  sess.seen = true;
  persist();
  const R = rivalsOf(black);
  const lot = sess.lots[sess.cur];
  const tab = black ? 'auction2' : 'auction';
  const status = (l, i) => (l.state === 'won' ? `<b class="ls won">落札 ${fmt(l.price)}</b>`
    : l.state === 'lost' ? `<b class="ls lost">${R.find((r) => r.id === l.winner).name}が<br>${fmt(l.price)}&nbsp;で落札</b>`
      : l.state === 'unsold' ? '<b class="ls">不成立</b>' : i === sess.cur ? '<b class="ls now">NOW</b>' : '<b class="ls">待機</b>');
  box.innerHTML = '';
  auctionTabs(box, black);
  box.insertAdjacentHTML('beforeend', `<div class="panel auc-cat ${black ? 'black' : ''}">
    <div class="label">${black ? 'BLACK MARKET' : 'AUCTION'}　・　${lot ? `LOT ${sess.cur + 1} / ${sess.lots.length}` : '閉会'}</div>
    <div class="cat-lots">${sess.lots.map((l, i) => `<div class="cat-lot ${i === sess.cur ? 'cur' : ''} ${l.state}">
      <span class="cat-no">LOT ${i + 1}</span>${lotArt(l, 72)}
      <div class="cat-body"><div class="cat-name">${lotName(l, true)}</div><div class="cat-est">予想 ${fmt(r100(l.est * 0.8))} 〜 ${fmt(r100(l.est * 1.3))}</div><div class="rv-tags">${l.state === 'open' ? lotTags(l) : ''}</div></div>
      ${status(l, i)}
    </div>`).join('')}</div>
    <div class="label" style="margin-top:6px">RIVALS${lot ? `　・　LOT ${sess.cur + 1} への関心` : ''}</div>
    <div class="seats">${R.map((r) => rivalSeat(sess, lot, r)).join('')}</div>
    ${lot ? `<div class="cat-btns"><button class="btn" id="auc-pass">見送る</button>${canJoin(lot) ? '<button class="btn big primary" id="auc-go">競りに参加</button>' : `<button class="btn big auc-short" disabled>コイン不足<span class="sub">参加必要額 ${fmt(joinNeed(lot))}</span></button>`}</div>`
    : '<div class="at-note" style="text-align:center">この回は終了。ランを 1 回終えると次の回が開きます。</div>'}
  </div>`);
  fitText(box);
  if (!lot) return;
  const go = $('#auc-go', box);
  if (go) go.onclick = () => { audio.select(); startBidding(sess, lot, black); };
  $('#auc-pass', box).onclick = () => {
    audio.tap();
    const res = settleWithoutYou(sess, lot, black);
    sess.cur++;
    persist();
    reopen(tab);
    if (res) toast(`LOT ${sess.cur}`, `${res.rival.name}が ${fmt(res.price)} コインで落札`, 'AUCTION');
  };
}

// 競り：幕と照明の会場。ライバルは上限まで競り上げ、ハンマーの時間が切れたら最高額で落札
function startBidding(sess, lot, black) {
  const HAM = 4; // ハンマーの時間（入札のたびに戻る）
  const tab = black ? 'auction2' : 'auction';
  const R = rivalsOf(black);
  const st = { price: startPrice(lot), leader: null, hammer: HAM, over: false, you: false, hold: true };
  const rivals = R.map((r) => ({ ...r, max: rivalMax(sess, lot, r), next: rnd(0.3, 1.2), out: false }));
  const node = el(`<div class="screen auc-hall ${black ? 'black' : ''}">
    <div class="hall-curtain l"></div><div class="hall-curtain r"></div><div class="hall-spot"></div>
    <div class="auc-top"><span class="en">${black ? 'BLACK AUCTION' : 'AUCTION'}</span><small>LOT ${sess.cur + 1} / ${sess.lots.length}</small></div>
    <div class="hall-stage">${lotArt(lot, 160)}<div class="hall-ped"></div></div>
    <div class="auc-name">${lotName(lot)}</div>
    <div class="rv-tags">${lotTags(lot)}</div>
    <div class="auc-board"><small>現在の価格</small><b id="ap">0</b><span id="al"></span></div>
    <div class="auc-ham"><div class="gavel" id="gv"><i></i><b></b></div><div class="ham-bar"><i id="ah"></i></div><span id="ahl"></span></div>
    <div class="seats hall" id="ar">${R.map((r) => rivalSeat(sess, lot, r)).join('')}</div>
    <div class="auc-bids" id="ab"></div>
    <div class="hall-foot"><span>所持コイン <b>${fmt(save.coins)}</b></span><button class="btn small" id="aq">見送る</button></div>
  </div>`);
  show(node);
  // 宝石の品は、その場で描いて揺らす（落札の画面に移っても続ける）
  if (lot.kind !== 'bundle') mountLiveGem($('.hall-stage .lot-art img', node), lot.gem);
  const bids = [[0.05, '小刻み'], [0.1, '強気'], [0.25, '勝負']];
  const price = $('#ap', node), lead = $('#al', node), hamBar = $('#ah', node), hamLbl = $('#ahl', node), gavel = $('#gv', node);
  const seat = (r) => $(`.seat[data-r="${r.id}"]`, node);
  const bubble = (r, t) => {
    const s = seat(r);
    const b = $('.seat-bub', s);
    b.textContent = t;
    s.classList.remove('raise'); void s.offsetWidth; s.classList.add('raise');
  };
  const renderSeats = () => rivals.forEach((r) => { const s = seat(r); s.classList.toggle('out', r.out); s.classList.toggle('lead', st.leader === r); });
  const renderBids = () => {
    $('#ab', node).innerHTML = bids.map(([k, n], i) => { const v = r100(st.price * (1 + k)); return `<button class="btn gold" data-i="${i}" ${st.over || st.leader === 'you' || v > save.coins ? 'disabled' : ''}>${n}<span class="sub">+${Math.round(k * 100)}%　${fmt(v)}</span></button>`; }).join('');
    $('#ab', node).querySelectorAll('button').forEach((b) => (b.onclick = () => {
      if (st.over || st.leader === 'you') return;
      const k = bids[+b.dataset.i][0];
      const v = r100(st.price * (1 + k));
      if (v > save.coins) return;
      audio.coin(); haptic();
      if (!st.you) { lot.joined = true; persist(); $('#aq', node).textContent = '降りる'; }
      st.you = true;
      place('you', v);
      // 大きく競り上げると、上限が近いライバルは気圧されて降りることがある
      for (const r of rivals) {
        if (r.out) continue;
        if (v >= r.max || (k >= 0.25 && v > r.max * 0.85 && Math.random() < 0.5)) { r.out = true; bubble(r, v >= r.max ? '降り' : '撤退'); }
        else r.next = Math.min(r.next, rnd(0.4, 1.3));
      }
      renderSeats();
    }));
  };
  const place = (who, v) => {
    st.price = v; st.leader = who; st.hammer = HAM;
    price.textContent = fmt(v);
    price.classList.remove('bump'); void price.offsetWidth; price.classList.add('bump');
    if (who === 'you') { lead.textContent = '最高額（あなた）'; lead.style.color = '#5dff9a'; }
    else { lead.textContent = `${who.name}が最高額`; lead.style.color = who.color; audio.tap(); }
    renderSeats(); renderBids();
  };
  price.textContent = fmt(st.price);
  lead.textContent = '開始価格';
  renderSeats(); renderBids();
  let last = performance.now(), phase = 0;
  const frame = (now) => {
    if (!node.isConnected || st.over) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (st.hold) { requestAnimationFrame(frame); return; }
    for (const r of rivals) {
      if (r.out || st.leader === r) continue;
      r.next -= dt;
      if (r.next > 0) continue;
      r.next = rnd(...r.wait);
      const k = rnd(...r.step);
      const v = r100(st.price * (1 + k));
      // 上限を超えるか、成金は相場を超えると降りやすい
      if (v > r.max || (r.rash && st.price > lot.est * 0.85 && Math.random() < 0.5)) { r.out = true; bubble(r, '降り'); renderSeats(); continue; }
      bubble(r, `+${Math.round(k * 100)}%`);
      place(r, v);
    }
    // 誰も競らなくなったら、ハンマーを早める
    if (st.leader && st.leader !== 'you' && rivals.every((r) => r.out || r === st.leader) && !st.you) st.hammer = Math.min(st.hammer, 1.2);
    st.hammer -= dt;
    hamBar.style.transform = `scaleX(${Math.max(0, st.hammer / HAM)})`;
    const ph = st.hammer > 2.6 ? 0 : st.hammer > 1.3 ? 1 : st.hammer > 0 ? 2 : 3;
    if (ph !== phase) {
      phase = ph;
      hamLbl.textContent = ['', 'GOING ONCE…', 'GOING TWICE…', 'SOLD!'][ph];
      if (ph) { gavel.classList.remove('hit'); void gavel.offsetWidth; gavel.classList.add('hit'); }
      if (ph === 1 || ph === 2) audio.countTick();
    }
    if (st.hammer <= 0 && st.leader) { finish(); return; }
    if (st.hammer <= 0) {
      // 開始価格で誰も入らなければ流れる
      if (rivals.every((r) => r.out || r.max <= st.price)) { st.over = true; lot.state = 'unsold'; sess.cur++; persist(); showAtelier(tab); toast(`LOT ${sess.cur}`, '入札なし・不成立', 'AUCTION'); return; }
      st.hammer = HAM;
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  // 初めてのときの説明の間は、競りの時計を止めておく
  pageTip(node, 'bid', { done: () => { st.hold = false; } });
  $('#aq', node).onclick = () => {
    audio.tap();
    st.over = true;
    // 見送る・降りる：残りのライバルどうしで決まる
    const res = settleWithoutYou(sess, lot, black, st.you ? st.price : startPrice(lot));
    sess.cur++;
    persist();
    showAtelier(tab);
    if (res) toast(`LOT ${sess.cur}`, `${res.rival.name}が ${fmt(res.price)} コインで落札`, 'AUCTION');
  };
  function finish() {
    st.over = true;
    renderBids();
    const won = st.leader === 'you';
    audio.bigWin(); haptic();
    let r = null;
    lot.price = st.price;
    if (won) { save.coins -= st.price; r = awardLot(lot); lot.state = 'won'; save.stats.auctionWins = (save.stats.auctionWins || 0) + 1; }
    else { lot.state = 'lost'; lot.winner = st.leader.id; sess.rivals[st.leader.id].left -= st.price; }
    sess.cur++;
    persist();
    metaAch();
    refreshCoinPill();
    setTimeout(() => {
      const tags = won && r ? [r.isNew ? '<span class="ctag2 t-new">NEW</span>' : '', r.opened ? T_OPENED : '', r.bestUp ? '<span class="ctag2 t-evo">最高品質 更新</span>' : '', r.ctUp ? '<span class="ctag2 t-pair">最大カラット 更新</span>' : ''].join('') : '';
      const ov = el(`<div class="screen reveal-screen auc-sold ${black ? 'black' : ''} ${won ? 'won' : ''}">
        <div class="rays-clip"><div class="rays"></div></div>
        <div class="sold-stamp">SOLD</div>
        <div class="sub-title">${won ? `${fmt(st.price)} コインで落札` : `${st.leader.name}が ${fmt(st.price)} コインで落札`}</div>
        <div class="hall-stage">${lotArt(lot, 160)}<div class="hall-ped"></div></div>
        <div class="auc-name">${lotName(lot)}</div>
        <div class="rv-tags">${tags}</div>
        <button class="btn big primary" id="aok">${sess.cur < sess.lots.length ? `次の品へ（LOT ${sess.cur + 1}）` : '閉じる'}</button>
      </div>`);
      $('#screens').appendChild(ov);
      if (lot.kind !== 'bundle') mountLiveGem($('.hall-stage .lot-art img', ov), lot.gem);
      guard($('#aok', ov), 600);
      $('#aok', ov).onclick = () => { audio.tap(); showAtelier(tab); };
    }, 900);
  }
}
