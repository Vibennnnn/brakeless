// Every sound is made here, there are no audio files: wind, chain, tires, crowd, and a small tune.
const hz = n => 440 * 2 ** ((n - 69) / 12), clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const CHORDS = [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]] // Am F C G: bass, then the chord
const LEAD = [76, 0, 81, 79, 76, 0, 74, 76, 72, 0, 74, 76, 0, 72, 69, 0, 76, 0, 79, 81, 79, 0, 76, 74, 74, 0, 76, 74, 71, 0, 67, 0], ROLL = [1, 2, 3, 2]

function build(ac) {
  const out = ac.createGain(), squash = ac.createDynamicsCompressor(); out.connect(squash).connect(ac.destination)
  const hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  const gain = (v, to = out) => { const g = ac.createGain(); g.gain.value = v; g.connect(to); return g }
  const filter = (type, f, q, to) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n }
  const noise = to => { const s = ac.createBufferSource(); s.buffer = hiss; s.loop = true; s.connect(to); s.start(0, Math.random()); return s }
  const osc = (type, f, to) => { const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o }
  // loops that are always running and only change volume and pitch
  const wind = gain(0), windF = filter('lowpass', 400, .5, wind); noise(windF)
  const chain = gain(0), chainF = filter('highpass', 2400, .7, chain), links = osc('sawtooth', 60, chainF)
  const tire = gain(0), skip = gain(.6, tire), tireF = filter('bandpass', 1500, 5, skip), wobble = gain(.4, skip.gain); noise(tireF); osc('square', 27, wobble)
  const crowd = gain(0), swell = gain(.75, crowd), sway = gain(.25, swell.gain); noise(filter('bandpass', 750, .9, swell)); noise(filter('bandpass', 1500, 2.5, gain(.5, swell))); osc('sine', .43, sway)
  // weather, made when it is first needed. Rain is a soft hiss full of single drops, snow comes with a wind that swells and drops
  let sky; const weather = snow => { const g = gain(0), f = filter('lowpass', 7000, .3, g); if (snow) { const b = filter('bandpass', 420, 1.6, f); noise(b); osc('sine', .13, gain(170, b.frequency)); return [g, f, .22] }
    const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0), s = ac.createBufferSource(); for (let k = 0; k < 1500; k++) { const at = Math.random() * d.length | 0, w = .2 + Math.random() * .5, v = Math.random() ** 4; for (let i = 0; i < 500; i++) d[(at + i) % d.length] += Math.sin(i * w) * v * Math.exp(-i / 70) }
    s.buffer = b; s.loop = true; s.connect(f); s.start(); noise(filter('highpass', 700, .3, gain(.12, f))); return [g, f, .13] }
  const music = gain(0), soft = filter('lowpass', 2600, .4, music)
  const glide = (p, v, t = .08) => p.setTargetAtTime(v, ac.currentTime, t)

  function note(type, n, at, len, vol) { const o = ac.createOscillator(), v = ac.createGain(); o.type = type; o.frequency.value = hz(n); v.gain.setValueAtTime(0, at); v.gain.linearRampToValueAtTime(vol, at + .008); v.gain.exponentialRampToValueAtTime(.001, at + len); o.connect(v).connect(soft); o.start(at); o.stop(at + len) }
  function hit(at, len, vol, f, to) { const s = ac.createBufferSource(), v = ac.createGain(); s.buffer = hiss; v.gain.setValueAtTime(vol, at); v.gain.exponentialRampToValueAtTime(.001, at + len); s.connect(filter('highpass', f, .5, v)); v.connect(to); s.start(at, Math.random()); s.stop(at + len) }
  function kick(at) { const o = ac.createOscillator(), v = ac.createGain(); o.frequency.setValueAtTime(140, at); o.frequency.exponentialRampToValueAtTime(42, at + .12); v.gain.setValueAtTime(.55, at); v.gain.exponentialRampToValueAtTime(.001, at + .2); o.connect(v).connect(music); o.start(at); o.stop(at + .2) }
  let next = 0, beat = 0
  // the last lap is faster and two steps higher
  function play(last) {
    if (next < ac.currentTime) { next = ac.currentTime + .05 }
    while (next < ac.currentTime + .16) {
      const s = beat % 32, up = last ? 2 : 0, len = 30 / (last ? 158 : 128), c = CHORDS[s >> 3], full = beat % 128 >= 32, tune = beat % 128 >= 64
      if (!(s & 1)) kick(next); else hit(next, .05, .09, 7000, music); if (full && s % 4 === 2) hit(next, .13, .16, 1800, music)
      note('triangle', c[0] + up - (s % 8 === 6 ? -12 : 0), next, len * .95, .5)
      for (const k of [0, 1]) note('square', c[ROLL[(s * 2 + k) % 4]] + 12 + up, next + k * len / 2, len * .5, .055)
      if (tune && LEAD[s]) note('sawtooth', LEAD[s] + up, next, len * 1.5, .13)
      next += len; beat++
    }
  }
  return {
    out,
    // on: a race is running. v: speed, 1 is steady pedaling. skid: seconds the wheel has been locked. crowd: 0 to 1. storm: 'rain' or 'snow', roof: everybody is in a tunnel
    hear({ on, v = 0, air, skid = 0, crowd: fans = 0, tune, last, storm, roof }) {
      const go = on && v > .05 && !air
      glide(wind.gain, on ? clamp(v, 0, 2) ** 2 * .11 : 0); glide(windF.frequency, 260 + v * 620)
      glide(chain.gain, go && !skid ? .025 + v * .02 : 0, .03); glide(links.frequency, 12 + v * 58)
      glide(tire.gain, go && skid ? clamp(.22 + skid * .3, 0, .75) : 0, .04); glide(tireF.frequency, 1250 + clamp(skid, 0, 2.5) * 520)
      glide(crowd.gain, on ? clamp(fans, 0, 1) * .5 : 0, .25)
      if (storm) sky ??= weather(storm === 'snow'); if (sky) { glide(sky[0].gain, storm ? sky[2] : 0, .3); glide(sky[1].frequency, roof ? 700 : 7000, .2) }
      glide(music.gain, tune ? .3 : 0, .3); if (tune) play(last); else beat = 0
    },
    beep(f, t, type, vol, to = f) { const o = ac.createOscillator(), v = ac.createGain(), n = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(to, n + t); v.gain.setValueAtTime(vol * 3, n); v.gain.exponentialRampToValueAtTime(.001, n + t); o.connect(v).connect(out); o.start(); o.stop(n + t) },
    whoosh(vol, t = .5, from = 500, to = 3200) { const n = ac.currentTime, v = ac.createGain(), f = filter('bandpass', from, 1.2, v), s = ac.createBufferSource(); s.buffer = hiss; v.connect(out); v.gain.setValueAtTime(.001, n); v.gain.exponentialRampToValueAtTime(vol, n + t * .24); v.gain.exponentialRampToValueAtTime(.001, n + t); f.frequency.setValueAtTime(from, n); f.frequency.exponentialRampToValueAtTime(to, n + t * .8); s.connect(f); s.start(n, Math.random()); s.stop(n + t) }
  }
}

// Browsers keep a page silent until somebody clicks on it, so the big screen has a button for it.
let ac, set, off = false; try { off = localStorage.blMute === '1' } catch {}
const ready = () => ac?.state === 'running' && !off
const wake = () => { ac ??= new AudioContext(); set ??= build(ac); ac.resume(); return ac }
const flip = () => { const was = ready(); wake(); off = was; try { localStorage.blMute = off ? '1' : '' } catch {} if (off) set.hear({}) }
const beep = (...a) => { if (ready()) set.beep(...a) }, whoosh = (...a) => { if (ready()) set.whoosh(...a) }, hear = s => { if (ready()) set.hear(s) }
export { build, ready, wake, flip, beep, whoosh, hear }
