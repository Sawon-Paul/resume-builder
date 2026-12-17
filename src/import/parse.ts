import { CATALOG, blankResume, newEntry, newGroup, newSection, type Entry, type Resume, type Section, type SectionType } from '../model'
import { findDates, tidyDate } from '../lib/dates'
import type { Line, Source } from './lines'

const HEADINGS: [SectionType, string][] = [
  ['summary', 'summary|profile|professional summary|career summary|executive summary|personal statement|personal profile|professional profile|career profile|about|about me|objective|career objective|professional objective|overview|introduction|summary of qualifications|profile summary|career overview|career objectives|career goal|career goals|objectives|career aim'],
  ['experience', 'experience|work experience|professional experience|employment|employment history|work history|career history|relevant experience|industry experience|professional background|positions held|professional history|internship|internships|internship experience|job experience|working experience|career experience|professional experiences|work experiences|research experience|teaching experience|employment record|service history|job history'],
  ['education', 'education|education and training|academic background|academic qualifications|educational background|academic history|qualifications|educational qualification|educational qualifications|academics|academic qualification|training and education|academic details|academic record|academic records|academic information|academic credentials|academic profile|education qualification|education qualifications|educational details'],
  ['skills', 'skills|technical skills|key skills|core skills|core competencies|competencies|skills and tools|skills and abilities|professional skills|skill set|skillset|technologies|areas of expertise|expertise|tools|tools and technologies|technical proficiencies|computer skills|it skills|soft skills|skills and expertise|skills summary|technical expertise|strengths|key competencies|technical skill|skill|software|additional skills|other skills|skills and technologies|hard skills|relevant skills|top skills|digital skills|computer literacy|computer proficiency|computer knowledge|it proficiency|personal skills|skill highlights'],
  ['projects', 'projects|personal projects|selected projects|key projects|side projects|academic projects|project experience|portfolio|notable projects|project|project work'],
  ['certifications', 'certifications|certificates|licenses|licences|licenses and certifications|certifications and licenses|licences and certifications|certification|professional certifications|courses|training|courses and certifications|certifications and training|professional development|trainings|training and certifications|certificate|online courses|training summary|professional training|professional qualification|professional qualifications|training courses'],
  ['awards', 'awards|honors|honours|honors and awards|awards and honors|honours and awards|awards and honours|awards and achievements|achievements|accomplishments|key achievements|scholarships|awards and recognition|recognition|achievements and awards'],
  ['languages', 'languages|language|language skills|language proficiency|languages known'],
  ['volunteering', 'volunteering|volunteer experience|volunteer work|voluntary work|community involvement|community service|volunteer|volunteer activities|leadership|leadership experience|extracurricular activities|extracurricular|extra curricular activities|activities|leadership and activities|volunteering experience|activities and leadership'],
  ['publications', 'publications|research|papers|research and publications|publications and presentations|conferences|presentations|selected publications'],
  ['interests', 'interests|hobbies|hobbies and interests|interests and hobbies|personal interests|interest|hobby'],
  ['references', 'references|referees|reference'],
]
const LOOKUP = new Map(HEADINGS.flatMap(([t, names]) => names.split('|').map((n) => [n, t] as const)))
const CONTACT = /^(?:contact|contact (?:me|info|information|details)|personal (?:info|information|details|data|particulars|profile details)|details|links|get in touch|address|social|find me online)$/

const norm = (s: string) => s.toLowerCase().replace(/[&+/]/g, ' and ').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim()

export function headingType(text: string): SectionType | 'contact' | null {
  const n = norm(text)
  if (CONTACT.test(n)) return 'contact'
  return LOOKUP.get(n) ?? null
}

