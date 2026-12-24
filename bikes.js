// Skins and bike builds: what there is to pick, what each part does to the ride, and how it all looks.
import { THREE, V, scene, sky, sun, NIGHT, RAIN, DARK, poolGeo, poolMat, renderer, mesh, box, cyl, paint, INK, pick, clamp } from './kit.js'

// ---------- skins. c = the rider's color on the map and the phone, css = the swatch on the phone
const star = (g, x, y, r) => { g.beginPath(); for (let k = 0; k < 12; k++) g.lineTo(x + Math.sin(k * Math.PI / 6) * (k % 2 ? r * .5 : r), y - Math.cos(k * Math.PI / 6) * (k % 2 ? r * .5 : r)); g.fill() }
const fade = (...cs) => (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); cs.forEach((c, i) => l.addColorStop(i / (cs.length - 1), c)); g.fillStyle = l; g.fillRect(0, 0, w, h) }
const PAINT = {
  pink: { name: 'Pearl pink', c: '#ff5c93' }, teal: { name: 'Lake', c: '#2fd0c0' }, mustard: { name: 'Mustard', c: '#ffc928' }, blue: { name: 'Blue Line', c: '#6aa5ff' }, orange: { name: 'Cheddar', c: '#ff8a3c' }, purple: { name: 'Grape', c: '#b48aff' }, green: { name: 'Relish', c: '#9ade3c' }, white: { name: 'Snow', c: '#ffffff' },
  flag: { name: 'City flag', c: '#a9def5', css: 'linear-gradient(#fff 18%,#41b6e6 18% 36%,#fff 36% 64%,#41b6e6 64% 82%,#fff 82%)', draw(g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#41b6e6'; g.fillRect(0, h * .14, w, h * .18); g.fillRect(0, h * .68, w, h * .18); g.fillStyle = '#e4002b'; for (const x of [.125, .375, .625, .875]) star(g, w * x, h * .5, 13) } },
  taxi: { name: 'Checker cab', c: '#ffd84d', css: 'repeating-conic-gradient(#1a2145 0 25%,#ffd84d 0 50%) 0 0/22px 22px', draw(g, w, h) { g.fillStyle = '#ffd023'; g.fillRect(0, 0, w, h); for (let x = 0; x < 8; x++) for (let y = 0; y < 4; y++) { g.fillStyle = (x + y) % 2 ? '#fff' : INK; g.fillRect(x * w / 8, h * .3 + y * h * .1, w / 8, h * .1) } } },
  carbon: { name: 'Raw carbon', c: '#98a0ba', css: 'repeating-linear-gradient(45deg,#2b2e3b 0 4px,#4d5367 4px 8px)', draw(g, w, h) { g.fillStyle = '#262935'; g.fillRect(0, 0, w, h); g.fillStyle = '#454a5e'; for (let x = 0; x < 16; x++) for (let y = 0; y < 32; y++) if ((x + y) % 4 < 2) g.fillRect(x * w / 16, y * h / 32, w / 16, h / 32) } },
  chrome: { name: 'Chrome', c: '#cdd8e2', css: 'linear-gradient(160deg,#fff,#8fa3b5 45%,#fff 55%,#6d7f90)', shine: '#eef4fa' },
  gold: { name: 'Gold medal', c: '#ffd166', css: 'linear-gradient(160deg,#fff3c4,#e0a526 45%,#fff0b0 55%,#b97f12)', shine: '#ffc53d' },
  oil: { name: 'Oil slick', c: '#d0a6ff', css: 'linear-gradient(135deg,#ff5c93,#b48aff,#6aa5ff,#2fd0c0,#9ade3c)', draw: fade('#ff5c93', '#b45cff', '#4f7dff', '#1fd0c0', '#9ade3c', '#ffc928') },
  lava: { name: 'Lava', c: '#ff7a4d', css: 'linear-gradient(160deg,#3a1420,#ff5a2d 55%,#ffd84d)', draw(g, w, h) { fade('#ffd84d', '#ff5a2d', '#b3202c', '#3a1420')(g, w, h); g.strokeStyle = '#ffb02e'; g.lineWidth = 3; for (let k = 0; k < 9; k++) { g.beginPath(); for (let y = 0; y <= 4; y++) g.lineTo((k * 31 + (y * 37 + k * 13) % 23) % w, h * (.45 + y * .14)); g.stroke() } } },
  night: { name: 'Night ride', c: '#a49bff', css: 'radial-gradient(circle at 28% 30%,#fff 0 5%,transparent 7%),radial-gradient(circle at 72% 58%,#fff 0 4%,transparent 6%),radial-gradient(circle at 45% 80%,#fff 0 3%,transparent 5%),linear-gradient(135deg,#1a1650,#8a3fb8)', draw(g, w, h) { fade('#141040', '#3b2a8c', '#8a3fb8', '#2a1c6b')(g, w, h); g.fillStyle = '#fff'; for (let k = 0; k < 46; k++) g.fillRect(k * 53 % w, k * 97 % h, k % 5 ? 2 : 4, k % 5 ? 2 : 4) } },
  ghost: { name: 'Ghost', c: '#d5eaff', css: 'radial-gradient(#6f97c4,#a9cbee 45%,#fff 78%)', live: 'ghost' },
  holo: { name: 'Holo foil', c: '#dcc8ff', css: 'linear-gradient(115deg,#ff8fd0,#ffe08a 22%,#8ff0c0 40%,#7fd0ff 58%,#c49bff 76%,#ff9ad5)', live: 'holo' } }
const LID = { helmet: 'Helmet', cap: 'Cycling cap', beanie: 'Beanie', cone: 'Traffic cone', dog: 'Hot dog', crown: 'Crown', pigeon: 'Pigeon', bean: 'The Bean', rat: 'Rat', trophy: 'Trophy', umbrella: 'Umbrella' }
const TALL = { cone: .3, pigeon: .3, umbrella: .3, rat: .44, trophy: .44 } // the name has to sit higher over these
const EXTRA = { none: 'Nothing', pinks: 'Pink lights', lights: 'Holiday lights', glow: 'Underglow', flag: 'Flag', pup: 'Basket dog', wings: 'Wings' }
// what has to be earned first, and how. race.html gives it away: earn(r, 'lid:rat')
const LOCK = { 'lid:rat': 'Ride an alley shortcut without touching a wall', 'lid:trophy': 'Win a cup', 'lid:umbrella': 'Win a race in rain or snow', 'extra:wings': 'Land 5 tricks in one race', 'paint:ghost': 'Beat a ghost from an earlier race', 'paint:holo': 'Win on Hard' }
const TONE = { a: '#f6cdb0', b: '#e8a98a', c: '#c98a5f', d: '#99623f', e: '#63402c' }

// ---------- builds. Numbers are steps of [top speed, quick start, steering, skids]; every part gives as much as it takes
const STATS = ['Top speed', 'Quick start', 'Steering', 'Skids'], STEP = [.005, .15, .06, .16]
const PARTS = {
  gear: { name: 'Gearing', o: { light: { name: '46 x 17', s: [-2, 2, 0, 0] }, mid: { name: '48 x 15', s: [0, 0, 0, 0] }, tall: { name: '48 x 13', s: [2, -2, 0, 0] } } },
  front: { name: 'Front wheel', o: { spoke: { name: 'Spokes', s: [-1, 0, 1, 0] }, five: { name: 'Five spoke', s: [0, 0, 0, 0] }, deep: { name: 'Deep rim', s: [1, 0, -1, 0] } } },
  rear: { name: 'Rear wheel', o: { spoke: { name: 'Spokes', s: [-1, 1, 0, 0] }, deep: { name: 'Deep rim', s: [0, 0, 0, 0] }, disc: { name: 'Disc', s: [1, -1, 0, 0] } } },
  bars: { name: 'Bars', o: { riser: { name: 'Risers', s: [-1, 0, 1, 0] }, drop: { name: 'Drops', s: [0, 0, 0, 0] }, aero: { name: 'Aero bars', s: [1, 0, -1, 0] } } },
  tire: { name: 'Tires', o: { slick: { name: 'Slicks', s: [0, 0, -1, 1] }, all: { name: 'All-round', s: [0, 0, 0, 0] }, grip: { name: 'Grippy', s: [0, 0, 1, -1] } } } }
const WET = { slick: { long: 1.6, hold: .7 }, all: { long: 1.35, hold: .8 }, grip: { long: 1.15, hold: .9 } } // tires on a wet road: how much longer a skid runs, how well they hold their line
const BUILDS = {
  all: { name: 'All-rounder', set: { gear: 'mid', front: 'five', rear: 'deep', bars: 'drop', tire: 'all' } },
  street: { name: 'Street', set: { gear: 'light', front: 'spoke', rear: 'spoke', bars: 'riser', tire: 'grip' } },
  trial: { name: 'Time trial', set: { gear: 'tall', front: 'deep', rear: 'disc', bars: 'aero', tire: 'all' } },
  crit: { name: 'Crit racer', set: { gear: 'light', front: 'deep', rear: 'spoke', bars: 'drop', tire: 'grip' } },
  skid: { name: 'Skidder', set: { gear: 'mid', front: 'spoke', rear: 'deep', bars: 'drop', tire: 'slick' } },
  track: { name: 'Pink track', set: { gear: 'tall', front: 'deep', rear: 'disc', bars: 'drop', tire: 'all', paint: 'pink', extra: 'pinks' } } }
const CHOICES = { paint: PAINT, lid: LID, extra: EXTRA, tone: TONE, ...Object.fromEntries(Object.entries(PARTS).map(([k, p]) => [k, p.o])) }
const PLAIN = { paint: 'pink', lid: 'helmet', extra: 'none', tone: 'b', ...BUILDS.all.set }
// what the phone needs to draw its Garage
const catalog = { paint: Object.fromEntries(Object.entries(PAINT).map(([k, p]) => [k, { name: p.name, c: p.c, css: p.css || p.c }])), lid: LID, extra: EXTRA, tone: TONE, parts: PARTS, builds: BUILDS, stats: STATS, lock: LOCK }
const fix = (l, base = PLAIN) => Object.fromEntries(Object.keys(PLAIN).map(k => [k, typeof l?.[k] === 'string' && Object.hasOwn(CHOICES[k], l[k]) ? l[k] : base[k]])) // saved and sent choices are checked against the lists
const surprise = () => Object.fromEntries(Object.keys(PLAIN).map(k => [k, pick(Object.keys(CHOICES[k]).filter(v => !LOCK[k + ':' + v]))]))
const change = (look, part, to) => part === 'random' ? { ...surprise(), tone: look.tone } : part === 'build' ? fix(Object.hasOwn(BUILDS, to) ? BUILDS[to].set : {}, look) : Object.hasOwn(PLAIN, part) ? fix({ [part]: to }, look) : look
const tune = look => { const sum = STATS.map((_, i) => 1 + STEP[i] * Object.keys(PARTS).reduce((n, k) => n + PARTS[k].o[look[k]].s[i], 0)); return { speed: sum[0], start: sum[1], steer: sum[2], skid: sum[3], ...RAIN && WET[look.tire] } }

// ---------- building one
const memo = f => { const m = new Map(); return (...a) => { const k = a.join(); if (!m.has(k)) m.set(k, f(...a)); return m.get(k) } }
const air = (() => { const p = new THREE.PMREMGenerator(renderer), t = p.fromEquirectangular(sky).texture; p.dispose(); return t })()
// bikes and riders are the only things lit this carefully: the sky reflects in them and their edges catch some light
const near = { value: 0 } // bikes closer to the camera than this fade out
const stuff = (o = {}, live = '') => { const m = new THREE.MeshStandardMaterial({ roughness: .62, envMap: air, envMapIntensity: .32, ...o }); m.onBeforeCompile = q => { q.uniforms.near = near; q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform float near;').replace('#include <emissivemap_fragment>', 'float gone = length(vViewPosition); if (gone < near && (gone / near - .6) / .4 < fract(52.98292 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584))))) discard;\n#include <emissivemap_fragment>\nfloat edge = 1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.); totalEmissiveRadiance += (diffuseColor.rgb * .6 + .12) * edge * edge * edge * .55;' + live); if (live) { q.vertexShader = 'varying vec3 spot;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nspot = position;'); q.fragmentShader = 'varying vec3 spot;\n' + q.fragmentShader } }; m.customProgramCacheKey = () => 'edge' + live; return m }
// two paints are worked out while they are drawn, wherever the picture under them is not solid. The ghost covers only some of the four samples in a pixel, so nothing has to be sorted and its shadow stays as it is
const LIVE = {
  ghost: `float solid = smoothstep(.5, .9, diffuseColor.a); diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(.72, .87, 1.), .82), diffuseColor.rgb, solid);
diffuseColor.a = mix(.5 + .4 * edge * edge, 1., solid); totalEmissiveRadiance += vec3(.45, .75, 1.) * (.1 + 3.4 * edge * edge * edge) * (1. - solid);`,
  holo: `float foil = 1. - smoothstep(.5, .9, diffuseColor.a); vec3 Q = normalize(normal), E = normalize(vViewPosition), id = floor(vec3(dot(spot, vec3(6.1, 2.7, 3.9)), dot(spot, vec3(-4.3, 5.9, 1.7)), dot(spot, vec3(1.4, -3.9, 6.5))));
vec3 r = fract(sin(vec3(dot(id, vec3(127.1, 311.7, 74.7)), dot(id, vec3(269.5, 183.3, 246.1)), dot(id, vec3(113.5, 271.9, 124.6)))) * 43758.5453); float t = 1.5 * dot(Q, E) + .9 * Q.x + .6 * Q.y + .34 * r.x + dot(cameraPosition, vec3(.011, .02, .013));
vec3 hue = .5 + .5 * cos(6.28318 * (t + vec3(0., .33, .67))); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(.95), hue, .86), foil); metalnessFactor = mix(metalnessFactor, .8, foil); roughnessFactor = mix(roughnessFactor, .2, foil);
totalEmissiveRadiance += foil * (hue * .22 + (.4 + hue) * 2.2 * smoothstep(.9, 1., fract(r.y + 2. * t)));` }
const KINDS = { matte: stuff({ vertexColors: true }), feather: stuff({ vertexColors: true, emissive: '#56607a' }), gloss: stuff({ vertexColors: true, roughness: .22, envMapIntensity: .55 }), metal: stuff({ vertexColors: true, roughness: .24, metalness: 1, envMapIntensity: 1.25 }), lamp: new THREE.MeshBasicMaterial({ vertexColors: true }), ghost: stuff({ vertexColors: true, opacity: .3, alphaToCoverage: true, roughness: .3 }, LIVE.ghost), holo: stuff({ vertexColors: true, opacity: .3, envMapIntensity: .9 }, LIVE.holo) } // feathers give off a little light, or they are lost at night
const kind = k => memo((c, w = 1) => ({ kind: k, c: new THREE.Color(c).multiplyScalar(w) })), M = kind('matte'), G = kind('gloss'), X = kind('metal'), L = kind('lamp') // same kind = drawn together, colors live in the shape
const B = memo(box), C = memo(cyl), S = memo((r, top = Math.PI) => new THREE.SphereGeometry(r, r < .07 ? 10 : 18, r < .07 ? 7 : 12, 0, Math.PI * 2, 0, top)), T = memo((r, t, n = 8, m = 40, arc = 7) => new THREE.TorusGeometry(r, t, n, m, Math.min(arc, Math.PI * 2)))
const coat = memo(k => { const p = PAINT[k]; return p.live ? kind(p.live)('#fff') : p.shine ? X(p.shine) : p.draw ? stuff({ map: paint(128, 256, p.draw, true), roughness: .3, envMapIntensity: .5 }) : G(p.c) })
const face = (r, draw) => [new THREE.CircleGeometry(r, 40).rotateY(Math.PI / 2), stuff({ map: paint(256, 256, draw), alphaTest: .5, side: THREE.DoubleSide, roughness: .35 })]
const [discGeo, discMat] = face(.53, (g, w) => { g.fillStyle = '#23263a'; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill(); g.strokeStyle = '#3a3f5c'; g.lineWidth = 3; for (const r of [60, 92]) { g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke() } g.fillStyle = '#fff'; g.font = '46px "Lilita One",Impact,sans-serif'; g.textAlign = 'center'; g.fillText('BRAKELESS', 128, 84, 190); g.save(); g.translate(128, 128); g.rotate(Math.PI); g.fillText('BRAKELESS', 0, -44, 190); g.restore(); g.fillStyle = '#c9d2da'; g.beginPath(); g.arc(128, 128, 20, 0, 7); g.fill() })
const [, rimMat] = face(.53, g => { g.fillStyle = '#23263a'; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.arc(128, 128, 74, 0, 7, true); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 22; for (const a of [.35, 3.49]) { g.setLineDash([34, 7]); g.beginPath(); g.arc(128, 128, 101, a, a + 1.75); g.stroke() } })
const ringGeo = new THREE.RingGeometry(.31, .53, 40).rotateY(Math.PI / 2), decal = stuff({ alphaTest: .5, map: paint(512, 64, g => { g.font = '58px "Lilita One",Impact,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('BRAKELESS', 256, 53, 500) }) }), decalGeo = new THREE.PlaneGeometry(.62, .078).rotateY(Math.PI / 2)
const up = V(0, 1, 0)
// a round shape along a line, from rows of [how far along, how thick, color]
const limb = (rows, sx = 1, sz = 1, n = 18) => { const g = new THREE.LatheGeometry(rows.map(([t, r]) => new THREE.Vector2(Math.max(r, .001), t - .5)), n), c = new THREE.Color(), col = []; for (let i = 0; i < g.attributes.position.count; i++) { c.set(rows[i % rows.length][2] || '#fff'); col.push(c.r, c.g, c.b) } for (let i = 0; i < g.attributes.uv.count; i++) g.attributes.uv.setY(i, rows[i % rows.length][0]); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.scale(sx, 1, sz); return g }
function aim(o, a, b) { const d = b.clone().sub(a), l = d.length(); o.position.copy(a).addScaledVector(d, .5); o.scale.set(1, l, 1); o.quaternion.setFromUnitVectors(up, d.divideScalar(l)) }
const put = (g, m, x, y, z, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); parent.add(o); return o }
function tube(a, b, r, m, parent, r2 = r) { const o = put(C(r2, r, 1, r < .02 ? 5 : r < .05 ? 8 : 14), m, 0, 0, 0, parent); aim(o, a, b); return o }
// everything in a group that never moves on its own becomes one shape per material
function bake(from, parent, twin, as) {
  from.updateMatrixWorld(true); const back = from.matrixWorld.clone().invert(), lots = new Map(), v = V(0, 0, 0), m4 = new THREE.Matrix4(), n3 = new THREE.Matrix3()
  from.traverse(o => { if (!o.isMesh) return; const k = o.material.kind ? KINDS[o.material.kind !== 'lamp' && as || o.material.kind] : o.material, l = lots.get(k) || { pos: [], nor: [], uv: [], col: [] }, g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, a = g.attributes, c = o.material.c || { r: 1, g: 1, b: 1 }; lots.set(k, l); m4.multiplyMatrices(back, o.matrixWorld); n3.getNormalMatrix(m4)
    for (let i = 0; i < a.position.count; i++) { v.fromBufferAttribute(a.position, i).applyMatrix4(m4); l.pos.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i).applyMatrix3(n3).normalize(); l.nor.push(v.x, v.y, v.z); l.uv.push(a.uv ? a.uv.getX(i) : 0, a.uv ? a.uv.getY(i) : 0); a.color ? l.col.push(a.color.getX(i) * c.r, a.color.getY(i) * c.g, a.color.getZ(i) * c.b) : l.col.push(c.r, c.g, c.b) } })
  return [...lots].map(([m, l]) => { const g = new THREE.BufferGeometry(); for (const [k, a, n] of [['position', l.pos, 3], ['normal', l.nor, 3], ['uv', l.uv, 2], ['color', l.col, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); return solid(g, m, twin, parent) })
}
// drawn twice: once as it is, once pressed flat onto the road as its own shadow
function solid(g, m, twin, parent) { if (twin && m !== KINDS.lamp) { g.clearGroups(); g.addGroup(0, Infinity, 0); g.addGroup(0, Infinity, 1); m = [m, twin] } const o = new THREE.Mesh(g, m); o.receiveShadow = true; parent.add(o); return o }
function flatShadow() {
  const u = { at: { value: V(0, 0, 0) }, up: { value: V(0, 1, 0) }, ray: { value: V(0, 1, 0) } }, m = new THREE.ShadowMaterial({ color: '#1d1a3a', opacity: .5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, stencilWrite: true, stencilFunc: THREE.EqualStencilFunc, stencilZPass: THREE.IncrementStencilOp }); m.u = u
  m.onBeforeCompile = q => { Object.assign(q.uniforms, { uAt: u.at, uUp: u.up, uRay: u.ray }); q.vertexShader = 'uniform vec3 uAt, uUp, uRay;\n' + q.vertexShader.replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\ntransformedNormal = (viewMatrix * vec4(uUp, 0.)).xyz;').replace('#include <project_vertex>', 'vec4 worldPosition = modelMatrix * vec4(transformed, 1.); float h = max(0., dot(worldPosition.xyz - uAt, uUp)); worldPosition.xyz -= uRay * (h / max(.2, dot(uRay, uUp))); worldPosition.xyz += uUp * (.05 - min(0., dot(worldPosition.xyz - uAt, uUp))); vec4 mvPosition = viewMatrix * worldPosition; gl_Position = projectionMatrix * mvPosition;').replace('#include <worldpos_vertex>', '')
    q.fragmentShader = q.fragmentShader.replace('( 1.0 - getShadowMask() )', 'getShadowMask()') } // nothing to add where a building already keeps the sun off
  m.customProgramCacheKey = () => 'flat'; return m
}
function wheel(type, tire, z, parent, twin, as) {
  const w = new THREE.Group(), o = new THREE.Group(), side = Math.PI / 2, add = (g, m, x = 0, y = 0, q = 0) => put(g, m, x, y, q, o); w.position.set(0, .62, z); parent.add(w)
  const r = tire === 'slick' ? .066 : tire === 'grip' ? .092 : .08; add(T(.55, r, 10, 44), M('#20233a')).rotation.y = side; for (const s of [-1, 1]) add(T(.535, r * .6, 8, 48), M(tire === 'all' ? '#d9a066' : '#2e3250'), s * r * .5).rotation.y = side
  if (tire === 'grip') for (let k = 0; k < 40; k++) for (const s of [-1, 0, 1]) { const a = (k + (s ? .5 : 0)) * Math.PI / 20, e = .55 + r * (s ? .72 : .97); add(B(.036, .026, .042), M('#2c3050'), s * r * .72, Math.cos(a) * e, Math.sin(a) * e).rotation.x = a }
  else add(T(.55 + r * .93, .012, 3, 44), M('#3b4066')).rotation.y = side
  const hub = add(C(.045, .045, .2, 14), X('#dfe6ee')); hub.rotation.z = side; for (const s of [-1, 1]) add(C(.075, .075, .014, 16), X('#dfe6ee'), s * .06).rotation.z = side
  if (type === 'disc') for (const s of [-1, 1]) { const f = add(discGeo, as ? G('#fff') : discMat, s * .035); if (s < 0) f.rotation.y = Math.PI }
  if (type === 'five') { add(T(.47, .034, 8, 48), G('#fff')).rotation.y = side; for (let k = 0; k < 5; k++) { const a = k * Math.PI * .4, q = add(S(1), G('#fff'), 0, Math.cos(a) * .25, Math.sin(a) * .25); q.scale.set(.032, .26, .068); q.rotation.x = a } }
  if (type === 'spoke' || type === 'deep') for (let k = 0; k < 24; k++) { const a = k * Math.PI / 12, b = a + (k % 4 < 2 ? .5 : -.5), s = k % 2 ? 1 : -1; tube(V(s * .06, Math.cos(b) * .07, Math.sin(b) * .07), V(0, Math.cos(a) * .48, Math.sin(a) * .48), .0065, X('#f2f6fa'), o) }
  if (type === 'spoke') add(T(.475, .03, 8, 48), X('#e4ebf2')).rotation.y = side
  if (type === 'deep') for (const s of [-1, 1]) { const f = add(as ? ringGeo : discGeo, as ? G('#fff') : rimMat, s * .035); if (s < 0) f.rotation.y = Math.PI }
  bake(o, w, twin, as); return w
}
const label = (text, color) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ depthWrite: false, fog: false, toneMapped: false, map: paint(256, 64, g => { g.font = '700 38px Rubik,sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = INK; g.strokeText(text, 128, 44, 244); g.fillStyle = color; g.fillText(text, 128, 44, 244) }) })); s.scale.set(3, .75, 1); s.position.y = 3.05; s.renderOrder = 8; return s }
const flagTex = paint(128, 80, g => { PAINT.flag.draw(g, 128, 80) })
const starGeo = new THREE.ExtrudeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, k) => new THREE.Vector2(Math.sin(k * Math.PI / 5), Math.cos(k * Math.PI / 5)).multiplyScalar(k % 2 ? .036 : .08))), { depth: .02, bevelEnabled: false })
// the umbrella hat: a point on it by angle and way down from the top, and one of its eight panels, seen from above (1) or from below (-1)
const dome = (a, t, y = 0) => { const q = t * 1.25, r = .44 * Math.sin(q) / Math.sin(1.25); return V(Math.sin(a) * r, .25 + .3 * (Math.cos(q) - Math.cos(1.25)) / (1 - Math.cos(1.25)) + y, Math.cos(a) * r) }
const panel = memo((k, side) => { const g = new THREE.PlaneGeometry(1, 1, 8, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = .5 + p.getX(i) * side, t = .5 - p.getY(i), sag = Math.sin(u * Math.PI) * t, v = dome((k + u) * Math.PI / 4, t); p.setXYZ(i, v.x * (1 - sag * .07), v.y + sag * t * .035, v.z * (1 - sag * .07)) } g.computeVertexNormals(); return g })
const memoArc = memo((from, arc) => new THREE.TorusGeometry(.3, .02, 6, 14, arc).rotateZ(from))
function lid(kind, h, c) { // h = a group sitting on the head
  const add = (g, m, x = 0, y = 0, z = 0) => put(g, m, x, y, z, h), shell = m => { const o = add(S(.31, 1.75), m, 0, .06, -.06); o.scale.set(.95, 1, 1.35); return o }
  if (['helmet', 'pigeon', 'rat', 'trophy'].includes(kind)) {
    shell(c.kind === 'holo' ? c : G('#fff')); shell(c.kind === 'holo' ? G('#fff') : c).scale.set(.22, 1.05, 1.4); const rim = add(T(.3, .018, 6, 40), M('#23263a'), 0, .012, -.06); rim.rotation.x = Math.PI / 2; rim.scale.set(.96, 1.36, 1)
    const vent = M('#1a1d30'); for (const x of [.1, .19]) for (const s of [-1, 1]) for (const [a0, a1] of [[.42, .85], [1.5, 1.02]]) { const q = Math.sqrt(1 - (x / .31) ** 2), o = add(T(.3, .02, 6, 14, a1), vent, s * x, .055, -.06); o.scale.set(q * 1.37, q * 1.04, 1.2); o.rotation.set(0, -Math.PI / 2, 0); o.geometry = memoArc(a0, a1) }
    for (const s of [-1, 1]) tube(V(s * .25, .02, .02), V(s * .1, -.24, .08), .011, M('#23263a'), h)
  }
  if (kind === 'bean') { const o = add(S(.3), X('#eef4fa'), 0, .17, -.04); o.scale.set(1.1, .85, 1.6) }
  if (kind === 'cap') { const o = add(S(.265, 1.6), c, 0, .05, -.02); o.scale.set(1, .95, 1.12); add(B(.36, .03, .26), c, 0, .1, .34).rotation.x = -.25; add(B(.08, .035, .56), M('#fff'), 0, .29, -.02) }
  if (kind === 'beanie') { const o = add(S(.275, 1.7), c, 0, .04, -.03); o.scale.set(1, 1.2, 1.08); add(C(.285, .285, .1, 20), M('#fff'), 0, .06, -.03); add(S(.1), M('#fff'), 0, .43, -.03) }
  if (kind === 'cone') { add(B(.56, .05, .56), M('#ff7a2e'), 0, .2, -.02); add(C(.05, .22, .66, 18), M('#ff7a2e'), 0, .54, -.02); add(C(.125, .165, .16, 18), M('#fff'), 0, .54, -.02) }
  if (kind === 'crown') { add(C(.27, .24, .2, 10), X('#ffc53d'), 0, .26, -.02); for (let k = 0; k < 5; k++) { const a = k * Math.PI * .4; add(C(0, .075, .2, 6), X('#ffc53d'), Math.sin(a) * .22, .44, Math.cos(a) * .22 - .02); add(S(.035), L('#ff5c93', 1.6), Math.sin(a) * .265, .27, Math.cos(a) * .265 - .02) } }
  if (kind === 'dog') { for (const s of [-1, 1]) { const o = add(S(.17), M('#e8b56b'), s * .12, .28, 0); o.scale.set(.8, .75, 2.7) } const o = add(S(.12), G('#d2453a'), 0, .37, 0); o.scale.set(1, 1, 4.6); for (let k = -4; k < 5; k++) add(B(.17, .04, .04), G('#ffd023'), 0, .485 - Math.abs(k) ** 2 * .003, k * .1).rotation.y = k % 2 ? .75 : -.75; for (let k = -1; k < 2; k++) add(S(.045), M('#4f9a3a'), .11, .42, k * .24) }
  if (kind === 'pigeon') { const o = add(S(.17), M('#8f97ad'), 0, .52, -.1); o.scale.set(.9, .85, 1.5); add(S(.1), G('#5a7d8c'), 0, .7, .13); add(C(0, .035, .1, 6), M('#ffb02e'), 0, .69, .26).rotation.x = Math.PI / 2; add(B(.16, .03, .24), M('#6a7189'), 0, .52, -.42); for (const s of [-1, 1]) { add(B(.03, .13, .32), M('#6a7189'), s * .16, .54, -.14); add(S(.02), G('#ff8a3c'), s * .085, .73, .17) } }
  if (kind === 'rat') {
    const q = new THREE.Group(), fur = M('#b39f92'), pink = M('#f59aa2'), a = (g, m, x, y, z, sx, sy = sx, sz = sx) => { const o = put(g, m, x, y, z, q); o.scale.set(sx, sy, sz); return o }; q.position.set(0, .34, -.05); q.scale.setScalar(1.06); h.add(q)
    a(S(1), fur, 0, .145, -.12, .195, .165, .23); a(S(1), fur, 0, .15, .06, .14, .13, .18); a(S(1), fur, 0, .235, .21, .112, .1, .135); a(S(1), M('#e2d6ca'), 0, .205, .3, .068, .058, .115); a(S(1), G('#ff7288'), 0, .22, .415, .03)
    for (const s of [-1, 1]) {
      a(S(1), fur, s * .15, .085, -.13, .085, .11, .135); a(S(1), pink, s * .2, .02, -.04, .042, .026, .1); const ear = a(S(1), pink, s * .13, .345, .15, .1, .11, .026); ear.rotation.set(-.12, s * .4, -s * .32); a(S(1), fur, s * .122, .33, .152, .085, .09, .034).rotation.copy(ear.rotation)
      a(S(1), G('#15161f'), s * .08, .27, .29, .027); a(S(1), L('#fff', 1.4), s * .09, .284, .309, .008); a(B(.018, .04, .01), M('#fff8e6'), s * .011, .162, .385, 1)
      tube(V(s * .1, .11, .12), V(s * .145, .005, .21), .036, fur, q); a(S(1), pink, s * .15, -.015, .235, .034, .024, .042); for (const t of [-1, 0, 1]) { tube(V(s * .15 + t * .02, -.012, .25), V(s * .16 + t * .032, -.05, .285), .01, pink, q); tube(V(s * .045, .2, .365), V(s * .2, .2 + t * .045, .355 - Math.abs(t) * .02), .004, M('#fff'), q) }
    }
    const tail = new THREE.CatmullRomCurve3([V(0, .08, -.31), V(.02, .03, -.42), V(.07, -.14, -.52), V(.1, -.32, -.57), V(.06, -.46, -.63), V(-.04, -.5, -.7), V(-.12, -.42, -.74)]).getPoints(16); for (let k = 0; k < 16; k++) { const r = .042 - k * .0018; tube(tail[k], tail[k + 1], r, k % 2 ? pink : M('#e2858f'), q, r - .0018); a(S(1), pink, ...tail[k + 1], r - .001) }
  }
  if (kind === 'trophy') {
    const q = new THREE.Group(), gold = X('#ffc53d', NIGHT ? 2.4 : 1), wood = G('#23263a'), a = (g, m, x, y, z = 0) => put(g, m, x, y, z, q); q.position.set(0, .34, -.05); q.scale.setScalar(.8); h.add(q)
    a(C(.17, .2, .07, 24), wood, 0, .04); a(C(.15, .155, .07, 24), wood, 0, .11); a(T(.168, .012, 6, 30), gold, 0, .077).rotation.x = Math.PI / 2; for (const s of [-1, 1]) a(B(.13, .04, .012), gold, 0, .11, s * .152)
    a(limb([[0, .001], [0, .12], [.03, .125], [.07, .1], [.12, .045], [.2, .032], [.24, .055], [.28, .032], [.33, .05], [.4, .13], [.52, .19], [.7, .213], [.95, .232], [.965, .25], [1, .25], [1, .222], [.7, .19], [.5, .15], [.4, .001]], 1, 1, 28), gold, 0, .4).scale.y = .52
    for (const s of [-1, 1]) { const o = a(T(.115, .023, 8, 20, 4.3), gold, s * .235, .48); o.scale.set(s, 1.15, 1); o.rotation.z = s * -2.15; a(starGeo, L('#ff5c93', 1.1), 0, .48, s * .212).rotation.set(s * .1, s > 0 ? 0 : Math.PI, 0) }
  }
  if (kind === 'umbrella') {
    const q = new THREE.Group(); q.position.z = -.02; h.add(q); add(S(.262, 1.5), c, 0, .05, -.02).scale.set(1, .9, 1.06); add(C(.27, .268, .055, 24), M('#fff'), 0, .075, -.02).scale.z = 1.06
    tube(V(0, .25, 0), V(0, .6, 0), .02, M('#fff'), q); put(S(.034), G('#ff5c93'), 0, .615, 0, q)
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, n = ['#ff5c93', '#ffc928', '#35b6f2', '#2fd0c0'][k % 4]; put(panel(k, 1), M(n), 0, 0, 0, q); put(panel(k, -1), M(n, .4), 0, 0, 0, q); put(S(.019), G('#fff'), ...dome(a, 1), q); if (k % 2) tube(V(Math.sin(a) * .2, .17, Math.cos(a) * .2), V(0, .44, 0), .012, M('#fff'), q); for (let j = 0; j < 4; j++) tube(dome(a, j / 4, -.014), dome(a, (j + 1) / 4, -.014), .007, M('#e8ecf5'), q) }
  }
}
const bulb = new THREE.SphereGeometry(.045, 6, 5), glowTex = paint(128, 128, g => { const r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, '#fff'); r.addColorStop(.45, 'rgba(255,255,255,.65)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128) })
const glow = memo(c => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(NIGHT || RAIN ? .55 : 1.8), map: glowTex, transparent: true, opacity: .85, depthWrite: false, blending: THREE.AdditiveBlending })), bright = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.4, 2.4) })
const halo = memo(c => new THREE.SpriteMaterial({ color: new THREE.Color(c).multiplyScalar(NIGHT ? 1.6 : .8), map: glowTex, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending }))
const shade = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), under = new THREE.PlaneGeometry(2.6, 4.2).rotateX(-Math.PI / 2), cloth = new THREE.PlaneGeometry(.95, .6).rotateY(Math.PI / 2), clothMat = stuff({ map: flagTex, side: THREE.DoubleSide })
// the jersey: the rider's own colors, side panels, pockets and a pinned race number. The middle of the picture is the back
const bib = name => { let h = 7; for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 9973; return h % 99 + 1 }
const jersey = (p, name) => paint(512, 512, g => {
  if (p.draw) for (let k = 0; k < 3; k++) { g.save(); g.translate(k * 171, 0); g.scale(171 / 128, 2); p.draw(g, 128, 256); g.restore() } else { g.globalAlpha = p.live ? .3 : 1; g.fillStyle = p.shine || p.c; g.fillRect(0, 0, 512, 512); g.globalAlpha = 1 }
  g.fillStyle = 'rgba(20,24,52,.9)'; for (const x of [128, 384]) { g.beginPath(); g.moveTo(x - 34, 512); g.quadraticCurveTo(x - 6, 260, x - 26, 60); g.lineTo(x + 26, 60); g.quadraticCurveTo(x + 6, 260, x + 34, 512); g.fill() }
  g.fillStyle = '#fff'; g.fillRect(0, 118, 512, 12); g.fillRect(0, 484, 512, 12); g.font = '50px "Lilita One",Impact,sans-serif'; g.textAlign = 'center'; g.lineWidth = 9; g.lineJoin = 'round'; g.strokeStyle = INK; for (const x of [256, 0, 512]) { g.strokeText('BRAKELESS', x, 186, 190); g.fillText('BRAKELESS', x, 186, 190) }
  g.strokeStyle = 'rgba(20,24,52,.35)'; g.lineWidth = 4; for (const x of [212, 300]) { g.beginPath(); g.moveTo(x, 330); g.lineTo(x, 484); g.stroke() } g.beginPath(); g.moveTo(160, 330); g.lineTo(352, 330); g.stroke()
  g.save(); g.translate(256, 352); g.rotate(-.05); g.shadowColor = 'rgba(20,24,52,.5)'; g.shadowBlur = 10; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-78, -84, 156, 168, 12); g.fill(); g.shadowBlur = 0; g.fillStyle = '#ff5c93'; g.fillRect(-78, 52, 156, 20); g.fillStyle = INK; g.font = '118px "Lilita One",Impact,sans-serif'; g.fillText(bib(name), 0, 34, 136); for (const x of [-66, 66]) for (const y of [-72, 78]) { g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill() } g.restore()
})
const torso = limb([[0, .001], [0, .2], [.12, .225], [.32, .215], [.55, .245], [.78, .275], [.92, .235], [1, .15], [1.03, .001]], 1.12, .92), leg = '#1b2042'
const thigh = limb([[0, .13, leg], [.15, .155, leg], [.45, .138, leg], [.8, .1, leg], [.88, .098, leg], [.88, .101, '#fff'], [.93, .1, '#fff'], [.93, .094, leg], [1, .092, leg], [1.05, .03, leg]])
const shin = memo(c => limb([[-.06, .03, c], [0, .082, c], [.12, .084, c], [.36, .096, c], [.62, .07, c], [.62, .076, '#fff'], [.7, .072, '#fff'], [.7, .072, '#ff5c93'], [.75, .07, '#ff5c93'], [.75, .07, '#fff'], [.95, .056, '#fff'], [1, .056, '#fff']]))
const arm = memo(c => limb([[-.05, .03, c], [0, .072, c], [.25, .078, c], [.85, .05, c], [.85, .06, '#23263a'], [1, .06, '#23263a']])), sleeve = limb([[-.08, .04], [0, .1], [.3, .1], [.88, .083], [.88, .088], [1, .086], [1, .03]])
// a wing in two parts, folding at the wrist: rows of feathers along a bone, [start, end, how far they point out at both ends, length at both ends, how many, how far out of the plane]
const quill = limb([[0, .02, '#b9c9e4'], [.1, .042, '#cbd8ee'], [.4, .06, '#e9effa'], [.8, .062, '#fff'], [.94, .042, '#fff'], [1, .001, '#fff']], 1, .24, 10)
const feathers = (bone, rows) => { const g = new THREE.Group(), at = t => V(bone[0] * t, bone[1] * t, 0); for (const [a, b, p, q, l, m, n, z, w] of rows) for (let k = 0; k < n; k++) { const t = k / (n - 1), d = p + (q - p) * t, o = at(a + (b - a) * t), e = l + (m - l) * t; o.z = z + k * .006; const f = put(quill, M('#fff'), 0, 0, 0, g); aim(f, o, o.clone().add(V(Math.sin(d) * e, -Math.cos(d) * e, 0))); f.scale.x = f.scale.z = w } tube(V(0, 0, 0), at(1), .05, M('#fff'), g, .042); put(S(.052), M('#fff'), 0, 0, 0, g); put(S(.044), M('#fff'), ...at(1), g); return bake(g, new THREE.Group())[0].geometry }
const wing = memo(part => part === 'arm' ? feathers([.36, .16], [[.05, .95, -.1, .35, .36, .5, 6, 0, 1], [.1, 1, 0, .45, .22, .28, 6, .02, .95], [.1, 1, 0, .45, .22, .28, 6, -.05, .95], [.1, .95, 0, .4, .12, .14, 6, .035, .9], [.1, .95, 0, .4, .12, .14, 6, -.065, .9]]) : feathers([.24, .04], [[0, 1, .4, 1.65, .52, .7, 7, 0, 1.05], [0, 1, .45, 1.6, .28, .34, 6, .02, .95], [0, 1, .45, 1.6, .28, .34, 6, -.05, .95], [0, .9, .45, 1.5, .14, .16, 5, .035, .9], [0, .9, .45, 1.5, .14, .16, 5, -.065, .9]]))
const shoe = (() => { const g = new THREE.Group(), a = (q, m, x, y, z, sx, sy, sz) => put(q, m, x, y, z, g).scale.set(sx, sy, sz); a(S(1), G('#fff'), 0, 0, .02, .066, .062, .17); a(S(1), G('#fff'), 0, .035, -.07, .058, .07, .075); a(S(1), M('#23263a'), 0, -.036, .025, .07, .03, .175); a(B(1, 1, 1), M('#ff5c93'), 0, .043, .05, .1, .018, .035); a(B(1, 1, 1), M('#23263a'), 0, -.07, .06, .2, .025, .09); return bake(g, new THREE.Group()).map(o => [o.geometry, o.material]) })()
const crankGeo = limb([[0, .036, '#dfe6ee'], [1, .026, '#dfe6ee']])
function makeBike(name, look) {
  look = fix(look); const P0 = PAINT[look.paint], color = P0.c, g = new THREE.Group(), b = new THREE.Group(), s0 = new THREE.Group(), c = coat(look.paint), k = M('#23263a'), kg = G('#23263a'), skin = M(TONE[look.tone]), white = M('#fff'), as = P0.live === 'ghost' && 'ghost', twin = flatShadow(); g.rotation.order = 'YXZ'; g.add(b); scene.add(g)
  const rear = wheel(look.rear, look.tire, -.85, b, twin, as), front = wheel(look.front, look.tire, .85, b, twin, as), pinky = ['pink', 'holo'].includes(look.paint) ? c : kg
  const bb = V(0, .58, -.12), seat = V(0, 1.42, -.42), hd = V(0, 1.4, .56), crown = V(0, 1.2, .62), ax = V(0, .62, -.85), nose = V(0, 1.28, .59)
  tube(bb, V(0, 1.34, -.391), .056, c, s0); tube(V(0, 1.32, -.385), seat, .036, kg, s0); tube(bb, nose, .092, c, s0, .078); tube(V(0, 1.32, -.38), hd, .06, c, s0); tube(crown, V(0, 1.46, .54), .072, c, s0); for (const [p, r] of [[bb, .098], [V(0, 1.32, -.385), .064], [crown, .078]]) put(S(r), c, p.x, p.y, p.z, s0)
  tube(V(0, 1.45, .543), V(0, 1.475, .535), .078, X('#dfe6ee'), s0); tube(V(0, 1.19, .625), V(0, 1.215, .617), .08, X('#dfe6ee'), s0); { const o = put(C(.075, .075, .2, 16), kg, bb.x, bb.y, bb.z, s0); o.rotation.z = Math.PI / 2 }
  for (const s of [-1, 1]) { tube(V(s * .06, .58, -.16), V(s * .11, .62, -.85), .034, c, s0, .024); tube(V(s * .035, 1.3, -.39), V(s * .11, .62, -.85), .026, c, s0, .02); tube(V(s * .06, 1.2, .62), V(s * .095, .62, .85), .042, pinky, s0, .024); for (const z of [-.85, .85]) put(C(.03, .03, .03, 6), X('#dfe6ee'), s * .125, .62, z, s0).rotation.z = Math.PI / 2
    const d = put(decalGeo, decal, s * .089, .95, .245, s0), a = Math.atan2(nose.y - bb.y, nose.z - bb.z); d.rotation.set(s > 0 ? -a : a, s > 0 ? 0 : Math.PI, 0) }
  { const r = { light: .17, mid: .2, tall: .24 }[look.gear], x = .13, o = put(T(r, .016, 6, 40), X('#dfe6ee'), x, bb.y, bb.z, s0); o.rotation.y = Math.PI / 2; for (let q = 0; q < 24; q++) { const a = q * Math.PI / 12; put(B(.012, .03, .018), X('#dfe6ee'), x, bb.y + Math.cos(a) * (r + .018), bb.z + Math.sin(a) * (r + .018), s0).rotation.x = a } for (let q = 0; q < 5; q++) { const a = q * Math.PI * .4; tube(V(x, bb.y, bb.z), V(x, bb.y + Math.cos(a) * r, bb.z + Math.sin(a) * r), .022, kg, s0, .014) } const cog = put(C(.075, .075, .02, 14), X('#dfe6ee'), x, ax.y, ax.z, s0); cog.rotation.z = Math.PI / 2; for (const s of [-1, 1]) tube(V(x, bb.y + s * r, bb.z), V(x, ax.y + s * .08, ax.z), .013, look.paint === 'pink' ? c : X('#aab4c2'), s0) }
  for (const [x, y, z, a, e, f] of [[0, 1.475, -.56, .125, .042, .14], [0, 1.475, -.36, .062, .036, .24]]) put(S(1), kg, x, y, z, s0).scale.set(a, e, f)
  put(B(.07, .05, .03), k, 0, 1.24, -.45, s0); put(S(.026), L('#ff2a3d', 5), 0, 1.24, -.475, s0); put(C(.035, .035, .08, 12), kg, 0, 1.4, .68, s0).rotation.x = Math.PI / 2; put(S(.03), L('#fff6da', 4), 0, 1.4, .715, s0) // lights
  // bars, and where the hands go
  const [hand, elbow, low] = { riser: [[.42, 1.66, .62], [.44, 1.8, .34], 0], drop: [[.32, 1.54, .74], [.36, 1.72, .42], 0], aero: [[.1, 1.66, 1.02], [.2, 1.62, .56], .14] }[look.bars], side = ([x, y, z], s) => V(s * x, y, z)
  if (look.bars === 'riser') { tube(V(0, 1.44, .55), V(0, 1.56, .64), .042, kg, s0); for (const s of [-1, 1]) { tube(V(0, 1.56, .64), V(s * .2, 1.66, .64), .03, X('#dfe6ee'), s0); tube(V(s * .2, 1.66, .64), V(s * .34, 1.66, .61), .03, X('#dfe6ee'), s0); tube(V(s * .32, 1.66, .614), V(s * .5, 1.66, .58), .042, k, s0) } }
  else { tube(V(0, 1.44, .55), V(0, 1.5, .72), .042, kg, s0); tube(V(-.32, 1.5, .72), V(.32, 1.5, .72), .034, kg, s0); for (const s of [-1, 1]) if (look.bars === 'drop') { const l = [[.32, 1.5, .72], [.325, 1.5, .84], [.33, 1.46, .92], [.33, 1.36, .94], [.33, 1.26, .9], [.33, 1.21, .8], [.33, 1.2, .68]].map(p => side(p, s)); for (let q = 1; q < l.length; q++) { tube(l[q - 1], l[q], .036, k, s0); put(S(.036), k, ...l[q].toArray(), s0) } put(S(.04), c, ...l.at(-1).toArray(), s0) } else { tube(V(s * .1, 1.52, .5), V(s * .1, 1.62, 1.14), .032, k, s0); tube(V(s * .32, 1.5, .72), V(s * .33, 1.52, .94), .035, k, s0) } }
  const hip = V(0, 1.53, -.42), neck = V(0, 2.1 - low, .27 + low * .5), at = V(0, 2.32 - low, .5 + low * .4), kit = stuff({ map: jersey(P0, name), roughness: .7, alphaToCoverage: !!as }, LIVE[P0.live]), plain = P0.shine ? M(P0.shine) : P0.draw || P0.live ? c : M(P0.c)
  aim(put(torso, kit, 0, 0, 0, s0), hip, neck); for (const s of [-1, 1]) { put(S(.145), plain, s * .185, 2.04 - low, .22 + low * .5, s0); if (s > 0) put(S(.2), M(leg), 0, 1.53, -.44, s0).scale.set(1.2, .92, 1.02) }
  tube(V(0, 2.12 - low, .3 + low * .45), at, .1, skin, s0); put(S(.225), skin, at.x, at.y, at.z, s0).scale.set(.94, 1.06, 1); put(S(.05), skin, 0, at.y - .03, at.z + .225, s0); put(S(.236, 2), M('#4a2f2a'), 0, at.y + .005, at.z - .035, s0).rotation.x = -.35
  { const o = put(new THREE.CylinderGeometry(.236, .225, .1, 20, 1, true, -1.15, 2.3), X(look.paint === 'pink' ? '#ff8fb4' : '#7ad8ff'), 0, at.y + .035, at.z + .012, s0); o.scale.set(.98, 1, 1.08); for (const s of [-1, 1]) { tube(V(s * .21, at.y + .05, at.z + .12), V(s * .225, at.y + .04, at.z - .08), .012, k, s0); put(S(.045), skin, s * .215, at.y - .02, at.z - .03, s0) } }
  const hat = new THREE.Group(); hat.position.copy(at); s0.add(hat); lid(look.lid, hat, c)
  for (const s of [-1, 1]) { aim(put(sleeve, plain, 0, 0, 0, s0), V(s * .2, 2.03 - low, .24 + low * .5), side(elbow, s)); aim(put(arm(TONE[look.tone]), white, 0, 0, 0, s0), side(elbow, s), side(hand, s)); const h = put(S(1), k, ...side(hand, s).toArray(), s0); h.scale.set(.062, .066, .085); put(S(1), plain, hand[0] * s, hand[1] + .045, hand[2], s0).scale.set(.04, .03, .06) }
  if (look.extra === 'flag') { tube(V(.16, .62, -.85), V(.16, 2.9, -1.2), .014, white, s0); put(cloth, clothMat, .16, 2.58, -1.65, s0) }
  if (look.extra === 'pup') { put(B(.5, .3, .36), M('#b9793f'), 0, 1.5, 1.08, s0); for (let q = 0; q < 4; q++) put(B(.52, .025, .38), M('#8f5a2c'), 0, 1.4 + q * .07, 1.08, s0); put(B(.54, .06, .4), M('#8f5a2c'), 0, 1.66, 1.08, s0); put(S(.17), M('#e2a85c'), 0, 1.84, 1.1, s0); put(S(1), M('#f6e3c5'), 0, 1.79, 1.24, s0).scale.set(.075, .065, .12); put(S(.035), kg, 0, 1.82, 1.36, s0); for (const s of [-1, 1]) { put(S(1), M('#9a6430'), s * .16, 1.85, 1.06, s0).scale.set(.035, .11, .06); put(S(.024), kg, s * .07, 1.89, 1.25, s0) } }
  bake(s0, b, twin, as)
  const part = (q, m) => solid(q, m, twin, b), legs = [-1, 1].map(s => { const f = new THREE.Group(); b.add(f); for (const [q, m] of shoe) solid(q, KINDS[as] || m, twin, f); return { s, a: part(thigh, KINDS[as || 'matte']), b: part(shin(TONE[look.tone]), KINDS[as || 'matte']), f, c: part(crankGeo, KINDS[as || 'metal']) } })
  const wings = look.extra === 'wings' && [-1, 1].map(s => { const a = new THREE.Group(), h = new THREE.Group(), m = KINDS[as || 'feather']; a.position.set(s * .09, 2.13 - low, -.03 + low * .5); a.scale.x = s; h.position.set(.36, .16, 0); a.add(h); b.add(a); solid(wing('arm'), m, twin, a); solid(wing('hand'), m, twin, h); return { s, a, h } })
  let lamps; if (look.extra === 'pinks' || look.extra === 'lights') { const runs = [[seat, bb], [bb, nose], [V(0, 1.32, -.38), hd], [V(0, 1.3, -.39), ax]], cs = look.extra === 'pinks' ? ['#ff4f9a', '#ffc2dc'] : ['#ff3b3b', '#ffd023', '#3bd16f', '#4aa3ff'], n = 9, o = lamps = new THREE.InstancedMesh(bulb, bright, runs.length * n), m4 = new THREE.Matrix4(), q = new THREE.Color(); runs.forEach(([p, e], j) => { for (let i = 0; i < n; i++) { const a = i * 1.9, v = p.clone().lerp(e, (i + .5) / n), t = j * n + i; o.setMatrixAt(t, m4.makeTranslation(v.x + Math.cos(a) * .1, v.y + Math.sin(a) * .05, v.z + Math.sin(a) * .08)); o.setColorAt(t, q.set(cs[t % cs.length])) } }); o.frustumCulled = false; b.add(o) }
  const fx = []; if (look.extra === 'glow') { const o = mesh(under, glow(color), 0, .13, 0, g, false); o.renderOrder = 2; fx.push(o) }
  const blob = mesh(shade, new THREE.MeshBasicMaterial({ color: '#1d1a3a', map: glowTex, transparent: true, opacity: .42, depthWrite: false }), 0, 0, 0, scene, false); blob.scale.set(.62, 1, 1.45); blob.receiveShadow = false
  const tag = label(name, color); g.add(tag); tag.position.y += TALL[look.lid] || 0
  const own = [...rear.children, ...front.children, ...b.children.filter(o => o.isMesh && ![thigh, crankGeo, bulb, shin(TONE[look.tone])].includes(o.geometry))].map(o => o.geometry)
  if (DARK) { for (const [c, y, z, w] of [['#ffe2b0', 1.4, .8, .9], ['#ff2a3d', 1.24, -.56, .55]]) { const s = new THREE.Sprite(halo(c)); s.position.set(0, y, z); s.scale.setScalar(w); b.add(s); fx.push(s) } const o = mesh(poolGeo, poolMat, 0, .02, 5.6 / 1.45, blob, false); o.scale.set(6 / .62, 1, 11 / 1.45); o.receiveShadow = false; o.renderOrder = 1; fx.push(o) }
  return { fx, g, b, rear, front, legs, blob, tag, twin, wings, open: 0, beat: 0, turn: 0, free() { scene.remove(g, blob); own.forEach(o => o.dispose()); twin.dispose(); kit.map.dispose(); kit.dispose(); tag.material.map.dispose(); tag.material.dispose(); blob.material.dispose(); lamps?.dispose() } }
}
// where the road is under a bike, so its shadow lands there
function cast(m, x, y, z, slope = 0, bank = 0, h = 0) { const u = m.twin.u; u.at.value.set(x, y, z); u.up.value.set(-Math.sin(h) * slope + Math.cos(h) * bank, 1, -Math.cos(h) * slope - Math.sin(h) * bank).normalize(); u.ray.value.copy(sun.position).sub(sun.target.position).normalize() }
// wings rest half folded, tremble with the speed and open wide in the air
function flap(m, dt, v, up) {
  if (!m.wings) return; m.open += (up - m.open) * (1 - Math.exp(-dt * (up ? 10 : 5))); m.beat += dt * (2.2 + v * .55); const q = m.open, w = Math.sin(m.beat) * (.05 + .1 * q), f = Math.sin(m.beat - .9) * (.05 + .16 * q)
  for (const { s, a, h } of m.wings) { a.rotation.set(-.25, s * (.95 - .75 * q), s * (.6 - .35 * q + w)); h.rotation.z = -1.35 * (1 - q) + f }
}
function pedal(m, dist) {
  m.turn += dist / .62; m.rear.rotation.x = m.front.rotation.x = m.turn
  for (const l of m.legs) {
    const a = m.turn * .42 + (l.s > 0 ? Math.PI : 0), f = V(l.s * .2, .58 - Math.cos(a) * .27, -.12 - Math.sin(a) * .27), h = V(l.s * .15, 1.5, -.4), d = f.clone().sub(h), L = d.length(), s = .58
    const kn = h.clone().addScaledVector(d, .5), bend = Math.sqrt(Math.max(0, s * s - L * L / 4)); kn.z += bend * -d.y / L; kn.y += bend * d.z / L
    aim(l.a, h, kn); aim(l.b, kn, f); aim(l.c, V(l.s * .16, .58, -.12), f.clone().setX(l.s * .16)); l.f.position.set(f.x, f.y - .04, f.z + .06)
  }
}
export { near, PAINT, PLAIN, CHOICES, BUILDS, LOCK, TALL, catalog, fix, surprise, change, tune, makeBike, pedal, flap, cast }
