// 百獣の試作：gem-gl.js の石の描き方をそのまま借りて、別の形（SDF・浮き彫り）に当てる
const src = await (await fetch('/js/gem-gl.js')).text();
const gg = await import('/js/gem-gl.js');
const a = src.indexOf('const fsStone = '), b = src.indexOf('\n}`;', a) + 4;
const fsStone = new Function('return ' + src.slice(a + 'const fsStone = '.length, b).replace(/;$/, ''))();
const partOf = new Function('return ' + src.match(/const partOf = (.*);\n/)[1])();
const FN = { 0: 'opal', 1: 'moon', 2: 'labra', 3: 'turq', 4: 'amber', 5: 'rhodo', 6: 'jasper', 7: 'coral', 8: 'jade', 9: 'jade', 10: 'angel', 11: 'larim', 12: 'mala', 16: 'obsi' };
const VS = `#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }`;
const LIB = `
#define SM(a,b,k) smin(a,b,k)
float smin(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
float smx(float a, float b, float k){ return -smin(-a, -b, k); }
float el(vec3 p, vec3 c, vec3 r){ p -= c; float k0 = length(p / r), k1 = length(p / (r * r)); return k0 < 1e-4 ? -min(r.x, min(r.y, r.z)) : k0 * (k0 - 1.) / k1; }
float rc(vec3 p, vec3 a, vec3 b, float r1, float r2){
  vec3 ba = b - a; float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1. / l2; vec3 pa = p - a; float y = dot(pa, ba), z = y - l2;
  vec3 xx = pa * l2 - ba * y; float x2 = dot(xx, xx), y2 = y * y * l2, z2 = z * z * l2, k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2; if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1; return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1; }
vec3 rx(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
vec3 ry(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, -s * p.x + c * p.z); }
vec3 rz(vec3 p, float a){ float c = cos(a), s = sin(a); return vec3(c * p.x - s * p.y, s * p.x + c * p.y, p.z); }
// 2 次ベジエの太さが変わる管（分割して丸い円錐でつなぐ）
float bz(vec3 p, vec3 a, vec3 b, vec3 c, float r1, float r2, float r3){ float d = 9.; vec3 q = a; float ra = r1; for (int i = 1; i <= 5; i++) { float t = float(i) / 5.; vec3 w = mix(mix(a, b, t), mix(b, c, t), t); float rb = mix(mix(r1, r2, t), mix(r2, r3, t), t); d = min(d, rc(p, q, w, ra, rb)); q = w; ra = rb; } return d; }
`;
const MAIN = (fn, clear) => `
uniform vec2 uCam; uniform vec4 uTile; uniform vec3 uT; uniform vec3 uFit; uniform float uMilk; uniform vec3 uCut; uniform float uTurn, uFish; uniform float uIn; uniform float uJit; uniform sampler2D uSil;
${LIB}
//ANIMAL
vec3 toObj(vec3 p){ return ry(rx(p, uCam.y), -uCam.x); }
float map(vec3 p){ return beast(toObj(p / uFit.z + vec3(uFit.xy, 0.))).x * uFit.z; }
vec3 nrm(vec3 p){ vec2 e = vec2(1.2e-3, -1.2e-3); return normalize(e.xyy * map(p + e.xyy) + e.yyx * map(p + e.yyx) + e.yxy * map(p + e.yxy) + e.xxx * map(p + e.xxx)); }
float ao(vec3 p, vec3 n){ float s = 0., w = 1.; for (int i = 1; i <= 5; i++) { float h = .035 * float(i); s += w * max(0., h - map(p + n * h)); w *= .72; } return clamp(1. - 2.6 * s, 0., 1.); }
float shad(vec3 p, vec3 l){ float r = 1., t = .03; for (int i = 0; i < 26; i++) { float d = map(p + l * t); r = min(r, 7. * d / t); t += clamp(d, .015, .12); if (r < .01 || t > 1.4) break; } return clamp(r, 0., 1.); }
bool march(vec3 ro, vec3 rd, out float t){ t = 8.2; for (int i = 0; i < 110; i++) { float d = map(ro + rd * t); if (d < 5e-4) return true; t += d * .8; if (t > 12.) break; } return false; }
${clear ? `
// 透明な石の丸彫り：中で反射を繰り返す。出口ごとに照明を拾い、通った長さで色が濃くなる
uniform vec4 uFac; uniform vec3 uGem; // uGem：x 面の傾きのばらつき・y 今のカット石の照明の割合・z その明るさ
 // x 裏の面の細かさ・y 表の面の細かさ（0 で なめらか）・z 出口のばらつき
