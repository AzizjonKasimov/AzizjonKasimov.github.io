// Opens every built page (docs/) in headless Chrome or Edge at phone, tablet, and desktop widths
// and fails when something sticks out sideways or is hard to read on a phone. Read-only: it never
// changes files.
//
//   node tools/check-layout.mjs                      after `vite build`; `npm run build` runs both
//   node tools/check-layout.mjs ru/ solar-mlops      only the pages with one of these in their path
//
// Rules checked on every page in every language, with the language menu and every fold open, at
// 320px (the narrowest phone screen that web accessibility rules require) and wider phone widths,
// tablet and desktop widths, and both sides of every width breakpoint in the stylesheet:
// - the page never scrolls sideways, and nothing reaches past the left or right screen edge,
//   unless a box around it clips or scrolls it;
// - no text sticks out of its box, such as a long word poking out of a card or a button, touches
//   the edge of a box with a border or a tint, or runs under a dot or line drawn beside it;
// - the header stays on one row: the menu does not wrap to a second line.
// Then, on one phone screen with the folds closed, as a visitor first sees the page, that it is
// comfortable to read (src/phone.css says why):
// - the homepage is short enough to scroll through, and a project's card is small;
// - it is clear where things end: neighbouring sections have different backgrounds, a card has an
//   edge on every side and space to the next one, and a case study's parts have a line between them;
// - no text is tiny, and no paragraph is squeezed into a narrow column.
// These are checked with reduced motion, so every chart and drawing is in its final place. Then
// every page is scrolled from top to bottom with motion on, at a phone and a desktop width:
// - the page never scrolls sideways while things move in;
// - every animation has played or is playing by the end, so nothing is left hidden because it
//   never counted as scrolled into view (see src/motion.css);
// - each figure's Replay button plays its story again after the story has ended.
//
// Text is measured in Arial (Windows) or Liberation Sans (Linux) and Courier New or Liberation
// Mono, because each pair has identical letter widths, so this PC and the GitHub build get the
// same result. They are about as wide as the phone fonts (Roboto, SF Mono) and a little wider
// than Segoe UI and Consolas on Windows, which leaves room for real phones.

import { existsSync } from 'node:fs'
import { availableParallelism } from 'node:os'
import { resolve } from 'node:path'
import { chromium } from 'playwright-core'
import { preview } from 'vite'
import { locales, localizedFile, pages, urlPath } from '../site.mjs'

const root = resolve(import.meta.dirname, '..')
const docs = resolve(root, 'docs')
const minWidth = 320
const maxWidth = 1440
// Common screens: small and large phones, tablets, laptops, and desktops.
const deviceWidths = [320, 360, 375, 390, 412, 430, 600, 768, 820, 1024, 1280, 1440]
// A phone in the hand: a Galaxy S25 Ultra's 384px, and the height Chrome leaves for the page while
// its address bar shows. As one column of the desktop page, the homepage was 18 to 23 of these screens
// long, by language. Since December 2026 it is 8 to 9, and visitors who only skim reach the end.
const phoneScreen = { width: 384, height: 740 }
const phoneLimits = { homeScreens: 10, cardHeight: 480, cardGap: 12, smallestText: 13, smallestLabel: 12, paragraphWidth: 0.8 }
const testFonts = `:root, :root:lang(ko) {
  --font-sans: Arial, "Liberation Sans", sans-serif !important;
  --font-mono: "Courier New", "Liberation Mono", monospace !important;
}`

const wanted = process.argv.slice(2)
const files = [...locales.flatMap(({ code }) => pages.map((page) => localizedFile(code, page))), '404.html'].filter(
  (file) => !wanted.length || wanted.some((part) => urlPath(file).includes(part)),
)
if (!files.length) {
  console.error(`No page has ${wanted.join(' or ')} in its path.`)
  process.exit(2)
}
const missing = files.filter((file) => !existsSync(resolve(docs, file)))
if (missing.length) {
  console.error(`Missing built pages: ${missing.join(', ')}. Run vite build first.`)
  process.exit(2)
}

// Runs in the page: whether the test fonts are installed. A missing font falls back to the last
// one in the list, which has different letter widths.
function testFontsInstalled() {
  const context = document.createElement('canvas').getContext('2d')
  const width = (font) => {
    context.font = `16px ${font}`
    return context.measureText('Experience Erfahrung Опыт 0123').width
  }
  const sans = width('Arial, "Liberation Sans", monospace') !== width('monospace')
  const mono = width('"Courier New", "Liberation Mono", serif') !== width('serif')
  return sans && mono
}

