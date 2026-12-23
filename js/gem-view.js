// =====================================================================
//  宝石の鑑賞画面（コレクションの宝石の詳細と、伝説の宝石の詳細から開く）
//  大きな宝石をその場で描き（gem-gl.js の mountLiveGem に ctl を渡す）、ドラッグで回す・2 本指で拡大・
//  スライダーで明るさ・ファイア・きらめきを変える。値は保存しない
// =====================================================================
import { GEMS } from './data.js';
import { gemIcon } from './render.js';
import { gemLook, mountLiveGem, hasRaw, isRaw, setRaw } from './gem-gl.js';
import { el, $, topbar, gemColor } from './ui.js';
import { audio } from './audio.js';

const ZOOM_MAX = 3;
const PITCH_MAX = 90;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// スライダー：[キー, 名前, 最小, 最大, 刻み]
const SLIDERS = [
  ['exp', '明るさ', 0.3, 2.2, 0.05],
  ['fire', 'ファイア', 0, 4, 0.1],
  ['glint', 'きらめき', 0, 1.5, 0.05],
];
const defaults = (g) => ({ exp: g.exp || 1.2, fire: g.fire == null ? 1.6 : g.fire, glint: 0.6 });

// 虫眼鏡のアイコン
export const LOUPE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="6.2" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M14.6 14.6 20.5 20.5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>';

// カットした姿と原石の姿がある宝石の、切り替えのボタン（宝石の詳細と鑑賞画面。ない宝石では空）。押すと姿を変えて onPick を呼ぶ
export const facePick = (id) => (hasRaw(id) ? `<span class="face-pick">${[['カット', false], ['原石', true]].map(([t, raw]) => `<button class="chip ${isRaw(id) === raw ? 'on' : ''}" data-raw="${+raw}">${t}</button>`).join('')}</span>` : '');
// 今の姿のボタンに印を付ける（鑑賞画面で変えて戻ったときにも呼ぶ）
export const syncFace = (root, id) => root.querySelectorAll('.face-pick .chip').forEach((b) => b.classList.toggle('on', isRaw(id) === (b.dataset.raw === '1')));
export function bindFace(root, id, onPick) {
  for (const b of root.querySelectorAll('.face-pick .chip')) {
    b.onclick = () => {
      const raw = b.dataset.raw === '1';
      if (isRaw(id) === raw) return;
      audio.select();
      setRaw(id, raw);
      syncFace(root, id);
      onPick();
    };
  }
}

