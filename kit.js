// Shared by every map: the renderer, the light, and small helpers for building things.
import * as ALL from './three.module.js'
const $ = i => document.getElementById(i), V = (x, y, z) => new THREE.Vector3(x, y, z)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const COLORS = ['#ff5c93', '#2fd0c0', '#ffc928', '#6aa5ff', '#ff8a3c', '#b48aff', '#9ade3c', '#ffffff']
const INK = '#1a2145'
const HALF = 8 // half the road width
const smooth = x => (x = clamp(x, 0, 1), x * x * (3 - 2 * x))

// Low graphics, for chips and small computers that cannot keep up with the rest. The player picks it (blGfx), or the name of the chip does. Decided here, before anything is built
const soft = /SwiftShader|llvmpipe|softpipe|Basic Render/i, weak = (chip, ua = '', gb = 8) => gb <= 4 || /CrOS/.test(ua) || soft.test(chip) || /\bU?HD Graphics|\bGMA\b|Express Chipset|Iris(?!.*Xe)|Mali|Adreno(?!.* X\d)|PowerVR|Radeon(\(TM\))? (HD|R\d Graphics|Vega \d+ Graphics)/i.test(chip)
let GFX = '', chip = ''; try { GFX = localStorage.blGfx } catch {} { const g = document.createElement('canvas').getContext('webgl2'); if (g) { chip = g.getParameter(g.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL || g.RENDERER); g.getExtension('WEBGL_lose_context')?.loseContext() } }
const AUTO = weak(chip, navigator.userAgent, navigator.deviceMemory), LOW = GFX === 'low' || GFX !== 'high' && AUTO
// round things get by with fewer sides on low
const round = (K, ...at) => class extends K { constructor(...a) { for (const i of at) if (a[i] > 8) a[i] = Math.max(6, Math.round(a[i] * .6)); super(...a) } }
const THREE = LOW ? { ...ALL, CylinderGeometry: round(ALL.CylinderGeometry, 3), ConeGeometry: round(ALL.ConeGeometry, 2), SphereGeometry: round(ALL.SphereGeometry, 1, 2), TorusGeometry: round(ALL.TorusGeometry, 2, 3), CapsuleGeometry: round(ALL.CapsuleGeometry, 3), CircleGeometry: round(ALL.CircleGeometry, 1), LatheGeometry: round(ALL.LatheGeometry, 1) } : ALL
const cv = $('cv'), renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !LOW || !soft.test(chip), stencil: LOW, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.setScissorTest(true)
if (LOW) { // no finishing pass: every material mixes in its own fog and grades its own color, straight onto the screen
  const C = THREE.ShaderChunk; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; C.opaque_fragment += '\n' + C.fog_fragment; C.fog_fragment = ''; C.colorspace_fragment = `#ifdef GLOW // light on top of light: as much as it would brighten a dark road
  gl_FragColor = vec4(graded(gl_FragColor.rgb * gl_FragColor.a + .02) - graded(vec3(.02)), 1.);
#else
  gl_FragColor.rgb = graded(gl_FragColor.rgb);
#ifndef OPAQUE // see-through things mix with colors that are already graded: what is dark has to cover less for that, what is bright more
  gl_FragColor.a = mix(1. - pow(1. - min(gl_FragColor.a, 1.), .45), pow(gl_FragColor.a, .45), dot(gl_FragColor.rgb, vec3(.3, .55, .15)));
#endif
#endif`; Object.assign(ALL.Material.prototype, { onBeforeCompile(q) { if (this.blending === ALL.AdditiveBlending) q.fragmentShader = '#define GLOW\n' + q.fragmentShader }, customProgramCacheKey() { return this.onBeforeCompile + this.blending } })
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace(/shadow = \([^=]*?\) \* 0\.2;/, 'shadow = texture(shadowMap, shadowCoord.xyz);').replace(/float phi = [^;]*;/, '') // one look at the shadows instead of five
  C.colorspace_pars_fragment += `
vec3 graded(vec3 c) { float p = max(c.r, max(c.g, c.b)); if (p > .8) { float n = 1. - .04 / (p - .6); c *= n / p; c = mix(vec3(n), c, 1. / (.12 * (p - n) + 1.)); }
  vec3 a = sqrt(max(c, vec3(0.))), b = sqrt(a); c = clamp(.662 * a + .684 * b - .3236 * sqrt(b) - .0225 * c, 0., 1.); float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), c, 1.08);
  return mix(c, c * c * (3. - 2. * c), .16) + mix(vec3(-.004, .002, .018), vec3(.016, .006, -.012), l); }` }
