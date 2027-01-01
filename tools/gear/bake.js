// アクセサリーの絵の書き出し（tools/bake.html から使う）。金属（shader.js）と石（js/gem-gl.js）を重ねて、金と銀の 2 枚にする
import { bakeCanvas, GEM_LOOK } from '../../js/gem-gl.js';
import { fragOf } from './shader.js';
import { stoneOf, claws, outlineTex, drape, WORN, OX, add, sub, dot, cross, norm } from './shape.js';
const VS = '#version 300 es\nin vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';
const D2R = Math.PI / 180, SPAN = 1.36;
const cv = document.createElement('canvas'), gl = cv.getContext('webgl2');
gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend');
const progs = {}, CELLS = 64, quads = gl.createBuffer(), LOOP = drape();
function prog(kind) {
  if (progs[kind]) return progs[kind];
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fragOf(kind === 'worn' ? 'neck' : kind, OX, kind === 'worn' ? 34 : 14)]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.bindAttribLocation(p, 0, 'a');
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return (progs[kind] = p);
}
const tone = (x) => { x = Math.max(0, x); const v = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); return Math.pow(Math.min(1, Math.max(0, v)), 1 / 2.2); };
// 横 yaw・縦 pitch（度）に向けた石の座標（右・上・正面）
const face = (yaw, pitch) => { const y = yaw * D2R, p = pitch * D2R, n = [Math.sin(y) * Math.cos(p), Math.sin(p), Math.cos(y) * Math.cos(p)], r = norm(cross([0, 1, 0], n)); return [r, cross(n, r), n]; };
const SMOOTH = ['oval', 'cushion', 'brilliant', 'brilliantDeep'];
// 段のカット：横を向くと、真ん中の線の片側から光が抜けて暗い板に見えるので、首飾りでは横に振らず、アイコンと同じだけ傾ける
const STEPS = ['step', 'stepDeep', 'baguette'];
// 指輪は斜めから見るので光が戻りにくい。アイコンの明るさだと暗く沈む石の明るさ
const RING_EXP = { aquamarine: 0.8 };

// 見る角度で光る石：指輪の傾きだと光が消えるので、照明だけを回す（[横, 縦, 石を台座の中で回す角度]。度）。首飾り・耳飾りは、アイコンと同じ当たり方にする
const SHEEN = { labradorite: [22, -95, 0], moonstone: [20, -60, 0], obsidian: [42, 15, 180] };
const turnLight = (a, b) => { const y = a * D2R, x = b * D2R, cy = Math.cos(y), sy = Math.sin(y), cx = Math.cos(x), sx = Math.sin(x); return [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]; };
// アイコンの向き（手前へ 18 度・縦長に回す）での石と照明の関係を、向き M の石でも保つ回転 M·I⁻¹（列優先）
const ICON = (() => { const t = 18 * D2R, ct = Math.cos(t), st = Math.sin(t); return [0, ct, st, -1, 0, 0, 0, -st, ct]; })();
const asIcon = (M) => { const o = []; for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) o.push([0, 1, 2].reduce((s, k) => s + M[k * 3 + r] * ICON[k * 3 + c], 0)); return o; };

