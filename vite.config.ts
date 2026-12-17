import { defineConfig } from 'vitest/config'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
// @ts-expect-error plain script
import { pages } from './scripts/pages.mjs'

/** Offline support: save the app itself up front, and fonts or scan data the first time they are used. */
const offline = (): Plugin => ({
  name: 'offline',
  apply: 'build',
  generateBundle(_, bundle) {
    const files = Object.keys(bundle).filter((f) => /\.(js|mjs|css|woff2)$/.test(f) || /(inter|source-sans-3|lato|ibm-plex-sans|source-serif-4|eb-garamond)-latin-(400|700)-(normal|italic)/.test(f))
    const version = createHash('sha256').update(Object.keys(bundle).sort().join()).update(String(Date.now())).digest('hex').slice(0, 10)
    const list = ['./', './icon.svg', './manifest.webmanifest', ...files.map((f) => './' + f)]
    this.emitFile({ type: 'asset', fileName: 'sw.js', source: readFileSync('scripts/sw.js', 'utf8').replace('__VERSION__', version).replace('__FILES__', JSON.stringify(list)) })
  },
})

/** The search and privacy pages: written into the build, and served while developing. */
const infoPages = (): Plugin => ({
  name: 'info-pages',
  generateBundle() { for (const [fileName, source] of Object.entries(pages() as Record<string, string>)) this.emitFile({ type: 'asset', fileName, source }) },
  configureServer(s) {
    s.middlewares.use((q, r, next) => {
      const hit = (pages() as Record<string, string>)[q.url!.slice(1).replace(/\/$/, '/index.html')]
      if (hit && q.url !== '/') { r.setHeader('content-type', q.url!.endsWith('.xml') ? 'text/xml' : 'text/html'); r.end(hit) } else next()
    })
  },
})

export default defineConfig({
  // VS Code can start terminals in "c:\" while Vite resolves files as "C:\"; make them agree.
  root: process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase()),
  base: './',
  // src/i18n holds the JSX runtime that translates the menus.
  plugins: [react({ jsxImportSource: '/src/i18n' }), infoPages(), offline()],
  worker: { format: 'es' },
  // Only used inside a worker, so the dev server would otherwise find it late and reload the page.
  optimizeDeps: { include: ['nspell'] },
  build: { target: 'es2022', chunkSizeWarningLimit: 2500 },
  test: { include: ['tests/*.test.ts'] },
})
