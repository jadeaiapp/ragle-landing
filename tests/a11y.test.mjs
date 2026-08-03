/**
 * ERİŞİLEBİLİRLİK TESTİ
 * WCAG AA kontrast, form etiketleri, başlık hiyerarşisi, yer imleri,
 * görsel alternatif metinleri, benzersiz id'ler, canlı bölgeler.
 */
import { chromium } from 'playwright'
import { describe, ok, eq, summary } from './lib/assert.mjs'
import { startServer } from './lib/serve.mjs'

const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=').slice(1).join('=')
const external = arg('url')

let server = null
let URL_ = external
if (!URL_) {
  const s = await startServer(4343)
  server = s.server
  URL_ = s.url
}
console.log(`\nTest hedefi: ${URL_}`)

const browser = await chromium.launch()
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: 'tr-TR' })
const page = await ctx.newPage()
await page.goto(URL_, { waitUntil: 'networkidle' })
// tüm gizli bölümleri aç (öneri paneli, tamamlanma CTA'sı, SSS)
await page.evaluate(() => {
  document.querySelectorAll('details').forEach((d) => (d.open = true))
  document.querySelectorAll('[hidden]').forEach((el) => el.removeAttribute('hidden'))
})
await page.waitForTimeout(400)

/* ---------------------------------------------------------------- */
describe('1. Belge yapısı')

eq(await page.getAttribute('html', 'lang'), 'tr', 'html lang="tr"')
eq(await page.locator('h1').count(), 1, 'Sayfada tek bir h1 var')
eq(await page.getByRole('main').count(), 1, 'Tek bir main yer imi')
eq(await page.getByRole('banner').count(), 1, 'Tek bir banner yer imi')
eq(await page.getByRole('contentinfo').count(), 1, 'Tek bir contentinfo yer imi')
ok((await page.getByRole('navigation').count()) >= 1, 'En az bir navigation yer imi')

const headings = await page.$$eval('h1,h2,h3,h4,h5,h6', (els) =>
  els.map((e) => ({ level: Number(e.tagName[1]), text: e.textContent.trim().slice(0, 40) })),
)
const skips = []
for (let i = 1; i < headings.length; i++) {
  if (headings[i].level - headings[i - 1].level > 1) skips.push(`${headings[i - 1].text} → ${headings[i].text}`)
}
ok(skips.length === 0, `Başlık seviyeleri atlanmıyor (${headings.length} başlık)`, skips.join(' | '))

const dupIds = await page.evaluate(() => {
  const seen = new Set()
  const dup = []
  document.querySelectorAll('[id]').forEach((e) => {
    if (seen.has(e.id)) dup.push(e.id)
    seen.add(e.id)
  })
  return dup
})
ok(dupIds.length === 0, 'Tüm id değerleri benzersiz', dupIds.join(', '))

/* ---------------------------------------------------------------- */
describe('2. Form erişilebilirliği')

const unlabeled = await page.$$eval('input, select, textarea', (els) =>
  els
    .filter((e) => e.type !== 'hidden')
    .filter((e) => {
      if (e.getAttribute('aria-label')) return false
      if (e.getAttribute('aria-labelledby')) return false
      if (e.id && document.querySelector(`label[for="${CSS.escape(e.id)}"]`)) return false
      if (e.closest('label')) return false
      return true
    })
    .map((e) => `${e.tagName}[name=${e.name || '?'}]`),
)
ok(unlabeled.length === 0, 'Tüm form alanlarının erişilebilir adı var', unlabeled.join(', '))

const noLegend = await page.$$eval('fieldset', (els) =>
  els.filter((f) => !f.querySelector(':scope > legend')).length,
)
eq(noLegend, 0, 'Her fieldset bir legend içeriyor')

const namelessBtn = await page.$$eval('button, a', (els) =>
  els
    .filter((e) => e.offsetParent !== null)
    .filter((e) => !(e.textContent || '').trim() && !e.getAttribute('aria-label') && !e.getAttribute('title'))
    .map((e) => e.tagName + '.' + (e.className || '').toString().slice(0, 24)),
)
ok(namelessBtn.length === 0, 'Tüm düğme/bağlantıların erişilebilir adı var', namelessBtn.join(', '))

ok((await page.locator('[aria-live]').count()) >= 2, 'Canlı bölgeler tanımlı (form + etkileşim durumu)')
ok(
  await page.locator('#lab-status[role="status"]').count(),
  'İmza etkileşimin durumu role="status" ile bildiriliyor',
)

// Hata mesajları alanla ilişkili
const describedOk = await page.$$eval('#fiyat-formu [aria-describedby]', (els) =>
  els.every((e) =>
    e
      .getAttribute('aria-describedby')
      .split(/\s+/)
      .every((id) => document.getElementById(id)),
  ),
)
ok(describedOk, 'aria-describedby hedefleri mevcut')

/* ---------------------------------------------------------------- */
describe('3. Görseller ve SVG')

const badSvg = await page.$$eval('svg', (els) =>
  els
    .filter((s) => {
      // Kendisi ya da bir üst öğesi aria-hidden ise erişilebilirlik ağacında değildir
      const hidden = Boolean(s.closest('[aria-hidden="true"]'))
      const labelled =
        s.getAttribute('role') === 'img' &&
        (s.getAttribute('aria-label') || s.getAttribute('aria-labelledby') || s.querySelector('title'))
      return !hidden && !labelled
    })
    .map((s) => (s.getAttribute('class') || 'svg').slice(0, 30)),
)
ok(badSvg.length === 0, 'Her SVG ya aria-hidden ya da erişilebilir adlı', badSvg.join(', '))

