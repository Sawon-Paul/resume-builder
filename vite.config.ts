import { defineConfig } from 'vitest/config'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'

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

export default defineConfig({
  // VS Code can start terminals in "c:\" while Vite resolves files as "C:\"; make them agree.
  root: process.cwd().replace(/^[a-z]:/, (d) => d.toUpperCase()),
  base: './',
  plugins: [react(), offline()],
  build: { target: 'es2022', chunkSizeWarningLimit: 2500 },
  test: { include: ['tests/*.test.ts'] },
})
