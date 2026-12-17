import { sanitize, uid, type Resume } from '../model'
import { line, finish, ReadError, type Line, type Source } from './lines'
import { missingWords, parseResume } from './parse'
import { fromJson } from './json'

export interface Imported { resume: Resume; notes: string[]; /** a backup of several resumes */ all?: Resume[] }

export const ACCEPT = '.pdf,.docx,.odt,.rtf,.txt,.md,.html,.htm,.json,.png,.jpg,.jpeg,.webp'

/** Read text out of pictures. Runs on the device; the language data is served with the site. */
async function ocr(images: (Blob | HTMLCanvasElement)[], progress: (s: string) => void): Promise<Line[]> {
  const { createWorker } = await import('tesseract.js')
  const base = new URL(import.meta.env.BASE_URL + 'ocr/', location.href).href
  const worker = await createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base, langPath: base, gzip: true })
  try {
    const lines: Line[] = []
    for (const [i, raw] of images.entries()) {
      const img = await enlarge(raw)
      progress(`Reading text from the picture (page ${i + 1} of ${images.length})`)
      const { data } = await worker.recognize(img, {}, { blocks: true })
      for (const b of data.blocks ?? []) for (const p of b.paragraphs) for (const [li, l] of p.lines.entries()) {
        const w = l.words.filter((x) => x.confidence > 25 || /[\p{L}\p{N}]{3}/u.test(x.text)) // a misread word can be corrected, a dropped one can't
        if (!w.length) continue
        let text = ''
        w.forEach((x, k) => {
          const gap = k ? x.bbox.x0 - w[k - 1].bbox.x1 : 0
          text += (k ? (gap > (l.bbox.y1 - l.bbox.y0) * 1.8 ? '\t' : ' ') : '') + x.text
        })
        // Bullets are usually misread as one of these.
        text = text.replace(/^(?:[•*«»©®¢°]|[eo](?= [A-Z]))\s*/, '• ')
        // Put a wrapped paragraph back on one line.
        const up = p.lines[li - 1], prev = lines.at(-1)
        if (up && prev && !text.startsWith('• ') && !text.includes('\t') && !prev.text.includes('\t') && prev.text.length > 60 && up.bbox.x1 > b.bbox.x1 - (b.bbox.x1 - b.bbox.x0) * 0.15 && l.bbox.x0 - up.bbox.x0 < (l.bbox.y1 - l.bbox.y0) * 3) {
          prev.text += ' ' + text
          continue
        }
        lines.push(line(text, { size: Math.round(l.rowAttributes?.rowHeight ?? l.bbox.y1 - l.bbox.y0) }))
      }
    }
    return mergeOcr(lines)
  } finally { await worker.terminate() }
}

/** The reader needs letters about 30 pixels tall; screenshots are usually half that. */
async function enlarge(img: Blob | HTMLCanvasElement): Promise<HTMLCanvasElement> {
  if (img instanceof HTMLCanvasElement) return img
  const b = await createImageBitmap(img).catch(() => { throw new ReadError('That picture is damaged and can’t be opened.') })
  const k = Math.min(3, Math.max(1, 2000 / b.width))
  const c = document.createElement('canvas')
  c.width = Math.round(b.width * k)
  c.height = Math.round(b.height * k)
  const x = c.getContext('2d')!
  x.imageSmoothingQuality = 'high'
  x.fillStyle = '#fff'
  x.fillRect(0, 0, c.width, c.height)
  x.drawImage(b, 0, 0, c.width, c.height)
  return c
}

/** Measured heights wobble between lines, so snap them to body size unless clearly bigger; join wrapped bullets. */
function mergeOcr(lines: Line[]): Line[] {
  const sorted = lines.map((l) => l.size).sort((a, b) => a - b)
  const mid = sorted[sorted.length >> 1] || 1
  const out: Line[] = []
  for (const l of lines) {
    const size = l.size > mid * 1.35 ? (11 * l.size) / mid : 11
    const p = out.at(-1)
    if (p && p.text.startsWith('• ') && /^[a-z]/.test(l.text)) p.text += ' ' + l.text
    else out.push({ ...l, size })
  }
  return out
}

