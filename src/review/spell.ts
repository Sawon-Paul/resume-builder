import type { Resume } from '../model'
import { KNOWN_SKILLS, MISSPELLINGS } from './words'

export interface Unknown { word: string; ideas: string[] }

const MODERN = 'onboarding onboarded upsell upselling upsold dataset datasets dashboards analytics chatbot chatbots microservices codebase frontend backend startup startups stakeholder stakeholders workflow workflows ecommerce wireframes wireframe signups webinar webinars timesheet timesheets'
const fine = new Set([...KNOWN_SKILLS, MODERN].flatMap((k) => k.toLowerCase().split(/[^a-z]+/)))

/** Only plain lowercase words: names, brands and abbreviations are none of our business. */
export function words(r: Resume): string[] {
  const text = r.sections.filter((s) => !s.hidden).flatMap((s) => [s.text, ...s.entries.flatMap((e) => e.bullets)]).join('\n')
  const out = text.match(/(?<![\p{L}\p{N}_@./#'’-])[a-z]{4,}(?:['’][a-z]+)?(?![\p{L}\p{N}_@/#]|[.-][\p{L}\p{N}])/gu) ?? []
  return [...new Set(out.map((w) => w.replace('’', "'")))].filter((w) => !fine.has(w) && !MISSPELLINGS.has(w))
}

let worker: Worker | undefined
let n = 0
export function spellcheck(list: string[]): Promise<Unknown[]> {
  worker ??= new Worker(new URL('./spell.worker.ts', import.meta.url), { type: 'module' })
  const w = worker
  const id = ++n
  return new Promise((ok) => {
    const on = (e: MessageEvent) => { if (e.data.id === id) { w.removeEventListener('message', on); ok(e.data.found) } }
    w.addEventListener('message', on)
    w.postMessage({ id, words: list })
  })
}

export function replaceWord(r: Resume, from: string, to: string): Resume {
  const re = new RegExp(`(?<![\\p{L}\\p{N}])${from.replace("'", "['’]")}(?![\\p{L}\\p{N}])`, 'gu')
  const f = (t: string) => t.replace(re, () => to)
  return { ...r, sections: r.sections.map((s) => ({ ...s, text: f(s.text), entries: s.entries.map((e) => ({ ...e, bullets: e.bullets.map(f) })) })) }
}
