// Copies the OCR engine next to the site so it is served from our own domain.
import { copyFileSync, mkdirSync } from 'node:fs'
mkdirSync('public/ocr', { recursive: true })
copyFileSync('node_modules/tesseract.js/dist/worker.min.js', 'public/ocr/worker.min.js')
for (const v of ['lstm', 'simd-lstm', 'relaxedsimd-lstm']) copyFileSync(`node_modules/tesseract.js-core/tesseract-core-${v}.wasm.js`, `public/ocr/tesseract-core-${v}.wasm.js`)
