// The mountain: a village, switchbacks up through the snow, a jump over a crevasse at the top, and a long way down without brakes.
import { THREE, V, clamp, rnd, wrap, smooth, COLORS, INK, HALF, scene, sun, DARK, paint, words, mat, mesh, box, cyl, pick, ribbon, inst, track } from './kit.js'
import snow from './climb-detail.js'

// ---------- track: a loop of [x, z, height]
const turn = (cx, cz, r, way, y0, y1) => [-90, -45, 0, 45, 90].map((a, k) => [cx + way * r * Math.cos(a * Math.PI / 180), cz - r * Math.sin(a * Math.PI / 180), y0 + (y1 - y0) * k / 4]) // a hairpin going up the hill
const CTRL = [[-160, 252, 2], [-60, 256, 2], [40, 254, 2], [135, 246, 3], [212, 224, 5], [262, 175, 10], [268, 112, 16], [222, 66, 22],             // village, forest
  [130, 50, 30], [40, 48, 38], ...turn(-34, 20, 28, -1, 44, 52), [50, -8, 60], [130, -8, 67], ...turn(196, -36, 28, 1, 73, 81),                  // first and second switchback
  [120, -64, 88], [40, -64, 95], ...turn(-26, -92, 28, -1, 100, 108), [50, -120, 114], [118, -124, 119], [184, -150, 124], [212, -200, 128],      // ice tunnel, third switchback
  [172, -250, 131], [90, -266, 132], [10, -264, 131], [-72, -252, 126], [-152, -226, 117], [-216, -176, 106], [-256, -118, 95], [-280, -56, 83],   // the top, then down
  [-256, 2, 72], [-196, 34, 61], [-172, 78, 52], [-206, 116, 44], [-268, 128, 35], [-318, 160, 26], [-326, 212, 16], [-284, 246, 6]].map(([x, z, y]) => V(x, y, z))
const near0 = (x, z) => CTRL.reduce((b, p, i) => Math.hypot(p.x - x, p.z - z) < Math.hypot(CTRL[b].x - x, CTRL[b].z - z) ? i : b, 0)
const curve = new THREE.CatmullRomCurve3(CTRL, true, 'centripetal'); curve.arcLengthDivisions = 4000
const N = Math.round(curve.getLength() / .926), P = curve.getSpacedPoints(N).slice(0, N), DS = curve.getLength() / N, at = i => ((Math.round(i) % N) + N) % N, within = (i, a, b, pad = 0) => at(i - a + pad) <= at(b - a) + pad * 2
const ci = CTRL.map(c => P.reduce((b, p, i) => p.distanceToSquared(c) < P[b].distanceToSquared(c) ? i : b, 0)), mid = (a, f = .5) => Math.round(ci[a] + at(ci[(a + 1) % ci.length] - ci[a]) * f)
for (let n = 0; n < 6; n++) { const y = P.map(p => p.y); P.forEach((p, i) => { let s = 0; for (let k = -12; k <= 12; k++) s += y[at(i + k)]; p.y = s / 25 }) }
// how much the hill slows you down or speeds you up, measured before the ramps are added
const grade = P.map((_, i) => clamp(1 - 3.2 * (P[at(i + 12)].y - P[at(i - 12)].y) / (24 * DS), .66, 1.4))
const bank = P.map(() => 0), ICE = near0(120, -64), TOP = near0(90, -266), tunnel0 = mid(ICE, .25), tunnel1 = mid(ICE + 1, .7), inTunnel = i => within(i, tunnel0, tunnel1)
const lim = P.map((_, i) => inTunnel(i) ? HALF + 1.2 : HALF + 1.2 + 3.4 * smooth(Math.min(at(i - tunnel1), at(tunnel0 - i)) / 40) * (within(i, ci.at(-1), ci[4]) ? 1.2 : .5))
for (let k = 0; k < N * 2; k++) { const i = k % N, j = N - 1 - i; lim[i] = Math.min(lim[i], lim[at(i - 1)] + .1); lim[j] = Math.min(lim[j], lim[at(j + 1)] + .1) } // walls never jump sideways
const g0 = mid(TOP, .45), GAPS = [[g0 - 8, g0 + 8]], gap = P.map((_, i) => GAPS.some(([a, b]) => i >= a && i <= b)), KICKS = [mid(near0(-152, -226), .3), mid(near0(-280, -56), .75), mid(near0(-268, 128), .4)], lips = [GAPS[0][0] - 1, ...KICKS]
lips.forEach((e, n) => { for (let k = 0; k < 16; k++) P[at(e - k)].y += (n ? 1.7 : 2.4) * (1 - k / 16) ** 2 })
const { Tn, slope, Rt, head, hy, bend } = track(P, DS, bank, gap, lips), open = P.map(() => false)
const fell = 'Long way down', splash = i => P[i].y - 9 // falling this far into the crevasse is the end of the jump
const calm = i => !lips.some(e => within(i, e - 45, e + 45)) && !inTunnel(i)
const pads = [[GAPS[0][0] - 40, 0], [mid(0), 3], [mid(3), -3], [mid(near0(130, 50)), 0], [mid(near0(50, -8)), 3], [ci[ICE] + 10, 0], [mid(near0(50, -120)), -3], [ci[near0(212, -200)], 0], [ci.at(-1) + 10, 0]].map(([i, l]) => ({ i: at(i), l }))
const boxes = Array.from({ length: 12 }, (_, k) => { let i = at((k + .5) * N / 12); while (!calm(i) || pads.some(p => within(i, p.i - 14, p.i + 14))) i = at(i + 5); return i }).flatMap(i => [-5, -1.7, 1.7, 5].map(l => ({ i, l, off: 0 })))

