// 鑑定で開けるジュエリーケース（img/gear/case_0.webp 閉じた・case_1.webp 開いた）を光線追跡で描く計算（書き出し用）。
// fine は竜の撃破ボーナスの分（fine_0・fine_1）：同じ箱に、金の帯・角金具・錠前・蓋の裏の紋を足す（浮き彫りの地図は fine.js）
import { COMMON, TENTS } from '../loot/shader.js';
import { FINE } from './fine.js';
export const CASE = { cam: [0, 3.3, 5.6], tgt: [0, 0.62, -0.05], fov: 0.163, spp: 160 };
export const caseFrag = (open, fine) => COMMON.replace('vec3 env(vec3 d) {', `#define TENT(d) (${TENTS.gold} * 0.5)\nvec3 env(vec3 d) {`) + `
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
// 材質：1 ビロード、2 金、3 サテン${fine ? `、4 ダイヤ
// 浮き彫りの高さ。t は fine.js の地図の上の場所（画素）
float rel(float x, float y) { return textureLod(uTex, vec2(x / ${FINE.W}.0, y / ${FINE.H}.0), 0.6).r; }
// 帯の鋲：s は帯に沿った場所、b は箱の面からの高さ
float stud(vec3 p, float s, float lim, float b) { return length(vec3(abs(p.x) - 0.3, s - clamp(floor(s / 0.092 + 0.5), -lim, lim) * 0.092, b - 0.022)) - 0.017; }` : ''}
vec2 lid(vec3 p) {
  // 蓋（座標は、閉じたときの合わせ目が y = 0、蝶つがいが z = -0.5）
  float up = smoothstep(0.02, 0.2, p.y), dome = p.y - up * (0.05 * (1.0 - pow(min(1.0, abs(p.x) / 0.66), 2.5)) + 0.05 * (1.0 - pow(min(1.0, abs(p.z) / 0.52), 2.5)));
  float d = box(vec3(p.x, dome - 0.13, p.z), vec3(0.66, 0.14, 0.52), 0.1); ${fine ? 'float b = d, g = p.y > 0.03 && b > -0.008 && b < 0.12 ? rel((p.x + 0.68) * 1000.0, clamp((0.81 - p.y + p.z) * 1000.0, 4.0, 1334.0)) : 0.0; d -= 0.02 * g; ' : ''}d = max(d, -p.y + 0.004);
  vec2 h = vec2(d, ${fine ? 'g > 0.4 ? 2.0 : ' : ''}1.0);
  ${open ? 'float c = box(p - vec3(0.0, 0.02, 0.0), vec3(0.57, 0.12, 0.43), 0.05); h.x = max(h.x, -c); float s = box(p - vec3(0.0, 0.115, 0.0), vec3(0.58, 0.035, 0.44), 0.03) + 0.006 * sin(p.x * 26.0); if (s < h.x) h = vec2(s, 3.0);' : ''}${open && fine ? `
  float r = rel(${FINE.W / 2}.0 + p.x * 700.0, ${FINE.LID + FINE.BOX + FINE.BACK / 2}.0 - p.z * 700.0), m = box(p - vec3(0.0, 0.115, 0.0), vec3(0.58, 0.035, 0.44), 0.03) - 0.008 * r; if (r > 0.4 && m < h.x) h = vec2(m, 2.0);` : ''}
  float e = box(p - vec3(0.0, 0.02, 0.0), vec3(0.672, 0.018, 0.532), 0.014); ${open ? 'e = max(e, -box(p, vec3(0.6, 0.3, 0.46), 0.04));' : ''} if (e < h.x) h = vec2(e, 2.0);${fine ? `
  if (p.y > 0.05) { float n = stud(p, p.y - p.z - 0.04, 7.0, b); if (n < h.x) h = vec2(n, 4.0); }` : ''}
  return h;
}
vec2 map(vec3 p) {
  float d = box(p - vec3(0.0, 0.2, 0.0), vec3(0.66, 0.22, 0.52), 0.07); ${fine ? `float b = d, g = p.y < 0.37 && p.z > 0.3 && b > -0.008 && b < 0.12 ? rel((p.x + 0.68) * 1000.0, clamp(${FINE.LID}.0 + (0.42 - p.y) * 1000.0, 1346.0, 1774.0)) : 0.0; d -= 0.02 * g; ` : ''}d = max(d, p.y - 0.4);
  vec2 h = vec2(d, ${fine ? 'g > 0.4 ? 2.0 : ' : ''}1.0);
  ${open ? `float c = box(p - vec3(0.0, 0.36, 0.0), vec3(0.575, 0.22, 0.435), 0.05); h.x = max(h.x, -c);
  // 内張り：丸く巻いたサテンを並べ、真ん中に差し込みの溝
  float z = p.z; float s = 9.0; for (int i = 0; i < 4; i++) { float zc = -0.315 + 0.21 * float(i); vec2 q = vec2(p.y - 0.255 + 0.035 * pow(abs(p.x) * 1.7, 4.0), z - zc); s = min(s, length(q * vec2(1.0, 0.95)) - 0.112); } s = max(s, abs(p.x) - 0.572);
  if (s < h.x) h = vec2(s * 0.9, 3.0);` : ''}
  float e = box(p - vec3(0.0, 0.385, 0.0), vec3(0.672, 0.018, 0.532), 0.014); ${open ? 'e = max(e, -box(p - vec3(0.0, 0.4, 0.0), vec3(0.6, 0.3, 0.46), 0.04));' : ''} if (e < h.x) h = vec2(e, 2.0);
  ${fine ? `float k = box(p - vec3(0.0, 0.352, 0.546), vec3(0.05, 0.072, 0.02), 0.016); if (k < h.x) h = vec2(k, 2.0);
  k = min(length((p - vec3(0.0, 0.366, 0.566)) * vec3(1.0, 1.0, 1.3)) - 0.026, stud(p, p.y - 0.17, 1.0, b)); if (k < h.x) h = vec2(k, 4.0);` : 'float k = box(p - vec3(0.0, 0.37, 0.535), vec3(0.06, 0.05, 0.02), 0.018); if (k < h.x) h = vec2(k, 2.0);'}
  // 底の金の足
  float f = box(p - vec3(0.0, -0.005, 0.0), vec3(0.6, 0.02, 0.46), 0.015); if (f < h.x) h = vec2(f, 2.0);
  vec3 q = p - vec3(0.0, 0.405, -0.5); ${open ? 'q.yz *= rot(1.78);' : ''} q.z -= 0.5; vec2 l = lid(q); if (l.x < h.x) h = l;
  return h;
}
vec3 nrm(vec3 p) { vec2 e = vec2(0.001, -0.001); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
vec2 march(vec3 ro, vec3 rd) { float t = 0.0; for (int i = 0; i < ${fine ? 230 : 170}; i++) { vec2 h = map(ro + rd * t); if (h.x < 0.0006) return vec2(t, h.y); t += h.x * ${fine ? 0.75 : 0.85}; if (t > 13.0) break; } return vec2(-1.0); }
vec3 cosDir(vec3 n) { float a = rnd() * 2.0 * PI, z = rnd() * 2.0 - 1.0, r = sqrt(max(0.0, 1.0 - z * z)); return normalize(n + vec3(r * cos(a), r * sin(a), z) * 0.999); }
vec3 ggx(vec3 n, float ro) { float a = ro * ro, u = rnd(), th = atan(a * sqrt(u / max(1e-5, 1.0 - u))), ph = rnd() * 2.0 * PI; vec3 t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), b = cross(n, t); return normalize(n * cos(th) + (t * cos(ph) + b * sin(ph)) * sin(th)); }
vec4 shade(vec3 ro, vec3 rd) {
  vec3 L = vec3(0.0), T = vec3(1.0); float al = 0.0;
  for (int b = 0; b < 6; b++) {
    vec2 h = march(ro, rd); if (h.x < 0.0) { if (b > 0) L += T * env(rd); break; }
    al = 1.0; vec3 p = ro + rd * h.x, n = nrm(p); if (dot(n, rd) > 0.0) n = normalize(n - 1.01 * dot(n, rd) * rd); float cv = max(0.0, -dot(n, rd)), f = pow(1.0 - cv, 5.0);
    if (h.y < 1.5) { float w = fbm(p * vec3(60.0, 24.0, 60.0)); L += T * vec3(0.022, 0.026, 0.085) * pow(1.0 - cv, 2.4) * (0.6 + 0.8 * w); T *= vec3(0.014, 0.017, 0.05) * (0.7 + 0.7 * w); rd = cosDir(n); }
    else if (h.y < 2.5) { rd = reflect(rd, ggx(n, 0.13)); if (dot(rd, n) < 0.0) rd = reflect(rd, n); T *= vec3(1.0, 0.66, 0.24) + 0.3 * f; }${fine ? `
    // 小さなダイヤ：面ごとに向きを変えた鏡
    else if (h.y > 3.5) { vec3 m = normalize(floor(n * 2.6 + 0.5) + n * 0.25 + 0.001); rd = reflect(rd, m); if (dot(rd, n) < 0.0) rd = normalize(rd - 1.6 * dot(rd, n) * n); T *= vec3(0.93, 0.96, 1.0) * (0.75 + 0.5 * h13(floor(m * 7.0 + p * 40.0))); }` : ''}
    else { float F = 0.05 + 0.5 * f; if (rnd() < 0.22) { T *= F / 0.22; rd = reflect(rd, ggx(n, 0.38)); if (dot(rd, n) < 0.0) rd = reflect(rd, n); } else { T *= vec3(0.13, 0.135, 0.2) * (1.0 - F) / 0.78; rd = cosDir(n); } }
    ro = p + n * 0.003; float k = max(T.x, max(T.y, T.z)); if (k < 0.004) break; if (b > 2) { k = min(k, 0.95); if (rnd() > k) break; T /= k; }
  }
  return vec4(min(L, vec3(7.0)), al);
}
void main() {
  rs = hashu(uint(gl_FragCoord.x) + 4096u * uint(gl_FragCoord.y) + 16777619u * uint(uSeed + 1)) | 1u; rnd(); rnd();
  vec2 q = (gl_FragCoord.xy + vec2(rnd(), rnd()) - 0.5 * uRes) / uRes.y * 2.0;
  vec3 w = normalize(uTgt - uCam), u = normalize(cross(w, vec3(0, 1, 0))), v = cross(u, w);
  o = shade(uCam, normalize(w + (u * q.x + v * q.y) * uFov)); o.rgb *= o.a;
}`;
