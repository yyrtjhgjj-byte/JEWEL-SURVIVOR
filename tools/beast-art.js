// =====================================================================
//  百獣の絵（書き出し用。アプリからは読まない）
//  動物の輪郭（beast-shapes.js）に切り出した石を、宝石と同じ描き方（js/gem-gl.js のシェーダー）で描く。
//  透明な石：輪郭に沿った段の面（表）と、底へ向かう面（裏）でカットする。中で反射を繰り返して光る。
//  不透明な石：輪郭の中をふっくら盛り上げて磨く（カボションと同じ模様と艶）。
//  tools/gem-bake.html から呼び、tools/test/gem-bake.js が img/beasts/*.webp に保存する
// =====================================================================
import { GEM_LOOK, applyLook, fsStone, partOf } from '../js/gem-gl.js';
import { raster } from './beast-shapes.js';

// 不透明な石の、模様を返す関数の名前（gem-gl.js の kind ごと）
const FN = { 0: 'opal', 1: 'moon', 2: 'labra', 3: 'turq', 4: 'amber', 5: 'rhodo', 6: 'jasper', 7: 'coral', 8: 'jade', 9: 'jade', 10: 'angel', 11: 'larim', 12: 'mala', 16: 'obsi' };
// 石ごとの直し（省くと DEF の値）。exp 明るさ、d 色の濃さ（宝石のアイコンの何倍か）、pre 薄い所にも付ける色、fill 面が黒く沈まないように足すまわりの明るさ、
// seg 縁の向きを区切る数（少ないほど大きな面）、band 段の境目（表 2 つ・裏 2 つ。縁からの距離）、kite 裏の面の長さと振る角度、
// later 2 回目より後の反射で振る割合（大きいと面が細かく割れる）、sheen 表の照り返し、h 盛り上がり（不透明な石）、rim 縁に当てる光（黒い石が背景に沈まないように）
const DEF = { d: 2, pre: 0.12, fill: 4, seg: 8, band: [0.05, 0.05, 0.15, 0.3], kite: [0.42, 0.5], later: 0, sheen: 0.3, h: 1.1, rim: [0, 0, 0] };
const TUNE = {
  ruby: { exp: 1.6 }, sapphire: { exp: 1.7 }, garnet: { exp: 1.7, d: 1.3 }, peridot: { exp: 1.4 }, diamond: { exp: 0.95, fill: 7, kite: [0.35, 0.45] },
  labradorite: { exp: 1.5 }, obsidian: { exp: 1.6, rim: [0.09, 0.08, 0.125] },
};