// ---------- the ground: follows the road where there is one, turns into a mountain where there is not
const flat = (l, k) => Float64Array.from(l, p => p[k]), RX = flat(P, 'x'), RZ = flat(P, 'z') // plain numbers: these are asked for tens of thousands of times
const near = (x, z) => { let d = 1e9, k = 0; for (let i = 0; i < N; i += 3) { const q = (RX[i] - x) ** 2 + (RZ[i] - z) ** 2; if (q < d) { d = q; k = i } } return [Math.sqrt(d), k] }
const bump = (x, z) => Math.sin(x * .031 + z * .017) * 5 + Math.sin(x * .013 - z * .041) * 6 + Math.sin(x * .083 + 1) * Math.sin(z * .071) * 3
const PX = 66, PZ = -190 // the peak, inside the last loop
const wild = (x, z) => { const r = Math.hypot(x - 20, (z + 130) * 1.1), p = Math.hypot(x - PX, z - PZ); return 128 * smooth(1 - r / 470) + 74 * Math.max(0, 1 - p / 66) + bump(x, z) * clamp(1.3 - r / 420, .12, 1) }
const G = P.filter((_, i) => i % 7 === 0), [LX, LY, LZ] = ['x', 'y', 'z'].map(k => flat(G, k)), base = P.map(p => p.y); lips.forEach((e, n) => { for (let k = 0; k < 16; k++) base[at(e - k)] -= (n ? 1.7 : 2.4) * (1 - k / 16) ** 2 })
const gx = P[g0].x, gz = P[g0].z, crack = (x, z) => { const a = (x - gx) * Tn[g0].x + (z - gz) * Tn[g0].z, l = (x - gx) * Rt[g0].x + (z - gz) * Rt[g0].z; return 34 * smooth(1.5 - Math.abs(a + Math.sin(l * .12) * 2.2) / 6.5) * smooth(2 - Math.abs(l) / 40) }
function ground(x, z) {
  const [d, i] = near(x, z); let w = 0, s = 0; for (let k = 0; k < G.length; k++) { const q = 1 / ((LX[k] - x) ** 2 + (LZ[k] - z) ** 2 + 60) ** 2; w += q; s += q * LY[k] }
  const hill = s / w + (wild(x, z) - s / w) * smooth((d - 16) / 62) + bump(x, z) * .35 * smooth((d - 14) / 20)
  return base[i] - .7 + (hill - base[i] + .7) * smooth((d - lim[i] - 3) / 13) - crack(x, z)
}
const CELL = 4, X0 = -520, Z0 = -470, NX = 250, NZ = 220, hs = new Float32Array((NX + 1) * (NZ + 1))
for (let b = 0; b <= NZ; b++) for (let a = 0; a <= NX; a++) { const x = X0 + a * CELL, z = Z0 + b * CELL, edge = smooth(Math.min(a, b, NX - a, NZ - b) / 22); hs[b * (NX + 1) + a] = ground(x, z) * edge - 1.5 * (1 - edge) }
const floor = (x, z) => { const u = clamp((x - X0) / CELL, 0, NX - .001), v = clamp((z - Z0) / CELL, 0, NZ - .001), a = u | 0, b = v | 0, f = u - a, g = v - b, h = (p, q) => hs[(b + q) * (NX + 1) + a + p]; return f + g < 1 ? h(0, 0) + (h(1, 0) - h(0, 0)) * f + (h(0, 1) - h(0, 0)) * g : h(1, 1) + (h(0, 1) - h(1, 1)) * (1 - f) + (h(1, 0) - h(1, 1)) * (1 - g) }
{ const pos = [], col = [], c = new THREE.Color(), n = V(0, 0, 0), e1 = V(0, 0, 0), e2 = V(0, 0, 0), at3 = (a, b) => V(X0 + a * CELL, hs[b * (NX + 1) + a], Z0 + b * CELL)
  for (let b = 0; b < NZ; b++) for (let a = 0; a < NX; a++) for (const t of [[at3(a, b), at3(a, b + 1), at3(a + 1, b)], [at3(a + 1, b), at3(a, b + 1), at3(a + 1, b + 1)]]) {
    n.crossVectors(e1.subVectors(t[1], t[0]), e2.subVectors(t[2], t[0])).normalize(); const y = t[0].y, k = rnd(-.012, .012)
    c.set(n.y < .56 ? pick(['#7d84a2', '#6f7696']) : n.y < .72 ? pick(['#9fa8c6', '#b4bdd8']) : y > 96 ? '#dce6f8' : '#d0dcf2'); c.offsetHSL(0, 0, k); if (crack(t[0].x, t[0].z) > 9) c.set(pick(['#6fc3e6', '#8fd6ef', '#58aede'])) // blue ice in the crevasse
    for (const p of t) { pos.push(p.x, p.y, p.z); col.push(c.r, c.g, c.b) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); mesh(g, mat('#fff', { vertexColors: true })) }
mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), mat('#ccd8ef'), 0, -2.2, 0)
if (!DARK) scene.fog.color.set('#e9e4f2'); scene.fog.near = 260; scene.fog.far = 1250; sun.position.set(-300, 420, 330)
// the range behind it: big pyramids with their own snow line
{ const rock = [], cap = []; for (let k = 0; k < 34; k++) { const a = k / 34 * Math.PI * 2 + rnd(-.06, .06), d = rnd(880, 1150), h = rnd(170, 340), w = h * rnd(.7, .95), x = Math.cos(a) * d, z = Math.sin(a) * d, r = rnd(0, 6); rock.push([x, h / 2 - 8, z, w, h, w, r, pick(['#8f97b8', '#9aa3c4', '#858db0'])]); cap.push([x, h * .73 - 7.2, z, w * .545, h * .545, w * .545, r]) }
  inst(new THREE.ConeGeometry(1, 1, 5), mat('#fff', { flatShading: true }), rock, false); inst(new THREE.ConeGeometry(1, 1, 5), mat('#fdfeff', { flatShading: true }), cap, false) }

