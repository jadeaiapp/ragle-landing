// dist/ klasörünü GitHub Pages ile aynı alt dizin (base path) altında sunar.
// Böylece testler gerçek yayın koşullarını (subpath + varlık yolları) doğrular.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { existsSync, statSync } from 'node:fs'
import { extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(fileURLToPath(import.meta.url), '../../../dist')
export const BASE = '/ragle-landing'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
}

export function startServer(port = 4331) {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', `http://localhost:${port}`)
      let pathname = decodeURIComponent(url.pathname)

      if (pathname === BASE) {
        res.writeHead(301, { Location: `${BASE}/` })
        return res.end()
      }
      if (!pathname.startsWith(`${BASE}/`)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
        return res.end(`404 — alt dizin dışı istek: ${pathname}`)
      }

      let rel = pathname.slice(BASE.length + 1)
      if (rel === '' || rel.endsWith('/')) rel += 'index.html'

      let file = join(ROOT, rel)
      if (!file.startsWith(ROOT)) {
        res.writeHead(403)
        return res.end('403')
      }
      if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
      if (!existsSync(file) && existsSync(`${file}.html`)) file = `${file}.html`

      if (!existsSync(file)) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
        return res.end(`404 — bulunamadı: ${rel}`)
      }

      const body = await readFile(file)
      res.writeHead(200, {
        'Content-Type': MIME[extname(file)] ?? 'application/octet-stream',
        'Cache-Control': 'no-store',
      })
      res.end(body)
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end(String(err))
    }
  })

  return new Promise((ok) => server.listen(port, () => ok({ server, url: `http://localhost:${port}${BASE}/` })))
}
