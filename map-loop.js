// The real downtown Chicago at true size, built from loop.json (city open data, see make-loop.js). x is east, z is south, in meters from State and Madison.
import { THREE, $, V, clamp, wrap, smooth, COLORS, INK, HALF, NOISE, renderer, scene, sun, sky, LIGHT, paint, words, mat, mesh, box, cyl, ribbon, inst, track } from './kit.js'
import { Walls, sign, sunAt } from './facade.js'
import { plan, raise, dress } from './buildings.js'
import { sides, bed, structure, station, coach } from './elevated.js'
import { landmarks, mirror } from './downtown.js'
import { bash, plain, scatter, ball, clock, folk, tint, CARS, TAXI, BUSES, VANS, PAINT, tree, PROPS } from './things.js'
import { alleys } from './alley.js'
const city = await (await fetch('./loop.json')).json()
let seed = 11; const dice = (a = 0, b = 1) => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return a + ((t ^ t >>> 14) >>> 0) / 4294967296 * (b - a) }, one = a => a[dice(0, a.length) | 0] // same city every time
const pairs = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push([a[i], a[i + 1]]); return o }, tau = Math.PI * 2

// ---------- the course: street corners [x, z, how round]
const LINE = [[286.5, 205, 1], [287, 22, 26], [336, -14, 24], [404, -24, 20], [412, -128, 22], [348, -164, 24], [280, -222, 30], [273, -417, 200], [269, -690, 90], [302, -866, 12], [93, -812, 60], [-148, -804, 13], [-143, -542, 13], [-622, -542, 60], [-742, -432, 60], [-763, -380, 60], [-757, 434, 13], [-369, 430, 13], [-382, -135, 13],
  [-262, -135, 24], [-226, -174, 20], [-166, -174, 20], [-130, -136, 24], [130, -136, 13], [139, 274, 13], [286, 272, 13]]
function round(pts, loop) { // straight lines with arcs at the corners
  const o = [], n = pts.length
  pts.forEach((p, i) => {
    if (!loop && (!i || i === n - 1)) return o.push([p[0], p[1]]); const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), ux = (a[0] - p[0]) / la, uz = (a[1] - p[1]) / la, wx = (b[0] - p[0]) / lb, wz = (b[1] - p[1]) / lb, ang = Math.acos(clamp(ux * wx + uz * wz, -1, 1))
    if (ang > 3.12) return o.push([p[0], p[1]]); const T = Math.tan(ang / 2), t = Math.min(p[2] / T, la * .49, lb * .49), r = t * T, m = Math.hypot(ux + wx, uz + wz), d = r / Math.sin(ang / 2), cx = p[0] + (ux + wx) / m * d, cz = p[1] + (uz + wz) / m * d, a0 = Math.atan2(p[1] + uz * t - cz, p[0] + ux * t - cx), da = wrap(Math.atan2(p[1] + wz * t - cz, p[0] + wx * t - cx) - a0), k = Math.ceil(Math.abs(da) * r / .5) + 1
    for (let j = 0; j <= k; j++) o.push([cx + Math.cos(a0 + da * j / k) * r, cz + Math.sin(a0 + da * j / k) * r])
  }); return o
}
function even(line, gap, loop) { // same line, evenly spaced points
  const l = loop ? [...line, line[0]] : line, c = [0]; for (let i = 1; i < l.length; i++) c.push(c[i - 1] + Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1])); const L = c.at(-1), n = Math.round(L / gap), o = []
  for (let i = 0, j = 0; i < n + (loop ? 0 : 1); i++) { const d = i * L / n; while (j < c.length - 2 && c[j + 1] < d) j++; const f = (d - c[j]) / (c[j + 1] - c[j] || 1); o.push(V(l[j][0] + (l[j + 1][0] - l[j][0]) * f, 0, l[j][1] + (l[j + 1][1] - l[j][1]) * f)) } o.gap = L / n; return o
}
const P = even(round(LINE, true), .926, true), DS = P.gap, N = P.length, at = i => ((Math.round(i) % N) + N) % N
const PX = Float64Array.from(P, p => p.x), PZ = Float64Array.from(P, p => p.z), idx = (x, z, step = 1) => { let b = 0, d = 1e18; for (let i = 0; i < N; i += step) { const q = (PX[i] - x) ** 2 + (PZ[i] - z) ** 2; if (q < d) { d = q; b = i } } return b }, within = (i, a, b, pad = 0) => at(i - a + pad) <= at(b - a) + pad * 2
// heights: the open drawbridge, then Lower Wacker under the street
const b0 = idx(269, -686), b1 = idx(292, -822), mid = Math.round((b0 + b1) / 2), GAPS = [[mid - 7, mid + 7]], UP = 4.6
for (let i = b0; i <= b1; i++) P[i].y = i <= mid ? UP * ((i - b0) / (mid - 7 - b0)) ** 1.2 : UP * .9 * Math.max(0, (b1 - i) / (b1 - mid - 7)) ** 1.1
const t0 = idx(-763, -376), t1 = idx(-758, 392), RAMP = 84, DEEP = 6.9, tunnel0 = t0 + 66, tunnel1 = t1 - 66
for (let i = t0; i <= t1; i++) P[i].y = -DEEP * smooth(Math.min(i - t0, t1 - i) / RAMP)
const inTunnel = i => i >= tunnel0 && i <= tunnel1, sunk = i => i > t0 + 6 && i < t1 - 6, bank = P.map(() => 0), gap = P.map((_, i) => i >= GAPS[0][0] && i <= GAPS[0][1])
const KICKS = [idx(275, -392), idx(20, -809), idx(-420, -542), idx(-374, 190)], lips = [GAPS[0][0] - 1, ...KICKS]
lips.forEach((e, n) => { for (let k = 0; k < 14; k++) P[at(e - k)].y += (n ? 1.4 : 1.7) * (1 - k / 14) ** 2 })
const alley = alleys(city.b, { P, DS, bank, gap, lips, round, even }) // before the road itself: ribbon() follows the last track()
const { Tn, slope, Rt, head, hy, bend } = track(P, DS, bank, gap, lips), open = P.map((_, i) => i > GAPS[0][0] - 3 && i < GAPS[0][1] + 3), splash = -7.1
const near = (x, z) => { const i = idx(x, z, 5); return Math.sqrt((PX[i] - x) ** 2 + (PZ[i] - z) ** 2) }

// ---------- small builders
class Pile { // many flat pieces that share one material
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.col = new THREE.Color() }
  tri(a, b, c, n, ua = [0, 0], ub = [0, 0], uc = [0, 0], col = '#fff') { this.p.push(...a, ...b, ...c); this.n.push(...n, ...n, ...n); this.u.push(...ua, ...ub, ...uc); this.col.set(col); for (let i = 0; i < 3; i++) this.c.push(this.col.r, this.col.g, this.col.b) }
  quad(a, b, c, d, n, col, u0 = 0, v0 = 0, u1 = 1, v1 = 1) { this.tri(a, b, c, n, [u0, v0], [u1, v0], [u1, v1], col); this.tri(a, c, d, n, [u0, v0], [u1, v1], [u0, v1], col) } // a, b along the bottom, c, d back along the top
  done(m, cast = true) { const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2], ['color', this.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); m.vertexColors = true; m.side = THREE.DoubleSide; m.shadowSide = THREE.DoubleSide; return mesh(g, m, 0, 0, 0, scene, cast) }
}
const bars = [], bar = (x0, y0, z0, x1, y1, z1, w, h, c) => bars.push([x0, y0, z0, x1, y1, z1, w, h, c]) // steel: a beam between two points
const cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n)
const at3 = (i, l, y = 0) => { i = at(i); return [P[i].x + Rt[i].x * l, P[i].y + y, P[i].z + Rt[i].z * l] }

