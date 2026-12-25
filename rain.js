// Rain: falling drops, a wet road, spray behind the wheels. On the mountain the same things make it snow.
import { THREE, LOW, scene, sun, LIGHT, NOISE } from './kit.js'
import { look as lens, pass, tex, run } from './look.js'
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, v3 = (...a) => new THREE.Vector3(...a), now = () => performance.now() / 1000 % 3600
const DICE = 'vec3 dice(uvec3 v) { v = v * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> 16u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return vec3(v >> 8u) / 16777216.; }'

// ---------- falling drops, and what the back wheels throw up: one draw call. A box of drops hangs around every camera and wraps, so nothing is worked out per drop out here
const NEAR = v3(13, 10, 13), FAR = v3(46, 26, 46), FALL = v3(1.6, -11, .9), CREW = 8, MIST = LOW ? 25 : 70
const air = new THREE.Mesh(new THREE.InstancedBufferGeometry(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, defines: { DROPS: calm ? 1800 : LOW ? 3000 : 8000, CLOSE: 3 }, uniforms: { eye: { value: v3() }, look: { value: v3() }, off: { value: v3() }, go: { value: v3() }, roof: { value: null }, up: { value: new THREE.Matrix4() }, res: { value: new THREE.Vector2() }, time: { value: 0 }, at: { value: Array.from({ length: CREW }, () => new THREE.Vector4()) }, way: { value: Array.from({ length: CREW }, () => v3()) } },
  vertexShader: `uniform vec3 eye, look, off, go, way[${CREW}]; uniform vec4 at[${CREW}]; uniform highp sampler2DShadow roof; uniform mat4 up; uniform vec2 res; uniform float time; varying vec4 k;
${DICE}
bool dry(vec3 p) { vec4 q = up * vec4(p, 1.); return all(lessThan(abs(q.xyz - .5), vec3(.5))) && texture(roof, q.xyz) < .5; } // something is above it
void main() { int i = gl_InstanceID; vec3 h = dice(uvec3(i, 3, 5)); gl_Position = vec4(2., 2., 2., 1.); k = vec4(position.xy, 0., 0.);
  if (i >= DROPS) { i -= DROPS; vec4 w = at[i % ${CREW}]; bool mist = i / ${CREW} % 5 == 0; vec3 g = way[i % ${CREW}]; float a = time * 2.2 + h.x, n = floor(a), s; a -= n; s = a / 2.2; h = dice(uvec3(i, n, 9)); if (w.w < .01 || dry(w.xyz + vec3(0., .5, 0.))) return;
    vec3 p = w.xyz - g * s * .72 + vec3((h.x - .5) * 2.2, 2.2 + 3.4 * h.y, (h.z - .5) * 2.2) * s; p.y = max(w.y - g.y * s + .04, p.y - 6.5 * s * s); vec4 q = viewMatrix * vec4(p, 1.); k = vec4(position.x, position.y * 2. - 1., w.w * (1. - a) * min(1., a * 9.) * smoothstep(1.5, 4., -q.z) * smoothstep(30., 16., -q.z) * (mist ? .13 : .55), 1.); q.xy += k.xy * (mist ? .08 + .6 * a : .01 + .014 * h.z); gl_Position = projectionMatrix * q; return; }
  vec3 box = i % CLOSE == 0 ? vec3(${NEAR.toArray()}) : vec3(${FAR.toArray()}), c = eye + look * box * .36, w = mod(h * box + off - c, box) - box * .5 + c;
#ifdef SNOW
  w += sin(time * vec3(1.1, .7, .9) + h * 40.) * vec3(.35, .1, .35);
#endif
  if (dry(w) || dry(w + go)) return; vec4 a = projectionMatrix * viewMatrix * vec4(w, 1.), b = projectionMatrix * viewMatrix * vec4(w + go, 1.); if (min(a.w, b.w) < .5) return;
  vec2 A = a.xy / a.w, d = (b.xy / b.w - A) * res; float l = length(d), px = projectionMatrix[1][1] * res.y / a.w, W;
#ifdef SNOW
  W = px * (.015 + .027 * h.y * h.y); k.z = min(1., W / 1.5) * .75 * smoothstep(1.5, 6., a.w); W = max(W, 1.5); d = l > .01 ? d / l : vec2(0., 1.); l = l + W * 2.; A -= d * W / res;
#else
  W = px * .005; k.z = min(1., W / 1.2) * smoothstep(4., 26., l) * .5; W = max(W, 1.2); d /= max(l, .01); l = min(l, res.y * .2);
#endif
  k.z *= smoothstep(.6, 2.6, a.w) * smoothstep(24., 13., a.w); gl_Position = vec4(A + (d * l * position.y + vec2(d.y, -d.x) * W * position.x) / res, mix(a.z / a.w, b.z / b.w, position.y), 1.); }`,
  fragmentShader: `varying vec4 k; void main() { float a = k.w > .5 ? smoothstep(1., .1, length(k.xy)) :
#ifdef SNOW
    smoothstep(1., .35, length(vec2(k.x, max(0., abs(k.y - .5) * 2. - .1))));
#else
    (1. - k.x * k.x) * smoothstep(0., .3, k.y) * smoothstep(1., .55, k.y);
#endif
    gl_FragColor = vec4(TINT, a * k.z);
#include <colorspace_fragment>
}` }))
air.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)).setIndex([0, 1, 2, 0, 2, 3]); air.geometry.instanceCount = air.material.defines.DROPS + CREW * MIST; air.frustumCulled = false; air.renderOrder = 9
let then = 0, slow = 1; const eyes = new WeakMap(), hop = v3()
air.onBeforeRender = (_, __, cam) => { const u = air.material.uniforms, t = now(), dt = Math.min(.1, Math.max(0, t - then)); then = t; u.time.value = (u.time.value + dt * slow) % 3600; u.off.value.addScaledVector(FALL, dt * slow); for (const k of 'xyz') u.off.value[k] %= NEAR[k] * FAR[k] // both boxes fit into this a whole number of times
  let e = eyes.get(cam); if (!e) eyes.set(cam, e = { at: cam.position.clone(), v: v3(), t }); const s = t - e.t; if (s > .001) { hop.copy(cam.position).sub(e.at).divideScalar(s); if (hop.length() < 90) e.v.lerp(hop, .3); e.at.copy(cam.position); e.t = t } // how fast this camera moves, but not when it cuts
  u.eye.value.copy(cam.position); cam.getWorldDirection(u.look.value); u.go.value.copy(FALL).sub(e.v).multiplyScalar(SHUTTER); u.roof.value = sun.shadow.map?.depthTexture; u.up.value.copy(sun.shadow.matrix); u.res.value.set(lens.film.viewport.z, lens.film.viewport.w); air.material.uniformsNeedUpdate = true }
