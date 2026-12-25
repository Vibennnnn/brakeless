// The replay: the last seconds before the finish again, in slow motion, seen from the side of the road.
// Every picture draw() puts on the screen also goes on a tape. When somebody crosses the line, the seconds around it are kept aside, unless a better moment is kept already.
import { $, V, clamp, wrap, smooth, sun, DARK } from './kit.js'
import { pedal } from './bikes.js'
import { beep, whoosh } from './sound.js'

// ---------- numbers to tune
const PRE = 2.1, POST = .75, LEAST = 1.2 // seconds of the ride before and after the crossing, and the least that has to be on tape before it
const PHOTO = .3 // two riders within this many seconds: a photo finish
const FAST = .85, SLOW = .17 // how fast the tape runs: on the way in and out, and at the line
const BEAT = .0115 // seconds between two pictures on the tape: a fast screen draws more often than it needs

document.head.append(Object.assign(document.createElement('style'), { textContent: `
#reel{position:absolute;inset:0;z-index:1;overflow:hidden;container-type:size;color:#fff;font-weight:700;pointer-events:none}.replay :is(#over,.wins){display:none}#reel>*{position:absolute}
#reel>i{inset:0 0 auto;height:11cqh;background:#0d1128;animation:shut .45s cubic-bezier(.2,.8,.2,1)}#reel>i+i{inset:auto 0 0;--y:100%}@keyframes shut{from{transform:translateY(var(--y,-100%))}}
#reel .lap{left:2.6cqw;top:14cqh;font-size:max(17px,4.8cqmin)}#reel small{right:2.6cqw;bottom:0;line-height:11cqh;font-size:max(13px,2.6cqmin);color:#c5cdee}@container (max-aspect-ratio:5/4){#reel small{bottom:auto;top:0}}
.duo{left:2.6cqw;bottom:calc(5.5cqh - .8em);display:flex;flex-wrap:wrap;gap:.3em .5em;font-size:max(16px,4.2cqmin);line-height:1.6}.duo>*{animation:slip .35s cubic-bezier(.2,1.2,.4,1) backwards}@keyframes slip{from{transform:skewX(-8deg) translateX(-2em);opacity:0}}
.duo b{flex:0 0 100%;font:400 2.3em/1 'Lilita One',Rubik,sans-serif;margin-bottom:max(0px,calc(4.4cqh - .35em));-webkit-text-stroke:.13em #1a2145;paint-order:stroke fill;transform:skewX(-8deg);padding:0 .1em .08em}
.duo p{display:flex;align-items:center;gap:.5em;padding-right:.7em;background:#1a2145;border-radius:.3em;overflow:hidden;white-space:nowrap;font-variant-numeric:tabular-nums;transform:skewX(-8deg)}.duo p+p{animation-delay:.09s}.duo i{width:.5em;align-self:stretch}.duo span+span{color:#ffc928}` }))

// Which crossing to show: the closest finish a person took part in, or else a person, or else the winner. Takes [{ t, bot }], gives the one or two to watch, the first one first.
export function best(list) {
  const l = [...list].sort((a, b) => a.t - b.t); let duo, least = 1e9
  for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], gap = b.t - a.t, v = Math.round(gap * 100) - (a.bot || b.bot ? 0 : .5); if (!(a.bot && b.bot) && gap <= PHOTO && a.at === b.at && v < least) { least = v; duo = [a, b] } } // equally close: rather two people, then the better places
  return duo || (l.length ? [l.find(c => !c.bot) || l[0]] : [])
}