// ---------- how much room each stretch of road has
const cells = new Map(), key = (x, z) => (x / 24 | 0) * 1000 + (z / 24 | 0), SKIP = /^CTA|PARK GRILL|PRITZKER|TOWER AT\./
for (const b of city.b) { b.q = pairs(b[3]); b.n = b[2]; b.st = b[0]; b.x = b.q.reduce((a, p) => a + p[0], 0) / b.q.length; b.z = b.q.reduce((a, p) => a + p[1], 0) / b.q.length }
const all = city.b.filter(b => !SKIP.test(b.n) && !(b.st > 4 && b.n === '0 ') && !/^220 WELLS/.test(b.n)); // those are L stations, built further down
 for (const [n, d] of [['WRIGLEY BUILDING NORTH ADDITION', -18], ['WRIGLEY BUILDING', 3], ['TRUMP TOWER', 7]]) for (const b of all) if (b.n === n) { b.z += d; b.q.forEach(p => { p[1] += d }) } // scooted a few meters so the road fits between them
for (const b of all) b.q.forEach((p, i) => { const q = b.q[(i + 1) % b.q.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); for (let k = 0; k <= L; k += 2) { const c = key(p[0] + 5000 + (q[0] - p[0]) * k / L, p[1] + 5000 + (q[1] - p[1]) * k / L); cells.has(c) || cells.set(c, []); cells.get(c).push([p[0] + (q[0] - p[0]) * k / L, p[1] + (q[1] - p[1]) * k / L, b]) } })
const wallsBy = (x, z) => { const o = []; for (const a of [-24, 0, 24]) for (const b of [-24, 0, 24]) o.push(...cells.get(key(x + 5000 + a, z + 5000 + b)) || []); return o }
const hits = new Set(), room = P.map((p, i) => { if (sunk(i)) return [20, 20]; const r = [20, 20]; for (const [x, z, b] of wallsBy(p.x, p.z)) { const f = (x - p.x) * Tn[i].x + (z - p.z) * Tn[i].z; if (Math.abs(f) > 2.2) continue; const l = (x - p.x) * Rt[i].x + (z - p.z) * Rt[i].z, s = l > 0 ? 1 : 0; r[s] = Math.min(r[s], Math.abs(l)); if (Math.abs(l) < HALF + .7) hits.add(b) } return r })
const lim = P.map((_, i) => { if (sunk(i)) return HALF + 1; if (i > b0 - 4 && i < b1 + 4) return HALF + .5; let m = 20; for (let k = -6; k <= 6; k++) m = Math.min(m, ...room[at(i + k)]); return clamp(m - 2.4, HALF + .3, HALF + (Math.abs(bend[i]) > .04 ? .3 : 3.4)) })
for (let k = 0; k < N * 2; k++) { const i = k % N, j = N - 1 - i; lim[i] = Math.min(lim[i], lim[at(i - 1)] + .1); lim[j] = Math.min(lim[j], lim[at(j + 1)] + .1) } // walls never jump sideways
for (const b of hits) if (b.st <= 3) b.gone = true

// ---------- traffic: cars follow real streets, most of the way along the course
const routes = [
  [[290, 620], [286.5, 272, 200], [287, 22, 90], [280, -222, 90], [270, -540, 12], [520, -532]], // up Michigan, then right on Wacker
  [[-22, -1080], [-19, -805, 11], [-148, -804, 12], [-143, -542, 12], [-622, -542, 60], [-742, -432, 60], [-763, -380, 60], [-757, 434, 60], [-752, 640]], // Kinzie, Dearborn, Wacker, Lower Wacker
  [[-1050, 440], [-757, 434, 90], [-369, 430, 12], [-382, -135, 200], [-388, -420]], // Jackson, then up LaSalle
  [[-640, -136], [-382, -135, 90], [130, -136, 12], [139, 274, 200], [143, 560]], // Washington, then under the L on Wabash
  [[-120, 279], [139, 274, 200], [286, 272, 11], [287, 22, 90], [282, -137, 90], [280, -222, 90], [270, -540, 12], [520, -532]]].map(r => { // Adams, then up Michigan
  const l = even(round(r), 1), n = l.length; l.forEach((p, i) => { const q = l[Math.min(i + 1, n - 1)], o = l[Math.max(0, i - 1)]; p.a = Math.atan2(q.x - o.x, q.z - o.z); const j = idx(p.x, p.z), d = Math.hypot(P[j].x - p.x, P[j].z - p.z); p.y = d < 6 ? P[j].y : 0; p.on = d < 6 ? j : -1 }); for (let i = 1; i < n; i++) l[i].y = Math.max(l[i].y, l[i - 1].y - .16); return l })
const spots = new Map(), spot = (x, z) => Math.floor(x / 22) * 4096 + Math.floor(z / 22), passes = (x, z, r, ok) => { for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const p of spots.get(spot(x, z) + i * 4096 + j) || []) if (Math.abs(p.x - x) < r && Math.abs(p.z - z) < r && ok(p)) return true; return false } // is there a street with cars within r (22 at most) of here
routes.forEach((l, r) => l.forEach(p => { const k = spot(p.x, p.z); p.r = r; spots.has(k) ? spots.get(k).push(p) : spots.set(k, [p]) })); routes.forEach((l, r) => l.forEach(p => p.mix = passes(p.x, p.z, 22, q => q.r < r)))
const KIND = [{ w: .95, h: 2.2, t: 1.5 }, { w: .95, h: 2.2, t: 1.6 }, { w: 1.3, h: 6, t: 3.1 }, { w: 1.1, h: 2.8, t: 2.3 }], traffic = []
routes.forEach((path, r) => { let u = dice(4, 30); while (u < path.length - 10) { const x = dice(), k = x < .5 ? 0 : x < .74 ? 1 : x < .84 ? 2 : 3, p = path[u | 0]; if (Math.hypot(p.x - P[0].x, p.z - P[0].z) > 95) traffic.push({ ...KIND[k], k, r, path, u0: u, u, l: r === 0 ? -3.5 : r === 4 ? 3.5 : one([-3.5, 3.5]), v: 8, s: 8, x: 0, y: 0, z: 0, a: 0, c: one(['#ff5c93', '#fff', '#6aa5ff', '#2fd0c0', '#e8452c', '#39415f', '#c9d2da', '#5b6180', '#ff8a3c']) }); u += dice(26, 60) } })
traffic.forEach((c, i) => { const l = traffic.filter(o => o.path === c.path); c.next = l[(l.indexOf(c) + 1) % l.length] })
function drive(dt, riders = []) {
  for (const c of traffic) { // slow down for a slower rider or car in front
    let want = c.v; const n = c.path.length - 2, room = (c.next.u - c.u + n) % n - c.h - c.next.h; if (c.next !== c && room < 5) want = room < 1.5 ? 0 : Math.min(want, c.next.s)
    for (const r of riders) { const x = r.pos.x - c.x, z = r.pos.z - c.z; if (r.dead || r.v > c.s + 1 || x * x + z * z > 200 || Math.abs(r.pos.y - c.y) > 3) continue; const f = x * Math.sin(c.a) + z * Math.cos(c.a) - c.h; if (f > 0 && f < 7 && Math.abs(x * Math.cos(c.a) - z * Math.sin(c.a)) < c.w + .8) want = f < 2.5 ? 0 : Math.min(want, r.v) }
    if (c.path[c.u | 0].mix) for (const o of traffic) { if (o.r >= c.r) break; const x = o.x - c.x, z = o.z - c.z; if (x > 16 || x < -16 || z > 16 || z < -16 || Math.abs(o.y - c.y) > 3) continue; const f = x * Math.sin(c.a) + z * Math.cos(c.a); if (f > 0 && f < c.h + o.h + 5 && Math.abs(x * Math.cos(c.a) - z * Math.sin(c.a)) < c.w + (Math.abs(Math.cos(o.a - c.a)) > .8 ? o.w : o.h) + .6) want = 0 } // give way where routes cross
    c.s += clamp(want - c.s, -20 * dt, 5 * dt); c.u += c.s * dt; if (c.u > n) c.u -= n
    const i = c.u | 0, f = c.u - i, p = c.path[i], q = c.path[i + 1]; c.a = p.a + wrap(q.a - p.a) * f; c.x = p.x + (q.x - p.x) * f - Math.cos(c.a) * c.l; c.z = p.z + (q.z - p.z) * f + Math.sin(c.a) * c.l; c.y = p.y + (q.y - p.y) * f; c.on = p.on; c.lat = c.on < 0 ? 0 : (c.x - P[c.on].x) * Rt[c.on].x + (c.z - P[c.on].z) * Rt[c.on].z; c.p = Math.atan2(c.path[Math.max(0, i - 2)].y - c.path[Math.min(c.path.length - 1, i + 2)].y, 4)
  }
}
const clearRoad = () => { for (const c of traffic) { c.u = c.u0; c.s = c.v } drive(0) }; clearRoad()

