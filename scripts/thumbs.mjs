// Draws the template pictures from the real templates. Run after changing a template: npm run thumbs
import { mkdirSync, writeFileSync } from 'node:fs'
import { launch, openApp } from '../tests/harness.mjs'
mkdirSync('public/templates', { recursive: true })
const browser = await launch()
const page = await openApp(browser)
const shots = await page.evaluate(async () => {
  const [{ TEMPLATES }, { sampleResume }, { renderPdf }, { pdfjs, renderPage }] = await Promise.all(['/src/pdf/templates.ts', '/src/model.ts', '/src/pdf/render.tsx', '/src/import/pdf.ts'].map((u) => import(u)))
  const out = {}
  for (const t of TEMPLATES) {
    const r = sampleResume()
    r.design = { ...r.design, page: 'A4', template: t.id, font: t.font, accent: t.accent, size: t.size, spacing: t.spacing, margin: t.margin }
    const doc = await pdfjs.getDocument({ data: await (await renderPdf(r)).arrayBuffer() }).promise
    const big = await renderPage(doc, 1, 2.2)
    const c = document.createElement('canvas')
    c.width = 480; c.height = 679
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(big, 0, 0, 480, 679)
    out[t.id] = { png: c.toDataURL('image/png').split(',')[1], pages: doc.numPages }
  }
  return out
})
for (const [id, s] of Object.entries(shots)) { writeFileSync(`public/templates/${id}.png`, Buffer.from(s.png, 'base64')); console.log(id, s.pages, 'page(s)') }
if (page.errors.length) console.log(page.errors)
await browser.close()
process.exit(0)
