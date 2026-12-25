// 鑑定で開けるジュエリーケース（img/gear/case_0.webp 閉じた・case_1.webp 開いた）を光線追跡で描く計算（書き出し用）
import { COMMON, TENTS } from '../loot/shader.js';
export const CASE = { cam: [0, 3.3, 5.6], tgt: [0, 0.62, -0.05], fov: 0.163, spp: 160 };
export const caseFrag = (open) => COMMON.replace('vec3 env(vec3 d) {', `#define TENT(d) (${TENTS.gold} * 0.5)\nvec3 env(vec3 d) {`) + `
float box(vec3 p, vec3 b, float r) { vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
// 材質：1 ビロード、2 金、3 サテン
vec2 lid(vec3 p) {
  // 蓋（座標は、閉じたときの合わせ目が y = 0、蝶つがいが z = -0.5）
  float up = smoothstep(0.02, 0.2, p.y), dome = p.y - up * (0.05 * (1.0 - pow(min(1.0, abs(p.x) / 0.66), 2.5)) + 0.05 * (1.0 - pow(min(1.0, abs(p.z) / 0.52), 2.5)));
  float d = box(vec3(p.x, dome - 0.13, p.z), vec3(0.66, 0.14, 0.52), 0.1); d = max(d, -p.y + 0.004);
  vec2 h = vec2(d, 1.0);
  ${open ? 'float c = box(p - vec3(0.0, 0.02, 0.0), vec3(0.57, 0.12, 0.43), 0.05); h.x = max(h.x, -c); float s = box(p - vec3(0.0, 0.115, 0.0), vec3(0.58, 0.035, 0.44), 0.03) + 0.006 * sin(p.x * 26.0); if (s < h.x) h = vec2(s, 3.0);' : ''}
  float e = box(p - vec3(0.0, 0.02, 0.0), vec3(0.672, 0.018, 0.532), 0.014); ${open ? 'e = max(e, -box(p, vec3(0.6, 0.3, 0.46), 0.04));' : ''} if (e < h.x) h = vec2(e, 2.0);
  return h;
}
vec2 map(vec3 p) {
  float d = box(p - vec3(0.0, 0.2, 0.0), vec3(0.66, 0.22, 0.52), 0.07); d = max(d, p.y - 0.4);
  vec2 h = vec2(d, 1.0);
  ${open ? `float c = box(p - vec3(0.0, 0.36, 0.0), vec3(0.575, 0.22, 0.435), 0.05); h.x = max(h.x, -c);
  // 内張り：丸く巻いたサテンを並べ、真ん中に差し込みの溝
  float z = p.z; float s = 9.0; for (int i = 0; i < 4; i++) { float zc = -0.315 + 0.21 * float(i); vec2 q = vec2(p.y - 0.255 + 0.035 * pow(abs(p.x) * 1.7, 4.0), z - zc); s = min(s, length(q * vec2(1.0, 0.95)) - 0.112); } s = max(s, abs(p.x) - 0.572);
  if (s < h.x) h = vec2(s * 0.9, 3.0);` : ''}
  float e = box(p - vec3(0.0, 0.385, 0.0), vec3(0.672, 0.018, 0.532), 0.014); ${open ? 'e = max(e, -box(p - vec3(0.0, 0.4, 0.0), vec3(0.6, 0.3, 0.46), 0.04));' : ''} if (e < h.x) h = vec2(e, 2.0);
  float k = box(p - vec3(0.0, 0.37, 0.535), vec3(0.06, 0.05, 0.02), 0.018); if (k < h.x) h = vec2(k, 2.0);
  // 底の金の足
  float f = box(p - vec3(0.0, -0.005, 0.0), vec3(0.6, 0.02, 0.46), 0.015); if (f < h.x) h = vec2(f, 2.0);
  vec3 q = p - vec3(0.0, 0.405, -0.5); ${open ? 'q.yz *= rot(1.78);' : ''} q.z -= 0.5; vec2 l = lid(q); if (l.x < h.x) h = l;
  return h;
}
vec3 nrm(vec3 p) { vec2 e = vec2(0.001, -0.001); return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x); }
vec2 march(vec3 ro, vec3 rd) { float t = 0.0; for (int i = 0; i < 170; i++) { vec2 h = map(ro + rd * t); if (h.x < 0.0006) return vec2(t, h.y); t += h.x * 0.85; if (t > 13.0) break; } return vec2(-1.0); }
vec3 cosDir(vec3 n) { float a = rnd() * 2.0 * PI, z = rnd() * 2.0 - 1.0, r = sqrt(max(0.0, 1.0 - z * z)); return normalize(n + vec3(r * cos(a), r * sin(a), z) * 0.999); }
vec3 ggx(vec3 n, float ro) { float a = ro * ro, u = rnd(), th = atan(a * sqrt(u / max(1e-5, 1.0 - u))), ph = rnd() * 2.0 * PI; vec3 t = normalize(abs(n.y) < 0.9 ? cross(n, vec3(0, 1, 0)) : cross(n, vec3(1, 0, 0))), b = cross(n, t); return normalize(n * cos(th) + (t * cos(ph) + b * sin(ph)) * sin(th)); }
vec4 shade(vec3 ro, vec3 rd) {
  vec3 L = vec3(0.0), T = vec3(1.0); float al = 0.0;
  for (int b = 0; b < 6; b++) {
    vec2 h = march(ro, rd); if (h.x < 0.0) { if (b > 0) L += T * env(rd); break; }
    al = 1.0; vec3 p = ro + rd * h.x, n = nrm(p); if (dot(n, rd) > 0.0) n = normalize(n - 1.01 * dot(n, rd) * rd); float cv = max(0.0, -dot(n, rd)), f = pow(1.0 - cv, 5.0);
    if (h.y < 1.5) { float w = fbm(p * vec3(60.0, 24.0, 60.0)); L += T * vec3(0.022, 0.026, 0.085) * pow(1.0 - cv, 2.4) * (0.6 + 0.8 * w); T *= vec3(0.014, 0.017, 0.05) * (0.7 + 0.7 * w); rd = cosDir(n); }
    else if (h.y < 2.5) { rd = reflect(rd, ggx(n, 0.13)); if (dot(rd, n) < 0.0) rd = reflect(rd, n); T *= vec3(1.0, 0.66, 0.24) + 0.3 * f; }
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
