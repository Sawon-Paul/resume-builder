import JSZip from 'jszip'
import { isTableHead, tableLines } from './table'
import { finish, line, ReadError, type Line, type Source } from './lines'

const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
const parseXml = (s: string) => new DOMParser().parseFromString(s, 'application/xml')
const kids = (e: Element, name: string) => [...e.children].filter((c) => c.localName === name)
const kid = (e: Element | undefined | null, name: string) => (e ? kids(e, name)[0] : undefined)
const val = (e: Element | undefined | null, a = 'val') => e?.getAttributeNS(W, a) ?? e?.getAttribute('w:' + a) ?? undefined

export async function readDocx(data: ArrayBuffer): Promise<Source> {
  const zip = await JSZip.loadAsync(data)
  const main = zip.file('word/document.xml')
  if (!main) throw new ReadError('This file is not a Word document.')

  // Styles: we only need size, bold and whether it is a heading.
  const styles = new Map<string, { based?: string; size?: number; bold?: boolean; heading: boolean; list: boolean }>()
  let baseSize = 11
  const sx = await zip.file('word/styles.xml')?.async('string')
  if (sx) {
    const d = parseXml(sx)
    const def = d.getElementsByTagNameNS(W, 'rPrDefault')[0]
    baseSize = +(val(def?.getElementsByTagNameNS(W, 'sz')[0]) ?? 22) / 2
    for (const st of d.getElementsByTagNameNS(W, 'style')) {
      const name = val(kid(st, 'name')) ?? ''
      const rp = kid(st, 'rPr')
      styles.set(val(st, 'styleId') ?? '', {
        based: val(kid(st, 'basedOn')),
        size: kid(rp, 'sz') ? +val(kid(rp, 'sz'))! / 2 : undefined,
        bold: kid(rp, 'b') ? !/^(0|false)$/.test(val(kid(rp, 'b')) ?? '1') : undefined,
        heading: /^heading [1-3]$/i.test(name),
        list: /^list (bullet|number|paragraph)/i.test(name) && !!kid(kid(st, 'pPr'), 'numPr'),
      })
    }
  }
  const resolve = (id?: string) => {
    const o = { size: undefined as number | undefined, bold: undefined as boolean | undefined, heading: false, list: false }
    for (let i = 0; id && i < 12; i++) {
      const st = styles.get(id)
      if (!st) break
      o.size ??= st.size; o.bold ??= st.bold; o.heading ||= st.heading; o.list ||= st.list
      id = st.based
    }
    return o
  }

  const lines: Line[] = []
  function paragraph(p: Element) {
    const pp = kid(p, 'pPr')
    const st = resolve(val(kid(pp, 'pStyle')) ?? 'Normal')
    const numId = val(kid(kid(pp, 'numPr'), 'numId'))
    const bullet = (numId !== undefined ? numId !== '0' : st.list) && !st.heading
    let text = '', boldChars = 0, size = 0
    const boxes: Element[] = []
    const emit = () => {
      if (text.trim()) lines.push(line(text, { bullet, heading: st.heading, size: size || st.size || baseSize, bold: boldChars > text.trim().length * 0.5 }))
      text = ''; boldChars = 0; size = 0
    }
    const walk = (n: Element) => {
      for (const c of n.children) {
        const nm = c.localName
        if (nm === 'r') {
          const rp = kid(c, 'rPr')
          if (kid(rp, 'vanish')) continue
          const rs = resolve(val(kid(rp, 'rStyle')))
          const b = kid(rp, 'b') ? !/^(0|false)$/.test(val(kid(rp, 'b')) ?? '1') : rs.bold ?? st.bold ?? false
          const caps = !!kid(rp, 'caps') && !/^(0|false)$/.test(val(kid(rp, 'caps')) ?? '1')
          const sz = kid(rp, 'sz') ? +val(kid(rp, 'sz'))! / 2 : rs.size ?? st.size ?? baseSize
          for (const t of c.children) {
            if (t.localName === 't') {
              const s = caps ? t.textContent!.toUpperCase() : t.textContent!
              text += s
              if (s.trim()) size = Math.max(size, sz)
              if (b) boldChars += s.length
            } else if (t.localName === 'tab') text += '\t'
            else if (t.localName === 'br' || t.localName === 'cr') emit()
            else if (t.localName === 'noBreakHyphen') text += '-'
            else if (t.localName === 'sym') text += ' '
            else if (t.localName === 'AlternateContent' || t.localName === 'drawing' || t.localName === 'pict') {
              // Text boxes: read the modern copy only, the fallback repeats it.
              const root = kid(t, 'Choice') ?? t
              const b0 = root.getElementsByTagNameNS(W, 'txbxContent')
              if (b0.length) boxes.push(b0[0])
            }
          }
        } else if (['hyperlink', 'ins', 'smartTag', 'sdt', 'sdtContent', 'fldSimple'].includes(nm)) walk(c)
      }
    }
    walk(p)
    emit()
    boxes.forEach(block)
  }
  function block(root: Element) {
    for (const c of root.children) {
      if (c.localName === 'p') paragraph(c)
      else if (c.localName === 'tbl') {
        const trs = kids(c, 'tr')
        const text = (cell: Element) => [...cell.getElementsByTagNameNS(W, 't')].map((x) => x.textContent).join('')
        const grid = trs.map((row) => kids(row, 'tc').map(text))
        // With a blank or merged row first, the header can be the second one.
        const top = grid.slice(0, 2).findIndex(isTableHead)
        if (top >= 0 && grid.length > top + 1) { lines.push(...tableLines(grid[top], grid.slice(top + 1), baseSize)); continue }
        for (const row of trs) {
          // A short row is "title | date"; anything longer is a layout table read cell by cell.
          const cells = kids(row, 'tc')
          const from = lines.length
          const perCell = cells.map((cell) => { const s = lines.length; block(cell); return lines.length - s })
          if (cells.length > 1 && perCell.every((n) => n <= 1)) {
            const part = lines.splice(from)
            if (part.length) lines.push({ ...part[0], text: part.map((l) => l.text).join('\t') })
          }
        }
      } else if (['sdt', 'sdtContent', 'ins', 'customXml'].includes(c.localName)) block(c)
    }
  }
  // Contact details often live in the page header.
  for (const f of Object.keys(zip.files).filter((n) => /^word\/header\d*\.xml$/.test(n)).sort()) {
    const before = lines.map((l) => l.text)
    const at = lines.length
    block(parseXml(await zip.file(f)!.async('string')).documentElement)
    const fresh = lines.splice(at).filter((l) => !before.includes(l.text))
    lines.push(...fresh)
  }
  const doc = parseXml(await main.async('string'))
  block(doc.getElementsByTagNameNS(W, 'body')[0])

  const links: string[] = []
  const rels = await zip.file('word/_rels/document.xml.rels')?.async('string')
  if (rels) for (const r of parseXml(rels).getElementsByTagName('Relationship')) if (/hyperlink$/.test(r.getAttribute('Type') ?? '')) links.push(r.getAttribute('Target') ?? '')
  return { lines: finish(lines), links }
}

