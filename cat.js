// Alleycat: five stops in the city, in any order, on any streets. The rules come first and touch no page, so node can test them.
export const STOPS = 5
// Where each gate stands: on the street you would ride to, which is not always the nearest one (a busway, a side road under the 'L', the edge of a parking lot). The last number: from how far it counts, where a second road runs along beside it
const PLACES = { 'Sox Park': [-575, 5678], 'Palmisano Park': [-1540, 4370], 'Chinatown Gate': [-395, 3240], 'Ping Tom Park': [-566, 2992], 'McCormick Place': [730, 3350], 'Soldier Field': [1071, 2182], 'Field Museum': [896, 1889, 27], 'Shedd Aquarium': [1215, 1732], 'Adler Planetarium': [1668, 1722], 'Buckingham Fountain': [598, 650], 'Union Station': [-976, 370], 'Willis Tower': [-615, 330], 'Board of Trade': [-370, 395], 'Harold Washington Library': [14, 640], 'Art Institute': [287, 235], 'The Bean': [283, -105], 'The Picasso': [-197, -135], 'Chicago Theatre': [-11, -378], 'Marina City': [-18, -690], 'Merchandise Mart': [-570, -662], 'Wrigley Building': [297, -834], 'Tribune Tower': [305, -948] }
export const gates = (net, sights) => sights.map(s => { const [x, z, r] = PLACES[s.n], i = net.near(x, z), w = net.edges[net.E[i]].w; return { n: s.n, i, x: net.X[i], z: net.Z[i], a: Math.atan2(net.TX[i], net.TZ[i]), w, r: r || Math.max(14, w + 7) } })
// meters by street from every gate to every other one, and last to the start. About 1 ms a gate
export const spread = (net, gates, start) => gates.map(g => { const l = net.left(net.reach(g.i), g.i); return [...gates.map(o => l[o.i]), l[start]] })

const ORDERS = (function all(l) { return l.length < 2 ? [l] : l.flatMap(k => all(l.filter(o => o !== k)).map(o => [k, ...o])) })([0, 1, 2, 3, 4])
const bits = (m, f) => { for (let k = 0; k < STOPS; k++) if (m >> k & 1) f(k) }
// The five for one race: 500 m apart or more, 6 to 9 km in the best order, and worth an argument: another order is nearly as good, and always riding to the nearest one is a fair plan but not the best. At most two of them are the same as last time, and one landmark is picked first, so the lonely ones by the lake get their turn too
export function draw(far, last = [], rnd = Math.random) {
  const n = far.length, must = rnd() * n | 0
  for (let k = 0; ; k++) {
    const five = k < 2000 ? [must] : []; while (five.length < STOPS) { const g = rnd() * n | 0; if (!five.includes(g)) five.push(g) }
    if (five.every(g => last.includes(g)) || five.some((a, i) => five.some((b, j) => j < i && far[a][b] < 500))) continue
    const l = ORDERS.map(o => o.reduce((l, s, i) => l + far[five[s]][i ? five[o[i - 1]] : n], 0)).sort((a, b) => a - b); if (l[0] < 6000 || l[0] > 9000 || l[1] > l[0] * 1.15) continue
    const t = ways(five.map(a => five.map(b => far[a][b]))), d = five.map(g => far[g]); let at = n, m = 31, easy = 0; while (m) { const s = next(t, d, at, m, 0); easy += d[s][at]; at = five[s]; m ^= 1 << s }
    if (k < 5000 && (easy < l[0] * 1.04 || easy > l[0] * 1.3 || five.filter(g => last.includes(g)).length > 2)) continue
    return five.sort(() => rnd() - .5)
  }
}
// The best way through any of the five that are still missing (as bits), standing at stop s: [bits * 5 + s]. d: meters between the five
export function ways(d) {
  const t = new Float64Array(32 * STOPS); for (let m = 1; m < 32; m++) for (let s = 0; s < STOPS; s++) { let b = 1e12; bits(m, k => b = Math.min(b, d[k][s] + t[(m ^ 1 << k) * STOPS + k])); t[m * STOPS + s] = b } return t
}
// For somebody on piece of street i, with left[k][i] meters to stop k: how much is still ahead of them,
export const rest = (t, left, i, m) => { let b = m ? 1e12 : 0; bits(m, k => b = Math.min(b, left[k][i] + t[(m ^ 1 << k) * STOPS + k])); return b }
// and where to go next. care: how much the way after that stop counts (0: just the nearest one, 1: the best order). taste adds meters to some of them
export const next = (t, left, i, m, care, taste = () => 0) => { let b = -1, l = 1e12; bits(m, k => { const d = left[k][i] + taste(k) + care * t[(m ^ 1 << k) * STOPS + k]; if (d < l) { l = d; b = k } }); return b }

