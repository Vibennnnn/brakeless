// Every wall in the city is one material. The picture is worked out for each pixel from meters along the wall and meters up,
// so windows sit back in the wall, have rooms behind them, reflect the street, and never get blurry.
import { THREE, sky, sun, paint, INK, COLORS, NIGHT, RAIN, DARK } from './kit.js'
const after = (night, sunset, day) => NIGHT || RAIN ? night : DARK ? sunset : day // pieces of the shader that change with the time of day

// style: [bay width, floor height, opening width 0-1, how deep], [sill 0-1, head 0-1, sash, wall texture], [glass tint, mirror], [frame color, between floors]
// sash: 0 one pane, 1 double-hung, 2 Chicago window, 3 factory grid, 4 two panes. texture: 0 cut stone, 1 brick, 2 glazed tile, 3 concrete, 4 metal, 5 wood siding, 6 rough stone. between floors: 0 wall, 1 dark panel, 2 glass, 3 light panel
const ST = {
  flat: [2.5, 3.3, .42, .2, .24, .8, 1, 1, .8, .85, .9, .1, .93, .9, .85, 0], brick: [3.6, 3.9, .6, .24, .22, .82, 1, 1, .8, .86, .9, .14, .25, .24, .25, 0],
  stone: [3, 3.8, .5, .3, .2, .8, 1, 0, .8, .88, .92, .16, .2, .2, .22, 0], chicago: [5.4, 3.9, .8, .3, .16, .84, 2, 2, .8, .88, .92, .18, .24, .22, .2, 0],
  deco: [2.7, 3.7, .56, .34, .28, .97, 1, 0, .75, .85, .92, .16, .22, .2, .2, 1], steel: [1.6, 3.9, .9, .14, .1, .92, 0, 4, .42, .5, .6, .3, .05, .055, .07, 1],
  glass: [1.6, 3.9, .95, .06, .24, .985, 0, 4, .55, .78, .98, .5, .55, .6, .66, 2], teal: [1.5, 3.9, .95, .06, .28, .985, 0, 4, .5, .86, .84, .48, .7, .76, .76, 2],
  grid: [4.4, 3.2, .8, .55, .08, .86, 4, 3, .8, .86, .92, .18, .3, .3, .33, 0], ribbon: [1.7, 3.8, .95, .22, .3, .86, 0, 3, .55, .66, .74, .24, .16, .17, .2, 0],
  wood: [2.4, 3, .38, .1, .26, .8, 1, 5, .85, .9, .92, .1, .97, .96, .93, 0], grey: [2.5, 3.6, .46, .3, .2, .82, 1, 6, .8, .86, .9, .1, .2, .17, .15, 0],
  loft: [4.8, 4.2, .76, .34, .2, .84, 3, 1, .75, .85, .88, .14, .14, .2, .18, 0], side: [4.2, 3.4, .24, .14, .3, .72, 1, 1, .8, .85, .9, .08, .8, .78, .74, 0],
  condo: [3.7, 3.1, .74, .28, .05, .86, 4, 4, .7, .82, .9, .26, .18, .19, .22, 0], plain: Array(16).fill(0), roof: Array(16).fill(0), sign: Array(16).fill(0), deck: Array(16).fill(0), ribbed: Array(16).fill(0),
  blank: [1e6, 3.4, .2, .1, .3, .7, 1, 1, .8, .8, .8, .1, .5, .5, .5, 0], ashlar: [1e6, 3.8, .2, .1, .3, .7, 1, 0, .8, .8, .8, .1, .5, .5, .5, 0], cast: [1e6, 3.8, .2, .1, .3, .7, 1, 3, .8, .8, .8, .1, .5, .5, .5, 0],
  white: [3, 3.9, .5, .5, 0, 1, 0, 0, .45, .52, .6, .22, .3, .3, .32, 1] }
const NAMES = Object.keys(ST), ID = Object.fromEntries(NAMES.map((k, i) => [k, i])), GROUND = { none: 0, shop: 1, home: 2, lobby: 3, dock: 4, garage: 5 }