const N = 1024;
// 距離変換（Felzenszwalb）：m が 0 の所までの距離の 2 乗
function edt(m) {
  const INF = 1e9, f = Float64Array.from(m, (v) => (v ? INF : 0)), v = new Int32Array(N), z = new Float64Array(N + 1), d = new Float64Array(N), g = new Float64Array(N);
  const run = () => {
    let k = 0;
    v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < N; q++) {
      let s;
      do { const r = v[k]; s = (g[q] + q * q - g[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = s; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < N; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + g[v[k]]; }
  };
  for (let x = 0; x < N; x++) { for (let y = 0; y < N; y++) g[y] = f[y * N + x]; run(); for (let y = 0; y < N; y++) f[y * N + x] = d[y]; }
  for (let y = 0; y < N; y++) { for (let x = 0; x < N; x++) g[x] = f[y * N + x]; run(); f.set(d, y * N); }
  return f;
}
function blur(t, n) {
  for (let k = 0; k < n; k++) {
    const s = t.slice();
    for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; t[i] = (s[i] * 4 + (s[i - 1] + s[i + 1] + s[i - N] + s[i + N]) * 2 + s[i - N - 1] + s[i - N + 1] + s[i + N - 1] + s[i + N + 1]) / 16; }
  }
  return t;
}
// 輪郭の中をふくらませた高さ：枠に張った膜に空気を入れた形（∇²u = -1 を粗い方から解いて、平方根を取る）
function inflate(m) {
  let u = null;
  for (let n = 64; n <= N; n *= 2) {
    const k = N / n, a = new Uint8Array(n * n), w = new Float32Array(n * n), h = 2 / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { a[y * n + x] = m[(y * k + (k >> 1)) * N + x * k + (k >> 1)]; if (u) w[y * n + x] = u[(y >> 1) * (n >> 1) + (x >> 1)]; }
    for (let it = 0; it < (n < 256 ? 300 : 60); it++) for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) {
      const i = y * n + x;
      if (!a[i]) w[i] = 0; else w[i] += 1.9 * ((w[i - 1] + w[i + 1] + w[i - n] + w[i + n] + h * h) / 4 - w[i]);
    }
    u = w;
  }
  return blur(Float32Array.from(u, (v) => Math.sqrt(Math.max(0, v))), 8);
}
// 輪郭の地図：R 縁（と溝）までの距離、G 盛り上がり、B 透け具合を決める外側の縁までの距離
function shapeMap(id) {
  const { d, c } = raster(id, N), m = new Uint8Array(N * N), t = new Float32Array(N * N * 4);
  for (let i = 0; i < m.length; i++) m[i] = d[i] < 0 && !(c && c[i] < 0) ? 1 : 0;
  const s = blur(Float32Array.from(edt(m), (v) => (Math.sqrt(v) / N) * 2), 4), u = inflate(m);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, j = ((N - 1 - y) * N + x) * 4; t[j] = s[i]; t[j + 1] = u[i]; t[j + 2] = -d[i]; }
  return t;
}