// ---------- the road
const solidRoad = i => !gap[i] && !gap[at(i + 1)], speck = (c1, c2, c3, a, b, line) => paint(512, 512, (g, w, h) => { g.fillStyle = c1; g.fillRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { g.fillStyle = Math.random() < .5 ? c2 : c3; g.fillRect(rnd(0, w), rnd(0, h), 4, 4) } g.fillStyle = '#eef4ff'; for (const x of [16, w - 16]) for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(x, rnd(50, h - 50), rnd(12, 34), rnd(18, 48), 0, 0, 7); g.fill() } for (let y = 0; y < 8; y++) { g.fillStyle = y % 2 ? a : b; g.fillRect(0, y * 64, 22, 64); g.fillRect(w - 22, y * 64, 22, 64) } g.fillStyle = line; g.fillRect(w / 2 - 4, 0, 8, h * .45) }, true)
const icy = i => within(i, ci[near0(184, -150)], ci[TOP + 2]) || inTunnel(i)
;[speck('#565c7a', '#4f5571', '#606687', '#fff', '#e8452c', '#fff'), speck('#bfe0f2', '#aed4ea', '#d3edf9', '#fff', '#3f8fe0', '#6fa9cf')].forEach((map, s) => ribbon(P, Rt, -HALF, HALF, 0, 0, mat('#fff', { map }), i => solidRoad(i) && icy(i) === !!s))
for (const s of [-1, 1]) { const w = i => s * lim[i], o = i => s * (lim[i] + 1.5)
  ribbon(P, Rt, s * HALF, w, -.03, .02, mat('#dbe6f8'), i => solidRoad(i) && !inTunnel(i)); ribbon(P, Rt, w, w, .02, 1, mat('#dbe7fa'), i => solidRoad(i) && !inTunnel(i), true, true); ribbon(P, Rt, w, o, 1, .92, mat('#ffffff'), i => solidRoad(i) && !inTunnel(i), true, true); ribbon(P, Rt, o, i => s * (lim[i] + 3.2), .92, -2.6, mat('#d3dff4'), i => solidRoad(i) && !inTunnel(i))
  ribbon(P, Rt, i => s * (lim[i] - .03), i => s * (lim[i] - .03), .5, .74, mat('#ff5c93'), i => solidRoad(i) && !inTunnel(i)) }