// shop signs: 4 across, 8 rows for each part of town
const SHOPS = [
  ['DEEP DISH', 'COFFEE', 'BIKE SHOP', 'GYROS', 'POPCORN', 'BOOKS', 'HOT DOGS', 'RECORDS', 'FLOWERS', 'DONUTS', 'CAMERA', 'JAZZ CLUB', 'TACOS', 'PIEROGI', 'HATS', 'NOODLES', 'BANK', 'SHOES', 'JEWELERS', 'SALADS', 'PHARMACY', 'BAGELS', 'STEAKS', 'TAILOR', 'SANDWICHES', 'PIANOS', 'NEWS', 'OPTICAL', 'ART SUPPLY', 'CHOCOLATE', 'LUNCH', 'WATCHES'],
  ['TAVERN', 'LAUNDROMAT', 'TAQUERIA', 'HARDWARE', 'PIZZA', 'BAKERY', 'BARBER', 'LIQUORS', 'ITALIAN SUBS', 'TIRES', 'GROCERY', 'BREADED STEAK', 'CARNICERIA', 'BIKE REPAIR', 'DINER', 'COLD BEER', 'FLORIST', 'BAIT & TACKLE', 'UPHOLSTERY', 'NAILS', 'COFFEE', 'VINYL', 'AUTO GLASS', 'TAILOR', 'PIEROGI', 'BOXING GYM', 'PANADERIA', 'INSURANCE', 'ICE CREAM', 'THRIFT', 'MEATS', 'LOCKSMITH'],
  ['茶 TEA', '麵包 BAKERY', '海鮮 SEAFOOD', '書店 BOOKS', '餐廳', '點心 DIM SUM', '藥房 HERBS', '禮品 GIFTS', '麵 NOODLES', '燒臘 BBQ', '超市 MARKET', '珍珠奶茶', '火鍋 HOT POT', '銀行 BANK', '理髮 HAIR', '餃子 DUMPLINGS', '茶 TEA', '麵包 BAKERY', '海鮮', '書店 BOOKS', '餐廳', '點心 DIM SUM', '藥房 HERBS', '禮品 GIFTS', '麵 NOODLES', '燒臘 BBQ', '超市', '珍珠奶茶', '火鍋 HOT POT', '花店 FLOWERS', '理髮 HAIR', '餃子'],
  ['PANADERIA', 'TACOS', 'MURALS', 'CAFE', 'TORTILLAS', 'DISCOS', 'FRUTERIA', 'GALLERY', 'PALETAS', 'BIKES', 'CARNITAS', 'ZAPATERIA', 'FLORES', 'LIBROS', 'ELOTES', 'VINTAGE', 'MERCADO', 'POZOLE', 'TAMALES', 'BARBERIA', 'CHURROS', 'LAVANDERIA', 'PINATAS', 'TATTOO', 'TACOS', 'CAFE', 'MARISCOS', 'BOTANICA', 'BAKERY', 'GUITARRAS', 'DULCES', 'PIZZA']]
let k0 = 7; const die = () => (k0 = (k0 * 16807) % 2147483647) / 2147483647
const signs = paint(2048, 4096, (g, w, h) => { g.textAlign = 'center'; g.textBaseline = 'middle'
  SHOPS.forEach((l, d) => l.forEach((t, k) => { const x = k % 4 * 512, y = (d * 8 + (k >> 2)) * 64, red = d === 2, [bg, fg] = red ? [['#b3261e', '#ffd34d'], ['#f6e7c8', '#b3261e'], ['#1f5c4a', '#ffe9a8'], ['#7d1a1a', '#fff']][die() * 4 | 0] : [['#22304f', '#fff'], ['#f2ead9', '#7a2a22'], ['#2f5b4c', '#fff3d6'], ['#8f2f27', '#ffe9c4'], ['#d9a62b', '#22242f'], ['#2b2b30', '#f3d9a0'], ['#e9e6e0', '#1f3a66'], ['#35608f', '#fff']][die() * 8 | 0]
    g.fillStyle = bg; g.fillRect(x, y, 512, 64); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x, y + 58, 512, 6); g.fillStyle = fg; g.font = `${red ? 700 : ''} 42px ${['"Lilita One"', 'Rubik', 'Georgia', '"Lilita One"'][die() * 4 | 0]},"PingFang TC",Arial`; g.fillText(t, x + 256, y + 34, 440) })) })

// more signs on request, in the lower half: gives back where it is [u0, v0, u1, v1]
let sx = 0, sy = 2048, sh = 0; const made = new Map(), sign = (t, bg = '#1f3d7a', fg = '#fff', w = 512, h = 64, font = '600 .62 Rubik') => { const key = [t, bg, w, h].join(); if (made.has(key)) return made.get(key); if (sx + w > 2048) { sx = 0; sy += sh; sh = 0 } const g = signs.image.getContext('2d'), [b, k, f] = font.split(' '); sh = Math.max(sh, h)
  g.save(); g.translate(sx, sy); g.beginPath(); g.rect(0, 0, w, h); g.clip(); if (typeof bg === 'function') bg(g, w, h); else { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `${b} ${h * k}px ${f},"PingFang TC",Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h * .54, w * .9) } g.restore(); signs.needsUpdate = true
  const uv = [(sx + 1) / 2048, 1 - (sy + h - 1) / 4096, (sx + w - 1) / 2048, 1 - (sy + 1) / 4096]; sx += w; if (sy + sh > 4096) console.warn('sign sheet is full'); made.set(key, uv); return uv }
const uni = { S: { value: NAMES.flatMap(k => [0, 4, 8, 12].map(i => new THREE.Vector4(...ST[k].slice(i, i + 4)))) }, signT: { value: signs }, skyT: { value: sky }, sunD: { value: new THREE.Vector3(0, 1, 0) } }
const PARS = `
flat varying vec4 vB; flat varying vec3 vK, vN; varying vec2 vU; varying vec3 vW;
uniform vec4 S[${NAMES.length * 4}]; uniform sampler2D signT, skyT; uniform vec3 sunD; vec3 glow = vec3(0.); float tiny = 0.;
float hs(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float ns(vec2 p){ vec2 i = floor(p), f = p - i; f *= f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1., 0.)), f.x), mix(hs(i + vec2(0., 1.)), hs(i + 1.), f.x), f.y); }
float span(float x, float a, float b, float w){ return clamp((x - a) / w + .5, 0., 1.) * clamp((b - x) / w + .5, 0., 1.); }
float line(float x, float at, float r, float w){ return span(x, at - r, at + r, w); }
// what the glass shows: the sky, and the blocks across the street
vec3 mirror(vec3 d, float s){ float a = atan(d.z, d.x), e = d.y, k = a * 4.2 + s * 9., i = floor(k); vec3 c = textureLod(skyT, vec2(a / 6.2832 + .5, clamp(.5 + asin(clamp(e, -1., 1.)) / 3.1416, .51, .99)), 1.).rgb;
  float top = .1 + .55 * hs(vec2(i, 3. + floor(s * 9.))); if (e < top) { vec3 b = mix(vec3(.2, .13, .1), vec3(.44, .38, .33), hs(vec2(i, 9.))); b = mix(b, vec3(.05, .08, .13), .75 * step(.4, fract(e * 24.)) * step(.35, fract((k - i) * 7.))); ${after('b = b * .07 + vec3(1., .7, .38) * .3 * step(.4, fract(e * 24.)) * step(.35, fract((k - i) * 7.)) * step(.62, hs(vec2(floor(e * 24.), floor(k * 7.))));', 'b *= .6;', '')} c = mix(b, c, .22); } return c; }