// ---------------------------------------------------------------- シェーダー（gem-gl.js の石の描き方に、形だけ差し替えて足す）
const HEAD = `
uniform sampler2D uSil; uniform float uH, uSeg, uPre; uniform vec3 uRim; uniform vec4 uTile, uBand; uniform vec2 uKite; uniform float uLater;
#define A1 uBand.x
#define A2 uBand.y
#define B1 uBand.z
#define B2 uBand.w
vec3 sil(vec2 p){ return textureLod(uSil, p * .5 + .5, 0.).rgb; }
`;
const CUT = `
vec2 gradS(vec2 p){ float e = .006; vec2 g = vec2(sil(p + vec2(e, 0)).x - sil(p - vec2(e, 0)).x, sil(p + vec2(0, e)).x - sil(p - vec2(0, e)).x); return g / max(length(g), 1e-4); }
// 縁からの距離 s で、表（段の面と平らなテーブル）と裏（底へ向かう面）の高さと傾きが決まる
float front(float s){ return .02 + (s < A1 ? s : s < A2 ? A1 + (s - A1) * .55 : A1 + (A2 - A1) * .55); }
float fslope(float s){ return s < A1 ? 1. : s < A2 ? .55 : 0.; }
float back(float s){ return .02 + (s < B1 ? s * 1.2 : s < B2 ? B1 * 1.2 + (s - B1) * .95 : B1 * 1.2 + (B2 - B1) * .95 + (s - B2) * .78); }
float bslope(float s){ return s < B1 ? 1.2 : s < B2 ? .95 : .78; }
// 縁の向きを区切って、平らな面に分ける（裏の 2 段目は半分ずらす）
vec2 seg(vec2 d, float off){ float a = atan(d.y, d.x) / 6.2832 * uSeg + off; a = (floor(a) + .5 - off) / uSeg * 6.2832; return vec2(cos(a), sin(a)); }
vec3 fn(vec2 p){ return normalize(vec3(-seg(gradS(p), 0.) * fslope(sil(p).x), 1.)); }
// 裏の面は、縁に沿った方向にも uKite の長さで割り、交互に左右へ振る（割れ目を斜めにして、三角や菱形の面にする）
vec3 bn(vec2 p, float amp){
  float s = sil(p).x, st = s < B1 ? 0. : s < B2 ? 1. : 2.; vec2 g = seg(gradS(p), st == 1. ? .5 : 0.);
  float u = dot(p, vec2(-g.y, g.x)) / uKite.x + st * .5, z = abs(fract(u) - .5) * 2., h = (s - (st == 0. ? 0. : st == 1. ? B1 : B2)) / (st == 0. ? B1 : st == 1. ? B2 - B1 : .16);
  float a = amp * uKite.y * (fract(u) < .5 ? -1. : 1.) * (z > h ? 1. : -.35); return -normalize(vec3(mat2(cos(a), sin(a), -sin(a), cos(a)) * g * bslope(s) * (z > h ? 1. : .9), 1.));
}
vec3 gem(vec2 uv, float ior){
  vec3 rd = vec3(0, 0, -1), n = fn(uv); float F = fres(n.z, ior); vec3 p = vec3(uv, front(sil(uv).x)), rw = reflect(rd, n);
  vec3 col = vec3(F * env(rw) * flagF(rw)) * uSheen, T = vec3(1. - F) * exp(-uSig * uPre), v = refract(rd, n, 1. / ior);
  for (int b = 0; b < 8; b++) {
    float t = .004; bool top = false;
    for (int i = 0; i < 60; i++) { vec3 q = p + v * t; float s = sil(q.xy).x, a = front(s) - q.z, c = q.z + back(s), d = min(a, c); if (d < 8e-4) { top = a < c; break; } t += max(d * .62, 1.5e-3); if (t > 3.) break; }
    p += v * t; T *= exp(-uSig * t); vec3 m = top ? fn(p.xy) : bn(p.xy, b == 0 ? 1. : uLater); if (dot(m, v) < .02) { m = -m; if (dot(m, v) < .02) break; }
    float c = dot(m, v), f = fres(c, 1. / ior); if (f < 1.) { col += T * (1. - f) * env(refract(v, -m, ior)); T *= f; }
    v = reflect(v, -m); p -= m * .002; if (max(T.x, max(T.y, T.z)) < .005) break;
  }
  return col + T * .02;
}
vec3 shade(vec2 uv, float j){
  vec3 c = vec3(0), ws = vec3(0);
  for (int w = 0; w < 6; w++) { float q = (float(w) + j) / 6., lm = (700. - 300. * q) * .001; vec3 wc = wlRGB(q); c += gem(uv, uCau.x + uCau.y / (lm * lm)) * wc; ws += wc; }
  return c / ws;
}`;
const POLISH = (fn) => `
float hh(vec2 p){ return sil(p).y * uH; }
vec3 shade(vec2 uv, float j){ float e = .004; vec3 n = normalize(vec3(hh(uv - vec2(e, 0)) - hh(uv + vec2(e, 0)), hh(uv - vec2(0, e)) - hh(uv + vec2(0, e)), 2. * e)); return ${fn}(vec3(uv, hh(uv)), n, vec3(0, 0, -1)) + uRim * pow(1. - n.z, 2.); }`;
const MAIN = `
void main(){
  vec3 acc = vec3(0); float cov = 0.;
  for (int sy = 0; sy < 2; sy++) for (int sx = 0; sx < 2; sx++) {
    vec2 px = gl_FragCoord.xy + uTile.xy + (vec2(sx, sy) + .5) * .5 - .5, uv = px / uTile.zw * 2. - 1.;
    if (sil(uv).z < 0.) continue;
    acc += srgb(aces(shade(uv, (float(sy * 2 + sx) + .5) * .25) * uExp)); cov += 1.;
  }
  o = vec4(acc, cov) * .25;
}`;
function fragment(g) {
  const s = fsStone(partOf(g)), body = s.slice(0, s.indexOf('void main(){'));
  // ラブラドライト：ひらめきの光は、楕円体の縁ではなく、その場所の面から外へ出す
  const lab = body.replace('vec3 d = outDir(p, v, m, a2, 1.56);', 'vec3 d = refract(reflect(v, -m), -n, 1.56); if (dot(d, d) < .5) d = reflect(v, -m);');
  return lab + HEAD + (g.mode === 'trace' ? CUT : POLISH(FN[g.kind])) + MAIN;
}