for (const e of [GAPS[0][0] - 1, GAPS[0][1] + 1]) { const m = mesh(box(lim[e] * 2 + 3, 5, 1), mat('#8fd6ef'), P[e].x, P[e].y - 2.56, P[e].z); m.rotation.y = head[e] }
// ice tunnel
{ const TR = HALF + 1.6, seg = 9; for (let k = 0; k < seg; k++) { const a = k / seg * Math.PI, b = (k + 1) / seg * Math.PI; for (const [r, h, c] of [[TR, 7.6, k % 2 ? '#9fdcf5' : '#b9e8fa'], [TR + 1.4, 9, '#f4f9ff']]) ribbon(P, Rt, -Math.cos(a) * r, -Math.cos(b) * r, Math.sin(a) * h, Math.sin(b) * h, mat(c, r === TR ? { emissive: k % 2 ? '#2b6f96' : '#33789d' } : {}), inTunnel, true, true) }
  for (const s of [-1, 1]) ribbon(P, Rt, s * 6.2, s * 5.4, 5.7, 6.05, new THREE.MeshBasicMaterial({ color: '#fff' }), i => inTunnel(i) && i % 14 < 5)
  for (const i of [tunnel0, tunnel1]) { const sh = new THREE.Shape(); sh.moveTo(-TR - 6, -2); sh.lineTo(-TR - 4, 9); sh.lineTo(-3, 13); sh.lineTo(5, 12); sh.lineTo(TR + 5, 8); sh.lineTo(TR + 6, -2); sh.lineTo(TR, -2); for (let k = 0; k <= 16; k++) sh.lineTo(Math.cos(k / 16 * Math.PI) * TR, Math.sin(k / 16 * Math.PI) * 7.6); sh.lineTo(-TR, -2); const o = mesh(new THREE.ExtrudeGeometry(sh, { depth: 2, bevelEnabled: false }), mat('#d8effb'), P[i].x, P[i].y, P[i].z); o.rotation.y = head[i] } }

