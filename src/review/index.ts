import { CATALOG, newSection, visible, type Entry, type Resume, type Section } from '../model'
import { ordinal, parseDate, tidyDate } from '../lib/dates'
import { headingType } from '../import/parse'
import { templateOf } from '../pdf/templates'
import { BUZZ, GERUND, MISSPELLINGS, PROPER } from './words'

export type Area = 'ats' | 'complete' | 'impact' | 'writing'
export const AREAS: Record<Area, { label: string; weight: number; about: string }> = {
  ats: { label: 'ATS reading', weight: 0.3, about: 'Can hiring software read it correctly?' },
  complete: { label: 'Completeness', weight: 0.2, about: 'Is anything recruiters expect missing?' },
  impact: { label: 'Impact', weight: 0.3, about: 'Does it show results, not just duties?' },
  writing: { label: 'Writing', weight: 0.2, about: 'Spelling, punctuation and consistency' },
}

export interface Issue {
  id: string
  area: Area
  /** points taken off the area */
  cost: number
  title: string
  detail: string
  /** where to send the person to fix it: 'basics', 'design' or a section id */
  at: string
  entry?: string
  quote?: string
  after?: string
  fixLabel?: string
  fix?: (r: Resume) => Resume
}
export interface Review { score: number; areas: Record<Area, number>; issues: Issue[] }

const mapSection = (r: Resume, id: string, f: (s: Section) => Section): Resume => ({ ...r, sections: r.sections.map((s) => (s.id === id ? f(s) : s)) })
const mapEntry = (r: Resume, sid: string, eid: string, f: (e: Entry) => Entry) => mapSection(r, sid, (s) => ({ ...s, entries: s.entries.map((e) => (e.id === eid ? f(e) : e)) }))
/** Apply f to every sentence-like text. */
const mapProse = (r: Resume, f: (t: string) => string): Resume => ({
  ...r, sections: r.sections.map((s) => ({ ...s, text: f(s.text), entries: s.entries.map((e) => ({ ...e, bullets: e.bullets.map(f) })) })),
})
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1)
const keepCase = (from: string, to: string) => (from === from.toUpperCase() && from.length > 1 ? to.toUpperCase() : /^\p{Lu}/u.test(from) ? cap(to) : to)

const fixSpelling = (t: string) => t.replace(/\p{L}+/gu, (w) => { const g = MISSPELLINGS.get(w.toLowerCase()); return g ? keepCase(w, g) : w })
// Not inside addresses such as github.com/name
const fixProper = (t: string) => t.replace(/(?<![\w./@-])[A-Za-z]+(?![\w/@-]|\.\w)/g, (w) => (w === w.toUpperCase() ? w : PROPER.get(w.toLowerCase()) ?? w))
/** Repeated words and a/an: only cases without exceptions. */
const fixGrammar = (t: string) => t
  .replace(/\b(the|a|an|and|to|of|in|for|with|on|at|is|was|by|from)\s+\1\b(?![\w-])/gi, '$1')
  .replace(/(^|[.!?] )A (?=(?:hour|honest|honou?r|[aio][a-z]{2,}|e(?!u)[a-z]{2,}|un(?:der|expected|usual|paid)|up(?:date|grade))[a-z]*\b)(?!one\b|once\b|and\b|are\b|also\b)/g, '$1An ')
  .replace(/\ba (?=(?:hour|honest|honou?r|[aio][a-z]{2,}|e(?!u)[a-z]{2,}|un(?:der|expected|usual|paid)|up(?:date|grade))[a-z]*\b)(?!one\b|once\b|and\b|are\b|also\b)/g, 'an ')
  .replace(/\b([Aa])n (?=[bcdfgjklmnpqrstvwxz][a-z]{3,}|uni(?:t|que|on|form|versity)\b|user\b|european\b)/g, '$1 ')
  .replace(/\b(could|should|would|must) of\b(?! course)/g, '$1 have')
const fixSpacing = (t: string) => t.replace(/[ \t]{2,}/g, ' ').replace(/ +([,;:!?](?=\s|$)|\.(?=\s|$))/g, '$1').replace(/([,;])(?=\p{L})/gu, '$1 ').replace(/\.{2,}$/, '.').trim()
const EMOJI = /[\p{Extended_Pictographic}\u{FE0F}\u{1F3FB}-\u{1F3FF}]/gu
const SAFE_PICTO = /[©®™↔↕↗↘]/
const fixEmoji = (t: string) => t.replace(EMOJI, (c) => (SAFE_PICTO.test(c) ? c : '')).replace(/ {2,}/g, ' ').trim()

