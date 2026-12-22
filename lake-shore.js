// Detail for the lake side: beach, pier and the parks. Static things go into one instanced mesh per shape, each moving thing is glued into one mesh.
import { THREE, V, clamp, rnd, smooth, COLORS, INK, HALF, scene, paint, words, mat, mesh, box, cyl, pick, ribbon, inst } from './kit.js'

export default w => {
  const { P, N, Rt, head, bend, hy, lim, at, side, near, riverDist, nearL, spots, SHORE, px, pz, inTunnel, railed } = w
  const PI = Math.PI, TAU = PI * 2, WOOD = '#a8704e', PLANK = '#d8a878', WHITE = '#ffffff', RED = '#e8452c', SKIN = ['#f1c3a2', '#c98a66', '#8d5b41', '#e8a98a'], GREEN = ['#4fae6a', '#6cc06a', '#3f9d72', '#8fcf6a']
  const GEO = { B: box(1, 1, 1), C: cyl(.5, .5, 1, 6), K: new THREE.ConeGeometry(.5, 1, 5), Y: new THREE.ConeGeometry(.5, 1, 4).rotateY(PI / 4), S: new THREE.SphereGeometry(.5, 6, 4), I: new THREE.IcosahedronGeometry(.5, 0), P: new THREE.CapsuleGeometry(.27, .75, 1, 6), T: new THREE.TorusGeometry(.36, .15, 4, 8), R: cyl(.5, .5, 1, 3), D: cyl(.5, .5, 1, 24) }

  // ---------- builders
  let into = []
  const d = new THREE.Object3D(); d.rotation.order = 'YXZ'
  const put = (k, x, y, z, sx, sy, sz, col = WHITE, ry = 0, rx = 0, rz = 0) => { d.position.set(x, y, z); d.scale.set(sx, sy, sz); d.rotation.set(rx, ry, rz); d.updateMatrix(); into.push({ k, m: d.matrix.clone(), col, cast: sy > 1.5 && k !== 'P' }) }
  const frame = (x, y, z, a = 0) => { const c = Math.cos(a), s = Math.sin(a); return (k, lx, ly, lz, sx, sy, sz, col, ry = 0, rx = 0, rz = 0) => put(k, x + lx * c + lz * s, y + ly, z - lx * s + lz * c, sx, sy, sz, col, a + ry, rx, rz) }
  const bar = (a, b, t, col, k = 'B') => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz); put(k, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, t, L, t, col, Math.atan2(dx, dz), Math.acos(clamp(dy / L, -1, 1))) }
  const flat = {}, white = mat('#fff'), paintM = mat('#fff', { vertexColors: true }), color = new THREE.Color(), v = new THREE.Vector3(), nm = new THREE.Matrix3()
  function glue(parts) { // many shapes, one mesh
    const pos = [], nor = [], col = []
    for (const p of parts) { const g = flat[p.k] ??= GEO[p.k].index ? GEO[p.k].toNonIndexed() : GEO[p.k], a = g.attributes.position, n = g.attributes.normal; nm.getNormalMatrix(p.m); color.set(p.col)
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(p.m); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z); col.push(color.r, color.g, color.b) } }
    const g = new THREE.BufferGeometry(); for (const [name, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, 3)); return g
  }
  const moving = (f, x, y, z, a = 0, cast = false) => { const old = into; into = []; f(); const o = mesh(glue(into), paintM, x, y, z, scene, cast); o.rotation.order = 'YXZ'; o.rotation.y = a; into = old; return o }

  // signs share one texture, so they are one draw call
  const TEXT = ['GO GO GO!', 'YOU GOT THIS', 'PEDAL!!', 'HI MOM', 'FASTER!', 'WOOO!', 'SNACK SHACK', 'ICE POPS', 'HOT DOGS', 'RING TOSS', 'DUCK PLUCK', 'BALLOON BOP', 'TACO WAGON', 'WAFFLE BUS', 'ZOOM COLA', 'PUDDLE SOAP', 'NOODLE KING', 'SPOKE JUICE', 'MOSSY SOCKS', 'HOME 3 GUEST 2', 'SURF RENTALS', 'TIDAL TWISTER', 'SKY SWINGS', 'SPLASH CLUB', 'WHACK A CLAM', 'GIANT DROP', 'TINY SLUGGERS']
  const BG = ['#ff5c93', '#2fd0c0', '#ffc928', '#6aa5ff', '#ff8a3c', '#b48aff', '#9ade3c', '#ffffff'], RH = 2048 / 14, signs = { p: [], n: [], u: [], i: [] }
  const atlas = paint(1024, 2048, c => { c.textAlign = 'center'; c.textBaseline = 'middle'; TEXT.forEach((t, i) => { const x = i % 2 * 512, y = (i / 2 | 0) * RH; c.fillStyle = BG[i % 8]; c.fillRect(x, y, 512, RH); c.strokeStyle = INK; c.lineWidth = 10; c.strokeRect(x + 6, y + 6, 500, RH - 12); c.fillStyle = INK; c.font = '84px "Lilita One",Impact,sans-serif'; c.fillText(t, x + 256, y + RH / 2 + 4, 470) }) })
  const sign = (t, x, y, z, ry, W = 3.2, H = W / 3.5, back = true) => {
    const i = Math.max(0, TEXT.indexOf(t)), u = i % 2 * .5, top = 1 - (i / 2 | 0) * RH / 2048, c = Math.cos(ry), s = Math.sin(ry), n = signs.p.length / 3
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { signs.p.push(x + a * W / 2 * c + s * .07, y + b * H / 2, z - a * W / 2 * s + c * .07); signs.n.push(s, 0, c); signs.u.push(u + (a + 1) / 4, top - (1 - b) / 2 * RH / 2048) }
    signs.i.push(n, n + 1, n + 2, n, n + 2, n + 3); if (back) put('B', x, y, z, W + .15, H + .15, .1, INK, ry)
  }

  // ---------- little actors
  const person = (x, y, z, a, shirt = pick(COLORS), pose = 0, s = 1) => { // 0 stand, 1 sit, 2 lie, 3 cheer
    const f = frame(x, y, z, a), skin = pick(SKIN), leg = pick([INK, '#39415f', '#5b6180', '#8a5a4a'])
    if (pose === 2) { f('P', 0, .2, 0, s, .8 * s, .7 * s, shirt, 0, PI / 2); f('S', 0, .24, .72 * s, .36 * s, .36 * s, .36 * s, skin); f('B', 0, .14, -.85 * s, .36 * s, .18, .9 * s, skin); return }
    const h = pose === 1 ? .12 : .8
    if (pose === 1) f('B', 0, .14 * s, .4 * s, .38 * s, .18 * s, .85 * s, leg); else for (const q of [-.13, .13]) f('B', q * s, .4 * s, 0, .17 * s, .82 * s, .2 * s, leg)
    f('P', 0, (h + .37) * s, 0, s, .62 * s, .75 * s, shirt); f('I', 0, (h + .98) * s, 0, .42 * s, .4 * s, .4 * s, skin)
    for (const q of [-1, 1]) pose === 3 ? f('B', q * .42 * s, (h + .9) * s, 0, .13 * s, .7 * s, .13 * s, skin, 0, 0, -q * .45) : f('B', q * .34 * s, (h + .4) * s, 0, .12 * s, .66 * s, .14 * s, skin, 0, 0, q * .12)
  }
  const bench = (x, y, z, a, col = WOOD) => { const f = frame(x, y, z, a); f('B', 0, .5, 0, 2.4, .14, .7, col); f('B', 0, .98, -.34, 2.4, .5, .1, col, 0, -.15); for (const q of [-1, 1]) f('B', q, .25, 0, .12, .5, .6, INK) }
  const bin = (x, y, z) => { put('C', x, y + .55, z, .8, 1.1, .8, pick(['#3f9d72', '#4a90c4', '#e8452c'])); put('C', x, y + 1.14, z, .9, .1, .9, INK) }
  const lamp = (x, y, z, col = INK) => { put('C', x, y + 2, z, .18, 4, .18, col); put('S', x, y + 4.15, z, .55, .55, .55, '#fff3c4') }
  const cart = (x, y, z, a, word, col) => { const f = frame(x, y, z, a); f('B', 0, .85, 0, 2.2, 1, 1.2, col); f('B', 0, 1.4, 0, 2.35, .12, 1.35, WHITE); for (const q of [-.8, .8]) f('T', q, .42, .66, 1, 1, 1, INK); f('C', 0, 2.2, 0, .1, 1.7, .1, INK); for (let k = 0; k < 2; k++) f('K', 0, 3.1 + k * .22, 0, 2.8 - k * 1.5, .7 - k * .1, 2.8 - k * 1.5, k ? col : WHITE); sign(word, x + Math.sin(a) * .68, y + .85, z + Math.cos(a) * .68, a, 2, .6, false); person(x - Math.sin(a), y, z - Math.cos(a), a, WHITE) }
  const flowers = (x, y, z, a, len = 3) => { const f = frame(x, y, z, a); f('B', 0, .35, 0, .9, .7, len, WOOD); for (let k = 0; k < len * 2.4; k++) { const q = -len / 2 + .25 + k / 2.4; f('I', rnd(-.2, .2), .85, q, .55, .55, .55, pick(['#ff5c93', '#ffc928', '#ffffff', '#b48aff', '#ff8a3c'])); f('I', rnd(-.3, .3), .68, q + .2, .5, .35, .5, pick(GREEN)) } }
  const rock = (x, y, z, s) => put('I', x, y + s * .25, z, s * rnd(1, 1.6), s * .8, s * rnd(1, 1.4), pick(['#b3a3a0', '#c9bdb8', '#a39591']), rnd(0, 6))
  const gull = (f, x, y, z) => { f('S', x, y, z, .5, .4, .8, WHITE); f('S', x, y + .24, z + .36, .28, .28, .28, WHITE); f('K', x, y + .22, z + .6, .1, .25, .1, '#ff8a3c', 0, PI / 2) }
  const gy = z => z > 236 ? -.28 : -.35

  // trees and bushes were planted before we got here: pull the ones standing inside a big feature
  const plants = scene.children.filter(o => { const g = o.geometry, p = g?.parameters; return o.isInstancedMesh && (g.type === 'IcosahedronGeometry' && (p.radius === 2.2 || p.radius === 1) || g.type === 'ConeGeometry' && p.height === 2.8 || g.type === 'CylinderGeometry' && p.radiusTop === .3 && p.height === 3) })
  const uproot = (x, z, r) => { const m = new THREE.Matrix4(), zero = new THREE.Matrix4().makeScale(0, 0, 0); for (const o of plants) { for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m); if (Math.hypot(m.elements[12] - x, m.elements[14] - z) < r + 1.5) o.setMatrixAt(k, zero) } o.instanceMatrix.needsUpdate = true } }
  const free = (x, z, r) => z < SHORE - 12 - r && near(x, z) > 14 + r && riverDist(x, z) > 11 + r && nearL(x, z) > 4 + r && spots.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2] + r) && Math.hypot(x + 228, z - 8) > 45 + r && !(x > -116 - r && x < -36 + r && z > 166 - r && z < 204 + r)
  const land = (x, z, r) => { for (let k = 0; k < 500; k++) { const a = k * 2.4, q = Math.sqrt(k) * 3.5, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (free(X, Z, r)) { spots.push([X, Z, r]); uproot(X, Z, r); return [X, Z] } } return [x, z - 2000] }

  // ================= BEACH =================
  // boardwalk that follows the road, with benches, lamps, banners, carts and board racks
  let n = 0
  for (let k = 3690; k < N + 165; k += 4) {
    const i = at(k), s = lim[i] + 2.9, [x, , z] = side(i, s), a = head[i]
    if (z < 222 || riverDist(x, z) < 12 || near(x, z) < lim[i] + 1.5 || P[i].y > 1) continue
    put('B', x, -.24, z, 3.2, .16, 3.9, n & 1 ? PLANK : '#cf9c6b', a); n++
    const [X, , Z] = side(i, s + 1.3), busy = k > N - 62 && k < N + 72 // the race fans stand here
    if (n % 6 === 1) { lamp(X, -.2, Z); put('B', X, 2.9, Z, 1.1, 1.5, .08, pick(COLORS), a) }
    else if (busy) continue
    else if (n % 6 === 2) { bench(X, -.2, Z, a - PI / 2); if (n % 12 === 2) person(X, .35, Z, a - PI / 2, pick(COLORS), 1) }
    else if (n % 18 === 4) cart(X, -.2, Z, a - PI / 2, pick(['ICE POPS', 'HOT DOGS']), pick(['#ff5c93', '#6aa5ff', '#ff8a3c']))
    else if (n % 6 === 4) { const f = frame(X, -.28, Z, a); for (const q of [-1.5, 1.5]) f('C', 0, .6, q, .14, 1.2, .14, WOOD); f('B', 0, 1.15, 0, .14, .12, 3.2, WOOD); for (let j = 0; j < 4; j++) f('S', .15, 1.35, -1.2 + j * .8, .16, 2.7, .6, pick(COLORS), 0, 0, .22) }
    else if (n % 6 === 5) { flowers(X, -.28, Z, a, 2.6); bin(X + Math.sin(a) * 2.2, -.28, Z + Math.cos(a) * 2.2) }
    else if (n % 6 === 0) for (let j = 0; j < 2; j++) person(X + rnd(-.5, .5), -.24, Z + j * 1.1 - .5, rnd(0, TAU))
  }
  // snack bars and rental huts
  for (const [x, word, col] of [[-236, 'SURF RENTALS', '#2fd0c0'], [-128, 'SNACK SHACK', '#ff8a3c'], [-12, 'SPLASH CLUB', '#6aa5ff'], [78, 'ICE POPS', '#ff5c93']]) {
    const z = 246; spots.push([x, z, 8]); const f = frame(x, -.28, z)
    f('B', 0, .15, 0, 9.6, .3, 7, PLANK); f('B', 0, 1.9, 1, 8, 3.2, 4, '#fff1e0'); f('R', 0, 4.2, .4, 2.2, 9.4, 6, col, 0, 0, PI / 2); f('B', 0, 2.1, -1.04, 6, 1.4, .1, INK); f('B', 0, 1.3, -1.3, 6.4, .14, .6, WOOD)
    for (let k = 0; k < 8; k++) f('B', -3.5 + k, 3.15, -1.6, 1, .1, 1.4, k & 1 ? WHITE : col, 0, -.35)
    for (const q of [-4.2, 4.2]) f('C', q, 1.6, -2.2, .2, 3, .2, WHITE)
    sign(word, x, 6, z - 1, PI, 7, 1.8); sign(word, x - 4.9, 3.4, z + .5, -PI / 2, 4.6, 1.3)
    for (let k = 0; k < 4; k++) person(x - 2.4 + k * 1.2 + rnd(-.2, .2), 0, z - 2.4 - (k & 1) * .7, 0)
    for (let k = 0; k < 3; k++) f('S', 4.8 + k * .5, 1.3, -.5 + k, .18, 2.6, .65, pick(COLORS), 0, 0, -.2)
  }
  // lifeguard chairs
  for (const x of [-270, -180, -88, 30]) { const f = frame(x, -.28, 251.5); for (const a of [-1, 1]) for (const b of [-1, 1]) bar([x + a * 1.2, -.3, 251.5 + b * 1.2], [x + a * .7, 2.9, 251.5 + b * .7], .18, WHITE); f('B', 0, 2.95, 0, 1.9, .18, 1.9, RED); f('B', 0, 3.6, -.85, 1.9, 1.1, .14, RED); person(x, 2.95, 251.4, 0, RED, 1); f('K', 0, 5.3, 0, 2.8, .9, 2.8, WHITE); f('C', -.85, 4, -.85, .1, 2.2, .1, WHITE); f('C', 1.3, 3.3, 1, .12, 6.6, .12, WHITE); f('B', 1.95, 6.1, 1, 1.3, .8, .06, RED); f('T', 0, 1.7, 1.15, 1, 1, 1, RED) }
  // volleyball courts, mid game
  const balls = []
  for (const [n2, x] of [[0, -207], [1, -52], [2, 52]]) {
    const z = 246.5, f = frame(x, -.27, z); spots.push([x, z, 8])
    for (const q of [-4.5, 4.5]) { f('B', 0, 0, q, 14, .04, .16, '#6aa5ff'); f('C', 0, 1.3, q * 1.08, .2, 2.7, .2, INK) }
    for (const q of [-7, 7]) f('B', q, 0, 0, .16, .04, 9, '#6aa5ff')
    for (const y of [1.55, 2.5]) f('B', 0, y, 0, .06, .12, 9.6, WHITE); for (let q = -4.5; q <= 4.5; q += .9) f('B', 0, 2, q, .04, 1, .05, WHITE)
    for (const [dx, dz] of [[-4.8, -2], [-2, 2.4], [2.2, -2.3], [4.6, 1.8]]) person(x + dx, -.27, z + dz, dx < 0 ? PI / 2 : -PI / 2, dx < 0 ? '#ff5c93' : '#ffc928', Math.random() < .7 ? 3 : 0)
    if (n2 === 1) balls.push({ o: moving(() => { put('S', 0, 0, 0, .55, .55, .55, WHITE); put('T', 0, 0, 0, .75, .75, .5, '#ffc928') }, x, 3, z), x, z, p: n2 * 1.7 })
  }
  // towels with people, sandcastles, kids with buckets, beach balls, surfboards on the sand, grass
  const beachOk = (x, z, r) => riverDist(x, z) > 12 && near(x, z) > 18 && spots.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2] + r)
  const spot = (lo = 241, hi = 253, r = 1) => { for (let k = 0; k < 40; k++) { const x = rnd(-390, 110), z = rnd(lo, hi); if (beachOk(x, z, r)) return [x, z] } return [-390, 253] }
  for (let k = 0; k < 80; k++) { const [x, z] = spot(), a = rnd(-.6, .6) + PI * (k & 1), c = pick(COLORS), f = frame(x, -.27, z, a); f('B', 0, 0, 0, 1.3, .06, 2.4, c); f('B', 0, .012, .5, 1.32, .06, .3, WHITE); if (k % 3 < 2) person(x, -.24, z, a, pick(COLORS), k % 3 ? 2 : 1) }
  for (let k = 0; k < 14; k++) { const [x, z] = spot(249, 254), f = frame(x, -.28, z, rnd(0, 6)), c = '#f2c67e'; f('B', 0, .25, 0, 1.6, .55, 1.6, c); for (const a of [-.8, .8]) for (const b of [-.8, .8]) { f('C', a, .45, b, .5, .9, .5, c); f('K', a, 1.1, b, .65, .45, .65, '#e6b265') } f('C', 0, .9, 0, .75, .9, .75, c); f('K', 0, 1.65, 0, .9, .65, .9, '#e6b265'); f('B', .25, 2.2, 0, .45, .28, .04, pick(COLORS)); f('C', 0, 2, 0, .06, .7, .06, INK); person(x + 1.8, -.28, z, -PI / 2, pick(COLORS), 1, .7); f('C', -1.5, .22, .5, .42, .42, .42, pick(COLORS)) }
  for (let k = 0; k < 26; k++) { const [x, z] = spot(); put('S', x, .1, z, .8, .8, .8, pick(COLORS)) }
  for (let k = 0; k < 30; k++) { const [x, z] = spot(), c = pick(COLORS), a = rnd(0, 6), kayak = k % 3 === 0; put('S', x, -.15, z, kayak ? .9 : .7, kayak ? .55 : .18, kayak ? 3.8 : 2.7, c, a); if (kayak) put('S', x, .1, z, .5, .2, 1, INK, a); else put('B', x, -.05, z, .1, .04, 2.3, WHITE, a) }
  for (let k = 0; k < 190; k++) { const [x, z] = spot(236.5, 242, .5); for (let j = 0; j < 4; j++) put('K', x + rnd(-.6, .6), .05, z + rnd(-.6, .6), .22, rnd(.6, 1), .22, pick(['#8fbf5a', '#a9c96a', '#c9cf7a']), 0, rnd(-.3, .3), rnd(-.3, .3)) }
  // docks with moored boats
  for (const x of [-252, -150, -68, 14]) {
    for (let z = 253; z < 274; z += 1.3) put('B', x, -.02, z, 3, .18, 1.15, z % 2.6 < 1.3 ? PLANK : '#cf9c6b'); for (let z = 256; z <= 274; z += 6) for (const q of [-1.6, 1.6]) put('C', x + q, .1, z, .35, 1.5, .35, WOOD)
    for (const [q, z] of [[-3.6, 263], [3.6, 269]]) { const c = pick(COLORS), f = frame(x + q, -.4, z, rnd(-.15, .15)); f('B', 0, .45, 0, 2, .7, 4.4, c); f('R', 0, .45, 2.75, 2.3, .7, 1.5, c); f('B', 0, .85, -.2, 1.6, .15, 3.4, WHITE); f('B', 0, 1.2, -.9, 1.2, .6, 1, '#33507a') }
    person(x + .7, .07, 271, rnd(-.4, .4), pick(COLORS), 1); bar([x + .9, .8, 271.4], [x + 1.6, 2.2, 274.5], .06, INK)
  }
  // swimmers and paddleboarders (two groups that bob out of step), buoys
  const bob = [0].map(g => moving(() => {
    for (let k = 0; k < 40; k++) { const x = rnd(-330, 100), z = rnd(257.5, 270); if (riverDist(x, z) < 12) continue; const skin = pick(SKIN), f = frame(x, -.4, z, rnd(0, TAU)); f('S', 0, .28, 0, .5, .5, .5, skin); f('S', 0, .48, -.05, .52, .25, .52, pick(COLORS)); for (const q of [-1, 1]) f('B', q * .5, .08, .25, .14, .14, .8, skin, q * .7); if (k % 3 === 0) f('T', 0, .08, 0, 1.6, 1.6, 1.3, pick(COLORS), 0, PI / 2) }
    for (let k = 0; k < 16; k++) { const x = -330 + k * 28 + g + rnd(-6, 6), z = rnd(275, 292); if (near(x, z) < 20) continue; const a = rnd(0, TAU), f = frame(x, -.34, z, a); f('S', 0, .05, 0, 1, .25, 3.6, pick(COLORS)); person(x, -.2, z, a + PI / 2); f('C', .75, 1.2, 0, .08, 2.6, .08, WOOD, 0, 0, -.2); f('B', 1.02, -.02, 0, .3, .6, .08, WOOD, 0, 0, -.2) }
  }, 0, 0, 0))
  for (let x = -380; x < 120; x += 9) if (near(x, 298) > 20) { put('S', x, -.2, 298, 1, 1.1, 1, x / 9 & 1 ? RED : WHITE); put('C', x + 4.5, -.34, 298, .25, .15, .25, '#ffc928') }

  // ================= PIER =================
  const deck = 2.2
  // game booths on the deck, facing out at the riders
  const booth = (x, z, a, word, col) => { const f = frame(x, deck, z, a); f('B', 0, .6, 1.2, 4.2, 1.2, .3, col); f('B', 0, 1.27, 1.25, 4.4, .14, .7, WOOD); f('B', 0, 1.7, -1.1, 4.2, 3.4, .25, '#fff1e0'); for (const q of [-2, 2]) for (const r of [-1.1, 1.3]) f('C', q, 1.7, r, .18, 3.4, .18, WHITE); for (let k = 0; k < 8; k++) f('B', -1.93 + k * .55, 3.55, .25, .55, .14, 3.2, k & 1 ? WHITE : col, 0, .16); for (let k = 0; k < 8; k++) f('K', -1.93 + k * .55, 3.1, 1.85, .55, .4, .2, k & 1 ? WHITE : col, 0, PI); for (let k = 0; k < 9; k++) f('I', -1.6 + k % 5 * .8, 2 + (k / 5 | 0) * .75, -.85, .6, .6, .5, pick(COLORS)); sign(word, x + Math.sin(a) * 1.5, deck + 4.4, z + Math.cos(a) * 1.5, a, 4.2, 1.1); person(x - Math.sin(a) * .2, deck, z - Math.cos(a) * .2, a, WHITE) }
  ;['RING TOSS', 'DUCK PLUCK', 'BALLOON BOP', 'WHACK A CLAM'].forEach((t, k) => booth(221.5, 293.5 + k * 6.6, -PI / 2, t, pick(COLORS)))
  booth(243, 344, 0, 'SPOKE JUICE', '#9ade3c')
  // edge railing, fishers, gulls, benches, people
  const edge = (x0, z0, x1, z1, out) => { const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(x1 - x0, z1 - z0), n2 = Math.round(L / 3.5); for (let k = 0; k <= n2; k++) { const x = x0 + (x1 - x0) * k / n2, z = z0 + (z1 - z0) * k / n2; put('C', x, deck + .6, z, .16, 1.2, .16, WHITE); if (k % 6 === 3) lamp(x, deck, z) } for (const y of [.7, 1.2]) put('B', (x0 + x1) / 2, deck + y, (z0 + z1) / 2, .12, .1, L, y > 1 ? '#ff5c93' : WHITE, a)
    for (let k = 1; k < n2; k += 3) { const x = x0 + (x1 - x0) * k / n2 - Math.sin(out) * .8, z = z0 + (z1 - z0) * k / n2 - Math.cos(out) * .8, what = k % 9; if (what === 1) { person(x, deck, z, out); bar([x + Math.sin(out) * .3, deck + 1.1, z + Math.cos(out) * .3], [x + Math.sin(out) * 3, deck + 2.6, z + Math.cos(out) * 3], .06, INK) } else if (what === 4) gull(frame(x + Math.sin(out) * .8, deck + 1.45, z + Math.cos(out) * .8, rnd(0, 6)), 0, 0, 0); else { bench(x - Math.sin(out), deck, z - Math.cos(out), out); person(x - Math.sin(out), deck + .45, z - Math.cos(out), out, pick(COLORS), 1) } } }
  edge(218.4, 263.4, 218.4, 346.6, -PI / 2); edge(263.6, 263.4, 263.6, 346.6, PI / 2); edge(218.4, 346.6, 263.6, 346.6, 0); edge(218.4, 263.4, 263.6, 263.4, PI)
  for (let k = 0; k < 75; k++) { const x = rnd(220, 262), z = rnd(265, 344); if (Math.hypot(x - 233, z - 281) < 9 || x > 247 && x < 260 && z < 310 || x < 225 && z > 289 && z < 317 || Math.hypot(x - 231, z - 336) < 9 || Math.hypot(x - 255, z - 336) < 6) continue; person(x, deck, z, rnd(0, TAU), pick(COLORS), 0, Math.random() < .2 ? .7 : 1); if (k % 9 === 0) { put('C', x + .4, deck + 2.1, z, .03, 1.4, .03, INK); put('S', x + .4, deck + 3.1, z, .7, .85, .7, pick(COLORS)) } }
  for (const [x, z] of [[226, 267], [245, 267], [247, 312], [236, 312], [260, 320], [222, 320]]) { bin(x, deck, z) } flowers(241, deck, 310, PI / 2, 5); flowers(241, deck, 266, PI / 2, 5); cart(244, deck, 298, -PI / 2, 'HOT DOGS', '#ff5c93'); cart(241, deck, 290, -PI / 2, 'ICE POPS', '#6aa5ff')
  // chair swing ride
  const SX = 231, SZ = 336
  put('C', SX, deck + .25, SZ, 9, .5, 9, '#2fd0c0'); put('C', SX, deck + 6, SZ, 1.3, 11.5, 1.3, WHITE)
  const swing = moving(() => { for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, c = pick(COLORS), x = Math.cos(a), z = Math.sin(a); bar([x * 4.6, 0, z * 4.6], [x * 7.6, -6.2, z * 7.6], .07, INK); put('B', x * 7.7, -6.3, z * 7.7, .9, .18, .9, c, -a); person(x * 7.7, -6.35, z * 7.7, -a, c, 1, .85); put('B', x * 2.6, -.1, z * 2.6, 5, .15, .25, WHITE, -a) } put('C', 0, .2, 0, 10.4, .6, 10.4, '#ff5c93'); put('K', 0, 1.8, 0, 11, 2.8, 11, '#ffc928'); put('S', 0, 3.4, 0, 1.1, 1.1, 1.1, RED) }, SX, deck + 11.3, SZ, 0, true)
  // drop tower
  const DX = 255.5, DZ = 336
  put('B', DX, deck + 20, DZ, 2.2, 40, 2.2, '#6aa5ff'); for (let y = 4; y < 40; y += 4) put('B', DX, deck + y, DZ, 2.4, .5, 2.4, WHITE); put('S', DX, deck + 41.4, DZ, 3.2, 3.2, 3.2, RED); put('C', DX, deck + .3, DZ, 7, .6, 7, '#ffc928'); sign('GIANT DROP', DX - 1.3, deck + 37, DZ, -PI / 2, 6, 1.6); sign('GIANT DROP', DX, deck + 37, DZ - 1.3, PI, 6, 1.6)
  const drop = moving(() => { for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, x = Math.cos(a) * 2.5, z = Math.sin(a) * 2.5, ry = Math.atan2(x, z); put('B', x, 0, z, 1.4, .3, 1.1, RED, ry); put('B', x * .72, .9, z * .72, 1.4, 1.8, .25, '#ff5c93', ry); person(x, 0, z, ry, pick(COLORS), 1) } put('C', 0, 1.9, 0, 5, .35, 5, '#ffc928') }, DX, deck + 3, DZ, 0, true)

  // ---------- roller coaster, out over the lake and twice over the road
  const course = new THREE.CatmullRomCurve3([[302, 4, 262], [302, 4, 292], [303, 7, 325], [301, 26, 366], [286, 15, 391], [252, 5, 404], [222, 16, 400], [197, 8, 392], [176, 15, 362], [173, 23, 320], [190, 17, 294], [228, 20, 297], [262, 16, 290], [292, 19, 278], [318, 12, 262], [316, 6, 244], [304, 4, 248]].map(p => V(...p)), true, 'centripetal')
  course.arcLengthDivisions = 1000
  const L = course.getLength(), M = 700, track = course.getSpacedPoints(M).slice(0, M), step = L / M
  const lat = track.map((_, i) => { const t = track[(i + 1) % M].clone().sub(track[(i + M - 1) % M]); return V(t.z, 0, -t.x).normalize() })
  const rails = []; for (const [o, y, r, col] of [[-.75, 0, .17, RED], [.75, 0, .17, RED], [0, -.6, .3, '#ffc928']]) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(track.filter((_, i) => i % 2 === 0).map((p, i) => V(p.x + lat[i * 2].x * o, p.y + y, p.z + lat[i * 2].z * o)), true), 300, r, 5, true); rails.push(mesh(g, mat(col), 0, 0, 0, scene, true)) }
  track.forEach((p, i) => { if (i % 4 === 0) put('B', p.x, p.y - .2, p.z, 1.7, .15, .35, WHITE, Math.atan2(-lat[i].z, lat[i].x)) })
  let last = -9
  for (let i = 0; i < M; i++) { const p = track[i]; if (i - last < 13 || near(p.x, p.z) < 12.5 || p.x > 215 && p.x < 267 && p.z > 259 && p.z < 350) continue; last = i; const base = -2; put('C', p.x, (p.y + base) / 2 - .4, p.z, .5, p.y - base, .5, WHITE); if (p.y > 9) for (const s of [-1, 1]) bar([p.x + lat[i].x * s * p.y * .16, base, p.z + lat[i].z * s * p.y * .16], [p.x, p.y * .75, p.z], .25, WHITE) }
  // station
  put('B', 298.6, 2.9, 277, 4.6, .4, 26, PLANK); for (const z of [265, 273, 281, 289]) for (const x of [296.6, 305.6]) { put('C', x, 3.5, z, .35, 9, .35, WHITE); put('C', x, -.8, z, .7, 3, .7, WOOD) }
  for (let k = 0; k < 12; k++) put('B', 301.1, 8.2, 265 + k * 2.2, 10.4, .3, 2.2, k & 1 ? WHITE : '#ff5c93'); sign('TIDAL TWISTER', 295.7, 9.6, 277, -PI / 2, 12, 2.6)
  for (let k = 0; k < 7; k++) person(297.6 + rnd(-.6, .6), 3.1, 266 + k * 3, PI / 2)
  const train = [0, 1, 2, 3].map(k => moving(() => { const c = k ? '#6aa5ff' : '#ff5c93'; put('B', 0, .55, 0, 1.8, .8, 2.5, c); put('B', 0, .35, 0, 1.86, .2, 2.55, '#ffc928'); if (!k) put('S', 0, .6, 1.3, 1.7, .9, 1.2, c); for (const z of [-.5, .6]) for (const x of [-.45, .45]) { const skin = pick(SKIN); put('P', x, 1.15, z, .8, .5, .7, pick(COLORS)); put('S', x, 1.66, z, .42, .42, .42, skin); put('B', x + Math.sign(x) * .25, 1.8, z, .12, .6, .12, skin, 0, 0, -Math.sign(x) * .4) } }, 0, 0, 0))
  // where the front car is at each tick: slow on the lift hill, fast after the drops
  const when = [0]; for (let i = 1; i <= M; i++) { const y = track[i % M].y, climbing = i * step < course.getLength() * .2; when.push(when[i - 1] + step / (climbing ? 7 : clamp(Math.sqrt(16 * Math.max(0, 29 - y)), 9, 21))) }
  const lap = when[M], TICK = 20, dist = new Float32Array(Math.ceil(lap * TICK) + 2); for (let j = 0, i = 0; j < dist.length; j++) { while (i < M - 1 && when[i + 1] < j / TICK) i++; dist[j] = (i + (j / TICK - when[i]) / (when[i + 1] - when[i])) * step }
  const ahead = new THREE.Vector3(), onRail = (s, out) => { const u = ((s / step) % M + M) % M, i = u | 0; return out.lerpVectors(track[i], track[(i + 1) % M], u - i) }

  // ---------- festival poles beside the pier road, flags strung between them and overhead
  const flag = (a, b, sag, m) => { let p = a; for (let k = 1; k <= m; k++) { const u = k / m, q = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]; bar(p, q, .05, INK); put('K', (p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - .32, (p[2] + q[2]) / 2, .5, .6, .08, COLORS[(k + (a[0] | 0)) & 7], Math.atan2(q[0] - p[0], q[2] - p[2]) + PI / 2, PI); p = q } }
  const overhead = i => !P.some((q, j) => q.y > P[i].y + 4 && q.y < P[i].y + 15 && Math.hypot(q.x - P[i].x, q.z - P[i].z) < 15 && Math.abs(((j - i) % N + N * 1.5) % N - N / 2) > 40)
  for (const s of [-1, 1]) { let prev = null; for (let i = 196; i <= 600; i += 14) { const [x, , z] = side(i, s * (lim[i] + 1.5)), y = P[i].y; if (i > 318 && i < 362 || near(x, z) < lim[i] + .9) { prev = null; continue } const base = x > 218 && x < 264 && z > 263 && z < 347 ? deck : -1.5, top = [x, y + 5, z]
    put('C', x, (base + y + 5) / 2, z, .22, y + 5 - base, .22, WHITE); put('S', x, y + 5.2, z, .55, .55, .55, '#fff3c4'); if (prev) flag(prev, top, .9, 8); prev = top; if ((i - 196) % 28 === 0) put('B', x, y + 3.6, z, 1.2, 1.9, .08, pick(COLORS), head[i]) } }
  const strung = (i, col) => { const y = P[i].y, a = side(i, -lim[i] - 1.5), b = side(i, lim[i] + 1.5); if (!overhead(i) || Math.min(near(a[0], a[2]), near(b[0], b[2])) < lim[i] + .9) return; for (const p of [a, b]) { put('C', p[0], (y + 10.4 - 1.5) / 2, p[2], .3, y + 11.9, .3, col); put('S', p[0], y + 10.6, p[2], .7, .7, .7, '#ffc928') } flag([a[0], y + 10.4, a[2]], [b[0], y + 10.4, b[2]], .9, 16) }
  for (const i of [228, 262, 296, 392, 444, 486, 530, 566]) strung(i, WHITE)

  // gulls wheeling, jet skis, a pirate ship
  const flocks = [[241, 30, 300, 24], [-90, 17, 252, 17]].map(([x, y, z, r], n2) => moving(() => { for (let k = 0; k < 7; k++) { const a = k / 7 * TAU + rnd(-.3, .3), q = r + rnd(-5, 5), f = frame(Math.cos(a) * q, rnd(-3, 3), Math.sin(a) * q, -a); gull(f, 0, 0, 0); for (const s of [-1, 1]) f('B', s * .75, .15, 0, 1.3, .06, .4, n2 ? WHITE : '#dfe8ee', 0, 0, s * .28) } }, x, y, z))
  const skis = [[110, 330, 32, '#ff8a3c'], [358, 315, 26, '#9ade3c']].map(([x, z, r, c]) => ({ x, z, r, o: moving(() => { put('S', 0, .4, 0, 1.3, .8, 3.2, c); put('B', 0, .8, -.3, .6, .4, 1.6, INK); person(0, .7, -.3, 0, pick(COLORS), 1); put('B', 0, 1.3, .65, 1, .1, .1, INK); for (let k = 1; k < 6; k++) put('S', rnd(-.3, .3) * k, .1, -1.2 - k * 1.3, 1.2 - k * .12, .4, 1.6, WHITE) }, x, -.4, z) }))
  const ship = moving(() => { put('B', 0, 1.6, 0, 6, 3, 14, '#8a5a4a'); put('R', 0, 1.6, 8.6, 6.9, 3, 3.6, '#8a5a4a'); put('B', 0, 3.2, 0, 6.3, .4, 14.2, '#ffc928'); put('B', 0, 4.4, -5.4, 5.6, 2.4, 3.6, '#a8704e'); for (const [z, h] of [[-1, 17], [4.5, 13]]) { put('C', 0, 3 + h / 2, z, .45, h, .45, WOOD); for (let k = 0; k < 2; k++) put('B', 0, 3 + h * (.38 + k * .36), z + .35, 8 - k * 2.4, h * .3, .18, k ? RED : WHITE) } put('B', 1.1, 20.6, -1, 2.2, 1.3, .1, INK); for (const s of [-1, 1]) for (let z = -4; z <= 4; z += 2.7) put('C', s * 3.05, 1.8, z, .8, .3, .8, INK, 0, 0, PI / 2); for (let k = 0; k < 4; k++) person(rnd(-2, 2), 3.4, rnd(-2, 5), rnd(0, TAU), pick([RED, INK, WHITE])) }, 0, -.6, 0, 0, true)

  // ================= PARKS =================
  // ball field
  { const X = -228, Z = 12, fence = []; uproot(X, Z - 6, 36)
    for (let k = 0; k <= 26; k++) { const a = -2.36 + k / 26 * 1.58, p = [X + Math.cos(a) * 47, 0, Z + 26 + Math.sin(a) * 47]; put('C', p[0], .8, p[2], .2, 2.3, .2, INK); if (fence.length) { const q = fence.at(-1); for (const y of [.5, 1.7]) bar([q[0], y, q[2]], [p[0], y, p[2]], .14, y > 1 ? '#ffc928' : '#3f9d72') } fence.push(p) }
    for (const s of [-1, 1]) { const x = X + s * 24, z = Z + 22, a = s > 0 ? -PI * .75 : PI * .75, f = frame(x, -.35, z, a); for (let r = 0; r < 4; r++) { f('B', 0, .35 + r * .5, -r * .9, 11, .7 + r, .9, r & 1 ? '#c9d2da' : '#eef2f5'); for (let k = 0; k < 8; k++) if (Math.random() < .7) { const lx = -4.9 + k * 1.4, c = Math.cos(a), q = Math.sin(a), lz = -r * .9; person(x + lx * c + lz * q, -.35 + .7 + r * 1, z - lx * q + lz * c, a, pick(COLORS), 1) } } }
    for (const q of [-4, 4]) put('C', X + q, 3, Z - 25, .4, 7, .4, INK); sign('HOME 3 GUEST 2', X, 7, Z - 25, 0, 12, 3.4); sign('TINY SLUGGERS', X, 9.6, Z - 25, 0, 8, 1.8)
    for (const [dx, dz, a, c] of [[0, 11, 0, 0], [0, 26, PI, 0], [12, 9, -.8, 0], [-12, 9, .8, 0], [6, 0, 0, 0], [-6, 0, 0, 0], [0, -15, 0, 0], [-20, -8, .5, 0], [20, -8, -.5, 0], [1.2, 23.5, PI, 1], [13, 12, 2, 1]]) person(X + dx, -.35, Z + dz, a, c ? '#ff5c93' : '#6aa5ff')
    bar([X + 1.3, 1, Z + 23.3], [X + 2.2, 1.9, Z + 24.2], .16, WOOD) }
  const pitch = moving(() => put('S', 0, 0, 0, .45, .45, .45, WHITE), -228, 1, 23)
  // tennis
  for (let i = 0; i < 4; i++) { const x = -103 + i * 17; for (const q of [-6, 6]) put('C', x + q, .35, 185, .16, 1.4, .16, INK); put('B', x, .85, 185, 12, .14, .08, WHITE); put('B', x, .35, 185, 12, .7, .03, '#5b6180'); for (const [dz, a] of [[-9.5, 0], [9.5, PI]]) { const dx = rnd(-3, 3); person(x + dx, -.35, 185 + dz, a, pick([WHITE, '#9ade3c', '#ff5c93'])); bar([x + dx + .5, .7, 185 + dz], [x + dx + 1.1, 1.3, 185 + dz], .08, INK); put('T', x + dx + 1.3, 1.55, 185 + dz, .8, .9, .4, RED) } }
  { const c = [[-114, 168.5], [-40, 168.5], [-40, 202], [-114, 202], [-114, 168.5]]; for (let s = 0; s < 4; s++) { const [a, b] = [c[s], c[s + 1]], m = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4.6); for (let k = 0; k <= m; k++) put('C', a[0] + (b[0] - a[0]) * k / m, 1.2, a[1] + (b[1] - a[1]) * k / m, .14, 3.1, .14, '#3f9d72'); for (const y of [.5, 1.6, 2.7]) bar([a[0], y, a[1]], [b[0], y, b[1]], .07, '#3f9d72') } }
  const rally = moving(() => put('S', 0, 0, 0, .4, .4, .4, '#e6ff3c'), -86, 1.4, 185)
  // fountain plaza: benches, flower beds, strollers
  for (let k = 0; k < 14; k++) { const a = k / 14 * TAU, x = -20 + Math.cos(a) * 17.5, z = 182 + Math.sin(a) * 17.5, f = Math.atan2(-20 - x, 182 - z); if (near(x, z) < 16) continue; if (k & 1) { bench(x, -.35, z, f); person(x, .1, z, f, pick(COLORS), 1) } else flowers(x, -.35, z, f + PI / 2, 3.4) }
  // benches, flowers and dog walkers along the painted paths
  const dog = (x, z, a) => { const f = frame(x, -.35, z, a), c = pick(['#c98a66', '#f7f2ea', '#5b4a44', '#e0b080']); f('P', 0, .55, 0, .7, .65, .7, c, 0, PI / 2); f('S', 0, .9, .52, .4, .4, .45, c); f('B', 0, .84, .76, .18, .16, .22, INK); for (const q of [-.14, .14]) { for (const r of [-.3, .3]) f('B', q, .22, r, .1, .45, .1, c); f('K', q, 1.15, .48, .15, .25, .15, c) } f('B', 0, .85, -.52, .08, .45, .08, c, 0, -.7) }
  const walker = (x, z, a) => { person(x, -.35, z, a); const X = x + Math.sin(a) * 1.8 + Math.cos(a) * .7, Z = z + Math.cos(a) * 1.8 - Math.sin(a) * .7; dog(X, Z, a); bar([x + Math.cos(a) * .4, .65, z - Math.sin(a) * .4], [X + Math.sin(a) * .3, .4, Z + Math.cos(a) * .3], .04, RED) }
  for (const l of [[[-150, 205], [-60, 180], [20, 185], [90, 205]], [[-270, 30], [-230, 60], [-180, 20], [-150, 60]], [[-260, 185], [-180, 180], [-120, 200]]]) { let p = l[0], k = 0; for (let s = 1; s < l.length; s++) { const c = [l[s - 1][0], l[s][1]], q = l[s]; for (const u of [.25, .7]) { const x = (1 - u) ** 2 * p[0] + 2 * u * (1 - u) * c[0] + u * u * q[0], z = (1 - u) ** 2 * p[1] + 2 * u * (1 - u) * c[1] + u * u * q[1]; k++; if (near(x, z) < 17 || riverDist(x, z) < 13 || Math.hypot(x + 20, z - 182) < 20 || x > -116 && x < -38 && z > 166) continue; if (k % 3 === 0) walker(x, z, rnd(0, TAU)); else { bench(x, -.35, z + 3.4, PI); if (k % 3 === 1) person(x, .1, z + 3.4, PI, pick(COLORS), 1); lamp(x + 2.4, -.35, z + 3.2); flowers(x - 3.4, -.35, z + 3.2, PI / 2, 2.4) } } p = q } }
  // duck pond with a bridge
  const [qx, qz] = land(-152, 2, 13)
  put('D', qx, -.33, qz, 23, .08, 23, '#2ba9c4'); put('D', qx, -.34, qz, 26, .07, 26, '#e3d6cc'); for (let k = 0; k < 34; k++) { const a = k / 34 * TAU; rock(qx + Math.cos(a) * 12, -.35, qz + Math.sin(a) * 12, rnd(.6, 1.2)) }
  for (let k = -9; k <= 9; k++) { const y = 2.3 * (1 - (k / 9.5) ** 2); put('B', qx + k * 1.4, y - .1, qz, 1.45, .25, 3, k & 1 ? RED : '#d9604a', 0, 0, -k / 9.5 * .33); if (k % 3 === 0) for (const s of [-1.4, 1.4]) { put('C', qx + k * 1.4, y + .55, qz + s, .16, 1.2, .16, RED); if (k < 9) bar([qx + k * 1.4, y + 1.1, qz + s], [qx + (k + 3) * 1.4, 2.3 * (1 - ((k + 3) / 9.5) ** 2) + 1.1, qz + s], .14, RED) } }
  person(qx - 1.4, 2.2, qz, 0); person(qx + .6, 2.2, qz + .3, 0, '#ffc928', 0, .7); for (let k = 0; k < 16; k++) { const a = rnd(0, TAU), r = rnd(3, 10); if (Math.abs(Math.sin(a) * r) > 2.5) { put('C', qx + Math.cos(a) * r, -.27, qz + Math.sin(a) * r, 1.3, .06, 1.3, '#4fae6a'); if (k & 1) put('I', qx + Math.cos(a) * r, -.1, qz + Math.sin(a) * r, .4, .35, .4, '#ff9db8') } }
  const ducks = moving(() => { for (let k = 0; k < 7; k++) { const a = k * .9 + rnd(0, .3), r = k % 2 ? 8.6 : 6.4, f = frame(Math.cos(a) * r, 0, Math.sin(a) * r, -a), c = k % 3 ? '#ffd83c' : WHITE; f('S', 0, .2, 0, .8, .55, 1.1, c); f('S', 0, .65, .4, .45, .45, .45, c); f('K', 0, .62, .72, .2, .35, .2, '#ff8a3c', 0, PI / 2); f('K', 0, .35, -.6, .3, .45, .3, c, 0, -1) } }, qx, -.35, qz)
  sign('DUCK PLUCK', qx, 1.8, qz + 14.5, 0, 4, 1.1); put('C', qx, .6, qz + 14.4, .2, 2, .2, WOOD)
  // gazebo
  { const [x, z] = land(-150, 160, 7); put('D', x, -.15, z, 11, .5, 11, '#e6cfc2'); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; put('C', x + Math.cos(a) * 4.6, 1.8, z + Math.sin(a) * 4.6, .35, 3.6, .35, WHITE); if (k) bar([x + Math.cos(a) * 4.6, 1.1, z + Math.sin(a) * 4.6], [x + Math.cos(a + TAU / 6) * 4.6, 1.1, z + Math.sin(a + TAU / 6) * 4.6], .14, WHITE) } put('K', x, 5, z, 12, 2.8, 12, '#ff5c93'); put('K', x, 6.6, z, 4, 1.8, 4, WHITE); put('S', x, 7.6, z, .7, .7, .7, '#ffc928'); for (let k = 0; k < 4; k++) person(x + rnd(-2.6, 2.6), .1, z + rnd(-2.6, 2.6), rnd(0, TAU), pick(COLORS), k & 1 ? 3 : 0) }
  // playground: slide, swings, climbing frame, seesaw
  const [gx, gz] = land(-245, 112, 11), swings = []
  { put('D', gx, -.33, gz, 24, .08, 24, '#f2c67e')
    for (const q of [-1, 1]) for (const r of [-1, 1]) put('C', gx - 6 + q, 1.4, gz - 3 + r, .25, 3.6, .25, '#6aa5ff'); put('B', gx - 6, 2.2, gz - 3, 2.4, .2, 2.4, WOOD); put('Y', gx - 6, 4, gz - 3, 3.6, 1.4, 3.6, RED); bar([gx - 4.8, 2.3, gz - 3], [gx - .8, -.1, gz - 3], 1.1, '#ffc928'); for (let k = 0; k < 6; k++) put('B', gx - 7.4, k * .4, gz - 3, .1, .1, 1.2, INK); person(gx - 3, 1.15, gz - 3, PI / 2, pick(COLORS), 1, .65)
    for (const q of [-4.2, 4.2]) for (const r of [-1.6, 1.6]) bar([gx + q, -.35, gz + 4 + r], [gx + q, 3.8, gz + 4], .25, RED); put('B', gx, 3.8, gz + 4, 8.6, .25, .25, RED)
    for (const q of [-2, 2]) swings.push(moving(() => { for (const s of [-.5, .5]) put('B', s, -1.55, 0, .06, 3.1, .06, INK); put('B', 0, -3.1, 0, 1.2, .12, .5, '#ffc928'); person(0, -3.15, 0, 0, pick(COLORS), 1, .7) }, gx + q, 3.75, gz + 4))
    for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) { put('C', gx + 3 + a * 1.4, 1, gz - 7 + b * 1.4, .12, 2.8, .12, '#9ade3c'); if (b < 2) put('B', gx + 3 + a * 1.4, 2.4, gz - 6.3 + b * 1.4, .1, .1, 1.4, '#ffc928'); if (a < 3) put('B', gx + 3.7 + a * 1.4, 2.4, gz - 7 + b * 1.4, 1.4, .1, .1, '#ffc928') } person(gx + 4.4, 2.4, gz - 6, 0, pick(COLORS), 3, .65)
    put('R', gx + 7, .1, gz + 8, 1, .5, 1, INK, 0, 0, PI / 2); put('B', gx + 7, .65, gz + 8, 5, .14, .5, '#b48aff', 0, 0, .14); person(gx + 4.9, .25, gz + 8, PI / 2, RED, 1, .65); person(gx + 9.1, .95, gz + 8, -PI / 2, '#2fd0c0', 1, .65)
    for (let k = 0; k < 5; k++) person(gx + rnd(-8, 8), -.3, gz + rnd(-9, 9), rnd(0, TAU), pick(COLORS), 0, .7) }
  // windmill
  const [mx, mz] = land(-327, 88, 6), ma = Math.atan2(-287 - mx, 40 - mz)
  { const f = frame(mx, -.35, mz, ma); put('C', mx, 4, mz, 6.4, 8.6, 6.4, '#fff1e0'); put('C', mx, 10, mz, 5, 4, 5, '#fff1e0'); put('K', mx, 13.8, mz, 7, 3.6, 7, RED); f('B', 0, 1.6, 3.15, 1.8, 3.2, .3, WOOD); f('B', 0, 7, 3.1, 1.2, 1.2, .3, '#33507a'); f('C', 0, 11.6, 3, 1.2, 2.4, 1.2, INK, 0, PI / 2) }
  const mill = moving(() => { for (let k = 0; k < 4; k++) { const a = k * PI / 2, s = Math.sin(a), c = Math.cos(a); put('B', -s * 5, c * 5, 0, .3, 10, .2, WOOD, 0, 0, a); put('B', -s * 6 + c, c * 6 + s, .05, 2, 7.6, .1, WHITE, 0, 0, a) } put('S', 0, 0, .3, 1.4, 1.4, 1.4, RED) }, mx + Math.sin(ma) * 4.3, 11.25, mz + Math.cos(ma) * 4.3, ma, true)
  // campsite in the pines
  const [fx, fz] = land(-326, 20, 11)
  for (let k = 0; k < 4; k++) { const a = k * 1.45 + .4, x = fx + Math.cos(a) * 7, z = fz + Math.sin(a) * 7, r = Math.atan2(fx - x, fz - z); put('R', x, .55, z, 3.6, 4, 2.6, pick(['#ff8a3c', '#2fd0c0', '#ff5c93', '#ffc928']), r, -PI / 2); put('B', x + Math.sin(r) * 2.02, .35, z + Math.cos(r) * 2.02, .9, 1.3, .06, INK, r) }
  for (let k = 0; k < 9; k++) rock(fx + Math.cos(k * .7) * 1.2, -.4, fz + Math.sin(k * .7) * 1.2, .5); for (const a of [0, 1.05, 2.1]) put('C', fx, -.1, fz, .35, 1.9, .35, WOOD, a, PI / 2)
  for (const a of [1, 3.2, 5.1]) { const x = fx + Math.cos(a) * 3.2, z = fz + Math.sin(a) * 3.2, r = Math.atan2(fx - x, fz - z); put('C', x, .05, z, .7, 2.4, .7, WOOD, r, 0, PI / 2); person(x, .25, z, r, pick(COLORS), 1) }
  const fire = moving(() => { put('K', 0, .7, 0, 1.1, 1.6, 1.1, '#ff5a1f'); put('K', .25, .55, .2, .6, 1.2, .6, '#ff8a3c'); put('K', -.15, .9, -.1, .5, 1.5, .5, '#ffc928') }, fx, -.2, fz)
  fire.material = new THREE.MeshBasicMaterial({ vertexColors: true })
  // hedge maze
  { const [x, z] = land(-322, 140, 11); for (let r = 0; r < 4; r++) { const h = 9.6 - r * 2.5; for (const [a, b, ww, dd, gap] of [[0, -h, h * 2, 1, 0], [0, h, h * 2, 1, 1], [-h, 0, 1, h * 2, 2], [h, 0, 1, h * 2, 3]]) if (gap !== r) put('B', x + a, .5, z + b, ww, 1.7, dd, GREEN[r & 1 ? 0 : 2]); else for (const s of [-1, 1]) put('B', x + a + (ww > dd ? s * (ww + 2.4) / 4 : 0), .5, z + b + (dd > ww ? s * (dd + 2.4) / 4 : 0), ww > dd ? (ww - 2.4) / 2 : ww, 1.7, dd > ww ? (dd - 2.4) / 2 : dd, GREEN[r & 1 ? 0 : 2]) } put('C', x, 1.5, z, .2, 3.8, .2, INK); put('B', x + .8, 3, z, 1.6, 1, .1, RED); person(x - 7, -.35, z - 8.3, PI / 2); person(x + 6, -.35, z + 3, 0) }
  // kites on strings
  const kites = [[-262, 58, 30], [-195, 168, 27], [-305, -30, 33]].map(([x, z, h], k) => { const [X, Z] = land(x, z, 2); person(X, -.35, Z, 0, pick(COLORS), 3); const c = COLORS[k % 7]
    return moving(() => { bar([0, 0, 0], [7, h, 4], .05, INK); put('B', 7, h, 4, 2.6, 2.6, .12, c, .5, 0, PI / 4); put('B', 7, h, 4, 1.3, 1.3, .16, WHITE, .5, 0, PI / 4); let p = [7, h - 1.8, 4]; for (let j = 1; j < 7; j++) { const q = [7 + Math.sin(j * 1.6) * .7 + j * .25, h - 1.8 - j * 1.1, 4 + j * .1]; bar(p, q, .05, INK); put('I', q[0], q[1], q[2], .7, .35, .25, COLORS[(j + k) % 7]); p = q } }, X, 1.2, Z) })
  // picnics
  for (let k = 0, m = 0; k < 500 && m < 34; k++) { const [x, z] = k & 1 ? [rnd(-345, -130), rnd(-70, 195)] : [rnd(-200, 60), rnd(130, 204)]; if (!free(x, z, 3)) continue; m++; spots.push([x, z, 3]); uproot(x, z, 2.5); const a = rnd(0, TAU), c = pick([RED, '#6aa5ff', '#ff5c93', '#3f9d72']), f = frame(x, -.34, z, a); f('B', 0, 0, 0, 3.2, .06, 3.2, c); for (const q of [-.8, .8]) { f('B', q, .012, 0, .5, .06, 3.22, WHITE); f('B', 0, .016, q, 3.22, .06, .5, WHITE) } f('B', .2, .3, .1, .8, .5, .6, WOOD); for (let j = 0; j < 2 + (m & 1); j++) { const b = j * 2.2 + 1; person(x + Math.sin(b) * 1.3, -.3, z + Math.cos(b) * 1.3, b + PI, pick(COLORS), 1) } if (m % 3 === 0) { f('C', -1.8, 1.3, -1.4, .12, 2.8, .12, WHITE); f('K', -1.8, 2.9, -1.4, 3.4, 1, 3.4, pick(COLORS)) } }
  // rocks
  for (let k = 0, m = 0; k < 900 && m < 70; k++) { const x = rnd(-380, 60), z = rnd(-80, 205); if (!free(x, z, 1.5)) continue; m++; rock(x, -.35, z, rnd(.8, 2.2)); rock(x + rnd(1, 2), -.35, z + rnd(-1, 1), rnd(.5, 1)) }

  // ---------- close beside the road through the parks: what the rider sees best
  const spare = (x, z, i) => near(x, z) > lim[i] + 1.6 && riverDist(x, z) > 10 && nearL(x, z) > 3 && spots.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2])
  const CHEER = ['GO GO GO!', 'YOU GOT THIS', 'PEDAL!!', 'HI MOM', 'FASTER!', 'WOOO!'], BRAND = ['ZOOM COLA', 'PUDDLE SOAP', 'NOODLE KING', 'SPOKE JUICE', 'MOSSY SOCKS']
  const truck = (x, z, i, s, word, col) => { const a = head[i], f = frame(x, -.35, z, a); spots.push([x, z, 5]); uproot(x, z, 6)
    f('B', 0, 1.9, -.6, 2.8, 2.6, 4.6, col); f('B', 0, 1.5, 2.5, 2.7, 1.8, 1.6, WHITE); f('B', 0, 2, 3.32, 2.4, .8, .1, '#33507a'); f('B', 0, 3.3, -.6, 3, .2, 4.8, WHITE); for (const q of [-1.3, 1.3]) for (const r of [-2, 2.3]) f('C', q, .55, r, 1.1, .4, 1.1, INK, 0, 0, PI / 2)
    f('B', -s * 1.42, 2.1, -.6, .08, 1.1, 3.4, INK); for (let k = 0; k < 6; k++) f('B', -s * 1.9, 2.9, -2 + k * .57, 1.1, .08, .57, k & 1 ? WHITE : RED, 0, 0, s * .3)
    sign(word, x, 4.4, z - .2, a + PI, 4.2, 1.2); sign(word, x - Math.cos(a) * s * 1.52, 1.1, z + Math.sin(a) * s * 1.52, a - s * PI / 2, 3.6, .9, false)
    for (let k = 0; k < 4; k++) { const lx = -s * 2.5, lz = .6 - k * 1.3; person(x + lx * Math.cos(a) + lz * Math.sin(a), -.35, z - lx * Math.sin(a) + lz * Math.cos(a), k ? a : a + s * PI / 2) } }
  for (const [i, s, t, c] of [[2560, -1, 'TACO WAGON', '#ff8a3c'], [2870, 1, 'WAFFLE BUS', '#b48aff'], [3372, 1, 'WAFFLE BUS', '#2fd0c0'], [3580, -1, 'TACO WAGON', '#ff5c93'], [3668, 1, 'HOT DOGS', '#ffc928']]) for (let k = 0; k < 12; k++) { const j = at(i + k * 9), S = P[j].y < .8 ? [s, -s].find(q => { const [x, , z] = side(j, q * (lim[j] + 6.5)); return spare(x, z, j) && near(x, z) > 14 && z < 205 }) : 0; if (S) { const [x, , z] = side(j, S * (lim[j] + 6.5)); truck(x, z, j, S, t, c); break } }
  let m = 0
  for (const [a, b] of [[2425, 2955], [3325, 3722]]) for (let i = a; i < b; i += 9, m++) for (const s of [-1, 1]) {
    if (inTunnel(i)) continue
    const q = lim[i] + 2.2 + (m % 3) * .5, [x, , z] = side(i, s * q), ry = head[i], y = P[i].y, face = ry + PI - s * .35, kind = (m + (s > 0 ? 3 : 0)) % 8
    if (!spare(x, z, i)) continue
    if (Math.abs(bend[i]) > .02 && s === Math.sign(bend[i]) && y < .8) { for (let j = 0; j < 4; j++) { const J = at(i + j * 2), [X, , Z] = side(J, s * (lim[J] + 1.9)); if (near(X, Z) > lim[J] + 1.3) for (let h = 0; h < 5; h++) put('T', X, .05 + h * .3, Z, 1.5, 1.5, 1.2, h & 1 ? WHITE : j & 1 ? RED : '#3d4258', 0, PI / 2) } continue }
    if (y > .8 || kind === 0) { put('C', x, (y + 4.6 - .35) / 2, z, .2, y + 5, .2, WHITE); put('B', x, y + 3.7, z, 1.3, 1.9, .1, pick(COLORS), ry); put('S', x, y + 4.8, z, .45, .45, .45, '#ffc928'); if (y > .8 && m % 3 === 0) { const [u, , w2] = side(i, s * (q + .9)); sign(pick(BRAND), u, y + 2, w2, face, 3.6, 1.05) }; continue }
    if (kind === 1) flowers(x, -.35, z, ry, 3.6)
    else if (kind === 2) { const [u, , w2] = side(i, s * (q + .9)); for (const o of [-1.4, 1.4]) put('C', u + Math.cos(face) * o, 1, w2 - Math.sin(face) * o, .16, 2.8, .16, INK); sign(pick(BRAND), u, 2.2, w2, face, 3.6, 1.05) }
    else if (kind === 3) { for (let j = 0; j < 3; j++) { const [X, , Z] = side(i + j * 2 - 2, s * q); person(X, -.35, Z, ry - s * PI / 2, pick(COLORS), 3) } const [X, , Z] = side(i, s * (q - .6)); put('B', X, 2.2, Z, .1, .9, .1, WOOD); sign(pick(CHEER), X, 2.7, Z, face, 2.6, .8) }
    else if (kind === 4) { const f = frame(x, -.35, z, ry); for (let j = 0; j < 4; j++) { f('B', 0, .5, j * .9 - 1.4, 1.6, 1, .08, INK); if (j < 3) { const c = pick(COLORS); for (const r of [-.55, .55]) f('T', r, .75, j * .9 - .95, 1.2, 1.2, .6, INK); f('B', 0, 1, j * .9 - .95, 1.2, .1, .08, c); f('B', -.3, 1.2, j * .9 - .95, .08, .5, .08, c) } } }
    else if (kind === 5) { const f = frame(x, -.35, z, ry - s * PI / 2); for (const o of [-1.2, .2]) { const c = pick(COLORS); f('B', o, .55, 0, .8, .12, .7, c); f('B', o, 1, -.35, .8, .8, .1, c, 0, -.2); person(x + Math.cos(ry - s * PI / 2) * o, 0, z - Math.sin(ry - s * PI / 2) * o, ry - s * PI / 2, pick(COLORS), 1) } f('B', 1.3, .35, 0, .9, .7, .6, pick(['#6aa5ff', RED])); f('B', 1.3, .76, 0, .95, .12, .65, WHITE) }
    else if (kind === 6) { const [X, , Z] = side(i, s * q); const c = pick([WHITE, PLANK]); for (let j = -3; j <= 3; j += 2) { const [u, , w2] = side(i + j, s * q); put('C', u, .3, w2, .22, 1.4, .22, c) } for (const h of [.45, .85]) put('B', X, h, Z, .12, .16, 6.6, c, ry) }
    else { flowers(x, -.35, z, ry, 2.2); const [X, , Z] = side(i + 4, s * (q + .4)); if (spare(X, Z, i)) walker(X, Z, ry) }
    const J = at(i + 4), [X, , Z] = side(J, s * (lim[J] + 2)), Y = P[J].y
    if (Y > .8 || !spare(X, Z, J)) continue
    if (m % 2) { person(X, -.35, Z, head[J] + PI, pick(COLORS)); for (let b = 0; b < 6; b++) { const u = X + rnd(-.8, .8), h = rnd(3, 4.4), w2 = Z + rnd(-.8, .8); bar([X, 1, Z], [u, h, w2], .03, INK); put('S', u, h + .3, w2, .7, .85, .7, COLORS[(b + m) % 7]) } }
    else { put('C', X, 1.6, Z, .12, 4, .12, WHITE); put('R', X, 3.1, Z, .08, 1.5, 1.1, pick(COLORS), head[J], PI / 2) }
  }
  for (const i of [2470, 2540, 2660, 2860, 3345, 3420, 3530, 3600, 3628, 3690, 3735, 3800, 3870, 40, 120]) strung(i, pick(['#ff5c93', '#2fd0c0', '#6aa5ff']))

  // ---------- one instanced mesh per shape
  const lists = {}; for (const p of into) (lists[p.k + (p.cast ? 1 : 0)] ??= []).push(p)
  for (const l of Object.values(lists)) { const o = new THREE.InstancedMesh(GEO[l[0].k], white, l.length); l.forEach((p, i) => { o.setMatrixAt(i, p.m); o.setColorAt(i, color.set(p.col)) }); o.castShadow = l[0].cast; o.receiveShadow = true; o.frustumCulled = false; scene.add(o) }
  { const g = new THREE.BufferGeometry(); for (const [name, a, k] of [['position', signs.p, 3], ['normal', signs.n, 3], ['uv', signs.u, 2]]) g.setAttribute(name, new THREE.Float32BufferAttribute(a, k)); g.setIndex(signs.i); mesh(g, mat('#fff', { map: atlas }), 0, 0, 0, scene, false) }

  return t => {
    const j = (t % lap) * TICK, k0 = j | 0, s = dist[k0] + (dist[k0 + 1] - dist[k0]) * (j - k0)
    train.forEach((o, k) => { onRail(s - k * 2.9, o.position); o.lookAt(onRail(s - k * 2.9 + 1.5, ahead)) })
    swing.rotation.y = t * .9; drop.position.y = deck + 3 + 32 * (t % 9 < 6 ? smooth(t % 9 / 5) : 1 - Math.min(1, (t % 9 - 6) / 1.1) ** 2)
    balls.forEach(({ o, x, z, p }) => { const u = (t * .7 + p) % 2, q = u < 1 ? u : 2 - u; o.position.set(x - 4 + q * 8, 1.8 + Math.sin(q * PI) * 3.6, z + Math.sin(t + p) * 2); o.rotation.x = t * 4 })
    bob.forEach((o, k) => o.position.y = Math.sin(t * 1.7 + k * PI) * .12)
    flocks.forEach((o, k) => o.rotation.y = t * (.22 - k * .05))
    skis.forEach(({ o, x, z, r }, k) => { const a = t * .45 + k * 3; o.position.set(x + Math.cos(a) * r, -.4 + Math.sin(t * 6) * .08, z + Math.sin(a) * r); o.rotation.y = -a })
    { const a = t * .05; ship.position.set(150 + Math.cos(a) * 55, -.6, 455 + Math.sin(a) * 30); ship.rotation.y = Math.atan2(-Math.sin(a) * 55, Math.cos(a) * 30); ship.rotation.z = Math.sin(t * .9) * .05 }
    swings.forEach((o, k) => o.rotation.x = Math.sin(t * 2.3 + k * 2) * .7)
    mill.rotation.z = t * .8; ducks.rotation.y = t * .12; fire.scale.set(1, 1 + Math.sin(t * 13) * .16 + Math.sin(t * 7.3) * .12, 1)
    kites.forEach((o, k) => { o.rotation.z = Math.sin(t * .8 + k * 2) * .09; o.rotation.x = Math.sin(t * 1.1 + k) * .07 })
    pitch.position.z = 23 + (t * .9 % 1) * 13
    const u = t * .8 % 2, q = u < 1 ? u : 2 - u; rally.position.set(-86 + Math.sin(t * 1.3) * 3, 1 + Math.sin(q * PI) * 1.8, 176.5 + q * 17)
  }
}
