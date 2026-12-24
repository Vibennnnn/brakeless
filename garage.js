// The Garage: skins and parts for one bike. Phones and computers show the same one, so there is one place to change it.
// box: the empty #shop. send(part, pick): what was tapped. icons: the drawings of icons.js. mini: a second little drawing of the bike, if there is one.
export function garageUI(box, send, icons, mini) {
const $ = i => document.getElementById(i)
document.head.append(Object.assign(document.createElement('style'), { textContent: `
#shop{position:fixed;inset:0;background:#25305c;display:flex;flex-direction:column;gap:12px;padding:calc(12px + env(safe-area-inset-top)) calc(16px + env(safe-area-inset-right)) 0 calc(16px + env(safe-area-inset-left))}
#shop button{touch-action:pan-y;font:700 16px/1.15 Rubik,system-ui,sans-serif;padding:11px 8px;min-height:46px;background:#3b477d;color:#fff}
#shop button[aria-pressed=true]{background:#fff;color:var(--ink)}
#top{display:grid;grid-template-columns:1fr auto;gap:8px 12px;align-items:center}#top #done{background:var(--c);color:var(--ink);font:400 20px 'Lilita One',Rubik,sans-serif;padding:8px 22px}
#top h2{font:400 30px/1 'Lilita One',Rubik,sans-serif;margin:0}
#bike{display:block;width:100%;max-height:25vh;background:#f3e4da;border-radius:16px}
.row{display:grid;gap:8px;grid-template-columns:repeat(3,minmax(0,1fr))}.row.two{grid-template-columns:repeat(2,minmax(0,1fr))}.row.four{grid-template-columns:repeat(4,minmax(0,1fr))}.row.five{grid-template-columns:repeat(5,minmax(0,1fr))}
#list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:8px;margin:0 -6px;padding:5px 6px calc(24px + env(safe-area-inset-bottom))}
#list h3{font:700 17px Rubik,system-ui,sans-serif;margin:10px 0 0}#list h3:first-child{margin-top:0}#list p{margin:0;color:#c9d0f0;font-size:15px}
#shop .sw{display:grid;gap:6px;justify-items:stretch;padding:0;background:none;font-size:13px;color:#fff;align-content:start}#shop .sw i{display:block;height:46px;border-radius:12px}
#shop .sw[aria-pressed=true]{background:none;color:#fff}#shop .sw[aria-pressed=true] i{outline:4px solid #fff}
#shop em{position:absolute;top:-5px;right:-4px;font:700 12px/1 Rubik,system-ui,sans-serif;background:#ffc928;color:var(--ink);border-radius:7px;padding:4px 7px;transform:rotate(4deg)}#list button{position:relative}
#shop .shut{display:grid;grid-template-columns:auto minmax(0,1fr);gap:0 11px;align-items:center;text-align:left;padding:7px 8px;min-height:54px;background:#2d376a;color:#c3caec;cursor:default}.four .shut{grid-column:span 2}#shop .shut i{position:relative;width:40px;height:40px;border-radius:10px;background:#8e98c6}.shut svg{display:block;padding:3px;filter:saturate(.55);opacity:.8}.shut svg:last-child{position:absolute;right:-6px;bottom:-5px;width:23px;padding:0;filter:none;opacity:1}#shop .shut small{margin:1px -3px 0;padding:1px 3px;border-radius:5px;text-align:left;opacity:1;line-height:1.2}
#shop .why{animation:no .34s}#shop .why small{animation:why 2.4s}@keyframes no{20%,60%{transform:translateX(-5px)}40%,80%{transform:translateX(5px)}}@keyframes why{0%,85%{background:#ffc928;color:var(--ink)}}@media (prefers-reduced-motion:reduce){#shop .why{animation:none}}
#list small{display:block;font-weight:500;font-size:13px;margin-top:3px;opacity:.85;white-space:pre-line}
.stat{display:grid;grid-template-columns:96px 1fr;gap:10px;align-items:center;font-weight:700;font-size:15px}.stat i{height:12px;border-radius:9px;background:#3b477d;overflow:hidden}.stat b{display:block;height:100%;border-radius:9px;background:var(--c);transition:width .25s}
` }))
box.innerHTML = `<div id="top"><h2>Garage</h2><button id="done">Done</button><svg id="bike" viewBox="0 0 260 130" role="img" aria-label="Your bike" style="grid-column:1/-1"></svg><div class="row two" id="tabs" style="grid-column:1/-1"><button value="skin">Skin</button><button value="build">Build</button></div></div><div id="list"></div>`
let cat, look, tab = 'skin'
const el = (tag, o = {}, ...kids) => { const e = Object.assign(document.createElement(tag), o); e.append(...kids); return e }
const choice = (part, pick, on, ...kids) => { const b = el('button', { onclick: () => send(part, pick) }, ...kids); const k = b.dataset.k = part + ':' + pick; b.setAttribute('aria-pressed', on); if (cat.won?.[k]) b.append(el('em', { textContent: ' New' })); return b }
const swatch = (part, k, css, name, label = name) => { const i = el('i'); i.style.background = css; const b = choice(part, k, look[part] === k, i, name); b.className = 'sw'; b.setAttribute('aria-label', label + (b.children[1] ? ', new' : '')); return b }
// still to be earned: a tap only points at how
const shut = k => cat.lock?.[k] && !(k in cat.won), PADLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 11V7.5a4.5 4.5 0 0 1 9 0V11" fill="none" stroke="#1a2145" stroke-width="6"/><path d="M7.5 11V7.5a4.5 4.5 0 0 1 9 0V11" fill="none" stroke="#fff" stroke-width="2.4"/><rect x="4" y="10.5" width="16" height="11" rx="2.6" fill="#ffc928" stroke="#1a2145" stroke-width="2"/><path d="M12 14.5v3" stroke="#1a2145" stroke-width="2.4" stroke-linecap="round"/></svg>'
const locked = (k, name, css) => { const i = el('i', { innerHTML: (css ? '' : icons[k.split(':')[1]]) + PADLOCK }), b = el('button', { className: 'shut', onclick() { b.classList.remove('why'); b.offsetWidth; b.classList.add('why') } }, i, el('span', {}, name, el('small', { textContent: cat.lock[k] }))); if (css) i.style.background = `linear-gradient(#2d376a66,#2d376a66),${css}`; b.dataset.k = k; b.setAttribute('aria-disabled', true); b.setAttribute('aria-label', `${name}, locked. ${cat.lock[k]}`); return b }
const effect = s => s.map((n, i) => n ? `${n > 0 ? '+' : '−'} ${cat.stats[i].toLowerCase()}` : '').filter(Boolean).join('\n') || 'balanced'
function garage() {
  const top = $('list').scrollTop, was = document.activeElement?.dataset?.k, row = (n, l) => el('div', { className: 'row ' + n }, ...l), h = t => el('h3', { textContent: t }), all = o => Object.entries(o)
  for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.value === tab)
  const words = (part, o) => all(o).map(([k, v]) => shut(part + ':' + k) ? locked(part + ':' + k, v) : choice(part, k, look[part] === k, v))
  if (tab === 'skin') $('list').replaceChildren(h('Paint'), row('four', all(cat.paint).map(([k, p]) => shut('paint:' + k) ? locked('paint:' + k, p.name, p.css) : swatch('paint', k, p.css, p.name))), h('On your head'), row('two', words('lid', cat.lid)), h('Extras'), row('two', words('extra', cat.extra)), h('Skin tone'), row('five', all(cat.tone).map(([k, c], i) => swatch('tone', k, c, '', 'Skin tone ' + (i + 1)))), choice('random', 'all', false, 'Surprise me'))
  else {
    const at = i => all(cat.parts).reduce((n, [k, p]) => n + p.o[look[k]].s[i], 0), most = i => all(cat.parts).reduce((n, [, p]) => n + Math.max(...Object.values(p.o).map(o => o.s[i])), 0)
    const stats = cat.stats.map((t, i) => { const b = el('b'); b.style.width = 50 + at(i) / most(i) * 42 + '%'; const d = el('div', { className: 'stat' }, t, el('i', {}, b)); return d })
    $('list').replaceChildren(...stats, h('Ready-made'), row('two', all(cat.builds).map(([k, b]) => choice('build', k, all(b.set).every(([p, v]) => look[p] === v), b.name))), ...all(cat.parts).flatMap(([k, p]) => [h(p.name), row('', all(p.o).map(([v, o]) => choice(k, v, look[k] === v, o.name, el('small', { textContent: effect(o.s) }))))]), el('p', { textContent: 'No build is just better. Every part gives as much as it takes.' }))
  }
  $('list').scrollTop = top; if (was) $('list').querySelector(`[data-k="${was}"]`)?.focus({ preventScroll: true }); sketch()
}
function sketch() {
  const c = cat.paint[look.paint].c, dark = '#1a2145', wheel = (x, kind) => `<g transform="translate(${x} 80)"><circle r="38" fill="${kind === 'disc' ? '#2b2f45' : 'none'}" stroke="${dark}" stroke-width="${{ slick: 5, all: 6, grip: 9 }[look.tire]}"/>` + (kind === 'deep' ? '<circle r="29" fill="none" stroke="#2b2f45" stroke-width="14"/>' : '') + (kind === 'disc' ? '<path d="M-22 -14A26 26 0 0 1 22 -14M22 14A26 26 0 0 1 -22 14" fill="none" stroke="#fff" stroke-width="7"/>' : '') + (kind === 'five' ? [0, 72, 144, 216, 288].map(a => `<path d="M0 0V-35" stroke="#fff" stroke-width="8" transform="rotate(${a})"/>`).join('') : '') + (kind === 'spoke' || kind === 'deep' ? [0, 30, 60, 90, 120, 150].map(a => `<path d="M0 -36V36" stroke="#8a93ad" stroke-width="1.5" transform="rotate(${a})"/>`).join('') : '') + '<circle r="4" fill="#c9d2da"/></g>'
  const bars = { riser: 'M176 32l-4 -14l-14 -2', drop: 'M176 32l4 -8h14q9 9 -4 16', aero: 'M176 32l2 -9h12M172 22l34 -7' }[look.bars], ring = { light: 9, mid: 11, tall: 13 }[look.gear], lit = { pinks: ['#ff4f9a', '#ffb3d2'], lights: ['#ff3b3b', '#ffd023', '#3bd16f', '#4aa3ff'] }[look.extra]
  const line = (d, s, w, x = '') => `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`, frame = 'M68 80L122 84L172 40L106 38L122 84M106 38L68 80'
  for (const s of [$('bike'), mini]) if (s) s.innerHTML = (look.extra === 'glow' ? `<ellipse cx="130" cy="121" rx="105" ry="8" fill="${c}"/>` : '') + wheel(68, look.rear) + wheel(196, look.front) + line('M172 40L196 80', dark, 6) + line(frame, dark, 11) + line(frame, c, 7) + line('M106 38l-3 -10M92 27h20', dark, 6) + line(bars, dark, 5) + `<circle cx="122" cy="84" r="${ring}" fill="#c9d2da" stroke="${dark}" stroke-width="3"/>` + (lit ? [[106, 38, 172, 40], [122, 84, 172, 40], [106, 38, 122, 84]].flatMap(([a, b, x, y], j) => [0, 1, 2, 3, 4].map(i => `<circle cx="${a + (x - a) * (i + .5) / 5}" cy="${b + (y - b) * (i + .5) / 5 + (i % 2 ? 5 : -5)}" r="3" fill="${lit[(i + j) % lit.length]}"/>`)).join('') : '')
}
$('done').onclick = () => { box.hidden = true }
for (const b of $('tabs').children) b.onclick = () => { tab = b.value; $('list').scrollTop = 0; garage() }
return { set(c, l) { cat = c; look = l; box.hidden ? sketch() : garage() }, open() { box.hidden = false; garage(); $('done').focus({ preventScroll: true }) } }
}
