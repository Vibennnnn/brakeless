// The alley Downtown: a second, narrower way from Wabash through the block to Michigan Avenue.
// It is a second middle line with as many points as the road around the block has there, only closer together. So a rider's place on the course means the same on both, and the shorter way is quicker by itself.
import { THREE, clamp, wrap, INK, NIGHT, DARK, scene, paint, mat, mesh, inst, lampMat, pools, track } from './kit.js'
import { Walls, GROUND, sign } from './facade.js'
import { clock } from './things.js'

// both sides from Wabash (x 149) to Michigan (x 275), as [x, z]. Riders bump into exactly these lines, so whatever stands in here stands behind them
const NORTH = [[149.3, 225.1], [154.45, 227.2], [160.5, 228.6], [264.7, 228.6], [275, 223.6]], SOUTH = [[149.1, 237.2], [154.55, 235.6], [160.5, 234.2], [264.9, 234.2], [275.4, 236.4]]
const IN = 149.4, OUT = 274.95, MID = 231.4, EAST = Math.PI / 2 // where the barriers of the two streets stand, the middle, and the way it runs
const side = (l, x) => { let k = 1; while (k < l.length - 1 && x > l[k][0]) k++; const a = l[k - 1], b = l[k]; return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]), 0, 1) }

// The block is one tower and one old office building. Both keep their northern part and end at the alley, two low brick buildings fill up the south
function cut(all) {
  const [tower, office] = [[153, 150.7], [265.6, 262.2]].map(([x, z]) => all.find(b => b[3].some((v, i) => !(i % 2) && v === x && b[3][i + 1] === z)))
  tower[3] = [154.45, 226.6, 153, 150.7, 191.2, 149.9, 191.3, 151.8, 204, 151, 204.9, 226.6]; tower[4] = '231311'
  office[3] = [210.8, 203.9, 264.1, 202.5, 264.7, 226.6, 211.4, 226.6]; office[4] = '0511'
  all.push([3, 1911, 'ALLEY WEST', [155, 257.9, 154.55, 235.6, 160.5, 234.2, 175.9, 234.2, 175.9, 236, 183, 236, 183, 234.2, 205, 234.2, 205.2, 254.7, 193.2, 254.9, 193.4, 257.2], '21111111212'], [4, 1904, 'ALLEY EAST', [211.6, 234.2, 264.9, 234.2, 265.6, 262.2, 212.3, 263.6], '1521'])
}

function alleys(all, { P, DS, bank, gap, lips, round, even }) {
  cut(all); const N = P.length, at = i => ((Math.round(i) % N) + N) % N, near = (l, x, z, a, b) => { let d = 1e9, k = a; for (let i = a; i <= b; i++) { const q = (l[i].x - x) ** 2 + (l[i].z - z) ** 2; if (q < d) { d = q; k = i } } return k }
  const from = near(P, 137.7, 214, 5600, N - 1), to = near(P, 286.5, 212, 5600, N - 1), a = P[from], b = P[to], fine = even(round([[a.x, a.z], [138.06, MID, 16], [286.32, MID, 16], [b.x, b.z]]), .02)
  // the same number of points as the road, and where a rider crosses over the two lines agree about how far along that is
  const c0 = near(P, 138, 230.7, from, to), c1 = near(P, 286.3, 230.7, from, to), knots = [[from, 0], [c0, fine.findIndex(p => p.x > IN)], [c1, fine.findIndex(p => p.x > OUT)], [to, fine.length - 1]], line = P.map(p => p.clone())
  for (let k = 0; k < 3; k++) { const [i0, j0] = knots[k], [i1, j1] = knots[k + 1]; for (let i = i0; i <= i1; i++) line[i].copy(fine[Math.round(j0 + (j1 - j0) * (i - i0) / (i1 - i0))]) }
  const way = { ...track(line, DS, bank, gap, lips), gap, open: P.map((_, i) => i >= from && i <= to) }, short = line[c0 + 20].distanceTo(line[c0 + 21]) // open: the walls in here are not the barriers of the road
  const gate = P.map((p, i) => i > 5600 && (p.x < 200 ? p.z > 224.9 && p.z < 236.9 : p.z < 236.9 && p.z > 223.4)), lines = [P, line]
  return { way, gate, from, to, c0, c1, short, build: () => build(P, way.Rt),
    // which line a rider is on goes by where they are. Clean: in at one end, out at the other, no wall touched
    pick(r) {
      const x = r.pos.x, z = r.pos.z, on = x > IN && x < OUT && z > 215 && z < 245 ? 1 : 0; if (on === r.alt) return false
      const i = near(lines[on], x, z, Math.max(from - 20, r.i - 40), Math.min(N - 1, r.i + 40)); r.prog += i - r.i; r.i = i; r.alt = on
      if (on) r.clean = x < 160; else if (r.clean && x > 200) { r.clean = false; r.cuts++; return true }
      return false
    },
    // at the way in you may turn off the road: the bike straightens out to whichever way it nearly points already
    aim(r, steer) { const road = way.head[from - 5], k = r.i - c0; return k < -30 || k > 8 ? null : (Math.abs(steer) > .12 ? steer < 0 : wrap(r.yaw - road) > .8) ? EAST : road },
    // slide along the wall like everywhere else. Gives back how hard the first touch was
    wall(r, dt) {
      const n = side(NORTH, r.pos.x) + .5, s = side(SOUTH, r.pos.x) - .5, z = r.pos.z, d = z < n + .05 ? 1 : z > s - .05 ? -1 : 0; r.lat = clamp(r.lat, -8, 8); if (!d) return 0 // there is ground all the way to the walls, in the wide ends too
      r.pos.z += clamp(d > 0 ? n - z : z - s, 0, (r.v + 12) * dt) * d; const out = a => -Math.cos(a) * d, into = out(r.mv); if (into < -.02) return 0
      const first = !r.wall, k = 1 - Math.exp(-dt * 7), f = Math.sin(r.mv) < -.5 ? -EAST : EAST; r.clean = false; if (first) r.v *= 1 - Math.max(0, into) * .55
      r.wall = .2; r.mv += wrap(f - r.mv) * k; if (out(r.yaw) > 0) r.yaw += wrap(f - r.yaw) * k; return first ? into : 0
    },
    // a bot makes up its mind a little before the way in, and brakes for the corner. Gives back which line it follows
    bot(r, chance, top) {
      const k = r.i - from; if (k < -50 || k > to - from) { r.cut = null; r.slow = 1; return 0 }
      if (k < 0) r.cut ??= !r.boost && Math.random() < chance; const go = r.alt || r.cut && r.i < c0 + 4, turn = go && k > -28 && r.i < c0 + 12; r.slow = turn ? Math.min(1, 21 / top) : 1; if (turn) r.lane = 0; return go ? 1 : 0
    },
    house: (x, z) => x > 154 && x < 265 && (z < side(NORTH, x) + .3 || z > side(SOUTH, x) - .3),
    clear: (x, z) => x > 140 && x < 160 && z > 219 && z < 241 || x > 262 && x < 285 && z > 216 && z < 241 // nothing of the street may stand in the two ends
  }
}

