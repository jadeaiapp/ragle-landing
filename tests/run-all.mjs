// Tüm test takımını sırayla çalıştırır.
// Canlı site için:  node tests/run-all.mjs --url=https://jadeaiapp.github.io/ragle-landing/
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = resolve(fileURLToPath(import.meta.url), '..')
const url = process.argv.find((a) => a.startsWith('--url='))

// İçerik testi yalnızca yerel derleme çıktısını denetler
const suites = [
  ['İçerik tutarlılığı', 'content.test.mjs', false],
  ['E2E', 'e2e.test.mjs', true],
  ['Erişilebilirlik', 'a11y.test.mjs', true],
  ['Responsive + ekran görüntüleri', 'screenshots.mjs', true],
]

const run = (file, args) =>
  new Promise((done) => {
    const p = spawn(process.execPath, [resolve(HERE, file), ...args], { stdio: 'inherit' })
    p.on('close', (code) => done(code ?? 1))
  })

let failed = 0
for (const [name, file, acceptsUrl] of suites) {
  console.log(`\n\x1b[44m\x1b[97m  ${name}  \x1b[0m`)
  const code = await run(file, acceptsUrl && url ? [url] : [])
  if (code !== 0) failed++
}

console.log(
  failed === 0
    ? '\n\x1b[42m\x1b[30m  TÜM TESTLER GEÇTİ  \x1b[0m\n'
    : `\n\x1b[41m\x1b[97m  ${failed} test paketi başarısız  \x1b[0m\n`,
)
process.exit(failed === 0 ? 0 : 1)
