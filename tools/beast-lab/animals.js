// 動物は右（+x）向き。y が上、z が手前。返す値は (距離, 材質 0 石・1 目・2 金, 彫りの濃さ)
export const A = {};
// 目：黒い石を金の輪で留める（t は左右対称にした頭の座標、c は中心、n は外向き、r は半径）
const EYE = `
vec2 eye(vec3 t, vec3 c, vec3 n, float r){ n = normalize(n); vec3 q = t - c; float h = dot(q, n); float e = length(q + n * r * .35) - r; vec2 w = vec2(length(q - n * h) - r * .98, h); float g = length(w) - r * .17; return e < g ? vec2(e, 1.) : vec2(g, 2.); }
vec3 put(float d, vec2 e, float g){ return e.x < d ? vec3(e, 0.) : vec3(d, 0., g); }
`;
A.rabbit = EYE + `
// 耳：先のとがった葉の形を、内側へ丸めた厚い板
float earR(vec3 p, float s){ vec3 q = p - vec3(-.07, .1, .08 * s); q = rx(q, -.13 * s); q = rz(q, -.3); q.x += .14 * q.y * q.y; q = ry(q, s > 0. ? -1.05 : -.6);
  vec2 v = abs(vec2(q.x, q.y - .36)); const float H = .4, W = .115, D = (H * H - W * W) / (2. * W); float l = (v.y * D - v.x * 0. > D * H + v.x * 0.) ? length(v - vec2(0, H)) : length(v + vec2(D, 0)) - (D + W);
  float z = q.z + 2.6 * q.x * q.x - .02, r = .03; vec2 w = vec2(l + r, abs(z) - .038 + r); return (min(max(w.x, w.y), 0.) + length(max(w, 0.)) - r) * .8; }
vec3 beast(vec3 p){ vec3 s = vec3(p.xy, abs(p.z));
  float d = el(p, vec3(-.28, -.3, 0), vec3(.5, .43, .37)); d = SM(d, el(p, vec3(.12, -.34, 0), vec3(.3, .34, .27)), .2);
  d = smx(d, -(abs(length((s - vec3(-.34, -.46, .36)).xy / vec2(1.02, 1.)) - .33) - .004), .05);
  float h = el(s, vec3(-.36, -.47, .2), vec3(.33, .33, .2)); d = SM(d, h, .035);
  d = SM(d, rc(s, vec3(-.36, -.77, .27), vec3(.04, -.79, .29), .085, .075), .05);
  d = SM(d, rc(s, vec3(.22, -.5, .12), vec3(.34, -.76, .13), .12, .08), .07); d = SM(d, rc(s, vec3(.34, -.79, .13), vec3(.45, -.8, .14), .075, .065), .04);
  d = SM(d, el(p, vec3(-.79, -.42, 0), vec3(.14, .13, .13)), .04);
  vec3 q = p - vec3(.36, .12, 0); q = ry(q, .62 * uTurn); vec3 t = vec3(q.xy, abs(q.z));
  float k = el(q, vec3(0, 0, 0), vec3(.26, .22, .2)); k = SM(k, el(t, vec3(.17, -.06, .045), vec3(.11, .09, .08)), .09); k = SM(k, el(t, vec3(.02, -.09, .1), vec3(.15, .12, .1)), .08);
  // 鼻と口の彫り
  k = smx(k, -rc(t, vec3(.29, -.04, 0), vec3(.285, -.11, 0), .008, .01), .02); k = smx(k, -rc(t, vec3(.29, -.03, .0), vec3(.26, -.005, .035), .008, .006), .015);
  d = SM(d, k, .13); d = SM(d, min(earR(q, 1.), earR(q, -1.)), .035);
  return vec3(d, 0., 0.); }
`;
A.polar = EYE + `
vec3 beast(vec3 p){ vec3 s = vec3(p.xy, abs(p.z));
  float d = el(p, vec3(-.12, .1, 0), vec3(.52, .29, .27)); d = SM(d, el(p, vec3(-.45, .06, 0), vec3(.3, .33, .28)), .15); d = SM(d, el(p, vec3(.2, .1, 0), vec3(.28, .29, .25)), .12);
  d = SM(d, rc(p, vec3(.3, .14, 0), vec3(.62, .1, .06), .22, .15), .12);
  // 脚：手前と奥で歩みをずらす
  float f = rc(p, vec3(.24, -.02, .15), vec3(.4, -.6, .16), .165, .1); f = SM(f, el(p, vec3(.47, -.67, .16), vec3(.15, .075, .105)), .06);
  f = min(f, SM(rc(p, vec3(.22, -.02, -.14), vec3(.08, -.58, -.15), .15, .095), el(p, vec3(.13, -.67, -.15), vec3(.14, .07, .1)), .06));
  float b = rc(p, vec3(-.48, -.02, .15), vec3(-.62, -.34, .17), .23, .135); b = SM(b, rc(p, vec3(-.62, -.34, .17), vec3(-.6, -.62, .17), .13, .095), .05); b = SM(b, el(p, vec3(-.53, -.68, .17), vec3(.16, .07, .105)), .06);
  float b2 = rc(p, vec3(-.45, -.02, -.14), vec3(-.3, -.34, -.16), .22, .13); b2 = SM(b2, rc(p, vec3(-.3, -.34, -.16), vec3(-.36, -.62, -.16), .13, .09), .05); b2 = SM(b2, el(p, vec3(-.28, -.68, -.16), vec3(.15, .07, .1)), .06);
  d = SM(d, min(f, min(b, b2)), .075); d = SM(d, el(p, vec3(-.75, .1, 0), vec3(.06, .08, .06)), .05);
  vec3 q = p - vec3(.72, .1, .1); q = ry(q, .5 * uTurn); q = rz(q, -.06); vec3 t = vec3(q.xy, abs(q.z));
  float k = el(q, vec3(0, 0, 0), vec3(.19, .145, .145)); k = SM(k, rc(q, vec3(.1, -.03, 0), vec3(.27, -.055, 0), .095, .062), .07);
  k = smx(k, -rc(t, vec3(.33, -.085, 0), vec3(.17, -.085, .1), .007, .007), .02); k = SM(k, el(q, vec3(.315, -.03, 0), vec3(.035, .03, .04)), .012);
  float e = el(t, vec3(-.1, .145, .1), vec3(.04, .06, .05)); e = smx(e, -(length(t - vec3(-.065, .155, .11)) - .03), .015); k = SM(k, e, .025);
  d = SM(d, k, .09);
  return vec3(d, 0., 0.); }
`;
A.tabby = EYE + `
float ear(vec3 t){ vec3 q = t - vec3(-.03, .11, .125); q = rx(q, -.32); q = ry(q, .35); q.x *= 1.8; float d = rc(q, vec3(0, 0, 0), vec3(0, .17, .02), .105, .018); float i = rc(q, vec3(.12, .03, 0), vec3(.06, .15, .015), .07, .012); return smx(d, -i, .025) * .62; }
vec3 beast(vec3 p){ vec3 s = vec3(p.xy, abs(p.z));
  float d = el(p, vec3(-.24, -.47, 0), vec3(.37, .35, .31)); d = SM(d, rc(p, vec3(-.14, -.32, 0), vec3(.1, .08, 0), .3, .19), .12); d = SM(d, el(p, vec3(.14, -.1, 0), vec3(.19, .27, .185)), .1);
  d = SM(d, el(s, vec3(-.16, -.54, .19), vec3(.28, .27, .15)), .03); d = SM(d, el(s, vec3(.07, -.79, .22), vec3(.17, .06, .08)), .04);
  d = SM(d, rc(s, vec3(.17, -.2, .085), vec3(.27, -.72, .085), .115, .068), .05); d = SM(d, el(s, vec3(.32, -.79, .09), vec3(.105, .06, .075)), .04);
  float tl = uFish > .5 ? bz(p, vec3(-.55, -.7, .02), vec3(-.35, -.8, .6), vec3(.22, -.79, .4), .085, .085, .06) : min(bz(p, vec3(-.45, -.74, 0), vec3(-.86, -.86, 0), vec3(-.87, -.4, 0), .085, .08, .072), bz(p, vec3(-.87, -.4, 0), vec3(-.88, -.12, 0), vec3(-1.03, -.02, 0), .072, .066, .055)); d = SM(d, tl, .02);
  vec3 q = p - vec3(.2, .36, .0); q = ry(q, .75 * uTurn); vec3 t = vec3(q.xy, abs(q.z));
  float k = el(q, vec3(0, 0, 0), vec3(.225, .195, .215)); k = SM(k, el(t, vec3(.04, -.06, .1), vec3(.16, .12, .12)), .06); k = SM(k, el(t, vec3(.17, -.065, .035), vec3(.09, .065, .055)), .04); k = SM(k, el(q, vec3(.16, -.12, 0), vec3(.07, .05, .06)), .03);
  k = SM(k, el(q, vec3(.215, -.02, 0), vec3(.045, .025, .035)), .015); k = smx(k, -rc(t, vec3(.27, -.045, 0), vec3(.265, -.085, 0), .006, .007), .015); k = smx(k, -rc(t, vec3(.262, -.09, .0), vec3(.21, -.115, .075), .006, .006), .015);
  k = SM(k, ear(t), .03);
  d = SM(d, k, .08);
  // 縞の彫り：胴・尾・額
  float g = 0., an = atan(p.y + .5, .3 - p.x), wb = .16 * sin(p.y * 9. + p.z * 5.), rr = length(p.xy - vec2(.3, -.5));
  float bs = smoothstep(.35, .85, sin(an * 15. + wb * 3. + 1.2)) * smoothstep(.34, .5, rr + .05 * sin(an * 7.)) * step(p.y, .24) * step(tl, .0 + 9.) * smoothstep(1.55, 1.35, an);
  if (k > .02 && tl > .03) g = bs; if (tl < .03) g = smoothstep(.2, .7, sin(atan(p.z - .1, p.x + .16) * 9.));
  if (s.z > .02 && p.x > .1 && p.y < -.32 && tl > .03) g = max(g, smoothstep(.45, .85, sin(p.y * 42.)) * smoothstep(-.34, -.42, p.y) * smoothstep(-.7, -.64, p.y));
  if (k < .02) { float m1 = smoothstep(.3, .8, cos(t.z * 58.)) * smoothstep(.075, .12, q.y) * step(-.2, q.x); float m2 = smoothstep(.35, .85, sin(q.y * 62. - t.z * 14. + 1.)) * smoothstep(.13, .17, t.z) * smoothstep(.06, .02, q.x) * smoothstep(.08, .04, abs(q.y + .02)); g = max(m1 * smoothstep(.22, .1, q.x), m2) * step(ear(t), 9.) * step(.012, ear(t)); }
  d += .006 * g;
  return vec3(d, 0., g); }
`;

