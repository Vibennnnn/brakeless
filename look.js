// The finishing pass. Every view is drawn into one HDR picture; then corners get darker, bright things glow, and the colors are graded.
import * as THREE from './three.module.js'
import { renderer, cv, LOW, small } from './kit.js'
const quad = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), null), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), room = new THREE.Scene(); quad.frustumCulled = false; room.add(quad)
const pass = (frag, u) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: Object.fromEntries(Object.entries({ t: null, px: new THREE.Vector2(), ...u }).map(([k, value]) => [k, { value }])), vertexShader: 'varying vec2 uv0; void main(){ uv0 = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 uv0; uniform sampler2D t; uniform vec2 px;\n' + frag })
const HDR = { type: THREE.UnsignedInt101111Type, format: THREE.RGBFormat } // half the memory traffic of half floats, and nothing here needs alpha
const tex = (w, h, o = HDR) => { const r = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: false }); r.texture.generateMipmaps = false; return r }
const run = (m, to, from) => { m.uniforms.t.value = from; m.uniforms.px.value.set(1 / from.image.width, 1 / from.image.height); quad.material = m; renderer.setRenderTarget(to); renderer.render(room, flat) }

// Depth is stored as 1/distance, which is a straight line across any flat surface. So two opposite neighbours that are both nearer than that line mean a corner.
const corners = pass(`uniform float reach; uniform vec2 lens; float d(vec2 p){ return texture2D(t, p).r; }
void main(){ float c = d(uv0); if (c >= 1.) { gl_FragColor = vec4(1.); return; }
  float N = lens.x, F = lens.y, z = N * F / (F - c * (F - N)), k = z * z * (F - N) / (N * F), a = 6.2832 * fract(52.9829 * fract(dot(floor(gl_FragCoord.xy), vec2(.06711, .00584)))), o = 0.;
  for (int i = 0; i < 5; i++) { float r = (float(i) + .6) / 5., R = .85 * r; vec2 q = vec2(cos(a), sin(a)) * min(reach * R / z, .05) * vec2(px.x / px.y, 1.); a += 2.4;
    float h = k * (2. * c - d(uv0 + q) - d(uv0 - q)) * .5; o += clamp(h / (R * .7) - .06, 0., 1.) * clamp(2. - 1.75 * h / R, 0., 1.); }
  gl_FragColor = vec4(1. - clamp(o / 5. * 1.4, 0., .62) * smoothstep(170., 60., z)); }`, { reach: 1, lens: new THREE.Vector2(.3, 1500) })
const bright = pass(`void main(){ vec3 c = vec3(0.); for (int i = 0; i < 4; i++) c += min(texture2D(t, uv0 + px * vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.)).rgb, vec3(6.)); c *= .25; float m = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(1.35, 3., m), 1.); }`)
const down = pass(`void main(){ vec3 c = texture2D(t, uv0).rgb * 4.; for (int i = 0; i < 4; i++) c += texture2D(t, uv0 + px * vec2(i < 2 ? -1. : 1., i == 0 || i == 2 ? -1. : 1.)).rgb; gl_FragColor = vec4(c / 8., 1.); }`)
const up = pass(`void main(){ vec3 c = vec3(0.); for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) c += texture2D(t, uv0 + px * vec2(x, y)).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(c / 16. * .8, 1.); }`); up.blending = THREE.AdditiveBlending; up.transparent = true
const grade = pass(`uniform sampler2D ao, glow; uniform vec2 ap; uniform float on;
vec3 soft(vec3 c){ float p = max(c.r, max(c.g, c.b)); if (p < .8) return c; float n = 1. - .04 / (p - .6); c *= n / p; return mix(vec3(n), c, 1. / (.12 * (p - n) + 1.)); }
void main(){ vec3 c = texture2D(t, uv0).rgb; float a = 0.; for (int x = 0; x < 4; x++) for (int y = 0; y < 4; y++) a += texture2D(ao, uv0 + ap * (vec2(x, y) - 1.5)).r; a /= 16.;
  c *= mix(vec3(1.), mix(vec3(.26, .22, .4), vec3(1.), a), on); c += texture2D(glow, uv0).rgb * .5 * on; c = soft(c);
  c = mix(c * 12.92, 1.055 * pow(max(c, vec3(.0001)), vec3(1. / 2.4)) - .055, step(.0031308, c));
  float l = dot(c, vec3(.3, .55, .15)); c = mix(vec3(l), c, 1. + .08 * on); c = mix(c, c * c * (3. - 2. * c), .16 * on); c += mix(vec3(-.004, .002, .018), vec3(.016, .006, -.012), l) * on;
  gl_FragColor = vec4(c + (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) - .5) / 255., 1.); }`, { ao: null, glow: null, ap: new THREE.Vector2(), on: 1 })

