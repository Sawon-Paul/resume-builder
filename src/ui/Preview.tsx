import { useEffect, useRef, useState } from 'react'
import type { Resume } from '../model'
import { UNSUPPORTED } from '../pdf/fonts'
import { pdfjs, renderPage } from '../import/pdf'
import { renderPdf } from '../pdf/render'

/** Shows the actual PDF, so what you see is what you download. */
export function Preview({ resume, onPages, onFit }: { resume: Resume; onPages: (n: number) => void; onFit?: () => void }) {
  const holder = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<'busy' | 'ok' | 'error'>('busy')
  const [count, setCount] = useState(1)
  const first = useRef(true)
  // Only what's printed matters: renaming the file must not redraw.
  const key = JSON.stringify([resume.basics, resume.sections, resume.design])

  useEffect(() => {
    let stop = false
    const t = setTimeout(async () => {
      setState('busy')
      try {
        const blob = await renderPdf(resume)
        if (stop) return
        const doc = await pdfjs.getDocument({ data: await blob.arrayBuffer() }).promise
        const n = doc.numPages
        const scale = (Math.min(820, holder.current?.clientWidth || 700) / 595) * Math.min(2, devicePixelRatio || 1)
        const pages: HTMLCanvasElement[] = []
        for (let i = 1; i <= n && !stop; i++) pages.push(await renderPage(doc, i, Math.max(1.3, scale)))
        await doc.loadingTask.destroy()
        if (stop) return
        pages.forEach((c, i) => { c.setAttribute('role', 'img'); c.setAttribute('aria-label', `Page ${i + 1} of your resume`) })
        holder.current?.replaceChildren(...pages)
        setCount(n)
        onPages(n)
        setState('ok')
      } catch (e) {
        console.error(e)
        if (!stop) setState('error')
      }
    }, first.current ? 0 : 350)
    first.current = false
    return () => { stop = true; clearTimeout(t) }
  }, [key])

  const a4 = resume.design.page === 'A4'
  return (
    <div className="preview" data-state={state} role="region" aria-label="Preview" tabIndex={0}>
      <p className="meta" role="status">{state === 'error' ? 'The preview could not be drawn. Undo your last change to get it back.' : `${count} page${count > 1 ? 's' : ''}, ${a4 ? 'A4' : 'US Letter'}`}</p>
      {count === 2 && state !== 'error' && onFit ? <p className="meta"><button className="btn sm" onClick={onFit}>Fit to one page</button></p> : null}
      {UNSUPPORTED.test(key) ? <p className="warn">Some of your text uses a script the PDF fonts here can’t draw yet. The Word download will show it correctly.</p> : null}
      {/* React must not manage these children: the canvases are swapped in by hand. */}
      <div className="pages" ref={holder} style={{ minHeight: 400 }} />
    </div>
  )
}