A.brown = EYE + `
vec3 beast(vec3 p){ vec3 s = vec3(p.xy, abs(p.z));
  float d = el(p, vec3(-.18, .02, 0), vec3(.5, .33, .31)); d = SM(d, el(p, vec3(-.46, -.04, 0), vec3(.29, .33, .3)), .12); d = SM(d, el(p, vec3(.12, .16, 0), vec3(.29, .29, .25)), .14);
  d = SM(d, rc(p, vec3(.18, .1, 0), vec3(.5, .1, .06), .26, .2), .1);
  float f = rc(p, vec3(.2, -.05, .17), vec3(.27, -.6, .19), .185, .125); f = SM(f, el(p, vec3(.35, -.67, .19), vec3(.17, .08, .125)), .06);
  f = min(f, SM(rc(p, vec3(.2, -.05, -.16), vec3(.38, -.6, -.17), .17, .12), el(p, vec3(.45, -.67, -.17), vec3(.16, .08, .12)), .06));
  float b = rc(p, vec3(-.5, -.1, .17), vec3(-.52, -.38, .2), .25, .16); b = SM(b, rc(p, vec3(-.52, -.38, .2), vec3(-.55, -.62, .2), .155, .115), .05); b = SM(b, el(p, vec3(-.46, -.68, .2), vec3(.18, .075, .12)), .06);
  float b2 = rc(p, vec3(-.46, -.1, -.16), vec3(-.3, -.38, -.18), .23, .15); b2 = SM(b2, rc(p, vec3(-.3, -.38, -.18), vec3(-.3, -.62, -.18), .15, .11), .05); b2 = SM(b2, el(p, vec3(-.22, -.68, -.18), vec3(.17, .075, .12)), .06);
  d = SM(d, min(f, min(b, b2)), .08); d = SM(d, el(p, vec3(-.76, .06, 0), vec3(.07, .08, .07)), .05);
  vec3 q = p - vec3(.58, .08, .16); q = ry(q, .95 * uTurn); q = rz(q, -.08); vec3 t = vec3(q.xy, abs(q.z));
  float k = el(q, vec3(0, 0, 0), vec3(.225, .205, .21)); k = SM(k, el(t, vec3(-.02, -.07, .1), vec3(.17, .14, .12)), .07); k = SM(k, rc(q, vec3(.12, -.035, 0), vec3(.27, -.05, 0), .11, .078), .05);
  k = SM(k, rc(q, vec3(.1, -.14, 0), vec3(.24, -.17, 0), .07, .045), .03);
  k = SM(k, el(q, vec3(.33, -.012, 0), vec3(.04, .035, .05)), .012);
  float e = el(t, vec3(-.08, .21, .14), vec3(.055, .085, .075)); e = smx(e, -(length(t - vec3(-.02, .225, .155)) - .045), .02); k = SM(k, e, .03);
  d = SM(d, k, .1);
  // 鮭：口に横ぐわえ
  vec3 z = q - vec3(.25, -.12, .03); z = rx(z, -.12); z.y += .55 * z.z * z.z; float fi = el(z, vec3(0, 0, .02), vec3(.055, .085, .34)); fi = SM(fi, el(z, vec3(0, 0, -.36), vec3(.018, .1, .075)), .05); fi = smx(fi, -(length(z.yz - vec2(0, -.46)) - .06), .02);
  fi = SM(fi, el(z, vec3(0, .1, .0), vec3(.012, .05, .06)), .02); fi = SM(fi, el(z, vec3(0, -.09, -.12), vec3(.012, .045, .05)), .02);
  fi = smx(fi, -(abs(length(z.yz - vec2(0, .34)) - .13) - .004), .012);
  // 毛並みの彫り：背から後ろ下へ流れる細い筋
  float fl = 0.; if (k > .02 && p.y > -.6) { vec3 w = p + .05 * vnoise33(p * 3.); vec2 al = normalize(vec2(-.62, -.78)); float v = vnoise3(vec3(dot(w.xy, al) * 3.2, dot(w.xy, vec2(-al.y, al.x)) * 21., w.z * 21.)); fl = pow(1. - abs(2. * v - 1.), 3.) * smoothstep(.02, .07, k) * smoothstep(-.6, -.45, p.y); }
  d += .009 * fl;
  float se = length(t * vec3(1, 1, 1) - vec3(9.)) ; vec3 r = vec3(d, 0., fl * .35);
  if (uFish > .5 && fi < r.x) r = vec3(fi, 3., 0.);
  return r; }
`;

// 石ごとの描き方
export const O = {
  rabbit: { s: 'ruby', yaw: -28, dens: 2.2, t: [.95, .055, .13], exp: .8, fac: [9, 0, .02], gem: [.9, .8, 2], in: .3, milk: .08, pre: .3, pd: 2.4, ppre: .12, seg: 8, band: [.055, .055, .11, .2], pexp: 1.6, rim: .12 },
  polar: { s: 'labradorite', yaw: -30, exp: 1.25, flash: 9, pyaw: -20, pexp: 1.25 },
  tabby: { s: 'coral', yaw: -30, pyaw: -15, pturn: 1 },
  brown: { s: 'rhodochrosite', yaw: -36, pyaw: -20, pturn: .25 },
};
