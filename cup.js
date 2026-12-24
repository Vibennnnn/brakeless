// The cup: four races in a row, points, a podium. The rules come first and touch no page, so node can test them.
export const POINTS = [10, 8, 6, 5, 4, 3, 2, 1], RACES = 4
export const route = (maps, first) => Array.from({ length: RACES }, (_, k) => maps[(maps.indexOf(first) + k) % maps.length])
export const table = l => [...l].sort((a, b) => b.pts - a.pts || (a.place || 9) - (b.place || 9)) // same points: whoever did better in the latest race
// Who rides next: everybody keeps their place. Somebody new takes over the last bot and starts from 0, and a bot rides on for whoever is gone.
export function seat(riders, people) { // the name counts too: a new link makes a phone look like a new one
  const out = riders.map(r => ({ ...r, bot: !people.some(p => p.id === r.id) }))
  for (const p of people) { let r = out.find(r => r.id === p.id) || out.find(r => r.id && r.bot && r.name === p.name); if (!r) { const free = table(out).filter(r => r.bot); r = free.findLast(r => !r.id) || free.at(-1); r.pts = r.place = 0 } Object.assign(r, { id: p.id, name: p.name, look: p.look, bot: false }) }
  return out
}

// ---------- the podium. x goes right, z comes toward the camera, all in meters from the lobby's spot. It gets the helpers of kit.js handed in
const WIDE = 3.1, DEEP = 2.9, TOP = [1.75, 1.15, .75], SIDE = [0, -WIDE, WIDE], COLORS = ['#ff5c93', '#2fd0c0', '#ffc928', '#35b6f2', '#ffffff']
export function stand({ THREE, INK, scene, paint, mat, mesh, box, cyl, inst, rnd }, at, medals) {
  const g = new THREE.Group(), t = { value: 0 }; g.position.set(at.x, at.y, at.z); g.rotation.y = at.a; g.visible = false; scene.add(g)
  TOP.forEach((h, k) => {
    const x = SIDE[k], front = paint(512, Math.round(512 * h / WIDE), (c, w, H) => { c.fillStyle = medals[k]; c.fillRect(0, 0, w, H); c.fillStyle = 'rgba(26,33,69,.12)'; for (let q = -2; q < 14; q += 2) { c.beginPath(); c.moveTo(q * 48, H); c.lineTo(q * 48 + H * .5, 0); c.lineTo(q * 48 + H * .5 + 48, 0); c.lineTo(q * 48 + 48, H); c.fill() }
      c.font = `${H * .86}px "Lilita One",Impact,sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = H * .16; c.strokeStyle = INK; c.strokeText(k + 1, w / 2, H * .8); c.fillStyle = '#fff'; c.fillText(k + 1, w / 2, H * .8) })
    mesh(box(WIDE - .06, h + .4, DEEP), mat(medals[k]), x, h / 2 - .25, 0, g); mesh(new THREE.PlaneGeometry(WIDE - .06, h), mat('#fff', { map: front, emissive: '#fff', emissiveMap: front, emissiveIntensity: .22 }), x, h / 2, DEEP / 2 + .012, g, false)
    mesh(box(WIDE + .1, .13, DEEP + .12), mat(INK), x, h - .065, 0, g); mesh(box(WIDE - .3, .03, DEEP - .26), mat('#ff5c93'), x, h, 0, g, false)
  })
  const gold = new THREE.MeshMatcapMaterial({ side: THREE.DoubleSide, matcap: paint(256, 256, c => { // painted shine: it looks like gold by day and at night
    for (const [y, stops] of [[0, ['#9a5a06', 0, '#ffb72e', .14, '#fff6c9', .27, '#ffcf3a', .36, '#e8960f', .56, '#a9610a', .74, '#ffc738', .86, '#ffe79a', .93, '#b5700c', 1]], [256, ['rgba(110,50,0,0)', .4, 'rgba(110,50,0,.6)', 1]]]) { const l = c.createLinearGradient(0, 0, 256 - y, y); for (let k = 0; k < stops.length; k += 2) l.addColorStop(stops[k + 1], stops[k]); c.fillStyle = l; c.fillRect(0, 0, 256, 256) } }) }), cup = new THREE.Group(); cup.position.set(-1.1, TOP[0] + .015, 1.05); cup.scale.setScalar(1.05); g.add(cup)
  mesh(cyl(.27, .32, .2, 24), mat(INK), 0, .1, 0, cup); mesh(new THREE.LatheGeometry([[.24, .2], [.24, .25], [.12, .29], [.06, .38], [.06, .46], [.11, .5], [.07, .54], [.2, .6], [.32, .74], [.37, .95], [.4, 1.2], [.44, 1.23], [.44, 1.27], [.38, 1.27], [.34, .98], [.22, .74], [0, .68]].map(p => new THREE.Vector2(...p)), 40), gold, 0, 0, 0, cup)
  for (const [r, c, z] of [[.17, INK, .386], [.12, '#ff5c93', .392]]) mesh(new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, k) => new THREE.Vector2(Math.sin(k * Math.PI / 5), Math.cos(k * Math.PI / 5)).multiplyScalar(k % 2 ? r * .54 : r)))).rotateX(.17), mat(c), 0, .97, z, cup, false) // a star
  for (const s of [-1, 1]) mesh(new THREE.TorusGeometry(.2, .035, 10, 26, 3.5).rotateZ(-1.75).scale(s, 1.15, 1), gold, s * .38, .97, 0, cup)
  // paper: every piece knows where it lands. The time left until then says how high it still is and how far it has turned
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.t = t; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t;').replace('#include <beginnormal_vertex>', `float q = fract(float(gl_InstanceID) * .618), p = fract(float(gl_InstanceID) * .3247), left = max(0., q * 27. - t), a = left * (2. + p * 3.), b = left * (1.3 + q * 2.);
mat3 spin = mat3(1., 0., 0., 0., cos(a), sin(a), 0., -sin(a), cos(a)) * mat3(cos(b), sin(b), 0., -sin(b), cos(b), 0., 0., 0., 1.);
#include <beginnormal_vertex>
objectNormal = spin * objectNormal;`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = spin * transformed + vec3(sin(left * 2. + p * 30.), 0., cos(left * 1.7 + q * 40.)) * min(left, 1.) * .4; transformed.y += left * 1.45;') }; m.customProgramCacheKey = () => 'paper'
  inst(new THREE.PlaneGeometry(.17, .11).rotateX(-Math.PI / 2), m, Array.from({ length: 800 }, (_, k) => { const x = rnd(-9.5, 9.5), z = rnd(-4.5, 6), b = SIDE.findIndex(s => Math.abs(x - s) < WIDE / 2 && Math.abs(z) < DEEP / 2); return [x, (b < 0 ? 0 : TOP[b]) + .025 + k % 5 * .004, z, 1, 1, 1, rnd(0, 6.3), COLORS[k % 5]] }), false, g)
  // where everybody stands: x, height, z, which way the bike points (0 = at the camera). The first three on the blocks, the others around them
  return { g, t, spots: [[0, TOP[0], -.1, .75], [-WIDE, TOP[1], 0, 1.05], [WIDE, TOP[2], 0, -1.05], [-6.8, 0, -.3, 1.3], [6.6, 0, .1, -1.3], [-3.8, 0, 5.5, 2.45], [4, 0, 5.8, -2.5], [-5.4, 0, -3.7, 1.0]] }
}
