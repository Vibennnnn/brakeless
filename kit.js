// Shared by every map: the renderer, the light, and small helpers for building things.
import * as THREE from './three.module.js'
const $ = i => document.getElementById(i), V = (x, y, z) => new THREE.Vector3(x, y, z)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = (a, b) => a + Math.random() * (b - a), wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const COLORS = ['#ff5c93', '#2fd0c0', '#ffc928', '#6aa5ff', '#ff8a3c', '#b48aff', '#9ade3c', '#ffffff']
const INK = '#1a2145'
const HALF = 8 // half the road width
const smooth = x => (x = clamp(x, 0, 1), x * x * (3 - 2 * x))

const cv = $('cv'), renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; renderer.setScissorTest(true)
const scene = new THREE.Scene(); // time of day: the lobby saves it, another computer in the race hears it from the first one. Everything below reads it once, while the world is built
const TIMES = { day: 'Day', sunset: 'Sunset', night: 'Night', rain: 'Rain' }; let TIME = 'day'; try { const s = (/\/screen(\.html)?$/.test(location.pathname) ? sessionStorage : localStorage).blTime; if (Object.hasOwn(TIMES, s)) TIME = s } catch {}
const LIGHT = { // sky from the top down to the haze, cloud color and how much of it, light from everywhere, light from the sun or moon, where that stands
  day: { top: '#3f8fcf', mid: '#9accea', low: '#f1dfd3', cloud: [255, 252, 248], thick: .95, all: ['#dff0ff', '#c4a792', 2.1], sun: ['#fff0d8', 2.6], from: [260, 900, 420] },
  sunset: { top: '#3d5aa6', mid: '#e3967f', low: '#ffc98a', cloud: [255, 196, 170], thick: .8, all: ['#d9cdf0', '#c08a6a', 1.7], sun: ['#ffb26b', 3.1], from: [600, 620, 480] },
  night: { top: '#070d26', mid: '#1b2a57', low: '#46406e', cloud: [58, 62, 104], thick: .7, all: ['#8fa6ee', '#6a5a7c', 1.05], sun: ['#a8bdff', .8], from: [260, 900, 420] },
  rain: { top: '#39455f', mid: '#56647f', low: '#7a859c', cloud: [92, 102, 126], thick: 1, all: ['#a5b8dd', '#585a70', 1.35], sun: ['#c2d0ee', .8], from: [60, 900, 90] } }[TIME], NIGHT = TIME === 'night', RAIN = TIME === 'rain', DARK = TIME !== 'day' // rain: the light comes from right above, so its shadow map also tells where a roof keeps things dry
scene.fog = new THREE.Fog(LIGHT.low, 210, 900)
const paint = (w, h, f, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t }
const HAZE = LIGHT.low, sky = paint(1536, 768, (g, w, h) => { // clouds on a flat layer overhead, so they shrink toward the horizon like real ones
  const T = Float32Array.from({ length: 65536 }, Math.random), hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = i & 255, b = i + 1 & 255, c = (j & 255) << 8, d = (j + 1 & 255) << 8; return (T[a + c] * (1 - u) + T[b + c] * u) * (1 - v) + (T[a + d] * (1 - u) + T[b + d] * u) * v }
  const puff = (x, y, n = 5) => { let s = 0, k = .5; for (let i = 0; i < n; i++) { s += noise(x, y) * k; x = x * 2.03 + 17; y = y * 2.03 + 5; k *= .5 } return s }, im = g.createImageData(w, h), o = im.data, top = hex(LIGHT.top), mid = hex(LIGHT.mid), low = hex(HAZE)
  for (let y = 0; y < h; y++) { const e = (.5 - (y + .5) / h) * Math.PI, up = Math.max(0, Math.sin(e)), c = Math.cos(e), t = Math.min(1, up * 1.5), f = smooth(up / (RAIN ? .8 : .3)); for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; let d = 0, l = 1; if (up > .015) { const a = x / w * 6.28319, k = 2.1 / (up + .1), X = Math.cos(a) * c * k + 40, Z = Math.sin(a) * c * k + 40; d = smooth((puff(X, Z) - (RAIN ? .2 : .47)) / .17) * smooth(RAIN ? (up - .1) / .6 : (up - .015) / .1) * LIGHT.thick; if (d > .02) l = 1 - (RAIN ? .5 : .2) * smooth((puff(X - .16, Z - .1, 4) - .42) / .3) }
      for (let j = 0; j < 3; j++) { const s = low[j] + (mid[j] - low[j]) * f, q = s + (top[j] - s) * t * t; o[i + j] = q + (LIGHT.cloud[j] * (j === 2 ? l + (1 - l) * .25 : l) - q) * d } o[i + 3] = 255 } }
  g.putImageData(im, 0, 0)
  if (NIGHT) { for (let k = 0; k < 1500; k++) { const x = Math.random() * w, e = Math.asin(.12 + .88 * Math.random()), y = (.5 - e / Math.PI) * h, i = ((y | 0) * w + (x | 0)) * 4; g.fillStyle = `rgba(${Math.random() < .3 ? '255,226,190' : '214,226,255'},${(.25 + .75 * Math.random() ** 3) * (o[i + 2] > 96 ? .25 : 1)})`; g.fillRect(x, y, Math.min(4, 1.1 / Math.cos(e)), 1.2) }
    const X = w * .67, Y = h * .335, m = g.createRadialGradient(X, Y, 6, X, Y, 74); m.addColorStop(0, 'rgba(200,214,255,.5)'); m.addColorStop(1, 'rgba(200,214,255,0)'); g.fillStyle = m; g.fillRect(X - 80, Y - 80, 160, 160); g.fillStyle = '#f4f2e4'; g.beginPath(); g.ellipse(X, Y, 12.5, 11, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(150,158,190,.45)'; for (const [a, b, r] of [[-4, -2, 3], [3, 3, 2.4], [4, -5, 1.7]]) { g.beginPath(); g.arc(X + a, Y + b, r, 0, 7); g.fill() } } })
sky.mapping = THREE.EquirectangularReflectionMapping; scene.background = sky
scene.add(new THREE.HemisphereLight(...LIGHT.all))
const sun = new THREE.DirectionalLight(...LIGHT.sun); sun.position.set(-330, 440, 250); sun.castShadow = true
Object.assign(sun.shadow.camera, { left: -430, right: 430, top: 380, bottom: -380, near: 10, far: 1300 }); sun.shadow.mapSize.set(8192, 8192); sun.shadow.normalBias = .7; scene.add(sun)
const NOISE = `float h2(vec2 p) { p = fract(p * vec2(.1031, .1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1., 0.)), f.x), mix(h2(i + vec2(0., 1.)), h2(i + vec2(1., 1.)), f.x), f.y); }`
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
export { THREE, $, V, clamp, rnd, wrap, smooth, COLORS, INK, HALF, cv, renderer, scene, sun, sky, TIMES, TIME, LIGHT, NIGHT, RAIN, DARK, NOISE, poolGeo, poolMat, pools, lampMat, paint, words, mat, mesh, box, cyl, pick, ribbon, inst, track }
