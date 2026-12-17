import * as pdfjs from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { headingType } from './parse'
import { isTableHead, tableLines } from './table'
import { finish, isBulletGlyph, splitBullet, type Line, type Source } from './lines'

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl
export { pdfjs }

interface Seg { text: string; x: number; r: number; y: number; h: number; bold: boolean; /** weight of the last words, when the line starts bold and ends plain */ tail?: boolean }
interface Row extends Seg { segs: Seg[]; /** already worked out, such as a table row */ lines?: Line[] }

/** Merge raw text items on one baseline into words and runs; a wide gap starts a new segment. */
function toRows(items: Seg[]): Row[] {
  items.sort((a, b) => b.y - a.y || a.x - b.x)
  const rows: Seg[][] = []
  for (const it of items) {
    const row = rows.findLast((r) => Math.abs(r[0].y - it.y) < Math.max(2, Math.min(r[0].h, it.h) * 0.45))
    if (row) row.push(it); else rows.push([it])
  }
  return rows.map((row) => {
    row.sort((a, b) => a.x - b.x)
    const segs: Seg[] = []
    for (const it of row) {
      const p = segs.at(-1)
      const gap = p ? it.x - p.r : Infinity
      if (!p) segs.push({ ...it })
      else if (gap > Math.max(it.h, p.h) * 1.6 && !isBulletGlyph(p.text)) segs.push({ ...it })
      else {
        // Some PDFs draw the same text twice to fake bold.
        if (it.text === p.text && Math.abs(it.x - p.x) < 1.5) { p.bold = true; continue }
        const space = gap > Math.min(it.h, p.h) * 0.14 && !/\s$/.test(p.text) && !/^\s/.test(it.text)
        const weight = p.text.length
        p.text += (space ? ' ' : '') + it.text
        p.r = Math.max(p.r, it.r)
        p.h = Math.max(p.h, it.h)
        p.bold = weight > 2 ? p.bold : it.bold
        p.tail = it.bold
      }
    }
    return asRow(segs)
  })
}
const asRow = (segs: Seg[]): Row => ({
  ...segs[0], tail: segs.at(-1)!.tail ?? segs.at(-1)!.bold, segs, r: Math.max(...segs.map((s) => s.r)), h: Math.max(...segs.map((s) => s.h)),
  text: segs.map((s) => s.text).join('\t'),
})

