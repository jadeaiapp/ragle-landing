/**
 * İÇERİK TUTARLILIK TESTİ
 * Yayınlanan HTML'in merkezî içerik dosyasıyla birebir uyuştuğunu ve
 * doğrulanmamış hiçbir iddianın sayfaya sızmadığını doğrular.
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, ok, eq, summary } from './lib/assert.mjs'

const ROOT = resolve(fileURLToPath(import.meta.url), '../..')
const rawHtml = readFileSync(resolve(ROOT, 'dist/index.html'), 'utf8')
// HTML yorumları (geliştirici notları) içerik denetiminin dışında tutulur
const html = rawHtml.replace(/<!--[\s\S]*?-->/g, '')
const src = readFileSync(resolve(ROOT, 'src/content/business.ts'), 'utf8')
const text = html.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ')

// business.ts'ten sabitleri oku (derleme gerektirmeden, kaynak üzerinden)
const grab = (re, name) => {
  const m = src.match(re)
  if (!m) throw new Error(`business.ts içinde bulunamadı: ${name}`)
  return m[1]
}

const RATING = grab(/ratingLabel: g\('([^']+)'/, 'ratingLabel')
const COUNT = grab(/reviewCount: g\((\d+)/, 'reviewCount')
const PHONE = grab(/phoneDisplay: g\('([^']+)'/, 'phoneDisplay')
const WA = grab(/whatsappNumber: g\('([^']+)'/, 'whatsappNumber')
const ADDRESS = grab(/addressFull: g\('([^']+)'/, 'addressFull')
const LEGAL = grab(/legalName: g\('([^']+)'/, 'legalName')
const DATE = grab(/date: '([^']+)'/, 'research.date')
const CID = grab(/cid: '(\d+)'/, 'cid')

/* ---------------------------------------------------------------- */
describe('1. Google verileri sayfada birebir görünüyor')

ok(text.includes(RATING), `Google puanı "${RATING}" sayfada`)
ok(text.includes(`${COUNT} Google değerlendirmesi`), `Değerlendirme sayısı "${COUNT}" sayfada`)
ok(text.includes(PHONE), `Telefon "${PHONE}" sayfada`)
ok(html.includes('tel:+905464581510'), 'tel: bağlantısı doğru numarayı işaret ediyor')
ok(text.includes(ADDRESS.replace(/\s+/g, ' ')), 'Google adresi birebir sayfada')
ok(text.includes(LEGAL), 'Google İşletme Profili adı birebir sayfada')
ok(text.includes(DATE), `Araştırma tarihi "${DATE}" arayüzde belirtilmiş`)
ok(html.includes(`cid=${CID}`), 'Google Maps bağlantısı doğru CID kullanıyor')

/* ---------------------------------------------------------------- */
describe('2. Puan/yorum sayısı için tek kaynak — çelişki yok')

const ratingHits = [...text.matchAll(/\b5,0\b/g)].length
ok(ratingHits >= 2, `Puan sayfada ${ratingHits} kez geçiyor ve hepsi aynı`)
const otherRatings = text.match(/\b[1-4],\d\s*(?:\/\s*5|puan|yıldız)/gi)
ok(!otherRatings, 'Farklı bir puan değeri geçmiyor', otherRatings?.join(', '))
const otherCounts = [...text.matchAll(/(\d{2,5})\s*(?:Google\s*)?(?:değerlendirme|yorum)/gi)]
  .map((m) => m[1])
  .filter((n) => n !== COUNT)
ok(otherCounts.length === 0, 'Farklı bir yorum sayısı geçmiyor', otherCounts.join(', '))

/* ---------------------------------------------------------------- */
describe('3. Yorumlar birebir ve kurallara uygun')

const excerpts = [...src.matchAll(/excerpt:\s*\n?\s*'((?:[^'\\]|\\.)*)'/g)].map((m) =>
  m[1].replace(/\\'/g, "'").replace(/\\n/g, ' '),
)
ok(excerpts.length >= 4 && excerpts.length <= 8, `Yorum sayısı 4–8 aralığında (${excerpts.length})`)

let allFound = true
const missing = []
for (const ex of excerpts) {
  const probe = ex.replace(/^…/, '').split('…')[0].trim().slice(0, 60).replace(/\s+/g, ' ')
  const norm = probe.replace(/'/g, '’')
  if (!text.includes(probe) && !text.includes(norm)) {
    allFound = false
    missing.push(probe.slice(0, 40))
  }
}
ok(allFound, 'Tüm yorum metinleri HTML içinde birebir yer alıyor', missing.join(' | '))

const authors = [...src.matchAll(/author: '([^']+)'/g)].map((m) => m[1])
const longSurname = authors.filter((a) => /\s\p{Lu}\p{L}{2,}/u.test(a))
ok(longSurname.length === 0, 'Hiçbir yorumda açık soyadı yok (baş harfe indirilmiş)', longSurname.join(', '))

const stars = [...src.matchAll(/stars: (\d),/g)].map((m) => Number(m[1]))
ok(stars.length === excerpts.length, `Her yorum kartında yıldız değeri var (${stars.length})`)
ok(stars.every((s) => s >= 1 && s <= 5), 'Yıldız değerleri geçerli aralıkta')
ok(
  stars.every((s) => s === 5),
  'Yayınlanan yorumların yıldızları Google’daki değerleriyle aynı (hepsi 5)',
)

/* ---------------------------------------------------------------- */
describe('4. Doğrulanmamış alanlar arayüze sızmamış')

ok(!/ragle[a-z0-9.-]*\.(com|com\.tr|net)/i.test(html), 'Doğrulanmamış bir Ragle web sitesi bağlantısı yok')
ok(!/yandex|kaplaa|aratsana|hizmetdukkani|hizmet-dukkani|cekici\.biz|firmamaps|armut\.com/i.test(html.replace(/Yandex Maps, Kaplaa, Armut, sahibinden/g, '')), 'Google dışı dizinlere bağlantı yok')
const links = [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)].map((m) => m[1])
const hosts = [...new Set(links.map((l) => new URL(l).host))]
const allowed = ['maps.google.com', 'www.google.com', 'www.instagram.com', 'wa.me']
const extra = hosts.filter((h) => !allowed.includes(h))
ok(extra.length === 0, `Harici bağlantı yalnızca izinli alan adlarına: ${hosts.join(', ')}`, extra.join(', '))