// Runs in the page: lists the widths just below, at, and above every width breakpoint.
function breakpointWidths() {
  const widths = []
  const visit = (rules) => {
    for (const rule of rules) {
      if (rule.media && /width/.test(rule.media.mediaText)) {
        for (const [, value, unit] of rule.media.mediaText.matchAll(/(\d+(?:\.\d+)?)(px|r?em)/g)) {
          const px = Math.floor(unit === 'px' ? Number(value) : Number(value) * 16)
          widths.push(px - 1, px, px + 1)
        }
      }
      if (rule.cssRules) visit(rule.cssRules)
    }
  }
  for (const sheet of document.styleSheets) visit(sheet.cssRules)
  return widths
}

// Runs in the page at one width: returns a description of each problem found.
function findProblems() {
  const screen = document.documentElement.clientWidth
  const problems = []
  const describe = (el) => {
    const name = el.tagName.toLowerCase() + (el.id ? `#${el.id}` : '') + [...el.classList].map((c) => `.${c}`).join('')
    const text = el.textContent.trim().replace(/\s+/g, ' ')
    return text ? `${name} "${text.length > 40 ? `${text.slice(0, 40)}…` : text}"` : name
  }
  const clips = (el) => getComputedStyle(el).overflowX !== 'visible'
  // The part of an element that is not cut off by a box around it. The page itself (html and
  // body) does not count, so overflow hidden there cannot hide content that runs off the screen.
  const visibleSpan = (el, rect) => {
    let { left, right } = rect
    for (let box = el.parentElement; box && box !== document.body; box = box.parentElement) {
      if (!clips(box)) continue
      const clip = box.getBoundingClientRect()
      left = Math.max(left, clip.left)
      right = Math.min(right, clip.right)
    }
    return { left, right }
  }

  const pageWidth = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)
  if (pageWidth > screen) problems.push(`the page scrolls sideways: it is ${pageWidth}px wide`)

  // Only the outermost element that runs off the screen is reported, not everything inside it.
  const reported = new Set()
  for (const el of document.body.querySelectorAll('*')) {
    if (el.parentElement && reported.has(el.parentElement)) {
      reported.add(el)
      continue
    }
    const rect = el.getBoundingClientRect()
    if (!rect.width || getComputedStyle(el).visibility === 'hidden') continue
    const { left, right } = visibleSpan(el, rect)
    if (right <= left) continue
    if (right > screen + 0.5 || left < -0.5) {
      reported.add(el)
      const side = right > screen + 0.5 ? `${Math.ceil(right - screen)}px past the right edge` : `${Math.ceil(-left)}px past the left edge`
      problems.push(`${describe(el)} reaches ${side}`)
    }
  }

  // Text is checked against its nearest box (a block, flex, or grid item, a button, or a tag), and
  // against the nearest box with an edge that shows: a border or a tint. Letters need some air there.
  const air = 4
  const painted = (color) => !/[,/] 0\)$/.test(color)
  const edgesOf = (el, pseudo) => {
    const style = getComputedStyle(el, pseudo)
    const tinted = painted(style.backgroundColor) || style.backgroundImage !== 'none'
    const border = (side) => parseFloat(style[`border${side}Width`]) > 0 && painted(style[`border${side}Color`])
    return { left: tinted || border('Left'), right: tinted || border('Right') }
  }
  const edgeCache = new Map()
  const boxWithEdge = (el, side) => {
    for (let box = el; box && box !== document.body; box = box.parentElement) {
      if (!edgeCache.has(box)) edgeCache.set(box, getComputedStyle(box).display === 'inline' ? {} : edgesOf(box))
      if (edgeCache.get(box)[side]) return box
    }
    return null
  }
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const range = document.createRange()
  const seen = new Set()
  const lines = []
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (!node.data.trim() || node.parentElement.closest('svg, script, style, template')) continue
    let box = node.parentElement
    while (box.parentElement && ['inline', 'contents'].includes(getComputedStyle(box).display)) box = box.parentElement
    if (seen.has(box) || clips(box)) continue
    const boxRect = box.getBoundingClientRect()
    range.selectNodeContents(node)
    for (const line of range.getClientRects()) {
      if (!line.width) continue
      lines.push({ node, line })
      const outside = Math.max(line.right - boxRect.right, boxRect.left - line.left)
      if (outside > 1) {
        seen.add(box)
        problems.push(`text in ${describe(box)} sticks out of its box by ${Math.ceil(outside)}px`)
        break
      }
      const [left, right] = [boxWithEdge(box, 'left'), boxWithEdge(box, 'right')]
      const gap = Math.min(
        left ? line.left - left.getBoundingClientRect().left : Infinity,
        right ? right.getBoundingClientRect().right - line.right : Infinity,
      )
      if (gap < air) {
        seen.add(box)
        problems.push(`text in ${describe(box)} touches the edge of its box: ${Math.max(0, Math.floor(gap))}px away, needs ${air}px`)
        break
      }
    }
  }

  // List items draw a dot, a number, or a line beside their text (::before and ::after).
  for (const item of document.querySelectorAll('main li')) {
    if (getComputedStyle(item).position === 'static' || !item.getClientRects().length) continue
    for (const pseudo of ['::before', '::after']) {
      const style = getComputedStyle(item, pseudo)
      const edges = edgesOf(item, pseudo)
      if (style.content === 'none' || style.position !== 'absolute' || !(edges.left || edges.right)) continue
      const box = item.getBoundingClientRect()
      const left = box.left + item.clientLeft + parseFloat(style.left)
      const top = box.top + item.clientTop + parseFloat(style.top)
      const covers = ({ line }) =>
        Math.min(line.right, left + parseFloat(style.width)) - Math.max(line.left, left) > 1 &&
        Math.min(line.bottom, top + parseFloat(style.height)) - Math.max(line.top, top) > 1
      const under = lines.find((text) => item.contains(text.node) && covers(text))
      if (under) problems.push(`"${under.node.data.trim().slice(0, 40)}" in ${describe(item)} runs under the item's ${pseudo} mark`)
    }
  }

  // One row: every visible header item overlaps every other one vertically.
  const items = [...document.querySelectorAll('.site-header .brand, .site-header .site-nav li, .site-header .lang-toggle')]
    .map((el) => el.getBoundingClientRect())
    .filter((rect) => rect.width)
  if (items.length && Math.max(...items.map((r) => r.top)) >= Math.min(...items.map((r) => r.bottom))) {
    problems.push('the header does not fit on one row: the menu wraps to a second line')
  }
  return problems
}