/** Letters set apart for looks ("N A D I A"): the drawing commands still know where the words end. */
function respace(items: Seg[], ops: { fnArray: number[]; argsArray: any[] }) {
  const wide = items.filter((s) => /^(?:\S ){2,}\S$/.test(s.text.trim()))
  if (!wide.length) return
  let drawn = ''
  ops.fnArray.forEach((fn, i) => { if (fn === pdfjs.OPS.showText) drawn += ops.argsArray[i][0].map((g: any) => (typeof g === 'number' ? '' : g?.unicode ?? '')).join('') })
  for (const s of wide) {
    const letters = s.text.trim().split(' ')
    const m = new RegExp(letters.map((c) => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*')).exec(drawn)
    const found = m?.[0].replace(/\s+/g, ' ')
    // If the drawing commands space every letter too, they say nothing new.
    s.text = found && found !== letters.join(' ') ? found : letters.join('')
  }
}

/** Take education and job tables out of the page and put finished lines in their place. */
function tables(items: Seg[]): Row[] {
  const rows: Seg[][] = []
  for (const it of [...items].sort((a, b) => b.y - a.y || a.x - b.x)) {
    const row = rows.at(-1)
    if (row && Math.abs(row[0].y - it.y) < 3) row.push(it); else rows.push([it])
  }
  const cells = (row: Seg[]) => {
    const out: Seg[] = []
    for (const it of row.sort((a, b) => a.x - b.x)) {
      const p = out.at(-1)
      if (p && it.x - p.r < it.h * 0.35) { p.text += (it.x - p.r > it.h * 0.1 ? ' ' : '') + it.text; p.r = it.r } else out.push({ ...it })
    }
    return out
  }
  const done: Row[] = []
  for (let i = 0; i < rows.length; i++) {
    let head = cells(rows[i]), skip = 1
    if (!isTableHead(head.map((c) => c.text))) {
      // "Name of / Examination": a heading row written on two lines
      const more = head.length >= 3 && rows[i + 1] && rows[i][0].y - rows[i + 1][0].y < head[0].h * 2 ? cells([...rows[i + 1]]) : []
      if (!more.length || !more.every((m) => head.some((c) => m.x < c.r && m.r > c.x))) continue
      head = head.map((c) => { const m = more.find((q) => q.x < c.r && q.r > c.x); return m ? { ...c, text: c.text + ' ' + m.text, x: Math.min(c.x, m.x), r: Math.max(c.r, m.r) } : c })
      if (!isTableHead(head.map((c) => c.text))) continue
      skip = 2
    }
    // The columns are the strips that text never crosses. Stop at the first row that breaks them.
    let cols = head.map((c) => [c.x, c.r])
    const found: { row: Seg[]; gap: number }[] = []
    let j = i + skip
    for (; j < rows.length; j++) {
      const row = cells([...rows[j]])
      const gap = rows[j - 1][0].y - rows[j][0].y
      if (gap > head[0].h * 4 || isBulletGlyph(row[0].text) || (row.length === 1 && headingType(row[0].text))) break
      // Give each cell the column it sits under. A centred heading may not overlap its values: then take the nearest free one.
      const over = row.map((c) => cols.flatMap((k, n) => (c.x < k[1] && c.r > k[0] ? [n] : [])))
      if (over.some((o) => o.length > 1)) break
      const at = row.map((c, n) => over[n][0] ?? cols.map((k, m) => [Math.max(k[0] - c.r, c.x - k[1]), m]).filter(([, m]) => !over.some((o) => o[0] === m)).sort((x, y) => x[0] - y[0])[0]?.[1] ?? -1)
      if (at.some((n, k) => n < 0 || (k > 0 && n < at[k - 1]))) break
      cols = cols.map((k, n) => row.reduce((u, c, m) => (at[m] === n ? [Math.min(u[0], c.x), Math.max(u[1], c.r)] : u), k))
      found.push({ row, gap })
    }
    // Lines inside one cell sit closer together than table rows do.
    const gaps = found.slice(1).map((f) => f.gap), low = Math.min(...gaps), high = Math.max(...gaps)
    const near = high > low * 1.12 ? (low + high) / 2 : 0
    const year = /\b(?:19|20)\d\d\b/
    const body: string[][] = []
    for (const { row, gap } of found) {
      const put = cols.map((c) => row.filter((s) => s.x < c[1] && s.r > c[0]).map((s) => s.text).join(' '))
      const last = body.at(-1)
      const again = put.some((t, k) => year.test(t) && year.test(last?.[k] ?? '')) // a second year means a second row
      if (last && !again && (gap < near || (put.filter(Boolean).length <= cols.length / 2 && gap < head[0].h * 1.5))) put.forEach((t, k) => { if (t) last[k] = (last[k] + ' ' + t).trim() })
      else body.push(put)
    }
    if (!body.length) continue
    const used = new Set(rows.slice(i, j).flat())
    for (let k = items.length - 1; k >= 0; k--) if (used.has(items[k])) items.splice(k, 1)
    const seg: Seg = { ...head[0], r: head.at(-1)!.r }
    done.push({ ...seg, segs: [seg], lines: tableLines(head.map((c) => c.text), body, head[0].h) })
    i = j - 1
  }
  return done
}

type M = [number, number, number, number, number, number]
const mul = (a: M, b: M): M => [a[0] * b[0] + a[2] * b[1], a[1] * b[0] + a[3] * b[1], a[0] * b[2] + a[2] * b[3], a[1] * b[2] + a[3] * b[3], a[0] * b[4] + a[2] * b[5] + a[4], a[1] * b[4] + a[3] * b[5] + a[5]]

/** Browsers and design tools draw list bullets as little shapes, not text. Find them and add real ones. */
function drawnBullets(ops: { fnArray: number[]; argsArray: any[] }, items: Seg[]): Seg[] {
  const O = pdfjs.OPS
  let m: M = [1, 0, 0, 1, 0, 0]
  const stack: M[] = []
  const dots: { x: number; r: number; y: number }[] = []
  ops.fnArray.forEach((fn, i) => {
    const a = ops.argsArray[i]
    if (fn === O.save) stack.push(m)
    else if (fn === O.restore) m = stack.pop() ?? m
    else if (fn === O.transform) m = mul(m, a as M)
    else if (fn === O.paintFormXObjectBegin) { stack.push(m); if (a?.[0]) m = mul(m, a[0] as M) }
    else if (fn === O.paintFormXObjectEnd) m = stack.pop() ?? m
    else if (fn === O.constructPath && a?.[2]) {
      const b = a[2]
      const px = (x: number, y: number) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
      const [p, q] = [px(b[0], b[1]), px(b[2], b[3])]
      const w = Math.abs(p[0] - q[0]), h = Math.abs(p[1] - q[1])
      if (w > 1.2 && w < 8 && Math.abs(w - h) < 1.2) dots.push({ x: Math.min(p[0], q[0]), r: Math.max(p[0], q[0]), y: (p[1] + q[1]) / 2 })
    }
  })
  const out: Seg[] = []
  for (const d of dots) {
    // Several dots side by side are a rating, not a list.
    if (dots.some((o) => o !== d && Math.abs(o.y - d.y) < 2 && Math.abs(o.x - d.x) > 2 && Math.abs(o.x - d.x) < 16)) continue
    const t = items.filter((s) => d.y > s.y - s.h * 0.2 && d.y < s.y + s.h && s.x > d.r - 0.5 && s.x - d.r < 26).sort((a, b) => a.x - b.x)[0]
    if (t && !isBulletGlyph(t.text) && !out.some((o) => Math.abs(o.x - d.x) < 2 && Math.abs(o.y - t.y) < 2)) out.push({ text: '•', x: d.x, r: d.r, y: t.y, h: t.h, bold: t.bold })
  }
  return out
}

/** Find the empty vertical strip between two text columns, or null for a one-column page. */
function findGutter(rows: Row[], width: number): number | null {
  const segs = rows.flatMap((r) => r.segs)
  let best: { x: number; score: number } | null = null
  for (let x = width * 0.2; x < width * 0.8; x += 2) {
    let cross = 0
    const left: Seg[] = [], right: Seg[] = []
    for (const s of segs) {
      if (s.r < x - 3) left.push(s)
      else if (s.x > x + 3) right.push(s)
      else cross++
    }
    if (left.length < 6 || right.length < 6 || cross > rows.length * 0.12) continue
    // Right-aligned dates also leave a gap, but a real column has a shared left edge.
    const edges = new Map<number, number>()
    for (const s of right) { const k = Math.round(s.x / 4); edges.set(k, (edges.get(k) ?? 0) + 1) }
    let shared = 0
    for (const [k, n] of edges) shared = Math.max(shared, n + (edges.get(k + 1) ?? 0))
    const ends = new Map<number, number>()
    for (const s of right) { const k = Math.round(s.r / 4); ends.set(k, (ends.get(k) ?? 0) + 1) }
    let flush = 0
    for (const [k, n] of ends) flush = Math.max(flush, n + (ends.get(k + 1) ?? 0))
    if (shared < right.length * 0.4 || flush > shared) continue
    const textual = (a: Seg[]) => a.reduce((n, s) => n + s.text.length, 0)
    if (textual(right) / right.length < 9 || textual(left) / left.length < 6) continue
    const edge = Math.min(...right.map((s) => s.x))
    const clear = edge - Math.max(...left.map((s) => s.r))
    const score = -cross * 100 + clear
    if (!best || score > best.score) best = { x: edge - 3, score } // just before the right column, so a longer line on the next page still fits the left one
  }
  return best?.x ?? null
}

/** Put a page into reading order: full-width rows first, then each column top to bottom. */
interface Block { side: 'full' | 'left' | 'right'; rows: Row[] }
function columns(rows: Row[], width: number, before: number | null): { blocks: Block[]; gutter: number | null } {
  // A long heading beside its text wraps too: "Professional / Summary". Put it back on its first line.
  rows = rows.map((r) => ({ ...r, segs: [...r.segs] }))
  for (let i = 0; i < rows.length; i++) {
    const a = rows[i].segs[0]
    if (!a || rows[i].segs.length < 2 || !a.bold) continue
    const below: { row: Row; seg: Seg }[] = []
    for (const row of rows.slice(i + 1, i + 7)) { const s = row.segs[0]; if (s && s.bold && Math.abs(s.x - a.x) < 2 && Math.abs(s.h - a.h) < 0.5 && s.r < rows[i].segs[1].x) below.push({ row, seg: s }); if (below.length === 2) break }
    for (const n of [2, 1]) {
      const text = [a.text, ...below.slice(0, n).map((b) => b.seg.text)].join(' ')
      if (below.length < n || headingType(below[0].seg.text) && headingType(a.text) || !headingType(text)) continue
      rows[i] = asRow([{ ...a, text }, ...rows[i].segs.slice(1)])
      for (const b of below.slice(0, n)) b.row.segs.shift()
      break
    }
  }
  rows = rows.filter((r) => r.segs.length).map((r) => (r.lines ? r : asRow(r.segs)))
  // Headings set beside their text ("Skills | Python, Go") are not a column of their own.
  const beside = (r: Row) => r.segs.length > 1 && headingType(r.segs[0].text) !== null
  const heads = rows.filter(beside)
  // In a real sidebar the same left edge also carries ordinary lines.
  const others = heads.length ? rows.slice(rows.indexOf(heads[0])).filter((r) => !beside(r) && Math.abs(r.x - heads[0].x) < 4).length : 0
  if (heads.length >= 2 && others < heads.length) return { gutter: null, blocks: [{ side: 'full', rows: rows.flatMap((r) => (beside(r) ? [{ ...asRow(r.segs.slice(0, 1)), bold: true, y: r.y + 0.01 }, asRow(r.segs.slice(1))] : [r])) }] }
  // A later page keeps the columns of the one before it while everything fits them.
  const fits = before !== null && rows.every((r) => r.segs.every((s) => s.r < before + 1 || s.x > before - 1))
  let g = fits && rows.some((r) => r.segs.some((s) => s.x > before! - 1 && s.x < before! + 12)) ? before : findGutter(rows, width)
  // On later pages one column is often empty: keep the previous page's columns if everything still fits them.
  if (g === null && fits) g = before
  if (g === null) return { gutter: null, blocks: [{ side: 'full', rows }] }
  const out: Block[] = []
  let full: Row[] = [], left: Row[] = [], right: Row[] = []
  const flush = () => { for (const [side, c] of [['full', full], ['left', left], ['right', right]] as const) if (c.length) out.push({ side, rows: c }); full = []; left = []; right = [] }
  for (const row of rows) {
    const l = row.segs.filter((s) => s.r < g! + 1), r = row.segs.filter((s) => s.x > g! - 1)
    if (l.length + r.length < row.segs.length) {
      if (left.length || right.length) flush()
      full.push(row)
    } else {
      if (l.length) left.push(asRow(l))
      if (r.length) right.push(asRow(r))
    }
  }
  flush()
  return { blocks: out, gutter: g }
}

/** Join wrapped lines back into the paragraphs and bullets the author wrote. */
function unwrap(rows: Row[]): Line[] {
  if (!rows.length) return []
  const colR = Math.max(...rows.map((r) => r.r)), colX = Math.min(...rows.map((r) => r.x))
  const width = colR - colX
  const out: (Line & { tail: boolean; x: number; tx: number; r: number; y: number; lead: number; rows: number; done?: boolean })[] = []
  for (const row of rows) {
    if (row.lines) { out.push(...row.lines.map((l) => ({ ...l, tail: l.bold, x: row.x, tx: row.x, r: 0, y: row.y, lead: 0, rows: 9, done: true }))); continue }
    const b = splitBullet(row.text)
    // Where the words start, after the bullet glyph.
    const tx = b.bullet ? row.x + row.h * 0.9 : row.x
    const p = out.at(-1)
    const gap = p ? p.y - row.y : 0
    const sameStyle = p && Math.abs(p.size - row.h) < 0.7 && (p.tail === row.bold || p.bullet)
    const tight = p && gap > 0 && gap < row.h * 2 && (p.rows < 2 || gap < p.lead * 1.25)
    const reached = p && p.r > colR - Math.max(width * 0.16, row.text.split(/\s/)[0].length * row.h * 0.55)
    // A bold line is usually a title of its own, unless its next word truly had no room.
    const full = p && p.r + row.text.split(/\s/)[0].length * row.h * 0.5 > colR
    if (p && !p.done && sameStyle && tight && !b.bullet && !row.text.includes('\t') && !/^[^:,.]{2,32}: /.test(row.text) && (
      (p.bullet && row.x > p.x + 2.5) ||
      (!p.bullet && reached && !p.text.includes('\t') && p.text.length > 45 && (!p.tail || full) && Math.abs(row.x - p.tx) < 3)
    )) {
      p.text += (/\w-$/.test(p.text) && /^[a-z]/.test(row.text) ? '' : ' ') + row.text
      p.r = row.r; p.y = row.y; p.tail = row.tail ?? row.bold; p.lead = gap; p.rows++
      continue
    }
    out.push({ text: row.text, tail: row.tail ?? row.bold, bullet: b.bullet, bold: row.bold, size: row.h, heading: false, x: row.x, tx, r: row.r, y: row.y, lead: gap, rows: 1 })
  }
  return out.map(({ text, bullet, bold, size, heading }) => ({ text, bullet, bold, size, heading }))
}

export async function readPdf(data: ArrayBuffer, onScan?: (pages: HTMLCanvasElement[]) => Promise<Line[]>): Promise<Source> {
  const doc = await pdfjs.getDocument({ data: new Uint8Array(data), fontExtraProperties: true }).promise
  const lines: Line[] = [], links: string[] = []
  let chars = 0
  // A column carries on over the page: read all of the left one, then all of the right one.
  let left: Line[] = [], right: Line[] = [], gutter: number | null = null
  const flush = () => { lines.push(...left, ...right); left = []; right = [] }
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n)
    const { width } = page.getViewport({ scale: 1 })
    const ops = await page.getOperatorList() // also loads the fonts, so their names can be read below
    const content = await page.getTextContent()
    const bold = new Map<string, boolean>()
    const isBold = (f: string) => {
      if (!bold.has(f)) {
        let name = ''
        try { const o: any = page.commonObjs.get(f); name = o?.name ?? ''; if (o?.bold || o?.black) name += ' Bold' } catch { /* font unavailable */ }
        bold.set(f, /bold|black|heavy|semib|demi|-bd|CMBX/i.test(name))
      }
      return bold.get(f)!
    }
    const items: Seg[] = []
    for (const it of content.items as any[]) {
      if (!it.str || !it.str.trim()) continue
      const [a, b, , , x, y] = it.transform
      if (Math.abs(b) > Math.abs(a)) continue // rotated decoration
      items.push({ text: it.str, x, r: x + it.width, y, h: it.height || Math.abs(a), bold: isBold(it.fontName) })
      chars += it.str.trim().length
    }
    respace(items, ops)
    items.push(...drawnBullets(ops, items))
    const grids = tables(items)
    const cols = columns([...toRows(items), ...grids].sort((a, b) => b.y - a.y), width, gutter)
    if (cols.gutter === null || gutter === null || Math.abs(cols.gutter - gutter) > 25) flush()
    gutter = cols.gutter
    for (const b of cols.blocks) {
      if (b.side === 'full') { flush(); lines.push(...unwrap(b.rows)) }
      else (b.side === 'left' ? left : right).push(...unwrap(b.rows))
    }
    for (const a of await page.getAnnotations()) if (a.url) links.push(a.url)
  }
  flush()
  if (chars < 40 * doc.numPages && onScan) {
    const pages: HTMLCanvasElement[] = []
    for (let n = 1; n <= Math.min(doc.numPages, 5); n++) pages.push(await renderPage(doc, n, 2.6))
    const scanned = await onScan(pages)
    await doc.loadingTask.destroy()
    return { lines: finish(scanned), links, scanned: true }
  }
  await doc.loadingTask.destroy()
  return { lines: finish(lines), links }
}

export async function renderPage(doc: pdfjs.PDFDocumentProxy, n: number, scale: number, canvas = document.createElement('canvas')) {
  const page = await doc.getPage(n)
  const viewport = page.getViewport({ scale })
  canvas.width = Math.round(viewport.width)
  canvas.height = Math.round(viewport.height)
  await page.render({ canvas, viewport }).promise
  return canvas
}
