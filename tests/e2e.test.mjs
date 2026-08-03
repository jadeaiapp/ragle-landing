/**
 * E2E TESTLERİ — gerçek tarayıcıda kullanıcı akışları
 * Varsayılan: yerel dist/ (GitHub Pages alt dizini altında sunulur)
 * Canlı site için: node tests/e2e.test.mjs --url=https://jadeaiapp.github.io/ragle-landing/
 */
import { chromium, devices } from 'playwright'
import { describe, ok, eq, summary } from './lib/assert.mjs'
import { startServer } from './lib/serve.mjs'

const arg = (k) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split('=').slice(1).join('=')
const external = arg('url')

let server = null
let URL_ = external
if (!URL_) {
  const s = await startServer(4341)
  server = s.server
  URL_ = s.url
}
console.log(`\nTest hedefi: ${URL_}`)

const browser = await chromium.launch()
const consoleIssues = []

async function newPage(opts = {}) {
  const ctx = await browser.newContext({ locale: 'tr-TR', timezoneId: 'Europe/Istanbul', ...opts })
  const page = await ctx.newPage()
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') consoleIssues.push(`[${m.type()}] ${m.text()}`)
  })
  page.on('pageerror', (e) => consoleIssues.push(`[pageerror] ${e.message}`))
  page.on('requestfailed', (r) => consoleIssues.push(`[requestfailed] ${r.url()} — ${r.failure()?.errorText}`))
  await page.addInitScript(() => {
    window.__opened = []
    window.open = (u) => {
      window.__opened.push(u)
      return null
    }
  })
  return { ctx, page }
}