// a room behind the window: back wall, side walls, ceiling lights, floor
vec3 inside(vec2 q, vec3 r, vec2 cell, float deep, float h, float on){ vec3 v = 1. / (abs(r) + 1e-4); float tx = (r.x > 0. ? cell.x - q.x : q.x) * v.x, ty = (r.y > 0. ? cell.y - q.y : q.y) * v.y, tz = deep * v.z, t = max(0., min(tx, min(ty, tz))); vec3 p = vec3(q, 0.) + r * t, wall = mix(vec3(.62, .55, .46), vec3(.42, .5, .56), h), c = wall * .6;
  if (t == tz) { c = wall * (.75 + .25 * step(.12, abs(fract(p.x * .4 + h) - .5))); c = mix(c, vec3(.16, .13, .12), step(p.y, .75 + .7 * hs(vec2(floor(p.x * 1.1), h * 50.)))); }
  else if (t == ty) c = r.y > 0. ? vec3(.62) + on * 2.4 * mix(step(.55, fract(p.x / 1.7)) * step(.35, fract(p.z / 1.5)), .29, tiny) : vec3(.2, .16, .13);
  return c * mix(${after('.012, 1.05', '.08, .85', '.13, .62')}, on) * mix(vec3(1.), ${after('mix(vec3(1.5, .98, .5), vec3(1.05, 1.02, .95), step(.8, h))', 'vec3(1.25, .98, .66)', 'vec3(1.12, .98, .78)')}, on) * exp(-p.z * .12); }
// shelves and people's stuff behind a shop window
vec3 store(vec2 q, vec3 r, vec2 cell, float h){ vec3 c = inside(q, r, cell, 7., h, 1.); float t = 1.6 / r.z; vec2 p = q + r.xy * t; if (p.y < 1.9 && p.y > 0. && p.x > .2 && p.x < cell.x - .2) { vec2 g = vec2(p.x * 2.6, p.y * 1.9), i = floor(g), f = g - i; float n = hs(i + h * 77.); if (f.y < .35 + .5 * n && f.x > .12 && f.x < .88) c = mix(vec3(.75, .3, .22), mix(vec3(.2, .45, .5), vec3(.85, .7, .35), step(.5, hs(i + 4.))), step(.35, n)) * .55; else if (f.y > .93) c = vec3(.35, .27, .2); } return c; }
vec3 skinned(vec3 c, vec2 u, int m, vec2 w, float s){
  c *= .9 + .2 * ns(u * vec2(.13, .09) + s * 60.); float n = max(w.x, w.y);
  if (m == 1) { float y = u.y / .085, k = floor(y); vec2 b = vec2(u.x / .24 + .5 * mod(k, 2.), y), f = fract(b); float near = 1. - smoothstep(.02, .06, max(w.x * .4, w.y)); c *= 1. + (hs(floor(b)) - .5) * .42 * near + (hs(floor(b / vec2(3., 5.))) - .5) * .1; c = mix(c, c * .5 + vec3(.24, .21, .18), near * .75 * (1. - step(.07, f.x) * step(.16, f.y))); }
  else if (m == 0 || m == 6) { vec2 z = m == 6 ? vec2(.7, .42) : vec2(1.25, .62); float y = u.y / z.y, k = floor(y); vec2 b = vec2(u.x / z.x + .5 * mod(k, 2.), y), f = fract(b), e = min(f, 1. - f) * z; float near = 1. - smoothstep(.03, .12, n); c *= 1. + (hs(floor(b)) - .5) * (m == 6 ? .28 : .1); c *= 1. - .4 * near * (1. - smoothstep(.0, m == 6 ? .05 : .025, min(e.x, e.y))); if (m == 6) c *= 1. + .3 * near * (ns(u * 9.) - .5); }
  else if (m == 2) { vec2 b = u / vec2(.62, .4), f = fract(b); float near = 1. - smoothstep(.02, .08, n); c *= 1. + (hs(floor(b)) - .5) * .07 * near - .22 * near * (1. - step(.03, f.x) * step(.045, f.y)); }
  else if (m == 3) { float near = 1. - smoothstep(.02, .1, n); c *= 1. - .2 * near * (1. - step(.012, fract(u.x / 2.4)) * step(.018, fract(u.y / 1.6))) - .12 * ns(vec2(u.x * 1.6, u.y * .12)); }
  else if (m == 5) { float f = fract(u.y / .13), near = 1. - smoothstep(.02, .07, w.y); c *= 1. - .35 * near * smoothstep(.75, 1., f) + .05 * near * f; }
  return c; }
