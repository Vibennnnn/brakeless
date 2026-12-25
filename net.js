// The hosted copy has no server of its own. Line looks like a WebSocket to the game, but the race's own tab does what server.js does,
// and phones and extra screens connect straight to it (WebRTC). PeerJS's free service only introduces them to each other.
{
const PRE = 'brakeless-race-', FAR = { reliable: true, serialization: 'raw' }, BEAT = 2000, DEAD = 10000
const wires = new Set(), peers = new Set(), J = JSON.stringify, sleep = ms => new Promise(r => setTimeout(r, ms))
const parse = s => { try { const m = JSON.parse(s); return m && typeof m === 'object' ? m : null } catch { return null } }
const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => 'BCDFGHJKLMNPQRSTVWXZ'[n % 20]).join('')
const STUN = { config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }] } } // PeerJS's own relay is gone. A network that blocks direct connections would need a TURN server added here
const newPeer = id => { const p = id ? new Peer(id, STUN) : new Peer(STUN); peers.add(p); p.on('close', () => peers.delete(p)); return p }

// One connection. Both ends send a dot every two seconds, so a locked phone or a dead line is noticed.
function wire(c, got, gone) {
  const w = { at: Date.now(), n: 0, send: s => { if (c.open) c.send(s) }, get queued() { return c.dataChannel?.bufferedAmount || 0 }, end(code = 1006) { if (!wires.delete(w)) return; gone(code); setTimeout(() => c.close(), 300) }, bye(code) { w.send(J({ bye: code })); w.end(code) } }
  wires.add(w); c.on('data', s => { w.at = Date.now(); if (typeof s === 'string' && s !== '.' && wires.has(w)) got(s) }); c.on('close', () => w.end()); c.on('error', () => w.end())
  return w
}
setInterval(() => { for (const w of wires) { w.n = 0; Date.now() - w.at > DEAD ? w.end() : w.send('.') } }, BEAT)
addEventListener('pagehide', () => { for (const p of peers) p.destroy() })
addEventListener('pageshow', e => e.persisted && location.reload())

self.Line = class {
  constructor(url) { this.readyState = 0; const q = new URL(url, location).searchParams; setTimeout(() => q.has('host') ? host(this, q.get('host')) : dial(this, q)) }
  send(s) { if (this.readyState === 1) this.out(s) }
  up() { this.readyState = 1; this.onopen?.() }
  shut(code) { if (this.readyState === 3) return; this.readyState = 3; this.onclose?.({ code }) }
}

// ---------- a phone or an extra screen
let mine = null // one way out per page
const waiting = new Map() // line -> the code it is looking for
const recent = to => { try { return Date.now() - (+sessionStorage['blSeen' + to] || 0) < 30000 } catch { return false } } // the race's tab reloads on a new map, so a race seen just now is still on
async function online() {
  if (!mine || mine.destroyed) { mine = newPeer(); mine.on('error', e => { if (e.type === 'peer-unavailable') for (const [l, to] of waiting) if (e.message.endsWith(PRE + to)) l.shut(recent(to) ? 1006 : 4004) }) }
  if (mine.disconnected) mine.reconnect()
  const p = mine; while (!p.open && !p.destroyed) await sleep(50); return p
}
async function dial(line, q) {
  const to = (q.get('screen') || q.get('room') || '').toUpperCase(); if (!/^[A-Z]{4}$/.test(to)) return line.shut(4004)
  let found = false, w, again; const end = () => { line.shut(found ? 4010 : 1006); w?.end() }, giveUp = setTimeout(end, 15000), tell = line.shut
  line.shut = code => { clearTimeout(giveUp); clearTimeout(again); waiting.delete(line); tell.call(line, code) }
  const p = await online(); if (line.readyState === 3) return; if (p.destroyed) return line.shut(1006)
  waiting.set(line, to); if (recent(to)) again = setTimeout(() => found || end(), 4000) // the call can go to the page that just closed, and nobody answers there
  const c = p.connect(PRE + to, FAR); if (!c) return line.shut(1006)
  const see = () => { try { sessionStorage['blSeen' + to] = Date.now() } catch {} }
  w = wire(c, s => { const m = s.startsWith('{"bye"') && parse(s); if (m) return w.end(+m.bye); line.onmessage?.({ data: s }) }, code => { if (line.readyState === 1 && code === 1006) see(); line.shut(code === 1006 && found && line.readyState === 0 ? 4010 : code) })
  w.at = Infinity; c.on('iceStateChanged', () => found = true) // the race answered, so from here on a failure is the network's
  c.on('open', () => { clearTimeout(giveUp); clearTimeout(again); waiting.delete(line); w.at = Date.now(); see(); w.send(J({ hello: Object.fromEntries(q) })); line.out = w.send; line.up() })
}