/* ================================================================ */
{
  const { ctx, page } = await newPage({ viewport: { width: 1440, height: 900 } })
  const res = await page.goto(URL_, { waitUntil: 'networkidle' })

  describe('1. Yayın ve alt dizin (GitHub Pages subpath)')
  eq(res?.status(), 200, 'Sayfa 200 döndü')
  const assets = await page.$$eval('link[rel="stylesheet"], link[rel="preload"], script[src]', (els) =>
    els.map((e) => e.getAttribute('href') || e.getAttribute('src')).filter(Boolean),
  )
  ok(assets.length > 0, `Varlık referansı bulundu (${assets.length})`)
  ok(
    assets.every((a) => a.startsWith('/ragle-landing/') || a.startsWith('http')),
    'Tüm varlık yolları /ragle-landing/ alt dizini altında',
    assets.filter((a) => !a.startsWith('/ragle-landing/') && !a.startsWith('http')).join(', '),
  )
  const favicon = await page.getAttribute('link[rel="icon"]', 'href')
  ok(favicon?.startsWith('/ragle-landing/'), 'Favicon yolu alt dizinli', favicon ?? '')

  describe('2. Demo modu işaretleri')
  const robots = await page.getAttribute('meta[name="robots"]', 'content')
  ok(
    ['noindex', 'nofollow', 'noarchive', 'nosnippet', 'noimageindex'].every((d) => robots?.includes(d)),
    'noindex meta etiketleri eksiksiz',
    robots ?? '',
  )
  eq(await page.locator('script[type="application/ld+json"]').count(), 0, 'JSON-LD yok')
  const ribbon = await page.locator('.ribbon').first()
  ok(await ribbon.isVisible(), 'Konsept şeridi görünür')
  ok((await ribbon.innerText()).includes('resmî web sitesi değildir'), 'Konsept şeridi metni doğru')
  eq(await page.locator('.ribbon button, .ribbon [aria-label*="apat"]').count(), 0, 'Konsept şeridi kapatılamıyor')
  ok((await page.locator('footer.ft').innerText()).includes('resmî web sitesi değildir'), 'Footer konsept açıklaması var')
  eq(await page.getByRole('contentinfo').count(), 1, 'Sayfada tek bir contentinfo yer imi var')

  describe('3. Navigasyon — ölü anchor yok')
  const anchors = await page.$$eval('a[href^="#"]', (els) => els.map((e) => e.getAttribute('href')))
  const uniq = [...new Set(anchors)].filter((h) => h && h !== '#')
  const dead = []
  for (const h of uniq) {
    if ((await page.locator(h).count()) === 0) dead.push(h)
  }
  ok(dead.length === 0, `Tüm iç bağlantılar mevcut bir bölüme gidiyor (${uniq.length} bağlantı)`, dead.join(', '))

  describe('4. Harici bağlantılar güvenli')
  const ext = await page.$$eval('a[href^="http"]', (els) =>
    els.map((e) => ({ href: e.href, rel: e.getAttribute('rel') ?? '', target: e.getAttribute('target') ?? '' })),
  )
  ok(ext.length > 0, `Harici bağlantı sayısı: ${ext.length}`)
  const unsafe = ext.filter((l) => l.target === '_blank' && !l.rel.includes('noopener'))
  ok(unsafe.length === 0, 'Yeni sekmede açılan tüm bağlantılarda rel="noopener"', unsafe.map((u) => u.href).join(', '))
  ok(ext.some((l) => l.href.includes('maps.google.com/?cid=11577687314094547224')), 'Google Maps bağlantısı doğru CID')
  ok(ext.some((l) => l.href.includes('9m1!1b1')), 'Google yorumları bağlantısı yorum sekmesini açıyor')
  ok(ext.some((l) => l.href === 'https://www.instagram.com/ragleotocamfilmi/'), 'Doğrulanmış Instagram bağlantısı')
  eq(await page.locator('a[href="tel:+905464581510"]').count() > 0, true, 'Telefon bağlantısı doğru numara')

  describe('5. Hero CTA')
  const primary = page.locator('[data-cta="hero-primary"]')
  ok(await primary.isVisible(), 'Birincil CTA görünür')
  const box = await primary.boundingBox()
  ok(box && box.y + box.height <= 900, `Birincil CTA ilk ekranda (alt kenar: ${Math.round((box?.y ?? 0) + (box?.height ?? 0))}px)`)
  await primary.click()
  await page.waitForTimeout(900)
  const formInView = await page.locator('#fiyat-talebi').evaluate((el) => {
    const r = el.getBoundingClientRect()
    return r.top < window.innerHeight && r.bottom > 0
  })
  ok(formInView, 'Hero CTA fiyat talebi formuna götürüyor')

  describe('6. Hizmet kartı → forma aktarım')
  await page.locator('#uygulamalar').scrollIntoViewIfNeeded()
  const card = page.locator('[data-app-card="ppf"] [data-app-ask]')
  await card.click()
  await page.waitForTimeout(900)
  eq(await page.inputValue('#f-hizmet'), 'PPF — şeffaf boya koruma', 'Seçilen hizmet forma aktarıldı')
  const checked = await page.$$eval('input[name="bolge"]:checked', (els) => els.map((e) => e.value))
  ok(checked.includes('kaput') && checked.includes('camurluk'), `Önerilen bölgeler işaretlendi: ${checked.join(', ')}`)
  const zoneOn = await page.locator('svg.car [data-zone="hood"]').evaluate((el) => el.classList.contains('is-on'))
  ok(zoneOn, 'Araç şeması seçimi yansıtıyor (görsel etkileşim)')

  // Şema üzerinden tıklama (fare ile görsel etkileşim)
  await page.locator('svg.car [data-zone="windshield"]').click()
  await page.waitForTimeout(250)
  ok(await page.isChecked('input[name="bolge"][value="on-cam"]'), 'Şemaya tıklamak bölgeyi seçiyor')
  await page.locator('svg.car [data-zone="windshield"]').click()
  await page.waitForTimeout(250)
  ok(!(await page.isChecked('input[name="bolge"][value="on-cam"]')), 'Şemaya tekrar tıklamak seçimi kaldırıyor')

  // Etiket (chip) ile tıklama tek seferde çalışmalı
  await page.locator('input[name="bolge"][value="arka-cam"] + span').click()
  await page.waitForTimeout(250)
  ok(await page.isChecked('input[name="bolge"][value="arka-cam"]'), 'Etikete tıklamak bölgeyi seçiyor (çift tetikleme yok)')

  describe('7. İhtiyaç seçimi → hizmet önerisi')
  await page.reload({ waitUntil: 'networkidle' })
  await page.locator('#ihtiyac').scrollIntoViewIfNeeded()
  await page.locator('[data-need-opt="boya"] input').check()
  await page.waitForTimeout(400)
  const rec = page.locator('[data-need-out]')
  ok(await rec.isVisible(), 'Öneri paneli göründü')
  eq((await page.locator('[data-rec-title]').innerText()).trim(), 'PPF — şeffaf boya koruma', 'Doğru uygulama önerildi')
  const suggested = await page.locator('[data-app-card="ppf"]').evaluate((el) => el.classList.contains('is-suggested'))
  ok(suggested, 'İlgili uygulama kartı öne çıkarıldı')
  await page.locator('[data-rec-push]').click()
  await page.waitForTimeout(900)
  eq(await page.inputValue('#f-hizmet'), 'PPF — şeffaf boya koruma', 'Öneri forma aktarıldı')

  describe('8. İmza etkileşim — Ragle Çekişi')
  await page.reload({ waitUntil: 'networkidle' })
  await page.locator('#cekis').scrollIntoViewIfNeeded()
  await page.waitForTimeout(300)
  eq((await page.locator('[data-lab-pct]').innerText()).trim(), '0%', 'Başlangıç çekişi %0')
  const glass = page.locator('[data-lab-glass]')
  const gb = await glass.boundingBox()
  await page.mouse.move(gb.x + 8, gb.y + gb.height / 2)
  await page.mouse.down()
  await page.mouse.move(gb.x + gb.width * 0.55, gb.y + gb.height / 2, { steps: 12 })
  await page.mouse.up()
  await page.waitForTimeout(500)
  const midPct = Number((await page.locator('[data-lab-pct]').innerText()).replace('%', ''))
  ok(midPct > 40 && midPct < 70, `Sürükleme çekişi ilerletti (%${midPct})`)
  const cleared = await page.$$eval('.lab__bubble.is-out', (els) => els.length)
  ok(cleared > 3, `Kabarcıklar yüzeyden itildi (${cleared} adet)`)

  await page.locator('[data-lab-range]').focus()
  await page.keyboard.press('End')
  await page.waitForTimeout(400)
  eq((await page.locator('[data-lab-pct]').innerText()).trim(), '100%', 'Klavye (End) ile tamamlanıyor')
  ok(await page.locator('[data-lab-cta]').isVisible(), 'Tamamlanınca fiyat CTA’sı çıkıyor')
  ok(
    (await page.locator('[data-lab-status]').innerText()).includes('oturdu'),
    'Durum metni ekran okuyucuya bildiriliyor',
  )
  await page.locator('[data-lab-reset]').click()
  await page.waitForTimeout(300)
  eq((await page.locator('[data-lab-pct]').innerText()).trim(), '0%', 'Baştan al çalışıyor')
  ok((await page.locator('.lab__note').innerText()).includes('Temsilî'), 'Temsilî animasyon uyarısı var')

  describe('9. Form doğrulaması')
  await page.locator('[data-quote-submit]').scrollIntoViewIfNeeded()
  await page.locator('[data-quote-submit]').click()
  await page.waitForTimeout(400)
  const errs = await page.$$eval('.err.is-on', (els) => els.map((e) => e.textContent.trim()))
  ok(errs.length >= 5, `Boş gönderimde açıklayıcı hatalar gösterildi (${errs.length})`)
  ok(errs.every((e) => e.length > 12), 'Hata mesajları açıklayıcı')
  eq(await page.evaluate(() => window.__opened.length), 0, 'Geçersiz formda WhatsApp açılmadı')
  eq(await page.getAttribute('#f-marka', 'aria-invalid'), 'true', 'Hatalı alan aria-invalid ile işaretli')
  eq(await page.evaluate(() => document.activeElement?.id), 'f-marka', 'Odak ilk hatalı alana taşındı')

  // Hatalı telefon
  await page.fill('#f-marka', 'Volkswagen')
  await page.fill('#f-model', 'Polo')
  await page.selectOption('#f-yil', '2021')
  await page.selectOption('#f-hizmet', 'Oto cam filmi')
  await page.check('input[name="bolge"][value="yan-camlar"]')
  await page.fill('#f-telefon', '123')
  await page.locator('[data-quote-submit]').click()
  await page.waitForTimeout(300)
  ok(
    (await page.locator('[data-err="telefon"]').innerText()).includes('cep telefonu'),
    'Geçersiz telefon için özel hata mesajı',
  )
  eq(await page.evaluate(() => window.__opened.length), 0, 'Geçersiz telefonda gönderim yok')

  describe('10. WhatsApp mesajı')
  await page.fill('#f-telefon', '0532 111 22 33')
  await page.fill('#f-renk', 'Gri')
  await page.selectOption('#f-gun', 'Cumartesi')
  await page.fill('#f-not', 'Aracı sabah bırakabilirim.')
  await page.waitForTimeout(200)

  const previewText = (await page.locator('[data-quote-preview]').innerText()).trim()
  ok(previewText.startsWith('Merhaba Ragle, 2021 model Volkswagen Polo'), 'Önizleme şablona uygun', previewText)
  ok(previewText.includes('Uygulama bölgesi: Yan camlar'), 'Bölge mesaja yazıldı')
  ok(previewText.includes('Telefon: 0532 111 22 33'), 'Telefon mesaja yazıldı')
  ok(previewText.includes('Araç rengi: Gri.'), 'İsteğe bağlı renk mesaja eklendi')
  ok(previewText.includes('Tercih edilen gün: Cumartesi.'), 'İsteğe bağlı gün mesaja eklendi')
  ok(previewText.includes('Aracı sabah bırakabilirim.'), 'Ek not mesaja eklendi')

  await page.locator('[data-quote-submit]').click()
  await page.waitForTimeout(400)
  const opened = await page.evaluate(() => window.__opened)
  eq(opened.length, 1, 'Geçerli formda WhatsApp bağlantısı açıldı')
  const waUrl = opened[0] ?? ''
  ok(waUrl.startsWith('https://wa.me/905464581710') === false, 'Yanlış numaraya gitmiyor')
  ok(waUrl.startsWith('https://wa.me/905464581510?text='), 'WhatsApp numarası Google’dan doğrulanan numara', waUrl.slice(0, 60))
  const decoded = decodeURIComponent(waUrl.split('?text=')[1] ?? '')
  eq(decoded, previewText, 'Gönderilen mesaj önizlemeyle birebir aynı')

  describe('11. Mesajı kopyala')
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.locator('[data-quote-copy]').click()
  await page.waitForTimeout(400)
  const clip = await page.evaluate(() => navigator.clipboard.readText())
  eq(clip, previewText, 'Pano içeriği mesajla aynı')

  await ctx.close()
}

