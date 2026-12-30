// A best lap as text: <map>.<letters and digits>. No server keeps anything, the whole lap is inside the link a friend gets.
// Also pasted into the phone page, so: one export, no imports, and nothing touches the page before it is called.
export const ghostLink = (() => {
const SITE = 'https://vibennnnn.github.io/brakeless/', HZ = 8, MAX = 1850, LONG = 1200 // HZ as in race.html. The most letters in a link, the most seconds in a ride
// what a map is called, and the box nobody can leave on it: x, height and z in meters, from and to
const CITY = [-3600, 2100, -30, 60, -1900, 6600], MAPS = { loop: ['Downtown', -800, 450, -40, 50, -900, 470], lake: ['Lakefront', -330, 375, -40, 60, -315, 410], climb: ['Mountain', -370, 310, -40, 190, -305, 295], city: ['Open city', ...CITY], shore: ['Lake Shore', ...CITY], west: ['Pilsen', ...CITY] }
// what a bike can wear, and how many bits say which. The order must never change, old links count on it: new things go at the end
const LOOK = [['paint', 6, 'pink teal mustard blue orange purple green white flag taxi carbon chrome gold oil lava night ghost holo'], ['lid', 5, 'helmet cap beanie cone dog crown pigeon bean rat trophy umbrella'], ['extra', 4, 'none pinks lights glow flag pup wings'], ['tone', 3, 'a b c d e'], ['gear', 2, 'light mid tall'], ['front', 2, 'spoke five deep'], ['rear', 2, 'spoke deep disc'], ['bars', 2, 'riser drop aero'], ['tire', 2, 'slick all grip'], ['frame', 5, 'wedge blade madison mast slope level thunder wave oval classic octopus']].map(([k, bits, all]) => [k, bits, all.split(' ')])
const COLORS = 'ff5c93 2fd0c0 ffc928 6aa5ff ff8a3c b48aff 9ade3c ffffff a9def5 ffd84d 98a0ba cdd8e2 ffd166 d0a6ff ff7a4d a49bff d5eaff dcc8ff'.split(' ') // of the paints, for a phone that has not heard from a race yet

// Yes or no, one after the other, in as few letters as the odds allow (rANS). Both ends learn the odds from what came before, so nobody has to send them.
// With a text it reads, without one it writes, so one function can walk through a lap both ways. It has to end where it began: a cut or changed link does not come out even.
const ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', ONE = 4096, LOW = ONE * 256
function coder(text) {
  const odds = {}, log = [], next = () => { const v = ABC.indexOf(text[at++]); if (v < 0) throw Error('cut off'); return v }; let x = 0, at = 0
  if (text) { for (let i = 0; i < 5; i++) x = x * 62 + next(); if (x < LOW || x >= LOW * 62) throw Error('broken') }
  const bit = (b, k) => {
    const o = k ? odds[k] ??= [1, 1] : [1, 1], no = Math.max(1, Math.min(ONE - 1, Math.round(ONE * o[0] / (o[0] + o[1]))))
    if (text) { const s = x % ONE; b = s < no ? 0 : 1; x = (b ? ONE - no : no) * Math.floor(x / ONE) + s - b * no; while (x < LOW) x = x * 62 + next() } else log.push(b ? ONE - no : no, b * no)
    if (++o[b] + o[1 - b] > 60) { o[0] /= 2; o[1] /= 2 } return b }
  const raw = (v, n) => { let o = 0; while (n--) o = o * 2 + bit(v / 2 ** n & 1); return o } // n plain bits
  // small numbers are likely, so: is it zero, which side, how many digits, then the digits, of which only the first two are worth guessing
  const num = (v, k) => { if (!bit(v ? 1 : 0, k)) return 0; const less = bit(v < 0 ? 1 : 0, k + '-'), a = Math.abs(v); let n = 0, m = 1; while (n < 15 && bit(a >> n + 1 ? 1 : 0, k + n)) n++; for (let i = n; i--;) m = m * 2 + bit(a >> i & 1, i > n - 3 && k + [n, i, i < n - 1 && m & 1]); return less ? -m : m }
  const end = () => { if (text) { if (at !== text.length || x !== LOW) throw Error('broken'); return } let s = ''; x = LOW; const out = () => { s = ABC[x % 62] + s; x = Math.floor(x / 62) }; while (log.length) { const c = log.pop(), f = log.pop(); while (x >= f * 62 * 256) out(); x = Math.floor(x / f) * ONE + x % f + c } for (let i = 0; i < 5; i++) out(); return s }
  return { bit, raw, num, end }
}

// A lap is a smooth curve through a few moments: K when, V where. Moments sit every few seconds, and halfway again wherever the curve would be too far off the real ride.
function curve(K, V, n) {
  const o = Array(n), e = K.length - 1, S = V.map((v, i) => { const h = Math.max(0, i - 1), j = Math.min(e, i + 1), a = K[i] - K[h], b = K[j] - K[i], p = a && (v - V[h]) / a, q = b && (V[j] - v) / b; return a && b ? (p * b + q * a) / (a + b) : p + q })
  for (let i = 0; i < e; i++) { const H = K[i + 1] - K[i]; for (let j = K[i]; j <= K[i + 1]; j++) { const s = (j - K[i]) / H, u = 1 - s; o[j] = u * u * (1 + 2 * s) * V[i] + s * s * (1 + 2 * u) * V[i + 1] + H * s * u * (u * S[i] - s * S[i + 1]) } } return o
}
function moments(rows, n, big, q, off) { // rows: the real ride. q: positions are rounded to this many meters
  let K = []; for (let i = 0; i < n - 1; i += big) K.push(i); K.push(n - 1)
  for (;;) { const V = rows.map(r => K.map(k => Math.round(r[k] / q))), C = V.map(v => curve(K, v.map(x => x * q), n)), more = [0]
    for (let i = 1; i < K.length; i++) { const a = K[i - 1], b = K[i]; let far = 0; for (let j = a; j <= b; j++) far = Math.max(far, rows.reduce((s, r, k) => s + (C[k][j] - r[j]) ** 2, 0)); if (b - a > 1 && far > off * off) more.push(a + (b - a >> 1)); more.push(b) }
    if (more.length === K.length) return [K, V]; K = more }
}
const size = h => h > 11 ? 4 : h > 5 ? 3 : h > 2 ? 2 : h > 1 ? 1 : 0
function halves(c, K, n, big, k) { const has = new Set(K), o = [0], go = (a, b) => { const m = a + (b - a >> 1); if (b - a > 1 && c.bit(has.has(m) ? 1 : 0, k + size(b - a - 1))) { go(a, m); go(m, b) } else o.push(b) }; for (let a = 0; a < n - 1; a += big) go(a, Math.min(n - 1, a + big)); return o }
// Where next? As far and as much around the corner as last time. Only how wrong that is gets written down: first to the side, then along, because an arc does not get as far as a line.
function ground(c, K, V) {
  const P = [[c.raw(V && V[0][0] + 8192, 14) - 8192, c.raw(V && V[1][0] + 16384, 15) - 16384]]; let v = [0, 0]
  for (let i = 1; i < K.length; i++) {
    const h = K[i] - K[i - 1], H = size(h), was = P[i - 1], sp = Math.sqrt(v[0] * v[0] + v[1] * v[1]), a = Math.abs(v[1]) > Math.abs(v[0]) ? 1 : 0, d = [0, 0], w = V ? [V[0][i] - was[0], V[1][i] - was[1]] : d, side = Math.round(v[1 - a] * h)
    const s = c.num(w[1 - a] - side, 's' + H), on = Math.round(v[a] * h - Math.sign(v[a]) * .6 * s * s / Math.max(sp * h, Math.abs(s), 1)); d[1 - a] = side + s; d[a] = on + c.num(w[a] - on, 'f' + H); P.push([was[0] + d[0], was[1] + d[1]])
    const l = Math.sqrt(d[0] * d[0] + d[1] * d[1]); if (!sp || l < .5) { v = [d[0] / h, d[1] / h]; continue }
    const x = d[0] / l, z = d[1] / l, turn = (v[0] * z - v[1] * x) / sp, t = v[0] * x + v[1] * z > 0 ? turn * .4 : 0, go = Math.max(0, sp + (l / h * (1 + Math.min(1, turn * turn) / 6) - sp) * 1.2) / Math.sqrt(1 + t * t); v = [(x - z * t) * go, (z + x * t) * go]
  } return [0, 1].map(k => P.map(p => p[k]))
}
function height(c, K, V) { const Y = [c.raw(V && V[0] + 512, 10) - 512]; let v = 0; for (let i = 1; i < K.length; i++) { const h = K[i] - K[i - 1], up = Y[i - 1] + Math.round(v * h); Y.push(up + c.num(V && V[i] - up, 'y' + size(h))); v = (Y[i] - Y[i - 1]) / h } return Y }

const tidy = n => String(n).replace(/[\p{Cc}\p{Cf}\p{Cs}]/gu, '').trim().slice(0, 12) || 'Rider' // no letters that cannot be seen or turn the line around
// one way through a lap, writing l or reading it: version (1: from before there were frames to pick, 2: with one), mode, time, name, bike, then the ride itself
function walk(c, l) {
  const v = c.raw(l?.look?.frame && l.look.frame !== 'wedge' ? 2 : 1, 3); if (v !== 1 && v !== 2) throw Error('newer'); const mo = !!c.raw(l?.mo, 1), t = c.raw(l && Math.round(l.t * 100), 17) / 100, was = l ? tidy(l.n) : '', look = {}; if (!(t >= 5 && t <= LONG)) throw Error('time')
  let n = ''; for (let i = 0, e = c.raw(was.length, 4); i < e; i++) { const u = was.charCodeAt(i); n += String.fromCharCode(c.raw(u, c.raw(u > 127, 1) ? 16 : 7)) }
  for (const [k, bits, all] of LOOK) look[k] = k === 'frame' && v < 2 ? all[0] : all[c.raw(Math.max(0, all.indexOf(l?.look?.[k])), bits)] || all[0]
  const wide = 1.5 ** c.raw(l?.loose, 2), N = Math.floor(t * HZ) + 1, row = k => Array.from({ length: N }, (_, i) => l.tape[Math.min(i, l.tape.length / 4 - 1) * 4 + k] / 10), q = .5 * wide, up = .4 * wide // the number of samples follows from the time, so a small link cannot turn into a huge lap
  const [K0, V] = l ? moments([row(0), row(2)], N, 16, q, .47 * wide) : [], K = halves(c, K0, N, 16, 't'), [X, Z] = ground(c, K, V).map(v => curve(K, v.map(x => x * q), N)), [L0, H] = l ? moments([row(1)], N, 32, up, .3 * wide) : [], L = halves(c, L0, N, 32, 'v'), Y = curve(L, height(c, L, H && H[0]).map(x => x * up), N)
  return { mo, n: tidy(n), t, look, X, Y, Z, text: c.end() }
}
function pack(map, l) { // l: { n, t, tape, look, mo }. A very long ride is drawn a bit rougher until it fits
  try { if (Math.abs(l.tape.length / 4 - l.t * HZ) < 3) for (let loose = 0; loose < 4; loose++) { const s = map + '.' + walk(coder(), { ...l, loose }).text; if (unpack(s)) return s } } catch {} return ''
}
// Anybody can write anything into a link. Whatever is not a lap that fits its map comes out as null.
function unpack(text) {
  try {
    if (typeof text !== 'string' || text.length > MAX) return null; const [, map, data] = /^([a-z]+)\.([0-9A-Za-z]+)$/.exec(text) || []; if (!data || !Object.hasOwn(MAPS, map)) return null
    const { X, Y, Z, ...l } = walk(coder(data)), [, x0, x1, y0, y1, z0, z1] = MAPS[map], tape = Array(X.length * 4); let a = 0
    for (let i = X.length; i--;) { if (!(X[i] > x0 && X[i] < x1 && Y[i] > y0 && Y[i] < y1 && Z[i] > z0 && Z[i] < z1)) return null; const b = Math.max(0, i - 1), e = Math.min(X.length - 1, i + 1), x = X[e] - X[b], z = Z[e] - Z[b]; if (x * x + z * z > .1) a = Math.atan2(x, z); [X[i] * 10, Y[i] * 10, Z[i] * 10, a * 100].forEach((v, k) => tape[i * 4 + k] = Math.round(v)) } // it looks where it goes; standing still, where it goes next
    return { ...l, map, tape, text }
  } catch { return null }
}

// ---------- what both pages do with it
const say = t => `${t / 60 | 0}:${(t % 60).toFixed(2).padStart(5, '0')}`
const url = text => (self.Line ? new URL('.', location.href).href : SITE) + (text ? '#g=' + text : '') // the copy on the web hands out its own address. From somebody's own computer it has to be the public one, friends cannot get in there
async function copy(url) {
  try { await navigator.clipboard.writeText(url); return true } catch {} // a plain http page has no clipboard: select the link in a field and copy it the old way
  const f = Object.assign(document.createElement('textarea'), { value: url, readOnly: true }); f.style.cssText = 'position:fixed;inset:0 auto auto 0;opacity:0;font-size:16px;-webkit-user-select:text;user-select:text'; document.body.append(f); f.select(); f.setSelectionRange(0, url.length); let ok = false; try { ok = document.execCommand('copy') } catch {} f.remove(); if (!ok) prompt('Copy this link', url); return ok
}
async function share(text, url) { if (navigator.share) try { await navigator.share({ text, url }); return '' } catch (e) { if (e.name === 'AbortError') return '' } return await copy(url) ? 'Link copied' : '' } // what to say afterwards
// ghosts kept in this browser, one per map, as the text they came in. In memory too, for a browser that is full or keeps nothing
const shelf = key => { const kept = {}, drop = map => { delete kept[map]; try { delete localStorage[key + map] } catch {} }
  return { drop, get(map) { let s = kept[map]; try { s = localStorage[key + map] || s } catch {} return unpack(s) }, put(g) { drop(g.map); kept[g.map] = g.text; try { localStorage[key + g.map] = g.text } catch {} } } }
return { pack, unpack, say, url, copy, share, shelf, maps: Object.fromEntries(Object.entries(MAPS).map(([k, m]) => [k, m[0]])), color: k => '#' + COLORS[LOOK[0][2].indexOf(k)], LOOK, MAPS }
})()