// ---- What you see of it: a gate over the street at every stop (a wheel with a spoke card, a cloth with the name), a beam of light over the roofs, a low wall of light where the stop counts, and pins. The page hands its helpers in, like to the cup
export const TINT = ['#ff5c93', '#ffc928', '#35b6f2', '#2fd0c0', '#9a6bff']
const type = (c, t, x, y, px, room, fill, line) => { const f = p => `${p}px "Lilita One",Impact,sans-serif`; c.font = f(px); px *= Math.min(1, room / c.measureText(t).width); c.font = f(px); c.textAlign = 'center'; c.lineJoin = 'round'; if (line) { c.lineWidth = px * .22; c.strokeStyle = line; c.strokeText(t, x, y + px * .35) } c.fillStyle = fill; c.fillText(t, x, y + px * .35) }
// one pin, also for the card and (without a point) for the small map: s is its height, x and y the point
export const pin = (c, k, x, y, s, INK, point = true) => { const r = s * .37, h = y - s + r; for (const [g, f] of [[r, INK], [r * .84, '#fff'], [r * .72, TINT[k]]]) { c.fillStyle = f; c.beginPath(); if (g < r * .8 || !point) c.arc(x, h, g, 0, 7); else { c.arc(x, h, g, .82, Math.PI - .82, true); c.lineTo(x, y - (r - g) * 1.7) } c.fill() } type(c, k + 1, x, h, s * .47, s, '#fff', INK) }
export function signs({ THREE, scene, paint, mat, box, cyl, shape, INK, NIGHT, post }) {
  const none = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([], 3)), add = (m, order = 0) => { const o = new THREE.Mesh(none, m); o.visible = o.frustumCulled = false; o.renderOrder = order; scene.add(o); return o }
  // one picture for all of them: five cloths, five spoke cards, five numbers sprayed on the road
  let five = [], solid = []; const W = 1024, H = 1280, sheet = paint(W, H, () => {}), c = sheet.image.getContext('2d')
  const print = () => { c.clearRect(0, 0, W, H); five.forEach((g, k) => { const x = k * 204, y = k * 128, t = TINT[k]
    c.fillStyle = t; c.fillRect(0, y, W, 128); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(0, y + 6, W, 7); c.fillRect(0, y + 115, W, 7)
    for (const e of [0, W - 84]) { c.save(); c.beginPath(); c.rect(e, y, 84, 128); c.clip(); c.fillStyle = '#fff'; c.fillRect(e, y, 84, 128); c.fillStyle = INK; for (let i = -4; i < 6; i++) { c.beginPath(); c.moveTo(e + i * 42, y + 128); c.lineTo(e + i * 42 + 21, y + 128); c.lineTo(e + i * 42 + 85, y); c.lineTo(e + i * 42 + 64, y); c.fill() } c.restore() }
    type(c, g.n.toUpperCase(), W / 2, y + 65, 92, W - 220, '#fff', INK)
    c.fillStyle = INK; c.beginPath(); c.roundRect(x + 2, 642, 200, 256, 26); c.fill(); c.fillStyle = '#fff6e0'; c.beginPath(); c.roundRect(x + 11, 651, 182, 238, 18); c.fill(); c.save(); c.clip(); c.fillStyle = t; c.fillRect(x, 640, 204, 56); c.restore(); type(c, 'STOP', x + 102, 674, 38, 150, '#fff', INK); type(c, k + 1, x + 102, 794, 186, 170, t, INK)
    c.save(); c.translate(x + 102, 1090); c.scale(1, 1.55); c.strokeStyle = '#fff'; c.lineWidth = 13; c.beginPath(); c.arc(0, 0, 88, 0, 7); c.stroke(); type(c, k + 1, 0, 0, 136, 150, '#fff'); c.restore(); c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { c.beginPath(); c.arc(x + Math.random() * 204, 920 + Math.random() * 350, Math.random() ** 3 * 5, 0, 7); c.fill() } c.globalCompositeOperation = 'source-over' }); sheet.needsUpdate = true }
  const frames = add(mat('#fff', { vertexColors: true })), cloths = add(mat(NIGHT ? '#444' : '#fff', { map: sheet, emissive: '#fff', emissiveMap: sheet, emissiveIntensity: NIGHT ? .45 : .2, alphaTest: .5, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -40 })); frames.castShadow = frames.receiveShadow = cloths.receiveShadow = true
  const build = () => { const parts = [], P = [], U = [], v = new THREE.Vector3(), Y = 9.7
    five.forEach((g, k) => { const m = new THREE.Matrix4().makeRotationY(g.a).setPosition(g.x, 0, g.z), e = g.w + .8, t = TINT[k], put = (o, color, x, y, z = 0) => parts.push([o.translate(x, y, z).applyMatrix4(m), color])
      for (const s of [-1, 1]) { put(cyl(.22, .28, 7.3), INK, s * e, 3.65); solid.push(post(g.x + Math.cos(g.a) * e * s, g.z - Math.sin(g.a) * e * s, .45)); put(box(1.1, .28, 1.1), INK, s * e, .14); for (let i = 0; i < 6; i++) put(cyl(.33, .33, .42), i % 2 ? '#ffffff' : t, s * e, 1 + i * .42) }
      put(cyl(.17, .17, e * 2 + 1).rotateZ(Math.PI / 2), INK, 0, 7.2); put(new THREE.TorusGeometry(2.1, .2, 6, 40), INK, 0, Y); put(new THREE.TorusGeometry(1.86, .15, 6, 40), t, 0, Y); for (let i = 0; i < 16; i++) put(box(.05, 1.8, .05).translate(0, .95, 0).rotateZ(i * Math.PI / 8), '#eef1f8', 0, Y)
      // both sides of a flat thing, cut out of the picture above: corners in meters, then in pixels. The cloth has folds
      const face = (x, y, z, w, h, u, q, uw, uh, folds = 1, tilt = 0, lie = 0) => { for (const s of [0, Math.PI]) for (let i = 0; i < folds; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const f = (i + a) / folds; v.set((f - .5) * w, (b - .5) * h, folds > 1 ? ((i + a) % 2 - .5) * .2 * (1.3 - b) : 0); if (tilt) { const n = v.x; v.x = n * Math.cos(tilt) - v.y * Math.sin(tilt); v.y = n * Math.sin(tilt) + v.y * Math.cos(tilt) } if (lie) v.set(v.x, 0, -v.y); v.x += x; v.y += y; v.z += z; if (s) { v.x *= -1; v.z *= -1 } v.applyMatrix4(m); P.push(v.x, v.y, v.z); U.push((u + f * uw) / W, 1 - (q + (1 - b) * uh) / H) } }
      const w = Math.min(e * 2 - 1, 13), h = w / 8; face(0, 7 - h / 2, .12, w, h, 0, k * 128, W, 128, 12); face(0, Y, .26, 2.35, 3, k * 204, 640, 204, 260, 1, .14); face(0, .06, 8.5, 3.6, 6.2, k * 204, 912, 204, 356, 1, 0, 1) })
    frames.geometry.dispose(); frames.geometry = shape(parts); cloths.geometry.dispose(); const o = cloths.geometry = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); o.computeVertexNormals() }

  // light: which of the five a view shows is one number, so nothing is moved or hidden between two views
  const glow = add(new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { need: { value: 0 }, t: { value: 0 }, lit: { value: NIGHT ? 1.5 : 1.1 }, tint: { value: TINT.map(t => new THREE.Color(t)) } },
    vertexShader: `attribute vec3 at; uniform float need; uniform vec3 tint[5]; varying vec4 col; varying vec2 q; // at: which stop, how high, side of the beam (0: this is the wall)
      void main() { vec3 p = position; float far = distance(cameraPosition.xz, p.xz); q = at.zy; if (at.z != 0.) p.xz += normalize(vec2(p.z - cameraPosition.z, cameraPosition.x - p.x)) * at.z * max(4.5, far * .018);
        col = vec4(tint[int(at.x + .5)], at.z != 0. ? .8 * smoothstep(50., 150., far) : -.7); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); gl_Position.z = min(gl_Position.z, gl_Position.w * .9999); if (mod(floor(need / exp2(at.x) + .001), 2.) < .5) gl_Position = vec4(0., 0., 2., 1.); }`,
    fragmentShader: `uniform float t, lit; varying vec4 col; varying vec2 q;
      void main() { float s = 1. - abs(q.x), up = clamp(1. - q.y, 0., 1.); gl_FragColor = col.a < 0. ? vec4(col.rgb * lit, -col.a * (pow(up, 2.2) * (.75 + .25 * sin(q.y * 14. - t * 5.)) + step(.95, up) * .5)) : vec4(mix(col.rgb, vec3(1.), pow(s, 5.) * (lit - 1.) * .9) * lit, col.a * s * s * (3. - 2. * s) * smoothstep(0., .55, up));
#include <colorspace_fragment>
}` }), 3)
  const shine = () => { const P = [], A = []; five.forEach((g, k) => { for (const [s, h] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { P.push(g.x, h * 420, g.z); A.push(k, h, s) } for (let i = 0; i < 56; i++) for (const [s, h] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const a = (i + s) / 28 * Math.PI; P.push(g.x + Math.sin(a) * g.r, h * 2.6 + .05, g.z + Math.cos(a) * g.r); A.push(k, h, 0) } }); fill(glow, P, 'at', A, 3) }
  const fill = (o, P, name, A, n) => { o.geometry.dispose(); o.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3)).setAttribute(name, new THREE.Float32BufferAttribute(A, n)) }

  // pins: six flat pictures on the glass, the last one is the arrow, each with a needle down to its gate
  const art = paint(768, 160, c => { for (let k = 0; k < 5; k++) pin(c, k, k * 128 + 64, 156, 150, INK); c.fillStyle = '#fff'; c.strokeStyle = INK; c.lineWidth = 12; c.lineJoin = 'round'; c.beginPath(); c.moveTo(748, 80); c.lineTo(694, 40); c.lineTo(706, 80); c.lineTo(694, 120); c.closePath(); c.stroke(); c.fill() }); art.isVideoTexture = false // read by a shader of its own, not by one of three's: see paint() in kit.js
  const spot = Array.from({ length: 6 }, () => new THREE.Vector4()), u = { art: { value: art }, spot: { value: spot }, px: { value: new THREE.Vector2() }, tall: { value: 1 }, turn: { value: 1 } }
  const pins = add(new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, uniforms: u,
    vertexShader: `attribute vec4 at; uniform vec4 spot[6]; uniform vec2 px; uniform float tall, turn; varying vec2 q, k; // at: which one, corner, needle or head. spot: the foot on the glass, how many pixels the head is over it, how clear
      void main() { vec4 s = spot[int(at.x + .5)]; q = vec2((at.x + at.y * .5 + .5) / 6., at.z * .5 + .5); k = vec2(at.w, s.w); vec2 p = vec2(at.y * .4, at.z * .5) * tall;
        if (at.w > .5) p = vec2(at.y * 1.5, q.y * (s.z + tall * .1)); else if (at.x > 4.5) p = vec2((p.x + tall * .62) * turn, p.y + tall * .63); else p.y += s.z + tall * .5; gl_Position = s.w > 0. ? vec4(s.xy + p * px, 0., 1.) : vec4(0., 0., 2., 1.); }`,
    fragmentShader: `uniform sampler2D art; varying vec2 q, k; void main() { gl_FragColor = k.x > .5 ? vec4(.01, .015, .06, .8) : texture2D(art, q); gl_FragColor.a *= k.y;
#include <colorspace_fragment>
}` }), 10)
  { const P = [], A = []; for (const n of [1, 0]) for (let k = 0; k < 6 - n; k++) for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) { P.push(0, 0, 0); A.push(k, x, y, n) } fill(pins, P, 'at', A, 4) }

  const p = new THREE.Vector3(), near = [0, 1, 2, 3, 4], far = [0, 0, 0, 0, 0], ups = [], sides = [], low = [], heads = near.map(() => ({ x: 0, y: 0, w: 0 })), seen = []
  return { set(l) { this.show(false); five = l; print(); build(); shine(); this.show(true) }, show(on) { for (const o of [frames, cloths, glow, pins]) o.visible = on; if (!on) { for (const p of solid) p[2] = -9; solid = [] } },
    // before a view is drawn: its number, its size in pixels, the stops its rider still needs (as bits) and the one the line leads to. Gives back where the heads are, so that names keep away
    view(cam, v, w, h, left, aim, t) {
      const e = cam.projectionMatrix.elements, tall = Math.max(42, h * .078), up = ups[v] ||= [0, 0, 0, 0, 0], rim = 1 - tall * 2.3 / w; seen.length = 0; u.tall.value = tall; u.px.value.set(2 / w, 2 / h); glow.material.uniforms.need.value = left; glow.material.uniforms.t.value = t; glow.material.uniformsNeedUpdate = pins.material.uniformsNeedUpdate = true
      for (const k of near) far[k] = Math.hypot(five[k].x - cam.position.x, five[k].z - cam.position.z); near.sort((a, b) => far[a] - far[b]); spot[5].w = 0
      for (const k of near) { const s = spot[k]; s.w = 0; if (!(left >> k & 1)) continue
        p.set(five[k].x, 12, five[k].z).applyMatrix4(cam.matrixWorldInverse); const z = Math.max(1, Math.abs(p.z)); let x = p.x * e[0] / z, y = p.y * e[5] / z, want = tall * .4
        if (p.z > -1 || Math.abs(x) > rim) { if (k !== aim) continue; if (p.z < 0 || Math.abs(p.x) > z * .2 || !sides[v]) sides[v] = p.x < 0 ? -1 : 1; x = sides[v] * rim; y = Math.min(y, .3); want = up[k] = 0; spot[5].w = 1; u.turn.value = sides[v] } // out of sight: at the edge, with the arrow, lower than the lists there
        else for (const o of near) { if (o === k) break; const top = (spot[o].y - y) * h / 2 + spot[o].z + tall * .85; if (spot[o].w && Math.abs(spot[o].x - x) * w / 2 < tall * .75 && want < top && want > top - tall * 1.7) want = top } // two in the same place: the far one goes on top
        if (k === aim) { low[v] = (low[v] || 0) + (spot[5].w - (low[v] || 0)) * .15; y += (Math.min(-.23, Math.max(-.36, y)) - y) * low[v]; if (spot[5].w) spot[5].set(x, y, 0, 1) }
        up[k] += (want - up[k]) * .15; s.set(x, y, up[k], k === aim && spot[5].w ? 1 : Math.min(1, Math.max(0, (far[k] - 30) / 25))); if (s.w) { const q = heads[k]; q.x = x; q.y = y + (up[k] + tall * .5) * 2 / h; q.w = tall / h; seen.push(q) } }
      return seen
    } }
}