// ---------- cross streets
const nice = n => ({ 'LA SALLE': 'LaSalle' }[n] || n.toLowerCase().replace(/(^|\s)\w/g, c => c.toUpperCase())) + (/MICHIGAN|WABASH/.test(n) ? ' Ave' : n === 'WACKER' ? ' Dr' : /^(\w+) ?(PL|CT)$/.test(n) ? '' : ' St'), crossings = []
for (const [cls, name, l] of city.s) { if (cls > 4 || !name) continue; const q = pairs(l); for (let k = 0; k < q.length - 1; k++) { const [a, b] = [q[k], q[k + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L
  for (let i = 0; i < N; i += 3) { const p = P[i], f = (p.x - a[0]) * ux + (p.z - a[1]) * uz; if (f < -3 || f > L + 3 || Math.abs((p.x - a[0]) * uz - (p.z - a[1]) * ux) > 1.6 || Math.abs(Tn[i].x * ux + Tn[i].z * uz) > .5 || P[i].y < -1 || open[i]) continue; if (!crossings.some(c => Math.min(at(c.i - i), at(i - c.i)) < 24)) crossings.push({ i, name, ux, uz }) } } }

// ---------- the ground, painted from the real street map
const WIDE = { 1: 24, 2: 20, 3: 16, 4: 12, 5: 5 }, OWN = { MICHIGAN: 27, WACKER: 10, 'LA SALLE': 17, STATE: 20, COLUMBUS: 22, KINZIE: 16, DEARBORN: 17, WABASH: 17, WASHINGTON: 16, ADAMS: 16, JACKSON: 16 }
const lanes = city.s.map(([c, n, l]) => ({ c, n, q: pairs(l), w: OWN[n] || WIDE[c] || 8 })), corners = new Map(); for (const s of lanes) if (s.c < 5) for (const [p, q] of [[s.q[0], s.q[1]], [s.q.at(-1), s.q.at(-2)]]) { const k = p.map(Math.round).join(); corners.has(k) || corners.set(k, []); corners.get(k).push({ p, q, w: s.w }) }
const rivers = city.r.map(pairs), LAKE = [[905, 2200], [900, 60], [960, -40], [1100, -90], [1215, -180], [1230, -330], [1240, -2200], [3000, -2200], [3000, 2200]], PARK = [[300, -262], [600, -256], [1190, -262], [1090, -95], [940, -40], [880, 90], [880, 1500], [300, 1500]]
const trace = (g, q, shut = true) => { g.beginPath(); q.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); if (shut) g.closePath() }
function streets(g, fine) {
  g.lineJoin = 'round'; g.lineCap = 'butt'; g.fillStyle = '#cdc6c1'; g.fillRect(-3000, -3000, 6000, 6000)
  if (fine) { g.strokeStyle = '#bfb8b4'; g.lineWidth = .1; g.beginPath(); for (let x = -840; x < 500; x += 3) { g.moveTo(x, -970); g.lineTo(x, 530) } for (let z = -970; z < 530; z += 3) { g.moveTo(-840, z); g.lineTo(500, z) } g.stroke() }
  g.fillStyle = '#a6cf83'; trace(g, PARK); g.fill(); if (fine) { g.save(); g.clip(); g.fillStyle = '#9dc87b'; for (let k = 0; k < 40; k++) g.fillRect(300, -262 + k * 24, 700, 12); g.strokeStyle = '#ead9c2'; g.lineWidth = 5; for (const l of [[[300, -130], [480, -40], [600, -140]], [[300, 100], [420, 60], [600, 120]], [[300, 300], [600, 420]], [[300, -200], [600, -215]], [[430, -250], [425, 100]]]) { trace(g, l, false); g.stroke() } g.fillStyle = '#e4d8cd'; g.fillRect(300, -150, 128, 190); g.fillRect(300, 25, 30, 95); g.restore() }
  g.globalCompositeOperation = 'destination-out'; for (const r of rivers) { trace(g, r); g.fill(); g.lineWidth = .8; g.stroke() } trace(g, LAKE); g.fill(); g.globalCompositeOperation = 'source-over'
  for (const [col, extra] of [['#ece6df', 1.4], ['#666b80', 0]]) for (const s of lanes) { g.strokeStyle = s.c === 5 && !extra ? '#8b8a96' : col; g.lineWidth = s.w + extra; g.lineCap = 'round'; trace(g, s.q, false); g.stroke() } g.lineCap = 'butt'
  if (fine) {
    for (const s of lanes) if (s.c < 5) { g.setLineDash([3, 6]); g.strokeStyle = '#fff'; g.lineWidth = .22; for (const o of s.w > 15 ? [-s.w / 4, s.w / 4] : []) { g.beginPath(); s.q.forEach((p, i) => { const q = s.q[Math.min(i + 1, s.q.length - 1)], r = s.q[Math.max(i - 1, 0)], L = Math.hypot(q[0] - r[0], q[1] - r[1]) || 1; g.lineTo(p[0] - (q[1] - r[1]) / L * o, p[1] + (q[0] - r[0]) / L * o) }); g.stroke() } g.setLineDash([]); g.strokeStyle = '#ffc928'; g.lineWidth = .25; trace(g, s.q, false); g.stroke() }
    for (const l of corners.values()) { if (l.length < 3) continue; const most = Math.max(...l.map(e => e.w)); g.fillStyle = '#666b80'; g.beginPath(); g.arc(l[0].p[0], l[0].p[1], most / 2, 0, 7); g.fill(); for (const e of l) { const L = Math.hypot(e.q[0] - e.p[0], e.q[1] - e.p[1]); if (L < 26) continue; g.save(); g.translate(...e.p); g.rotate(Math.atan2(e.q[1] - e.p[1], e.q[0] - e.p[0])); g.fillStyle = '#666b80'; g.fillRect(0, -e.w / 2, most / 2 + 6.5, e.w); g.fillStyle = '#fff'; for (let y = -e.w / 2 + .5; y < e.w / 2 - .5; y += 1.3) g.fillRect(most / 2 + 1.2, y, 3, .65); g.fillRect(most / 2 + 5.6, -e.w / 2, .45, e.w); g.restore() } }
    g.fillStyle = '#b9b0ac'; g.fillRect(-250, -206, 104, 60); g.strokeStyle = '#a49b98'; g.lineWidth = .15; for (let x = -250; x < -146; x += 4) { g.beginPath(); g.moveTo(x, -206); g.lineTo(x, -146); g.stroke() } // Daley Plaza
  }
  g.globalCompositeOperation = 'destination-out'; { const a = P[b0 + 12], b = P[b1 - 14]; g.lineWidth = 40; g.beginPath(); g.moveTo(a.x, a.z); g.lineTo(b.x, b.z); g.stroke() } // the raised bridge is built, not painted
  for (const [a, b] of [[t0, tunnel0], [tunnel1, t1]]) { g.lineWidth = (HALF + 1) * 2; g.beginPath(); for (let i = a; i <= b; i++) g.lineTo(P[i].x, P[i].z); g.stroke() } g.globalCompositeOperation = 'source-over'
}
const ground = o => { const m = mat('#fff', { alphaTest: .5, ...o }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 at;').replace('#include <begin_vertex>', '#include <begin_vertex>\nat = (modelMatrix * vec4(position, 1.)).xz;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 at;\n' + NOISE).replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 c = diffuseColor.rgb; float px = length(fwidth(at)), close = 1. - smoothstep(.02, .16, px), mid = 1. - smoothstep(.2, 1.4, px), big = vn(at * .045), fine = vn(at * 1.7), grain = h2(floor(at * 14.));
  float green = step(c.r * 1.15, c.g) * step(c.b * 1.5, c.g), dark = (1. - green) * step(c.r * 1.05, c.b), pale = (1. - green) * (1. - dark) * step(c.r * .55, c.b) * (1. - step(.93, c.g));
  float blade = vn(at * 5.) * .5 + vn(at * 13.) * .5; vec3 turf = c * mix(vec3(.62, .72, .55), vec3(.95, .93, .8), big) * (1. + (blade - .5) * .7 * close) * (1. + (fine - .5) * .3 * mid); turf = mix(turf, vec3(.36, .28, .13), smoothstep(.7, .88, vn(at * .21)) * .4);
  vec2 j = abs(fract(at / 1.5) - .5); float seam = smoothstep(.012 + px, .004, .5 - max(j.x, j.y)), tone = h2(floor(at / 1.5));
  vec3 walk = c * mix(vec3(.66, .64, .62), vec3(.84, .81, .77), big) * (1. + (tone - .5) * .16 * mid) * (1. - .34 * seam * close) * (1. + (grain - .5) * .08 * close) * (1. - .12 * smoothstep(.6, .8, fine) * mid);
  vec3 road = c * (.86 + .24 * big) * (1. + (fine - .5) * .16 * mid) * (1. + (grain - .5) * .2 * close) * (1. - .2 * smoothstep(.024, .0, abs(vn(at * .8 + 9.) - .5)) * step(.5, vn(at * .12)) * close);
  diffuseColor.rgb = green > .5 ? turf : dark > .5 ? road : pale > .5 ? walk : c; }`) }; return m }
const GX = -840, GZ = -970, TW = 670, TH = 750
for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) { const px = 3072, t = paint(px, Math.round(px * TH / TW), (g, w) => { const k = w / TW; g.scale(k, k); g.translate(-GX - a * TW, -GZ - b * TH); streets(g, true) }); const m = mesh(new THREE.PlaneGeometry(TW, TH).rotateX(-Math.PI / 2), ground({ map: t }), GX + (a + .5) * TW, -.06, GZ + (b + .5) * TH, scene, false); t.onUpdate = () => { t.image.width = 1; t.onUpdate = null } }
mesh(new THREE.PlaneGeometry(4400, 4400).rotateX(-Math.PI / 2), ground({ map: paint(4096, 4096, (g, w) => { const k = w / 4400; g.scale(k, k); g.translate(2200, 2200); streets(g, false); g.clearRect(GX + 1, GZ + 1, TW * 2 - 2, TH * 2 - 2) }) }), 0, -.09, 0, scene, false)
const water = new THREE.MeshPhongMaterial({ color: '#2f9c97', shininess: 90, specular: '#ffe9d9' }); mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), water, 0, splash - .1, 0, scene, false)
{ const p = new Pile(), stone = paint(256, 128, (g, w, h) => { g.fillStyle = '#d8cfc6'; g.fillRect(0, 0, w, h); g.fillStyle = '#c4bab2'; for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) g.fillRect(x * 64 + (y % 2) * 32, y * 32, 62, 1.5); g.fillStyle = '#6f8f80'; g.globalAlpha = .5; g.fillRect(0, h - 18, w, 18) }, true); stone.wrapS = stone.wrapT = THREE.RepeatWrapping
  for (const [x0, z0, x1, z1] of city.w) { const L = Math.hypot(x1 - x0, z1 - z0); p.quad([x0, splash - 1, z0], [x1, splash - 1, z1], [x1, .5, z1], [x0, .5, z0], [(z1 - z0) / L, 0, -(x1 - x0) / L], '#fff', 0, 0, L / 14, 1); if (near((x0 + x1) / 2, (z0 + z1) / 2) > 13 && near(x0, z0) > 13 && near(x1, z1) > 13) { bar(x0, 1.2, z0, x1, 1.2, z1, .1, .1, INK); bar(x0, .55, z0, x1, .55, z1, .5, .3, '#ded5cc'); for (let k = 0; k < L; k += 3) bar(x0 + (x1 - x0) * k / L, .5, z0 + (z1 - z0) * k / L, x0 + (x1 - x0) * k / L, 1.2, z0 + (z1 - z0) * k / L + .01, .08, .08, INK) } } p.done(mat('#fff', { map: stone })) }

// ---------- the road
const tar = (line, side = '#fff') => paint(512, 512, (g, w, h) => { g.fillStyle = '#5b6078'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { g.fillStyle = dice() < .5 ? '#555a72' : '#646a82'; g.fillRect(dice(0, w), dice(0, h), 3, 3) } g.strokeStyle = '#4b5066'; g.lineWidth = 2.5; for (let i = 0; i < 6; i++) { g.beginPath(); let x = dice(40, w - 40), y = dice(0, h); g.moveTo(x, y); for (let k = 0; k < 7; k++) g.lineTo(x += dice(-26, 26), y += dice(4, 26)); g.stroke() } g.fillStyle = '#545970'; g.fillRect(dice(60, 300), dice(60, 300), 120, 90); g.fillStyle = side; g.fillRect(10, 0, 7, h); g.fillRect(w - 17, 0, 7, h); g.fillStyle = line; g.fillRect(w / 2 - 8, 0, 5, h); g.fillRect(w / 2 + 3, 0, 5, h); g.globalAlpha = .75; g.fillStyle = '#fff'; g.fillRect(w * .27, 0, 5, h * .4); g.fillRect(w * .73, 0, 5, h * .4) }, true)
const grate = paint(256, 256, (g, w, h) => { g.fillStyle = '#6d7386'; g.fillRect(0, 0, w, h); g.fillStyle = '#4c5165'; for (let x = 0; x < 32; x++) for (let y = 0; y < 32; y++) g.fillRect(x * 8 + 2, y * 8 + 2, 5, 5); g.fillStyle = '#ffc928'; g.fillRect(w / 2 - 3, 0, 6, h); g.fillRect(4, 0, 6, h); g.fillRect(w - 10, 0, 6, h) }, true)
const slabs = (a, b) => paint(256, 256, (g, w, h) => { g.fillStyle = '#9c8d84'; g.fillRect(0, 0, w, h); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = one([a, a, b]); g.fillRect(x * 32, y * 32, 31, 31) } }, true), ply = paint(256, 256, (g, w, h) => { for (let y = 0; y < 8; y++) { g.fillStyle = y % 2 ? '#e0b173' : '#d6a565'; g.fillRect(0, y * 32, w, 31) } g.fillStyle = '#ff5c93'; for (let x = 0; x < 4; x++) { g.beginPath(); g.moveTo(x * 64 + 8, 200); g.lineTo(x * 64 + 32, 120); g.lineTo(x * 64 + 56, 200); g.fill() } }, true)
const bean0 = idx(306, 8), bean1 = idx(300, -205), pl0 = idx(-248, -148), pl1 = idx(-144, -148), db0 = idx(-146, -652), db1 = idx(-144, -562), solid = i => !gap[i] && !gap[at(i + 1)], kick = i => KICKS.some(k => within(i, k - 13, k))
const surf = P.map((_, i) => kick(i) ? 5 : within(i, bean0, bean1) ? 1 : within(i, pl0, pl1) ? 2 : (i >= b0 && i <= b1) || within(i, db0, db1) ? 3 : inTunnel(i) ? 4 : 0)
;[tar('#ffc928'), slabs('#cfbbad', '#c2ac9d'), slabs('#b3a9a6', '#aaa09d'), grate, tar('#ffc928', '#ffc928'), ply].forEach((map, s) => ribbon(P, Rt, -HALF, HALF, 0, 0, mat('#fff', { map }), i => solid(i) && surf[i] === s))
const lane = mat('#4fa07c'), zebra = paint(512, 8, g => { g.clearRect(0, 0, 512, 8); g.fillStyle = '#fff'; for (let x = 0; x < 14; x++) g.fillRect(x * 36 + 12, 0, 18, 8) })
const zeb = new Set(crossings.flatMap(c => [-1, 1].flatMap(s => [0, 1, 2].map(k => at(c.i + s * 11 + k))))); ribbon(P, Rt, -HALF, HALF, .025, .025, mat('#fff', { map: zebra, alphaTest: .5 }), i => zeb.has(i) && solid(i) && !kick(i))
const crossed = [0, 1].map(s => P.map((_, i) => { const [x, , z] = at3(i, (s ? 1 : -1) * lim[i]); return !sunk(i) && passes(x, z, 6, p => p.on < 0) })), cones = []
for (const [k, s] of [[0, -1], [1, 1]]) {
  const rail = i => solid(i) && !open[i] && !inTunnel(i) && !crossed[k][i] && !(s < 0 && alley.gate[i])
  ribbon(P, Rt, s * HALF, i => s * lim[i], .02, .02, lane, i => solid(i) && !inTunnel(i) && !(s < 0 && alley.gate[i])); ribbon(P, Rt, i => s * lim[i], i => s * lim[i], .02, i => -P[i].y - .1, mat('#b9a79f'), i => solid(i) && P[i].y > .05 && !(i > b0 && i < b1), true, true)
  ribbon(P, Rt, i => s * lim[i], i => s * lim[i], .05, .95, mat('#ffffff'), rail, true, true); ribbon(P, Rt, i => s * (lim[i] - .02), i => s * (lim[i] - .02), .45, .72, mat('#ff5c93'), rail)
  ribbon(P, Rt, i => s * lim[i], i => s * lim[i], 0, .38, mat('#ffc928'), i => solid(i) && !inTunnel(i) && crossed[k][i] && i % 4 < 2, true, true); ribbon(P, Rt, i => s * lim[i], i => s * lim[i], 0, .38, mat(INK), i => solid(i) && !inTunnel(i) && crossed[k][i] && i % 4 > 1, true, true) // a low curb cars roll over
  for (let i = 0; i < N; i += 2) if (crossed[k][i] && !open[i] && !inTunnel(i)) cones.push(at3(i, s * lim[i]))
}
inst(bash([[cone(.24, .85), '#ff6a2b', 0, .43], [cyl(.17, .2, .14), '#fff', 0, .42], [box(.6, .08, .6), '#ff6a2b', 0, .04]]), plain(), cones)
{ const lids = []; for (let k = 0; k < 170; k++) { const i = dice(0, N) | 0; if (surf[i] === 0) lids.push([...at3(i, dice(-6.5, 6.5), .03), 1, 1, 1, dice(0, 6)]) } inst(new THREE.CircleGeometry(.55, 14).rotateX(-Math.PI / 2), mat('#fff', { map: paint(64, 64, g => { g.fillStyle = '#3d4258'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#6a7088'; g.lineWidth = 3; for (let r = 8; r < 32; r += 7) { g.beginPath(); g.arc(32, 32, r, 0, 7); g.stroke() } }) }), lids, false) }

// ---------- buildings
const blocks = new Map(), WS = (x, z) => { const k = Math.floor(x / 260) + ',' + Math.floor(z / 260); return blocks.get(k) || blocks.set(k, new Walls(4096)).get(k) }, W = new Walls(8192) // one piece per part of town, one for the L
all.forEach((b, k) => { b.yr = b[1]; b.f = b[4]; b.known = b[5]; if (b.gone) return; const w = WS(plan(b, k).x, b.z); raise(b, w); if (near(b.x, b.z) < 420) dress(b, w) })

// ---------- the L
const LY = 7.2, rail3 = (l, loop) => { const q = even(round(l, loop), 1, loop); q.forEach(p => p.y = LY); return sides(q, loop) }, loopL = rail3([[-506, -414, 16], [132, -415, 16], [146, 566, 16], [-490, 571, 16]], true), lines = [loopL, rail3([[-507, -420], [-511, -774, 90], [-513, -1300]]), rail3([[-513, -413], [-1300, -411]]), rail3([[146, 580], [146, 720, 90], [80, 860, 90], [82, 1300]])]
const steel = '#7b6557', legal = (x, z) => { const j = idx(x, z, 5); return near(x, z) > (sunk(j) ? HALF + 2 : lim[at(j)] + .35) }
const within2 = (o, x, z) => { let c = false; for (let a = 0, b = o.length - 1; a < o.length; b = a++) if (o[a][1] > z !== o[b][1] > z && x < (o[b][0] - o[a][0]) * (z - o[a][1]) / (o[b][1] - o[a][1]) + o[a][0]) c = !c; return c }, wet = (x, z) => rivers.some(o => within2(o, x, z)), built = (x, z) => all.some(b => !b.gone && Math.abs(b.x - x) < 90 && Math.abs(b.z - z) < 90 && within2(b.q, x, z))
const onPlatform = [], ALL5 = ['Brown', 'Green', 'Orange', 'Pink', 'Purple'], WELLS = ['Brown', 'Orange', 'Pink', 'Purple'], nearest = (q, x, z) => q.reduce((b, p, i) => (p.x - x) ** 2 + (p.z - z) ** 2 < (q[b].x - x) ** 2 + (q[b].z - z) ** 2 ? i : b, 0)
for (const q of lines) { bed(q); structure(W, q, (i, s) => { const p = q[i], r = q.R[i]; if (wet(p.x, p.z)) return 0; for (let l = 5.2; l < 13; l += .4) if (legal(p.x + r.x * l * s, p.z + r.z * l * s)) return l; return 0 }) }
for (const [q, x, z, name, on, look] of [[loopL, 141, 262, 'Adams/Wabash', ALL5], [loopL, 134, -136, 'Washington/Wabash', ALL5, 'wave'], [loopL, -3, -415, 'State/Lake', ALL5], [loopL, -256, -415, 'Clark/Lake', [...ALL5, 'Blue'], 'modern'], [loopL, -501, -77, 'Washington/Wells', WELLS, 'modern'], [loopL, -492, 342, 'Quincy/Wells', WELLS], [loopL, -326, 571, 'LaSalle/Van Buren', WELLS], [loopL, -34, 566, 'Harold Washington Library', WELLS, 'modern'], [lines[1], -511, -774, 'Merchandise Mart', ['Brown', 'Purple'], 'modern'], [lines[2], -1158, -411, 'Clinton', ['Green', 'Pink']]]) onPlatform.push(...station(W, q, nearest(q, x, z), name, on, { look, free: (x, z) => legal(x, z) && !built(x, z) && !alley.clear(x, z) }))
const trains = inst(coach(bash), plain(), Array(24).fill([0, 0, 0])), dummy = new THREE.Object3D(); dummy.rotation.order = 'YXZ'

// ---------- bridges over the river
const rust = '#a2453c'
for (const [name, x0, z0, x1, z1] of city.g) { if (name === 'MICHIGAN' || near((x0 + x1) / 2, (z0 + z1) / 2) > 520 || /LAKE SHORE/.test(name)) continue; const L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, on = name === 'DEARBORN', w = on ? HALF + 1.6 : (OWN[name] || 14) / 2 + .8, n = Math.round(L / 7)
  for (const s of [-1, 1]) for (let k = 0; k < n; k++) { const p = (j, y) => { const d = -4 + (L + 8) * j / n; return [x0 + ux * d - uz * w * s, y, z0 + uz * d + ux * w * s] }, top = j => 1.5 + 2.6 * Math.abs(2 * j / n - 1) ** 1.5; bar(...p(k, -.7), ...p(k + 1, -.7), .5, 1.5, rust); bar(...p(k, top(k)), ...p(k + 1, top(k + 1)), .4, .45, rust); bar(...p(k, 0), ...p(k, top(k)).map((v, i) => i === 2 ? v + .01 : v), .3, .3, rust); bar(...p(k, 0), ...p(k + 1, top(k + 1)), .22, .22, rust) }
  if (near(x0, z0) < 300) for (const [x, z, s] of [[x0, z0, -1], [x1, z1, 1]]) { const X = x - uz * (w + 4) + ux * s * 5, Z = z + ux * (w + 4) + uz * s * 5; if (near(X, Z) > 15) { mesh(bash([[box(5, 7, 5), '#e3d5c0', 0, 3.4], [box(5.6, .5, 5.6), '#f3e9da', 0, 7], [cone(4.2, 3, 4), '#5f8f86', 0, 8.6, 0, 0, .785], [box(5.1, 1.7, 3.4), '#4d6480', 0, 4.8], [box(3.4, 1.7, 5.1), '#4d6480', 0, 4.8]]), plain(), X, 0, Z) } } }
for (const [a, b, s0] of [[b0 - 6, GAPS[0][0], 1], [GAPS[0][1] + 1, b1 + 6, -1]]) { const on = i => i >= a && i < b; for (const s of [-1, 1]) { // Michigan Avenue, open for boats
    const o = i => s * (lim[i] + .3), H = i => 1.2 + 2.2 * smooth(Math.min(i - a, b - i) / 14); ribbon(P, Rt, o, o, -1.7, .2, mat(rust), on, true, true); ribbon(P, Rt, i => s * (lim[i] + .2), i => s * (lim[i] + .8), H, H, mat(rust), on, true, true); ribbon(P, Rt, o, o, i => H(i) - .4, H, mat(rust), on, true, true)
    for (let i = a; i < b - 4; i += 5) { bar(...at3(i, o(i), 0), ...at3(i + .01, o(i) + .01, H(i)), .28, .28, rust); bar(...at3(i, o(i), 0), ...at3(i + 5, o(i + 5), H(i + 5)), .2, .2, rust); if (i % 10 < 5) bar(...at3(i, -lim[i], -1.5), ...at3(i, lim[i], -1.5), .5, .5, rust) } }
  ribbon(P, Rt, i => -lim[i], i => lim[i], -1.2, -1.2, mat('#7d352e'), on, true, true); const e = s0 > 0 ? b : a - 1; for (const s of [-1, 1]) mesh(box(.5, .5, .5), new THREE.MeshBasicMaterial({ color: '#ff3b3b' }), ...at3(e, s * lim[at(e)], 1.4)) }
for (const [i, s] of [[b0 - 8, -1], [b0 - 8, 1], [b1 + 8, -1], [b1 + 8, 1]]) { const [x, , z] = at3(i, s * 15); if (legal(x, z)) { const m = mesh(bash([[box(7, 11, 7), '#e8dcc7', 0, 5.4], [box(8, .7, 8), '#f7efe0', 0, 11], [box(6, 2.4, 6), '#e8dcc7', 0, 12.4], [cone(5.2, 3.4, 4), '#8d9aa6', 0, 15.2, 0, 0, .785], [box(7.1, 3, 3), '#4d6480', 0, 6.4], [box(3, 3, 7.1), '#4d6480', 0, 6.4], [box(7.3, .5, 7.3), '#f7efe0', 0, 3]]), plain(), x, 0, z); m.rotation.y = head[i] } }

// ---------- Lower Wacker
{ const wall = paint(512, 256, (g, w, h) => { g.fillStyle = '#8d8794'; g.fillRect(0, 0, w, h); g.fillStyle = '#7b7584'; for (let x = 0; x < 4; x++) { g.fillRect(x * 128, 0, 4, h); g.fillRect(x * 128 + 30, 60, 70, 110) } g.fillStyle = '#ffc928'; g.fillRect(0, h - 40, w, 10); g.fillStyle = 'rgba(40,36,60,.35)'; for (let i = 0; i < 12; i++) g.fillRect(dice(0, w), 0, dice(3, 9), dice(40, 190)) }, true)
  const glow = c => new THREE.MeshBasicMaterial({ color: c }), low = i => i >= t0 && i <= t1, m = mat('#fff', { map: wall, emissive: '#3a2a20' }); wall.repeat.set(1, 1)
  for (const s of [-1, 1]) { ribbon(P, Rt, i => s * lim[i], i => s * lim[i], 0, i => inTunnel(i) ? 5.6 : -P[i].y, mat('#a59cab', { emissive: '#30242a' }), low, true, true); ribbon(P, Rt, i => s * (lim[i] - .05), i => s * (lim[i] - .05), .2, 1.1, mat('#ffc928'), low); ribbon(P, Rt, i => s * (lim[i] - .06), i => s * (lim[i] - .06), .5, .8, mat(INK), i => low(i) && i % 6 < 3)
    ribbon(P, Rt, s * 4.6, s * 4.1, 5.25, 5.25, glow('#ffb45c'), i => inTunnel(i) && i % 12 < 7); ribbon(P, Rt, i => s * (lim[i] - .08), i => s * (lim[i] - .08), 4.2, 4.45, glow('#6dffb0'), i => inTunnel(i) && i % 18 < 13)
    ribbon(P, Rt, i => s * (lim[i] + .2), i => s * (lim[i] + .7), i => 1 - P[i].y, i => 1 - P[i].y, mat('#d8cfc6'), i => low(i) && !inTunnel(i), true, true); ribbon(P, Rt, i => s * (lim[i] + .7), i => s * (lim[i] + .7), i => 1 - P[i].y, i => -P[i].y - .1, mat('#d8cfc6'), i => low(i) && !inTunnel(i), true, true); ribbon(P, Rt, i => s * (lim[i] + .15), i => s * (lim[i] + .15), i => 1 - P[i].y, i => -P[i].y - .1, mat('#d8cfc6'), i => low(i) && !inTunnel(i))
    for (let i = tunnel0 + 4; i < tunnel1; i += 9) bar(...at3(i, s * (lim[i] - .25), 0), ...at3(i, s * (lim[i] - .25) + .01, 5.4), .8, .8, '#b9aeb8') }
  ribbon(P, Rt, i => -lim[i] - 1, i => lim[i] + 1, 5.5, 5.5, mat('#8a8290', { emissive: '#3a2a1c' }), inTunnel, true, true); for (let i = tunnel0; i < tunnel1; i += 9) bar(...at3(i, -lim[i], 5.2), ...at3(i, lim[i], 5.2), .8, .6, '#a59cab')
  for (const [i, d] of [[tunnel0, -1], [tunnel1, 1]]) { const o = new THREE.Group(); o.position.set(P[i].x, 0, P[i].z); o.rotation.y = head[i] + (d > 0 ? Math.PI : 0); scene.add(o); mesh(box(HALF * 2 + 4, 2.6, 1), mat('#d8cfc6'), 0, -.2, 0, o); if (d < 0) { const f = mesh(new THREE.PlaneGeometry(15, 1.9), mat('#fff', { map: words('LOWER WACKER', '#2f8f6a', '#fff') }), 0, -.1, -.55, o, false); f.rotation.y = Math.PI } } }

// ---------- Millennium Park, the Art Institute, Daley Plaza
const bean = landmarks({ bar, water, dice })

// ---------- everything on the sidewalks
const people = [[], [], []], lamps = [], trees = [], bits = { box: [], bin: [], hyd: [], bench: [], stop: [], rack: [] }, dry = (x, z) => !rivers.some(o => { let c = false; for (let a = 0, b = o.length - 1; a < o.length; b = a++) if (o[a][1] > z !== o[b][1] > z && x < (o[b][0] - o[a][0]) * (z - o[a][1]) / (o[b][1] - o[a][1]) + o[a][0]) c = !c; return c }), busy = (x, z) => passes(x, z, 6.3, () => true)
const free = (i, s, l) => { i = at(i); const [x, , z] = at3(i, s * l); return !sunk(i) && !alley.clear(x, z) && !(i > b0 - 12 && i < b1 + 12) && room[i][s > 0 ? 1 : 0] > l + .5 && near(x, z) > l - .8 && !(l > lim[i] + 1.5 && (i % 24 < 5 || i % 24 > 19 || Math.abs(i % 24 - 12) < 5)) && !crossed[s > 0 ? 1 : 0][i] && !crossings.some(c => Math.min(at(c.i - i), at(i - c.i)) < 10) && dry(x, z) && !(x > 299 && x < 334 && z > 20 && z < 330) && Math.hypot(x - 364, z + 78) > 15 && Math.hypot(x + 196, z + 151) > 9 }
const put = (list, i, s, l, extra = []) => { if (!free(i, s, l)) return; const [x, , z] = at3(i, s * l); list.push([x, 0, z, 1, 1, 1, head[at(i)] + (s > 0 ? -1.5708 : 1.5708), ...extra]) }
for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const e = lim[i], party = within(i, N - 50, 60) || within(i, b0 - 60, b0) || within(i, KICKS[3] - 30, KICKS[3] + 40) || within(i, KICKS[2] - 20, KICKS[2] + 40)
  if (dice() < (party ? .8 : .24)) put(people[dice(0, 3) | 0], i, s, e + dice(.9, party ? 2 : Math.max(1.2, Math.min(4, room[i][s > 0 ? 1 : 0] - e - .6))))
  if (i % 24 === (s > 0 ? 0 : 12)) put(lamps, i, s, e + .8); if (i % 17 === 5 && room[i][s > 0 ? 1 : 0] > e + 3) put(trees, i, s, e + 1.9)
  if (i % 41 === 9 + s) put(bits.box, i, s, e + .8); if (i % 53 === 20 + s) put(bits.bin, i, s, e + .8); if (i % 61 === 30 + s) put(bits.hyd, i, s, e + .7); if (i % 97 === 50 + s) put(bits.stop, i, s, e + 2); if (i % 71 === 40 + s) put(bits.rack, i, s, e + 1.2) }
const flagTex = paint(256, 160, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#8fd0ea'; g.fillRect(0, 24, w, 26); g.fillRect(0, 110, w, 26); g.fillStyle = '#e8222c'; for (let k = 0; k < 4; k++) { g.beginPath(); for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6, r = j % 2 ? 7 : 19; g.lineTo(50 + k * 52 + Math.sin(a) * r, 80 - Math.cos(a) * r) } g.fill() } })
scatter(PROPS.lamp, plain(), lamps); inst(new THREE.PlaneGeometry(1.3, .82), mat('#fff', { map: flagTex, side: THREE.DoubleSide }), lamps.filter((_, i) => i % 2).map(([x, , z, , , , r]) => [x + Math.cos(r) * .76, 4.6, z - Math.sin(r) * .76, 1, 1, 1, r]), false)
scatter(PROPS.planter, plain(), trees)
for (let k = 0; k < 4200 && trees.length < 760; k++) { const x = dice(302, 860), z = dice(-250, 900); if (near(x, z) > 17 && !(x > 436 && x < 560 && z > -215 && z < 5) && !all.some(b => /ART INST|HARRIS/.test(b.n) && Math.abs(b.x - x) < 135 && Math.abs(b.z - z) < 135) && !(x > 574 && x < 600) && !(x < 345 && z > 15 && z < 330) && !(x < 440 && z < 45 && z > -160)) trees.push([x, 0, z, dice(1.2, 2), 1, 1, dice(0, 6)]) }
tree(trees.map(([x, , z, s, , , r], i) => s > 1 ? [x, 0, z, s * .95, r] : [x, .5, z, .8 + i % 5 * .06, i]))
scatter(PROPS.news, plain(), bits.box); scatter(PROPS.bin, plain(), bits.bin); scatter(PROPS.hydrant, plain(), bits.hyd); scatter(PROPS.stop, plain(), bits.stop); scatter(PROPS.divvy, plain(), bits.rack)
const crowd = people.map((l, k) => { const g = new THREE.Group(); scene.add(g); folk(l.map(([x, y, z, , , , r]) => [x, y, z, r]), k, g); return g }); folk(onPlatform); const fans = people.flat().map(([x, , z]) => [x, z])
// traffic lights, street name signs, and cars waiting at each corner
const waiting = [], poles = [], named = new Pile(), list = [...new Set(crossings.map(c => c.name))], signTex = paint(512, Math.max(1, list.length) * 64, (g, w) => list.forEach((n, k) => { g.fillStyle = '#2f8f6a'; g.fillRect(0, k * 64, w, 64); g.strokeStyle = '#fff'; g.lineWidth = 4; g.strokeRect(5, k * 64 + 5, w - 10, 54); g.fillStyle = '#fff'; g.font = '700 40px Rubik,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nice(n), w / 2, k * 64 + 34) }))
for (const { i, name, ux, uz } of crossings) { const e = at(i + 13), s = room[e][1] > lim[e] + 1.2 ? 1 : -1, k = list.indexOf(name), n = list.length, [x, y, z] = at3(e, s * (lim[e] + .7)), [x2, , z2] = at3(e, s * 2.2); if (P[e].y < .5 && dry(x, z)) { bar(x, 0, z, x, 7.2, z + .01, .28, .28, INK); bar(x, 6.7, z, x2, 6.7, z2, .16, .16, INK); poles.push([x2, 5.9, z2, 1, 1, 1, head[e] + Math.PI], [(x + x2) / 2, 5.9, (z + z2) / 2, 1, 1, 1, head[e] + Math.PI])
    const a = at3(e, s * 7 - 1.9, 7.55), b = at3(e, s * 7 + 1.9, 7.55), o = [Tn[e].x * -.12, Tn[e].z * -.12]; named.quad([a[0] + o[0], 7, a[2] + o[1]], [b[0] + o[0], 7, b[2] + o[1]], [b[0] + o[0], 7.95, b[2] + o[1]], [a[0] + o[0], 7.95, a[2] + o[1]], [-Tn[e].x, 0, -Tn[e].z], '#fff', 0, 1 - (k + 1) / n, 1, 1 - k / n) }
  for (const d of [-1, 1]) for (let q = 0; q < 3; q++) { const f = lim[i] + 6.5 + q * 6.2, X = P[i].x + ux * d * f + uz * 2.6 * d, Z = P[i].z + uz * d * f - ux * 2.6 * d; if (dice() < .72 && !busy(X, Z) && near(X, Z) > 15 && dry(X, Z)) waiting.push([X, 0, Z, 1, 1, 1, Math.atan2(-ux * d, -uz * d), one(['#ff5c93', '#ffc928', '#6aa5ff', '#fff', '#2fd0c0', '#e8452c', '#39415f', '#ffc928'])]) } }
inst(bash([[box(.5, 1.5, .4), '#ffc928', 0, 0], [ball(.17), '#ff3b3b', 0, .45, .2], [ball(.17), '#5a5030', 0, 0, .2], [ball(.17), '#36593f', 0, -.45, .2]]), plain(), poles); named.done(mat('#fff', { map: signTex }), false)
const parked = []; for (const s of lanes) { if (s.c < 3 || s.c > 4) continue; for (let k = 0; k < s.q.length - 1; k++) { const [a, b] = [s.q[k], s.q[k + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; for (let d = 18; d < L - 18; d += 6.4) for (const o of [-1, 1]) { const x = a[0] + ux * d - uz * o * (s.w / 2 - 1.2), z = a[1] + uz * d + ux * o * (s.w / 2 - 1.2), q = near(x, z); if (q > 16 && q < 210 && dice() < .55 && dry(x, z) && !busy(x, z)) parked.push([x, 0, z, 1, 1, 1, Math.atan2(ux * o, uz * o), one(['#ff5c93', '#ffc928', '#6aa5ff', '#fff', '#2fd0c0', '#e8452c', '#39415f', '#c9d2da', '#5b6180'])]) } } }
const MODELS = [CARS[0], TAXI, BUSES, VANS], still = [...parked, ...waiting]; CARS.forEach((g, k) => scatter(g, tint(), still.filter((_, i) => i % 4 === k).map((c, i) => [...c.slice(0, 7), PAINT[(i * 5 + k) % PAINT.length]]))); const fleet = MODELS.map((g, k) => { const l = traffic.filter(c => c.k === k); l.forEach((c, n) => c.n = n); return inst(g, tint(), l.map((c, i) => [0, 0, 0, 1, 1, 1, 0, PAINT[i * 5 % PAINT.length]])) }) // moving cars cast no fixed shadow
fleet.forEach(f => { f.castShadow = false }); trains.castShadow = false; const under = inst(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2a2440', transparent: true, opacity: .34, depthWrite: false }), traffic.map(() => [0, 0, 0]), false)
// corner arrows, banners over the road
const arrow = paint(128, 128, g => { g.fillStyle = INK; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#ffc928'; g.lineWidth = 22; g.beginPath(); g.moveTo(42, 22); g.lineTo(86, 64); g.lineTo(42, 106); g.stroke() }), arrows = [[], []]
for (let i = 0; i < N; i += 4) if (Math.abs(bend[i]) > .03 && !open[i] && !sunk(i)) { const s = Math.sign(bend[i]), [x, , z] = at3(i, s * (lim[i] + .25)); arrows[s > 0 ? 0 : 1].push([x, 1.8, z, 1, 1, 1, head[i] + Math.PI + s * .5]) }
arrows.forEach((l, k) => { const g = new THREE.PlaneGeometry(2.7, 1.5); if (k) { const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setX(i, 1 - u.getX(i)) } inst(g, mat('#fff', { map: arrow, side: THREE.DoubleSide }), l, false) })
function gantry(i, t, bg, fg) { i = at(i); const g = new THREE.Group(); g.position.copy(P[i]); g.rotation.y = head[i]; scene.add(g); const w = lim[i] + .5; for (const s of [-1, 1]) mesh(cyl(.35, .45, 9), mat('#fff'), s * w, 4.4, 0, g); const m = mat('#fff', { map: words(t, bg, fg) }); mesh(box(w * 2 + 1, 2.8, .5), [0, 0, 0, 0, 1, 1].map(f => f ? m : mat(bg)), 0, 8, 0, g); return g }
{ const g = gantry(0, 'BRAKELESS CHICAGO', '#ff5c93', INK); mesh(new THREE.PlaneGeometry(16, 2.4).rotateX(-Math.PI / 2), mat('#fff', { map: paint(256, 40, c => { for (let i = 0; i < 32; i++) { c.fillStyle = (i + (i / 16 | 0)) % 2 ? '#fff' : INK; c.fillRect((i % 16) * 16, i < 16 ? 0 : 20, 16, 20) } }) }), 0, .05, 0, g, false) }
gantry(b0 - 62, 'BRIDGE IS UP, SEND IT', '#e8452c', '#fff'); gantry(idx(-376, 330), 'LASALLE CANYON', '#ffc928', INK); gantry(idx(-60, -806), 'NO COASTING', '#2fd0c0', INK); gantry(idx(60, -136), 'FIXED GEAR ONLY', '#6aa5ff', INK)
// tour boats
const boats = [0, 1, 2, 3].map(k => { const g = new THREE.Group(); scene.add(g); mesh(box(5, 1.8, 20), mat('#fff'), 0, .7, 0, g, false); mesh(box(4.2, 1.6, 12), mat('#33507a'), 0, 2.3, -1.5, g, false); mesh(box(4.6, .3, 14), mat(COLORS[k]), 0, 3.3, -1.5, g, false); return g }), stream = even(round([[-830, -900], [-840, -640, 70], [-700, -600, 60], [-560, -608, 90], [40, -606, 90], [205, -752, 90], [420, -748, 90], [900, -712]]), 1)
{ const o = new THREE.InstancedMesh(box(1, 1, 1), mat('#fff'), bars.length), c = new THREE.Color(), a = V(0, 0, 0), b = V(0, 0, 0); bars.forEach(([x0, y0, z0, x1, y1, z1, w, h, col], i) => { a.set(x0, y0, z0); b.set(x1, y1, z1); dummy.position.copy(a).lerp(b, .5); dummy.lookAt(b); dummy.scale.set(w, h, Math.max(.01, a.distanceTo(b))); dummy.updateMatrix(); o.setMatrixAt(i, dummy.matrix); o.setColorAt(i, c.set(col)) }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; scene.add(o); dummy.scale.set(1, 1, 1); dummy.rotation.set(0, 0, 0) }

// ---------- light, motion, and what the race needs
scene.fog.near = 330; scene.fog.far = 1600; const CX = -175, CZ = -210; sun.position.set(CX + LIGHT.from[0], LIGHT.from[1], CZ + LIGHT.from[2]); sun.target.position.set(CX, 0, CZ); scene.add(sun.target); Object.assign(sun.shadow.camera, { left: -740, right: 740, top: 740, bottom: -740, near: -300, far: 2300 }); sun.shadow.normalBias = .5; W.done(scene); for (const w of blocks.values()) w.done(scene); alley.build(); sunAt()
animate(0); mirror(bean) // the Bean mirrors the skyline as built
function animate(t) {
  for (const c of traffic) { dummy.position.set(c.x, c.y, c.z); dummy.rotation.set(c.p, c.a, 0); dummy.updateMatrix(); fleet[c.k].setMatrixAt(c.n, dummy.matrix) } fleet.forEach(f => f.instanceMatrix.needsUpdate = true)
  traffic.forEach((c, i) => { dummy.position.set(c.x, c.y + .05, c.z); dummy.rotation.set(c.p, c.a, 0); dummy.scale.set(c.w * 2.2, 1, c.h * 2.1); dummy.updateMatrix(); under.setMatrixAt(i, dummy.matrix) }); dummy.scale.set(1, 1, 1); under.instanceMatrix.needsUpdate = true
  const n = loopL.length; for (let k = 0; k < 24; k++) { const s = k % 12 < 6 ? 1 : -1, tr = k / 6 | 0, d = ((s * t * 15 + tr * n / 4 - (k % 6) * 14.8 * s) % n + n) % n, p = loopL[d | 0], q = loopL[((d | 0) + 1) % n], r = loopL.R[d | 0], f = d % 1; dummy.position.set(p.x + (q.x - p.x) * f + r.x * 2 * s, LY + .1, p.z + (q.z - p.z) * f + r.z * 2 * s); dummy.rotation.set(0, Math.atan2(r.z, -r.x) + Math.PI, 0); dummy.updateMatrix(); trains.setMatrixAt(k, dummy.matrix) } trains.instanceMatrix.needsUpdate = true
  clock.value = t; crowd.forEach((c, k) => c.position.y = k ? Math.abs(Math.sin(t * 5 + k * 1.1)) * .22 : 0)
  boats.forEach((b, k) => { const d = (t * (3 + k * .4) + k * stream.length / 4) % (stream.length - 2), p = stream[d | 0], q = stream[(d | 0) + 1]; b.position.set(p.x + (q.x - p.x) * (d % 1), splash + Math.sin(t + k) * .1, p.z + (q.z - p.z) * (d % 1)); b.rotation.y = Math.atan2(q.x - p.x, q.z - p.z) })
}
const calm = i => !lips.some(e => within(i, e - 45, e + 34)) && !sunk(i) && [-12, 0, 12].every(k => Math.abs(bend[at(i + k)]) < .012)
const pads = [[GAPS[0][0] - 36, 0], [idx(200, -840), 0], [idx(-145, -700), 0], [idx(-300, -542), 3], [idx(-690, -480), 0], [idx(-762, -150), -3], [idx(-760, 120), 3], [idx(-560, 432), 0], [idx(-372, 330), 0], [idx(-310, -135), 0], [idx(20, -136), 0], [idx(134, 40), 0]].map(([i, l]) => ({ i: at(i), l }))
const boxes = Array.from({ length: 15 }, (_, k) => { let i = at((k + .6) * N / 15), n = 0; while (n++ < 200 && (!calm(i) || pads.some(p => within(i, p.i - 14, p.i + 14)))) i = at(i + 5); return i }).flatMap(i => [-5, -1.7, 1.7, 5].map(l => ({ i, l, off: 0 })))
const solids = all.filter(b => !b.gone)
const stage = { x: 351, y: .06, z: -63, a: -.75 } // where the lobby parks everyone's bikes: by the Bean
export { N, P, DS, at, bank, lim, GAPS, gap, open, bend, Tn, Rt, head, slope, hy, pads, boxes, animate, KICKS, tunnel0, tunnel1, splash, traffic, drive, clearRoad, crossings, solids, stage, fans as crowd, alley }
