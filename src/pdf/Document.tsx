import { Document, Image, Link, Page, Text, View } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import { dateRange, fullUrl, prettyUrl, visible, type Entry, type Resume, type Section } from '../model'
import { templateOf } from './templates'
import { Rirekisho } from './Rirekisho'
import { fontStack } from './fonts'

const INK = '#1b1f23'
const SOFT = '#50575e'

/** Black or white, whichever reads better on the colour. */
export function inkOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? INK : '#ffffff'
}

const SIDE = new Set(['skills', 'languages', 'interests', 'certifications', 'awards'])

export function ResumeDocument({ resume }: { resume: Resume }) {
  return templateOf(resume.design.template).form === 'ja' ? <Rirekisho resume={resume} /> : <Standard resume={resume} />
}

/** Letters beyond Latin, Greek and Cyrillic stand taller and need more room per line. */
const tall = (t: string) => /[\u0590-\u1fff\u3000-\ud7af]/.test(t.replace(/[\u1e00-\u1fff]/g, ''))

function Standard({ resume }: { resume: Resume }) {
  const r = visible(resume)
  const d = r.design, b = r.basics, t = templateOf(d.template)
  const family = fontStack(d.font, JSON.stringify([{ ...b, photo: '' }, r.sections]))
  // Mostly Arabic letters: mirror the page.
  const all = JSON.stringify([b.name, b.title, r.sections.map((s) => [s.title, s.text, s.entries.map((e) => [e.title, e.org, e.bullets])])])
  const rtl = (all.match(/[\u0600-\u06ff\u0750-\u077f]/gu) ?? []).length > (all.match(/[A-Za-z]/g) ?? []).length
  const way = rtl ? ({ direction: 'rtl', textAlign: 'right' } as const) : {}
  const row = rtl ? 'row-reverse' : 'row'
  const S = d.size, G = d.spacing * S
  const sided = t.layout !== 'single'
  const photo = b.photo && b.showPhoto ? <Image src={b.photo} style={{ width: S * 6.4, height: S * 6.4, objectFit: 'cover', borderRadius: S * 0.4 }} /> : null

  const contact: { text: string; href?: string }[] = [
    b.email && { text: b.email, href: 'mailto:' + b.email },
    b.phone && { text: b.phone, href: 'tel:' + b.phone.replace(/[^\d+]/g, '') },
    b.location && { text: b.location },
    ...b.links.map((u) => ({ text: prettyUrl(u), href: fullUrl(u) })),
  ].filter(Boolean) as { text: string; href?: string }[]
  const item = (c: { text: string; href?: string }, color: string) => (c.href ? <Link src={c.href} style={{ color, textDecoration: 'none' }}>{c.text}</Link> : c.text)

  const onBand = t.header === 'band' ? inkOn(d.accent) : null
  const centered = t.header === 'center'
  const nameColor = onBand ?? (centered ? INK : d.accent)
  const line = (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: G * 0.4, justifyContent: centered ? 'center' : rtl ? 'flex-end' : 'flex-start' }}>
      {contact.map((c, i) => <Text key={i} style={{ fontSize: S * 0.95, color: onBand ?? SOFT }}>{item(c, onBand ?? SOFT)}{i < contact.length - 1 ? '  |  ' : ''}</Text>)}
    </View>
  )
  const name = (
    <>
      {b.name ? <Text style={{ fontSize: S * 2.3, fontWeight: 700, color: nameColor, lineHeight: tall(b.name) ? 1.75 : 1.15, ...way, textAlign: centered ? 'center' : rtl ? 'right' : 'left' }}>{b.name}</Text> : null}
      {b.title ? <Text style={{ fontSize: S * 1.2, color: onBand ?? INK, marginTop: G * 0.2, ...(tall(b.title) ? { lineHeight: 1.75 } : {}), ...way, textAlign: centered ? 'center' : rtl ? 'right' : 'left' }}>{b.title}</Text> : null}
    </>
  )
  const header: ReactNode = t.header === 'split' && !sided
    ? (
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: S * 2, paddingBottom: G * 0.8, borderBottomWidth: 1.5, borderBottomColor: d.accent }}>
        <View style={{ flex: 1 }}>{name}</View>
        <View style={{ maxWidth: '45%', alignItems: 'flex-end' }}>{contact.map((c, i) => <Text key={i} style={{ fontSize: S * 0.92, color: SOFT, textAlign: 'right' }}>{item(c, SOFT)}</Text>)}</View>
        {photo}
      </View>
    )
    : (
      <View style={{
        flexDirection: centered && photo ? 'column' : 'row', alignItems: 'center', gap: S * 1.2,
        ...(onBand ? { backgroundColor: d.accent, marginTop: -d.margin, marginHorizontal: -d.margin, paddingHorizontal: d.margin, paddingVertical: d.margin * 0.6, marginBottom: G * 0.3 } : {}),
      }}>
        {centered ? photo : null}
        <View style={{ flex: centered && photo ? undefined : 1 }}>{name}{sided || !contact.length ? null : line}</View>
        {centered ? null : photo}
      </View>
    )

  const heading = (s: { title: string }, side = false) => {
    const style = t.heading
    if (style === 'boxed') return <Text minPresenceAhead={S * 4} style={{ fontSize: S * 1.05, fontWeight: 700, color: inkOn(d.accent), backgroundColor: d.accent, paddingVertical: S * 0.2, paddingHorizontal: S * 0.5, marginBottom: G * 0.5, ...way }}>{s.title}</Text>
    return (
      <View minPresenceAhead={S * 4} style={{
        marginBottom: G * 0.45,
        ...(style === 'rule' ? { borderBottomWidth: 0.75, borderBottomColor: centered ? INK : d.accent, paddingBottom: S * 0.2 } : {}),
        ...(style === 'thick' ? { borderTopWidth: 0.75, borderTopColor: '#c4c9ce', paddingTop: G * 0.5 } : {}),
      }}>
        <Text style={{ fontSize: S * (style === 'thick' ? 1.3 : side ? 1.05 : 1.15), fontWeight: 700, color: d.accent, ...(tall(s.title) ? { lineHeight: 1.75 } : {}), ...way }}>{style === 'caps' ? s.title.toUpperCase() : s.title}</Text>
      </View>
    )
  }

  const bullet = (text: string, key: number) => (
    <View key={key} wrap={false} style={{ flexDirection: row, marginTop: G * 0.18 }}>
      <Text style={{ width: S * 1.1 }}>•</Text>
      <Text style={{ flex: 1, ...way }}>{text}</Text>
    </View>
  )

  const entry = (e: Entry, i: number, side: boolean, plain = false, lead: ReactNode = null) => {
    const dates = dateRange(e)
    const sub = [e.org, e.location].filter(Boolean).join(', ')
    const top = e.title || sub
    // "Title | Company" on one line saves space. Not in narrow columns when it would wrap.
    const room = ((d.page === 'A4' ? 595 : 612) - d.margin * 2) * (sided ? 0.62 : t.heading === 'gutter' ? 0.8 : 1) - (dates ? S * 10 : 0)
    const joined = !!d.oneLine && !side && !!e.title && !!sub && (sided || t.heading === 'gutter' ? (e.title.length + sub.length) * S * 0.54 < room : true)
    const narrow = side || t.heading === 'gutter'
    const head = (
      <>
        {top ? (
          <View style={{ flexDirection: side ? 'column' : row, justifyContent: 'space-between', gap: side ? 0 : S }}>
            <Text style={{ flex: side ? undefined : 1, fontWeight: plain ? 400 : 700, ...way }}>{top}{joined ? <Text style={{ fontWeight: 400 }}>{` | ${sub}`}</Text> : null}</Text>
            {dates && !side ? <Text style={{ color: SOFT }}>{dates}</Text> : null}
          </View>
        ) : null}
        {e.title && sub && !joined ? <Text style={{ color: narrow ? SOFT : INK, fontStyle: 'italic', ...way }}>{sub}</Text> : null}
        {dates && (side || !top) ? <Text style={{ color: SOFT, ...way }}>{dates}</Text> : null}
        {e.url ? <Link src={fullUrl(e.url)} style={{ color: d.accent, textDecoration: 'none' }}>{prettyUrl(e.url)}</Link> : null}
      </>
    )
    return (
      <View key={e.id} style={{ marginTop: i ? G * 0.75 : 0 }}>
        {/* keep the heading of a job together with its first line */}
        <View wrap={false}>{lead}{head}{e.bullets[0] ? bullet(e.bullets[0], 0) : null}</View>
        {e.bullets.slice(1).map((x, k) => bullet(x, k + 1))}
      </View>
    )
  }

  // A section's heading travels with its first lines, so it is never left alone at the foot of a page.
  const body = (s: Section, side = false, lead: ReactNode = null): ReactNode => {
    if (s.kind === 'text') return s.text.split(/\n+/).map((p, i) => { const x = <Text key={i} style={{ marginTop: i ? G * 0.4 : 0, ...way }}>{p}</Text>; return i || !lead ? x : <View key={i} wrap={p.length > 900}>{lead}{x}</View> })
    if (s.kind === 'entries') return s.entries.map((e, i) => entry(e, i, side, !!t.academic && s.type === 'publications', i ? null : lead))
    return s.groups.map((g, i) => (
      <View key={g.id} wrap={g.tags.length > 25} style={{ marginTop: i ? G * (side ? 0.5 : 0.2) : 0 }}>
        {i ? null : lead}
        {side && g.name ? <Text style={{ fontWeight: 700 }}>{g.name}</Text> : null}
        {side
          ? g.tags.map((x, k) => <Text key={k} style={{ marginTop: k ? G * 0.12 : 0 }}>{x}</Text>)
          : <Text style={way}>{g.name ? <Text style={{ fontWeight: 700 }}>{g.name}: </Text> : null}{g.tags.join(', ')}</Text>}
      </View>
    ))
  }

  const section = (s: Section, i: number, side = false) =>
    t.heading === 'gutter' && !side
      ? (
        <View key={s.id} style={{ flexDirection: 'row', marginTop: G * 1.2, paddingTop: G * 0.7, borderTopWidth: 0.75, borderTopColor: '#d3d7db' }}>
          <Text style={{ width: S * 10, paddingRight: S, fontWeight: 700, color: d.accent }}>{s.title}</Text>
          <View style={{ flex: 1 }}>{body(s)}</View>
        </View>
      )
      : <View key={s.id} style={{ marginTop: side && i === 0 ? 0 : G * 1.25 }}>{body(s, side, heading(s, side))}</View>

  const main = r.sections.filter((s) => !sided || !SIDE.has(s.type))
  const aside = r.sections.filter((s) => sided && SIDE.has(s.type))
  const tinted = t.layout === 'left'
  const SIDE_W = 32 // percent of the page
  const pageW = d.page === 'A4' ? 595 : 612
  const sideRoom = tinted ? pageW * 0.32 - d.margin * 1.25 : (pageW - d.margin * 2) * 0.32

  return (
    <Document title={[b.name, 'Resume'].filter(Boolean).join(' – ')} author={b.name} subject={b.title}>
      <Page size={d.page} style={{ fontFamily: family as unknown as string, fontSize: S, lineHeight: d.spacing < 0.8 ? 1.38 - (0.8 - d.spacing) * 0.5 : 1.38, color: INK, padding: d.margin }}>
        {sided ? (
          <>
            {tinted ? <View fixed style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${SIDE_W}%`, backgroundColor: '#eef1f3' }} /> : null}
            {/* Main column comes first in the file, so readers that ignore layout still get the important part first. */}
            <View style={{ flexDirection: tinted ? 'row-reverse' : 'row', marginHorizontal: tinted ? -d.margin : 0 }}>
              <View style={{ width: `${100 - SIDE_W}%`, paddingHorizontal: tinted ? d.margin * 0.75 : 0, paddingRight: d.margin * (tinted ? 1 : 0.7) }}>
                {header}
                {main.map((s, i) => section(s, i))}
              </View>
              <View style={{ width: `${SIDE_W}%`, paddingLeft: tinted ? d.margin * 0.75 : 0, paddingRight: tinted ? d.margin * 0.5 : 0 }}>
                {contact.length ? (
                  <View>
                    {heading({ title: 'Contact' }, true)}
                    {/* a long address shrinks to fit: breaking it would break the link */}
                    {contact.map((c, i) => <Text key={i} style={{ marginTop: i ? G * 0.12 : 0, fontSize: c.href ? Math.max(6, Math.min(S, sideRoom / (c.text.length * 0.54))) : S }}>{item(c, INK)}</Text>)}
                  </View>
                ) : null}
                {aside.map((s, i) => section(s, i + 1, true))}
              </View>
            </View>
          </>
        ) : (
          <>
            {header}
            {main.map((s, i) => section(s, i))}
          </>
        )}
      </Page>
    </Document>
  )
}
