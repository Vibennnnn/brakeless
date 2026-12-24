// Street life for the city side of the big map: east side shops, velodrome infield, expressway, river, downtown, tunnel, plaza.
// Nearly everything static is a row in a few instanced lists, and every picture or word shares one atlas.
import { THREE, DARK, V, clamp, rnd, COLORS, INK, scene, paint, mat, inst, pick, ribbon } from './kit.js'
export default w => {
const { P, N, Rt, Tn, head, hy, lim, at, ci, riverPath, rRt, riverDist, nearL, lpts, spots, park, SHORE, streetX, streetZ, side, tunnel0, tunnel1, inTunnel } = w
const G = -.35, PI = Math.PI, H = PI / 2, anim = [], SKINS = ['#f1c3a2', '#c98a66', '#8d5b41', '#e8a98a'], BRIGHT = COLORS.slice(0, 7)

// ---------- piles of repeated shapes
const newPile = () => ({ box: [], boxS: [], cyl: [], cylS: [], cone: [], coneS: [], ball: [], ballS: [], body: [], glow: [], orb: [], wheel: [], arc: [] })
const GEO = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(1, 1, 1, 6), cone: new THREE.ConeGeometry(1, 1, 8), ball: new THREE.IcosahedronGeometry(1, 0), body: new THREE.CapsuleGeometry(.27, .75, 2, 6), wheel: new THREE.TorusGeometry(.34, .06, 3, 9), arc: new THREE.TorusGeometry(1, .035, 4, 20, PI) }
const white = mat('#fff'), glowM = new THREE.MeshBasicMaterial({ color: '#fff' }); if (DARK) glowM.color.setScalar(2.4)
const flush = (p, parent = scene, still = true) => { for (const [k, l] of Object.entries(p)) if (l.length) inst(GEO[k] || GEO[{ boxS: 'box', cylS: 'cyl', coneS: 'cone', ballS: 'ball', glow: 'box', orb: 'ball' }[k]], k === 'glow' || k === 'orb' ? glowM : white, l, still && ['boxS', 'cylS', 'coneS', 'ballS', 'arc'].includes(k), parent) }
let S = newPile()
const B = (x, y, z, a, b, c, col, t = 0, k = b > 1.5 ? 'boxS' : 'box') => S[k].push([x, y, z, a, b, c, t, col])
const C = (x, y, z, r, h, col, k = h > 1.5 ? 'cylS' : 'cyl') => S[k].push([x, y, z, r, h, r, 0, col])
const K = (x, y, z, r, h, col, k = 'cone', t = 0) => S[k].push([x, y, z, r, h, r, t, col])
const O = (x, y, z, r, col, k = 'ball', ry = r) => S[k].push([x, y, z, r, ry, r, 0, col])
const group = (build, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); scene.add(g); const keep = S; S = newPile(); build(g); flush(S, g, false); S = keep; return g }
// a local frame: u to the right, v forward (the way the thing faces)
const F = (x, z, t) => (u, v) => [x + u * Math.cos(t) + v * Math.sin(t), z - u * Math.sin(t) + v * Math.cos(t)]
const fb = (f, t, u, y, v, a, b, c, col, k) => { const [x, z] = f(u, v); B(x, y, z, a, b, c, col, t, k) }

// ---------- people and small furniture
const person = (x, y, z, col = pick(COLORS), sit = false) => { const h = sit ? .72 : .97; S.body.push([x, y + h * .84, z, 1, sit ? .75 : rnd(.95, 1.1), 1, 0, col]); O(x, y + (sit ? 1.28 : 1.67), z, .21, pick(SKINS)) }
const bench = (x, y, z, t, col = '#a8704e') => { const f = F(x, z, t); fb(f, t, 0, y + .5, 0, 2, .12, .55, col); fb(f, t, 0, y + .9, -.3, 2, .45, .1, col); for (const u of [-.8, .8]) fb(f, t, u, y + .22, 0, .12, .45, .5, INK) }
const bike = (x, y, z, t, col = pick(BRIGHT)) => { const f = F(x, z, t); for (const u of [-.5, .5]) { const [a, b] = f(u, 0); S.wheel.push([a, y + .4, b, 1, 1, 1, t, INK]) } fb(f, t, 0, y + .6, 0, 1, .09, .09, col); fb(f, t, -.2, y + .72, 0, .09, .5, .09, col); fb(f, t, -.2, y + .98, 0, .3, .08, .14, INK); fb(f, t, .42, y + .85, 0, .08, .45, .4, col) }
const rack = (x, y, z, t, n = 4) => { const f = F(x, z, t); fb(f, t, 0, y + .35, 0, .1, .1, n * .8, '#c9d2da'); for (let k = 0; k < n; k++) { const [a, b] = f(0, (k - (n - 1) / 2) * .8); bike(a, y, b, t) } }
const parasol = (x, y, z, col = pick(BRIGHT)) => { C(x, y + 1.3, z, .06, 2.6, '#fff', 'cyl'); K(x, y + 2.75, z, 1.7, .75, col, 'coneS') }
const cafe = (x, y, z) => { parasol(x, y, z); C(x, y + .75, z, .65, .1, '#fff'); for (let k = 0, a = rnd(0, 6); k < 3; k++, a += 2.1) { const cx = x + Math.cos(a) * 1.15, cz = z + Math.sin(a) * 1.15; B(cx, y + .35, cz, .45, .7, .45, INK, a); if (k < 2) person(cx, y + .1, cz, pick(COLORS), true) } }
const planter = (x, y, z, t = 0) => { B(x, y + .35, z, 1.7, .7, .9, '#c98f83', t); for (const u of [-.5, 0, .5]) { const [a, b] = F(x, z, t)(u, 0); O(a, y + .95, b, .42, pick(['#4fae6a', '#6cc06a', '#ff9db8', '#ffc928'])) } }
const lamp = (x, y, z, col = '#fff3c4') => { C(x, y + 1.8, z, .1, 3.6, INK); O(x, y + 3.75, z, .34, col, 'orb') }
const flag = (x, y, z, h, col, t = 0) => { C(x, y + h / 2, z, .08, h, '#fff'); const [a, b] = F(x, z, t)(.85, 0); B(a, y + h - .55, b, 1.6, 1, .06, col, t, 'box') }

// ---------- one atlas for every sign, mural and screen
const atlas = document.createElement('canvas'); atlas.width = 3072; atlas.height = 4096; const g2 = atlas.getContext('2d'); let ax = 0, ay = 0, ah = 0; const AW = 4096, AH = 4096 / .75 // cells are drawn at three-quarter size
const cell = (cw, ch, draw) => { if (ax + cw > AW) { ax = 0; ay += ah + 4; ah = 0 } g2.save(); g2.scale(.75, .75); g2.translate(ax, ay); g2.beginPath(); g2.rect(0, 0, cw, ch); g2.clip(); draw(g2, cw, ch); g2.restore(); const uv = [ax / AW, 1 - (ay + ch) / AH, (ax + cw) / AW, 1 - ay / AH]; ax += cw + 4; ah = Math.max(ah, ch); return uv }
const cache = {}, label = (t, bg, fg, cw = 512, ch = 128) => cache[t + bg + cw] ??= cell(cw, ch, c => { c.fillStyle = bg; c.fillRect(0, 0, cw, ch); c.strokeStyle = fg; c.lineWidth = 6; c.strokeRect(8, 8, cw - 16, ch - 16); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; const L = t.split('|'), s = Math.min(ch * .62, ch * .8 / L.length); c.font = `${s}px "Lilita One",Impact,sans-serif`; L.forEach((l, i) => c.fillText(l, cw / 2, ch * .53 + (i - (L.length - 1) / 2) * s, cw - 40)) })
const tall = (t, bg, fg) => cache['v' + t + bg] ??= cell(128, 512, c => { c.fillStyle = bg; c.fillRect(0, 0, 128, 512); c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle'; const s = Math.min(92, 470 / t.length); c.font = `${s}px "Lilita One",Impact,sans-serif`; [...t].forEach((l, i) => c.fillText(l, 64, 256 + (i - (t.length - 1) / 2) * s)) })
const mural = k => cache['m' + k] ??= cell(768, 256, (c, cw, ch) => { c.fillStyle = ['#2fd0c0', '#ffc928', '#6aa5ff', '#b48aff'][k]; c.fillRect(0, 0, cw, ch); for (let i = 0; i < 26; i++) { c.fillStyle = pick(COLORS); c.beginPath(); if (i % 3) c.arc(rnd(0, cw), rnd(0, ch), rnd(14, 60), 0, 7); else { const x = rnd(0, cw); c.moveTo(x, ch); c.lineTo(x + rnd(40, 110), rnd(20, 140)); c.lineTo(x + 180, ch) } c.fill() } c.strokeStyle = INK; c.lineWidth = 9; for (let i = 0; i < 4; i++) { const x = 90 + i * 190, y = rnd(110, 160); for (const q of [-42, 42]) { c.beginPath(); c.arc(x + q, y + 40, 34, 0, 7); c.stroke() } c.beginPath(); c.moveTo(x - 42, y + 40); c.lineTo(x - 10, y - 14); c.lineTo(x + 30, y - 14); c.lineTo(x + 42, y + 40); c.lineTo(x, y + 40); c.lineTo(x - 10, y - 14); c.stroke() } })
const quads = { pos: [], uv: [], idx: [] }
const quad = (uv, x, y, z, t, W, Hh) => { const n = quads.pos.length / 3, c = Math.cos(t) * W / 2, s = Math.sin(t) * W / 2, [u0, v0, u1, v1] = uv; quads.pos.push(x - c, y - Hh / 2, z + s, x + c, y - Hh / 2, z - s, x + c, y + Hh / 2, z - s, x - c, y + Hh / 2, z + s); quads.uv.push(u0, v0, u1, v0, u1, v1, u0, v1); quads.idx.push(n, n + 1, n + 2, n, n + 2, n + 3) }
// a sign board facing t, with a backing; two = readable from behind too
const sign = (uv, x, y, z, t, W, Hh, two = false, back = INK) => { const nx = Math.sin(t), nz = Math.cos(t); quad(uv, x + nx * .09, y, z + nz * .09, t, W, Hh); if (two) quad(uv, x - nx * .09, y, z - nz * .09, t + PI, W, Hh); B(x, y, z, W + .2, Hh + .2, .12, back, t, 'box') }

// ---------- what is already standing here
const boxes = [], cellsB = new Map(), add = r => { boxes.push(r); for (let i = Math.floor((r.x - r.a) / 12); i <= Math.floor((r.x + r.a) / 12); i++) for (let j = Math.floor((r.z - r.b) / 12); j <= Math.floor((r.z + r.b) / 12); j++) { const k = i * 999 + j; cellsB.has(k) || cellsB.set(k, []); cellsB.get(k).push(r) } }
{ const m = new THREE.Matrix4(), p = V(0, 0, 0), q = new THREE.Quaternion(), s = V(0, 0, 0)
  for (const o of scene.children) { if (!o.isInstancedMesh) continue; const g = o.geometry, a = g.parameters || {}, isBox = g.type === 'BoxGeometry' && a.width === 1 && a.depth === 1, isTree = g.type === 'IcosahedronGeometry' && a.radius === 2.2
    if (isBox || isTree) for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m); m.decompose(p, q, s); if (isTree) add({ x: p.x, z: p.z, a: 1.4 * s.x, b: 1.4 * s.x, top: 7 }); else if (s.y > .5 && s.x > 3) add({ x: p.x, z: p.z, a: s.x / 2, b: s.z / 2, top: p.y + s.y / 2, bot: p.y - s.y / 2, house: s.y > 5 }) } } }