/** "Responsible for managing a team" → "Managed a team". Returns null when no safe rewrite exists. */
export function strongerOpening(t: string, current: boolean): string | null {
  const pick = (g: string, rest: string) => { const v = GERUND.get(g.toLowerCase()); return v ? cap(v[current ? 0 : 1]) + rest : null }
  let m = /^(?:i\s+)?(?:(?:was|am|were|been|is)\s+)?(?:(?:mainly|primarily|also|fully|solely)\s+)?(?:responsible for|in charge of|tasked with|accountable for|duties included?|duties include|duties:|involved in|worked on)\s+(?:the\s+)?([a-z]+ing)\b(.*)$/is.exec(t)
  if (m) return pick(m[1], m[2])
  m = /^(?:i\s+)?(?:helped|assisted)\s+(?:to\s+|in\s+|with\s+)([a-z]+)\b(.*)$/is.exec(t)
  if (m) return null // "helped" may be the honest word; we only point it out
  m = /^I\s+(?:have\s+)?([a-z]+(?:ed|led|built|ran|wrote|won|made|grew|drove|sold|taught|oversaw))\b(.*)$/s.exec(t)
  if (m) return cap(m[1]) + m[2]
  m = /^([a-z]+ing)\b( .*)$/is.exec(t)
  if (m) return pick(m[1], m[2])
  return null
}
const WEAK = /^(?:i\s+)?(?:(?:was|am|were|been)\s+)?(?:\w+ly\s+)?(?:responsible for|in charge of|tasked with|accountable for|duties|involved in|worked on|helped|assisted)\b/i
const NUMBER = /\d|\b(?:two|three|four|five|six|seven|eight|nine|ten|dozens?|hundreds?|thousands?|millions?|doubled|tripled|halved)\b/i

/** Write a summary using only facts that are already on the resume. */
export function draftSummary(r: Resume): string | null {
  const v = visible(r)
  const jobs = v.sections.filter((s) => s.type === 'experience').flatMap((s) => s.entries)
  const skills = v.sections.filter((s) => s.type === 'skills').flatMap((s) => s.groups).flatMap((g) => g.tags).filter((t, i, a) => a.findIndex((u) => u.toLowerCase() === t.toLowerCase()) === i).slice(0, 4)
  const edu = v.sections.find((s) => s.type === 'education')?.entries[0]
  // The headline may be the job they want. Only claim experience in jobs they've had.
  const goal = v.basics.title
  const held = jobs.some((j) => j.title && goal.toLowerCase().includes(j.title.toLowerCase()))
  const title = (held && goal) || jobs[0]?.title || goal
  if (!title || (!jobs.length && !skills.length && !edu)) return null
  const spans = jobs.map((j) => [parseDate(j.start), parseDate(j.end)] as const).filter((x) => x[0] && x[1])
  // Count months actually worked, so gaps and overlaps don't inflate the total.
  const months = new Set<number>()
  for (const [a, b] of spans) for (let i = ordinal(a!); i <= ordinal(b!, true) && months.size < 900; i++) months.add(i)
  const years = Math.floor(months.size / 12)
  const join = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1))
  const orgs = [...new Set(jobs.map((j) => j.org).filter(Boolean))].slice(0, 2)
  let out = jobs.length ? cap(title) : `Looking for ${/^[aeiou]/i.test(title) ? 'an' : 'a'} ${title} role`
  if (years >= 1) out += ` with ${years} year${years > 1 ? 's' : ''} of experience`
  if (orgs.length) out += `${years >= 1 ? '' : ' with experience'} at ${join(orgs)}`
  else if (edu?.title) out += ` with a background in ${edu.title}`
  out += '.'
  if (skills.length) out += ` Skilled in ${join(skills)}.`
  const best = jobs.flatMap((j) => j.bullets).find((b) => /\d/.test(b) && b.length < 150 && /^\p{Lu}\p{Ll}+(?:ed|lt|an|ew|ld)\b/u.test(b))
  if (best) out += ` ${best.replace(/[.;]$/, '')}.`
  return out
}