const noAlt = await page.$$eval('img', (els) => els.filter((i) => i.getAttribute('alt') === null).length)
eq(noAlt, 0, 'Her img etiketinde alt özniteliği var (bitmap görsel yoksa 0)')

/* ---------------------------------------------------------------- */
describe('4. WCAG AA kontrast')

const contrast = await page.evaluate(() => {
  const GRADIENT_FALLBACK = [234, 239, 245] // --ice: tüm gradyanlı bölümler açık tonlu

  const parse = (c) => {
    const m = c.match(/rgba?\(([^)]+)\)/)
    if (!m) return null
    const p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number)
    return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }
  }

  // source-over bileşimi (alfa doğru şekilde birleştirilir)
  const over = (fg, bg) => {
    const a = fg.a + bg.a * (1 - fg.a)
    if (a === 0) return { r: 0, g: 0, b: 0, a: 0 }
    return {
      r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
      g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
      b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
      a,
    }
  }

  const lum = ({ r, g, b }) => {
    const f = (v) => {
      v /= 255
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
  }

  const ratio = (a, b) => {
    const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m)
    return (x + 0.05) / (y + 0.05)
  }

  const effectiveBg = (el) => {
    let node = el
    let acc = null
    while (node && node !== document.documentElement) {
      const s = getComputedStyle(node)
      const bg = parse(s.backgroundColor)
      const hasGradient = /gradient/.test(s.backgroundImage)
      if (hasGradient && (!bg || bg.a < 1)) {
        const g = { r: GRADIENT_FALLBACK[0], g: GRADIENT_FALLBACK[1], b: GRADIENT_FALLBACK[2], a: 1 }
        return acc ? over(acc, g) : g
      }
      if (bg && bg.a > 0) {
        acc = acc ? over(acc, bg) : bg
        if (acc.a >= 0.999) return acc
      }
      node = node.parentElement
    }
    return acc && acc.a >= 0.999 ? acc : { r: 255, g: 255, b: 255, a: 1 }
  }

  const results = []
  const all = document.querySelectorAll('body *')
  for (const el of all) {
    if (el.closest('.sr-only, .skip-link')) continue
    const hasText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim().length > 1)
    if (!hasText) continue
    const s = getComputedStyle(el)
    if (s.visibility === 'hidden' || s.display === 'none' || Number(s.opacity) < 0.9) continue
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) continue

    const fg = parse(s.color)
    if (!fg) continue
    const bg = effectiveBg(el)
    const px = parseFloat(s.fontSize)
    const bold = Number(s.fontWeight) >= 700
    const large = px >= 24 || (px >= 18.66 && bold)
    const need = large ? 3 : 4.5
    const got = ratio(over(fg, bg), bg)

    results.push({
      sel: `${el.tagName.toLowerCase()}.${(el.className || '').toString().split(' ')[0]}`.slice(0, 34),
      text: el.textContent.trim().slice(0, 26),
      px: Math.round(px),
      need,
      got: Math.round(got * 100) / 100,
      pass: got >= need - 0.02,
    })
  }
  return results
})

const fails = contrast.filter((c) => !c.pass)
ok(
  fails.length === 0,
  `WCAG AA kontrast: ${contrast.length} metin öğesinin tamamı geçti`,
  fails.map((f) => `${f.sel} "${f.text}" ${f.got}:1 (gerek ${f.need}) ${f.px}px`).join('\n      '),
)

const lowest = [...contrast].sort((a, b) => a.got - b.got).slice(0, 3)
console.log(
  `      En düşük 3: ${lowest.map((l) => `${l.sel} ${l.got}:1`).join(' · ')}`,
)

/* ---------------------------------------------------------------- */
describe('5. Odak ve etkileşim')

const noFocusRing = await page.evaluate(() => {
  const els = [...document.querySelectorAll('a[href], button, input, select, textarea, summary, [tabindex]')].filter(
    (e) => e.offsetParent !== null,
  )
  const bad = []
  for (const el of els.slice(0, 60)) {
    el.focus()
    const s = getComputedStyle(el)
    const hasOutline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2
    const hasShadow = s.boxShadow !== 'none'
    if (!hasOutline && !hasShadow) bad.push(el.tagName + '.' + (el.className || '').toString().slice(0, 20))
  }
  return bad
})
ok(noFocusRing.length === 0, 'Odaklanabilir öğelerde görünür odak göstergesi var', noFocusRing.join(', '))

const rangeAccessible = await page.evaluate(() => {
  const r = document.querySelector('[data-lab-range]')
  return {
    type: r?.type,
    label: r?.closest('label')?.textContent?.trim() ?? r?.getAttribute('aria-label') ?? '',
    described: r?.getAttribute('aria-describedby') ?? '',
  }
})
eq(rangeAccessible.type, 'range', 'İmza etkileşim gerçek bir range girdisiyle klavyeye açık')
ok(rangeAccessible.label.length > 3, `Range etiketli: "${rangeAccessible.label}"`)
ok(rangeAccessible.described.length > 0, 'Range durumu aria-describedby ile bağlı')

await browser.close()
server?.close()
summary('ERİŞİLEBİLİRLİK TESTİ')