export async function readOdt(data: ArrayBuffer): Promise<Source> {
  const zip = await JSZip.loadAsync(data)
  const xml = await zip.file('content.xml')?.async('string')
  if (!xml) throw new ReadError('This file is not an OpenDocument text file.')
  const doc = parseXml(xml)
  const stylesXml = await zip.file('styles.xml')?.async('string')
  const st = new Map<string, { parent?: string; size?: number; bold?: boolean }>()
  for (const d of [stylesXml ? parseXml(stylesXml) : null, doc]) {
    for (const e of d?.getElementsByTagName('style:style') ?? []) {
      const tp = e.getElementsByTagName('style:text-properties')[0]
      const size = parseFloat(tp?.getAttribute('fo:font-size') ?? '')
      const w = tp?.getAttribute('fo:font-weight')
      st.set(e.getAttribute('style:name') ?? '', { parent: e.getAttribute('style:parent-style-name') ?? undefined, size: size || undefined, bold: w ? w === 'bold' || +w >= 600 : undefined })
    }
  }
  const resolve = (id: string | null) => {
    let size: number | undefined, bold: boolean | undefined
    for (let i = 0; id && i < 12; i++) { const x = st.get(id); if (!x) break; size ??= x.size; bold ??= x.bold; id = x.parent ?? null }
    return { size, bold }
  }
  const lines: Line[] = [], links: string[] = []
  const para = (p: Element, bullet: boolean) => {
    const base = resolve(p.getAttribute('text:style-name'))
    let text = '', boldChars = 0, size = 0
    const walk = (n: Node, b: boolean, z: number) => {
      for (const c of n.childNodes) {
        if (c.nodeType === 3) { text += c.textContent; if (b) boldChars += c.textContent!.length; if (c.textContent!.trim()) size = Math.max(size, z); continue }
        const e = c as Element
        if (e.localName === 'tab') text += '\t'
        else if (e.localName === 's') text += ' '
        else if (e.localName === 'line-break') text += '\n'
        else {
          const href = e.getAttribute?.('xlink:href')
          if (e.localName === 'a' && href) links.push(href)
          const r = resolve(e.getAttribute?.('text:style-name') ?? null)
          walk(e, r.bold ?? b, r.size ?? z)
        }
      }
    }
    walk(p, base.bold ?? false, base.size ?? 11)
    const bold = boldChars > text.trim().length * 0.5
    for (const t of text.split('\n')) lines.push(line(t, { bullet, size, bold, heading: p.localName === 'h' && +(p.getAttribute('text:outline-level') ?? 1) <= 3 }))
  }
  const walk = (n: Element, bullet: boolean) => {
    for (const c of n.children) {
      if (c.localName === 'p' || c.localName === 'h') para(c, bullet)
      else walk(c, bullet || c.localName === 'list')
    }
  }
  const body = doc.getElementsByTagName('office:text')[0]
  if (body) walk(body, false)
  return { lines: finish(lines), links }
}
