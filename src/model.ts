/** The resume document. Everything (editor, preview, every export) reads this one shape. */

export type SectionType =
  | 'summary' | 'experience' | 'education' | 'skills' | 'projects' | 'certifications'
  | 'awards' | 'languages' | 'volunteering' | 'publications' | 'interests' | 'references' | 'custom'

/** How a section is edited and laid out. */
export type SectionKind = 'text' | 'entries' | 'tags'

export interface Entry {
  id: string
  title: string
  org: string
  location: string
  start: string
  end: string
  url: string
  bullets: string[]
}
export interface TagGroup { id: string; name: string; tags: string[] }

export interface Section {
  id: string
  type: SectionType
  kind: SectionKind
  title: string
  hidden: boolean
  text: string
  entries: Entry[]
  groups: TagGroup[]
}

export interface Basics {
  name: string
  title: string
  email: string
  phone: string
  location: string
  links: string[]
  /** data: URL, JPEG or PNG */
  photo: string
  showPhoto: boolean
  /** these three are only used by the Japanese form */
  furigana: string
  birth: string
  wishes: string
}

export interface Design {
  template: string
  accent: string
  font: string
  /** body size in points */
  size: number
  /** multiplier on vertical gaps */
  spacing: number
  /** title and company on one line */
  oneLine?: boolean
  /** page margin in points */
  margin: number
  page: 'A4' | 'LETTER'
}

export interface Letter { role: string; company: string; text: string }

export interface Resume {
  id: string
  name: string
  updatedAt: number
  basics: Basics
  sections: Section[]
  design: Design
  letter: Letter
}

export const uid = () => Math.random().toString(36).slice(2, 10)

export const CATALOG: Record<SectionType, { kind: SectionKind; title: string; titleLabel: string; orgLabel: string }> = {
  summary: { kind: 'text', title: 'Summary', titleLabel: '', orgLabel: '' },
  experience: { kind: 'entries', title: 'Experience', titleLabel: 'Job title', orgLabel: 'Company' },
  education: { kind: 'entries', title: 'Education', titleLabel: 'Degree or course', orgLabel: 'School' },
  skills: { kind: 'tags', title: 'Skills', titleLabel: '', orgLabel: '' },
  projects: { kind: 'entries', title: 'Projects', titleLabel: 'Project', orgLabel: 'Role or tools' },
  certifications: { kind: 'entries', title: 'Certifications', titleLabel: 'Certificate', orgLabel: 'Issued by' },
  awards: { kind: 'entries', title: 'Awards', titleLabel: 'Award', orgLabel: 'Given by' },
  languages: { kind: 'tags', title: 'Languages', titleLabel: '', orgLabel: '' },
  volunteering: { kind: 'entries', title: 'Volunteering', titleLabel: 'Role', orgLabel: 'Organisation' },
  publications: { kind: 'entries', title: 'Publications', titleLabel: 'Title', orgLabel: 'Published in' },
  interests: { kind: 'tags', title: 'Interests', titleLabel: '', orgLabel: '' },
  references: { kind: 'entries', title: 'References', titleLabel: 'Name', orgLabel: 'Position, company' },
  custom: { kind: 'entries', title: 'Additional Information', titleLabel: 'Title', orgLabel: 'Subtitle' },
}

export const newEntry = (p: Partial<Entry> = {}): Entry => ({
  id: uid(), title: '', org: '', location: '', start: '', end: '', url: '', bullets: [], ...p,
})
export const newGroup = (name = '', tags: string[] = []): TagGroup => ({ id: uid(), name, tags })
export const newSection = (type: SectionType, p: Partial<Section> = {}): Section => ({
  id: uid(), type, kind: CATALOG[type].kind, title: CATALOG[type].title, hidden: false,
  text: '', entries: [], groups: [], ...p,
})

export const DEFAULT_DESIGN: Design = {
  template: 'modern', accent: '#0b5d4b', font: 'Inter', size: 10, spacing: 1, margin: 44, page: 'A4',
}

const usesLetter = () => {
  try { return /-(US|CA|MX|PH|CL|CO)$/i.test(navigator.language) } catch { return false }
}

export function blankResume(name = 'Untitled resume'): Resume {
  return {
    id: uid(), name, updatedAt: Date.now(),
    basics: { name: '', title: '', email: '', phone: '', location: '', links: [], photo: '', showPhoto: true, furigana: '', birth: '', wishes: '' },
    sections: [
      newSection('summary'),
      newSection('experience', { entries: [newEntry({ bullets: [''] })] }),
      newSection('education', { entries: [newEntry()] }),
      newSection('skills', { groups: [newGroup()] }),
    ],
    design: { ...DEFAULT_DESIGN, page: usesLetter() ? 'LETTER' : 'A4' },
    letter: { role: '', company: '', text: '' },
  }
}

const s = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')
const arr = (v: unknown): any[] => (Array.isArray(v) ? v : [])
const num = (v: unknown, lo: number, hi: number, d: number) =>
  typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d

