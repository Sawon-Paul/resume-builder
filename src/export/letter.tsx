import { Document, Link, Page, Text, View, pdf } from '@react-pdf/renderer'
import { Document as Docx, Packer, Paragraph, TextRun } from 'docx'
import { prettyUrl, type Resume } from '../model'
import { FONTS, fontStack } from '../pdf/fonts'
import { contactBits } from './text'

export async function letterPdf(r: Resume): Promise<Blob> {
  const d = r.design, b = r.basics, S = Math.max(d.size, 10.5)
  const family = fontStack(d.font, JSON.stringify([{ ...b, photo: '' }, r.letter])) as unknown as string
  return pdf(
    <Document title={[b.name, 'Cover letter'].filter(Boolean).join(' – ')} author={b.name}>
      <Page size={d.page} style={{ fontFamily: family, fontSize: S, lineHeight: 1.5, color: '#1b1f23', padding: Math.max(d.margin, 54) }}>
        <View style={{ borderBottomWidth: 1, borderBottomColor: d.accent, paddingBottom: S, marginBottom: S * 2 }}>
          {b.name ? <Text style={{ fontSize: S * 2, fontWeight: 700, color: d.accent, lineHeight: 1.2 }}>{b.name}</Text> : null}
          <Text style={{ color: '#50575e' }}>
            {contactBits(r).map((c, i) => <Text key={i}>{i ? '  |  ' : ''}{c === b.email ? <Link src={'mailto:' + c} style={{ color: '#50575e', textDecoration: 'none' }}>{c}</Link> : prettyUrl(c)}</Text>)}
          </Text>
        </View>
        {r.letter.text.trim().split(/\n{2,}/).map((p, i) => <Text key={i} style={{ marginBottom: S }}>{p}</Text>)}
      </Page>
    </Document>,
  ).toBlob()
}

export async function letterDocx(r: Resume): Promise<Blob> {
  const d = r.design, b = r.basics, size = Math.round(Math.max(d.size, 10.5) * 2), color = d.accent.slice(1)
  const font = (FONTS[d.font] ?? FONTS.Inter).docx
  const page = d.page === 'A4' ? { width: 11906, height: 16838 } : { width: 12240, height: 15840 }
  return Packer.toBlob(new Docx({
    title: 'Cover letter', creator: b.name || 'Cover letter',
    styles: { default: { document: { run: { font, size } } } },
    sections: [{
      properties: { page: { size: page, margin: { top: 1080, bottom: 1080, left: 1080, right: 1080 } } },
      children: [
        ...(b.name ? [new Paragraph({ children: [new TextRun({ text: b.name, bold: true, size: size * 2, color })] })] : []),
        new Paragraph({ spacing: { after: 400 }, children: [new TextRun({ text: contactBits(r).join('  |  '), color: '50575E' })] }),
        ...r.letter.text.trim().split(/\n{2,}/).map((p) => new Paragraph({ spacing: { after: 200, line: 300 }, children: p.split('\n').map((t, i) => new TextRun({ text: t, break: i ? 1 : 0 })) })),
      ],
    }],
  }))
}