/* ---------------------------------------------------------------- */
describe('5. Uydurma iddia yok')

const banned = [
  [/\b\d+\s*yıl\s*garanti/i, 'garanti süresi iddiası'],
  [/%\s?\d+\s*(ısı|UV|IR|güneş)/i, 'uydurma teknik yüzde'],
  [/\b(en ucuz|en iyi|Türkiye'nin\s+\d)/i, 'doğrulanamaz üstünlük iddiası'],
  [/\bbayi(si|liği|lik)\b/i, 'doğrulanmamış bayilik iddiası'],
  [/\b\d{2,5}\s*(TL|₺)\b/i, 'fiyat iddiası'],
  [/\bönce(si)?\s*\/\s*sonra(sı)?\b/i, 'öncesi/sonrası karşılaştırması'],
]
for (const [re, label] of banned) {
  const hit = text.match(re)
  ok(!hit, `Sayfada ${label} yok`, hit?.[0])
}

/* ---------------------------------------------------------------- */
describe('6. Demo modu güvenliği')

const robots = html.match(/<meta name="robots" content="([^"]+)"/)?.[1] ?? ''
for (const d of ['noindex', 'nofollow', 'noarchive', 'nosnippet', 'noimageindex']) {
  ok(robots.includes(d), `robots meta içinde "${d}"`)
}
ok(/<meta name="googlebot" content="[^"]*noindex/.test(html), 'googlebot meta etiketi noindex')
ok(!/application\/ld\+json/i.test(html), 'Sayfada JSON-LD yapısal veri YOK')
ok(!/LocalBusiness|AutoRepair|"@context"/i.test(html), 'LocalBusiness/AutoRepair şeması YOK')

const robotsTxt = resolve(ROOT, 'dist/robots.txt')
ok(existsSync(robotsTxt), 'dist/robots.txt yayınlanıyor')
if (existsSync(robotsTxt)) {
  const rt = readFileSync(robotsTxt, 'utf8')
  ok(/User-agent:\s*\*/i.test(rt) && /Disallow:\s*\//.test(rt), 'robots.txt tüm taramayı engelliyor')
}

ok(/Bağımsız konsept çalışma/.test(text), 'Üst konsept şeridi metni sayfada')
ok(/resmî web sitesi değildir/.test(text), 'Footer konsept açıklaması sayfada')
ok(text.includes('Konsept görsel'), 'Konsept görsel etiketi kullanılmış')
ok(/hiçbir sunucuya veri göndermez/i.test(text), 'Formun sunucuya veri göndermediği açıkça belirtilmiş')

const titleTag = html.match(/<title>([^<]+)<\/title>/)?.[1] ?? ''
ok(/[Kk]onsept/.test(titleTag), 'Title konsept olduğunu belirtiyor', titleTag)
const og = html.match(/property="og:description" content="([^"]+)"/)?.[1] ?? ''
ok(/konsept|resmî web sitesi değildir/i.test(og), 'Open Graph metni konsept olduğunu belirtiyor')

/* ---------------------------------------------------------------- */
describe('7. WhatsApp akışı doğru numarayı kullanıyor')

const cfg = html.match(/id="quote-config"[^>]*>([\s\S]*?)<\/script>/)?.[1] ?? '{}'
const parsed = JSON.parse(cfg.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&'))
eq(parsed.phone, WA, 'Form yapılandırması Google’dan doğrulanan numarayı kullanıyor')
ok(parsed.template.includes('{marka}') && parsed.template.includes('{bolge}'), 'WhatsApp şablonu yer tutucuları taşıyor')

/* ---------------------------------------------------------------- */
describe('8. Yalnızca doğrulanan hizmetler listelenmiş')

const excluded = [...src.matchAll(/\{ name: '([^']+)', reason:/g)].map((m) => m[1])
const leaked = excluded.filter((name) => text.includes(name))
ok(leaked.length === 0, 'Doğrulanamayan hizmetler sayfada listelenmemiş', leaked.join(', '))
ok(!/bina cam filmi|ofis cam filmi|seramik kaplama/i.test(text), 'Doğrulanmamış hizmet başlıkları yok')

summary('İÇERİK TUTARLILIK TESTİ')