// Runs in the page on one phone screen, with its folds closed: returns a description of each thing
// that makes the page tiring to read there.
function findReadingProblems({ screen, limits, isHome }) {
  const problems = []
  const start = (el) => `"${el.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)}…"`
  const screens = document.documentElement.scrollHeight / screen.height
  if (isHome && screens > limits.homeScreens) {
    problems.push(`the homepage is ${screens.toFixed(1)} phone screens long, more than ${limits.homeScreens}: fold detail away (.fold) or leave it to a case study`)
  }
  for (const card of document.querySelectorAll('.card-link')) {
    const height = Math.round(card.getBoundingClientRect().height)
    if (height > limits.cardHeight) problems.push(`the card ${start(card.querySelector('h3'))} is ${height}px tall, more than ${limits.cardHeight}px: leave detail to its case study (.wide-only)`)
  }
  // Where things end. A section of the homepage has another background than the one above it.
  const shows = (color) => !/[,/] 0\)$/.test(color)
  const sections = [...document.querySelectorAll('main > section')]
  for (const [i, section] of sections.entries()) {
    const [above, own] = [sections[i - 1] ?? document.body, section].map((el) => getComputedStyle(el).backgroundColor)
    if (i && above === own) problems.push(`the section ${start(section.querySelector('h1, h2'))} has the same background as the one above it, so nothing shows where it starts`)
  }
  // A card has an edge on every side, and space to the next one.
  for (const card of document.querySelectorAll('.stats, .card-link, .fold-box, .role-item, .section > .skills, .cred-grid, .contact-box')) {
    const style = getComputedStyle(card)
    const bare = ['Top', 'Right', 'Bottom', 'Left'].filter((side) => !parseFloat(style[`border${side}Width`]) || !shows(style[`border${side}Color`]))
    if (bare.length) problems.push(`the card ${start(card)} has no edge (${bare.join(', ').toLowerCase()})`)
    const next = card.nextElementSibling
    const gap = next ? next.getBoundingClientRect().top - card.getBoundingClientRect().bottom : Infinity
    if (gap < limits.cardGap) problems.push(`the card ${start(card)} is only ${Math.round(gap)}px above the next one, needs ${limits.cardGap}px`)
  }
  // Each part of a case study starts under a line across the page.
  for (const heading of document.querySelectorAll('.prose > h2')) {
    const style = getComputedStyle(heading)
    if (heading.previousElementSibling && (!parseFloat(style.borderTopWidth) || !shows(style.borderTopColor))) problems.push(`nothing separates the part ${start(heading)} from the one above it`)
  }
  // Text in a drawing (SVG) scales with it, and chart bars hide their numbers here (font-size: 0).
  const sizes = new Map()
  const walker = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const el = walker.currentNode.parentElement
    if (!walker.currentNode.data.trim() || el.closest('svg, .visually-hidden') || !el.checkVisibility()) continue
    const size = parseFloat(getComputedStyle(el).fontSize)
    const smallest = el.closest('figure') ? limits.smallestLabel : limits.smallestText
    if (size && size < smallest && !sizes.has(el.className)) sizes.set(el.className, `${start(el)} is ${size}px, smaller than ${smallest}px`)
  }
  problems.push(...sizes.values())
  // Korean and Chinese say as much in half as many characters.
  const long = /^(?:ko|zh)/.test(document.documentElement.lang) ? 50 : 100
  for (const paragraph of document.querySelectorAll('main p')) {
    if (paragraph.closest('figure') || !paragraph.checkVisibility() || paragraph.textContent.trim().length < long) continue
    const share = paragraph.getBoundingClientRect().width / screen.width
    if (share < limits.paragraphWidth) problems.push(`the paragraph ${start(paragraph)} gets only ${Math.round(share * 100)}% of the screen's width`)
  }
  return problems
}

