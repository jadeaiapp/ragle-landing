// Google Fonts'tan woff2 dosyalarını indirip yerel olarak barındırır (SIL OFL 1.1).
// Harici font isteği yapılmaz; tüm dosyalar src/fonts/ altına yazılır.
//
// Başlık (Archivo) ve teknik etiket (Spline Sans Mono) fontları yalnızca
// kullanılan karakter kümesiyle indirilir (Google Fonts `text=` parametresi).
// Gövde fontu (Onest) rastgele metin (Google yorumları) taşıdığı için tam
// latin + latin-ext alt kümeleriyle indirilir.
import { mkdirSync, writeFileSync, readdirSync, unlinkSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const FONT_DIR = resolve(__dirname, '../src/fonts')
mkdirSync(FONT_DIR, { recursive: true })
for (const f of readdirSync(FONT_DIR)) unlinkSync(resolve(FONT_DIR, f))

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'

// Başlıklarda ve teknik etiketlerde geçebilecek tüm karakterler
const TR_UPPER = 'ABCÇDEFGĞHIİJKLMNOPQRSŞTUÜVWXYZ'
const TR_LOWER = 'abcçdefgğhıijklmnopqrsştuüvwxyz'
const EXTRA = "0123456789 .,:;!?'’\"“”()[]{}/\\|-–—_+=%&@#*·•◆→←↑↓…°²³×"
const DISPLAY_TEXT = TR_UPPER + TR_LOWER + EXTRA

/** @type {{file:string, family:string, css:string, subsets?:string[], text?:string}[]} */
const REQUESTS = [
  // Başlık: Archivo — geniş (wdth 112) ve çok kalın; editorial otomotiv mastheadı
  { file: 'archivo-x800', family: 'Archivo', css: 'Archivo:wdth,wght@112,800', text: DISPLAY_TEXT },
  // Gövde: tam alt kümeler (yorum metinleri)
  { file: 'onest-400', family: 'Onest', css: 'Onest:wght@400', subsets: ['latin', 'latin-ext'] },
  { file: 'onest-600', family: 'Onest', css: 'Onest:wght@600', subsets: ['latin', 'latin-ext'] },
  // Teknik etiketler
  { file: 'spline-mono-500', family: 'Spline Sans Mono', css: 'Spline+Sans+Mono:wght@500', text: DISPLAY_TEXT },
]

const faces = []

for (const req of REQUESTS) {
  const params = new URLSearchParams()
  params.set('family', req.css)
  if (req.text) params.set('text', req.text)
  params.set('display', 'swap')
  // family değerindeki ':' ve '@' encode edilmemeli
  const url = `https://fonts.googleapis.com/css2?family=${req.css}${req.text ? `&text=${encodeURIComponent(req.text)}` : ''}&display=swap`

  const res = await fetch(url, { headers: { 'User-Agent': UA } })
  if (!res.ok) throw new Error(`CSS alınamadı: ${url} -> ${res.status}`)
  const css = await res.text()

  if (req.text) {
    // text= kullanıldığında tek bir @font-face döner, unicode-range yoktur
    const body = css.match(/@font-face\s*\{([\s\S]*?)\}/)?.[1]
    if (!body) throw new Error(`@font-face bulunamadı: ${req.file}`)
    // text= ile alt küme istendiğinde URL uzantısız olur: /l/font?kit=...
    const src = body.match(/url\((https:\/\/[^)]+)\)/)?.[1]
    const weight = body.match(/font-weight:\s*([^;]+);/)?.[1]?.trim() ?? '400'
    const stretch = body.match(/font-stretch:\s*([^;]+);/)?.[1]?.trim()
    if (!src) throw new Error(`woff2 URL bulunamadı: ${req.file}`)
    const bin = Buffer.from(await (await fetch(src, { headers: { 'User-Agent': UA } })).arrayBuffer())
    const name = `${req.file}.woff2`
    writeFileSync(resolve(FONT_DIR, name), bin)
    faces.push({ family: req.family, name, weight, stretch, range: null, kb: bin.length / 1024, preload: true })
    console.log(`✓ ${name}  ${(bin.length / 1024).toFixed(1)} KB  (alt küme: ${req.text.length} karakter)`)
    continue
  }

  const blocks = [...css.matchAll(/\/\*\s*([a-z0-9-]+)\s*\*\/\s*@font-face\s*\{([\s\S]*?)\}/g)]
  for (const [, subset, body] of blocks) {
    if (!req.subsets?.includes(subset)) continue
    const src = body.match(/url\((https:\/\/[^)]+\.woff2)\)/)?.[1]
    const range = body.match(/unicode-range:\s*([^;]+);/)?.[1]?.trim() ?? null
    const weight = body.match(/font-weight:\s*([^;]+);/)?.[1]?.trim() ?? '400'
    const stretch = body.match(/font-stretch:\s*([^;]+);/)?.[1]?.trim()
    if (!src) continue
    const bin = Buffer.from(await (await fetch(src, { headers: { 'User-Agent': UA } })).arrayBuffer())
    const name = `${req.file}-${subset}.woff2`
    writeFileSync(resolve(FONT_DIR, name), bin)
    faces.push({ family: req.family, name, weight, stretch, range, kb: bin.length / 1024, preload: req.file === 'onest-400' })
    console.log(`✓ ${name}  ${(bin.length / 1024).toFixed(1)} KB  weight:${weight}`)
  }
}

const lines = [
  '/* Otomatik üretildi: npm run fonts',
  '   Kaynak: Google Fonts — Archivo, Onest, Spline Sans Mono (SIL Open Font License 1.1)',
  '   Dosyalar yerel olarak barındırılır; çalışma anında harici font isteği yapılmaz. */',
  '',
]
for (const f of faces) {
  lines.push(
    '@font-face {',
    `  font-family: '${f.family}';`,
    '  font-style: normal;',
    `  font-weight: ${f.weight};`,
    ...(f.stretch ? [`  font-stretch: ${f.stretch};`] : []),
    '  font-display: swap;',
    `  src: url('./${f.name}') format('woff2');`,
    ...(f.range ? [`  unicode-range: ${f.range};`] : []),
    '}',
    '',
  )
}
writeFileSync(resolve(FONT_DIR, 'fonts.css'), lines.join('\n'))

const total = faces.reduce((s, f) => s + f.kb, 0)
console.log(`\nToplam: ${total.toFixed(1)} KB · ${faces.length} dosya`)
