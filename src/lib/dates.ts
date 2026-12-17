export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const MON = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const YEAR = '(?:19[5-9]\\d|20[0-4]\\d)'
const SEASON = '(?:spring|summer|fall|autumn|winter)'
const NOW = '(?:present|current|now|today|ongoing|till date|to date)'
/** One date as people write it on a resume. */
export const DATE = `(?:(?:\\d{1,2}(?:st|nd|rd|th)? )?${MON}\\.?(?:\\s+\\d{1,2}(?:st|nd|rd|th)?,)?[\\s,'’/-]*(?:${YEAR}|(?<=['’])\\d{2})|${SEASON}\\s+${YEAR}|(?:\\d{1,2}[/.])?\\d{1,2}[/.]${YEAR}|${YEAR}[/.-](?:1[0-2]|0?[1-9])(?!\\d)|${YEAR})`
const END = `(?:${DATE}|${NOW})`
const SEP = '\\s*(?:-|–|—|―|−|~|to|until|through)\\s*'
const B = '(?<![\\w/])'
const A = '(?![\\w/])'

export const RANGE_RE = new RegExp(`${B}(${DATE})${SEP}(${END})${A}`, 'i')
/** "Jan – Mar 2020": the year is written once. */
const SHORT_RANGE_RE = new RegExp(`${B}(${MON})\\.?${SEP}(${MON})\\.?,?\\s+(${YEAR})${A}`, 'i')
const ABBREV_RE = new RegExp(`${B}(${YEAR})\\s*[-–—/]\\s*(\\d{2})${A}`)
export const SINGLE_RE = new RegExp(`${B}(?:(?:expected|graduated|graduating|graduation|issued|completed|since|from)[:\\s]+(?:in\\s+)?)?(${DATE})${A}`, 'i')
const SINCE_RE = new RegExp(`${B}(?:since|from)[:\\s]+(${DATE})${A}`, 'i')

export interface Found { start: string; end: string; index: number; length: number }

export function findDates(text: string): Found | null {
  let m = SHORT_RANGE_RE.exec(text)
  if (m) return { start: `${m[1]} ${m[3]}`, end: `${m[2]} ${m[3]}`, index: m.index, length: m[0].length }
  m = RANGE_RE.exec(text)
  if (m) return { start: m[1], end: m[2], index: m.index, length: m[0].length }
  m = ABBREV_RE.exec(text)
  if (m && +m[2] === (+m[1] % 100) + 1 || (m && +m[2] > 12)) return { start: m![1], end: m![1].slice(0, 2) + m![2], index: m!.index, length: m![0].length }
  m = SINCE_RE.exec(text)
  if (m) return { start: m[1], end: 'Present', index: m.index, length: m[0].length }
  m = SINGLE_RE.exec(text)
  if (m) return { start: '', end: m[1], index: m.index, length: m[0].length }
  return null
}

export interface YM { y: number; m: number | null; now?: boolean }

export function parseDate(text: string): YM | null {
  const t = text.trim().toLowerCase().replace(/[’']/g, ' ').replace(/\s+/g, ' ')
  if (!t) return null
  if (new RegExp(`^${NOW}$`).test(t)) { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() + 1, now: true } }
  let m = /^(?:(\d{1,2})[/.])?(\d{1,2})[/.](\d{4})$/.exec(t)
  if (m) {
    // With a day present the order is ambiguous (d/m or m/d); only trust it when one value rules the other out.
    let mo = +m[2]
    if (m[1]) { const a = +m[1], b = +m[2]; if (b > 12) mo = a; else if (a <= 12 && a !== b) return null }
    return mo >= 1 && mo <= 12 ? { y: +m[3], m: mo } : null
  }
  m = /^(\d{4})[/.-](\d{1,2})$/.exec(t)
  if (m) return +m[2] >= 1 && +m[2] <= 12 ? { y: +m[1], m: +m[2] } : null
  m = /^(\d{4})$/.exec(t)
  if (m) return { y: +m[1], m: null }
  m = new RegExp(`^(?:\\d{1,2}(?:st|nd|rd|th)? )?(${MON})\\.?(?: \\d{1,2}(?:st|nd|rd|th)?,)?[ ,/-]*(\\d{4}|\\d{2})$`).exec(t)
  if (m) return { y: m[2].length === 2 ? 2000 + +m[2] - (+m[2] > 50 ? 100 : 0) : +m[2], m: MONTHS.findIndex((x) => m![1].startsWith(x.toLowerCase())) + 1 }
  return null
}

/** "03/2021" → "Mar 2021". Returns the input untouched when it can't be read with certainty. */
export function tidyDate(text: string): string {
  const d = parseDate(text)
  if (!d) return text.trim()
  if (d.now) return 'Present'
  return d.m ? `${MONTHS[d.m - 1]} ${d.y}` : String(d.y)
}

export const ordinal = (d: YM, end = false) => d.y * 12 + (d.m ?? (end ? 12 : 1))