let SHUTTER = .014
const trail = (list, pace, replay) => { slow = Math.min(1, pace); list.forEach((r, k) => { const { at, way } = air.material.uniforms; if (k >= CREW) return; const p = r.m.g.position, a = r.m.g.rotation.y, b = replay ? a : r.mv; at.value[k].set(p.x - Math.sin(a) * .85, p.y, p.z - Math.cos(a) * .85, r.air || r.dead || r.gone || !r.m.g.visible ? 0 : Math.min(1, Math.max(0, r.v - 7) / 18) * (r.skid ? 1.5 : 1)); way.value[k].set(Math.sin(b) * r.v, r.vy, Math.cos(b) * r.v).multiplyScalar(1.5) }) } // in the replay everything falls as slowly as the bikes ride

// ---------- the wet road: for every bit of ground in the finished picture, follow the mirrored line of sight through that same picture (half size) until it runs into something
// what both passes ask about a pixel: how far, which way the surface faces, where in the world. 1/distance is a straight line across a flat surface, so its slope gives the normal
const GROUND = `uniform sampler2D d; uniform vec2 lens; uniform float time;
${NOISE}
float D(vec2 u) { return textureLod(d, u, 0.).r; }
float away(float c) { return lens.x * lens.y / (lens.y - c * (lens.y - lens.x)); }
bool ground(vec2 u, vec2 s, vec2 ray, vec2 step, mat4 V, out float z, out vec3 n, out vec3 e, out vec3 w) { float c = D(u); if (c >= 1.) return false;
  float l = D(u - vec2(s.x, 0.)), r = D(u + vec2(s.x, 0.)), b = D(u - vec2(0., s.y)), a = D(u + vec2(0., s.y)); vec2 g = vec2(abs(l - c) < abs(r - c) ? c - l : r - c, abs(b - c) < abs(a - c) ? c - b : a - c) * (lens.x - lens.y) / (lens.x * lens.y) / step;
  z = away(c); n = normalize(mat3(V) * vec3(-g, 1. / z - dot(g, ray))); if (n.y < .85) return false; e = mat3(V) * vec3(ray, -1.); w = V[3].xyz + e * z; e = normalize(e); n = normalize(mix(vec3(0., 1., 0.), n, smoothstep(.02, .05, length(n.xz)))); return true; }
float puddle(vec2 p) { return smoothstep(.5, .6, vn(p * .16) * .7 + vn(p * .55 + 9.) * .3); }`
const mirror = pass(`uniform sampler2D glow; uniform vec4 box; uniform mat4 P, V, up; uniform highp sampler2DShadow roof; uniform vec3 low, mid;
${GROUND}
float two(vec2 a) { a = floor(a); return fract(a.x / 2. + a.y * a.y * .75); }
void main() { gl_FragColor = vec4(0., 0., 0., -1.); vec2 u = uv0 - px * .5 / box.zw, q = 1. / vec2(P[0][0], P[1][1]), o = vec2(P[2][0], P[2][1]); float z0; vec3 n, e, w; if (!ground(box.xy + u * box.zw, px * 2., (u * 2. - 1. + o) * q, px * 4. / box.zw * q, V, z0, n, e, w)) return;
  vec4 r = up * vec4(w + vec3(0., .4, 0.), 1.); float open = texture(roof, r.xyz / r.w), j = two(gl_FragCoord.xy * .5) * .25 + two(gl_FragCoord.xy), j2 = fract(j * 7. + .37), pud = puddle(w.xz);
  n.xz += (vec2(vn(w.xz * 5. + time * 1.7), vn(w.xz * 5. + 50. - time * 1.3)) - .5) * mix(.05, .02, pud) * smoothstep(60., 10., z0) + normalize(e.xz) * (j - .5) * mix(.09, .012, pud);
  vec3 m = reflect(e, normalize(n)), v = m * mat3(V), sky = mix(low, mid, smoothstep(.0, .5, m.y)), col = sky, shine = vec3(0.);
  if (v.z < -.02) { vec2 to = (v.xy / q / -v.z - o) * .5 + .5, go = to - u, end = (step(0., go) - u) / go; float T = min(1., min(end.x, end.y)), t0 = 0., t1 = -1., za = z0;
    for (int i = 0; i < 16; i++) { float t = T * pow((float(i) + .3 + j2) / 16.3, 1.4), z = z0 / max(1. - t, 1e-4), g = z - away(D(box.xy + (u + go * t) * box.zw)); if (g > .03 && g < z - za + .6) { t1 = t; break; } t0 = t; za = z; } // much further behind it: something stands in front, look past it
    if (t1 > 0.) { for (int i = 0; i < 4; i++) { float t = (t0 + t1) * .5; if (z0 / max(1. - t, 1e-4) > away(D(box.xy + (u + go * t) * box.zw))) t1 = t; else t0 = t; } vec2 h = u + go * t1, g = min(h, 1. - h); col = mix(sky, min(textureLod(t, box.xy + h * box.zw, 0.).rgb, .9), smoothstep(0., .06, g.x) * smoothstep(0., .12, g.y)); }
    for (int i = 0; i < 7; i++) { vec2 h = u + go * (.42 + (float(i) + j) * .13), g = min(h, 1. - h); shine += textureLod(glow, box.xy + h * box.zw, 0.).rgb * smoothstep(0., .1, min(g.x, g.y)) / 7.; } } // lamps leave long soft streaks
  gl_FragColor = vec4(col + shine * 1.6, open); }`, { d: null, glow: null, box: new THREE.Vector4(), P: null, V: null, up: null, lens: new THREE.Vector2(), roof: null, time: 0, low: new THREE.Color(LIGHT.low), mid: new THREE.Color(LIGHT.mid) })
