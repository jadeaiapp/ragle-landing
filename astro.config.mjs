// @ts-check
import { defineConfig } from 'astro/config'

// GitHub Pages alt dizin yayını: https://jadeaiapp.github.io/ragle-landing/
// BASE_PATH ortam değişkeni ile kök yayına (örn. gerçek alan adı) geçilebilir.
const base = process.env.BASE_PATH ?? '/ragle-landing'

export default defineConfig({
  site: 'https://jadeaiapp.github.io',
  base,
  trailingSlash: 'ignore',
  build: { assets: 'assets', inlineStylesheets: 'auto' },
  compressHTML: true,
  devToolbar: { enabled: false },
  vite: {
    build: {
      assetsInlineLimit: 2048,
    },
  },
})
