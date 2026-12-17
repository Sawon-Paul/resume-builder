import type { Resume } from '../model'

export type Format = 'pdf' | 'docx' | 'odt' | 'rtf' | 'txt' | 'md' | 'html' | 'png' | 'jpg' | 'json' | 'jsonresume'
export const FORMATS: { id: Format; label: string; note: string }[] = [
  { id: 'pdf', label: 'PDF', note: 'Best for applying' },
  { id: 'docx', label: 'Word (.docx)', note: 'Editable, one column' },
  { id: 'odt', label: 'OpenDocument (.odt)', note: 'LibreOffice, Google Docs' },
  { id: 'rtf', label: 'Rich text (.rtf)', note: 'Opens almost anywhere' },
  { id: 'txt', label: 'Plain text (.txt)', note: 'For pasting into forms' },
  { id: 'html', label: 'Web page (.html)', note: 'Put it on your own site' },
  { id: 'md', label: 'Markdown (.md)', note: 'For GitHub and notes' },
  { id: 'png', label: 'Picture (.png)', note: 'For sharing, not applying' },
  { id: 'jpg', label: 'Picture (.jpg)', note: 'Smaller picture' },
  { id: 'json', label: 'Backup (.json)', note: 'Keeps everything, load it here later' },
  { id: 'jsonresume', label: 'JSON Resume', note: 'Open standard for other tools' },
]

export async function exportAs(r: Resume, f: Format): Promise<{ blob: Blob; name: string }> {
  const base = ((r.basics.name ? r.basics.name + ' Resume' : r.name) || 'Resume').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').trim()
  const text = (s: string, type: string) => new Blob([s], { type: type + ';charset=utf-8' })
  const T = () => import('./text')
  switch (f) {
    case 'pdf': return { blob: await (await import('../pdf/render')).renderPdf(r), name: base + '.pdf' }
    case 'docx': return { blob: await (await import('./docx')).toDocx(r), name: base + '.docx' }
    case 'odt': return { blob: await (await import('./odt')).toOdt(r), name: base + '.odt' }
    case 'rtf': return { blob: new Blob([(await T()).toRtf(r)], { type: 'application/rtf' }), name: base + '.rtf' }
    case 'txt': return { blob: text((await T()).toText(r), 'text/plain'), name: base + '.txt' }
    case 'md': return { blob: text((await T()).toMarkdown(r), 'text/markdown'), name: base + '.md' }
    case 'html': return { blob: text((await T()).toHtml(r), 'text/html'), name: base + '.html' }
    case 'json': return { blob: text(JSON.stringify(r, null, 2), 'application/json'), name: base + ' backup.json' }
    case 'jsonresume': return { blob: text(JSON.stringify((await T()).toJsonResume(r), null, 2), 'application/json'), name: base + ' (JSON Resume).json' }
    case 'png': case 'jpg': return { blob: await picture(r, f), name: `${base}.${f}` }
  }
}

/** All pages in one picture, stacked. */
async function picture(r: Resume, f: 'png' | 'jpg'): Promise<Blob> {
  const [{ renderPdf }, { pdfjs, renderPage }] = await Promise.all([import('../pdf/render'), import('../import/pdf')])
  const doc = await pdfjs.getDocument({ data: await (await renderPdf(r)).arrayBuffer() }).promise
  const pages: HTMLCanvasElement[] = []
  for (let n = 1; n <= doc.numPages; n++) pages.push(await renderPage(doc, n, 2.5))
  const out = document.createElement('canvas')
  out.width = pages[0].width
  out.height = pages.reduce((h, p) => h + p.height, 0)
  const ctx = out.getContext('2d')!
  let y = 0
  for (const p of pages) { ctx.drawImage(p, 0, y); y += p.height }
  await doc.loadingTask.destroy()
  return new Promise((ok, no) => out.toBlob((b) => (b ? ok(b) : no(new Error('The picture could not be made.'))), f === 'png' ? 'image/png' : 'image/jpeg', 0.92))
}

export function download(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000)
}