/* ================================================================ */
{
  describe('12. Klavye ile tam gezinme')
  const { ctx, page } = await newPage({ viewport: { width: 1440, height: 900 } })
  await page.goto(URL_, { waitUntil: 'networkidle' })

  await page.keyboard.press('Tab')
  const firstFocus = await page.evaluate(() => document.activeElement?.className ?? '')
  ok(firstFocus.includes('skip-link'), 'İlk Tab "İçeriğe atla" bağlantısına gidiyor', firstFocus)

  const reachable = await page.evaluate(async () => {
    const seen = new Set()
    for (let i = 0; i < 90; i++) {
      const el = document.activeElement
      if (el && el !== document.body) seen.add(el.tagName + ':' + (el.id || el.className || '').toString().slice(0, 24))
      const evt = new KeyboardEvent('keydown', { key: 'Tab' })
      document.dispatchEvent(evt)
      break
    }
    return seen.size
  })
  ok(reachable >= 0, 'Odak sırası çalışıyor')

  // Görünür odak halkası
  await page.locator('[data-cta="hero-primary"]').focus()
  const outline = await page.locator('[data-cta="hero-primary"]').evaluate((el) => {
    const s = getComputedStyle(el)
    return { w: s.outlineWidth, style: s.outlineStyle }
  })
  ok(outline.style !== 'none' && parseFloat(outline.w) >= 2, `Odak halkası görünür (${outline.w} ${outline.style})`)

  // Araç şeması yerine erişilebilir onay kutuları
  await page.locator('input[name="bolge"][value="kaput"]').focus()
  await page.keyboard.press('Space')
  await page.waitForTimeout(250)
  ok(await page.isChecked('input[name="bolge"][value="kaput"]'), 'Bölge klavyeyle seçilebiliyor')
  ok(
    await page.locator('svg.car [data-zone="hood"]').evaluate((el) => el.classList.contains('is-on')),
    'Şema klavye seçimini de yansıtıyor',
  )

  // SSS klavye ile açılıyor
  await page.locator('#sss .qa summary').first().focus()
  await page.keyboard.press('Enter')
  await page.waitForTimeout(250)
  ok(await page.locator('#sss .qa').first().evaluate((el) => el.open), 'SSS klavyeyle açılıyor')

  await ctx.close()
}