const roadCells = new Map(); for (let i = 0; i < N; i += 2) { const k = Math.floor(P[i].x / 24) * 999 + Math.floor(P[i].z / 24); roadCells.has(k) || roadCells.set(k, []); roadCells.get(k).push(i) }
const roadFree = (x, z, r, y0, y1) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const i of roadCells.get((Math.floor(x / 24) + a) * 999 + Math.floor(z / 24) + b) || []) if (Math.hypot(P[i].x - x, P[i].z - z) < lim[i] + .9 + r && y1 > P[i].y - 3.8 && y0 < P[i].y + 8) return false; return true }
const free = (x, z, r, h = 3) => roadFree(x, z, r, G, G + h) && riverDist(x, z) > 9.6 + r && z < SHORE - 8 && (h < 8 || nearL(x, z) > 4 + r) && spots.every(s => Math.hypot(s[0] - x, s[1] - z) > s[2] + r) && !(cellsB.get(Math.floor(x / 12) * 999 + Math.floor(z / 12)) || []).concat([[r, 0], [-r, 0], [0, r], [0, -r]].flatMap(([a, b]) => cellsB.get(Math.floor((x + a) / 12) * 999 + Math.floor((z + b) / 12)) || [])).some(o => Math.abs(o.x - x) < o.a + r * .8 && Math.abs(o.z - z) < o.b + r * .8)
const take = (x, z, r, h = 3) => free(x, z, r, h) && (add({ x, z, a: r * .8, b: r * .8, top: h }), true)
const find = (x, z, r, h) => { for (let k = 0; k < 500; k++) { const a = k * 2.4, d = Math.sqrt(k) * 2.5, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (take(X, Z, r, h)) return [X, Z] } }
// a spot at road index i, sideways l past the barrier (sign = side), facing the road
const by = (i, s, d) => { i = at(i); const l = s * (lim[i] + d); return [P[i].x + Rt[i].x * l, P[i].z + Rt[i].z * l, head[i] + s * H, i] }

// the infield and the concert lawn get their trees cleared so there is room to see what happens there
const clearTrees = (cx, cz, r) => { const m = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0)
  for (const o of scene.children) { const g = o.geometry, a = g?.parameters || {}; if (!o.isInstancedMesh || !(g.type === 'BoxGeometry' && [1.9, 1.6, 1.5, 2].includes(a.width) || g.type === 'IcosahedronGeometry' && a.radius === 2.2 || g.type === 'CylinderGeometry' && a.radiusTop === .3 && a.height === 3 || g.type === 'ConeGeometry' && a.height === 2.8)) continue
    for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, m); if (Math.hypot(m.elements[12] - cx, m.elements[14] - cz) < r) o.setMatrixAt(k, none) } o.instanceMatrix.needsUpdate = true }
  for (const l of cellsB.values()) for (let k = l.length; k--;) if (l[k].top === 7 && !l[k].bot && Math.hypot(l[k].x - cx, l[k].z - cz) < r) l.splice(k, 1) }
// ---------- landmarks of my own (they claim ground before the clutter)
// construction site with a turning tower crane
const spotBy = (a, b, d0, d1, r, h) => { for (let d = d0; d <= d1; d += 3) for (let i = a; i < b; i += 9) for (const s of [1, -1]) { const [x, z, t] = by(i, s, d); if (take(x, z, r, h)) return [x, z, t, i] } }
const site = spotBy(1330, 1640, 13, 40, 10, 30)
if (site) { const [x, z, t, i] = site, f = F(x, z, t), top = P[i].y + 17
  B(x, G + .1, z, 18, .2, 18, '#d9b98c', t)
  for (let lv = 0; lv < 5; lv++) { const y = G + 4.2 * (lv + 1); for (const u of [-6, -1, 4]) for (const v of [-5, 0, 5]) if (lv < 4 || u < 0) fb(f, t, u, y - 2.1, v, .35, 4.2, .35, '#e8603c'); for (const v of [-5, 0, 5]) fb(f, t, -1, y, v, lv < 3 ? 10.4 : 5.4, .35, .35, '#e8603c', 'boxS'); for (const u of [-6, -1, 4]) if (lv < 4 || u < 0) fb(f, t, u, y, 0, .35, .35, 10.4, '#e8603c', 'boxS'); if (lv < 2) fb(f, t, -1, y + .2, 0, 10, .15, 10, '#c9c3c0') ; for (let k = 0; k < 2; k++) { const [a, b] = f(rnd(-5, 1), rnd(-4, 4)); if (lv < 3) person(a, y + .2, b, '#ffc928') } }
  for (let y = 0; y < top - G; y += 3) { const [a, b] = f(7, -6); for (const [p, q] of [[-.7, -.7], [.7, -.7], [-.7, .7], [.7, .7]]) B(a + p, G + y + 1.5, b + q, .18, 3, .18, '#ffc928'); B(a, G + y + 3, b, 1.6, .15, .15, '#ffc928', y); B(a, G + y + 3, b, .15, .15, 1.6, '#ffc928', y) }
  const [mx, mz] = f(7, -6), arm = group(() => { for (const y of [0, 1.4]) B(8, y, 0, 30, .22, .22, '#ffc928'); for (let u = -6; u <= 22; u += 2.4) B(u, .7, 0, .18, 1.4, .18, '#ffc928'); B(-6, -.2, 0, 4, 2, 1.8, '#7a5a68'); B(.6, -.6, 1, 2, 1.8, 1.6, '#fff'); B(18, -4, 0, .08, 8, .08, INK); B(18, -8.6, 0, 3.6, 1.2, 1.6, '#e8603c'); C(0, 2.6, 0, .15, 3, '#ffc928') }, mx, top, mz)
  anim.push(s => arm.rotation.y = Math.sin(s * .12) * 2.2)
  for (let u = -9; u <= 9; u += 3) fb(f, t, u, G + .9, 9.4, 2.7, 1.8, .15, u / 3 & 1 ? '#ffc928' : '#ff8a3c'); const [a, b] = f(0, 9.6); sign(label('UP SOON|SKYHOOK BUILDERS', '#fff', '#e8603c'), a, G + 3, b, t, 8, 2.2) }
// basketball court, skate park, street market under the expressway
const court = spotBy(1180, 1700, 6, 34, 9, 4)
if (court) { const [x, z, t] = court, f = F(x, z, t); B(x, G + .08, z, 16, .16, 11, '#e8855c', t); fb(f, t, 0, G + .18, 0, .2, .05, 11, '#fff'); for (const u of [-5.5, 5.5]) { fb(f, t, u, G + .18, 0, 4.6, .04, 4, '#4a90c4'); const s = Math.sign(u); fb(f, t, u + s * 2.2, G + 1.8, 0, .2, 3.6, .2, INK); fb(f, t, u + s * 1.8, G + 3.6, 0, .15, 1.2, 1.9, '#fff'); fb(f, t, u + s * 1.4, G + 3.2, 0, .6, .08, .6, '#ff5c93') }
  for (let u = -8; u <= 8; u += 2) fb(f, t, u, G + 1.6, -5.7, .1, 3.2, .1, '#8a90a8'); fb(f, t, 0, G + 3.1, -5.7, 16, .1, .1, '#8a90a8')
  const players = [0, 1].map(k => group(() => { for (let n = 0; n < 3; n++) { const [a, b] = f(rnd(-6, 6) + k, rnd(-4, 4)); person(a, G + .15, b, k ? '#ffc928' : '#6aa5ff') } })), ball = group(() => O(0, 0, 0, .28, '#ff8a3c'))
  anim.push(s => { players.forEach((p, k) => p.position.y = Math.abs(Math.sin(s * 3 + k * 2)) * .45); const [a, b] = f(Math.sin(s * .9) * 5.5, Math.sin(s * 1.7) * 2); ball.position.set(a, G + .5 + Math.abs(Math.sin(s * 4)) * 2.2, b) }) }
