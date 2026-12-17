import { ReadError } from './lines'
import { blankResume, newEntry, newGroup, newSection, sanitize, uid, visible, type Entry, type Resume, type Section } from '../model'
import { tidyDate } from '../lib/dates'

const s = (v: unknown) => (typeof v === 'string' ? v : '')
const list = (v: unknown): any[] => (Array.isArray(v) ? v : [])

/** Reads our own backup format and the open JSON Resume standard (jsonresume.org). */
export function fromJson(raw: any, name: string): Resume {
  if (raw && Array.isArray(raw.sections)) return sanitize({ ...raw, id: uid(), updatedAt: Date.now() })
  if (!raw?.basics && !raw?.work && !raw?.education) throw new ReadError('That JSON file isn’t a resume this site understands.')
  const r = blankResume(name)
  const b = raw.basics ?? {}
  Object.assign(r.basics, {
    name: s(b.name), title: s(b.label), email: s(b.email), phone: s(b.phone),
    location: [b.location?.city, b.location?.region, b.location?.countryCode].map(s).filter(Boolean).join(', '),
    links: [b.url, ...list(b.profiles).map((p) => p?.url)].map(s).filter(Boolean),
  })
  // JSON Resume dates are 2021, 2021-03 or 2021-03-15
  const d = (v: unknown) => tidyDate(s(v).replace(/^(\d{4}-\d{2})-\d{2}$/, '$1'))
  const map = (v: unknown, f: (x: any) => Partial<Entry>) => list(v).map((x) => {
    const e = newEntry(f(x))
    if (x?.startDate) { e.start = d(x.startDate); e.end = x.endDate ? d(x.endDate) : 'Present' }
    return e
  })
  const prose = (x: any) => [s(x.summary ?? x.description), ...list(x.highlights).map(s)].filter(Boolean)
  const out: Section[] = []
  const add = (type: Section['type'], p: Partial<Section>) => { if (p.text || p.entries?.length || p.groups?.length) out.push(newSection(type, p)) }
  add('summary', { text: s(b.summary) })
  add('experience', { entries: map(raw.work, (x) => ({ title: s(x.position), org: s(x.name) || s(x.company), location: s(x.location), url: s(x.url), bullets: prose(x) })) })
  add('education', { entries: map(raw.education, (x) => ({ title: [s(x.studyType), s(x.area)].filter(Boolean).join(' '), org: s(x.institution), url: s(x.url), bullets: [s(x.score) && `Grade: ${s(x.score)}`, list(x.courses).length ? `Courses: ${list(x.courses).join(', ')}` : ''].filter(Boolean) as string[] })) })
  add('skills', { groups: list(raw.skills).map((x) => (list(x.keywords).length ? newGroup(s(x.name), list(x.keywords).map(s)) : newGroup('', [s(x.name)]))) })
  add('projects', { entries: map(raw.projects, (x) => ({ title: s(x.name), org: s(x.entity), url: s(x.url), bullets: prose(x) })) })
  add('certifications', { entries: map(raw.certificates, (x) => ({ title: s(x.name), org: s(x.issuer), end: d(x.date), url: s(x.url) })) })
  add('awards', { entries: map(raw.awards, (x) => ({ title: s(x.title), org: s(x.awarder), end: d(x.date), bullets: prose(x) })) })
  add('volunteering', { entries: map(raw.volunteer, (x) => ({ title: s(x.position), org: s(x.organization), url: s(x.url), bullets: prose(x) })) })
  add('publications', { entries: map(raw.publications, (x) => ({ title: s(x.name), org: s(x.publisher), end: d(x.releaseDate), url: s(x.url), bullets: prose(x) })) })
  add('languages', { groups: [newGroup('', list(raw.languages).map((x) => s(x.language) + (x.fluency ? ` (${x.fluency})` : '')))].filter((g) => g.tags.length) })
  add('interests', { groups: [newGroup('', list(raw.interests).map((x) => s(x.name)))].filter((g) => g.tags.length) })
  add('references', { entries: map(raw.references, (x) => ({ title: s(x.name), bullets: [s(x.reference)].filter(Boolean) })) })
  r.sections = out
  return visible(r)
}