export function replay({ P, Rt, at, hy, lim, gap, open, slope, head, DS, GOAL, RATE, roam, traffic, boxes, puff, fmt, suffix }) {
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, K = 24, CARS = 1 + 8 * K, SIZE = CARS + traffic.length * 5, RING = Math.ceil(8 / BEAT), KEEP = Math.ceil(5 / BEAT), mark = P[roam ? roam.finish : 0]
  const ring = new Float32Array(RING * SIZE), kept = new Float32Array(KEEP * SIZE), now = new Float32Array(SIZE), real = new Float64Array(traffic.length * 5), away = new Uint8Array(traffic.length), A = V(0, 0, 0), B = V(0, 0, 0), C = V(0, 0, 0), E = V(0, 0, 0), eye = { pos: V(0, 0, 0), yaw: 0 }
  let T = 0, n = 0, last = -1, field = null, was = '', list = [], seen = 0, film = null // T: the clock of the tape, which is the race clock and goes on after it. n: pictures on the ring. film: the moment that is kept
  let on = false, own = false, cans = [], u = 0, f = 0, pace = 1, lag = 0, age = 0, cue = 0, beat = 0, c1 = 0, c2 = 0, late = 0, spot = null, ox = 0, oz = 0, dx = 0, dz = 1 // u: where the tape plays. c1, c2: when the first and the last one we watch cross. spot: where the camera stands. o, d: the point on the line where they cross, and which way they go
  const box = document.createElement('div'); box.id = 'reel'; box.hidden = true; box.innerHTML = '<i></i><i></i><div class="lap"><b>Replay</b><span></span></div><div class="duo"></div><small>Any key or tap skips</small>'; $('views').after(box); const clock = box.querySelector('span'), duo = box.querySelector('.duo')

  // ---------- recording
  function write(o, j) { // one picture: the time, then every rider just as they are drawn, then the cars
    o[j] = T
    for (let k = 0; k < field.length; k++) { const r = field[k], m = r.m, g = m.g, s = m.blob, q = j + 1 + k * K; (r.gone ? r.pos : g.position).toArray(o, q); o[q + 3] = g.rotation.x; o[q + 4] = g.rotation.y; o[q + 5] = g.rotation.z; o[q + 6] = m.b.rotation.z; o[q + 7] = m.b.position.y; o[q + 8] = m.turn; m.twin.u.at.value.toArray(o, q + 9); m.twin.u.up.value.toArray(o, q + 12)
      o[q + 15] = s.position.y; o[q + 16] = s.rotation.x; o[q + 17] = s.rotation.y; o[q + 18] = s.rotation.z; o[q + 19] = r.gone || r.dead && !g.visible ? 0 : 1 + m.twin.visible * 2 + (r.boost > 0) * 4; o[q + 20] = r.i; o[q + 21] = m.b.rotation.x; o[q + 22] = m.b.rotation.y; o[q + 23] = m.b.position.z } // the last three: a trick. The blinking after a crash is left out
    for (let k = 0; k < traffic.length; k++) { const c = traffic[k], q = j + CARS + k * 5; o[q] = c.x; o[q + 1] = c.y; o[q + 2] = c.z; o[q + 3] = c.p; o[q + 4] = c.a }
  }
  function keep(stars) { // off the ring, before newer pictures go over it. What comes after the crossing is added as it happens
    film = { stars, n: 0, until: stars.at(-1).t + POST + (roam ? 1.3 : .3) }; f = 0
    for (let k = Math.max(0, n - RING); k < n; k++) { const j = k % RING * SIZE; if (ring[j] >= stars[0].t - PRE - .1 && film.n < KEEP) kept.set(ring.subarray(j, j + SIZE), film.n++ * SIZE) }
  }
  const choose = l => { if (l.length && (l.length !== film?.stars.length || l.some((c, i) => c !== film.stars[i]))) keep(l) }
  function roll(dt, phase, time, racers, mode, cam, ratio) { // once per picture, right after the bikes are in place
    if (calm) return; if (racers !== field) { if (on) stop(); field = racers; film = null; list = []; T = n = seen = 0; last = -1 }
    const old = was; was = phase; if (phase !== 'race' && phase !== 'results' || mode === 'cruise') return on && stop()
    T += dt; if (phase === 'race') { const off = time - T; if (Math.abs(off) > .25) { n = 0; if (film?.until > last) { film = null; list = [] } T = time } else T += off * (off > .05 ? 1 : .05) } // the race went on without pictures: a hole in the tape. On a second computer the race clock stutters a little, the bikes do not
    if (T - last > BEAT) { last = T; write(ring, n++ % RING * SIZE); if (film && T <= film.until && film.n < KEEP) write(kept, film.n++ * SIZE) }
    if (phase === 'race' || old === 'race') for (let k = 0; k < field.length; k++) { const r = field[k], ko = mode === 'knockout'; if (seen >> k & 1 || !(ko ? r.gone : r.done)) continue
      seen |= 1 << k; if (ko) film = null; const c = { k, t: r.done, bot: r.bot, at: r.gate }; if (n < 2 || c.t > T + .05 || c.t - ring[(n > RING ? n % RING : 0) * SIZE] < LEAST) continue // not on the tape
      if (ko) { const l = field.filter(r => !r.gone), w = l.length === 1 && l[0].pos.distanceTo(r.pos) < 20; keep(w ? [{ ...c, k: field.indexOf(l[0]) }, c] : [c]) } else { list.push(c); choose(best(list)) } }
    if (phase === 'results' && old === 'race') begin(mode); if (on) play(dt, cam, ratio)
  }

  // ---------- reading the tape
  const find = t => { while (f < film.n - 2 && kept[(f + 1) * SIZE] <= t) f++; while (f > 0 && kept[f * SIZE] > t) f--; const a = kept[f * SIZE]; return Math.max(0, (t - a) / (kept[(f + 1) * SIZE] - a || 1)) } // after the last picture everybody rides straight on
  const where = (k, t, v) => { const e = find(t), a = f * SIZE + 1 + k * K, m = i => kept[a + i] + (kept[a + SIZE + i] - kept[a + i]) * e; return v.set(m(0), m(1), m(2)) }
  const past = (x, z) => (x - ox) * dx + (z - oz) * dz, side = (x, z) => (z - oz) * dx - (x - ox) * dz // meters past the line, and to the right of where they cross it
  function crossed(c) { // when this rider really passes the line: on the open map the clock stops a little before it
    let b; for (let i = 1; i < film.n; i++) { const q = i * SIZE + 1 + c.k * K, s = past(kept[q], kept[q + 2]), r = past(kept[q - SIZE], kept[q - SIZE + 2]), t0 = kept[i * SIZE - SIZE], t = t0 + (kept[i * SIZE] - t0) * r / (r - s); if (r < 0 !== s < 0 && Math.abs(t - c.t) < Math.abs((b ?? c.t + 1) - c.t)) b = t } return b ?? c.t + late
  }
  function blend(a, e, j, len) { // the picture between two pictures. A jump is somebody put back on the road: nobody glides there
    const b = a + SIZE; if (Math.abs(kept[b + j] - kept[a + j]) + Math.abs(kept[b + j + 2] - kept[a + j + 2]) > 8) e = 0
    for (let i = j; i < j + len; i++) now[i] = kept[a + i] + (kept[b + i] - kept[a + i]) * e; for (const i of len === K ? [j + 4, j + 21, j + 22] : [j + 4]) now[i] = kept[a + i] + wrap(kept[b + i] - kept[a + i]) * e; return e
  }

  // ---------- the camera
  const reach = Math.ceil(95 / DS), closest = (x, z, i) => { let b = 0, m = 1e9; for (let j = i - reach; j < i + reach; j++) { const p = P[at(j)], d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < m) { m = d; b = at(j) } } return b }
  function floor(x, z, i, r, y) { // how high the ground is, or null where no camera can stand or look through: walls, water, parked cars, a hole in the road
    if (roam) { const D = roam.deck(x, z, y); return D ? D.in > r ? D.y : null : roam.house(x, z) || roam.wet(x, z) || roam.hit(x, z, r) ? null : 0 }
    i = closest(x, z, i); const p = P[i], X = x - p.x, Z = z - p.z, l = X * Rt[i].x + Z * Rt[i].z; return gap[i] || Math.abs(l) > (open[i] ? 8 : lim[i]) - r ? null : hy(i, l) + slope[i] * (X * Rt[i].z - Z * Rt[i].x)
  }
  const stand = (p, x, v) => { const a = p.a + p.go * 3 * Math.log1p(Math.exp((x + 3) / 3)); return v.set(ox + dx * a - dz * p.l, v.y, oz + dz * a + dx * p.l) } // it waits for them, then rides along. x: how far past the line they are
  function pair(q) { // the one or two we watch at this moment, as A and B, and how far past the line they are. When both are over it we stay with the first
    const s = film.stars; where(s[0].k, q, A); B.copy(A); if (s[1]) where(s[1].k, q, B).sub(A).clampLength(0, 12 - 7 * smooth((q - c2 - .1) / .5)).add(A); return (past(A.x, A.z) + past(B.x, B.z)) / 2
  }
  function plan(ko) { // from where they cross and which way they go: a place at the side of the road with a clear view, or nothing
    const s = film.stars, t = s[0].t; where(s[0].k, t, A); const i = kept[f * SIZE + 1 + s[0].k * K + 20], y = A.y + 1; where(s[0].k, t - .12, B)
    const v = A.distanceTo(B) / .12, a0 = Math.atan2(A.x - B.x, A.z - B.z), street = head[i] + (Math.cos(head[i] - a0) < 0 ? Math.PI : 0), a = v < 4 || Math.abs(wrap(street - a0)) < .6 ? street : a0; dx = Math.sin(a); dz = Math.cos(a); ox = A.x; oz = A.z
    const m = s[0].at || mark, go = past(m.x, m.z) - .5; late = 0; if (!ko && go > -3 && go < 30 && Math.abs(side(m.x, m.z)) < 16) { ox += dx * go; oz += dz * go; late = Math.max(0, go / Math.max(8, v)) } c1 = t + late; c2 = s.at(-1).t + late // on the open map the clock stops a little before the painted line, or before the gate in an Alleycat (at)
    const from = sun.position.clone().sub(sun.target.position), sunny = Math.sign(from.z * dx - from.x * dz), mid = side(P[i].x, P[i].z), want = ko ? 5 : 7 + clamp((c2 - c1) * 15 - 1.5, 0, 3), all = []
    for (const s of [sunny, -sunny]) for (const l of ko ? [5, 3.5, 7] : [7, 8, 9.5, 6, 11.5, 5]) for (const [a, go, v] of ko ? [[24, 0, 0], [16, 0, .4], [10, 0, .8]] : [[-2.2, .75, 0], [0, 0, .8]]) for (const up of [.95, 1.7]) all.push({ a, go, l: l * s, up, bad: Math.abs(l - want) * .15 + v + (s !== sunny && .6) + (up > 1 && .3) + Math.max(0, 6.5 - Math.abs(l * s - mid)) * .3 })
    spot = null; for (const p of all.sort((a, b) => a.bad - b.bad)) { if (p.bad >= (spot?.bad ?? 40)) break; watch(p, i, y); if (p.bad < (spot?.bad ?? 40)) spot = p } return spot
  }
  function watch(p, i, y) { // plays the whole shot from this place, and counts what gets in the way
    p.since = c1 - PRE; for (let q = c1 - PRE; q < c2 + POST; q += .1) { const now = q > c1 - .45 && q < c2 + .35 ? 1 : .2; stand(p, pair(q), E); const g = floor(E.x, E.z, i, .9, y); if (g === null) return p.bad = 99; E.y = g + p.up; let lost = false
      for (const o of film.stars[1] ? [A, B] : [A]) { const X = o.x - E.x, Z = o.z - E.z, d = Math.hypot(X, Z); if (!(d < 400)) { lost = true; break } if (d < 4.5) p.bad += (4.5 - d) * now; for (let m = 1; m < d - 1.5; m++) { const g = floor(E.x + X * m / d, E.z + Z * m / d, i, .1, y); if (g === null || E.y + (o.y + 1.2 - E.y) * m / d < g + .1) { lost = true; break } } }
      if (lost) q < c1 - .9 ? p.since = q + .1 : p.bad += now * 4 // hidden early on: the replay starts later
      field.forEach((r, k) => { if (film.stars.some(s => s.k === k) || !kept[f * SIZE + 20 + k * K]) return; where(k, q, C); const x = C.x - E.x, z = C.z - E.z, X = A.x - E.x, Z = A.z - E.z, d = Math.hypot(X, Z), l = Math.hypot(x, z); if (l < 2.3) p.bad += 1 + now; else if (l < d - 1 && x * X + z * Z > 0 && Math.abs(x * Z - z * X) / d < 1.2) p.bad += now * .6 }) } // another rider hides them
    p.bad += (p.since - c1 + PRE) * 4
  }

  // ---------- playing it
  function begin(mode) {
    if (mode === 'race') { const soon = field.flatMap((r, k) => { const t = T + (GOAL - r.prog) * DS / (Math.max(1, r.v) * RATE); return r.done || t > T + PHOTO ? [] : [{ k, t, bot: r.bot }] }), l = best([...list, ...soon]); if (!soon.includes(l[0])) choose(l) } // right behind the last one home: they get no time anymore, but it can be the closest of all
    if (!film || film.n < 9 || !plan(mode === 'knockout')) return
    away.fill(0); for (let q = spot.since; q < c2 + POST; q += .08) { stand(spot, pair(q), E); const e = find(q), a = f * SIZE + CARS, X = A.x - E.x, Z = A.z - E.z, d = Math.hypot(X, Z); traffic.forEach((c, k) => { const j = a + k * 5, x = kept[j] + (kept[j + SIZE] - kept[j]) * e - E.x, z = kept[j + 2] + (kept[j + 2 + SIZE] - kept[j + 2]) * e - E.z, m = clamp((x * X + z * Z) / d, 0, Math.max(0, d - 3)); if (Math.hypot(x - X * m / d, z - Z * m / d) < c.h + .6) away[k] = 1 }) } // a car that gets between the camera and the riders stays out of the picture
    on = true; film.at = performance.now(); film.ko = mode === 'knockout'; u = Math.max(kept[0], spot.since); age = cue = beat = 0; duo.replaceChildren(); box.hidden = false; document.body.classList.add('replay'); whoosh(.35)
  }
  function stop() { on = false; pace = 1; film = null; box.hidden = true; document.body.classList.remove('replay'); for (const r of field) if (r.gone) r.m.g.visible = r.m.blob.visible = r.m.twin.visible = false; for (const c of cans) c.m.visible = true; cans = [] }
  const say = (title, ...rows) => { const el = (t, s = '') => Object.assign(document.createElement(t), { textContent: s }); duo.replaceChildren(el('b', title), ...rows.map(([r, s]) => { const p = el('p'), i = el('i'); i.style.background = r.color; p.append(i, el('span', r.name), el('span', s)); return p })) }
  const burst = (...a) => { own = true; puff(...a); own = false }
  function play(dt, cam, ratio) {
    const s = film.stars, z = s.at(-1)
    if (!film.ko && last <= film.until + .1) { const a = crossed(s[0]), b = crossed(z); c1 = Math.min(a, b); c2 = Math.min(Math.max(a, b), c1 + .45) }
    const low = clamp((.2 + c2 - c1) / 1.5, SLOW, .4); pace = FAST + (low - FAST) * smooth((u - c1 + .5) / .36) * (1 - smooth((u - c2 - (film.ko ? .2 : .06)) / .4)); u += dt * pace; lag += dt * (1 - pace); if (u > c2 + (film.ko ? s[1] ? .6 : .45 : POST) || u > last + .2) return stop()
    const e = find(u), a = f * SIZE
    for (let k = 0; k < field.length; k++) { const m = field[k].m, j = 1 + k * K, x = blend(a, e, j, K), is = kept[a + j + 19], turn = m.turn; m.g.visible = is > 0; m.twin.visible = m.blob.visible = (is & 2) > 0; if (!is) continue
      m.g.position.fromArray(now, j); m.g.rotation.set(now[j + 3], now[j + 4], now[j + 5]); m.b.rotation.set(now[j + 21], now[j + 22], now[j + 6]); m.b.position.set(0, now[j + 7], now[j + 23]); m.turn = now[j + 8]; pedal(m, 0); m.turn = turn; m.twin.u.at.value.fromArray(now, j + 9); m.twin.u.up.value.fromArray(now, j + 12)
      m.blob.position.set(now[j], now[j + 15] - DARK * .07, now[j + 2]); m.blob.rotation.set(now[j + 16], kept[a + j + 17] + wrap(kept[a + SIZE + j + 17] - kept[a + j + 17]) * x, now[j + 18]) // the light in front of a bike floats a little above the road, which shows from down here
      if (is & 4 && Math.random() < dt * pace * RATE * 70) burst(A.set(now[j] - Math.sin(now[j + 4]) * .85, now[j + 1], now[j + 2] - Math.cos(now[j + 4]) * .85), Math.random() < .5 ? '#ffb01f' : '#ff5c93', 1, .8, 1.4, 'spark') }
    traffic.forEach((c, k) => { const j = CARS + k * 5, q = k * 5; real[q] = c.x; real[q + 1] = c.y; real[q + 2] = c.z; real[q + 3] = c.p; real[q + 4] = c.a; blend(a, e, j, 5); c.x = away[k] ? -9e3 : now[j]; c.y = now[j + 1]; c.z = now[j + 2]; c.p = now[j + 3]; c.a = now[j + 4] })
    aim(cam, ratio); const text = fmt(Math.max(0, s[0].t + u - c1)); if (clock.textContent !== text) clock.textContent = text
    if (cue < 1 && u > c1 - .5) { cue = 1; whoosh(.5, 1, 1500, 120) } if (pace < .5 && (beat -= dt) < 0) { beat = .85; beep(96, .16, 'triangle', .1, 46); setTimeout(() => on && beep(80, .2, 'triangle', .07, 40), 210) } // it slows down, and a heart beats
    if (cue < 2 && u > c2 - (film.ko ? .04 : 0)) { cue = 2; const r = field[s[0].k], o = field[z.k], d = o.done ? (Math.round(o.done * 100) - Math.round(r.done * 100)) / 100 : c2 - c1
      if (film.ko) { const w = field.find(r => r.place === 1); where(z.k, c2, A).y += .6; burst(A, '#ffffff', 16, 2, 1.6); burst(A, o.color, 60, 5, 6, 'paper'); beep(190, .9, 'sawtooth', .035, 60); say('Knocked out', [o, ''], ...w ? [[w, 'wins']] : []) } else if (s.length > 1) say('Photo finish', [r, ''], [o, d < .005 ? 'under 0.01 s' : `+${d.toFixed(2)} s`]); else say(suffix(r.place) + ' place', [r, fmt(r.done)]) }
    if (cue < 3 && u > c2 + .12) { cue = 3; whoosh(.4, .9, 180, 2600) }
  }
  function aim(c, ratio) { // close enough to fill the picture, wide enough for everybody we watch
    const s = film.stars, e = c.position, x = pair(u), y = (A.y + B.y) / 2; let lo = 9, hi = -9, d = 1e9, a0 = null
    stand(spot, x, e); e.y = (floor(e.x, e.z, kept[f * SIZE + 21 + s[0].k * K], 0, y + 1) ?? y) + spot.up
    for (const o of s[1] ? [A, B] : [A]) { const X = o.x - e.x, Z = o.z - e.z, l = Math.hypot(X, Z), a = Math.atan2(X, Z); a0 ??= a; const w = a0 + wrap(a - a0); lo = Math.min(lo, w - 1.9 / l); hi = Math.max(hi, w + 1.9 / l); d = Math.min(d, l) }
    const half = Math.min(.62, (hi - lo) * .55), a = clamp((lo + hi) / 2, a0 - half * .6, a0 + half * .6), tall = 2 * Math.atan(2.7 / Math.max(5, d)), wide = 2 * Math.atan(Math.tan(half) / ratio); c.fov = (tall ** 4 + wide ** 4 + .13 ** 4) ** .25 * 57.3; c.lookAt(e.x + Math.sin(a) * d, y + 1.15, e.z + Math.cos(a) * d); eye.pos.set(e.x, e.y - spot.up, e.z); eye.yaw = a
  }
  function tidy(shots) { // everything is in its place for the picture: the cars go on from where they really are, and what flies around right now stays out of it
    age++; traffic.forEach((o, k) => { const q = k * 5; o.x = real[q]; o.y = real[q + 1]; o.z = real[q + 2]; o.p = real[q + 3]; o.a = real[q + 4] })
    for (const b of boxes) b.m.visible = false; for (const s of cans = shots) s.m.visible = false
  }
  const skip = () => on && (stop(), true)
  addEventListener('keydown', e => { if (!on || e.repeat || e.metaKey || e.ctrlKey || e.key === 'Shift' || e.code !== 'Escape' && performance.now() - film.at < (/^(Arrow|Digit|Space|Key[ADESW]$)/.test(e.code) ? 2500 : 800)) return; skip(); e.stopImmediatePropagation() }); addEventListener('click', skip) // the first moment belongs to whoever is still riding, and the key that skips does nothing else
  return { roll, tidy, skip, best, get on() { return on }, get own() { return own }, get pace() { return on && !age ? 999 : pace }, get lag() { return lag }, get eye() { return on && eye }, get film() { return film && { ...film, u, c1, c2, spot, pace } } } // pace: the first picture blows away the smoke that hangs in the air right now
}