const skate = spotBy(1200, 1700, 6, 36, 9, 4)
if (skate) { const [x, z, t] = skate, f = F(x, z, t); B(x, G + .08, z, 17, .16, 13, '#c9c3d6', t); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) fb(f, t, s * (5 + k * .7), G + .2 + k * k * .11, 0, .75, .3 + k * k * .2, 10, k % 2 ? '#b48aff' : '#a87cf0'); fb(f, t, 0, G + .5, -2, 4, .8, 2.4, '#2fd0c0'); fb(f, t, 0, G + .9, 3, 5, .12, .12, '#ffc928'); for (const u of [-2.3, 2.3]) fb(f, t, u, G + .5, 3, .12, .8, .12, INK)
  const sk = [0, 1, 2].map(k => group(() => { B(0, .1, 0, .3, .1, 1, pick(BRIGHT)); person(0, .1, 0) })); anim.push(s => sk.forEach((o, k) => { const u = Math.sin(s * (.8 + k * .13) + k * 2) * 6, [a, b] = f(u, (k - 1) * 3.2); o.position.set(a, G + .15 + Math.max(0, Math.abs(u) - 4) * .9, b) })) }
for (let n = 0; n < 2; n++) { const m = spotBy(1200 + n * 220, 1700, 4, 30, 6, 4); if (m) { const [x, z, t] = m, f = F(x, z, t); for (const u of [-4, 0, 4]) for (const v of [-2.2, 2.2]) stall(...f(u, v), t + (v > 0 ? PI : 0)) } }
function stall(x, z, t, y = G) { const f = F(x, z, t), col = pick(BRIGHT); fb(f, t, 0, y + .55, 0, 2.6, 1.1, 1.2, '#d8a878'); for (const u of [-1.3, 1.3]) for (const v of [-.6, .6]) fb(f, t, u, y + 1.5, v, .1, 3, .1, '#fff'); for (let u = -2; u <= 2; u++) fb(f, t, u * .6, y + 3.05 + (u & 1) * .02, 0, .6, .18, 2.1, u & 1 ? '#fff' : col, 'boxS'); for (let k = 0; k < 6; k++) { const [a, b] = f(-1 + k * .4, .2); O(a, y + 1.25, b, .2, pick(BRIGHT)) } const [a, b] = f(0, -1); person(a, y, b); if (Math.random() < .7) { const [c, d] = f(rnd(-1, 1), 1.3); person(c, y, d) } }

// window-washing platforms, roofs and banners on the buildings beside a stretch of road
const houses = boxes.filter(b => b.house).map(b => { let i = 0, d = 1e9; for (let k = 0; k < N; k += 4) { const q = Math.hypot(P[k].x - b.x, P[k].z - b.z); if (q < d) d = q, i = k } const dx = P[i].x - b.x, dz = P[i].z - b.z, onX = Math.abs(dx) > Math.abs(dz); return { ...b, i, d, nx: onX ? Math.sign(dx) : 0, nz: onX ? 0 : Math.sign(dz) } })
const face = (h, out = .2, u = 0) => { const half = h.nx ? h.a : h.b; return [h.x + h.nx * (half + out) + h.nz * u, h.z + h.nz * (half + out) - h.nx * u, Math.atan2(h.nx, h.nz), 2 * (h.nx ? h.b : h.a)] }

// ---------- 1. east side: cafes, shops, food stands, murals
const SHOPS = ['PEDAL CAFE', 'SPOKE & SPROCKET', 'NOODLE NOOK', 'SUNNY SCOOPS', 'THE FLAT TIRE', 'BAGEL LOOP', 'PAPER MOON BOOKS', 'TACO TANDEM', 'FIZZ BAR', 'CHAIN REACTION', 'MANGO HUT', 'BUN VOYAGE']
const shop = (x, z, t, n) => { const f = F(x, z, t), col = COLORS[n % 7]; fb(f, t, 0, G + 2, -.6, 6.4, 4, 3, pick(['#fff1e0', '#f7d9b0', '#c7dbe6', '#e7c6d6'])); fb(f, t, 0, G + 4.1, -.6, 6.8, .3, 3.4, '#f3e3d8'); for (const u of [-2, 0, 2]) fb(f, t, u, G + 1.3, .93, 1.7, 2.2, .08, '#4a7f9c'); for (let k = -5; k <= 5; k++) fb(f, t, k * .6, G + 2.85, 1.45, .6, .14, 1.3, k & 1 ? '#fff' : col, 'box'); const [a, b] = f(0, 1); sign(label(SHOPS[n % SHOPS.length], col, INK), a, G + 3.55, b, t, 5.6, 1.1) }
let nShop = 0
for (let i = 644; i < 800; i += 13) for (const s of [-1, 1]) { const [x, z, t] = by(i, s, 4.2), kind = (i / 13 + (s > 0) * 2) % 4 | 0
  if (kind < 2) { if (take(x, z, 3.4, 4.5)) shop(x, z, t, nShop++) } else if (kind === 2) { const f = F(x, z, t); for (const u of [-2, 2]) { const [a, b] = f(u, 0); if (take(a, b, 1.8)) cafe(a, G, b) } } else if (take(x, z, 2.4, 4)) stall(x, z, t) }
for (let i = 648; i < 800; i += 7) for (const s of [-1, 1]) { const [x, z, t] = by(i, s, 1.7); if (!take(x, z, .7, 4)) continue; const k = (i / 7 | 0) % 4; if (k === 0) planter(x, G, z, t + H); else if (k === 1) flag(x, G, z, 4.6, pick(BRIGHT), t + H); else if (k === 2) bench(x, G, z, t); else { person(x, G, z); person(x + .8, G, z + .5) } }
{ const m = spotBy(660, 800, 6, 16, 6, 5) || []; if (m.length) { const [x, z, t] = m; sign(mural(0), x, G + 2.5, z, t, 14, 4.6, true, '#c98f83') } }
{ const m = spotBy(700, 800, 4, 14, 4.5, 5); if (m) { const [x, z, t] = m, f = F(x, z, t); shop(x, z, t, 9); for (const u of [-3.8, 3.8]) { const [a, b] = f(u, .5); rack(a, G, b, t + H, 3) } const [a, b] = f(0, .9); sign(label('BIKE SHOP|TUNE-UPS', '#fff', INK, 512, 192), a, G + 5.2, b, t, 4.6, 1.7, true) } }