// ---------- what it looks like: old brick backs, loading doors, bins in niches, fire escapes, wires and strings of warm bulbs
const TOP = 228.6, LOW = 234.2, YELLOW = '#ffc928', IRON = '#2a2c31' // the two walls
let k0 = 11; const die = (a = 0, b = 1) => a + (b - a) * ((k0 = k0 * 16807 % 2147483647) / 2147483647)
const BACKS = [ // the north side, piece by piece: from, to, height, color, style, ground floor, how far back
  [160.5, 167.5, 15, '#8f4a37', 'side'], [167.5, 174, 15, '#8f4a37', 'blank', 0, 1.6], [174, 184, 15, '#8f4a37', 'side'], [184, 204.9, 10.6, '#b48e66', 'side', GROUND.dock],
  [211.4, 226, 16.5, '#9c6a4d', 'side'], [226, 243, 9.4, '#e6dac3', 'blank'], [243, 249.5, 13, '#7a3f31', 'blank', 0, 1.6], [249.5, 264.7, 13, '#7a3f31', 'side', GROUND.garage]]

function build(P, Rt) {
  const W = new Walls(8192), bulbs = [], at = (s, out) => s > 0 ? TOP + out : LOW - out // s: 1 on the north wall, -1 on the south wall. out: meters in front of it
  const bx = (x, y, s, out, w, h, d, col, style) => W.box(x, y, at(s, out), w, h, d, 0, col, style), lamp = (x, y, z, r = .11) => bulbs.push([x, y, z, r, r, r])
  // the north side stands in front of the two cut buildings and closes them up
  const wall = (a, b, h, col, style, o) => W.wall(a, b, 0, h, col, style, o); wall([160.5, TOP], [154.45, 227.2], 15, '#8f4a37', 'blank'); wall([154.45, 227.2], [154.45, 226.6], 15, '#8f4a37', 'blank'); W.lid([[154.45, 226.6], [160.5, 226.6], [160.5, TOP], [154.45, 227.2]], 15, '#8c8782')
  BACKS.forEach(([x0, x1, h, col, style, ground = 0, back = 0], k) => { const z = TOP - back; wall([x1, z], [x0, z], h, col, style, { seed: 40 + k * 23, ground }); wall([x0, z], [x0, 226.6], h, col, 'blank'); wall([x1, 226.6], [x1, z], h, col, 'blank'); W.lid([[x0, 226.6], [x1, 226.6], [x1, z], [x0, z]], h, '#8c8782'); W.box((x0 + x1) / 2, h - .3, z, x1 - x0, .42, .3, 0, '#cbbfae') })

  // back doors with a lamp, bins, pipes, meters
  const door = (x, s, col) => { bx(x, 0, s, .04, 1.5, 2.45, .1, '#4a4642'); bx(x, 0, s, .07, 1.16, 2.24, .1, col); bx(x + .42, 1.02, s, .15, .06, .16, .06, '#c9d2da'); bx(x, 1.55, s, .13, .5, .32, .02, '#39434f'); bx(x, 2.86, s, .28, .1, .07, .56, IRON); bx(x, 2.74, s, .5, .34, .14, .34, IRON); lamp(x, 2.7, at(s, .5), .1) }
  const bin = (x, s, col, out) => { bx(x, .16, s, out, 1.9, 1.02, 1.16, col); for (const k of [-.72, -.24, .24, .72]) bx(x + k, .2, s, out + .6, .07, .9, .06, '#1d2a26'); bx(x, 1.16, s, out, 2, .08, 1.24, '#22262c'); W.quad([x - .97, 1.25, at(s, out + .64)], [x - .02, 1.25, at(s, out + .64)], [x - .02, 1.5, at(s, out - .6)], [x - .97, 1.5, at(s, out - .6)], [0, .98, s * .2], '#30363d'); W.quad([x + .02, 1.25, at(s, out + .64)], [x + .97, 1.25, at(s, out + .64)], [x + .97, 1.5, at(s, out - .6)], [x + .02, 1.5, at(s, out - .6)], [0, .98, s * .2], '#363d45'); for (const k of [-.8, .8]) bx(x + k, 0, s, out + .4, .1, .18, .18, '#15171b') }
  const bag = (x, y, z, r) => { W.drum(x, y, z, r, r * .72, r * .8, 7, '#23252e'); W.drum(x, y + r * .8, z, r * .72, .05, r * .45, 7, '#2b2e38') }, pipe = (x, s, h, col = '#8a8f96', r = .07) => { W.drum(x, 0, at(s, .13), r, r, h, 6, col); for (let y = 1.1; y < h; y += 2.7) bx(x, y, s, .1, .26, .07, .2, '#4d525a') }
  const meters = (x, s, n) => { for (let k = 0; k < n; k++) { bx(x + k * .46, 1.05, s, .14, .32, .5, .2, '#9aa3a8'); W.drum(x + k * .46, 1.62, at(s, .2), .13, .13, .18, 8, '#c4ccd0'); bx(x + k * .46, .35, s, .1, .05, .7, .05, '#6d747b') } bx(x + (n - 1) * .23, .3, s, .1, n * .46, .07, .07, '#6d747b') }, cooler = (x, y, s) => { bx(x, y, s, .3, .82, .5, .56, '#d5d2c8'); bx(x, y + .08, s, .59, .68, .34, .03, '#8f9296'); bx(x, y - .1, s, .24, .9, .06, .44, IRON) }
  // fire escapes start above everybody's head
  const escape = (x, s, y0, n) => { for (let k = 0; k < n; k++) { const y = y0 + k * 3.5, i = at(s, .05), o = at(s, 1.12); bx(x, y, s, .58, 4.4, .09, 1.1, IRON); for (const d of [.5, 1]) { W.beam(x - 2.2, y + d, o, x + 2.2, y + d, o, .05, .05, IRON); for (const e of [-2.2, 2.2]) W.beam(x + e, y + d, i, x + e, y + d, o, .05, .05, IRON) } for (let e = -2.2; e < 2.3; e += .55) W.beam(x + e, y, o, x + e, y + 1, o, .035, .035, IRON); for (const e of [-1.9, 1.9]) W.beam(x + e, y - 1, i, x + e, y, o, .06, .06, IRON); if (k < n - 1) { const g = k % 2 ? 1 : -1; W.beam(x + 1.5 * g, y + .1, at(s, .7), x - 1.5 * g, y + 3.5, at(s, .7), .5, .07, IRON) } } for (const e of [-.22, .22]) W.beam(x + 1.5 + e, y0 - 2.3, at(s, .85), x + 1.5 + e, y0, at(s, .85), .045, .045, IRON); for (let y = y0 - 2.1; y < y0; y += .4) W.beam(x + 1.28, y, at(s, .85), x + 1.72, y, at(s, .85), .04, .04, IRON) }
  const wire = (a, b, sag, r = .035, n = 8) => { const q = t => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t - (i === 1 ? sag * 4 * t * (1 - t) : 0)); for (let k = 0; k < n; k++) W.beam(...q(k / n), ...q((k + 1) / n), r, r, '#1b1d24'); return q }

  for (const [x, c] of [[169.1, '#2f6b4f'], [171.4, '#35597f']]) bin(x, 1, c, -.72); bag(172.95, 0, at(1, -.5), .42); bag(173.2, 0, at(1, -1.05), .4); bag(172.9, .5, at(1, -.85), .34); bin(246.9, 1, '#8a3b32', -.72); for (const [x, y, z, w, c] of [[244.2, 0, -.55, .95, '#a9814f'], [244.3, .8, -.6, .8, '#b98f5a'], [245.2, 0, -.9, .7, '#96713f']]) bx(x, y, 1, z, w, .78, .8, c); bag(248.7, 0, at(1, -.5), .45)
  for (const [x, c] of [[177.4, '#2f6b4f'], [179.7, '#2f6b4f']]) bin(x, -1, c, -.78); for (let k = 0; k < 6; k++) bx(182, k * .16, -1, -.7, 1.3, .1, 1.2, k % 2 ? '#a9814f' : '#8f6b41')
  for (const [x, s, c] of [[164.2, 1, '#3e6a5c'], [180, 1, '#7a2f2a'], [214, 1, '#35597f'], [165.5, -1, '#5b4a40'], [215.5, -1, '#7a2f2a'], [236.5, -1, '#3e6a5c'], [259.5, -1, '#35597f']]) door(x, s, c)
  for (const [x, s, h, c] of [[161.4, 1, 14.4], [174.3, 1, 14.4, '#6d4a3c'], [183.4, 1, 14.4], [225.4, 1, 16], [250, 1, 12.6, '#6d4a3c'], [161.6, -1, 12.8, '#6d4a3c'], [185, -1, 12.8], [212.6, -1, 16.4, '#6d4a3c'], [231, -1, 16.4], [264, -1, 16.4]]) pipe(x, s, h, c)
  meters(181.3, 1, 4); meters(219.5, -1, 4); for (const [x, y, s] of [[165, 5.4, 1], [178, 8.6, 1], [221, 8.4, 1], [188, 8.2, -1], [198, 5.2, -1], [234, 5.6, -1], [256, 8.6, -1], [256, 6.4, 1]]) cooler(x, y, s)
  escape(169.5, -1, 6.3, 2); escape(217, 1, 6.3, 3); escape(225.5, -1, 6.3, 3); escape(249, -1, 6.3, 3)
  // garages behind the low house: a painted band with doors in front of its wall
  wall([186.5, LOW - .1], [204.6, LOW - .1], 3.5, '#4f8f8a', 'blank', { ground: GROUND.garage, seed: 90 }); W.box(195.55, 3.5, LOW - .1, 18.3, .22, .36, 0, '#d8cfc0'); for (const x of [186.5, 204.6]) W.wall(x < 200 ? [x, LOW] : [x, LOW - .1], x < 200 ? [x, LOW - .1] : [x, LOW], 0, 3.5, '#4f8f8a', 'plain')
  for (const x of [188.3, 195.55, 202.8]) { bx(x, 3.9, -1, .3, .1, .07, .56, IRON); lamp(x, 3.8, at(-1, .5)) }

  // two old poles carry the wires, and bulbs hang in a zigzag from wall to wall
  const poles = [174 - .35, 243.4], arms = [.1, 1.05, 2]; for (const x of poles) { W.drum(x, 0, at(1, -.32), .19, .13, 10.4, 8, '#5f4a3a'); W.beam(x, 9.3, at(1, -.5), x, 9.3, at(1, 2.2), .13, .16, '#54402f'); W.beam(x, 8.1, at(1, -.3), x, 9.2, at(1, 1.6), .07, .07, IRON); for (const o of arms) W.drum(x, 9.38, at(1, o), .06, .04, .2, 6, '#dfe6e2'); W.drum(x, 6.9, at(1, .2), .33, .33, 1.05, 10, '#8f989c'); W.drum(x, 7.95, at(1, .2), .33, .08, .12, 10, '#a9b1b4'); bx(x, 1.5, 1, -.12, .3, .45, .05, '#f1e9d6') }
  for (const o of arms) { const z = at(1, o), y = 9.55; wire([155, 10.4, z], [poles[0], y, z], .5); wire([poles[0], y, z], [poles[1], y, z], 1.3, .035, 14); wire([poles[1], y, z], [264.5, 10.2, z], .5) }
  const pegs = [161.5, 172.5, 184.5, 193.5, 203.5, 213, 222, 231, 240.5, 252, 263]; pegs.forEach((x, k) => { if (!k) return; const s = k % 2 ? -1 : 1, q = wire([pegs[k - 1], 5.35, at(-s, .02)], [x, 5.35, at(s, .02)], .55, .03); for (let j = 1; j < 11; j++) { const [X, Y, Z] = q(j / 11); W.beam(X, Y, Z, X, Y - .12, Z, .05, .05, '#1b1d24'); lamp(X, Y - .2, Z, .095) } })
  // between the buildings: iron gates, you see through to the street
  for (const s of [1, -1]) { const z = at(s, 0); for (const y of [.25, 2.3]) W.beam(204.9, y, z, 211.6, y, z, .07, .07, INK); for (let x = 205.1; x < 211.6; x += .27) W.beam(x, .05, z, x, 2.62, z, .045, .045, INK); for (const x of [205, 208.2, 211.5]) { W.beam(x, 0, z, x, 2.8, z, .14, .14, INK); W.drum(x, 2.8, z, .11, .02, .16, 6, INK) } }

  // both ends: barriers like the ones along the street, fat yellow posts, stripes on the legs of the L
  const guard = ([x0, z0], [x1, z1]) => { W.beam(x0, .5, z0, x1, .5, z1, .16, .9, NIGHT ? '#8f8c9e' : '#ffffff'); W.beam(x0, .585, z0, x1, .585, z1, .2, .27, NIGHT ? '#a83a60' : '#ff5c93') }, post = ([x, z]) => { W.drum(x, 0, z, .17, .17, 1.16, 10, YELLOW); W.drum(x, 1.16, z, .17, .06, .1, 10, YELLOW); W.drum(x, .62, z, .185, .185, .2, 10, INK, 'plain', false) }
  for (const [a, b] of [[NORTH[0], NORTH[1]], [SOUTH[0], SOUTH[1]], [NORTH[4], NORTH[3]], [SOUTH[4], SOUTH[3]]]) { guard(a, b); post(a); post(b) }
  for (const z of [224.4, 238.4]) for (let k = 0; k < 6; k++) W.box(149.7, .15 + k * .36, z, 1.03, .36, 1.03, 0, k % 2 ? INK : YELLOW)
  // the way in shows from far away: a lit sign, arrows behind the opening, paint on the road. At the way out arrows say left. After dark the boards are dark with yellow on them, and duller at night: the lamp on the bike is strong and would wash them out
  const [ground, ink] = NIGHT ? [INK, '#7d5c1c'] : DARK ? [INK, YELLOW] : [YELLOW, INK], big = '"Lilita One",Impact,sans-serif', chevrons = (n, bg, fg) => (g, w, h) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = h * .17; for (let k = 0; k < n; k++) { const x = w * (k + .5) / n; g.beginPath(); g.moveTo(x + h * .17, h * .17); g.lineTo(x - h * .17, h / 2); g.lineTo(x + h * .17, h * .83); g.stroke() } }
  const X = 151.05, Y = 4.05, Z = 223.7; W.box(X, Y - 1.25, Z + .14, 4.7, 2.5, .22, 0, INK); W.board(X, Y, Z, 4.4, 2.2, Math.PI, sign('alley way in', (g, w, h) => { g.fillStyle = ground; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.beginPath(); for (const [x, y] of [[.05, .5], [.2, .16], [.2, .37], [.36, .37], [.36, .63], [.2, .63], [.2, .84]]) g.lineTo(x * w, y * h); g.fill(); g.font = `${h * .56}px ${big}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ALLEY', w * .68, h * .53, w * .56) }, 0, 512, 256))
  for (let k = 0; k < 13; k += NIGHT ? 2 : 1) for (const e of [-1.13, 1.13]) lamp(X - 2.22 + k * .37, Y + e, Z - .06, .075); for (let k = 1; k < 6; k += NIGHT ? 2 : 1) for (const e of [-2.24, 2.24]) lamp(X + e, Y - 1.13 + k * .377, Z - .06, .075)
  const a = Math.atan2(-1.6, -5.45), m = [(SOUTH[0][0] + SOUTH[1][0]) / 2, (SOUTH[0][1] + SOUTH[1][1]) / 2]; W.board(m[0] + Math.sin(a) * .13, 1.78, m[1] + Math.cos(a) * .13, 5.3, 1.45, a, sign('alley arrows', chevrons(4, ground, ink), 0, 512, 140), true)
  for (const z of [225.6, 231.4, 237.2]) W.board(298, 1.8, z, 3.4, 1.5, -EAST, sign('alley way out', chevrons(2, INK, NIGHT ? ink : YELLOW), 0, 256, 112))
  W.done(scene)
  const b = inst(new THREE.SphereGeometry(1, 7, 5), lampMat, bulbs, false); b.frustumCulled = true; b.receiveShadow = false
  pools([...pegs.map(x => [x + 4, 0, 231.4]).slice(0, -1), [151, 0, 230], [271, 0, 230]], 9)

  // the floor: patched tar, its picture laid out in meters so that it runs straight on into the wide ends
  const floor = new Flat(), lay = (x0, n0, s0, x1, n1, s1) => floor.quad([x0, .012, n0], [x0, .012, s0], [x1, .012, s1], [x1, .012, n1], [n0 / 8, x0 / 24], [s0 / 8, x0 / 24], [s1 / 8, x1 / 24], [n1 / 8, x1 / 24]), edge = [[145.8, 224.3, 237.5], [149.4, 225, 237.3], [154.5, 227.2, 235.6], [160.5, TOP, LOW], [264.8, TOP, LOW], [275, 223.6, 236.4], [278.4, 223.3, 237]]
  edge.slice(1).forEach((e, k) => lay(...edge[k], ...e)); lay(167.5, 226.9, TOP, 174, 226.9, TOP); lay(243, 226.9, TOP, 249.5, 226.9, TOP); lay(175.9, LOW, 236, 183, LOW, 236)
  mesh(floor.done(), mat('#fff', { map: paint(512, 1536, tarmac, true) }), 0, 0, 0, scene, false)

  // painted on: dirt along the walls, the gutter, words and arrows on the street, puddles, the mural, scribbles
  const art = new Flat(), spot = (i, l) => [P[i].x + Rt[i].x * l, .036, P[i].z + Rt[i].z * l], onRoad = (i0, i1, l0, l1, u) => art.quad(spot(i0, l0), spot(i0, l1), spot(i1, l1), spot(i1, l0), ...uv(u)), uv = ([x, y, w, h]) => [[x, y + h], [x + w, y + h], [x + w, y], [x, y]].map(([u, v]) => [u / 2048, 1 - v / 1024])
  onRoad(5596, 5605, -7.3, -1.3, ART.word); onRoad(5608, 5618, -6, -2.6, ART.left); onRoad(5608, 5618, 2.6, 6, ART.on); onRoad(5636, 5645, -6, -2.6, ART.left); onRoad(5636, 5645, 2.6, 6, ART.on)
  for (const [[x0, z0], [x1, z1]] of [[NORTH[1], NORTH[2]], [NORTH[2], NORTH[3]]]) art.quad([x0, .02, z0 + 1], [x1, .02, z1 + 1], [x1, .02, z1], [x0, .02, z0], ...uv(ART.dirt))
  for (const [[x0, z0], [x1, z1]] of [[SOUTH[1], SOUTH[2]], [SOUTH[2], SOUTH[3]]]) art.quad([x1, .02, z1 - 1], [x0, .02, z0 - 1], [x0, .02, z0], [x1, .02, z1], ...uv(ART.dirt))
  for (let x = 155; x < 272; x += 9) art.quad([x, .022, 231.78], [x + 9, .022, 231.78], [x + 9, .022, 231.02], [x, .022, 231.02], ...uv(ART.gutter))
  for (const [x, z, w, d, k] of [[165.6, 232.6, 4.4, 1.5, 0], [186, 230.3, 5, 1.6, 1], [199.5, 232.4, 3.6, 1.5, 0], [221.5, 230.6, 4.6, 1.7, 1], [237.5, 232.3, 5.4, 1.7, 0], [257, 230.6, 4, 1.5, 1]]) art.quad([x - w / 2, .03, z - d / 2], [x - w / 2, .03, z + d / 2], [x + w / 2, .03, z + d / 2], [x + w / 2, .03, z - d / 2], ...uv(ART.pool[k]))
  const dabs = new Flat(), onWall = (x0, x1, y0, y1, s, u, out = .03) => { const z = at(s, out), [l, r] = s > 0 ? [x0, x1] : [x1, x0]; dabs.quad([l, y0, z], [r, y0, z], [r, y1, z], [l, y1, z], ...uv(u)) }
  onWall(227.4, 242.6, .55, 6.2, 1, ART.mural); onWall(244.3, 247.3, 1, 2.8, -1, ART.tags[0]); onWall(207.55, 208.85, 1.35, 2, 1, ART.tags[1], .1)
  const map = paint(2048, 1024, artwork), flat = { map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }
  mesh(art.done(), mat('#fff', flat), 0, 0, 0, scene, false).renderOrder = -1; mesh(dabs.done(), mat('#fff', { ...flat, emissiveMap: map, emissive: NIGHT ? '#a28665' : '#000' }), 0, 0, 0, scene, false) // the lamps shine on what is on the ground, and on the walls like in facade.js

  // steam out of the ground and a kitchen: soft puffs the graphics chip moves by itself
  const N = 30, g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = N
  g.setAttribute('from', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length: N }, (_, k) => [[190.5, .1, 232.6], [235, 3.2, 233.9], [160.2, .1, 229.4]][k % 3].concat(k / N + die(0, .02))).flat()), 4)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(200, 3, 231), 48)
  const steam = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { clock }, transparent: true, depthWrite: false, vertexShader: 'attribute vec4 from; uniform float clock; varying vec2 q; varying float a; void main() { float t = fract(clock * .16 + from.w); q = position.xy; a = smoothstep(0., .12, t) * (1. - t) * (1. - t); vec4 m = modelViewMatrix * vec4(from.xyz + vec3(sin(from.w * 40. + t * 4.) * .5 * t + t * .9, t * 4.2, sin(from.w * 70.) * .5 * t), 1.); m.xy += position.xy * (.3 + t * 1.5); gl_Position = projectionMatrix * m; }', fragmentShader: `varying vec2 q; varying float a; void main() { float d = 1. - dot(q, q); if (d < 0.) discard; gl_FragColor = vec4(${NIGHT ? '.42, .32, .24' : DARK ? '.75, .6, .55' : '.93, .93, .95'}, a * d * d * .5);
#include <colorspace_fragment>
}` })); steam.renderOrder = 3; scene.add(steam)
}

// flat pieces with a picture on them, all in one mesh. Corners go around so that the front is seen
class Flat {
  p = []; n = []; u = []; x = []
  quad(a, b, c, d, ...uv) { const i = this.p.length / 3, e = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a)).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...d), new THREE.Vector3(...a))).normalize(); for (const q of [a, b, c, d]) { this.p.push(...q); this.n.push(e.x, e.y, e.z) } this.u.push(...uv.flat()); this.x.push(i, i + 1, i + 2, i, i + 2, i + 3) }
  done() { const g = new THREE.BufferGeometry(); for (const [k, l, n] of [['position', this.p, 3], ['normal', this.n, 3], ['uv', this.u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, n)); g.setIndex(this.x); return g }
}
const ART = { mural: [0, 0, 1400, 520], word: [1410, 0, 300, 420], left: [1720, 0, 150, 420], on: [1880, 0, 150, 420], pool: [[0, 530, 480, 200], [490, 530, 480, 200]], tags: [[980, 530, 420, 250], [1410, 530, 260, 130]], gutter: [0, 740, 900, 76], dirt: [0, 830, 900, 100] } // where each picture is on the sheet: x, y, width, height
function tarmac(g, w, h) {
  g.fillStyle = '#6d6a76'; g.fillRect(0, 0, w, h); for (let k = 0; k < 9000; k++) { g.fillStyle = die() < .5 ? '#64616d' : '#787582'; g.fillRect(die(0, w), die(0, h), 3, 3) }
  for (let k = 0; k < 9; k++) { g.fillStyle = ['#5f5c69', '#7b7883', '#66636f'][k % 3]; g.fillRect(die(0, w - 90), die(0, h - 200), die(70, 190), die(70, 220)) }
  g.strokeStyle = '#55525f'; g.lineWidth = 3; for (let k = 0; k < 16; k++) { let x = die(0, w), y = die(0, h); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 7; j++) g.lineTo(x += die(-30, 30), y += die(6, 40)); g.stroke() }
}

function artwork(g) {
  const cut = ([x, y, w, h], f) => { g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); f(w, h); g.restore() }, worn = (w, h, n) => { g.globalCompositeOperation = 'destination-out'; for (let k = 0; k < n; k++) { g.globalAlpha = die(.3, .9); g.fillRect(die(0, w), die(0, h), die(2, 7), die(2, 12)) } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over' }, big = '"Lilita One",Impact,sans-serif'
  const star = (x, y, r) => { g.beginPath(); for (let j = 0; j < 12; j++) { const a = j * Math.PI / 6; g.lineTo(x + Math.sin(a) * (j % 2 ? r * .4 : r), y - Math.cos(a) * (j % 2 ? r * .4 : r)) } g.closePath(); g.fill() }
  cut(ART.mural, (w, h) => { // a sunrise over the towers, a wheel for a sun
    const cx = w * .77, cy = h * .56; g.fillStyle = '#2fb7c4'; g.fillRect(0, 0, w, h); g.fillStyle = '#57cbd0'; for (let k = 0; k < 28; k += 2) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(k * .2244) * 1700, cy + Math.sin(k * .2244) * 1700); g.lineTo(cx + Math.cos((k + 1) * .2244) * 1700, cy + Math.sin((k + 1) * .2244) * 1700); g.fill() }
    g.fillStyle = YELLOW; g.beginPath(); g.arc(cx, cy, 214, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 20; g.beginPath(); g.arc(cx, cy, 172, 0, 7); g.stroke(); g.lineWidth = 5; for (let k = 0; k < 18; k++) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(k * .349) * 168, cy + Math.sin(k * .349) * 168); g.stroke() } g.fillStyle = INK; g.beginPath(); g.arc(cx, cy, 20, 0, 7); g.fill()
    g.fillStyle = '#23407a'; for (const [x, y, q] of [[0, 330, 90], [84, 250, 70], [150, 300, 60], [206, 190, 78], [280, 270, 84], [360, 330, 100], [456, 236, 66], [518, 300, 90], [604, 350, 120], [720, 280, 70], [786, 330, 80], [1290, 300, 60], [1346, 360, 60]]) g.fillRect(x, y, q, h); g.fillRect(226, 120, 8, 80); g.fillRect(250, 104, 8, 90)
    g.fillStyle = '#ff5c93'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, 420); g.bezierCurveTo(w * .25, 330, w * .45, 520, w * .66, 440); g.bezierCurveTo(w * .8, 390, w * .9, 470, w, 410); g.lineTo(w, h); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 12; g.beginPath(); g.moveTo(0, 420); g.bezierCurveTo(w * .25, 330, w * .45, 520, w * .66, 440); g.bezierCurveTo(w * .8, 390, w * .9, 470, w, 410); g.stroke()
    g.font = `210px ${big}`; g.textBaseline = 'middle'; g.lineJoin = 'round'; for (const [t, x, y] of [['RIDE', 50, 150], ['CLEAN', 50, 350]]) { g.strokeStyle = INK; g.lineWidth = 34; g.strokeText(t, x, y); g.fillStyle = '#fff'; g.fillText(t, x, y) }
    g.fillStyle = '#e8222c'; for (let k = 0; k < 4; k++) star(560 + k * 74, 70, 30); worn(w, h, 900) })
  g.fillStyle = '#ffc928'; cut(ART.word, (w, h) => { g.save(); g.scale(1, h / 116); g.font = `112px ${big}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ALLEY', w / 2, 62, w); g.restore(); worn(w, h, 260) })
  const arrow = l => (w, h) => { g.beginPath(); for (const [x, y] of l) g.lineTo(x * w, y * h); g.fill(); worn(w, h, 160) }; cut(ART.left, arrow([[.98, 1], [.98, .4], [.52, .28], [.52, .12], [.02, .4], [.52, .66], [.52, .5], [.7, .52], [.7, 1]])); g.fillStyle = '#fff'; cut(ART.on, arrow([[.38, 1], [.38, .42], [.1, .42], [.5, 0], [.9, .42], [.62, .42], [.62, 1]]))
  // puddles: still water with a wet rim and a few slanted streaks of sky in it
  for (const q of ART.pool) cut(q, (w, h) => { const c = NIGHT ? ['#1d1d33', '#3b3547', '#7a5a48'] : DARK ? ['#3d3550', '#5d4a64', '#c98f7c'] : ['#565d72', '#6d7c92', '#b4c6d4']; g.shadowColor = 'rgba(24,22,38,.9)'; g.shadowBlur = 16; g.fillStyle = c[0]; g.beginPath(); for (let k = 0; k < 7; k++) { const x = w * (.17 + k * .11), y = h * die(.38, .62), a = w * die(.07, .12); g.moveTo(x + a, y); g.ellipse(x, y, a, h * die(.13, .3), 0, 0, 7) } g.fill(); g.shadowBlur = 0; g.globalCompositeOperation = 'source-atop'; for (const [x, k, i] of [[.02, 50, 1], [.3, 120, 1], [.68, 40, 1], [.24, 8, 2], [.62, 6, 2]]) { g.fillStyle = c[i]; g.beginPath(); g.moveTo(x * w, 0); g.lineTo(x * w + k, 0); g.lineTo(x * w + k + 90, h); g.lineTo(x * w + 90, h); g.fill() } })
  cut(ART.gutter, (w, h) => { g.fillStyle = '#85828c'; g.fillRect(0, 0, w, h); for (let k = 0; k < 900; k++) { g.fillStyle = die() < .5 ? '#7a7782' : '#908d97'; g.fillRect(die(0, w), die(0, h), 4, 3) } g.fillStyle = '#6a6773'; for (let x = 0; x < w; x += 150) g.fillRect(x, 0, 5, h); const d = g.createLinearGradient(0, 0, 0, h); for (const [t, o] of [[0, .5], [.12, 0], [.3, .05], [.5, .6], [.7, .05], [.88, 0], [1, .5]]) d.addColorStop(t, `rgba(40,38,54,${o})`); g.fillStyle = d; g.fillRect(0, 0, w, h) })
  cut(ART.dirt, (w, h) => { const d = g.createLinearGradient(0, 0, 0, h); d.addColorStop(0, 'rgba(28,24,42,.7)'); d.addColorStop(.35, 'rgba(28,24,42,.3)'); d.addColorStop(1, 'rgba(28,24,42,0)'); g.fillStyle = d; g.fillRect(0, 0, w, h) })
  cut(ART.tags[0], (w, h) => { g.font = `150px ${big}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.translate(w / 2, h / 2); g.rotate(-.08); g.strokeStyle = '#1a2145'; g.lineWidth = 30; g.strokeText('FIXED', 0, 0, w * .84); g.strokeStyle = '#2fd0c0'; g.lineWidth = 14; g.strokeText('FIXED', 0, 0, w * .84); g.fillStyle = '#ffc928'; g.fillText('FIXED', 0, 0, w * .84) })
  cut(ART.tags[1], (w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c8322b'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#c8322b'; g.font = '800 40px Rubik,Arial'; g.textAlign = 'center'; g.fillText('NO PARKING', w / 2, 62, w - 40); g.font = '700 24px Rubik,Arial'; g.fillText('ALLEY IN USE', w / 2, 98, w - 60) })
}
export { alleys }
