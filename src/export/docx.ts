import { AlignmentType, BorderStyle, Document, ExternalHyperlink, HeadingLevel, ImageRun, LevelFormat, Packer, Paragraph, ShadingType, TabStopType, TextRun, type ParagraphChild } from 'docx'
import { dateRange, fullUrl, prettyUrl, visible, type Resume } from '../model'
import { templateOf } from '../pdf/templates'
import { FONTS } from '../pdf/fonts'
import { inkOn } from '../pdf/Document'
import { subline } from './text'

/** Always one column with real Word headings and lists: easy to edit and safe for hiring software. */
export async function toDocx(raw: Resume): Promise<Blob> {
  const r = visible(raw), b = r.basics, d = r.design, t = templateOf(d.template)
  const color = d.accent.slice(1), hp = (k: number) => Math.round(d.size * k * 2), gap = (k: number) => Math.round(d.size * d.spacing * k * 20)
  const page = d.page === 'A4' ? { width: 11906, height: 16838 } : { width: 12240, height: 15840 }
  const margin = d.margin * 20
  const right = page.width - margin * 2
  const centered = t.header === 'center', band = t.header === 'band'
  const alignment = centered ? AlignmentType.CENTER : AlignmentType.LEFT
  const shading = band ? { type: ShadingType.CLEAR, color: 'auto', fill: color } : undefined
  const bandInk = band ? inkOn(d.accent).slice(1) : undefined
  const soft = bandInk ?? '50575E'
  const run = (text: string, o: object = {}) => new TextRun({ text, ...o })
  const link = (text: string, href: string, c = soft) => new ExternalHyperlink({ link: href, children: [run(text, { color: c })] })
  const out: Paragraph[] = []

  if (b.photo && b.showPhoto) {
    const bytes = Uint8Array.from(atob(b.photo.split(',')[1]), (c) => c.charCodeAt(0))
    out.push(new Paragraph({ alignment, shading, children: [new ImageRun({ type: b.photo.startsWith('data:image/png') ? 'png' : 'jpg', data: bytes, transformation: { width: 84, height: 84 } })] }))
  }
  if (b.name) out.push(new Paragraph({ heading: HeadingLevel.TITLE, alignment, shading, children: [run(b.name, { bold: true, size: hp(2.3), color: bandInk ?? (centered ? '1B1F23' : color) })] }))
  if (b.title) out.push(new Paragraph({ alignment, shading, children: [run(b.title, { size: hp(1.2), color: bandInk })] }))
  const c: ParagraphChild[] = []
  const add = (x: ParagraphChild) => { if (c.length) c.push(run('  |  ', { color: soft })); c.push(x) }
  if (b.email) add(link(b.email, 'mailto:' + b.email))
  if (b.phone) add(run(b.phone, { color: soft }))
  if (b.location) add(run(b.location, { color: soft }))
  for (const u of b.links) add(link(prettyUrl(u), fullUrl(u)))
  if (c.length) out.push(new Paragraph({ alignment, shading, spacing: { before: gap(0.3) }, children: c }))

  for (const s of r.sections) {
    out.push(new Paragraph({
      heading: HeadingLevel.HEADING_1, keepNext: true, spacing: { before: gap(1.25), after: gap(0.4) },
      border: t.heading === 'caps' || t.heading === 'boxed' ? undefined : { bottom: { style: BorderStyle.SINGLE, size: 6, color, space: 2 } },
      shading: t.heading === 'boxed' ? { type: ShadingType.CLEAR, color: 'auto', fill: color } : undefined,
      children: [run(s.title, { bold: true, size: hp(1.15), color: t.heading === 'boxed' ? inkOn(d.accent).slice(1) : color, allCaps: t.heading === 'caps' })],
    }))
    for (const p of s.text.split(/\n+/).filter(Boolean)) out.push(new Paragraph({ spacing: { after: gap(0.3) }, children: [run(p)] }))
    s.entries.forEach((e, i) => {
      const top = e.title || subline(e), dates = dateRange(e)
      if (top || dates) out.push(new Paragraph({
        keepNext: !!e.bullets.length || !!(e.title && subline(e)), spacing: { before: i ? gap(0.7) : 0 }, tabStops: [{ type: TabStopType.RIGHT, position: right }],
        children: [run(top, { bold: true }), ...(dates ? [run('\t' + dates, { color: '50575E' })] : [])],
      }))
      if (e.title && subline(e)) out.push(new Paragraph({ keepNext: !!e.bullets.length, children: [run(subline(e), { italics: true })] }))
      if (e.url) out.push(new Paragraph({ children: [link(prettyUrl(e.url), fullUrl(e.url), color)] }))
      for (const x of e.bullets) out.push(new Paragraph({ numbering: { reference: 'bullets', level: 0 }, spacing: { before: gap(0.15) }, children: [run(x)] }))
    })
    for (const g of s.groups) out.push(new Paragraph({ spacing: { after: gap(0.15) }, children: [...(g.name ? [run(g.name + ': ', { bold: true })] : []), run(g.tags.join(', '))] }))
  }
  const font = (FONTS[d.font] ?? FONTS.Inter).docx
  return Packer.toBlob(new Document({
    creator: b.name || 'Resume', title: [b.name, 'Resume'].filter(Boolean).join(' – '),
    styles: { default: { document: { run: { font, size: hp(1), color: '1B1F23' }, paragraph: { spacing: { line: 264 } } }, title: { run: { font } }, heading1: { run: { font } } } },
    numbering: { config: [{ reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 260, hanging: 260 } } } }] }] },
    sections: [{ properties: { page: { size: page, margin: { top: margin, bottom: margin, left: margin, right: margin } } }, children: out }],
  }))
}
