import JSZip from 'jszip'
import { dateRange, fullUrl, prettyUrl, visible, type Resume } from '../model'
import { FONTS } from '../pdf/fonts'
import { subline } from './text'

export async function toOdt(raw: Resume): Promise<Blob> {
  const r = visible(raw), b = r.basics, d = r.design
  const x = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  const pt = (k: number) => (d.size * k).toFixed(1) + 'pt', gap = (k: number) => (d.size * d.spacing * k).toFixed(1) + 'pt'
  const a = (t: string, u: string) => `<text:a xlink:type="simple" xlink:href="${x(u)}">${x(t)}</text:a>`
  const p = (style: string, inner: string) => `<text:p text:style-name="${style}">${inner}</text:p>`
  const [w, h] = d.page === 'A4' ? [595.3, 841.9] : [612, 792]
  let o = ''
  if (b.name) o += p('Name', x(b.name))
  if (b.title) o += p('Headline', x(b.title))
  o += p('Contact', [b.email && a(b.email, 'mailto:' + b.email), x(b.phone), x(b.location), ...b.links.map((u) => a(prettyUrl(u), fullUrl(u)))].filter(Boolean).join(' | '))
  for (const s of r.sections) {
    o += `<text:h text:style-name="Sec" text:outline-level="1">${x(s.title)}</text:h>`
    for (const t of s.text.split(/\n+/).filter(Boolean)) o += p('Body', x(t))
    for (const e of s.entries) {
      const top = e.title || subline(e), dates = dateRange(e)
      if (top || dates) o += p('Entry', `<text:span text:style-name="B">${x(top)}</text:span>${dates ? `<text:tab/>${x(dates)}` : ''}`)
      if (e.title && subline(e)) o += p('Sub', x(subline(e)))
      if (e.url) o += p('Body', a(prettyUrl(e.url), fullUrl(e.url)))
      if (e.bullets.length) o += `<text:list text:style-name="L">${e.bullets.map((t) => `<text:list-item>${p('Body', x(t))}</text:list-item>`).join('')}</text:list>`
    }
    for (const g of s.groups) o += p('Body', (g.name ? `<text:span text:style-name="B">${x(g.name)}: </text:span>` : '') + x(g.tags.join(', ')))
  }
  const NS = 'xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" xmlns:xlink="http://www.w3.org/1999/xlink" office:version="1.3"'
  const st = (name: string, para: string, text: string, tabs = '') => `<style:style style:name="${name}" style:family="paragraph"><style:paragraph-properties ${para}>${tabs}</style:paragraph-properties><style:text-properties fo:font-family="${(FONTS[d.font] ?? FONTS.Inter).docx}" fo:font-size="${pt(1)}" ${text}/></style:style>`
  const content = `<?xml version="1.0" encoding="UTF-8"?><office:document-content ${NS}><office:automatic-styles>${[
    st('Name', '', `fo:font-weight="bold" fo:color="${d.accent}"`).replace(`fo:font-size="${pt(1)}"`, `fo:font-size="${pt(2.3)}"`),
    st('Headline', '', '').replace(`fo:font-size="${pt(1)}"`, `fo:font-size="${pt(1.2)}"`),
    st('Contact', '', 'fo:color="#50575e"'),
    st('Sec', `fo:margin-top="${gap(1.25)}" fo:margin-bottom="${gap(0.4)}" fo:border-bottom="0.75pt solid ${d.accent}" fo:keep-with-next="always"`, `fo:font-weight="bold" fo:color="${d.accent}"`).replace(`fo:font-size="${pt(1)}"`, `fo:font-size="${pt(1.2)}"`),
    st('Body', `fo:margin-bottom="${gap(0.15)}"`, ''),
    st('Entry', `fo:margin-top="${gap(0.5)}" fo:keep-with-next="always"`, '', `<style:tab-stops><style:tab-stop style:position="${(w - d.margin * 2).toFixed(1)}pt" style:type="right"/></style:tab-stops>`),
    st('Sub', '', 'fo:font-style="italic"'),
  ].join('')}<style:style style:name="B" style:family="text"><style:text-properties fo:font-weight="bold"/></style:style><text:list-style style:name="L"><text:list-level-style-bullet text:level="1" text:bullet-char="•"><style:list-level-properties text:list-level-position-and-space-mode="label-alignment"><style:list-level-label-alignment text:label-followed-by="listtab" fo:text-indent="-13pt" fo:margin-left="13pt"/></style:list-level-properties></text:list-level-style-bullet></text:list-style></office:automatic-styles><office:body><office:text>${o}</office:text></office:body></office:document-content>`
  const styles = `<?xml version="1.0" encoding="UTF-8"?><office:document-styles ${NS}><office:automatic-styles><style:page-layout style:name="P"><style:page-layout-properties fo:page-width="${w}pt" fo:page-height="${h}pt" fo:margin="${d.margin}pt"/></style:page-layout></office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="P"/></office:master-styles></office:document-styles>`
  const zip = new JSZip()
  zip.file('mimetype', 'application/vnd.oasis.opendocument.text', { compression: 'STORE' })
  zip.file('content.xml', content)
  zip.file('styles.xml', styles)
  zip.file('META-INF/manifest.xml', `<?xml version="1.0" encoding="UTF-8"?><manifest:manifest xmlns:manifest="urn:oasis:names:tc:opendocument:xmlns:manifest:1.0" manifest:version="1.3"><manifest:file-entry manifest:full-path="/" manifest:media-type="application/vnd.oasis.opendocument.text"/><manifest:file-entry manifest:full-path="content.xml" manifest:media-type="text/xml"/><manifest:file-entry manifest:full-path="styles.xml" manifest:media-type="text/xml"/></manifest:manifest>`)
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.oasis.opendocument.text', compression: 'DEFLATE' })
}
