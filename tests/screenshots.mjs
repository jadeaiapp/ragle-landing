// Responsive ekran görüntüsü scripti — npm run shots [-- --url=https://...]
import { chromium } from 'playwright'
import { mkdirSync, rmSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startServer } from './lib/serve.mjs'

const OUT = resolve(fileURLToPath(import.meta.url), '../../screenshots')
const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=').slice(1).join('=')

const WIDTHS = [360, 390, 430, 768, 1024, 1440, 1920]

const externalUrl = arg('url')
let server = null
let url = externalUrl

if (!url) {
  const s = await startServer(4337)
  server = s.server
  url = s.url
}

rmSync(OUT, { recursive: true, force: true })
mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch()
const results = []

for (const w of WIDTHS) {
  const ctx = await browser.newContext({
    viewport: { width: w, height: w < 700 ? 780 : 900 },
    deviceScaleFactor: w < 700 ? 2 : 1,
    locale: 'tr-TR',
    timezoneId: 'Europe/Istanbul',
    isMobile: w < 700,
    hasTouch: w < 700,
  })
  const page = await ctx.newPage()
  await page.goto(url, { waitUntil: 'networkidle' })
  await page.waitForTimeout(700)

  // İlk ekran
  await page.screenshot({ path: resolve(OUT, `${w}-01-hero.png`) })

  // Yatay taşma kontrolü
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )

  // Tüm sayfa
  await page.evaluate(async () => {
    await new Promise((ok) => {
      let y = 0
      const step = () => {
        y += window.innerHeight * 0.85
        window.scrollTo(0, y)
        if (y < document.body.scrollHeight) requestAnimationFrame(step)
        else ok()
      }
      step()
    })
  })
  await page.waitForTimeout(900)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(400)
  await page.screenshot({ path: resolve(OUT, `${w}-02-tam.png`), fullPage: true })

  // Bölüm kareleri (yalnızca iki referans genişlikte)
  if (w === 390 || w === 1440) {
    for (const [id, name] of [
      ['ihtiyac', 'ihtiyac'],
      ['uygulamalar', 'uygulamalar'],
      ['cekis', 'cekis'],
      ['yorumlar', 'yorumlar'],
      ['fiyat-talebi', 'form'],
      ['iletisim', 'iletisim'],
    ]) {
      const el = page.locator(`#${id}`)
      await el.scrollIntoViewIfNeeded()
      await page.waitForTimeout(500)
      await page.screenshot({ path: resolve(OUT, `${w}-03-${name}.png`) })
    }
  }

  results.push({ w, overflow })
  console.log(`✓ ${w}px  yatay taşma: ${overflow}px`)
  await ctx.close()
}

await browser.close()
server?.close()

const bad = results.filter((r) => r.overflow > 0)
console.log(`\nEkran görüntüleri: ${OUT}`)
if (bad.length) {
  console.error(`✗ Yatay taşma tespit edildi: ${bad.map((b) => `${b.w}px (+${b.overflow})`).join(', ')}`)
  process.exit(1)
}
console.log('✓ Hiçbir genişlikte yatay taşma yok')
