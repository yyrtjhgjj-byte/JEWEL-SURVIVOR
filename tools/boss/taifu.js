// 大風：家々を吹き壊す巨大な鳥。体を大きく傾けて急旋回し、振り向いて鳴く。まわりに屋根瓦と柱が巻き上がる
import { D2R, Scene, feather, glow, ink, path, paint, shade, solid, maskOf, css, tone, lerp, rng, fbm, GOLD } from './kit.js';
import { Rig, form } from './rig.js';
import { plume, plumage, birdHead } from './bird.js';
import { use, wing } from './cat.js';

const C = ['#03060e', '#1a2740', '#4a6484', '#a0bcd0', '#f4fcff'], BY = ['#0c1424', '#4c6480', '#a4bccc', '#eef8fc', '#ffffff'], SM = ['#04121e', '#0c4a60', '#28a0b4', '#96ecec', '#ffffff'], TL = ['#060810', '#2a3448', '#5c6c84', '#a4b4c4', '#eef4f8'], WD = ['#120804', '#4c2a14', '#94602e', '#d8a868', '#fff0cc'], RIM = '#b0f0ff';
export function taifu() {
  const S = new Scene(), r = rng(12), R = new Rig({ yaw: -46, pitch: 24, k: 60, c: [455, 530], at: [0, 0, 0], eye: 15 }), B = R.sub([0, 0, 0], 0, 4, -30);
  use({ F: C, WH: BY, ST: C, WG: C, EY: ['#fff', '#fff', '#fff'], GEM: null, NS: C });
  // 渦を巻く風。k 半径（画素）、a0〜a1 度
  const gust = (k, a0, a1, w, al, col = '#d8f8ff', cy = 0) => { const P = Array.from({ length: 12 }, (_, i) => { const t = i / 11, a = lerp(a0, a1, t) * D2R, q = k * (1 + 0.1 * t); return [500 + Math.cos(a) * q, 520 + cy + Math.sin(a) * q * 0.72]; }); ink(S.x, P, w * 2.4, css(col, al * 0.35), 0.1, 0); ink(S.x, P, w, css(col, al), 0.1, 0); };
  // 巻き上がる瓦・柱・板
  const tile = (X, Y, a, k, g = 1) => { const c = Math.cos(a), s = Math.sin(a), P = (l) => l.map(([u, v, q]) => [X + (u * c - v * s) * k, Y + (u * s + v * c) * k, q]), l = P([[-20, -12, 1], [0, -20], [20, -12, 1], [21, 12, 1], [0, 4], [-21, 12, 1]]), f = shade(solid(maskOf((x) => { path(x, l); x.fill(); }), 9 * k, [[...P([[-6, -10]])[0].slice(0, 2), ...P([[-6, 4]])[0].slice(0, 2), 8 * k, 8 * k]]), { soft: 1.6 }); S.layer((x) => paint(x, f, TL, { gain: g, tex: (u, v) => (fbm(u * 0.12, v * 0.12) - 0.5) * 0.3 }), { ol: 3, sh: 0 }); };
  const beam = (X, Y, a, l, w, g = 1) => { const c = Math.cos(a), s = Math.sin(a), P = (q) => q.map(([u, v]) => [X + u * c - v * s, Y + u * s + v * c, 1]), L = P([[-l, -w], [-l * 0.3, -w * 1.05], [l * 0.82, -w], [l * 1.06, -w * 0.4], [l * 0.86, -w * 0.1], [l * 1.1, w * 0.3], [l * 0.84, w], [-l * 0.9, w], [-l * 1.12, w * 0.4], [-l * 0.94, 0]]), f = shade(solid(maskOf((x) => { path(x, L); x.fill(); }), w * 0.9), { soft: 1.6 }); S.layer((x) => { paint(x, f, WD, { gain: g, tex: (u, v) => { const p = -(u - X) * s + (v - Y) * c; return (fbm(p * 0.5, ((u - X) * c + (v - Y) * s) * 0.03) - 0.5) * 0.6; } }); }, { ol: 3, sh: 0 }); };
  glow(S.x, 500, 480, 470, '#3a9ac8', 0.32);
  for (const [k, a, b, w, al] of [[430, 150, 330, 9, 0.5], [390, 170, 300, 5, 0.6], [340, 200, 350, 6, 0.4], [455, 190, 260, 4, 0.55]]) gust(k, a, b, w, al);
  tile(840, 130, 0.7, 1.3, 0.75); tile(150, 210, -0.4, 1.1, 0.7); beam(690, 90, -0.5, 62, 9, 0.7); tile(905, 300, 2.2, 1.0, 0.7);
  // ---- 尾：扇の羽と、長くたなびく五本の飾り羽
  const tb = B.p(0, 0.1, -1.8);
  S.layer((x) => { for (const [a, l, w, bd, q] of [[-78, 330, 21, 1.0, 0.36], [22, 340, 21, -0.9, 0.38], [-60, 390, 23, 0.8, 0.42], [4, 400, 23, -0.75, 0.44], [-43, 440, 25, 0.5, 0.48], [-13, 440, 25, -0.45, 0.5], [-28, 470, 27, 0.16, 0.56]]) feather(x, tb[0], tb[1], a * D2R, l, w, SM, { bend: bd, lum: q, tip: '#d8ffff', tipA: 0.6, lw: 3 }); }, { ol: 3 });
  S.layer((x) => { for (const i of [-4, 4, -3, 3, -2, 2, -1, 1, 0]) plume(x, B, [i * 0.09, 0.08, -1.3], [i * 0.22, 0.05, -1], 2.5 - Math.abs(i) * 0.12, 0.5, C, { lum: 0.44 + (i % 2 ? 0.04 : 0), bend: i * 0.03, tip: '#bfeaf4', tipA: 0.35 }); }, { ol: 3 });
  // ---- 翼。翼の座標系：y が前、z が下
  const W = B.sub([0, 0.3, 0.45], 0, -80, 0), fe = { tip: '#050a16', tipA: 0.72 };
  wing(S, W, [[-0.5, 0.3, 0], [-1.9, 1.0, -0.5], [-3.2, 1.3, -0.9], [-5.0, 0.6, -1.5]], -1, { lum: 0.44, len: 3.1, a0: 4, a1: -100, feather: fe });
  wing(S, W, [[0.5, 0.3, 0], [1.9, 1.0, -0.4], [3.2, 1.2, -0.5], [4.9, 0.4, -0.7]], 1, { lum: 0.6, len: 3.1, a0: 2, a1: -100, feather: fe });
  // ---- 胴（背中）と首
  const bd = [[0, 0.1, -1.9, 0.3], [0, 0.05, -1.1, 0.6], [0, 0, 0.0, 0.84], [0, 0.05, 1.0, 0.72], [0, 0.4, 1.75, 0.48], [0, 0.85, 2.3, 0.42]];
  plumage(S, form(B, [bd, [[-0.45, 0.2, 0.6, 0.5], [0.45, 0.2, 0.6, 0.5]]], { k: 12, th: 11, auto: false, guides: [B.d([0, 0.9, 1.6], [0, -0.3, -1]), B.d([0, 0.8, 0], [0, 0, -1]), B.d([0.6, 0.4, 0.6], [0.4, 0, -1]), B.d([-0.6, 0.4, 0.6], [-0.4, 0, -1]), B.d([0, 0.5, -1.5], [0, 0, -1])] }), C, { size: 20, gain: 1.02, rim: RIM });
  // ---- 頭：こちらへ振り向く
  const H = B.sub([0.02, 1.12, 2.62], 8, -12, 24, 1.06);
  S.layer((x) => { for (let i = 0; i < 26; i++) { const a = lerp(-190, 10, (i * 7 % 26) / 25) * D2R, c = Math.cos(a), s = Math.sin(a), at = [c * 0.42, s * 0.36, -0.12]; plume(x, H, at, [c * 0.6, s * 0.4 - 0.2, -1], 0.62 + (i % 4) * 0.1, 0.2, BY, { lum: 0.5 + 0.09 * (i % 3) - c * 0.05, bend: c * -0.25, tip: '#1a2740', tipA: 0.5 }); } }, { ol: 2.6, sh: 0.7 });
  // 冠羽：後ろへ長く流れる
  S.layer((x) => { for (const [a, l, w, v, y] of [[-0.2, 1.7, 0.2, -0.34, 0.3], [0.2, 1.8, 0.2, 0.3, 0.3], [-0.1, 2.2, 0.24, -0.16, 0.5], [0.1, 2.3, 0.24, 0.14, 0.52], [0, 2.7, 0.27, 0, 0.72]]) plume(x, H, [a, 0.42, 0.05], [v, y, -1], l, w, SM, { lum: 0.6, bend: v * 0.6 + 0.2, tip: '#ffffff', tipA: 0.4 }); }, { ol: 2.6 });
  birdHead(S, H, { cols: C.map((q, i) => tone(C, Math.min(1, i * 0.25 + (i ? 0.06 : 0)))), rim: RIM, beak: GOLD, open: 34, eye: ['#fff0b0', '#fffbd0', '#ffb81a', '#c84a04'], size: 9, gain: 1.1, long: 1.12, hook: 1.15 });
  // ---- 手前の風と、飛んでくる瓦
  for (const [k, a, b, w, al, cy] of [[410, 30, 165, 11, 0.62, 30], [455, 10, 140, 6, 0.7, 40], [350, 55, 175, 5, 0.6, 60], [300, 20, 100, 4, 0.5, 110]]) gust(k, a, b, w, al, '#e8fcff', cy);
  tile(120, 640, 0.5, 1.7); tile(300, 850, -0.7, 1.4); beam(170, 790, 0.45, 84, 13); tile(860, 760, 1.2, 1.5, 0.95); beam(640, 880, -0.2, 60, 10, 0.9); tile(760, 880, 0.1, 0.9, 0.9);
  S.layer((x) => { for (let i = 0; i < 30; i++) { const a = r() * 6.283, k = 330 + r() * 150, q = 2 + r() * 5; x.save(); x.translate(500 + Math.cos(a) * k, 520 + Math.sin(a) * k * 0.86); x.rotate(r() * 6); x.beginPath(); x.moveTo(-q, -q * 0.6); x.lineTo(q, -q * 0.3); x.lineTo(q * 0.4, q); x.closePath(); x.fillStyle = css(tone(i % 2 ? TL : WD, 0.5 + r() * 0.3)); x.fill(); x.restore(); } }, { ol: 1.6, sh: 0 });
  return S.finish({ edge: '#c0f0ff', edgeA: 0.62, glow: [[500, 480, 490, '#1a6a9a', 0.36]] });
}
