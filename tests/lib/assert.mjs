// Küçük test yardımcıları — harici test koşucusu kullanılmaz.
let passed = 0
const failures = []
let group = ''

export function describe(name) {
  group = name
  console.log(`\n\x1b[1m${name}\x1b[0m`)
}

export function ok(condition, label, detail = '') {
  if (condition) {
    passed++
    console.log(`  \x1b[32m✓\x1b[0m ${label}`)
  } else {
    failures.push(`${group} › ${label}${detail ? `\n      ${detail}` : ''}`)
    console.log(`  \x1b[31m✗\x1b[0m ${label}${detail ? `\n      \x1b[31m${detail}\x1b[0m` : ''}`)
  }
}

export function eq(actual, expected, label) {
  ok(
    actual === expected,
    label,
    actual === expected ? '' : `beklenen: ${JSON.stringify(expected)}\n      gerçek : ${JSON.stringify(actual)}`,
  )
}

export function summary(title) {
  console.log(`\n\x1b[1m${title}\x1b[0m`)
  console.log(`  Geçen: ${passed}   Kalan: ${failures.length}`)
  if (failures.length) {
    console.log('\n\x1b[31mBaşarısız kontroller:\x1b[0m')
    failures.forEach((f) => console.log(`  • ${f}`))
    process.exitCode = 1
  }
  return failures.length === 0
}
