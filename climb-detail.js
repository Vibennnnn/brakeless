// Detail for the mountain. Static things go into one instanced mesh per shape, each moving group is one glued shape (instanced when there are several).
import { THREE, DARK, V, clamp, rnd, smooth, COLORS, INK, scene, paint, mat, mesh, box, cyl, pick } from './kit.js'

export default w => {
  const { P, N, Rt, head, bend, lim, at, ci, side, near, floor, inTunnel, gap, GAPS, tunnel0, tunnel1, PX, PZ } = w
  const PI = Math.PI, TAU = PI * 2, WOOD = '#a8704e', DARK = '#7a4a36', PLANK = '#d8a878', WHITE = '#ffffff', SNOW = '#e3ecff', RED = '#e8452c', PINK = '#ff5c93', TEAL = '#2fd0c0', YEL = '#ffc928', BLUE = '#6aa5ff', STONE = '#8d8fa8'
  const SKIN = ['#f1c3a2', '#c98a66', '#8d5b41', '#e8a98a'], GREEN = ['#1f6b52', '#2a7d55', '#17594c', '#358a5a'], ICE = ['#6fc3e6', '#8fd6ef', '#58aede', '#a9e2f7']
  const GEO = { B: box(1, 1, 1), C: cyl(.5, .5, 1, 6), K: new THREE.ConeGeometry(.5, 1, 5), Y: new THREE.ConeGeometry(.5, 1, 4).rotateY(PI / 4), S: new THREE.SphereGeometry(.5, 6, 4), H: new THREE.SphereGeometry(.5, 10, 4, 0, TAU, 0, PI / 2), I: new THREE.IcosahedronGeometry(.5, 0), P: new THREE.CapsuleGeometry(.27, .75, 1, 6), T: new THREE.TorusGeometry(.36, .15, 4, 8), R: cyl(.5, .5, 1, 3), D: cyl(.5, .5, 1, 20), O: new THREE.ConeGeometry(.5, 1, 5, 1, true), U: new THREE.CylinderGeometry(.707, .707, 1, 4, 1, true).rotateY(PI / 4), W: new THREE.CylinderGeometry(.6, .6, 1, 3, 1, true), F: new THREE.PlaneGeometry(1, 1), Q: new THREE.OctahedronGeometry(.56) }
  GEO.G = GEO.Q; const bulbs = DARK ? new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4) }) : mat('#fff')
  { const i = [...GEO.F.index.array]; GEO.F.setIndex([...i, ...[...i].reverse()]) }

  // ---------- builders
  let into = []
  const d = new THREE.Object3D(); d.rotation.order = 'YXZ'
  const put = (k, x, y, z, sx, sy, sz, col = WHITE, ry = 0, rx = 0, rz = 0) => { d.position.set(x, y, z); d.scale.set(sx, sy, sz); d.rotation.set(rx, ry, rz); d.updateMatrix(); into.push({ k, m: d.matrix.clone(), col, cast: sy > 1.5 && k !== 'P' }) }
  const frame = (x, y, z, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return (k, lx, ly, lz, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) => put(k, x + lx * c + lz * s, y + ly, z - lx * s + lz * c, sx, sy, sz, col, a + ry, rx, rz) }
  const bar = (a, b, t, col, k = 'W') => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); put(k, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, t, L, t, col, Math.atan2(dx, dz), Math.acos(clamp(dy / L, -1, 1))) }
  const gable = (f, x, y, z, wide, high, long, col, turn = 0) => f('R', x, y + high / 3, z, wide / .866, long, high / .75, col, turn, -PI / 2, PI / 2) // triangle prism, base at y, ridge along local x
  const flat = {}, white = mat('#fff'), paintM = mat('#fff', { vertexColors: true }), color = new THREE.Color(), v = new THREE.Vector3(), nm = new THREE.Matrix3()
  function glue(f) { // many shapes, one geometry
    const old = into, pos = [], nor = [], col = []; into = []; f()
    for (const p of into) { const g = flat[p.k] ??= GEO[p.k].index ? GEO[p.k].toNonIndexed() : GEO[p.k], a = g.attributes.position, n = g.attributes.normal; nm.getNormalMatrix(p.m); color.set(p.col)
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(p.m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(color.r, color.g, color.b) } }
    into = old; const g = new THREE.BufferGeometry(); for (const [name, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3)); return g
  }
  const moving = (f, x = 0, y = 0, z = 0) => { const o = mesh(glue(f), paintM, x, y, z, scene, false); o.rotation.order = 'YXZ'; return o }
  const many = (f, n) => { const o = new THREE.InstancedMesh(glue(f), paintM, n); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = true; scene.add(o); return o }
  const o3 = new THREE.Object3D(); o3.rotation.order = 'YXZ'
  const set = (o, k, x, y, z, ry = 0, s = 1, rz = 0) => { o3.position.set(x, y, z); o3.rotation.set(0, ry, rz); o3.scale.setScalar(s); o3.updateMatrix(); o.setMatrixAt(k, o3.matrix); o.instanceMatrix.needsUpdate = true }

  // ---------- where things may go
  const taken = [], clearOf = (x, z, r) => taken.every(s => (s[0] - x) ** 2 + (s[1] - z) ** 2 > (s[2] + r) ** 2)
  const ok = (x, z, r, tall = false) => { const [D, i] = near(x, z); if (D <= lim[i] + 3 + r) return false; if (tall && D < lim[i] + 10 + r) { const l = (x - P[i].x) * Rt[i].x + (z - P[i].z) * Rt[i].z; for (let k = -12; k <= 12; k += 6) { const b = bend[at(i + k)]; if (Math.abs(b) > .012 && b * l > 0) return false } } return true }
  const claim = (x, z, r, tall) => ok(x, z, r, tall) && clearOf(x, z, r) && !!taken.push([x, z, r])
  const low = (x, z, r) => Math.min(floor(x, z), floor(x - r, z), floor(x + r, z), floor(x, z - r), floor(x, z + r))
  const toRoad = (i, s) => Math.atan2(-s * Rt[at(i)].x, -s * Rt[at(i)].z)
  const beside = (i, s, off) => { const [x, , z] = side(i, s * (lim[at(i)] + off)); return [x, z] }
  const wall = (i, s, off = .9) => { i = at(i); if (inTunnel(i) || gap[i]) return null; const [x, y, z] = side(i, s * (lim[i] + off), .9), [D, j] = near(x, z); return D > lim[j] + off - .7 ? [x, y, z] : null }
  const find = (i, r, from, to, tall = true) => { let best = null, q = 1e9; for (let k = -30; k <= 30; k += 5) for (const s of [-1, 1]) for (let off = from; off <= to; off += 5) { const [x, z] = beside(i + k, s, off); if (!ok(x, z, r, tall) || !clearOf(x, z, r)) continue; const h = [floor(x, z), floor(x - r, z), floor(x + r, z), floor(x, z - r), floor(x, z + r)], u = Math.max(...h) - Math.min(...h) + off * .05; if (u < q) { q = u; best = { x, z, y: Math.max(...h) * .5 + h[0] * .5, a: toRoad(i + k, s), i: at(i + k), s } } } if (best) taken.push([best.x, best.z, r]); return best }

  // signs share one texture, so they are one draw call
  const TEXT = ['GO GO GO!', 'PEDAL!!', 'HI MOM', 'NO FEAR', 'WOOO!', 'SPOKE & SNOW', 'SKI RENTALS', 'COCOA HUT', 'THE YETI INN', 'FROSTY BUNS', 'WOOL & WHEELS', 'BASE CAMP', 'THIN AIR CAFE', 'PEAK TV', 'BIG CHILL', 'YETI XING', 'GOAT HAUS', 'SOUP STOP', 'LIFT 3', 'PENGUIN CROSSING', 'ALMOST DOWN', 'BRRR!']
  const BG = [PINK, TEAL, YEL, BLUE, '#ff8a3c', '#b48aff', '#9ade3c', WHITE], RH = 1024 / 11, signs = { p: [], n: [], u: [], i: [] }
  const atlas = paint(1024, 1024, c => { c.textAlign = 'center'; c.textBaseline = 'middle'; TEXT.forEach((t, i) => { const x = i % 2 * 512, y = (i / 2 | 0) * RH; c.fillStyle = BG[i % 8]; c.fillRect(x, y, 512, RH); c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(x + 6, y + 6, 500, RH - 12); c.fillStyle = INK; c.font = '64px "Lilita One",Impact,sans-serif'; c.fillText(t, x + 256, y + RH / 2 + 4, 470) }) })
  const sign = (t, x, y, z, ry, W = 3.2, H = W / 4, back = true) => {
    const i = Math.max(0, TEXT.indexOf(t)), u = i % 2 * .5, top = 1 - (i / 2 | 0) * RH / 1024, c = Math.cos(ry), s = Math.sin(ry), n = signs.p.length / 3
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { signs.p.push(x + a * W / 2 * c + s * .09, y + b * H / 2, z - a * W / 2 * s + c * .09); signs.n.push(s, 0, c); signs.u.push(u + (a + 1) / 4, top - (1 - b) / 2 * RH / 1024) }
    signs.i.push(n, n + 1, n + 2, n, n + 2, n + 3); if (back) put('B', x, y, z, W + .2, H + .2, .12, INK, ry)
  }
  const post = (t, x, z, ry, y = floor(x, z), W = 4) => { for (const q of [-W * .4, W * .4]) put('C', x + Math.cos(ry) * q, y + 1.3, z - Math.sin(ry) * q, .18, 2.8, .18, DARK); sign(t, x, y + 3, z, ry, W) }

  // ---------- little actors and props
  const crowd = []
  const person = (x, y, z, a, coat = pick(COLORS), pose = 0, s = 1) => { // 0 stand, 1 sit, 3 cheer
    if (Math.abs(y - floor(x, z)) < 2.5) crowd.push([x, z])
    const f = frame(x, y, z, a), skin = pick(SKIN), h = pose === 1 ? .12 : .8
    if (pose === 1) f('B', 0, .14 * s, .4 * s, .38 * s, .18 * s, .85 * s, INK); else for (const q of [-.14, .14]) f('U', q * s, .4 * s, 0, .19 * s, .82 * s, .22 * s, INK)
    f('B', 0, (h + .42) * s, 0, .56 * s, .82 * s, .38 * s, coat); f('Q', 0, (h + 1.02) * s, 0, .44 * s, .42 * s, .42 * s, skin); f('O', 0, (h + 1.27) * s, 0, .42 * s, .34 * s, .42 * s, pick(COLORS)); f('U', 0, (h + .8) * s, .03, .44 * s, .13 * s, .4 * s, pick([RED, YEL, TEAL, WHITE]))
    for (const q of [-1, 1]) pose === 3 ? f('U', q * .43 * s, (h + .9) * s, 0, .14 * s, .7 * s, .14 * s, coat, 0, 0, -q * .5) : f('U', q * .36 * s, (h + .38) * s, 0, .13 * s, .62 * s, .15 * s, coat, 0, 0, q * .12)
  }
  const fan = (i, s) => { const p = wall(i, s, rnd(.6, 1.2)); if (!p) return; const [x, y, z] = p, a = toRoad(i, s), k = Math.random(); person(x, y, z, a, pick(COLORS), k < .65 ? 3 : 0, rnd(.9, 1.15))
    if (k < .12) { put('C', x, y + 2.3, z, .07, 2.6, .07, DARK); put('B', x + Math.cos(a) * .6, y + 3.2, z - Math.sin(a) * .6, 1.2, .75, .06, pick(COLORS), a) } else if (k < .25) put('K', x + Math.cos(a) * .65, y + 2.35, z - Math.sin(a) * .65, .34, .42, .34, YEL); else if (k < .29) sign(pick(TEXT.slice(0, 5)), x, y + 2.9, z, a, 2.4) }
  const fans = (a, b, step = 6) => { for (let i = a; i < b; i += step) for (const s of [-1, 1]) if (Math.random() < .75) fan(i + (s > 0 ? 1 : 0), s) }
  const pine = (x, z, s) => { const y = floor(x, z) - .35 * s, col = pick(GREEN), r = rnd(0, 6); put('U', x, y + .7 * s, z, .42 * s, 1.6 * s, .42 * s, DARK)
    for (let k = 0; k < 3; k++) { const W = (3.6 - k * .85) * s, H = (2.5 - k * .25) * s, Y = y + (2.2 + k * 1.35) * s; put(k ? 'O' : 'K', x, Y, z, W, H, W, col, r + k); put('O', x, Y + H * .24, z, W * .6, H * .55, W * .6, k === 2 ? WHITE : SNOW, r + k) } }
  const tree = (x, z, s) => claim(x, z, 1.3 * s, true) && (pine(x, z, s), true)
  const rock = (x, z, s) => { const y = floor(x, z), r = rnd(0, 6); put('I', x, y + s * .2, z, s * 1.5, s, s * 1.2, pick(['#6f7696', STONE, '#7d6f80']), r); put('Q', x, y + s * .55, z, s * 1.1, s * .45, s * .9, SNOW, r) }
  const snowman = (x, z, a) => { const f = frame(x, floor(x, z) - .1, z, a); f('I', 0, .55, 0, 1.4, 1.2, 1.4, SNOW); f('I', 0, 1.5, 0, 1, .95, 1, WHITE); f('I', 0, 2.2, 0, .7, .7, .7, WHITE); f('B', 0, 1.9, 0, .8, .16, .8, RED); f('K', 0, 2.2, .5, .14, .45, .14, '#ff8a3c', 0, PI / 2); f('C', 0, 2.62, 0, .7, .08, .7, INK); f('C', 0, 2.85, 0, .45, .45, .45, INK); for (const q of [-1, 1]) { f('B', q * .8, 1.7, 0, .9, .08, .08, DARK, 0, 0, q * .5); f('Q', q * .14, 2.3, .32, .1, .1, .1, INK) } }
  const sled = (x, z, a) => { const f = frame(x, floor(x, z), z, a); for (const q of [-.35, .35]) { f('B', q, .08, 0, .08, .08, 1.8, INK); f('B', q, .25, 0, .06, .3, .06, DARK) } f('B', 0, .45, 0, .9, .1, 1.5, pick([RED, BLUE, YEL])) }
  const smoke = []
  const chalet = (x, z, a, W = 7, D = 6, H = 5.4, wallCol = pick([WOOD, DARK, '#c98a5c', '#e8c9a0']), name) => {
    const y = low(x, z, 3) - .2, f = frame(x, y, z, a), trim = pick([RED, TEAL, PINK, BLUE, YEL])
    f('B', 0, -.6, 0, W + .4, 2.2, D + .4, STONE); f('B', 0, .5 + H / 2, 0, W, H, D, wallCol); gable(f, 0, H + .5, 0, D, D * .4, W - .1, wallCol)
    for (const q of [-1, 1]) { const run = D / 2 + .8, rise = D * .4; f('B', 0, H + .5 + rise / 2 + .12, q * run / 2, W + 1.4, .34, Math.hypot(run, rise * run / (D / 2)), WHITE, 0, q * Math.atan2(rise, D / 2)); f('B', 0, H + .55 - rise * .8 / (D / 2) + .12, q * run, W + 1.45, .25, .18, trim) }
    f('B', 0, H + .5 + D * .4 + .2, 0, W + 1.5, .3, .5, SNOW)
    f('B', 0, 1.6, D / 2 + .06, 1.3, 2.2, .14, INK); f('B', 0, 2.85, D / 2 + .1, 1.7, .25, .25, trim)
    for (const [Y, xs] of [[1.9, [-W * .32, W * .32]], [H - .7, [-W * .3, 0, W * .3]]]) for (const q of xs) { f('F', q, Y, D / 2 + .09, 1.25, 1.25, 1, trim); f('F', q, Y, D / 2 + .13, .95, .95, 1, '#ffe27a'); f('F', q, Y, D / 2 + .15, .09, .95, 1, DARK); f('B', q, Y - .72, D / 2 + .25, 1.35, .14, .4, WHITE) }
    f('B', 0, H - 1.75, D / 2 + .65, W + .2, .18, 1.3, PLANK); f('B', 0, H - .95, D / 2 + 1.25, W + .2, .14, .14, DARK); for (let q = -W / 2; q <= W / 2 + .1; q += W / 5) f('U', q, H - 1.35, D / 2 + 1.25, .12, .8, .12, DARK)
    for (const q of [-1, 1]) { f('F', q * (W / 2 + .07), 2.4, 0, 1.3, 1.3, 1, trim, q * PI / 2); f('F', q * (W / 2 + .11), 2.4, 0, 1, 1, 1, '#ffe27a', q * PI / 2) }
    const c = Math.cos(a), s = Math.sin(a), cx = W * .28, cz = -D * .2, top = H + D * .4 + 1.6; f('B', cx, top - 1, cz, .8, 2, .8, STONE); f('B', cx, top + .1, cz, 1.05, .25, 1.05, SNOW); smoke.push([x + cx * c + cz * s, y + top + .4, z - cx * s + cz * c])
    if (name) sign(name, x + s * (D / 2 + 1.5), y + H - 1.35, z + c * (D / 2 + 1.5), a, W * .85, W * .17)
  }
  const stall = (x, z, a, col, name) => { const f = frame(x, floor(x, z) - .1, z, a); f('B', 0, .7, .5, 3.4, 1.2, .7, WOOD); f('B', 0, 1.36, .55, 3.6, .14, .95, PLANK); for (const q of [-1.65, 1.65]) for (const r of [-1, .9]) f('C', q, 1.6, r, .16, 3.2, .16, DARK); gable(f, 0, 3.1, 0, 2.8, 1, 3.9, col); for (let k = 0; k < 6; k++) f('B', -1.5 + k * .6, 3.02, 1.42, .6, .34, .08, k & 1 ? WHITE : col); for (let k = 0; k < 5; k++) f('I', -1.2 + k * .6, 1.62, .55, .4, .4, .4, pick(COLORS)); person(x - Math.sin(a) * .4, floor(x, z), z - Math.cos(a) * .4, a); if (name) sign(name, x + Math.sin(a) * 1.55, floor(x, z) + 4.3, z + Math.cos(a) * 1.55, a, 3.6) }
  const lights = (a, b, n = 9, sag = .7) => { let q = a; for (let k = 1; k <= n; k++) { const t = k / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t]; bar(q, p, .05, INK); if (k < n) put('G', p[0], p[1] - .22, p[2], .34, .42, .34, COLORS[k % 7]); q = p } }
  const prayer = (a, b, n = 14, sag = 1.6) => { let q = a; const ry = Math.atan2(b[0] - a[0], b[2] - a[2]) + PI / 2; for (let k = 1; k <= n; k++) { const t = k / n, p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * PI) * sag, a[2] + (b[2] - a[2]) * t]; bar(q, p, .05, INK); if (k < n) put('F', p[0], p[1] - .45, p[2], .75, .8, 1, [BLUE, WHITE, RED, '#3fae5a', YEL][k % 5], ry); q = p } }
  const tent = (x, z, a, col) => { const f = frame(x, floor(x, z) - .2, z, a); gable(f, 0, 0, 0, 3.4, 2.4, 3.6, col, PI / 2); gable(f, 0, 0, 1.82, 1.4, 1.5, .1, INK, PI / 2); f('B', 0, 2.42, 0, .3, .16, 3.8, WHITE) }
  const camera = (x, y, z, a) => { const f = frame(x, y, z, a); for (let k = 0; k < 3; k++) { const q = k * 2.1; bar([x + Math.sin(q) * .5, y, z + Math.cos(q) * .5], [x, y + 1.4, z], .08, INK) } f('B', 0, 1.65, 0, .5, .5, .9, INK); f('C', 0, 1.65, .6, .3, .35, .3, STONE, 0, PI / 2); f('B', 0, 1.98, -.2, .1, .16, .3, RED); person(x - Math.sin(a) * .9, y, z - Math.cos(a) * .9, a, BLUE) }
  const flagpole = (x, y, z, h, col, a = 0) => { put('C', x, y + h / 2, z, .16, h, .16, WHITE); put('B', x + Math.cos(a) * h * .17, y + h - h * .12, z - Math.sin(a) * h * .17, h * .34, h * .22, .08, col, a); put('S', x, y + h, z, .34, .34, .34, YEL) }

  // ================= VILLAGE =================
  // big pieces first so the little ones make room
  const church = find(110, 7, 16, 36)
  if (church) { const { x, z, a } = church, y = low(x, z, 6) - .3, f = frame(x, y, z, a); f('B', 0, 3.5, -5, 8, 7, 11, '#fff1e0'); gable(f, 0, 7, -5, 8.4, 4, 11.4, SNOW, PI / 2); f('B', 0, 8.5, 2, 5, 17, 5, '#f4dcc0'); f('B', 0, 17.2, 2, 5.8, .5, 5.8, DARK); f('Y', 0, 22.4, 2, 7.6, 10, 7.6, TEAL); f('C', 0, 28.2, 2, .18, 2, .18, YEL); f('B', 0, 28.5, 2, 1, .18, .18, YEL)
    for (const [dx, dz, r] of [[0, 4.56, 0], [2.56, 2, PI / 2], [-2.56, 2, -PI / 2]]) { f('D', dx, 14.5, dz, 3, .12, 3, DARK, r, PI / 2); f('D', dx * 1.02, 14.5, dz + (dz - 2) * .02, 2.5, .14, 2.5, WHITE, r, PI / 2); f('B', dx * 1.05, 14.9, dz + (dz - 2) * .05, .18, 1, .08, INK, r); f('B', dx * 1.05 + Math.cos(r) * .35, 14.5, dz + (dz - 2) * .05 - Math.sin(r) * .35, .8, .18, .08, INK, r) }
    f('B', 0, 1.8, 4.55, 2, 3.4, .14, DARK); f('D', 0, 3.5, 4.55, 2, .14, 2, DARK, 0, PI / 2); for (const q of [-4.06, 4.06]) for (let k = 0; k < 3; k++) f('B', q, 3.5, -2 - k * 3, .1, 2.6, 1.2, pick([PINK, BLUE, YEL])) }
  // the big decorated pine and the fire
  const xmas = find(55, 4, 4, 14)
  if (xmas) { const { x, z } = xmas, y = floor(x, z); pine(x, z, 2.8); put('I', x, y + 16.4, z, 1.6, 1.6, 1.6, YEL); for (let k = 0; k < 60; k++) { const t = k / 60, a = t * TAU * 5, r = 4.9 * (1 - t) + .5; put('G', x + Math.cos(a) * r, y + 3.4 + t * 11, z + Math.sin(a) * r, .55, .55, .55, pick([RED, YEL, PINK, BLUE, WHITE])) } for (let k = 0; k < 9; k++) { const a = k * .7, q = rnd(5.3, 6); put('B', x + Math.cos(a) * q, floor(x, z) + .5, z + Math.sin(a) * q, 1, 1, 1, pick(COLORS), a); put('B', x + Math.cos(a) * q, floor(x, z) + 1.03, z + Math.sin(a) * q, 1.05, .1, .2, WHITE, a) } }
  const firepit = find(185, 4.5, 4, 14, false)
  let fire = null
  if (firepit) { const { x, z } = firepit, y = floor(x, z); for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; put('I', x + Math.cos(a), y + .2, z + Math.sin(a), .6, .5, .6, STONE) } for (let k = 0; k < 4; k++) put('C', x, y + .35, z, .3, 1.8, .3, DARK, k * .8, PI / 2); for (let k = 0; k < 7; k++) { const a = k / 7 * TAU, X = x + Math.sin(a) * 3, Z = z + Math.cos(a) * 3; put('C', X, floor(X, Z) + .3, Z, .8, .6, .8, WOOD); person(X, floor(X, Z) + .45, Z, a + PI, pick(COLORS), 1) }
    fire = moving(() => { put('K', 0, .8, 0, 1.3, 1.8, 1.3, '#ff8a3c'); put('K', .2, 1, .1, .8, 1.9, .8, YEL); put('K', -.3, .7, -.1, .6, 1.3, .6, RED) }, x, y, z); smoke.push([x, y + 2.4, z]) }
  // parked plow
  const plow = find(260, 4.5, 3.5, 9, false)
  if (plow) { const { x, z, a } = plow, f = frame(x, floor(x, z), z, a + PI / 2); f('B', 0, 1.4, -.4, 2.8, 1.2, 5, YEL); f('B', 0, 2.8, -1, 2.6, 1.7, 2.2, YEL); f('B', 0, 2.95, -1, 2.68, .9, 2.28, '#33507a'); f('B', 0, 3.75, -1, 2.8, .2, 2.4, WHITE); f('B', 0, 4.05, -1, .8, .35, .4, '#ff8a3c'); for (const q of [-1.5, 1.5]) for (const r of [-2, 1.2]) f('C', q, .75, r, 1.5, .6, 1.5, INK, 0, 0, PI / 2); f('B', 0, .9, 3, 4.6, 1.5, .35, RED, .3); f('B', 0, 1.75, 3, 4.6, .2, .5, SNOW, .3); for (let k = 0; k < 5; k++) f('I', rnd(-2, 2), .4, rnd(3.8, 4.6), 1.6, 1, 1.4, SNOW) }
  // chalets in two rows, shops named
  const NAMES = ['SPOKE & SNOW', 'SKI RENTALS', 'COCOA HUT', 'THE YETI INN', 'FROSTY BUNS', 'WOOL & WHEELS', 'SOUP STOP', 'GOAT HAUS']
  let shop = 0
  for (const [from, to, rows] of [[8, 440, [[11, 17], [27, 16], [46, 48]]], [3120, 3296, [[12, 22], [30, 30]]]]) rows.forEach(([off, step], row) => { for (let i = from + row * 7; i < to; i += step) for (const s of [-1, 1]) { const [x, z] = beside(i + (s > 0 ? 6 : 0), s, off + rnd(-1, 2)); if (!claim(x, z, 5.2, true)) continue; chalet(x, z, toRoad(i, s), rnd(6.4, 8), rnd(5.2, 6.4), rnd(4.6, 6), undefined, row === 0 && shop < 16 ? NAMES[shop++ % 8] : null) } })
  // stalls with string lights, snowmen, sleds, ski racks
  let ns = 0
  for (let i = 30; i < 430; i += 21) { const s = i % 42 < 21 ? -1 : 1, [x, z] = beside(i, s, 5.6); if (!claim(x, z, 2.2)) continue; const a = toRoad(i, s), y = floor(x, z); stall(x, z, a, pick([PINK, TEAL, RED, BLUE, YEL]), ns % 3 === 0 ? NAMES[(ns / 3 + 2) % 8 | 0] : null); ns++
    const [X, Z] = beside(i + 10, s, 4.5); if (ok(X, Z, 1)) { put('C', X, floor(X, Z) + 2, Z, .18, 4.2, .18, DARK); lights([x, y + 4.1, z], [X, floor(X, Z) + 4.1, Z]) } }
  for (let i = 15; i < 440; i += 13) for (const s of [-1, 1]) { const [x, z] = beside(i, s, rnd(4.2, 7)); if (!claim(x, z, 1.1)) continue; const k = (i + s) % 5; if (k === 0) snowman(x, z, toRoad(i, s)); else if (k === 1) sled(x, z, rnd(0, 6)); else if (k === 2) { const f = frame(x, floor(x, z), z, head[i]); f('B', 0, 1, 0, .12, .12, 2.6, DARK); for (const q of [-1.2, 1.2]) f('B', 0, .5, q, .12, 1.1, .12, DARK); for (let j = 0; j < 7; j++) f('B', .2, 1.2, -1.1 + j * .36, .08, 2.3, .14, pick(COLORS), 0, 0, .18) } else if (k === 3) { person(x, floor(x, z), z, rnd(0, 6)); person(x + 1, floor(x + 1, z), z, rnd(0, 6), pick(COLORS), 0, .7) } else { put('C', x, floor(x, z) + 2, z, .2, 4.2, .2, INK); put('S', x, floor(x, z) + 4.2, z, .6, .7, .6, '#ffe27a'); put('B', x, floor(x, z) + 3.1, z, 1, 1.4, .08, pick(COLORS), head[i]) } }
  fans(3170, 3296, 8); fans(0, 430, 5)
  // strings of pennants high over the road
  for (const i of [60, 150, 240, 330, 3230]) { const W = lim[i] + 1.4, a = side(i, -W, 10), b = side(i, W, 10); for (const s of [-1, 1]) { const [x, y, z] = side(i, s * W); put('C', x, y + 5, z, .28, 10.2, .28, DARK); put('S', x, y + 10.2, z, .6, .6, .6, YEL) } prayer(a, b, 20, .6) }

  // ================= SKI SLOPE AND LIFTS =================
  const slopePt = u => [58 - u * 62 + Math.sin(u * 3) * 8, 92 + u * 122]
  for (let k = 0; k <= 16; k++) { const [x, z] = slopePt(k / 16); taken.push([x, z, 13]) }
  for (let k = 1; k < 16; k++) { const [x, z] = slopePt(k / 16), col = k & 1 ? RED : BLUE, X = x + (k & 1 ? 5 : -5); for (const q of [-1.1, 1.1]) if (ok(X + q, z, .3)) put('U', X + q, floor(X + q, z) + 1.1, z, .14, 2.4, .14, col); if (ok(X, z, 1.3)) put('B', X, floor(X, z) + 1.9, z, 2.2, .8, .07, col); for (const q of [-12, 12]) if (ok(x + q, z, .3)) { put('U', x + q, floor(x + q, z) + .8, z, .14, 1.8, .14, '#ff8a3c'); put('I', x + q, floor(x + q, z) + 1.8, z, .34, .34, .34, INK) } }
  const skiers = many(() => { for (const q of [-.22, .22]) put('B', q, .06, .1, .16, .08, 2.1, INK); person(0, .1, 0, 0, WHITE, 0, 1.15); put('P', 0, 1.35, 0, 1.3, .7, 1, PINK); for (const q of [-1, 1]) bar([q * .5, 1.4, .1], [q * .9, .1, -.6], .06, DARK) }, 6)
  { const [x, z] = slopePt(1.04); if (claim(x, z, 2)) post('LIFT 3', x, z, 0) }
  // a cable strung over towers, tall enough wherever it passes a road
  function cableway(pts, cabin, n, speed, over) {
    const T = pts.map(([x, z]) => [x, floor(x, z) + 14, z])
    for (let pass = 0; pass < 6; pass++) for (let k = 0; k < T.length - 1; k++) for (let s = 0; s <= 40; s++) { const u = s / 40, a = T[k], b = T[k + 1], x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, [D, i] = near(x, z), need = D < lim[i] + 6 ? P[i].y + over : floor(x, z) + 7.5, miss = need - (a[1] + (b[1] - a[1]) * u); if (miss > 0) { a[1] += miss * (u < .7 ? 1 : .3); b[1] += miss * (u > .3 ? 1 : .3) } }
    T.forEach(([x, y, z], k) => { const b = T[k + 1] || T[k - 1], a = Math.atan2(b[0] - x, b[2] - z), g = floor(x, z) - 1, f = frame(x, 0, z, a); taken.push([x, z, 3]); f('C', 0, (y + g) / 2, 0, .9, y - g, .9, STONE); f('B', 0, y + .2, 0, 4.4, .45, .6, RED); for (const q of [-2, 2]) f('C', q, y + .1, 0, .7, .35, .7, INK, 0, 0, PI / 2); if (k === 0 || k === T.length - 1) { f('B', 0, g + 3, 0, 6, 4.4, 5, WOOD); gable(f, 0, g + 5.2, 0, 5.6, 1.8, 7, SNOW); f('B', 0, g + 2.4, 2.55, 2.4, 2.8, .12, INK) } })
    const run = []; let L = 0
    for (const s of [2, -2]) { const seq = s > 0 ? T : [...T].reverse(); for (let k = 0; k < seq.length - 1; k++) { const p = seq[k], q = seq[k + 1], a = Math.atan2(q[0] - p[0], q[2] - p[2]), o = s * (s > 0 ? 1 : -1), ox = Math.cos(a) * o, oz = -Math.sin(a) * o, A = [p[0] + ox, p[1], p[2] + oz], B = [q[0] + ox, q[1], q[2] + oz], len = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]); bar(A, B, .12, INK); run.push([A, B, L, len, a]); L += len } }
    const mesh1 = many(cabin, n)
    return t => { for (let k = 0; k < n; k++) { const m = (k * L / n + t * speed) % L; let j = 0; while (j < run.length - 1 && run[j + 1][2] <= m) j++; const [A, B, s, len, a] = run[j], u = (m - s) / len; set(mesh1, k, A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u, A[2] + (B[2] - A[2]) * u, a, 1, Math.sin(t * 1.3 + k) * .04) } }
  }
  const chairs = cableway([[98, 205], [96, 135], [98, 76], [100, 18], [102, -36], [102, -92], [100, -146]], () => { put('C', 0, -1.2, 0, .14, 2.4, .14, INK); put('B', 0, -2.4, 0, 2.4, .2, .9, RED); put('B', 0, -1.9, -.45, 2.4, .9, .16, RED); for (const q of [-.55, .55]) { person(q, -2.45, 0, 0, pick(COLORS), 1); put('B', q, -3, .9, .14, .1, 1.5, INK) } }, 22, 4, 15.5)
  const gondolas = cableway([[-352, -40], [-305, -52], [-245, -62], [-190, -95], [-150, -140]], () => { put('C', 0, -.8, 0, .16, 1.6, .16, INK); put('B', 0, -2.9, 0, 2.6, 2.8, 2.4, YEL); put('B', 0, -2.55, 0, 2.68, 1.2, 2.48, '#33507a'); put('B', 0, -1.4, 0, 2.8, .3, 2.6, RED); put('B', 0, -4.35, 0, 2.7, .2, 2.5, RED) }, 8, 5, 17)

  // ================= ICE =================
  // a blue cliff over the third leg, with climbers on it
  const climber = (x, y, z, a, coat) => { const f = frame(x, y, z, a), skin = pick(SKIN); f('P', 0, 1.3, .55, 1.3, .85, 1, coat); f('I', 0, 2.15, .55, .55, .5, .55, skin); f('S', 0, 2.36, .55, .66, .42, .66, YEL); f('B', 0, 1.2, .9, .55, .7, .35, INK)
    for (const q of [-1, 1]) { const h = q > 0 ? 3.3 : 2.8; f('B', q * .5, (h + 1.6) / 2, .4, .16, h - 1.4, .16, coat, 0, 0, -q * .22); f('B', q * .68, h + .2, .15, .12, .9, .12, INK); f('B', q * .68, h + .6, -.15, .1, .12, .8, RED); f('B', q * .3, .4, .4, .22, 1, .24, INK, 0, 0, q * .25); f('B', q * .45, -.1, .15, .24, .2, .6, '#ff8a3c') } }
  const cliff = (x, z, a, top, deep = 4, W = 5) => { const f = frame(x, 0, z, a), g = low(x, z, 3) - 2, col = pick(ICE); f('B', 0, (g + top) / 2, 0, W, top - g, deep, col, rnd(-.12, .12)); f('B', 0, top + .3, -.3, W + .6, .9, deep + .8, SNOW); for (let k = 0; k < 4; k++) f('O', rnd(-W / 2, W / 2), top - rnd(1, 2), deep / 2 + .3, rnd(.4, .8), rnd(2, 4), .6, WHITE, 0, PI); if (Math.random() < .7) f('B', rnd(-1.5, 1.5), g + (top - g) * rnd(.3, .6), deep / 2, rnd(1, 2.2), (top - g) * .45, .9, pick(ICE), rnd(-.3, .3)) }
  for (let k = 0; k < 15; k++) { const x = 30 + k * 4.6, z = -143 - Math.abs(k - 7) * .5, top = P[near(x, -120)[1]].y + 27 - Math.abs(k - 7) * 1.7 + rnd(-2, 2); if (!ok(x, z, 3, true)) continue; cliff(x, z, 0, top); taken.push([x, z, 4])
    if (k % 3 === 1) { const h = floor(x, z + 3) + rnd(3, 11), F = z + 2.7; climber(x, h, F, 0, pick([PINK, RED, TEAL, '#ff8a3c'])); bar([x, h + 1.2, F + .9], [x + .4, top + .5, z + 1.8], .06, pick([RED, YEL])) } }
  for (let k = 0; k < 4; k++) { const x = 38 + k * 16, z = -134; if (ok(x, z, 1)) person(x, floor(x, z), z, PI, pick(COLORS)) }
  // the lone climber just under the top of the mountain
  let top = [PX, floor(PX, PZ), PZ]
  for (let x = PX - 20; x <= PX + 20; x += 2) for (let z = PZ - 20; z <= PZ + 20; z += 2) if (floor(x, z) > top[1]) top = [x, floor(x, z), z]
  { const [x, y, z] = top, X = x - 7, Z = z + 8, a = -PI / 4, f = frame(X, y - 14, Z, a); f('B', 0, 4, -2, 6, 18, 4, '#6fc3e6'); f('B', -3.4, 1, -2.4, 3, 15, 3, '#58aede', .2); f('B', 3.3, 2, -2.6, 3, 14, 3, '#8fd6ef', -.2); f('B', 0, 13.2, -2.2, 6.6, .8, 4.6, SNOW); climber(X + Math.sin(a) * .2, y - 8, Z + Math.cos(a) * .2, a, RED); taken.push([X, Z, 6])
    flagpole(x, y - .5, z, 12, RED, -.3); put('I', x, y, z, 5, 2.4, 5, SNOW); for (const q of [-1, 1]) prayer([x, y + 8.5, z], [x + q * 16, floor(x + q * 16, z + q * 6) + .6, z + q * 6], 14, .8); taken.push([x, z, 8]) }
  // tunnel: icicles over both mouths, crystals low along the walls
  for (const [i, z] of [[tunnel0, -.3], [tunnel1, 2.3]]) { const f = frame(P[i].x, P[i].y, P[i].z, head[i])
    for (let l = -13; l <= 13; l += .75) { const A = Math.abs(l), h = A < 9.6 ? 7.6 * Math.sqrt(1 - (l / 9.6) ** 2) : 0; if (A < 7) { const tip = Math.max(6.6, h + .1), len = rnd(1, 2.6); f('O', l, tip + len / 2, z, rnd(.3, .6), len, .4, pick([WHITE, '#b9e8fa']), 0, PI) } else if (A > 10) { const len = rnd(1.5, 3.5); f('O', l, 8.4 - len / 2, z, rnd(.4, .7), len, .5, pick([WHITE, '#b9e8fa']), 0, PI) } }
    for (let l = -12; l <= 12; l += 2.4) f('I', l, 10.6 - Math.abs(l) * .14 + rnd(-.3, .3), z + (z < 0 ? .9 : -.9), 3.4, 1.8, 2.4, SNOW) }
  for (let i = tunnel0 + 4; i < tunnel1 - 2; i += 3) for (const s of [-1, 1]) { const [x, y, z] = side(i, s * (lim[i] + .22)), c = pick([PINK, TEAL, '#b48aff', BLUE, '#7ff2ff']); for (let k = 0; k < 3; k++) put('K', x, y + .4 + k * .08, z, .4 - k * .06, rnd(.7, 1.6) - k * .2, .4 - k * .06, c, head[i], (k - 1) * .5) }

  // ================= SWITCHBACKS =================
  // painted retaining walls wherever the hill stands above the road
  const s0 = 780, s1 = 2000
  let nw = 0
  for (let i = s0; i < s1; i += 4) for (const s of [-1, 1]) { if (inTunnel(i) || inTunnel(i + 4) || inTunnel(i - 4)) continue; const [x, z] = beside(i, s, 4.3), h = floor(...beside(i, s, 9)) - P[i].y; if (h < 1.4 || !ok(x, z, .5)) continue; const H = clamp(h, 2, 5), y = P[i].y - 1.5, a = head[i]; put('B', x, y + (H + 1.5) / 2, z, 1, H + 1.5, 3.8, nw % 2 ? STONE : '#a5a8c2', a); put('B', x, y + H + 1.65, z, 1.3, .35, 3.85, SNOW, a)
    const [u, v2] = beside(i, s, 3.75); put('B', u, P[i].y + H * .55, v2, .1, .7, 3.6, [PINK, YEL, TEAL, BLUE][(nw / 3 | 0) % 4], a); if (nw % 3 === 1) put('I', u, P[i].y + H * .55, v2, .14, 1.3, 1.3, WHITE, a); nw++ }
  // orange route poles, prayer flags, fences, slope crowds
  for (let i = s0; i < 2350; i += 12) for (const s of [-1, 1]) { const p = wall(i, s, 1.3); if (p) { put('U', p[0], p[1] + 1.1, p[2], .16, 2.4, .16, '#ff8a3c'); put('U', p[0], p[1] + 2.1, p[2], .2, .3, .2, INK) } }
  for (let i = s0 + 30; i < s1; i += 70) for (const s of [-1, 1]) { const A = beside(i, s, 6), B = beside(i + 24, s, 8); if (!ok(...A, .3) || !ok(...B, .3)) continue; const a = [A[0], floor(...A) + 4.6, A[1]], b = [B[0], floor(...B) + 4.6, B[1]]; for (const p of [a, b]) put('C', p[0], p[1] - 2.5, p[2], .2, 5.2, .2, DARK); prayer(a, b, 16, 1) }
  for (const i0 of [880, 1090, 1330, 1680, 1870]) for (const s of [-1, 1]) for (let i = i0; i < i0 + 45; i += 4) { const [x, z] = beside(i, s, 8.5); if (!claim(x, z, 1.5)) continue; const f = frame(x, floor(x, z) - .2, z, head[i]); for (const q of [-1.7, 1.7]) f('B', 0, 1, q, .2, 2.2, .2, DARK); for (const h of [.7, 1.3, 1.9]) f('U', 0, h, 0, .1, .3, 3.6, PLANK) }
  for (const [a, b] of [[850, 900], [1040, 1120], [1290, 1340], [1640, 1700], [1920, 1960]]) { fans(a, b, 7)
    for (let k = 0; k < 14; k++) { const i = a + rnd(-10, b - a + 10) | 0, [x, z] = beside(i, k & 1 ? 1 : -1, rnd(4.5, 12)); if (!claim(x, z, .7)) continue; const y = floor(x, z); person(x, y - .1, z, toRoad(i, k & 1 ? 1 : -1), pick(COLORS), 3); if (k % 5 === 0) flagpole(x + .5, y, z, rnd(4, 5.5), pick(COLORS), head[i]) } }
  // base camp
  for (const [i, n] of [[980, 6], [1240, 4], [1760, 6]]) { const c = find(i, 8, 5, 28, false); if (!c) continue; for (let k = 0; k < n; k++) { const a = k / n * TAU, x = c.x + Math.cos(a) * 5.5, z = c.z + Math.sin(a) * 5.5; if (ok(x, z, 2)) tent(x, z, Math.atan2(c.x - x, c.z - z), [YEL, RED, TEAL, PINK, BLUE, '#ff8a3c'][k]) }
    const y = floor(c.x, c.z); flagpole(c.x, y, c.z, 6.5, YEL); for (let k = 0; k < 4; k++) { const a = k * 1.7 + .5, x = c.x + Math.cos(a) * 2, z = c.z + Math.sin(a) * 2; person(x, floor(x, z), z, -a - PI / 2); put('B', c.x + Math.cos(a + .8) * 2.6, y + .4, c.z + Math.sin(a + .8) * 2.6, .9, .8, .9, WOOD, a) } for (let k = 0; k < 4; k++) { const a = k / 4 * TAU, x = c.x + Math.cos(a) * 9, z = c.z + Math.sin(a) * 9; if (ok(x, z, .3)) bar([c.x, y + 6, c.z], [x, floor(x, z), z], .04, INK) } for (let k = 1; k < 9; k++) { const x = c.x + Math.cos(.8) * k, z = c.z + Math.sin(.8) * k; put('F', x, y + 6 - k * .62, z, .55, .6, 1, COLORS[k % 7], -.8) }
    const [x, z] = beside(c.i, c.s, 4.6); if (ok(x, z, 1.5)) post('BASE CAMP', x, z, toRoad(c.i, c.s), floor(x, z), 3.6) }
  for (const [i, s, t] of [[840, -1, 'YETI XING'], [1180, 1, 'SOUP STOP'], [1640, 1, 'THIN AIR CAFE'], [1960, -1, 'BRRR!'], [2420, 1, 'BIG CHILL'], [2740, -1, 'PENGUIN CROSSING'], [3060, 1, 'ALMOST DOWN']]) { const [x, z] = beside(i, s, 4.6); if (claim(x, z, 2)) post(t, x, z, head[i] + PI - s * .35) }

  // ================= SUMMIT =================
  const hut = find(2030, 6, 6, 26); if (hut) chalet(hut.x, hut.z, hut.a, 9, 7, 5, DARK, 'THIN AIR CAFE')
  const dome = find(2100, 7, 6, 36)
  if (dome) { const { x, z, a } = dome, f = frame(x, low(x, z, 5) - .3, z, a); f('D', 0, 2.5, 0, 9, 5.4, 9, '#c7cde2'); f('D', 0, 5.3, 0, 9.8, .5, 9.8, RED); f('H', 0, 5.4, 0, 9.2, 8.6, 9.2, '#f4f9ff'); f('B', 0, 8.2, 2.6, 1.4, 4, 3.2, INK, 0, -.75); f('C', 0, 9.4, 3.4, .9, 3, .9, STONE, 0, .85); f('B', 0, 1.3, 4.5, 1.8, 2.6, .3, INK) }
  const station = find(2140, 4, 4, 20)
  let cups = null
  if (station) { const { x, z } = station, y = floor(x, z); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; bar([x + Math.cos(a) * 2, floor(x + Math.cos(a) * 2, z + Math.sin(a) * 2), z + Math.sin(a) * 2], [x, y + 9, z], .22, RED) } put('C', x, y + 5, z, .3, 10, .3, WHITE); put('B', x, y + 5.5, z, 1.5, 1.1, 1, WHITE); put('B', x + 2.4, y + .9, z, 2, 1.8, 1.6, '#c7cde2'); put('H', x + 2.4, y + 1.8, z, 1.8, 1.4, 1.4, RED); bar([x, y + 8, z], [x + 1.8, y + 8, z], .1, INK); put('K', x + 2.2, y + 8, z, .5, .9, .5, '#ff8a3c', 0, 0, -PI / 2)
    cups = moving(() => { for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; bar([0, 0, 0], [Math.cos(a) * 1.5, 0, Math.sin(a) * 1.5], .1, INK); put('H', Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6, .7, .7, .7, YEL, -a, PI / 2) } }, x, y + 10.1, z) }
  const cross = find(2245, 3.5, 4, 20)
  if (cross) { const { x, z, a } = cross, y = floor(x, z), f = frame(x, y, z, a); for (let k = 0; k < 14; k++) { const q = k * 2.4, r = 2 - k * .12; f('I', Math.cos(q) * r, .3 + k * .14, Math.sin(q) * r, 1.4, 1, 1.4, pick([STONE, '#6f7696'])) } f('B', 0, 6.5, 0, .75, 10, .75, WOOD); f('B', 0, 9, 0, 4.6, .75, .7, WOOD); f('B', 0, 11.6, 0, 1, .25, 1, SNOW); f('B', 0, 9.5, 0, 4.7, .2, .8, SNOW); prayer([x, y + 9, z], [x + 7, floor(x + 7, z) + .5, z], 10, .6); prayer([x, y + 9, z], [x - 7, floor(x - 7, z) + .5, z], 10, .6) }
  // the crevasse: ice blocks, ladders across it, a film crew and a crowd
  const g0 = GAPS[0][0] + 8, ga = head[g0]
  for (const s of [-1, 1]) { for (let k = 0; k < 26; k++) { const i = g0 + (k & 1 ? 1 : -1) * rnd(10, 20) | 0, [x, z] = beside(i, s, rnd(4, 24)), r = rnd(1, 2.6); if (claim(x, z, r)) put('B', x, floor(x, z) + r * .25, z, r * 1.3, r, r, pick(ICE), rnd(0, 6), rnd(-.3, .3), rnd(-.3, .3)) }
    for (const off of [8, 17]) { const A = beside(g0 - 13, s, off), B = beside(g0 + 13, s, off); if (!ok(...A, 1) || !ok(...B, 1)) continue; const ya = Math.max(floor(...A), floor(...B)) + .5, c = Math.cos(ga) * .55, n = -Math.sin(ga) * .55; for (const q of [-1, 1]) bar([A[0] + c * q, ya, A[1] + n * q], [B[0] + c * q, ya, B[1] + n * q], .18, off > 10 ? RED : YEL); for (let u = 0; u <= 1; u += .045) put('B', A[0] + (B[0] - A[0]) * u, ya, A[1] + (B[1] - A[1]) * u, 1.2, .1, .16, WHITE, ga); if (off > 10) { const x = (A[0] + B[0]) / 2, z = (A[1] + B[1]) / 2; person(x, ya, z, ga, '#ff8a3c') } } }
  for (const [di, s] of [[-19, 1], [20, -1]]) { const i = g0 + di, [x, z] = beside(i, s, 5); if (ok(x, z, 1.4)) { camera(x, floor(x, z), z, toRoad(i, s)); post('PEAK TV', ...beside(i + 5, s, 5.5), toRoad(i, s), undefined, 3) } }
  fans(GAPS[0][0] - 75, GAPS[0][0] - 14); fans(GAPS[0][1] + 14, GAPS[0][1] + 60); fans(2000, 2080, 7)
  for (let i = 2000; i < 2320; i += 9) for (const s of [-1, 1]) { const [x, z] = beside(i, s, rnd(4.5, 11)); if (!claim(x, z, .8)) continue; const k = (i / 9 + s | 0) % 4; if (k === 0) flagpole(x, floor(x, z), z, rnd(4, 6), pick(COLORS), head[i]); else if (k === 1) rock(x, z, rnd(1, 2)); else if (k === 2) person(x, floor(x, z), z, toRoad(i, s), pick(COLORS), 3); else { const y = floor(x, z); for (let j = 0; j < 4; j++) put('I', x, y + .3 + j * .5, z, 1.3 - j * .28, .7, 1.3 - j * .28, j & 1 ? STONE : '#6f7696', j) } }

  // ================= DESCENT =================
  for (let i = 2330; i < 2900; i += 10) for (const s of [-1, 1]) { const p = wall(i, s, 1.1); if (!p) continue; const col = (i / 10 | 0) & 1 ? RED : BLUE; put('U', p[0], p[1] + 1.2, p[2], .14, 2.6, .14, col); const q = side(i + 1, s * (lim[at(i + 1)] + 1.1)); put('F', (p[0] + q[0]) / 2, p[1] + 2.1, (p[2] + q[2]) / 2, 1.4, .8, 1, col, head[i] + PI / 2) }
  // avalanche fences in rows up the slope
  for (const i0 of [2360, 2560, 2760]) for (const s of [floor(...beside(i0 + 30, 1, 22)) > floor(...beside(i0 + 30, -1, 22)) ? 1 : -1]) for (const off of [8, 15, 22]) for (let i = i0 + (off % 16); i < i0 + 70; i += 7) { const [x, z] = beside(i, s, off); if (!claim(x, z, 1.8)) continue; const f = frame(x, floor(x, z) - .5, z, head[i]); for (const q of [-2.2, 0, 2.2]) f('B', 0, 1.5, q, .25, 3.2, .25, INK); for (const h of [1.2, 2, 2.8]) f('B', s * .1, h, 0, .15, .45, 5.4, (h > 2.5) ? '#ff8a3c' : WOOD) }
  // cabins, groves and boulders so the way down is never bare
  for (const i of [2370, 2580, 2820]) { const c = find(i, 5.5, 7, 22); if (c) chalet(c.x, c.z, c.a, 6.4, 5.2, 4, pick([DARK, WOOD])) }
  for (let i = 2340; i < 3120; i += 24) for (const s of [-1, 1]) { const [x, z] = beside(i + rnd(-8, 8) | 0, s, rnd(8, 30)); for (let k = 0; k < 4; k++) tree(x + rnd(-6, 6), z + rnd(-6, 6), rnd(.7, 1.7)); const [X, Z] = beside(i + 12, s, rnd(5, 16)), r = rnd(1.2, 3); if (claim(X, Z, r)) rock(X, Z, r) }
  // igloos and penguins
  const igloo = (x, z, a, s) => { const f = frame(x, floor(x, z) - .25, z, a); f('H', 0, 0, 0, 5 * s, 5 * s, 5 * s, '#eaf4ff'); for (const h of [.7, 1.4]) f('D', 0, h * s, 0, 5 * s * Math.sqrt(1 - (h / 2.5) ** 2) + .05, .09, 5 * s * Math.sqrt(1 - (h / 2.5) ** 2) + .05, '#8fd6ef'); f('C', 0, .5 * s, 2.5 * s, 2 * s, 1.8 * s, 2 * s, '#cfe4fb', 0, PI / 2); f('D', 0, .4 * s, 3.42 * s, 1.3 * s, .1, 1.3 * s, INK, 0, PI / 2) }
  const penguin = (x, z, a, s = 1) => { const f = frame(x, floor(x, z), z, a); f('P', 0, .75 * s, 0, 1.35 * s, .95 * s, 1.25 * s, INK); f('P', 0, .66 * s, .12 * s, 1 * s, .75 * s, .9 * s, WHITE); f('K', 0, 1.25 * s, .42 * s, .18 * s, .4 * s, .18 * s, '#ff8a3c', 0, PI / 2); for (const q of [-1, 1]) { f('Q', q * .14 * s, 1.38 * s, .3 * s, .14 * s, .14 * s, .14 * s, WHITE); f('B', q * .42 * s, .75 * s, 0, .1 * s, .7 * s, .3 * s, INK, 0, 0, q * .35); f('B', q * .2 * s, .05, .2 * s, .28 * s, .12, .5 * s, '#ff8a3c') } }
  for (const [i, n] of [[2480, 4], [2690, 6]]) { const c = find(i, 9, 5, 25, false); if (!c) continue; for (let k = 0; k < n; k++) { const a = k / n * TAU, x = c.x + Math.cos(a) * 6.5, z = c.z + Math.sin(a) * 6.5; if (ok(x, z, 2.5)) igloo(x, z, Math.atan2(c.x - x, c.z - z), rnd(.75, 1.05)) } for (let k = 0; k < 9; k++) { const x = c.x + rnd(-3, 3), z = c.z + rnd(-3, 3); if (ok(x, z, .5)) penguin(x, z, rnd(0, 6), rnd(.7, 1.15)) } }
  for (let k = 0; k < 14; k++) { const i = 2720 + k * 5, [x, z] = beside(i, 1, 4.2 + rnd(0, 1.5)); if (claim(x, z, .5)) penguin(x, z, toRoad(i, 1)) }
  // frozen waterfall where the slope is steepest
  { let best = null, q = 2; for (let i = 2380; i < 3050; i += 10) for (const s of [-1, 1]) { const [x, z] = beside(i, s, 19), h = floor(...beside(i, s, 26)) - P[i].y; if (h > q && ok(x, z, 7, true) && clearOf(x, z, 7)) { q = h; best = { x, z, i, s } } }
    if (!best) best = find(2620, 7, 9, 25)
    if (best) { const { x, z, i, s } = best, a = toRoad(i, s), f = frame(x, floor(x, z) - 1, z, a), H = clamp(q + 8, 14, 24); taken.push([x, z, 9])
      for (let k = -5; k <= 5; k++) { const h = H - Math.abs(k) * 1.4 + rnd(-1.5, 1.5); f('B', k * 1.3, h / 2, -2.5 + rnd(-.3, .3), 1.5, h, 2, pick(ICE)); f('C', k * 1.3 + rnd(-.3, .3), h * .4, -1.2 + rnd(-.2, .4), rnd(.8, 1.4), h * .75, 1, pick(ICE)); f('O', k * 1.3, h * .72 - 1.2, -.8, 1.1, rnd(2.5, 5), .9, WHITE, 0, PI); f('I', k * 1.3, h + .2, -2.5, 2.4, 1.3, 2.8, SNOW) }
      for (let k = 0; k < 9; k++) f('I', rnd(-7, 7), 1, rnd(-.5, 2), rnd(1.5, 3), rnd(1, 2), rnd(1.5, 2.5), pick([...ICE, SNOW]), rnd(0, 6)); f('D', 0, 1.1, 2, 12, .2, 6, '#8fd6ef') } }
  // barns and a footbridge over a frozen creek in the lower valley
  for (const i of [2930, 3080]) { const c = find(i, 8, 9, 30); if (!c) continue; const f = frame(c.x, low(c.x, c.z, 6) - .3, c.z, c.a); f('B', 0, 3, 0, 11, 6.4, 8, RED); gable(f, 0, 6.2, 0, 8, 3.2, 10.9, RED); for (const q of [-1, 1]) f('B', 0, 7.95, q * 2.3, 12, .35, 5.6, WHITE, 0, q * Math.atan(.8)); f('B', 0, 2.2, 4.05, 3.6, 4.4, .14, WHITE); f('B', 0, 2.1, 4.12, 3.1, 4, .1, DARK); for (const q of [-1, 1]) { f('B', 0, 2.1, 4.2, .25, 5, .06, WHITE, 0, 0, q * .66); f('B', q * 4, 3.4, 4.05, 1.5, 1.5, .14, WHITE); f('B', q * 4, 3.4, 4.1, 1.1, 1.1, .1, '#ffe27a') } for (let k = 0; k < 6; k++) f('C', -6.6, .7 + (k > 3 ? 1.2 : 0), -3 + (k > 3 ? k - 3.5 : k) * 1.5, 1.4, 1.6, 1.4, YEL, 0, 0, PI / 2) }
  { const c = find(3010, 9, 6, 26, false); if (c) { const f = frame(c.x, c.y, c.z, c.a); f('D', 0, -.1, 0, 17, .5, 8, '#8fd6ef'); for (let k = -8; k <= 8; k++) { const h = 1.9 * (1 - (k / 9) ** 2); f('B', 0, h, k * .62, 3, .2, .66, k & 1 ? PLANK : WOOD); if (k % 2 === 0) for (const q of [-1.5, 1.5]) { f('B', q, h + .6, k * .62, .16, 1.2, .16, DARK); f('B', q, h + 1.2, k * .62, .14, .14, 1.3, RED) } } for (let k = 0; k < 2; k++) person(c.x + Math.sin(c.a) * (k * 3 - 1), c.y + 1.9, c.z + Math.cos(c.a) * (k * 3 - 1), c.a + PI / 2) } }
  for (let i = 2360; i < 2900; i += 80) { fans(i, i + 16, 6) }

  // ================= PONDS =================
  const skate = []
  for (const i of [640, 3190]) { const c = find(i, 11, 6, 36, false) || find(i + 90, 11, 6, 36, false); if (!c) continue; const y = c.y + .7; put('D', c.x, y - 2, c.z, 20, 4, 20, '#7fc9ea'); put('D', c.x, y + .02, c.z, 14, .02, 14, '#a9e2f7'); for (let k = 0; k < 26; k++) { const a = k / 26 * TAU; put('I', c.x + Math.cos(a) * 10.2, y - .1, c.z + Math.sin(a) * 10.2, rnd(1.6, 2.6), rnd(.9, 1.5), rnd(1.6, 2.6), k % 4 ? SNOW : STONE, a) } skate.push([c.x, y, c.z]) }
  const skaters = many(() => { person(0, .12, 0, 0, TEAL, 3, 1.05); put('P', 0, 1.25, 0, 1.2, .7, .9, PINK); for (const q of [-.15, .15]) put('B', q, .08, .1, .08, .12, .8, INK) }, skate.length * 5)

  // ================= TREES AND ROCKS =================
  const ZONES = [[0, 450, 16, 30, 75], [450, 830, 5, 4.5, 46], [830, 1450, 13, 4.5, 36], [1560, 2000, 14, 5, 34], [2000, 2330, 34, 14, 40], [2330, 2900, 14, 5, 46], [2900, 3296, 10, 6, 55]] // from, to, step, nearest, farthest
  for (const [a, b, step, lo, hi] of ZONES) for (let i = a; i < b; i += step) for (const s of [-1, 1]) for (let k = 0; k < 2; k++) { const [x, z] = beside(i + rnd(-3, 3) | 0, s, k ? rnd(lo + 8, hi) : rnd(lo, lo + 9)); if (floor(x, z) < 150) tree(x, z, pick(a === 450 || a === 2900 ? [.75, 1, 1.35, 1.8] : [.6, .8, 1, 1.3])) }
  for (let k = 0, n = 0; k < 3000 && n < 60; k++) { const x = rnd(-390, 340), z = rnd(-340, 370); if (floor(x, z) < 75 && near(x, z)[0] > 25 && tree(x, z, rnd(1, 2))) n++ }
  for (let i = 0; i < N; i += 6) { if (inTunnel(i)) continue; const s = Math.random() < .5 ? -1 : 1, [x, z] = beside(i, s, rnd(3.8, 14)); if (!claim(x, z, 1)) continue; const k = Math.random()
    if (i > 430 && i < 830 && k < .4) { const f = frame(x, floor(x, z), z, head[i]); if (k < .2) { f('C', 0, .35, 0, .9, .9, .9, WOOD); f('C', 0, .82, 0, .95, .08, .95, SNOW) } else { for (let j = 0; j < 6; j++) { const L = j < 3 ? [j * .75 - .75, .35] : j < 5 ? [(j - 3) * .75 - .37, .98] : [0, 1.6]; f('C', L[0], L[1], 0, .72, 3.2, .72, j & 1 ? WOOD : DARK, 0, PI / 2); f('D', L[0], L[1], 1.62, .5, .06, .5, PLANK, 0, PI / 2) } f('B', 0, 2, 0, .9, .14, 3.2, SNOW) } } else rock(x, z, rnd(.7, 1.9)) }
  // cabins and deer in the woods
  for (const i of [500, 590, 700, 780]) { const c = find(i, 5.5, 8, 28); if (c) chalet(c.x, c.z, c.a, 6, 5, 3.8, DARK) }
  const deer = (x, z, a) => { const f = frame(x, floor(x, z), z, a), c = '#b5763f'; f('B', 0, 1.25, 0, .7, .75, 1.6, c); for (const q of [-.25, .25]) for (const r of [-.6, .6]) f('B', q, .45, r, .16, 1, .16, DARK); f('B', 0, 1.8, .8, .35, .9, .35, c, 0, .5); f('B', 0, 2.25, 1.15, .42, .42, .7, c); f('I', 0, 2.2, 1.55, .22, .2, .22, INK); f('I', 0, 1.35, -.85, .4, .4, .3, WHITE); for (const q of [-1, 1]) { f('B', q * .3, 2.75, 1, .08, .8, .08, PLANK, 0, 0, -q * .5); f('B', q * .55, 2.9, 1, .08, .45, .08, PLANK, 0, 0, q * .4) } }
  for (let i = 470; i < 820; i += 37) { const s = i & 1 ? 1 : -1, [x, z] = beside(i, s, rnd(4, 7)); if (claim(x, z, 1.3)) deer(x, z, toRoad(i, s) + rnd(-1, 1)) }
  for (const i of [3000, 3100]) { const [x, z] = beside(i, -1, 5); if (claim(x, z, 1.3)) deer(x, z, rnd(0, 6)) }

  // ================= SKY =================
  const flocks = [[0, 62, 250, 30], [-200, 150, -180, 45], [180, 190, -160, 55]].map(([x, y, z, r]) => moving(() => { for (let k = 0; k < 9; k++) { const a = k * .22, X = Math.cos(a) * (r + k % 3 * 3), Z = Math.sin(a) * (r + k % 3 * 3), Y = k % 4; put('S', X, Y, Z, .35, .3, .9, INK, -a); for (const q of [-1, 1]) put('B', X + Math.cos(a) * q * .65, Y + .2, Z + Math.sin(a) * q * .65, 1.2, .07, .4, INK, -a, 0, q * .3) } }, x, y, z))
  const balloons = [[-40, 62, 330, PINK, YEL], [-330, 120, 60, TEAL, WHITE], [260, 140, 20, YEL, RED]].map(([x, y, z, a, b]) => ({ x, y, z, o: moving(() => { put('S', 0, 6, 0, 13, 14, 13, a); for (let k = 0; k < 4; k++) put('S', 0, 6, 0, 3.4, 14.15, 13.15, b, k * PI / 4); put('K', 0, -1.6, 0, 7.4, 4.6, 7.4, a, 0, PI); put('B', 0, -6, 0, 2.6, 1.8, 2.6, WOOD); for (const q of [-1, 1]) for (const r of [-1, 1]) bar([q * 1.2, -5.2, r * 1.2], [q * 2.2, -1, r * 2.2], .1, INK); for (const q of [-.6, .6]) person(q, -5.8, 0, 0, pick(COLORS), 3, .8) }, x, y, z) }))
  // wind banners on tall poles
  const banners = []
  for (const [i, s, col] of [[30, 1, PINK], [1000, -1, YEL], [1900, 1, TEAL], [2150, -1, RED], [3260, -1, BLUE]]) { const p = wall(i, s, 2.2); if (!p) continue; const [x, y, z] = p; put('C', x, y + 4, z, .2, 8.4, .2, WHITE); banners.push({ o: moving(() => { put('B', .9, 0, 0, 1.6, 5, .08, col); put('B', .9, 1.2, 0, 1.64, .7, .1, WHITE); put('I', .9, -.6, 0, 1, 1, .14, WHITE) }, x, y + 5.6, z), a: head[i] + (s > 0 ? PI : 0) }) }
  // smoke from every chimney and the fire, mist in the crevasse
  const vents = smoke.sort(() => Math.random() - .5).slice(0, 26); if (firepit) vents[0] = [firepit.x, floor(firepit.x, firepit.z) + 2.4, firepit.z]
  const puffs = many(() => put('I', 0, 0, 0, 1, .85, 1, '#dfe3f2'), vents.length * 3 + 14)
  // falling snow: a cloud around the road, stacked twice so sliding it down wraps without a seam
  const HIGH = 34, flakes = []
  for (let k = 0; k < 1800; k++) { const i = Math.random() * N | 0, x = P[i].x + rnd(-45, 45), z = P[i].z + rnd(-45, 45), y = P[i].y + rnd(-2, HIGH - 2); flakes.push(x, y, z, x, y + HIGH, z) }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(flakes, 3))
  const snow = new THREE.Points(fg, new THREE.PointsMaterial({ size: .32, map: paint(32, 32, c => { c.fillStyle = '#fff'; c.beginPath(); c.arc(16, 16, 14, 0, 7); c.fill() }), alphaTest: .5 })); snow.frustumCulled = false; scene.add(snow)

  // ---------- one instanced mesh per shape
  const lists = {}; for (const p of into) (lists[p.k + (p.cast ? 1 : 0)] ??= []).push(p)
  for (const l of Object.values(lists)) { const o = new THREE.InstancedMesh(GEO[l[0].k], l[0].k === 'G' ? bulbs : white, l.length); l.forEach((p, i) => { o.setMatrixAt(i, p.m); o.setColorAt(i, color.set(p.col)) }); o.castShadow = l[0].cast; o.receiveShadow = true; o.frustumCulled = false; scene.add(o) }
  { const g = new THREE.BufferGeometry(); for (const [name, a, k] of [['position', signs.p, 3], ['normal', signs.n, 3], ['uv', signs.u, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, k)); g.setIndex(signs.i); mesh(g, mat('#fff', { map: atlas }), 0, 0, 0, scene, false) }

  const mist = P[g0]
  const animate = t => {
    chairs(t); gondolas(t)
    for (let k = 0; k < 6; k++) { const u = (t * .055 + k / 6) % 1, zig = u * 38 + k * 2, [x, z] = slopePt(u), X = x + Math.sin(zig) * 6; set(skiers, k, X, floor(X, z), z, Math.atan2(Math.cos(zig) * 228 - 62, 122), 1, -Math.cos(zig) * .3) }
    for (let k = 0; k < skaters.count; k++) { const [x, y, z] = skate[k / 5 | 0], j = k % 5, r = 2.5 + j * 1.35, a = t * (j & 1 ? -1 : 1) * (.75 - j * .08) + k * 2.4; set(skaters, k, x + Math.cos(a) * r, y, z + Math.sin(a) * r, j & 1 ? PI - a : -a, 1, Math.sin(t * 3 + k) * .09) }
    for (let k = 0; k < vents.length * 3; k++) { const [x, y, z] = vents[k / 3 | 0], u = (t * .22 + k % 3 / 3 + k * .07) % 1; set(puffs, k, x + u * u * 3, y + u * 5, z + u, u * 3, (.5 + u * 1.5) * Math.min(1, (1 - u) * 3)) }
    for (let k = 0; k < 14; k++) { const u = (t * .09 + k * .37) % 1, l = (k - 6.5) * 4.4; set(puffs, vents.length * 3 + k, mist.x + Rt[g0].x * l, mist.y - 16 + u * 10, mist.z + Rt[g0].z * l, k, Math.sin(u * PI) * 3.4) }
    if (fire) fire.scale.set(1, 1 + Math.sin(t * 13) * .16 + Math.sin(t * 7.3) * .12, 1)
    if (cups) cups.rotation.y = t * 5
    flocks.forEach((o, k) => o.rotation.y = t * (k & 1 ? .16 : -.2))
    balloons.forEach(({ o, x, y, z }, k) => o.position.set(x + Math.sin(t * .05 + k * 2) * 25, y + Math.sin(t * .3 + k) * 3, z + Math.cos(t * .04 + k) * 12))
    banners.forEach(({ o, a }, k) => o.rotation.y = a + Math.sin(t * 2.6 + k) * .28 + Math.sin(t * 6 + k * 2) * .07)
    snow.position.set(Math.sin(t * .5) * 2, -(t * 2.4 % HIGH), Math.cos(t * .37) * 2)
  }
  animate(0)
  return Object.assign(animate, { crowd })
}