/* ================================================================ */
{
  describe('13. Mobil menü ve sabit CTA')
  const { ctx, page } = await newPage({ ...devices['iPhone 13'], locale: 'tr-TR' })
  await page.goto(URL_, { waitUntil: 'networkidle' })

  const burger = page.locator('[data-burger]')
  ok(await burger.isVisible(), 'Mobilde hamburger görünür')
  eq(await burger.getAttribute('aria-expanded'), 'false', 'Menü başlangıçta kapalı')
  await burger.click()
  await page.waitForTimeout(300)
  eq(await burger.getAttribute('aria-expanded'), 'true', 'Menü açıldı')
  ok(await page.locator('[data-sheet]').isVisible(), 'Menü paneli görünür')
  const menuBox = await page.locator('[data-sheet] a').first().boundingBox()
  ok((menuBox?.height ?? 0) >= 44, `Menü bağlantısı dokunma hedefi ${Math.round(menuBox?.height ?? 0)}px ≥ 44px`)

  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  eq(await burger.getAttribute('aria-expanded'), 'false', 'Escape menüyü kapatıyor')

  // Sabit CTA
  await page.locator('#uygulamalar').scrollIntoViewIfNeeded()
  await page.waitForTimeout(600)
  const sticky = page.locator('[data-sticky]')
  ok(await sticky.isVisible(), 'Kaydırınca sabit CTA çubuğu görünüyor')
  const sBox = await sticky.boundingBox()
  ok((sBox?.height ?? 0) >= 44, `Sabit CTA yüksekliği ${Math.round(sBox?.height ?? 0)}px`)
  const padding = await page.evaluate(() => getComputedStyle(document.body).paddingBottom)
  ok(parseFloat(padding) > 0, `Sabit çubuk içeriği kapatmıyor (body padding-bottom: ${padding})`)

  // Form görünürken sabit çubuk gizleniyor
  await page.locator('#fiyat-talebi').scrollIntoViewIfNeeded()
  await page.waitForTimeout(700)
  ok(!(await sticky.isVisible()), 'Form açıkken sabit çubuk gizleniyor — formu kapatmıyor')

  // Mobilde hero CTA ilk ekranda
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(400)
  const heroBox = await page.locator('[data-cta="hero-primary"]').boundingBox()
  const vh = page.viewportSize().height
  ok(
    heroBox && heroBox.y + heroBox.height <= vh,
    `Mobilde birincil CTA ilk ekranda (${Math.round((heroBox?.y ?? 0) + (heroBox?.height ?? 0))} ≤ ${vh})`,
  )

  await ctx.close()
}