// Runs in the page with motion on: scrolls down half a screen at a time, then returns a
// description of each problem found.
async function scrollThrough() {
  const frames = (count) =>
    new Promise((done) => {
      const next = () => (count-- ? requestAnimationFrame(next) : done())
      next()
    })
  if (!document.documentElement.classList.contains('motion')) return ['the motion script did not start']
  const problems = []
  const screen = document.documentElement.clientWidth
  const bottom = () => document.documentElement.scrollHeight - innerHeight
  for (let y = 0; ; y = Math.min(y + innerHeight / 2, bottom())) {
    scrollTo({ top: y, behavior: 'instant' })
    // Time for the script to see what came into view, and for its animations to start.
    await frames(3)
    const pageWidth = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth)
    if (pageWidth > screen && !problems.length) {
      problems.push(`the page scrolls sideways while things move in, ${Math.round(scrollY)}px down: it is ${pageWidth}px wide`)
    }
    if (y >= bottom()) break
  }
  // A paused animation is still waiting for its item to come into view, so what it shows stays hidden.
  const waiting = document.getAnimations().filter((animation) => animation.playState === 'paused')
  for (const animation of waiting.slice(0, 5)) {
    const { target, pseudoElement } = animation.effect
    const name = target.tagName.toLowerCase() + [...target.classList].map((c) => `.${c}`).join('') + (pseudoElement ?? '')
    problems.push(`${name} never plays its "${animation.animationName}" animation: it never counted as scrolled into view`)
  }
  if (waiting.length > 5) problems.push(`and ${waiting.length - 5} more animations never play`)
  // Replay: end each figure's story, as if the visitor watched it, then press the button.
  for (const button of document.querySelectorAll('.replay')) {
    const figure = button.closest('figure')
    const title = figure.querySelector('.viz-title')?.textContent.trim()
    if (button.hidden) {
      problems.push(`the Replay button in "${title}" stays hidden`)
      continue
    }
    for (const animation of figure.getAnimations({ subtree: true })) {
      try {
        animation.finish()
      } catch {
        // An endless animation cannot finish, and it is still playing anyway.
      }
    }
    await frames(1)
    button.click()
    await frames(2)
    if (!figure.getAnimations({ subtree: true }).some((animation) => animation.playState === 'running')) {
      problems.push(`the Replay button in "${title}" does not play the story again once it has ended`)
    }
  }
  return problems
}

// Chrome is installed on GitHub's build servers, and Edge on every Windows PC. The checks wait for a
// number of frames, never for a length of time, so the browser draws them as fast as it can instead
// of 60 a second.
async function launchBrowser() {
  const args = ['--disable-frame-rate-limit', '--disable-gpu-vsync']
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, args })
    } catch {
      // Not installed; try the next one.
    }
  }
  console.error('The layout check needs Google Chrome or Microsoft Edge.')
  process.exit(2)
}

