import { Document, Image, Page, Text, View } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import { prettyUrl, visible, type Entry, type Resume } from '../model'
import { parseDate } from '../lib/dates'
import { fontStack } from './fonts'

const LINE = 0.75
const INK = '#111111'
const LABELS = '履歴書年月日現在ふりがな氏名生まれ満歳住所電話番号メール写真貼付縦横学歴・職歴入学卒業入社退社以上免許資格志望の動機、特技、自己PRなど本人希望記入欄に至る取得　：（）'

type Row = [year: string, month: string, text: string, align?: 'center' | 'right']

/** The Japanese standard form, filled from the same data as every other template. */
export function Rirekisho({ resume }: { resume: Resume }) {
  const r = visible(resume)
  const b = r.basics
  const font = fontStack('Inter', LABELS + JSON.stringify([{ ...b, photo: '' }, r.sections])) as unknown as string
  const now = new Date()
  const birth = /^(\d{4})\D+(\d{1,2})\D+(\d{1,2})/.exec(b.birth)
  const before = birth && (now.getMonth() + 1 < +birth[2] || (now.getMonth() + 1 === +birth[2] && now.getDate() < +birth[3]))
  const age = birth ? now.getFullYear() - +birth[1] - (before ? 1 : 0) : 0
  const of = (type: string) => r.sections.filter((s) => s.type === type).flatMap((s) => s.entries)
  const at = (d: string) => {
    const p = parseDate(d)
    return p && !p.now ? { y: String(p.y), m: p.m ? String(p.m) : '', k: p.y * 12 + (p.m ?? 1) } : null
  }
  const rows = (list: Entry[], from: string, to: string): Row[] => list
    .flatMap((e) => {
      const s = at(e.start), z = at(e.end), name = [e.org, e.title].filter(Boolean).join('　')
      const out: { k: number; row: Row }[] = []
      if (s) out.push({ k: s.k, row: [s.y, s.m, `${name}　${from}`] })
      if (z) out.push({ k: z.k, row: [z.y, z.m, `${s ? e.org || e.title : name}　${to}`] })
      return s || z ? out : [{ k: 0, row: ['', '', name] as Row }]
    })
    .sort((p, q) => p.k - q.k)
    .map((x) => x.row)
  const work = of('experience')
  const history: Row[] = [
    ['', '', '学　歴', 'center'], ...rows(of('education'), '入学', '卒業'),
    ['', '', '職　歴', 'center'], ...rows(work, '入社', '退社'),
    ...(work.some((e) => parseDate(e.end)?.now) ? [['', '', '現在に至る'] as Row] : []),
    ['', '', '以　上', 'right'],
  ]
  const certs: Row[] = of('certifications').map((e) => {
    const d = at(e.end) ?? at(e.start)
    return [d?.y ?? '', d?.m ?? '', `${e.title}　取得`]
  })
  const pad = (a: Row[], n: number): Row[] => [...a, ...Array.from({ length: Math.max(0, n - a.length) }, (): Row => ['', '', ''])]
  const skills = r.sections.filter((s) => s.type === 'skills' || s.type === 'languages').flatMap((s) => s.groups.map((g) => (g.name ? g.name + '：' : '') + g.tags.join('、')))
  const summary = r.sections.filter((s) => s.type === 'summary').map((s) => s.text).join('\n')

  const frame = { borderWidth: 1.5, borderColor: INK } as const
  const cell = { padding: 5, borderRightWidth: LINE, borderColor: INK, textAlign: 'center' } as const
  const table = (title: string, list: Row[]) => (
    <View style={{ ...frame, marginTop: 12 }}>
      {[['年', '月', title, 'center'] as Row, ...list].map(([y, m, t, align], i) => (
        <View key={i} wrap={false} style={{ flexDirection: 'row', borderTopWidth: i ? LINE : 0, borderColor: INK, minHeight: 23 }}>
          <Text style={{ ...cell, width: 52 }}>{y}</Text>
          <Text style={{ ...cell, width: 34 }}>{m}</Text>
          <Text style={{ padding: 5, flex: 1, textAlign: align ?? 'left' }}>{t}</Text>
        </View>
      ))}
    </View>
  )
  const box = (title: string, body: ReactNode, h: number) => (
    <View wrap={false} style={{ ...frame, marginTop: 12, minHeight: h }}>
      <Text style={{ padding: 5, borderBottomWidth: LINE, borderColor: INK }}>{title}</Text>
      <View style={{ padding: 7 }}>{body}</View>
    </View>
  )
  const row = (label: string, v: string, size = 10, first = false) => (
    <View style={{ flexDirection: 'row', borderTopWidth: first ? 0 : LINE, borderColor: INK, padding: 5, minHeight: 24, alignItems: 'center' }}>
      <Text style={{ width: 62, fontSize: 8.5 }}>{label}</Text>
      <Text style={{ flex: 1, fontSize: size, lineHeight: size > 12 ? 1.8 : 1.35 }}>{v}</Text>
    </View>
  )
  return (
    <Document title={[b.name, '履歴書'].filter(Boolean).join(' ')} author={b.name} language="ja">
      <Page size="A4" style={{ fontFamily: font, fontSize: 10, lineHeight: 1.35, color: INK, padding: 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end' }}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 5 }}>
              <Text style={{ fontSize: 19, lineHeight: 1.9, fontWeight: 700, letterSpacing: 8 }}>履歴書</Text>
              <Text style={{ fontSize: 9 }}>{`${now.getFullYear()}年 ${now.getMonth() + 1}月 ${now.getDate()}日現在`}</Text>
            </View>
            <View style={frame}>
              {row('ふりがな', b.furigana, 9, true)}
              {row('氏　名', b.name, 17)}
              {row('生年月日', birth ? `${birth[1]}年 ${+birth[2]}月 ${+birth[3]}日生　（満 ${age}歳）` : '')}
            </View>
          </View>
          <View style={{ width: 85, height: 113, borderWidth: LINE, borderColor: INK, alignItems: 'center', justifyContent: 'center' }}>
            {b.photo && b.showPhoto
              ? <Image src={b.photo} style={{ width: 83, height: 111, objectFit: 'cover' }} />
              : <Text style={{ fontSize: 8, color: '#666666', textAlign: 'center' }}>{'写真貼付\n縦 40mm\n横 30mm'}</Text>}
          </View>
        </View>
        <View style={{ ...frame, marginTop: 6 }}>
          {row('現住所', b.location, 10, true)}
          {row('電話番号', b.phone)}
          {row('メール', [b.email, ...b.links.map(prettyUrl)].filter(Boolean).join('　'))}
        </View>
        {table('学歴・職歴', pad(history, 12))}
        {table('免許・資格', pad(certs, 4))}
        {box('志望の動機、特技、自己PRなど', <>{summary ? <Text>{summary}</Text> : null}{skills.map((s, i) => <Text key={i}>{s}</Text>)}</>, 110)}
        {box('本人希望記入欄', <Text>{b.wishes}</Text>, 70)}
      </Page>
    </Document>
  )
}
