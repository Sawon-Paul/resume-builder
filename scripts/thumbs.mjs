// Draws the template pictures from the real templates. Run after changing a template: npm run thumbs
import { mkdirSync, writeFileSync } from 'node:fs'
import { launch, openApp } from '../tests/harness.mjs'
mkdirSync('public/templates', { recursive: true })
const browser = await launch()
const page = await openApp(browser)
const shots = await page.evaluate(async () => {
  const [{ TEMPLATES }, { sampleResume, newSection, newEntry }, { renderPdf }, { pdfjs, renderPage }] = await Promise.all(['/src/pdf/templates.ts', '/src/model.ts', '/src/pdf/render.tsx', '/src/import/pdf.ts'].map((u) => import(u)))
  const out = {}
  for (const t of TEMPLATES) {
    const r = sampleResume()
    r.design = { ...r.design, page: 'A4', template: t.id, font: t.font, accent: t.accent, size: t.size, spacing: t.spacing, margin: t.margin }
    if (t.form === 'ja') {
      const job = r.sections.find((s) => s.type === 'experience').entries, edu = r.sections.find((s) => s.type === 'education').entries
      Object.assign(r.basics, { name: '山田 花子', furigana: 'やまだ はなこ', birth: '1995-04-12', location: '東京都新宿区西新宿1-2-3', phone: '03-0000-0000', email: 'hanako@example.com', links: [], wishes: '貴社の規定に従います。' })
      Object.assign(edu[0], { org: '青葉大学', title: '経済学部', start: 'Apr 2014', end: 'Mar 2018' })
      Object.assign(job[0], { org: '株式会社みどり商事', title: '営業部', start: 'Apr 2021', end: 'Present' })
      Object.assign(job[1], { org: '株式会社さくら物流', title: '', start: 'Apr 2018', end: 'Mar 2021' })
      r.sections = r.sections.filter((s) => ['summary', 'experience', 'education', 'certifications'].includes(s.type))
      r.sections.find((s) => s.type === 'summary').text = '営業として五年間、新規のお客様を担当してまいりました。前職の経験を活かし、貴社の成長に貢献したいと考えております。'
      r.sections.find((s) => s.type === 'certifications').entries = [{ ...edu[0], id: 'c1', title: '普通自動車第一種運転免許', org: '', start: '', end: 'Aug 2016', bullets: [] }]
    }
    if (t.academic) {
      Object.assign(r.basics, { title: 'Lecturer in Operations Research' })
      r.sections.splice(2, 0, newSection('publications', { entries: [newEntry({ title: 'Okafor, M. and Hale, R. (2023). Scheduling under uncertain demand. Journal of Sample Studies, 12(3), 45–61.' }), newEntry({ title: 'Okafor, M. (2021). Queues in small warehouses. Example Review, 8(1), 10–22.' })] }))
    }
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