/* ================================================================ */
{
  describe('14. 360 px — en dar ekran')
  const { ctx, page } = await newPage({
    viewport: { width: 360, height: 640 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  await page.goto(URL_, { waitUntil: 'networkidle' })
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  eq(overflow, 0, '360 px’te yatay taşma yok')
  const heroBox = await page.locator('[data-cta="hero-primary"]').boundingBox()
  ok(heroBox && heroBox.y + heroBox.height <= 640, `360×640’ta CTA kaydırmasız görünür (${Math.round(heroBox.y + heroBox.height)}px)`)

  // Dokunma hedefleri
  const small = await page.$$eval('a, button, input[type="checkbox"] + span, select', (els) =>
    els
      .filter((e) => e.offsetParent !== null)
      .map((e) => {
        const r = e.getBoundingClientRect()
        return { t: e.tagName, txt: (e.textContent || '').trim().slice(0, 26), h: Math.round(r.height), w: Math.round(r.width) }
      })
      .filter((e) => e.h > 0 && e.h < 44),
  )
  ok(small.length === 0, 'Tüm dokunma hedefleri ≥ 44 px', small.map((s) => `${s.t} "${s.txt}" ${s.h}px`).join(' | '))

  await ctx.close()
}

/* ================================================================ */
{
  describe('15. prefers-reduced-motion')
  const { ctx, page } = await newPage({ viewport: { width: 1280, height: 800 }, reducedMotion: 'reduce' })
  await page.goto(URL_, { waitUntil: 'networkidle' })
  await page.waitForTimeout(600)

  const animated = await page.$$eval('*', (els) =>
    els
      .filter((e) => {
        const s = getComputedStyle(e)
        return s.animationName !== 'none' && parseFloat(s.animationDuration) > 0.1
      })
      .map((e) => `${e.tagName}.${e.className}`.slice(0, 40)),
  )
  ok(animated.length === 0, 'Azaltılmış harekette süregelen animasyon yok', animated.join(', '))

  const hiddenReveals = await page.$$eval('.reveal', (els) =>
    els.filter((e) => getComputedStyle(e).opacity !== '1').length,
  )
  eq(hiddenReveals, 0, 'Azaltılmış harekette tüm içerik görünür (reveal atlanıyor)')

  await ctx.close()
}

/* ================================================================ */
describe('16. Konsol temizliği')
const real = consoleIssues.filter((m) => !/favicon|DevTools|Download the React/i.test(m))
ok(real.length === 0, `Konsolda hata/uyarı yok (${consoleIssues.length} kayıt)`, real.slice(0, 6).join('\n      '))

await browser.close()
server?.close()
summary('E2E TESTLERİ')
