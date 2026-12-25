// 戦利品の絵の書き出し（tools/loot-bake.html から使う）。n 枚を重ねて、背景の透けた 1 枚にする
import { OBJS, fragOf } from './shader.js';
import { TEX } from './tex.js';
const VS = '#version 300 es\nvoid main() { vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0); }';
const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { preserveDrawingBuffer: true });
gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_float_blend');
const progs = {};
function prog(id) {
  if (progs[id]) return progs[id];
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, OBJS[id].frag || fragOf(OBJS[id])]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(id + '\n' + gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  return (progs[id] = p);
}
const tone = (x) => { x = Math.max(0, x); const v = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); return Math.pow(Math.min(1, Math.max(0, v)), 1 / 2.2); };
export function start(id, w, h = w) {
  const O = OBJS[id], p = prog(id);
  cv.width = w; cv.height = h;
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, w, h, 0, gl.RGBA, gl.FLOAT, null);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.useProgram(p); const U = (n) => gl.getUniformLocation(p, n);
  if (O.tex) { const c = TEX[O.tex](), x = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); gl.uniform1i(U('uTex'), 1); }
  gl.uniform2f(U('uRes'), w, h); gl.uniform3fv(U('uCam'), O.cam); gl.uniform3fv(U('uTgt'), O.tgt); gl.uniform1f(U('uFov'), O.fov);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
  let n = 0;
  return {
    add(k, seed = 0) { for (let i = 0; i < k; i++) { gl.uniform1i(U('uSeed'), seed + n); gl.drawArrays(gl.TRIANGLES, 0, 3); n++; } gl.finish(); },
    // 重ねた和をそのまま返す（ほかのタブで描いた分と足すため）
    read() { const a = new Float32Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, a); return { a, n, w, h }; },
  };
}
export function image({ a, n, w, h }, q = 0.9) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
    const s = ((h - 1 - y) * w + i) * 4, d = (y * w + i) * 4, al = a[s + 3] / n;
    if (al <= 0) continue;
    const v = [0, 1, 2].map((k) => tone(a[s + k] / n / al));
    for (let k = 0; k < 3; k++) im.data[d + k] = v[k] * 255;
    im.data[d + 3] = al * 255;
  }
  x.putImageData(im, 0, 0); return c.toDataURL('image/webp', q);
}