// ---------- 2. velodrome infield
const CX = 286, CZ = -18
clearTrees(CX, CZ, 36)
const infield = (x, z, r, h) => take(x, z, r, h)
// big screen at the far end, with a ticker that runs
{ const x = CX, z = CZ - 27; for (const u of [-6, 6]) C(x + u, 5, z - .3, .4, 11, '#fff'); add({ x, z, a: 8, b: 2, top: 14 }); sign(label('LAP 1 OF 2|GO! GO! GO!', INK, '#ffc928', 768, 384), x, 10.6, z, 0, 15, 7.2, true, '#fff')
  const tick = paint(1024, 64, (g, W, Hh) => { g.fillStyle = '#e8452c'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#fff'; g.font = '46px "Lilita One",Impact'; g.fillText('NO BRAKES CUP  ★  SKID OF THE DAY  ★  KEEP SPINNING  ★  ', 0, 48, W) }, true), m = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 1.2), new THREE.MeshBasicMaterial({ map: tick })); m.position.set(x, 6.3, z + .25); scene.add(m); anim.push(s => tick.offset.x = s * .08 % 1) }
// podium with winners
if (infield(CX + 14, CZ + 6, 4, 4)) { const x = CX + 14, z = CZ + 6, t = -H - .3, f = F(x, z, t); [[-1.7, .8, '#c9d2da', '2'], [0, 1.3, '#ffc928', '1'], [1.7, .5, '#d9925f', '3']].forEach(([u, h, c, n]) => { fb(f, t, u, G + h / 2, 0, 1.6, h, 1.6, c); const [a, b] = f(u, 0); person(a, G + h, b); const [d, e] = f(u, .85); sign(label(n, c, INK, 128, 128), d, G + h / 2, e, t, .5, .5) }); for (const u of [-3.3, 3.3]) { const [a, b] = f(u, -1); flag(a, G, b, 5, u < 0 ? '#ff5c93' : '#2fd0c0', t) }
  for (const u of [-2, 0, 2]) { const [a, b] = f(u, 4); person(a, G, b, INK); B(a, G + 1.5, b - .0, .35, .3, .5, '#222', t) } }
// team tents, rollers, racks, mechanics
const TEAMS = ['TEAM COMET', 'PINK PISTONS', 'WHEEL WOLVES', 'TURBO SNAILS', 'MINT ROCKETS', 'LOOP CREW']
const riders = [0, 1].map(() => group(() => {}))
const tent = (x, z, t, n) => { const f = F(x, z, t), col = COLORS[n % 7]; for (const u of [-2.4, 2.4]) for (const v of [-1.8, 1.8]) fb(f, t, u, G + 1.4, v, .14, 2.8, .14, '#fff'); K(x, G + 3.5, z, 3.6, 1.5, col, 'coneS', t + PI / 8); fb(f, t, 0, G + 2.75, 0, 4.9, .3, 3.7, '#fff', 'box'); const [a, b] = f(0, 1.95); sign(label(TEAMS[n % 6], col, INK), a, G + 2.65, b, t, 4.6, .9); fb(f, t, -1.2, G + .5, -1, 1.6, 1, .7, INK); const [c, d] = f(.9, -.6); bike(c, G + .5, d, t); fb(f, t, .9, G + .25, -.6, .3, .5, .3, '#8a90a8'); const [e, g] = f(.9, .2); person(e, G, g, col); for (const u of [-1.1, 1.1]) { const [h, i] = f(u, 3.2); fb(f, t, u, G + .25, 3.2, .5, .2, 1.5, '#8a90a8'); const keep = S, gr = riders[n % 2]; S = gr.pile ??= newPile(); bike(h, G + .3, i, t + H, col); S.body.push([h, G + 1.45, i, 1, .7, 1, 0, col]); O(h, G + 2.05, i, .24, pick(SKINS)); S = keep } }
;[[-23, 14], [-24, 1], [-21, -13], [23, -9], [21, -21], [-9, 24], [8, 25]].forEach(([u, v], n) => { const c = find(CX + u, CZ + v, 3, 4); if (c && Math.hypot(c[0] - CX, c[1] - CZ) < 36) tent(...c, Math.atan2(u, v), n) })
riders.forEach((g, k) => { anim.push(s => g.position.y = Math.sin(s * 9 + k * PI) * .05) })
for (let k = 0; k < 14; k++) { const x = CX + rnd(-14, 14), z = CZ + rnd(-14, 26); if (!infield(x, z, 1.5)) continue; if (k % 3 === 0) rack(x, G, z, rnd(0, 6), 5); else if (k % 3 === 1) { person(x, G, z, pick(COLORS)); bike(x + .8, G, z, rnd(0, 6)) } else parasol(x, G, z), person(x + .6, G, z), person(x - .5, G, z + .5) }
// camera tower, camera on a wire, photographers along the inside
{ const x = CX - 4, z = CZ - 8; if (infield(x, z, 2, 9)) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) C(x + a, G + 4, z + b, .12, 8, '#8a90a8'); B(x, G + 8, z, 3, .3, 3, '#fff'); person(x - .4, G + 8.1, z); B(x + .5, G + 9.3, z, .6, .5, 1, INK); B(x, G + 4, z, 2.2, .15, .15, '#8a90a8') }
  for (const u of [-33, 33]) { C(CX + u * .75, 9, CZ + 12, .22, 19, '#fff'); add({ x: CX + u * .75, z: CZ + 12, a: .5, b: .5, top: 19 }) } B(CX, 17.8, CZ + 12, 50, .06, .06, INK)
  const cam = group(() => { B(0, 0, 0, 1.2, .7, .9, INK); O(0, -.55, 0, .35, '#6aa5ff'); B(0, .55, 0, .15, .5, .15, INK) }); anim.push(s => cam.position.set(CX + Math.sin(s * .4) * 22, 17.3, CZ + 12)) }
for (let i = 806; i < 1100; i += 9) { const [x, z, t] = by(i, -1, 2.2 + (i % 3)); if (!take(x, z, .8)) continue; const k = i / 9 % 4 | 0; if (k === 0) { person(x, G, z, INK); B(x, G + 1.45, z, .35, .3, .55, '#222', t) } else if (k === 1) flag(x, G, z, 5, pick(BRIGHT), t + H); else if (k === 2) { const f = F(x, z, t); fb(f, t, 0, G + .7, 0, 3.4, 1.4, .25, pick(BRIGHT)); const [a, b] = f(0, .15); sign(label(pick(['GO SPIN', 'ZOOM JUICE', 'GRIP TAPE CO', 'FASTLANE OATS']), '#fff', INK), a, G + .8, b, t, 3.2, .8) } else { person(x, G, z); person(x + .9, G, z - .4) } }
for (let i = 815, n = 0; i < 1100; i += 27, n++) { for (const d of [5, 7, 9]) { const [x, z, t] = by(i + d, -1, d); if (take(x, z, 2.6, 4)) { tent(x, z, t, n + 2); break } } }
riders.forEach(g => { if (g.pile) { g.clear(); flush(g.pile, g, false) } })
for (let i = 806; i < 1100; i += 9) { const [x, z, t] = by(i, -1, 1.5); if (!roadFree(x, z, .2, G, 7)) continue; if (i / 9 & 1) flag(x, G, z, 6, BRIGHT[i % 7], t + H); else { fb(F(x, z, t), t, 0, G + 1.2, 0, 4.6, 1.5, .2, '#fff'); const [a, b] = F(x, z, t)(0, .13); sign(label(['GO SPIN', 'ZOOM JUICE', 'GRIP TAPE CO', 'FASTLANE OATS', 'LOOP CREW'][i % 5], BRIGHT[i % 7], INK), a, G + 1.3, b, t, 4.4, 1.2) } }
// flags along the roof edge of the stands, and hanging banners on its posts
{ const v0 = ci[13] - 12, v1 = ci[17] + 6; for (let i = v0 + 4; i < v1; i += 7) { const [x, , z] = side(i, 13.3); flag(x, 20.3, z, 3.4, BRIGHT[i % 7], head[at(i)] + H) } for (let i = v0 + 13; i < v1; i += 18) { const [x, , z] = side(i, 13.4); sign(label(TEAMS[(i / 18 | 0) % 6], COLORS[(i / 18 | 0) % 6], INK), x, 18.3, z, head[at(i)] + H, 8, 1.6) } }
// outside the straight that leads in
for (let i = 800; i < 900; i += 12) { const [x, z, t] = by(i, 1, 3); if (i < ci[13] - 14 && take(x, z, 2.4, 4)) stall(x, z, t) }

// ---------- 3. expressway viaduct
const DEST = ['DOWNTOWN|EXIT 4  ▲', 'RIVER JUMP|1/2 MILE', 'THE HILLS  ►|KEEP PEDALING', 'PIER & LAKE|NEXT LEFT', 'NO BRAKES|ZONE AHEAD']
;[1180, 1295, 1405, 1520, 1630].forEach((i, n) => { const [cx, , cz] = side(i, 0), t = head[i] + PI, y = P[i].y; for (const s of [-1, 1]) { const [x, , z] = side(i, s * (lim[i] + 1.3)); if (roadFree(x, z, 0, G, y - 4)) C(x, (y + 11.4 + G) / 2, z, .28, y + 11.4 - G, '#8a90a8'); else C(x, y + 5.2, z, .28, 12.4, '#8a90a8') } B(cx, y + 11.4, cz, (lim[i] + 1.3) * 2, .3, .3, '#8a90a8', head[i], 'box'); sign(label(DEST[n], '#2f8f6a', '#fff', 512, 192), cx, y + 9.9, cz, t, 8.4, 2.7, false, '#fff') })
for (let i = 1140; i < 1700; i += 22) { const s = i / 22 & 1 ? 1 : -1, [x, , z] = side(i, s * (lim[i] + 1.3)), y = P[i].y, col = BRIGHT[i / 22 % 7 | 0]; C(x, y + 2.1, z, .12, 6.6, INK); const f = F(x, z, head[i]); for (const u of [.75]) fb(f, head[i], s * -u, y + 3.9, 0, 1.2, 2.4, .08, col); fb(f, head[i], s * -.75, y + 4, .06, .7, .7, .04, '#fff'); fb(f, head[i], s * -.75, y + 4, -.06, .7, .7, .04, '#fff'); O(x, y + 5.6, z, .35, '#fff3c4', 'orb') }
const ADS = [['FIZZY PEAR|SODA POP!', '#9ade3c'], ['MOONWAFFLE|BREAKFAST ALL DAY', '#b48aff'], ['SPIN CITY|BIKE RENTALS', '#ffc928'], ['CLOUD SOCKS|SO SOFT', '#6aa5ff'], ['HONK! HONK!|THE MUSICAL', '#ff5c93'], ['NAP KING|MATTRESSES', '#2fd0c0'], ['GIGA BURRITO|EXTRA GUAC', '#ff8a3c']]
let nAd = 0
for (let i = 1145; i < 1700; i += 26) for (const s of [(i / 26 & 1 ? 1 : -1), (i / 26 & 1 ? -1 : 1)]) { const [x, z] = by(i, s, 5.5 + rnd(0, 3)), top = P[at(i)].y + rnd(5, 9); if (P[at(i)].y < 3 || !take(x, z, 1.4, top)) continue; const t = head[at(i)] + PI + s * .35, f = F(x, z, t), [ad, col] = ADS[nAd++ % ADS.length]; for (const u of [-2.6, 2.6]) { const [a, b] = f(u, -.25); C(a, (top - 4.4 + G) / 2, b, .22, top - 4.4 - G, '#7a5a68') } sign(label(ad, col, INK, 512, 256), x, top - 2.3, z, t, 8.4, 4.2, true, '#fff'); for (const u of [-3, 0, 3]) { const [a, b] = f(u, .7); O(a, top + .2, b, .2, '#fff3c4', 'orb') } break }
// noise barrier panels
for (const [a, b, s] of [[1215, 1285, 1], [1432, 1500, -1], [1560, 1625, 1], [1560, 1625, -1]]) for (let i = a; i < b; i += 4) { const [x, , z] = side(i, s * (lim[i] + 1.15)), y = P[i].y, t = head[i] + H; if (!roadFree(x, z, 0, y - 1, y + 3)) continue; B(x, y + .9, z, 3.6, 2.2, .14, ['#2fd0c0', '#8fd8ec', '#6aa5ff', '#8fd8ec'][i / 4 & 3], t, 'box'); B(x, y + 2.1, z, 3.75, .2, .24, '#fff', t); B(x, y - .5, z, 3.75, .6, .6, '#e8b7a6', t) }
// rooftops, banners, washers and giant balloon figures
const roofTop = h => h.top + .02, seen = []
const garden = (h) => { const y = roofTop(h); B(h.x, y + .08, h.z, h.a * 1.7, .16, h.b * 1.7, '#8ecb6c'); for (let k = 0; k < 5; k++) O(h.x + rnd(-.7, .7) * h.a, y + .6, h.z + rnd(-.7, .7) * h.b, rnd(.5, .9), pick(['#4fae6a', '#3f9d72', '#ff9db8'])); parasol(h.x, y, h.z); person(h.x + 1.2, y, h.z + .5); person(h.x - 1, y, h.z - .8) }
const roofSign = (h, text, col) => { const [x, z, t] = face(h, -.4), y = roofTop(h), W = Math.min(9, 2 * (h.nx ? h.b : h.a)); for (const u of [-.4, .4]) { const f = F(x, z, t); fb(f, t, u * W, y + .7, -.2, .18, 1.4, .18, INK) } sign(label(text, col, INK), x, y + 2.2, z, t, W, W / 4, true) }
const tank = h => { const y = roofTop(h); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) C(h.x + a, y + 1, h.z + b, .12, 2, '#6b5560'); C(h.x, y + 3.4, h.z, 1.7, 3, '#a8704e'); K(h.x, y + 5.6, h.z, 2, 1.4, '#7a5a68', 'coneS') }
const ROOF = ['HOTEL PINWHEEL', 'BIG DILL PICKLES', 'STARLIGHT RADIO', 'ZIGZAG', 'WOBBLE COLA', 'KITE WORKS']
let nRoof = 0, nWash = 0, nBan = 0, giants = []
const along = (a, b, max) => houses.filter(h => h.i >= a && h.i < b && h.d < max && !seen.includes(h) && !houses.some(o => o !== h && Math.abs(o.x - h.x) < .5 && Math.abs(o.z - h.z) < .5 && o.top > h.top + 1)).sort((p, q) => p.i - q.i).filter(h => !seen.some(o => o.x === h.x && o.z === h.z) && seen.push(h))
along(1130, 1700, 48).forEach((h, n) => { const y = P[h.i].y
  if (h.top < y - 2) { n % 3 === 0 ? garden(h) : n % 3 === 1 ? tank(h) : roofSign(h, ROOF[nRoof++ % 6], pick(BRIGHT)); if (giants.length < 3 && n % 7 === 4) giants.push(h) }
  else if (h.top > y + 6) { const [x, z, t, W] = face(h, .25); if (n % 2) { sign(tall(['FUNKY', 'PEDALS', 'WAFFLES', 'ROCKET'][nBan++ % 4], pick(BRIGHT), INK), x, y + 4, z, t, 2.2, 8.8) } else if (nWash++ < 8) { const f = F(x, z, t), wy = y + 2 + rnd(0, 3); fb(f, t, 0, wy, .6, 3.2, .2, 1.1, '#ffc928'); fb(f, t, 0, wy + 1, 1.1, 3.2, .1, .1, INK); for (const u of [-1.4, 1.4]) fb(f, t, u, (wy + h.top) / 2, .6, .06, h.top - wy, .06, INK, 'box'); for (const u of [-.7, .7]) { const [a, b] = f(u, .6); person(a, wy, b, '#ff8a3c') } } else roofSign(h, ROOF[nRoof++ % 6], pick(BRIGHT)) }
  else roofSign(h, ROOF[nRoof++ % 6], pick(BRIGHT)) })
