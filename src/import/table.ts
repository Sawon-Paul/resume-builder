import { line, type Line } from './lines'

// Column names used in education and job tables, common on South Asian CVs.
const TITLE = /^(?:(?:name of (?:the )?)?(?:exam(?:ination)?s?|degrees?|qualifications?|certificates?|courses?|program(?:me)?s?)(?: name| title| passed)?|exam(?:ination)?\s*\/\s*degree|degree\s*\/\s*(?:exam(?:ination)?|certificate)|designation|position|job title|post|role)$/i
const ORG = /^(?:(?:name of (?:the )?)?(?:institut(?:e|ion)s?|schools?|colleges?|school\s*\/\s*college|organi[sz]ations?|compan(?:y|ies)|employers?)(?: name)?|institut(?:e|ion)\s*\/\s*\w+)$/i
const ORG2 = /^(?:(?:board\s*\/\s*)?university|(?:education )?board(?:\s*\/\s*(?:university|institute))?)$/i
const WHEN = /^(?:(?:passing |pass(?:ed)? |completion )?years?(?: of (?:passing|completion|pass))?|session|dates?|duration|period|from\s*[-–]\s*to)$/i
const OTHER = /^(?:results?|c?gpa|grades?|division(?:\s*\/\s*\w+)?|class|marks|percentage|%|group|subjects?|major|discipline|department|board|location|sl\.?(?: ?no\.?)?|no\.?|#|responsibilit(?:y|ies)|remarks?|scale|out of)$/i
const tidy = (s: string) => s.replace(/\s+/g, ' ').replace(/[:：]$/, '').trim()

/** True when a row of cells is the top row of a table we understand. */
export function isTableHead(cells: string[]): boolean {
  const c = cells.map(tidy)
  const org = (t: string) => ORG.test(t) || ORG2.test(t)
  return c.length >= 3 && c.every((t) => !t || TITLE.test(t) || org(t) || WHEN.test(t) || t.split(/\s*\/\s*/).every((x) => OTHER.test(x)))
    && c.some((t) => TITLE.test(t)) && c.some(org)
}

/** Rewrite each table row the way people write an entry: title, place and year, then the details. */
export function tableLines(head: string[], rows: string[][], size: number): Line[] {
  const h = head.map(tidy)
  const title = h.findIndex((t) => TITLE.test(t))
  let org = h.findIndex((t) => ORG.test(t))
  if (org < 0) org = h.findIndex((t) => ORG2.test(t))
  const when = h.findIndex((t) => WHEN.test(t))
  const out: Line[] = []
  for (const r of rows) {
    const c = h.map((_, i) => { const t = tidy(r[i] ?? ''); return /^[-–—]*$/.test(t) || /^n\/?a$/i.test(t) ? '' : t })
    if (!c.some(Boolean)) continue
    out.push(line([c[title], c[org], when >= 0 ? c[when] : ''].filter(Boolean).join('\t'), { size, bold: true }))
    const more = h.flatMap((name, i) => (i === title || i === org || i === when || !c[i] || !name || /^(?:sl|no|#)/i.test(name) ? [] : [`${name}: ${c[i]}`]))
    if (more.length) out.push(line(more.join('; '), { size, bullet: true }))
  }
  return out
}