const scene = new THREE.Scene(); // time of day: the lobby saves it, another computer in the race hears it from the first one. Everything below reads it once, while the world is built
const TIMES = { day: 'Day', sunset: 'Sunset', night: 'Night', rain: 'Rain' }; let TIME = 'day'; try { const s = (/\/screen(\.html)?$/.test(location.pathname) ? sessionStorage : localStorage).blTime; if (Object.hasOwn(TIMES, s)) TIME = s } catch {}
const LIGHT = { // sky from the top down to the haze, cloud color and how much of it, light from everywhere, light from the sun or moon, where that stands
  day: { top: '#3f8fcf', mid: '#9accea', low: '#f1dfd3', cloud: [255, 252, 248], thick: .95, all: ['#dff0ff', '#c4a792', 2.1], sun: ['#fff0d8', 2.6], from: [260, 900, 420] },
  sunset: { top: '#3d5aa6', mid: '#e3967f', low: '#ffc98a', cloud: [255, 196, 170], thick: .8, all: ['#d9cdf0', '#c08a6a', 1.7], sun: ['#ffb26b', 3.1], from: [600, 620, 480] },
  night: { top: '#070d26', mid: '#1b2a57', low: '#46406e', cloud: [58, 62, 104], thick: .7, all: ['#8fa6ee', '#6a5a7c', 1.05], sun: ['#a8bdff', .8], from: [260, 900, 420] },
  rain: { top: '#39455f', mid: '#56647f', low: '#7a859c', cloud: [92, 102, 126], thick: 1, all: ['#a5b8dd', '#585a70', 1.35], sun: ['#c2d0ee', .8], from: [60, 900, 90] } }[TIME], NIGHT = TIME === 'night', RAIN = TIME === 'rain', DARK = TIME !== 'day' // rain: the light comes from right above, so its shadow map also tells where a roof keeps things dry