giants.forEach((h, k) => { const col = ['#ff5c93', '#9ade3c', '#ffc928'][k], y = roofTop(h), t = Math.atan2(h.nx, h.nz); const g = group(() => { const f = F(0, 0, t), ball = (u, y, v, r, c, ry) => { const [a, b] = f(u, v); O(a, y, b, r, c, 'ball', ry) }; ball(0, 3.4, 0, 1.9, col, 2.6); ball(0, 7, 0, 1.6, col); for (const s of [-1, 1]) { ball(s * 2, 4.8, 0, .8, col); ball(s * 2.9, 6, 0, .7, col); ball(s * .9, .8, 0, .9, col, 1.3); ball(s * .55, 7.4, 1.35, .32, '#fff'); ball(s * .55, 7.4, 1.63, .15, INK) } ball(0, 6.4, 1.45, .4, INK, .18) }, h.x, y, h.z); anim.push(s => { g.rotation.z = Math.sin(s * 1.3 + k) * .09; g.rotation.x = Math.sin(s + k) * .05 }) })

// moving traffic on side streets that never come near the road
{ const runs = []; for (const alongZ of [true, false]) for (let k = 0; k < 16; k++) { const fix = alongZ ? streetX(k) : streetZ(k); let a = null; for (let q = -450; q <= 450; q += 6) { const x = alongZ ? fix : q, z = alongZ ? q : fix, ok = z > -395 && z < 120 && x > -455 && x < 455 && !park(x, z) && riverDist(x, z) > 14 && roadFree(x, z, 16 - 9, -50, 99) && P.every((p, i) => i % 6 || Math.hypot(p.x - x, p.z - z) > 17); if (ok && a === null) a = q; if (!ok && a !== null) { if (q - a > 70) { const m = alongZ ? [fix, (a + q) / 2] : [(a + q) / 2, fix]; runs.push({ alongZ, fix, a, b: q - 6, d: Math.min(...P.filter((_, i) => i % 20 === 0 && i > 1100 && i < 2300).map(p => Math.hypot(p.x - m[0], p.z - m[1]))) }) } a = null } } }
  runs.sort((p, q) => p.d - q.d); const used = []
  for (const r of runs) { if (used.length > 2) break; if (used.some(u => u.alongZ === r.alongZ && Math.abs(u.fix - r.fix) < 100)) continue; used.push(r)
    const bus = used.length === 2, col = ['#ff5c93', '#ffc928', '#2fd0c0'][used.length - 1], len = bus ? 9 : 4.2
    const g = group(() => { B(0, bus ? 1.6 : .65, 0, 2, bus ? 2.6 : .8, len, col); B(0, bus ? 2.1 : 1.3, bus ? 0 : -.2, bus ? 2.05 : 1.7, bus ? .9 : .6, bus ? 8.2 : 2.2, '#33507a'); if (!bus) B(0, 1.66, -.2, 1.6, .12, 2, col); for (const u of [-.9, .9]) for (const v of [-len * .32, len * .32]) B(u, .2, v, .35, .7, .7, INK) })
    g.rotation.y = r.alongZ ? 0 : H; anim.push(s => { const q = r.a + (s * (bus ? 7 : 11)) % (r.b - r.a); r.alongZ ? g.position.set(r.fix - 2.2, G, q) : g.position.set(q, G, r.fix + 2.2) }) } }

// ---------- 4. river
const riv = (k, l) => [riverPath[k].x + rRt[k].x * l, riverPath[k].z + rRt[k].z * l]
for (let k = 2; k < 399; k += 2) for (const s of [-1, 1]) { const p = riverPath[k]; if (p.z < -400 || p.z > 225) continue
  const t = Math.atan2(-s * rRt[k].x, -s * rRt[k].z), kind = (k / 2 + (s > 0) * 3) % 8, [x, z] = riv(k, s * 8.4)
  if (!roadFree(x, z, 1.2, .5, 4)) continue
  if (kind === 0) lamp(x, .5, z); else if (kind === 1 || kind === 5) planter(x, .5, z, t); else if (kind === 2) { bench(x, .5, z, t); if (k % 4) person(x, .5, z, pick(COLORS), true) } else if (kind === 3) { const [a, b] = riv(k, s * 7.5); C(a, .8, b, .18, .6, INK); C(a, 1.15, b, .26, .16, '#ffc928'); const [c, d] = riv(k, s * 8.8); S.wheel.push([c, 1.5, d, 1.4, 1.4, 2, t, '#e8452c']); C(c, 1, d, .08, 1, '#fff') } else if (kind === 4) { person(x, .5, z); if (k % 3) person(x + .8, .5, z + .6) }
  if (kind === 6) { const [a, b] = riv(k, s * 12.4); if (take(a, b, 2.2, 4)) cafe(a, G, b) }
  if (k % 14 === (s > 0 ? 0 : 6)) { const [a, b] = riv(k, s * 5.6); if (roadFree(a, b, 2.5, -.3, 4)) { const h = Math.atan2(-rRt[k].z, rRt[k].x); B(a, .1, b, 1.9, .6, 4.6, pick(BRIGHT), h); B(a, .65, b, 1.3, .5, 1.7, '#fff', h); C(a, 1.6, b, .05, 1.8, INK) } } }
