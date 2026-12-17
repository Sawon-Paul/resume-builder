import type { Design, Resume } from '../model'
import { pdfjs } from '../import/pdf'
import { renderPdf } from './render'

async function pages(r: Resume): Promise<number> {
  const doc = await pdfjs.getDocument({ data: await (await renderPdf(r)).arrayBuffer() }).promise
  const n = doc.numPages
  await doc.loadingTask.destroy()
  return n
}

/** The roomiest layout that still fits one page, or null when the text is simply too long. Text never goes below 9 pt. */
export async function fitOnePage(r: Resume): Promise<Design | null> {
  const d = r.design
  const at = (k: number): Design => ({
    ...d,
    size: Math.round((d.size - Math.max(0, d.size - 9) * k) * 2) / 2,
    spacing: +(d.spacing - Math.max(0, d.spacing - 0.6) * k).toFixed(2),
    margin: Math.round(d.margin - Math.max(0, d.margin - 30) * k),
  })
  if ((await pages({ ...r, design: at(1) })) > 1) return d.oneLine ? null : fitOnePage({ ...r, design: { ...d, oneLine: true } })
  let best = 1
  for (let lo = 0, hi = 1, i = 0; i < 4; i++) {
    const k = (lo + hi) / 2
    if ((await pages({ ...r, design: at(k) })) === 1) best = hi = k
    else lo = k
  }
  return at(best)
}