// 品物ごとの置き方：石の場所・大きさ・向き、小さなダイヤ、カメラ
const LAYOUT = {
  ring(st, sty) {
    const s = Math.min(0.62, 0.62 / st.w, 1.24 / (st.top - st.bot)), G = { c: [0, 0.94 + (st.cab ? 0.32 - Math.min(0, st.z0) : 0.44) * s, 0], s, f: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] }, M = [];
    if (sty !== 1) for (const side of [-1, 1]) for (let i = 0; i < 4; i++) for (const z of [-1, 1]) {
      const a = 0.56 + i * 0.135, k = Math.min(1, Math.max(0, (1.35 - a) / 1.07)), kk = k * k * (3 - 2 * k), u = Math.min(1, Math.max(0, (1.0 - a) / 0.55)), gap = 0.092 * u * u * (3 - 2 * u);
      const n = [Math.sin(a) * side, Math.cos(a), 0]; if (gap < 0.045) { if (z > 0) M.push({ c: add([0, 0, 0], n, 0.86 + 0.075 * kk * kk + 0.052), r: 0.05, n }); } else M.push({ c: add([0, 0, gap * z], n, 0.86 + 0.075 * kk * kk + 0.05), r: 0.047, n });
    }
    const el = 53 * D2R, az = 26 * D2R;
    return { G: [G], M, dir: [Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az)], tgt: [0.0, 0.36, 0], half: 1.3 };
  },
  // 首飾り：寄りの絵（一覧・鑑定）は、石を枠の下にそろえ、鎖が上へ抜けて消える。首に掛けた絵（worn。入口の胸像）は、鎖がどの宝石でも同じ場所に来る
  neck(st, sty, worn) {
    const ex = sty === 2 ? 0.4 : sty === 1 ? 0.2 : 0.1, s = Math.min(1.62 / (st.top - st.bot + 2 * ex), 0.72 / (st.w + ex)), f = STEPS.includes(GEM_LOOK[st.id].cut) ? face(0, 12) : face(-13, 9), cy = -0.42;
    const m = 1.55, bail = cy + (st.top + ex) * s * 0.985 + 0.03 + 0.135 * m, M = [], G = { c: [0, cy, 0], s, f };
    if (sty === 2) { const N = Math.floor((st.per * 1.22) / 0.262 + 0.5); for (let k = 0; k < N; k++) { const e = st.at(k / N), q = [e.p[0] + e.n[0] * 0.235, e.p[1] + e.n[1] * 0.235, -0.1]; M.push({ c: f.reduce((a, v, i) => add(a, v, q[i] * s), G.c), r: 0.118 * s, n: f[2] }); } }
    const cam = worn ? { tgt: [0, bail + 0.045 * m + WORN.mid, 0], half: WORN.half, dist: 26 } : { tgt: [0, cy + (st.bot - ex) * s + 1.58, 0], half: 1.65, fade: 0.17 };
    return { G: [G], M, dir: [0, 0.03, 1], ...cam, still: true, ch: [0.5, 1.75, m, bail], loop: LOOP };
  },
  worn: (st, sty) => LAYOUT.neck(st, sty, true),
  ear(st, sty) {
    const M = [], G = [], cy = -0.62, ex = sty === 1 ? 0.2 : 0.1, s = Math.min(1.12 / (st.top - st.bot + 2 * ex), 0.47 / (st.w + ex)), up = cy + (st.top + ex) * s, stud = up + 0.2;
    for (const side of [-1, 1]) { const f = face(side * 16 - 4, 5), x = side * 0.56; G.push({ c: [x, cy, 0], s, f }); M.push({ c: add([x, stud, 0], f[2], 0.015), r: 0.092, n: f[2], f }); }
    return { G, M, dir: [0, 0.05, 1], tgt: [0, 0.02, 0], half: 1.22, ch: [stud, stud + 0.22, 0.1, up + 0.045] };
  },
};
export function start(kind, id, W, fit = null) {
  const st = stoneOf(id), g = GEM_LOOK[id], sty = st.cab || ['jet', 'tumble', 'milk'].includes(g.mode) ? 1 : ['neck', 'worn'].includes(kind) && SMOOTH.includes(g.cut) ? 2 : 0;
  const L = LAYOUT[kind](st, sty), dist = L.dist || 9, p = prog(kind);
  if (!fit) {
    // 小さく描いて、全体がちょうど収まるようにカメラを合わせる（still は、決めた枠のまま）。もう 1 度小さく描いて、金属が写るマスだけを本番で描く
    let q;
    if (L.still) fit = { tgt: L.tgt, half: L.half }; else { q = start(kind, id, 96, { tgt: L.tgt, half: 1.9 }); q.add(2); fit = q.box(); }
    q = start(kind, id, CELLS, fit); q.add(4); fit.cells = q.cells();
  }
  const dir = norm(L.dir), cam = add(fit.tgt, dir, dist), fov = fit.half / dist;
  L.tgt = fit.tgt; L.half = fit.half;
  cv.width = cv.height = W;
  const tex = (unit, inner, fmt, type, w, h, data, filt) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, inner, w, h, 0, fmt, type, data); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filt); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  const ot = outlineTex(st), T0 = tex(1, gl.RGBA16F, gl.RGBA, gl.FLOAT, ot.N, ot.N, ot.a, gl.LINEAR);
  const A = [0, 1].map((k) => tex(2 + k, gl.RGBA32F, gl.RGBA, gl.FLOAT, W, W, null, gl.NEAREST)), fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); A.forEach((t, k) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, t, 0)); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
  gl.viewport(0, 0, W, W); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(p);
  const U = (n) => gl.getUniformLocation(p, n), cl = claws(st);
  gl.uniform1i(U('uOut'), 1); gl.uniform2f(U('uRes'), W, W); gl.uniform3fv(U('uCam'), cam); gl.uniform3fv(U('uTgt'), L.tgt); gl.uniform1f(U('uFov'), fov);
  gl.uniform2f(U('uZ'), st.z1, Math.min(-0.2, st.z0)); gl.uniform1f(U('uPer'), st.per); gl.uniform1f(U('uRin'), st.rIn); gl.uniform4fv(U('uPr'), new Float32Array(cl.flat())); gl.uniform1i(U('uNP'), cl.length); gl.uniform1i(U('uSty'), sty);
  gl.uniform1i(U('uCab'), st.cab ? (st.z0 < 0 ? 2 : 1) : 0); if (st.cab) { const c = Math.abs(Math.cos(st.spin)) > 0.5; gl.uniform3fv(U('uAbc'), c ? st.abc : [st.abc[1], st.abc[0], st.abc[2]]); }
  gl.uniform1i(U('uNPl'), st.planes.length); if (st.planes.length) gl.uniform4fv(U('uPl'), new Float32Array(st.planes.flat()));
  gl.uniform4fv(U('uG'), new Float32Array(L.G.flatMap((x) => [...x.c, x.s]))); gl.uniform1i(U('uNG'), L.G.length);
  // 絵の座標 → 石の座標（列優先で渡す）
  gl.uniformMatrix3fv(U('uGR'), false, new Float32Array(L.G.flatMap((x) => [0, 1, 2].flatMap((c) => x.f.map((v) => v[c])))));
  gl.uniform1i(U('uNM'), L.M.length); if (L.M.length) { gl.uniform4fv(U('uM'), new Float32Array(L.M.flatMap((m) => [...m.c, m.r]))); gl.uniform3fv(U('uMn'), new Float32Array(L.M.flatMap((m) => m.n))); }
  if (L.ch) gl.uniform4fv(U('uCh'), L.ch);
  if (L.loop) { const l = L.loop, t = (l.tex ||= outlineTex(l, 320, l.ox, l.oy)); A.push(tex(4, gl.RGBA16F, gl.RGBA, gl.FLOAT, t.N, t.N, t.a, gl.LINEAR)); gl.uniform1i(U('uLoop'), 4); gl.uniform3f(U('uLp'), l.ox, l.oy, l.per); }
  const gem = gemLayer(id, st, L, cam, fov, W);
  gl.uniform3fv(U('uGemC'), gem.color);
  // 描く四角（マス）。省くと全面
  const box = fit.cells || [[0, 0, CELLS]], tri = box.flatMap(([x, y, n = 1]) => { const f = (v) => (v / CELLS) * 2 - 1, [a, b, c, d] = [f(x), f(y), f(x + n), f(y + n)]; return [a, b, c, b, a, d, a, d, c, b, c, d]; });
  gl.bindBuffer(gl.ARRAY_BUFFER, quads); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tri), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  let n = 0;
  const free = () => { [...A, T0].forEach((t) => gl.deleteTexture(t)); gl.deleteFramebuffer(fb); };
  return {
    add(k, seed = 0) { for (let i = 0; i < k; i++) { gl.uniform1i(U('uSeed'), seed + n); gl.drawArrays(gl.TRIANGLES, 0, tri.length / 2); n++; } gl.finish(); },
    // 金属が写るマスと、その隣（細い線の取りこぼしを防ぐ）
    cells() {
      const d = new Float32Array(W * W * 4), out = []; gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, W, W, gl.RGBA, gl.FLOAT, d); free();
      for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { let on = false; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < W && Y < W && d[(Y * W + X) * 4 + 3]) on = true; } if (on) out.push([x, y]); }
      return out;
    },
    box() {
      const d = new Float32Array(W * W * 4), im = gem.c.getContext('2d').getImageData(0, 0, W, W).data; gl.readBuffer(gl.COLOR_ATTACHMENT0); gl.readPixels(0, 0, W, W, gl.RGBA, gl.FLOAT, d); free();
      let x0 = W, x1 = 0, y0 = W, y1 = 0;
      for (let y = 0; y < W; y++) for (let i = 0; i < W; i++) if (d[((W - 1 - y) * W + i) * 4 + 3] || im[(y * W + i) * 4 + 3] > 40) { x0 = Math.min(x0, i); x1 = Math.max(x1, i + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
      const w = norm(sub(L.tgt, cam)), u = norm(cross(w, [0, 1, 0])), v = cross(u, w), k = L.half * 2 / W;
      return { tgt: add(add(L.tgt, u, ((x0 + x1) / 2 - W / 2) * k), v, (W / 2 - (y0 + y1) / 2) * k), half: Math.max(x1 - x0, y1 - y0) / 2 * k * 1.035 };
    },
    finish() {
      const [a, b] = [0, 1].map((k) => { const d = new Float32Array(W * W * 4); gl.readBuffer(gl.COLOR_ATTACHMENT0 + k); gl.readPixels(0, 0, W, W, gl.RGBA, gl.FLOAT, d); return d; });
      free();
      return { gold: compose(a, a, b, n, W, gem.c, L.fade), silver: compose(b, a, b, n, W, gem.c, L.fade) };
    },
  };
}
// 石だけを、台座の向きに合わせて描いた 1 枚
function gemLayer(id, st, L, cam, fov, W) {
  const c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
  const w = norm(sub(L.tgt, cam)), u = norm(cross(w, [0, 1, 0])), v = cross(u, w), put = [];
  const one = (gid, C, s, f, spin, k) => {
    const d = sub(C, cam), z = dot(d, w), px = (a) => (a / (z * fov)) * (W / 2), X = W / 2 + px(dot(d, u)), Y = W / 2 - px(dot(d, v));
    // 石から目への向きを正面にした座標
    const e2 = norm(d.map((q) => -q)), e0 = norm(cross(v, e2)), e1 = cross(e2, e0), cs = Math.cos(spin), ss = Math.sin(spin);
    // 石の座標（回す前）の軸：gx = cs·右 + ss·上、gy = −ss·右 + cs·上
    const ax = [add(f[0].map((q) => q * cs), f[1], ss), add(f[0].map((q) => q * -ss), f[1], cs), f[2]];
    const mat = new Float32Array(ax.flatMap((a) => [dot(a, e0), dot(a, e1), dot(a, e2)]));
    put.push({ gid, z, X, Y, half: px(s * SPAN), o: { mat, persp: s / Math.hypot(...d), ...k } });
  };
  const sh = SHEEN[id], ring = L.G.length === 1 && !L.ch;
  for (const g of L.G) { one(id, g.c, g.s, g.f, st.spin + (sh ? sh[2] * D2R : 0), ring && RING_EXP[id] ? { exp: RING_EXP[id] } : {}); if (sh) { const o = put[put.length - 1].o; o.light = ring ? turnLight(sh[0], sh[1]) : asIcon(o.mat); } }
  for (const m of L.M) { const f2 = m.n, r = m.f ? m.f[0] : norm(Math.abs(f2[1]) > 0.9 || !m.f ? cross(Math.abs(f2[2]) < 0.9 ? [0, 0, -1] : [0, 1, 0], f2) : cross([0, 1, 0], f2)); one('diamond', m.c, m.r, m.f || [r, cross(f2, r), f2], 0, { exp: 1.7 }); }
  put.sort((a, b) => b.z - a.z);
  const main = [];
  for (const q of put) {
    // 1 画素 4 点が上限なので、大きく描いて縮める。下描き（カメラ合わせ）は粗くてよい
    const rough = W <= 96, n = rough ? Math.round(q.half * 2) + 2 : Math.max(64, Math.round(q.half * 3)), from = bakeCanvas(q.gid, n, 0, 0, rough ? { ...q.o, nw: 1 } : q.o, rough ? 1 : 2);
    x.drawImage(from, q.X - q.half, q.Y - q.half, q.half * 2, q.half * 2);
    if (!main.length && q.gid === id) { const t = document.createElement('canvas'); t.width = t.height = 16; const y = t.getContext('2d'); y.drawImage(from, 0, 0, 16, 16); const D = y.getImageData(0, 0, 16, 16).data; let s = [0, 0, 0], k = 0; for (let i = 0; i < D.length; i += 4) { const a = D[i + 3] / 255; k += a; for (let j = 0; j < 3; j++) s[j] += Math.pow(D[i + j] / 255, 2.2) * a; } main.push(...s.map((r) => r / k)); }
  }
  return { c, color: main };
}
// fade：上の端を、この高さの割合で薄くして消す
function compose(rgb, a, b, n, W, gem, fade) {
  // rgb は金か銀の色の和。a.w は金属に当たった数、b.w はそのうち石より手前の数
  const layer = (front) => {
    const c = document.createElement('canvas'); c.width = c.height = W; const x = c.getContext('2d'), im = x.createImageData(W, W);
    for (let y = 0; y < W; y++) for (let i = 0; i < W; i++) {
      const s = ((W - 1 - y) * W + i) * 4, d = (y * W + i) * 4, hit = a[s + 3]; if (!hit) continue;
      for (let k = 0; k < 3; k++) im.data[d + k] = tone(rgb[s + k] / hit) * 255;
      im.data[d + 3] = ((front ? b[s + 3] : hit) / n) * 255;
    }
    x.putImageData(im, 0, 0); return c;
  };
  const back = layer(false), front = layer(true), x = back.getContext('2d');
  // 爪と縁が石に落とす影
  const g = document.createElement('canvas'); g.width = g.height = W; const y = g.getContext('2d');
  y.filter = `blur(${(W * 0.008).toFixed(1)}px) brightness(0)`; y.globalAlpha = 0.55; y.drawImage(front, 0, W * 0.006); y.filter = 'none'; y.globalAlpha = 1; y.globalCompositeOperation = 'destination-in'; y.drawImage(gem, 0, 0);
  x.drawImage(gem, 0, 0); x.drawImage(g, 0, 0); x.drawImage(front, 0, 0);
  if (fade) { const t = x.createLinearGradient(0, 0, 0, W * fade); t.addColorStop(0, '#000'); t.addColorStop(1, 'transparent'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = t; x.fillRect(0, 0, W, W * fade); }
  return back;
}