// bridge houses where the road crosses
{ const made = []; for (let k = 2; k < 399; k++) for (const s of [-1, 1]) { const [x, z] = riv(k, s * 12.5); if (made.length >= 4 || made.some(m => Math.hypot(m[0] - x, m[1] - z) < 12) || !P.some((p, i) => i % 4 === 0 && Math.hypot(p.x - x, p.z - z) < lim[i] + 7) || !take(x, z, 2.6, 11)) continue; made.push([x, z]); const t = Math.atan2(-s * rRt[k].x, -s * rRt[k].z); B(x, 4, z, 4, 9, 4, '#f7d9b0', t); for (const y of [2.5, 5.5]) B(x, y, z, 4.1, 1.2, 4.1, '#4a7f9c', t, 'box'); K(x, 9.9, z, 3.4, 3, '#e8452c', 'coneS', t + PI / 4); flag(x, 10.5, z, 3, '#ffc928') } }
const kayaks = [0, 1, 2, 3, 4].map(k => group(() => { B(0, .05, 0, .7, .35, 3, BRIGHT[k]); person(0, -.45, 0); B(0, .85, .25, 2.4, .07, .07, INK); for (const u of [-1.25, 1.25]) B(u, .85, .25, .45, .25, .07, '#ffc928') })), ducks = [0, 1].map(() => group(() => { for (let n = 0; n < 4; n++) { const s = n ? .65 : 1, x = n % 2 * .6 - .3, z = -n * .9; O(x, .12, z, .34 * s, n ? '#ffe08a' : '#fff'); O(x, .5 * s, z + .25 * s, .19 * s, n ? '#ffe08a' : '#fff'); B(x, .48 * s, z + .46 * s, .12 * s, .08, .18 * s, '#ff8a3c') } }))
const float = (o, k, lat) => { const i = clamp(Math.floor(k), 0, 399), a = riverPath[i], b = riverPath[i + 1], f = k - i; o.position.set(a.x + (b.x - a.x) * f + rRt[i].x * lat, -.15, a.z + (b.z - a.z) * f + rRt[i].z * lat); o.rotation.y = Math.atan2(b.x - a.x, b.z - a.z) }
anim.push(s => { kayaks.forEach((o, k) => { float(o, 130 + (k * 47 + s * 1.3) % 240, (k % 2 ? 3.6 : -3.6) + Math.sin(s + k)); o.rotation.z = Math.sin(s * 3 + k) * .08 }); ducks.forEach((o, k) => float(o, 185 + k * 75 + Math.sin(s * .08 + k) * 20, k ? 2 : -1.5)) })

// ---------- 5. downtown sidewalks
const STALL = ['WAFFLE WAGON', 'DUMPLING BUS', 'SOUP-ER TRUCK', 'CHURRO CHARIOT']
let nTruck = 0, k5 = 0
const truck = (x, z, t) => { const f = F(x, z, t), col = BRIGHT[(nTruck * 2 + 1) % 7]; fb(f, t, -.4, G + 1.7, 0, 4.2, 2.3, 2, col); fb(f, t, 2.4, G + 1.35, 0, 1.3, 1.7, 2, '#fff'); fb(f, t, 2.6, G + 1.8, 0, 1, .6, 2.05, '#33507a'); for (const u of [-1.8, 2.2]) for (const v of [-.9, .9]) { const [a, b] = f(u, v); S.wheel.push([a, G + .45, b, 1.3, 1.3, 2.5, t, INK]) } fb(f, t, -.5, G + 1.9, 1.02, 2.6, 1, .06, '#33507a'); fb(f, t, -.5, G + 2.55, 1.4, 3, .12, .9, '#fff'); const [a, b] = f(-.4, 1.05); sign(label(STALL[nTruck++ % 4], '#fff', INK), a, G + 3.25, b, t, 3.8, .95, true); const [c, d] = f(-.8, 2); person(c, G, d); const [e, g] = f(.4, 2.2); person(e, G, g) }
const PROPS = [
  (x, z, t) => planter(x, G, z, t),
  (x, z, t) => { const f = F(x, z, t); for (const u of [-1.6, 1.6]) fb(f, t, u, G + 1.3, -.4, .12, 2.6, .12, INK); fb(f, t, 0, G + 2.65, 0, 3.6, .2, 1.4, '#2fd0c0'); fb(f, t, 0, G + 1.45, -.5, 3.2, 1.8, .08, '#8fd8ec'); const [a, b] = f(0, -.1); bench(a, G, b, t); for (const u of [-1, .5]) { const [c, d] = f(u, .7); person(c, G, d) } const [e, g] = f(2.1, .3); C(e, G + 1.4, g, .07, 2.8, INK); sign(label('BUS', '#ffc928', INK, 128, 128), e, G + 3, g, t + H, .8, .8, true) },
  (x, z, t) => { const f = F(x, z, t); fb(f, t, 0, G + 1.1, -.3, 2.4, 2.2, 1.2, '#2f8f6a'); fb(f, t, 0, G + 2.35, -.1, 2.8, .25, 1.8, '#ffc928'); for (let n = 0; n < 8; n++) fb(f, t, -.85 + n % 4 * .57, G + .9 + (n / 4 | 0) * .6, .34, .48, .5, .05, pick(COLORS)); const [a, b] = f(0, .35); sign(label('NEWS & SNACKS', '#fff', INK), a, G + 2, b, t, 2.2, .45); const [c, d] = f(.5, 1); person(c, G, d) },
  (x, z) => { C(x, G + .45, z, .22, .9, '#e8452c'); O(x, G + .95, z, .24, '#e8452c'); B(x, G + .55, z, .75, .18, .18, '#ffc928'); person(x + 1.1, G, z + .4) },
  (x, z, t) => { B(x, G + .7, z, .8, 1.1, .7, '#3f6fd6', t); C(x, G + .08, z, .1, .2, INK); O(x, G + 1.25, z, .42, '#3f6fd6', 'ball', .3); person(x + 1, G, z - .3) },
  (x, z, t) => { const f = F(x, z, t); for (const u of [-.9, 0, .9]) { const [a, b] = f(u, .5); C(a, G + .5, b, .14, 1, '#ffc928') } for (const u of [-1.3, 1.3]) lamp(...f(u, -.5).reduce((o, v, i) => (i ? o.push(G, v) : o.push(v), o), []), '#9ade3c'); for (const u of [-1.2, 1.2]) fb(f, t, u, G + .55, -.6, .1, 1.1, 2, INK); fb(f, t, 0, G + .05, -.6, 2.3, .1, 2, '#39415f'); const [c, d] = f(0, -1.8); sign(label('M  SUBWAY', '#2f8f6a', '#fff'), c, G + 2.6, d, t, 2.8, .7, true) },
  (x, z) => { for (let n = 0; n < 3; n++) person(x + rnd(-1.2, 1.2), G, z + rnd(-1.2, 1.2)) },
  (x, z, t) => bench(x, G, z, t)]
for (let i = 1724; i < 2314; i += 5) for (const s of [-1, 1]) { const x0 = by(i, s, 1.9), [x, z, t] = x0; k5++
  if (k5 % 23 === 5) { const [a, b, c] = by(i, s, 2.6); if (take(a, b, 2.7, 4)) { truck(a, b, c); continue } }
  if (take(x, z, .9, 3)) PROPS[[0, 6, 3, 1, 0, 4, 6, 2, 0, 5, 7, 6][(k5 * 5 + (s > 0)) % 12]](x, z, t)
  else { const [a, b] = by(i, s, 1); if (take(a, b, .35, 2)) k5 % 3 ? person(a, G, b) : C(a, G + .5, b, .16, 1, '#ffc928') } }