// ---------- the race's own tab, same rules as server.js
const MAX = 8, SCREENS = 3, word = (s, n = 12) => typeof s === 'string' ? s.slice(0, n) : undefined, text = s => typeof s === 'string' ? s.trim() : '', num = v => Number.isFinite(v) ? v : 0
function host(line, was) {
  const phones = new Map(), screens = new Map(), give = m => line.onmessage?.({ data: J(m) }), tally = () => give({ t: 'screens', n: [...screens.values()].filter(s => s.w).length })
  const room = code => { const url = new URL('play?' + code, location.href).href, qr = qrcode(0, 'M'); qr.addData(url); qr.make(); return { t: 'room', code, tunnel: 'on', links: [{ url, qr: qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true }) }] } }
  // Listen under a code. The introduction service can drop out in the middle of a race without hurting it, so keep going back to it.
  function listen(code, via, ready) {
    const spot = { code, off: false, close() { spot.off = true; spot.peer?.destroy() } }; let taken = 0
    const open = () => {
      if (spot.off) return; const p = spot.peer = newPeer(PRE + spot.code); let first = true
      p.on('open', () => { if (first) { first = false; ready(spot.code) } })
      p.on('connection', c => wires.size < 24 ? greet(c, via) : c.close())
      p.on('error', e => { if (e.type === 'unavailable-id' && ++taken > 12 && !via) spot.code = newCode(); if (e.type !== 'unavailable-id' && first && !via) { const h = document.getElementById('how'); if (h) h.textContent = 'Cannot reach the service that connects phones. Trying again' } })
      p.on('disconnected', () => setTimeout(() => { if (!p.destroyed && p.disconnected) p.reconnect() }, 2000))
      p.on('close', () => setTimeout(open, 1000))
    }
    open(); return spot
  }
  function greet(c, via) {
    let got = s => { const h = parse(s)?.hello; if (!h || typeof h !== 'object') return w.end(); clearTimeout(late); got = h.screen && !via ? screen(w, h) : phone(w, h, via) }, gone = () => {}
    const w = wire(c, s => { if (s.length > 8192 || ++w.n > 600) return w.end(); got(s) }, code => { clearTimeout(late); w.gone?.(code) }), late = setTimeout(() => w.end(), 20000); w.at = Date.now() + 10000
  }
  function phone(w, h, via) {
    const id = text(h.id).slice(0, 40), old = phones.get(id); if (!id) return w.bye(4004); if (!old && phones.size >= MAX) return w.bye(4003)
    phones.set(id, w); w.via = via; old?.bye(4001); give({ t: 'join', id, name: text(h.name).slice(0, 12) || 'Rider', via })
    w.gone = () => { if (phones.get(id) === w) { phones.delete(id); give({ t: 'leave', id }) } }
    return s => { const m = parse(s); if (m) give({ t: 'in', id, p: num(m.p), mo: !!m.mo, x: num(m.x), y: num(m.y), s: !!m.s, b: !!m.b, go: !!m.go, end: !!m.end, mode: word(m.mode), level: word(m.level), map: word(m.map), part: word(m.part), pick: word(m.pick), ghost: word(m.ghost, 2000) }) }
  }
  function screen(w, h) {
    const was = text(h.was); let code = /^[A-Z]{4}$/.test(was) && was !== main.code ? was : newCode(), s = screens.get(code)
    if (!s) { if (screens.size >= SCREENS) return w.bye(4003); screens.set(code, s = {}); s.spot = listen(code, code, () => { s.up = true; s.w?.send(J(room(code))) }) }
    clearTimeout(s.timer); const old = s.w; s.w = w; old?.bye(4001); if (s.up) w.send(J(room(code))); tally()
    w.gone = () => { if (s.w !== w) return; s.w = null; tally(); s.timer = setTimeout(() => { screens.delete(code); s.spot.close(); for (const p of phones.values()) if (p.via === code) p.bye(4004) }, 30000) }
    return () => w.end() // it only watches
  }
  line.out = s => { const m = parse(s); if (!m) return; const t = J(m.m); if (m.to !== '*') return phones.get(m.to)?.send(t); for (const s of screens.values()) if (s.w && !(m.m?.t === 'snap' && s.w.queued > 20000)) s.w.send(t) }
  const main = listen(/^[A-Z]{4}$/.test(was) ? was : newCode(), '', code => { if (line.readyState === 0) line.up(); give(room(code)) })
}
}
