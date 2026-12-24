// Writes partials/art/body-physics.svg, the drawing on the boxing AI's card: many practice fights at
// once (small copies of the fight in the game, some boxers fallen), the one network they all teach, and
// the game in a browser with a punch landing. Run it from the repo's folder:
//   node tools/figures/boxing-card.mjs
import fs from 'node:fs'

const n = (v) => String(Math.round(v * 100) / 100)
const L = ['<svg viewBox="0 0 320 100">']
// Many practice fights at once, small copies of the fight in the game. In three of them a boxer has fallen.
L.push('  <rect class="art-panel rise" x="8" y="14" width="80" height="72" rx="9" />')
const S = 0.31
const small = (side, x, y, cls, fall) => {
  // side -1: the left boxer, 1: the right one, its mirror image; x, y: where its feet stand.
  const m = (dx, dy) => `${n(x + side * dx * S)} ${n(y + dy * S)}`
  const lie = (dx, dy) => `${n(x + side * (dy * -0.8 * S - 5.3))} ${n(y - 0.8 + dx * 0.2 * S)}`
  const p = fall ? lie : m
  const body = `M${p(4.5, -30.5)}L${p(0, -17)}M${p(0, -17)}L${p(9, 0)}M${p(0, -17)}L${p(-8, 0)}`
  const arm = fall ? '' : `M${p(4, -29.5)}L${p(-6, -25)}`
  const [hx, hy] = p(fall ? 2.5 : -2.5, fall ? -43 : -41.5).split(' ')
  return [`    <path class="${cls === 'a' ? 'art-accent-line' : 'art-flow'}" d="${body}${arm}" style="stroke-width: 1.9" />`,
    `    <circle class="${cls === 'a' ? 'art-accent' : 'art-ink-strong'}" cx="${hx}" cy="${hy}" r="2.1" />`]
}
let k = 0
for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++, k++) {
  const x = 23 + c * 25, y = 34 + r * 22
  const fallen = { 2: 1, 4: -1, 6: 1 }[k] ?? 0
  L.push(`  <g class="pop" style="--at: ${150 + k * 55}ms">`)
  for (const side of [-1, 1]) L.push(...small(side, x + side * 5, y, fallen === side ? 'a' : 'i', fallen === side))
  L.push('  </g>')
}
// All of them teach one network.
L.push('  <path class="art-flow draw" d="M94 50h12" pathLength="1" style="--at: 760ms; --dur: 200ms" />')
L.push('  <path class="art-flow pop" d="m102 46 4 4-4 4" style="--at: 900ms" />')
L.push('  <path class="art-pulse" d="M94 50h12" pathLength="100" />')
const layers = [[120, [30, 50, 70]], [146, [22, 41, 59, 78]], [172, [38, 62]]]
const lines = [0, 1].map((i) => layers[i][1].flatMap((a) => layers[i + 1][1].map((b) => `M${layers[i][0]} ${a}L${layers[i + 1][0]} ${b}`)).join(''))
L.push(`  <path class="art-line fade" d="${lines[0]}" style="--at: 960ms; --dur: 300ms; stroke-width: 1" />`)
L.push(`  <path class="art-line fade" d="${lines[1]}" style="--at: 1120ms; --dur: 300ms; stroke-width: 1" />`)
L.push('  <path class="art-pulse" d="M120 50 146 41" pathLength="100" style="--pulse-at: 0.35s" />')
L.push('  <path class="art-pulse" d="M146 41 172 62" pathLength="100" style="--pulse-at: 0.7s" />')
layers.forEach(([x, ys], i) => ys.forEach((y, j) => L.push(`  <circle class="${i === 2 ? 'art-accent' : 'art-chip'} pop" cx="${x}" cy="${y}" r="5.5" style="--at: ${920 + i * 160 + j * 30}ms" />`)))
L.push('  <path class="art-flow draw" d="M184 50h12" pathLength="1" style="--at: 1380ms; --dur: 200ms" />')
L.push('  <path class="art-flow pop" d="m192 46 4 4-4 4" style="--at: 1520ms" />')
L.push('  <path class="art-pulse" d="M184 50h12" pathLength="100" style="--pulse-at: 1.05s" />')
// The game in a browser: the left boxer's punch lands.
L.push('  <g class="rise" style="--at: 1500ms">')
L.push('    <rect class="art-panel" x="204" y="12" width="108" height="76" rx="6" />')
L.push('    <path class="art-line" d="M204 23h108" />')
L.push('  </g>')
;[210.5, 216, 221.5].forEach((x, i) => L.push(`  <circle class="art-ink pop" cx="${x}" cy="17.5" r="1.6" style="--at: ${1620 + i * 40}ms" />`))
L.push('  <path class="art-line fade" d="M212 81h92" style="--at: 1660ms" />')
L.push('  <g class="fade" style="--at: 1720ms">')
L.push('    <path class="art-flow" d="M282.5 47.5 286 61M286 61l-6 17M286 61l9 17" style="stroke-width: 5.5" />')
L.push('    <path class="art-flow" d="m281.5 48.5-7 6 1-8" style="stroke-width: 4" />')
L.push('    <circle class="art-ink-strong" cx="282" cy="37" r="6" />')
L.push('  </g>')
L.push('  <g class="fade" style="--at: 1720ms">')
L.push('    <path class="art-accent-line" d="M240.5 47.5 236 61M236 61l-9 17M236 61l8 17" style="stroke-width: 5.5" />')
L.push('    <path class="art-accent-line" d="m240 48.5 6.5 5 2-7.5" style="stroke-width: 4" />')
L.push('    <circle class="art-accent" cx="243.5" cy="36.5" r="6" />')
L.push('  </g>')
L.push('  <path class="art-accent-line draw" d="M241 47.5 270 39.5" pathLength="1" style="--at: 1980ms; --dur: 160ms; stroke-width: 4.5" />')
L.push('  <circle class="art-accent pop" cx="271.5" cy="39" r="4" style="--at: 2080ms" />')
L.push('  <circle class="art-ripple" cx="274" cy="38" r="5" />')
L.push('  <path class="art-accent-line pop" d="M268.5 30.5l-2.5-4M274.5 28.5v-3.5M262.5 34.5l-4.5-1.5" style="--at: 2160ms; stroke-width: 1.6" />')
L.push('</svg>')
fs.writeFileSync('partials/art/body-physics.svg', L.join('\n') + '\n')
console.log(L.length, 'lines', fs.statSync('partials/art/body-physics.svg').size, 'bytes')