// onClose：閉じたあとに呼ぶ（下の画面の宝石を描き直すため）。meta：GEMS にない石（伝説の宝石）の名前と色 { en, jp, color }
export function openGemView(id, onClose, meta) {
  const look = gemLook(id), g = meta || GEMS[id] || (look && look.meta);
  if (!g || !look) return;
  const clear = look.mode === 'trace';
  const S = { yaw: 0, pitch: 0, zoom: 1, ...defaults(look), rock: true, drag: false, vx: 0, vy: 0, clock: 0, hue: 0, at: 0, dirty: true, still: false };
  // ファイアの強い石（チタナイト）は元の値がふつうの上限を超えるので、その石だけ上限を広げる
  const sliders = SLIDERS.filter(([k]) => k !== 'fire' || clear).map(([k, name, lo, hi, st]) => [k, name, lo, Math.max(hi, k === 'fire' ? S.fire * 1.5 : 0), st]);
  const node = el(`
    <div class="screen gem-view" style="--c:${meta ? meta.color : gemColor(id)}">
      ${topbar(g.en, g.jp, '', 'collection#view')}
      <div class="gv-stage"><img class="gv-gem" src="${gemIcon(id)}" alt="" draggable="false"></div>
      <div class="gv-ctl">
        ${hasRaw(id) ? `<div class="gv-face"><span>見た目</span>${facePick(id)}</div>` : ''}
        ${sliders.map(([k, name, lo, hi, st]) => `<label class="gv-sl"><span>${name}</span><input type="range" data-k="${k}" min="${lo}" max="${hi}" step="${st}"><output></output></label>`).join('')}
        <div class="gv-btns"><button class="btn small" id="gvrock">ゆらす</button><button class="btn small" id="gvreset">リセット</button></div>
      </div>
    </div>`);
  $('#screens').appendChild(node);
  const stage = $('.gv-stage', node);

  // スライダーの表示（つまみの位置まで色を塗る・数値）を今の値に合わせる
  const paint = (inp) => {
    const v = S[inp.dataset.k];
    inp.style.setProperty('--p', `${((v - inp.min) / (inp.max - inp.min)) * 100}%`);
    inp.nextElementSibling.textContent = v.toFixed(2);
  };
  const syncUi = () => {
    for (const inp of node.querySelectorAll('.gv-sl input')) {
      inp.value = S[inp.dataset.k];
      paint(inp);
    }
    $('#gvrock', node).classList.toggle('on', S.rock);
  };
  syncUi();
  for (const inp of node.querySelectorAll('.gv-sl input')) {
    inp.oninput = () => {
      S[inp.dataset.k] = +inp.value;
      paint(inp);
      S.dirty = true;
    };
  }
  $('#gvrock', node).onclick = () => { audio.tap(); S.rock = !S.rock; S.dirty = true; syncUi(); };
  $('#gvreset', node).onclick = () => {
    audio.tap();
    Object.assign(S, { yaw: 0, pitch: 0, zoom: 1, vx: 0, vy: 0, clock: 0, hue: 0, ...defaults(gemLook(id)), dirty: true });
    syncUi();
  };
  const close = () => {
    node.remove();
    if (onClose) onClose();
  };
  $('#back', node).onclick = () => { audio.tap(); close(); };

  // 回す（1 本指）・拡大（2 本指・ホイール）。離したときの勢いで少し回り続ける
  const pts = new Map();
  let pinch = null, lastT = 0;
  const dist = () => { const [a, b] = [...pts.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  stage.addEventListener('pointerdown', (e) => {
    stage.setPointerCapture(e.pointerId);
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    S.drag = true;
    S.vx = S.vy = 0;
    lastT = e.timeStamp;
    if (pts.size === 2) pinch = { d: dist(), z: S.zoom };
  });
  stage.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (pinch) {
      if (pts.size >= 2) S.zoom = clamp(pinch.z * dist() / pinch.d, 1, ZOOM_MAX);
    } else {
      const ay = dx * 0.5, ap = dy * 0.4;
      S.yaw += ay;
      S.pitch = clamp(S.pitch + ap, -PITCH_MAX, PITCH_MAX);
      const dt = (e.timeStamp - lastT) / 1000;
      if (dt > 0) {
        S.vx = S.vx * 0.5 + (ay / dt) * 0.5;
        S.vy = S.vy * 0.5 + (ap / dt) * 0.5;
      }
      lastT = e.timeStamp;
    }
    S.dirty = true;
  });
  const up = (e) => {
    if (!pts.delete(e.pointerId)) return;
    if (pinch) {
      // 2 本指を離したら、残りの指では回さない（拡大のあとに急に回らないように）
      S.vx = S.vy = 0;
      if (!pts.size) pinch = null;
    }
    if (pts.size) return;
    S.drag = false;
    if (e.timeStamp - lastT > 80) S.vx = S.vy = 0;
    const v = Math.hypot(S.vx, S.vy);
    if (v > 720) { S.vx *= 720 / v; S.vy *= 720 / v; }
    S.dirty = true;
  };
  stage.addEventListener('pointerup', up);
  stage.addEventListener('pointercancel', up);
  stage.addEventListener('wheel', (e) => {
    e.preventDefault();
    S.zoom = clamp(S.zoom * Math.exp(-e.deltaY * 0.002), 1, ZOOM_MAX);
    S.dirty = true;
  }, { passive: false });

  // gem-gl.js の tick から毎回呼ばれ、描く値を返す（動いていなければ、止まった直後の 1 回だけ返す）
  const ctl = {
    frame(now, force) {
      const dt = S.at ? Math.min(0.1, (now - S.at) / 1000) : 0;
      S.at = now;
      let moving = S.drag || S.dirty;
      if (!S.drag && (S.vx || S.vy)) {
        S.yaw += S.vx * dt;
        S.pitch = clamp(S.pitch + S.vy * dt, -PITCH_MAX, PITCH_MAX);
        const k = Math.exp(-dt * 3.5);
        S.vx *= k;
        S.vy *= k;
        if (Math.hypot(S.vx, S.vy) < 4) S.vx = S.vy = 0;
        moving = true;
      }
      if (S.rock && !S.drag) { S.clock += dt; moving = true; }
      // 変色する石の色は、ゆらしている間だけ進む（止めるとその色のまま回して見られる）
      if (S.rock) S.hue += dt;
      if (!moving && !force) {
        if (S.still) return null;
        S.still = true;
      } else {
        S.still = false;
      }
      S.dirty = false;
      return {
        still: S.still,
        rockT: 10 * Math.sin(S.clock * 0.9),
        rockS: 14 * Math.cos(S.clock * 0.6),
        sec: S.hue,
        o: { yaw: S.yaw, pitch: S.pitch, zoom: S.zoom, exp: S.exp, fire: S.fire, glint: S.glint },
      };
    },
  };
  mountLiveGem($('.gv-gem', node), id, ctl);
  bindFace(node, id, () => {
    Object.assign(S, { ...defaults(gemLook(id)), dirty: true });
    syncUi();
    mountLiveGem($('.gv-gem', node), id, ctl);
  });
}