let film, ao, mips = [], wet, W = 0, H = 0, share = 1, n = 0, tired = 0; const gaps = new Float32Array(90)
function build() {
  const s = Math.min(devicePixelRatio, LOW ? 1 : 1.5, Math.sqrt((LOW ? 1.2e6 : 5e6) / (W * H))) * share; renderer.setPixelRatio(s); renderer.setSize(W, H, false); if (LOW) return film = { width: cv.width, height: cv.height, viewport: new THREE.Vector4() }; const w = Math.max(16, Math.round(W * s)), h = Math.max(16, Math.round(H * s))
  for (const r of [film, ao, ...mips]) r?.dispose(); film?.depthTexture?.dispose()
  film = new THREE.WebGLRenderTarget(w, h, { ...HDR, samples: 4, stencilBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedInt248Type) }); film.depthTexture.format = THREE.DepthStencilFormat; film.scissorTest = true
  ao = tex(w >> 1, h >> 1, { format: THREE.RedFormat }); mips = [2, 3, 4, 5].map(k => tex(Math.max(2, w >> k), Math.max(2, h >> k))); wet?.build(w, h)
}
const size = (w, h) => { if (w > 0 && h > 0 && (w !== W || h !== H)) { W = w; H = h; build() } }
// one view: x, y, w, h are parts of the screen (0 to 1), counted from the bottom left
function shoot(scene, cam, x, y, w, h) { if (LOW) { for (const s of small) s.o.visible = renderer.shadowMap.needsUpdate || Math.hypot(s.x - cam.position.x, s.z - cam.position.z) < s.far; film.viewport.set(x * film.width, y * film.height, w * film.width, h * film.height); renderer.setViewport(x * W, y * H, w * W, h * H); renderer.setScissor(x * W, y * H, w * W, h * H); return renderer.render(scene, cam) } const a = film.width, b = film.height; film.viewport.set(x * a, y * b, w * a, h * b); film.scissor.copy(film.viewport); corners.uniforms.lens.value.set(cam.near, cam.far); renderer.setRenderTarget(film); renderer.render(scene, cam); wet?.saw(cam, x, y, w, h) }
function finish(rows) {
  renderer.setScissorTest(false); corners.uniforms.reach.value = .74 / rows; run(corners, ao, film.depthTexture); run(bright, mips[0], film.texture)
  for (let k = 1; k < mips.length; k++) run(down, mips[k], mips[k - 1].texture)
  const keep = renderer.autoClear; renderer.autoClear = false; for (let k = mips.length - 1; k > 0; k--) run(up, mips[k - 1], mips[k].texture); renderer.autoClear = keep
  const u = grade.uniforms; u.ao.value = ao.texture; u.glow.value = mips[0].texture; u.ap.value.set(1 / ao.width, 1 / ao.height); wet?.run(film, mips[0].texture); renderer.setViewport(0, 0, W, H); run(grade, null, film.texture)
}
function develop(rows, dt) {
  if (!LOW) finish(rows)
  // a slow computer gets a slightly softer picture instead of a choppy one. ponytail: it only ever goes down, a reload starts over
  if (dt >= .09) tired += .03; if (dt && (LOW || dt < .09)) { gaps[n] = dt; if (++n === 90) { n = 0; const s = [...gaps].sort((a, b) => a - b), late = gaps.filter(g => g > s[9] * 1.5).length, slow = gaps.reduce((a, b) => a + b) / 90 > 1 / 48; if (slow && share > .55) { share *= .85; build() } else if (late > 10 && share > .82) { share *= .93; build() } else if (slow) tired++ } } // late: frames that missed the screen's own beat, which looks like stutter
}
// ahead of time, so nothing is built in the middle of a ride
const warm = (scene, cam) => { renderer.setRenderTarget(LOW ? null : film); renderer.compile(scene, cam); renderer.setRenderTarget(null) }
export const look = { size, warm, shoot, develop, grade, soak: w => wet = w, // rain.js lays a wet road over the picture
   get share() { return share }, get tired() { return tired }, // rounds of frames that were slow with nothing left to take away
   get film() { return film } }
export { pass, tex, run }