// ---------- signs
const side = (i, l, y = 0) => { i = at(i); return [P[i].x + Rt[i].x * l, P[i].y + y, P[i].z + Rt[i].z * l] }
function gantry(i, t, bg, fg) { i = at(i); const g = new THREE.Group(); g.position.copy(P[i]); g.rotation.y = head[i]; scene.add(g); const w = lim[i] + .9; for (const s of [-1, 1]) mesh(cyl(.4, .5, 10.5), mat('#a8704e'), s * w, 4, 0, g); const m = mat('#fff', { map: words(t, bg, fg) }); mesh(box(w * 2 + 1, 3, .5), [0, 0, 0, 0, 1, 1].map(f => f ? m : mat(bg)), 0, 8.6, 0, g); mesh(box(w * 2 + 1.4, .5, 1), mat('#fff'), 0, 10.3, 0, g); return g }
{ const g = gantry(0, 'BRAKELESS', '#ff5c93', INK); mesh(new THREE.PlaneGeometry(16, 2.4).rotateX(-Math.PI / 2), mat('#fff', { map: paint(256, 40, c => { for (let i = 0; i < 32; i++) { c.fillStyle = (i + (i / 16 | 0)) % 2 ? '#fff' : INK; c.fillRect((i % 16) * 16, i < 16 ? 0 : 20, 16, 20) } }) }), 0, .05, 0, g, false) }
gantry(mid(5), 'THE CLIMB', '#2fd0c0', INK); gantry(tunnel0 - 40, 'ICE CAVE', '#6aa5ff', INK); gantry(GAPS[0][0] - 80, 'MIND THE GAP', '#e8452c', '#fff'); gantry(ci[TOP + 2] + 30, 'NO BRAKES FROM HERE', '#ffc928', INK)
const arrow = paint(128, 128, g => { g.fillStyle = INK; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#ffc928'; g.lineWidth = 22; g.beginPath(); g.moveTo(42, 22); g.lineTo(86, 64); g.lineTo(42, 106); g.stroke() }), arrowMats = [0, 0, 0, 0, 1, 1].map(f => mat('#fff', f ? { map: arrow } : {}))
for (let i = 0; i < N; i += 11) if (Math.abs(bend[i]) > .024 && !inTunnel(i)) { const s = Math.sign(bend[i]), o = mesh(box(3, 2.2, .3), arrowMats, ...side(i, s * (lim[i] + 1), 2.1)); o.rotation.y = head[i] + Math.PI; if (s < 0) o.rotation.z = Math.PI }

const free = (x, z, r) => { const [d, i] = near(x, z); return d > lim[i] + 3 + r }, bare = scene.children.length, moves = snow({ P, N, DS, Rt, Tn, head, bend, hy, lim, at, ci, mid, side, within, near, free, floor, inTunnel, gap, crack, KICKS, GAPS, tunnel0, tunnel1, PX, PZ, X0, Z0 }), animate = t => moves(t), detail = scene.children.slice(bare)
const stage = { x: P[30].x, y: P[30].y + .06, z: P[30].z, a: head[30] + Math.PI, road: true }
const { crowd } = moves
export { N, P, DS, at, bank, lim, GAPS, gap, open, bend, Tn, Rt, head, slope, hy, pads, boxes, animate, ci, KICKS, tunnel0, tunnel1, stage, splash, fell, grade, detail, crowd }