// ---------------------------------------------------------------- 描く
let gl = null, canvas = null;
const progs = {};
function program(key, fs) {
  if (progs[key]) return progs[key];
  const mk = (src, type) => { const h = gl.createShader(type); gl.shaderSource(h, src); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(`${key}: ${gl.getShaderInfoLog(h)}`); return h; };
  const p = gl.createProgram();
  gl.attachShader(p, mk('#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }', gl.VERTEX_SHADER));
  gl.attachShader(p, mk(fs, gl.FRAGMENT_SHADER));
  gl.bindAttribLocation(p, 0, 'a');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return (progs[key] = p);
}
const TILE = 256;
function setup() {
  canvas = document.createElement('canvas');
  canvas.width = canvas.height = TILE;
  gl = canvas.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true });
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  if (!gl.getExtension('OES_texture_float_linear')) throw new Error('beast-art: OES_texture_float_linear');
  gl.viewport(0, 0, TILE, TILE);
}
// id：宝石の id、size：一辺の画素。tune は TUNE の上書き（見比べ用）
export function bakeBeast(id, size, tune = {}) {
  if (!gl) setup();
  const g = GEM_LOOK[id], o = { ...DEF, ...TUNE[id], ...tune }, clear = g.mode === 'trace', p = program(id, fragment(g)), W = o.W || 768;
  gl.useProgram(p);
  const U = new Proxy({}, { get: (_, n) => gl.getUniformLocation(p, n) });
  applyLook(gl, U, id);
  gl.activeTexture(gl.TEXTURE0);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, N, N, 0, gl.RGBA, gl.FLOAT, shapeMap(id));
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.uniform1i(U.uSil, 0);
  gl.uniformMatrix3fv(U.uR, false, [1, 0, 0, 0, 1, 0, 0, 0, 1]);
  // 楕円体の縁を前提にした効果が出ないように、大きな楕円体ということにする
  gl.uniform3f(U.uAbc, 3, 3, 3);
  gl.uniform1f(U.uH, o.h);
  gl.uniform3f(U.uRim, ...o.rim);
  gl.uniform1f(U.uSeg, o.seg);
  gl.uniform1f(U.uPre, o.pre);
  gl.uniform4f(U.uBand, ...o.band);
  gl.uniform2f(U.uKite, ...o.kite);
  gl.uniform1f(U.uLater, o.later);
  { const e = gl.getUniform(p, U.uEnv); gl.uniform4f(U.uEnv, e[0] * o.fill, e[1] * o.fill, e[2] * o.fill, 0); }
  gl.uniform1f(U.uSheen, o.sheen);
  gl.uniform1f(U.uExp, o.exp || (clear ? 1.6 : 1));
  if (clear) gl.uniform3fv(U.uSig, g.t.map((v) => -Math.log(v) * g.d * o.d));
  const big = document.createElement('canvas');
  big.width = big.height = W;
  const x = big.getContext('2d');
  for (let ty = 0; ty < W; ty += TILE) for (let tx = 0; tx < W; tx += TILE) {
    gl.uniform4f(U.uTile, tx, ty, W, W);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    x.drawImage(canvas, tx, W - ty - TILE);
  }
  gl.deleteTexture(tex);
  const out = document.createElement('canvas');
  out.width = out.height = size;
  const c = out.getContext('2d');
  c.imageSmoothingQuality = 'high';
  c.drawImage(big, 0, 0, size, size);
  return out.toDataURL('image/webp', 0.86);
}