// 置物の後ろに置いた大きな柔らかい照明と、前の箱
float envG(vec3 d){
  float v = .02 + .05 * smoothstep(-.3, 1., d.y);
  v += 2.6 * smoothstep(.55, .96, dot(d, normalize(vec3(-.45, .42, -.79)))) + 1.5 * smoothstep(.72, .98, dot(d, normalize(vec3(.62, .1, -.78)))) + .9 * smoothstep(.8, .99, dot(d, normalize(vec3(.1, -.72, -.7))));
  v += 3. * smoothstep(.86, .97, dot(d, normalize(vec3(-.5, .75, .43)))) + 1.8 * smoothstep(.9, .98, dot(d, normalize(vec3(.85, .4, .34)))) + 1.2 * smoothstep(.9, .98, dot(d, normalize(vec3(-.9, -.1, .42))));
  return v; }
vec3 cellN(vec3 q, float k){ vec3 x = q * k, i = floor(x), bc = x; float bd = 9.; for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) { vec3 cc = i + vec3(a, b, c), pp = cc + .5 + uJit * (vec3(hash3(cc), hash3(cc + 31.), hash3(cc + 71.)) - .5); if (abs(map(pp / k)) * k > .75) continue; float d = dot(pp - x, pp - x); if (d < bd) { bd = d; bc = pp; } } vec3 id = floor(bc) + 5.; return normalize(nrm(bc / k) + uGem.x * (vec3(hash3(id + 11.), hash3(id + 53.), hash3(id + 97.)) - .5)); }
float envB(vec3 d){ return mix(envG(d), env(d) * uGem.z, uGem.y); }
vec3 glass(vec3 p, vec3 rd, vec3 n){
  float ior = uIor.x; vec3 n0 = n; if (uFac.y > 0.) { n = cellN(p, uFac.y); if (dot(n, rd) > -.06) n = normalize(n - rd * (.06 + dot(n, rd))); }
  float cv = max(0., -dot(n, rd)), F = fres(cv, ior); vec3 rw = reflect(rd, n);
  vec3 col = vec3(F * (envG(rw) * .4 + studio(rw, 1.) * .8)), T = vec3(1. - F) * exp(-uSig * uFac.w), v = refract(rd, n, 1. / mix(1., ior, uIn)); vec3 q = p - n0 * .004;
  for (int b = 0; b < 8; b++) {
    float t = 0.; for (int i = 0; i < 46; i++) { float d = -map(q + v * t); if (d < 6e-4) break; t += max(d, 1.5e-3); if (t > 3.) break; }
    vec3 T0 = T; T *= exp(-uSig * t); q += v * t;
    col += T0 * (1. - exp(-uMilk * t)) * exp(-uSig * .2) * (.35 + .65 * smoothstep(-.7, .9, q.y - q.x * .4));
    vec3 g0 = nrm(q), m = uFac.x > 0. ? cellN(q, uFac.x) : g0; if (dot(m, v) < .02) m = g0; float c = max(0., dot(m, v)), f = fres(c, 1. / ior);
    if (f < 1.) { for (int k = 0; k < 3; k++) { vec3 o1 = refract(v, -m, ior + (float(k) - 1.) * uFac.z); if (dot(o1, o1) > .1) col[k] += T[k] * (1. - f) * envB(o1); } T *= f; }
    v = reflect(v, -m); if (dot(v, g0) > -.02) v = normalize(v - g0 * (.02 + dot(v, g0))); q -= g0 * .004; if (max(T.x, max(T.y, T.z)) < .01) break;
  }
  return col;
}` : ''}
void main(){
  vec3 acc = vec3(0); float cov = 0.; 
  for (int sy = 0; sy < 2; sy++) for (int sx = 0; sx < 2; sx++) {
    if (sx >= uSS || sy >= uSS) continue;
    vec2 px = gl_FragCoord.xy + uTile.xy + (vec2(sx, sy) + .5) / float(uSS) - .5; vec2 uv = (px / uTile.zw * 2. - 1.) * 1.0;
    vec3 ro = vec3(uv, 10.), rd = vec3(0, 0, -1); float t; if (!march(ro, rd, t)) continue;
    vec3 p = ro + rd * t, n = nrm(p); vec3 bb = beast(toObj(p / uFit.z + vec3(uFit.xy, 0.))); float m = bb.y; vec3 c;
    float A = ao(p, n), S = shad(p + n * .01, normalize(uL[0].xyz));
    if (dot(n, rd) > -.02) n = normalize(n - rd * (.02 + dot(n, rd)));
    if (m > .5 && m < 1.5) { vec3 rw = reflect(rd, n); c = vec3(.006) + (.05 + .6 * pow(1. - max(0., -dot(n, rd)), 5.)) * (studio(rw, .8) + .05); c += vec3(.02, .012, .008); }
    else if (m > 1.5 && m < 2.5) { vec3 rw = reflect(rd, n); c = vec3(1., .72, .34) * (studio(rw, 1.1) * .5 + env(rw) * .4 + .1 + .25 * max(0., rw.y)) * A; }
    else {
      ${clear ? 'c = glass(p, rd, n) * mix(.75, 1., A);' : `c = ${fn}(transpose(uR) * p, transpose(uR) * n, transpose(uR) * rd) * mix(.28, 1., A) * mix(.62, 1., S);`} c *= mix(vec3(1), uCut, bb.z); if (m > 2.5) { vec3 rw = reflect(rd, n); float cv = max(0., -dot(n, rd)); c = vec3(.86, .9, .95) * (.05 + .16 * irr(n) + studio(rw, 1.2) * .3 + .3 * pow(max(0., rw.y * .5 + .5), 2.) + .25 * pow(1. - cv, 3.)) * mix(.3, 1., A) * mix(.5, 1., S); }
    }
    acc += srgb(aces(c * uExp)); cov += 1.;
  }
  float k = float(uSS * uSS); o = vec4(acc / k, cov / k);
}`;
const cv = document.createElement('canvas'); const gl = cv.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true });
const progs = {};
function program(fs, key) {
  if (progs[key]) return progs[key];
  const mk = (s, t) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) { console.log(gl.getShaderInfoLog(h)); const l = (gl.getShaderInfoLog(h).match(/0:(\d+)/) || [])[1]; if (l) console.log(s.split('\n').slice(l - 2, +l + 1).join('\n').slice(0, 900)); throw new Error('shader ' + key); } return h; };
  const p = gl.createProgram(); gl.attachShader(p, mk(VS, gl.VERTEX_SHADER)); gl.attachShader(p, mk(fs, gl.FRAGMENT_SHADER)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return progs[key] = p;
}
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
export function sculpt(name, glsl, stone, o = {}) {
  if (!o.fit) { o = { ...o, fit: fitOf(name, glsl, stone, [o]) }; }
  return one(name, glsl, stone, o);
}
// 並べた向きの全部が枠に入る位置と大きさ
export function fitOf(name, glsl, stone, list) {
  let x0 = 256, x1 = 0, y0 = 256, y1 = 0; const o = list[0];
  for (const v of list) { const q = one(name, glsl, stone, { ...v, W: 256, ss: 1, fit: [0, 0, .8] }), d = q.getContext('2d').getImageData(0, 0, 256, 256).data; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) if (d[(y * 256 + x) * 4 + 3] > 20) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    const z = o.zoom || .93, sc = 2 * z / ((Math.max(x1 - x0, y1 - y0) + 1) / 128 / .8); return [((x0 + x1 + 1) / 256 - 1) / .8, (1 - (y0 + y1 + 1) / 256) / .8, sc];
}
function one(name, glsl, stone, o) {
  const g = gg.GEM_LOOK[stone], clear = g.mode === 'trace'; let fs = fsStone(partOf(g));
  // カボションの楕円体を前提にした所は、大きな楕円体にして縁の効果を消す
  const i = fs.indexOf('vec4 cab(vec3 ro, vec3 rd){'), j = fs.indexOf('void main(){'); fs = fs.slice(0, j);
  if (g.kind === 2) fs = fs.replace('vec3 d = outDir(p, v, m, a2, 1.56);', 'vec3 d = refract(reflect(v, -m), -n, 1.56); if (dot(d, d) < .5) d = reflect(v, -m);');
  if (clear && !/float studio\(/.test(fs)) throw 0;
  fs += MAIN(FN[g.kind], clear).replace('//ANIMAL', glsl);
  const p = program(fs, name + stone); gl.useProgram(p);
  const U = new Proxy({}, { get: (_, n) => gl.getUniformLocation(p, n) });
  gg.applyLook(gl, U, stone); const W = o.W || 512, ss = o.ss || 1;
  { const a = ((o.yaw || 0) - (o.base == null ? o.yaw || 0 : o.base)) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); gl.uniformMatrix3fv(U.uR, false, [ca, 0, -sa, 0, 1, 0, sa, 0, ca]); } gl.uniform1i(U.uSS, ss); gl.uniform1f(U.uExp, o.exp || (clear ? 1 : (g.exp || 1.2) / 1.2)); gl.uniform1f(U.uSpan, 1);
  gl.uniform3f(U.uAbc, 3, 3, 3); gl.uniform2f(U.uCam, (o.yaw || 0) * Math.PI / 180, (o.pitch || 8) * Math.PI / 180); gl.uniform3f(U.uFit, ...(o.fit || [0, 0, 1])); gl.uniform1f(U.uIn, o.in == null ? 1 : o.in); gl.uniform1f(U.uFish, o.fish == null ? 1 : o.fish); gl.uniform1f(U.uTurn, o.turn == null ? 1 : o.turn); gl.uniform3f(U.uGem, ...(o.gem || [0, 0, 1])); gl.uniform1f(U.uJit, o.jit == null ? .62 : o.jit); gl.uniform3f(U.uCut, ...(o.cut || [.42, .3, .3])); gl.uniform4f(U.uFac, ...(o.fac || [0, 0, .02]), o.pre == null ? .12 : o.pre); gl.uniform1f(U.uMilk, o.milk == null ? .5 : o.milk);
  if (clear) { gl.uniform3f(U.uIor, g.ior, g.ior, g.ior); if (o.dens) gl.uniform3fv(U.uSig, (o.t || g.t).map((v) => -Math.log(v) * o.dens)); }
  // 少しずつ描く（長い計算で止まらないように）
  const T = 256; cv.width = cv.height = T; const out = document.createElement('canvas'); out.width = out.height = W; const x = out.getContext('2d'); gl.viewport(0, 0, T, T);
  for (let ty = 0; ty < W; ty += T) for (let tx = 0; tx < W; tx += T) { gl.uniform4f(U.uTile, tx, ty, W, W); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(cv, tx, W - ty - T); }
  return out;
}
export { fsStone, partOf, FN, program, gl, cv, gg, LIB };