const browser = await launchBrowser()
const device = { isMobile: true, hasTouch: true, deviceScaleFactor: 2, locale: 'en-US' }
// The layout is measured with reduced motion, so nothing is still moving into place.
const context = await browser.newContext({ ...device, reducedMotion: 'reduce' })
const moving = await browser.newContext({ ...device, reducedMotion: 'no-preference' })
const motionWidths = [375, 1280]
const probe = await context.newPage()
if (!(await probe.evaluate(testFontsInstalled))) {
  console.error(
    'The layout check needs Arial and Courier New, or on Linux Liberation Sans and Liberation Mono (fonts-liberation).',
  )
  await browser.close()
  process.exit(2)
}
await probe.close()
const server = await preview({ root, logLevel: 'silent', preview: { port: 4180, open: false } })
const origin = new URL(server.resolvedUrls.local[0]).origin
for (const browserContext of [context, moving]) {
  // Stay offline: no Google Analytics hits or other outside requests from the check.
  await browserContext.route((url) => url.origin !== origin, (route) => route.abort())
  await browserContext.addInitScript((css) => {
    document.addEventListener('DOMContentLoaded', () => {
      const style = document.createElement('style')
      style.textContent = css
      document.head.append(style)
    })
  }, testFonts)
}

let failures = 0
let layouts = 0
async function checkPage(file) {
  const page = await context.newPage()
  await page.setViewportSize({ width: minWidth, height: 800 })
  await page.goto(`${origin}${urlPath(file)}`)
  // Load lazy images now, so every image has its real size.
  await page.evaluate(async () => {
    const images = [...document.images]
    for (const image of images) image.loading = 'eager'
    await Promise.all(images.map((image) => image.decode().catch(() => {})))
    await document.fonts.ready
  })
  const found = []
  await page.setViewportSize(phoneScreen)
  const tiring = await page.evaluate(findReadingProblems, { screen: phoneScreen, limits: phoneLimits, isHome: file.endsWith('index.html') && !file.includes('work/') })
  if (tiring.length) found.push(`  reading on a phone: ${tiring.join('\n         ')}`)
  await page.setViewportSize({ width: minWidth, height: 800 })
  await page.evaluate(() => {
    for (const details of document.querySelectorAll('.lang-menu, .fold')) details.open = true
  })
  const widths = [...new Set([...deviceWidths, ...(await page.evaluate(breakpointWidths))])]
    .filter((width) => width >= minWidth && width <= maxWidth)
    .sort((a, b) => a - b)
  for (const width of widths) {
    await page.setViewportSize({ width, height: 800 })
    const problems = await page.evaluate(findProblems)
    layouts++
    if (problems.length) found.push(`  ${width}px: ${problems.join('\n         ')}`)
  }
  await page.close()
  failures += found.length
  console.log(`${found.length ? 'FAIL' : 'ok  '}  ${urlPath(file)} at ${widths.length} widths, ${widths[0]}–${widths.at(-1)}px`)
  for (const line of found) console.log(line)
}

async function checkMotion(file) {
  const found = []
  for (const width of motionWidths) {
    const page = await moving.newPage()
    await page.setViewportSize({ width, height: 800 })
    await page.goto(`${origin}${urlPath(file)}`)
    const problems = await page.evaluate(scrollThrough)
    await page.close()
    if (problems.length) found.push(`  ${width}px: ${problems.join('\n         ')}`)
  }
  failures += found.length
  console.log(`${found.length ? 'FAIL' : 'ok  '}  ${urlPath(file)} with motion at ${motionWidths.join(' and ')}px`)
  for (const line of found) console.log(line)
}

try {
  // Several pages at a time keep the check fast; two processors stay free for everything else.
  const queue = [...files]
  await Promise.all(Array.from({ length: Math.min(8, Math.max(4, availableParallelism() - 2)) }, async () => {
    while (queue.length) {
      const file = queue.shift()
      await checkPage(file)
      await checkMotion(file)
    }
  }))
} finally {
  await browser.close()
  await server.close()
}

console.log(
  failures
    ? `\n${failures} page width(s) have layout, reading, or motion problems. Fix the CSS or the text; do not skip the check.`
    : `\nAll ${files.length} pages fit on screens from ${minWidth}px up (${layouts} layouts checked), read well on a phone, and play their animations without pushing the page sideways.`,
)
process.exit(failures ? 1 : 0)