// traffic lights at the painted crossings
{ let n = 0; for (let a = 0; a < 16; a++) for (let b = 0; b < 11; b++) for (const [u, v] of [[6.2, 6.2], [-6.2, -6.2]]) { const x = streetX(a) + u, z = streetZ(b) + v; let d = 1e9, i = 0; for (let k = 1720; k < 2320; k += 3) { const q = Math.hypot(P[k].x - x, P[k].z - z); if (q < d) d = q, i = k } if (d > 30 || n > 44 || park(x, z) || !take(x, z, .5, 6)) continue; n++; const t = u > 0 ? H : -H; C(x, G + 2.6, z, .13, 5.2, INK); B(x, G + 5.3, z, .55, 1.5, .55, '#ffc928'); ['#e8452c', '#ffc928', '#5ee06a'].forEach((c, k) => { for (const s of [-.3, .3]) S.glow.push([x + s, G + 5.75 - k * .45, z, .05, .26, .26, 0, k === n % 3 ? c : '#39415f']) }) } }
// facades: named awnings, neon blades, fire escapes, flags, murals, rooftop letters
const NAMES = ['LUCKY LLAMA', 'THE BREAD SHED', 'DOT & DASH', 'BLUE KAZOO', 'MAMA PRETZEL', 'ODDSOCK OUTFITTERS', 'COMET CLEANERS', 'PICKLE PARLOR', 'TINY GIANT TOYS', 'VELVET YOYO', 'JELLYBEAN BANK', 'CORNER FOX DINER'], NEON = ['HOTEL', 'JAZZ', 'EATS', 'ARCADE', 'DINER', 'RAMEN', 'BOWL', 'CINEMA']
let nf = 0, theatre = false
along(1720, 2314, 36).forEach((h, n) => { const [x, z, t, W] = face(h, .3), col = BRIGHT[n % 7]
  if (!theatre && h.top > 11 && W > 9 && h.d < 30 && h.i > 1800) { theatre = true; const [a, b] = face(h, 1.1), f = F(a, b, t); fb(f, t, 0, 4.7, 0, W, 1.9, 1.8, '#e8452c'); const [c, d] = f(0, .95); sign(label('THE MARIGOLD|TONIGHT: WHEELS OF FURY', '#fff', INK, 768, 192), c, 4.7, d, t, W - .6, 1.7); for (let u = -W / 2 + .2; u <= W / 2; u += .6) for (const y of [3.7, 5.75]) { const [e, g] = f(u, .95); O(e, y, g, .14, '#ffe08a', 'orb') } sign(tall('MARIGOLD', '#ff5c93', '#fff'), x + Math.sin(t) * 1, Math.min(h.top - 1, 11), z + Math.cos(t) * 1, t + H, 2, 8, true); return }
  sign(label(NAMES[nf % 12], col, INK), x, 4.35, z, t, Math.min(W * .85, 8), 1.15); nf++
  const f = F(x, z, t)
  if (n % 2 === 0 && h.top > 11) { const [a, b] = f(W / 2 - .7, .8); sign(tall(NEON[n / 2 % 8], pick([INK, '#b8336a', '#2f6f8f']), pick(['#ffe08a', '#7ff5e8', '#fff'])), a, 8.6, b, t + H, 1.5, 6, true, '#ff5c93') }
  if (n % 3 === 1 && h.top > 13) for (let y = 6.2; y < Math.min(h.top - 1, 17); y += 3.4) { fb(f, t, -W / 4, y, .35, 2.8, .14, 1, '#4a3f52'); fb(f, t, -W / 4, y + .9, .82, 2.8, .08, .08, '#4a3f52'); for (const u of [-1.35, 1.35]) fb(f, t, -W / 4 + u, y + .45, .82, .08, .9, .08, '#4a3f52'); for (let k = 0; k < 6; k++) fb(f, t, -W / 4 - 1 + k * .4, y - .3 - k * .52, .45, .5, .1, .5, '#4a3f52') }
  if (n % 3 === 2) for (const u of [-W / 3, W / 3]) { fb(f, t, u, 6.6, .9, .08, .08, 1.8, '#fff'); fb(f, t, u, 5.9, 1.2, .06, 1.2, 1, pick(BRIGHT), 'box') }
  if (n % 5 === 3 && h.top > 15) sign(mural(1 + n % 3), x, 10, z, t, Math.min(W - 1, 10), Math.min(W - 1, 10) / 3)
  if (h.top < 24 && n % 2) roofSign(h, ['EAT PIE', 'GOOD MORNING', 'RIDE ON', 'HOT COCOA'][n / 2 % 4 | 0], pick(BRIGHT)); else if (h.top < 14) garden(h) })
// steam vents
{ const vents = []; for (let i = 1760; i < 2300 && vents.length < 5; i += 90) { const [x, z] = by(i, vents.length % 2 ? 1 : -1, 1.4); if (take(x, z, .5, 2)) { vents.push([x, z]); B(x, G + .1, z, .9, .2, .9, INK) } }
  const puffs = [0, 1, 2].map(k => group(() => { for (const [x, z] of vents) O(x, 0, z, .42, '#f4f4f8') })); anim.push(s => puffs.forEach((p, k) => { const q = (s * .5 + k / 3) % 1; p.position.y = .2 + q * 3; p.visible = q < .9 })) }
// a station on the elevated line, with stairs and people waiting
{ let best = 0, bd = 1e9; for (let k = 100; k < 1180; k += 10) { const p = lpts[k], tx = lpts[k + 10].x - lpts[k - 10].x, tz = lpts[k + 10].z - lpts[k - 10].z; if (riverDist(p.x, p.z) < 35 || Math.abs(tz / tx) > .25) continue; let d = 1e9; for (let i = 1800; i < 2300; i += 4) d = Math.min(d, Math.hypot(P[i].x - p.x, P[i].z - p.z)); if (d > 22 && d < bd) bd = d, best = k }
  if (best) { const p = lpts[best]; const a = lpts[best - 10], b = lpts[best + 10], t = Math.atan2(b.x - a.x, b.z - a.z) - H
    for (const s of [-1, 1]) { const f = F(p.x, p.z, t), v = s * 4.3; fb(f, t, 0, 11.75, v, 30, .35, 3, '#e8dcd6', 'box'); fb(f, t, 0, 15.2, v, 24, .3, 3.4, '#2f8f6a', 'boxS'); for (let u = -11; u <= 11; u += 5.5) { fb(f, t, u, 13.5, v + s * 1.2, .2, 3.4, .2, '#fff'); if (Math.abs(u) < 10) { const [x, z] = f(u + 2, v + rnd(-.6, .6)); person(x, 11.9, z); if (u > -5) person(x + 1, 11.9, z) } } for (const u of [-13, 0, 13]) { const [x, z] = f(u, v + s * 1.2); if (roadFree(x, z, .5, G, 12)) C(x, 5.7, z, .3, 12, '#7a5a68') } for (let k = 0; k < 16; k++) { const [x, z] = f(15.5 + k * .55, v); if (roadFree(x, z, 1, G, 12)) B(x, 11.6 - k * .77, z, .6, .25, 2.2, '#8a90a8', t) } const [x, z] = f(0, v + s * 1.75); sign(label('QUINCY LOOP', '#2f8f6a', '#fff'), x, 14.4, z, t + (s > 0 ? 0 : PI), 8, 1.3, true) } } }
// flags on poles down the straight
for (let i = 1728; i < 2314; i += 34) for (const s of [-1, 1]) { const [x, z] = by(i, s, 1.2); if (P[at(i)].y < 2) { if (take(x, z, .35, 7)) flag(x, G, z, 6.5, BRIGHT[(i / 34 | 0) % 7], head[at(i)] + H) } else { const [a, b] = by(i, s, 1.3), y = P[at(i)].y; C(a, y + 2, b, .09, 6, '#fff'); B(a, y + 4.1, b, .9, 1.7, .07, BRIGHT[(i / 34 | 0) % 7], head[at(i)], 'box') } }

// ---------- 6. tunnel: tile bands low on the walls, stripes and lamps on the ceiling, names over the portals
{ const tiles = paint(128, 512, (g, W, Hh) => { g.fillStyle = '#f3e3d8'; g.fillRect(0, 0, W, Hh); for (let y = 0; y < 32; y++) for (let x = 0; x < 8; x++) { g.fillStyle = COLORS[(x + y + (y >> 3) * 2) % 7]; if ((x + Math.round(Math.sin(y * .39) * 2) + 8) % 8 < 4 || Math.random() < .12) g.fillRect(x * 16 + 1, y * 16 + 1, 14, 14) } }, true), ARC = [0, 1, 2, 3, 4].map(k => [9.6 * Math.cos(k * PI / 9), 7.6 * Math.sin(k * PI / 9)]), wl = y => { const k = Math.max(1, ARC.findIndex(a => a[1] >= y)), [a, b] = [ARC[k - 1], ARC[k]]; return a[0] + (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) - .05 } // just inside the flat panels of the wall
  tiles.repeat.set(1, 3); const tm = new THREE.MeshBasicMaterial({ map: tiles })
  for (const s of [-1, 1]) ribbon(P, Rt, s * 9.17, s * 9.17, 1.06, 1.88, tm, inTunnel)
  for (const [y0, y1, c] of [[6.05, 6.45, '#ff5c93'], [6.75, 7, '#ffc928']]) for (const s of [-1, 1]) ribbon(P, Rt, s * wl(y0), s * wl(y1), y0, y1, new THREE.MeshBasicMaterial({ color: c }), inTunnel)
  for (let i = tunnel0 + 4; i < tunnel1; i += 8) { const [x, y, z] = side(i, 0); S.glow.push([x, 7.42, z, 3, .1, .5, head[i], '#fff6cf']) }
  for (const [i, d, t, name] of [[tunnel0, -.25, PI, 'GLOW TUNNEL'], [tunnel1, 1.85, 0, 'SEE YA!']]) { const x = P[i].x + Tn[i].x * d, z = P[i].z + Tn[i].z * d, h = head[i] + t; sign(label(name, '#ffc928', INK, 768, 192), x, 9.5, z, h, 10, 2.3); const f = F(x, z, h); for (const u of [-11.5, 11.5]) { const [a, b] = f(u, .2); sign(mural(u < 0 ? 2 : 3), a, 8, b, h, 5.4, 1.8) } for (let u = -14; u <= 14; u += 2) { const [a, b] = f(u, .1); O(a, 11.3, b, .3, pick(BRIGHT), 'orb') } } }