void wallPaint(inout vec3 col){
  int st = int(vK.x + .5); float seed = vB.z; vec2 u = vU, w = max(fwidth(vU), vec2(1e-4)); tiny = smoothstep(.1, .35, max(w.x, w.y));
  if (st == ${ID.sign}) { col = texture2D(signT, u).rgb; ${after('glow = col * .8;', 'glow = col * .25;', '')} return; }
  if (st == ${ID.deck}) { float f = fract(u.x / .16), k = 1. - smoothstep(.03, .12, w.x); col *= (.86 + .24 * hs(vec2(floor(u.x / .16), floor(u.y / 2.4 + hs(vec2(floor(u.x / .16), 2.)))))) * (1. - .45 * k * step(f, .1)); return; }
  if (st == ${ID.ribbed}) { float k = 1. - smoothstep(.05, .16, w.x); col *= .92 + .16 * k * sin(u.x * 21.); return; }
  if (st == ${ID.plain}) { col *= .94 + .1 * ns(u * .7 + seed * 40.); return; }
  if (st == ${ID.roof}) { col *= .82 + .3 * ns(vW.xz * .22) + .08 * (hs(floor(vW.xz * 6.)) - .5) * (1. - smoothstep(.05, .2, w.x)); return; }
  vec4 A = S[st * 4], B = S[st * 4 + 1], C = S[st * 4 + 2], D = S[st * 4 + 3]; float L = vB.x, H = vB.y; int gk = int(vB.w + .5), tx = int(B.w + .5), sash = int(B.z + .5), gap = int(D.w + .5); bool side = st == ${ID.side}, fancy = tx < 3 || tx == 6;
  vec3 rd = normalize(vW - cameraPosition), T = vec3(-vN.z, 0., vN.x), r = vec3(dot(rd, T), rd.y, max(.05, -dot(rd, vN))), sl = vec3(dot(sunD, T), sunD.y, dot(sunD, vN)); bool sunny = sl.z > .03;
  vec3 stone = mix(col, vec3(.8, .75, .66), tx == 1 ? .8 : .25), body = skinned(col, u, tx, w, seed); float far = 0.;
  float G = gk == 0 ? 0. : gk == 1 ? 4.7 : gk == 2 ? 1.1 : gk == 3 ? min(7.4, H * .3) : gk == 4 ? min(5., H * .8) : min(2.9, H), crown = side ? .7 : fancy ? 1.5 : .5;
  vec2 cell, p, a, b; vec2 id; float deep = A.w, fh; bool shop = false, door = false, hole = false; vec3 frame = D.rgb; vec3 out0 = body;
  if (u.y < G) { // the ground floor
    float bay = gk == 1 ? 6.4 : gk == 3 ? 5.2 : gk == 4 ? 5.5 : gk == 5 ? 3.6 : 3.; float n = max(1., floor(L / bay + .35)); cell = vec2(L / n, G); id = vec2(floor(u.x / cell.x), -1.); p = vec2(u.x - id.x * cell.x, u.y); float h = hs(id + seed * 91.);
    if (gk == 2) { out0 = skinned(vec3(.52, .49, .45), u, 6, w, seed) ; a = vec2(cell.x * .32, .35); b = vec2(cell.x * .68, .85); hole = !side; deep = .12; sash = 0; }
    else if (gk == 5) { float g = span(p.x, .35, cell.x - .35, w.x) * span(p.y, 0., 2.3, w.y); vec3 d = mix(vec3(.82, .8, .76), vec3(.5, .42, .36), step(.6, h)) * (1. - .25 * (1. - smoothstep(.0, .05, abs(fract(p.y / .55) - .5) * .55))); out0 = mix(body, d, g); a = b = vec2(0.); }
    else if (gk == 4) { float g = span(p.x, .7, cell.x - .7, w.x) * span(p.y, .9 * step(.5, h), min(3.9, G - .5), w.y); vec3 d = mix(vec3(.55, .58, .6), mix(vec3(.62, .25, .18), vec3(.2, .36, .42), step(.5, hs(id + 5.))), step(.55, h)) * (.86 + .14 * sin(p.y * 42.) * (1. - smoothstep(.03, .1, w.y))); d *= mix(1., .55, smoothstep(.0, .5, p.y - min(3.9, G - .5) + .45)); out0 = mix(body, d, g); a = b = vec2(0.); }
    else if (gk == 1) { vec3 trim = mix(vec3(.13, .14, .17), mix(vec3(.16, .3, .26), vec3(.36, .13, .1), step(.6, h)), step(.4, h)); out0 = p.y > 4.35 ? stone : p.y > 3.3 && p.x > .3 && p.x < cell.x - .3 ? texture2D(signT, vec2((floor(hs(id + seed * 17.) * 4.) + .03 + .94 * clamp(1. - (p.x - .3) / (cell.x - .6), 0., 1.)) / 4., 1. - (vK.y * 8. + floor(hs(id + seed * 31.) * 8.) + 1. - clamp((p.y - 3.32) / 1., 0., 1.)) / 64.)).rgb * (p.y > 3.36 ? 1. : .4) : p.x < .3 || p.x > cell.x - .3 ? body : trim;
      ${after('if (p.y > 3.36 && p.y < 4.35 && p.x > .3 && p.x < cell.x - .3) glow = out0 * 1.1;', '', '')} a = vec2(.42, .55); b = vec2(cell.x - .42, 3.2); door = abs(p.x - (h < .5 ? 1.25 : cell.x - 1.25)) < .62; if (door) { a.y = .06; } hole = true; deep = .35; shop = true; frame = trim; }
    else { out0 = skinned(stone * .95, u, 0, w, seed); a = vec2(.55, .1); b = vec2(cell.x - .55, G - 1.); hole = true; deep = .8; shop = false; frame = vec3(.12, .12, .14); sash = 5; if (p.y > G - .5) out0 = stone; }
    fh = G;
  } else { // window floors
    float up = H - G - crown, n = max(1., floor(L / A.x + .4)), nf = max(1., floor(up / A.y + .5)); fh = up / nf; cell = vec2(L / n, fh); id = floor(vec2(u.x / cell.x, (u.y - G) / fh)); p = vec2(u.x, u.y - G) - id * cell; far = smoothstep(.3, .75, max(w.x / cell.x, w.y / fh));
    hole = up > 1.8 && id.y < nf && L > A.x * .55 && (!side || hs(id + seed * 13.) < .42); if (id.x < 0. || id.x >= n) hole = false; float half1 = cell.x * A.z * .5; a = vec2(cell.x * .5 - half1, fh * B.x); b = vec2(cell.x * .5 + half1, fh * B.y);
    if (gk == 2 && id.y == 0. && !side && id.x == (seed < .5 ? 0. : n - 1.)) { door = true; a = vec2(cell.x * .5 - .55, 0.); b = vec2(cell.x * .5 + .55, 2.5); }
    if (fancy || tx == 5) { // sills, lintels, belts and dentils, with the shadow each one throws
      float o = span(p.x, a.x - .14, b.x + .14, w.x); if (hole && !door) { out0 = mix(out0, stone * 1.06, o * max(span(p.y, a.y - .17, a.y, w.y), span(p.y, b.y, b.y + (tx == 5 ? .14 : .27), w.y))); out0 *= 1. - .4 * o * span(p.y, a.y - .36, a.y - .17, w.y); out0 *= 1. - .16 * o * smoothstep(1.5, .2, a.y - p.y) * step(p.y, a.y - .17) * ns(vec2(u.x * 7., u.y)); }
      if (!side && tx != 5) { if (id.y == 0. && gk == 1 || nf > 7. && (id.y == 2. || id.y == nf - 2.)) { out0 = mix(out0, stone * 1.05, span(p.y, 0., .26, w.y)); out0 *= 1. - .35 * span(p.y, -.2, 0., w.y); }
        if (u.y > H - crown) { float t = H - u.y; out0 = mix(out0, stone, .75); out0 *= 1. - .5 * span(t, .55, .95, w.y) * step(.45, fract(u.x / .42)) * (1. - smoothstep(.12, .3, w.x)) - .3 * smoothstep(1.1, .3, t); } } }
    if (u.y > H - crown && hole) hole = false;
    if (!side && gap == 1) { float o = span(p.x, a.x, b.x, w.x) * step(u.y, H - crown); vec3 d = tx == 4 ? D.rgb * 1.3 : body * .42; out0 = mix(out0, d * (.85 + .3 * step(.5, fract(p.x / .3)) * (1. - smoothstep(.05, .15, w.x))), o); if (tx == 4) out0 = mix(out0, D.rgb * 1.9, max(line(p.x, 0., .07, w.x), line(p.x, cell.x, .07, w.x))); }
  }
  out0 *= mix(.72, 1., smoothstep(0., 1.6, u.y + (gk == 0 && H < 30. ? 0. : .3))) ;
  if (!hole) { col = out0; return; }
  float cov = gap == 2 && u.y >= G ? span(p.x, a.x, b.x, w.x) : span(p.x, a.x, b.x, w.x) * span(p.y, a.y, b.y, w.y);
  if (cov <= .002) { col = mix(out0, out0, far); return; }
  // look into the opening: do we hit its sides, or the glass at the back?
  bool curtain = gap == 2 && u.y >= G; if (curtain) { a.y = 0.; b.y = fh; }
  float t = deep / r.z, sx = max(0., r.x > 0. ? b.x - p.x : p.x - a.x) / max(abs(r.x), 1e-4), sy = max(0., r.y > 0. ? b.y - p.y : p.y - a.y) / max(abs(r.y), 1e-4); vec3 lit = vec3(0.), alb = vec3(0.);
  if (!curtain && min(sx, sy) < t) { bool jamb = sx < sy; float z = min(sx, sy) * r.z / deep; alb = jamb ? body * mix(.8, .5, z) : r.y > 0. ? body * mix(.42, .25, z) : stone * mix(1.05, .7, z); }
  else { vec2 q = p + r.xy * t; float fw = shop ? .07 : gk == 3 && u.y < G ? .09 : curtain ? .035 : .065, m = 1. - span(q.x, a.x + fw, b.x - fw, w.x) * (curtain ? 1. : span(q.y, a.y + fw, b.y - fw, w.y)); float cx = (a.x + b.x) * .5, wide = b.x - a.x, tall = b.y - a.y, h = hs(id + seed * 57.);
    if (shop) { m = max(m, line(q.y, 2.55, .05, w.y)); float dx = h < 2. ? (hs(id + seed * 91.) < .5 ? 1.25 : cell.x - 1.25) : 0.; m = max(m, max(line(q.x, dx - .6, .05, w.x), line(q.x, dx + .6, .05, w.x))); if (!door) m = max(m, line(q.x, dx < cell.x * .5 ? (dx + .6 + b.x) * .5 : (a.x + dx - .6) * .5, .035, w.x)); else m = max(m, line(q.x, dx + .4, .025, w.x) * span(q.y, .9, 1.4, w.y)); }
    else if (door) { m = 1.; }
    else if (sash == 1) m = max(m, line(q.y, a.y + tall * .52, .04, w.y)); else if (sash == 2) { m = max(m, max(line(q.x, a.x + wide * .23, .05, w.x), line(q.x, b.x - wide * .23, .05, w.x))); if (abs(q.x - cx) > wide * .27) m = max(m, line(q.y, a.y + tall * .5, .035, w.y)); }
    else if (sash == 3) { vec2 g = vec2(q.x - a.x, q.y - a.y) / vec2(wide / 5., tall / 5.), f = abs(fract(g + .5) - .5) * vec2(wide / 5., tall / 5.); m = max(m, max(1. - smoothstep(.02, .02 + w.x, f.x), 1. - smoothstep(.02, .02 + w.y, f.y)) * (1. - smoothstep(.2, .5, w.x))); } else if (sash == 4) m = max(m, line(q.x, cx, .04, w.x)); else if (sash == 5) m = max(m, max(max(line(q.y, 2.9, .06, w.y), line(q.x, cx, .05, w.x)), line(q.x, cx - 1.1, .05, w.x) + line(q.x, cx + 1.1, .05, w.x)));
    vec3 tilt = vec3(hs(id + 3. + seed) - .5, hs(id + 8. + seed) - .5, hs(id + 13. + seed) - .5) * (curtain ? .045 : .03), v = reflect(rd, vN) + tilt; float f = 1. - clamp(r.z, 0., 1.), fr = clamp(C.w + (1. - C.w) * f * f * f * f * f, 0., .95);
    float lamp = step(${after('.56', '.68', '.8')}, hs(id + seed * 23.)); vec3 im = shop ? store(q, r, cell, h) : gk == 3 && u.y < G ? inside(q, r, cell, 9., h, 1.) * vec3(1.25, 1.1, .9) : inside(q, r, cell, 4.5, h, lamp);
    if (!shop && u.y >= G) { // blinds and curtains
      float d = hs(id + seed * 41.); if (d > .45 && !curtain) { float drop = (d - .45) * 1.5 * tall; if (q.y > b.y - drop) im = mix(vec3(.62, .58, .5), vec3(.5, .54, .56), hs(id + 2.)) * (.8 + .2 * smoothstep(.2, .5, abs(fract(q.y / .09) - .5)) * (1. - smoothstep(.02, .06, w.y))) * ${after('mix(.02, .7, lamp) * vec3(1.15, .9, .62)', '.5', '.62')}; } else if (d < .16 && sash == 1 && abs(q.x - cx) > wide * .26) im = mix(vec3(.55, .5, .44), vec3(.45, .28, .24), hs(id + 6.)) * (.6 + .25 * sin(q.x * 40.))${after(' * mix(.03, 1., lamp)', '', '')}; }
    vec3 g = im * C.rgb * (1. - fr) + mirror(v, floor(seed * 7.) / 7.) * mix(vec3(1.), C.rgb, .7) * fr;
    if (sunny && !curtain) { vec2 s = q + sl.xy / sl.z * deep; float on = step(a.x, s.x) * step(s.x, b.x) * step(s.y, b.y); g *= mix(.72, 1.08, on); }
    if (curtain) { float band = span(p.y, 0., fh * B.x, w.y); g = mix(g, mirror(v, floor(seed * 7.) / 7.) * C.rgb * .42 + C.rgb * .05, band); m = max(m, max(line(p.y, fh * B.x, .04, w.y), line(p.y, 0., .05, w.y))); }
    vec3 wood = mix(mix(vec3(.3, .12, .08), vec3(.12, .22, .3), step(.4, h)), vec3(.14, .3, .2), step(.75, h)); lit = g * (1. - m); alb = (door && !shop ? wood * (.7 + .5 * step(.1, abs(fract((q.y - .1) / 1.15) - .5) - .3)) : frame) * m; }
  vec3 avg = mirror(reflect(rd, vN), .3) * C.rgb * (C.w + .12)${after(' * .4 + vec3(1., .74, .45) * (.05 + .13 * hs(vec2(seed * 91., 3.)))', '', '')}; float some = A.z * (curtain ? 1. : B.y - B.x);
  if (u.y < G) far = 0.;
  col = mix(mix(out0, alb, cov), out0 * (1. - some), far); glow = mix(lit * cov, avg * some, far);
}`
const wallMat = new THREE.MeshLambertMaterial({ color: '#fff' })
wallMat.onBeforeCompile = s => {
  Object.assign(s.uniforms, uni)
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 tint, wall, kind; flat varying vec4 vB; flat varying vec3 vK, vN; varying vec2 vU; varying vec3 vW, vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = vec4(wall.zw, kind.y / 255., kind.z); vK = vec3(kind.x, kind.w, 0.); vN = normalize(normal); vU = wall.xy; vW = (modelMatrix * vec4(position, 1.)).xyz; vT = pow(tint.rgb, vec3(2.2));')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vT;' + PARS).replace('#include <color_fragment>', 'diffuseColor.rgb = vT; wallPaint(diffuseColor.rgb);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += glow' + after(' + diffuseColor.rgb * vec3(1., .66, .36) * .5 * exp(-max(0., vW.y) * .16);', ';', ';'))
}
const sunAt = () => uni.sunD.value.copy(sun.position).sub(sun.target.position).normalize()

// ---------- building the walls: quads go into growing arrays, one mesh for a whole piece of town
const tc = new THREE.Color(), hex = new Map(), rgb = c => { let v = hex.get(c); if (!v) { tc.set(c); const o = {}; tc.getRGB(o, THREE.SRGBColorSpace); hex.set(c, v = [o.r * 255, o.g * 255, o.b * 255]) } return v }
class Walls {
  constructor(n = 1024) { this.n = 0; this.m = 0; this.size(n) }
  size(n) { const was = this.p; this.cap = n; for (const [k, T, s] of [['p', Float32Array, 3], ['q', Int8Array, 4], ['c', Uint8Array, 4], ['w', Float32Array, 4], ['k', Uint8Array, 4], ['x', Uint32Array, 1.5]]) { const a = new T(n * s); if (was) a.set(this[k]); this[k] = a } }
  v(x, y, z, n, c, u, v, L, H, st, seed, g, d) { const i = this.n++; if (i >= this.cap) this.size(this.cap * 2); this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z; this.q[i * 4] = n[0] * 127; this.q[i * 4 + 1] = n[1] * 127; this.q[i * 4 + 2] = n[2] * 127; this.c.set(c, i * 4); this.w[i * 4] = u; this.w[i * 4 + 1] = v; this.w[i * 4 + 2] = L; this.w[i * 4 + 3] = H; this.k[i * 4] = st; this.k[i * 4 + 1] = seed; this.k[i * 4 + 2] = g; this.k[i * 4 + 3] = d; return i }
  tri(a, b, c) { if (this.m + 3 > this.x.length) this.size(this.cap * 2); this.x[this.m++] = a; this.x[this.m++] = b; this.x[this.m++] = c }
  // one wall from a to b (left to right seen from inside), y0 to y1; h is where the top corners end if the top slopes
  // o.open: [from, to] in meters along the wall where a street goes through, open up to 5.6 m
  wall(a, b, y0, y1, col, style, o = {}) { if (o.open?.length) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L], c = rgb(col), H = y1 - y0, top = Math.min(5.6, H), piece = (u0, u1, v0) => { if (u1 - u0 < .05 || H - v0 < .05) return; const p = (u, v) => this.v(a[0] + (b[0] - a[0]) * u / L, y0 + v, a[1] + (b[1] - a[1]) * u / L, n, c, u, v, L, H, ID[style], o.seed || 0, o.ground || 0, o.town || 0), i = p(u0, v0); p(u1, v0); p(u1, H); p(u0, H); this.tri(i, i + 2, i + 1); this.tri(i, i + 3, i + 2) }; let u = 0; for (const [s, e] of o.open) { piece(u, s, 0); piece(s, e, top); u = e } return piece(u, L, 0) }
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) return; const n = [(b[1] - a[1]) / L, 0, -(b[0] - a[0]) / L], c = rgb(col), s = ID[style], e = o.seed || 0, g = o.ground || 0, d = o.town || 0, H = y1 - y0, i = this.v(a[0], y0, a[1], n, c, 0, 0, L, H, s, e, g, d); this.v(b[0], y0, b[1], n, c, L, 0, L, H, s, e, g, d); this.v(b[0], o.yb ?? y1, b[1], n, c, L, (o.yb ?? y1) - y0, L, H, s, e, g, d); this.v(a[0], o.ya ?? y1, a[1], n, c, 0, (o.ya ?? y1) - y0, L, H, s, e, g, d); this.tri(i, i + 2, i + 1); this.tri(i, i + 3, i + 2) }
  // any flat shape, turned so it is seen from the side n points to
  face(pts, n, col, style = 'plain') { const c = rgb(col), s = ID[style], i = this.n, [a, b, d] = pts, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], m = (e[1] * g[2] - e[2] * g[1]) * n[0] + (e[2] * g[0] - e[0] * g[2]) * n[1] + (e[0] * g[1] - e[1] * g[0]) * n[2] > 0; for (const p of pts) this.v(p[0], p[1], p[2], n, c, p[0] + p[1], p[2] + p[1], 1, 1, s, 0, 0, 0); for (let k = 2; k < pts.length; k++) m ? this.tri(i, i + k - 1, i + k) : this.tri(i, i + k, i + k - 1) }
  lid(q, y, col, style = 'roof') { const c = rgb(col), s = ID[style], i = this.n, up = [0, 1, 0]; for (const p of q) this.v(p[0], y, p[1], up, c, p[0], p[1], 1, 1, s, 0, 0, 0); for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(q.map(p => new THREE.Vector2(p[0], p[1])), [])) { const f = (q[b][0] - q[a][0]) * (q[d][1] - q[a][1]) - (q[b][1] - q[a][1]) * (q[d][0] - q[a][0]); f > 0 ? this.tri(i + a, i + d, i + b) : this.tri(i + a, i + b, i + d) } }
  paint(i, j, col, style) { for (const c = rgb(col); i < j; i++) { this.c.set(c, i * 4); this.k[i * 4] = ID[style] } }
  // a sign you can read from the front: middle x, y, z, width, height, the way it faces, and its place on the sheet
  board(x, y, z, w, h, a, uv, both = false) { const rx = Math.cos(a), rz = -Math.sin(a), n = [Math.sin(a), 0, Math.cos(a)], c = [255, 255, 255], s = ID.sign, p = [[-1, -1, 0, 1], [1, -1, 2, 1], [1, 1, 2, 3], [-1, 1, 0, 3]], i = this.n; for (const [q, r, u, v] of p) this.v(x + rx * w / 2 * q, y + h / 2 * r, z + rz * w / 2 * q, n, c, uv[u], uv[v], 1, 1, s, 0, 0, 0); this.tri(i, i + 1, i + 2); this.tri(i, i + 2, i + 3); if (both) this.board(x - n[0] * .06, y, z - n[2] * .06, w, h, a + Math.PI, uv) }
  // block with its bottom at y: size w (sideways), h, d (front to back), turned by a
  box(x, y, z, w, h, d, a, col, style = 'plain') { const c = Math.cos(a), s = Math.sin(a), q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (i * w * c + j * d * s) / 2, z + (-i * w * s + j * d * c) / 2]); for (let i = 0; i < 4; i++) this.wall(q[i], q[(i + 1) % 4], y, y + h, col, style); this.quad([q[0][0], y + h, q[0][1]], [q[3][0], y + h, q[3][1]], [q[2][0], y + h, q[2][1]], [q[1][0], y + h, q[1][1]], [0, 1, 0], col); if (y > .6) this.quad([q[0][0], y, q[0][1]], [q[1][0], y, q[1][1]], [q[2][0], y, q[2][1]], [q[3][0], y, q[3][1]], [0, -1, 0], col) }
  quad(a, b, c, d, n, col, style = 'plain') { this.face([a, b, c, d], n, col, style) }
  // steel: a beam between two points, w wide and h tall
  beam(x0, y0, z0, x1, y1, z1, w, h, col) { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, L = Math.hypot(dx, dy, dz) || 1, f = Math.hypot(dx, dz), s = f > .01 ? [-dz / f, 0, dx / f] : [1, 0, 0], u = f > .01 ? [-dy * dx / f / L, f / L, -dy * dz / f / L] : [0, 0, 1], P = (e, i, j) => [(e ? x1 : x0) + s[0] * i * w / 2 + u[0] * j * h / 2, (e ? y1 : y0) + u[1] * j * h / 2, (e ? z1 : z0) + s[2] * i * w / 2 + u[2] * j * h / 2]
    for (const [i, j, k, l, n] of [[1, -1, 1, 1, s], [-1, 1, -1, -1, s.map(v => -v)], [1, 1, -1, 1, u], [-1, -1, 1, -1, u.map(v => -v)]]) { const a = P(0, i, j), b = P(1, i, j), c = P(1, k, l), d = P(0, k, l), e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], m = (e[1] * g[2] - e[2] * g[1]) * n[0] + (e[2] * g[0] - e[0] * g[2]) * n[1] + (e[0] * g[1] - e[1] * g[0]) * n[2]; m > 0 ? this.quad(a, b, c, d, n, col) : this.quad(a, d, c, b, n, col) } }
  // round things: radius r0 at the bottom, r1 at the top (0 makes a cone)
  drum(x, y, z, r0, r1, h, k, col, style = 'plain', top = true) { const at = (i, r) => [x + Math.cos(i / k * 6.28319) * r, z + Math.sin(i / k * 6.28319) * r], c = rgb(col), s = ID[style], up = Math.atan2(r0 - r1, h), C = 6.2832 * Math.max(r0, r1); for (let i = 0; i < k; i++) { const m = (i + .5) / k * 6.28319, n = [Math.cos(m) * Math.cos(up), Math.sin(up), Math.sin(m) * Math.cos(up)], a = at(i, r0), b = at(i + 1, r0), p = at(i + 1, r1), q = at(i, r1), j = this.n; if (style === 'plain') { const A = [Math.cos(i / k * 6.28319) * Math.cos(up), Math.sin(up), Math.sin(i / k * 6.28319) * Math.cos(up)], B = [Math.cos((i + 1) / k * 6.28319) * Math.cos(up), Math.sin(up), Math.sin((i + 1) / k * 6.28319) * Math.cos(up)]; this.v(a[0], y, a[1], A, c, i, y, 1, 1, s, 0, 0, 0); this.v(b[0], y, b[1], B, c, i, y, 1, 1, s, 0, 0, 0); this.v(p[0], y + h, p[1], B, c, i, y, 1, 1, s, 0, 0, 0); this.v(q[0], y + h, q[1], A, c, i, y, 1, 1, s, 0, 0, 0) } else { const l = C / k; this.v(a[0], y, a[1], n, c, 0, 0, l, h, s, 0, 0, 0); this.v(b[0], y, b[1], n, c, l, 0, l, h, s, 0, 0, 0); this.v(p[0], y + h, p[1], n, c, l, h, l, h, s, 0, 0, 0); this.v(q[0], y + h, q[1], n, c, 0, h, l, h, s, 0, 0, 0) } this.tri(j, j + 2, j + 1); this.tri(j, j + 3, j + 2) } if (top && r1 > 0) this.lid(Array.from({ length: k }, (_, i) => at(i, r1)), y + h, col, 'plain') }
  geometry() { const g = new THREE.BufferGeometry(), n = this.n, A = (k, a, s, nor) => g.setAttribute(k, new THREE.BufferAttribute(a.slice(0, n * s), s, nor)); A('position', this.p, 3); A('normal', this.q, 4, true); A('tint', this.c, 4, true); A('wall', this.w, 4); A('kind', this.k, 4); g.setIndex(new THREE.BufferAttribute(this.x.slice(0, this.m), 1)); return g }
  done(parent, cast = true) { const o = new THREE.Mesh(this.geometry(), wallMat); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o }
}
export { Walls, sign, wallMat, sunAt, uni, ID, GROUND }