const calmer = pass(`void main() { ivec2 at = ivec2(gl_FragCoord.xy); vec4 s = vec4(0.); float n = 0.; for (int x = -2; x < 2; x++) for (int y = -2; y < 2; y++) { vec4 q = texelFetch(t, at + ivec2(x, y), 0); if (q.a >= 0.) { s += q; n++; } } gl_FragColor = n > 0. ? s / n : vec4(0.); }`)
const g = lens.grade; Object.assign(g.uniforms, Object.fromEntries(Object.entries({ wet: null, d: null, lens: new THREE.Vector2(), haze: new THREE.Vector2(), time: 0, cells: new THREE.Vector2(1, 1), V: Array.from({ length: CREW }, () => new THREE.Matrix4()), K: Array.from({ length: CREW }, () => new THREE.Vector4()) }).map(([k, value]) => [k, { value }])))
g.fragmentShader = g.fragmentShader.replace('void main(){', `uniform sampler2D wet; uniform vec2 haze, cells; uniform mat4 V[${CREW}]; uniform vec4 K[${CREW}];
${GROUND}
${DICE}
vec3 drip(vec2 p, vec2 v, float fall, float s) { // every square of road gets a drop now and then: a ring runs out, and a few beads jump up. v: away from the camera, fall: how steep we look down
  vec2 i = floor(p / s), o = (fract(p / s) - .5) * s; vec3 h = dice(uvec3(ivec3(i, 7))); float a = time * (.9 + h.x * .5) + h.y * 9., k = floor(a), r, R, b; a -= k; h = dice(uvec3(ivec3(i, k))); if (h.z > .8) return vec3(0.); o -= (h.xy - .5) * s * .4;
  r = length(o); R = a * s * .3; b = a * 3.6; vec3 q = vec3(o / max(r, .001) * sin((r - R) * 55.) * exp(-abs(r - R) * 26.) * (1. - a), 0.); vec2 c = vec2(dot(o, vec2(-v.y, v.x)), dot(o, v) * fall);
  if (b < 1.) for (int j = -1; j < 2; j++) q.z += smoothstep(.02, .006, length(c - vec2(float(j) * .06 * b, (j == 0 ? .34 : .24) * b * (1. - b)))) * (1. - b); return q; }
vec3 soak(vec3 c) { vec2 u = uv0 * cells; int i = int(floor(u.x) + (cells.y - 1. - floor(u.y)) * cells.x); u = fract(u); float z; vec3 n, e, w, ring = vec3(0.); if (!ground(uv0, px, (u * 2. - 1. + K[i].zw) * K[i].xy, px * 2. * cells * K[i].xy, V[i], z, n, e, w)) return c;
  float lawn = smoothstep(.25, .5, 1. - max(c.r, c.b) / max(c.g, 1e-3)), k = puddle(w.xz); // grass does not shine
#ifdef SNOW
  lawn = max(lawn, smoothstep(.1, .17, min(c.r, c.b))); // neither does snow
#else
  if (z < 24.) { vec2 v = normalize(e.xz); float f = -e.y / max(.05, length(e.xz)); ring = (drip(w.xz, v, f, .55) + drip(w.xz + 7.3, v, f, .83)) * smoothstep(24., 10., z); ring.xy *= .25 + .75 * k; }
#endif
  k *= 1. - lawn; vec4 m = texture2D(wet, uv0 + ap * .5 + (V[i][0].xz * ring.x + V[i][2].xz * ring.y) * vec2(.006, -.02) / max(.3, z * .12)); float F = pow(1. - clamp(-dot(e, n), 0., 1.), 5.), wetness = mix(.35, 1., m.a) * clamp((haze.y - z) / (haze.y - haze.x), 0., 1.);
  return mix(c * mix(1., mix(.52, .85, lawn), wetness), m.rgb, mix(.04 + .5 * F, .1 + .75 * F, k) * wetness * (1. - .9 * lawn)) + LOW * (max(0., ring.x + ring.y) * .12 * (1. - lawn) + ring.z * .8) * m.a; }
void main(){`).replace('c += texture2D(glow', 'c = soak(c); c += texture2D(glow')
let raw, wet; const seen = [], half = { type: THREE.HalfFloatType, format: THREE.RGBAFormat }
if (!LOW) lens.soak({
  build(w, h) { raw?.dispose(); wet?.dispose(); raw = tex(w >> 1, h >> 1, half); wet = tex(w >> 1, h >> 1, half); raw.scissorTest = true; g.uniforms.wet.value = wet.texture },
  saw(cam, x, y, w, h) { seen.push([cam, x, y, w, h, sun.shadow.map, sun.shadow.matrix.clone()]) },
  run(film, glow) { const u = mirror.uniforms, G = g.uniforms; u.d.value = G.d.value = film.depthTexture; u.glow.value = glow; u.time.value = G.time.value = air.material.uniforms.time.value; G.haze.value.set(scene.fog.near, scene.fog.far); G.cells.value.set(Math.round(1 / seen[0][3]), Math.round(1 / seen[0][4]))
    seen.forEach(([cam, x, y, w, h, map, m], i) => { const p = cam.projectionMatrix.elements; u.box.value.set(x, y, w, h); u.P.value = cam.projectionMatrix; u.V.value = cam.matrixWorld; u.lens.value.set(cam.near, cam.far); G.lens.value.copy(u.lens.value); G.V.value[i].copy(cam.matrixWorld); G.K.value[i].set(1 / p[0], 1 / p[5], p[8], p[9]); u.roof.value = map?.depthTexture; u.up.value = m; raw.viewport.set(x * raw.width, y * raw.height, w * raw.width, h * raw.height); raw.scissor.copy(raw.viewport); run(mirror, raw, film.texture) })
    seen.length = 0; run(calmer, wet, raw.texture) } })

