// Retakes the three phone screenshots of the Sorted case study from the app's public web demo
// (https://azizjonkasimov.github.io/expenses-demo/), which shows sample data only: the review list, the
// Telegram preview, and the charts. Each PNG is 1080x2290, the shape the gallery expects, without the
// demo's own bar on top. It takes about 20 seconds, and reads the live page without counting as a visit.
//
//   node tools/demo-screenshots.mjs <folder for the PNGs>
//
// Then make the web images: .\tools\web-images.ps1 -Kind screenshot -Source <folder>\review.png
// -Name expenses-review, and the same for telegram.png and charts.png.
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const out = process.argv[2]
if (!out) {
  console.error('Say where to put the PNGs: node tools/demo-screenshots.mjs <folder>')
  process.exit(1)
}
fs.mkdirSync(out, { recursive: true })

const bar = 28 // the demo's own bar on top, in CSS pixels
const [width, height, scale] = [390, 827, 1080 / 390]
const messageGone = 5200 // a message covers the bottom of the screen for about five seconds

async function launch() {
  for (const channel of ['msedge', 'chrome']) {
    try {
      return await chromium.launch({ channel, headless: true })
    } catch {
      // Try the next browser.
    }
  }
  throw new Error('No Microsoft Edge or Google Chrome found.')
}

const browser = await launch()
try {
  const context = await browser.newContext({ viewport: { width, height: height + bar + 1 }, deviceScaleFactor: scale, isMobile: true, hasTouch: true })
  const page = await context.newPage()
  page.setDefaultTimeout(8000)
  await page.route(/goatcounter|google-analytics|googletagmanager/, (route) => route.abort())
  await page.goto('https://azizjonkasimov.github.io/expenses-demo/', { waitUntil: 'load', timeout: 45000 })
  const button = (name) => page.getByRole('button', { name, exact: true })
  const shoot = async (name) => {
    await page.waitForTimeout(700)
    await page.screenshot({ path: path.join(out, `${name}.png`), clip: { x: 0, y: bar, width, height } })
    console.log(`Wrote ${path.join(out, `${name}.png`)}`)
  }
  // Scrolls the list so that the text starting like this stands `above` pixels under the fixed top.
  const scrollTo = (text, above) =>
    page.evaluate(
      ([text, above]) => {
        const list = document.querySelector('.scroll')
        const found = [...list.querySelectorAll('*')].find((e) => e.childElementCount === 0 && e.textContent.trim().startsWith(text))
        list.scrollTop += found.getBoundingClientRect().top - list.getBoundingClientRect().top - above
      },
      [text, above],
    )

  await button('Import Excel').tap()
  await page.getByText('Pending review').waitFor()
  await page.waitForTimeout(messageGone)
  await scrollTo('COUPANG(COUPAY)_KICC — Organic', 34)
  await shoot('review')

  // Marks every row. Three are shared and one is hers, so that the message ends with what she owes.
  for (let marked = true; marked; ) {
    marked = await page.evaluate(() => {
      const waiting = [...document.querySelectorAll('.scroll *')].filter(
        (e) => /card/.test(e.className) && e.querySelector('button') && [...e.querySelectorAll('*')].some((x) => x.childElementCount === 0 && x.textContent.trim() === 'Unmarked'),
      )
      const card = waiting.find((c) => !waiting.some((other) => other !== c && c.contains(other)))
      if (!card) return false
      const buttons = [...card.querySelectorAll('button')]
      const wanted = [/Olive Young/.test(card.innerText) && 'She Pays', /Organic bananas|Netflix|Daiso/.test(card.innerText) && 'Half', 'I Pay Full', 'Confirm', 'Skip']
      const choice = wanted.map((name) => name && buttons.find((b) => b.textContent.trim() === name)).find(Boolean)
      choice.scrollIntoView({ block: 'center' })
      choice.click()
      return true
    })
    await page.waitForTimeout(120)
  }
  await button('Finish').tap()
  await page.getByText('Telegram preview').waitFor()
  await shoot('telegram')

  await button('OK').tap()
  await page.getByText('Charts', { exact: true }).last().tap()
  await page.waitForTimeout(messageGone)
  await scrollTo('Outgoing by category', 60)
  await shoot('charts')
} finally {
  await browser.close()
}