export function review(r: Resume, pages = 1): Review {
  const issues: Issue[] = []
  const add = (i: Issue) => { issues.push(i) }
  const v = visible(r)
  const b = v.basics
  const of = (t: Section['type']) => v.sections.filter((s) => s.type === t)
  const jobs = of('experience').flatMap((s) => s.entries.map((e) => ({ s, e })))
  const bullets = v.sections.flatMap((s) => s.entries.flatMap((e) => e.bullets.map((t) => ({ s, e, t }))))
  const work = bullets.filter((x) => ['experience', 'projects', 'volunteering'].includes(x.s.type))

  // ---------- ATS reading
  const tpl = templateOf(r.design.template)
  if (!tpl.ats && !tpl.form) add({
    id: 'layout', area: 'ats', cost: 25, at: 'design', title: 'This template puts things side by side',
    detail: 'Some hiring software reads straight across the page and mixes columns together. A one-column template is the safe choice for online applications.',
    fixLabel: 'Switch to one column', fix: (x) => ({ ...x, design: { ...x.design, template: 'modern' } }),
  })
  if (b.photo && b.showPhoto && !tpl.form) add({
    id: 'photo', area: 'ats', cost: 12, at: 'basics', title: 'Photo is showing',
    detail: 'Software can’t read a photo, and employers in the US, UK and Canada usually ask for none. Keep it if it’s normal where you’re applying.',
    fixLabel: 'Hide photo', fix: (x) => ({ ...x, basics: { ...x.basics, showPhoto: false } }),
  })
  for (const s of r.sections.filter((x) => !x.hidden && x.type !== 'custom')) {
    if (s.title.trim() && headingType(s.title) === null) add({
      id: 'heading-' + s.id, area: 'ats', cost: 8, at: s.id, title: `“${s.title.trim()}” may not be recognised`, quote: s.title.trim(), after: CATALOG[s.type].title,
      detail: 'Hiring software looks for common headings to sort your information.',
      fixLabel: 'Use the standard heading', fix: (x) => mapSection(x, s.id, (y) => ({ ...y, title: CATALOG[y.type].title })),
    })
  }
  const allText = [b.name, b.title, ...v.sections.flatMap((s) => [s.title, s.text, ...s.entries.flatMap((e) => [e.title, e.org, ...e.bullets]), ...s.groups.flatMap((g) => [g.name, ...g.tags])])]
  if (allText.some((t) => (t.match(EMOJI) ?? []).some((c) => !SAFE_PICTO.test(c)))) add({
    id: 'emoji', area: 'ats', cost: 10, at: v.sections[0]?.id ?? 'basics', title: 'Emoji or icons in the text', detail: 'These often turn into broken characters in hiring software.',
    fixLabel: 'Remove them', fix: (x) => {
      const y = mapProse(x, fixEmoji)
      return {
        ...y, basics: { ...y.basics, name: fixEmoji(y.basics.name), title: fixEmoji(y.basics.title) },
        sections: y.sections.map((s) => ({ ...s, title: fixEmoji(s.title), entries: s.entries.map((e) => ({ ...e, title: fixEmoji(e.title), org: fixEmoji(e.org) })), groups: s.groups.map((g) => ({ ...g, name: fixEmoji(g.name), tags: g.tags.map(fixEmoji) })) })),
      }
    },
  })
  if (r.design.size < 9) add({ id: 'small', area: 'ats', cost: 8, at: 'design', title: 'Text is very small', detail: 'Below 9 pt is hard to read on paper and on screen.', fixLabel: 'Set to 9.5 pt', fix: (x) => ({ ...x, design: { ...x.design, size: 9.5 } }) })

  const dated = v.sections.filter((s) => s.kind === 'entries').flatMap((s) => s.entries.map((e) => ({ s, e })))
  const untidy = dated.filter(({ e }) => [e.start, e.end].some((d) => d && parseDate(d) && tidyDate(d) !== d))
  if (untidy.length) {
    const d = [untidy[0].e.start, untidy[0].e.end].find((x) => x && tidyDate(x) !== x)!
    add({
      id: 'dates', area: 'ats', cost: 8, at: untidy[0].s.id, entry: untidy[0].e.id, title: 'Dates are written in different ways', quote: d, after: tidyDate(d),
      detail: 'One clear format, like “Mar 2021”, is read correctly everywhere.',
      fixLabel: 'Use one format', fix: (x) => ({ ...x, sections: x.sections.map((s) => ({ ...s, entries: s.entries.map((e) => ({ ...e, start: tidyDate(e.start), end: tidyDate(e.end) })) })) }),
    })
  }
  for (const { s, e } of dated) {
    const bad = [e.start, e.end].find((d) => d && !parseDate(d) && !/^(?:spring|summer|fall|autumn|winter)\s\d{4}$/i.test(d))
    if (bad) add({ id: 'date-' + e.id, area: 'ats', cost: 6, at: s.id, entry: e.id, title: `“${bad}” isn’t a clear date`, detail: 'Write it as a month and year, like “Mar 2021”, or just the year.' })
    const a = parseDate(e.start), z = parseDate(e.end)
    if (a && z && ordinal(a) > ordinal(z, true)) add({ id: 'order-' + e.id, area: 'complete', cost: 10, at: s.id, entry: e.id, title: `${e.title || e.org || 'An entry'} ends before it starts`, quote: `${e.start} – ${e.end}`, detail: 'Check these two dates.' })
  }
  for (const s of of('experience').concat(of('education'))) {
    // Only reorder when every date is known; otherwise the author's order stands.
    const keys = s.entries.map((e) => { const z = parseDate(e.end) ?? parseDate(e.start), a = parseDate(e.start) ?? z; return z && a ? (z.now ? 1e6 : ordinal(z, true)) * 1e5 + ordinal(a) : null })
    if (keys.every((k) => k !== null) && keys.some((k, i) => i && k! > keys[i - 1]!)) add({
      id: 'sort-' + s.id, area: 'ats', cost: 10, at: s.id, title: `${s.title} isn’t newest first`, detail: 'Recruiters and software both expect your most recent role at the top.',
      fixLabel: 'Sort newest first', fix: (x) => {
        const rank = new Map(s.entries.map((e, i) => [e.id, keys[i]!]))
        return mapSection(x, s.id, (y) => ({ ...y, entries: [...y.entries].sort((p, q) => (rank.get(q.id) ?? -1) - (rank.get(p.id) ?? -1)) }))
      },
    })
  }

  // ---------- Completeness
  if (!b.name) add({ id: 'name', area: 'complete', cost: 25, at: 'basics', title: 'Add your name', detail: 'It’s the first thing anyone looks for.' })
  else if (b.name.length > 3 && b.name === b.name.toLowerCase() && b.name !== b.name.toUpperCase()) {
    const n = b.name.replace(/(^|[\s'’-])\p{L}/gu, (c) => c.toUpperCase())
    add({ id: 'namecase', area: 'writing', cost: 10, at: 'basics', title: 'Your name is in lowercase', quote: b.name, after: n, detail: 'Capitalise it.', fixLabel: 'Capitalise', fix: (x) => ({ ...x, basics: { ...x.basics, name: n } }) })
  }
  if (!b.email) add({ id: 'email', area: 'complete', cost: 20, at: 'basics', title: 'Add an email address', detail: 'Without it, an employer can’t reply.' })
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(b.email)) add({ id: 'bademail', area: 'complete', cost: 20, at: 'basics', title: 'The email address looks wrong', quote: b.email, detail: 'Check it for typing mistakes.' })
  if (!b.phone) add({ id: 'phone', area: 'complete', cost: 8, at: 'basics', title: 'Add a phone number', detail: 'Many recruiters call first. Include the country code if you apply abroad.' })
  if (!b.location) add({ id: 'location', area: 'complete', cost: 6, at: 'basics', title: 'Add your city and country', detail: 'Recruiters often filter by location. A street address isn’t needed.' })
  if (!b.title) {
    const t = jobs[0]?.e.title
    add({ id: 'title', area: 'complete', cost: 6, at: 'basics', title: 'Add a headline under your name', detail: 'Use the job title you’re aiming for.', after: t, ...(t ? { fixLabel: 'Use my latest job title', fix: (x: Resume) => ({ ...x, basics: { ...x.basics, title: t } }) } : {}) })
  }
  const summary = of('summary')[0]
  if (!summary) {
    const d = draftSummary(r)
    add({
      id: 'summary', area: 'complete', cost: 10, at: r.sections.find((s) => s.type === 'summary')?.id ?? 'basics', title: 'Add a short summary', after: d ?? undefined,
      detail: 'Two or three sentences on who you are and what you’re good at.',
      ...(d ? { fixLabel: 'Write it from my details', fix: (x: Resume) => {
        const s = x.sections.find((y) => y.type === 'summary')
        return s ? mapSection(x, s.id, (y) => ({ ...y, text: d, hidden: false })) : { ...x, sections: [newSection('summary', { text: d }), ...x.sections] }
      } } : {}),
    })
  } else {
    const n = summary.text.split(/\s+/).length
    if (n > 90) add({ id: 'longsummary', area: 'impact', cost: 8, at: summary.id, title: `Your summary is ${n} words`, detail: 'Aim for 30 to 70. The details belong under each job.' })
  }
  if (!jobs.length && !of('projects').length && !of('volunteering').length) add({ id: 'experience', area: 'complete', cost: 25, at: r.sections.find((s) => s.type === 'experience')?.id ?? 'basics', title: 'Add experience', detail: 'No jobs yet? Projects, internships and volunteering all count.' })
  for (const { s, e } of jobs) {
    if (!e.title || !e.org) add({ id: 'job-' + e.id, area: 'complete', cost: 8, at: s.id, entry: e.id, title: `${e.title || e.org || 'A job'} has no ${e.title ? 'company' : 'job title'}`, detail: 'Both are needed for software to record the job.' })
    if (!e.start && !e.end) add({ id: 'nodate-' + e.id, area: 'complete', cost: 8, at: s.id, entry: e.id, title: `${e.title || e.org} has no dates`, detail: 'Add when you started and finished.' })
    if (!e.bullets.length) add({ id: 'nobullets-' + e.id, area: 'impact', cost: 12, at: s.id, entry: e.id, title: `${e.title || e.org} has no bullet points`, detail: 'Add 2 to 5 lines on what you did and what came of it.' })
    if (e.bullets.length > 8) add({ id: 'many-' + e.id, area: 'impact', cost: 6, at: s.id, entry: e.id, title: `${e.title || e.org} has ${e.bullets.length} bullet points`, detail: 'Keep the strongest 4 to 6. Recruiters skim.' })
  }
  if (!of('education').length) add({ id: 'education', area: 'complete', cost: 10, at: r.sections.find((s) => s.type === 'education')?.id ?? 'basics', title: 'Add your education', detail: 'Your highest level is enough.' })
  const skillTags = of('skills').flatMap((s) => s.groups.flatMap((g) => g.tags))
  if (skillTags.length < 5) add({ id: 'skills', area: 'complete', cost: skillTags.length ? 8 : 15, at: r.sections.find((s) => s.type === 'skills')?.id ?? 'basics', title: skillTags.length ? `Only ${skillTags.length} skill${skillTags.length > 1 ? 's' : ''} listed` : 'Add your skills', detail: 'List 6 to 15 that match the jobs you want. Software searches for these words.' })
  const personal = allText.find((t) => /\b(?:date of birth|d\.o\.b|marital status|religion|father'?s name|mother'?s name|national id|nid no|passport no|social security)\b/i.test(t))
  if (personal) add({ id: 'personal', area: 'complete', cost: 8, at: bullets.find((x) => x.t === personal)?.s.id ?? 'basics', title: 'Private details are included', quote: personal.slice(0, 80), detail: 'Things like birth date, religion or ID numbers aren’t needed and can lead to bias or identity theft. Remove them unless the employer asks.' })
  if (pages > 2 && !tpl.academic && !tpl.form) add({
    id: 'length', area: 'impact', cost: 12, at: 'design', title: `Your resume is ${pages} pages`, detail: 'One or two is expected for most jobs. Tighter spacing helps a little; trimming old jobs helps more.',
    ...(r.design.size > 9.5 || r.design.spacing > 0.85 ? { fixLabel: 'Tighten the layout', fix: (x: Resume) => ({ ...x, design: { ...x.design, size: Math.min(x.design.size, 9.5), spacing: Math.min(x.design.spacing, 0.8), margin: Math.min(x.design.margin, 40) } }) } : {}),
  })

  const BLANK = /\[[^\]]{2,40}\]/g
  const blanks = [...new Set([...v.sections.map((s) => s.text), ...bullets.map((x) => x.t)].flatMap((t) => t.match(BLANK) ?? []))]
  if (blanks.length) {
    const x = bullets.find((y) => y.t.match(BLANK))
    add({ id: 'blanks', area: 'complete', cost: 35, at: x?.s.id ?? v.sections.find((s) => s.text.match(BLANK))?.id ?? 'basics', entry: x?.e.id, title: 'Fill in the blanks before you send this', quote: blanks.slice(0, 6).join(' '), detail: 'Replace each bracket with your own detail, or delete the line.' })
  }

  // ---------- Impact
  const isNow = (e: Entry) => !!parseDate(e.end)?.now
  for (const { s, e, t } of work) {
    const key = `${e.id}-${e.bullets.indexOf(t)}`
    const better = strongerOpening(t, isNow(e))
    if (better) add({
      id: 'open-' + key, area: 'impact', cost: 8, at: s.id, entry: e.id, title: 'Start with a strong verb', quote: t, after: better, detail: 'Say what you did, not what you were responsible for.',
      fixLabel: 'Rewrite', fix: (x) => mapEntry(x, s.id, e.id, (y) => ({ ...y, bullets: y.bullets.map((q) => (q.replace(/\s+/g, ' ').trim() === t ? better : q)) })),
    })
    else if (WEAK.test(t)) add({ id: 'weak-' + key, area: 'impact', cost: 4, at: s.id, entry: e.id, title: 'This opening undersells you', quote: t, detail: 'Start with what you personally did: built, led, sold, fixed, taught.' })
    const n = t.split(' ').length
    if (n > 38) {
      const cut = t.split(/(?<=[.;])\s+(?=\p{Lu}|\p{Ll}{3})/u).map((p) => cap(p.replace(/[.;]$/, '').trim())).filter(Boolean)
      const ok = cut.length > 1 && cut.every((p) => p.split(' ').length >= 4)
      add({
        id: 'long-' + key, area: 'impact', cost: 4, at: s.id, entry: e.id, title: `A bullet point is ${n} words long`, quote: t.slice(0, 110) + '…', detail: 'Keep each to about two lines.',
        ...(ok ? { fixLabel: `Split into ${cut.length}`, fix: (x: Resume) => mapEntry(x, s.id, e.id, (y) => ({ ...y, bullets: y.bullets.flatMap((q) => (q.replace(/\s+/g, ' ').trim() === t ? cut : [q])) })) } : {}),
      })
    } else if (n < 4 && s.type === 'experience') add({ id: 'short-' + key, area: 'impact', cost: 3, at: s.id, entry: e.id, title: 'A bullet point says very little', quote: t, detail: 'Add what you did and why it mattered.' })
  }
  if (work.length >= 3) {
    const share = work.filter((x) => NUMBER.test(x.t)).length / work.length
    if (share < 0.4) {
      const ex = work.find((x) => !NUMBER.test(x.t))!
      add({ id: 'numbers', area: 'impact', cost: share < 0.15 ? 25 : 14, at: ex.s.id, entry: ex.e.id, title: share ? `Only ${Math.round(share * 100)}% of your bullet points have a number` : 'None of your bullet points have a number', quote: ex.t, detail: 'Numbers are the quickest proof. How many people, how much money, how often, how much faster? Only you know these, so they’re never filled in for you.' })
    }
  }
  const openers = new Map<string, number>()
  for (const { t } of work) { const w = t.split(/\W/)[0].toLowerCase(); if (w.length > 2) openers.set(w, (openers.get(w) ?? 0) + 1) }
  for (const [w, n] of openers) if (n >= 4) { const x = work.find((y) => y.t.toLowerCase().startsWith(w))!; add({ id: 'repeat-' + w, area: 'impact', cost: 5, at: x.s.id, entry: x.e.id, title: `${n} bullet points start with “${cap(w)}”`, detail: 'Vary the verbs so each line reads as a different achievement.' }) }
  const cliche = BUZZ.filter((w) => allText.some((t) => t.toLowerCase().includes(w)))
  if (cliche.length) add({ id: 'buzz', area: 'impact', cost: Math.min(10, cliche.length * 3), at: v.sections.find((s) => JSON.stringify(s).toLowerCase().includes(cliche[0]))?.id ?? 'basics', title: 'Overused phrases', quote: cliche.join(', '), detail: 'Everyone writes these. Replace them with something you did that proves it.' })

  // ---------- Writing
  const prose = [...v.sections.map((s) => s.text), ...bullets.map((x) => x.t), b.title, ...dated.flatMap(({ e }) => [e.title]), ...skillTags]
  const typos = [...new Set(prose.flatMap((t) => t.match(/\p{L}+/gu) ?? []).filter((w) => MISSPELLINGS.has(w.toLowerCase())))]
  const everywhere = (f: (t: string) => string) => (x: Resume): Resume => {
    const y = mapProse(x, f)
    return { ...y, basics: { ...y.basics, title: f(y.basics.title) }, sections: y.sections.map((s) => ({ ...s, entries: s.entries.map((e) => ({ ...e, title: f(e.title) })), groups: s.groups.map((g) => ({ ...g, name: f(g.name), tags: g.tags.map(f) })) })) }
  }
  const where = (test: (t: string) => boolean) => v.sections.find((s) => [s.text, ...s.entries.flatMap((e) => [e.title, ...e.bullets]), ...s.groups.flatMap((g) => g.tags)].some(test))?.id ?? 'basics'
  if (typos.length) add({ id: 'spelling', area: 'writing', cost: Math.min(60, 20 * typos.length), at: where((t) => fixSpelling(t) !== t), title: `${typos.length} spelling mistake${typos.length > 1 ? 's' : ''}`, quote: typos.join(', '), after: typos.map(fixSpelling).join(', '), detail: 'Spelling mistakes are a common reason to be rejected.', fixLabel: 'Correct spelling', fix: everywhere(fixSpelling) })
  const names = [...new Set(prose.filter((t) => fixProper(t) !== t))]
  if (names.length) {
    const w = names[0].match(/(?<![\w./@-])[A-Za-z]+(?![\w/@-]|\.\w)/g)!.find((x) => fixProper(x) !== x)!
    add({ id: 'proper', area: 'writing', cost: 8, at: where((t) => fixProper(t) !== t), title: 'Product names need their usual capitals', quote: w, after: fixProper(w), detail: 'It shows you know the tool.', fixLabel: 'Correct capitals', fix: everywhere(fixProper) })
  }
  const rawProse = r.sections.filter((s) => !s.hidden).flatMap((s) => [...s.text.split('\n'), ...s.entries.flatMap((e) => e.bullets)]).filter((t) => t.trim())
  if (rawProse.some((t) => fixSpacing(t) !== t.trim())) add({ id: 'spacing', area: 'writing', cost: 6, at: where((t) => fixSpacing(t) !== t), title: 'Extra or missing spaces', detail: 'For example two spaces in a row, or a space before a comma.', fixLabel: 'Tidy spacing', fix: (x) => mapProse(x, (t) => t.split('\n').map(fixSpacing).join('\n')) })
  const gram = [...v.sections.map((s) => s.text), ...bullets.map((x) => x.t)].find((t) => fixGrammar(t) !== t)
  if (gram) add({ id: 'grammar', area: 'writing', cost: 12, at: where((t) => fixGrammar(t) !== t), title: 'Small grammar slips', quote: gram, after: fixGrammar(gram), detail: 'For example a repeated word, or “a” where it should be “an”.', fixLabel: 'Correct grammar', fix: (x) => mapProse(x, fixGrammar) })
  const lower = bullets.filter((x) => /^\p{Ll}/u.test(x.t) && !/^(?:i[A-Z]|e[A-Z]|[a-z]+[.\d/])/.test(x.t))
  if (lower.length) add({ id: 'caps', area: 'writing', cost: 8, at: lower[0].s.id, entry: lower[0].e.id, title: `${lower.length} bullet point${lower.length > 1 ? 's start' : ' starts'} with a small letter`, quote: lower[0].t, after: cap(lower[0].t), detail: 'Start each one with a capital.', fixLabel: 'Capitalise', fix: (x) => { const ids = new Set(lower.map((l) => l.t)); return { ...x, sections: x.sections.map((s) => ({ ...s, entries: s.entries.map((e) => ({ ...e, bullets: e.bullets.map((t) => (ids.has(t.replace(/\s+/g, ' ').trim()) ? cap(t.trim()) : t)) })) })) } } })
  // "GPA: 5.00" is a note, not a sentence.
  const sentence = (t: string) => t.trim().split(/\s+/).length >= 4
  const full = bullets.filter((x) => sentence(x.t))
  const stops = full.filter((x) => /[^.]\.$/.test(x.t) && !/\b(?:etc|Inc|Ltd|Co|Jr|Sr)\.$/.test(x.t))
  if (stops.length && stops.length < full.length) {
    const keep = stops.length > full.length / 2
    add({ id: 'stops', area: 'writing', cost: 6, at: stops[0].s.id, title: 'Some bullet points end with a full stop, some don’t', detail: 'Either is fine, as long as they match.', fixLabel: keep ? 'Add to all' : 'Remove from all', fix: (x) => ({ ...x, sections: x.sections.map((s) => ({ ...s, entries: s.entries.map((e) => ({ ...e, bullets: e.bullets.map((t) => { const u = t.trim(); return !sentence(u) ? t : keep ? (/[.!?:…]$/.test(u) ? u : u + '.') : /\b(?:etc|Inc|Ltd|Co|Jr|Sr)\.$/.test(u) || u.endsWith('..') ? u : u.replace(/\.$/, '') }) })) })) }) })
  }
  const seen = new Set<string>()
  const dup = bullets.find((x) => { const k = x.t.toLowerCase(); if (seen.has(k) && k.split(' ').length > 3) return true; seen.add(k); return false })
  if (dup) add({ id: 'dup', area: 'writing', cost: 10, at: dup.s.id, entry: dup.e.id, title: 'A bullet point appears twice', quote: dup.t, detail: 'Keep it where it fits best.', fixLabel: 'Remove the repeat', fix: (x) => { const s2 = new Set<string>(); return { ...x, sections: x.sections.map((s) => (s.hidden ? s : { ...s, entries: s.entries.map((e) => ({ ...e, bullets: e.bullets.filter((t) => { const k = t.replace(/\s+/g, ' ').trim().toLowerCase(); if (k.split(' ').length > 3 && s2.has(k)) return false; s2.add(k); return true }) })) })) } } })
  const lc = skillTags.map((t) => t.toLowerCase())
  if (new Set(lc).size < lc.length) add({ id: 'dupskill', area: 'writing', cost: 6, at: of('skills')[0].id, title: 'A skill is listed twice', quote: skillTags.find((t, i) => lc.indexOf(t.toLowerCase()) < i), detail: 'Each skill only needs to appear once.', fixLabel: 'Remove repeats', fix: (x) => { const s2 = new Set<string>(); const best = (t: string) => skillTags.find((u) => u.toLowerCase() === t.trim().toLowerCase() && /\p{Lu}/u.test(u)) ?? t; return { ...x, sections: x.sections.map((s) => (s.type !== 'skills' || s.hidden ? s : { ...s, groups: s.groups.map((g) => ({ ...g, tags: g.tags.map(best).filter((t) => { const k = t.trim().toLowerCase(); if (s2.has(k)) return false; s2.add(k); return true }) })) })) } } })
  const me = bullets.filter((x) => /(?:^|\s)(?:I|my|me|myself)\s/.test(x.t) && !strongerOpening(x.t, isNow(x.e)))
  if (me.length) add({ id: 'me', area: 'writing', cost: 6, at: me[0].s.id, entry: me[0].e.id, title: 'Leave out “I” and “my”', quote: me[0].t, detail: 'Resume bullet points are written without them.' })

  const areas = { ats: 100, complete: 100, impact: 100, writing: 100 }
  for (const i of issues) areas[i.area] -= i.cost
  // With nothing written there is nothing to praise.
  if (!work.length) areas.impact = Math.min(areas.impact, 20)
  if (!prose.some((t) => t.trim())) { areas.writing = 0; areas.impact = 0 }
  let score = 0
  for (const k of Object.keys(areas) as Area[]) { areas[k] = Math.max(0, areas[k]); score += areas[k] * AREAS[k].weight }
  // However good the rest is, unfilled blanks mean it can't go out.
  if (blanks.length) score = Math.min(score, 70)
  issues.sort((x, y) => y.cost * AREAS[y.area].weight - x.cost * AREAS[x.area].weight)
  return { score: Math.round(score), areas, issues }
}

/** Apply every safe fix until nothing more can be fixed. One fix can reveal another, so repeat. */
export function fixAll(r: Resume, pages = 1): { resume: Resume; count: number; titles: string[] } {
  const titles: string[] = []
  for (let i = 0; i < 200; i++) {
    const open = review(r, pages).issues.filter((x) => x.fix && x.id !== 'photo')
    // The summary quotes everything else, so write it last.
    const next = open.find((x) => x.id !== 'summary') ?? open[0]
    if (!next) break
    const fixed = next.fix!(r)
    if (JSON.stringify(fixed) === JSON.stringify(r)) break
    r = fixed
    titles.push(next.title)
  }
  return { resume: r, count: titles.length, titles }
}

/** Everything that makes a resume safe for hiring software, in one step. */
export function makeAts(r: Resume): Resume {
  let x: Resume = { ...r, basics: { ...r.basics, showPhoto: false }, design: { ...r.design, size: Math.max(9.5, r.design.size) } }
  if (!templateOf(x.design.template).ats) x = { ...x, design: { ...x.design, template: 'modern' } }
  for (const i of review(x).issues) if (i.area === 'ats' && i.fix) x = i.fix(x)
  return x
}