export async function importFile(file: File, progress: (s: string) => void = () => {}): Promise<Imported> {
  if (file.size > 25e6) throw new ReadError('That file is larger than 25 MB. Try a smaller copy.')
  if (!file.size) throw new ReadError('That file is empty.')
  const ext = file.name.split('.').pop()!.toLowerCase()
  const name = file.name.replace(/\.[^.]+$/, '') || 'Imported resume'
  const data = await file.arrayBuffer()
  const head = new TextDecoder('latin1').decode(data.slice(0, 1024))
  progress('Reading your file')

  if (ext === 'json') {
    let raw: unknown
    try { raw = JSON.parse(await file.text()) } catch { throw new ReadError('That JSON file is damaged and can’t be read.') }
    const many = (raw as { resumes?: unknown } | null)?.resumes
    if (Array.isArray(many) && many.length) {
      const all = many.filter((x) => Array.isArray(x?.sections)).map((x) => sanitize(x))
      if (all.length) return { resume: all[0], notes: [], all }
    }
    return { resume: fromJson(raw, name), notes: [] }
  }
  let src: Source
  // Trust the content over the extension: renamed files are common.
  if (head.includes('%PDF-')) {
    const { readPdf } = await import('./pdf')
    try { src = await readPdf(data, (pages) => ocr(pages, progress)) }
    catch (e: any) {
      if (e?.name === 'PasswordException') throw new ReadError('That PDF is locked with a password. Save a copy without the password, then upload it.')
      if (e?.name === 'InvalidPDFException') throw new ReadError('That PDF is damaged and can’t be opened.')
      throw e
    }
  } else if (head.startsWith('PK')) {
    const { readDocx, readOdt } = await import('./office')
    src = /opendocument\.text/.test(head) || ext === 'odt' ? await readOdt(data) : await readDocx(data)
  } else if (head.startsWith('{\\rtf')) src = (await import('./text')).readRtf(new TextDecoder('latin1').decode(data))
  else if (head.startsWith('\xD0\xCF\x11\xE0')) throw new ReadError('That is an old Word file (.doc). Open it in Word or Google Docs, save it as .docx, then upload it.')
  else if (/^(png|jpe?g|webp)$/.test(ext)) { progress('Getting the text reader ready'); src = { lines: finish(await ocr([file], progress)), links: [], scanned: true } }
  else if (ext === 'html' || ext === 'htm' || /^\s*<(!doctype html|html)/i.test(head)) src = (await import('./text')).readHtml(await file.text())
  else if (ext === 'md') src = (await import('./text')).readMarkdown(await file.text())
  else if (ext === 'txt') src = (await import('./text')).readText(await file.text())
  else throw new ReadError(`.${ext} files aren’t supported. Use PDF, Word (.docx), ODT, RTF, text, HTML, JSON or a picture.`)
  return finishImport(src, name)
}

export async function importText(text: string): Promise<Imported> {
  return finishImport((await import('./text')).readText(text), 'Pasted resume')
}

function finishImport(src: Source, name: string): Imported {
  if (src.lines.length < 3) throw new ReadError('No readable text was found in that file.')
  const resume = parseResume(src, name)
  const notes: string[] = []
  if (src.scanned) notes.push('This was a scan or picture, so some letters may have been misread. Check names, dates and numbers.')
  if (!resume.sections.some((s) => s.type !== 'custom' && s.type !== 'summary')) notes.push('No section headings were recognised, so the text was kept together. Move it into sections as needed.')
  const lost = missingWords(src, resume)
  if (lost.length) notes.push(`These words from your file weren’t placed: ${lost.slice(0, 12).join(', ')}${lost.length > 12 ? ` and ${lost.length - 12} more` : ''}.`)
  return { resume, notes }
}

export const cloneResume = (r: Resume): Resume => sanitize({ ...structuredClone(r), id: uid(), name: r.name + ' (copy)', updatedAt: Date.now() })