/** Accept anything that claims to be one of our resumes and return a valid one. */
export function sanitize(raw: any): Resume {
  const b = raw?.basics ?? {}
  const d = raw?.design ?? {}
  return {
    id: s(raw?.id) || uid(),
    name: s(raw?.name) || 'Untitled resume',
    updatedAt: num(raw?.updatedAt, 0, 1e15, Date.now()),
    basics: {
      name: s(b.name), title: s(b.title), email: s(b.email), phone: s(b.phone), location: s(b.location),
      links: arr(b.links).map(s).filter(Boolean),
      photo: /^data:image\/(png|jpeg);base64,/.test(s(b.photo)) ? b.photo : '',
      showPhoto: b.showPhoto !== false, furigana: s(b.furigana), birth: s(b.birth), wishes: s(b.wishes),
    },
    sections: arr(raw?.sections).map((x) => {
      const type: SectionType = x?.type in CATALOG ? x.type : 'custom'
      const kind: SectionKind = ['text', 'entries', 'tags'].includes(x?.kind) ? x.kind : CATALOG[type].kind
      return newSection(type, {
        id: s(x.id) || uid(), kind, title: s(x.title) || CATALOG[type].title, hidden: !!x.hidden, text: s(x.text),
        entries: arr(x.entries).map((e) => newEntry({
          id: s(e?.id) || uid(), title: s(e?.title), org: s(e?.org), location: s(e?.location),
          start: s(e?.start), end: s(e?.end), url: s(e?.url), bullets: arr(e?.bullets).map(s),
        })),
        groups: arr(x.groups).map((g) => ({ id: s(g?.id) || uid(), name: s(g?.name), tags: arr(g?.tags).map(s).filter(Boolean) })),
      })
    }),
    design: {
      template: s(d.template) || DEFAULT_DESIGN.template,
      accent: /^#[0-9a-f]{6}$/i.test(s(d.accent)) ? d.accent : DEFAULT_DESIGN.accent,
      font: s(d.font) || DEFAULT_DESIGN.font,
      size: num(d.size, 8, 13, 10), spacing: num(d.spacing, 0.6, 1.6, 1), margin: num(d.margin, 24, 80, 44), ...(d.oneLine === true ? { oneLine: true } : {}),
      page: d.page === 'LETTER' ? 'LETTER' : 'A4',
    },
    letter: { role: s(raw?.letter?.role), company: s(raw?.letter?.company), text: s(raw?.letter?.text) },
  }
}

/** Drop everything blank, so no export ever prints an empty heading. */
export function visible(r: Resume): Resume {
  const t = (x: string) => x.replace(/\s+/g, ' ').trim()
  return {
    ...r,
    basics: {
      ...r.basics, name: t(r.basics.name), title: t(r.basics.title), email: t(r.basics.email),
      phone: t(r.basics.phone), location: t(r.basics.location), links: r.basics.links.map(t).filter(Boolean),
    },
    sections: r.sections.filter((x) => !x.hidden).map((x) => ({
      ...x,
      title: t(x.title) || CATALOG[x.type].title,
      text: x.text.trim(),
      entries: x.entries.map((e) => ({
        ...e, title: t(e.title), org: t(e.org), location: t(e.location), start: t(e.start), end: t(e.end),
        url: t(e.url), bullets: e.bullets.map(t).filter(Boolean),
      })).filter((e) => e.title || e.org || e.location || e.start || e.end || e.url || e.bullets.length),
      groups: x.groups.map((g) => ({ ...g, name: t(g.name), tags: g.tags.map(t).filter(Boolean) })).filter((g) => g.tags.length),
    })).filter((x) => (x.kind === 'text' ? x.text : x.kind === 'tags' ? x.groups.length : x.entries.length)),
  }
}

export const prettyUrl = (u: string) => u.replace(/^(https?:\/\/)?(www\.)?/i, '').replace(/\/$/, '')
export const fullUrl = (u: string) => (/^(https?:|mailto:)/i.test(u) ? u : 'https://' + u)
export const dateRange = (e: Pick<Entry, 'start' | 'end'>) => [e.start, e.end].filter(Boolean).join(' – ')

export function sampleResume(): Resume {
  const r = blankResume('Sample resume')
  r.basics = {
    ...r.basics, name: 'Maya Okafor', title: 'Product Operations Manager', email: 'maya.okafor@example.com',
    phone: '+44 7700 900123', location: 'Manchester, UK', links: ['linkedin.com/in/maya-okafor-sample'],
  }
  r.sections = [
    newSection('summary', { text: 'Product operations manager with 8 years of experience turning messy processes into dependable ones. Led release planning for a 40-person product group and cut average launch delays from three weeks to four days.' }),
    newSection('experience', { entries: [
      newEntry({ title: 'Product Operations Manager', org: 'Larkfield Software', location: 'Manchester, UK', start: 'Mar 2021', end: 'Present', bullets: [
        'Led release planning across 6 product teams, cutting average launch delay from 21 days to 4',
        'Built a single intake process for 300+ monthly requests, replacing 5 separate spreadsheets',
        'Introduced quarterly tooling reviews that reduced software spend by £120,000 a year',
      ] }),
      newEntry({ title: 'Operations Analyst', org: 'Northway Logistics', location: 'Leeds, UK', start: 'Jun 2017', end: 'Feb 2021', bullets: [
        'Automated weekly delivery reporting in SQL and Python, saving 12 hours of manual work per week',
        'Identified routing errors that caused 18% of late deliveries and worked with dispatch to fix them',
        'Trained 25 depot managers to use the new performance dashboard',
      ] }),
    ] }),
    newSection('education', { entries: [
      newEntry({ title: 'BSc Business Management', org: 'University of Leeds', location: 'Leeds, UK', start: 'Sep 2014', end: 'Jun 2017', bullets: ['First-class honours'] }),
    ] }),
    newSection('skills', { groups: [
      newGroup('Operations', ['Release planning', 'Process design', 'Vendor management', 'Stakeholder management']),
      newGroup('Tools', ['SQL', 'Python', 'Jira', 'Tableau', 'Excel']),
    ] }),
    newSection('certifications', { entries: [newEntry({ title: 'Lean Six Sigma Green Belt', org: 'ASQ', end: 'May 2019' })] }),
    newSection('languages', { groups: [newGroup('', ['English (native)', 'French (intermediate)'])] }),
  ]
  return r
}