// ---------- 7. plaza
const BX = 18, BZ = 0
// visitors with cameras around the bean
for (let k = 0; k < 46; k++) { const a = k * .137 * PI * 2 / 2 + rnd(0, .3), d = rnd(14.5, 22), x = BX + Math.cos(a) * d, z = BZ + Math.sin(a) * d * .9, y = .15; if (Math.hypot(x - BX, z - BZ) < 12.5) continue; person(x, y, z); if (k % 3 === 0) { B(x - Math.cos(a) * .35, y + 1.6, z - Math.sin(a) * .35, .25, .18, .12, INK, Math.atan2(-Math.cos(a), -Math.sin(a))) } if (k % 4 === 0) person(x + .7, y, z + .4) }
// band shell with metal ribbons, and an audience
{ clearTrees(22, 100, 24); const c = find(22, 100, 11, 12); if (c) { const [x, z] = c, t = 1.35, f = F(x, z, t)
  fb(f, t, 0, G + .03, 5, 20, .06, 14, '#9fd47c')
  fb(f, t, 0, G + .7, -4, 16, 1.4, 6, '#d8a878'); for (let k = 0; k < 5; k++) { const [a, b] = f(0, -2 - k * 1.3); S.arc.push([a, G + 1.2, b, 10 - k * .9, 11 - k * 1.2, 26, t, ['#eef2f7', '#c9d2e4', '#fff', '#b8c4da', '#e6ebf4'][k]]) } fb(f, t, 0, G + 4.5, -8, 11, 7, .4, '#8a5a78')
  for (let u = -4.5; u <= 4.5; u += 3) { const [a, b] = f(u, -3 - (Math.abs(u) < 2) * 1.5); person(a, G + 1.4, b, INK); C(a + .5, G + 2.1, b, .04, 1.4, INK); O(a + .5, G + 2.85, b, .12, '#ffc928') }
  for (let r = 0; r < 4; r++) for (let u = -8; u <= 8; u += 2.3) { const [a, b] = f(u + rnd(-.4, .4), 2 + r * 2.2); if (!roadFree(a, b, 1, G, 3)) continue; B(a, G + .06, b, 1.5, .08, 1.3, pick(BRIGHT), t + rnd(-.3, .3)); person(a, G, b, pick(COLORS), true) } } }
// two brick fountain towers that face each other, with water
{ const c = find(-38, 22, 10, 14); if (c) { const [x, z] = c, jets = []; B(x, G + .1, z, 16, .2, 6, '#8fd8ec')
  for (const s of [-1, 1]) { const X = x + s * 7; B(X, G + 6, z, 3.4, 12, 4.6, '#d98f7a'); for (let y = 1; y < 12; y += 1.5) B(X, G + y, z, 3.5, .1, 4.7, '#f3d0c0'); sign(cell(256, 512, g => { g.fillStyle = s < 0 ? '#ffc928' : '#2fd0c0'; g.fillRect(0, 0, 256, 512); g.fillStyle = INK; for (const u of [80, 176]) { g.beginPath(); g.arc(u, 190, 22, 0, 7); g.fill() } g.lineWidth = 20; g.strokeStyle = INK; g.beginPath(); g.arc(128, 280, 70, .3, 2.84); g.stroke() }), X - s * 1.75, G + 6.4, z, -s * H, 3.8, 8.4, false, '#f3d0c0')
    jets.push(group(() => { for (let k = 1; k < 9; k++) { const u = k * .55; S.glow.push([-s * u, -u * u * .2, 0, .6, .3, .3, 0, k % 2 ? '#e9fbff' : '#b7ecf7']) } }, X - s * 1.9, G + 5, z)) }
  for (let k = 0; k < 6; k++) person(x + rnd(-4, 4), G + .2, z + rnd(-2, 2)); anim.push(t => jets.forEach((j, k) => j.scale.set(.85 + .15 * Math.sin(t * 3 + k), 1, 1))) } }
// market stalls, ice cream cart, balloons seller, performers, bike share
const near7 = (i, s, d, r, h, f) => { const [x, z, t] = by(i, s, d); if (take(x, z, r, h)) f(x, z, t) }
const cart = (x, z, t) => { const f = F(x, z, t); fb(f, t, 0, G + .8, 0, 1.8, 1, 1, '#ff9db8'); for (const u of [-.6, .6]) { const [a, b] = f(u, .55); S.wheel.push([a, G + .4, b, 1, 1, 1, t, INK]) } parasol(x, G, z, '#ff5c93'); const [a, b] = f(-.4, .1), [c, d] = f(.4, .1); O(a, G + 1.55, b, .28, '#fff'); O(c, G + 1.55, d, .28, '#ffc928'); const [e, g] = f(0, -1); person(e, G, g, '#fff'); for (const u of [1.8, 2.7]) { const [h, i] = f(u, .2); person(h, G, i) } }
const seller = (x, z) => { person(x, G, z, '#ff5c93'); for (let k = 0; k < 14; k++) { const a = x + rnd(-.9, .9), y = G + rnd(2.8, 4.6), b = z + rnd(-.9, .9); O(a, y, b, .38, BRIGHT[k % 7], 'ball', .46); B((a + x) / 2, (y + 1.3) / 2, (b + z) / 2, .025, y - 1.6, .025, '#fff', 0, 'box') } }
const performer = (x, z, t) => { C(x, G + .06, z, 1.7, .12, '#ffc928'); person(x, G + .12, z, '#b48aff'); O(x, G + 1.95, z, .24, '#e8452c'); for (let k = 0; k < 5; k++) { const a = k / 4 * PI, [c, d] = F(x, z, t)(Math.cos(a) * .9, 0); O(c, G + 2.1 + Math.sin(a) * 1.1, d, .17, BRIGHT[k]) } for (let k = 0; k < 7; k++) { const [a, b] = F(x, z, t)(Math.cos(k / 6 * PI) * 2.8, Math.sin(k / 6 * PI) * 2.3 - .2); if (k % 6) person(a, G, b) } }
let n7 = 0
for (let i = 2950; i < 3330; i += 10) for (const s of [-1, 1]) { const k = n7++ % 14
  near7(i, s, 4, 2.4, 5, (x, z, t) => [() => stall(x, z, t), () => stall(x, z, t), () => cart(x, z, t), () => performer(x, z, t), () => stall(x, z, t), () => { rack(x, G, z, t + H, 6); const [a, b] = F(x, z, t)(3, 0); C(a, G + 1.2, b, .1, 2.4, INK); sign(label('BIKE SHARE', '#2fd0c0', INK), a, G + 2.5, b, t, 2.2, .6, true) }, () => cafe(x, G, z), () => seller(x, z), () => stall(x, z, t), () => { for (const u of [-1.3, 1.3]) { const [a, b] = F(x, z, t)(u, 0); bench(a, G, b, t); person(a, G, b, pick(COLORS), true) } }, () => performer(x, z, t), () => cart(x, z, t), () => cafe(x, G, z), () => stall(x, z, t)][k]()) }
// flower beds, lamps and string lights close to the barrier
for (let i = 2952; i < 3330; i += 12) for (const s of [-1, 1]) { const [x, z, t] = by(i, s, 1.6); if (take(x, z, .9, 1.5)) { B(x, G + .2, z, 3.4, .4, 1.2, '#c98f83', t); for (let k = 0; k < 9; k++) { const [a, b] = F(x, z, t)(-1.4 + k * .35, rnd(-.3, .3)); O(a, G + .55, b, .27, BRIGHT[(k + i) % 7]) } } }
for (const s of [-1, 1]) { let last = null; for (let i = 2956; i < 3330; i += 11) { const [x, z] = by(i, s, 2.9); if (!roadFree(x, z, .3, G, 5)) { last = null; continue } C(x, G + 2.4, z, .09, 4.8, INK); O(x, G + 4.9, z, .2, '#fff3c4', 'orb'); if (last) for (let k = 1; k < 9; k++) { const q = k / 9; O(last[0] + (x - last[0]) * q, G + 4.8 - Math.sin(q * PI) * .8, last[1] + (z - last[1]) * q, .15, BRIGHT[k % 7], 'orb') } last = [x, z] } }
for (let k = 0, n = 0; k < 900 && n < 60; k++) { const x = rnd(-60, 75), z = rnd(-35, 105); if (Math.hypot(x - BX, z - BZ) < 27 || !take(x, z, 1.6)) continue; n++; n % 4 === 0 ? cafe(x, G, z) : n % 4 === 1 ? (bench(x, G, z, rnd(0, 6)), person(x + 1.4, G, z)) : n % 4 === 2 ? (B(x, G + .06, z, 1.8, .08, 1.5, pick(BRIGHT), rnd(0, 6)), person(x - .3, G, z, pick(COLORS), true), person(x + .5, G, z + .3, pick(COLORS), true)) : (person(x, G, z), person(x + .8, G, z + .3)) }

// ---------- pennant strings and tall banners right behind the barrier on the low stretches
for (const [a, b] of [[642, 800], [1726, 2300]]) for (const s of [-1, 1]) { let last = null; for (let i = a + (s > 0) * 6; i < b; i += 12) { const [x, z] = by(i, s, 1.25), y = P[at(i)].y, col = BRIGHT[(i / 12 | 0) % 7]
  if (y > 2 || !roadFree(x, z, .2, G, 6) || riverDist(x, z) < 10) { last = null; continue }
  C(x, G + 2.5, z, .09, 5, '#fff'); O(x, G + 5.1, z, .17, col); if ((i / 12 | 0) % 3 === 0) B(x, G + 3.6, z, .95, 2, .07, col, head[at(i)], 'box')
  if (last) for (let k = 1; k < 8; k++) { const q = k / 8; K(last[0] + (x - last[0]) * q, G + 4.65 - Math.sin(q * PI) * .7, last[1] + (z - last[1]) * q, .22, -.55, BRIGHT[k % 7], 'cone') } last = [x, z] } }
// ---------- finish
flush(S)
{ const tex = new THREE.CanvasTexture(atlas); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(quads.pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(quads.uv, 2)); g.setIndex(quads.idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat('#fff', { map: tex, emissive: '#555', emissiveMap: tex })); scene.add(m) }
if (ay + ah > AH) console.error('atlas full', ay + ah)
return t => { for (const f of anim) f(t) }
}