const EMAIL = /[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[a-z]{2,}/iu
const URLS = /(?:https?:\/\/|www\.)[^\s|,;]+|(?<![@\w.-])(?!(?:[bm]|asp|vb|ado)\.(?:com|tech|design|net|in)\b)(?:[a-z0-9-]+\.)+(?:com|org|net|io|dev|me|co|ai|app|info|edu|in|uk|de|jp|bd|xyz|tech|design|site|page|gg|ca|us|fr|nl|eu)(?:\/[^\s|,;]*)?(?![\w@])/gi
const PHONE = /(?<![\w/])(?:\+|00)?\(?\d[\d\s().-]{6,18}\d(?![\w/])/
const LABEL = /\b(?:e-?mail(?: address)?|phone(?: number)?|telephone|tel|mobile(?: number)?|cell|contact(?: number)?|address|location|linkedin|github|website|web|portfolio|links?|city|based in|ph|mob)\s*[:：]\s*/gi
const PLACE = /^(?:remote|hybrid|[\p{Lu}][\p{L}.'’ -]{1,28},\s*(?:[A-Z]{2,3}|[\p{Lu}][\p{L}.'’ -]{2,28})(?:,\s*[\p{Lu}][\p{L}. ]{1,24})?(?:\s+\d{4,6})?|[\p{Lu}][\p{L}.'’ -]{1,28}\s*\((?:[Rr]emote|[Hh]ybrid|[Oo]n-?site)\))$/u
/** A postal address: "House 12, Road 5, Mirpur, Dhaka-1216" */
const STREET = /^(?:(?:house|flat|apt|apartment|holding|road|village|vill|plot|block|c\/o)\b[\s:#.-]*[\p{L}\d]|\d+[\p{L}]?(?:\/\p{L}?\d*)?,?\s+\p{Lu})[^@]{4,80},[^@]{2,40}$/iu
/** "(4 years 2 months)" after a date, as LinkedIn writes it */
const SPAN = /\(?\b\d+\s*(?:years?|yrs?)(?:\s*,?\s*\d+\s*(?:months?|mos?))?\b\)?|\(?\b\d+\s*(?:months?|mos?)\b\)?/gi
const COUNTRY = /,\s*(?:bangladesh|india|pakistan|nepal|sri lanka|usa|uk|united states|united kingdom|canada|australia|ireland|germany|france|spain|italy|japan|china|singapore|malaysia|uae|united arab emirates|qatar|saudi arabia|kuwait|oman|south africa|nigeria|kenya|new zealand|netherlands|portugal|poland|brazil|mexico|philippines|indonesia|thailand|vietnam)$/i
const PLACE_WORD = /^(?:remote|hybrid|on-?site)$/i
const JOB = /\b(?:engineer|developer|manager|director|analyst|designer|consultant|assistant|associate|intern|internship|lead|head|officer|coordinator|specialist|administrator|architect|scientist|teacher|lecturer|professor|tutor|nurse|doctor|accountant|auditor|supervisor|representative|executive|president|founder|co-?founder|owner|technician|clerk|receptionist|cashier|driver|operator|writer|editor|journalist|researcher|fellow|trainee|apprentice|advisor|adviser|agent|chef|cook|waiter|waitress|barista|server|host|secretary|programmer|tester|strategist|planner|buyer|recruiter|trainer|instructor|coach|producer|artist|photographer|mechanic|electrician|carpenter|welder|guard|worker|volunteer|member|ceo|cto|cfo|coo|vp|sde|swe|qa|freelancer?|contractor|pharmacist|therapist|lawyer|attorney|paralegal|librarian|translator|merchandiser|captain|counsell?or|cleaner|janitor|stylist|superintendent|controller|treasurer|underwriter|banker|broker|economist|statistician|ambassador|mentor|principal|caregiver|carer|salesperson|handyman|plumber|painter|tailor|farmer|accounts officer)\b/i
const COMPANY = /\b(?:inc|ltd|llc|llp|plc|gmbh|corp|corporation|company|co|limited|pvt|group|bank|university|college|school|hospital|institute|agency|studios?|labs?|solutions|technologies|systems|services|consulting|foundation|council|ministry|restaurant|hotel|clinic|partners|holdings|software|logistics)\b\.?/i
const DEGREE = /\b(?:bachelor'?s?|master'?s?|ph\.?\s?d|doctorate|doctor of|diploma|associate (?:of|degree|in)|b\.?\s?sc|m\.?\s?sc|b\.?\s?a|m\.?\s?a|b\.?\s?tech|m\.?\s?tech|b\.?\s?eng|m\.?\s?eng|b\.?\s?e|b\.?\s?s|m\.?\s?s|mba|bba|b\.?\s?com|m\.?\s?com|llb|llm|mbbs|md|a-?levels?|gcses?|ged|hsc|ssc|certificate|degree|btec|hnd|nvq|minor|major|higher secondary|matriculation|1[02]th|dakhil|alim)\b/i
const SCHOOL = /\b(?:university|college|school|institute|academy|polytechnic|universit[àéä]t?|universidad|école|madrasa|bootcamp|campus)\b/i
const DETAIL_LABEL = /^(?:gpa|cgpa|grade|result|coursework|relevant coursework|courses?|tech(?:nologies| stack)?|tools|stack|thesis|dissertation|honou?rs|key achievements|responsibilities)\b.*[:：]/i

const tidy = (s: string) => s.replace(/\(\s*\)/g, '').replace(/^[\s,;:|•·–—\-/)]+|[\s,;:|•·–—\-/(]+$/g, '').replace(/\s+/g, ' ').trim()
const isProse = (t: string) => t.length > 110 || (/[.;]$/.test(t) && t.split(' ').length > 8) || t.split(' ').length > 18
const isCaps = (t: string) => t === t.toUpperCase() && /\p{Lu}{2}/u.test(t)
const titleCase = (t: string) => t.toLowerCase().replace(/(^|[\s'’-])\p{L}/gu, (c) => c.toUpperCase()).replace(/ And /g, ' and ').replace(/['’]S\b/g, (c) => c.toLowerCase())

interface Block { type: SectionType | 'contact' | 'header'; title: string; lines: Line[] }

/** "CERTIFICATIONS AND / TRAINING": a narrow column breaks long headings over two or three lines. */
function joinHeadings(lines: Line[]): Line[] {
  const out: Line[] = []
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    let take = 1
    if (!l.bullet && (l.bold || isCaps(l.text))) for (const n of [3, 2]) {
      const run = lines.slice(i, i + n)
      if (run.length === n && run.every((x) => !x.bullet && x.bold === l.bold && Math.abs(x.size - l.size) < 0.3) && !headingType(run[1].text) && headingType(run.map((x) => x.text).join(' '))) { take = n; break }
    }
    out.push(take > 1 ? { ...l, text: lines.slice(i, i + take).map((x) => x.text).join(' ') } : l)
    i += take - 1
  }
  return out
}

function split(lines: Line[]): Block[] {
  const sizes = lines.flatMap((l) => Array<number>(Math.min(20, Math.ceil(l.text.length / 8))).fill(l.size)).sort((a, b) => a - b)
  const body = sizes[sizes.length >> 1] ?? 11
  const short = (l: Line) => l.text.length <= 48 && !l.bullet && !l.text.includes('\t')
  const named = lines.filter((l) => short(l) && headingType(l.text) && (l.bold || l.heading || isCaps(l.text) || l.size > body + 0.6))
  // A small bold "Tools" inside Skills is a sub-label: real headings share the size most of them use.
  const freq = new Map<number, number>()
  for (const l of named) freq.set(Math.round(l.size * 2), (freq.get(Math.round(l.size * 2)) ?? 0) + 1)
  const usual = [...freq].sort((a, b) => b[1] - a[1] || b[0] - a[0])[0]?.[0] ?? 0
  const above = (l: Line) => named.slice(0, named.indexOf(l)).findLast((k) => k.size > l.size + 0.4)
  // Outside Skills a smaller heading is real: LinkedIn and many designs use smaller ones in the side column.
  const known = named.filter((l) => l.heading || l.size > usual / 2 - 0.4 || (l.size >= body && (above(l) ? headingType(above(l)!.text) !== 'skills' : true)))
  // Plain text has no styling: then the wording alone has to do.
  const styled = known.length >= 2
  const top = Math.max(0, ...lines.map((l) => l.size))

  const headingAt = (l: Line, i: number): Block['type'] | null => {
    if (!short(l)) return null
    const t = headingType(l.text)
    if (t && (!styled || known.includes(l) || /:$/.test(l.text))) return t
    if (!styled || i === 0 || (l.size === top && top > known[0].size + 0.6)) return null
    // An unfamiliar heading must look exactly like the familiar ones.
    const alike = known.some((k) => Math.abs(k.size - l.size) < 0.35 && k.bold === l.bold && isCaps(k.text) === isCaps(l.text) && k.heading === l.heading)
    const distinct = l.heading || l.size > body + 0.6 || (isCaps(l.text) && known.every((k) => isCaps(k.text)))
    if (!alike || !distinct || l.text.split(' ').length > 5 || findDates(l.text) || /[@,]|\d{3}/.test(l.text) || !lines[i + 1]) return null
    if (!l.heading && isCaps(l.text) && l.size <= body + 0.6 && (COMPANY.test(l.text) || JOB.test(l.text))) return null
    return 'custom'
  }

  const out: Block[] = [{ type: 'header', title: '', lines: [] }]
  lines.forEach((l, i) => {
    // With a sidebar, the name comes after the sidebar's sections: what follows it is the header again.
    if (out.length > 1 && l.size === top && l.size >= 14 && top > body * 1.5 && !headingType(l.text) && lines.filter((x) => x.size === top).length <= 2 && /^\p{L}[\p{L}\p{M}.'’ -]+$/u.test(l.text)) {
      out.push({ type: 'header', title: '', lines: [l] })
      return
    }
    const t = headingAt(l, i)
    // The name and headline sit above the first known section, whatever they look like.
    if (t && !(t === 'custom' && out.length === 1)) {
      out.push({ type: t, title: l.text.replace(/\s*:$/, ''), lines: [] })
      return
    }
    // "Languages: English, French" on one line
    const inline = /^([\p{L} &]{4,30}):\s*(.+)$/u.exec(l.text)
    const it = inline && !l.bullet && out.at(-1)!.type !== 'skills' ? headingType(inline[1]) : null
    if (it === 'skills' || it === 'languages' || it === 'interests' || it === 'summary') {
      out.push({ type: it, title: inline![1], lines: [{ ...l, text: inline![2] }] })
      return
    }
    out.at(-1)!.lines.push(l)
  })
  return out
}

/** Which line of the file a piece came from. */
const origin = new WeakMap<Line, Line>()

function contacts(r: Resume, lines: Line[]): Line[] {
  const rest: Line[] = []
  const b = r.basics
  for (const l of lines) {
    const had = l.text
    // "Father's Name  :  Abdul" is one fact, however wide the gaps are.
    let t = had.replace(/[ ]*\t\s*[:：]\s*|\s*[:：][ ]*\t\s*/g, ': ')
    const email = EMAIL.exec(t)
    if (email) { b.email ||= email[0]; t = t.replace(email[0], '\t') }
    for (const u of t.match(URLS) ?? []) {
      const url = u.replace(/[).]+$/, '')
      if (!b.links.some((x) => x.includes(url) || url.includes(x))) b.links.push(url)
      t = t.replace(u, '\t')
    }
    const ph = PHONE.exec(t)
    if (ph && ph[0].replace(/\D/g, '').length >= 7 && !findDates(ph[0])) { b.phone ||= ph[0].trim(); t = t.replace(ph[0], '\t') }
    t = t.replace(LABEL, '\t')
    for (const part of t.split(/\s*[\t|•·]\s*/)) {
      const p = tidy(part)
      if (!p || /^(?:linkedin|github|portfolio|website|e-?mail|phone|mobile|tel|address|contact|curriculum vitae|resume|résumé|cv|\(?(?:linkedin|portfolio|personal|company|other|home|work|mobile)\)|(?:personal|contact) (?:information|details))$/i.test(p)) continue
      if (!b.location && (PLACE.test(p) || STREET.test(p) || (/\b(?:address|location|city|based in)\b/i.test(had) && p.length < 90)) && !JOB.test(p)) b.location = p
      else { const x = { ...l, text: p }; origin.set(x, l); rest.push(x) }
    }
  }
  return rest
}

function header(r: Resume, lines: Line[], all: Line[]): Line[] {
  const rest = contacts(r, lines)
  const looksName = (t: string) => /^\p{L}[\p{L}\p{M}.'’ ,()-]{1,48}$/u.test(t) && t.split(' ').length <= 6 && !headingType(t)
  const biggest = (ls: Line[]) => ls.filter((l) => looksName(l.text)).sort((a, b) => b.size - a.size)[0]
  let best = biggest(rest)
  // Sidebar layouts can put the name after the first heading: look for the biggest text in the file.
  const big = biggest(all)
  if (big && big.size >= 14 && (!best || big.size > best.size + 3)) best = big
  if (!best) return rest
  r.basics.name = best.text
  const at = rest.indexOf(best)
  const used = new Set<Line>([best])
  // A name set on two lines at the same large size
  const second = at >= 0 ? rest[at + 1] : undefined
  if (second && best.size > 15 && Math.abs(second.size - best.size) < 0.3 && looksName(second.text) && !JOB.test(second.text) && best.text.split(' ').length < 3) {
    r.basics.name += ' ' + second.text
    used.add(second)
  }
  const title = rest.find((l) => !used.has(l) && l.text.length < 90 && !isProse(l.text) && !/\d{4}/.test(l.text))
  if (title) {
    // "Full-stack developer | Machine learning" is one headline.
    const same = rest.filter((l) => !used.has(l) && origin.has(l) && origin.get(l) === origin.get(title))
    const all = same.map((l) => l.text).join(' | ')
    if (all.length < 110) { r.basics.title = all; same.forEach((l) => used.add(l)) } else { r.basics.title = title.text; used.add(title) }
    // A long headline wraps. Its second line has the same size, which nothing else up here shares.
    const next = rest[rest.indexOf(title) + same.length]
    if (next && !used.has(next) && title.size > 11.3 && Math.abs(next.size - title.size) < 0.2 && r.basics.title.length > 30 && next.text.length < 60 && !isProse(next.text) && rest.filter((l) => Math.abs(l.size - title.size) < 0.2 && !used.has(l)).length === 1) { r.basics.title += ' ' + next.text; used.add(next) }
  }
  return rest.filter((l) => !used.has(l))
}

/** Turn the 1–4 heading lines of a job, degree or project into fields. */
function fields(lines: Line[], type: SectionType): Entry {
  const e = newEntry()
  const work = type === 'experience' || type === 'volunteering'
  const parts: string[] = []
  for (const l of lines) {
    let t = l.text
    const url = t.match(URLS)?.[0]
    if (url && !e.url && !EMAIL.test(t)) { e.url = url.replace(/[).]+$/, ''); t = t.replace(url, '\t') }
    const d = findDates(t)
    if (d && !e.end) {
      e.start = tidyDate(d.start); e.end = tidyDate(d.end)
      t = t.slice(0, d.index).replace(/[([]\s*$/, '') + '\t' + t.slice(d.index + d.length).replace(/^\s*[)\]]/, '').replace(SPAN, '\t')
    }
    for (const p of t.split(/\s*[\t|•·]\s*|\s+[–—-]\s+|\s+@\s+/)) { const x = tidy(p); if (x) parts.push(x) }
  }
  const notPlace = (t: string) => JOB.test(t) || SCHOOL.test(t) || DEGREE.test(t) || /\b(?:inc|ltd|llc|gmbh)\b/i.test(t)
  // "Acme, Austin, TX" is a company and a place; "Dhaka, Dhaka Division, Bangladesh" is a place only when the rest is accounted for.
  const commas = (t: string) => t.split(',').length - 1
  // In projects "React, PostGIS" is a list of tools.
  const pi = type === 'projects' ? parts.findIndex((t) => PLACE_WORD.test(t)) : parts.findIndex((t, i) => (commas(t) < 2 || parts.length > 2) && (PLACE.test(t) || PLACE_WORD.test(t)) && !(i === 0 && parts.length === 1) && !notPlace(t))
  if (pi >= 0) {
    e.location = parts.splice(pi, 1)[0]
    // "Hotel Manager / Grand Vitosha Hotel, Sofia": nothing else names the employer, so the first half must.
    const m = /^([^,]+),\s*([^,]+)$/.exec(e.location)
    if (m && (work || type === 'education') && parts.length === 1 && !COUNTRY.test(e.location) && !/,\s*[A-Z]{2,3}$/.test(e.location)) { parts.push(m[1]); e.location = m[2] }
  }
  else if (type !== 'projects') for (let i = 0; i < parts.length; i++) {
    // the tail of "Acme Ltd, London, UK"
    const m = /^(.+?),\s+(\p{Lu}[\p{L}.' -]+,\s*(?:[A-Z]{2,3}|\p{Lu}[\p{L} ]{3,20}))$/u.exec(parts[i])
    if (m && !notPlace(m[2])) { parts[i] = m[1]; e.location = m[2]; break }
  }
  // "Sunrise Textiles Pvt. Ltd., Surat"
  if (!e.location) for (let i = 0; i < parts.length; i++) {
    const m = /^(.+\b(?:ltd|limited|inc|llc|llp|plc|corp|gmbh)\.?),\s*(\p{Lu}[\p{L} ,.'-]{2,50})$/iu.exec(parts[i])
    if (m && !JOB.test(m[2])) { parts[i] = m[1]; e.location = m[2]; break }
  }
  // "B.Com from Gujarat University"
  if (parts.length === 1 && type === 'education') {
    const m = /^(.{2,80}?)\s+from\s+(.{3,90})$/i.exec(parts[0])
    if (m && (DEGREE.test(m[1]) || SCHOOL.test(m[2]))) parts.splice(0, 1, m[1], m[2])
  }
  // "Engineer at Acme", "Engineer, Acme"
  if (parts.length === 1 && type !== 'publications' && type !== 'awards') {
    const m = /^(.{3,60}?)\s+at\s+(.{2,60})$/.exec(parts[0]) ?? /^([^,]{3,60}),\s+(.{2,80})$/.exec(parts[0])
    if (m && (work ? JOB.test(m[1]) || JOB.test(m[2]) : type === 'education' ? SCHOOL.test(parts[0]) : true)) parts.splice(0, 1, m[1], m[2])
  }
  let [a = '', b = '', ...more] = parts
  if (a && b) {
    const swap = type === 'education'
      ? (SCHOOL.test(a) && !SCHOOL.test(b)) || (DEGREE.test(b) && !DEGREE.test(a))
      : work && /^(?:self[- ]?employed|freelance)$/i.test(a) ? true : work && JOB.test(b) && (!JOB.test(a) || (COMPANY.test(a) && !COMPANY.test(b)))
    if (swap) [a, b] = [b, a]
  } else if (a && ((type === 'education' && SCHOOL.test(a) && !DEGREE.test(a)) || (type === 'experience' && !JOB.test(a) && COMPANY.test(a)))) { b = a; a = '' }
  e.title = a
  e.org = b
  e.bullets.push(...more)
  return e
}

function entries(lines: Line[], type: SectionType): Entry[] {
  if (type === 'publications') return lines.map((l) => newEntry({ title: l.text }))
  // All bullets and no headings (certificates, awards): each bullet is an entry.
  if (type !== 'experience' && lines.every((l) => l.bullet || isProse(l.text))) {
    if (type === 'custom' || (type === 'projects' && lines.some((l) => isProse(l.text)))) return [newEntry({ bullets: lines.map((l) => l.text) })]
    return lines.map((l) => (isProse(l.text) ? newEntry({ title: l.text }) : fields([l], type)))
  }
  if (type === 'custom' && !lines.some((l) => findDates(l.text))) {
    const out: Entry[] = []
    for (const l of lines) {
      if (!l.bullet && l.bold && l.text.length < 90) out.push(newEntry({ title: l.text.replace(/\t/g, ' – ') }))
      else { if (!out.length) out.push(newEntry()); out.at(-1)!.bullets.push(l.text) }
    }
    return out
  }

  const out: Entry[] = []
  let head: Line[] = []
  const commit = () => {
    if (!head.length) return
    const dated = head.map((l) => !!findDates(l.text))
    const k = Math.max(0, Math.min(2, dated.indexOf(true)))
    const nd = dated.filter(Boolean).length
    if (nd > 1) {
      // Several entries with no bullets between them: each starts the same distance above its date.
      const starts = dated.flatMap((d, i) => (d ? [Math.max(0, i - k)] : []))
      starts[0] = 0
      starts.forEach((s, i) => out.push(fields(head.slice(s, starts[i + 1] ?? head.length), type)))
    } else if (nd === 0 && head.length > 1 && type !== 'experience' && head[0].bold && head.some((l) => !l.bold)) {
      // Bold name, plain line under it: each bold line starts a new entry.
      const groups: Line[][] = []
      for (const l of head) if (l.bold || !groups.length) groups.push([l]); else groups.at(-1)!.push(l)
      out.push(...groups.map((g) => fields(g, type)))
    } else if (nd === 0 && head.length > 1 && (type === 'certifications' || type === 'awards' || type === 'references')) {
      head.forEach((l) => out.push(fields([l], type)))
    } else if (nd === 0 && head.length > 2 && type === 'education') {
      for (let i = 0; i < head.length; i += 2) out.push(fields(head.slice(i, i + 2), type))
    } else out.push(fields(head, type))
    head = []
  }
  for (const l of lines) {
    // A long bold line without a full stop is a long title.
    const title = (l.bold || / \| |\t/.test(l.text)) && l.text.length < 200 && !/[.;]$/.test(l.text)
    if (l.bullet || (isProse(l.text) && !title && !findDates(l.text)) || DETAIL_LABEL.test(l.text)) {
      commit()
      if (!out.length) out.push(newEntry())
      out.at(-1)!.bullets.push(l.text)
      continue
    }
    // A short lowercase line after a bullet is the end of that bullet, not a new job.
    const b = out.at(-1)?.bullets
    if (!head.length && b?.length && !l.bold && /^[\p{Ll}(]/u.test(l.text)) { b[b.length - 1] += ' ' + l.text; continue }
    head.push(l)
  }
  commit()
  return out
}

/** Split on commas and similar, except inside brackets. */
export function splitTags(t: string): string[] {
  const out: string[] = []
  let cur = '', depth = 0
  for (const c of t.replace(/\s+\/\s+/g, '\t')) {
    if (c === '(') depth++
    if (c === ')') depth = Math.max(0, depth - 1)
    if (!depth && /[,;|•·\t\n、，]/.test(c)) { out.push(cur); cur = '' } else cur += c
  }
  return [...out, cur].map((x) => x.trim().replace(/\.$/, '')).filter(Boolean)
}

function tags(lines: Line[]): Section['groups'] {
  const groups: Section['groups'] = []
  let open = newGroup(), hanging = false
  for (const l of lines) {
    // A line that ended with a comma carries on here.
    const on = hanging && !l.bullet
    hanging = /,$/.test(l.text)
    const m = /^([^:：,]{2,40})[:：]\s*(.*)$/.exec(l.text)
    if (m) {
      const g = newGroup(m[1].trim(), splitTags(m[2]))
      groups.push(g)
      open = m[2] ? newGroup() : g
      continue
    }
    const list = splitTags(l.text)
    if (on && groups.length) { groups.at(-1)!.tags.push(...list); continue }
    // A bold line on its own names the group below it.
    if (l.bold && !l.bullet && list.length === 1 && lines.some((x) => !x.bold)) { open = newGroup(l.text); groups.push(open); continue }
    if (!groups.includes(open)) {
      const last = groups.at(-1)
      // A wrapped "Tools: a, b," line continues the group before it.
      if (last?.name && !l.bullet && list.length > 1) { last.tags.push(...list); continue }
      groups.push(open)
    }
    open.tags.push(...list)
  }
  return groups.map((g) => (g.tags.length ? g : { ...g, name: '', tags: [g.name] })).filter((g) => g.tags[0])
}

export function parseResume(src: Source, name = 'Imported resume'): Resume {
  const r = blankResume(name)
  r.sections = []
  const blocks = split(joinHeadings(src.lines))
  const loose: Line[] = []
  for (const b of blocks) if (b.type === 'header') loose.push(...header(r, b.lines, src.lines))
  for (const b of blocks) if (b.type === 'contact') loose.push(...contacts(r, b.lines))
  const bare = (u: string) => u.replace(/^(https?:\/\/)?(www\.)?/i, '').replace(/\/$/, '')
  r.basics.links = r.basics.links.map(bare)
  for (const u of src.links) {
    if (/^mailto:/i.test(u)) r.basics.email ||= u.slice(7).split('?')[0]
    else if (/linkedin\.com|github\.com|gitlab\.com|behance\.net|dribbble\.com/i.test(u) && !r.basics.links.some((x) => bare(u).toLowerCase().includes(x.toLowerCase()))
      // a link to a project is not a profile
      && bare(u).split('/').length <= 3) r.basics.links.push(bare(u))
  }
  if (isCaps(r.basics.name)) r.basics.name = titleCase(r.basics.name)

  for (const b of blocks) {
    if (b.type === 'header' || b.type === 'contact') continue
    const lines = b.lines.filter((l) => l.size < 14 || titleCase(l.text) !== titleCase(r.basics.name))
    if (!lines.length) continue
    const title = isCaps(b.title) || b.title === b.title.toLowerCase() ? titleCase(b.title) : b.title
    const sec = newSection(b.type, { title })
    if (sec.kind === 'text') sec.text = lines.map((l) => l.text).join('\n')
    else if (sec.kind === 'tags') sec.groups = tags(lines)
    else sec.entries = entries(lines, b.type)
    const twin = r.sections.find((x) => x.type === b.type && norm(x.title) === norm(title))
    if (twin) { twin.entries.push(...sec.entries); twin.groups.push(...sec.groups); if (sec.text) twin.text += '\n' + sec.text }
    else r.sections.push(sec)
  }
  // Nothing may be lost: prose above the first heading is the summary, the rest gets its own section.
  const prose = loose.filter((l) => isProse(l.text)).map((l) => l.text).join('\n')
  const bits = loose.filter((l) => !isProse(l.text)).map((l) => l.text)
  if (prose) {
    const s = r.sections.find((x) => x.type === 'summary')
    if (s) s.text = prose + '\n' + s.text
    else r.sections.unshift(newSection('summary', { text: prose }))
  }
  if (bits.length) r.sections.push(newSection('custom', { title: CATALOG.custom.title, entries: [newEntry({ bullets: bits })] }))
  return r
}

/** Words that were in the file but are nowhere in the result. Used to warn instead of dropping text silently. */
export function missingWords(src: Source, r: Resume): string[] {
  const words = (s: string) => s.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu) ?? []
  const have = new Set(words(JSON.stringify([{ ...r.basics, photo: '' }, r.sections]).replace(/\\[nt]/g, ' ')))
  const skip = /^(?:\d+|(?:jan|feb|mar|apr|may|june?|july?|aug|sep|oct|nov|dec)\w{0,6}|present|current|now|email|phone|mobile|tel|telephone|address|location|contact|linkedin|github|website|portfolio|https?|www|com|details|information|personal|links|curriculum|vitae|resume|ongoing|today|expected|graduated|since|issued|until|till|from|date|mail|years?|months?|yrs|mos)$/
  return [...new Set(src.lines.flatMap((l) => words(l.text)))].filter((w) => !have.has(w) && !skip.test(w))
}