// ---------- the weather over one map. P: its road
function pour(map, P) {
  const snow = map === 'climb', tint = new THREE.Color(snow ? '#e9effb' : '#c3d2ea').toArray().map(x => x.toFixed(3)), low = new THREE.Color(LIGHT.low).toArray().map(x => x.toFixed(3))
  Object.assign(air.material.defines, { TINT: `vec3(${tint})` }, snow && { SNOW: 1, CLOSE: 9 }); g.defines = { LOW: `vec3(${low})`, ...snow && { SNOW: 1 } }; if (snow) { FALL.set(1.4, -1.9, 1); SHUTTER = .004 }
  if (LOW && snow) THREE.ShaderChunk.opaque_fragment = THREE.ShaderChunk.opaque_fragment.replace('snow = 0.', 'snow = smoothstep(.1, .17, min(c.r, c.b))') // see kit.js. Nothing of the mountain has been drawn yet
  scene.fog.near *= .12; scene.fog.far = Math.min(4200, scene.fog.far * .6)
  if (/loop|lake|climb/.test(map)) { // one square of shadow for the whole map, it also tells where a roof is: put it overhead and make it wide enough for all of the road (Pilsen, Lake Shore and the open city carry theirs along)
    const c = new THREE.Box3().setFromPoints(P).getCenter(v3()), r = 40 + Math.max(...P.map(p => Math.hypot(p.x - c.x, p.z - c.z))); sun.target.position.copy(c); sun.position.set(...LIGHT.from).add(c); scene.add(sun.target); Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 10, far: 1500 }).updateProjectionMatrix() }
  scene.add(air); return { trail, snow, note: snow ? ' Icy road: skids run longer, grippy tires hold best.' : ' Wet road: skids run longer, grippy tires hold best.' }
}
export { pour }
