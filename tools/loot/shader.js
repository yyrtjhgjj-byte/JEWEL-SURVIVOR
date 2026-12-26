// =====================================================================
//  戦利品の絵（img/loot/*.webp）を光線追跡で描く計算（書き出し用。アプリからは読まない）
//  形は距離の関数 map() で書き、光は env()（黒い部屋に置いた撮影用の箱の灯り）だけ。1 枚ごとに向きを少しずらして重ねる
//  足すとき：OBJS に { cam, tgt, fov, map, mat }（GLSL）を書く。材質は mat() で色・金属か・粗さ・光を返す
// =====================================================================
// 金属は周りの明るさがそのまま写るので、品物ごとに明るい幕（tent）を足す
export const TENTS = { none: 'vec3(0.0)', gold: 'vec3(1.0, 0.95, 0.88) * (0.05 + 0.42 * pow(smoothstep(-0.8, 1.0, dot(d, normalize(vec3(-0.7, 0.1, 0.8)))), 1.6) * (0.3 + 0.7 * smoothstep(-0.8, 0.3, d.y)) + 1.15 * pow(smoothstep(0.35, 1.0, dot(d, normalize(vec3(-0.85, 0.7, -0.45)))), 1.5))' };
export const COMMON = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes; uniform int uSeed; uniform vec3 uCam, uTgt; uniform float uFov; uniform sampler2D uTex;
out vec4 o;
const float PI = 3.14159265;
uint rs;
float rnd() { rs ^= rs << 13; rs ^= rs >> 17; rs ^= rs << 5; return float(rs) * 2.3283064e-10; }
uint hashu(uint x) { x ^= x >> 16; x *= 0x7feb352du; x ^= x >> 15; x *= 0x846ca68bu; x ^= x >> 16; return x; }
float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float noise(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h13(i), h13(i + vec3(1,0,0)), f.x), mix(h13(i + vec3(0,1,0)), h13(i + vec3(1,1,0)), f.x), f.y), mix(mix(h13(i + vec3(0,0,1)), h13(i + vec3(1,0,1)), f.x), mix(h13(i + vec3(0,1,1)), h13(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
// いちばん近い点までの距離と、2 番目との差（革のしぼ・割れ目）
vec2 voro(vec3 p) { vec3 b = floor(p), f = fract(p); vec2 r = vec2(9.0); for (int k = -1; k <= 1; k++) for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec3 c = vec3(i, j, k), q = c + h33(b + c) - f; float d = dot(q, q); if (d < r.x) { r.y = r.x; r.x = d; } else if (d < r.y) r.y = d; } return sqrt(r); }
float smin(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }
float smax(float a, float b, float k) { return -smin(-a, -b, k); }
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float cone(vec3 p, vec3 a, vec3 b, float r1, float r2) { vec3 ba = b - a; float l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1.0 / l2; vec3 pa = p - a; float y = dot(pa, ba), z = y - l2; vec3 q = pa * l2 - ba * y; float x2 = dot(q, q), y2 = y * y * l2, z2 = z * z * l2, k = sign(rr) * rr * rr * x2;
  if (sign(z) * a2 * z2 > k) return sqrt(x2 + z2) * il2 - r2; if (sign(y) * a2 * y2 < k) return sqrt(x2 + y2) * il2 - r1; return (sqrt(x2 * a2 * il2) + y * rr) * il2 - r1; }
// 箱の灯り：向き c を中心に、横 w・縦 h（正接）の四角。縁を s だけぼかす
float boxL(vec3 d, vec3 c, float w, float h, float s) { c = normalize(c); float z = dot(d, c); if (z <= 0.0) return 0.0; vec3 u = normalize(cross(vec3(0, 1, 0.001), c)), v = cross(c, u); vec2 q = vec2(abs(dot(d, u)) / z / w, abs(dot(d, v)) / z / h); vec2 e = smoothstep(vec2(1.0 + s), vec2(1.0 - s), q); return e.x * e.y; }
vec3 env(vec3 d) {
  vec3 c = mix(vec3(0.012, 0.012, 0.018), vec3(0.07, 0.075, 0.095), smoothstep(-0.4, 1.0, d.y));
  c += vec3(1.0, 0.97, 0.92) * 5.2 * boxL(d, vec3(-0.75, 1.0, 0.75), 0.62, 0.42, 0.25);
  c += vec3(0.86, 0.93, 1.0) * 4.2 * boxL(d, vec3(1.25, 0.35, 0.35), 0.16, 0.8, 0.3);
  c += vec3(0.95, 0.97, 1.0) * 3.4 * boxL(d, vec3(-1.1, 0.25, -0.75), 0.2, 0.9, 0.3);
  c += vec3(1.0, 0.95, 0.9) * 0.7 * boxL(d, vec3(0.15, 0.55, 1.0), 0.8, 0.5, 0.6);
  c += vec3(0.9, 0.93, 1.0) * 2.6 * boxL(d, vec3(0.6, 0.9, -1.0), 0.6, 0.25, 0.3);
  return c + TENT(d);
}
struct M { vec3 c; float metal; float rough; vec3 e; float coat; };
`;
const TRACE = `
vec3 nrm(vec3 p) { vec2 e = vec2(0.0012, -0.0012); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
vec2 march(vec3 ro, vec3 rd) { float t = 0.0; vec2 h; for (int i = 0; i < 150; i++) { h = map(ro + rd * t); if (h.x < 0.0006) return vec2(t, h.y); t += h.x * STEP; if (t > 14.0) break; } return vec2(-1.0); }
vec3 cosDir(vec3 n) { float a = rnd() * 2.0 * PI, z = rnd() * 2.0 - 1.0, r = sqrt(max(0.0, 1.0 - z * z)); return normalize(n + vec3(r * cos(a), r * sin(a), z) * 0.999); }
vec3 ggx(vec3 n, float ro) { float a = ro * ro, u = rnd(), th = atan(a * sqrt(u / max(1e-5, 1.0 - u))), ph = rnd() * 2.0 * PI; vec3 t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), b = cross(n, t); return normalize(n * cos(th) + (t * cos(ph) + b * sin(ph)) * sin(th)); }
vec4 shade(vec3 ro, vec3 rd) {
  vec3 L = vec3(0.0), T = vec3(1.0); float al = 0.0;
  for (int b = 0; b < 6; b++) {
    vec2 h = march(ro, rd);
    if (h.x < 0.0) { if (b > 0) L += T * env(rd); break; }
    al = 1.0;
    vec3 p = ro + rd * h.x, n = nrm(p); M m = mat(p, h.y, n, rd);
    if (dot(n, rd) > 0.0) n = normalize(n - 1.01 * dot(n, rd) * rd);
    L += T * m.e;
    float f = pow(1.0 - max(0.0, -dot(n, rd)), 5.0);
    if (m.metal > 0.5) { vec3 hv = ggx(n, m.rough); rd = reflect(rd, hv); if (dot(rd, n) < 0.0) rd = reflect(rd, n); T *= m.c + (1.0 - m.c) * f; }
    else { float F = m.coat * (0.045 + 0.955 * f), q = clamp(F, 0.12, 0.9) * step(0.001, m.coat); if (rnd() < q) { T *= F / q; vec3 hv = ggx(n, m.rough); rd = reflect(rd, hv); if (dot(rd, n) < 0.0) rd = reflect(rd, n); } else { T *= m.c * (1.0 - F) / (1.0 - q); rd = cosDir(n); } }
    ro = p + n * 0.003;
    float k = max(T.x, max(T.y, T.z)); if (k < 0.004) break; if (b > 2) { k = min(k, 0.95); if (rnd() > k) break; T /= k; }
  }
  return vec4(min(L, vec3(7.0)), al);
}
`;
const MAIN = `
void main() {
  rs = hashu(uint(gl_FragCoord.x) + 4096u * uint(gl_FragCoord.y) + 16777619u * uint(uSeed + 1)) | 1u; rnd(); rnd();
  vec2 q = (gl_FragCoord.xy + vec2(rnd(), rnd()) - 0.5 * uRes) / uRes.y * 2.0;
  vec3 w = normalize(uTgt - uCam), u = normalize(cross(w, vec3(0, 1, 0))), v = cross(u, w);
  o = shade(uCam, normalize(w + (u * q.x + v * q.y) * uFov));
  o.rgb *= o.a > 0.0 ? 1.0 : 0.0;
}`;

const GOLD = 'vec3(1.0, 0.63, 0.19)';
export const OBJS = {
  // 第1章 ヴォイド・エンペラーの冠：頭のあった所は、光を返さない穴のまま
  crown: { cam: [0, 2.35, 6.4], tgt: [0, 0.36, 0], fov: 0.225, step: 0.8, tent: 'gold', map: `
vec2 map(vec3 p) {
  float r = length(p.xz), a = atan(p.x, p.z), N = 10.0, id = floor(a / (2.0 * PI) * N + 0.5), la = a - id * 2.0 * PI / N;
  vec3 q = vec3(sin(la) * r, p.y, cos(la) * r);
  vec2 bq = abs(vec2(r - 1.0, p.y)) - vec2(0.025, 0.19);
  float d = length(max(bq, 0.0)) + min(max(bq.x, bq.y), 0.0) - 0.02;
  d = min(d, length(vec2(r - 1.015, abs(p.y) - 0.2)) - 0.045);
  // 玉のふち飾り
  float M2 = 60.0, lb = a - floor(a / (2.0 * PI) * M2 + 0.5) * 2.0 * PI / M2;
  d = min(d, length(vec3(sin(lb) * r, abs(p.y) - 0.135, cos(lb) * r - 1.05)) - 0.024);
  float even = step(0.5, abs(mod(id, 2.0))), fr = 0.5 + 0.5 * cos(id * 2.0 * PI / N);
  float H = even > 0.5 ? 0.62 : 0.98 + 0.34 * fr;
  // とげ：外へ反って細くなる。背に稜線
  vec3 s = q; s.z -= 1.0 + 0.2 * pow(max(0.0, (p.y - 0.15) / H), 1.7); s.x *= 1.0 + 0.0 * s.y;
  float w = 0.17 * pow(clamp(1.0 - (p.y - 0.12) / H, 0.0, 1.0), 0.8);
  float bl = (abs(s.x) + abs(s.z) * 2.1 - w) * 0.42; bl = max(bl, max(0.12 - p.y, p.y - 0.12 - H));
  d = smin(d, bl, 0.05);
  // 石の台座
  vec3 g = q - vec3(0.0, 0.0, 1.05); float gs = even > 0.5 ? 0.62 : 1.0;
  float bez = length(vec2(length(g.xy * vec2(1.0, 0.78)) - 0.115 * gs, g.z)) - 0.022; d = min(d, bez);
  vec2 res = vec2(d, 1.0);
  float gem = (length(g * vec3(1.0, 0.78, 1.35)) - 0.108 * gs) * 0.75; if (gem < res.x) res = vec2(gem, even > 0.5 ? 3.0 : 2.0);
  // 中の闇
  float v = max(r - 0.965, abs(p.y + 0.02) - 0.17); if (v < res.x) res = vec2(v, 4.0);
  return res;
}
M mat(vec3 p, float id, vec3 n, vec3 rd) {
  if (id < 1.5) { float w = fbm(p * 9.0), s = fbm(p * vec3(60.0, 14.0, 60.0)); return M(${GOLD} * (0.86 + 0.2 * w), 1.0, 0.13 + 0.16 * w * s * 2.0, vec3(0.0), 0.0); }
  if (id < 3.5) { vec3 c = id < 2.5 ? vec3(0.75, 0.02, 0.32) : vec3(0.28, 0.07, 0.72); float k = pow(max(0.0, dot(n, -rd)), 1.6), lo = smoothstep(0.1, -0.1, p.y); return M(c * 0.35, 0.0, 0.04, c * (0.12 + 0.75 * k * lo + 0.2 * k), 1.0); }
  float r = length(p.xz); vec3 e = vec3(0.33, 0.1, 0.85) * (pow(smoothstep(0.62, 0.97, r), 3.0) * 0.5) * step(0.1, n.y);
  return M(vec3(0.0), 0.0, 1.0, e, 0.0);
}` },
  // 第2章 アザトースの夢だった泡宇宙：つぶれた薄い膜の中に、ひしゃげた銀河と星が残る
  bubble: { spp: 64, cam: [0.2, 1.7, 6.4], tgt: [0, -0.02, 0], fov: 0.2, step: 0.55, map: `
float dent(vec3 p, vec3 c, float r) { return r - length(p - c); }
vec2 map(vec3 p) {
  p.xy *= rot(-0.16);
  vec3 q = p * vec3(0.93, 1.22, 0.93);
  float d = length(q) - 1.08;
  // 上から踏みつぶしたへこみ：折れ目が角のまま残る
  d = smax(d, dent(p, vec3(0.38, 1.42, 0.55), 1.18), 0.03);
  d = smax(d, dent(p, vec3(-1.32, 0.95, 0.85), 1.02), 0.025);
  d = smax(d, dent(p, vec3(1.42, -0.2, 1.05), 0.92), 0.025);
  d = smax(d, dent(p, vec3(-0.62, -1.25, 1.2), 0.98), 0.025);
  d = smax(d, dent(p, vec3(-0.35, 1.3, -0.9), 0.95), 0.03);
  d = smax(d, dent(p, vec3(1.55, 0.75, -0.5), 0.8), 0.03); d = smax(d, dent(p, vec3(-1.6, -0.45, 0.1), 0.72), 0.03);
  // しわ
  float w = abs(noise(p * 2.7 + 4.0) - 0.5) + 0.5 * abs(noise(p * 6.1) - 0.5);
  d += 0.05 * smoothstep(0.22, 0.0, w);
  return vec2(d, 1.0);
}
M mat(vec3 p, float id, vec3 n, vec3 rd) { return M(vec3(0.0), 0.0, 1.0, vec3(0.0), 0.0); }`, trace: `
vec3 nrm(vec3 p) { vec2 e = vec2(0.0015, -0.0015); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
vec3 film(vec3 p, float c) { float th = 330.0 + 420.0 * fbm(p * 1.6 + vec3(0.0, p.y * 1.4, 0.0)) + 130.0 * p.y; float ph = 4.0 * PI * 1.33 * th * sqrt(1.0 - (1.0 - c * c) / 1.77); return 0.5 - 0.5 * cos(vec3(ph / 640.0, ph / 540.0, ph / 450.0)); }
vec3 star(vec3 p, float s, float k) { vec3 g = p * s, b = floor(g), f = fract(g) - 0.5, r = h33(b + 3.0); if (r.x > k) return vec3(0.0); float d = length(f - (h33(b + 9.0) - 0.5) * 0.7); vec3 c = mix(vec3(0.65, 0.8, 1.0), vec3(1.0, 0.78, 0.6), r.y); return c * (0.35 + 2.4 * r.z * r.z) * (exp(-d * d * 420.0) * 34.0 + exp(-d * d * 60.0) * 1.2); }
vec4 shade(vec3 ro, vec3 rd) {
  float t = 0.0; bool hit = false; for (int i = 0; i < 160; i++) { float d = map(ro + rd * t).x; if (d < 0.0006) { hit = true; break; } t += d * STEP; if (t > 12.0) break; }
  if (!hit) return vec4(0.0);
  vec3 p = ro + rd * t, n = nrm(p), L = vec3(0.0), T = vec3(1.0); float c = max(0.0, -dot(n, rd)), f = pow(1.0 - c, 3.2);
  L += film(p, c) * (0.10 + 1.5 * f) * env(reflect(rd, n)) + film(p, c) * f * vec3(0.55, 0.5, 0.75);
  T *= mix(vec3(1.0), 0.72 + 0.5 * film(p + 2.0, c), 0.75) * (1.0 - 0.6 * f);
  // 中：暗い空間・銀河の腕・星
  float s = 0.02 + 0.03 * rnd(); vec3 q = p + rd * 0.01;
  for (int i = 0; i < 74; i++) {
    q = p + rd * s; float d = map(q).x; if (d > 0.0 && s > 0.05) break;
    vec3 g = q - vec3(-0.05, -0.2, 0.0); g.xy *= rot(-0.3); g.yz *= rot(0.52); float r = length(g.xz), a = atan(g.z, g.x);
    float crump = noise(g * 3.4) - 0.5; g.y += crump * 0.2;
    float arm = pow(0.5 + 0.5 * cos(2.0 * a - 7.5 * log(r + 0.12) + crump * 2.0), 2.4), disk = exp(-g.y * g.y * 90.0) * exp(-r * 2.5), dust = fbm(g * 7.0);
    vec3 e = mix(vec3(0.35, 0.5, 1.5), vec3(1.4, 0.35, 1.0), smoothstep(0.1, 0.75, r + 0.3 * crump)) * disk * arm * (0.15 + 2.6 * dust * dust) * 21.0;
    e += vec3(1.6, 1.15, 0.75) * exp(-dot(g, g) * 170.0) * 30.0;
    float neb = pow(fbm(q * 2.3 + 11.0), 3.0); e += mix(vec3(0.5, 0.08, 0.75), vec3(0.05, 0.35, 0.8), noise(q * 1.7)) * neb * 2.4;
    e += star(q, 5.5, 0.34) * 1.0 + star(q + 5.0, 10.0, 0.2) * 0.8;
    L += T * e * 0.03; T *= exp(-0.03 * (vec3(0.75, 0.8, 0.6) + 3.0 * disk * dust)); s += 0.03;
  }
  // 奥の膜：内側から見た映り込み
  vec3 m = nrm(q); if (dot(m, rd) > 0.0) m = -m; float c2 = max(0.0, -dot(m, rd)), f2 = pow(1.0 - c2, 3.0);
  L += T * film(q, c2) * (0.05 + 0.8 * f2) * env(reflect(rd, m)); 
  return vec4(min(L, vec3(12.0)), 1.0);
}` },
  // 第3章 渾沌：黄色い袋（山海経「其狀如黃囊」）に、七日で開けられた七つの穴（荘子「日鑿一竅」）
  sack: { cam: [0.5, 1.5, 6.6], tgt: [0, 0.02, 0], fov: 0.215, step: 0.6, map: `
float holes(vec3 p) {
  float d = 9.0; vec3 q = p; q.x = abs(q.x);
  float j = (noise(p * 9.0) - 0.5) * 0.06 + (noise(p * 22.0) - 0.5) * 0.03;
  d = min(d, length((q - vec3(0.36, 0.10, 0.86)) * vec3(1.0, 1.25, 0.5)) - 0.125);
  d = min(d, length((q - vec3(0.9, -0.02, 0.42)) * vec3(0.6, 0.8, 1.0)) - 0.12);
  d = min(d, length((q - vec3(0.105, -0.2, 0.98)) * vec3(1.0, 0.9, 0.5)) - 0.058);
  d = min(d, length((p - vec3(0.0, -0.52, 0.9)) * vec3(0.55, 1.2, 0.5)) - 0.125);
  return d + j;
}
float body(vec3 p) {
  float a = atan(p.x, p.z), r = length(p.xz), y = p.y;
  // 胴：下ぶくれ。口へ向かってしぼる
  float b = (length((p - vec3(0.0, -0.36, 0.0)) * vec3(0.94, 1.18, 1.0)) - 0.99);
  float neck = r - (0.23 + 0.62 * smoothstep(0.62, 1.18, y) * 0.62 + 0.9 * pow(max(0.0, 0.62 - y), 1.6)); neck = max(neck, max(y - 1.06 - 0.05 * sin(a * 5.0 + 1.0) - 0.03 * sin(a * 9.0), 0.2 - y));
  float d = smin(b, neck, 0.34);
  // 口から下りるひだ
  float amp = smoothstep(-0.45, 0.55, y) * (1.0 - 0.35 * smoothstep(0.65, 1.0, y));
  d += amp * 0.05 * sin(a * 15.0 + 2.2 * sin(a * 3.0) + 1.5 * noise(p * 3.0));
  d += 0.035 * (noise(p * 2.6 + 3.0) - 0.5) * 2.0;
  // 置いてつぶれた底
  return smax(d, -y - 1.02, 0.2);
}
vec2 map(vec3 p) {
  float d = body(p), h = holes(p);
  // 中は空：厚み 0.07 の皮
  float sk = max(d, -(d + 0.075));
  float lip = smoothstep(0.1, 0.0, abs(h)) * 0.018;
  sk = smax(sk - lip, -h, 0.03);
  float r = length(p.xz), op = max(r - 0.05 - 0.6 * smoothstep(0.62, 1.18, p.y) * 0.62 - 0.1, -(p.y - 0.62));
  sk = max(sk, -max(d + 0.05, 0.66 - p.y));
  vec2 res = vec2(sk * 0.9, 1.0);
  // 口をしばる紐
  float a = atan(p.x, p.z); vec2 c = vec2(r - 0.295 - 0.012 * sin(a * 15.0), p.y - 0.6 - 0.02 * sin(a));
  float tw = 0.012 * sin(a * 40.0 + 30.0 * c.y);
  float cd = min(length(c) - 0.05, length(c - vec2(0.0, 0.085)) - 0.047) + tw * 0.5;
  cd = min(cd, length((p - vec3(0.06, 0.63, 0.35)) * vec3(1.0, 1.0, 0.8)) - 0.085);
  cd = min(cd, cone(p, vec3(0.08, 0.6, 0.38), vec3(0.17, 0.42, 0.56), 0.04, 0.034)); cd = min(cd, cone(p, vec3(0.17, 0.42, 0.56), vec3(0.2, 0.3, 0.7), 0.034, 0.05));
  cd = min(cd, cone(p, vec3(0.03, 0.6, 0.38), vec3(-0.08, 0.45, 0.53), 0.04, 0.034)); cd = min(cd, cone(p, vec3(-0.08, 0.45, 0.53), vec3(-0.07, 0.36, 0.64), 0.034, 0.05));
  if (cd * 0.8 < res.x) res = vec2(cd * 0.8, 2.0);
  return res;
}
M mat(vec3 p, float id, vec3 n, vec3 rd) {
  if (id < 1.5) {
    float d = body(p), h = holes(p), in_ = smoothstep(-0.02, -0.06, d);
    vec2 v = voro(p * 17.0); float g = smoothstep(0.0, 0.16, v.y - v.x), m = fbm(p * 2.4), f = fbm(p * 30.0);
    vec3 c = mix(vec3(0.86, 0.47, 0.06), vec3(0.72, 0.2, 0.03), smoothstep(0.35, 0.7, m)); c = mix(c * 0.55, c, 0.35 + 0.65 * g); c *= 0.8 + 0.4 * f;
    // 穴のふちは焦げ茶、すれた所は明るく
    c = mix(vec3(0.16, 0.045, 0.02), c, smoothstep(0.0, 0.1, h)); c *= mix(1.0, 0.03, in_);
    return M(c, 0.0, 0.42 + 0.2 * (1.0 - g), vec3(0.0), mix(0.75, 0.0, in_));
  }
  float s = 0.5 + 0.5 * sin(atan(p.x, p.z) * 40.0 + p.y * 60.0);
  return M(mix(vec3(0.3, 0.05, 0.04), vec3(0.62, 0.12, 0.08), s), 0.0, 0.6, vec3(0.0), 0.3);
}` },
  // 第4章 ウロボロス：鋳た金塊。上の面に、尾をくわえた蛇の刻印
  gold: { cam: [2.5, 3.5, 5.0], tgt: [0, -0.02, 0], fov: 0.225, step: 0.75, tex: 'gold', tent: 'gold', map: `
float stamp(vec2 q) { vec2 u = q / vec2(2.3, 1.2) + 0.5; if (u.x < 0.0 || u.y < 0.0 || u.x > 1.0 || u.y > 1.0) return 0.0; return texture(uTex, u).r; }
vec2 map(vec3 p) {
  float k = 1.0 - 0.2 * (clamp(p.y, -0.4, 0.4) + 0.36);
  vec3 q = vec3(p.x / k, p.y, p.z / k);
  vec3 b = abs(q) - vec3(1.3, 0.36, 0.76) + 0.085;
  float d = length(max(b, 0.0)) + min(max(b.x, max(b.y, b.z)), 0.0) - 0.085;
  // 鋳た面：上は冷えて少しくぼみ、縁が立つ。横は型の肌
  float top = smoothstep(0.3, 0.36, p.y);
  float edge = max(abs(q.x) - 1.12, abs(q.z) - 0.58);
  d += top * 0.03 * smoothstep(0.1, -0.12, edge);
  d += 0.006 * (fbm(p * 5.0) - 0.5) + 0.0018 * (noise(p * 46.0) - 0.5) * (1.0 - top * 0.6);
  if (p.y > 0.2) d += 0.045 * stamp(p.xz);
  return vec2(d * 0.85, 1.0);
}
M mat(vec3 p, float id, vec3 n, vec3 rd) { float w = fbm(p * 7.0), s = p.y > 0.2 ? stamp(p.xz) : 0.0; return M(${GOLD} * (0.93 + 0.1 * w) * (1.0 - 0.62 * s), 1.0, 0.15 + 0.14 * w + 0.12 * s, vec3(0.0), 0.0); }` },
  // 第5章 赤い竜：喉に一枚だけ逆さに生えた鱗（『韓非子』説難「其喉下有逆鱗徑尺」）。先が上を向く。年輪のような段と、まんなかの稜。むしり取った根もとは黒く、割れ目にまだ燠が残る
  scale: { spp: 160, cam: [0.35, 0.75, 6.5], tgt: [0.0, 0.06, 0], fov: 0.205, step: 0.4, map: `
// 輪郭：1 が縁。先（上）はとがり、根もと（下）は丸い
float rim(vec2 q) { float up = q.y + 0.18, s = smoothstep(-0.55, 0.45, up); return pow(max(up, 0.0) / 1.42, 1.28) + pow(max(-up, 0.0) / 0.9, 2.2) + pow(abs(q.x), mix(2.2, 1.55, s)); }
// 段の並び：根もとに寄った中心から、外へ広がる
float ring(vec2 q) { float g = clamp(rim(q), 0.0, 1.0); return clamp(rim(q + vec2(0.0, 0.46 * (1.0 - g))), 0.0, 1.2); }
vec3 pose(vec3 p) { p.xy *= rot(0.2); p.xz *= rot(-0.42); p.yz *= rot(0.16); return p; }
float torn(vec2 q) { return smoothstep(-0.32, -0.98, q.y + 0.42 * (noise(vec3(q * 2.7, 6.0)) - 0.5) + 0.16 * (noise(vec3(q * 9.0, 3.0)) - 0.5)); }
vec2 map(vec3 p) {
  p = pose(p); vec2 q = p.xy;
  float t = torn(q), g = rim(q) + t * (0.16 * (noise(vec3(q * 4.0, 1.0)) - 0.35) + 0.09 * (noise(vec3(q * 11.0, 5.0)) - 0.5)), r = ring(q);
  // 反り：両脇が後ろへ深く丸まり、先は前へ反る。まんなかに鋭い稜
  float z = 0.36 - 0.62 * q.x * q.x - 0.26 * q.y * q.y + 0.17 * pow(max(0.0, q.y), 3.0) + 0.15 * exp(-abs(q.x) / 0.13) * smoothstep(1.15, 0.5, g) * (1.0 - 0.8 * t);
  // 段：外側だけ切り立つ。縁へ行くほど幅が広い
  float k = pow(r, 1.25) * 7.0 + 0.12 * noise(vec3(q * 2.2, 8.0)), f = fract(k);
  z += 0.03 * (f < 0.88 ? f / 0.88 : (1.0 - f) / 0.12) * smoothstep(0.03, 0.25, r) * (1.0 - 0.5 * t) + 0.02 * (noise(vec3(q * 2.6, 4.0)) - 0.5) + t * 0.05 * (fbm(vec3(q * 6.0, 2.0)) - 0.5);
  float th = mix(0.12, 0.03, smoothstep(0.3, 1.0, g));
  return vec2(smax(abs(p.z - z) - th, (g - 1.0) * 0.4, 0.05), 1.0);
}
M mat(vec3 p, float id, vec3 n, vec3 rd) {
  p = pose(p); vec2 q = p.xy; float g = rim(q), r = ring(q), t = torn(q), m = fbm(vec3(q * 2.6, 2.0)), f = fract(pow(r, 1.25) * 7.0 + 0.12 * noise(vec3(q * 2.2, 8.0)));
  float edge = smoothstep(0.78, 1.0, g) * (1.0 - t), root = smoothstep(0.25, 0.95, t + 0.4 * (m - 0.5));
  // 深い紅。根もとほど黒く、段の谷は沈む
  vec3 c = mix(vec3(0.2, 0.0, 0.006), vec3(0.5, 0.004, 0.006), smoothstep(0.1, 0.95, r)); c *= 0.55 + 0.45 * smoothstep(0.0, 0.35, f) + 0.5 * (m - 0.5);
  c = mix(c, vec3(0.022, 0.008, 0.01), root);
  // 薄い縁だけ、光が透ける
  vec3 e = vec3(0.95, 0.11, 0.015) * edge * edge * 0.5;
  // 根もとの割れ目に残る燠
  vec2 v = voro(vec3(q * 5.2, 3.0) + 0.5 * fbm(vec3(q * 6.0, 0.0))); float cr = smoothstep(0.045, 0.0, v.y - v.x) * root * smoothstep(0.35, 0.6, fbm(vec3(q * 2.4, 9.0)) + 0.25 * t);
  e += vec3(1.0, 0.2, 0.02) * cr * 2.6 + vec3(0.5, 0.03, 0.0) * smoothstep(0.22, 0.0, v.y - v.x) * root * 0.12;
  // 漆のような上塗りの下に、赤い金属の照り
  float F = 0.028 + 0.9 * pow(1.0 - max(0.0, -dot(n, rd)), 5.0), dull = max(root, 0.0);
  if (rnd() < F * (1.0 - 0.75 * dull)) return M(vec3(1.0), 1.0, 0.04, e, 0.0);
  if (rnd() < 0.8 * (1.0 - dull)) return M(c, 1.0, 0.16 + 0.1 * m, e, 0.0);
  return M(c, 0.0, 0.5, e, 0.0);
}` },
};
export const fragOf = (o) => COMMON.replace('vec3 env(vec3 d) {', `#define TENT(d) (${TENTS[o.tent || 'none']})\nvec3 env(vec3 d) {`) + `#define STEP ${o.step.toFixed(2)}\n` + o.map + (o.trace || TRACE) + MAIN;