// ---------------------------------------------------------------- A 平彫り
function edt(m, N) { const INF = 1e9, f = Float64Array.from(m, (v) => v ? 0 : INF), v = new Int32Array(N), z = new Float64Array(N + 1), d = new Float64Array(N), g = new Float64Array(N);
  const run = () => { let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < N; q++) { let s; do { const r = v[k]; s = (g[q] + q * q - g[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < N; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + g[v[k]]; } };
  for (let x = 0; x < N; x++) { for (let y = 0; y < N; y++) g[y] = f[y * N + x]; run(); for (let y = 0; y < N; y++) f[y * N + x] = d[y]; } for (let y = 0; y < N; y++) { for (let x = 0; x < N; x++) g[x] = f[y * N + x]; run(); f.set(d, y * N); } return f; }
const blur = (t, N, n) => { for (let k = 0; k < n; k++) { const s = t.slice(); for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; t[i] = (s[i] * 4 + (s[i - 1] + s[i + 1] + s[i - N] + s[i + N]) * 2 + s[i - N - 1] + s[i - N + 1] + s[i + N - 1] + s[i + N + 1]) / 16; } } return t; };
// 輪郭の中をふくらませた高さ（膜に空気を入れた形。∇²u = -1 を粗い方から解いて、平方根を取る）
function inflate(m, N) { let u = null, n = 64; for (; n <= N; n *= 2) { const k = N / n, a = new Float32Array(n * n), w = new Float32Array(n * n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { a[y * n + x] = m[(y * k + (k >> 1)) * N + x * k + (k >> 1)]; if (u) w[y * n + x] = u[(y >> 1) * (n >> 1) + (x >> 1)] * 1; }
    const h = 2 / n, om = 1.9; for (let it = 0; it < (n < 256 ? 300 : 60); it++) for (let y = 1; y < n - 1; y++) for (let x = 1; x < n - 1; x++) { const i = y * n + x; if (!a[i]) { w[i] = 0; continue; } w[i] += om * ((w[i - 1] + w[i + 1] + w[i - n] + w[i + n] + h * h) / 4 - w[i]); } u = w; } return u; }
export function silhouette(name, glsl, o) {
  const N = 1024, c = sculpt(name, glsl, 'coral', { yaw: o.pyaw || 0, pitch: 2, turn: o.pturn || 0, fish: 0, W: N, ss: 1, zoom: .93 }), d = c.getContext('2d').getImageData(0, 0, N, N).data; let m = new Float32Array(N * N); for (let i = 0; i < N * N; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0;
  // 細かなぎざつきと、毛ほどの隙間をならす
  m = blur(m, N, 24).map((v) => v > .5 ? 1 : 0); const a = edt(m, N), b = edt(m.map((v) => 1 - v), N), u = inflate(m, N), t = new Float32Array(N * N * 2), sd = new Float32Array(N * N);
  for (let i = 0; i < N * N; i++) sd[i] = (Math.sqrt(b[i]) - Math.sqrt(a[i])) / N * 2; blur(sd, N, 4); const hh = blur(Float32Array.from(u, (v) => Math.sqrt(Math.max(0, v))), N, 8);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, j = (N - 1 - y) * N + x; t[j * 2] = sd[i]; t[j * 2 + 1] = hh[i]; } return { N, t }; }
const PLATE = `
vec2 sil(vec2 p){ return textureLod(uSil, p * .5 + .5, 0.).rg; }
vec2 gradS(vec2 p){ float e = .006; vec2 g = vec2(sil(p + vec2(e, 0)).x - sil(p - vec2(e, 0)).x, sil(p + vec2(0, e)).x - sil(p - vec2(0, e)).x); return g / max(length(g), 1e-4); }
`;
export function flat(name, glsl, stone, o = {}) {
  const S = silhouette(name, glsl, o), g = gg.GEM_LOOK[stone], clear = g.mode === 'trace'; let fs = fsStone(partOf(g)); fs = fs.slice(0, fs.indexOf('void main(){'));
  if (g.kind === 2) fs = fs.replace('vec3 d = outDir(p, v, m, a2, 1.56);', 'vec3 d = refract(reflect(v, -m), -n, 1.56); if (dot(d, d) < .5) d = reflect(v, -m);');
  fs += `uniform sampler2D uSil; uniform vec4 uTile; uniform float uH, uSeg, uPre, uShe, uRim; uniform vec4 uBand; ${PLATE}
#define A1 uBand.x
#define A2 uBand.y
#define B1 uBand.z
#define B2 uBand.w

${clear ? `
// 縁から測った距離 s で、表（段の面とテーブル）と裏（底へ向かう面）の高さが決まる
float front(float s){ return .02 + (s < A1 ? s * 1.0 : s < A2 ? A1 + (s - A1) * .55 : A1 + (A2 - A1) * .55); }
float fslope(float s){ return s < A1 ? 1.0 : s < A2 ? .55 : 0.; }
float back(float s){ return .02 + (s < B1 ? s * 1.2 : s < B2 ? B1 * 1.2 + (s - B1) * .95 : B1 * 1.2 + (B2 - B1) * .95 + (s - B2) * .78); }
float bslope(float s){ return s < B1 ? 1.2 : s < B2 ? .95 : .78; }
// 縁の向きを区切って、平らな面に分ける（段ごとに半分ずらす）
vec2 seg(vec2 d, float n, float off){ float a = atan(d.y, d.x) / 6.2832 * n + off; a = (floor(a) + .5 - off) / n * 6.2832; return vec2(cos(a), sin(a)); }
vec3 fn(vec2 p){ float s = sil(p).x, k = fslope(s); return normalize(vec3(-seg(gradS(p), uSeg, 0.) * k, 1.)); }
vec3 bn(vec2 p){ float s = sil(p).x; vec2 g = gradS(p); float o1 = s < B1 ? 0. : s < B2 ? .5 : 0.; return -normalize(vec3(seg(g, uSeg, o1) * bslope(s), 1.)); }
vec3 gem(vec2 uv, float ior){
  vec3 rd = vec3(0, 0, -1), n = fn(uv); float s = sil(uv).x, cv = n.z, F = fres(cv, ior); vec3 p = vec3(uv, front(s)), rw = reflect(rd, n);
  vec3 col = vec3(F * env(rw) * flagF(rw)) * uShe + (1. - smoothstep(0., .014, s)) * uRim * exp(-uSig * .35), T = vec3(1. - F) * exp(-uSig * uPre), v = refract(rd, n, 1. / ior);
  for (int b = 0; b < 8; b++) {
    float t = .004; bool top = false; for (int i = 0; i < 60; i++) { vec3 q = p + v * t; float sq = sil(q.xy).x, a = front(sq) - q.z, c = q.z + back(sq); float d = min(min(a, c), sq + .03); if (d < 8e-4) { top = a < c; break; } t += max(d * .62, 1.5e-3); if (t > 3.) break; }
    p += v * t; T *= exp(-uSig * t); vec3 m = top ? fn(p.xy) : bn(p.xy); if (dot(m, v) < .02) { m = -m; if (dot(m, v) < .02) break; }
    float c = dot(m, v), f = fres(c, 1. / ior); if (f < 1.) { col += T * (1. - f) * env(refract(v, -m, ior)); T *= f; }
    v = reflect(v, -m); p -= m * .002; if (max(T.x, max(T.y, T.z)) < .005) break;
  }
  return col + T * .02;
}` : `
float hh(vec2 p){ return sil(p).y * uH; }
vec3 hn(vec2 p){ float e = .004; return normalize(vec3(hh(p - vec2(e, 0)) - hh(p + vec2(e, 0)), hh(p - vec2(0, e)) - hh(p + vec2(0, e)), 2. * e)); }`}
void main(){
  vec3 acc = vec3(0); float cov = 0.;
  for (int sy = 0; sy < 2; sy++) for (int sx = 0; sx < 2; sx++) { if (sx >= uSS || sy >= uSS) continue;
    vec2 px = gl_FragCoord.xy + uTile.xy + (vec2(sx, sy) + .5) / float(uSS) - .5, uv = px / uTile.zw * 2. - 1.; if (sil(uv).x < 0.) continue; vec3 c;
    ${clear ? `c = vec3(0); vec3 ws = vec3(0); float j = (float(sy * uSS + sx) + .5) / float(uSS * uSS); for (int w = 0; w < 6; w++) { float q = (float(w) + j) / 6., lm = (700. - 300. * q) * .001; vec3 wc = wlRGB(q); c += gem(uv, uCau.x + uCau.y / (lm * lm)) * wc; ws += wc; } c /= ws;`
    : `vec3 n = hn(uv), p = vec3(uv, hh(uv)); c = ${FN[g.kind]}(p, n, vec3(0, 0, -1));`}
    acc += srgb(aces(c * uExp)); cov += 1.; }
  float k = float(uSS * uSS); o = vec4(acc / k, cov / k); }`;
  const p = program(fs, 'plate' + stone); gl.useProgram(p); const U = new Proxy({}, { get: (_, n) => gl.getUniformLocation(p, n) }); gg.applyLook(gl, U, stone);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, S.N, S.N, 0, gl.RG, gl.FLOAT, S.t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  const W = o.W || 512; gl.uniform1i(U.uSil, 0); gl.uniformMatrix3fv(U.uR, false, [1, 0, 0, 0, 1, 0, 0, 0, 1]); gl.uniform1i(U.uSS, o.ss || 1); gl.uniform3f(U.uAbc, 3, 3, 3); gl.uniform1f(U.uH, o.h || 1.1); gl.uniform1f(U.uSeg, o.seg || 9); gl.uniform1f(U.uShe, o.she == null ? .3 : o.she); gl.uniform1f(U.uRim, o.rim == null ? .5 : o.rim); gl.uniform1f(U.uPre, o.ppre || 0); gl.uniform4f(U.uBand, ...(o.band || [.045, .11, .07, .17])); gl.uniform1f(U.uExp, o.pexp || (g.exp || 1.2) / (clear ? 1 : 1.2));
  if (clear && o.pd) gl.uniform3fv(U.uSig, (g.t).map((v) => -Math.log(v) * o.pd));
  const T = 256; cv.width = cv.height = T; const out = document.createElement('canvas'); out.width = out.height = W; const x = out.getContext('2d'); gl.viewport(0, 0, T, T);
  for (let ty = 0; ty < W; ty += T) for (let tx = 0; tx < W; tx += T) { gl.uniform4f(U.uTile, tx, ty, W, W); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); x.drawImage(cv, tx, W - ty - T); }
  return out;
}