scene.fog = new THREE.Fog(LIGHT.low, 210, 900)
const paint = (w, h, f, rep) => { const c = document.createElement('canvas'), g = c.getContext('2d'), k = LOW && w * h > 3e6 ? 2 : 1; c.width = w / k; c.height = h / k; g.scale(1 / k, 1 / k); f(g, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = LOW ? 2 : 8; if (LOW) { t.isVideoTexture = true; t.update = () => {} } if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t }
const HAZE = LIGHT.low, sky = paint(...LOW && !NIGHT ? [1024, 512] : [1536, 768], (g, w, h) => { // clouds on a flat layer overhead, so they shrink toward the horizon like real ones
  const T = Float32Array.from({ length: 65536 }, Math.random), hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = i & 255, b = i + 1 & 255, c = (j & 255) << 8, d = (j + 1 & 255) << 8; return (T[a + c] * (1 - u) + T[b + c] * u) * (1 - v) + (T[a + d] * (1 - u) + T[b + d] * u) * v }
  const puff = (x, y, n = 5) => { let s = 0, k = .5; for (let i = 0; i < n; i++) { s += noise(x, y) * k; x = x * 2.03 + 17; y = y * 2.03 + 5; k *= .5 } return s }, im = g.createImageData(w, h), o = im.data, top = hex(LIGHT.top), mid = hex(LIGHT.mid), low = hex(HAZE)
  for (let y = 0; y < h; y++) { const e = (.5 - (y + .5) / h) * Math.PI, up = Math.max(0, Math.sin(e)), c = Math.cos(e), t = Math.min(1, up * 1.5), f = smooth(up / (RAIN ? .8 : .3)); for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; let d = 0, l = 1; if (up > .015) { const a = x / w * 6.28319, k = 2.1 / (up + .1), X = Math.cos(a) * c * k + 40, Z = Math.sin(a) * c * k + 40; d = smooth((puff(X, Z) - (RAIN ? .2 : .47)) / .17) * smooth(RAIN ? (up - .1) / .6 : (up - .015) / .1) * LIGHT.thick; if (d > .02) l = 1 - (RAIN ? .5 : .2) * smooth((puff(X - .16, Z - .1, 4) - .42) / .3) }
      for (let j = 0; j < 3; j++) { const s = low[j] + (mid[j] - low[j]) * f, q = s + (top[j] - s) * t * t; o[i + j] = q + (LIGHT.cloud[j] * (j === 2 ? l + (1 - l) * .25 : l) - q) * d } o[i + 3] = 255 } }
  g.putImageData(im, 0, 0)
  if (NIGHT) { for (let k = 0; k < 1500; k++) { const x = Math.random() * w, e = Math.asin(.12 + .88 * Math.random()), y = (.5 - e / Math.PI) * h, i = ((y | 0) * w + (x | 0)) * 4; g.fillStyle = `rgba(${Math.random() < .3 ? '255,226,190' : '214,226,255'},${(.25 + .75 * Math.random() ** 3) * (o[i + 2] > 96 ? .25 : 1)})`; g.fillRect(x, y, Math.min(4, 1.1 / Math.cos(e)), 1.2) }
    const X = w * .67, Y = h * .335, m = g.createRadialGradient(X, Y, 6, X, Y, 74); m.addColorStop(0, 'rgba(200,214,255,.5)'); m.addColorStop(1, 'rgba(200,214,255,0)'); g.fillStyle = m; g.fillRect(X - 80, Y - 80, 160, 160); g.fillStyle = '#f4f2e4'; g.beginPath(); g.ellipse(X, Y, 12.5, 11, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(150,158,190,.45)'; for (const [a, b, r] of [[-4, -2, 3], [3, 3, 2.4], [4, -5, 1.7]]) { g.beginPath(); g.arc(X + a, Y + b, r, 0, 7); g.fill() } } })
if (LOW) sky.isVideoTexture = false // becomes a cube, which three has to read by itself
sky.mapping = THREE.EquirectangularReflectionMapping; scene.background = sky
scene.add(new THREE.HemisphereLight(...LIGHT.all))
const sun = new THREE.DirectionalLight(...LIGHT.sun); sun.position.set(-330, 440, 250); sun.castShadow = true
Object.assign(sun.shadow.camera, { left: -430, right: 430, top: 380, bottom: -380, near: 10, far: 1300 }); sun.shadow.mapSize.setScalar(LOW ? 2048 : 8192); sun.shadow.normalBias = .7; scene.add(sun)
const NOISE = `float h2(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }`
// low graphics has no mirror for the wet road: what lies flat gets darker and takes some color from the sky, most of it in the puddles and far ahead. Grass and snow do not
if (LOW && RAIN) THREE.ShaderChunk.opaque_fragment = THREE.ShaderChunk.opaque_fragment.replace('#ifdef USE_FOG', `#ifdef LAMBERT
  { vec3 up = viewMatrix[1].xyz, c = gl_FragColor.rgb, at = cameraPosition + (vec4(-vViewPosition, 0.) * viewMatrix).xyz; float pool = smoothstep(.1, .45, sin(at.x * .21 + 2. * sin(at.z * .13)) * sin(at.z * .19 + 2. * sin(at.x * .11))), snow = 0., dry = max(smoothstep(.25, .5, 1. - max(c.r, c.b) / max(c.g, 1e-3)), snow);
    gl_FragColor.rgb = mix(c, mix(c * mix(.62, .45, pool), vec3(${new THREE.Color(LIGHT.low).toArray().map(x => x.toFixed(3))}), .04 + .06 * pool + mix(.3, .8, pool) * pow(1. - clamp(dot(normalize(vViewPosition), up), 0., 1.), 5.)), (1. - dry) * smoothstep(.9, .97, dot(normal, up))); }
#endif
#ifdef USE_FOG`)
// after dark, anything in window yellow shines
const panes = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
vec3 pane = diffuseColor.rgb;
#ifdef USE_MAP
pane = sampledDiffuseColor.rgb;
#endif
totalEmissiveRadiance += vec3(1., .62, .26) * smoothstep(.24, .1, distance(pane, vec3(1., .77, .32))) * ${NIGHT ? '2.2' : '.9'};`) }
const mat = (color, o = {}) => { const m = new THREE.MeshLambertMaterial({ color, ...o }); if (DARK) m.onBeforeCompile = panes; return m }
const mesh = (geo, m, x = 0, y = 0, z = 0, parent = scene, cast = true) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o }
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n)
// and lamps throw a warm circle on the ground
const poolGeo = DARK && new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMat = DARK && new THREE.MeshBasicMaterial({ color: NIGHT ? '#e0a058' : RAIN ? '#8a5a2c' : '#5c3a1c', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -30, map: paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let k = 0; k <= 8; k++) r.addColorStop(k / 8, `rgba(255,255,255,${(1 - k / 8) ** 2.2})`); g.clearRect(0, 0, 128, 128); g.fillStyle = r; g.fillRect(0, 0, 128, 128) }) })
const pools = (list, w = 15) => { if (DARK) { const o = inst(poolGeo, poolMat, list.map(([x, y, z]) => [x, y + .07, z, w, 1, w]), false); o.renderOrder = 1; o.receiveShadow = false } }
const lampMat = new THREE.MeshBasicMaterial({ color: '#fff3c4' }); if (DARK) lampMat.color.set('#ffd89a').multiplyScalar(NIGHT || RAIN ? 3.2 : 1.8)
const pick = a => a[Math.random() * a.length | 0]

// strip that follows a path between two sideways offsets; keep(i) skips pieces, heights are added to the road
function ribbon(pts, right, a, b, ya, yb, m, keep = () => true, loop = true, cast = false, flat = false) {
  const n = pts.length, pos = [], uv = [], idx = [], F = f => typeof f === 'function' ? f : () => f; a = F(a); b = F(b); ya = F(ya); yb = F(yb)
  for (let k = 0; k <= n; k++) { const i = k % n, p = pts[i], r = right[i], A = a(i), B = b(i), t = pts === road.P && !flat ? road.bank[i] : 0; pos.push(p.x + r.x * A, p.y + t * A + ya(i), p.z + r.z * A, p.x + r.x * B, p.y + t * B + yb(i), p.z + r.z * B); uv.push(0, k * road.DS / 16, 1, k * road.DS / 16) }
  for (let i = 0; i < (loop ? n : n - 1); i++) if (keep(i)) idx.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3)
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
  m.side = THREE.DoubleSide; return mesh(g, m, 0, 0, 0, scene, cast)
}
const inst = (geo, m, list, cast = true, parent = scene) => { // list: [x,y,z, sx,sy,sz, turn, color]
  const o = new THREE.InstancedMesh(geo, m, Math.max(1, list.length)), d = new THREE.Object3D(), c = new THREE.Color(); o.count = list.length
  list.forEach(([x, y, z, a = 1, b = 1, e = 1, r = 0, col], i) => { d.position.set(x, y, z); d.scale.set(a, b, e); d.rotation.y = r; d.updateMatrix(); o.setMatrixAt(i, d.matrix); if (col) o.setColorAt(i, c.set(col)) })
  o.castShadow = cast; o.receiveShadow = true; o.frustumCulled = false; parent.add(o); return o
}

const words = (t, bg, fg, w = 1024, h = 160) => paint(w, h, c => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = fg; c.font = `${h * .68}px "Lilita One",Impact,sans-serif`; c.textAlign = 'center'; c.fillText(t, w / 2, h * .74, w * .92) })

// everything the game needs to know about a road, worked out from its middle line
let road = {}
function track(P, DS, bank, gap, lips) {
  const N = P.length, at = i => ((i % N) + N) % N
  const isLip = i => lips.includes(i)
  const Tn = P.map((_, i) => P[at(i + 1)].clone().sub(P[at(i - 1)]).setY(0).normalize())
  const slope = P.map((p, i) => gap[i] ? 0 : (isLip(i) ? p.y - P[at(i - 1)].y : P[at(i + 1)].y - p.y) / DS)
  const Rt = Tn.map(t => V(-t.z, 0, t.x)), head = Tn.map(t => Math.atan2(t.x, t.z)), hy = (i, l) => P[i].y + bank[i] * l
  const bend = P.map((_, i) => wrap(head[at(i + 10)] - head[at(i - 10)]) / (20 * DS))
  return road = { P, DS, bank, Tn, slope, Rt, head, hy, bend }
}
await document.fonts.load('40px "Lilita One"').catch(() => {})
// low graphics: whatever stands still in a plain color becomes one piece per square and kind of material. What animate() moves is left alone, the small pieces are only drawn near the camera
const small = [], slims = new WeakMap(), slim = g => { // points that are the same become one
  if (slims.has(g)) return slims.get(g); const { position: p, normal: n, color: c } = g.attributes, from = g.index?.array, seen = new Map(), at = [], idx = []
  for (let j = 0, N = from ? from.length : p.count; j < N; j++) { const i = from ? from[j] : j, k = p.getX(i) * 1.2345 + p.getY(i) * 765.43 + p.getZ(i) * 54321.7 + n.getX(i) * 3.217 + n.getY(i) * 17.73 + n.getZ(i) * 97.13 + (c ? c.getX(i) * 1013.3 + c.getY(i) * 3307.7 + c.getZ(i) * 7717.1 : 0); let q = seen.get(k); if (q === undefined) { seen.set(k, q = at.length); at.push(i) } idx.push(q) }
  g.boundingSphere || g.computeBoundingSphere(); const raw = t => { if (!t) return; const a = new Float32Array(at.length * 3); for (let i = 0; i < at.length; i++) { a[i * 3] = t.getX(at[i]); a[i * 3 + 1] = t.getY(at[i]); a[i * 3 + 2] = t.getZ(at[i]) } return a }, o = { k: at.length, p: raw(p), n: raw(n), c: raw(c), idx, r: g.boundingSphere.radius + g.boundingSphere.center.length() }; slims.set(g, o); return o }
// from far away the thin triangles stay out: narrower than a pixel, they would only flicker
const thin = (o, near = 200) => { const g = o.geometry, p = g.attributes.position.array, x = g.index.array, n = x.length, keep = new Uint8Array(n), len = (a, b) => (p[a] - p[b]) ** 2 + (p[a + 1] - p[b + 1]) ** 2 + (p[a + 2] - p[b + 2]) ** 2; let big = 0
  for (let i = 0; i < n; i += 3) { const a = x[i] * 3, b = x[i + 1] * 3, c = x[i + 2] * 3, A = len(a, b), B = len(b, c), C = len(c, a), L = Math.max(A, B, C); if (2 * (A * B + B * C + C * A) - A * A - B * B - C * C > L) { keep[i] = 1; big += 3 } } // (4 x area)^2 against the longest side: about half a meter
  const y = new x.constructor(n); for (let i = 0, a = 0, b = big; i < n; i += 3) { const to = keep[i] ? (a += 3) - 3 : (b += 3) - 3; y[to] = x[i]; y[to + 1] = x[i + 1]; y[to + 2] = x[i + 2] } g.index.array = y
  if (!g.boundingSphere) g.computeBoundingSphere(); const { center: c, radius: r } = g.boundingSphere; o.onBeforeRender = (_, __, cam) => { g.drawRange.count = Math.hypot(c.x - cam.position.x, c.z - cam.position.z) - r > near ? big : n } }
const settle = (root, animate, later = []) => { // later: what somebody hides or moves some day, it stays a thing of its own
  const S = 200, all = [], moves = new Set([sun, sun.target, ...later]), lots = new Map(), sign = ({ position: p, quaternion: q, scale: k, visible, instanceMatrix: m, instanceColor: c, count = 0, material }) => p.x + p.y * 1.37 + p.z * 1.71 + q.x * 211 + q.y * 307 + q.z * 401 + q.w * 503 + k.x * 601 + k.y * 701 + k.z * 809 + visible * 1e4 + count * 1.9e4 + (m ? m.version * 2.3e4 : 0) + (c ? c.version * 2.9e4 : 0) + (material?.color ? material.color.getHex() / 7 : 0)
  root.updateMatrixWorld(true); root.traverseVisible(o => all.push([o, animate && sign(o)])); if (animate) for (const t of [2.3, 31, 170, 0]) { animate(t); for (const [o, s] of all) if (sign(o) !== s) moves.add(o) }
  const M = new THREE.Matrix4(), I = new THREE.Matrix4(), one = new THREE.Color(1, 1, 1), v = new THREE.Vector3(), at = new THREE.Vector3()
  for (const [o] of all) { const m = o.material; if (!m?.isMeshLambertMaterial || m.map || m.transparent || m.envMap || m.emissiveMap || moves.has(o) || !o.geometry.attributes.normal || /vertexShader/.test(m.onBeforeCompile)) continue
    const g = slim(o.geometry); if (g.k > 4000) continue; let up = o.parent; while (up !== root && !moves.has(up)) up = up.parent; M.copy(up.matrixWorld).invert().multiply(o.matrixWorld)
    const kind = [up.id, m.side, m.emissive.getHex(), m.emissiveIntensity, m.flatShading, o.castShadow, o.receiveShadow, o.renderOrder, m.onBeforeCompile].join()
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) { const w = new THREE.Matrix4(); if (o.isInstancedMesh) { o.getMatrixAt(k, w); w.premultiply(M) } else w.copy(M); const e = w.elements, r = g.r * w.getMaxScaleOnAxis(); at.setFromMatrixPosition(w)
      const key = `${kind}|${r < 1.6}|${up === root && animate ? Math.floor(at.x / S) + ',' + Math.floor(at.z / S) : ''}`; let l = lots.get(key); if (!l) lots.set(key, l = { m, o, up, tiny: r < 1.6, items: [], n: 0, i: 0 })
      const c = o.instanceColor && o.isInstancedMesh ? new THREE.Color().fromArray(o.instanceColor.array, k * 3) : one.clone(); l.items.push([g, e, c.multiply(m.color)]); l.n += g.k; l.i += g.idx.length }
    o.visible = o.matrixAutoUpdate = false; o.material = null } // kept, for whoever counts the people, but no shader is made for it
  for (const l of lots.values()) { const pos = new Float32Array(l.n * 3), nor = new Int8Array(l.n * 4), col = new Uint16Array(l.n * 4).fill(65535), idx = new (l.n > 65535 ? Uint32Array : Uint16Array)(l.i); let a = 0, b = 0
    for (const [{ k, p, n, c, idx: tri }, e, q] of l.items) { const [x0, x1, x2, , y0, y1, y2, , z0, z1, z2, , X, Y, Z] = e, A = 1 / (x0 * x0 + x1 * x1 + x2 * x2), B = 1 / (y0 * y0 + y1 * y1 + y2 * y2), C = 1 / (z0 * z0 + z1 * z1 + z2 * z2), flip = x0 * (y1 * z2 - y2 * z1) - y0 * (x1 * z2 - x2 * z1) + z0 * (x1 * y2 - x2 * y1) < 0
      for (let t = 0; t < tri.length; t += 3) { idx[b++] = a + tri[t]; idx[b++] = a + tri[t + (flip ? 2 : 1)]; idx[b++] = a + tri[t + (flip ? 1 : 2)] }
      for (let i = 0; i < k * 3; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2], u = n[i] * A, f = n[i + 1] * B, w = n[i + 2] * C, nx = x0 * u + y0 * f + z0 * w, ny = x1 * u + y1 * f + z1 * w, nz = x2 * u + y2 * f + z2 * w, L = 127 / (Math.hypot(nx, ny, nz) || 1)
        pos[a * 3] = x0 * x + y0 * y + z0 * z + X; pos[a * 3 + 1] = x1 * x + y1 * y + z1 * z + Y; pos[a * 3 + 2] = x2 * x + y2 * y + z2 * z + Z; nor[a * 4] = nx * L; nor[a * 4 + 1] = ny * L; nor[a * 4 + 2] = nz * L
        col[a * 4] = Math.min(1, q.r * (c ? c[i] : 1)) * 65535; col[a * 4 + 1] = Math.min(1, q.g * (c ? c[i + 1] : 1)) * 65535; col[a * 4 + 2] = Math.min(1, q.b * (c ? c[i + 2] : 1)) * 65535; a++ } }
    const g = new THREE.BufferGeometry(), m = l.m.clone(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setIndex(new THREE.BufferAttribute(idx, 1)); m.color.set('#fff'); m.vertexColors = true; m.onBeforeCompile = l.m.onBeforeCompile
    const o = mesh(g, m, 0, 0, 0, l.up, l.o.castShadow); o.receiveShadow = l.o.receiveShadow; o.renderOrder = l.o.renderOrder; o.matrixAutoUpdate = false; g.computeBoundingSphere(); if (l.up === root) thin(o); if (l.tiny && l.up === root && animate) small.push({ o, ...g.boundingSphere.center, far: 240 + g.boundingSphere.radius }) }
  if (animate) for (const [o] of all) o.matrixAutoUpdate &&= moves.has(o); else root.updateMatrixWorld = () => {} // nobody has to work out again where these are
}
export { THREE, $, V, clamp, rnd, wrap, smooth, COLORS, INK, HALF, cv, renderer, weak, GFX, AUTO, LOW, scene, sun, sky, TIMES, TIME, LIGHT, NIGHT, RAIN, DARK, NOISE, poolGeo, poolMat, pools, lampMat, paint, words, mat, mesh, box, cyl, pick, ribbon, inst, track, small, settle, thin }
